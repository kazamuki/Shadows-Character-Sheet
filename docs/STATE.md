# State of the build

**Updated:** 2026-12-25
**Versions:** app `0.122.0` · game data `0.76` · character schema `0.51` · table schema `0.23` · pack schema `0.3` · ruleset **CRB v4 (in progress)**
The app prints its own version in the footer — compare it against this line before debugging anything.
**Suite:** `npm run verify` passes · **0 todo** (a todo is a confirmed defect written as a failing test; CI reports the rest)

This is the working document. It says where the build stands, what is in flight,
and who can clear what. It is **rewritten, not appended** — if a line here is out
of date it is a bug. History lives in `log/`; the authority on architecture,
schemas, decisions and flags is `SCHEMA.md`; `INDEX.md` finds anything else.
**What a plan built, and in which version, is in that plan's file**, not here.

---

## 1. Where things stand

The app is a browser character creator and live play sheet for **Shadows**
(Synergy system). Eight-step wizard → lock → seven-tab sheet. It runs from
`file://` with no server and no build step, which drives most of the
architecture and is enforced by tests.

**This section says what exists, not how each piece works.** What a rule or
behaviour is, and why, is its decision: `INDEX.md` §3 lists every one by
topic. What shipped when is `log/shipped.md`. Don't add a clause here per
decision; that's how this section reached 1,500 words (`log/archive.md` §4).

- **The player sheet** is built and covered by tests: the whole wizard; every
  sheet tab; damage, Pain, armor, Conditions, healing and Take a hit; Sanity,
  Luck, Çredits, IP, Milestones and the session log; loadout with the gear
  catalog; encounter mode (rounds, timers, limited uses, End and its wrap-up); Expert mode; Help and Guide lines; an undoable audit trail; a
  printable sheet, filled or blank. Traits' effects are data (`grants`),
  computed where the engine can and shown as tags everywhere.
- **The archetypes**: the Professional and the Arcanist (`draft`), the
  Werewolf (`0414`) and the Vampire (`0413`), both `draft` with their Majors,
  and a player-written **Custom** one. The Cyborg is cut, still `tbd`, and
  retired from the picker (Decision 277; §3). Supernatural powers have ranks; creation follows the book's caps
  (240, 264) and play stops at 10 (194).
- **Magic** (spells, Cascade, Aberrations, holding a spell) and **combat**
  are built end to end, and both plans are closed.
- **GM mode** is **launched** (260), on for everyone: a table file with its
  cast, players and their characters as copies, packs and the Codex,
  encounters, sessions and the close-out, the Reference, Find and Jot, undo,
  Help and keys. The switch stays, on; tests reach its switched-off path
  through the harness's `GM_OFF`. A GM session is an ordinary batch, with its
  changelog lines and an app bump.
- **CRANK** reputation is on for everyone (239). Rep stops at 0 but for **Burned**; Reputation and Burned set a starting rep (295, 296).
- The engine reproduces the CRB's worked examples (`tests/rules.test.mjs`),
  and a hostile file renders safely everywhere (`tests/hostile.test.mjs`).

**The print front page is full.** Anything more there breaks to a second
page (96). Four pages in all, the archetype's last (153). **One known defect:** the frame/texture decoration shows
on screen but not in Chrome's print/PDF output (Decision 94). Cosmetic only.

---

## 2. Shipped, and what it left behind

The batch board is `log/shipped.md`. **Demo hosting:**
`charactersheet.shadowsrpg.com`, via GitHub Pages, deployed only by the
**release** workflow (Decision 138). The live version is the latest `v*` tag.
How to release is in `CLAUDE.md`, and only there.

**The conventions a change follows** (`excludes`, `grants()`, data paths,
proving a change invisible, the helpers to reuse, focus and redraws) are in
`SCHEMA.md` §1, *Conventions*. Retired text lives in `log/archive.md`,
verbatim.

---

## 3. Areas of work

Grouped by what part of the app or ruleset they touch, not by who owns
them — a status and what's blocking it travel with the topic. `SCHEMA.md` §5
is the authority on a flag's full text.

**Legend:** ✅ done · ⏭ ready (nothing external blocks starting) · 📋 planned (a plan doc exists) · 🔶 partial/stable · ⏸ blocked

| Area | Status | Waiting on |
|---|---|---|
| **Gear & Combat** | ✅ built, plan closed | Deighton: **F42** (which damage Resistance answers), **F48** (the book's ten untyped weapons) |
| **Milestones** — F12, F32 | ✅ built: any Minor repeats, each with its chooser | Ken: **F32** (Arcanist Majors; until then **Add one** is the stand-in) and **F12** |
| **Advantages/Disadvantages fine print** | 🔶 mostly settled · two `excludes` pairs (235, 296) | Deighton. The CRB names no other pair, so none is invented |
| **Cybernetics** | ✅ built, plan closed 2026-12-21 (`plans/archive/cybernetics.md`; CH1–CH7, app 0.100.0–0.107.0, Decisions 346–358 and 363–365). The Cyborg stays retired (277); saved ones stay as they are (W61) | Deighton: **F61** (the two worksheet tabs disagree), **F62** (team-filled parts), **F63** (no Skill for ranged chrome). Ken's CRB pass: `crb-catch-up.md` › 0470 |
| **Encounter mode** — `plans/archive/encounter-mode.md` · W128 | ✅ launched (Decision 375, app 0.111.0, data 0.75); plan closed (EN0–EN5). ✅ **EN6 built** (Decision 382, app 0.116.0): Turn Reset, Take a hit and End always on screen. ✅ **EN7 built** (Decisions 385 and 386, app 0.118.0): a panel you can widen, a Condition picker with a filter, and popouts that stay in the window | Deighton: what charging does and Extended cast (W207, W203) |
| **Vampire** — `0413` · **Werewolf** — `0414` | ✅ built as the 2026-10-22 book prints | Nobody. Whether they leave `draft` is Ken's (the chapters dropped "Under Construction") |
| **Arcanist / Magic** — `plans/magic-glow-up-v2.md` | ✅ the glow-up is built and its plan closed 2026-12-24 (`plans/archive/magic-glow-up.md`; AE1–AE6, AE5b, AE8; Decisions 338–345). ⏸ **AE7 left:** the CRB's magic revision as data | **AE7:** Deighton and Bill sign off the revision checklist's Part 1, then Ken's 0480 and Appendix edits. Ken and the team: try the improvised potency table (**F60**). Deighton: **F43**, **F56**, **F57**, **F58**, **F59** |
| **GM mode** | 🔶 launched; its plans are closed (`plans/archive/`), the loose ends (S32) built in 0.84.0 | Scott: a session on the live version first (W183), then the Orders table (W184) and `2612`'s entries in v2's format (W185). **Deighton's read of Help's words** (GQ39) arrives as edits to `gmGuide` |
| **GM motion** — `plans/archive/gm-motion.md` | ✅ **built, plan closed 2026-12-24** (TM1–TM4; Decisions 368, 371, 379 and 388; app 0.120.0): a pinned turn strip, hits you can see, waves, and a round and a fight that end where the GM can see them | Nobody |
| **Wizard motion** — `plans/archive/wizard-motion.md` | ✅ **built, plan closed 2026-12-23** (WZ1–WZ4; Decisions 378, 380, 381, 383 and 384; app 0.117.0): each step glides in, the bar names what's next, a skill's rank takes two taps on a phone, and a pick or a point shows what it did | Nobody |
| **The GM's hit form** — `plans/archive/hit-form.md` | ✅ **HF1 built** (Decision 374, app 0.110.0): fields first, then what the hit can cause, then the result, Cancel and Apply pinned below, nothing moving while you type | Ken: try it on a phone, with the keyboard up (HFQ2) |
| **What's new** — `plans/archive/whats-new.md` | ✅ **WN1 built** (Decision 377, app 0.112.0): a release sorted by area, a colored chip for each kind of change, the unreleased list cut to about half. A new changelog line goes under its area and type | Nobody |
| **The book** — `plans/crb-catch-up.md` | 📋 what the CRB still needs from the sheet, by chapter, against the mirror at `8231528` | Ken: the EMP *names* wait on the book. Scott: confirm the four inscribed Cantrips' TN 7 is his change. Deighton: whether a power that prints its own action keeps it under the free-SFR ruling, and FG-1's Injured / Maimed |
| **Smoother for players** — `plans/smoother-for-players.md` | 📋 approved 2026-12-24: SM1–SM7, the sheet and the wizard. ✅ SM1 built (app 0.120.2). ✅ SM2, Take a hit on a phone, built (app 0.121.0, Decisions 389 and 390). ✅ SM3, Change your mind, built (app 0.122.0, Decisions 391 and 392). ⏭ SM4, The wizard explains itself, has an approved work order (`plans/smoother-for-players/SM4-the-wizard-explains-itself.md`) and is ready to build | Nobody |
| **CRANK skims** — `plans/crank-skims.md` | 🔨 SK0 built 2026-12-24: Lab v12 (`tools/skim-lab/`), a solo hacking game between jobs, for points. Not in the app yet | Playtesting; Ken: approve the rest of the plan (SKQ3–SKQ7, SKQ9) |
| **Print sheet — visual system** — `plans/print-sheet-scotts-look.md` | 📋 front-page restyle proposed and mocked up | Ken: approve the plan. Scott: send the files (PQ1, PQ2). Deighton: PQ3 |
| **Playtest usability** — `plans/archive/playtest-usability.md` (closed 2026-12-07) and `plans/archive/open-playtest.md` (closed 2026-12-09), from `audits/2026-12-07_playtest-feedback-audit.md` | ✅ **Done.** Q1–Q8 built (Decisions 332–337) and released in 0.89.0 and 0.91.0; Q9 measured it after the 2026-12-07 playtest: wizard 25→29, sheet 24→28, GM mode 26→28 of 40. New playtesters' GMs get `playtest/stuck-sheet.md`. The feedback audit's three Fix sessions are merged (app 0.91.3). PT29, grenades you throw, is built (`plans/archive/grenades.md`, app 0.119.0); **next:** the held Fix items (PT36 and PT37 among them) | Deighton and Scott: **F57**, what Mend Flesh's "1d SP" restores, with Ken's proposal |

Closed areas (audit remediation, the custom archetype, creation-pool
economics) are in `plans/archive/`.

---

## 4. Open engineering work

**The audit plan is done**, and `npm run phone-check` passes. rev 9's
`C1`–`C3` are still forward notes.

**A faster verify** (Decisions 321 and 376): the full suite runs once for each push, in CI; what to run locally is in `CLAUDE.md`. `phone-check` takes about 2 minutes. `audits/2026-12-23_test-suite-audit.md` §9 is done. CI also opens the app from disk in real Chrome on every code change (`npm run browser-check`), and a release opens the app it ships. GitHub won't merge into `main` without the check `ci-passed`: Ken's ruleset, which nobody can bypass while it's Active. The tests need Node 22.22.2 or later (jsdom 31), and start the app a quicker way that `SHADOWS_ORDINARY_BOOT=1` turns off: run the full suite with it before a jsdom update merges.

---

## 5. Where to start

**The live site is v0.120.0** (data 0.76, schema 0.51), released 2026-12-24: in GM mode, a round and a fight end where the GM can see them, and small changes across the table show what moved.

**Next is Ken's pick**, each built through a work order (`WORK-ORDERS.md`):
- **Magic** (`plans/magic-glow-up-v2.md`): only AE7 is left, and it waits on the book. The magic wishes that wait on nobody are listed in its §3.
- **Smoother for players** (`plans/smoother-for-players.md`): approved 2026-12-24, from critiques of the sheet (29/40) and the wizard (24/40). Seven sessions, in order; **SM1, small fixes, is built** (app 0.120.2) and **SM2, Take a hit on a phone** (app 0.121.0). **SM3, Change your mind, is built** (app 0.122.0). **SM4, The wizard explains itself,** has an approved work order and is ready to build. SM5 and SM6 each need one.
- **Sanity on the sheet** (`plans/archive/sanity-on-the-sheet.md`, O1, W134) is built (0.85.0, Decision 331, the PR open for review): the floor of 10, a SAN Breaker Check by severity, the low-SAN bands and Recover by days of rest. Maximum SAN from chrome is the cybernetics plan's CH2b (built, 0.104.0).
- **GM mode's loose ends** (`plans/archive/gm-loose-ends.md`, S32) are built (0.84.0, Decisions 328–330, the PR open for review): an unnamed seat reads as its player's character, the browser's own Print works on every page, Find reads gear, Exposure takes seats as buttons, a downed piece's RES is struck, and "slot in" is "import". What waits on Scott is W183–W185.
- **Loadout and gear** (`plans/loadout-and-gear-v2.md`; the first plan, L1–L5b, is archived): what's left is the natural-weapon follow-ons, each waiting on Deighton: L8 the Werewolf's damage (LQ40) and L9 a trained weapon as natural (W160). Bone Spines' grappling waits on Deighton (F55).
- **Closed plans** are in `plans/archive/`; cybernetics (CH1–CH7) left W194 (starting loadouts), W196 and W202, finding-things left W152–W157 and W159, powers-that-run W132's last two powers (`plans/crb-catch-up.md`), pools-and-numbers (J1–J4, 312–315, released in 0.76.0) F56 for Deighton, motion (I1–I4, 316–319, released in 0.80.0) W124, W129 and W128 once their rules exist, wizard motion (WZ1–WZ4) W215, and help-on-the-sheet (K1–K5) W177, removing Burned without Admin mode (with Scott), and Deighton's read of the sheet's Help copy.
- **The book's TOL for Entries 08 and 10** prints 2 and 3 in `2612`; the Stat Audit, the pack and the book's own formula give 1 and 2 (`audits/2026-11-20_reference-and-codex-pack-vs-mirror.md`). Ken's, in the CRB; the pack test names the pair until it lands.

**Ken alone:** F12 and F32, and the print plan (`plans/print-sheet-scotts-look.md`).

**Waiting on others:**
- **Deighton:** what a rank of Educated bought in play gives (F44: the IP buy refuses it until then), the held spell's WILL check (F43), and whether a Supernatural's Skills and Powers share its stats' headroom past 10. **One ruling on kickers may clear F46 and F47 together:** do dice stack, and which one is "your Kicker Die". F45 is Concierge's appraising Skill. Burned's buy-off against `0450` and Redeemed waits on the book.
- **Deighton, on vehicles (W91, off the plan):** 17 of the 28 follow-up questions
  (`reference/rulings-2026-10-23.md`), SH3, VK1b, and his in-person talk on
  vehicles without PROT and RES. The loadout plan's §6 lists the rest.
- **GM mode's open questions:** GQ5 and GQ22 ride on W184 and W185 (Scott's). GQ103–GQ106 are answered and built.
- **Deighton and Scott:** F57, Mend Flesh's "1d SP Health Levels", with Ken's proposal (SP in HP, no die) in its row; the ruling is asked to cover Return's "SP × 2 Health Levels" too.
- **Scott:** besides F57, no questions. What's his is to-dos (W183–W185, and the print plan's PQ1–PQ2), a session on the live version first: he tells Ken when one is done, and nobody asks him to reopen a page.

**The Arcanist's Origins sit beside the Unique Aberrations** (Ken, 2026-12-10): the Origin is how you came to magic,
the Aberrations what it did to you. Book, Blood and Bound come first, with more from Deighton; `archive/magic-glow-up.md` AE5.

---

## 6. Keeping this file honest

- **Every volatile fact lives here and nowhere else.** `CLAUDE.md` carries no
  counts. Log entries state figures *as of that session* and are never
  updated — they are history, and history does not drift.
- **`tests/docs.test.mjs` enforces it:** the todo count, the versions and this
  file's length are checked, the flag table is checked against the data, and
  every file `CLAUDE.md` points at must exist.
- **§3 is organized by topic, not by sequence, on purpose (2026-09-12).**
  Several areas are blocked on different people and resolve in whatever
  order those people answer. Don't reintroduce a `#` column to §3.
- **Describe what shipped in `log/` and the plan's file, not here.** A
  paragraph about a finished batch, or a list of which session built what in
  which version, is history; this file keeps only what's still true and
  what's next.
- **Rewrite §1–§5 when the change tier says so** (`CLAUDE.md`), in the same
  commit as the work.
