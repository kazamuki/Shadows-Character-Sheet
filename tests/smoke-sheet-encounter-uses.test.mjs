/**
 * EN4 (Decisions 369, 370): limited uses on the sheet, in jsdom against the built single-file artifact. The panel's section and
 * Main's block, Use, Mark and Put one back, the third answer to At zero, Unfazed and what End and Log session say. The switch is on
 * (Decision 374), so the key these boot with does nothing. jsdom has no CSS: the geometry is `npm run phone-check`'s.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, lockedCharacter, openSheet, activeChar, tableCard, focused, GM_ON, clickIn, ENC_OFF } from "./smokekit.mjs";
import { boot } from "./harness.mjs";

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
const useKey = (app, key, root = DR) => app.$(`${root} [data-useit="${key}"]`);
const row = (app, key, root = DR) => app.$(`${root} [data-userow="${key}"]`);
const press$ = (app, key, root = DR) => press(app, `${root} [data-useit="${key}"]`);
const back = (app, key, root = DR) => press(app, `${root} [data-useback="${key}"]`);

/** A locked Professional with two Favored Skills, Untouchable 3, Nine Lives, True Faith, Spirit Guide, Berserker and Unfazed. */
function person({ untouchable = 3 } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.stats.BOD.base = 8; ch.stats.INT.base = 7; ch.stats.COOL.base = 7;
  ch.skills.rifles = { rank: 2, ipe: 0 }; ch.skills.stealth = { rank: 2, ipe: 0 };
  ch.advantages.push({ id: "favored-skill", rank: 2, selections: { skill: ["rifles", "stealth"] } });
  for (const [id, rank] of [["untouchable", untouchable], ["nine-lives", 1], ["true-faith", 1], ["spirit-guide", 1]]) ch.advantages.push({ id, rank });
  ch.disadvantages.push({ id: "berserker", rank: 1 });
  ch.progression.milestones.major.push({ id: "unfazed", date: "2026-12-22" });
  return ch;
}
function wolf(origin, powers) {
  const ch = lockedCharacter();
  ch.identity.archetype = "werewolf"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = [origin];
  ch.archetypeChoices.basePowers = powers;
  return ch;
}
function draugur() {
  const ch = lockedCharacter();
  ch.identity.archetype = "vampire"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["draugur"];
  ch.archetypeChoices.basePowers = { "deathless-resilience": 1 };
  return ch;
}
/** The toast shows its whole label: a long one wraps, and isn't cut to an ellipsis (the geometry is a browser's to check). */
const wraps = (app, why) => assert.ok(app.$("#undotoast .toast-msg.wrap"), `the toast is cut: ${why}`);
const none = () => { const ch = lockedCharacter(); ch.identity.archetype = "professional"; return ch; };

test("EN4 14: switched off, nothing new draws and nothing reads differently", () => {
  const off = (c, section, width) => openSheet(c, section, { width, ...ENC_OFF });
  const ch = person(); started(ch);
  ch.trackers.uses = { "favored-skill:rifles": 1, "favored-skill:stealth": 2, "untouchable": 3, "nine-lives": 4, "unfazed": 1 };
  ch.progression.milestones.major.push({ id: "defensive-dance", date: "2026-12-22" });
  for (const section of ["main", "trackers", "character", "loadout", "skills", "sessions"]) {
    const app = off(twin(ch), section, WIDE);
    for (const sel of ["[data-useit]", "[data-useback]", "[data-userow]", '[data-encsec="uses"]', "[data-usepass]", "[data-usesback]"])
      assert.equal(app.$(sel), null, `${sel} on ${section}`);
    assert.doesNotMatch(flat(app.$("#main")), /Limited uses|left this encounter|Uses that come back/, section);
    assert.deepEqual(app.errors, []);
  }
  // True Faith still starts from its own Start, and both At zero checks have two answers and the old sentence.
  const hit = off(twin(ch), "main", WIDE);
  press(hit, "#main [data-hitopen]");
  input(hit, '#modal [data-hit="damage"]', String(Engine.health(activeChar(hit)).total - activeChar(hit).trackers.damage));
  assert.equal(hit.$$('#modal [data-hit="atZero"] option').length, 3);
  assert.match(flat(hit.$("#modal")), /Nine Lives can pass this check for you without a roll\./);
  const down = twin(ch); down.trackers.damage = Engine.health(down).total - 1; ok(Engine.addCondition(down, { id: "bleeding" }));
  const reset = off(down, "trackers", WIDE);
  press(reset, '#main [data-actopen="reset"]');
  assert.equal(reset.$$('#main [data-act="atZero"] option').length, 3);
  // The SAN Breaker form has Held and Apply only, and a logged session says nothing of uses.
  const san = off(twin(ch), "trackers", WIDE);
  press(san, '#main [data-actopen="sanbreak"]');
  assert.equal(san.$("[data-usepass]"), null);
  const log = off(twin(ch), "sessions", WIDE);
  input(log, "#main [data-sestitle]", "The Pier");
  input(log, "#main [data-seshours]", "3");
  press(log, "#main [data-seslog]");
  assert.doesNotMatch(last(log).label, /Uses back/);
});

test("EN4 15: Use, Mark and Put one back land as the table says, from the panel and from Main", () => {
  const app = open(started(person()), "main", WIDE);
  const sec = () => app.$(`${DR} [data-encsec="uses"]`);
  assert.equal(flat(sec().querySelector("h3")), "Limited uses");
  // Use, in place, focus on the same button.
  press$(app, "untouchable");
  assert.equal(last(app).label, "Used Untouchable: 2 of 3 left this encounter");
  wraps(app, "Use");
  assert.match(flat(row(app, "untouchable")), /2 of 3 left this encounter/);
  assert.equal(focused(app), useKey(app, "untouchable"));
  // Put one back: the same button while one is spent, Use when none is.
  press$(app, "untouchable");
  back(app, "untouchable");
  assert.equal(last(app).label, "Put back Untouchable: 2 of 3 left this encounter");
  wraps(app, "Put one back");
  assert.equal(focused(app), app.$(`${DR} [data-useback="untouchable"]`));
  back(app, "untouchable");
  assert.equal(app.$(`${DR} [data-useback="untouchable"]`), null);
  assert.equal(focused(app), useKey(app, "untouchable"));
  // Past the limit: the row warns and Use still works.
  for (let i = 0; i < 4; i++) press$(app, "untouchable");
  assert.equal(last(app).label, "Used Untouchable: 1 past its limit");
  assert.match(flat(row(app, "untouchable")), /1 past its limit\. Your GM's call\./);
  assert.ok(row(app, "untouchable").querySelector(".use-count.bad"));
  assert.equal(focused(app), useKey(app, "untouchable"));
  // A Disadvantage: Mark.
  assert.equal(flat(useKey(app, "berserker")), "Mark");
  assert.match(flat(row(app, "berserker")), /Not yet this encounter/);
  press$(app, "berserker");
  assert.equal(last(app).label, "Marked Berserker");
  assert.match(flat(row(app, "berserker")), /Marked this encounter/);
  // Marked once: Mark goes, Unmark is the only button and takes focus; unmarking puts it back on Mark.
  const unmark = () => app.$(`${DR} [data-useback="berserker"]`);
  assert.equal(useKey(app, "berserker"), null, "it can't be marked twice");
  assert.equal(row(app, "berserker").querySelectorAll("button").length, 1);
  assert.equal(flat(unmark()), "Unmark");
  assert.equal(unmark().getAttribute("aria-label"), "Unmark Berserker");
  assert.equal(focused(app), unmark());
  back(app, "berserker");
  assert.equal(last(app).label, "Unmarked Berserker");
  assert.match(flat(row(app, "berserker")), /Not yet this encounter/);
  assert.equal(unmark(), null);
  assert.equal(focused(app), useKey(app, "berserker"));
  // True Faith: its one button starts the rounds, then it's greyed with a reason and focus goes to Put one back.
  press$(app, "true-faith");
  assert.equal(last(app).label, "Used True Faith: 12 rounds");
  assert.match(flat(app.$(`${DR} [data-timerkey="effect:true-faith"]`)), /True Faith 12 rounds left/);
  assert.equal(useKey(app, "true-faith").disabled, true);
  assert.match(flat(row(app, "true-faith")), /True Faith is already counting\./);
  assert.equal(focused(app), app.$(`${DR} [data-useback="true-faith"]`));
  assert.deepEqual(app.errors, []);

  // Main's block holds the session's and the lifetime's, with the same buttons.
  const main = open(person(), "main", WIDE);
  assert.equal(flat(main.$("#main [data-encsec=uses] h3")), "Limited uses");
  press$(main, "spirit-guide", "#main");
  assert.equal(last(main).label, "Used Spirit Guide: 0 of 1 left this session");
  assert.equal(focused(main), useKey(main, "spirit-guide", "#main"));
  back(main, "spirit-guide", "#main");
  assert.equal(last(main).label, "Put back Spirit Guide: 1 of 1 left this session");
  assert.equal(focused(main), useKey(main, "spirit-guide", "#main"));
  press$(main, "nine-lives", "#main");
  assert.equal(last(main).label, "Used Nine Lives: 8 of 9 left in your lifetime");
  assert.deepEqual(main.errors, []);

  // A price: SFR moves, and the pool that can't pay greys the button with the reason.
  const vamp = open(started(draugur()), "main", WIDE);
  assert.equal(flat(useKey(vamp, "deathless-resilience")), "Use, 3 SFR");
  press$(vamp, "deathless-resilience");
  assert.equal(last(vamp).label, "Used Deathless Resilience: 3 SFR, 0 of 1 left this encounter");
  assert.equal(activeChar(vamp).trackers.sfr.spent, 3);
  assert.equal(focused(vamp), useKey(vamp, "deathless-resilience"));
  const poor = started(draugur()); poor.trackers.sfr = { spent: Engine.sfr(poor).value - 2, turn: 0 };
  const broke = open(poor, "main", WIDE);
  assert.equal(useKey(broke, "deathless-resilience").disabled, true);
  assert.match(flat(row(broke, "deathless-resilience")), /needs 3 SFR, 2 left\./);

  // A scene price: paid, the button goes, focus to Put one back. A regain says what it will give.
  const w = open(started(wolf("trueborn", { "scent-tracking": 1 })), "main", WIDE);
  press$(w, "scent-tracking");
  assert.equal(last(w).label, "Paid Scent Tracking: 1 SFR this scene");
  assert.match(flat(row(w, "scent-tracking")), /Paid this scene/);
  assert.equal(useKey(w, "scent-tracking"), null);
  assert.equal(focused(w), w.$(`${DR} [data-useback="scent-tracking"]`));
  back(w, "scent-tracking");
  assert.equal(last(w).label, "Put back Scent Tracking: not paid this scene");
  assert.equal(focused(w), useKey(w, "scent-tracking"));
  const s = started(wolf("forge-fang", { "seta-16-surge": 2 })); s.trackers.sfr = { spent: 8, turn: 4 };
  const forge = open(s, "main", WIDE);
  assert.equal(flat(useKey(forge, "seta-16-surge")), "Use, +6 SFR");
  press$(forge, "seta-16-surge");
  assert.equal(last(forge).label, "Used Seta-16 Surge: +6 SFR");
  assert.deepEqual(activeChar(forge).trackers.sfr, { spent: 2, turn: 4 });
  assert.deepEqual(forge.errors, []);
});

test("EN4 16: Main shows a session's and a lifetime's uses, in and out of an encounter, and nothing for a character with neither", () => {
  for (const ch of [person(), started(person())]) {
    const app = open(ch, "main", WIDE);
    assert.deepEqual(app.$$("#main [data-userow]").map(r => r.dataset.userow), ["spirit-guide", "nine-lives"]);
    assert.ok(app.$("#main .main-conditions + .main-uses"), "not under Conditions");
  }
  const only = open(started(none()), "main", WIDE);
  assert.equal(only.$('[data-encsec="uses"]'), null);
  const untouchable = none(); untouchable.advantages.push({ id: "untouchable", rank: 1 });
  assert.equal(open(untouchable, "main", WIDE).$('#main [data-encsec="uses"]'), null);
});

test("EN4 17: True Faith has one button, and its timer's End goes to it", () => {
  const app = open(started(person()), "main", WIDE);
  assert.equal(app.$(`${DR} [data-timerstart="true-faith"]`), null);
  press$(app, "true-faith");
  press(app, `${DR} [data-timerkey="effect:true-faith"] [data-timerend]`);
  assert.equal(app.$(`${DR} [data-timerkey="effect:true-faith"]`), null);
  assert.equal(focused(app), useKey(app, "true-faith"));
});

const atZero = ch => { ch.trackers.damage = Engine.health(ch).total - 1; return ch; };

test("EN4 18: Nine Lives answers At zero in Take a hit and in the Reset panel", () => {
  // Take a hit: a third answer, Unconscious and Prone, one spent, one commit, and the preview agrees.
  const app = open(person(), "main", WIDE);
  press(app, "#main [data-hitopen]");
  input(app, '#modal [data-hit="damage"]', String(Engine.health(activeChar(app)).total));
  const options = () => app.$$('#modal [data-hit="atZero"] option').map(o => o.textContent);
  assert.deepEqual(options(), ["Did you pass?", "Passed", "Failed", "Nine Lives (9 left)"]);
  change(app, '#modal [data-hit="atZero"]', "free");
  if (app.$('#modal [data-hit="shock"]')) change(app, '#modal [data-hit="shock"]', "pass");
  const preview = flat(app.$("#modal [data-hitafter]"));
  assert.match(preview, /Unconscious/);
  const before = activeChar(app).audit.length;
  press(app, "#modal [data-hitapply]");
  const ch = activeChar(app);
  assert.equal(ch.audit.length, before + 1, "one commit");
  assert.match(last(app).label, / · Nine Lives: 8 left$/);
  assert.deepEqual(ch.trackers.uses, { "nine-lives": 1 });
  assert.deepEqual(ch.trackers.conditions.map(c => c.id).filter(id => id === "unconscious" || id === "prone").sort(), ["prone", "unconscious"]);
  assert.deepEqual(app.errors, []);

  // The Reset panel, the same way.
  const down = atZero(person()); ok(Engine.addCondition(down, { id: "bleeding" }));
  const reset = open(started(down), "main", WIDE);
  press(reset, `${DR} [data-actopen="reset"]`);
  assert.match(flat(reset.$(`${DR} [data-actpanel="reset"]`)), /Nine Lives can pass this check for you without a roll\./);
  change(reset, `${DR} [data-act="atZero"]`, "free");
  press(reset, `${DR} [data-actapply]`);
  assert.match(last(reset).label, /^Turn Reset: .*Nine Lives: 8 left/);
  wraps(reset, "Turn Reset with a life spent");
  assert.deepEqual(activeChar(reset).trackers.uses, { "nine-lives": 1 });
  assert.ok(activeChar(reset).trackers.conditions.some(c => c.id === "unconscious"));
  assert.equal(focused(reset), reset.$(`${DR} [data-actopen="reset"]`));
  assert.deepEqual(reset.errors, []);

  // None left: not offered, and the sentence isn't said.
  const spent = atZero(person()); spent.trackers.uses = { "nine-lives": 9 }; ok(Engine.addCondition(spent, { id: "bleeding" }));
  const none9 = open(started(spent), "main", WIDE);
  press(none9, `${DR} [data-actopen="reset"]`);
  assert.equal(none9.$$(`${DR} [data-act="atZero"] option`).length, 3);
  assert.doesNotMatch(flat(none9.$(`${DR} [data-actpanel="reset"]`)), /Nine Lives can pass/);
});

test("EN4 19: a Reset form left open doesn't spend a life that's gone", () => {
  const ch = atZero(person()); ch.trackers.uses = { "nine-lives": 8 }; ok(Engine.addCondition(ch, { id: "bleeding" }));
  const app = open(started(ch), "main", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  change(app, `${DR} [data-act="atZero"]`, "free");
  press$(app, "nine-lives");
  const log = activeChar(app).audit.length;
  press(app, `${DR} [data-actapply]`);
  assert.equal(activeChar(app).audit.length, log, "nothing applied");
  assert.deepEqual(activeChar(app).trackers.uses, { "nine-lives": 9 }, "no tenth life");
  assert.match(flat(app.$("#toasts, .toast, body")), /No lives left\. Mark the check at zero as passed or failed\./);
  assert.equal(app.$(`${DR} [data-act="atZero"]`).value, "");
  // Take a hit asks again on Apply, as the Reset does.
  const last9 = person(); last9.trackers.uses = { "nine-lives": 8 };
  const hit = open(last9, "main", WIDE);
  press(hit, "#main [data-hitopen]");
  input(hit, '#modal [data-hit="damage"]', String(Engine.health(activeChar(hit)).total));
  change(hit, '#modal [data-hit="atZero"]', "free");
  if (hit.$('#modal [data-hit="shock"]')) change(hit, '#modal [data-hit="shock"]', "pass");
  press(hit, '#main [data-useit="nine-lives"]');
  const n = activeChar(hit).audit.length;
  press(hit, "#modal [data-hitapply]");
  assert.equal(activeChar(hit).audit.length, n, "nothing applied");
  assert.deepEqual(activeChar(hit).trackers.uses, { "nine-lives": 9 }, "no tenth life");
  assert.equal(hit.$('#modal [data-hit="atZero"]').value, "");
  assert.deepEqual(hit.errors, []);
});

test("EN4 20: Unfazed closes the SAN Breaker Check", () => {
  const app = open(started(person()), "trackers", WIDE);
  press(app, '#main [data-actopen="sanbreak"]');
  assert.equal(flat(app.$("[data-usepass]")), "Unfazed");
  const n = activeChar(app).audit.length, loss = activeChar(app).trackers.san.loss;
  press(app, "[data-usepass]");
  assert.equal(activeChar(app).audit.length, n + 1);
  assert.equal(last(app).label, "SAN Breaker Check: Unfazed");
  assert.equal(activeChar(app).trackers.san.loss, loss, "no SAN lost");
  assert.equal(app.$('[data-actpanel="sanbreak"]'), null);
  assert.equal(focused(app), app.$('#main [data-actopen="sanbreak"]'));
  // Used once: not offered.
  press(app, '#main [data-actopen="sanbreak"]');
  assert.equal(app.$("[data-usepass]"), null);
  assert.deepEqual(app.errors, []);
  // No encounter: not offered.
  const out = open(person(), "trackers", WIDE);
  press(out, '#main [data-actopen="sanbreak"]');
  assert.equal(out.$("[data-usepass]"), null);
  // Undo closes the encounter under an open form: the button goes.
  const under = open(person(), "trackers", WIDE);
  press(under, "[data-encstart]");
  press(under, '#main [data-actopen="sanbreak"]');
  assert.ok(under.$("[data-usepass]"));
  press(under, "#undotoast [data-toastundo]");
  assert.equal(activeChar(under).trackers.encounter, null, "Undo took the encounter back");
  assert.equal(under.$("[data-usepass]"), null);
  assert.deepEqual(under.errors, []);
});

test("EN4 20: Unfazed pressed from a form that's out of date spends nothing", () => {
  const app = open(started(person()), "trackers", WIDE);
  press(app, '#main [data-actopen="sanbreak"]');
  const stale = app.$("[data-usepass]");
  press$(app, "unfazed");
  const n = activeChar(app).audit.length;
  stale.onclick();
  assert.equal(activeChar(app).audit.length, n, "nothing applied");
  assert.deepEqual(activeChar(app).trackers.uses, { "unfazed": 1 }, "no second use");
  assert.match(flat(app.$("body")), /None left\./);
  assert.deepEqual(app.errors, []);
});

test("EN4 21: End's form, End's line and Log session's line name the same uses", () => {
  const app = open(started(person()), "main", WIDE);
  press$(app, "untouchable");
  press$(app, "favored-skill:rifles");
  press$(app, "spirit-guide");
  press(app, `${DR} [data-actopen="encend"]`);
  assert.equal(flat(app.$(`${DR} [data-usesback]`)), "Uses that come back: Favored Skill (Rifles), Untouchable.");
  press(app, `${DR} [data-actapply]`);
  assert.match(last(app).label, /^Ended the encounter · 1 round\. Uses back: Favored Skill \(Rifles\), Untouchable$/);
  wraps(app, "End");
  assert.equal(app.$(`${DR} [data-encsec="uses"]`), null, "the section goes with the panel");
  assert.match(flat(app.$('#main [data-userow="spirit-guide"]')), /0 of 1 left this session/);
  assert.deepEqual(app.errors, []);

  const both = started(person());
  ok(Engine.useLimited(both, "untouchable")); ok(Engine.useLimited(both, "spirit-guide"));
  for (const open_ of [true, false]) {
    const c = twin(both); if (!open_) ok(Engine.encounterEnd(c, {}));
    const log = open(c, "sessions", WIDE);
    input(log, "#main [data-sestitle]", "The Pier");
    input(log, "#main [data-seshours]", "3");
    press(log, "#main [data-seslog]");
    wraps(log, "Log session");
    if (open_) assert.match(last(log).label, /^Ended the encounter · 1 round\. Log session: The Pier\. Uses back: Untouchable, Spirit Guide\.$/);
    else assert.match(last(log).label, /^Log session: The Pier\. Uses back: Spirit Guide\.$/);
  }
  // A scene price paid comes back at End, and End's form says so.
  const pack = started(wolf("trueborn", { "scent-tracking": 1 }));
  ok(Engine.useLimited(pack, "scent-tracking"));
  const w = open(pack, "main", WIDE);
  press(w, `${DR} [data-actopen="encend"]`);
  assert.equal(flat(w.$(`${DR} [data-usesback]`)), "Uses that come back: Scent Tracking.");
});

test("EN4 22: Undo over the panel keeps focus on the sheet", () => {
  for (const width of [WIDE, NARROW]) {
    const app = open(started(person()), "main", width);
    if (width === NARROW) press(app, "header.top [data-encround]");
    press$(app, "untouchable");
    press(app, "[data-toastundo]");
    assert.deepEqual(activeChar(app).trackers.uses, {});
    const landing = () => width === NARROW ? app.$(`${DR} [data-enchead]`) : app.$("#main h1");
    assert.equal(focused(app), landing(), `focus after the Undo at ${width}`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN4 23: a GM's copy of a player's sheet draws none of it, and a claimed row's hit and Reset are the same with uses and without", () => {
  const file = uses => {
    const ch = person(); ch.meta.id = "TAG-EEEE-EEEE-EEEE"; ch.meta.updated = "2026-10-02T10:00:00.000Z";
    ch.trackers.damage = 5; started(ch); ch.trackers.uses = uses; return ch;
  };
  const seat = uses => {
    const t = Engine.newTable("Dead Air");
    const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
    ok(Engine.importSeat(t, pid, file(uses)));
    t.audit = [];
    return t;
  };
  const t = seat({ "nine-lives": 1, "untouchable": 2, "spirit-guide": 1 });
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON, ...ENC_ON } });
  clickIn(app, tableCard(app, "Dead Air").querySelector("[data-topen]"));
  app.click('[data-seat="TAG-EEEE-EEEE-EEEE"]');
  for (const tab of ["main", "trackers"]) {
    app.click(`[data-rotab="${tab}"]`);
    for (const sel of ["[data-useit]", "[data-useback]", '[data-encsec="uses"]', "[data-usepass]"]) assert.equal(app.$(`#main ${sel}`), null, `${sel} on ${tab}`);
  }
  assert.deepEqual(app.errors, []);

  // The engine's claimed row: the hit, the Reset and what the row reads are the same with uses as without.
  const run = uses => {
    const t = seat(uses);
    const e = Engine.addEncounter(t, { name: "Docks" }).id;
    const id = ok(Engine.addParticipant(t, e, { kind: "pc", name: "Test Subject" })).id;
    ok(Engine.startEncounter(t, e));
    const hit = { damage: 60, damageType: "ballistic", category: "regular", location: "torso" };
    const h = Engine.applyEncounterHit(t, e, id, hit, { atZero: "pass", shock: "pass", conditions: [] });
    const r = Engine.resolveEncounterReset(t, e, {});
    const view = Engine.encounterView(t, e, []).rows.find(x => x.row.id === id);
    assert.equal(h.ok, true, h.why); assert.equal(r.ok, true, r.why);
    return JSON.stringify([h, r, view.health]).replace(/R-[0-9A-Z]{8}/g, "R");
  };
  assert.equal(run({}), run({ "nine-lives": 9, "untouchable": 3 }));
});
