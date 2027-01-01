// Shadows TTRPG game data - generated from CRB v4 WIP sources, 2026-06-11
// Everything after this line is JSON. Edit freely; the app reads window.SHADOWS_DATA.
//
// ============================================================================
// HOW TO EDIT THIS FILE  (read before adding or changing anything)
// ============================================================================
// This file is the single source of game content for the character sheet. The
// app reads `window.SHADOWS_DATA` and never hardcodes content, so changing a
// value here changes the app everywhere on next load. The file is loaded with
// `<script src>`, which means it is executed as JavaScript -- so these `//` and
// `/* */` comments are safe and are ignored at runtime.
//
// THE GOLDEN RULES
//   1. `id` is a contract. Character files (*.shadows.json), prerequisites, and
//      engine lookups all reference entries by `id`. NEVER change or reuse an
//      existing id once characters exist -- rename the `name` instead. Adding a
//      NEW id is always safe.
//   2. Only INPUTS live here and in character files; the app COMPUTES everything
//      derived (modifiers, HP, WILL, skill totals) at runtime. Edit a formula
//      and every character updates. Do not bake computed numbers into the data.
//   3. Stat references must be valid stat ids (BOD/REF/MOB/INT/TECH/COOL/MAG/EMP).
//      `primaryStat`, `synergyStat`, derived `inputs`, etc. are checked against
//      the `stats` list; an unknown id surfaces a gold data-issue flag in the app
//      rather than crashing (Decision 22).
//   4. After ANY edit, re-validate (the file must still parse as JS). A quick
//      check: `node -e "global.window={};require('./shadows-data.js')"`.
//
// MARKING UNRESOLVED DESIGN QUESTIONS
//   - Durable, app-visible flags are DATA fields on the entry:
//        "flagged": true, "flagNote": "F8: ... confirm with D."
//     These survive everywhere and the app can display them.
//   - Review notes added in this pass for Ken to verify are `//` comments
//     prefaced with `REVIEW:` and the SCHEMA flag number. They are for the human
//     reading the source; delete them once the question is settled. Every open
//     flag from SCHEMA.md section 5 is surfaced at its relevant section below.
//
// VERSIONING: bump `meta.gamedataVersion` when a character's computed values or
// available choices can change -- content added or removed, a cost or cap
// altered, an id retired. Do NOT bump for a change no character can observe: a
// field the engine never read, a new field with no effect, a corrected comment,
// a closed flag. See Decision 68; the four-version model is in CLAUDE.md.
// (This comment used to say "shape changes only", which is not what anyone has
// ever done -- the CRB v4 pass bumped 0.2 -> 0.3 for content, correctly.)
// ============================================================================
window.SHADOWS_DATA = {

  /* META -- version stamps. The app compares a character's saved
     `gamedataVersion` against this on load and surfaces mismatches (e.g. a skill
     the character has that no longer exists) instead of failing silently.
     UPDATE: bump `gamedataVersion` per the rule above; set `rulesetVersion`
     and `updated` whenever content changes.
     What each version changed is in the session log and, up to 0.17, in
     docs/log/archive.md (it was a `notes` string here that shipped to every
     player; audit C10). `meta` holds only what the app reads. */
  "meta": {
    "gamedataVersion": "0.77",
    "rulesetVersion": "CRB v4 (in progress)",
    "updated": "2026-12-03"
  },
  /* STATS -- the 8 Basic Stats. These ids are the most-referenced contract in
     the file: skills point at them (`primaryStat`/`synergyStat`), derived
     attributes sum them, archetypes list `primaryStats`, character files store
     them. Do NOT change an existing id. To add a stat: append an entry, then add
     it to `statRules.modifiers`; the app picks it up (icon optional -- a missing
     icon falls back to "" and never breaks the sheet). `name` and `description`
     are free to edit. */
  "stats": [
    {
      "id": "BOD",
      "group": "physical",
      "name": "Body",
      "description": "The broadest of the physical Basic Stats. This is your whole body. Ranks in BOD play into the amount of health you have, your physical endurance and how much you can lift, capacity to handle pain, how well you resist poison or disease and infection. It also determines the baseline damage for melee weapons, kicks, and punches."
    },
    {
      "id": "REF",
      "group": "physical",
      "name": "Reflexes",
      "description": "Hand-eye coordination, agility, reflexes, and accuracy with weapons. Used heavily in combat, spellcasting under pressure, and any moment where hesitation gets you killed."
    },
    {
      "id": "MOB",
      "group": "physical",
      "name": "Mobility",
      "description": "A physical representation of how easy it is for you to get around. Determines your base running speed, sprint speed, and how far you can jump with a running start."
    },
    {
      "id": "INT",
      "group": "mental",
      "name": "Intelligence",
      "description": "The edge that cuts through noise. Pattern recognition, argumentation, the ability to think three moves ahead when everyone else is still reacting."
    },
    {
      "id": "TECH",
      "group": "mental",
      "name": "Technological Aptitude",
      "description": "How well you understand the machines that run the city - and how badly things go when you don't. Governs your ability to use, break, modify, or survive technology that was never designed with your safety in mind."
    },
    {
      "id": "COOL",
      "group": "social",
      "name": "Cool",
      "description": "How you act when everything is on the line and everyone is watching. Panic is contagious. So is confidence. COOL decides which one you bring into the room."
    },
    {
      "id": "MAG",
      "group": "social",
      "name": "Magnetism",
      "description": "Presence. The way a room shifts when you walk in. People trust you, follow you, and sometimes don't know why. That's not charm -- that's gravity."
    },
    {
      "id": "EMP",
      "group": "spiritual",
      "name": "Empathy",
      "description": "The emotional and intuitive Stat. It has direct correlation to your Sanity and is a snapshot of your character's overall humanity. Low EMP leaves people cold to themselves and colder to others. It is also the first thing NYTE City takes."
    }
  ],
  /* STAT RULES -- the engine for every stat-derived number. `modifiers` is the
     v4 curve (score -> modifier) used by skill synergy bonuses and derived
     attributes; if you retune the curve, every computed total moves. `base`/`max`
     bound creation and IP raises. `beyondHumanLimits` documents that some
     archetypes exceed 10 (the app extrapolates +1/point above 10, Decision 18).
     `ranges` is reference prose shown to players. UPDATE the `modifiers` map to
     match `stats` if you add a stat. */
  "statRules": {
    "base": 1,
    "max": 10,
    "modifiers": {
      "1": -3,
      "2": -2,
      "3": -1,
      "4": 0,
      "5": 0,
      "6": 0,
      "7": 1,
      "8": 2,
      "9": 3,
      "10": 4
    },
    "beyondTen": { "stepEvery": 5 },
    /* What raising a stat TO each score costs in Stat Points at creation
       (Decision 150). Every stat starts at `base` for free; a point costs 1
       up to 6 and 2 from 7 to 10, so a 10 costs 13 in all. `buyText` is the
       rule as a player reads it. */
    "raiseCost": { "2": 1, "3": 1, "4": 1, "5": 1, "6": 1, "7": 2, "8": 2, "9": 2, "10": 2 },
    "buyText": "Every stat starts at 1 for free. Each point up to 6 costs 1 Stat Point, and each point from 7 to 10 costs 2, so a 10 costs 13 in all.",
    "modifierRuleText": "For each point below 4, a −1 penalty for skills or synergies. For each point above 6, a +1 bonus for skills or synergies.",
    "beyondHumanLimits": "Some Archetypes (Vampires, Werewolves) are not bound by normal human ceilings; their Basic Stats can exceed 10. Once a stat passes 10, gains slow down: 11-15 is +5, 16-20 is +6, 21-25 is +7, and another +1 for every 5 points after that.",
    "ranges": [
      {
        "max": 3,
        "meaning": "Very young or old, an old injury or trauma, poor genetics, or hard living has left a mark. This will matter in play."
      },
      {
        "min": 4, "max": 6,
        "meaning": "Human average. You get by. You don't stand out."
      },
      {
        "min": 7, "max": 9,
        "meaning": "Exceptional. The city notices."
      },
      {
        "min": 10, "max": 10,
        "meaning": "The edge of human potential. Pushing past this comes at a cost."
      }
    ]
  },
  /* DERIVED -- attributes the app COMPUTES from stats; never stored on a
     character. Two `type`s in use: "sumOfModifiers" (base + sum of the modifier
     of each stat in `inputs`, clamped to `floor`) and "percent" (`formula`,
     then clamped to `floor`/`cap`). A `formula` is numbers, never text:
     `{ stat, times, plus }` is stat × times + plus (Decision 135), the same
     shape as a Werewolf's `startingSFR`. `inputs` and `formula.stat` must be
     valid stat ids. TOL and WILL cannot be raised directly by IP (see `ip`).
     A "sumOfModifiers" entry also names its rule for an NPC, read only by
     Engine.npc (Decision 293): `npcRule` "override" (a blank is the formula; a
     typed number is used as typed) or "floor" (a blank is the formula; a typed
     number below it is an error and the formula is used). Missing reads "override".
     To add a derived attribute, copy a block and pick the matching `type`. */
  "derived": [
    {
      "id": "TOL",
      "group": "physical",
      "name": "Tolerance",
      "type": "sumOfModifiers",
      "base": 1,
      "floor": 1,
      "npcRule": "override",
      "inputs": [
        "INT",
        "BOD",
        "COOL"
      ],
      "description": "Your body's endurance: how much strain it can carry before it gives out. Exhaustion lowers it, from a Rupture, a hazard or anything else that wears you down, and each hour of uninterrupted rest gives 1 back. At zero you're Exhausted."
    },
    {
      "id": "WILL",
      "group": "spiritual",
      "name": "Will",
      "type": "sumOfModifiers",
      "base": 1,
      "floor": 1,
      "npcRule": "floor",
      "inputs": [
        "BOD",
        "INT",
        "EMP"
      ],
      "description": "Your defense against intrusion - mental, emotional, or supernatural. It comes into play when something tries to break you from the inside."
    },
    {
      "id": "SAN",
      "group": "mental",
      "name": "Sanity",
      "type": "percent",
      "formula": {
        "stat": "EMP",
        "times": 10
      },
      "floor": 10,
      "cap": 95,
      "modFloor": 10,
      "description": "Your connection to reality and its people, based on EMP alone. No one is perfectly sane: maximum SAN is 95%."
    }
  ],
  /* RESOURCES -- the pools and tracks a character spends or accrues. Each
     sub-key is its own system: `healthLevels` (HL count + HP/level + Pain Level
     thresholds and per-level penalties the app applies to displayed checks,
     Decision 24), `luck` (starting value + CP buy-up + spend actions), `credits`
     (currency symbol/desc; the starting roll lives on each power level, not
     here), `sfr` (supernatural fuel). TOL itself is the strain resource for
     casting -- a Rupture takes it directly (Decision 93). The count that lowers it is Exhaustion (Decision 346), kept on
     the TOL panel (id `tol-spent`) rather than as a pool of its own, so it carries no entry here. Spend
     actions and thresholds are read directly by the Trackers tab -- edit the
     numbers here and the tracker UI follows. */
  "resources": {
    "healthLevels": {
      "hpPerLevel": 5,
      "maxLevels": 10,
      "bodAbove10Rule": "For each point of BOD above 10, the base HP of each Health Level goes up by 1 (HL count stays capped at 10).",
      "painLevels": [
        {
          "level": 0,
          "hlLostThreshold": 0,
          "label": "Pain Level 0",
          "description": "Shock, adrenaline, surface wounds (0-1 HL lost)."
        },
        {
          "level": 1,
          "hlLostThreshold": 2,
          "label": "Pain Level 1",
          "description": "Deep bruising, bleeding, compromised movement (2+ HL lost)."
        },
        {
          "level": 2,
          "hlLostThreshold": 5,
          "label": "Pain Level 2",
          "description": "Fractures, internal damage, failing strength (5+ HL lost)."
        },
        {
          "level": 3,
          "hlLostThreshold": 8,
          "label": "Pain Level 3",
          "description": "Catastrophic injury, survival is uncertain (8+ HL lost)."
        }
      ],
      "painPenaltiesPerLevel": {
        "essenceCheckDiceFloor": 1,
        "breakerCheckPercentFloor": 10,
        "skillChecks": -1,
        "essenceCheckDice": -1,
        "breakerCheckPercent": -5,
        "notes": "Essence Checks can never drop below 1 die. Breaker percentages cannot be reduced below 10%."
      }
    },
    "luck": {
      "startingValue": 4,
      "group": "spiritual",
      "cpCostPerPoint": 1,
      "spend": [
        {
          "id": "boost",
          "action": "Boost the roll",
          "cost": 2,
          "effect": "Increase the face result of a die by 1, and spend more to raise the same die again. A boosted 1 isn't a Botch, and a boosted die never explodes: only a natural roll does. On a Breaker Check, a Boost adds 10 to the target, up to its maximum."
        },
        {
          "id": "explode",
          "action": "Explode the roll",
          "cost": 3,
          "effect": "Roll the die again and add the new result to the total. On a Breaker Check, roll again and keep the better."
        }
      ],
      "refresh": "Luck does not refresh during breaks, pauses, or downtime - only when a session truly ends."
    },
    "credits": {
      "name": "Çredits",
      "symbol": "Ç",
      "description": "A Universal Basic Income keeps you fed, sheltered, and connected. Credits become relevant when you want something beyond survival - gear, favors, transport, information. Tracked as a simple numerical total."
    },
    "crank": {
      "name": "CRANK rep",
      "description": "CRANK is the gray market's job board, on every device in NYTE City. Your rep is your record there: one job at a time, and it doesn't fade. Abandoning a contract is the one thing that follows you. Walking away from a client who broke it first isn't abandoning it, and costs nothing.",
      "jobDone": 1,
      "jobWalkedOut": -2,
      "outcomes": [
        { "id": "done",   "name": "Seen through",        "rep": 1,  "paid": true },
        { "id": "failed", "name": "Failed",              "rep": 0,  "paid": false },
        { "id": "walked", "name": "Abandoned",           "rep": -2, "paid": false },
        { "id": "broken", "name": "The client broke it", "rep": 0,  "paid": false }
      ],
      "belowText": "Below 0: Novice, and every payout is halved.",
      "paidOffText": "Burned is paid off.",
      // The CRANK skims' numbers, read by Skims (src/engine/skims.js). Every list of five runs T1 to T5.
      // A square is [column, row], both 0 to 4, from the top left. A scanner's third number is the way it
      // faces: 0 is north, then clockwise. A board's way in is [0, 4] and its vault [4, 0].
      "skims": {
        "games": [
          { "id": "packet", "name": "Packet War" },
          { "id": "ghost", "name": "Ghost Sweep" },
          { "id": "hound", "name": "Hunter-Killer" },
          { "id": "split", "name": "Split-Die Breach" },
          { "id": "circuit", "name": "Circuit Breach" }
        ],
        // What guards a system: the number you beat in Packet War, and what chases you in Split-Die.
        "names": { "lock": "Cipher", "hunter": "Daemon" },
        "introText": "CRANK’s feed never sleeps. Under the paying jobs there’s a second list: small systems, badly guarded, no client. Nobody pays you for these. People do keep score.",
        // What a character's gear gives a run (Engine.skimGear): the best SMART Deck in use, and 1 more, once, for a worn
        // Hacking Visor or Interface 6. The visor's +1 is this game's own; F49 is still open.
        "gear": {
          "decks": [{ "id": "smart-deck-i", "buffer": 1 }, { "id": "smart-deck-ii", "buffer": 2 }, { "id": "smart-deck-iii", "buffer": 3 }],
          "extra": { "armor": "hacking-visor", "skill": "interface", "rank": 6, "buffer": 1 }
        },
        "tiers": {
          "name": ["Novice", "Competent", "Skilled", "Expert", "Legendary"],
          "win": [25, 75, 200, 500, 1000],
          "cache": [15, 25, 50, 100, 250],
          "diff": [12, 12, 15, 20, 25]
        },
        "rules": {
          "packet": { "trace": [2, 2, 2, 2, 2] },
          "ghost": { "trace": [5, 4, 4, 4, 3], "keys": [0, 1, 1, 2, 2], "walls": [2, 3, 4, 4, 4], "scanners": [2, 2, 3, 4, 4], "beam": [2, 2, 3, 3, 3] },
          "hound": { "trace": [4, 4, 3, 3, 3], "keys": [0, 0, 1, 2, 2], "walls": [3, 4, 4, 5, 5], "hounds": [1, 2, 2, 2, 2], "speed": [2, 3, 3, 5, 6], "blocks": [1, 1, 1, 1, 0] },
          "split": { "trace": [3, 3, 3, 2, 2], "keys": [1, 1, 1, 2, 2], "walls": [3, 4, 5, 5, 6], "hunters": [1, 2, 2, 2, 2], "speed": [2, 3, 3, 3, 4] },
          "circuit": { "trace": [5, 5, 5, 5, 5], "walls": [3, 4, 4, 5, 5], "relays": [2, 2, 1, 1, 0], "clean": [2, 2, 0, 0, 0] }
        },
        // Packet War's stack: by tier, then by board.
        "stacks": [
          [[3, 4, 5, 3, 5], [2, 5, 4, 4, 5], [4, 3, 5, 4, 5], [3, 5, 3, 5, 5], [4, 4, 4, 4, 5]],
          [[4, 5, 6, 4, 5, 5], [3, 6, 5, 5, 5, 5], [5, 4, 6, 5, 4, 5], [4, 6, 4, 6, 4, 5], [5, 5, 5, 4, 5, 5]],
          [[5, 6, 7, 5, 6, 6], [4, 7, 6, 6, 6, 6], [6, 5, 7, 6, 5, 6], [5, 7, 5, 7, 5, 6], [6, 5, 6, 5, 6, 6]],
          [[6, 7, 8, 6, 7, 7], [5, 8, 7, 7, 7, 6], [7, 6, 8, 7, 6, 7], [6, 8, 6, 8, 6, 7], [7, 6, 7, 6, 7, 7]],
          [[7, 8, 9, 7, 8, 9], [6, 9, 8, 8, 9, 8], [8, 7, 9, 8, 8, 8], [7, 9, 7, 9, 8, 8], [8, 8, 8, 7, 9, 8]]
        ],
        "boards": [
          { "id": "BP1", "name": "Metro Core Transit Relay", "walls": [[1, 2], [3, 2], [2, 0], [2, 4], [0, 1], [4, 3]], "caches": [[0, 3], [3, 0]], "keys": [[2, 2], [1, 3]], "relays": [[2, 2], [3, 1]], "scanners": [[0, 2, 1], [4, 2, 3], [1, 0, 2], [3, 4, 0]] },
          { "id": "BP2", "name": "Covenant Medical Clinical Ledger", "walls": [[1, 1], [3, 3], [1, 3], [4, 2], [0, 2], [4, 4]], "caches": [[0, 3], [4, 1]], "keys": [[2, 2], [3, 1]], "relays": [[1, 2], [3, 2]], "scanners": [[2, 0, 2], [0, 1, 1], [4, 3, 3], [2, 4, 0]] },
          { "id": "BP3", "name": "Hyde Dynomat Discreet Node", "walls": [[1, 2], [3, 2], [3, 3], [0, 1], [4, 3], [1, 4]], "caches": [[0, 3], [4, 1]], "keys": [[2, 1], [2, 3]], "relays": [[2, 2], [3, 1]], "scanners": [[0, 2, 1], [4, 2, 3], [1, 0, 2], [3, 4, 0]] },
          { "id": "BP4", "name": "Atlantix Freight Manifest", "walls": [[2, 1], [2, 3], [3, 3], [1, 1], [4, 2], [0, 2]], "caches": [[0, 3], [4, 1]], "keys": [[1, 2], [3, 2]], "relays": [[2, 2], [3, 1]], "scanners": [[0, 1, 1], [4, 3, 3], [3, 0, 2], [1, 4, 0]] },
          { "id": "BP5", "name": "Garden State Black-Manifest", "walls": [[1, 1], [2, 2], [1, 3], [0, 1], [4, 4], [4, 3]], "caches": [[0, 3], [3, 0]], "keys": [[3, 2], [2, 3]], "relays": [[2, 3], [3, 1]], "scanners": [[2, 0, 2], [0, 2, 1], [4, 2, 3], [3, 4, 0]] }
        ]
      },
      "jobs": {
        "text": "Roll d10 on each column or choose manually. Five rolls give you a complete contract — a job type, a client, a target, a location, and a complication that will make it interesting. Not every element needs to drive the scene equally. Sometimes the complication is the whole job. Sometimes the location tells you everything.",
        "tierText": "The tables don't know the crew's tier, but you do, and the client column does most of the scaling for you. A small business owner's extraction pulls a cousin out of a bad apartment; a megacorp executive's pulls a defector out of a tower. Read every entry at the size the client can afford, and reroll anything that doesn't fit.",
        "columns": [
          { "id": "type", "name": "Job Type", "rows": [
            { "name": "Courier", "text": "Move something from one place to another. Legal, illegal, or dangerous — the package doesn't come with a label." },
            { "name": "Extraction", "text": "Get someone out. Whether they want to come is a separate question." },
            { "name": "Espionage", "text": "Steal data, sabotage a facility, or gather intelligence without being noticed." },
            { "name": "Cyberwarfare", "text": "Hack a system, plant something in it, or wipe something out of it." },
            { "name": "Smuggling", "text": "Move illegal goods across a border or through territory that doesn't want them moved." },
            { "name": "Security", "text": "Keep something or someone safe. The threat isn't always obvious at the start." },
            { "name": "Heist", "text": "Take something from somewhere it's being kept." },
            { "name": "Assassination", "text": "Remove a target. The contract specifies low-profile or high-profile. The target rarely cooperates with either." },
            { "name": "Investigation", "text": "Find a missing person, locate an item, or uncover something someone wants buried." },
            { "name": "Blacksite Raid", "text": "Get into a high-risk facility and come back out. Whatever's inside is worth the attempt — probably." }
          ] },
          { "id": "client", "name": "Client", "rows": [
            { "name": "Small Business Owner", "text": "Wants protection, a debt collected, or a competitor handled. Budget is limited; desperation is not." },
            { "name": "Street Gang", "text": "Needs muscle, product moved, or a message delivered. Will pay in Skrip if they pay at all." },
            { "name": "Crime Syndicate", "text": "Wants it handled quietly and completely. No loose ends." },
            { "name": "Corrupt Official", "text": "Needs evidence buried, a rival framed, or something retrieved before anyone asks questions." },
            { "name": "Megacorp Executive", "text": "High pay, high risk. Expect at least one layer of deception built into the contract." },
            { "name": "Underground Resistance", "text": "Aims to disrupt corporate or government control. Pays what they can. Believes in what they're doing." },
            { "name": "Government Agency", "text": "Black ops framing, minimal details, complete deniability. The paperwork doesn't exist." },
            { "name": "Wealthy Socialite", "text": "Needs something done discreetly. The stakes are personal, which makes them unpredictable." },
            { "name": "Rogue VI or Program", "text": "Unusual requests, unconventional payment methods, and ethical complications the client may not recognize as such." },
            { "name": "Unknown Entity", "text": "Every posting is anonymous, but most give their client away through what they want and how they ask. This one doesn't. The job is real. The client is a question mark." }
          ] },
          { "id": "target", "name": "Target", "rows": [
            { "name": "Corporate Executive", "text": "Well-guarded, well-connected, and carrying information worth more than the posted rate." },
            { "name": "Rival Fixer", "text": "Experienced and paranoid. Has their own crew." },
            { "name": "Underground Hacker", "text": "Hard to find, harder to trust, and probably already knows you're coming." },
            { "name": "High-Tech Prototype", "text": "Cyberware, weapon system, or AI component. Multiple parties want it." },
            { "name": "Encrypted Data", "text": "The contents are unknown until they're not. Could be worth more than the contract." },
            { "name": "Political Figure", "text": "Enormous fallout if the job goes loud. The client is counting on it not going loud." },
            { "name": "Gang Leader", "text": "Armed, dangerous, and backed by people who will take the loss personally." },
            { "name": "Contraband Shipment", "text": "High demand from multiple directions. Someone else is already moving on it." },
            { "name": "Automated Security System", "text": "The obstacle is digital. Getting through it is a technical problem until it isn't." },
            { "name": "Unknown Package", "text": "No description. No manifest. Just a location and a pickup." }
          ] },
          { "id": "location", "name": "Location", "rows": [
            { "name": "Corporate Office Tower", "text": "High-tech security, layered access, and staff trained to notice things that don't belong." },
            { "name": "Underground Research Lab", "text": "Off the books. Biological or chemical risk is possible. Nobody official knows it exists." },
            { "name": "Slum Territory", "text": "Gang-controlled, unpredictable, and full of people who've learned to stay out of other people's business." },
            { "name": "Detention Facility", "text": "Getting in requires a plan. Getting out requires a better one." },
            { "name": "Neon Nightclub", "text": "Loud, chaotic, and full of eyes. The noise is cover. So is everyone else." },
            { "name": "Private Penthouse", "text": "Elite security, controlled access, and an owner who expects to be untouchable." },
            { "name": "Black Market Bazaar", "text": "Traders, fixers, and competing interests in a space where everyone is watching everyone else." },
            { "name": "Cargo Ship or Warehouse", "text": "Plenty of cover. Time pressure is almost always a factor." },
            { "name": "The LINK", "text": "The job happens in the digital layer. Physical security is someone else's problem — until it isn't." },
            { "name": "Abandoned Facility", "text": "Empty on paper. Rarely empty in practice." }
          ] },
          { "id": "complication", "name": "Complication", "rows": [
            { "name": "Double-Cross", "text": "The client is setting the crew up. The question is whether they figure it out before or after." },
            { "name": "Unexpected Security", "text": "The location is locked down in ways the intel didn't mention." },
            { "name": "Rival Crew", "text": "Another team is working the same job. Their contract may or may not align with the crew's." },
            { "name": "Corrupt Law Enforcement", "text": "Someone with a badge shows up at exactly the wrong moment." },
            { "name": "Bad Intel", "text": "The job isn't what the posting described. The gap between what was promised and what's true is the real problem." },
            { "name": "Hidden Agenda", "text": "The client wants something beyond what the contract states. Whether that's a problem depends on what it is." },
            { "name": "Hard Deadline", "text": "The window is hours, not days. Everything else adjusts accordingly." },
            { "name": "Heavier Resistance", "text": "More opposition than the tier suggested. Someone upgraded the threat level and didn't update the posting." },
            { "name": "Collateral Stakes", "text": "Completing the job cleanly means making a choice about who else gets caught in it." },
            { "name": "Paranormal Element", "text": "Something not human is involved. It may be incidental. It may be the whole job." }
          ] }
        ]
      },
      "tiers": [
        { "id": "novice",    "name": "Novice",    "rep": 0,  "pay": { "min": 50,    "max": 200 } },
        { "id": "competent", "name": "Competent", "rep": 5,  "pay": { "min": 300,   "max": 800 } },
        { "id": "skilled",   "name": "Skilled",   "rep": 12, "pay": { "min": 1000,  "max": 3000 } },
        { "id": "expert",    "name": "Expert",    "rep": 20, "pay": { "min": 4000,  "max": 8000 } },
        { "id": "legendary", "name": "Legendary", "rep": 30, "pay": { "min": 10000, "max": null }, "offScreen": false /* Scott, GQ28: Legendary work isn't done off-screen (Decision 295) */ }
      ]
    },
    "sfr": {
      "name": "Spiritual Force Rating",
      "description": "The pressure behind a supernatural nature - the energy channeled to activate Powers. No spellcraft check to activate: spend the required SFR and the effect triggers. Rate of Use (RoU) limits the maximum SFR channeled in a single turn. Some Powers drain SFR over time, counting against RoU each turn."
    }
  },
  // 0300, Dice at a glance: d10s have "a hard limit of 10". An Essence Check the sheet asks for starts from no more
  // than this, and Pain and held spells come off what's left (Decision 390, Ken 2026-12-24). Casting pools don't read it.
  "diceRules": { "essenceMaxDice": 10 },

  /* SKILL CHECK RULES -- the dice math the app displays in skill breakdowns and
     check previews. `trained`/`untrained` are the formulas (Decision 8),
     `difficulties` the standard TNs, plus explosion/botch behavior. This is
     reference/display text and the engine's formula source; keep it in sync with
     any change to how checks are computed in the app. */
  "skillCheckRules": {
    "trained": "1d10 + Skill Rank + Primary Stat (full score) + Synergy Bonus (modifier of synergy stat)",
    "untrained": "1d10 + Primary Stat only",
    "difficulties": {
      "Easy": 10,
      "Average": 15,
      "Challenging": 20
    },
    "explosion": "Rolling a 10 lets you roll again and add the result; chains on repeated 10s.",
    "botch": "Rolling a 1: the action fails and the situation gets worse."
  },
  /* POWER LEVELS -- the 4 campaign tiers. The creation wizard reads the chosen
     tier's pools, the `max*` caps (enforced strictly, Decision 10),
     `characterPoints`, and `startingCredits` roll. `statPoints` is a
     `flat` pool or a `rolled` one (base + dice), the GM's pick, stored as
     the character's `creation.statMethod` (Decision 150). `skillPoints` is
     `base` plus the scores of `plusStats`, with no roll. `maxBoost` (the Max Character Point Boost) caps
     how many times any single target, LUCK included, may be CP-boosted
     (Decisions 3 and 218). Archetype
     scaling tables (below) key off these `id`s, so keep the four ids stable.
     `roll` strings are physical dice the player enters -- the app never rolls. */
  "powerLevels": [
    {
      "id": "street",
      "name": "Street Level",
      "order": 1,
      "statPoints": {
        "flat": 45,
        "rolled": { "base": 40, "roll": "1d10" }
      },
      "skillPoints": {
        "base": 40,
        "plusStats": ["INT", "REF"]
      },
      "maxSkillRank": 4,
      "maxBoost": 2,
      "characterPoints": 5,
      "startingCredits": {
        "roll": "3d4",
        "multiplier": 100
      },
      "description": "Where it all begins. Threats consist of thugs, small gangs, local hackers, and the occasional brush with something larger. Magic exists, but rarely crosses your path directly. Conflicts are personal and immediate. Expect a neighborhood to borough-level scope."
    },
    {
      "id": "heroic",
      "name": "Heroic",
      "order": 2,
      "statPoints": {
        "flat": 50,
        "rolled": { "base": 45, "roll": "1d10" }
      },
      "skillPoints": {
        "base": 45,
        "plusStats": ["INT", "REF"]
      },
      "maxSkillRank": 5,
      "maxBoost": 3,
      "characterPoints": 10,
      "startingCredits": {
        "roll": "4d4",
        "multiplier": 100
      },
      "description": "You've proven you can survive the streets. Threats escalate to gang leaders, coordinated hacking groups, and the attention of mid-tier corporate interests. The supernatural world begins to take notice. Expect district to sector-level scope."
    },
    {
      "id": "shadows",
      "name": "Shadows",
      "order": 3,
      "statPoints": {
        "flat": 55,
        "rolled": { "base": 50, "roll": "1d10" }
      },
      "skillPoints": {
        "base": 50,
        "plusStats": ["INT", "REF"]
      },
      "maxSkillRank": 6,
      "maxBoost": 4,
      "characterPoints": 15,
      "startingCredits": {
        "roll": "5d4",
        "multiplier": 100
      },
      "description": "You operate in direct opposition to corporate power, organized crime, and entrenched supernatural forces. Your actions reshape zones and regions, and may draw attention from powers beyond NYTE City."
    },
    {
      "id": "wcd",
      "name": "World Coming Down",
      "order": 4,
      "statPoints": {
        "flat": 60,
        "rolled": { "base": 55, "roll": "1d10" }
      },
      "skillPoints": {
        "base": 55,
        "plusStats": ["INT", "REF"]
      },
      "maxSkillRank": 7,
      "maxBoost": 5,
      "characterPoints": 20,
      "startingCredits": {
        "roll": "5d10",
        "multiplier": 100
      },
      "description": "The highest starting scale of play. Threats include the full weight of corporations, criminal empires, and supernatural entities capable of destabilizing entire regions - or the world itself. Survival may not be the only question; what survives with you becomes just as important."
    }
  ],
  /* SKILLS -- the 36-skill catalog (11 combat / 9 utility / 16 general). Each entry's
     `primaryStat` and `synergyStat` MUST be valid stat ids (a wrong id -- e.g.
     legacy "BODY" -- is auto-normalized where known and otherwise flagged, not
     crashed; Decision 22). `category` drives table grouping on the sheet.
     `covers` is the bullet list shown under the skill's "?" expander. Character
     files reference skills by `id`, so adding is safe but renaming an id is not.
     A Professional subtype's `focusedSkills.ids` name skills here by id, and
     `focusedSkills.choose.category` names a `category` (Decision 134).
     `melee: true` marks a Skill whose weapons are melee ones (a grenade's Skill is Melee, so a
     grenade is a melee weapon, Decision 248); a weapon that attacks with any other Skill is ranged.
     `attack: true` marks a Skill an attack is rolled with. Only an encounter row's rolls read it (Decision 336). */
  "skills": [
    {
      "id": "archery",
      "name": "Archery",
      "searchWords": ["shoot", "bow"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "COOL",
      "flavorLine": "Archery is older than the LINK. That's not a weakness.",
      "description": "The ability to use bows, crossbows, slings, and slingshots effectively.",
      "covers": [
        "Targeted shots with bows or slings",
        "Rapid reloads and sustained ranged attacks",
        "Use of mechanical aids such as compound bows"
      ]
    },
    {
      "id": "beam-weapons",
      "name": "Beam Weapons",
      "searchWords": ["shoot", "gun", "laser"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "TECH",
      "flavorLine": "Energy doesn’t care about cover. Neither does the person holding it.",
      "description": "The ability to operate weapons that fire energy, including continuous beams or pulsed energy projectiles.",
      "covers": [
        "Attacking with Laser rifles and plasma pistols",
        "Working with Energy pulse projectors",
        "Maintaining aim and control under recoil or energy discharge"
      ],
      "notes": [
        "Does not include magical energy or supernatural powers."
      ]
    },
    {
      "id": "combat-sense",
      "name": "Combat Sense",
      "category": "combat",
      "primaryStat": "REF",
      "synergyStat": "INT",
      "initiative": true,
      "flavorLine": "The half-second between noticing and reacting is where most people die.",
      "description": "The ability to perceive and react to threats in combat. Used to determine initiative and situational awareness.",
      "covers": [
        "Recognizing threats and prioritizing targets",
        "Reacting to ambushes or sudden attacks",
        "Tactical awareness under stress"
      ]
    },
    {
      "id": "dodge",
      "name": "Dodge",
      "searchWords": ["evade"],
      "category": "combat",
      "primaryStat": "REF",
      "synergyStat": "MOB",
      "flavorLine": "Everyone thinks they can dodge. They're right, once.",
      "description": "The ability to avoid attacks or evade damage from traps and environmental hazards.",
      "covers": [
        "Sidestepping strikes",
        "Dodging projectiles or area effects",
        "Escaping hazardous terrain during combat"
      ]
    },
    {
      "id": "handguns",
      "name": "Handguns",
      "searchWords": ["shoot", "gun", "pistol"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "COOL",
      "flavorLine": "Everyone in NYTE City has one. Not everyone knows what to do after the first shot.",
      "description": "The ability to use semi-automatic, single-handed firearms, including pistols, revolvers, and small-caliber wrist-mounted weapons.",
      "covers": [
        "Accurate single-handed shooting",
        "Quick reloading under pressure",
        "Maintaining aim while moving"
      ]
    },
    {
      "id": "heavy-weapons",
      "name": "Heavy Weapons",
      "searchWords": ["shoot", "gun", "rocket"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "BOD",
      "flavorLine": "The conversation’s already over. This is the punctuation.",
      "description": "The ability to operate large-caliber and mounted weapons, including vehicle-mounted guns, grenade launchers, and rocket launchers.",
      "covers": [
        "Maintaining aim with heavy recoil",
        "Targeting multiple or distant enemies",
        "Using mounted or vehicle-based weapon systems"
      ]
    },
    {
      "id": "martial-arts",
      "melee": true,
      "attack": true,
      "picks": [
        {
          "id": "style",
          "label": "Martial Arts style",
          "type": "option",
          "count": 2,
          "optional": true,
          "distinct": true,
          "addInPlay": true,
          "addText": "Add a style",
          "note": "Up to two at creation. More may be trained later in play.",
          "from": { "optionsFrom": "styles" }
        }
      ],
      "maneuvers": [
        { "id": "grapple", "name": "Grapple", "inflicts": "grappled" },
        { "id": "knockdown", "name": "Knockdown", "inflicts": "prone" },
        { "id": "disarm", "name": "Disarm", "inflicts": "disarmed" },
        { "id": "stun", "name": "Stun", "inflicts": "stunned" }
      ],
      "name": "Martial Arts",
      "searchWords": ["fight", "punch", "kick", "wrestle"],
      "category": "combat",
      "primaryStat": "REF",
      "synergyStat": "BOD",
      "flavorLine": "A weapon can be taken. A form can't.",
      "description": "The ability to fight unarmed or with specialized techniques, including strikes, holds, and maneuvers.",
      "covers": [
        "Hand-to-hand combat techniques",
        "Defensive maneuvers, parries, and grapples",
        "Use of specialized weapons integral to a Martial Art"
      ],
      "notes": [
        "Choose up to two Martial Arts styles at creation. You may train additional styles later in play.",
        "Each style trained grants its own bonus."
      ],
      "styles": [
        {
          "id": "commando",
          "name": "Commando",
          "bonus": "+1 Stun",
          "maneuver": "stun",
          "amount": 1
        },
        {
          "id": "escrima",
          "name": "Escrima",
          "bonus": "+1 Disarm",
          "maneuver": "disarm",
          "amount": 1
        },
        {
          "id": "jujitsu",
          "name": "Jujitsu",
          "bonus": "+1 Grapple",
          "maneuver": "grapple",
          "amount": 1
        },
        {
          "id": "karate",
          "name": "Karate",
          "bonus": "+1 Stun",
          "maneuver": "stun",
          "amount": 1
        },
        {
          "id": "krav-maga",
          "name": "Krav Maga",
          "bonus": "+1 Disarm",
          "maneuver": "disarm",
          "amount": 1
        },
        {
          "id": "kung-fu",
          "name": "Kung Fu",
          "bonus": "+1 Knockdown",
          "maneuver": "knockdown",
          "amount": 1
        },
        {
          "id": "custom",
          "name": "Custom Style",
          "bonus": "Talk with GM to determine bonus"
        }
      ]
    },
    {
      "id": "melee",
      "melee": true,
      "name": "Melee",
      "searchWords": ["fight", "sword", "knife", "stab", "throw", "grenade"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "BOD",
      "flavorLine": "When the gun jams, the knife doesn't.",
      "description": "The ability to use handheld, improvised, and thrown weapons effectively, including knives, clubs, chair legs, shuriken, grenades, and similar items. Also used when taking the Parry action.",
      "covers": [
        "Close-quarters combat with melee weapons",
        "Improvised weapons and thrown objects",
        "Defensive Parry techniques"
      ]
    },
    {
      "id": "rifles",
      "name": "Rifles",
      "searchWords": ["shoot", "gun", "sniper", "shotgun"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "COOL",
      "flavorLine": "Distance is a luxury. Patience is a skill.",
      "description": "The ability to operate rifles, including urban combat rifles, shotguns, and sniper rifles.",
      "covers": [
        "Accurate long-range shooting",
        "Rapid follow-up shots under stress",
        "Sustained fire in combat situations"
      ]
    },
    {
      "id": "smgs",
      "name": "SMGs",
      "searchWords": ["shoot", "gun"],
      "category": "combat",
      "attack": true,
      "primaryStat": "REF",
      "synergyStat": "COOL",
      "flavorLine": "Close. Fast. Loud. In that order.",
      "description": "The ability to operate submachine guns, covering weapons capable of burst or full-automatic fire.",
      "covers": [
        "Maintaining control during automatic fire",
        "Accurate suppression and rapid engagement",
        "Targeting multiple opponents in close to mid-range"
      ]
    },
    {
      "id": "tactics",
      "name": "Tactics",
      "category": "combat",
      "primaryStat": "INT",
      "synergyStat": "EMP",
      "flavorLine": "Positioning wins fights. Everything else just decides how long they take.",
      "description": "Applied understanding of combat strategy and positioning.",
      "covers": [
        "Assessing combat situations",
        "Identifying advantages and weaknesses",
        "Determining effective courses of action"
      ],
      "notes": [
        "Awareness identifies the situation; Tactics determines how to act on it.",
        "The GM may provide guidance based on available information."
      ]
    },
    {
      "id": "basic-tech",
      "name": "Basic Tech",
      "searchWords": ["fix", "mechanic"],
      "category": "utility",
      "primaryStat": "INT",
      "synergyStat": "TECH",
      "flavorLine": "Everything in NYTE City is held together by someone who knows which wire not to pull.",
      "description": "General knowledge and practical use of mechanical, vehicular, and common technologies.",
      "covers": [
        "Repair and maintenance of everyday devices",
        "Mechanical systems and basic electronics",
        "Vehicles and non-specialized machinery"
      ]
    },
    {
      "id": "cybernetics",
      "name": "Cybernetics",
      "category": "utility",
      "primaryStat": "TECH",
      "synergyStat": "INT",
      "flavorLine": "The body is hardware. Cybernetics is the warranty work.",
      "description": "Knowledge and manipulation of cybernetic implants, limbs, and integrated systems.",
      "covers": [
        "Installation, removal, and modification of cyberware",
        "Diagnosing cybernetic malfunctions",
        "Understanding implant–system interactions"
      ]
    },
    {
      "id": "demolitions",
      "name": "Demolitions",
      "searchWords": ["bomb", "defuse"],
      "category": "utility",
      "primaryStat": "TECH",
      "synergyStat": "COOL",
      "flavorLine": "The placement is everything. The rest is just timing.",
      "description": "The creation, placement, and disarming of explosive devices.",
      "covers": [
        "Plastic explosives, IEDs, and industrial explosives",
        "Timers, detonators, and triggering mechanisms",
        "Safe neutralization of explosive threats"
      ],
      "notes": [
        "Does not include grenade or rocket launchers (see Heavy Weapons Skill)"
      ]
    },
    {
      "id": "engineering",
      "name": "Engineering",
      "category": "utility",
      "primaryStat": "TECH",
      "synergyStat": "INT",
      "flavorLine": "Basic Tech fixes what’s broken. Engineering decides what gets built next.",
      "description": "Advanced technical expertise in the design and manipulation of complex systems.",
      "covers": [
        "Advanced electronics and circuitry",
        "Experimental or cutting-edge technologies",
        "Designing, modifying, or improving complex devices"
      ]
    },
    {
      "id": "interface",
      "name": "Interface",
      "searchWords": ["hack", "hacking", "computer"],
      "category": "utility",
      "primaryStat": "INT",
      "synergyStat": "TECH",
      "flavorLine": "NYTE City has a second skin. Most people live on the surface.",
      "description": "Direct interaction with the LINK through a tactile or neural interface.",
      "covers": [
        "Navigation of digital environments",
        "Espionage, intrusion, and data extraction",
        "LINK-based actions performed by digilantes"
      ]
    },
    {
      "id": "medical",
      "name": "Medical",
      "searchWords": ["heal", "doctor", "first aid", "medicine", "surgery"],
      "category": "utility",
      "primaryStat": "TECH",
      "synergyStat": "COOL",
      "flavorLine": "Field medicine isn't about saving lives. It's about buying time.",
      "description": "Training in diagnosing and treating injuries and illnesses.",
      "covers": [
        "Trauma care and emergency stabilization",
        "Use of medical tools and supplies",
        "Treatment of disease, toxins, and physical harm"
      ]
    },
    {
      "id": "programming",
      "name": "Programming",
      "searchWords": ["code", "computer"],
      "category": "utility",
      "primaryStat": "INT",
      "synergyStat": "TECH",
      "flavorLine": "Code doesn't argue. It does exactly what you wrote, including the mistakes.",
      "description": "The creation and modification of software systems.",
      "covers": [
        "Writing and altering programs",
        "Creating viruses, scripts, and utilities",
        "Debugging and software analysis"
      ]
    },
    {
      "id": "robotics",
      "name": "Robotics",
      "category": "utility",
      "primaryStat": "TECH",
      "synergyStat": "INT",
      "flavorLine": "They don’t get tired. They don’t get scared. Someone still has to tell them what to do.",
      "description": "Knowledge of robotic systems combining mechanics, electronics, and software.",
      "covers": [
        "Construction and modification of robots",
        "Disabling or reprogramming robotic systems",
        "Working with autonomous (Drones) and semi-autonomous machines"
      ]
    },
    {
      "id": "security",
      "name": "Security",
      "searchWords": ["lockpick", "alarm"],
      "category": "utility",
      "primaryStat": "REF",
      "synergyStat": "INT",
      "flavorLine": "Every security system was designed by someone. That someone had assumptions.",
      "description": "Understanding and exploitation of security measures.",
      "covers": [
        "Physical security layouts and guard procedures",
        "Surveillance systems and electronic locks",
        "Identifying vulnerabilities in security design"
      ]
    },
    {
      "id": "acrobatics",
      "name": "Acrobatics",
      "category": "general",
      "primaryStat": "REF",
      "synergyStat": "BOD",
      "flavorLine": "Falling is easy. Falling and landing somewhere useful takes practice.",
      "description": "Physical agility, balance, and coordination.",
      "covers": [
        "Tumbling and balance",
        "Parkour and agile movement",
        "Acrobatic feats in dynamic environments"
      ]
    },
    {
      "id": "athletics",
      "name": "Athletics",
      "searchWords": ["swim"],
      "category": "general",
      "primaryStat": "BOD",
      "synergyStat": "REF",
      "flavorLine": "NYTE City is vertical, hostile, and fast. Athletics is the tax you pay to move through it.",
      "description": "Physical strength, stamina, and gross motor capability.",
      "covers": [
        "Running, climbing, and jumping",
        "Lifting, pushing, and pulling",
        "Feats of strength and endurance"
      ]
    },
    {
      "id": "awareness",
      "name": "Awareness",
      "searchWords": ["notice", "perception", "spot", "listen"],
      "category": "general",
      "primaryStat": "INT",
      "synergyStat": "EMP",
      "flavorLine": "What you don't notice doesn't care.",
      "description": "Perceptiveness and attention to detail.",
      "covers": [
        "Visual, auditory, and sensory observation",
        "Detecting threats or anomalies",
        "Noticing subtle environmental or behavioral cues"
      ]
    },
    {
      "id": "deception",
      "name": "Deception",
      "searchWords": ["lie", "deceive"],
      "category": "general",
      "primaryStat": "MAG",
      "synergyStat": "INT",
      "flavorLine": "Everyone's working with a version of the truth. Deception is authoring theirs.",
      "description": "The ability to mislead, misdirect, or lie to influence others' perceptions.",
      "covers": [
        "Lying, bluffing, and maintaining cover stories",
        "Creating false impressions or misleading narratives",
        "Concealing true intentions",
        "Recognizing and resisting deception"
      ],
      "notes": [
        "Outcomes reflect the degree of confusion, doubt, or misperception, not forced actions",
        "Can be opposed by the target’s Deception skill"
      ]
    },
    {
      "id": "disguise",
      "name": "Disguise",
      "category": "general",
      "primaryStat": "COOL",
      "synergyStat": "MAG",
      "flavorLine": "The face you were born with is one option.",
      "description": "The ability to convincingly appear as another person.",
      "covers": [
        "Altering physical appearance",
        "Mimicking mannerisms and voice",
        "Adopting lifestyles or personas"
      ]
    },
    {
      "id": "intimidation",
      "name": "Intimidation",
      "searchWords": ["scare", "threaten", "intimidate", "bully"],
      "category": "general",
      "primaryStat": "COOL",
      "synergyStat": "MAG",
      "flavorLine": "Not everyone needs to be convinced. Some people just need to understand the cost.",
      "description": "The ability to influence others through fear, threat, or presence.",
      "covers": [
        "Creating hesitation, uncertainty, or caution in others",
        "Using posture, tone, or reputation to assert dominance",
        "Reading and exploiting others’ fear responses",
        "Recognizing and resisting Intimidation"
      ],
      "notes": [
        "Outcomes reflect increased leverage, temporary compliance, or hesitation, not forced actions",
        "Can be opposed by the target’s Intimidation skill"
      ]
    },
    {
      "id": "intuition",
      "name": "Intuition",
      "category": "general",
      "primaryStat": "EMP",
      "synergyStat": "INT",
      "flavorLine": "By the time you can explain it, it's already too late to act on it.",
      "description": "Instinctive understanding of people and situations.",
      "covers": [
        "Reading body language and tone",
        "Sensing deception or hidden motives",
        "Gut reactions to social interactions"
      ]
    },
    {
      "id": "investigation",
      "name": "Investigation",
      "searchWords": ["investigate", "clue"],
      "category": "general",
      "primaryStat": "INT",
      "synergyStat": "TECH",
      "flavorLine": "Everything leaves a trace. Investigation is knowing which ones matter.",
      "description": "Systematic gathering and analysis of information.",
      "covers": [
        "Research and data analysis",
        "Interviews and questioning",
        "Digital searches and information tracing"
      ]
    },
    {
      "id": "occult-lore",
      "name": "Occult Lore",
      "category": "general",
      "primaryStat": "INT",
      "synergyStat": "COOL",
      "flavorLine": "Most people are happier not knowing. Most people also don't survive long enough for it to matter.",
      "description": "Knowledge of supernatural phenomena and hidden truths.",
      "covers": [
        "True magic and occult practices",
        "Knowledge of Monsters and otherworldly entities",
        "Supernatural classifications and myths"
      ]
    },
    {
      "id": "persuasion",
      "name": "Persuasion",
      "searchWords": ["convince", "persuade", "negotiate", "haggle", "bribe"],
      "category": "general",
      "primaryStat": "MAG",
      "synergyStat": "COOL",
      "flavorLine": "People do what they want to do. Persuasion is making them want to do something else.",
      "description": "The ability to influence others through reasoned argument, negotiation, or appeal.",
      "covers": [
        "Convincing others to consider your point of view",
        "Shaping decisions, opinions, or cooperation through dialogue",
        "Anticipating objections and countering them effectively",
        "Recognizing and resisting Persuasion"
      ],
      "notes": [
        "Outcomes reflect increased willingness, openness, or temporary cooperation, not forced actions",
        "Can be opposed by the target’s Persuasion skill"
      ]
    },
    {
      "id": "pilot",
      "name": "Pilot",
      "searchWords": ["drive", "driving", "car"],
      "category": "general",
      "primaryStat": "REF",
      "synergyStat": "INT",
      "flavorLine": "The vehicle does what physics allows. The pilot decides what that means.",
      "description": "The ability to operate any vehicle, mech, or steerable machine at speed and under pressure.",
      "covers": [
        "Cycles, grounders, and jumpers",
        "Watercraft and specialized transports",
        "Maneuvering any steerable vehicle, including Rigs"
      ]
    },
    {
      "id": "seduction",
      "name": "Seduction",
      "searchWords": ["flirt", "seduce", "charm"],
      "category": "general",
      "primaryStat": "MAG",
      "synergyStat": "EMP",
      "flavorLine": "The most dangerous thing in the room is rarely armed.",
      "description": "The ability to influence others through charm, allure, and personal presence.",
      "covers": [
        "Creating attraction or interest that can sway choices",
        "Leveraging appearance, personality, or body language",
        "Reading social cues and emotional responses",
        "Recognizing and resisting Seduction"
      ],
      "notes": [
        "Outcomes reflect temporary influence, attention, or willingness, not forced actions",
        "Can be opposed by the target’s Seduction skill"
      ]
    },
    {
      "id": "stealth",
      "name": "Stealth",
      "searchWords": ["sneak", "hide", "follow", "tail"],
      "category": "general",
      "primaryStat": "REF",
      "synergyStat": "COOL",
      "flavorLine": "Presence is a choice. So is absence.",
      "description": "Avoiding detection through concealment and quiet movement.",
      "covers": [
        "Hiding and shadowing",
        "Silent movement",
        "Evading visual, auditory, or sensor-based detection"
      ]
    },
    {
      "id": "streetwise",
      "name": "Streetwise",
      "searchWords": ["bribe", "contacts", "rumor"],
      "category": "general",
      "primaryStat": "INT",
      "synergyStat": "EMP",
      "flavorLine": "Every city has an official map. NYTE City has another one underneath.",
      "description": "Knowledge of the criminal and underground landscape of NYTE City.",
      "covers": [
        "Gray and black markets",
        "Pawn shops, fixers, and safe houses",
        "The Labyrinth and other shadow networks"
      ]
    },
    {
      "id": "survival",
      "name": "Survival",
      "category": "general",
      "primaryStat": "BOD",
      "synergyStat": "INT",
      "flavorLine": "Comfort is a city concept. Survival is what's left when the city isn't.",
      "description": "Endurance and self-sufficiency in hostile environments.",
      "covers": [
        "Locating food, water, and shelter",
        "Navigating wilderness or ruined areas",
        "Avoiding environmental hazards and predators"
      ]
    },
    {
      "id": "tracking",
      "name": "Tracking",
      "searchWords": ["follow", "trail", "hunt"],
      "category": "general",
      "primaryStat": "INT",
      "synergyStat": "EMP",
      "flavorLine": "In NYTE City, nothing disappears. It just moves.",
      "description": "Following trails to locate a target.",
      "covers": [
        "Physical tracking of people or creatures",
        "Digital and data-based tracking",
        "Interpreting signs, patterns, and residual evidence"
      ]
    }
  ],
  // F10 closed 2026-09-02. Both halves are done: the catalog gained Occult Lore
  // and Survival in the CRB v4 pass, and archetypes.professional was renamed to
  // match in the same pass -- which mattered then, because focused-skill
  // matching was by NAME, not id (it's by id since Decision 134). The flag outlived the work it described and was still
  // rendering to players; the whole block is removed rather than set to false,
  // because dead data that looks live is the defect class this batch closes.
  /* CLASSIFICATIONS -- what kind of being an archetype is (Decision 152). Every
     archetype names one in `classification`. `advantages` says which Advantages
     it may buy: "all", or "universal" (only those with `universal: true`).
     `writeIn: true` takes the player's own words for what they are (Other and
     Magical being, Decision 153); only a write-in archetype offers a pick of classification.
     Disadvantages are open to every classification. Werewolves and Vampires
     start with a great deal of power; the Mortal-only Advantages close some of
     that gap.
     `chrome` (Decision 347) says what chrome the body takes: "all", "unpowered" (mechanical and single-use parts, no
     NCI) or "none"; `chromeNote` is the reason a player reads. An archetype, a specialization, an Advantage or a
     Disadvantage may carry the same two keys. The most specific of classification, archetype and specialization
     sets it, and a trait only narrows. Read by Engine.chromeAllowed. */
  "classifications": [
    {
      "id": "mortal",
      "name": "Mortal",
      "description": "Human, whatever they've done to themselves. Every Advantage is open to them.",
      "advantages": "all",
      "chrome": "all",
      "chromeNote": ""
    },
    {
      "id": "supernatural",
      "name": "Supernatural",
      "description": "Something more than human, and powerful from the first night. Only the Universal Advantages are open to them.",
      "advantages": "universal",
      "chrome": "none",
      "chromeNote": "Supernatural bodies don't take chrome."
    },
    {
      "id": "magical-being",
      "name": "Magical being",
      "description": "Older than the city, or from somewhere beside it: the fae and their kind. Only the Universal Advantages are open to them.",
      "advantages": "universal",
      "writeIn": true,
      "chrome": "none",
      "chromeNote": "A magical being's body doesn't take chrome."
    },
    {
      "id": "other",
      "name": "Other",
      "description": "None of these, or something the city has no word for. Every Advantage is open to them.",
      "advantages": "all",
      "writeIn": true,
      "chrome": "all",
      "chromeNote": ""
    }
  ],
  /* Decision 231: how an Advantage's or Disadvantage's computed `grants` row reads as a tag. One template per
     grants type, filled from the row's own fields, so the words follow the numbers. `{action}` and `{cost}` are the
     LUCK spend a `luckCost` row shifts (cost + delta, never below 0); `{kind}` is "Minor" or "Major". A rule row
     ({ "type": "rule" }) is the table's, carries its own `ruleText`, and the engine skips it. `creationOnly` is read
     off the entry's own flag. Read by Engine.effectTagsFor. */
  "effectTags": {
    "chromeSanFree": "No Maximum SAN lost to chrome",
    "chromeUpkeepFree": "Chrome needs no Maintenance and never rejects",
    "skillPoints": "+{perRank} Skill Points per rank",
    "hpPerLevel": "+{perRank} max HP on every Health Level per rank",
    "naturalArmor": "+{perRank} Natural Armor per rank; Armor Piercing doesn't touch it, unless it's a spell",
    "luckCost": "LUCK: {action} costs {cost}",
    "milestone": "A {kind} Milestone at rank {atRank}",
    "painLevel": "Pain Level +{amount} once you're hurt",
    "painLevelAlways": "Pain Level +{amount}, hurt or not",
    "painIgnore": "Ignore {perRank} Pain Level a rank",
    "healTimes": "Rest heals {ranks}",
    "meleeTakenMinus": "Melee and Martial Arts damage to you −{minus}",
    "meleeTakenHalve": "Melee and Martial Arts damage to you halved (never below {floor})",
    "headBonus": "A hit to your head doesn't double",
    "creationOnly": "Creation only",
    "checkMod": "{amount} on checks with {skills}",
    "checkModWhen": "{amount} on checks with {skills} {whenText}",
    "kicker": "+{die} Kicker Die on {skills} checks",
    "takeX": "Take {x} on {skills}; choose before you roll",
    "takeXWhen": "Take {x} on {skills} {whenText}; choose before you roll",
    "failOn": "{skills} checks fail on a natural {faces} (a 1 still botches)",
    "failOnWhen": "{skills} checks fail on a natural {faces} {whenText} (a 1 still botches)",
    "explodeOn": "Explodes on a natural {faces}: {skills}",
    "visibilityAttacks": "{levels} don't apply to your attacks",
    "visibilityAwareness": "No {names} penalty on visual Awareness checks",
    "derivedMod": "Max {stat} {amount}",
    "derivedModPerRank": "Max {stat} {amount} per rank",
    "statMax": "{stat} max {max}",
    "startingCredits": "+Ç{amount} to start",
    "crankStart": "Starts CRANK rep at {ranks}, by rank",
    "crankStartPerRank": "Starts CRANK rep {amount} a rank",
    "pickedSkill": "the Skill you choose"
  },
  /* Decision 233: the light levels 0530 (Visibility) sets, read by a `visibility` grants row (Night Vision), which names
     the ones it ignores. `attack` is the penalty to an attack against a target in that light. Read by Engine.attackNotes. */
  "visibility": [
    { "id": "bright", "name": "Bright", "attack": 0, "description": "Bright refers to areas with ample natural or artificial light that do not impede visibility in any way." },
    { "id": "dim",    "name": "Dim",    "attack": -1, "description": "Dim refers to areas with poor lighting, flickering neon or half-lit warehouses that make it difficult to determine distance, shape, or color." },
    { "id": "dark",   "name": "Dark",   "attack": -3, "description": "Dark refers to moonlit alleyways, the tunnels of the Underground, or a warehouse floor on backup power bathed in dark red light." },
    { "id": "blind",  "name": "Blind",  "attack": -5, "description": "Blind means the area is so choked with smoke, the lights are completely out, or a flashbang just went off in your face. Either way, you’re attacking a memory, not a target." }
  ],
  /* Decision 233: how a Skill's row says what a trait does to its check, filled from the same rows the engine computes
     from. `{total}` is X plus the whole check; `{names}` the levels a `visibility` row ignores ("Dim or Dark"), `{levels}`
     those with their attack penalty. Read by Engine.skillLine and Engine.attackNotes. */
  "skillRowText": {
    "takeX": "Take {x}: {total} (choose before you roll)",
    "takeXWhen": "Take {x}: {total} {whenText} (choose before you roll)",
    "takeXKicker": "Take {x}: {total} + {kickers} (choose before you roll)",
    "takeXKickerWhen": "Take {x}: {total} + {kickers} {whenText} (choose before you roll)",
    "kickerWhen": "+{die} {whenText}",
    "failOn": "Fails on a natural {faces} (a 1 still botches)",
    "failOnWhen": "Fails on a natural {faces} {whenText} (a 1 still botches)",
    "explodeOn": "Explodes on a natural {faces}",
    "checkModWhen": "{amount} {whenText}",
    "visibilityAwareness": "No {names} penalty on visual checks",
    "visibilityAttacks": "{levels} don't apply to your attacks",
    "visibilityShiftAttacks": "In {from}, your attacks take {penalty} instead of {was}",
    "visibilityShiftAttacksMore": "in {from}, {penalty} instead of {was}",
    "visibilityShiftAwareness": "{from} counts as {to}",
    "visibilityShiftAwarenessMore": "{from} as {to}",
    "visibilityChecks": "{amount} to every check in {levels}",
    "visibilityChecksEach": "{amount} in {levels}"
  },
  /* Decision 287 (W133): the game's words a sentence on the sheet can name, and where each one's rule lives. `forms` are exact
     words, case kept; `{n}` stands for a number. A row's tip reads `from` (a rule this file already holds: a light level, a
     Pain Level, a skillCheckRules key, a derived stat, LUCK, the Milestone cadence; `stats` and `conditions` take their forms
     from those lists), points at a rule the data holds by its path (`from.rule`, one of armorRules, weaponRules, spellcraftRules,
     skillCheckRules, resources, tag, ip, damageRules, recoveryRules) or quotes the CRB (`description`, from `bookSource`). `title` heads
     the tip. A row with `forms` is a trigger inside the sheet's sentences; one without is only a word (Every word, Help), K2. Read by
     Engine.termSpans, Engine.term and Engine.word. */
  "gameTerms": [
    { "id": "bright", "forms": ["Bright"], "from": { "visibility": "bright" } },
    { "id": "dim", "forms": ["Dim"], "from": { "visibility": "dim" } },
    { "id": "dark", "forms": ["Dark"], "from": { "visibility": "dark" } },
    { "id": "blind", "forms": ["Blind"], "from": { "visibility": "blind" } },
    { "id": "pain-level", "forms": ["Pain Level {n}"], "from": { "painLevel": "{n}" } },
    { "id": "kicker-die", "title": "Kicker Die", "forms": ["Kicker Die", "Kicker Dice", "Kicker die", "kicker die"], "bookSource": "0300 Core Mechanics, Kicker Die",
      "description": "Sometimes circumstances give you an edge. In these cases, a Skill Check may include Kicker die. You may see it written as an additional die (such as d10+d4). Roll the d10 as normal, then roll the kicker die and add it to the result." },
    { "id": "overdraw", "title": "Overdraw", "bookSource": "0470 Cybernetics, Overdraw",
      "description": "You may deliberately activate systems whose combined Energy exceeds your current capacity. Every point of active Energy above your capacity inflicts 1 point of Exhaustion (reducing current TOL by 1) at the end of the round. Powering back down within your capacity on a later turn stops further Exhaustion immediately." },
    { "id": "integration", "title": "Integration", "bookSource": "0470 Cybernetics, Integration",
      "description": "The break-in period after installation while nerves and hardware learn to trust each other, during which a newly installed powered system draws double Energy. Spending Downtime calibrating the hardware with a successful Cybernetics skill check (Difficulty 15; +5 with a Cybernetics Maintenance Kit) reduces the remaining Integration window by 1 session." },
    { "id": "rejection", "title": "Rejection", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "Tissue hostility toward foreign hardware, prevented through routine Maintenance and risking performance loss when neglected." },
    { "id": "energy-capacity", "title": "Energy Capacity", "bookSource": "0470 Cybernetics, Energy",
      "description": "Active systems draw their listed Energy cost, and your safe Energy capacity is TOL. When you operate inside your Energy ceiling, TOL does not deplete." },
    { "id": "auxiliary-power", "title": "Auxiliary Power", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "A reserve power buffer built into an NCI. When Exhaustion drains the body's Tolerance to zero, Aux steps in long enough to keep your chrome online — until you push it too far." },
    { "id": "system-failure", "title": "System Failure", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "A live crash triggered by EMP, electrical trauma, physical damage, or pushing past Exhaustion on Auxiliary Power. Resolved with a Sanity Breaker Check and a roll on the System Failure Table." },
    { "id": "encounter", "title": "Encounter", "bookSource": "0300 Core Mechanics, Lexicon",
      "description": "Any scene the GM frames in structured turns (Combat, Social, or Environmental). If the GM isn’t running turns, you’re outside of an encounter." },
    { "id": "round", "title": "Round", "bookSource": "0300 Core Mechanics, Lexicon",
      "description": "One full pass through the turn order during an encounter." },
    { "id": "scene", "title": "Scene", "bookSource": "0500 Playing the Game",
      "description": "A stretch of play where a situation runs into a decision you make. What carries into the next one is fallout." },
    { "id": "standby", "title": "Standby", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "A forced low-power shutdown triggered by System Failure, Fragmentation, or EMP exposure, taking affected systems offline until they reboot or receive field repair." },
    { "id": "fragmentation", "title": "Fragmentation", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "Severe neural-hardware feedback triggered by extreme system stress or a bad System Failure roll. While Fragmented, you are Disoriented (−1 to all rolls), suffer an additional −2 penalty to all checks involving cyberware, and one active powered system drops to Standby at random each round." },
    { "id": "electromagnetic-sheath", "title": "Electromagnetic Sheath (EMS)", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "A nanotech shielding layer woven through NCI-linked hardware. Absorbs EMP bursts and electrical surges automatically until its rating is spent." },
    { "id": "firewall", "title": "Firewall", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "An NCI's active digital defense against wireless intrusion and Hijacking, rolled as an Opposed Essence Check." },
    { "id": "neurostatic-buffer", "title": "Neurostatic Buffer (NSB)", "bookSource": "0470 Cybernetics, Lexicon",
      "description": "An NCI damping layer that stabilizes neural feedback during a crash, adding a percentage bonus to System Failure Breaker Checks (never above 95%)." },
    { "id": "take-x", "title": "Take X", "forms": ["Take {n}"], "bookSource": "0300 Core Mechanics, Take X",
      "description": "Some abilities let you choose reliability over risk. When a feature says Take X (such as “Take 5”), treat the d10 result as X instead of rolling. Because you don’t roll, the result cannot explode and cannot botch. You can always choose to roll instead. Some moments are worth the risk." },
    { "id": "explode", "title": "Explodes", "forms": ["Explodes", "explodes", "explode"], "from": { "check": "explosion" } },
    { "id": "botch", "title": "Botch", "forms": ["botches", "botch", "Botch"], "from": { "check": "botch" } },
    { "id": "defensive-action", "title": "Defensive Actions", "forms": ["Defensive Actions", "Defensive Action"], "bookSource": "0530 Combat Encounters, Defensive Actions",
      "description": "Dodge. You can attempt to dodge against any attack. Parry. You can attempt to parry hand-to-hand attacks (Melee and Martial Arts) only, and only with a handheld weapon (Melee and Martial Arts). Scramble. You can attempt to get out of the way of attacks that expand outward from a single point — a grenade, a charge, a spell, etc." },
    { "id": "skill-check", "title": "A Skill check", "forms": ["Primary Stat", "Synergy Bonus", "Synergy", "Rank"], "from": { "check": "trained" } },
    { "id": "TOL", "forms": ["TOL"], "from": { "derived": "TOL" } },
    { "id": "exhaustion", "title": "Exhaustion", "from": { "rule": "spellcraftRules.exhaustion" } },
    { "id": "WILL", "forms": ["WILL"], "from": { "derived": "WILL" } },
    { "id": "SAN", "forms": ["SAN"], "from": { "derived": "SAN" } },
    { "id": "LUCK", "title": "LUCK", "forms": ["LUCK"], "from": { "luck": true } },
    { "id": "stat", "from": { "stats": true } },
    { "id": "milestone-point", "title": "Milestone Points", "forms": ["Milestone Points", "Milestone Point"], "from": { "milestones": true } },
    { "id": "condition", "from": { "conditions": true } },
    /* K2 (Decision 291): the words the sheet uses that had no definition. No `forms`: they answer Every word and Help, and no sentence on
       the sheet gains a trigger (KQ13). */
    { "id": "health-levels", "title": "Health Levels (HP)", "bookSource": "0300 Core Mechanics, Hit Points & Health Levels",
      "description": "Your body has limits. In Shadows, those limits have a number: your Hit Points (HP). To amplify the pressure, HP are placed in buckets called Health Levels (HL). By default, HLs come with 5 HP each. For every point of BOD you have, you gain 1 HL. Since the BOD stat is limited to ten, you can only have 10 HL." },
    { "id": "ip", "title": "Improvement Points (IP)", "bookSource": "0450 Advancement, Improvement Points",
      "description": "Improvement Points, or IP, are the currency of practice. Every hour of play earns 5 IP, so a three-hour session puts 15 IP on the sheet. IP is spent between sessions, never during one." },
    { "id": "difficulty", "title": "Difficulty", "bookSource": "0300 Core Mechanics, Action Risk: Skill Checks",
      "description": "The number to beat is based on the difficulty of the action, which the GM sets. Typically: 10 for easy, 15 for average, and 20 for challenging difficulty." },
    { "id": "essence-check", "title": "Essence Check", "bookSource": "0300 Core Mechanics, Essence Checks",
      "description": "When you are attempting a feat of raw potential, such as lifting a car off a team member, or when someone tries to overpower your Will with a psychic attack, you will need to do an Essence Check to determine the outcome. Typically, the TN is 8, unless the GM modifies the value. Meeting the TH means you produced enough results to matter. Each dud cancels out one Hit." },
    { "id": "tn", "title": "Target Number (TN)", "bookSource": "0300 Core Mechanics, Essence Checks",
      "description": "The minimum value a die must roll to count as a Hit. This is how difficult the task is. Higher numbers mean less room for error. Typically, the TN is 8, unless the GM modifies the value." },
    { "id": "th", "title": "Threshold (TH)", "bookSource": "0300 Core Mechanics, Essence Checks",
      "description": "Threshold (TH): the number of Hits required to achieve the goal. Minimum TH is 1. This is the barrier to break through. Meeting the TH means you produced enough results to matter. The GM sets this value, unless otherwise stated on a skill or power." },
    { "id": "prot", "title": "PROT", "from": { "rule": "armorRules.protNote" } },
    { "id": "res", "title": "RES", "from": { "rule": "armorRules.resNote" } },
    { "id": "integrity", "title": "Durability (DUR)", "from": { "rule": "armorRules.integrityNote" } },
    { "id": "tag", "title": "TAG", "from": { "rule": "tag.text" } },
    { "id": "acc", "title": "ACC", "bookSource": "0460 Gear, Weapons",
      "description": "Accuracy bonus applied to attack rolls made at single-shot rate of fire. Burst and full-auto fire do not benefit from Accuracy bonuses." },
    { "id": "range", "title": "Range", "bookSource": "0460 Gear, Weapons",
      "description": "Effective range band. Attacks made beyond this range suffer penalties to both accuracy and damage." },
    { "id": "rof", "title": "RoF", "bookSource": "0460 Gear, Weapons",
      "description": "Rate of Fire. Available firing modes: S = Single shot, B = Burst (3 rounds), F = Full Auto (10+ rounds)." },
    { "id": "capacity", "title": "Capacity", "bookSource": "0460 Gear, Weapons",
      "description": "Magazine or power cell size. The number after +1 represents a chambered round." },
    /* SM4 (Decision 393): the wizard's words. No `forms`, so no sentence on the sheet gains a trigger; they answer Vocab, Help and the wizard's tips. */
    { "id": "modifier", "title": "Modifier", "from": { "rule": "statRules.modifierRuleText" } },
    { "id": "stat-points", "title": "Stat Points", "from": { "rule": "statRules.buyText" } },
    { "id": "character-points", "title": "Character Points", "bookSource": "0434 Character Creation Recap",
      "description": "Choose Disadvantages to earn Character Points, then spend them on Advantages. Allocate any remaining points to fill out your character’s Stats, Skills, Luck, or Powers." },
    { "id": "max-skill-rank", "title": "Max Skill Rank", "bookSource": "0434 Character Creation Recap",
      "description": "Max Skill Rank caps creation only. Improvement Points carry a Skill to 10." },
    { "id": "boost-cap", "title": "Max Character Point Boost", "bookSource": "0433 Final Character Points",
      "description": "The Campaign Power Level caps the boost Character Points buy on any one Stat, Skill, or Power, up to its limit." },
    { "id": "focused-skill", "title": "Focused Skills", "bookSource": "0412 Professional, Baseline Traits",
      "description": "Every Professional subtype has a set of skills that they have focused on that are optimal for their job. Not only is it easier for them to train in that skill, but they are also able to master it beyond the campaign power levels maximum limits." },
    { "id": "evocation", "title": "Evocation", "bookSource": "0480 Magic, Lexicon",
      "description": "The fast discipline. Aether shaped directly and in the moment. Powerful, immediate, and the most likely to go wrong." },
    { "id": "glyph", "title": "Glyph", "bookSource": "0480 Magic, Lexicon",
      "description": "The fundamental unit of a spell. A shaped expression of Aether representing a specific concept. Glyphs are organized into Domains." },
    { "id": "domain", "title": "Domain", "bookSource": "0480 Magic, Lexicon",
      "description": "A grouping of related Glyphs. The five Domains are Elements, Force, Matter, Mind, and Soul." },
    { "id": "rupture", "title": "Rupture", "from": { "rule": "spellcraftRules.outcomes.rupture" } },
    { "id": "cascade", "title": "Cascade", "from": { "rule": "spellcraftRules.outcomes.cascade" } },
    { "id": "spell-power", "title": "Spell Power", "from": { "rule": "spellcraftRules.spellPower" } }
  ],
  /* Decision 232: the same computed tags on a card the character holds, which state its total. `{total}` is the row's
     `perRank` times the held rank (natural and bought ranks summed), `{perRank}` is still the row's own. A type with no
     template here (LUCK costs, Pain Level, Milestones) reads its `effectTags` line. Read by Engine.effectTagsFor. */
  "effectTagsHeld": {
    "skillPoints": "+{total} Skill Points",
    "hpPerLevel": "+{total} max HP on every Health Level",
    "naturalArmor": "+{total} Natural Armor; Armor Piercing doesn't touch it, unless it's a spell",
    "derivedMod": "Max {stat} {total}",
    "painIgnoreOne": "Ignore {total} Pain Level",
    "painIgnoreMany": "Ignore {total} Pain Levels",
    "healTimes": "Rest heals ×{v}",
    "crankStart": "Starts CRANK rep at {v}"
  },
  /* ADVANTAGES -- purchasable traits. `cost` is CP PER RANK (Decision 16: an
     Archery Master at rank 2 = 12 CP), `maxRank` caps ranks, `universal: true`
     marks 0430's Universal Advantages, the only ones a classification with
     `advantages: "universal"` may buy (Decision 152; see CLASSIFICATIONS).
     Multi-rank scaling lives in the prose `description`. Professional "natural" advantages are
     stored on the character as normal entries with source:"natural" at 0 CP
     (Decisions 17, 142) -- they are NOT a separate list here. `id` is referenced by
     milestone/advantage prerequisites, so do not rename existing ids.
     REVIEW (F5 - adv/disadv audit): the CRB v4 pass closed three of the four.
     Field Medic now names the catalog's "Medical"; Combat Paralysis' text is no
     longer ambiguous; Poverty's Max Rank is ruled at 3. The last, Cyber-Prophetical
     (SAN/TOL), closed with CH2b (Decision 354): it is about Sanity only, so its grant
     is `chromeSanFree` and it does nothing for TOL. Hemophiliac's "First Aid" reference (F16) was corrected to Medical in the
     CRB and re-synced 2026-09-22. See SCHEMA.md section 5. */
  "advantages": [
    {
      "id": "ambidextrous",
      "name": "Ambidextrous",
      "cost": 1,
      "maxRank": 1,
      "description": "You can make the Called Shot stunt with either hand.",
      "grants": [
        { "type": "rule", "ruleText": "Called Shot with either hand." }
      ]
    },
    {
      "id": "animal-ken",
      "name": "Animal Ken",
      "cost": 2,
      "maxRank": 1,
      "description": "You have a natural kinship with animals. They aren’t threatened by you and rarely attack. Target Numbers (TN) for MAG Essence Checks to calm, befriend, or interact with an animal are reduced by 2.",
      "grants": [
        { "type": "rule", "ruleText": "MAG Essence Checks to calm, befriend or deal with an animal: TN −2." }
      ]
    },
    {
      "id": "archery-master",
      "name": "Archery Master",
      "cost": 6,
      "maxRank": 4,
      "description": "Each rank grants 1 additional attack per round when using Archery Skill weapons, crossbows included.",
      "grants": [
        { "type": "rule", "ruleText": "+1 attack per round per rank with Archery weapons, crossbows included.", "heldText": "Extra attacks per round with Archery weapons, crossbows included: {rank}." }
      ]
    },
    {
      "id": "aura-sight",
      "name": "Aura Sight",
      "cost": 10,
      "maxRank": 1,
      "description": "Everyone in NYTE City wears a mask. Aura Sight sees behind it.\n\nYou see the aura of living beings within 30 feet of you. Aura Sight allows you to perceive these energy fields through solid objects and walls. Auras can indicate:\n\n- Power Level\n\n- Mood\n\n- Mental Health\n\n- Physical Health\n\nTake 8 on Intuition Skill Checks if you can perceive the aura of your target.",
      "grants": [
        { "type": "rule", "ruleText": "See the auras of the living within 30 feet, through walls: power, mood, mental and physical health." },
        { "type": "takeX", "x": 8, "skills": ["intuition"], "whenText": "when you can see their aura" }
      ]
    },
    {
      "id": "backfooted",
      "name": "Backfooted",
      "cost": 8,
      "maxRank": 1,
      "description": "Being on your backfoot is comfortable.\n\nWhen defending against a Combat Maneuver, roll a Martial Arts Skill Check difficulty 18. If successful, the Combat Maneuver is completely negated. If your check explodes you gain a single counterattack before the turn ends.",
      "grants": [
        { "type": "rule", "ruleText": "When defending against a Combat Maneuver, make a Martial Arts check at difficulty 18. Success negates the Combat Maneuver. An explosion allows a counterattack." }
      ]
    },
    {
      "id": "bullseye",
      "name": "Bullseye",
      "cost": 4,
      "maxRank": 3,
      "description": "When making a Called Shot, gain +4 bonus damage on a successful hit.\n\nEach Rank after the first gains an additional +2 bonus to damage.",
      "grants": [
        { "type": "rule", "ruleText": "When making a Called Shot, gain +4 damage. Each rank grants +2 additional damage.", "heldText": "Called Shots: +{v} damage.", "byRank": [4, 6, 8] }
      ]
    },
    {
      "id": "charismatic",
      "name": "Charismatic",
      "cost": 3,
      "maxRank": 3,
      "description": "Each Rank in Charismatic converts a single result of 1 on the die to a 2 when making MAG Essence Checks.",
      "grants": [
        { "type": "rule", "ruleText": "MAG Essence Checks: each rank turns one die showing 1 into a 2.", "heldText": "MAG Essence Checks: turn up to {rank} of your 1s into 2s." }
      ]
    },
    {
      "id": "common-sense",
      "picks": [
        {
          "id": "skill",
          "label": "Skill",
          "type": "skill",
          "from": { "ids": ["investigation", "awareness", "basic-tech", "intuition"] },
          "count": 1,
          "perRank": true,
          "distinct": true,
          "note": "Take 6 on the selected Skill."
        }
      ],
      "name": "Common Sense",
      "cost": 4,
      "maxRank": 4,
      "description": "You have a natural aptitude for seeing what others tend to miss. Choose one of the following skills:\n\n- Investigation\n\n- Awareness\n\n- Basic Tech\n\n- Intuition\n\nTake 6 on the selected skill.\n\nChoose a different Skill for each rank.",
      "universal": true,
      "grants": [
        { "type": "takeX", "x": 6, "skillsFromPick": "skill" }
      ]
    },
    {
      "id": "combat-cunning",
      "name": "Combat Cunning",
      "cost": 4,
      "maxRank": 1,
      "description": "You're particularly gifted with fighting. When performing a stunt during combat, rolling a natural 9 or a 10 automatically succeeds but the roll can no longer explode. If the stunt was opposed and the opponent's roll explodes the stunt will have to beat the enemy’s roll as normal.",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "A stunt in combat succeeds on a natural 9 or 10, but can't explode. An opposed roll that explodes still has to be beaten." }
      ]
    },
    {
      "id": "contacts-major",
      "name": "Contacts (Major)",
      "cost": 3,
      "maxRank": 4,
      "description": "A Major Contact carries significant influence, resources, or access — and uses it when you need them to. Each rank increases the magnitude of that contact's reach and power.\n\nMajor Contacts risk real exposure helping you with illicit activity. They aren't always available. GM's discretion.\n\nEXAMPLES:\n\n- Son to a Hub City senator that knows how to throw his weight around and can get information on people by special request\n\n- A sorcerer in the Daedalus Belt who's well versed in ancient texts and has their own private library regarding arcane topics\n\n- A high corporate mogul who's loaded to the gills and can get you discreet access to weapons and transportation from time to time",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "A Major Contact with real reach, more each rank. Not always available: your GM's call." }
      ]
    },
    {
      "id": "contacts-minor",
      "name": "Contacts (Minor)",
      "cost": 1,
      "maxRank": 4,
      "description": "A Minor Contact has just enough influence, resources, or access to be useful when you need a small assist. Each rank grants one additional Minor Contact. Minor Contacts are available more often, but their reach has limits, and they work harder to deliver.\n\nEXAMPLES:\n\n- A low-grade hacker who can surface data most citizens can't find on the LINK\n\n- A Lowtown fence with access to decent gear under 5,000 credits\n\n- A local scholar with above-average knowledge of the occult and a few rare texts",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "One Minor Contact per rank, for small, reliable help.", "heldText": "Minor Contacts: {rank}." }
      ]
    },
    {
      "id": "cyber-prophetical",
      "name": "Cyber-Prophetical",
      "cost": 10,
      "maxRank": 1,
      "description": "The body is hardware. This is the compatibility patch.\n\nSuffer no Sanity loss when you acquire cybernetics.",
      "grants": [
        { "type": "chromeSanFree" }
      ]
    },
    {
      "id": "danger-sense",
      "name": "Danger Sense",
      "cost": 3,
      "maxRank": 5,
      "description": "The city always telegraphs. Most people aren't listening.\n\nYou sense when something or someone threatens you.\n\n- Rank 1 — Effect: Sense danger within 5 feet\n\n- Rank 2 — Effect: Sense danger within 50 feet\n\n- Rank 3 — Effect: Sense danger within 500 feet\n\n- Rank 4 — Effect: Identifies main visible threat\n\n- Rank 5 — Effect: Identifies main threat, both seen and unseen",
      "grants": [
        { "type": "rule", "ruleText": "Sense threats within 5 feet (rank 1), 50 (2) or 500 (3). Rank 4 names the main visible threat; rank 5 the main threat, seen or unseen.", "heldText": "{v}", "byRank": ["Sense threats within 5 feet.", "Sense threats within 50 feet.", "Sense threats within 500 feet.", "Name the main visible threat.", "Name the main threat, seen or unseen."] }
      ]
    },
    {
      "id": "divine-intervention",
      "name": "Divine Intervention",
      "cost": 8,
      "maxRank": 1,
      "description": "The gods favor you. Once.\n\nDivine Intervention can restore you to full health, cure toxins, magical illness, or a horrifying curse, or automatically succeed a single Death Save. The form it takes is the GM's call. Once called, it never answers again.",
      "grants": [
        { "type": "rule", "ruleText": "Once, ever: full health, a cure, a lifted curse, or an automatic Death Save. Your GM picks the form." },
        { "type": "limit", "per": "ever", "text": "Full health, a cure, a lifted curse or an automatic Death Save. Your GM picks." }
      ]
    },
    {
      "id": "dream-walker",
      "name": "Dream Walker",
      "cost": 12,
      "maxRank": 1,
      "description": "The mind is a locked door. Dream Walker is the key.\n\nWalk into the dreams of sleeping targets.\n\nRoll a contested WILL Essence Check to enter the dream of another sleeping person.\n\n- If successful, you enter their Dreamscape. You need to be able to see that individual or have a reference like a photo or video feed to assist you.\n\n- If you fail you can't attempt to enter that person's dream again until they enter a new sleep cycle.\n\nIf the target of your dream walking becomes aware you are an intruder, they can push you out immediately and this will prevent future attempts to enter their dreams.",
      "grants": [
        { "type": "rule", "ruleText": "Enter a sleeping target's dream with a contested WILL Essence Check; you need to see them, or a photo or feed. Fail, and not again until they sleep anew." }
      ]
    },
    {
      "id": "educated",
      "name": "Educated",
      "cost": 5,
      "maxRank": 5,
      "description": "Each rank grants 10 additional Skill Points.",
      "universal": true,
      "flagged": true,
      "flagNote": "F44: Educated's grant is creation Skill Points; after lock there is nothing to spend them on. What does a rank bought in play give? Deighton. Until ruled, the IP buy refuses it. Talented still offers it (Q25).",
      "playerNote": "What a rank of Educated gives once your character is made is still being written. Until it is, it's your GM's call, and IP doesn't buy it in play.",
      "grants": [{ "type": "skillPoints", "perRank": 10 }]
    },
    {
      "id": "eidetic-memory",
      "name": "Eidetic Memory",
      "cost": 10,
      "maxRank": 1,
      "description": "In NYTE City, information is currency. Eidetic Memory means you never lose any.\n\nINT Essence checks used for memory recall are automatically successful and unerring.\n\nEidetic Memory does not apply when:\n\n- Incapacitated\n\n- Suffering a head injury\n\n- Under the influence of drugs.",
      "grants": [
        { "type": "rule", "ruleText": "INT Essence Checks to remember succeed automatically, unless you're incapacitated, head-injured or drugged." }
      ]
    },
    {
      "id": "favored-skill",
      "picks": [
        {
          "id": "skill",
          "label": "Skill",
          "type": "skill",
          "count": 1,
          "perRank": true,
          "distinct": true
        }
      ],
      "name": "Favored Skill",
      "cost": 5,
      "maxRank": 5,
      "description": "Choose a Skill. Once per encounter you may re-roll a botch for that selected skill, taking the second result. LUCK cannot be used to modify this second result.\n\nChoose a new skill for each rank in Favored Skill.",
      "grants": [
        { "type": "rule", "ruleText": "Once per encounter, re-roll a botch on your chosen Skill; no LUCK on the re-roll. A different Skill each rank.", "heldText": "Once per encounter, re-roll a botch on {choice}; no LUCK on the re-roll." },
        { "type": "limit", "per": "encounter", "pick": "skill", "text": "Re-roll a botch and take the second result. No LUCK on it." }
      ]
    },
    {
      "id": "favors",
      "name": "Favors",
      "cost": 6,
      "maxRank": 3,
      "description": "Gain 1 favor from someone you have helped in the past. Each rank grants an additional favor, and using a favor reduces rank by 1. Favors can be spent and repurchased later, with appropriate cost each time.",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "One favor per rank; spending one lowers the rank by 1.", "heldText": "Favors: {rank}. Spending one lowers the rank by 1." }
      ]
    },
    {
      "id": "field-medic",
      "name": "Field Medic",
      "cost": 5,
      "maxRank": 1,
      "description": "The difference between patching and healing is the hands doing it.\n\nAdd an additional 1d4 Kicker Die whenever making a Medical Skill Check.\n\nThis advantage can stack with other kicker die applied to this Skill Check.",
      "grants": [
        { "type": "kicker", "die": "1d4", "skills": ["medical"] },
        { "type": "rule", "ruleText": "Stacks with other kickers." }
      ]
    },
    {
      "id": "followers-minion",
      "picks": [
        {
          "id": "detail",
          "label": "Name your followers, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Followers/Minion",
      "cost": 5,
      "maxRank": 3,
      "description": "Gain 1 follower or companion who can assist you. Each rank grants an additional follower or companion. GM Approval needed.\n\nExample:\n\n- Assistant\n\n- Thrall\n\n- Mercenary who follows you",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "One follower or companion per rank, with your GM's approval.", "heldText": "Followers or companions: {rank}." }
      ]
    },
    {
      "id": "ghost-step",
      "name": "Ghost Step",
      "cost": 6,
      "maxRank": 1,
      "description": "When you don't want to be seen, you're not.\n\nGain a +3 synergy bonus to Stealth Skill Checks.",
      "grants": [
        { "type": "checkMod", "amount": 3, "skills": ["stealth"] }
      ]
    },
    {
      "id": "ghost-tag-s",
      "name": "Ghost TAG(s)",
      "cost": 8,
      "maxRank": 1,
      "description": "In NYTE City, your TAG is your face. A Ghost TAG gives you a different one.\n\nYour Trusted Authentication Gateway (TAG) is a complex high quality counterfeit. When scanned it will provide the false identity you've constructed and tie it to finances, contact info, and a fabricated background.\n\nAn opponent must do an Investigation or Security skill check at 30 difficulty to learn the truth. Using corporate resources like artificial intelligence lowers the difficulty to 27. A successful Investigation or security skill check will only reveal that the TAG is fake, not the holder’s true identity.\n\nOn the street, it’s a Black TAG.",
      "universal": true,
      "tagReads": { "label": "Ghost TAG", "text": "A counterfeit. The street calls it a Black TAG. Scanned, it shows the life you built. Seeing it's fake takes Investigation or Security at 30 (27 with corporate AI), and even that doesn't say who you are." },
      "grants": [
        { "type": "rule", "ruleText": "A counterfeit TAG: seeing through it takes an Investigation or Security check at 30 (27 with corporate AI), and shows only that it's fake." }
      ]
    },
    {
      "id": "gun-master",
      "name": "Gun Master",
      "cost": 6,
      "maxRank": 4,
      "description": "Each rank grants 1 additional attack per round when using firearms, beam weapons included.",
      "grants": [
        { "type": "rule", "ruleText": "+1 attack per round per rank with firearms, beam weapons included.", "heldText": "Extra attacks per round with firearms, beam weapons included: {rank}." }
      ]
    },
    {
      "id": "hard-to-kill",
      "name": "Hard to Kill",
      "cost": 4,
      "maxRank": 4,
      "description": "NYTE City hasn't finished with you yet. It may need to try harder.\n\nGain +1 max HP to all Health Levels per Rank.",
      "universal": true,
      "grants": [{ "type": "hpPerLevel", "perRank": 1 }]
    },
    {
      "id": "hyper-vigilance",
      "name": "Hyper Vigilance",
      "cost": 6,
      "maxRank": 1,
      "description": "Combat leaves a mark. This is the useful one.\n\nAdd an additional Kicker Die of 1d4 for Combat Sense Skill Checks.",
      "grants": [
        { "type": "kicker", "die": "1d4", "skills": ["combat-sense"] }
      ]
    },
    {
      "id": "immunity",
      "picks": [
        {
          "id": "detail",
          "label": "Name what you are immune to, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Immunity",
      "cost": 10,
      "maxRank": 1,
      "description": "You are immune to something that is otherwise lethal. GM approval needed.",
      "grants": [
        { "type": "rule", "ruleText": "Immune to one otherwise lethal thing, agreed with your GM.", "heldText": "Immune to {choice}." }
      ]
    },
    {
      "id": "iron-will",
      "name": "Iron Will",
      "cost": 4,
      "maxRank": 1,
      "description": "NYTE City finds a way to break most people. This is what it looks like when it can't.\n\nReduce Target Number of WILL Essence Checks by 1.",
      "grants": [
        { "type": "rule", "ruleText": "WILL Essence Checks: TN −1." }
      ]
    },
    {
      "id": "junkyard-genius",
      "name": "Junkyard Genius",
      "cost": 5,
      "maxRank": 1,
      "description": "NYTE City is full of broken things. Most people see junk. You see potential.\n\nWith your sense of how technology works you can apply it in ways that most people don't. Once per encounter, you can improvise a device using the materials and technology around you. This device offers a +3 synergy bonus to TECH-related skill checks as long as the device is operational.\n\nYou cannot use this Advantage if there is no technology or machinery within reach. This also requires that you have access to basic tools if the gadget is complex enough. At the end of the encounter, the device falls inert but can be properly reconstructed later, if desired.",
      "grants": [
        { "type": "rule", "ruleText": "Once per encounter, improvise a device from tech in reach: +3 to TECH Skill Checks while it works. A complex one needs basic tools." },
        { "type": "limit", "per": "encounter", "text": "Improvise a device: +3 to TECH Skill Checks while it works." },
        { "type": "endsWith", "when": "used", "text": "Your improvised device falls inert." }
      ]
    },
    {
      "id": "last-stand",
      "name": "Last Stand",
      "cost": 4,
      "maxRank": 1,
      "description": "Going down swinging isn't a tactic. It's a personality trait.\n\nWhen your health drops to 0, gain a number of attacks equal to your BOD. Afterwards, you fall unconscious and need to roll to save against dying as normal.",
      "grants": [
        { "type": "rule", "ruleText": "At 0 health, make attacks equal to your BOD, then fall unconscious and make Death Saves as normal." }
      ]
    },
    {
      "id": "lightning-calculator",
      "name": "Lightning Calculator",
      "cost": 1,
      "maxRank": 1,
      "description": "NYTE City runs on numbers. Some people just see them faster.\n\nResolve complex mathematical equations without technology or writing. When applicable, Take 6 on:\n\n- Programming\n\n- Basic Tech\n\n- Engineering\n\nIf you're helping someone using any TECH-related skill they gain a +1 synergy bonus while you're present.\n\nThis Advantage can't be used while you're in combat.",
      "universal": true,
      "grants": [
        { "type": "takeX", "x": 6, "skills": ["programming", "basic-tech", "engineering"], "whenText": "not in combat" },
        { "type": "rule", "ruleText": "Anyone you help with a TECH Skill gets +1. Not in combat." }
      ]
    },
    {
      "id": "long-lived",
      "creationOnly": true,
      "name": "Long-Lived",
      "cost": 5,
      "maxRank": 3,
      "description": "NYTE City has been here a long time. So have you.\n\nYou have an exceptionally long life span. You are older than you seem.\n\n- Rank 1 — Minimum Age: 70 · Maximum Age: 140 years · Effect: 1 Minor Milestone\n\n- Rank 2 — Minimum Age: 110 · Maximum Age: 220 years · Effect: 1 Minor Milestone\n\n- Rank 3 — Minimum Age: 150 · Maximum Age: 300 years · Effect: 1 Major Milestone\n\nYou may only purchase this Advantage during character creation. Ranks stack: Rank 3 brings two Minor Milestones and a Major.",
      "grants": [
        { "type": "milestone", "kind": "minor", "atRank": 1 },
        { "type": "milestone", "kind": "minor", "atRank": 2 },
        { "type": "milestone", "kind": "major", "atRank": 3 },
        { "type": "rule", "ruleText": "Older than you look: 70–140 years (rank 1), 110–220 (2), 150–300 (3).", "heldText": "Older than you look: {v} years.", "byRank": ["70–140", "110–220", "150–300"] }
      ]
    },
    {
      "id": "lucky",
      "name": "Lucky",
      "cost": 3,
      "maxRank": 1,
      "description": "Luck doesn't care about odds. Neither do you.\n\nLuck point costs are reduced.\n\n- Boost now costs 1 point (down from 2)\n\n- Explode now costs 2 points (down from 3)",
      "universal": true,
      "grants": [
        { "type": "luckCost", "spendId": "boost", "delta": -1 },
        { "type": "luckCost", "spendId": "explode", "delta": -1 }
      ]
    },
    {
      "id": "machindo",
      "name": "Machindo",
      "cost": 7,
      "maxRank": 1,
      "description": "Every system has a logic. Machindo means you already know it.\n\nTechnology works for you the way it doesn't for anyone else. When dealing with computers, vehicles, or technology, Take 6 on the following skill checks:\n\n- Basic Tech\n\n- Engineering\n\n- Interface\n\n- Robotics\n\n- Pilot\n\nWhenever making an INT or TECH-based Essence check the Target Number (TN) is reduced by 1 (to a minimum of 1).",
      "grants": [
        { "type": "takeX", "x": 6, "skills": ["basic-tech", "engineering", "interface", "robotics", "pilot"], "whenText": "with technology" },
        { "type": "rule", "ruleText": "INT and TECH Essence Checks: TN −1 (to a minimum of 1)." }
      ]
    },
    {
      "id": "magic-bane",
      "name": "Magic Bane",
      "cost": 10,
      "maxRank": 1,
      "description": "Magic writes its own rules. You're the exception.\n\nAll Magical effects (both positive and negative) are only half as potent on you.",
      "grants": [
        { "type": "rule", "ruleText": "Magical effects on you, good or bad, are halved." }
      ]
    },
    {
      "id": "medium",
      "name": "Medium",
      "cost": 5,
      "maxRank": 1,
      "description": "The dead don't always stay that way in NYTE City. Neither do their secrets.\n\nThe veil between the living and the dead is thinner for you. You may choose to interact with spirits of the dead and beings from beyond it.",
      "grants": [
        { "type": "rule", "ruleText": "You can deal with spirits of the dead and beings from beyond the veil." }
      ]
    },
    {
      "id": "melee-master",
      "name": "Melee Master",
      "cost": 5,
      "maxRank": 4,
      "description": "The first hit starts the fight. The rest of yours end it.\n\nEach rank grants 1 additional attack per round when making melee attacks, Martial Arts and thrown weapons included.",
      "grants": [
        { "type": "rule", "ruleText": "+1 attack per round per rank with melee attacks, Martial Arts and thrown weapons included.", "heldText": "Extra attacks per round with melee attacks, Martial Arts and thrown weapons included: {rank}." }
      ]
    },
    {
      "id": "night-vision",
      "name": "Night Vision",
      "cost": 2,
      "maxRank": 1,
      "description": "NYTE City never fully turns the lights off. But close enough.\n\nNo penalty on visual Awareness checks or attacks when visibility is Dim or Dark.",
      "grants": [
        { "type": "visibility", "ignore": ["dim", "dark"], "on": ["attacks", "awareness"] }
      ]
    },
    {
      "id": "nine-lives",
      "name": "Nine Lives",
      "cost": 15,
      "maxRank": 1,
      "description": "Most people get one chance. You get nine. The city will catch up eventually.",
      "grants": [
        { "type": "rule", "ruleText": "Nine free passes in your lifetime: when a check at zero is called for, pass it without rolling. You still go down. They never refill." },
        { "type": "limit", "per": "ever", "max": 9, "passes": "atZero", "text": "Pass the check at zero without a roll." }
      ]
    },
    {
      "id": "pain-tolerance",
      "name": "Pain Tolerance",
      "cost": 6,
      "maxRank": 3,
      "description": "Pain is an invoice. You stopped paying full price.\n\nIgnore 1 level of Pain per rank.",
      "grants": [
        { "type": "painIgnore", "perRank": 1 }
      ]
    },
    {
      "id": "quick-draw",
      "name": "Quick Draw",
      "cost": 8,
      "maxRank": 1,
      "description": "The holster is a formality.\n\nDraw and use a weapon immediately as a free action. You may make a Called Shot as an Action, instead of a Stunt.",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "Draw and use a weapon as a free action. You may make a Called Shot as an Action, instead of a Stunt." }
      ]
    },
    {
      "id": "rapid-healing",
      "name": "Rapid Healing",
      "cost": 5,
      "maxRank": 3,
      "description": "While out of combat, your body heals faster.\n\n- Rank 1 — Heal Multiplier: x2\n\n- Rank 2 — Heal Multiplier: x3\n\n- Rank 3 — Heal Multiplier: x4",
      "grants": [
        { "type": "healTimes", "byRank": [2, 3, 4] }
      ]
    },
    {
      "id": "refined-skill",
      "picks": [
        {
          "id": "skill",
          "label": "Skill",
          "type": "skill",
          "count": 1,
          "perRank": true,
          "distinct": true
        }
      ],
      "name": "Refined Skill",
      "cost": 8,
      "maxRank": 5,
      "description": "Choose a skill. Refined Skills explode on a natural 9 or 10. The explosion is suppressed when this skill is used with Combat Cunning to perform a stunt.\n\nChoose a different skill for each rank in this advantage.",
      "grants": [
        { "type": "explodeOn", "faces": [9, 10], "skillsFromPick": "skill" },
        { "type": "rule", "ruleText": "Not on a Combat Cunning stunt." }
      ]
    },
    {
      "id": "reputation",
      "name": "Reputation",
      "cost": 4,
      "maxRank": 3,
      "creationOnly": true,
      "excludes": ["burned"],
      "description": "Reputation travels faster than bullets.\n\nYou've worked CRANK before, and the platform remembers. Each rank is a track record built before the story starts: contracts closed, clients satisfied, and a feedback history that puts better work in front of you. Legendary can't be bought. It's earned on the job.\n\nStart with additional rep on CRANK.\n\n- Rank 1: Start at 5 rep — Competent\n\n- Rank 2: Start at 12 rep — Skilled\n\n- Rank 3: Start at 20 rep — Expert",
      "universal": true,
      "grants": [
        { "type": "crankStart", "byRank": [5, 12, 20] }
      ]
    },
    {
      "id": "riposte",
      "name": "Riposte",
      "cost": 4,
      "maxRank": 1,
      "description": "Once per round, whenever you successfully parry a strike, you may Riposte: apply your weapon’s damage (no BOD bonus) to the attacker.",
      "grants": [
        { "type": "rule", "ruleText": "Once per round, after a successful parry, deal your weapon's damage (no BOD bonus) to the attacker." }
      ]
    },
    {
      "id": "scrapper",
      "name": "Scrapper",
      "cost": 10,
      "maxRank": 1,
      "description": "You've been hit before. These days it's a rounding error.\n\nDamage taken from Melee and Martial Arts attacks is halved, rounded down, but not less than 1.",
      "grants": [
        { "type": "meleeTaken", "halve": true, "floor": 1 }
      ]
    },
    {
      "id": "sense-of-direction",
      "name": "Sense of Direction",
      "cost": 2,
      "maxRank": 1,
      "description": "You discern all cardinal directions even while blindfolded or underground. Take 6 on Survival Checks used to navigate your surroundings.",
      "universal": true,
      "grants": [
        { "type": "takeX", "x": 6, "skills": ["survival"], "whenText": "to navigate" },
        { "type": "rule", "ruleText": "Always know the cardinal directions." }
      ]
    },
    {
      "id": "snatch",
      "name": "Snatch",
      "cost": 8,
      "maxRank": 1,
      "description": "If you can perceive an object fired at you, on a successful Parry you snatch the projectile right out of the air.",
      "grants": [
        { "type": "rule", "ruleText": "On a successful Parry against a projectile you can see, catch it." }
      ]
    },
    {
      "id": "spirit-guide",
      "name": "Spirit Guide",
      "cost": 7,
      "maxRank": 3,
      "description": "Something followed you back. It means well. Probably.\n\nA guide from beyond the veil has taken an interest in you. They steer you toward the right course when they can. Spirit Guides wear many forms: angels, disfigured spirits, fey, even dark shadows on the wall. Whatever their shape, their help arrives in strange ways.\n\nMake an EMP Essence Check (Target 8, Threshold 2) to call on your guide. On success, the guide assists — options include:\n\n- Add a 1d4 kicker die to your next Skill Check\n\n- Reveal a small secret unknown to you (GM’s discretion)\n\n- Reduce the difficulty of an unopposed check by 5\n\nCall on your guide once per rank per session.",
      "grants": [
        { "type": "rule", "ruleText": "Once per rank per session, an EMP Essence Check (Target 8, Threshold 2) calls your guide: a 1d4 kicker, a small secret, or −5 difficulty on an unopposed check.", "heldText": "Calls per session: {rank}. An EMP Essence Check (Target 8, Threshold 2) calls your guide: a 1d4 kicker, a small secret, or −5 difficulty on an unopposed check." },
        { "type": "limit", "per": "session", "max": { "plus": 1, "perRank": 1 }, "text": "Call your guide: EMP, TN 8, TH 2." }
      ]
    },
    {
      "id": "stunt-rider",
      "name": "Stunt Rider",
      "cost": 7,
      "maxRank": 1,
      "description": "The speedometer is someone else’s problem.\n\nYou may make Called Shots from a moving vehicle with no penalties.",
      "grants": [
        { "type": "rule", "ruleText": "You may make Called Shots from a moving vehicle with no penalties." }
      ]
    },
    {
      "id": "thick-skin",
      "name": "Thick Skin",
      "cost": 3,
      "maxRank": 3,
      "description": "Gain +1 Natural Armor per rank.\n\nNatural Armor is unaffected by Armor Piercing effects.",
      "grants": [{ "type": "naturalArmor", "perRank": 1 }]
    },
    {
      "id": "thick-skull",
      "name": "Thick Skull",
      "cost": 5,
      "maxRank": 1,
      "description": "Aim for the head. See where it gets you.\n\nIgnore bonus damage from normal attacks hitting the head. Damage added from an exploded roll still applies.",
      "grants": [
        { "type": "headBonus", "ignore": true }
      ]
    },
    {
      "id": "time-sense",
      "name": "Time Sense",
      "cost": 1,
      "maxRank": 1,
      "description": "Your sense of time is perfect. Underground, unconscious, or on another plane of existence, you always know the actual time. Once per session, Take 8 on any Skill Check focused on time or timing.",
      "universal": true,
      "grants": [
        { "type": "rule", "ruleText": "Always know the time. Once per session, Take 8 on a Skill Check about time or timing." },
        { "type": "limit", "per": "session", "text": "Take 8 on a check about time." }
      ]
    },
    {
      "id": "true-faith",
      "name": "True Faith",
      "cost": 15,
      "maxRank": 1,
      "description": "Whatever’s out there, it blinks first.\n\nThrough sheer faith, you activate an aura that repels supernatural attacks, magic, and psychic assaults for 12 Rounds. This aura applies the following effects:\n\n- Within 10 feet of you, supernatural beings suffer a −3 Pain Penalty on all skill checks even if they're immune to pain effects.\n\n- Reduce Target number of Essence Checks to defend against supernatural abilities and powers by 2.\n\n- Magic and psychic abilities used against you have an 85% chance of failure.\n\nTrue Faith can only be activated once per encounter.",
      "grants": [
        { "type": "rule", "ruleText": "Once per encounter, a 12-round aura: supernatural beings within 10 feet take a −3 Pain Penalty; your Essence Checks against supernatural powers are TN −2; magic and psychic powers against you fail 85% of the time." },
        { "type": "timer", "rounds": 12, "text": "Supernatural beings near you suffer; their powers on you mostly fail." },
        { "type": "limit", "per": "encounter", "text": "A 12-round aura against the supernatural." }
      ]
    },
    {
      "id": "unshakeable",
      "name": "Unshakeable",
      "cost": 4,
      "maxRank": 1,
      "description": "Surprise grants no Synergy Bonus against you.",
      "grants": [
        { "type": "rule", "ruleText": "Surprise gives no Synergy Bonus against you." }
      ]
    },
    {
      "id": "untouchable",
      "name": "Untouchable",
      "cost": 4,
      "maxRank": 3,
      "description": "Close only counts to the people missing.\n\nEach rank grants 1 use per combat encounter. Spend a use when making a Dodge Skill Check to add your Acrobatics rank as a Synergy Bonus. A natural 1 on this check doesn’t botch.",
      "grants": [
        { "type": "rule", "ruleText": "Once per combat per rank, add your Acrobatics rank to a Dodge check; a natural 1 on it doesn't botch.", "heldText": "Uses per combat: {rank}. Spend one to add your Acrobatics rank to a Dodge check; a natural 1 on it doesn't botch." },
        { "type": "limit", "per": "encounter", "max": { "plus": 1, "perRank": 1 }, "text": "Add your Acrobatics rank to a Dodge. A natural 1 doesn't botch." }
      ]
    },
    {
      "id": "wealthy",
      "name": "Wealthy",
      "cost": 6,
      "maxRank": 4,
      "description": "Start with an additional 10,000 Ç. Gain an additional 2,000 Ç/per month for each rank.",
      "grants": [
        { "type": "startingCredits", "amount": 10000 },
        { "type": "rule", "ruleText": "+Ç2,000 a month per rank.", "heldText": "+Ç{v} a month.", "byRank": ["2,000", "4,000", "6,000", "8,000"] }
      ]
    }
  ],
  /* DISADVANTAGES -- the mirror of advantages. `pointsGranted` is CP GRANTED per
     rank (Decision 16), `maxRank` caps ranks. There is NO cap on how much CP a
     character may gain from disadvantages (Decision 4: "do whatever you want, at
     a cost"). Same id-stability rule. Entries flagged from the audit (e.g.
     Combat Paralysis) are part of the F5 review above. */
  "disadvantages": [
    {
      "id": "addiction",
      "picks": [
        {
          "id": "detail",
          "label": "Name the substance",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Addiction",
      "pointsGranted": 3,
      "maxRank": 3,
      "description": "You have an addiction to a substance of your choice. Each rank upgrades the severity of the addiction, how long you can go without your addiction, and the withdrawal effects should you fail to get a fix in time.\n\n- Rank 1 — Example: Minor. Cigarettes, chewing tobacco · Addiction timeline: 2 days · Withdrawal Effects: Target Number of WILL and COOL Essence checks are increased by 1\n\n- Rank 2 — Example: Moderate. Hard alcoholic, Ketamine · Addiction timeline: 18 hours · Withdrawal Effects: Rank 1 effects and Pain Level +1 for 1 week or until next fix.\n\n- Rank 3 — Example: Major. Heroin, Cocaine · Addiction timeline: 6 hours · Withdrawal Effects: Rank 1 effects and Pain Level +2 for 2 weeks or until next fix.",
      "grants": [
        { "type": "rule", "ruleText": "You can go 2 days without (rank 1), 18 hours (2) or 6 hours (3). Withdrawal: WILL and COOL Essence TN +1, and Pain Level +1 for a week (rank 2) or +2 for two weeks (3), until your next fix.", "heldText": "{v}", "byRank": ["Go 2 days without it, or withdrawal: WILL and COOL Essence TN +1 until your next fix.", "Go 18 hours without it, or withdrawal: WILL and COOL Essence TN +1, and Pain Level +1 for a week or until your next fix.", "Go 6 hours without it, or withdrawal: WILL and COOL Essence TN +1, and Pain Level +2 for two weeks or until your next fix."] }
      ]
    },
    {
      "id": "age",
      "name": "Age",
      "pointsGranted": 8,
      "maxRank": 1,
      "description": "NYTE City doesn’t wait for you to grow up.\n\nYou're between the ages of 13 to 15. This carries with it social and physical limitations:\n\n- BOD Max: 5\n\n- REF Max: 6\n\n- MOB Max: 6\n\n- You're either dependent to someone or have emancipated yourself.\n\n- Access to certain areas is more heavily restricted by law.\n\n- You're more likely to be targeted for exploitation.\n\nCybernetics push past some of these limits, but Stats cap at human maximum due to your body not being done growing.",
      "grants": [
        { "type": "statMax", "stat": "BOD", "max": 5 },
        { "type": "statMax", "stat": "REF", "max": 6 },
        { "type": "statMax", "stat": "MOB", "max": 6 },
        { "type": "rule", "ruleText": "You're 13 to 15: dependent or emancipated, kept out of places, and a target." }
      ]
    },
    {
      "id": "berserker",
      "name": "Berserker",
      "pointsGranted": 7,
      "maxRank": 1,
      "description": "This isn't just a short temper; there's a brewing storm of fury always within you. It is a challenge to keep it at bay especially if you're in the presence of violence.\n\nSanity is reduced by 15%.\n\nAt the start of combat, roll a Sanity check. Failure means you have lost your ability to keep the beast inside and the following effects are active.\n\n- You're consumed by the need to commit violence. You will attack anyone you consider to be a threat or anyone that attempts to stop you from drawing blood while berserk. This lasts until the end of the encounter and triggers only once per encounter.\n\n- You suffer a −2 penalty to all defensive actions during combat as you aren't concerned about taking injury or avoiding pain.\n\n- Hand to hand attacks with Martial Arts or Melee skills get a +2 to hit and +4 to damage.\n\n- Target Number for other COOL Essence checks increase by 1 while berserk.\n\n- You may attempt to break from berserk once per turn with a COOL Essence Check (Target 9, Threshold 3).\n\n- If you are about to attack an ally, you may make COOL Essence Check (Target 9, Threshold 2) to stop yourself. On a successful check you stop the attack but you're still berserk.",
      "grants": [
        { "type": "derivedMod", "stat": "SAN", "amount": -15 },
        { "type": "rule", "ruleText": "Start of combat: a Sanity Check. Fail, and you're berserk for the encounter: attack any threat, −2 on defense, +2 to hit and +4 damage hand to hand, COOL TN +1. Break it with COOL (Target 9, Threshold 3) each turn; stop an attack on an ally with COOL (Target 9, Threshold 2)." },
        { "type": "limit", "per": "encounter", "text": "The Sanity Check at the start of combat." },
        { "type": "endsWith", "when": "used", "text": "Any rage ends here." }
      ]
    },
    {
      "id": "blood-lust",
      "name": "Blood Lust",
      "pointsGranted": 3,
      "maxRank": 1,
      "description": "Everyone bleeds. Not everyone stops to watch.\n\nThe sight of blood is intoxicating. When you witness blood there is a wave of euphoria that is disorienting and suspends your sense of your surroundings briefly.\n\nSanity is reduced by 5%.\n\nThe first time blood is drawn during an encounter, roll a Sanity Check.\n\n- If successful: Blood Lust is negated until your next encounter\n\n- If the check fails: For the rest of the encounter, Combat Sense Checks fail automatically on a natural 2 or 3 on the die due to the distraction. Rolling a 1 is still a botch.",
      "grants": [
        { "type": "derivedMod", "stat": "SAN", "amount": -5 },
        { "type": "rule", "ruleText": "First blood in an encounter: a Sanity Check. Pass, and it's off until the next one." },
        { "type": "failOn", "faces": [2, 3], "skills": ["combat-sense"], "whenText": "after you fail first blood's Sanity Check, for the encounter" },
        { "type": "limit", "per": "encounter", "text": "The Sanity Check at first blood." },
        { "type": "endsWith", "when": "used", "text": "Any pull of the blood ends here." }
      ]
    },
    {
      "id": "burned",
      "name": "Burned",
      "pointsGranted": 1,
      "maxRank": 3,
      "noBuyOff": "Burned comes off only by earning rep back to 0. At 0, the GM removes it on Admin.",
      "description": "Bailing on a client is the one thing that follows you.\n\nYou walked out on a contract, maybe more than one, and CRANK hasn't forgotten.\n\n- Each rank starts you at –2 rep on CRANK.\n\n- While rep is below 0 you are a Novice, and every payout is halved.\n\n- The only way to remove this Disadvantage is to earn rep back up to 0.",
      "grants": [
        { "type": "crankStart", "perRank": -2 }
      ]
    },
    {
      "id": "combat-paralysis",
      "name": "Combat Paralysis",
      "pointsGranted": 8,
      "maxRank": 1,
      "description": "Everyone's fast until it's real.\n\nYou do not roll initiative. You act last in every combat round. During the first round of combat, you cannot prepare actions; your body hasn’t caught up to the fight yet.",
      "grants": [
        { "type": "rule", "ruleText": "No initiative roll: you act last every round, and can't prepare actions in the first." }
      ]
    },
    {
      "id": "coward",
      "name": "Coward",
      "pointsGranted": 12,
      "maxRank": 1,
      "description": "Courage is a check. This one has a target number.\n\nIn violent, dangerous, or threatening circumstances you have to resist the urge to run in a panic. This threat doesn't even need to be one that actively targets you.\n\nAt the start of combat make a COOL Essence Check (Target 9, Threshold 2) to keep from running in panic:\n\n- If Successful: you remain calm for the rest of the encounter.\n\n- If the Essence check fails: you run in terror, attempting to escape the situation. You cannot take any combat actions and if enemies are in range, they are allowed a single attack against you. You may use non-combat skills to aid in your escape attempts during this time. You may attempt to calm yourself at the end of your turn with a COOL Essence Check (Target 9, Threshold 2).",
      "grants": [
        { "type": "rule", "ruleText": "Start of combat: COOL Essence Check (Target 9, Threshold 2). Fail, and you flee: no combat actions, and enemies in range get an attack on you. Try again at the end of each turn." }
      ]
    },
    {
      "id": "cursed",
      "picks": [
        {
          "id": "detail",
          "label": "Work out the curse, and how it lifts, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Cursed",
      "pointsGranted": 5,
      "maxRank": 3,
      "description": "Curses don't expire. They mature.\n\nSomething supernatural marked you, and the mark took. Every curse is different, work out its exact effects with your GM. They range from cosmetic to life-altering: a disfigurement you can’t hide, or pain that flares every time you move and answers to no drug or spell. Each rank makes the curse more powerful and harder to conceal.\n\nSome curses can be lifted. If yours can, the method is tied to your history: A ritual of high complexity, a debt repaid, the death of whoever spoke your name. Decide with your GM whether this release exists and what it costs.",
      "grants": [
        { "type": "rule", "ruleText": "A supernatural curse worked out with your GM, stronger each rank." }
      ]
    },
    {
      "id": "cyber-allergy",
      "name": "Cyber Allergy",
      "chrome": "none",
      "chromeNote": "Cyber Allergy: your body rejects all cybernetics.",
      "pointsGranted": 12,
      "maxRank": 1,
      "description": "The body is hardware. Yours voids the warranty.\n\nYour body rejects all cybernetics and nano-tech. Implants cause rampant illness until removed. Nanites fail automatically, triggering an allergic reaction in the body’s tissues.",
      "grants": [
        { "type": "rule", "ruleText": "No cybernetics or nanotech: implants make you ill until they're out, and nanites fail." }
      ]
    },
    {
      "id": "defect-flaw",
      "picks": [
        {
          "id": "skill",
          "label": "Skill it hurts",
          "type": "skill",
          "count": 1,
          "perRank": true,
          "distinct": true,
          "note": "Checks with the selected Skill suffer −2."
        },
        {
          "id": "detail",
          "label": "Name the defect, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Defect/Flaw",
      "pointsGranted": 2,
      "maxRank": 4,
      "description": "You have a specific flaw or defect that makes things more difficult for you. These can be things like being illiterate, suffering from dyslexia, or color blindness. Discuss what the defect is with your GM when you select this Disadvantage. Relevant skills this Disadvantage affects suffer a −2 penalty. Each Rank purchased for this Disadvantage applies to a different defect and skill(s).\n\nPossible defects could be:\n\n- Color Blindness (visual Awareness Checks)\n\n- Hard of hearing (audio Awareness Checks)\n\n- Uncontrollable Stutter (Persuasion Checks)\n\n- Shaky hands (Combat Skills like Handgun or Melee)\n\n- Vertigo (Acrobatics Checks)\n\n- Missing eye or lack of depth perception (combat skills using firearms or Pilot)",
      "grants": [
        { "type": "checkMod", "amount": -2, "skillsFromPick": "skill" }
      ]
    },
    {
      "id": "danger-magnet",
      "name": "Danger Magnet",
      "pointsGranted": 3,
      "maxRank": 1,
      "description": "Trouble has a type.\n\nThere is no shortage of threats in NYTE City. You attract the worst of them.\n\n- Mortal threats start 1 level higher than normal.\n\n- Each additional party member with Danger Magnet adds 1 more threat to the encounter.",
      "grants": [
        { "type": "rule", "ruleText": "Mortal threats start a level higher; each other party member with it adds a threat." }
      ]
    },
    {
      "id": "distractable",
      "name": "Distractable",
      "pointsGranted": 3,
      "maxRank": 1,
      "description": "You're easily distracted. With Awareness and Combat Sense Skill Checks you automatically fail if you roll a natural 2 or 3 on the die. Rolling a 1 is still a botch.",
      "grants": [
        { "type": "failOn", "faces": [2, 3], "skills": ["awareness", "combat-sense"] }
      ]
    },
    {
      "id": "dwarf",
      "name": "Dwarf",
      "excludes": ["giant"],
      "pointsGranted": 5,
      "maxRank": 1,
      "description": "You're incredibly short. This affects certain physical attributes and skills.\n\n- BOD Max: 8\n\n- MOB Max: 3\n\n- Height Max: 3'6''\n\n- Easily Hidden: +3 Bonus to Stealth when trying to hide.",
      "grants": [
        { "type": "statMax", "stat": "BOD", "max": 8 },
        { "type": "statMax", "stat": "MOB", "max": 3 },
        { "type": "checkMod", "amount": 3, "skills": ["stealth"], "whenText": "when hiding" },
        { "type": "rule", "ruleText": "At most 3'6\" tall." }
      ]
    },
    {
      "id": "enemies",
      "picks": [
        {
          "id": "detail",
          "label": "Name who wants you dead, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Enemies",
      "pointsGranted": 1,
      "maxRank": 4,
      "description": "Everyone in NYTE City is someone's problem. You're several.\n\nEnemies are anyone that will try to hurt, capture, or kill you at the earliest opportunity. It's possible you don't even know that you've made these enemies as well. They may have valid reasons, they may not. Doesn't matter. Each Rank in Enemies increases the power, number, or influence of the enemies you have.\n\n- Rank 1: An individual despises you. They may want to attack you but they're not always able to do this or may not have a lot of resources at their disposal.\n\n- Rank 2: A small group of people who know you and will likely commit to violence if they encounter you.\n\n- Rank 3: An enemy at the agency level like the police or a gang who are always searching for you.\n\n- Rank 4: A powerful authority like a corporation who uses their resources to try to find you and they don't care who they hurt to make sure they're successful.",
      "grants": [
        { "type": "rule", "ruleText": "Someone wants you dead: one person (rank 1), a small group (2), an agency or gang (3), a corporation (4).", "heldText": "Wants you dead: {v}.", "byRank": ["one person", "a small group", "an agency or gang", "a corporation"] }
      ]
    },
    {
      "id": "fanatic",
      "picks": [
        {
          "id": "detail",
          "label": "Name what you are fanatical about, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Fanatic",
      "pointsGranted": 4,
      "maxRank": 1,
      "description": "Fanaticism is a powerful obsession. This describes a psychological rigidity that is nearly impossible to break and is rigorously defended. You decide what the character is fanatical about and discuss it with the GM. It could be a religious belief, an ideal, or personal code of your own making that shapes the way you live your life. Whoever challenges your fanatical beliefs will likely be met with hostility or possibly even violence and it doesn't matter if this person is a friend or loved one.\n\n- Once per encounter, you may make a Sanity Check to stop yourself from overreacting.\n\n- Sanity is reduced by 15%.\n\n- Target Number of all EMP Essence Checks are increased by 1.",
      "grants": [
        { "type": "derivedMod", "stat": "SAN", "amount": -15 },
        { "type": "rule", "ruleText": "EMP Essence Checks: TN +1. Once per encounter, a Sanity Check keeps you from lashing out at whoever challenges your belief." },
        { "type": "limit", "per": "encounter", "text": "The Sanity Check that holds you back." }
      ]
    },
    {
      "id": "faultlessly-honest",
      "name": "Faultlessly Honest",
      "pointsGranted": 10,
      "maxRank": 1,
      "description": "Lies are currency. You’re broke.\n\nAnytime you speak you will do your level best to speak the truth. Choosing not to speak is an answer as well. If you attempt to lie, make a MAG Essence check (Target 10, Threshold 3).\n\n- If successful: you can tell your lie, but your Sanity is reduced by 30% for the next 24 hours.\n\n- If the check fails: you cannot tell the lie.",
      "grants": [
        { "type": "rule", "ruleText": "To lie: MAG Essence Check (Target 10, Threshold 3). Pass, and the lie costs 30% Sanity for 24 hours; fail, and you can't." }
      ]
    },
    {
      "id": "giant",
      "name": "Giant",
      "pointsGranted": 5,
      "maxRank": 1,
      "description": "You’re bigger than the city plans for. Doors, crowds, firing lines: none of them were measured with you in mind.\n\n- BOD Max: 11\n\n- REF Max: 5\n\n- MOB Max: 8\n\n- Minimum Height: 6'10''\n\n- Easy Target: Opponents gain +1 Accuracy against you with any attack, even when you’re behind cover.\n\n- Heavy Weight: Incoming Melee and Martial Arts damage you receive is reduced by 4 and you gain +2 Automatic Hits for any BOD Essence Checks when grappling smaller opponents.",
      "grants": [
        { "type": "statMax", "stat": "BOD", "max": 11 },
        { "type": "statMax", "stat": "REF", "max": 5 },
        { "type": "statMax", "stat": "MOB", "max": 8 },
        { "type": "meleeTaken", "minus": 4 },
        { "type": "rule", "ruleText": "Attackers get +1 Accuracy against you, even behind cover. +2 automatic hits on BOD Essence Checks grappling someone smaller. At least 6'10\"." }
      ]
    },
    {
      "id": "gullible",
      "name": "Gullible",
      "pointsGranted": 5,
      "maxRank": 1,
      "description": "Lies work on you. Any Intuition Skill Check to detect deceit fails automatically on a natural 2 or 3. A 1 is still a botch.\n\nThis Disadvantage doesn't apply if the lie being told is outrageously preposterous.",
      "grants": [
        { "type": "failOn", "faces": [2, 3], "skills": ["intuition"], "whenText": "spotting a lie, unless it's preposterous" }
      ]
    },
    {
      "id": "hallucinations",
      "name": "Hallucinations",
      "pointsGranted": 4,
      "maxRank": 1,
      "description": "Hallucinations are sporadic and unpredictable. Your Sanity is reduced by 25%. Failed Sanity Checks adds a hallucination as a condition you suffer. While hallucinating:\n\n- Awareness and combat sense checks fail automatically\n\n- Telling friend from foe requires an EMP Essence Check Target 10, Threshold 1. Fail, and everyone looks the same.\n\nHallucinations last 1d4 rounds. What you see might even be pleasant. That was never the dangerous part.",
      "grants": [
        { "type": "derivedMod", "stat": "SAN", "amount": -25 },
        { "type": "rule", "ruleText": "A failed Sanity Check brings a hallucination for 1d4 rounds: Awareness and Combat Sense checks fail, and telling friend from foe takes an EMP Essence Check (Target 10, Threshold 1)." },
        { "type": "timer", "rounds": { "die": "1d4" }, "text": "Awareness and Combat Sense fail." }
      ]
    },
    {
      "id": "hemophiliac",
      "name": "Hemophiliac",
      "pointsGranted": 10,
      "maxRank": 1,
      "description": "NYTE City will make you bleed. This makes it count.\n\nAny damage that causes bleeding is potentially lethal because your blood doesn't clot. After taking damage, make a Medical Skill Check (Difficulty 18) to stop the bleeding. Succeed and the hemorrhaging stops, but you skip your next turn patching yourself together. Fail and you continue to bleed uncontrollably. You remain active for a number of rounds equal to your BOD before you pass out from blood loss. You may attempt to stop the hemorrhage at the end of each of your turns.\n\nUsing Nano-surgeons, SpeedHeal, or medical tech also stops the bleeding instead of a Medical Skill Check.",
      "grants": [
        { "type": "rule", "ruleText": "After bleeding damage, a Medical check at 18 stops it and costs your next turn. Fail, and you pass out after rounds equal to your BOD; try again each turn. Medical tech stops it too." }
      ]
    },
    {
      "id": "minor-insanity",
      "picks": [
        {
          "id": "detail",
          "label": "Name the traits this expresses, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Minor Insanity",
      "pointsGranted": 1,
      "maxRank": 5,
      "description": "Your grip on the world has cracks in it. Each Rank reduces your Sanity by 5% and expresses a trait you carry: paranoia, a bad temper, compulsive lying, sadistic streaks, impulsiveness. Choose your traits with your GM.\n\nYou may spend IP between sessions to buy out this Disadvantage.",
      "grants": [
        { "type": "derivedMod", "stat": "SAN", "perRank": -5 },
        { "type": "rule", "ruleText": "A trait per rank (paranoia, a temper, lying…), chosen with your GM. IP buys it off between sessions." }
      ]
    },
    {
      "id": "monster-magnet",
      "name": "Monster Magnet",
      "pointsGranted": 4,
      "maxRank": 1,
      "description": "The supernatural doesn’t find everyone. It finds you.\n\nThe supernatural world is violent. You know this personally and end up on the business end of it more than most.\n\n- Supernatural threats start 1 level higher than normal.\n\n- Each additional party member with Monster magnet adds 1 more threat to the encounter.",
      "grants": [
        { "type": "rule", "ruleText": "Supernatural threats start a level higher; each other party member with it adds a threat." }
      ]
    },
    {
      "id": "notorious",
      "picks": [
        {
          "id": "detail",
          "label": "Name what earned the reputation, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Notorious",
      "pointsGranted": 1,
      "maxRank": 3,
      "description": "Your name arrives before you do. It doesn’t say nice things.\n\nYou have a reputation, and it isn’t good. What earned it is between you and your GM.\n\nStrangers who know you only by reputation make everything harder:\n\n- Persuasion Checks are 1 Difficulty Level higher\n\n- Relevant MAG Essence Checks gain +1 Threshold\n\nEach Rank beyond the first adds another +1 to both effects.\n\nNotorious does not affect those who know you well or get to know you.",
      "grants": [
        { "type": "rule", "ruleText": "With strangers: Persuasion one Difficulty Level harder and MAG Essence Threshold +1, each +1 more per rank after the first.", "heldText": "With strangers: Persuasion Difficulty Level +{rank}, and MAG Essence Threshold +{rank}." }
      ]
    },
    {
      "id": "pact",
      "picks": [
        {
          "id": "detail",
          "label": "Work out the pact, and its terms of release, with your GM",
          "type": "text",
          "gmApproval": true
        }
      ],
      "name": "Pact",
      "pointsGranted": 15,
      "maxRank": 1,
      "description": "Some deals get made before you know you’re at the table.\n\nThis is a nearly unbreakable bond with a supernatural being or a mystical oath you've taken. You were tricked or coerced into it. The terms force you against your own nature. Work out the details, and the conditions for release, with your GM. Once the conditions for release are met, you may spend IP to remove this Disadvantage.\n\nIf you choose to go against your pact you have the following consequences until you again follow your pact:\n\n- Lose the ability to use Luck.\n\n- All Essence checks have a +1 to Threshold.",
      "grants": [
        { "type": "rule", "ruleText": "A supernatural bond on your GM's terms. Go against it, and until you keep it again: no LUCK, and every Essence Check is Threshold +1." }
      ]
    },
    {
      "id": "pain-sensitive",
      "name": "Pain Sensitive",
      "pointsGranted": 4,
      "maxRank": 1,
      "grants": [ { "type": "painLevel", "amount": 1, "onlyIfHurt": true } ],
      "description": "Pain finds you faster. Your Pain Level is always 1 higher than normal.\n\nDoes not apply if you have no pain levels."
    },
    {
      "id": "passive",
      "name": "Passive",
      "pointsGranted": 4,
      "maxRank": 1,
      "description": "You will fight only if forced into it. At the start of combat, during initiative, make an EMP Essence check (Target 9, Threshold 2). On a failed check you will refuse to fight during combat. You may repeat this check at the end of each of your turns.",
      "grants": [
        { "type": "rule", "ruleText": "Start of combat: EMP Essence Check (Target 9, Threshold 2), or you refuse to fight. Try again at the end of each turn." }
      ]
    },
    {
      "id": "poverty",
      "name": "Poverty",
      "pointsGranted": 4,
      "maxRank": 3,
      "description": "You have to constantly replenish your cash reserves. While you can survive off your universal income everything else is nearly out of reach.\n\n- You have at least Ç75,000 debt to a specific corporation/entity who will hassle you for payment.\n\n- The legal purchase of weapons, armor, and vehicles is prohibited until you have cleared the debt you owe.\n\n- You may still loot gear, or purchase gear from gray or black markets.\n\n- Half of the Çredits you receive from the work you do are automatically withdrawn and counted against your debt.\n\nEach Rank in Poverty raises your outstanding debts by Ç20,000 each.",
      "grants": [
        { "type": "rule", "ruleText": "At least Ç75,000 in debt, Ç20,000 more each rank. No legal weapons, armor or vehicles until it's paid, and half of what you earn goes to it." }
      ]
    },
    {
      "id": "social-stigma",
      "name": "Social Stigma",
      "pointsGranted": 1,
      "maxRank": 1,
      "description": "People perceive you in a negative light. It could be the way you look, the way you dress, or the way you talk. Persuasion checks fail automatically on a natural 2 or 3. Rolling a 1 is still a botch.",
      "grants": [
        { "type": "failOn", "faces": [2, 3], "skills": ["persuasion"] }
      ]
    },
    {
      "id": "terminal-disease",
      "name": "Terminal Disease",
      "pointsGranted": 7,
      "maxRank": 1,
      "description": "Everyone in NYTE City is dying. You’ve got a schedule.\n\nThe disease is terminal. How much time you have left is a matter of when, not if. Maybe as little as six months from the start of play.\n\n- You are always at Pain Level 1. This stacks with Pain Level increases from lost Health Levels.\n\n- Physical Essence Checks (BOD, REF, MOB) have a +1 to Target number.\n\n- Unless you cure your illness, you will die within 5+1d4 months.",
      "grants": [
        { "type": "painLevel", "amount": 1, "onlyIfHurt": false },
        { "type": "rule", "ruleText": "BOD, REF and MOB Essence Checks: TN +1. Without a cure, death in 5 + 1d4 months." }
      ]
    },
    {
      "id": "unlucky",
      "name": "Unlucky",
      "pointsGranted": 5,
      "maxRank": 1,
      "description": "Luck point costs are increased.\n\n- Boosts cost 3 points (up from 2)\n\n- Explode costs 4 points (up from 3)",
      "grants": [
        { "type": "luckCost", "spendId": "boost", "delta": 1 },
        { "type": "luckCost", "spendId": "explode", "delta": 1 }
      ]
    },
    {
      "id": "weak-willed",
      "name": "Weak Willed",
      "pointsGranted": 6,
      "maxRank": 1,
      "description": "WILL Essence checks have a +1 to target number.",
      "grants": [
        { "type": "rule", "ruleText": "WILL Essence Checks: TN +1." }
      ]
    }
  ],
  /* ARCHETYPES -- 5 entries, all sharing one generic six-block structure
     (Decision 15) so the app never hardcodes a per-archetype page:
       1. identity:      id, name, status, primaryStats, summary/gameplayStyle/lore
       2. campaignPowerScaling: per-power-level grants (keyed by power level id;
          `*Roll` strings are physical dice the player enters)
       3. baselineTraits: always-on features (machine-readable `effects` where
          possible, prose otherwise)
       4. specialization: the required pick -- `label` varies per archetype
          ("Aberration" / "Subtype" / "Origin" / "Bloodline"); `options` carry
          their own grants, required stats, focused skills, tweaks, powers
       5. coreMechanic:  the signature system + `panels` (see below)
       6. powers + vulnerabilities, then growth (minorMilestones + archetype
          majorMilestones)
     `retired` (Decision 277): true = not offered to a new character, in the wizard or
     Admin's archetype select. A character already on it keeps it; nothing else changes.
     `status`: "final" | "draft" | "tbd" | "written-in" -- the app shows a badge
     (`appCopy.statusLabel`) for tbd and written-in, never for draft (Decision 275), and treats tbd/draft content as reference text,
     never blocking on un-modeled rules.
     `classification` (Decision 152) names a CLASSIFICATIONS id: which
     Advantages the archetype may buy.
     WRITE-IN (Decision 153): an archetype with `writeIn` has no content of its
     own and no classification. The character writes it in
     `archetypeChoices.writeIn` -- a name, a description, a classification of
     its choosing, baseline traits and vulnerabilities -- and keeps its powers
     in `powers`. `writeIn.mechanics` are checkboxes; a panel with
     `when: "<mechanic id>"` shows only when that box is ticked.
     `writeIn.powerUses` suggests what a power spends; the player may type
     anything else. Nothing reads the archetype's id.

     PANELS are how archetypes stay generic: `coreMechanic.panels` DECLARES the
     extra sheet UI an archetype needs from a small vocabulary -- "rankedList"
     (the archetype's `coreMechanic.disciplines`), "table" (free-entry
     columns, e.g. Augments), "grimoire" (book spells from `spells` plus
     your own in its columns, Decision 108), "reference" (read-only rules drawn
     from the data sections its `shows` names, Decision 110), "tracker" (e.g. Tolerance Load,
     max = a derived id; `counts: "down"` shows what's left of the max, and
     `resource` keeps the count on that resource's own tracker, like SFR), "text",
     "powers" (the character's own written powers, Decision 153).

     DISCIPLINES (Decisions 135, 265): a rank costs `creationFlow.boostRules.cpPerPowerRank`
     like any power (Decision 157), and each CP rank is a Boost of it: up to the power level's `maxBoost`
     above its start, with no other creation ceiling. `maxRankBy` is optional, a path to a ceiling below
     that; a discipline's `startingRankBy` is a path to its starting rank, and `prerequisite`
     ({ discipline, rank }) names the Discipline and rank its first rank needs, at creation and in play. A path reads "campaignPowerScaling.<key>" from the
     current power level's row, or "powerLevel.<key>" from the power level,
     the same way `specialization.countBy` does. `campaignPowerScaling.focusStats`
     names the stats a `focusStatBonusRoll` may raise.
     The app renders whatever is declared. To give a new archetype custom sheet
     panels you describe them here as data; no app change (this is how the Biomech
     rewrite will add NCI tiers / augment slots). Effects that can't be modeled
     yet stay prose and display as reference.

     REVIEW (F7 - SFR per archetype): Werewolf SFR is defined (WILL x 3 + N
       w/ RoU, as `startingSFR` in its scaling table); Vampire Blood Pool is still TBD.
     See SCHEMA.md section 5. */
  "archetypes": [
    {
      "id": "arcanist",
      "name": "Arcanist",
      "status": "draft",
      "primaryStats": [
        "INT",
        "COOL",
        "EMP"
      ],
      "summary": "Wizards, sorcerers, mages - many names exist for those who unlocked the ability to manipulate Aether and wield its power like a weapon. What they gain in power, they trade for risk of ripping themselves, or the world, apart. The Aether doesn't care how curious you are. It only cares whether you can hold on.",
      "gameplayStyle": "Arcanists reshape reality through study and will. You solve problems by bending the rules of the world - rewriting physics, enchanting tools, or unraveling what others do not understand. Your power is immense, but every spell carries risk. Control is everything.",
      "lore": "An Arcanist is what happens when someone looks at the fabric of reality, understands that it can be pulled apart and rewoven, and decides that knowing how is worth whatever it costs them. They have traded normalcy for comprehension. Their spells are not tricks. They are statements made directly to the universe, and the universe listens. The Aether leaves marks. Arcanists wear them.",
      "classification": "mortal",
      "chrome": "unpowered",
      "chromeNote": "An NCI would cut your channel to the Aether: mechanical and single-use chrome only.",
      "campaignPowerScaling": {
        "columns": [
          "Focus Stat Bonus Points",
          "TOL Bonus",
          "Aberrations",
          "Evocation Starting Rank",
          "Common Spells"
        ],
        "notes": "Focus Stats are INT, COOL, and EMP. Bonus stat points can push a base stat beyond 10.",
        "focusStats": [
          "INT",
          "COOL",
          "EMP"
        ],
        "byPowerLevel": {
          "street": {
            "focusStatBonusRoll": "1d4",
            "tolBonus": 0,
            "aberrations": 1,
            "evocationStartingRank": 1,
            "startingSpellsRoll": "1d4"
          },
          "heroic": {
            "focusStatBonusRoll": "2d4",
            "tolBonus": 1,
            "aberrations": 2,
            "evocationStartingRank": 2,
            "startingSpellsRoll": "2d4"
          },
          "shadows": {
            "focusStatBonusRoll": "3d4",
            "tolBonus": 2,
            "aberrations": 3,
            "evocationStartingRank": 3,
            "startingSpellsRoll": "3d4"
          },
          "wcd": {
            "focusStatBonusRoll": "4d4",
            "tolBonus": 5,
            "aberrations": 4,
            "evocationStartingRank": 4,
            "startingSpellsRoll": "4d4"
          }
        }
      },
      "baselineTraits": [
        {
          "id": "aetheric-attunement",
          "name": "Aetheric Attunement",
          "description": "Through study and exposure, your body has become sensitive to Aether. You perceive active magical effects, lingering enchantments, and unstable distortions as shifts in light, pressure, or atmosphere.",
          "grants": [
            { "type": "checkMod", "amount": 5, "skills": ["awareness"], "whenText": "when identifying or detecting magical effects within meters equal to your WILL" }
          ],
          "benefit": "You automatically recognize the presence of active magic within range of your Awareness checks and gain a +5 modifier when attempting to identify or detect magical effects within meters equal to your WILL."
        },
        {
          "id": "arcane-conduit",
          "name": "Arcane Conduit",
          "description": "Your body acts as a living channel for Aether. You do not require SFR to cast spells; instead, your magic is fueled through personal containment and risk (see Casting Magic). Without this trait, Aether cannot be channeled safely.",
          "benefit": null
        }
      ],
      "origin": {
        "label": "Origin",
        "required": true,
        "intro": "Every Arcanist comes to magic in one of three ways. The Origin doesn't limit what you can learn -- any Arcanist can reach any Domain, use any Glyph, and learn any Discipline. What it shapes is the relationship between you and the Aether: how it answers when you call, what it costs, and what it exacts in return.",
        "options": [
          {
            "id": "book",
            "name": "Book",
            "epithet": "Arcane Education",
            "motto": "Magic is Knowledge",
            "description": "You learned magic the hard way. Forbidden texts, obsessive research, and years spent unraveling patterns most people never realize even exist. Somewhere in all of that, you stopped being a person who studies the Aether, and became a person who speaks to it. You arrive prepared. You've read more, catalogued more, and written down more than anyone else at the table. Your grimoire is not a working journal -- it is a body of work. That discipline follows you into ritual work. Your tidy script and precise inscription mean every Enchantment is more efficient. You accomplish the same as your colleagues and spend less of your night doing it. What you haven't done is Improvise. The formula is where your power lives, and when the situation falls outside anything you've studied, you're working without the thing you rely on most.",
            "startingSpells": 3,
            "masteryIpPerTH": 25,
            "grants": [ { "type": "spellMod", "to": "th", "amount": 1, "stage": ["improvised"] }, { "type": "preparedTime", "discipline": ["enchantment"], "amount": 1 } ],
            "features": [
              { "name": "Ritual work", "text": "Enchantment rituals gain 1 free hour of extended time.", "flagged": true, "flagNote": "F59: does Book's free hour count toward the Enchantment rank's cap on extended time, or come on top of it? The sheet counts it inside the cap (AEQ65) until Deighton rules.", "playerNote": "Whether the free hour counts toward your rank's limit is still being settled. The sheet counts it inside the limit." },
              { "name": "Between the Lines", "text": "When copying from another Arcanist's grimoire, make an immediate second attempt if the first Fizzles." }
            ]
          },
          {
            "id": "blood",
            "name": "Blood",
            "epithet": "Natural Talent",
            "motto": "Magic is Instinct",
            "description": "Magic has always been part of you, passed down from a distant relative and dormant until that first triggering event. The connection was there before you understood there was anything to understand. You did not learn the Aether, you noticed it. In chaos, under pressure, when preparation has already failed and everyone else is reaching for Plan B, you are the one still moving. What you do in that moment is not something other Arcanists can replicate, and they know it. The same instinct shows up in ritual work, though it takes longer to notice. You do not inscribe more carefully than anyone else. You resonate with what you are working -- the wood, the bone, the crystal -- and the Aether settles deeper into it than it has any business doing. Your Talismans hold more than they should. Your grimoire is lighter than your colleagues', but no matter -- your instinctual comprehension of the Aether is all you need in the moment.",
            "startingSpells": -2,
            "masteryIpPerTH": 35,
            "grants": [ { "type": "spellMod", "to": "th", "amount": -1, "stage": ["improvised"] }, { "type": "talismanCharges", "material": ["once-living", "inorganic-durable"], "amount": 1 } ],
            "features": [
              { "name": "Ritual work", "text": "+1 charge on Once-Living and Inorganic Durable Talismans." },
              { "name": "Feel the Flow", "text": "When an Improvised spell Overflows, you can choose the effect -- damage, targets, range, area, or duration." }
            ]
          },
          {
            "id": "bound",
            "name": "Bound",
            "epithet": "Cosmic Intervention",
            "motto": "Magic is Debt",
            "description": "Your power came from a bargain. You made it, someone made it for you, or some cosmic entity decided you were worthy of their attention. The details are up to you, but the arrangement is non-negotiable. You have a patron who grants you access to the Aether, and more. Establish with the GM who or what this entity is. They are not a spell and not a resource, they are a relationship. Like any relationship, they have opinions about how they are treated. You are never alone when you cast a spell. Something is always paying attention.",
            "startingSpells": 0,
            "masteryIpPerTH": 30,
            "grants": [],
            "features": [
              { "name": "Cosmic Intervention", "text": "Spend TOL to ask your patron to intervene. This is a voluntary Rupture. Spending TOL to zero leaves you Exhausted like any other Arcanist. Spending past zero triggers a Cascade." }
            ],
            "interventions": [
              { "id": "nudge", "name": "Nudge", "tolCost": 2, "effect": "+3 to the next Skill Check · Force a reroll · Recharge a Talisman fully",
                "lasts": "nextCheck", "grants": [ { "type": "checkMod", "amount": 3, "skillsFrom": "all" } ],
                "flagged": true, "flagNote": "F58: what a Cosmic Intervention past zero sets off, and when Aid is paid (SCHEMA §5).", "playerNote": "The book doesn't say yet how big a Cascade a patron's price sets off. The sheet adds the TOL you spent; your GM has the last word. The +3 counts on every Skill's check, a weapon's attack included, until you mark it used. It doesn't reach a cast."
              },
              { "id": "aid", "name": "Aid", "tolCost": 4, "effect": "+3 automatic Hits on an Essence Check or Spellcraft roll for you or an ally",
                "grants": [ { "type": "spellMod", "to": "hits", "amount": 3 } ],
                "flagged": true, "flagNote": "F58: what a Cosmic Intervention past zero sets off, and when Aid is paid (SCHEMA §5).", "playerNote": "The book doesn't say yet how big a Cascade a patron's price sets off. The sheet adds the TOL you spent; your GM has the last word. Aid is paid before you roll, so it needs TOL left over to cast with."
              },
              { "id": "act", "name": "Act", "tolCost": 6, "effect": "Remove an obstacle · create an opening · turn a success into something more.",
                "flagged": true, "flagNote": "F58: what a Cosmic Intervention past zero sets off, and when Aid is paid (SCHEMA §5).", "playerNote": "The book doesn't say yet how big a Cascade a patron's price sets off. The sheet adds the TOL you spent; your GM has the last word."
              },
              { "id": "command", "name": "Command", "tolCost": 8, "effect": "Invoke a major narrative shift in the situation. Something that should not have been possible suddenly happens.",
                "flagged": true, "flagNote": "F58: what a Cosmic Intervention past zero sets off, and when Aid is paid (SCHEMA §5).", "playerNote": "The book doesn't say yet how big a Cascade a patron's price sets off. The sheet adds the TOL you spent; your GM has the last word."
              },
              { "id": "save", "name": "Save", "tolCost": 10, "effect": "You or an ally is pulled back from Death. A Cascade immediately follows, regardless of your current TOL.",
                "cascade": "always",
                "flagged": true, "flagNote": "F58: what a Cosmic Intervention past zero sets off, and when Aid is paid (SCHEMA §5).", "playerNote": "The book says Save always sets off a Cascade. How big isn't settled; the sheet adds 10, and your GM has the last word."
              }
            ]
          }
        ]
      },
      "specialization": {
        "label": "Aberration",
        "required": true,
        "countBy": "campaignPowerScaling.aberrations",
        "intro": "Through extended exposure to Aether over time, cosmic energies have subtly altered your body. These are known as Aberrations.",
        "options": [
          {
            "id": "arcane-fortitude",
            "name": "Arcane Fortitude",
            "description": "You're more tolerant of the cosmic forces that you manipulate on a daily basis.",
            "benefit": "Gain +2 to TOL.",
            "grants": [
              { "type": "derivedMod", "stat": "TOL", "amount": 2 }
            ]
          },
          {
            "id": "unshakable-mind",
            "name": "Unshakable Mind",
            "description": "The Arcanist can peer into the depths of alternate realms, see through the veil, or encounter the terrifying realities of the world itself.",
            "benefit": "Gain +10% bonus to any Sanity Breaker Check."
          },
          {
            "id": "thaumaturgical-sight",
            "name": "Thaumaturgical Sight",
            "description": "With this Aberration you can see the resonance a spell leaves, even if you have no other sight.",
            "grants": [
              { "type": "checkMod", "amount": 2, "skills": ["occult-lore"], "whenText": "when analyzing magic" }
            ],
            "benefit": "Gain +2 for any Occult Check when analyzing magic; what you see is only visible to you."
          },
          {
            "id": "aethereal-link",
            "name": "Aethereal Link",
            "description": "You're linked to the cosmos in a way that is utterly different from most. When animals are close you are able to understand them at a telepathic level.",
            "benefit": "Hear the thoughts of animals around you within meters equal to your WILL. With a successful WILL Essence Check (TN 9 TH 1), communicate telepathically with a single animal in range while you maintain concentration."
          },
          {
            "id": "resonant-whispers",
            "name": "Resonant Whispers",
            "description": "Magic is reactive to some people. When they touch things, it allows them to hear the whispers of magic within.",
            "grants": [
              { "type": "checkMod", "amount": 3, "skills": ["occult-lore"], "whenText": "when discerning the properties of a talisman or artifact, after at least a minute of physical contact with the object" }
            ],
            "benefit": "Gain +3 to any Occult check to discern the properties of any talisman or artifact. Requires physical contact for at least one minute; the effect has audible and visual side effects everyone can see/hear."
          },
          {
            "id": "aetheric-magnetism",
            "name": "Aetheric Magnetism",
            "description": "Small things always seem to be easy to acquire or happen to be available when you need them.",
            "benefit": "Rolling a Breaker Check and getting under 35% grants a small boon or lets you find something that gives +1 to all General and Utility Skill Checks for the rest of the Encounter."
          }
        ]
      },
      "coreMechanic": {
        "name": "Magic",
        "description": "Channeling the flow of Aether through your body. Every spell is a Spellcraft roll: Discipline rank sets the d10 pool, dice meeting the Target Number (TN) are Hits, and any 1 is a Dud. Net Hits measured against the spell's Threshold (TH) decide the outcome. If Duds exceed Hits, the Aether ruptures back on the caster and Tolerance (TOL) drops by the difference. At 0 TOL the Arcanist is Exhausted and cannot cast until TOL recovers above zero (one hour of rest restores 1 point); a Rupture that would push TOL below zero is a Cascade. Your Grimoire holds the Known spells you take from the book. The Magic reference holds the Spellcraft roll, the spell tiers, the Cascade and the Aberrations. Both are on the Character tab.",
        "disciplines": {
          "list": [
            {
              "id": "evocation",
              "name": "Evocation",
              "startingRankBy": "campaignPowerScaling.evocationStartingRank",
              "description": "The fastest, most dangerous form of spellcraft. Draws Aether directly into expression, shaping Glyphs in the moment, under pressure. Immediate, volatile, and the most likely to turn on the caster."
            },
            {
              "id": "enchantment",
              "name": "Enchantment",
              "prerequisite": { "discipline": "evocation", "rank": 3 },
              "description": "Preparation made permanent, or near enough. Weaves Aether into a physical material in advance, producing a Talisman that carries the spell until activation."
            },
            {
              "id": "alchemy",
              "name": "Alchemy",
              "prerequisite": { "discipline": "enchantment", "rank": 3 },
              "description": "The longest horizon of the three. Days of ritual and rare materials produce an Artifact -- a suspended spell chain given physical form, durable enough to outlast the session."
            }
          ]
        },
        "panels": [
          {
            "id": "disciplines",
            "type": "rankedList",
            "title": "Disciplines"
          },
          {
            "id": "grimoire",
            "type": "grimoire",
            "title": "Grimoire",
            "columns": [
              "Spell Name",
              "Discipline",
              "TN",
              "TH",
              "Effect",
              "Overflow",
              "Notes"
            ]
          },
          {
            "id": "tol-spent",
            "type": "tracker",
            "title": "Tolerance",
            "max": "TOL",
            "note": "Every Rupture is Exhaustion equal to its degree: Duds minus Hits.",
            "atMax": "Exhausted. No Spellcraft until TOL is back above zero.",
            "overMax": "cascade",
            "tol": true
          },
          {
            "id": "magic-reference",
            "type": "reference",
            "title": "Magic reference",
            "shows": [
              "spellcraftRules",
              "domains",
              "spellTiers",
              "enchantmentMaterialCategories",
              "cascadeTable",
              "aberrationTable",
              "aberrations"
            ]
          }
        ]
      },
      "powers": [],
      "vulnerabilities": [],
      "growth": {
        "minorMilestones": "shared",
        "majorMilestones": [],
        "flagged": true,
        "flagNote": "F32: Arcanist Powers and Growth & Milestones sections are empty in the WIP. Arcanist Major Milestones exist in REF_CRB (e.g., Aetheric Potency) - extract on request."
      }
    },
    {
      "id": "cyborg",
      "name": "Cyborg",
      "retired": true,
      "status": "tbd",
      "primaryStats": [
        "INT",
        "COOL",
        "EMP"
      ],
      "summary": "Some people love technology, others become it. Cyborgs are humans who have gone all in, complete with a Neurocybernetic Interpreter, cyber-limbs, nanobots, and more. Cyborgs pay for their cybernetics with a combination of Credits and humanity.",
      "gameplayStyle": "You redefine yourself piece by piece. Cyborgs adapt by installing the tools they need - social infiltrator, heavy hitter, data ghost, or battlefield support. Your limits are defined by tolerance and humanity, not imagination.",
      "lore": "A Cyborg has looked at the flesh and decided it was a rough draft. What comes next is intentional. This is not modification. This is authorship. Eventually, a normal person becomes a cyborg when upgrading their Neurocybernetic Interpreter (NCI) to beta or higher - the link between flesh and machine with pseudo-AI managing the systems and user intent. Every enhancement is a decision you don't get to walk back.",
      "classification": "mortal",
      "campaignPowerScaling": {
        "byPowerLevel": {}
      },
      "baselineTraits": [],
      "specialization": {
        "label": "Chrome Loadout",
        "required": true,
        "options": []
      },
      "coreMechanic": {
        "name": "Cybernetics (NCI)",
        "description": "The NCI tracks the toll: Tolerance creeping upward, Humanity shifting beneath you. The NCI alpha/beta distinction marks the threshold between recreational augmentation and true identity change.",
        "panels": [
          {
            "id": "augments",
            "type": "table",
            "title": "Installed Cybernetics",
            "columns": [
              "Augment",
              "Location",
              "TOL Cost",
              "Effect",
              "Notes"
            ]
          },
          {
            "id": "tolerance-load",
            "type": "tracker",
            "title": "Tolerance Load",
            "max": "TOL"
          }
        ]
      },
      "powers": [],
      "vulnerabilities": [],
      "growth": {
        "minorMilestones": "shared",
        "majorMilestones": []
      }
    },
    {
      "id": "professional",
      "name": "Professional",
      "status": "draft",
      "primaryStats": [],
      "primaryStatsNote": "Varies by profession Subtype (see requires.stats per subtype).",
      "summary": "The quintessential human. Focusing on adaptability, Professionals make a living working in NYTE City and have become experts at surviving. They bring skills, techniques and Tweaks to situations that expect a mundane human; Professionals teach them otherwise.",
      "gameplayStyle": "Professionals thrive on preparation and precision. Where others rely on supernatural gifts or tech, you rely on training, foresight, and execution. You excel in skill-driven play, turning planning, equipment, and expertise into decisive advantages.",
      "lore": "No bloodline. No implants rewriting their nervous system. No covenant with forces older than language. Just a person who decided that wasn't going to be enough of a reason to lose. They are not the most powerful thing in any room. They are frequently the most dangerous.",
      "classification": "mortal",
      "campaignPowerScaling": {
        "columns": [
          "Focused Skill Max Bonus",
          "Natural Advantages"
        ],
        "byPowerLevel": {
          "street": {
            "focusedSkillMaxBonus": 1,
            "naturalAdvantageRanks": 2
          },
          "heroic": {
            "focusedSkillMaxBonus": 2,
            "naturalAdvantageRanks": 3
          },
          "shadows": {
            "focusedSkillMaxBonus": 3,
            "naturalAdvantageRanks": 4
          },
          "wcd": {
            "focusedSkillMaxBonus": 4,
            "naturalAdvantageRanks": 5
          }
        }
      },
      "baselineTraits": [
        {
          "id": "focused-skills",
          "name": "Focused Skills",
          "description": "Every Professional subtype has a set of skills they have focused on that are optimal for their job. Easier to train, and masterable beyond the Campaign Power Level's maximum limits.",
          "effects": [
            "IP cost for Focused Skills: 3 x current rank (standard is 5 x current rank).",
            "Maximum rank of Focused Skills exceeds the Campaign Power Level limit by the Focused Skill Max Bonus."
          ]
        },
        {
          "id": "natural-advantages",
          "name": "Natural Advantages",
          "description": "Para-metaphysical abilities that give Professionals an edge. Select ranks equal to the Campaign Power Level's Natural Advantage Ranks from the listed pool, free of Character Point cost.",
          "pool": [
            {
              "advantageId": "ambidextrous",
              "maxRank": 1
            },
            {
              "advantageId": "danger-sense",
              "maxRank": 5
            },
            {
              "advantageId": "educated",
              "maxRank": 5
            },
            {
              "advantageId": "favored-skill",
              "maxRank": 5
            },
            {
              "advantageId": "iron-will",
              "maxRank": 1
            }
          ]
        }
      ],
      "specialization": {
        "label": "Subtype",
        "required": true,
        "intro": "When selecting the Professional Archetype, you select your profession Subtype. Each Subtype has Required Stats (minimum thresholds) and a unique Tweak - pseudo-supernatural abilities developed through a powerful connection to the craft.",
        "options": [
          {
            "id": "cleaner",
            "name": "Cleaner",
            "description": "Cleaners are killers. No other way to say it. A lucrative vocation, but only for those who can remain unseen and undetected.",
            "requires": { "stats": {
              "BOD": 6,
              "REF": 8
            } },
            "grants": [
              { "type": "kicker", "die": "1d6", "skills": ["stealth"], "name": "Vanish" },
              { "type": "limit", "per": "session", "name": "Vanish", "max": { "bonus": "REF" }, "text": "Pass a Stealth check." }
            ],
            "focusedSkills": { "ids": ["acrobatics", "combat-sense", "security", "stealth"], "choose": { "count": 2, "category": "combat" } },
            "tweak": {
              "name": "Vanish",
              "description": "A mastery over bodily movements combined with patience to effectively disappear altogether. You become a ghost in the flesh.",
              "benefits": [
                "Gain a 1d6 Kicker die for all Stealth Checks.",
                "You may automatically succeed a Stealth Skill Check a number of times per session equal to your REF Bonus."
              ]
            }
          },
          {
            "id": "enforcer",
            "issues": [{ "category": "nci", "class": "class-i" }],
            "chromeReminder": { "name": "Hardwired", "text": "Once on each of your turns, add a 1d4 kicker die to a check a system is doing active work in." },
            "name": "Enforcer",
            "description": "Police officer, bodyguard, corporate security, syndicate muscle, or the occasional vigilante. The patch on your shirt changes; the job doesn't. Every Enforcer carries a Neurocybernetic Interpreter (NCI), and almost none of them paid for it.",
            "requires": { "stats": {
              "BOD": 8,
              "COOL": 7
            } },
            "focusedSkills": { "ids": ["athletics", "combat-sense", "cybernetics", "intimidation", "investigation"], "choose": { "count": 1, "category": "combat" } },
            "tweak": {
              "name": "Duty Grade",
              "description": "Plenty of people in NYTE City carry chrome. You run it. Years of living with the NCI have taught your body to carry hardware the way other people carry an old injury: constantly, and without complaint.",
              "benefits": [
                "Interpreter. You have an NCI installed at no cost.",
                "Hardwired. Once on each of your turns, when an installed cybernetic system is doing active work in a check, you may choose to add a 1d4 kicker die to that check before you roll: an arm blade in a strike, an optical implant on an Awareness check, a SMARTlink guiding a shot.",
                "Hardened. When making a TECH Essence check to resist EMP and hardware failure, you may make a BOD Essence Check instead."
              ]
            }
          },
          {
            "id": "fence",
            "name": "Fence",
            "description": "You have a network of people who bring you things you can't get anywhere else - and the people of this world trust you. As part of the underworld economy, you can purchase extremely rare, high quality items.",
            "requires": { "stats": {
              "INT": 7,
              "MAG": 7
            } },
            "grants": [
              { "type": "takeX", "x": 5, "skills": ["persuasion"], "name": "Concierge", "whenText": "when negotiating prices with other vendors, merchants, and black marketeers" }
            ],
            "flagged": true,
            "flagNote": "F45: Concierge's \"Whenever making an appraisal of gear, contraband, or any standard items you may add a 1d4 kicker die\" names no Skill. Which one appraises? Left as the tweak's text until D rules (P21).",
            "playerNote": "Your GM names the Skill an appraisal uses. Add the 1d4 to that roll.",
            "focusedSkills": { "ids": ["awareness", "combat-sense", "streetwise", "basic-tech"] },
            "tweak": {
              "name": "Concierge",
              "description": "A foundation that lets you survive on wits and cunning, plus an underground knowledge of the black market.",
              "benefits": [
                "Take 5 on Persuasion checks when negotiating prices with vendors, merchants, and black marketeers.",
                "Add a 1d4 kicker die when appraising the value of gear, contraband, or standard items.",
                "Use a Streetwise Skill Check to determine what you know about a person, item, or situation: at 20+, the GM provides one non-public detail, plus one more per 5 points above 20 (max three details)."
              ]
            }
          },
          {
            "id": "jack-of-all-trades",
            "name": "Jack of All Trades",
            "description": "You've adapted to a way of life that allows you to pick up skills quickly - the quality of being a genius with the capacity for comprehending even complex skills.",
            "requires": { "stats": {
              "INT": 9,
              "COOL": 7
            } },
            "focusedSkills": { "ids": [], "all": { "throughRank": 4 } },
            "tweak": {
              "name": "Master of None",
              "description": "Real mastery comes from understanding all your options and using what you have available to the best of your ability.",
              "benefits": [
                "Once per encounter, apply a +1d4 kicker die to a number of skills up to your INT bonus. Once assigned, the bonus can't be reassigned for the remainder of that encounter.",
                "All skills are treated as Focused Skills and may be improved at 3 x current rank up to rank 4. From rank 5 on, the standard 5 x current rank applies.",
                "Master of None doesn't raise any skill's starting rank past your Campaign Power Level's Max Skill Rank."
              ]
            },
            "grants": [{ "type": "limit", "per": "encounter", "name": "Master of None", "text": "+1d4 on as many Skills as your INT bonus, until the encounter ends." }]
          },
          {
            "id": "mercenary",
            "name": "Mercenary",
            "description": "People who sell their talent for the craft of combat to the highest bidder. An abundance of training and mental conditioning makes them a good commodity.",
            "requires": { "stats": {
              "BOD": 6,
              "REF": 7
            } },
            "focusedSkills": { "ids": ["athletics", "awareness", "combat-sense", "handguns"], "choose": { "count": 1, "category": "combat" } },
            "tweak": {
              "name": "Battle Hardened",
              "description": "Combat has been part of your life so long it's nearly your best friend. Pain, disorientation, and serious injury have made you far tougher than the average person.",
              "benefits": [
                "Immunity to one combat condition: Dazed, Knocked Down, Agony, or Sickened.",
                "Gain +3 to your next combat action whenever you are Surprised or Ambushed.",
                "You may add another condition immunity in place of a Major Milestone during gameplay, to a maximum of 3 immunities overall."
              ]
            }
          },
          {
            "id": "slayer",
            "name": "Slayer",
            "description": "Slayers dedicate themselves to killing the supernatural forces of darkness. They learn how they operate, who they feed on, and how to kill them efficiently.",
            "requires": { "stats": {
              "INT": 7,
              "BOD": 5,
              "EMP": 7
            } },
            "grants": [
              { "type": "kicker", "die": "1d6", "skills": ["archery", "beam-weapons", "handguns", "heavy-weapons", "martial-arts", "melee", "rifles", "smgs"], "name": "Hunter's Calling", "whenText": "when facing a supernatural enemy" },
              { "type": "kicker", "die": "1d6", "skills": ["occult-lore", "tracking"], "name": "Hunter's Calling", "whenText": "when hunting your quarry" }
            ],
            "focusedSkills": { "ids": ["athletics", "combat-sense", "intuition", "occult-lore", "stealth", "survival", "tracking"] },
            "tweak": {
              "name": "Hunter's Calling",
              "description": "Knowledge and instinct honed against the things that hunt in the dark.",
              "benefits": [
                "When facing a supernatural enemy, gain a +1d6 kicker die to combat checks against those targets. This applies to Occult Lore and Tracking skills as well when hunting your quarry.",
                "Opposed or Extended WILL Essence Checks used to defend against psychic, magical, or supernatural attacks have Automatic Hits equal to your EMP bonus."
              ]
            }
          },
          {
            "id": "true-warrior",
            "name": "True Warrior",
            "description": "A life spent in practice and training. The body isn't just physical, but spiritual: True Warriors draw upon their own life force, Chi, to perform incredible feats.",
            "requires": { "stats": {
              "BOD": 8,
              "REF": 7
            } },
            "focusedSkills": { "ids": ["acrobatics", "combat-sense", "intuition", "martial-arts", "occult-lore"] },
            "tweak": {
              "name": "Power Style",
              "description": "Pseudo-supernatural abilities using the body's energy (Chi). Usable Chi equals your TOL score; each ability has a Chi cost. Activate individually or simultaneously via a WILL Essence Check (TN 8, TH 1 per ability being activated). Cumulative cost of active abilities cannot exceed TOL. Activating or switching abilities requires the check again; on failure, no abilities can be activated until a successful check (once per turn in combat). All abilities are sustained through concentration.",
              "benefits": [
                "Iron Shirt [Chi 2]: Gain Natural Armor equal to BOD Bonus + 1.",
                "Unwavering Focus [Chi 3]: Focused Skills gain a 1d4 kicker die while active.",
                "Fleet of Foot [Chi 3]: Run, Sprint, and Jump are doubled.",
                "Wind Dancing Defense [Chi 4]: Gain a 1d6 kicker die when using Dodge during combat.",
                "Death Touch [Chi 4]: Martial Arts attacks are Armor Piercing when not using melee weapons.",
                "Flying Talons [Chi 5]: Make 3 throwing attacks using thrown weapons matching your Martial Art style, once per turn, following the same rules as a firearm burst."
              ]
            },
            "grants": [{ "type": "kicker", "die": "1d4", "skillsFrom": "focused", "name": "Unwavering Focus", "whenText": "while Unwavering Focus is active" },
                       { "type": "kicker", "die": "1d6", "skills": ["dodge"], "name": "Wind Dancing Defense", "whenText": "when using Dodge during combat, while active" },
                       { "type": "naturalArmor", "id": "iron-shirt", "name": "Iron Shirt",
                         "stat": "BOD", "plus": 1, "while": "while active" },
                       { "type": "movement", "id": "fleet-of-foot", "name": "Fleet of Foot",
                         "times": 2, "paces": ["run", "sprint"], "while": "while active" },
                       /* Decision 290: Death Touch. A conditional AP on a natural attack rolled with Martial Arts ("when not using melee weapons"); `natural` keeps it off a carried Martial Arts weapon. Engine.naturalAttacks reads it. */
                       { "type": "attackTag", "id": "death-touch", "name": "Death Touch", "tag": "AP", "skills": ["martial-arts"], "natural": true, "while": "while active" }]
          },
          {
            "id": "wheelman",
            "name": "Wheelman",
            "description": "A calling to live on the edge of the world with nothing but skill and adrenaline - and a kinship with machines that can push any vehicle beyond normal limits.",
            "requires": { "stats": {
              "BOD": 6,
              "REF": 9
            } },
            "grants": [
              { "type": "explodeOn", "faces": [9, 10], "skills": ["pilot"], "name": "Stunt Driver" },
              { "type": "takeX", "x": 6, "skills": ["pilot"], "name": "Stunt Driver", "whenText": "on your next Pilot check, instead of a free stunt, when you declare a stunt for the first time on your turn" }
            ],
            "focusedSkills": { "ids": ["athletics", "awareness", "basic-tech", "combat-sense", "pilot", "deception"] },
            "tweak": {
              "name": "Stunt Driver",
              "description": "How far can the boundaries of physics be pushed? You don't hesitate to find out. (Piloting a mech is considered a vehicle.)",
              "benefits": [
                "While piloting any vehicle you have the Lucky advantage (Boosting costs 1 LUCK, Exploding costs 2 LUCK).",
                "Pilot Skill Checks explode on a natural 9 or 10. When you declare a stunt for the first time on your turn, it doesn't use your stunt action - or you may instead Take 6 on your next Pilot check.",
                "REF Essence Checks related to piloting a vehicle start with 1 automatic Hit."
              ]
            }
          }
        ]
      },
      "coreMechanic": {
        "name": "Tweaks & Focused Skills",
        "description": "A Professional doesn't have a power that defines them. They have a method - and devotion to a method has a way of becoming something else entirely. Something the city might even call a Tweak.",
        "panels": [
          {
            "id": "focused-skills",
            "type": "focusedSkills",
            "title": "Focused Skills"
          },
          {
            "id": "tweak",
            "type": "specializationText",
            "field": "tweak",
            "title": "Tweak"
          }
        ]
      },
      "powers": [],
      "powersNote": "Powers section marked TBD in WIP.",
      "vulnerabilities": [],
      "growth": {
        "minorMilestones": "shared",
        "majorMilestones": "general"
      }
    },
    {
      "id": "vampire",
      "name": "Vampire",
      "status": "draft",
      "primaryStats": [
        "BOD",
        "REF",
        "MOB"
      ],
      "summary": "What happens when hunger outlives the person who carried it. Death took everything that made them ordinary and left the appetite behind, sharpened and patient and wearing a face that still remembers how to smile.",
      "gameplayStyle": "A Vampire doesn't choose the night. The night is simply where the work gets done. How your hunger expresses itself depends on your blood: some Vampires win at the table, some in the street, and some live between the two, bound by a Code. Every power you use is a debt paid in someone else's blood, and the Thirst keeps an exact account.",
      "lore": "In NYTE City they hide in plain sight. Turning makes a Vampire leaner and hungrier: the skin cools to shades of gray and violet, and it sharpens who they already were rather than replacing it. In a city where surgery sells razor cheekbones and pale, flawless skin to anyone who can pay, an unearthly Vampire reads as wealth, not as something inhuman. The Unseen Court keeps their kind out of the headlines and inside every room that matters. When someone vanishes off the street, the city blames Fragmentation, the chems, or bad luck. It never blames the stranger who bought them a drink.",
      "classification": "supernatural",
      "campaignPowerScaling": {
        "columns": [
          "Stat Bonus",
          "Starting SFR",
          "Rate of Use (RoU)",
          "Base Powers",
          "Max Starting Rank"
        ],
        "notes": "Focus Stats are BOD, REF, and MOB. Bonus stat points can push a base stat beyond 10. Innate powers are yours at rank 1. Each Base Power takes one of your Bloodline's powers at rank 1, and Character Points raise a power up to your Max Starting Rank or learn a new one at rank 1.",
        "focusStats": [
          "BOD",
          "REF",
          "MOB"
        ],
        "byPowerLevel": {
          "street": {
            "focusStatBonusRoll": "1d4",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 8 },
            "rou": 4,
            "basePowers": 2,
            "maxStartingRank": 1
          },
          "heroic": {
            "focusStatBonusRoll": "2d4",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 14 },
            "rou": 6,
            "basePowers": 3,
            "maxStartingRank": 2
          },
          "shadows": {
            "focusStatBonusRoll": "3d4",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 20 },
            "rou": 8,
            "basePowers": 4,
            "maxStartingRank": 2
          },
          "wcd": {
            "focusStatBonusRoll": "4d4",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 26 },
            "rou": 10,
            "basePowers": 5,
            "maxStartingRank": 3
          }
        }
      },
      /* Base Powers are spent at creation (Decisions 200, 240): each takes one
         power of the Bloodline at rank 1, held once placed. A power with no
         `origin` is Innate: `granted` holds it at rank 1 and Base Powers
         never go in it. `countBy` and `maxRankBy` are data paths (Decision
         135); `maxRankBy` caps a power's starting rank, CP included. CP also
         learns a power of the Bloodline at rank 1 (Decision 264), and every CP rank
         is a Boost, held to the power level's `maxBoost`. */
      "powersBought": {
        "countBy": "campaignPowerScaling.basePowers",
        "maxRankBy": "campaignPowerScaling.maxStartingRank",
        "granted": "innate"
      },
      "baselineTraits": [
        {
          "id": "supernatural",
          "name": "Supernatural",
          "description": "You use your Spiritual Force Rating (SFR) to fuel your powers. Each round, the SFR you can spend at once is limited by your Rate of Use (RoU). As a supernatural creature, you are limited to the Universal Advantages.",
          "effects": [
            "Gains SFR and RoU per Campaign Power Scaling.",
            "Can purchase Universal Advantages only."
          ]
        },
        {
          "id": "pain-immunity",
          "name": "Pain Immunity",
          "description": "Your body no longer reports damage as pain.",
          "benefit": "You suffer no pain penalties from ordinary damage. Sunlight is the one pain you still feel, and it is excruciating.",
          /* Decision 202 (VQ22): Health Levels lost put you on the Pain
             table only when Withering took them; Conditions add as ever. */
          "pain": { "healthLevelsFrom": "withering" }
        },
        {
          "id": "sanguine-harvest",
          "name": "Sanguine Harvest",
          "description": "Your fangs open a vein, and the blood refills what your powers spend.",
          "benefit": "Bite a grappled or helpless target that can bleed and drain its HL. Each HL drained takes one full turn and restores SFR (see the Thirst)."
        },
        {
          "id": "fangs-of-the-fallen",
          "name": "Fangs of the Fallen",
          "description": "Your bite is both a weapon and a tool.",
          "benefit": "In combat, a bite attack uses Melee and deals BOD+3 damage. When you feed on a mortal, your bite dulls pain and closes clean within the hour. The victim gains +1 Hit on BOD Essence checks against disease and poison for 24 hours. They also make an opposed WILL Essence check against you; on a loss, they become compliant and suggestible to your commands. Supernatural creatures are unaffected by these feeding effects."
        }
      ],
      /* Weapon lines on Main, beside the carried ones (Decision 200): one a
         trait gives, one a held power gives (`power`, +`perRank` damage a rank
         past the first), and one a creation choice names (`choice`), silent
         while a toggle is on `offWhen`'s option. */
      "naturalWeapons": [
        { "name": "Bite", "kind": "bite", "from": "Fangs of the Fallen", "skill": "melee", "damage": "BOD+3" },
        { "name": "Claws", "kind": "claw", "from": "with Bestial Blessings", "power": "bestial-blessings", "perRank": 1, "skill": "melee", "damage": "BOD+3", "tags": ["AP"] },
        { "choice": "ancient-weapon", "from": "The Ancient Weapon", "offWhen": { "panel": "code", "option": "Broken", "text": "It doesn't answer while your Code is broken." } }
      ],
      "specialization": {
        "label": "Bloodline",
        "required": true,
        "intro": "Every Vampire carries the blood of a sire, and every sire carries a bloodline older than any city on the map. The bloodline shapes how you hunt: where you win, what you spend, and what it costs you when the night goes wrong.",
        "options": [
          {
            "id": "strigoi",
            "name": "Strigoi",
            "description": "Deception & Intellect. \"Blood is Leverage.\" The oldest bloodline, out of Romania and every story told since. The Strigoi own the social side of the night: any table where power is negotiated, from a corporate floor to the Unseen Court itself. Illusion is where they shine, and when the mask drops, what is underneath is a monster.",
            "features": [
              { "name": "Masked and Unmasked", "text": "Masked powers work on what people perceive. They hide you, deceive the eye, and slip into the mind while the room still believes nothing is wrong. Unmasked powers are the body itself turned into a weapon. The moment you use one, every Masked power you have running falls away." },
              { "name": "Glamour", "text": "Shadow Play cast only on your own appearance, voice, and scent costs SFR equal to its rank." },
              { "name": "Every Mind at the Table", "text": "Masked powers affect supernatural minds as well as mortal ones." }
            ]
          },
          {
            "id": "upyr",
            "name": "Upyr",
            "description": "Raw Savagery. \"Blood is Fuel.\" The Upyr come out of the Russian cold, and the cold came with them. They are the street racers, the underground fighters, the enforcers nobody crosses twice. Their powers are the cheapest in the archetype to run and the hardest to hide, and the hungrier an Upyr gets, the more dangerous it becomes.",
            "features": [
              { "name": "Frozen Fire", "text": "At or below half your maximum SFR, your bloodline powers that deal damage gain +2 damage, and Nightmare Visage needs +1 TH to resist. Frenzy checks work as normal." },
              { "name": "Built to Last", "text": "Iron Hide is a long shell, Icebound Resilience a short surge. You can hold both; they don't stack." }
            ]
          },
          {
            "id": "draugur",
            "name": "Draugur",
            "description": "Discipline & War. \"Blood is Oath.\" The Draugur rose in the far north, the dead who never reached Valhalla, and they still call on Odin. They walk NYTE City as weathered bikers and old mercenaries: a fury that could empty a street, bound by a Code it chose for itself. Not good. Not evil. Something with lines it will not cross.",
            "features": [
              { "name": "The Ancient Weapon", "text": "At character creation, choose your weapon. It is bound to your blood. As a Fast Action, banish it to wherever such things wait, or call it back to your hand from anywhere. While your Code is broken, it doesn't answer." },
              { "name": "The Code", "text": "At character creation, write three tenets with your GM: the Hunt (who you will kill), the Bond (who you stand for), and the Word (how you fight and keep your deals)." },
              { "name": "Acting on the Code", "text": "When a scene puts a tenet in play and you follow it, Battleborn Instinct, Blood of Valhalla, and Hel's Dread each gain +1 to their effect for the scene." },
              { "name": "Breaking the Code", "text": "You suffer the Pact consequences: +1 TH on every Essence check until you make amends the GM agrees to." }
            ],
            "choices": [
              {
                "id": "ancient-weapon",
                "name": "The Ancient Weapon",
                "type": "weapon",
                "options": [
                  { "id": "blade", "name": "Blade", "examples": "sword, axe, seax", "skill": "melee", "damage": "BOD+6", "style": "Blade", "reach": "1m", "parry": "+1", "damageType": "Normal", "tags": ["Bound", "Bleeding"] },
                  { "id": "blunt", "name": "Blunt", "examples": "hammer, mace, club", "skill": "melee", "damage": "BOD+7", "style": "Blunt", "reach": "1m", "parry": "+1", "damageType": "Normal", "tags": ["Bound", "Knockdown"] },
                  { "id": "spear", "name": "Spear", "examples": "spear, glaive", "skill": "melee", "damage": "BOD+6", "style": "Blade", "reach": "2m", "parry": "+1", "damageType": "Normal", "tags": ["Bound", "Reach"] }
                ]
              },
              {
                "id": "code",
                "name": "The Code",
                "type": "text",
                "text": "Write your three tenets with your GM. Some examples are below.",
                /* `examples[].values` are in `fields`' order. */
                "fields": [
                  { "id": "hunt", "name": "The Hunt", "prompt": "Who you will kill" },
                  { "id": "bond", "name": "The Bond", "prompt": "Who you stand for" },
                  { "id": "word", "name": "The Word", "prompt": "How you fight and keep your deals" }
                ],
                "examples": [
                  { "name": "The Road", "values": ["Only those who have chosen violence", "Never leave one of your own behind", "A wrong is answered in kind, never more, never less"] },
                  { "name": "The Hall", "values": ["Never the young, the sick, or the defenseless", "Anyone at your table is under your protection", "Face what you fight: no poison, no traps, no hiding"] },
                  { "name": "The Contract", "values": ["Never kill for pleasure", "Whoever you are paid to protect, you protect absolutely", "A deal struck is kept to the letter"] }
                ]
              }
            ]
          }
        ]
      },
      "coreMechanic": {
        "name": "The Thirst",
        "description": "Every power you use is paid for in blood, and only blood pays it back. Spend up to your RoU in SFR each round. The Thirst takes its toll every day: you lose SFR equal to half your RoU for each full day that passes without feeding. Older Vampires don't feed less often. They feed bigger. Feeding takes time (a full turn for each HL drained), takes control (in combat, a Grapple or a helpless target), and can kill: victims at 0 HL die unless stabilized. Stored blood keeps a Vampire alive. Only the hunt keeps it full.",
        "panels": [
          {
            "id": "sfr",
            "type": "tracker",
            "title": "SFR",
            "max": "startingSFR",
            "counts": "down",
            "resource": "sfr",
            "turnCap": "rou",
            "note": "Counts spend against a computed pool. RoU caps a single round."
          },
          /* Decision 201 (VQ21): feeding refills the pool `resource` names, a
             kind's `perHL` for each HL drained, never past the max, or past
             `upToShare` of it for stored blood. A day unfed takes `share` of
             RoU. At `low.at` (RoU) or under, `low` says what's owed. */
          {
            "id": "thirst",
            "type": "feed",
            "title": "The Thirst",
            "resource": "sfr",
            "unit": "HL drained",
            "kinds": [
              { "id": "fresh", "name": "Fresh", "text": "a living mortal", "perHL": 3 },
              { "id": "stored", "name": "Stored", "text": "blood bags, the recently dead", "perHL": 2, "upToShare": 0.5 }
            ],
            "unfed": { "label": "A day unfed", "share": 0.5 },
            "unrested": { "label": "A day without rest", "share": 0.5, "plus": 2, "text": "A day without rest: instead of A day unfed, the day's Thirst and 2 more." },
            "low": { "at": "rou", "name": "Hunger", "text": "Your SFR is at your RoU or lower. Make a WILL Essence check (TN 7, TH 1) or fall into a Blood Frenzy." }
          },
          {
            "id": "code",
            "type": "toggle",
            "title": "The Code",
            "origin": "draugur",
            "options": [
              { "name": "Kept" },
              { "name": "Broken", "effectText": "+1 TH on every Essence check until you make amends the GM agrees to. Your Ancient Weapon doesn't answer." }
            ]
          }
        ]
      },
      "powers": [
        { "id": "bestial-blessings", "name": "Bestial Blessings", "cost": "1 SFR, until dismissed or the encounter ends", "effect": "Retractable claws: BOD+3 melee damage, AP, and +2 MOB for climbing. Claws retract if you are stunned or knocked unconscious.", "perRank": "+1 damage (max 5)", "maxRank": 5 },
        { "id": "vitality-surge", "name": "Vitality Surge", "cost": "2 SFR per HL healed", "effect": "Fast Action: heal up to your rank in HL per round. Can't restore Withering damage. At Rank 5, severed limbs regenerate.", "perRank": "+1 HL per round (max 5)", "maxRank": 5,
          /* Decision 268: a press that heals 1 to rank HL and spends `sfr.perHl` an HL, never Withering. Engine.surgeable and surgePower read it; the cost text above agrees (checked by script). */
          "surge": { "hl": { "perRank": 1 }, "sfr": { "perHl": 2 } } },
        { "id": "preternatural-speed", "name": "Preternatural Speed", "cost": "2 SFR per round, sustained", /* Decision 266: `run` is what a sustained cost means to the sheet. `sfr` is perRank × rank + plus; `each: "round"` pays on Start and at every Turn Reset ("start" is the activated kind a later power adds). It agrees with `cost`, checked by script. */ "run": { "sfr": { "plus": 2 }, "each": "round" }, "effect": "+2 MOB, +2 to defensive actions (Dodge and Parry), and one extra movement action each turn. Doesn't stack with other speed powers.", "perRank": "None", "ranked": false, "grants": [{"type": "checkMod", "amount": 2, "skills": ["dodge", "melee"], "whenText": "on defensive actions (Dodge and Parry), while Preternatural Speed runs"}] },
        { "id": "cursed-evolution", "name": "Cursed Evolution", "cost": "None", "effect": "Drink at least 1 HL of another Vampire's blood and win an opposed WILL Essence check to gain access to the bloodline it was made with. Bloodline powers are bought with IP; one bloodline per Vampire. Not available with Pure Blooded.", "perRank": "+1 Hit (max 3)", "maxRank": 3, "gainsSpecialization": 1,
          "gainsSpecializationText": "You drank at least 1 HL of a Vampire of that Bloodline and won the opposed WILL Essence check. Your table settles that; the sheet rolls nothing." },

        { "id": "shadow-play", "origin": "strigoi", "name": "Shadow Play (Masked)", "cost": "Rank + 2; rank alone for a glamour on yourself", "effect": "An illusion of an object, person, or scene within WILL meters, real to all senses, lasting 1 hour per WILL. Anyone scrutinizing it makes a WILL Essence check (TN 8, TH = rank) to see through it.", "perRank": "+1 TH (max 5)", "maxRank": 5 },
        { "id": "nightmare-echo", "origin": "strigoi", "name": "Nightmare Echo (Masked)", "cost": "Rank", "effect": "On a bite, the target makes a WILL Essence check (TN 8, TH = rank + 1) or suffers −1 to all combat checks and −5% to SAN checks for 1d4 hours.", "perRank": "+1 TH and −5% (max 5)", "maxRank": 5 },
        { "id": "veil-of-night", "origin": "strigoi", "name": "Veil of Night (Masked)", "cost": "Rank per round, sustained", "run": { "sfr": { "perRank": 1 }, "each": "round" }, "effect": "Darkness within 20 meters: +2 Stealth, and your aura is hidden unless revealed by a WILL Essence check (TN 8, TH = rank + 1). True Faith and magical light pierce it.", "perRank": "+5m and +1 TH (max 5)", "maxRank": 5, "grants": [{"type": "checkMod", "amount": 2, "skills": ["stealth"], "whenText": "in darkness within 20 meters, while Veil of Night runs"}] },
        { "id": "bone-spines", "origin": "strigoi", "name": "Bone Spines (Unmasked)", "cost": "Rank", "effect": "Spines for the encounter: +3 melee damage, +5 while grappling.", "perRank": "+1 damage (max 5)", "maxRank": 5,
          "flagged": true, "flagNote": "F55: is the grappling +5 instead of the +3 or on top of it, and does a rank add to it? 0413 doesn't say (L5b, Decision 292). Stubbed: the mark computes the +3 with its rank and prints the +5 as the book writes it.", "playerNote": "How the +5 while grappling stacks with the +3 isn't written yet. Your GM rules it.",
          "grants": [{ "type": "attackMod", "class": "melee", "damage": { "plus": 3, "perRank": 1 }, "text": "+5 while grappling", "whenText": "with your Bone Spines out" }] },
        { "id": "monstrous-maw", "origin": "strigoi", "name": "Monstrous Maw (Unmasked)", "cost": "Rank + 2", "effect": "For 1 round, your bite gains +10 damage and AP 3, and a hit against an unarmored target severs a limb (Maimed).", "perRank": "+1 round (max 5)", "maxRank": 5,
          "grants": [{ "type": "attackMod", "kinds": ["bite"], "damage": { "plus": 10 }, "text": "AP 3, and a hit on an unarmored target severs a limb (Maimed)", "whenText": "while Monstrous Maw is open" }] },
        { "id": "rending-claws", "origin": "strigoi", "name": "Rending Claws (Unmasked)", "cost": "Rank", "effect": "With Bestial Blessings active, your claw attacks this round gain +2 damage per rank and inflict Bleeding for rounds equal to rank.", "perRank": "+2 damage and +1 round of Bleeding (max 5)", "maxRank": 5,
          "grants": [{ "type": "attackMod", "kinds": ["claw"], "damage": { "plus": 2, "perRank": 2 }, "rounds": { "plus": 1, "perRank": 1 }, "text": "Bleeding for {rounds}", "whenText": "on this round's claw attacks, with Bestial Blessings out" }] },

        /* Iron Hide and Icebound Resilience: Natural Armor while running, asked
           for on a hit (Decision 104's `while`, read off a held power's rank). */
        { "id": "icebound-resilience", "origin": "upyr", "name": "Icebound Resilience", "cost": "Rank + 2", "run": { "sfr": { "perRank": 1, "plus": 2 }, "each": "start" }, "effect": "For 3 rounds: +2 BOD, +2 REF, +1 Natural Armor, and resistance to extreme cold, knockdown, and slowing.", "perRank": "+1 round (max 4)", "maxRank": 4,
          "grants": [{ "type": "naturalArmor", "plus": 1, "while": "while Icebound Resilience is running", "noStack": "built-to-last" },
            { "type": "timer", "rounds": { "plus": 3, "perRank": 1 }, "run": true, "text": "Resists cold, knockdown and slowing." }] },
        { "id": "iron-hide", "origin": "upyr", "name": "Iron Hide", "cost": "Rank per round, sustained", "run": { "sfr": { "perRank": 1 }, "each": "round" }, "effect": "Gain Natural Armor equal to rank + 1.", "perRank": "+1 Natural Armor (max 3)", "maxRank": 3,
          "grants": [{ "type": "naturalArmor", "perRank": 1, "plus": 1, "while": "while Iron Hide is running", "noStack": "built-to-last" }] },
        { "id": "rend-and-tear", "origin": "upyr", "name": "Rend and Tear", "cost": "Rank", "effect": "Claws and fangs gain AP 2 and inflict Bleeding for 2 rounds. A kill refunds the SFR spent on this activation.", "perRank": "+1 round of Bleeding (max 5)", "maxRank": 5,
          "grants": [{ "type": "attackMod", "kinds": ["claw","bite"], "rounds": { "plus": 2, "perRank": 1 }, "text": "AP 2, Bleeding for {rounds}", "whenText": "while Rend and Tear is active" }] },
        { "id": "cold-embrace", "origin": "upyr", "name": "Cold Embrace", "cost": "Rank per round, sustained", "run": { "sfr": { "perRank": 1 }, "each": "round" }, "effect": "Enemies within 3 meters make a BOD Essence check (TN 8, TH = rank) each round or take Pain Levels equal to rank. True Faith and other Vampires are unaffected.", "perRank": "+1 TH and +1 Pain Level (max 5)", "maxRank": 5 },
        { "id": "nightmare-visage", "origin": "upyr", "name": "Nightmare Visage", "cost": "Rank + 2", "effect": "Enemies within 5 meters make a WILL Essence check (TN 9, TH = rank) or are Frightened for 1 round. Anyone who resists is immune for the encounter.", "perRank": "+1m and +1 TH (max 3)", "maxRank": 3 },
        /* Decision 267: a `hitTaken` grant answers a hit. `immune` makes every damage type without `magical` nothing while the power runs,
           before armor; `absorb` and `minus` (with `magical: true`) act after armor and Natural Armor, Odin's Aegis then Null Field
           (Decision 236's stage). `react` on the power is what ticking it spends. Engine.hitAnswers is the one reader. */
        { "id": "red-mist", "origin": "upyr", "name": "Red Mist", "cost": "3 SFR", "run": { "sfr": { "plus": 3 }, "each": "start" }, "effect": "For 1 minute, you become mist: immune to Physical damage and able to pass through tight spaces, but unable to attack. Sunlight still burns you, and Elemental, Spirit, and Aether damage still affect you.", "perRank": "+1 minute (max 4)", "maxRank": 4,
          "grants": [{ "type": "hitTaken", "immune": true }] },

        { "id": "battleborn-instinct", "origin": "draugur", "name": "Battleborn Instinct", "cost": "Rank + 2", "effect": "With an Ancient Weapon: +2 to all combat checks and one extra attack per round for WILL rounds. Ends if you are immobilized or incapacitated.", "perRank": "+1 to combat checks (max 5)", "maxRank": 5, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["melee"], "whenText": "with an Ancient Weapon, while Battleborn Instinct runs"}] },
        { "id": "deathless-resilience", "origin": "draugur", "name": "Deathless Resilience", "cost": "3 SFR, once per encounter", "effect": "Always: you don't bleed, need no air, and are immune to fear. As a reaction, when reduced to 0 Health by anything but Withering, rise with 1 HL.", "perRank": "None", "ranked": false, "grants": [{ "type": "limit", "per": "encounter", "sfr": 3, "text": "Dropped to 0 Health? Rise with 1 Health Level. Not against Withering." }] },
        { "id": "blood-of-valhalla", "origin": "draugur", "name": "Blood of Valhalla", "cost": "Rank + 2 per round, sustained", "run": { "sfr": { "perRank": 1, "plus": 2 }, "each": "round" }, "effect": "+2 melee damage and regenerate HL equal to rank each round (never Withering). Vitality Surge can't be used while active. When it ends, −4 to all combat actions for 1d4 rounds, and it can't restart until then.", "perRank": "+1 HL and −1 to the crash penalty (max 4)", "maxRank": 4,
          /* Decision 268: `roundHeal` heals perRank × rank HL at Turn Reset while it runs, never Withering (Engine.roundHeals); `blocks` names the powers that can't be used while it runs (Engine.surgePower). */
          "grants": [{ "type": "roundHeal", "perRank": 1 }, { "type": "attackMod", "class": "melee", "damage": { "plus": 2 }, "whenText": "while Blood of Valhalla runs" },
            { "type": "timer", "rounds": { "die": "1d4" }, "after": true, "text": "−4 to combat actions, less 1 a rank past the first." }], "blocks": ["vitality-surge"] },
        { "id": "odins-aegis", "origin": "draugur", "name": "Odin's Aegis", "cost": "Rank, as a reaction", "react": { "sfr": { "perRank": 1 } }, "effect": "Reduce the damage of one Elemental, Spirit, or Aether attack by your BOD bonus + 2 × rank. No effect on physical attacks.", "perRank": "+2 reduction (max 5)", "maxRank": 5,
          "grants": [{ "type": "hitTaken", "minus": { "stat": "BOD", "perRank": 2 }, "magical": true }] },
        { "id": "spectral-veil", "origin": "draugur", "name": "Spectral Veil", "cost": "Rank + 2 per round, sustained", "run": { "sfr": { "perRank": 1, "plus": 2 }, "each": "round" }, "effect": "Semi-ethereal: immune to Physical damage, able to pass through walls, +2 Stealth. You can attack only with your Ancient Weapon, and can't handle any other object. Sunlight still burns you, and Elemental, Spirit, and Aether damage still affect you.", "perRank": "+1 Stealth (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["stealth"], "whenText": "while Spectral Veil runs"}, { "type": "hitTaken", "immune": true }] },
        { "id": "hels-dread", "origin": "draugur", "name": "Hel's Dread", "cost": "Rank", "effect": "Living creatures within 3 meters make a WILL Essence check (TN 9, TH = rank) or take −3 to all combat checks until they pass the same check at the end of a later turn. No effect on the undead or the fear-immune.", "perRank": "+1 TH (max 5)", "maxRank": 5 }
      ],
      "vulnerabilities": [
        { "id": "sunlight", "name": "Sunlight and UV", "description": "Exposure to direct sunlight deals 1d4 Withering damage per round. UV weapons built to mimic natural light, like the Sunburst Grenade, deal Withering damage as well. SFR can't prevent or heal it; it heals only naturally." },
        { "id": "consecration", "name": "Consecration", "description": "Consecrated weapons, from blessed rounds to consecrated arrowheads, deal Withering damage. The blessing has to be in the weapon. A crucifix around a frightened neck is jewelry. Consecrated ground is a WILL Essence check (TN 8, TH 2) to cross and causes 1d4 Withering damage when entering." },
        { "id": "staking", "name": "Staking", "description": "Anything through the heart, of any material, paralyzes you until it's removed." },
        { "id": "day-rest", "name": "Day Rest", "description": "Vampires must rest each day in a dark, secure place and are helpless while resting. A day without rest costs half your RoU in SFR and 2 more. It doesn't rise from day to day." },
        { "id": "blood-frenzy", "name": "Blood Frenzy", "description": "When your SFR drops to your RoU or lower, make a WILL Essence check (TN 7, TH 1) to resist your hunger. Success delays the Frenzy for one hour, and each later delay adds +1 TH. Failure triggers it the moment you smell or see fresh blood. In Frenzy you don't tell friend from foe and ignore tactics, attacking and draining the nearest living creature until satiated or subdued; with no one near, you roam in search of prey. You can't stop feeding willingly. It ends with a WILL Essence check (TN 8, TH 2) each round once your SFR is above twice your RoU, by being physically restrained, or by being knocked unconscious at 0 HL." }
      ],
      "growth": {
        "minorMilestones": "shared",
        /* 0413's own Majors, offered alone (Decision 217: the shared `majorGeneral` is the Professional's), on the engine Decision 199
           built for the Werewolf's. `prerequisites` is the one vocabulary (Decision 91): `majorCount`, `milestones`, `specialization`
           (the Bloodline you were made with, never one you opened), `notWith` (Major ids that bar this one if taken) and
           `noSpecializationGained` (barred once another Bloodline is open). A `choice` of type `power` makes taking it ask which
           power of another Bloodline it holds (the Major's `power`, rank 1). `grants`: `rou` and `sfrMax` as the Werewolf's,
           `feed` (a Thirst kind's `perHL` added, `upToShare` raised) and `withering` (`halve`: Withering through a hit is halved,
           never below 1). Decision 223. */
        "majorMilestones": [
          { "id": "blood-conditioning", "name": "Blood Conditioning", "prerequisites": {}, "benefit": "+2 RoU.", "grants": [{ "type": "rou", "amount": 2 }] },
          { "id": "growing-hunger", "name": "Growing Hunger", "prerequisites": {}, "benefit": "+6 maximum SFR.", "grants": [{ "type": "sfrMax", "amount": 6 }] },
          { "id": "pure-blooded", "name": "Pure Blooded", "prerequisites": { "notWith": ["splice"], "noSpecializationGained": true }, "benefit": "Bloodline powers cost 1 less SFR, to a minimum of 1. Can't be taken with Splice or Cursed Evolution." },
          { "id": "splice", "name": "Splice", "prerequisites": { "notWith": ["pure-blooded"] }, "benefit": "Select one power from a different bloodline. Can't be taken with Pure Blooded.", "choice": { "type": "power", "from": "otherSpecialization" } },
          { "id": "dead-warrior", "name": "Dead Warrior", "prerequisites": {}, "benefit": "Bloodline powers that deal damage gain +2 damage." },
          { "id": "blood-feast", "name": "Blood Feast", "prerequisites": {}, "benefit": "Gain +1 SFR per HL when feeding on fresh blood.", "grants": [{ "type": "feed", "kind": "fresh", "perHL": 1 }] },
          { "id": "reservoir", "name": "Reservoir", "prerequisites": { "majorCount": 1 }, "benefit": "Carry blood stones that hold blood for you, letting you fuel powers without tapping your own SFR." },
          { "id": "blood-alchemist", "name": "Blood Alchemist", "prerequisites": { "majorCount": 1 }, "benefit": "Stored blood can fill your SFR to its maximum, still at 2 SFR per HL.", "grants": [{ "type": "feed", "kind": "stored", "upToShare": 1 }] },
          { "id": "levitation", "name": "Levitation", "prerequisites": {}, "benefit": "Glide soundlessly at your MOB speed, at a height in meters equal to your WILL. Knocked unconscious, you fall." },
          { "id": "night-wings", "name": "Night Wings", "prerequisites": { "milestones": ["levitation"], "majorCount": 1 }, "benefit": "Levitation becomes flight at 160 kph, with +3 to Acrobatics checks and Defensive Actions in the air.", "grants": [{"type": "checkMod", "amount": 3, "skills": ["acrobatics"], "whenText": "in the air"}, {"type": "checkMod", "amount": 3, "skills": ["dodge", "melee"], "whenText": "on Defensive Actions in the air"}] },
          { "id": "dark-rending", "name": "Dark Rending", "prerequisites": { "majorCount": 1 }, "benefit": "Your Bestial Blessings claws extend into spectral talons that can strike Unbodied creatures, and anything else immune to Physical damage, as though it were solid." },
          { "id": "frenzy-resistance", "name": "Frenzy Resistance", "prerequisites": { "majorCount": 1 }, "benefit": "+1 Hit on WILL Essence checks to resist Blood Frenzy." },
          { "id": "blood-control", "name": "Blood Control", "prerequisites": { "milestones": ["frenzy-resistance"] }, "benefit": "In Blood Frenzy, you choose whom to feed from and can spare your allies." },
          { "id": "stolen-face", "name": "Stolen Face", "prerequisites": { "specialization": ["strigoi"], "majorCount": 1 }, "benefit": "Your Shadow Play glamour can wear the exact face, voice, and mannerisms of anyone you have fed on. Against people who know them, the glamour gains +2 TH to see through." },
          { "id": "breath-of-winter", "name": "Breath of Winter", "prerequisites": { "specialization": ["upyr"], "majorCount": 1 }, "benefit": "Spend 2 SFR to exhale a 5-meter cone of killing cold. Everyone in it makes a BOD Essence check (TN 8, TH 2) or takes Elemental damage equal to your BOD." },
          { "id": "returning-strike", "name": "Returning Strike", "prerequisites": { "specialization": ["draugur"], "majorCount": 1 }, "benefit": "Throw your Ancient Weapon as a ranged attack using your Melee skill; it returns to your hand at the end of your turn." },
          { "id": "defiance-of-sol", "name": "Defiance of Sol", "prerequisites": { "majorCount": 2 }, "benefit": "Indirect sunlight (overcast skies, deep shade, light through glass) deals 1 Withering damage per round. In direct sunlight, spend 2 SFR per round to take no damage that round. Sunlight is still the one pain you feel." },
          { "id": "wither-ward", "name": "Wither Ward", "prerequisites": { "majorCount": 2 }, "benefit": "All Withering damage you take is halved, never below 1.", "grants": [{ "type": "withering", "halve": true }] },
          { "id": "life-sense", "name": "Life Sense", "prerequisites": { "majorCount": 2 }, "benefit": "+5 to hearing-based Awareness checks within 20 meters, and +5 to Human Perception, Med Tech, and First Aid when detecting intent or injuries.", "grants": [{"type": "checkMod", "amount": 5, "skills": ["awareness"], "whenText": "on hearing-based checks within 20 meters"}] },
          { "id": "kiss-of-night", "name": "Kiss of Night", "prerequisites": { "majorCount": 3 }, "benefit": "You know how to make another Vampire: drain your prey nearly dry, then feed them your blood. They make a WILL Essence check (TN 9, TH 3) to survive the change. A botch kills them; fewer than 3 Hits makes a Ghoul; success brings them into your bloodline." },
          { "id": "unholy-covenant", "name": "Unholy Covenant", "prerequisites": { "majorCount": 3 }, "benefit": "Summon an undead or abyssal minion and share your Bloodline powers with it; it draws on your SFR if it has none of its own. Feed it on its first night or it disintegrates at dawn." },
          { "id": "death-rites", "name": "Death Rites", "prerequisites": { "majorCount": 4 }, "benefit": "At 0 HL, make a WILL Essence check (TN 8, TH 2; TN 10, TH 5 if Withering killed you). Success brings you back in your cursed form, whole or remade from shadow, and you must feed until your SFR is full or face true death." }
        ]
      }
    },
    {
      "id": "werewolf",
      "name": "Werewolf",
      "status": "draft",
      "primaryStats": [
        "BOD",
        "REF",
        "MOB"
      ],
      "summary": "Lycanthropy is a gift, a curse or a transaction: immense strength, savage instinct, and a duty older than the city. A Werewolf shifts into its beast form when words stop working and something more permanent is required.",
      "gameplayStyle": "A Werewolf doesn't choose what they are. They choose what they do with it. You work the spaces between the city's factions carrying a secret that would send most people running. Loyalty matters. Territory matters. The beast is always there, with its own opinions, and learning to work with it is the difference between a Werewolf who survives and one who becomes a problem.",
      "lore": "For as long as there have been people, there have been wolves in the shadows, watching and waiting. They don't hunt mankind. They stand between it and the things beyond the Veil. Werewolves are a myth in NYTE City; the corporations keep what they know under lock and key. They are the knife in the dark, the last line of defense against things humanity cannot, or should not, know about. The beast is not a separate creature. It is the same person, with different priorities.",
      "classification": "supernatural",
      "campaignPowerScaling": {
        "columns": [
          "Stat Bonus",
          "Starting SFR",
          "Rate of Use (RoU)",
          "Base Powers",
          "Max Starting Rank"
        ],
        "notes": "Focus Stats are BOD, REF, and MOB. Bonus stat points can push a base stat beyond 10, and Werewolf form adds +2 REF, +2 MOB and +4 BOD on top. Innate powers are yours at rank 1. Each Base Power takes one of your Origin's powers at rank 1, and Character Points raise a power up to your Max Starting Rank or learn a new one at rank 1.",
        "focusStats": [
          "BOD",
          "REF",
          "MOB"
        ],
        "byPowerLevel": {
          "street": {
            "focusStatBonusRoll": "1d4",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 5 },
            "rou": 3,
            "basePowers": 1,
            "maxStartingRank": 1
          },
          "heroic": {
            "focusStatBonusRoll": "1d4+1",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 10 },
            "rou": 5,
            "basePowers": 2,
            "maxStartingRank": 1
          },
          "shadows": {
            "focusStatBonusRoll": "1d4+2",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 15 },
            "rou": 7,
            "basePowers": 2,
            "maxStartingRank": 2
          },
          "wcd": {
            "focusStatBonusRoll": "1d4+3",
            "startingSFR": { "stat": "WILL", "times": 3, "plus": 20 },
            "rou": 9,
            "basePowers": 3,
            "maxStartingRank": 2
          }
        }
      },
      /* As the Vampire's (Decisions 215, 240, 264): Innate powers granted at rank 1,
         each Base Power takes one of the Origin's at rank 1, and CP learns one at rank 1 too. */
      "powersBought": {
        "countBy": "campaignPowerScaling.basePowers",
        "maxRankBy": "campaignPowerScaling.maxStartingRank",
        "granted": "innate"
      },
      /* Decision 266 (0414): every Innate and Origin power runs only in Werewolf Form, and no single power
         can cost more than the Rate of Use. `runsIn` names the toggle panel and the option it needs;
         `powerCostCap: "rou"` reads the same Rate of Use the SFR panel's `turnCap` does. CyberWolf
         Protocol is a starter power, not one of `powers`, so neither applies to it. */
      "runsIn": { "panel": "form", "option": "Werewolf" },
      "powerCostCap": "rou",
      "baselineTraits": [
        {
          "id": "supernatural",
          "name": "Supernatural",
          "description": "You use your Spiritual Force Rating (SFR) to fuel your powers. Each round, the SFR you can spend at once is limited by your Rate of Use (RoU). As a supernatural creature, you are limited to the Universal Advantages.",
          "effects": [
            "Gains SFR and RoU per Campaign Power Scaling.",
            "Can purchase Universal Advantages only."
          ]
        },
        {
          "id": "feral-instincts",
          "name": "Feral Instincts",
          "description": "Your senses never fully left the wild. Never switches off.",
          "grants": [{ "type": "checkMod", "amount": 2, "skills": ["awareness"], "whenText": "on checks that rely on sight, smell, or hearing" }],
          "benefit": "+2 to Awareness Skill checks that rely on sight, smell, or hearing."
        },
        {
          "id": "regeneration",
          "name": "Regeneration",
          "description": "In Werewolf form, flesh and bone knit back together almost as fast as they tear.",
          "benefit": "While shifted, regenerate 1 HL per round. Regeneration never restores Withering damage, and in human form you heal like anyone else."
        },
        {
          "id": "pack-mentality",
          "name": "Pack Mentality",
          "description": "Werewolves hunt best together. Never switches off.",
          "grants": [{ "type": "checkMod", "amount": 1, "skills": ["melee", "martial-arts"], "whenText": "on Close-range attacks against a target an ally is also attacking in Close range" }],
          "benefit": "+1 to Close-range Melee and Martial Arts attacks against a target an ally is also attacking in Close range. Summons, minions, and constructs count as allies."
        }
      ],
      "specialization": {
        "label": "Origin",
        "required": true,
        "intro": "Every Werewolf carries the wolf in one of three ways: to the Trueborn it's a gift, to the Wildblood a curse, and to the Forge Fang a transaction. Your Origin shapes your grip on the shift, how you refuel, and what the beast needs from you in return.",
        "options": [
          {
            "id": "trueborn",
            "name": "Trueborn",
            "description": "The Wolf is a Gift. The oldest Werewolves, from the days of Mesopotamia, when human families made a pact with the spirits of the wolf and the spirits bound themselves to those bloodlines for good. It passes from parent to child, and the family treats the first shift as a coming of age. The Trueborn don't lose themselves to the beast. They become it, and they are strongest anywhere they can see the night sky.",
            "features": [
              { "name": "Shifting", "text": "Shift into Werewolf form with a WILL Essence check (TN 7, TH 1). Shift back at will." },
              { "name": "Refuel", "text": "Recover 1 SFR per 10 minutes of time spent outdoors at night." },
              { "name": "Need", "text": "1 hour of moonlit time each day (see Call of the Wild)." }
            ],
            "withdrawal": {
              "need": "An hour of moonlit time under the night sky",
              "steps": [
                "Weakened: Moonsworn's passive bonuses fade.",
                "SFR can't refill above half.",
                "Losing control: shifting back takes a WILL Essence check (TN 7, TH 2), and when wounded, make the same check or shift."
              ]
            },
            "starterPower": {
              "name": "Moonsworn",
              "description": "In Werewolf form under the night sky, outdoors after dark, you gain +1 REF, +1 BOD, and +1 Hit on Essence checks to resist magic and supernatural effects. Smog and cloud don't matter; the moon is up there whether NYTE City shows it or not."
            }
          },
          {
            "id": "wildblood",
            "name": "Wildblood",
            "description": "The Wolf is a Curse. In the 1800s, alchemists tried to recreate the joining that made the Trueborn, and their experiments worked: they bound a wolf spirit to a human being, and the binding has passed down those families ever since. The spirit rides alongside you like a passenger with its own opinions. It doesn't talk. It wants. Many spirits answer a Wildblood, from every corner of the old world, and each one changes the shape of the wolf it rides.",
            "features": [
              { "name": "Shifting", "text": "Shift into Werewolf form with a WILL Essence check (TN 7, TH 2). Shift back at will." },
              { "name": "Refuel", "text": "Recover 1 SFR per 10 minutes of time spent in a wild place — a park, a riverbank, an overgrown lot, anywhere the veil runs thin." },
              { "name": "Need", "text": "1 hour in a wild place each day (see Call of the Wild)." }
            ],
            "withdrawal": {
              "need": "An hour in a wild place",
              "steps": [
                "Restless: +1 to the TN of WILL and COOL Essence checks.",
                "When wounded or cornered, WILL Essence check (TN 7, TH 2) or shift; you can't pay to choose the spirit.",
                "At nightfall, WILL Essence check (TN 7, TH 2) or the spirit takes you into the wild, transformed, until dawn."
              ]
            },
            "starterPower": {
              "name": "Aspect of the Beast",
              "description": "A spirit always rides your shift. When you shift, roll 1d6 on the table to see which spirit takes you, or pay 2 SFR to call any spirit you choose. You can choose a different spirit at any time by paying 2 SFR.",
              "rows": [
                { "d6": "1", "aspect": "Rougarou (Louisiana French)", "effect": "+2 to Melee attacks and Intimidation checks" },
                { "d6": "2", "aspect": "Vilkacis (Latvian)", "effect": "+2 to Stealth checks; mimic any voice you have heard" },
                { "d6": "3", "aspect": "Faoladh (Irish)", "effect": "+2 Natural Armor and +2 to Medical checks" },
                { "d6": "4", "aspect": "Cŵn Annwn (Welsh)", "effect": "+2 MOB and +2 to Tracking checks" },
                { "d6": "5", "aspect": "Amarok (Inuit)", "effect": "+2 BOD and +2 to Martial Arts attacks" },
                { "d6": "6", "aspect": "Ōkami (Japanese)", "effect": "+2 REF and +2 to Combat Sense checks" }
              ]
            }
          },
          {
            "id": "forge-fang",
            "chrome": "none",
            "chromeNote": "Your chrome is your powers. They're on Character.",
            "name": "Forge Fang",
            "description": "The Wolf is Property. Modern labs set out to isolate what makes the rumored beastkin what they are, to build a super soldier that could hold its own against the horrors in NYTE City's shadows. Only the wolf ever took, and every Forge Fang carries chrome. Regeneration should reject that hardware; Seta-16 suppresses it just enough for the implants to hold, and keeps the wolf fed and under control. The corporations own the supply, which means they own the wolf. Some obey. Others break free.",
            "features": [
              { "name": "Shifting", "text": "Shift into Werewolf form by spending 1 HL. This counts as Withering damage. Shifting back takes a WILL Essence check (TN 7, TH 2)." },
              { "name": "Refuel", "text": "A Seta-16 dose restores SFR equal to your RoU at the end of the scene." },
              { "name": "Need", "text": "A daily Seta-16 dose (see Call of the Wild)." }
            ],
            "grants": [{ "type": "endsWith", "name": "Refuel", "ask": "took", "sfr": "rou", "text": "A dose restores SFR equal to your RoU." }],
            "shiftCost": { "hl": 1, "category": "withering" },
            "withdrawal": {
              "need": "A Seta-16 dose",
              "steps": [
                "Withdrawal: −1 RoU.",
                "SFR can't refill above half.",
                "When wounded, WILL Essence check (TN 7, TH 2) or shift, and you can't shift back until dosed; each time you take damage, one active augmentation is DeSynced."
              ]
            },
            "starterPower": {
              "name": "CyberWolf Protocol",
              "description": "The lab's chrome and conditioning. Unlike every other Werewolf power, it works in both forms.",
              "rows": [
                { "augmentation": "Corporate Conditioning", "cost": "Passive", "effect": "+1 Hit on WILL Essence checks against fear or mind control" },
                { "id": "adaptive-skeleton", "augmentation": "Adaptive Skeleton", "cost": "2 SFR", "run": { "sfr": { "plus": 2 }, "each": "start" }, "effect": "+2 BOD, +2 REF, and Natural Armor 2 until end of scene", "grants": [{ "type": "naturalArmor", "amount": 2, "while": "while Adaptive Skeleton is running" }] },
                { "augmentation": "Active Camouflage", "cost": "2 SFR", "effect": "+2 to Stealth checks, and invisible to electronic surveillance. Both end the moment you attack.", "grants": [{ "type": "checkMod", "amount": 2, "skills": ["stealth"], "whenText": "while Active Camouflage runs, until you attack" }] }
              ]
            }
          }
        ]
      },
      "coreMechanic": {
        "name": "The Shift",
        "description": "The person steps aside and the wolf steps forward. The change takes one round; if the shifting check fails, try again next turn, and on a Botch wait 1d4 turns. The form costs no SFR once it arrives, and it ends when you shift back, are knocked unconscious, or take Withering damage reaching half your HL. Every Innate and Origin power works only in Werewolf form, except CyberWolf Protocol. Spend up to your RoU in SFR each round; no single power can cost more than your RoU, and a sustained power pays again each round (once per scene outside an encounter). SFR comes back three ways: a full night's rest refills it, your Origin refuels you between scenes, and Predator's Mark returns 2 SFR when you remove your prey.",
        "panels": [
          {
            "id": "sfr",
            "type": "tracker",
            "title": "SFR",
            "max": "startingSFR",
            "counts": "down",
            "resource": "sfr",
            "turnCap": "rou",
            "note": "Counts spend against a computed pool. RoU caps a single round."
          },
          {
            "id": "form",
            "type": "toggle",
            "title": "Form",
            "options": [
              { "name": "Human" },
              {
                "name": "Werewolf",
                "stats": [
                  { "stat": "REF", "plus": 2 },
                  { "stat": "MOB", "plus": 2 },
                  { "stat": "BOD", "plus": 4 }
                ],
                "naturalWeapons": [
                  { "name": "Claws", "kind": "claw", "skill": "melee", "damage": "BOD+8" },
                  { "name": "Fangs", "kind": "bite", "skill": "melee", "damage": "BOD+10" }
                ],
                "bars": { "stat": "TECH", "name": "Feral Mind" },
                "costFrom": "shiftCost",
                "endsAtWithering": 0.5,
                /* Decision 268: the form regenerates `hl` Health Levels at Turn Reset, never Withering, unless Withering has ended it. `trait` names the baseline trait whose name the sheet shows. Engine.formState reads both; roundHeals applies them. */
                "regenerates": { "hl": 1, "trait": "regeneration" },
                "flagged": true, "flagNote": "F51: does Regeneration stop when the Werewolf is knocked unconscious (the book ends the form there)? Built as: it stops only when Withering ends the form (formView.ended), because the sheet leaves the toggle to the player (Decision 268, HQ23). Deighton.",
                "playerNote": "Whether Regeneration stops when you're knocked out isn't settled. The sheet stops it only when Withering ends the form.",
                "summaryText": "+2 REF, +2 MOB and +4 BOD, in your skills, speed and Health Levels. Claws and Fangs. No TECH-based skills (Feral Mind). Regenerates 1 HL a round.",
                "endsText": "Withering damage has reached half your HL: the form ends."
              }
            ]
          },
          {
            "id": "call-of-the-wild",
            "type": "tracker",
            "title": "Call of the Wild",
            "max": 3,
            "stepsFrom": "withdrawal",
            "note": "Every day without meeting your Need adds a withdrawal step. Meeting it resets you."
          }
        ]
      },
      "powers": [
        { "id": "predators-mark", "name": "Predator's Mark", "cost": "1 SFR", "effect": "Mark one target you can sense: +1 to melee attacks against it until it is removed as a threat or the encounter ends. Regain 2 SFR when you remove it.", "perRank": "+1 to melee attacks (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "skills": ["melee"], "whenText": "on melee attacks against your marked target, while Predator's Mark runs"}] },
        { "id": "primal-leap", "name": "Primal Leap", "cost": "1 SFR", "effect": "Leap BOD × 2 meters horizontally or BOD meters vertically in one motion.", "perRank": "+2 meters across and +1 meter up (max 3)", "maxRank": 3 },
        { "id": "scent-tracking", "name": "Scent Tracking", "cost": "1 SFR per scene", "effect": "+2 to Tracking checks for creatures within a mile.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["tracking"], "whenText": "for creatures within a mile, while Scent Tracking runs"}, { "type": "limit", "per": "scene", "sfr": 1, "text": "A bonus to Tracking creatures within a mile." }] },
        { "id": "pheromone-aura", "name": "Pheromone Aura", "cost": "1 SFR per scene", "effect": "+2 to Intimidation checks.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["intimidation"], "whenText": "while Pheromone Aura runs"}, { "type": "limit", "per": "scene", "sfr": 1, "text": "A bonus to Intimidation." }] },
        { "id": "ferocious-howl", "name": "Ferocious Howl", "cost": "2 SFR", "effect": "Allies within 20 meters gain +1 Hit on WILL Essence checks for 1 round.", "perRank": "+1 round (max 3)", "maxRank": 3 },

        { "id": "apex-fury", "origin": "trueborn", "name": "Apex Fury", "cost": "3 SFR", "effect": "In Werewolf form under the night sky, gain +2 REF, BOD, and MOB until the encounter ends.", "perRank": "Rank 2: anywhere. Rank 3: anytime.", "maxRank": 3 },
        { "id": "moonlit-vitality", "origin": "trueborn", "name": "Moonlit Vitality", "cost": "None", "effect": "+1 SFR per 10-minute interval under the night sky, on top of your base recovery.", "perRank": "+1 SFR per interval (max 3)", "maxRank": 3 },
        { "id": "ancestral-wisdom", "origin": "trueborn", "name": "Ancestral Wisdom", "cost": "1 SFR per scene", "effect": "+3 to Occult Lore checks about supernatural matters.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 2, "skills": ["occult-lore"], "whenText": "about supernatural matters, while Ancestral Wisdom runs"}, { "type": "limit", "per": "scene", "sfr": 1, "text": "A bonus to Occult Lore on the supernatural." }] },
        { "id": "ancestral-dominance", "origin": "trueborn", "name": "Ancestral Dominance", "cost": "Rank", "effect": "Targets within 10 meters make a WILL Essence check (TN 8, TH 2) or gain Frightened for 1 minute.", "perRank": "+1 TH (max 3)", "maxRank": 3 },
        { "id": "spirit-pack", "origin": "trueborn", "name": "Spirit Pack", "cost": "1 SFR per wolf (up to 3)", "effect": "Spirit wolves for recon: unseen by mortals, able to pass through walls, immune to Physical damage, and sharing what they see and smell. They don't attack, but they count as allies for Pack Mentality.", "perRank": "+1 minute (max 3)", "maxRank": 3 },
        { "id": "shield-of-the-tribe", "origin": "trueborn", "name": "Shield of the Tribe", "cost": "Rank, as a reaction", "effect": "When an ally at Close range is hit, take the hit instead and reduce its damage by 2.", "perRank": "+2 reduction (max 3)", "maxRank": 3 },

        { "id": "predators-allure", "origin": "wildblood", "name": "Predator's Allure", "cost": "1 SFR per scene", "effect": "+2 to Persuasion or Seduction checks within 10 meters.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["persuasion", "seduction"], "whenText": "within 10 meters, while Predator's Allure runs"}, { "type": "limit", "per": "scene", "sfr": 1, "text": "A bonus to Persuasion and Seduction within 10 meters." }] },
        { "id": "instinctive-awareness", "origin": "wildblood", "name": "Instinctive Awareness", "cost": "1 SFR per scene", "effect": "+2 to Intuition checks to sense threats or the emotional state of a target within 10 meters.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["intuition"], "whenText": "to sense threats or the emotional state of a target within 10 meters, while Instinctive Awareness runs"}, { "type": "limit", "per": "scene", "sfr": 1, "text": "A bonus to Intuition for threats and moods within 10 meters." }] },
        { "id": "predators-silence", "origin": "wildblood", "name": "Predator's Silence", "cost": "1 SFR for 5 minutes", "effect": "+2 to Stealth checks.", "perRank": "+1 to the check (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "plus": 1, "skills": ["stealth"], "whenText": "while Predator's Silence runs"}] },
        { "id": "shadow-pack", "origin": "wildblood", "name": "Shadow Pack", "cost": "1 SFR per wolf (up to 3)", "effect": "Shadow wolves built for ambush: +2 to attacks in darkness. They dissolve in bright light.", "perRank": "+1 minute (max 3)", "maxRank": 3 },
        { "id": "the-passengers-eyes", "origin": "wildblood", "name": "The Passenger's Eyes", "cost": "1 SFR per scene", "effect": "Let the spirit look out: you see Unbodied spirits, and you can sense where the veil runs thin. Spirits know you can see them.", "perRank": "Rank 2: you can speak with what you see. Rank 3: you sense what holds a spirit here, a glimpse of its anchor or of what it needs to be laid to rest.", "maxRank": 3, "grants": [{ "type": "limit", "per": "scene", "sfr": 1, "text": "See Unbodied spirits, and where the veil runs thin." }] },
        { "id": "let-it-loose", "origin": "wildblood", "name": "Let It Loose", "cost": "Rank, sustained", "run": { "sfr": { "perRank": 1 }, "each": "round" }, "effect": "While active, the spirit pours into your claws and fangs. Your natural weapons deal Spirit damage instead of Physical and can strike Unbodied creatures.", "perRank": "+1 damage with natural weapons (max 3)", "maxRank": 3,
          "grants": [{ "type": "attackMod", "kinds": ["claw","bite"], "damage": { "plus": 0, "perRank": 1 }, "damageType": "Spirit", "text": "Spirit damage, and it strikes Unbodied creatures", "whenText": "while Let It Loose runs" }] },

        { "id": "steel-fangs", "origin": "forge-fang", "name": "Steel Fangs", "cost": "Rank", "effect": "Extend until retracted or the scene ends: Bite attacks gain +2 damage and AP. Extending again costs again.", "perRank": "+1 damage from bite attacks (max 3)", "maxRank": 3,
          "grants": [{ "type": "attackMod", "kinds": ["bite"], "damage": { "plus": 2, "perRank": 1 }, "text": "AP", "whenText": "while your Steel Fangs are out" }] },
        { "id": "serrated-claws", "origin": "forge-fang", "name": "Serrated Claws", "cost": "Rank", "effect": "Extend until retracted or the scene ends: claw attacks cause Bleeding for rounds equal to rank. Extending again costs again.", "perRank": "+1 round of Bleeding (max 3)", "maxRank": 3,
          "grants": [{ "type": "attackMod", "kinds": ["claw"], "rounds": { "plus": 1, "perRank": 1 }, "text": "Bleeding for {rounds}", "whenText": "while your Serrated Claws are out" }] },
        { "id": "seta-16-surge", "origin": "forge-fang", "name": "Seta-16 Surge", "cost": "None", "effect": "Once per encounter, regain SFR equal to your rank × 3. When the encounter ends, gain one withdrawal step; no dose clears it until you've had a night's rest.", "perRank": "+3 SFR regained (max 3)", "maxRank": 3, "grants": [{ "type": "limit", "per": "encounter", "gives": { "sfr": { "plus": 3, "perRank": 3 } }, "text": "Take SFR back now. One withdrawal step when the encounter ends; no dose clears it before a night's rest." }, { "type": "endsWith", "when": "used", "tracker": "call-of-the-wild", "text": "One withdrawal step. No dose clears it until you've had a night's rest." }] },
        { "id": "drone-pack", "origin": "forge-fang", "name": "Drone Pack", "cost": "1 SFR / drone (up to 3)", "effect": "Wolf drones with Natural Armor 1 and EMP Vulnerable. They power down at the end of the duration, and destroyed drones cost Çredits to replace.", "perRank": "+1 minute (max 3)", "maxRank": 3 },
        { "id": "combat-analytics", "origin": "forge-fang", "name": "Combat Analytics", "cost": "Rank", "effect": "Scan one target you can see. You learn its defenses, immunities, and vulnerabilities, and gain +1 to your attacks against it for the scene.", "perRank": "+1 to attacks (max 3)", "maxRank": 3, "grants": [{"type": "checkMod", "perRank": 1, "skills": ["archery", "beam-weapons", "handguns", "heavy-weapons", "martial-arts", "melee", "rifles", "smgs"], "whenText": "on attacks against the scanned target, for the scene"}] },
        { "id": "null-field", "origin": "forge-fang", "name": "Null Field", "cost": "Rank", "run": { "sfr": { "perRank": 1 }, "each": "start" }, "effect": "Absorbs up to 5 Elemental, Spirit, or Aether damage, until used up or the scene ends.", "perRank": "+5 absorbed (max 3)", "maxRank": 3,
          "grants": [{ "type": "hitTaken", "absorb": { "perRank": 5 }, "magical": true }] }
      ],
      "powersText": "Each Origin can also summon a pack of allied wolves. Each summoned wolf has 1 HL, Claw (+5 Melee, 5 damage), and Bite (+3 Melee, 8 damage), arrives within 10 meters, and stays for 1 minute. Each Origin's pack has its own nature.",
      "vulnerabilities": [
        { "id": "silver", "name": "Silver", "description": "Silver deals Withering damage. Regeneration can't restore it; it heals only naturally. Withering damage that reaches half your HL forces you out of Werewolf form." },
        { "id": "feral-mind", "name": "Feral Mind", "description": "While shifted, TECH-based skills are out of reach." },
        { "id": "call-of-the-wild", "name": "Call of the Wild", "description": "Every Origin has a Need, and withdrawal follows when it goes unmet (see the Call of the Wild tracker)." },
        { "id": "emp", "origin": "forge-fang", "name": "EMP", "description": "Your chrome is EMP Vulnerable. Make a TECH Essence check (TN 8, TH 2) to resist. Failure results in 1d4 rounds of DeSync on all cybernetic parts and powers: CyberWolf Protocol, Steel Fangs, Serrated Claws, Combat Analytics, and Null Field." }
      ],
      "growth": {
        "minorMilestones": "shared",
        /* 0414's own Majors, offered alone (Decision 217: the
           shared `majorGeneral` is the Professional's). `prerequisites.specialization` names the Origins that
           may take one (any of). A `form` grant changes the form a toggle
           carries (Decision 195): `withering: false` makes its cost ordinary
           damage, `weaponTags` tag its natural weapons, `barsPenalty` turns
           its bar into a penalty. `rou` and `sfrMax` add to SFR (Decision 199). */
        "majorMilestones": [
          { "id": "tireless", "name": "Tireless", "prerequisites": {}, "benefit": "+2 RoU.", "grants": [{"type": "rou", "amount": 2}] },
          { "id": "deep-reserves", "name": "Deep Reserves", "prerequisites": {}, "benefit": "+5 maximum SFR.", "grants": [{"type": "sfrMax", "amount": 5}] },
          { "id": "lead-the-pack", "name": "Lead the Pack", "prerequisites": {}, "benefit": "Allies attacking a target you're attacking at Close range gain +1 to their attacks." },
          { "id": "master-of-the-change", "name": "Master of the Change", "prerequisites": {}, "benefit": "+1 Hit on WILL Essence checks made under Call of the Wild." },
          { "id": "trueborn-mark", "name": "Trueborn Mark", "prerequisites": {"specialization": ["trueborn"]}, "benefit": "Predator's Mark returns 1 more SFR when you remove your prey." },
          { "id": "trueborn-tracking", "name": "Trueborn Tracking", "prerequisites": {"specialization": ["trueborn"]}, "benefit": "Scent Tracking also detects supernatural beings and magical effects." },
          { "id": "trueborn-pheromones", "name": "Trueborn Pheromones", "prerequisites": {"specialization": ["trueborn"]}, "benefit": "While Pheromone Aura is active, allies gain +1 Hit on WILL Essence checks." },
          { "id": "trueborn-howl", "name": "Trueborn Howl", "prerequisites": {"specialization": ["trueborn"]}, "benefit": "Ferocious Howl also grants allies +1 MOB and +1 COOL." },
          { "id": "swift-change", "name": "Swift Change", "prerequisites": {"specialization": ["trueborn"]}, "benefit": "Shifting takes a Fast Action instead of a full round." },
          { "id": "between-forms", "name": "Between Forms", "prerequisites": {"specialization": ["trueborn"], "majorCount": 1}, "benefit": "Once per scene, take on one piece of Werewolf form without fully shifting, either Natural Weapons or Regeneration, for up to WILL rounds. You keep your human face, your TECH skills, and your place in the room.", "grants": [{ "type": "timer", "rounds": { "derived": "WILL" }, "text": "One piece of the wolf." }, { "type": "limit", "per": "scene", "text": "One piece of the wolf, for up to WILL rounds." }] },
          { "id": "wildblood-mark", "name": "Wildblood Mark", "prerequisites": {"specialization": ["wildblood"]}, "benefit": "Allies gain +1 to melee and Martial Arts attacks against your marked prey." },
          { "id": "wildblood-tracking", "name": "Wildblood Tracking", "prerequisites": {"specialization": ["wildblood"]}, "benefit": "Scent Tracking also locates wounded or bleeding targets." },
          { "id": "wildblood-pheromones", "name": "Wildblood Pheromones", "prerequisites": {"specialization": ["wildblood"]}, "benefit": "While Pheromone Aura is active, allies gain +1 to melee and Martial Arts attacks." },
          { "id": "wildblood-howl", "name": "Wildblood Howl", "prerequisites": {"specialization": ["wildblood"]}, "benefit": "Ferocious Howl also grants allies +1 to Combat Sense checks." },
          { "id": "spirits-favor", "name": "Spirit's Favor", "prerequisites": {"specialization": ["wildblood"]}, "benefit": "When you shift, roll 1d6 twice and choose which spirit takes you. Calling a specific spirit costs 1 SFR instead of 2." },
          { "id": "two-riders", "name": "Two Riders", "prerequisites": {"specialization": ["wildblood"], "milestones": ["spirits-favor"]}, "benefit": "When you pay to call a spirit, the spirit you rolled stays too, and you carry both Aspects." },
          { "id": "forge-fang-mark", "name": "Forge Fang Mark", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "Predator's Mark pays out when anyone in your crew removes the prey." },
          { "id": "forge-fang-tracking", "name": "Forge Fang Tracking", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "Scent Tracking also includes infrared detection." },
          { "id": "forge-fang-pheromones", "name": "Forge Fang Pheromones", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "Pheromone Aura emits a high-pitched frequency that gives enemies −1 Hit on WILL Essence checks." },
          { "id": "forge-fang-howl", "name": "Forge Fang Howl", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "Ferocious Howl disrupts electronics: drones and devices within 20 meters lose their next action." },
          { "id": "override-protocol", "name": "Override Protocol", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "While dosed, shifting back to human form is automatic. In Seta-16 withdrawal, the WILL Essence check returns." },
          { "id": "hardline-shift", "name": "Hardline Shift", "prerequisites": {"specialization": ["forge-fang"]}, "benefit": "The HL you spend to shift no longer counts as Withering, so Regeneration restores it.", "grants": [{"type": "form", "withering": false}] },
          { "id": "the-wolf-beneath", "name": "The Wolf Beneath", "prerequisites": {"majorCount": 1}, "benefit": "Choose one Innate power; it works in human form." },
          { "id": "clear-head", "name": "Clear Head", "prerequisites": {"majorCount": 1}, "benefit": "In Werewolf form, you can use TECH-based skills at −2.", "grants": [{"type": "form", "barsPenalty": -2}] },
          { "id": "iron-jaw", "name": "Iron Jaw", "prerequisites": {"majorCount": 1}, "benefit": "Your claws and fangs gain AP.", "grants": [{"type": "form", "weaponTags": ["AP"]}] },
          { "id": "silverscar", "name": "Silverscar", "prerequisites": {"majorCount": 2}, "benefit": "Withering damage from silver is halved (never below 1).", "grants": [{ "type": "withering", "halve": true, "from": "silver" }] },
          { "id": "bone-and-sinew", "name": "Bone and Sinew", "prerequisites": {"majorCount": 2}, "benefit": "Regeneration restores 2 HL per round, and shifting into Werewolf form ends Maimed.", "grants": [{"type": "form", "regenerates": 2, "ends": ["maimed"]}] },
          { "id": "the-calling", "name": "The Calling", "prerequisites": {"specialization": ["trueborn", "wildblood"], "majorCount": 3}, "benefit": "You can pass the wolf on. Bite someone brought to 0 HL and let the spirit follow. They make a WILL Essence check (TN 9, TH 3). On a success, they rise Wildblood. With fewer than 3 Hits, the spirit doesn't take and the wound heals as a wound. On a botch, the spirit takes them completely, and what gets up is no longer a person." },
          { "id": "off-the-leash", "name": "Off the Leash", "prerequisites": {"specialization": ["forge-fang"], "majorCount": 3}, "benefit": "You can cook your own Seta-16. Given a night of downtime, a working lab, and a batch of precursors, make a Medical check against Difficulty 15. On a success, the batch yields 5 doses, plus 1 more for every 5 points you beat the difficulty by. On a failure, the precursors are wasted. On a botch, the batch is tainted: a tainted dose counts as a missed day, and you won't know which ones they are until you take one." }
        ]
      }
    },
    {
      "id": "custom",
      "name": "Custom",
      "status": "written-in",
      "chrome": "all",
      "summary": "Something the city never catalogued. You and your GM write it: what it is, what it can do, and what it costs you.",
      "writeIn": {
        "mechanics": [
          {
            "id": "magic",
            "label": "Uses magic",
            "note": "Tracks TOL, Exhaustion and the Cascade, as an Arcanist does."
          },
          {
            "id": "sfr",
            "label": "Uses SFR",
            "note": "Tracks an SFR pool. Its size is your GM's call."
          },
          {
            "id": "pools",
            "label": "Uses another pool",
            "note": "Tracks a pool you name: Glamour, Chi, a battery. Its size is your GM's call."
          }
        ],
        "powerUses": [
          "SFR",
          "TOL",
          "Kicker die"
        ]
      },
      "coreMechanic": {
        "panels": [
          {
            "id": "tol-spent",
            "type": "tracker",
            "title": "Tolerance",
            "max": "TOL",
            "note": "Gain Exhaustion as your powers say. Past zero, the Cascade panel opens; whether a spend sets one off is your GM's call.",
            "atMax": "Exhausted. No more TOL to spend until it's back above zero.",
            "overMax": "cascade",
            "tol": true,
            "flagged": true,
            "flagNote": "F56: the CRB Cascades a Rupture that takes TOL below zero (0480), one Cascade per Rupture. Does a Custom archetype's TOL spent as its powers say (Uses magic) Cascade past zero too? The panel shows the Cascade once, with no roll, until Deighton rules.",
            "when": "magic"
          },
          {
            "id": "sfr",
            "type": "tracker",
            "title": "SFR",
            "counts": "down",
            "resource": "sfr",
            "note": "Set the pool's size with your GM, then count down as you spend.",
            "when": "sfr"
          },
          {
            "id": "pool",
            "type": "tracker",
            "title": "Pool",
            "counts": "down",
            "perPool": true,
            "when": "pools",
            "note": "Set the pool's size with your GM, then count down as you spend."
          },
          {
            "id": "powers",
            "type": "powers",
            "title": "Powers"
          }
        ]
      }
    }
  ],
  /* MILESTONES -- advancement unlocks driven by Milestone Points (1/session,
     Decision 13). `rules` holds the cadence as numbers (Minor at 5/15/25...,
     Major at 10/20/30...); every "5, 15, 25..." a player reads is written
     from them (Decisions 67, 135), so the notes don't repeat them. `minorShared` is the pool everyone draws from, and any Minor repeats
     (Decision 217). `majorGeneral` is offered where an archetype's
     `growth.majorMilestones` is "general" (the Professional); every other
     archetype's Majors live in its own `growth` list.
     A Major with `row` goes on one weapon or armor row of the loadout, and its `grants` are read only there (Decision 263).
     `prerequisites` is the machine-enforced gate the app reads:
       majorCount: N            -> requires N majors already taken
       skills: { any:[[id,rank]] / all:[[id,rank]] }  -> skill thresholds by id
       advantages: { all:[[id,rank]] }                -> required advantages
       milestones: ["id"]       -> must already hold a named milestone (chains)
       note / skills.note        -> PROSE the app surfaces as a "GM:" confirm chip
     Use real catalog ids in prerequisites; prose `note` is for rules that aren't
     machine-checkable yet.
     REVIEW (F12): `minorShared` is sourced from REF_CRB v3.5; the WIP refers to
       an Advancement Section not yet written. Confirm for v4 (see
       `minorSharedSource`). The flag is in SCHEMA.md section 5.
     A Minor with a `choice` asks what it gives when taken, by `type`:
       skillRanks { count, ranks }, statPoint, disadvantageRank / advantageRank
       { maxPoints } (per rank), restore { options: [{kind:"san",points} |
       {kind:"massiveLevel",levels}] } (Decision 217). A Minor with `ipRoll: { count, sides, plus }` asks for the dice rolled and grants them plus `plus`
       IP (Decision 213); the prompt's "2d10" and "+ 15 IP" are read from it. */
  "milestones": {
    "rules": {
      "milestonePointsPerSession": 1,
      "minorFirstAt": 5,
      "minorEvery": 10,
      "majorFirstAt": 10,
      "majorEvery": 10,
      "minorNote": "All characters share the same pool. Any Minor can be picked again at any later Minor Milestone.",
      "majorNote": "Taken only once each, in any order, subject to prerequisites. The General list is the Professional's; every other archetype has its own, and a GM can write one in.",
      "source": "Cadence from REF_CRB Advancement + WIP Professional Growth section."
    },
    "minorShared": [
      {
        "id": "skilled",
        "name": "Skilled",
        "benefit": "Practice finally pays. Raise two different Skills by 1 rank each.",
        "choice": { "type": "skillRanks", "count": 2, "ranks": 1 }
      },
      {
        "id": "improved",
        "name": "Improved",
        "benefit": "Everything went into the work. Gain 3d10+30 IP. 10s explode.",
        "ipRoll": { "count": 3, "sides": 10, "plus": 30 }
      },
      {
        "id": "talented",
        "name": "Talented",
        "benefit": "Something you always had comes into focus. Gain a new Advantage worth 5 points or less, or one rank of an existing Advantage that has multiple ranks.",
        "choice": { "type": "advantageRank", "maxPoints": 5 }
      },
      {
        "id": "redeemed",
        "name": "Redeemed",
        "benefit": "Something that held you back lets go. Remove one rank of a Disadvantage worth 5 points or less.",
        "choice": { "type": "disadvantageRank", "maxPoints": 5 }
      },
      {
        "id": "honed",
        "name": "Honed",
        "benefit": "The body or mind settles into a sharper version of itself. Raise one Stat by 1, including WILL, TOL, or Luck.",
        "choice": { "type": "statPoint" }
      },
      {
        "id": "steadied",
        "name": "Steadied",
        "benefit": "The mind finds its footing again, or the body finishes learning its new shape. Restore 10 points of lost Sanity or 1 lost Health Level, never above your maximum.",
        "choice": { "type": "restore", "options": [ { "kind": "san", "points": 10 }, { "kind": "massiveLevel", "levels": 1 } ] }
      }
    ],
    "minorSharedSource": "REF_CRB (v3.5) - WIP refers to an Advancement Section not yet written. Flagged for v4 confirmation.",
    "majorGeneral": [
      {
        "id": "specialist",
        "name": "Specialist",
        "flavor": "You've been in this game long enough to know how to push it just a little further, when it counts.",
        "prerequisites": {
          "majorCount": 0
        },
        "flagged": true,
        "flagNote": "F47: Which kicker is \"Your Kicker Die\" for Specialist and Make My Own Luck: every kicker the character holds, one they choose, or another? No kicker changes size until D rules (P21).",
        "playerNote": "Which Kicker Die grows is your GM's call until the rule is settled.",
        "benefit": "Your Kicker Die increases by 1 size (d4 to d6, d6 to d8, or d8 to d10)."
      },
      {
        "id": "defensive-dance",
        "name": "Defensive Dance",
        "flavor": "The world slows. Blades blur. You don't move away - you move through.",
        "prerequisites": {
          "majorCount": 0,
          "skills": {
            "any": [
              [
                "dodge",
                1
              ],
              [
                "melee",
                1
              ]
            ]
          }
        },
        "benefit": "Once per encounter, when you succeed on two consecutive Defensive Actions in the same round, your next Defensive Action gains a +4 bonus.",
        "grants": [{ "type": "limit", "per": "encounter", "text": "Two Defensive Actions that succeed in a row in one round: +4 on the next." }]
      },
      {
        "id": "bullet-ballet",
        "name": "Bullet Ballet",
        "flavor": "Each shot a beat, each beat a kill. Welcome to the bullet ballet.",
        "prerequisites": {
          "majorCount": 0,
          "skills": {
            "note": "Rank 1+ in a Ranged Weapon skill"
          }
        },
        "benefit": "Once per encounter, when you succeed on two consecutive Ranged attacks in the same round, your next attack with that weapon gains a +4 bonus.",
        "grants": [{ "type": "limit", "per": "encounter", "text": "Two ranged hits in a row in one round: +4 on your next attack with that weapon." }]
      },
      {
        "id": "martial-momentum",
        "name": "Martial Momentum",
        "flavor": "Strike. Shift. Strike again. They fall before they even see the rhythm.",
        "prerequisites": {
          "majorCount": 0,
          "skills": {
            "any": [
              [
                "melee",
                1
              ],
              [
                "martial-arts",
                1
              ]
            ]
          }
        },
        "benefit": "Once per encounter, when you succeed on two consecutive Melee or Martial Arts attacks in the same round, your next attack with that weapon gains a +4 bonus.",
        "grants": [{ "type": "limit", "per": "encounter", "text": "Two Melee or Martial Arts hits in a row in one round: +4 on your next attack with that weapon." }]
      },
      {
        "id": "custom-fit",
        "name": "Custom Fit",
        "flavor": "In the world of armor couture, you're a bespoke badass.",
        "prerequisites": {
          "majorCount": 0
        },
        "row": { "kind": "armor", "slot": "body", "grants": [{ "type": "protStep", "amount": 1 }] },
        "benefit": "After personalizing a specific set of armor, permanently increase its damage reduction die by one step (d4 to d6, d6 to d8, max d12). Applies only to that armor; lost if it is sold, destroyed, or replaced."
      },
      {
        "id": "tuned-edge",
        "name": "Tuned Edge",
        "flavor": "You know exactly how it kicks, how it swings, and where to strike hardest.",
        "prerequisites": {
          "majorCount": 0,
          "skills": {
            "note": "Rank 1+ in the preferred Weapon skill"
          }
        },
        "row": { "kind": "weapons", "grants": [{ "type": "weaponBonus", "to": "damage", "amount": 1 }] },
        "benefit": "After refining a specific weapon, it gains +1 to damage. Applies only to that weapon; lost if it's significantly modified again, replaced, or destroyed."
      },
      {
        "id": "tools-of-the-trade",
        "name": "Tools of the Trade",
        "flavor": "Your tools aren't stock. They're wired, welded, and worn to your way of doing things.",
        "prerequisites": {
          "majorCount": 0,
          "gear": "At least one Tool-type item or kit"
        },
        "benefit": "Gain +1 to checks made with one specific tool or kit (Hacking, Lockpicking, First Aid, etc). Must be maintained to keep the bonus."
      },
      {
        "id": "skill-paragon",
        "name": "Skill Paragon",
        "flavor": "Some have made their skills more than a function of necessity. At this level it is a true art form.",
        "prerequisites": {
          "majorCount": 0,
          "note": "Pick a Focused Skill from your Profession"
        },
        "benefit": "The chosen skill can no longer botch on a natural 1; the 1 is added to your total like any other result.",
        "repeatable": "Can be chosen again for other skills."
      },
      {
        "id": "heroic-conditioning",
        "name": "Heroic Conditioning",
        "flavor": "You're in the thick of it all the time, and you don't succumb to physical exhaustion like others do.",
        "prerequisites": {
          "majorCount": 0
        },
        "benefit": "When doing any physical activity that requires a Skill, Essence, or Breaker Check, ignore 1 Pain Level of penalties."
      },
      {
        "id": "grace-under-fire",
        "name": "Grace Under Fire",
        "flavor": "When things go awry, it brings out your best.",
        "prerequisites": {
          "majorCount": 0
        },
        "benefit": "Select a non-combat skill. In an encounter, LUCK spent to Boost or Explode a Skill Check on that skill is reduced to 1."
      },
      {
        "id": "signature-weapon",
        "name": "Signature Weapon",
        "flavor": "A personalized, named weapon that reflects your growing legend.",
        "prerequisites": {
          "majorCount": 1,
          "skills": {
            "note": "Rank 4+ in the weapon type"
          },
          "gmApproval": true
        },
        "row": { "kind": "weapons", "catalog": true, "grants": [{ "type": "modSlots", "amount": 2 }] },
        "benefit": "Choose a base weapon. Upgrade it: +2 Mod Slots, +1 free Upgrade. Attunement: cannot be permanently taken from you except by destruction or conscious sacrifice; can always be repaired/rebuilt with time and resources."
      },
      {
        "id": "survival-instinct",
        "name": "Survival Instinct",
        "flavor": "Sometimes survival is the highest form of victory.",
        "prerequisites": {
          "majorCount": 1,
          "skills": {
            "all": [
              [
                "dodge",
                1
              ],
              [
                "melee",
                1
              ]
            ]
          }
        },
        "flagged": true,
        "flagNote": "F46: do kicker dice stack, and do two combine into the next die size up (Ken believes so; Weapon Expert's text is the evidence)? Each kicker shows on its own until D rules (P21). On Survival Instinct because its conditional 1d4 is what makes the overlaps reachable; a flagged Advantage would stop IP selling it (Decision 227).",
        "playerNote": "When two Kicker Dice meet on one roll, your GM rules how they combine.",
        "grants": [{ "type": "kicker", "die": "1d4", "skills": ["dodge", "melee"], "whenText": "once per encounter, on a Defensive Action (such as Dodge or Parry)" }, { "type": "limit", "per": "encounter", "text": "+1d4 on a Defensive Action." }],
        "benefit": "Once per encounter, add a 1d4 Kicker Die when taking a Defensive Action."
      },
      {
        "id": "weapon-expert",
        "name": "Weapon Expert",
        "flavor": "You know this weapon better than any other.",
        "prerequisites": {
          "majorCount": 1
        },
        "row": { "kind": "weapons", "grants": [{ "type": "kicker", "die": "1d4", "over": "1d4", "becomes": "1d6" }] },
        "benefit": "Select a specific weapon in your arsenal. Gain a +1d4 kicker to combat rolls using it; if a +1d4 already applies, it increases to +1d6 instead."
      },
      {
        "id": "unbreakable",
        "name": "Unbreakable",
        "flavor": "You've made it through the madness stronger and tougher than ever.",
        "prerequisites": {
          "majorCount": 1
        },
        "benefit": "When resisting mental assault with an Extended WILL Essence Check, gain 2 Automatic Hits. Stacks with the Iron Will Advantage."
      },
      {
        "id": "unfazed",
        "name": "Unfazed",
        "flavor": "Horrors of the supernatural don't hit like they used to.",
        "prerequisites": {
          "majorCount": 1
        },
        "benefit": "Once per encounter, automatically succeed on a Sanity Breaker Check.",
        "grants": [{ "type": "limit", "per": "encounter", "passes": "sanBreak", "text": "Pass a SAN Breaker Check." }]
      },
      {
        "id": "quick-study",
        "name": "Quick Study",
        "flavor": "You're fast at gauging a situation and knowing what's needed to move forward.",
        "prerequisites": {
          "majorCount": 1,
          "advantages": {
            "all": [
              [
                "danger-sense",
                1
              ]
            ]
          },
          // F11, closed by Decision 113: 0412 now reads "Intuition skill at
          // least Rank 1". It had said "Intuition Advantage", which no entry is.
          "skills": {
            "all": [
              [
                "intuition",
                1
              ]
            ]
          }
        },
        "grants": [{ "type": "takeX", "x": 6, "skills": ["combat-sense"] }],
        "benefit": "When making a Combat Sense Skill Check, you may Take 6."
      },
      {
        "id": "hardcore-parkour",
        "name": "Hardcore Parkour",
        "flavor": "You can do incredible things on foot that most can't.",
        "prerequisites": {
          "majorCount": 1,
          "skills": {
            "all": [
              [
                "acrobatics",
                4
              ]
            ]
          },
          "advantages": {
            "all": [
              [
                "danger-sense",
                1
              ]
            ]
          }
        },
        "grants": [
          { "type": "takeX", "x": 6, "skills": ["acrobatics"], "whenText": "when performing Stunts in an encounter that would require an Acrobatics Skill Check" },
          { "type": "checkMod", "amount": 3, "skills": ["dodge"], "whenText": "when performing a dodge as a defensive action" }
        ],
        "benefit": "When performing Stunts requiring an Acrobatics Skill Check, you can Take 6.",
        "details": [
          "Fall damage at 10 meters or less is reduced to 0.",
          "When performing a dodge as a defensive action, add +3 to the Dodge Skill Check."
        ]
      },
      {
        "id": "shake-it-off",
        "name": "Shake it Off",
        "flavor": "The body is an amazing thing and you've made yours extremely resilient.",
        "prerequisites": {
          "majorCount": 1,
          "advantages": {
            "all": [
              [
                "hard-to-kill",
                1
              ],
              [
                "thick-skull",
                1
              ],
              [
                "scrapper",
                1
              ]
            ]
          }
        },
        "benefit": "Gain 5 Natural Armor.",
        "repeatable": "Can be selected up to two times.",
        "grants": [{ "type": "naturalArmor", "amount": 5 }]
      },
      {
        "id": "make-my-own-luck",
        "name": "Make My Own Luck",
        "flavor": "You don't rely on Luck, you bend it to your will.",
        "prerequisites": {
          "majorCount": 2
        },
        "flagged": true,
        "flagNote": "F47: see Specialist. No kicker rolls twice until D rules which one is \"your Kicker Die\" (P21).",
        "playerNote": "Which Kicker Die rolls twice is your GM's call until the rule is settled.",
        "benefit": "When rolling your Kicker Die, roll twice and take the higher result."
      },
      {
        "id": "bullet-dodger",
        "name": "Bullet Dodger",
        "flavor": "You're keen on how to move when bullets are flying everywhere.",
        "prerequisites": {
          "majorCount": 2,
          "advantages": {
            "all": [
              [
                "hard-to-kill",
                1
              ],
              [
                "lucky",
                1
              ]
            ]
          }
        },
        "benefit": "When performing defensive actions against ranged attackers (such as taking cover), attackers roll an Accuracy Breaker Check at 35%. On success, normal defensive actions apply; otherwise, the ranged attack misses."
      },
      {
        "id": "cyber-psion",
        "name": "Cyber Psion",
        "flavor": "Your body can't tell the difference between the machine and the biological. Installed cybernetics are accepted as you.",
        "prerequisites": {
          "majorCount": 2,
          "advantages": {
            "all": [
              [
                "cyber-prophetical",
                1
              ],
              [
                "rapid-healing",
                1
              ]
            ]
          }
        },
        "grants": [{ "type": "chromeUpkeepFree" }],
        "benefit": "Cybernetics no longer need repair and regenerate like biological parts.",
        "details": [
          "You gain the Addiction Disadvantage at Rank 2 for consuming raw Carbon to sustain your inorganic structures."
        ]
      },
      {
        "id": "iconic-weapon",
        "name": "Iconic Weapon",
        "flavor": "Your Signature weapon becomes feared, respected, or whispered about in certain circles.",
        "prerequisites": {
          "majorCount": 3,
          "milestones": [
            "signature-weapon"
          ]
        },
        "grants": [{ "type": "checkMod", "amount": 5, "skills": ["deception", "intimidation", "persuasion", "seduction"], "whenText": "while your Signature weapon is visible" }],
        "row": { "follows": "signature-weapon", "grants": [{ "type": "modSlots", "amount": 1 }] },
        "benefit": "Upgrade it: +1 Mod Slot (total 3), +1 Upgrade (total 2). Attunement: Gain +5 on social skills (Deception, Intimidation, Persuasion, Seduction) when the weapon is visible."
      },
      {
        "id": "cant-see-me",
        "name": "Can't See Me",
        "flavor": "Some learn to hide well. Others learn to practically disappear - hiding even their aura from things that go bump in the night.",
        "prerequisites": {
          "majorCount": 3,
          "advantages": {
            "all": [
              [
                "danger-sense",
                1
              ],
              [
                "lucky",
                1
              ]
            ],
            "note": "Favored Skill: Stealth required"
          }
        },
        "benefit": "When a Stealth Skill Check is called, you may instead make a WILL Essence Check (TN 8, TH 3). On success, you are effectively invisible as you move through the environment. Detection requires a WILL Essence Check (TN = your WILL, TH = 3 + your Hits when entering stealth).",
        "details": [
          "Once entered, even those with Aura Sight cannot perceive you."
        ]
      },
      {
        "id": "god-tier",
        "name": "God Tier",
        "flavor": "Humanity is faced with death, granting a powerful incentive to do what no other being could imagine possible.",
        "prerequisites": {
          "majorCount": 3,
          "skills": {
            "note": "Selected Skill must be at least Rank 8"
          }
        },
        "benefit": "The selected Skill has a flat +25 Modifier instead of the standard Rank + Primary Stat + Synergy Bonus."
      },
      {
        "id": "legendary-weapon",
        "name": "Legendary Weapon",
        "flavor": "Your Iconic weapon is more than gear - it's a symbol, mythologized in the streets or the LINK.",
        "prerequisites": {
          "majorCount": 5,
          "milestones": [
            "iconic-weapon"
          ]
        },
        "row": { "follows": "signature-weapon", "grants": [{ "type": "modSlots", "amount": 1 }] },
        "benefit": "Upgrade it: +1 Mod Slot (total 4), +1 Upgrade (total 3). Signature Effect: a cinematic combat move or reactive ability once per session (work with GM; e.g. Vampiric weapon, Phasing attack, Surestrike). Attunement: bound to your identity - anyone else using it suffers significant penalties unless ritually attuned or part of your legacy.",
        "grants": [{ "type": "limit", "per": "session", "text": "Its signature effect." }]
      }
    ],
    "majorGeneralNote": "The General Major Milestones are the Professional's alone (Deighton's ruling, F9). Every other archetype is offered its own list, as it is written; a character that already took a General Major keeps it."
  },
  /* IMPROVEMENT POINTS (IP) -- post-creation advancement costs (Decision 14).
     `perHour` is Progression's Log a session rate and GM mode's close-out: 5 IP an hour of
     play, rounded up (0450, Decisions 206 and 228). `advantageCost` and
     `disadvantageBuyOff` are points x `timesPoints` a rank, flat by rank (0450,
     Deighton Q24); `restore` is 5 IP a point of SAN and 25 a Health Level lost
     to a maiming (0450, Decision 227).
     Stat raise = `statIncreaseCost.perPoint` x the CURRENT value, so it
     scales as the stat grows (Decision 135). Skill raise = `perRank` x current rank, Focused
     skills `focusedPerRank` x current rank (Decision 134: numbers the engine
     reads, not formula text). A power or Discipline raise is
     `powerIncreaseCost.perRank` x current rank, and rank 0 -> 1 (a new power,
     or a Discipline never trained) is a flat `newPower` (0450, Decision 194).
     `rankCap` caps skills/powers at 10 via IP: every cap an archetype prints
     is a creation cap (Ken, 2026-10-08). WILL and TOL are
     in `cannotRaiseDirectly` -- they only move via their input stats or manual
     adjustments. IPE = IP-purchased enhancement, tracked per target on the sheet.
     Learning a NEW skill after creation (rank 0 -> 1) is a flat
     `skillIncreaseCost.newSkill` -- the formula would price it at zero. At
     creation the same step costs 1 Skill Point, which is why a point in any
     skill you expect to want is worth it (it also switches on Synergy).
     Design-team ruling 2026-09-22, closed F14 (Decision 97). */
  /* APP COPY -- player-facing strings the app generates for a *state*, as
     opposed to prose that belongs to a rule. Rewriting the app's voice is a
     data edit: nothing here requires touching code (Decision 71).

     These follow docs/VOICE-APP.md. Two rules do the remembering for you:
       - Maintainer text NEVER renders. `flagNote` is for you and Deighton;
         `playerNote` is the only thing a player can see. A test enforces it.
       - "Not finished" is a STATE, not a sentence. Set `flagged` or a
         `status` and the app says the right thing on its own.

     Say what isn't settled and hand the table its authority. Never name a
     phase, a flag id, a field path, or a person. The app makes no promises
     about its own future. */
  /* The TAG (Gear, Decision 133) and going without one (W41). `text` is what
     hovering a TAG says; `choice` is the Identity step's TAG'd/TAGless pick;
     `tagless` is how a TAGless character's TAG reads. The number itself never
     changes: every character file needs it. */
  "tag": {
    "text": "Trusted Authentication Gateway",
    "choice": {
      "tagged": { "name": "TAG'd", "text": "The city issued you a TAG. It knows where you are, what you buy and who you talk to, and it pays you 625Ç a month for the privilege." },
      "tagless": { "name": "TAGless", "text": "No government identity. You deal in skrip, the UBI goes unclaimed, and the city's systems don't know your name." }
    },
    "tagless": { "label": "Off grid", "text": "TAGless: no government identity, no 625Ç UBI, business done in skrip." }
  },
  "appCopy": {
    "tagScan": { "button": "Scan", "flip": "Flip the barcode so a phone can read it", "back": "Flip it back" },
    "tableRound": "Round {n}",
    "readout": { "head": "Importing {file}", "recSessions": "{n} sessions on the record", "recSession1": "1 session on the record", "recIp": "{n} IP to spend", "recMp": "{n} MP", "draft": "Still in intake",
      "findings": "{n} to look at, up top", "findings1": "One to look at, up top", "charIn": "{name} is in.",
      "sessions": "{n} sessions", "session1": "1 session", "cast": "{n} in the cast", "players": "{n} at the table", "player1": "1 at the table",
      "fight": "A fight is on: round {n}", "tableIn": "{name} is in play.", "version": "Version {v}",
      "threats": "{n} threats", "threat1": "1 threat", "npcs": "{n} NPCs", "npc1": "1 NPC",
      "packIn": "{name} imported: {n} entries.", "packIn1": "{name} imported: 1 entry." },
    "death": {
      "said": "Dying. {label}: {n} of {max}.",
      "sessions": "Survived {n} sessions.", "session1": "Survived 1 session.", "died": "Died {date}.",
      "line": "Your story ends here. NYTE City keeps the file.",
      "look": "Look around the sheet", "home": "Go to Home", "new": "New character", "undo": "Undo: that's not how it happened",
      "alertWord": "DEAD.", "alert": "{count} {label}.", "counts": ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"],
      "whatNow": "What now?", "intro": "Who you were.", "dead": "Dead",
      "back": "Not tonight.",
      "recovery": ["You were dying. You stopped.", "One mark. You'll remember it.", "Two marks. One more and you were gone.", "Three marks, and you came back anyway."] },
    "msPlate": { "lineIp": "+{n} IP", "lineMp": "+{n} MP", "untitled": "{date}", "minorTitle": "Minor Milestone", "majorTitle": "Major Milestone", "left": "{n} to pick", "choose": "Choose", "minorReady": "Minor Milestone ready", "majorReady": "Major Milestone ready" },
    "termLightPenalty": "Attacks against targets in {name} areas take {n}.",
    "gearSpellNote": "The book prints no casting gear yet. What this does is your table's call.",
    "termLightNone": "Attacks against targets in {name} areas take no penalty.",
    "termPainPenalties": "{s} Skill checks · {e} Essence dice · {b}% Breaker",
    "termMilestoneSession": "Every session you play earns {n}.",
    "termMilestoneMinor": "Minor Milestones at {first} points, then every {every} after.",
    "termMilestoneMajor": "Major Milestones at {first} points, then every {every} after.",
    "termConditionRecovery": "Recovery: {text}",
    "termLuckSpend": "{action}, {cost} {luck}: {effect}",
    "expertHint": "Expert mode folds each entry to its name and cost; tap the ? beside one to read it.",
    "expertTitle": "Folds the reading on the Stats, Archetype, Skills and Character Points steps. Tap the ? beside one to read it.",
    "unsettledLabel": "Not settled yet",
    "hitKept": "Still here from before.",
    "hitStartOver": "Start over",
    "hitMelee": "Melee or Martial Arts",
    "hitDoubled": "Head: ×2",
    "hitThickSkull": "Head: not doubled (Thick Skull)",
    "unsettledRule": "This rule is still being written. Until it is, it's your GM's call.",
    "houseRuleLabel": "How this works",
    "railEmpty": "Your numbers fill in as you build.",
    "stepMore": "More about this step",
    "stepLess": "Less about this step",
    "statHint": "Tap a stat's number to pick its score.",
    "statPrices": "−2 costs 2 Stat Points, +2 gives 2 back.",
    "stepOneIntro": "Character Creation takes time. Pause when you need to. Nothing locks in until you're ready.",
    "stepOneGm": "If your GM hasn't named one yet, ask before you go on.",
    "leftToDo": "{n} left to do",
    "toFix": "{n} to fix first",
    "leftCount": "{n} left",
    "changeMind": {
      "cleared": "{name} cleared: {list}.",
      "setAside": "Set aside from {name}: {list}. Kept until you change anything but your archetype's choices.",
      "undone": "Undone: {name} is back as it was.",
      "undo": "Undo",
      "none": {
        "cleared": "Cleared: {list}.",
        "setAside": "Set aside: {list}. Kept until you change anything but your archetype's choices.",
        "undone": "Undone: your picks are back as they were."
      },
      "more": " and more",
      "goThere": "Go there",
      "broke": "Look at {step} again: {problem}",
      "brokeMany": "Look at {steps} again.",
      "finished": "finished",
      "again": "needs another look",
      "wrote": "what you wrote",
      "spells": ["1 spell", "{n} spells"],
      "basePowers": ["1 Base Power", "{n} Base Powers"],
      "boughtRanks": ["1 bought rank", "{n} bought ranks"],
      "rolls": ["1 roll", "{n} rolls"],
      "focusPoints": ["1 Focus point", "{n} Focus points"],
      "statBonusPoints": ["1 Stat Bonus point", "{n} Stat Bonus points"],
      "freeRanks": ["1 free rank", "{n} free ranks"],
      "advantages": ["1 Advantage", "{n} Advantages"],
      "focusedSkills": ["1 Focused Skill", "{n} Focused Skills"],
      "choices": ["1 choice", "{n} choices"],
      "origin": "the {label}",
      "subtype": ["the {label}", "{n} {label}s"]
    },
    "showAllOptions": "Show all {n} {label}s",
    "demandsFocus": "its bonus points go here, and can pass 10",
    "demandsFocusStats": "Focus Stats {stats}, {focus}.",
    "demandsWants": "{names} wants {stats}.",
    "demandsWant": "{names} want {stats}.",
    "demandsDepends": "{name} depends on the {label}",
    "demandsEach": "What each {label} needs",
    "demandsNeeds": "{name} needs {list}.",
    "numbersMean": "What the numbers mean:",
    "primaryStats": "Primary Stats:",
    "skillLineRead": "Beside each Skill: its Primary Stat, then its Synergy Bonus (syn), which counts once you've trained it.",
    "statModifier": "Modifier",
    "whyTitle": "Not right now",
    "whyName": "Why {name} can't go up",
    "lockFile": "Look for {file} in your browser's downloads. That file is your character: keep it, and send a copy to your GM.",
    "lockAgain": "Save it again",
    "lockGotIt": "Got it",
    "lockSavedAgain": "Saved again as {file}.",
    "showFewerOptions": "Show fewer",
    "cpNoneTaken": "None taken.",
    "statusLabel": {
      "draft": "in progress",
      "tbd": "not written yet",
      "written-in": "off the books"
    },
    "archetypeUnwritten": "{name}'s rules aren't finished yet. You can build one — your GM fills the gaps.",
    "archetypeWrittenIn": "{name} is yours and your GM's. Where the book is silent, your GM's word is the rule.",
    "writeInIntro": "Nobody in NYTE City has a file on what you are. Write one with your GM.",
    "writeInClassification": "What kind of being you are decides which Advantages you can buy.",
    "writeInTraits": "What's always true of you, with no roll and no cost.",
    "writeInPowers": "What you can do that others can't, and what it burns. The ones you start with are free. If one changes a stat, log it in Adjustments once you're locked.",
    "writeInVulnerabilities": "What hurts you, holds you back or gives you away.",
    "powerAddNote": "What you learn in NYTE City, you pay for: a new power costs {cost} IP and starts at rank 1.",
    "powerCustomNote": "For a power your GM gives this character. Write what it does; the sheet doesn't roll it.",
    "powerAddAdminNote": "Leave the cost blank to add it free, for a power creation missed.",
    "powerImproveNote": "Rewording a power costs IP; your GM names it. Rewrite what changed. Its rank rises on Progression. Your notes stay yours.",
    "specializationUnwritten": "The {label} options aren't written yet. Your character file remembers that.",
    "applyFromText": "Apply these from their text.",
    "lockIssued": "NYTE City knows your name now. {tag}. Your copy is {file}.",
    "lockIssuedTagless": "NYTE City doesn't know your name. Keep it that way. Your copy is {file}.",
    "statMaxBy": "Max {max} ({by}).",
    "statMaxOver": "{stat} is {value}, over {by}'s max of {max}.",
    "statMaxLock": "{stat} is {value}, over {by}'s max of {max}. Lower it on the {step} step.",
    "orphanLine": "{kind} \"{name}\" isn't in the current rules. The character keeps it, and your GM says what it does now.",
    "orphanChip": "not in the current rules",
    "originAsk": "How did magic find you?",
    "orphanNote": "This {kind} isn't in the current rules.",
    "introSkills": "A trained Skill rolls 1d10 + its Rank, its Primary Stat and its Synergy Bonus. An untrained one rolls 1d10 + its Primary Stat, and nothing else.",
    "introProgression": "Log a session when it truly ends. It pays {perHour} IP an hour of play (your table can change the rate below), 1 Milestone Point, and refreshes your LUCK.",
    "introAdmin": "Change any number directly, past creation's caps and pools. It's for fixing mistakes: every change is logged in the Activity Log on Progression and can be undone.",
    "adminAdjustMaximum": "Adjust a maximum"
  },
  "ip": {
    /* 5 IP an hour of play, rounded up (CRB 0450): Progression's Log a session and GM mode's close-out (Decisions 206, 228). */
    "perHour": 5,
    "advantageCost": { "timesPoints": 10 },
    "disadvantageBuyOff": { "timesPoints": 10 },
    "restore": { "sanPerPoint": 5, "sanCeilingPerPoint": 5, "healthLevel": 25 },
    "statIncreaseCost": {
      "perPoint": 10,
      "example": "REF 6 to 7 costs 60 IP; 9 to 10 costs 90 IP."
    },
    "skillIncreaseCost": {
      "perRank": 5,
      "focusedPerRank": 3,
      "newSkill": 25
    },
    "powerIncreaseCost": {
      "perRank": 20,
      "newPower": 40
    },
    "rankCap": 10,
    /* 0450, Optional Rule: Training (Decision 230). A REF, INT or TECH Skill the character already has is
       trained a rank for Çredits: creditsPerIP times that rank's IP cost, never past maxRank. The rank
       arrives at the next Milestone. teacherStats name the Stats whose Skills need a teacher. */
    "training": {
      "creditsPerIP": 10,
      "maxRank": 9,
      "stats": ["REF", "INT", "TECH"],
      "teacherStats": ["REF"],
      "teacherText": "Needs a teacher, a person or VI who knows the work.",
      "selfText": "Books, courses and manuals will do."
    },
    "statCapNote": "Stats are generally capped at 10 for Humans but may be increased via magical or mechanical enhancements, items, etc.",
    "cannotRaiseDirectly": [
      "WILL",
      "TOL"
    ],
    "ipeNote": "Track IP Enhancement (IPE) per stat/skill/advantage/power on the character sheet."
  },
  /* GEAR -- weapons, ammunition and armor, merged from the CRB v4 equipment
     chapter (`private/crb/0460_Gear.md`, first mirrored as `Gear.md` 2026-09-04, re-confirmed
     2026-09-12). Batch "Weapons, Ammo & Armor" (2026-09). Same designer-
     fillable philosophy as skills/advantages: a new weapon or armor entry
     needs zero app changes.

     Tags and Features are stored as the exact strings the book prints
     (including any "(Xm)" parameter, e.g. "Area (5m)") rather than forced
     into a fixed id set -- several tags are parametric per-weapon and
     collapsing them into a shared catalog id is an engine-batch decision,
     not a data-transcription one. `weaponTagGlossary`/`weaponFeatureGlossary`
     give the base-name definition for display; look up by stripping any
     "(...)" suffix. A few tags appear on weapon tables (Suppression, Blast,
     Anti-Materiel, and "Reach" as a tag distinct from the Reach column) with
     no definition in the source chapter. Anti-Materiel and Reach are defined by
     Deighton's rulings of 2026-10-10 (Q9, Q10), ahead of the book, so each carries a
     `rulingSource` (Decision 288, never shown; tests/rules.test.mjs checks it against
     plans/crb-catch-up.md). A tag that still has no rule
     is carried with `flagged: true` rather than inventing one. */
  "weaponTagGlossary": [
    { "id": "AP", "description": "Armor Piercing. The weapon or round bypasses the target's RES entirely. PROT still rolls -- AP does not make armor irrelevant; it makes the flat damage reduction irrelevant." },
    { "id": "Area", "description": "The weapon affects all targets within the listed radius of the point of impact rather than a single target. One attack roll affects everyone in range. Does not benefit from ACC bonuses." },
    { "id": "Bleeding", "description": "The weapon causes the Bleeding condition on a successful hit." },
    { "id": "Burning", "description": "The weapon sets the target on fire: ongoing damage each round until extinguished or the source is removed. Stacks with Energy damage when both are present." },
    { "id": "Conceal", "description": "Can be concealed on the person without detection by visual inspection or standard security checks. Specialized scanning or a successful Perception check against a defined threshold may reveal it." },
    { "id": "Concussive", "description": "Causes the Disoriented condition across its area of effect. Deals no damage. Affects all targets in range including allies." },
    { "id": "Disarming", "description": "Can perform a Disarm maneuver instead of dealing damage. Declare before the attack roll; a hit knocks the target's weapon free, automatically. Choose damage or disarm, not both." },
    { "id": "Disintegration", "description": "On a killing blow, the target leaves no recoverable remains. The damage itself is not necessarily greater -- the permanence of the outcome is." },
    { "id": "EMP", "description": "Disrupts electronic systems and cybernetic implants on hit. Minimal against standard targets; against heavily augmented targets or electronics, the EM pulse effect triggers separately from the damage." },
    { "id": "Incendiary", "description": "Sets the impact area on fire, causing Burning to all targets in the affected zone until extinguished." },
    { "id": "Knockdown", "description": "Can knock a target prone instead of dealing damage. Declare before the attack roll; a hit knocks the target down, automatically. Choose damage or knockdown, not both." },
    { "id": "Mounted", "description": "Requires a bipod, hardpoint, or vehicle mount for effective use. Firing without one: BOD Essence Check, success fires at −4 ACC, failure means the weapon is uncontrollable." },
    { "id": "No Recoil", "description": "Produces no recoil on discharge. The ACC bonus applies to both Single and Burst fire, not just Single." },
    { "id": "Non-lethal", "description": "Designed for incapacitation rather than harm. Descriptor only -- the weapon's damage value (or lack of one) determines the mechanical effect." },
    { "id": "Payload", "description": "The weapon's effect is determined by the equipped arrowhead or bolt type rather than the platform itself." },
    { "id": "Siege", "description": "Deals Massive damage, to vehicles and structures and to people alike." },
    { "id": "Silent", "description": "Produces no ballistic or acoustic signature detectable by standard means. Firing from hidden does not automatically reveal the attacker; the ambush bonus applies every round they remain undetected." },
    { "id": "Smoke", "description": "Creates an obscurement cloud blocking line of sight within its area for a GM-determined number of rounds." },
    { "id": "Spread", "description": "Discharges across a cone, affecting multiple targets with one roll. Treated as an Area attack; no ACC bonus." },
    { "id": "Stunning", "description": "Causes the Stunned/Shocked condition on a successful hit." },
    { "id": "UV Burst (Undead)", "description": "Emits a burst of ultraviolet radiation dealing Withering damage specifically to undead and vampiric targets. Non-supernatural targets in range are unaffected by the UV component." },
    { "id": "Unstable", "description": "Does not behave predictably. Roll 1d4 to determine the actual effect when used." },
    { "id": "Volatile", "description": "Experimental or hybrid systems carry a risk of malfunction. On a botched attack roll, roll on the Volatile Misfire table (1: no effect; 2-3: jam, one Action to clear; 4: misfire, 5 damage ignoring armor, then jams)." },
    { "id": "Wither Cloud (Lycanthropes)", "description": "Creates a zone of particulate matter converting all damage dealt to lycanthropes and their kindred within the area into Withering damage for the duration. Non-supernatural targets are unaffected by the cloud itself." },
    { "id": "Withering", "description": "Damage of this type cannot be regenerated supernaturally -- it must heal at the natural rate regardless of the target's normal recovery. The damage amount is not necessarily greater; the permanence is." },
    { "id": "Suppression", "description": "Sustained fire across an area rather than at a target. Declare the zone: until the start of the firer's next turn, that ground is Difficult Terrain. No attack roll and no damage; the rounds are aimed at the space, not at anyone in it. Whether a target gets hit is a matter of cover and line of sight, as ever. What it costs them is the ability to get anywhere useful." },
    { "id": "Blast", "description": "The weapon detonates at a point and catches everything within the radius: allies, enemies, bystanders and objects alike. The attack is made against the place, at Difficulty 10. Everyone caught Scrambles on a MOB Essence Check at TN 8, TH 2, and the Threshold rises by one for every five meters of radius beyond the first five. Damage is the same for all of them; the Scramble decides what it costs. A lobbed blast needs no line of sight and reaches a target in Full Cover. A cone starts at the wielder and reaches only what the wielder can see." },
    { "id": "Anti-Materiel", "description": "Vehicle armor doesn't stop it, so it deals full damage to vehicles. Against a person it's the weapon's AP and damage that count, nothing extra.", "rulingSource": "2026-10-10 rulings, F30: Deighton ruled it ahead of the book (Decision 288)" },
    { "id": "Reach", "description": "The weapon reaches as far as its Reach column says. The tag marks a reach that's unusual for its kind; it adds nothing to the number.", "rulingSource": "2026-10-10 rulings, F31: Deighton ruled it ahead of the book (Decision 288)" }
  ],
  "weaponFeatureGlossary": [
    { "id": "Bipod Mount", "description": "Integrated bipod for stable firing from prone or braced. Satisfies the Mounted tag's requirement without a separate mount." },
    { "id": "Conceal", "description": "Factory-engineered for concealment -- slim profile, reduced signature -- distinct from a weapon that merely happens to be small." },
    { "id": "Scope", "description": "Factory-fitted precision optic providing a targeting bonus at long range; the specific bonus is defined by the scope type installed." },
    { "id": "SMART Link", "description": "Integrates with the SMART Link neural interface. Operators with the implant gain the full targeting benefit; operators without gain nothing." },
    { "id": "Suppressor", "description": "Factory-fitted suppressor granting the Silent tag. Purpose-built for the specific weapon and generally more effective than the aftermarket Silencer mod." },
    { "id": "Vehicle Mount", "description": "Requires a vehicle hardpoint or dedicated mount system; satisfies the Mounted tag only when properly installed on a compatible vehicle." }
  ],
  /* Mods (W16, Decision 120). A weapon's catalog `mods` is its slot count,
     fixed at purchase (Gear). The machine fields are what the engine reads;
     `description` is what a player reads, and says the same thing:
       grantsTags   tags the weapon gains once it's installed
       aimedAcc     ACC on aimed shots, shown apart from Single's ACC
       aimedAt      when that aimed ACC applies (Scope: Long or Extreme only)
       notWith      mods whose aimed ACC this one doesn't stack with
       damageBonus  added to every hit (Angel Mod, which needs Angel Rounds)
       firesOnly    the only ammunition a weapon with it loads (W40)
       onlyFor      the weapon categories (and single weapons) it fits
       notFor       the categories it can't go on
     The CRB prices none of them, so installing one is free here and the
     player logs what the gunsmith charged under Credits. */
  "weaponModGlossary": [
    { "id": "Silencer", "slots": 1, "grantsTags": ["Silent"], "notFor": { "categories": ["shotguns", "heavyWeapons"] }, "description": "Grants the Silent tag. Subsonic fire only -- not for shotguns or heavy weapons, and requires subsonic ammunition. Anyone within 6m may make a Combat Sense check to locate the source." },
    { "id": "Laser Sight", "slots": 1, "aimedAcc": 1, "description": "+1 ACC on aimed shots, stacking with other accuracy bonuses. Green lasers can cause Disoriented on direct unprotected eye contact." },
    { "id": "Holo Sight", "slots": 1, "aimedAcc": 1, "description": "+1 ACC on aimed shots, stacking with other accuracy bonuses. Does not stack with SMART Targeting. Displays magazine count in the sight picture." },
    { "id": "Scope", "slots": 1, "aimedAcc": 2, "aimedAt": "at Long or Extreme range", "notWith": ["Laser Sight", "Holo Sight"], "onlyFor": { "categories": ["urbanRifles", "sniperRifles"], "weapons": ["ads-tc1-strix"] }, "refusalText": { "shotguns": "Shotguns don't take scopes." }, "description": "+2 ACC on aimed shots at Long or Extreme range only; no benefit closer. Does not stack with Holo Sight or Laser Sight. Compatible with rifles and the ADS TC-1 Strix only." },
    { "id": "Flashlight", "slots": 1, "description": "Eliminates darkness penalties for shooting and movement. The active light reveals position -- no hiding in darkness while it's on." },
    { "id": "Biometrics", "slots": 2, "description": "Registers the weapon to a single authorized user via biometric data at installation. Anyone else attempting to fire it cannot." },
    { "id": "Angel Mod", "slots": 2, "damageBonus": 4, "grantsTags": ["AP", "Burning", "Agonized"], "firesOnly": ["angel-rounds"], "onlyFor": { "categories": ["handguns", "smgs", "urbanRifles", "sniperRifles"] }, "refusalText": { "shotguns": "Angel Rounds need a box magazine with a power cell." }, "description": "Plasma-coated projectile system requiring a powered magazine and Angel Rounds. Grants +4 DMG, AP, Burning, and Agonized on every hit. On a botched attack roll, roll 1d100: 50 or below jams, 51+ destroys the weapon. Ammunition/cleaning/magazine costs 5x standard. Requires specialist installation." }
  ],

  /* Rate of fire and the magazine (W16, Decision 120). 0530: "Ammunition is
     spent by mode" -- Single 1 round, Burst 3, Full Auto 10. A weapon's
     `capacity` ("15+1", "100 (belt)", "10 bursts") is read for its leading
     number plus any chambered "+N"; one the engine can't read isn't tracked.
     `rangeBands` are 0530's Range bands, in order: what a written-in weapon's
     Range picks from (Decision 247). A catalog weapon keeps the catalog's own word. */
  "weaponRules": {
    "rofModes": [
      { "id": "S", "name": "Single", "rounds": 1 },
      { "id": "B", "name": "Burst", "rounds": 3 },
      { "id": "F", "name": "Full Auto", "rounds": 10 }
    ],
    "rangeBands": ["Close", "Short", "Medium", "Long", "Extreme"],
    "reloadNote": "Reloading is a Fast Action: a fresh magazine, a grenade off the belt, an arrow from the quiver.",
    "swap": { "text": "A Reload can swap one kind of rounds for another, once a turn. The magazine you take out goes back in your gear with what's left in it." },
    "modNote": "Mod slots are fixed at purchase. Removing a mod frees its slot, but may damage the mod.",
    /* Decision 290: a weapon line is natural when it names one of `kinds` (a data row's `kind`). Every character has `fists`. `perRound` plus
       each `addedBy` Advantage's `perRank` times its rank is the count of natural attacks a round, for the whole group. `skills`: a natural
       line rolls the highest of these (its own wins a tie). Read by Engine.naturalAttacks. Every string is for the voice pass. */
    "naturalAttacks": {
      "kinds": [ { "id": "fist", "name": "Fist" }, { "id": "claw", "name": "Claw" }, { "id": "bite", "name": "Bite" } ],
      "perRound": 2,
      "addedBy": [ { "advantage": "melee-master", "perRank": 1 } ],
      "skills": ["melee", "martial-arts"],
      "fists": { "name": "Fists", "kind": "fist", "skill": "martial-arts", "damage": "BOD+0", "damageType": "Blunt" },
      "headingText": "Natural attacks: {n} a round",
      "addedText": "({added})",
      "eachText": "Roll each one on its own. Together they take your Standard Action.",
      "rulesText": "Two different natural weapons: both hands, or a claw and a bite. Not in a round you attack with a held weapon. Either can be a Combat Maneuver.",
      "moreText": "How it works",
      "markText": "{tag} while {from} is active",
      "markAltText": "{tag} while {from} is active, when rolled with {skill} ({n})"
    },
    /* Decision 292: how a held power's `attackMod` grant reads on a weapon line. Read by Engine.attackMods. `{effects}` is the
       damage, the book's own words and the rounds, joined; `{from}` the power. `excludeCategories`: weapon categories a `class: "melee"` power leaves out (Ken, 2026-11-15: a thrown grenade). Every string is for the voice pass. */
    "attackMods": {
      "damageText": "+{n} damage",
      "roundText": "{n} round",
      "roundsText": "{n} rounds",
      "markText": "{effects} {whenText}",
      "runningText": "{from}: {effects}",
      "excludeCategories": ["grenades"]
    }
  },


  /* The catalog's own section headings, in the book's order -- what the
     Loadout picker groups by (Decision 100). A weapon's `category` is one of
     these ids; a new category is a row here, not an app change. `skill` is the
     Skill a weapon of this type attacks with: the one every catalog weapon in
     it already names, and what a written-in weapon of this type uses (Decision 247). */
  "weaponCategories": [
    { "id": "melee", "skill": "melee", "name": "Melee" },
    { "id": "martialArts", "skill": "martial-arts", "name": "Martial Arts" },
    { "id": "handguns", "skill": "handguns", "name": "Handguns", "searchWords": ["pistol", "sidearm", "gun"] },
    { "id": "smgs", "skill": "smgs", "name": "Submachine Guns", "searchWords": ["smg", "gun"] },
    { "id": "grenades", "skill": "melee", "name": "Grenades", "searchWords": ["bomb", "explosive"], "counted": true, "note": "Every grenade escalates on the throw. Each 10 on the Melee check explodes and moves it one step up its column: 1x for the first, 2x+ for the second and any past it. One throw, one result, for everyone who didn't get clear. Damage and duration stack as it climbs; Conditions replace rather than pile up. BOD doesn't add to a grenade's damage. A grenade's blast is Massive damage." },
    { "id": "urbanRifles", "skill": "rifles", "name": "Urban Combat Rifles", "searchWords": ["gun"] },
    { "id": "shotguns", "skill": "rifles", "name": "Shotguns", "searchWords": ["gun"] },
    { "id": "sniperRifles", "skill": "rifles", "name": "Sniper Rifles", "searchWords": ["gun"] },
    { "id": "heavyWeapons", "skill": "heavy-weapons", "name": "Heavy Weapons", "searchWords": ["gun"] },
    { "id": "beamSidearms", "skill": "beam-weapons", "name": "Beam Sidearms", "searchWords": ["pistol", "laser", "gun"] },
    { "id": "beamLongarms", "skill": "beam-weapons", "name": "Beam Longarms", "searchWords": ["rifle", "laser", "gun"] },
    { "id": "beamSpecialist", "skill": "beam-weapons", "name": "Beam Specialist", "searchWords": ["laser", "gun"] },
    { "id": "beamHeavy", "skill": "beam-weapons", "name": "Beam Heavy", "searchWords": ["laser", "gun"] },
    { "id": "archery", "skill": "archery", "name": "Archery", "searchWords": ["bow"] }
  ],

  "weapons": [
    { "id": "combat-knife", "name": "Combat Knife", "category": "melee", "skill": "melee", "damage": "BOD+3", "style": "Blade", "reach": "1m", "damageType": "Normal", "availability": "Common", "cost": 100, "tags": ["Conceal"], "flavorLine": "No frills, no tech, no modifications -- just a sharp edge." },
    { "id": "shock-knucks", "name": "Shock Knucks", "category": "melee", "skill": "melee", "damage": "BOD+4", "style": "Blunt", "reach": "1m", "damageType": "Electric", "availability": "Common", "cost": 350, "tags": ["Stunning"], "flavorLine": "A taser you can punch someone with." },
    { "id": "autobaton", "name": "Autobaton", "category": "melee", "skill": "melee", "damage": "BOD+6", "style": "Blunt", "reach": "2m", "parry": "+1", "damageType": "Normal", "availability": "Uncommon", "cost": 800, "tags": ["Conceal"], "flavorLine": "An extendable security baton that deploys in under a second." },
    { "id": "razorwhip", "name": "Razorwhip", "category": "melee", "skill": "melee", "damage": "BOD+6", "style": "Blade", "reach": "2m", "damageType": "Normal", "availability": "Rare", "cost": 1600, "tags": ["AP", "Reach"], "flavorLine": "A length of monomolecular-edged cable on a reinforced grip." },
    { "id": "crusher", "name": "Crusher", "category": "melee", "skill": "melee", "damage": "BOD+8", "style": "Blunt", "reach": "1m", "parry": "+1", "damageType": "Electric", "availability": "Rare", "cost": 2800, "tags": ["Stunning"], "flavorLine": "An industrial vibration driver with an integrated electric discharge. Hits like a hydraulic press." },
    { "id": "orion-mw1-filament", "name": "Orion MW-1 \"Filament\"", "category": "melee", "skill": "melee", "damage": "BOD+10", "style": "Blade", "reach": "2m", "damageType": "Energy", "availability": "Exotic", "cost": 12000, "tags": ["AP", "Reach"], "flavorLine": "A single monowire filament on a powered reel, nearly invisible in motion." },

    { "id": "carbon-fiber-bo-staff", "name": "Carbon Fiber Bo Staff", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+4", "style": "Blunt", "reach": "2m", "parry": "+1", "damageType": "Normal", "availability": "Common", "cost": 250, "tags": ["Knockdown", "Reach"], "features": ["2H"], "flavorLine": "Lightweight, durable, and unassuming until it isn't." },
    { "id": "kusarigama", "name": "Kusarigama", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+5", "style": "Blade/Blunt", "reach": "2m", "parry": "+1", "damageType": "Normal", "availability": "Uncommon", "cost": 900, "tags": ["Disarming", "Reach"], "features": ["2H"], "flavorLine": "A weighted chain attached to a short-bladed weapon; centuries-old design that still works." },
    { "id": "tekko-kagi", "name": "Tekko-Kagi", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+6", "style": "Blade", "reach": "1m", "parry": "+1", "damageType": "Normal", "availability": "Uncommon", "cost": 1800, "tags": ["AP", "Conceal"], "features": ["Paired"], "flavorLine": "A strapped hand fitting extending into raking blades along the dorsal hand." },
    { "id": "vibro-sai", "name": "Vibro Sai", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+6", "style": "Blade", "reach": "1m", "parry": "+2", "damageType": "Electric", "availability": "Rare", "cost": 3200, "tags": ["AP"], "features": ["Paired"], "flavorLine": "A three-pronged weapon with a micro-vibration generator built to trap, deflect, and penetrate." },
    { "id": "shock-eskrima-sticks", "name": "Shock Eskrima Sticks", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+6", "style": "Blunt", "reach": "1m", "parry": "+1", "damageType": "Electric", "availability": "Rare", "cost": 3000, "tags": ["Stunning"], "features": ["Paired"], "flavorLine": "Paired hardwood-composite sticks with integrated charge cells along the striking surface." },
    { "id": "bdf-koen", "name": "BDF Kōen", "category": "martialArts", "skill": "martial-arts", "damage": "BOD+8", "style": "Blade", "reach": "1m", "parry": "+2", "damageType": "Energy", "availability": "Exotic", "cost": 16000, "tags": ["AP", "Burning"], "flavorLine": "Kōen: crimson flame. A traditionally-proportioned blade with a plasma-sheathed edge." },

    { "id": "cheapshot", "name": "\"Cheapshot\"", "category": "handguns", "skill": "handguns", "damage": 5, "damageType": "Ballistic", "acc": 0, "range": "Low", "rof": "S", "capacity": "6+1", "mods": 0, "availability": "Common", "cost": 150, "tags": [], "flavorLine": "Not a gun so much as a category." },
    { "id": "ads-lp9-viper", "name": "ADS LP-9 \"Viper\"", "category": "handguns", "skill": "handguns", "damage": 6, "damageType": "Ballistic", "acc": 2, "range": "Low", "rof": "S/B", "capacity": "15+1", "mods": 2, "availability": "Common", "cost": 1200, "tags": [], "features": ["Conceal"], "flavorLine": "Sleek, lightweight, and sized for a jacket pocket without printing." },
    { "id": "vs4-ironside", "name": "VS-4 \"Ironside\"", "category": "handguns", "skill": "handguns", "damage": 7, "damageType": "Ballistic", "acc": 1, "range": "Low", "rof": "S/B", "capacity": "12+1", "mods": 2, "availability": "Common", "cost": 1800, "tags": [], "flavorLine": "Vanguard doesn't make elegant weapons; they make weapons that work." },
    { "id": "ap7-sentry", "name": "AP-7 \"Sentry\"", "category": "handguns", "skill": "handguns", "damage": 6, "damageType": "Ballistic", "acc": 3, "range": "Low", "rof": "S/B", "capacity": "17+1", "mods": 3, "availability": "Uncommon", "cost": 3500, "tags": [], "features": ["SMART Link"], "flavorLine": "AI-assisted targeting compensates for movement, tremor, and interference." },
    { "id": "hk5-breach", "name": "HK-5 \"Breach\"", "category": "handguns", "skill": "handguns", "damage": 8, "damageType": "Ballistic", "acc": 0, "range": "Low", "rof": "S/B", "capacity": "10+1", "mods": 2, "availability": "Uncommon", "cost": 2400, "tags": [], "flavorLine": "It is not pretty. It hits harder than anything else at this price." },
    { "id": "bdf-oni", "name": "BDF Oni", "category": "handguns", "skill": "handguns", "damage": 9, "damageType": "Ballistic", "acc": 1, "range": "Low", "rof": "S/B", "capacity": "10+1", "mods": 2, "availability": "Rare", "cost": 7500, "tags": ["AP"], "flavorLine": "Engraved at the slide, balanced to its owner's grip, chambered for armor-penetrating rounds as standard." },

    { "id": "chatter", "name": "\"Chatter\"", "category": "smgs", "skill": "smgs", "damage": 5, "damageType": "Ballistic", "acc": 0, "range": "Medium", "rof": "S/B/F", "capacity": "25+1", "mods": 0, "availability": "Common", "cost": 300, "tags": [], "flavorLine": "Spray it in the right direction and hope the other person has somewhere to be." },
    { "id": "ads-cs4-whisper", "name": "ADS CS-4 \"Whisper\"", "category": "smgs", "skill": "smgs", "damage": 5, "damageType": "Ballistic", "acc": 2, "range": "Medium", "rof": "S/B", "capacity": "30+1", "mods": 2, "availability": "Uncommon", "cost": 2200, "tags": [], "features": ["Suppressor"], "flavorLine": "Built for covert operations and VIP protection where noise is its own problem." },
    { "id": "ts7-bulldog", "name": "TS-7 \"Bulldog\"", "category": "smgs", "skill": "smgs", "damage": 6, "damageType": "Ballistic", "acc": 1, "range": "Medium", "rof": "S/B/F", "capacity": "30+1", "mods": 1, "availability": "Common", "cost": 1600, "tags": [], "flavorLine": "Front-line hardware for people who use it every day." },
    { "id": "hs3-phantom", "name": "HS-3 \"Phantom\"", "category": "smgs", "skill": "smgs", "damage": 7, "damageType": "Ballistic", "acc": 1, "range": "Medium", "rof": "S/B/F", "capacity": "25+1", "mods": 1, "availability": "Uncommon", "cost": 3200, "tags": ["Volatile"], "flavorLine": "\"An experimental fusion of ballistic and directed-energy discharge.\"" },
    { "id": "vs12-rampart", "name": "VS-12 \"Rampart\"", "category": "smgs", "skill": "smgs", "damage": 7, "damageType": "Ballistic", "acc": 0, "range": "Medium", "rof": "S/B/F", "capacity": "40+1", "mods": 1, "availability": "Uncommon", "cost": 2400, "tags": [], "flavorLine": "A squad support tool. The drum magazine keeps it running through sustained fire." },
    { "id": "ads-sr1-specter", "name": "ADS SR-1 \"Specter\"", "category": "smgs", "skill": "smgs", "damage": 6, "damageType": "Ballistic", "acc": 2, "range": "Medium", "rof": "S/B/F", "capacity": "30+1", "mods": 2, "availability": "Rare", "cost": 6000, "tags": [], "features": ["Suppressor"], "flavorLine": "Suppressed, accurate, and fully controllable on full-auto." },

    { "id": "fg1-thunderclap", "name": "FG-1 \"Thunderclap\"", "category": "grenades", "skill": "melee", "damage": 10, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "radius": "5m", "escalation": { "1x": "Injured", "2x+": "Maimed" }, "defense": "TN 8 TH 2", "availability": "Uncommon", "cost": 400, "tags": ["Siege"], "notes": "Frag", "flavorLine": "Hammerlock's standard fragmentation grenade -- the benchmark other frags are measured against." },
    { "id": "sg2-shockwave", "name": "SG-2 \"Shockwave\"", "category": "grenades", "skill": "melee", "radius": "10m", "escalation": { "1x": "Stunned", "2x+": "Unconscious" }, "defense": "TN 8 TH 3", "availability": "Common", "cost": 200, "notes": "Disoriented, Non-lethal", "flavorLine": "Non-lethal concussive grenade for incapacitation and crowd control." },
    { "id": "eg3-blackout", "name": "EG-3 \"Blackout\"", "category": "grenades", "skill": "melee", "damage": "EM pulse", "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "radius": "5m", "escalation": { "1x": "DeSync", "2x+": "Cyberware offline until repaired" }, "defense": "TN 8 TH 2", "availability": "Uncommon", "cost": 600, "notes": "EMP", "flavorLine": "Precision-engineered to disable electronics and cybernetics without indiscriminate structural damage." },
    { "id": "vs3-curtain", "name": "VS-3 \"Curtain\"", "category": "grenades", "skill": "melee", "radius": "10m", "escalation": { "1x": "+1 round", "2x+": "+2 rounds" }, "defense": "TN 8 TH 3", "availability": "Common", "cost": 150, "notes": "Smoke, Blinded, 3 rounds", "flavorLine": "A ten-meter obscurement cloud that lasts long enough to matter." },
    { "id": "ig7-cinder", "name": "IG-7 \"Cinder\"", "category": "grenades", "skill": "melee", "damage": "6/round", "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "radius": "5m", "escalation": { "1x": "+1 round", "2x+": "+2 rounds" }, "defense": "TN 8 TH 2", "availability": "Rare", "cost": 800, "notes": "Incendiary, Burning", "flavorLine": "Creates a sustained burn zone for area denial. Hammerlock recommends against indoor use." },
    { "id": "junk-bomb", "name": "\"Junk Bomb\"", "category": "grenades", "skill": "melee", "damage": "Varies", "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "radius": "Varies", "escalation": { "1x": "+1d4 dmg", "2x+": "Injured" }, "defense": "TN 8 TH 2", "availability": "Common", "cost": 75, "tags": ["Siege"], "notes": "Unstable -- roll 1d4 (1 Frag DMG8/5m, 2 Stun 10m non-lethal, 3 Smoke 10m, 4 Dud)", "flavorLine": "Somebody's best guess at a grenade, assembled from optimism and scavenged casings." },
    { "id": "star-dust-grenade", "name": "Star Dust Grenade", "category": "grenades", "skill": "melee", "damage": "1/round", "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "radius": "5m cloud", "escalation": { "1x": "+1 min", "2x+": "+2 min" }, "defense": "TN 8 TH 2", "availability": "By Practice", "cost": 600, "tags": ["Withering"], "notes": "Anti-Regen -- disperses a silver-laced cloud making regeneration impossible for 1d4+1 minutes", "flavorLine": "Developed by those who hunt lycanthropes and their kindred." },
    { "id": "sunburst-grenade", "name": "Sunburst Grenade", "category": "grenades", "skill": "melee", "radius": "10m", "escalation": { "1x": "Blinded", "2x+": "Stunned" }, "defense": "TN 8 TH 3", "availability": "By Practice", "cost": 500, "tags": ["Withering", "Stunning"], "notes": "Disoriented, Withering (UV) -- a modified flashbang; the concussive effect hits everyone in range regardless of supernatural status", "flavorLine": "A concentrated burst of UV radiation alongside a standard concussive discharge." },

    { "id": "vr8-sentinel", "name": "VR-8 \"Sentinel\"", "category": "urbanRifles", "skill": "rifles", "damage": 7, "acc": 1, "range": "Long", "rof": "S/B/F", "capacity": "30+1", "mods": 1, "damageType": "Ballistic", "availability": "Common", "cost": 2800, "tags": [], "flavorLine": "What front-line professionals carry when they expect a long field assignment." },
    { "id": "ar9x-guardian", "name": "AR-9X \"Guardian\"", "category": "urbanRifles", "skill": "rifles", "damage": 7, "acc": 2, "range": "Long", "rof": "S/B/F", "capacity": "30+1", "mods": 1, "damageType": "Ballistic", "availability": "Uncommon", "cost": 4500, "tags": [], "features": ["SMART Link"], "flavorLine": "AI targeting compensation for marksman precision without giving up full-auto." },

    { "id": "the-preacher", "name": "\"The Preacher\"", "category": "shotguns", "skill": "rifles", "damage": 8, "acc": 0, "range": "Low", "rof": "S", "capacity": "2", "mods": 0, "damageType": "Ballistic", "availability": "Common", "cost": 400, "tags": ["Spread"], "features": ["Conceal"], "flavorLine": "A sawed-off shotgun. No ACC bonus, because at that distance ACC is a formality." },
    { "id": "sg88-siege-breaker", "name": "SG-88 \"Siege Breaker\"", "category": "shotguns", "skill": "rifles", "damage": 9, "acc": 1, "range": "Medium", "rof": "S/B", "capacity": "8+1", "mods": 2, "damageType": "Ballistic", "availability": "Uncommon", "cost": 3200, "tags": ["Spread"], "flavorLine": "Semi-automatic with burst capability. Will breach most doors and whoever's behind them." },

    { "id": "bdf-tora", "name": "BDF Tora", "category": "sniperRifles", "skill": "rifles", "damage": 9, "acc": 5, "range": "Long", "rof": "S", "capacity": "10+1", "mods": 1, "damageType": "Ballistic", "availability": "Rare", "cost": 11000, "tags": [], "features": ["Scope"], "flavorLine": "A marksman rifle built around a tradition of marksmanship. Single shot only, by design." },
    { "id": "bdf-ryu", "name": "BDF Ryū", "category": "sniperRifles", "skill": "rifles", "damage": 10, "acc": 3, "range": "Extreme", "rof": "S", "capacity": "5+1", "mods": 0, "damageType": "Ballistic", "availability": "Exotic", "cost": 20000, "tags": [], "features": ["Scope"], "flavorLine": "Exists at a distance most weapons can't reach and most operators can't fully use." },
    { "id": "vr50-verdict", "name": "VR-50 \"Verdict\"", "category": "sniperRifles", "skill": "rifles", "damage": 12, "acc": 2, "range": "Extreme", "rof": "S", "capacity": "3+1", "mods": 1, "damageType": "Ballistic", "availability": "Rare", "cost": 14000, "tags": ["Anti-Materiel"], "features": ["Bipod Mount", "Scope"], "flavorLine": "Not a sniper rifle -- an anti-materiel rifle. Built to destroy things, not just people." },

    { "id": "vlw6-titan", "name": "VLW-6 \"Titan\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": 7, "acc": 0, "range": "Long", "rof": "S/B/F", "capacity": "100 (belt)", "mods": 1, "damageType": "Ballistic", "availability": "Uncommon", "cost": 3500, "tags": ["Suppression"], "features": ["Bipod Mount"], "notes": "Two-Handed", "flavorLine": "Belt-fed, bipod-equipped, built for sustained suppressive fire." },
    { "id": "vhw12-ironwall", "name": "VHW-12 \"Ironwall\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": 9, "acc": 0, "range": "Long", "rof": "S/B/F", "capacity": "200 (belt)", "mods": 1, "damageType": "Ballistic", "availability": "Rare", "cost": 9500, "tags": ["Suppression"], "features": ["Vehicle Mount"], "notes": "Two-Handed; requires a proper mount, not just a bipod", "flavorLine": "Larger caliber, higher damage, a 200-round belt that turns a position into a problem." },
    { "id": "hgl4-anvil", "name": "HGL-4 \"Anvil\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": 9, "acc": 1, "range": "Medium", "rof": "S", "capacity": "6", "mods": 1, "damageType": "Ballistic", "availability": "Rare", "cost": 7000, "tags": ["Area (5m)", "Blast", "Siege"], "notes": "Two-Handed; six-round revolving grenade launcher, ammunition sold in four varieties", "flavorLine": "Area denial and indirect fire -- aim at the vicinity, let the blast radius handle the rest." },
    { "id": "hrl1-thunderhead", "name": "HRL-1 \"Thunderhead\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": 15, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "acc": 0, "range": "Long", "rof": "S", "capacity": "1", "mods": 0, "availability": "Exotic", "cost": 15000, "tags": ["Blast (10m)", "Siege"], "notes": "Two-Handed; one round, then a full action to reload", "flavorLine": "Single shot, shoulder-fired, built for targets that believe cover will protect them." },
    { "id": "hft3-hellmouth", "name": "HFT-3 \"Hellmouth\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": "6/round", "acc": 0, "range": "Low", "rof": "Continuous", "capacity": "10 bursts", "mods": 0, "damageType": "Burning", "availability": "Rare", "cost": 6000, "tags": ["Burning", "Area (cone)"], "notes": "Two-Handed; ongoing damage every round until the target is no longer burning", "flavorLine": "Ten bursts of sustained burning discharge in a forward cone." },
    { "id": "hxc1-absolute", "name": "HXC-1 \"Absolute\"", "category": "heavyWeapons", "skill": "heavy-weapons", "damage": 20, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "acc": 0, "range": "Medium", "rof": "S", "capacity": "1", "mods": 0, "availability": "By Contract", "cost": "By Contract", "tags": ["Blast (15m)", "Siege"], "features": ["Vehicle Mount"], "notes": "Two-Handed; a man-portable siege weapon", "flavorLine": "There is no diplomatic way to describe what the Absolute does." },

    { "id": "ads-le4-falcon", "name": "ADS LE-4 \"Falcon\"", "category": "beamSidearms", "skill": "beam-weapons", "damage": 5, "acc": 2, "range": "Medium", "rof": "S/B", "capacity": "20", "mods": 2, "damageType": "Energy", "availability": "Uncommon", "cost": 2500, "tags": ["No Recoil"], "flavorLine": "Compact laser sidearm: no recoil, no muzzle flash, no ballistic signature." },

    { "id": "ads-ls7-whisper-e", "name": "ADS LS-7 \"Whisper-E\"", "category": "beamLongarms", "skill": "beam-weapons", "damage": 6, "acc": 1, "range": "Medium", "rof": "S/B/F", "capacity": "30", "mods": 1, "damageType": "Energy", "availability": "Uncommon", "cost": 3200, "tags": ["No Recoil"], "flavorLine": "The Falcon's platform extended into an SMG form factor." },
    { "id": "orion-pc6-inferno", "name": "Orion PC-6 \"Inferno\"", "category": "beamLongarms", "skill": "beam-weapons", "damage": 8, "acc": 0, "range": "Long", "rof": "S/B", "capacity": "15", "mods": 1, "damageType": "Energy", "availability": "Uncommon", "cost": 4500, "tags": ["Burning", "Volatile"], "flavorLine": "A plasma discharge that keeps burning after the initial hit." },
    { "id": "orion-pb2-oblivion", "name": "Orion PB-2 \"Oblivion\"", "category": "beamLongarms", "skill": "beam-weapons", "damage": 10, "acc": 2, "range": "Long", "rof": "S", "capacity": "5", "mods": 0, "damageType": "Energy", "availability": "Rare", "cost": 11000, "tags": ["Disintegration", "Volatile"], "flavorLine": "A focused particle beam that disrupts matter at a molecular level on contact." },

    { "id": "argus-er3-nullifier", "name": "Argus ER-3 \"Nullifier\"", "category": "beamSpecialist", "skill": "beam-weapons", "damage": 4, "acc": 1, "range": "Long", "rof": "S/B", "capacity": "10", "mods": 2, "damageType": "Energy", "availability": "Uncommon", "cost": 3800, "tags": ["EMP"], "features": ["SMART Link"], "flavorLine": "Against an unaugmented target, underwhelming. Against a heavily cybered operative, decisive." },

    { "id": "hammerlock-pc1-sundown", "name": "Hammerlock PC-1 \"Sundown\"", "category": "beamHeavy", "skill": "beam-weapons", "damage": 12, "acc": 0, "range": "Medium", "rof": "S", "capacity": "1", "mods": 0, "damageType": "Energy", "availability": "By Contract", "cost": "By Contract", "tags": ["Area (5m)", "Blast", "Siege"], "features": ["Vehicle Mount Required"], "flavorLine": "What it would take to make directed energy weapons worse, in the best possible way." },

    { "id": "urban-recurve-bow", "name": "Urban Recurve Bow", "category": "archery", "skill": "archery", "damage": 6, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "acc": 1, "range": "Medium", "rof": "S", "mods": 2, "availability": "Common", "cost": 400, "tags": ["Silent", "Payload"], "flavorLine": "A takedown recurve bow collapsible into a configuration that fits a gear bag." },
    { "id": "bdf-yumi", "name": "BDF Yumi", "category": "archery", "skill": "archery", "damage": 8, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "acc": 2, "range": "Long", "rof": "S", "mods": 1, "availability": "Rare", "cost": 6000, "tags": ["Silent", "Payload"], "flavorLine": "A traditional longbow reinterpreted in carbon fiber, hand-fitted to its owner's draw length." },
    { "id": "ads-tc1-strix", "name": "ADS TC-1 \"Strix\"", "category": "archery", "skill": "archery", "damage": 7, "flagged": true, "flagNote": "F48: 0460 gives no damage type for this weapon (W69, plans/loadout-and-gear.md L1). Untyped until Deighton rules.", "playerNote": "Its damage type isn't written yet. Until it is, your GM calls what a hit from it counts as.", "acc": 2, "range": "Medium", "rof": "S/B", "capacity": "6", "mods": 2, "availability": "Uncommon", "cost": 2800, "tags": ["Silent", "Payload"], "features": ["Conceal"], "flavorLine": "A magazine-fed tactical crossbow with a folding stock and repeating bolt mechanism." }
  ],

  /* ARMOR -- PROT is a die the player rolls physically (per Decision 11, the
     app never rolls dice), RES is a flat reduction, DUR is a depleting
     resource. `armorRules` documents the mechanic as reference text/formulas,
     the way `ip.statIncreaseCost.formula` documents IP math, rather than the
     engine executing any of it -- that computation lands with the engine
     batch. Head/Hand armor doesn't roll PROT or track DUR at all; it grants a
     named `feature` instead (see `armorFeatureGlossary`). */
  "armorRules": {
    "protNote": "Roll the armor's PROT die and subtract the result from incoming damage before it reaches you. PROT applies to all damage types.",
    "resNote": "A flat reduction applied when the armor's type matches the incoming attack. Base armor is Kinetic -- RES applies to Blade, Blunt and Ballistic damage, not Energy, Elemental, Spirit or Aether, unless upgraded with Ablative Plating or a Warding.",
    "integrityNote": "A resource, not a fixed stat. After any encounter where hits were taken, roll a die by encounter difficulty and subtract from the armor's DUR pool.",
    "integrityLossByDifficulty": { "easy": "1d4", "medium": "1d6", "hard": "1d8", "legendary": "1d10" },
    "compromisedNote": "At 0 DUR the armor is Compromised: PROT still rolls, but RES no longer applies until repaired.",
    "repairNote": "A Field Repair Kit restores 1d6 DUR with roughly an hour of work. Armor with the Rapid Repair feature restores DUR as an Action instead.",
    /* Read by Engine.armorState()/resolveHit() (combat plan Session 3,
       Decision 99). Base armor is Kinetic; an upgrade's `resAgainst` extends
       RES to another class (or a list of them), `integrityBonus` raises max
       DUR per install. A `retired` upgrade still works where it's installed
       and is no longer offered (the one Warding, Decision 143).
       Coverage says which body parts a piece protects -- a hit anywhere else
       bypasses it entirely (Gear, Armor Properties). A custom piece with no
       `coverage` is treated as "light": all body armor covers the torso
       (Decision 98, CQ7). */
    /* The book's ladder for Custom Fit (0412): "d4 to d6, d6 to d8, max d12". A body piece's
       PROT die moves up it one step per `protStep`, and stops at the last. */
    "protDice": ["1d4", "1d6", "1d8", "1d10", "1d12"],
    "baseResAgainst": ["kinetic"],
    "coverageLocations": {
      "light":  ["torso"],
      "medium": ["torso", "right-arm", "left-arm"],
      "full":   ["torso", "right-arm", "left-arm", "right-leg", "left-leg"]
    },
    "defaultCoverage": "light",
    "defaultHitLocation": "torso",
    "enemyText": "Enemy armor is static and doesn't roll.",
    "soakedIntegrityLoss": 1,
    "soakedNote": "A hit the armor stops completely still costs it 1 Durability.",
    "scrapNote": "Armor driven to 0 Durability by Massive damage is scrap. It can't be repaired.",
    /* Loadout & recovery (combat plan Session 4, Decision 100). Upgrades take
       one mod slot each and need the armor's quality to be at least the
       upgrade's `minQuality`, ranked by `qualityOrder`; an upgrade marked
       `repeatable` can go in more than one slot. The Field Repair Kit's die
       and the wear dice above are what the player rolls -- the app checks
       the number fits the die and never rolls it. */
    "qualityOrder": ["Low", "Mid", "High"],
    "slotNames": { "body": "Body armor", "head": "Head", "hand": "Hands" },
    "coverageNames": { "light": "Light coverage (torso)", "medium": "Medium coverage (torso, arms)", "full": "Full coverage (torso, arms, legs)" },
    "repairKitDie": "1d6",
    "repairKitNote": "A Field Repair Kit restores 1d6 Durability with about an hour of work. 5 uses to a kit.",
    "armorerNote": "An armorer or a base restores it completely. Time varies by quality.",
    "wearNote": "Anyone who took a hit rolls once for wear after the fight, whether the armor or your body took it. Your GM names the die."
  },
  /* NATURAL ARMOR (Decision 104) -- the armor a body has without wearing any.
     Sources are `grants` of type "naturalArmor" on an advantage (`perRank`),
     a Major Milestone (`amount`, once per time taken) or a specialization
     option. A grant with `while` is conditional: shown, never summed, and the
     hit panel asks whether it's on. `stat` + `plus` reads a stat's modifier
     (Iron Shirt: BOD bonus + 1); `resAgainst` extends the classes it answers
     (Resilient Spirit: Warding). Read by Engine.naturalArmor()/resolveHit(). */
  "naturalArmorRules": {
    "resAgainst": ["kinetic"],
    "ignoresAp": true,
    "spellApPierces": true,
    "text": "Toughness you don't take off at night. It stops damage after your worn armor does, wherever the hit lands. Armor-piercing magic gets past it; any other armor-piercing hit doesn't."
  },
  "armorFeatureGlossary": [
    { "id": "Concealable", "description": "Thin and lightweight enough to wear discreetly beneath a hoodie or blazer without printing. Standard visual security checks don't detect it; specialized scanning or a Perception check against a threshold may." },
    { "id": "Dampening", "description": "Engineered to reduce sensor detection -- disperses heat signature, reduces optical reflection, dampens sound. +1 to Stealth against sensor-based detection. One Dampening feature covers one detection type (Thermal/Optical/Sound), specified at manufacture." },
    { "id": "Integrated Comms", "description": "A throat-mic-and-earpiece communications system built into the armor, encrypted by default at the armor's quality tier." },
    { "id": "Magnetic Stow Point", "description": "High-strength magnetic mounting points for hands-free storage of metallic objects. Items stored this way can be drawn as a free action." },
    { "id": "Rapid Repair", "description": "Modular panels can be swapped in the field. A Field Repair Kit on armor with this feature is an Action rather than requiring extended downtime." },
    { "id": "Self-Healing", "afterEncounter": { "checkDie": "1d4", "succeedsOn": 3, "restoresDie": "1d4" }, "description": "After each encounter, roll 1d4 -- on a 3 or higher the armor regains 1d4 DUR without a repair kit or armorer, up to its maximum." },
    { "id": "Headshot Defense", "redirect": { "from": "head", "to": "torso" }, "description": "Called shots to the head are treated as hits to the torso for damage purposes; the body armor (if any) still applies normally." },
    { "id": "Gas / Sonic / Dazzle Immunity", "description": "The sealed environment of the helmet provides complete immunity to atmospheric effects, sonic disruption, and visual dazzle weapons." },
    { "id": "Augmentable Senses", "description": "The helmet's sensor suite can be configured for infrared, ultraviolet, or thermal imaging; switching modes is a free action." },
    { "id": "Elemental Immunity", "description": "Full immunity to the glove's damage type for exposures under six seconds; sustained exposure beyond six seconds reduces to 50% damage reduction. Rated for the hands only." }
  ],
  "armorUpgradeGlossary": [
    { "id": "Ablative Plating", "minQuality": "Mid", "resAgainst": "energy", "description": "Grants the armor's full RES bonus against Energy damage in addition to its standard Kinetic application." },
    { "id": "EMP Shielding", "description": "Grants +10% resistance to EM pulses. Reduces cascade failure risk for characters with significant cyberware when hit by one." },
    { "id": "HUDsync", "description": "Paired with a HUDsync-compatible helmet, displays real-time armor status, weapon systems, and linked device information in the visor." },
    { "id": "Resistance", "repeatable": true, "retired": true, "description": "An older lining with no type, so it stops nothing. Remove it and install Resistance — Thermal, Electric or Freezing instead." },
    { "id": "Resistance — Thermal", "halves": ["burning"], "description": "Specialized lining granting 50% damage reduction against heat. It halves the damage first, rounding down, then your armor rolls. Each Resistance covers one type." },
    { "id": "Resistance — Electric", "halves": ["electric"], "description": "Specialized lining granting 50% damage reduction against electric attacks. It halves the damage first, rounding down, then your armor rolls. Each Resistance covers one type." },
    { "id": "Resistance — Freezing", "halves": [], "description": "Specialized lining granting 50% damage reduction against cold. Nothing in the damage list is cold yet, so it halves nothing for now. Each Resistance covers one type.",
      "flagged": true, "flagNote": "F42 -- 0460 names Thermal, Electric and Freezing. The app maps Thermal to Burning and Electric to Electric. No damage type is cold, so Freezing answers nothing. Elemental spells are magic, so no Resistance answers them; Warding does. Stubbed as written. For Deighton.",
      "playerNote": "Freezing Resistance doesn't halve anything yet: no damage type in the game is cold. Ask your GM how cold damage should work." },
    { "id": "Tri-Weave", "minQuality": "Mid", "integrityBonus": 10, "repeatable": true, "description": "Grants +10 DUR to the armor's durability pool. Can be installed multiple times in separate slots for cumulative effect." },
    { "id": "Warding", "minQuality": "Mid", "resAgainst": ["elemental", "spirit", "aether"], "retired": true, "availability": "By Practice", "description": "Warding against every kind of magic at once: the armor's RES applies to Elemental, Spirit and Aether damage. No longer offered; three separate Wardings replace it." },
    { "id": "Warding — Elemental", "minQuality": "Mid", "resAgainst": "elemental", "availability": "Rare", "description": "The armor's RES applies to Elemental damage. A practitioner's work: 2,500Ç." },
    { "id": "Warding — Spirit", "minQuality": "Mid", "resAgainst": "spirit", "availability": "By Practice", "description": "The armor's RES applies to Spirit damage. A practitioner's work: 5,000Ç." },
    { "id": "Warding — Aether", "minQuality": "Mid", "resAgainst": "aether", "availability": "By Practice", "description": "The armor's RES applies to Aether damage. Nothing else stops Aether. A practitioner's work: 12,000Ç." },
    { "id": "Self-mending", "minQuality": "Mid", "availability": "By Practice", "description": "Ironhide, worked in for good: the armor closes its own holes after a fight. Mark the Durability it gets back with Repair. A practitioner's work: 15,000Ç." }
  ],

  /* ARMOR -- `grants` on a piece apply while it is worn and not scrapped (Decision 248): a `weaponBonus`
     (`to`: "acc" or "damage"; `amount` a whole number of 1 or more; a `class` of melee, ranged, kinetic
     or energy, or a `feature` a catalog weapon carries) or a `checkMod` on named Skills. */
  "armor": [
    { "id": "reinforced-denim-vest", "name": "Reinforced Denim Vest", "slot": "body", "coverage": "light", "prot": "1d4", "res": 4, "integrity": 10, "quality": "Low", "material": "Medium", "availability": "Common", "mods": 0, "cost": 150, "flavorLine": "Denim with ballistic padding stitched between lining and shell. Looks like a work vest because it mostly is one." },
    { "id": "heavy-denim-vest", "name": "Heavy Denim Vest", "slot": "body", "coverage": "light", "prot": "1d4", "res": 6, "integrity": 10, "quality": "Low", "material": "Heavy", "availability": "Common", "mods": 0, "cost": 175, "flavorLine": "The armor of people who can't afford to look like they're wearing armor." },
    { "id": "kevlar-vest", "name": "Kevlar Vest", "slot": "body", "coverage": "light", "prot": "1d6", "res": 2, "integrity": 20, "quality": "Mid", "material": "Light", "availability": "Common", "mods": 1, "cost": 500, "flavorLine": "Stops most handgun rounds at close range and takes the edge off everything else." },
    { "id": "urban-tactics-vest", "name": "Urban Tactics Vest", "slot": "body", "coverage": "light", "prot": "1d6", "res": 2, "integrity": 20, "quality": "Mid", "material": "Light", "availability": "Uncommon", "mods": 2, "cost": 600, "flavorLine": "A modular soft armor vest with a MOLLE-compatible exterior and two upgrade slots." },
    { "id": "kevlar-reinforced-leather-vest", "name": "Kevlar Reinforced Leather Vest", "slot": "body", "coverage": "light", "prot": "1d6", "res": 4, "integrity": 20, "quality": "Mid", "material": "Medium", "availability": "Common", "mods": 1, "cost": 600, "flavorLine": "Leather over a kevlar substrate: the impact resistance of the synthetic, the cut resistance of the leather." },
    { "id": "hd-cf200-tactical-vest", "name": "HD CF 200 Tactical Vest", "slot": "body", "coverage": "light", "prot": "1d6", "res": 4, "integrity": 20, "quality": "Mid", "material": "Medium", "availability": "Rare", "mods": 3, "cost": 900, "flavorLine": "Carbon fiber plating over a kevlar backing, in a low-profile carrier." },
    { "id": "darksun-elite-undershirt", "name": "DarkSun Elite Undershirt", "slot": "body", "coverage": "light", "prot": "1d8", "res": 2, "integrity": 30, "quality": "High", "material": "Light", "availability": "Uncommon", "mods": 3, "cost": 1400, "preInstalledFeatures": ["Concealable"], "flavorLine": "High quality protection that looks like nothing at all." },
    { "id": "specops-vest", "name": "SpecOps Vest", "slot": "body", "coverage": "light", "prot": "1d8", "res": 6, "integrity": 30, "quality": "High", "material": "Heavy", "availability": "Uncommon", "mods": 3, "cost": 1800, "preInstalledFeatures": ["Rapid Repair"], "flavorLine": "Military-grade hard plate carrier. Not subtle, not light, and not designed to be either." },

    { "id": "denim-jacket", "name": "Denim Jacket", "slot": "body", "coverage": "medium", "prot": "1d4", "res": 2, "integrity": 10, "quality": "Low", "material": "Light", "availability": "Common", "mods": 0, "cost": 125, "flavorLine": "A denim jacket is a denim jacket. Nobody looks twice." },
    { "id": "leather-jacket", "name": "Leather Jacket", "slot": "body", "coverage": "medium", "prot": "1d4", "res": 2, "integrity": 10, "quality": "Low", "material": "Light", "availability": "Uncommon", "mods": 1, "cost": 175, "flavorLine": "Real leather over a synthetic impact layer -- gets better with wear." },
    { "id": "road-warriors-jacket", "name": "Road Warrior's Jacket", "slot": "body", "coverage": "medium", "prot": "1d4", "res": 6, "integrity": 10, "quality": "Low", "material": "Heavy", "availability": "Uncommon", "mods": 1, "cost": 300, "flavorLine": "Originally for motorcycle riders, repurposed by anyone who spends time being thrown against walls." },
    { "id": "darksun-streetweave", "name": "DarkSun Streetweave", "slot": "body", "coverage": "medium", "prot": "1d6", "res": 2, "integrity": 20, "quality": "Mid", "material": "Light", "availability": "Rare", "mods": 3, "cost": 1000, "preInstalledFeatures": ["Concealable"], "flavorLine": "Sits at the intersection of street fashion and serious protection." },
    { "id": "ranger-protection-armor", "name": "Ranger Protection Armor", "slot": "body", "coverage": "medium", "prot": "1d6", "res": 6, "integrity": 20, "quality": "Mid", "material": "Heavy", "availability": "Uncommon", "mods": 2, "cost": 1000, "flavorLine": "A working jacket that happens to work in the city -- field work, perimeter duty, extended operations." },
    { "id": "darksun-jb6-sleekwear", "name": "DarkSun JB-6 Sleekwear", "slot": "body", "coverage": "medium", "prot": "1d6", "res": 6, "integrity": 20, "quality": "Mid", "material": "Heavy", "availability": "Rare", "mods": 3, "cost": 1200, "preInstalledFeatures": ["Concealable"], "flavorLine": "Heavy protective fiber in a cut that reads as fashion rather than tactical." },
    { "id": "plasteel-weave-jacket", "name": "Plasteel Weave Jacket", "slot": "body", "coverage": "medium", "prot": "1d8", "res": 4, "integrity": 30, "quality": "High", "material": "Medium", "availability": "Uncommon", "mods": 3, "cost": 1800, "preInstalledFeatures": ["Tri-Weave"], "flavorLine": "What you can wear into a business meeting and still feel protected leaving it." },
    { "id": "darksun-nightshade-armor", "name": "DarkSun Nightshade Armor", "slot": "body", "coverage": "medium", "prot": "1d8", "res": 4, "integrity": 30, "quality": "High", "material": "Medium", "availability": "Rare", "mods": 4, "cost": 2200, "preInstalledFeatures": ["Concealable", "Dampening"], "flavorLine": "Passes every visual inspection and most electronic ones." },

    { "id": "layered-street-clothes", "name": "Layered Street Clothes", "slot": "body", "coverage": "full", "prot": "1d4", "res": 2, "integrity": 5, "quality": "Low", "material": "Light", "availability": "Common", "mods": 0, "cost": 175, "flavorLine": "The default outfit of most NYTE City residents who are not looking for trouble." },
    { "id": "motorcycle-leathers", "name": "Motorcycle Leathers", "slot": "body", "coverage": "full", "prot": "1d4", "res": 4, "integrity": 10, "quality": "Low", "material": "Medium", "availability": "Uncommon", "mods": 1, "cost": 275, "flavorLine": "Built around the assumption that the wearer would eventually hit something at speed." },
    { "id": "ganglords-trench", "name": "Ganglord's Trench", "slot": "body", "coverage": "full", "prot": "1d4", "res": 6, "integrity": 10, "quality": "Low", "material": "Heavy", "availability": "Uncommon", "mods": 1, "cost": 300, "flavorLine": "The silhouette is distinctive and the protection is real. That's often the point." },
    { "id": "recon-unit-set", "name": "Recon Unit Set", "slot": "body", "coverage": "full", "prot": "1d6", "res": 2, "integrity": 20, "quality": "Mid", "material": "Light", "availability": "Uncommon", "mods": 2, "cost": 900, "flavorLine": "Built for operators who need to move quickly across difficult terrain while staying protected." },
    { "id": "security-rig", "name": "Security Rig", "slot": "body", "coverage": "full", "prot": "1d6", "res": 4, "integrity": 20, "quality": "Mid", "material": "Medium", "availability": "Common", "mods": 1, "cost": 900, "flavorLine": "Recognizable, professional-looking, protective enough for most security work." },
    { "id": "reinforced-merc-duster", "name": "Reinforced Merc Duster", "slot": "body", "coverage": "full", "prot": "1d6", "res": 4, "integrity": 20, "quality": "Mid", "material": "Medium", "availability": "Uncommon", "mods": 2, "cost": 1000, "flavorLine": "Full coverage without looking like a tactical rig -- the reinforcement is underneath." },
    { "id": "guardian-suit", "name": "Guardian Suit", "slot": "body", "coverage": "full", "prot": "1d6", "res": 6, "integrity": 20, "quality": "Mid", "material": "Heavy", "availability": "Common", "mods": 1, "cost": 1000, "flavorLine": "For sustained use in hostile environments -- the job description includes armed opposition." },
    { "id": "bdf-viper-stealth-suit", "name": "BDF Viper Stealth Suit", "slot": "body", "coverage": "full", "prot": "1d8", "res": 2, "integrity": 30, "quality": "High", "material": "Light", "availability": "Rare", "mods": 4, "cost": 3200, "preInstalledFeatures": ["Concealable", "Dampening"], "flavorLine": "What the Ronin wears when the job requires moving through the city undetected." },
    { "id": "hd-recon-stealth-armor", "name": "HD Recon Stealth Armor", "slot": "body", "coverage": "full", "prot": "1d8", "res": 4, "integrity": 30, "quality": "High", "material": "Medium", "availability": "Rare", "mods": 4, "cost": 3500, "preInstalledFeatures": ["Dampening", "Integrated Comms"], "flavorLine": "Sensor-dampened, communication-integrated, built for extended reconnaissance." },
    { "id": "hammerlock-reaper-overcoat", "name": "Hammerlock Reaper Overcoat", "slot": "body", "coverage": "full", "prot": "1d8", "res": 6, "integrity": 30, "quality": "High", "material": "Heavy", "availability": "Rare", "mods": 4, "cost": 4000, "preInstalledFeatures": ["Self-Healing", "Magnetic Stow Point"], "flavorLine": "Built for operators who expect heavy contact and intend to walk away from it." },

    { "id": "motorcycle-helmet", "name": "Motorcycle Helmet", "slot": "head", "quality": "Low", "material": "Light", "availability": "Common", "cost": 150, "feature": "Headshot Defense", "flavorLine": "Costs less than a decent meal out. The visor scratches easily." },
    { "id": "ballistic-nylon-helmet", "name": "Ballistic Nylon Helmet", "slot": "head", "quality": "Mid", "material": "Medium", "availability": "Common", "cost": 400, "feature": "Headshot Defense", "flavorLine": "Worn by security contractors who've decided head protection is worth the visibility cost." },
    { "id": "m88a2-enhanced-helmet", "name": "M-88A2 Enhanced Helmet", "slot": "head", "quality": "Mid", "material": "Heavy", "availability": "Uncommon", "cost": 700, "feature": "Headshot Defense", "flavorLine": "Military surplus in origin, still military-grade in performance." },
    { "id": "sentinel-vanguard-helmet", "name": "Sentinel Vanguard Helmet", "slot": "head", "quality": "High", "material": "Light", "availability": "Uncommon", "cost": 2000, "feature": "Gas / Sonic / Dazzle Immunity", "flavorLine": "A sealed tactical helmet for operators who expect the environment itself to be weaponized." },
    { "id": "ghostsuit-helmet", "name": "Ghostsuit Helmet", "slot": "head", "quality": "High", "material": "Exotic", "availability": "Rare", "cost": 3500, "feature": "Augmentable Senses", "notes": "IR / UV / Thermal imaging built into the visor", "flavorLine": "The world looks different through a Ghostsuit -- sometimes literally." },
    { "id": "hacking-visor", "name": "Hacking Visor", "slot": "head", "quality": "Custom", "material": "Exotic", "availability": "By Contract", "cost": null, "notes": "+5 to electronic interface and hacking checks", "flavorLine": "Not available through standard channels. The people who use these know how to find them.", "flagged": true, "flagNote": "F49 -- 0460 gives +5 to electronic interface and hacking checks and names no Skills. Computes nothing until Deighton rules which Skills (L3, LQ4).", "playerNote": "Your GM names the Skills its +5 adds to. Add it to those rolls yourself." },

    { "id": "infernoshield-gloves", "name": "InfernoShield Gloves", "slot": "hand", "quality": "Mid", "material": "Heavy", "availability": "Uncommon", "cost": 600, "feature": "Elemental Immunity", "notes": "Heat immunity (<6 sec), 50% damage reduction (>6 sec)", "flavorLine": "Rated for brief contact with high-temperature surfaces." },
    { "id": "zapgrip-gloves", "name": "ZapGrip Gloves", "slot": "hand", "quality": "Mid", "material": "Heavy", "availability": "Uncommon", "cost": 600, "feature": "Elemental Immunity", "notes": "Electric immunity (<6 sec), 50% damage reduction (>6 sec)", "flavorLine": "Faraday-woven gloves providing electrical isolation for brief contact with live systems." },
    { "id": "chemguard-gloves", "name": "ChemGuard Gloves", "slot": "hand", "quality": "Mid", "material": "Heavy", "availability": "Uncommon", "cost": 600, "feature": "Elemental Immunity", "notes": "Acid immunity (<6 sec), 50% damage reduction (>6 sec)", "flavorLine": "Acid-resistant composite gloves rated for brief immersion in corrosive substances." },
    { "id": "hacking-gloves", "name": "Hacking Gloves", "slot": "hand", "quality": "High", "material": "Exotic", "availability": "Rare", "cost": 2500, "notes": "+2 to electronic interface and hacking checks", "flavorLine": "Embedded sensor arrays and haptic feedback enhance interaction with electronic systems.", "flagged": true, "flagNote": "F49 -- 0460 gives +2 to electronic interface and hacking checks and names no Skills. Computes nothing until Deighton rules which Skills (L3, LQ4).", "playerNote": "Your GM names the Skills its +2 adds to. Add it to those rolls yourself." },
    { "id": "smartlink-gloves", "name": "SMARTLink Gloves", "slot": "hand", "quality": "High", "material": "Exotic", "availability": "Rare", "cost": 2800, "notes": "+2 ACC when using SMARTLink-compatible weapons", "flavorLine": "Extends a weapon's SMARTLink targeting system through the grip.", "grants": [{ "type": "weaponBonus", "to": "acc", "amount": 2, "feature": "SMART Link" }] },
    { "id": "precisiongrip-gloves", "name": "PrecisionGrip Gloves", "slot": "hand", "quality": "High", "material": "Exotic", "availability": "Rare", "cost": 2500, "notes": "+2 to precision skill checks", "flavorLine": "High-sensitivity haptic gloves for surgery, lockpicking, or any margin measured in millimeters.", "flagged": true, "flagNote": "F49 -- 0460 gives +2 to precision skill checks and names no Skills. Computes nothing until Deighton rules which Skills (L3, LQ4).", "playerNote": "Your GM names the precision Skills its +2 adds to. Add it to those rolls yourself." }
  ],

  /* EQUIPMENT (W17 + W27, Decision 121) -- everything carried that isn't a
     weapon or armor: Gear's Equipment chapter (Tech & Communications, Field
     & Recovery, Tools & Field Gear, Clothing) and the Magic chapter's Tools
     of the Trade (raw materials, ritual supplies, inscription blanks and
     inscribed objects). Transcribed from the two chapters' own tables;
     Transportation, Food & Drink, Lodging and Magic's Services are paid for
     rather than carried, so they're logged under Credits instead.
       cost        a number when the book prices it; null ("Varies", "1,500Ç+")
                   can be added but not bought, and `costText` says what it said
       pack/unit   how many one purchase adds (a strip of 5 doses, a deck of 5)
       consumable  used up: stacks as a count, and "Use one" takes one off
       charges     an inscribed Talisman's charges (3 Once-Living, 5 Durable);
                   `startsEmpty` when the book sells it empty
       spell       the Book of Known Spells id it holds, when the book has it;
                   `spellName` is the name the shop prints either way
       reload      ammunition: what it loads (`categories`, `weapons`) and what
                   one unit fills, a "magazine" or a "round" (Decision 145).
                   `specialty` rounds change the weapon, so it remembers
                   them loaded and their tags join its line; `needsMod`
                   names the mod they need (W40) */
  "equipmentCategories": [
    { "id": "tech", "name": "Tech & Communications", "book": "Gear" },
    { "id": "medical", "name": "Field & Recovery", "book": "Gear" },
    { "id": "tools", "name": "Tools & Field Gear", "book": "Gear" },
    { "id": "clothing", "name": "Clothing", "book": "Gear" },
    { "id": "ammo", "name": "Ammo", "book": "Gear", "note": "Rounds, cells and arrowheads. Each fits the weapons its notes name." },
    { "id": "materials", "name": "Raw Materials", "book": "Magic" },
    { "id": "ritual", "name": "Ritual Supplies", "book": "Magic", "note": "Not mechanically required for Enchantment or Alchemy. They support the workspace." },
    { "id": "blanks", "name": "Inscription Blanks", "book": "Magic", "note": "Any of these can be a Talisman base. Material decides charges and recharging." },
    { "id": "singleUse", "name": "Single-Use Talismans", "book": "Magic", "note": "Degradable material. One charge, destroyed on use." },
    { "id": "charged", "name": "Charged Talismans", "book": "Magic", "note": "Once-Living material. Three charges, recharged by an Arcanist at 1 TOL each after re-inscription." },
    { "id": "durable", "name": "Durable Talismans", "book": "Magic", "note": "Inorganic material. Five charges, recharged with TOL alone." },
    { "id": "wards", "name": "Wards and Traps", "book": "Magic", "note": "Placed rather than carried. Proximity triggers, set at inscription." },
    { "id": "artifacts", "name": "Artifacts", "book": "Magic", "note": "Artifacts cannot be jammed, shorted, or traced, and an EM pulse that takes down a crew's tech leaves them working." }
  ],
  /* EQUIPMENT -- `grants` on an entry apply while its row is marked in use (Decision 248), read as
     armor's are. */
  "equipment": [
    { "id": "slate", "name": "Slate", "category": "tech", "availability": "Common", "cost": 250, "notes": "Handheld PC and commlink", "flavorLine": "The standard mobile device of NYTE City: part handheld PC, part commlink, part everything else." },
    { "id": "monocle", "name": "Monocle", "category": "tech", "availability": "Common", "cost": 375, "notes": "Retractable AR lens", "flavorLine": "A retractable lens worn over one eye providing video conferencing, augmented reality overlays, and heads-up data display." },
    { "id": "commlink", "name": "CommLINK", "category": "tech", "availability": "Common", "cost": 95, "notes": "Standard field radio link", "flavorLine": "A standard radio link for field operations: straightforward, reliable, and unencrypted." },
    { "id": "mc-radio", "name": "MC-Radio", "category": "tech", "availability": "Common", "cost": 520, "notes": "Small radio transceiver", "flavorLine": "A small handheld radio transceiver for basic communication over moderate distances." },
    { "id": "smart-brace", "name": "SMART Brace", "category": "tech", "availability": "Common", "cost": null, "costText": "Varies", "notes": "Wrist-mounted comms platform", "flavorLine": "A wrist-mounted computer and communications platform running on SMART Link protocol." },
    { "id": "subvocal-commlink", "name": "Subvocal CommLINK", "category": "tech", "availability": "Uncommon", "cost": 385, "notes": "Short range encrypted, throat-mounted", "flavorLine": "A throat-mounted encrypted radio link that picks up subvocalizations rather than audible voice." },
    { "id": "smart-link", "name": "SMART Link", "category": "tech", "availability": "Uncommon", "cost": 150, "notes": "Neural-device interface", "flavorLine": "A neural interface that connects the user to SMART-compatible devices and weapons, enabling full SMART Targeting integration and high-tier tech interactions." },
    { "id": "smart-deck-i", "name": "SMART Deck I", "category": "tech", "availability": "Common", "cost": 800, "notes": "Entry LINK/terminal rig, +1 Interface", "flavorLine": "The entry-level terminal intrusion rig.", "grants": [{ "type": "checkMod", "skills": ["interface"], "amount": 1 }] },
    { "id": "smart-deck-ii", "name": "SMART Deck II", "category": "tech", "availability": "Uncommon", "cost": 2200, "notes": "Professional LINK/terminal rig, +2 Interface", "flavorLine": "A professional-grade intrusion platform running more sophisticated programs and handling higher-security terminal environments.", "grants": [{ "type": "checkMod", "skills": ["interface"], "amount": 2 }] },
    { "id": "smart-deck-iii", "name": "SMART Deck III", "category": "tech", "availability": "Rare", "cost": 5500, "notes": "Specialist LINK/terminal rig, +3 Interface", "flavorLine": "Specialist hardware for serious terminal intrusion.", "grants": [{ "type": "checkMod", "skills": ["interface"], "amount": 3 }] },
    { "id": "nanotech-disguise-kit", "name": "Nanotech Disguise Kit", "category": "tech", "availability": "Rare", "cost": 2800, "consumable": true, "notes": "Single use, 1 hour, full body", "flavorLine": "A single-use aerosol applicator containing nanoscale surface-alteration agents that restructure the appearance of skin, hair, and clothing across the full body." },
    { "id": "energy-shield-cartridge", "name": "Energy Shield Cartridge", "category": "tech", "availability": "Rare", "cost": 1800, "consumable": true, "notes": "Single use, SMART Brace required", "flavorLine": "A single-use cartridge that slots into a SMART Brace and auto-triggers against incoming ballistic or kinetic attacks." },
    { "id": "silver-card", "name": "Silver Card", "category": "medical", "availability": "Common", "cost": 800, "consumable": true, "action": "Fast", "notes": "Emergency medical beacon — 5 minute response", "flavorLine": "Healthcare that fits in your wallet." },
    { "id": "nanomed-kit", "name": "Nanomed Kit", "category": "medical", "availability": "Uncommon", "cost": 4500, "consumable": true, "action": "Fast", "notes": "Clears Conditions, stabilizes, regenerates for BOD rounds", "flavorLine": "A pressurized injector loaded with targeted nanites." },
    { "id": "quickstitch", "name": "Quickstitch", "category": "medical", "availability": "Common", "cost": 1500, "costText": "1,500Ç / strip of 5", "pack": 5, "unit": "dose", "consumable": true, "action": "Fast", "notes": "+2 Health Levels for the scene, 1 comes back out", "flavorLine": "A pressurized shot of adrenaline and coagulant, sold in strips of five.", "grants": [{ "type": "endsWith", "ask": "count", "losesLevels": 1, "empties": "unconscious", "text": "You lose 1 Health Level for each dose." }] },
    { "id": "slowstitch", "name": "Slowstitch", "category": "medical", "availability": "Common", "cost": 1000, "costText": "1,000Ç / strip of 5", "pack": 5, "unit": "dose", "consumable": true, "action": "Fast", "notes": "+1 Health Level per dose, an hour owed per dose", "flavorLine": "A regenerative compound sold in strips of five." },
    { "id": "speed-heal", "name": "Speed Heal", "category": "medical", "availability": "Common", "cost": 2100, "costText": "2,100Ç / dose", "pack": 1, "unit": "dose", "consumable": true, "action": "Fast", "notes": "2× healing rate for 24 hours", "flavorLine": "Healthcare in a syringe." },
    { "id": "anodyne-hush", "name": "Anodyne \"Hush\"", "category": "medical", "availability": "Common", "cost": 250, "consumable": true, "action": "Fast", "notes": "−1 Pain Level for 1d4 rounds", "flavorLine": "A fast-acting nerve block." },
    { "id": "veloxin-12-red", "name": "Veloxin-12 \"Red\"", "category": "medical", "availability": "Rare", "cost": 900, "consumable": true, "action": "Fast", "notes": "+3 REF Skill Checks, then −3" },
    { "id": "somatrex-8-green", "name": "Somatrex-8 \"Green\"", "category": "medical", "availability": "Uncommon", "cost": 600, "consumable": true, "action": "Fast", "notes": "+3 BOD Skill Checks, then −3" },
    { "id": "cerebryx-5-blue", "name": "Cerebryx-5 \"Blue\"", "category": "medical", "availability": "Uncommon", "cost": 600, "consumable": true, "action": "Fast", "notes": "+3 INT Skill Checks, then −3" },
    { "id": "aurexa-3-yellow", "name": "Aurexa-3 \"Yellow\"", "category": "medical", "availability": "Uncommon", "cost": 600, "consumable": true, "action": "Fast", "notes": "+3 MAG Skill Checks, then −3" },
    { "id": "detoxifier-dt", "name": "Detoxifier \"DT\"", "category": "medical", "availability": "Uncommon", "cost": 400, "consumable": true, "action": "Fast", "notes": "Flushes everything, causes Agonized", "flavorLine": "A combined chelating agent and diuretic that strips foreign substances out of the bloodstream." },
    { "id": "mindscape-visor", "name": "Mindscape Visor", "category": "medical", "availability": "Common", "cost": 650, "action": "1 hour", "notes": "Doubles SAN recovery rate", "flavorLine": "A full-immersion VR meditation visor that plays therapeutic environments calibrated to accelerate psychological recovery." },
    { "id": "field-repair-kit", "name": "Field Repair Kit", "category": "medical", "availability": "Common", "cost": 300, "pack": 5, "unit": "use", "consumable": true, "action": "1 hour", "notes": "Restores 1d6 armor DUR", "flavorLine": "A compact tool kit for emergency armor maintenance in the field." },
    { "id": "cybernetics-maintenance-kit", "name": "Cybernetics Maintenance Kit", "category": "medical", "availability": "Uncommon", "cost": 1200, "action": "Downtime", "notes": "+5 Cybertech, reduces rejection", "flavorLine": "A specialist toolkit for the upkeep and field repair of cybernetic implants." },
    { "id": "weapons-maintenance-kit", "name": "Weapons Maintenance Kit", "category": "medical", "availability": "Common", "cost": 200, "action": "Downtime", "notes": "+1 ACC after cleaning", "flavorLine": "Cleaning tools, lubricants, and replacement components for keeping firearms and other weapons performing at specification." },
    { "id": "multitool", "name": "Multitool", "category": "tools", "availability": "Common", "cost": 85, "notes": "General purpose field tool", "flavorLine": "A compact folding tool covering the most common field requirements: blade, pliers, screwdrivers, wire cutters, and a handful of other implements that become essential at unpredictable moments." },
    { "id": "crowbar", "name": "Crowbar", "category": "tools", "availability": "Common", "cost": 45, "notes": "Mechanical entry, improvised weapon", "flavorLine": "A length of hardened steel that opens doors, breaks locks, pries panels, and functions as a serviceable melee weapon when nothing else is available." },
    { "id": "cutting-torch", "name": "Cutting Torch", "category": "tools", "availability": "Common", "cost": 320, "notes": "Heavy entry, cuts locks and hinges", "flavorLine": "A compact plasma cutting tool for when a crowbar isn't sufficient — reinforced doors, locked hinges, security panels, and anything else that requires removing material rather than moving it." },
    { "id": "grappling-hook", "name": "Grappling Hook", "category": "tools", "availability": "Common", "cost": 180, "notes": "Vertical access, rooftop entry", "flavorLine": "A compact pneumatic launcher and hook system for gaining vertical access to structures." },
    { "id": "climbing-gear", "name": "Climbing Gear", "category": "tools", "availability": "Common", "cost": 450, "notes": "Extended vertical operations", "flavorLine": "Harness, rope, ascenders, and the supporting equipment for extended vertical operations — building exteriors, cliff faces, elevator shafts, and any environment where you need to move vertically over distance and do it reliably." },
    { "id": "rappelling-kit", "name": "Rappelling Kit", "category": "tools", "availability": "Common", "cost": 275, "notes": "Controlled descent", "flavorLine": "Harness, descender, and rope system for controlled descent from height." },
    { "id": "street-clothes", "name": "Street Clothes", "category": "clothing", "availability": "Common", "cost": 271, "notes": "Durable everyday wear", "flavorLine": "Good clothes that are durable and common in most stores." },
    { "id": "work-uniform", "name": "Work Uniform", "category": "clothing", "availability": "Common", "cost": 440, "notes": "Professional non-corporate", "flavorLine": "Professional clothing for people whose job requires them to look put-together without being in a suit." },
    { "id": "tactical", "name": "Tactical", "category": "clothing", "availability": "Common", "cost": 280, "notes": "Operator underlayer", "flavorLine": "Purpose-built clothing for rough situations: abrasion-resistant, moisture-wicking, and designed to be worn under armor without bunching or compromising fit." },
    { "id": "suit-low-quality", "name": "Suit (Low Quality)", "category": "clothing", "availability": "Common", "cost": 550, "notes": "Entry professional wear", "flavorLine": "A standard suit for business wear." },
    { "id": "suit-high-quality", "name": "Suit (High Quality)", "category": "clothing", "availability": "Uncommon", "cost": 1500, "notes": "Corporate status wear", "flavorLine": "The ideological high fashion of the corporate oligarch." },
    { "id": "accessories-base", "name": "Accessories (Base)", "category": "clothing", "availability": "Common", "cost": 225, "notes": "Standard jewelry and eyewear", "flavorLine": "Baseline quality accessories — jewelry, sunglasses, and other finishing pieces that complete an outfit without calling attention to themselves." },
    { "id": "accessories-good", "name": "Accessories (Good)", "category": "clothing", "availability": "Common", "cost": 600, "notes": "Flashy statement pieces", "flavorLine": "Flashy jewelry and fashionwear that make a statement." },
    { "id": "accessories-lavish", "name": "Accessories (Lavish)", "category": "clothing", "availability": "Uncommon", "cost": 1200, "notes": "Luxury status accessories", "flavorLine": "Luxurious jewelry and accessories used by the wealthy." },
    { "id": "handgun-rounds", "name": "Handgun Rounds", "category": "ammo", "availability": "Common", "cost": 15, "costText": "15Ç / mag", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["handguns"], "fills": "magazine" }, "notes": "Fits Handgun.", "flavorLine": "If you carry a handgun, you carry these." },
    { "id": "smg-rounds", "name": "SMG Rounds", "category": "ammo", "availability": "Common", "cost": 20, "costText": "20Ç / mag", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["smgs"], "fills": "magazine" }, "notes": "Fits SMG.", "flavorLine": "Higher-velocity pistol-caliber rounds for the shorter barrels of submachine guns." },
    { "id": "rifle-rounds", "name": "Rifle Rounds", "category": "ammo", "availability": "Common", "cost": 20, "costText": "20Ç / mag", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["urbanRifles", "sniperRifles"], "fills": "magazine" }, "notes": "Fits Rifle.", "flavorLine": "The round that most of NYTE City's serious work gets done with." },
    { "id": "shotgun-shells", "name": "Shotgun Shells", "category": "ammo", "availability": "Common", "cost": 15, "costText": "15Ç / box of 10", "pack": 10, "unit": "shell", "consumable": true, "reload": { "categories": ["shotguns"], "fills": "round" }, "tags": ["Spread"], "notes": "Fits Rifle (shotgun).", "flavorLine": "Shot or slug -- your call. It hurts either way." },
    { "id": "heavy-rounds", "name": "Heavy Rounds", "category": "ammo", "availability": "Common", "cost": 50, "costText": "50Ç / mag", "pack": 1, "unit": "mag", "consumable": true, "notes": "Fits Heavy. Belt-fed weapons carry substantial loads -- treat as unlimited for standard encounters, resupply between operations.", "flavorLine": "Belt-fed and bulk-purchased for sustained operations, not individual engagements." },
    { "id": "power-cell", "name": "Power Cell", "category": "ammo", "availability": "Uncommon", "cost": 50, "costText": "50Ç / cell", "pack": 1, "unit": "cell", "consumable": true, "reload": { "categories": ["beamSidearms", "beamLongarms", "beamSpecialist", "beamHeavy"], "fills": "magazine", "countUnit": "shot" }, "notes": "Fits Beam, Archery (Strix). Not interchangeable with ballistic ammunition.", "flavorLine": "Rechargeable energy cells powering beam weapons and the Strix's firing mechanism." },
    { "id": "silver-rounds", "name": "Silver Rounds", "category": "ammo", "availability": "By Practice", "cost": null, "costText": "3× standard", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["handguns", "urbanRifles", "sniperRifles"], "fills": "magazine", "specialty": true }, "tags": ["Withering (Lycanthropes)"], "notes": "Fits Handgun, Rifle, Heavy. Standard ballistic damage against unaugmented targets; Withering against lycanthropes and kindred.", "flavorLine": "The silver content doesn't make them hit harder -- it makes the wounds stop healing." },
    { "id": "holy-points", "name": "Holy Points", "category": "ammo", "availability": "By Practice", "cost": null, "costText": "4× standard", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["handguns"], "fills": "magazine", "specialty": true }, "tags": ["Withering (Unholy)"], "notes": "Fits Handgun. Hollow point notched with an isometric cross, blessed by clergy. Withering against supernaturals aligned against the faith.", "flavorLine": "Against the right target, the blessing stays in the wound." },
    { "id": "angel-rounds", "name": "Angel Rounds", "category": "ammo", "availability": "Rare", "cost": null, "costText": "5× standard", "pack": 1, "unit": "mag", "consumable": true, "reload": { "categories": ["handguns", "smgs", "urbanRifles", "sniperRifles"], "fills": "magazine", "specialty": true, "needsMod": "Angel Mod" }, "tags": ["+4 DMG", "AP", "Burning", "Agonized"], "notes": "Fits Handgun, Rifle, SMG. Required for the Angel Mod. Cannot be used without it installed.", "flavorLine": "Plasma-coated high-grade alloy projectile." },
    { "id": "standard-broadhead", "name": "Standard Broadhead", "category": "ammo", "availability": "Common", "cost": 50, "costText": "50Ç / 12", "pack": 12, "unit": "arrow", "consumable": true, "notes": "Arrowhead. Base weapon DMG." },
    { "id": "armor-piercing-arrowhead", "name": "Armor Piercing", "category": "ammo", "availability": "Uncommon", "cost": 150, "costText": "150Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["AP"], "notes": "Arrowhead. Base weapon DMG." },
    { "id": "barbed-tip", "name": "Barbed Tip", "category": "ammo", "availability": "Uncommon", "cost": 100, "costText": "100Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["Bleeding"], "notes": "Arrowhead. Base weapon DMG.", "flavorLine": "A hooked arrowhead that catches and tears on impact. The wound doesn't close cleanly." },
    { "id": "explosive-tip", "name": "Explosive Tip", "category": "ammo", "availability": "Rare", "cost": 200, "costText": "200Ç / 3", "pack": 3, "unit": "arrow", "consumable": true, "tags": ["Blast"], "notes": "Arrowhead. Base DMG +2, 1m blast." },
    { "id": "emp-tip", "name": "EMP Tip", "category": "ammo", "availability": "Uncommon", "cost": 180, "costText": "180Ç / 3", "pack": 3, "unit": "arrow", "consumable": true, "tags": ["EMP"], "notes": "Arrowhead. DMG 2, electronics disruption." },
    { "id": "incendiary-arrowhead", "name": "Incendiary", "category": "ammo", "availability": "Uncommon", "cost": 120, "costText": "120Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["Burning"], "notes": "Arrowhead. Base weapon DMG." },
    { "id": "poison-tip", "name": "Poison Tip", "category": "ammo", "availability": "Rare", "cost": 400, "costText": "400Ç / 3", "pack": 3, "unit": "arrow", "consumable": true, "tags": ["Condition (specify: Poison / Sedative / Paralytic)"], "notes": "Arrowhead. Base weapon DMG.", "flavorLine": "A hollow-tipped arrowhead with a sealed payload chamber; specify the payload at purchase." },
    { "id": "silver-tipped-arrowhead", "name": "Silver-Tipped", "category": "ammo", "availability": "By Practice", "cost": 300, "costText": "300Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["Withering (Lycanthropes)"], "notes": "Arrowhead. Base weapon DMG." },
    { "id": "iron-cored-arrowhead", "name": "Iron-Cored", "category": "ammo", "availability": "By Practice", "cost": 300, "costText": "300Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["Withering (Fae / Spirits)"], "notes": "Arrowhead. Base weapon DMG." },
    { "id": "consecrated-arrowhead", "name": "Consecrated", "category": "ammo", "availability": "By Practice", "cost": 250, "costText": "250Ç / 6", "pack": 6, "unit": "arrow", "consumable": true, "tags": ["Withering (Undead / Demonic)"], "notes": "Arrowhead. Base weapon DMG." },
    { "id": "void-touched-arrowhead", "name": "Void-Touched", "category": "ammo", "availability": "By Practice", "cost": null, "costText": "No listed price", "pack": 1, "unit": "arrow", "consumable": true, "tags": ["Withering (All Supernaturals)"], "notes": "Arrowhead. Base DMG −2.", "flavorLine": "The only arrowhead effective against the full range of supernatural targets, at the cost of reduced physical impact." },
    { "id": "paper-sheet-standard", "name": "Paper (sheet, standard)", "category": "materials", "availability": "Common", "cost": 5, "costText": "5Ç / 10", "pack": 10, "unit": "sheet", "consumable": true, "notes": "Degradable. Works for any single-charge inscription." },
    { "id": "cloth-square-standard", "name": "Cloth (square, standard)", "category": "materials", "availability": "Common", "cost": 10, "costText": "10Ç / 10", "pack": 10, "unit": "square", "consumable": true, "notes": "Degradable. Flexible — can be worn or wrapped." },
    { "id": "wood-blank-small", "name": "Wood blank (small)", "category": "materials", "availability": "Common", "cost": 15, "consumable": true, "notes": "Once-Living. 3 charges. Coins, discs, small carvings." },
    { "id": "bone-blank-small", "name": "Bone blank (small)", "category": "materials", "availability": "Uncommon", "cost": 30, "consumable": true, "notes": "Once-Living. 3 charges. Carved and smoothed for inscription." },
    { "id": "stone-blank-small", "name": "Stone blank (small)", "category": "materials", "availability": "Uncommon", "cost": 40, "consumable": true, "notes": "Inorganic Durable. 5 charges. Uncut or rough-finished." },
    { "id": "metal-blank-small", "name": "Metal blank (small)", "category": "materials", "availability": "Uncommon", "cost": 60, "consumable": true, "notes": "Inorganic Durable. 5 charges. Coin-sized, smooth face." },
    { "id": "glass-blank-small", "name": "Glass blank (small)", "category": "materials", "availability": "Uncommon", "cost": 75, "consumable": true, "notes": "Inorganic Durable. 5 charges. Requires care in handling." },
    { "id": "crystal-blank-standard", "name": "Crystal blank (standard)", "category": "materials", "availability": "Rare", "cost": 250, "consumable": true, "notes": "Inorganic Durable. 5 charges. Basic cut, adequate retention." },
    { "id": "crystal-blank-precision-cut", "name": "Crystal blank (precision cut)", "category": "materials", "availability": "Rare", "cost": 900, "consumable": true, "notes": "Inorganic Durable. 5 charges. Required for Superior-tier Alchemy." },
    { "id": "specialist-or-rare-material", "name": "Specialist or rare material", "category": "materials", "availability": "Goblin Market / Referral", "cost": null, "costText": "1,500Ç+", "consumable": true, "notes": "Some commissions require sourcing as part of the job." },
    { "id": "salt-ritual-grade-1kg", "name": "Salt (ritual grade, 1kg)", "category": "ritual", "availability": "Common", "cost": 8, "consumable": true, "notes": "Used for geometric patterns, workspace boundaries." },
    { "id": "incense-standard", "name": "Incense (standard)", "category": "ritual", "availability": "Common", "cost": 10, "consumable": true, "notes": "Assorted. Common in occult retail." },
    { "id": "chalk-colored-set", "name": "Chalk (colored set)", "category": "ritual", "availability": "Common", "cost": 12, "consumable": true, "notes": "Floor and surface patterns. Washes clean." },
    { "id": "candles-pack-of-12", "name": "Candles (pack of 12)", "category": "ritual", "availability": "Common", "cost": 15, "pack": 12, "unit": "candle", "consumable": true, "notes": "Standard. Color matters to some practitioners, not to the Aether." },
    { "id": "inscription-ink-standard", "name": "Inscription ink (standard)", "category": "ritual", "availability": "Common", "cost": 25, "consumable": true, "notes": "Works on paper and cloth." },
    { "id": "incense-specialist-blend", "name": "Incense (specialist blend)", "category": "ritual", "availability": "Uncommon", "cost": 45, "consumable": true, "notes": "Specific scent profiles associated with specific Domains." },
    { "id": "ritual-candles-specialty", "name": "Ritual candles (specialty)", "category": "ritual", "availability": "Uncommon", "cost": 60, "consumable": true, "notes": "Beeswax, hand-poured, longer burn. Preferred for extended rituals." },
    { "id": "workbench-lamp-magnifying", "name": "Workbench lamp (magnifying)", "category": "ritual", "availability": "Common", "cost": 85, "notes": "For fine inscription work." },
    { "id": "inscription-ink-etching-grade", "name": "Inscription ink (etching grade)", "category": "ritual", "availability": "Uncommon", "cost": 90, "consumable": true, "notes": "For metal and stone. Requires etching tool." },
    { "id": "ritual-basin", "name": "Ritual basin", "category": "ritual", "availability": "Uncommon", "cost": 120, "notes": "Ceramic or metal. Used for water, oil, or symbolic materials." },
    { "id": "portable-ritual-mat", "name": "Portable ritual mat", "category": "ritual", "availability": "Uncommon", "cost": 200, "notes": "Fabric with pre-printed geometric patterns. Rolls up for transport." },
    { "id": "etching-tool-set", "name": "Etching tool set", "category": "ritual", "availability": "Uncommon", "cost": 350, "notes": "For inscribing metal, stone, glass, crystal." },
    { "id": "geometric-inlay-kit", "name": "Geometric inlay kit", "category": "ritual", "availability": "Rare", "cost": 800, "notes": "Copper wire and setting tools. For permanent workspace installation." },
    { "id": "paper-talisman-folded-set-of-10", "name": "Paper talisman (folded, set of 10)", "category": "blanks", "material": "Degradable", "availability": "Common", "cost": 20, "pack": 10, "unit": "talisman", "consumable": true, "notes": "Pre-folded for throwing or contact trigger. Single charge each." },
    { "id": "charm-wood-set-of-3", "name": "Charm (wood, set of 3)", "category": "blanks", "material": "Once-Living", "availability": "Common", "cost": 45, "pack": 3, "unit": "charm", "consumable": true, "notes": "Small carved blanks. Necklace, bracelet, or loose carry." },
    { "id": "charm-bone-set-of-3", "name": "Charm (bone, set of 3)", "category": "blanks", "material": "Once-Living", "availability": "Uncommon", "cost": 100, "pack": 3, "unit": "charm", "consumable": true, "notes": "As wood charm." },
    { "id": "charm-crystal-single", "name": "Charm (crystal, single)", "category": "blanks", "material": "Inorganic Durable", "availability": "Rare", "cost": 400, "consumable": true, "notes": "Single precision stone on a mount." },
    { "id": "coin-blank-metal", "name": "Coin blank (metal)", "category": "blanks", "material": "Inorganic Durable", "availability": "Common", "cost": 25, "consumable": true, "notes": "Smooth-faced coin. Easily carried, easily palmed." },
    { "id": "medallion-metal-large", "name": "Medallion (metal, large)", "category": "blanks", "material": "Inorganic Durable", "availability": "Uncommon", "cost": 150, "consumable": true, "notes": "Larger inscription surface. Worn or carried." },
    { "id": "ring-blank-metal", "name": "Ring blank (metal)", "category": "blanks", "material": "Inorganic Durable", "availability": "Uncommon", "cost": 120, "consumable": true, "notes": "Smooth inner band for inscription." },
    { "id": "ring-blank-crystal-set", "name": "Ring blank (crystal-set)", "category": "blanks", "material": "Inorganic Durable", "availability": "Rare", "cost": 550, "consumable": true, "notes": "Metal band with mounted stone." },
    { "id": "wand-wood", "name": "Wand (wood)", "category": "blanks", "material": "Once-Living", "availability": "Common", "cost": 80, "consumable": true, "notes": "Standard length. Smooth finish, inscription-ready surface." },
    { "id": "wand-bone", "name": "Wand (bone)", "category": "blanks", "material": "Once-Living", "availability": "Uncommon", "cost": 180, "consumable": true, "notes": "As wand (wood). Unsettling to some. Effective to all." },
    { "id": "wand-metal", "name": "Wand (metal)", "category": "blanks", "material": "Inorganic Durable", "availability": "Rare", "cost": 450, "consumable": true, "notes": "Cast or machined. High-end finish." },
    { "id": "wand-crystal-tipped", "name": "Wand (crystal-tipped)", "category": "blanks", "material": "Inorganic Durable", "availability": "Rare", "cost": 1200, "consumable": true, "notes": "Metal shaft, crystal focus point. Superior-tier capable." },
    { "id": "staff-wood", "name": "Staff (wood)", "category": "blanks", "material": "Once-Living", "availability": "Uncommon", "cost": 250, "consumable": true, "notes": "Full length. Higher surface area allows complex inscription." },
    { "id": "staff-metal-shod", "name": "Staff (metal-shod)", "category": "blanks", "material": "Inorganic Durable", "availability": "Rare", "cost": 700, "consumable": true, "notes": "Wood shaft with inscribable metal fittings at head and base." },
    { "id": "athame", "name": "Athame", "category": "blanks", "material": "Inorganic Durable", "availability": "Uncommon", "cost": 300, "consumable": true, "notes": "Ritual knife. Double-edged, inscription-ready blade." },
    { "id": "blink-card", "name": "Blink card", "category": "singleUse", "spell": "blink", "spellName": "Blink", "availability": "Rare", "cost": 150, "consumable": true, "notes": "One crossing." },
    { "id": "dart-cards-deck-of-5", "name": "Dart cards (deck of 5)", "category": "singleUse", "spell": "dart", "spellName": "Dart", "availability": "Uncommon", "cost": 200, "pack": 5, "unit": "card", "consumable": true, "notes": "Thrown — Melee attack, releases on impact." },
    { "id": "field-suture-patch", "name": "Field Suture patch", "category": "singleUse", "spell": "mend-flesh", "spellName": "Mend Flesh", "availability": "Uncommon", "cost": 250, "consumable": true, "notes": "Press to the wound." },
    { "id": "everlight-slip", "name": "Everlight slip", "category": "singleUse", "spell": "everlight", "spellName": "Everlight", "availability": "Common", "cost": 40, "pack": 10, "unit": "slip", "consumable": true, "notes": "Sold in strips of ten." },
    { "id": "ward-card", "name": "Ward card", "category": "singleUse", "spell": "shield", "spellName": "Shield", "availability": "Uncommon", "cost": 75, "consumable": true, "notes": "Tap to activate." },
    { "id": "everlight-pendant", "name": "Everlight pendant", "category": "charged", "spell": "everlight", "spellName": "Everlight", "availability": "Common", "cost": 300, "charges": 3, "notes": "The most common inscription in the city." },
    { "id": "steadying-cord", "name": "Steadying cord", "category": "charged", "spell": "soothe", "spellName": "Soothe", "availability": "Common", "cost": 350, "charges": 3, "notes": "Knotted leather at the wrist. For whoever needs it most." },
    { "id": "lucky-dice", "name": "Lucky dice", "category": "charged", "spell": "luck-of-the-bold", "spellName": "Luck of the Bold", "availability": "Uncommon", "cost": 400, "charges": 3, "notes": "A pair of knucklebones. Roll them, then roll yours." },
    { "id": "shield-charm", "name": "Shield charm", "category": "charged", "spell": "shield", "spellName": "Shield", "availability": "Uncommon", "cost": 450, "charges": 3, "notes": "Carved wood on a cord. Fast Action to tap." },
    { "id": "featherfall-charm", "name": "Featherfall charm", "category": "charged", "spell": "feather-fall", "spellName": "Feather Fall", "availability": "Uncommon", "cost": 550, "charges": 3, "notes": "A single feather, sealed. Three descents." },
    { "id": "tracer-cord", "name": "Tracer cord", "category": "charged", "spell": "tracer", "spellName": "Tracer", "availability": "Uncommon", "cost": 700, "charges": 3, "notes": "Braided leather. Slip it onto something and follow." },
    { "id": "facemask-visor", "name": "Facemask visor", "category": "charged", "spell": "facemask", "spellName": "Facemask", "availability": "Rare", "cost": 900, "charges": 3, "notes": "Tap and wear another face." },
    { "id": "sure-grip-wrap", "name": "Sure Grip wrap", "category": "durable", "spell": "sure-grip", "spellName": "Sure Grip", "availability": "Uncommon", "cost": 800, "charges": 5, "notes": "Fits any weapon grip." },
    { "id": "bulwark-rune", "name": "Bulwark rune", "category": "durable", "spell": "shield", "spellName": "Shield", "availability": "Rare", "cost": 1200, "charges": 5, "notes": "Stone inlay for armor. Triggers on a hit." },
    { "id": "blink-boots", "name": "Blink boots", "category": "durable", "spell": "blink", "spellName": "Blink", "availability": "Rare", "cost": 1400, "charges": 5, "notes": "Click your heels." },
    { "id": "truestrike-sight", "name": "Truestrike sight", "category": "durable", "spell": "sure-hand", "spellName": "Sure Hand", "availability": "Rare", "cost": 1600, "charges": 5, "notes": "Fixed to a weapon." },
    { "id": "embersight-visor", "name": "Embersight visor", "category": "durable", "spell": "ember-sight", "spellName": "Ember Sight", "availability": "Rare", "cost": 1800, "charges": 5, "notes": "Nothing a scanner finds." },
    { "id": "second-wind-charm", "name": "Second Wind charm", "category": "durable", "spell": "second-wind", "spellName": "Second Wind", "availability": "By Practice", "cost": 2200, "charges": 5, "startsEmpty": true, "notes": "Sold empty." },
    { "id": "turning-rune", "name": "Turning rune", "category": "durable", "spell": "turning-rune", "spellName": "Turning Rune", "availability": "By Practice", "cost": 3000, "charges": 5, "notes": "Armor inlay. Triggers on a hit." },
    { "id": "watchward", "name": "Watchward", "category": "wards", "spell": "watchward", "spellName": "Watchward", "availability": "Uncommon", "cost": 600, "notes": "Silent alert, any distance." },
    { "id": "frost-trap", "name": "Frost Trap", "category": "wards", "spell": "frost-trap", "spellName": "Frost Trap", "availability": "Rare", "cost": 800 },
    { "id": "lightning-trap", "name": "Lightning Trap", "category": "wards", "spell": "lightning-trap", "spellName": "Lightning Trap", "availability": "Rare", "cost": 800 },
    { "id": "quiet-ward", "name": "Quiet Ward", "category": "wards", "spell": "hush", "spellName": "Hush", "availability": "Uncommon", "cost": 900, "notes": "Inscribed for a room rather than a moment." },
    { "id": "spike-trap", "name": "Spike Trap", "category": "wards", "spell": "spike-trap", "spellName": "Spike Trap", "availability": "Rare", "cost": 1500 },
    { "id": "threshold-ward", "name": "Threshold Ward", "category": "wards", "spell": "threshold-ward", "spellName": "Threshold Ward", "availability": "By Practice", "cost": 2400, "notes": "Target type named at inscription." },
    { "id": "stasis-trap", "name": "Stasis Trap", "category": "wards", "spell": "stasis-trap", "spellName": "Stasis Trap", "availability": "By Practice", "cost": 3000 },
    { "id": "spikefield", "name": "Spikefield", "category": "wards", "spell": "spikefield", "spellName": "Spikefield", "availability": "By Practice", "cost": 4500 },
    { "id": "everlight-lamp", "name": "Everlight lamp", "category": "artifacts", "spell": "everlight", "spellName": "Everlight", "availability": "Rare", "cost": 3500, "notes": "Ready every night, forever." },
    { "id": "hearthstone-artifact", "name": "Hearthstone (Artifact)", "category": "artifacts", "spell": "hearthstone", "spellName": "Hearthstone", "availability": "Rare", "cost": 4000, "notes": "A room that is never cold again." },
    { "id": "watchward-stone", "name": "Watchward stone", "category": "artifacts", "spell": "watchward", "spellName": "Watchward", "availability": "Rare", "cost": 5500, "notes": "Set in a doorframe. Never needs resetting." },
    { "id": "quietwalk-soles", "name": "Quietwalk soles", "category": "artifacts", "spell": "hush", "spellName": "Hush", "availability": "By Practice", "cost": 6000, "notes": "Your footsteps stop arriving. Always on." },
    { "id": "stillglass-lenses", "name": "Stillglass lenses", "category": "artifacts", "spell": "ember-sight", "spellName": "Ember Sight", "availability": "By Practice", "cost": 6000, "notes": "Thermal sight, all day. Reads as sunglasses." },
    { "id": "tracer-ring", "name": "Tracer ring", "category": "artifacts", "spell": "tracer", "spellName": "Tracer", "availability": "By Practice", "cost": 6000, "notes": "Marks one target a day, holds until dawn." },
    { "id": "wardbreaker-rod", "name": "Wardbreaker rod", "category": "artifacts", "spell": "counterspell", "spellName": "Counterspell", "availability": "By Practice", "cost": 9000, "notes": "One counter per day. Works for anyone." },
    { "id": "grave-iron-blade", "name": "Grave-iron blade", "category": "artifacts", "spell": "consecrate", "spellName": "Consecrate", "availability": "By Contract", "cost": null, "costText": "Varies", "notes": "Deals Withering (Holy) damage to things that shrug off ordinary steel." },
    { "id": "blink-boots-artifact", "name": "Blink boots", "category": "artifacts", "spell": "blink", "spellName": "Blink", "availability": "By Practice", "cost": 12000, "notes": "Five crossings, recovered by morning." },
    { "id": "ferrymans-coin", "name": "Ferryman's coin", "category": "artifacts", "spell": "tether", "spellName": "Tether", "availability": "By Contract", "cost": 30000, "notes": "Stabilizes one Dying person outright. Recovers after a month." }
  ],

  /* CONDITIONS -- one entry per row of the Conditions table in
     `0540_Conditions_and_Recovery.md`, plus Dying (0540 treats it as a Condition
     in prose and recovery but gives it no table row -- plan CQ9, a CRB doc fix).
     Gear's older Conditions table disagrees with 0540 in five places (plan CQ8);
     0540 is the one this follows. `effect`/`recovery` are display text; `short`
     is the chip label. The engine computes ONLY the structured hooks below, and
     everything else stays text on the chip (Decision 95):
       painLevels        adds to Pain Level before the 0-3 clamp (Agonized)
       rollPenalty       flat, applied to every Skill Check total and nothing
                         else; different ones stack to `penaltyStacking.cap`
       rollPenaltyWhen   conditional -- shown beside the totals, never summed
       attackDefense     shown on the Combat lines, never summed (the CRB
                         states it for attack/defense, not every check)
       helpless          "any attack roll of 2 or better hits" banner
       ongoing           { hp, per } fixed, or { source: true } entered at Turn
                         Reset -- ticked by Engine.resolveReset (Decision 100)
       location          needs a body part from `bodyLocations` -- Injured and
                         Maimed only (Decision 98)
       counter           { max, label, atMax } -- Dying's Death Marks
     Adding a condition is a data edit with zero app changes. */
  "conditionRules": {
    "noStacking": "You have it or you don't. A Condition doesn't stack with itself, but different Conditions stack with each other.",
    "helpless": "Helpless — you can't move or react. Any attack roll of 2 or better hits you.",
    "painClamp": "Pain Level never goes below 0 or above 3.",
    "rollPenalty": {
      "text": "A Condition's penalty comes off Skill Checks only. It doesn't cost Essence dice or Breaker percentage."
    },
    "penaltyStacking": {
      "cap": -8,
      "text": "Different Conditions stack. All the penalties on one roll together (Conditions, range, cover, visibility) never go past −8."
    }
  },
  "bodyLocations": [
    { "id": "head",      "name": "Head" },
    { "id": "torso",     "name": "Torso" },
    { "id": "right-arm", "name": "Right Arm" },
    { "id": "left-arm",  "name": "Left Arm" },
    { "id": "right-leg", "name": "Right Leg" },
    { "id": "left-leg",  "name": "Left Leg" }
  ],

  /* DAMAGE -- what a hit is made of, read by Engine.resolveHit() (combat plan
     Session 3, Decision 99). `damageTypes` are Gear's six types plus the
     three the Book of Known Spells names (Decision 143): Elemental, Spirit and
     Aether, each `magical`, which spells' `damageType` ids match. `resClass`
     decides whether RES answers -- base armor is Kinetic, Ablative Plating
     adds Energy, and each Warding adds its own kind.
     `inflicts` are the Conditions a type CAN cause (offered in the hit
     dialog, never forced); `always` are the ones Gear says it always causes
     (pre-ticked, still the player's call). Electric and Burning are Energy
     by Deighton's ruling (Decision 219). `damageCategories` is Gear's
     Regular/Withering/Massive, and each says how it resolves:
     `bypassesArmor` (skip PROT/RES, strip Durability, remove Health Levels by
     `damageRules.massive`), `recordsWithering` (what gets through can't
     regenerate), `inflicts` (Conditions the category adds to the type's --
     Injured/Maimed only on Massive, CQ5). `damageRules` holds 0530/0540's
     Massive, Shock, At Zero and Dying numbers. */
  "damageTypes": [
    { "id": "blade",     "name": "Blade",     "resClass": "kinetic", "description": "Cutting and piercing: knives, swords, claws, monomolecular edges. Can cause Bleeding. Precision strikes risk deeper tissue damage.", "bookSource": "0460 Gear, Damage Types", "inflicts": ["bleeding"] },
    { "id": "blunt",     "name": "Blunt",     "resClass": "kinetic", "description": "Impact force: fists, clubs, bludgeons, pressure waves. Can cause Stunned and Disoriented. At extremes, Unconscious.", "bookSource": "0460 Gear, Damage Types", "inflicts": ["stunned", "disoriented", "unconscious"] },
    { "id": "ballistic", "name": "Ballistic", "resClass": "kinetic", "description": "High-velocity projectiles: firearms of all categories. Can cause Bleeding, similar to Blade at range. Standard ballistic fire does not risk Maimed or Injured — that threshold belongs to Massive.", "bookSource": "0460 Gear, Damage Types", "inflicts": ["bleeding"] },
    { "id": "electric",  "name": "Electric",  "resClass": "energy", "description": "Conducted or directed electrical charge: shock weapons, charge cells, taser discharge. Can cause Stunned/Shocked and Paralyzed. Against targets with significant cyberware, Electric damage may disrupt integrated systems beyond the physical hit — treat as an EMP interaction at the GM's discretion.", "bookSource": "0460 Gear, Damage Types",  "inflicts": ["stunned", "shocked", "paralyzed"] },
    { "id": "energy",    "name": "Energy",    "resClass": "energy", "description": "Directed energy discharge: lasers, plasma, particle beams. Can cause Agonized. Energy wounds are burns and disfigurements — they hurt at a different register than impact or blade wounds, and the pain compounds any subsequent action.", "bookSource": "0460 Gear, Damage Types",  "inflicts": ["agonized"] },
    { "id": "burning",   "name": "Burning",   "resClass": "energy", "description": "Sustained fire damage: flamethrowers, incendiary rounds, plasma bleed. Always causes Agonized and applies ongoing damage each round until the fire is extinguished or the source is removed. Burning stacks with Energy damage when both are present.", "bookSource": "0460 Gear, Damage Types",  "inflicts": ["agonized", "burning"], "always": ["agonized", "burning"] },
    { "id": "elemental", "name": "Elemental", "resClass": "elemental", "magical": true, "flagged": true, "flagNote": "F52: what Elemental damage is. 0480 names it in the Warding rows and the Backlash table and never says. Deighton's.", "playerNote": "The book doesn't say yet what this damage is.", "inflicts": [] },
    { "id": "spirit",    "name": "Spirit",    "resClass": "spirit",    "magical": true, "flagged": true, "flagNote": "F53: what Spirit damage is. 0480 names it in the Warding rows and the Backlash table and never says. Deighton's.", "playerNote": "The book doesn't say yet what this damage is.", "inflicts": [] },
    { "id": "aether",    "name": "Aether",    "resClass": "aether",    "magical": true, "flagged": true, "flagNote": "F54: what Aether damage is. 0480 names it in the Warding rows and the Backlash table and never says. Deighton's.", "playerNote": "The book doesn't say yet what this damage is.", "inflicts": [] }
  ],
  "damageCategories": [
    { "id": "regular",   "name": "Regular",   "text": "The everyday kind. Armor answers, and what gets through heals the usual ways." },
    { "id": "withering", "name": "Withering", "recordsWithering": true, "text": "Armor answers as normal. What gets through won't regenerate. It heals only with rest and medicine, once you're clear of the source." },
    { "id": "massive",   "name": "Massive",   "bypassesArmor": true, "inflicts": ["injured", "maimed"],
      "text": "Siege weapons, vehicle guns, grenades and other explosives. Skips PROT and RES, strips Durability equal to the damage, and takes Health Levels away outright." }
  ],
  /* MOVEMENT (Decision 226) -- 0530 Movement. Each pace is MOB × `times`, with
     `attack` its penalty to attacks made while moving. `jump` is read from
     one pace's value, divided and rounded down (Deighton, Q23); a `movement`
     grant that carries `while` doubles named paces and is listed beside these,
     never summed in. `unit` is what MOB's number counts (Ken, PQ6). The quick
     reference's Movement table is text, and a test keeps the two agreeing. */
  "movementRules": {
    "stat": "MOB",
    "paces": [
      { "id": "walk",   "name": "Walk",   "times": 1, "attack": 0 },
      { "id": "run",    "name": "Run",    "times": 3, "attack": -1 },
      { "id": "sprint", "name": "Sprint", "times": 6, "attack": -3 }
    ],
    "jump": { "name": "Jump", "from": "sprint", "divideBy": 4 },
    "unit": "m"
  },
  /* SM5 (Decision 396): how a character answers an attack, for the encounter panel. `skill` rolls that skill's check,
     `weapons` gives a Parry for each carried weapon in those categories, `roll` is an Essence Check (Decision 390). */
  "defenseRules": {
    "actions": [
      { "id": "dodge", "name": "Dodge", "skill": "dodge" },
      { "id": "parry", "name": "Parry", "weapons": ["melee", "martialArts"], "noneText": "no weapon to Parry with" },
      { "id": "scramble", "name": "Scramble", "roll": { "stat": "MOB", "tn": 8, "th": 2, "pain": true } }
    ],
    "helplessText": "You can't defend while you're {names}."
  },

  "damageRules": {
    "massive": {
      "damagePerLevel": 10,
      "extraLevelWhenArmorGone": 1,
      "text": "Massive strips Durability equal to the damage and removes 1 Health Level per 10 points of it, plus one more if the armor ends at 0 or there was none. Those Levels are gone, not emptied. Rest and chems don't bring them back. It takes Focused Healing and a replacement: a prosthetic, or something stranger."
    },
    "shock": {
      "fractionOfMaxLevels": 0.5,
      "check": "BOD Essence Check TN 8 TH 2",
      "roll": { "stat": "BOD", "tn": 8, "th": 2, "pain": true },
      "onFail": ["unconscious", "prone"],
      "text": "That hit took half your Health Levels or more. Fail and you're Unconscious and Prone until the start of your next turn."
    },
    "atZero": {
      "check": "WILL Essence Check TN 8 TH 2",
      "roll": { "stat": "WILL", "tn": 8, "th": 2, "pain": false },
      "onPass": ["unconscious", "prone"],
      "onFail": ["dying"],
      "text": "Your last Health Level is gone. Pain doesn't apply to this check. Pass and you're Unconscious and Prone. Fail and you're Dying.",
      "freePass": { "advantage": "nine-lives", "text": "Nine Lives can pass this check for you without a roll." }
    },
    "whileDying": {
      "condition": "dying",
      "text": "Damage while Dying is an automatic Death Mark.",
      "resetCheck": "WILL Essence Check TN 8 TH 2",
      "resetRoll": { "stat": "WILL", "tn": 8, "th": 2, "pain": false },
      "resetText": "You're Dying. Make the check at every Reset, and Pain doesn't apply to it. Fail and it's a Death Mark. Pass and you've bought the round, nothing more. Each source that ticks is a Death Mark too."
    }
  },

  /* SANITY -- 0540's SAN Breaker Check, "Where your Head Sits" and 0550's Sanity recovery (W134, O1). The sheet never
     rolls the d%: it shows the target, takes the loss and the Condition by severity, and says which band applies.
     A band's Minor Insanity is shown and never held, so it doesn't lower Maximum SAN (0540). */
  "sanityRules": {
    "breakerText": "Roll d% at or under your Current SAN. Hold, and nothing is lost. Break, and you lose SAN by severity and take a Condition for the rest of the scene.",
    "severities": [
      { "id": "minor", "name": "Minor", "loss": 5, "conditions": ["disoriented"], "example": "A corpse in the wrong place; a Mark revealed; a Zombie getting back up." },
      { "id": "major", "name": "Major", "loss": 10, "conditions": ["frightened"], "noSource": ["disoriented"], "example": "A friend's body; a Ghoul feeding; a Fledgling frenzying on someone it knows." },
      { "id": "severe", "name": "Severe", "loss": 20, "conditions": ["stunned", "frightened"], "stunNote": "1 round", "example": "Something coming through a Gate; the attention of a Court-level power." }
    ],
    "onceText": "The same horror asks once a scene, and usually only the first time you meet it.",
    "isolationText": "Alone too long, it's a Minor check, once a week.",
    "chargeText": "Charging a spell? A break loses the charge, the same as taking a hit.",
    "floorText": "SAN never drops below 10%. On the floor, a break moves nothing: you and your GM decide together what comes next.",
    "bands": [
      { "from": 40, "to": 49, "text": "−1 to WILL Essence checks against fear." },
      { "from": 30, "to": 39, "text": "−1 to all WILL Essence checks." },
      { "from": 20, "to": 29, "text": "−1 to all WILL Essence checks, and Minor Insanity, rank 1.", "minorInsanity": 1 },
      { "from": 10, "to": 19, "text": "−2 to all WILL Essence checks, and Minor Insanity, rank 2.", "minorInsanity": 2 }
    ],
    "minorInsanityText": "Minor Insanity works as the Disadvantage: you and your GM work out the trait. This kind doesn't lower your SAN, and it lifts when you climb back out.",
    "recovery": {
      "perDay": 5,
      "vrMultiplier": 2,
      "gear": "mindscape-visor",
      "text": "Uninterrupted rest or meditation brings back 5% SAN a day, never above your Maximum SAN.",
      "vrText": "VR therapy doubles the daily rate."
    }
  },

  /* RECOVERY -- Natural and Focused Healing from 0550 Downtime and 0540's
     "Getting Back on your Feet" (combat plan Session 4, Decision 100). The
     app never rolls and never decides a GM's call: Natural Healing proposes
     BOD per day and the player can change the number (the GM may halve it for
     pushing on); Focused Healing takes what the care restored. `clears` are
     the Conditions Focused Healing ends (0550 says Injured needs it; 0540's
     table also allows a week of downtime -- plan CQ13, a CRB doc fix). Massive levels come back only
     here, and only with a replacement (Decision 98, CQ6). */
  /* NCI CLASSES -- 0470's NCI Tiers table, one row a class (Decision 347). A body takes one NCI, and a character's NCI
     row names one of these by `class`. `ems`, `aux`, `firewall` and `nsb` (a percentage) are what the NCI gives;
     `sanCost` and `cost` (Çredits) are its price. Read by Engine.nci. A test checks every number against the mirror. */
  "nciClasses": [
    { "id": "class-i",   "name": "Class I",   "models": "Commercial / Duty-Issue",         "ems": 1, "aux": 1, "firewall": 1, "nsb": 5,  "sanCost": 2, "cost": 1000 },
    { "id": "class-ii",  "name": "Class II",  "models": "Raptor Z4",                       "ems": 2, "aux": 2, "firewall": 2, "nsb": 10, "sanCost": 2, "cost": 2500 },
    { "id": "class-iii", "name": "Class III", "models": "Xenith DS, KoreSpark Series III", "ems": 3, "aux": 3, "firewall": 3, "nsb": 15, "sanCost": 3, "cost": 5500 },
    { "id": "class-iv",  "name": "Class IV",  "models": "Whitehawk G7, Slipstream X5",     "ems": 4, "aux": 4, "firewall": 4, "nsb": 20, "sanCost": 3, "cost": 8500 },
    { "id": "class-v",   "name": "Class V",   "models": "MinMax Turbo, X-127 Viper",       "ems": 5, "aux": 5, "firewall": 5, "nsb": 25, "sanCost": 4, "cost": 11000 }
  ],
  /* CYBERWARE -- the Body Shop, one entry a part (Decision 357). A character's chrome row stores the id and what install chose (side,
     Frame, a rolled SAN, restorative, shop); everything here is read through Engine's one resolver, so a change to a number is
     a data edit that reaches every saved character. `category` is a cyberwareRules category id and `location` a `locations` id.
     `fits` names the catalog Frames an in-Frame part goes in (a custom Frame matches by location); a Mod or Feature with none
     sits on the body at its `location`. `energy` is the draw, `draws` "use" bills each use and is otherwise
     sustained; `san` is a number or a die ("1d6") rolled at install. `max` is how many one place takes; 1 when absent. `grants` use the types in
     cyberwareRules.grantTypes; `attack` is weapon-shaped (a `kind` makes it a natural line on Main, Decision 358). The `effect`
     is what the part does, in words; a flagged part's `flagNote` is for the maintainers and its `playerNote` is what a player reads.
     Source: docs/reference/cyberware-gear-v2.tsv (Gear v2, with the synthesis's ten), checked by tests/engine.test.mjs. */
  "cyberware": [
    { "id": "cyber-oculus", "name": "Cyber Oculus", "category": "frame", "location": "head", "energy": 0, "san": "1d6", "cost": 2700, "effect": "Eye replacement. Holds any Mods or Features that fit." },
    { "id": "hyper-sonix", "name": "Hyper Sonix", "category": "frame", "location": "head", "energy": 0, "san": "1d6", "cost": 3800, "effect": "Inner-ear replacement. Holds any Mods or Features that fit." },
    { "id": "flash-breaker", "name": "Flash Breaker", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 0, "san": 1, "cost": 2800, "effect": "Ignore Daze and Blindness from visual sources.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "high-rez-upscaler", "name": "High-Rez / Upscaler", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 0, "san": 1, "cost": 1250, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 3, "whenText": "to see, at 50 m"}], "effect": "+3 Awareness to see, at 50 m.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "hud-marquee", "name": "HUD / Marquee", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 0, "san": 2, "cost": 550, "grants": [{"type": "checkMod", "skills": ["cybernetics"], "amount": 2, "whenText": "on your own chrome"}], "effect": "+2 Cybernetics on your own chrome. Shows LINK and system data." },
    { "id": "infrared-uv", "name": "Infrared / UV", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 1200, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 2, "whenText": "to see in the dark"}], "effect": "+2 Visual Awareness in the dark while active." },
    { "id": "navigation", "name": "Navigation", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 0, "san": 1, "cost": 900, "grants": [{"type": "checkMod", "skills": ["survival", "tracking"], "amount": 2}], "effect": "+2 Survival and Tracking.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "snapshot", "name": "Snapshot", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 0, "san": 1, "cost": 400, "effect": "Take and download photos.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "targeting-reticle-weapon-link", "name": "Targeting Reticle / Weapon Link", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 2000, "effect": "+2 Aimed, +1 Burst while linked to a weapon." },
    { "id": "telescopics", "name": "Telescopics", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 1800, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 5, "whenText": "to see, up to 10x zoom"}], "effect": "+5 Awareness to see, with up to 10x zoom.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "thermal", "name": "Thermal", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 1500, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 2, "whenText": "to see in smoke, fog or the dark"}], "effect": "+2 Awareness to see in smoke, fog or the dark.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "video-comms-recording", "name": "Video Comms / Recording", "category": "feature", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 975, "effect": "Video calls. Record video." },
    { "id": "audio-trace", "name": "Audio Trace", "category": "feature", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 1, "cost": 1200, "grants": [{"type": "checkMod", "skills": ["tracking"], "amount": 2, "whenText": "against audio sources"}], "effect": "+2 Tracking vs audio sources." },
    { "id": "high-def-hyper-range-audio", "name": "High-Def / Hyper-Range Audio", "category": "mod", "location": "head", "fits": ["hyper-sonix"], "energy": 1, "san": 1, "cost": 920, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 3, "whenText": "to hear, out to 100 m"}], "effect": "+3 Audio Awareness, range 100 m.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "isolator", "name": "Isolator", "category": "feature", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 1, "cost": 800, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 2, "whenText": "to hear"}], "effect": "+2 Audio Awareness." },
    { "id": "radio-transceiver", "name": "Radio Transceiver", "category": "mod", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 2, "cost": 450, "effect": "Radio comms, 1 mile." },
    { "id": "thunder-plugs-sonicap", "name": "Thunder Plugs / SoniCap", "category": "feature", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 1, "cost": 1300, "effect": "Ignore Daze and Stun from audio sources.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "u-commlink", "name": "U-Commlink", "category": "feature", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 2, "cost": 550, "effect": "Audio, text and video calls, encrypted." },
    { "id": "voice-stress-analyzer", "name": "Voice Stress Analyzer", "category": "feature", "location": "head", "fits": ["hyper-sonix"], "energy": 0, "san": 1, "cost": 1400, "grants": [{"type": "checkMod", "skills": ["intuition"], "amount": 3, "whenText": "to detect lies"}], "effect": "+3 Intuition to detect lies.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "ad-hoc-override", "name": "Ad Hoc Override", "category": "feature", "location": "head", "fits": ["cyber-oculus", "hyper-sonix"], "energy": 0, "san": 2, "cost": 2500, "effect": "Hijack 3, 10-15 m wireless.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "data-spike", "name": "Data Spike", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 3800, "grants": [{"type": "checkMod", "skills": ["interface"], "amount": 3, "whenText": "on a terminal or device you touch"}], "effect": "+3 Interface on a terminal or device you touch. No Hijack." },
    { "id": "geo-tracker", "name": "Geo-Tracker", "category": "implant", "location": "head", "energy": 0, "san": 2, "cost": 950, "effect": "Track self and allies; IFF." },
    { "id": "medical-diagnostic-tool", "name": "Medical Diagnostic Tool", "category": "feature", "location": "head", "fits": ["cyber-oculus", "hyper-sonix"], "energy": 0, "san": 2, "cost": 2200, "grants": [{"type": "checkMod", "skills": ["medical"], "amount": 2, "whenText": "on others"}, {"type": "checkMod", "skills": ["medical"], "amount": 3, "whenText": "on yourself"}], "effect": "+2 Medical on others, +3 on yourself." },
    { "id": "signal-sourcing", "name": "Signal Sourcing", "category": "feature", "location": "head", "fits": ["cyber-oculus", "hyper-sonix"], "energy": 0, "san": 2, "cost": 1000, "grants": [{"type": "checkMod", "skills": ["tracking"], "amount": 5, "whenText": "on signals only"}], "effect": "+5 Tracking, on signals only." },
    { "id": "smart-link", "name": "SMART Link", "category": "implant", "location": "head", "energy": 1, "san": 2, "cost": 3000, "effect": "A link to a smartgun.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "stem-port", "name": "STEM Port", "category": "implant", "location": "head", "energy": 0, "san": 3, "cost": 3400, "effect": "Full-immersion LINK jack." },
    { "id": "threat-assessment", "name": "Threat Assessment", "category": "feature", "location": "head", "fits": ["cyber-oculus", "hyper-sonix"], "energy": 1, "san": 2, "cost": 3500, "grants": [{"type": "checkMod", "skills": ["combat-sense"], "amount": 2}], "effect": "+2 Combat Sense; spots concealed weapons." },
    { "id": "visual-overlay", "name": "Visual Overlay", "category": "feature", "location": "head", "fits": ["cyber-oculus", "hyper-sonix"], "energy": 0, "san": 2, "cost": 800, "effect": "AR view of signals and wireless data." },
    { "id": "bioceramic-dermal-plating", "name": "Bioceramic Dermal Plating", "category": "upgrade", "location": "torso", "energy": 0, "san": 2, "cost": 8800, "grants": [{"type": "naturalArmor", "plus": 1}], "effect": "+1 Natural Armor." },
    { "id": "bug-catcher", "name": "Bug Catcher", "category": "implant", "location": "torso", "energy": 0, "san": 1, "cost": 850, "effect": "Detect active bugs within 10 m." },
    { "id": "chem-dock", "name": "Chem Dock", "category": "implant", "location": "torso", "energy": 0, "san": 1, "cost": 5600, "effect": "Holds 4 chem cartridges." },
    { "id": "internal-compartment", "name": "Internal Compartment", "category": "mod", "location": "torso", "energy": 0, "san": 2, "cost": 150, "effect": "A sealed pocket in a limb Frame.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "mag-holster", "name": "Mag Holster", "category": "mod", "location": "torso", "energy": 0, "san": 2, "cost": 500, "effect": "Magnetic weapon holster." },
    { "id": "snap-holster", "name": "Snap Holster", "category": "mod", "location": "torso", "energy": 0, "san": 1, "cost": 95, "effect": "Draw weapon as a Free Action." },
    { "id": "nanofactory", "name": "NanoFactory", "category": "implant", "location": "torso", "energy": 3, "san": 1, "cost": 11600, "effect": "Regen +5 HP a round while on, for up to 20 rounds. Each round used takes 10 minutes to recover." },
    { "id": "nano-surgical-factory", "name": "Nano Surgical Factory", "category": "implant", "location": "torso", "energy": 0, "san": 1, "cost": 2750, "effect": "Heal 1 Health Level, then Regen 5 HP a round for 3 rounds. 4 doses.", "timer": { "rounds": 3, "heal": 5, "first": { "hl": 1 }, "text": "5 HP a round." } },
    { "id": "pain-inhibitor", "name": "Pain Inhibitor", "category": "implant", "location": "torso", "energy": 2, "san": 2, "cost": 4500, "grants": [{"type": "painIgnore", "perRank": 2}], "effect": "Ignore 2 Pain Levels while active." },
    { "id": "power-gills", "name": "Power Gills", "category": "upgrade", "location": "torso", "energy": 0, "san": 3, "cost": 6000, "effect": "Breathe underwater." },
    { "id": "proxy-jammer", "name": "Proxy Jammer", "category": "mod", "location": "torso", "energy": 2, "san": 1, "cost": 2800, "effect": "Jam signals at 20 m.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "pulse-shielding", "name": "Pulse Shielding", "category": "mod", "location": "torso", "energy": 0, "san": 1, "cost": 6700, "effect": "+30% against EMP.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "u-dock", "name": "U-Dock", "category": "mod", "location": "torso", "energy": 0, "san": 2, "cost": 2000, "effect": "Dock a U-Comm into a limb." },
    { "id": "weapon-mount", "name": "Weapon Mount", "category": "mod", "location": "torso", "energy": 0, "san": 2, "cost": 700, "effect": "A shoulder or back mount for heavy weapons." },
    { "id": "detox-bioscrubbers", "name": "DeTox Bioscrubbers", "category": "upgrade", "location": "torso", "energy": 0, "san": 2, "cost": 9500, "effect": "Immune to natural toxins.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one; F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it. The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "arm-hand-replacement", "name": "Arm / Hand Replacement", "category": "frame", "location": "arm", "energy": 0, "san": "1d6", "cost": 12000, "effect": "Holds any Mods or Features that fit." },
    { "id": "hand-replacement", "name": "Hand Replacement", "category": "frame", "location": "hand", "energy": 0, "san": "1d6", "cost": 4200, "effect": "Holds any Mods or Features that fit." },
    { "id": "leg-foot-replacement", "name": "Leg / Foot Replacement", "category": "frame", "location": "leg", "energy": 0, "san": "1d6", "cost": 16500, "effect": "Holds any Mods or Features that fit." },
    { "id": "foot-replacement", "name": "Foot Replacement", "category": "frame", "location": "foot", "energy": 0, "san": "1d6", "cost": 4000, "effect": "Holds any Mods or Features that fit." },
    { "id": "cyber-torch", "name": "Cyber Torch", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 800, "effect": "Cut 1 ft of 1-inch metal per round." },
    { "id": "grapple-lock", "name": "Grapple Lock", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 640, "effect": "A 100 m cable that holds 1,500 lb. +1 ACC when aimed." },
    { "id": "hand-saw", "name": "Hand Saw", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 700, "effect": "Powered saw, 4 inches." },
    { "id": "holo-emitters", "name": "Holo Emitters", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 800, "effect": "1 m hologram." },
    { "id": "jolt-fist", "name": "Jolt-Fist", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 2, "draws": "use", "san": 2, "cost": 1150, "attack": {"kind": "fist", "damage": "BOD+3", "damageType": "Electric", "tags": ["Stunning"]}, "effect": "BOD+3 Electric damage, Stunning. On a hit the charge can stun the target.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "knuckle-studs", "name": "Knuckle Studs", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 200, "attack": {"kind": "fist", "damage": "BOD+3", "damageType": "Blunt"}, "effect": "BOD+3 damage." },
    { "id": "micro-missile-pod", "name": "Micro Missile Pod", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 3, "draws": "use", "san": 2, "cost": 4500, "attack": {"damage": 10, "acc": 2, "rof": "S/B", "capacity": 6, "tags": ["Blast"]}, "effect": "10 per missile, +2 ACC on Single, S/B (burst of 3 = one shot), 6 per pod. 3 Energy per shot or burst.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop; F63: the book names no Skill for this ranged chrome weapon. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them. Your GM says which Skill fires it." },
    { "id": "monowhip", "name": "MonoWhip", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 2, "draws": "use", "san": 2, "cost": 2200, "attack": {"skill": "melee", "damage": "BOD+8", "damageType": "Energy", "reach": "2m", "tags": ["AP"]}, "effect": "BOD+8 Energy damage, AP, grapples, Reach 2 m. 2 Energy per strike." },
    { "id": "nimbus-laz-cannon", "name": "Nimbus Laz Cannon", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 3, "draws": "use", "san": 2, "cost": 8900, "attack": {"damage": 9, "damageType": "Energy", "acc": 2, "range": "50m", "rof": "S/B", "tags": ["No Recoil"]}, "effect": "9 Energy damage, ACC +2, S/B, No Recoil (ACC applies to bursts), 50 m. 3 Energy per shot or burst.", "flagged": true, "flagNote": "F63: the book names no Skill for this ranged chrome weapon. Gear v2 (Dec 19).", "playerNote": "Your GM says which Skill fires it." },
    { "id": "omni-joint", "name": "Omni-Joint", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 2500, "effect": "Joints that bend any direction.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "omni-tool-unitools", "name": "Omni-Tool / Unitools", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 1600, "grants": [{"type": "checkMod", "skills": ["basic-tech"], "amount": 4}], "effect": "+4 Basic Tech.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "plasma-ejector", "name": "Plasma Ejector", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 5, "draws": "use", "san": 3, "cost": 10150, "attack": {"damage": 12, "damageType": "Energy", "acc": 1, "range": "50m", "rof": "S/B", "tags": ["Burning"]}, "effect": "12 Energy damage, Burning, ACC +1, S/B (burst = one 3-round packet), 50 m. 5 Energy per shot or burst.", "flagged": true, "flagNote": "F63: the book names no Skill for this ranged chrome weapon. Gear v2 (Dec 19).", "playerNote": "Your GM says which Skill fires it." },
    { "id": "polymorphic-grips", "name": "Polymorphic Grips", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement", "leg-foot-replacement", "foot-replacement"], "energy": 0, "san": 3, "cost": 4400, "effect": "Adhere to surfaces; can't be disarmed. Also Soles." },
    { "id": "popshot-attachment", "name": "PopShot Attachment", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 3, "cost": 2800, "attack": {"damage": 9, "damageType": "Ballistic", "acc": 1, "range": "40m", "rof": "S/B", "capacity": 6}, "effect": "9 damage, ACC +1, S/B, 40 m, 6 shells.", "flagged": true, "flagNote": "F63: the book names no Skill for this ranged chrome weapon. Gear v2 (Dec 19).", "playerNote": "Your GM says which Skill fires it." },
    { "id": "power-grips", "name": "Power Grips", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 1100, "effect": "1,000 lb grip." },
    { "id": "punch-spike", "name": "Punch Spike", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 1800, "attack": {"kind": "fist", "damage": "BOD+5", "damageType": "Blunt", "tags": ["AP"]}, "effect": "BOD+5 damage, AP." },
    { "id": "stunner", "name": "Stunner", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 2, "draws": "use", "san": 2, "cost": 850, "effect": "On a hit: BOD check at TN 9, TH 2, or the target is Dazed for 1d4 rounds." },
    { "id": "talons", "name": "Talons", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 2300, "attack": {"kind": "claw", "damage": "BOD+5", "damageType": "Blade", "acc": 1, "tags": ["AP"]}, "effect": "BOD+5 Blade, AP, +1 ACC." },
    { "id": "thrusters", "name": "Thrusters", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "draws": "use", "san": 2, "cost": 3500, "grants": [{"type": "checkMod", "skills": ["acrobatics"], "amount": 2, "whenText": "in the air"}], "attack": {"kind": "fist", "damage": "BOD+4", "damageType": "Blunt"}, "effect": "BOD+4 damage, +2 Acrobatics in the air. 1 Energy per strike.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "touch-analysis-scanner", "name": "Touch Analysis Scanner", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 1, "san": 2, "cost": 4000, "grants": [{"type": "checkMod", "skills": ["basic-tech", "engineering"], "amount": 4, "whenText": "on a scanned object"}], "effect": "+4 Basic Tech and Engineering on a scanned object." },
    { "id": "triclaws", "name": "TriClaws", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 0, "san": 2, "cost": 8200, "attack": {"kind": "claw", "damage": "BOD+6", "damageType": "Blade", "tags": ["AP"]}, "effect": "BOD+6 damage, AP.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "wrist-rockets", "name": "Wrist Rockets", "category": "mod", "location": "arm", "fits": ["arm-hand-replacement", "hand-replacement"], "energy": 3, "draws": "use", "san": 2, "cost": 2600, "attack": {"damage": 10, "radius": "2m", "range": "60m", "rof": "1-5", "capacity": 5, "tags": ["Blast"]}, "effect": "10 damage, 2 m radius, RoF 1-5, 60 m, 5 rockets.", "flagged": true, "flagNote": "F63: the book names no Skill for this ranged chrome weapon. Gear v2 (Dec 19).", "playerNote": "Your GM says which Skill fires it." },
    { "id": "ankle-heel-spikes", "name": "Ankle / Heel Spikes", "category": "mod", "location": "leg", "fits": ["leg-foot-replacement", "foot-replacement"], "energy": 0, "san": 2, "cost": 700, "effect": "BOD+3 damage, AP." },
    { "id": "jumpjet-suite", "name": "JumpJet Suite", "category": "mod", "location": "leg", "fits": ["leg-foot-replacement", "foot-replacement"], "energy": 2, "draws": "use", "san": 2, "cost": 3800, "grants": [{"type": "checkMod", "skills": ["acrobatics"], "amount": 5, "whenText": "in the air"}], "effect": "+30 m jump, +5 Acrobatics air." },
    { "id": "knee-spikes", "name": "Knee Spikes", "category": "mod", "location": "leg", "fits": ["leg-foot-replacement", "foot-replacement"], "energy": 0, "san": 2, "cost": 1200, "effect": "BOD+5 damage, AP." },
    { "id": "roadrunners-speed-booster", "name": "Roadrunners / Speed Booster", "category": "mod", "location": "leg", "fits": ["leg-foot-replacement", "foot-replacement"], "energy": 3, "san": 2, "cost": 5500, "effect": "Sprint at 30 mph, with both legs." },
    { "id": "tremor-sensors", "name": "Tremor Sensors", "category": "implant", "location": "leg", "energy": 0, "san": 2, "cost": 1200, "effect": "Detect ground movement 100 m.", "flagged": true, "flagNote": "F61: the book's two worksheet tabs disagree on this part, so the sheet shows one. Gear v2 (Dec 19).", "playerNote": "Two of the book's tables disagree about this part. The number here is one of them. Your GM may change it." },
    { "id": "bone-lattice", "name": "Bone Lattice", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 13100, "effect": "Ignore limb loss from Massive Damage." },
    { "id": "cloaking", "name": "Cloaking", "category": "upgrade", "location": "full", "energy": 2, "san": 2, "cost": 9000, "effect": "Hides your cyber and energy signature. 20% sensor detection.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "counter-strike-suite", "name": "Counter Strike Suite", "category": "upgrade", "location": "full", "energy": 3, "san": 3, "cost": 12000, "effect": "+6 ACC against incoming missiles and explosives.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "em-shield", "name": "EM-Shield", "category": "upgrade", "location": "full", "energy": 1, "draws": "use", "san": 2, "cost": 14000, "effect": "Absorbs 6 Kinetic and 3 Energy damage per 1 Energy spent.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "emd-module", "name": "EMD Module", "category": "implant", "location": "full", "energy": 0, "san": 2, "cost": 7500, "effect": "+1 auto Hit on Death saves below 0 HP.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "exo-reinforcement", "name": "Exo-Reinforcement", "category": "mod", "location": "full", "energy": 0, "san": 2, "cost": 3200, "effect": "+2 armor to cyber limbs, to a maximum of +6." },
    { "id": "flexsteel-skin", "name": "FlexSteel Skin", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 7500, "max": 3, "grants": [{"type": "naturalArmor", "plus": 1}], "effect": "+1 Natural Armor per install, max 3." },
    { "id": "genesis-nanomesh", "name": "Genesis NanoMesh", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 15000, "grants": [{"type": "naturalArmor", "plus": 1}], "effect": "+1 Natural Armor, 3x healing." },
    { "id": "grounding-net", "name": "Grounding Net", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 6500, "effect": "Ignore electric damage and stun." },
    { "id": "gyro-stabilizers", "name": "Gyro Stabilizers", "category": "upgrade", "location": "full", "energy": 0, "san": 1, "cost": 8700, "grants": [{"type": "takeX", "skills": ["acrobatics"], "x": 8}], "effect": "Take 8 Acrobatics; +2 auto Hits REF vs balance." },
    { "id": "muscle-fiber-reinforcement", "name": "Muscle Fiber Reinforcement", "category": "upgrade", "location": "full", "energy": 0, "san": 3, "cost": 18100, "grants": [{"type": "stat", "stat": "BOD", "plus": 3}], "effect": "+3 BOD, +1 auto Hit BOD Essence." },
    { "id": "optic-camouflage", "name": "Optic Camouflage", "category": "upgrade", "location": "full", "energy": 3, "san": 3, "cost": 15000, "grants": [{"type": "checkMod", "skills": ["stealth"], "amount": 4, "whenText": "to stay visually hidden"}], "effect": "+4 Stealth to stay visually hidden.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "power-feedback", "name": "Power Feedback", "category": "implant", "location": "full", "energy": 2, "san": 2, "cost": 6000, "effect": "+2 Firewall. A held defense forces a System Failure on the hijacker.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "quicksilver-skin", "name": "Quicksilver Skin", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 8000, "grants": [{"type": "naturalArmor", "plus": 3, "while": "for 5 minutes"}], "effect": "+3 Natural Armor for 5 minutes." },
    { "id": "snap-reflexes", "name": "Snap Reflexes", "category": "upgrade", "location": "full", "energy": 0, "san": 2, "cost": 20700, "grants": [{"type": "stat", "stat": "REF", "plus": 3}], "effect": "+3 REF, +1 auto Hit REF Essence." },
    { "id": "structural-integrity-reinforcement", "name": "Structural Integrity Reinforcement", "category": "mod", "location": "full", "energy": 0, "san": 2, "cost": 1000, "effect": "+3 armor to replacements." },
    { "id": "cyber-light", "name": "Cyber Light", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 275, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 1, "whenText": "to see in the dark"}], "effect": "750-lumen light; +1 Visual Awareness in dark.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "night-vision", "name": "Night Vision", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 1, "san": 2, "cost": 600, "effect": "Ignore natural darkness.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." },
    { "id": "spectral-vision", "name": "Spectral Vision", "category": "mod", "location": "head", "fits": ["cyber-oculus"], "energy": 2, "san": 2, "cost": 4300, "grants": [{"type": "checkMod", "skills": ["awareness"], "amount": 1, "whenText": "to see"}], "effect": "Thermal + IR + UV; +1 Visual Awareness.", "flagged": true, "flagNote": "F62: this part's numbers are the team's fill-in, or it isn't in the book's Body Shop. Gear v2 (Dec 19).", "playerNote": "The book hasn't set all of this part's numbers yet. Your GM may change them." }
  ],
  /* CYBERWARE RULES -- how chrome is installed (Decision 347; 0470's Categories, Body Locations and Integration).
     `categories`: each part is one; `window` is the sessions of Integration it begins with, `holdsMods` marks the
     Frame (it takes any number of Mods that fit), `inFrame` marks a Mod or a Feature (it sits in a Frame and takes no Integration).
     `nciWindow` is the NCI's; `chopshop.window` is added at a chopshop. `locations`: `sided` ones take left or
     right; `partOf` names the place a hand or foot shares (an arm and its hand on one side are one place). `tolPanel` is the Tolerance
     tracker a character with a working NCI has when its archetype declares none
     (Decision 348): the same `tol-spent` count, with no `overMax`, so past zero opens no Cascade.
     `systemFailure` is 0470's System Failure Table, row for row (Decision 352): `min`/`max` its d% range, `rounds` or `roundsDie` how
     long it lasts, `condition` the Condition it adds, `offline` what it takes offline (`limb` or `sensors`), `damage` "aux" a
     Power Short. `sensorSkills` are the Skills a Sensor Drop reads, `empShielding` the armor feature that adds to a pulse's
     check, `breakerCap` the hard cap on the target. */
  "cyberwareRules": {
    "categories": [
      { "id": "implant", "name": "Implant", "window": 1, "sanHint": "1, 2 or 3" },
      { "id": "upgrade", "name": "Upgrade", "window": 1, "sanHint": "1, 2 or 3" },
      { "id": "frame", "name": "Replacement (Frame)", "window": 2, "holdsMods": true, "sanHint": "Roll 1d4 or 1d6", "restorative": true },
      { "id": "mod", "name": "Mod", "window": 0, "inFrame": true },
      { "id": "feature", "name": "Feature", "window": 0, "inFrame": true }
    ],
    "nciWindow": 2,
    "grantTypes": ["stat", "checkMod", "takeX", "naturalArmor", "painIgnore"],
    "naturalArmorCap": null,
    "catalogNote": "Body Shop numbers are still being playtested. Your GM may change them.",
    "catalogGroups": [
      { "id": "head", "name": "Head", "locations": ["head"], "categories": ["frame", "feature", "mod", "implant"] },
      { "id": "torso", "name": "Torso", "locations": ["torso"], "categories": ["implant", "upgrade", "mod"] },
      { "id": "arm", "name": "Arm and hand", "locations": ["arm", "hand"], "categories": ["frame", "mod"] },
      { "id": "leg", "name": "Leg and foot", "locations": ["leg", "foot"], "categories": ["frame", "mod", "implant"] },
      { "id": "full", "name": "Full System", "locations": ["full"], "categories": ["upgrade", "implant", "mod"] }
    ],
    "sanParts": { "chrome": "Chrome", "back": "Bought back" },
    "locations": [
      { "id": "head", "name": "Head" },
      { "id": "torso", "name": "Torso" },
      { "id": "arm", "name": "Arm", "sided": true },
      { "id": "hand", "name": "Hand", "sided": true, "partOf": "arm" },
      { "id": "leg", "name": "Leg", "sided": true },
      { "id": "foot", "name": "Foot", "sided": true, "partOf": "leg" },
      { "id": "full", "name": "Full System" }
    ],
    "chopshop": { "window": 1, "discountHint": "20–30%" },
    "maintenance": { "skill": "cybernetics", "difficulty": 15, "hardDifficulty": 20, "chopshopFirst": -2,
      "kit": { "gear": "cybernetics-maintenance-kit", "bonus": 5 }, "partsShare": 10,
      "playerNote": "Maintenance and Rejection are rules the book is still trying out. Your GM may run them differently." },
    "exhaustionRoll": { "stat": "BOD", "tn": 8, "pain": true },
    "rejection": { "stat": "BOD", "tn": 8, "th": 1, "penalty": -1,
      "trauma": [ { "id": "massive", "name": "Massive Damage" }, { "id": "failure", "name": "a System Failure" }, { "id": "chopshop", "name": "a chopshop install" } ] },
    "systemFailure": { "die": "1d100", "rows": [
      { "id": "spike-cleared", "min": 1, "max": 15, "name": "Spike Cleared", "effect": "No penalties. The surge bleeds off harmlessly." },
      { "id": "power-instability", "min": 16, "max": 30, "name": "Power Instability", "effect": "Suffer −1 to all combat checks for 2 rounds.", "rounds": 2 },
      { "id": "limb-desync", "min": 31, "max": 50, "name": "Limb DeSync", "effect": "One cybernetic limb (hit location, or random) gains the DeSynced Condition; cybernetics connected to it lose function for 2 rounds.", "rounds": 2, "condition": "desynced", "offline": "limb" },
      { "id": "power-short", "min": 51, "max": 70, "name": "Power Short", "effect": "Feedback scorches tissue along the housing. Take damage equal to your NCI's Auxiliary Power value, ignoring armor.", "damage": "aux" },
      { "id": "sensor-drop", "min": 71, "max": 85, "name": "Sensor Drop", "effect": "All Audio, Awareness, and Combat Sense cybernetic bonuses drop to Standby for 2 rounds.", "rounds": 2, "offline": "sensors" },
      { "id": "cascade-errors", "min": 86, "max": 90, "name": "Cascade Software Errors", "effect": "Conflicting telemetry floods your feed. Suffer −3 to all checks for 1d4 rounds.", "roundsDie": "1d4" },
      { "id": "io-feedback", "min": 91, "max": 95, "name": "I/O Feedback Loop", "effect": "Suffer Fragmentation for 3 rounds: Disoriented (−1 to all rolls), an additional −2 penalty to all checks involving cyberware, and one active powered system drops to Standby at random each round.", "rounds": 3, "condition": "disoriented" },
      { "id": "total-shutdown", "min": 96, "max": 100, "name": "Total System Shutdown", "effect": "Hard reboot locks your nervous system. You are Incapacitated (Helpless) for 1d4 rounds.", "roundsDie": "1d4" } ] },
    "sensorSkills": ["awareness", "combat-sense"],
    "empShielding": { "feature": "EMP Shielding", "plus": 10 },
    "breakerCap": 95,
    "tolPanel": { "id": "tol-spent", "type": "tracker", "title": "Tolerance", "max": "TOL", "tol": true,
                  "note": "Your chrome runs on it. Exhaustion lowers it.", "atMax": "Exhausted." }
  },
  "recoveryRules": {
    "naturalHealing": {
      "stat": "BOD",
      "speedHealMultiplier": 2,
      "text": "With food, shelter and real rest, you recover HP equal to your BOD each day. Push on instead of resting and your GM may halve that.",
      "speedHealText": "Speed Heal doubles it for 24 hours."
    },
    "focusedHealing": {
      "clears": ["injured"],
      "text": "Med kits, chems, nanites, or real care in a clinic. How much comes back depends on the care. It also clears Injured.",
      "massiveText": "A Health Level lost to Massive damage comes back with Focused Healing and a replacement: a prosthetic, or something stranger."
    },
    /* 0540 "With Çredits" is the master list (Decision 105, CQ12): Gear's
       entry leaves out Paralyzed. Regeneration is 1 HP every `dose` rounds
       for `roundsStat` rounds, so dose n proposes floor(BOD / n) HP. */
    "nanomed": {
      "clears": ["agonized", "bleeding", "paralyzed", "poisoned"],
      "endsDying": true,
      "roundsStat": "BOD",
      "gear": "nanomed-kit",
      "healPerRound": 1,
      "text": "Nanites in the bloodstream. It clears Agonized, Bleeding, Paralyzed and Poisoned, stabilizes the Dying, and regenerates 1 HP a round for BOD rounds.",
      "doseText": "Another kit inside a day still clears and stabilizes, but regenerates slower: 1 HP every two rounds for the second, every three for the third."
    }
  },
  "conditions": [
    { "id": "agonized", "name": "Agonized", "short": "+1 Pain Level",
      "effect": "Operate at 1 Pain Level higher, to a max of Pain Level 3.",
      "recovery": "Medical (Difficulty 15) or a Nanomed Kit.",
      "painLevels": 1 },
    { "id": "bleeding", "name": "Bleeding", "short": "−1 HP each round",
      "effect": "−1 HP per round.",
      "recovery": "BOD Essence TN 8 TH 1, Medical (Difficulty 15), or a Nanomed Kit.",
      "ongoing": { "hp": 1, "per": "round" } },
    { "id": "blinded", "name": "Blinded", "endsWithScene": true, "short": "can't see · −5 attack/defense",
      "effect": "Can't see. Autofail any check requiring sight. Attack/Defense at −5.",
      "recovery": "BOD Essence TN 8 TH 1, or end of scene if temporary.",
      "attackDefense": -5 },
    { "id": "burning", "name": "Burning", "short": "damage each round · −1 to rolls",
      "effect": "Ongoing damage based on the source. −1 to all rolls.",
      "recovery": "Remove the source, then treat as Bleeding.",
      "rollPenalty": -1, "ongoing": { "source": true, "per": "round" } },
    { "id": "deafened", "name": "Deafened", "endsWithScene": true, "short": "can't hear",
      "effect": "Can't hear. Autofail any check requiring hearing. Can't hear instructions or comms.",
      "recovery": "BOD Essence TN 8 TH 1, or end of scene if temporary." },
    { "id": "desynced", "name": "DeSynced", "short": "cyberware offline",
      "effect": "Cybernetic systems in a body part (limbs, head, torso) aren't talking, or are offline. Note which.",
      "recovery": "TECH Essence TN 8 TH 2, or 1d4 rounds for a system reboot." },
    { "id": "disarmed", "name": "Disarmed", "short": "weapon dropped",
      "effect": "You aren't holding your weapon and can't use it.",
      "recovery": "Recover the weapon, spending a Move, Fast, or Standard action." },
    { "id": "disoriented", "name": "Disoriented", "endsWithScene": true, "short": "−1 to rolls",
      "effect": "−1 to all rolls.",
      "recovery": "BOD Essence TN 8 TH 1, or end of scene if temporary.",
      "rollPenalty": -1 },
    { "id": "frightened", "name": "Frightened", "short": "−1 near the source",
      "effect": "−1 to all rolls while the source is present. Can't willingly move toward the source.",
      "recovery": "Remove the source, or WILL Essence TN 8 TH 2 with the source present.",
      "rollPenaltyWhen": { "amount": -1, "when": "while the source is present" } },
    { "id": "grappled", "name": "Grappled", "short": "−5 to fine movement",
      "effect": "−5 to anything requiring sophisticated movement.",
      "recovery": "Remove the source, or a BOD or REF Essence Check opposed by the grappler (your choice)." },
    { "id": "injured", "name": "Injured", "short": "out of action",
      "effect": "This body part is damaged and doesn't work.",
      "recovery": "Focused Healing, or 1 week of downtime.",
      "location": true },
    { "id": "maimed", "name": "Maimed", "short": "gone",
      "effect": "This body part is gone.",
      "recovery": "Buy or build a replacement.",
      "location": true },
    { "id": "paralyzed", "name": "Paralyzed", "short": "helpless",
      "effect": "Helpless.",
      "recovery": "Remove the source, or a Nanomed Kit.",
      "helpless": true },
    { "id": "poisoned", "name": "Poisoned", "short": "per the poison",
      "effect": "Inflicts a Condition based on the specific poison. Note which one.",
      "recovery": "BOD Essence TN 8 TH 2-4 (depending on the poison), an antidote, or a Nanomed Kit." },
    { "id": "prone", "name": "Prone", "short": "half move · −3 attack/defense",
      "effect": "Movement halved. Attack/Defense at −3.",
      "recovery": "Spend a Move to stand.",
      "attackDefense": -3,
      "movement": true, "movementText": "half move" },
    { "id": "restrained", "name": "Restrained", "short": "can't move · −5 · no Dodge",
      "effect": "Movement reduced to 0. −5 to all Actions. Cannot Dodge.",
      "recovery": "Remove the source, or BOD or REF Essence TN 8 TH 2 (your choice).",
      "attackDefense": -5,
      "barsDefense": ["dodge"],
      "movement": true, "movementText": "can't move" },
    { "id": "shocked", "name": "Shocked", "short": "damage each round · −1 to rolls",
      "effect": "Ongoing damage based on the source. −1 to all rolls.",
      "recovery": "Remove the source, then treat as Bleeding.",
      "rollPenalty": -1, "ongoing": { "source": true, "per": "round" } },
    { "id": "stunned", "name": "Stunned", "short": "helpless",
      "effect": "Helpless.",
      "recovery": "BOD Essence TN 8 TH 2.",
      "helpless": true },
    { "id": "unconscious", "name": "Unconscious", "short": "helpless",
      "effect": "Helpless.",
      "recovery": "Depends on what put you down. From a Shock Check, it ends at the start of your next turn. At zero Health Levels, you're down until you regain health.",
      "helpless": true },
    { "id": "dying", "name": "Dying", "short": "helpless · Death Marks",
      "effect": "Helpless. Make a WILL Essence Check TN 8 TH 2 at every Reset, and Pain doesn't apply to it. A failure, or any damage you take, is a Death Mark. Three Death Marks and you die.",
      "recovery": "Medical (Difficulty 20) or a Nanomed Kit ends it. Death Marks clear when you're no longer Dying.",
      "helpless": true, "counter": { "max": 3, "label": "Death Marks", "atMax": "Three Death Marks. You're dead, and your options are seriously limited." } }
  ],

  // SM4 (Decision 393): Help in the wizard, read by wizard.js's host. One context per step, Review included: `title`, `for`, `words` (references, as in
  // sheetGuide), `wordsBy` (added for the chosen archetype's id) and `tips`. `ui` overrides two of sheetGuide.ui's labels.
  "wizardGuide": {
    "ui": {
      "pageTab": "This step",
      "wordsLabel": "On this step"
    },
    "contexts": {
      "power-level": {
        "title": "Power Level",
        "for": "How strong a character the campaign starts with. Your GM names it. It sets how many points you have to spend on the steps ahead.",
        "words": [
          "stat-points",
          "character-points",
          "boost-cap",
          "max-skill-rank",
          {
            "resource": "credits"
          }
        ],
        "tips": [
          "Not sure? Ask your GM before you go on."
        ]
      },
      "concept": {
        "title": "Concept",
        "for": "Who your character is, before the numbers. Only the name is needed to go on. The rest can wait, and you can come back to it.",
        "words": [
          "tag"
        ],
        "tips": []
      },
      "stats": {
        "title": "Stats",
        "for": "Spend your Stat Points on your eight Stats. Each Stat sets a Modifier for the Skills built on it. The lines above the list say what each Archetype wants, so you can plan for the next step.",
        "words": [
          "stat-points",
          "modifier",
          "TOL",
          "WILL",
          "SAN",
          "health-levels"
        ],
        "tips": [
          "Press a Stat's short name, like **BOD**, to read what it does.",
          "You can come back and change these on any step before you lock."
        ]
      },
      "archetype": {
        "title": "Archetype",
        "for": "What you are, and what you can do that others can't. Pick one and its own choices open below the cards. Changing it later clears those choices. **Undo** can bring them back until you change something else.",
        "words": [
          "essence-check",
          "tn",
          "th",
          "kicker-die",
          "take-x"
        ],
        "wordsBy": {
          "arcanist": [
            "evocation",
            "glyph",
            "domain",
            "rupture",
            "cascade",
            "spell-power"
          ],
          "professional": [
            "focused-skill"
          ]
        },
        "tips": []
      },
      "history": {
        "title": "History",
        "for": "Where your character comes from. Write as much or as little as you like. Nothing here changes a number.",
        "words": [],
        "tips": []
      },
      "skills": {
        "title": "Skills",
        "for": "Spend Skill Points to train Skills. A trained Skill adds its Synergy Bonus to your check. You can still try a Skill you leave at 0, untrained.",
        "words": [
          "skill-check",
          "difficulty",
          "max-skill-rank"
        ],
        "wordsBy": {
          "professional": [
            "focused-skill"
          ]
        },
        "tips": []
      },
      "character-points": {
        "title": "Character Points",
        "for": "Character Points buy Advantages. Disadvantages give you more to spend. What's left can boost a Stat, a Skill, LUCK or a power.",
        "words": [
          "character-points",
          "boost-cap",
          "LUCK"
        ],
        "wordsBy": {
          "arcanist": [
            "evocation",
            "spell-power"
          ]
        },
        "tips": []
      },
      "review": {
        "title": "Review",
        "for": "A last look before you lock. Anything left to fix is listed here. Locking downloads your character's file and opens the sheet you play from.",
        "words": [
          "TOL",
          "WILL",
          "SAN",
          "health-levels",
          "LUCK",
          {
            "resource": "credits"
          }
        ],
        "tips": []
      }
    }
  },

  // K1: Help on the sheet, read by shared.js's panel through sheet.js's host (Decision 289). One context per sheet tab and one for Admin.
  // `intro` is the tab's guide line, `for` what it's for, `when` a subset of ui.when, `words` references, read through Engine.word for the open
  // character: a gameTerms id, or `{ stat | derived | condition | tag | feature | mod | armorFeature | upgrade | spellTag | damageType | resource | term: id }` (Decision 291), `tips` at most two. **bold** is a button or label as the screen has it. Introductions that state a rule stay in appCopy.
  "sheetGuide": {
    "ui": {
      "title": "Help",
      "close": "Close",
      "on": "On",
      "off": "Off",
      "forLabel": "What it's for",
      "whenLabel": "When",
      "wordsLabel": "On this tab",
      "tipsLabel": "Try this",
      "guideSwitch": "Guide lines",
      "keySwitch": "The ? key",
      "pageTab": "This tab",
      "wordsLink": "Vocab",
      "filterLabel": "Find a word",
      "filterEmpty": "No word matches.",
      "jumpLabel": "Jump to a letter",
      "kinds": {
        "stat": "Stat", "derived": "Stat", "term": "Rule", "condition": "Condition", "painLevel": "Pain Level", "damageType": "Damage type", "resource": "Resource",
        "tag": "Weapon tag", "feature": "Weapon feature", "mod": "Weapon mod", "armorFeature": "Armor feature", "upgrade": "Armor upgrade", "spellTag": "Spell tag"
      },
      "when": {
        "before": "Before you play",
        "during": "At the table",
        "between": "Between sessions"
      }
    },
    "contexts": {
      "main": {
        "title": "Main",
        "intro": "Who you are tonight: your Stats, your health, and the checks you'll roll most.",
        "for": "The tab you play from. Your Stats and what they give, your health and Pain, any Conditions on you, the combat Skills you've trained, and your weapons. **Heal**, **Hurt** and **Take a hit** are here, and so is every on/off switch your character has, like a Werewolf's form.",
        "when": ["during"],
        "words": ["TOL", "WILL", "LUCK", "skill-check", "defensive-action", "health-levels", "encounter", "round"],
        "tips": [
          "Press a Stat or a Condition to read what it does.",
          "When a fight starts, press **Start encounter**. The panel has your round, your attacks, what to roll when you're attacked, and your resources.",
          "CRANK has more on it than your rep."
        ]
      },
      "skills": {
        "title": "Skills",
        "intro": "Every Skill you have, and what you add to the roll.",
        "for": "Every Skill, trained or not, and its total: you roll 1d10 + that. A Skill's **?** says what it covers and what's particular to it.",
        "when": ["during"],
        "words": ["skill-check", "kicker-die", "explode", "botch", "difficulty"],
        "tips": [
          "Pain's penalty is already in these totals. The line above the table says so once."
        ]
      },
      "character": {
        "title": "Character",
        "intro": "What you are and what it gives you, then the Advantages and Disadvantages you carry.",
        "for": "Your archetype and what it lets you do: its powers, its core mechanic and your specialization. Then your Advantages and Disadvantages. What you can do lives here; what you carry is on **Loadout**.",
        "when": ["before", "during"],
        "words": [{ "resource": "sfr" }],
        "tips": [
          "Press a tag on a power or a trait to read what it means."
        ]
      },
      "trackers": {
        "title": "Trackers",
        "intro": "Your damage, and the pools you spend and refill as the night goes.",
        "for": "Your damage in full: Health Levels, Pain, your armor's Durability, **Take a hit** and **Rest**. Then the pools you spend and get back: Sanity (**SAN Breaker Check** takes its loss and Condition by severity; **Recover** brings it back with days of rest), LUCK, Çredits and CRANK, and SFR and your archetype's own if you have them. **Manual Adjustments** is for what the sheet doesn't add up by itself: an item, a ruling, a scar.",
        "when": ["during", "between"],
        "words": ["SAN", "LUCK", "health-levels", "prot", "res", "integrity", { "resource": "credits" }, { "resource": "crank" }, { "resource": "sfr" }],
        "tips": [
          "Spend LUCK here when you spend it at the table, so the sheet stays true."
        ]
      },
      "progression": {
        "title": "Progression",
        "intro": "What the city paid you, and what you spend it on.",
        "for": "Between sessions. **Log a session** when one ends, then spend what it paid: IP on Skills, Stats and powers, and Milestones as you meet them. **History** and the **Activity Log** are below it, and **Undo** takes back your last change.",
        "when": ["between"],
        "words": ["milestone-point", "LUCK", "ip"],
        "tips": [
          "The jump bar under the title reaches each part in one press.",
          "A fight you ended is in the **Activity Log**. Press **The fight** to see what it cost."
        ]
      },
      "loadout": {
        "title": "Loadout",
        "intro": "Weapons, armor and gear: what you carry into the city.",
        "for": "What you carry: weapons, armor and gear, from the catalog or written in. **Buy** pays the price out of your Çredits in the same step, so one Undo takes back both.",
        "when": ["before", "between"],
        "words": ["acc", "rof", "capacity", "prot", "res", "integrity"],
        "tips": [
          "Ammo is gear: carry it here, and reload from it on the weapon's line."
        ]
      },
      "notes": {
        "title": "Notes",
        "intro": "Freeform. The city keeps receipts — so should you.",
        "for": "Notes for what the sheet has no place for, each with a category and tags to find it again. The free notes below are for anything else. It's all saved with your character.",
        "when": ["during", "between"],
        "words": [],
        "tips": []
      },
      "admin": {
        "title": "Admin",
        "intro": "Free edit, for when the sheet has something wrong.",
        "for": "Free edit, for fixing a mistake. Change any number, past creation's caps and pools. Every change is in the Activity Log and can be undone. Leave it from ⋮: **Exit admin mode**.",
        "when": ["between"],
        "words": [],
        "tips": [
          "Use Progression's spends for what you earned. Admin is for what's wrong."
        ]
      }
    },
    // K3 (Decision 298): every guide sentence the sheet writes outside a tab's intro, drawn by sheet.js's sheetLine and gone when Guide lines is off.
    // {tab:id} is that tab's button, {gmChip} the GM chip, **bold** as anywhere. A paragraph that holds a rule keeps it in the code and splits the guide sentence out.
    "lines": {
      "ranksOnProgression": "Ranks rise with IP, on {tab:progression}.",
      "carryOnLoadout": "What you carry is on {tab:loadout}.",
      "poolsOnTrackers": "The pools you spend are on {tab:trackers}.",
      "manualAdjustmentsFor": "For what the sheet doesn't add up by itself: an item, a ruling, a scar the city left.",
      "ipFromSessions": "Log sessions to earn IP.",
      "majorGmChip": "Where the book leaves it to judgement, your table decides: taking one marked {gmChip} asks you to confirm.",
      "sessionsPatient": "NYTE City is patient.",
      "powersOnCharacter": "Powers are edited, added and removed on {tab:character}.",
      "customSpells": "Spells you improvised, or settled with your GM.",
      "tolWillWhere": "Change the Stats they come from, or add a Manual Adjustment on {tab:trackers}.",
      "trainLearnFirst": "Learn one with IP first, then train it here.",
      "armorRepairs": "Repairs are on {tab:loadout}.",
      "armorPutOn": "Buy it or wear it under {tab:loadout}.",
      "undoOlder": "To fix an older mistake, switch on Admin mode (⋮ menu) and edit the value directly; that edit is logged here too and is itself undoable.",
      "luckOnTrackers": "Current LUCK during play is tracked on {tab:trackers}.",
      "crankJobsWhere": "Jobs done and abandoned are on {tab:main} and {tab:trackers}.",
      "burnedRemove": "Remove it on Admin.",
      "lockedSpend": "Next, spend your {credits} on {tab:loadout}.",
      "lockedCarry": "Next, see what you carry on {tab:loadout}."
    },
    // A seat's copy (KQ20): the rule line that tells the player to act, said to the GM. Keyed by the line's appCopy key.
    "seat": {
      "introProgression": "The player logs sessions on their own sheet. Each pays {perHour} IP an hour of play, 1 Milestone Point, and refreshes their LUCK."
    }
  },
  /* GM mode's Help (Decision 278): the words the ? panel, the guide lines and
     the empty states read, so Deighton and Scott edit them here and nowhere else. `contexts` has one entry per section and per
     page a table can show (`tableHelpContext()` in gm.js names it); `words` defines each term once and a context lists them by id;
     `night` is A night at the table; `empty` is the sections' empty states; `ui` is the panel's own labels. **bold** is a button
     or label as the screen has it, and `code` is a file name. Read only by GM mode: no character can observe it, so it moves no
     game-data version (Decision 68). */
  "gmGuide": {
    "ui": {
      "title": "Help",
      "close": "Close",
      "seatTab": "{title}: {tab}",
      "on": "On",
      "off": "Off",
      "forLabel": "What it's for",
      "whenLabel": "When",
      "wordsLabel": "On this page",
      "tipsLabel": "Try this",
      "pageTab": "This page",
      "nightLink": "Running a session",
      "nightIntro": "A session is one sitting of play, an hour or more, whenever you play. GM mode follows it in three parts: **Session prep** before you start, the **Current session** while you play, and the **Debrief** once you're done.",
      "wordsLink": "Vocab",
      "filterLabel": "Find a word",
      "filterEmpty": "No word matches.",
      "jumpLabel": "Jump to a letter",
      "keysLink": "Shortcuts",
      "guideSwitch": "Guide lines",
      "when": {
        "before": "Session prep",
        "during": "Current session",
        "after": "Debrief"
      }
    },
    "night": [
      {
        "when": "before",
        "sections": [
          "sessions",
          "cast",
          "encounters",
          "threats"
        ],
        "text": "Open **Sessions** and read **Next session** for everything the coming session needs. Check the loose ends from last time, if there are any. Note the objectives, places and people you want the crew to run into, and work over any fight built from the **Threats** you're using. Note what the players don't know yet but could find out with the right choices."
      },
      {
        "when": "during",
        "sections": [
          "sessions",
          "encounters",
          "reference",
          "players"
        ],
        "text": "Press **New session** when you're ready to play. **Jot** (J) catches a detail as it happens, without leaving the page you're on. Run fights from **Encounters**, which tracks the turns and the threats in them. **Reference** has the rules for anything that isn't clear in the moment."
      },
      {
        "when": "after",
        "sections": [
          "sessions"
        ],
        "text": "Once the session's over, press **Close out**. Say how long you played, award the IP, and fill in what else happened. Then press **Export the table** to download a copy of the table and everything that changed."
      }
    ],
    "contexts": {
      "sessions": {
        "title": "Sessions",
        "section": "sessions",
        "when": [
          "before",
          "during",
          "after"
        ],
        "intro": "Your sessions: what's coming, the threads in motion, and every session so far.",
        "for": "Where the campaign's sessions live. Before you play, **Next session** is your prep in one screen. When you sit down, start a session. Afterwards, close it out. Want a job for the crew? **CRANK job**, under Threads, rolls the book's five tables.",
        "words": [
          "table",
          "closeToFull",
          "currentThread",
          "thread",
          "lastSetUp",
          "metNoStat",
          "session",
          "closeout"
        ],
        "tips": [
          "Keep one thread current, the one this session is about: it rides in the **Status** bar on every tab.",
          "Read **Next session** before you play, not during."
        ]
      },
      "session": {
        "title": "A session",
        "section": "sessions",
        "when": [
          "during",
          "after"
        ],
        "for": "One session: who was there, how long you played, what passed between the crew and the NPCs, what you jotted, and your debrief.",
        "words": [
          "openSession",
          "line",
          "jot",
          "journal",
          "closeout"
        ],
        "tips": [
          "Log a line the moment someone tells, learns or owes something: **Who knows what** is built from them.",
          "Write **Seed for next session** while it's fresh. **Copy as Markdown** puts the journal and the record on your clipboard for your own notes."
        ]
      },
      "closeout": {
        "title": "Close-out",
        "section": "sessions",
        "when": [
          "after"
        ],
        "for": "The end of a session. Check who came and how long you played, and the IP for each character is worked out. Put down any CRANK job the crew finished, with what it paid and who was on it. Then close or keep each open thread, and add the people the crew met.",
        "words": [
          "closeout",
          "ip",
          "away",
          "thread"
        ],
        "tips": [
          "The IP is a starting point: change any of it."
        ]
      },
      "players": {
        "title": "Players",
        "section": "players",
        "when": [
          "before",
          "during"
        ],
        "intro": "Your crew and the people playing them, with a copy of each character to check at a glance.",
        "for": "The people at your table and copies of their characters, so you can see HP, Awareness and Conditions without asking.",
        "words": [
          "player",
          "characterCopy",
          "benched"
        ],
        "tips": [
          "Ask for each player's `.shadows.json` after a session and import it, so your copy matches their sheet. Importing a character again updates the copy you have, and asks first if the file is older."
        ]
      },
      "character": {
        "title": "A character's sheet",
        "section": "players",
        "when": [
          "before",
          "during"
        ],
        "for": "A read-only copy of this character's sheet, from the last file you imported.",
        "words": [
          "characterCopy"
        ],
        "tips": [
          "It doesn't change when the player plays. Import a fresh file to bring it up to date."
        ]
      },
      "cast": {
        "title": "Cast",
        "section": "cast",
        "when": [
          "before",
          "during",
          "after"
        ],
        "intro": "Everyone in NYTE City the crew deals with, and what they know.",
        "for": "Everyone in the story who isn't a player's character. Write who they are and what they want, give a stat block to the ones the crew might fight or roll against, and log what passes between them and the crew.",
        "words": [
          "cast",
          "status",
          "affiliation",
          "statBlock",
          "whoKnows"
        ],
        "tips": [
          "Not everyone needs a stat block, only the NPCs the crew might fight or roll against.",
          "Each card shows that member's numbers, and the Health they have left, so you can see who to throw at the crew."
        ]
      },
      "whoKnows": {
        "title": "Who knows what",
        "section": "cast",
        "when": [
          "before",
          "during"
        ],
        "for": "Every line between the crew and the cast, by character: who told whom what, and who owes whom.",
        "words": [
          "line",
          "whoKnows"
        ],
        "tips": [
          "Check it before a reveal: who already knows, and who'd be surprised."
        ]
      },
      "member": {
        "title": "A cast member",
        "section": "cast",
        "when": [
          "before",
          "during"
        ],
        "for": "Who this person is, what they want, what they'd do if pushed, their clocks and stat block, and everything between them and the crew.",
        "words": [
          "statBlock",
          "clock",
          "line",
          "affiliation",
          "keyTo"
        ],
        "tips": [
          "**What they want** and **If pushed** are what you'll reach for when the crew surprises you.",
          "**Print** puts the page on paper, stat block and all."
        ]
      },
      "city": {
        "title": "City",
        "section": "city",
        "when": [
          "before",
          "after"
        ],
        "intro": "Where the story happens, and who's moving in it.",
        "for": "The places the crew has been or is going. **Factions** is the groups moving around them, and **The city** is NYTE City from the book.",
        "words": [
          "place",
          "siteProfile",
          "clock",
          "gazetteer"
        ],
        "tips": [
          "Name a place as **Where** on a line, and the place remembers what happened there."
        ]
      },
      "place": {
        "title": "A place",
        "section": "city",
        "when": [
          "before",
          "during"
        ],
        "for": "What happened here, who the crew met here, its clocks, and its site profile if it has one.",
        "words": [
          "place",
          "siteProfile",
          "clock",
          "line"
        ],
        "tips": []
      },
      "factions": {
        "title": "Factions",
        "section": "city",
        "when": [
          "before",
          "after"
        ],
        "for": "The groups with their own agendas: how hard each is looking at the crew, what would push it to act, and who matters in it.",
        "words": [
          "faction",
          "attention",
          "tippingPoints",
          "keyNpcs",
          "clock"
        ],
        "tips": [
          "Give a faction a clock for what it's working toward, and press **+** when the crew isn't looking."
        ]
      },
      "faction": {
        "title": "A faction",
        "section": "city",
        "when": [
          "before",
          "after"
        ],
        "for": "One faction on file: its attention, its tipping points, its key NPCs, who's tied to it, and its clocks.",
        "words": [
          "attention",
          "tippingPoints",
          "keyNpcs",
          "affiliation",
          "clock"
        ],
        "tips": []
      },
      "gazetteer": {
        "title": "The city",
        "section": "city",
        "when": [
          "before"
        ],
        "for": "NYTE City as the book has it: territories, what lies beyond, the powers, and kinds of ground.",
        "words": [
          "gazetteer",
          "place",
          "faction"
        ],
        "tips": [
          "When the crew heads somewhere, add it from here so it's on file when you need it."
        ]
      },
      "threats": {
        "title": "Threats",
        "section": "threats",
        "when": [
          "before",
          "during"
        ],
        "intro": "Ready-made opposition from your packs.",
        "for": "Threats, people and groups from a pack such as the Threat Codex. Browse them, and add one to your cast or straight into an encounter.",
        "words": [
          "pack",
          "codex",
          "statBlock"
        ],
        "tips": [
          "Import a pack once: it stays in this browser for every table."
        ]
      },
      "threat": {
        "title": "A threat",
        "section": "threats",
        "when": [
          "before",
          "during"
        ],
        "for": "One entry from a pack, as the book writes it. Not everyone here starts as an enemy: add one to the cast to give them a name and a history, or to an encounter once it comes to a fight.",
        "words": [
          "pack",
          "statBlock"
        ],
        "tips": []
      },
      "encounters": {
        "title": "Encounters",
        "section": "encounters",
        "when": [
          "before",
          "during",
          "after"
        ],
        "intro": "Plan a fight, run it round by round, and keep the ones that are done.",
        "for": "Scenes you plan ahead, usually fights. Plan the stakes and the ground, put the crew and the opposition in, then run it round by round.",
        "words": [
          "encounter",
          "plan",
          "clock"
        ],
        "tips": [
          "Plan the fight you expect before the session, so at the table you only press start."
        ]
      },
      "encounterPlan": {
        "title": "A planned encounter",
        "section": "encounters",
        "when": [
          "before"
        ],
        "for": "The plan, who's in it, and its clocks. Fill what helps and skip the rest.",
        "words": [
          "plan",
          "clock"
        ],
        "tips": [
          "**Core Stakes** and **Planned Escape Options** do the most work when a fight goes sideways.",
          "**Print** puts the plan on paper, so a fight can be run from a page."
        ]
      },
      "encounterRunning": {
        "title": "A running encounter",
        "section": "encounters",
        "when": [
          "during"
        ],
        "for": "A fight in progress, in turn order. **Next** (N) moves to whoever acts next; each row has **Hit**, **Hurt** and **Heal**, and **More** adds a Condition, a Delay or quick stats.",
        "words": [
          "round",
          "nextTurn",
          "combatSense",
          "strip"
        ],
        "tips": [
          "The **Status** bar under the header shows the round and who acts on every tab, so you can check Reference mid-fight and come straight back.",
          "**Print** puts the fight's page on paper, rows and plan."
        ]
      },
      "encounterPast": {
        "title": "A past encounter",
        "section": "encounters",
        "when": [
          "after"
        ],
        "for": "A finished fight, kept as a record of who was in it and how long it ran.",
        "words": [
          "encounter"
        ],
        "tips": []
      },
      "reference": {
        "title": "Reference",
        "section": "reference",
        "when": [
          "during"
        ],
        "intro": "The rules you'll look up mid-session.",
        "for": "The book's rules for the table: Conditions, the Codex, Defense, checks, damage, Pain Levels, recovery, skills, powers, equipment and more. Search it, or jump to a part.",
        "words": [
          "codex"
        ],
        "tips": [
          "Press **7** to get here from any tab while the keys are on."
        ]
      },
      "notes": {
        "title": "Notes",
        "section": "notes",
        "when": [
          "before",
          "during",
          "after"
        ],
        "intro": "Your notes, kept with the table.",
        "for": "Anything you want to keep for yourself: a campaign pitch, safety notes, spoilers, rulings you've made, a rumor table. Give a note a category and a few tags, and the list groups and filters by them.",
        "words": [
          "note",
          "jot",
          "find"
        ],
        "tips": [
          "Write down what you don't want to forget. **Find** (F) searches every note.",
          "Mid-session, **Jot** (J) a thought without leaving the page. It goes with the open session, or here if none is open."
        ]
      },
      "note": {
        "title": "A note",
        "section": "notes",
        "when": [
          "before",
          "during",
          "after"
        ],
        "for": "One note, yours alone.",
        "words": [
          "note",
          "find"
        ],
        "tips": []
      }
    },
    "words": {
      "table": {
        "term": "Table",
        "text": "Your campaign: its sessions, players, cast, city, encounters and notes. It lives in this browser, and the exported `.shadows-table.json` is the copy that lasts."
      },
      "session": {
        "term": "Session",
        "text": "Playing Shadows for an hour or more is a game session. GM mode keeps its day, who was there, how long you played, what passed between the crew and the NPCs, and your debrief."
      },
      "openSession": {
        "term": "Open session",
        "text": "The latest session that isn't closed out. Jot files to it, and the **Status** bar shows while it's open."
      },
      "closeout": {
        "term": "Close-out",
        "text": "The end of a session. Check who came and for how long, and each character's IP is worked out. Then put down a CRANK job the crew ran, settle the threads and add anyone new."
      },
      "thread": {
        "term": "Thread",
        "text": "A plot thread: a question the story hasn't answered yet, followed from session to session. Examples include a missing witness, a debt, or a contract on someone. Close it as **Resolved** or **Dropped** when it ends."
      },
      "currentThread": {
        "term": "Current thread",
        "text": "The thread this session is about. Only one at a time, and it rides in the **Status** bar on every tab."
      },
      "clock": {
        "term": "Clock",
        "text": "A countdown to something happening: 2 to 12 segments that fill as it gets closer, and when it's full, it happens. A gang's raid, an NPC running out of patience, a building coming down, reinforcements arriving. Say what fills it and what happens at the end, and press **+** when the story pushes it."
      },
      "closeToFull": {
        "term": "Close to full",
        "text": "Clocks nearly full. Read these before a session: they're what's about to happen."
      },
      "lastSetUp": {
        "term": "Last session set up",
        "text": "The seed you wrote at the end of the last session: where things stand and what's likely next."
      },
      "metNoStat": {
        "term": "Met last session, no stat block yet",
        "text": "People the crew met last time who'd need numbers if it came to a roll."
      },
      "journal": {
        "term": "Debrief",
        "text": "Your write-up of a session: what happened, the fallout, new threads, how factions and the city moved, how it went, and a seed for next time. Every part is optional."
      },
      "line": {
        "term": "Line",
        "text": "One thing between a character and a cast member: told them, learned from them, helped, wronged, killed, fought, owes, or is owed."
      },
      "ip": {
        "term": "Improvement Points",
        "text": "What characters spend to grow. The close-out suggests 5 for every hour played, for each character who was there, rounding any part of a point up (2½ hours is 13). Add more for roleplay or anything else worth rewarding."
      },
      "away": {
        "term": "Away tonight",
        "text": "Players who missed the session. Their characters can still have been busy: tick **Took a job** for one who ran a CRANK side job off-screen, and pick the job's tier for their Çredits."
      },
      "player": {
        "term": "Player",
        "text": "A person at your table. A player can have more than one character."
      },
      "characterCopy": {
        "term": "Character copy",
        "text": "Your copy of a player's character: the `.shadows.json` they export and send you, imported on **Players** so you can see their sheet. It only changes when you import a newer file, and nothing you do here changes theirs."
      },
      "benched": {
        "term": "Benched, retired and dead",
        "text": "Characters no longer playing in this campaign: dead, retired or on hiatus. They keep their history."
      },
      "cast": {
        "term": "Cast",
        "text": "Everyone in the story who isn't a player's character. Examples include contacts, rivals, bosses and monsters. Also known as non-player characters (NPCs)."
      },
      "status": {
        "term": "Status",
        "text": "An NPC's overall condition: alive, dead, missing, or out of the picture. **In play** shows the ones who are alive or missing."
      },
      "affiliation": {
        "term": "Affiliation",
        "text": "Who someone answers to: a faction, a crew, a company. Filter the cast by affiliation to see everyone tied to one group."
      },
      "statBlock": {
        "term": "Stat block",
        "text": "Shows an NPC's stats, abilities, attacks and relevant skills. Give one to anyone the crew might fight or roll against, in a social check as much as a fight."
      },
      "whoKnows": {
        "term": "Who knows what",
        "text": "Every line between the crew and the cast, grouped by character."
      },
      "keyTo": {
        "term": "Key to",
        "text": "The factions this person matters to. They're among those factions' key NPCs."
      },
      "place": {
        "term": "Place",
        "text": "Somewhere the crew has been or will go. Lines and encounters can name it, so it remembers what happened there."
      },
      "siteProfile": {
        "term": "Site profile",
        "text": "An environmental threat from the Threat Codex: a kind of place that's dangerous in itself, with a level and how exposed each character is there. A pack brings them."
      },
      "faction": {
        "term": "Faction",
        "text": "A group with its own agenda. Examples include a gang, a corporation or a precinct."
      },
      "attention": {
        "term": "Attention",
        "text": "How hard a faction is looking at the crew: **Neutral**, **Aware** or **Active**."
      },
      "tippingPoints": {
        "term": "Tipping points",
        "text": "What would push a faction to act. Write them down so you know when to move it."
      },
      "keyNpcs": {
        "term": "Key NPCs",
        "text": "The cast members who matter most to a faction."
      },
      "gazetteer": {
        "term": "The city",
        "text": "NYTE City from the book: its territories, what lies beyond, the powers, and kinds of ground."
      },
      "pack": {
        "term": "Pack",
        "text": "A file of ready-made threats, people, groups and site profiles. The Threat Codex comes as one. It stays in this browser until you remove it."
      },
      "codex": {
        "term": "The Codex",
        "text": "The Threat Codex: the book's opposition, from an imported pack."
      },
      "encounter": {
        "term": "Encounter",
        "text": "A scene of play, planned ahead or set up when it happens. Most come to a fight: who's in it, the stakes, the ground and the way out. Start it to run it round by round."
      },
      "plan": {
        "term": "The plan",
        "text": "The Encounter Design worksheet: hook, stakes, terrain, escalations, ways out. Fill what helps."
      },
      "round": {
        "term": "Round",
        "text": "A measure of in-game time: everyone in the fight, players and NPCs, acts in turn order, then the round resets and a new one starts."
      },
      "nextTurn": {
        "term": "Next turn",
        "text": "The **Next** button moves to whoever acts next. The **N** key does the same on a running fight's page."
      },
      "combatSense": {
        "term": "Combat Sense",
        "text": "What sets turn order in a combat encounter, the book's Order of Engagement (often called initiative). Combat Sense is the Skill everyone rolls for it; ties roll again. In a fight run by waves, each side rolls it again at a round's end if the fight has changed."
      },
      "strip": {
        "term": "Status bar",
        "text": "The line under the header while a session is open or a fight runs: the round and who acts, who's down, the current thread, the clock nearest full, and **Unexported**. Tap any of it to go there."
      },
      "unexported": {
        "term": "Unexported",
        "text": "Your latest changes are only in this browser. Tap it to export the table: the file is your backup, and the copy that lasts."
      },
      "find": {
        "term": "Find",
        "text": "Searches the whole table: cast, sessions, lines, threads, notes, encounters, places, factions, clocks and players. Press **F** to open it."
      },
      "jot": {
        "term": "Jot",
        "text": "A quick note without leaving the page. It goes with the open session, or to Notes if none is open. Press **J** to open it."
      },
      "activity": {
        "term": "Activity",
        "text": "Every change to this campaign, newest first, with Undo for the newest. Press **A** to open it."
      },
      "note": {
        "term": "Note",
        "text": "Anything you want to keep. Tie it to a session to find it by that session later."
      }
    },
    "empty": {
      "sessions": "Nothing yet. Start a session when you sit down to play, or add a thread you want to follow. Press **?** to learn what each tab is for.",
      "threads": "No threads yet. A thread is a question the story hasn't answered: add one to follow it from session to session.",
      "sessionsList": "No sessions yet. Start one when you sit down to play.",
      "players": "Nobody seated yet. Add a player, then import their characters.",
      "cast": "Nobody yet. Add the NPCs the crew meets, or bring them in from Threats.",
      "places": "No places yet. Add one, or find it in The city.",
      "factions": "No factions yet. Add one, or find it in The city.",
      "threats": "No threats yet. Import the pack that came with your GM material to see its threats here.",
      "encounters": "No encounters yet. Plan one ahead, or start one when it happens.",
      "notes": "Add a note. Anything you want to keep, and Find searches it."
    }
  },
  /* GM mode's Reference (Decision 207): its panels, in order. A panel with
     `from` draws what the data or the slotted packs already hold
     (`conditions`, `packs`, `pain`, `hits`, `recovery`, `weaponTags`,
     `crank`, `skills`, `powers`, `equipment`); one without carries `parts` quoted verbatim from the CRB
     section its `bookSource` names ("<4-digit file> <heading>", or just the
     file), which tests/rules.test.mjs checks piece by piece. A part is
     { title, text, columns, rows, items, footText }; an item is
     { term, text, rulingSource? }. `rulingSource` (Decision 288, never
     shown) marks a ruling ahead of the book: the test skips that item, if
     its words aren't the book's and an open line under the file's heading
     in plans/crb-catch-up.md names it in italics and cites the decision.
     A cell or a term that runs over several lines in the
     book joins them with " · ". Read only by GM mode: no character can
     observe it, so it moves no game-data version (Decision 68). */
  "gmReference": {
    "panels": [
      { "id": "conditions", "title": "Conditions", "from": "conditions" },
      { "id": "codex", "title": "The Codex", "from": "packs" },
      { "id": "defense", "title": "Defense", "bookSource": "0530 Quick Reference",
        "parts": [
          { "text": "free, unlimited, no penalty for being outnumbered",
            "columns": ["The threat", "The answer"],
            "rows": [
              ["Aimed at you", "Dodge — REF Skill"],
              ["In reach, hand to hand", "Parry — Melee Skill plus the weapon's bonus"],
              ["Filling the space", "Scramble — MOB Essence, TN 8 TH 2"],
              ["In your body", "BOD Essence — poison, current, pressure"],
              ["In your head", "WILL Essence — fear, compulsion, magical illusions"],
              ["You aren't defending", "Difficulty 10"],
              ["Helpless", "Hit on 2 or better, natural 1 still botches"]
            ] }
        ] },
      { "id": "checks", "title": "Checks", "bookSource": "2130",
        "parts": [
          { "columns": ["Check Type", "What It Measures", "How to Succeed", "Default / Escalation"],
            "rows": [
              ["Skill Check (Unopposed)", "Skill use against environment", "Meet or exceed the Difficulty", "10 (Easy) · 15 (Average) · 20 (Challenging) · +5 per difficulty level"],
              ["Skill Check (Opposed)", "Skilled action against another character, physical combat", "Higher total wins · (tie favors defender)", "No fixed difficulty"],
              ["Essence Check (Unopposed)", "Raw capacity against the environment", "Meet or exceed the Threshold (TH)", "Default TN 8, TH 2 · (TN ≤ 10, TH ≥ 1)"],
              ["Essence Check (Opposed)", "Raw capacity against another character", "Higher net Hits wins (tie favors defender)", "Default TN 8, no fixed TH"],
              ["Breaker Check", "Stability under stress", "Roll equal to or below listed %", "Character Sheet value (adjust sparingly)"],
              ["Extended Check", "Prolonged contest between two characters", "Higher net Hits after countdown wins. · (tie favors defender)", "Default TN 8, no fixed TH"]
            ] }
        ] },
      { "id": "modifiers", "title": "Modifiers and range", "bookSource": "0530 Quick Reference",
        "parts": [
          { "title": "Modifiers", "text": "penalties to the attacker. They add, and they stop at −8.",
            "columns": ["Cover", "Visibility", "Distance", "Moving"],
            "rows": [
              ["None —", "Bright —", "In band —", "Walk —"],
              ["Partial −1", "Dim −1", "One band past −3", "Run −1"],
              ["Heavy −3", "Dark −3", "Two past — no shot", "Sprint −3"],
              ["Full — no shot*", "Blind −5", "", ""]
            ],
            "footText": "*Area attacks reach Full Cover. Nothing else does." },
          { "title": "Range bands",
            "columns": ["Close", "Short", "Medium", "Long", "Extreme"],
            "rows": [["0–3m", "3–40m", "40–120m", "120–400m", "400m+"]] }
        ] },
      { "id": "actions", "title": "Actions", "bookSource": "0530 Quick Reference",
        "parts": [
          { "title": "Movement", "text": "break it up freely around your other actions",
            "columns": ["Pace", "Distance", "Attacking"],
            "rows": [["Walk", "MOB", "No penalty"], ["Run", "MOB ×3", "−1"], ["Sprint", "MOB ×6", "−3"]] },
          { "title": "Free Action", "text": "as many as make sense, on anybody's turn",
            "items": [
              { "term": "Talk", "text": "four words, not four sentences" },
              { "term": "Drop prone", "text": "standing up later costs your Move" },
              { "term": "Let go of something", "text": "" },
              { "term": "Look", "text": "" },
              { "term": "Activate a Power", "text": "on your turn, SFR on a utility or support power, up to your Rate of Use", "rulingSource": "2026-11-12 meeting: spending SFR is a free action (Decision 288); on your turn until Deighton rules otherwise" }
            ] },
          { "title": "Fast Action", "text": "one on your turn, one at Reset",
            "items": [
              { "term": "Reload", "text": "fresh magazine, grenade off the belt, arrow from the quiver; swap ammo type once per turn" },
              { "term": "Inject", "text": "battle chem or Nanomed Kit, yourself or somebody in reach" },
              { "term": "Activate an item", "text": "silver card, detonator, lights" },
              { "term": "Quick check", "text": "Tactics, Occult Lore, anything that doesn't need your hands" },
              { "term": "Shout", "text": "four words, not four sentences" }
            ] },
          { "title": "Standard Action", "text": "one per turn",
            "items": [
              { "term": "Attack", "text": "anything from a fist to a Hammerlock" },
              { "term": "Combat Maneuver", "text": "Martial Arts skill to Grapple, Knockdown, Disarm, Stun" },
              { "term": "Cast a spell", "text": "Spellcraft check, then an attack roll if it's aimed" },
              { "term": "Attack with a Power", "text": "SFR, up to your Rate of Use", "rulingSource": "2026-11-12 meeting: an attack made with a power is the Standard Action (Decision 288)" },
              { "term": "Full-attention work", "text": "breach, hack, drag somebody clear" }
            ] },
          { "title": "Stunt", "text": "once per round, replaces your entire turn",
            "items": [
              { "text": "Natural 4 or better and beat the opposed roll" },
              { "text": "Fall short on the die and it resolves as an ordinary roll" }
            ] }
        ] },
      { "id": "rof", "title": "Rate of fire", "bookSource": "0530 Quick Reference",
        "parts": [
          { "columns": ["Mode", "Rounds", "Roll", "Result"],
            "rows": [
              ["Single", "1", "+ACC", "Hit or miss. Kicker die. Called Shot available."],
              ["Burst", "3", "flat", "All three or none, as one packet."],
              ["Full Auto", "10", "−3", "One hit per point of differential, as one packet."]
            ] }
        ] },
      { "id": "armor", "title": "Armor and damage", "bookSource": "0530 Quick Reference",
        "parts": [
          { "items": [
              { "term": "Total the damage first.", "text": "Burst and Full Auto arrive as one packet." },
              { "term": "Then armor answers.", "text": "Roll PROT, add RES where the damage type allows. AP skips RES. Enemy armor is static." },
              { "text": "What’s left comes off Health Levels, left to right." },
              { "term": "Withering", "text": "heals only with rest and medicine, and not until you're clear of the source. Armor works as normal." },
              { "term": "Massive", "text": "skips all of the above. Strips Durability equal to the weapon's damage and takes 1 Health Level per 10 points of it, plus another if the armor drops to 0 or there was none. Those Levels don't come back with rest." },
              { "term": "Durability", "text": "1 point for every hit the armor stops outright. Anyone hit at all rolls once for wear at the end of the encounter, 1d4 to 1d10, depending on difficulty." },
              { "term": "At Durability 0", "text": "RES gone, PROT remains. Armor taken to 0 by Massive is scrap." }
            ] }
        ] },
      { "id": "hits", "title": "When a hit lands hard", "from": "hits" },
      { "id": "pain", "title": "Pain Levels", "from": "pain" },
      { "id": "recovery", "title": "Recovery", "from": "recovery" },
      { "id": "tags", "title": "Weapon tags", "from": "weaponTags" },
      { "id": "crank", "title": "CRANK", "from": "crank" },
      { "id": "skills", "title": "Skills", "from": "skills" },
      { "id": "powers", "title": "Powers", "from": "powers" },
      { "id": "equipment", "title": "Equipment", "from": "equipment" }
    ]
  },

  /* GM mode's gazetteer (Decision 242): the places, factions and powers the
     CRB's setting chapters name, read and searched in the City tab. `entries`
     are 1100's Territories, Zones, Supernatural Sites, Business Interests,
     Factions and the places Beyond NYTE City, and 1200's powers; `environments`
     are 1300's five kinds of ground. Every id is permanent (constraint 6), the
     book's name lower-cased with a leading "The" dropped. `territory` and
     `zone` point at entries of those kinds, and `zone` is set only where the
     book names a listed zone. `summary` is ours, one sentence; the book's prose
     stays the book's. Read only by GM mode: no character can observe it, so it
     moves no game-data version (Decision 68). */
  "gazetteer": {
    "entries": [
      {"id":"north-quarter","kind":"territory","name":"North Quarter","territory":null,"zone":null,"realWorld":"Maine, New Hampshire, Connecticut","summary":"Sparse forest and industrial corridors where independence is rewarded, visibility is punished, and the megacity's reach runs thin.","bookSource":"1100"},
      {"id":"northern-pines","kind":"zone","name":"Northern Pines","territory":"north-quarter","zone":null,"realWorld":"New Hampshire","summary":"One of the last zones where a person can disappear, fiercely resistant to outside corporate influence.","bookSource":"1100"},
      {"id":"iron-mountains","kind":"zone","name":"Iron Mountains","territory":"north-quarter","zone":null,"realWorld":"Appalachian Mountains","summary":"Brutal, off-grid terrain that eats evidence, used for clandestine manufacturing, weapons testing, and unregistered materials transit.","bookSource":"1100"},
      {"id":"riverlands","kind":"zone","name":"Riverlands","territory":"north-quarter","zone":null,"realWorld":"Hudson River Valley","summary":"Former Hudson Valley farmland where EcoFarm Industries and Orion Arms feud over contracts, security, and land access.","bookSource":"1100"},
      {"id":"connecticut-sector","kind":"zone","name":"Connecticut Sector","territory":"north-quarter","zone":null,"realWorld":null,"summary":"The quiet southern zone: expensive, insular, home to financial executives and attorneys, and more dangerous than its streets suggest.","bookSource":"1100"},
      {"id":"whispering-woods","kind":"site","name":"The Whispering Woods","territory":"north-quarter","zone":"northern-pines","realWorld":null,"summary":"Never-surveyed old-growth forest where teams return with gaps in their logs and nothing to say; locals keep rules about entering.","bookSource":"1100"},
      {"id":"abyssal-caverns","kind":"site","name":"The Abyssal Caverns","territory":"north-quarter","zone":"iron-mountains","realWorld":null,"summary":"What Appalachian Energy Corp cut into beneath the Iron Mountains, then sealed and called environmental contamination.","bookSource":"1100"},
      {"id":"appalachian-energy-corp","kind":"business","name":"Appalachian Energy Corp","territory":"north-quarter","zone":"iron-mountains","realWorld":null,"summary":"A renewable-energy success until a survey crew broke into something; it sealed the find and reorganized around keeping it sealed.","bookSource":"1100"},
      {"id":"ecofarm-industries","kind":"business","name":"EcoFarm Industries","territory":"north-quarter","zone":"riverlands","realWorld":null,"summary":"Holds the Riverlands' agricultural contracts on a sustainable-farming reputation, and is locked in a feud with Orion Arms.","bookSource":"1100"},
      {"id":"orion-arms","kind":"business","name":"Orion Arms","territory":"north-quarter","zone":"riverlands","realWorld":null,"summary":"A regional arms and security firm testing in the Riverlands forests, feuding with EcoFarm; Project Blackthorn hints at bigger plans.","bookSource":"1100"},
      {"id":"black-hand","kind":"faction","name":"The Black Hand","territory":"north-quarter","zone":"iron-mountains","realWorld":null,"summary":"A faceless paramilitary running arms trafficking and unregistered materials transit through the Iron Mountains; nobody knows who leads it.","bookSource":"1100"},
      {"id":"hermits","kind":"faction","name":"The Hermits","territory":"north-quarter","zone":"northern-pines","realWorld":null,"summary":"Northern Pines' frontier communities, run for forty years by Old Marta Reyes; getting properly introduced is worth the effort.","bookSource":"1100"},
      {"id":"central-city","kind":"territory","name":"Central City","territory":null,"zone":null,"realWorld":"Vermont, New York, Eastern Pennsylvania, Massachusetts, Rhode Island","summary":"The financial core and media capital, the most surveilled territory in the megalopolis, where information is the export.","bookSource":"1100"},
      {"id":"metro-core","kind":"zone","name":"Metro Core","territory":"central-city","zone":null,"realWorld":"NYC Metro","summary":"Financial capital, media headquarters, and the most crowded, surveilled zone, where megacorporations wage low-grade warfare on each other.","bookSource":"1100"},
      {"id":"capital-region","kind":"zone","name":"Capital Region","territory":"central-city","zone":null,"realWorld":"Harrisburg, PA","summary":"What remains of Pennsylvania's government plus a military-industrial presence, running on quiet, cleared, unglamorous competence.","bookSource":"1100"},
      {"id":"new-bostonia","kind":"zone","name":"New Bostonia","territory":"central-city","zone":null,"realWorld":"Boston Metro","summary":"The biotech and research corridor, where funding follows product roadmaps, Hammerlock is at home, and espionage is a paid job.","bookSource":"1100"},
      {"id":"techtopia","kind":"zone","name":"Techtopia","territory":"central-city","zone":null,"realWorld":"Albany Metro","summary":"Manufacturing and energy where CorpTech payroll, UBI, and the TAGless share neighborhoods; Central City's densest TAGless population.","bookSource":"1100"},
      {"id":"central-park","kind":"site","name":"Central Park","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Ground that has drawn people and things since long before the city; the park now closes at sunset.","bookSource":"1100"},
      {"id":"atlas-dynamics","kind":"business","name":"Atlas Dynamics","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Builds NCPD's law enforcement UAVs and civilian drones; those contracts make it a quiet, constant presence across Metro Core.","bookSource":"1100"},
      {"id":"bastion-mart","kind":"business","name":"Bastion Mart","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Groceries, hardware, electronics, and clothing with dense same-day delivery: civic infrastructure, or a quiet monopoly.","bookSource":"1100"},
      {"id":"colossus-construction","kind":"business","name":"Colossus Construction","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Has built NYTE City's foundations since before it had a name, and is so embedded nobody knows who owns it.","bookSource":"1100"},
      {"id":"continuum-health","kind":"business","name":"Continuum Health","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Healthcare, insurance, and pharmaceuticals in every Territory, with care quietly conditional on Çredit balance, which it calls tiered access.","bookSource":"1100"},
      {"id":"corptech-industries","kind":"business","name":"CorpTech Industries","territory":"central-city","zone":"techtopia","realWorld":null,"summary":"Techtopia's largest employer, with twelve thousand on payroll, building the automation that emptied the zone's older plants.","bookSource":"1100"},
      {"id":"hammerlock-inc","kind":"business","name":"Hammerlock, Inc.","territory":"central-city","zone":"new-bostonia","realWorld":null,"summary":"Armor and weapons maker, strongest in reactive nanite armor, run ruthlessly by Silvia Strat behind a spotless public face.","bookSource":"1100"},
      {"id":"interstellar-r-d","kind":"business","name":"InterStellar R&D","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Cosmetic and fashion-forward cybernetics and bio-tech, some implants concealing cybernetics entirely; a major rival to Bushido Defenceworks.","bookSource":"1100"},
      {"id":"nexacorp","kind":"business","name":"Nexacorp","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Makes the SMARTLink neural-interface architecture licensed across the city's tech, ubiquitous in reach and invisible in branding.","bookSource":"1100"},
      {"id":"ridgeline-restoration","kind":"business","name":"Ridgeline Restoration","territory":"central-city","zone":"capital-region","realWorld":null,"summary":"Retrofits aging infrastructure and keeps older zones standing, getting the call when something Colossus built needs one more decade.","bookSource":"1100"},
      {"id":"eclipse","kind":"faction","name":"Eclipse","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"Controls most of Metro Core's drug trade, laundering, and extortion; rivals assume it has people inside the surveillance apparatus.","bookSource":"1100"},
      {"id":"forgekor","kind":"faction","name":"ForgeKor","territory":"central-city","zone":null,"realWorld":"nominally Central City; ForgeNodes off-grid","summary":"Sells weapon kits, schematics, and untraceable parts, everything but the final trigger pull, in plain sight through a loophole.","bookSource":"1100"},
      {"id":"rangers","kind":"faction","name":"The Rangers","territory":"central-city","zone":"metro-core","realWorld":null,"summary":"The Parks Service staff who handle the parks' other tenants, managing rather than enforcing; they'll talk if you come straight.","bookSource":"1100"},
      {"id":"volkov-group","kind":"faction","name":"The Volkov Group","territory":"central-city","zone":"new-bostonia","realWorld":null,"summary":"Corporate sabotage, espionage, and enforcement for hire in New Bostonia, under Alexei Volkov and roughly six hundred armed personnel.","bookSource":"1100"},
      {"id":"titan-security-solutions","kind":"faction","name":"Titan Security Solutions","territory":"central-city","zone":"capital-region","realWorld":null,"summary":"High-end protection for executives and VIPs, led by former general Jack Johnson, with roughly five hundred ex-service personnel.","bookSource":"1100"},
      {"id":"daedalus-belt","kind":"territory","name":"Daedalus Belt","territory":null,"zone":null,"realWorld":"New Jersey, Delaware, Maryland, Eastern Virginia, and Pennsylvania's Philadelphia corridor","summary":"A mid-Atlantic corridor of military infrastructure, ports, and pharma research where the defense industry has replaced much of government.","bookSource":"1100"},
      {"id":"liberty-yards","kind":"zone","name":"Liberty Yards","territory":"daedalus-belt","zone":null,"realWorld":"Philadelphia","summary":"Philadelphia, Metro Core's old rival, with deep, quiet research hospitals, pharma R&D, and biotech campuses across the Delaware.","bookSource":"1100"},
      {"id":"gateway","kind":"zone","name":"Gateway","territory":"daedalus-belt","zone":null,"realWorld":"Newark, NJ","summary":"Everything passes through its ports and freight corridors; NeuroNet and TransitCorp contest them while the Dockside Devils take a cut.","bookSource":"1100"},
      {"id":"neo-jersey","kind":"zone","name":"Neo Jersey","territory":"daedalus-belt","zone":null,"realWorld":"Northern NJ","summary":"Finance and media stacked together, more glamorous than it is; Bushido Defenceworks keeps offices here, as does Orion Arms.","bookSource":"1100"},
      {"id":"garden-state","kind":"zone","name":"Garden State","territory":"daedalus-belt","zone":null,"realWorld":"Southern NJ","summary":"The industrial engine behind Metro Core's skyline, where corporations effectively are local government and licensed vendors blur into CRANK contacts.","bookSource":"1100"},
      {"id":"delmarva","kind":"zone","name":"Delmarva","territory":"daedalus-belt","zone":null,"realWorld":"Delaware, Maryland, Eastern VA","summary":"The most militarized zone in the city, home to Cerberus Security and Hillcrest Pharmaceuticals, where curiosity is an unproductive habit.","bookSource":"1100"},
      {"id":"arcadia-bay","kind":"zone","name":"Arcadia Bay","territory":"daedalus-belt","zone":null,"realWorld":"Chesapeake Bay","summary":"A Chesapeake coast losing to rising seas, both badly damaged and economically active; Arcadia Industries and Synthetix operate here.","bookSource":"1100"},
      {"id":"tidewater","kind":"zone","name":"Tidewater","territory":"daedalus-belt","zone":null,"realWorld":"Hampton Roads, VA","summary":"Hampton Roads, a military hub dominated by Aegis, Irongate, and Vanguard, where quiet traffic matters as much as the record.","bookSource":"1100"},
      {"id":"phantom-ports","kind":"site","name":"The Phantom Ports","territory":"daedalus-belt","zone":"gateway","realWorld":null,"summary":"Derelict wharves bypassed by Gateway's expansion that nobody will touch, after construction crews walked off following the third incident.","bookSource":"1100"},
      {"id":"sunken-cathedral","kind":"site","name":"The Sunken Cathedral","territory":"daedalus-belt","zone":"arcadia-bay","realWorld":null,"summary":"Something old uncovered by Arcadia's salvage crews, matching no architectural record, with three survey teams filing contradictory reports.","bookSource":"1100"},
      {"id":"dismal-swamp","kind":"site","name":"The Dismal Swamp","territory":"daedalus-belt","zone":"tidewater","realWorld":null,"summary":"A very old, protective, territorial presence in a swamp long a refuge for freedom seekers; survey crews return silent.","bookSource":"1100"},
      {"id":"aegis-defense-solutions-ads","kind":"business","name":"Aegis Defense Solutions (ADS)","territory":"daedalus-belt","zone":"delmarva","realWorld":null,"summary":"The eastern seaboard's dominant defense contractor, owning Delmarva, heavy in Tidewater, and never troubled by where its work comes from.","bookSource":"1100"},
      {"id":"arcadia-industries","kind":"business","name":"Arcadia Industries","territory":"daedalus-belt","zone":"arcadia-bay","realWorld":null,"summary":"Restores the Chesapeake coast through salvage and living shorelines, deciding like a business which stretches to save.","bookSource":"1100"},
      {"id":"bushido-defenceworks-bdf","kind":"business","name":"Bushido Defenceworks (BDF)","territory":"daedalus-belt","zone":"neo-jersey","realWorld":null,"summary":"Vehicles, robotics, and military hardware run by the Yamata clan for eighty years, with Shinsei Defense absorbed as a sub-brand.","bookSource":"1100"},
      {"id":"cerberus-security","kind":"business","name":"Cerberus Security","territory":"daedalus-belt","zone":"delmarva","realWorld":null,"summary":"Private security and enforcement staffed by augmented operators on lease from Hillcrest Pharmaceuticals; it does not recruit.","bookSource":"1100"},
      {"id":"irongate-heavy-industries","kind":"business","name":"Irongate Heavy Industries","territory":"daedalus-belt","zone":"tidewater","realWorld":null,"summary":"Sells vehicle armor and breach plating publicly, while leadership from Argus Defense Systems runs an unnamed R&D initiative beneath it.","bookSource":"1100"},
      {"id":"neuronet","kind":"business","name":"NeuroNet","territory":"daedalus-belt","zone":"gateway","realWorld":null,"summary":"A venture-funded logistics company with better routing AI, undercutting TransitCorp in Gateway but thin on relationships.","bookSource":"1100"},
      {"id":"reclaim-solutions","kind":"business","name":"Reclaim Solutions","territory":"daedalus-belt","zone":"delmarva","realWorld":null,"summary":"Shows up after accidents to clean up, document, and decide how much truth reaches the official report; contracts run city-wide.","bookSource":"1100"},
      {"id":"synthetix-corp","kind":"business","name":"Synthetix Corp","territory":"daedalus-belt","zone":"arcadia-bay","realWorld":null,"summary":"Synthetic biology and modified organisms, with a facility near the Sunken Cathedral and a quiet, unofficial interest in it.","bookSource":"1100"},
      {"id":"transitcorp","kind":"business","name":"TransitCorp","territory":"daedalus-belt","zone":"gateway","realWorld":null,"summary":"Gateway's incumbent freight mover, with four generations of relationships and routing systems a decade behind NeuroNet's.","bookSource":"1100"},
      {"id":"vanguard-systems","kind":"business","name":"Vanguard Systems","territory":"daedalus-belt","zone":"tidewater","realWorld":null,"summary":"Never left government service: General Briggs runs it, his bench came from the same commands, and it builds defense drones.","bookSource":"1100"},
      {"id":"red-hand","kind":"faction","name":"The Red Hand","territory":"daedalus-belt","zone":"garden-state","realWorld":null,"summary":"Human trafficking and racketeering run like a company through Garden State's freight corridors, violent only when efficient and never newsworthy.","bookSource":"1100"},
      {"id":"iron-fist","kind":"faction","name":"The Iron Fist","territory":"daedalus-belt","zone":"neo-jersey","realWorld":null,"summary":"A cybercrime syndicate of hackers, data thieves, and augmented enforcers whose real leverage is the information moving through the Belt.","bookSource":"1100"},
      {"id":"dockside-devils","kind":"faction","name":"The Dockside Devils","territory":"daedalus-belt","zone":"gateway","realWorld":null,"summary":"Control Gateway's waterfront; NeuroNet and TransitCorp both pay them; not sophisticated, but consistent, which in Gateway counts for more.","bookSource":"1100"},
      {"id":"marshals","kind":"faction","name":"The Marshals","territory":"daedalus-belt","zone":"tidewater","realWorld":null,"summary":"Aegis's field enforcement arm in Tidewater, moving through installations unstopped and answering to Aegis, not any authority in the zone.","bookSource":"1100"},
      {"id":"welterworth-commons","kind":"territory","name":"Welterworth Commons","territory":null,"zone":null,"realWorld":"Washington DC, Virginia, North Carolina","summary":"From the Potomac through the Carolinas: a hollowed-out federal seat, southern finance, a research corridor, and farmland.","bookSource":"1100"},
      {"id":"capital-heights","kind":"zone","name":"Capital Heights","territory":"welterworth-commons","zone":null,"realWorld":"DC Metro","summary":"The hollowed-out federal government amid corporate neighbors, where Capitol Dynamics and The Public Trust operate and decisions happen in boardrooms.","bookSource":"1100"},
      {"id":"old-dominion","kind":"zone","name":"Old Dominion","territory":"welterworth-commons","zone":null,"realWorld":"Richmond, VA","summary":"Richmond, with generational wealth and a Sector administration that still holds real authority and treats disruption as weather.","bookSource":"1100"},
      {"id":"blue-ridge-corridor","kind":"zone","name":"Blue Ridge Corridor","territory":"welterworth-commons","zone":null,"realWorld":"Western Virginia","summary":"The BRC: a transit zone through the mountain passes, with small stubborn towns that know which ridgelines to leave alone.","bookSource":"1100"},
      {"id":"research-triangle","kind":"zone","name":"Research Triangle","territory":"welterworth-commons","zone":null,"realWorld":"Raleigh-Durham-Chapel Hill","summary":"University infrastructure and corporate R&D where the intellectual property is worth more than several territories' GDP and espionage is sophisticated.","bookSource":"1100"},
      {"id":"piedmont","kind":"zone","name":"Piedmont","territory":"welterworth-commons","zone":null,"realWorld":"Central and Coastal NC","summary":"Three regions held together by administrative convenience: AgriGen's automated farmland, a displaced coast, and the Greensboro–Winston-Salem corridor.","bookSource":"1100"},
      {"id":"queen-city","kind":"zone","name":"Queen City","territory":"welterworth-commons","zone":null,"realWorld":"Charlotte, NC","summary":"NYTE City's second financial center, where capital doesn't advertise or explain, and what moves through is legal, documented, and uninformative.","bookSource":"1100"},
      {"id":"capitol-cryptids","kind":"site","name":"The Capitol Cryptids","territory":"welterworth-commons","zone":"capital-heights","realWorld":null,"summary":"Tunnels beneath the old federal district have broken into chambers on no blueprint, and Mothman-class sightings have risen sharply.","bookSource":"1100"},
      {"id":"witch-s-circle","kind":"site","name":"The Witch's Circle","territory":"welterworth-commons","zone":"piedmont","realWorld":null,"summary":"Standing stones older than any European presence, broken by an AgriGen facility in the 2070s, now fenced off.","bookSource":"1100"},
      {"id":"old-pike","kind":"site","name":"The Old Pike","territory":"welterworth-commons","zone":"blue-ridge-corridor","realWorld":null,"summary":"A freight corridor where something large, black, and dog-shaped has been seen for three centuries; convoys arrive late, cargo intact.","bookSource":"1100"},
      {"id":"beast-of-bladenboro","kind":"site","name":"Beast of Bladenboro","territory":"welterworth-commons","zone":"piedmont","realWorld":null,"summary":"Sighted in 1954 and again for ten years in AgriGen's farmland, where it ignores the company's security protocols.","bookSource":"1100"},
      {"id":"agrigen","kind":"business","name":"AgriGen","territory":"welterworth-commons","zone":"piedmont","realWorld":null,"summary":"Owns GMO crop lines and autonomous farms end to end, feeding Piedmont and keeping the workers it displaced dependent.","bookSource":"1100"},
      {"id":"capitol-dynamics","kind":"business","name":"Capitol Dynamics","territory":"welterworth-commons","zone":"capital-heights","realWorld":null,"summary":"A conglomerate fused to what remains of the federal government; its contracts and a state's favors are increasingly one transaction.","bookSource":"1100"},
      {"id":"greenstar-energy","kind":"business","name":"GreenStar Energy","territory":"welterworth-commons","zone":"capital-heights","realWorld":null,"summary":"Undercutting solar and wind provider whose CEO Mark Johnson sincerely advocates the environment and has refused three Capitol Dynamics offers.","bookSource":"1100"},
      {"id":"meridian-trust","kind":"business","name":"Meridian Trust","territory":"welterworth-commons","zone":"queen-city","realWorld":null,"summary":"The Queen City tower's older bank, holding perpetual accounts, asking no questions, and trusted with wealth that outlives its owners.","bookSource":"1100"},
      {"id":"pinebridge-medical","kind":"business","name":"Pinebridge Medical","territory":"welterworth-commons","zone":"blue-ridge-corridor","realWorld":null,"summary":"Mobile clinics with barter-friendly billing where Continuum's network thins; in many communities its week is the only medicine.","bookSource":"1100"},
      {"id":"shenandoah-freight","kind":"business","name":"Shenandoah Freight","territory":"welterworth-commons","zone":"blue-ridge-corridor","realWorld":null,"summary":"An automated Blue Ridge railyard that runs lights-out because nobody will work its nights.","bookSource":"1100"},
      {"id":"clearing-house","kind":"faction","name":"The Clearing House","territory":"welterworth-commons","zone":"research-triangle","realWorld":null,"summary":"A brokerage that takes hot research, launders its provenance, and resells it; the Triangle's corporations hate and use it.","bookSource":"1100"},
      {"id":"dominion-authority","kind":"faction","name":"The Dominion Authority","territory":"welterworth-commons","zone":"old-dominion","realWorld":null,"summary":"Virginia's Sector government, a real bureaucracy of old families that sells permits and permission rather than access.","bookSource":"1100"},
      {"id":"green-hand","kind":"faction","name":"The Green Hand","territory":"welterworth-commons","zone":"piedmont","realWorld":null,"summary":"Eco-saboteurs working precisely against AgriGen's automation, with nothing burning and nothing registering until the yield reports arrive.","bookSource":"1100"},
      {"id":"public-trust","kind":"faction","name":"The Public Trust","territory":"welterworth-commons","zone":"capital-heights","realWorld":null,"summary":"Lobbyists, former officials, and operators translating between government and corporate interest, whose aims get served under any administration.","bookSource":"1100"},
      {"id":"greenwall","kind":"territory","name":"Greenwall","territory":null,"zone":null,"realWorld":"South Carolina","summary":"All of South Carolina, from a packaged coastline through extraction country to the Appalachian west; the name outlived the forest.","bookSource":"1100"},
      {"id":"lowcountry","kind":"zone","name":"Lowcountry","territory":"greenwall","zone":null,"realWorld":"Charleston","summary":"Charleston: preserved, monetized history over the Gullah Geechee corridor, with the Southern Syndicate controlling much of the zone's money.","bookSource":"1100"},
      {"id":"sandhills","kind":"zone","name":"Sandhills","territory":"greenwall","zone":null,"realWorld":"Columbia","summary":"Columbia: smokestacks and processing complexes, where Carolina Energy Solutions' regional monopoly makes labor organizing theoretical.","bookSource":"1100"},
      {"id":"upstate","kind":"zone","name":"The Upstate","territory":"greenwall","zone":null,"realWorld":"Greenville-Spartanburg, SC","summary":"Greenville-Spartanburg: closed mills replaced by foreign-owned factories that decide elsewhere; it works, in the narrow sense.","bookSource":"1100"},
      {"id":"blue-ridge-refuge","kind":"zone","name":"Blue Ridge Refuge","territory":"greenwall","zone":null,"realWorld":"Northwestern SC","summary":"Where development thins into the Appalachians, and off-grid communities live beside a range that doesn't always return their regard.","bookSource":"1100"},
      {"id":"verdant-hollow","kind":"site","name":"The Verdant Hollow","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"Old-growth coastal forest that resists development by means nobody can explain, said to be guarded by the Greenwall Guardians.","bookSource":"1100"},
      {"id":"swamp-of-shadows","kind":"site","name":"Swamp of Shadows","territory":"greenwall","zone":"sandhills","realWorld":null,"summary":"Once Sparkleberry Swamp: blackwater cypress that claims people, surveyed twice by Carolina Energy Solutions and abandoned both times.","bookSource":"1100"},
      {"id":"appalachian-veil","kind":"site","name":"Appalachian Veil","territory":"greenwall","zone":"blue-ridge-refuge","realWorld":null,"summary":"A strange stretch of the range with cryptid sightings, vanishing hikers, and rumors of a doorway to somewhere else.","bookSource":"1100"},
      {"id":"carolina-energy-solutions","kind":"business","name":"Carolina Energy Solutions","territory":"greenwall","zone":"sandhills","realWorld":null,"summary":"A near-monopoly on Sandhills power and extraction that installed its own governor; the lights are a leash.","bookSource":"1100"},
      {"id":"coastal-resilience-health","kind":"business","name":"Coastal Resilience Health","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"Disaster medicine that stayed pointed at the emergency, deploying clinics where the coast loses; it twice publicly refused Continuum's offers.","bookSource":"1100"},
      {"id":"eurospan-industries","kind":"business","name":"Eurospan Industries","territory":"greenwall","zone":"upstate","realWorld":null,"summary":"A Brussels-registered facility on a former mill site, paying well, fenced high, with implant-enforced NDAs hiding what's produced.","bookSource":"1100"},
      {"id":"evergreen-holdings","kind":"business","name":"Evergreen Holdings","territory":"greenwall","zone":"sandhills","realWorld":null,"summary":"Flood mitigation and storm-resilient development; the one Sandhills company whose business improves as things worsen.","bookSource":"1100"},
      {"id":"palmetto-resorts","kind":"business","name":"Palmetto Resorts","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"Old-money Charleston hospitality selling discretion, with unlicensed Monte Carlo Nights and a long arrangement with the Southern Syndicate.","bookSource":"1100"},
      {"id":"sunset-resorts","kind":"business","name":"Sunset Resorts","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"Palmetto's newer-money rival, building on the sea islands and paying the Syndicate promptly, believing the matter closed.","bookSource":"1100"},
      {"id":"blue-ridge-brotherhood","kind":"faction","name":"The Blue Ridge Brotherhood","territory":"greenwall","zone":"blue-ridge-refuge","realWorld":null,"summary":"A secretive order with deep knowledge of the Veil's currents; hard to find, and worse to be found by.","bookSource":"1100"},
      {"id":"greenwall-guardians","kind":"faction","name":"The Greenwall Guardians","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"Eco-warriors, urban druids, and Arcanists protecting surviving sanctuaries, the Verdant Hollow chief among them; they do not negotiate about land.","bookSource":"1100"},
      {"id":"midnight-sons","kind":"faction","name":"The Midnight Sons","territory":"greenwall","zone":"blue-ridge-refuge","realWorld":null,"summary":"Former liquor runners now trafficking drugs and laundering, on the same roads, routes, and families as before.","bookSource":"1100"},
      {"id":"razor-blades","kind":"faction","name":"The Razor Blades","territory":"greenwall","zone":"sandhills","realWorld":null,"summary":"A violent Sandhills gang in weapons, trafficking, and racketeering, held at its present size by the Southern Syndicate.","bookSource":"1100"},
      {"id":"remnants","kind":"faction","name":"The Remnants","territory":"greenwall","zone":"upstate","realWorld":null,"summary":"Surgeons and safe houses removing corporate cybernetics, such as compliance hardware and monitoring implants, starting in the Upstate.","bookSource":"1100"},
      {"id":"southern-syndicate","kind":"faction","name":"The Southern Syndicate","territory":"greenwall","zone":"lowcountry","realWorld":null,"summary":"The arrangement between Greenwall's black-market families: gambling, smuggling, protection, and ties to whoever writes local ordinance.","bookSource":"1100"},
      {"id":"southside-consortium","kind":"territory","name":"Southside Consortium","territory":null,"zone":null,"realWorld":"Georgia, Alabama, Florida","summary":"Georgia, Alabama, and Florida: a territory selling leisure and cargo, with a second economy running underneath the marketing.","bookSource":"1100"},
      {"id":"rocket-city","kind":"zone","name":"Rocket City","territory":"southside-consortium","zone":null,"realWorld":"Huntsville, AL","summary":"Huntsville: classified research and defense-contractor campuses where weapons, propulsion, and orbital platforms are designed, quietly.","bookSource":"1100"},
      {"id":"atlantix","kind":"zone","name":"Atlantix","territory":"southside-consortium","zone":null,"realWorld":"Atlanta Metro, GA","summary":"Atlanta: the Consortium's logistical heart, run by Phoenix Dynamics, with the Serpents smuggling through the same channels.","bookSource":"1100"},
      {"id":"bonaventure","kind":"zone","name":"Bonaventure","territory":"southside-consortium","zone":null,"realWorld":"Savannah, GA","summary":"Savannah: colonial facades wearing corporate logos over a working port, the Consortium's quieter and more selective shipping alternative.","bookSource":"1100"},
      {"id":"gulf-coast","kind":"zone","name":"Gulf Coast","territory":"southside-consortium","zone":null,"realWorld":"Mobile, AL and Birmingham, AL","summary":"Mobile and Birmingham: floating infrastructure on the coast, a former steel town inland, and Forgeline Industrial headquartered in Mobile.","bookSource":"1100"},
      {"id":"southport","kind":"zone","name":"Southport","territory":"southside-consortium","zone":null,"realWorld":"Jacksonville, FL","summary":"Jacksonville: banking, logistics, and a naval presence; the Consortium's most stable zone, where certain problems get handled without reports.","bookSource":"1100"},
      {"id":"wonderland","kind":"zone","name":"Wonderland","territory":"southside-consortium","zone":null,"realWorld":"Orlando, FL","summary":"Orlando: the pleasure capital, where parks gave way to adult entertainment; a trip there means something in the drug trade.","bookSource":"1100"},
      {"id":"space-coast","kind":"zone","name":"Space Coast","territory":"southside-consortium","zone":null,"realWorld":"Cape Canaveral, FL","summary":"Cape Canaveral: launch pads, research campuses, and Stellar Horizons, with a rhythm set by launch windows and holds.","bookSource":"1100"},
      {"id":"suncoast-city","kind":"zone","name":"Suncoast City","territory":"southside-consortium","zone":null,"realWorld":"Tampa Bay and St. Petersburg, FL","summary":"Tampa Bay: tourism and nightlife owned largely by SunTech, with a black market beneath and a cult promising transcendence.","bookSource":"1100"},
      {"id":"magic-city","kind":"zone","name":"Magic City","territory":"southside-consortium","zone":null,"realWorld":"Miami Metro","summary":"Miami: Latin American capital and international finance on porous ground that is going under, where flood infrastructure is an amenity.","bookSource":"1100"},
      {"id":"wormwood-swamp","kind":"site","name":"Wormwood Swamp","territory":"southside-consortium","zone":null,"realWorld":"Okefenokee Swamp, southeast of Atlantix","summary":"A mist-choked wetland the logistics empire never touched, where shapes are said to take those who come looking.","bookSource":"1100"},
      {"id":"birmingham-blight","kind":"site","name":"Birmingham Blight","territory":"southside-consortium","zone":null,"realWorld":"Birmingham, AL","summary":"Forgeline's dark plants and welded shafts, patrolled by a skeleton crew, where people vanished or came out with irreconcilable stories.","bookSource":"1100"},
      {"id":"colonial-park","kind":"site","name":"Colonial Park","territory":"southside-consortium","zone":"bonaventure","realWorld":null,"summary":"Bonaventure's fever pits and unmarked burials, paved over beneath the squares; crews work around what they hit and file nothing.","bookSource":"1100"},
      {"id":"elysium-fields","kind":"site","name":"Elysium Fields","territory":"southside-consortium","zone":null,"realWorld":"Florida Everglades","summary":"Sixty miles of Everglades sawgrass where nothing is watching, and bodies, vehicles, hardware, and fortunes go to disappear.","bookSource":"1100"},
      {"id":"clearwater-logistics","kind":"business","name":"Clearwater Logistics","territory":"southside-consortium","zone":"southport","realWorld":null,"summary":"A freight forwarder specializing in the paperwork that doesn't get filed; it makes the illegitimate look boring and survive audit.","bookSource":"1100"},
      {"id":"forgeline-industrial","kind":"business","name":"Forgeline Industrial","territory":"southside-consortium","zone":"gulf-coast","realWorld":null,"summary":"Steel supplier whose deepest Birmingham shaft reached something unfiled; it sealed the shafts, moved to Mobile, and keeps guards behind.","bookSource":"1100"},
      {"id":"highwater-development","kind":"business","name":"Highwater Development","territory":"southside-consortium","zone":"magic-city","realWorld":null,"summary":"Sells time rather than property, pricing parcels by their years above water; the water arrives early everywhere except its parcels.","bookSource":"1100"},
      {"id":"phoenix-dynamics","kind":"business","name":"Phoenix Dynamics","territory":"southside-consortium","zone":"atlantix","realWorld":null,"summary":"Controls Atlantix's rail, air, and highway infrastructure, sincerely committed to efficiency, and entangled with the Serpents' freight.","bookSource":"1100"},
      {"id":"redstone-systems","kind":"business","name":"Redstone Systems","territory":"southside-consortium","zone":"rocket-city","realWorld":null,"summary":"Designs propulsion and orbital-defense systems under quiet contracts, while untraceable prototypes a generation ahead keep surfacing on the black market.","bookSource":"1100"},
      {"id":"stellar-horizons","kind":"business","name":"Stellar Horizons","territory":"southside-consortium","zone":"space-coast","realWorld":null,"summary":"NYTE City's only orbital-scale entity, dominating the Cape Canaveral corridor and building low-orbit platforms for unmatched overwatch.","bookSource":"1100"},
      {"id":"suntech-enterprises","kind":"business","name":"SunTech Enterprises","territory":"southside-consortium","zone":"suncoast-city","realWorld":null,"summary":"Owns enough of Suncoast City's resorts and casinos that competition is fiction: a dozen brands, one destination for the Çredits.","bookSource":"1100"},
      {"id":"tideline-outfitters","kind":"business","name":"Tideline Outfitters","territory":"southside-consortium","zone":"wonderland","realWorld":null,"summary":"A duty-free-in-spirit chain of beachwear, souvenirs, and overpriced convenience in every tourist zone, shopped by locals only by necessity.","bookSource":"1100"},
      {"id":"factors","kind":"faction","name":"The Factors","territory":"southside-consortium","zone":"bonaventure","realWorld":null,"summary":"Bonaventure's shippers, dockworkers, and customs handlers who can make a container arrive without arriving; they sell reliability, not muscle.","bookSource":"1100"},
      {"id":"serpents","kind":"faction","name":"The Serpents","territory":"southside-consortium","zone":"atlantix","realWorld":null,"summary":"Atlantix's dominant criminal organization, smuggling quietly alongside Phoenix Dynamics; members earn their place with small deliberate falls.","bookSource":"1100"},
      {"id":"transcendent-path","kind":"faction","name":"The Transcendent Path","territory":"southside-consortium","zone":"suncoast-city","realWorld":null,"summary":"A cult that genuinely improves its members while a nest of vampires feeds on their feeling; the Court is watching.","bookSource":"1100"},
      {"id":"cascadia","kind":"region","name":"Cascadia","territory":null,"zone":null,"realWorld":"Seattle, Portland, and the Puget Sound corridor","summary":"Seattle to Portland: self-sufficient timber and hydro country built for rain, with unresolved forest gaps that crews work around.","bookSource":"1100"},
      {"id":"golden-gate","kind":"region","name":"Golden Gate","territory":null,"zone":null,"realWorld":"the San Francisco Bay, from Sonoma to San Jose","summary":"The San Francisco Bay: old, quiet money held in families and endowments, polite, and almost impossible for newcomers to enter.","bookSource":"1100"},
      {"id":"southland","kind":"region","name":"Southland","territory":null,"zone":null,"realWorld":"the Los Angeles basin and the Long Beach port complex","summary":"The Los Angeles basin and Long Beach port, where logistics employs far more than entertainment and neighborhoods act as towns.","bookSource":"1100"},
      {"id":"maricopa","kind":"region","name":"Maricopa","territory":null,"zone":null,"realWorld":"the Phoenix metro, central Arizona","summary":"The Phoenix metro: five million people on aqueduct water and surplus solar, organized around heat and dependent on allocations holding.","bookSource":"1100"},
      {"id":"neon-oasis","kind":"region","name":"Neon Oasis","territory":null,"zone":null,"realWorld":"Las Vegas","summary":"Las Vegas: gaming, hospitality, and the Soul Market, comfortable with its reputation and documented in detail nobody releases.","bookSource":"1100"},
      {"id":"concordia","kind":"region","name":"Concordia","territory":null,"zone":null,"realWorld":"the Colorado Front Range","summary":"The real federal government, in a hardened complex under the Colorado Front Range, held in reserve against NYTE City's overreach.","bookSource":"1100"},
      {"id":"deep-water","kind":"region","name":"Deep Water","territory":null,"zone":null,"realWorld":"Houston and the Gulf ship channel","summary":"Houston: the country's busiest port by tonnage, petrochemical-heavy, answering every Gulf threat by building something larger.","bookSource":"1100"},
      {"id":"crescent-city","kind":"region","name":"Crescent City","territory":null,"zone":null,"realWorld":"New Orleans and the Delta","summary":"New Orleans: below river level behind levees, with a thin veil and open, three-century traditions taught within families.","bookSource":"1100"},
      {"id":"twin-cities","kind":"region","name":"Twin Cities","territory":null,"zone":null,"realWorld":"Minneapolis-St. Paul","summary":"Minneapolis-St. Paul: the last major metro before farmland and forest, with old institutions, medical research, and unspoken social rules.","bookSource":"1100"},
      {"id":"portage","kind":"region","name":"Portage","territory":null,"zone":null,"realWorld":"Chicago and the southern Lake Michigan shore","summary":"Chicago: a rail, grain, and freight hub that everything crossing the continent passes, where discretion is an operating requirement.","bookSource":"1100"},
      {"id":"motor-city","kind":"region","name":"Motor City","territory":null,"zone":null,"realWorld":"Detroit and the Great Lakes industrial corridor","summary":"Detroit: the interior's manufacturing center, running on a fraction of the old workforce, with strong labor organizing and long memories.","bookSource":"1100"},
      {"id":"covenant-medical","kind":"power","group":"Corporations","name":"Covenant Medical","territory":null,"zone":null,"realWorld":null,"summary":"The clinical and research arm of Covenant University in Liberty Yards, whose lineage includes the NCI architecture behind cybernetic integration.","bookSource":"1200"},
      {"id":"darksun-inc","kind":"power","group":"Corporations","name":"DarkSun, Inc.","territory":null,"zone":null,"realWorld":null,"summary":"Operates in nearly every niche from Metro Core, with agriculture, robotics, and long-running defense contracts carrying most of the revenue.","bookSource":"1200"},
      {"id":"hillcrest-pharmaceuticals","kind":"power","group":"Corporations","name":"Hillcrest Pharmaceuticals","territory":null,"zone":null,"realWorld":null,"summary":"A famed genetic-medicine company in Delmarva that also runs compartmentalized private divisions for human experimentation and combat biomodification.","bookSource":"1200"},
      {"id":"hyde-dynomat","kind":"power","group":"Corporations","name":"Hyde Dynomat","territory":null,"zone":null,"realWorld":null,"summary":"Supplies the technology inside other companies' products from Metro Core, growing steadily without ever being the story.","bookSource":"1200"},
      {"id":"neurodyne-industries","kind":"power","group":"Corporations","name":"Neurodyne Industries","territory":null,"zone":null,"realWorld":null,"summary":"Builds LINK peripherals and the NeuraLINK jack from Metro Core; a jacked user's mind is exposed to whatever waits beyond.","bookSource":"1200"},
      {"id":"unseen-court","kind":"power","group":"The Unseen Court","name":"The Unseen Court","territory":null,"zone":null,"realWorld":null,"summary":"The collective name for NYTE City's old powers, and the body the four houses seat when a matter needs deciding.","bookSource":"1200"},
      {"id":"vampire","kind":"power","group":"The Unseen Court","name":"Vampire","territory":null,"zone":null,"realWorld":null,"summary":"The oldest money in NYTE City, with a single point of failure: if Vasile, its Prince, dies, all vampires end.","bookSource":"1200"},
      {"id":"werewolf","kind":"power","group":"The Unseen Court","name":"Werewolf","territory":null,"zone":null,"realWorld":null,"summary":"The only house whose people hold jobs, bound to guard against what lies beyond the veil, yet also hunting people.","bookSource":"1200"},
      {"id":"deadmen","kind":"power","group":"The Unseen Court","name":"Deadmen","territory":null,"zone":null,"realWorld":null,"summary":"The dead who did not finish, aware and slowed, here before the other houses; humans are food to them.","bookSource":"1200"},
      {"id":"fae","kind":"power","group":"The Unseen Court","name":"Fae","territory":null,"zone":null,"realWorld":null,"summary":"Outside the city yet holding a seat, trading in bargains that are real and rarely what the other party understood.","bookSource":"1200"},
      {"id":"chrome-berets","kind":"power","group":"Other Guys","name":"The Chrome Berets","territory":null,"zone":null,"realWorld":null,"summary":"DarkSun's rentable standing army, defined by what it refuses: espionage, sabotage, blackmail, and the quiet work firms like Cerberus do.","bookSource":"1200"},
      {"id":"goblin-market","kind":"power","group":"Other Guys","name":"The Goblin Market","territory":null,"zone":null,"realWorld":null,"summary":"A market in a pocket dimension selling what can't be sold elsewhere; the city's only neutral ground, under non-negotiable Laws.","bookSource":"1200"},
      {"id":"quorum","kind":"power","group":"Other Guys","name":"QUORUM","territory":null,"zone":null,"realWorld":null,"summary":"A system commissioned in 2031 to advise on lending that, by 2070, was Queen City's financial architecture itself.","bookSource":"1200"},
      {"id":"seraphim","kind":"power","group":"Other Guys","name":"The Seraphim","territory":null,"zone":null,"realWorld":null,"summary":"A Covenant Medical outreach initiative running clinics where Continuum thins; the care is real, and so is the data.","bookSource":"1200"},
      {"id":"technomancers","kind":"power","group":"Other Guys","name":"The Technomancers","territory":null,"zone":null,"realWorld":null,"summary":"Rocket City engineers who caught something in 2076 that redlined their instruments; Stellar Horizons claimed their work as company IP.","bookSource":"1200"},
      {"id":"watchers","kind":"power","group":"Other Guys","name":"The Watchers","territory":null,"zone":null,"realWorld":null,"summary":"The agency formed during expansion to document persons of note and liaise with the Court; the job became damage control.","bookSource":"1200"}
    ],
    "environments": [
      {"id":"combat-zones","name":"Combat Zones","summary":"Ground the city stopped fixing, where residents make their own arrangements and nothing works: no response, no record, no consequence.","bookSource":"1300"},
      {"id":"genius-loci","name":"Genius Loci","summary":"A place that woke up: the somewhere itself is aware and cannot move, and speaks through weather, wildlife, and footing.","bookSource":"1300"},
      {"id":"convergences","name":"Convergences","summary":"Where ley lines cross and pool, amplifying practitioners, rituals, and everything else there; not dangerous itself, but it attracts company.","bookSource":"1300"},
      {"id":"thin-places","name":"Thin Places","summary":"Where the separation between here and elsewhere has worn through, so distances, time, and corridors stop being reliable.","bookSource":"1300"},
      {"id":"gates","name":"Gates","summary":"A thin place that finished wearing through, or a hole left open; a few are stable enough to be routes.","bookSource":"1300"}
    ]
  },

  /* MAGIC -- merged from the CRB v4 Magic chapter (private/crb/0480_Magic.md),
     the archetype-INDEPENDENT half only (Decision 93). `domains` is the Glyph
     taxonomy; `spells` is the full Known-spell catalog (id + tier + domain +
     glyph + TN/TH/range/type/target/effect/duration/defending/overflow/tags);
     `spellTiers` documents the TN/TH per tier; `spellcraftRules` documents the roll, the five
     outcomes, Concentration, Sovereign Soul, Charging and the Known/Mastered
     progression as reference text (`formalizing` holds its two numbers, which the sheet reads; `floors` holds the bounds on a spell's TN and TH, which `Engine.spellNumbers` reads, Decision 339; `overflowX` holds the X a cast generates, +`perHit` per net Hit past TH and +`perTen` per 10, a 10 counting when the spell `works` (Manifest or Overflow) or only `pastTH`, which `Engine.spellcraft` reads, Decision 340) -- the same role `armorRules` plays, since
     per Decision 11 the app never rolls dice and nothing here executes. The Arcanist's Origins
     (Book/Blood/Bound) are not here either: they sit on the Arcanist, under its `origin` block (Decision 342),
     and reach a spell through a `spellMod` grant, Mastery's price and the starting count.
     `prepared` (Decision 344) is what the cast panel reads to make a Talisman or an Artifact: the forms that are made, not cast,
     their time unit and verb, the Degradable batch and the outcome copy. Two more Origin grants are read with it: `preparedTime` (free
     extended time on a form, Book's hour) and `talismanCharges` (extra charges by material, Blood's), each `{ type, discipline|material: [ids], amount }`.
     `potency` (Decision 345, flagged) is the table the improvised builder suggests from, `Engine.improvisedSuggestion`: each axis's chosen
     option adds its `steps` from the first tier (`combine: "add"`) or sets a floor under the tier (`"floor"`), the tier stops at the last one,
     and `glyphTH` is the TH each Glyph past the first adds. The book prints no such table; this one is the table's rule.
     The book's own dashes become `--` and `-` here. Counterspell and Silence
     are kept although the 2026-09-24 book dropped them: Magic still describes
     Counterspell, the Wardbreaker rod casts it, and a Grimoire may hold either
     (ids are immutable). Silence's Overflow keeps its old `[X]` for that
     reason. The book's Inscribed Spells sit in their real tier with a
     `disciplines` list, and `th` is the tier's: an Enchantment or Alchemy
     form's TH and time are `enchantmentTimeTable`'s row (Decision 136). */
  "domains": [
    { "id": "elements", "name": "Elements", "glyphs": ["Fire", "Lightning", "Water", "Air", "Earth"],
      "description": "Raw natural force -- energy in its most immediate forms: heat, current, pressure, flow, impact. Element spells tend toward direct effects: damage, environmental change, area control. The most legible spells to cast, and the most legible to defend against." },
    { "id": "force", "name": "Force", "glyphs": ["Shockwave", "Gravity", "Barrier", "Telekinesis", "Distortion"],
      "description": "The manipulation of objects through time and space. Force spells move things -- toward, away, together, apart, or not at all, or not yet. The Domain of leverage." },
    { "id": "matter", "name": "Matter", "glyphs": ["Stone", "Metal", "Wood", "Glass", "Flesh"],
      "description": "Physical substances and their properties -- hardening, softening, shaping, or transforming specific materials. Applied to Flesh, this is where healing lives." },
    { "id": "mind", "name": "Mind", "glyphs": ["Fear", "Compulsion", "Illusion", "Insight", "Memory"],
      "description": "Cognition and perception. Mind spells operate on what a target believes, remembers, or experiences, and leave no physical trace -- though the target almost always knows something happened." },
    { "id": "soul", "name": "Soul", "glyphs": ["Decay", "Wrath", "Vitality", "Spirit", "Binding"],
      "description": "Vital essence and spiritual energy. Soul spells work on the force that animates living things -- accelerating it, diminishing it, or redirecting it." }
  ],
  "spellTiers": [
    { "id": "cantrip", "name": "Cantrip", "tn": 7, "th": 1, "description": "The most reliable tier. A single net Hit is enough; the lower TN means more dice land, so a small pool still Manifests consistently." },
    { "id": "standard", "name": "Standard", "tn": 8, "th": 2, "description": "The working core of any Arcanist's practice -- roughly half of all Known spells sit here. Two net Hits is achievable with a moderate pool, but Duds start to matter." },
    { "id": "advanced", "name": "Advanced", "tn": 8, "th": 3, "description": "Die pool size genuinely changes outcomes. Three net Hits rewards Arcanists who have invested in Discipline rank; a small pool attempting this tier is gambling." },
    { "id": "superior", "name": "Superior", "tn": 8, "th": 4, "description": "The ceiling of Evocation. Four net Hits leaves a narrow margin even with a strong pool; the risk of Rupture never fully disappears here." }
  ],
  "spellTagGlossary": [
    { "id": "AOE", "description": "Affects an area rather than specific targets." },
    { "id": "DoT", "description": "Damage over multiple rounds." },
    { "id": "EMP", "description": "Interacts with electronics and cyberware." },
    { "id": "Fire", "description": "Can ignite flammable material." },
    { "id": "Cold", "description": "Can freeze liquids and make surfaces treacherous." },
    { "id": "Concentration", "description": "Held rather than released once it succeeds. While you hold it, one die is set aside from every Essence roll you make." },
    { "id": "Ench.", "description": "No Evocation form -- exists only as a Talisman." },
    { "id": "Alch.", "description": "No Evocation form -- exists only as an Artifact, a permanent working that spends no charges." },
    { "id": "AP", "description": "Armor Piercing, as the weapon tag: the spell bypasses the target's RES entirely. PROT still rolls." }
  ],
  "spellcraftRules": {
    "rollNote": "Assemble a d10 pool: Evocation rank for a live cast, Evocation + Enchantment rank when inscribing a Talisman, Evocation + Alchemy rank when inscribing an Artifact. Dice meeting or exceeding the spell's TN are Hits; a 1 is a Dud. A 10 is always a Hit and explodes -- roll and add another d10, which can explode again. Duds cancel Hits; what remains is net Hits, measured against the spell's TH.",
    "outcomes": {
      "overflow": "Net Hits exceed TH. The spell works and produces an additional effect: +1x per net Hit above TH, plus +1x per explosion. Known spells define what each x-tier produces; most list 1x and 2x+, and the 2x+ line applies at every tier above it -- at 4x, a spell that increases damage by ½ SP has increased it four times. Improvised Overflow is GM-determined.",
      "manifest": "Net Hits equal TH exactly. The spell works as intended -- no bonus, no shortfall.",
      "fizzle": "Net Hits fall short of TH and Duds don't exceed Hits. The Aether disperses. Nothing happens and nothing is owed.",
      "rupture": "Duds exceed Hits. TOL decreases by the degree of the Rupture (Duds minus Hits). A Rupture while formalizing a spell also sets its progress back by 1 successful cast.",
      "cascade": "A Rupture pushes TOL below zero. The Aether doesn't just fail, it breaks. Roll on the Cascade Table: 1d10 plus the Rupture's degree."
    },
    "exhaustion": "Exhaustion is TOL lost: a Rupture is Exhaustion equal to its degree. At zero or below you're Exhausted and can't make Spellcraft rolls until TOL is above zero again. Each hour of uninterrupted rest gives back 1 TOL; an interrupted hour doesn't count.",
    "floors": { "tn": { "min": 5, "max": 10 }, "th": { "min": 1, "byForm": { "enchantment": 2, "alchemy": 5 } } },
    "overflowX": { "perHit": 1, "perTen": 1, "tensWhen": "works" },
    "charging": { "standardAction": true, "tnReductionPerTurn": 1, "maxTurns": 3,
      "breakCheck": "Damage that lands forces a WILL Essence check (TN 8, TH 2); fail and the gathered Aether disperses, along with everything spent on it. Defending (Dodge/Parry/Scramble) leaves the charge intact. A successful Counterspell disperses it as well." },
    "concentration": { "tag": "Concentration", "diceEach": 1, "capDiscipline": "evocation",
      "text": "A Concentration spell is held once it succeeds. Each spell you hold sets aside one die from every Essence roll, and you can hold as many as your Evocation rank. You can let go of one at any time. Anything that would break your concentration, like taking damage, a Shock or going down, calls for a WILL Essence check; whether you keep the spell is not a yes or no, and your GM decides.",
      "checkText": "A WILL Essence check keeps it. Your GM sets the TN and TH.",
      "eachCheckText": "A WILL Essence check keeps each one. Your GM sets the TN and TH, and whether it is one check or one per spell.",
      "flagged": true, "flagNote": "F43: the TN and TH of the WILL Essence check that keeps a held spell, whether it is one check or one per spell, and whether a capped Arcanist with no dice left can still cast or keeps a 1-die floor (W87, Deighton)." },
    "sovereignSoul": { "note": "Any spell reaching into another person's body has to contend with the person inside it -- healing, transmutation, alteration, binding. Defined by the target being a living person, not by what the spell tries to do to them.",
      "willingConscious": "No modifier", "unconsciousAlly": "+1 TH", "unwilling": "+5 TH",
      "th": { "willingConscious": 0, "unconsciousAlly": 1, "unwilling": 5 } },
    "spellPower": { "discipline": "evocation", "stat": "WILL",
      "text": "Spell Power is Evocation rank + WILL. Effects that say \"SP\" or \"½ SP\" read it." },
    "spellAttack": { "discipline": "evocation", "stats": ["REF", "WILL"],
      "text": "Spell Attack is Evocation rank + REF + WILL, the scores themselves and not their bonuses. Offensive spells aimed at a target roll it against the target's defenses.",
      "flagged": true,
      "flagNote": "F64: do Pain and Conditions lower a Spell Attack? Pain takes from Skill Checks, a Condition's penalty comes off Skill Checks, and 0480 gives a Spell Attack as Evocation rank + REF + WILL with no word on either. The sheet leaves both out. Grappled's -5 to sophisticated movement has no number here; whether casting counts is part of the question. Deighton's to rule.",
      "playerNote": "Your Pain isn't in this number. Ask your GM whether it counts." },
    "startingSpells": { "countFrom": "TOL", "discipline": "evocation",
      "text": "A new Arcanist starts with TOL + the power level's roll of Known spells from the book, plus or minus their Origin's. At creation, a spell's TH can't be higher than your Evocation rank. After that, you can learn any spell." },
    "castingPool": { "discipline": "evocation",
      "beyond": "Beyond your pool. Only an exploding 10 reaches this TH." },
    "mastery": { "ipPerTH": 30, "thReduction": 1,
      "text": "Mastering a Known spell costs {n} IP × its TH, and takes 1 off its TH for good. A Mastered TH 1 spell needs no roll at all." },
    "forms": { "disciplines": ["evocation", "enchantment", "alchemy"],
      "text": "The same spell can exist as an Evocation, a Talisman or an Artifact: cast live, inscribed with Enchantment, or made permanent with Alchemy. A spell that lists its own disciplines exists only in those forms, at the Threshold and time the Enchantment table gives its tier." },
    "prepared": {
      "forms": ["enchantment", "alchemy"],
      "unit": { "enchantment": { "one": "hour", "many": "hours" }, "alchemy": { "one": "day", "many": "days" } },
      "made": { "enchantment": { "noun": "Talisman", "verb": "Inscribe" }, "alchemy": { "noun": "Artifact", "verb": "Make" } },
      "batch": { "material": "degradable", "tier": "cantrip", "countFrom": "enchantment", "perX": 1 },
      "fizzleText": "Nothing is corrupted. Try again after 1 {unit}.",
      "destroyedText": { "alchemy": "An Alchemical Rupture destroys the object outright, whatever it was made of." },
      "artifactText": "The Artifact holds. Its uses, and how long it rests between them, are set when it's designed, with your GM."
    },
    "castingRequiresVoice": "Shaping Aether requires the caster's voice, not necessarily volume. Gagged, silenced, underwater, or in a vacuum, the Aether does not answer.",
    "progression": {
      "improvised": "No fixed formula. The Arcanist describes the intended effect in terms of available Glyphs; the GM sets TN and TH from complexity (roughly +1 TH per Glyph chained) and determines any Overflow. Cannot exceed the ceiling set by WILL.",
      "known": "Formalizes after 10 x TH successful casts of the same Improvised spell, gaining a fixed TN, TH and defined Overflow. A Rupture during casting sets progress back by 1 successful cast. A spell learned from a teacher or copied from another grimoire starts Known.",
      "mastered": "Costs 30 IP x TH of the spell, or what your Origin says. Once Mastered, TH is reduced by 1. A Mastered TH 0 spell requires no roll at all -- it can't Rupture or Overflow, and it survives Exhaustion, since a roll was never required."
    },
    "formalizing": { "castsPerTH": 10, "ruptureSetback": 1 },
    "potency": {
      "flagged": true,
      "flagNote": "F60: is the improvised potency table right? 0480 prints none; this one is derived from the Known spells (AE6), for the team to try. Ken, Deighton.",
      "playerNote": "A suggestion, not the book's word. Your GM sets the final TN and TH.",
      "glyphTH": 1,
      "axes": [
        { "id": "damage", "name": "Damage", "combine": "add", "options": [
          { "id": "none", "name": "None", "steps": 0 },
          { "id": "half", "name": "½ SP, or a point or two", "steps": 0 },
          { "id": "full", "name": "SP", "steps": 1 },
          { "id": "double", "name": "SP × 2", "steps": 3 } ] },
        { "id": "protection", "name": "Protection", "combine": "add", "options": [
          { "id": "none", "name": "None", "steps": 0 },
          { "id": "absorb", "name": "Absorbs SP for a round", "steps": 0 },
          { "id": "absorb-more", "name": "Absorbs SP × 2, or SP and your net Hits", "steps": 1 } ] },
        { "id": "reach", "name": "Who it reaches", "combine": "add", "options": [
          { "id": "one", "name": "One target, or yourself and one ally", "steps": 0 },
          { "id": "several", "name": "Several targets, or a line", "steps": 1 },
          { "id": "area", "name": "An area up to 5m", "steps": 1 },
          { "id": "wide", "name": "An area of 10m or more", "steps": 2 } ] },
        { "id": "lingers", "name": "What it leaves", "combine": "add", "options": [
          { "id": "none", "name": "Nothing that lingers", "steps": 0 },
          { "id": "condition", "name": "A Condition, or an effect until it's shaken off", "steps": 1 } ] },
        { "id": "like", "name": "Most like", "combine": "floor", "options": [
          { "id": "cantrip", "name": "A Cantrip", "steps": 0 },
          { "id": "standard", "name": "A Standard spell", "steps": 1 },
          { "id": "advanced", "name": "An Advanced spell", "steps": 2 },
          { "id": "superior", "name": "A Superior spell", "steps": 3 } ] }
      ]
    },
    "teaching": {
      "taught": "The original Arcanist walks the student through their notation: 1 hour per Threshold, both present, no roll. The spell becomes Known.",
      "copiedCold": "From a library find or someone else's grimoire: 1 hour per Threshold working through the notation, then a Spellcraft roll (Evocation rank only) against the spell's own TN/TH. Manifest: the spell is Known. Fizzle: the hours are gone, try again. Rupture: the entry looks correct and isn't -- found out on the next cast. (Book Arcanists get a free second attempt on a Fizzle via Between the Lines -- archetype content, not encoded here.)"
    }
  },
  /* Cascade and Aberrations (Decision 106) -- merged from 0480_Magic.md's Cascade
     Table and Aberration Table and Appendix_Aberrations.md's three lists,
     2026-09-23. Rows are ranges on a physical roll the player enters; the
     engine looks them up (`Engine.cascade`) and never rolls (Decision 11).
     `cascadeTable` starts at 3 on purpose: casting needs TOL above zero, so a
     Rupture that drives it below zero is degree 2 or more, and 1d10 + 2 can't
     come in under 3. `max: null` is open-ended (12+).
     `aberrations` are the Cascade's list, NOT the Arcanist's creation-time
     Unique Aberrations -- those are the archetype's `specialization.options`
     and a different list. `as` names the Advantage or Disadvantage an entry
     works like, as the CRB prints it; it's display text, not a grant. Once the character has an
     Aberration (`trackers.aberrations`, Decision 110), `painLevels` adds to
     Pain like a Condition, `naturalHealingTimes` multiplies a rest's healing (Decision 236), and `adjust` moves a derived stat after its own
     floor, down to `aberrationRules.adjustFloor`. */
  "cascadeTable": {
    "die": "1d10",
    "rollNote": "Roll 1d10 and add the degree of the Rupture that caused it. The worse the failure, the worse the result.",
    "rows": [
      { "min": 3, "max": 4, "id": "cosmetic-mutation", "name": "Cosmetic Mutation", "effect": "A visible change — markings, glowing eyes, an altered voice. Lasts until TOL is fully restored." },
      { "min": 5, "max": 6, "id": "backlash", "name": "Backlash", "effect": "Spirit damage equal to your Spell Power.", "sp": { "effect": { "times": 1 } } },
      { "min": 7, "max": 8, "id": "temporary-aberration", "name": "Temporary Aberration", "aberration": "temporary", "effect": "Roll on the Aberration table. Lasts 8 hours." },
      { "min": 9, "max": 11, "id": "permanent-aberration", "name": "Permanent Aberration", "aberration": "permanent", "effect": "Roll on the Aberration table; treat a Good result as Neutral. Removed only by quest or ritual." },
      { "min": 12, "max": null, "id": "burned-out", "name": "Burned Out", "effect": "You cannot cast until a significant quest or ritual restores your connection to the Aether." }
    ]
  },
  "aberrationTable": {
    "die": "1d10",
    "note": "The GM chooses the specific Aberration from the rolled category.",
    "rows": [
      { "min": 1, "max": 3, "temporary": "good", "permanent": "neutral" },
      { "min": 4, "max": 7, "temporary": "neutral", "permanent": "neutral" },
      { "min": 8, "max": 10, "temporary": "bad", "permanent": "bad" }
    ]
  },
  "aberrationCategories": [
    { "id": "good", "name": "Good" },
    { "id": "neutral", "name": "Neutral" },
    { "id": "bad", "name": "Bad" }
  ],
  "aberrationRules": {
    "intro": "The Aether leaves marks. Good, Neutral, and Bad describe mechanical tendency rather than moral weight. An Aberration is simply the shape the Aether decided to leave behind.",
    "temporary": "A Temporary Aberration lasts 8 hours.",
    "permanent": "Permanent Aberrations cannot be removed with IP. Only a quest, ritual, or other significant event will undo one.",
    "noStacking": "An Aberration doesn't stack with itself. You have it or you don't.",
    "adjustFloor": 0,
    "adjustNote": "Drained can take maximum TOL below 1, never below 0. Current TOL doesn't move when it comes or goes: you rest the rest back."
  },
  "aberrations": [
    {"id": "aether-reservoir", "name": "Aether Reservoir", "category": "good", "description": "Once per day, recover 2 TOL at any time."},
    {"id": "animal-ken", "name": "Animal Ken", "category": "good", "as": "Animal Ken Advantage", "description": "Your attunement extends to all living creatures. Animals sense no threat from you and are instinctively non-hostile. MAG Essence checks to calm, befriend, or interact with animals use TN 6."},
    {"id": "aura-sight", "name": "Aura Sight", "category": "good", "as": "Aura Sight Advantage", "description": "The Aether flowing through living beings has become visible to you. You perceive the energy fields of living beings within WILL meters, through solid objects and walls. An aura shows power level, mood, and overall health."},
    {"id": "clean-blood", "name": "Clean Blood", "category": "good", "description": "+1 die to resist Poisoned. Ordinary toxins and intoxicants have no effect on you."},
    {"id": "danger-sense", "name": "Danger Sense", "category": "good", "as": "Danger Sense Advantage, Rank 3", "description": "The Aether whispers before danger arrives. You sense threat at distances up to 500 meters — direction without detail, presence without identity."},
    {"id": "echolocation", "name": "Echolocation", "category": "good", "description": "Your body emits involuntary Aetheric pulses during moments of focus, returning as awareness of the space around you. Within 9 meters, you detect the presence, size, and shape of objects and creatures regardless of visibility. Suppressed when you cannot make sound."},
    {"id": "eidetic-memory", "name": "Eidetic Memory", "category": "good", "as": "Eidetic Memory Advantage", "description": "Your recall has permanently sharpened. INT Essence checks for memory recall succeed automatically. Suppressed while incapacitated, suffering a head injury, or under the influence of drugs or toxins."},
    {"id": "electrocytes", "name": "Electrocytes", "category": "good", "description": "Charged nerve cells line your spine, generating a low electrical field. You passively sense electrically active objects and creatures within 3 meters. As a Standard Action, you can discharge it: ½ Spell Power Elemental damage to everything within 2 meters, and augmented targets must make a TECH Essence check or be DeSynced.", "sp": { "description": { "times": 0.5 } }},
    {"id": "inactive-camouflage", "name": "Inactive Camouflage", "category": "good", "description": "Photoreceptors have developed across your skin. While completely still, a REF Essence check, TN 8 TH 2, renders you visually transparent. Clothing and equipment are unaffected. Any movement ends the effect."},
    {"id": "magnetic-grip", "name": "Magnetic Grip", "category": "good", "description": "Your hands and feet cling to metal. You climb metal surfaces at full movement, and metal objects in your grip cannot be Disarmed."},
    {"id": "night-eyes", "name": "Night Eyes", "category": "good", "description": "Treat Dark visibility as Dim, and Blind as Dark.", "grants": [{"type": "visibility", "shift": {"dark": "dim", "blind": "dark"}, "on": ["attacks", "awareness"]}]},
    {"id": "quick-clot", "name": "Quick Clot", "category": "good", "description": "Your blood closes wounds almost as fast as they open. Bleeding ends on its own at the next Reset.", "resetEnds": ["bleeding"],
     "flagged": true, "flagNote": "F50: does Bleeding tick once more at the Reset Quick Clot ends it? Built as: it ticks once, then ends (Decision 268, HQ22). Deighton.",
     "playerNote": "Whether Bleeding ticks once more before Quick Clot ends it isn't settled. The sheet ticks it once."},
    {"id": "steady-heart", "name": "Steady Heart", "category": "good", "description": "Mundane sources cannot make you Frightened."},
    {"id": "sure-step", "name": "Sure Step", "category": "good", "description": "Difficult Terrain costs you no extra movement, and does not hinder your Scramble."},
    {"id": "warded-flesh", "name": "Warded Flesh", "category": "good", "description": "+1 die on any defender check against a spell."},
    {"id": "bioluminescence", "name": "Bioluminescence", "category": "neutral", "description": "A soft glow emanates from part of your body. Roll 1d4 for its trigger: 1 — during or after spellcasting; 2 — at will; 3 — in darkness only; 4 — under emotional or physical stress. The color reflects your bond with the Aether, agreed with the GM. It cannot be suppressed once triggered."},
    {"id": "dense-frame", "name": "Dense Frame", "category": "neutral", "description": "Your body has grown impossibly heavy. +2 dice to resist being pushed, shoved, or knocked Prone. You sink in water and cannot swim."},
    {"id": "elemental-blood", "name": "Elemental Blood", "category": "neutral", "description": "Your blood has taken on an elemental quality. Roll 1d3: 1 — Fire, 2 — Cold, 3 — Lightning. Halve damage you take from that element. Anyone who strikes you unarmed or in melee takes ½ Spell Power Elemental damage.", "sp": { "description": { "times": 0.5 } }},
    {"id": "fast-metabolism", "name": "Fast Metabolism", "category": "neutral", "naturalHealingTimes": 2, "description": "Your cellular processes have accelerated. You heal twice as fast from rest and recover from conditions more quickly. Toxins and drugs — helpful ones included — run their course in half the time."},
    {"id": "fine-bristles", "name": "Fine Bristles", "category": "neutral", "description": "Thousands of near-invisible hairs register changes in airflow, pressure, and vibration. Within 3 meters, you detect movement and presence regardless of visibility."},
    {"id": "heterochromia", "name": "Heterochromia", "category": "neutral", "description": "Your eyes have become mismatched in color. Entirely cosmetic, but immediately recognizable to anyone who knows the signs."},
    {"id": "light-frame", "name": "Light Frame", "category": "neutral", "description": "Your body has grown impossibly light. Falls deal half damage. Pushes, shoves, and concussive force move you twice as far."},
    {"id": "medium", "name": "Medium", "category": "neutral", "as": "Medium Advantage", "description": "Your sensitivity has extended beyond the physical. You can perceive and, with effort, communicate with spirits and entities behind the veil. This draws the attention of things that notice such openness."},
    {"id": "mimetic-skin", "name": "Mimetic Skin", "category": "neutral", "description": "Chromatophores across your skin continuously shift to match nearby surfaces. Always active and cannot be suppressed. +3 to Stealth when not wearing heavy armor. This is ambient blending, not the active transparency of Inactive Camouflage.", "grants": [{"type": "checkMod", "amount": 3, "skills": ["stealth"], "whenText": "when not wearing heavy armor"}]},
    {"id": "nocturnal", "name": "Nocturnal", "category": "neutral", "description": "Your rhythms have permanently shifted toward the dark. +1 to all checks in Dim or Dark visibility, −1 to all checks in Bright.", "grants": [{"type": "visibility", "mod": {"dim": 1, "dark": 1, "bright": -1}, "on": ["checks"]}]},
    {"id": "ozone-trail", "name": "Ozone Trail", "category": "neutral", "description": "You carry a scent — ozone, incense, turned earth, something unplaceable. Anyone who has met you recognizes it, and anything that tracks by scent follows you easily."},
    {"id": "static-charge", "name": "Static Charge", "category": "neutral", "description": "Your touch shorts simple, non-hardened electronics, deliberately or not. Handling your own unshielded gear risks it."},
    {"id": "thought-projection", "name": "Thought Projection", "category": "neutral", "description": "Your surface thoughts broadcast involuntarily to Aetherically sensitive beings nearby. You cannot control what leaks, and you don't know what has."},
    {"id": "unreflected", "name": "Unreflected", "category": "neutral", "description": "Cameras, mirrors, and recordings capture you badly — blurred, delayed, or absent. You are nearly impossible to identify from footage. People who watch you in a mirror find it deeply unsettling."},
    {"id": "voltivorous", "name": "Voltivorous", "category": "neutral", "description": "Your body now draws on electrical current. Electrical damage heals you for half its amount instead of harming you. Go a day without absorbing at least 5 points of it, and you recover no TOL until you have."},
    {"id": "beacon", "name": "Beacon", "category": "bad", "as": "Monster Magnet Disadvantage", "description": "You radiate Aether like a lit window. Spirits, supernatural creatures, and other practitioners can sense you at a distance and find you without trying."},
    {"id": "drained", "name": "Drained", "category": "bad", "adjust": {"TOL": -2}, "description": "Your maximum TOL is reduced by 2."},
    {"id": "glossolalia", "name": "Glossolalia", "category": "bad", "description": "Your speech has fractured. Sound still comes out — words, sentences — but none of it is comprehensible, even to you. Written communication still works. So does Evocation, but whenever Duds appear in an Evocation roll, even on a successful cast, the GM decides how the Aether misread your intent. The effect is adjacent to what you attempted, but not quite it."},
    {"id": "hemophiliac", "name": "Hemophiliac", "category": "bad", "as": "Hemophiliac Disadvantage", "description": "Your blood no longer clots properly. Every wound keeps bleeding until treated."},
    {"id": "marked", "name": "Marked", "category": "bad", "description": "A visible sign of Aetheric exposure — scarring, discoloration, a pattern beneath the skin — that no makeup, clothing, or disguise fully hides. Anyone familiar with the signs knows what you are. −2 to Deception and Disguise to pass as ordinary. In a city where nobody practices openly, this is a problem.", "grants": [{"type": "checkMod", "amount": -2, "skills": ["deception", "disguise"], "whenText": "to pass as ordinary"}]},
    {"id": "paranoia", "name": "Paranoia", "category": "bad", "as": "Minor Insanity Disadvantage — Paranoia", "description": "Your sensitivity to the Aether has become indistinguishable from threat perception. You are always on edge, and trust comes hard. Something is always watching — and eventually, that may be correct."},
    {"id": "phantom-pain", "name": "Phantom Pain", "category": "bad", "painLevels": 1, "description": "You permanently operate at one Pain Level higher than your Health Levels indicate."},
    {"id": "slow-tide", "name": "Slow Tide", "category": "bad", "restHours": 2, "description": "TOL recovers at 1 point per 2 hours of rest rather than per hour."},
    {"id": "tremor", "name": "Tremor", "category": "bad", "description": "A fine, constant shake has settled into your hands. −1 die on Enchantment and Alchemy rolls."}
  ],
  "enchantmentMaterialCategories": [
    { "id": "degradable", "name": "Degradable", "examples": ["Paper", "Cloth"], "charges": 1,
      "onUse": "Destroyed. Nothing remains.", "onRupture": "Destroyed.", "recharging": "Not applicable -- fast to produce and cheap to replace." },
    { "id": "once-living", "name": "Once-Living", "examples": ["Wood", "Bone", "Leather"], "charges": 3,
      "onDepletion": "Becomes inert. Inscription remains visible but is magically exhausted. Object survives.",
      "onRupture": "Inscription corrupted. Object survives but must be re-inscribed before next use or recharge.",
      "recharging": "Must be re-inscribed before every recharge cycle. After re-inscription, 1 TOL per charge restored (TOL cannot be spent below 0)." },
    { "id": "inorganic-durable", "name": "Inorganic Durable", "examples": ["Stone", "Metal", "Glass", "Crystal"], "charges": 5,
      "onDepletion": "Becomes inert. Inscription remains visible and magically intact. Object survives.",
      "onRupture": "Inscription corrupted. Object survives but must be re-inscribed before recharging.",
      "recharging": "No re-inscription required after normal depletion -- 1 TOL per charge restored (TOL cannot be spent below 0). After a Rupture, re-inscription is required first." }
  ],
  "enchantmentTimeTable": [
    { "tier": "cantrip", "th": { "evocation": 1, "enchantment": 3, "alchemy": 6 }, "minTime": { "enchantment": "3 hours", "alchemy": "6 days" } },
    { "tier": "standard", "th": { "evocation": 2, "enchantment": 4, "alchemy": 7 }, "minTime": { "enchantment": "4 hours", "alchemy": "7 days" } },
    { "tier": "advanced", "th": { "evocation": 3, "enchantment": 5, "alchemy": 8 }, "minTime": { "enchantment": "5 hours", "alchemy": "8 days" } },
    { "tier": "superior", "th": { "evocation": 4, "enchantment": 6, "alchemy": 9 }, "minTime": { "enchantment": "6 hours", "alchemy": "9 days" } }
  ],
  "enchantmentExtendedTime": {
    "note": "Each additional hour (Enchantment) or day (Alchemy) beyond the minimum reduces the final Spellcraft TH by 1, before the roll is made, capped by Discipline rank. Enchantment TH never drops below 2; Alchemy TH never drops below 5. Time spent beyond the cap confers no further benefit.",
    "reductionCapByRank": { "1": 1, "2": 2, "3": 3, "4": 4, "5": 5 }
  },

  "spells": [
    { "id": "dart", "name": "Dart", "tier": "cantrip", "domain": "elements", "glyph": "Fire", "tn": 7, "th": 1, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or object", "effect": "½ SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Full Spell Power damage.", "2x+": "Full Spell Power damage, and the target is Burning." }, "sp": { "effect": { "times": 0.5 }, "overflow": { "1x": { "times": 1 }, "2x+": { "times": 1 } } }, "tags": ["Fire"], "flavorLine": "A focused mote of incendiary energy hurled at a single target. The first spell most Arcanists learn to throw, and the one they keep throwing." },
    { "id": "gust", "name": "Gust", "tier": "cantrip", "domain": "elements", "glyph": "Air", "tn": 7, "th": 1, "range": "Short", "spellType": "utility", "target": "1 person or object", "effect": "Push 1-2m", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Push distance increases by 2m.", "2x+": "Push distance increases by 2m, and the target is Prone." }, "flavorLine": "A short burst of wind directed at a target or object. No damage unless the environment makes the push dangerous -- which, in NYTE City, it often is." },
    { "id": "kindle", "name": "Kindle", "tier": "cantrip", "domain": "elements", "glyph": "Fire", "tn": 7, "th": 1, "range": "Close", "spellType": "utility", "target": "1 small combustible object", "effect": "Ignites the target", "duration": "Instant", "defending": "None", "overflow": { "1x": "Ignites moderately resistant materials.", "2x+": "Ignites multiple objects at once, or ignition is instantaneous rather than gradual." }, "tags": ["Fire"], "flavorLine": "A focused burst of heat, enough to catch paper, dry cloth, or spilled fuel. What it does to what it touches is a separate matter." },
    { "id": "sparks", "name": "Sparks", "tier": "cantrip", "domain": "elements", "glyph": "Fire", "tn": 7, "th": 1, "range": "Close", "spellType": "offensive", "damageType": "elemental", "target": "1 person, or flammable objects in range", "effect": "1 Damage, and flammables ignite", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "½ Spell Power damage, or a significantly wider area ignited.", "2x+": "½ Spell Power damage, and the target is Burning." }, "sp": { "overflow": { "1x": { "times": 0.5 }, "2x+": { "times": 0.5 } } }, "tags": ["Fire"], "flavorLine": "A shower of sparks radiating outward. Enough to startle, not enough to matter unless something else catches." },
    { "id": "tremor", "name": "Tremor", "tier": "cantrip", "domain": "elements", "glyph": "Earth", "tn": 7, "th": 1, "range": "Short", "spellType": "utility", "target": "An area of ground or a single surface", "effect": "Destabilizes footing and loose objects", "duration": "1 round", "defending": "Scramble", "overflow": { "1x": "Affected area increases by 2m.", "2x+": "Affected area increases, and targets are Prone." }, "tags": ["AOE"], "flavorLine": "A focused vibration driven into a surface. Enough to startle, unbalance, or dislodge something poorly secured." },
    { "id": "zap", "name": "Zap", "tier": "cantrip", "domain": "elements", "glyph": "Lightning", "tn": 7, "th": 1, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or electronic device", "effect": "½ SP Damage, or shorts simple electronics", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Full Spell Power damage.", "2x+": "Full Spell Power damage, and cybernetic targets may be DeSynced." }, "sp": { "effect": { "times": 0.5 }, "overflow": { "1x": { "times": 1 }, "2x+": { "times": 1 } } }, "tags": ["EMP"], "flavorLine": "A focused arc of electrical energy. The caster chooses at time of casting whether to hurt someone or break something." },
    { "id": "everlight", "name": "Everlight", "tier": "cantrip", "domain": "elements", "glyph": "Fire", "tn": 7, "th": 1, "spellType": "utility", "disciplines": ["enchantment"], "target": "The Talisman", "effect": "Sheds light as a lamp out to 10m, raising Dark to Dim and Dim to Bright", "duration": "WILL hours", "defending": "None", "overflow": { "1x": "Brighter, or the color is the bearer's to choose.", "2x+": "Both, and the light can be dimmed to nothing and back without spending another charge." }, "tags": ["Ench."], "flavorLine": "The most common inscription in NYTE City, and the one nobody looks at twice." },
    { "id": "hearthstone", "name": "Hearthstone", "tier": "cantrip", "domain": "elements", "glyph": ["Fire", "Air"], "tn": 7, "th": 1, "spellType": "utility", "disciplines": ["enchantment"], "target": "An enclosed space up to 10m across", "effect": "The space holds a comfortable temperature and stays dry, regardless of what it is doing outside", "duration": "WILL hours", "defending": "None", "overflow": { "1x": "The space may be larger, or the air is filtered clean as well.", "2x+": "Both." }, "tags": ["AOE", "Ench."], "flavorLine": "A stone in the corner and the room stops being a problem. Squats and safehouses across the Zones run on these." },
    { "id": "push", "name": "Push", "tier": "cantrip", "domain": "force", "glyph": "Telekinesis", "tn": 7, "th": 1, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person or object", "effect": "Shove 2m", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Distance increases by 2m.", "2x+": "Distance increases by 2m, and the target is Prone." }, "flavorLine": "Raw kinetic force exerted against a person, object, or door. No damage unless they hit something on the way." },
    { "id": "shield", "name": "Shield", "tier": "cantrip", "domain": "force", "glyph": "Barrier", "tn": 7, "th": 1, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP damage of any type for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases by ½ SP, and the barrier holds an additional round." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 }, "2x+": { "adds": 0.5 } } }, "flavorLine": "A barrier of shaped Aether. The most reliable defensive spell in the Force Domain, and the one most Arcanists master first." },
    { "id": "snatch", "name": "Snatch", "tier": "cantrip", "domain": "force", "glyph": "Telekinesis", "tn": 7, "th": 1, "range": "Short", "spellType": "utility", "target": "1 object of 5 lbs. or less", "effect": "Object is pulled to the caster", "duration": "Instant", "defending": "BOD Essence, if held", "overflow": { "1x": "Weight limit increases by 5 lbs.", "2x+": "Weight limit increases, or two objects are pulled at once." }, "flavorLine": "Pulls a small object through the air and into the caster's hand. Useful for weapons, keys, and anything that has ended up somewhere inconvenient." },
    { "id": "sure-grip", "name": "Sure Grip", "tier": "cantrip", "domain": "force", "glyph": "Telekinesis", "tn": 7, "th": 1, "range": "Contact", "spellType": "utility", "disciplines": ["enchantment"], "target": "The bearer, when the object would leave their hand", "effect": "The Disarmed condition is negated", "duration": "Until triggered", "defending": "None", "overflow": { "1x": "The object also returns to hand if already dropped, within 2m.", "2x+": "Returns from any distance within Short range." }, "tags": ["Ench."], "flavorLine": "The weapon decides it is staying." },
    { "id": "crystal-shield", "name": "Crystal Shield", "tier": "cantrip", "domain": "matter", "glyph": "Glass", "tn": 7, "th": 1, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP damage of any type for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and shards deal ½ SP damage to adjacent attackers when the barrier breaks." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 }, "2x+": { "times": 0.5 } } }, "flavorLine": "A crystalline barrier, visible and physical, that shatters loudly when it fails." },
    { "id": "thorn-snare", "name": "Thorn Snare", "tier": "cantrip", "domain": "matter", "glyph": "Wood", "tn": 7, "th": 1, "range": "5m radius", "spellType": "utility", "target": "All targets in the area", "effect": "Area becomes Difficult Terrain", "duration": "Until cleared", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m, or duration extends by 1 round.", "2x+": "Radius increases, and targets who fail are Restrained." }, "tags": ["AOE"], "flavorLine": "Forces growth from whatever organic material is present -- roots through concrete, vines from a planter, something that was not there a moment ago." },
    { "id": "glasswalk", "name": "Glasswalk", "tier": "cantrip", "domain": "matter", "glyph": ["Glass", "Insight"], "tn": 7, "th": 1, "range": "Touch", "spellType": "utility", "target": "One surface you are touching", "effect": "You see through it as though it were glass", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Thickness you can see through increases by 1m.", "2x+": "Thickness increases, and you hear through it as well." }, "tags": ["Concentration"], "flavorLine": "Put your hand on a wall and it stops being opaque. Only for you, and only while you are touching it." },
    { "id": "glimmer", "name": "Glimmer", "tier": "cantrip", "domain": "mind", "glyph": "Illusion", "tn": 7, "th": 1, "range": "Short", "spellType": "utility", "target": "1 person", "effect": "−1 to the target's next action", "duration": "1 round", "defending": "INT Essence", "overflow": { "1x": "A second target is affected.", "2x+": "A second target, and the penalty increases by 1." }, "flavorLine": "A flash of light at the edge of a target's vision -- bright enough to pull focus, brief enough to deny." },
    { "id": "hush", "name": "Hush", "tier": "cantrip", "domain": "mind", "glyph": "Illusion", "tn": 7, "th": 1, "range": "5m radius", "spellType": "utility", "target": "An area", "effect": "+1 to Stealth within the area for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Radius increases by 2m, or duration by 1 round.", "2x+": "Both, or silence rather than dampening." }, "tags": ["AOE"], "flavorLine": "Sound dampened to almost nothing. Does not create silence. Creates deniability." },
    { "id": "sense", "name": "Sense", "tier": "cantrip", "domain": "mind", "glyph": "Insight", "tn": 7, "th": 1, "range": "Self", "spellType": "utility", "target": "Self", "effect": "Detect one of: active magic, movement, or hostile intent", "duration": "1 round", "defending": "None", "overflow": { "1x": "Duration increases by 1 round, or range by one band.", "2x+": "Two categories detected at once." }, "flavorLine": "Heightened awareness for the space of a breath." },
    { "id": "true-sight", "name": "True Sight", "tier": "cantrip", "domain": "mind", "glyph": "Insight", "tn": 7, "th": 1, "range": "Self", "spellType": "utility", "target": "Self", "effect": "Reveals hidden creatures, disguises, and invisibility", "duration": "WILL minutes", "defending": "Contested against the concealing effect", "overflow": { "1x": "Range increases by one band, or duration by 1 round.", "2x+": "Both, or extends to an additional sense." }, "flavorLine": "Perception sharpened past whatever is being used to obscure it." },
    { "id": "veil-of-shadows", "name": "Veil of Shadows", "tier": "cantrip", "domain": "mind", "glyph": "Illusion", "tn": 7, "th": 1, "range": "Self / Touch", "spellType": "utility", "target": "Self or 1 ally within reach", "effect": "Target counts as Dark to observers, and gains +1 to Stealth", "duration": "Concentration", "defending": "INT Essence to notice", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, or a second target is covered." }, "tags": ["Concentration"], "flavorLine": "Ambient shadow drawn close. Not invisibility -- something better suited to a city with this many corners." },
    { "id": "borrowed-tongue", "name": "Borrowed Tongue", "tier": "cantrip", "domain": "mind", "glyph": ["Memory", "Air"], "tn": 7, "th": 1, "range": "Short", "spellType": "utility", "target": "Self", "effect": "Understand and speak one language being spoken within range", "duration": "WILL minutes", "defending": "None", "overflow": { "1x": "Duration doubles.", "2x+": "Duration doubles, and written forms of the language are legible too." }, "flavorLine": "You do not learn the language. You borrow the shape of it from whoever is speaking and give it back when they stop." },
    { "id": "watchward", "name": "Watchward", "tier": "cantrip", "domain": "mind", "glyph": "Insight", "tn": 7, "th": 1, "range": "Proximity", "spellType": "utility", "disciplines": ["enchantment"], "target": "Designated target type crossing the warded line", "effect": "The inscriber is alerted silently, at any distance on the same plane", "duration": "Until triggered", "defending": "None", "overflow": { "1x": "The alert carries direction and rough distance.", "2x+": "Direction and distance, and a sense of how many crossed." }, "tags": ["Ench."], "flavorLine": "You will know. Not where you are, not what you are doing -- you will simply know, the way you know someone is standing behind you." },
    { "id": "luck-of-the-bold", "name": "Luck of the Bold", "tier": "cantrip", "domain": "soul", "glyph": "Vitality", "tn": 7, "th": 1, "range": "Self", "spellType": "utility", "target": "Self", "effect": "Bonus to next action equal to net Hits, used within 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Bonus increases by 1.", "2x+": "Bonus increases, and the window extends by one action." }, "flavorLine": "A surge of certainty ahead of a moment that needs it." },
    { "id": "soothe", "name": "Soothe", "tier": "cantrip", "domain": "soul", "glyph": "Vitality", "tn": 7, "th": 1, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Negates fear-based penalties", "duration": "WILL minutes", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, and a second target is affected." }, "flavorLine": "Slows the heart rate, clears the adrenaline fog, takes the edge off whatever they just saw." },
    { "id": "mend", "name": "Mend", "tier": "cantrip", "domain": "soul", "glyph": "Decay", "tn": 7, "th": 1, "range": "Touch", "spellType": "utility", "target": "1 broken non-magical object", "effect": "The object is whole again", "duration": "Permanent", "defending": "None", "overflow": { "1x": "Repairs something substantially larger or more complex.", "2x+": "Repairs something that was in several pieces, or restores ½ SP Durability to a damaged item." }, "sp": { "overflow": { "2x+": { "times": 0.5 } } }, "flavorLine": "Decay run backwards. The object was whole once and the Aether remembers it, which is most of the work." },

    { "id": "aero-scythe", "name": "Aero Scythe", "tier": "standard", "domain": "elements", "glyph": "Air", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and the target is Bleeding." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A blade of compressed air. The trajectory is flat and fast -- nothing visible until it arrives." },
    { "id": "blazing-fury", "name": "Blazing Fury", "tier": "standard", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 2, "range": "5m radius", "spellType": "offensive", "damageType": "elemental", "target": "All targets in the area", "effect": "½ SP Damage each round the spell is held", "duration": "Concentration", "defending": "Scramble, each round", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and targets who fail are Burning." }, "sp": { "effect": { "times": 0.5 } }, "tags": ["AOE", "Fire", "Concentration"], "flavorLine": "The air around a point ignites, engulfing everything in it while the Arcanist holds the shape." },
    { "id": "elemental-battery", "name": "Elemental Battery", "tier": "standard", "domain": "elements", "glyph": ["Fire", "Water", "Lightning"], "tn": 8, "th": 2, "range": "Self", "spellType": "defensive", "target": "Self", "effect": "Absorbs up to SP Elemental damage; discharges on the caster's next attack", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Capacity increases by 1.", "2x+": "Capacity increases, and the charge can be released as its own attack rather than riding an existing one." }, "sp": { "effect": { "times": 1 } }, "tags": ["Concentration"], "flavorLine": "Elemental force caught and held rather than dispersed. Fire taken is fire returned." },
    { "id": "firebolt", "name": "Firebolt", "tier": "standard", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and the target is Burning." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["Fire"], "flavorLine": "The workhorse of the Fire Glyph -- straightforward, reliable, and exactly as dangerous as the die pool makes it." },
    { "id": "fog-shroud", "name": "Fog Shroud", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "10m radius", "spellType": "utility", "target": "An area", "effect": "Area counts as Dark; line of sight across it is broken", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and the area counts as Blind rather than Dark." }, "tags": ["AOE", "Concentration"], "flavorLine": "Ambient moisture condensed into a bank of fog thick enough to lose a firefight in." },
    { "id": "frostbite", "name": "Frostbite", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person", "effect": "½ SP Damage, and the target's Movement is halved", "duration": "Until shaken off -- BOD Essence at Reset", "defending": "Dodge", "overflow": { "1x": "Full Spell Power damage.", "2x+": "Full Spell Power damage, and the target is Restrained." }, "sp": { "effect": { "times": 0.5 }, "overflow": { "1x": { "times": 1 }, "2x+": { "times": 1 } } }, "tags": ["Cold"], "flavorLine": "A sharp chill across exposed skin, joints, extremities." },
    { "id": "hydro-push", "name": "Hydro Push", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "5m cone", "spellType": "utility", "target": "All targets in the cone", "effect": "Push 1-2m; extinguishes small fires", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Push distance increases by 2m.", "2x+": "Push distance increases, and targets are Prone." }, "tags": ["AOE"], "flavorLine": "A directed wave. Good for crowd control, better for making a mess of a room that needed one." },
    { "id": "ice-spear", "name": "Ice Spear", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and the target is Restrained." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["Cold"], "flavorLine": "A lance of solid ice formed and hurled in one motion. It shatters on impact, which is loud and hard to explain." },
    { "id": "ignite", "name": "Ignite", "tier": "standard", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or object", "effect": "Target is Burning until extinguished", "duration": "Until extinguished", "defending": "Dodge", "overflow": { "1x": "Burning severity increases by one step.", "2x+": "Burning severity increases, and the fire spreads to an adjacent target." }, "tags": ["Fire", "DoT"], "flavorLine": "Sets a target alight and leaves them to deal with it." },
    { "id": "inferno-burst", "name": "Inferno Burst", "tier": "standard", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 2, "range": "5m radius", "spellType": "offensive", "damageType": "elemental", "target": "All targets in the area", "effect": "SP Damage", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and targets who fail are Burning." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE", "Fire"], "flavorLine": "A sudden detonation of heat radiating outward. Fire does not distinguish allies." },
    { "id": "lightning-bolt", "name": "Lightning Bolt", "tier": "standard", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP, and the target is Shocked.", "2x+": "Damage increases, the target is Shocked, and cybernetic targets may be DeSynced." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["EMP"], "flavorLine": "A direct bolt of electrical energy. In a city wired end to end, this spell has a way of finding more than it was aimed at." },
    { "id": "lightning-trap", "name": "Lightning Trap", "tier": "standard", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 2, "range": "Proximity", "spellType": "offensive", "damageType": "elemental", "disciplines": ["enchantment"], "target": "Designated target type entering range", "effect": "SP Damage on trigger", "duration": "Until triggered", "defending": "Scramble", "overflow": { "1x": "Damage increases by ½ SP, or area increases by 2m.", "2x+": "Both, and targets who fail are Shocked." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["EMP", "Ench."], "flavorLine": "A discharge waiting in an object for someone to come too close." },
    { "id": "quake", "name": "Quake", "tier": "standard", "domain": "elements", "glyph": "Earth", "tn": 8, "th": 2, "range": "10m radius", "spellType": "utility", "target": "All targets in the area", "effect": "Targets are Prone; loose structures may collapse", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and the broken ground becomes Difficult Terrain." }, "tags": ["AOE"], "flavorLine": "A localized tremor, enough to destabilize structures and put people on the floor." },
    { "id": "shock", "name": "Shock", "tier": "standard", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person or electronic device", "effect": "SP Damage, or disrupts hardened electronics", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP, and the target is Shocked.", "2x+": "Damage increases, and cybernetic targets may be DeSynced." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["EMP"], "flavorLine": "A sharper, more focused jolt than Zap." },
    { "id": "spark-trap", "name": "Spark Trap", "tier": "standard", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 2, "range": "Proximity", "spellType": "offensive", "damageType": "elemental", "disciplines": ["enchantment"], "target": "Designated target type entering range", "effect": "½ SP Damage on trigger", "duration": "Until triggered", "defending": "Scramble", "overflow": { "1x": "Additional triggers, or area increases by 2m.", "2x+": "Targets who fail are Shocked or DeSynced." }, "sp": { "effect": { "times": 0.5 } }, "tags": ["EMP", "Ench."], "flavorLine": "A disorienting discharge set into an object. Less damage than its sibling, more confusion." },
    { "id": "static-burst", "name": "Static Burst", "tier": "standard", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 2, "range": "5m radius", "spellType": "offensive", "damageType": "elemental", "target": "Electronics and cyberware in the area", "effect": "½ SP Damage to electronics and cyberware", "duration": "Instant", "defending": "TECH Essence", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and cybernetic targets are Shocked." }, "sp": { "effect": { "times": 0.5 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["AOE", "EMP"], "flavorLine": "An electromagnetic pulse radiating outward. Unaugmented targets feel nothing. Shielded housings take nothing either." },
    { "id": "tidal-surge", "name": "Tidal Surge", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "Short", "spellType": "utility", "target": "All targets in the area", "effect": "Push 1-2m; extinguishes fires and moves loose objects", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Push distance or area increases by 2m.", "2x+": "Both, and targets are Prone." }, "tags": ["AOE"], "flavorLine": "A wave surging outward. No direct damage -- the utility is the point." },
    { "id": "water-breathing", "name": "Water Breathing", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 willing person within reach", "effect": "Target breathes underwater", "duration": "WILL hours", "defending": "None", "overflow": { "1x": "Duration doubles.", "2x+": "Duration extends, and a second target is affected." }, "flavorLine": "No combat application whatsoever, and occasionally the only thing that matters." },
    { "id": "wind-walker", "name": "Wind Walker", "tier": "standard", "domain": "elements", "glyph": "Air", "tn": 8, "th": 2, "range": "Self", "spellType": "utility", "target": "Self", "effect": "MOB increases by 1, and +1 to Dodge", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "MOB and Dodge bonuses each increase by 1." }, "tags": ["Concentration"], "flavorLine": "Moving air wrapped close, lightening the step and sharpening the reaction." },
    { "id": "frost-trap", "name": "Frost Trap", "tier": "standard", "domain": "elements", "glyph": "Water", "tn": 8, "th": 2, "range": "Proximity", "spellType": "offensive", "damageType": "elemental", "disciplines": ["enchantment"], "target": "Designated target type entering the area", "effect": "½ SP Damage, and targets are Restrained", "duration": "Until triggered", "defending": "Scramble", "overflow": { "1x": "Area increases by 2m.", "2x+": "Area increases, and the ground remains Difficult Terrain for 1 round after." }, "sp": { "effect": { "times": 0.5 } }, "tags": ["AOE", "Cold", "Ench."], "flavorLine": "Cold laid into the floor, waiting. It does not hurt much. It does not need to." },
    { "id": "arc-lash", "name": "Arc Lash", "tier": "standard", "domain": "force", "glyph": "Shockwave", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "aether", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage or range increases by 1.", "2x+": "Damage increases, and the target is Disarmed." }, "sp": { "effect": { "times": 1 } }, "flavorLine": "A whip of raw Aether. Leaves a mark that does not look like anything conventional made it." },
    { "id": "crush", "name": "Crush", "tier": "standard", "domain": "force", "glyph": "Telekinesis", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage or knockback increases by 1.", "2x+": "Damage increases, and the target is Prone." }, "sp": { "effect": { "times": 1 } }, "flavorLine": "A nearby object seized and slammed home at speed. What is available shapes what the damage looks like afterward." },
    { "id": "feather-fall", "name": "Feather Fall", "tier": "standard", "domain": "force", "glyph": "Gravity", "tn": 8, "th": 2, "range": "Short", "spellType": "utility", "target": "1 falling person or object", "effect": "Negates falling damage and the Prone that follows", "duration": "Instant", "defending": "None", "overflow": { "1x": "Radius extends to cover additional falling targets.", "2x+": "Radius extends, and duration covers a longer descent." }, "flavorLine": "A descent slowed to survivable speed. Can be cast on someone else mid-fall, which is a specific kind of rescue and requires seeing it happen." },
    { "id": "force-armor", "name": "Force Armor", "tier": "standard", "domain": "force", "glyph": "Barrier", "tn": 8, "th": 2, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP + net Hits damage of any type for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and the barrier holds an additional round." }, "sp": { "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A layered barrier that scales with the quality of the cast rather than a flat value." },
    { "id": "force-burst", "name": "Force Burst", "tier": "standard", "domain": "force", "glyph": "Shockwave", "tn": 8, "th": 2, "range": "3m radius", "spellType": "offensive", "damageType": "physical", "target": "All targets in the area", "effect": "SP Damage, or push all targets outward", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and targets are Prone." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE"], "flavorLine": "Concussive energy radiating outward from the caster." },
    { "id": "kinetic-ward", "name": "Kinetic Ward", "tier": "standard", "domain": "force", "glyph": "Barrier", "tn": 8, "th": 2, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP × 2 Physical damage for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and the ward holds an additional round." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A barrier tuned against impact and nothing else. The Arcanist who knows a firefight is coming reaches for this instead of Shield." },
    { "id": "repel", "name": "Repel", "tier": "standard", "domain": "force", "glyph": "Shockwave", "tn": 8, "th": 2, "range": "5m cone", "spellType": "utility", "target": "All targets in the cone", "effect": "Push 1-2m", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Push distance increases by 2m.", "2x+": "Push distance increases, and targets are Disoriented." }, "tags": ["AOE"], "flavorLine": "A concussive blast that shoves targets back and rattles them badly." },
    { "id": "spatial-warp", "name": "Spatial Warp", "tier": "standard", "domain": "force", "glyph": "Distortion", "tn": 8, "th": 2, "range": "Short", "spellType": "utility", "target": "An area or 1 projectile in flight", "effect": "Alters movement or trajectory; effects negotiated with the GM", "duration": "Concentration", "defending": "Dodge, where applicable", "overflow": { "1x": "Affected area or complexity increases.", "2x+": "Both, or duration extends by 1 round." }, "tags": ["Concentration"], "flavorLine": "Local space bent to alter how things move through it. A corridor made longer, a doorway made harder to reach than it looks." },
    { "id": "blink", "name": "Blink", "tier": "standard", "domain": "force", "glyph": "Distortion", "tn": 8, "th": 2, "range": "Short", "spellType": "utility", "target": "Self", "effect": "Teleport to any point within Short range that you can see", "duration": "Instant", "defending": "None", "overflow": { "1x": "Range extends by one band.", "2x+": "Range extends, and you may bring one willing person you are touching." }, "flavorLine": "Space folds briefly and you are standing somewhere else. The gap between is not a place, and nobody who has been through it can describe it." },
    { "id": "leaden", "name": "Leaden", "tier": "standard", "domain": "force", "glyph": ["Gravity", "Decay"], "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "target": "1 person", "effect": "Target loses their Fast Action each turn", "duration": "Until shaken off -- BOD Essence at Reset", "defending": "BOD Essence", "overflow": { "1x": "A second target is affected.", "2x+": "A second target, and the ground beneath them is Difficult Terrain." }, "flavorLine": "Everything they do costs more than it should. Their arms are heavier. So is the air." },
    { "id": "modify-weight", "name": "Modify Weight", "tier": "standard", "domain": "force", "glyph": "Gravity", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 unworn object you can touch", "effect": "Object's weight increases or decreases by 50%", "duration": "WILL hours", "defending": "None", "overflow": { "1x": "A further 50% in the same direction.", "2x+": "A further 50% per tier." }, "flavorLine": "Weight is a negotiation. Most objects have never been asked. Held is not worn -- a rifle in someone's hands is a valid target, and the first thing most Arcanists do with this spell is make one too heavy to aim." },
    { "id": "earthen-shield", "name": "Earthen Shield", "tier": "standard", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 2, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Grants Heavy Cover; Durability SP × 2", "duration": "Until destroyed", "defending": "None", "overflow": { "1x": "Durability increases by ½ SP.", "2x+": "Durability increases, and the barrier covers an additional target." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Hardened earth or concrete pulled up into a wall. Leaves debris behind when it drops." },
    { "id": "facemask", "name": "Facemask", "tier": "standard", "domain": "matter", "glyph": "Flesh", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Alter facial features -- human, or a supernatural type you have seen firsthand. +1 TH to appear as a specific person.", "duration": "Concentration", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "Realism improves, or the change holds without Concentration.", "2x+": "Both, and gestures and vocal patterns are mimicked as well." }, "tags": ["Concentration"], "flavorLine": "The face is genuinely different, not disguised. Fools cameras, fools people, does not fool gait analysis or a TAG scan." },
    { "id": "iron-lance", "name": "Iron Lance", "tier": "standard", "domain": "matter", "glyph": "Metal", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person or object", "effect": "SP Damage, armor piercing", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Range or armor penetration increases by 1.", "2x+": "Both, and the target is Bleeding." }, "sp": { "effect": { "times": 1 } }, "tags": ["AP"], "flavorLine": "A lance of solid metal formed and driven home." },
    { "id": "mend-flesh", "name": "Mend Flesh", "tier": "standard", "domain": "matter", "glyph": "Flesh", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Restores 1d SP Health Levels", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "Healing increases by ½ SP.", "2x+": "Healing increases, and the target resists damage for 1 round." }, "sp": { "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Tissue knitted back together. Sovereign Soul applies.", "flagged": true, "flagNote": "F57: the book's 'Restores 1d SP Health Levels' (Appendix Book of Known Spells) gives no count: does 'd' mean SP dice of what, or 1d10 plus SP? Decision 147 keeps the words standing alone. Deighton to rule.", "playerNote": "How many Health Levels it restores is your GM's call until the rule is settled." },
    { "id": "staunch", "name": "Staunch", "tier": "standard", "domain": "matter", "glyph": "Flesh", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Ends Bleeding, Burning, or Shocked", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "A second ongoing condition ends.", "2x+": "All ongoing damage conditions end, and ½ SP Health Levels are restored." }, "sp": { "overflow": { "2x+": { "times": 0.5 } } }, "flavorLine": "Seals what is open and smothers what is burning. Handles what the source left behind, not the source. Sovereign Soul applies." },
    { "id": "stone-lash", "name": "Stone Lash", "tier": "standard", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person or object", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Knockback added, or a second minor target struck.", "2x+": "Damage increases, and the target is Prone." }, "sp": { "effect": { "times": 1 } }, "flavorLine": "Loose debris animated and whipped outward. Requires debris to be present, which in most of NYTE City is not a constraint." },
    { "id": "stone-skin", "name": "Stone Skin", "tier": "standard", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 2, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP damage of any type for 1 round", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and the effect holds an additional round." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Skin hardened to the density of stone. Movement is unaffected, which is the part that takes practice." },
    { "id": "stone-spike", "name": "Stone Spike", "tier": "standard", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP, or knockback added.", "2x+": "Damage increases, and the target is Restrained -- the spike pins rather than pierces clean." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A jagged spike driven up through the ground. Requires the target to be standing on something the spell can work with." },
    { "id": "sure-hand", "name": "Sure Hand", "tier": "standard", "domain": "matter", "glyph": ["Flesh", "Insight"], "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 willing person within reach", "effect": "+1 die on their next Skill Check or attack", "duration": "1 round", "defending": "None", "overflow": { "1x": "The bonus increases by 1.", "2x+": "The bonus increases by 1, and applies to their next two actions." }, "flavorLine": "The hesitation goes out of them. Whatever they were about to do, they do it like they have done it a thousand times." },
    { "id": "command", "name": "Command", "tier": "standard", "domain": "mind", "glyph": "Compulsion", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person", "effect": "Target performs one simple action on their next turn", "duration": "1 round", "defending": "WILL Essence", "overflow": { "1x": "A second action is forced, or complexity increases.", "2x+": "Duration extends, and a second target is affected." }, "flavorLine": "Single word, single action, no complexity. The target knows it happened." },
    { "id": "dread-pulse", "name": "Dread Pulse", "tier": "standard", "domain": "mind", "glyph": "Fear", "tn": 8, "th": 2, "range": "5m radius", "spellType": "offensive", "damageType": "spirit", "target": "All targets in the area", "effect": "Targets take a −1 penalty while in the area", "duration": "Concentration", "defending": "WILL Essence", "overflow": { "1x": "Radius increases by 2m, or duration by 1 round.", "2x+": "Radius increases, and targets are Frightened." }, "tags": ["AOE", "Concentration"], "flavorLine": "Psychic terror radiating outward. A wrongness nobody can source and a strong urge to be elsewhere." },
    { "id": "flashbang", "name": "Flashbang", "tier": "standard", "domain": "mind", "glyph": "Fear", "tn": 8, "th": 2, "range": "5m radius", "spellType": "offensive", "target": "An area", "effect": "Area counts as Blind for 1 round", "duration": "1 round", "defending": "Scramble", "overflow": { "1x": "Duration increases by 1 round, or radius by 2m.", "2x+": "Duration increases, and targets who fail are Blinded." }, "tags": ["AOE"], "flavorLine": "Functionally identical to the ordnance it is named after, minus the ordnance." },
    { "id": "mind-nudge", "name": "Mind Nudge", "tier": "standard", "domain": "mind", "glyph": "Compulsion", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person", "effect": "Name a course the target is already on. Push, and they commit -- +2 to Social checks that move them further along it. Hold, and they falter -- −2 to any action that continues it.", "duration": "Until shaken off -- WILL Essence at Reset", "defending": "WILL Essence", "overflow": { "1x": "A second target is affected.", "2x+": "A second target, and the target acts on the nudge rather than merely leaning toward it." }, "flavorLine": "They were already going somewhere. A nudge with it means they arrive sooner and commit harder than they meant to. A nudge against it means they hesitate at exactly the wrong moment. Either way, the path was theirs. You only leaned on it." },
    { "id": "rewrite-memory", "name": "Rewrite Memory", "tier": "standard", "domain": "mind", "glyph": "Memory", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "damageType": "spirit", "target": "1 person within reach", "effect": "Alters a brief, recent memory", "duration": "Permanent", "defending": "WILL Essence", "overflow": { "1x": "Clarity of the implanted memory improves, or the window altered extends.", "2x+": "Both, or corroborating detail is implanted alongside it." }, "flavorLine": "A few minutes rewritten, a face swapped out. It holds under casual recall and frays under pressure. The target almost always knows something happened, even when they cannot say what. Sovereign Soul applies." },
    { "id": "fumble", "name": "Fumble", "tier": "standard", "domain": "mind", "glyph": ["Compulsion", "Telekinesis"], "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "target": "1 person", "effect": "Target is Disarmed", "duration": "Instant", "defending": "REF Essence", "overflow": { "1x": "The dropped item lands 2m away.", "2x+": "The item lands away from them, and the target is Prone reaching for it." }, "flavorLine": "Their grip decides, briefly, that it belongs to someone else." },
    { "id": "cleanse", "name": "Cleanse", "tier": "standard", "domain": "soul", "glyph": "Vitality", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Removes Bleeding, Blinded, Deafened, Disoriented, Frightened, or Poisoned", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "A second condition is removed.", "2x+": "A second condition is removed, and the target resists reacquiring it this scene." }, "flavorLine": "An affliction drawn out and dispersed. Does not reach what the body has already accepted as permanent. Sovereign Soul applies." },
    { "id": "counterspell", "name": "Counterspell", "tier": "standard", "domain": "soul", "glyph": "Decay", "tn": 8, "th": null, "range": "Short", "spellType": "utility", "target": "1 creature charging a spell, within line of sight", "effect": "If successful, the spell is dispersed and the caster loses their progress.", "duration": "Instant", "defending": "Opposed Spellcraft (Evocation) check", "overflow": null, "notes": "Has no Threshold and no Overflow.", "flavorLine": "You attempt to unravel the Aether another caster is still gathering. Nothing about a charged spell wants to hold together, and you're helping to rip it apart." },
    { "id": "decay-burst", "name": "Decay Burst", "tier": "standard", "domain": "soul", "glyph": "Decay", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person's worn or carried gear", "effect": "Strips SP Durability from armor or equipment", "duration": "Until repaired", "defending": "BOD Essence", "overflow": { "1x": "Durability stripped increases by ½ SP, or a second item is affected.", "2x+": "Both, or the affected item is destroyed outright." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Decay accelerated through cloth, plate, and casing alike. The Aether does not respect material science." },
    { "id": "soul-anchor", "name": "Soul Anchor", "tier": "standard", "domain": "soul", "glyph": "Binding", "tn": 8, "th": 2, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Prevents astral travel, possession, or departure at death", "duration": "WILL hours", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "Duration extends significantly.", "2x+": "Duration extends, and a second anchor point is established." }, "flavorLine": "A significant working with significant implications, and one that should be entered into deliberately. Sovereign Soul applies." },
    { "id": "spirit-ward", "name": "Spirit Ward", "tier": "standard", "domain": "soul", "glyph": "Spirit", "tn": 8, "th": 2, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP × 2 Spirit damage; resists possession and compulsion", "duration": "1 round", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and the ward holds an additional round." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A spirit anchored against intrusion. Does not stop physical harm. Stops the other thing." },
    { "id": "wither", "name": "Wither", "tier": "standard", "domain": "soul", "glyph": "Decay", "tn": 8, "th": 2, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person", "effect": "SP Damage", "duration": "Instant", "defending": "BOD Essence", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and the target is Agonized." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Vitality drawn straight out. The damage does not look like an injury. It looks like time." },
    { "id": "wrathful-smite", "name": "Wrathful Smite", "tier": "standard", "domain": "soul", "glyph": "Wrath", "tn": 8, "th": 2, "range": "Touch", "spellType": "offensive", "damageType": "spirit", "target": "1 weapon or the caster's own hands", "effect": "Adds SP Damage to the next successful attack", "duration": "Until your next attack", "defending": "None to imbue; the attack resolves normally", "overflow": { "1x": "Bonus damage increases by ½ SP.", "2x+": "Bonus damage increases, and the target is Agonized." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Spiritual fury poured into a weapon. The energy discharges on contact whether the strike lands well or badly." },
    { "id": "tracer", "name": "Tracer", "tier": "standard", "domain": "soul", "glyph": ["Spirit", "Insight"], "tn": 8, "th": 2, "range": "Short", "spellType": "utility", "target": "1 person or object", "effect": "You sense the target's direction and rough distance", "duration": "WILL hours", "defending": "WILL Essence", "overflow": { "1x": "Duration doubles.", "2x+": "Duration doubles, and you sense whether the target is moving, still, or in distress." }, "flavorLine": "A thread tied to something that doesn't know it's carrying it." },
    { "id": "warding-elemental", "name": "Warding — Elemental", "tier": "standard", "domain": "soul", "glyph": ["Binding", "Barrier"], "tn": 8, "th": 2, "spellType": "defensive", "disciplines": ["alchemy"], "target": "One suit of armor, Mid quality or better", "effect": "The armor's RES applies to Elemental damage. Occupies one mod slot.", "duration": "Permanent", "defending": "None", "overflow": { "1x": "RES against Elemental damage increases by 1.", "2x+": "RES against Elemental damage increases by 2." }, "tags": ["Alch."], "flavorLine": "Armor stops what it was made to stop. The Aether was never on that list. Warding does not add protection so much as widen the definition of what the armor considers its business." },

    { "id": "chain-lightning", "name": "Chain Lightning", "tier": "advanced", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "1 person, then additional targets within 2m of the last", "effect": "SP Damage to each target struck", "duration": "Instant", "defending": "Dodge on the initial target; Scramble for each arc", "overflow": { "1x": "Arcs to one additional target.", "2x": "Arcs to two additional targets, and all targets hit are Shocked.", "3x": "Arcs to three additional targets, and cybernetic targets may be DeSynced." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE", "EMP"], "flavorLine": "A bolt that strikes and then keeps going. Bringing more dice to this roll is not just about landing it. It is about how many people it reaches when it does." },
    { "id": "fireball", "name": "Fireball", "tier": "advanced", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 3, "range": "3m radius", "spellType": "offensive", "damageType": "elemental", "target": "All targets in the area", "effect": "SP Damage", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and targets who fail are Burning." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE", "Fire"], "flavorLine": "A ball of flame thrown to a point and detonating on arrival. The radius is unforgiving and fire does not distinguish allies." },
    { "id": "frost-wall", "name": "Frost Wall", "tier": "advanced", "domain": "elements", "glyph": "Water", "tn": 8, "th": 3, "range": "Short", "spellType": "defensive", "target": "A line up to 5m long", "effect": "Grants Full Cover; Durability SP × 2", "duration": "Until destroyed", "defending": "None", "overflow": { "1x": "Length or Durability increases by ½ SP.", "2x+": "Both, and the wall shatters outward when destroyed, dealing ½ SP Damage within 2m." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 }, "2x+": { "times": 0.5 } } }, "tags": ["Cold"], "flavorLine": "A wall of ice raised along a line. Blocks line of sight and movement until destroyed or melted." },
    { "id": "ice-spike", "name": "Ice Spike", "tier": "advanced", "domain": "elements", "glyph": "Water", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, and the target is Restrained and Agonized." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["Cold"], "flavorLine": "The same damage as Ice Spear in a narrower, faster delivery, and it holds the target in place far more effectively." },
    { "id": "aegis", "name": "Aegis", "tier": "advanced", "domain": "force", "glyph": ["Barrier", "Distortion"], "tn": 8, "th": 3, "range": "Self / Touch", "spellType": "defensive", "target": "Self or 1 ally within reach", "effect": "Absorbs SP × 2 damage of any type", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Absorbed damage increases by ½ SP.", "2x+": "Absorbed damage increases, and the barrier holds an additional round." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["Concentration"], "flavorLine": "The expensive answer to not knowing what is coming." },
    { "id": "arc-beam", "name": "Arc Beam", "tier": "advanced", "domain": "force", "glyph": "Shockwave", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "aether", "target": "All targets in a line", "effect": "SP Damage per round held", "duration": "Concentration", "defending": "Dodge, each round", "overflow": { "1x": "Beam length or damage per round increases by 1.", "2x+": "Both, and targets are Agonized." }, "sp": { "effect": { "times": 1 } }, "tags": ["Concentration"], "flavorLine": "A beam of Aether sustained across rounds for as long as the Arcanist can hold it." },
    { "id": "telekinetic-shove", "name": "Telekinetic Shove", "tier": "advanced", "domain": "force", "glyph": "Telekinesis", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "All targets in a line", "effect": "Shove 1-3m; SP Damage on collision", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Shove distance increases by 2m, or additional targets are caught.", "2x+": "Distance increases, and targets are Prone." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE"], "flavorLine": "A wall of kinetic force driven down a line. Anything that hits something solid on the way takes the worse end of it." },
    { "id": "doorway", "name": "Doorway", "tier": "advanced", "domain": "force", "glyph": ["Distortion", "Glass"], "tn": 8, "th": 3, "range": "Close", "spellType": "utility", "target": "One surface up to 1m thick", "effect": "A passage opens; anyone may use it", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Thickness increases by 1m.", "2x+": "Thickness increases, and the passage can be closed early at will." }, "tags": ["Concentration"], "flavorLine": "A passage opened through a wall, a floor, a locked shutter. It is not a hole. The material is still there, and closes behind you as though nothing happened." },
    { "id": "stasis-trap", "name": "Stasis Trap", "tier": "advanced", "domain": "force", "glyph": ["Distortion", "Barrier"], "tn": 8, "th": 3, "range": "Proximity", "spellType": "offensive", "disciplines": ["enchantment"], "target": "Designated target type entering the area", "effect": "Target is held immobile and cannot act. They take no damage and deal none.", "duration": "Until shaken off -- BOD Essence at Reset", "defending": "REF Essence", "overflow": { "1x": "A second target can be held.", "2x+": "A second target, and the field muffles sound -- nobody inside can call for help." }, "tags": ["Ench."], "flavorLine": "Space closes around them. Nothing touches them, nothing hurts them, and they are not going anywhere." },
    { "id": "threshold-ward", "name": "Threshold Ward", "tier": "advanced", "domain": "force", "glyph": ["Barrier", "Binding"], "tn": 8, "th": 3, "range": "Proximity", "spellType": "defensive", "disciplines": ["enchantment"], "target": "A doorway, window, or opening up to 3m wide", "effect": "The designated target type cannot pass. Everyone else walks through unaware.", "duration": "Until triggered", "defending": "BOD Essence to force through, taking ½ SP Damage on success", "overflow": { "1x": "The opening warded may be larger, or a second target type named.", "2x+": "Both, and forcing through alerts the inscriber." }, "sp": { "defending": { "times": 0.5 } }, "tags": ["Ench."], "flavorLine": "A door that is still a door, unless you are the thing it was made to keep out." },
    { "id": "boulder-slam", "name": "Boulder Slam", "tier": "advanced", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage or knockback increases by 1.", "2x+": "Damage increases, and the target is Prone and Injured." }, "sp": { "effect": { "times": 1 } }, "flavorLine": "A chunk of masonry, a vehicle panel, a section of wall. Requires something suitable to be present." },
    { "id": "knit-bone", "name": "Knit Bone", "tier": "advanced", "domain": "matter", "glyph": "Flesh", "tn": 8, "th": 3, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Removes the Injured condition", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "½ SP Health Levels are restored alongside the repair.", "2x+": "All Injured conditions are repaired, and ½ SP Health Levels are restored." }, "sp": { "overflow": { "1x": { "times": 0.5 }, "2x+": { "times": 0.5 } } }, "flavorLine": "The fracture, the torn nerve, the joint that stopped answering. Takes the place of a week of downtime. Sovereign Soul applies." },
    { "id": "spike-trap", "name": "Spike Trap", "tier": "advanced", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 3, "range": "Proximity", "spellType": "offensive", "damageType": "physical", "disciplines": ["enchantment"], "target": "Designated target type entering the area", "effect": "SP Damage on trigger", "duration": "Until triggered", "defending": "Scramble", "overflow": { "1x": "Area increases by 2m.", "2x+": "Area increases, and targets who fail are Restrained." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE", "Ench."], "flavorLine": "Stone spikes waiting under the floor. The shaping takes longer than a live cast allows, which is why nobody has ever thrown one." },
    { "id": "ironhide", "name": "Ironhide", "tier": "advanced", "domain": "matter", "glyph": ["Stone", "Vitality"], "tn": 8, "th": 3, "range": "Touch", "spellType": "defensive", "target": "1 person's worn armor", "effect": "Armor gains SP Durability", "duration": "Scene", "defending": "None", "overflow": { "1x": "Durability bonus increases by ½ SP.", "2x+": "Durability increases, and armor lost to damage is restored at the end of the scene." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Their armor remembers being stone. It holds together longer than it has any right to." },
    { "id": "quicken", "name": "Quicken", "tier": "advanced", "domain": "matter", "glyph": ["Flesh", "Telekinesis"], "tn": 8, "th": 3, "range": "Touch", "spellType": "utility", "target": "1 willing person within reach", "effect": "Target gains one additional Fast Action on their next turn", "duration": "1 round", "defending": "Sovereign Soul applies if unwilling", "overflow": { "1x": "A second target is affected.", "2x+": "A second target, and each gains +1 MOB on that turn." }, "flavorLine": "The body moves the way it does in the half-second before you decide to move it. Most people find it unpleasant. Nobody turns it down twice." },
    { "id": "unmake", "name": "Unmake", "tier": "advanced", "domain": "matter", "glyph": ["Metal", "Decay"], "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "target": "1 weapon, tool, or piece of equipment", "effect": "Target item's Durability is reduced to 0 and it stops functioning", "duration": "Until repaired", "defending": "REF Essence to keep it clear", "overflow": { "1x": "A second item is affected.", "2x+": "A second item, and the first is destroyed outright." }, "flavorLine": "Metal remembers being ore. It takes very little to remind it." },
    { "id": "turning-rune", "name": "Turning Rune", "tier": "advanced", "domain": "matter", "glyph": ["Metal", "Distortion"], "tn": 8, "th": 3, "range": "Contact", "spellType": "defensive", "disciplines": ["enchantment"], "target": "The wearer, when struck", "effect": "The attack is redirected and misses entirely", "duration": "Until triggered", "defending": "None", "overflow": { "1x": "The redirected attack strikes a target within 2m of the wearer.", "2x+": "It strikes the attacker." }, "tags": ["Ench."], "flavorLine": "The round does not stop. It arrives somewhere else." },
    { "id": "blinding-flash", "name": "Blinding Flash", "tier": "advanced", "domain": "mind", "glyph": "Fear", "tn": 8, "th": 3, "range": "10m radius", "spellType": "offensive", "target": "An area", "effect": "Area counts as Blind for 1 round", "duration": "1 round", "defending": "Scramble", "overflow": { "1x": "Duration increases by 1 round, or radius by 2m.", "2x+": "Duration increases, and targets who fail are Blinded and Disoriented." }, "tags": ["AOE"], "flavorLine": "Brighter, broader, and harder to look away from than Flashbang." },
    { "id": "confuse", "name": "Confuse", "tier": "advanced", "domain": "mind", "glyph": "Compulsion", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person", "effect": "Target's perception of their surroundings is distorted for 1-2 rounds", "duration": "Until shaken off -- WILL Essence at Reset", "defending": "WILL Essence", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, the target is Disoriented, and may act against their own interests." }, "flavorLine": "Directions invert, faces shift, the floor stops being reliable. The target acts on what they believe they are seeing." },
    { "id": "ember-sight", "name": "Ember Sight", "tier": "advanced", "domain": "mind", "glyph": "Insight", "tn": 8, "th": 3, "range": "Self", "spellType": "utility", "target": "Self", "effect": "Heat sources resolve through darkness, smoke, and thin barriers", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Duration increases by 1 round, or range by one band.", "2x+": "Both, and residual heat can be tracked for WILL minutes after a target has left." }, "tags": ["Concentration"], "flavorLine": "Vision pushed into the infrared. Does not see through walls -- sees through the things people use to hide behind them." },
    { "id": "mirror-image", "name": "Mirror Image", "tier": "advanced", "domain": "mind", "glyph": "Illusion", "tn": 8, "th": 3, "range": "Self", "spellType": "defensive", "target": "Self", "effect": "1-3 illusory duplicates; attacks may strike a duplicate instead", "duration": "Concentration", "defending": "INT Essence to identify the original", "overflow": { "1x": "One additional duplicate.", "2x+": "Additional duplicates, and they act independently for 1 round." }, "tags": ["Concentration"], "flavorLine": "Duplicates moving in imperfect synchrony with the original. Each one dissipates when hit." },
    { "id": "invisicloak", "name": "Invisicloak", "tier": "advanced", "domain": "mind", "glyph": ["Illusion", "Barrier"], "tn": 8, "th": 3, "range": "Close", "spellType": "utility", "target": "An area, centered on a point within reach", "effect": "A dome of up to 3m radius, placed where it is cast. Anything inside is invisible from outside; vision from inside is unaffected", "duration": "Concentration", "defending": "INT Essence to notice the seam", "overflow": { "1x": "Extend the dome by up to 2m.", "2x+": "Extend the dome, and it moves with the caster rather than staying where it was placed." }, "tags": ["AOE", "Concentration"], "flavorLine": "A dome of shaped air that does not carry light out of itself. From outside there is nothing. From inside, everything is exactly where you left it." },
    { "id": "purge", "name": "Purge", "tier": "advanced", "domain": "soul", "glyph": "Vitality", "tn": 8, "th": 3, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Removes Agonized, Paralyzed, Restrained, Stunned, or DeSync", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "A second condition is removed.", "2x+": "All conditions from the Cleanse list are removed as well." }, "flavorLine": "A harder working than Cleanse, reaching what has set deeper. The Aether does not heal these so much as refuse them. Sovereign Soul applies." },
    { "id": "silence", "name": "Silence", "tier": "advanced", "domain": "soul", "glyph": "Binding", "tn": 8, "th": 3, "range": "Short", "spellType": "offensive", "target": "1 person", "effect": "Target cannot speak or make vocal sound. They cannot cast.", "duration": "Concentration", "defending": "BOD Essence", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, and the target is Disoriented." }, "tags": ["Concentration"], "flavorLine": "The vocal cords stop answering. Breath still moves, the jaw still works, and nothing at all comes out. It stops them from speaking. It does not stop them from shooting you." },
    { "id": "tether", "name": "Tether", "tier": "advanced", "domain": "soul", "glyph": "Binding", "tn": 8, "th": 3, "range": "Touch", "spellType": "utility", "target": "1 Dying person within reach", "effect": "Next Death check is an automatic success", "duration": "Until the next Reset", "defending": "None", "overflow": { "1x": "The automatic success covers the next two Resets.", "2x+": "Two Resets are covered, and the target stabilizes, ending Dying." }, "notes": "Cannot be cast twice on the same target in a scene -- the Aether will hold a thread, but it will not hold it twice.", "flavorLine": "It does not stabilize them and does not wake them. It buys one round. Sovereign Soul applies." },
    { "id": "consecrate", "name": "Consecrate", "tier": "advanced", "domain": "soul", "glyph": ["Spirit", "Wrath"], "tn": 8, "th": 3, "range": "Touch", "spellType": "utility", "target": "1 weapon, or the caster's own hands", "effect": "The weapon gains the Withering (Holy) tag on the next successful attack. Holy affects vampires and things like them; werewolves, Arcanists, and ordinary people feel nothing.", "duration": "Until your next attack", "defending": "None", "overflow": { "1x": "The tag applies to attacks for 1 round.", "2x+": "The tag applies for 2 rounds." }, "flavorLine": "Some things do not care about steel. They care about this." },
    { "id": "second-wind", "name": "Second Wind", "tier": "advanced", "domain": "soul", "glyph": ["Vitality", "Binding"], "tn": 8, "th": 3, "spellType": "utility", "disciplines": ["enchantment"], "target": "The bearer", "effect": "Washes away 1 point of accumulated strain, restoring 1 TOL", "duration": "Until triggered", "defending": "None", "overflow": { "1x": "Restores 2 TOL.", "2x+": "Restores 3 TOL." }, "tags": ["Ench."], "flavorLine": "Tolerance does not travel well, but it can be set down somewhere and picked up later. This is storage, not generation -- charging costs the usual 1 TOL per charge, so nobody profits by filling and emptying one. What it buys is timing, and generosity: the Arcanist who fills it need not be the one who uses it." },
    { "id": "consecration", "name": "Consecration", "tier": "advanced", "domain": "soul", "glyph": ["Spirit", "Wrath"], "tn": 8, "th": 3, "spellType": "utility", "disciplines": ["alchemy"], "target": "One weapon", "effect": "The weapon permanently gains the Withering (Holy) tag. Holy affects vampires and things like them; werewolves, Arcanists, cyborgs and ordinary people feel nothing.", "duration": "Permanent", "defending": "None", "overflow": { "1x": "Also functions against things that would normally ignore the tag.", "2x+": "The weapon is visibly marked, and things that should fear it do." }, "tags": ["Alch."], "flavorLine": "The weapon was always going to cut this way. Consecration does not add anything; it settles an argument the blade was already having." },
    { "id": "warding-spirit", "name": "Warding — Spirit", "tier": "advanced", "domain": "soul", "glyph": ["Binding", "Barrier"], "tn": 8, "th": 3, "spellType": "defensive", "disciplines": ["alchemy"], "target": "One suit of armor, Mid quality or better", "effect": "The armor's RES applies to Spirit damage. Occupies one mod slot.", "duration": "Permanent", "defending": "None", "overflow": { "1x": "RES against Spirit damage increases by 1.", "2x+": "RES against Spirit damage increases by 2." }, "tags": ["Alch."], "flavorLine": "The same working, pitched at something harder to argue with." },

    { "id": "focused-lightning", "name": "Focused Lightning", "tier": "superior", "domain": "elements", "glyph": "Lightning", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "elemental", "target": "All targets in a line", "effect": "SP × 2 Damage", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Line length extends by 2m.", "2x+": "Line extends, and all targets hit are Shocked and Stunned." }, "sp": { "effect": { "times": 2 } }, "tags": ["AOE"], "flavorLine": "At this scale the spell is pure force rather than arc discharge, and the EMP tag is absent. What it hits, it hits hard." },
    { "id": "frost-spire", "name": "Frost Spire", "tier": "superior", "domain": "elements", "glyph": "Water", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "Whatever occupies the target point", "effect": "SP × 2 Damage", "duration": "Instant -- the spire remains until destroyed", "defending": "Scramble to move clear before emergence", "overflow": { "1x": "Damage or spire size increases by 1.", "2x+": "Damage increases, the target is Restrained, and the spire shatters when destroyed for ½ SP within 2m." }, "sp": { "effect": { "times": 2 }, "overflow": { "2x+": { "times": 0.5 } } }, "tags": ["Cold"], "flavorLine": "A pillar of ice erupting from the ground. It remains afterward as a physical obstacle until destroyed or melted." },
    { "id": "ice-barrage", "name": "Ice Barrage", "tier": "superior", "domain": "elements", "glyph": "Water", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "Designated targets, chosen at time of casting", "effect": "SP Damage distributed as the caster chooses", "duration": "Instant", "defending": "Dodge, per target", "overflow": { "1x": "2 additional projectiles, or damage per projectile increases.", "2x": "Additional projectiles, and targets are Restrained.", "3x": "Additional projectiles, and targets are Restrained and Bleeding." }, "sp": { "effect": { "times": 1 } }, "tags": ["Cold"], "flavorLine": "Shards driven simultaneously at everyone the caster has decided is a problem." },
    { "id": "inferno", "name": "Inferno", "tier": "superior", "domain": "elements", "glyph": "Fire", "tn": 8, "th": 4, "range": "5m radius", "spellType": "offensive", "damageType": "elemental", "target": "All targets in the area", "effect": "SP × 2 Damage", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m.", "2x+": "Radius increases, and targets who fail are Burning and Agonized." }, "sp": { "effect": { "times": 2 } }, "tags": ["AOE", "Fire"], "flavorLine": "A roaring column of flame. Structures burn. Cover burns. The caster should have a plan for what the room looks like afterward." },
    { "id": "aether-lance", "name": "Aether Lance", "tier": "superior", "domain": "force", "glyph": "Shockwave", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "aether", "target": "1 person or object", "effect": "SP × 2 Damage; ignores armor and barriers", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, a second target in line is struck, and both are Agonized." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "A spear of pure Aether that passes through barriers as though they were not there. Armor offers no protection either. This is not an impact." },
    { "id": "gravity-crush", "name": "Gravity Crush", "tier": "superior", "domain": "force", "glyph": "Gravity", "tn": 8, "th": 4, "range": "10m radius", "spellType": "offensive", "damageType": "physical", "target": "All targets in the area", "effect": "SP Damage, and targets are driven Prone", "duration": "Instant", "defending": "Scramble", "overflow": { "1x": "Radius or damage increases by ½ SP.", "2x+": "Both, and targets are Restrained and Agonized." }, "sp": { "effect": { "times": 1 }, "overflow": { "1x": { "adds": 0.5 } } }, "tags": ["AOE"], "flavorLine": "Local gravity multiplied. Loose objects become part of the problem." },
    { "id": "phase-shift", "name": "Phase Shift", "tier": "superior", "domain": "force", "glyph": "Distortion", "tn": 8, "th": 4, "range": "Self", "spellType": "utility", "target": "Self", "effect": "Intangible -- passes through solids, immune to physical harm, cannot affect anything material", "duration": "Concentration", "defending": "None", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, and one additional person can be carried through." }, "tags": ["Concentration"], "flavorLine": "Briefly outside physical reality. The re-entry is not always clean." },
    { "id": "telekinetic-barrage", "name": "Telekinetic Barrage", "tier": "superior", "domain": "force", "glyph": "Telekinesis", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP Damage across multiple impacts", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "2 additional strikes, or damage per strike increases.", "2x+": "Additional strikes, and the target is Prone and Bleeding." }, "sp": { "effect": { "times": 1 } }, "flavorLine": "Debris, furniture, loose fittings -- whatever the room is willing to give up, delivered at speed." },
    { "id": "borrowed-time", "name": "Borrowed Time", "tier": "superior", "domain": "force", "glyph": "Distortion", "tn": 8, "th": 4, "range": "Touch", "spellType": "utility", "target": "1 willing person within reach", "effect": "Once before the Duration ends, the target may reroll any one check", "duration": "Scene", "defending": "None", "overflow": { "1x": "The reroll may be used twice.", "2x+": "Twice, and the target chooses which result stands on each." }, "flavorLine": "A moment set aside and handed back when it is needed. The Aether does not care that it has already happened." },
    { "id": "boulder-crush", "name": "Boulder Crush", "tier": "superior", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "physical", "target": "1 person", "effect": "SP × 2 Damage", "duration": "Instant", "defending": "Dodge", "overflow": { "1x": "Damage increases by ½ SP.", "2x+": "Damage increases, the target is Prone and Injured, and nearby structure may collapse." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "adds": 0.5 } } }, "flavorLine": "Something genuinely large, lifted and brought down. Leaves the room substantially changed." },
    { "id": "spikefield", "name": "Spikefield", "tier": "superior", "domain": "matter", "glyph": "Stone", "tn": 8, "th": 4, "range": "Proximity", "spellType": "offensive", "damageType": "physical", "disciplines": ["enchantment"], "target": "Designated target type entering the area", "effect": "SP Damage on trigger", "duration": "Until triggered", "defending": "Scramble", "overflow": { "1x": "Area or spike count increases.", "2x+": "Targets who fail are Restrained and Bleeding." }, "sp": { "effect": { "times": 1 } }, "tags": ["AOE", "Ench."], "flavorLine": "A wide array of spikes set into the ground and left to wait. The most expensive thing an Enchanter can leave in a hallway." },
    { "id": "blinding-nova", "name": "Blinding Nova", "tier": "superior", "domain": "mind", "glyph": "Fear", "tn": 8, "th": 4, "range": "15m radius", "spellType": "offensive", "target": "An area", "effect": "Area counts as Blind for 1 round", "duration": "1 round", "defending": "Scramble", "overflow": { "1x": "Radius increases by 2m, or duration by 1 round.", "2x+": "Both, targets who fail are Blinded, and optical cyberware may be DeSynced." }, "tags": ["AOE"], "flavorLine": "Light intense enough to overwhelm across a wide radius. Anyone with optical augmentation takes it worse." },
    { "id": "dominate-mind", "name": "Dominate Mind", "tier": "superior", "domain": "mind", "glyph": "Compulsion", "tn": 8, "th": 4, "range": "Short", "spellType": "offensive", "damageType": "spirit", "target": "1 person", "effect": "Caster controls the target's action for 1 round", "duration": "1 round", "defending": "WILL Essence", "overflow": { "1x": "Duration extends by 1 round.", "2x+": "Duration extends, a complex or multi-part action can be forced, and the target is Stunned on release." }, "flavorLine": "They know it happened, they remember it happening, and they were present for all of it. This is not a subtle working and it is not forgiven. Sovereign Soul applies." },
    { "id": "return", "name": "Return", "tier": "superior", "domain": "soul", "glyph": "Vitality", "tn": 8, "th": 4, "range": "Touch", "spellType": "utility", "target": "1 person within reach", "effect": "Restores SP × 2 Health Levels and ends Dying", "duration": "Instant", "defending": "WILL Essence, if unwilling", "overflow": { "1x": "½ SP additional Health Levels, and one condition is removed.", "2x+": "Full Health Level restoration, and all conditions from the Cleanse list are removed." }, "sp": { "effect": { "times": 2 }, "overflow": { "1x": { "times": 0.5 } } }, "flavorLine": "The most powerful healing available through Evocation, and still not a resurrection. The target has to be alive when it lands. Sovereign Soul applies." },
    { "id": "vigil", "name": "Vigil", "tier": "superior", "domain": "soul", "glyph": "Binding", "tn": 8, "th": 4, "range": "Touch", "spellType": "utility", "target": "1 body dead within WILL minutes", "effect": "Holds the soul in place and arrests decay", "duration": "Concentration", "defending": "None", "overflow": { "1x": "The ward persists WILL minutes after concentration ends.", "2x+": "The ward persists WILL hours after concentration ends, and the body is protected from further harm." }, "tags": ["Concentration"], "flavorLine": "Held, not cast and forgotten. The Arcanist is carrying something, and everything else they do is harder for it. Letting go is always available, and always a decision someone has to say out loud." },
    { "id": "warding-aether", "name": "Warding — Aether", "tier": "superior", "domain": "soul", "glyph": ["Binding", "Barrier"], "tn": 8, "th": 4, "spellType": "defensive", "disciplines": ["alchemy"], "target": "One suit of armor, Mid quality or better", "effect": "The armor's RES applies to Aether damage. Occupies one mod slot.", "duration": "Permanent", "defending": "None", "overflow": { "1x": "RES against Aether damage increases by 1.", "2x+": "RES against Aether damage increases by 2." }, "tags": ["Alch."], "flavorLine": "Raw Aether goes through armor, barriers, and most of what anyone puts between themselves and it. This is the exception, and there is no other." }
  ],

  /* CREATION FLOW -- the ordered wizard steps and the rules for leftover CP.
     `steps` is the 8-step sequence the wizard renders: `short` names a step in
     the step strip and as its title, `label` is the sentence under the title,
     and an optional `note` follows it (Decision 161).
     `boostRules.cpCostPerPoint` is what one Boost of a stat or skill costs from
     leftover Character Points (F2, closed by Decision 97), and
     `boostRules.cpPerPowerRank` what one rank of any power costs, a Discipline
     included (Decision 157), and CP can learn a power at rank 1 (Decision 264). The rest of the
     boost rules are the engine's, not settings: any one target is boosted at
     most the power level's `maxBoost` times (Decision 3), the stat cap and
     Max Skill Rank still bound it, and LUCK bought with CP is a Boost of
     LUCK under the same cap (Decision 218). Fields that restated those were deleted (Decision 135;
     Decision 64 is the precedent). Reorder/relabel steps freely; keep
     step `id`s stable if the wizard branches on them. */
  "creationFlow": {
    "steps": [
      {
        "id": "power-level",
        "n": 1,
        "short": "Power Level",
        "label": "Determine the Campaign Power Level with your GM"
      },
      {
        "id": "concept",
        "n": 2,
        "short": "Concept",
        "label": "Decide who you want to be in NYTE City"
      },
      {
        "id": "stats",
        "n": 3,
        "short": "Stats",
        "label": "Point buy: spend your Stat Points on your Base Stats",
        /* The line when the table rolls for Stat Points (creation.statMethod, Decision 150). Read by stepHeader. */
        "byStatMethod": {
          "rolled": { "label": "Roll for your Stat Points and assign your Base Stats", "note": "Explosions do not happen on creation rolls." }
        }
      },
      {
        "id": "archetype",
        "n": 4,
        "short": "Archetype",
        "label": "Choose your Archetype — the pivot that sharpens who you are becoming"
      },
      {
        "id": "history",
        "n": 5,
        "short": "History",
        "label": "Build your character's history: What shaped them? What do they owe, fear, or want?"
      },
      {
        "id": "skills",
        "n": 6,
        "short": "Skills",
        "label": "Allocate Skill Points to reflect your training and expertise"
      },
      {
        "id": "character-points",
        "n": 7,
        "short": "Character Points",
        "label": "Spend Character Points on Advantages, Disadvantages, and powers. Allocate any remaining points.",
        "note": "Disadvantages grant CP (no cap). Leftover CP buys LUCK, boosts skills and stats, or raises or learns a power, up to the Max Character Point Boost on each."
      }
    ],
    "boostRules": {
      "cpCostPerPoint": 1,
      "cpPerPowerRank": 5
    }
  }
};
