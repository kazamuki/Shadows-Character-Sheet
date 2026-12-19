/**
 * CH3 (Decisions 349, 350): running chrome, in jsdom against the built single-file artifact. Main's Chrome card and its popover,
 * Turn Reset's bill, Loadout's Calibrated in Downtime and What it gives. The engine's numbers are pinned in engine.test.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, lockedCharacter, openSheet, activeChar, focused } from "./smokekit.mjs";

// The engine's example character: a locked Professional with INT 7, BOD 8, COOL 7 (TOL 5), a Class II NCI and three custom parts:
// Reflex Booster 3, Optic Suite 2 doubled to 4 (it gives +2 to Awareness checks while on), Laz Cannon 2 a use.
function chromeCharacter({ spec = [], parts = true } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.archetypeChoices.specialization = spec;
  ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  assert.equal(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok, true);
  if (!parts) return ch;
  const b = Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 });
  ch.cyberware.find(r => r.rid === b.rid).integrating = 0;
  Engine.installCyberware(ch, { category: "implant", name: "Optic Suite", location: "head", energy: 2, grants: [{ type: "checkMod", skills: ["awareness"], amount: 2 }] });
  const fr = Engine.installCyberware(ch, { category: "frame", name: "Arm", location: "arm", side: "left", modSlots: 2 });
  Engine.installCyberware(ch, { category: "mod", name: "Laz Cannon", frame: fr.rid, modSlots: 1, energy: 2, draws: "use" });
  return ch;
}
const rid = (app, name) => activeChar(app).cyberware.find(r => r.name === name).rid;
const card = app => app.$('#main [data-vpop="chrome"]');
const pop = app => app.$("#vpop");
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const undo = app => app.click("[data-toastundo]");
// CH4 (Decision 353): the Chrome card carries TOL as its meta; the strip's pill is TOL's own.
const tolCard = app => flat(card(app));
const tolPill = app => flat(app.$("header.top [data-vstrip] .vpill.tol"));

test("CH3 16: Main's Chrome card stands in TOL's place, and Switch on moves the draw, not TOL", () => {
  const app = openSheet(chromeCharacter(), "main");
  const cards = app.$$("#main .cond-grid > .cond").map(c => c.dataset.vpop);
  assert.ok(cards.indexOf("chrome") > cards.indexOf("luck") && cards.indexOf("tol") === -1, cards.join(" "));
  assert.match(flat(card(app)), /Chrome\s*0\s*\/5\s*TOL 5\/5/);
  app.click('#main [data-vpop="chrome"]');
  assert.match(flat(pop(app)), /Draw 0 \/ 5/);
  assert.doesNotMatch(app.$("#main").textContent + pop(app).textContent, /I've acted|You've acted|didn't act/);
  const booster = rid(app, "Reflex Booster");
  app.click(`#vpop [data-chromesw="${booster}|on"]`);
  assert.match(flat(pop(app)), /Draw 3 \/ 5/);
  assert.match(tolCard(app), /TOL 5\/5/, "TOL didn't move");
  assert.equal(last(app).label, "Reflex Booster on");
  assert.equal(focused(app), app.$(`#vpop [data-chromesw="${booster}|off"]`), "focus stays on the same part's button, now Switch off");
  assert.match(flat(card(app)), /3\s*\/5/);
  undo(app);
  assert.deepEqual(JSON.parse(JSON.stringify(activeChar(app).trackers.chrome)), { on: [], billed: [], uses: {}, aux: false, auxTH: 0, emsSpent: 0, timers: [] });
  assert.match(flat(pop(app)), /Draw 0 \/ 5/);
  assert.deepEqual(app.errors, []);
});

test("CH3 17: the popover's Turn Reset opens the same panel, which bills chrome, and all four TOL twins agree", () => {
  const app = openSheet(chromeCharacter(), "main");
  app.click('#main [data-vpop="chrome"]');
  for (const n of ["Reflex Booster", "Optic Suite"]) app.click(`#vpop [data-chromesw="${rid(app, n)}|on"]`);
  assert.match(flat(pop(app)), /Draw 7 \/ 5\s*2 Exhaustion at Turn Reset/);
  assert.ok(card(app).classList.contains("danger"), "the card goes to danger when over");
  assert.match(flat(card(app)), /2 over/);
  app.click("#vpop [data-popreset]");
  const panel = app.$('[data-actpanel="reset"]');
  assert.match(panel.textContent, /Chrome drew 7 of 5: 2 Exhaustion\. TOL 5 → 3\./);
  assert.equal(panel.querySelector('input[type="checkbox"]'), null, "no tick on the panel");
  assert.equal(app.$("[data-actapply]").disabled, false);
  app.click("[data-actapply]");
  assert.equal(last(app).label, "Turn Reset: chrome drew 7 of 5, 2 Exhaustion");
  assert.equal(Engine.tolLeft(activeChar(app)).left, 3);
  app.click('[data-sec="main"]');
  assert.match(tolCard(app), /TOL 3\/5/, "Main's Chrome card's meta");
  assert.match(tolPill(app), /TOL\s*3/, "the strip's pill");
  app.click('header.top [data-vstrip] [data-vpop="tol"]');
  assert.match(flat(pop(app)), /3 \/ 5/, "the popover");
  app.click('[data-sec="trackers"]');
  assert.match(flat(app.$("#main")), /Tolerance[\s\S]*3/, "Trackers' Tolerance");
  undo(app);
  assert.equal(Engine.tolLeft(activeChar(app)).left, 5, "one Undo takes the whole Reset back");
  assert.equal(activeChar(app).trackers.chrome.on.length, 2);
  assert.deepEqual(app.errors, []);
});

test("CH3 17b: a carried part switches off free, a Use closes the window, Undo takes a mistaken switch-on back, and the last rounds are listed", () => {
  const app = openSheet(chromeCharacter({ spec: ["enforcer"] }), "main");
  app.click('#main [data-vpop="chrome"]');
  const booster = rid(app, "Reflex Booster"), optic = rid(app, "Optic Suite"), laz = rid(app, "Laz Cannon");
  app.click(`#vpop [data-chromesw="${booster}|on"]`); app.click(`#vpop [data-chromesw="${optic}|on"]`);
  assert.match(pop(app).textContent, /Hardwired/, "an Enforcer's popover names Hardwired");
  app.click("#vpop [data-popreset]"); app.click("[data-actapply]");
  app.click('[data-sec="main"]'); app.click('#main [data-vpop="chrome"]');
  assert.match(pop(app).textContent, /On from last round\. Switching it off now costs nothing\./);
  app.click(`#vpop [data-chromesw="${optic}|off"]`);
  assert.match(flat(pop(app)), /Draw 3 \/ 3/);
  app.click(`#vpop [data-chromesw="${optic}|on"]`);
  assert.match(flat(pop(app)), /Draw 7 \/ 3/);
  assert.doesNotMatch(pop(app).textContent, /On from last round/, "the carried line goes once the window closes");
  undo(app);
  assert.match(flat(pop(app)), /Draw 3 \/ 3/);
  assert.match(pop(app).textContent, /On from last round/, "the carried line is back with the window");
  app.click(`#vpop [data-chromeuse="${laz}"]`);
  assert.match(pop(app).textContent, /Laz Cannon · 2 a use · used once/);
  app.click(`#vpop [data-chromeuse="${laz}"]`);
  assert.match(pop(app).textContent, /used twice/);
  assert.equal(focused(app), app.$(`#vpop [data-chromeuse="${laz}"]`));
  assert.match(flat(pop(app)), /Last rounds\s*Drew 7 of 5: 2 Exhaustion/);
  assert.deepEqual(app.errors, []);
});

test("CH3 18: the Chrome card counts toward Main's row", () => {
  const alone = app => app.$$("#main .cond.alone").map(c => c.dataset.vpop);
  const order = app => app.$$("#main .cond-grid > .cond").map(c => c.dataset.vpop).filter(k => ["tol", "chrome", "cred", "crank"].includes(k));
  const withChrome = openSheet(chromeCharacter(), "main");
  assert.deepEqual(order(withChrome), ["chrome", "cred", "crank"]);
  // CH4 (Decision 353): an NCI with no part still draws Chrome's card, so the pool is one card either way.
  const without = openSheet(chromeCharacter({ parts: false }), "main");
  assert.deepEqual(order(without), ["chrome", "cred", "crank"]);
  assert.deepEqual(withChrome.errors, []);
});

test("CH3 19: Calibrated in Downtime and What it gives on Loadout", () => {
  const app = openSheet(chromeCharacter(), "loadout");
  const optic = rid(app, "Optic Suite");
  const row = () => app.$(`#main [data-cyrow="${optic}"]`);
  assert.match(row().textContent, /Integrating: 1 session left, double Energy/);
  assert.match(row().textContent, /\+2 to Awareness checks while on/);
  assert.equal(row().querySelector("[data-cy-cal]").getAttribute("aria-label"), "Calibrated Optic Suite in Downtime: one session less");
  app.click(`#main [data-cy-cal="${optic}"]`);
  assert.doesNotMatch(row().textContent, /Integrating/);
  assert.equal(last(app).label, "Optic Suite calibrated");
  assert.equal(focused(app), app.$(`#main [data-cy-edit="${optic}"]`), "focus goes to Edit when the count reaches 0");
  undo(app);
  assert.match(row().textContent, /Integrating: 1 session left/);
  assert.ok(app.$("#main [data-cy-ncicard] [data-cy-cal]"), "the NCI's card has it too");
  // A bonus typed in the dialog.
  const lace = rid(app, "Reflex Booster");
  app.click(`#main [data-cy-edit="${lace}"]`);
  app.click("#modal [data-cy-addgive]");
  const t = app.$("#modal [data-cy-gtype]");
  t.value = "checkMod"; t.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  app.$("#modal [data-cy-gwhich]").value = "awareness";
  app.$("#modal [data-cy-gnum]").value = "40";
  app.click("#modal [data-cy-go]");
  assert.equal(app.$("#modal [data-cywhy-in]").textContent, "A bonus is a whole number from 1 to 10.");
  app.$("#modal [data-cy-gnum]").value = "2";
  app.click("#modal [data-cy-go]");
  assert.match(app.$(`#main [data-cyrow="${lace}"]`).textContent, /\+2 to Awareness checks while on/);
  assert.deepEqual(app.errors, []);
});

test("CH3 20: a stat bonus shows under the stat, and switching a bonus part on moves the Skills page", () => {
  const ch = chromeCharacter();
  Engine.installCyberware(ch, { category: "implant", name: "Muscle Lace", location: "torso", grants: [{ type: "stat", stat: "BOD", plus: 2 }] });
  const app = openSheet(ch, "main");
  const cell = () => app.$('#main .statcell[data-term="BOD"]');
  assert.match(flat(cell()), /10.*\+2 chrome/);
  assert.ok(cell().classList.contains("shifted"));
  assert.equal(Engine.derived(activeChar(app)).TOL, 5, "a BOD part doesn't raise TOL");
  app.click('[data-sec="skills"]');
  const before = flat(app.$("#main"));
  app.click('[data-sec="main"]');
  app.click('#main [data-vpop="chrome"]');
  app.click(`#vpop [data-chromesw="${rid(app, "Optic Suite")}|on"]`);
  app.click('[data-sec="skills"]');
  assert.notEqual(flat(app.$("#main")), before, "Awareness's line moved");
  assert.deepEqual(app.errors, []);
});

test("CH3 21: a plain Professional and an Arcanist get no Chrome card, and a logged session says what it switched off", () => {
  const plain = lockedCharacter(); plain.identity.archetype = "professional";
  assert.equal(openSheet(plain, "main").$('#main [data-vpop="chrome"]'), null);
  assert.equal(openSheet(lockedCharacter(), "main").$('#main [data-vpop="chrome"]'), null);
  const app = openSheet(chromeCharacter(), "main");
  app.click('#main [data-vpop="chrome"]');
  app.click(`#vpop [data-chromesw="${rid(app, "Reflex Booster")}|on"]`);
  app.click('[data-sec="progression"]');
  app.click("[data-seslog]");
  assert.match(last(app).label, /Reflex Booster switched off\. Optic Suite integrated\./);
  assert.deepEqual(JSON.parse(JSON.stringify(activeChar(app).trackers.chrome)), { on: [], billed: [], uses: {}, aux: false, auxTH: 0, emsSpent: 0, timers: [] });
  assert.deepEqual(app.errors, []);
});
