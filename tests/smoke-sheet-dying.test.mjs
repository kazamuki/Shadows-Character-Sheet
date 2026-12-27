/**
 * DD1: Dying, death and coming back, in jsdom against the built single-file artifact. jsdom has no CSS or layout, so the
 * darkness, the contrast rule and the prompt's fit are `npm run phone-check`'s `dyingFloors` pass; what is here is which
 * attributes the root carries, what opens and when, where focus goes and what is said.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot, loadEngine, stored } from "./harness.mjs";
import { Engine, D, lockedCharacter, openSheet, activeChar, focused } from "./smokekit.mjs";

const C = () => D.appCopy.death;
const wait = (app, ms) => new Promise(r => app.window.setTimeout(r, ms));
const root = app => app.doc.documentElement;
const attrs = app => [root(app).getAttribute("data-dying"), root(app).getAttribute("data-dead")];
const dying = (marks, extra = []) => { const ch = lockedCharacter(); ch.trackers.damage = Engine.health(ch).total; ch.trackers.conditions = [{ id: "dying", marks }, ...extra]; return ch; };
const modal = app => app.$("#modal[open]");
const prompt = app => app.$("#modal.modal-death[open]");
const press = (app, key = "Shift") => app.doc.body.dispatchEvent(new app.window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const calm = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const marks = app => activeChar(app).trackers.conditions.find(c => c.id === "dying")?.marks;
const toast = app => { const t = app.$("#undotoast"); return t && !t.hidden ? t.textContent : ""; };
const condIndex = app => activeChar(app).trackers.conditions.findIndex(c => c.id === "dying");
const pip = (app, n) => app.click(`#main [data-condmarks="${condIndex(app)}|${n}"]`);
// The third mark, then the press that brings the prompt without waiting out the drain.
const kill = app => { pip(app, 3); assert.equal(prompt(app), null, "the prompt waits for the drain"); press(app); };
const button = (app, what) => app.$(`#modal [data-dd="${what}"]`);
const band = app => app.$("#ddback");
const said = async app => { await wait(app, 40); return app.$("#announcer")?.textContent || ""; };

test("DD1: deathState says dying and dead", () => {
  const alive = { dying: false, marks: 0, max: 0, label: "", dead: false };
  const of = conditions => Engine.deathState({ trackers: { conditions } });
  assert.deepEqual({ ...of([]) }, alive);
  assert.deepEqual({ ...Engine.deathState(null) }, alive);
  assert.deepEqual({ ...Engine.deathState({ trackers: { conditions: "x" } }) }, alive);
  for (const [n, dead] of [[0, false], [1, false], [2, false], [3, true]]) {
    const s = of([{ id: "dying", marks: n }]);
    assert.deepEqual([s.dying, s.marks, s.max, s.label, s.dead], [true, n, 3, "Death Marks", dead]);
  }
  assert.equal(of([{ id: "dying", marks: "x" }]).marks, 0);
  assert.equal(of([{ id: "dying", marks: -2 }]).marks, 0);
  assert.equal(of([{ id: "dying", marks: 99 }]).marks, 3);
  // A data file with a longer counter: dead is the counter's max, never 3.
  const five = loadEngine();
  five.D.conditions.find(c => c.id === "dying").counter.max = 5;
  assert.equal(five.Engine.deathState({ trackers: { conditions: [{ id: "dying", marks: 3 }] } }).dead, false);
  assert.equal(five.Engine.deathState({ trackers: { conditions: [{ id: "dying", marks: 5 }] } }).dead, true);
  // The Condition is found through the data, under any id.
  const renamed = loadEngine();
  renamed.D.conditions.find(c => c.id === "dying").id = "fading";
  renamed.D.damageRules.whileDying.condition = "fading";
  assert.equal(renamed.Engine.deathState({ trackers: { conditions: [{ id: "fading", marks: 3 }] } }).dead, true);
  const none = loadEngine();
  delete none.D.damageRules.whileDying;
  assert.deepEqual({ ...none.Engine.deathState({ trackers: { conditions: [{ id: "dying", marks: 3 }] } }) }, alive);
});

test("DD1: each way in darkens the sheet", () => {
  // The Condition picker.
  const picked = openSheet(lockedCharacter(), "main");
  assert.deepEqual(attrs(picked), [null, null]);
  picked.click('#main [data-vpop="condadd"]');
  picked.click('[data-condquick="dying"]');
  assert.deepEqual(attrs(picked), ["0", null]);
  assert.ok(root(picked).classList.contains("dd-beat"), "starting to die plays the heartbeat");
  assert.equal(root(picked).style.getPropertyValue("--dd-bn"), "3");
  // A pip.
  pip(picked, 1);
  assert.deepEqual(attrs(picked), ["1", null]);
  assert.equal(root(picked).style.getPropertyValue("--dd-bt"), "1.15s");
  // A hit while Dying.
  const hit = openSheet(dying(0), "trackers");
  hit.click("[data-hitopen]");
  const dmg = hit.$('#modal [data-hit="damage"]');
  dmg.value = "5"; dmg.dispatchEvent(new hit.window.Event("input", { bubbles: true }));
  hit.click("#modal [data-hitapply]");
  assert.equal(marks(hit), 1);
  assert.deepEqual(attrs(hit), ["1", null]);
  // A failed check at Turn Reset, and a Reset that adds two.
  for (const [extra, want] of [[[], "1"], [[{ id: "bleeding" }], "2"]]) {
    const app = openSheet(dying(0, extra), "trackers");
    app.click('[data-actopen="reset"]');
    const sel = app.$('[data-actpanel="reset"] [data-act="dyingCheck"]');
    sel.value = "fail"; sel.dispatchEvent(new app.window.Event("change", { bubbles: true }));
    app.click("[data-actapply]");
    assert.deepEqual(attrs(app), [want, null], `${want} mark(s)`);
    assert.deepEqual(app.errors, []);
  }
});

test("DD1: the third mark opens the prompt once", async () => {
  const app = openSheet(dying(2), "main");
  kill(app);
  assert.ok(prompt(app));
  assert.deepEqual(attrs(app), ["3", ""]);
  assert.match(modal(app).textContent, /Your story ends here/);
  app.click('#modal [data-dd="look"]');
  assert.equal(modal(app), null);
  // Not on a tab change, a later commit, a reload or an import.
  app.click('[data-sec="trackers"]'); app.click('[data-sec="main"]');
  app.click('[data-sec="trackers"]'); app.click("[data-dmg='-1']");
  press(app); await wait(app, 30);
  assert.equal(modal(app), null, "a tab change or a later commit opened it again");
  const ch = activeChar(app);
  const reload = openSheet(ch, "main");
  await wait(reload, 30);
  assert.equal(modal(reload), null);
  assert.deepEqual(attrs(reload), ["3", ""]);
  // From one mark to dead in one Reset.
  const two = openSheet(dying(1, [{ id: "bleeding" }]), "trackers");
  two.click('[data-actopen="reset"]');
  const sel = two.$('[data-actpanel="reset"] [data-act="dyingCheck"]');
  sel.value = "fail"; sel.dispatchEvent(new two.window.Event("change", { bubbles: true }));
  two.click("[data-actapply]");
  press(two);
  assert.ok(prompt(two), "two marks at once didn't open it");
  // A hit that lands the third mark, from inside Take a hit.
  const hit = openSheet(dying(2), "trackers");
  hit.click("[data-hitopen]");
  const dmg = hit.$('#modal [data-hit="damage"]');
  dmg.value = "5"; dmg.dispatchEvent(new hit.window.Event("input", { bubbles: true }));
  hit.click("#modal [data-hitapply]");
  assert.equal(toast(hit), "");
  press(hit);
  assert.ok(prompt(hit), "a hit didn't open it");
  assert.ok(button(hit, "undo"));
  assert.deepEqual(app.errors, []);
  assert.deepEqual(two.errors, []);
  assert.deepEqual(hit.errors, []);
});

test("DD1: the prompt waits out the drain, and for another dialog", async () => {
  const app = openSheet(dying(2), "main");
  pip(app, 3);
  assert.ok(root(app).classList.contains("dd-drain"));
  // The press that brings it does nothing else.
  app.click('[data-sec="trackers"]');
  assert.ok(prompt(app));
  assert.equal(app.window.eval("S.section"), "main");
  // Another dialog is up: the prompt waits for it to close.
  const waits = openSheet(dying(2), "main");
  pip(waits, 3);
  waits.window.eval("openModal({ title:'Other', html:'<p>x</p>' })");
  press(waits);                                   // the dialog's own press
  await wait(waits, 2400);
  assert.equal(prompt(waits), null);
  waits.click("#modal .modal-x");
  await wait(waits, 30);
  assert.ok(prompt(waits), "it didn't follow the other dialog");
  // Home first: the timer finds nobody to tell.
  const gone = openSheet(dying(2), "main");
  pip(gone, 3);
  gone.window.eval("goHome()");
  await wait(gone, 2400);
  assert.equal(modal(gone), null);
  assert.deepEqual(app.errors, []);
});

test("DD1: each button does its job, and focus lands where §9 says", () => {
  for (const how of ["look", "escape", "backdrop"]) {
    const app = openSheet(dying(2), "main");
    kill(app);
    assert.equal(focused(app), button(app, "look"), "focus starts on the first button");
    if (how === "look") app.click('#modal [data-dd="look"]');
    else if (how === "escape") modal(app).dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    else app.click("#modal");
    assert.equal(modal(app), null);
    assert.equal(focused(app), app.$("#main [data-whatnow]"), how);
    assert.match(app.$("#main .cond-alert").textContent, /DEAD\. Three Death Marks\./);
    assert.match(app.$("#main").textContent, /Who you were\./);
    assert.equal(app.$("#main .at-max"), null, "the alert says it");
  }
  // Where there's no alert, the tab's heading.
  const skills = openSheet(dying(2), "main");
  kill(skills);
  skills.window.eval("S.section='skills'; renderMain()");
  skills.click('#modal [data-dd="look"]');
  assert.equal(focused(skills), skills.$("#main h1"));
  // Home.
  const home = openSheet(dying(2), "main");
  kill(home);
  home.click('#modal [data-dd="home"]');
  assert.equal(home.window.eval("S.screen"), "home");
  assert.deepEqual(attrs(home), [null, null]);
  // New character: the dead one stays on Home.
  const fresh = openSheet(dying(2), "main");
  kill(fresh);
  fresh.click('#modal [data-dd="new"]');
  assert.equal(fresh.window.eval("S.screen"), "wizard");
  assert.deepEqual(attrs(fresh), [null, null]);
  fresh.window.eval("goHome()");
  assert.equal(fresh.$$("#main [data-card]").length, 1);
  assert.match(fresh.$("#main .roster-card").textContent, /Dead/);
});

test("DD1: with an encounter open, looking around lands in the panel", () => {
  const app = openSheet(dying(2), "main");
  app.click("[data-encstart]");
  assert.ok(app.$("#vdrawer [data-encpanel]"));
  app.click(`#vdrawer [data-condmarks="${condIndex(app)}|3"]`);
  press(app);
  app.click('#modal [data-dd="look"]');
  assert.equal(focused(app), app.$("#vdrawer [data-whatnow]"), "after the kill");
  app.click("#vdrawer [data-whatnow]");
  modal(app).dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  assert.equal(modal(app), null);
  assert.equal(focused(app), app.$("#vdrawer [data-whatnow]"), "from the panel's What now?");
  assert.deepEqual(app.errors, []);
});

test("DD1: Undo from the prompt gives two marks, and no band", () => {
  const app = openSheet(dying(2), "main");
  const before = activeChar(app);
  kill(app);
  app.click('#modal [data-dd="undo"]');
  const after = activeChar(app);
  assert.equal(marks(app), 2);
  assert.deepEqual([after.trackers, after.audit.length], [before.trackers, before.audit?.length || 0]);
  assert.deepEqual(attrs(app), ["2", null]);
  assert.equal(band(app), null);
  assert.match(toast(app), /Undone:/);
  assert.deepEqual(app.errors, []);
});

test("DD1: the killing commit raises no toast, and the one before it does", () => {
  const app = openSheet(dying(1), "main");
  pip(app, 2);
  assert.match(toast(app), /Death Marks → 2/);
  pip(app, 3);
  assert.equal(toast(app), "", "a toast beside the prompt");
});

test("DD1: What now? after another change has no Undo", () => {
  const app = openSheet(dying(2), "main");
  kill(app);
  app.click('#modal [data-dd="look"]');
  app.click("#main [data-whatnow]");
  assert.ok(button(app, "undo"), "the newest entry is still the one that killed them");
  app.click('#modal [data-dd="look"]');
  app.click('[data-sec="trackers"]'); app.click("[data-dmg='-1']");
  app.click('[data-sec="main"]');
  app.click("#main [data-whatnow]");
  assert.equal(button(app, "undo"), null);
  assert.match(modal(app).textContent, /Died /, "the date is still the mark's");
});

test("DD1: the prompt's record", () => {
  const ch = dying(2);
  ch.sessions = [{ date: "2026-10-01", title: "Night", ipEarned: 0, milestonePoint: false, notes: "" }];
  const app = openSheet(ch, "main");
  kill(app);
  assert.match(modal(app).textContent, /Survived 1 session\./);
  assert.match(modal(app).textContent, new RegExp(app.window.eval("Engine.tagNumber(S.ch)")));
  // No sessions and a log that no longer has the raise: both lines are left out.
  const bare = openSheet(dying(3), "main");
  bare.click("#main [data-whatnow]");
  assert.doesNotMatch(modal(bare).textContent, /Survived|Died/);
  assert.equal(button(bare, "undo"), null);
});

test("DD1: coming back plays from the ✕ and a Nanomed Kit, with the right line", async () => {
  for (const n of [0, 1, 2, 3]) {
    const app = openSheet(dying(n), "main");
    app.click('#main [data-condrm="0"]');
    assert.ok(band(app), `${n} marks: no band`);
    assert.equal(band(app).querySelector("b").textContent, "Not tonight.");
    assert.equal(band(app).querySelector("span").textContent, C().recovery[n]);
    assert.ok(root(app).classList.contains("dd-rise"));
    assert.equal(await said(app), `Not tonight. ${C().recovery[n]}`);
    assert.deepEqual(attrs(app), [null, null]);
    press(app);
    assert.ok(!band(app) || band(app).classList.contains("out"), "a key didn't send it away");
  }
  const ch = dying(2);
  Engine.addLoadout(ch, "gear", "nanomed-kit");
  const kit = openSheet(ch, "trackers");
  kit.click('#main [data-actopen="nanomed"]'); kit.click("#main [data-actapply]");
  assert.ok(band(kit), "no band from a Nanomed Kit");
  // Not from the toast's Undo, the Activity Log's, or a mark lowered.
  const undo = openSheet(dying(1), "main");
  undo.click('#main [data-condrm="0"]'); press(undo);
  undo.click("[data-toastundo]");
  assert.deepEqual(attrs(undo), ["1", null]);
  assert.equal(band(undo), null);
  const lower = openSheet(dying(2), "main");
  pip(lower, 1);
  assert.equal(band(lower), null);
  assert.ok(!root(lower).classList.contains("dd-beat"), "a mark lowered isn't a heartbeat");
  assert.match(await said(lower), /Death Marks: 1 of 3/);
  // Undoing the start of Dying ends it, and that's a correction too: no band from either Undo.
  for (const how of ["toast", "log"]) {
    const app = openSheet(lockedCharacter(), "main");
    app.click('#main [data-vpop="condadd"]'); app.click('[data-condquick="dying"]');
    if (how === "toast") app.click("[data-toastundo]");
    else { app.click('[data-sec="progression"]'); app.click("[data-undolast]"); }
    assert.deepEqual(attrs(app), [null, null], how);
    assert.equal(band(app), null, `the ${how} Undo played the band`);
  }
  const logged = openSheet(dying(1), "main");
  logged.click('#main [data-condrm="0"]'); press(logged);
  logged.click('[data-sec="progression"]');
  logged.click("[data-undolast]");
  assert.deepEqual(attrs(logged), ["1", null]);
  assert.equal(band(logged), null);
  assert.ok(!root(logged).classList.contains("dd-beat"));
});

test("DD1: nothing leaks to Home, the wizard, a table or another character", () => {
  for (const go of ["goHome()", "goHome(); startNewCharacter()", "S.screen='wizard'; update()"]) {
    const app = openSheet(dying(3), "main");
    assert.deepEqual(attrs(app), ["3", ""]);
    app.window.eval(go);
    assert.deepEqual(attrs(app), [null, null], go);
  }
  const other = openSheet(dying(3), "main");
  other.window.eval("goHome(); S={screen:'sheet', ch:Engine.newCharacter(), step:0, maxReached:7, section:'main', admin:false}; S.ch.creation.locked=true; renderMain()");
  assert.deepEqual(attrs(other), [null, null]);
  const table = openSheet(dying(3), "main");
  table.window.eval("goHome()");
  table.window.eval("openTable(Engine.newTable('T'))");
  assert.equal(table.window.eval("S.screen"), "table");
  assert.deepEqual(attrs(table), [null, null]);
});

test("DD1: a GM's seat page and print show neither", () => {
  const ch = dying(3);
  const app = openSheet(ch, "main");
  const html = app.window.renderPrintView(app.window.eval("S.ch"));
  assert.doesNotMatch(html, /data-whatnow|Who you were/);
  // A seat's read-only sheet is drawn on a table screen, with a dead copy on it.
  app.window.eval("window.__dead=S.ch; goHome()");
  app.window.eval("openTable(Engine.newTable('T'))");
  app.window.eval("S.ch=window.__dead; renderMain()");
  assert.deepEqual(attrs(app), [null, null]);
  assert.equal(app.window.eval("Engine.deathState(window.__dead).dead"), true);
  assert.doesNotMatch(app.window.eval("conditionsHtml(window.__dead, {})"), /data-whatnow/, "a seat's Conditions are as they were");
});

test("DD1: a dead character's card says Dead, and a dying one's doesn't", () => {
  for (const [n, dead] of [[2, false], [3, true]]) {
    const app = openSheet(dying(n), "main");
    app.window.eval("goHome()");
    const card = app.$("#main .roster-card");
    assert.equal(card.classList.contains("dead"), dead);
    assert.equal(card.querySelector(".roster-where").textContent, dead ? "Dead" : "Sheet · Main");
    assert.ok(card.querySelector("[data-open]") && card.querySelector("[data-remove]"), "its buttons are unchanged");
  }
});

test("DD1: reduced motion has every state and word, and no beat", async () => {
  const app = openSheet(dying(1), "main");
  calm(app);
  pip(app, 2);
  assert.deepEqual(attrs(app), ["2", null]);
  assert.ok(!root(app).classList.contains("dd-beat"));
  assert.match(await said(app), /Death Marks: 2 of 3/);
  pip(app, 3);
  assert.ok(!root(app).classList.contains("dd-drain"));
  await wait(app, 30);
  assert.ok(prompt(app), "the prompt opens at once");
  app.click('#modal [data-dd="look"]');
  app.click('#main [data-condrm="0"]');
  assert.ok(band(app) && !band(app).classList.contains("play"));
  assert.ok(!root(app).classList.contains("dd-rise"));
  assert.equal(band(app).querySelector("span").textContent, C().recovery[3]);
  assert.deepEqual(app.errors, []);
});

test("DD1: nothing in it loops", () => {
  const css = readFileSync("src/styles/shadows.css", "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*animation[^{}]*)\}/g)].filter(m => /\.dd-|dd[A-Z]/.test(m[1] + m[2]));
  assert.ok(rules.length >= 8, "the DD1 rules weren't found");
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /infinite/, sel.trim());
  assert.doesNotMatch(readFileSync("src/ui/sheet.js", "utf8"), /--dd-bn"\s*,\s*"infinite"/);
});

test("DD1: the character file is the same before and after the prompt, looking around and the band", () => {
  const app = openSheet(dying(3), "main");
  const before = JSON.stringify(activeChar(app));
  app.click("#main [data-whatnow]");
  app.click('#modal [data-dd="look"]');
  app.click('[data-sec="trackers"]'); app.click('[data-sec="main"]');
  assert.equal(JSON.stringify(activeChar(app)), before);
  app.click('#main [data-condrm="0"]');
  const gone = JSON.stringify(activeChar(app));
  press(app);
  assert.equal(JSON.stringify(activeChar(app)), gone);
  assert.doesNotMatch(gone, /"dead"/);
});

test("DD1: the layers stay out of the way", () => {
  const app = openSheet(dying(2), "main");
  const layers = app.$$(".dd-layer");
  assert.equal(layers.length, 6);
  for (const l of layers) assert.equal(l.getAttribute("aria-hidden"), "true");
  const css = readFileSync("src/styles/shadows.css", "utf8");
  assert.match(css, /\.dd-layer\{[^}]*pointer-events:none/);
  assert.match(readFileSync("src/styles/print.css", "utf8"), /\.dd-layer, \.dd-back\{ display:none \}/);
});

test("DD1: the layers' brighter words are screen only", () => {
  const css = readFileSync("src/styles/shadows.css", "utf8");
  const at = css.indexOf("@media screen{", css.indexOf("Dying, death and coming back"));
  assert.ok(at > 0 && at < css.indexOf("--dim:#C6CDE0"), "the bright words would reach print");
});
