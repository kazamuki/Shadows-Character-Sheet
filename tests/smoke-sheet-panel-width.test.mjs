/**
 * EN7: the pinned panel's width, in jsdom against the built single-file artifact. The edge shows only while the panel is a column on
 * screen, keys and a double-click set the width, the sheet keeps 840px, and a bad stored value reads as 300. jsdom has no layout:
 * where things end up on screen is `npm run phone-check`'s.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { lockedCharacter, openSheet, sheetHome, GM_ON, onStep, runTable } from "./smokekit.mjs";

const KEY = "shadows.ui.vitalsWidth";
const PIN = "shadows.ui.vitalsPinned";

// jsdom's window is 1024px whatever matchMedia says, so the window's width is set beside it.
function open({ width = 1300, stored = null, section = "main", pin = null } = {}) {
  const storage = {};
  if (stored != null) storage[KEY] = stored;
  if (pin) storage[PIN] = pin;
  const app = openSheet(lockedCharacter(), section, { width, storage });
  setWindow(app, width);
  return app;
}
function setWindow(app, width) {
  Object.defineProperty(app.window, "innerWidth", { value: width, configurable: true });
  app.window.dispatchEvent(new app.window.Event("resize"));
}
const edge = app => app.$("#vsplit");
const shownEdge = app => !!edge(app) && !edge(app).hidden;
const width = app => app.window.document.documentElement.style.getPropertyValue("--pin-w");
const stored = app => app.window.localStorage.getItem(KEY);
const key = (app, k) => edge(app).dispatchEvent(new app.window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const dbl = app => edge(app).dispatchEvent(new app.window.MouseEvent("dblclick", { bubbles: true }));

test("EN7 1: the edge shows only while the panel is a column", () => {
  const app = open();
  assert.equal(shownEdge(app), true, "no edge beside the pinned column");
  assert.equal(edge(app).getAttribute("role"), "separator");
  assert.equal(edge(app).getAttribute("aria-label"), "Panel width");
  assert.equal(edge(app).tabIndex, 0, "the edge isn't in the Tab order");
  assert.equal(edge(app).getAttribute("aria-valuemin"), "300");
  assert.equal(edge(app).getAttribute("aria-valuenow"), "300");
  assert.equal(edge(app).getAttribute("aria-valuemax"), "460");
  const dr = app.$("#vdrawer");
  assert.ok(edge(app).compareDocumentPosition(dr) & app.window.Node.DOCUMENT_POSITION_FOLLOWING, "the edge should come before the panel");

  assert.equal(shownEdge(open({ pin: "unpinned" })), false, "an edge beside an unpinned flyout");
  assert.equal(shownEdge(open({ width: 900 })), false, "an edge below 1280px");

  app.click("[data-shelp]");
  assert.equal(shownEdge(app), false, "an edge with Help's column in the panel's place");
  app.click("[data-help-close]");
  assert.equal(shownEdge(app), true, "no edge once Help closed");

  sheetHome(app);
  assert.equal(shownEdge(app), false, "an edge on Home");

  const wiz = onStep("professional", "street", "stats", () => {}, {}, { width: 1300 });
  assert.equal(shownEdge(wiz), false, "an edge in the wizard");

  const table = boot({ width: 1300, storage: { ...GM_ON } });
  runTable(table, "Dead Air", { stay: true });
  assert.equal(table.window.eval("S.screen"), "table");
  assert.equal(shownEdge(table), false, "an edge at a GM's table");
  assert.deepEqual(app.errors, []);
});

test("EN7 2: keys set the width, and it's remembered", () => {
  const app = open({ width: 1920 });
  key(app, "ArrowLeft");
  assert.equal(width(app), "320px");
  assert.equal(stored(app), "320");
  key(app, "ArrowRight");
  assert.equal(width(app), "300px");
  key(app, "End");
  assert.equal(width(app), "720px", "End is the widest that fits");
  key(app, "Home");
  assert.equal(width(app), "300px");
  key(app, "End");
  dbl(app);
  assert.equal(width(app), "300px", "a double-click goes back to 300");
  assert.equal(stored(app), "300");
  key(app, "ArrowLeft"); key(app, "ArrowLeft");
  const again = open({ width: 1920, stored: stored(app) });
  assert.equal(width(again), "340px", "a reload forgot the width");
  assert.deepEqual(app.errors.concat(again.errors), []);
});

test("EN7 3: the sheet keeps 840px", () => {
  const app = open({ width: 1280, stored: "600" });
  assert.equal(width(app), "440px");
  assert.equal(edge(app).getAttribute("aria-valuemax"), "440");
  assert.equal(stored(app), "600", "a narrow window changed what's stored");
  setWindow(app, 1440);
  assert.equal(width(app), "600px", "the width didn't come back with the window");
  setWindow(app, 1280);
  key(app, "End");
  key(app, "ArrowLeft");
  assert.equal(stored(app), "600", "a key that changes nothing on screen stored the narrowed width");
  key(app, "ArrowRight");
  assert.equal(stored(app), "420");
  assert.deepEqual(app.errors, []);
});

test("EN7 4: a bad stored width is 300", () => {
  for (const bad of ["", "abc", "-5", "99999", "NaN", "299", "721", "400.5", "0x190"]) {
    const app = open({ width: 1920, stored: bad });
    assert.equal(width(app), "300px", `stored ${JSON.stringify(bad)}`);
    assert.deepEqual(app.errors, []);
  }
  // A browser that refuses storage still resizes, until the page closes.
  const app = open({ width: 1920 });
  const P = app.window.Storage.prototype;
  P.getItem = () => { throw new Error("denied"); };
  P.setItem = () => { throw new Error("denied"); };
  setWindow(app, 1920);
  assert.equal(width(app), "300px");
  key(app, "ArrowLeft");
  assert.equal(width(app), "320px");
  setWindow(app, 1900);
  assert.equal(width(app), "320px", "the width was lost with storage refusing");
  assert.deepEqual(app.errors, []);
});

test("EN7 3b: a redraw or a window resize in the middle of a drag keeps the drag's width", () => {
  const app = open({ width: 1920 });
  edge(app).setPointerCapture = () => {};   // jsdom has no real pointer to capture
  const at = (type, x) => edge(app).dispatchEvent(new app.window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x }));
  at("pointerdown", 1620); at("pointermove", 1464);
  assert.equal(width(app), "456px");
  app.window.eval("renderMain()");
  assert.equal(width(app), "456px", "a redraw snapped the panel back");
  setWindow(app, 1900);
  assert.equal(width(app), "456px", "a window resize snapped the panel back");
  assert.equal(stored(app), null, "stored before the release");
  at("pointerup", 1464);
  assert.equal(stored(app), "456");
  app.window.eval("renderMain()");
  assert.equal(width(app), "456px");
  assert.deepEqual(app.errors, []);
});
