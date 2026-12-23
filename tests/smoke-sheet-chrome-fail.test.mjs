/**
 * CH4 (Decisions 351, 352, 353): when chrome fails, in jsdom against the built single-file artifact. The Turn Reset's BOD check,
 * the System Failure fields, the EM pulse, the one Chrome card on Main and TOL's controls inside its popover. The engine's numbers
 * are pinned in engine.test.mjs; this file pins what the sheet draws, asks and refuses.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, D, lockedCharacter, openSheet, activeChar, focused, CRANK_ON, boundFixture, lockedVampire } from "./smokekit.mjs";

const ok = r => { assert.equal(r.ok, true, r.why); return r; };
// The engine's example character (the same as smoke-sheet-chrome's): INT 7, BOD 8, COOL 7 (TOL 5), EMP 5, a Class II NCI with no
// Integration left (Aux 2, EMS 2), Reflex Booster 3, Optic Suite 2, and a left-arm Laz Cannon at 2 a use.
function chromeCharacter({ spec = [], parts = true, nci = true, archetype = "professional" } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = archetype; ch.archetypeChoices.specialization = spec;
  ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7; ch.stats.EMP.base = 5;
  if (nci) {
    ok(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }));
    ch.cyberware.find(r => r.category === "nci").integrating = 0;
  }
  if (!parts) return ch;
  ok(Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 }));
  ok(Engine.installCyberware(ch, { category: "implant", name: "Optic Suite", location: "head", energy: 2, grants: [{ type: "checkMod", skills: ["awareness"], amount: 2 }] }));
  const fr = ok(Engine.installCyberware(ch, { category: "frame", name: "Arm", location: "arm", side: "left" }));
  ok(Engine.installCyberware(ch, { category: "mod", name: "Laz Cannon", frame: fr.rid, energy: 2, draws: "use" }));
  for (const r of ch.cyberware) if (r.category !== "nci") r.integrating = 0;
  return ch;
}
/** Four Exhaustion and the Booster on: capacity 1, draw 3, so a Reset bills 2 and leaves TOL below zero (CH4 1). */
function pastZero() {
  const ch = chromeCharacter();
  ok(Engine.gainExhaustion(ch, 4));
  ok(Engine.chromeSwitch(ch, ch.cyberware.find(r => r.name === "Reflex Booster").rid, true));
  return ch;
}
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const card = app => app.$('#main [data-vpop="chrome"]');
const pop = app => app.$("#vpop");
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const undo = app => app.click("[data-toastundo]");
const setField = (app, sel, value) => { const el = app.$(sel); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const radio = (app, sel) => { const el = app.$(sel); el.checked = true; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const chrome = app => JSON.parse(JSON.stringify(activeChar(app).trackers.chrome));
const openReset = app => { app.click('#main [data-vpop="chrome"]'); app.click("#vpop [data-popreset]"); };

test("CH4 19: Turn Reset asks the BOD check, and Apply waits for it", () => {
  const app = openSheet(pastZero(), "main");
  openReset(app);
  const panel = () => app.$('[data-actpanel="reset"]');
  assert.match(flat(panel()), /Past zero.*BOD Essence Check, TN 8, TH 2/);
  const n = activeChar(app).audit.length;
  app.click("[data-actapply]");
  assert.equal(activeChar(app).audit.length, n, "no commit");
  assert.match(app.$("#notice, .notice, [role=status]") ? flat(app.$("#notice, .notice, [role=status]")) : app.window.document.body.textContent, /Mark the BOD check as passed or failed first\./);
  setField(app, '[data-act="chromeCheck"]', "fail");
  app.click("[data-actapply]");
  assert.equal(chrome(app).aux, true);
  assert.equal(chrome(app).auxTH, 2);
  assert.match(last(app).label, /BOD check failed \(TH 2\), on Aux/);
  app.click('[data-sec="main"]');
  const c = flat(card(app));
  assert.match(c, /On Aux/);
  assert.match(c, /3\s*\/\s*2/);
  undo(app);
  assert.deepEqual(chrome(app).aux, false);
  assert.deepEqual(app.errors, []);
});

test("CH4 20: a fail on Aux shows the System Failure fields, and one Apply lands it", () => {
  const ch = pastZero();
  ch.trackers.chrome.aux = true; ch.trackers.chrome.auxTH = 2;
  const app = openSheet(ch, "main");
  openReset(app);
  assert.match(flat(app.$('[data-actpanel="reset"]')), /On Aux.*BOD Essence Check, TN 8, TH 3.*A fail is a System Failure/);
  assert.equal(app.$('[aria-label="System Failure result"]'), null, "nothing until Failed");
  setField(app, '[data-act="chromeCheck"]', "fail");
  assert.ok(app.$('[aria-label="System Failure result"]'), "the fields appear under Failed");
  app.click("[data-actapply]");
  assert.match(flat(app.$("#notice, .notice") || app.window.document.body), /Finish the System Failure check first\./);
  radio(app, 'input[data-act="sfOut"][value="broke"]');
  radio(app, 'input[data-act="sfRow"][value="limb-desync"]');
    setField(app, '[data-act="sfLimb"]', "arm|left");
  const n = activeChar(app).audit.length;
  app.click("[data-actapply]");
  assert.equal(activeChar(app).audit.length, n + 1, "one Apply, one step");
  assert.match(last(app).label, /System Failure: Limb DeSync/);
  const a = activeChar(app);
  assert.ok(a.trackers.conditions.some(c => c.id === "desynced"), "DeSynced is on");
  app.click('[data-sec="main"]'); app.click('#main [data-vpop="chrome"]');
  const laz = a.cyberware.find(r => r.name === "Laz Cannon").rid;
  assert.equal(app.$(`#vpop [data-chromeuse="${laz}"]`).disabled, true, "its Use is disabled");
  assert.match(flat(pop(app)), /Laz Cannon[^.]*Offline: DeSynced \(Arm, left\), 2 rounds/);
  undo(app);
  assert.equal(activeChar(app).trackers.conditions.some(c => c.id === "desynced"), false);
  assert.equal(activeChar(app).trackers.timers.length, 0);
  assert.deepEqual(app.errors, []);
});

test("CH4 21: Hit by an EM pulse spends EMS, then opens the System Failure panel", () => {
  const app = openSheet(chromeCharacter(), "main");
  app.click('#main [data-vpop="chrome"]');
  assert.match(flat(pop(app)), /EMS 2 \/ 2/);
  app.click("#vpop [data-empulse]");
  assert.match(flat(pop(app)), /EMS 1 \/ 2/);
  assert.match(last(app).label, /EM pulse: EMS 2 → 1/);
  app.click("#vpop [data-empulse]");
  assert.match(flat(pop(app)), /EMS 0 \/ 2/);
  assert.equal(chrome(app).emsSpent, 2);
  app.click("#vpop [data-empulse]");
  assert.ok(app.$("#vpop").hidden, "the popover closes for the panel");
  const panel = flat(app.$("#main"));
  assert.match(panel, /EM pulse with no EMS left/);
  assert.match(panel, /58% or under/);
  assert.deepEqual(app.errors, []);
});

test("CH4 22: with no NCI, Loadout's pulse fries the single-use part, and Undo clears it", () => {
  const ch = chromeCharacter({ nci: false, parts: false });
  ok(Engine.installCyberware(ch, { category: "implant", name: "Spring Blade", location: "arm", side: "left", energy: 0, singleUse: true }));
  const app = openSheet(ch, "loadout");
  const row = () => flat(app.$("#main"));
    assert.match(row(), /Hit by an EM pulse/);
  app.click("#main [data-cypulse]");
  assert.match(row(), /Fried/);
  assert.equal(activeChar(app).cyberware.find(r => r.name === "Spring Blade").spent, true);
  undo(app);
  assert.doesNotMatch(row(), /Fried/);
  assert.notEqual(activeChar(app).cyberware.find(r => r.name === "Spring Blade").spent, true);
  assert.deepEqual(app.errors, []);
});

test("CH4 24: Chrome replaces TOL on Main, and the row count follows", () => {
  const cards = app => app.$$("#main .cond-grid > .cond").map(c => c.dataset.vpop);
  const alone = app => app.$$("#main .cond.alone").map(c => c.dataset.vpop);
  const after = app => { const c = cards(app); return c.slice(c.indexOf("luck") + 1).filter(Boolean); };
  const app = openSheet(chromeCharacter(), "main");
  assert.deepEqual(after(app).slice(0, 2), ["chrome", "cred"]);
  assert.equal(app.$('#main [data-vpop="tol"]'), null);
  assert.match(flat(card(app)), /TOL 5\/5/);
  app.click('#main [data-vpop="chrome"]');
  app.click(`#vpop [data-chromesw="${activeChar(app).cyberware.find(r => r.name === "Reflex Booster").rid}|on"]`);
  for (let i = 0; i < 4; i++) app.click("#vpop [data-tolgain]");
  assert.match(flat(card(app)), /TOL 1\/5/);
  // CRANK off: Chrome + Çredits is two cards, so Çredits isn't alone. On: three, so CRANK takes the row.
  const off = openSheet(chromeCharacter(), "main");
  assert.deepEqual(alone(off).filter(k => k === "cred"), []);
  const on = openSheet(chromeCharacter(), "main", { storage: CRANK_ON });
  assert.deepEqual(alone(on).filter(k => ["crank", "cred", "chrome"].includes(k)), ["crank"]);
  // A plain Enforcer with an issued Class I and no parts still draws Chrome.
  const enf = chromeCharacter({ spec: ["enforcer"], parts: false });
  enf.cyberware.find(r => r.category === "nci").class = "class-i";
  const e = openSheet(enf, "main");
  assert.ok(card(e), "Chrome");
  assert.equal(e.$('#main [data-vpop="tol"]'), null);
  assert.match(flat(card(e)), /TOL \d+\/\d+/);
  // An Arcanist draws TOL, no Chrome.
  const arc = openSheet(lockedCharacter(), "main");
  assert.ok(arc.$('#main [data-vpop="tol"]'));
  assert.equal(card(arc), null);
  assert.deepEqual(app.errors, []);
});

test("CH4 25: Chrome's popover carries TOL's controls", () => {
  const app = openSheet(chromeCharacter(), "main");
  app.click('#main [data-vpop="chrome"]');
  assert.equal(app.$("#vpop [data-tolrest]").disabled, true, "Rest is disabled at full TOL");
  app.click("#vpop [data-tolgain]");
  assert.equal(Engine.tolLeft(activeChar(app)).left, 4);
  assert.match(flat(card(app)), /TOL 4\/5/);
  assert.match(flat(app.$("header.top [data-vstrip] .vpill.tol")), /TOL\s*4/);
  assert.equal(focused(app), app.$("#vpop [data-tolgain]"), "focus stays on the pressed button");
  undo(app);
  assert.equal(Engine.tolLeft(activeChar(app)).left, 5, "one Undo");
  app.click("#vpop [data-tolgain]");
  app.click("#vpop [data-tolrest]");
  assert.equal(Engine.tolLeft(activeChar(app)).left, 5, "Rest 1 hour gives it back");
  assert.equal(focused(app).closest("#vpop") !== null, true);
  assert.deepEqual(app.errors, []);
});

test("CH4 26: a character who casts and runs chrome casts from Chrome's card", () => {
  // The data lets an Arcanist carry only unpowered chrome; this fixture opens it to a working NCI, in the engine and in the page, then puts it back.
  const arcD = D.archetypes.find(a => a.id === "arcanist"), was = arcD.chrome;
  arcD.chrome = "all";
  try {
    const ch = boundFixture(6, ["dart"]);
    ok(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }));
    ch.cyberware.find(r => r.category === "nci").integrating = 0;
    const app = openSheet(ch, "main");
    app.window.eval('SHADOWS_DATA.archetypes.find(a => a.id === "arcanist").chrome = "all"');
    app.click('[data-sec="skills"]'); app.click('[data-sec="main"]');
    assert.ok(card(app), "Chrome draws for the caster");
    assert.equal(app.$('#main [data-vpop="tol"]'), null);
    app.click('#main [data-vpop="chrome"]');
    assert.ok(app.$("#vpop [data-popcast]"), "Cast a spell stands in Chrome's popover");
    assert.ok(app.$("#vpop [data-askpatron]"), "Ask your patron too");
    app.click("#vpop [data-popcast]");
    assert.ok(app.$("#modal[open]"), "the cast panel opens");
    app.click("#modal [data-modalclose], #modal [data-close], #modal .modal-close");
    assert.equal(focused(app), app.$('#main [data-vpop="chrome"]'), "closing it returns focus to Chrome's card");
    // Exhausted: the why line stands in Cast a spell's place, as on TOL's (the order's example 26).
    const tired = JSON.parse(JSON.stringify(ch));
    ok(Engine.gainExhaustion(tired, Engine.tolLeft(tired).left));
    const t = openSheet(tired, "main");
    t.window.eval('SHADOWS_DATA.archetypes.find(a => a.id === "arcanist").chrome = "all"');
    t.click('[data-sec="skills"]'); t.click('[data-sec="main"]');
    t.click('#main [data-vpop="chrome"]');
    assert.equal(t.$("#vpop [data-popcast]"), null, "no Cast a spell while Exhausted");
    assert.match(flat(t.$("#vpop [data-castwhy]")), /Exhausted/);
    assert.deepEqual(t.errors, []);
    assert.deepEqual(app.errors, []);
  } finally { arcD.chrome = was; }
});

test("CH4 27: the strip's TOL pill still opens TOL's popover for chrome", () => {
  const app = openSheet(chromeCharacter(), "main");
  app.click('header.top [data-vstrip] [data-vpop="tol"]');
  assert.match(flat(pop(app)), /5 \/ 5/);
  assert.equal(app.$("#vpop [data-popreset]"), null, "TOL's own popover, not Chrome's");
  assert.deepEqual(app.errors, []);
});

// CH7 (Decision 363): a DeSynced part takes its BOD, and the TOL that BOD feeds, back when the Reset ends the DeSync.
/** Every stat 8, a +4 BOD implant in the left arm, a 4-Energy part on, the arm DeSynced with `rounds` left, then `exhaustion`. */
function deSynced({ exhaustion, rounds }) {
  const ch = chromeCharacter({ parts: false });
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  ok(Engine.installCyberware(ch, { category: "implant", name: "Bone Lace", location: "arm", side: "left", grants: [{ type: "stat", stat: "BOD", plus: 4 }] }));
  const core = ok(Engine.installCyberware(ch, { category: "implant", name: "Core", location: "torso", energy: 4 }));
  for (const r of ch.cyberware) r.integrating = 0;
  if (exhaustion) ok(Engine.gainExhaustion(ch, exhaustion));
  ok(Engine.chromeSwitch(ch, core.rid, true));
  ok(Engine.systemFailure(ch, { row: "limb-desync", location: "arm", side: "left" }));
  ch.trackers.timers[0].rounds = rounds;
  return ch;
}
/** The panel's chrome line, then TOL after Apply with the BOD check passed where one is asked. */
function resetTolLine(ch) {
  const app = openSheet(ch, "main");
  openReset(app);
  if (app.$('[data-act="chromeCheck"]')) setField(app, '[data-act="chromeCheck"]', "pass");
  const line = app.$$('[data-actpanel="reset"] .hitresult p').map(flat).find(s => /^Chrome drew/.test(s));
  app.click("[data-actapply]");
  assert.deepEqual(app.errors, []);
  return { line, after: Engine.tolLeft(activeChar(app)).left };
}

test("CH7 15: a Turn Reset that ends a DeSync says the TOL the character has after Apply", () => {
  for (const [exhaustion, line, after] of [
    [5, "Chrome drew 4 of 2: 2 Exhaustion. TOL 2 → 0, then 3 as Limb DeSync ends.", 3],
    [7, "Chrome drew 4 of 0: 4 Exhaustion. TOL 0 → −4, then −1 as Limb DeSync ends.", -1],
  ]) {
    const r = resetTolLine(deSynced({ exhaustion, rounds: 1 }));
    assert.equal(r.after, after);
    assert.equal(r.line, line);
  }
});

/** The panel's HP line, then the HP the character has after Apply. `set` marks what the panel asks first. */
function resetHpLine(ch, set = () => {}) {
  const app = openSheet(ch, "main");
  openReset(app);
  set(app);
  const line = app.$$('[data-actpanel="reset"] .hitresult p').map(flat).find(s => /HP left/.test(s));
  app.click("[data-actapply]");
  assert.deepEqual(app.errors, []);
  return { line, after: Engine.hlState(activeChar(app)).hpLeft };
}
const bleeding = (ch, damage) => { ch.trackers.damage = damage; ok(Engine.addCondition(ch, { id: "bleeding" })); return ch; };

test("a Turn Reset that ends a DeSync says the HP the character has after Apply", () => {
  const back = resetHpLine(bleeding(deSynced({ exhaustion: 0, rounds: 1 }), 20));
  assert.equal(back.after, 49);
  assert.equal(back.line, "1 damage goes on. HP left: 20 → 19, then 49 as Limb DeSync ends.");
  // At zero from the ticks still asks its check (Decision 268), and the line says where the body ends up.
  const zero = resetHpLine(bleeding(deSynced({ exhaustion: 0, rounds: 1 }), 39), app => setField(app, '[data-act="atZero"]', "pass"));
  assert.equal(zero.after, 30);
  assert.equal(zero.line, "1 damage goes on. HP left: 1 → 0, then 30 as Limb DeSync ends.");
  // One that keeps running moves nothing, so nothing is added.
  const on = resetHpLine(bleeding(deSynced({ exhaustion: 0, rounds: 2 }), 20));
  assert.equal(on.after, 19);
  assert.equal(on.line, "1 damage goes on. HP left: 20 → 19.");
});

// EN4's open guard: "free" is the form's word for a use that passes, and the engine only knows "pass".
test("a Turn Reset answered with Nine Lives says the HP the character has after Apply", () => {
  const ch = bleeding(deSynced({ exhaustion: 0, rounds: 1 }), 39);
  ch.advantages.push({ id: "nine-lives", rank: 1 });
  ok(Engine.encounterStart(ch));
  const app = openSheet(ch, "main", { width: 1300, storage: { "shadows.feature.encounter": "on" } });
  app.click('#vdrawer [data-actopen="reset"]');
  // The preview asks the engine in the engine's words. Today the answer moves no HP, so only the question itself shows it.
  app.window.eval("window.__asked = []; const real = Engine.resetHp; Engine.resetHp = (c, i, a) => { window.__asked.push(a.atZero); return real(c, i, a); };");
  setField(app, '[data-act="atZero"]', "free");
  const line = app.$$('[data-actpanel="reset"] .hitresult p').map(flat).find(s => /HP left/.test(s));
  assert.equal(app.window.__asked.at(-1), "pass");
  app.click("[data-actapply]");
  assert.deepEqual(app.errors, []);
  assert.equal(line, "1 damage goes on. HP left: 1 → 0, then 30 as Limb DeSync ends.");
  assert.equal(Engine.hlState(activeChar(app)).hpLeft, 30);
  assert.deepEqual(activeChar(app).trackers.uses, { "nine-lives": 1 });
});

test("with a heal after the ticks, the heal's line says where the HP lands, and the ticks' line doesn't", () => {
  // No archetype in the data heals each round and takes chrome; this fixture opens the vampire to it, in the engine and in the page.
  const vamp = D.archetypes.find(a => a.id === "vampire"), was = vamp.chrome;
  vamp.chrome = "all";
  try {
    const from = deSynced({ exhaustion: 0, rounds: 1 }), ch = lockedVampire("draugur");
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
    ch.archetypeChoices.basePowers = {}; ch.archetypeChoices.optionPicks = {};
    ch.archetypeChoices.powerCp = { "blood-of-valhalla": 1 };
    ch.cyberware = from.cyberware; ch.trackers.chrome = from.trackers.chrome; ch.trackers.timers = from.trackers.timers;
    bleeding(ch, 20);
    ok(Engine.startPower(ch, "blood-of-valhalla"));
    const app = openSheet(ch, "trackers");
    app.window.eval('SHADOWS_DATA.archetypes.find(a => a.id === "vampire").chrome = "all"');
    app.click('[data-sec="main"]'); app.click('[data-sec="trackers"]');
    app.click('[data-actopen="reset"]');
    const lines = app.$$('[data-actpanel="reset"] .hitresult p').map(flat).filter(s => /HP left/.test(s));
    assert.deepEqual(lines, ["1 damage goes on. HP left: 20 → 19.",
      "Blood of Valhalla heals 5 HP: HP left 19 → 24, then 54 as Limb DeSync ends."]);
    app.click("[data-actapply]");
    assert.equal(Engine.hlState(activeChar(app)).hpLeft, 54);
    assert.deepEqual(app.errors, []);
  } finally { if (was === undefined) delete vamp.chrome; else vamp.chrome = was; }
});

test("a System Failure that takes a limb offline at this Reset is in the HP line too", () => {
  const ch = bleeding(deSynced({ exhaustion: 9, rounds: 1 }), 20);
  Engine.clearTimer(ch, 0);
  ch.trackers.chrome.aux = true; ch.trackers.chrome.auxTH = 2;
  const r = resetHpLine(ch, app => {
    setField(app, '[data-act="chromeCheck"]', "fail");
    radio(app, 'input[data-act="sfOut"][value="broke"]');
    radio(app, 'input[data-act="sfRow"][value="limb-desync"]');
    setField(app, '[data-act="sfLimb"]', "arm|left");
  });
  assert.equal(r.after, 19);
  assert.equal(r.line, "1 damage goes on. HP left: 50 → 49, then 19 after System Failure.");
});

test("CH7 16: a DeSync that keeps running adds nothing to the TOL line, and no overdraw states no TOL", () => {
  const two = resetTolLine(deSynced({ exhaustion: 5, rounds: 2 }));
  assert.equal(two.after, 0);
  assert.match(two.line, /TOL 2 → 0\.$/);
  const app = openSheet(deSynced({ exhaustion: 0, rounds: 1 }), "main");
  openReset(app);
  const text = flat(app.$('[data-actpanel="reset"]'));
  assert.match(text, /Limb DeSync ends/);
  assert.doesNotMatch(text, /TOL/);
});

test("CH7 17: a System Failure that takes a limb offline at this Reset is in the TOL line too", () => {
  const ch = deSynced({ exhaustion: 9, rounds: 1 });
  Engine.clearTimer(ch, 0);
  ch.trackers.chrome.aux = true; ch.trackers.chrome.auxTH = 2;
  const app = openSheet(ch, "main");
  openReset(app);
  setField(app, '[data-act="chromeCheck"]', "fail");
  radio(app, 'input[data-act="sfOut"][value="broke"]');
  radio(app, 'input[data-act="sfRow"][value="limb-desync"]');
  setField(app, '[data-act="sfLimb"]', "arm|left");
  const line = app.$$('[data-actpanel="reset"] .hitresult p').map(flat).find(s => /^Chrome drew/.test(s));
  assert.equal(line, "Chrome drew 4 of 2: 2 Exhaustion. TOL 1 → −1, then −4 after System Failure.");
  app.click("[data-actapply]");
  assert.equal(Engine.tolLeft(activeChar(app)).left, -4);
  assert.deepEqual(app.errors, []);
  // A DeSync ends in the same press as a System Failure that moves no stat: the TOL isn't put down to the failure.
  const both = deSynced({ exhaustion: 6, rounds: 1 });
  both.trackers.chrome.aux = true; both.trackers.chrome.auxTH = 2;
  const app2 = openSheet(both, "main");
  openReset(app2);
  setField(app2, '[data-act="chromeCheck"]', "fail");
  radio(app2, 'input[data-act="sfOut"][value="broke"]');
  radio(app2, 'input[data-act="sfRow"][value="power-short"]');
  const said = app2.$$('[data-actpanel="reset"] .hitresult p').map(flat).find(s => /^Chrome drew/.test(s));
  assert.match(said, /TOL 1 → −1, then 2\.$/);
  app2.click("[data-actapply]");
  assert.equal(Engine.tolLeft(activeChar(app2)).left, 2);
  assert.deepEqual(app2.errors, []);
});

test("EN3 18b: Stunned and a DeSync ending on an overdrawn Reset: the TOL line credits Limb DeSync alone", () => {
  const line = stunned => {
    const ch = deSynced({ exhaustion: 6, rounds: 1 });
    if (stunned) { ok(Engine.addCondition(ch, { id: "stunned" })); ok(Engine.setConditionRounds(ch, ch.trackers.conditions.length - 1, 1)); }
    const app = openSheet(ch, "main", { storage: { "shadows.feature.encounter": "on" } });
    openReset(app);
    const lines = app.$$('[data-actpanel="reset"] .hitresult p').map(flat);
    assert.deepEqual(app.errors, []);
    return { lines, tol: lines.find(s => /^Chrome drew/.test(s)) };
  };
  const without = line(false), both = line(true);
  assert.ok(both.lines.includes("Limb DeSync ends: DeSynced comes off."), both.lines.join(" | "));
  assert.ok(both.lines.includes("Stunned ends: its rounds are up."), both.lines.join(" | "));
  assert.equal(both.tol, without.tol);
  assert.match(both.tol, /TOL/);
});
