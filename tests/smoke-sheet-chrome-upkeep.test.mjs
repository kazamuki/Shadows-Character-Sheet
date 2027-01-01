/**
 * CH5 (Decision 356): Maintenance and Rejection, in jsdom against the built single-file artifact. Loadout's note, due line and
 * Maintenance dialog, the Downtime question on Log a session, the Rejected chip in Loadout, the Chrome popover and print, Cyber Psion's one
 * line, and Help's Rejection. The engine's numbers are pinned in engine.test.mjs; this file pins what the sheet draws, asks and writes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, D, lockedCharacter, openSheet, activeChar, focused, type } from "./smokekit.mjs";

const ok = r => { assert.equal(r.ok, true, r.why); return r; };
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const undo = app => app.click("[data-toastundo]");
const change = (app, el) => el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
/** A locked Professional with a Class I NCI (integrating 2) and Chop, a chopshop implant: the order's §10 character. */
function chopper({ kit = false, psion = false } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.archetypeChoices.specialization = [];
  if (psion) ch.progression.milestones.major.push({ id: "__a" }, { id: "__b" }, { id: "cyber-psion" });
  ok(Engine.installCyberware(ch, { category: "nci", class: "class-i" }));
  ok(Engine.installCyberware(ch, { category: "implant", name: "Chop", location: "torso", energy: 1, shop: { name: "Rip", chopshop: true, discount: 25 } }));
  if (kit) ch.gear.push({ id: "cybernetics-maintenance-kit", qty: 1, notes: "" });
  return ch;
}
const row = (app, name) => [...app.$$("#main [data-cyrow]")].find(r => r.querySelector("b").textContent === name);

test("CH5 13: Loadout shows the playtest note, the due line and Maintenance's numbers", () => {
  const app = openSheet(chopper({ kit: true }), "loadout");
  assert.match(flat(app.$("#main [data-cynote]")), /rules the book is still trying out/);
  assert.match(flat(app.$("#main [data-cydue]")), /^Combat trauma: a chopshop install\. /);
  app.click("#main [data-cy-maint]");
  const dlg = flat(app.$("#modal"));
  for (const want of ["Cybernetics check, Difficulty 20 (a chopshop part)", "−2: Chop's first check after a chopshop install", "+5 with a Cybernetics Maintenance Kit · you carry one",
    "Your Cybernetics: rank 0. Rank 0 still rolls.", "It clears Rejection, brings Fried parts back and takes a session off Integration."]) assert.ok(dlg.includes(want), want);
  assert.deepEqual(app.errors, []);
});

test("CH5 14: Maintenance passed is one commit, its label says what moved, and one Undo puts it back", () => {
  const app = openSheet(chopper(), "loadout");
  app.click("#main [data-cy-maint]");
  const n = activeChar(app).audit.length;
  app.click('#modal [data-cy-maintgo="pass"]');
  assert.equal(activeChar(app).audit.length, n + 1);
  assert.match(last(app).label, /^Maintenance passed/);
  assert.equal(app.$("#main [data-cydue]"), null);
  assert.equal(focused(app), app.$("#main [data-cy-maint]"));
  undo(app);
  const ch = activeChar(app);
  assert.deepEqual(ch.trackers.chrome.trauma, ["chopshop"]);
  assert.equal(ch.cyberware.find(r => r.name === "Chop").postOp, true);
  assert.ok(app.$("#main [data-cydue]"));
  assert.deepEqual(app.errors, []);
});

test("CH5 15: Log a session asks about Downtime and waits for an answer", () => {
  const app = openSheet(chopper(), "progression");
  type(app, "[data-seshours]", "3");
  const go = () => app.$("[data-seslog]"), why = () => flat(app.$("[data-seswhy]"));
  assert.ok(app.$("[data-sesdowntime]"));
  assert.equal(go().disabled, true);
  assert.equal(why(), "Say how Downtime went for your chrome.");
  const radio = v => { const el = app.$(`[name="sesdown"][value="${v}"]`); el.checked = true; change(app, el); };
  radio("rfail");
  const chopBox = () => [...app.$$("[data-sesrejpart]")].find(b => /Chop/.test(b.closest("label").textContent));
  assert.equal(app.$("[data-sesrej]").hidden, false);
  assert.equal(chopBox().checked, true);
  chopBox().checked = false; change(app, chopBox());
  assert.equal(go().disabled, true);
  assert.equal(why(), "Tick the hardware that rejected.");
  chopBox().checked = true; change(app, chopBox());
  assert.equal(go().disabled, false);
  go().click();
  assert.match(last(app).label, /Rejected: Chop\.?$/);
  assert.equal(app.$("[data-sesdowntime]"), null);
  app.click('[data-sec="loadout"]');
  assert.ok(row(app, "Chop").querySelector("[data-cyrejected]"));
  assert.deepEqual(app.errors, []);
});

test("CH5 16: a Rejected part says so in the Chrome popover and print", () => {
  const ch = chopper();
  ch.cyberware.find(r => r.name === "Chop").rejected = true;
  const app = openSheet(ch, "main");
  app.click('#main [data-vpop="chrome"]');
  assert.match(flat(app.$("#vpop")), /Rejected: −1 to checks using it/);
  const box = app.doc.createElement("div"); box.innerHTML = app.window.renderPrintView(activeChar(app));
  const page = [...box.querySelectorAll(".p-page")].find(p => /Cybernetics/.test(p.querySelector(".p-name").textContent));
  assert.doesNotMatch(page.textContent, /Rejected/, "Maintenance mends it, so the paper leaves it off (Decision 416)");
  assert.ok(Engine.pencilList(activeChar(app)).some(l => l.page === "chrome" && l.what === "Chop" && l.now === "Rejected"));
  assert.deepEqual(app.errors, []);
});

test("CH5 17: Cyber Psion sees no Maintenance", () => {
  const ch = chopper({ psion: true });
  assert.equal(JSON.stringify(ch.trackers.chrome.trauma), "[\"chopshop\"]", "trauma is stored, and ignored");
  const app = openSheet(ch, "loadout");
  assert.match(flat(app.$("#main")), /Your chrome needs no Maintenance: Cyber Psion\./);
  for (const sel of ["[data-cy-maint]", "[data-cydue]", "[data-cynote]", "[data-cyrejected]"]) assert.equal(app.$(`#main ${sel}`), null, sel);
  app.click('[data-sec="progression"]');
  type(app, "[data-seshours]", "2");
  assert.equal(app.$("[data-sesdowntime]"), null);
  assert.equal(app.$("[data-seslog]").disabled, false);
  assert.deepEqual(app.errors, []);
});

test("CH5 18: Help has Rejection in the book's words", () => {
  const app = openSheet(chopper(), "loadout");
  app.click("[data-shelp]"); app.click("#ghelp [data-hwords]");
  const text = flat(app.$("#ghelp"));
  assert.ok(text.includes("Rejection"));
  assert.ok(text.includes("Tissue hostility toward foreign hardware, prevented through routine Maintenance and risking performance loss when neglected."));
  assert.ok(D.gameTerms.some(t => t.id === "rejection"));
  assert.deepEqual(app.errors, []);
});

test("CH5: a Downtime answer of Maintained runs it at the log, with two Integration passes", () => {
  const app = openSheet(chopper(), "progression");
  type(app, "[data-seshours]", "3");
  const el = app.$('[name="sesdown"][value="pass"]'); el.checked = true; change(app, el);
  assert.equal(app.$("[data-sesrej]").hidden, true);
  app.$("[data-seslog]").click();
  assert.match(last(app).label, /Maintenance passed/);
  const ch = activeChar(app), chop = ch.cyberware.find(r => r.name === "Chop");
  assert.deepEqual([chop.integrating, "postOp" in chop, ch.trackers.chrome.trauma], [0, false, undefined]);
  assert.deepEqual(app.errors, []);
});
