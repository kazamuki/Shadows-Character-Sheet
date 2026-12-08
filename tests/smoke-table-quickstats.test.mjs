/**
 * Q8 (PT10; Decision 337): quick stats from the fight. An NPC's row takes HP, armor, Combat Sense and one attack,
 * written into the block it already reads, and the cast search makes a new NPC. Run against the built artifact in
 * jsdom, on Dead Air with no pack slotted. Every example is about what the GM sees, so each reads the drawn page.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { deadAirApp, type, pick, keyIn } from "./smokekit.mjs";

const rowByName = (app, name) => app.$$("[data-erow]").find(li => li.querySelector(".enc-name").textContent === name);
const ev = (app, code) => JSON.parse(app.window.eval(`JSON.stringify(${code})`));
const running = app => app.window.eval(`S.table.encounters.find(e => e.status === "running").id`);
const open = app => { const id = running(app); app.click(`[data-enc-open="${id}"]`); return id; };
const texts = (li, sel) => [...li.querySelectorAll(sel)].map(x => x.textContent.replace(/\s+/g, " ").trim());
const armorId = (app, name) => ev(app, `D.armor.find(a => a.slot === "body" && a.name === ${JSON.stringify(name)}).id`);
const formFill = (app, { hp, armor, cs, skill, total, weapon }) => {
  if (hp !== undefined) pick(app, "[data-estats-bod]", String(hp));
  if (armor !== undefined) pick(app, "[data-estats-armor]", armor);
  if (cs !== undefined) type(app, "[data-estats-cs]", String(cs));
  if (skill !== undefined) pick(app, "[data-estats-atk]", skill);
  if (total !== undefined) type(app, "[data-estats-atkn]", String(total));
  if (weapon !== undefined) type(app, "[data-estats-weapon]", weapon);
};
const save = app => app.$("[data-estatsform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
const ACH = "Dr. Imani Achterberg";
const castBlock = (app, name) => ev(app, `S.table.cast.find(n => n.name === ${JSON.stringify(name)}).block`);

test("Q8 3: a blockless row shows Stats, and its quick stats make it hittable", () => {
  const app = deadAirApp("encounters"); open(app);
  const li = rowByName(app, ACH);
  assert.ok(li, "Achterberg's row is on the page");
  assert.equal(li.querySelector("[data-ehit]"), null, "no Hit yet");
  const stats = li.querySelector('[data-estats$="|top"]');
  assert.ok(stats, "Stats is on the row");
  assert.equal(stats.textContent, "Stats");
  assert.ok(stats.compareDocumentPosition(li.querySelector("[data-edmg$='|-1']")) & 4, "Stats sits before Heal, beside Hurt");
  // A row that has HP never shows it.
  const withHit = app.$$("[data-erow]").filter(r => r.querySelector("[data-ehit]") && !r.querySelector(".enc-pcnums"));
  assert.ok(withHit.length, "the sample has an NPC row with HP");
  for (const other of withHit) assert.equal(other.querySelector('[data-estats$="|top"]'), null, "a row with HP has no Stats");
  stats.click();
  assert.ok(app.$("[data-estatsform]"), "the form opens");
  assert.equal(app.doc.activeElement, app.$("[data-estats-bod]"), "focus is on HP");
  formFill(app, { hp: 4, armor: armorId(app, "Leather Jacket"), cs: 8, skill: "handguns", total: 10 });
  save(app);
  assert.equal(app.$("[data-estatsform]"), null, "Save closes the form");
  const row = rowByName(app, ACH);
  assert.ok(row.querySelector("[data-ehit]"), "the row leads with Hit");
  assert.equal(row.querySelector('[data-estats$="|top"]'), null, "Stats is gone");
  assert.match(row.textContent, /HP\s*20\s*\/\s*20/);
  assert.match(texts(row, ".enc-armor").join(" "), /Leather Jacket.*stops 5/);
  assert.deepEqual(texts(row, ".enc-roll"), ["Handguns 10", "Combat Sense 8"]);
  assert.equal(app.doc.activeElement, row.querySelector("[data-ehit]"), "focus lands on Hit");
  const toast = app.$("#undotoast");
  assert.ok(toast.textContent.includes(`${ACH}: HP 20, Leather Jacket, Combat Sense 8, Handguns 10`), toast.textContent);
  assert.ok(toast.querySelector("[data-toastundo]"), "the toast has Undo");
  // The cast page reads the same block.
  assert.equal(castBlock(app, ACH).stats.BOD, 4);
  app.click("[data-toastundo]");
  assert.equal(castBlock(app, ACH), null, "Undo takes her block back to nothing");
  assert.ok(rowByName(app, ACH).querySelector('[data-estats$="|top"]'), "and Stats is back");
  assert.deepEqual(app.errors, []);
});

test("Q8 4: New NPC from the fight, one Undo, and hidden on an exact name", () => {
  const app = deadAirApp("encounters"); const id = open(app);
  const counts = () => ev(app, `[S.table.cast.length, S.table.encounters.find(e => e.id === "${id}").rows.length]`);
  const before = counts();
  app.click("[data-enc-pick]");
  type(app, "[data-enc-q]", "Ganger");
  const make = app.$("[data-enc-newnpc]");
  assert.ok(make, "New NPC shows");
  assert.equal(make.closest("li").querySelector(".enc-name").textContent, 'New NPC: "Ganger"');
  type(app, "[data-enc-q]", "G");
  assert.equal(app.$("[data-enc-newnpc]"), null, "one character is not enough");
  type(app, "[data-enc-q]", "lt. caz ibarra");
  assert.equal(app.$("[data-enc-newnpc]"), null, "an exact name (any case) hides it");
  type(app, "[data-enc-q]", "Lt. Caz");
  assert.ok(app.$("[data-enc-newnpc]"), "part of a name does not");
  type(app, "[data-enc-q]", "Ganger");
  app.click("[data-enc-newnpc]");
  const after = counts();
  assert.equal(after[0], before[0] + 1);
  assert.equal(after[1], before[1] + 1);
  const m = ev(app, `S.table.cast.find(n => n.name === "Ganger")`);
  assert.equal(m.block, null, "a block grows from the form, not before");
  const v = ev(app, `Engine.encounterView(S.table, "${id}").rows.find(v => v.row.kind === "cast" && v.row.cast.id === ${JSON.stringify(m.id)})`);
  assert.notEqual(v.side, "crew", "on the other side");
  assert.ok(app.$("[data-estatsform]"), "the form is open on the new row");
  assert.equal(app.doc.activeElement, app.$("[data-estats-bod]"), "focus is on HP");
  assert.equal(app.$("[data-enc-q]"), null, "the search has closed");
  app.click("[data-toastundo]");
  assert.deepEqual(counts(), before, "one Undo removes the member and the row");
  assert.deepEqual(app.errors, []);
});

test("Q8 4b: New NPC to a hittable Ganger, in the presses counted", () => {
  const app = deadAirApp("encounters"); open(app);
  let presses = 0;
  const tap = fn => { presses++; fn(); };
  tap(() => app.click("[data-enc-pick]"));
  type(app, "[data-enc-q]", "Ganger");   // typing into the search the first press focused: not a press
  tap(() => app.click("[data-enc-newnpc]"));
  tap(() => pick(app, "[data-estats-bod]", "4"));
  tap(() => pick(app, "[data-estats-armor]", armorId(app, "Leather Jacket")));
  tap(() => type(app, "[data-estats-cs]", "8"));
  tap(() => pick(app, "[data-estats-atk]", "handguns"));
  tap(() => type(app, "[data-estats-atkn]", "10"));
  tap(() => save(app));
  assert.ok(presses <= 15, `${presses} presses`);
  const row = rowByName(app, "Ganger");
  assert.match(row.textContent, /HP\s*20\s*\/\s*20/);
  assert.ok(row.querySelector("[data-ehit]"), "leads with Hit");
  assert.match(texts(row, ".enc-armor").join(" "), /Leather Jacket.*stops 5/);
  assert.deepEqual(texts(row, ".enc-roll"), ["Handguns 10", "Combat Sense 8"]);
  console.log(`# Q8: ${presses} presses`);
  assert.deepEqual(app.errors, []);
});

test("Q8 5: quick stats open filled, and save only what changed", () => {
  const app = deadAirApp("encounters"); const id = running(app);
  app.window.eval(`Engine.addParticipant(S.table, "${id}", { kind: "cast", id: S.table.cast.find(n => n.name === "Lt. Caz Ibarra").id })`);
  app.click(`[data-enc-open="${id}"]`);
  rowByName(app, "Lt. Caz Ibarra").querySelector('[data-estats$="|more"]').click();
  assert.equal(app.$("[data-estats-bod]").selectedOptions[0].textContent, "HP 25", "HP from BOD");
  assert.equal(app.$("[data-estats-armor]").selectedOptions[0].textContent, "None from the catalog", "his coat isn't a catalog piece");
  assert.equal(app.$("[data-estats-cs]").value, "", "no Combat Sense yet");
  assert.equal(app.$("[data-estats-atk]").value, "handguns");
  assert.equal(app.$("[data-estats-atkn]").value, "11");
  const was = castBlock(app, "Lt. Caz Ibarra");
  assert.ok(was.armor.some(l => /Eclipse longcoat/.test(l)));
  formFill(app, { cs: 9 });
  save(app);
  const now = castBlock(app, "Lt. Caz Ibarra");
  assert.deepEqual(now.armor, was.armor, "his armor line is as it was");
  assert.deepEqual(now.stats, was.stats);
  assert.deepEqual(now.gear, was.gear);
  assert.deepEqual(now.skills.filter(k => k.skill !== "combat-sense"), was.skills, "his other skills are as they were");
  assert.equal(now.skills.find(k => k.skill === "combat-sense").total, 9);
  assert.ok(app.$("#undotoast").textContent.includes("Lt. Caz Ibarra: Combat Sense 9"), app.$("#undotoast").textContent);
  // Saving with nothing changed closes the form, and records nothing.
  const log = ev(app, `S.table.audit.length`);
  rowByName(app, "Lt. Caz Ibarra").querySelector('[data-estats$="|more"]').click();
  assert.equal(app.$("[data-estats-cs]").value, "9", "Combat Sense now reads 9");
  save(app);
  assert.equal(app.$("[data-estatsform]"), null);
  assert.equal(ev(app, `S.table.audit.length`), log, "no entry");
  assert.deepEqual(app.errors, []);
});

test("Q8 7: Cancel and Esc leave the row as it was and give focus back; a PC row has no Quick stats", () => {
  const app = deadAirApp("encounters"); open(app);
  rowByName(app, ACH).querySelector('[data-estats$="|top"]').click();
  formFill(app, { hp: 4 });
  app.click("[data-estatscancel]");
  assert.equal(app.$("[data-estatsform]"), null);
  assert.equal(castBlock(app, ACH), null, "nothing was written");
  assert.equal(app.doc.activeElement, rowByName(app, ACH).querySelector('[data-estats$="|top"]'), "focus is back on Stats");
  // Esc, from More's own button.
  rowByName(app, ACH).querySelector('[data-estats$="|more"]').click();
  keyIn(app, "[data-estats-cs]", "Escape");
  assert.equal(app.$("[data-estatsform]"), null);
  assert.equal(app.doc.activeElement, rowByName(app, ACH).querySelector('[data-estats$="|more"]'), "focus is back on Quick stats");
  // One form at a time: Hurt closes it.
  rowByName(app, ACH).querySelector('[data-estats$="|top"]').click();
  rowByName(app, ACH).querySelector("[data-edmg$='|1']").click();
  assert.equal(app.$("[data-estatsform]"), null, "opening Hurt closed it");
  assert.ok(app.$("[data-edmgform]"));
  // A PC row.
  const pc = app.$$("[data-erow]").find(r => r.querySelector(".enc-pcnums, [data-ehp]") || [...r.querySelectorAll(".tag.plain")].some(t => t.textContent === "PC"));
  assert.ok(pc, "a PC row");
  assert.equal(pc.querySelector("[data-estats]"), null, "no Stats or Quick stats on a PC");
  assert.deepEqual(app.errors, []);
});

test("Q8 8: a refused save says why and keeps what was typed", () => {
  const app = deadAirApp("encounters"); open(app);
  rowByName(app, ACH).querySelector('[data-estats$="|top"]').click();
  formFill(app, { hp: 4, skill: "handguns", total: "" });
  save(app);
  assert.ok(app.$("[data-estatsform] .enc-err"), "an error is shown");
  assert.equal(app.$("[data-estats-bod]").value, "4", "what was typed is still there");
  assert.equal(castBlock(app, ACH), null, "nothing was written");
  assert.deepEqual(app.errors, []);
});

test("Q8 6: Find names a name match's kind in the singular", () => {
  const app = deadAirApp("sessions");
  app.click("[data-tfind]");
  type(app, "[data-findq]", "Achterberg");
  const kinds = [...app.$$("#modal .find-names .find-kind")].map(k => k.textContent);
  assert.ok(kinds.includes("Place"), kinds.join());
  assert.ok(!kinds.includes("Places"), kinds.join());
  assert.deepEqual(app.errors, []);
});

test("Q8: a BOD the HP list can't show stays as it was when another field is saved", () => {
  const app = deadAirApp("encounters"); const id = running(app);
  app.window.eval(`(() => { const m = S.table.cast.find(n => n.name === "Lt. Caz Ibarra"); Engine.setCastBlock(S.table, m.id, Object.assign({}, m.block, { stats: Object.assign({}, m.block.stats, { BOD: 0 }) })); Engine.addParticipant(S.table, "${id}", { kind: "cast", id: m.id }); })()`);
  app.click(`[data-enc-open="${id}"]`);
  rowByName(app, "Lt. Caz Ibarra").querySelector('[data-estats$="|more"]').click();
  assert.equal(app.$("[data-estats-bod]").value, "", "BOD 0 gives no HP, so HP opens as —");
  formFill(app, { cs: 9 });
  save(app);
  assert.equal(castBlock(app, "Lt. Caz Ibarra").stats.BOD, 0, "HP wasn't touched, so BOD stays 0");
  assert.ok(!app.$("#undotoast").textContent.includes("No HP"), app.$("#undotoast").textContent);
  assert.deepEqual(app.errors, []);
});

test("Q8 9: the form keeps what was typed through a redraw (Next, a name edit)", () => {
  const app = deadAirApp("encounters"); open(app);
  rowByName(app, ACH).querySelector('[data-estats$="|top"]').click();
  formFill(app, { hp: 6, cs: 9 });
  app.click("[data-enext]");
  assert.ok(app.$("[data-estatsform]"), "the form is still open");
  assert.equal(app.$("[data-estats-bod]").value, "6", "HP is as picked");
  assert.equal(app.$("[data-estats-cs]").value, "9", "Combat Sense is as typed");
  save(app);
  assert.equal(castBlock(app, ACH).stats.BOD, 6);
  assert.deepEqual(app.errors, []);
});
