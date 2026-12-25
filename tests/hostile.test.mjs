/**
 * A character file is untrusted input (B16, R9 — the 2026-09-24 audit).
 *
 * `.shadows.json` files are made to be handed around: a GM passes them out,
 * players swap them. The app renders by template into innerHTML, so a file
 * is only safe if every string it carries reaches the page escaped and every
 * number it carries is a number. The audit found both holes: Admin mode
 * wrote two ids into attributes raw, and a string stored where a count
 * belongs rode the engine's `+` as text and reached every tab as markup.
 * A crafted undo entry could also write onto Object.prototype.
 *
 * This file loads a character with a payload in every string, id and number
 * the schema has, through the same doors a player uses, and fails if a
 * single element the payload describes appears in the page.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot, loadEngine } from "./harness.mjs";
import { edit, openSheet, writtenInCharacter, activeChar, importFile, onStep, withDownloads } from "./smokekit.mjs";

const { Engine, D } = loadEngine();

// Breaks out of an attribute (either quote) and out of text. If it ever
// becomes markup, an <i data-pwn> lands in the DOM, named for its field.
const P = tag => `"'><i data-pwn="${tag}"></i>`;

// Decision 153: the write-in archetype draws the character's own words, so
// every rendering test runs once on it too.
const WRITE_IN = D.archetypes.find(a => a.writeIn).id;
// crb-v4-sync P3: the Werewolf's Origin, Form and Call of the Wild are read off
// the file too, so it runs as well, with a junk Origin beside a real one.
// crb-v4-sync P4: the Vampire's Base Powers, Bloodline choices (a Draugur's
// weapon and Code) and the Code's switch are read off the file too.
const ARCHETYPES = ["arcanist", "werewolf", "vampire", WRITE_IN];

function hostileCharacter({ locked = true, archetype = "arcanist" } = {}) {
  const ch = Engine.newCharacter();
  const handgun = D.weapons.find(w => w.category === "handguns").id;
  Object.assign(ch.identity, { name: P("name"), age: P("age"), build: P("build"), hair: P("hair"),
    eyes: P("eyes"), skin: P("skin"), history: P("history"), archetype });
  ch.creation.powerLevel = "heroic";
  ch.creation.rolls = { statPoints: P("roll.stat"), skillPoints: P("roll.skill"), credits: P("roll.credits") };
  ch.creation.boosts = [{ targetType: "stat", targetId: P("boost.target"), times: P("boost.times") }];
  ch.creation.locked = locked;
  ch.houseRules = { keepDamagePastZero: P("house"), training: true, [P("house.key")]: true };   // Decisions 220, 230: a strict true or nothing
  for (const s of D.stats) ch.stats[s.id].base = 6;
  ch.stats.BOD.base = P("stat.base"); ch.stats.REF.ipe = P("stat.ipe");
  ch.archetypeChoices = { rolls: { focusStatBonus: P("roll.focus"), startingSpells: P("roll.spells"), statBonus: P("roll.sb") },
    focusAllocation: { INT: P("focus") }, statBonusAllocation: archetype === "werewolf" ? { BOD: P("sb"), [P("sb.key")]: 1 } : {},
    origin: P("arch.origin"),   // Decision 342: an Origin id from a file is text, kept and read as missing
    specialization: [P("spec.id"), archetype === "werewolf" ? "forge-fang" : archetype === "vampire" ? "draugur" : "aethereal-link"],
    basePowers: { [P("bp.key")]: 1, "battleborn-instinct": P("bp"), "bestial-blessings": "2", "deathless-resilience": 1 },
    powerCp: { [P("pcp.key")]: 1, "battleborn-instinct": P("pcp"), "bestial-blessings": "2", "shadow-play": -3 },
    optionPicks: { "ancient-weapon": "blade", [P("op.key")]: P("op.val"),
      code: { hunt: P("code.hunt"), [P("code.key")]: P("code.val"), word: P("code.word"), bond: 5 } },
    focusedSkillPicks: [P("fskill")], naturalAdvantages: [{ id: P("natadv.id"), rank: P("natadv.rank") }],
    disciplines: { enchantment: P("disc") },
    writeIn: { name: P("wi.name"), description: P("wi.desc"), classification: P("wi.cls"), classificationText: P("wi.clstext"),
      mechanics: [P("wi.mech"), "sfr", "magic"], traits: [{ name: P("wi.trait"), description: P("wi.traitdesc") }],
      vulnerabilities: [{ name: P("wi.vul"), description: P("wi.vuldesc") }] } };
  ch.powers = [{ id: P("pw.id"), custom: true, name: P("pw.name"), uses: P("pw.uses"), effect: P("pw.effect"), notes: P("pw.notes") }];
  ch.skills = { athletics: { rank: P("skill.rank"), ipe: P("skill.ipe") }, [P("skill.id")]: { rank: 1, ipe: 0 },
    // P12b: three styles on a locked sheet (one learned in play), a payload among them
    "martial-arts": { rank: 1, ipe: 0, selections: { style: [P("sel.style"), "karate", "commando"] } },
    handguns: { rank: 3, ipe: 0 } };
  ch.advantages = [{ id: P("adv.id"), rank: P("adv.rank"), notes: P("adv.notes") },
    { id: "favored-skill", rank: 1, notes: "a|b", selections: { skill: [P("sel.skill")] } }];
  ch.disadvantages = [{ id: P("dis.id"), rank: 1, notes: "" },
    { id: "paranoia", rank: P("dis.rank"), notes: P("dis.notes"), selections: { detail: P("sel.text") } }];
  Object.assign(ch.trackers, {
    damage: P("damage"), massiveLevels: P("massive"), witheringDamage: P("withering"),
    luck: { bonus: P("luck.bonus"), spent: P("luck.spent") }, san: { loss: P("san") }, sfr: { spent: P("sfr") },
    running: [{ id: P("run.id") }, { id: "iron-hide", used: P("run.used") }],   // Decision 266
    interventions: [{ id: P("iv.id"), extra: P("iv.extra") }, { id: "nudge" }, "x", null, { id: 7 }],   // Decision 343: a waiting effect is { id }; an id the data doesn't know is kept and read as missing
    credits: { current: P("credits"), ledger: [{ date: P("cr.date"), amount: P("cr.amount"), note: P("cr.note") }] },
    crank: { rep: "lots", ledger: [{ date: P("crk.date"), amount: "5", note: P("crk.note") }] },
    adjustments: [{ target: P("adj.target"), amount: P("adj.amount"), note: P("adj.note"), date: P("adj.date") },
      { target: "SFR", amount: P("adj.sfr"), note: P("adj.note"), date: P("adj.date") }, { target: "ROU", amount: P("adj.rou"), note: "", date: "" }],   // J1
    conditions: [{ id: P("cond.id") }, { id: "agonized", note: P("cond.note") },
      { id: "injured", location: P("cond.loc") }, { id: "dying", marks: P("marks") }],
    aberrations: [{ id: P("ab.id"), permanence: P("ab.perm") }, { id: "drained", permanence: "permanent", note: P("ab.note") }],
    panel: { "tol-spent": { value: P("panel") }, "call-of-the-wild": { value: P("cotw") } },
  });
  ch.weapons = [
    { custom: true, name: P("w.name"), type: P("w.type"), damage: P("w.dmg"), rof: P("w.rof"), capacity: P("w.cap"),
      ammo: P("w.ammo"), features: P("w.feat"), notes: P("w.notes"), roundsSpent: P("w.rounds"),
      category: P("w.cat"), damageType: P("w.dtype"), range: P("w.range"), acc: P("w.acc") },
    { id: P("w.id"), notes: P("w.notes2") },
    { id: handgun, notes: P("w.notes3"), mods: [P("w.mod")], roundsSpent: P("w.rounds2") }];
  ch.armor = [
    { custom: true, name: P("a.name"), prot: P("a.prot"), res: P("a.res"), integrity: P("a.int"), coverage: P("a.cov"),
      integrityLoss: P("a.loss"), notes: P("a.notes"), worn: true, scrapped: false, upgrades: [P("a.upg")] },
    { id: D.armor[0].id, integrityLoss: P("a.loss2"), notes: P("a.notes2"), worn: false, scrapped: false, upgrades: [P("a.upg2")] },
    // L3: a piece that carries modifiers, worn, with a scrapped flag that isn't a boolean
    { id: "smartlink-gloves", integrityLoss: 0, notes: P("a.notes3"), worn: true, scrapped: P("a.scrap"), upgrades: [] }];
  ch.gear = [{ custom: true, name: P("g.name"), type: P("g.type"), notes: P("g.notes"), inUse: P("g.inuse1"),
      // AE4: a written-in row's casting modifier, every field of it a payload
      spellMod: { to: P("g.smto"), amount: P("g.smamt"), glyph: [P("g.smglyph")], note: P("g.smnote") } },
    { custom: true, name: P("g.name3"), type: "", notes: "", spellMod: P("g.spellmod"), inUse: true },
    { id: P("g.id"), qty: P("g.qty"), inUse: P("g.inuse2") }, { id: D.equipment[0].id, qty: P("g.qty2"), notes: P("g.notes2"), inUse: P("g.inuse3") },
    { id: "smart-deck-ii", qty: P("g.qty4"), notes: P("g.notes4"), inUse: P("g.inuse4") },   // L3: a row with modifiers, in use by a payload
    { id: "rifle-rounds", qty: P("g.qty3"), roundsLeft: P("g.rounds"), notes: P("g.notes3"), inUse: P("g.inuse5") }];   // P9b: a part-used magazine whose count is a payload
  ch.panelData = { form: archetype === "werewolf" ? "Werewolf" : P("form"), code: archetype === "vampire" ? "Broken" : P("code"), grimoire: [
    { custom: true, "Spell Name": P("sp.name"), Discipline: P("sp.disc"), TN: P("sp.tn"), TH: P("sp.th"),
      Effect: P("sp.effect"), Overflow: P("sp.over"), Notes: P("sp.notes") },
    { spellId: P("sp.id"), stage: P("sp.stage"), notes: P("sp.notes2") },
    { spellId: "firebolt", stage: "known", notes: P("sp.notes3") }] };
  ch.progression = { ip: { earned: P("ip.earned"), log: [
      { date: P("ip.date"), kind: "spend", amount: P("ip.amount"), targetType: "skill", targetId: P("ip.target"),
        from: P("ip.from"), to: P("ip.to"), note: P("ip.note") },
      { date: P("ip.date2"), kind: "grant", amount: P("ip.amount2"), note: P("ip.note2") },
      { date: P("ip.date3"), kind: "spend", amount: 5, targetType: "power", targetId: P("ip.power"), name: P("ip.powername"), note: "" },
      // P12a: an Advantage, a buy-off and a restore name a trait or a tracker; every field of them is a payload
      { date: P("ip.date4"), kind: "spend", amount: 50, targetType: "advantage", targetId: P("ip.adv"), name: P("ip.advname"), from: P("ip.advfrom"), to: P("ip.advto"), note: P("ip.advnote") },
      { date: P("ip.date5"), kind: "spend", amount: 10, targetType: "disadvantage", targetId: { x: 1 }, name: P("ip.disname"), from: 2, to: 1, note: "" },
      { date: P("ip.date6"), kind: "spend", amount: 5, targetType: "restore", targetId: P("ip.restore"), name: P("ip.resname"), from: P("ip.rfrom"), to: [], note: "" },
      // P12b: a landed training reads "Trained: <Skill> a → b"; its via and mp are strict
      { date: P("ip.date7"), kind: "spend", amount: 0, targetType: "skill", targetId: "handguns", from: 2, to: 3, note: P("ip.tnote"), via: "training", mp: 10 },
      { date: P("ip.date8"), kind: "spend", amount: 0, targetType: "skill", targetId: P("ip.tskill"), from: P("ip.tfrom"), to: P("ip.tto"), note: "", via: P("ip.via"), mp: P("ip.mp") }] },
    // P12b: a training under way; its skill is a payload, its numbers and date are read as the shape they are
    training: { skill: P("tr.skill"), mp: 3, credits: 250, date: P("tr.date") },
    milestonePoints: P("mp"),
    milestones: { minor: [{ id: P("minor.id"), date: P("minor.date") }], major: [{ id: P("major.id"), date: P("major.date") }, { id: "swift-change", date: P("major2.date") }, { id: "hardline-shift", date: P("major3.date") }] },
    powerIpe: { evocation: P("pipe"), [P("pipe.key")]: 2, enchantment: "1e999", alchemy: -4, [P("pw.id")]: "3",
                "steel-fangs": P("pipe.ww"), "apex-fury": 2 } };
  ch.sessions = [{ id: "S-AAAAAAAA", date: P("s.date"), title: P("s.title"), ipEarned: P("s.ip"), milestonePoint: true, notes: P("s.notes") },
    { id: P("s.id2"), date: P("s.date2"), title: P("s.title2"), ipEarned: 1, milestonePoint: true, notes: "" }];
  ch.notes = P("notes");
  // S30 PR 2 (Decision 324): the list's every field is a payload, a session id aimed at the Log and at __proto__
  ch.noteCards = [{ id: "N-AAAAAAAA", title: P("nc.title"), text: P("nc.text"), category: P("nc.cat"), tags: [P("nc.tag"), P("nc.tag2")], session: "S-AAAAAAAA", created: P("nc.created"), updated: P("nc.updated") },
    { id: P("nc.id"), title: "", text: P("nc.text2"), category: P("nc.cat"), tags: P("nc.tags"), session: "__proto__" },
    { id: "N-AAAAAAAA", title: P("nc.title3"), tags: [{ x: 1 }, 5, null], session: { x: 1 } }];
  ch.audit = [
    { seq: P("audit.seq"), date: P("audit.date"), kind: P("audit.kind"), label: P("audit.label"),
      patch: [{ path: ["notes"], type: "scalar", before: "earlier notes" }] },
    // Crafted: undo would write onto Object.prototype. migrate() must drop it.
    { seq: 2, date: "2026-09-24", kind: "edit", label: "crafted", patch: [{ path: ["__proto__", "pwned"], type: "scalar", before: "yes" }] },
    // Crafted: a legal path restoring a string where a number lives.
    { seq: 3, date: "2026-09-24", kind: "edit", label: P("audit.label3"), patch: [{ path: ["trackers", "damage"], type: "scalar", before: P("undo.value") }] }];
  Object.assign(ch.meta, { gamedataVersion: P("meta.gdv"), created: P("meta.created"), updated: P("meta.updated") });
  return ch;
}

// The payload elements present right now, labelled with where they were seen.
function injected(app, where) {
  return app.$$("[data-pwn]").map(e => `${e.getAttribute("data-pwn")} @${where}`);
}
function closeOverlays(app) {
  const x = app.$("#modal[open] [data-modalclose]");
  if (x) x.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const p = app.$("#vpop:not([hidden]) [data-popclose]");
  if (p) p.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
}

for (const archetype of ARCHETYPES)
test(`a hostile ${archetype} file renders as text on every tab, in Admin, in print and in every picker (B16, R9)`, () => {
  const app = boot({ storage: { "shadows.active.v1": { ch: hostileCharacter({ archetype }), section: "main" } } });
  app.window.print = () => {};
  const found = [];
  let overlays = 0;   // proof the pickers were reached, not just their tabs
  const visit = (where, act) => {
    act();
    found.push(...injected(app, where));
    if (app.$("#modal[open]") || app.$("#vpop:not([hidden])")) overlays++;
    closeOverlays(app);
  };

  // Home's roster card shows the saved file before anything opens it (Decision 141).
  found.push(...injected(app, "home"));
  assert.ok(app.$("#main .roster-card"), "the hostile character isn't on Home's roster");
  // Open sheet is the resume door; it runs migrate() like Import does.
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  assert.ok(open, "the hostile character didn't reach the Home screen's Open sheet button");
  visit("open", () => open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true })));

  for (const sec of app.$$("[data-sec]").map(b => b.dataset.sec)) {
    visit(sec, () => app.click(`[data-sec="${sec}"]`));
    // Every modal and popover this tab can open, one at a time.
    const openers = [...new Set(app.$$("#main [data-hitopen], #main [data-actopen], #main [data-lobrowse], #main [data-spellpickopen], #main [data-abpickopen], #main [data-vpop], #main [data-trainopen], #main [data-addstyle]")
      .map(b => [...b.attributes].find(a => /^data-(hitopen|actopen|lobrowse|spellpickopen|abpickopen|vpop|trainopen|addstyle)$/.test(a.name)))
      .map(a => `[${a.name}="${a.value}"]`))];
    for (const sel of openers) visit(`${sec} ${sel}`, () => { const b = app.$(`#main ${sel}`); if (b) app.click(`#main ${sel}`); });
  }
  visit("admin", () => { app.click("[data-menu-toggle]"); app.click("[data-admin]"); });
  visit("print", () => { app.click("[data-menu-toggle]"); app.click("[data-print]"); });
  visit("what's new", () => app.click("[data-whatsnew]"));

  assert.deepEqual(found, [], "file content became markup");
  assert.ok(overlays >= 10, `only ${overlays} modals and popovers opened — did an opener's attribute change?`);
  assert.deepEqual(app.errors, [], "the hostile file threw while rendering");
});

for (const archetype of ARCHETYPES)
test(`a hostile ${archetype} draft renders as text on every wizard step (R9)`, () => {
  const ch = hostileCharacter({ locked: false, archetype });
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: 0, maxReached: D.creationFlow.steps.length } } });
  app.click("[data-open]");
  const found = [];
  for (let i = 0; i <= D.creationFlow.steps.length; i++) {
    app.click(`[data-goto="${i}"]`);
    found.push(...injected(app, `step ${i + 1}`));
  }
  assert.deepEqual(found, [], "draft content became markup in the wizard");
  assert.deepEqual(app.errors, [], "the hostile draft threw while rendering");
});

test("SM3: a written-in name can't reach the toast or the line as markup", () => {
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = WRITE_IN;
  ch.creation.powerLevel = D.powerLevels[0].id;
  Object.assign(ch.archetypeChoices.writeIn, { name: P("written-name"), classification: "other" });
  const at = D.creationFlow.steps.findIndex(s => s.id === "archetype");
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: at, maxReached: at } } });
  app.click("[data-open]");
  app.click('#main [data-arch="vampire"]');
  for (const sel of ["#undotoast", "#main .wiz-back"])
    assert.match(app.$(sel).textContent, /data-pwn="written-name"/, `${sel} doesn't name the old choice`);
  assert.deepEqual(injected(app, "the toast and the line"), []);
});

test("SM4: a hostile name can't reach the line after the lock as markup, nor a written-in name the Stats step or a ⛔", () => {
  const stats = onStep("custom", "heroic", "character-points", ch => { ch.identity.name = P("name"); ch.archetypeChoices.writeIn.name = P("written-name"); });
  assert.deepEqual(injected(stats, "the CP step and its Help"), []);
  const app = onStep("custom", "heroic", "review", ch => { ch.identity.name = P("name"); });
  withDownloads(app);
  app.click("#main [data-lock]");
  assert.ok(app.$("#main [data-lockednext] b"), "the draft didn't lock");
  assert.match(app.$("#main [data-lockednext] b").textContent, /^[\w\-]+\.shadows\.json$/);
  assert.deepEqual(injected(app, "the line after the lock"), []);
});

test("migrate() reads every stored number as a number, and drops an undo entry that walks off the character (B16)", () => {
  const c = Engine.migrate(hostileCharacter());
  const numbers = {
    "stats.BOD.base": c.stats.BOD.base, "stats.REF.ipe": c.stats.REF.ipe, "skills.athletics.rank": c.skills.athletics.rank,
    "advantages[0].rank": c.advantages[0].rank, "disadvantages[1].rank": c.disadvantages[1].rank,
    "trackers.damage": c.trackers.damage, "luck.bonus": c.trackers.luck.bonus, "san.loss": c.trackers.san.loss,
    "credits.current": c.trackers.credits.current, "ledger.amount": c.trackers.credits.ledger[0].amount,
    "crank.rep": c.trackers.crank.rep, "crank.ledger.amount": c.trackers.crank.ledger[0].amount,
    "adjustments.amount": c.trackers.adjustments[0].amount, "adjustments.sfr": c.trackers.adjustments[1].amount, "adjustments.rou": c.trackers.adjustments[2].amount, "panel.value": c.trackers.panel["tol-spent"].value,
    "ip.earned": c.progression.ip.earned, "ip.log.amount": c.progression.ip.log[0].amount,
    "milestonePoints": c.progression.milestonePoints, "sessions.ipEarned": c.sessions[0].ipEarned,
    "focusAllocation.INT": c.archetypeChoices.focusAllocation.INT, "boosts.times": c.creation.boosts[0].times,
    "weapons.roundsSpent": c.weapons[0].roundsSpent, "armor.integrityLoss": c.armor[0].integrityLoss,
  };
  const bad = Object.entries(numbers).filter(([, v]) => typeof v !== "number" || !Number.isFinite(v)).map(([k, v]) => `${k} = ${JSON.stringify(v)}`);
  assert.deepEqual(bad, [], "a stored number survived migrate() as something else");
  // Decision 194: a power's IP ranks are whole positive counts, or no key at all.
  const pipe = Object.entries(c.progression.powerIpe).filter(([, v]) => !Number.isInteger(v) || v < 1);
  assert.deepEqual(pipe, [], "migrate() kept a power rank that isn't a whole positive count");
  assert.equal(c.progression.powerIpe[P("pw.id")], 3, "a plain numeric string is the count it spells");
  assert.equal(c.creation.rolls.statPoints, null, "an unreadable roll should read as not entered");
  assert.equal(c.identity.age, null, "an unreadable age should read as blank");
  assert.ok(!c.audit.some(e => e.label === "crafted"), "migrate() kept an undo entry whose path leaves the character");

  // A plain numeric string is the number it spells, not a default.
  const s = Engine.newCharacter();
  s.trackers.credits.current = "1200"; s.stats.BOD.base = "7";
  const m = Engine.migrate(s);
  assert.equal(m.trackers.credits.current, 1200);
  assert.equal(m.stats.BOD.base, 7);
  assert.equal(Engine.statValue(m, "BOD"), 7, "\"7\" + 0 would have been \"70\"");
});

test("a hostile houseRules comes out a plain object with one strict boolean, and heals as off (Decision 220)", () => {
  const c = Engine.migrate(hostileCharacter());
  assert.deepEqual(Object.keys(c.houseRules), ["keepDamagePastZero", "training"]);
  assert.equal(c.houseRules.keepDamagePastZero, false);
  assert.equal(c.houseRules.training, true, "a strict true survives; the payload key does not");
  c.stats.BOD.base = 6; c.trackers.damage = 37;
  Engine.healStep(c, 1);
  assert.equal(c.trackers.damage, 29, "healing counted from 0 HP");
});

test("undo never writes through a prototype, and what it restores is held to the same numbers (B16)", () => {
  const ch = Engine.migrate(Engine.newCharacter());
  ch.audit.push({ seq: 1, date: "x", kind: "edit", label: "crafted",
    patch: [{ path: ["__proto__", "pwned"], type: "scalar", before: "yes" }, { path: ["constructor", "prototype", "pwned"], type: "scalar", before: "yes" }] });
  Engine.undoLastAction(ch);
  assert.equal(Engine.newCharacter().pwned, undefined, "undo wrote onto Object.prototype");

  ch.audit.push({ seq: 2, date: "x", kind: "edit", label: "crafted",
    patch: [{ path: ["trackers", "damage"], type: "scalar", before: "<i>9</i>" }, { path: ["no", "such", "path"], type: "scalar", before: 1 }] });
  const r = Engine.undoLastAction(ch);
  assert.equal(r.ok, true, "a patch through a missing link should be skipped, not thrown");
  assert.equal(ch.trackers.damage, 0, "undo restored a string where damage is a number");
});

test("Admin edits the row it drew: a purchased copy beside a free one, and a row whose id isn't in the data (B16, A11)", () => {
  const ch = Engine.newCharacter();
  ch.identity.name = "Admin Test"; ch.identity.archetype = "professional"; ch.creation.powerLevel = "heroic";
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 10 };
  for (const s of D.stats) ch.stats[s.id].base = 6;
  ch.creation.locked = true;
  ch.advantages = [{ id: "favored-skill", rank: 1, notes: "", source: "natural" }, { id: "favored-skill", rank: 1, notes: "" },
    { id: P("adv.id"), rank: 1, notes: "a|b" }];
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent)).click();
  app.click("[data-menu-toggle]"); app.click("[data-admin]");
  // Spread into this realm: an array made in jsdom never deepEquals a local one.
  const live = () => [...app.window.eval("S.ch").advantages].map(a => `${a.source || a.notes || "-"}:${a.rank}`);

  app.click('[data-admin-adv="1|1"]');
  assert.deepEqual(live().slice(0, 2), ["natural:1", "-:2"], "+ on the purchased row changed the wrong copy");
  app.click('[data-admin-adv="2|1"]');
  assert.equal(live()[2], "a|b:2", "+ on a row whose notes hold a | did nothing");
  app.click('[data-admin-adv="0|x"]');
  assert.deepEqual(live(), ["-:2", "a|b:2"], "remove took the wrong row");
  assert.deepEqual(injected(app, "admin"), [], "an unknown advantage id became markup");
  assert.deepEqual(app.errors, []);
});

test("a hostile CRANK tracker reads as numbers and a list (Decision 169)", () => {
  const c = Engine.migrate(hostileCharacter());
  assert.equal(c.trackers.crank.rep, 0, "\"lots\" should read as 0");
  assert.equal(c.trackers.crank.ledger[0].amount, 5, "\"5\" is the number it spells");
  assert.equal(typeof c.trackers.crank.ledger[0].note, "string");
  const s = Engine.migrate({ trackers: { crank: { rep: "7", ledger: "none" } } });
  assert.deepEqual([s.trackers.crank.rep, s.trackers.crank.ledger.length], [7, 0], "a non-array ledger should read as empty");
  assert.equal(Engine.crankState(Engine.migrate({ trackers: { crank: "lots" } })).rep, 0);
  // Decision 296: a start line forged into a file is only a ledger line. Nothing reads it back as a rank, and an export
  // that isn't the lock writes nothing.
  const forged = Engine.migrate({ trackers: { crank: { rep: 99, ledger: [{ date: "x", amount: 99, note: "Start: Reputation rank 9", start: "reputation" }, "junk", null] } } });
  assert.equal(forged.trackers.crank.rep, 99);
  assert.equal(Engine.crankStart(forged).length, 0, "no trait held, so no start");
  assert.equal(Engine.buildExport(forged, { lock: true }).trackers.crank.rep, 99);
  const fake = Engine.migrate({ advantages: [{ id: "reputation", rank: 9e9 }, { id: "reputation", rank: "3" }], disadvantages: [{ id: "burned", rank: -5 }] });
  assert.doesNotThrow(() => Engine.crankStart(fake));
  assert.ok(Engine.crankStart(fake).every(e => e.rank >= 1 && e.rank <= 3), "a rank over the top reads as the top");
});

// ── A table file is untrusted too (Decisions 170, 124) ──────────────────
function hostileTable() {
  const t = Engine.newTable(P("tbl.name"));
  Object.assign(t.meta, { created: P("tbl.created"), updated: P("tbl.updated") });
  t.notes = [
    { id: P("note.id"), title: P("note.title"), text: P("note.text"), category: P("note.cat"), tags: [P("note.tag1"), P("note.tag2"), 5, null, {}], created: P("note.created"), updated: P("note.updated") },
    { id: "N-ABCDEFGH", title: P("note2.title"), text: P("note2.text"), category: { x: 1 }, tags: "not a list" },
    { id: "N-ABCDEFGJ", title: "x", category: 5, tags: [["a"], "x".repeat(10000), "__proto__"] },
    null, 5, "x", { title: 7, text: {} },
  ];
  t.cast = [{ id: "C-ABCDEFGH", name: P("future.cast"), affiliations: [P("future.aff"), 5, " "] }];
  t.interactions = [
    { id: P("int.id"), kind: P("int.kind"), cast: [{ kind: "cast", id: "C-ABCDEFGH" }, { kind: "cast", id: "C-ZZZZZZZZ", name: P("int.linkname") }],
      crew: [P("int.crew"), 5], text: P("int.text"), date: P("int.date"), created: P("int.created") },
    { kind: "shared", cast: [{ kind: "cast", id: "C-ABCDEFGH", name: { x: 1 } }, { kind: "place", id: "C-ABCDEFGH" }], crew: P("int2.crew"), text: P("int2.text"), date: "2026-10-05" },
    null, 5, "x",
  ];
  return t;
}

test("a hostile table file renders as text on Home, the table screen and both modals, and pollutes nothing (Decisions 124, 170)", async () => {
  const t = hostileTable();
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "notes", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  found.push(...injected(app, "Home"));
  assert.ok(app.$("#main .tables .roster-card"), "the hostile table isn't on Home");
  app.$("[data-topen]").click();
  assert.equal(app.window.eval("S.screen"), "table");
  found.push(...injected(app, "the table screen"));
  assert.equal(app.doc.title, `${P("tbl.name")} — Shadows`, "the window's title isn't the name as text");
  assert.equal(app.$("#brandctx").textContent, P("tbl.name"));
  assert.ok(app.$$("[data-note]").length >= 3, "the notes weren't drawn");
  assert.ok(app.$$(".note-tagpick").length >= 2 && app.$$(".note-group").length >= 1, "the hostile category and tags weren't drawn as a list");
  // A note whose text was an object or a number reads as empty text, not as its String(): opened to read, then in Edit (Decision 271).
  for (const row of app.$$("[data-nopen]")) {
    row.click();
    found.push(...injected(app, "a note, open"));
    assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "a note drew an object as text");
  }
  app.$("[data-nopen]").click();
  if (app.$("[data-nopen]").getAttribute("aria-expanded") !== "true") app.$("[data-nopen]").click();
  edit(app);
  found.push(...injected(app, "a note, in Edit"));
  assert.ok(app.$$("[data-ntext]").every(el => el.value !== "[object Object]" && el.value !== "7"), "a non-string note field wasn't read as text");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "a note field drew an object as text");
  app.click("[data-menu-toggle]"); app.click("[data-trename]");
  found.push(...injected(app, "the Rename modal"));
  app.click("#modal [data-modalclose]");
  edit(app);
  app.$("[data-ndel]").click();
  found.push(...injected(app, "the Delete modal"));
  app.click("#modal [data-modalclose]");
  app.click("[data-menu-toggle]"); app.click("[data-thome]");
  app.$("[data-tremove]").click();
  found.push(...injected(app, "the Remove modal"));
  app.click("#modal [data-modalclose]");
  assert.deepEqual(found, [], "a table's text became markup");
  assert.deepEqual(app.errors, [], "the hostile table threw while rendering");

  // The same table through Import, with a __proto__ key in it.
  const raw = JSON.stringify(t).replace(/^\{/, '{"__proto__":{"pwn":1},');
  const imp = boot({ storage: { "shadows.feature.gm": "on" } });
  const input = imp.$("#file-import");
  const file = new imp.window.File([raw], "x.shadows-table.json", { type: "application/json" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  input.dispatchEvent(new imp.window.Event("change"));
  for (let i = 0; i < 50 && imp.window.eval("S.screen") === "home"; i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(imp.window.eval("S.screen"), "table", "the hostile table didn't open");
  assert.deepEqual(injected(imp, "an imported table"), []);
  assert.equal(({}).pwn, undefined);
  assert.equal(imp.window.eval("({}).pwn"), undefined, "the page's Object.prototype was polluted");
  assert.deepEqual(imp.errors, []);
});

// ── A table's cast is untrusted too (Decisions 174–176, 124) ────────────
test("a hostile cast renders as text in the list, a member's page and the Delete question, and every number comes out a number or blank", () => {
  const t = Engine.newTable(P("tbl.name"));
  const stats = {}; for (const s of D.stats) stats[s.id] = P("stat." + s.id);
  const text = {}; for (const k of ["name", "flavor", "description", "origin", "enemyRole", "motivation", "resources", "line", "ifPushed", "gmNote"]) text[k] = P("cast." + k);
  t.cast = [
    { id: P("cast.id"), ...text, npcRoles: [P("cast.role"), 5, null], tier: P("cast.tier"), status: P("cast.status"),
      block: { stats, authored: { TOL: P("auth.TOL"), WILL: { x: 1 } },
               skills: [{ name: P("skill.name"), total: P("skill.total"), skill: P("skill.id") }, null, 7],
               armor: [P("armor.line"), 5], gear: [P("gear.line")], traits: [{ name: P("trait.name"), text: P("trait.text") }, "x"] },
      created: P("cast.created"), updated: P("cast.updated") },
    null, 5, "x", { name: 7, block: "x", tier: { a: 1 } },
  ];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "cast", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  assert.equal(app.window.eval("S.tsection"), "cast");
  found.push(...injected(app, "the Cast list"));
  assert.ok(app.$$("[data-ccard]").length >= 2, "the hostile cast wasn't drawn");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "the list drew an object as text");
  app.$("[data-copen]").click();
  found.push(...injected(app, "a member's page"));
  edit(app);
  assert.ok(app.$$("[data-cstat]").length > 0);
  for (const el of app.$$("#main input[type=number]")) assert.ok(el.value === "" || Number.isFinite(Number(el.value)), `a number field read ${el.value}`);
  assert.ok(app.$$("[data-cstat]").every(el => el.value === ""), "a payload string became a stat");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "the page drew an object as text");
  app.click("[data-cdel]");
  found.push(...injected(app, "the Delete question"));
  app.click("#modal [data-modalclose]");
  assert.deepEqual(found, [], "a cast member's text became markup");
  assert.deepEqual(app.errors, [], "the hostile cast threw while rendering");
});

test("a cast file with __proto__ keys at every level pollutes nothing on import", async () => {
  const raw = '{"__proto__":{"pwn":1},"meta":{"kind":"shadows-table"},"cast":[{"__proto__":{"pwn":1},"name":"x","block":{"__proto__":{"pwn":1},"stats":{"__proto__":{"pwn":1}},"authored":{"__proto__":{"pwn":1}},"skills":[{"__proto__":{"pwn":1}}],"traits":[{"__proto__":{"pwn":1}}]}}]}';
  const imp = boot({ storage: { "shadows.feature.gm": "on" } });
  const input = imp.$("#file-import");
  const file = new imp.window.File([raw], "x.shadows-table.json", { type: "application/json" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  input.dispatchEvent(new imp.window.Event("change"));
  for (let i = 0; i < 50 && imp.window.eval("S.screen") === "home"; i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(imp.window.eval("S.screen"), "table");
  imp.click('[data-tsec="cast"]');
  imp.$("[data-copen]").click();
  assert.equal(({}).pwn, undefined);
  assert.equal(imp.window.eval("({}).pwn"), undefined, "the page's Object.prototype was polluted");
  assert.deepEqual(imp.errors, []);
});

// ── Interactions and affiliations are untrusted too (Decisions 177–179, 124) ──
test("hostile interactions and affiliations render as text on a member's page, the filtered Cast list and Who knows what, and every kind, date and link comes out valid or blank", () => {
  const t = hostileTable();
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "cast", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  assert.equal(app.window.eval("S.tsection"), "cast");
  found.push(...injected(app, "the Cast list"));
  const aff = app.$("[data-caff]");
  assert.equal(aff.options.length, 2, "the payload wasn't the one affiliation offered");
  aff.value = aff.options[1].value;
  aff.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(app.$$("[data-ccard]").length, 1, "the affiliation filter didn't narrow the list");
  found.push(...injected(app, "the Cast list with an affiliation chosen"));
  app.click('[data-cview="crew"]');
  assert.ok(app.$$(".crew-group").length >= 2, "Who knows what wasn't drawn");
  assert.ok(app.$(".int-line s + .vh"), "a gone name wasn't struck through");
  found.push(...injected(app, "Who knows what"));
  app.click("[data-copen]");
  found.push(...injected(app, "a member's page"));
  assert.ok(app.$$("[data-int]").length >= 2, "the member's interactions weren't drawn");
  app.click("[data-iedit]");
  for (const el of app.$$("[data-idate]")) assert.ok(el.value === "" || /^\d{4}-\d{2}-\d{2}$/.test(el.value), "a date field read " + el.value);
  assert.ok(app.$$("[data-ikind].on").every(b => /\|(shared|learned|helped|wronged|killed|owes|owed|fought)$/.test(b.dataset.ikind)), "a payload kind was pressed");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "a field drew an object as text");
  app.click("[data-idel]");
  found.push(...injected(app, "the Delete question"));
  app.click("#modal [data-modalclose]");
  assert.deepEqual(found, [], "an interaction's or affiliation's text became markup");
  assert.deepEqual(app.errors, [], "the hostile interactions threw while rendering");
});

// ── A pack file is untrusted too (Decisions 180–182, 124) ───────────────
// Every id here is valid, so the records survive the gate and their text is
// what gets drawn; the junk ids and numbers are the engine tests'.
const PK = "PK-ABCD2345";
function hostilePack() {
  const text = tag => P(tag);
  return {
    meta: { kind: "shadows-pack", id: PK, name: text("pk.name"), packSchemaVersion: "0.3", contentVersion: text("pk.version"),
            created: "2026-10-01T10:00:00.000Z", updated: "2026-10-02T10:00:00.000Z" },
    origins: [{ id: "o1", name: text("origin.name"), text: text("origin.text"), modifiers: { BOD: 1, [text("mod.key")]: 2, REF: text("mod.val") } }, null, 5],
    npcRoles: [{ id: "r1", name: text("role.name"), text: text("role.text") }],
    enemyRoles: [{ id: "e1", name: text("enemy.name"), tier: 1, text: text("enemy.text") }],
    tiers: [{ id: 1, name: text("tier.name"), text: text("tier.text"), statGuide: text("tier.stat"), traitGuide: text("tier.trait") }],
    traits: [{ id: "t1", name: text("trait.name"), text: text("gl.text"), kind: text("gl.kind"), origin: "o1" },
             { id: "t2", name: text("gl.name2"), text: text("gl.text2"), kind: "signature", origin: text("gl.origin") }, null, 5],
    entries: [
      { id: "a", kind: "threat", ref: text("ref"), name: text("entry.name"), flavor: text("entry.flavor"), description: text("entry.desc"),
        motivation: text("entry.mot"), resources: text("entry.res"), line: text("entry.line"), ifPushed: text("entry.push"), gmNote: text("entry.gm"),
        origin: "o1", npcRoles: ["r1"], enemyRole: "e1", tier: 1,
        block: { stats: { BOD: 5 }, authored: { TOL: 2 }, skills: [{ name: text("skill.name"), total: 4 }], armor: [text("armor")], gear: [text("gear")],
                 traits: [{ name: text("trait.name"), text: text("trait.text") }] } },
      { id: "b", kind: "npc", ref: text("ref2"), name: text("person.name"), motivation: text("person.mot"), origin: "nowhere", npcRoles: ["r1", "nope"],
        block: { stats: { BOD: "x" }, traits: [{}] } },
    ],
    groups: [{ id: "g", ref: text("group.ref"), name: text("group.name"), origin: "o1", members: [{ entry: "a", count: 2 }, { entry: "zz", count: 9 }],
               situation: text("group.situation"), tactics: text("group.tactics") }],
  };
}

test("a hostile pack renders as text on Home, every Threats view, an entry, a group, its tips, Use and the copy (Decisions 124, 180–182)", () => {
  const key = "shadows.pack.v1." + PK;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { pack: hostilePack(), imported: "2026-10-05T10:00:00.000Z" } } });
  const found = [];
  found.push(...injected(app, "Home"));
  assert.ok(app.$("#main .packs .roster-card"), "the hostile pack isn't on Home");
  app.click("#btn-run-table"); app.$("#tbl-name").value = "Pier"; app.click("#modal [data-nameyes]");
  app.click('[data-tsec="threats"]');
  found.push(...injected(app, "the Threats list"));
  assert.ok(app.$("[data-tentry]"), "the hostile entry isn't listed");
  for (const v of ["npc", "group", "threat"]) {
    app.click(`[data-tview="${v}"]`);
    found.push(...injected(app, `the ${v} view`));
  }
  for (const [sel, i] of [["[data-torigin]", 1], ["[data-trole]", 1], ["[data-tenemy]", 1], ["[data-ttier]", 1]]) {
    const el = app.$(sel);
    assert.equal(el.options.length, 2, sel + " didn't offer the payload as its one choice");
    el.value = el.options[i].value; el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
    found.push(...injected(app, "a filtered list " + sel));
  }
  app.click('[data-tview="group"]');
  app.$("[data-tgroup]").click();
  found.push(...injected(app, "a group's page"));
  assert.match(app.$("#main").textContent, /2× /);
  app.$("[data-tmember]").click();
  found.push(...injected(app, "an entry's page"));
  for (const chip of app.$$('[data-tip="packrec"]')) {
    chip.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
    found.push(...injected(app, "a pack tip"));
  }
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "a field drew an object as text");
  app.click("[data-tuse]");
  found.push(...injected(app, "the copy's page"));
  assert.match(app.$(".cast-from").textContent, /^From /);
  // The builder (Decisions 183–185): the origin and tier match, so the modifiers and guides draw; the picker lists the glossary.
  assert.match(app.$('[data-cmod="BOD"]').textContent, /\+1$/, "the matched origin's modifier didn't draw");
  assert.ok(app.$("[data-cstatguide]") && !app.$("[data-cstatguide]").hidden && !app.$("[data-ctguide]").hidden, "the matched guides didn't draw");
  found.push(...injected(app, "the builder's guidance"));
  app.click("[data-ctpick]");
  assert.equal(app.$$("#modal [data-tpadd]").length, 2);
  found.push(...injected(app, "the trait picker"));
  app.click("#modal [data-tpadd]");
  found.push(...injected(app, "the page after Add"));
  assert.ok(app.$("[data-ctcount]").textContent.length > 0);
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
  app.click("[data-tfrom]");
  found.push(...injected(app, "the entry again, from the copy"));
  app.click("[data-tback]");
  app.click('[data-tsec="cast"]');
  found.push(...injected(app, "the cast list"));
  app.click("[data-menu-toggle]"); app.click("[data-thome]");
  app.click("[data-premove]");
  found.push(...injected(app, "the Remove modal"));
  app.click("#modal [data-modalclose]");
  assert.deepEqual(found, [], "a pack's text became markup");
  assert.deepEqual(app.errors, [], "the hostile pack threw while rendering");
});

test("a pack file with __proto__ keys at every level pollutes nothing on import, and a pack with a payload for an id is refused", async () => {
  const raw = '{"__proto__":{"pwn":1},"meta":{"__proto__":{"pwn":1},"kind":"shadows-pack","id":"PK-ABCD2345"},"entries":[{"__proto__":{"pwn":1},"id":"a","name":"x","block":{"__proto__":{"pwn":1},"stats":{"__proto__":{"pwn":1}}}}],"groups":[{"__proto__":{"pwn":1},"id":"g","members":[{"__proto__":{"pwn":1},"entry":"a"}]}]}';
  const imp = boot({ storage: { "shadows.feature.gm": "on" } });
  const pickFile = async text => {
    const input = imp.$("#file-import");
    const file = new imp.window.File([text], "x.shadows-pack.json", { type: "application/json" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    input.dispatchEvent(new imp.window.Event("change"));
    await new Promise(r => setTimeout(r, 200));
  };
  await pickFile(raw);
  assert.ok(imp.$("#main .packs .roster-card"), "the pack wasn't slotted in");
  assert.equal(({}).pwn, undefined);
  assert.equal(imp.window.eval("({}).pwn"), undefined, "the page's Object.prototype was polluted");
  const bad = JSON.parse(raw); bad.meta.id = P("pk.id");
  await pickFile(JSON.stringify(bad));
  assert.match(imp.$("#undotoast").textContent, /no id/);
  assert.deepEqual(injected(imp, "the refusal"), []);
  assert.deepEqual(imp.errors, []);
});

// ── An encounter is untrusted too (Decisions 188–190, 124) ─────────────
function hostileEncounters() {
  const t = Engine.newTable(P("tbl.name"));
  t.cast = [{ id: "C-ABCDEFGH", name: P("enc.cast") }];
  const cond = (o = {}) => ({ id: "burning", source: P("cond.source"), note: P("cond.note"), rounds: 3, ...o });
  t.encounters = [
    { id: "EN-ABCDEFGH", name: P("enc.name"), status: "running", round: "4", turn: "R-ABCDEFGH", created: P("enc.created"), updated: "2026-10-05T10:00:00.000Z",
      rows: [
        { id: "R-ABCDEFGH", kind: "pc", name: P("row.name"), order: "7", damage: "-5", hp: 0, levels: -3, awareness: "x", last: "yes", out: 1,
          conditions: [cond(), cond(), cond({ id: P("cond.id") }), cond({ id: "injured" }), cond({ id: "injured", location: P("cond.loc") }),
                       cond({ id: "dying", marks: "9", rounds: -1 }), cond({ id: "bleeding", rounds: "x" }), 5, null, "x"] },
        { id: "R-ABCDEFGH", kind: "cast", name: P("row2.name"), cast: { kind: "cast", id: "C-ZZZZZZZZ", name: P("row2.link") }, hp: 30, levels: 6, awareness: 4,
          damage: 1e400, order: 1e400, conditions: "x" },
        { kind: "entry", name: P("row3.name"), from: { kind: "entry", pack: P("pk"), id: "x", name: P("row3.from") },
          block: { stats: { BOD: "8" }, skills: [{ name: P("sk"), total: "5", skill: "awareness" }], traits: [{ name: P("tr"), text: P("tr.text") }] },
          cast: { kind: "cast", id: "C-ABCDEFGH" }, hp: 20, damage: 2.5 },
        { kind: P("kind"), name: 7, cast: { kind: "cast", id: "C-ABCDEFGH" } },
        null, 5, "x", { name: { x: 1 }, conditions: [{ id: "bleeding", rounds: 2 }] },
      ] },
    { id: "EN-ABCDEFGH", name: 5, status: "running", round: -2, turn: "R-NOTHERE", updated: "2026-10-06T10:00:00.000Z", rows: [{ id: "R-ZZZZZZZZ", name: "B" }] },
    { name: P("enc3.name"), status: "running", turn: "R-ZZZZZZZZ", updated: "2026-10-01T10:00:00.000Z", rows: "x" },
    { status: P("status"), rows: [{ name: "C", kind: "pc" }] },
    null, 5, "x",
  ];
  return t;
}

test("a hostile encounter comes out of the gate typed: numbers are numbers or null, one runs, ids are unique, nothing is dropped but junk", () => {
  const m = Engine.migrateTable(hostileEncounters());
  assert.equal(m.encounters.length, 4, "an encounter that is an object was dropped");
  assert.equal(m.encounters.filter(e => e.status === "running").length, 1, "more than one running");
  assert.equal(m.encounters[1].status, "running", "the newest running one should have kept running");
  assert.equal(new Set(m.encounters.map(e => e.id)).size, 4, "an encounter id repeated");
  for (const e of m.encounters) {
    assert.ok(/^EN-[0-9A-HJKMNP-TV-Z]{8}$/.test(e.id));
    assert.equal(typeof e.name, "string"); assert.ok(["planned", "running", "ended"].includes(e.status));
    assert.ok(Number.isSafeInteger(e.round) && e.round >= 0);
    assert.ok(e.turn === null || (e.status === "running" && e.rows.some(r => r.id === e.turn)), "a turn names nothing, or an encounter that isn't running");
    assert.equal(new Set(e.rows.map(r => r.id)).size, e.rows.length, "a row id repeated");
    for (const r of e.rows) {
      assert.ok(["pc", "cast", "entry"].includes(r.kind));
      assert.ok(/^R-[0-9A-HJKMNP-TV-Z]{8}$/.test(r.id));
      for (const k of ["order", "hp", "levels", "awareness"]) assert.ok(r[k] === null || Number.isSafeInteger(r[k]), `${k}: ${r[k]}`);
      assert.ok(Number.isSafeInteger(r.damage) && r.damage >= 0, `damage: ${r.damage}`);
      assert.equal(typeof r.last, "boolean"); assert.equal(typeof r.out, "boolean");
      if (r.kind !== "pc") for (const k of ["hp", "levels", "awareness"]) assert.equal(r[k], null, `${k} on a ${r.kind} row`);
      if (r.kind !== "cast") assert.equal(r.cast, null);
      if (r.kind !== "entry") { assert.equal(r.from, null); assert.equal(r.block, null); }
      for (const c of r.conditions) {
        assert.ok(D.conditions.some(x => x.id === c.id), "a Condition the data doesn't have");
        assert.ok(c.rounds === null || (Number.isSafeInteger(c.rounds) && c.rounds >= 1));
        assert.equal(typeof c.source, "string");
        if (c.id === "dying") assert.ok(c.marks >= 0 && c.marks <= 3, `marks ${c.marks}`);
        if (c.id === "injured") assert.ok(D.bodyLocations.some(l => l.id === c.location), "a location Condition with no valid location");
      }
      assert.equal(new Set(r.conditions.map(c => c.id + "@" + (c.location || ""))).size, r.conditions.length, "a Condition twice");
    }
  }
  const first = m.encounters.find(e => e.name === P("enc.name"));
  const pc = first.rows[0];
  assert.equal(pc.order, 7); assert.equal(pc.damage, 0, "damage -5 → 0"); assert.equal(pc.hp, null); assert.equal(pc.levels, null);
  assert.equal(first.rows[1].hp, null, "hp survived on a cast row");
  assert.equal(first.rows[1].order, null); assert.equal(first.rows[1].damage, 0);
  assert.equal(first.rows[2].cast, null, "a cast link survived on an entry row");
  assert.equal(first.rows[2].damage, 0);
  assert.equal(first.rows[3].kind, "pc");
  assert.equal(first.rows.length, 5, "junk rows weren't the only ones dropped");
  assert.equal(pc.conditions.map(c => c.id).join(), "burning,dying,bleeding");
  assert.equal(pc.conditions.map(c => c.rounds).join(), "3,,");
  assert.equal(pc.conditions[1].marks, 3, "marks 9 → the counter's max");
  // Idempotent: a second pass changes nothing.
  assert.deepEqual(JSON.parse(JSON.stringify(Engine.migrateTable(m))), JSON.parse(JSON.stringify(m)));
});

test("a hostile encounter file with __proto__ keys at every level pollutes nothing", () => {
  const raw = '{"__proto__":{"pwn":1},"meta":{"kind":"shadows-table"},"encounters":[{"__proto__":{"pwn":1},"name":"x","status":"running","rows":[{"__proto__":{"pwn":1},"name":"y","conditions":[{"__proto__":{"pwn":1},"id":"burning","constructor":{"x":1}}],"block":null}],"constructor":{"prototype":{"pwn":2}}}]}';
  const m = Engine.migrateTable(JSON.parse(raw));
  assert.equal(({}).pwn, undefined);
  assert.equal(m.encounters.length, 1);
  assert.equal(m.encounters[0].rows[0].conditions[0].id, "burning");
});

test("hostile encounters render as text on the list, the page, the Reset and Past encounters, and the Add to buttons", () => {
  const t = hostileEncounters();
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  let rolls = 0;   // Q7: a row's rolls line is drawn from the hostile block's skills, as text
  app.$("[data-topen]").click();
  assert.equal(app.window.eval("S.tsection"), "encounters");
  found.push(...injected(app, "the Encounters list"));
  assert.ok(app.$$("[data-enc-open]").length >= 4, "the encounters weren't listed");
  for (const e of app.window.eval("S.table.encounters.map(e => e.id)")) {
    app.window.eval(`S.encOpen = ${JSON.stringify(e)}; renderTable();`);
    for (const d of app.$$("[data-emore] summary")) d.click();
    const open = app.$("[data-econdopen]"); if (open) open.click();
    found.push(...injected(app, "an encounter page"));
    rolls += app.$$(".enc-rolls").length;
    app.window.eval("S.tsection = 'threats'; renderTable();");
    found.push(...injected(app, "Threats with an encounter open"));
    app.window.eval("S.tsection = 'encounters'; renderTable();");
  }
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "an object was drawn as text");
  assert.equal(app.window.eval("({}).pwn"), undefined, "the page's Object.prototype was polluted");
  assert.ok(rolls >= 1, "the hostile entry row's skill drew no rolls line");
  assert.deepEqual(found, [], "an encounter's text became markup");
  assert.deepEqual(app.errors, [], "the hostile encounter threw while rendering");
});

// ── The hit's numbers are untrusted too (Decision 191, 124) ────────────
test("a hostile row's Massive levels and armor wear come out numbers, a PC row's wear is checked as an NPC's, and an armor line of markup matches nothing", () => {
  const t = Engine.newTable(P("tbl.name"));
  const row = (kind, o) => ({ kind, name: P("row." + kind), hp: 30, levels: 6, ...o });
  const bad = [["x", "x", "yes"], [-3, -3, 1], ["1e400", "1e400", {}], [{ x: 1 }, { x: 1 }, []], [1e400, 1e400, "true"], ["4", "2", true]];
  t.encounters = [{ id: "EN-ABCDEFGH", name: "e", status: "planned", rows: [
    ...bad.map(([m, a, s]) => row("pc", { massive: m, armorLoss: a, scrapped: s })),
    ...bad.map(([m, a, s]) => row("entry", { massive: m, armorLoss: a, scrapped: s, block: { stats: { BOD: 4 }, armor: [P("armor.line")] } })),
    row("entry", { massive: 99, armorLoss: 99, scrapped: true, armorId: "leather-jacket", block: { stats: { BOD: 4 }, armor: ["Leather Jacket (PROT 1d4, RES +2, INT 10)"] } }),
  ] }];
  const m = Engine.migrateTable(t), rows = m.encounters[0].rows;
  for (const r of rows) {
    assert.ok(Number.isSafeInteger(r.massive) && r.massive >= 0, `massive ${r.massive}`);
    assert.ok(Number.isSafeInteger(r.armorLoss) && r.armorLoss >= 0, `armorLoss ${r.armorLoss}`);
    assert.equal(typeof r.scrapped, "boolean");
  }
  const pcs = rows.filter(r => r.kind === "pc"), npcs = rows.filter(r => r.kind === "entry");
  assert.equal(JSON.stringify(pcs.map(r => [r.armorLoss, r.scrapped])), JSON.stringify([[0, false], [0, false], [0, false], [0, false], [0, false], [2, true]]), "a PC row's wear is checked as an NPC's (Decision 257)");
  assert.equal(JSON.stringify(pcs.map(r => r.massive)), "[0,0,0,0,0,4]", "a PC row keeps its Massive levels");
  assert.equal(JSON.stringify(npcs.slice(0, 6).map(r => r.massive)), "[0,0,0,0,0,4]");
  assert.equal(JSON.stringify(npcs.slice(0, 6).map(r => r.armorLoss)), "[0,0,0,0,0,2]");
  assert.equal(JSON.stringify(npcs.slice(0, 6).map(r => r.scrapped)), "[false,false,false,false,false,true]");
  // BOD 4, Massive 99: it opens, reads every level gone, and a hit still resolves.
  const view = Engine.encounterView(m, m.encounters[0].id, []).rows.find(v => v.row === npcs[6]);
  assert.equal(view.health.levelsLeft, 0); assert.equal(view.health.gone, 4); assert.equal(view.armor.integrity, 0);
  assert.equal(view.armor.compromised, true);
  assert.equal(Engine.resolveEncounterHit(m, m.encounters[0].id, npcs[6].id, { damage: 5, damageType: "blade" }).ok, true);
  // The markup armor line matches no piece: it is text, and stops nothing.
  const bare = Engine.encounterView(m, m.encounters[0].id, []).rows.find(v => v.row === npcs[0]);
  assert.equal(bare.armor.piece, null); assert.equal(bare.armor.line, P("armor.line"));
  assert.deepEqual(JSON.parse(JSON.stringify(Engine.migrateTable(m))), JSON.parse(JSON.stringify(m)));
});

test("a hostile row's armorId is an id string or null, on a PC row as on an NPC's", () => {
  const t = Engine.newTable("T");
  const ids = [{ x: 1 }, 5, ["leather-jacket"], P("armor.id"), "<img src=x onerror=1>", "a b", "", null, true, "x".repeat(80), "leather-jacket"];
  t.encounters = [{ id: "EN-ABCDEFGH", name: "e", status: "planned", rows: [
    ...ids.map(a => ({ kind: "entry", name: "n", armorId: a, block: { stats: { BOD: 4 } } })),
    ...ids.map(a => ({ kind: "pc", name: "p", armorId: a })),
  ] }];
  const rows = Engine.migrateTable(t).encounters[0].rows;
  const npcs = rows.filter(r => r.kind === "entry"), pcs = rows.filter(r => r.kind === "pc");
  assert.equal(JSON.stringify(npcs.map(r => r.armorId)), JSON.stringify([null, null, null, null, null, null, null, null, null, null, "leather-jacket"]));
  assert.equal(JSON.stringify(pcs.map(r => r.armorId)), JSON.stringify(npcs.map(r => r.armorId)), "a PC row's armorId is checked as an NPC's (Decision 257)");
});

// ── What an entry row was kept as is untrusted too (Decision 193, 124) ──
test("a hostile row's kept comes out a link on an entry row or null, and a kept name of markup renders as text", () => {
  const t = Engine.newTable(P("tbl.name"));
  const link = { kind: "cast", id: "C-ABCDEFGH", name: P("kept.name") };
  const bad = ["x", 5, [], { kind: "cast", id: "bad id" }, { kind: "pc", id: "C-ABCDEFGH" }, null, undefined, true];
  const row = (kind, kept) => ({ kind, name: P("row." + kind), block: kind === "entry" ? { stats: { BOD: 4 } } : null, kept });
  t.encounters = [{ id: "EN-ABCDEFGH", name: "e", status: "ended", rows: [
    ...bad.map(k => row("entry", k)), row("entry", link), row("pc", link), { ...row("cast", link), cast: { kind: "cast", id: "C-ZZZZZZZZ", name: "Gone" } }, row("pc", bad[3]),
  ] }];
  t.interactions = [{ kind: "fought", text: P("line.text"), cast: [], crew: [P("line.crew")] }, { kind: "fought!", text: "x" }];
  const m = Engine.migrateTable(t), rows = m.encounters[0].rows;
  assert.equal(JSON.stringify(rows.slice(0, 8).map(r => r.kept)), JSON.stringify(Array(8).fill(null)), "a bad kept was kept");
  assert.equal(JSON.stringify(rows[8].kept), JSON.stringify(link), "a good link on an entry row survives, name and all");
  assert.equal(JSON.stringify(rows.slice(9).map(r => r.kept)), "[null,null,null]", "a PC or cast row was kept as someone");
  assert.equal(m.interactions[0].kind, "fought"); assert.equal(m.interactions[1].kind, null);
  const key = "shadows.table.v1." + m.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: m, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.window.eval(`S.tsection = 'encounters'; S.encOpen = ${JSON.stringify(m.encounters[0].id)}; renderTable();`);
  const found = injected(app, "Past encounters with a kept row");
  assert.match(app.$("#main").textContent, /Kept as/);
  assert.ok(app.$("#main .enc-kept s"), "a removed member's name wasn't struck through");
  assert.deepEqual(found, [], "a kept name became markup");
  assert.deepEqual(app.errors, []);
});

test("a hostile table's wrap-up renders as text, and its fields come out as text", () => {
  const t = hostileEncounters();
  const m = Engine.migrateTable(t);
  m.encounters.forEach(e => { e.status = "running"; });
  const key = "shadows.table.v1." + m.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: m, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  const found = [];
  for (const e of app.window.eval("S.table.encounters.filter(e => e.status === 'running').map(e => e.id)")) {
    app.window.eval(`S.encOpen = ${JSON.stringify(e)}; renderTable();`);
    const end = app.$("[data-enc-end]"); if (!end) continue;
    end.click();
    for (const k of app.$$("[data-ew-keep]")) { k.checked = true; k.dispatchEvent(new app.window.Event("change", { bubbles: true })); }
    found.push(...injected(app, "a wrap-up"));
  }
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
  assert.deepEqual(found, [], "the wrap-up drew markup");
  assert.deepEqual(app.errors, []);
});

test("a cast row with no link, a null link or a bad id renders running, ended and in the wrap-up, with no error", () => {
  const t = Engine.newTable(P("tbl.name"));
  const row = (cast, o = {}) => ({ kind: "cast", name: P("row.name"), cast, ...o });
  const rows = [row(undefined), row(null), row({ kind: "cast", id: "bad id" }), row({ kind: "cast", id: "C-ZZZZZZZZ", name: P("gone.name") })];
  t.encounters = [{ id: "EN-AAAAAAAA", name: "r", status: "running", round: 1, rows: JSON.parse(JSON.stringify(rows)) },
                  { id: "EN-BBBBBBBB", name: "e", status: "ended", rows }];
  const m = Engine.migrateTable(t);
  m.encounters[0].turn = m.encounters[0].rows[0].id;
  const key = "shadows.table.v1." + m.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: m, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  const found = [];
  for (const id of ["EN-AAAAAAAA", "EN-BBBBBBBB"]) {
    app.window.eval(`S.tsection = 'encounters'; S.encOpen = ${JSON.stringify(id)}; renderTable();`);
    assert.ok(app.$$("[data-erow]").length >= 4, "the rows weren't drawn");
    found.push(...injected(app, "an encounter with linkless cast rows"));
  }
  app.window.eval(`S.encOpen = "EN-AAAAAAAA"; renderTable();`);
  app.$("[data-enc-end]").click();
  assert.ok(app.$("[data-ew-h]"), "the wrap-up didn't open");
  found.push(...injected(app, "the wrap-up"));
  assert.deepEqual(found, []);
  assert.deepEqual(app.errors, [], "a linkless cast row threw");
});

// ── Sessions and threads are untrusted too (Decisions 203–204, 124) ─────
function hostileSessionsTable() {
  const t = Engine.newTable(P("tbl.name"));
  const dup = "SE-AAAAAAAA";
  t.cast = [{ id: "C-AAAAAAAA", name: P("cast.name") }];
  t.sessions = [
    { id: dup, number: "1", date: "2026-10-01", present: [P("present"), 5, null], hours: 3.5,
      journal: { happened: P("j.happened"), fallout: P("j.fallout"), threads: P("j.threads"), impact: P("j.impact"), reflection: P("j.reflection"), seed: P("j.seed") } },
    { id: dup, number: -1, date: "2026-02-30", present: "x", hours: "4", journal: "a string" },
    { id: P("session.id"), number: 1.5, date: P("session.date"), present: [], hours: 0.3, journal: [P("j.array")] },
    { id: "SE-BBBBBBBB", number: {}, hours: 25, journal: { happened: { x: 1 } } },
    { id: "SE-CCCCCCCC", number: 7, hours: "x" }, null, 5, "x",
  ];
  t.threads = [
    { id: "TH-AAAAAAAA", title: P("th.title"), notes: P("th.notes"), status: "bogus", current: "true", opened: P("th.opened"), closed: dup },
    { id: "TH-BBBBBBBB", title: "second", status: "open", current: true, opened: dup, closed: dup },
    { id: "TH-CCCCCCCC", title: "third", status: "open", current: true },
    { id: "TH-DDDDDDDD", title: "resolved", status: "resolved", current: true, closed: "SE-NOBODY00", opened: "SE-NOBODY00" },
    { id: "TH-DDDDDDDD", title: P("th.dup"), status: P("th.status") }, null, 5, "x",
  ];
  t.interactions = [
    { id: "I-AAAAAAAA", kind: "shared", text: P("int.text"), date: "2026-10-01", cast: [{ kind: "cast", id: "C-AAAAAAAA" }], session: "SE-NOBODY00" },
    { id: "I-BBBBBBBB", kind: "shared", text: "b", session: 5 },
    { id: "I-CCCCCCCC", kind: "shared", text: "c", session: { x: 1 } },
    { id: "I-DDDDDDDD", kind: "shared", text: "d", session: dup, cast: [{ kind: "cast", id: "C-AAAAAAAA" }] },
  ];
  return t;
}

test("a hostile table's sessions and threads come out of the gate typed: ids unique, numbers numbers, links null, one current", () => {
  const J = x => JSON.parse(JSON.stringify(x));
  const m = Engine.migrateTable(hostileSessionsTable());
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  const ids = m.sessions.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, "session ids repeat");
  assert.ok(ids.every(id => /^SE-[0-9A-HJKMNP-TV-Z]{8}$/.test(id)));
  assert.equal(m.sessions.length, 5, "only junk is dropped");
  const by = n => m.sessions.filter(s => s.number === n);
  assert.deepEqual(J(m.sessions.map(s => s.number)), [1, null, null, null, 7], "\"1\" is 1; -1, 1.5 and {} are nothing");
  assert.deepEqual(J(m.sessions.map(s => s.hours)), [3.5, null, null, null, null], "\"4\", 0.3, 25 and \"x\" are nothing");
  assert.deepEqual(J(m.sessions.map(s => s.date)), ["2026-10-01", null, null, null, null]);
  assert.deepEqual(J(m.sessions[0].present), [P("present")], "a number is not a name");
  assert.deepEqual(J(m.sessions[1].present), ["x"]);
  for (const s of m.sessions) {
    assert.deepEqual(J(Object.keys(s.journal).sort()), ["fallout", "happened", "impact", "reflection", "seed", "threads"]);
    assert.ok(Object.values(s.journal).every(v => typeof v === "string"));
  }
  assert.ok(by(1).length === 1);
  const th = m.threads;
  assert.equal(new Set(th.map(h => h.id)).size, th.length, "thread ids repeat");
  assert.ok(th.every(h => ["open", "resolved", "dropped"].includes(h.status)), "a bad status reads open");
  assert.equal(th[0].status, "open");
  assert.equal(th[0].current, false, "current: \"true\" is not true");
  assert.equal(th.filter(h => h.current).length, 1, "at most one current");
  assert.equal(th[1].current, true, "the first of two currents is kept");
  assert.equal(th[2].current, false);
  assert.equal(th[3].current, false, "a resolved thread is never current");
  assert.deepEqual(J(th.map(h => h.opened)), [null, ids[0], null, null, null]);
  assert.deepEqual(J(th.map(h => h.closed)), [null, null, null, null, null], "closed on an open thread, or on nobody, is null");
  assert.deepEqual(J(m.interactions.map(x => x.session)), [null, null, null, ids[0]]);
  assert.ok(th.every(h => typeof h.title === "string" && typeof h.notes === "string"));
});

test("a hostile table's Sessions tab, Next session, a session's page and a thread's More render as text, with no error", () => {
  const t = hostileSessionsTable();
  const m = Engine.migrateTable(t);
  // Give Next session something to say: the current thread is the second; last session is the highest number.
  m.sessions.find(s => s.number === 7).journal.seed = P("seed");
  m.interactions[3].session = m.sessions.find(s => s.number === 7).id;
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "sessions", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  assert.equal(app.window.eval("S.tsection"), "sessions");
  const found = [];
  found.push(...injected(app, "the Sessions tab"));
  assert.ok(app.$$("[data-sopen]").length >= 5, "the sessions weren't drawn");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
  // Every thread's More, and the Closed fold.
  for (const d of app.$$("[data-thmore],[data-thshut]")) d.open = true;
  found.push(...injected(app, "the Threads rows"));
  for (const b of app.$$("[data-sopen].sess-open")) {
    b.click();
    found.push(...injected(app, "a session's page"));
    assert.ok(app.$("[data-sback]"), "a session's page didn't open");
    assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
    app.$("[data-sback]").click();
  }
  assert.deepEqual(found, [], "a table's sessions or threads became markup");
  assert.deepEqual(app.errors, [], "the hostile sessions threw while rendering");
});

test("a table opens on Sessions when its session, thread or interaction links name nothing, and a session page with a stray journal draws", () => {
  const t = Engine.newTable("x");
  t.sessions = [{ id: "SE-AAAAAAAA", number: 1, journal: "junk" }];
  t.threads = [{ id: "TH-AAAAAAAA", title: "t", opened: "SE-GONE0000", closed: "SE-GONE0000", status: "resolved" }];
  t.interactions = [{ id: "I-AAAAAAAA", kind: "shared", text: "x", session: "SE-GONE0000", cast: [{ kind: "cast", id: "C-ZZZZZZZZ", name: P("gone") }] }];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "sessions", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.$(".sess-open").click();
  assert.deepEqual(injected(app, "the page, read"), []);
  edit(app);
  assert.ok(app.$("[data-sj=happened]"));
  assert.deepEqual(injected(app, "the page"), []);
  assert.deepEqual(app.errors, []);
});

// ── The award log is untrusted too (Decisions 205–206, 124) ─────────────
function hostileCloseTable() {
  const t = Engine.newTable(P("tbl.name"));
  const L = (o) => ({ name: "n", present: true, ip: 5, milestone: true, credits: 1, tier: null, note: "", ...o });
  const mk = (id, number, close) => ({ id, number, date: "2026-10-0" + number, present: ["Wren", P("present")], hours: 3.5, journal: {}, close });
  t.sessions = [
    mk("SE-AAAAAAAA", 1, { at: "2026-10-01T20:00:00.000Z", lines: [
      L({ name: "Wren", note: P("note"), credits: -5 }), L({ name: " wren " }), L({ name: "   " }), L({ name: P("name") }),
      L({ name: "ip1", ip: -1 }), L({ name: "ip2", ip: 1.5 }), L({ name: "ip3", ip: "7" }), L({ name: "ip4", ip: {} }),
      L({ name: "ms1", milestone: "true" }), L({ name: "ms2", present: false, milestone: true }),
      L({ name: "t1", present: false, tier: "mythic" }), L({ name: "t2", present: true, tier: "expert" }), L({ name: "t3", present: false, tier: "competent", credits: 9 }),
      null, 5, "x", [],
    ], jobs: [
      // Decision 302: markup in a title and a name; a job on an away name, a bad ending, a bad share or no crew.
      { title: P("job.title"), thread: P("job.thread"), outcome: "done", tier: "skilled", pay: 900, crew: [{ name: "Wren", share: 300 }, { name: P("name"), share: P("share") }, { name: "t3", share: 5 }] },
      { title: "x", outcome: P("job.outcome"), crew: [{ name: "Wren" }] }, { title: P("job.nocrew"), outcome: "done", crew: [{ name: "t3" }] },
      { title: "walk", outcome: "walked", pay: 50, crew: [{ name: "Wren", share: 50 }] }, null, 5, "x", [],
    ] }),
    mk("SE-BBBBBBBB", 2, "a string"),
    mk("SE-CCCCCCCC", 3, ["x"]),
    mk("SE-DDDDDDDD", 4, { lines: "x" }),
    mk("SE-EEEEEEEE", 5, { at: P("at"), lines: [null, 5] }),
    mk("SE-FFFFFFFF", 6, null),
  ];
  return t;
}

test("a hostile award log comes out of the gate typed: bad lines dropped, numbers whole or null, no stray Milestone or tier", () => {
  const J = x => JSON.parse(JSON.stringify(x));
  const m = Engine.migrateTable(hostileCloseTable());
  const by = n => m.sessions.find(s => s.number === n);
  const l = Object.fromEntries(by(1).close.lines.map(x => [x.name, x]));
  assert.deepEqual(Object.keys(l), ["Wren", P("name"), "ip1", "ip2", "ip3", "ip4", "ms1", "ms2", "t1", "t2", "t3"], "blank, repeated and non-object lines are dropped");
  assert.equal(l.Wren.credits, null, "negative Çredits are nothing");
  assert.equal(by(1).close.at, "2026-10-01T20:00:00.000Z");
  assert.deepEqual([l.ip1.ip, l.ip2.ip, l.ip3.ip, l.ip4.ip], [null, null, 7, null]);
  assert.equal(l.ms1.milestone, false, '"true" is not true');
  assert.equal(l.ms2.milestone, false, "an absent line has no Milestone Point");
  assert.equal(l.t1.tier, null, "an unknown tier is nothing");
  assert.equal(l.t2.tier, null, "a present line has no tier");
  assert.equal(l.t3.tier, "competent");
  assert.deepEqual(J(by(1).close.jobs.map(j => [j.title, j.thread, j.outcome, j.pay, j.crew])),
    [[P("job.title"), null, "done", 900, [{ name: "Wren", share: 300 }, { name: P("name"), share: null }]], ["walk", null, "walked", null, [{ name: "Wren", share: null }]]],
    "a hostile job keeps only what makes sense: present names, whole shares, no pay on a walk-out");
  assert.deepEqual(J(by(5).close.jobs), [], "a log with no jobs reads none");
  assert.deepEqual(J([by(2).close, by(3).close, by(4).close, by(6).close]), [null, null, null, null]);
  assert.deepEqual(J(by(5).close.lines), [], "written, and said nothing");
  assert.equal(by(5).close.at, null, "an unreadable stamp is nothing");
  assert.deepEqual(J(Engine.migrateTable(m)), J(m), "the gate is idempotent");
  for (const s of m.sessions) Engine.closeOutDraft(m, s.id);
  Engine.awardTotals(m);
});

test("a hostile award log and the close-out sheet render as text, with no error", () => {
  const t = hostileCloseTable();
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "sessions", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  const found = [];
  found.push(...injected(app, "the Sessions tab"));
  for (const b of app.$$(".sess-open")) {
    b.click();
    found.push(...injected(app, "a session's page with its log"));
    const redo = app.$("[data-co-redo]");
    if (redo) { redo.click(); app.click("#modal [data-askyes]"); } else app.$("[data-co-open]").click();
    assert.ok(app.$("[data-co-write]"), "the close-out sheet didn't open");
    found.push(...injected(app, "the close-out sheet"));
    assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
    // U2: Write ends on a page of its own (the award log as markup again), and Done returns to the session page.
    app.$("[data-co-write]").click();
    if (app.$("[data-coend-h]")) {
      found.push(...injected(app, "the close-out's end"));
      assert.ok(!app.$("#main").innerHTML.includes("[object Object]"));
      app.$("[data-coend-done]").click();
      app.$("[data-sback]").click();
      continue;
    }
    app.$("[data-co-back]").click();
    app.$("[data-sback]").click();
  }
  assert.deepEqual(found, [], "an award log became markup");
  assert.deepEqual(app.errors, [], "the hostile award log threw while rendering");
});

test("a hostile pack renders as text on the Reference, drawn and searched (Decision 207)", () => {
  const key = "shadows.pack.v1." + PK;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { pack: hostilePack(), imported: "2026-10-05T10:00:00.000Z" } } });
  app.click("#btn-run-table"); app.$("#tbl-name").value = "Pier"; app.click("#modal [data-nameyes]");
  app.click('[data-tsec="reference"]');
  assert.ok(app.$("#gr-codex").parentElement.textContent.includes("<i data-pwn="), "the payload didn't show as text");
  const found = injected(app, "the Reference");
  const q = app.$("[data-jumpfilter]");
  q.value = "<i data-pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.ok(app.$("#gr-codex"), "the payload wasn't found by the search");
  found.push(...injected(app, "a Reference search"));
  assert.equal(app.$("#main img"), null);
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "a field drew an object as text");
  assert.deepEqual(found, [], "a pack's text became markup");
  assert.deepEqual(app.errors, []);
});

// ── Find and Jot read untrusted text (Decision 208, 124) ──────────────────
test("a hostile table's Find results and Jot line show its text as text; a note's hostile session reads null", () => {
  const cond = D.conditions.find(c => !c.location && !c.counter).id;
  const t = Engine.migrateTable({
    meta: { kind: "shadows-table", id: Engine.newTable().meta.id, name: P("tbl"), tableSchemaVersion: "0.10" },
    cast: [{ id: "C-AAAAAAAA", name: P("c.name"), flavor: P("c.flavor"), block: { traits: [{ name: P("c.tname"), text: P("c.ttext") }], gear: [P("c.gear")] } }],
    sessions: [{ id: "SE-AAAAAAAA", number: 1, present: [P("s.present")], journal: { happened: P("s.happened"), seed: P("s.seed") },
      close: { lines: [{ name: P("s.close"), note: P("s.closenote"), present: true }] } }],
    interactions: [{ id: "I-AAAAAAAA", kind: "shared", text: P("i.text"), crew: [P("i.crew")], cast: [{ kind: "cast", id: "C-ZZZZZZZZ", name: P("i.gone") }] }],
    threads: [{ id: "TH-AAAAAAAA", title: P("th.title"), notes: P("th.notes") }],
    notes: [{ id: "N-AAAAAAAA", title: P("n.title"), text: P("n.text"), session: "SE-AAAAAAAA" },
      { id: "N-BBBBBBBB", title: "x", session: "__proto__" }, { id: "N-CCCCCCCC", title: "y", session: { x: 1 } }],
    encounters: [{ id: "EN-AAAAAAAA", name: P("e.name"), status: "planned", rows: [{ id: "R-AAAAAAAA", kind: "pc", name: P("e.row"), conditions: [{ id: cond, source: P("e.source"), note: P("e.note") }] }] }],
  });
  assert.deepEqual([t.notes[1].session, t.notes[2].session], [null, null]);
  assert.equal(t.notes[0].session, "SE-AAAAAAAA");
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "sessions", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.click("[data-tfind]");
  const q = app.$("[data-findq]");
  q.value = "pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  const kinds = new Set(app.$$("#modal [data-fkind]").map(b => b.dataset.fkind));
  assert.deepEqual([...kinds].sort(), ["cast", "encounter", "interaction", "note", "session", "thread"]);
  assert.deepEqual(injected(app, "Find"), [], "a result became markup");
  assert.equal(app.$$("#modal i, #modal img, #main i[data-pwn]").length, 0);
  assert.ok(app.$("#modal").textContent.includes("data-pwn"), "the text is shown as text");
  for (const b of app.$$("#modal [data-fkind]")) { // every hit opens without error
    const kind = b.dataset.fkind, id = b.dataset.fid;
    b.click();
    assert.deepEqual(injected(app, `a ${kind} hit opened`), []);
    app.click("[data-tfind]");
  }
  app.click("#modal [data-modalclose]");
  app.click("[data-tjot]");
  assert.deepEqual(injected(app, "Jot"), []);
  assert.deepEqual(app.errors, []);
});

// ── Sides are untrusted too (Decision 210, 124) ────────────────────────
test("a side named markup, and a row named the same on it, render as text in waves; a hostile by, sides, side and ally read their defaults", () => {
  const t = Engine.migrateTable({
    meta: { kind: "shadows-table", id: Engine.newTable().meta.id, name: "T", tableSchemaVersion: "0.11" },
    cast: [{ id: "C-AAAAAAAA", name: P("c"), ally: "yes" }, { id: "C-BBBBBBBB", name: "B", ally: { x: 1 } }],
    encounters: [{ id: "EN-AAAAAAAA", name: "E", status: "planned", by: "wave",
      sides: [{ id: "SD-AAAAAAAA", name: P("side") }, { id: "__proto__", name: P("proto") }, { id: "SD-BBBBBBBB", name: { x: 1 } }, null, 7],
      rows: [{ id: "R-AAAAAAAA", kind: "pc", name: P("row"), side: "SD-AAAAAAAA", order: 5 },
             { id: "R-BBBBBBBB", kind: "pc", name: "x", side: { a: 1 } }, { id: "R-CCCCCCCC", kind: "pc", name: "y", side: "enemy" }] }],
  });
  assert.equal(JSON.stringify(t.cast.map(n => n.ally)), JSON.stringify([false, false]));
  const e = t.encounters[0];
  assert.equal(e.by, "wave");
  assert.equal(JSON.stringify(e.sides.map(s => s.id)), JSON.stringify(["crew", "SD-AAAAAAAA", "SD-BBBBBBBB"]));
  assert.equal(e.sides[2].name, "");
  assert.equal(JSON.stringify(e.rows.map(r => r.side)), JSON.stringify(["SD-AAAAAAAA", "crew", "crew"]));
  assert.equal(Engine.migrateTable({ encounters: [{ by: { x: 1 } }] }).encounters[0].by, "person");
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.window.eval(`S.encOpen = "EN-AAAAAAAA"; renderTable();`);
  for (const d of app.$$("[data-emore] summary")) d.click();
  const found = injected(app, "a wave encounter");
  assert.ok(app.$("#main").textContent.includes("data-pwn"), "the payload didn't show as text");
  assert.ok(app.$$("[data-eside] option").some(o => o.textContent.includes("data-pwn")), "the Side select didn't carry the name as text");
  assert.equal(app.$("#main img"), null);
  assert.deepEqual(found, [], "a side's text became markup");
  assert.deepEqual(app.errors, []);
});

test("261: a side's roll is read as a whole number or none, the crew's included; a hostile wave file opens", () => {
  const hostile = [["14", 14], [-3, -3], [1e309, null], ["1e3", null], [{}, null], [[], null], [true, null]];
  const mk = roll => Engine.migrateTable({
    meta: { kind: "shadows-table", id: Engine.newTable().meta.id, name: "T", tableSchemaVersion: "0.23" },
    encounters: [{ id: "EN-AAAAAAAA", name: "E", status: "planned", by: "wave",
      sides: [{ id: "crew", name: "", roll }, { id: "SD-AAAAAAAA", name: "", roll }], rows: [] }] }).encounters[0];
  for (const [raw, want] of hostile) {
    const e = mk(raw);
    assert.equal(e.sides[0].roll, want, "the crew: " + JSON.stringify(raw));
    assert.equal(e.sides[1].roll, want, "another side: " + JSON.stringify(raw));
  }
  const old = Engine.migrateTable({ meta: { kind: "shadows-table", id: Engine.newTable().meta.id, name: "T", tableSchemaVersion: "0.18" },
    encounters: [{ id: "EN-AAAAAAAA", name: "E", status: "running", by: "wave", acted: "junk", turn: 5, rows: "junk", sides: 4 }] });
  assert.equal(old.encounters[0].sides.length, 2);
  assert.ok(old.encounters[0].sides.every(s => s.roll === null));
});

// ── Adding to a fight draws names as text (Decision 211, 124) ──────────────
test("a hostile encounter, entry and group name render as text on the Add to buttons, their aria-labels and the Codex search (Decision 211)", () => {
  const key = "shadows.pack.v1." + PK;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { pack: hostilePack(), imported: "2026-10-05T10:00:00.000Z" } } });
  app.click("#btn-run-table"); app.$("#tbl-name").value = "Pier"; app.click("#modal [data-nameyes]");
  app.window.eval(`Engine.addEncounter(S.table, { name: ${JSON.stringify(P("enc.name"))} });`);
  app.click('[data-tsec="threats"]');
  const found = injected(app, "the Threats cards");
  const btn = app.$("[data-tcardenc]");
  assert.ok(btn.textContent.includes("<i data-pwn=\"enc.name\">"), "the encounter's name wasn't text on the card");
  assert.ok(btn.getAttribute("aria-label").includes("data-pwn"), "the aria-label lost the name");
  app.click('[data-tview="group"]');
  found.push(...injected(app, "the group cards"));
  assert.ok(app.$("[data-tcardgrp]").getAttribute("aria-label").includes("data-pwn"));
  app.click('[data-tsec="encounters"]'); app.click("[data-enc-open]");
  app.click("[data-enc-codex]");
  const q = app.$("[data-enc-codexq]"); q.value = "<i data-pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.ok(app.$$("[data-enc-addcodex]").length >= 2, "the hostile entry and group weren't found");
  found.push(...injected(app, "the Codex search"));
  assert.equal(app.$("#main img"), null);
  assert.deepEqual(found, [], "a name became markup");
  assert.deepEqual(app.errors, []);
});

// ── A table's trail is untrusted too (Decision 212, 124) ───────────────────
test("a table file's trail draws its labels as text, drops every crafted entry, and Undo writes only inside the table", () => {
  const id = Engine.newTable().meta.id;
  const good = { seq: 1, date: "2026-10-10T12:00:00.000Z", label: P("audit"), patch: [{ path: ["cast", 0, "name"], type: "scalar", before: "Before" }] };
  const crafted = [
    ["__proto__", "polluted"], ["meta", "id"], ["meta", "tableSchemaVersion"], ["audit", 0, "label"], ["evil"], ["constructor", "prototype", "polluted"],
  ].map((path, i) => ({ seq: 10 + i, date: null, label: `crafted ${i}`, patch: [{ path, type: "scalar", before: "PWNED" }] }));
  const t = Engine.migrateTable({
    meta: { kind: "shadows-table", id, name: "T", tableSchemaVersion: "0.23" },
    cast: [{ id: "C-AAAAAAAA", name: "After" }],
    audit: [...crafted, good],
  });
  assert.equal(JSON.stringify(t.audit.map(e => e.seq)), JSON.stringify([1]), "a crafted entry survived the gate");
  const key = "shadows.table.v1." + id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "cast", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.click("[data-menu-toggle]"); app.click("[data-tactivity]");
  assert.ok(app.$("#modal").textContent.includes("data-pwn"), "the label didn't show as text");
  const found = injected(app, "Activity");
  assert.equal(app.$("#modal img"), null);
  assert.deepEqual(found, [], "a label became markup");
  app.click("#modal [data-act-undo]");
  assert.equal(app.window.eval("S.table.cast[0].name"), "Before");
  assert.equal(app.window.eval("S.table.meta.id"), id);
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.$("img"), null);
  assert.deepEqual(app.errors, []);
});

test("Decision 216: powerIpe naming another Bloodline's or a nonexistent power holds nothing, and boughtWithCp is a strict true", () => {
  const c = Engine.newCharacter();
  c.identity.archetype = "vampire"; c.archetypeChoices.specialization = ["strigoi"];
  c.creation.powerLevel = D.powerLevels[0].id; c.creation.locked = true;
  c.progression.powerIpe = { "hels-dread": 2, "no-such-power": 5, [P("pw.id")]: 1, "constructor": 3, "__proto__": 4 };
  const m = Engine.migrate(JSON.parse(JSON.stringify(c)));
  let ranks;
  assert.doesNotThrow(() => { ranks = Engine.powerRanks(m); });
  for (const id of ["hels-dread", "no-such-power", P("pw.id")]) assert.equal(ranks.some(p => p.id === id && !p.learn), false, id);
  for (const p of Engine.archetypePowers(m)) assert.ok(Number.isInteger(p.rank), `${p.id} rank ${p.rank}`);
  for (const v of ["yes", "true", 1, {}, [], null]) {
    const w = Engine.migrate({ powers: [{ id: "pw-ZZZZZZZZ", name: "X", boughtWithCp: v }] });
    assert.equal(w.powers[0].boughtWithCp, false, JSON.stringify(v));
    assert.equal(Engine.cp(Object.assign(w, { creation: Object.assign(w.creation, { powerLevel: D.powerLevels[0].id }) })).spent, 0, "a junk mark cost CP");
  }
});

const same = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);
test("P12b 10: migrate keeps the house rule, a running training and a landed entry's fields, and nothing else", () => {
  const mk = patch => { const c = Engine.newCharacter(); patch(c); return Engine.migrate(JSON.parse(JSON.stringify(c))); };
  assert.equal(Engine.newCharacter().meta.schemaVersion, "0.51");
  assert.equal(mk(c => { c.houseRules.training = true; }).houseRules.training, true, "true survives");
  for (const junk of ["yes", 1, "true", {}, [], null])
    assert.equal(mk(c => { c.houseRules.training = junk; }).houseRules.training, false, `houseRules.training ${JSON.stringify(junk)}`);
  same(Object.keys(mk(c => { c.houseRules = { training: true, extra: 1, keepDamagePastZero: true }; }).houseRules).sort(), ["keepDamagePastZero", "training"]);
  // A running training: an exact shape, or nothing.
  const good = { skill: "handguns", mp: 9, credits: 250, date: "2026-10-16T00:00:00.000Z" };
  same(mk(c => { c.progression.training = good; }).progression.training, good);
  for (const bad of [{ ...good, skill: {} }, { ...good, mp: "x" }, { ...good, mp: -1 }, { ...good, mp: 1.5 }, { ...good, credits: -5 }, { ...good, credits: "x" },
                     { ...good, date: 7 }, { skill: "handguns" }, "handguns", 7, [], undefined])
    assert.equal(mk(c => { c.progression.training = bad; }).progression.training, null, JSON.stringify(bad));
  same(Object.keys(mk(c => { c.progression.training = { ...good, extra: 1 }; }).progression.training).sort(), ["credits", "date", "mp", "skill"]);
  // A landed entry's fields.
  const entry = extra => ({ date: "2026-10-16", kind: "spend", amount: 0, targetType: "skill", targetId: "handguns", from: 5, to: 6, note: "", ...extra });
  const log = extra => mk(c => { c.progression.ip.log = [entry(extra)]; }).progression.ip.log[0];
  assert.equal(log({ via: "training", mp: 3 }).via, "training");
  assert.equal(log({ via: "training", mp: 3 }).mp, 3);
  for (const via of ["x", {}, 7, null, ["training"]]) assert.equal("via" in log({ via }), false, `via ${JSON.stringify(via)}`);
  for (const mp of ["3", -1, {}, 1.5, null, NaN]) assert.equal("mp" in log({ via: "training", mp }), false, `mp ${JSON.stringify(mp)}`);
  assert.equal(Engine.migrate({}).meta.schemaVersion, "0.51");
});

test("a rule's text of markup renders as text on the CP step and a folded Character card (Decision 231)", () => {
  const { Engine, D } = loadEngine();
  const pwn = '<img data-pwn="rule" src=x onerror=1>', tpl = '<b data-pwn="tpl">{perRank}</b>';
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe"; ch.identity.archetype = "professional";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  ch.advantages = [{ id: "hard-to-kill", rank: 1 }, { id: "bullseye", rank: 1 }];   // Hard to Kill is held: its held template
  ch.disadvantages = [{ id: "blood-lust", rank: 1 }];
  const tweak = DD => {
    DD.disadvantages.find(d => d.id === "blood-lust").grants.find(g => g.type === "rule").ruleText = pwn;
    DD.advantages.find(d => d.id === "bullseye").grants.find(g => g.type === "rule").heldText = pwn;
    DD.effectTags.naturalArmor = tpl;                                         // Thick Skin isn't held: its general line
    DD.effectTagsHeld.hpPerLevel = '<b data-pwn="held">{total}</b>';              // Decision 232: a held card's template too
  };
  const steps = D.creationFlow.steps.map(s => s.id);
  const click = (app, el) => el.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  let app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("character-points"), maxReached: steps.length - 1 } } });
  tweak(app.D);
  click(app, app.$$("#main button").find(b => /Resume draft/.test(b.textContent)));
  assert.deepEqual(app.$$("[data-pwn]").map(e => e.getAttribute("data-pwn")), [], "tag text became markup on the CP step");
  assert.ok(app.$("#main").textContent.includes(pwn), "the text isn't shown as text");
  assert.ok(app.$("#main").textContent.includes(tpl.replace("{perRank}", "1")), "the template isn't shown as text");
  assert.ok(app.$("#main").textContent.includes('<b data-pwn="held">1</b>'), "the held template isn't shown as text");

  const locked = JSON.parse(JSON.stringify(ch)); locked.creation.locked = true;
  for (const id of Object.keys(locked.stats)) locked.stats[id].base = 5;
  app = boot({ storage: { "shadows.active.v1": { ch: locked, section: "character" } } });
  tweak(app.D);
  click(app, app.$$("#main button").find(b => /Open sheet/.test(b.textContent)));
  app.click('[data-sec="character"]');
  assert.deepEqual(app.$$("[data-pwn]").map(e => e.getAttribute("data-pwn")), [], "tag text became markup on the Character tab");
  assert.ok(app.$("#main details.pick.trait summary").textContent.length > 0);
  assert.ok(app.$("#main").textContent.includes(pwn));
  assert.deepEqual(app.errors, []);
});

// ── A line's encounter link is untrusted too (Decision 241) ────────────
test("a line's encounter link renders as text in Who knows what, a member's page and a session's page, and pollutes nothing", () => {
  const t = Engine.newTable(P("tbl.name"));
  t.cast = [{ id: "C-ABCDEFGH", name: "Dez" }];
  t.sessions = [{ id: "SE-AAAAAAAA", number: 1, date: "2026-10-05" }];
  t.encounters = [{ id: "EN-BBBBBBBB", name: P("enc.live"), status: "ended", rows: [] }];
  const line = (encounter, text) => ({ kind: "fought", cast: [{ kind: "cast", id: "C-ABCDEFGH" }], crew: ["Rook"], text, date: "2026-10-05", session: "SE-AAAAAAAA", encounter });
  t.interactions = [
    line({ kind: "encounter", id: "EN-ZZZZZZZZ", name: P("enc.kept") }, "kept"),
    line({ kind: "encounter", id: "EN-BBBBBBBB" }, "live"),
    line({ kind: "encounter", id: "__proto__", name: P("enc.proto") }, "proto"),
    line({ kind: "cast", id: "C-ABCDEFGH", name: P("enc.cast") }, "cast"),
    line([P("enc.array")], "array"),
  ];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "cast", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  app.click('[data-cview="crew"]');
  assert.ok(app.$(".int-line s"), "the kept name wasn't struck through");
  assert.ok(app.$$(".int-line").some(el => el.textContent.includes(P("enc.kept"))), "the kept name wasn't drawn as text");
  found.push(...injected(app, "Who knows what"));
  app.click('[data-cview="cast"]'); app.click("[data-copen]");
  found.push(...injected(app, "a member's page"));
  app.click('[data-tsec="sessions"]'); app.click("[data-sopen]");
  found.push(...injected(app, "a session's page"));
  assert.equal(app.$$("[data-eopenline]").length, 1, "only the live link is a button");
  assert.deepEqual(found, [], "an encounter link's name became markup");
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.window.eval("S.table.interactions.filter(x => x.encounter).length"), 2, "the gate kept a bad link");
  assert.deepEqual(app.errors, [], "the hostile links threw while rendering");
});

// ── A table's places, and a line's place, are untrusted too (Decisions 242–243) ──
test("a place of markup, a hostile gazetteer id and a crafted place link render as text on the City list, a place's page, three lists of lines and Find, and pollute nothing", () => {
  const t = Engine.newTable(P("tbl.name"));
  t.cast = [{ id: "C-ABCDEFGH", name: "Dez" }];
  t.sessions = [{ id: "SE-AAAAAAAA", number: 1, date: "2026-10-05" }];
  const text = tag => ({ name: P(tag + ".name"), district: P(tag + ".district"), neighborhood: P(tag + ".neighborhood"), notes: P(tag + ".notes") });
  t.places = [
    { id: "PL-AAAAAAAA", ...text("a"), from: { kind: "gazetteer", id: "central-park", name: P("a.from") }, territory: "central-city", zone: "metro-core", environment: "thin-places" },
    { id: "PL-BBBBBBBB", name: "", from: { kind: "gazetteer", id: "__proto__", name: P("b.from") }, territory: ["central-city"], zone: { x: 1 }, environment: P("b.env") },
    { id: "PL-CCCCCCCC", name: "", from: { kind: "gazetteer", id: "a-newer-entry", name: P("c.from") }, territory: P("c.territory"), zone: "also-newer" },
    { id: "__proto__", ...text("d"), from: [P("d.from")] },
  ];
  const line = (place, text) => ({ kind: "shared", cast: [{ kind: "cast", id: "C-ABCDEFGH" }], crew: ["Rook"], text, date: "2026-10-05", session: "SE-AAAAAAAA", place });
  t.interactions = [
    line({ kind: "place", id: "PL-AAAAAAAA" }, "live"),
    line({ kind: "place", id: "PL-ZZZZZZZZ", name: P("gone") }, "gone"),
    line({ kind: "place", id: "__proto__", name: P("proto") }, "proto"),
    line({ kind: "cast", id: "C-ABCDEFGH", name: P("cast") }, "cast"),
    line([P("array")], "array"),
    line({ kind: "place", id: "PL-BBBBBBBB" }, "unnamed"),
  ];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "city", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  found.push(...injected(app, "the City list"));
  assert.ok(app.$$(".place-card").length >= 3, "the list drew");
  assert.ok(app.$$(".place-card").some(el => el.textContent.includes(P("a.name"))), "a place's name wasn't drawn as text");
  app.click('[data-cityview="city"]');
  found.push(...injected(app, "The city"));
  app.click('[data-cityview="places"]');
  for (const card of app.$$("[data-popen]")) {
    app.click(`[data-popen="${card.dataset.popen}"]`);
    found.push(...injected(app, "a place's page"));
    app.click("[data-pback]");
  }
  app.click('[data-tsec="cast"]');
  app.click('[data-cview="crew"]');
  assert.ok(app.$(".int-line s"), "the kept name wasn't struck through");
  assert.ok(app.$$(".int-line").some(el => el.textContent.includes(P("gone"))), "the kept name wasn't drawn as text");
  found.push(...injected(app, "Who knows what"));
  app.click('[data-cview="cast"]'); app.click("[data-copen]");
  found.push(...injected(app, "a member's page"));
  app.click('[data-iedit]');
  found.push(...injected(app, "an open line"));
  app.click('[data-tsec="sessions"]'); app.click("[data-sopen]");
  found.push(...injected(app, "a session's page"));
  app.click("[data-tfind]");
  const q = app.$("[data-findq]"); q.value = "pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  found.push(...injected(app, "Find"));
  assert.deepEqual(found, [], "a place's text became markup");
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.window.eval("Object.prototype.x"), undefined);
  assert.equal(app.window.eval("S.table.interactions.filter(x => x.place).length"), 3, "the gate kept a bad place link, or dropped a good one");
  assert.deepEqual(app.errors, [], "the hostile places threw while rendering");
});

// ── A table's factions and clocks are untrusted too (Decisions 244–245) ──
test("a faction and a clock of markup, a hostile id, type, link and owner render as text on the Factions list, a faction's page, its clocks, a member's Key to and Find, and pollute nothing", () => {
  const t = Engine.newTable(P("tbl.name"));
  t.cast = [{ id: "C-ABCDEFGH", name: "Dez" }];
  const text = tag => ({ name: P(tag + ".name"), base: P(tag + ".base"), wants: P(tag + ".wants"), reach: P(tag + ".reach"), notes: P(tag + ".notes") });
  t.factions = [
    { id: "FA-AAAAAAAA", ...text("a"), type: "gang", stance: 1, attention: "aware", territory: "central-city", from: { kind: "gazetteer", id: "eclipse", name: P("a.from") },
      keyNpcs: [{ kind: "cast", id: "C-ABCDEFGH" }, { kind: "cast", id: "C-ZZZZZZZZ", name: P("a.key") }, { kind: "cast", id: "__proto__", name: P("a.proto") }],
      tippingFor: [P("a.for1"), P("a.for2")], tippingAgainst: [P("a.against")] },
    { id: "FA-BBBBBBBB", name: "", from: { kind: "gazetteer", id: "__proto__", name: P("b.from") }, type: [P("b.type")], territory: ["central-city"], stance: P("b.stance"), attention: { x: 1 } },
    { id: "FA-CCCCCCCC", name: "", from: { kind: "gazetteer", id: "a-newer-entry", name: P("c.from") }, territory: P("c.territory"), keyNpcs: P("c.keys"), tippingFor: P("c.for") },
    { id: "__proto__", ...text("d"), from: [P("d.from")] },
  ];
  t.clocks = [
    { id: "CK-AAAAAAAA", name: P("k1.name"), advances: P("k1.adv"), whenFull: P("k1.full"), segments: 6, filled: 6, on: { kind: "faction", id: "FA-AAAAAAAA" } },
    { id: "CK-BBBBBBBB", name: P("k2.name"), advances: P("k2.adv"), whenFull: P("k2.full"), segments: "1e9", filled: {}, on: { kind: "faction", id: "FA-AAAAAAAA" } },
    { id: "CK-CCCCCCCC", name: P("k3.name"), segments: 12, filled: 99, on: [P("k3.on")] },
    { id: "CK-DDDDDDDD", name: P("k4.name"), on: { kind: "faction", id: "FA-ZZZZZZZZ" } },
  ];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "city", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  app.click('[data-cityview="factions"]');
  found.push(...injected(app, "the Factions list"));
  assert.ok(app.$$(".place-card").length >= 3, "the list drew");
  assert.ok(app.$$(".place-card").some(el => el.textContent.includes(P("a.name"))), "a faction's name wasn't drawn as text");
  app.click('[data-cityview="city"]');
  found.push(...injected(app, "The city"));
  app.click('[data-cityview="factions"]');
  for (const card of app.$$("[data-fcardopen]")) {
    app.click(`[data-fcardopen="${card.dataset.fcardopen}"]`);
    found.push(...injected(app, "a faction's page"));
    for (const e of app.$$("[data-clkedit]")) { e.click(); found.push(...injected(app, "a clock's fields")); }
    app.click("[data-fback]");
  }
  app.click('[data-tsec="cast"]');
  app.click("[data-copen]");
  found.push(...injected(app, "a member's page"));
  app.click("[data-tfind]");
  const q = app.$("[data-findq]"); q.value = "pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  found.push(...injected(app, "Find"));
  assert.deepEqual(found, [], "a faction's or clock's text became markup");
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.window.eval("Object.prototype.x"), undefined);
  assert.equal(app.window.eval("S.table.factions.length"), 4 - 0, "the gate keeps every object record");
  assert.equal(app.window.eval("S.table.clocks.map(c => c.segments).join()"), "6,4,12,4", "a hostile segment count is the default");
  assert.equal(app.window.eval("S.table.clocks.map(c => c.filled).join()"), "6,0,12,0");
  assert.equal(app.window.eval("S.table.clocks[2].on"), null, "an array owner is no owner");
  assert.deepEqual(app.errors, [], "the hostile factions threw while rendering");
});

test("L2: an open written-in weapon with a payload in its type and its four picks renders as text, hint and controls included", () => {
  const ch = hostileCharacter();
  // L2b adds a payload in the fire modes, the loaded rounds and the typed RoF, on an open row and a folded one.
  const row = (name, tag) => ({ custom: true, name, type: P(tag + ".type"), damage: P(tag + ".dmg"), rof: P(tag + ".rof"), capacity: "15", ammo: P(tag + ".ammo"), features: "", notes: "",
    roundsSpent: 0, category: P(tag + ".cat"), damageType: P(tag + ".dtype"), range: P(tag + ".range"), acc: P(tag + ".acc"), rofModes: P(tag + ".modes"), loaded: P(tag + ".loaded") });
  ch.weapons = [row("", "w"), row("Folded", "f")];
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "loadout" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent)).dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="loadout"]');
  assert.ok(app.$('[data-weaponrow="0"] [data-weapontypehint]'), "the nameless row's hint isn't drawn");
  assert.deepEqual(injected(app, "loadout"), []);
  assert.equal(app.$('[data-weaponpick="0|category"]').value, "", "a junk type was selected");
  assert.ok(app.$('[data-weaponrow="0"] [data-weaponrofhint]'), "the typed RoF's hint isn't drawn");
  assert.equal(app.$$('[data-weaponrow="0"] [data-weaponmode]').filter(t => t.checked).length, 0, "a junk RoF ticked a mode");
  app.click('[data-sec="main"]');
  assert.deepEqual(injected(app, "main"), []);
  assert.ok(!app.window.renderPrintView(ch).includes("<i data-pwn"), "the printed sheet drew a payload as markup");
  assert.deepEqual(app.errors, []);
});

// ── A pack's Site Profiles and a place's site are untrusted too (Decisions 250–251) ──
test("a pack's sites and a place's site, level, rows and clock owner of markup render as text on the place's page, its card and Find, and pollute nothing", () => {
  const SPK = "PK-ABCD2345";
  const site = (id, extra = {}) => ({ id, ref: P(id + ".ref"), name: P(id + ".name"), category: "thin-places", canon: P(id + ".canon"), flavor: P(id + ".flavor"),
    presence: P(id + ".presence"), rules: P(id + ".rules"), waysIn: [P(id + ".way1"), P(id + ".way2")], layering: P(id + ".layering"),
    trackText: P(id + ".trackText"), clockText: P(id + ".clockText"), here: P(id + ".here"), resolution: P(id + ".resolution"), gmNote: P(id + ".gm"), ...extra });
  const pack = {
    meta: { kind: "shadows-pack", id: SPK, name: "Hostile sites", packSchemaVersion: "0.3", contentVersion: "x", created: "2026-10-01T10:00:00.000Z", updated: "2026-10-02T10:00:00.000Z" },
    sites: [
      site("lv", { category: "genius-loci", track: { kind: "levels", name: P("lv.track"), start: "a", moves: P("lv.moves"),
        levels: [{ id: "a", name: P("lv.a"), text: P("lv.atext") }, { id: "b", name: P("lv.b"), text: P("lv.btext") }, { id: "__proto__", name: P("lv.proto") }] },
        clock: { name: P("lv.clock"), segments: 4, advances: P("lv.adv"), whenFull: P("lv.full") } }),
      site("ex", { track: { kind: "exposure", name: P("ex.track"), triggers: P("ex.triggers"), marks: P("ex.marks"),
        steps: [{ at: 3, text: P("ex.s3") }, { at: 5, text: P("ex.s5") }, { at: 0, text: P("ex.s0") }] }, clock: null }),
      site("tb", { category: "gates", track: { kind: "table", name: P("tb.track"), die: P("tb.die"), rows: [{ roll: P("tb.r1"), text: P("tb.t1") }, 5] } }),
      site("ar", { track: [P("ar.track")], clock: [P("ar.clock")] }),
      site("__proto__"),
    ],
  };
  const t = Engine.newTable(P("tbl.name"));
  const now = "2026-10-05T10:00:00.000Z";
  const place = (id, over) => ({ id, name: P(id + ".name"), from: null, territory: null, zone: null, district: "", neighborhood: "", environment: "thin-places", notes: "", created: now, updated: now, ...over });
  t.places = [
    place("PL-AAAAAAAA", { site: { kind: "site", pack: SPK, id: "ex", name: P("a.site") }, siteLevel: P("a.level"), exposure: [{ name: P("a.vex"), n: {} }, { name: P("a.dez"), n: "4" }, "x"] }),
    place("PL-BBBBBBBB", { site: { kind: "site", pack: SPK, id: "lv", name: P("b.site") }, siteLevel: "b" }),
    place("PL-CCCCCCCC", { site: { kind: "site", pack: SPK, id: "tb", name: P("c.site") } }),
    place("PL-DDDDDDDD", { site: { kind: "site", pack: SPK, id: "ar", name: P("d.site") } }),
    place("PL-EEEEEEEE", { site: { kind: "site", pack: "PK-ZZZZ9999", id: "gone", name: P("e.site") } }),
  ];
  t.clocks = [
    { id: "CK-AAAAAAAA", name: P("k1.name"), advances: P("k1.adv"), segments: 4, filled: 1, on: { kind: "place", id: "PL-AAAAAAAA" } },
    { id: "CK-BBBBBBBB", name: P("k2.name"), segments: 4, on: { kind: "__proto__", id: "x" } },
    { id: "CK-CCCCCCCC", name: P("k3.name"), segments: 4, on: { kind: "Place", id: "PL-AAAAAAAA" } },
    { id: "CK-DDDDDDDD", name: P("k4.name"), segments: 4, on: { kind: "encounter", id: "EN-AAAAAAAA" } },
  ];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", ["shadows.pack.v1." + SPK]: { pack, imported: now },
    [key]: { table: t, section: "city", changed: now, exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  found.push(...injected(app, "the crew's places"));
  assert.equal(app.$$(".place-card").length, 5);
  assert.ok(app.$$(".place-card").some(el => el.textContent.includes(P("a.site"))), "a place's kept site name wasn't drawn as text on its card");
  for (const card of app.$$("[data-popen]")) {
    app.click(`[data-popen="${card.dataset.popen}"]`);
    found.push(...injected(app, "a place's page"));
    for (const b of app.$$("[data-slevel]")) { b.click(); found.push(...injected(app, "a level tapped")); }
    for (const e of app.$$("[data-clkedit]")) { e.click(); found.push(...injected(app, "a clock's fields")); }
    app.click("[data-pback]");
  }
  app.click('[data-popen="PL-AAAAAAAA"]');
  assert.equal(app.$$("[data-erow]").length, 2, "a row that isn't an object was drawn");
  assert.equal(app.$("[data-ecount=\"0\"]").textContent, "0", "n of {} is 0");
  assert.equal(app.$("[data-ecount=\"1\"]").textContent, "4", "n of \"4\" is 4");
  edit(app);
  assert.equal(app.$("[data-ename=\"0\"]").value, P("a.vex"), "a row's name is a value, not markup");
  assert.equal(app.window.eval("S.table.places[0].siteLevel"), null, "a level of markup is no level");
  app.click("[data-pback]");
  app.click('[data-tsec="cast"]');
  app.click("[data-tfind]");
  const q = app.$("[data-findq]"); q.value = "pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  found.push(...injected(app, "Find"));
  assert.ok(app.$$("#modal [data-fkind=\"place\"]").length >= 1, "Find skipped a place whose site name is markup");
  assert.deepEqual(found, [], "a site's or place's text became markup");
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.window.eval("Object.prototype.kind"), undefined);
  assert.equal(app.window.eval("S.table.clocks.length"), 4, "a clock whose owner is unknown is kept");
  assert.equal(app.window.eval("JSON.stringify(S.table.clocks.map(c => c.on && c.on.kind))"), JSON.stringify(["place", null, null, "encounter"]));
  assert.equal(app.window.eval("S.table.places[0].exposure.length"), 2);
  assert.deepEqual(app.errors, [], "the hostile sites threw while rendering");
});

test("an encounter's plan, opening, delay and clock owner of markup render as text on its page, Reset, its card, the ended page and Find, and pollute nothing (252, 253)", () => {
  const now = "2026-10-05T10:00:00.000Z";
  const t = Engine.newTable(P("tbl.name"));
  const plan = tag => ({ hook: P(tag + ".hook"), stakes: P(tag + ".stakes"), objectives: P(tag + ".obj"), terrain: P(tag + ".terrain"), hazards: P(tag + ".hazards"), city: P(tag + ".city"),
    beyondNotes: P(tag + ".bnotes"), escalations: P(tag + ".esc"), failure: P(tag + ".fail"), success: P(tag + ".win"), escapes: P(tag + ".escapes"), failsafe: P(tag + ".failsafe"),
    threads: P(tag + ".threads"), milestones: P(tag + ".ms"), pivot: P(tag + ".pivot"), stalls: P(tag + ".stalls"),
    adversaries: [{ who: P(tag + ".who"), goals: P(tag + ".goals"), tactics: P(tag + ".tactics"), leverage: P(tag + ".lev") }, "x", 4],
    beyond: ["__proto__", {}, "protect", "constructor"] });
  const row = (id, name, extra = {}) => ({ id, kind: "pc", name, side: "crew", order: 5, ...extra });
  t.encounters = [
    { id: "EN-AAAAAAA1", name: P("run.name"), status: "running", round: 1, turn: "R-AAAAAAAA", acted: [], design: plan("run"),
      opening: { kind: "ambush", side: "crew" }, rows: [row("R-AAAAAAAA", P("run.a"), { delay: { until: P("run.until") } }), row("R-BBBBBBBB", P("run.b"), { side: "SD-AAAAAAAA" })] },
    { id: "EN-AAAAAAA2", name: P("pl.name"), status: "planned", design: plan("pl"), opening: { kind: "ambush", side: "<img>" }, rows: [row("R-CCCCCCCC", P("pl.a"), { delay: { until: P("pl.until") } })] },
    { id: "EN-AAAAAAA3", name: P("end.name"), status: "ended", round: 2, design: plan("end"), opening: { kind: "__proto__", side: "crew" }, rows: [row("R-DDDDDDDD", P("end.a"))] },
    { id: "EN-AAAAAAA4", name: P("odd.name"), status: "planned", design: 7, opening: "ambush", rows: [] },
  ];
  t.clocks = [{ id: "CK-AAAAAAAA", name: P("k.name"), segments: 4, filled: 1, whenFull: P("k.full"), on: { kind: "encounter", id: "EN-AAAAAAA3" } },
              { id: "CK-BBBBBBBB", name: P("k2.name"), segments: 4, on: { kind: "encounter", id: "<img>" } },
              { id: "CK-CCCCCCCC", name: P("k3.name"), segments: 4, on: { kind: "encounter", id: "EN-AAAAAAA2" } }];
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "encounters", changed: now, exported: null } } });
  const found = [];
  app.$("[data-topen]").click();
  found.push(...injected(app, "the Encounters list"));
  const view = JSON.parse(app.window.eval("JSON.stringify(S.table.encounters.map(e => [e.id, e.status, e.opening, e.rows.map(r => r.delay)]))"));
  assert.deepEqual(view.map(v => v[2]), [{ kind: "ambush", side: "crew" }, null, null, null], "an opening naming no side, or no kind, is none");
  assert.equal(view[0][3][0].until, P("run.until"), "a delay on a running encounter is kept, as text");
  assert.deepEqual(view[1][3], [null], "a delay on a planned one is dropped");
  for (const e of app.window.eval("S.table.encounters.map(e => e.id)")) {
    app.window.eval(`S.encOpen = ${JSON.stringify(e)}; renderTable();`);
    for (const d of app.$$("details")) d.open = true;
    found.push(...injected(app, "an encounter page " + e));
    const f = app.$("[data-eadv]"); if (f) assert.equal(f.value, P(e === "EN-AAAAAAA1" ? "run.who" : e === "EN-AAAAAAA2" ? "pl.who" : "end.who"), "a field is a value, not markup");
  }
  // Reset lists the hostile delay as text.
  app.window.eval(`S.encOpen = "EN-AAAAAAA1"; S.table.encounters[0].turn = null; renderTable();`);
  found.push(...injected(app, "Reset"));
  assert.ok(app.$(".enc-reset"), "the Reset wasn't drawn");
  app.click('[data-tsec="cast"]');
  app.click("[data-tfind]");
  const q = app.$("[data-findq]"); q.value = "pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  found.push(...injected(app, "Find"));
  assert.ok(app.$$("#modal [data-fkind=\"encounter\"]").length >= 1, "Find skipped a plan of markup");
  assert.ok(!app.$("#main").innerHTML.includes("[object Object]"), "an object was drawn as text");
  assert.deepEqual(found, [], "an encounter's plan, opening, delay or clock owner became markup");
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.equal(app.window.eval("({}).kind"), undefined);
  assert.equal(app.window.eval("Object.prototype.hook"), undefined);
  assert.equal(app.window.eval("JSON.stringify(S.table.encounters[0].design.beyond)"), '["protect"]', "an id the list doesn't know is dropped");
  assert.equal(app.window.eval("JSON.stringify(S.table.clocks.map(c => c.on && c.on.id))"), JSON.stringify(["EN-AAAAAAA3", null, "EN-AAAAAAA2"]));
  assert.deepEqual(app.errors, [], "the hostile plan threw while rendering");
});

// ── A table's players, seats and copies are untrusted too (Decisions 254, 255, 124) ──
test("a table file's players, seats and copies are gated, and draw as text on the Players tab, a seat's page and Find", () => {
  const id = Engine.newTable().meta.id;
  const DEZ = "TAG-AAAA-AAAA-AAAA", WREN = "TAG-BBBB-BBBB-BBBB", BIG = "TAG-CCCC-CCCC-CCCC";
  const char = (name, tag, extra = {}) => {
    const ch = Engine.newCharacter();
    ch.identity.name = name; ch.identity.archetype = "arcanist"; ch.creation.powerLevel = D.powerLevels[0].id;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 }; ch.creation.locked = true; ch.meta.id = tag;
    return Object.assign(ch, extra);
  };
  const raw = {
    meta: { kind: "shadows-table", id, name: "T", tableSchemaVersion: "0.23" },
    players: [
      { id: "PY-AAAAAAAA", name: P("player"), seats: [
        { tag: DEZ, status: {}, names: [P("n1"), 5, null] }, { tag: "__proto__", status: "active", names: [] }, { tag: "<img>", status: "active", names: [] },
        { tag: WREN, status: "benched", names: [P("n2")] }, { tag: BIG, status: "active", names: [] }] },
      { id: "PY-AAAAAAAA", name: "Ana", seats: [{ tag: DEZ, status: "dead", names: [] }] },
    ],
    copies: [
      { tag: DEZ, importedAt: P("at"), character: "a string" },
      { tag: WREN, importedAt: null, character: char(P("charname"), WREN) },
      { tag: BIG, importedAt: null, character: char("Big", BIG, { bigNote: "x".repeat(2 * 1024 * 1024) }) },
      { tag: "__proto__", character: char("Proto", "TAG-DDDD-DDDD-DDDD") }, 5, null,
    ],
  };
  raw.copies[1].character.stats.BOD.base = "lots";
  const t = Engine.migrateTable(raw);
  assert.equal(t.players.length, 2);
  assert.equal(new Set(t.players.map(p => p.id)).size, 2, "a repeated player id is replaced");
  same(t.players[0].seats.map(s => s.tag), [DEZ, WREN, BIG], "a bad tag is no seat; a TAG is a seat once across the table");
  same(t.players[1].seats, [], "the second claim on a TAG is dropped");
  assert.equal(t.players[0].seats[0].status, "active");
  same(t.players[0].seats[0].names, [P("n1")]);
  same(t.copies.map(c => c.tag), [WREN, BIG], "a copy with a string for a character, a mismatched TAG and a non-object are dropped");
  assert.equal(typeof t.copies[0].character.stats.BOD.base, "number");
  const app = boot({ storage: { "shadows.feature.gm": "on", ["shadows.table.v1." + id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  const found = [];
  found.push(...injected(app, "the Players tab"));
  assert.ok(app.$("#main").textContent.includes("data-pwn"), "the player's name didn't show as text");
  assert.equal(app.$("#main img"), null);
  app.$$("[data-seat]").forEach(b => assert.ok(b.textContent.length > 0));
  for (const tag of [DEZ, WREN, BIG]) {
    app.click(`[data-seat="${tag}"]`);
    assert.ok(app.$("h1[data-seath]"), tag);
    found.push(...injected(app, "a seat's page " + tag));
    assert.equal(app.$("#main img"), null);
    app.click("[data-seatback]");
  }
  app.click("[data-tfind]");
  const q = app.$("[data-findq]"); q.value = "data-pwn"; q.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.ok(app.$$('[data-fkind="seat"]').length >= 1, "Find didn't find the hostile seat");
  found.push(...injected(app, "Find"));
  assert.equal(app.$("#modal img"), null);
  assert.deepEqual(found, [], "a name became markup");
  assert.equal(Object.keys(Object.prototype).length, 0);
  assert.equal(app.window.eval("({}).polluted"), undefined);
  assert.deepEqual(app.errors, []);
});

// Decision 259: the browser's stored choice for the table keys is read as "off" or as anything else.
test("Decision 259: a stored keys value that isn't \"off\" is on, and a storage that throws is on", async () => {
  const { GM_ON, runTable } = await import("./smokekit.mjs");
  const press = app => {
    app.doc.activeElement.blur();
    app.doc.body.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "f", bubbles: true, cancelable: true }));
    return !!app.$("dialog.modal[open]");
  };
  for (const v of ["OFF ", "0", "{}", "x".repeat(10000), "false", ""]) {
    const app = boot({ storage: Object.assign({}, GM_ON, { "shadows.ui.keys": v }) });
    runTable(app, "T");
    assert.equal(press(app), true, JSON.stringify(v.slice(0, 12)) + " turned the keys off");
    assert.deepEqual(app.errors, []);
  }
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  const proto = app.window.Storage.prototype, get = proto.getItem;
  Object.defineProperty(proto, "getItem", { configurable: true, value(k) { if (k === "shadows.ui.keys") throw new Error("denied"); return get.call(this, k); } });
  assert.equal(press(app), true);
  assert.deepEqual(app.errors, []);
});

test("L5 6c: a file's majors lists come out as ids of real Majors, or nothing, and reach nothing they shouldn't", () => {
  const mk = (weapons, armor) => {
    const c = Engine.newCharacter();
    c.weapons = weapons.map(m => ({ id: "ap7-sentry", notes: "", mods: [], roundsSpent: 0, majors: m }));
    c.armor = armor.map(m => ({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [], majors: m }));
    return Engine.migrate(JSON.parse(JSON.stringify(c)));
  };
  const longId = "tuned-edge".padEnd(10000, "x"), many = Array.from({ length: 500 }, (_, i) => "m" + i);
  const w = mk([[longId], many, ["__proto__", "constructor", "toString"], ["tuned-edge", "tuned-edge", "custom-fit", 5, null]], [["tuned-edge", "custom-fit", "custom-fit"]]);
  assert.deepEqual(w.weapons.map(r => r.majors), [undefined, undefined, undefined, ["tuned-edge"]].map(x => x && JSON.parse(JSON.stringify(x))));
  assert.deepEqual(JSON.parse(JSON.stringify(w.armor[0].majors)), ["custom-fit"]);
  const ids = new Set(D.milestones.majorGeneral.map(m => m.id));
  for (const r of w.weapons.concat(w.armor)) for (const id of r.majors || []) assert.ok(ids.has(id), id);
  assert.equal(Object.keys({}).length, 0, "the prototype stayed clean");
  assert.equal(({}).majors, undefined);
});

test("Decision 268: a file's Withering and Aberrations can't make a Reset heal past it or end what it shouldn't", () => {
  const mk = w => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = "werewolf"; ch.creation.powerLevel = "street"; ch.creation.locked = true;
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
    ch.archetypeChoices.specialization = ["wildblood"];
    Engine.setToggle(ch, "form", "Werewolf");
    ch.trackers.damage = 10; ch.trackers.witheringDamage = w;
    return Engine.migrate(JSON.parse(JSON.stringify(ch)));
  };
  for (const w of ["junk", -5, "7", 30, 1e9]) {
    const ch = mk(w), kept = ch.trackers.witheringDamage;
    assert.ok(Engine.applyReset(ch, {}, {}).ok, String(w));
    assert.equal(ch.trackers.witheringDamage, kept, `Withering ${w} was rewritten`);
    assert.ok(Number.isFinite(ch.trackers.damage) && ch.trackers.damage >= 0, `damage ${ch.trackers.damage} for ${w}`);
  }
  const ab = mk(0);
  ab.trackers.aberrations = [{ id: "no-such", permanence: "permanent" }];
  Engine.addCondition(ab, { id: "bleeding" });
  const r = Engine.resolveReset(ab, {});
  assert.equal(r.ends.length, 0);
  Engine.applyReset(ab, {}, {});
  assert.deepEqual(ab.trackers.conditions.map(c => c.id), ["bleeding"]);
});

// ── U1: a row's drawn figures and label are total over a hostile table ─────
test("U1: encounterView over hostile rows gives hpPer null or a positive number and a string label, even for a 10,000-character duplicate name", () => {
  const t = Engine.newTable(P("tbl.name"));
  const long = "n".repeat(10000);
  const bad = ["x", -3, 1e400, { x: 1 }, [], null, "1e400", 0];
  t.encounters = [{ id: "EN-ABCDEFGH", name: "e", status: "planned", rows: [
    ...bad.map(v => ({ kind: "pc", name: long, hp: v, levels: v, damage: "x" })),
    ...bad.map(v => ({ kind: "pc", name: P("row.pc"), hp: 30, levels: v, damage: v })),
    { kind: "entry", name: long, block: { stats: { BOD: "x" } }, damage: -3 },
    { kind: "entry", name: long, block: { stats: { BOD: 1e400 } } },
  ] }];
  const m = Engine.migrateTable(t), v = Engine.encounterView(m, m.encounters[0].id, []);
  assert.ok(v.rows.length >= 18);
  for (const r of v.rows) {
    assert.ok(r.health.hpPer === null || (typeof r.health.hpPer === "number" && r.health.hpPer > 0 && Number.isFinite(r.health.hpPer)), `hpPer ${r.health.hpPer}`);
    assert.equal(typeof r.label, "string");
    assert.ok(r.label.length > 0);
  }
  const dups = v.rows.filter(r => r.name === long);
  assert.equal(new Set(dups.map(r => r.label)).size, dups.length, "each duplicate is told apart");
  const app = boot({ storage: { "shadows.feature.gm": "on", ["shadows.table.v1." + m.meta.id]: { table: m, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.window.eval(`S.encOpen = ${JSON.stringify(m.encounters[0].id)}; renderTable();`);
  assert.equal(app.$$("[data-erow]").length, v.rows.length, `rows drawn (tab ${app.window.eval("S.tsection")}, open ${app.window.eval("S.encOpen")})`);
  assert.deepEqual(app.errors, []);
});

// ── E8: a sentence with markup in it stays text, wrapped or not ───────
test("E8 8: a sentence with markup in it stays text, wrapped or not", () => {
  const app = boot();
  const into = html => { const d = app.window.document.createElement("div"); d.innerHTML = html; return d; };
  const text = 'Dim <img src=x onerror=1> & "Dark"';
  assert.equal(typeof app.window.eval("typeof termsHtml"), "string");
  assert.equal(app.window.eval("typeof termsHtml"), "function", "termsHtml doesn't exist");
  const d = into(app.window.eval(`termsHtml(${JSON.stringify(text)})`));
  assert.equal(d.querySelector("img"), null, "markup in the sentence became an element");
  assert.equal(d.textContent, text);
  assert.deepEqual([...d.querySelectorAll('[data-tip="term"]')].map(e => e.textContent), ["Dim", "Dark"]);
  // a flag's playerNote with markup in it, wrapped (it holds Kicker Die) and not
  const f = into(app.window.eval(`flagHtml({ playerNote: ${JSON.stringify("<b>bold</b> Kicker Die <img src=x>")} })`));
  assert.equal(f.querySelectorAll("b").length, 1, "the note's <b> became an element (the label's is the one)"); assert.equal(f.querySelector("img"), null);
  assert.ok(f.textContent.includes("<b>bold</b> Kicker Die <img src=x>"));
  assert.deepEqual([...f.querySelectorAll('[data-tip="term"]')].map(e => e.textContent), ["Kicker Die"]);
  for (const v of [null, 42, undefined, ""]) assert.equal(app.window.eval(`termsHtml(${JSON.stringify(v)})`), "");
  assert.deepEqual(app.errors, []);
});

test("a cast member's wounds are coerced", () => {
  const id = Engine.newTable().meta.id;
  const wounds = [
    "x", 7, [], [3], { damage: "9" }, { damage: -4, massive: -1 }, { damage: NaN, massive: Infinity }, { damage: 1.9, massive: 2.5 },
    { damage: 5000, massive: 1e9 }, { damage: null, massive: {} }, { damage: 0, massive: 0 },
  ];
  const t = Engine.migrateTable({
    meta: { kind: "shadows-table", id, name: "T", tableSchemaVersion: "0.23" },
    cast: wounds.map((w, i) => ({ id: `C-AAAAAAA${i < 10 ? i : "A"}`, name: `N${i}`, wounds: w })),
  });
  assert.deepEqual(JSON.parse(JSON.stringify(t.cast.map(n => n.wounds))), [null, null, null, null, null, null, null, { damage: 1, massive: 2 }, { damage: 999, massive: 999 }, null, null]);
});

// J1: a hostile amount on an SFR or Rate of Use adjustment comes out a number, and every reader of the pool stays a finite number >= 0.
for (const archetype of ["werewolf", "vampire"])
test(`J1: a hostile ${archetype} file's SFR and Rate of Use adjustments leave every reader a finite number, not below 0`, () => {
  const c = Engine.migrate(hostileCharacter({ archetype }));
  const s = Engine.sfr(c);
  assert.ok(s && Number.isFinite(s.value) && s.value >= 0, `sfr().value = ${s && s.value}`);
  assert.ok(Number.isFinite(s.rou) && s.rou >= 0, `sfr().rou = ${s.rou}`);
  const p = Engine.archPanels(c).find(x => x.type === "tracker" && x.resource === "sfr");
  const t = Engine.panelTracker(c, p);
  assert.ok(Number.isFinite(t.max) && t.max >= 0 && Number.isFinite(t.shown) && t.shown >= 0, JSON.stringify(t));
  for (const huge of [1e300, -1e300, 9007199254740993]) {
    c.trackers.adjustments = [{ target: "SFR", amount: huge, note: "", date: "" }, { target: "ROU", amount: huge, note: "", date: "" }];
    const h = Engine.sfr(c);
    assert.ok(Number.isFinite(h.value) && h.value >= 0 && Number.isFinite(h.rou) && h.rou >= 0, `${huge}: ${JSON.stringify(h)}`);
  }
});

// J1: the Custom pool reads its typed max in two places (sfr() and panelMax); a hostile typed max and a hostile adjustment leave both finite, equal and not below 0.
test("J1: a hostile Custom SFR pool: sfr() and the panel agree, finite and not below 0, and typed is a number or null", () => {
  const typedCases = [P("typed"), -5, 1e300, 12.7, "12", null, NaN, 20];
  for (const typed of typedCases) for (const amount of [P("amt"), -1e300, 1e300, -3, 4]) {
    const ch = hostileCharacter({ archetype: WRITE_IN });
    ch.trackers.panel = { sfr: { value: 0, max: typed } };
    ch.trackers.adjustments = [{ target: "SFR", amount, note: "", date: "" }];
    const c = Engine.migrate(ch);
    const s = Engine.sfr(c), p = Engine.archPanels(c).find(x => x.type === "tracker" && x.resource === "sfr");
    assert.ok(p, "the Custom pool has no SFR panel");
    const t = Engine.panelTracker(c, p), tag = JSON.stringify([typed, amount]);
    assert.equal(s === null ? t.max : s.value, t.max, `twin ${tag}`);
    if (t.max !== null) assert.ok(Number.isFinite(t.max) && t.max >= 0, `max ${tag}`);
    assert.ok(t.typed === null || (Number.isFinite(t.typed) && t.typed >= 0), `typed ${tag}`);
  }
});

// J2 (Decision 313): a named pool is a file's text and ids, read by every new reader and undone like any other field.
test("J2: a hostile file's pools come out ids and text, and no reader throws on them", () => {
  const evil = "<img src=x onerror=alert(1)>";
  const h = Engine.migrate({ identity: { archetype: "custom", name: "x" }, creation: { powerLevel: D.powerLevels[0].id },
    archetypeChoices: { writeIn: { mechanics: ["magic", "sfr", "pools"], pools: [
      { id: "sfr", name: "S" }, { id: "tol-spent", name: "T" }, { id: "__proto__", name: "P" }, { id: 5, name: "n" },
      { id: "pool-aaaaaaaa", name: evil }, { id: "pool-aaaaaaaa", name: "dup" }, { id: "pool-bbbbbbbb", name: "x".repeat(10000) },
      { id: "pool-cccccccc", name: "c" }, { id: "pool-dddddddd", name: "d" }, null, 7] } },
    trackers: { panel: { sfr: { value: 4, max: 6 }, "pool-aaaaaaaa": { value: "x", max: "y" } } } });
  const pools = h.archetypeChoices.writeIn.pools;
  assert.equal(JSON.stringify(pools.map(p => p.id)), JSON.stringify(["pool-aaaaaaaa", "pool-bbbbbbbb", "pool-cccccccc", "pool-dddddddd"]), "a hostile id or a fifth pool survived migrate()");
  assert.equal(pools[0].name, evil, "a name is kept as text, unescaped in the data");
  const ids = Engine.archPanels(h).map(p => p.id);
  assert.equal(ids.filter(id => id === "sfr").length, 1, "a pool id drew a second SFR panel");
  assert.equal(ids.filter(id => id === "tol-spent").length, 1, "a pool id drew a second TOL panel");
  assert.equal(Engine.archPanels(h).find(p => p.id === "pool-aaaaaaaa").title, evil, "the title isn't the name as text");
  assert.equal(Engine.panelTracker(h, Engine.archPanels(h).find(p => p.id === "pool-aaaaaaaa")).max, null, "a junk max reads as a number");
  assert.equal(Object.prototype.polluted, undefined, "__proto__ wrote through");
  assert.ok(Engine.writeInOptions(h).powerUses.includes(evil), "the Uses suggestion isn't the name as text");
  assert.doesNotThrow(() => Engine.validate("archetype", h));
});

test("J2: an undo that writes junk pools back leaves the readers total and the ids held", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "custom";
  ch.archetypeChoices.writeIn.mechanics = ["sfr", "pools"];
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "Glamour" }];
  const junk = JSON.parse(JSON.stringify(ch));
  junk.archetypeChoices.writeIn.pools = [{ id: "sfr", name: "S" }, null, { id: "pool-bbbbbbbb", name: "<b>" }];
  Engine.recordAction(ch, "edit", "the junk", junk);     // the entry an undo walks back to
  Engine.undoLastAction(ch);
  assert.equal(JSON.stringify(ch.archetypeChoices.writeIn.pools.map(p => p && p.id)), JSON.stringify(["sfr", null, "pool-bbbbbbbb"]), "undo didn't write the junk back (the test is void)");
  assert.doesNotThrow(() => Engine.archPanels(ch));
  assert.doesNotThrow(() => Engine.writeInOptions(ch));
  assert.equal(JSON.stringify(Engine.poolsOf(ch).map(p => p.id)), JSON.stringify(["pool-bbbbbbbb"]), "a junk id reached a reader");
  assert.equal(Engine.archPanels(ch).filter(p => p.id === "sfr").length, 1, "the SFR panel was doubled");
  assert.equal(Engine.poolIdFree(ch, "pool-bbbbbbbb"), false);
});

// J3 (W121): a typed value on a stepper key the page doesn't show writes nothing and throws nothing.
test("J3: a typed value on a hostile stepper key writes nothing", async () => {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = D.archetypes.find(a => !a.writeIn).id;
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base;
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("stats"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const before = JSON.stringify(app.window.localStorage.getItem("shadows.draft.v1"));
  const ghost = app.doc.createElement("input");
  ghost.className = "val"; ghost.dataset.val = "stat|NOPE|x"; ghost.value = "9";
  app.$("#main").appendChild(ghost);
  ghost.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  ghost.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  await new Promise(r => app.window.setTimeout(r, 60));
  assert.equal(JSON.stringify(app.window.localStorage.getItem("shadows.draft.v1")), before, "a stepper that isn't shown wrote to the character");
  assert.deepEqual(app.errors, []);
});

// ── J4: spend several at once (Decision 315, W176) ───────────────────
test("J4: a hostile tracker title with markup is escaped in the amount's label and its Activity Log line", () => {
  const evil = "<img src=x onerror=alert(1)>";
  const ch = writtenInCharacter();
  ch.archetypeChoices.writeIn.mechanics = ["magic", "pools"];
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: evil }];
  ch.trackers.panel = { "pool-aaaaaaaa": { value: 0, max: 6 } };
  const app = openSheet(ch, "trackers");
  assert.equal(app.$$("#main img").length, 0, "the Trackers row drew an img from a pool's name");
  assert.equal(app.$('#main [data-trkamt="pool-aaaaaaaa"]').getAttribute("aria-label"), `${evil} amount`, "the amount's label isn't the name as text");
  app.click('#main [data-trk="pool-aaaaaaaa|1"]');
  assert.equal(activeChar(app).audit.at(-1).label, `${evil} +1`, "the log dropped the name");
  assert.equal(app.$("#undotoast img"), null, "the Activity Log's toast drew an img");
});

// T1 (Decision 325): the save-time check reads the entry in storage, and storage is untrusted too. A junk `changed`, a `ch` or
// `table` that isn't an object, or a value that isn't JSON, is "unknown": it reports, never throws, and the next write replaces it.
test("a hostile entry in storage under an open character or table: a commit and an event never throw (Decision 325)", () => {
  const junk = [JSON.stringify({ ch: "junk", changed: { x: 1 } }), "not json {", JSON.stringify({ ch: null }), JSON.stringify([1, 2]), JSON.stringify({ changed: "2999-01-01T00:00:00.000Z" })];
  for (const bad of junk) {
    const ch = Engine.migrate(writtenInCharacter());
    const app = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
    app.$$("#main button").find(b => /Open sheet/.test(b.textContent)).click();
    const key = "shadows.char.v1." + ch.meta.id;
    app.window.localStorage.setItem(key, bad);
    app.window.eval("commit('notes', 'Notes', () => { S.ch.notes = 'x'; })");
    app.window.dispatchEvent(new app.window.StorageEvent("storage", { key, newValue: bad }));
    assert.deepEqual(app.errors, [], `a character entry of ${bad}`);
  }
  for (const bad of junk.map(s => s.replace('"ch"', '"table"'))) {
    const t = Engine.newTable("Hostile"), key = "shadows.table.v1." + t.meta.id;
    const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "notes", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
    app.$("[data-topen]").click();
    app.window.localStorage.setItem(key, bad);
    app.window.eval("tableChange(() => { S.table.meta.name = 'x'; })");
    app.window.dispatchEvent(new app.window.StorageEvent("storage", { key, newValue: bad }));
    assert.deepEqual(app.errors, [], `a table entry of ${bad}`);
  }
});

// Decision 326: an old file's TAG is derived from its created and its name, and the name is the file's to choose.
test("a hostile name on an untagged file derives a valid TAG, renders as text on Home and the sheet, and a table copy keyed by it is kept", async () => {
  const MADE = "2026-09-23T03:05:27.428Z";
  const names = [P("name"), "x".repeat(100000), { toString: () => "boom" }, ["a", "b"], "__proto__", "  padded  "];
  for (const name of names) {
    const c = Engine.newCharacter();
    c.identity.name = name; c.meta.created = MADE; delete c.meta.id;
    const m = Engine.migrate(JSON.parse(JSON.stringify(c)));
    assert.ok(Engine.isIntakeId(m.meta.id), `a TAG wasn't derived for ${String(name).slice(0, 20)}`);
    assert.doesNotThrow(() => Engine.tagFromMade(MADE, name));
    assert.ok(Engine.isIntakeId(Engine.tagFromMade(MADE, name)));
  }
  assert.equal(({}).pwned, undefined);

  // Imported on Home and opened: the name is text everywhere it is drawn.
  const hostile = hostileCharacter();
  hostile.meta.created = MADE; delete hostile.meta.id;
  const app = boot();
  await importFile(app, hostile);
  assert.deepEqual(injected(app, "sheet"), [], "the name reached the sheet as markup");
  app.click("[data-menu-toggle]"); app.click("[data-home]");
  assert.deepEqual(injected(app, "home"), [], "the name reached Home as markup");
  assert.deepEqual(app.errors, []);

  // A table copy keyed under the file's derived TAG is kept, as one that carried that TAG would be.
  const old = Engine.newCharacter();
  old.identity.name = P("name"); old.creation.locked = true; old.meta.created = MADE; delete old.meta.id;
  const tag = Engine.migrate(JSON.parse(JSON.stringify(old))).meta.id;
  const t = Engine.newTable("Hostile");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  t.players.find(p => p.id === pid).seats.push({ tag, status: "active", names: [] });
  t.copies = [{ tag, importedAt: "2026-10-01T10:00:00.000Z", character: old }];
  const kept = Engine.migrateTable(JSON.parse(JSON.stringify(t)));
  assert.deepEqual(Array.from(kept.copies, x => x.tag), [tag], "a copy under its own derived TAG was dropped");
  // The same copy, but with the TAG written into the file, reads the same: a hostile file could always write one.
  const tagged = JSON.parse(JSON.stringify(old)); tagged.meta.id = tag;
  const t2 = JSON.parse(JSON.stringify(t)); t2.copies = [{ tag, importedAt: "2026-10-01T10:00:00.000Z", character: tagged }];
  assert.deepEqual(Array.from(Engine.migrateTable(t2).copies, x => x.character.meta.id), [tag]);
});

// Decision 327: Copy on a hostile file makes a copy that is still only text, and a huge name copies without a throw.
test("327: a hostile character copied from Home renders as text on Home, the sheet and the toast", () => {
  const app = boot({ storage: { "shadows.active.v1": { ch: hostileCharacter(), section: "main" } } });
  const copy = app.$("#main [data-copychar]");
  assert.ok(copy, "no Copy on the hostile character's card");
  copy.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.equal(app.window.eval("S.screen"), "sheet");
  const found = [...injected(app, "sheet"), ...injected(app, "toast")];
  app.window.eval("renderHome()");
  found.push(...injected(app, "home"));
  assert.deepEqual(found, []);
  assert.equal(app.$$("#main .roster-card").length, 2);
  assert.deepEqual(app.errors, []);
});

test("327: a 100,000-character name copies without a throw", () => {
  const ch = Engine.newCharacter(); ch.identity.name = "x".repeat(100000);
  const c = Engine.copyCharacter(ch);
  assert.equal(c.identity.name.length, 100000 + " (copy)".length);
});

// O1 §11: the Sanity readers and writers are total on a hostile file and on a missing, string or junk `trackers.san`.
test("O1: sanState, sanLoss, setSanLost, sanBreak and sanRecovery are total on hostile and broken SAN trackers", () => {
  const variants = [
    c => c,
    c => { delete c.trackers.san; },
    c => { c.trackers.san = "lots"; },
    c => { c.trackers.san = { loss: "x" }; },
    c => { c.trackers.san = { loss: -40 }; },
    c => { c.trackers.san = { loss: NaN }; },
    c => { c.trackers.san = { loss: 1e9 }; },
    c => { c.trackers.san = null; },
  ];
  for (const [i, mut] of variants.entries()) {
    const ch = Engine.migrate(hostileCharacter());
    mut(ch);
    const s = Engine.sanState(ch);
    for (const k of ["max", "current", "lost", "floor"]) assert.ok(Number.isFinite(s[k]), `variant ${i}: ${k} is ${s[k]}`);
    assert.ok(s.current >= s.floor && s.current <= s.max, `variant ${i}: current ${s.current} outside ${s.floor}–${s.max}`);
    assert.ok(Number.isFinite(s.breaker.target) && s.breaker.target >= s.breaker.floor, `variant ${i}: breaker target`);
    for (const sev of ["minor", "major", "severe", "<b>", undefined, null, 5]) {
      const r = Engine.sanBreak(JSON.parse(JSON.stringify(ch)), { severity: sev, source: P("src"), sourcePresent: undefined });
      assert.equal(typeof r.ok, "boolean");
    }
    assert.equal(Engine.sanBreak(JSON.parse(JSON.stringify(ch)), null).ok, false);
    for (const o of [null, undefined, "x", { days: "7" }, { days: -3, vr: true }, { days: NaN }, { days: 1e12, vr: true }]) {
      const r = Engine.sanRecovery(ch, o);
      assert.ok(Number.isFinite(r.proposed) && r.proposed >= 0 && r.proposed <= s.lost, `variant ${i}: proposed ${r.proposed}`);
    }
    for (const d of [1, -1, 1.5, NaN, "3", null, 1e9]) assert.equal(typeof Engine.sanLoss(JSON.parse(JSON.stringify(ch)), d).ok, "boolean");
    for (const n of [5, -5, NaN, "9", null, 1e9]) assert.equal(typeof Engine.setSanLost(JSON.parse(JSON.stringify(ch)), n).ok, "boolean");
    const w = JSON.parse(JSON.stringify(ch)); Engine.sanLoss(w, 1e9);
    assert.ok(Engine.sanState(w).current >= s.floor && w.trackers.san.loss <= s.max - s.floor, `variant ${i}: a writer stored past the floor`);
  }
});

test("Q3: a hostile Çredits roll comes out of migrate a number or blank, and Review holds the lock for anything its dice can't make", () => {
  // Decision 334's range check compares numbers: a string that slipped past migrate() would compare false both ways and lock.
  const m = /^(\d+)d(\d+)$/.exec(D.powerLevels.find(p => p.id === "street").startingCredits.roll), lo = +m[1], hi = +m[1] * +m[2];
  const variants = [
    [c => { delete c.creation.rolls; }, "todo"],
    [c => { c.creation.rolls = "lots"; }, "todo"],
    [c => { c.creation.rolls.credits = "seven"; }, "todo"],
    [c => { c.creation.rolls.credits = {}; }, "todo"],
    [c => { c.creation.rolls.credits = ""; }, "todo"],
    [c => { c.creation.rolls.credits = String(hi + 1); }, "wrong"],
    [c => { c.creation.rolls.credits = -5; }, "wrong"],
    [c => { c.creation.rolls.credits = 1e9; }, "wrong"],
    [c => { c.creation.rolls.credits = String(lo); }, "ok"],
  ];
  for (const [i, [mut, want]] of variants.entries()) {
    const raw = Engine.newCharacter(); raw.creation.powerLevel = "street";
    mut(raw);
    const ch = Engine.migrate(JSON.parse(JSON.stringify(raw)));
    const r = ch.creation.rolls.credits;
    assert.ok(r === null || Number.isFinite(r), `variant ${i}: the roll came out as ${JSON.stringify(r)}`);
    let got; assert.doesNotThrow(() => { got = Engine.validate("review", ch); }, `variant ${i}`);
    const cr = got.filter(x => /Çredits roll|roll is/.test(x.msg));
    if (want === "ok") assert.equal(cr.length, 0, `variant ${i}`);
    else {
      assert.equal(cr.length, 1, `variant ${i}: ${JSON.stringify(cr)}`);
      assert.equal(cr[0].level, "error", `variant ${i}`);
      assert.equal(!!cr[0].todo, want === "todo", `variant ${i}: ${cr[0].msg}`);
    }
  }
});

// ── Q8 (PT10; Decision 337): a row whose block is garbage opens its quick stats blank, and Save makes a clean block ──
test("Q8: a garbage block opens quick stats with every control blank, and Save writes a clean block", () => {
  const t = Engine.newTable("Q8h");
  const e = Engine.addEncounter(t, { name: "Job" }).id;
  const id = Engine.addCastMember(t, { name: P("q8.name") }).id;
  Engine.addParticipant(t, e, { kind: "cast", id });
  t.cast[0].block = { stats: { BOD: P("q8.bod") }, armor: [7, null, P("q8.armor")], gear: "x", skills: [null, { skill: "handguns", total: P("q8.total"), name: P("q8.skill") }], traits: 5 };
  const key = "shadows.table.v1." + t.meta.id;
  const app = boot({ storage: { "shadows.feature.gm": "on", [key]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null } } });
  app.$("[data-topen]").click();
  app.window.eval(`S.encOpen = ${JSON.stringify(e)}; renderTable();`);
  const open = app.$('[data-estats$="|more"]');
  assert.ok(open, "a row with a garbage block still offers quick stats");
  open.click();
  assert.equal(app.$("[data-estats-bod]").value, "", "HP is blank");
  assert.equal(app.$("[data-estats-armor]").value, "", "Armor is None from the catalog");
  assert.equal(app.$("[data-estats-cs]").value, "", "Combat Sense is blank");
  assert.equal(app.$("[data-estats-atkn]").value, "", "the attack's total is blank");
  assert.deepEqual(found(app), [], "no payload became markup");
  app.$("[data-estats-bod]").value = "4";
  app.$("[data-estats-bod]").dispatchEvent(new app.window.Event("change", { bubbles: true }));
  app.$("[data-estatsform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  const b = JSON.parse(app.window.eval("JSON.stringify(S.table.cast[0].block)"));
  assert.equal(b.stats.BOD, 4);
  assert.ok(b.skills.every(k => typeof k.total === "number" || k.total === null), "every total is a number or nothing");
  assert.ok(b.armor.every(l => typeof l === "string") && Array.isArray(b.gear) && Array.isArray(b.traits), "lists are lists");
  assert.deepEqual(found(app), [], "no payload became markup after Save");
  assert.deepEqual(app.errors, []);
});
function found(app) { return [...app.$("#main").querySelectorAll("[data-pwn]")].map(el => el.dataset.pwn); }

test("AE1: a junk stage or count on an own spell opens clean", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "arcanist";
  ch.panelData.grimoire = [
    { custom: true, "Spell Name": "a", stage: "banana", casts: 5 },
    { custom: true, "Spell Name": "b", stage: "improvised", casts: -4 },
    { custom: true, "Spell Name": "c", stage: "improvised", casts: "7" },
    { custom: true, "Spell Name": "d", stage: "improvised", casts: 2.9 },
    { custom: true, "Spell Name": "e", casts: 3 },
    { custom: true, "Spell Name": "f", stage: "mastered", casts: 3 },
    { custom: true, "Spell Name": "g", stage: "improvised", casts: 1e999 },
    { custom: true, "Spell Name": "h", stage: "improvised" },
    { spellId: "firebolt", stage: "improvised", casts: 4, notes: "" },
    { spellId: "firebolt2", stage: "mastered", notes: "" },
  ];
  const rows = Engine.migrate(JSON.parse(JSON.stringify(ch))).panelData.grimoire;
  const pick = i => [rows[i].stage, rows[i].casts];
  assert.deepEqual(pick(0), [undefined, undefined]);
  assert.deepEqual(pick(1), ["improvised", 0]);
  assert.deepEqual(pick(2), ["improvised", 0]);
  assert.deepEqual(pick(3), ["improvised", 2]);
  assert.deepEqual(pick(4), [undefined, undefined]);
  assert.deepEqual(pick(5), [undefined, undefined]);
  assert.deepEqual(pick(6), ["improvised", 0]);
  assert.deepEqual(pick(7), ["improvised", 0]);
  assert.equal(rows[8].stage, "known", "a book row took the own-spell stage");
  assert.equal(rows[8].casts, undefined);
  assert.equal(rows[9].stage, "mastered");
});

test("CH1: the TOL writers read a hostile count and answer, never throw (Decision 346)", () => {
  for (const archetype of ["arcanist", "vampire", "werewolf"]) {
    const c = Engine.migrate(hostileCharacter({ archetype }));
    let g, r;
    assert.doesNotThrow(() => { g = Engine.gainExhaustion(c, 1); r = Engine.restHours(c, 3); Engine.restRate(c); }, archetype);
    for (const x of [g, r]) assert.ok(x.ok === true || typeof x.why === "string", `${archetype}: a result or a reason`);
    if (archetype === "arcanist") assert.equal(g.ok, true);
  }
});

test("CH2a: a hostile cyberware comes out of migrate() safe, plays as absent where the body won't take it, and renders inert (Decision 347)", () => {
  const proto = JSON.parse('{"__proto__":{"polluted":1},"custom":true,"category":"implant","name":"proto","location":"torso"}');
  const rows = [7, null, "x", [], 3.5, { category: "frame" },
    { rid: "CY-AAAAAAAA", custom: true, category: "frame", name: P("frame"), location: "arm", side: P("side"), modSlots: "lots", energy: -5, price: -1, sanCost: 1e9,
      shop: { name: "x".repeat(10000), discount: 1e9, chopshop: "yes" }, notes: "n".repeat(10000), integrating: 99999, draws: P("draws") },
    { rid: "CY-AAAAAAAA", custom: true, category: "mod", name: "dup", frame: "CY-AAAAAAAA", modSlots: 0, location: "head", integrating: 5 },
    { rid: "CY-CCCCCCCC", custom: true, category: "mod", name: "orphan", frame: "CY-ZZZZZZZZ", modSlots: 2 },
    { rid: "CY-DDDDDDDD", custom: true, category: "implant", name: "x".repeat(10000), location: "torso", energy: "lots", price: "lots", sanCost: {} },
    { custom: true, category: "gadget", name: "unknown" }, { custom: true, category: "nci", class: "class-i" }, { custom: true, category: "nci", class: P("class") },
    { custom: true, category: "nci", class: "class-v", issued: "yes" }, proto, { id: P("catalog"), notes: 7 }];
  const make = archetype => { const c = hostileCharacter({ archetype }); c.cyberware = JSON.parse(JSON.stringify(rows)); c.cyberware[c.cyberware.length - 2] = proto; return c; };
  for (const bad of ["lots", { a: 1 }, 7, null, true]) assert.deepEqual([...Engine.migrate({ ...hostileCharacter(), cyberware: bad }).cyberware], [], `cyberware ${JSON.stringify(bad)}`);
  const m = Engine.migrate(make("professional"));
  assert.equal(Object.prototype.polluted, undefined, "no prototype pollution");
  const seen = new Set();
  for (const r of m.cyberware) {
    assert.ok(/^CY-[A-Za-z0-9]{8}$/.test(r.rid) && !seen.has(r.rid), "every row has its own id"); seen.add(r.rid);
    assert.equal(Object.prototype.hasOwnProperty.call(r, "__proto__"), false);
    if (r.id !== undefined) continue;
    const num = (v, lo, hi) => v === null ? true : Number.isInteger(v) && v >= lo && v <= hi;
    assert.ok(num(r.price, 0, 999999999) && num(r.integrating, 0, 9), JSON.stringify(r));
    assert.equal(typeof r.notes, "string"); assert.ok(r.notes.length <= 2000);
    if (r.category === "nci") continue;
    assert.ok(r.name.length >= 1 && r.name.length <= 80);
    assert.ok(num(r.energy, 0, 99) && !("modSlots" in r) && num(r.sanCost, 0, 20), JSON.stringify(r));
    assert.ok(r.draws === "sustained" || r.draws === "use");
    assert.ok(r.side === null || r.side === "left" || r.side === "right");
    if (r.shop) assert.ok(r.shop.name.length <= 80 && num(r.shop.discount, 0, 100) && typeof r.shop.chopshop === "boolean");
  }
  const by = n => m.cyberware.find(r => r.name === n);
  assert.equal(by("orphan").frame, null, "a Mod naming no Frame is kept, not in a Frame");
  assert.equal(by("dup").frame, "CY-AAAAAAAA", "a Mod keeps a Frame that's there");
  assert.equal(by("dup").integrating, 0, "a Mod takes no Integration");
  assert.ok(!("modSlots" in by("dup")), "a slot count in a file is dropped");
  assert.equal(m.cyberware.filter(r => r.category === "nci").length, 3, "three NCIs are kept; readers use the first");
  assert.equal(m.cyberware.some(r => r.name === "unknown"), false, "an unknown category is dropped");
  assert.equal(Engine.cyberware(m).extraNci.length, 2);
  assert.doesNotThrow(() => { Engine.nci(m); Engine.cyberware(m); Engine.chromeAllowed(m); Engine.issuedCyberware(m); });
  // Migrating twice changes nothing.
  assert.equal(JSON.stringify(Engine.migrate(JSON.parse(JSON.stringify(m))).cyberware), JSON.stringify(m.cyberware));
  // An Arcanist's file with an NCI: it plays as absent and says why, and its own TOL stays its own.
  const arc = Engine.migrate(make("arcanist"));
  const off = Engine.nci(arc);
  assert.equal(off.off, true); assert.equal(typeof off.why, "string"); assert.ok(off.why.length > 0);
  assert.equal(Engine.archPanels(arc).filter(p => p.tol === true).length, 1);
  assert.equal(Engine.archPanels(arc).find(p => p.tol === true).overMax, "cascade");
  // A body that takes none and carries a file's NCI has no TOL from it.
  const vamp = Engine.migrate(make("vampire"));
  assert.equal(Engine.nci(vamp).off, true);
  assert.equal(Engine.tolLeft(vamp), null);
  // Rendered, none of it is markup.
  for (const archetype of ["professional", "arcanist", "vampire"]) {
    const app = openSheet(Engine.migrate(make(archetype)), "loadout");
    assert.equal(app.$("[data-pwn]"), null, `${archetype}: hostile cyberware rendered as markup`);
    const box = app.doc.createElement("div"); box.innerHTML = app.window.renderPrintView(activeChar(app));
    assert.equal(box.querySelector("[data-pwn]"), null, `${archetype}: print rendered markup`);
    assert.deepEqual(app.errors, [], archetype);
  }
});

test("CH2a: an NCI whose class the rules don't list plays as absent: no TOL tracker, powered parts dead (Decision 347)", () => {
  const c = Engine.migrate(hostileCharacter({ archetype: "professional" }));
  c.creation = c.creation || {};
  c.cyberware = [{ rid: "CY-AAAAAAAA", custom: true, category: "nci", class: "class-ix" },
    { rid: "CY-BBBBBBBB", custom: true, category: "implant", name: "Arm blade", location: "arm", side: "left", energy: 2 }];
  const m = Engine.migrate(JSON.parse(JSON.stringify(c)));
  const n = Engine.cyberware(m).nci;
  assert.ok(n && n.missing === true && n.off === true, "the orphan NCI is named, not run");
  assert.equal(Engine.tolLeft(m), null, "an unknown class gives no TOL tracker");
  assert.equal(Engine.archPanels(m).some(p => p.tol === true), false);
  const blade = Engine.cyberware(m).byLocation.flatMap(g => g.rows).find(r => r.name === "Arm blade");
  assert.ok(blade && blade.powered === true && blade.dead === "Needs an NCI to run.", "a powered part reads dead without a working NCI");
});

test("CH3: a hostile trackers.chrome comes out of migrate() safe (Decision 349)", () => {
  const rows = () => [{ rid: "CY-NNNNNNNN", custom: true, category: "nci", class: "class-ii" },
    { rid: "CY-BOOSTER1", custom: true, category: "implant", name: "Booster", location: "torso", energy: 3 },
    { rid: "CY-LAZCANN1", custom: true, category: "mod", name: "Laz", frame: "CY-FRAME001", modSlots: 1, energy: 2, draws: "use" },
    { rid: "CY-FRAME001", custom: true, category: "frame", name: "Arm", location: "arm", side: "left", modSlots: 2 }];
  const junk = JSON.parse('{"on":["CY-XXXXXXXX",5,"CY-BOOSTER1","CY-BOOSTER1","CY-LAZCANN1","CY-NNNNNNNN"],"billed":"x","uses":{"__proto__":1,"CY-LAZCANN1":500,"CY-BOOSTER1":2},"acted":"yes"}');
  const ch = hostileCharacter({ archetype: "professional" }); ch.cyberware = rows(); ch.trackers.chrome = junk;
  const m = Engine.migrate(ch);
  same(m.trackers.chrome, { on: ["CY-BOOSTER1"], billed: ["CY-BOOSTER1"], uses: { "CY-LAZCANN1": 99 }, aux: false, auxTH: 0, emsSpent: 0 });
  assert.equal(Object.prototype.polluted, undefined);
  same(Engine.migrate(JSON.parse(JSON.stringify(m))).trackers.chrome, m.trackers.chrome, "migrating twice changes nothing");
  // Another character's part, a number for the whole tracker, and a character with no NCI.
  for (const bad of [7, "x", null, [], { on: "CY-BOOSTER1" }, { uses: [1, 2] }]) {
    const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows(); c.trackers.chrome = bad;
    const out = Engine.migrate(c).trackers.chrome;
    same(Object.keys(out), ["on", "billed", "uses", "aux", "auxTH", "emsSpent"], JSON.stringify(bad));
    same(out.on, []);
  }
  // A use count is a number or a digit string of at least 1; 0, negatives, null, booleans and text are dropped, not turned into one use.
  for (const junkUse of [0, -2, null, true, false, "abc", "", "0", "-3", [], {}, NaN]) {
    const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows(); c.trackers.chrome = { on: [], billed: [], uses: { "CY-LAZCANN1": junkUse } };
    same(Engine.migrate(c).trackers.chrome.uses, {}, "dropped: " + JSON.stringify(junkUse));
  }
  for (const [good, want] of [[2, 2], ["3", 3], [2.9, 2], [500, 99]]) {
    const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows(); c.trackers.chrome = { uses: { "CY-LAZCANN1": good } };
    same(Engine.migrate(c).trackers.chrome.uses, { "CY-LAZCANN1": want }, "kept: " + JSON.stringify(good));
  }
  const stranger = hostileCharacter({ archetype: "professional" }); stranger.cyberware = rows(); stranger.trackers.chrome = { on: ["CY-OTHER001"], billed: ["CY-OTHER001"], uses: { "CY-OTHER001": 3 } };
  same(Engine.migrate(stranger).trackers.chrome, { on: [], billed: [], uses: {}, aux: false, auxTH: 0, emsSpent: 0 }, "a part of another character's is dropped");
  const none = hostileCharacter({ archetype: "professional" }); none.cyberware = rows().slice(1); none.trackers.chrome = JSON.parse(JSON.stringify(junk));
  const nm = Engine.migrate(none);
  assert.equal(Engine.chromeRun(nm).show, false);
  assert.doesNotThrow(() => { Engine.chromeBill(nm); Engine.chromeGrants(nm); Engine.resolveReset(nm, {}); Engine.logSession(nm, {}); });
});

test("CH3: hostile grants come out of migrate() safe, the part kept (Decision 350)", () => {
  const ok = n => ({ type: "checkMod", skills: ["awareness"], amount: n });
  const grants = ["x", { type: "stat", stat: "XYZ", plus: 2 }, { type: "stat", stat: "BOD", plus: 40 }, { type: "checkMod", skills: ["nope"], amount: 2 }, { type: "kicker" }, null,
    ok(1), ok(2), ok(3), ok(4), ok(5), ok(6), ok(7)];
  for (const archetype of ["professional", "arcanist"]) {
    const ch = hostileCharacter({ archetype });
    ch.cyberware = [{ rid: "CY-PART0001", custom: true, category: "implant", name: "Lace", location: "torso", grants }];
    const out = Engine.migrate(ch).cyberware[0];
    assert.equal(out.name, "Lace", `${archetype}: the part is kept`);
    same(out.grants, [{ type: "stat", stat: "BOD", plus: 10 }, ok(1), ok(2), ok(3), ok(4), ok(5)], archetype);
  }
  for (const bad of ["x", 5, { a: 1 }, null, true]) {
    const ch = hostileCharacter({ archetype: "professional" });
    ch.cyberware = [{ rid: "CY-PART0001", custom: true, category: "implant", name: "Lace", location: "torso", grants: bad }];
    assert.equal("grants" in Engine.migrate(ch).cyberware[0], false, JSON.stringify(bad));
  }
  // Skills: junk ids dropped, at most three kept; a catalog row and the NCI keep none.
  const ch = hostileCharacter({ archetype: "professional" });
  ch.cyberware = [{ rid: "CY-PART0001", custom: true, category: "implant", name: "Lace", location: "torso", grants: [{ type: "checkMod", skills: ["awareness", "awareness", "investigation", 4, "stealth", "athletics"], amount: 2.9 }] },
    { rid: "CY-NCI00001", custom: true, category: "nci", class: "class-i", grants: [ok(1)] }, { id: "catalog", grants: [ok(1)] }];
  const m = Engine.migrate(ch).cyberware;
  same(m[0].grants, [{ type: "checkMod", skills: ["awareness", "investigation", "stealth"], amount: 2 }]);
  assert.equal("grants" in m[1], false); assert.equal("grants" in m[2], false);
});

// ── CH4 (Decisions 351, 352, 353): the four keys schema 0.43 adds, each with its own junk ──
const ch4rows = () => [{ rid: "CY-NNNNNNNN", custom: true, category: "nci", class: "class-ii" },
  { rid: "CY-BOOSTER1", custom: true, category: "implant", name: "Booster", location: "torso", energy: 3 },
  { rid: "CY-SPRING01", custom: true, category: "implant", name: "Spring Blade", location: "arm", side: "left", singleUse: true },
  { rid: "CY-PASSIVE1", custom: true, category: "implant", name: "Passive", location: "head" }];
const ch4chrome = chrome => { const c = hostileCharacter({ archetype: "professional" }); c.cyberware = ch4rows(); c.trackers.chrome = chrome; return Engine.migrate(c).trackers.chrome; };
const ch4timer = over => ({ from: "limb-desync", rounds: 2, ...over });

test("CH4: aux comes out true only when it is exactly true (Decision 351)", () => {
  for (const bad of ["yes", 1, null, {}, [], "true", 0, undefined]) same(ch4chrome({ aux: bad, auxTH: 5 }).aux, false, JSON.stringify(bad));
  same(ch4chrome({ aux: true, auxTH: 5 }).aux, true);
});

test("CH4: auxTH comes out a whole number from 0 to 99, and 0 when not on Aux (Decision 351)", () => {
  for (const [bad, want] of [[-1, 0], [500, 99], ["x", 0], [2.9, 2], [true, 0], [null, 0], [{}, 0], [NaN, 0], ["3", 3], [Infinity, 0]]) same(ch4chrome({ aux: true, auxTH: bad }).auxTH, want, "on Aux: " + JSON.stringify(bad));
  for (const any of [3, 99, "x", -1]) same(ch4chrome({ aux: false, auxTH: any }).auxTH, 0, "off Aux: " + JSON.stringify(any));
});

test("CH4: emsSpent comes out a whole number from 0 to 9 (Decision 353)", () => {
  for (const [bad, want] of [[-3, 0], [40, 9], ["2", 2], [null, 0], ["x", 0], [true, 0], [2.7, 2], [[], 0], [{}, 0]]) same(ch4chrome({ emsSpent: bad }).emsSpent, want, JSON.stringify(bad));
});

// EN3: the timers moved to trackers.timers, and a file from before still carries them in the chrome tracker.
const ch4timers = chrome => { const c = hostileCharacter({ archetype: "professional" }); c.cyberware = ch4rows(); c.trackers.chrome = chrome; return { timers: Engine.migrate(c).trackers.timers }; };

test("CH4: a hostile timers list comes out of migrate() safe (Decision 352)", () => {
  for (const bad of ["x", 7, null, {}, true]) same(ch4timers({ timers: bad }).timers, [], JSON.stringify(bad));
  same(ch4timers({ timers: Array.from({ length: 13 }, () => ch4timer({})) }).timers.length, 12, "capped at 12");
  const dropped = [ch4timer({ from: "nope" }), ch4timer({ from: undefined }), ch4timer({ from: 7 }), ...[0, 11, "x", null, 1.5, -1, true, "2"].map(rounds => ch4timer({ rounds })),
    ch4timer({ rid: "CY-OTHER001" }), ch4timer({ rid: 5 }), ch4timer({ location: "wing" }), ch4timer({ location: 5 }), ch4timer({ rids: ["CY-OTHER001"] }), "x", 5, null, []];
  for (const t of dropped) same(ch4timers({ timers: [t] }).timers, [], "dropped: " + JSON.stringify(t));
  same(ch4timers({ timers: [ch4timer({ location: "arm", side: "up" })] }).timers, [{ from: "limb-desync", rounds: 2, location: "arm" }], "a bad side is a dropped key");
  same(ch4timers({ timers: [ch4timer({ location: "head", side: "left" })] }).timers, [{ from: "limb-desync", rounds: 2, location: "head" }], "a side on a location with none is dropped");
  same(ch4timers({ timers: [ch4timer({ location: "arm", side: "left", cond: "yes" })] }).timers[0].cond, undefined);
  same(ch4timers({ timers: [ch4timer({ location: "arm", side: "left", cond: true })] }).timers[0].cond, true);
  same(ch4timers({ timers: [ch4timer({ extra: "x", acted: 1 })] }).timers, [{ from: "limb-desync", rounds: 2 }], "an extra key is dropped");
  same(ch4timers({ timers: [{ from: "sensor-drop", rounds: 2, rids: ["CY-OTHER001", "CY-BOOSTER1", "CY-BOOSTER1", 7] }] }).timers, [{ from: "sensor-drop", rounds: 2, rids: ["CY-BOOSTER1"] }]);
  same(ch4timers({ timers: [{ from: "sensor-drop", rounds: 2, rids: [] }] }).timers, [{ from: "sensor-drop", rounds: 2, rids: [] }], "nothing to drop is a timer");
  same(ch4timers({ timers: [{ from: "sensor-drop", rounds: 3, rid: "CY-BOOSTER1" }] }).timers, [{ from: "sensor-drop", rounds: 3, rid: "CY-BOOSTER1" }]);
  const m = ch4timers({ timers: [ch4timer({ rounds: 10 })] });
  same(m.timers[0].rounds, 10);
});

test("CH4: the whole tracker is exactly six keys, and migrating twice changes nothing (Decisions 351 to 353)", () => {
  const junk = { on: ["CY-BOOSTER1"], aux: true, auxTH: "4", emsSpent: 1, acted: "yes", timers: [ch4timer({ location: "arm", side: "left", cond: true, junk: 1 })], __proto__: { x: 1 } };
  const out = ch4chrome(JSON.parse(JSON.stringify(junk)));
  same(Object.keys(out), ["on", "billed", "uses", "aux", "auxTH", "emsSpent"]);
  same([out.aux, out.auxTH, out.emsSpent, ch4timers(JSON.parse(JSON.stringify(junk))).timers], [true, 4, 1, [{ from: "limb-desync", rounds: 2, location: "arm", side: "left", cond: true }]]);
  const c = hostileCharacter({ archetype: "professional" }); c.cyberware = ch4rows(); c.trackers.chrome = JSON.parse(JSON.stringify(junk));
  const m = Engine.migrate(c);
  same(Engine.migrate(JSON.parse(JSON.stringify(m))).trackers.chrome, m.trackers.chrome);
  // Every reader survives it, with and without an NCI.
  for (const rows of [ch4rows(), ch4rows().slice(1)]) {
    const h = hostileCharacter({ archetype: "professional" }); h.cyberware = rows; h.trackers.chrome = JSON.parse(JSON.stringify(junk));
    const mm = Engine.migrate(h);
    assert.doesNotThrow(() => { Engine.chromeRun(mm); Engine.chromeCapacity(mm); Engine.resolveReset(mm, {}); Engine.logSession(mm, {}); Engine.emPulse(mm); Engine.systemFailureCheck(mm, {}); });
  }
});

test("CH4: a hostile spent comes out of migrate() safe (Decision 353)", () => {
  const run = rows => { const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows; return Engine.migrate(c).cyberware; };
  const base = { custom: true, category: "implant", name: "Spring Blade", location: "arm", side: "left" };
  for (const bad of ["yes", 1, "true", null, {}, [], 0]) assert.equal("spent" in run([{ rid: "CY-SPRING01", ...base, singleUse: true, spent: bad }])[0], false, JSON.stringify(bad));
  assert.equal("spent" in run([{ rid: "CY-SPRING01", ...base, spent: true }])[0], false, "on a part that isn't single-use");
  assert.equal(run([{ rid: "CY-SPRING01", ...base, singleUse: true, spent: true }])[0].spent, true);
  assert.equal("spent" in run([{ rid: "CY-NNNNNNNN", custom: true, category: "nci", class: "class-i", spent: true }])[0], false, "on the NCI");
  // A catalog row is the part's id and its choices (Decision 357): a part the data doesn't hold keeps a strict true, a known one that can't be spent drops it.
  assert.equal("spent" in run([{ rid: "CY-CATALOG1", id: "jolt-fist", spent: true }])[0], false, "on a catalog part that isn't single-use");
  assert.equal(run([{ rid: "CY-CATALOG2", id: "some-catalog-part", spent: true }])[0].spent, true, "on an id the data doesn't hold");
  assert.equal("spent" in run([{ rid: "CY-CATALOG2", id: "some-catalog-part", spent: "yes" }])[0], false);
});

// ── CH2b (Decisions 354, 355): the one stored field schema 0.44 adds, and the tick a category may carry ──
const ch2bSan = v => { const c = hostileCharacter({ archetype: "professional" }); if (v === undefined) delete c.progression.sanBought; else c.progression.sanBought = v; return Engine.migrate(c); };

test("CH2b: progression.sanBought comes out a whole number from 0 to 95 (Decision 355)", () => {
  for (const [bad, want] of [[3, 3], ["4", 4], [" 5 ", 5], [2.7, 2], [-1, 0], [NaN, 0], [Infinity, 0], [true, 0], [false, 0], ["x", 0], ["-3", 0], ["1e2", 0], [{}, 0], [[], 0], [[7], 0], [null, 0], [1000, 95], [95, 95], [96, 95], ["9999", 95], [0, 0]])
    assert.equal(ch2bSan(bad).progression.sanBought, want, JSON.stringify(bad));
  assert.equal(ch2bSan(undefined).progression.sanBought, 0, "missing");
  const once = ch2bSan(40), twice = Engine.migrate(JSON.parse(JSON.stringify(once)));
  assert.equal(twice.progression.sanBought, 40, "migrating twice changes nothing");
});

test("CH2b: a restorative tick survives migrate() on a Frame only, and only as a strict true (Decision 354, CHQ81)", () => {
  const run = (category, restorative, extra = {}) => { const c = hostileCharacter({ archetype: "professional" });
    c.cyberware = [{ rid: "CY-FRAME001", custom: true, category: "frame", name: "Arm", location: "arm", side: "left", modSlots: 2 },
      { rid: "CY-PART0001", custom: true, category, name: "Part", location: "torso", frame: category === "mod" || category === "feature" ? "CY-FRAME001" : null, modSlots: 1, sanCost: 4, restorative, ...extra }];
    return Engine.migrate(c).cyberware.find(r => r.rid === "CY-PART0001"); };
  for (const cat of ["implant", "upgrade", "mod", "feature"]) assert.equal(run(cat, true).restorative, false, cat);
  const frame = (restorative, extra) => { const c = hostileCharacter({ archetype: "professional" }); c.cyberware = [{ rid: "CY-FRAME001", custom: true, category: "frame", name: "Arm", location: "arm", side: "left", modSlots: 2, restorative, ...extra }]; return Engine.migrate(c).cyberware[0].restorative; };
  assert.equal(frame(true), true);
  for (const bad of ["yes", 1, "true", null, {}, [], 0, "false"]) assert.equal(frame(bad), false, JSON.stringify(bad));
  // The NCI and a catalog row carry no tick at all.
  const c = hostileCharacter({ archetype: "professional" });
  c.cyberware = [{ rid: "CY-NNNNNNNN", custom: true, category: "nci", class: "class-i", restorative: true, sanCost: 9 }, { rid: "CY-CATALOG1", id: "jolt-fist", restorative: true, sanCost: 9 }];
  for (const r of Engine.migrate(c).cyberware) assert.equal("restorative" in r, false, r.rid);   // a catalog row too, where the part's category has no tick (Decision 357)
});

test("CH2b: migrate() keeps the loss of a 0.43 file with chrome as stored, and a junk sanCost charges nothing (CHQ84)", () => {
  const c = hostileCharacter({ archetype: "professional" });
  c.meta.schemaVersion = "0.43";
  c.cyberware = [{ rid: "CY-PART0001", custom: true, category: "implant", name: "Lace", location: "torso", sanCost: 3 }, { rid: "CY-PART0002", custom: true, category: "implant", name: "Junk", location: "head", sanCost: "lots" }];
  c.trackers.san = { loss: 8 };
  const m = Engine.migrate(c);
  assert.equal(m.trackers.san.loss, 8, "the loss is never written by migrate");
  assert.equal(Engine.chromeSan(m).take, 3);
  c.trackers.san = { loss: "x" };
  assert.doesNotThrow(() => Engine.chromeSan(Engine.migrate(c)));
});

// ── CH5 (Decision 356): the three stored fields schema 0.45 adds ──
test("CH5: migrate keeps rejected, postOp and trauma in range", () => {
  const nci = { rid: "CY-NNNNNNNN", custom: true, category: "nci", class: "class-i" };
  const part = (rid, extra) => ({ rid, custom: true, category: "implant", name: rid, location: "torso", ...extra });
  const chop = { name: "Rip", chopshop: true, discount: 20 };
  const read = (rows, trauma, chrome) => { const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows; c.trackers.chrome = chrome || { trauma }; return Engine.migrate(c); };
  const rows = m => Object.fromEntries(m.cyberware.map(r => [r.rid, r]));
  const m = rows(read([{ ...nci, rejected: true }, part("CY-PART0001", { rejected: true }), part("CY-PART0002", { rejected: "yes" }), part("CY-PART0003", { rejected: 1 }), part("CY-PART0004", { rejected: {} }),
    { rid: "CY-CATALOG1", id: "jolt-fist", rejected: true, postOp: true }, part("CY-PART0005", { shop: chop, postOp: true }), part("CY-PART0006", { shop: { name: "Clinic" }, postOp: true }),
    part("CY-PART0007", { shop: chop, postOp: "true" }), part("CY-PART0008", { postOp: true }), part("CY-PART0009", { rejected: null, postOp: [] })]));
  assert.equal(m["CY-NNNNNNNN"].rejected, true, "the NCI");
  assert.equal(m["CY-PART0001"].rejected, true);
  for (const id of ["CY-PART0002", "CY-PART0003", "CY-PART0004", "CY-PART0009"]) assert.equal("rejected" in m[id], false, id);
  assert.equal(m["CY-CATALOG1"].rejected, true, "a catalog row carries Rejection (Decision 357)");
  assert.equal("postOp" in m["CY-CATALOG1"], false, "and a first-check mark only where the row names a chopshop");
  assert.equal(m["CY-PART0005"].postOp, true);
  for (const id of ["CY-PART0006", "CY-PART0007", "CY-PART0008", "CY-PART0009"]) assert.equal("postOp" in m[id], false, id);
  const t = x => read([nci], x).trackers.chrome;
  same(t(["failure", "massive", "failure", "x", 3]).trauma, ["massive", "failure"]);
  same(t(["chopshop", null, {}, [], "massive"]).trauma, ["massive", "chopshop"]);
  for (const bad of ["massive", [], {}, 5, null, ["x"], [1, null]]) assert.equal("trauma" in t(bad), false, JSON.stringify(bad));
  // A 0.44 file with chrome and no marks round-trips unchanged except the schema stamp, and has no trauma key.
  const old = hostileCharacter({ archetype: "professional" }); old.meta.schemaVersion = "0.44"; old.cyberware = [nci, part("CY-PART0001", {})];
  const a = Engine.migrate(JSON.parse(JSON.stringify(old))), b = Engine.migrate(JSON.parse(JSON.stringify(a)));
  same(b, a, "migrating twice changes nothing");
  assert.equal(a.meta.schemaVersion, "0.51");
  assert.equal("trauma" in a.trackers.chrome, false);
  assert.equal(a.cyberware.some(r => "rejected" in r || "postOp" in r), false);
  // Totality on the junk.
  assert.doesNotThrow(() => { Engine.chromeUpkeep(a); Engine.maintainCyberware(a, { passed: true }); Engine.logSession(a, { title: "t", downtime: { rejection: "fail", rids: [5, null, "CY-PART0001"] } }); });
});

test("CH6: a hostile Body Shop row comes out of migrate() as an id and choices, reads safely, and renders inert (Decision 357)", () => {
  const rows = () => [
    { rid: "CY-AAAAAAAA", id: "arm-hand-replacement", side: "up", sanCost: 99, grants: [{ type: "stat", stat: "BOD", plus: 99 }], energy: 99, modSlots: 9, price: 5, effect: "<img data-pwn>", notes: "n".repeat(10000) },
    { rid: "CY-BBBBBBBB", id: "jolt-fist", frame: "CY-ZZZZZZZZ", shop: { name: "x".repeat(10000), discount: 1e9, chopshop: "yes" }, restorative: "yes" },
    { rid: "CY-CCCCCCCC", id: "x".repeat(1000), sanCost: 5, frame: "CY-AAAAAAAA" },
    { rid: "CY-DDDDDDDD", id: P("catalog"), notes: 7 },
    { rid: "CY-EEEEEEEE", id: "cyber-oculus", side: "left", sanCost: -3 }];
  const c = hostileCharacter({ archetype: "professional" }); c.cyberware = rows();
  const m = Engine.migrate(JSON.parse(JSON.stringify(c)));
  const by = rid => m.cyberware.find(r => r.rid === rid);
  const keep = ["rid", "id", "side", "frame", "sanCost", "restorative", "shop", "integrating", "issued", "spent", "rejected", "postOp", "notes"];
  for (const r of m.cyberware) for (const k of Object.keys(r)) assert.ok(keep.includes(k), `a stored catalog row keeps no ${k}`);
  const arm = by("CY-AAAAAAAA");
  assert.ok(arm.side === undefined || arm.side === null || arm.side === "left" || arm.side === "right");
  assert.ok(arm.sanCost === undefined || (Number.isInteger(arm.sanCost) && arm.sanCost >= 0 && arm.sanCost <= 20));
  assert.ok(arm.notes.length <= 2000);
  const fist = by("CY-BBBBBBBB");
  assert.equal(fist.frame, undefined, "a Frame that isn't there is dropped from a catalog row");
  if (fist.shop) assert.ok(fist.shop.name.length <= 80 && fist.shop.discount >= 0 && fist.shop.discount <= 100 && typeof fist.shop.chopshop === "boolean");
  assert.equal(JSON.stringify(Engine.migrate(JSON.parse(JSON.stringify(m))).cyberware), JSON.stringify(m.cyberware), "migrate is idempotent");
  assert.doesNotThrow(() => {
    Engine.cyberware(m); Engine.chromeSan(m); Engine.chromeRun(m); Engine.chromeUpkeep(m); Engine.chromeAttacks(m); Engine.naturalAttacks(m); Engine.naturalArmor(m); Engine.grants(m); Engine.derived(m);
    for (const id of ["arm-hand-replacement", "jolt-fist", "nope", "", null, 7, {}]) { Engine.catalogFits(m, id); Engine.installCatalog(JSON.parse(JSON.stringify(m)), id, { frame: {}, side: {}, sanCost: {}, shop: 7 }, { buy: true }); }
    Engine.catalogFits(null, "jolt-fist"); Engine.installCatalog(null, "jolt-fist"); Engine.installCatalog({}, "jolt-fist", null);
  });
  assert.equal(Engine.installCatalog(JSON.parse(JSON.stringify(m)), "jolt-fist", { frame: {} }).ok, false);
  const app = openSheet(m, "loadout");
  assert.equal(app.$("[data-pwn]"), null, "a part's own text is data, not markup");
  assert.deepEqual(app.errors, []);
  const main = openSheet(m, "main");
  assert.deepEqual(main.errors, []);
});

test("EN1 10: hostile trackers.encounter comes out null or in range (Decision 359)", () => {
  const make = (enc, locked = true) => {
    const ch = Engine.newCharacter(); ch.creation.locked = locked;
    ch.audit = [1, 2, 3, 4].map(seq => ({ seq, date: "2026-01-01T00:00:00.000Z", kind: "edit", label: "x", patch: [] }));
    ch.trackers.encounter = enc; return JSON.parse(JSON.stringify(Engine.migrate(ch).trackers.encounter));
  };
  assert.deepEqual(make("x"), null);
  assert.deepEqual(make([]), null);
  assert.deepEqual(make({ round: -5 }), { round: 1, from: 4, at: 4 });
  assert.deepEqual(make({ round: 1e9, from: "7" }), { round: 999, from: 4, at: 4 });
  assert.deepEqual(make({ round: 2.7, from: 999999, junk: 1 }), { round: 2, from: 4, at: 4 });
  assert.deepEqual(make({ round: 2, from: 2 }), { round: 2, from: 2, at: 4 });
  assert.deepEqual(make({ round: 2, from: 2, at: 3 }), { round: 2, from: 2, at: 3 });
  assert.deepEqual(make({ round: 2, from: 3, at: 1 }), { round: 2, from: 3, at: 3 }, "at is never below from");
  assert.deepEqual(make({ round: 2, from: 2, at: 99 }), { round: 2, from: 2, at: 4 }, "at past the log is held to it");
  assert.deepEqual(make({ round: 2, from: 0 }), { round: 2, from: 4, at: 4 });
  assert.deepEqual(make({ round: 3, from: 2 }, false), null);
  assert.deepEqual(make({ round: "x" }, false), null);
});

test("EN1 10b: Undo gates trackers.encounter like a load does (Decision 359)", () => {
  const ch = Engine.newCharacter(); ch.creation.locked = true;
  const before = JSON.parse(JSON.stringify(ch));
  ch.audit = [{ seq: 1, date: "2026-01-01T00:00:00.000Z", kind: "edit", label: "x",
    patch: [{ op: "set", path: ["trackers", "encounter"], before: { round: 1e12, from: -4, junk: 1 } }] }];
  ch.trackers.encounter = null;
  assert.equal(Engine.undoLastAction(ch).ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(ch.trackers.encounter)), { round: 999, from: 0, at: 0 });
  assert.ok(before);
});

test("EN3 14: a hostile timers list is safe on load and on Undo (Decision 366)", () => {
  const make = timers => {
    const ch = Engine.newCharacter(); ch.creation.locked = true; ch.trackers.timers = timers;
    return JSON.parse(JSON.stringify(Engine.migrate(ch).trackers.timers));
  };
  assert.deepEqual(make("x"), []);
  assert.deepEqual(make({ rounds: 3 }), []);
  assert.deepEqual(make([null, 3, "x", [], {}, { rounds: 3 }, { effect: "__proto__", rounds: 0 }]), []);
  // Two kinds at once, a stranger's effect, a huge count and `of` under `rounds`: each comes out typed, or not at all.
  for (const list of [
    [{ from: "limb-desync", condition: "stunned", effect: "true-faith", rounds: 2 }],
    [{ effect: P("timer.effect"), rounds: 1e9, of: 1, every: 1e9 }],
    [{ effect: "__proto__", rounds: 4, of: 1, every: 1 }],
    [{ condition: P("timer.condition"), location: P("timer.loc"), rounds: 1e9 }],
    [{ effect: "nanomed-kit", rounds: "9", of: -1, every: "x" }],
  ]) for (const t of make(list)) {
    assert.ok(t.rounds >= 1 && t.rounds <= 99, JSON.stringify(t));
    if ("of" in t) assert.ok(t.of >= t.rounds && t.of <= 99 && t.every >= 1 && t.every <= 5, JSON.stringify(t));
    assert.equal([t.from, t.condition, t.effect].filter(v => v !== undefined).length, 1, JSON.stringify(t));
    for (const k of Object.keys(t)) assert.ok(["from", "condition", "effect", "rounds", "of", "every", "location", "side", "cond"].includes(k), k);
  }
  assert.ok(make(Array.from({ length: 40 }, (_, i) => ({ effect: `e${i}`, rounds: 1 }))).length <= 24);
  assert.equal(({}).rounds, undefined);
  // The list under both keys: the new one is kept, the old one goes.
  const both = Engine.newCharacter(); both.trackers.timers = [{ effect: "true-faith", rounds: 3 }];
  both.trackers.chrome.timers = [{ from: "limb-desync", rounds: 2 }];
  const got = Engine.migrate(both).trackers;
  assert.equal("timers" in got.chrome, false);
  assert.ok(got.timers.length >= 1);
  // Undo goes through the same gate.
  const ch = Engine.newCharacter(); ch.creation.locked = true;
  ch.advantages.push({ id: "true-faith", rank: 1 });
  ch.audit = [{ seq: 1, date: "2026-01-01T00:00:00.000Z", kind: "edit", label: "x",
    patch: [{ op: "set", path: ["trackers", "timers"], before: [{ effect: "true-faith", rounds: 1e12 }, { effect: "true-faith", rounds: 99, junk: 1 }, "x"] }] }];
  assert.equal(Engine.undoLastAction(ch).ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(ch.trackers.timers)), [{ effect: "true-faith", rounds: 99 }]);
});

test("EN4 13: a hostile uses is safe on load and on Undo", () => {
  const locked = () => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = "professional"; ch.creation.locked = true;
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
    return ch;
  };
  const load = uses => Engine.migrate(JSON.parse(`{"trackers":{"uses":${uses}},"creation":{"locked":true}}`)).trackers.uses;
  for (const bad of ["[]", "5", '"x"', "null", '{"__proto__":{"a":1}}', '{"__proto__":2}', '{"constructor":2}', '{"nine-lives":-1}', '{"nine-lives":1.5}',
    '{"nine-lives":"2"}', '{"nine-lives":1e9}', '{"nine-lives":0}', '{"stranger":1}', '{"nine-lives:rifles":1}', '{"untouchable:rifles":1}',
    '{"favored-skill":1}', '{"favored-skill:nope":1}', '{"untouchable":1}'])
    assert.equal(JSON.stringify(load(bad)), "{}", bad);
  assert.equal(JSON.stringify(load('{"nine-lives":3}')), '{"nine-lives":3}', "an ever count is kept with no advantage held");
  // Undo: a patch the file wrote can't get past the same gate.
  const ch = locked();
  ch.audit = [{ seq: 1, date: "2026-12-22", kind: "tracker", label: "x", patch: [{ type: "scalar", path: ["trackers", "uses"], before: { "stranger": 4, "nine-lives": "9", "untouchable": 1 } }] }];
  Engine.undoLastAction(ch);
  assert.equal(JSON.stringify(ch.trackers.uses), "{}");
});

// ── The wrap-up reads the log, and the log is a file's (EN5, Decisions 124, 373) ──
function hostileLog() {
  const ch = Engine.newCharacter();
  for (const s of D.stats) ch.stats[s.id].base = 6;
  ch.identity.archetype = "arcanist"; ch.creation.locked = true;
  ch.armor = [{ id: "kevlar-vest", integrityLoss: 0, notes: P("log.armor"), worn: true, scrapped: false, upgrades: [] }];
  const at = (...path) => before => ({ type: "scalar", path, before, after: 1 });
  const trackers = at("trackers"), conditions = at("trackers", "conditions"), gear = at("gear"), enc = at("trackers", "encounter");
  let n = 0;
  const entry = (patch, seq) => ({ seq: seq === undefined ? ++n : (n++, seq), date: "2026-12-22T00:00:00.000Z", kind: "encounter", label: P("log.label." + n), patch });
  ch.audit = [
    entry([enc(null)]),                                              // 1: Start
    entry([trackers(5), trackers("x"), trackers(null)]),
    entry([conditions(7), conditions(P("log.cond")), conditions([{ id: P("log.cond.id") }, 5, null])]),
    entry([gear(3), gear(P("log.gear")), gear([{ id: "quickstitch", qty: P("log.qty") }, null])]),
    entry([enc({ round: 2, from: "1" })]),                           // 5: an End whose Start is a string
    entry([enc({ round: 2, from: 6 })]),                             // 6: an End that points at itself
    entry([enc(null)], 7),                                           // two entries with one seq
    entry([enc({ round: P("log.round"), from: P("log.from") })], 7),
    entry([{ type: "scalar", path: ["__proto__", "pwn"], before: 1 }, { type: "array", op: "removeAt", path: ["gear"], index: "x", item: 5 }, null, 5]),
    entry([enc({ round: 3, from: 7 })]),                             // 10: an End with a Start
    entry([enc(null)]),                                              // 11: the fight that's open
  ];
  ch.trackers.encounter = { round: 4, from: 11, uses: {} };
  return ch;
}

test("a hostile Activity Log adds up or says it can't: nothing throws, and the character isn't touched", () => {
  const ch = Engine.migrate(hostileLog());
  const was = JSON.stringify(ch);
  const open = Engine.encounterSummary(ch);
  const ends = ch.audit.map(e => Engine.encounterSummary(ch, e.seq));
  for (const s of [open, ...ends, Engine.encounterSummary(ch, "x"), Engine.encounterSummary(ch, 1e9)]) {
    assert.equal(typeof s.ok, "boolean");
    for (const k of ["rounds", "damage", "massive", "san", "luck", "sfr", "exhaustion"]) assert.ok(Number.isSafeInteger(s[k]) && s[k] >= 0, `${k}: ${s[k]}`);
    for (const k of ["gained", "shed", "uses", "running", "took"]) assert.ok(Array.isArray(s[k]), k);
  }
  Engine.endEffects(ch); Engine.sceneConditions(ch); Engine.wearAsked(ch);
  for (const e of ch.audit) Engine.closedEncounter(e);
  assert.equal(JSON.stringify(ch), was, "a reader wrote to the character");
  assert.equal(({}).pwn, undefined, "a patch path reached Object.prototype");
});

test("a hostile Activity Log's The fight and End's form draw every name as text", () => {
  const app = openSheet(hostileLog(), "progression", { storage: { "shadows.feature.encounter": "on" } });
  const stored = () => JSON.stringify(activeChar(app));
  const was = stored();
  const found = [];
  const seqs = app.$$("#main [data-wrapup]").map(b => b.getAttribute("data-wrapup"));
  assert.ok(seqs.length >= 3, `The fight on ${seqs.length} rows`);
  let read = "";
  for (const seq of seqs) {
    app.click(`#main [data-wrapup="${seq}"]`);
    assert.ok(app.$("#modal[open]"), `the wrap-up of ${seq} didn't open`);
    read += app.$("#modal").textContent;
    found.push(...injected(app, "the wrap-up"));
    closeOverlays(app);
  }
  assert.match(read, /data-pwn="log\.label/, "the entry's label wasn't drawn");
  app.click("#hdrstrip [data-encround]");
  app.click('#vdrawer [data-actopen="encend"]');
  assert.ok(app.$('#vdrawer [data-actpanel="encend"]'), "End's form didn't open");
  found.push(...injected(app, "End's form"));
  assert.deepEqual(found, [], "a log's text became markup");
  assert.equal(stored(), was, "reading the log changed the character");
  assert.deepEqual(app.errors, []);
});

test("PT29 6: a hostile count comes out a whole number", () => {
  const ch = Engine.newCharacter();
  const cases = [['"-3"', 0], ["{}", 0], ["1e999", 0], ['"x"', 0], ["2.7", 2], ["-1", 0], ["[4]", 0], ['"3"', 3]];
  ch.weapons = cases.map(() => ({ id: "fg1-thunderclap", notes: "", mods: [], roundsSpent: 0, qty: 7 }))
    .concat({ id: "fg1-thunderclap", notes: "", mods: [], roundsSpent: 0, qty: null }, { id: "fg1-thunderclap", notes: "" });
  let n = 0;
  const file = JSON.stringify(ch).replace(/"qty":7/g, () => `"qty":${cases[n++][0]}`);
  const m = Engine.migrate(JSON.parse(file));
  assert.equal(JSON.stringify(m.weapons.slice(0, cases.length).map(w => w.qty)), JSON.stringify(cases.map(c => c[1])));
  for (const w of m.weapons.slice(cases.length)) assert.equal("qty" in w, false, "an absent count was written");
  // The same gate holds what an undo restores (the other half of it).
  const back = Engine.migrate(Engine.newCharacter());
  back.audit = [{ seq: 1, kind: "loadout", label: "x", patch: [{ type: "array", path: ["weapons"], op: "set",
    before: [{ id: "fg1-thunderclap", qty: "<i>" }, { id: "fg1-thunderclap", qty: null }] }] }];
  assert.equal(Engine.undoLastAction(back).ok, true);
  assert.equal(back.weapons[0].qty, 0);
  assert.equal("qty" in back.weapons[1], false);
});
