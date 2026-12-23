/**
 * Documentation consistency.
 *
 * Every volatile fact in the docs has drifted at least once, and the file a
 * cold session reads FIRST was the worst offender: `CLAUDE.md` told three
 * sessions the suite was "20 passing, 2 todo" when it was 51/1, and that the
 * decision ledger was "at 54" when it was at 73. Separately, F10 was recorded
 * as closed in the docs on 2026-08-29 while `flagged: true` stayed in the data
 * — so players kept seeing a Design flag for finished work for four days.
 *
 * Docs that lie to the next session are a defect, not untidiness. This file
 * makes them fail the build (Decision 74).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { loadEngine } from "./harness.mjs";
import { ROOT } from "../tools/build.mjs";
import * as TR from "../tools/test-run.mjs";
import { launch } from "../tools/launch-browser.mjs";
import { againLine, phoneArgs, phoneJobs, runPasses } from "../tools/phone-run.mjs";

const { D } = loadEngine();
const read = p => readFileSync(join(ROOT, p), "utf8");
const STATE = read("docs/STATE.md");
const SCHEMA = read("docs/SCHEMA.md");
const CLAUDE = read("CLAUDE.md");
const INDEX  = read("docs/INDEX.md");

// One `## ` section of a document, from its heading to the next `## ` or the
// end. The slices used to end at "## 6.", which went when SCHEMA's roadmap
// moved to docs/log/archive.md: a missing end marker made indexOf return -1,
// and slice(a, -1) quietly kept going to the end of the file.
function section(doc, heading) {
  const start = doc.indexOf(heading);
  assert.ok(start >= 0, `no "${heading}" heading — did the document change shape?`);
  const next = doc.indexOf("\n## ", start + heading.length);
  return doc.slice(start, next < 0 ? undefined : next);
}
const LEDGER = section(SCHEMA, "## 4. Locked Decisions");
const FLAGS  = section(SCHEMA, "## 5. Open Flags");

test("STATE.md reports the real number of todo tests", () => {
  // Counted from source rather than by running the suite — this test IS the
  // suite, so it cannot run itself. Only the todo count is stated: a todo is
  // a confirmed defect written as a failing test, which a cold session must
  // know about. The pass total was dropped on Ken's call (AQ2, 2026-09-24):
  // CI reports it, and restating it cost every change a STATE edit.
  //
  // Match from `test(` to the callback's arrow, because a { todo: } option
  // object is the SECOND argument and is routinely written on its own line.
  // The first version of this only looked at the `test(` line, missed the one
  // real todo, and agreed with an updater script that had the identical bug —
  // which is exactly how a guard ends up validating its own blind spot.
  const files = readdirSync(join(ROOT, "tests")).filter(f => f.endsWith(".test.mjs"));
  let total = 0, todo = 0;
  for (const f of files) {
    for (const [, head] of read(join("tests", f)).matchAll(/^test\(([\s\S]*?)=>\s*\{/gm)) {
      total++;
      if (/\{\s*todo:/.test(head)) todo++;
    }
  }
  assert.ok(total > 100, `found only ${total} tests — did the test() format change?`);
  // The parser's own sanity check: if the sentinel appears anywhere in the test
  // sources but the counter found none, the counter is broken rather than the
  // suite being clean. THIS file is excluded from that scan, because the
  // assertion message below contains the sentinel itself — with it included the
  // check could never pass at zero todos, which is exactly the state Batch 3
  // reached. A guard that cannot express "all clear" is not a guard.
  const others = files.filter(f => f !== "docs.test.mjs").map(f => read(join("tests", f))).join("");
  assert.ok(todo > 0 || !/\{\s*todo:/.test(others),
    "a todo option exists in the tests but the counter found none — the parser is broken");

  const m = /\*\*Suite:\*\* `npm run verify` passes · \*\*(\d+) todo\*\*/.exec(STATE);
  assert.ok(m, "STATE.md's suite line is missing or reworded — keep the format so this can check it");
  assert.equal(Number(m[1]), todo, "STATE.md's todo count is stale");
  assert.doesNotMatch(STATE, /\d+ passing/, "STATE.md is restating the pass count again — CI reports it (AQ2)");
});

test("the decision ledger's numbering is unbroken and nothing restates its count", () => {
  const nums = [...SCHEMA.matchAll(/^(\d{1,3})\. \*\*/gm)].map(m => Number(m[1]));
  assert.ok(nums.length > 50, `only found ${nums.length} decisions — did §4's format change?`);
  for (let i = 1; i < nums.length; i++) {
    assert.equal(nums[i], nums[i - 1] + 1,
      `decision numbering jumps: ${nums[i - 1]} → ${nums[i]}`);
  }
  // CLAUDE.md used to say "§4 is the ledger; it's at 54" and went stale twice.
  // The count belongs in exactly one place: the ledger itself.
  assert.doesNotMatch(CLAUDE, /§4 is (?:the ledger; it's )?at \d+|at \d+ decisions/,
    "CLAUDE.md is restating the decision count — that number drifts, leave it in SCHEMA §4");
  assert.doesNotMatch(CLAUDE, /\d+ passing|\d+ todo/,
    "CLAUDE.md is restating the suite result — that number drifts, leave it in STATE.md");
});

test("every flag in the data names an F-number that is open in SCHEMA §5", () => {
  // Two ways a flag goes untracked. F10's table row was struck through while
  // `skillsFlags.flagged` stayed true, so the app kept rendering it. And seven
  // flags never had a number at all, so nothing asked their questions: four
  // weapon tags said "confirm with Deighton" in no list Deighton sees (audit
  // A7). A flag is `flagged: true` plus a flagNote that names every F it waits
  // on, and each of those must be open. Closing a flag is its three edits.
  const openRows = [...FLAGS.matchAll(/^\| (F\d+) \|/gm)].map(m => m[1]);
  assert.ok(openRows.length > 5, `parsed only ${openRows.length} open-flag rows — did §5's table change?`);
  const open = new Set(openRows);

  const problems = [];
  (function walk(o, path) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (o.flagged === true) {
      const where = o.id ? `${path} (${o.id})` : path;
      const named = [...String(o.flagNote || "").matchAll(/\bF(\d+)\b/g)].map(m => `F${m[1]}`);
      if (!named.length) problems.push(`${where} is flagged but its flagNote names no F-number`);
      for (const f of named) {
        if (!open.has(f)) problems.push(`${where} names ${f}, which is not open in SCHEMA §5`);
      }
    }
    for (const k of Object.keys(o)) walk(o[k], path ? `${path}.${k}` : k);
  })(D, "");
  assert.deepEqual(problems, []);
});

test("the app version agrees across app.js, package.json and STATE.md", () => {
  // The point of the app version is that Ken and Claude can confirm they are
  // looking at the same build. Three places state it, so all three must agree
  // or it is worse than having none — the footer would be quietly lying.
  const inApp = /const APP_VERSION = "([\d.]+)"/.exec(read("src/ui/app.js"));
  assert.ok(inApp, "APP_VERSION is missing from src/ui/app.js");

  const inPkg = JSON.parse(read("package.json")).version;
  assert.equal(inPkg, inApp[1], "package.json and APP_VERSION disagree");

  // Batch 3 found the lockfile a full version behind (0.4.0 while the app said
  // 0.5.0) because nothing here looked at it, and `npm install` rewrites it
  // from package.json — so the drift only surfaces as a stray diff in someone
  // else's commit. Both places it states the version are checked.
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(lock.version, inApp[1], "package-lock.json and APP_VERSION disagree");
  assert.equal(lock.packages[""].version, inApp[1],
    "package-lock.json's root package entry and APP_VERSION disagree");

  const inState = /\*\*Versions:\*\* app `([\d.]+)`/.exec(STATE);
  assert.ok(inState, "STATE.md's Versions line is missing or reworded");
  assert.equal(inState[1], inApp[1], "STATE.md and APP_VERSION disagree");

  // The footer is what Ken actually reads, so prove it renders the constant
  // rather than a literal that could drift on its own.
  assert.match(read("src/ui/app.js"), /app <b>\$\{esc\(APP_VERSION\)\}<\/b>/,
    "the footer is not rendering APP_VERSION");
});

test("the game-data and character-schema versions agree with the docs", () => {
  // These two used to share the name `meta.schemaVersion` and mean different
  // things (Decision 75). Pin both so the rename cannot silently regress.
  const m = /game data `([\d.]+)` · character schema `([\d.]+)`/.exec(STATE);
  assert.ok(m, "STATE.md's Versions line lost its data/schema numbers");
  assert.equal(D.meta.gamedataVersion, m[1], "STATE.md's game data version is stale");
  assert.equal(D.meta.schemaVersion, undefined,
    "the data file is back to calling its version `schemaVersion` — that name means the CHARACTER schema");

  const { Engine } = loadEngine();
  assert.equal(Engine.newCharacter().meta.schemaVersion, m[2],
    "STATE.md's character schema version is stale");

  // README.md is the first thing anyone outside the project reads, and it had
  // been claiming game data 0.2 since the CRB v4 pass took it to 0.3 — nothing
  // was checking it. All three numbers now come from the same source of truth.
  const readme = read("README.md");
  const r = /\*\*Status:\*\* app `([\d.]+)` · character schema `([\d.]+)` · game data `([\d.]+)`/.exec(readme);
  assert.ok(r, "README.md's Status line is missing or reworded — keep the format so this can check it");
  const app = /const APP_VERSION = "([\d.]+)"/.exec(read("src/ui/app.js"))[1];
  assert.equal(r[1], app, "README.md's app version is stale");
  assert.equal(r[2], m[2], "README.md's character schema version is stale");
  assert.equal(r[3], m[1], "README.md's game data version is stale");

  // CHANGELOG.md sat at "[Unreleased] — app 0.7.0" through eight releases
  // because nothing read it (W18). The current version needs a heading: the
  // unreleased one while it's in flight, the tag's once it ships.
  const log = read("CHANGELOG.md");
  const esc = app.replace(/\./g, "\\.");
  assert.match(log, new RegExp(`^## (\\[Unreleased\\] — app ${esc}|v${esc})\\b`, "m"),
    `CHANGELOG.md has no section for app ${app} — add its lines under "## [Unreleased] — app ${app}"`);
  // One unreleased heading: `npm run bump` renames it and release:prep dates it, and each touches only the first, so a
  // second (a merge that kept both, as K1's did) is left behind undated, its lines never released under their version.
  const unreleased = log.match(/^## \[Unreleased\]/gm) || [];
  assert.ok(unreleased.length <= 1, `CHANGELOG.md has ${unreleased.length} [Unreleased] headings — fold them into one, under the current app version`);
});

test("every document CLAUDE.md points at exists", () => {
  const refs = [...CLAUDE.matchAll(/`(docs\/[\w./-]+\.md|docs\/[\w-]+\/)`/g)].map(m => m[1]);
  assert.ok(refs.length > 4, `only found ${refs.length} doc references — did CLAUDE.md change shape?`);
  const missing = [...new Set(refs)].filter(r => !existsSync(join(ROOT, r)));
  assert.deepEqual(missing, []);
});

test("STATE.md is short enough that a cold session actually reads it", () => {
  // The whole reason HANDOFF.md was retired: it grew to 411 lines, 60% of it
  // append-only log, and the part you needed sat below the fold. STATE.md is
  // rewritten rather than appended, so it has no reason to grow. If this fails,
  // something belongs in log/ or SCHEMA.md instead.
  const lines = STATE.split("\n").length;
  assert.ok(lines < 200, `STATE.md is ${lines} lines — move history to docs/log/, reference to SCHEMA.md`);
  // Lines alone didn't hold it: by 2026-10-23 §1 was one 10,000-character line,
  // a clause appended per decision, and STATE was 5,358 words under 200 lines
  // (log/archive.md §4). Words and line length are what a cold session pays for.
  const words = STATE.split(/\s+/).filter(Boolean).length;
  assert.ok(words < 2500, `STATE.md is ${words} words — say what's true now; a decision's detail is in INDEX §3, history in log/`);
  const long = STATE.split("\n").map((l, i) => [i + 1, l.length]).filter(([, n]) => n > 1000);
  assert.deepEqual(long, [], "a STATE.md line over 1,000 characters is a paragraph growing by appending — rewrite it");
});

test("INDEX.md lists every decision and every open flag, exactly once", () => {
  // An index nobody maintains is worse than no index — it sends the next
  // session to the wrong place with confidence. So it is generated from the
  // ledger and checked against it: add a decision without indexing it, or close
  // a flag without removing its row, and the build fails.
  const ledger = [...LEDGER.matchAll(/^(\d{1,3})\. /gm)].map(m => Number(m[1]));
  assert.ok(ledger.length > 50, `parsed only ${ledger.length} decisions — did §4's format change?`);

  const topics = INDEX.slice(INDEX.indexOf("## 3. Decisions by topic"));
  const listed = [...topics.matchAll(/^- \*\*(\d{1,3})\*\*/gm)].map(m => Number(m[1]));

  const dupes = listed.filter((n, i) => listed.indexOf(n) !== i);
  assert.deepEqual([...new Set(dupes)], [], "INDEX.md lists a decision under more than one topic");

  const set = new Set(listed);
  const unindexed = ledger.filter(n => !set.has(n));
  assert.deepEqual(unindexed, [],
    "decisions exist in SCHEMA §4 with no row in INDEX.md §3 — add them to the topic list");

  const phantom = listed.filter(n => !ledger.includes(n));
  assert.deepEqual(phantom, [], "INDEX.md lists a decision number that SCHEMA §4 does not have");

  // Every flag still open in §5 needs a row in the id registry, and nothing else.
  const open = [...new Set([...FLAGS.matchAll(/^\| (F\d+) \|/gm)].map(m => m[1]))];
  const registry = INDEX.slice(INDEX.indexOf("### Open flags"), INDEX.indexOf("## 3."));
  const indexed = [...new Set([...registry.matchAll(/^\| `(F\d+)` \|/gm)].map(m => m[1]))];
  assert.deepEqual(open.filter(f => !indexed.includes(f)), [],
    "an open flag in SCHEMA §5 has no row in INDEX.md §2");
  assert.deepEqual(indexed.filter(f => !open.includes(f)), [],
    "INDEX.md lists a flag that SCHEMA §5 no longer carries — closing a flag is now three edits");
});


test("a superseded decision says so in SCHEMA and in INDEX, the same way", () => {
  // Decision 18's INDEX line said "+1 per point above 10" for weeks after
  // Decision 98 replaced it: the ledger noted it inline, the index line looked
  // current. A decision that a later one replaces carries a marker in the
  // ledger -- `→ **Superseded [in part] by Decision N**` -- and the same claim
  // in INDEX -- `→ **superseded [in part] by N**` -- struck through when whole.
  // Decision 102.
  const nums = t => (t.match(/\d+/g) || []).map(Number).sort((a, b) => a - b);
  const sec = LEDGER;
  const ledger = new Map();
  for (const part of sec.split(/\n(?=\d{1,3}\. )/)) {
    const n = part.match(/^(\d{1,3})\. /);
    const m = n && part.match(/→ \*\*Superseded (in part )?by Decisions? ([\d, and]+?)\*\*/);
    if (m) ledger.set(Number(n[1]), { part: !!m[1], by: nums(m[2]) });
  }
  assert.ok(ledger.size >= 7, `found only ${ledger.size} superseded decisions — did the marker's format change?`);

  const topics = INDEX.slice(INDEX.indexOf("## 3. Decisions by topic"));
  const index = new Map(), lines = new Map();
  for (const line of topics.split("\n")) {
    const n = line.match(/^- \*\*(\d{1,3})\*\*/);
    const m = n && line.match(/→ \*\*superseded (in part )?by ([\d, and]+?)\*\*/);
    if (m) { index.set(Number(n[1]), { part: !!m[1], by: nums(m[2]) }); lines.set(Number(n[1]), line); }
  }

  const all = new Set([...sec.matchAll(/^(\d{1,3})\. /gm)].map(m => Number(m[1])));
  for (const [n, s] of ledger) {
    for (const b of s.by) assert.ok(all.has(b) && b > n, `Decision ${n} is superseded by ${b}, which is not a later decision`);
    assert.deepEqual(index.get(n), s, `Decision ${n}'s supersession in SCHEMA §4 and its INDEX line disagree`);
    if (!s.part) assert.match(lines.get(n), /~~.+~~/, `Decision ${n} is wholly superseded — strike its INDEX line through`);
  }
  assert.deepEqual([...index.keys()].filter(n => !ledger.has(n)), [],
    "INDEX marks a decision superseded that SCHEMA §4 does not");

  // The load-bearing table points at decisions by number; a wholly superseded
  // one does not belong there.
  const load = INDEX.slice(INDEX.indexOf("**Load-bearing.**"), INDEX.indexOf("### Rules the app enforces"));
  const cited = [...load.matchAll(/^\| (\d{1,3}) \|/gm)].map(m => Number(m[1]));
  assert.ok(cited.length > 5, "the load-bearing table is missing or changed shape");
  for (const n of cited) {
    assert.ok(all.has(n), `the load-bearing table cites Decision ${n}, which SCHEMA §4 does not have`);
    assert.ok(!(ledger.has(n) && !ledger.get(n).part), `the load-bearing table cites Decision ${n}, which is wholly superseded`);
  }
});

// A supersession mark (`→ **Superseded …`) is bookkeeping about another decision, so it
// doesn't count toward the 350 words (Ken).
const decisionWords = text => text.split("\n").filter(l => !/^\s*→ \*\*Superseded/.test(l)).join("\n").split(/\s+/).filter(Boolean).length;

test("a supersession mark doesn't count toward a decision's 350 words, and an entry over 350 without one still does", () => {
  const body = Array(340).fill("word").join(" ");
  const mark = "    → **Superseded in part by Decision 999** — " + Array(30).fill("more").join(" ");
  assert.ok(decisionWords(body) <= 350);
  assert.equal(decisionWords(body + "\n" + mark), decisionWords(body), "the mark was counted");
  assert.ok(decisionWords(Array(360).fill("word").join(" ") + "\n" + mark) > 350, "an entry over the cap passed");
  assert.ok(decisionWords(body + " " + mark.trim()) > 350, "a mark inside a line of the entry is its text, not a mark");
});

test("a decision from 124 on is a short record, and a load-bearing one says what it rejected", () => {
  // Decisions 99 and 100 ran past a hundred lines each: build detail, test
  // names and review notes buried the choice, and a settled question got
  // reopened because nobody could see what had already been turned down (audit
  // A5; plan §6; Decision 130). From 124 on an entry is the decision in bold,
  // an italic *date · who · Touches: …* line, and six fields in order, about
  // 25 wrapped lines at most. Older entries are history and exempt, except the
  // load-bearing ones INDEX §3 names, which were backfilled with what they
  // rejected and when to reopen them, because those are the ones worth
  // reopening by mistake.
  const FIELDS = ["Decided", "Why", "Rejected", "Replaces", "Revisit if", "Built"];
  const entries = new Map();
  for (const part of LEDGER.split(/\n(?=\d{1,3}\. )/)) {
    const n = /^(\d{1,3})\. /.exec(part);
    if (n) entries.set(Number(n[1]), part.trimEnd());
  }
  const bad = [];
  let checked = 0;
  for (const [n, text] of entries) {
    if (n < 124) continue;
    checked++;
    const [first, second = ""] = text.split("\n");
    if (!/^\d{1,3}\. \*\*[^*].*\*\*$/.test(first)) bad.push(`${n}: line 1 should be the decision alone, in bold`);
    if (!/^\s+\*\d{4}-\d{2}-\d{2} · .+ · Touches: .+\*$/.test(second)) bad.push(`${n}: line 2 should be *YYYY-MM-DD · who · Touches: …*`);
    const got = [...text.matchAll(/^\s+- \*\*([A-Za-z ]+):\*\*/gm)].map(m => m[1]);
    if (got.join("|") !== FIELDS.join("|")) bad.push(`${n}: has ${got.join(", ") || "no fields"}; needs ${FIELDS.join(", ")}, in that order`);
    const words = decisionWords(text);
    if (words > 350) bad.push(`${n}: ${words} words; a decision is a short record, and build detail goes to log/ or the PR`);
  }
  assert.ok(checked >= 6, `checked only ${checked} decisions from 124 on — did §4's format change?`);

  const load = INDEX.slice(INDEX.indexOf("**Load-bearing.**"), INDEX.indexOf("### Rules the app enforces"));
  for (const [, num] of load.matchAll(/^\| (\d{1,3}) \|/gm)) {
    const text = entries.get(Number(num)) || "";
    for (const f of ["Rejected", "Revisit if"]) {
      if (!new RegExp(`^\\s+- \\*\\*${f}:\\*\\* \\S`, "m").test(text)) bad.push(`${num} is load-bearing but has no ${f} line`);
    }
  }
  assert.deepEqual(bad, []);
});

test("the in-app release notes are generated from the current CHANGELOG.md (Decision 123)", async () => {
  // The app can't read CHANGELOG.md from file://, so What's new reads a
  // generated copy. An edit to the markdown without `npm run changelog`
  // would leave players reading last release's notes.
  const { changelogScript } = await import("../tools/changelog.mjs");
  const want = changelogScript(read("CHANGELOG.md"));
  const have = read("src/data/shadows-changelog.js").replace(/\r\n?/g, "\n");
  assert.equal(have, want, "src/data/shadows-changelog.js is stale — run `npm run changelog` and commit it");

  // And the current version is in them, released or not.
  const app = /const APP_VERSION = "([\d.]+)"/.exec(read("src/ui/app.js"))[1];
  assert.match(want, new RegExp(`"version": "${app.replace(/\./g, "\.")}"`),
    `What's new has no section for app ${app}`);
});

test("a release's ### headings group its lines, and nothing else under one is allowed", async () => {
  // So the sheet's lines and GM mode's don't intermingle in one list.
  const { parseChangelog, CUTOFF } = await import("../tools/changelog.mjs");
  const md = (body) => `# Changelog\n\n## [Unreleased] — app 9.9.9\n\n${body}\n\n## v9.9.8 — 2026-01-01\n\n- old\n\n${CUTOFF}\n`;
  const [rel, old] = parseChangelog(md("- loose\n\n### Character sheet\n\n- a\n- b\n\n### GM mode\n\n- c"));
  assert.deepEqual(rel.items, ["loose"]);
  assert.deepEqual(rel.groups, [{ title: "Character sheet", items: ["a", "b"] }, { title: "GM mode", items: ["c"] }]);
  assert.ok(!("groups" in old), "a release with no group heading gained a groups key");
  assert.throws(() => parseChangelog(md("### GM mode\n\nA paragraph.")), /group holds bullets only/);
  assert.throws(() => parseChangelog(md("### GM mode\n\n### Character sheet\n\n- a")), /has no bullets/);
  assert.throws(() => parseChangelog(md("#### Deeper\n\n- a")), /no in-app rendering/);
});

const notes = (body, cutoff) => `# Changelog\n\n## [Unreleased] — app 9.9.9\n\n${body}\n\n## v9.9.8 — 2026-01-01\n\n- old\n\n${cutoff}\n`;

test("WN1: a release's #### types give each line a type, and items stay plain strings", async () => {
  const { parseChangelog, CUTOFF } = await import("../tools/changelog.mjs");
  const [rel, old] = parseChangelog(notes("### GM Mode\n\n#### New\n\n- a\n\n#### Fixed\n\n- b\n- c\n  and more", CUTOFF));
  assert.deepEqual(rel.groups, [{ title: "GM Mode", items: ["a", "b", "c and more"], types: ["new", "fixed", "fixed"] }]);
  assert.ok(!("groups" in old), "an untyped release gained a groups key");
  // A heading closes the line above it, under the type that line was read in, with no blank line between.
  const [tight] = parseChangelog(notes("### The Sheet\n#### Improved\n- a\n#### Look and feel\n- b\n### GM Mode\n#### New\n- c", CUTOFF));
  assert.deepEqual(tight.groups.map(g => g.types), [["improved", "look"], ["new"]]);
});

test("WN1: the parser refuses a release sorted halfway", async () => {
  const { parseChangelog, CUTOFF } = await import("../tools/changelog.mjs");
  const bad = [
    ["a type outside an area", "#### New\n\n- a", /9\.9\.9.*#### New.*no in-app rendering/],
    ["a type that isn't one", "### GM Mode\n\n#### Changed\n\n- a", /#### Changed.*9\.9\.9/],
    ["types out of order", "### GM Mode\n\n#### Fixed\n\n- a\n\n#### New\n\n- b", /#### New.*9\.9\.9/],
    ["the same type twice", "### GM Mode\n\n#### New\n\n- a\n\n#### New\n\n- b", /#### New.*9\.9\.9/],
    ["an empty first type", "### GM Mode\n\n#### New\n\n#### Fixed\n\n- a", /#### New.*9\.9\.9.*no bullets/],
    ["an empty middle type", "### GM Mode\n\n#### New\n\n- a\n\n#### Improved\n\n#### Fixed\n\n- b", /#### Improved.*9\.9\.9.*no bullets/],
    ["an empty last type", "### GM Mode\n\n#### New\n\n- a\n\n#### Fixed", /#### Fixed.*9\.9\.9.*no bullets/],
    ["an empty last type before another area", "### The Sheet\n\n#### Fixed\n\n### GM Mode\n\n#### New\n\n- a", /#### Fixed.*9\.9\.9.*no bullets/],
    ["a line outside an area", "- loose\n\n### GM Mode\n\n#### New\n\n- a", /9\.9\.9.*outside an area/],
    ["a line above an area's first type", "### GM Mode\n\n- loose\n\n#### New\n\n- a", /GM Mode.*9\.9\.9.*outside a type/],
    ["an area with no types", "### The Sheet\n\n- loose\n\n### GM Mode\n\n#### New\n\n- a", /The Sheet.*9\.9\.9.*outside a type/],
    ["an area that isn't one", "### GM mode\n\n#### New\n\n- a", /GM mode.*9\.9\.9.*isn't one of/],
    ["areas out of order", "### GM Mode\n\n#### New\n\n- a\n\n### The Sheet\n\n#### New\n\n- b", /The Sheet.*9\.9\.9/],
    ["an area twice", "### GM Mode\n\n#### New\n\n- a\n\n### GM Mode\n\n#### Fixed\n\n- b", /GM Mode.*9\.9\.9/],
    ["a paragraph under a type", "### GM Mode\n\n#### New\n\nA paragraph.", /group holds bullets only/],
    ["a heading deeper than a type", "### GM Mode\n\n##### New\n\n- a", /no in-app rendering/],
  ];
  for (const [what, body, want] of bad) assert.throws(() => parseChangelog(notes(body, CUTOFF)), want, what);
  // The file's last release has no heading after it: only the end of the file can catch its empty last type.
  assert.throws(() => parseChangelog(`## [Unreleased] — app 9.9.9\n\n### GM Mode\n\n#### New\n\n- a\n\n#### Fixed\n\n${CUTOFF}\n`),
    /#### Fixed.*9\.9\.9.*no bullets/, "an empty last type at the end of the file");
  assert.deepEqual(parseChangelog(notes("", CUTOFF))[0], { version: "9.9.9", date: null, intro: [], items: [] }, "an empty [Unreleased]");
});

test("WN1: every release after 0.99.0 is sorted by area and type", async () => {
  const { parseChangelog } = await import("../tools/changelog.mjs");
  const after = v => { const [a, b, c] = v.split(".").map(Number); return a > 0 || b > 99 || (b === 99 && c > 0); };
  const newer = parseChangelog(read("CHANGELOG.md")).filter(r => after(r.version));
  assert.ok(newer.length, "no release after 0.99.0: nothing was checked");
  for (const r of newer) {
    assert.deepEqual(r.items, [], `${r.version} has lines outside an area`);
    for (const g of r.groups || []) assert.ok(g.types, `${r.version}'s ${g.title} has no types`);
  }
});

test("the pack schema version in STATE.md and CLAUDE.md is the one migratePack() stamps (Decision 180)", () => {
  const m = /table schema `[\d.]+` · pack schema `([\d.]+)`/.exec(STATE);
  assert.ok(m, "STATE.md's Versions line lost its pack schema number");
  const { Engine } = loadEngine();
  assert.equal(Engine.migratePack({}).meta.packSchemaVersion, m[1], "STATE.md's pack schema version is stale");
  assert.match(read("CLAUDE.md"), /\| \*\*Pack schema\*\* \| `meta\.packSchemaVersion`/, "CLAUDE.md's versions table lost its Pack schema row");
});

test("the table schema version in STATE.md is the one newTable() stamps (Decision 170)", () => {
  const m = /character schema `[\d.]+` · table schema `([\d.]+)`/.exec(STATE);
  assert.ok(m, "STATE.md's Versions line lost its table schema number");
  const { Engine } = loadEngine();
  assert.equal(Engine.newTable().meta.tableSchemaVersion, m[1], "STATE.md's table schema version is stale");
});

test("every open wish says which plan covers it, and the plans agree (WISHLIST.md)", () => {
  // The plans named the wishes they took up, but the wishlist never said so:
  // 30 of 53 open items were named in a live plan and two said it on their own
  // entry (2026-10-24). So each item carries a Plan line under its heading, and
  // this checks it from both ends. The rule is WISHLIST.md's header.
  const WISH = read("docs/WISHLIST.md");
  const GRANTED = read("docs/log/wishes-granted.md");
  const ids = s => new Set([...s.matchAll(/^\*\*(W\d+) — /gm)].map(m => m[1]));
  const open = ids(WISH), granted = ids(GRANTED);
  // A range like "W49–W52" names every id in it.
  const named = text => {
    const out = new Set([...text.matchAll(/\bW(\d+)\b/g)].map(m => "W" + m[1]));
    for (const [, a, b] of text.matchAll(/\bW(\d+)[–-]W(\d+)\b/g)) for (let n = +a; n <= +b; n++) out.add("W" + n);
    return out;
  };
  const bad = [];

  const plan = new Map(), goes = new Map();
  for (const [, w, line] of WISH.matchAll(/^\*\*(W\d+) — .*\\\n\*\*Plan:\*\* (.+)$/gm)) {
    const [p, g = ""] = line.split(" · **Goes with:** ");
    plan.set(w, p);
    goes.set(w, new Set(g ? g.split(", ") : []));
  }
  for (const w of open) {
    if (granted.has(w)) bad.push(`${w} is open in WISHLIST.md and built in wishes-granted.md`);
    if (!plan.has(w)) { bad.push(`${w} has no **Plan:** line under its heading (a link, "set aside by …", or "none yet")`); continue; }
    const p = plan.get(w);
    const links = [...p.matchAll(/\]\((plans\/[^)]+\.md)\)/g)].map(m => m[1]);
    if (!links.length && p !== "none yet") bad.push(`${w}'s Plan line links no plan and isn't "none yet": ${p}`);
    for (const l of links) {
      if (l.startsWith("plans/archive/")) { bad.push(`${w}'s plan ${l} is archived: the item is built (wishes-granted) or its Plan line moves on`); continue; }
      if (!existsSync(join(ROOT, "docs", l))) { bad.push(`${w}'s plan ${l} doesn't exist`); continue; }
      if (!named(read(join("docs", l))).has(w)) bad.push(`${w} points at ${l}, which never names it`);
    }
    for (const o of goes.get(w)) {
      if (!open.has(o)) bad.push(`${w} goes with ${o}, which isn't open`);
      else if (!goes.get(o)?.has(w)) bad.push(`${w} goes with ${o}, but ${o} doesn't say it goes with ${w}`);
    }
  }

  // The other end: a plan's order that isn't built yet, with an open wish in
  // its row, is covering that wish, so the wish's Plan line must say so.
  const walk = dir => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? (e.name === "archive" ? [] : walk(`${dir}/${e.name}`)) : e.name.endsWith(".md") ? [`${dir}/${e.name}`] : []);
  let rows = 0;
  for (const file of walk("docs/plans")) {
    const rel = file.slice("docs/".length), home = rel.replace(/\.md$/, "/");
    // A plan's session letter: S is GM mode's, L loadout-and-gear's, J pools-and-numbers' (P was the closed sheet-wishlist's).
    for (const [row, order] of read(file).matchAll(/^\| \**([PSLJ]\d+[a-z]?)\** \|.*\|$/gm)) {
      const cells = row.split(" | ");
      rows++;   // built or not: this counts what the pattern can still read
      if (/Merged|Built/.test(cells[cells.length - 1])) continue;
      for (const w of named(cells.slice(1, -1).join(" | "))) {
        if (!open.has(w)) continue;
        const links = [...(plan.get(w) || "").matchAll(/\]\((plans\/[^)]+\.md)\)/g)].map(m => m[1]);
        if (!links.some(l => l === rel || l.startsWith(home)))
          bad.push(`${rel}'s ${order} names ${w}, and isn't built, but ${w}'s Plan line doesn't point at ${rel}`);
      }
    }
  }
  assert.ok(rows >= 3, `found only ${rows} order rows in docs/plans — did the plans' tables change shape?`);

  const max = Math.max(...[...open, ...granted].map(w => +w.slice(1)));
  const next = /\*\*Next free number: W(\d+)\.\*\*/.exec(WISH);
  assert.ok(next, "WISHLIST.md §2 lost its Next free number line");
  if (+next[1] !== max + 1) bad.push(`WISHLIST.md says the next free number is W${next[1]}; it is W${max + 1}`);
  assert.deepEqual(bad, []);
});

// ── Which tests run where (Decision 321) ─────────────────────────────────
// tools/test-run.mjs decides what CI's four jobs, the area runs and the docs-only run hold. A file missing from all of them
// is a file CI never runs, and nothing else would say so.

const allTests = () => readdirSync(join(ROOT, "tests")).filter(f => f.endsWith(".test.mjs")).sort();

test("test runs: the four shards hold every test file exactly once", () => {
  const files = allTests();
  const jobs = TR.shards(TR.SHARDS, files, TR.loadTimings());
  assert.equal(jobs.length, 4);
  const dealt = jobs.flatMap(j => j.files);
  const seen = new Map();
  for (const f of dealt) seen.set(f, (seen.get(f) || 0) + 1);
  assert.deepEqual(files.filter(f => seen.get(f) !== 1), [], "a test file is in no shard, or in more than one");
  assert.deepEqual(dealt.filter(f => !files.includes(f)), [], "a shard names a file that isn't in tests/");
  assert.equal(dealt.length, files.length);
});

test("test runs: timings.json names no missing file", () => {
  const files = new Set(allTests());
  assert.deepEqual(Object.keys(TR.loadTimings()).filter(f => !files.has(f)), []);
});

test("test runs: a file with no time is named, and doesn't fail the run", () => {
  assert.equal(TR.untimedNote(["a.test.mjs"], { "a.test.mjs": 1 }), "");
  const note = TR.untimedNote(["a.test.mjs", "b.test.mjs", "c.test.mjs"], { "b.test.mjs": 0 });
  assert.match(note, /a\.test\.mjs, c\.test\.mjs/);
  assert.doesNotMatch(note, /b\.test\.mjs/, "a time of 0 is a time");
});

test("test runs: an old Node is told so, and the range is the one jsdom asks for", () => {
  const needs = JSON.parse(read("package.json")).engines.node;
  assert.equal(needs, JSON.parse(read("package-lock.json")).packages["node_modules/jsdom"].engines.node, "package.json's engines.node is jsdom's: copy it when jsdom moves");
  const range = "^22.22.2 || ^24.15.0 || >=26.0.0";
  for (const v of ["22.22.2", "22.24.0", "24.15.0", "26.0.0", "27.1.3"]) assert.equal(TR.nodeTooOld(v, range), "", v);
  for (const v of ["22.12.0", "22.22.1", "20.19.0", "23.11.0", "24.14.9", "25.9.9"]) assert.ok(TR.nodeTooOld(v, range).includes(`this is ${v}.`), v);
});

test("test runs: every test file is in an area or the whole-suite list", () => {
  const files = allTests();
  const homeless = files.filter(f => !TR.FAST.includes(f) && !TR.WHOLE_ONLY.includes(f.replace(/\.test\.mjs$/, "")) && !TR.areasOf(f, files).length);
  assert.deepEqual(homeless, [], "add each to AREAS (or WHOLE_ONLY) in tools/test-run.mjs");
  assert.deepEqual(TR.WHOLE_ONLY.filter(n => !files.includes(`${n}.test.mjs`)), [], "WHOLE_ONLY names a file that isn't there");
});

test("test runs: every area run checks quick start against an ordinary start", () => {
  // Quick start hides a script in the wrong place from every other screen file (#527's review), and a builder's push rests on these.
  for (const a of Object.keys(TR.AREAS)) assert.ok(TR.areaFiles(a).includes("harness.test.mjs"), `${a} leaves out harness.test.mjs`);
});

test("test runs: at most four files at once, unless SHADOWS_TEST_JOBS says otherwise", () => {
  assert.equal(TR.JOBS, 4);
  assert.equal(TR.jobs({}), 4);
  assert.equal(TR.jobs({ SHADOWS_TEST_JOBS: "" }), 4);
  assert.equal(TR.jobs({ SHADOWS_TEST_JOBS: "2" }), 2);
  assert.equal(TR.jobs({ SHADOWS_TEST_JOBS: " 11 " }), 11);
  const err = console.error;
  console.error = () => {};
  try {
    for (const bad of ["0", "-1", "2.5", "lots"]) assert.equal(TR.jobs({ SHADOWS_TEST_JOBS: bad }), 4, `"${bad}" falls back to 4`);
  } finally { console.error = err; }
  // npm test and test:fast go through the runner, or they'd take Node's default of one file per CPU thread less one.
  const scripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;
  assert.equal(scripts.test, "node tools/test-run.mjs all");
  assert.equal(scripts["test:fast"], "node tools/test-run.mjs fast");
});

test("browser-check: with no browser it fails and says what to do, never skips", async () => {
  const tried = [], none = { launch: async o => { tried.push(o); throw new Error("not found\nmore"); } };
  await assert.rejects(launch(none, {}), /no Chromium to drive\. Set PHONE_CHECK_BROWSER/);
  assert.deepEqual(tried, [{}, { channel: "chrome" }, { channel: "msedge" }], "GitHub's runners have Chrome, and the cloud image Playwright's own");
  tried.length = 0;
  await assert.rejects(launch(none, { PHONE_CHECK_BROWSER: "/x" }), /no Chromium/);
  assert.deepEqual(tried, [{ executablePath: "/x" }], "a browser named and not found isn't swapped for another");
});

// The workflows as text (there's no YAML reader here): a job's block, a job's own condition, and its steps.
const workflow = name => read(`.github/workflows/${name}.yml`).replaceAll("\r\n", "\n").replace(/^ *#.*\n/gm, "");
const jobNames = yml => [...yml.slice(yml.indexOf("\njobs:\n")).matchAll(/\n  ([\w-]+):(?=\n)/g)].map(m => m[1]);
const job = (yml, name) => (new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [\\w-]+:\\n|$)`).exec(yml) || [])[1] || "";
const when = (yml, name) => (/\n    if: (.*)/.exec("\n" + job(yml, name)) || [])[1];
const steps = block => block.slice(block.indexOf("\n    steps:\n") + 11).split(/\n(?=      - )/).map(t => t.trim()).filter(Boolean);
const QUIET = /continue-on-error|\|\||set \+e/;

test("browser-check: CI runs it whenever it runs the suite, and nothing lets it fail quietly", () => {
  const yml = workflow("verify"), browser = job(yml, "browser");
  assert.match(browser, /\n        run: npm run browser-check\s*$/);
  assert.ok(when(yml, "verify"));
  assert.equal(when(yml, "browser"), when(yml, "verify"));
  assert.doesNotMatch(browser, QUIET);
  assert.equal(browser.match(/\bif:/g).length, 1, "a step with its own condition could be skipped, and the job would still be green");
  assert.equal(JSON.parse(read("package.json")).scripts["browser-check"], "node tools/test-run.mjs node && node tools/browser-check.mjs");
});

test("browser-check: a release opens the files it ships, after they're made and before anything is published", () => {
  const yml = workflow("release"), list = steps(job(yml, "release")), at = re => list.findIndex(t => re.test(t));
  const check = at(/browser-check/);
  assert.equal(list[check], "- name: Open what ships in Chrome, and see each screen\n        run: npm run browser-check -- dist/shadows-character-sheet.html site/index.html", "no condition and nothing that forgives a failure, so a dry run has it too");
  assert.match(list[check - 1], /cp dist\/shadows-character-sheet\.html site\/index\.html/, "it opens the finished files");
  assert.match(list[check + 1], /^- uses: actions\/upload-pages-artifact@\S+\n        with:\n          path: site$/, "nothing comes between the check and the upload");
  assert.equal(at(/action-gh-release/), check + 2);
  assert.equal(list.length, check + 3, "the tag and the release are last");
  assert.match(list[check + 2], /\n        if: \$\{\{ !inputs\.dry_run \}\}\n/, "a condition with no always() or failure() in it doesn't run after a failure");
  assert.match(list[check + 2], /\n            dist\/shadows-character-sheet\.html\n/);
  assert.match(job(yml, "deploy"), /^    needs: release\n    if: \$\{\{ !inputs\.dry_run \}\}\n/);
  assert.deepEqual(jobNames(yml), ["release", "deploy"]);
  assert.doesNotMatch(job(yml, "release").split("\n    steps:\n")[0], QUIET);
});

const RESULTS = ["success", "failure", "cancelled", "skipped"];
const needs = (docs_only, changes, docs, verify, browser) => ({ changes: { result: changes, outputs: { docs_only } }, docs: { result: docs, outputs: {} }, verify: { result: verify, outputs: {} }, browser: { result: browser, outputs: {} } });

test("ci-passed: of every way the jobs can come out, two pass", () => {
  const passed = [];
  for (const d of ["true", "false", ""]) for (const c of RESULTS) for (const a of RESULTS) for (const v of RESULTS) for (const b of RESULTS)
    if (!TR.ciPassed(needs(d, c, a, v, b)).why) passed.push([d, c, a, v, b].join(" "));
  assert.deepEqual(passed, ["true success success skipped skipped", "false success skipped success success", " success skipped success success"], "a docs-only change, a code change, and one whose diff couldn't be read, which runs everything");
});

test("ci-passed: it says which job, and a job it doesn't know or no answer at all isn't a pass", () => {
  assert.equal(TR.ciPassed(needs("false", "success", "skipped", "failure", "success")).why, "verify was failure, not success");
  assert.equal(TR.ciPassed(needs("false", "success", "skipped", "success", "cancelled")).why, "browser was cancelled, not success");
  assert.match(TR.ciPassed(needs("", "failure", "skipped", "skipped", "skipped")).why, /^changes was failure, not success; verify was skipped/);
  assert.match(TR.ciPassed({ ...needs("false", "success", "skipped", "success", "success"), extra: { result: "success" } }).why, /^extra was success, not a job this knows$/);
  const { browser, ...three } = needs("false", "success", "skipped", "success", "success");
  assert.equal(TR.ciPassed(three).why, "browser was missing, not success");
  for (const none of [null, undefined, {}, "", []]) assert.ok(TR.ciPassed(none).why, JSON.stringify(none));
  const run = NEEDS => spawnSync(process.execPath, [join(ROOT, "tools", "test-run.mjs"), "ci-passed"], { env: { ...process.env, NEEDS }, encoding: "utf8" });
  assert.equal(run(JSON.stringify(needs("false", "success", "skipped", "success", "success"))).status, 0);
  const bad = run(JSON.stringify(needs("false", "success", "skipped", "failure", "success")));
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /^::error::CI didn't pass \(code change\): verify was failure/);
  for (const junk of ["", "{", "null"]) assert.equal(run(junk).status, 1, junk);
});

test("ci-passed: it always arrives under its own name, and waits for every other job", () => {
  const yml = workflow("verify"), others = jobNames(yml).filter(j => j !== "ci-passed");
  assert.deepEqual(yml.split("\n").filter(l => /^\S/.test(l)), ["name: verify", "on:", "jobs:"], "a setting for the whole file could change every job");
  // Both are held word for word. Without the event the check never arrives, and every pull request waits for it.
  assert.equal(yml.slice(yml.indexOf("\non:\n"), yml.indexOf("\njobs:\n")).trim(), "on:\n  push:\n    branches: [main]\n  pull_request:\n  workflow_dispatch:");
  // No name and no matrix: either would change what GitHub sees. always(): it counts a skipped required check as passed.
  assert.equal(job(yml, "ci-passed").trimEnd(), `    needs: [${others.join(", ")}]
    if: \${{ always() }}
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: '22'
      - name: Did every job this change needs pass
        env:
          NEEDS: \${{ toJSON(needs) }}
        run: node tools/test-run.mjs ci-passed`);
});

test("ci-passed: the jobs it believes can't fail quietly or leave part of their work out", () => {
  const yml = workflow("verify"), docsOnly = "needs.changes.outputs.docs_only";
  const lines = (name, re) => job(yml, name).split("\n").filter(l => re.test(l)).map(l => l.trim().replace(/^- /, ""));
  const held = {
    changes: { ifs: [], last: 'run: node tools/test-run.mjs ci-changes | tee -a "$GITHUB_OUTPUT"' },
    docs: { ifs: [`if: ${docsOnly} == 'true'`], last: "run: npm run verify:docs" },
    verify: { ifs: [`if: ${docsOnly} != 'true'`, "if: matrix.shard == 1"], last: 'echo "$files" | xargs node --test' },
    browser: { ifs: [`if: ${docsOnly} != 'true'`], last: "run: npm run browser-check" },
  };
  assert.deepEqual([...Object.keys(held), "ci-passed"], jobNames(yml), "a new job needs its own line here");
  for (const [name, { ifs, last }] of Object.entries(held)) {
    assert.deepEqual(lines(name, /\bif['"]?:/), ifs, `${name}: a step with a condition of its own can be skipped, and the job is still green`);
    assert.doesNotMatch(job(yml, name).replace(/\$\{\{.*?\}\}/g, ""), QUIET, `${name}: nothing forgives a failure`);
    assert.doesNotMatch(job(yml, name), /\bshell['"]?:|\bdefaults['"]?:/, `${name}: the usual shell stops at the first failure`);
    assert.equal(job(yml, name).trimEnd().split("\n").at(-1).trim(), last, `${name}: its own work comes last`);
    assert.equal(lines(name, /timeout-minutes:/).length, 1, `${name}: a hung job would hold the check for six hours`);
  }
  assert.match(job(yml, "changes"), /\n    outputs:\n      docs_only: \$\{\{ steps\.diff\.outputs\.docs_only \}\}\n      paths: .*\n    steps:\n/, "a fixed answer would skip the suite every time");
  assert.match(job(yml, "changes"), /\n        id: diff\n/);
  assert.match(job(yml, "verify"), /\n    strategy:\n      fail-fast: false\n      matrix:\n        shard: \[1, 2, 3, 4\]\n    steps:\n/);
  assert.equal(job(yml, "verify").split("\n        run: |\n")[1].trimEnd(), `          files=$(node tools/test-run.mjs shard "$SHARD/4")
          if [ -z "$files" ]; then echo "shard $SHARD/4 is empty" >&2; exit 1; fi
          echo "Full suite: shard $SHARD/4, $(echo "$files" | wc -l) files" | tee -a "$GITHUB_STEP_SUMMARY"
          echo "$files" | xargs node --test`);
  const run = JSON.parse(read("package.json")).scripts;
  assert.equal(run["verify:docs"], "npm run check && node --test tests/docs.test.mjs tests/build.test.mjs");
  assert.equal(run.check, "node tools/test-run.mjs node && node tools/build.mjs --check");
});

// phone-check needs a browser, so nothing here runs it. What it could get wrong without one is held: a pass left out, a crash
// read as a pass, or rows in another order.
test("phone-check: eight passes at once, unless PHONE_CHECK_JOBS says otherwise", () => {
  assert.equal(phoneJobs({}), 8);
  assert.equal(phoneJobs({ SHADOWS_TEST_JOBS: "2" }), 8, "the test runner's setting isn't phone-check's");
  assert.equal(phoneJobs({ PHONE_CHECK_JOBS: "1" }), 1);
});

test("phone-check: a name or an option it doesn't know is an error, never a run of nothing", () => {
  const names = ["hitForm", "frames"];
  assert.deepEqual(phoneArgs([], names), { list: false, record: false, only: null, file: null });
  assert.deepEqual(phoneArgs(["--only=frames,hitForm,frames", "some.html"], names), { list: false, record: false, only: ["frames", "hitForm"], file: "some.html" });
  for (const bad of [["--only=hitform"], ["--only=hitForm,nope"], ["--only="], ["--only", "hitForm"], ["--readout"], ["a.html", "b.html"]])
    assert.ok(phoneArgs(bad, names).error, `${bad.join(" ")} is refused`);
});

test("phone-check: rows come back in the passes' order, a crash is a failed row, and no more run at once than asked", async () => {
  let now = 0, peak = 0;   // "a", the first part, finishes after the other two
  const order = [], after = ms => new Promise(r => setTimeout(r, ms));
  const pass = (name, ms, more = {}) => ({ name, secs: ms, run: async (o, part) => {
    peak = Math.max(peak, ++now); order.push(name + (part ?? ""));
    await after(part === "a" ? 120 : ms); now--; o.rows.push({ screen: name + (part ?? ""), ok: true }); o.numbers.push(name + (part ?? ""));
    if (more.throws && part === more.throws) throw new Error("no such button");
  }, ...more });
  const finished = [];
  const passes = [pass("quick", 1), pass("split", 20, { parts: ["a", "b", "c"], finish: (outs, out) => out.rows.push({ screen: `split: ${outs.length} parts`, ok: true }) }),
    pass("breaks", 5, { parts: ["x", "y"], throws: "x", finish: () => finished.push("breaks") }), pass("slow", 40)];
  const err = console.error, done = [];
  console.error = () => {};
  let got;
  try { got = await runPasses(passes, { most: 2, onDone: d => done.push(d) }); } finally { console.error = err; }
  assert.deepEqual(got.rows.map(r => r.screen), ["quick", "splita", "splitb", "splitc", "split: 3 parts", "breaksx", "breaks (x)", "breaksy", "slow"]);
  assert.deepEqual(got.numbers, ["quick", "splita", "splitb", "splitc", "breaksx", "breaksy", "slow"]);
  assert.deepEqual(got.rows.filter(r => !r.ok).map(r => r.layout), ["the pass stopped: no such button"]);
  assert.deepEqual(finished, [], "a pass with a part missing isn't finished on what's left, so a broken run can't rewrite the frame fixture");
  assert.equal(peak, 2);
  assert.equal(order[0], "slow", "the longest starts first");
  assert.equal(done.length, 4);
  assert.equal(done.find(d => d.name === "breaks").over, 1);
});

test("phone-check: a failed run says how to run those passes again, one at a time", () => {
  assert.match(againLine(["nightFloors", "hitForm"], { most: 8 }), /: PHONE_CHECK_JOBS=1 node tools\/phone-check\.mjs --only=nightFloors,hitForm   \(/, "with node: in PowerShell an older npm loses the option, and all 25 passes run");
  assert.match(againLine(["hitForm"], { most: 8, file: "some.html" }), /--only=hitForm "some\.html" /);
  assert.equal(againLine([], { most: 8 }), "", "nothing failed");
  assert.equal(againLine(["hitForm"], { most: 1 }), "", "it already ran one at a time");
});

test("phone-check: every pass it defines is in its list, and each line runs the pass it names", () => {
  const src = readFileSync(join(ROOT, "tools", "phone-check.mjs"), "utf8");
  const made = [...src.matchAll(/^async function (\w+)\(browser, file, rows/gm)].map(m => m[1]);
  const lines = [...src.matchAll(/^  \{ name: "(\w+)",.* run: (.*)$/gm)], listed = lines.map(m => m[1]);
  assert.ok(made.length > 20);
  assert.deepEqual(made.filter(n => !listed.includes(n)), [], "add it to PASSES, or it never runs");
  assert.deepEqual(listed.filter(n => !made.includes(n)), ["frames"], "the frame fixture is the one pass that isn't a function of rows");
  const calls = lines.filter(m => m[1] !== "frames").map(m => [m[1], (/^(?:o|\(o, \w+\)) => (\w+)\(browser, file, /.exec(m[2]) || [])[1]]);
  assert.deepEqual(calls.filter(([name, fn]) => name !== fn), [], "a line runs another pass's function, so its own never runs");
});

test("test runs: the docs-only rule", () => {
  const docsOnly = TR.isDocsOnly;
  assert.equal(docsOnly(["docs/plans/x.md"]), true);
  assert.equal(docsOnly(["README.md", "docs/a.md"]), true);
  assert.equal(docsOnly([".claude/skills/close-a-flag/SKILL.md", "CLAUDE.md"]), true);
  assert.equal(docsOnly(["CHANGELOG.md"]), false, "three tests read it, and it regenerates a src/ file");
  assert.equal(docsOnly(["docs/plans/crb-catch-up.md"]), false, "rules.test.mjs reads it (Decision 288)");
  assert.equal(docsOnly(["docs/a.md", "src/ui/app.js"]), false);
  assert.equal(docsOnly(["private"]), false, "the CRB mirror's pointer is code");
  assert.equal(docsOnly(["package.json"]), false);
  assert.equal(docsOnly([]), false, "an empty diff runs everything");
  assert.equal(docsOnly([""]), false);
  assert.equal(docsOnly(), false);
});

test("test runs: CI reads a push to main as it reads a pull request, and runs everything when it can't tell (Decision 376)", () => {
  const seen = [], git = out => args => { seen.push(args); return out; };
  const docs = "docs/a.md\nREADME.md\n", code = "docs/a.md\nsrc/ui/app.js\n";
  assert.deepEqual(TR.ciChanges({ EVENT: "push", BASE: "a1", HEAD: "b2" }, git(docs)), { docsOnly: true, paths: ["docs/a.md", "README.md"] });
  assert.equal(TR.ciChanges({ EVENT: "push", BASE: "a1", HEAD: "b2" }, git(code)).docsOnly, false);
  assert.equal(TR.ciChanges({ EVENT: "pull_request", INTO: "main", BASE: "a1", HEAD: "b2" }, git(docs)).docsOnly, true);
  assert.equal(TR.ciChanges({ EVENT: "pull_request", INTO: "main", BASE: "a1", HEAD: "b2" }, git(code)).docsOnly, false);
  assert.deepEqual(seen.map(a => a.at(-1)), ["a1..b2", "a1..b2", "a1...b2", "a1...b2"], "a push is read end to end, a pull request from where it branched");
  assert.ok(seen.every(a => a.includes("--no-renames")), "a renamed file must show its old path");
  // Everything runs: a manual run, a missing end, an empty diff, a diff git can't read (a first push's 000… has no commit).
  assert.equal(TR.ciChanges({ EVENT: "workflow_dispatch", BASE: "a1", HEAD: "b2" }, git(docs)).docsOnly, false);
  assert.equal(TR.ciChanges({ EVENT: "push", BASE: "", HEAD: "b2" }, git(docs)).docsOnly, false);
  assert.equal(TR.ciChanges({ EVENT: "push", BASE: "a1", HEAD: "b2" }, git("")).docsOnly, false);
  assert.equal(TR.ciChanges({ EVENT: "push", BASE: "0".repeat(40), HEAD: "HEAD" }).docsOnly, false);
  // The result stays on the commit when a pull request is pointed at another branch, so docs-only counts against main alone.
  for (const INTO of ["claude/other", "main2", "", undefined]) assert.equal(TR.ciChanges({ EVENT: "pull_request", INTO, BASE: "a1", HEAD: "b2" }, git(docs)).docsOnly, false, String(INTO));
  // The workflow asks this function, with both events' ends, and only a plain "true" skips the suite.
  const yml = read(".github/workflows/verify.yml");
  assert.match(yml, /BASE: \$\{\{ github\.event\.pull_request\.base\.sha \|\| github\.event\.before \}\}/);
  assert.match(yml, /\n          INTO: \$\{\{ github\.base_ref \}\}\r?\n/);
  assert.match(yml, /HEAD: \$\{\{ github\.event\.pull_request\.head\.sha \|\| github\.sha \}\}/);
  assert.match(yml, /run: node tools\/test-run\.mjs ci-changes \| tee -a "\$GITHUB_OUTPUT"/);
  assert.match(yml, /if: needs\.changes\.outputs\.docs_only != 'true'/);
});

test("test runs: a repo .md path a test reads counts as code, not docs", () => {
  // The docs-only run skips every test but docs.test and build.test, so a doc another test reads must not be a docs path
  // (finding 6 missed crb-catch-up.md, read by rules.test.mjs). Scans each test file's string literals for an existing repo .md.
  // It can't see a path built from pieces, join(ROOT, "docs", "x.md"): write those as one literal.
  const bad = [];
  let seen = 0;
  for (const f of readdirSync(join(ROOT, "tests")).filter(f => f.endsWith(".mjs") && f !== "docs.test.mjs")) {
    // A literal may be relative to tests/ (new URL("../docs/x.md", import.meta.url)): read it from the repo root.
    for (const [, raw] of readFileSync(join(ROOT, "tests", f), "utf8").matchAll(/["'`]([^"'`\n]*\.md)["'`]/g)) {
      const lit = raw.replace(/^\.\.\//, "");
      if (lit.startsWith("private/") || !existsSync(join(ROOT, lit))) continue;
      seen++;
      if (TR.isDocsOnly([lit])) bad.push(`tests/${f} reads ${lit}, which isDocsOnly counts as docs: add it to CODE_DOCS in tools/test-run.mjs`);
    }
  }
  assert.ok(seen >= 2, `found only ${seen} repo .md literals in tests/ (CHANGELOG.md, crb-catch-up.md): did the scan break?`);
  assert.deepEqual(bad, []);
});

// A work order writes "Decision N" for the number its build takes (CLAUDE.md, *Decisions*). The build is meant to
// put the real number everywhere the order says N; Q2, Q3, K4, P12a and P21 left sixteen comments saying N or FN, which
// nobody could look up. The same goes for a flag's FN.
test("no code comment still says Decision N or FN: the build put the real number in", () => {
  const walk = dir => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.(m?js|css)$/.test(e.name) ? [`${dir}/${e.name}`] : []);
  const files = [...walk("src"), ...walk("tools"), ...walk("tests").filter(f => f !== "tests/docs.test.mjs")];
  const hits = [];
  for (const f of files) read(f).split("\n").forEach((line, i) => {
    if (/\bDecisions? N(\s*\+\s*\d+)?\b|\bF ?N(\s*\+\s*\d+)?(?=[\s,.;:)])/.test(line)) hits.push(`${f}:${i + 1}`);
  });
  assert.deepEqual(hits, [], `a placeholder number is still in the code; put in the number the build took:\n${hits.join("\n")}`);
});
