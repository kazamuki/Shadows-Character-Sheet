/**
 * SM1 (docs/plans/archive/smoother-for-players.md), the sheet's half: focus stays where you were, and words, names and
 * headings say what's true. Contrast and target sizes are the stylesheet's; what jsdom can see of them is pinned here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, D, lockedCharacter, openSheet, sheet, activeChar, focused, press, clickIn, search, wizCss } from "./smokekit.mjs";

const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const cond = (...ids) => ids.map(id => ({ id, notes: "" }));

test("PT44: Cancel on every Trackers form goes back to the button that opened it", () => {
  const app = sheet("trackers");
  const kinds = [...new Set(app.$$("#main [data-actopen]").map(b => b.dataset.actopen))];
  assert.ok(kinds.length >= 6, `only ${kinds} open a form on Trackers`);
  for (const k of kinds) {
    press(app, `#main [data-actopen="${k}"]`);
    press(app, "#main [data-actcancel]");
    assert.equal(focused(app).dataset.actopen, k, `Cancel on ${k} dropped focus on ${focused(app).tagName}`);
  }
  assert.deepEqual(app.errors, []);
});

test("PT44: Remove on Loadout goes to the next Remove, then the last one's section title", () => {
  const ch = lockedCharacter(), ids = D.weapons.slice(0, 3).map(w => w.id);
  ch.weapons = ids.map(id => ({ id, notes: "" }));
  const app = openSheet(ch, "loadout"), rms = () => app.$$('#main [data-lorm^="weapons|"]');
  const names = rms().map(b => b.getAttribute("aria-label"));
  assert.equal(new Set(names).size, 3, "each Remove names its weapon");
  rms()[1].focus(); clickIn(app, rms()[1]);
  assert.equal(focused(app).getAttribute("aria-label"), names[2], "the one that took its place");
  clickIn(app, focused(app));
  assert.equal(focused(app).getAttribute("aria-label"), names[0], "the last one left");
  clickIn(app, focused(app));
  assert.equal(rms().length, 0);
  assert.ok(focused(app).matches("#main .sect"), `focus is on ${focused(app).tagName}`);
  assert.deepEqual(app.errors, []);
});

test("PT36: Cancel in a confirm goes back to its button where a click doesn't focus one (Safari)", () => {
  const ch = lockedCharacter(); Engine.logSession(ch, { title: "The job", ipEarned: 4 });
  const app = openSheet(ch, "progression"), doc = app.window.document, del = app.$("#main [data-sesdel]");
  assert.equal(del.getAttribute("aria-label"), "Delete The job");
  if (doc.activeElement !== doc.body) doc.activeElement.blur();
  clickIn(app, del);   // a dispatched click moves no focus, as Safari's doesn't
  assert.ok(app.$("#modal[open]"), "no confirm opened");
  clickIn(app, app.$("#modal .modal-foot [data-modalclose]"));
  assert.equal(focused(app), del);
});

test("PT46: End encounter names the Conditions that stay with you", () => {
  const endForm = conds => {
    const ch = lockedCharacter(); ch.trackers.conditions = conds;
    const app = openSheet(ch, "main"); app.click("[data-encstart]"); app.click('#vdrawer [data-actopen="encend"]');
    return flat(app.$('[data-actpanel="encend"]'));
  };
  assert.match(endForm([]), /Nothing is running\./);
  const said = endForm(cond("bleeding"));
  assert.match(said, /Nothing to switch off\. You'll still have: Bleeding\./);
  assert.doesNotMatch(said, /Nothing is running/);
});

test("PT46: the log shows the player's own day and time, not UTC", () => {
  const app = sheet("progression"), at = new Date(2026, 0, 15, 21, 5);   // an evening: in the Americas UTC says the 16th
  assert.equal(app.window.eval(`logWhen(${JSON.stringify(at.toISOString())}, true)`), "2026-01-15 21:05");
  assert.equal(app.window.eval(`logWhen(${JSON.stringify(at.toISOString())})`), "2026-01-15");
  assert.equal(app.window.eval('logWhen("2026-01-15")'), "2026-01-15", "a day with no time is that day everywhere");
  assert.equal(app.window.eval("logWhen(null) + logWhen({}) + logWhen('nonsense')"), "[object Obnonsense");
});

test("PT46: Helpless on the strip is a filled pill, not only a colour", () => {
  const strip = conds => { const ch = lockedCharacter(); ch.trackers.conditions = conds; return openSheet(ch, "main").$('#hdrstrip [data-vpop="cond"]'); };
  const helpless = D.conditions.find(c => c.helpless).id;
  const pill = strip(cond(helpless));
  assert.ok(pill.matches(".helpless"), "not marked"); assert.match(wizCss(), /\.vpill\.helpless\{background:/); assert.match(pill.getAttribute("aria-label"), /Helpless$/);
  assert.ok(!strip(cond("bleeding")).matches(".helpless"));
});

test("PT46: Undo last action says what it undid and keeps focus", () => {
  const app = sheet("trackers");
  app.window.eval('commit("trackers", "Tried a thing", ()=>{ S.ch.trackers.luck.current = 0; })');
  app.window.eval('commit("trackers", "Tried another", ()=>{ S.ch.trackers.san.current = 1; })');
  app.click('[data-sec="progression"]');
  press(app, "button.danger[data-undolast]");
  assert.match(flat(app.$("#undotoast")), /Undone: Tried another/);
  assert.ok(focused(app).matches("[data-undolast]"), "focus left the button");
  press(app, "button.danger[data-undolast]");
  assert.match(flat(app.$("#undotoast")), /Undone: Tried a thing/);
  assert.notEqual(focused(app), app.window.document.body, "with nothing left to undo, focus goes to the page");
  assert.equal((activeChar(app).audit || []).length, 0);
});

test("PT48: every section title is a heading", () => {
  const app = sheet("loadout");
  for (const tab of ["main", "skills", "character", "trackers", "progression", "loadout"]) {
    app.click(`[data-sec="${tab}"]`);
    for (const s of app.$$("#main .sect")) assert.ok(/^H\d$/.test(s.tagName) || s.getAttribute("role") === "heading", `${tab}: "${flat(s)}" isn't a heading`);
  }
});

test("PT48: the catalog's buttons say which thing they add", () => {
  const app = sheet("loadout");
  app.click('[data-lobrowse="weapons"]');
  const adds = app.$$("[data-catadd]"), buys = app.$$("[data-catbuy]");
  assert.ok(adds.length > 5, "the catalog didn't open");
  assert.equal(new Set(adds.map(b => b.getAttribute("aria-label"))).size, adds.length);
  assert.ok(buys.every(b => /^Buy ./.test(b.getAttribute("aria-label"))));
});

test("PT45, PT47: no shadow from a closed drawer, and no faded words", () => {
  const css = wizCss();
  assert.match(css, /\.vdrawer:not\(\.open\)\{box-shadow:none\}/);
  for (const sel of [".ms.locked-ms", ".ref tr.off td", ".spell-results tr.off td", ".skstat.off"])
    assert.ok(!css.split("\n").some(l => l.startsWith(sel + "{") && /^[^}]*opacity/.test(l)), `${sel} fades its words`);
});
