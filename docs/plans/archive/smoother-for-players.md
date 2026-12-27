# Plan — Smoother for players: the sheet and the wizard

**Status:** **closed 2026-12-26** (Ken): all seven sessions are built (SM1–SM7; Decisions 389–404, app 0.120.1–0.126.1), and measured the
same day. The result, and what's left, are in §8. **Approved 2026-12-24** by Ken, all seven in this order (§5). Proposed that day by Claude (Opus), from Ken's ask ("I am looking for ways to make the experience smoother
for our players") and two critiques run that day. Nothing here is a decision until the session that
builds it numbers it in `SCHEMA.md` §4. Its sessions are `SM`_n_ (SM for smooth) and its questions `SMQ`_n_ (§5).
**Covers:** PT14, PT15, PT18, PT25 and PT36, held since the first playtest; PT38–PT55, new here (§2); and the wishes W117,
W188, W191, W213, W214 and W215.
**Sources:** the critiques, in `../../../.impeccable/critique/`: `2026-12-25T04-43-52Z__src-ui-sheet-js.md` and
`2026-12-25T04-43-52Z__src-ui-wizard-js.md` (stamped in UTC); `../../audits/2026-12-07_playtest-feedback-audit.md`; `PRODUCT.md`, *The
usability yardstick*; the CRB's `0300` (Essence Checks) and `0540` (Pain, Shock, At Zero). App 0.120.0.
**Tier:** SM1 and SM7 are *Fix*. The rest are *Rule or shape*.
**Out of scope:** GM mode (Ken), new rules, new features.

---

## 1. Where things stand

| Surface | 2026-12-04 | 2026-12-07 | 2026-12-24 | P1s now |
|---|---|---|---|---|
| The play sheet | 24/40 | 28/40 | **29/40** | 3 |
| The creation wizard | 25/40 | 29/40 | **24/40** | 2 |

**The wizard didn't get worse.** Every job timed again is as fast or faster: a veteran's Mercenary went from about 35 clicks
and 44 keys to 32 and 33. A fresh reviewer marked harder on things that were there on 2026-12-07 and are still there: an
archetype change that wipes your choices, and words nobody explains. A score moves a few points with the reviewer; the timed
jobs and the findings are what to steer by.

| Job | 2026-12-07 | 2026-12-24 |
|---|---|---|
| HP, from anywhere | glance | glance |
| What a hit did, after the toast | 2 taps | 2 taps and a swipe (PT18) |
| Shoot, on a phone | ≈1.8 screens down | ≈1 screen, or at hand in the encounter panel |
| Record a cast | nowhere | 7 taps + 2 keys |
| A veteran's Mercenary | ≈35 clicks + 44 keys | 32 clicks + 33 keys |
| Skills, with a mouse | 20 clicks | 14 clicks |

**What's fine, and stays alone:** no sideways page scroll at any width in the sheet's seeds or the wizard, no press over
about 200ms on a slowed phone but one (PT49), and motion that never blocks a press.

## 2. The findings, ranked

**Rank** is by how often a player meets it and what it costs them. *Checked* means Claude re-ran it or read the code after the
reviewers did; the rest is one reviewer's measurement, for the order's pre-flight to repeat.

| Rank | Id | Surface | What a player meets | Sev | Session |
|---|---|---|---|---|---|
| 1 | `PT38` | Sheet | **Take a hit hides its question.** On a 375×740 phone the check starts below the fold and Apply is grey for a reason you can't see. Enter does nothing. *Checked* | P1 | SM2 |
| 2 | `PT39` | Sheet | **An Essence Check is demanded and never explained.** "TN 8 TH 2 · your BOD 4": no dice, no tappable term, no entry in Vocab. The book takes a die off for each Pain Level (`0540`), and the check doesn't say so beside the score. *Checked* | P1 | SM2 |
| 3 | `PT25` | Wizard | **Changing archetype or subtype wipes your choices without a word.** An Arcanist loses the Origin, Aberration, both rolls and up to 14 spells to one tap. No Undo. *Checked* | P1 | SM3 |
| 4 | `PT15` | Wizard | **The wizard explains none of its words.** The sheet has Help, Vocab and tips on terms; `wizard.js` draws none. The learner is the one in the wizard. *Checked* | P1 | SM4 |
| 5 | `PT40` | Sheet | **The encounter panel has no defence.** No Dodge, no Parry, no armor. On a phone the panel covers the sheet that has them. *Checked* | P1 | SM5 |
| 6 | `PT18` | Sheet | **The last hit can't be recalled in one tap**, after about 6 seconds | P2 | SM5 |
| 7 | `PT42` | Sheet | **Find a skill doesn't know what players say.** Sneak, hide, hack, fight, notice, drive and perception find nothing. *Checked* | P2 | SM5 |
| 8 | `PT41` | Sheet | **A cast that works says little and leaves no trace:** "Manifest", no damage, no toast | P2 | SM5 |
| 9 | `PT49` | Wizard | **On a phone the pinned bars take 29 to 50% of the screen**, and Skills and Character Points show no choice above the fold. Setting a rank from the strip redraws once a rank: 336 to 432ms on a slowed phone | P2 | SM6 |
| 10 | `PT44` | Both | **Focus falls to the page body:** Cancel on 6 of 7 Trackers forms, Remove on Loadout, "4 to fix first". *Checked for the first* | P2 | SM1 |
| 11 | `PT50` | Wizard | **The bottom bar gets in the way.** At 1280, 14 of 72 Tab stops on Skills are hidden behind it. On a phone in Expert mode, a tap on Continue missed as the bar moved (2 of 2, touch emulation) | P2 | SM1 |
| 12 | `PT46` | Sheet | **Words that say less than is true.** End encounter says "Nothing is running." while Bleeding runs; the Activity Log's times are UTC; Helpless on the strip is a colour alone; Undo last action says nothing. *Checked for the first three, in the code* | P2 | SM1 |
| 13 | `PT14` | Wizard | **The lock doesn't say where the file went, or what's next.** Six seconds, then nothing | P2 | SM4 |
| 14 | `PT52` | Wizard | **Stats are spent before you see what they're for.** What each archetype asks sits closed below all eight | P2 | SM4 |
| 15 | `PT51` | Wizard | **What's undone isn't said.** A later step you broke stays plain in the list; a CP Boost reopens Skills unannounced; "5 Stat Points unspent" doesn't say you can't lock with them | P2 | SM3 |
| 16 | `PT43` | Sheet | **Loadout's weapon rows scroll sideways on a phone.** Fire, Reload and Remove start past the edge | P2 | SM6 |
| 17 | `PT47` | Both | **Text too faint to read:** locked Milestones (2.7 to 3.8:1), spells you can't take yet (2.3 to 3.05), step numbers ahead (1.3 to 1.6), a skill's unused Synergy (3.5, light), a partly emptied Health Level (W213) | P2 | SM1 |
| 18 | `PT48` | Both | **Small targets, repeated names.** Close buttons are 28px and 22px where the rule is 44; up to 136 buttons are named only "Add" or "Buy"; section titles aren't headings | P2 | SM1 |
| 19 | `PT53` | Wizard | **Descriptions are small:** 11.84px on Stats and Skills, 10.67px in the pool's note | P2 | SM6 |
| 20 | `PT36` | All | **On iPhone and iPad, Cancel in a confirm loses focus** | P2 | SM1 |
| 21 | `PT45` | Both | **A shadow down the right edge** below 1280, from the closed Vitals drawer. Plain in the light theme. *Checked in the code* | P3 | SM1 |

**Added 2026-12-26,** after SM6, outside the ranking:

| Id | Surface | What a player meets | Session |
|---|---|---|---|
| `PT54` | Wizard | **A stat's strip doesn't say what its small numbers are.** At Body 10 the modifier reads "+4", and so does the price under the 8. *Ken, on a phone* | SM7 |
| `PT55` | Wizard, GM | **Typing in a filter can lose the results.** From low on Character Points on a phone, "st" lands about 30,000px past the first match. *Claude, reviewing SM6 B; on `main` before it* | SM7 |

## 3. The sessions

In the order to build them. SM1 comes first because it's small, certain and needs no answers. SM2 and SM3 fix what hurts most.

| # | Session | What a player gets | Findings and wishes | Tier | `/impeccable` |
|---|---|---|---|---|---|
| **SM1** | **Rough edges** (built, app 0.120.2) | Nothing loses your place, close buttons are easy to hit, faint text reads, and the sheet's small lies are gone. Two PRs: the sheet, then the wizard | PT36, PT44–PT48, PT50, W213 | Fix | `harden`, `polish` |
| **SM2** | **Take a hit, on a phone** (✅ built, app 0.121.0, Decisions 389 and 390: [`SM2-take-a-hit-on-a-phone.md`](smoother-for-players/SM2-take-a-hit-on-a-phone.md)) | The question, the result and Apply are on screen together. The check says what to roll, in words | PT38, PT39 | Rule or shape | `adapt`, `clarify` |
| **SM3** | **Change your mind** (✅ built, app 0.122.0, Decisions 391 and 392: [`SM3-change-your-mind.md`](smoother-for-players/SM3-change-your-mind.md)) | Try another archetype and one tap brings everything back. The step list marks what a change broke, and says what must be spent before you lock | PT25, PT51 | Rule or shape | `harden` |
| **SM4** | **The wizard explains itself** (✅ built 2026-12-25, app 0.123.0, Decisions 393–395: [`SM4-the-wizard-explains-itself.md`](smoother-for-players/SM4-the-wizard-explains-itself.md)) | Tap a word, get its rule, as on the sheet. Help is in the header. Stats says what each archetype wants before you spend. The lock says where your file is and what to do next | PT15, PT14, PT52 | Rule or shape | `clarify`, `onboard` |
| **SM5** | **What do I roll?** ✅ built 2026-12-25, app 0.124.0 ([`SM5-what-do-i-roll.md`](smoother-for-players/SM5-what-do-i-roll.md)) | Dodge, Parry and armor in the encounter panel; the last hit in HP's popover; "sneak" finds Stealth; a cast says what it did | PT40, PT18, PT42, PT41 | Rule or shape | `layout`, `clarify` |
| **SM6** | **Room on a phone** ✅ built 2026-12-26, two parts, apps 0.125.0 and 0.126.0, Decisions 400 to 404 ([`SM6-room-on-a-phone.md`](smoother-for-players/SM6-room-on-a-phone.md)) | Smaller pinned bars, a choice in view on every step, stats in two taps, bigger descriptions, weapon rows as cards, a header that fits | PT43, PT49, PT53, W214, W215 | Rule or shape | `adapt`, `typeset` |
| **SM7** | **Loose ends** (✅ built 2026-12-26, app 0.126.1: [`SM7-loose-ends.md`](smoother-for-players/SM7-loose-ends.md)) | Talented asks for its pick; your own spell's top line shows the numbers you'll cast at; Master warns when it won't lower anything; a stat's prices are explained; a filter shows its first match | W117, W188, W191, PT54, PT55 | Fix | `clarify` |

**Then measure:** the same two critiques and the same jobs. Ken closed the plan before they ran; the result is in §8.

**One at a time.** SM1, SM2 and SM5 share `sheet.js`; SM3, SM4 and SM6 share `wizard.js`. A sheet session and a wizard session
can run side by side only if neither touches `shared.js` or `shadows.css`, and most do.

## 4. What constrains them

- **SM2 reopens two of Ken's answers,** so it needs his yes. HFQ6 kept the player's hit form as it was, because Apply was
  already in the foot (Decision 374 rebuilt only the GM's). What's new: the check above that foot is off screen on a phone. And
  QQ51 showed the stat, not the dice, because a computed pool was a decision and the playtest was days away. That deadline has
  passed. **Ken said yes to both** (SMQ2, SMQ3).
- **SM3 keeps the clear** (Decision 111): the old picks still go. It adds the way back. No confirm dialog, so a veteran isn't
  slowed. Decision 162 keeps Continue open on unspent points; only the words change. Decision 83's step states would reach
  steps ahead of you.
- **SM4 keeps the book's order** (276 and 333 turned down Archetype before Stats) and uses the tips the sheet has (139, 287,
  291), so nothing is written twice. Decision 234 limits the wizard's header. The lock's line sits on Main and blocks nothing
  (163 turned down a full-screen card).
- **SM5 amends the panel's contents** (361, 382); neither weighed defence. The last hit is read from the audit trail, never
  stored. A cast log stays rejected (340), and so do spells on Main (158).
- **SM6 keeps** the pinned bars letting go while you type (161), no chips on a phone (332) and the rank strip (378), which W215
  extends to stats. A stat's next point costs 2 from 6 and 10, so its strip has to show the price.

## 5. Questions for Ken

**Answered by Ken, 2026-12-24.** The defaults stand, with what he added.

| # | Question | Default | Ken |
|---|---|---|---|
| **SMQ1** | Build all seven, in this order? | **Yes.** If you want less, SM1 to SM4 hold four of the five P1s and everything that loses a player's work or place | **Yes** |
| **SMQ2** | Reopen the player's Take a hit (HFQ6)? | **Yes:** the GM form's idea, with the unanswered check as a button in the foot, beside the result | **Yes** |
| **SMQ3** | Reopen what the check line shows (QQ51)? | **Yes, in words:** "Roll 4d10, one fewer for each Pain Level. An 8 or more is a Hit, a 1 cancels one, a 10 rolls again. You need 2." No computed pool until SMQ4 is ruled | **Yes.** SMQ4's answer adds: each Pain Level you had *before* the hit |
| **SMQ4** | Does the Pain from the hit itself cut that hit's Shock Check, or only the Pain you already had? `0540` takes a die per Pain Level and exempts only the check at zero | **Ask Deighton** | **Only the Pain you already had:** "Pain is applied after effects have landed, not during." So no flag. The book doesn't say it yet: `crb-catch-up.md`, 0540. With this answered, SM2's order can weigh showing the number of dice itself |
| **SMQ5** | Changing archetype: a toast with **Undo**, or ask first? | **Undo.** Asking slows everyone who meant it | **Default** |
| **SMQ6** | Should each archetype offer a suggested stat spread for a new player? | **Not here.** It's Deighton's to write | **Agreed,** not in this plan |
| **SMQ7** | At 1280, Main and the encounter panel show about ten things twice. Hide Main's (W205)? | **Wait for a playtest,** as Decision 361 says. This is a reviewer's opinion, not a table's | **Undecided.** He dislikes the repeats, and dislikes the screen changing on a player without feedback more. A Main that morphs in an encounter was weighed; the side panel won because it's in reach on every tab. The default holds, and W205 keeps his reasons |

## 6. Left out, and why

- **GM mode:** Ken's call. PT19, PT20, PT32, PT33, PT34 and PT37 stay where they are.
- **A line when a typed number is clamped:** Ken said no (QQ13), and nothing new has come up.
- **Spells on Main, a "More" menu for the tabs, dice rolled in the app:** settled (158, 140, 11).
- **The rest of PT21,** heading order aside: small, and mostly GM mode's or Reference's.
- **Minor notes** (unlabelled boxes in the HP and SAN popovers, the toast over the panel's last row on a phone, a grenade's
  missing radius, the Body Shop closing after each part) are in the snapshots. A session on that screen can take them.

## 7. What this can't tell you

No real player, real phone keyboard or screen reader was used. (Since then Ken has tried SM6 on a phone: "everything was looking
good from the phone", 2026-12-26. Nobody has tried a screen reader.) The characters were Dead Air's, and only a Professional and an
Arcanist went through the wizard. If a table has played since 2026-12-07, what it got stuck on outranks this list.

## 8. Closing it, 2026-12-26

**Built:** all of §2's findings (PT14, PT15, PT18, PT25, PT36 and PT38–PT55) and six wishes (W117, W188, W191, W213, W214 and W215).

**What it left, all on the wishlist:**
- W216, picking a card straight after typing a number in the wizard.
- W217, a check's dice and TN with traits, chrome and low SAN worked in.
- W218, a typed stepper value that moves its field when a filter is on.
- W219, a phone's keyboard that may cover a filter's first match.
- W205, Main's duplicate controls during an encounter, which waits on a playtest (SMQ7).

**Never checked:** a screen reader.

### Measured, 2026-12-26

**It helped, most of all in the wizard.** App 0.126.1 at `236593f3`, the build that's live. The two critiques, run as on 2026-12-24 by reviewers who saw
no earlier score and no list of what was fixed. Snapshots, in `../../../.impeccable/critique/`: `2026-12-27T02-22-26Z__src-ui-sheet-js.md` and
`2026-12-27T02-22-26Z__src-ui-wizard-js.md` (stamped in UTC).

| Surface | 2026-12-04 | 2026-12-07 | 2026-12-24 | 2026-12-26 | The blind pair: 0.120.0 → 0.126.1 |
|---|---|---|---|---|---|
| The play sheet | 24 | 28 | 29 | **30/40** | 26 → **30** |
| The creation wizard | 25 | 29 | 24 | **32/40** | 24 → **30** |

**How much is the app, and how much the reviewer.** The last column is new: for each surface, one more reviewer scored both builds side by side,
unlabelled, with the versions hidden. So the app is worth about four points on the sheet and six in the wizard. The sheet's headline moved
only one because 2026-12-24's reviewer marked the old sheet higher (29) than this one did (26). About two of the wizard's eight points are
a kinder reviewer. The sheet's *Control and freedom* fell from 4 to 3 with nothing changed in the app: that's the reviewer too.

**The jobs.** The wizard's were counted by one script on both builds. Its path spends points differently from 2026-12-24's, so compare across a row, not with §1.

| Job | 0.120.0 | 0.126.1 |
|---|---|---|
| HP, from anywhere | glance | glance |
| What a hit did, after the toast | 2 taps and a swipe | **1 tap** |
| Shoot, on a phone | ≈1 screen, or at hand in the encounter panel | the same |
| What to roll when attacked, in an encounter | not there | **on the panel** |
| Record a cast | 7 taps + 2 keys, and it ends in silence | 7 taps + 2 keys, and it says what the spell did |
| A veteran's Mercenary | 35 clicks + 30 keys | **35 clicks + 37 keys**: slower (PT65) |
| The same, mouse only | 54 clicks + 4 keys | 54 clicks + 4 keys |
| The same, on a phone | 56 taps + 14 keys | **64 taps + 4 keys**: no keyboard for stats |
| Skills, with a mouse | 14 clicks | 14 clicks |

**The findings.** Every one in §2 is gone for a player, on a phone and on a laptop where it applies. Each was run in 0.126.1, by Claude or a reviewer, most beside
0.120.0. Three carry a note:
- **PT36** (focus after Cancel on iPhone and iPad) was checked in its test only. No iPhone or iPad was used.
- **PT15** is fixed as Decision 393 drew it. The Archetype step still has no word to tap, and its own words aren't in Vocab (PT60).
- **PT42**'s words work, and others still find nothing (PT56).

**One thing got worse besides the keys:** SM1's bigger close button leaves a phone's toast too narrow for its last words (PT57).

**New findings,** ranked by how often a player meets them and what they cost. All were checked by Claude in the app or the markup. None is fixed or
planned.

| Rank | Id | Surface | What a player meets | Sev |
|---|---|---|---|---|
| 1 | `PT56` | Sheet | **Searches miss ordinary words.** Persuade, intimidate, swim, lockpick, first aid, bribe and negotiate find no skill, and "follow" finds Rifles. In the weapon catalog, "pistol" finds 0 of 54. Decision 399 says to reopen its words when players type ones that find nothing | P2 |
| 2 | `PT57` | Sheet | **On a phone a toast cuts off its number:** "Single −1 (6/…", at 375px. 0.120.0 showed it whole | P2 |
| 3 | `PT58` | Sheet | **The box beside HP holds damage taken and doesn't say so.** Type 15 for 15 HP and you have 5 of 20. SAN's popover has the same kind of box. §6 had this as a minor note | P2 |
| 4 | `PT59` | Both | **Undo leaves while you reach for it:** six seconds, even with the mouse or the keyboard on it. After that it's at the bottom of Progression | P2 |
| 5 | `PT60` | Wizard | **Archetype explains the least.** No word on the step can be tapped; Tweak, Subtype and Natural Advantage aren't in Vocab; and after a pick all five cards stay open, about 5,000px on a phone. Links inside the book's text stay turned down (393) | P2; its reviewer said P1 |
| 6 | `PT61` | Both | **Tabbing backwards goes behind the header.** On the sheet's Skills, 12 of 41 stops at 1280 and 21 of 41 at 375. Forwards is clean. It was there in 0.120.0; PT50 fixed only the bottom bar | P2 |
| 7 | `PT62` | Sheet | **"Cast a spell" opens on "Something else",** with TN and TH blank, though the caster knows spells | P2 |
| 8 | `PT63` | Wizard | **The Focus Stat roll takes any number.** 60 on a 1d4 gives 60 points. The Çredits roll refuses this | P2 |
| 9 | `PT64` | Sheet | **A screen reader isn't told which tab is open,** and six buttons are all named "Master (30 IP)". GM mode's tabs say it (272) | P2 |
| 10 | `PT65` | Wizard | **Stats takes the keyboard 33 keys, not 26:** each stat's new word tip is a Tab stop | P3 |
| 11 | `PT66` | Wizard | **The step list scrolls away on a laptop,** leaving an empty column | P3 |

**Not raised again:** a caster's Main with no spells, the sheet reviewer's only P1, is settled (158) and held as PT17.
