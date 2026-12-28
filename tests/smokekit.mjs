/**
 * Shared helpers for the smoke-*.test.mjs files: the jsdom end-to-end tests,
 * split by area so node --test runs them in parallel. A helper lives here once
 * a second file uses it; one only its own section needs stays with it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot, loadEngine, stored } from "./harness.mjs";
import { syntheticPack, PACK_ID } from "./packfixture.mjs";

export const { Engine, D } = loadEngine();

export function lockedCharacter() {
  const ch = Engine.newCharacter();
  ch.identity.name = "Test Subject";
  ch.identity.archetype = "arcanist";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  ch.creation.locked = true;
  return ch;
}

/** Drop a draft character on the Archetype step and open the wizard there. */
export function onArchetypeStep(archetype, powerLevel = D.powerLevels[0].id) {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = archetype;
  ch.creation.powerLevel = powerLevel;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("archetype"), maxReached: steps.length - 1 } } });
  const resume = app.$$("#main button").find(b => /Resume draft/.test(b.textContent));
  resume.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  return app;
}

// The wizard on any step, from a draft (Decision 215 reaches the CP step too).
export function onStep(archetype, powerLevel, stepId, mutate = () => {}, extraStorage = {}, opts = {}) {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = archetype;
  ch.creation.powerLevel = powerLevel;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  mutate(ch);
  const app = boot({ ...opts, storage: { "shadows.draft.v1": { ch, step: stepId === "review" ? steps.length : steps.indexOf(stepId), maxReached: stepId === "review" ? steps.length : steps.length - 1 }, ...extraStorage } });
  const resume = app.$$("#main button").find(b => /Resume draft/.test(b.textContent));
  resume.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  return app;
}

// Decision 214: CRANK is behind a switch; Decision 239 turned it on for everyone, so this is a no-op kept for the older tests that pass it.
export const CRANK_ON = { "shadows.feature.crank": "on" };

export function openSheet(ch, section, opts = {}) {
  const app = boot({ ...opts, storage: { "shadows.active.v1": { ch, section }, ...(opts.storage || {}) } });
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click(`[data-sec="${section === "sessions" ? "progression" : section}"]`);   // Decision 281: Session Log is part of Progression
  return app;
}

export const activeChar = app => stored(app, { locked: true });

// W4: the catalog is a modal. Open it and press a row's Add or Buy.
export function pickFromCatalog(app, kind, id, how = "add") {
  app.click(`[data-lobrowse="${kind}"]`);
  const b = app.$(`#modal [data-cat${how}="${id}"]`);
  assert.ok(b, `${id} isn't in the ${kind} catalog`);
  return b;
}

// The picker is a modal since Decision 111.
export function search(app, q) {
  const box = app.$("#modal [data-spellq]");
  box.value = q; box.dispatchEvent(new app.window.Event("input"));
}

export const clickIn = (app, el) => el.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));

export function arcanistOnCP(setup) {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "arcanist";
  ch.creation.powerLevel = "street";                                   // Evocation starts at 1
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  if (setup) setup(ch);
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("character-points"), maxReached: steps.length } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  return app;
}

export const draft = app => stored(app, { locked: false });

// Import goes through the real file input and FileReader; downloads are
// caught at URL.createObjectURL, which jsdom doesn't implement.
export function withDownloads(app) {
  const got = [];
  app.window.URL.createObjectURL = blob => { got.push(blob); return "blob:shadows-test"; };
  app.window.URL.revokeObjectURL = () => {};
  return got;
}

export async function importFile(app, ch) {
  const input = app.$("#file-import");
  const file = new app.window.File([JSON.stringify(ch)], "x.shadows.json", { type: "application/json" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  input.dispatchEvent(new app.window.Event("change"));
  for (let i = 0; i < 50 && !app.$("#modal[open]") && app.window.eval("S.screen") === "home"; i++) await new Promise(r => setTimeout(r, 10));
}

export const named = (name, extra = {}) => Object.assign(lockedCharacter(), { identity: Object.assign(lockedCharacter().identity, { name }) }, extra);

export const charKeys = app => {
  const ls = app.window.localStorage, out = [];
  for (let i = 0; i < ls.length; i++) if (ls.key(i).startsWith("shadows.char.v1.")) out.push(ls.key(i));
  return out;
};

export const card = (app, name) => app.$$("#main .roster-card").find(c => c.querySelector(".roster-name").textContent === name);

export const sheetHome = app => { app.click("[data-menu-toggle]"); app.click("[data-home]"); };

// The engine tests prove the engine reads each number. These prove the
// screens do too: change the number in the booted app's own data, and what
// the wizard and sheet draw follows it. A value typed into the UI beside the
// data (the 6 CP, INT · COOL · EMP) passes every other test while the data
// happens to agree with it.
export function draftOn(archetype, stepId, tweak) {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = archetype;
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf(stepId), maxReached: steps.length - 1 } } });
  if (tweak) tweak(app.D);
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  return app;
}

export const tip = app => app.$("#tip");

export const tipShown = app => tip(app) && !tip(app).hidden ? tip(app).textContent : "";

export const wizCss = () => readFileSync(new URL("../src/styles/shadows.css", import.meta.url), "utf8");

export function writtenInCharacter() {
  const ch = lockedCharacter();
  ch.identity.archetype = D.archetypes.find(a => a.writeIn).id;
  Object.assign(ch.archetypeChoices.writeIn, { name: "Changeling", description: "Stolen as a child.",
    classification: "other", classificationText: "Fae", mechanics: ["sfr"],
    traits: [{ name: "Glamour", description: "Looks like whoever you expect." }],
    vulnerabilities: [{ name: "Cold iron", description: "Burns." }] });
  Engine.newPower(ch);
  Object.assign(ch.powers[0], { name: "Fade", uses: "SFR", effect: "Unseen for a round." });
  ch.progression.ip.earned = 30;
  return ch;
}

export const focused = app => app.window.document.activeElement;

// Decision 260 launched GM mode, so GM_ON is a no-op kept for the tests that pass it. GM_OFF is a
// `boot()` option, not storage: it builds the app as it shipped before the launch, switch off.
export const GM_ON = { "shadows.feature.gm": "on" };
export const GM_OFF = { features: { gm: false } };
// Decision 375 launched encounter mode, so the suites' ENC_ON is a no-op the same way. ENC_OFF builds the app without it.
export const ENC_OFF = { features: { encounter: false } };
// The skims are on for everyone (order SK4). SKIMS_OFF builds the app without them.
export const SKIMS_OFF = { features: { skims: false } };

export const tableKeys = app => {
  const ls = app.window.localStorage, out = [];
  for (let i = 0; i < ls.length; i++) if (ls.key(i).startsWith("shadows.table.v1.")) out.push(ls.key(i));
  return out;
};

export const tableCard = (app, name) => app.$$("#main .tables .roster-card").find(c => c.querySelector(".roster-name").textContent === name);

export const seedTable = (name, extra = {}) => {
  const t = Engine.newTable(name);
  Object.assign(t.meta, extra);
  return [t, { ["shadows.table.v1." + t.meta.id]: { table: t, section: "notes", changed: "2026-10-05T10:00:00.000Z", exported: null } }];
};

export const type = (app, sel, value) => {
  const el = app.reach(sel);
  el.value = value;
  el.dispatchEvent(new app.window.Event("input", { bubbles: true }));
};

// A new table opens on Sessions (Decision 204). Most tests are about the Cast and
// below, so this goes on to Cast; `stay` keeps the table where it opened.
export const runTable = (app, name, { stay = false } = {}) => {
  app.click("#btn-run-table");
  app.$("#tbl-name").value = name;
  app.click("#modal [data-nameyes]");
  if (!stay) app.click('[data-tsec="cast"]');
};

/** A member's read view folds the crew-line add row behind Add a line (Decision 300): open it, if it is folded. */
export const openAddLine = app => { const b = app.$("[data-iaopen]"); if (b) b.click(); };
export const notesTab = app => app.click('[data-tsec="notes"]');

export const tableHome = app => { app.click("[data-menu-toggle]"); app.click("[data-thome]"); };

export const tableFile = async blob => JSON.parse(await blob.text());

// A synthetic NPC only: Dez, a courier. Nothing here is the Codex's.
export const keyIn = (app, sel, k) => app.reach(sel).dispatchEvent(new app.window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

export const castAdd = (app, name, line = "") => {
  type(app, "[data-cadd-name]", name); type(app, "[data-cadd-line]", line);
  keyIn(app, "[data-cadd-name]", "Enter");
};

export const pick = (app, sel, value) => { const el = app.reach(sel); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

export const packStored = (pack = syntheticPack(), imported = "2026-10-05T10:00:00.000Z") =>
  ({ ["shadows.pack.v1." + pack.meta.id]: { pack: Engine.migratePack(pack), imported } });

export const threatsTab = app => app.click('[data-tsec="threats"]');

// A table with the pack slotted in, open on its Threats tab.
export const tableWithPack = (pack = syntheticPack()) => {
  const app = boot({ storage: { ...GM_ON, ...packStored(pack) } });
  runTable(app, "Pier night");
  threatsTab(app);
  return app;
};

export const entryButton = (app, id) => app.$(`[data-tentry="${PACK_ID}|${id}"]`);

export function lockedVampire(bloodline = "draugur") {
  const ch = lockedCharacter();
  ch.identity.archetype = "vampire";
  ch.creation.powerLevel = "heroic";
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.archetypeChoices.specialization = [bloodline];
  ch.archetypeChoices.basePowers = { "battleborn-instinct": 2, "odins-aegis": 1 };
  ch.archetypeChoices.powerCp = { "bestial-blessings": 1 };
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blade", code: { hunt: "Only the guilty", bond: "The crew", word: "Kept" } };
  return ch;
}

export const fill = (app, sel, v) => { const el = app.reach(sel); assert.ok(el, `no ${sel}`); el.value = v; el.dispatchEvent(new app.window.Event("input", { bubbles: true })); };

// Decision 271: a record opens to read. Edit swaps in the form; this presses it and asserts the form is there, so a test never
// types into a field a reader of the page wouldn't have. `which` picks one Edit button by its kind (and id) when a page has several.
export const edit = (app, which = "") => {
  if (!which && app.$("#main [data-edit-done]")) return app;   // already in the form (a Use copy opens in Edit)
  const sel = which ? `#main [data-edit^="${which}"]` : "#main [data-edit]";
  assert.ok(app.$(sel), `no Edit button${which ? ` for ${which}` : ""}`);
  app.click(sel);
  assert.ok(app.$("#main [data-edit-done]"), "Edit didn't open the form (no Done)");
  return app;
};
export const done = app => { app.click("#main [data-edit-done]"); assert.ok(!app.$("#main [data-edit-done]"), "Done left the form open"); return app; };

// A note opens to read, one at a time; this opens the one named (or the only one) and presses its Edit.
export const editNote = (app, id) => {
  const row = id ? `#main [data-nopen="${id}"]` : "#main [data-nopen]";
  assert.ok(app.$(row), `no note row${id ? ` for ${id}` : ""}`);
  if (app.$(row).getAttribute("aria-expanded") !== "true") app.click(row);
  return edit(app, "note|" + (id || ""));
};

// Dead Air, the lived-in sample table (samples/), opened on `section`. The U3 tests read it as a GM would.
export const deadAirApp = (section = "sessions", opts = {}) => {
  const t = Engine.migrateTable(JSON.parse(readFileSync(new URL("../samples/dead-air.shadows-table.json", import.meta.url), "utf8")));
  const app = boot({ ...opts, storage: { ...GM_ON, ["shadows.table.v1." + t.meta.id]: { table: t, section, changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.click("[data-topen]");
  return app;
};
// The focusable things a page has outside its bar, in document order: what a reader tabs through.
export const pageControls = app => app.$$("#main button, #main input, #main select, #main textarea, #main a[href]").filter(el => !el.closest(".tbl-bar") && !el.disabled);

// ── A line's crew is buttons (Decision 310) ────────────────────────────
// `which`: "add" is the add row, "edit" the one line open in Edit, or a line's id.
export const crewBoxSel = which => which === "add" || !which ? '[data-crew-key="ia"]' : which === "edit" ? '[data-crew-key^="il|"]' : `[data-crew-key="il|${which}"]`;
export const crewBox = (app, which) => app.$(crewBoxSel(which));
const crewMarked = b => b.textContent.replace("✓", "").trim();
/** The names a crew picker shows pressed, in its order. */
export const crewPressed = (app, which) => [...crewBox(app, which).querySelectorAll(".crew-btn.on")].map(crewMarked);
/** Puts exactly these names on a line's crew: every pressed button is unpressed first, then each name is a seat's button or Add a player. */
export const crewSet = (app, which, names) => {
  for (let guard = 0; guard < 20; guard++) { const on = crewBox(app, which).querySelector(".crew-btn.on"); if (!on) break; on.click(); }
  for (const name of names) {
    const seat = [...crewBox(app, which).querySelectorAll("[data-crew-seat]")].find(b => crewMarked(b).toLowerCase() === name.toLowerCase());
    if (seat) { seat.click(); continue; }
    if (!crewBox(app, which).querySelector("[data-crew-input]")) crewBox(app, which).querySelector("[data-crew-add]").click();
    type(app, `${crewBoxSel(which)} [data-crew-input]`, name);
    crewBox(app, which).querySelector("[data-crew-go]").click();
  }
};

export function newCharacterApp() {
  const app = boot();
  app.$$("#main button").find(b => /New character/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  return app;
}

// WZ2 (Decision 381): what a screen reader is told of the bar's words: the arrow and the sighted count are hidden from it.
export const barName = app => {
  const why = app.$(".wiznav-why"); if (!why) return undefined;
  const c = why.cloneNode(true); for (const el of c.querySelectorAll('[aria-hidden="true"]')) el.replaceWith("");
  return c.textContent.trim();
};

export const typed = (app, key) => app.$(`#main [data-val="${key}"]`);

export const statsDraft = (set = {}) => onStep("professional", "street", "stats", ch => {
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base;
  for (const [k, v] of Object.entries(set)) ch.stats[k].base = v;
});

export const sName = id => D.stats.find(s => s.id === id).name;

export const later = app => new Promise(r => app.window.setTimeout(r, 60));

export function setHit(app, key, value) {
  // SM2: a check's answer is a button, and pressing the lit one clears it.
  if (key === "shock" || key === "atZero") {
    const on = app.$(`[data-hitans^="${key}|"].on`), b = app.$(`[data-hitans="${key}|${value}"]`) || (value === "" ? on : null);
    assert.ok(b || value === "", `the hit form has no ${key} answer ${value}`);
    if (b && (value === "") === (b === on)) b.click();
    return;
  }
  const el = app.$(`[data-hit="${key}"]`);
  assert.ok(el, `the hit form has no ${key} control`);
  if (el.type === "checkbox") el.checked = value; else el.value = value;
  // A number redraws the modal as it is typed (W6); the rest on change.
  el.dispatchEvent(new app.window.Event(el.getAttribute("inputmode") === "numeric" ? "input" : "change", { bubbles: true }));
}

export const press = (app, sel) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); el.focus(); el.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true })); };

export const tick = (app, sel, on) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); el.checked = on; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

export function streetVampire() {
  const ch = lockedVampire("strigoi");
  ch.creation.powerLevel = "street";
  return ch;
}

export function l2Character(zip = {}) {
  const ch = lockedCharacter();
  ch.skills.handguns = { rank: 3, ipe: 0 };
  Engine.addLoadout(ch, "weapons", "cheapshot");
  ch.weapons.push(Object.assign({ custom: true, name: "Zip gun", damage: "BOD+3", rof: "S", capacity: "4", ammo: "", features: "", notes: "", roundsSpent: 0 }, zip));
  return ch;
}

export const l2Typed = { category: "handguns", damageType: "ballistic", range: "Short", acc: 1 };

export const rowOf = (app, i) => app.$(`#main [data-weaponrow="${i}"]`);

export const cellsOf = row => [...row.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim());

export const strigoi = (extra = {}) => {
  const ch = lockedVampire("strigoi");
  ch.archetypeChoices.basePowers = { "shadow-play": 1, "veil-of-night": 1 };
  ch.archetypeChoices.optionPicks = {}; ch.archetypeChoices.powerCp = {};
  ch.progression.milestonePoints = 100;
  Object.assign(ch.progression, extra);
  return ch;
};

export const p6Char = (arch = "professional", mp = 100) => { const c = lockedCharacter(); c.identity.archetype = arch; c.progression.milestonePoints = mp; return c; };

export const p12Char = (arch = "professional") => {
  const c = lockedCharacter(); c.identity.archetype = arch;
  c.meta.gamedataVersion = D.meta.gamedataVersion;
  c.progression.ip.earned = 400;
  return c;
};

export function wolf(origin) {
  const ch = lockedCharacter();
  ch.identity.archetype = "werewolf";
  ch.archetypeChoices.specialization = [origin];
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  ch.progression.ip.earned = 200;
  return ch;
}

export const sheet = (section, opts = {}) => openSheet(lockedCharacter(), section, opts);

export const SG = () => D.sheetGuide;

export const SECTIONS = ["main", "skills", "character", "trackers", "progression", "loadout", "notes"];

export const PIN = "shadows.ui.vitalsPinned", SGUIDE = "shadows.ui.sheetGuide", GMGUIDE = "shadows.ui.gmGuide", GMHELP = "shadows.ui.gmHelp", KEYS = "shadows.ui.keys";

/**
 * AE3: an Arcanist whose maximum TOL is 3 with `left` of it, Evocation 2 (a pool of 3d10 and three holds), and the Grimoire rows
 * given: a string is a Known book spell, an object is a row as written. `own()` is an Improvised own spell, Ember Lash at 3 of 20.
 */
export function castFixture(rows = ["firebolt"], left = 3) {
  const ch = lockedCharacter();
  ch.archetypeChoices.disciplines = { evocation: 2 };
  ch.trackers.adjustments = [{ target: "TOL", amount: 3 - Engine.derived(ch).TOL, note: "fixture" }];
  ch.trackers.panel["tol-spent"] = { value: 3 - left };
  ch.panelData.grimoire = rows.map(r => typeof r === "string" ? { spellId: r, stage: "known", notes: "" } : r);
  return ch;
}
export const ownSpell = (over = {}) => {
  const cols = Engine.archPanels(lockedCharacter()).find(x => x.type === "grimoire").columns;
  return Object.assign({ custom: true, [cols[0]]: "Ember Lash", [cols[2]]: "8", [cols[3]]: "2", stage: "improvised", casts: 3 }, over);
};
/** Type into the cast panel's field (a count redraws as it's typed; a choice on change). */
export function setCast(app, key, value) {
  const el = app.$(`#modal [data-cast="${key}"]`);
  assert.ok(el, `the cast panel has no ${key} control`);
  if (el.type === "checkbox") el.checked = value; else el.value = value;
  el.dispatchEvent(new app.window.Event(el.getAttribute("inputmode") === "numeric" ? "input" : "change", { bubbles: true }));
}

/** AE5b (Decision 343): a locked Bound Arcanist with TOL `max` (6), `left` of it left, and the rows given in its Grimoire (Dart: TH 1). */
export function boundFixture(left = 6, rows = ["dart"], max = 6, origin = "bound") {
  const ch = castFixture(rows, 3);
  if (origin) ch.archetypeChoices.origin = origin;
  ch.trackers.adjustments = [];
  ch.trackers.adjustments = [{ target: "TOL", amount: max - Engine.derived(ch).TOL, note: "fixture" }];
  ch.trackers.panel["tol-spent"] = { value: max - left };
  return ch;
}
