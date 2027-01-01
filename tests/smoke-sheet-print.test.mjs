/**
 * The printed sheet (order PS1, Decision 416): the character rested, the blank places to write in, and the list of what to pencil in.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot, stored } from "./harness.mjs";
import { Engine, D, openSheet, GM_ON, tableCard, clickIn } from "./smokekit.mjs";
import { ps1Kit, subjectOf } from "./ps1kit.mjs";

const ps1 = ps1Kit(Engine, D, subjectOf(Engine, D));
const json = v => JSON.stringify(v);

// One app renders every pair: the character crosses into the window's realm as JSON.
const app = boot();
const render = ch => app.window.eval(`renderPrintView(${ch ? json(ch) : "null"})`);
const docOf = html => { const d = app.doc.createElement("div"); d.innerHTML = html; return d; };
const withTitle = (root, title) => [...root.querySelectorAll(".p-section")].find(e => e.textContent === title);
const tableAfter = (root, title) => withTitle(root, title).nextElementSibling;
const rows = t => [...t.querySelectorAll("tbody tr")].map(tr => [...tr.children].map(td => td.textContent));
const named = n => ps1.sample().find(c => c.identity.name.startsWith(n));

test("PS1 7: hurt or rested, the same page", () => {
  for (const base of [...ps1.sample(), ...ps1.each()]) {
    const ch = ps1.kit(base), hurt = ps1.wreck(ch);
    assert.equal(render(hurt), render(ch), ch.identity.name);
  }
});

test("PS1 8: each printed number is the sheet's own, rested", () => {
  const wolf = ps1.each().find(c => c.identity.archetype === "werewolf");
  for (const base of [named("Dex"), named("Hollis"), wolf]) {
    const ch = ps1.wreck(ps1.kit(base)), r = Engine.restedCopy(ch), page = docOf(render(ch));
    assert.ok(Engine.painState(ch).level > Engine.painState(r).level, "the fixture isn't in Pain");
    const skills = new Map([...page.querySelectorAll("table.p-skilltable tbody tr:not(.p-cat)")].map(tr => [tr.children[0].textContent, tr.children[3].textContent]));
    for (const s of D.skills) assert.equal(skills.get(s.name), app.window.eval(`checkText(${json(Engine.skillLine(r, s.id))}, "")`), `${ch.identity.name}: ${s.name}`);
    const weapons = rows(tableAfter(page, "Weapons"));
    const lines = [...Engine.naturalAttacks(r).lines, ...r.weapons.map((w, i) => Engine.weaponLine(r, i)).filter(Boolean)];
    for (const l of lines) {
      const row = weapons.find(x => x[0].startsWith(l.name) && x[1]);
      assert.ok(row, `${ch.identity.name}: ${l.name} isn't on Loadout`);
      if (l.attack != null) assert.match(row[1], new RegExp(`^1d10${l.attack < 0 ? "−?-?" : "\\+"}${Math.abs(l.attack)}\\b`), `${ch.identity.name}: ${l.name}`);
    }
  }
});

test("PS1 9: printing leaves the character alone", () => {
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  const a = openSheet(ch, "main");
  let calls = 0; a.window.print = () => { calls++; };
  const before = json(stored(a)), audit = stored(a).audit.length;
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  a.window.dispatchEvent(new a.window.Event("beforeprint"));
  a.window.dispatchEvent(new a.window.Event("afterprint"));
  assert.equal(calls, 1);
  assert.equal(json(stored(a)), before);
  assert.equal(stored(a).audit.length, audit);
  assert.equal(a.window.eval("S.ch.audit.length"), audit);
  assert.equal(json(a.window.eval("S.ch.trackers")), json(stored(a).trackers), "the open character was written");

  // A seat's Print, and the browser's own from the seat's sheet.
  const t = Engine.newTable("Dead Air"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  ch.meta.id = "TAG-CCCC-CCCC-CCCC";
  assert.ok(Engine.importSeat(t, pid, ch).ok); t.audit = [];
  const key = "shadows.table.v1." + t.meta.id;
  const g = boot({ storage: { [key]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(g, "Dead Air").querySelector("[data-topen]").click();
  g.click(`[data-seat="${ch.meta.id}"]`);
  g.window.print = () => {};
  const table = g.window.localStorage.getItem(key), open = g.window.eval("JSON.stringify(S.table)");
  g.click("[data-roprint]");
  g.window.dispatchEvent(new g.window.Event("beforeprint"));
  assert.equal(g.window.localStorage.getItem(key), table);
  assert.equal(g.window.eval("JSON.stringify(S.table)"), open);
});

test("PS1 10: the current boxes are blank", () => {
  const ch = ps1.wreck(ps1.kit(named("Hollis")));
  for (const page of [docOf(render(ch)), docOf(render(null))]) {
    const stats = rows([...page.querySelectorAll("table.p-stats")][1]);
    for (const name of ["WILL", "TOL", "LUCK", "SAN %"]) assert.equal(stats.find(r => r[1] === name)[3], "", `${name} Current`);
    assert.equal(page.querySelectorAll(".p-box.on").length, 0, "a Condition is ticked");
    const field = [...page.querySelectorAll(".p-field")].find(f => f.querySelector(".p-label").textContent === "Current HP");
    assert.equal(field.querySelector(".p-line").textContent, "");
  }
  const page = docOf(render(ch));
  const armor = rows(tableAfter(page, "Armor")).filter(r => r[0]);
  assert.ok(armor.length);
  for (const r of armor) if (r[3]) assert.match(r[3], /^__ \/ \d+( scrap)?$/, `${r[0]}: ${r[3]}`);
  assert.match(tableAfter(page, "Gear").textContent, /__\/\d+ charges/);
  assert.doesNotMatch(tableAfter(page, "Gear").textContent, /\d\/\d+ charges/);
  for (const b of page.querySelectorAll(".p-hl")) assert.match(b.textContent, /^[0−-]?\d*__\/\d+$/, b.textContent);
  assert.doesNotMatch(page.textContent, /Integrating|Rejected|fried|Compromised/i);
});

test("PS1 10b: the Pain note names only what never goes away", () => {
  const ch = subjectOf(Engine, D)();
  const note = c => docOf(render(c)).querySelector(".p-hlbands").parentElement.querySelector(".p-note").textContent;
  assert.equal(note(ch), "The number in each box is your Pain penalty there.");
  ch.trackers.damage = 30;
  assert.equal(note(ch), "The number in each box is your Pain penalty there.");
  ch.disadvantages.push({ id: "terminal-disease", rank: 1, notes: "" });
  assert.equal(note(ch), "Totals already include Pain Level 1 (Terminal Disease).");
  assert.equal(note(null), "The number in each box is your Pain penalty there.");
  ch.identity.archetype = "vampire"; ch.disadvantages = []; ch.creation.powerLevel = "wcd";
  assert.equal(note(ch), "The number in each box is your Pain penalty there. Withering damage only.");
});

test("PS1 11: a Werewolf's form is on paper", () => {
  const wolf = ps1.each().find(c => c.identity.archetype === "werewolf");
  const title = "Forms. The rest of this sheet is your unshifted self.";
  const human = render(wolf);
  const shifted = JSON.parse(json(wolf)); shifted.panelData.form = "Werewolf";
  assert.equal(render(shifted), human, "the form printed from is on paper");
  const page = docOf(human), row = rows(tableAfter(page, title))[0];
  assert.equal(row[0], "Werewolf");
  assert.match(row[1], /Claws 1d10\+\d+, \d+ \(BOD\+\d+\)/);
  assert.match(row[1], /Fangs 1d10\+\d+, \d+/);
  assert.doesNotMatch(row[1], /the form ends/, "a rule that reads on paper as if it had happened (Ken, 2027-01-01)");
  for (const ch of [...ps1.sample().filter(c => c.identity.archetype !== "werewolf"), ...ps1.each().filter(c => c.identity.archetype !== "werewolf")])
    assert.ok(!withTitle(docOf(render(ch)), title), `${ch.identity.name} has a Forms table`);
  assert.ok(!withTitle(docOf(render(null)), title), "the blank sheet has a Forms table");
});

const tick = () => new Promise(r => setTimeout(r, 20));
const dialog = a => a.$("#modal[open]");
const press = a => a.doc.dispatchEvent(new a.window.Event("pointerup", { bubbles: true }));

test("PS1 14: the list opens after a print, once", async () => {
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  const a = openSheet(ch, "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
  assert.match(a.$("#modal .modal-body p").textContent, /^These change in play, so they aren't printed\. Pencil them onto Dex .*'s sheet\.$/);
  assert.match(a.$("#modal").textContent, /Front page/);
  a.click("#modal [data-modalclose]");
  assert.equal(a.doc.activeElement, a.$("[data-menu-toggle]"), "focus goes back to the menu button");
  press(a); a.window.dispatchEvent(new a.window.Event("afterprint")); await tick();
  assert.ok(!dialog(a), "it opened twice for one print");

  // The browser's own Print, and a print() that returns with no afterprint: the next press opens it.
  a.window.print = () => {};
  a.window.dispatchEvent(new a.window.Event("beforeprint")); await tick();
  assert.ok(!dialog(a), "it opened before the print window closed");
  press(a); await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
  a.click("#modal [data-modalclose]");

  // Another dialog goes first.
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  a.window.eval(`openModal({ title:"Other", html:"<p>x</p>" })`);
  a.window.dispatchEvent(new a.window.Event("afterprint")); await tick();
  assert.equal(a.$("#modal-title").textContent, "Other");
  a.window.eval("closeModal()"); await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
});

test("PS1 14b: nothing to write in, and prints that aren't a character, open nothing", async () => {
  const a = openSheet(named("Kit"), "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.ok(!dialog(a), "Kit has nothing to pencil in");
  a.window.eval("printSheet(null)"); press(a); await tick();
  assert.ok(!dialog(a), "the blank sheet opened a list");
  const h = openSheet(ps1.wreck(ps1.kit(named("Dex"))), "main");
  h.window.print = () => { h.window.dispatchEvent(new h.window.Event("afterprint")); };
  h.window.eval("printSkims()"); press(h); await tick();
  assert.ok(!dialog(h), "the skims opened a list");
  // A seat's Print lists; the table page's own Print doesn't.
  const ch = ps1.wreck(ps1.kit(named("Dex"))), t = Engine.newTable("Dead Air"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  ch.meta.id = "TAG-CCCC-CCCC-CCCC";
  assert.ok(Engine.importSeat(t, pid, ch).ok); t.audit = [];
  const g = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  g.window.print = () => { g.window.dispatchEvent(new g.window.Event("afterprint")); };
  tableCard(g, "Dead Air").querySelector("[data-topen]").click();
  g.window.dispatchEvent(new g.window.Event("beforeprint")); press(g); await tick();
  assert.ok(!dialog(g), "the table page opened a list");
  g.click(`[data-seat="${ch.meta.id}"]`);
  g.click("[data-roprint]"); await tick();
  assert.equal(g.$("#modal-title").textContent, "Pencil these in");
  g.click("#modal [data-modalclose]");
  // The browser's own Print, from the seat's sheet.
  g.window.dispatchEvent(new g.window.Event("beforeprint")); g.window.dispatchEvent(new g.window.Event("afterprint")); await tick();
  assert.ok(dialog(g), "Ctrl+P on a seat's sheet opened no list");
});

test("PS1 15: a hostile name in the list is text", async () => {
  const bad = '<img src=x onerror="window.pwned=1">';
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  ch.identity.name = bad;
  ch.armor[0].name = bad; ch.armor[0].custom = true; delete ch.armor[0].id; ch.armor[0].integrity = 5; ch.armor[0].integrityLoss = 2;
  const a = openSheet(Engine.migrate(ch), "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.equal(a.$("#modal img"), null);
  assert.match(a.$("#modal").textContent, /<img src=x/);
  assert.equal(a.window.pwned, undefined);
});

test("PS1 10c: scrapped worn armor reads as scrap on the front, and worn-down armor keeps its maximum", () => {
  const row = ch => { const d = docOf(render(ch)); return [...d.querySelectorAll("tr")].find(r => r.cells[0].textContent === "Torso"); };
  const ch = ps1.each().find(c => c.identity.archetype === "arcanist");
  ch.armor.push({ id: "kevlar-vest", worn: true, upgrades: [], integrityLoss: 99 });
  const worn = row(ch);
  assert.match(worn.cells[2].textContent, /^\d+$/);
  assert.ok(!worn.cells[1].classList.contains("p-res-off"));
  ch.armor[0].scrapped = true;
  const gone = row(ch);
  assert.equal(gone.cells[2].textContent, "scrap");
  assert.ok(gone.cells[1].classList.contains("p-res-off"), "its RES isn't struck");
});
