// Which tests to run, and where (Decision 321). NOT part of the shipped app: a classic Node script, no dependency.
//
//   node tools/test-run.mjs all | fast
//       every test file (npm test), or the fast four (npm run test:fast)
//   node tools/test-run.mjs area <sheet|table|wizard> [--list]
//       the fast four plus that area's files; runs them, or with --list only prints them
//   node tools/test-run.mjs shard <i>/<n>
//       prints the files for job i of n (1-based), slowest first, dealt to the lightest job (CI pipes this to `node --test`)
//   node tools/test-run.mjs list
//       prints every test file with its area and its shard (of 4)
//   node tools/test-run.mjs docs-only <path>...
//       exit 0 if every path is a docs path (ZQ1), 1 if not. No paths, or the empty string, is 1: an empty diff runs everything
//   node tools/test-run.mjs ci-changes
//       for verify.yml: prints docs_only= and paths= for the pull request or push described by EVENT, BASE and HEAD
//   node tools/test-run.mjs ci-passed
//       for verify.yml: exit 0 if the run's jobs, given as NEEDS, came out one of the two ways a good run can
//   node tools/test-run.mjs node
//       exit 1, saying what to install, if this Node is too old for jsdom (`check` and `build` ask first: build.mjs imports it)
//   node tools/test-run.mjs time
//       runs each file alone and rewrites tests/timings.json (seconds, one decimal, sorted by name)
//
// Deterministic: ties break by file name. A file missing from tests/timings.json weighs UNTIMED seconds, and a run says which.
//
// Every run here (all, fast, area) runs at most JOBS test files at once, not Node's default of one per CPU thread less one:
// on a 12-thread machine that was 11 jsdom processes per verify, and a builder and a reviewer verifying together doubled it.
// SHADOWS_TEST_JOBS=<n> overrides it for one shell or for good (2 to keep the machine quiet, more to go faster).
// CI's shards call `node --test` themselves and are not capped here.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TESTS = join(ROOT, "tests");
const TIMINGS = join(TESTS, "timings.json");

export const UNTIMED = 60;
export const SHARDS = 4;
export const JOBS = 4;

// How many run at once: the variable when it is a whole number from 1 up, the usual number otherwise. Test files use it as it
// stands; phone-check's passes bring their own (tools/phone-run.mjs).
export function jobs(env = process.env, name = "SHADOWS_TEST_JOBS", usual = JOBS) {
  const raw = env[name];
  if (raw === undefined || String(raw).trim() === "") return usual;
  const n = Number(String(raw).trim());
  if (Number.isInteger(n) && n >= 1) return n;
  console.error(`${name}="${raw}" isn't a whole number from 1 up; running ${usual} at a time`);
  return usual;
}

// The inner loop's four: engine, rules, docs and build (npm run test:fast).
export const FAST = ["engine.test.mjs", "rules.test.mjs", "docs.test.mjs", "build.test.mjs"];

// harness is in every area: quick start runs a script wherever its tag sits, so harness.test is what sees one a browser would miss.
// An area is the fast four plus the files its patterns match. A pattern ending in `*` is a prefix; any other is the whole name.
export const AREAS = {
  sheet: ["smoke-sheet-*", "tagbars", "harness"],
  table: ["smoke-table-*", "sample-table", "codexpack", "encounter-title-zone", "harness"],
  wizard: ["smoke-wizard*", "smoke-roster", "smoke-two-tabs", "smoke-readout", "harness"],
};
// Files in no area: they run in the whole suite and in CI, never in an area run.
export const WHOLE_ONLY = ["hostile", "skims", "voice"];

const stem = f => f.replace(/\.test\.mjs$/, "");
const matches = (pattern, file) => pattern.endsWith("*") ? stem(file).startsWith(pattern.slice(0, -1)) : stem(file) === pattern;

export const testFiles = () => readdirSync(TESTS).filter(f => f.endsWith(".test.mjs")).sort();
export const loadTimings = () => JSON.parse(readFileSync(TIMINGS, "utf8"));

export function areaFiles(name, files = testFiles()) {
  if (!AREAS[name]) throw new Error(`no area "${name}" (${Object.keys(AREAS).join(", ")})`);
  const own = files.filter(f => AREAS[name].some(p => matches(p, f)) && !FAST.includes(f));
  return [...FAST.filter(f => files.includes(f)), ...own];
}

export const areasOf = (file, files) => Object.keys(AREAS).filter(a => areaFiles(a, files).includes(file));

// The files the deal has to guess at, as a line for a person to read, or "" when every file is timed. A warning and never a failure:
// a new test file shouldn't have to be timed on a quiet machine before its PR can pass. It goes to stderr, so `shard`'s list stays clean.
export function untimedNote(files = testFiles(), timings = loadTimings()) {
  const missing = files.filter(f => timings[f] === undefined);
  return missing.length ? `tests/timings.json has no time for ${missing.join(", ")}: CI's jobs are balanced as if each took ${UNTIMED}s. Run npm run test:time on a quiet machine.` : "";
}

// Deal the files slowest first, each to the lightest job so far; ties by name, then by job number.
export function shards(n = SHARDS, files = testFiles(), timings = loadTimings()) {
  const weight = f => timings[f] === undefined ? UNTIMED : timings[f];
  const order = [...files].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : a > b ? 1 : 0));
  const jobs = Array.from({ length: n }, () => ({ files: [], seconds: 0 }));
  for (const f of order) {
    const job = jobs.reduce((lo, j) => j.seconds < lo.seconds ? j : lo);
    job.files.push(f);
    job.seconds += weight(f);
  }
  return jobs;
}

// ZQ1: a docs path is anything under docs/, or a .md file anywhere, except what a test reads as code:
// CHANGELOG.md (three tests read it, and it regenerates a src/ file) and docs/plans/crb-catch-up.md (rules.test.mjs reads it).
const CODE_DOCS = ["CHANGELOG.md", "docs/plans/crb-catch-up.md"];
export function isDocsOnly(paths) {
  const list = (paths || []).map(p => String(p).trim().replace(/\\/g, "/")).filter(Boolean);
  if (!list.length) return false;
  return list.every(p => !CODE_DOCS.includes(p) && (p.startsWith("docs/") || p.endsWith(".md")));
}

// What a CI run changed, for verify.yml. A pull request is read against where it left its base (three dots). A push is read end to
// end from the commit main was at (two dots), so a rewritten history shows all it moved. Anything else, an unreadable diff (a
// first push has no commit before it), an empty one, or a pull request into any branch but main gives no paths, and isDocsOnly([]) is false: it runs everything (Decision 376).
// Only main, because the result stays on the commit: a docs-only pass earned against another branch would still count once the
// pull request was pointed at main, with that branch's code in it and no new run.
// --no-renames: a moved file must list its old path too (archiving crb-catch-up.md would otherwise show only the new, docs-looking one).
export function ciChanges({ EVENT, INTO, BASE, HEAD } = {}, git = args => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) {
  const dots = { pull_request: "...", push: ".." }[EVENT];
  let paths = [];
  if (dots && BASE && HEAD && (EVENT !== "pull_request" || INTO === "main")) {
    try { paths = git(["diff", "--no-renames", "--name-only", `${BASE}${dots}${HEAD}`]).split("\n").filter(Boolean); }
    catch { paths = []; }
  }
  return { docsOnly: isDocsOnly(paths), paths };
}

// The one check GitHub can require before a merge. The other jobs can't be: a docs-only run skips the suite, and its jobs then report
// under a name with no shard number in it, so a required "verify (1/4)" would never arrive. `needs` is GitHub's own object: each
// job's result and outputs. A good run is a docs-only one whose docs job passed with the rest skipped, or any other whose suite and
// browser passed with docs skipped. Anything else, a cancelled job, a job this doesn't know or no answer at all included, is "why not".
export function ciPassed(needs) {
  const jobs = needs && typeof needs === "object" ? needs : {}, docs = jobs.changes?.outputs?.docs_only === "true";
  const want = { changes: "success", docs: docs ? "success" : "skipped", verify: docs ? "skipped" : "success", browser: docs ? "skipped" : "success" };
  const wrong = [...new Set([...Object.keys(want), ...Object.keys(jobs)])].filter(j => !want[j] || jobs[j]?.result !== want[j]);
  return { docs, why: wrong.map(j => `${j} was ${jobs[j]?.result || "missing"}, not ${want[j] || "a job this knows"}`).join("; ") };
}

const rel = f => `tests/${f}`;

function run(files) {
  const r = spawnSync(process.execPath, ["--test", `--test-concurrency=${jobs()}`, ...files.map(rel)], { cwd: ROOT, stdio: "inherit" });
  return r.status === null ? 1 : r.status;
}

function timeAll() {
  const out = {};
  for (const f of testFiles()) {
    const t0 = process.hrtime.bigint();
    const r = spawnSync(process.execPath, ["--test", rel(f)], { cwd: ROOT, stdio: "ignore" });
    const s = Number(process.hrtime.bigint() - t0) / 1e9;
    out[f] = Math.round(s * 10) / 10;
    console.log(`${s.toFixed(1).padStart(7)}  ${f}${r.status ? "  FAILED" : ""}`);
    if (r.status) { console.error(`${f} failed; timings.json not written`); return 1; }
  }
  writeFileSync(TIMINGS, JSON.stringify(out, null, 2) + "\n");
  console.log(`total ${Object.values(out).reduce((a, b) => a + b, 0).toFixed(1)}s -> tests/timings.json`);
  return 0;
}

// jsdom won't load on an older Node, and says so with a crash inside another package. Say it plainly first.
export function nodeTooOld(version = process.versions.node, needs = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).engines.node) {
  const have = version.split(".").map(Number);
  const ok = needs.split("||").map(r => /^(\^|>=)(\d+)\.(\d+)\.(\d+)$/.exec(r.trim())).some(m => {
    if (!m) return false;
    const want = m.slice(2).map(Number), at = want.findIndex((x, i) => have[i] !== x);
    return (m[1] === ">=" || have[0] === want[0]) && (at < 0 || have[at] > want[at]);
  });
  return ok ? "" : `The tests need Node ${needs}, and this is ${version}. Update Node (https://nodejs.org, or on Windows: winget upgrade OpenJS.NodeJS.22; in a cloud session, see if /opt/node24/bin has a newer one), then run npm ci.`;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const old = ["all", "fast", "area", "time", "node"].includes(cmd) && nodeTooOld();
  if (old) { console.error(old); return 1; }
  const guess = ["all", "shard"].includes(cmd) && untimedNote();
  if (guess) console.error(process.env.GITHUB_ACTIONS && cmd === "shard" ? `::warning::${guess}` : guess);
  if (cmd === "node") return 0;
  if (cmd === "all") return run(testFiles());
  if (cmd === "fast") return run(FAST);
  if (cmd === "area") {
    const files = areaFiles(rest[0]);
    if (rest.includes("--list")) { console.log(files.map(rel).join("\n")); return 0; }
    return run(files);
  }
  if (cmd === "shard") {
    const m = /^(\d+)\/(\d+)$/.exec(rest[0] || "");
    const i = m && Number(m[1]), n = m && Number(m[2]);
    if (!m || i < 1 || i > n) { console.error("usage: shard <i>/<n>, with 1 <= i <= n"); return 2; }
    console.log(shards(n)[i - 1].files.map(rel).join("\n"));
    return 0;
  }
  if (cmd === "list") {
    const files = testFiles(), jobs = shards();
    for (const f of files) {
      const areas = FAST.includes(f) ? ["fast"] : areasOf(f, files);
      console.log(`${f.padEnd(40)} ${(areas.join(",") || (WHOLE_ONLY.includes(stem(f)) ? "whole suite only" : "NO AREA")).padEnd(18)} shard ${jobs.findIndex(j => j.files.includes(f)) + 1}/${SHARDS}`);
    }
    return 0;
  }
  if (cmd === "ci-changes") {
    const { docsOnly, paths } = ciChanges(process.env);
    console.log(`docs_only=${docsOnly}\npaths=${paths.slice(0, 30).join(", ")}`);
    return 0;
  }
  if (cmd === "ci-passed") {
    let needs = null;
    try { needs = JSON.parse(process.env.NEEDS); } catch { /* ciPassed fails on nothing */ }
    const { docs, why } = ciPassed(needs), kind = docs ? "docs-only change" : "code change";
    if (why) { console.error(`::error::CI didn't pass (${kind}): ${why}`); return 1; }
    console.log(`CI passed (${kind})`);
    return 0;
  }
  if (cmd === "docs-only") return isDocsOnly(rest) ? 0 : 1;
  if (cmd === "time") return timeAll();
  console.error("usage: test-run.mjs all | fast | area <sheet|table|wizard> [--list] | shard <i>/<n> | list | docs-only <path>... | time | node | ci-changes | ci-passed");
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(main(process.argv.slice(2)));
