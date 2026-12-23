// How phone-check runs its passes: which ones, how many at once, and in what order they're reported. No browser in here, so
// tests/docs.test.mjs can hold it. NOT part of the shipped app.
//
// A pass is { name, secs, run, parts?, finish? }.
//   run(out, part)     pushes to out.rows and out.numbers. With `parts` (its screen sizes, say) it's called once for each, so they
//                      can run side by side; without, once.
//   secs               about how long one part takes alone: a number, or a function of the part. It only decides what starts first.
//   finish(outs, out)  after the last part, to add what needs them all.
import { jobs } from "./test-run.mjs";

export const PHONE_JOBS = 8;
export const phoneJobs = (env = process.env) => jobs(env, "PHONE_CHECK_JOBS", PHONE_JOBS);

const OPTIONS = "--only=<pass,pass>, --list, --record-fixture";

// The command line, or { error }. A name or an option it doesn't know is an error: running nothing, or everything, would read as a pass.
export function phoneArgs(argv, names) {
  const got = { list: false, record: false, only: null, file: null };
  for (const a of argv) {
    if (a === "--list") got.list = true;
    else if (a === "--record-fixture") got.record = true;
    else if (a.startsWith("--only=")) {
      got.only = [...new Set([...(got.only || []), ...a.slice(7).split(",").map(s => s.trim()).filter(Boolean)])];
      if (!got.only.length) return { error: "--only needs a pass, like --only=hitForm,stripTurns. --list prints the names." };
    } else if (a === "--only") return { error: "write it as --only=hitForm,stripTurns. --list prints the names." };
    else if (a.startsWith("-")) return { error: `no option ${a}. There are ${OPTIONS}. One pass by itself is --only=<pass>.` };
    else if (got.file) return { error: `one built file at a time, not ${got.file} and ${a}` };
    else got.file = a;
  }
  const unknown = (got.only || []).filter(n => !names.includes(n));
  if (unknown.length) return { error: `no pass called ${unknown.join(", ")}. The passes are: ${names.join(", ")}.` };
  return got;
}

// What to run when a pass fails: those passes by themselves, one at a time. A few read an animation part-way through (nightFloors' floats
// live 0.75s), so a machine with too much on can fail a sound build. Nothing when it was already one at a time.
export function againLine(names, { most, file } = {}) {
  if (!names.length || most === 1) return "";
  const built = file ? ` "${file}"` : "";
  return `If the machine was busy, run these again one at a time: PHONE_CHECK_JOBS=1 node tools/phone-check.mjs --only=${names.join(",")}${built}   (in PowerShell, $env:PHONE_CHECK_JOBS=1 first)`;
}

// Runs every part of every pass, at most `most` at once, the longest first. The rows come back in the passes' own order, and a
// pass's parts in theirs, whichever finished first. A part that throws is a failed row and the others still run.
export async function runPasses(passes, { most = PHONE_JOBS, onDone = () => {} } = {}) {
  const work = passes.map(pass => {
    const parts = pass.parts || [undefined];
    return { pass, left: parts.length, threw: false, ms: 0, extra: { rows: [], numbers: [] }, outs: parts.map(() => ({ rows: [], numbers: [] })), parts };
  });
  const secs = (w, part) => typeof w.pass.secs === "function" ? w.pass.secs(part) : w.pass.secs || 0;
  const queue = work.flatMap(w => w.parts.map((part, k) => ({ w, part, k, secs: secs(w, part) }))).sort((a, b) => b.secs - a.secs);   // a stable sort: ties keep the passes' order
  const failed = (w, part, e) => {
    w.threw = true;
    const at = part === undefined ? "" : ` (${typeof part === "object" ? JSON.stringify(part) : part})`;
    return { width: "all", screen: `${w.pass.name}${at}`, layout: `the pass stopped: ${String(e && e.message || e).split("\n")[0]}`, ok: false };
  };
  const one = async ({ w, part, k }) => {
    const out = w.outs[k], t = performance.now();
    let error = null;
    try { await w.pass.run(out, part); }
    catch (e) { error = e; out.rows.push(failed(w, part, e)); }
    w.ms += performance.now() - t;
    if (!--w.left) {
      // A pass with a part missing has nothing whole to finish on, and its failed row is already there.
      if (w.pass.finish && !w.threw) try { await w.pass.finish(w.outs, w.extra); } catch (e) { error = e; w.extra.rows.push(failed(w, undefined, e)); }
      const rows = [...w.outs.flatMap(o => o.rows), ...w.extra.rows];
      onDone({ name: w.pass.name, seconds: w.ms / 1000, parts: w.parts.length, rows: rows.length, over: rows.filter(r => !r.ok).length, done: work.filter(x => !x.left).length, of: work.length });
    }
    if (error) console.error(`${w.pass.name}: ${error && error.stack || error}`);
  };
  await Promise.all(Array.from({ length: Math.max(1, most) }, async () => { while (queue.length) await one(queue.shift()); }));
  const all = work.flatMap(w => [...w.outs, w.extra]);
  return { rows: all.flatMap(o => o.rows), numbers: all.flatMap(o => o.numbers) };
}
