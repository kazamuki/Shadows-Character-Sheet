/**
 * SM2 (PT38, PT39): the player's Take a hit, in jsdom against the built single-file artifact. The check comes right after the
 * fields, the foot says what the hit leaves and names the check it waits for, the answers are buttons, Enter does the next thing,
 * and each check says how many dice to roll. Turn Reset's checks say it too. jsdom has no CSS: the geometry is
 * `npm run phone-check`'s `takeHit` pass.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Engine, D, lockedCharacter, openSheet, activeChar, focused, setHit } from "./smokekit.mjs";

const flat = el => el.textContent.replace(/\s+/g, " ").trim();
const key = (app, el, init = {}) => {
  const e = new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e); return e;
};
const BOD = (bod, extra = () => {}) => { const ch = lockedCharacter(); ch.stats.BOD.base = bod; extra(ch); return ch; };
const holding = (ch, ids = ["fog-shroud"]) => {
  ch.archetypeChoices.disciplines = { evocation: 3 - Engine.disciplineRanks(ch).find(d => d.id === "evocation").rank };
  ch.panelData.grimoire = ["fog-shroud", "wind-walker"].map(spellId => ({ spellId, stage: "known", notes: "" }));
  ch.trackers.heldSpells = ids;
  return ch;
};
const open = ch => { const app = openSheet(ch, "trackers"); app.click("[data-hitopen]"); return app; };
const shock = app => app.$("#modal .hitcheck");
const zeroHit = app => { setHit(app, "category", "massive"); setHit(app, "damage", "150"); };
const cue = app => app.$("#modal [data-hitcue]");
const cueShown = app => !!cue(app) && !cue(app).hidden;
const foot = app => flat(app.$("#modal .modal-foot"));
const field = (app, k) => app.$(`#modal [data-hit="${k}"]`);

test("SM2: the check comes before the Conditions and the armor's answer", () => {
  const app = open(BOD(10));
  setHit(app, "damageType", "blade");
  setHit(app, "damage", "30");
  const kids = [...app.$("#modal [data-hitpanel]").children];
  const at = sel => kids.findIndex(k => k.matches(sel));
  assert.ok(at(".hitcheck") > 0, "no check");
  assert.ok(at(".hitconds") > at(".hitcheck"), "Conditions before the check");
  assert.ok(at(".hitresult") > at(".hitconds"), "how the armor answered is last");
  assert.deepEqual(app.errors, []);
});

test("SM2: the foot says what the hit leaves, and names the check it waits for", () => {
  const app = open(BOD(10));
  const res = app.$("#modal .modal-foot [data-hitres]");
  assert.equal(res.getAttribute("role"), "status");
  assert.ok(res.textContent.trim(), "nothing said before there's a number");
  assert.equal(cueShown(app), false, "a cue with no check");
  assert.equal(app.$("#modal [data-hitafter]"), null);
  setHit(app, "damage", "5");
  assert.equal(app.$("#modal [data-hitres]"), res, "the live region was replaced");
  assert.match(flat(res), /^After this hit: 45 \/ 50 HP/);
  assert.equal(app.$("#modal .modal-body [data-hitafter]"), null, "still in the body");
  setHit(app, "damage", "30");
  assert.equal(cueShown(app), true);
  assert.equal(cue(app).textContent, "Shock Check");
  assert.ok(app.$("#modal [data-hitapply]").disabled);
  assert.doesNotMatch(foot(app), /Mark the/);
  zeroHit(app);
  assert.equal(cue(app).textContent, "Check at zero");
  setHit(app, "category", "regular");
  setHit(app, "damage", "0");
  assert.equal(cueShown(app), false);
  assert.equal(app.$("#modal [data-hitafter]"), null);
  assert.equal(app.$("#modal [data-hitres]"), res);
  assert.deepEqual(app.errors, []);
});

test("SM2: the foot's button goes to the check and lands on Passed", () => {
  const app = open(BOD(10));
  setHit(app, "damage", "30");
  cue(app).click();
  assert.equal(focused(app), app.$('#modal [data-hitans="shock|pass"]'));
  const z = open(BOD(10));
  zeroHit(z);
  cue(z).click();
  assert.equal(focused(z), z.$('#modal [data-hitans="atZero|pass"]'));
  assert.deepEqual([...app.errors, ...z.errors], []);
});

test("SM2: a check says how many dice, why, and how many Hits", () => {
  const app = open(BOD(10, ch => { ch.trackers.damage = 10; }));
  setHit(app, "damage", "30");
  assert.match(flat(shock(app)), /Shock Check · BOD Essence Check TN 8 TH 2/);
  assert.ok(flat(shock(app)).includes("Roll 9d10 (your BOD of 10, −1 for the Pain you already had). Each 8 or more is a Hit, and a 10 also rolls one more die. Each 1 cancels a Hit."), flat(shock(app)));
  assert.ok(flat(shock(app)).includes("You need 2 Hits. Traits, chrome and low SAN can change it."), flat(shock(app)));
  zeroHit(app);
  const will = Engine.derived(BOD(10)).WILL;
  assert.ok(flat(shock(app)).includes(`Roll ${will}d10 (your WILL). Each 8 or more`), flat(shock(app)));
  const one = open(holding(BOD(10)));
  setHit(one, "damage", "30");
  assert.ok(flat(shock(one)).includes("Roll 9d10 (your BOD of 10, −1 for Fog Shroud). Each 8 or more"), flat(shock(one)));
  const big = open(BOD(14, ch => { ch.trackers.damage = 20; }));
  setHit(big, "damage", "50");
  assert.ok(flat(shock(big)).includes("Roll 9d10 (your BOD of 14, capped at 10, −1 for the Pain you already had)."), flat(shock(big)));
  const two = open(holding(BOD(10), ["fog-shroud", "wind-walker"]));
  setHit(two, "damage", "30");
  assert.ok(flat(shock(two)).includes("(your BOD of 10, −2 for the spells you hold)"), flat(shock(two)));
  const none = open(holding(BOD(2, ch => { ch.trackers.conditions = [{ id: "agonized" }]; })));
  setHit(none, "damage", "5");
  assert.ok(flat(shock(none)).includes("No dice left: your BOD of 2, −1 for the Pain you already had, −1 for Fog Shroud. Let go of a spell, or ask your GM."), flat(shock(none)));
  assert.deepEqual([...app.errors, ...one.errors, ...two.errors, ...none.errors], []);
});

test("SM2: Enter goes to PROT, then the check, then applies once", () => {
  const ch = BOD(10);
  Engine.addLoadout(ch, "armor", "kevlar-vest");
  const app = open(ch);
  const typeIn = (k, v) => { setHit(app, k, v); field(app, k).focus(); };
  const count = () => activeChar(app).audit.length;
  const before = count();
  typeIn("damage", "40");
  key(app, field(app, "damage"));
  assert.equal(focused(app), field(app, "protRoll"), "Enter didn't go to the PROT roll");
  typeIn("protRoll", "1");
  key(app, field(app, "protRoll"));
  assert.equal(focused(app), app.$('#modal [data-hitans="shock|pass"]'), "Enter didn't go to the check");
  assert.equal(count(), before, "it applied with the check unanswered");
  app.$('#modal [data-hitans="shock|pass"]').click();
  field(app, "protRoll").focus();
  key(app, field(app, "protRoll"));
  assert.equal(count(), before + 1, "one audit entry");
  assert.equal(app.$("#modal").open, false);
  // a held key: its repeats are swallowed until the key comes up
  assert.ok(key(app, focused(app), { repeat: true }).defaultPrevented, "a repeat still presses the button");
  focused(app).dispatchEvent(new app.window.KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
  assert.equal(key(app, focused(app), { repeat: true }).defaultPrevented, false, "Enter stays swallowed after keyup");
  assert.deepEqual(app.errors, []);
});

test("SM2: Enter on a form that isn't ready stays put", () => {
  const app = open(BOD(10));
  const d = field(app, "damage"); d.focus();
  key(app, d);
  assert.equal(focused(app), d);
  assert.equal(app.$("#modal").open, true);
  assert.deepEqual(app.errors, []);
});

test("SM2: Passed again clears it, and Apply goes off", () => {
  const app = open(BOD(10));
  setHit(app, "damage", "30");
  const pass = () => app.$('#modal [data-hitans="shock|pass"]');
  pass().focus(); pass().click();
  assert.equal(pass().getAttribute("aria-pressed"), "true");
  assert.equal(focused(app), pass(), "focus left the answer");
  assert.equal(app.$("#modal [data-hitapply]").disabled, false);
  assert.equal(cueShown(app), false);
  pass().click();
  assert.equal(pass().getAttribute("aria-pressed"), "false");
  assert.ok(app.$("#modal [data-hitapply]").disabled);
  assert.equal(cueShown(app), true);
  app.$('#modal [data-hitans="shock|fail"]').click();
  assert.equal(app.$('#modal [data-hitans="shock|fail"]').getAttribute("aria-pressed"), "true");
  assert.deepEqual(app.errors, []);
});

test("SM2: Nine Lives is a third button and spends one life", () => {
  const app = open(BOD(10, ch => { ch.advantages.push({ id: "nine-lives", rank: 1 }); }));
  zeroHit(app);
  const b = () => app.$$('#modal [data-hitans^="atZero|"]');
  assert.deepEqual(b().map(x => x.textContent), ["Passed", "Failed", "Nine Lives (9 left)"]);
  b()[2].click();
  app.click("#modal [data-hitapply]");
  assert.deepEqual(activeChar(app).trackers.uses, { "nine-lives": 1 });
  assert.deepEqual(app.errors, []);
});

test("SM2: Turn Reset's checks say what to roll, chrome's too", () => {
  const dying = BOD(5, ch => { ch.trackers.damage = 25; ch.trackers.conditions = [{ id: "dying", marks: 0 }]; });
  const app = openSheet(dying, "trackers");
  app.click('[data-actopen="reset"]');
  const will = Engine.derived(dying).WILL;
  const panel = () => app.$('[data-actpanel="reset"]');
  assert.ok(flat(panel()).includes(`Roll ${will}d10 (your WILL). Each 8 or more is a Hit`), flat(panel()));
  assert.ok(app.$('[data-actpanel="reset"] [data-term="essence-check"]'));
  // the third row: a tick that empties the last Health Level
  const ticks = BOD(5, c => { c.trackers.damage = 24; c.trackers.conditions = [{ id: "bleeding" }]; });
  const z = openSheet(ticks, "trackers");
  z.click('[data-actopen="reset"]');
  assert.match(flat(z.$('[data-actpanel="reset"] .hitcheck')), new RegExp(`At zero · WILL Essence Check TN 8 TH 2 ?Roll ${will}d10 \\(your WILL\\)`));
  // Decisions 351 and 352: the chrome bill's BOD check, past zero, asks the same way
  const ch = BOD(8, c => { c.identity.archetype = "professional"; c.stats.INT.base = 7; c.stats.COOL.base = 7; c.stats.EMP.base = 5; });
  assert.equal(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok, true);
  assert.equal(Engine.installCyberware(ch, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 }).ok, true);
  for (const r of ch.cyberware) r.integrating = 0;
  assert.equal(Engine.gainExhaustion(ch, 4).ok, true);
  assert.equal(Engine.chromeSwitch(ch, ch.cyberware.find(r => r.name === "Reflex Booster").rid, true).ok, true);
  const c = openSheet(ch, "main");
  c.click('#main [data-vpop="chrome"]'); c.click("#vpop [data-popreset]");
  const row = c.$("[data-chromecheckrow]");
  assert.match(flat(row), /BOD Essence Check, TN 8, TH 2/);
  const r = Engine.essenceRoll(ch, D.cyberwareRules.exhaustionRoll);
  assert.ok(flat(row).includes(`Roll ${r.dice}d10 (your BOD`), flat(row));
  assert.ok(flat(row).includes("You need 2 Hits."), flat(row));
  assert.deepEqual([...app.errors, ...z.errors, ...c.errors], []);
});

test("SM2: Essence Check opens its rule inside the dialog, and is in Vocab", () => {
  const app = open(BOD(10));
  setHit(app, "damage", "30");
  const term = app.$('#modal [data-term="essence-check"]');
  assert.ok(term, "no word to tap");
  term.click();
  const tip = app.$("#tip");
  assert.equal(tip.hidden, false);
  assert.ok(tip.closest("#modal"), "the tip opened outside the dialog");
  assert.match(tip.textContent, /feat of raw potential/);
  assert.ok(Engine.words(null).some(w => w.title === "Essence Check"), "not in Vocab");
  assert.equal(Engine.termSpans("an Essence Check").length, 0, "no forms: it grew a link");
  assert.deepEqual(app.errors, []);
});
