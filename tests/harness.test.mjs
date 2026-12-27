/**
 * The harness's quick start. Every screen test boots through it, so this file checks it against an ordinary start,
 * where jsdom reads the scripts out of the page itself. These are also the suite's few ordinary starts: one each for Home, the
 * wizard, the sheet and a GM's table.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { VirtualConsole } from "jsdom";
import { boot, cssForWidth, liftScripts, quickOff, startPage } from "./harness.mjs";
import { deadAirApp, focused, lockedCharacter, onStep, openSheet } from "./smokekit.mjs";
import { buildHtml } from "../tools/build.mjs";
import { readFileSync } from "node:fs";

// What's on the page, scripts aside (an ordinary start leaves its tags in the document).
const screen = app => {
  const root = app.doc.documentElement, copy = app.doc.body.cloneNode(true);
  for (const s of copy.querySelectorAll("script")) s.replaceWith("");
  return {
    title: app.doc.title,
    root: root.getAttributeNames().sort().map(n => `${n}=${root.getAttribute(n)}`),
    classes: app.doc.body.className,
    body: copy.innerHTML.replace(/\s+/g, " ").trim(),
  };
};

// The same screen from both starts, and a press on each that lands the same way.
function same(name, open, press) {
  const quick = open({ ordinary: false }), slow = open({ ordinary: true });
  assert.equal(quick.start, "quick", `${name}: quick start didn't run`);
  assert.equal(slow.start, "ordinary", `${name}: the ordinary start was quick`);
  assert.ok(screen(slow).body.length > 500, `${name}: nothing was drawn`);
  assert.deepEqual(screen(quick), screen(slow), `${name}: the two starts draw different screens`);
  const before = JSON.stringify(screen(slow));
  press(quick); press(slow);
  assert.notEqual(JSON.stringify(screen(slow)), before, `${name}: the press changed nothing, so it proves nothing`);
  assert.deepEqual(screen(quick), screen(slow), `${name}: a press lands differently`);
  assert.deepEqual(quick.errors, []);
  assert.deepEqual(slow.errors, []);
}

test("quick start: Home matches an ordinary start, before and after a press", () => {
  same("Home", o => boot(o), app => app.click("#themeToggle"));
});

test("quick start: a wizard step matches an ordinary start", () => {
  same("the wizard", o => onStep("professional", "street", "stats", () => {}, {}, o), app => {
    const other = app.$$("#main button").find(b => /Back/.test(b.textContent));
    assert.ok(other, "the step has no Back");
    other.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  });
});

test("quick start: the sheet matches an ordinary start, on a laptop and on a wide screen", () => {
  const ch = lockedCharacter();
  same("the sheet", o => openSheet(ch, "main", o), app => app.click('[data-sec="skills"]'));
  same("the sheet at 1400px", o => openSheet(ch, "main", { ...o, width: 1400 }), app => app.click("#vdrawer [data-vitals-pin]"));   // it opens pinned there, so this unpins
});

test("quick start: a GM's table matches an ordinary start", () => {
  same("Dead Air", o => deadAirApp("sessions", o), app => app.click('[data-tsec="cast"]'));
});

// Two tests on purpose: the turn has to come between them, and neither may wait for it itself.
let turned = false;
test("finished apps: a synchronous test leaves something for the event loop", () => { setImmediate(() => { turned = true; }); });
test("finished apps: the event loop turns between synchronous tests, so their windows can be freed", () => {
  assert.ok(turned, "no turn between tests: every app a file boots stays in memory until the file ends");
});

const TINY = `<!doctype html><title>t</title><body><p id="p"></p><script>\nwindow.a = 1; boom();\n</script><script>\ndocument.title = "ran " + window.a;\n</script></body>`;
const options = heard => () => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", e => heard.push(e.message));
  return { runScripts: "dangerously", url: "https://shadows.test/", virtualConsole };
};

test("quick start: a script that throws is reported and the next one still runs, as in a page", () => {
  const told = { quick: [], ordinary: [] };
  for (const how of ["quick", "ordinary"]) {
    const { dom, start } = startPage(TINY, options(told[how]), { ordinary: how === "ordinary" });
    assert.equal(start, how);
    assert.equal(dom.window.document.title, "ran 1", `${how}: the second script didn't run`);
    dom.window.close();
  }
  assert.equal(told.ordinary.length, 1);
  assert.match(told.ordinary[0], /boom is not defined/);
  assert.deepEqual(told.quick, told.ordinary, "the two starts report the error differently");
});

test("quick start: when it can't be done, the page starts the ordinary way and the run says so", () => {
  const said = [], heard = [];
  const { dom, start } = startPage(TINY, options(heard), { ordinary: false, quick: () => { throw new Error("no such method"); }, say: m => said.push(m) });
  assert.equal(start, "ordinary");
  assert.equal(dom.window.document.title, "ran 1");
  assert.equal(said.length, 1);
  assert.match(said[0], /quick start failed \(no such method\)/);
  dom.window.close();
});

test("quick start: it lifts every script the build writes, and refuses a page with another kind", () => {
  // Counted in index.html: the built page also has the tag's name in the source files' comments.
  const tags = readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<script\b/gi).length;
  const { page, sources } = liftScripts(buildHtml());
  assert.equal(sources.length, tags);
  assert.ok(sources.at(-1).includes("APP_VERSION"), "app.js isn't last");
  assert.ok(!/<script\b/i.test(page));
  assert.throws(() => liftScripts(`${TINY}<script type="module">1</script>`), /isn't the kind/);
  assert.throws(() => liftScripts("<p>no scripts</p>"), /no inline script/);
});

test("quick start: SHADOWS_ORDINARY_BOOT turns it off for a whole run", () => {
  for (const v of ["1", "true", "ON", " yes "]) assert.equal(quickOff({ SHADOWS_ORDINARY_BOOT: v }), true, v);
  for (const v of [undefined, "", "0", "off", "false"]) assert.equal(quickOff({ SHADOWS_ORDINARY_BOOT: v }), false, String(v));
  assert.equal(boot().start, quickOff() ? "ordinary" : "quick", "boot() doesn't follow the switch");
});

test("a named width reaches the stylesheet as well as matchMedia, and a resize moves both", () => {
  const css = "@media (min-width:1280px){a{b:c}} @media (min-width:480px) and (max-width: 767px){d{e:f}}";
  assert.equal(cssForWidth(css, 1280), "@media (min-width:0px){a{b:c}} @media (min-width:0px) and (min-width:99999px){d{e:f}}");
  assert.equal(cssForWidth(css, 767), "@media (min-width:99999px){a{b:c}} @media (min-width:0px) and (min-width:0px){d{e:f}}");
  // Every width condition the app's stylesheets write is one cssForWidth answers: min or max, in px.
  const styles = [...buildHtml().matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const left = (cssForWidth(styles, 1000).match(/@media[^{]*/g) || []).filter(q => /width/.test(q.replace(/\(min-width:(0|99999)px\)/g, "")));
  assert.deepEqual(left, [], "a width condition cssForWidth can't answer");

  const app = openSheet(lockedCharacter(), "main", { width: 1400 });
  const unpin = () => app.$("#vdrawer [data-vitals-pin]");
  const shown = () => app.window.getComputedStyle(unpin()).display !== "none";
  unpin().focus();
  assert.equal(focused(app), unpin(), "jsdom wouldn't focus it, so its stylesheet is still at 1024px");
  assert.ok(shown(), "Unpin is hidden at 1400px");
  app.resize(390);
  assert.ok(!shown(), "Unpin still shows at 390px");
});
