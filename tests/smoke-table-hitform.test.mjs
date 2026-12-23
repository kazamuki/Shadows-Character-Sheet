/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: the GM's hit form, top to bottom (HF1). Pixels can't be seen here; `phone-check`'s `hitform` pass holds those.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { D, Engine, GM_ON, lockedCharacter, tableCard, type, runTable, keyIn } from "./smokekit.mjs";

const changeTo = (app, sel, value) => { const el = app.$(sel); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const rows = app => app.$$("[data-erow]");
const rowByName = (app, name) => rows(app).find(li => li.querySelector(".enc-name").textContent === name);
const hit = (app, name) => app.click(`[data-ehit="${rowByName(app, name).dataset.erow}"]`);
const JACKET = "Leather Jacket (PROT 1d4, RES +2, INT 10, Medium Coverage, Uncommon, 1 mod, 175Ç)";

// A running encounter with Dez (BOD 8, a Leather Jacket) as a cast row and Wren as a typed PC.
function npcApp() {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.window.eval(`Engine.addCastMember(S.table, { name: "Dez" }); Engine.setCastBlock(S.table, S.table.cast[0].id, ${JSON.stringify({ stats: { BOD: 8 }, armor: [JACKET] })});
    const e = Engine.addEncounter(S.table, { name: "Job" }).id;
    Engine.addParticipant(S.table, e, { kind: "cast", id: S.table.cast[0].id });
    Engine.editParticipant(S.table, e, Engine.addParticipant(S.table, e, { kind: "pc", name: "Wren" }).id, { hp: 30, levels: 6 });
    Engine.editParticipant(S.table, e, S.table.encounters[0].rows[0].id, { order: 9 });
    Engine.startEncounter(S.table, e);`);
  app.click('[data-tsec="encounters"]');
  app.click("[data-enc-open]");
  return app;
}
// A player's seat: every stat 6 (30 HP), a Reinforced Denim Vest.
function seatApp() {
  const ch = lockedCharacter();
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.identity.name = "Dez"; ch.meta.id = "TAG-EEEE-EEEE-EEEE"; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  ch.armor = [{ id: "reinforced-denim-vest", worn: true, integrityLoss: 1 }];
  const t = Engine.newTable("Dead Air");
  assert.ok(Engine.importSeat(t, Engine.addPlayer(t, { name: "Brogan" }).id, ch).ok);
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  app.click('[data-tsec="encounters"]');
  type(app, "[data-enc-name]", "Docks"); app.click("[data-enc-new]");
  app.click("[data-enc-player]"); type(app, "[data-enc-pname]", "Dez"); app.click("[data-enc-addplayer]");
  return app;
}

const inOrder = (app, sels) => {
  const els = sels.map(s => [s, app.$(s)]);
  for (const [s, el] of els) assert.ok(el, `no ${s}`);
  const N = app.window.Node;
  for (let i = 1; i < els.length; i++) assert.ok(els[i - 1][1].compareDocumentPosition(els[i][1]) & N.DOCUMENT_POSITION_FOLLOWING, `${els[i - 1][0]} should come before ${els[i][0]}`);
};
const FIELDS = ["[data-ehit-damage]", "[data-ehit-type]", "[data-ehit-cat]", "[data-ehit-loc]"];
const END = ["[data-ehit-from]", "[data-ehit-conds]", "[data-ehit-check]", "[data-ehit-preview]", "[data-ehit-cancel]", "[data-ehit-apply]"];

test("HF1: the form reads fields, what it can cause, then the result and Apply", () => {
  const npc = npcApp();
  hit(npc, "Dez");
  inOrder(npc, [...FIELDS, "[data-ehit-ap]", ...END]);
  npc.click("[data-ehit-cancel]");
  hit(npc, "Wren");
  assert.equal(npc.$("[data-ehit-ap]"), null, "a typed PC has no AP");
  inOrder(npc, [...FIELDS, ...END]);
  const seat = seatApp();
  seat.click("[data-ehit]");
  inOrder(seat, [...FIELDS, "[data-ehit-ap]", "[data-ehit-prot]", ...END]);
  assert.deepEqual(npc.errors.concat(seat.errors), []);
});

const condIds = app => app.$$("[data-ehit-cond]").map(x => x.dataset.ehitCond);
const offered = (type, cat) => [...new Set([...(D.damageTypes.find(t => t.id === type).inflicts || []), ...(D.damageCategories.find(c => c.id === cat).inflicts || [])])].filter(id => Engine.conditionById(id));

test("HF1: the Conditions a hit can cause are there before the damage", () => {
  const app = npcApp();
  hit(app, "Dez");
  for (const [t, c] of [["ballistic", "regular"], ["blunt", "regular"], ["blunt", "massive"]]) {
    app.click(`[data-ehit-cat="${c}"]`);
    changeTo(app, "[data-ehit-type]", t);
    assert.equal(app.$("[data-ehit-damage]").value, "");
    assert.deepEqual(condIds(app).sort(), offered(t, c).sort(), `${t} ${c}`);
    assert.ok(app.$$("[data-ehit-cond]").every(x => !x.disabled), `${t} ${c}: nothing is disabled before a hit resolves`);
  }
  assert.ok(offered("blunt", "massive").includes("maimed"), "the data still gives Massive its Conditions");
  app.click('[data-ehit-cat="regular"]');
  changeTo(app, "[data-ehit-type]", "elemental");
  assert.deepEqual(condIds(app), []);
  assert.match(app.$("[data-ehit-conds]").textContent, new RegExp(D.damageTypes.find(t => t.id === "elemental").playerNote.slice(0, 20)));
  assert.doesNotMatch(app.$("[data-ehit-conds]").textContent, /This hit can cause/);
  assert.deepEqual(app.errors, []);
});

test("HF1: a tick made before the damage lands with the hit, and not on one that armor stops", () => {
  const app = npcApp();
  const conds = () => app.window.eval(`JSON.stringify(S.table.encounters[0].rows[0].conditions.map(c => c.id))`);
  const box = () => app.$('[data-ehit-cond="bleeding"]');
  hit(app, "Dez"); changeTo(app, "[data-ehit-type]", "ballistic");
  box().click();
  type(app, "[data-ehit-damage]", "5");
  assert.match(app.$("[data-ehit-preview]").textContent, /0 through/);
  assert.ok(box().disabled, "a hit armor stops offers nothing");
  assert.ok(box().checked, "its tick is kept");
  app.click("[data-ehit-apply]");
  assert.equal(conds(), "[]");
  hit(app, "Dez"); changeTo(app, "[data-ehit-type]", "ballistic");
  box().click(); type(app, "[data-ehit-damage]", "5"); type(app, "[data-ehit-damage]", "12");
  assert.ok(!box().disabled && box().checked, "back to 12, it's still ticked");
  app.click("[data-ehit-apply]");
  assert.equal(conds(), '["bleeding"]');
  assert.deepEqual(app.errors, []);
});

test("HF1: a check has one place, and the foot says when one is waiting", () => {
  const app = npcApp();
  hit(app, "Dez"); changeTo(app, "[data-ehit-type]", "ballistic");
  const slot = app.$("[data-ehit-check]"), cue = () => app.$("[data-ehit-cue]");
  assert.match(slot.textContent, /No check to make\./);
  assert.ok(cue().classList.contains("off"), "no cue with no check");
  type(app, "[data-ehit-damage]", "30");
  assert.equal(app.$("[data-ehit-check]"), slot);
  assert.match(slot.textContent, /Shock:/);
  assert.equal(cue().textContent, "Shock check"); assert.ok(!cue().classList.contains("off"));
  cue().click();
  assert.equal(app.doc.activeElement, app.$('[data-ehit-ans="shock|pass"]'), "the cue lands on Passed");
  app.click('[data-ehit-ans="shock|pass"]');
  assert.ok(cue().classList.contains("off"), "answered: the cue goes");
  app.click('[data-ehit-ans="shock|pass"]');
  assert.ok(!cue().classList.contains("off"), "cleared again: it's back");
  type(app, "[data-ehit-damage]", "60");
  assert.match(slot.textContent, /At zero:/); assert.equal(cue().textContent, "At zero");
  type(app, "[data-ehit-damage]", "1");
  assert.match(slot.textContent, /No check to make\./); assert.ok(cue().classList.contains("off"));
  assert.equal(app.$("[data-ehit-check]"), slot, "the same node all along");
  app.click("[data-ehit-cancel]");
  hit(app, "Wren"); changeTo(app, "[data-ehit-type]", "energy"); type(app, "[data-ehit-damage]", "15");
  assert.equal(app.$$("[data-ehit-ans]").length, 0);
  app.click("[data-ehit-cue]");
  assert.match(app.doc.activeElement.textContent, /^Shock: they make a/, "a typed PC's cue goes to the question");
  assert.ok(app.doc.activeElement.closest("[data-ehit-check]"));
  assert.deepEqual(app.errors, []);
});

test("HF1: Enter in PROT roll applies the hit, and does nothing while Apply is disabled", () => {
  const app = seatApp();
  app.click("[data-ehit]");
  type(app, "[data-ehit-damage]", "10");
  assert.ok(app.$("[data-ehit-apply]").disabled);
  keyIn(app, "[data-ehit-prot]", "Enter");
  assert.ok(app.$("[data-ehitpanel]"), "Enter applied with Apply disabled");
  type(app, "[data-ehit-prot]", "3");
  keyIn(app, "[data-ehit-prot]", "Enter");
  assert.equal(app.$("[data-ehitpanel]"), null, "Enter in PROT roll didn't apply");
  assert.match(app.$("[data-erow] .enc-health").textContent, /HP 27 \/ 30/);
  assert.deepEqual(app.errors, []);
});

test("HF1: Massive leaves AP in its place, disabled", () => {
  const app = seatApp();
  app.click("[data-ehit]");
  assert.ok(!app.$("[data-ehit-ap]").disabled);
  assert.equal(app.$("[data-ehit-ap]").textContent, "Armor-piercing");
  app.click("[data-ehit-ap]");
  app.click('[data-ehit-cat="massive"]');
  assert.ok(app.$("[data-ehit-ap]").disabled, "AP should be there, disabled");
  assert.ok(app.$("[data-ehit-protslot]"), "PROT's place is kept");
  assert.equal(app.$("[data-ehit-prot]"), null);
  app.click('[data-ehit-cat="regular"]');
  assert.ok(!app.$("[data-ehit-ap]").disabled);
  assert.equal(app.$("[data-ehit-ap]").getAttribute("aria-pressed"), "true", "AP's answer is kept");
  const typed = npcApp(); hit(typed, "Wren"); typed.click('[data-ehit-cat="massive"]');
  assert.equal(typed.$("[data-ehit-ap]"), null);
  assert.deepEqual(app.errors.concat(typed.errors), []);
});

test("HF1: typing doesn't recreate the preview, Apply or Cancel, and a refusal shows in the result's place until the next edit", () => {
  const app = npcApp();
  hit(app, "Dez");
  const [pre, apply, cancel] = ["[data-ehit-preview]", "[data-ehit-apply]", "[data-ehit-cancel]"].map(s => app.$(s));
  for (const n of ["3", "30", "300", ""]) type(app, "[data-ehit-damage]", n);
  type(app, "[data-ehit-from]", "Rook");
  assert.equal(app.$("[data-ehit-preview]"), pre); assert.equal(app.$("[data-ehit-apply]"), apply); assert.equal(app.$("[data-ehit-cancel]"), cancel);
  assert.ok(pre.closest("[aria-live]") === pre, "the preview is the one live region");
  assert.equal(app.$$("[data-ehitpanel] [aria-live]").length, 1);
  app.window.eval(`Engine.applyEncounterHit = () => ({ ok:false, why:"Refused." })`);
  type(app, "[data-ehit-damage]", "12");
  apply.click();
  const err = app.$("[data-ehit-err]");
  assert.equal(err.textContent, "Refused.");
  assert.ok(err.closest(".enc-hit-res") === pre.closest(".enc-hit-res") && err.closest(".enc-hit-res.refused"), "the reason takes the result's place");
  assert.equal(app.doc.activeElement, apply);
  type(app, "[data-ehit-damage]", "13");
  assert.equal(err.textContent, "");
  assert.ok(!app.$(".enc-hit-res").classList.contains("refused"));
  assert.deepEqual(app.errors, []);
});

test("HF1: the form opens and types on a row with nothing behind it", () => {
  const app = npcApp();
  app.window.eval(`const t = S.table; t.cast.length = 0;
    const r = t.encounters[0].rows.find(x => x.name === "Wren"); r.hp = "junk"; r.levels = {}; r.damage = -5; renderTable(); S.encOpen = t.encounters[0].id; update();`);
  for (const b of app.$$("[data-ehit]")) { b.click(); type(app, "[data-ehit-damage]", "9999999999"); assert.ok(app.$("[data-ehit-preview]").textContent); app.click("[data-ehit-cancel]"); }
  const seat = seatApp();
  seat.window.eval(`S.table.copies.length = 0; update();`);
  for (const b of seat.$$("[data-ehit]")) { b.click(); type(seat, "[data-ehit-damage]", "7"); assert.ok(seat.$("[data-ehit-preview]").textContent); }
  assert.deepEqual(app.errors.concat(seat.errors), []);
});

test("HF1: a Dying row's Death Mark line goes while armor stops the hit, and no mark is added", () => {
  const app = npcApp();
  app.window.eval(`const t = S.table, e = t.encounters[0];
    S.encOpen = e.id; update();`);
  app.click(`[data-econdopen="${rowByName(app, "Dez").dataset.erow}"]`); changeTo(app, "[data-econd-id]", "dying"); app.click("[data-econd-add]");
  const marks = () => app.window.eval(`JSON.stringify(S.table.encounters[0].rows[0].conditions.filter(c => c.marks !== undefined).map(c => c.marks))`);
  const line = () => app.$("[data-ehit-conds] .enc-hit-mark");
  const before = marks();
  hit(app, "Dez"); changeTo(app, "[data-ehit-type]", "ballistic");
  assert.match(line().textContent, /this hit is a Death Mark/);
  assert.ok(!line().classList.contains("off"), "drawn on opening");
  type(app, "[data-ehit-damage]", "1");
  assert.match(app.$("[data-ehit-preview]").textContent, /0 through/);
  assert.ok(line().classList.contains("off"), "a stopped hit is no Death Mark");
  app.click("[data-ehit-apply]");
  assert.equal(marks(), before, "and adds none");
  hit(app, "Dez"); changeTo(app, "[data-ehit-type]", "ballistic");
  type(app, "[data-ehit-damage]", "1"); type(app, "[data-ehit-damage]", "20");
  assert.ok(!line().classList.contains("off"), "damage gets through: the line is back");
  app.click("[data-ehit-apply]");
  assert.notEqual(marks(), before, "and the mark is added");
  assert.deepEqual(app.errors, []);
});
