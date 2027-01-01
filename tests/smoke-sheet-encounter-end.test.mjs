/**
 * EN5 (Decisions 372, 373): End's form, the wrap-up dialog, the Activity Log's button and Log a session's line, in jsdom against the
 * built single-file artifact, at 1300 and at 390. The switch is on (Decision 375), so the key these boot with does nothing. jsdom has no CSS:
 * the geometry is `npm run phone-check`'s.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, lockedCharacter, openSheet, activeChar, focused, tableCard, GM_ON, ENC_OFF } from "./smokekit.mjs";
import { boot } from "./harness.mjs";

const ENC_ON = { "shadows.feature.encounter": "on" };
const WIDE = 1300, NARROW = 390;
const DR = "#vdrawer";
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const press = (app, sel) => { const b = app.$(sel); assert.ok(b, `no element for ${sel}`); b.focus(); app.click(sel); return b; };
const input = (app, sel, value) => { const el = app.$(sel); assert.ok(el, `no element for ${sel}`); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("input", { bubbles: true })); };
const change = (app, sel, value) => { const el = app.$(sel); assert.ok(el, `no element for ${sel}`); el.focus(); if (el.type === "checkbox") el.checked = value; else el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const open = (ch, section = "main", width = WIDE, storage = ENC_ON) => openSheet(ch, section, { width, storage: { ...storage } });
const twin = ch => JSON.parse(JSON.stringify(ch));
const ok = r => { assert.equal(r.ok, true, r.why); return r; };
const record = (ch, kind, label, fn) => { const was = twin(ch); fn(); Engine.recordAction(ch, kind, label, was); return ch; };
const started = ch => record(ch, "encounter", "Started an encounter", () => ok(Engine.encounterStart(ch)));

// The order's Forge Fang, carrying Quickstitch and wearing a Kevlar Vest, with a Seta-16 Surge used and Blinded on.
function fight({ armor = "kevlar-vest", loss = 0, doses = 5, blinded = true } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "werewolf"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["forge-fang"];
  ch.archetypeChoices.basePowers = { "seta-16-surge": 1 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.gear.push({ id: "quickstitch", qty: doses, notes: "" });
  ch.armor.push({ id: armor, integrityLoss: loss, notes: "", worn: true, scrapped: false, upgrades: [] });
  started(ch);
  const panel = Engine.archPanels(ch).find(p => p.resource === "sfr");
  record(ch, "tracker", "Spent", () => Engine.adjustPanelTracker(ch, panel.id, 11));
  record(ch, "tracker", "Surge", () => ok(Engine.useLimited(ch, "seta-16-surge")));
  if (blinded) record(ch, "condition", "Blinded", () => ok(Engine.addCondition(ch, { id: "blinded" })));
  record(ch, "damage", "Hit", () => { ch.trackers.damage = 5; });
  return ch;
}
/** Opens End's form: from the panel at 1300, and from the bottom sheet at 390. */
function openEnd(app, width = WIDE) {
  if (width === NARROW) press(app, "#hdrstrip [data-encround]");
  press(app, `${DR} [data-actopen="encend"]`);
  return app.$(`${DR} [data-actpanel="encend"]`);
}
const form = app => app.$(`${DR} [data-actpanel="encend"]`);
const apply = app => press(app, `${DR} [data-actpanel="encend"] [data-actapply]`);
const modal = app => app.$("#modal[open]");

for (const width of [WIDE, NARROW]) {
  test(`EN5 screen: End's rows, only the ones that apply, at ${width}`, () => {
    const app = open(fight(), "main", width);
    openEnd(app, width);
    const text = flat(form(app));
    assert.match(text, /Blinded/);
    assert.equal(app.$(`${DR} [data-act="keep:x:blinded"]`).checked, true, "End it is ticked");
    assert.match(text, /Seta-16 Surge · One withdrawal step\. No dose clears it until you've had a night's rest\./);
    assert.match(text, /Took a Seta-16 dose this scene/);
    assert.match(text, /A dose restores SFR equal to your RoU\./);
    assert.match(text, /Quickstitch doses you took this scene/);
    assert.equal(app.$(`${DR} [data-act="doses:quickstitch"]`).value, "", "nothing left the gear, so it starts blank");
    assert.match(text, /If a hit landed, roll for wear, or leave it blank and do it later on Trackers\./);
    assert.match(text, /Anything to remember\? \(optional\)/);
    assert.equal(app.$(`${DR} [data-act="line"]`).getAttribute("maxlength"), "140");
    assert.doesNotMatch(text, /Health Level goes|Your SFR is full|SFR \d+ \/ \d+/);
    // the press that goes blank all the way is one End
    assert.equal(app.$(`${DR} [data-actpanel="encend"] [data-actapply]`).disabled, false);
    assert.deepEqual(app.errors, []);
  });

  test(`EN5 screen: the previews, then one End, the wrap-up, and Undo from inside it, at ${width}`, () => {
    const ch = fight(), before = twin(ch);
    const app = open(ch, "main", width);
    openEnd(app, width);
    change(app, `${DR} [data-act="took:forge-fang"]`, true);
    assert.match(flat(form(app)), /SFR 5 \/ 13 → 10 \/ 13\./);
    change(app, `${DR} [data-act="doses:quickstitch"]`, "2");
    assert.match(flat(form(app)), /You lose 2 Health Levels: HP left 25 → 15\./);
    input(app, `${DR} [data-act="line"]`, "We got the <b>case</b>.");
    apply(app);
    const entry = last(app);
    assert.match(entry.label, /^Ended the encounter · 1 round: We got the <b>case<\/b>\. Refuel \+5 SFR\. Seta-16 Surge: Call of the Wild 0 → 1\. Quickstitch −10 HP\. /);
    assert.match(entry.label, /Blinded ended/);
    const a = activeChar(app);
    assert.deepEqual([a.trackers.damage, a.trackers.sfr.spent, a.trackers.conditions.length, a.trackers.encounter], [15, 3, 0, null]);
    assert.ok(modal(app), "the wrap-up opens");
    assert.equal(flat(app.$("#modal-title")), "The fight · 1 round");
    const body = flat(app.$("#modal .modal-body"));
    assert.ok(body.startsWith(entry.label), "the first line is the entry's own label");
    assert.equal(app.$("#modal .modal-body b"), null, "a player's line is text, never markup");
    assert.match(body, /SFR spent 11/);
    assert.match(body, /Damage taken 5/);
    assert.match(body, /Picked up: Blinded/);
    assert.match(body, /Used: Seta-16 Surge/);
    assert.doesNotMatch(body, /Shed|LUCK spent|Sanity lost|Exhaustion|Massive|Still running|cost you nothing/);
    assert.equal(focused(app), app.$("#modal .modal-foot [data-modalclose]"), "focus is the Close");
    assert.equal(flat(app.$("#modal #undotoast .toast-msg")), "Ended the encounter · 1 round", "the toast is inside the dialog, and short");
    assert.match(entry.label, /Refuel|Seta-16 Surge/, "while the log's line has what End did");
    press(app, "#undotoast [data-toastundo]");
    assert.equal(modal(app), null, "the wrap-up closes with End");
    assert.equal(activeChar(app).trackers.encounter.round, 1);
    assert.deepEqual(activeChar(app).trackers, before.trackers);
    assert.equal(focused(app), app.$(width === WIDE ? `${DR} [data-enchead]` : "#hdrstrip [data-encround]"));
    assert.deepEqual(app.errors, []);
  });

  test(`EN5 screen: Close goes to Start, and the log's The fight reads it again and comes back, at ${width}`, () => {
    const app = open(fight(), "progression", width);
    openEnd(app, width);
    apply(app);
    const was = flat(app.$("#modal .modal-body"));
    press(app, "#modal .modal-foot [data-modalclose]");
    assert.equal(modal(app), null);
    assert.equal(focused(app), app.$("#hdrstrip [data-encstart]") || app.$(`${DR} [data-encstart]`));
    const sel = `#main [data-wrapup="${last(app).seq}"]`;
    press(app, sel);
    assert.equal(flat(app.$("#modal .modal-body")), was);
    press(app, "#modal .modal-foot [data-modalclose]");
    assert.equal(focused(app), app.$(sel), "back to the same row");
    press(app, sel);
    assert.equal(flat(app.$("#modal .modal-body")), was, "twice shows the same thing");
    assert.deepEqual(app.errors, []);
  });

  test(`EN5 screen: Log a session says what it ends, "End encounter first" opens End's form, and logging is one entry with no dialog, at ${width}`, () => {
    const app = open(fight(), "progression", width);
    assert.match(flat(app.$("[data-sesencounter]")), /^Logging ends the encounter \(Round 1\) and switches everything off\. If you took a dose or a hit to your armor, end it yourself first\./);
    press(app, "#main [data-encendfirst]");
    assert.ok(form(app), "End's form is in the panel");
    assert.equal(focused(app), app.$(`${DR} [data-actpanel="encend"] h3`));
    press(app, `${DR} [data-actpanel="encend"] [data-actcancel]`);
    const n = activeChar(app).audit.length;
    input(app, "#main [data-seshours]", "3");
    press(app, "#main [data-seslog]");
    const a = activeChar(app);
    assert.equal(a.audit.length, n + 1);
    assert.match(last(app).label, /Seta-16 Surge: Call of the Wild 0 → 1/);
    assert.equal(a.trackers.conditions.length, 1, "Blinded stays: nobody was asked");
    assert.equal(modal(app), null, "no dialog over the night");
    assert.ok(app.$(`#main [data-wrapup="${last(app).seq}"]`), "its row has The fight");
    press(app, `#main [data-wrapup="${last(app).seq}"]`);
    assert.match(flat(app.$("#modal .modal-body")), /Used: Seta-16 Surge/);
    assert.deepEqual(app.errors, []);
  });
}

test("EN5 screen: wear is greyed on half an answer, with armorWear's own words, and Self-Healing rolls with no hit", () => {
  const app = open(fight({ armor: "hammerlock-reaper-overcoat", loss: 5 }), "main");
  openEnd(app);
  const go = () => app.$(`${DR} [data-actpanel="encend"] [data-actapply]`);
  change(app, `${DR} [data-act="roll"]`, "3");
  assert.equal(go().disabled, true);
  assert.match(flat(app.$(`${DR} [data-encwear] .hitwhy`)), /Self-Healing roll/);
  change(app, `${DR} [data-act="roll"]`, "");
  assert.equal(go().disabled, false);
  change(app, `${DR} [data-act="shCheck"]`, "3");
  change(app, `${DR} [data-act="shRoll"]`, "2");
  assert.match(flat(app.$(`${DR} [data-encwear]`)), /Self-Healing gives Hammerlock Reaper Overcoat 2 Durability back: 25 → 27\./);
  apply(app);
  assert.equal(activeChar(app).armor[0].integrityLoss, 3);
  assert.match(last(app).label, /Armor wear: Hammerlock Reaper Overcoat \+2 Self-Healing/);
  assert.deepEqual(app.errors, []);
});

test("EN5 screen: no wear row on undamaged armor with nothing to repair, and the doses prefill from what left the gear", () => {
  const ch = fight({ blinded: false });
  ch.trackers.damage = 0;
  ch.audit = ch.audit.filter(e => e.label !== "Hit");
  record(ch, "loadout", "Dose", () => ok(Engine.useGear(ch, Engine.carriedGear(ch, "quickstitch").index, 2)));
  const app = open(ch, "main");
  openEnd(app);
  assert.equal(app.$(`${DR} [data-encwear]`), null);
  assert.equal(app.$(`${DR} [data-act="doses:quickstitch"]`).value, "2");
  assert.match(flat(form(app)), /You lose 2 Health Levels: HP left 30 → 20\./);
  change(app, `${DR} [data-act="doses:quickstitch"]`, "1");
  assert.match(flat(form(app)), /You lose 1 Health Level: HP left 30 → 25\./);
  change(app, `${DR} [data-act="doses:quickstitch"]`, "99");
  assert.match(flat(form(app)), /You lose 6 Health Levels: HP left 30 → 0\./, "never more than there are");
  assert.match(flat(form(app)), /That takes your last Health Level\. You fall Unconscious, not Dying\./);
  assert.deepEqual(app.errors, []);
});

test("EN5 screen: a Self-Healing roll that brings nothing back says only that", () => {
  const app = open(fight({ armor: "hammerlock-reaper-overcoat", loss: 5 }), "main");
  openEnd(app);
  change(app, `${DR} [data-act="shCheck"]`, "1");
  assert.equal(flat(app.$(`${DR} [data-encwear] [data-encpreview]`)), "Self-Healing gives nothing back this time.");
  assert.deepEqual(app.errors, []);
});

test("EN5 screen: the wrap-up says Shook off", () => {
  const ch = fight({ blinded: false });
  record(ch, "condition", "Prone", () => ok(Engine.addCondition(ch, { id: "prone" })));
  record(ch, "condition", "Up", () => ok(Engine.removeCondition(ch, ch.trackers.conditions.findIndex(c => c.id === "prone"))));
  const app = open(ch, "main");
  openEnd(app);
  apply(app);
  assert.match(flat(app.$("#modal .modal-body")), /Shook off: Prone/);
  assert.deepEqual(app.errors, []);
});

test("EN5 screen: a line longer than its box is cut at 140", () => {
  const app = open(fight(), "main");
  openEnd(app);
  input(app, `${DR} [data-act="line"]`, "x".repeat(300));   // maxlength stops typing, not a script or an old browser
  apply(app);
  assert.match(last(app).label, /: x{140}\. /);
  assert.deepEqual(app.errors, []);
});

test("EN5 screen: a full pool says so, and a plain character's form asks nothing new", () => {
  const ch = fight({ blinded: false });
  ch.trackers.sfr.spent = 0;
  const app = open(ch, "main");
  openEnd(app);
  change(app, `${DR} [data-act="took:forge-fang"]`, true);
  assert.match(flat(form(app)), /Your SFR is full\./);
  const plain = lockedCharacter(); plain.identity.archetype = "professional"; started(plain);
  const other = open(plain, "main");
  openEnd(other);
  assert.equal(other.$(`${DR} [data-encask]`), null);
  assert.equal(other.$(`${DR} [data-encwear]`), null);
  apply(other);
  assert.match(flat(other.$("#modal .modal-body")), /It cost you nothing you can count\./);
  assert.deepEqual(other.errors, []);
});

test("EN5 screen: with Start gone from the log the wrap-up says it can't add up", () => {
  const ch = fight();
  ch.audit = [];
  record(ch, "damage", "Hit", () => { ch.trackers.damage += 2; });
  const app = open(ch, "main");
  openEnd(app);
  apply(app);
  assert.match(flat(app.$("#modal .modal-body")), /The start of this fight isn't in the log any more, so there's nothing to add up\./);
});

test("EN5 screen: switched off there is no The fight and no line about ending an encounter", () => {
  const ch = fight();
  record(ch, "encounter", "Ended", () => ok(Engine.encounterEnd(ch, {})));
  started(ch);
  const app = openSheet(ch, "progression", { width: WIDE, ...ENC_OFF });
  assert.equal(app.$("#main [data-wrapup]"), null);
  assert.equal(app.$("[data-sesencounter]"), null);
  assert.equal(app.$("#main [data-encendfirst]"), null);
  assert.deepEqual(app.errors, []);
});

// The GM's read-only copy of a player's file (Decision 257): it has its own log, with a fight already closed and another open.
test("EN5 screen: a GM's copy shows no line about ending an encounter and no The fight, and the open encounter is left as it was", () => {
  const ch = fight();
  record(ch, "encounter", "Ended", () => ok(Engine.encounterEnd(ch, {})));
  started(ch);
  ch.identity.name = "Dez"; ch.meta.id = "TAG-EEEE-EEEE-EEEE";
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  assert.ok(Engine.importSeat(t, pid, ch).ok);
  t.audit = [];
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON, ...ENC_ON } });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  app.click('[data-tsec="encounters"]');
  input(app, "[data-enc-name]", "Docks"); app.click("[data-enc-new]");
  app.click("[data-enc-player]"); input(app, "[data-enc-pname]", "Dez"); app.click("[data-enc-addplayer]");
  app.click("[data-eopenseat]");
  assert.ok(app.$("#main h1[data-rosheeth]"), "the copy's sheet is open");
  app.click('[data-rotab="progression"]');
  assert.match(flat(app.$("#main")), /Activity Log/);
  assert.equal(app.$("[data-sesencounter]"), null);
  assert.equal(app.$("#main [data-encendfirst]"), null);
  assert.equal(app.$("#main [data-wrapup]"), null);
  const stored = JSON.parse(app.window.localStorage.getItem("shadows.table.v1." + t.meta.id));
  assert.equal(Engine.seatCharacter(stored.table, "TAG-EEEE-EEEE-EEEE").trackers.encounter.round, 1, "the open encounter is as it was");
  assert.deepEqual(app.errors, []);
});
