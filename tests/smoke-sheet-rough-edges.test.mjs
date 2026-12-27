/**
 * SM1 (docs/plans/archive/smoother-for-players.md), the sheet's half: focus stays where you were, and words, names and
 * headings say what's true. Contrast and target sizes are the stylesheet's; what jsdom can see of them is pinned here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Engine, D, lockedCharacter, openSheet, sheet, activeChar, focused, press, clickIn, search, wizCss, pickFromCatalog, castFixture } from "./smokekit.mjs";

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

// ── CF1: What the critiques found ────────────────────────────────────
const cfIds = app => Array.from(app.$$("#modal [data-catadd]"), b => b.dataset.catadd).sort();
const cfSearch = (app, q) => { const box = app.$("#modal [data-catq]"); box.value = q; box.dispatchEvent(new app.window.Event("input", { bubbles: true })); return cfIds(app); };
const cfSet = (app, sel, v) => { const el = app.$(sel); el.value = v; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

test("CF1: pistol finds the pistols", () => {
  const app = sheet("loadout");
  app.click('[data-lobrowse="weapons"]');
  const all = cfIds(app);
  const inCats = (...c) => Array.from(D.weapons.filter(w => c.includes(w.category)), w => w.id).sort();
  assert.deepEqual(cfSearch(app, "pistol"), inCats("handguns", "beamSidearms"));
  assert.deepEqual(cfSearch(app, "shotgun"), inCats("shotguns"));
  assert.deepEqual(cfSearch(app, ""), all);
  // A word matches from its start: "un" is inside "gun", so it finds only what it found before words.
  const withWords = cfSearch(app, "un");
  for (const c of app.window.SHADOWS_DATA.weaponCategories) delete c.searchWords;
  assert.deepEqual(withWords, cfSearch(app, "un"));
  assert.deepEqual(app.errors, []);
});

test("CF1: every toast wraps", () => {
  const app = sheet("loadout");
  const wrapped = why => assert.ok(app.$("#undotoast .toast-msg.wrap"), `${why}: ${app.$("#undotoast").innerHTML}`);
  clickIn(app, pickFromCatalog(app, "weapons", "cheapshot"));
  app.click("#modal [data-modalclose]");
  app.click("[data-fire]");
  wrapped("a shot"); app.click("[data-toastundo]"); wrapped("its Undone");
  app.click('[data-sec="trackers"]');
  cfSet(app, "#main [data-dmgset]", "3");
  wrapped("a typed damage total"); app.click("[data-toastundo]"); wrapped("its Undone");
  app.window.eval(`showTableNote("Nothing to undo.")`);
  wrapped("a table note");
  const rules = wizCss().split("\n").filter(l => /^\.toast[^{]*toast-msg/.test(l));
  assert.ok(rules.length && !rules.some(l => /ellipsis|nowrap/.test(l)), rules.join("\n"));
  assert.deepEqual(app.errors, []);
});

test("CF1: the damage and SAN boxes have a visible label, in the popover and on Trackers", () => {
  const app = sheet("trackers");
  const labelled = (root, attr, words) => {
    const box = app.$(`${root} [${attr}]`), label = box && box.closest("label");
    assert.ok(label, `${root} [${attr}] has no label`);
    assert.equal(flat(label), words);
    assert.equal(box.getAttribute("aria-label"), null);
    assert.equal(box.getAttribute("title"), null);
  };
  labelled("#main", "data-dmgset", "Damage taken");
  labelled("#main", "data-sanset", "SAN lost");
  app.click('[data-sec="main"]');
  app.click('#main [data-vpop="hp"]'); labelled("#vpop", "data-dmgset", "Damage taken");
  app.click('#main [data-vpop="san"]'); labelled("#vpop", "data-sanset", "SAN lost");
  assert.deepEqual(app.errors, []);
});

// A clock the test moves: the app's setTimeout and clearTimeout are swapped for these once it has booted.
function cfClock(app) {
  const w = app.window, timers = new Map(); let now = 0, n = 0;
  w.setTimeout = (fn, ms) => { timers.set(++n, { at: now + (ms || 0), fn }); return n; };
  w.clearTimeout = id => { timers.delete(id); };
  return ms => {
    const end = now + ms;
    for (;;) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]); now = next[1].at; next[1].fn();
    }
    now = end;
  };
}
const cfPointer = (app, type, pointerType = "mouse") => {
  const e = new app.window.Event(type); Object.defineProperty(e, "pointerType", { value: pointerType });
  app.$("#undotoast").dispatchEvent(e);
};

test("CF1: a toast waits for the mouse and the keyboard", () => {
  // One place sets the toast's timer, so no painter can lose a hold (a note has no button, so only the source can say this for it).
  assert.equal((readFileSync(new URL("../src/ui/shared.js", import.meta.url), "utf8").match(/setTimeout\(hideUndoToast/g) || []).length, 1);
  const app = sheet("main"), run = cfClock(app);
  const toast = () => app.$("#undotoast"), up = () => !toast().hidden;
  const hurt = '#main .vital-verbs [data-dmg="1"]';
  const act = () => app.click(hurt);
  const away = () => { app.$(hurt).focus(); run(0); };
  const undoBtn = () => app.$("#undotoast [data-toastundo]");
  const fresh = () => { app.window.eval("hideUndoToast()"); act(); assert.ok(up()); };

  fresh(); run(5999); assert.ok(up()); run(2); assert.ok(!up(), "left alone, six seconds");

  fresh(); cfPointer(app, "pointerenter"); run(60000); assert.ok(up(), "the mouse holds it");
  cfPointer(app, "pointerleave"); run(5999); assert.ok(up(), "its full time again"); run(2); assert.ok(!up());

  fresh(); undoBtn().focus(); run(60000); assert.ok(up(), "focus holds it");
  away(); run(5999); assert.ok(up()); run(2); assert.ok(!up(), "focus left");

  fresh(); undoBtn().focus(); cfPointer(app, "pointerenter"); cfPointer(app, "pointerleave"); run(60000); assert.ok(up(), "focus still holds");
  cfPointer(app, "pointerenter"); away(); run(60000); assert.ok(up(), "the mouse still holds");
  cfPointer(app, "pointerleave"); run(6001); assert.ok(!up(), "both left");

  fresh(); cfPointer(app, "pointerenter"); act(); run(60000); assert.ok(up(), "a new action while the mouse rests on it");
  app.window.eval(`notice("A refusal.")`); run(60000); assert.ok(up(), "a notice keeps the hold");
  app.window.eval(`paintTableToast("A table press.", {}, {}, false)`); run(60000); assert.ok(up(), "a table press keeps the hold");

  fresh(); cfPointer(app, "pointerenter"); undoBtn().click(); assert.match(toast().textContent, /Undone:/);
  run(2499); assert.ok(up()); run(2); assert.ok(!up(), "Undone isn't held");
  act(); run(6001); assert.ok(!up(), "closing forgot the hold");

  fresh(); cfPointer(app, "pointerenter", "touch"); run(6001); assert.ok(!up(), "a touch doesn't hold one");

  app.window.eval(`showTableNote("Nothing to undo.")`); cfPointer(app, "pointerenter"); run(2501); assert.ok(!up(), "no button, no hold");

  fresh(); cfPointer(app, "pointerenter");
  app.window.eval(`openModal({ title:"X", html:"<p>x</p>" }); undoToastEl();`);
  run(6001); assert.ok(!up(), "moving into a dialog forgets the hold");
  app.window.eval("closeModal()");
  fresh(); app.window.eval(`openModal({ title:"X", html:"<p>x</p>" }); undoToastEl();`);
  cfPointer(app, "pointerenter"); app.window.eval("closeModal()");
  run(6001); assert.ok(!up(), "moving out of one too");
  assert.deepEqual(app.errors, []);
});

test("CF1: the open tab is aria-current, on every tab, and one only", () => {
  const app = sheet("main");
  app.click("[data-menu-toggle]"); app.click("[data-admin]");
  const tabs = () => app.$$("#topnav [data-sec]");
  // Admin is a page with no tab of its own, so on it nothing is marked.
  assert.ok(app.$("[data-admin-exit]"), "admin mode didn't open its page");
  assert.equal(tabs().filter(b => b.hasAttribute("aria-current")).length, 0);
  for (const id of tabs().map(b => b.dataset.sec)) {
    app.click(`#topnav [data-sec="${id}"]`);
    const current = tabs().filter(b => b.hasAttribute("aria-current"));
    assert.deepEqual(current.map(b => [b.dataset.sec, b.getAttribute("aria-current")]), [[id, "page"]]);
  }
  assert.deepEqual(app.errors, []);
});

test("CF1: no two Master buttons share a name", () => {
  const ch = castFixture(["everlight", "firebolt"], 3);
  ch.archetypeChoices.disciplines = { evocation: 3, enchantment: 1 };
  ch.progression.ip.log.push({ date: "2026-01-01T00:00:00.000Z", kind: "grant", amount: 500, note: "" });
  const app = openSheet(ch, "character");
  const names = app.$$("#main [data-spellmaster]").map(b => {
    const n = b.getAttribute("aria-label") || flat(b);
    const spell = D.spells.find(x => x.id === b.dataset.spellmaster).name;
    assert.equal(n, `${flat(b)}: ${spell}`);
    return n;
  });
  assert.ok(names.length > 1, "fewer than two Master buttons to compare");
  assert.equal(new Set(names).size, names.length, names.join(" | "));
  assert.deepEqual(app.errors, []);
});

test("CF1: a search word's plural finds the weapons of its categories", () => {
  const app = sheet("loadout");
  app.click('[data-lobrowse="weapons"]');
  const cats = D.weaponCategories.filter(c => c.searchWords);
  for (const w of new Set(cats.flatMap(c => Array.from(c.searchWords)))) {
    const found = cfSearch(app, `${w}s`), held = cats.filter(c => c.searchWords.includes(w)).map(c => c.id);
    for (const x of D.weapons.filter(x => held.includes(x.category))) assert.ok(found.includes(x.id), `"${w}s" doesn't find ${x.id}`);
  }
  for (const w of ["gun", "pistol"]) assert.deepEqual(cfSearch(app, `${w}s`), cfSearch(app, w), w);
  assert.deepEqual(app.errors, []);
});
