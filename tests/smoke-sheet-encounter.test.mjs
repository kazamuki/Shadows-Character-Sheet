/**
 * EN1 (Decisions 359, 360): the encounter as state, in jsdom against the built single-file artifact. Start, the
 * End encounter panel (both in EN2's panel since Decision 361), the round a Turn Reset closes from every door, Log session's line, and a reload. Switched off by default, so
 * the tests that need it boot with the key in storage, as GM mode's did. The engine's numbers are pinned in engine.test.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, lockedCharacter, openSheet, activeChar, ENC_OFF } from "./smokekit.mjs";

const ENC_ON = { "shadows.feature.encounter": "on" };
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const undo = app => app.click("[data-toastundo]");
const strip = ch => { const c = JSON.parse(JSON.stringify(ch)); delete c.meta; return c; };
/** A locked Upyr with Iron Hide at rank 3 and Preternatural Speed, Heroic, so both can run. */
function upyr({ run = false } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "vampire"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["upyr"];
  ch.archetypeChoices.basePowers = { "iron-hide": 3 };
  if (run) for (const id of ["iron-hide", "preternatural-speed"]) assert.equal(Engine.startPower(ch, id).ok, true, id);
  return ch;
}
// From 1280px the vitals column is the panel, so Start and End are on the page beside every tab (Decision 361).
const open = (ch, section = "trackers", storage = ENC_ON) => openSheet(ch, section, { width: 1300, storage: { ...storage } });

test("EN1 11: switched off, there is no Encounter control", () => {
  const app = openSheet(lockedCharacter(), "trackers", ENC_OFF);
  assert.equal(app.$("[data-encpanel]"), null);
  assert.equal(app.$("[data-encstart]"), null);
  const ch = lockedCharacter();
  const on = openSheet(ch, "trackers");
  assert.ok(on.$("[data-encstart]"), "launched: a plain boot has Start");
  assert.deepEqual(app.errors, []);
});

test("EN1 12: Start, two Resets from two doors, End, each one Undo", () => {
  const app = open(upyr());
  // Each press is one commit: run it, Undo it (the toast's), see the character as it was, then run it again.
  const press = act => { const was = strip(activeChar(app)); act(); undo(app); assert.deepEqual(strip(activeChar(app)), was, "one Undo didn't put it back"); act(); };
  assert.equal(app.$("[data-encpanel]"), null);
  press(() => app.click("[data-encstart]"));
  assert.equal(last(app).label, "Started an encounter");
  assert.match(flat(app.$("[data-enchead]")), /Round 1/);
  assert.equal(app.window.document.activeElement, app.$("[data-enchead]"));
  // Trackers' own Turn Reset: a quiet round is appliable.
  press(() => {
    app.click('#main [data-actopen="reset"]');
    assert.match(flat(app.$('[data-actpanel="reset"]')), /Ends Round 1\. Round 2 starts\./);
    assert.equal(app.$("[data-actapply]").disabled, false, "Apply Reset is disabled in a quiet round");
    app.click("[data-actapply]");
  });
  assert.match(last(app).label, /^Turn Reset: Round 1 ended/);
  assert.equal(activeChar(app).trackers.encounter.round, 2);
  // The SFR popover's door. Main's card opens the panel in an encounter, so the popover is opened by the sheet's own opener.
  app.click('[data-sec="main"]');
  app.window.eval('openVitalPopover("sfr")');
  app.click('#vpop [data-trk="sfr|1"]');
  app.click("#vpop [data-popreset]");
  assert.match(flat(app.$('[data-actpanel="reset"]')), /Ends Round 2\. Round 3 starts\./);
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.encounter.round, 3);
  undo(app);
  assert.equal(activeChar(app).trackers.encounter.round, 2);
  assert.equal(activeChar(app).trackers.sfr.turn, 1, "one Undo gives the SFR count back too");
  app.click('[data-sec="main"]');
  app.window.eval('openVitalPopover("sfr")');
  app.click("#vpop [data-popreset]");
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.encounter.round, 3);
  assert.match(flat(app.$("[data-enchead]")), /Round 3/);
  // End with nothing running.
  press(() => {
    app.click('#vdrawer [data-actopen="encend"]');
    assert.match(flat(app.$('[data-actpanel="encend"]')), /End the encounter after Round 3\?/);
    assert.match(flat(app.$('[data-actpanel="encend"]')), /Nothing is running\./);
    app.click("[data-actapply]");
  });
  assert.equal(last(app).label, "Ended the encounter · 3 rounds");
  assert.equal(activeChar(app).trackers.encounter, null);
  app.click("#modal .modal-foot [data-modalclose]");   // EN5: End opens the wrap-up; Close goes to Start
  assert.equal(app.window.document.activeElement, app.$("[data-encstart]"));
  assert.deepEqual(app.errors, []);
});

test("EN1 13: End's panel lists what runs, ticked, and says when a Reset is due", () => {
  const ch = upyr({ run: true });
  { const was = JSON.parse(JSON.stringify(ch)); Engine.encounterStart(ch); Engine.recordAction(ch, "encounter", "Started an encounter", was); }
  { const was = JSON.parse(JSON.stringify(ch)); ch.trackers.damage = 1; Engine.recordAction(ch, "damage", "Hurt", was); }
  const app = open(ch);
  app.click('#vdrawer [data-actopen="encend"]');
  const panel = () => app.$('[data-actpanel="encend"]');
  assert.match(flat(panel()), /This round hasn't had its Turn Reset\. Ending now clears it unbilled\./);
  const boxes = [...panel().querySelectorAll('input[data-act^="keep:"]')];
  assert.equal(boxes.length, 2);
  assert.ok(boxes.every(b => b.checked), "every Switch off is ticked");
  assert.match(flat(panel()), /Iron Hide · 3 SFR a round/);
  // Unticking keeps one, and says what it pays.
  boxes[0].checked = false; boxes[0].dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.match(flat(panel()), /Pays 3 SFR for the next scene\./);
  // Turn Reset first closes this panel and opens Reset's.
  app.click("[data-encresetfirst]");
  assert.equal(app.$('[data-actpanel="encend"]'), null);
  assert.ok(app.$('[data-actpanel="reset"]'));
  app.click("[data-actcancel]");
  app.click('#vdrawer [data-actopen="encend"]');
  assert.ok(panel().querySelectorAll('input[data-act^="keep:"]')[0].checked, "a reopened panel starts ticked");
  app.click("[data-actapply]");
  const c = activeChar(app);
  assert.deepEqual(c.trackers.running, []);
  assert.match(last(app).label, /^Ended the encounter · 1 round\. Iron Hide, Preternatural Speed stopped|^Ended the encounter · 1 round\. .*stopped/);
  assert.deepEqual(app.errors, []);
});

test("EN1 14: Log session mid-encounter says so first and logs one entry", () => {
  const ch = upyr({ run: true });
  Engine.encounterStart(ch); Engine.applyReset(ch, {}, {});
  const app = open(ch, "progression");
  assert.match(flat(app.$("[data-sesencounter]")), /Logging ends the encounter \(Round 2\) and switches everything off\./);
  const n = activeChar(app).audit.length;
  app.$("[data-seshours]").value = "3"; app.$("[data-seshours]").dispatchEvent(new app.window.Event("input", { bubbles: true }));
  app.click("[data-seslog]");
  const c = activeChar(app);
  assert.equal(c.audit.length, n + 1, "one entry");
  assert.match(last(app).label, /^Ended the encounter · 2 rounds\. Log session/);
  assert.equal(c.trackers.encounter, null);
  undo(app);
  assert.equal(activeChar(app).trackers.encounter.round, 2, "one Undo restores the encounter");
  assert.deepEqual(app.errors, []);
});

test("EN1 15: the encounter survives a reload", () => {
  const app = open(upyr());
  app.click("[data-encstart]");
  app.click('#main [data-actopen="reset"]'); app.click("[data-actapply]");
  const again = open(activeChar(app));
  assert.match(flat(again.$("[data-enchead]")), /Round 2/);
  assert.deepEqual(again.errors, []);
});

test("EN1 13b: Cancel on End's panel puts focus back on End encounter", () => {
  const ch = upyr(); Engine.encounterStart(ch);
  const app = open(ch);
  app.click('#vdrawer [data-actopen="encend"]');
  app.click("[data-actcancel]");
  assert.equal(app.window.document.activeElement, app.$('#vdrawer [data-actopen="encend"]'));
});

test("EN1 13c: no reset-due line right after a Turn Reset, with a power running", () => {
  const app = open(upyr({ run: true }));
  app.click("[data-encstart]");
  app.click('#main [data-actopen="reset"]'); app.click("[data-actapply]");
  app.click('#vdrawer [data-actopen="encend"]');
  assert.equal(app.$("[data-encresetdue]"), null);
  assert.equal(app.$("[data-encresetfirst]"), null);
  assert.deepEqual(app.errors, []);
});
