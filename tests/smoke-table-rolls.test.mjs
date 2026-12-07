/**
 * Q7 (PT11, PT12, PT13; Decision 336): an NPC's rolls on its row, the name that opens its stat block, the toast's Open,
 * HP's tone on a row, and one verb for raw damage. Run against the built artifact in jsdom, on Dead Air.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot } from "./harness.mjs";
import { GM_ON, runTable, deadAirApp, type } from "./smokekit.mjs";

const rowByName = (app, name) => app.$$("[data-erow]").find(li => li.querySelector(".enc-name").textContent === name);
const rollsOf = li => { const p = li.querySelector(".enc-rolls"); return p ? [...p.querySelectorAll(".enc-roll")].map(s => s.textContent.replace(/\s+/g, " ").trim()) : null; };
const ev = (app, code) => JSON.parse(app.window.eval(`JSON.stringify(${code})`));
// The running fight, with Lt. Caz Ibarra (a cast member with a block) added to it.
const openRunning = () => {
  const app = deadAirApp("encounters");
  const id = app.window.eval(`S.table.encounters.find(e => e.status === "running").id`);
  app.window.eval(`Engine.addParticipant(S.table, "${id}", { kind: "cast", id: S.table.cast.find(n => n.name === "Lt. Caz Ibarra").id })`);
  app.click(`[data-enc-open="${id}"]`);
  return { app, id };
};

test("Q7 4: every row with a block shows its rolls, a row without one doesn't", () => {
  const { app, id } = openRunning();
  const view = ev(app, `Engine.encounterView(S.table, "${id}").rows.map(v => ({ label: v.label, kind: v.row.kind, rolls: v.rolls }))`);
  assert.ok(view.some(v => v.kind === "cast" && v.rolls.length), "the sample has a cast row with a block");
  assert.ok(view.some(v => v.kind === "entry" && v.rolls.length), "the sample has a Codex row with a block");
  assert.ok(view.some(v => v.kind === "pc" && !v.rolls.length), "the sample has a PC row");
  for (const v of view) {
    const got = rollsOf(rowByName(app, v.label));
    if (v.rolls.length) assert.deepEqual(got, v.rolls.map(k => `${k.name} ${k.total}`), `${v.label}'s line is the engine's rolls`);
    else assert.equal(got, null, `${v.label} has no block, so no line`);
  }
  const ibarra = rowByName(app, "Lt. Caz Ibarra");
  assert.deepEqual(rollsOf(ibarra), ["Handguns 11", "Intimidation 12", "Streetwise 11"]);
  assert.equal(ibarra.querySelector(".enc-rolls").getAttribute("aria-label"), "Rolls: Handguns 11, Intimidation 12, Streetwise 11");
  assert.deepEqual(app.errors, []);
});

test("Q7 4b: a planned and an ended encounter's rows show it too", () => {
  for (const status of ["planned", "ended"]) {
    const app = deadAirApp("encounters");
    app.window.eval(`(() => { const e = S.table.encounters.find(x => x.status === "running"); e.status = ${JSON.stringify(status)}; S.encOpen = e.id; update(); })()`);
    assert.ok(app.$$(".enc-rolls").length >= 3, `${status}: the rows show their rolls`);
    assert.deepEqual(app.errors, []);
  }
});

test("Q7 5: a cast row's name lands on the stat block, and Back returns to the row", () => {
  const { app } = openRunning();
  app.window.eval(`window.__jump = []; const j = jumpUnderBar; jumpUnderBar = id => { window.__jump.push(id); return j(id); };`);
  const name = rowByName(app, "Lt. Caz Ibarra").querySelector("[data-eopencast]");
  assert.ok(name, "the name is a button to the member");
  name.click();
  assert.equal(JSON.stringify(app.window.eval("window.__jump")), '["cast-block"]', "the page was scrolled to the stat block's heading, under the bars");
  assert.equal(app.$("#cast-block").textContent, "Stat block");
  assert.equal(app.doc.activeElement, app.$("[data-cback]"), "focus is on Back");
  app.click("[data-cback]");
  assert.ok(rowByName(app, "Lt. Caz Ibarra"), "Back returned to the encounter's row");
  assert.equal(app.doc.activeElement, rowByName(app, "Lt. Caz Ibarra").querySelector("[data-eopencast]"), "focus is back on the row's name");
  assert.deepEqual(app.errors, []);
});

test("Q7 6: Add to a new encounter's toast has Open beside Undo", () => {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.window.eval(`Engine.addCastMember(S.table, { name: "Dez" })`);
  app.click('[data-tsec="cast"]');
  app.click(".cast-open");
  assert.equal(app.$("[data-cenc]").textContent, "Add to a new encounter");
  app.click("[data-cenc]");
  assert.ok(app.$("#undotoast [data-toastundo]"), "Undo is still in the toast");
  const open = app.$("#undotoast [data-toastact]");
  assert.ok(open, "the toast has Open");
  assert.equal(open.textContent, "Open");
  open.click();
  assert.equal(app.window.eval("S.tsection"), "encounters");
  assert.equal(app.window.eval("S.encOpen"), app.window.eval("S.table.encounters[0].id"), "that encounter is open");
  assert.equal(app.$$("[data-erow]").length, 1, "its row is on the page");
  // Into an encounter that is already there nothing is made, so there is nothing to open.
  app.click('[data-tsec="cast"]');
  app.click(".cast-open");
  app.click("[data-cenc]");
  assert.equal(app.$("#undotoast [data-toastact]"), null, "no Open when nothing was made");
  assert.deepEqual(app.errors, []);
});

test("Q7 7: an encounter row's HP takes the sheet's tone", () => {
  const app = deadAirApp("encounters");
  app.window.eval(`(() => { const e = S.table.encounters.find(x => x.status === "running"); e.rows.forEach(r => { r.damage = 0; }); S.encOpen = e.id; update(); })()`);
  const rows = () => ev(app, `Engine.encounterView(S.table, S.encOpen).rows.filter(v => v.row.kind !== "pc" && v.health.total !== null).map(v => ({ id: v.row.id, label: v.label, pain: v.health.pain && v.health.pain.level, down: v.health.down }))`);
  assert.ok(rows().length >= 2, "the sample has rows with HP");
  assert.equal(app.$$(".enc-hp.hurt").length, 0, "unhurt rows are plain");
  const [a] = rows();
  app.window.eval(`(() => { const e = S.table.encounters.find(x => x.status === "running"); e.rows.find(r => r.id === ${JSON.stringify(a.id)}).damage = 15; update(); })()`);
  const now = rows().find(r => r.id === a.id), hp = rowByName(app, a.label).querySelector(".enc-hp");
  assert.ok(now.pain >= 1 && !now.down, `fifteen damage puts ${a.label} at Pain 1 or more and not Down (Pain ${now.pain})`);
  assert.ok(hp.classList.contains("hurt"), "a hurt row's HP is hurt");
  const other = rows().find(r => r.id !== a.id);
  assert.ok(!rowByName(app, other.label).querySelector(".enc-hp").classList.contains("hurt"), "an unhurt row's isn't");
  assert.deepEqual(app.errors, []);
});

test("Q7 8: raw damage has one verb: Hurt", () => {
  const { app } = openRunning();
  const raw = app.$$("[data-edmg$='|1']");
  assert.ok(raw.length >= 3, "rows have the raw-damage button");
  for (const b of raw) assert.equal(b.textContent, "Hurt");
  assert.equal(app.$$("[data-erow] button").filter(b => b.textContent === "Take").length, 0, "no Take button on any row");
  app.click("[data-edmg$='|1']");
  assert.equal(app.$("[data-edmgn]").getAttribute("aria-label"), "HP lost");
  const data = readFileSync(new URL("../src/data/shadows-data.js", import.meta.url), "utf8");
  assert.match(data, /each row has \*\*Hit\*\*, \*\*Hurt\*\* and \*\*Heal\*\*/, "the help names Hit, Hurt and Heal");
  assert.deepEqual(app.errors, []);
});

test("Q7 9: Find leads with a Name matches group, and a place named for the word comes before every line that only mentions it", () => {
  const app = deadAirApp("sessions");
  app.click("[data-tfind]");
  type(app, "[data-findq]", "Achterberg");
  const hits = app.$$("#modal .find-hit");
  assert.ok(hits.length > 3, "the word is mentioned in several places");
  assert.equal(app.$("#modal .find-h").textContent.replace(/\s+\d+$/, "").trim(), "Name matches", "the first group is Name matches");
  const kinds = hits.map(b => b.dataset.fkind);
  const place = kinds.indexOf("place");
  assert.ok(place >= 0, "the place is a hit");
  for (const k of ["session", "interaction"]) {
    if (kinds.includes(k)) assert.ok(place < kinds.indexOf(k), `the place comes before every ${k} hit`);
  }
  assert.ok(hits[place].closest(".find-names"), "the place is in the Name matches group");
  assert.ok(hits[place].querySelector(".find-kind"), "and keeps its kind label");
  assert.deepEqual(app.errors, []);
});
