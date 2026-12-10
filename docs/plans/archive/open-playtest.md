# Plan: before the open playtest

**Status:** **closed 2026-12-09**: Q10–Q12 merged and released together as app 0.91.3 (*The close*, below). Opened 2026-12-09. **Source:** [the 2026-12-07 feedback audit](../../audits/2026-12-07_playtest-feedback-audit.md),
§3 (what's ranked before the open playtest) and §6 (how to run it). This file is the sessions' list. The findings,
their evidence and their ranks stay in the audit.

**Ids continue the playtest-usability plan's** (`plans/archive/playtest-usability.md`, closed): sessions **Q10** on,
questions **QQ51** on. The letters before Q were taken, and these sessions finish that plan's job.

## Sessions

Each is *Fix*: a work order, a Sonnet builder and a fresh Opus reviewer (QQ1). Their code is in different files, apart
from different rules in `shadows.css`, so they needn't wait on each other. They do share `CHANGELOG.md`, the version
and STATE. If two run at once, the one that
merges second takes the next patch and rebases its changelog lines.

| Session | Findings | Files | Order | Status |
|---|---|---|---|---|
| **Q10** | PT26, PT27, PT28: the sheet | `sheet.js`, `shared.js` (`openModal`), `shadows.css`, the data's three damage checks | [`open-playtest/Q10-the-sheet-keeps-what-you-typed.md`](open-playtest/Q10-the-sheet-keeps-what-you-typed.md) | **merged** (#453; approved 2026-12-09, all Default) |
| **Q11** | PT22, PT24, PT35, and PT23's flag (Content): the wizard | `sheet.js` (the shared spell picker), `wizard.js`, `shadows.css`, the data's Mend Flesh | [`open-playtest/Q11-the-wizard-fits-and-says-so.md`](open-playtest/Q11-the-wizard-fits-and-says-so.md) | **merged** (#455; approved 2026-12-09, all Default) |
| **Q12** | PT31: GM mode | `gm.js` | [`open-playtest/Q12-delete-is-where-you-look.md`](open-playtest/Q12-delete-is-where-you-look.md) | **merged** (#457; approved 2026-12-09, both Default) |

After these, the audit's §4: PT29 (grenades as a count) and PT30 (a casting panel) as proposals, then the held Fix
items by surface.

## The close

**Closed 2026-12-09**, the day it opened. Each session ran as a work order with a Sonnet builder and a fresh Opus
reviewer; none needed a decision, and no review came back with a must-fix.

- **Shipped:** the sheet's Take a hit keeps what you typed and the catalogs fit (Q10, #453); the wizard's starting-spells
  picker fits a phone, three wizard bugs, the light theme's Vitals rail, and Mend Flesh flagged (Q11, #455); an
  encounter's Delete at the top and a started fight opening on the fight (Q12, #457). Released as app **0.91.3**.
- **Ken's changes at review:** Q11's three (Mend Flesh's note in the Kicker Die notes' pattern, the sort reading "Sort:",
  and focus to the search after a pick only when it held text, which changed QQ56 for a phone's keyboard; #455).
- **Opened:** F57 (Mend Flesh's "1d SP", and Return's "SP × 2 Health Levels") to Deighton and Scott, with Ken's
  proposal (SP in HP, no die) in its SCHEMA §5 row (#456).
- **Found on the way, held:** PT36 (Cancel in a confirm leaves focus on `<body>` on iPhone and iPad) and PT37 (a planned
  encounter's Name field raises a phone's keyboard), both Q12's review, in the audit's §4 (#458).
- **Next** (the audit's §4, Ken's pick): PT29 and PT30 as proposals, or the held Fix items by surface, PT36 and PT37
  among them; then the open playtest, run as the audit's §6 says.

