/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: S32, GM mode's loose ends (Decisions 328, 329, 330). An unnamed seat's label on the page, the browser's own
 * Print (beforeprint) on a table page, a seat's sheet and the player's sheet, and a struck RES on paper. Every test reads what
 * the page draws; S.table is read only to say what was stored.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, GM_ON, lockedCharacter, deadAirApp } from "./smokekit.mjs";

const PRIYA = "TAG-S7GW-10QH-HW76", MARA = "TAG-6909-DCC1-2V6T";
const ev = (app, expr) => app.window.eval(expr);
const fire = (app, name) => app.window.dispatchEvent(new app.window.Event(name));

test("328: an unnamed seat's card and page read '<player>'s character' with its TAG beneath, and naming it changes both", () => {
  const app = deadAirApp("players");
  const card = () => app.$(`[data-seatcard="${PRIYA}"]`);
  // Priya's seat is retired: it sits in her folded group.
  assert.equal(card().querySelector(".cast-open").textContent, "Priya Raman's character");
  assert.match(card().textContent, new RegExp(PRIYA), "its TAG shows beneath");
  assert.doesNotMatch(card().querySelector(".cast-open").textContent, /TAG-/);
  app.click(`[data-seatcard="${PRIYA}"] .cast-open`);
  assert.equal(app.$("[data-seath]").textContent, "Priya Raman's character");
  assert.match(app.$("[data-seatblock]").textContent, new RegExp(PRIYA));
  // Name it: the heading, and the card once back, change.
  ev(app, `tableChange(() => { Engine.setSeat(S.table, ${JSON.stringify(PRIYA)}, { names: ["Ruth Adair"] }); }); renderTable();`);
  assert.equal(app.$("[data-seath]").textContent, "Ruth Adair");
  assert.deepEqual(app.errors, []);
});

test("328: Activity says 'Seated <player>'s character' for an unnamed file", async () => {
  const app = deadAirApp("players");
  const f = lockedCharacter(); f.identity.name = ""; f.meta.id = "TAG-ZZZZ-ZZZZ-ZZZZ"; f.meta.updated = "2026-10-02T10:00:00.000Z";
  const pid = ev(app, `S.table.players.find(p => p.name === "Priya Raman").id`);
  const r = ev(app, `JSON.stringify((() => { const x = Engine.importSeat(S.table, ${JSON.stringify(pid)}, ${JSON.stringify(f)}); return { ok: x.ok, name: x.name }; })())`);
  assert.deepEqual(JSON.parse(r), { ok: true, name: "Priya Raman's character" });
});

test("329: beforeprint on a table page prepares it once, the Print button doesn't prepare twice, and afterprint puts it back", () => {
  const app = deadAirApp("sessions");
  ev(app, `S.sessOpen = Engine.sessionList(S.table).find(s => !s.close).id; renderTable();`);
  const fold = () => app.$("details.sess-debrief");
  const was = fold().open;
  // The browser's own Print: beforeprint, then the capture, then afterprint.
  fire(app, "beforeprint");
  assert.equal(app.doc.body.classList.contains("table-print"), true);
  assert.equal(fold().open, true, "the folds that hold the page's words are open");
  assert.equal(app.$("#printSheet").innerHTML, "", "#printSheet is not filled for a table page");
  fire(app, "afterprint");
  assert.equal(app.doc.body.classList.contains("table-print"), false);
  assert.equal(fold().open, was, "the fold is as it was");
  // The button: prepares, then print() fires beforeprint as a browser does. Prepared once.
  let prepared = 0;
  ev(app, `window.__prep = prepareTablePrint; prepareTablePrint = function () { const r = window.__prep(); if (r) window.__n = (window.__n || 0) + 1; return r; };`);
  app.window.print = () => fire(app, "beforeprint");
  app.click("[data-tprint]");
  prepared = ev(app, "window.__n || 0");
  assert.equal(prepared, 1, "the button's path prepared once, beforeprint added nothing");
  fire(app, "afterprint");
  assert.equal(app.doc.body.classList.contains("table-print"), false);
  assert.deepEqual(app.errors, []);
});

test("329: beforeprint on a list tab prints that page as it reads, and on Home it does nothing", () => {
  const app = deadAirApp("cast");
  fire(app, "beforeprint");
  assert.equal(app.doc.body.classList.contains("table-print"), true);
  fire(app, "afterprint");
  assert.equal(app.doc.body.classList.contains("table-print"), false);
  const home = boot({ storage: GM_ON });
  fire(home, "beforeprint");
  assert.equal(home.doc.body.classList.contains("table-print"), false);
  assert.equal(home.$("#printSheet").innerHTML, "");
});

test("329: beforeprint on a seat's read-only sheet fills #printSheet with that character, and the player's own sheet does too", () => {
  const app = deadAirApp("players");
  app.click(`[data-seatcard="${MARA}"] .cast-open`);
  assert.ok(app.$("[data-rosheeth]"), "the read-only sheet is open");
  fire(app, "beforeprint");
  assert.equal(app.doc.body.classList.contains("table-print"), false, "a character's print is not the page's");
  assert.match(app.$("#printSheet").textContent, /Mara Okonkwo/);
  const ch = Engine.migrate(lockedCharacter());
  ch.identity.name = "Quill";
  const sheet = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
  sheet.$$("#main button").find(b => /Open sheet/.test(b.textContent)).click();
  assert.equal(sheet.$("#printSheet").innerHTML, "");
  fire(sheet, "beforeprint");
  assert.match(sheet.$("#printSheet").textContent, /Quill/);
});

test("W157: print strikes RES for a scrapped body piece, on Defense and the Armor table, and keeps the number; a Compromised one isn't struck", () => {
  const ch = Engine.migrate(lockedCharacter());
  ch.armor = [{ id: "reinforced-denim-vest", worn: true, integrityLoss: 0 }];
  const sheet = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
  sheet.$$("#main button").find(b => /Open sheet/.test(b.textContent)).click();
  const covered = sheet.window.eval("Engine.armorState(S.ch).worn.coverage.length");
  // Each table by its headings: Defense starts at Location, the Armor table has Worn. RES is the second cell of one, the third of the other.
  const res = () => {
    fire(sheet, "beforeprint");
    const table = has => sheet.$$("#printSheet table").find(t => has([...t.querySelectorAll("th")].map(h => h.textContent)));
    const cells = (t, i) => [...t.querySelectorAll("tbody tr")].map(r => r.cells[i]).filter(td => td && /^\+\d+$/.test(td.textContent.trim()));
    return { defense: cells(table(h => h[0] === "Location"), 1), armor: cells(table(h => h.includes("Worn")), 2) };
  };
  const struck = tds => tds.filter(td => td.classList.contains("p-res-off")).length;
  const check = (what, want) => {
    const r = res();
    assert.equal(r.defense.length, covered, what + ": Defense keeps its numbers");
    assert.equal(r.armor.length, 1, what + ": the Armor row keeps its number");
    assert.deepEqual([struck(r.defense), struck(r.armor)], want, what);
  };
  assert.ok(covered > 0);
  check("a sound piece", [0, 0]);
  sheet.window.eval("S.ch.armor[0].integrityLoss = 999");
  assert.ok(sheet.window.eval("Engine.armorState(S.ch).worn.compromised"), "the piece is Compromised");
  check("Compromised, not scrapped", [0, 0]);
  sheet.window.eval("S.ch.armor[0].scrapped = true");
  check("scrapped", [covered, 1]);
});
