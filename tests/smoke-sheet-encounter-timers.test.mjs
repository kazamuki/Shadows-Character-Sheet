/**
 * EN3 (Decisions 366, 367): timers on the sheet, in jsdom against the built single-file artifact. Rounds typed on a chip, effects
 * started and ended, the Nanomed Kit in the panel, and what the Reset and End forms say. The switch is on (Decision 375), so the key these boot
 * with does nothing. jsdom has no CSS: the geometry is `npm run phone-check`'s.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, lockedCharacter, openSheet, activeChar, GM_ON, clickIn, tableCard, focused, ENC_OFF } from "./smokekit.mjs";

const ENC_ON = { "shadows.feature.encounter": "on" };
const WIDE = 1300, NARROW = 390;
const DR = "#vdrawer";
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const press = (app, sel) => { const b = app.$(sel); assert.ok(b, `no element for ${sel}`); b.focus(); app.click(sel); return b; };
const change = (app, sel, value) => { const el = app.$(sel); assert.ok(el, `no element for ${sel}`); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };
const input = (app, sel, value) => { const el = app.$(sel); assert.ok(el, `no element for ${sel}`); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("input", { bubbles: true })); };
const open = (ch, section = "main", width = WIDE, storage = ENC_ON) => openSheet(ch, section, { width, storage: { ...storage } });
const twin = ch => JSON.parse(JSON.stringify(ch));
const ok = r => { assert.equal(r.ok, true, r.why); return r; };
const started = ch => { const was = twin(ch); ok(Engine.encounterStart(ch)); Engine.recordAction(ch, "encounter", "Started an encounter", was); return ch; };

/** A locked Professional with True Faith, Hallucinations, a Nanomed Kit, 20 damage and a Stunned chip. */
function person({ kit = 1, damage = 20 } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.stats.BOD.base = 8; ch.stats.INT.base = 7; ch.stats.COOL.base = 7;
  ch.advantages.push({ id: "true-faith", rank: 1 });
  ch.disadvantages.push({ id: "hallucinations", rank: 1 });
  for (let i = 0; i < kit; i++) ok(Engine.addLoadout(ch, "gear", "nanomed-kit"));
  ch.trackers.damage = damage;
  ok(Engine.addCondition(ch, { id: "stunned" }));
  return ch;
}
/** A locked Heroic Upyr with Icebound Resilience. */
function upyr() {
  const ch = lockedCharacter();
  ch.identity.archetype = "vampire"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["upyr"];
  ch.archetypeChoices.basePowers = { "icebound-resilience": 2 };
  return ch;
}
/** A Class II NCI and a Reflex Booster, desynced by System Failure with 2 rounds left. */
function desynced() {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  ok(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }));
  ok(Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "arm", side: "left", energy: 3 }));
  ok(Engine.systemFailure(ch, { row: "limb-desync", location: "arm", side: "left" }));
  return ch;
}
const openChip = (app, root = "#main", i = 0) => press(app, `${root} [data-condinfo="${i}"]`);

test("EN3 15: switched off, nothing new draws", () => {
  const off = (c, section, width) => openSheet(c, section, { width, ...ENC_OFF });
  const ch = person(); ch.trackers.timers = [{ effect: "true-faith", rounds: 3 }, { condition: "stunned", rounds: 2 }];
  for (const section of ["main", "trackers", "character", "loadout", "skills"]) {
    const app = off(twin(ch), section, WIDE);
    if (app.$("#main [data-condinfo]")) openChip(app);
    for (const sel of ["[data-condrounds]", "[data-timerkey]", "[data-timerstart]", "[data-timerroll]", ".cond-left", '[data-actopen="nanomed"][data-encsec]', "[data-encpanel]"])
      assert.equal(app.$(sel), null, `${sel} on ${section}`);
    assert.doesNotMatch(flat(app.$("#main")), /rounds? left/, section);
    assert.deepEqual(app.errors, []);
  }
  const pop = off(twin(ch), "main", NARROW);
  const hp = pop.$('[data-vpop="hp"]');
  if (hp) { press(pop, '[data-vpop="hp"]'); assert.equal(pop.$("#vpop [data-timerkey]"), null); }
  // A System Failure timer reads as it did, on the SF card.
  const sf = off(desynced(), "main", WIDE);
  assert.doesNotMatch(flat(sf.$("#main")), /2 rounds left/);
  press(sf, '#main [data-vpop="chrome"]');
  assert.match(flat(sf.$("#vpop [data-chrometimers]")), /2 rounds left/);
  assert.equal(sf.$("[data-timerkey]"), null);
});

test("EN3 16: rounds typed on a chip, on Main, in the popover and in the panel", () => {
  const made = (app, root) => {
    change(app, `${root} [data-condrounds="0"]`, "3");
    assert.deepEqual(activeChar(app).trackers.timers, [{ condition: "stunned", rounds: 3 }]);
    assert.equal(last(app).label, "Stunned: 3 rounds left");
    assert.match(flat(app.$(`${root} [data-condinfo="0"]`)), /3 rounds$/);
    assert.equal(focused(app), app.$(`${root} [data-condrounds="0"]`), "focus left the box");
    change(app, `${root} [data-condrounds="0"]`, "0");
    assert.deepEqual(activeChar(app).trackers.timers, [{ condition: "stunned", rounds: 3 }], "0 is refused");
    assert.equal(app.$(`${root} [data-condrounds="0"]`).value, "3");
    assert.equal(focused(app), app.$(`${root} [data-condrounds="0"]`), "a refusal keeps the box");
    change(app, `${root} [data-condrounds="0"]`, "");
    assert.deepEqual(activeChar(app).trackers.timers, []);
    assert.equal(last(app).label, "Stunned: no count");
    assert.deepEqual(app.errors, []);
  };
  const main = open(person(), "main", WIDE);
  openChip(main);
  made(main, "#main");
  const panel = open(started(person()), "main", WIDE);
  openChip(panel, DR);
  made(panel, DR);
  // Below the column, the Pain popover draws the same chips.
  const narrow = open(person(), "main", NARROW);
  press(narrow, 'header.top [data-vpop="pain"]');
  openChip(narrow, "#vpop");
  made(narrow, "#vpop");
});

test("EN3 17: Start, End and the kit land as the table says", () => {
  const app = open(started(person()), "main", WIDE);
  const sec = () => app.$(`${DR} [data-encsec="conditions"]`);
  assert.equal(flat(sec().querySelector("h3")), "Conditions and timers");
  // True Faith has a limit, so its one button is Use (Decision 370): the row, and a commit that says so.
  press(app, `${DR} [data-useit="true-faith"]`);
  assert.equal(last(app).label, "Used True Faith: 12 rounds");
  assert.equal(focused(app), app.$(`${DR} [data-useback="true-faith"]`), "Use is off while it counts");
  assert.match(flat(app.$(`${DR} [data-timerkey="effect:true-faith"]`)), /True Faith 12 rounds left/);
  assert.equal(app.$(`${DR} [data-timerstart="true-faith"]`), null, "one at a time");
  // A die with nothing typed: a notice, and focus on the box.
  press(app, `${DR} [data-timerstart="hallucinations"]`);
  assert.equal(focused(app), app.$(`${DR} [data-timerroll="hallucinations"]`));
  assert.equal(activeChar(app).trackers.timers.length, 1);
  input(app, `${DR} [data-timerroll="hallucinations"]`, "2");
  press(app, `${DR} [data-timerstart="hallucinations"]`);
  assert.equal(last(app).label, "Started Hallucinations: 2 rounds");
  // End: the row goes and focus lands on its Start, back again.
  press(app, `${DR} [data-timerkey="effect:hallucinations"] [data-timerend]`);
  assert.equal(last(app).label, "Ended Hallucinations");
  assert.equal(app.$(`${DR} [data-timerkey="effect:hallucinations"]`), null);
  assert.equal(focused(app), app.$(`${DR} [data-timerroll="hallucinations"]`) && app.$(`${DR} [data-timerstart="hallucinations"]`));
  // The kit: the form under the head, a second press keeps it, Cancel goes back to the button.
  press(app, `${DR} [data-actopen="nanomed"]`);
  assert.equal(focused(app), app.$(`${DR} [data-actpanel="nanomed"] h3`));
  assert.equal(app.$(`${DR} [data-act="hp"]`), null, "no HP box in an encounter");
  assert.match(flat(app.$(`${DR} [data-actpanel="nanomed"]`)), /Heals 1 HP at each Turn Reset, 8 in all\./);
  press(app, `${DR} [data-actcancel]`);
  assert.equal(focused(app), app.$(`${DR} [data-actopen="nanomed"]`));
  press(app, `${DR} [data-actopen="nanomed"]`);
  press(app, `${DR} [data-actapply]`);
  assert.equal(last(app).label, "Nanomed Kit: heals 8 HP over 8 rounds, one from your gear");
  assert.equal(activeChar(app).trackers.damage, 20, "nothing healed yet");
  assert.match(flat(app.$(`${DR} [data-timerkey="effect:nanomed-kit"]`)), /Nanomed Kit 8 rounds left/);
  assert.equal(focused(app), app.$(`${DR} [data-encsec="actions"] h3`), "the last kit: focus on Actions");
  assert.deepEqual(app.errors, []);
});

test("EN3 17b: a kit that isn't the last keeps focus on its button, and clears what it clears", () => {
  const ch = person({ kit: 2 }); ok(Engine.addCondition(ch, { id: "bleeding" }));
  const app = open(started(ch), "main", NARROW);
  press(app, "header.top [data-encround]");
  press(app, `${DR} [data-actopen="nanomed"]`);
  press(app, `${DR} [data-actapply]`);
  assert.match(last(app).label, /^Nanomed Kit: cleared Bleeding, heals 8 HP over 8 rounds, one from your gear$/);
  assert.equal(focused(app), app.$(`${DR} [data-actopen="nanomed"]`));
  assert.deepEqual(app.errors, []);
});

test("EN3 18: the Reset panel names what ends, once", () => {
  const ch = person();
  Engine.recordAberration(ch, { id: "quick-clot", permanence: "permanent" });
  ok(Engine.addCondition(ch, { id: "bleeding" }));
  ch.trackers.timers = [{ condition: "stunned", rounds: 1 }, { condition: "bleeding", rounds: 1 }];
  const app = open(started(ch), "main", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  const text = flat(app.$(`${DR} [data-actpanel="reset"]`));
  assert.match(text, /Stunned ends: its rounds are up\./);
  assert.equal((text.match(/Bleeding/g) || []).filter(Boolean).length >= 1, true);
  assert.doesNotMatch(text, /Bleeding ends: its rounds are up\./, "an Aberration already ends it");
  press(app, `${DR} [data-actapply]`);
  assert.equal(last(app).label.includes("Stunned ended"), true, last(app).label);
  assert.equal(focused(app), app.$(`${DR} [data-actopen="reset"]`));

  assert.deepEqual(app.errors, []);
});

test("EN3 19: Undo over the panel puts the timer, the Condition and the gear back, and keeps focus on the sheet", () => {
  for (const width of [WIDE, NARROW]) {
    const ch = person(); ch.trackers.timers = [{ condition: "stunned", rounds: 1 }];
    const app = open(started(ch), "main", width);
    if (width === NARROW) press(app, "header.top [data-encround]");
    press(app, `${DR} [data-actopen="nanomed"]`);
    press(app, `${DR} [data-actapply]`);
    press(app, "[data-toastundo]");
    assert.equal(activeChar(app).gear.find(g => g.id === "nanomed-kit").qty, 1);
    assert.deepEqual(activeChar(app).trackers.timers, [{ condition: "stunned", rounds: 1 }]);
    // toastLanding(): the round's heading over the sheet, the page's heading beside the column (EN2 19).
    const landing = () => width === NARROW ? app.$(`${DR} [data-enchead]`) : app.$("#main h1");
    assert.equal(focused(app), landing(), `focus after the kit's Undo at ${width}`);
    press(app, `${DR} [data-actopen="reset"]`);
    press(app, `${DR} [data-actapply]`);
    assert.equal(activeChar(app).trackers.conditions.length, 0);
    press(app, "[data-toastundo]");
    assert.equal(activeChar(app).trackers.conditions.length, 1);
    assert.deepEqual(activeChar(app).trackers.timers, [{ condition: "stunned", rounds: 1 }]);
    assert.equal(focused(app), landing(), `focus after Reset's Undo at ${width}`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN3 20: a second press of Nanomed Kit keeps the dose picked, and End's form keeps its ticks when a timer ends under it", () => {
  const ch = person({ kit: 2 });
  const app = open(started(ch), "main", WIDE);
  press(app, `${DR} [data-actopen="nanomed"]`);
  change(app, `${DR} [data-act="dose"]`, "2");
  press(app, `${DR} [data-actopen="nanomed"]`);
  assert.equal(app.$(`${DR} [data-act="dose"]`).value, "2", "the dose was wiped");
  press(app, `${DR} [data-actcancel]`);

  const two = person();
  two.trackers.timers = [{ condition: "stunned", rounds: 5 }, { effect: "true-faith", rounds: 5 }];
  const end = open(started(two), "main", WIDE);
  press(end, `${DR} [data-actopen="encend"]`);
  const box = key => end.$(`${DR} [data-act="keep:t:${key}"]`);
  box("effect:true-faith").click();
  assert.equal(box("effect:true-faith").checked, false);
  press(end, `${DR} [data-timerkey="condition:stunned"] [data-timerend], ${DR} [data-condrm="0"]`);
  assert.equal(box("condition:stunned"), null, "Stunned's row went");
  assert.equal(box("effect:true-faith").checked, false, "the tick was wiped");
  press(end, `${DR} [data-actapply]`);
  assert.deepEqual(activeChar(end).trackers.timers, [{ effect: "true-faith", rounds: 5 }]);
  assert.deepEqual(end.errors.concat(app.errors), []);
});

test("EN3 21: a GM's copy of a player's sheet draws no controls, and a claimed row heals as it did", () => {
  const ch = person();
  ch.meta.id = "TAG-EEEE-EEEE-EEEE"; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  ch.trackers.timers = [{ effect: "true-faith", rounds: 3 }, { condition: "stunned", rounds: 2 }];
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  ok(Engine.importSeat(t, pid, ch));
  t.audit = [];
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON, ...ENC_ON } });
  clickIn(app, tableCard(app, "Dead Air").querySelector("[data-topen]"));
  app.click(`[data-seat="${ch.meta.id}"]`);
  for (const tab of ["main", "trackers"]) {
    app.click(`[data-rotab="${tab}"]`);
    if (app.$("#main [data-condinfo]")) app.click('#main [data-condinfo="0"]');
    for (const sel of ["[data-condrounds]", "[data-timerkey]", "[data-timerstart]", "[data-timerend]", "[data-timerroll]", ".cond-left"]) assert.equal(app.$(`#main ${sel}`), null, `${sel} on ${tab}`);
  }
  // A claimed row's heal is the engine's own, without byRound.
  const row = twin(ch); row.trackers.timers = [];
  const r = ok(Engine.heal(row, { kind: "nanomed", dose: 1, hp: 8 }));
  assert.equal(r.healed, 8);
  assert.deepEqual(row.trackers.timers, []);
  assert.deepEqual(app.errors, []);
});

/** A fighter with a 1-round Stunned ahead of Bleeding and Prone, mid-encounter. */
function three() {
  const ch = person();
  ok(Engine.addCondition(ch, { id: "bleeding" }));
  ok(Engine.addCondition(ch, { id: "prone" }));
  ok(Engine.setConditionRounds(ch, 0, 1));
  return started(ch);
}
const openId = app => { const on = app.$(`${DR} .cond-chip.on [data-condinfo]`); return on ? activeChar(app).trackers.conditions[Number(on.dataset.condinfo)].id : null; };
const conditions = app => activeChar(app).trackers.conditions.map(c => c.id);

test("EN3 22: the open chip follows its Condition through a Reset, End and the kit", () => {
  for (const [from, after] of [[1, "bleeding"], [0, null]]) {
    const app = open(three(), "main", WIDE);
    openChip(app, DR, from);
    press(app, `${DR} [data-actopen="reset"]`);
    press(app, `${DR} [data-actapply]`);
    assert.deepEqual(conditions(app), ["bleeding", "prone"]);
    assert.equal(openId(app), after, `Reset, chip ${from}`);
  }
  const end = open(three(), "main", WIDE);
  openChip(end, DR, 1);
  press(end, `${DR} [data-actopen="encend"]`);
  press(end, `${DR} [data-actapply]`);
  assert.equal(openId(end) || (end.$("#main .cond-chip.on b") || {}).textContent || null, "Bleeding", "End");

  const kit = open(three(), "main", WIDE);
  openChip(kit, DR, 2);
  press(kit, `${DR} [data-actopen="nanomed"]`);
  press(kit, `${DR} [data-actapply]`);
  assert.deepEqual(conditions(kit), ["stunned", "prone"]);
  assert.equal(openId(kit), "prone", "kit");
});

test("EN3 23: Rounds left saves at once and redraws after the press that left it", async () => {
  const app = open(started(person()), "main", WIDE);
  openChip(app, DR);
  const reset = app.$(`${DR} [data-actopen="reset"]`);
  const fire = (el, type) => el.dispatchEvent(new app.window.Event(type, { bubbles: true }));
  const box = app.$(`${DR} [data-condrounds="0"]`);
  box.focus(); box.value = "3";
  fire(reset, "pointerdown"); box.blur(); fire(box, "change");
  assert.deepEqual(activeChar(app).trackers.timers, [{ condition: "stunned", rounds: 3 }], "saved on leaving");
  assert.equal(reset.isConnected, true, "the pressed button was replaced before its click");
  fire(reset, "pointerup"); reset.click();
  await new Promise(r => app.window.setTimeout(r, 5));
  assert.ok(app.$(`${DR} [data-actpanel="reset"]`), "the click was lost");
  assert.match(flat(app.$(`${DR} [data-condinfo="0"]`)), /3 rounds$/);
  assert.equal(focused(app), app.$(`${DR} [data-actpanel="reset"] h3`), "the form's heading lost focus to the redraw");

  // Tab: the redraw waits until focus has moved, and keeps it there.
  const again = app.$(`${DR} [data-condrounds="0"]`), next = app.$(`${DR} [data-condrm="0"]`);
  again.focus(); again.value = "2"; again.blur(); fire(again, "change"); next.focus();
  await new Promise(r => app.window.setTimeout(r, 5));
  assert.equal(focused(app), app.$(`${DR} [data-condrm="0"]`), "focus was dropped");
  // The next stop after the box is the Add a Condition summary, not the details around it.
  const box3 = app.$(`${DR} [data-condrounds="0"]`);
  box3.focus(); box3.value = "4"; box3.blur(); fire(box3, "change"); app.$(`${DR} .cond-add summary`).focus();
  await new Promise(r => app.window.setTimeout(r, 5));
  assert.equal(focused(app), app.$(`${DR} .cond-add summary`), "focus left the summary");
  assert.deepEqual(app.errors, []);
});

test("EN3 24: two limbs coming back are two lines, two kits are one", () => {
  const limbs = () => { const ch = desynced(); ok(Engine.installCyberware(ch, { category: "implant", name: "Kick Booster", location: "leg", side: "right", energy: 1 })); ok(Engine.systemFailure(ch, { row: "limb-desync", location: "leg", side: "right" })); ch.trackers.timers.forEach(t => { t.rounds = 1; }); return ch; };
  for (const opts of [ENC_OFF, {}]) {
    const app = openSheet(limbs(), "trackers", { width: WIDE, ...opts });
    assert.equal(!app.$("[data-encstart]"), opts === ENC_OFF, "one boot is switched off, the other on");
    press(app, '#main [data-actopen="reset"]');
    assert.equal((flat(app.$('#main [data-actpanel="reset"]')).match(/Limb DeSync ends/g) || []).length, 2);
    press(app, '#main [data-actpanel="reset"] [data-actapply]');
    assert.match(last(app).label, /Limb DeSync ended, Limb DeSync ended/);
  }
  const two = person();
  two.trackers.timers = [{ effect: "nanomed-kit", rounds: 1, of: 8, every: 1 }, { effect: "nanomed-kit", rounds: 1, of: 8, every: 1 }];
  const app = open(started(two), "main", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  press(app, `${DR} [data-actapply]`);
  assert.equal((last(app).label.match(/Nanomed Kit ended/g) || []).length, 1);
});

test("EN3 25: a logged session says what it healed", () => {
  const ch = person({ damage: 30 });
  ch.trackers.timers = [{ effect: "nanomed-kit", rounds: 8, of: 8, every: 1 }];
  const app = open(ch, "progression", WIDE);
  input(app, "[data-seshours]", "3"); input(app, "[data-sesip]", "3");
  app.click("[data-seslog]");
  assert.equal(activeChar(app).trackers.damage, 22);
  assert.match(last(app).label, /Nanomed Kit ended, \+8 HP/);
});

test("EN3 26: Reset says what ended in its one message, and drops it from what's waiting", async () => {
  const app = open(three(), "main", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  const waiting = flat(app.$(`${DR} [data-actpanel="reset"]`)).split("Your GM calls the checks:")[1];
  assert.match(waiting, /Bleeding/);
  assert.doesNotMatch(waiting, /Stunned/);
  press(app, `${DR} [data-actapply]`);
  await new Promise(r => app.window.setTimeout(r, 50));
  assert.equal(app.$("#announcer").textContent, "Round 2. Stunned ended.");
});
