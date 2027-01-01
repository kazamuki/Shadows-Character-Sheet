/**
 * EN2 (Decisions 361, 362): the encounter's panel, in jsdom against the built single-file artifact. The vitals column's place from
 * 1280px, a bottom sheet below, Start where the vitals are, and every control doing what it does on Main or Trackers. The switch is
 * on (Decision 375), so the key these boot with does nothing. jsdom has no CSS: the sheet's geometry is `npm run phone-check`'s, and these read
 * where the elements are, never computed visibility.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, D, lockedCharacter, openSheet, activeChar, castFixture, ENC_OFF } from "./smokekit.mjs";

const ENC_ON = { "shadows.feature.encounter": "on" };
const WIDE = 1300, NARROW = 900;
const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const last = app => { const a = activeChar(app).audit; return a[a.length - 1]; };
const focused = app => app.window.document.activeElement;
// A real browser focuses a pressed button; jsdom doesn't, so a press here focuses first.
const press = (app, sel) => { const b = app.$(sel); assert.ok(b, `no element for ${sel}`); b.focus(); app.click(sel); return b; };
const tick = () => new Promise(r => setTimeout(r, 30));
const esc = app => app.window.document.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
const DR = "#vdrawer";
const STRIP = "header.top [data-vstrip]";

const open = (ch, section = "main", width = WIDE, storage = ENC_ON) => openSheet(ch, section, { width, storage: { ...storage } });
const started = ch => { const was = JSON.parse(JSON.stringify(ch)); assert.equal(Engine.encounterStart(ch).ok, true); Engine.recordAction(ch, "encounter", "Started an encounter", was); return ch; };

/** A locked Heroic Upyr with Iron Hide (3 SFR a round) and Vitality Surge. */
function upyr({ run = false } = {}) {
  const ch = lockedCharacter();
  ch.identity.archetype = "vampire"; ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["upyr"];
  ch.archetypeChoices.basePowers = { "iron-hide": 3, "vitality-surge": 2 };
  if (run) for (const id of ["iron-hide", "preternatural-speed"]) assert.equal(Engine.startPower(ch, id).ok, true, id);
  return ch;
}
/** A locked Professional who runs chrome: a Class II NCI, a Reflex Booster to switch and a Laz Cannon to use. */
function chromed() {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional"; ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  assert.equal(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok, true);
  const b = Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 });
  ch.cyberware.find(r => r.rid === b.rid).integrating = 0;
  return ch;
}
const caster = (left = 3) => castFixture(["firebolt"], left);
const armed = () => { const ch = lockedCharacter(); assert.equal(Engine.addLoadout(ch, "weapons", "ap7-sentry").ok, true); return ch; };

const twin = ch => JSON.parse(JSON.stringify(ch));
// A character without what differs between two presses of the same thing: the file's own stamps.
const bare = ch => { const c = twin(ch); delete c.meta; for (const a of c.audit) { delete a.at; delete a.ts; delete a.time; delete a.date; } return c; };

test("EN2 3: switched off, no Start, no Round pill, and the popover's Turn Reset goes to Trackers", () => {
  for (const width of [WIDE, NARROW]) {
    const app = openSheet(upyr(), "main", { width, ...ENC_OFF });
    assert.equal(app.$("[data-encstart]"), null, `Start at ${width}`);
    assert.equal(app.$("[data-encround]"), null, `the Round pill at ${width}`);
    assert.equal(app.$("[data-encpanel]"), null, `a panel at ${width}`);
    app.click('#main [data-vpop="sfr"]');
    app.click('#vpop [data-trk="sfr|1"]');
    app.click("#vpop [data-popreset]");
    assert.ok(app.$('#topnav .tab.active[data-sec="trackers"]'), "not on Trackers");
    assert.ok(app.$('#main [data-actpanel="reset"]'), "no Reset panel on Trackers");
    assert.equal(app.$('#vdrawer [data-actpanel]'), null);
    assert.deepEqual(app.errors, []);
  }
  // A file that holds an open encounter shows none of it with the switch off.
  const app = openSheet(started(upyr()), "main", { width: WIDE, ...ENC_OFF });
  assert.equal(app.$("[data-encpanel]"), null);
  assert.equal(app.$("[data-encround]"), null);
});

test("EN2 4: Start sits where the vitals are", () => {
  const wide = open(lockedCharacter(), "main", WIDE);
  assert.ok(wide.$(`${DR} .dhead [data-encstart]`), "no Start in the column's head");
  assert.equal(wide.$("[data-vstrip] [data-encstart]"), null);
  for (const sec of ["main", "skills"]) {
    const app = open(lockedCharacter(), sec, NARROW);
    assert.ok(app.$(`${STRIP} [data-encstart]`), `no Start in the strip on ${sec}`);
    assert.equal(app.$(`${DR} [data-encstart]`), null, `a Start in the drawer on ${sec}`);
    assert.equal(app.$(`${STRIP} .vstrip-row [data-encstart]`), null, "Start is inside the sideways row");
  }
  const unlocked = lockedCharacter(); unlocked.creation.locked = false;
  const wiz = boot({ width: WIDE, storage: { "shadows.active.v1": { ch: unlocked, section: "main" }, ...ENC_ON } });
  assert.equal(wiz.$("[data-encstart]"), null, "a Start before the character is locked");
});

test("EN2 5: from 1280px the column is the panel", () => {
  const app = open(upyr(), "main", WIDE);
  press(app, `${DR} [data-encstart]`);
  assert.equal(last(app).label, "Started an encounter");
  assert.equal(flat(app.$(`${DR} [data-enchead]`)), "Round 1");
  assert.ok(app.$(`${DR} [data-actopen="reset"]`), "no Turn Reset");
  for (const k of ["hp", "pain", "san", "luck", "cred"]) assert.ok(app.$(`${DR} [data-vpop="${k}"]`), `no ${k} row`);
  assert.ok(app.$(`${DR} [data-actopen="encend"]`), "no End encounter");
  assert.match(flat(app.$(`${DR} [data-encinit]`)), /^Order of Engagement: Combat Sense 1d10 [+-] \d+$/);
  assert.equal(focused(app), app.$(`${DR} [data-enchead]`), "focus isn't on the panel's heading");
  assert.equal(app.$("[data-vstrip]"), null, "a strip beside the panel");
  assert.equal(app.$(`${DR} details[data-encstats]`).open, false, "Stats opens closed");
  assert.deepEqual(app.errors, []);
});

test("EN2 6: below 1280px Round n opens the panel as a bottom sheet", async () => {
  const app = open(upyr(), "main", NARROW);
  press(app, `${STRIP} [data-encstart]`);
  assert.ok(app.$(`${DR}.open.encounter`), "the sheet didn't open");
  assert.equal(focused(app), app.$(`${DR} [data-enchead]`), "focus isn't on the panel's heading");
  await tick();
  assert.equal(app.$("#announcer").textContent, "Encounter, Round 1");
  esc(app);
  assert.ok(!app.$(DR).classList.contains("open"), "Esc didn't close it");
  const pill = app.$(`${STRIP} [data-encround]`);
  assert.equal(flat(pill), "Round 1");
  assert.equal(pill.getAttribute("aria-label"), "Round 1, open the encounter");
  assert.equal(focused(app), pill, "focus isn't on Round 1");
  press(app, `${STRIP} [data-encround]`);
  assert.ok(app.$(`${DR}.open`));
  assert.equal(focused(app), app.$(`${DR} [data-enchead]`));
  // Close and the scrim do the same as Esc.
  app.click(`${DR} [data-vitals-close]`);
  assert.equal(focused(app), app.$(`${STRIP} [data-encround]`), "Close");
  press(app, `${STRIP} [data-encround]`);
  app.click("#vscrim");
  assert.equal(focused(app), app.$(`${STRIP} [data-encround]`), "the scrim");
  // A tab press closes it, and the pill reopens it.
  press(app, `${STRIP} [data-encround]`);
  app.click('[data-sec="skills"]');
  assert.ok(!app.$(DR).classList.contains("open"), "a tab press didn't close it");
  assert.ok(app.$(`${STRIP} [data-encround]`));
  assert.deepEqual(app.errors, []);
});

test("EN2 7: Turn Reset in the panel stays in the panel and is Trackers' writer", () => {
  const ch = started(upyr({ run: true }));
  ch.trackers.damage = 2;
  const app = open(twin(ch), "main", WIDE), other = open(twin(ch), "trackers", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  assert.ok(app.$(`${DR} [data-actpanel="reset"]`), "the Reset panel isn't in the panel");
  assert.equal(app.$('#main [data-actpanel="reset"]'), null);
  assert.ok(app.$('#topnav .tab.active[data-sec="main"]'), "the tab changed");
  assert.equal(focused(app), app.$(`${DR} [data-actpanel="reset"] h3`), "focus isn't on the Reset panel's heading");
  press(app, `${DR} [data-actapply]`);
  assert.equal(flat(app.$(`${DR} [data-enchead]`)), "Round 2");
  press(other, '#main [data-actopen="reset"]');
  assert.equal(other.$(`${DR} [data-actpanel="reset"]`), null, "Trackers' panel was drawn twice");
  press(other, "#main [data-actapply]");
  assert.equal(last(app).label, last(other).label);
  assert.deepEqual(bare(activeChar(app)), bare(activeChar(other)));
  assert.equal(focused(app), app.$(`${DR} [data-actopen="reset"]`), "focus isn't on the panel's Turn Reset");
  // Cancel goes back to the panel's Turn Reset.
  press(app, `${DR} [data-actopen="reset"]`);
  press(app, `${DR} [data-actcancel]`);
  assert.equal(app.$(`${DR} [data-actpanel]`), null);
  assert.equal(focused(app), app.$(`${DR} [data-actopen="reset"]`));
  assert.deepEqual(app.errors.concat(other.errors), []);
});

// Main's SFR and Chrome cards open the panel in an encounter (EN2 9), so no card opens these two popovers: the test opens them
// with the sheet's own opener. A player gets there by Undo: End, open the SFR popover, Undo the End (EN2 8b).
test("EN2 8: a popover's Turn Reset opens in the panel during an encounter", async () => {
  for (const width of [WIDE, NARROW]) {
    for (const [key, ch] of [["sfr", upyr()], ["chrome", chromed()]]) {
      if (key === "chrome") assert.equal(Engine.chromeSwitch(ch, ch.cyberware.find(r => r.name === "Reflex Booster").rid, true).ok, true);
      const app = open(started(ch), "main", width);
      app.window.eval(`openVitalPopover("${key}")`);
      if (key === "sfr") app.click('#vpop [data-trk="sfr|1"]');
      app.click("#vpop [data-popreset]");
      assert.ok(app.$(`${DR} [data-actpanel="reset"]`), `${key} at ${width}: no Reset panel in the panel`);
      assert.equal(app.$('#main [data-actpanel="reset"]'), null);
      assert.ok(app.$('#topnav .tab.active[data-sec="main"]'), `${key} at ${width}: the tab changed`);
      assert.equal(app.$(DR).classList.contains("open"), width === NARROW, `${key} at ${width}: the sheet`);
      assert.equal(focused(app), app.$(`${DR} [data-actpanel="reset"] h3`), `${key} at ${width}: focus`);
      press(app, `${DR} [data-actapply]`);
      assert.equal(activeChar(app).trackers.encounter.round, 2);
      await tick();
      assert.equal(app.$("#announcer").textContent, "Round 2");
      assert.deepEqual(app.errors, []);
    }
  }
});

test("EN2 8b: a popover left open while Undo brings the encounter back resets in the panel", () => {
  const app = open(started(upyr({ run: true })), "main", WIDE);
  press(app, `${DR} [data-actopen="encend"]`);
  press(app, `${DR} [data-actapply]`);
  press(app, '#main .cond[data-vpop="sfr"]');
  assert.equal(app.$("#vpop").hidden, false, "no encounter: the card opens its popover");
  app.click("[data-toastundo]");
  assert.ok(app.$(`${DR} [data-encpanel]`), "Undo didn't bring the encounter back");
  app.click("#vpop [data-popreset]");
  assert.ok(app.$(`${DR} [data-actpanel="reset"]`), "no Reset panel in the panel");
  assert.ok(app.$('#topnav .tab.active[data-sec="main"]'), "the tab changed");
  assert.deepEqual(app.errors, []);
});

test("EN2 9b: what opens the panel says so, and the drawer is named for what it holds", () => {
  const app = open(upyr(), "main", NARROW);
  assert.equal(app.$(DR).getAttribute("aria-label"), "Vitals");
  assert.equal(app.$('#main .cond[data-vpop="sfr"]').getAttribute("aria-haspopup"), "dialog", "no encounter: the card opens a popover");
  press(app, `${STRIP} [data-encstart]`);
  assert.equal(app.$(DR).getAttribute("aria-label"), "Encounter");
  for (const sel of ['#main .cond[data-vpop="sfr"]', `${STRIP} [data-vpop="sfr"]`]) {
    assert.equal(app.$(sel).hasAttribute("aria-haspopup"), false, `${sel} says it opens a dialog`);
    assert.equal(app.$(sel).hasAttribute("aria-expanded"), false, sel);
  }
  assert.equal(app.$(`${STRIP} [data-vpop="hp"]`).getAttribute("aria-haspopup"), "dialog", "HP keeps its popover");
});

test("EN2 9: Main's cards open the panel at their section", () => {
  const cases = [["caster", caster(), "tol", "magic"], ["SFR", upyr(), "sfr", "sfr"], ["chrome", chromed(), "chrome", "chrome"]];
  for (const [name, ch, key, sec] of cases) {
    const app = open(started(twin(ch)), "main", WIDE);
    press(app, `#main .cond[data-vpop="${key}"]`);
    assert.ok(app.$("#vpop") === null || app.$("#vpop").hidden, `${name}: a popover opened`);
    assert.equal(focused(app), app.$(`${DR} [data-encsec="${sec}"] h3`), `${name}: focus isn't on the section`);
    assert.deepEqual(app.errors, []);
  }
  for (const [name, ch, key, sec] of [["caster", caster(), "tol", "magic"], ["SFR", upyr(), "sfr", "sfr"], ["chrome", chromed(), "tol", "chrome"]]) {
    const app = open(started(twin(ch)), "main", NARROW);
    press(app, `${STRIP} [data-vpop="${key}"]`);
    assert.ok(app.$(`${DR}.open`), `${name}: the strip's pill didn't open the sheet`);
    assert.ok(app.$("#vpop") === null || app.$("#vpop").hidden, `${name}: a popover opened`);
    assert.equal(focused(app), app.$(`${DR} [data-encsec="${sec}"] h3`), `${name}: focus isn't on the section`);
  }
  // HP keeps its popover.
  const app = open(started(upyr()), "main", NARROW);
  press(app, `${STRIP} [data-vpop="hp"]`);
  assert.equal(app.$("#vpop").hidden, false);
});

test("EN2 10: the SFR section is every way to spend SFR", () => {
  const ch = upyr({ run: true });
  ch.archetypeChoices.basePowers["preternatural-speed"] = ch.archetypeChoices.basePowers["preternatural-speed"] || 1;
  ch.trackers.damage = 9;
  const app = open(started(ch), "main", WIDE);
  const sec = () => app.$(`${DR} [data-encsec="sfr"]`);
  assert.equal(flat(sec().querySelector("h3")), "SFR");
  assert.match(flat(sec()), /\d+ \/ \d+/);
  assert.ok(sec().querySelector('[data-trk="sfr|-1"]') && sec().querySelector('[data-trk="sfr|1"]'), "no −1/+1");
  assert.equal(sec().querySelectorAll('[data-runtoggle$="|stop"]').length, 2);
  assert.ok(sec().querySelector('[data-surgego="vitality-surge"]'), "no Surge row");
  press(app, `${DR} [data-runtoggle="iron-hide|stop"]`);
  assert.ok(sec().querySelector('[data-runtoggle="iron-hide|start"]'), "no Start for a stopped power");
  const before = activeChar(app);
  press(app, `${DR} [data-trk="sfr|1"]`);
  const after = activeChar(app);
  assert.equal(after.trackers.sfr.spent, before.trackers.sfr.spent + 1);
  assert.equal(after.trackers.sfr.turn, before.trackers.sfr.turn + 1);
  assert.match(flat(sec().querySelector("[data-sfrround]")), /this round/);
  assert.equal(focused(app), app.$(`${DR} [data-trk="sfr|1"]`), "focus left +1");
  assert.deepEqual(app.errors, []);
});

test("EN2 11: magic puts Cast first and says why it can't", () => {
  const app = open(started(caster()), "main", WIDE);
  const sec = () => app.$(`${DR} [data-encsec="magic"]`);
  const cast = () => sec().querySelector("[data-popcast]"), count = () => sec().querySelector("[data-toltrk-now]");
  assert.ok(cast() && count(), "no Cast or TOL count");
  assert.ok(cast().compareDocumentPosition(count()) & 4, "TOL comes before Cast");
  press(app, `${DR} [data-popcast]`);
  assert.ok(app.$("#modal [data-cast]"), "the cast panel didn't open");
  app.click("#modal [data-castcancel]");
  assert.equal(focused(app), cast(), "focus isn't on the panel's Cast");
  const tired = open(started(caster(0)), "main", WIDE);
  const t = tired.$(`${DR} [data-encsec="magic"]`);
  assert.equal(t.querySelector("[data-popcast]"), null);
  assert.ok(t.querySelector("[data-castwhy]"), "no reason");
  assert.ok(t.querySelector("[data-castwhy]").compareDocumentPosition(t.querySelector("[data-toltrk-now]")) & 4, "TOL comes before the reason");
  assert.deepEqual(app.errors.concat(tired.errors), []);
});

test("EN2 12: attacks fire from the panel through Main's writer", () => {
  const ch = started(armed());
  const app = open(twin(ch), "main", WIDE), other = open(twin(ch), "main", WIDE);
  const mode = app.$(`${DR} [data-fire^="0|"]`).dataset.fire;
  press(app, `${DR} [data-fire="${mode}"]`);
  press(other, `#main [data-fire="${mode}"]`);
  assert.equal(last(app).label, last(other).label);
  assert.equal(activeChar(app).weapons[0].rounds, activeChar(other).weapons[0].rounds);
  assert.ok(app.$(`${DR} [data-encsec="actions"]`).contains(focused(app)), "focus left the attacks");
  // Empty the magazine from the panel: Fire greys out and focus stays in the panel.
  for (let i = 0; i < 40; i++) { const b = app.$(`${DR} [data-fire="${mode}"]`); if (!b || b.disabled) break; b.focus(); b.click(); }
  assert.ok(app.$(`${DR} [data-encsec="actions"]`).contains(focused(app)), "focus was dropped on an empty magazine");
  assert.ok(app.$(`${DR} [data-reload="0"]`) && !app.$(`${DR} [data-reload="0"]`).disabled);
  // Take a hit comes back to the panel's button.
  press(app, `${DR} [data-hitopen]`);
  app.click("#modal [data-modalclose]");
  assert.equal(focused(app), app.$(`${DR} [data-hitopen]`), "Take a hit's focus");
  assert.deepEqual(app.errors.concat(other.errors), []);
});

test("EN2 13: End from the panel, and focus after", () => {
  const app = open(upyr({ run: true }), "main", WIDE);
  press(app, `${DR} [data-encstart]`);
  press(app, `${DR} [data-actopen="encend"]`);
  assert.equal(focused(app), app.$(`${DR} [data-actpanel="encend"] h3`), "focus isn't on End's heading");
  press(app, `${DR} [data-actcancel]`);
  assert.equal(focused(app), app.$(`${DR} [data-actopen="encend"]`), "Cancel's focus");
  press(app, `${DR} [data-actopen="encend"]`);
  press(app, `${DR} [data-actapply]`);
  assert.equal(app.$(`${DR} [data-encpanel]`), null, "still the panel");
  assert.ok(app.$(`${DR} [data-vitals-pin]`), "not the vitals panel");
  assert.equal(focused(app), app.$("#modal .modal-foot [data-modalclose]"), "the wrap-up's Close");   // EN5
  press(app, "#modal .modal-foot [data-modalclose]");
  assert.equal(focused(app), app.$(`${DR} [data-encstart]`), "Close's focus");
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.encounter.round, 1, "one Undo didn't restore the encounter");
  assert.ok(app.$(`${DR} [data-encpanel]`));
  // Turn Reset first opens Reset in the panel, and End's Apply below 1280px closes the sheet.
  const narrow = open(upyr(), "main", NARROW);
  press(narrow, `${STRIP} [data-encstart]`);
  press(narrow, `${DR} [data-trk="sfr|1"]`);
  press(narrow, `${DR} [data-actopen="encend"]`);
  press(narrow, `${DR} [data-encresetfirst]`);
  assert.equal(focused(narrow), narrow.$(`${DR} [data-actpanel="reset"] h3`));
  press(narrow, `${DR} [data-actcancel]`);
  press(narrow, `${DR} [data-actopen="encend"]`);
  press(narrow, `${DR} [data-actapply]`);
  assert.ok(!narrow.$(DR).classList.contains("open"), "the sheet stayed open");
  press(narrow, "#modal .modal-foot [data-modalclose]");
  assert.equal(focused(narrow), narrow.$(`${STRIP} [data-encstart]`));
  assert.deepEqual(app.errors.concat(narrow.errors), []);
});

test("EN2 14: Help's column and the panel take turns", () => {
  const app = open(started(upyr()), "main", WIDE);
  press(app, "[data-shelp]");
  assert.ok(app.$(DR).hasAttribute("inert"), "the drawer isn't inert under Help");
  assert.ok(app.$(`${STRIP} [data-encround]`), "no Round pill while Help is a column");
  press(app, `${STRIP} [data-encround]`);
  assert.ok(!app.$("#app").classList.contains("help-pinned"), "Help didn't close");
  assert.ok(!app.$(DR).hasAttribute("inert"));
  assert.equal(focused(app), app.$(`${DR} [data-enchead]`), "focus isn't on the panel");
  assert.equal(app.$("[data-vstrip]"), null);
  assert.deepEqual(app.errors, []);
});

test("EN2 16: Unpin in an encounter leaves focus on the Round pill", () => {
  const app = open(started(upyr()), "main", WIDE);
  press(app, `${DR} [data-vitals-pin]`);
  assert.equal(focused(app), app.$(`${STRIP} [data-encround]`), "focus was dropped with the column");
  assert.deepEqual(app.errors, []);
});

test("EN2 17: asking for the form that's open keeps what's in it", () => {
  const app = open(started(upyr({ run: true })), "main", WIDE);
  press(app, `${DR} [data-actopen="reset"]`);
  const stop = () => app.$(`${DR} [data-actpanel="reset"] input[data-act="stop:iron-hide"]`);
  stop().click();
  const ticked = stop().checked;
  press(app, `${DR} [data-actopen="reset"]`);
  assert.equal(stop().checked, ticked, "the tick was wiped");
  assert.equal(focused(app), app.$(`${DR} [data-actpanel="reset"] h3`));
  // Another kind still replaces it.
  press(app, `${DR} [data-actopen="encend"]`);
  assert.equal(app.$(`${DR} [data-actpanel="reset"]`), null);
  assert.ok(app.$(`${DR} [data-actpanel="encend"]`));
  assert.deepEqual(app.errors, []);
});

test("EN2 18: Order of Engagement's line is the whole check, as the Skills table writes it", () => {
  for (const vigilant of [true, false]) {
    const ch = upyr();
    ch.skills["combat-sense"] = { rank: 3, ipe: 0 };
    if (vigilant) ch.advantages.push({ id: "hyper-vigilance", rank: 1 });
    const table = openSheet(twin(ch), "skills").$('#main [data-skillname="combat-sense"]').closest("tr").querySelector('[data-k="Check"]').textContent;
    assert.equal(table.endsWith("+ 1d4"), vigilant, table);
    const app = open(started(ch), "main", WIDE);
    assert.equal(flat(app.$(`${DR} [data-encinit]`)), `Order of Engagement: Combat Sense ${table}`);
  }
});

test("EN2 19: Undo over the bottom sheet leaves focus on the sheet, not the page behind it", () => {
  for (const width of [NARROW, WIDE]) {
    const app = open(upyr(), "main", width);
    press(app, "[data-encstart]");
    press(app, `${DR} [data-trk="sfr|1"]`);
    press(app, "[data-toastundo]");
    assert.equal(focused(app), width === NARROW ? app.$(`${DR} [data-enchead]`) : app.$("#main h1"), `at ${width}`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN2 15: a control in the panel returns focus in the panel", () => {
  const inPanel = app => app.$(DR).contains(focused(app));
  const chrome = open(started(chromed()), "main", WIDE);
  press(chrome, `${DR} [data-chromesw$="|on"]`);
  assert.ok(inPanel(chrome), "a chrome Switch dropped focus");
  assert.match(focused(chrome).dataset.chromesw || "", /\|off$/);
  press(chrome, `${DR} [data-sysfailopen]`);
  assert.equal(focused(chrome), chrome.$(`${DR} [data-actpanel="sysfail"] h3`), "System Failure's heading");
  assert.ok(chrome.$('#topnav .tab.active[data-sec="main"]'), "the tab changed");
  press(chrome, `${DR} [data-actcancel]`);
  assert.ok(inPanel(chrome), "System Failure's Cancel dropped focus");
  press(chrome, `${DR} [data-tolgain]`);
  assert.ok(inPanel(chrome), "Gain Exhaustion dropped focus");

  const ch = upyr({ run: true }); Engine.addCondition(ch, { id: "bleeding" });
  const app = open(started(ch), "main", WIDE);
  press(app, `${DR} [data-condrm="0"]`);
  assert.ok(inPanel(app), "a Condition's Clear dropped focus");
  press(app, `${DR} [data-runtoggle="iron-hide|stop"]`);
  assert.ok(inPanel(app), "Stop dropped focus");
  assert.equal(focused(app), app.$(`${DR} [data-runtoggle="iron-hide|start"]`));
  press(app, `${DR} [data-vpop="condadd"]`);
  press(app, `#vpop [data-condquick="bleeding"]`);
  assert.ok(inPanel(app), "adding a Condition dropped focus");
  assert.deepEqual(app.errors.concat(chrome.errors), []);
});

// ── EN6 (Decision 382): the panel, in reach ──────────────────────────
// Where the elements are: the head (which doesn't scroll), the bar (pinned to the foot) and the body between. Whether they're on
// screen is phone-check's.
const BAR = `${DR} .encp-bar`;
const HEAD = `${DR} .dhead`;
const FOLD = `${DR} [data-encnci]`;
const summary = app => app.$(`${FOLD} > summary`);
const secs = app => app.$$(`${DR} [data-encsec]`).map(s => s.dataset.encsec);
const before = (app, a, b) => !!(app.$(a).compareDocumentPosition(app.$(b)) & app.window.Node.DOCUMENT_POSITION_FOLLOWING);
const modalEsc = app => app.$("#modal").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

/** chromed() plus a part that is used rather than switched. */
function chromedUse() {
  const ch = chromed();
  const b = Engine.installCyberware(ch, { category: "implant", name: "Zapper", location: "torso", energy: 2, draws: "use" });
  assert.equal(b.ok, true, b.why);
  ch.cyberware.find(r => r.rid === b.rid).integrating = 0;
  return ch;
}
/** Chrome and SFR at once: supernaturals take no chrome, so a Custom character with a player-set pool. */
function wired() {
  const ch = chromed();
  ch.identity.archetype = "custom";
  ch.archetypeChoices.writeIn = Object.assign({}, ch.archetypeChoices.writeIn, { name: "Wired Seer", mechanics: ["sfr"] });
  ch.trackers.panel.sfr = { max: 9 };
  return ch;
}
const ridOf = (ch, name) => ch.cyberware.find(r => r.name === name).rid;

test("EN6 1: Round, End, Turn Reset and Take a hit sit in the parts that don't scroll", () => {
  for (const width of [WIDE, NARROW]) {
    const app = open(started(chromed()), "main", width);
    assert.ok(app.$(`${HEAD} [data-enchead]`), "no Round in the head");
    assert.ok(app.$(`${HEAD} [data-actopen="encend"]`), "End isn't in the head");
    assert.ok(app.$(`${BAR} [data-actopen="reset"]`), "Turn Reset isn't in the bar");
    assert.ok(app.$(`${BAR} [data-hitopen]`), "Take a hit isn't in the bar");
    for (const sel of ["[data-hitopen]", '[data-actopen="reset"]', '[data-actopen="encend"]'])
      assert.equal(app.$$(`${DR} ${sel}`).length, 1, `not exactly one ${sel}`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN6 2: attacks come before resources, and Conditions after", () => {
  for (const [who, ch, order] of [
    ["chrome", chromed(), ["actions", "defense", "chrome", "conditions"]],
    ["chrome and SFR", wired(), ["actions", "defense", "sfr", "chrome", "conditions"]],
    ["a caster", caster(), ["actions", "defense", "magic", "conditions"]],
  ]) {
    const app = open(started(ch), "main", WIDE);
    assert.deepEqual(secs(app).filter(s => s !== "uses"), order, who);
    assert.ok(before(app, `${DR} [data-vpop="hp"]`, `${DR} [data-encsec="actions"]`), `${who}: the vitals come first`);
    assert.ok(before(app, `${DR} [data-encsec="conditions"]`, `${DR} [data-encstats]`), `${who}: Stats last`);
    assert.deepEqual(app.errors, []);
  }
  // Chrome's own order: the parts, what's counting, TOL, the fold.
  const ch = chromed();
  ch.trackers.timers.push({ effect: "nanomed-kit", rounds: 3, of: 3, every: 1 });
  const app = open(started(ch), "main", WIDE);
  const chrome = `${DR} [data-encsec="chrome"]`;
  assert.ok(before(app, `${chrome} [data-popchrome]`, `${chrome} [data-toltrk-now]`), "TOL after the parts");
  assert.ok(before(app, `${chrome} [data-toltrk-now]`, `${chrome} [data-encnci]`), "the fold after TOL");
});

test("EN6 3: only a due Turn Reset is highlighted in the bar", () => {
  const app = open(started(chromed()), "main", WIDE);
  const reset = () => app.$(`${BAR} [data-actopen="reset"]`);
  const hit = () => app.$(`${BAR} [data-hitopen]`);
  const lit = b => b.classList.contains("primary");
  assert.equal(lit(reset()), false, "due before anything is logged");
  assert.equal(lit(hit()), false, "Take a hit is highlighted");
  press(app, `${DR} [data-chromesw$="|on"]`);
  assert.equal(lit(reset()), true, "not due with a part switched on");
  assert.equal(lit(hit()), false, "Take a hit is highlighted");
  press(app, `${BAR} [data-actopen="reset"]`);
  press(app, `${DR} [data-actapply]`);
  assert.equal(lit(reset()), false, "still due after the Reset");
  assert.deepEqual(app.errors, []);
});

test("EN6 4: a running part is marked, in the panel and in the popover", () => {
  const ch = started(chromedUse());
  const booster = ridOf(ch, "Reflex Booster"), zapper = ridOf(ch, "Zapper");
  for (const root of [DR, "#vpop"]) {
    const app = open(twin(ch), "main", WIDE);
    if (root === "#vpop") app.window.eval('openVitalPopover("chrome")');
    const row = rid => app.$(`${root} [data-chromepart="${rid}"]`);
    const marked = rid => row(rid).classList.contains("on");
    assert.equal(marked(booster), false, `${root}: an idle part is marked`);
    press(app, `${root} [data-chromesw="${booster}|on"]`);
    assert.equal(marked(booster), true, `${root}: a running part isn't marked`);
    press(app, `${root} [data-chromeuse="${zapper}"]`);
    assert.equal(marked(zapper), false, `${root}: a used part is marked`);
    press(app, `${root} [data-chromesw="${booster}|off"]`);
    assert.equal(marked(booster), false, `${root}: switched off, still marked`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN6 5: the fold opens when it's needed, and only the player closes it", () => {
  const app = open(started(chromed()), "main", WIDE);
  const isOpen = () => app.$(FOLD).open;
  assert.equal(isOpen(), false, "open at full EMS");
  assert.match(flat(summary(app)), /^Pulses and hacks · EMS (\d+) \/ \1$/);
  press(app, `${FOLD} > summary`);
  assert.equal(isOpen(), true, "the player couldn't open it");
  press(app, `${FOLD} [data-empulse]`);
  assert.equal(isOpen(), true, "closed after a pulse");
  press(app, `${FOLD} [data-emsplus]`);
  assert.equal(isOpen(), true, "EMS +1 back to full closed it");
  press(app, `${FOLD} > summary`);
  assert.equal(isOpen(), false, "a press didn't close it");
  press(app, `${DR} [data-chromesw$="|on"]`);
  assert.equal(isOpen(), false, "a redraw opened it again");
  // The next pulse, from the popover (the panel's own button is inside the closed fold), opens it.
  app.window.eval('openVitalPopover("chrome")');
  app.click("#vpop [data-empulse]");
  assert.equal(isOpen(), true, "the next pulse didn't open it");
  // Closed by the player while it's still needed, a redraw leaves it closed.
  press(app, `${FOLD} > summary`);
  press(app, `${DR} [data-chromesw$="|off"]`);
  assert.equal(isOpen(), false, "a redraw while needed opened it again");
  assert.deepEqual(app.errors, []);

  // Needed at the first draw: open.
  const hurt = started(chromed());
  assert.equal(Engine.emPulse(hurt).ok, true);
  assert.equal(open(hurt, "main", WIDE).$(FOLD).open, true, "closed though EMS is down at the first draw");
  // A System Failure counting keeps it open too.
  const counting = started(chromed());
  counting.trackers.timers.push({ effect: "nanomed-kit", rounds: 3, of: 3, every: 1 });
  assert.ok(Engine.chromeRun(counting).timers.length === 0, "a heal isn't a System Failure");
  assert.equal(open(counting, "main", WIDE).$(FOLD).open, false, "another timer opened it");
});

test("EN6 6: focus comes back to the bar and the head", () => {
  for (const width of [WIDE, NARROW]) {
    const app = open(started(chromedUse()), "main", width);
    if (width === NARROW) press(app, `${STRIP} [data-encround]`);
    const bar = sel => app.$(`${BAR} ${sel}`);
    const head = () => app.$(`${HEAD} [data-actopen="encend"]`);
    const form = kind => app.$(`${DR} [data-actpanel="${kind}"] h3`);
    const why = s => `at ${width}: ${s}`;

    press(app, `${BAR} [data-actopen="reset"]`);
    assert.equal(focused(app), form("reset"), why("Turn Reset opens its form"));
    press(app, `${DR} [data-actcancel]`);
    assert.equal(focused(app), bar('[data-actopen="reset"]'), why("Cancel on Turn Reset"));
    press(app, `${BAR} [data-actopen="reset"]`);
    press(app, `${DR} [data-actapply]`);
    assert.equal(focused(app), bar('[data-actopen="reset"]'), why("Apply on Turn Reset"));

    press(app, `${HEAD} [data-actopen="encend"]`);
    assert.equal(focused(app), form("encend"), why("End opens its form"));
    press(app, `${DR} [data-actcancel]`);
    assert.equal(focused(app), head(), why("Cancel on End"));

    press(app, `${BAR} [data-hitopen]`);
    assert.ok(app.$("#modal").open, why("no dialog"));
    modalEsc(app);
    assert.equal(focused(app), bar("[data-hitopen]"), why("closing Take a hit"));
    press(app, `${BAR} [data-hitopen]`);
    const dmg = app.$('#modal [data-hit="damage"]');
    dmg.value = "3";
    dmg.dispatchEvent(new app.window.Event("input", { bubbles: true }));
    app.click("#modal [data-hitapply]");
    assert.equal(focused(app), bar("[data-hitopen]"), why("applying a hit"));

    const rid = ridOf(activeChar(app), "Reflex Booster");
    press(app, `${DR} [data-chromesw="${rid}|on"]`);
    assert.equal(focused(app), app.$(`${DR} [data-chromesw="${rid}|off"]`), why("a part's switch"));

    press(app, `${FOLD} > summary`);
    press(app, `${FOLD} [data-empulse]`);
    assert.ok(app.$(FOLD).open, why("a pulse"));
    press(app, `${FOLD} [data-emsplus]`);
    assert.ok(app.$(FOLD).open, why("EMS +1"));

    press(app, `${FOLD} [data-sysfailopen]`);
    assert.equal(focused(app), form("sysfail"), why("System Failure opens its form"));
    press(app, `${DR} [data-actcancel]`);
    assert.equal(focused(app), app.$(`${FOLD} [data-sysfailopen]`), why("Cancel on System Failure"));
    assert.deepEqual(app.errors, []);
  }
});

test("EN6 7: System Failure opened from the popover, then cancelled, with the fold closed", () => {
  for (const width of [WIDE, NARROW]) {
    const app = open(started(chromed()), "main", width);
    app.window.eval('openVitalPopover("chrome")');
    app.click("#vpop [data-sysfailopen]");
    assert.ok(app.$(`${DR} [data-actpanel="sysfail"]`), "no System Failure form in the panel");
    assert.equal(app.$(FOLD).open, false, "the fold is open");
    press(app, `${DR} [data-actcancel]`);
    assert.equal(focused(app), app.$(`${DR} [data-encsec="chrome"] h3`), `at ${width}: focus isn't on Chrome's heading`);
    assert.deepEqual(app.errors, []);
  }
});

test("EN6 8: the Undo message is lifted over the bar as the sheet opens, and only over a bottom sheet", () => {
  // jsdom has no layout: the bar is given a height. Read straight after the press, before the frame that re-places the toast on any click.
  const tall = app => Object.defineProperty(app.window.HTMLElement.prototype, "offsetHeight", { configurable: true, get() { return this.classList.contains("encp-bar") ? 61 : 0; } });
  const lift = app => app.$("#undotoast").style.bottom;
  const app = open(upyr(), "main", NARROW);
  tall(app);
  press(app, `${STRIP} [data-encstart]`);
  assert.equal(lift(app), "69px", "on the bar straight after Start");
  app.click(`${DR} [data-vitals-close]`);
  assert.equal(lift(app), "", "still lifted with the sheet closed");
  press(app, `${STRIP} [data-encround]`);
  assert.equal(lift(app), "69px", "not lifted when the sheet reopens");
  // Unpinned at a wide window it's a bottom sheet too; pinned, the column never sits under the message.
  const unpinned = open(upyr(), "main", WIDE, { ...ENC_ON, "shadows.ui.vitalsPinned": "unpinned" });
  tall(unpinned);
  press(unpinned, `${STRIP} [data-encstart]`);
  assert.equal(lift(unpinned), "69px", "unpinned at a wide window");
  const column = open(upyr(), "main", WIDE);
  tall(column);
  press(column, `${DR} [data-encstart]`);
  assert.equal(lift(column), "", "lifted beside the column");
});

test("EN6 9: a System Failure counting opens the fold, and another character starts fresh", () => {
  const counting = started(chromed());
  assert.equal(Engine.systemFailure(counting, { row: "limb-desync", location: "arm", side: "left" }).ok, true);
  const run = Engine.chromeRun(counting);
  assert.ok(run.timers.length > 0 && run.nci.emsLeft === run.nci.ems, "not a System Failure at full EMS");
  const app = open(counting, "main", WIDE);
  assert.equal(app.$(FOLD).open, true, "closed while a System Failure counts");
  press(app, `${FOLD} > summary`);
  assert.equal(app.$(FOLD).open, false, "a press didn't close it");
  // The same state on another character: its own first draw, not this one's press.
  app.window.eval("S.ch = JSON.parse(JSON.stringify(S.ch)); renderMain();");
  assert.equal(app.$(FOLD).open, true, "the last character's press closed it");
  assert.deepEqual(app.errors, []);
});

// ── SM5: "When you're attacked", one test for each row of the order's §8.1 table ──
const DEF = `${DR} [data-encsec="defense"]`;
const defender = (mutate = () => {}) => { const ch = lockedCharacter(); ch.skills.dodge = { rank: 3, ipe: 0 }; ch.skills.melee = { rank: 4, ipe: 0 }; mutate(ch); return ch; };
const cond = id => ch => { assert.equal(Engine.addCondition(ch, { id }).ok, true, id); };
const defOpen = mutate => open(started(defender(mutate)), "main", WIDE);
const defLines = (app, id) => app.$$(`${DEF} [data-encdef="${id}"]`).map(flat);

test("SM5 9: the heading is When you're attacked, under Actions, and nothing in it is a control", () => {
  const app = defOpen();
  assert.equal(flat(app.$(`${DEF} h3`)), "When you're attacked");
  assert.ok(before(app, `${DR} [data-encsec="actions"]`, DEF), "not under Actions");
  assert.equal(app.$$(`${DEF} button, ${DEF} input, ${DEF} select`).length, 0);
  assert.deepEqual(app.errors, []);
});

test("SM5 9: Dodge, trained or not", () => {
  const ch = defender();
  const total = Engine.skillLine(ch, "dodge").checkBonus;
  assert.deepEqual(defLines(open(started(ch), "main", WIDE), "dodge"), [`Dodge 1d10 + ${total}`]);
  const untrained = defender(c => { delete c.skills.dodge; });
  assert.deepEqual(defLines(open(started(untrained), "main", WIDE), "dodge"), [`Dodge 1d10 + ${Engine.skillLine(untrained, "dodge").checkBonus} untrained`]);
});

test("SM5 9: Restrained rules out Dodge; Parry and Scramble stay", () => {
  const app = defOpen(ch => { cond("restrained")(ch); Engine.addLoadout(ch, "weapons", "autobaton"); });
  assert.deepEqual(defLines(app, "dodge"), ["Dodge not while Restrained"]);
  assert.equal(defLines(app, "parry").length, 1);
  assert.match(defLines(app, "parry")[0], /^Parry Autobaton 1d10 \+ \d+$/);
  assert.match(defLines(app, "scramble")[0], /^Scramble Roll \d+d10 of MOB Essence\./);
});

test("SM5 9: a Parry for each weapon that can, or none", () => {
  const two = defender(ch => { Engine.addLoadout(ch, "weapons", "autobaton"); Engine.addLoadout(ch, "weapons", "combat-knife"); });
  const melee = Engine.skillLine(two, "melee").checkBonus;
  assert.deepEqual(defLines(open(started(two), "main", WIDE), "parry"), [`Parry Autobaton 1d10 + ${melee + 1}`, `Parry Combat Knife 1d10 + ${melee}`]);
  assert.deepEqual(defLines(defOpen(ch => Engine.addLoadout(ch, "weapons", "ap7-sentry")), "parry"), ["Parry no weapon to Parry with"]);
});

test("SM5 9: Scramble, unless Helpless, says its dice, or that none are left, or nothing", () => {
  const ch = defender(c => { c.stats.MOB.base = 4; });
  assert.deepEqual(defLines(open(started(ch), "main", WIDE), "scramble"), ["Scramble Roll 4d10 of MOB Essence. TN 8, TH 2, unless the attack says otherwise"]);
  const spent = defender(c => {
    c.stats.MOB.base = 1; c.archetypeChoices.disciplines = { evocation: 2 };
    c.panelData.grimoire = [{ spellId: "fog-shroud", stage: "known", notes: "" }]; c.trackers.heldSpells = ["fog-shroud"];
  });
  assert.equal(Engine.essenceRoll(spent, D.defenseRules.actions.find(a => a.roll).roll).dice, 0, "the fixture leaves dice");
  assert.deepEqual(defLines(open(started(spent), "main", WIDE), "scramble"), ["Scramble no dice left. Let go of a spell, or ask your GM"]);
  const none = defender(c => { c.stats.MOB.base = 0; });
  assert.deepEqual(defLines(open(started(none), "main", WIDE), "scramble"), []);
});

test("SM5 9: a power that helps you Dodge says so as it does on the Skills tab", () => {
  const ch = defender(c => {
    c.identity.archetype = "vampire"; c.creation.powerLevel = "heroic"; c.archetypeChoices.specialization = ["upyr"];
    c.archetypeChoices.basePowers = { "preternatural-speed": 2 };
    assert.equal(Engine.startPower(c, "preternatural-speed").ok, true);
  });
  const fx = Engine.skillLine(ch, "dodge");
  assert.ok(fx.marks.length + fx.takeX.length, "the fixture has no Dodge mark");
  const app = open(started(ch), "main", WIDE);
  const skills = open(ch, "skills", WIDE);
  const row = skills.$('#main [data-skillname="dodge"]');
  assert.equal(flat(app.$(`${DEF} [data-encdef="dodge"] .skill-fx`)), flat(row.querySelector(".skill-fx")));
});

test("SM5 9: a Helpless Condition names itself in place of every roll, and the armor stays", () => {
  for (const c of D.conditions.filter(x => x.helpless)) {
    const app = defOpen(ch => { cond(c.id)(ch); cond("prone")(ch); cond("burning")(ch); Engine.addLoadout(ch, "armor", "kevlar-vest"); });
    assert.deepEqual(defLines(app, "helpless"), [`You can't defend while you're ${c.name}.`], c.id);
    assert.equal(app.$(`${DEF} .cond-note-line`), null, `${c.id}: a totals line with no totals`);
    assert.equal(app.$$(`${DEF} [data-encdef]`).length, 1, `${c.id}: a roll stayed`);
    assert.ok(app.$(`${DEF} [data-encarmor]`), `${c.id}: the armor went`);
  }
});

test("SM5 9: Blinded, Prone and Restrained say Main's own line, and no penalty is added in", () => {
  for (const id of ["blinded", "prone", "restrained"]) {
    const ch = defender(cond(id));
    const app = open(started(ch), "main", WIDE);
    const main = [...app.$$("#main .main-combat .cond-note-line")].map(flat);
    assert.equal(main.length, 1, id);
    assert.deepEqual(app.$$(`${DEF} .cond-note-line`).map(flat), main, id);
    assert.match(main[0], /Attack\/Defense: \w+ −\d — not in the totals\./);
  }
});

test("SM5 9: worn armor, with PROT, RES and Durability; damaged armor adds Main's note", () => {
  const ch = defender(c => { assert.equal(Engine.addLoadout(c, "armor", "kevlar-vest").ok, true); });
  const p = Engine.armorState(ch).worn;
  const app = open(started(ch), "main", WIDE);
  const text = flat(app.$(`${DEF} [data-encarmor]`));
  assert.ok(text.startsWith(`${p.name} PROT ${p.prot}`), text);
  assert.ok(text.includes(`RES +${p.res} (`) && text.includes(`Durability ${p.integrity} / ${p.integrityMax}`), text);
  assert.equal(app.$(`${DEF} [data-armordown]`), null);
  ch.armor[0].integrityLoss = 999;
  const down = open(ch, "main", WIDE);   // the encounter is already open on it
  assert.equal(flat(down.$(`${DEF} [data-armordown]`)), flat(down.$("#main .main-combat [data-armordown]")));
  assert.ok(down.$(`${DEF} [data-encarmor] .res-off`), "RES isn't struck");
});

test("SM5 9: no armor says none worn; natural armor is Main's own line", () => {
  assert.equal(flat(defOpen().$(`${DEF} [data-encarmor]`)), "Armor none worn");
  const ch = defender(c => { c.identity.archetype = "werewolf"; c.archetypeChoices.specialization = ["trueborn"]; });
  const natural = D.advantages.find(a => (a.grants || []).some(g => g.type === "naturalArmor"));
  ch.advantages = [{ id: natural.id, rank: 1 }];
  assert.ok(Engine.naturalArmor(ch).base > 0, "the fixture has no natural armor");
  const app = open(started(ch), "main", WIDE);
  assert.equal(flat(app.$(`${DEF} [data-encarmor="natural"]`)), flat(app.$("#main .main-combat p.hitarmor")));
});
