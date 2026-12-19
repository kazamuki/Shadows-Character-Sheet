/**
 * CH2b (Decisions 354, 355): chrome costs Sanity, in jsdom against the built single-file artifact. What Loadout says a part takes, the
 * dialog's guide and tick, an Undo label that names how Maximum SAN moved, Progression's Maximum SAN row and the IP Journal's line, and
 * Cyber-Prophetical's computed chip. The engine's numbers are pinned in engine.test.mjs; this file pins what the sheet draws.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, D, lockedCharacter, openSheet, activeChar, focused, wizCss } from "./smokekit.mjs";

const ok = r => { assert.equal(r.ok, true, r.why); return r; };
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const pro = () => { const ch = lockedCharacter(); ch.identity.archetype = "professional"; ch.archetypeChoices.specialization = []; return ch; };
const pick = (app, sel, v) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); el.value = v; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const fill = (app, f, v) => { const el = app.$(`#modal [data-cy-f="${f}"]`); assert.ok(el, `no field ${f}`); el.value = v; el.dispatchEvent(new app.window.Event("input", { bubbles: true })); };
const lastText = app => { const a = activeChar(app).audit; return JSON.stringify(a[a.length - 1]); };
const undo = app => app.click("[data-toastundo]");
const st = ch => { const s = Engine.sanState(ch); return [s.current, s.max, s.loss]; };
/** A fresh character at 60/60 (asserted), so each example's numbers are the order's. */
function sixty() { const ch = pro(); ch.stats.EMP.base = 6; assert.equal(Engine.sanState(ch).max, 60, "the example character reads 60"); return ch; }
const lace = (ch, sanCost, over = {}) => ok(Engine.installCyberware(ch, { category: "implant", name: "Lace", location: "torso", sanCost, ...over }));

test("CH2b 15: Loadout says what chrome takes", () => {
  const ch = sixty();
  const f = ok(Engine.installCyberware(ch, { category: "frame", name: "Cyber arm", location: "arm", side: "left", modSlots: 2, sanCost: 5, restorative: true }));
  ok(Engine.installCyberware(ch, { category: "mod", name: "Blade housing", frame: f.rid, modSlots: 1, sanCost: 2 }));
  lace(ch, 3, { name: "Pain inhibitor" });
  lace(ch, null, { name: "Blank lace", location: "head" });
  Engine.grantIP(ch, 20, "test");
  ok(Engine.spendIP(ch, "restore", "sanCeiling", "", { count: 1 }));
  const app = openSheet(ch, "loadout");
  assert.equal(flat(app.$("#main [data-cysan]")), "Chrome takes 7 Maximum SAN · 1 bought back. Buy it back with IP on Progression.");
  const row = name => flat([...app.$$("#main [data-cyrow]")].find(r => r.querySelector("b").textContent === name));
  assert.match(row("Cyber arm"), /SAN cost 5 · takes 2 \(restorative\)/);
  assert.match(row("Blade housing"), /SAN cost 2/);
  assert.doesNotMatch(row("Blade housing"), /takes/);
  assert.match(row("Pain inhibitor"), /SAN cost 3/);
  assert.match(row("Blank lace"), /No SAN cost/);
  const box = app.doc.createElement("div"); box.innerHTML = app.window.renderPrintView(activeChar(app));
  const page = [...box.querySelectorAll(".p-page")].find(p => /Cybernetics/.test(p.querySelector(".p-name").textContent));
  assert.match(page.textContent, /SAN cost 5 \(takes 2\)/);
  assert.match(page.textContent, /SAN cost 3(?! \()/);
  assert.deepEqual(app.errors, []);
});

test("CH2b 16: the dialog shows the book's guide and offers Restorative only for a Frame", () => {
  const app = openSheet(sixty(), "loadout");
  app.click("#main [data-cy-add]");
  const hint = () => app.$('#modal [data-cy-f="sanCost"]').placeholder, tick = () => app.$("#modal [data-cy-restorative]").hidden;
  assert.deepEqual([hint(), tick()], ["1, 2 or 3", true], "Implant");
  pick(app, '#modal [data-cy-f="category"]', "frame");
  assert.deepEqual([hint(), tick()], ["Roll 1d4 or 1d6", false], "Frame");
  pick(app, '#modal [data-cy-f="category"]', "mod");
  assert.deepEqual([hint(), tick()], ["", true], "Mod");
  pick(app, '#modal [data-cy-f="category"]', "upgrade");
  assert.deepEqual([hint(), tick()], ["1, 2 or 3", true], "Upgrade");
  // A tick left on a Frame and then switched away from is never sent.
  pick(app, '#modal [data-cy-f="category"]', "frame");
  app.$('#modal [data-cy-f="restorative"]').checked = true;
  pick(app, '#modal [data-cy-f="category"]', "implant");
  fill(app, "name", "Lace"); pick(app, '#modal [data-cy-f="location"]', "torso"); fill(app, "sanCost", "3");
  app.click("#modal [data-cy-go]");
  assert.equal(activeChar(app).cyberware[0].restorative, false);
  assert.deepEqual(app.errors, []);
});

test("CH2b 17: an install's Undo label names the move, and one Undo puts it back", () => {
  const ch = sixty(); ok(Engine.setSanLost(ch, 10));
  const app = openSheet(ch, "loadout");
  app.click("#main [data-cy-add]");
  fill(app, "name", "Lace"); pick(app, '#modal [data-cy-f="location"]', "torso"); fill(app, "sanCost", "3");
  app.click("#modal [data-cy-go]");
  assert.match(lastText(app), /, Maximum SAN 60 → 57"/);
  assert.deepEqual(st(activeChar(app)), [50, 57, 7]);
  app.click('[data-sec="trackers"]');
  const trk = flat(app.$("#main"));
  assert.match(trk, /50 \/ 57%/);
  assert.match(trk, /EMP 6 × 10 = 60% − 3 Chrome → 57%/);
  undo(app);
  assert.equal(activeChar(app).cyberware.length, 0);
  assert.deepEqual(st(activeChar(app)), [50, 60, 10]);
  assert.deepEqual(app.errors, []);
});

test("CH2b 18: Restore buys back Maximum SAN, and the Journal says so", () => {
  const ch = sixty(); lace(ch, 5); Engine.grantIP(ch, 20, "test");
  const app = openSheet(ch, "progression");
  assert.ok(app.$('[data-ipopen="restore"]'), "Restore is offered with only Maximum SAN to buy back");
  app.click('[data-ipopen="restore"]');
  assert.equal(app.$("#modal [data-sann]"), null, "no current SAN is lost");
  assert.match(flat(app.$("#modal")), /Maximum SAN 5 IP a point/);
  assert.match(flat(app.$("#modal .ip-restore")), /Chrome took 5 · In Downtime/);
  const input = app.$("#modal [data-sanmaxn]");
  assert.equal(input.max, "5");
  input.value = "2"; input.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.match(app.$("#modal [data-sanmaxbtn]").textContent, /Buy back 2 · 10 IP/);
  app.click("#modal [data-sanmaxbtn]");
  assert.equal(activeChar(app).progression.sanBought, 2);
  assert.deepEqual(st(activeChar(app)), [55, 57, 2]);
  assert.match(lastText(app), /IP: bought back 2 Maximum SAN/);
  assert.equal(focused(app), app.$("#modal [data-sanmaxn]"), "focus stays on the row's input");
  app.click("#modal [data-modalclose]");
  assert.match(app.$(".journal .jrow").textContent, /Bought back 2 Maximum SAN/);
  // Everything bought back and nothing lost: Restore is gone.
  const all = sixty(); lace(all, 1); Engine.grantIP(all, 20, "test");
  const b = openSheet(all, "progression");
  b.click('[data-ipopen="restore"]'); b.click("#modal [data-sanmaxbtn]");
  assert.equal(activeChar(b).progression.sanBought, 1);
  assert.equal(b.$("#modal [data-sanmaxbtn]"), null, "the row leaves once nothing is left");
  assert.deepEqual(st(activeChar(b)), [59, 60, 1], "the bought-back point didn't fill current SAN");
  b.click('#modal [data-ipbuy="restore|san"]');
  assert.match(flat(b.$("#modal")), /Nothing is lost/);
  b.click("#modal [data-modalclose]");
  assert.equal(b.$('[data-ipopen="restore"]'), null);
  assert.deepEqual([app.errors, b.errors], [[], []]);
});

test("CH2b 19: Cyber-Prophetical's chip is computed, and the sheet says chrome costs nothing", () => {
  const ch = sixty(); ch.advantages = [{ id: "cyber-prophetical", rank: 1, notes: "" }];
  lace(ch, 3);
  const app = openSheet(ch, "loadout");
  assert.equal(flat(app.$("#main [data-cysan]")), "Chrome takes no Maximum SAN: Cyber-Prophetical.");
  assert.match(flat(app.$("#main [data-cyrow]")), /SAN cost 3 · takes 0 \(Cyber-Prophetical\)/);
  assert.equal(JSON.stringify(Engine.effectTagsFor("advantage", "cyber-prophetical")), JSON.stringify([{ computed: true, text: "No Maximum SAN lost to chrome" }]));
  const def = D.advantages.find(a => a.id === "cyber-prophetical");
  assert.equal(def.flagged, undefined); assert.equal(def.playerNote, undefined); assert.equal(def.flagNote, undefined);
  assert.deepEqual(app.errors, []);
});

test("CH2b: taking a part out says how Maximum SAN moved, and keeps current SAN", () => {
  const ch = sixty(); const r = lace(ch, 5);
  const app = openSheet(ch, "loadout");
  app.click(`#main [data-cy-rm="${r.rid}"]`);
  assert.match(lastText(app), /Removed Lace, Maximum SAN 55 → 60"/);
  assert.deepEqual(st(activeChar(app)), [55, 60, 5]);
  undo(app);
  assert.deepEqual(st(activeChar(app)), [55, 55, 0]);
  assert.deepEqual(app.errors, []);
});

test("CH2b: the Interpreter's NCI says how Maximum SAN moved", () => {
  const ch = sixty(); ch.archetypeChoices.specialization = ["enforcer"]; ok(Engine.setSanLost(ch, 10));
  const app = openSheet(ch, "loadout");
  app.click("#main [data-cy-issued]");
  assert.match(lastText(app), /Maximum SAN 60 → 58"/);
  assert.deepEqual(st(activeChar(app)), [50, 58, 8]);
  assert.deepEqual(app.errors, []);
});

test("CH2b: a hidden Restorative tick is hidden on screen too (the preview showed .check's own display beating [hidden])", () => {
  // jsdom doesn't run the cascade: `hidden` was true while the browser still drew the tick. The rule that makes it true is pinned here.
  assert.match(wizCss(), /label\.check\[hidden\]\s*\{\s*display:\s*none\s*\}/);
});
