/**
 * W211: every field that saves as it's left keeps the press that left it, in jsdom against the built single-file artifact.
 * The save redraws the page, and a redraw between a press and its click replaces the button, so it waits (afterPress).
 * jsdom has no real pointer: a press here is pointerdown, then the field's change, then pointerup and the click, a browser's order.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, lockedCharacter, openSheet, activeChar, focused } from "./smokekit.mjs";

const fire = (app, el, type) => el.dispatchEvent(new app.window.Event(type, { bubbles: true }));
const settle = app => new Promise(r => app.window.setTimeout(r, 5));
const typeIn = (app, el, value) => { el.focus(); el.value = value; fire(app, el, "input"); };
/** Leave a typed field by pressing `button`: true when the button pressed is still on the page for its click. */
const leaveBy = (app, el, button) => {
  fire(app, button, "pointerdown"); el.blur(); fire(app, el, "change");
  const kept = button.isConnected;
  fire(app, button, "pointerup");
  if (kept && !button.disabled) button.click();
  return kept;
};

/** A Custom character with a power, a pool, a trait, and one of each thing written in. */
function writtenIn() {
  const ch = lockedCharacter();
  ch.identity.archetype = "custom";
  ch.archetypeChoices.writeIn = { name: "Changeling", description: "Stolen.", classification: "other", classificationText: "Fae", mechanics: ["sfr", "pools"],
    pools: [{ id: "pool-aaaaaaaa", name: "Chi" }], traits: [{ name: "Glamour", description: "Looks like you." }], vulnerabilities: [] };
  const power = Engine.addPower(ch, { name: "Glow", effect: "Shines", uses: "SFR" }, { free: true });
  assert.equal(power.ok, true, power.why);
  Engine.addCustomLoadout(ch, "armor"); Engine.addCustomLoadout(ch, "weapons");
  ch.gear = [{ custom: true, name: "Wand", qty: 1 }];
  const mod = Engine.setGearSpellMod(ch, 0, { to: "tn", amount: 1, on: "" });
  assert.equal(mod.ok, true, mod.why);
  return ch;
}
const admin = (app, sec) => app.window.eval(`S.admin = true; S.section = ${JSON.stringify(sec)}; update();`);
const openRows = app => { for (let b; (b = app.$("#main [data-loedit]"));) b.click(); };

for (const [what, sec, setup, sel, value, read] of [
  ["a tracker's max", "trackers", null, '[data-trkmax="pool-aaaaaaaa"]', "9", ch => ch.trackers.panel["pool-aaaaaaaa"].max],
  ["custom armor's name", "loadout", openRows, '[data-armorfield="0|name"]', "Coat", ch => ch.armor[0].name],
  ["custom armor's PROT", "loadout", openRows, '[data-armorfield="0|prot"]', "7", ch => ch.armor[0].prot],
  ["a custom weapon's ACC", "loadout", openRows, '[data-weaponpick="0|acc"]', "2", ch => ch.weapons[0].acc],
  ["gear's Spellcasting amount", "loadout", openRows, '[data-gearspell="0|amount"]', "2", ch => Math.abs(Engine.gearLine(ch, 0).spellMod.amount)],
  ["a power's note", "character", null, '[data-pwedit$="|notes"]', "bright", ch => ch.powers[0].notes],
  ["a power's name, in Admin", "character", app => admin(app, "character"), '[data-pwedit$="|name"]', "Gleam", ch => ch.powers[0].name],
  ["an identity field, in Admin", "main", app => admin(app, "admin"), '[data-admin-id="eyes"]', "grey", ch => ch.identity.eyes],
  ["the archetype's name, in Admin", "main", app => admin(app, "admin"), '[data-admin-wi="name"]', "Fetch", ch => ch.archetypeChoices.writeIn.name],
  ["a trait's words, in Admin", "main", app => admin(app, "admin"), '[data-admin-wirow="traits|0|description"]', "Shifts.", ch => ch.archetypeChoices.writeIn.traits[0].description],
  ["a pool's name, in Admin", "main", app => admin(app, "admin"), '[data-admin-pool="pool-aaaaaaaa"]', "Mana", ch => ch.archetypeChoices.writeIn.pools[0].name],
]) test(`W211: ${what} keeps the next click, and focus after a Tab`, async () => {
  const app = openSheet(writtenIn(), sec);
  if (setup) setup(app);
  const field = () => { const el = app.$(`#main ${sel}`); assert.ok(el, `no ${sel}`); return el; };
  // A button with a data- key of its own, so its twin after the redraw can be told.
  const other = () => app.$$("#main button:not([disabled])").find(b => b.dataset.lodone === undefined && Object.keys(b.dataset).length);

  const one = field();
  typeIn(app, one, value); one.blur(); fire(app, one, "change"); other().focus();
  assert.equal(String(read(activeChar(app))), value, "saved on leaving");
  await settle(app);
  assert.equal(one.isConnected, false, "the page never redrew");
  assert.equal(focused(app), other(), "focus was dropped");

  let clicked = 0;
  const two = field(), button = other(), again = two.type === "number" ? "3" : value + " again";
  button.onclick = () => { clicked++; };
  typeIn(app, two, again);
  assert.equal(leaveBy(app, two, button), true, "the pressed button was replaced before its click");
  assert.equal(clicked, 1);
  await settle(app);
  assert.equal(field().value, again, "the redraw shows what was typed");
  assert.deepEqual(app.errors, []);
});

const hurt = () => { const ch = lockedCharacter(); ch.trackers.damage = 12; Engine.setSanLost(ch, 20); return ch; };
const form = kind => { const app = openSheet(hurt(), "trackers"); app.click(`#main [data-actopen="${kind}"]`); return app; };

test("W211: a form's typed number lights Apply, and one press applies it", async () => {
  const app = form("focused"), hp = app.$('#main [data-act="hp"]');
  assert.equal(app.$("#main [data-actapply]").disabled, true, "Apply waits for a number");
  typeIn(app, hp, "5");
  assert.equal(app.$('#main [data-act="hp"]'), hp, "typing redrew the field");
  const go = app.$("#main [data-actapply]");
  assert.equal(go.disabled, false, "Apply stayed greyed while the number was typed");
  assert.equal(leaveBy(app, hp, go), true);
  assert.equal(activeChar(app).trackers.damage, 7);
  await settle(app);
  assert.equal(app.$("#main [data-actpanel]"), null, "the form came back");
  // Cleared again, it greys again.
  const back = form("focused"), box = back.$('#main [data-act="hp"]');
  typeIn(back, box, "5"); typeIn(back, box, "");
  assert.equal(back.$("#main [data-actapply]").disabled, true);
  assert.deepEqual(app.errors.concat(back.errors), []);
});

test("W211: Days moves the number Rest and Recover propose as it's typed, and Apply does what's shown", async () => {
  const rest = form("rest"), days = rest.$('#main [data-act="days"]'), hp = rest.$('#main [data-act="hp"]'), aDay = Number(hp.value);
  assert.ok(aDay > 0 && aDay * 2 <= 12, "the subject heals under what it lost");
  typeIn(rest, days, "2");
  assert.equal(Number(hp.value), aDay * 2, "HP recovered didn't follow Days");
  assert.equal(leaveBy(rest, days, rest.$("#main [data-actapply]")), true);
  assert.equal(activeChar(rest).trackers.damage, 12 - aDay * 2);

  const rec = form("sanrest"), nights = rec.$('#main [data-act="days"]'), san = rec.$('#main [data-act="san"]');
  typeIn(rec, nights, "2");
  assert.equal(san.value, "10", "SAN recovered didn't follow Days");
  assert.equal(leaveBy(rec, nights, rec.$("#main [data-actapply]")), true);
  assert.equal(Engine.sanState(activeChar(rec)).lost, 10);
  await settle(rest); await settle(rec);
  assert.deepEqual(rest.errors.concat(rec.errors), []);
});

test("W211: the waiting redraw doesn't wipe the press's own flash", async () => {
  const app = openSheet(lockedCharacter(), "trackers"), per = Engine.health(lockedCharacter()).hpPer;
  const box = app.$("#main [data-dmgset]");
  typeIn(app, box, String(per - 1));
  assert.equal(leaveBy(app, box, app.$('#main [data-dmg="1"]')), true);
  assert.equal(activeChar(app).trackers.damage, per);
  assert.ok(app.$("#main .landed"), "the hit flashes");
  await settle(app);
  assert.ok(app.$("#main .landed"), "a second draw wiped the flash");
  assert.deepEqual(app.errors, []);
});
