/**
 * Shadows Character Sheet — does the app open from disk, and can a person see it?
 *
 * `npm test` runs in jsdom, which draws nothing: with every screen hidden and a crash on opening from disk, the whole suite still
 * passed (docs/audits/2026-12-23_test-suite-audit.md). So this opens the app from file:// in real Chromium, in the two forms a
 * player can be handed (the built single file, and the folder with its index.html), and walks to Home, a wizard step, a sheet and
 * a GM's table, on a laptop in the dark theme and on a phone in the light one. On each screen it looks for a few things by their
 * words, and for each of them asks what a person would:
 *   - is it a real size, on the screen, not hidden, clipped or see-through, and with nothing on top of it (a hit test)?
 *   - do its words stand out from what's behind them, in a screenshot of them (MIN_CONTRAST)?
 * It also fails if the page isn't wearing its stylesheet and fonts, on any page or console error, and on any request but the app's
 * own files: the app never uses the network (CLAUDE.md, constraint 1).
 *
 * What it can't see: anything that goes wrong after a walk has looked and moved on (a request a second later, a screen that clears
 * itself), a preconnect or a WebRTC connection (Chromium reports no request for them), and layout that's wrong but readable.
 *
 * It waits for what it's looking for, up to WAIT, and never for a fixed time. CI runs it on every code change. It isn't phone-check,
 * which measures layout at many widths and stays local (Decision 376).
 *
 * Usage:  npm run browser-check                      exit 1 on any problem, and when there's no browser (see launch-browser.mjs)
 *         npm run browser-check -- a.html b.html    open those built files instead: the release checks the ones it ships
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildHtml, ROOT } from "./build.mjs";
import { launch } from "./launch-browser.mjs";
import { D, Engine, lockedCharacter } from "../tests/smokekit.mjs";

// Both themes, and a wide and a narrow layout. A break in between them only (a tablet's widths and no others) still gets past.
const LOOKS = [
  { name: "a laptop", theme: "dark", context: { viewport: { width: 1300, height: 900 } } },
  { name: "a phone in the light theme", theme: "light", context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
];
const WAIT = 30000;   // drawing every screen took 5s at worst on 32 fresh CI runs. Chrome's own start (12s at worst) isn't counted in it
const MIN_CONTRAST = 3;   // WCAG's floor for large text and controls

const NAME = "Vex Morrow", stepOne = D.creationFlow.steps[0].short;
const ch = lockedCharacter();
ch.identity.name = NAME;
const table = Engine.migrateTable(JSON.parse(readFileSync(join(ROOT, "samples/dead-air.shadows-table.json"), "utf8")));
const at = "2026-10-05T10:00:00.000Z";

// The app's own words come from the game data where they live there. Each walk starts on Home with `storage` already saved. A step
// presses something (or nothing), then has to see each [selector, words].
const WALKS = [
  { storage: {}, steps: [
    { screen: "Home", see: [["#main h1", "Character Intake"], ["#btn-new", "New character"], ["#btn-run-table", "Run a table"]] },
    { screen: "the wizard", press: "#btn-new", see: [["#main h1", stepOne], ["#ledger .active", stepOne], ["#main", D.powerLevels[0].name]] },
  ] },
  { storage: { "shadows.active.v1": { ch, section: "main" } }, steps: [
    { screen: "a sheet", press: "#main button:has-text('Open sheet')", see: [["#main h1", NAME], ["#topnav", "Skills"], ["#main .cond.hp", "Health"], ["#main button", "Take a hit"]] },
  ] },
  { storage: { ["shadows.table.v1." + table.meta.id]: { table, section: "sessions", changed: at, exported: null } }, steps: [
    { screen: "a GM's table", press: "[data-topen]", see: [["#main h1", table.meta.name], ["#topnav", "Cast"], ["#main h2", "Next session"]] },
  ] },
];

// In the page: the first `sel` holding `words`, and why a person couldn't see those words, or the box they're in.
function look([sel, words]) {
  const all = [...document.querySelectorAll(sel)], el = all.find(e => e.textContent.includes(words));
  if (!el) return { why: all.length ? "it's there, without those words" : "it isn't on the page" };
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node; while ((node = walk.nextNode())) if (node.data.includes(words)) break;
  if (!node) return { why: "its words are split up: name a smaller piece" };
  if (!node.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return { why: "it's hidden" };
  const range = document.createRange(), from = node.data.indexOf(words);
  range.setStart(node, from); range.setEnd(node, from + words.length);
  const r = range.getClientRects()[0];
  if (!r || r.width < 8 || r.height < 8) return { why: "its words have no size" };
  if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) return { why: `it's off the screen, at ${Math.round(r.left)},${Math.round(r.top)}` };
  for (const x of [0.1, 0.5, 0.9]) {
    const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2);
    if (!top || !(el.contains(top) || top.contains(node))) return { why: `${top ? `<${top.tagName.toLowerCase()}${top.id ? "#" + top.id : ""}> is on top of it` : "nothing is drawn there"}` };
  }
  return { box: { x: r.left, y: r.top, width: r.width, height: r.height } };
}

// In a blank page: how far the words stand out. The commonest colour is the background, and 1% of the picture has to differ from it.
async function contrast(png) {
  const bmp = await createImageBitmap(await (await fetch("data:image/png;base64," + png)).blob());
  const g = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d"); g.drawImage(bmp, 0, 0);
  const px = g.getImageData(0, 0, bmp.width, bmp.height).data, seen = new Map();
  for (let i = 0; i < px.length; i += 4) { const k = `${px[i]},${px[i + 1]},${px[i + 2]}`; seen.set(k, (seen.get(k) || 0) + 1); }
  const lum = k => { const [r, g, b] = k.split(",").map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const colours = [...seen].sort((a, b) => b[1] - a[1]), back = lum(colours[0][0]);
  const ratios = colours.map(([k, n]) => { const l = lum(k); return [(Math.max(l, back) + 0.05) / (Math.min(l, back) + 0.05), n]; }).sort((a, b) => b[0] - a[0]);
  let left = Math.max(1, px.length / 4 / 100);
  for (const [ratio, n] of ratios) if ((left -= n) <= 0) return ratio;
}

// In the page: is it wearing the app's stylesheet and fonts?
function dressed(theme) {
  if ((document.documentElement.dataset.theme || "dark") !== theme) return `the page isn't in the ${theme} theme`;
  const probe = document.createElement("i"); probe.style.color = "var(--ground)"; document.body.append(probe);
  const ground = getComputedStyle(document.documentElement).getPropertyValue("--ground").trim(), want = getComputedStyle(probe).color, got = getComputedStyle(document.body).backgroundColor;
  probe.remove();
  if (!ground || got !== want) return `the page isn't wearing its stylesheet (its background is ${got})`;
  return [...document.fonts].some(f => f.status === "loaded") ? "" : "none of the app's fonts loaded";
}

// Ask until the answer is "" or time runs out, then give the last one. The pause only spaces the questions.
async function settle(ask) {
  for (const end = Date.now() + WAIT; ;) {
    const why = await ask();
    if (!why || Date.now() > end) return why;
    await new Promise(r => setTimeout(r, 50));
  }
}

async function walk(browser, eye, form, as, { storage, steps }) {
  const problems = [], where = () => `${form.name} on ${as.name}, ${now}`;
  let now = steps[0].screen;
  const say = what => problems.push(`${where()}: ${what}`);
  const context = await browser.newContext({ ...as.context, offline: true });
  try {
    await context.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); }, { ...storage, ...(as.theme === "dark" ? {} : { "shadows.theme": as.theme }) });
    const page = await context.newPage();
    page.on("pageerror", e => say(`the page threw: ${e.message}`));
    page.on("dialog", d => { say(`it opened a dialog (${d.type()}): ${d.message()}`); d.dismiss().catch(() => {}); });
    page.on("crash", () => say("the page crashed"));
    page.on("console", m => { if (m.type() === "error") say(`console error: ${m.text()}${m.location().url ? ` (${m.location().url})` : ""}`); });
    page.on("websocket", w => say(`it opened a connection: ${w.url()}`));
    context.on("request", r => { const u = r.url(); if (!/^(data|blob):/.test(u) && !form.own(u)) say(`it asked for ${u.slice(0, 200)}, which isn't one of its own files`); });
    context.on("requestfailed", r => say(`it couldn't load ${r.url().slice(0, 200)}`));
    await page.goto(form.url, { timeout: WAIT });
    for (const step of steps) {
      now = step.screen;
      if (step.press) {
        try { await page.click(step.press, { timeout: WAIT }); }
        catch (e) { say(`couldn't press ${step.press} to get there`); break; }
      }
      const bad = await Promise.all(step.see.map(async ([sel, words]) => {
        const why = await settle(async () => {
          const { why, box } = await page.evaluate(look, [sel, words]);
          if (why) return why;
          const ratio = await eye.evaluate(contrast, (await page.screenshot({ clip: box })).toString("base64"));
          return ratio >= MIN_CONTRAST ? "" : `its words can't be made out (contrast ${ratio.toFixed(1)}, needs ${MIN_CONTRAST})`;
        });
        return why && `can't see "${words}" (${sel}): ${why}`;
      }));
      bad.push(await settle(() => page.evaluate(dressed, as.theme)));
      bad.filter(Boolean).forEach(say);
      if (bad.some(Boolean)) break;   // the next step starts from this screen
    }
  } catch (e) { say(e.message.split("\n")[0]); }
  finally { await context.close(); }
  return [...new Set(problems)];
}

const began = performance.now(), dir = mkdtempSync(join(tmpdir(), "shadows-browser-"));
let browser;
try {
  const file = (name, path) => { const url = pathToFileURL(path).href; return { name, url, own: u => u === url }; };
  const given = process.argv.slice(2), forms = given.map(g => file(g, resolve(g)));
  const lost = given.filter(g => !existsSync(g));
  if (lost.length) throw new Error(`there's no file ${lost.join(" or ")} to open`);
  if (!given.length) {
    const built = join(dir, "shadows-character-sheet.html"), src = pathToFileURL(join(ROOT, "src")).href + "/";
    writeFileSync(built, buildHtml());
    const folder = file("index.html", join(ROOT, "index.html"));
    forms.push(file("the built file", built), { ...folder, own: u => u === folder.url || u.startsWith(src) });
  }
  browser = await launch();
  const opened = performance.now();
  const eye = await browser.newPage();
  const problems = (await Promise.all(forms.flatMap(f => LOOKS.flatMap(l => WALKS.map(w => walk(browser, eye, f, l, w)))))).flat();
  const secs = ms => `${(ms / 1000).toFixed(1)}s`, took = `${secs(performance.now() - began)}, ${secs(opened - began)} of it to start; Chromium ${browser.version()}`;
  if (problems.length) { console.error(`browser-check: ${problems.length} problem${problems.length > 1 ? "s" : ""} (${took})\n  ${problems.join("\n  ")}`); process.exitCode = 1; }
  else console.log(`browser-check: ${WALKS.flatMap(w => w.steps.map(s => s.screen)).join(", ")} can all be seen on ${LOOKS.map(l => l.name).join(" and ")}, opened from disk as ${forms.map(f => f.name).join(" and ")} (${took})`);
} catch (e) { console.error(`browser-check: ${e.message}`); process.exitCode = 1; }
finally { await browser?.close(); rmSync(dir, { recursive: true, force: true }); }
