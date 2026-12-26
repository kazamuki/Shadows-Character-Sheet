/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: a seat's copy on the real sheet, read-only (Decision 256). The guard is E3: a press,
 * a key or a typed value on any tab changes nothing the table or the roster holds.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, D, GM_ON, lockedCharacter, tableCard, clickIn, tipShown, charKeys, wizCss, boundFixture, openSheet as ownSheet } from "./smokekit.mjs";

const CY_TAG = "TAG-CCCC-CCCC-CCCC", AR_TAG = "TAG-DDDD-DDDD-DDDD";
const SECTIONS = ["main", "skills", "character", "trackers", "progression", "loadout", "notes"];

/** A Cyborg with damage taken, two Conditions, a note and one audit entry; its Loadout writes panelData into what it draws. */
function cyborg(updated = "2026-10-02T10:00:00.000Z") {
  const ch = lockedCharacter();
  ch.identity.name = "Chrome"; ch.identity.archetype = "cyborg";
  ch.meta.id = CY_TAG; ch.meta.updated = updated;
  ch.trackers.damage = 4;
  ch.notes = "Owes Ivo a favour.";
  Engine.addCondition(ch, { id: "bleeding" });
  Engine.addCondition(ch, { id: "stunned" });
  Engine.recordAction(ch, "edit", "Took a hit", { trackers: { damage: 0 } });
  return ch;
}
/** An Arcanist with a spell in the Grimoire. */
function arcanist(updated = "2026-10-02T10:00:00.000Z") {
  const ch = lockedCharacter();
  ch.identity.name = "Wren"; ch.meta.id = AR_TAG; ch.meta.updated = updated;
  const sp = D.spells && D.spells[0];
  if (sp) Engine.addSpell(ch, sp.id);
  return ch;
}
function tableWith(...chars) {
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  for (const c of chars) assert.ok(Engine.importSeat(t, pid, c).ok);
  t.audit = [];
  return { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON };
}
function open(chars = [cyborg(), arcanist()]) {
  const app = boot({ storage: tableWith(...chars) });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  return app;
}
const ev = (app, expr) => app.window.eval(expr);
const tableJson = app => ev(app, "JSON.stringify(S.table)");
const storedTable = app => { const ls = app.window.localStorage; for (let i = 0; i < ls.length; i++) if (ls.key(i).startsWith("shadows.table.v1.")) return ls.getItem(ls.key(i)); return null; };
const openSheet = (app, tag = CY_TAG) => app.click(`[data-seat="${tag}"]`);
const tabs = app => app.$$("[data-rotab]");
const goTab = (app, id) => app.click(`[data-rotab="${id}"]`);
const seatedOnly = chars => {
  const storage = tableWith(...chars), key = Object.keys(storage).find(k => k.startsWith("shadows.table.v1."));
  storage[key].table.copies = [];
  return storage;
};

test("256: a card with a copy opens its read-only sheet on Main, and Back lands on the card", () => {
  const app = open();
  openSheet(app);
  const h1 = app.$("#main h1[data-rosheeth]");
  assert.equal(h1.textContent, "Chrome");
  assert.equal(app.doc.activeElement, h1);
  assert.match(app.$("#main").textContent, /Read only · File from .+ · Imported/);
  assert.match(app.$("#main").textContent, /Brogan/);
  assert.equal(app.$('[data-rotab="main"]').getAttribute("aria-current"), "page");
  app.click("[data-seatback]");
  assert.equal(app.doc.activeElement, app.$(`[data-seat="${CY_TAG}"]`));
  assert.deepEqual(app.errors, []);
});

test("256: every tab but Admin draws on the read-only sheet, from the copy", () => {
  const app = open();
  openSheet(app);
  assert.deepEqual(tabs(app).map(b => b.textContent.trim()), ["Main", "Skills", "Character", "Trackers", "Progression", "Loadout", "Notes"]);
  for (const id of SECTIONS) {
    goTab(app, id);
    assert.ok(app.$("[data-rosheet]").children.length > 0, id);
    assert.doesNotMatch(app.$("[data-rosheet]").textContent, /can't show this tab/, id);
    assert.equal(app.$(`[data-rotab="${id}"]`).getAttribute("aria-current"), "page");
  }
  assert.equal(app.$('[data-rotab="admin"]'), null);
  assert.deepEqual(app.errors, []);
});

test("256: HP past zero reads on the sheet as it does on the card", () => {
  const ch = cyborg();
  ch.trackers.damage = Engine.health(ch).total + 7;
  const app = open([ch]);
  const cardText = app.$("[data-seatcard]").textContent;
  openSheet(app);
  goTab(app, "skills");
  assert.match(app.$('[data-rosheet] [data-vpop="hp"]').textContent, /−7/);
  assert.match(cardText, /HP −7\//);
});

test("256: no press on the read-only sheet writes", () => {
  const app = open();
  openSheet(app);
  const before = tableJson(app), beforeStored = storedTable(app), audit = ev(app, "S.table.audit.length");
  const check = where => {
    assert.equal(ev(app, "S.ch"), null, `S.ch after ${where}`);
    assert.deepEqual(charKeys(app), [], `a roster key after ${where}`);
    assert.equal(tableJson(app), before, `S.table in memory after ${where}`);
    assert.equal(storedTable(app), beforeStored, `the stored table after ${where}`);
    assert.equal(ev(app, "S.table.audit.length"), audit, `the activity log after ${where}`);
    const toast = app.$("#undotoast");
    assert.ok(!toast || toast.hidden, `an undo toast after ${where}`);
  };
  let pressed = 0, typed = 0;
  for (const id of SECTIONS) {
    goTab(app, id);
    const body = () => app.$("[data-rosheet]");
    for (const b of [...body().querySelectorAll("button")]) {
      if (!b.isConnected || b.matches("[data-gotab]")) continue;   // a go-to moves to another tab, and each tab is visited here
      clickIn(app, b); pressed++;
      if (!app.$(`[data-rotab="${id}"][aria-current]`)) goTab(app, id);
      check(`${id}: ${b.textContent.trim().slice(0, 20)}`);
    }
    for (const el of [...body().querySelectorAll("input, textarea, select")]) {
      if (!el.isConnected) continue;
      if (el.tagName === "SELECT") { if (el.options.length > 1) el.value = el.options[el.options.length - 1].value; }
      else if (el.type === "checkbox" || el.type === "radio") el.checked = !el.checked;
      else el.value = "9";
      el.dispatchEvent(new app.window.Event("input", { bubbles: true }));
      el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
      typed++;
      check(`${id}: a ${el.tagName} change`);
    }
  }
  assert.ok(pressed > 100 && typed > 5, `it pressed ${pressed} and changed ${typed}`);
  assert.deepEqual(app.errors, []);
});

test("256: every live control on the read-only sheet only reads", () => {
  const app = open();
  openSheet(app);
  const readers = ev(app, "RO_READERS");
  for (const id of SECTIONS) {
    goTab(app, id);
    const body = app.$("[data-rosheet]");
    for (const el of body.querySelectorAll("button, select")) assert.ok(el.disabled || el.matches(readers), `${id}: live ${el.tagName} ${el.textContent.trim().slice(0, 20)}`);
    for (const el of body.querySelectorAll("input")) {
      if (["checkbox", "radio", "file", "range", "button", "submit"].includes(el.type)) assert.ok(el.disabled, `${id}: live ${el.type}`);
      else assert.ok(el.readOnly || el.matches("[data-skillfind]"), `${id}: writable ${el.type}`);   // Q5: the Skills filter, and only it, is a field that reads: it hides rows and writes nothing
    }
    for (const el of body.querySelectorAll("textarea")) assert.ok(el.readOnly, `${id}: writable textarea`);
  }
});

test("256: a stat's tip reads the copy on the read-only sheet", () => {
  const app = open();
  openSheet(app);
  const trigger = app.$('[data-rosheet] [data-tip="stat"]');
  assert.ok(trigger, "Main has a stat tip");
  assert.ok(!trigger.disabled, "a tip trigger stays enabled");
  trigger.focus();
  const name = Engine.statReading(Engine.seatCharacter(JSON.parse(tableJson(app)), CY_TAG), trigger.dataset.term).name;
  assert.match(tipShown(app), new RegExp(`${name} 5`));
  assert.notEqual(ev(app, "tipChar()"), null);
  app.click("[data-seatback]");
  assert.equal(ev(app, "tipChar()"), null, "once the page is left, nothing is left to read");
  openSheet(app);
  app.click("[data-menu-toggle]"); app.click("[data-thome]");
  assert.equal(ev(app, "S.screen"), "home");
  assert.equal(ev(app, "tipChar()"), null, "nor once the table is closed from the sheet");
});

test("256: a seat with no copy opens its page, with no Read the sheet", () => {
  const app = boot({ storage: seatedOnly([cyborg()]) });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  app.click(`[data-seat="${CY_TAG}"]`);
  assert.ok(app.$("[data-seatblock]"), "the seat's page");
  assert.equal(app.$("[data-seatread]"), null);
  assert.equal(app.$("[data-rosheet]"), null);
  assert.equal(app.doc.activeElement, app.$("h1[data-seath]"));
});

test("256: Seat and Read the sheet move between the two, each landing on its h1", () => {
  const app = open();
  openSheet(app);
  app.click("[data-roseat]");
  assert.ok(app.$("[data-seatblock]"));
  assert.equal(app.doc.activeElement, app.$("h1[data-seath]"));
  app.click("[data-seatread]");
  assert.ok(app.$("[data-rosheet]"));
  assert.equal(app.doc.activeElement, app.$("h1[data-rosheeth]"));
  goTab(app, "trackers");
  app.click("[data-roseat]");
  app.click("[data-seatread]");
  assert.equal(app.$('[data-rotab="main"]').getAttribute("aria-current"), "page", "it opens on Main");
  app.click("[data-seatback]");
  assert.ok(app.$("[data-seatcard]"));
});

test("256: Find opens a seat the way its card does", () => {
  const app = open();
  ev(app, `openFound("seat", ${JSON.stringify(CY_TAG)})`);
  assert.ok(app.$("[data-rosheet]"));
  assert.equal(app.doc.activeElement, app.$("h1[data-rosheeth]"));
  const bare = boot({ storage: seatedOnly([cyborg()]) });
  tableCard(bare, "Dead Air").querySelector("[data-topen]").click();
  ev(bare, `openFound("seat", ${JSON.stringify(CY_TAG)})`);
  assert.ok(bare.$("[data-seatblock]"), "no copy: its page, as the card does");
});

test("256: the sheet goes with its seat", () => {
  const app = open([cyborg()]);
  ev(app, `tableChange(() => { Engine.importSeat(S.table, S.table.players[0].id, ${JSON.stringify(arcanist())}); }, true, "Seated Wren")`);
  openSheet(app, AR_TAG);
  assert.ok(app.$("[data-rosheet]"));
  assert.equal(ev(app, "S.table.audit.at(-1).label"), "Seated Wren");
  ev(app, "undoTableEntry(S.table, S.table.audit.at(-1))");
  assert.equal(app.$("[data-rosheet]"), null);
  assert.ok(app.$("[data-seatcard]"), "the Players tab");
  assert.equal(ev(app, "S.seatSheet"), null);
});

test("256: Print prints the copy", () => {
  const app = open();
  let calls = 0;
  app.window.print = () => { calls++; };
  openSheet(app);
  app.click("[data-roprint]");
  assert.equal(calls, 1);
  assert.match(app.$("#printSheet").textContent, /Chrome/);
  assert.equal(app.doc.activeElement, app.$("[data-roprint]"));
});

test("256: drawing the read-only sheet leaves S, saveFailed and the table's banner as they were", () => {
  const app = open();
  ev(app, "Storage.prototype.setItem = () => { throw new Error('full'); }");   // every save from here fails, so saveFailed is true when the sheet draws
  openSheet(app);
  assert.equal(ev(app, "saveFailed"), true);
  const text = app.$("#main").textContent;
  assert.equal((text.match(/This browser couldn't save your last change\. Export the table now/g) || []).length, 1, "the table's banner shows once");
  assert.doesNotMatch(text, /Export the character now/);
  assert.equal(ev(app, "saveFailed"), true);
  assert.equal(ev(app, "S.admin"), false);
  assert.equal(ev(app, "S.section"), "main");
  assert.equal(ev(app, "S.ch"), null);
  ev(app, "S.importIssues = ['an old issue']; S.importSticky = true");
  goTab(app, "skills");
  assert.deepEqual(JSON.parse(ev(app, "JSON.stringify(S.importIssues)")), ["an old issue"], "S.importIssues is as it was");
});

test("256: a table change after reading a sheet adds nothing to the roster", () => {
  const app = open();
  openSheet(app);
  goTab(app, "loadout");
  app.click("[data-seatback]");
  app.click('[data-tsec="notes"]');
  app.click("[data-tnew]");
  assert.deepEqual(charKeys(app), []);
  app.click('[data-tsec="players"]');
  const el = app.$("[data-pyadd-name]"); el.value = "Ivo";
  app.click("[data-pyadd]");
  assert.deepEqual(charKeys(app), []);
  assert.equal(ev(app, "S.ch"), null);
});

test("256: the player's own sheet keeps its readers", () => {
  const ch = lockedCharacter();
  ch.identity.name = "Own";
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "skills" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent)).dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="skills"]');
  const sd = app.$("[data-skilldesc]");
  assert.ok(sd, "a skill with a description toggle");
  const row = app.$(`[data-descrow="${sd.dataset.skilldesc}"]`), was = row.hidden;
  app.click(`[data-skilldesc="${sd.dataset.skilldesc}"]`);
  assert.equal(row.hidden, !was, "a skill's description toggles");
  app.click('[data-sec="trackers"]');
  const dd = app.$("[data-derivdesc]");
  if (dd) { const r = app.$(`[data-derivrow="${dd.dataset.derivdesc}"]`), w = r.hidden; app.click(`[data-derivdesc="${dd.dataset.derivdesc}"]`); assert.equal(r.hidden, !w, "a derivation toggles"); }
  assert.deepEqual(app.errors, []);
});

// U4 (finding 36): the copy is the page's, not a second one stacked on it.
test("U4: the seat copy names its seat once, and its disabled controls read as disabled", () => {
  const app = open();
  openSheet(app);
  const main = app.$("#main");
  const named = [...main.querySelectorAll("h1, h2, h3, .step-title")].filter(h => h.textContent.trim() === "Chrome");
  assert.equal(named.length, 1, "the name is drawn more than once");
  assert.equal(named[0].matches("h1[data-seath]"), true, "the page's own h1 is the one that stays");
  assert.match(wizCss(), /h1\.step-title\{font-family:var\(--display\)/, "the page's h1 is the display face");
  // Every tab keeps it to one, and the sheet's own tabs are the quiet row: a label, no icons.
  for (const id of SECTIONS) { goTab(app, id); assert.equal([...app.$("#main").querySelectorAll("h1")].filter(h => h.textContent.trim() === "Chrome").length, 1, id); }
  assert.equal(app.$(".ro-label").textContent, "Sheet");
  assert.equal(app.$(".ro-tabs .tico"), null, "the copy's tabs still carry icons");
  assert.equal(app.$(".ro-tabs").getAttribute("aria-labelledby"), "ro-tabs-l");
  // A disabled control looks disabled: dimmed, with a dashed edge.
  goTab(app, "main");
  const off = app.$(".ro-sheet .btn:disabled");
  assert.ok(off, "no disabled .btn on Main");
  const cs = app.window.getComputedStyle(off);
  assert.ok(Number(cs.opacity) < 1, "a disabled .btn isn't dimmed (opacity " + cs.opacity + ")");
  assert.equal(cs.borderStyle, "dashed");
  // The readers the sheet draws as buttons carry the numbers, so they stay at full strength (contrast).
  const tiles = app.$$(".ro-sheet button.cond.act, .ro-sheet button.vpill.act");
  assert.ok(tiles.length, "no vitals tile on Main");
  for (const r of tiles) assert.equal(app.window.getComputedStyle(r).opacity, "1", "a reader is dimmed: " + r.className);
  assert.match(app.$("#main").textContent, /Read only/);
  assert.deepEqual(app.errors, []);
});

test("Decision 284: the read-only seat sheet's fold opens, and nothing that writes is pressable", () => {
  const app = open();
  openSheet(app);
  const btn = app.$("[data-rosheet] [data-untrainedfold]");
  assert.ok(btn, "no fold on the seat sheet's Main");
  assert.equal(btn.disabled, false, "the fold is dead on the read-only sheet");
  const rows = app.$("[data-rosheet] [data-untrainedrows]");
  assert.equal(rows.hidden, true);
  const before = tableJson(app);
  clickIn(app, btn);
  assert.equal(app.$("[data-rosheet] [data-untrainedrows]").hidden, false, "pressing the fold showed nothing");
  assert.equal(tableJson(app), before, "the fold wrote to the table");
  const readers = ev(app, "RO_READERS");
  for (const el of app.$("[data-rosheet]").querySelectorAll("button, select")) assert.ok(el.disabled || el.matches(readers), `live ${el.tagName} ${el.textContent.trim().slice(0, 20)}`);
  assert.deepEqual(app.errors, []);
});

test("Decision 286: the seat sheet reads an own spell whole, and its Edit is dead", () => {
  const ar = arcanist(), cols = Engine.archPanels(ar).find(x => x.type === "grimoire").columns;
  const eff = "e".repeat(30) + " " + "reads whole ".repeat(20).trim();
  ar.panelData.grimoire.push({ custom: true, [cols[0]]: "Handwritten", [cols[1]]: "Wards", [cols[4]]: eff });
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG); goTab(app, "character");
  const body = app.$("[data-rosheet]");
  const line = body.querySelector(".spell.own");
  assert.ok(line && line.textContent.includes(eff), "the own spell isn't a whole line");
  assert.equal(body.querySelectorAll('[data-cell^="grimoire|"]').length, 0);
  const readers = ev(app, "RO_READERS");
  for (const sel of ["[data-spelledit]", "[data-spellrm]"]) {
    const els = body.querySelectorAll(sel);
    assert.ok(els.length > 0, sel);
    for (const el of els) assert.ok(el.disabled && !el.matches(readers), `${sel} is live`);
  }
  assert.deepEqual(app.errors, []);
});

// E5: the seat sheet draws the same rule lines and chips as the player's own. K3 (KQ20): its guide lines are gone, and Progression says the player logs.
test("E5: the seat sheet reads the same rule lines, and the same chip for what the rules dropped", () => {
  const ch = cyborg();
  ch.weapons = [{ id: "gone-gun" }]; ch.armor = [{ id: "gone-vest" }]; ch.gear = [{ id: "gone-kit", qty: 1 }];
  ch.archetypeChoices.specialization = ["gone-origin"];
  const app = open([ch, arcanist()]);
  openSheet(app);
  const intro = k => D.appCopy[k].replace("{perHour}", String(D.ip.perHour));
  // K1: Skills' and Progression's lines are rule lines. K3: a seat's Progression is the seat's own, and no tab has a guide line.
  for (const tab of ["skills", "character", "progression", "loadout", "notes"]) {
    goTab(app, tab);
    const line = { skills: intro("introSkills"), progression: D.sheetGuide.seat.introProgression.replace("{perHour}", String(D.ip.perHour)) }[tab];
    if (line) assert.ok([...app.$$("#main .step-note")].some(n => n.textContent === line), `the seat sheet's ${tab} rule line`);
    assert.equal(app.$$("#main .ro-sheet [data-guide], #main .ro-sheet [data-guide-line]").length, 0, `the seat sheet's ${tab} has a guide line`);
  }
  goTab(app, "loadout");
  assert.equal(app.$("#main").textContent.split(D.appCopy.orphanChip).length - 1, 3, "the seat's weapon, armor and gear wear the chip");
  goTab(app, "character");
  assert.ok(app.$("#main").textContent.includes(D.appCopy.orphanChip), "the seat's specialization wears the chip");
  assert.doesNotMatch(app.$("#main").textContent, /game data/);
});

// K1: the seat sheet has no sheet Help. K3 (KQ20): it draws no guide line, whichever switch is on.
test("K1: a seat keeps the table's Help, and no switch brings a guide line back", () => {
  const app = open();
  openSheet(app);
  assert.equal(app.$("[data-shelp]"), null, "a seat has the sheet's ? button");
  assert.ok(app.$("[data-thelp]"), "the table's ? is gone");
  app.click("[data-thelp]");
  assert.equal(app.$("#ghelp h2").textContent, D.gmGuide.contexts.character.title + ": Main", "the table's Help isn't on its character context");
  app.click("#ghelp [data-help-close]");
  goTab(app, "skills");
  const guides = () => app.$$("#main .ro-sheet [data-guide], #main .ro-sheet [data-guide-line]").length;
  assert.equal(guides(), 0, "the seat's tab has a guide line");
  app.window.localStorage.setItem("shadows.ui.gmGuide", "off");
  goTab(app, "loadout");
  assert.equal(guides(), 0);
  app.window.localStorage.setItem("shadows.ui.gmGuide", "on");
  app.window.localStorage.setItem("shadows.ui.sheetGuide", "off");
  goTab(app, "notes");
  assert.equal(guides(), 0);
  assert.deepEqual(app.errors, []);
});

// ── E8: a term on the seat sheet opens its tip, read-only (W133) ──────
test("E8 7: a term on the seat sheet opens its tip, read-only", () => {
  const ch = cyborg();
  ch.stats.BOD.base = 9;
  const app = open([ch, arcanist()]);
  openSheet(app);
  goTab(app, "skills");
  const rank = app.$('#main [data-tip="term"]');
  assert.ok(rank, "no term on the seat's Skills tab");
  clickIn(app, rank);
  assert.ok(tipShown(app).length > 0, "the term opened nothing on the seat sheet");
  const want = Engine.statReading(Engine.migrate(JSON.parse(JSON.stringify(ch))), "BOD").value;
  const title = app.window.eval('TIPS.term("BOD").title');
  assert.equal(title, `${D.stats.find(s => s.id === "BOD").name} ${want}`, "a Stat term doesn't read the seat's character");
  assert.deepEqual(app.errors, []);
});

// E4: the seat sheet is the same renderer, so a form and a broken piece read the same there.
test("E4 7: the seat sheet shows a form and a broken piece the same way", () => {
  const ch = lockedCharacter();
  ch.identity.name = "Dax"; ch.identity.archetype = "werewolf"; ch.creation.powerLevel = "street";
  ch.meta.id = CY_TAG; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.archetypeChoices.specialization = ["wildblood"];
  const panel = D.archetypes.find(a => a.id === "werewolf").coreMechanic.panels.find(p => p.id === "form");
  const shifted = panel.options.find(o => o.name !== "Human").name;
  assert.ok(Engine.setToggle(ch, "form", shifted).ok);
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: true, upgrades: [] });
  ch.armor[0].integrityLoss = Engine.armorState(ch).worn.integrityMax;
  assert.ok(Engine.formState(ch), "the fixture isn't shifted");
  assert.ok(Engine.armorState(ch).worn.scrapped, "the fixture's piece isn't scrap");
  const app = open([ch]);
  openSheet(app);
  assert.ok(app.$("[data-rosheet] .statcell.shifted"), "no shifted stat cell");
  assert.ok(app.$("[data-rosheet] .lo-armor.worn.down.scrap"), "no damaged scrap card");
  assert.ok(app.$("[data-rosheet] .res-off"), "no .res-off");
});

// E6: the seat sheet draws the same renderers, so it frames the reference and holds the dice.
test("E6 7: the seat sheet frames an Arcanist's reference and wraps an attack's dice", () => {
  const ch = arcanist();
  ch.weapons = [{ id: "combat-knife", notes: "" }];
  const l = Engine.weaponLine(ch, 0);
  assert.equal(typeof l.attack, "number", "the fixture's weapon has no attack");
  const dice = `1d10 ${l.attack < 0 ? "−" : "+"} ${Math.abs(l.attack)}`;
  const arch = D.archetypes.find(a => a.id === ch.identity.archetype);
  assert.ok(arch.coreMechanic.panels.some(p => p.type === "reference"), "the Arcanist has no reference panel");
  const app = open([ch]);
  openSheet(app, AR_TAG);
  const atk = app.$$("[data-rosheet] .atk").find(a => a.textContent === dice);
  assert.ok(atk, `Main has no .atk reading "${dice}"`);
  goTab(app, "character");
  const cols = app.$$("[data-rosheet] [data-reference] table.ref").filter(t => t.querySelector("thead"));
  assert.ok(cols.length >= 3, `only ${cols.length} column tables drew`);
  for (const t of cols) assert.ok(t.parentElement.matches('.ref-frame[role="region"][tabindex="0"]'), "a seat's column table isn't framed");
  assert.deepEqual(app.errors, []);
});

// K3 (KQ20, Decision 298): a seat's copy reads as a copy.
test("K3: a seat's copy draws no guide line, and its Progression says the player logs", () => {
  const app = open();
  openSheet(app);
  app.window.localStorage.removeItem("shadows.ui.gmGuide");   // the table's switch is on
  for (const tab of SECTIONS) {
    goTab(app, tab);
    assert.equal(app.$$("#main .ro-sheet [data-guide], #main .ro-sheet [data-guide-line]").length, 0, `the seat's ${tab} draws a guide line`);
  }
  goTab(app, "progression");
  const seat = D.sheetGuide.seat.introProgression.replace("{perHour}", String(D.ip.perHour)).replace(/\*\*/g, "");
  assert.ok([...app.$$("#main .step-note")].some(n => n.textContent === seat), "Progression's seat line");
  assert.doesNotMatch(app.$("#main").textContent, /Log a session when it truly ends/);
  assert.deepEqual(app.errors, []);
});

test("Z1 7: the read-only seat sheet's TAG has the Scan button too", () => {
  const app = open();
  openSheet(app);
  const intake = app.$("#main .intake");
  assert.ok(intake && intake.querySelector(".intake-flip"), "a seat sheet's TAG has no Scan button");
  intake.querySelector(".intake-flip").click();
  assert.ok(app.$("#main .intake").classList.contains("scan"));
  assert.deepEqual(app.errors, []);
});

test("AE1: the seat sheet shows an Improvised spell's progress and its controls are dead", () => {
  const ar = arcanist(), cols = Engine.archPanels(ar).find(x => x.type === "grimoire").columns;
  ar.panelData.grimoire.push({ custom: true, [cols[0]]: "Ember Lash", [cols[3]]: "2", stage: "improvised", casts: 20 },
                             { custom: true, [cols[0]]: "Spark", [cols[3]]: "1", stage: "improvised", casts: 3 },
                             { custom: true, stage: "improvised", casts: 0 });
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG); goTab(app, "character");
  const body = app.$("[data-rosheet]");
  const text = [...body.querySelectorAll(".sp-prog")].map(e => e.textContent.replace(/\s+/g, " ").trim());
  assert.deepEqual(text.map(t => t.replace(/ (Success \+1|Rupture −1|Formalize)/g, "").trim()), ["Ready: 20 of 20", "Improvised · 3 of 10 casts to Known"], text.join("|"));
  const readers = ev(app, "RO_READERS");
  for (const sel of ["[data-spellcast]", "[data-spellrupture]", "[data-spellformal]", "[data-spellimprov]", "[data-spellimprov-add]"]) {
    const els = body.querySelectorAll(sel);
    assert.ok(els.length > 0, sel);
    for (const el of els) assert.ok(el.disabled && !el.matches(readers), `${sel} is live`);
  }
  const before = tableJson(app);
  clickIn(app, body.querySelector("[data-spellformal]"));
  clickIn(app, body.querySelector("[data-spellcast]"));
  clickIn(app, body.querySelector("[data-spellimprov]"));
  assert.equal(tableJson(app), before, "a dead control wrote to the table");
  assert.deepEqual(app.errors, []);
});

test("AE5: the seat sheet draws Beyond your pool on an own spell past it", () => {
  const ar = arcanist(), cols = Engine.archPanels(ar).find(x => x.type === "grimoire").columns;
  ar.archetypeChoices.origin = "book"; ar.archetypeChoices.disciplines = { evocation: 2 };
  ar.panelData.grimoire = [{ custom: true, [cols[0]]: "Ember Lash", [cols[3]]: "3", stage: "improvised", casts: 0 },
                           { custom: true, [cols[0]]: "Spark", [cols[3]]: "2", stage: "improvised", casts: 0 }];
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG); goTab(app, "character");
  const rows = [...app.$("[data-rosheet]").querySelectorAll(".spell.own")];
  assert.deepEqual(rows.map(r => !!r.querySelector(".beyond")), [true, false]);
  assert.deepEqual(app.errors, []);
});

test("AE2: the seat sheet shows a Mastered spell's numbers line", () => {
  const ar = arcanist();
  ar.panelData.grimoire = [{ spellId: "aero-scythe", stage: "mastered", notes: "" }, { spellId: "firebolt", stage: "known", notes: "" }];
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG); goTab(app, "character");
  const body = app.$("[data-rosheet]");
  const card = name => [...body.querySelectorAll("details.spell")].find(d => d.querySelector("summary b").textContent === name);
  const aero = card("Aero Scythe");
  aero.open = true;   // the line is only drawn in the open card
  assert.equal(aero.querySelector(".spell-nums").textContent.replace(/\s+/g, " ").trim(), "TH 1: book 2, Mastered −1");
  assert.equal(card("Firebolt").querySelector(".spell-nums"), null);
  assert.deepEqual(app.errors, []);
});

test("AE3: the seat sheet draws a no-roll spell's Cast disabled too", () => {
  const ar = arcanist();
  ar.panelData.grimoire = [{ spellId: "dart", stage: "mastered", notes: "" }];
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG);
  goTab(app, "character");
  const cast = app.$("[data-rosheet] [data-castopen]");
  assert.ok(cast, "the seat sheet draws no Cast on a no-roll spell");
  cast.closest("details").open = true;
  assert.equal(cast.disabled, true, "a no-roll Cast is live on a seat");
  clickIn(app, cast);
  assert.ok(!app.$("#modal") || !app.$("#modal").open, "a seat's no-roll Cast opened the panel");
  assert.deepEqual(app.errors, []);
});

test("AE3: the seat sheet draws Cast disabled, and the TOL card opens nothing", () => {
  const ar = arcanist();
  ar.panelData.grimoire = [{ spellId: "firebolt", stage: "known", notes: "" }];
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG);
  const tol = app.$('[data-rosheet] [data-vpop="tol"]');
  assert.ok(tol && tol.disabled, "Main's TOL card isn't drawn disabled on a seat");
  clickIn(app, tol);
  assert.ok(!app.$("#vpop") || app.$("#vpop").hidden, "a seat's TOL card opened the popover");
  goTab(app, "character");
  const cast = app.$("[data-rosheet] [data-castopen]");
  assert.ok(cast, "the seat sheet draws no Cast");
  cast.closest("details").open = true;
  assert.equal(cast.disabled, true, "Cast is live on a seat");
  clickIn(app, cast);
  assert.ok(!app.$("#modal") || !app.$("#modal").open, "a seat's Cast opened the panel");
  assert.equal(ev(app, "typeof S.cast === 'undefined' || S.cast === null"), true, "a seat's Cast started a draft");
  assert.deepEqual(app.errors, []);
});

test("AE4: the seat sheet draws a written-in focus's In use disabled, and its card reads the charm", () => {
  const ar = arcanist();
  ar.panelData.grimoire = [{ spellId: "firebolt", stage: "known", notes: "" }];
  ar.gear = [{ custom: true, name: "Ember Charm", type: "focus", notes: "", spellMod: { to: "tn", amount: -1, glyph: ["Fire"] }, inUse: true }];
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG);
  goTab(app, "loadout");
  const box = app.$("[data-rosheet] [data-inuse]");
  assert.ok(box, "the seat sheet draws no In use box on the written-in focus");
  assert.equal(box.checked, true);
  assert.equal(box.disabled, true, "a seat's In use is live");
  assert.equal(app.$("[data-rosheet] [data-inuseline]").textContent, "TN −1 on Fire spells");
  goTab(app, "character");
  const d = [...app.$("[data-rosheet]").querySelectorAll("details.spell")].find(x => x.querySelector("summary b").textContent === "Firebolt");
  d.open = true;
  assert.equal(d.querySelector(".spell-nums").textContent.replace(/\s+/g, " ").trim(), "TN 7: book 8, Ember Charm −1");
  assert.deepEqual(app.errors, []);
});

// ── AE5 (Decision 342): the seat sheet shows an Origin and never asks for one ──

test("AE5: the seat sheet shows an Origin and never asks for one", () => {
  const withOrigin = arcanist(), without = arcanist();
  withOrigin.archetypeChoices.origin = "book";
  without.meta.id = "TAG-EEEE-EEEE-EEEE"; without.identity.name = "Ash";
  const app = open([cyborg(), withOrigin, without]);
  openSheet(app, AR_TAG); goTab(app, "character");
  assert.ok(app.$("[data-rosheet] [data-origin-head]"), "the seat's Origin block");
  assert.ok(app.$("[data-rosheet]").textContent.includes("Between the Lines"));
  assert.equal(app.$$("[data-rosheet] [data-origin-pick]").length, 0);
  app.click("[data-seatback]");
  openSheet(app, "TAG-EEEE-EEEE-EEEE"); goTab(app, "character");
  assert.doesNotMatch(app.$("#main").textContent, /How did magic find you\?/, "the seat was asked");
  assert.equal(app.$$("[data-origin-pick]").length, 0);
  assert.equal(app.$("[data-rosheet] [data-origin-head]"), null, "nothing to show for no Origin");
  assert.deepEqual(app.errors, []);
});

// ── AE5b (Decision 343): the seat never asks the patron, and never clears a waiting Nudge ──
test("AE5b: the seat sheet never asks the patron", () => {
  const bound = nudge => {
    const ch = boundFixture(6); ch.identity.name = "Juno"; ch.meta.id = AR_TAG; ch.meta.updated = "2026-10-02T10:00:00.000Z";
    if (nudge) ch.trackers.interventions = [{ id: "nudge" }];
    return ch;
  };
  // The state in which the button WOULD draw: locked, Bound, a TOL tracker. The player's own sheet draws it.
  for (const section of ["trackers", "main"]) {
    const own = ownSheet(JSON.parse(JSON.stringify(bound(true))), section);
    if (section === "main") own.click('#main [data-vpop="tol"]');
    assert.ok(own.$("[data-askpatron]"), `${section}: the player's own sheet draws it`);
  }
  const ownSkills = ownSheet(JSON.parse(JSON.stringify(bound(true))), "skills");
  assert.ok(ownSkills.$("[data-ivused]"), "the player's own Skills tab draws Used");
  const app = open([bound(true)]);
  openSheet(app, AR_TAG);
  for (const tab of ["main", "trackers"]) {
    goTab(app, tab);
    assert.equal(app.$$("[data-rosheet] [data-askpatron]").length, 0, `${tab}: no Ask your patron on a seat`);
  }
  goTab(app, "skills");
  assert.match(app.$("[data-rosheet] [data-ivwait]").textContent, /Nudge: \+3 to your next Skill Check/, "the GM sees the waiting line");
  assert.equal(app.$$("[data-rosheet] [data-ivused]").length, 0, "and no Used");
  const chips = app.$$("[data-rosheet] .trait-part");
  assert.ok(chips.length >= D.skills.length && chips.every(c => /\+3 Nudge/.test(c.textContent)), "every row counts the +3");
  goTab(app, "trackers");
  assert.ok(app.$("[data-rosheet] [data-ivwait]"), "Trackers shows the line under TOL");
  assert.equal(app.$$("[data-rosheet] [data-ivused]").length, 0);
  assert.deepEqual(app.errors, []);
});

// AE6 (Decision 345): the improvised builder is the player's own: an unnamed Improvised row is drawn open on the seat sheet,
// and it still draws no Suggest TN and TH there, however dead its other controls are.
test("AE6: the seat sheet never draws the builder", () => {
  const ar = arcanist();
  ar.panelData.grimoire.push({ custom: true, stage: "improvised", casts: 0 });
  const app = open([cyborg(), ar]);
  openSheet(app, AR_TAG); goTab(app, "character");
  const body = app.$("[data-rosheet]");
  assert.ok(body.querySelector(".spell.own.open"), "the unnamed Improvised row isn't drawn open");
  assert.equal(body.querySelectorAll("[data-rowbuild], [data-build], [data-rowuse]").length, 0, "the builder is drawn on the seat");
  assert.doesNotMatch(body.textContent, /Suggest TN and TH/);
  assert.deepEqual(app.errors, []);
});

test("CH3: a seat's Chrome card draws, is inert, and writes nothing (Decision 256)", () => {
  const ch = lockedCharacter();
  ch.identity.name = "Wired"; ch.identity.archetype = "professional"; ch.meta.id = "TAG-EEEE-EEEE-EEEE";
  ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  assert.ok(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok);
  const b = Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 });
  assert.ok(b.ok);
  const app = open([ch]);
  openSheet(app, "TAG-EEEE-EEEE-EEEE");
  const card = app.$('[data-rosheet] [data-vpop="chrome"]');
  assert.ok(card, "the seat's Main draws the Chrome card");
  assert.match(card.textContent.replace(/\s+/g, " "), /Chrome\s*0\s*\/5/);
  assert.equal(card.disabled, true, "a seat's card is inert, as SFR's is");
  const before = tableJson(app);
  card.click();
  assert.equal(app.$("#vpop"), null, "nothing opens");
  assert.equal(tableJson(app), before, "nothing was written");
  assert.deepEqual(app.errors, []);
});

test("CH4: a seat's Chrome card is disabled, carries TOL as its meta, and a press writes nothing (Decision 256)", () => {
  const ch = lockedCharacter();
  ch.identity.name = "Hired"; ch.identity.archetype = "professional"; ch.meta.id = "TAG-FFFF-FFFF-FFFF";
  ch.archetypeChoices.specialization = ["enforcer"];
  assert.ok(Engine.installCyberware(ch, { category: "nci", class: "class-i" }).ok);
  const app = open([ch]);
  openSheet(app, "TAG-FFFF-FFFF-FFFF");
  const card = app.$('[data-rosheet] [data-vpop="chrome"]');
  assert.ok(card, "the seat's Main draws Chrome");
  assert.equal(app.$('[data-rosheet] [data-vpop="tol"]'), null, "and no TOL card");
  assert.match(card.textContent.replace(/\s+/g, " "), /TOL \d+\/\d+/);
  assert.equal(card.disabled, true);
  const before = tableJson(app);
  card.click();
  assert.equal(app.$("#vpop"), null);
  assert.equal(tableJson(app), before);
  assert.deepEqual(app.errors, []);
});

test("PT29: a seat's read-only sheet shows a grenade's count with Throw off", () => {
  const ch = arcanist();
  Engine.addLoadout(ch, "weapons", "fg1-thunderclap");
  const app = open([ch]);
  openSheet(app, AR_TAG);
  const b = app.$('[data-rosheet] [data-throw]');
  assert.ok(b, "no Throw on the read-only sheet");
  assert.equal(b.disabled, true);
});

test("SM5 10: a GM's seat has no defense section and no last hit, and its Find a skill knows sneak", () => {
  const app = open();
  openSheet(app);
  for (const id of SECTIONS) {
    goTab(app, id);
    assert.equal(app.$('[data-encsec="defense"]'), null, id);
    assert.equal(app.$("[data-lasthit]"), null, id);
    assert.equal(app.$("[data-vpop]:not(:disabled)"), null, `${id}: a live vital`);
  }
  goTab(app, "skills");
  const f = app.$("[data-rosheet] [data-skillfind]");
  f.value = "sneak"; f.dispatchEvent(new app.window.Event("input"));
  const shown = app.$$("[data-rosheet] tr.skill-line:not([hidden]) [data-skillname]").map(t => t.dataset.skillname);
  assert.deepEqual(shown, ["stealth"]);
  assert.deepEqual(app.errors, []);
});
