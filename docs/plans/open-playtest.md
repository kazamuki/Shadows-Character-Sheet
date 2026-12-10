# Plan: before the open playtest

**Status:** open, 2026-12-09. **Source:** [the 2026-12-07 feedback audit](../audits/2026-12-07_playtest-feedback-audit.md),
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
| **Q12** | PT31: GM mode | `gm.js` | [`open-playtest/Q12-delete-is-where-you-look.md`](open-playtest/Q12-delete-is-where-you-look.md) | **built** (PR open; approved 2026-12-09, both Default) |

After these, the audit's §4: PT29 (grenades as a count) and PT30 (a casting panel) as proposals, then the held Fix
items by surface.
