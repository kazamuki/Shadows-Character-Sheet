/**
 * Shared test harness.
 *
 * Tests run against the BUILT single-file artifact (tools/build.mjs), because
 * that is what ships and because inlining reproduces a browser's blocking
 * script order exactly. If the split sources are wrong, the build is wrong,
 * and every test here fails loudly.
 */
import { JSDOM, VirtualConsole } from "jsdom";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach } from "node:test";
import vm from "node:vm";
import { buildHtml, ROOT } from "../tools/build.mjs";

// ── Letting go of finished apps ─────────────────────────────────
// node:test runs a file's synchronous tests back to back without the event loop ever turning, and V8 can't free a window until it
// does: every app a file booted stayed in memory to the end (4 GB in smoke-sheet-play-hits, against a limit of about 4.1).
// window.close() doesn't help; one turn after each test does. Only in a test file: tools/ imports this too, and registering a hook
// in a plain script would make it a test run.
if (/\.test\.mjs$/.test(process.argv[1] || "")) afterEach(() => new Promise(done => setImmediate(done)));

// ── Quick start ─────────────────────────────────────────────────
// jsdom spends most of a boot reading 3 MB of script out of the page, and the suite boots over 2,000 times. So the built page's
// inline scripts are lifted out, compiled once per test file, and run in the same order in each new window, through jsdom's
// documented getInternalVMContext(). What a browser does that this doesn't: run each script where its tag sits (theme-init
// before the body exists, and none inside a comment). So
// harness.test.mjs boots Home, the wizard, the sheet and a table both ways and compares them, and `boot({ ordinary: true })` is
// there for any test that is about loading. SHADOWS_ORDINARY_BOOT=1 turns quick start off for a whole run: do that before a
// jsdom update merges.
export const quickOff = (env = process.env) => /^(1|true|on|yes)$/i.test(String(env.SHADOWS_ORDINARY_BOOT || "").trim());
const SCRIPT = /<script>([\s\S]*?)<\/script>/gi;   // the build writes a bare <script>, and refuses a source holding </script
const plans = new Map(), compiled = new Map();
let warned = false;

// The page without its scripts, and the scripts in order. Throws unless every script tag in the page was lifted.
export function liftScripts(html) {
  const sources = [];
  const page = html.replace(SCRIPT, (all, src) => { sources.push(src); return ""; });
  if (!sources.length) throw new Error("the page has no inline script");
  if (/<script\b/i.test(page)) throw new Error("a script tag isn't the kind the build writes");
  return { page, sources };
}

function quickStart(html, options) {
  let plan = plans.get(html);
  if (!plan) plans.set(html, plan = liftScripts(html));
  if (typeof JSDOM.prototype.getInternalVMContext !== "function") throw new Error("this jsdom has no getInternalVMContext()");
  const dom = new JSDOM(plan.page, options), context = dom.getInternalVMContext();
  plan.sources.forEach((src, i) => {
    let script = compiled.get(src);
    if (!script) compiled.set(src, script = new vm.Script(src, { filename: `inline-script-${i + 1}.js` }));
    // As in a page, a script that throws is reported and the next one still runs.
    try { script.runInContext(context); } catch (e) { dom.window.reportError(e); }
  });
  return dom;
}

// Quick unless it's switched off or asked not to be. If it can't be done, the page starts the ordinary way and the run says so.
export function startPage(html, options, { ordinary = quickOff(), quick = quickStart, say = console.warn } = {}) {
  if (!ordinary) {
    try { return { dom: quick(html, options()), start: "quick" }; }
    catch (e) {
      if (!warned || say !== console.warn) say(`harness: quick start failed (${e.message}), so pages start the ordinary, slower way`);
      if (say === console.warn) warned = true;
    }
  }
  return { dom: new JSDOM(html, options()), start: "ordinary" };
}

// jsdom lays the stylesheet out on a fixed 1024px screen, and won't focus what the stylesheet hides there. For a test that names a
// width, each width condition in the page's own stylesheets is answered for that width, so the CSS and matchMedia agree.
export const cssForWidth = (css, width) => css.replace(/\((min|max)-width:\s*([\d.]+)px\)/g, (all, end, px) =>
  (end === "min" ? width >= Number(px) : width <= Number(px)) ? "(min-width:0px)" : "(min-width:99999px)");
const STYLE = /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi;

/**
 * Boot the whole app (data + icons + engine + UI) in jsdom.
 * `storage` seeds localStorage *before* the scripts run, so resume paths
 * (draft / active sheet) can be exercised.
 */
// `width` gives the window a matchMedia that answers min-width queries for a
// screen that wide, and a stylesheet to match (cssForWidth), and `resize(w)`
// crosses to another width, firing the queries whose answer changed. Anything
// else matches nothing. With no width, jsdom's own 1024px screen answers.
// `features` boots the app with `FEATURES` switches set otherwise than they
// ship ({ gm:false }), so a launched feature's switched-off path stays tested
// (Decision 260). It throws on a switch the source doesn't have, so it can't
// quietly test nothing.
function withFeatures(html, features) {
  const m = /const FEATURES = \{([^}]*)\};/.exec(html);
  if (!m) throw new Error("boot: the built app has no FEATURES object");
  let body = m[1];
  for (const [name, on] of Object.entries(features)) {
    const re = new RegExp("\\b" + name + ":\\s*(true|false)\\b");
    if (!re.test(body)) throw new Error(`boot: FEATURES has no ${name} switch`);
    body = body.replace(re, `${name}:${on ? "true" : "false"}`);
  }
  return html.replace(m[0], `const FEATURES = {${body}};`);
}

export function boot({ storage = null, width = null, features = null, ordinary } = {}) {
  const screen = { width, queries: [] };
  const errors = [];
  const skipped = [];
  // jsdom has no layout, so scrollTo/scrollIntoView raise "Not implemented".
  // Those are environment gaps, not app faults — parked, not counted.
  const record = msg => (/^Not implemented:/.test(msg) ? skipped : errors).push(msg);
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => record(e.message));
  vc.on("error", (...a) => record(a.join(" ")));

  const built = features ? withFeatures(buildHtml(), features) : buildHtml();
  const html = width == null ? built : built.replace(STYLE, (all, open, css, close) => open + cssForWidth(css, width) + close);
  const { dom, start } = startPage(html, () => ({
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url: "https://shadows.test/",
    virtualConsole: vc,
    beforeParse(win) {
      if (width != null) win.matchMedia = media => {
        const min = /min-width:\s*(\d+)px/.exec(media), fns = [];
        const q = { media, get matches() { return !!min && screen.width >= Number(min[1]); },
          addEventListener: (t, f) => fns.push(f), addListener: f => fns.push(f), removeEventListener() {}, fns };
        screen.queries.push(q);
        return q;
      };
      if (storage) for (const [k, v] of Object.entries(storage)) {
        win.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      }
    },
  }), { ordinary });
  const { window } = dom;
  return {
    dom, window, start,
    doc: window.document,
    // `const Engine` is a script-scoped lexical binding, not a window property.
    Engine: window.eval("typeof Engine !== 'undefined' ? Engine : null"),
    D: window.SHADOWS_DATA,
    errors, skipped,
    $: sel => window.document.querySelector(sel),
    $$: sel => [...window.document.querySelectorAll(sel)],
    // Decision 271: a record opens to read, and its form is behind Edit. A test that reaches for a field the read view doesn't
    // have presses the page's one Edit first (a Back selector that isn't there while editing presses Done first), as a GM would.
    // Anything else, including a missing button on a page with no Edit, still throws, and the tests of the read view itself look
    // with $ and assert what is and isn't there.
    reach(sel) {
      const d = window.document, press = s => d.querySelector(s).dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      let el = d.querySelector(sel);
      if (el) return el;
      if (/^\[data-(cback|pback|fback|sback)\]/.test(sel) && d.querySelector("#main [data-edit-done]")) press("#main [data-edit-done]");
      else if (d.querySelectorAll("#main [data-edit]").length === 1) press("#main [data-edit]");
      return d.querySelector(sel);
    },
    click(sel) {
      const el = this.reach(sel);
      if (!el) throw new Error(`click: no element for ${sel}`);
      el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      return el;
    },
    text: () => window.document.body.textContent,
    resize(w) {
      const was = screen.queries.map(q => q.matches);
      screen.width = w;
      const sheets = [...built.matchAll(STYLE)].map(m => m[2]);
      [...window.document.querySelectorAll("style")].slice(0, sheets.length).forEach((el, i) => { el.textContent = cssForWidth(sheets[i], w); });
      screen.queries.forEach((q, i) => { if (q.matches !== was[i]) q.fns.forEach(f => f({ matches: q.matches, media: q.media })); });
    },
  };
}

/**
 * The character a test saved, read back from the roster (Decision 141): one
 * localStorage key per TAG, draft or sheet alike. `locked` picks a sheet or a
 * draft; it throws unless exactly one matches, so a test can't read the wrong
 * character.
 */
export function stored(app, { locked } = {}) {
  const ls = app.window.localStorage, all = [];
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (k.startsWith("shadows.char.v1.")) all.push(JSON.parse(ls.getItem(k)).ch);
  }
  const hit = all.filter(c => locked === undefined || !!c.creation.locked === locked);
  if (hit.length !== 1) throw new Error(`stored: expected one ${locked === undefined ? "" : locked ? "sheet" : "draft"} character, found ${hit.length}`);
  return hit[0];
}

/**
 * Load ONLY the engine — no DOM, no UI. Proves the engine stayed pure:
 * if engine.js ever touches `document`, this throws.
 *
 * REALM WARNING. The engine and the data run inside a `vm` context, so every
 * object they return carries THAT realm's prototypes. `assert.deepEqual` is
 * strict here and compares prototypes, so an array from the engine never
 * matches a literal `[]` written in the test file — you get "not equal" with
 * two identical-looking values and no visible difference. Spread engine arrays
 * into local ones (`[...engineArray]`) on BOTH sides of a deepEqual, or assert
 * on `.length` instead.
 */
export function loadEngine() {
  const data = readFileSync(join(ROOT, "src/data/shadows-data.js"), "utf8");
  const engine = readFileSync(join(ROOT, "src/engine/engine.js"), "utf8");
  const sandbox = { window: {}, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(data, sandbox, { filename: "shadows-data.js" });
  vm.runInContext(engine + "\n;globalThis.__engine = Engine;", sandbox, { filename: "engine.js" });
  return { Engine: sandbox.__engine, D: sandbox.window.SHADOWS_DATA };
}

/** The skims' rules (src/engine/skims.js), loaded as loadEngine loads the engine, and with the same realm warning. */
export function loadSkims() {
  const data = readFileSync(join(ROOT, "src/data/shadows-data.js"), "utf8");
  const skims = readFileSync(join(ROOT, "src/engine/skims.js"), "utf8");
  const sandbox = { window: {}, console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(data, sandbox, { filename: "shadows-data.js" });
  vm.runInContext(skims + "\n;globalThis.__skims = Skims;", sandbox, { filename: "skims.js" });
  return { Skims: sandbox.__skims, D: sandbox.window.SHADOWS_DATA };
}
