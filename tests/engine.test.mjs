/**
 * Engine unit tests — no DOM anywhere.
 *
 * The engine is loaded in a bare VM context with only `window` stubbed. If
 * anything in engine.js ever reaches for `document`, these tests throw, which
 * is the point: the engine's purity is what makes audit/undo and the sheet's
 * "store inputs, compute everything else" contract work (SCHEMA.md §1).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadEngine } from "./harness.mjs";
import { ROOT } from "../tools/build.mjs";
import { expectedGazetteer, readPlaces, readPowers, readEnvironments } from "./gazetteer-book.mjs";

const { Engine, D } = loadEngine();

/** A minimal, valid, locked character for computation tests. */
function subject({ bod = 5, base = 5 } = {}) {
  const ch = Engine.newCharacter();
  ch.identity.name = "Test Subject";
  ch.identity.archetype = "arcanist";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = base;
  if (ch.stats.BOD) ch.stats.BOD.base = bod;
  ch.creation.locked = true;
  return ch;
}

test("engine loads without a DOM", () => {
  assert.equal(typeof Engine.newCharacter, "function");
  assert.ok(Object.keys(Engine).length > 40, "public API unexpectedly small");
});

test("newCharacter matches the documented character schema", () => {
  const ch = Engine.newCharacter();
  assert.equal(ch.meta.schemaVersion, "0.37");
  assert.equal(ch.meta.gamedataVersion, D.meta.gamedataVersion);
  for (const k of ["identity", "creation", "archetypeChoices", "stats", "skills",
                   "advantages", "disadvantages", "trackers"]) {
    assert.ok(k in ch, `missing top-level key: ${k}`);
  }
  assert.equal(Object.keys(ch.stats).length, D.stats.length);
});

test("derived values are computed, never stored", () => {
  const ch = subject();
  const d = Engine.derived(ch);
  for (const k of ["TOL", "WILL", "SAN"]) assert.equal(typeof d[k], "number");
  assert.ok(!("TOL" in ch), "TOL leaked into the stored character");
  assert.ok(!("derived" in ch), "derived block leaked into the stored character");
});

test("health scales with BOD and recomputes on change", () => {
  const ch = subject({ bod: 5 });
  const before = Engine.health(ch);
  ch.stats.BOD.base = 8;
  const after = Engine.health(ch);
  assert.ok(after.total > before.total, "HP did not follow BOD");
  assert.ok(after.levels >= before.levels, "Health Levels did not follow BOD");
});

test("statMod returns a number for every stat in the catalog", () => {
  for (const s of D.stats) assert.equal(typeof Engine.statMod(5, s.id), "number");
});

test("validate returns issues for every step once the wizard's gates are met", () => {
  // The wizard gates Continue, so validate is only ever called on a character
  // that has cleared the prior steps. This walks that same path.
  const ch = Engine.newCharacter();
  assert.ok(Engine.validate("power-level", ch).some(i => i.level === "error"));
  ch.creation.powerLevel = D.powerLevels[0].id;
  for (const step of D.creationFlow.steps) {
    assert.ok(Array.isArray(Engine.validate(step.id, ch)), `${step.id} did not return issues`);
  }
});

// Decision 152: a classification says which Advantages are open. Mortal buys
// all; Supernatural only those carrying 0430's Universal tag.
test("every archetype names a classification the data defines, or the player picks one", () => {
  const ids = D.classifications.map(c => c.id);
  // Decision 153: a write-in archetype names none; the character's pick is its classification.
  for (const a of D.archetypes)
    if (a.writeIn) assert.equal("classification" in a, false, `${a.id} is written in and names a classification too`);
    else assert.ok(ids.includes(a.classification), `${a.id} names classification "${a.classification}"`);
  for (const c of D.classifications)
    assert.ok(["all", "universal"].includes(c.advantages), `${c.id}: advantages "${c.advantages}"`);
  assert.equal(D.archetypes.some(a => "canPurchaseAdvantages" in a), false,
    "canPurchaseAdvantages is back beside classification");
});

test("a Supernatural buys Universal Advantages only; a Mortal buys any", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "werewolf";
  assert.equal(Engine.classification(ch).id, "supernatural");
  assert.equal(Engine.canBuyAdvantage(ch, "lucky"), true, "a Universal Advantage");
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), false, "a Mortal-only Advantage");
  assert.equal(Engine.canBuyAdvantage(ch, Engine.advById("lucky")), true, "by definition, not only id");
  ch.identity.archetype = "vampire";
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), false, "the Vampire too");
  ch.identity.archetype = "arcanist";
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), true, "a Mortal");
  ch.identity.archetype = null;
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), true, "no archetype gates nothing");
  ch.identity.archetype = "no-such-archetype";
  assert.equal(Engine.classification(ch), null);
  assert.equal(Engine.canBuyAdvantage(ch, "no-such-advantage"), true, "total on junk");
});

test("validate refuses a Supernatural's Mortal-only Advantage, not its Universal one", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "werewolf";
  ch.creation.powerLevel = D.powerLevels[0].id;
  const errs = () => Engine.validate("character-points", ch).filter(i => i.level === "error").map(i => i.msg).join(" | ");
  ch.advantages = [{ id: "lucky", rank: 1, notes: "" }];
  assert.doesNotMatch(errs(), /can't buy/, "a Universal Advantage was refused");
  ch.advantages.push({ id: "ambidextrous", rank: 1, notes: "" });
  assert.match(errs(), /Supernaturals can't buy Ambidextrous/);
  ch.identity.archetype = "professional";
  assert.doesNotMatch(errs(), /can't buy/, "a Mortal was refused");
});

test("validate is total even on a character with no power level (B7)", () => {
  const blank = Engine.newCharacter();
  for (const step of [...D.creationFlow.steps.map(s => s.id), "review"]) {
    const out = Engine.validate(step, blank);
    assert.ok(Array.isArray(out), `${step} threw`);
  }
  // It must REPORT the missing power level, not just decline to throw.
  const msgs = Engine.validate("stats", blank).map(i => i.msg).join(" ");
  assert.match(msgs, /Campaign Power Level/);
});

test("audit round-trip: record then undo restores the prior value", () => {
  const ch = subject();
  const before = JSON.parse(JSON.stringify(ch));
  ch.trackers.damage = 5;
  Engine.recordAction(ch, "damage", "Damage +5", before);
  assert.equal(ch.audit.length, 1);
  Engine.undoLastAction(ch);
  assert.equal(ch.trackers.damage, 0);
  assert.equal(ch.audit.length, 0);
});

test("diffChar reports only what changed", () => {
  const a = subject();
  const b = JSON.parse(JSON.stringify(a));
  b.trackers.damage = 3;
  const d = Engine.diffChar(a, b);
  assert.ok(d.length >= 1);
  assert.equal(Engine.diffChar(a, JSON.parse(JSON.stringify(a))).length, 0);
});

test("migrate upgrades an older save in place", () => {
  const old = subject();
  old.meta.schemaVersion = "0.3";
  delete old.audit;
  Engine.migrate(old);
  assert.equal(old.meta.schemaVersion, "0.37");
  assert.ok(Array.isArray(old.audit), "audit was not seeded");
});

test("migrate drops the retired exhaustion tracker (schema 0.7, Decision 93)", () => {
  // Pre-0.7 characters tracked Exhaustion as its own accruing resource. It's
  // now just TOL at zero -- a condition, not a stored value -- so migrate()
  // must not carry the old field forward.
  const old = subject();
  old.meta.schemaVersion = "0.6";
  old.trackers.exhaustion = 3;
  Engine.migrate(old);
  assert.equal(old.meta.schemaVersion, "0.37");
  assert.equal(old.trackers.exhaustion, undefined);
});

test("versionCheck surfaces a game-data mismatch instead of failing silently", () => {
  const ch = subject();
  ch.meta.gamedataVersion = "0.0-ancient";
  assert.ok(Engine.versionCheck(ch).length > 0);
});

test("every skill references a stat that exists (guards the BODY/BOD class of bug)", () => {
  const ids = new Set(D.stats.map(s => s.id));
  const bad = [];
  for (const s of D.skills || []) {
    // synergyStat is the field the engine actually reads (engine.js skillLine);
    // it was absent from this list, so the synergy half of the guard never ran.
    for (const key of ["primary", "primaryStat", "stat", "synergyStat"]) {
      if (s[key] && !ids.has(s[key])) bad.push(`${s.id}.${key} → ${s[key]}`);
    }
    for (const syn of s.synergy || []) {
      const sid = typeof syn === "string" ? syn : syn.stat;
      if (sid && !ids.has(sid) && !(D.skills || []).some(x => x.id === sid)) bad.push(`${s.id}.synergy → ${sid}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("every id the game data points at exists (R6, the 2026-09-24 audit)", () => {
  // One sweep over every field that names another entry, rather than one test
  // per catalog added batch by batch. Its first run found Hardcore Parkour
  // asking for an Advantage no catalog had (B15, now F27).
  const set = k => new Set((D[k] || []).map(x => x && x.id));
  const S = {
    skill: set("skills"), advantage: set("advantages"), disadvantage: set("disadvantages"), stat: set("stats"),
    condition: set("conditions"), weapon: set("weapons"), weaponCategory: set("weaponCategories"),
    armorFeature: new Set([...set("armorFeatureGlossary"), ...set("armorUpgradeGlossary")]),
    equipmentCategory: set("equipmentCategories"), spell: set("spells"), domain: set("domains"), tier: set("spellTiers"),
    aberrationCategory: set("aberrationCategories"), major: new Set((D.milestones.majorGeneral || []).map(m => m.id)),
    luckSpend: new Set((D.resources.luck.spend || []).map(s => s.id)),
    skillCategory: new Set(D.skills.map(s => s.category)),
  };
  const refs = [];
  const ref = (kind, id, where) => { if (id != null) refs.push([kind, id, where]); };
  const prereqs = (p, where) => {
    if (!p) return;
    for (const sid of Object.keys(p.stats || {})) ref("stat", sid, where);
    for (const [id] of [...((p.skills || {}).any || []), ...((p.skills || {}).all || [])]) ref("skill", id, where);
    for (const [id] of ((p.advantages || {}).all || [])) ref("advantage", id, where);
    for (const id of p.milestones || []) ref("major", id, where);
  };
  for (const [kind, list] of [["advantage", D.advantages], ["disadvantage", D.disadvantages], ["skill", D.skills]]) {
    for (const e of list) {
      for (const p of e.picks || []) for (const id of ((p.from || {}).ids || [])) ref("skill", id, `${e.id}.picks`);
      prereqs(e.requires, `${e.id}.requires`);
      for (const x of e.excludes || []) refs.push([S.disadvantage.has(x) ? "disadvantage" : S.advantage.has(x) ? "advantage" : "skill", x, `${e.id}.excludes`]);
      for (const g of e.grants || []) if (g.type === "luckCost") ref("luckSpend", g.spendId, `${e.id}.grants`);
    }
  }
  for (const m of D.milestones.majorGeneral || []) prereqs(m.prerequisites, `milestone ${m.id}`);
  for (const d of D.derived) for (const s of d.inputs || []) ref("stat", s, `derived ${d.id}`);
  // Formulas are { stat, times, plus } (Decision 135). SAN's stat is a Basic
  // Stat; a starting SFR's may be a derived one (WILL).
  for (const d of D.derived) if (d.formula) ref("stat", d.formula.stat, `derived ${d.id}.formula`);
  const derivedIds = new Set(D.derived.map(d => d.id));
  for (const a of D.archetypes) {
    const cps = a.campaignPowerScaling || {};
    for (const s of cps.focusStats || []) ref("stat", s, `${a.id}.focusStats`);
    for (const [pl, row] of Object.entries(cps.byPowerLevel || {}))
      if (row.startingSFR) refs.push([derivedIds.has(row.startingSFR.stat) ? "derived" : "stat", row.startingSFR.stat, `${a.id}.${pl}.startingSFR`]);
  }
  S.derived = derivedIds;
  // Focused Skills are ids plus a category pick (Decision 134). A list here
  // is the old prose shape coming back, which is what hid B12.
  const shapes = [];
  for (const a of D.archetypes) {
    for (const t of a.baselineTraits || []) for (const p of t.pool || []) ref("advantage", p.advantageId, `${a.id} natural pool`);
    for (const o of (a.specialization || {}).options || []) {
      prereqs(o.requires, `${a.id}.${o.id}.requires`);
      const f = o.focusedSkills;
      if (f === undefined) continue;
      if (!f || typeof f !== "object" || Array.isArray(f)) { shapes.push(`${a.id}.${o.id}.focusedSkills`); continue; }
      for (const id of f.ids || []) ref("skill", id, `${a.id}.${o.id}.focusedSkills.ids`);
      if (f.choose) ref("skillCategory", f.choose.category, `${a.id}.${o.id}.focusedSkills.choose`);
    }
  }
  for (const w of D.weapons) { ref("skill", w.skill, `weapon ${w.id}`); ref("weaponCategory", w.category, `weapon ${w.id}`); }
  for (const c of D.weaponCategories) ref("skill", c.skill, `weaponCategory ${c.id}`);   // L2: what a written-in weapon of this type attacks with
  for (const g of D.weaponModGlossary || []) {
    for (const id of ((g.onlyFor || {}).weapons || [])) ref("weapon", id, `mod ${g.id}.onlyFor`);
    for (const c of [...((g.onlyFor || {}).categories || []), ...((g.notFor || {}).categories || [])]) ref("weaponCategory", c, `mod ${g.id}`);
    for (const c of Object.keys(g.refusalText || {})) ref("weaponCategory", c, `mod ${g.id}.refusalText`);
  }
  for (const x of D.armor) { for (const f of x.preInstalledFeatures || []) ref("armorFeature", f, `armor ${x.id}`); ref("armorFeature", x.feature, `armor ${x.id}`); }
  for (const e of D.equipment || []) { ref("equipmentCategory", e.category, `equipment ${e.id}`); ref("spell", e.spell, `equipment ${e.id}`); }
  for (const s of D.spells || []) { ref("domain", s.domain, `spell ${s.id}`); ref("tier", s.tier, `spell ${s.id}`); }
  for (const a of D.aberrations || []) ref("aberrationCategory", a.category, `aberration ${a.id}`);
  for (const t of D.damageTypes || []) for (const c of [...(t.inflicts || []), ...(t.always || [])]) ref("condition", c, `damage type ${t.id}`);
  for (const t of D.damageCategories || []) for (const c of t.inflicts || []) ref("condition", c, `damage category ${t.id}`);
  const R = D.recoveryRules || {}, DR = D.damageRules || {};
  for (const c of [...((R.focusedHealing || {}).clears || []), ...((R.nanomed || {}).clears || [])]) ref("condition", c, "recoveryRules");
  ref("condition", (DR.whileDying || {}).condition, "damageRules.whileDying");
  for (const c of [...((DR.atZero || {}).onPass || []), ...((DR.atZero || {}).onFail || []), ...((DR.shock || {}).onFail || [])]) ref("condition", c, "damageRules");
  ref("advantage", ((DR.atZero || {}).freePass || {}).advantage, "damageRules.atZero.freePass");

  assert.ok(refs.length > 300, `swept only ${refs.length} references — did a field get renamed?`);
  const dangling = refs.filter(([kind, id]) => !S[kind].has(id)).map(([kind, id, where]) => `${where}: "${id}" is no ${kind}`);
  assert.deepEqual(dangling, []);
  assert.deepEqual(shapes, [], "focusedSkills must be { ids, choose?, all? }, not a list of names");
});

test("every data path and formula resolves to a number at every power level (Decision 135)", () => {
  // `countBy`, `maxRankBy` and `startingRankBy` name a number by path, and a
  // formula names a stat. A typo in either used to fall back quietly to 0 or
  // null, which reads as "no requirement". Each one resolves, for real.
  const bad = [];
  let checked = 0;
  for (const a of D.archetypes) {
    const disc = (a.coreMechanic || {}).disciplines;
    const paths = [["specialization.countBy", (a.specialization || {}).countBy],
      ["disciplines.maxRankBy", disc && disc.maxRankBy],
      ...((disc && disc.list) || []).map(d => [`${d.id}.startingRankBy`, d.startingRankBy])].filter(([, p]) => p);
    for (const pl of D.powerLevels) {
      const ch = Engine.newCharacter();
      ch.identity.archetype = a.id; ch.creation.powerLevel = pl.id;
      for (const [where, p] of paths) { checked++; if (Engine.dataPath(ch, p) == null) bad.push(`${a.id} ${pl.id} ${where}: "${p}"`); }
      const s = Engine.sfr(ch);
      if (s) { checked++; if (typeof s.value !== "number") bad.push(`${a.id} ${pl.id} startingSFR`); }
    }
  }
  assert.ok(checked >= 16, `checked only ${checked} paths — did a field get renamed?`);
  assert.deepEqual(bad, []);
  assert.equal(typeof Engine.derived(subject()).SAN, "number");
});

// ── The data contract (R6's key guard, Decision 135) ──────────────────
// Engine and UI source with comments stripped, so a key named only in a
// comment doesn't count as read. A `//` after a colon is a URL, not a comment.
// Derived from index.html's <script src> tags (Decision 172), so a new UI file is covered without being remembered.
const CODE_FILES = [...readFileSync(join(ROOT, "index.html"), "utf8").matchAll(/<script[^>]*src=["']([^"']+)["']/g)]
  .map(m => m[1]).filter(s => /^src\/(engine|ui)\//.test(s) && !s.endsWith("theme-init.js"));
const code = file => readFileSync(join(ROOT, file), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
const CODE = CODE_FILES.map(code).join("\n");

// Where a key is content, not a field: a power level's row, a stat value's
// modifier, a spell's overflow degrees and a grenade's, a tier's TH and time per Discipline
// (Decision 136), an integrity die or a TN per
// difficulty, an armor slot's name, and a specialization's powers (shared.js
// draws any array of plain objects on a power as a table, columns from keys).
const MAPS = [/\.byPowerLevel$/, /^statRules\.(modifiers|raiseCost)$/, /^spells\[\]\.overflow$/, /^weapons\[\]\.escalation$/,/^enchantmentTimeTable\[\]\.(th|minTime)$/,
  /^armorRules\.integrityLossByDifficulty$/, /^skillCheckRules\.difficulties$/, /^armorRules\.slotNames$/,
  /\.starterPower$/, /\.starterPower\.\*\[\]$/,
  /\.sp(\.\*)?$/, // W32: keyed by the text an amount sits beside, read by spAmounts
  /^gmGuide\.(contexts|words|empty|ui\.when)$/, // keyed by a page, a word, a section's empty state and a part of a night, read by gm.js's Help (Decision 278)
  /^sheetGuide\.(contexts|lines|seat|ui\.when|ui\.kinds)$/, // keyed by a sheet tab, a guide line and a rule line a seat words differently, read by sheet.js (K1, K3)
  /^appCopy\.statusLabel$/, // keyed by an archetype's `status`, read by statusLabel()
  /^skillRowText$/, // keyed by what a Skill's row says (a Take X, a die face, a light level), read by skillLine and attackNotes (Decision 233)
  /\.grants\[\]\.(shift|mod)$/, // a `visibility` row's maps, keyed by a light level's id, read by visShifts and visModText (Decision 237)
  /^weaponModGlossary\[\]\.refusalText$/]; // keyed by a weapon category id, read by weaponModOptions (Decision 221)
// Display and maintainer text by name. A key named like this has to hold text,
// so a number can't hide behind a *Note name.
const TEXT_KEY = /(Text|Note|Notes|Source)$|^(description|example|lore|meaning)$/;
// Merged content no screen shows yet. AQ4 answered each one: S6 showed them,
// and P3b `growth` (Decision 199). An entry leaves this list the day code
// reads it; the test says when.
const NOT_YET_SHOWN = {
};

function dataKeys() {
  const keys = new Map();   // key -> { paths, values }
  const viaPath = new Set(); // keys the engine reaches through a `…By` data path
  (function walk(v, path) {
    if (Array.isArray(v)) return v.forEach(x => walk(x, `${path}[]`));
    if (!v || typeof v !== "object") return;
    const isMap = MAPS.some(re => re.test(path));
    for (const [k, x] of Object.entries(v)) {
      if (!isMap) {
        const e = keys.get(k) || { paths: new Set(), values: [] };
        // A map of text is accepted as text only where MAPS lists its path (refusalText, Decision 221):
        // its values stand in for it, so a non-text value inside still fails the text check.
        const own = path ? `${path}.${k}` : k;
        e.paths.add(path || "(top)"); e.values.push(x && typeof x === "object" && !Array.isArray(x) && MAPS.some(re => re.test(own)) ? Object.values(x) : x); keys.set(k, e);
        // `countBy`, `maxRankBy`, `startingRankBy`: Engine.dataPath reads the key it ends in.
        if (/By$/.test(k) && typeof x === "string") for (const seg of x.split(".")) viaPath.add(seg);
        // A pick's `from.optionsFrom` names the list pickOptions reads off its entry (Martial Arts' `styles`).
        if (k === "optionsFrom" && typeof x === "string") viaPath.add(x);
        // A panel's `stepsFrom` and a toggle option's `costFrom` name the key the engine reads off the chosen specialization (Decisions 195, 196).
        if ((k === "stepsFrom" || k === "costFrom") && typeof x === "string") viaPath.add(x);
      }
      walk(x, path ? `${path}.${isMap ? "*" : k}` : k);
    }
  })(D, "");
  return { keys, viaPath };
}
const namedInCode = k => new RegExp(`(\\?\\.|\\.)${k}\\b|["'\`]${k}["'\`]|[{,]\\s*${k}\\s*[,}:=]`).test(CODE);

test("every data key is read by code, or named as text (R6 key guard, Decision 135)", () => {
  // rev 9's B3 and this audit's A9: a field that looks like a live setting,
  // beside a number the engine hardcodes. Each key is named in code, named
  // as text, or waiting on a screen that will show it.
  const { keys, viaPath } = dataKeys();
  const isRead = k => viaPath.has(k) || namedInCode(k);
  assert.ok(keys.size > 300, `found only ${keys.size} keys — did the walk break?`);
  const where = k => [...keys.get(k).paths].slice(0, 2).join(", ");
  const unread = [...keys.keys()].filter(k => !isRead(k) && !TEXT_KEY.test(k) && !(k in NOT_YET_SHOWN))
    .map(k => `${where(k)}.${k}`);
  assert.deepEqual(unread, [], "a data key nothing reads: read it, name it as text (…Text, …Note), or delete it");
  const isText = v => v == null || typeof v === "string" || (Array.isArray(v) && v.every(x => typeof x === "string"));
  const textButNot = [...keys].filter(([k, e]) => TEXT_KEY.test(k) && !e.values.every(isText)).map(([k]) => `${where(k)}.${k}`);
  assert.deepEqual(textButNot, [], "a key named as text holds something else");
  const stale = Object.keys(NOT_YET_SHOWN).filter(k => !keys.has(k) || isRead(k));
  assert.deepEqual(stale, [], "shown now, or gone from the data: take it off NOT_YET_SHOWN");
});

// S31 (Decision 278): GM mode's Help is one block of data, and it has a shape. The section ids come from gm.js's TABLE_SECTIONS, so a
// new tab with no help entry fails here (Decision 135 turned round: a new tab needs zero code, and one entry of help).
test("gmGuide is shaped: every page has help, every word it names is defined, and every empty state is there (S31)", () => {
  const G = D.gmGuide, gm = readFileSync(join(ROOT, "src/ui/gm.js"), "utf8");
  const sections = [...(/const TABLE_SECTIONS = \[(.*)\];/.exec(gm)[1]).matchAll(/id:"([a-z]+)"/g)].map(m => m[1]);
  assert.ok(sections.length >= 8, "found only " + sections.length + " sections");
  const order = ["before", "during", "after"], bad = [];
  for (const [id, c] of Object.entries(G.contexts)) {
    if (typeof c.title !== "string" || !c.title) bad.push(id + ": no title");
    if (typeof c.for !== "string" || !c.for) bad.push(id + ": no `for`");
    if (!Array.isArray(c.when) || !c.when.length || c.when.some(w => !order.includes(w)) || c.when.some((w, i) => i && order.indexOf(w) <= order.indexOf(c.when[i - 1]))) bad.push(id + ": `when` is not a subset of before, during, after in order");
    if (!Array.isArray(c.words)) bad.push(id + ": no `words`"); else for (const w of c.words) if (!G.words[w]) bad.push(id + ": names an undefined word " + w);
    if (!Array.isArray(c.tips) || c.tips.length > 2) bad.push(id + ": `tips` is not a list of at most two");
    if (!sections.includes(c.section)) bad.push(id + ": its section " + c.section + " isn't a TABLE_SECTIONS id");
    if (sections.includes(id) && (c.section !== id || !c.intro)) bad.push(id + ": a section needs itself as `section` and an `intro`");
    if (!sections.includes(id) && c.intro) bad.push(id + ": only a section has an `intro`");
  }
  for (const s of sections) if (!G.contexts[s]) bad.push("section " + s + " has no context");
  // Every word is named by a context, so none is dead copy. The two on none are on screen in the strip and the menu, and Every word lists them.
  const named = new Set(Object.values(G.contexts).flatMap(c => c.words)), HEADER_WORDS = ["unexported", "activity"];
  for (const w of Object.keys(G.words)) if (!named.has(w) && !HEADER_WORDS.includes(w)) bad.push("word " + w + " is on no page");
  for (const w of HEADER_WORDS) if (named.has(w)) bad.push("word " + w + " is on a page: take it off HEADER_WORDS");
  const terms = Object.values(G.words).map(w => w.term.toLowerCase());
  if (new Set(terms).size !== terms.length) bad.push("a term is defined twice");
  for (const p of G.night) if (!order.includes(p.when) || !p.sections.every(s => sections.includes(s))) bad.push("night part " + p.when);
  assert.equal(G.night.length, 3);
  assert.deepEqual(Object.keys(G.empty).sort(), ["cast", "encounters", "factions", "notes", "places", "players", "sessions", "sessionsList", "threads", "threats"]);
  assert.deepEqual(bad, []);
});

// K1: the sheet's Help is one block of data, and it has a shape. The tab ids come from shared.js's SHEET_SECTIONS, plus Admin, so a new
// tab with no help entry fails here.
test("sheetGuide is shaped: every tab has help, and every word it names resolves (K1)", () => {
  const G = D.sheetGuide, sh = readFileSync(join(ROOT, "src/ui/shared.js"), "utf8");
  const tabs = [...(/const SHEET_SECTIONS = \[([^\]]*)\];/.exec(sh)[1]).matchAll(/id:"([a-z]+)"/g)].map(m => m[1]);
  assert.ok(tabs.length >= 7, "found only " + tabs.length + " tabs");
  const order = ["before", "during", "between"], bad = [];
  assert.deepEqual(Object.keys(G.contexts).sort(), [...tabs, "admin"].sort());
  for (const [id, c] of Object.entries(G.contexts)) {
    for (const k of ["title", "intro", "for"]) if (typeof c[k] !== "string" || !c[k]) bad.push(id + ": no " + k);
    if (!Array.isArray(c.when) || !c.when.length || c.when.some(w => !order.includes(w)) || c.when.some((w, i) => i && order.indexOf(w) <= order.indexOf(c.when[i - 1]))) bad.push(id + ": `when` is not a subset of before, during, between in order");
    if (!Array.isArray(c.words)) bad.push(id + ": no `words`");
    else for (const w of c.words) for (const arch of ["professional", "arcanist", "vampire", "werewolf"]) {
      const ch = Engine.newCharacter(); ch.identity.archetype = arch;
      if (!Engine.word(w, ch)) bad.push(id + ": " + JSON.stringify(w) + " doesn't resolve for a " + arch);
    }
    if (!Array.isArray(c.tips) || c.tips.length > 2) bad.push(id + ": `tips` is not a list of at most two");
  }
  assert.deepEqual(Object.keys(G.ui.when).sort(), [...order].sort());
  for (const k of ["title", "close", "on", "off", "forLabel", "whenLabel", "wordsLabel", "tipsLabel", "guideSwitch", "keySwitch"]) if (!G.ui[k]) bad.push("ui." + k);
  for (const k of ["introCharacter", "introLoadout", "introNotes"]) if (k in D.appCopy) bad.push("appCopy." + k + " is a guide line now: it lives in sheetGuide");
  assert.deepEqual(bad, []);
});

// The key guard proves a field is named in code; these prove it's read. Each
// changes one number in the data and checks the output follows it. Before
// Decision 135 every one of these values was typed into the engine beside it.
const withData = (obj, key, value, fn) => {
  const had = Object.prototype.hasOwnProperty.call(obj, key), old = obj[key];
  obj[key] = value;
  try { fn(); } finally { if (had) obj[key] = old; else delete obj[key]; }
};

test("the Arcanist's Discipline price, cap and Evocation start are read from the data (A8, Decisions 135, 157)", () => {
  const disc = D.archetypes.find(a => a.coreMechanic && a.coreMechanic.disciplines).coreMechanic.disciplines;
  const ch = subject();
  ch.archetypeChoices.disciplines = { enchantment: 2 };
  assert.equal(Engine.disciplineSpent(ch), 10, "a Discipline rank costs 5 CP, the price of any power rank");
  withData(D.creationFlow.boostRules, "cpPerPowerRank", 9, () => assert.equal(Engine.disciplineSpent(ch), 18));

  // The Arcanist declares no ceiling (Decision 265): each rank is a Boost, so the Max CP Boost above the start is the cap.
  const pl = Engine.powerLevel(ch);
  assert.equal(Engine.disciplineCap(ch), null);
  withData(disc, "maxRankBy", "powerLevel.characterPoints", () => assert.equal(Engine.disciplineCap(ch), pl.characterPoints));

  const evo = disc.list.find(d => d.startingRankBy);
  const rank = () => Engine.disciplineRanks(ch).find(d => d.id === evo.id).rank;
  assert.equal(rank(), Engine.scalingRow(ch).evocationStartingRank);
  // A different number, not a different key: aberrations equals the Evocation start at every level.
  withData(evo, "startingRankBy", "powerLevel.characterPoints", () => assert.equal(rank(), pl.characterPoints));

  // Over the cap is an error on the Character Points step, from the same number.
  ch.archetypeChoices.disciplines = { enchantment: pl.maxBoost + 1 };
  const msgs = Engine.validate("character-points", ch).filter(i => i.level === "error").map(i => i.msg).join(" ");
  assert.match(msgs, new RegExp(`Enchantment is rank ${pl.maxBoost + 1}\\. It can start at ${pl.maxBoost} at most\\.`));
});

test("SAN, starting SFR and the stat IP price are numbers the engine reads (A9, Decision 135)", () => {
  const ch = subject();
  const san = D.derived.find(d => d.id === "SAN");
  const emp = Engine.statValue(ch, "EMP");
  assert.equal(Engine.derived(ch).SAN, Math.min(san.cap, Math.max(san.floor, emp * 10)));
  withData(san.formula, "times", 5, () => assert.equal(Engine.derived(ch).SAN, Math.max(san.floor, emp * 5)));

  const ww = D.archetypes.find(a => Object.values((a.campaignPowerScaling || {}).byPowerLevel || {}).some(r => r.startingSFR));
  ch.identity.archetype = ww.id;
  const row = Engine.scalingRow(ch), will = Engine.derived(ch).WILL;
  assert.equal(Engine.sfr(ch).value, will * 3 + row.startingSFR.plus);
  assert.equal(Engine.sfr(ch).formula, `WILL × 3 + ${row.startingSFR.plus}`);
  withData(row.startingSFR, "plus", 100, () => assert.equal(Engine.sfr(ch).value, will * 3 + 100));

  ch.identity.archetype = "";
  const cur = Engine.statValue(ch, "REF");
  assert.equal(Engine.ipCost(ch, "stat", "REF").cost, cur * 10);
  withData(D.ip.statIncreaseCost, "perPoint", 12, () => assert.equal(Engine.ipCost(ch, "stat", "REF").cost, cur * 12));
});

test("a Milestone refusal says when the next one unlocks, from the cadence numbers (A9, Decision 135)", () => {
  const ch = subject(); ch.identity.archetype = "professional";   // the General Majors are the Professional's (Decision 217)
  const minor = D.milestones.minorShared[0].id, major = D.milestones.majorGeneral[0].id;
  ch.progression.milestonePoints = 0;
  assert.equal(Engine.canTakeMinor(ch, minor).why, "No Minor Milestone unlocked (next at 5 MP).");
  assert.equal(Engine.takeMilestone(ch, "major", major).why, "No Major Milestone unlocked (next at 10 MP).");
  ch.progression.milestonePoints = 7;
  ch.progression.milestones.minor = [{ id: minor }];
  assert.equal(Engine.canTakeMinor(ch, D.milestones.minorShared[1].id).why, "No Minor Milestone unlocked (next at 15 MP).");
  const st = Engine.milestoneState(ch);
  assert.equal(st.minorCadence, "5, 15, 25…");
  assert.equal(st.majorCadence, "10, 20, 30…");
  withData(D.milestones.rules, "minorEvery", 4, () => {
    assert.equal(Engine.milestoneState(ch).minorCadence, "5, 9, 13…");
    assert.equal(Engine.milestoneState(ch).nextMinorAt, 9);
  });
});

test("the currency sign on a refusal is the data's (A9, Decision 135)", () => {
  const ch = subject();
  ch.trackers.credits.current = 0;
  const w = D.weapons.find(x => typeof x.cost === "number" && x.cost > 0);
  assert.match(Engine.catalogLine(ch, "weapons", w.id).buy.why, /Ç\. You have 0Ç\./);
  withData(D.resources.credits, "symbol", "¤", () => {
    assert.match(Engine.catalogLine(ch, "weapons", w.id).buy.why, /¤\. You have 0¤\./);
    assert.match(Engine.addLoadout(ch, "weapons", w.id, { buy: true }).why, /¤\. You have 0¤\./);
  });
});

test("a tracker panel's direction and storage are its data, not its id (Decision 135)", () => {
  const ch = subject();
  const p = { id: "__fixture", type: "tracker", max: 6 };
  const panels = D.archetypes.find(a => a.id === ch.identity.archetype).coreMechanic.panels;
  panels.push(p);
  try {
    assert.equal(Engine.panelTracker(ch, p).shown, 0);
    assert.equal(ch.trackers.panel.__fixture, undefined, "reading a tracker wrote to the character");
    Engine.adjustPanelTracker(ch, "__fixture", 2);
    assert.deepEqual([Engine.panelTracker(ch, p).shown, ch.trackers.panel.__fixture.value], [2, 2]);
    p.counts = "down"; p.resource = "sfr";
    ch.trackers.sfr.spent = 1;
    assert.equal(Engine.panelTracker(ch, p).shown, 5, "counts down from the max, from the resource's own spend");
    Engine.adjustPanelTracker(ch, "__fixture", 2);
    assert.equal(ch.trackers.sfr.spent, 3);
    assert.equal(Engine.adjustPanelTracker(ch, "nope", 1).ok, false);
  } finally { panels.pop(); }
});

test("no archetype or discipline is named in engine or UI code (A8, Decision 135)", () => {
  // "Adding an archetype is data" (CLAUDE.md). An id in code is the special
  // case that makes the next archetype an app change: the Arcanist's 6 CP,
  // the Evocation starting rank and the Professional's parsed prose all were.
  const ids = [...D.archetypes.map(a => a.id),
    ...D.archetypes.flatMap(a => (((a.coreMechanic || {}).disciplines || {}).list || []).map(d => d.id))];
  assert.ok(ids.length >= 8, `expected five archetypes and three disciplines, got ${ids.length}`);
  // A panel is matched by its `type`, never its `id`: the SFR tracker's
  // `p.id==="sfr"` in two files is what `counts` and `resource` replaced.
  const panelIds = D.archetypes.flatMap(a => ((a.coreMechanic || {}).panels || []).map(p => p.id));
  const found = [];
  for (const file of CODE_FILES) {
    const src = code(file);
    for (const id of ids) if (new RegExp(`["'\`]${id}["'\`]`).test(src)) found.push(`${file}: "${id}"`);
    for (const id of panelIds) if (new RegExp(`(\\.id|\\bpid)\\s*[!=]==?\\s*["'\`]${id}["'\`]`).test(src)) found.push(`${file}: panel "${id}"`);
  }
  assert.deepEqual(found, []);
});

test("every weapon references a skill that exists (Weapons/Ammo/Armor batch)", () => {
  // Built with a plain loop/push, not .filter/.map on a VM-realm array — the
  // VM context engine.js loads in (see file header) gives D.weapons its own
  // Array constructor, and assert/strict's deepStrictEqual treats that
  // cross-realm array as unequal to a same-realm `[]` even when both are
  // empty. Every other bad-list check in this file follows the same shape.
  const skillIds = new Set(D.skills.map(s => s.id));
  const bad = [];
  for (const w of D.weapons || []) if (!skillIds.has(w.skill)) bad.push(`${w.id} → ${w.skill}`);
  assert.deepEqual(bad, []);
});

test("every weapon and armor id is unique, and armor slots are valid", () => {
  const dupes = list => { const seen = new Set(), out = []; for (const x of list) { if (seen.has(x.id)) out.push(x.id); seen.add(x.id); } return out; };
  assert.deepEqual(dupes(D.weapons || []), []);
  assert.deepEqual(dupes(D.armor || []), []);
  const slots = new Set(["body", "head", "hand"]);
  const badSlots = [], badBody = [];
  for (const a of D.armor || []) {
    if (!slots.has(a.slot)) badSlots.push(`${a.id} → ${a.slot}`);
    // Body armor rolls PROT/RES/Integrity; head/hand grant a named feature
    // instead (armorRules.protNote/resNote — see SCHEMA.md §2). Catching a
    // body entry missing its numbers is cheaper than catching it from a
    // blank Defense panel later.
    if (a.slot === "body" && (!a.prot || a.res == null || a.integrity == null)) badBody.push(a.id);
  }
  assert.deepEqual(badSlots, []);
  assert.deepEqual(badBody, []);
});

test("every spell id is unique and references a real domain (Magic batch, Decision 93)", () => {
  const dupes = list => { const seen = new Set(), out = []; for (const x of list) { if (seen.has(x.id)) out.push(x.id); seen.add(x.id); } return out; };
  assert.deepEqual(dupes(D.spells || []), []);
  const domainIds = new Set((D.domains || []).map(d => d.id));
  const tierIds = new Set((D.spellTiers || []).map(t => t.id));
  const badDomain = [], badTier = [];
  for (const s of D.spells || []) {
    if (!domainIds.has(s.domain)) badDomain.push(`${s.id} → ${s.domain}`);
    if (!tierIds.has(s.tier)) badTier.push(`${s.id} → ${s.tier}`);
  }
  assert.deepEqual(badDomain, []);
  assert.deepEqual(badTier, []);
});

test("migrate tags a pre-0.6 weapons entry as custom and seeds armor (schema 0.6)", () => {
  const old = subject();
  old.meta.schemaVersion = "0.5";
  old.weapons = [{ name: "Old Reliable", type: "Pistol", damage: "2d6", notes: "" }];
  delete old.armor;
  Engine.migrate(old);
  assert.equal(old.meta.schemaVersion, "0.37");
  assert.equal(old.weapons[0].custom, true, "a legacy free-typed weapon should be tagged custom, not silently reinterpreted");
  assert.equal(old.weapons[0].name, "Old Reliable", "migrate must not lose what the player already typed");
  assert.ok(Array.isArray(old.armor), "armor was not seeded");
});

test("every legacy stat alias points at a live stat id (B2)", () => {
  // The alias map is the pre-Shadows stat vocabulary. Two entries used to name
  // the OLD system's abbreviations ("ATTR", "MA") as their targets, so they
  // resolved to nothing. Read the literal so a newly added alias is guarded too.
  const ids = new Set(D.stats.map(s => s.id));
  const literal = /const STAT_ALIASES = \{([^}]*)\}/.exec(readFileSync(join(ROOT, "src/engine/engine.js"), "utf8"));
  assert.ok(literal, "STAT_ALIASES literal not found — did normStat move?");
  const pairs = [...literal[1].matchAll(/(\w+)\s*:\s*"([^"]+)"/g)];
  assert.ok(pairs.length >= 8, `expected the full alias map, parsed ${pairs.length}`);
  assert.deepEqual(pairs.filter(p => !ids.has(p[2])).map(p => `${p[1]} → ${p[2]}`), []);
});

test("a legacy stat name resolves, and an unresolvable one warns instead of throwing (B2)", () => {
  const ch = subject();
  const probe = primaryStat => {
    D.skills.push({ id: "__probe", name: "Probe", primaryStat, synergyStat: "INT" });
    try { return Engine.skillLine(ch, "__probe"); } finally { D.skills.pop(); }
  };
  assert.equal(probe("Movement").breakdown.primary.id, "MOB");
  assert.equal(probe("Attractiveness").breakdown.primary.id, "MAG");
  assert.equal(probe("Movement").dataWarning, null);
  // Before the fix this threw on t[pri].value, taking the Skills tab down with it.
  const bad = probe("Nonesuch");
  assert.equal(bad.breakdown.primary.id, null);
  assert.match(bad.dataWarning, /unknown stat/);
});

test("the generic undo reverses an IP spend, so no bespoke IP undo is needed (B4)", () => {
  assert.equal(Engine.undoIP, undefined, "undoIP was superseded by undoLastAction (Decision 49)");
  const ch = subject();
  ch.progression.ip.earned = 500;
  const id = D.skills[0].id;
  const before = JSON.parse(JSON.stringify(ch));
  assert.ok(Engine.spendIP(ch, "skill", id, "").ok, "spendIP refused a funded raise");
  assert.equal(ch.skills[id].ipe, 1);
  assert.equal(ch.progression.ip.log.length, 1);
  Engine.recordAction(ch, "ip", `IP raise: ${id}`, before);
  assert.ok(Engine.undoLastAction(ch).ok);
  assert.equal((ch.skills[id] || { ipe: 0 }).ipe, 0, "IPE survived the undo");
  assert.equal(ch.progression.ip.log.length, 0, "IP journal entry survived the undo");
});

// ── The engine's totality contract ────────────────────────────────────
// Decision 22 promised the engine "degrades gracefully instead of crashing".
// Nothing enforced it, and three separate sessions each rediscovered a
// violation: B2 (normStat threw), B7 (validate threw), B6 (migrate left holes
// the engine threw through). These two tests are the enforcement.

/** Degenerate characters that a corrupt import or an admin edit can produce. */
function degenerates(){
  return {
    "empty object":        Engine.migrate({}),
    "pre-0.2 shape":       Engine.migrate({ meta:{schemaVersion:"0.1"}, identity:{name:"Ghost", archetype:"arcanist"},
                                            stats:Object.fromEntries(D.stats.map(s=>[s.id,{base:5,ipe:0}])) }),
    "no power level":      Engine.migrate({ identity:{archetype:"arcanist"} }),
    "no archetype":        Engine.migrate({ creation:{powerLevel:D.powerLevels[0].id} }),
    "partial sub-objects": Engine.migrate({ archetypeChoices:{aberrations:["x"]}, trackers:{damage:3}, progression:{} }),
    "unknown ids":         Engine.migrate({ identity:{archetype:"no-such-archetype"}, skills:{"no-such-skill":{rank:2,ipe:0}},
                                            advantages:[{id:"no-such-adv",rank:1}] }),
    "junk conditions":     Engine.migrate({ trackers:{ conditions:[null, {id:"no-such-condition"}, {id:"dying", marks:"lots"},
                                            {id:"injured", location:"nowhere"}], massiveLevels:"x" } }),
    "junk armor":          Engine.migrate({ armor:[null, 7, {id:"no-such-armor", worn:true, integrityLoss:"x"},
                                            {custom:true, worn:true, prot:"junk", integrity:"lots", upgrades:["no-such-upgrade"]}],
                                            trackers:{ massiveLevels: 999, witheringDamage: -4 } }),
    "junk grant sources":  Engine.migrate({ identity:{archetype:"professional"}, archetypeChoices:{specialization:["true-warrior","no-such-spec"]},
                                            advantages:[{id:"thick-skin", rank:"x"}, null],
                                            progression:{ milestones:{ major:[null, {id:"shake-it-off"}, {id:"no-such-milestone"}] } } }),
    "junk focused picks":  Engine.migrate({ identity:{archetype:"professional"}, creation:{powerLevel:"heroic"},
                                            archetypeChoices:{specialization:["mercenary"], focusedSkillPicks:[7, null, {}, "no-such-skill", "rifles", "rifles"]} }),
    "focused picks text":  Engine.migrate({ identity:{archetype:"professional"}, archetypeChoices:{specialization:["cleaner"], focusedSkillPicks:"rifles"} }),
    "junk holds":          Engine.migrate({ identity:{archetype:"arcanist"}, panelData:{ grimoire:[{spellId:"fog-shroud"}, null, 7] }, trackers:{ heldSpells:[1, {}, null, "no-such", "zap", "__proto__", "fog-shroud", "fog-shroud"] } }),
    "junk SFR round":      Engine.migrate({ identity:{archetype:"vampire"}, creation:{powerLevel:"street"}, trackers:{ sfr:{ spent:"x", turn:-3 }, panel:{ sfr:{ max:"<b>9</b>" } } } }),
    "junk pools":          Engine.migrate({ identity:{archetype:"custom"}, archetypeChoices:{ writeIn:{ mechanics:["magic", "sfr", "pools"],
                                            pools:[null, 7, {id:"sfr", name:"S"}, {id:"pool-aaaaaaaa", name:"<img src=x>"}, {id:"pool-aaaaaaaa", name:"dup"},
                                            {id:"pool-bbbbbbbb", name:"x".repeat(10000)}, {id:"pool-cccccccc", name:7}, {id:"pool-dddddddd", name:""}, {id:"pool-eeeeeeee", name:"e"}] } },
                                            trackers:{ panel:{ "pool-aaaaaaaa":{ value:"lots", max:"<b>9</b>" }, sfr:{ value:3, max:6 } } } }),
    "junk training":      Engine.migrate({ houseRules:null, skills:{ "martial-arts":{ rank:2, ipe:0, selections:{ style:"x" } } },
                                            progression:{ training:{ skill:"nope", mp:0 }, ip:{ log:[{ kind:"spend", amount:0, targetType:"skill", targetId:"handguns", via:{}, mp:"x" }] } } }),
    "MOB 0":               Engine.migrate({ identity:{archetype:"professional"}, archetypeChoices:{specialization:["true-warrior"]}, stats:{ MOB:{ base:0, ipe:0 } } }),
    "junk aberrations":    Engine.migrate({ identity:{archetype:"arcanist"}, trackers:{ aberrations:[null, 7, {id:"no-such-aberration"},
                                            {id:"drained", permanence:"forever"}, {id:"phantom-pain"}], panel:{ "tol-spent":{ value:"lots" } } } }),
  };
}

test("migrate() returns every field newCharacter() has (B6)", () => {
  // migrate is version-agnostic: it backfills rather than stepping versions, so
  // its completeness IS the migration guarantee. archetypeChoices was the 0.2
  // addition that never got one, and pre-0.2 files crashed on the first render.
  // Three fields are deliberately NOT backfilled, and the reasons matter:
  //   meta.gamedataVersion — seeding it from the loaded data would mask the
  //     exact mismatch versionCheck exists to report.
  //   meta.created / meta.updated — inventing timestamps fabricates history.
  // Anything else missing is the B6 bug class returning.
  const EXEMPT = new Set(["meta.gamedataVersion", "meta.created", "meta.updated"]);
  const shape = Engine.newCharacter();
  const missing = [];
  (function walk(got, want, path){
    for (const k of Object.keys(want)){
      const p = path ? path + "." + k : k;
      if (EXEMPT.has(p)) continue;
      if (got[k] === undefined) { missing.push(p); continue; }
      const w = want[k];
      if (w && typeof w === "object" && !Array.isArray(w)){
        if (!got[k] || typeof got[k] !== "object") missing.push(p);
        else walk(got[k], w, p);
      }
    }
  })(Engine.migrate({}), shape, "");
  assert.deepEqual(missing, []);

  // The exemptions are load-bearing, not oversights: an unrecorded game-data
  // version must still surface as an issue rather than silently matching.
  const bare = Engine.migrate({});
  assert.equal(bare.meta.gamedataVersion, undefined);
  assert.equal(bare.meta.schemaVersion, "0.37");
  assert.ok(Engine.versionCheck(bare).some(i => /older rules/.test(i)));
});

test("Decision 273: versionCheck's game-data line is player copy: no version numbers, no 'game data'", () => {
  for (const v of [undefined, "0.0-ancient", "0.9"]) {
    const c = Engine.migrate({}); c.meta.gamedataVersion = v;
    const line = Engine.versionCheck(c)[0];
    assert.equal(line, "This file was saved under older rules and opens under the current ones. Export it to keep this copy.");
    assert.doesNotMatch(line, /game data|\d/);
  }
  const same = Engine.migrate({}); same.meta.gamedataVersion = D.meta.gamedataVersion;
  assert.equal(Engine.versionCheck(same).length, 0);
});

test("no exported reader throws on any character migrate() can return", () => {
  // Readers take (ch) alone; anything needing more arguments is exercised by
  // its own test. Named here so adding an export is a deliberate choice.
  const readers = ["powerLevel","archetype","statTable","scalingRow","derived","health","sfr",
                   "statPool","statSpent","skillPool","skillSpent","advSpent","disGranted",
                   "luckSpent","boostSpent","disciplineSpent","cp","painState","conditionState","hlState","armorState","naturalArmor","naturalHealing","resolveReset","luckState",
                   "sanState","crankState","focusedSkillIds","focusedSkillSpec","focusedPicks","ipState","milestoneState","archPanels",
                   "specializationNeed","specializationIds","specializationChosen","specializationLabel",
                   "disciplineRanks","naturalAttacks","buildExport","versionCheck","nextMilestoneAt","aberrationState","spellAttack","spellPower","grimoire","heldSpells","castingPool","movement","startingCredits","statOverCaps"];
  const failures = [];
  for (const [label, ch] of Object.entries(degenerates())){
    for (const fn of readers){
      assert.equal(typeof Engine[fn], "function", `${fn} is not an exported function`);
      try { Engine[fn](ch); } catch (e) { failures.push(`${fn}(${label}) -> ${e.constructor.name}: ${e.message}`); }
    }
    for (const step of [...D.creationFlow.steps.map(s=>s.id), "review"]){
      try { Engine.validate(step, ch); } catch (e) { failures.push(`validate("${step}", ${label}) -> ${e.message}`); }
    }
    for (const id of Object.keys(ch.skills||{})){
      try { Engine.skillLine(ch, id); } catch (e) { failures.push(`skillLine(${label}, ${id}) -> ${e.message}`); }
    }
    for (const id of [...Object.keys(ch.skills||{}), "rifles", "no-such-skill"]){
      try { Engine.skillRankCap(ch, id); Engine.focusedPrice(ch, id, 3); Engine.ipCost(ch, "skill", id); Engine.canBoost(ch, "skill", id); }
      catch (e) { failures.push(`Focused Skill readers(${label}, ${id}) -> ${e.message}`); }
    }
  }
  assert.deepEqual(failures, []);
});

// ── Batch 3: selection & constraint system ────────────────────────────
// The only real `excludes` pair is Dwarf and Giant (Deighton, Decision 235;
// P20a 6 pins it), and `requires` has none, so both are exercised against a
// synthetic entry pushed into the loaded data. Inventing a lock in the data to
// make a test pass would be resolving a rules question in code, which this
// project does not do.
function withFixture(fn){
  const adv = { id:"__fixture-a", name:"Fixture A", cost:1, maxRank:2,
                description:"", excludes:["__fixture-b"],
                requires:{ stats:{REF:6}, skills:{ any:[["handguns",2]] } },
                picks:[{ id:"skill", label:"Skill", type:"skill",
                         from:{ category:"combat" }, count:1, perRank:true, distinct:true }] };
  const dis = { id:"__fixture-b", name:"Fixture B", pointsGranted:1, maxRank:1, description:"" };
  D.advantages.push(adv); D.disadvantages.push(dis);
  try { return fn(adv, dis); }
  finally { D.advantages.pop(); D.disadvantages.pop(); }
}

test("optionLock is symmetric — the rule is declared once, both sides honour it", () => {
  withFixture(() => {
    const ch = subject();
    ch.advantages = [{ id:"__fixture-a", rank:1, notes:"" }];
    ch.disadvantages = [{ id:"__fixture-b", rank:1, notes:"" }];
    // A declares the exclusion...
    assert.equal(Engine.optionLock(ch, "advantage", "__fixture-a").locked, true);
    // ...and B, which says nothing at all, is locked by it anyway.
    const back = Engine.optionLock(ch, "disadvantage", "__fixture-b");
    assert.equal(back.locked, true, "the exclusion did not reach back the other way");
    assert.equal(back.by, "Fixture A");
    // Drop A and B is free again.
    ch.advantages = [];
    assert.equal(Engine.optionLock(ch, "disadvantage", "__fixture-b").locked, false);
  });
});

test("requirementState reports what is missing, with the number the player has", () => {
  withFixture(() => {
    const ch = subject({ base: 4 });
    ch.advantages = [{ id:"__fixture-a", rank:1, notes:"" }];
    const bad = Engine.requirementState(ch, "advantage", "__fixture-a");
    assert.equal(bad.ok, false);
    assert.ok(bad.unmet.some(u => /REF 6 \(you have 4\)/.test(u)), bad.unmet.join(" | "));
    ch.stats.REF.base = 6;
    ch.skills.handguns = { rank:2, ipe:0 };
    assert.equal(Engine.requirementState(ch, "advantage", "__fixture-a").ok, true);
  });
});

// Decision 91: requirementState used to reimplement majorPrereqs's checks
// rather than share them, so a `requires` block naming `majorCount`,
// `milestones`, `gear`, `note` or `gmApproval` was silently treated as met —
// none of those fields were even read. Both machine-checkable (majorCount,
// blocking) and prose (gmApproval, non-blocking but surfaced) fields are
// exercised here so a regression to the old per-function duplication shows up
// as a real assertion failure, not a passing test that never looked.
test("requirementState checks the full prerequisite vocabulary, not just stats/skills/advantages", () => {
  const adv = { id:"__fixture-c", name:"Fixture C", cost:1, maxRank:1, description:"",
                requires:{ majorCount:1, gmApproval:true } };
  D.advantages.push(adv);
  try {
    const ch = subject();
    const before = Engine.requirementState(ch, "advantage", "__fixture-c");
    assert.equal(before.ok, false, "majorCount:1 must gate with zero Majors taken");
    assert.ok(before.unmet.some(u => /1 Major Milestone taken/.test(u)), before.unmet.join(" | "));
    assert.ok(before.manual.includes("Requires GM approval"), before.manual.join(" | "));

    ch.progression.milestones.major.push({ id:"__any", date:new Date().toISOString() });
    const after = Engine.requirementState(ch, "advantage", "__fixture-c");
    assert.equal(after.ok, true, "one Major taken should satisfy majorCount:1");
    assert.ok(after.manual.includes("Requires GM approval"), "gmApproval stays a manual note, not a block");
  } finally { D.advantages.pop(); }
});

// Decision 91: heldIds only scanned advantages/disadvantages, so a skill could
// never appear on either side of an excludes pair even though skills host
// picks the same way. Exercise both directions with a real fixture skill.
test("optionLock reaches skills on both sides of an exclusion (Decision 91)", () => {
  const skill = { id:"__fixture-skill", name:"Fixture Skill", category:"combat",
                   primaryStat:"REF", description:"", excludes:["__fixture-a"] };
  const adv = { id:"__fixture-a", name:"Fixture A", cost:1, maxRank:2, description:"" };
  D.skills.push(skill); D.advantages.push(adv);
  try {
    const ch = subject();
    ch.skills["__fixture-skill"] = { rank:1, ipe:0 };
    // Direction: the advantage says nothing, but the held skill excludes it.
    const lockA = Engine.optionLock(ch, "advantage", "__fixture-a");
    assert.equal(lockA.locked, true, "a held skill's excludes must lock the other side");
    assert.equal(lockA.by, "Fixture Skill");
    // Direction: the skill's own excludes fires when the advantage is held.
    ch.advantages = [{ id:"__fixture-a", rank:1, notes:"" }];
    const lockSkill = Engine.optionLock(ch, "skill", "__fixture-skill");
    assert.equal(lockSkill.locked, true, "a skill's own excludes must fire against a held advantage");
    assert.equal(lockSkill.by, "Fixture A");
  } finally { D.skills.pop(); D.advantages.pop(); }
});

test("picksFor scales the slot count with rank and setSelection refuses a duplicate", () => {
  withFixture(() => {
    const ch = subject();
    ch.advantages = [{ id:"__fixture-a", rank:2, notes:"" }];
    const [st] = Engine.picksFor(ch, "advantage", "__fixture-a");
    assert.equal(st.need, 2, "perRank did not scale with rank");
    assert.equal(st.complete, false);
    assert.ok(st.options.every(o => Engine.skillById(o.id).category === "combat"),
      "the category filter let a non-combat skill through");

    assert.equal(Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 0, "handguns").ok, true);
    const dup = Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 1, "handguns");
    assert.equal(dup.ok, false, "distinct let the same skill be chosen twice");
    assert.match(dup.why, /different one for each rank/);
    assert.equal(Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 1, "melee").ok, true);
    assert.equal(Engine.picksFor(ch, "advantage", "__fixture-a")[0].complete, true);

    // Beyond the last slot there is nothing to write to.
    assert.equal(Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 2, "archery").ok, false);
  });
});

test("trimSelections drops the slots a rank drop took away", () => {
  withFixture(() => {
    const ch = subject();
    ch.advantages = [{ id:"__fixture-a", rank:2, notes:"" }];
    Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 0, "handguns");
    Engine.setSelection(ch, "advantage", "__fixture-a", "skill", 1, "melee");
    ch.advantages[0].rank = 1;
    Engine.trimSelections(ch, "advantage", "__fixture-a");
    assert.deepEqual([...ch.advantages[0].selections.skill], ["handguns"]);
  });
});

test("validate reports locks, unmet gates and unfilled picks on the CP step", () => {
  withFixture(() => {
    const ch = subject({ base: 4 });
    ch.advantages = [{ id:"__fixture-a", rank:1, notes:"" }];
    ch.disadvantages = [{ id:"__fixture-b", rank:1, notes:"" }];
    const msgs = Engine.validate("character-points", ch)
      .filter(i => i.level === "error").map(i => i.msg);
    assert.ok(msgs.some(m => /can.t be taken together/.test(m)), msgs.join(" | "));
    assert.ok(msgs.some(m => /Fixture A requires/.test(m)), msgs.join(" | "));
    assert.ok(msgs.some(m => /Choose 1 Skill for Fixture A \(0\/1\)/.test(m)), msgs.join(" | "));
  });
});

test("a freeform GM-approval pick warns, it never blocks the lock", () => {
  // The mechanical picks are the app's business, the fiction is the table's. A
  // player who has not had the GM conversation yet must still be able to
  // finish a character.
  const ch = subject();
  ch.disadvantages = [{ id:"cursed", rank:1, notes:"" }];
  const issues = Engine.validate("character-points", ch);
  const about = issues.filter(i => /Cursed/.test(i.msg));
  assert.equal(about.length, 1, `expected one Cursed issue, got: ${issues.map(i=>i.msg).join(" | ")}`);
  assert.equal(about[0].level, "warn", "an unwritten curse is blocking the lock");
});

test("the new readers are total on every character migrate() can return", () => {
  const failures = [];
  for (const [label, ch] of Object.entries(degenerates())){
    for (const kind of ["advantage", "disadvantage", "skill"]){
      for (const id of ["common-sense", "cursed", "martial-arts", "no-such-id"]){
        for (const fn of ["optionLock", "requirementState", "picksFor"]){
          try { Engine[fn](ch, kind, id); }
          catch (e) { failures.push(`${fn}(${label}, ${kind}, ${id}) -> ${e.message}`); }
        }
        try { Engine.setSelection(ch, kind, id, "skill", 0, "handguns"); }
        catch (e) { failures.push(`setSelection(${label}, ${kind}, ${id}) -> ${e.message}`); }
        try { Engine.trimSelections(ch, kind, id); }
        catch (e) { failures.push(`trimSelections(${label}, ${kind}, ${id}) -> ${e.message}`); }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("migrate keeps Focused Skill picks a list of ids, and validate names the ones that don't count (Decision 134)", () => {
  const junk = Engine.migrate({ identity:{ archetype:"professional" }, creation:{ powerLevel:"heroic" },
                                archetypeChoices:{ specialization:["mercenary"], focusedSkillPicks:[7, null, {}, "no-such-skill", "rifles"] } });
  assert.equal(junk.archetypeChoices.focusedSkillPicks.join(), "no-such-skill,rifles");
  assert.equal(Engine.focusedSkillIds(junk).includes("no-such-skill"), false, "a pick outside the options became Focused");
  assert.ok(Engine.validate("archetype", junk).some(i => /no-such-skill can't be one/.test(i.msg)));
  const text = Engine.migrate({ archetypeChoices:{ focusedSkillPicks:"rifles" } });
  assert.equal(Array.isArray(text.archetypeChoices.focusedSkillPicks) && text.archetypeChoices.focusedSkillPicks.length, 0);
});

test("migrate folds the three old specialization fields into one array (A3)", () => {
  // Schema 0.5. The three fields all meant "the required pick"; two parallel
  // models were the root of A1 and A2.
  const arc = Engine.migrate({ identity:{ archetype:"arcanist" },
                               archetypeChoices:{ aberrations:["arcane-fortitude","unshakable-mind"] } });
  assert.deepEqual([...arc.archetypeChoices.specialization], ["arcane-fortitude","unshakable-mind"]);

  const prof = Engine.migrate({ identity:{ archetype:"professional" },
                                archetypeChoices:{ subtype:"cleaner" } });
  assert.deepEqual([...prof.archetypeChoices.specialization], ["cleaner"]);

  const old = Engine.migrate({ identity:{ archetype:"werewolf", specialization:"trueborn" } });
  assert.deepEqual([...old.archetypeChoices.specialization], ["trueborn"]);

  // The retired fields are gone, not merely ignored — leaving them would let a
  // reader drift back onto the old path.
  for (const c of [arc, prof, old]){
    assert.equal(c.archetypeChoices.aberrations, undefined);
    assert.equal(c.archetypeChoices.subtype, undefined);
    assert.equal(c.identity.specialization, undefined);
    assert.equal(c.meta.schemaVersion, "0.37");
  }
  // Idempotent: migrating twice must not empty what the first pass moved.
  assert.deepEqual([...Engine.migrate(arc).archetypeChoices.specialization],
                   ["arcane-fortitude","unshakable-mind"]);
});

test("specializationNeed comes from the data, not from the archetype's name", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "arcanist";
  const arc = D.archetypes.find(a => a.id === "arcanist");
  for (const pl of D.powerLevels){
    ch.creation.powerLevel = pl.id;
    assert.equal(Engine.specializationNeed(ch),
                 arc.campaignPowerScaling.byPowerLevel[pl.id].aberrations,
                 `arcanist at ${pl.id}`);
  }
  // No countBy means exactly one — the silence is the declaration.
  for (const id of ["professional", "werewolf"]){
    ch.identity.archetype = id;
    assert.equal(Engine.specializationNeed(ch), 1, id);
  }
});

// ── Adversarial review of PR #7 — the findings, as guards ─────────────
// A Professional can hold the SAME advantage twice: once free through the
// Natural Advantages pool (source:"natural") and once bought with CP
// (notes:""). `favored-skill` is in that pool AND carries picks, so this is
// reachable with shipped data, not a hypothetical.

/** A Professional holding favored-skill both free and purchased. */
function doubleHeld({ natural = 2, purchased = 1 } = {}){
  const ch = subject();
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["cleaner"];
  ch.archetypeChoices.naturalAdvantages = [{ id: "favored-skill", rank: natural }];
  ch.advantages = [];
  if (natural)   ch.advantages.push({ id: "favored-skill", rank: natural, notes: "", source: "natural" });
  if (purchased) ch.advantages.push({ id: "favored-skill", rank: purchased, notes: "" });
  return ch;
}

test("a trait held both free and purchased is ONE trait, counted once (review #1)", () => {
  // entryFor's .find() had no `notes` filter, so picksFor/setSelection/
  // trimSelections read and wrote whichever copy happened to come first —
  // silently, and differently depending on allocation order.
  const ch = doubleHeld({ natural: 2, purchased: 1 });
  const [st] = Engine.picksFor(ch, "advantage", "favored-skill");
  assert.equal(st.need, 3, "the two copies are not being counted as one trait");

  // A write must land somewhere a read can see it, whichever copy is first.
  Engine.setSelection(ch, "advantage", "favored-skill", "skill", 0, "handguns");
  assert.equal(Engine.picksFor(ch, "advantage", "favored-skill")[0].chosen[0], "handguns",
    "the write went to a copy the read cannot see");

  // Order must not change the answer.
  const flipped = doubleHeld({ natural: 2, purchased: 1 });
  flipped.advantages.reverse();
  Engine.setSelection(flipped, "advantage", "favored-skill", "skill", 0, "handguns");
  assert.equal(Engine.picksFor(flipped, "advantage", "favored-skill")[0].chosen[0], "handguns",
    "the answer depends on which copy is stored first");
  assert.equal(Engine.picksFor(flipped, "advantage", "favored-skill")[0].need, 3);

  // Exactly one copy carries the store — two would drift apart again.
  const carriers = ch.advantages.filter(a => a.selections && a.selections.skill);
  assert.equal(carriers.length, 1, "both copies grew their own selections");
});

test("distinctness spans a trait held both free and purchased (review #1)", () => {
  // Assert the REASON, not just the refusal: before the fix slot 1 did not
  // exist at all (need came from one copy's rank), so this refused with
  // "no slot" and passed while testing nothing.
  const ch = doubleHeld({ natural: 1, purchased: 1 });
  assert.equal(Engine.picksFor(ch, "advantage", "favored-skill")[0].need, 2,
    "the two rows are not adding up to one trait of rank 2");
  assert.equal(Engine.setSelection(ch, "advantage", "favored-skill", "skill", 0, "handguns").ok, true);
  const dup = Engine.setSelection(ch, "advantage", "favored-skill", "skill", 1, "handguns");
  assert.equal(dup.ok, false, "the same Skill was accepted twice across the two rows");
  assert.match(dup.why, /different one for each rank/,
    `refused for the wrong reason: ${dup.why}`);
});

test("a free-only trait demands its picks and clears when they are filled", () => {
  // The engine half of review #2 was already right: a natural-mirrored entry
  // does demand its picks. The bug was entirely in the UI, which rendered no
  // control for it — guarded in tests/smoke-sheet-play-hits.test.mjs. This pins the invariant
  // the UI fix has to satisfy.
  const ch = doubleHeld({ natural: 2, purchased: 0 });
  const [st] = Engine.picksFor(ch, "advantage", "favored-skill");
  assert.equal(st.need, 2, "a free-only trait asks for nothing");
  const errs = Engine.validate("character-points", ch)
    .filter(i => i.level === "error" && /Favored Skill/.test(i.msg));
  assert.equal(errs.length, 1, "the demand disappeared instead of being made fillable");

  for (const [i, id] of ["handguns", "melee"].entries())
    Engine.setSelection(ch, "advantage", "favored-skill", "skill", i, id);
  assert.equal(Engine.validate("character-points", ch)
    .filter(i => i.level === "error" && /Favored Skill/.test(i.msg)).length, 0,
    "filling every slot did not clear the error");
});

test("specializationNeed asks for nothing when it cannot resolve a count (review #6)", () => {
  // main gated the aberration requirement behind a live scaling row. Falling
  // back to 1 makes a corrupt import demand a pick the data never asked for.
  const ch = Engine.newCharacter();
  ch.identity.archetype = "arcanist";          // declares countBy
  ch.creation.powerLevel = null;               // ...which cannot be resolved
  assert.equal(Engine.specializationNeed(ch), 0,
    "an unresolvable countBy invented a requirement");
  assert.equal(Engine.validate("archetype", ch)
    .filter(i => i.level === "error" && /Aberration/.test(i.msg)).length, 0);

  // An archetype with no countBy still means exactly one — unchanged.
  ch.identity.archetype = "professional";
  assert.equal(Engine.specializationNeed(ch), 1);
});

// ── Batch 3b — grants (Decisions 87-88) ────────────────────────────────

test("Educated adds 10 Skill Points per rank to the pool (grants)", () => {
  const ch = subject();
  ch.creation.rolls.skillPoints = 30;
  const before = Engine.skillPool(ch).total;
  ch.advantages.push({ id: "educated", rank: 2, notes: "" });
  assert.equal(Engine.skillPool(ch).total, before + 20);
});

test("Hard to Kill adds 1 HP per Health Level per rank (grants)", () => {
  const ch = subject({ bod: 5 });
  const before = Engine.health(ch).hpPer;
  ch.advantages.push({ id: "hard-to-kill", rank: 3, notes: "" });
  assert.equal(Engine.health(ch).hpPer, before + 3);
});

test("Lucky and Unlucky shift LUCK spend costs, and cancel out if both are held (grants)", () => {
  const ch = subject();
  const costsById = c => Object.fromEntries(Engine.luckState(c).spendActions.map(sa => [sa.id, sa.cost]));
  const base = costsById(ch);
  assert.equal(base.boost, 2);
  assert.equal(base.explode, 3);

  ch.advantages.push({ id: "lucky", rank: 1, notes: "" });
  const lucky = costsById(ch);
  assert.equal(lucky.boost, 1, "Boost should cost 1 with Lucky");
  assert.equal(lucky.explode, 2, "Explode should cost 2 with Lucky");

  ch.disadvantages.push({ id: "unlucky", rank: 1, notes: "" });
  const both = costsById(ch);
  assert.equal(both.boost, base.boost, "Lucky + Unlucky did not cancel back to base");
  assert.equal(both.explode, base.explode, "Lucky + Unlucky did not cancel back to base");
});

test("a LUCK spend cost never drops below 0 (grants floor)", () => {
  const ch = subject();
  // Pathological — Lucky is maxRank 1 — but the floor has to hold
  // structurally regardless of how a future grant stacks discounts.
  ch.advantages.push({ id: "lucky", rank: 1, notes: "" });
  ch.advantages.push({ id: "lucky", rank: 1, notes: "second" });
  for (const sa of Engine.luckState(ch).spendActions) assert.ok(sa.cost >= 0, `${sa.id} went negative`);
});

test("Long-Lived's Milestone grants stack across ranks (F17, Decision 88)", () => {
  const ch = subject();
  assert.equal(Engine.milestoneState(ch).minorAvail, 0);
  assert.equal(Engine.milestoneState(ch).majorAvail, 0);

  ch.advantages.push({ id: "long-lived", rank: 3, notes: "" });
  const ms = Engine.milestoneState(ch);
  assert.equal(ms.minorAvail, 2, "rank 3 should still carry rank 1's and rank 2's Minor grants");
  assert.equal(ms.majorAvail, 1);
  assert.equal(ms.minorLeft, 2);
  assert.equal(ms.majorLeft, 1);
});

test("Long-Lived below rank 2 grants only what its rank has reached", () => {
  const ch = subject();
  ch.advantages.push({ id: "long-lived", rank: 1, notes: "" });
  const ms = Engine.milestoneState(ch);
  assert.equal(ms.minorAvail, 1);
  assert.equal(ms.majorAvail, 0);
});

test("grants() is computed live off held traits, never stored on the character", () => {
  const ch = subject();
  ch.advantages.push({ id: "educated", rank: 1, notes: "" });
  assert.equal(Engine.grants(ch).skillPoints, 10);
  ch.advantages = [];
  assert.equal(Engine.grants(ch).skillPoints, 0, "a removed advantage's effect survived");
});

// ── Conditions (Decisions 95–96) ──────────────────────────────────────

test("the Conditions catalog is well-formed: unique ids, typed hooks, real locations", () => {
  const ids = D.conditions.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate condition id");
  for (const c of D.conditions) {
    for (const k of ["id", "name", "short", "effect", "recovery"])
      assert.equal(typeof c[k], "string", `${c.id}.${k}`);
    for (const k of ["painLevels", "rollPenalty", "attackDefense"])
      if (k in c) assert.equal(typeof c[k], "number", `${c.id}.${k}`);
    if (c.counter) assert.ok(c.counter.max > 0 && c.counter.label, `${c.id}.counter`);
  }
  // Every row of 0540's table, plus Dying (plan CQ9).
  assert.equal(D.conditions.length, 20);
  assert.ok(D.bodyLocations.length >= 6);
});

test("a Condition's flat penalty lands on every Skill Check, and only there (F20, Decision 98)", () => {
  const ch = subject();
  const before = Engine.skillLine(ch, "handguns").checkBonus;
  Engine.addCondition(ch, { id: "disoriented" });
  const line = Engine.skillLine(ch, "handguns");
  assert.equal(line.checkBonus, before - 1);
  assert.equal(line.breakdown.conditions, -1);
  assert.equal(line.breakdown.pain, 0, "a roll penalty is not Pain");
  const p = Engine.painState(ch);
  assert.equal(p.level, 0);
  assert.equal(p.essencePenalty, 0, "just Skill Checks — Essence is untouched");
});

test("different Conditions' penalties stack; conditional and attack/defense ones are not summed (F21, Decision 98)", () => {
  const ch = subject();
  for (const id of ["burning", "disoriented", "frightened", "blinded", "prone"]) Engine.addCondition(ch, { id });
  const st = Engine.conditionState(ch);
  assert.equal(st.rollPenalty, -2, "Burning + Disoriented");
  assert.equal(st.conditional.length, 1, "Frightened is shown, not summed");
  assert.equal(st.attackDefense.map(a => a.value).join(","), "-5,-3");
  assert.equal(Engine.skillLine(ch, "handguns").breakdown.conditions, -2);
});

test("a location-bearing Condition is one per body part and demands one (F22, Decision 98)", () => {
  const ch = subject();
  assert.equal(Engine.addCondition(ch, { id: "injured" }).ok, false, "no body part was accepted");
  assert.equal(Engine.addCondition(ch, { id: "injured", location: "elbow" }).ok, false);
  assert.equal(Engine.addCondition(ch, { id: "injured", location: "left-arm" }).ok, true);
  assert.equal(Engine.addCondition(ch, { id: "injured", location: "right-leg" }).ok, true);
  assert.equal(Engine.addCondition(ch, { id: "injured", location: "left-arm" }).ok, false);
  assert.equal(Engine.conditionState(ch).active.map(a => a.label).join(" | "),
               "Injured (Left Arm) | Injured (Right Leg)");
  // A location on a Condition that has none is ignored, not a second key.
  Engine.addCondition(ch, { id: "bleeding", location: "torso" });
  assert.equal(Engine.addCondition(ch, { id: "bleeding", location: "head" }).ok, false);
  assert.equal(ch.trackers.conditions.find(e => e.id === "bleeding").location, undefined);
});

test("Conditions are inputs: nothing derived is written to the character", () => {
  const ch = subject();
  Engine.addCondition(ch, { id: "agonized" });
  Engine.addCondition(ch, { id: "stunned" });
  Engine.painState(ch); Engine.skillLine(ch, "handguns"); Engine.conditionState(ch);
  assert.deepEqual(JSON.parse(JSON.stringify(ch.trackers.conditions)),
                   [{ id: "agonized" }, { id: "stunned" }]);
});

test("adding and removing a Condition is undoable through the generic audit trail", () => {
  const ch = subject();
  let before = JSON.parse(JSON.stringify(ch));
  Engine.addCondition(ch, { id: "bleeding" });
  Engine.recordAction(ch, "condition", "Bleeding", before);
  before = JSON.parse(JSON.stringify(ch));
  Engine.removeCondition(ch, 0);
  Engine.recordAction(ch, "condition", "Bleeding cleared", before);
  Engine.undoLastAction(ch);
  assert.equal(ch.trackers.conditions.length, 1);
  Engine.undoLastAction(ch);
  assert.equal(ch.trackers.conditions.length, 0);
});

test("migrate brings a 0.7 file to 0.8: conditions, damage inputs, armor fields", () => {
  const old = subject();
  old.meta.schemaVersion = "0.7";
  delete old.trackers.conditions; delete old.trackers.massiveLevels; delete old.trackers.witheringDamage;
  old.armor = [{ id: "kevlar-vest", integrityLoss: 3, notes: "" }, { custom: true, name: "Coat", integrityLoss: 0 }];
  Engine.migrate(old);
  assert.equal(old.meta.schemaVersion, "0.37");
  assert.ok(Array.isArray(old.trackers.conditions));
  assert.equal(old.trackers.massiveLevels, 0);
  assert.equal(old.trackers.witheringDamage, 0);
  for (const a of old.armor) {
    assert.equal(a.worn, false); assert.equal(a.scrapped, false);
    assert.ok(Array.isArray(a.upgrades));
  }
  assert.equal(old.armor[0].integrityLoss, 3, "migrate must not touch existing armor state");
});

test("migrate drops junk and duplicate Conditions, keeping the first of each", () => {
  const c = Engine.migrate({ trackers: { conditions: [
    null, "bleeding", { id: 7 }, { id: "bleeding" }, { id: "bleeding", note: "second" },
    { id: "injured", location: "left-arm" }, { id: "injured", location: "right-arm" },
    { id: "injured", location: "left-arm" } ], massiveLevels: "2", witheringDamage: -4 } });
  assert.equal(c.trackers.conditions.map(e => e.id + (e.location ? "@" + e.location : "")).join(","),
               "bleeding,injured@left-arm,injured@right-arm");
  assert.equal(c.trackers.conditions[0].note, undefined, "kept the duplicate instead of the first");
  assert.equal(c.trackers.massiveLevels, 2);
  assert.equal(c.trackers.witheringDamage, 0);
});

test("a character round-trips through export and migrate with its Conditions intact", () => {
  const ch = subject();
  Engine.addCondition(ch, { id: "dying" });
  Engine.setConditionMarks(ch, 0, 2);
  Engine.addCondition(ch, { id: "maimed", location: "left-leg", note: "the train" });
  const back = Engine.migrate(JSON.parse(JSON.stringify(Engine.buildExport(ch))));
  assert.deepEqual(JSON.parse(JSON.stringify(back.trackers.conditions)),
                   JSON.parse(JSON.stringify(ch.trackers.conditions)));
  assert.deepEqual(JSON.parse(JSON.stringify(Engine.migrate(Engine.newCharacter()).trackers)),
                   JSON.parse(JSON.stringify(Engine.newCharacter().trackers)));
});

test("conditionState and versionCheck survive a Condition the data no longer defines", () => {
  const ch = Engine.migrate({ trackers: { conditions: [{ id: "no-such-condition" }, { id: "dying", marks: "lots" }] } });
  const st = Engine.conditionState(ch);
  assert.equal(st.active[0].missing, true);
  assert.equal(st.active[0].name, "no-such-condition");
  assert.equal(st.active[1].marks, 0, "a non-numeric mark count became something other than 0");
  assert.equal(st.painLevels, 0);
  assert.ok(Engine.versionCheck(ch).some(i => /Condition "no-such-condition"/.test(i)));
});

test("versionCheck reports an orphaned weapon, armor, gear, spell or specialization id (C9)", () => {
  const ch = subject();
  ch.weapons = [{ id: "no-such-gun" }, { id: D.weapons[0].id }];
  ch.armor = [{ id: "no-such-vest" }, { id: D.armor[0].id }];
  ch.gear = [{ id: "no-such-kit", qty: 1 }, { id: D.equipment[0].id, qty: 1 }];
  ch.panelData = { grimoire: [{ spellId: "no-such-spell", stage: "known" }, { spellId: D.spells[0].id, stage: "known" }] };
  ch.archetypeChoices.specialization = ["no-such-origin"];
  const issues = Engine.versionCheck(Engine.migrate(ch));
  for (const [kind, id] of [["Weapon", "no-such-gun"], ["Armor", "no-such-vest"], ["Gear", "no-such-kit"],
                            ["Spell", "no-such-spell"], ["Specialization", "no-such-origin"]])
    assert.ok(issues.some(i => i.startsWith(`${kind} "${id}"`)), `${kind} "${id}" went unreported`);
  // E5: counted by the template's own tail, so a line that goes back to its old words isn't counted (and the five-before fails).
  const tail = D.appCopy.orphanLine.split('"{name}"')[1];
  assert.ok(tail && tail.length > 10, "orphanLine's tail is too short to count by");
  const orphans = list => list.filter(i => i.endsWith(tail));
  assert.equal(orphans(issues).length, 5, "five orphans, five lines in the one wording: " + issues.join(" · "));
  // What the data still defines, and a typed row, report nothing.
  ch.weapons = [{ id: D.weapons[0].id }, { custom: true, name: "Grandpa's revolver" }];
  ch.armor = [{ id: D.armor[0].id }]; ch.gear = [{ id: D.equipment[0].id, qty: 1 }];
  ch.panelData = { grimoire: [{ spellId: D.spells[0].id, stage: "known" }] };
  ch.archetypeChoices.specialization = [];
  const left = orphans(Engine.versionCheck(Engine.migrate(ch)));
  assert.equal(left.length, 0, left.join(" · "));
});

test("schema 0.13 moves the natural-advantage marker out of notes, undo history included (A11, Decision 142)", () => {
  // A 0.12 Professional: one free row, one bought, and an undo entry recorded
  // before the migration that restores the whole list in the old shape.
  const old = doubleHeld();
  old.meta.schemaVersion = "0.12";
  old.advantages = [{ id: "favored-skill", rank: 2, notes: "natural" }, { id: "favored-skill", rank: 1, notes: "" }];
  old.audit = [{ seq: 1, date: "2026-09-01", kind: "admin", label: "Admin", patch: [
    { path: ["advantages"], type: "array", op: "set", before: [{ id: "favored-skill", rank: 2, notes: "natural" }] },
    { path: ["advantages"], type: "array", op: "removeAt", index: 0, item: { id: "favored-skill", rank: 1, notes: "natural" } }] }];
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.equal(m.advantages[0].source, "natural");
  assert.equal(m.advantages[0].notes, "", "the marker stayed in the player's notes");
  assert.equal(m.advantages[1].source, undefined);
  assert.equal(Engine.advSpent(m), Engine.advSpent(doubleHeld({ natural: 0 })), "the free row started costing CP");
  const [set, remove] = m.audit[0].patch;
  assert.equal(set.before[0].source, "natural", "a stored undo patch kept the old shape");
  assert.equal(remove.item.source, "natural", "a stored undo row kept the old shape");
  Engine.undoLastAction(m);
  assert.equal(m.advantages.length, 1);   // ops replay last-first, so the list `set` wins
  assert.equal(m.advantages[0].source, "natural", "undo past the migration restored the old shape");
  assert.equal(m.advantages[0].notes, "");
  // From 0.13 on, a note is only a note: "natural" typed as text buys nothing free.
  const now = doubleHeld({ natural: 0 });
  now.advantages[0].notes = "natural";
  const n = Engine.migrate(JSON.parse(JSON.stringify(now)));
  assert.equal(n.advantages[0].source, undefined);
  assert.ok(Engine.advSpent(n) > 0, "a 0.13 note reading \"natural\" made a bought advantage free");
  // Anything but "natural" in source is dropped, never kept as a third kind.
  now.advantages[0].source = "gift";
  assert.equal(Engine.migrate(JSON.parse(JSON.stringify(now))).advantages[0].source, undefined);
});

// ── Design-team rulings, 2026-09-22 (Decision 97) ─────────────────────

test("learning a new skill after creation costs a flat 25 IP, not the rank-1 price (F14)", () => {
  const ch = subject();
  const fresh = Engine.ipCost(ch, "skill", "handguns");
  assert.equal(fresh.ok, true);
  assert.equal(fresh.from, 0);
  assert.equal(fresh.cost, 25);
  assert.equal(D.ip.skillIncreaseCost.newSkill, 25, "the price lives in the data");
  // Past rank 0 the formula is unchanged: 5 × current rank.
  ch.skills.handguns = { rank: 1, ipe: 0 };
  assert.equal(Engine.ipCost(ch, "skill", "handguns").cost, 5);
  ch.skills.handguns = { rank: 4, ipe: 0 };
  assert.equal(Engine.ipCost(ch, "skill", "handguns").cost, 20);
});

test("a Focused skill keeps its 3× rate past rank 0, and a new one is 25 IP too (F14, literal reading)", () => {
  const ch = subject();
  ch.identity.archetype = "professional";
  const sub = Engine.archetype(ch).specialization.options.find(o => ((o.focusedSkills || {}).ids || []).length);
  ch.archetypeChoices.specialization = [sub.id];
  const id = Engine.focusedSkillIds(ch)[0];
  assert.ok(id, "no Focused skill resolved for the fixture");
  delete ch.skills[id];
  assert.equal(Engine.ipCost(ch, "skill", id).cost, 25);
  ch.skills[id] = { rank: 2, ipe: 0 };
  const c = Engine.ipCost(ch, "skill", id);
  assert.equal(c.focused, true);
  assert.equal(c.cost, 6);
});

test("closed flags stay closed: LUCK and boosts are 1:1 CP, Long-Lived stacks (F1, F2, F17)", () => {
  assert.equal(D.resources.luck.cpCostPerPoint, 1);
  assert.equal(D.resources.luck.flagged, undefined);
  assert.equal(D.creationFlow.boostRules.cpCostPerPoint, 1);
  assert.equal(D.creationFlow.boostRules.flagged, undefined);
  assert.equal(Engine.advById("long-lived").flagged, undefined);
  assert.equal(D.ip.flagged, undefined);
});

test("different Conditions' penalties stop at the -8 cap (F21, Decision 98)", () => {
  assert.equal(D.conditionRules.penaltyStacking.cap, -8);
  D.conditions.push({ id: "__fixture-a", name: "A", rollPenalty: -5 }, { id: "__fixture-b", name: "B", rollPenalty: -5 });
  try {
    const ch = subject();
    ch.trackers.conditions = [{ id: "__fixture-a" }, { id: "__fixture-b" }];
    assert.equal(Engine.conditionState(ch).rollPenalty, -8);
    assert.equal(Engine.skillLine(ch, "handguns").breakdown.conditions, -8);
  } finally { D.conditions.splice(-2, 2); }
});

test("only Injured and Maimed are body-part Conditions (F22, Decision 98)", () => {
  assert.deepEqual([...D.conditions.filter(c => c.location).map(c => c.id)], ["injured", "maimed"]);
  const ch = subject();
  assert.equal(Engine.addCondition(ch, { id: "desynced" }).ok, true, "DeSynced still demands a body part");
});

test("the Conditions rules carry no open flag any more (F20–F22 closed)", () => {
  for (const k of ["rollPenalty", "penaltyStacking"])
    assert.equal(D.conditionRules[k].flagged, undefined, k);
});

// ── Taking a hit (Decision 99) ────────────────────────────────────────
// The CRB's numbers are pinned in rules.test.mjs; these guard the machinery.

test("resolveHit and applyHit are total: every degenerate character, every kind of hit", () => {
  const hits = [
    {}, { damage: "x" }, { damage: 5 }, { damage: 5, damageType: "nope" },
    { damage: 12, damageType: "ballistic", protRoll: 3 },
    { damage: 12, damageType: "ballistic", protRoll: "x" },
    { damage: 30, damageType: "blunt", category: "massive", location: "nowhere" },
    { damage: 30, damageType: "energy", category: "withering", ap: true },
  ];
  const failures = [];
  for (const [label, ch] of Object.entries(degenerates())){
    hits.forEach((hit, i)=>{
      try {
        Engine.resolveHit(ch, hit);
        Engine.applyHit(ch, hit, { shock: "fail", atZero: "fail", conditions: ["bleeding", { id: "injured", location: "torso" }] });
      } catch (e) { failures.push(`hit #${i} on ${label} -> ${e.message}`); }
    });
  }
  assert.deepEqual(failures, []);
});

test("resolveHit is pure: it reports a patch and writes nothing", () => {
  const ch = subject();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  const before = JSON.stringify(ch);
  const r = Engine.resolveHit(ch, { damage: 25, damageType: "ballistic", category: "massive" });
  assert.equal(JSON.stringify(ch), before);
  assert.equal(r.patch.armor.scrapped, true);
});

test("a hit is one undoable action, armor and Conditions included (plan P6)", () => {
  const ch = subject();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  const snap = JSON.parse(JSON.stringify(ch));
  Engine.applyHit(ch, { damage: 30, damageType: "ballistic", category: "massive" },
                  { conditions: [{ id: "maimed", location: "left-arm" }], atZero: "fail" });
  Engine.recordAction(ch, "damage", "Took a hit", snap);
  assert.ok(ch.trackers.massiveLevels > 0 && ch.armor[0].scrapped && ch.trackers.conditions.length > 0);
  assert.ok(Engine.undoLastAction(ch).ok);
  const strip = c => JSON.stringify({ ...c, audit: [] });
  assert.equal(strip(ch), strip(snap));
});

test("applyHit re-resolves from its inputs, so a stale preview can't write stale numbers", () => {
  const ch = subject();
  const hit = { damage: 6, damageType: "blade" };
  Engine.resolveHit(ch, hit);                // the dialog's preview
  ch.trackers.damage = 10;                   // something else changed meanwhile
  Engine.applyHit(ch, hit);
  assert.equal(ch.trackers.damage, 16);
});

test("applyHit only adds Conditions the hit offered (no Injured from a regular hit, CQ5)", () => {
  const ch = subject({ bod: 10 });
  const r = Engine.applyHit(ch, { damage: 8, damageType: "ballistic" },
                            { conditions: ["bleeding", { id: "injured", location: "left-arm" }] });
  assert.equal(r.added.join(","), "bleeding");
});

test("Withering is recorded as the part of the damage that got through", () => {
  const ch = subject({ bod: 10 });
  ch.armor.push({ custom: true, name: "Vest", prot: "1d6", res: 3, integrity: 20, integrityLoss: 0, worn: true, scrapped: false, upgrades: [] });
  Engine.applyHit(ch, { damage: 9, damageType: "ballistic", category: "withering", protRoll: 2 });
  assert.equal(ch.trackers.damage, 4);
  assert.equal(ch.trackers.witheringDamage, 4);
  Engine.applyHit(ch, { damage: 3, damageType: "blade" });
  assert.equal(ch.trackers.witheringDamage, 4, "a regular hit adds none");
});

test("resolveHit refuses a PROT roll the worn die can't produce", () => {
  const ch = subject();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  assert.equal(Engine.resolveHit(ch, { damage: 8, damageType: "blade", protRoll: 7 }).ok, false, "1d6 can't roll 7");
  assert.equal(Engine.resolveHit(ch, { damage: 8, damageType: "blade" }).ok, false, "PROT is required when armor answers");
  assert.equal(Engine.resolveHit(ch, { damage: 8, damageType: "blade", protRoll: 6 }).ok, true);
});

test("how a damage category resolves is data, not its id (PR #26 review, findings 2–3)", () => {
  // A synthetic category, the way the Batch 3 fixtures work: if the engine
  // still keyed on the literal "massive", this one would resolve as regular.
  const fixture = { id: "__fixture-siege", name: "Fixture", bypassesArmor: true, inflicts: ["deafened"], text: "" };
  D.damageCategories.push(fixture);
  try {
    const r = Engine.resolveHit(subject({ bod: 10 }), { damage: 20, damageType: "blunt", category: fixture.id });
    assert.equal(r.bypassesArmor, true);
    assert.equal(r.levelsLost, 3, "20 bypassing damage, no armor: 2 + 1");
    assert.ok(r.prompts.conditions.includes("deafened"), "the category's own inflicts weren't offered");
    assert.ok(!r.prompts.conditions.includes("injured"), "Massive's inflicts leaked onto another category");
  } finally { D.damageCategories.pop(); }
});

test("F23 is closed (Decision 219): an Electric hit carries no unsettled note", () => {
  const r = Engine.resolveHit(subject(), { damage: 5, damageType: "electric" });
  assert.equal(r.notes.length, 0);
  assert.equal(Engine.resolveHit(subject(), { damage: 5, damageType: "blade" }).notes.length, 0);
});

// ── Loadout & recovery (Decision 100) ─────────────────────────────────
// The CRB's numbers are pinned in rules.test.mjs; these guard the machinery.

test("the Loadout and recovery functions are total on every degenerate character", () => {
  const failures = [];
  for (const [label, ch] of Object.entries(degenerates())){
    ch.weapons.push(null, 4, { id: "no-such-weapon" }, { custom: true }, { id: "combat-knife" });
    const calls = {
      weaponLine: () => [-1, 0, 1, 2, 3, 4, 99].forEach(i => Engine.weaponLine(ch, i)),
      upgradeOptions: () => [-1, 0, 1, 2, 3, 99].forEach(i => Engine.upgradeOptions(ch, i)),
      setWorn: () => [0, 1, 2, 3, 99].forEach(i => Engine.setWorn(ch, i, true)),
      weaponClass: () => [-1, 0, 1, 2, 3, 4, 99].forEach(i => Engine.weaponClass(ch, i)),
      setInUse: () => [-1, 0, 1, 2, 3, 4, 99].forEach(i => { Engine.setInUse(ch, i, true); Engine.setInUse(ch, i, false); }),
      addUpgrade: () => [0, 2, 3, 99].forEach(i => Engine.addUpgrade(ch, i, "Tri-Weave")),
      removeUpgrade: () => [0, 2, 3, 99].forEach(i => Engine.removeUpgrade(ch, i, 0)),
      armorWear: () => [0, 2, 3, 99].forEach(i => Engine.armorWear(ch, i, { difficulty: "hard", roll: 3, selfHealCheck: 4, selfHealRoll: 2 })),
      repairArmor: () => [0, 2, 3, 99].forEach(i => { Engine.repairArmor(ch, i, { roll: 2 }); Engine.repairArmor(ch, i, { full: true }); }),
      naturalHealing: () => Engine.naturalHealing(ch),
      tagReading: () => Engine.tagReading(ch),
      naturalArmor: () => { Engine.naturalArmor(ch, ["iron-shirt", "x"]); Engine.naturalArmor(ch, "junk"); },
      nanomedKit: () => [undefined, 0, -3, "x", 2, 99].forEach(d => Engine.nanomedKit(ch, d)),
      nanomed: () => { Engine.heal(ch, { kind: "nanomed", dose: "x", hp: 2 }); Engine.heal(ch, { kind: "nanomed" }); },
      heal: () => { Engine.heal(ch, { kind: "natural", hp: 3 }); Engine.heal(ch, { kind: "focused", hp: "x", clear: [0, 9], massive: 99 }); Engine.heal(ch, {}); },
      healStep: () => { // Decision 220: junk house rules and damage far past zero
        for (const rules of ["yes", [], null, 7, { keepDamagePastZero: "yes" }, { keepDamagePastZero: true }]){
          ch.houseRules = rules; ch.trackers.damage = 9999;
          Engine.healStep(ch, 5); Engine.healStep(ch, "x"); Engine.healStep(ch, -3); Engine.heal(ch, { kind: "focused", hp: 4, massive: 2 }); Engine.hlState(ch);
        } },
      resolveReset: () => { Engine.resolveReset(ch); Engine.resolveReset(ch, { sources: { 0: "x" } }); },
      applyReset: () => Engine.applyReset(ch, { sources: { 0: 2, 1: 2, 2: 2, 3: 2 } }, { atZero: "fail", dyingCheck: "fail" }),
      addLoadout: () => { Engine.addLoadout(ch, "armor", "kevlar-vest", { buy: true }); Engine.addLoadout(ch, "weapons", "nope"); Engine.addLoadout(ch, "gear", "x"); },
      addCustomLoadout: () => { Engine.addCustomLoadout(ch, "armor"); Engine.addCustomLoadout(ch, "weapons"); Engine.addCustomLoadout(ch, "x"); },
      removeLoadout: () => { Engine.removeLoadout(ch, "armor", 99); Engine.removeLoadout(ch, "weapons", 0); },
      weaponModReasons: () => { // Decision 221: a junk refusalText falls back, never throws
        ch.weapons.push({ id: "sg88-siege-breaker", notes: "", mods: [], roundsSpent: 0 }); const at = ch.weapons.length - 1;
        for (const g of D.weaponModGlossary) for (const junk of ["x", [], null, 7, { shotguns: 5 }, { shotguns: null }, { shotguns: [] }, { constructor: "x" }])
          withData(g, "refusalText", junk, () => Engine.weaponModOptions(ch, at)); },
      weaponMods: () => [-1, 0, 1, 2, 3, 4, 99].forEach(i => { Engine.weaponModOptions(ch, i); Engine.addWeaponMod(ch, i, "Scope"); Engine.addWeaponMod(ch, i, "nope"); Engine.removeWeaponMod(ch, i, 0); }),
      rounds: () => [-1, 0, 1, 2, 3, 4, 99].forEach(i => { Engine.fireWeapon(ch, i, "S"); Engine.fireWeapon(ch, i, "x"); Engine.fireWeapon(ch, i); Engine.reloadWeapon(ch, i); Engine.reloadWeapon(ch, i, { anyway: true });
        for (const part of [-1, 0, 1, 99, "x", null, NaN, {}]) Engine.reloadWeapon(ch, i, { part }); }),   // P9b: a part index is any junk
      gear: () => { ch.gear.push(null, 3, { id: "nope" }, { custom: true }, { id: "shield-charm", chargesUsed: "x" }, { id: "quickstitch", qty: -4 },
        ...["x", -1, null, {}, NaN, 18].map(roundsLeft => ({ id: "rifle-rounds", qty: 1, roundsLeft })), { id: "quickstitch", roundsLeft: 4 }, { custom: true, roundsLeft: 9 });   // P9b: a part-used row with a junk count
        [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 99].forEach(i => { Engine.gearLine(ch, i); Engine.useGear(ch, i, 1); Engine.useGear(ch, i, -1); Engine.useGear(ch, i, "x"); Engine.useCharge(ch, i); Engine.rechargeGear(ch, i); });
        Engine.carriedGear(ch, "quickstitch"); Engine.carriedGear(null, "x"); Engine.addLoadout(ch, "gear", "quickstitch", { buy: true }); Engine.catalogLine(ch, "gear", "shield-charm"); },
      catalogLine: () => { Engine.catalogLine(ch, "weapons", "combat-knife"); Engine.catalogLine(ch, "armor", "kevlar-vest");
        Engine.catalogLine(ch, "weapons", "nope"); Engine.catalogLine(ch, "gear", "x"); Engine.catalogLine(null, "weapons", "combat-knife"); },
    };
    for (const [fn, call] of Object.entries(calls)){
      try { call(); } catch (e) { failures.push(`${fn}(${label}) -> ${e.message}`); }
    }
  }
  assert.deepEqual(failures, []);
});

test("W4: a catalog entry's line before it's carried matches the line once it is, and Buy says why not", () => {
  const ch = subject();
  ch.trackers.credits.current = 1000;
  D.weapons.forEach((w, i) => {
    ch.weapons.push({ id: w.id, notes: "" });
    const carried = { ...Engine.weaponLine(ch, i) }, pre = { ...Engine.catalogLine(ch, "weapons", w.id) };
    for (const k of ["kind", "price", "availability", "flavorLine", "buy"]) delete pre[k];   // the catalog's own
    for (const k of Object.keys(pre)) assert.deepEqual(pre[k], carried[k], `${w.id}: ${k} differs before and after carrying it`);
  });
  const vest = Engine.catalogLine(ch, "armor", "kevlar-vest");
  assert.deepEqual([vest.prot, vest.res, vest.integrityMax, vest.price, vest.buy.ok], ["1d6", 2, 20, 500, true]);
  const pricey = D.weapons.find(w => w.cost > 1000);
  assert.match(Engine.catalogLine(ch, "weapons", pricey.id).buy.why, /You have 1,000Ç/);
  const noPrice = [...D.weapons, ...D.armor].find(d => !(typeof d.cost === "number" && d.cost > 0));
  if (noPrice) assert.equal(Engine.catalogLine(ch, D.weapons.includes(noPrice) ? "weapons" : "armor", noPrice.id).buy.ok, false);
  assert.equal(Engine.catalogLine(ch, "weapons", "nope"), null);
});

test("every catalog weapon resolves: its category is listed, its skill exists, its damage reads", () => {
  const cats = new Set(D.weaponCategories.map(c => c.id));
  const ch = subject();
  D.weapons.forEach((w, i) => {
    assert.ok(cats.has(w.category), `${w.id}: category "${w.category}" isn't in weaponCategories`);
    assert.ok(Engine.skillById(w.skill), `${w.id}: skill "${w.skill}" doesn't exist`);
    ch.weapons.push({ id: w.id, notes: "" });
    const l = Engine.weaponLine(ch, i);
    assert.equal(typeof l.attack, "number", `${w.id}: no attack total`);
    if (typeof w.damage === "number" || /^BOD\+\d+$/.test(String(w.damage)))
      assert.equal(typeof l.damage, "number", `${w.id}: damage "${w.damage}" didn't resolve`);
  });
});

test("Buy pays the catalog price out of Çredits in the same action, and one undo takes back both", () => {
  const ch = subject();
  ch.trackers.credits.current = 600;
  assert.match(Engine.addLoadout(ch, "armor", "specops-vest", { buy: true }).why, /costs 1800Ç\. You have 600Ç/);
  assert.equal(Engine.addLoadout(ch, "weapons", "hxc1-absolute", { buy: true }).ok, false, "a By Contract price was bought");
  assert.equal(Engine.addLoadout(ch, "weapons", "hxc1-absolute").ok, true, "…but it can still be added");
  const snap = JSON.parse(JSON.stringify(ch));
  const r = Engine.addLoadout(ch, "armor", "kevlar-vest", { buy: true });
  Engine.recordAction(ch, "loadout", "Bought", snap);
  assert.equal(r.paid, 500);
  assert.equal(ch.trackers.credits.current, 100);
  assert.equal(ch.trackers.credits.ledger.at(-1).note, "Bought Kevlar Vest");
  assert.ok(Engine.undoLastAction(ch).ok);
  const strip = c => JSON.stringify({ ...c, audit: [] });
  assert.equal(strip(ch), strip(snap));
});

test("wearing is one piece per slot: the first goes on, putting one on takes the other off", () => {
  const ch = subject();
  Engine.addLoadout(ch, "armor", "kevlar-vest");
  Engine.addLoadout(ch, "armor", "leather-jacket");
  Engine.addLoadout(ch, "armor", "motorcycle-helmet");
  assert.equal(ch.armor.map(a => a.worn).join(","), "true,false,true", "the first piece in each slot goes on");
  Engine.setWorn(ch, 1, true);
  assert.equal(ch.armor.map(a => a.worn).join(","), "false,true,true", "a helmet came off with the vest");
  assert.equal(Engine.armorState(ch).worn.name, "Leather Jacket");
  Engine.addCustomLoadout(ch, "armor");
  assert.equal(ch.armor[3].worn, false, "a blank custom piece went on");
});

test("the hit panel's stand-in armor is gone: armor that isn't worn doesn't answer (Decision 100)", () => {
  const ch = subject();
  const r = Engine.resolveHit(ch, { damage: 8, damageType: "ballistic", protRoll: 3, manual: { res: 5 } });
  assert.equal(r.armor, null);
  assert.equal(r.through, 8);
});

test("Integrity lost can't read past the maximum when an upgrade comes out", () => {
  const ch = subject();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 25, notes: "", worn: true, scrapped: false, upgrades: [] });
  const w = Engine.armorState(ch).worn;
  assert.deepEqual([w.integrity, w.integrityLoss], [0, 20]);
});

test("healing trims Withering to the damage left, and refuses when there's nothing to do", () => {
  const ch = subject({ bod: 10 });
  ch.trackers.damage = 10; ch.trackers.witheringDamage = 8;
  Engine.heal(ch, { kind: "natural", hp: 6 });
  assert.deepEqual([ch.trackers.damage, ch.trackers.witheringDamage], [4, 4]);
  assert.equal(Engine.heal(subject(), { kind: "natural", hp: 5 }).ok, false, "healed an unhurt character");
  assert.equal(Engine.heal(subject(), { kind: "rest", hp: 5 }).ok, false, "an unknown kind of healing");
});

test("applyReset re-resolves from its inputs, like applyHit", () => {
  const ch = subject({ bod: 10 });
  ch.trackers.conditions = [{ id: "bleeding" }];
  Engine.resolveReset(ch);                      // the panel's preview
  ch.trackers.damage = 5;                       // something else changed meanwhile
  Engine.applyReset(ch);
  assert.equal(ch.trackers.damage, 6);
  assert.equal(Engine.resolveReset(subject()).hasEffect, false, "nothing ticking, not Dying: nothing to record");
});

// ── Natural Armor (Decision 104, F25 stub) ────────────────────────────
// The engine's arrays come from the VM realm (Decision 80), so compare them
// as JSON rather than with deepEqual.
const same = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);

test("Natural Armor sums Thick Skin per rank and Shake it Off per time taken; nothing is stored", () => {
  const ch = subject();
  ch.advantages.push({ id: "thick-skin", rank: 2 });
  ch.progression.milestones.major.push({ id: "shake-it-off" }, { id: "shake-it-off" });
  const before = JSON.stringify(ch);
  const n = Engine.naturalArmor(ch);
  assert.equal(n.total, 12);
  same(n.always.map(s => [s.id, s.amount]), [["thick-skin", 2], ["shake-it-off", 10]]);
  assert.equal(JSON.stringify(ch), before, "naturalArmor wrote to the character");
  assert.equal(Engine.naturalArmor(subject()).total, 0);
});

test("Iron Shirt is conditional: BOD bonus + 1, listed but not counted until it's on", () => {
  const ch = subject({ bod: 8 });                       // BOD 8 → +2
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["true-warrior"];
  const off = Engine.naturalArmor(ch);
  assert.equal(off.total, 0);
  same(off.conditional.map(c => [c.id, c.amount, c.active]), [["iron-shirt", 3, false]]);
  assert.equal(Engine.naturalArmor(ch, ["iron-shirt"]).total, 3);
  ch.stats.BOD.base = 1;                                // −3 + 1 never goes negative
  assert.equal(Engine.naturalArmor(ch, ["iron-shirt"]).total, 0);
});

test("a hit: Natural Armor comes off after worn armor, anywhere, and AP (not from a spell) doesn't get past it", () => {
  const ch = subject({ bod: 10 });
  ch.advantages.push({ id: "thick-skin", rank: 3 });
  const hit = o => Engine.resolveHit(ch, { damage: 10, damageType: "ballistic", ...o });
  let r = hit({});
  assert.deepEqual([r.natural.absorbed, r.through], [3, 7], "no armor worn: skin still answers");
  r = hit({ ap: true });
  assert.equal(r.through, 7, "AP skipped Natural Armor");
  r = hit({ damageType: "energy" });
  assert.deepEqual([r.natural.skipped, r.through], ["type", 10], "stub: Kinetic only");
  r = hit({ category: "massive" });
  assert.equal(r.natural.skipped, "massive");
  assert.equal(r.notes.length, 0, "F25 is closed (Decision 219): no stub note");

  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  r = hit({ protRoll: 4 });                             // PROT 4 + RES 2, then skin 3
  assert.deepEqual([r.absorbed, r.natural.absorbed, r.through], [6, 3, 1]);
  assert.equal(r.soaked, false, "skin finishing the job isn't the armor soaking it");
  r = hit({ protRoll: 1, location: "right-leg" });      // the vest doesn't cover a leg
  assert.deepEqual([r.covered, r.through], [false, 7]);
  Engine.applyHit(ch, { damage: 10, damageType: "ballistic", protRoll: 4 });
  assert.equal(ch.trackers.damage, 1, "applyHit didn't write the post-skin damage");
});

// Resilient Spirit was the one `resAgainst` grant the book printed, and 0414
// dropped it (VQ10, Decision 196). The mechanism stays, on a fixture.
test("a conditional Natural Armor grant with resAgainst answers magical damage only while it's on (Decision 104)", () => {
  const ch = subject();
  ch.identity.archetype = "werewolf";
  ch.archetypeChoices.specialization = ["trueborn"];
  ch.progression.milestones.major.push({ id: "shake-it-off" });
  const tb = D.archetypes.find(a => a.id === "werewolf").specialization.options.find(o => o.id === "trueborn");
  assert.equal(tb.grants, undefined, "Resilient Spirit is back in the Trueborn's data");
  const hit = natural => Engine.resolveHit(ch, { damage: 8, damageType: "spirit", natural });
  assert.equal(hit(["fixture-ward"]).through, 8, "Shake it Off answered magical damage on its own");
  withData(tb, "grants", [{ type: "naturalArmor", id: "fixture-ward", name: "Fixture Ward",
                            resAgainst: ["elemental", "spirit", "aether"], while: "while the fixture says so" }], () => {
    assert.equal(hit([]).through, 8);
    assert.equal(hit(["fixture-ward"]).through, 3);
  });
});

// ── Nanomed Kit (Decision 105, CQ12: 0540's list) ──────────────────────

test("a Nanomed Kit clears 0540's four, stabilizes the Dying, and proposes BOD / dose", () => {
  const ch = subject({ bod: 7 });
  ch.trackers.damage = 20;
  ch.trackers.conditions = [{ id: "bleeding" }, { id: "injured", location: "left-arm" },
                            { id: "paralyzed" }, { id: "dying", marks: 2 }, { id: "agonized" }];
  assert.deepEqual([1, 2, 3].map(d => Engine.nanomedKit(ch, d).proposed), [7, 3, 2]);
  const r = Engine.heal(ch, { kind: "nanomed", dose: 1, hp: 7 });
  assert.ok(r.ok);
  same(ch.trackers.conditions.map(e => e.id), ["injured"], "Injured takes Focused Healing");
  assert.equal(ch.trackers.damage, 13);
  assert.ok(Engine.heal(subject(), { kind: "nanomed", hp: 0 }).ok === false, "a kit on nobody hurt did something");
});

// ── Cascade and Aberrations (Decision 106) ────────────────────────────

test("the Cascade and Aberration tables have no gaps or overlaps, and every category has entries", () => {
  // Contiguous from the first row to an open-ended last one, so every total
  // a Cascade can produce lands on exactly one row.
  const rows = D.cascadeTable.rows;
  rows.forEach((r, i) => {
    if (i) assert.equal(r.min, rows[i - 1].max + 1, `cascade row ${r.id} doesn't follow ${rows[i - 1].id}`);
    if (i < rows.length - 1) assert.ok(r.max >= r.min, `cascade row ${r.id} has no range`);
  });
  assert.equal(rows[rows.length - 1].max, null, "the last Cascade row should be open-ended (12+)");
  const ab = D.aberrationTable.rows;
  assert.equal(ab[0].min, 1); assert.equal(ab[ab.length - 1].max, 10);
  ab.forEach((r, i) => { if (i) assert.equal(r.min, ab[i - 1].max + 1, "the Aberration table has a gap"); });
  const cats = new Set(D.aberrationCategories.map(c => c.id));
  for (const r of ab) for (const k of ["temporary", "permanent"]) {
    assert.ok(cats.has(r[k]), `${k} ${r.min}-${r.max} → "${r[k]}" isn't a category`);
    assert.ok(D.aberrations.some(a => a.category === r[k]), `nothing to pick in "${r[k]}"`);
  }
  // "treat a Good result as Neutral" (0480_Magic.md) — the permanent column never says good.
  assert.ok(!ab.some(r => r.permanent === "good"), "a permanent Aberration can come out Good");
  const perm = rows.filter(r => r.aberration).map(r => r.aberration).sort();
  same(perm, ["permanent", "temporary"]);
  const seen = new Set();
  for (const a of D.aberrations) {
    assert.ok(!seen.has(a.id), `duplicate aberration id ${a.id}`); seen.add(a.id);
    assert.ok(cats.has(a.category), `${a.id}: category ${a.category}`);
    assert.ok(a.name && a.description, `${a.id} has no text`);
  }
});

test("cascade is total on every degenerate character and every bad input", () => {
  const failures = [];
  const inputs = [undefined, null, {}, { roll: "x" }, { roll: 0, degree: 3 }, { roll: 11, degree: 3 }, { roll: 5 },
    { roll: 1, degree: 1 }, { roll: 3, degree: -2 }, { roll: 6, degree: 3, aberrationRoll: "x" },
    { roll: 6, degree: 3, aberrationRoll: 99 }, { roll: 6, degree: 3, aberrationRoll: 2, pick: "no-such" },
    { roll: 10, degree: 40 }, { roll: 6, degree: 3, aberrationRoll: 2, pick: "heterochromia" }];
  for (const [label, ch] of Object.entries(degenerates())){
    for (const input of inputs){
      try { Engine.cascade(ch, input); }
      catch (e) { failures.push(`${label} ${JSON.stringify(input)} -> ${e.message}`); }
    }
  }
  assert.deepEqual(failures, []);
});

test("cascade ignores a pick from outside the rolled category rather than trusting it", () => {
  const ch = subject();
  const perm = { roll: 6, degree: 3, aberrationRoll: 2 };                     // 9: Permanent; 2: Neutral
  assert.equal(Engine.cascade(ch, Object.assign({ pick: "dense-frame" }, perm)).aberration.pick.id, "dense-frame");
  assert.equal(Engine.cascade(ch, Object.assign({ pick: "aether-reservoir" }, perm)).aberration.pick, null);
});

test("the Arcanist's TOL Spent tracker declares the Cascade panel and the Exhausted note in data", () => {
  const panel = D.archetypes.find(a => a.id === "arcanist").coreMechanic.panels.find(p => p.id === "tol-spent");
  assert.equal(panel.max, "TOL");
  assert.equal(panel.overMax, "cascade");
  assert.ok(panel.atMax, "no Exhausted note at max");
});

// ── Grimoire from the book (Decision 108) ─────────────────────────────

test("migrate to 0.9 tags typed Grimoire rows as your own, never links them, and seeds acquired Aberrations", () => {
  const old = subject();
  old.meta.schemaVersion = "0.8";
  old.panelData.grimoire = [
    { "Spell Name": "Zap", "TN": "7", "TH": "1", "Notes": "go-to" },      // a book name, typed
    null, "junk",
    { spellId: "kindle" },                                               // a hand-edited book row
    { spellId: "dart", stage: "weird", custom: true },
  ];
  delete old.trackers.aberrations;
  Engine.migrate(old);
  const rows = old.panelData.grimoire;
  assert.equal(rows.length, 3, "junk rows weren't dropped");
  assert.equal(rows[0].custom, true);
  assert.equal(rows[0].spellId, undefined, "migrate linked a typed name to the book on its own");
  assert.equal(rows[0]["Spell Name"], "Zap", "migrate lost what the player typed");
  same([rows[1].spellId, rows[1].stage, rows[1].notes], ["kindle", "known", ""]);
  same([rows[2].stage, rows[2].custom], ["known", undefined]);
  assert.ok(Array.isArray(old.trackers.aberrations));
  const again = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same(again.panelData.grimoire, rows, "a second migrate changed the rows");
});

test("grimoire() reads the book: numbers, a missing spell, and a typed name that could link", () => {
  const ch = subject();
  ch.panelData.grimoire = [
    { spellId: "firebolt", stage: "known", notes: "" },
    { spellId: "no-such-spell", stage: "known", notes: "old" },
    { custom: true, "Spell Name": "  ZAP! ", "Notes": "mine" },
    { custom: true, "Spell Name": "Firebolt" },                          // already held: no link
  ];
  const g = Engine.grimoire(ch), book = D.spells.find(s => s.id === "firebolt");
  same([g.lines[0].tn, g.lines[0].th, g.lines[0].effect], [book.tn, book.th, book.effect]);
  assert.equal(g.lines[1].missing, true);
  same(g.lines[2].match, { id: "zap", name: "Zap" });
  assert.equal(g.lines[3].match, null, "offered to link a spell that's already in the Grimoire");
});

// ── W32: Spell Power in numbers ───────────────────────────────────────
const spell = id => D.spells.find(s => s.id === id);

test("spAmounts works out Spell Power: Dart at Spell Power 13 is 7, halves round up (W32)", () => {
  const ch = subject(), at13 = { value: 13 };
  const dart = Engine.spAmounts(ch, spell("dart"), at13);
  same([dart.effect.value, dart.effect.adds, dart.overflow["1x"].value], [7, false, 13]);
  const bolt = Engine.spAmounts(ch, spell("firebolt"), at13);
  same([bolt.effect.value, bolt.overflow["1x"].value, bolt.overflow["1x"].adds], [13, 7, true], "an increase reads as one");
  assert.equal(Engine.spAmounts(ch, spell("kinetic-ward"), at13).effect.value, 26, "SP × 2");
  assert.equal(Engine.spAmounts(ch, spell("threshold-ward"), at13).defending.value, 7);
  // Without the precomputed power it reads the character's own.
  const own = Engine.spellPower(ch).value;
  assert.equal(Engine.spAmounts(ch, spell("dart")).effect.value, Math.ceil(own / 2));
  // The Grimoire carries it on the line.
  ch.panelData.grimoire = [{ spellId: "dart", stage: "known", notes: "" }];
  assert.equal(Engine.grimoire(ch).lines[0].sp.effect.value, Math.ceil(own / 2));
});

test("spAmounts is null without Spell Power, and ignores an amount that isn't one (W32)", () => {
  const ch = subject();
  ch.identity.archetype = null;
  assert.equal(Engine.spellPower(ch), null);
  assert.equal(Engine.spAmounts(ch, spell("dart")), null, "a number with no Spell Power to read");
  const at = { value: 10 };
  for (const bad of [null, 7, "x", { effect: null }, { effect: { times: -1 } }, { effect: { times: "½" } }, { effect: { adds: Infinity } }, { overflow: 3 }]){
    const r = Engine.spAmounts(subject(), { sp: bad }, at);
    assert.ok(r === null || (!r.effect && !Object.keys(r.overflow).length), `made a number of ${JSON.stringify(bad)}`);
  }
  assert.equal(Engine.spAmounts(ch, null, at), null);
});

test("every text that names Spell Power carries its amount, and every amount names a text (W32)", () => {
  // The engine never reads the prose (the Focused Skills lesson, Decision
  // 134); this is what keeps the structured field and the book's words
  // together. "1d SP" and "SP + net Hits" hang on a roll, so the words stand alone.
  const names = t => typeof t === "string" && /(\bSP\b|Spell Power)/.test(t) && !/1d SP|SP \+ net Hits/.test(t);
  const gaps = [];
  const check = (where, entry, fields) => {
    const sp = entry.sp || {};
    for (const k of fields) if (names(entry[k]) !== !!sp[k]) gaps.push(`${where}.${k}`);
    for (const k of Object.keys(entry.overflow || {})) if (names(entry.overflow[k]) !== !!(sp.overflow || {})[k]) gaps.push(`${where}.overflow.${k}`);
    for (const k of Object.keys(sp)) if (k !== "overflow" && !fields.includes(k)) gaps.push(`${where}.sp.${k} names no text`);
  };
  D.spells.forEach(s => check(s.id, s, ["effect", "defending"]));
  D.cascadeTable.rows.forEach(r => check(r.id, r, ["effect"]));
  D.aberrations.forEach(a => check(a.id, a, ["description"]));
  same(gaps, []);
});

test("versionCheck matches a Mastery spend to its Grimoire row, not to skill IPE (B11)", () => {
  // Mastering a spell is an IP spend with targetType "spell" (Decision 108).
  // versionCheck read every non-stat spend as a skill, found IPE 0, and told
  // every Arcanist who had mastered anything that their file was hand-edited.
  const ch = subject();
  Engine.grantIP(ch, 200, "test");
  assert.ok(Engine.addSpell(ch, "firebolt").ok);
  assert.ok(Engine.spendIP(ch, "spell", "firebolt").ok);
  same(Engine.versionCheck(ch), [], "mastering a spell reads as a hand edit");
  ch.panelData.grimoire[0].stage = "known";
  assert.ok(Engine.versionCheck(ch).some(m => /Firebolt Mastered/.test(m)),
    "a Mastery spend the Grimoire doesn't show went unreported");
});

test("grimoire() is a reader: it doesn't create the row list", () => {
  const ch = subject();
  delete ch.panelData.grimoire;
  Engine.grimoire(ch);
  assert.equal(ch.panelData.grimoire, undefined);
});

test("addSpell refuses a duplicate, an unknown id, and an archetype with no Grimoire; linkSpell keeps the notes", () => {
  const ch = subject();
  assert.ok(Engine.addSpell(ch, "zap").ok);
  assert.equal(Engine.addSpell(ch, "zap").ok, false);
  assert.equal(Engine.addSpell(ch, "no-such-spell").ok, false);
  const pro = subject(); pro.identity.archetype = "professional";
  assert.equal(Engine.addSpell(pro, "zap").ok, false);
  ch.panelData.grimoire.push({ custom: true, "Spell Name": "kindle", "Notes": "lights the stove" });
  assert.ok(Engine.linkSpell(ch, 1).ok);
  same(ch.panelData.grimoire[1], { spellId: "kindle", stage: "known", notes: "lights the stove" });
  assert.equal(Engine.linkSpell(ch, 0).ok, false, "linked a row that's already a book spell");
});

test("Mastering a book spell spends 30 IP × its TH through the IP journal, and only once", () => {
  const ch = subject();
  Engine.addSpell(ch, "firebolt");                                     // Standard, TH 2
  const th = D.spells.find(s => s.id === "firebolt").th;
  const c = Engine.ipCost(ch, "spell", "firebolt");
  same([c.ok, c.cost], [true, 30 * th]);
  assert.equal(Engine.spendIP(ch, "spell", "firebolt").ok, false, "Mastered with no IP");
  Engine.grantIP(ch, 100, "test");
  assert.ok(Engine.spendIP(ch, "spell", "firebolt").ok);
  assert.equal(ch.panelData.grimoire[0].stage, "mastered");
  const e = ch.progression.ip.log[ch.progression.ip.log.length - 1];
  same([e.targetType, e.targetId, e.amount], ["spell", "firebolt", 30 * th]);
  assert.equal(Engine.ipCost(ch, "spell", "firebolt").ok, false, "a Mastered spell offered Mastery again");
  assert.equal(Engine.ipCost(ch, "spell", "zap").ok, false, "a spell not in the Grimoire had a price");
});

test("the Grimoire functions are total on every degenerate character", () => {
  const failures = [];
  for (const [label, ch] of Object.entries(degenerates())){
    const calls = {
      grimoire: () => Engine.grimoire(ch),
      spellPower: () => Engine.spellPower(ch),
      addSpell: () => { Engine.addSpell(ch, "zap"); Engine.addSpell(ch, null); },
      linkSpell: () => [-1, 0, 1, 99, "x"].forEach(i => Engine.linkSpell(ch, i)),
      removeGrimoireRow: () => [-1, 99, "x"].forEach(i => Engine.removeGrimoireRow(ch, i)),
      ipCost: () => { Engine.ipCost(ch, "spell", "zap"); Engine.ipCost(ch, "spell", undefined); },
    };
    if (ch.panelData && typeof ch.panelData === "object") ch.panelData.grimoire = [null, 4, { spellId: 7 }, { custom: true }];
    for (const [fn, call] of Object.entries(calls)){
      try { call(); } catch (e) { failures.push(`${fn}(${label}) -> ${e.message}`); }
    }
  }
  assert.deepEqual(failures, []);
});

// ── Starting spells (Decision 111) ────────────────────────────────────

/** An Arcanist in the wizard at Street, where Evocation starts at 1. */
function creating(setup) {
  const ch = subject();
  ch.creation.locked = false;
  ch.creation.powerLevel = "street";
  if (setup) setup(ch);
  return ch;
}
// A starting spell is one Evocation casts (Decision 136), so these pick from those.
const castable = s => Engine.spellForms(s).includes(D.spellcraftRules.startingSpells.discipline);
const byTH = th => D.spells.find(s => s.th === th && castable(s)).id;
const spellIssues = ch => Engine.validate("character-points", ch).filter(i => /starting spell|needs Evocation/.test(i.msg))
  .map(i => [i.level, i.msg]);

test("the starting count is TOL + the entered roll, and unknown until it's entered", () => {
  const ch = creating();
  assert.equal(Engine.startingSpells(ch).count, null);
  ch.archetypeChoices.rolls.startingSpells = 3;
  const st = Engine.startingSpells(ch);
  same([st.rollDie, st.base, st.count], ["1d4", Engine.derived(ch).TOL, Engine.derived(ch).TOL + 3]);
  ch.stats.BOD.base = 10;                                             // a boost on this step moves TOL, so the count
  assert.equal(Engine.startingSpells(ch).count, Engine.derived(ch).TOL + 3);
  const pro = creating(c => { c.identity.archetype = "professional"; });
  assert.equal(Engine.startingSpells(pro), null, "an archetype with no Grimoire was asked for spells");
});

test("at creation a spell's TH can't pass Evocation rank, and a rank bought at creation opens the next tier", () => {
  const ch = creating(c => { c.archetypeChoices.rolls.startingSpells = 4; });
  const refused = Engine.addStartingSpell(ch, byTH(2));
  same([refused.ok, refused.needs], [false, 2]);
  assert.match(refused.why, /needs Evocation 2/);
  assert.equal((ch.panelData.grimoire || []).length, 0, "a refused pick was written");
  assert.ok(Engine.addStartingSpell(ch, byTH(1)).ok);
  assert.equal(Engine.addStartingSpell(ch, byTH(1)).ok, false, "the same spell was chosen twice");
  ch.archetypeChoices.disciplines.evocation = 1;                      // Evocation 2
  assert.ok(Engine.addStartingSpell(ch, byTH(2)).ok, "buying Evocation didn't open TH 2");
  assert.equal(Engine.canAddStartingSpell(ch, byTH(3)).ok, false);
  same(ch.panelData.grimoire.map(r => r.stage), ["known", "known"]);
});

test("the picks stop at the count", () => {
  const ch = creating(c => { c.archetypeChoices.rolls.startingSpells = 0; c.stats.BOD.base = 1; c.stats.INT.base = 1; c.stats.COOL.base = 1; });
  const count = Engine.startingSpells(ch).count;
  const cantrips = D.spells.filter(s => s.th === 1 && castable(s)).map(s => s.id);
  for (let i = 0; i < count; i++) assert.ok(Engine.addStartingSpell(ch, cantrips[i]).ok);
  const full = Engine.canAddStartingSpell(ch, cantrips[count]);
  same([full.ok, full.full], [false, true]);
});

test("validate: short of the count and no roll warn; a spell over the rank and too many picks block", () => {
  const ch = creating();
  same(spellIssues(ch), [["warn", "Enter your 1d4 starting spells roll."]]);
  ch.archetypeChoices.rolls.startingSpells = 2;
  const count = Engine.startingSpells(ch).count;
  Engine.addStartingSpell(ch, "zap");
  same(spellIssues(ch), [["warn", `${count - 1} starting spell${count - 1 > 1 ? "s" : ""} left to choose (1/${count}).`]]);

  ch.archetypeChoices.disciplines.evocation = 1;
  Engine.addStartingSpell(ch, byTH(2));
  delete ch.archetypeChoices.disciplines.evocation;                   // un-bought: the pick stays, and says so
  const name = D.spells.find(s => s.id === byTH(2)).name;
  assert.ok(spellIssues(ch).some(([l, m]) => l === "error" && m === `${name} needs Evocation 2. Buy the rank or choose another spell.`));
  assert.equal(ch.panelData.grimoire.length, 2, "validate dropped a pick");

  ch.archetypeChoices.rolls.startingSpells = 0;
  ch.panelData.grimoire = D.spells.filter(s => s.th === 1 && castable(s)).slice(0, Engine.startingSpells(ch).count + 1)
    .map(s => ({ spellId: s.id, stage: "known", notes: "" }));
  assert.ok(spellIssues(ch).some(([l, m]) => l === "error" && /^Too many starting spells/.test(m)));
});

test("after lock nothing gates a spell's TH, and one beyond the Evocation pool is marked, Mastery included", () => {
  const ch = subject();                                               // locked, Evocation 1
  assert.ok(Engine.addSpell(ch, byTH(3)).ok, "the creation gate reached the sheet");
  Engine.addSpell(ch, byTH(1));
  const g = Engine.grimoire(ch);
  same([g.pool.rank, g.lines[0].beyondPool, g.lines[1].beyondPool], [1, true, false]);
  ch.panelData.grimoire[0] = { spellId: byTH(2), stage: "mastered", notes: "" };   // TH 2 - 1 = 1, inside Evocation 1
  assert.equal(Engine.grimoire(ch).lines[0].beyondPool, false, "Mastery's TH - 1 wasn't counted");
});

// ── A spell's forms (Decision 136) ────────────────────────────────────

const onlyIn = d => D.spells.find(s => Engine.spellForms(s).length === 1 && Engine.spellForms(s)[0] === d);

test("a spell takes every form unless it names its own, and a bad list falls back to the default", () => {
  const all = D.spellcraftRules.forms.disciplines;
  same(Engine.spellForms(D.spells.find(s => s.id === "firebolt")), all);
  same(Engine.spellForms({ disciplines: ["enchantment"] }), ["enchantment"]);
  same(Engine.spellForms({ disciplines: ["nonsense"] }), all, "an unknown discipline narrowed the spell to nothing");
  same(Engine.spellForms({ disciplines: "enchantment" }), all);
  same(Engine.spellForms(null), all);
});

test("a spell's TH in another form is the Enchantment table's row for its tier", () => {
  const ch = subject();
  for (const s of D.spells.filter(x => typeof x.th === "number")) {
    const row = D.enchantmentTimeTable.find(r => r.tier === s.tier);
    for (const d of Engine.spellForms(s)) {
      const f = Engine.spellForm(ch, s, d);
      if (f.live) same([f.th, f.time], [s.th, null], `${s.id} cast live`);
      else same([f.th, f.time], [row.th[d], row.minTime[d]], `${s.id} as ${d}`);
    }
  }
  const ward = onlyIn("alchemy"), f = Engine.spellForm(ch, ward);
  same([f.discipline, f.only, f.live], ["alchemy", true, false]);
  assert.equal(f.name, "Alchemy", "the form's name isn't the Discipline's");
});

test("an inscribed-only spell isn't a starting spell, and says why", () => {
  const ch = creating(c => { c.archetypeChoices.rolls.startingSpells = 4; });
  const trap = onlyIn("enchantment");
  const c = Engine.canAddStartingSpell(ch, trap.id);
  assert.equal(c.ok, false);
  assert.match(c.why, new RegExp(`^${trap.name} is made with Enchantment, never cast`));
  ch.panelData.grimoire = [{ spellId: trap.id, stage: "known", notes: "" }];   // a file that has one anyway
  assert.ok(spellIssues(ch).some(([l, m]) => l === "error" && m.startsWith(`${trap.name} is made with Enchantment`)),
    "validate let an inscribed-only spell through as a starting spell");
  same(Engine.startingSpells(ch).over, [], "an uncastable spell was also reported as over the Evocation rank");
});

test("in the Grimoire an inscribed-only spell reads its own TH, prices Mastery from it, and is never beyond the pool", () => {
  const ch = subject();                                               // locked, Evocation 1
  const trap = D.spells.find(s => Engine.spellForms(s).length === 1 && s.th >= 2);
  assert.ok(Engine.addSpell(ch, trap.id).ok);
  const l = Engine.grimoire(ch).lines[0], th = Engine.spellForm(ch, trap).th;
  same([l.th, l.printedTH, l.beyondPool, l.masteryCost], [th, th, false, D.spellcraftRules.mastery.ipPerTH * th]);
  assert.ok(th > trap.th, "the test spell's form TH should differ from its tier TH");
  ch.panelData.grimoire[0].stage = "mastered";
  assert.equal(Engine.grimoire(ch).lines[0].th, th - D.spellcraftRules.mastery.thReduction);
});

test("the starting-spell functions are total on every degenerate character", () => {
  const failures = [];
  // The shared set has no Arcanist with a power level, which is the only one
  // that gets past startingSpells' first line, so two are added here.
  const cases = Object.assign(degenerates(), {
    "arcanist, junk choices": Engine.migrate({ identity:{archetype:"arcanist"}, creation:{powerLevel:"street"},
                                 archetypeChoices:{ rolls:null, disciplines:"x" }, panelData:{ grimoire:"x" } }),
    "arcanist, junk stats":   Engine.migrate({ identity:{archetype:"arcanist"}, creation:{powerLevel:"wcd"},
                                 stats:{ INT:"x", BOD:null }, archetypeChoices:{ rolls:{ startingSpells:-3 } } }),
  });
  for (const [label, ch] of Object.entries(cases)){
    if (ch.panelData && typeof ch.panelData === "object") ch.panelData.grimoire = [null, 4, { spellId: 7 }, { spellId: "no-such-spell" }];
    if (ch.archetypeChoices && ch.archetypeChoices.rolls) ch.archetypeChoices.rolls.startingSpells = "lots";
    const calls = {
      startingSpells: () => Engine.startingSpells(ch),
      castingPool: () => Engine.castingPool(ch),
      canAddStartingSpell: () => [null, "zap", "no-such-spell", 7].forEach(id => Engine.canAddStartingSpell(ch, id)),
      addStartingSpell: () => Engine.addStartingSpell(ch, "zap"),
      validate: () => Engine.validate("character-points", ch),
    };
    for (const [fn, call] of Object.entries(calls)){
      try { call(); } catch (e) { failures.push(`${fn}(${label}) -> ${e.message}`); }
    }
  }
  assert.deepEqual(failures, []);
});

// ── Aberrations on the character (Decision 110) ──────────────────────

test("an Aberration is held once, recorded and cleared by index, and an unknown id is refused", () => {
  const ch = subject();
  assert.equal(Engine.recordAberration(ch, { id: "no-such" }).ok, false);
  assert.equal(Engine.recordAberration(ch, { id: "night-eyes", permanence: "temporary" }).ok, true);
  const again = Engine.recordAberration(ch, { id: "night-eyes", permanence: "permanent" });
  assert.equal(again.ok, false, "the same Aberration was held twice");
  assert.match(again.why, /doesn't stack/);
  assert.equal(ch.trackers.aberrations.length, 1);
  assert.equal(ch.trackers.aberrations[0].permanence, "temporary", "a refused duplicate changed the one held");
  Engine.recordAberration(ch, { id: "heterochromia", permanence: "permanent", note: "left eye" });
  const st = Engine.aberrationState(ch);
  assert.deepEqual([...st.permanent.map(a => a.name)], ["Heterochromia"]);
  assert.deepEqual([...st.temporary.map(a => a.name)], ["Night Eyes"]);
  assert.equal(st.permanent[0].note, "left eye");
  assert.equal(st.permanent[0].category, "Neutral");
  assert.equal(Engine.removeAberration(ch, 5).ok, false);
  assert.equal(Engine.removeAberration(ch, 0).ok, true);
  assert.deepEqual([...ch.trackers.aberrations.map(e => e.id)], ["heterochromia"]);
});

test("the character stores only { id, permanence, note } — what an Aberration does is read from the catalog", () => {
  const ch = subject();
  Engine.recordAberration(ch, { id: "drained", permanence: "permanent" });
  assert.deepEqual(Object.keys(ch.trackers.aberrations[0]).sort(), ["id", "permanence"]);
  assert.equal(ch.trackers.adjustments.length, 0, "Drained was written as an adjustment instead of read from the catalog");
});

test("a missing Aberration id renders and is reported, and adds nothing", () => {
  const ch = subject();
  ch.trackers.aberrations = [{ id: "retired-aberration", permanence: "permanent" }];
  const st = Engine.aberrationState(ch);
  assert.equal(st.active[0].missing, true);
  assert.equal(st.active[0].name, "retired-aberration");
  assert.equal(st.painLevels, 0);
  assert.ok(Engine.versionCheck(ch).some(i => /Aberration "retired-aberration"/.test(i)));
});

test("Drained never lifts a TOL something else already took below 0", () => {
  const ch = subject();
  ch.trackers.adjustments = [{ target: "TOL", amount: -50, note: "fixture" }];
  const low = Engine.derived(ch).TOL;
  assert.ok(low < 0);
  Engine.recordAberration(ch, { id: "drained", permanence: "temporary" });
  assert.equal(Engine.derived(ch).TOL, low);
});

test("an Aberration from a Cascade keeps its note, and one undo takes it back with its TOL change", () => {
  const ch = subject();
  const tolBefore = Engine.derived(ch).TOL;
  const before = JSON.parse(JSON.stringify(ch));
  const r = Engine.recordAberration(ch, { id: "drained", permanence: "permanent", note: "Cascade, 2026-09-24" });
  assert.equal(r.ok, true, r.why);
  assert.equal(JSON.stringify(ch.trackers.aberrations), JSON.stringify([{ id: "drained", permanence: "permanent", note: "Cascade, 2026-09-24" }]));
  assert.equal(Engine.derived(ch).TOL, Math.max(0, tolBefore - 2));
  assert.equal(Engine.recordAberration(ch, { id: "drained", permanence: "temporary" }).ok, false, "an Aberration stacked with itself");
  Engine.recordAction(ch, "aberration", "Cascade: Drained (permanent)", before);
  assert.ok(Engine.undoLastAction(ch).ok);
  assert.equal(ch.trackers.aberrations.length, 0, "undo left the Aberration behind");
  assert.equal(Engine.derived(ch).TOL, tolBefore);
});

test("the Arcanist declares a reference panel naming data sections that exist", () => {
  const panel = D.archetypes.find(a => a.id === "arcanist").coreMechanic.panels.find(p => p.type === "reference");
  assert.ok(panel, "no reference panel");
  assert.ok(panel.shows.length > 0);
  for (const k of panel.shows) assert.ok(D[k], `${k} isn't in the game data`);
});


// ── Weapon mods and rounds (W16, Decision 120) ────────────────────────

function armed(id, extra = {}) {
  const ch = subject();
  Engine.addLoadout(ch, "weapons", id);
  Object.assign(ch.weapons[0], extra);
  return ch;
}

test("W16: a capacity reads as its rounds, chambered one included; one that doesn't read isn't tracked", () => {
  const rounds = id => { const l = Engine.weaponLine(armed(id), 0); return l.rounds && l.rounds.max; };
  assert.equal(rounds("ads-lp9-viper"), 16);          // "15+1"
  assert.equal(rounds("vlw6-titan"), 100);            // "100 (belt)"
  assert.equal(rounds("hft3-hellmouth"), 10);         // "10 bursts"
  assert.equal(rounds("the-preacher"), 2);            // "2"
  assert.equal(rounds("combat-knife"), null);         // no capacity
  const modes = Engine.weaponLine(armed("ts7-bulldog"), 0).fireModes.map(f => `${f.id}${f.rounds}`);
  assert.deepEqual([...modes], ["S1", "B3", "F10"], "0530: Single 1, Burst 3, Full Auto 10");
});

test("W16: firing spends the mode's rounds, refuses what the magazine can't pay or the weapon can't do, and Reload fills it", () => {
  const ch = armed("ads-lp9-viper");                   // 15+1, S/B
  assert.equal(Engine.fireWeapon(ch, 0, "B").left, 13);
  assert.equal(Engine.fireWeapon(ch, 0, "S").left, 12);
  assert.equal(ch.weapons[0].roundsSpent, 4, "the stored input is rounds spent");
  assert.equal(Engine.fireWeapon(ch, 0, "F").ok, false, "fired Full Auto from a weapon without it");
  ch.weapons[0].roundsSpent = 14;
  const r = Engine.fireWeapon(ch, 0, "B");
  assert.equal(r.ok, false);
  assert.match(r.why, /Burst spends 3 rounds, and 2 are left\. Reload\./);
  Engine.addLoadout(ch, "gear", "handgun-rounds");
  assert.equal(Engine.reloadWeapon(ch, 0).ok, true);
  assert.equal(ch.weapons[0].roundsSpent, 0);
  assert.equal(Engine.reloadWeapon(ch, 0).ok, false, "reloaded a full magazine");
  assert.equal(Engine.fireWeapon(armed("combat-knife"), 0, "S").ok, false, "a knife fired a round");
  // A custom weapon's typed capacity is tracked the same way.
  const c = subject(); Engine.addCustomLoadout(c, "weapons"); Object.assign(c.weapons[0], { name: "Zip gun", capacity: "4", rof: "S" });
  assert.equal(Engine.fireWeapon(c, 0, "S").left, 3);
});

test("W30: Reload takes a mag (or a shell a round) of what fits from what you carry, and asks before reloading from nothing", () => {
  const ch = armed("ads-lp9-viper");                   // handgun, 15+1
  ch.weapons[0].roundsSpent = 10;
  assert.equal(Engine.weaponLine(ch, 0).reloadFrom.carried, 0);
  const dry = Engine.reloadWeapon(ch, 0);
  assert.equal(dry.ok, false, "reloaded from rounds nobody carries");
  assert.equal(dry.noAmmo, true);
  assert.match(dry.why, /You carry no Handgun Rounds\./);
  assert.equal(ch.weapons[0].roundsSpent, 10, "a refused reload changed the magazine");
  const anyway = Engine.reloadWeapon(ch, 0, { anyway: true });
  assert.equal(anyway.ok, true); assert.equal(anyway.anyway, true, "the result doesn't say it came from nowhere");
  assert.equal(ch.weapons[0].roundsSpent, 0);
  // Gear sells rounds by the mag, and Capacity is the magazine: one mag fills it.
  Engine.addLoadout(ch, "gear", "handgun-rounds"); Engine.addLoadout(ch, "gear", "handgun-rounds");
  Engine.addLoadout(ch, "gear", "smg-rounds");         // doesn't fit a handgun
  const mags = () => Engine.carriedGear(ch, "handgun-rounds");
  assert.equal(mags().qty, 2);
  assert.equal(Engine.weaponLine(ch, 0).reloadFrom.carried, 2);
  ch.weapons[0].roundsSpent = 3;
  const r = Engine.reloadWeapon(ch, 0);
  assert.equal(r.ok, true); assert.equal(r.used, 1); assert.equal(r.left, 16); assert.equal(r.ammoLeft, 1);
  assert.equal(mags().qty, 1, "the mag didn't come off what's carried");
  assert.equal(Engine.carriedGear(ch, "smg-rounds").qty, 1, "an SMG mag went into a handgun");
  ch.weapons[0].roundsSpent = 1; Engine.reloadWeapon(ch, 0);
  assert.equal(mags(), null, "the last mag used stays on the sheet");
  // Shells load one at a time, as many as you have.
  const sg = armed("sg88-siege-breaker");              // shotgun, 8+1
  sg.weapons[0].roundsSpent = 5;
  sg.gear.push({ id: "shotgun-shells", qty: 3, notes: "" });
  const s = Engine.reloadWeapon(sg, 0);
  assert.equal(s.used, 3); assert.equal(s.left, 7); assert.equal(sg.weapons[0].roundsSpent, 2);
  assert.equal(Engine.carriedGear(sg, "shotgun-shells"), null);
  // Rifle Rounds don't load a shotgun (Deighton, 2026-10-10 Q8), and a beam weapon takes a cell.
  sg.gear.push({ id: "rifle-rounds", qty: 1, notes: "" });
  assert.equal(Engine.reloadWeapon(sg, 0).noAmmo, true);
  const beam = armed("ads-le4-falcon"); beam.weapons[0].roundsSpent = 20;
  assert.match(Engine.reloadWeapon(beam, 0).why, /Power Cell/);
  // Nothing in the ammo table fits a launcher, or a written-in weapon with no type: those reload as before.
  const gl = armed("hgl4-anvil"); gl.weapons[0].roundsSpent = 2;
  assert.equal(Engine.reloadWeapon(gl, 0).ok, true);
  assert.equal(Engine.weaponLine(gl, 0).reloadFrom, undefined);
});

test("W40: with two kinds carried Reload asks which, and specialty rounds stay loaded, their tags on the line", () => {
  const ch = armed("ads-lp9-viper", { roundsSpent: 5 });
  ch.gear.push({ id: "handgun-rounds", qty: 2, notes: "" }, { id: "silver-rounds", qty: 1, notes: "" });
  const ask = Engine.reloadWeapon(ch, 0);
  same([ask.ok, ask.choose, ask.options.map(o => o.id)], [false, true, ["handgun-rounds", "silver-rounds"]]);
  assert.equal(ask.options[0].loaded, true, "standard rounds aren't what a weapon with nothing named holds");
  assert.equal(ch.weapons[0].roundsSpent, 5, "asking changed the magazine");
  const r = Engine.reloadWeapon(ch, 0, { ammo: "silver-rounds" });
  same([r.ok, r.loaded, r.swapped, r.left], [true, "silver-rounds", true, 16]);
  assert.equal(Engine.carriedGear(ch, "silver-rounds"), null, "the silver mag didn't come off what's carried");
  const l = Engine.weaponLine(ch, 0);
  assert.equal(l.loaded.name, "Silver Rounds");
  assert.ok(l.tags.includes("Withering (Lycanthropes)"), "the loaded rounds' tag isn't on the line");
  // Full, it reloads only to swap, and always asks.
  const full = Engine.reloadWeapon(ch, 0);
  same([full.choose, full.options.map(o => [o.id, o.part == null ? "whole" : "part"])], [true, [["handgun-rounds", "whole"], ["handgun-rounds", "part"]]],
    "a full weapon offered what's already in it, or lost the standard magazine it kept (P9b)");
  assert.equal(Engine.reloadWeapon(ch, 0, { ammo: "handgun-rounds" }).loaded, null);
  assert.equal(ch.weapons[0].loaded, undefined, "standard rounds are remembered as something");
  assert.ok(!Engine.weaponLine(ch, 0).tags.includes("Withering (Lycanthropes)"), "the tag outlived its rounds");
  assert.equal(Engine.carriedGear(ch, "silver-rounds").qty, 1, "the full Silver magazine swapped out didn't come back (PQ4)");
  ch.gear = [];                                        // nothing carried to swap to
  assert.match(Engine.reloadWeapon(ch, 0).why, /already full/, "full of standard rounds with no specialty carried, and it reloaded");
  // Reloading from nothing forgets what was loaded.
  ch.weapons[0].loaded = "silver-rounds"; ch.weapons[0].roundsSpent = 3; ch.gear = [];
  Engine.reloadWeapon(ch, 0, { anyway: true });
  assert.equal(ch.weapons[0].loaded, undefined);
});

test("W40: specialty rounds fit what Gear says, and the Angel Mod fires Angel Rounds only (Deighton, 2026-10-10 Q8)", () => {
  const fits = (id, mods = []) => { const ch = armed(id, { mods, roundsSpent: 1 });
    for (const a of ["silver-rounds", "holy-points", "angel-rounds", "handgun-rounds", "rifle-rounds"]) ch.gear.push({ id: a, qty: 1, notes: "" });
    const r = Engine.reloadWeapon(ch, 0);
    return r.choose ? r.options.map(o => o.id) : r.ammo; };
  same(fits("ads-lp9-viper"), ["handgun-rounds", "silver-rounds", "holy-points"]);
  same(fits("vr8-sentinel"), ["rifle-rounds", "silver-rounds"], "Holy Points are handgun only");
  same(fits("sg88-siege-breaker"), ["Shotgun Shells"], "a shotgun takes no specialty round (Deighton, 2026-10-10 Q8)");
  same(fits("ads-lp9-viper", ["Angel Mod"]), ["Angel Rounds"], "an Angel Mod loaded something besides Angel Rounds");
  const ch = armed("ads-lp9-viper", { mods: ["Angel Mod"], roundsSpent: 1 });
  ch.gear.push({ id: "handgun-rounds", qty: 1, notes: "" });
  assert.match(Engine.reloadWeapon(ch, 0).why, /You carry no Angel Rounds\./);
  ch.gear.push({ id: "angel-rounds", qty: 1, notes: "" });
  assert.equal(Engine.reloadWeapon(ch, 0).loaded, "angel-rounds");
  const l = Engine.weaponLine(ch, 0);
  assert.equal(l.loaded.name, "Angel Rounds");
  assert.ok(!l.tags.includes("+4 DMG"), "the mod's own damage came back as a tag");
});

test("W40: migrate() keeps a loaded round's id, on a written-in weapon too (Decision 249), and drops anything else (schema 0.14)", () => {
  const ch = armed("ads-lp9-viper", { loaded: "silver-rounds" });
  Engine.addLoadout(ch, "weapons", "ads-lp9-viper"); ch.weapons[1].loaded = 7;
  ch.weapons.push({ custom: true, name: "Zip gun", loaded: "silver-rounds" });
  const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  same(m.weapons.map(w => w.loaded), ["silver-rounds", undefined, "silver-rounds"]);
  same(Engine.migrate(JSON.parse(JSON.stringify(m))).weapons[0].loaded, "silver-rounds", "a round trip lost it");
});

// ── Partly spent magazines (P9b, F34, Decision 222) ───────────────────

const mags = ch => ch.gear.filter(g => g && g.roundsLeft != null).map(g => [g.id, g.roundsLeft]);
const stack = (ch, id) => (Engine.carriedGear(ch, id) || { qty: 0 }).qty;

test("P9b 2: an empty magazine isn't kept, and a full one swapped out goes back on its stack", () => {
  const ch = armed("ar9x-guardian", { roundsSpent: 31 });             // 0 left of 30+1
  ch.gear.push({ id: "rifle-rounds", qty: 2, notes: "" });
  const r = Engine.reloadWeapon(ch, 0);
  assert.equal(r.ok, true);
  assert.equal(r.kept, null, "an empty magazine was kept");
  same(ch.gear.map(g => [g.id, g.qty]), [["rifle-rounds", 1]], "an empty magazine became a row");
  // A full weapon of Silver, swapped for Rifle Rounds: the Silver magazine comes back whole.
  const f = armed("ar9x-guardian", { loaded: "silver-rounds" });
  f.gear.push({ id: "rifle-rounds", qty: 1, notes: "" });
  const s = Engine.reloadWeapon(f, 0, { ammo: "rifle-rounds" });
  assert.equal(s.ok, true);
  assert.equal(stack(f, "silver-rounds"), 1, "a full Silver magazine was lost");
  assert.equal(s.kept.whole, true);
  same(mags(f), [], "a full magazine was kept as a part-used row");
});

test("P9b 3: one tap takes a whole magazine first, then the fullest part-used one", () => {
  const ch = armed("ar9x-guardian", { roundsSpent: 31 });
  ch.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: 6, notes: "" }, { id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" },
    { id: "rifle-rounds", qty: 1, notes: "" });
  const tap = () => { ch.weapons[0].roundsSpent = 31; return Engine.reloadWeapon(ch, 0); };
  let r = tap();
  same([r.ok, ch.weapons[0].roundsSpent], [true, 0], "the whole magazine wasn't taken first");
  same(mags(ch), [["rifle-rounds", 6], ["rifle-rounds", 18]]);
  assert.equal(stack(ch, "rifle-rounds"), 0);
  r = tap();
  same([r.ok, ch.weapons[0].roundsSpent], [true, 13], "the fullest part-used magazine wasn't taken second");
  same(mags(ch), [["rifle-rounds", 6]]);
  r = tap();
  same([r.ok, ch.weapons[0].roundsSpent, mags(ch)], [true, 25, []], "the last part-used magazine wasn't taken third");
});

test("P9b 3b: one tap never lowers the weapon's rounds, and holding a second kind asks", () => {
  // A part of the kind already loaded must hold more than the weapon has; otherwise the tap refuses and changes nothing.
  const ch = armed("ar9x-guardian", { roundsSpent: 1 });                // 30 of 31
  ch.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: 6, notes: "" });
  const before = JSON.stringify(ch), r = Engine.reloadWeapon(ch, 0);
  assert.equal(r.ok, false, "a tap lowered the weapon's rounds");
  assert.match(r.why, /No magazine you carry holds more than it has./);
  assert.equal(JSON.stringify(ch), before, "a refused tap changed the sheet");
  ch.weapons[0].roundsSpent = 13;                                      // 18 of 31, a part of 18 is no gain either
  ch.gear[0].roundsLeft = 18;
  assert.equal(Engine.reloadWeapon(ch, 0).ok, false, "a same-size swap went through");
  ch.gear[0].roundsLeft = 19;
  assert.equal(Engine.reloadWeapon(ch, 0).ok, true, "a fuller part-used magazine was refused");
  // A part of another kind is a swap, so it still loads.
  const sw = armed("ar9x-guardian", { roundsSpent: 1 });
  sw.gear.push({ id: "silver-rounds", qty: 1, roundsLeft: 6, notes: "" });
  assert.equal(Engine.reloadWeapon(sw, 0).loaded, "silver-rounds");
  // Two kinds held, a whole Rifle mag and a Silver part: it asks, rather than loading the Rifle.
  const two = armed("ar9x-guardian", { roundsSpent: 5 });
  two.gear.push({ id: "rifle-rounds", qty: 1, notes: "" }, { id: "silver-rounds", qty: 1, roundsLeft: 20, notes: "" });
  const ask = Engine.reloadWeapon(two, 0);
  same([ask.ok, ask.choose, ask.options.map(o => o.id)], [false, true, ["rifle-rounds", "silver-rounds"]], "a second kind held didn't ask");
  assert.equal(two.weapons[0].roundsSpent, 5, "asking changed the weapon");
});

test("P9b 4: a part-used magazine loads up to the weapon's capacity, and the rest stays", () => {
  const sn = armed("vr50-verdict", { roundsSpent: 4 });                // 3+1
  sn.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" });
  assert.equal(Engine.reloadWeapon(sn, 0).ok, true);
  const l = Engine.weaponLine(sn, 0);
  same([l.rounds.left, l.rounds.max], [4, 4], "the Verdict took more than it holds");
  same(mags(sn), [["rifle-rounds", 14]], "the rest of the magazine wasn't kept");
  const ar = armed("ar9x-guardian", { roundsSpent: 31 });
  ar.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" });
  Engine.reloadWeapon(ar, 0);
  same([ar.weapons[0].roundsSpent, ar.gear.length], [13, 0], "a magazine the weapon took whole stayed on the sheet");
});

test("P9b 5: a part-used magazine keeps its kind, and Reload anyway keeps one too", () => {
  const ch = armed("ar9x-guardian", { roundsSpent: 31 });
  ch.gear.push({ id: "silver-rounds", qty: 1, roundsLeft: 12, notes: "" });
  const r = Engine.reloadWeapon(ch, 0);
  same([r.ok, r.loaded], [true, "silver-rounds"], "a part-used Silver magazine loaded as standard rounds");
  assert.equal(Engine.weaponLine(ch, 0).loaded.id, "silver-rounds");
  assert.ok(Engine.weaponLine(ch, 0).tags.includes("Withering (Lycanthropes)"));
  // Taken out with rounds left, it comes back as Silver, not "whatever fits first".
  ch.gear.push({ id: "rifle-rounds", qty: 1, notes: "" });
  Engine.reloadWeapon(ch, 0, { ammo: "rifle-rounds" });
  same(mags(ch), [["silver-rounds", 12]], "the Silver magazine lost its kind");
  const lp = armed("ads-lp9-viper", { roundsSpent: 10 });              // 6 of 16 left
  const a = Engine.reloadWeapon(lp, 0, { anyway: true });
  assert.equal(a.ok, true);
  same(mags(lp), [["handgun-rounds", 6]], "Reload anyway threw the old magazine away");
});

test("P9b 6: a part-used magazine is one magazine: it doesn't stack, count or take +1", () => {
  const ch = armed("ar9x-guardian", { roundsSpent: 5 });
  ch.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" }, { id: "rifle-rounds", qty: 2, notes: "" });
  Engine.addLoadout(ch, "gear", "rifle-rounds");
  same(ch.gear.map(g => [g.qty, g.roundsLeft]), [[1, 18], [3, undefined]], "a bought magazine stacked on the part-used row");
  same(Engine.carriedGear(ch, "rifle-rounds"), { index: 1, qty: 3 }, "carriedGear counted the part-used row");
  const from = Engine.weaponLine(ch, 0).reloadFrom;
  same([from.carried, from.parts], [3, 1]);
  const plus = Engine.useGear(ch, 0, -1);
  assert.equal(plus.ok, false, "+1 went onto a part-used magazine");
  assert.match(plus.why, /A part-used magazine is one magazine\./);
  assert.equal(ch.gear[0].qty, 1);
  assert.equal(Engine.gearLine(ch, 0).roundsLeft, 18);
  assert.equal(Engine.gearLine(ch, 0).countUnit, "round");
  assert.equal(Engine.gearLine(ch, 1).roundsLeft, null);
  assert.equal(Engine.gearLine(ch, 1).countUnit, null);
  const drop = Engine.useGear(ch, 0, 1);
  same([drop.ok, ch.gear.length], [true, 1], "Drop didn't remove the row");
  const cell = subject(); cell.gear.push({ id: "power-cell", qty: 1, roundsLeft: 15, notes: "" });
  assert.equal(Engine.gearLine(cell, 0).countUnit, "shot");
  // A Falcon's cell taken out at 15 of 20 is kept in shots, and the result says so for the audit.
  const fal = armed("ads-le4-falcon", { roundsSpent: 5 }); fal.gear.push({ id: "power-cell", qty: 1, notes: "" });
  const kept = Engine.reloadWeapon(fal, 0).kept;
  same([kept.id, kept.roundsLeft, kept.countUnit, kept.whole], ["power-cell", 15, "shot", false]);
});

test("P9b 7: the chooser lists each part-used magazine, and loads the one picked", () => {
  const mk = () => { const c = armed("ar9x-guardian", { roundsSpent: 5 });
    c.gear.push({ id: "rifle-rounds", qty: 1, notes: "" }, { id: "silver-rounds", qty: 1, notes: "" },
      { id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" }, { id: "handgun-rounds", qty: 1, roundsLeft: 9, notes: "" });
    return c; };
  const ch = mk(), ask = Engine.reloadWeapon(ch, 0);
  assert.equal(ask.choose, true);
  const part = ask.options.find(o => o.part != null);
  same([part.part, part.roundsLeft, part.id], [2, 18, "rifle-rounds"], "the part-used magazine isn't a line of its own");
  assert.equal(ask.options.filter(o => o.part != null).length, 1, "a handgun magazine was offered to a rifle");
  const r = Engine.reloadWeapon(ch, 0, { part: part.part });
  same([r.ok, ch.weapons[0].roundsSpent], [true, 13], "the picked magazine didn't load");
  same(mags(ch), [["handgun-rounds", 9], ["rifle-rounds", 26]], "the old magazine wasn't put back after the pick");
  for (const bad of [0, 3, 99, -1, 1.5, "x", null]) {
    const c = mk(), before = JSON.stringify(c);
    const x = Engine.reloadWeapon(c, 0, { part: bad });
    assert.equal(x.ok, false, `part ${JSON.stringify(bad)} loaded`);
    assert.equal(JSON.stringify(c), before, `a refused part ${JSON.stringify(bad)} changed the sheet`);
  }
  assert.match(Engine.reloadWeapon(mk(), 0, { part: 3 }).why, /That magazine doesn't load this weapon\./);
});

test("P9b 8: roundsLeft survives migrate and a hostile file, in both passes", () => {
  const ch = subject();
  ch.gear.push({ id: "rifle-rounds", qty: 1, roundsLeft: "x", notes: "" }, { id: "rifle-rounds", qty: 1, roundsLeft: -3, notes: "" },
    { id: "rifle-rounds", qty: 1, roundsLeft: 2.7, notes: "" }, { id: "rifle-rounds", qty: 1, roundsLeft: {}, notes: "" },
    { id: "rifle-rounds", qty: 1, roundsLeft: 18, notes: "" });
  const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  same(m.gear.map(g => g.roundsLeft), [0, 0, 2, 0, 18]);
  same(Engine.migrate(JSON.parse(JSON.stringify(m))).gear, m.gear, "a round trip changed the rows");
  assert.equal(m.meta.schemaVersion, "0.37");
  // The second place: undo restores what a file's audit says, and holds it to the same numbers.
  m.audit.push({ seq: 1, date: "x", kind: "edit", label: "crafted", patch: [{ path: ["gear", 4, "roundsLeft"], type: "scalar", before: "<i>9</i>" }] });
  Engine.undoLastAction(m);
  assert.equal(m.gear[4].roundsLeft, 0, "undo restored a string where roundsLeft is a number");
});

test("P9b 9: shells taken out by a swap go back in the box", () => {
  const shell = D.equipment.find(g => g.id === "shotgun-shells");
  const slug = { ...shell, id: "slug-shells", name: "Slug Shells", reload: { ...shell.reload, specialty: true } };
  withData(D, "equipment", [...D.equipment, slug], () => {
    const ch = armed("sg88-siege-breaker", { roundsSpent: 4 });        // 5 of 9 in it, standard shells
    ch.gear.push({ id: "slug-shells", qty: 3, notes: "" });
    const r = Engine.reloadWeapon(ch, 0, { ammo: "slug-shells" });
    same([r.ok, r.swapped, r.loaded], [true, true, "slug-shells"]);
    assert.equal(stack(ch, "shotgun-shells"), 5, "the shells taken out didn't go back in the box");
    assert.equal(ch.weapons[0].roundsSpent, 6);
    same(mags(ch), [], "shells were kept as a part-used magazine");
  });
});

test("W16: mods fill the weapon's fixed slots, fit only what Gear says they fit, and change the line", () => {
  const ch = armed("ads-lp9-viper");                   // 2 slots, handgun
  const opt = id => Engine.weaponModOptions(ch, 0).options.find(o => o.id === id);
  assert.match(opt("Scope").why, /Doesn't fit/, "a Scope went on a handgun");
  assert.equal(Engine.addWeaponMod(ch, 0, "Laser Sight").ok, true);
  assert.equal(Engine.addWeaponMod(ch, 0, "Laser Sight").ok, false, "the same mod twice");
  assert.equal(Engine.addWeaponMod(ch, 0, "Holo Sight").ok, true);
  let l = Engine.weaponLine(ch, 0);
  assert.deepEqual([l.modSlots.used, l.modSlots.free], [2, 0]);
  assert.equal(l.acc, 2, "a sight changed Single's ACC");
  assert.deepEqual([l.aimed[0].acc, [...l.aimed[0].by]], [2, ["Laser Sight", "Holo Sight"]], "Laser and Holo stack on aimed shots");
  assert.match(opt("Flashlight").why, /No slot free/);

  const angel = armed("ads-lp9-viper");
  assert.equal(Engine.addWeaponMod(angel, 0, "Angel Mod").ok, true);
  l = Engine.weaponLine(angel, 0);
  assert.equal(l.damage, 6 + 4, "the Angel Mod's +4 DMG");
  for (const t of ["AP", "Burning", "Agonized"]) assert.ok(l.tags.includes(t), `no ${t} from the Angel Mod`);

  const shotgun = armed("sg88-siege-breaker");
  assert.match(Engine.weaponModOptions(shotgun, 0).options.find(o => o.id === "Silencer").why, /Doesn't go on Shotguns/);
  const rifle = armed("ar9x-guardian");                // 1 slot
  assert.equal(Engine.addWeaponMod(rifle, 0, "Scope").ok, true);
  const far = Engine.weaponLine(rifle, 0).aimed[0];
  assert.deepEqual([far.acc, far.when], [2, "at Long or Extreme range"]);
  const strix = armed("ads-tc1-strix");
  assert.equal(Engine.weaponModOptions(strix, 0).options.find(o => o.id === "Scope").ok, true, "the Strix takes a Scope by name");
  assert.equal(Engine.weaponModOptions(armed("cheapshot"), 0).options.every(o => !o.ok), true, "a no-slot weapon took a mod");
  assert.equal(Engine.removeWeaponMod(rifle, 0, 0).id, "Scope");
  assert.equal(Engine.weaponModOptions(subject(), 0), null);
});

test("W16: migrate to 0.10 gives a catalog weapon no mods and a full magazine, keeps what's there, and drops junk", () => {
  const old = subject();
  old.meta.schemaVersion = "0.9";
  old.weapons = [{ id: "ads-lp9-viper", notes: "grip tape" }, { custom: true, name: "Zip gun", capacity: "4", mods: ["Scope"] },
                 { id: "ts7-bulldog", notes: "", mods: ["Laser Sight", 7], roundsSpent: "5" }];
  const m = Engine.migrate(old);
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.deepEqual([[...m.weapons[0].mods], m.weapons[0].roundsSpent, m.weapons[0].notes], [[], 0, "grip tape"]);
  assert.equal(m.weapons[1].mods, undefined, "a custom weapon kept a mods list");
  assert.deepEqual([[...m.weapons[2].mods], m.weapons[2].roundsSpent], [["Laser Sight"], 5]);
  const again = Engine.migrate(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(JSON.parse(JSON.stringify(again.weapons)), JSON.parse(JSON.stringify(m.weapons)), "a second migrate changed the weapons");
});

// ── Equipment (W17 + W27, Decision 121) ───────────────────────────────

test("W17/W27: the equipment catalog is the two chapters' tables, every id unique, every category listed, every spell link real", () => {
  const cats = new Set(D.equipmentCategories.map(c => c.id));
  assert.equal(new Set(D.equipment.map(e => e.id)).size, D.equipment.length, "a duplicate equipment id");
  for (const e of D.equipment) {
    assert.ok(cats.has(e.category), `${e.id}: category "${e.category}" isn't listed`);
    assert.ok(e.cost === null || (typeof e.cost === "number" && e.cost > 0), `${e.id}: cost is neither a price nor null`);
    if (e.cost === null) assert.ok(e.costText, `${e.id}: no price and no costText saying why`);
    if (e.spell) assert.ok(Engine.spellById(e.spell), `${e.id}: spell "${e.spell}" isn't in the book`);
  }
  const at = id => D.equipment.find(e => e.id === id);
  assert.deepEqual([at("nanomed-kit").cost, at("quickstitch").pack, at("field-repair-kit").pack], [4500, 5, 5]);
  assert.deepEqual([at("shield-charm").charges, at("bulwark-rune").charges, at("second-wind-charm").startsEmpty], [3, 5, true]);
  assert.equal(at("shield-charm").spell, "shield");
});

test("W17: a consumable stacks by its pack, Use one takes one off and the last one takes the row, and Buy pays", () => {
  const ch = subject();
  ch.trackers.credits.current = 5000;
  const r = Engine.addLoadout(ch, "gear", "quickstitch", { buy: true });
  assert.deepEqual([r.ok, r.added, ch.gear[0].qty, ch.trackers.credits.current], [true, 5, 5, 3500], "a strip of 5 for 1,500Ç");
  Engine.addLoadout(ch, "gear", "quickstitch");
  assert.deepEqual([ch.gear.length, ch.gear[0].qty], [1, 10], "a second strip didn't stack");
  assert.equal(Engine.useGear(ch, 0, 1).left, 9);
  assert.equal(Engine.useGear(ch, 0, 20).ok, false);
  Engine.useGear(ch, 0, 9);
  assert.equal(ch.gear.length, 0, "the empty row stayed");
  Engine.addLoadout(ch, "gear", "multitool");
  assert.equal(Engine.useGear(ch, 0, 1).ok, false, "used up a Multitool");
  assert.equal(Engine.useGear(ch, 0, -1).left, 2, "+1 on a tool");
  assert.equal(Engine.addLoadout(ch, "gear", "smart-brace", { buy: true }).ok, false, "bought something priced 'Varies'");
  assert.equal(Engine.carriedGear(ch, "nanomed-kit"), null);
  Engine.addLoadout(ch, "gear", "nanomed-kit");
  assert.deepEqual({ ...Engine.carriedGear(ch, "nanomed-kit") }, { index: 1, qty: 1 });
});

test("W27: a charged Talisman is its own row, spends and recharges its charges, and names the spell it holds", () => {
  const ch = subject();
  Engine.addLoadout(ch, "gear", "shield-charm");
  Engine.addLoadout(ch, "gear", "shield-charm");
  assert.equal(ch.gear.length, 2, "two charms stacked into one row");
  const l = Engine.gearLine(ch, 0);
  assert.deepEqual([l.charges.left, l.charges.max, l.spell.name], [3, 3, "Shield"]);
  Engine.useCharge(ch, 0); Engine.useCharge(ch, 0); Engine.useCharge(ch, 0);
  assert.match(Engine.useCharge(ch, 0).why, /spent\. Recharge/);
  assert.equal(Engine.rechargeGear(ch, 0).restored, 3);
  Engine.addLoadout(ch, "gear", "second-wind-charm");
  assert.equal(Engine.gearLine(ch, 2).charges.left, 0, "Second Wind is sold empty");
  assert.equal(Engine.gearLine(ch, 2).spellName, "Second Wind", "a spell the book lacks keeps its name");
});

test("W17: migrate to 0.10 tags every typed gear row custom and never guesses a catalog match", () => {
  const old = subject();
  old.meta.schemaVersion = "0.9";
  old.gear = [{ name: "Nanomed Kit", type: "med", notes: "x2" }, null, { id: "quickstitch", qty: "3" }, { id: "shield-charm", chargesUsed: -2 }];
  const m = Engine.migrate(old);
  assert.equal(m.gear.length, 3, "junk wasn't dropped");
  assert.deepEqual([m.gear[0].custom, m.gear[0].id], [true, undefined], "a typed row was matched to the catalog");
  assert.deepEqual([m.gear[1].qty, m.gear[2].qty, m.gear[2].chargesUsed], [3, 1, 0]);
  assert.equal(Engine.gearLine(m, 0).custom, true);
  const junk = Engine.migrate({ gear: {}, weapons: "x" });                  // a hand-edited file
  assert.deepEqual([junk.gear.length, junk.weapons.length], [0, 0]);
});

test("B18: every character has a TAG that reads aloud cleanly, and no two match (Decision 133)", () => {
  const ids = Array.from({ length: 2000 }, () => Engine.newCharacter().meta.id);
  const bad = ids.filter(id => !/^TAG-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/.test(id));
  assert.deepEqual(bad, [], "a TAG is malformed, or uses I, L, O or U");
  assert.equal(new Set(ids).size, ids.length, "two new characters got the same TAG");
  assert.ok(ids.every(id => Engine.isIntakeId(id)));
});

test("B18: migrate() gives an older file a TAG, keeps a real one, and replaces anything else (schema 0.12)", () => {
  const old = subject();
  delete old.meta.id; old.meta.schemaVersion = "0.10";
  const m = Engine.migrate(old);
  assert.ok(Engine.isIntakeId(m.meta.id), "a file from before 0.11 got no TAG");
  assert.equal(m.meta.schemaVersion, "0.37");
  const kept = Engine.migrate(JSON.parse(JSON.stringify(m)));
  assert.equal(kept.meta.id, m.meta.id, "migrate() reissued a TAG a file already had");
  for (const junk of ["", "NCR-0000-0000-000O", "TAG-0000-0000-000O", "<i>x</i>", 42, null, "ncr-abcd-efgh-jkmn", "tag-abcd-efgh-jkmn"]) {
    const c = subject(); c.meta.id = junk;
    assert.ok(Engine.isIntakeId(Engine.migrate(c).meta.id), `migrate() trusted ${JSON.stringify(junk)} as a TAG`);
  }
});

test("Decision 133: a 0.11 NCR- number becomes a TAG with the same twelve characters, so it is still the same character", () => {
  // Players have 0.24.0 files carrying NCR- numbers. Reissuing them would make
  // a player's own older export look like a different character to the
  // replace guard, and a different one again on every import.
  const c = subject();
  c.meta.id = "NCR-7K2M-Q9XD-4HNB"; c.meta.schemaVersion = "0.11";
  const m = Engine.migrate(c);
  assert.equal(m.meta.id, "TAG-7K2M-Q9XD-4HNB");
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.equal(Engine.migrate(JSON.parse(JSON.stringify(m))).meta.id, "TAG-7K2M-Q9XD-4HNB", "the carried-over TAG didn't hold");
});

/** An id-less file from before TAGs, as a script or an old export made it (Decision 326). */
function oldFile(name, created) {
  const c = subject();
  c.identity.name = name; c.meta.created = created;
  delete c.meta.id; c.meta.schemaVersion = "0.8";
  return c;
}
const ONE_MS = "2026-09-23T03:05:27.428Z";
const DAX = "TAG-YJ2C-K2VJ-5CCR", JUNO = "TAG-SPB4-6FMR-SC3R", WREN = "TAG-QCET-JSGB-BD8D", KADE = "TAG-G8KD-7DKB-JH27", NONAME = "TAG-FN35-5RE8-EPBF";

test("326: an untagged file's TAG comes from when it was made and its name, the same every time", () => {
  const got = [["Dax Harlan", ONE_MS, DAX], ["Juno Reyes", ONE_MS, JUNO], ["Wren Calloway", ONE_MS, WREN],
    ["Kade Mercer", "2026-09-23T03:05:27.426Z", KADE], ["  Dax Harlan  ", ONE_MS, DAX], ["", ONE_MS, NONAME]];
  for (const [name, at, want] of got) {
    const m = Engine.migrate(oldFile(name, at));
    assert.equal(m.meta.id, want, `${JSON.stringify(name)}`);
    assert.equal(Engine.migrate(JSON.parse(JSON.stringify(m))).meta.id, want, "migrating it again moved its TAG");
    assert.equal(Engine.migrate(oldFile(name, at)).meta.id, want, "a second load gave another TAG");
  }
});

test("326: two characters made in one millisecond keep two TAGs", () => {
  const ids = ["Dax Harlan", "Juno Reyes", "Wren Calloway"].map(n => Engine.migrate(oldFile(n, ONE_MS)).meta.id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(ids, [DAX, JUNO, WREN]);
});

test("326: a file with no usable created still gets a random TAG", () => {
  for (const junk of [undefined, "", "2026", "2026-09-23", "2026-13-40T99:99:99.999Z", "2026-09-23T03:05:27Z", "2026-09-23T03:05:27.428+00:00", 42, null, {}, []]) {
    const mk = () => { const c = oldFile("Dax Harlan", junk); if (junk === undefined) delete c.meta.created; return c; };
    const a = Engine.migrate(mk()).meta.id, b = Engine.migrate(mk()).meta.id;
    assert.ok(Engine.isIntakeId(a) && Engine.isIntakeId(b), `${JSON.stringify(junk)}`);
    assert.notEqual(a, b, `${JSON.stringify(junk)} gave the same TAG twice`);
  }
  const c = Engine.migrate(oldFile("Dax Harlan", undefined));
  assert.equal(c.meta.created, undefined, "migrate() invented a time (Decision 63)");
});

test("326: an NCR- number and a real TAG are kept, whatever created says", () => {
  const n = oldFile("Dax Harlan", ONE_MS); n.meta.id = "NCR-7K2M-Q9XD-4HNB";
  assert.equal(Engine.migrate(n).meta.id, "TAG-7K2M-Q9XD-4HNB");
  const t = oldFile("Dax Harlan", ONE_MS); t.meta.id = "TAG-AAAA-BBBB-CCCC";
  assert.equal(Engine.migrate(t).meta.id, "TAG-AAAA-BBBB-CCCC");
});

test("326: fileTag, madeAt, tagFromMade and untaggedMatch are total", () => {
  for (const junk of [null, undefined, 5, "x", [], {}, { meta: "x" }, { meta: { id: 5, created: 5 }, identity: 3 }]) {
    assert.doesNotThrow(() => { Engine.madeAt(junk); Engine.fileTag(junk); Engine.untaggedMatch(junk, junk); Engine.untaggedMatch(oldFile("A", ONE_MS), [junk, null, 5]); });
    assert.equal(Engine.fileTag(junk), null);
    assert.ok(Engine.isIntakeId(Engine.tagFromMade(junk, junk)));
  }
  assert.equal(Engine.madeAt("2026"), null);
  assert.equal(Engine.madeAt(ONE_MS), ONE_MS);
  assert.equal(Engine.fileTag({ meta: { id: "NCR-7K2M-Q9XD-4HNB" } }), "TAG-7K2M-Q9XD-4HNB");
});

test("326: untaggedMatch takes only the same created and name, and the newest of two", () => {
  const mk = (name, created, updated, id) => { const c = oldFile(name, created); c.meta.id = id; c.meta.updated = updated; return c; };
  const raw = oldFile("Dax Harlan", ONE_MS);
  const list = [mk("Dax Harlan", ONE_MS, "2026-10-01T00:00:00.000Z", "TAG-AAAA-AAAA-AAAA"),
    mk("Dax Harlan", ONE_MS, "2026-10-05T00:00:00.000Z", "TAG-BBBB-BBBB-BBBB"),
    mk("Juno Reyes", ONE_MS, "2026-10-09T00:00:00.000Z", "TAG-CCCC-CCCC-CCCC"),
    mk("Dax Harlan", "2026-09-23T03:05:27.426Z", "2026-10-09T00:00:00.000Z", "TAG-DDDD-DDDD-DDDD")];
  assert.equal(Engine.untaggedMatch(raw, list), "TAG-BBBB-BBBB-BBBB");
  assert.equal(Engine.untaggedMatch(raw, list.slice(2)), null, "a different name or created was adopted");
  assert.equal(Engine.untaggedMatch(raw, [mk("  Dax Harlan ", ONE_MS, "2026-10-01T00:00:00.000Z", "TAG-EEEE-EEEE-EEEE")]), "TAG-EEEE-EEEE-EEEE");
  const tagged = oldFile("Dax Harlan", ONE_MS); tagged.meta.id = "TAG-FFFF-FFFF-FFFF";
  assert.equal(Engine.untaggedMatch(tagged, list), null, "a file with its own TAG was looked up");
  assert.equal(Engine.untaggedMatch(oldFile("Dax Harlan", "2026"), list), null);
});

test("W31: a held Ghost TAG names the TAG and says what it is; the number never moves", () => {
  const c = subject();
  const id = c.meta.id;
  assert.equal(Engine.tagReading(c), null, "a plain TAG reads as something else");
  c.advantages.push({ id: "ghost-tag-s", rank: 1 });
  const r = Engine.tagReading(c);
  assert.equal(r.label, "Ghost TAG");
  assert.match(r.text, /Black TAG/, "the street name isn't given (Ken: Black TAG is the Ghost TAG)");
  assert.equal(c.meta.id, id, "reading the TAG changed the stored number");
  c.advantages[0].rank = 0;
  assert.equal(Engine.tagReading(c), null, "a rank-0 entry still counts as held");
  for (const junk of [null, {}, { advantages: "x" }, { advantages: [null, 4, { id: "ghost-tag-s", rank: "x" }] }])
    assert.equal(Engine.tagReading(junk), null);
});

test("W41: a TAGless character's TAG reads Off grid, a Ghost TAG over it still wins, and the number never moves", () => {
  const c = subject(), id = c.meta.id;
  assert.equal(c.identity.tagless, false, "a new character isn't TAG'd");
  c.identity.tagless = true;
  const r = Engine.tagReading(c);
  same([r.label, r.tagless], [D.tag.tagless.label, true]);
  assert.match(r.text, /skrip/);
  // Decision 155: a TAGless number reads without its TAG- prefix.
  assert.equal(Engine.tagNumber(c), id.slice(4), "a TAGless number still reads TAG-");
  assert.ok(/^TAG-/.test(id) && !/^TAG-/.test(Engine.tagNumber(c)));
  c.advantages.push({ id: "ghost-tag-s", rank: 1 });
  assert.equal(Engine.tagNumber(c), id, "a Ghost TAG is a TAG: it keeps the prefix");
  const g = Engine.tagReading(c);
  assert.equal(g.label, "Ghost TAG", "a counterfeit is what a scanner reads");
  assert.ok(g.text.includes(D.tag.tagless.text) && /Black TAG/.test(g.text), "the tip doesn't say both");
  c.identity.tagless = false;
  assert.equal(Engine.tagReading(c).tagless, false);
  c.advantages = [];
  assert.equal(Engine.tagNumber(c), id, "a TAG'd number lost its prefix");
  same([Engine.tagNumber(null), Engine.tagNumber({ meta: { id: 7 } }), Engine.tagNumber({})], ["", "", ""]);
  assert.equal(c.meta.id, id, "reading the TAG changed the stored number");
});

test("W41: migrate() makes every older file TAG'd, and only a real true makes one TAGless (schema 0.14)", () => {
  const old = subject();
  delete old.identity.tagless; old.meta.schemaVersion = "0.13";
  const m = Engine.migrate(old);
  same([m.identity.tagless, m.meta.schemaVersion], [false, "0.37"]);
  for (const junk of ["true", 1, "yes", {}, null])
    assert.equal(Engine.migrate(Object.assign(subject(), { identity: { name: "x", tagless: junk } })).identity.tagless, false, `${JSON.stringify(junk)} made a TAGless character`);
  const t = subject(); t.identity.tagless = true;
  assert.equal(Engine.migrate(JSON.parse(JSON.stringify(t))).identity.tagless, true, "TAGless didn't survive a round trip");
});

// ── Rules a tap away (Decision 139) ───────────────────────────────────

test("a tag reads out its glossary sentence, a bracketed parameter and all (Decision 139)", () => {
  assert.equal(Engine.glossary("AP").id, "AP");
  const blast = Engine.glossary("Blast (10m)");
  assert.deepEqual([blast.id, blast.term], ["Blast", "Blast (10m)"], "a tag with a parameter found nothing");
  assert.equal(Engine.glossary("Withering (Undead / Demonic)").id, "Withering");
  assert.equal(Engine.glossary("Conceal").id, "Conceal", "a weapon feature isn't read");
  for (const nothing of ["Nonsense", "", null, undefined, 7]) assert.equal(Engine.glossary(nothing), null);
  // A spell's tag reads the spell glossary first, a weapon's the weapon one.
  const both = D.spellTagGlossary.find(s => D.weaponTagGlossary.some(w => w.id === s.id && w.description !== s.description));
  if (both) {
    assert.equal(Engine.glossary(both.id, "spell").text, both.description);
    assert.notEqual(Engine.glossary(both.id).text, both.description);
  }
});

test("every tag in the data reads out, bar the few no glossary defines (Decision 139)", () => {
  // The CRB names these without a glossary line; they show as plain words.
  // A new tag with no sentence fails here, so it gets one or joins the list.
  const BARE = ["2H", "Paired", "Agonized", "Vehicle Mount Required", "+4 DMG", "Condition (specify: Poison / Sedative / Paralytic)"];
  const tags = new Set();
  (function walk(v) {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (["tags", "features", "grantsTags"].includes(k) && Array.isArray(x)) x.forEach(t => typeof t === "string" && tags.add(t));
      walk(x);
    }
  })({ weapons: D.weapons, equipment: D.equipment, mods: D.weaponModGlossary, spells: D.spells });
  const bare = [...tags].filter(t => !Engine.glossary(t)).sort();
  assert.deepEqual(bare, [...BARE].sort());
});

// Whatever is flagged (a tag, a feature, a spell tag) must read as something a
// player can use. No real tag is flagged now, so the checker is also run on a
// synthetic entry: a good one passes and each way of going wrong fails.
const flaggedTagProblems = g => {
  const out = [];
  if (!g.playerNote) out.push("flagged with no playerNote");
  if (/flagNote|Undefined|CRB|Deighton|\bF\d+\b/.test(g.description)) out.push("the description is maintainer text");
  if (Engine.glossary(g.id).note !== g.playerNote) out.push("the tip doesn't carry the playerNote");
  return out;
};

test("a flagged tag reads as something a player can use, not a note to us", () => {
  for (const g of [...D.weaponTagGlossary, ...D.weaponFeatureGlossary, ...D.spellTagGlossary].filter(g => g.flagged))
    assert.deepEqual(flaggedTagProblems(g), [], g.id);
  const list = D.weaponTagGlossary, add = e => { list.push(e); return () => list.splice(list.indexOf(e), 1); };
  const probe = extra => { const undo = add({ id: "__probe", description: "Does a thing.", flagged: true, flagNote: "F0 for us", ...extra }); try { return flaggedTagProblems(list[list.length - 1]); } finally { undo(); } };
  assert.deepEqual(probe({ playerNote: "Your GM rules on it." }), []);
  assert.deepEqual(probe({}), ["flagged with no playerNote", "the tip doesn't carry the playerNote"]);
  assert.deepEqual(probe({ playerNote: "ok", description: "See Deighton, F9." }), ["the description is maintainer text"]);
  assert.deepEqual(probe({ playerNote: "ok", description: "Stubbed per F30." }), ["the description is maintainer text"], "an F-number alone is maintainer text");
});

test("a stat's score reads as its range in the book, and past 10 says what changes (Decision 139)", () => {
  const ch = subject();
  const at = (id, v) => { ch.stats[id].base = v; return Engine.statReading(ch, id); };
  assert.equal(at("BOD", 2).range.max, 3);
  assert.deepEqual([at("BOD", 5).range.min, at("BOD", 5).range.max], [4, 6]);
  assert.deepEqual([at("BOD", 10).range.min, at("BOD", 10).beyond], [10, null]);
  const past = at("BOD", 12);
  assert.equal(past.range, null);
  assert.ok(past.beyond && past.health, "past 10, BOD says nothing about Health Levels");
  ch.stats.REF.base = 12;
  assert.equal(Engine.statReading(ch, "REF").health, null, "the Health Level line isn't BOD's alone");
  assert.equal(Engine.statReading(ch, "NOPE"), null);
});

test("Ammo is equipment: rounds by the mag, shells and arrowheads by the pack (AQ4 3)", () => {
  const ammo = D.equipment.filter(e => e.category === "ammo");
  assert.equal(ammo.length, 20, "the nine rounds and eleven arrowheads");
  assert.equal(D.ammunition, undefined);
  assert.equal(D.arrowheads, undefined);
  const ch = subject();
  ch.trackers.credits.current = 1000;
  const r = Engine.addLoadout(ch, "gear", "standard-broadhead", { buy: true });
  assert.deepEqual([r.ok, r.added, ch.gear[0].qty, ch.trackers.credits.current], [true, 12, 12, 950], "a dozen broadheads for 50Ç");
  Engine.addLoadout(ch, "gear", "shotgun-shells", { buy: true });
  assert.equal(ch.gear[1].qty, 10, "a box of ten shells");
  assert.equal(Engine.addLoadout(ch, "gear", "silver-rounds", { buy: true }).ok, false, "a price relative to the round has no street price");
  assert.deepEqual([...Engine.gearLine(ch, 0).tags], [], "a plain broadhead grew tags");
  Engine.addLoadout(ch, "gear", "barbed-tip");
  assert.deepEqual([...Engine.gearLine(ch, 2).tags], ["Bleeding"]);
});

// ── The stat buy (Decision 150) ───────────────────────────────────────

test("Decision 150: the Stat Point pool is flat unless the GM has players roll, and a roll must fit its die", () => {
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = "heroic";
  assert.equal(ch.creation.statMethod, "flat", "a new character isn't on the flat pool");
  assert.equal(Engine.statPool(ch).total, 50);
  ch.creation.rolls.statPoints = 9;
  assert.equal(Engine.statPool(ch).total, 50, "a flat pool read the roll");

  ch.creation.statMethod = "rolled";
  assert.equal(Engine.statPool(ch).total, 45 + 9);
  ch.creation.rolls.statPoints = null;
  assert.ok(Engine.validate("stats", ch).some(i => i.level === "error" && /1d10 Stat Point roll/.test(i.msg)), "no roll asked for");
  for (const bad of [0, 11]) {
    ch.creation.rolls.statPoints = bad;
    assert.ok(Engine.validate("stats", ch).some(i => i.level === "error" && /1 to 10/.test(i.msg)), `a ${bad} on 1d10 passed`);
  }
});

test("Decision 150: the climbing cost is what overspends, and the + stops where the next point costs more than is left", () => {
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = "street";                                  // 45
  const set = o => { for (const [k, v] of Object.entries(o)) ch.stats[k].base = v; };
  set({ BOD: 6, REF: 10, MOB: 10, INT: 8, TECH: 2, COOL: 2, MAG: 2, EMP: 2 });  // 5+13+13+9+4 = 44
  assert.equal(Engine.statSpent(ch), 44);
  assert.equal(Engine.nextStatCost(ch, "BOD"), 2);
  assert.equal(Engine.nextStatCost(ch, "TECH"), 1);
  assert.ok(Engine.validate("stats", ch).some(i => i.level === "warn" && /1 Stat Points unspent/.test(i.msg)));
  ch.stats.BOD.base = 7;                                               // 1:1 would read 45 of 45
  assert.ok(Engine.validate("stats", ch).some(i => i.level === "error" && /overspent by 1/.test(i.msg)), "a 7 cost 1");
});

test("P4: the stat floor is the lowest score whose modifier is 0, read from the data", () => {
  assert.equal(Engine.statFloor(), 4);
  const was = D.statRules.modifiers["4"];
  try {
    D.statRules.modifiers["4"] = -1;
    assert.equal(Engine.statFloor(), 5, "the floor didn't follow the modifier table");
  } finally { D.statRules.modifiers["4"] = was; }
  assert.equal(Engine.statFloor(), 4);
});

test("P4: Set all to the floor spends as the steppers would, in stat order, and stops where the pool does", () => {
  const street = () => { const c = Engine.newCharacter(); c.creation.powerLevel = "street"; return c; };   // 45
  const set = (c, o) => { for (const [k, v] of Object.entries(o)) c.stats[k].base = v; };
  const left = c => Engine.statPool(c).total - Engine.statSpent(c);
  const ids = D.stats.map(s => s.id);

  let ch = street();
  let r = Engine.raiseStatsToFloor(ch);
  assert.equal(r.ok, true);
  assert.deepEqual(ids.map(id => ch.stats[id].base), ids.map(() => 4));
  assert.equal(r.raised.length, ids.length);
  assert.equal(r.short.length, 0);
  assert.equal(left(ch), 45 - 24);

  // A stat past the floor is left alone; nothing else short.
  ch = street(); set(ch, { BOD: 10, REF: 6, MOB: 6, INT: 6 });
  assert.equal(left(ch), 17);
  r = Engine.raiseStatsToFloor(ch);
  assert.equal(ch.stats.BOD.base, 10);
  assert.equal(ch.stats.REF.base, 6);
  assert.deepEqual([...r.short], []);
  assert.equal(left(ch), 5);

  // The pool runs out: stat order, the rest named.
  ch = street(); set(ch, { BOD: 10, REF: 10, MOB: 10 });
  assert.equal(left(ch), 6);
  r = Engine.raiseStatsToFloor(ch);
  assert.deepEqual([...r.short], ["COOL", "MAG", "EMP"]);
  assert.equal(ch.stats.INT.base, 4);
  assert.equal(ch.stats.TECH.base, 4);
  assert.equal(left(ch), 0);

  // With 2 left after INT, TECH gets one point, as the stepper would, and is short.
  ch = street(); set(ch, { BOD: 10, REF: 10, MOB: 10, INT: 4 });
  assert.equal(left(ch), 3);
  set(ch, { COOL: 2 });
  assert.equal(left(ch), 2);
  r = Engine.raiseStatsToFloor(ch);
  assert.equal(ch.stats.TECH.base, 3);
  assert.deepEqual([...r.short], ["TECH", "COOL", "MAG", "EMP"]);
  assert.equal(left(ch), 0);

  // Pressed twice, the same as once.
  const once = JSON.stringify(ch.stats);
  r = Engine.raiseStatsToFloor(ch);
  assert.equal(JSON.stringify(ch.stats), once);

  // Nothing below the floor: refused.
  ch = street(); for (const id of ids) ch.stats[id].base = 4;
  assert.equal(Engine.raiseStatsToFloor(ch).ok, false);

  // A rolled pool with no roll entered: refused, and nothing moves.
  ch = street(); ch.creation.statMethod = "rolled"; ch.creation.rolls.statPoints = null;
  assert.equal(Engine.raiseStatsToFloor(ch).ok, false);
  assert.ok(ids.every(id => ch.stats[id].base === D.statRules.base));
});

test("Decision 150: Skill Points count INT and REF with the archetype's bonus and a CP Boost, and a later Boost leaves points to spend", () => {
  const ch = subject();
  ch.stats.INT.base = 5; ch.stats.REF.base = 5;
  const base = Engine.skillPool(ch).total;
  ch.archetypeChoices.statBonusAllocation.INT = 1;
  assert.equal(Engine.skillPool(ch).total, base + 1, "the archetype's bonus didn't count");
  ch.skills.stealth = { rank: Engine.skillPool(ch).total, ipe: 0 };   // every point spent
  assert.equal(Engine.validate("skills", ch).some(i => /unspent/.test(i.msg)), false);
  ch.creation.boosts.push({ targetType: "stat", targetId: "REF", times: 1 });
  assert.equal(Engine.skillPool(ch).total, base + 2, "a Boost to REF didn't raise Skill Points");
  assert.ok(Engine.validate("skills", ch).some(i => i.level === "warn" && /1 Skill Points unspent/.test(i.msg)),
    "the Skills step doesn't say the Boost left a point to spend");
});

test("Decision 150: an absurd stat score can't make the cost loop, and costs a number", () => {
  for (const v of [1e12, -5, NaN, "x"]) assert.equal(typeof Engine.statCost(v), "number");
  assert.equal(Engine.statCost(12), 13 + 2 * 2, "past 10 each point costs the table's last price");
});

test("schema 0.15: an older file keeps rolling if it rolled, and a locked one is marked built under the earlier table", () => {
  const old = (locked, roll) => {
    const c = Engine.newCharacter();
    c.meta.schemaVersion = "0.14";
    delete c.creation.statMethod;
    c.creation.rolls = { statPoints: roll, skillPoints: 20, credits: 5 };
    c.creation.locked = locked;
    return c;
  };
  const a = Engine.migrate(old(true, 15));
  assert.equal(a.creation.statMethod, "rolled");
  assert.equal(a.creation.earlierTable, true);
  assert.equal(a.meta.schemaVersion, "0.37");
  const b = Engine.migrate(old(false, null));
  assert.equal(b.creation.statMethod, "flat");
  assert.equal("earlierTable" in b.creation, false, "a draft was marked as built under the earlier table");
  const c = Engine.migrate(old(false, 15));
  assert.equal(c.creation.statMethod, "rolled");
  assert.equal("earlierTable" in c.creation, false);

  // A current file is left as it is, and only real values survive.
  const d = Engine.newCharacter();
  d.creation.statMethod = "rolled"; d.creation.locked = true;
  assert.equal("earlierTable" in Engine.migrate(d).creation, false, "a 0.15 lock was marked earlier");
  const e = Engine.newCharacter();
  e.creation.statMethod = "<img>"; e.creation.earlierTable = "yes";
  const m = Engine.migrate(e);
  assert.equal(m.creation.statMethod, "flat");
  assert.equal("earlierTable" in m.creation, false);
});

// ── A write-in archetype (Decision 153) ──────────────────────────────
// The custom archetype has no content of its own: the character writes it.
const WRITE_IN = D.archetypes.find(a => a.writeIn);
function writtenIn({ cls = "mortal", mechanics = [] } = {}) {
  const ch = subject();
  ch.identity.archetype = WRITE_IN.id;
  Object.assign(ch.archetypeChoices.writeIn, { name: "Changeling", classification: cls, mechanics });
  return ch;
}

test("a write-in archetype's classification is the character's pick, and gates Advantages like any other", () => {
  assert.ok(WRITE_IN, "no archetype declares writeIn");
  const ch = writtenIn({ cls: null });
  assert.equal(Engine.classification(ch), null);
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), true, "no pick yet gates nothing");
  ch.archetypeChoices.writeIn.classification = "supernatural";
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), false);
  assert.equal(Engine.canBuyAdvantage(ch, "lucky"), true);
  ch.archetypeChoices.writeIn.classification = "other";
  assert.equal(Engine.canBuyAdvantage(ch, "ambidextrous"), true, "Other buys every Advantage");
  // A built-in archetype ignores a writeIn it happens to carry.
  ch.identity.archetype = "werewolf";
  assert.equal(Engine.classification(ch).id, "supernatural");
});

test("a panel with `when` shows only while its mechanic is ticked; no other archetype changes", () => {
  const ids = ch => Engine.archPanels(ch).map(p => p.id);
  const ch = writtenIn();
  same(ids(ch), ["powers"]);
  ch.archetypeChoices.writeIn.mechanics = ["sfr"];
  same(ids(ch), ["sfr", "powers"]);
  ch.archetypeChoices.writeIn.mechanics = ["magic", "sfr", "flight"];
  same(ids(ch), ["tol-spent", "sfr", "powers"], "an unknown mechanic turns nothing on");
  const opts = Engine.writeInOptions(ch);
  same(opts.mechanics.map(m => [m.id, m.on]), [["magic", true], ["sfr", true], ["pools", false]]);
  same(opts.powerUses, WRITE_IN.writeIn.powerUses);
  for (const a of D.archetypes.filter(x => !x.writeIn)) {
    const b = subject(); b.identity.archetype = a.id;
    b.archetypeChoices.writeIn.mechanics = ["magic", "sfr"];
    // A panel with `origin` is one specialization's (Decision 200), tested with it.
    same(ids(b), a.coreMechanic.panels.filter(p => !p.origin).map(p => p.id), `${a.id}'s panels moved`);
    assert.equal(Engine.writeInOptions(b), null);
  }
});

test("archetypeContent reads the data for a built-in archetype and the character's words for a write-in one", () => {
  const b = subject();
  const built = Engine.archetypeContent(b), arc = D.archetypes.find(a => a.id === "arcanist");
  same([built.writeIn, built.name, built.description, built.classification.id], [false, arc.name, arc.summary, "mortal"]);
  assert.equal(built.traits, arc.baselineTraits);

  const ch = writtenIn({ cls: "other" });
  const w = ch.archetypeChoices.writeIn;
  w.classificationText = "  Magical being ";
  w.description = "Stolen as a child.";
  w.traits = [{ name: "Glamour", description: "Looks like whoever you expect." }, "junk"];
  w.vulnerabilities = [{ name: "Cold iron", description: 7 }];
  ch.powers = [{ id: "pw-1", custom: true, name: "Fade", uses: "SFR", effect: "Unseen for a round.", notes: "" }];
  const c = Engine.archetypeContent(ch);
  same([c.writeIn, c.name, c.description, c.classification], [true, "Changeling", "Stolen as a child.", { id: "other", name: "Other", text: "Magical being" }]);
  same(c.traits, [{ name: "Glamour", description: "Looks like whoever you expect." }]);
  same(c.vulnerabilities, [{ name: "Cold iron", description: "" }], "a field that isn't text reads as empty");
  same(c.powers.map(p => p.name), ["Fade"]);
  w.name = "   "; w.description = ""; w.classification = "mortal";
  const d = Engine.archetypeContent(ch);
  same([d.name, d.description, d.classification.text], [WRITE_IN.name, null, ""], "no name falls back; Mortal takes no words");
  assert.equal(Engine.archetypeContent(Engine.newCharacter()), null);
});

test("validate: a write-in archetype needs a name and a classification; Other's words and the GM's call only warn", () => {
  const issues = (ch, step = "archetype") => Engine.validate(step, ch).map(i => `${i.level}: ${i.msg}`);
  const ch = writtenIn({ cls: null });
  ch.archetypeChoices.writeIn.name = "";
  const e = issues(ch).filter(x => x.startsWith("error"));
  assert.equal(e.length, 2, e.join(" | "));
  ch.archetypeChoices.writeIn.name = "Changeling";
  ch.archetypeChoices.writeIn.classification = "a-made-up-id";
  assert.ok(issues(ch).some(x => /error: Choose a classification/.test(x)), "an unknown classification passed");
  ch.archetypeChoices.writeIn.classification = "other";
  same(issues(ch).map(x => x.split(":")[0]), ["warn"], "Other with no words of its own warns, never blocks");
  ch.archetypeChoices.writeIn.classificationText = "Fae";
  same(issues(ch), []);
  const copy = D.appCopy.archetypeWrittenIn.replace("{name}", "Changeling");
  assert.ok(issues(ch, "review").includes(`warn: ${copy}`), "review doesn't say a write-in is the GM's call");
  assert.ok(!issues(subject(), "review").includes(`warn: ${copy}`));
});

test("addPower in play costs a new power's price, Admin's is free, and the spend is a journal entry one undo takes back with it", () => {
  const ch = writtenIn();
  const NEW = D.ip.powerIncreaseCost.newPower;
  ch.progression.ip.earned = NEW - 1;
  const refusedHere = input => { const n = JSON.stringify(ch); const r = Engine.addPower(ch, input); assert.equal(JSON.stringify(ch), n, `refused but wrote: ${r.why}`); return r; };
  assert.match(refusedHere({ name: "Fade" }).why || "", /Not enough IP/, "a power was added in play short of its price (Decision 194)");
  assert.equal(refusedHere({ name: "Fade", cost: "0" }).ok, false, "a typed cost of 0 bought a power in play");
  ch.progression.ip.earned = NEW + 5;
  const free = Engine.addPower(ch, { name: " Fade ", uses: "SFR", effect: "Unseen for a round." }, { free: true });
  assert.ok(free.ok && /^pw-/.test(free.id), JSON.stringify(free));
  same([ch.powers[0].name, ch.powers[0].custom, ch.progression.ip.log.length], ["Fade", true, 0], "a free power touched IP");

  const before = JSON.parse(JSON.stringify(ch));
  const bought = Engine.addPower(ch, { name: "Thorn hedge", cost: "15", note: "after the raid" });
  assert.ok(bought.ok);
  Engine.recordAction(ch, "power", "Power: Thorn hedge", before);
  const spend = ch.progression.ip.log[0];
  same([spend.kind, spend.amount, spend.targetType, spend.targetId, spend.name, spend.note], ["spend", NEW, "power", bought.id, "Thorn hedge", "after the raid"], "a typed cost set the price in play");
  same([Engine.ipState(ch).available, Engine.versionCheck(ch).filter(x => /power/.test(x))], [5, []]);
  assert.ok(Engine.undoLastAction(ch).ok);
  same([ch.powers.length, ch.progression.ip.log.length, Engine.ipState(ch).available], [1, 0, NEW + 5], "one undo took back both");

  const refused = input => { const n = JSON.stringify(ch); const r = Engine.addPower(ch, input, { free: true }); assert.equal(JSON.stringify(ch), n, `refused but wrote: ${r.why}`); return r.ok; };
  assert.equal(refused({ name: "Too dear", cost: NEW + 6 }), false, "Admin's typed cost, short of IP");
  assert.equal(refused({ name: "Odd", cost: "1.5" }), false);
  assert.equal(refused({ name: "Odd", cost: -3 }), false);
  assert.equal(refused({ name: "  " }), false, "no name");
  assert.equal(refused("junk"), false);
  const built = subject();
  assert.equal(Engine.addPower(built, { name: "Fade" }, { free: true }).ok, false, "an archetype with no powers panel took a power");
  assert.ok(Engine.addPower(ch, { name: "Free again", cost: "" }, { free: true }).ok, "Admin's blank cost isn't free");
});

test("improvePower rewrites a power's name, uses and effect for IP, as one undoable change (Decision 154)", () => {
  const ch = writtenIn();
  ch.progression.ip.earned = 20;
  const { id } = Engine.addPower(ch, { name: "Fade", uses: "SFR", effect: "Unseen for a round.", notes: "mine" }, { free: true });
  const refused = (input, why) => { const n = JSON.stringify(ch); const r = Engine.improvePower(ch, id, input); assert.equal(JSON.stringify(ch), n, `refused but wrote: ${r.why}`); assert.match(r.why || "", why); };
  const better = { name: "Fade", uses: "SFR", effect: "Unseen for two rounds." };
  refused(better, /costs IP/);
  refused({ ...better, cost: 0 }, /at least 1/);
  refused({ ...better, cost: 21 }, /Not enough IP/);
  refused({ name: "Fade", uses: "SFR", effect: "Unseen for a round.", cost: 5 }, /Nothing/);
  refused({ ...better, name: " ", cost: 5 }, /name/);
  assert.equal(Engine.improvePower(ch, "pw-nothere", { ...better, cost: 5 }).ok, false);
  assert.equal(Engine.improvePower(subject(), id, { ...better, cost: 5 }).ok, false, "an archetype with no powers panel improved a power");

  const before = JSON.parse(JSON.stringify(ch));
  const r = Engine.improvePower(ch, id, { ...better, cost: "8", note: "trained with the coven" });
  assert.ok(r.ok, r.why);
  Engine.recordAction(ch, "power", "Improved Fade", before);
  same([ch.powers[0].effect, ch.powers[0].notes, ch.powers[0].id], ["Unseen for two rounds.", "mine", id], "notes or id moved");
  const spend = ch.progression.ip.log[0];
  same([spend.amount, spend.targetType, spend.targetId, spend.note], [8, "power", id, "trained with the coven"]);
  same(Engine.versionCheck(ch).filter(x => /power/i.test(x)), [], "a second spend on one power looks like a hand edit");
  assert.ok(Engine.undoLastAction(ch).ok);
  same([ch.powers[0].effect, ch.progression.ip.log.length], ["Unseen for a round.", 0], "one undo didn't take back both");
});

// ── Powers with ranks (W71, Decision 194) ───────────────────────────
function arcanist() {
  const ch = subject();
  ch.identity.archetype = "arcanist";
  ch.progression.ip.earned = 1000;
  return ch;
}
const rankOf = (ch, id) => Engine.powerRanks(ch).find(p => p.id === id);

test("a Discipline is raised with IP at rank × 20, one never trained is learned at 40, and IPE's 10 stops it (Decision 194)", () => {
  const ch = arcanist(), P = D.ip.powerIncreaseCost;
  const evo = rankOf(ch, "evocation");
  assert.ok(evo && evo.kind === "discipline", "Evocation isn't a power the Arcanist can raise");
  same(Engine.ipCost(ch, "power", "evocation"), { ok: true, cost: P.perRank * evo.rank, from: evo.rank, to: evo.rank + 1, name: "Evocation" });
  // Alchemy's first rank waits on Enchantment 3 (Decision 265); with it, a Discipline never trained is a new power's price.
  assert.match(Engine.ipCost(ch, "power", "alchemy").why, /^Alchemy needs Enchantment 3.$/);
  ch.archetypeChoices.disciplines = { enchantment: 3 };
  same(Engine.ipCost(ch, "power", "alchemy").cost, P.newPower, "Alchemy at rank 0 isn't a new power's price");
  ch.archetypeChoices.disciplines = {};
  assert.equal(Engine.ipCost(ch, "power", "telekinesis").ok, false, "a power the character doesn't hold was priced");

  const attack = Engine.spellAttack(ch).value, before = JSON.parse(JSON.stringify(ch));
  assert.ok(Engine.spendIP(ch, "power", "evocation").ok);
  Engine.recordAction(ch, "ip", "IP: Evocation", before);
  const d = Engine.disciplineRanks(ch).find(x => x.id === "evocation");
  same([d.rank, d.ipe, d.start], [evo.rank + 1, 1, evo.rank], "the raise didn't land on IPE alone");
  assert.equal(Engine.spellAttack(ch).value, attack + 1, "Spell Attack didn't read the raised rank");
  const e = ch.progression.ip.log.at(-1);
  same([e.targetType, e.targetId, e.name, e.from, e.to, e.amount], ["power", "evocation", "Evocation", evo.rank, evo.rank + 1, P.perRank * evo.rank]);
  same(Engine.versionCheck(ch).filter(x => /Evocation|power/.test(x)), []);
  ch.progression.powerIpe.evocation = 2;
  assert.match(Engine.versionCheck(ch).join(" "), /1 rank bought for Evocation but it holds 2/, "a hand-edited rank passed versionCheck");
  ch.progression.powerIpe.evocation = 1;
  assert.ok(Engine.undoLastAction(ch).ok);
  same([rankOf(ch, "evocation").rank, ch.progression.ip.log.length], [evo.rank, 0], "one undo didn't take back the rank and its spend");

  // The creation cap (the Max CP Boost above the start) holds creation only (Ken, 2026-10-08): IP past it is no error.
  const top = rankOf(ch, "evocation") && Engine.disciplineRanks(ch).find(x => x.id === "evocation").cap;
  ch.progression.powerIpe.evocation = top + 1;
  same(Engine.validate("character-points", ch).filter(i => /Evocation/.test(i.msg)), [], "an IP rank tripped the creation cap");
  ch.archetypeChoices.disciplines.evocation = top;    // bought past it at creation
  assert.ok(Engine.validate("character-points", ch).some(i => /Evocation is rank .* start at/.test(i.msg)), "the creation cap stopped checking");
  ch.archetypeChoices.disciplines.evocation = 0;
  ch.progression.powerIpe.evocation = D.ip.rankCap - evo.rank;
  assert.match(Engine.ipCost(ch, "power", "evocation").why || "", /Rank cap 10/, "a power went past IPE's 10");
});

test("a written power is rank 1, rises at rank × 20, and its ranks go when it does (Decision 194)", () => {
  const ch = writtenIn();
  ch.progression.ip.earned = 100;
  const { id } = Engine.addPower(ch, { name: "Fade" }, { free: true });
  same([rankOf(ch, id).rank, rankOf(ch, id).kind, Engine.ipCost(ch, "power", id).cost], [1, "written", D.ip.powerIncreaseCost.perRank]);
  assert.ok(Engine.spendIP(ch, "power", id).ok);
  assert.ok(Engine.spendIP(ch, "power", id).ok);
  same([rankOf(ch, id).rank, Engine.ipState(ch).available], [3, 100 - 20 - 40]);
  assert.ok(Engine.removePower(ch, id).ok);
  same([ch.progression.powerIpe[id], Engine.powerRanks(ch).length], [undefined, 0], "a removed power's ranks stayed behind");
  assert.match(Engine.versionCheck(ch).join(" "), /Fade, but that power isn't on the sheet/);
  const pro = subject(); pro.identity.archetype = "professional";
  same(Engine.powerRanks(pro), [], "a Professional has a power to raise");
});

test("migrate() gives a file from before 0.18 no power ranks, and an undo can't make one read as anything but a count", () => {
  const old = JSON.parse(JSON.stringify(arcanist()));
  delete old.progression.powerIpe; old.meta.schemaVersion = "0.17";
  same(Engine.migrate(old).progression.powerIpe, {});
  const ch = arcanist();
  ch.progression.powerIpe = { evocation: "lots" };            // what a crafted undo could restore
  assert.equal(rankOf(ch, "evocation").ipe, 0);
  ch.progression.powerIpe = ["evocation"];
  assert.equal(rankOf(ch, "evocation").ipe, 0);
});

test("versionCheck matches a power's spend to its row, and says when the power is gone", () => {
  const ch = writtenIn();
  ch.progression.ip.earned = D.ip.powerIncreaseCost.newPower + 20;
  const r = Engine.addPower(ch, { name: "Thorn hedge" });
  same(Engine.versionCheck(ch).filter(x => /power/i.test(x)), []);
  assert.ok(Engine.removePower(ch, r.id).ok);
  assert.equal(Engine.removePower(ch, r.id).ok, false);
  const issues = Engine.versionCheck(ch).filter(x => /power/i.test(x));
  assert.equal(issues.length, 1);
  assert.match(issues[0], /Thorn hedge/);
  assert.equal(Engine.ipState(ch).available, 20, "IP spent on a removed power stays spent");
});

// ── The Werewolf to 0414 (crb-v4-sync P3, Decisions 195–197) ─────────
function werewolf(origin, { base = 6 } = {}) {
  const ch = subject({ base, bod: base });
  ch.identity.archetype = "werewolf";
  ch.archetypeChoices.specialization = origin ? [origin] : [];
  ch.progression.ip.earned = 1000;
  return ch;
}
const WWD = () => D.archetypes.find(a => a.id === "werewolf");

test("a Werewolf of each Origin holds the Innate five granted, and its Origin's powers once a Base Power places one, and raises them at rank × 20 past the book's 3 (Decisions 196, 215)", () => {
  const innate = WWD().powers.filter(p => !p.origin).map(p => p.id);
  assert.equal(innate.length, 5);
  for (const o of WWD().specialization.options) {
    const ch = werewolf(o.id), own = WWD().powers.filter(p => p.origin === o.id).map(p => p.id);
    assert.equal(own.length, 6, `${o.name} has ${own.length} powers`);
    same(Engine.powerRanks(ch).filter(p => !p.learn).map(p => `${p.id}:${p.kind}:${p.rank}`), innate.map(id => `${id}:archetype:1`), `${o.name} holds more than the Innate five before a Base Power`);
    same(Engine.basePowerState(ch).rows.map(r => r.id), own, `${o.name}'s Base Powers don't buy exactly its own powers`);
    assert.ok(Engine.placeBasePower(ch, own[0], 1).ok);
    same(Engine.archetypeContent(ch).powers.map(p => p.id), [...innate, own[0]], `${o.name}'s Character tab lists other powers`);
  }
  same(Engine.powerRanks(werewolf(null)).filter(p => !p.learn).map(p => p.id), innate, "a Werewolf with no Origin yet holds an Origin's powers");

  const ch = werewolf("trueborn"), P = D.ip.powerIncreaseCost;
  assert.ok(Engine.placeBasePower(ch, "apex-fury", 1).ok);
  for (const r of [1, 2, 3]) {
    const c = Engine.ipCost(ch, "power", "apex-fury");
    same([c.from, c.to, c.cost], [r, r + 1, P.perRank * r]);
    assert.ok(Engine.spendIP(ch, "power", "apex-fury").ok);
  }
  same([rankOf(ch, "apex-fury").rank, rankOf(ch, "apex-fury").maxRank, ch.progression.powerIpe["apex-fury"]], [4, 3, 3],
    "VQ14: the book's max 3 binds creation only, so IP takes a power past it");
  same(Engine.versionCheck(ch).filter(x => /power/i.test(x)), []);
  ch.progression.powerIpe["apex-fury"] = D.ip.rankCap - 1;
  assert.match(Engine.ipCost(ch, "power", "apex-fury").why || "", /Rank cap 10/, "play doesn't stop at IPE's 10");

  // An Origin's power is its own: a Wildblood can't raise a Trueborn's.
  assert.equal(Engine.ipCost(werewolf("wildblood"), "power", "apex-fury").ok, false);
});

test("the Werewolf's vulnerabilities: EMP is the Forge Fang's alone, and Resilient Spirit is gone (VQ10, Decision 196)", () => {
  same(Engine.archetypeContent(werewolf("trueborn")).vulnerabilities.map(v => v.id), ["silver", "feral-mind", "call-of-the-wild"]);
  same(Engine.archetypeContent(werewolf("forge-fang")).vulnerabilities.map(v => v.id), ["silver", "feral-mind", "call-of-the-wild", "emp"]);
  const tb = werewolf("trueborn");
  same([Engine.naturalArmor(tb).conditional.length, Engine.naturalArmor(tb).total], [0, 0], "a Trueborn still has a moon's Natural Armor");
  for (const o of WWD().specialization.options) for (const k of ["transformation", "additionalPowers", "grants"])
    assert.equal(o[k], undefined, `${o.name} still carries ${k}`);
});

test("Werewolf form lifts REF, MOB and BOD in skills, Health and weapon damage, but not WILL, TOL, prices or caps (Decision 195)", () => {
  const ch = werewolf("trueborn", { base: 8 });
  const hp0 = Engine.health(ch), der0 = Engine.derived(ch), melee0 = Engine.skillLine(ch, "melee").checkBonus;
  const ip0 = Engine.ipCost(ch, "stat", "BOD").cost, tech = D.skills.find(s => s.primaryStat === "TECH").id;
  assert.equal(Engine.formState(ch), null, "a Werewolf starts shifted");
  assert.equal(Engine.skillLine(ch, tech).barred, null);
  assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok);
  const t = Engine.statTable(ch);
  same([t.BOD.value, t.REF.value, t.MOB.value, t.INT.value, t.BOD.form], [12, 10, 10, 8, 4]);
  same(Engine.baseStatTable(ch).BOD.value, 8, "the stored BOD moved");
  same(Engine.statValue(ch, "BOD"), 8);
  const hp = Engine.health(ch);
  same([hp0.levels, hp0.hpPer, hp.levels, hp.hpPer], [8, 5, 10, 7], "Health Levels don't read the shifted BOD");
  same(Engine.derived(ch), der0, "WILL or TOL moved with the shift");
  assert.equal(Engine.ipCost(ch, "stat", "BOD").cost, ip0, "shifting changed what IP costs");
  assert.equal(Engine.skillLine(ch, "melee").checkBonus, melee0 + 2, "Melee doesn't read the shifted REF");
  assert.equal(Engine.skillLine(ch, tech).barred, "Feral Mind", "a TECH skill isn't barred while shifted");
  const w = Engine.formView(ch).weapons;
  same(w.map(x => [x.name, x.damage, x.damageFormula, x.attack]), [["Claws", 20, "BOD+8", melee0 + 2], ["Fangs", 22, "BOD+10", melee0 + 2]]);
  assert.equal(Engine.statReading(ch, "BOD").value, 12, "the stat tip reads the stored value while shifted");
  assert.ok(Engine.setToggle(ch, "form", "Human").ok);
  same([Engine.statTable(ch).BOD.value, Engine.formView(ch)], [8, null]);
  same([ch.trackers.damage, ch.trackers.witheringDamage], [0, 0], "a Trueborn's shift cost Health");
  assert.equal(Engine.setToggle(ch, "form", "Wolfish").ok, false);
  assert.equal(Engine.setToggle(subject(), "form", "Werewolf").ok, false, "an Arcanist shifted");
});

test("a Forge Fang's shift spends 1 HL of the form it enters, as Withering, one Undo takes it back, and half its HL in Withering ends the form (Decision 195)", () => {
  const ch = werewolf("forge-fang", { base: 8 });
  const view = Engine.toggleView(ch, Engine.archPanels(ch).find(p => p.id === "form"));
  same(view.map(o => [o.name, o.on, o.cost && o.cost.hp]), [["Human", true, null], ["Werewolf", false, 7]], "the shift's price isn't the shifted HL");
  const before = JSON.parse(JSON.stringify(ch));
  same(Engine.setToggle(ch, "form", "Werewolf").cost, { hl: 1, hp: 7, withering: true, category: "Withering" });
  Engine.recordAction(ch, "loadout", "Form: Werewolf", before);
  same([ch.trackers.damage, ch.trackers.witheringDamage, Engine.hlState(ch).emptied], [7, 7, 1], "1 HL isn't one Health Level gone");
  same(Engine.setToggle(ch, "form", "Werewolf").cost, null, "pressing the form you're in cost again");
  same(Engine.setToggle(ch, "form", "Human").cost, null, "shifting back cost Health");
  ch.panelData.form = "Werewolf";
  assert.ok(Engine.undoLastAction(ch).ok);
  same([ch.trackers.damage, ch.trackers.witheringDamage, ch.panelData.form || null], [0, 0, null], "one Undo didn't take back the shift and its cost");

  Engine.setToggle(ch, "form", "Werewolf");
  assert.equal(Engine.formView(ch).ended, false);
  ch.trackers.witheringDamage = ch.trackers.damage = Engine.health(ch).total / 2;
  assert.equal(Engine.formView(ch).ended, true, "half the HL in Withering didn't end the form");
  ch.trackers.witheringDamage = 0;
  assert.equal(Engine.formView(ch).ended, false, "ordinary damage ended the form");
});

test("Call of the Wild counts withdrawal steps 0 to 3 in the Origin's own words, and stops at 3 (Decision 196)", () => {
  for (const o of WWD().specialization.options) {
    const ch = werewolf(o.id), p = Engine.archPanels(ch).find(x => x.id === "call-of-the-wild");
    same([Engine.panelTracker(ch, p).need, Engine.panelTracker(ch, p).step], [o.withdrawal.need, ""]);
    for (const n of [1, 2, 3]) {
      assert.ok(Engine.adjustPanelTracker(ch, p.id, 1).ok);
      same([Engine.panelTracker(ch, p).count, Engine.panelTracker(ch, p).step], [n, o.withdrawal.steps[n - 1]], `${o.name} step ${n}`);
    }
    Engine.adjustPanelTracker(ch, p.id, 5);
    assert.equal(Engine.panelTracker(ch, p).count, 3, "withdrawal went past its last step");
    Engine.adjustPanelTracker(ch, p.id, -3);
    assert.equal(Engine.panelTracker(ch, p).count, 0, "meeting the Need doesn't reset it");
  }
  // A tracker with no steps still counts past its max, as before.
  const arc = subject(), tol = Engine.archPanels(arc).find(x => x.type === "tracker" && typeof x.max !== "number" || x.max === "TOL");
  if (tol) { Engine.adjustPanelTracker(arc, tol.id, 99); assert.equal(Engine.panelTracker(arc, tol).count, 99); }
});

test("a saved Werewolf's Stat Bonus becomes its Focus Stat bonus: a locked one keeps every stat, a draft gets back a point off its Focus Stats (Decision 197)", () => {
  const old = werewolf("trueborn");
  old.archetypeChoices.rolls = { statBonus: 3 };
  old.archetypeChoices.statBonusAllocation = { BOD: 2, COOL: 1 };
  const stats = Engine.statTable(old);
  const locked = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same([locked.archetypeChoices.rolls, locked.archetypeChoices.focusAllocation, locked.archetypeChoices.statBonusAllocation],
       [{ focusStatBonus: 3 }, { BOD: 2, COOL: 1 }, {}]);
  same(Engine.statTable(locked), stats, "a locked Werewolf's stats moved");
  same(Engine.migrate(JSON.parse(JSON.stringify(locked))).archetypeChoices, locked.archetypeChoices, "migrate() isn't idempotent");

  old.creation.locked = false;
  const draft = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same(draft.archetypeChoices.focusAllocation, { BOD: 2 });
  assert.ok(Engine.validate("archetype", draft).some(i => /1 Focus Stat bonus points? unallocated/.test(i.msg)), "the draft isn't told its point is back");
  // The rule is the scaling row's, not the Werewolf's: an archetype whose row
  // rolls no Focus Stat bonus keeps what it has.
  const pro = subject(); pro.identity.archetype = "professional";
  pro.archetypeChoices.rolls = { statBonus: 2 }; pro.archetypeChoices.statBonusAllocation = { INT: 2 };
  same(Engine.migrate(JSON.parse(JSON.stringify(pro))).archetypeChoices.statBonusAllocation, { INT: 2 });
});

test("schema 0.16: an older file gets an empty write-in, and a file's own is kept only as text", () => {
  const old = Engine.newCharacter();
  old.meta.schemaVersion = "0.15";
  delete old.archetypeChoices.writeIn; delete old.powers;
  const m = Engine.migrate(old);
  same(m.archetypeChoices.writeIn, Engine.newCharacter().archetypeChoices.writeIn);
  same(m.powers, []);

  const h = Engine.newCharacter();
  h.archetypeChoices.writeIn = { name: 7, description: { a: 1 }, classification: ["mortal"], classificationText: null,
    mechanics: ["sfr", 3, "sfr", null], traits: [{ name: "Glamour", description: "x", extra: "<b>" }, null, "t"],
    vulnerabilities: "iron", stray: "dropped" };
  h.powers = [{ name: "A" }, { id: "pw-x", name: "B" }, { id: "pw-x", name: "C", effect: 4 }, null, "D", [1]];
  const w = Engine.migrate(h);
  same(w.archetypeChoices.writeIn, { name: "", description: null, classification: null, classificationText: "",
    mechanics: ["sfr"], pools: [], traits: [{ name: "Glamour", description: "x" }], vulnerabilities: [] });
  same(w.powers.map(p => [p.name, p.effect, p.custom]), [["A", "", true], ["B", "", true], ["C", "", true]]);
  const ids = w.powers.map(p => p.id);
  assert.equal(new Set(ids).size, 3, `power ids collide: ${ids}`);
  assert.equal(ids[1], "pw-x", "the first holder of an id keeps it");
  assert.ok(ids.every(id => /^pw-/.test(id)));
  same(Engine.migrate(JSON.parse(JSON.stringify(w))), w, "migrate() isn't stable on its own output");
});

test("newPower gives the wizard a blank row; a nameless row with words warns, an empty one doesn't", () => {
  const ch = writtenIn();
  const r = Engine.newPower(ch);
  assert.ok(r.ok && ch.powers.length === 1 && ch.powers[0].name === "");
  assert.equal(Engine.newPower(subject()).ok, false, "an archetype with no powers panel");
  const warns = () => Engine.validate("archetype", ch).filter(i => /no name/.test(i.msg)).map(i => i.level);
  same(warns(), [], "an empty row is just unused");
  ch.powers[0].effect = "Unseen for a round.";
  ch.archetypeChoices.writeIn.traits = [{ name: "", description: "Glamour" }, { name: "", description: "Thorns" }];
  same(warns(), ["warn", "warn"]);
  assert.ok(Engine.validate("archetype", ch).some(i => i.msg.startsWith("2 traits")));
});

test("Decision 162: points left only warn on their step, block the lock while they can buy, and never trap a player whose last point fits nowhere", () => {
  const at = (ch, step) => Engine.validate(step, ch).filter(i => /Skill Points unspent|Stat Points unspent/.test(i.msg)).map(i => `${i.level}: ${i.msg}`);
  const ch = subject(); ch.creation.locked = false; ch.skills = {};
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base;
  const stats = Engine.statPool(ch).total - Engine.statSpent(ch), skills = Engine.skillPool(ch).total;
  assert.ok(stats > 0 && skills > 0, "the subject has no points left to test with");
  same(at(ch, "skills"), [`warn: ${skills} Skill Points unspent.`], "the Skills step blocked Continue on points left");
  same(at(ch, "stats"), [`warn: ${stats} Stat Points unspent.`], "the Stats step blocked Continue on points left");
  const review = at(ch, "review");
  assert.ok(review.includes(`error: ${skills} Skill Points unspent. Spend them before you lock.`), review.join(" | "));
  assert.ok(review.includes(`error: ${stats} Stat Points unspent. Spend them before you lock.`), review.join(" | "));

  // Nothing they can buy: every stat's next point costs more than is left, and every skill sits at its cap.
  const rc = D.statRules.raiseCost, pl = D.powerLevels.find(p => p.id === ch.creation.powerLevel), cap = pl.maxSkillRank;
  try {
    D.statRules.raiseCost = Object.fromEntries(Object.keys(rc).map(k => [k, 999]));
    pl.maxSkillRank = 0;
    assert.equal(Engine.spendable(ch, "stats"), false);
    assert.equal(Engine.spendable(ch, "skills"), false);
    same(at(ch, "review").map(x => x.split(":")[0]), ["warn", "warn"], "a point that can buy nothing blocked the lock");
    assert.ok(at(ch, "review").every(x => /and nothing left they can buy\.$/.test(x)));
  } finally { D.statRules.raiseCost = rc; pl.maxSkillRank = cap; }
  assert.equal(Engine.spendable(ch, "nonsense"), false);
});

// ── CRANK reputation (Decision 169) ───────────────────────────────────
test("CRANK: a new character has rep 0, and a rep and its ledger survive a migrate round trip", () => {
  const ch = Engine.newCharacter();
  assert.deepEqual(JSON.parse(JSON.stringify(ch.trackers.crank)), { rep: 0, ledger: [] });
  assert.equal(Object.keys(ch.trackers.crank).includes("tier"), false, "the tier is derived, never stored");
  Engine.addCrankRep(ch, 7, "a long week");
  const back = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  assert.equal(back.trackers.crank.rep, 7);
  assert.equal(back.trackers.crank.ledger[0].note, "a long week");
});

test("CRANK: a schema-0.16 character with no tracker migrates to rep 0", () => {
  const old = JSON.parse(JSON.stringify(Engine.newCharacter()));
  delete old.trackers.crank; old.meta.schemaVersion = "0.16";
  const m = Engine.migrate(old);
  assert.deepEqual(JSON.parse(JSON.stringify(m.trackers.crank)), { rep: 0, ledger: [] });
  assert.equal(m.meta.schemaVersion, "0.37");
});

test("CRANK: crankState reads the tier at every boundary", () => {
  const at = rep => { const c = Engine.newCharacter(); c.trackers.crank.rep = rep; return Engine.crankState(c); };
  const want = [[-2,"novice","competent",7], [0,"novice","competent",5], [4,"novice","competent",1],
    [5,"competent","skilled",7], [11,"competent","skilled",1], [12,"skilled","expert",8], [19,"skilled","expert",1],
    [20,"expert","legendary",10], [29,"expert","legendary",1], [30,"legendary",null,null], [100,"legendary",null,null]];
  for (const [rep, tier, next, toNext] of want){
    const s = at(rep);
    assert.deepEqual([s.rep, s.tier.id, s.next && s.next.id, s.toNext], [rep, tier, next, toNext], `rep ${rep}`);
  }
  assert.equal(at(-2).below, true);
  assert.equal(at(0).below, false);
  assert.equal("unsettled" in at(-2), false, "F37 is closed (Decision 296): nothing is unsettled any more");
  assert.equal(Engine.crankState(null).tier.id, "novice");
});

test("CRANK: addCrankRep writes a ledger line for +1 and -2, and refuses nothing-amounts", () => {
  const ch = Engine.newCharacter();
  const r = D.resources.crank;
  assert.deepEqual([Engine.addCrankRep(ch, r.jobDone, "job").ok, Engine.addCrankRep(ch, r.jobWalkedOut, "").ok], [true, true]);
  assert.equal(ch.trackers.crank.rep, 0, "rep 1 walked out stops at 0 (Decision 296)");
  assert.deepEqual([...ch.trackers.crank.ledger.map(e => e.amount)], [1, -1], "the ledger records what was applied");
  for (const bad of [0, "x", NaN]){
    assert.equal(Engine.addCrankRep(ch, bad, "").ok, false);
  }
  assert.equal(ch.trackers.crank.ledger.length, 2);
});

test("CRANK: crankPayText joins the sign and the range, and a top tier has no cap", () => {
  const t = D.resources.crank.tiers;
  assert.equal(Engine.crankPayText(t[0]), "Ç50–200");
  assert.equal(Engine.crankPayText(t[4]), "Ç10,000+");
  assert.equal(Engine.crankPayText(null), "");
});

test("CRANK: the data's tiers are ascending by rep with unique ids", () => {
  const t = D.resources.crank.tiers;
  assert.ok(t.length > 0);
  for (let i = 1; i < t.length; i++) assert.ok(t[i].rep > t[i-1].rep, `${t[i].id} is not above ${t[i-1].id}`);
  assert.equal(new Set(t.map(x => x.id)).size, t.length);
});

// ── Tables (Decisions 170–173) ────────────────────────────────────────
test("the code guards read every engine and UI script, gm.js included (Decision 172)", () => {
  assert.ok(CODE_FILES.includes("src/ui/gm.js"), CODE_FILES.join(", "));
  assert.ok(CODE_FILES.includes("src/engine/engine.js") && CODE_FILES.includes("src/ui/app.js"));
  assert.ok(!CODE_FILES.some(f => f.includes("theme-init")));
});

test("newTable stamps kind, a TBL- id, the name, schema 0.11, no notes, cast or interactions", () => {
  const t = Engine.newTable("Tuesday");
  assert.equal(t.meta.kind, "shadows-table");
  assert.ok(Engine.isTableId(t.meta.id), t.meta.id);
  assert.equal(t.meta.name, "Tuesday");
  assert.equal(t.meta.tableSchemaVersion, "0.23");
  assert.equal(t.notes.length, 0);
  assert.equal(JSON.stringify(t.cast), "[]");
  assert.equal(JSON.stringify(t.interactions), "[]");
  for (const k of ["created", "updated"]) assert.ok(Number.isFinite(Date.parse(t.meta[k])));
  assert.notEqual(Engine.newTable().meta.id, Engine.newTable().meta.id);
  assert.equal(Engine.newTable().meta.name, "");
});

test("fileKind tells a table from a character from anything else", () => {
  assert.equal(Engine.fileKind(Engine.newCharacter()), "character");
  assert.equal(Engine.fileKind({}), "character");
  assert.equal(Engine.fileKind(Engine.newTable()), "table");
  assert.equal(Engine.fileKind({ meta: { kind: "shadows-pack" } }), "pack");
  assert.equal(Engine.fileKind({ meta: { kind: "shadows-other" } }), "unknown");
  for (const v of [null, 5, "x", [], undefined]) assert.equal(Engine.fileKind(v), "unknown", String(v));
});

test("migrateTable keeps a real table whole, and is idempotent", () => {
  const t = Engine.newTable("Keep");
  Engine.addTableNote(t, { title: "A", text: "one" });
  Engine.addTableNote(t, { title: "B", text: "two" });
  const m = Engine.migrateTable(t);
  assert.deepEqual(JSON.parse(JSON.stringify(m)), JSON.parse(JSON.stringify(t)));
  assert.notEqual(m, t);
  assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m));
  assert.equal(Engine.fileKind(m), "table");
});

test("migrateTable is total and typed over junk", () => {
  const junk = [null, 5, "x", [], {}, { meta: 5 }, { meta: { id: "TAG-0000-0000-0000" } }, { notes: "x" },
    { notes: [null, 5, "x", {}, { title: 5, text: {} }] }, { meta: { tableSchemaVersion: 9 } }];
  for (const j of junk) {
    const m = Engine.migrateTable(j);
    assert.ok(Engine.isTableId(m.meta.id), JSON.stringify(j));
    assert.equal(m.meta.kind, "shadows-table");
    assert.equal(typeof m.meta.name, "string");
    assert.ok(Array.isArray(m.notes));
    const ids = new Set();
    for (const n of m.notes) {
      assert.equal(typeof n.title, "string"); assert.equal(typeof n.text, "string");
      assert.match(n.id, /^N-[0-9A-HJKMNP-TV-Z]{8}$/); ids.add(n.id);
    }
    assert.equal(ids.size, m.notes.length);
    assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m), "idempotent");
    assert.equal(Engine.tableCheck(m).length, 0);
  }
});

test("migrateTable keeps a valid id and replaces anything else; duplicate note ids split", () => {
  const good = Engine.newTable().meta.id;
  assert.equal(Engine.migrateTable({ meta: { id: good } }).meta.id, good);
  for (const bad of ["TAG-0000-0000-0000", "", "TBL-0000", 42, null]) {
    const id = Engine.migrateTable({ meta: { id: bad } }).meta.id;
    assert.ok(Engine.isTableId(id) && id !== bad, String(bad));
  }
  const m = Engine.migrateTable({ notes: [{ id: "N-ABCDEFGH" }, { id: "N-ABCDEFGH" }] });
  assert.equal(m.notes[0].id, "N-ABCDEFGH");
  assert.notEqual(m.notes[1].id, "N-ABCDEFGH");
});

test("migrateTable invents no timestamps (Decision 63)", () => {
  const m = Engine.migrateTable({ meta: { created: "yesterday", updated: 5 }, notes: [{ created: "soon" }] });
  assert.equal(m.meta.created, null); assert.equal(m.meta.updated, null); assert.equal(m.notes[0].created, null);
  const k = Engine.migrateTable({ meta: { created: "2026-10-05T10:00:00.000Z" } });
  assert.equal(k.meta.created, "2026-10-05T10:00:00.000Z");
});

test("a newer table schema stamp is kept and reported; an older or unreadable one reads 0.11", () => {
  const n = Engine.migrateTable({ meta: { tableSchemaVersion: "9.0" } });
  assert.equal(n.meta.tableSchemaVersion, "9.0");
  assert.equal(Engine.tableCheck(n).length, 1);
  assert.equal(Engine.migrateTable(n).meta.tableSchemaVersion, "9.0");
  for (const v of ["0.7", "0.6", "0.5", "0.4", "0.2", "0.1", "0.0", "junk", undefined]) {
    const m = Engine.migrateTable({ meta: { tableSchemaVersion: v } });
    assert.equal(m.meta.tableSchemaVersion, "0.23", String(v));
    assert.equal(Engine.tableCheck(m).length, 0);
  }
});

test("migrateTable keeps keys it doesn't know, and never reads them", () => {
  const m = Engine.migrateTable({ future: 2, meta: { future: 1 }, notes: [{ extra: true }] });
  assert.equal(m.future, 2);
  assert.equal(m.meta.future, 1);
  assert.equal(m.notes[0].extra, true);
});

test("a __proto__ key in a table file pollutes nothing (Decision 124)", () => {
  const m = Engine.migrateTable(JSON.parse('{"__proto__":{"pwn":1},"meta":{"__proto__":{"pwn":1}},"notes":[{"__proto__":{"pwn":1}}]}'));
  assert.equal(({}).pwn, undefined);
  assert.equal(m.pwn, undefined); assert.equal(m.meta.pwn, undefined); assert.equal(m.notes[0].pwn, undefined);
});

test("table notes: add, edit, remove stamp updated, coerce text, and refuse an unknown id", () => {
  const t = Engine.newTable("N");
  t.meta.updated = "2000-01-01T00:00:00.000Z";
  const a = Engine.addTableNote(t, { title: "T", text: 7 });
  assert.ok(a.ok); assert.equal(t.notes[0].id, a.id); assert.equal(t.notes[0].text, "");
  assert.ok(t.meta.updated > "2001");
  t.meta.updated = "2000-01-01T00:00:00.000Z";
  assert.ok(Engine.editTableNote(t, a.id, { title: "U", text: { x: 1 } }).ok);
  assert.equal(t.notes[0].title, "U"); assert.equal(t.notes[0].text, "");
  assert.ok(t.meta.updated > "2001");
  assert.equal(JSON.stringify(Engine.editTableNote(t, "N-NOPE0000", { title: "x" })), JSON.stringify({ ok: false, why: "No such note." }));
  t.meta.updated = "2000-01-01T00:00:00.000Z";
  assert.ok(Engine.removeTableNote(t, a.id).ok);
  assert.equal(t.notes.length, 0); assert.ok(t.meta.updated > "2001");
  assert.equal(JSON.stringify(Engine.removeTableNote(t, a.id)), JSON.stringify({ ok: false, why: "No such note." }));
});

// ── The cast (Decisions 174–176) ──────────────────────────────────────
// A synthetic NPC only: Dez, a courier. Nothing here is the Codex's.
const STAT_IDS = D.stats.map(s => s.id);
const AUTHORED = D.derived.filter(d => d.type === "sumOfModifiers");
const dez = (over = {}) => {
  const stats = {}; for (const id of STAT_IDS) stats[id] = 5;
  return { stats, authored: {}, skills: [], armor: [], gear: [], traits: [], ...over };
};
const plain = x => JSON.parse(JSON.stringify(x));
const eq = (a, b, m) => assert.deepEqual(plain(a), plain(b), m);

test("a 0.1 table migrates to 0.4 with an empty cast and its notes untouched", () => {
  const old = Engine.newTable("Old");
  Engine.addTableNote(old, { title: "A", text: "one" });
  Engine.addTableNote(old, { title: "B", text: "two" });
  old.meta.tableSchemaVersion = "0.1"; delete old.cast;
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.cast, []); eq(m.interactions, []);
  assert.equal(JSON.stringify(m.notes), JSON.stringify(old.notes));
  assert.equal(Engine.tableCheck(m).length, 0);
});

test("a newer table keeps its stamp and its cast, coerced, and tableCheck reports it", () => {
  const m = Engine.migrateTable({ meta: { tableSchemaVersion: "9.0" }, cast: [{ name: 5, tier: "2" }] });
  assert.equal(m.meta.tableSchemaVersion, "9.0");
  assert.equal(m.cast.length, 1); assert.equal(m.cast[0].name, ""); assert.equal(m.cast[0].tier, 2);
  assert.equal(Engine.tableCheck(m).length, 1);
});

test("migrateTable is total and typed over cast junk, and idempotent", () => {
  eq(Engine.migrateTable({ cast: "x" }).cast, []);
  const m = Engine.migrateTable({ cast: [null, 5, "x", {},
    { name: 5, npcRoles: "Fixer", tier: "3", status: "zombie", block: "x" },
    { block: { stats: { BOD: "6", REF: 6.5, MOB: {} }, skills: [null, { name: 5, total: "7", skill: "not-a-skill" }],
               armor: [5, "Vest"], traits: [{}] } }] });
  assert.equal(m.cast.length, 3);
  for (const n of m.cast) {
    for (const k of ["name", "flavor", "description", "origin", "enemyRole", "motivation", "resources", "line", "ifPushed", "gmNote"]) assert.equal(typeof n[k], "string", k);
    assert.match(n.id, /^C-[0-9A-HJKMNP-TV-Z]{8}$/);
    assert.equal(n.status, "alive");
  }
  const a = m.cast[1];
  assert.equal(a.name, ""); eq(a.npcRoles, ["Fixer"]); assert.equal(a.tier, 3); assert.equal(a.block, null);
  const b = m.cast[2].block;
  assert.equal(b.stats.BOD, 6); assert.equal(b.stats.REF, null); assert.equal(b.stats.MOB, null);
  assert.equal(b.skills.length, 1);
  eq(plain(b.skills[0]), { name: "", total: 7, skill: null });
  eq(b.armor, ["Vest"]);
  eq(plain(b.traits), [{ name: "", text: "" }]);
  assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m));
});

test("a tier is a whole number from 1, or nothing", () => {
  for (const [v, want] of [["3", 3], [3, 3], [1, 1], [0, null], [-1, null], [2.5, null], ["x", null], ["", null], [null, null], [{}, null]])
    assert.equal(Engine.migrateTable({ cast: [{ tier: v }] }).cast[0].tier, want, JSON.stringify(v));
});

test("a skill row keeps its data id when it is one", () => {
  const id = D.skills[0].id;
  const m = Engine.migrateTable({ cast: [{ block: { skills: [{ name: "x", skill: id }] } }] });
  assert.equal(m.cast[0].block.skills[0].skill, id);
});

test("two members sharing an id: the first keeps it; a TAG- id is replaced", () => {
  const m = Engine.migrateTable({ cast: [{ id: "C-ABCDEFGH" }, { id: "C-ABCDEFGH" }, { id: "TAG-0000-0000-0000" }] });
  assert.equal(m.cast[0].id, "C-ABCDEFGH");
  assert.notEqual(m.cast[1].id, "C-ABCDEFGH");
  assert.match(m.cast[2].id, /^C-/);
  assert.equal(new Set(m.cast.map(n => n.id)).size, 3);
});

test("a cast member keeps keys it doesn't know, in a block and in stats", () => {
  const m = Engine.migrateTable({ cast: [{ future: 1, block: { extra: 2, stats: { LUCKY: 3 } } }] });
  assert.equal(m.cast[0].future, 1); assert.equal(m.cast[0].block.extra, 2); assert.equal(m.cast[0].block.stats.LUCKY, 3);
});

test("a __proto__ key at the cast, member, block and stats levels pollutes nothing", () => {
  const m = Engine.migrateTable(JSON.parse('{"cast":[{"__proto__":{"pwn":1},"block":{"__proto__":{"pwn":1},"stats":{"__proto__":{"pwn":1}},"authored":{"__proto__":{"pwn":1}},"skills":[{"__proto__":{"pwn":1}}]}}],"__proto__":{"pwn":1}}'));
  assert.equal(({}).pwn, undefined);
  const n = m.cast[0];
  assert.equal(n.pwn, undefined); assert.equal(n.block.pwn, undefined); assert.equal(n.block.stats.pwn, undefined);
  assert.equal(n.block.skills[0].pwn, undefined);
});

test("Engine.npc: Health from BOD by the players' rule, past 10 included", () => {
  const hl = D.resources.healthLevels;
  const at = bod => Engine.npc(dez({ stats: { ...dez().stats, BOD: bod } })).health;
  eq(at(6), { levels: 6, hpPer: hl.hpPerLevel, total: 6 * hl.hpPerLevel });
  eq(at(12), { levels: hl.maxLevels, hpPer: hl.hpPerLevel + 2, total: hl.maxLevels * (hl.hpPerLevel + 2) });
  assert.equal(at(null), null);
});

test("Engine.npc: Health agrees with health() for a character of the same BOD", () => {
  const ch = Engine.newCharacter();
  for (const bod of [4, 7, 12]) {
    ch.stats.BOD.base = bod;
    const want = Engine.health(ch);
    const got = Engine.npc(dez({ stats: { ...dez().stats, BOD: Engine.statValue(ch, "BOD") } })).health;
    assert.equal(got.levels, want.levels, String(bod)); assert.equal(got.hpPer, want.hpPer, String(bod));
  }
});

test("Engine.npc: each stat's mod is statMod; ids come from the data", () => {
  const n = Engine.npc(dez());
  eq(Object.keys(n.stats), STAT_IDS);
  for (const id of STAT_IDS) assert.equal(n.stats[id].mod, Engine.statMod(5), id);
  const blank = Engine.npc(dez({ stats: {} }));
  for (const id of STAT_IDS) { assert.equal(blank.stats[id].value, null); assert.ok(blank.blanks.includes(id), id); }
});

test("Engine.npc: an authored stat reads as stored, with the formula's value beside it", () => {
  assert.ok(AUTHORED.length > 0);
  for (const d of AUTHORED) {
    const stats = dez().stats;
    const want = Math.max(d.floor ?? -Infinity, d.base + d.inputs.reduce((s, id) => s + Engine.statMod(stats[id]), 0));
    const n = Engine.npc(dez({ authored: { [d.id]: want + 2 } }));
    assert.equal(n.authored[d.id].value, want + 2);
    assert.equal(n.authored[d.id].formula, want);
    assert.equal(Engine.npc(dez({ stats: { ...stats, [d.inputs[0]]: null } })).authored[d.id].formula, null, d.id);
  }
});

test("Engine.npc is total", () => {
  for (const v of [null, undefined, "x", 5, [], {}, { stats: 5 }, { stats: { BOD: "6" } }, { skills: "x" }]) {
    const n = Engine.npc(v);
    eq(Object.keys(n.stats), STAT_IDS);
    assert.ok(Array.isArray(n.blanks));
  }
  assert.equal(Engine.npc({ stats: { BOD: "6" } }).health.levels, 6);
  const cyc = {}; cyc.self = cyc; assert.doesNotThrow(() => Engine.npc(cyc));
});

test("constraint 7: a block stores no Health, HP, bonus or formula", () => {
  const t = Engine.newTable("T");
  const { id } = Engine.addCastMember(t, { name: "Dez" });
  Engine.setCastBlock(t, id, dez({ authored: { TOL: 1 } }));
  Engine.npc(t.cast[0].block);
  const text = JSON.stringify(Engine.migrateTable(t));
  for (const k of ["health", "hp", "levels", "hpPer", "mod", "formula"]) assert.ok(!new RegExp('"' + k + '"', "i").test(text), k);
  eq(Object.keys(t.cast[0].block).sort(), ["armor", "authored", "gear", "skills", "stats", "traits"]);
});

test("cast: add, edit, set a block, remove stamp updated, coerce, and refuse an unknown id", () => {
  const t = Engine.newTable("C");
  const old = "2000-01-01T00:00:00.000Z";
  t.meta.updated = old;
  const a = Engine.addCastMember(t, { name: "Dez", line: "runs the café" });
  assert.ok(a.ok); assert.equal(t.cast[0].id, a.id); assert.equal(t.cast[0].flavor, "runs the café"); assert.equal(t.cast[0].line, "");
  assert.equal(t.cast[0].status, "alive"); assert.equal(t.cast[0].block, null);
  assert.ok(t.meta.updated > "2001");
  const b = Engine.addCastMember(t, { name: 7 });
  assert.equal(t.cast[0].id, b.id, "newest first"); assert.equal(t.cast[0].name, "");
  t.meta.updated = old; t.cast[1].updated = old;
  assert.ok(Engine.editCastMember(t, a.id, { name: "Dez R", npcRoles: "Fixer", tier: "4", status: "gone", origin: {} }).ok);
  const n = t.cast[1];
  assert.equal(n.name, "Dez R"); eq(n.npcRoles, ["Fixer"]); assert.equal(n.tier, 4); assert.equal(n.status, "gone"); assert.equal(n.origin, "");
  assert.ok(n.updated > "2001" && t.meta.updated > "2001");
  assert.ok(Engine.editCastMember(t, a.id, { status: "zombie", tier: 0 }).ok);
  assert.equal(n.status, "gone"); assert.equal(n.tier, null);
  t.meta.updated = old;
  assert.ok(Engine.setCastBlock(t, a.id, { stats: { BOD: "6" } }).ok);
  assert.equal(n.block.stats.BOD, 6); assert.ok(t.meta.updated > "2001");
  assert.ok(Engine.setCastBlock(t, a.id, null).ok); assert.equal(n.block, null);
  const no = JSON.stringify({ ok: false, why: "No such cast member." });
  for (const f of [() => Engine.editCastMember(t, "C-NOPE0000", {}), () => Engine.setCastBlock(t, "C-NOPE0000", null), () => Engine.removeCastMember(t, "C-NOPE0000")])
    assert.equal(JSON.stringify(f()), no);
  t.meta.updated = old;
  assert.ok(Engine.removeCastMember(t, a.id).ok);
  assert.equal(t.cast.length, 1); assert.ok(t.meta.updated > "2001");
});

test("castFilter: q over name, line, origin and roles; status all or one", () => {
  const t = Engine.newTable("F");
  const mk = (f, e) => { const r = Engine.addCastMember(t, f); Engine.editCastMember(t, r.id, e); };
  mk({ name: "Dez", line: "a courier" }, { npcRoles: ["Fixer"], origin: "Born here" });
  mk({ name: "Moth" }, { status: "dead" });
  mk({ name: "Orla" }, { status: "gone" });
  const names = f => Engine.castFilter(t, f).map(n => n.name).sort().join();
  assert.equal(names({}), "Dez,Moth,Orla");
  assert.equal(names({ status: "all" }), "Dez,Moth,Orla");
  assert.equal(names({ status: "alive" }), "Dez");
  assert.equal(names({ status: "dead" }), "Moth");
  assert.equal(names({ status: "gone" }), "Orla");
  assert.equal(names({ q: "FIXER" }), "Dez");
  assert.equal(names({ q: "courier" }), "Dez");
  assert.equal(names({ q: "born" }), "Dez");
  assert.equal(names({ q: " mo " }), "Moth");
  assert.equal(names({ q: "mo", status: "alive" }), "");
  eq(Engine.castFilter(null, {}), []);
});

test("castFilter: In play is alive and missing, and the list is ordered alive, missing, gone, dead, each in cast order", () => {
  const t = Engine.newTable("O");
  // Added oldest first, so the cast reads (newest first): D2, G1, M1, A2, D1, A1, M2
  for (const [n, st] of [["M2", "missing"], ["A1", "alive"], ["D1", "dead"], ["A2", "alive"], ["M1", "missing"], ["G1", "gone"], ["D2", "dead"]]) {
    const r = Engine.addCastMember(t, { name: n }); Engine.editCastMember(t, r.id, { status: st });
  }
  const names = f => Engine.castFilter(t, f).map(n => n.name).join();
  assert.equal(names({ status: "inplay" }), "A2,A1,M1,M2");
  assert.equal(names({ status: "all" }), "A2,A1,M1,M2,G1,D2,D1");
  assert.equal(names({}), "A2,A1,M1,M2,G1,D2,D1");
  assert.equal(names({ status: "nonsense" }), "A2,A1,M1,M2,G1,D2,D1");
  assert.equal(names({ status: "dead" }), "D2,D1");
  assert.equal(names({ status: "inplay", q: "m" }), "M1,M2");
});

test("Engine.npc: a list of empty rows is still blank, and one real entry fills it", () => {
  const empty = Engine.npc({ armor: [" "], gear: [""], traits: [{ name: "", text: "" }], skills: [{ name: "", total: null, skill: null }] });
  for (const k of ["armor", "gear", "traits", "skills"]) assert.ok(empty.blanks.includes(k), k);
  const full = Engine.npc({ armor: ["", "Vest"], gear: ["Phone"], traits: [{ name: "", text: "Quick" }], skills: [{ name: "", total: 0, skill: null }] });
  for (const k of ["armor", "gear", "traits", "skills"]) assert.ok(!full.blanks.includes(k), k);
  assert.ok(!Engine.npc({ traits: [{ name: "Fast", text: "" }], skills: [{ name: "Streetwise", total: null }] }).blanks.includes("traits"));
});

test("roles are trimmed with no empties, on load and on edit, and that is idempotent", () => {
  const m = Engine.migrateTable({ cast: [{ npcRoles: ["Fixer", "", " Informant ", "  "] }] });
  eq(m.cast[0].npcRoles, ["Fixer", "Informant"]);
  eq(Engine.migrateTable(m).cast[0].npcRoles, ["Fixer", "Informant"]);
  const t = Engine.newTable("R"); const { id } = Engine.addCastMember(t, { name: "x" });
  Engine.editCastMember(t, id, { npcRoles: ["Fixer", "", " Informant "] });
  eq(t.cast[0].npcRoles, ["Fixer", "Informant"]);
});

// ── Interactions and affiliations (Decisions 177–179) ─────────────────
// Synthetic only: Dez and Ivo at the cast, Nyx and Rook as the crew.
const castWith = (...names) => {
  const t = Engine.newTable("I");
  const ids = names.map(n => Engine.addCastMember(t, { name: n }).id);
  return [t, ...ids];
};
const KINDS = ["shared", "learned", "helped", "wronged", "killed", "owes", "owed", "fought"];

test("a 0.2 table migrates to 0.3 with no interactions and no affiliations, and the rest is byte-identical", () => {
  const old = Engine.newTable("Two");
  Engine.addCastMember(old, { name: "Dez" }); Engine.addCastMember(old, { name: "Ivo" });
  Engine.addTableNote(old, { title: "A", text: "one" });
  delete old.interactions; old.meta.tableSchemaVersion = "0.2";
  for (const n of old.cast) delete n.affiliations;
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.interactions, []);
  for (const n of m.cast) eq(n.affiliations, []);
  const strip = t => { const c = plain(t); delete c.interactions; delete c.meta.tableSchemaVersion; for (const n of c.cast) { delete n.affiliations; delete n.from; } return JSON.stringify(c); };
  assert.equal(strip(m), strip(old));
  assert.equal(Engine.tableCheck(m).length, 0);
});

test("a newer table keeps its stamp and its interactions, and tableCheck says so", () => {
  const m = Engine.migrateTable({ meta: { tableSchemaVersion: "9.0" }, interactions: [{ kind: "shared", text: "x" }] });
  assert.equal(m.meta.tableSchemaVersion, "9.0");
  assert.equal(m.interactions.length, 1);
  assert.equal(Engine.tableCheck(m).length, 1);
});

test("interactions are typed over junk, kind null for an unknown one, links kept only if valid, and idempotent", () => {
  eq(Engine.migrateTable({ interactions: "x" }).interactions, []);
  const good = "C-ABCDEFGH";
  const m = Engine.migrateTable({ interactions: [null, 5, {},
    { kind: "zombie", cast: "C-1", crew: "Nyx", text: 5, date: "2026-02-30" },
    { cast: [null, { kind: "place", id: good }, { kind: "cast", id: "bad" }, { kind: "cast", id: good, name: 7 }], crew: [" Nyx ", "", 5] }] });
  assert.equal(m.interactions.length, 3);
  for (const x of m.interactions) {
    assert.match(x.id, /^I-[0-9A-HJKMNP-TV-Z]{8}$/);
    assert.equal(typeof x.text, "string");
  }
  const a = m.interactions[1];
  assert.equal(a.kind, null); eq(a.cast, []); eq(a.crew, ["Nyx"]); assert.equal(a.text, ""); assert.equal(a.date, null);
  const b = m.interactions[2];
  eq(b.cast, [{ kind: "cast", id: good }]); eq(b.crew, ["Nyx"]); assert.equal(b.kind, null);
  assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m));
  for (const [d, want] of [["2026-10-05", "2026-10-05"], ["2026-02-29", null], ["2028-02-29", "2028-02-29"], ["2026-13-01", null], ["10/05/2026", null], ["2026-10-5", null], [20261005, null]])
    assert.equal(Engine.migrateTable({ interactions: [{ date: d }] }).interactions[0].date, want, String(d));
  for (const k of KINDS) assert.equal(Engine.migrateTable({ interactions: [{ kind: k }] }).interactions[0].kind, k);
});

test("a link to a member who isn't in the cast is kept; a link's name survives; ids are unique", () => {
  const m = Engine.migrateTable({ cast: [{ id: "C-AAAAAAAA", name: "Dez" }], interactions: [
    { id: "I-AAAAAAAA", cast: [{ kind: "cast", id: "C-BBBBBBBB", name: "Moth" }] }, { id: "I-AAAAAAAA" }] });
  eq(m.interactions[0].cast, [{ kind: "cast", id: "C-BBBBBBBB", name: "Moth" }]);
  assert.notEqual(m.interactions[0].id, m.interactions[1].id);
  eq(Engine.linkName(m, m.interactions[0].cast[0]), { name: "Moth", gone: true });
});

test("affiliations are trimmed with no empties, a string is one, and that is idempotent", () => {
  eq(Engine.migrateTable({ cast: [{ affiliations: "Eclipse" }] }).cast[0].affiliations, ["Eclipse"]);
  const m = Engine.migrateTable({ cast: [{ affiliations: ["Eclipse", " "] }, { affiliations: 5 }] });
  eq(m.cast[0].affiliations, ["Eclipse"]); eq(m.cast[1].affiliations, []);
  assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m));
});

test("a __proto__ key at the interaction, link and crew levels pollutes nothing", () => {
  const raw = '{"interactions":[{"__proto__":{"pwn":1},"cast":[{"__proto__":{"pwn":1},"kind":"cast","id":"C-ABCDEFGH"}],"crew":["__proto__",{"__proto__":{"pwn":1}}]}]}';
  const m = Engine.migrateTable(JSON.parse(raw));
  assert.equal(({}).pwn, undefined);
  const x = m.interactions[0];
  assert.equal(x.pwn, undefined); assert.equal(x.cast[0].pwn, undefined);
  eq(x.crew, ["__proto__"]);
  assert.equal(Engine.crewView(m, {}).length, 1);
});

test("addInteraction: first in the list, refused with no kind and no text, links and a killed kind set the member dead", () => {
  const [t, dez, ivo] = castWith("Dez", "Ivo");
  const a = Engine.addInteraction(t, { kind: "shared", cast: [dez], crew: ["Nyx"], text: "the warehouse is a front", date: "2026-10-05" });
  assert.ok(a.ok); assert.match(a.id, /^I-/);
  const b = Engine.addInteraction(t, { kind: "learned", cast: [dez], crew: [" Nyx "], text: "", date: "nope" });
  assert.equal(t.interactions[0].id, b.id); assert.equal(t.interactions[1].id, a.id);
  eq(t.interactions[0].crew, ["Nyx"]); assert.equal(t.interactions[0].date, null);
  eq(t.interactions[1].cast, [{ kind: "cast", id: dez }]);
  for (const f of [{}, { text: "  " }, { kind: "zombie" }, null, 5])
    assert.equal(JSON.stringify(Engine.addInteraction(t, f)), JSON.stringify({ ok: false, why: "Say what happened." }));
  assert.equal(t.interactions.length, 2);
  assert.ok(Engine.addInteraction(t, { text: "no kind is fine" }).ok);
  assert.equal(t.cast.find(n => n.id === dez).status, "alive");
  const k = Engine.addInteraction(t, { kind: "killed", cast: [dez, "C-NOPE0000"], crew: ["Rook"] });
  assert.ok(k.ok);
  assert.equal(t.cast.find(n => n.id === dez).status, "dead");
  assert.equal(t.cast.find(n => n.id === ivo).status, "alive");
});

test("editInteraction: a change to killed sets dead, a change from killed leaves it, and an unknown id is refused", () => {
  const [t, dez] = castWith("Dez");
  const { id } = Engine.addInteraction(t, { kind: "shared", cast: [dez], text: "x" });
  assert.ok(Engine.editInteraction(t, id, { kind: "killed" }).ok);
  assert.equal(t.cast[0].status, "dead");
  Engine.editCastMember(t, dez, { status: "alive" });
  assert.ok(Engine.editInteraction(t, id, { text: "still killed", kind: "killed" }).ok);
  assert.equal(t.cast[0].status, "alive", "a line that was already killed doesn't kill again");
  Engine.editCastMember(t, dez, { status: "dead" });
  assert.ok(Engine.editInteraction(t, id, { kind: "helped" }).ok);
  assert.equal(t.cast[0].status, "dead");
  assert.ok(Engine.editInteraction(t, id, { crew: " ", text: 5, date: "2026-02-30", kind: "zombie" }).ok);
  const x = t.interactions[0];
  eq(x.crew, []); assert.equal(x.text, ""); assert.equal(x.date, null); assert.equal(x.kind, null);
  assert.equal(t.interactions.length, 1, "an emptied one stays");
  const no = JSON.stringify({ ok: false, why: "No such interaction." });
  assert.equal(JSON.stringify(Engine.editInteraction(t, "I-NOPE0000", {})), no);
  assert.ok(Engine.removeInteraction(t, id).ok);
  assert.equal(JSON.stringify(Engine.removeInteraction(t, id)), no);
  assert.equal(t.interactions.length, 0);
});

test("removeCastMember writes the name into every link to them; linkName reads live, gone with a name, and gone without", () => {
  const [t, dez, ivo] = castWith("Dez", "Ivo");
  Engine.addInteraction(t, { kind: "shared", cast: [dez, ivo], crew: ["Nyx"], text: "x" });
  eq(Engine.linkName(t, t.interactions[0].cast[0]), { name: "Dez", gone: false });
  assert.equal(t.interactions[0].cast[0].name, undefined, "a live link stores no name");
  assert.ok(Engine.removeCastMember(t, dez).ok);
  const [gone, live] = t.interactions[0].cast;
  assert.equal(gone.name, "Dez"); assert.equal(live.name, undefined);
  eq(Engine.linkName(t, gone), { name: "Dez", gone: true });
  eq(Engine.linkName(t, live), { name: "Ivo", gone: false });
  eq(Engine.linkName(t, { kind: "cast", id: "C-NOPE0000" }), { name: "Someone removed", gone: true });
  for (const v of [null, "x", 5, [], undefined, {}]) assert.doesNotThrow(() => Engine.linkName(t, v), String(v));
  eq(Engine.linkName(t, null), { name: "Someone removed", gone: true });
  assert.doesNotThrow(() => Engine.linkName(null, { id: "x" }));
  assert.equal(JSON.stringify(Engine.migrateTable(t).interactions[0].cast[0]), JSON.stringify(gone));
});

test("interactionsFor is newest first: the later day, then no day, then the later created", () => {
  const [t, dez, ivo] = castWith("Dez", "Ivo");
  const mk = (text, date, created, cast = [dez]) => { const r = Engine.addInteraction(t, { kind: "shared", cast, text, date }); t.interactions.find(x => x.id === r.id).created = created; };
  mk("old", "2026-10-01", "2026-10-01T10:00:00.000Z");
  mk("none", null, "2026-10-09T10:00:00.000Z");
  mk("new", "2026-10-05", "2026-10-05T08:00:00.000Z");
  mk("same-later", "2026-10-05", "2026-10-05T09:00:00.000Z");
  mk("other", "2026-10-06", "2026-10-06T09:00:00.000Z", [ivo]);
  assert.equal(Engine.interactionsFor(t, dez).map(x => x.text).join(), "same-later,new,old,none");
  assert.equal(Engine.interactionsFor(t, ivo).map(x => x.text).join(), "other");
  eq(Engine.interactionsFor(t, "C-NOPE0000"), []); eq(Engine.interactionsFor(null, dez), []);
});

test("crewView: Nyx, nyx and 'Nyx ' are one group shown as first spelled; A–Z; q reads text, crew and a gone member's name", () => {
  const [t, dez, ivo] = castWith("Dez", "Ivo");
  Engine.addInteraction(t, { kind: "shared", cast: [dez], crew: ["Nyx"], text: "one", date: "2026-10-01" });
  Engine.addInteraction(t, { kind: "learned", cast: [ivo], crew: ["NYX", "Rook"], text: "two", date: "2026-10-02" });
  Engine.addInteraction(t, { kind: "helped", cast: [ivo], crew: ["nYx "], text: "three", date: "2026-10-03" });
  Engine.addInteraction(t, { kind: "helped", cast: [ivo], crew: [], text: "nobody's" });
  const v = Engine.crewView(t, {});
  assert.equal(v.map(g => g.name).join(), "Nyx,Rook,", "the line with no crew is the last group");
  assert.equal(v[0].interactions.map(x => x.text).join(), "three,two,one");
  assert.equal(v[1].interactions.map(x => x.text).join(), "two");
  assert.equal(Engine.crewView(t, { q: "ROOK" }).map(g => g.name).join(), "Rook");
  assert.equal(Engine.crewView(t, { q: "one" }).map(g => g.name).join(), "Nyx");
  Engine.removeCastMember(t, dez);
  assert.equal(Engine.crewView(t, { q: "dez" })[0].interactions[0].text, "one");
  eq(Engine.crewView(null, {}), []); eq(Engine.crewView(t, { q: "zzz" }), []);
});

test("castFilter by affiliation is case folded, q reads affiliations, and castAffiliations is distinct and sorted", () => {
  const [t, a, b, c] = castWith("A", "B", "C");
  Engine.editCastMember(t, a, { affiliations: ["Eclipse", "Zed"] });
  Engine.editCastMember(t, b, { affiliations: [" eclipse "] });
  Engine.editCastMember(t, c, { affiliations: ["Anchor"] });
  eq(Engine.castAffiliations(t), ["Anchor", "Eclipse", "Zed"]);
  assert.equal(Engine.castFilter(t, { affiliation: "ECLIPSE" }).map(n => n.name).sort().join(), "A,B");
  assert.equal(Engine.castFilter(t, { affiliation: "" }).length, 3);
  assert.equal(Engine.castFilter(t, { affiliation: "nobody" }).length, 0);
  assert.equal(Engine.castFilter(t, { q: "anch" }).map(n => n.name).join(), "C");
  eq(Engine.castAffiliations(null), []);
});

test("castFilter with an affiliation chosen is still in CAST_ORDER, each group in cast order", () => {
  const t = Engine.newTable("O");
  for (const [n, st] of [["M2", "missing"], ["A1", "alive"], ["D1", "dead"], ["A2", "alive"], ["M1", "missing"], ["G1", "gone"]]) {
    const r = Engine.addCastMember(t, { name: n }); Engine.editCastMember(t, r.id, { status: st, affiliations: ["Eclipse"] });
  }
  assert.equal(t.cast.map(n => n.name).join(), "G1,M1,A2,D1,A1,M2", "insertion order isn't status order");
  assert.equal(Engine.castFilter(t, { affiliation: "eclipse", status: "all" }).map(n => n.name).join(), "A2,A1,M1,M2,G1,D1");
  assert.equal(Engine.castFilter(t, { affiliation: "eclipse", status: "inplay" }).map(n => n.name).join(), "A2,A1,M1,M2");
});

test("S8b review 1: crewView puts lines with no crew name in a last group named '', which q still reaches", () => {
  const [t, dez] = castWith("Dez");
  Engine.addInteraction(t, { kind: "shared", cast: [dez], crew: ["Nyx"], text: "named", date: "2026-10-01" });
  Engine.addInteraction(t, { kind: "learned", cast: [dez], crew: [], text: "nobody's", date: "2026-10-03" });
  Engine.addInteraction(t, { kind: "helped", cast: [dez], crew: ["Zed"], text: "last by name" });
  Engine.removeCastMember(t, dez);
  const v = Engine.crewView(t, {});
  assert.equal(v.map(g => g.name).join("|"), "Nyx|Zed|", "the nameless group isn't last");
  assert.equal(v[2].interactions.map(x => x.text).join(), "nobody's");
  assert.equal(Engine.crewView(t, { q: "nobody" }).map(g => g.name).join("|"), "");
  assert.equal(Engine.crewView(t, { q: "dez" }).map(g => g.name).join("|"), "Nyx|Zed|", "a gone member's name doesn't reach every group");
  assert.equal(Engine.crewView(t, { q: "dez" }).length, 3);
  assert.equal(Engine.crewView(t, { q: "zzz" }).length, 0);
});

// ── Packs (Decisions 180–182) ──────────────────────────────────────────────
import { syntheticPack, syntheticPack01, PACK_ID } from "./packfixture.mjs";

test("fileKind: a pack is 'pack'; a table, a character and junk are as they were", () => {
  assert.equal(Engine.fileKind(syntheticPack()), "pack");
  assert.equal(Engine.fileKind(Engine.newTable("T")), "table");
  assert.equal(Engine.fileKind(Engine.newCharacter()), "character");
  assert.equal(Engine.fileKind({ meta: { kind: "other" } }), "unknown");
  assert.equal(Engine.fileKind(null), "unknown");
});

test("migratePack over junk: every record coerced or dropped, ids the author's, idempotent", () => {
  const raw = syntheticPack();
  raw.entries.push(null, 5, {}, { id: "bad id!", name: "Bad" }, { id: "gull", name: "Dup of Gull" },
    { id: "odd", name: 7, origin: "nowhere", npcRoles: ["gatherer", "nope", 5], enemyRole: "nope", tier: "2", kind: "boss",
      block: { stats: { BOD: "x" } } },
    { id: "zero", tier: 0 });
  raw.groups[0].members.push({ entry: "ghost", count: 2 }, { entry: "wren", count: 0 }, null, 5);
  const m = Engine.migratePack(raw);
  eq(m.entries.map(e => e.id), ["wren", "gull", "moss", "odd", "zero"], "bad and repeated ids are dropped, not renamed");
  const odd = m.entries.find(e => e.id === "odd");
  assert.equal(odd.name, ""); assert.equal(odd.origin, null); assert.equal(odd.enemyRole, null);
  eq(odd.npcRoles, ["gatherer"]); assert.equal(odd.tier, 2); assert.equal(odd.kind, "threat");
  assert.equal(odd.block.stats.BOD, null, "a block goes through the cast's gate");
  assert.equal(m.entries.find(e => e.id === "zero").tier, null);
  assert.equal(m.entries.find(e => e.id === "gull").name, "Gull", "the first of a repeated id stays");
  eq(m.groups[0].members.map(x => [x.entry, x.count]), [["gull", 3], ["wren", 1], ["wren", 1]]);
  const j = Engine.migratePack({ meta: { id: "PK-bad" }, entries: "x", origins: [null, 5, {}], tiers: [{ id: "2" }, { id: 0 }, { id: "x" }, { id: 2 }] });
  assert.equal(j.meta.id, null); assert.equal(j.meta.kind, "shadows-pack");
  eq(j.entries, []); eq(j.origins, []);
  eq(j.tiers.map(t => t.id), [2], "a tier id is a whole number of 1 or more, and once");
  assert.equal(Engine.packCheck(j).refuse, "This pack has no id, so it can't be imported.");
  assert.equal(Engine.packCheck(m).refuse, null);
  assert.equal(JSON.stringify(Engine.migratePack(m)), JSON.stringify(m), "idempotent");
  for (const x of [null, 5, "x", [], undefined]) assert.equal(Engine.migratePack(x).meta.id, null);
});

test("migratePack: every text field a string, unknown keys kept, a pack's own order kept", () => {
  const raw = syntheticPack(); raw.future = { x: 1 }; raw.traits = [{ id: "t" }]; raw.entries[0].extra = 2;
  raw.entries[1].name = { a: 1 }; raw.meta.name = 5; raw.meta.contentVersion = null;
  const m = Engine.migratePack(raw);
  assert.equal(m.future.x, 1); assert.equal(m.traits[0].id, "t"); assert.equal(m.entries[0].extra, 2);
  assert.equal(m.entries[1].name, ""); assert.equal(m.meta.name, ""); assert.equal(m.meta.contentVersion, "");
  eq(m.entries.map(e => e.id), ["wren", "gull", "moss"]);
  assert.equal(m.meta.created, "2026-10-01T10:00:00.000Z");
  assert.equal(Engine.migratePack({ meta: { id: PACK_ID, updated: "nope" } }).meta.updated, null, "the gate invents no timestamps");
});

test("a newer packSchemaVersion is kept, and packCheck warns; an older or unreadable one reads as the current one", () => {
  const n = Engine.migratePack({ meta: { id: PACK_ID, packSchemaVersion: "0.4" } });
  assert.equal(n.meta.packSchemaVersion, "0.4");
  assert.equal(Engine.packCheck(n).warnings.length, 1);
  assert.equal(Engine.migratePack(n).meta.packSchemaVersion, "0.4");
  for (const v of ["0.1", "0.2", "0.0", "junk", undefined, 3]) {
    const m = Engine.migratePack({ meta: { id: PACK_ID, packSchemaVersion: v } });
    assert.equal(m.meta.packSchemaVersion, "0.3", String(v));
    assert.equal(Engine.packCheck(m).warnings.length, 0);
  }
  assert.notEqual(Engine.packCheck(null).refuse, null);
});

test("a __proto__ key at the pack, meta, entry, block and group levels pollutes nothing", () => {
  const raw = '{"__proto__":{"pwn":1},"meta":{"__proto__":{"pwn":1},"id":"' + PACK_ID + '"},"entries":[{"__proto__":{"pwn":1},"id":"a","block":{"__proto__":{"pwn":1},"stats":{"__proto__":{"pwn":1}}}}],"groups":[{"__proto__":{"pwn":1},"id":"g","members":[{"__proto__":{"pwn":1},"entry":"a"}]}]}';
  const m = Engine.migratePack(JSON.parse(raw));
  assert.equal(({}).pwn, undefined);
  assert.equal(m.entries.length, 1); assert.equal(m.groups[0].members.length, 1);
});

const twoPacks = () => {
  const a = Engine.migratePack(syntheticPack());
  const b = Engine.migratePack(syntheticPack({
    meta: { ...syntheticPack().meta, id: "PK-ZZZZ9999", name: "Second" },
    origins: [{ id: "o1", name: "DOCK", text: "again" }, { id: "o2", name: "Alley", text: "" }],
    npcRoles: [], enemyRoles: [{ id: "e1", name: "bruiser", text: "" }],
    entries: [{ id: "sly", name: "Sly", ref: "Z-9", origin: "o1", enemyRole: "e1", tier: 1 }, { id: "ab", name: "Ab", origin: "o2", tier: 3 }],
    groups: [] }));
  return [a, b];
};

test("packFilter: each filter alone, case-folded across two packs; people apart from threats", () => {
  const packs = twoPacks();
  const names = f => Engine.packFilter(packs, f).map(x => x.entry.name).join();
  assert.equal(names({}), "Wren,Gull,Sly,Ab", "threats only, packs in the order given");
  assert.equal(names({ view: "npc" }), "Moss");
  assert.equal(names({ origin: "dock" }), "Gull,Sly", "two packs' Dock are one choice");
  assert.equal(names({ enemyRole: "BRUISER" }), "Wren,Gull,Sly");
  assert.equal(names({ view: "npc", npcRole: "lookout" }), "Moss");
  assert.equal(names({ npcRole: "lookout" }), "Wren");
  assert.equal(names({ tier: 1 }), "Gull,Sly"); assert.equal(names({ tier: "3" }), "Ab");
  assert.equal(names({ origin: "dock", tier: 2 }), "");
  assert.equal(names({ q: "spire" }), "Wren", "q reads the origin's name");
  assert.equal(names({ q: "entry 01" }), "Gull", "q reads the ref");
  assert.equal(names({ q: "QUICK" }), "Wren", "q reads the flavor");
  assert.equal(names({ q: "bruis" }), "Wren,Gull,Sly", "q reads the role names");
  assert.equal(names({ q: "z-9" }), "Sly");
  assert.equal(Engine.packFilter(null, {}).length, 0);
  assert.equal(Engine.packFilter([5, null, {}], null).length, 0);
});

test("packFilter keeps each pack's own order, not A–Z", () => {
  const p = Engine.migratePack(syntheticPack());
  assert.equal(Engine.packFilter([p], {}).map(x => x.entry.name).join(), "Wren,Gull", "the fixture isn't alphabetical");
  p.entries.reverse();
  assert.equal(Engine.packFilter([p], {}).map(x => x.entry.name).join(), "Gull,Wren", "and the order is the pack's, both ways");
});

test("packChoices: distinct, first spelling, A–Z; tiers ascending", () => {
  const c = Engine.packChoices(twoPacks());
  eq(c.origins, ["Alley", "Dock", "Spire"]);
  eq(c.npcRoles, ["Gatherer", "Lookout"]);
  eq(c.enemyRoles, ["Bruiser"]);
  eq(c.tiers, [1, 2, 3]);
  eq(Engine.packChoices(null), { origins: [], npcRoles: [], enemyRoles: [], tiers: [], traitOrigins: [] });
});

test("packEntry and packGroups read the records, not the ids", () => {
  const packs = twoPacks();
  const f = Engine.packEntry(packs, PACK_ID, "moss");
  assert.equal(f.entry.name, "Moss"); assert.equal(f.origin.name, "Dock");
  eq(f.npcRoles.map(r => r.name), ["Gatherer", "Lookout"]); assert.equal(f.enemyRole, null);
  assert.equal(Engine.packEntry(packs, PACK_ID, "nope"), null);
  assert.equal(Engine.packEntry(packs, "PK-NOPE0000", "moss"), null);
  assert.equal(Engine.packEntry(null, null, null), null);
  const g = Engine.packGroups(packs, {});
  assert.equal(g.length, 1); assert.equal(g[0].members.map(x => x.count + "x" + x.entry.name).join(), "3xGull,1xWren");
  assert.equal(Engine.packGroups(packs, { q: "pier" }).length, 1);
  assert.equal(Engine.packGroups(packs, { q: "gull" }).length, 1, "q reads a member's name");
  assert.equal(Engine.packGroups(packs, { q: "zzz" }).length, 0);
});

test("castFromEntry: first in the cast, names not ids, a block that's a copy, and where it came from", () => {
  const pack = Engine.migratePack(syntheticPack());
  const t = Engine.newTable("T"); Engine.addCastMember(t, { name: "Earlier" });
  const r = Engine.castFromEntry(t, pack, "moss");
  assert.equal(r.ok, true); assert.equal(t.cast[0].id, r.id); assert.equal(t.cast.length, 2);
  const n = t.cast[0];
  assert.equal(n.name, "Moss"); assert.equal(n.origin, "Dock"); eq(n.npcRoles, ["Gatherer", "Lookout"]);
  assert.equal(n.motivation, "Quiet money."); assert.equal(n.line, "Never the kids."); assert.equal(n.status, "alive");
  eq(n.affiliations, []);
  eq(n.from, { kind: "entry", pack: PACK_ID, id: "moss", name: "Moss" });
  const w = Engine.castFromEntry(t, pack, "wren"); const wn = t.cast[0];
  assert.equal(wn.enemyRole, "Bruiser"); assert.equal(wn.tier, 2);
  assert.equal(JSON.stringify(Engine.npc(wn.block)), JSON.stringify(Engine.npc(pack.entries[0].block)));
  pack.entries[0].block.stats.BOD = 99; pack.entries[0].block.traits[0].text = "changed"; pack.entries[0].name = "Renamed";
  assert.equal(wn.block.stats.BOD, 5, "the member's block doesn't move with the pack's");
  assert.equal(wn.block.traits[0].text, "Never falls far.");
  assert.equal(wn.name, "Wren");
  assert.equal(w.ok, true);
  assert.equal(JSON.stringify(Engine.migrateTable(t).cast[0].from), JSON.stringify(wn.from), "from survives the gate");
  const bad = Engine.castFromEntry(t, pack, "nope");
  assert.equal(bad.ok, false); assert.equal(bad.why, "No such entry.");
  assert.equal(Engine.castFromEntry(t, null, "x").ok, false);
  assert.equal(t.cast.length, 3);
});

test("entryLink: here, the pack gone, the entry gone from a newer pack; junk doesn't throw", () => {
  const pack = Engine.migratePack(syntheticPack());
  const from = { kind: "entry", pack: PACK_ID, id: "gull", name: "Gull" };
  eq(Engine.entryLink([pack], from), { name: "Gull", packId: PACK_ID, id: "gull", here: true });
  assert.equal(Engine.entryLink([], from).here, false);
  assert.equal(Engine.entryLink([], from).name, "Gull");
  const newer = Engine.migratePack(syntheticPack({ entries: [] }));
  assert.equal(Engine.entryLink([newer], from).here, false);
  for (const x of [null, "x", 5, {}, [], { kind: "entry" }]) assert.equal(Engine.entryLink(null, x).here, false);
  assert.equal(Engine.entryLink(undefined, from).here, false);
  assert.equal(Engine.entryLink([5, null], from).here, false);
});

test("a 0.3 table migrates to 0.4 with from: null, and the rest is byte-identical; junk from is null, a valid one kept", () => {
  const old = Engine.newTable("Three");
  Engine.addCastMember(old, { name: "Dez" }); Engine.addCastMember(old, { name: "Ivo" });
  Engine.addTableNote(old, { title: "A", text: "one" });
  for (const n of old.cast) delete n.from;
  old.meta.tableSchemaVersion = "0.3";
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  for (const n of m.cast) assert.equal(n.from, null);
  const strip = t => { const c = plain(t); delete c.meta.tableSchemaVersion; for (const n of c.cast) delete n.from; return JSON.stringify(c); };
  assert.equal(strip(m), strip(old));
  const ok = { kind: "entry", pack: PACK_ID, id: "gull", name: "Gull" };
  const j = Engine.migrateTable({ meta: { tableSchemaVersion: "0.5" }, cast: [
    { from: ok }, { from: "x" }, { from: { kind: "cast", pack: PACK_ID, id: "gull", name: "x" } }, { from: { ...ok, pack: "PK-bad" } },
    { from: { ...ok, id: "bad id!" } }, { from: { ...ok, name: 5 } }, {}] });
  eq(j.cast[0].from, ok);
  for (const n of j.cast.slice(1)) assert.equal(n.from, null);
});

test("gm.js may add a tip kind to shared.js's TIPS, never replace one (the script-scope guard)", () => {
  const shared = readFileSync(join(ROOT, "src/ui/shared.js"), "utf8");
  const block = /const TIPS = \{([\s\S]*?)\n\};/.exec(shared);
  assert.ok(block, "shared.js's TIPS object moved");
  const have = new Set([...block[1].matchAll(/^  (\w+):/gm)].map(m => m[1]));
  assert.ok(have.has("tag") && have.has("stat"), "the guard didn't read shared.js's tip kinds: " + [...have]);
  const gm = readFileSync(join(ROOT, "src/ui/gm.js"), "utf8");
  const added = [...gm.matchAll(/\bTIPS\.(\w+)\s*=[^=]/g)].map(m => m[1]).concat([...gm.matchAll(/\bTIPS\[["'](\w+)["']\]\s*=[^=]/g)].map(m => m[1]));
  assert.ok(added.includes("packrec"), "the guard didn't see gm.js's tip kind");
  for (const k of added) assert.ok(!have.has(k), `gm.js assigns TIPS.${k}, which shared.js already defines`);
});

// ── Packs 0.2 and the builder (Decisions 183–185) ──────────────────────────
test("migratePack 0.2 over junk: modifiers, traits and guides come out valid or dropped", () => {
  const raw = syntheticPack();
  raw.origins[0].modifiers = JSON.parse('{ "BOD": "2", "XYZ": 3, "MOB": 0, "REF": 1.5, "__proto__": { "pwn": 1 } }');
  raw.origins[1].modifiers = "x";
  raw.tiers[0].statGuide = 5; raw.tiers[1].traitGuide = { a: 1 };
  raw.traits = [null, 5, {}, { id: "bad id!", name: "Bad" }, { id: "a", name: "A", kind: "SIGNATURE", origin: "dock", extra: 1 },
    { id: "a", name: "Dup" }, { id: "b", kind: "weird", origin: "nowhere", name: 7, text: null }];
  const m = Engine.migratePack(raw);
  eq(m.origins[0].modifiers, { BOD: 2 }); eq(m.origins[1].modifiers, {});
  assert.equal(m.tiers[0].statGuide, ""); assert.equal(m.tiers[1].traitGuide, "");
  eq(m.traits.map(t => t.id), ["a", "b"]);
  assert.equal(m.traits[0].kind, "signature"); assert.equal(m.traits[0].origin, "dock"); assert.equal(m.traits[0].extra, 1);
  assert.equal(m.traits[1].kind, null); assert.equal(m.traits[1].origin, null);
  assert.equal(m.traits[1].name, ""); assert.equal(m.traits[1].text, "");
  assert.equal(JSON.stringify(Engine.migratePack(m)), JSON.stringify(m), "idempotent");
  assert.equal(({}).pwn, undefined);
  const bare = Engine.migratePack({ meta: { id: PACK_ID }, origins: [{ id: "o" }], tiers: [{ id: 1 }] });
  eq(bare.traits, []); eq(bare.origins[0].modifiers, {}); assert.equal(bare.tiers[0].statGuide, "");
});

test("a 0.1 pack reads as 0.2: stamped, no traits or modifiers, the rest identical; its ad-hoc traits key is gated", () => {
  const old = syntheticPack01();
  const m = Engine.migratePack(old);
  assert.equal(m.meta.packSchemaVersion, "0.3");
  eq(m.traits, []);
  eq(m.origins.map(o => [o.id, o.name, o.text, o.modifiers]), old.origins.map(o => [o.id, o.name, o.text, {}]));
  eq(m.tiers.map(t => [t.id, t.name, t.text, t.statGuide, t.traitGuide]), old.tiers.map(t => [t.id, t.name, t.text, "", ""]));
  const now = Engine.migratePack(syntheticPack());
  for (const k of ["npcRoles", "enemyRoles", "entries", "groups"]) eq(m[k], now[k], k);
  const adhoc = syntheticPack01(); adhoc.traits = [{ id: "t", kind: "UNIVERSAL", name: 4 }];
  const g = Engine.migratePack(adhoc);
  assert.equal(g.traits[0].kind, "universal"); assert.equal(g.traits[0].name, "");
});

test("packTraits: each filter, name and text, a folded origin across packs, the packs' order", () => {
  const a = Engine.migratePack(syntheticPack());
  const b = Engine.migratePack(syntheticPack({
    meta: { ...syntheticPack().meta, id: "PK-ZZZZ9999", name: "Second" },
    origins: [{ id: "o1", name: "DOCK", text: "" }],
    traits: [{ id: "x", name: "Barnacle", kind: "origin", origin: "o1", text: "Clings." }] }));
  const names = f => Engine.packTraits([a, b], f).map(x => x.trait.name).join();
  assert.equal(names({}), "Salt Nerve,Pier Legs,Gull's Cry,Rope Trick,Barnacle", "pack order, not A–Z");
  assert.equal(names({ kind: "signature" }), "Gull's Cry");
  assert.equal(names({ kind: "weird" }), names({}), "an unknown kind is no filter");
  assert.equal(names({ origin: "dock" }), "Pier Legs,Gull's Cry,Barnacle", "two packs' Dock are one");
  assert.equal(names({ q: "ROPE" }), "Rope Trick"); assert.equal(names({ q: "everyone nearby" }), "Gull's Cry", "text too");
  assert.equal(names({ q: "nothing" }), "");
  assert.equal(Engine.packTraits([a, b], {}).map(x => x.pack.meta.name).pop(), "Second");
  eq(Engine.packTraits(null, null), []);
  eq(Engine.packChoices([a, b]).traitOrigins, ["Dock", "Spire"]);
});

test("castPackMatch: folded names, a role list part matched, tier by id, the first pack wins, counts by kind", () => {
  const a = Engine.migratePack(syntheticPack());
  const b = Engine.migratePack(syntheticPack({
    meta: { ...syntheticPack().meta, id: "PK-ZZZZ9999", name: "Second" },
    origins: [{ id: "o1", name: "DOCK", text: "" }], tiers: [{ id: 2, name: "Other", text: "" }, { id: 3, name: "Heavy", text: "" }] }));
  const member = { origin: " dock ", npcRoles: ["Lookout", "Nobody"], enemyRole: "BRUISER", tier: 2,
    block: { traits: [{ name: "gull's cry", text: "x" }, { name: "Salt Nerve" }, { name: "Rope Trick" }, { name: "Mine" }, { name: "Gull's Cry (mine)" }] } };
  const r = Engine.castPackMatch([a, b], member);
  assert.equal(r.origin.rec.id, "dock"); assert.equal(r.origin.pack, a, "the first pack with a match");
  eq(r.npcRoles.map(x => [x.name, x.rec && x.rec.id]), [["Lookout", "lookout"], ["Nobody", null]]);
  assert.equal(r.enemyRole.rec.id, "bruiser");
  assert.equal(r.tier.rec.name, "Middling"); assert.equal(r.tier.pack, a);
  assert.equal(Engine.castPackMatch([b], { tier: 3 }).tier.rec.name, "Heavy");
  eq(r.counts, { total: 5, universal: 1, origin: 1, signature: 1, written: 2 });
  eq(r.traits.map(t => t.rec && t.rec.id), ["gulls-cry", "salt-nerve", "rope-trick", null, null]);
  const kindless = syntheticPack(); kindless.traits[0].kind = null;
  assert.equal(Engine.castPackMatch([Engine.migratePack(kindless)], { block: { traits: [{ name: "Salt Nerve" }] } }).counts.written, 1, "a glossary entry with no kind is written");
  assert.equal(Engine.castPackMatch([], member).origin, null);
  for (const x of [null, "x", 5, { block: "x" }, { block: { traits: "x" } }, { npcRoles: 5, tier: "z" }, {}]) {
    const e = Engine.castPackMatch([a, null, 5], x);
    assert.equal(e.origin, null); assert.equal(e.enemyRole, null); assert.equal(e.tier, null);
    eq(e.npcRoles, []); eq(e.traits, []); eq(e.counts, { total: 0, universal: 0, origin: 0, signature: 0, written: 0 });
  }
  eq(Engine.castPackMatch(null, member).counts.written, 5);
});

test("nothing stored: castPackMatch and packTraits leave the member and the pack as they were", () => {
  const p = Engine.migratePack(syntheticPack());
  const member = { origin: "Dock", npcRoles: ["Lookout"], enemyRole: "Bruiser", tier: 2, block: { stats: { BOD: 5 }, traits: [{ name: "Pier Legs", text: "t" }] } };
  const before = JSON.stringify([p, member]);
  Engine.castPackMatch([p], member); Engine.packTraits([p], { q: "a", kind: "origin", origin: "dock" }); Engine.packChoices([p]);
  assert.equal(JSON.stringify([p, member]), before);
});

test("castPackMatch: a row with neither name nor text isn't counted, but still comes back in block order", () => {
  const p = Engine.migratePack(syntheticPack());
  const r = Engine.castPackMatch([p], { block: { traits: [{ name: "", text: "" }, { name: "Gull's Cry", text: "" }, { name: "  ", text: "x" }] } });
  assert.equal(r.traits.length, 3);
  eq(r.counts, { total: 2, universal: 0, origin: 0, signature: 1, written: 1 });
  eq(Engine.castPackMatch([p], { block: { traits: [{ name: "", text: "" }, { name: " ", text: " " }] } }).counts, { total: 0, universal: 0, origin: 0, signature: 0, written: 0 });
});

// ── Apostrophes fold in name matching (Decision 187) ───────────────────────
test("187: ’ ‘ and ʼ read as ' in castPackMatch, whichever side carries them", () => {
  const p = Engine.migratePack(syntheticPack());   // the glossary spells it Gull's Cry
  for (const mark of ["’", "‘", "ʼ"]) {
    const r = Engine.castPackMatch([p], { block: { traits: [{ name: `Gull${mark}s Cry`, text: "x" }] } });
    assert.equal(r.traits[0].rec && r.traits[0].rec.id, "gulls-cry", `${mark} matches '`);
    eq(r.counts, { total: 1, universal: 0, origin: 0, signature: 1, written: 0 });
  }
  const typo = syntheticPack(); typo.traits.find(t => t.id === "gulls-cry").name = "Gull’s Cry";
  const r = Engine.castPackMatch([Engine.migratePack(typo)], { block: { traits: [{ name: "Gull's Cry", text: "x" }] } });
  assert.equal(r.counts.written, 0, "and the glossary may be the typographic one");
});

test("187: packTraits, packFilter, packGroups and castFilter fold the haystack as well as the query", () => {
  const raw = syntheticPack();
  raw.traits.find(t => t.id === "gulls-cry").name = "Gull’s Cry";
  raw.entries.find(e => e.id === "gull").name = "Gull’s Mate";
  raw.groups[0].name = "Gull’s Pier";
  const p = Engine.migratePack(raw);
  const traits = q => Engine.packTraits([p], { q }).map(x => x.trait.name).join();
  assert.equal(traits("gull's"), "Gull’s Cry", "a straight query finds a curly name");
  assert.equal(traits("gull’s"), "Gull’s Cry", "and a curly one finds it too");
  assert.equal(traits("gullʼs cry"), "Gull’s Cry");
  const entries = q => Engine.packFilter([p], { q }).map(x => x.entry.name).join();
  assert.equal(entries("gull's"), "Gull’s Mate"); assert.equal(entries("GULL‘S"), "Gull’s Mate");
  const groups = q => Engine.packGroups([p], { q }).map(x => x.group.name).join();
  assert.equal(groups("gull's"), "Gull’s Pier"); assert.equal(groups("gull’s mate"), "Gull’s Pier", "a member's name");
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "O’Hara" }); Engine.addCastMember(t, { name: "Plain" });
  assert.equal(Engine.castFilter(t, { q: "o'hara" }).map(n => n.name).join(), "O’Hara");
  assert.equal(Engine.castFilter(t, { q: "o’hara" }).length, 1);
});

test("187: crewView's search folds apostrophes too", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Dez" });
  Engine.addInteraction(t, { kind: "shared", text: "Told them about Marta’s place.", crew: ["Wren"], cast: [t.cast[0].id] });
  assert.equal(Engine.crewView(t, { q: "marta's" }).length, 1);
  assert.equal(Engine.crewView(t, { q: "marta’s" }).length, 1);
  assert.equal(Engine.crewView(t, { q: "marta‘x" }).length, 0);
});

test("187: castAffiliations and packChoices list a name once when it differs only by an apostrophe", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "A" }); Engine.addCastMember(t, { name: "B" });
  Engine.editCastMember(t, t.cast[1].id, { affiliations: ["Harbor’s Own"] });
  Engine.editCastMember(t, t.cast[0].id, { affiliations: ["harbor's own", "Other"] });
  eq(Engine.castAffiliations(t), ["Harbor’s Own", "Other"]);
  const a = Engine.migratePack(syntheticPack({
    origins: [{ id: "o1", name: "Gull’s Reach", text: "" }],
    traits: [{ id: "x", name: "X", kind: "origin", origin: "o1", text: "" }] }));
  const b = Engine.migratePack(syntheticPack({
    meta: { ...syntheticPack().meta, id: "PK-ZZZZ9999", name: "Second" },
    origins: [{ id: "o1", name: "GULL'S REACH", text: "" }],
    traits: [{ id: "x", name: "X", kind: "origin", origin: "o1", text: "" }] }));
  const c = Engine.packChoices([a, b]);
  eq(c.origins, ["Gull’s Reach"]); eq(c.traitOrigins, ["Gull’s Reach"]);
});

// ── Encounters (Decisions 188–190) ─────────────────────────────────────────
const LOC = D.bodyLocations[0].id;
/** A table with one planned encounter and a cast of two (Dez with a block, Ivo without). */
function encTable() {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Ivo" });
  Engine.addCastMember(t, { name: "Dez" });
  const dez = t.cast.find(n => n.name === "Dez"), ivo = t.cast.find(n => n.name === "Ivo");
  Engine.setCastBlock(t, dez.id, { stats: { BOD: 6 }, skills: [{ name: "Awareness", total: 7, skill: "awareness" }] });
  const e = Engine.addEncounter(t, { name: "Warehouse" }).id;
  return { t, e, dez, ivo };
}
const addPc = (t, e, name = "Wren", f = {}) => {
  const r = Engine.addParticipant(t, e, { kind: "pc", name });
  assert.ok(r.ok, r.why);
  if (Object.keys(f).length) assert.ok(Engine.editParticipant(t, e, r.id, f).ok);
  return r.id;
};
const encOf = (t, e) => t.encounters.find(x => x.id === e);
const rowOf = (t, e, id) => encOf(t, e).rows.find(r => r.id === id);
const viewRow = (t, e, id) => Engine.encounterView(t, e, []).rows.find(r => r.row.id === id);

test("188: newTable has encounters, and a 0.4 table migrates to 0.5 with none and everything else untouched", () => {
  assert.equal(JSON.stringify(Engine.newTable().encounters), "[]");
  const old = Engine.newTable("Old");
  Engine.addCastMember(old, { name: "Dez" });
  Engine.addTableNote(old, { title: "A", text: "one" });
  Engine.addInteraction(old, { kind: "shared", text: "x", cast: [old.cast[0].id] });
  delete old.encounters;
  old.meta.tableSchemaVersion = "0.4";
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.encounters, []);
  eq(m.cast, old.cast); eq(m.notes, old.notes); eq(m.interactions, old.interactions);
});

test("188: any number of encounters can be planned; one runs at a time, and an ended one frees the slot", () => {
  const { t, e } = encTable();
  const e2 = Engine.addEncounter(t, { name: "Docks" }).id, e3 = Engine.addEncounter(t, {}).id;
  assert.equal(t.encounters.filter(x => x.status === "planned").length, 3);
  assert.equal(t.encounters[0].id, e3, "newest first");
  for (const id of [e, e2]) addPc(t, id);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(Engine.runningEncounter(t).id, e);
  const refused = Engine.startEncounter(t, e2);
  assert.equal(refused.ok, false);
  assert.match(refused.why, /Warehouse is still running\. End it first\./);
  assert.equal(encOf(t, e2).status, "planned");
  assert.ok(Engine.endEncounter(t, e).ok);
  assert.ok(Engine.startEncounter(t, e2).ok);
  assert.equal(Engine.endEncounter(t, e3).ok, true, "a planned one ends unrun");
  assert.equal(encOf(t, e3).round, 0);
  assert.equal(Engine.startEncounter(t, e3).ok, false);
});

test("188: a blank name reads as the day it was made", () => {
  const t = Engine.newTable("T");
  const id = Engine.addEncounter(t, { name: "  " }).id;
  assert.match(Engine.encounterView(t, id, []).title, /^Encounter \d{4}-\d{2}-\d{2}$/);
});

test("188: startEncounter wants someone in it who isn't out", () => {
  const { t, e } = encTable();
  assert.equal(Engine.startEncounter(t, e).why, "Add someone to the encounter first.");
  const a = addPc(t, e, "A", { out: true });
  assert.equal(Engine.startEncounter(t, e).ok, false);
  assert.ok(Engine.editParticipant(t, e, a, { out: false }).ok);
  assert.ok(Engine.startEncounter(t, e).ok);
});

test("188: addParticipant: a PC needs a name, a cast member can be in once, and the row is linked", () => {
  const { t, e, dez } = encTable();
  assert.equal(Engine.addParticipant(t, e, { kind: "pc", name: "   " }).ok, false);
  assert.equal(Engine.addParticipant(t, e, { kind: "cast", id: "C-ZZZZZZZZ" }).ok, false);
  const r = Engine.addParticipant(t, e, { kind: "cast", id: dez.id });
  assert.ok(r.ok);
  eq(rowOf(t, e, r.id).cast, { kind: "cast", id: dez.id, name: "Dez" });
  assert.equal(rowOf(t, e, r.id).block, null, "a cast row reads the member live, it has no copy");
  const again = Engine.addParticipant(t, e, { kind: "cast", id: dez.id });
  assert.equal(again.ok, false); assert.equal(again.why, "Already in.");
  assert.equal(encOf(t, e).rows.length, 1);
});

test("188: participantFromEntry copies the block: two rows, X and X 2, nothing shared with each other or the pack", () => {
  const { t, e } = encTable();
  const pack = Engine.migratePack(syntheticPack()), before = JSON.stringify(pack);
  const a = Engine.participantFromEntry(t, e, pack, "gull"), b = Engine.participantFromEntry(t, e, pack, "gull"), c = Engine.participantFromEntry(t, e, pack, "gull");
  eq([a, b, c].map(r => rowOf(t, e, r.id).name), ["Gull", "Gull 2", "Gull 3"]);
  const ra = rowOf(t, e, a.id), rb = rowOf(t, e, b.id);
  assert.notEqual(ra.block, rb.block);
  assert.notEqual(ra.block, pack.entries.find(x => x.id === "gull").block);
  eq(ra.from, { kind: "entry", pack: PACK_ID, id: "gull", name: "Gull" });
  ra.block.stats.BOD = 99; ra.block.traits.push({ name: "x", text: "y" });
  assert.equal(rb.block.stats.BOD, 8);
  assert.equal(JSON.stringify(pack), before, "the pack is untouched");
  assert.equal(Engine.participantFromEntry(t, e, pack, "nobody").ok, false);
  assert.equal(t.cast.length, 2, "the cast is untouched");
});

test("188: participantsFromGroup adds every member x its count; a group of nobody is refused", () => {
  const { t, e } = encTable();
  const pack = Engine.migratePack(syntheticPack());
  const r = Engine.participantsFromGroup(t, e, pack, "pier-watch");
  assert.ok(r.ok); assert.equal(r.ids.length, 4);
  eq(encOf(t, e).rows.map(x => x.name), ["Gull", "Gull 2", "Gull 3", "Wren"]);
  const empty = Engine.migratePack(syntheticPack());
  empty.groups[0].members = [{ entry: "gone", count: 2 }];
  const before = JSON.stringify(t);
  assert.equal(Engine.participantsFromGroup(t, e, empty, "pier-watch").ok, false);
  assert.equal(Engine.participantsFromGroup(t, e, pack, "no-such").ok, false);
  assert.equal(JSON.stringify(t), before);
});

test("189: encounterView orders by result, blanks after in the order added, Goes last after all, and flags ties", () => {
  const { t, e } = encTable();
  addPc(t, e, "A", { order: 5 }); addPc(t, e, "B"); addPc(t, e, "C", { order: 9 }); const d = addPc(t, e, "D", { order: 5 });
  addPc(t, e, "Z", { order: 99, last: true }); addPc(t, e, "Y", { order: 99, last: true }); addPc(t, e, "W", { last: true });
  const v = Engine.encounterView(t, e, []);
  eq(v.rows.map(r => r.name), ["C", "A", "D", "B", "Z", "Y", "W"]);
  const tied = Object.fromEntries(v.rows.map(r => [r.name, r.ties]));
  eq(tied, { C: false, A: true, D: true, B: false, Z: false, Y: false, W: false }, "ties on both rows, never on a last one");
  assert.ok(Engine.editParticipant(t, e, d, { order: 6 }).ok);
  assert.equal(Engine.encounterView(t, e, []).rows.some(r => r.ties), false);
});

test("189: health for each kind of row, and what's missing is null", () => {
  const { t, e, dez, ivo } = encTable();
  const pack = Engine.migratePack(syntheticPack());
  const p1 = addPc(t, e, "P1", { hp: 30 });
  Engine.participantDamage(t, e, p1, 12);
  let h = viewRow(t, e, p1).health;
  eq([h.taken, h.total, h.left, h.down, h.levels, h.levelsLeft], [12, 30, 18, false, null, null]);
  assert.equal(h.pain, null);
  const p2 = addPc(t, e, "P2", { hp: 30, levels: 6 });
  Engine.participantDamage(t, e, p2, 12);
  h = viewRow(t, e, p2).health;
  eq([h.taken, h.total, h.left, h.levels, h.levelsLeft], [12, 30, 18, 6, 4]);
  assert.equal(h.pain.level, Engine.painFor(2, 0).level);
  assert.equal(h.pain.label, Engine.painFor(2, 0).label);
  const p3 = addPc(t, e, "P3", { hp: 31, levels: 6 });
  Engine.participantDamage(t, e, p3, 12);
  h = viewRow(t, e, p3).health;
  eq([h.total, h.left, h.levels, h.levelsLeft], [31, 19, null, null]);
  const p4 = addPc(t, e, "P4");
  Engine.participantDamage(t, e, p4, 7);
  h = viewRow(t, e, p4).health;
  eq([h.taken, h.total, h.left, h.down, h.levels, h.pain], [7, null, null, false, null, null]);
  const p5 = addPc(t, e, "P5", { levels: 6 });
  assert.equal(viewRow(t, e, p5).health.levels, null);
  const c1 = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;
  Engine.participantDamage(t, e, c1, 40);
  h = viewRow(t, e, c1).health;
  eq([h.total, h.left, h.levels, h.levelsLeft, h.down], [30, 0, 6, 0, true], "floored at 0, and down");
  assert.equal(viewRow(t, e, c1).awareness, 7);
  const c2 = Engine.addParticipant(t, e, { kind: "cast", id: ivo.id }).id;
  Engine.participantDamage(t, e, c2, 5);
  h = viewRow(t, e, c2).health;
  eq([h.taken, h.total, h.left, h.levels], [5, null, null, null]);
  pack.entries.find(x => x.id === "gull").block.skills = [{ name: "Awareness", total: 4, skill: "awareness" }];
  const en = Engine.participantFromEntry(t, e, pack, "gull").id;
  h = viewRow(t, e, en).health;
  eq([h.total, h.levels], [40, 8]);
  assert.equal(viewRow(t, e, en).awareness, 4);
  assert.equal(viewRow(t, e, p1).awareness, null);
  assert.ok(Engine.editParticipant(t, e, p1, { awareness: 6 }).ok);
  assert.equal(viewRow(t, e, p1).awareness, 6);
});

test("189: a cast row whose member was removed keeps its name and shows taken only", () => {
  const { t, e, dez } = encTable();
  const c = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;
  Engine.participantDamage(t, e, c, 8);
  Engine.editCastMember(t, dez.id, { name: "Dez the Younger" });
  assert.equal(viewRow(t, e, c).name, "Dez the Younger", "a link reads the member's current name");
  Engine.removeCastMember(t, dez.id);
  const r = viewRow(t, e, c);
  assert.equal(r.name, "Dez the Younger"); assert.equal(r.gone, true);
  eq([r.health.taken, r.health.total, r.health.left, r.health.levels], [8, null, null, null]);
  assert.equal(r.awareness, null);
});

test("189: painFor holds to painState at every count of levels lost, with Agonized and without (the parity test)", () => {
  const ch = subject({ bod: 6 });
  const hs = Engine.hlState(ch);
  assert.equal(hs.levels, 6);
  for (const agonized of [false, true]) {
    ch.trackers.conditions = agonized ? [{ id: "agonized" }] : [];
    for (let k = 0; k <= hs.levels; k++) {
      ch.trackers.damage = k * hs.hpPer;
      const sheet = Engine.painState(ch), mine = Engine.painFor(k, agonized ? 1 : 0);
      assert.equal(sheet.hlLost, k);
      assert.equal(mine.level, sheet.level, `${k} lost, agonized ${agonized}`);
      assert.equal(mine.label, sheet.label);
    }
  }
});

test("189: on a row, levels lost give the band, Agonized adds one, and the clamp holds at the top", () => {
  const { t, e } = encTable();
  const p = addPc(t, e, "P", { hp: 30, levels: 6 });
  const pain = () => viewRow(t, e, p).health.pain;
  Engine.participantDamage(t, e, p, 5);
  assert.equal(pain().level, 0);
  Engine.participantDamage(t, e, p, 5);
  assert.equal(pain().level, 1, "two levels lost");
  assert.ok(Engine.participantAddCondition(t, e, p, { id: "agonized" }).ok);
  assert.equal(pain().level, 2);
  assert.equal(pain().fromConditions, 1);
  Engine.participantDamage(t, e, p, 100);
  const top = D.resources.healthLevels.painLevels.reduce((m, x) => Math.max(m, x.level), 0);
  assert.equal(pain().level, top, "never above the table");
  const q = addPc(t, e, "Q");
  assert.equal(viewRow(t, e, q).health.pain, null);
  Engine.participantAddCondition(t, e, q, { id: "agonized" });
  assert.equal(viewRow(t, e, q).health.pain.level, 1);
});

test("189: participantDamage: negative heals, floored at 0, a non-integer refused", () => {
  const { t, e } = encTable();
  const p = addPc(t, e);
  assert.ok(Engine.participantDamage(t, e, p, 10).ok);
  assert.ok(Engine.participantDamage(t, e, p, -4).ok);
  assert.equal(rowOf(t, e, p).damage, 6);
  assert.ok(Engine.participantDamage(t, e, p, -50).ok);
  assert.equal(rowOf(t, e, p).damage, 0);
  for (const bad of [1.5, "x", NaN, null, undefined, {}, Infinity]) {
    assert.equal(Engine.participantDamage(t, e, p, bad).ok, false, String(bad));
    assert.equal(rowOf(t, e, p).damage, 0);
  }
});

test("189: participantAddCondition: addCondition's refusals word for word, a body part when needed, rounds a whole number or none", () => {
  const { t, e } = encTable();
  const p = addPc(t, e);
  const ch = { trackers: { conditions: [] } };
  assert.ok(Engine.participantAddCondition(t, e, p, { id: "bleeding", source: " Corner Shot ", rounds: 3 }).ok);
  assert.ok(Engine.addCondition(ch, { id: "bleeding" }).ok);
  const mine = Engine.participantAddCondition(t, e, p, { id: "bleeding" }), sheets = Engine.addCondition(ch, { id: "bleeding" });
  assert.equal(mine.ok, false); assert.equal(mine.why, sheets.why);
  assert.equal(Engine.participantAddCondition(t, e, p, { id: "nope" }).why, Engine.addCondition(ch, { id: "nope" }).why);
  assert.equal(Engine.participantAddCondition(t, e, p, { id: "injured" }).ok, false, "needs a body part");
  assert.ok(Engine.participantAddCondition(t, e, p, { id: "injured", location: LOC }).ok);
  assert.equal(Engine.participantAddCondition(t, e, p, { id: "injured", location: LOC }).ok, false);
  const [bleed] = rowOf(t, e, p).conditions;
  assert.equal(bleed.source, "Corner Shot"); assert.equal(bleed.rounds, 3);
  const ids = ["blinded", "deafened", "desynced", "disarmed", "agonized", "burning"];
  [0, -1, "x", 1.5, null, undefined].forEach((bad, i) => {
    assert.ok(Engine.participantAddCondition(t, e, p, { id: ids[i], rounds: bad }).ok, ids[i]);
    assert.equal(rowOf(t, e, p).conditions.at(-1).rounds, null, String(bad));
  });
  assert.ok(Engine.participantAddCondition(t, e, p, { id: "dying" }).ok);
  const di = rowOf(t, e, p).conditions.length - 1;
  assert.ok(Engine.participantConditionMarks(t, e, p, di, 2).ok);
  assert.equal(rowOf(t, e, p).conditions[di].marks, 2);
  assert.equal(Engine.participantConditionMarks(t, e, p, 0, 1).ok, false, "Bleeding has no counter");
  assert.ok(Engine.participantRemoveCondition(t, e, p, 0).ok);
  assert.equal(Engine.participantRemoveCondition(t, e, p, 99).ok, false);
});

test("189: Start, Next (skips Out, reset after the last), setTurn, and removing the active row moves the turn", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8, out: true }), c = addPc(t, e, "C", { order: 7 }), d = addPc(t, e, "D", { order: 6 });
  assert.equal(Engine.nextTurn(t, e).ok, false, "not running");
  assert.ok(Engine.startEncounter(t, e).ok);
  eq([encOf(t, e).status, encOf(t, e).round, encOf(t, e).turn], ["running", 1, a]);
  assert.ok(Engine.nextTurn(t, e).ok); assert.equal(encOf(t, e).turn, c, "B is out");
  assert.equal(Engine.setTurn(t, e, b).ok, false, "an out row can't be made active");
  assert.ok(Engine.setTurn(t, e, d).ok); assert.equal(encOf(t, e).turn, d);
  assert.ok(Engine.setTurn(t, e, c).ok);
  assert.ok(Engine.removeParticipant(t, e, c).ok);
  assert.equal(encOf(t, e).turn, d, "the turn moves on");
  const last = Engine.nextTurn(t, e);
  eq([last.ok, last.reset, encOf(t, e).turn], [true, true, null]);
  assert.equal(Engine.encounterView(t, e, []).atReset, true);
  assert.equal(Engine.nextTurn(t, e).ok, false, "already at Reset");
});

test("189: resolveEncounterReset ticks, lists what runs out, what asks for a save, Dying's check; and changes nothing", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8 });
  addPc(t, e, "C", { order: 7 });
  Engine.participantAddCondition(t, e, a, { id: "bleeding", rounds: 1, source: "knife" });
  Engine.participantAddCondition(t, e, a, { id: "burning", rounds: 4 });
  Engine.participantAddCondition(t, e, a, { id: "blinded" });
  Engine.participantAddCondition(t, e, b, { id: "dying" });
  assert.ok(Engine.startEncounter(t, e).ok);
  const before = JSON.stringify(t);
  const refused = Engine.resolveEncounterReset(t, e, {});
  assert.equal(refused.ok, false);
  assert.match(refused.why, /Enter this round's Burning damage for A\. Put 0 if it's out\./);
  assert.equal(JSON.stringify(t), before);
  const zero = Engine.resolveEncounterReset(t, e, { sources: { [a]: { 1: 0 } } });
  assert.ok(zero.ok); assert.equal(zero.rows[0].ticks.find(x => x.id === "burning").hp, 0);
  const r = Engine.resolveEncounterReset(t, e, { sources: { [a]: { 1: "3" } } });
  assert.ok(r.ok);
  const [ra, rb, rc] = r.rows;
  eq(ra.ticks.map(x => [x.id, x.hp]), [["bleeding", 1], ["burning", 3]]);
  assert.equal(ra.total, 4);
  eq(ra.expiring.map(x => x.id), ["bleeding"], "rounds 1 runs out now");
  eq(ra.recovery.map(x => x.id).sort(), ["blinded", "burning"], "the rest ask for their save, as the data words it");
  assert.equal(ra.recovery.find(x => x.id === "blinded").recovery, D.conditions.find(x => x.id === "blinded").recovery);
  assert.equal(rb.dying, D.damageRules.whileDying.resetCheck);
  assert.equal(rc.dying, null); eq([rc.ticks, rc.expiring, rc.recovery], [[], [], []]);
  assert.equal(JSON.stringify(t), before, "pure");
  assert.equal(Engine.resolveEncounterReset(t, "EN-ZZZZZZZZ", {}).ok, false);
});

test("189: applyEncounterReset adds the ticks, counts rounds down, ends what ran out unless kept, and starts the next round", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8, out: true });
  Engine.participantAddCondition(t, e, a, { id: "bleeding", rounds: 1 });
  Engine.participantAddCondition(t, e, a, { id: "burning", rounds: 3 });
  Engine.participantAddCondition(t, e, a, { id: "blinded" });
  Engine.participantAddCondition(t, e, a, { id: "deafened", rounds: 1 });
  Engine.participantAddCondition(t, e, b, { id: "bleeding" });
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(Engine.applyEncounterReset(t, e, { sources: { [a]: { 1: 2 } } }).ok, false, "not at Reset yet");
  Engine.nextTurn(t, e);   // A was first and B is out: after A comes Reset
  assert.equal(encOf(t, e).turn, null);
  const before = JSON.stringify(t);
  assert.equal(Engine.applyEncounterReset(t, e, {}).ok, false);
  assert.equal(JSON.stringify(t), before, "a refusal changes nothing");
  const r = Engine.applyEncounterReset(t, e, { sources: { [a]: { 1: 2 } } }, { keep: [[a, 3]] });
  assert.ok(r.ok);
  const A = rowOf(t, e, a), B = rowOf(t, e, b);
  assert.equal(A.damage, 3, "Bleeding 1 + Burning 2");
  assert.equal(B.damage, 1, "an Out row's Bleeding still ticks");
  eq(A.conditions.map(c => [c.id, c.rounds]), [["burning", 2], ["blinded", null], ["deafened", 1]], "Bleeding ran out and went; Deafened was kept at 1");
  assert.equal(B.conditions[0].rounds, null);
  eq([encOf(t, e).round, encOf(t, e).turn], [2, a]);
});

test("188: every writer refuses on an ended encounter and leaves the table as it was", () => {
  const { t, e, dez } = encTable();
  const pack = Engine.migratePack(syntheticPack());
  const a = addPc(t, e, "A");
  Engine.participantAddCondition(t, e, a, { id: "blinded" });
  assert.ok(Engine.endEncounter(t, e).ok);
  const before = JSON.stringify(t);
  const attempts = {
    edit: () => Engine.editEncounter(t, e, { name: "X" }),
    pc: () => Engine.addParticipant(t, e, { kind: "pc", name: "N" }),
    cast: () => Engine.addParticipant(t, e, { kind: "cast", id: dez.id }),
    entry: () => Engine.participantFromEntry(t, e, pack, "gull"),
    group: () => Engine.participantsFromGroup(t, e, pack, "pier-watch"),
    editRow: () => Engine.editParticipant(t, e, a, { name: "X" }),
    removeRow: () => Engine.removeParticipant(t, e, a),
    damage: () => Engine.participantDamage(t, e, a, 3),
    addCond: () => Engine.participantAddCondition(t, e, a, { id: "deafened" }),
    removeCond: () => Engine.participantRemoveCondition(t, e, a, 0),
    marks: () => Engine.participantConditionMarks(t, e, a, 0, 1),
    hit: () => Engine.applyEncounterHit(t, e, a, { damage: 3, damageType: "blade" }, {}),
    start: () => Engine.startEncounter(t, e),
    next: () => Engine.nextTurn(t, e),
    turn: () => Engine.setTurn(t, e, a),
    apply: () => Engine.applyEncounterReset(t, e, {}),
    end: () => Engine.endEncounter(t, e),
  };
  for (const [name, fn] of Object.entries(attempts)) {
    const r = fn();
    assert.equal(r.ok, false, name);
    assert.equal(typeof r.why, "string", name);
    assert.equal(JSON.stringify(t), before, name);
  }
  assert.ok(Engine.removeEncounter(t, e).ok, "Delete works on an ended one");
  assert.equal(Engine.removeEncounter(t, e).ok, false);
});

test("188: a refused or missing target changes nothing, whatever the writer", () => {
  const { t, e } = encTable();
  const a = addPc(t, e);
  const before = JSON.stringify(t);
  for (const r of [Engine.editEncounter(t, "EN-ZZZZZZZZ", {}), Engine.addParticipant(t, "EN-ZZZZZZZZ", { kind: "pc", name: "x" }),
    Engine.editParticipant(t, e, "R-ZZZZZZZZ", {}), Engine.removeParticipant(t, e, "R-ZZZZZZZZ"), Engine.participantDamage(t, e, "R-ZZZZZZZZ", 1),
    Engine.setTurn(t, e, a), Engine.nextTurn(t, e), Engine.endEncounter(t, "EN-ZZZZZZZZ")]) assert.equal(r.ok, false);
  assert.equal(JSON.stringify(t), before);
});

test("188: editParticipant: HP, Health Levels and Awareness are a PC's alone", () => {
  const { t, e, dez } = encTable();
  const p = addPc(t, e, "P", { hp: "30", levels: 6, awareness: "4", order: "12" });
  eq([rowOf(t, e, p).hp, rowOf(t, e, p).levels, rowOf(t, e, p).awareness, rowOf(t, e, p).order], [30, 6, 4, 12]);
  Engine.editParticipant(t, e, p, { hp: 0, levels: -3, awareness: "x", order: 2.5 });
  eq([rowOf(t, e, p).hp, rowOf(t, e, p).levels, rowOf(t, e, p).awareness, rowOf(t, e, p).order], [null, null, null, null]);
  const c = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;
  Engine.editParticipant(t, e, c, { hp: 50, levels: 5, awareness: 3 });
  eq([rowOf(t, e, c).hp, rowOf(t, e, c).levels, rowOf(t, e, c).awareness], [null, null, null]);
});

test("188: removing a cast member stamps its name on the encounter rows that link it", () => {
  const { t, e, dez } = encTable();
  const c = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;
  Engine.editCastMember(t, dez.id, { name: "Dez II" });
  Engine.removeCastMember(t, dez.id);
  assert.equal(rowOf(t, e, c).cast.name, "Dez II");
});

test("190: castFromEntry is unchanged: a copy first in the cast, with its from, and no encounter touched", () => {
  const t = Engine.newTable("T");
  const pack = Engine.migratePack(syntheticPack());
  const r = Engine.castFromEntry(t, pack, "gull");
  assert.ok(r.ok);
  eq(t.cast[0].from, { kind: "entry", pack: PACK_ID, id: "gull", name: "Gull" });
  assert.equal(t.encounters.length, 0);
});

test("190: the Condition tip kind is gm.js's alone", () => {
  const gm = readFileSync(join(ROOT, "src/ui/gm.js"), "utf8"), shared = readFileSync(join(ROOT, "src/ui/shared.js"), "utf8");
  assert.ok([...gm.matchAll(/\bTIPS\.(\w+)\s*=[^=]/g)].some(m => m[1] === "condition"), "gm.js adds TIPS.condition");
  assert.ok(!/^  condition:/m.test(/const TIPS = \{([\s\S]*?)\n\};/.exec(shared)[1]), "shared.js must not define its own");
});

// ── Fix round (review of #126) ─────────────────────────────────────────
test("189: Dying at Reset follows the sheet (Decision 220): the check every time, and a mark per source that ticks", () => {
  const { t, e } = encTable();
  const W = D.damageRules.whileDying;
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8 }), c = addPc(t, e, "C", { order: 7 });
  for (const id of [a, b, c]) Engine.participantAddCondition(t, e, id, { id: "dying" });
  Engine.participantAddCondition(t, e, a, { id: "bleeding" });
  Engine.participantAddCondition(t, e, c, { id: "burning" });
  assert.ok(Engine.startEncounter(t, e).ok);
  const r = Engine.resolveEncounterReset(t, e, { sources: { [c]: { 1: 0 } } });
  assert.ok(r.ok);
  const [ra, rb, rc] = r.rows;
  assert.equal(ra.dying, W.resetCheck, "Dying + Bleeding: the check is asked beside the mark");
  assert.equal(ra.dyingMarks, 1); assert.equal(ra.dyingText, W.text);
  assert.equal(rb.dying, W.resetCheck, "Dying alone: the check is asked");
  assert.equal(rb.dyingMarks, 0); assert.equal(rb.dyingText, null);
  assert.equal(rc.dying, W.resetCheck, "Dying + Burning entered as 0: nothing ticked, the check alone");
  assert.equal(rc.dyingMarks, 0);
  const again = Engine.resolveEncounterReset(t, e, { sources: { [c]: { 1: 4 } } }).rows[2];
  assert.deepEqual([again.dying, again.dyingMarks], [W.resetCheck, 1]);
  assert.ok(!JSON.stringify(r).includes(W.resetText) && !JSON.stringify(r).includes(W.playerNote), "resetText or playerNote reached a row");
  const before = JSON.stringify(t);
  Engine.applyEncounterReset(t, e, {}, {});
  assert.equal(JSON.stringify(t), before, "a refusal changes nothing");
  Engine.nextTurn(t, e); Engine.nextTurn(t, e); Engine.nextTurn(t, e);
  Engine.applyEncounterReset(t, e, { sources: { [c]: { 1: 4 } } });
  assert.equal(rowOf(t, e, a).conditions.find(x => x.id === "dying").marks, 0, "the app applied a Death Mark");
});

test("189: the turn follows who has acted, not a place in the sort", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 10 }), b = addPc(t, e, "B", { order: 8 }), c = addPc(t, e, "C", { order: 5 });
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.deepEqual(plain(encOf(t, e).acted), []);
  Engine.nextTurn(t, e);
  assert.equal(encOf(t, e).turn, b);
  Engine.editParticipant(t, e, c, { order: 20 });   // the repro: the 5 is raised to 20 after two rows
  const r = Engine.nextTurn(t, e);
  assert.equal(r.reset, undefined, "the raised row was skipped");
  assert.equal(encOf(t, e).turn, c);
  assert.equal(Engine.nextTurn(t, e).reset, true);
  eq(encOf(t, e).acted.slice().sort(), [a, b, c].sort());
  // An acted row lowered below the active one doesn't act twice.
  const x = encTable(); const p = addPc(x.t, x.e, "P", { order: 10 }), q = addPc(x.t, x.e, "Q", { order: 8 }), s = addPc(x.t, x.e, "S", { order: 5 });
  Engine.startEncounter(x.t, x.e); Engine.nextTurn(x.t, x.e);
  Engine.editParticipant(x.t, x.e, p, { order: 1 });
  Engine.nextTurn(x.t, x.e);
  assert.equal(encOf(x.t, x.e).turn, s);
  assert.equal(Engine.nextTurn(x.t, x.e).reset, true, "P acted twice");
  void q;
});

test("189: Delay doesn't mark the row it leaves; Finish and Start clear who acted; removal picks the same way", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8 }), c = addPc(t, e, "C", { order: 7 });
  Engine.startEncounter(t, e);
  assert.ok(Engine.setTurn(t, e, c).ok);
  assert.deepEqual(plain(encOf(t, e).acted), [], "Delay marked the row it left");
  Engine.nextTurn(t, e);
  eq(encOf(t, e).acted, [c]); assert.equal(encOf(t, e).turn, a, "A still hasn't acted");
  // removing the active row picks the first that hasn't acted
  assert.ok(Engine.removeParticipant(t, e, a).ok);
  assert.equal(encOf(t, e).turn, b);
  // removing an acted row drops it from acted
  assert.ok(Engine.removeParticipant(t, e, c).ok);
  eq(encOf(t, e).acted, []);
  Engine.nextTurn(t, e); assert.equal(encOf(t, e).turn, null);
  Engine.applyEncounterReset(t, e, {});
  eq(encOf(t, e).acted, []); assert.equal(encOf(t, e).turn, b);
  Engine.nextTurn(t, e); Engine.endEncounter(t, e);
});

test("189: setTurn refuses at Reset, and a Reset with everyone Out refuses instead of starting another round", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8 });
  Engine.startEncounter(t, e); Engine.nextTurn(t, e); Engine.nextTurn(t, e);
  assert.equal(encOf(t, e).turn, null);
  const s = Engine.setTurn(t, e, a);
  assert.equal(s.ok, false); assert.equal(s.why, "Finish the round first.");
  assert.equal(encOf(t, e).turn, null);
  Engine.editParticipant(t, e, a, { out: true }); Engine.editParticipant(t, e, b, { out: true });
  const before = JSON.stringify(t);
  const r = Engine.applyEncounterReset(t, e, {});
  assert.equal(r.ok, false); assert.equal(r.why, "Everyone's out. Bring someone back or end the encounter.");
  assert.equal(JSON.stringify(t), before);
  assert.equal(encOf(t, e).round, 1);
});

test("188: the gate keeps acted only while running with real rows once each, a running round is at least 1, and a second row for one member becomes a PC row", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Dez" });
  const dez = t.cast[0].id;
  const mk = (status, extra = {}) => ({ id: "EN-AAAAAAAA", name: "x", status, round: 0, acted: ["R-AAAAAAAA", "R-AAAAAAAA", "R-ZZZZZZZZ", 5, null], turn: "R-AAAAAAAA",
    rows: [{ id: "R-AAAAAAAA", kind: "pc", name: "A" },
      { id: "R-BBBBBBBB", kind: "cast", name: "Dez", cast: { kind: "cast", id: dez, name: "Dez" } },
      { id: "R-CCCCCCCC", kind: "cast", name: "", cast: { kind: "cast", id: dez, name: "Dez Again" }, hp: 9 }], ...extra });
  t.encounters = [mk("running"), { ...mk("planned"), id: "EN-BBBBBBBB" }, { ...mk("ended"), id: "EN-CCCCCCCC" }];
  const m = Engine.migrateTable(t);
  const [run, plan, end] = m.encounters;
  eq(run.acted, ["R-AAAAAAAA"]); assert.equal(run.round, 1, "a running round is at least 1");
  eq(plan.acted, []); eq(end.acted, []); assert.equal(plan.round, 0);
  assert.equal(run.rows[1].kind, "cast");
  assert.equal(run.rows[2].kind, "pc"); assert.equal(run.rows[2].cast, null); assert.equal(run.rows[2].name, "Dez Again");
  eq(Engine.migrateTable(m), m);
  assert.equal(JSON.stringify(Engine.migrateTable({ meta: {}, encounters: [{ status: "running", acted: "x", rows: [{ id: "R-AAAAAAAA" }] }] }).encounters[0].acted), "[]");
});

test("188: a PC row's HP and Health Levels stay whole numbers of 1 or more", () => {
  const { t, e } = encTable();
  const p = addPc(t, e, "P", { hp: "7", levels: 1 });
  eq([rowOf(t, e, p).hp, rowOf(t, e, p).levels], [7, 1]);
  Engine.editParticipant(t, e, p, { hp: -2, levels: 0 });
  eq([rowOf(t, e, p).hp, rowOf(t, e, p).levels], [null, null]);
});

// ── The hit (Decisions 191–192) ─────────────────────────────────────────────
// An NPC row is hit by the sheet's own pipeline on a stand-in; a PC row takes what got through.
function hitTable(block = {}) {
  const { t, e } = encTable();
  const pack = Engine.migratePack(syntheticPack());
  Object.assign(pack.entries.find(x => x.id === "gull").block, block);
  const id = Engine.participantFromEntry(t, e, pack, "gull").id;
  return { t, e, id };
}
const JACKET = ["Leather Jacket (PROT 1d4, RES +2, INT 10, Medium Coverage, Uncommon, 1 mod, 175Ç)"];
const shot = (over = {}) => ({ damage: 12, damageType: "ballistic", category: "regular", location: "torso", ...over });

test("191: the hit's rows keep Massive levels and armor wear, and a 0.5 table opens with none of either", () => {
  const { t, e, id } = hitTable();
  const pc = addPc(t, e, "P", { hp: 10 });
  for (const r of [rowOf(t, e, id), rowOf(t, e, pc)]) eq([r.massive, r.armorLoss, r.scrapped], [0, 0, false]);
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.5";
  for (const r of old.encounters[0].rows) { delete r.massive; delete r.armorLoss; delete r.scrapped; }
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m, Engine.migrateTable(t), "a 0.5 table is a 0.6 table with nothing worn or gone");
});

test("191: encounterArmor reads the Gear catalog by name, apostrophes folded, and shows what it can't match", () => {
  let a = Engine.encounterArmor({ armor: JACKET });
  assert.equal(a.piece.id, "leather-jacket");
  eq(a.stops, { prot: 3, res: 2 }, "1d4 + 2 stops 5: the Codex's own example");
  assert.equal(a.extra, "");
  assert.equal(Engine.encounterArmor({ armor: ["Road Warrior’s Jacket (PROT 1d4, RES +6, INT 10)"] }).piece.id, "road-warriors-jacket");
  a = Engine.encounterArmor({ armor: ["Kevlar Vest (PROT 1d6, RES +2, INT 20)"] });
  eq(a.stops, { prot: 4, res: 2 });
  a = Engine.encounterArmor({ armor: ["DarkSun Elite Undershirt (PROT 1d8, RES +2, INT 30, Light Coverage) — preparation has its privileges"] });
  eq(a.stops, { prot: 5, res: 2 });
  assert.equal(a.extra, "preparation has its privileges");
  a = Engine.encounterArmor({ armor: ["Leather Jacket (PROT 1d4, RES +2) over integrated subdermal plating"] });
  assert.equal(a.extra, "over integrated subdermal plating");
  a = Engine.encounterArmor({ armor: ["Layered Street Clothes (PROT 1d4, RES +2, INT 10)"] });
  assert.equal(a.piece.id, "layered-street-clothes"); eq(a.stops, { prot: 3, res: 2 });
  a = Engine.encounterArmor({ armor: ["Patched Overcoat (PROT 1d4, RES +2, INT 10)"] });
  assert.equal(a.piece, null); assert.equal(a.stops, null); assert.equal(a.line, "Patched Overcoat (PROT 1d4, RES +2, INT 10)");
  a = Engine.encounterArmor({ armor: ["Patched Overcoat (PROT 1d4)", "Kevlar Vest (PROT 1d6)", "Leather Jacket (PROT 1d4)"] });
  assert.equal(a.piece.id, "kevlar-vest", "the first line the catalog knows");
  a = Engine.encounterArmor({ armor: ["Leather Jacket (PROT 1d4)", "Kevlar Vest (PROT 1d6)"] });
  assert.equal(a.piece.id, "leather-jacket", "the first matched wins");
  for (const b of [null, undefined, {}, { armor: [] }, { armor: ["", "  "] }, { armor: [5, null] }, "x"]) {
    const n = Engine.encounterArmor(b);
    eq([n.line, n.piece, n.extra, n.stops], [null, null, "", null], JSON.stringify(b));
  }
  assert.equal(Engine.encounterArmor({ armor: ["<img onerror=x>"] }).piece, null);
});

test("191: an NPC row's Health is the stand-in's, and it matches npc() at every BOD", () => {
  for (let bod = 1; bod <= 14; bod++) {
    const { t, e, id } = hitTable({ stats: { BOD: bod } });
    const want = Engine.npc(rowOf(t, e, id).block).health, h = viewRow(t, e, id).health;
    eq([h.total, h.levels, h.levelsLeft], [want.total, want.levels, want.levels], `BOD ${bod}`);
    assert.equal(h.left, want.total);
  }
});

test("191: resolveEncounterHit: refuses a row with no BOD, an ended encounter, and passes resolveHit's words through", () => {
  const { t, e, id } = hitTable({ stats: { BOD: null } });
  assert.match(Engine.resolveEncounterHit(t, e, id, shot()).why, /no BOD.*Use Hurt\./);
  assert.equal(viewRow(t, e, id).canHit, false);
  const h = hitTable({ armor: JACKET });
  assert.equal(viewRow(h.t, h.e, h.id).canHit, true);
  const words = [[{ damage: "" }, "Enter the damage."], [{ damage: -1 }, "Enter the damage."], [{ damageType: "nope" }, "Choose a damage type."], [{ category: "nope" }, "Choose Regular, Withering or Massive."]];
  for (const [over, why] of words) eq(Engine.resolveEncounterHit(h.t, h.e, h.id, shot(over)), { ok: false, why });
  assert.equal(Engine.resolveEncounterHit(h.t, h.e, "R-ZZZZZZZZ", shot()).why, "No such row.");
  assert.equal(Engine.resolveEncounterHit(h.t, "EN-ZZZZZZZZ", h.id, shot()).why, "No such encounter.");
  Engine.endEncounter(h.t, h.e);
  assert.match(Engine.resolveEncounterHit(h.t, h.e, h.id, shot()).why, /has ended/);
});

test("191: resolveEncounterHit uses the static PROT, ignores the GM's, and is pure", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  const before = JSON.stringify(t);
  const r = Engine.resolveEncounterHit(t, e, id, shot({ protRoll: 4 }));
  assert.equal(r.ok, true);
  eq([r.prot, r.res, r.absorbed, r.through, r.levelsLost], [3, 2, 5, 7, 0]);
  assert.equal(r.armor.name, "Leather Jacket"); assert.equal(r.armor.stops.prot, 3); assert.equal(r.armor.integrityBefore, 10);
  assert.equal(JSON.stringify(t), before, "nothing written");
  assert.equal(Engine.resolveEncounterHit(t, e, id, shot({ protRoll: 1 })).through, 7, "the roll is ignored");
});

test("191: the adapter against the sheet: the same BOD and piece, the same hit, the same answer", () => {
  const { t, e, id } = hitTable({ armor: JACKET, stats: { BOD: 8 } });
  const ch = Engine.newCharacter();
  ch.stats.BOD.base = 8;
  ch.armor = [{ id: "leather-jacket", worn: true }];
  const cases = [shot(), shot({ damage: 3 }), shot({ damage: 40, damageType: "blade" }), shot({ damage: 12, damageType: "energy" }), shot({ ap: true }),
    shot({ location: "head" }), shot({ location: "left-arm" }), shot({ damage: 25, category: "massive" }), shot({ damage: 12, category: "withering" })];
  for (const c of cases) {
    const sheet = Engine.resolveHit(ch, { ...c, protRoll: 3 }), row = Engine.resolveEncounterHit(t, e, id, c);
    for (const k of ["absorbed", "through", "levelsLost", "soaked", "integrityLost", "scrap", "covered", "location", "prot", "res", "resSkipped"])
      assert.equal(row[k], sheet[k], `${k} for ${JSON.stringify(c)}`);
    eq(row.after.lost, sheet.after.lost); eq(row.prompts, sheet.prompts);
  }
});

test("191: applyEncounterHit: damage, Massive and wear land on the row", () => {
  let { t, e, id } = hitTable({ armor: JACKET });
  assert.ok(Engine.applyEncounterHit(t, e, id, shot(), {}).ok);
  eq([rowOf(t, e, id).damage, rowOf(t, e, id).massive, rowOf(t, e, id).armorLoss, rowOf(t, e, id).scrapped], [7, 0, 0, false]);
  assert.ok(Engine.applyEncounterHit(t, e, id, shot({ damage: 4 }), {}).ok);
  eq([rowOf(t, e, id).damage, rowOf(t, e, id).armorLoss], [7, 1], "a soaked hit costs 1 INT and no HP");
  let v = viewRow(t, e, id);
  eq([v.armor.integrity, v.armor.integrityMax, v.armor.compromised], [9, 10, false]);
  // Massive: 25 strips the piece to 0 (scrap) and costs 2 levels, and 1 more for the armor going.
  assert.ok(Engine.applyEncounterHit(t, e, id, shot({ damage: 25, category: "massive" }), {}).ok);
  v = viewRow(t, e, id);
  eq([rowOf(t, e, id).massive, rowOf(t, e, id).scrapped, v.armor.integrity, v.armor.compromised, v.health.gone], [3, true, 0, true, 3]);
  eq([v.health.levels, v.health.levelsLeft], [8, 8 - 3 - Math.floor(7 / 5)]);
  assert.equal("witheringDamage" in rowOf(t, e, id), false);
  // Compromised: RES is gone; PROT 3 only.
  ({ t, e, id } = hitTable({ armor: JACKET }));
  rowOf(t, e, id).armorLoss = 10; rowOf(t, e, id).armorId = "leather-jacket";
  const r = Engine.resolveEncounterHit(t, e, id, shot());
  eq([r.res, r.resSkipped, r.absorbed, r.through], [0, "compromised", 3, 9]);
  // AP skips RES; an uncovered location skips the armor.
  ({ t, e, id } = hitTable({ armor: JACKET }));
  const ap = Engine.resolveEncounterHit(t, e, id, shot({ ap: true }));
  eq([ap.resSkipped, ap.through], ["ap", 9]);
  // (A head hit doubles now, Decision 236: P20b 5 pins it. An uncovered leg is the plain case.)
  const head = Engine.resolveEncounterHit(t, e, id, shot({ location: "left-leg" }));
  eq([head.covered, head.through], [false, 12]);
  // An unmatched armor line stops nothing.
  ({ t, e, id } = hitTable({ armor: ["Patched Overcoat (PROT 1d4, RES +2, INT 10)"] }));
  const bare = Engine.resolveEncounterHit(t, e, id, shot());
  eq([bare.covered, bare.through, bare.armor.piece], [false, 12, null]);
});

test("192: a hit's Conditions: an old one keeps its source and rounds, a new one takes the From, a location one lands where the hit did", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  assert.ok(Engine.participantAddCondition(t, e, id, { id: "burning", source: "Rook's torch", rounds: 3 }).ok);
  const r = Engine.applyEncounterHit(t, e, id, shot({ from: "  Rook's SMG " }), { conditions: ["bleeding", "unconscious"] });
  assert.ok(r.ok);
  const cs = rowOf(t, e, id).conditions;
  eq(cs[0], { id: "burning", source: "Rook's torch", rounds: 3 });
  assert.equal(cs[1].id, "bleeding"); assert.equal(cs[1].source, "Rook's SMG"); assert.equal(cs[1].rounds, null);
  assert.equal(cs.length, 2, "only what the hit offers: unconscious isn't a ballistic Condition");
  const inj = hitTable({ armor: JACKET });
  Engine.applyEncounterHit(inj.t, inj.e, inj.id, shot({ damage: 25, category: "massive", location: "left-arm", from: "A gun" }), { conditions: ["injured"] });
  const c = rowOf(inj.t, inj.e, inj.id).conditions.find(x => x.id === "injured");
  assert.equal(c.location, "left-arm"); assert.equal(c.source, "A gun");
});

test("192: Shock and At Zero are offered, never forced: Failed adds the Conditions, unanswered adds nothing", () => {
  const big = shot({ damage: 30, from: "Rook" });
  let { t, e, id } = hitTable({ armor: JACKET });
  const p = Engine.resolveEncounterHit(t, e, id, big).prompts;
  assert.ok(p.shock, "25 through is five levels of eight");
  assert.equal(p.atZero, null);
  assert.ok(Engine.applyEncounterHit(t, e, id, big, {}).ok);
  eq(rowOf(t, e, id).conditions, [], "unanswered adds nothing");
  ({ t, e, id } = hitTable({ armor: JACKET }));
  Engine.applyEncounterHit(t, e, id, big, { shock: "fail" });
  eq(rowOf(t, e, id).conditions.map(c => [c.id, c.source, c.rounds]), [["unconscious", "Rook", null], ["prone", "Rook", null]]);
  // To zero: unanswered, the row reads Down with nothing added; Failed adds Dying.
  ({ t, e, id } = hitTable({ armor: JACKET }));
  const zero = shot({ damage: 60 });
  assert.ok(Engine.resolveEncounterHit(t, e, id, zero).prompts.atZero);
  Engine.applyEncounterHit(t, e, id, zero, {});
  assert.equal(viewRow(t, e, id).health.down, true); eq(rowOf(t, e, id).conditions, []);
  ({ t, e, id } = hitTable({ armor: JACKET }));
  Engine.applyEncounterHit(t, e, id, zero, { atZero: "fail" });
  eq(rowOf(t, e, id).conditions.map(c => c.id), ["dying"]);
  ({ t, e, id } = hitTable({ armor: JACKET }));
  Engine.applyEncounterHit(t, e, id, zero, { atZero: "pass" });
  eq(rowOf(t, e, id).conditions.map(c => c.id), ["unconscious", "prone"]);
});

test("192: a hit while Dying is a Death Mark, and the Dying entry keeps its source and rounds", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  assert.ok(Engine.participantAddCondition(t, e, id, { id: "dying", source: "Rook", rounds: 4 }).ok);
  rowOf(t, e, id).damage = 60;
  const r = Engine.resolveEncounterHit(t, e, id, shot());
  assert.ok(r.prompts.deathMark); assert.equal(r.prompts.atZero, null, "already Dying");
  Engine.applyEncounterHit(t, e, id, shot(), {});
  const d = rowOf(t, e, id).conditions[0];
  eq([d.id, d.marks, d.source, d.rounds], ["dying", 1, "Rook", 4]);
  Engine.applyEncounterHit(t, e, id, shot(), {});
  assert.equal(rowOf(t, e, id).conditions[0].marks, 2);
});

test("191: the re-resolve: a row that changed under an open panel is hit as it is now, and a refusal writes nothing", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  Engine.participantAddCondition(t, e, id, { id: "dying" });
  const hit = shot({ damage: 9 });
  assert.ok(Engine.resolveEncounterHit(t, e, id, hit).prompts.deathMark);
  Engine.participantRemoveCondition(t, e, id, 0);
  Engine.applyEncounterHit(t, e, id, hit, {});
  eq(rowOf(t, e, id).conditions, [], "no Dying, so no mark, and nothing invented");
  rowOf(t, e, id).block.stats.BOD = null;
  const before = JSON.stringify(t);
  assert.equal(Engine.applyEncounterHit(t, e, id, hit, {}).ok, false);
  assert.equal(JSON.stringify(t), before, "a refused apply changes nothing, the stamp included");
  rowOf(t, e, id).block.stats.BOD = 3;
  const small = Engine.resolveEncounterHit(t, e, id, shot({ damage: 40, damageType: "blade" }));
  assert.equal(small.before.levels, 3, "the block's BOD as it is now");
});

test("191: a PC row takes what got through, on the GM's own numbers", () => {
  const { t, e } = encTable();
  const p = addPc(t, e, "P", { hp: 30, levels: 6 });
  const r = Engine.resolveEncounterHit(t, e, p, { damage: 12, damageType: "ballistic", from: "Rook" });
  eq([r.pc, r.through, r.after.left, r.after.levelsLeft, r.lostThisHit], [true, 12, 18, 4, 2]);
  eq(r.prompts.conditions, ["bleeding"]);
  assert.equal(r.prompts.shock, null);
  const a = Engine.applyEncounterHit(t, e, p, { damage: 12, damageType: "ballistic", from: "Rook" }, { conditions: ["bleeding", "unconscious"] });
  assert.ok(a.ok);
  eq([rowOf(t, e, p).damage, rowOf(t, e, p).conditions.map(c => [c.id, c.source, c.rounds])], [12, [["bleeding", "Rook", null]]]);
  const h = viewRow(t, e, p).health;
  eq([h.left, h.total, h.levelsLeft, h.levels], [18, 30, 4, 6]);
  assert.equal(viewRow(t, e, p).armor, null);
  // Massive: the Health Levels the player calls out, capped at what is left.
  const m = Engine.resolveEncounterHit(t, e, p, { damage: 99, gone: 2, damageType: "blunt", category: "massive" });
  eq([m.gone, m.through], [2, 0]);
  Engine.applyEncounterHit(t, e, p, { gone: 2, damageType: "blunt", category: "massive" }, {});
  eq([rowOf(t, e, p).massive, viewRow(t, e, p).health.gone, viewRow(t, e, p).health.left, viewRow(t, e, p).health.levelsLeft], [2, 2, 8, 2]);
  Engine.applyEncounterHit(t, e, p, { gone: 9, damageType: "blunt", category: "massive" }, {});
  assert.equal(rowOf(t, e, p).massive, 6, "capped at the levels");
  assert.equal(Engine.resolveEncounterHit(t, e, p, { gone: "", damageType: "blunt", category: "massive" }).ok, false);
  assert.equal(Engine.resolveEncounterHit(t, e, p, { damage: "", damageType: "blunt" }).why, "Enter the damage.");
  assert.equal(Engine.resolveEncounterHit(t, e, p, { damage: 3, damageType: "x" }).why, "Choose a damage type.");
});

test("192: a PC row's Shock and At Zero are reminders, and apply adds neither Condition", () => {
  const { t, e } = encTable();
  const p = addPc(t, e, "P", { hp: 30, levels: 6 });
  const r = Engine.resolveEncounterHit(t, e, p, { damage: 15, damageType: "energy" });
  assert.ok(r.prompts.shock); assert.equal(r.prompts.shock.check, "BOD Essence Check TN 8 TH 2");
  Engine.applyEncounterHit(t, e, p, { damage: 15, damageType: "energy" }, { shock: "fail", atZero: "fail", conditions: [] });
  eq(rowOf(t, e, p).conditions, []);
  const z = Engine.resolveEncounterHit(t, e, p, { damage: 15, damageType: "elemental" });
  assert.ok(z.prompts.atZero); assert.equal(z.prompts.shock, null, "down is not shock");
  Engine.applyEncounterHit(t, e, p, { damage: 15, damageType: "elemental" }, { atZero: "fail", shock: "fail" });
  eq(rowOf(t, e, p).conditions, [], "an atZero passed in is ignored");
  // Dying: a mark.
  Engine.participantAddCondition(t, e, p, { id: "dying", source: "x", rounds: 2 });
  Engine.applyEncounterHit(t, e, p, { damage: 1, damageType: "elemental" }, {});
  const d = rowOf(t, e, p).conditions[0];
  eq([d.marks, d.source, d.rounds], [1, "x", 2]);
  // No HP and no Health Levels: the damage lands with no figures.
  const bare = addPc(t, e, "Bare");
  const b = Engine.resolveEncounterHit(t, e, bare, { damage: 7, damageType: "blade" });
  eq([b.after.total, b.after.left, b.after.levels, b.after.down, b.prompts.shock, b.prompts.atZero], [null, null, null, false, null, null]);
  Engine.applyEncounterHit(t, e, bare, { damage: 7, damageType: "blade" }, {});
  assert.equal(rowOf(t, e, bare).damage, 7);
});

test("191: a PC row reads its Health as hlState does, with Massive levels, at every BOD, damage and Massive count", () => {
  for (let bod = 1; bod <= 14; bod++) {
    const ch = Engine.newCharacter();
    ch.stats.BOD.base = bod;
    const h = Engine.health(ch);
    const { t, e } = encTable();
    const p = addPc(t, e, "P", { hp: h.total, levels: h.levels });
    const row = rowOf(t, e, p);
    for (let m = 0; m <= 2; m++) for (let d = 0; d <= h.total; d++) {
      row.damage = d; row.massive = m;
      const want = Engine.hlState(ch, { damage: d, massiveLevels: m }), got = viewRow(t, e, p).health;
      const tag = `BOD ${bod} damage ${d} massive ${m}`;
      eq([got.total, got.left, got.down, got.levels, got.levelsLeft, got.gone], [want.total, want.hpLeft, want.down, want.levels, want.levels - want.lost, want.massive], tag);
      if (d % Math.max(1, h.hpPer - 1) !== 0 && d !== h.total) continue;
      for (const k of [1, h.hpPer, Math.ceil(h.total / 2), h.total]) {
        const c = Engine.newCharacter();
        c.stats = ch.stats; c.trackers.damage = d; c.trackers.massiveLevels = m;
        const sheet = Engine.resolveHit(c, { damage: k, damageType: "elemental", location: "torso" });
        const mine = Engine.resolveEncounterHit(t, e, p, { damage: k, damageType: "elemental" });
        eq([mine.after.lost, mine.after.left, mine.lostThisHit, !!mine.prompts.shock, !!mine.prompts.atZero],
           [sheet.after.lost, sheet.after.hpLeft, sheet.lostThisHit, !!sheet.prompts.shock, !!sheet.prompts.atZero], `${tag} hit ${k}`);
      }
    }
  }
});

test("191: a PC row whose HP per level no BOD gives is read by the same helper", () => {
  const { t, e } = encTable();
  const p = addPc(t, e, "P", { hp: 36, levels: 6 });
  rowOf(t, e, p).damage = 13; rowOf(t, e, p).massive = 1;
  const h = viewRow(t, e, p).health;
  eq([h.total, h.left, h.levelsLeft, h.gone, h.down], [36, 17, 3, 1, false]);
});

test("191: a row's traits are named for the active row to show, and a PC has none", () => {
  const { t, e, id } = hitTable();
  rowOf(t, e, id).block.traits = [{ name: "Cold", text: "Never flinches." }, { name: "", text: "" }, { name: "Loud", text: "" }];
  eq(viewRow(t, e, id).traits.map(k => [k.index, k.name, k.text]), [[0, "Cold", "Never flinches."], [2, "Loud", ""]]);
  const pc = addPc(t, e, "P");
  eq(viewRow(t, e, pc).traits, []);
});

test("191 (review): armor wear follows its piece: another piece in the block reads fresh, and the jacket's wear is kept", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  for (let i = 0; i < 3; i++) assert.ok(Engine.applyEncounterHit(t, e, id, shot({ damage: 3 }), {}).ok);
  eq([rowOf(t, e, id).armorLoss, rowOf(t, e, id).armorId], [3, "leather-jacket"]);
  assert.equal(viewRow(t, e, id).armor.integrity, 7);
  rowOf(t, e, id).block.armor = ["Security Rig (PROT 1d6)"];
  let a = viewRow(t, e, id).armor;
  eq([a.piece.id, a.integrity, a.integrityMax], ["security-rig", 20, 20]);
  assert.equal(Engine.resolveEncounterHit(t, e, id, shot()).armor.integrityBefore, 20, "the hit reads it fresh too");
  eq([rowOf(t, e, id).armorLoss, rowOf(t, e, id).armorId], [3, "leather-jacket"], "the wear is kept, not cleared");
  rowOf(t, e, id).block.armor = JACKET;
  assert.equal(viewRow(t, e, id).armor.integrity, 7, "back to the jacket, 7/10 again");
  // A hit that wears the new piece starts its own wear rather than adding to the old one's.
  rowOf(t, e, id).block.armor = ["Security Rig (PROT 1d6)"];
  assert.ok(Engine.applyEncounterHit(t, e, id, shot({ damage: 3 }), {}).ok);
  eq([rowOf(t, e, id).armorLoss, rowOf(t, e, id).armorId], [1, "security-rig"]);
  assert.equal(viewRow(t, e, id).armor.integrity, 19);
  // A scrapped piece's scrap goes with its id as well.
  const s = hitTable({ armor: JACKET });
  Engine.applyEncounterHit(s.t, s.e, s.id, shot({ damage: 25, category: "massive" }), {});
  assert.equal(viewRow(s.t, s.e, s.id).armor.scrapped, true);
  rowOf(s.t, s.e, s.id).block.armor = ["Security Rig (PROT 1d6)"];
  assert.equal(viewRow(s.t, s.e, s.id).armor.scrapped, false);
});

// ── The encounter's end (Decision 193) ──────────────────────────────────────
// Synthetic names only. Dez is a cast member with a block; Gull is a pack entry; Wren and Rook are the crew.
function endTable() {
  const { t, e, dez } = encTable();
  const pack = Engine.migratePack(syntheticPack());
  const dezRow = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;
  const gull = Engine.participantFromEntry(t, e, pack, "gull").id;
  const gull2 = Engine.participantFromEntry(t, e, pack, "gull").id;
  const wren = addPc(t, e, "Wren", { hp: 10, levels: 5 }), rook = addPc(t, e, "Rook");
  assert.ok(Engine.startEncounter(t, e).ok);
  return { t, e, dez, dezRow, gull, gull2, wren, rook, pack };
}
const castOf = (t, id) => t.cast.find(n => n.id === id);

test("193: encounterWrapUp reads the non-PC rows, the crew, the dice and who was hit; it never throws", () => {
  const { t, e, dezRow, wren } = endTable();
  Engine.participantDamage(t, e, dezRow, 7);
  Engine.participantDamage(t, e, wren, 3);
  const w = Engine.encounterWrapUp(t, e);
  eq(w.rows.map(x => x.kind), ["cast", "entry", "entry"], "PC rows are left out");
  const d = w.rows[0];
  eq([d.name, d.status, d.row.id], ["Dez", "alive", dezRow]);
  const hl = Engine.encounterView(t, e, []).rows.find(r => r.row.id === dezRow).health;
  eq([d.ended.left, d.ended.levels, d.ended.levelsLeft, d.ended.down, d.ended.conditions], [hl.left, hl.levels, hl.levelsLeft, hl.down, []]);
  assert.equal(d.line, `${hl.levelsLeft} of ${hl.levels} Health Levels left.`);
  eq(w.crew, ["Wren", "Rook"]);
  eq(w.hit, [{ id: wren, name: "Wren" }], "only the PC who took damage");
  eq(w.dice.map(x => x.id), Object.keys(D.armorRules.integrityLossByDifficulty), "the data's order");
  eq(w.dice[0], { id: "easy", name: "Easy", die: "1d4" });
  // A Condition and Down read into the default line.
  Engine.participantAddCondition(t, e, dezRow, { id: "bleeding", location: LOC });
  Engine.participantDamage(t, e, dezRow, 400);
  const w2 = Engine.encounterWrapUp(t, e).rows[0];
  assert.ok(w2.ended.down);
  assert.match(w2.line, /Health Levels left, Down; [A-Z]/);
  // An entry row with no BOD has no totals.
  const g = w.rows[2];
  rowOf(t, e, g.row.id).block.stats = {};
  const bare = Engine.encounterWrapUp(t, e).rows[2];
  assert.equal(bare.ended.levels, null);
  assert.equal(bare.line, "");
  // Planned, ended, unknown: empty lists, same dice.
  const p = encTable();
  for (const [tt, id] of [[p.t, p.e], [p.t, "EN-NOPE0000"], [null, "x"], [{}, "x"]]) {
    const r = Engine.encounterWrapUp(tt, id);
    eq([r.rows, r.crew, r.hit], [[], [], []]); assert.equal(r.dice.length, 4);
  }
  Engine.endEncounter(t, e);
  eq(Engine.encounterWrapUp(t, e).rows, []);
});

test("193: encounterWrapUp's crew leaves out a PC row with no name", () => {
  const { t, e } = endTable();
  Engine.addParticipant(t, e, { kind: "pc", name: "x" });
  encOf(t, e).rows[encOf(t, e).rows.length - 1].name = "   ";
  eq(Engine.encounterWrapUp(t, e).crew, ["Wren", "Rook"]);
});

test("193: endEncounter with no wrap is exactly what it was", () => {
  const { t, e } = endTable();
  const before = plain(t);
  assert.ok(Engine.endEncounter(t, e).ok);
  assert.equal(encOf(t, e).status, "ended");
  eq(t.cast, before.cast); eq(t.interactions, []);
  assert.equal(Engine.endEncounter(t, e).ok, false);
});

test("193: a cast row's line lands as a fought interaction with the crew, today and the text; blank writes the default", () => {
  const { t, e, dez, dezRow } = endTable();
  const def = Engine.encounterWrapUp(t, e).rows[0].line;
  const r = Engine.endEncounter(t, e, { rows: { [dezRow]: { line: true, text: "  " } } });
  assert.ok(r.ok, r.why);
  assert.equal(t.interactions.length, 1);
  const x = t.interactions[0];
  eq([x.kind, x.crew, x.text, x.cast.map(l => l.id)], ["fought", ["Wren", "Rook"], def, [dez.id]]);
  const d = new Date(), p = n => String(n).padStart(2, "0");
  assert.equal(x.date, `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
  eq(Engine.interactionsFor(t, dez.id).map(i => i.id), [x.id]);
  // The GM's own text wins.
  const s = endTable();
  Engine.endEncounter(s.t, s.e, { rows: { [s.dezRow]: { line: true, text: " They ran. " } } });
  assert.equal(s.t.interactions[0].text, "They ran.");
});

test("193: a status set to dead writes killed and the member reads dead; missing writes fought and missing", () => {
  const a = endTable();
  assert.ok(Engine.endEncounter(a.t, a.e, { rows: { [a.dezRow]: { line: true, status: "dead" } } }).ok);
  eq([a.t.interactions[0].kind, castOf(a.t, a.dez.id).status], ["killed", "dead"]);
  const b = endTable();
  assert.ok(Engine.endEncounter(b.t, b.e, { rows: { [b.dezRow]: { line: true, status: "missing" } } }).ok);
  eq([b.t.interactions[0].kind, castOf(b.t, b.dez.id).status], ["fought", "missing"]);
  // A status with the line off still changes; no line is written.
  const c = endTable();
  Engine.endEncounter(c.t, c.e, { rows: { [c.dezRow]: { line: false, status: "gone" } } });
  eq([c.t.interactions.length, castOf(c.t, c.dez.id).status], [0, "gone"]);
});

test("193: a kept entry row is a new member first in the cast, with a copy of the row's block, and the line links them", () => {
  const { t, e, gull, gull2, pack } = endTable();
  const castBefore = t.cast.length;
  const r = Engine.endEncounter(t, e, { rows: { [gull]: { keep: true, name: "  Old Gull ", status: "missing", line: true, text: "Got away." } } }, [pack]);
  assert.ok(r.ok, r.why);
  assert.equal(r.kept.length, 1);
  const m = t.cast[0];
  eq([m.id, t.cast.length], [r.kept[0], castBefore + 1]);
  eq([m.name, m.status], ["Old Gull", "missing"]);
  eq(m.from, { kind: "entry", pack: pack.meta.id, id: "gull", name: "Gull" });
  const row = rowOf(t, e, gull);
  eq(m.block, row.block);
  const rowBlock = plain(row.block);
  m.block.stats = { BOD: 1 }; m.block.skills = [{ name: "X", total: 1 }];
  eq(row.block, rowBlock, "a copy: editing the member leaves the row's block alone");
  eq(row.kept, { kind: "cast", id: m.id, name: "Old Gull" });
  eq([t.interactions[0].cast.map(l => l.id), t.interactions[0].text, t.interactions[0].kind], [[m.id], "Got away.", "fought"]);
  assert.equal(m.flavor, pack.entries.find(x => x.id === "gull").flavor, "the entry's text when its pack is slotted");
  assert.equal(rowOf(t, e, gull2).kept, null, "an unticked row writes nothing");
  assert.equal(Engine.encounterView(t, e, []).rows.find(v => v.row.id === gull).kept.name, "Old Gull");
  // No pack slotted: the name, the block and from, no text. A blank name keeps the row's.
  const s = endTable();
  assert.ok(Engine.endEncounter(s.t, s.e, { rows: { [s.gull]: { keep: true, name: "  " } } }, []).ok);
  eq([s.t.cast[0].name, s.t.cast[0].flavor, s.t.cast[0].status, s.t.cast[0].from.id], ["Gull", "", "alive", "gull"]);
  eq(s.t.cast[0].block, rowOf(s.t, s.e, s.gull).block);
  assert.equal(s.t.interactions.length, 0, "keeping alone writes no line");
});

test("193: an unticked row writes nothing, and a wrap key that isn't a row is ignored", () => {
  const { t, e, gull } = endTable();
  const before = plain(t);
  assert.ok(Engine.endEncounter(t, e, { rows: { [gull]: { keep: false, line: false }, "R-NOPE0000": { keep: true, line: true } } }).ok);
  eq(t.cast, before.cast); eq(t.interactions, []);
});

test("193: all or nothing: an unknown status on the last row refuses and the table is unchanged", () => {
  const { t, e, dezRow, gull, gull2, pack } = endTable();
  const before = plain(t);
  const r = Engine.endEncounter(t, e, { rows: {
    [dezRow]: { line: true, status: "dead" }, [gull]: { keep: true, name: "Kept", line: true }, [gull2]: { keep: true, status: "nonsense" } } }, [pack]);
  assert.equal(r.ok, false); assert.equal(r.why, "Choose a status.");
  eq(plain(t), before);
  // Keeping a row that isn't an entry row refuses the same way.
  const o = Engine.endEncounter(t, e, { rows: { [gull]: { keep: true }, [dezRow]: { keep: true } } }, [pack]);
  assert.equal(o.why, "Only a copy from a pack can be kept.");
  eq(plain(t), before);
});

test("193: a planned encounter refuses a wrap, and an ended one refuses everything", () => {
  const p = encTable();
  assert.equal(Engine.endEncounter(p.t, p.e, { rows: {} }).why, "It hasn't started, so there's nothing to wrap up.");
  assert.equal(encOf(p.t, p.e).status, "planned");
  assert.ok(Engine.endEncounter(p.t, p.e).ok, "a planned one still ends with no wrap");
  const { t, e } = endTable();
  Engine.endEncounter(t, e, { rows: {} });
  assert.equal(Engine.endEncounter(t, e, { rows: {} }).ok, false);
  assert.equal(Engine.endEncounter(t, e).ok, false);
});

test("193: removeCastMember writes the name into a kept link; the ended row reads gone", () => {
  const { t, e, gull, pack } = endTable();
  const r = Engine.endEncounter(t, e, { rows: { [gull]: { keep: true, name: "Old Gull" } } }, [pack]);
  Engine.editCastMember(t, r.kept[0], { name: "Renamed Gull" });
  Engine.removeCastMember(t, r.kept[0]);
  eq(rowOf(t, e, gull).kept, { kind: "cast", id: r.kept[0], name: "Renamed Gull" });
  const k = Engine.encounterView(t, e, []).rows.find(v => v.row.id === gull).kept;
  eq(k, { name: "Renamed Gull", gone: true });
});

test("193: the kinds are eight, and a 0.6 table opens as 0.7 with no row kept and everything else the same", () => {
  assert.equal(KINDS.length, 8);
  const x = Engine.migrateTable({ interactions: [{ kind: "fought", text: "a" }, { kind: "bogus", text: "b" }] });
  eq(x.interactions.map(i => i.kind), ["fought", null]);
  const { t, gull } = endTable();
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.6";
  for (const en of old.encounters) for (const r of en.rows) delete r.kept;
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  assert.ok(m.encounters[0].rows.every(r => r.kept === null));
  eq(m, Engine.migrateTable(t));
  // The gate: kept is a link on an entry row, else null.
  const h = plain(t);
  h.encounters[0].rows.find(r => r.id === gull).kept = { kind: "cast", id: "C-AAAAAAAA", name: "Gone" };
  h.encounters[0].rows.find(r => r.kind === "cast").kept = { kind: "cast", id: "C-AAAAAAAA" };
  const g = Engine.migrateTable(h);
  assert.equal(g.encounters[0].rows.find(r => r.id === gull).kept.name, "Gone");
  assert.ok(g.encounters[0].rows.filter(r => r.kind !== "entry").every(r => r.kept === null));
});

// ── S10c review round 1 ─────────────────────────────────────────────────────
test("193 (review): anyone hit is listed for wear, by their armor or their body, and Heal never takes it back", () => {
  const { t, e, wren, rook } = endTable();
  const three = addPc(t, e, "Nyx", { hp: 10, levels: 5 });
  eq(Engine.encounterWrapUp(t, e).hit, [], "nobody hit yet");
  // A hit the armor stops entirely: nothing through, still hit.
  const a = Engine.applyEncounterHit(t, e, wren, { damage: 0, damageType: "ballistic", category: "regular", location: "torso" }, {});
  assert.ok(a.ok, a.why);
  assert.equal(rowOf(t, e, wren).damage, 0);
  eq(Engine.encounterWrapUp(t, e).hit.map(h => h.name), ["Wren"]);
  // A hit healed back to zero is still a hit.
  Engine.participantDamage(t, e, rook, 4); Engine.participantDamage(t, e, rook, -4);
  assert.equal(rowOf(t, e, rook).damage, 0);
  eq(Engine.encounterWrapUp(t, e).hit.map(h => h.name), ["Wren", "Rook"]);
  // A Heal alone hits nobody, and a PC never hit is not listed.
  Engine.participantDamage(t, e, three, -3);
  assert.equal(rowOf(t, e, three).struck, false);
  eq(Engine.encounterWrapUp(t, e).hit.map(h => h.name), ["Wren", "Rook"]);
  // Massive alone counts, and so does an NPC's hit (the flag is every row's).
  const { t: u, e: f, dezRow } = endTable();
  assert.ok(Engine.applyEncounterHit(u, f, dezRow, { damage: 9, damageType: "ballistic", category: "regular", location: "torso" }, {}).ok);
  assert.equal(rowOf(u, f, dezRow).struck, true);
});

test("193 (review): a 0.6 table opens with struck: false on every row, and struck comes out a boolean", () => {
  const { t } = endTable();
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.6";
  for (const en of old.encounters) for (const r of en.rows) { delete r.kept; delete r.struck; }
  const m = Engine.migrateTable(old);
  assert.ok(m.encounters[0].rows.every(r => r.struck === false));
  eq(m, Engine.migrateTable(t));
  for (const [v, want] of [["true", false], [1, false], [{}, false], [true, true], [null, false]]) {
    const h = plain(t); h.encounters[0].rows[0].struck = v;
    assert.equal(Engine.migrateTable(h).encounters[0].rows[0].struck, want, JSON.stringify(v));
  }
});

test("193 (review): killed only when this fight moves the member to dead", () => {
  const a = endTable();
  Engine.editCastMember(a.t, a.dez.id, { status: "dead" });
  assert.ok(Engine.endEncounter(a.t, a.e, { rows: { [a.dezRow]: { line: true } } }).ok);
  assert.equal(a.t.interactions[0].kind, "fought", "already dead: the crew didn't kill them here");
  const b = endTable();
  assert.ok(Engine.endEncounter(b.t, b.e, { rows: { [b.dezRow]: { line: true, status: "dead" } } }).ok);
  assert.equal(b.t.interactions[0].kind, "killed");
  const c = endTable();
  assert.ok(Engine.endEncounter(c.t, c.e, { rows: { [c.gull]: { keep: true, status: "dead", line: true } } }, [c.pack]).ok);
  eq([c.t.interactions[0].kind, c.t.cast[0].status], ["killed", "dead"]);
  // Already dead and set to dead again: no kill either.
  const d = endTable();
  Engine.editCastMember(d.t, d.dez.id, { status: "dead" });
  assert.ok(Engine.endEncounter(d.t, d.e, { rows: { [d.dezRow]: { line: true, status: "dead" } } }).ok);
  assert.equal(d.t.interactions[0].kind, "fought");
});

// ── The Werewolf's Major Milestones (crb-v4-sync P3b, Decision 199) ──
const WWMAJ = () => WWD().growth.majorMilestones;
const withMajors = (ch, ...ids) => { ids.forEach(id => ch.progression.milestones.major.push({ id, date: "2026-10-08" })); return ch; };

test("Decision 199: each Origin is offered the shared Majors, the open and earned ones, and its own, never another Origin's", () => {
  const shared = D.milestones.majorGeneral.map(m => m.id);
  const anyOrigin = WWMAJ().filter(m => !m.prerequisites.specialization).map(m => m.id);
  assert.equal(anyOrigin.length, 9, "the open four and the earned five");
  for (const o of WWD().specialization.options) {
    const own = WWMAJ().filter(m => (m.prerequisites.specialization || []).includes(o.id)).map(m => m.id);
    assert.equal(own.length, 7, `${o.name} has ${own.length} of its own, with its capstone`);
    const offered = Engine.majorOffered(werewolf(o.id)).map(m => m.id);
    same([...offered].sort(), [...WWMAJ().filter(m => anyOrigin.includes(m.id) || own.includes(m.id)).map(m => m.id)].sort(), `${o.name} is offered the wrong Majors`);
  }
  assert.equal(Engine.majorOffered(werewolf(null)).length, 29, "a Werewolf with no Origin yet doesn't see all of them");
  same(Engine.majorOffered(subject()).map(m => m.id), [], "an Arcanist has no Majors listed yet (Decision 217)");
  const clash = WWMAJ().map(m => m.id).filter(id => shared.includes(id));
  same(clash, [], "a Werewolf Major's id collides with a shared one; progression stores bare ids");
});

test("Decision 199: a Werewolf Major gates on its Origin, its count and the Milestone it names, and takes like any Major", () => {
  const m = id => Engine.majorById(werewolf("trueborn"), id);
  const pre = (ch, id) => Engine.majorPrereqs(ch, Engine.majorById(ch, id));
  assert.equal(pre(werewolf("trueborn"), "swift-change").ok, true);
  same(pre(werewolf("wildblood"), "swift-change").unmet, ["Trueborn"], "a Wildblood can take a Trueborn's Major");
  assert.equal(pre(werewolf("trueborn"), "between-forms").ok, false, "Between Forms didn't wait on a Major");
  assert.equal(pre(withMajors(werewolf("trueborn"), "tireless"), "between-forms").ok, true);
  same(pre(werewolf("wildblood"), "two-riders").unmet, ["Milestone: Spirit's Favor"], "Two Riders doesn't name Spirit's Favor");
  assert.equal(pre(withMajors(werewolf("wildblood"), "spirits-favor"), "two-riders").ok, true);
  const three = ["tireless", "deep-reserves", "lead-the-pack"];
  assert.equal(pre(withMajors(werewolf("trueborn"), ...three), "the-calling").ok, true, "The Calling refused a Trueborn");
  assert.equal(pre(withMajors(werewolf("wildblood"), ...three), "the-calling").ok, true, "The Calling refused a Wildblood");
  same(pre(withMajors(werewolf("forge-fang"), ...three), "the-calling").unmet, ["Trueborn or Wildblood"]);
  assert.equal(pre(withMajors(werewolf("forge-fang"), ...three), "off-the-leash").ok, true);
  assert.ok(m("the-calling"), "The Calling isn't in the pool");

  const ch = werewolf("trueborn");
  ch.progression.milestonePoints = 100;
  assert.equal(Engine.takeMilestone(ch, "major", "swift-change").ok, true, "a Werewolf can't take its own Major");
  assert.equal(Engine.takeMilestone(ch, "major", "hardline-shift").ok, false, "a Trueborn took a Forge Fang's Major");
  assert.equal(Engine.takeMilestone(subject(), "major", "swift-change").ok, false, "an Arcanist took a Werewolf's Major");
});

test("Decision 199: Tireless adds 2 RoU and Deep Reserves 5 SFR, once each, and nobody else's SFR moves", () => {
  const before = Engine.sfr(werewolf("trueborn"));
  const ch = withMajors(werewolf("trueborn"), "tireless", "deep-reserves");
  const after = Engine.sfr(ch);
  assert.equal(after.rou, before.rou + 2);
  assert.equal(after.value, before.value + 5);
  withMajors(ch, "tireless");
  assert.equal(Engine.sfr(ch).rou, before.rou + 2, "a Major listed twice counted twice");
  assert.equal(Engine.panelMax(ch, WWD().coreMechanic.panels.find(p => p.id === "sfr")), before.value + 5, "the SFR tracker's max didn't move");
});

test("Decision 199: Hardline Shift makes the shift's HL ordinary damage, Iron Jaw tags the claws AP, Clear Head turns Feral Mind's bar into -2", () => {
  const ff = () => werewolf("forge-fang", { base: 8 });
  same(Engine.setToggle(withMajors(ff(), "hardline-shift"), "form", "Werewolf").cost, { hl: 1, hp: 7, withering: false, category: "Regular" }, "Hardline Shift still writes Withering");
  const hs = withMajors(ff(), "hardline-shift");
  Engine.setToggle(hs, "form", "Werewolf");
  assert.equal(hs.trackers.witheringDamage, 0, "the HL was recorded as Withering");
  assert.equal(hs.trackers.damage, 7);

  const jaw = withMajors(werewolf("trueborn"), "iron-jaw");
  jaw.panelData = { form: "Werewolf" };
  same(Engine.formView(jaw).weapons.map(w => [w.name, w.tags]), [["Claws", ["AP"]], ["Fangs", ["AP"]]]);
  const bare = werewolf("trueborn"); bare.panelData = { form: "Werewolf" };
  same(Engine.formView(bare).weapons.map(w => w.tags), [[], []], "claws carry AP without Iron Jaw");

  const tech = D.skills.find(s => s.primaryStat === "TECH").id;
  const clear = withMajors(werewolf("trueborn"), "clear-head");
  const human = Engine.skillLine(clear, tech).checkBonus;
  clear.panelData = { form: "Werewolf" };
  const l = Engine.skillLine(clear, tech);
  assert.equal(l.barred, null, "Clear Head left the TECH skill barred");
  assert.equal(l.formPenalty, -2);
  assert.equal(l.checkBonus, human - 2);
  bare.panelData = { form: "Werewolf" };
  assert.ok(Engine.skillLine(bare, tech).barred, "Feral Mind stopped barring TECH without Clear Head");
  same(Engine.formView(clear).changedBy.map(c => c.name), ["Clear Head"], "the form doesn't say what changed it");
});

test("Decision 199: a taken Werewolf Major resolves for a Werewolf, and versionCheck names one held by anyone else or with a junk id", () => {
  const issues = ch => Engine.versionCheck(ch).filter(x => /Major Milestone/.test(x));
  same(issues(withMajors(werewolf("trueborn"), "swift-change")), [], "a Werewolf's own Major reads as missing");
  const gone = id => D.appCopy.orphanLine.replace("{kind}", "Major Milestone").replace("{name}", id);
  same(issues(withMajors(subject(), "swift-change")), [gone("swift-change")]);
  same(issues(withMajors(werewolf("trueborn"), "<b>gone</b>")), [gone("<b>gone</b>")]);
  assert.equal(Engine.majorById(werewolf("trueborn"), "swift-change").name, "Swift Change");
  assert.equal(Engine.grants(withMajors(werewolf("trueborn"), "<b>gone</b>", "")).rou, 0, "a junk Major id granted something");
});

// ── The Vampire (0413): Base Powers, Bloodline choices, the Thirst, Pain
// Immunity (crb-v4-sync P4, Decisions 200–202) ───────────────────────────

const VAD = () => D.archetypes.find(a => a.id === "vampire");
function vampire(bloodline, { pl = "shadows", bod = 6, locked = true } = {}) {
  const ch = subject({ bod });
  ch.identity.archetype = "vampire";
  ch.creation.powerLevel = pl;
  ch.creation.locked = locked;
  ch.archetypeChoices.specialization = bloodline ? [bloodline] : [];
  return ch;
}
const vErrors = ch => Engine.validate("archetype", ch).filter(i => i.level === "error").map(i => i.msg);

test("Decisions 200, 215, 240: Base Powers take each of the Bloodline's powers once, at rank 1, never an Innate one, whatever Max Starting Rank is", () => {
  const ch = vampire("strigoi", { pl: "street", locked: false });   // 2 Base Powers, Max Starting Rank 1
  const st = Engine.basePowerState(ch);
  same([st.count, st.cap, st.spent, st.left], [2, 1, 0, 2]);
  same(st.rows.map(r => r.origin || "innate").filter((x, i, a) => a.indexOf(x) === i), ["strigoi"], "another Bloodline's or an Innate power is offered");
  const held = () => Engine.powerRanks(ch).filter(p => p.kind === "archetype" && !p.learn).map(p => `${p.id}:${p.rank}`);
  same(held(), ["bestial-blessings:1", "vitality-surge:1", "preternatural-speed:1", "cursed-evolution:1"], "the Innate four aren't granted at rank 1");
  assert.ok(Engine.placeBasePower(ch, "shadow-play", 1).ok);
  assert.match(Engine.placeBasePower(ch, "shadow-play", 1).why, /yours already: a Base Power takes a power once, at rank 1/);
  assert.match(Engine.placeBasePower(ch, "iron-hide", 1).why, /isn't one you can take/, "an Upyr power on a Strigoi");
  assert.match(Engine.placeBasePower(ch, "bestial-blessings", 1).why, /Innate powers aren't bought/);
  assert.match(Engine.placeBasePower(ch, "preternatural-speed", 1).why, /Innate powers aren't bought/);
  assert.ok(Engine.placeBasePower(ch, "veil-of-night", 1).ok);
  assert.match(Engine.placeBasePower(ch, "bone-spines", 1).why, /No Base Powers left/);
  same(held(), ["bestial-blessings:1", "vitality-surge:1", "preternatural-speed:1", "cursed-evolution:1", "shadow-play:1", "veil-of-night:1"]);
  same(vErrors(ch).filter(m => /Base Power|rank|isn't one/.test(m)), []);
  // Taking one back never refuses.
  assert.ok(Engine.placeBasePower(ch, "shadow-play", -1).ok);
  assert.equal("shadow-play" in ch.archetypeChoices.basePowers, false);

  // World Coming Down: 5 Base Powers and Max Starting Rank 3, but each power still takes one (Iron Hide went ×3 under Decision 215).
  const w = vampire("upyr", { pl: "wcd", locked: false });
  assert.ok(Engine.placeBasePower(w, "iron-hide", 1).ok);
  assert.match(Engine.placeBasePower(w, "iron-hide", 1).why, /yours already/);
  same([Engine.basePowerState(w).cap, Engine.basePowerState(w).spent], [3, 1]);
  // A Werewolf buys the same way: its Origin's, never an Innate one (Decision 215).
  const ww = werewolf("trueborn"); ww.creation.locked = false;
  assert.match(Engine.placeBasePower(ww, "primal-leap", 1).why, /Innate powers aren't bought/);
  assert.ok(Engine.placeBasePower(ww, "apex-fury", 1).ok);
  assert.match(Engine.placeBasePower(ww, "moonlit-vitality", 1).why, /No Base Powers left/, "a Street Werewolf has one Base Power");
});

test("Decisions 200, 215, 240: validate warns of unplaced Base Powers, blocks over and out of reach, and the lock waits while one can still go", () => {
  const ch = vampire("draugur", { pl: "heroic", locked: false });   // 3 Base Powers, rank 2
  const warn = () => Engine.validate("archetype", ch).filter(i => i.pool === "basePowers").map(i => i.msg);
  same(warn(), ["3 Base Powers unplaced."]);
  assert.equal(Engine.spendable(ch, "basePowers"), true);
  assert.ok(Engine.validate("review", ch).some(i => i.level === "error" && /Base Powers unplaced\. Spend them before you lock/.test(i.msg)));
  ch.archetypeChoices.basePowers = { "battleborn-instinct": 3, "shadow-play": 1, "no-such": 1, "bestial-blessings": 1 };
  const errs = vErrors(ch);
  assert.ok(errs.includes("Base Powers overspent by 3."), errs.join(" | "));
  assert.ok(errs.includes("Battleborn Instinct has 3 Base Powers. One takes it at rank 1: take 2 back, and raise it with CP."));
  assert.ok(errs.includes("Shadow Play (Masked) isn't one of your powers. Take back its Base Power."));
  assert.ok(errs.includes("no-such isn't one of your powers. Take back its Base Power."));
  assert.ok(errs.includes("Bestial Blessings isn't one of your powers. Take back its Base Power."), "a Base Power in an Innate power");
  // A power held only through a stray rank isn't held at all.
  assert.equal(Engine.powerRanks(ch).some(p => p.id === "shadow-play"), false);
  ch.archetypeChoices.basePowers = { "battleborn-instinct": 1, "odins-aegis": 1, "deathless-resilience": 1 };
  same(warn(), []);
  assert.equal(Engine.spendable(ch, "basePowers"), false);
  // An archetype that doesn't buy has no state and no check; a Werewolf buys now (Decision 215).
  assert.equal(Engine.basePowerState(subject()), null);
  assert.equal(Engine.basePowerState(werewolf("trueborn")).count, 1);
});

test("Decisions 200, 215: a power with no ranks is held at 1 and never raised; a ranked one raises on powerIpe at rank × 20", () => {
  const ch = vampire("draugur", { pl: "heroic" });
  ch.archetypeChoices.basePowers = { "deathless-resilience": 1, "battleborn-instinct": 2 };
  assert.match(Engine.ipCost(ch, "power", "deathless-resilience").why, /has no ranks/);
  ch.progression.ip.earned = 500;
  const c = Engine.ipCost(ch, "power", "battleborn-instinct");
  same([c.from, c.to, c.cost], [2, 3, D.ip.powerIncreaseCost.perRank * 2]);
  assert.ok(Engine.spendIP(ch, "power", "battleborn-instinct").ok);
  same([rankOf(ch, "battleborn-instinct").rank, ch.progression.powerIpe["battleborn-instinct"], ch.archetypeChoices.basePowers["battleborn-instinct"]], [3, 1, 2],
    "IP lands on powerIpe, creation's ranks stay put");
  // IP in a power of its own Bloodline holds it, at the ranks the IP bought (Decision 216); another's holds nothing.
  ch.progression.powerIpe["hels-dread"] = 2;
  same([rankOf(ch, "hels-dread").rank, rankOf(ch, "hels-dread").learn], [2, undefined]);
  ch.progression.powerIpe["shadow-play"] = 2;
  assert.equal(Engine.powerRanks(ch).some(p => p.id === "shadow-play"), false, "another Bloodline's power");
});

test("Decision 215 (F41): Built to Last is no choice; an Upyr buys either power or both, and a hit counts the higher", () => {
  const ch = vampire("upyr", { pl: "heroic", locked: false });   // 3 Base Powers, Max Starting Rank 2
  ch.creation.rolls = { statPoints: 40, skillPoints: 30 };
  assert.equal(Engine.optionChoices(ch).some(c => c.id === "built-to-last"), false, "Built to Last is still a pick");
  assert.ok(!vErrors(ch).includes("Choose Built to Last."));
  const pool = Engine.powerPool(ch).map(p => p.id);
  assert.ok(pool.includes("iron-hide") && pool.includes("icebound-resilience"), "an Upyr's pool lacks one");
  assert.ok(Engine.placeBasePower(ch, "iron-hide", 1).ok && Engine.placeBasePower(ch, "icebound-resilience", 1).ok);
  assert.ok(Engine.buyPowerRank(ch, "iron-hide", 1).ok, "CP raises Iron Hide to Max Starting Rank 2");   // Decision 240
  same(Engine.archetypePowers(ch).filter(p => /iron-hide|icebound/.test(p.id)).map(p => `${p.id}:${p.rank}`), ["icebound-resilience:1", "iron-hide:2"]);
  assert.equal(Engine.setOptionPick(ch, "built-to-last", "iron-hide").ok, false);
  assert.equal(Engine.setOptionPick(ch, "ancient-weapon", "blade").ok, false, "an Upyr took a Draugur's choice");
  // No other Bloodline gets either.
  assert.equal(Engine.powerPool(vampire("strigoi")).some(p => p.id === "iron-hide"), false);
});

test("Decision 215: Iron Hide and Icebound Resilience are Natural Armor while running, asked for; both active count the higher, and one counts itself", () => {
  const ch = vampire("upyr", { pl: "wcd" });
  ch.archetypeChoices.basePowers = { "iron-hide": 2 };
  const na = Engine.naturalArmor(ch);
  same([na.total, na.conditional.map(c => `${c.id}:${c.amount}`)], [0, ["iron-hide:3"]], "rank 2 is Natural Armor 3");
  assert.equal(Engine.naturalArmor(ch, ["iron-hide"]).total, 3);
  ch.progression.powerIpe["iron-hide"] = 1;
  assert.equal(Engine.naturalArmor(ch, ["iron-hide"]).total, 4, "a rank IP bought adds");
  ch.progression.powerIpe["iron-hide"] = 0;
  ch.archetypeChoices.basePowers = { "icebound-resilience": 3 };
  same(Engine.naturalArmor(ch).conditional.map(c => `${c.id}:${c.amount}`), ["icebound-resilience:1"], "Icebound's +1 grew with its rank");
  // Both held and running: the higher, never the sum.
  ch.progression.powerIpe["iron-hide"] = 0;
  ch.archetypeChoices.basePowers = { "iron-hide": 2, "icebound-resilience": 1 };
  const both = ["iron-hide", "icebound-resilience"];
  same([Engine.naturalArmor(ch, both).total, Engine.naturalArmor(ch, ["iron-hide"]).total, Engine.naturalArmor(ch, ["icebound-resilience"]).total], [3, 3, 1], "Iron Hide 3 and Icebound 1 summed");
  ch.archetypeChoices.basePowers = { "iron-hide": 1, "icebound-resilience": 1 };
  assert.equal(Engine.naturalArmor(ch, both).total, 2, "the higher of Iron Hide 2 and Icebound 1");
  // A grant without noStack still sums: an always-on Natural Armor beside the pair.
  const shell = vampire("upyr", { pl: "wcd" });
  shell.archetypeChoices.basePowers = { "iron-hide": 1, "icebound-resilience": 1 };
  shell.advantages = [{ id: D.advantages.find(x => (x.grants || []).some(g => g.type === "naturalArmor" && !g.while)).id, rank: 1, notes: "" }];
  const plain = Engine.naturalArmor(shell, []).total;
  assert.ok(plain > 0, "no always-on Natural Armor to test against");
  assert.equal(Engine.naturalArmor(shell, both).total, plain + 2, "noStack swallowed a grant outside its group");
  // No other archetype gains a source.
  same(Engine.naturalArmor(werewolf("trueborn")).conditional, []);
});

test("Decision 200: the bite always, the claws with Bestial Blessings at +1 a rank, the Ancient Weapon from its pick, silent while the Code is broken", () => {
  const ch = vampire("draugur", { pl: "wcd", bod: 7 });
  const line = name => Engine.archetypeWeapons(ch).find(w => w.name === name);
  same(Engine.archetypeWeapons(ch).map(w => `${w.name}:${w.damage}`), ["Bite:10", "Claws:10"], "BOD 7 + 3, and the granted rank 1 claws");
  ch.archetypeChoices.powerCp = { "bestial-blessings": 2 };
  same([line("Claws").damage, line("Claws").damageFormula, line("Claws").tags], [12, "BOD+5", ["AP"]], "rank 3 claws are BOD+5");
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  same([line("Blunt").damage, line("Blunt").tags, line("Blunt").extra, line("Blunt").off], [14, ["Bound", "Knockdown"], ["Reach 1m", "Parry +1"], false]);
  assert.ok(Engine.setToggle(ch, "code", "Broken").ok);
  same([line("Blunt").off, line("Blunt").attack, line("Blunt").damage], [true, null, null]);
  assert.match(line("Blunt").offText, /doesn't answer/);
  same(Engine.toggleView(ch, Engine.archPanels(ch).find(p => p.id === "code")).map(o => [o.name, o.on, !!o.text]), [["Kept", false, false], ["Broken", true, true]]);
  // The Code is the Draugur's panel alone.
  assert.equal(Engine.archPanels(vampire("strigoi")).some(p => p.id === "code"), false);
  assert.equal(Engine.formState(ch), null, "the Code reads as a form");
  same(Engine.archetypeWeapons(werewolf("trueborn")), []);
});

test("Decision 201: Feed refills 3 SFR a fresh HL to the max and 2 a stored one to half; a day unfed takes half RoU; Hunger at RoU", () => {
  const ch = vampire("upyr", { pl: "shadows" });   // RoU 8
  const v = () => Engine.feedView(ch, Engine.archPanels(ch).find(p => p.type === "feed"));
  const max = Engine.sfr(ch).value;
  same([v().current, v().max, v().rou, v().low], [max, max, 8, false]);
  assert.ok(Engine.goUnfed(ch, "thirst").ok);
  assert.equal(v().current, max - 4, "half of RoU 8");
  ch.trackers.sfr.spent = max - 2;
  same([v().current, v().low, v().lowName], [2, true, "Hunger"]);
  // Stored: 2 a HL, never past half the max.
  const half = Math.floor(max / 2);
  same(Engine.feed(ch, "thirst", "stored", 20).gain, half - 2);
  assert.equal(v().current, half);
  same(Engine.feed(ch, "thirst", "stored", 1).gain, 0, "stored blood filled past half");
  // Fresh: 3 a HL, to the max.
  same(Engine.feed(ch, "thirst", "fresh", 1).gain, 3);
  Engine.feed(ch, "thirst", "fresh", 99);
  same([v().current, ch.trackers.sfr.spent], [max, 0]);
  // A day unfed stops at empty.
  ch.trackers.sfr.spent = max - 1;
  same(Engine.goUnfed(ch, "thirst").lost, 1);
  same(v().current, 0);
  // Spend past a max that fell is empty, not deeper.
  ch.trackers.sfr.spent = max + 50;
  Engine.feed(ch, "thirst", "fresh", 1);
  assert.equal(v().current, 3);
  // Refusals.
  for (const [k, n] of [["fresh", 0], ["fresh", "2.5"], ["fresh", "<b>"], ["nope", 1]]) assert.equal(Engine.feed(ch, "thirst", k, n).ok, false, `${k} ${n}`);
  assert.equal(Engine.feed(werewolf("trueborn"), "thirst", "fresh", 1).ok, false, "a Werewolf fed");
});

test("Decision 202: a Vampire's Pain counts only the Health Levels Withering took, Conditions still add, and no one else changes", () => {
  const ch = vampire("upyr", { bod: 6 });
  const hp = Engine.health(ch).hpPer;
  ch.trackers.damage = hp * 4;
  same([Engine.painState(ch).hlLost, Engine.painState(ch).level, Engine.painState(ch).immunity.name], [4, 0, "Pain Immunity"]);
  ch.trackers.witheringDamage = hp * 4;
  const ww = werewolf("trueborn"); ww.stats.BOD.base = 6; ww.trackers.damage = hp * 4;
  assert.equal(Engine.painState(ch).level, Engine.painState(ww).level, "Withering's Health Levels hurt a Vampire as they would anyone");
  assert.ok(Engine.painState(ch).level > 0);
  ch.trackers.witheringDamage = 0;
  ch.trackers.conditions = [{ id: "agonized" }];
  assert.equal(Engine.painState(ch).fromConditions > 0 && Engine.painState(ch).level === Engine.painState(ch).fromConditions, true, "Agonized still hurts");
  // Everyone else reads Pain as before.
  for (const a of D.archetypes.filter(x => x.id !== "vampire")) {
    const o = subject({ bod: 6 }); o.identity.archetype = a.id; o.trackers.damage = hp * 4;
    assert.equal(Engine.painState(o).immunity, null, `${a.id} has Pain Immunity`);
    assert.ok(Engine.painState(o).level > 0, `${a.id} felt no Pain`);
  }
});

test("schema 0.19: newCharacter has basePowers and optionPicks; migrate keeps whole counts and text, drops junk and the Blood Pool", () => {
  same([Engine.newCharacter().archetypeChoices.basePowers, Engine.newCharacter().archetypeChoices.optionPicks], [{}, {}]);
  const old = vampire("draugur");
  old.meta.schemaVersion = "0.18";
  delete old.archetypeChoices.basePowers; delete old.archetypeChoices.optionPicks;
  old.trackers.panel = { "blood-pool": { value: 3, max: 20 }, "sfr": { value: 1 } };
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same([m.meta.schemaVersion, m.archetypeChoices.basePowers, m.archetypeChoices.optionPicks, Object.keys(m.trackers.panel)], ["0.37", {}, {}, ["sfr"]]);
  const junk = vampire("draugur");
  junk.archetypeChoices.basePowers = { "battleborn-instinct": "2", "hels-dread": -1, "odins-aegis": 1.7, "spectral-veil": "x", "blood-of-valhalla": 1e9, "x": null };
  junk.archetypeChoices.optionPicks = { "ancient-weapon": "blade", "code": { hunt: "the guilty", bond: 7, word: "<b>kept</b>" }, "n": 5, "a": ["blade"] };
  const j = Engine.migrate(JSON.parse(JSON.stringify(junk)));
  same(j.archetypeChoices.basePowers, { "battleborn-instinct": 2, "odins-aegis": 1, "blood-of-valhalla": D.ip.rankCap });
  same(j.archetypeChoices.optionPicks, { "ancient-weapon": "blade", "code": { hunt: "the guilty", word: "<b>kept</b>" } });
  for (const v of [null, "x", 5, []]) {
    const c = vampire("upyr"); c.archetypeChoices.basePowers = v; c.archetypeChoices.optionPicks = v;
    const r = Engine.migrate(JSON.parse(JSON.stringify(c)));
    same([r.archetypeChoices.basePowers, r.archetypeChoices.optionPicks], [{}, {}], JSON.stringify(v));
  }
  // A Vampire saved before 0413 (no Bloodline) loads and asks for one.
  const bare = Engine.migrate(JSON.parse(JSON.stringify(vampire(null))));
  same([Engine.archetypePowers(bare).map(p => p.id), Engine.basePowerState(bare).spent], [["bestial-blessings", "vitality-surge", "preternatural-speed", "cursed-evolution"], 0], "the Innate four are granted before a Bloodline");
  assert.ok(Engine.validate("archetype", bare).some(i => i.msg === "Choose a Bloodline."));
});

// ── Supernatural powers at creation (Decision 215, sheet-wishlist P3) ──────

test("Decision 215: a fresh Vampire and Werewolf of each specialization hold every Innate power at rank 1 with nothing placed or spent", () => {
  for (const [make, a] of [[vampire, VAD()], [werewolf, WWD()]]) {
    const innate = a.powers.filter(p => !p.origin);
    for (const o of a.specialization.options) {
      const ch = make(o.id, { locked: false });
      same(Engine.archetypePowers(ch).map(p => `${p.id}:${p.rank}`), innate.map(p => `${p.id}:1`), `${a.id} ${o.id}`);
      same([ch.archetypeChoices.basePowers, Engine.basePowerState(ch).spent, Engine.cp(ch).spent], [{}, 0, 0]);
      for (const p of innate) assert.equal(Engine.basePowerState(ch).rows.some(r => r.id === p.id), false, `${p.id} is a Base Power row`);
    }
  }
  // A power with no ranks is held, and has no rank to raise.
  assert.equal(Engine.archetypePowers(vampire("strigoi")).find(p => p.id === "preternatural-speed").ranked, false);
});

test("Decisions 215, 240: CP raises a granted and a bought power at 5 CP a rank, to Max Starting Rank or the printed max, never an unranked one or another Bloodline's", () => {
  // Heroic Strigoi: 3 Base Powers, Max Starting Rank 2, Max CP Boost 3 (which doesn't bind below it).
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  ch.creation.rolls = { statPoints: 40, skillPoints: 30 };
  const per = Engine.powerRankCost(), before = Engine.cp(ch).spent;
  assert.equal(per, 5);
  Engine.placeBasePower(ch, "shadow-play", 1); Engine.placeBasePower(ch, "veil-of-night", 1);
  assert.ok(Engine.buyPowerRank(ch, "bestial-blessings", 1).ok);
  same([Engine.cp(ch).spent - before, ch.archetypeChoices.powerCp], [per, { "bestial-blessings": 1 }]);
  same(Engine.archetypePowers(ch).map(p => `${p.id}:${p.rank}`),
    ["bestial-blessings:2", "vitality-surge:1", "preternatural-speed:1", "cursed-evolution:1", "shadow-play:1", "veil-of-night:1"], "the worked Heroic Strigoi");
  // Max Starting Rank (2) caps start + CP, Max CP Boost (3) doesn't: a power raises to 2 and no further.
  assert.match(Engine.buyPowerRank(ch, "bestial-blessings", 1).why, /highest starting rank, 2/);
  assert.ok(Engine.buyPowerRank(ch, "shadow-play", 1).ok);
  assert.equal(Engine.buyPowerRank(ch, "shadow-play", 1).ok, false);
  assert.equal(Engine.cp(ch).spent - before, 2 * per);
  // A held power with no ranks, another Bloodline's power, and junk are refused (a power of the Bloodline's own that isn't held is learned: Decision 264).
  assert.match(Engine.buyPowerRank(ch, "preternatural-speed", 1).why, /^Preternatural Speed has no ranks.$/);
  assert.equal(Engine.buyPowerRank(ch, "iron-hide", 1).why, "That power isn't one you can take.");
  assert.equal(Engine.buyPowerRank(ch, "no-such", 1).ok, false);
  // Giving one back refunds it; nothing to give back refuses.
  assert.ok(Engine.buyPowerRank(ch, "shadow-play", -1).ok);
  assert.equal(Engine.cp(ch).spent - before, per);
  assert.equal(Engine.buyPowerRank(ch, "shadow-play", -1).ok, false);
  // Taking a power's last Base Power back takes the CP on it too.
  Engine.buyPowerRank(ch, "shadow-play", 1);
  assert.ok(Engine.placeBasePower(ch, "shadow-play", -1).ok);
  assert.equal("shadow-play" in ch.archetypeChoices.powerCp, false, "CP stayed on a power nobody holds");
  assert.equal(Engine.validate("character-points", ch).some(i => /Take back the CP/.test(i.msg)), false);
  // A Shadows Trueborn (Max Starting Rank 2): Apex Fury raises once and stops, short of its printed 3.
  const t = werewolf("trueborn"); t.creation.powerLevel = "shadows"; t.creation.locked = false;
  Engine.placeBasePower(t, "apex-fury", 1);
  assert.ok(Engine.buyPowerRank(t, "apex-fury", 1).ok);
  same(Engine.archetypePowers(t).find(p => p.id === "apex-fury").rank, 2);
  assert.match(Engine.buyPowerRank(t, "apex-fury", 1).why, /highest starting rank, 2/, "a rank past Max Starting Rank");
  same(Engine.archetypePowers(t).filter(p => !p.origin).map(p => p.rank), [1, 1, 1, 1, 1]);
});

test("Decisions 215, 240: a buy CP can't cover is refused, and a power rank leaves spendable('cp') as it was", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });   // Max Starting Rank 2: the first rank is open, so the budget is what refuses
  const left = Engine.cp(ch).left;
  ch.advantages = [];
  // Spend down to one point under a rank's price with Boosts, each held to the
  // Max Character Point Boost (Decision 218): this test is about power ranks.
  const luck = D.resources.luck.cpCostPerPoint;
  const cap = Engine.powerLevel(ch).maxBoost;
  let toSpend = left - 4;
  for (const t of [...D.stats.map(s => ["stat", s.id]), ...D.skills.map(s => ["skill", s.id])]) {
    const n = Math.min(cap, toSpend);
    if (n > 0) { Engine.addBoost(ch, t[0], t[1], n); toSpend -= n; }
  }
  assert.equal(toSpend, 0, "not enough Boost targets to drain the CP");
  assert.ok(Engine.cp(ch).left < Engine.powerRankCost() && Engine.cp(ch).left > 0);
  assert.match(Engine.buyPowerRank(ch, "bestial-blessings", 1).why, /A power costs 5 CP; 4 left\./);   // Q2: 1–4 left says what a power costs
  // spendable("cp") is about what a point can still buy: LUCK, a stat, a skill. A power rank costs more than LUCK.
  assert.equal(Engine.spendable(ch, "cp"), Engine.canBoost(ch, "luck", "LUCK").ok || D.stats.some(s => Engine.canBoost(ch, "stat", s.id).ok) || D.skills.some(s => Engine.canBoost(ch, "skill", s.id).ok));
});

test("Decisions 215, 240: validate names CP in a power not held and a rank past the cap", () => {
  const ch = vampire("strigoi", { pl: "street", locked: false });
  const errs = () => Engine.validate("character-points", ch).filter(i => i.level === "error").map(i => i.msg);
  ch.archetypeChoices.powerCp = { "shadow-play": 1, "no-such": 2 };
  // Shadow Play is one of the Strigoi's own: CP learned it (Decision 264), so it is no stray.
  assert.ok(!errs().some(m => /Shadow Play/.test(m)), errs().join(" | "));
  assert.ok(errs().includes("no-such isn't a power you hold. Take back the CP in it."));
  ch.archetypeChoices.powerCp = { "iron-hide": 1 };    // an Upyr power on a Strigoi
  assert.ok(errs().includes("Iron Hide isn't a power you hold. Take back the CP in it."), errs().join(" | "));
  ch.archetypeChoices.powerCp = { "bestial-blessings": 5 };
  assert.ok(errs().includes("Bestial Blessings is rank 6. It can start at 1 at most."), errs().join(" | "));
  // CP on a held power with no ranks is not "not held": it has nothing to raise.
  ch.archetypeChoices.powerCp = { "preternatural-speed": 1 };
  assert.ok(errs().includes("Preternatural Speed has no ranks to raise. Take back the CP in it."), errs().join(" | "));
  // One rank is within a Heroic character's Max Starting Rank 2.
  ch.creation.powerLevel = "heroic";
  ch.archetypeChoices.powerCp = { "bestial-blessings": 1 };
  same(errs().filter(m => /Take back the CP|can start at/.test(m)), []);
});

// ── Decision 240: a Base Power takes a power at rank 1; CP raises it to Max Starting Rank ──

test("Decision 240: a Base Power takes a power once, at rank 1", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });   // 3 Base Powers, Max Starting Rank 2
  assert.ok(Engine.placeBasePower(ch, "shadow-play", 1).ok);
  assert.match(Engine.placeBasePower(ch, "shadow-play", 1).why, /yours already: a Base Power takes a power once, at rank 1/);
  assert.ok(Engine.placeBasePower(ch, "veil-of-night", 1).ok);
  assert.ok(Engine.placeBasePower(ch, "bone-spines", 1).ok);
  assert.match(Engine.placeBasePower(ch, "shadow-play", 1).why, /yours already/, "a fourth placement is refused for the power, not the count");
  const st = Engine.basePowerState(ch);
  assert.equal(st.rows.every(r => r.cap === 1), true, "a row's cap isn't 1");
  assert.equal(st.cap, 2, "the state's own cap is Max Starting Rank, kept for the copy");
  same(Engine.archetypePowers(ch).filter(p => p.origin).map(p => `${p.id}:${p.rank}`), ["shadow-play:1", "veil-of-night:1", "bone-spines:1"]);
  assert.ok(Engine.placeBasePower(ch, "shadow-play", -1).ok, "taking one back never refuses");
  assert.match(Engine.placeBasePower(ch, "no-such", 1).why, /isn't one you can take/);
  // A World Coming Down Upyr has 5 Base Powers and Max Starting Rank 3, and Iron Hide went ×3 under Decision 215.
  const w = vampire("upyr", { pl: "wcd", locked: false });
  assert.ok(Engine.placeBasePower(w, "iron-hide", 1).ok);
  assert.match(Engine.placeBasePower(w, "iron-hide", 1).why, /yours already: a Base Power takes a power once, at rank 1/);
  // A power with no ranks keeps its own sentence.
  const d = vampire("draugur", { pl: "wcd", locked: false });
  assert.ok(Engine.placeBasePower(d, "deathless-resilience", 1).ok);
  assert.match(Engine.placeBasePower(d, "deathless-resilience", 1).why, /has no ranks/);
});

test("Decision 240: CP raises a held power to Max Starting Rank, not the Max CP Boost", () => {
  const heroic = vampire("strigoi", { pl: "heroic", locked: false });   // Max Starting Rank 2, Max CP Boost 3, about 10 CP
  heroic.creation.rolls = { statPoints: 40, skillPoints: 30 };
  Engine.placeBasePower(heroic, "shadow-play", 1);
  assert.ok(Engine.buyPowerRank(heroic, "shadow-play", 1).ok);
  same(Engine.powerCpState(heroic).find(r => r.id === "shadow-play").rank, 2);
  assert.match(Engine.buyPowerRank(heroic, "shadow-play", 1).why, /highest starting rank, 2/);
  // YQ8: an Innate power raises too, and stops at the same cap.
  assert.ok(Engine.buyPowerRank(heroic, "bestial-blessings", 1).ok);
  assert.match(Engine.buyPowerRank(heroic, "bestial-blessings", 1).why, /highest starting rank, 2/);
  // Street: Max Starting Rank 1, so nothing raises.
  const street = vampire("strigoi", { pl: "street", locked: false });
  Engine.placeBasePower(street, "shadow-play", 1);
  assert.equal(Engine.powerCpState(street).filter(r => r.held).every(r => r.rank === r.cap && r.cap === 1), true);
  assert.match(Engine.buyPowerRank(street, "bestial-blessings", 1).why, /highest starting rank, 1/);
  assert.match(Engine.buyPowerRank(street, "shadow-play", 1).why, /highest starting rank, 1/);
  // YQ10: a Werewolf's Max Starting Rank is 1 at Heroic too.
  const wolf = werewolf("trueborn"); wolf.creation.powerLevel = "heroic"; wolf.creation.locked = false;
  Engine.placeBasePower(wolf, "apex-fury", 1);
  assert.match(Engine.buyPowerRank(wolf, "apex-fury", 1).why, /highest starting rank, 1/);
  // The printed maximum still binds: World Coming Down Max Starting Rank is 3, Spectral Veil prints 3.
  const d = vampire("draugur", { pl: "wcd", locked: false });
  d.creation.rolls = { statPoints: 40, skillPoints: 30 };
  Engine.placeBasePower(d, "spectral-veil", 1);
  assert.ok(Engine.buyPowerRank(d, "spectral-veil", 1).ok && Engine.buyPowerRank(d, "spectral-veil", 1).ok);
  same(Engine.powerCpState(d).find(r => r.id === "spectral-veil").rank, 3);
  assert.match(Engine.buyPowerRank(d, "spectral-veil", 1).why, /highest starting rank, 3/);
  // Totality: no Power Level, and a scaling row without maxStartingRank, cap at the printed maximum and never NaN.
  const printedCaps = ch => Engine.powerCpState(ch).map(r => [r.id, r.cap, VAD().powers.find(p => p.id === r.id).maxRank, r.start]);
  const none = vampire("strigoi", { pl: "heroic", locked: false }); none.creation.powerLevel = null;
  assert.ok(printedCaps(none).length && printedCaps(none).every(([, cap, printed]) => cap === printed), JSON.stringify(printedCaps(none)));
  const row = D.archetypes.find(a => a.id === "vampire").campaignPowerScaling.byPowerLevel.heroic;
  withData(row, "maxStartingRank", undefined, () => {
    const bare = vampire("strigoi", { pl: "heroic", locked: false });
    // With no Max Starting Rank the printed maximum and the Max CP Boost above the start (Decision 264) are the limits.
    assert.ok(printedCaps(bare).every(([, cap, printed, start]) => cap === Math.min(printed, start + Engine.powerLevel(bare).maxBoost)), JSON.stringify(printedCaps(bare)));
  });
});

test("Decision 240 (YQ4): a draft placed under Decision 215 is refused by name; a locked one keeps its ranks", () => {
  const msg = ch => Engine.validate("archetype", ch).filter(i => i.level === "error").map(i => i.msg);
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  ch.archetypeChoices.basePowers = { "shadow-play": 2 };
  assert.ok(msg(ch).includes("Shadow Play (Masked) has 2 Base Powers. One takes it at rank 1: take 1 back, and raise it with CP."), msg(ch).join(" | "));
  assert.ok(Engine.validate("review", ch).some(i => i.level === "error" && /has 2 Base Powers/.test(i.msg)), "the lock doesn't wait");
  ch.archetypeChoices.basePowers = { "shadow-play": 1 };
  ch.archetypeChoices.powerCp = { "bestial-blessings": 2 };
  assert.ok(Engine.validate("character-points", ch).some(i => i.msg === "Bestial Blessings is rank 3. It can start at 2 at most."));
  // The same two maps on a locked copy come through migrate() as stored, and the sheet's ranks follow.
  const locked = vampire("strigoi", { pl: "heroic", locked: true });
  locked.archetypeChoices.basePowers = { "shadow-play": 2 };
  locked.archetypeChoices.powerCp = { "bestial-blessings": 2 };
  const m = Engine.migrate(JSON.parse(JSON.stringify(locked)));
  same([m.archetypeChoices.basePowers, m.archetypeChoices.powerCp], [{ "shadow-play": 2 }, { "bestial-blessings": 2 }]);
  const held = Object.fromEntries(Engine.archetypePowers(m).map(p => [p.id, p.rank]));
  same([held["shadow-play"], held["bestial-blessings"]], [2, 3]);
  // At Street the cap is 1, so there is nothing to raise and the sentence leaves the clause out.
  const st = vampire("strigoi", { pl: "street", locked: false });
  st.archetypeChoices.basePowers = { "shadow-play": 2 };
  assert.ok(msg(st).includes("Shadow Play (Masked) has 2 Base Powers. One takes it at rank 1: take 1 back."), msg(st).join(" | "));
});

test("Decision 215: a day without rest takes half RoU and 2 more, stops at empty, and the Thirst panel carries it", () => {
  const ch = vampire("upyr", { pl: "heroic" });   // RoU 6, SFR 3 × WILL + 14
  const v = () => Engine.feedView(ch, Engine.archPanels(ch).find(p => p.type === "feed"));
  const max = Engine.sfr(ch).value;
  same([v().rou, v().unrested.amount, v().unfed.amount], [6, 5, 3], "RoU 6: half is 3, and 2 more is 5; a day unfed is 3");
  assert.equal(v().unrested.label, "A day without rest");
  assert.ok(Engine.goUnrested(ch, "thirst").ok);
  assert.equal(v().current, max - 5);
  ch.trackers.sfr.spent = max - 2;
  same(Engine.goUnrested(ch, "thirst").lost, 2, "it stopped at empty");
  assert.equal(v().current, 0);
  assert.equal(Engine.goUnrested(werewolf("trueborn"), "thirst").ok, false, "a Werewolf lost a day's rest");
  assert.equal(Engine.goUnrested(ch, "nope").ok, false);
  // The odd RoU rounds the half down, the 2 stays.
  assert.equal(Engine.feedView(vampire("upyr", { pl: "street" }), Engine.archPanels(vampire("upyr")).find(p => p.type === "feed")).unrested.amount, 4, "RoU 4 is 2 and 2");
});

test("Decision 215: migrate() 0.20 normalizes powerCp, gives a Vampire's Innate placements back, leaves a Werewolf alone, and keeps powerCp through a round trip", () => {
  // newCharacter has it, and a round trip keeps it (constraint 8).
  same(Engine.newCharacter().archetypeChoices.powerCp, {});
  const rt = Engine.migrate(JSON.parse(JSON.stringify(Object.assign(vampire("strigoi"), {}))));
  const keep = vampire("strigoi"); keep.archetypeChoices.powerCp = { "bestial-blessings": 1 };
  same(Engine.migrate(JSON.parse(JSON.stringify(keep))).archetypeChoices.powerCp, { "bestial-blessings": 1 });
  same(rt.archetypeChoices.powerCp, {});
  // Junk: negatives, fractions, text, nulls, huge counts; and a non-object.
  const junk = vampire("strigoi");
  junk.archetypeChoices.powerCp = { "bestial-blessings": "2", "vitality-surge": -1, "cursed-evolution": 1.7, "shadow-play": "x", "veil-of-night": 1e9, "x": null };
  same(Engine.migrate(JSON.parse(JSON.stringify(junk))).archetypeChoices.powerCp, { "bestial-blessings": 2, "cursed-evolution": 1, "veil-of-night": D.ip.rankCap });
  for (const v of [null, "x", 5, []]) {
    const c = vampire("strigoi"); c.archetypeChoices.powerCp = v;
    same(Engine.migrate(JSON.parse(JSON.stringify(c))).archetypeChoices.powerCp, {}, JSON.stringify(v));
  }
  // §8: a Heroic Vampire saved at 0.19 with Base Powers in an Innate power gets them back.
  const old = vampire("strigoi", { pl: "heroic" });
  old.meta.schemaVersion = "0.19"; delete old.archetypeChoices.powerCp;
  old.archetypeChoices.basePowers = { "bestial-blessings": 2, "shadow-play": 1 };
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same(m.archetypeChoices.basePowers, { "shadow-play": 1 });
  same([m.meta.schemaVersion, Engine.archetypePowers(m).find(p => p.id === "bestial-blessings").rank, Engine.basePowerState(m).left], ["0.37", 1, 2], "Bestial Blessings 1 granted, 2 Base Powers to place");
  // A saved Werewolf: untouched but for the stamp, its IP in an Origin power still on file.
  const w = werewolf("trueborn"); w.meta.schemaVersion = "0.19"; delete w.archetypeChoices.powerCp;
  assert.ok(Engine.placeBasePower(w, "apex-fury", 1).ok);
  assert.ok(Engine.spendIP(w, "power", "apex-fury").ok && Engine.spendIP(w, "power", "apex-fury").ok);
  w.archetypeChoices.basePowers = {};   // a 0.19 Werewolf held the kit with nothing placed
  const wm = Engine.migrate(JSON.parse(JSON.stringify(w)));
  same([wm.meta.schemaVersion, wm.archetypeChoices.basePowers, wm.archetypeChoices.powerCp, wm.progression.powerIpe], ["0.37", {}, {}, { "apex-fury": 2 }]);
  // Decision 216 (PQ2): the IP is held again, at the ranks it bought, and versionCheck stops naming it.
  same(Engine.archetypePowers(wm).map(p => p.id), [...WWD().powers.filter(p => !p.origin).map(p => p.id), "apex-fury"]);
  assert.equal(Engine.archetypePowers(wm).find(p => p.id === "apex-fury").rank, 2, "the IP's two ranks");
  same(Engine.versionCheck(wm).filter(x => /power/i.test(x)), []);
  assert.ok(Engine.placeBasePower(wm, "apex-fury", 1).ok);
  same(Engine.versionCheck(wm).filter(x => /power/i.test(x)), []);
  assert.equal(Engine.archetypePowers(wm).find(p => p.id === "apex-fury").rank, 3, "1 + 2 IP");
});

// ── Sessions and threads (Decisions 203–204) ────────────────────────────────
const TODAY = (() => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const sessOf = (t, id) => t.sessions.find(s => s.id === id);
const thrOf = (t, id) => t.threads.find(h => h.id === id);

test("203: a new table has no sessions or threads, and a 0.7 table opens as 0.8 with both empty and every session null", () => {
  const t = Engine.newTable("x");
  eq([t.sessions, t.threads], [[], []]);
  const a = Engine.addCastMember(t, { name: "Dez" }).id;
  Engine.addInteraction(t, { kind: "shared", cast: [a], text: "met", date: "2026-10-01" });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.7";
  delete old.sessions; delete old.threads;
  for (const x of old.interactions) delete x.session;
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq([m.sessions, m.threads], [[], []]);
  assert.ok(m.interactions.every(x => x.session === null));
  eq(m, Engine.migrateTable(t));
  // A 0.7 file with sessions on the lines' days (a hand edit) still converts nothing.
  const odd = plain(t);
  odd.meta.tableSchemaVersion = "0.7";
  odd.sessions = [{ id: "SE-AAAAAAAA", date: "2026-10-01" }];
  odd.interactions[0].session = "SE-AAAAAAAA";
  assert.equal(Engine.migrateTable(odd).interactions[0].session, null);
});

test("203: addSession numbers one past the highest, not past the count, and dates today", () => {
  const t = Engine.newTable("x");
  const a = Engine.addSession(t);
  assert.equal(sessOf(t, a.id).number, 1);
  assert.equal(sessOf(t, a.id).date, TODAY);
  Engine.addSession(t, { number: 21 });
  const c = Engine.addSession(t);
  assert.equal(sessOf(t, c.id).number, 22);
  assert.ok(Engine.addSession(Engine.newTable("y"), { number: 0 }).ok);
  assert.ok(Engine.addSession(t, { date: "nope" }).ok);
  assert.equal(t.sessions[0].date, null);
  assert.equal(t.sessions.length, 4);
});

test("203: editSession sets each field, refuses a bad number or hours untouched, and a blank is null", () => {
  const t = Engine.newTable("x");
  const id = Engine.addSession(t).id;
  assert.ok(Engine.editSession(t, id, { number: "4", date: "2026-10-03", present: [" Wren ", "", "Rook"], hours: "3.5",
    journal: { happened: "a", seed: "b" } }).ok);
  const s = sessOf(t, id);
  eq([s.number, s.date, s.present, s.hours, s.journal.happened, s.journal.seed, s.journal.fallout], [4, "2026-10-03", ["Wren", "Rook"], 3.5, "a", "b", ""]);
  const before = plain(t);
  for (const f of [{ number: "1.5" }, { number: -1 }, { number: "x" }, { hours: 0.3 }, { hours: 25 }, { hours: "x" }])
    assert.equal(Engine.editSession(t, id, { ...f, date: "2026-01-01" }).ok, false, JSON.stringify(f));
  eq(Engine.editSession(t, id, { number: "x" }), { ok: false, why: "Enter a whole number." });
  eq(Engine.editSession(t, id, { hours: 25 }), { ok: false, why: "Enter hours, in halves." });
  eq(t, before, "a refusal changes nothing");
  assert.ok(Engine.editSession(t, id, { number: "", hours: null, date: "2026-02-30" }).ok);
  eq([s.number, s.hours, s.date], [null, null, null]);
  assert.equal(Engine.editSession(t, "SE-NOBODY00", {}).ok, false);
  assert.equal(Engine.sessionTitle(s), "Session");
  assert.equal(Engine.sessionTitle({ number: 0 }), "Session 0");
});

test("203: sessionList is by number (none last), then day, then made", () => {
  const t = Engine.newTable("x");
  const mk = f => Engine.addSession(t, f).id;
  const a = mk({ number: 2, date: "2026-10-01" }), b = mk({ number: 10, date: "2026-09-01" });
  const c = mk({ number: 2, date: "2026-10-05" }), d = mk({ number: 5, date: null });
  Engine.editSession(t, d, { number: "" });
  eq(Engine.sessionList(t).map(s => s.id), [b, c, a, d]);
  eq(Engine.sessionList({}), []);
});

test("203: removeSession clears every session, opened and closed that named it", () => {
  const t = Engine.newTable("x");
  const s1 = Engine.addSession(t, { number: 1 }).id, s2 = Engine.addSession(t, { number: 2 }).id;
  const i = Engine.addInteraction(t, { kind: "shared", text: "a", session: s1 }).id;
  const j = Engine.addInteraction(t, { kind: "shared", text: "b", session: s2 }).id;
  const h = Engine.addThread(t, { title: "T", opened: s1 }).id;
  Engine.editThread(t, h, { status: "resolved", closed: s1 });
  assert.equal(thrOf(t, h).closed, s1);
  assert.ok(Engine.removeSession(t, s1).ok);
  const x = k => t.interactions.find(v => v.id === k);
  eq([x(i).session, x(j).session, thrOf(t, h).opened, thrOf(t, h).closed], [null, s2, null, null]);
  assert.equal(Engine.removeSession(t, s1).ok, false);
});

test("203: a new interaction takes the one session on its day, and a gate never does", () => {
  const t = Engine.newTable("x");
  const n = (text, date, session) => { const id = Engine.addInteraction(t, { kind: "shared", text, date, session }).id; return t.interactions.find(i => i.id === id); };
  assert.equal(n("none", "2026-10-01").session, null, "no session that day");
  const a = Engine.addSession(t, { number: 1, date: "2026-10-01" }).id;
  assert.equal(n("one", "2026-10-01").session, a);
  assert.equal(n("other day", "2026-10-02").session, null);
  assert.equal(n("no date", null).session, null);
  const b = Engine.addSession(t, { number: 2, date: "2026-10-01" }).id;
  assert.equal(n("two", "2026-10-01").session, null, "two that day: none");
  assert.equal(n("explicit", "2026-10-01", b).session, b, "f.session wins");
  assert.equal(n("bad explicit", "2026-10-02", "SE-NOBODY00").session, null);
  const x = t.interactions[0];
  assert.ok(Engine.editInteraction(t, x.id, { session: a }).ok);
  assert.equal(x.session, a);
  assert.ok(Engine.editInteraction(t, x.id, { session: null }).ok);
  assert.equal(x.session, null);
  eq(Engine.editInteraction(t, x.id, { session: "SE-NOBODY00", text: "changed" }), { ok: false, why: "No such session." });
  assert.notEqual(x.text, "changed");
});

test("203: an encounter's end on a day with one session links its line", () => {
  const { t, e, dezRow } = endTable();
  const s = Engine.addSession(t, { number: 1 }).id;
  const r = Engine.endEncounter(t, e, { rows: { [dezRow]: { line: true } } });
  assert.ok(r.ok, r.why);
  const lines = t.interactions.filter(i => i.kind === "fought");
  assert.ok(lines.length >= 1);
  assert.ok(lines.every(i => i.session === s && i.date === TODAY));
});

test("203: sessionOffered lists the day's unlinked lines, never linked ones, other days or a day-less session's", () => {
  const t = Engine.newTable("x");
  const put = (text, date, session) => Engine.addInteraction(t, { kind: "shared", text, date, session }).id;
  const old = put("old", "2026-10-01");                     // made before the session
  const s = Engine.addSession(t, { number: 1, date: "2026-10-01" }).id;
  const linked = put("linked", "2026-10-01"), later = put("later", "2026-10-02");
  eq(Engine.sessionOffered(t, s).map(x => x.id), [old]);
  eq(Engine.sessionInteractions(t, s).map(x => x.id), [linked]);
  Engine.editSession(t, s, { date: "" });
  eq(Engine.sessionOffered(t, s), []);
  eq(Engine.sessionOffered(t, "SE-NOBODY00"), []);
  assert.ok(later);
});

test("204: threads: a blank title is refused, current moves one at a time, a closed thread can't be current", () => {
  const t = Engine.newTable("x");
  eq(Engine.addThread(t, { title: "  " }), { ok: false, why: "Name the thread." });
  const a = Engine.addThread(t, { title: " Find Wren " }).id, b = Engine.addThread(t, { title: "B" }).id;
  assert.equal(thrOf(t, a).title, "Find Wren");
  assert.ok(Engine.editThread(t, a, { current: true }).ok);
  assert.ok(Engine.editThread(t, b, { current: true }).ok);
  eq([thrOf(t, a).current, thrOf(t, b).current], [false, true]);
  eq(Engine.editThread(t, a, { title: "" }), { ok: false, why: "Name the thread." });
  eq(Engine.editThread(t, a, { status: "bogus" }), { ok: false, why: "Choose a status." });
  assert.ok(Engine.editThread(t, a, { status: "dropped" }).ok);
  eq(Engine.editThread(t, a, { current: true }), { ok: false, why: "Only an open thread can be current." });
  assert.equal(Engine.editThread(t, "TH-NOBODY00", {}).ok, false);
  assert.equal(Engine.removeThread(t, a).ok, true);
  assert.equal(Engine.removeThread(t, a).ok, false);
});

test("204: resolving closes in the newest session by number and clears current; reopening clears closed", () => {
  const t = Engine.newTable("x");
  const hi = Engine.addSession(t, { number: 21 }).id, lo = Engine.addSession(t, { number: 3 }).id;   // lo was made later
  const h = Engine.addThread(t, { title: "T" }).id;
  Engine.editThread(t, h, { current: true });
  Engine.editThread(t, h, { status: "resolved" });
  eq([thrOf(t, h).status, thrOf(t, h).closed, thrOf(t, h).current], ["resolved", hi, false]);
  Engine.editThread(t, h, { closed: lo });
  assert.equal(thrOf(t, h).closed, lo);
  Engine.editThread(t, h, { closed: "SE-NOBODY00" });
  assert.equal(thrOf(t, h).closed, null);
  Engine.editThread(t, h, { status: "open" });
  eq([thrOf(t, h).status, thrOf(t, h).closed], ["open", null]);
  Engine.editThread(t, h, { status: "dropped", closed: lo });
  assert.equal(thrOf(t, h).closed, lo);
  const bare = Engine.newTable("y"), g = Engine.addThread(bare, { title: "G" }).id;
  Engine.editThread(bare, g, { status: "resolved" });
  assert.equal(thrOf(bare, g).closed, null, "no sessions: null");
});

test("204: threadList is open first (current, then oldest), then the closed, latest touched first", () => {
  const t = Engine.newTable("x");
  const mk = (title, created) => { const id = Engine.addThread(t, { title }).id; thrOf(t, id).created = created; return id; };
  const a = mk("a", "2026-01-03T00:00:00.000Z"), b = mk("b", "2026-01-01T00:00:00.000Z"), c = mk("c", "2026-01-02T00:00:00.000Z");
  const d = mk("d", "2026-01-01T00:00:00.000Z"), e = mk("e", "2026-01-01T00:00:00.000Z");
  thrOf(t, a).current = true;
  Engine.editThread(t, d, { status: "resolved" }); thrOf(t, d).updated = "2026-02-01T00:00:00.000Z";
  Engine.editThread(t, e, { status: "dropped" }); thrOf(t, e).updated = "2026-03-01T00:00:00.000Z";
  eq(Engine.threadList(t).map(h => h.id), [a, b, c, e, d]);
  eq(Engine.threadList({}), []);
});

test("204: blockHasNumber agrees with the old UI test on blocks, and is false for junk", () => {
  const old = b => !!b && (Object.values(b.stats || {}).concat(Object.values(b.authored || {}), (b.skills || []).map(k => k.total)).some(v => typeof v === "number"));
  const blocks = [null, undefined, {}, { stats: {} }, { stats: { BOD: 6 } }, { stats: { BOD: null }, authored: { TOL: 1 } },
    { stats: {}, skills: [{ total: 4 }] }, { stats: {}, skills: [{ total: null }] }, { stats: { BOD: null }, authored: { TOL: null }, skills: [] }];
  for (const b of blocks) assert.equal(Engine.blockHasNumber(b), old(b), JSON.stringify(b));
  for (const j of ["x", 5, [], { stats: 5 }, { skills: "x" }, { skills: [null] }]) assert.equal(Engine.blockHasNumber(j), false);
});

// A session not closed out is the one being played (U2), so the older "last is the highest number" cases close the top one out.
const shut204 = (t, ...ids) => ids.forEach(id => Engine.writeCloseOut(t, id, { lines: [{ name: "Mara", present: true }] }));

test("204: nextSession is empty on an empty table, orders its threads, and reads the highest-numbered session", () => {
  const none = { current: null, open: [], last: null, seed: "", unbuilt: [] };
  eq(Engine.nextSession(Engine.newTable("x")), none);
  eq(Engine.nextSession(null), none);
  const t = Engine.newTable("x");
  const mk = (title, created) => { const id = Engine.addThread(t, { title }).id; thrOf(t, id).created = created; return id; };
  const a = mk("a", "2026-01-03T00:00:00.000Z"), b = mk("b", "2026-01-01T00:00:00.000Z"), c = mk("c", "2026-01-02T00:00:00.000Z");
  Engine.editThread(t, a, { current: true });
  const n = Engine.nextSession(t);
  eq([n.current.id, n.open.map(h => h.id)], [a, [b, c]]);
  const hi = Engine.addSession(t, { number: 5, date: "2026-01-05" }).id;
  Engine.addSession(t, { number: 4, date: "2026-01-04" });   // made later, numbered lower
  Engine.editSession(t, hi, { journal: { seed: "  The heist.  " } });
  shut204(t, hi);
  const m = Engine.nextSession(t);
  eq([m.last.id, m.seed], [hi, "The heist."]);
});

test("204: unbuilt is last session's members with no number, once each, in the cast's order, not the removed", () => {
  const t = Engine.newTable("x");
  const mk = n => Engine.addCastMember(t, { name: n }).id;
  const a = mk("A"), b = mk("B"), c = mk("C"), d = mk("D"), gone = mk("Gone");
  Engine.setCastBlock(t, c, { stats: { BOD: 6 } });
  const s1 = Engine.addSession(t, { number: 1, date: "2026-01-01" }).id, s2 = Engine.addSession(t, { number: 2, date: "2026-01-02" }).id;
  const put = (ids, session) => Engine.addInteraction(t, { kind: "shared", text: "x", cast: ids, session });
  put([d], s1);                       // met two sessions ago: not listed
  put([b, a], s2); put([a, c], s2);   // a twice
  put([gone], s2);
  shut204(t, s2);
  Engine.removeCastMember(t, gone);
  const order = t.cast.map(n => n.name).filter(n => n === "A" || n === "B");
  eq(Engine.nextSession(t).unbuilt.map(n => n.name), order);
  assert.ok(!Engine.nextSession(t).unbuilt.some(n => n.id === c), "a block with a number is not listed");
  Engine.setCastBlock(t, a, { stats: { REF: 3 } });
  eq(Engine.nextSession(t).unbuilt.map(n => n.name), ["B"]);
});

test("204 (review): last session is the highest number not dated today; tonight's session being made leaves last session as it was", () => {
  const t = Engine.newTable("x");
  const mk = (number, date) => Engine.addSession(t, { number, date }).id;
  eq(Engine.nextSession(t).last, null);
  // A single session dated today is the one being played: no last session, no seed.
  const one = mk(1, TODAY);
  Engine.editSession(t, one, { journal: { seed: "tonight's" } });
  eq([Engine.nextSession(t).last, Engine.nextSession(t).seed], [null, ""]);
  const t2 = Engine.newTable("y");
  const m2 = (number, date) => Engine.addSession(t2, { number, date }).id;
  const s5 = m2(5, "2026-09-01"), s6 = m2(6, "2026-09-08");
  Engine.editSession(t2, s6, { journal: { seed: "last week's seed" } });
  shut204(t2, s6);
  eq(Engine.nextSession(t2).last.id, s6);
  // Tonight's session is made: last is still Session 6, and its seed still shows.
  const s7 = m2(7, TODAY);
  const n = Engine.nextSession(t2);
  eq([n.last.id, n.seed], [s6, "last week's seed"]);
  // Two sessions today: last is the lower-numbered of today's.
  const t3 = Engine.newTable("z");
  const a = Engine.addSession(t3, { number: 4, date: "2026-09-01" }).id;
  const b = Engine.addSession(t3, { number: 5, date: TODAY }).id, c = Engine.addSession(t3, { number: 6, date: TODAY }).id;
  eq(Engine.nextSession(t3).last.id, b);
  // No dates at all: the highest number.
  const t4 = Engine.newTable("w");
  Engine.addSession(t4, { number: 1, date: "" }); const two = Engine.addSession(t4, { number: 2, date: "nope" }).id;
  shut204(t4, two);
  eq(Engine.nextSession(t4).last.id, two);
  assert.ok(s7 && a && c);
});

test("204 (review): Resolved to Dropped keeps the Closed in the GM set; only open to closed records the newest session", () => {
  const t = Engine.newTable("x");
  const old = Engine.addSession(t, { number: 1, date: "2026-01-01" }).id, newest = Engine.addSession(t, { number: 2, date: "2026-01-02" }).id;
  const h = Engine.addThread(t, { title: "T" }).id;
  Engine.editThread(t, h, { status: "resolved" });
  assert.equal(thrOf(t, h).closed, newest);
  Engine.editThread(t, h, { closed: old });
  Engine.editThread(t, h, { status: "dropped" });
  assert.equal(thrOf(t, h).closed, old, "switching between closed statuses moves nothing");
  Engine.editThread(t, h, { status: "resolved", closed: newest });
  assert.equal(thrOf(t, h).closed, newest, "unless the GM names one");
  Engine.editThread(t, h, { status: "open" });
  Engine.editThread(t, h, { status: "dropped" });
  assert.equal(thrOf(t, h).closed, newest, "reopened and closed again: the newest session");
});

test("204 (round 2): a session dated after today is never last session; undated ones still count", () => {
  const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 7); const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
  const last = (...rows) => { const t = Engine.newTable("x"); const ids = rows.map(([n, d]) => Engine.addSession(t, { number: n, date: d }).id); for (const id of ids) { const s = t.sessions.find(x => x.id === id); if (!s.date || s.date < TODAY) shut204(t, id); } const l = Engine.nextSession(t).last; return l ? ids[rows.findIndex((_, i) => ids[i] === l.id)] && rows[ids.indexOf(l.id)][0] : null; };
  assert.equal(last([7, tomorrow], [6, "2026-01-01"]), 6, "next week's is skipped");
  assert.equal(last([8, tomorrow], [7, TODAY], [6, "2026-01-01"]), 6, "then today's is the one being played");
  assert.equal(last([6, TODAY], [5, TODAY], [4, "2026-01-01"]), 5, "unchanged");
  assert.equal(last([7, tomorrow]), null, "only a future session: none");
  assert.equal(last([7, tomorrow], [2, ""]), 2, "undated stays in");
  const t = Engine.newTable("y");
  const six = Engine.addSession(t, { number: 6, date: "2026-10-01" }).id;
  Engine.editSession(t, six, { journal: { seed: "the seed" } });
  shut204(t, six);
  Engine.addSession(t, { number: 7, date: tomorrow });
  eq(Engine.nextSession(t).seed, "the seed");
});

// ── The close-out (Decisions 205–206) ───────────────────────────────────────
const closeOf = (t, id) => sessOf(t, id).close;
function crew(t, n, date, present, hours = null) {
  const id = Engine.addSession(t, { number: n, date }).id;
  Engine.editSession(t, id, { present, hours });
  return id;
}
const away = (name, tier, credits = null) => ({ name, present: false, ip: null, milestone: false, credits, tier, note: "" });
const here = (name, ip, extra = {}) => ({ name, present: true, ip, milestone: true, credits: null, tier: null, note: "", ...extra });

test("205: a new session has close null, and a 0.8 table opens as 0.9 with every close null and nothing else changed", () => {
  const t = Engine.newTable("x");
  const id = crew(t, 4, "2026-10-01", ["Wren"], 3);
  assert.equal(closeOf(t, id), null);
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.8";
  for (const s of old.sessions) delete s.close;
  eq(Engine.migrateTable(old), Engine.migrateTable(t));
  // A 0.8 file that already carries a close (a hand edit) is not converted either.
  old.sessions[0].close = { at: null, lines: [here("Wren", 5)] };
  assert.equal(Engine.migrateTable(old).sessions[0].close, null);
  assert.equal(Engine.migrateTable(old).meta.tableSchemaVersion, "0.23");
});

test("Decision 295 (was 206): offScreenPay is the tier's floor, Legendary has none, and an unknown tier is null", () => {
  eq(Engine.offScreenPay("novice"), 50);
  eq(Engine.offScreenPay("competent"), 300);
  eq(Engine.offScreenPay("skilled"), 1000);
  eq(Engine.offScreenPay("expert"), 4000);
  eq(Engine.offScreenPay("legendary"), null);
  for (const v of ["mythic", "", null, undefined, 3, {}]) assert.equal(Engine.offScreenPay(v), null);
});

test("206: arcDue goes by the session's number: Minor at 5, 15, 25; Major at 10, 20, 30; nothing for the rest", () => {
  for (const n of [5, 15, 25]) eq(Engine.arcDue(n), { minor: true, major: false }, String(n));
  for (const n of [10, 20, 30]) eq(Engine.arcDue(n), { minor: false, major: true }, String(n));
  for (const n of [0, 1, 4, 6, 9, 11, -5, 5.5, null, undefined, "5", NaN]) eq(Engine.arcDue(n), { minor: false, major: false }, String(n));
});

test("206: the draft works IP out at 5 an hour rounded up, and blank with no hours", () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Wren", " wren ", "Rook"], 3.5);
  const d = Engine.closeOutDraft(t, a);
  eq(d.present.map(p => [p.name, p.ip, p.milestone]), [["Wren", 18, true], ["Rook", 18, true]]);
  assert.equal(d.perHour, 5);
  Engine.editSession(t, a, { hours: 3 });
  eq(Engine.closeOutDraft(t, a).present.map(p => p.ip), [15, 15]);
  Engine.editSession(t, a, { hours: 0.5 });
  eq(Engine.closeOutDraft(t, a).present.map(p => p.ip), [3, 3], "2.5 rounds up");
  Engine.editSession(t, a, { hours: null });
  eq(Engine.closeOutDraft(t, a).present.map(p => p.ip), [null, null]);
  assert.equal(Engine.closeOutDraft(t, "SE-NOBODY00"), null);
  assert.equal(Engine.closeOutDraft({}, "SE-NOBODY00"), null);
});

test("206: the absent are the names at EARLIER sessions only, folded, first spelling, in the order first met", () => {
  const t = Engine.newTable("x");
  const s2 = crew(t, 2, "2026-09-01", ["Dez", "Rook"]);
  const s3 = crew(t, 3, "2026-09-08", ["dez", "Sol"]);
  const s4 = crew(t, 4, "2026-09-15", ["Wren"]);
  crew(t, 9, "2026-12-01", ["Planned"]);
  crew(t, 5, "2026-09-22", ["Later"]);
  eq(Engine.closeOutDraft(t, s4).absent.map(a => a.name), ["dez", "Sol", "Rook"]);
  eq(Engine.closeOutDraft(t, s2).absent, [], "nothing before the first");
  eq(Engine.closeOutDraft(t, s3).absent.map(a => a.name), ["Rook"]);
});

test("206: the remembered tier is the newest written line before this session, not the oldest, and none later", () => {
  const t = Engine.newTable("x");
  const s1 = crew(t, 1, "2026-09-01", ["Dez"]);
  const s2 = crew(t, 2, "2026-09-08", ["Wren"]);
  const s3 = crew(t, 3, "2026-09-15", ["Wren"]);
  const s4 = crew(t, 4, "2026-09-22", ["Wren"]);
  assert.ok(Engine.writeCloseOut(t, s2, { lines: [here("Wren", 5), away("dez", "novice")] }).ok);
  assert.ok(Engine.writeCloseOut(t, s3, { lines: [here("Wren", 5), away("Dez", "skilled")] }).ok);
  const later = crew(t, 5, "2026-09-29", ["Dez"]);
  assert.ok(Engine.writeCloseOut(t, later, { lines: [away("Dez", "expert")] }).ok);
  const d = Engine.closeOutDraft(t, s4);
  eq(d.absent.map(a => [a.name, a.tier, a.pay, a.noJob]), [["Dez", "skilled", 1000, false]]);
  eq(Engine.closeOutDraft(t, s2).absent.map(a => a.tier), [null]);
  assert.ok(s1);
});

test("206: newcomers are the cast this session's lines name or made on its day, with no motive, resources or Line", () => {
  const t = Engine.newTable("x");
  const named = Engine.addCastMember(t, { name: "Named" }).id;
  const given = Engine.addCastMember(t, { name: "HasLine" }).id;
  const today = Engine.addCastMember(t, { name: "Today" }).id;
  const old = Engine.addCastMember(t, { name: "Old" }).id;
  Engine.editCastMember(t, given, { line: "Hello." });
  t.cast.find(n => n.id === old).created = "2020-01-01T12:00:00.000Z";
  const s = Engine.addSession(t, { number: 4, date: TODAY }).id;
  Engine.addInteraction(t, { kind: "shared", cast: [named, given, named], text: "x", session: s });
  const names = () => Engine.closeOutDraft(t, s).newcomers.map(n => n.name).sort();
  eq(names(), ["Named", "Today"]);
  Engine.editCastMember(t, today, { motivation: "Money." });
  eq(names(), ["Named"]);
  const other = Engine.addSession(t, { number: 3, date: "2020-01-01" }).id;
  eq(Engine.closeOutDraft(t, other).newcomers.map(n => n.name), ["Old"], "created on that day");
});

test("205: writeCloseOut stores the lines and stamps; Redo replaces and never appends", () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Wren"], 3);
  assert.ok(Engine.writeCloseOut(t, a, { lines: [here("Wren", "15", { credits: "250", note: "ok" }), here("Rook", "")] }).ok);
  const c = closeOf(t, a);
  assert.match(c.at, /^\d{4}-/);
  eq(c.lines.map(l => [l.name, l.ip, l.credits, l.milestone]), [["Wren", 15, 250, true], ["Rook", null, null, true]]);
  assert.ok(Engine.writeCloseOut(t, a, { lines: [here("Wren", 20)] }).ok);
  eq(closeOf(t, a).lines.map(l => [l.name, l.ip]), [["Wren", 20]]);
  eq(Engine.migrateTable(plain(t)).sessions[0].close, closeOf(t, a), "the gate keeps what was written");
});

test("205: writeCloseOut refuses a bad line and changes nothing; a blank IP or Çredits is null", () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Wren"], 3);
  Engine.writeCloseOut(t, a, { lines: [here("Wren", 5)] });
  const before = plain(t);
  const bad = (lines, why) => { const r = Engine.writeCloseOut(t, a, { lines }); assert.equal(r.ok, false); assert.equal(r.why, why); eq(t, before, "a refusal changes nothing"); };
  bad([], "Nobody to write down.");
  bad([here("  ", 1)], "Each line needs its own name.");
  bad([here("Wren", 1), here(" wren", 2)], "Each line needs its own name.");
  for (const ip of [-1, 1.5, "x", {}, "2.5"]) bad([here("Wren", ip)], "Enter a whole number.");
  bad([here("Wren", 1, { credits: -5 })], "Enter a whole number.");
  bad([away("Dez", "mythic")], "Choose a tier.");
  eq(Engine.writeCloseOut(t, "SE-NOBODY00", { lines: [here("Wren", 1)] }), { ok: false, why: "No such session." });
  eq(Engine.writeCloseOut(t, a, null), { ok: false, why: "Nobody to write down." });
  assert.ok(Engine.writeCloseOut(t, a, { lines: [here("Wren", null, { credits: "" })] }).ok);
  eq([closeOf(t, a).lines[0].ip, closeOf(t, a).lines[0].credits], [null, null]);
});

test("205: a Milestone Point is only on a present line, an off-screen tier only on an absent one, whatever was sent", () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Wren"], 3);
  assert.ok(Engine.writeCloseOut(t, a, { lines: [away("Dez", "competent", 400), { ...away("Rook", "novice"), milestone: true }, here("Wren", 5, { tier: "expert" })] }).ok);
  const l = closeOf(t, a).lines;
  eq(l.map(x => [x.name, x.present, x.milestone, x.tier]), [["Dez", false, false, "competent"], ["Rook", false, false, "novice"], ["Wren", true, true, null]]);
  assert.ok(Engine.writeCloseOut(t, a, { lines: [{ ...here("Wren", 5), milestone: false }] }).ok);
  assert.equal(closeOf(t, a).lines[0].milestone, false, "the GM can leave the point off");
});

test("205: awardTotals sums across logs by folded name, first spelling, in the order first written", () => {
  const t = Engine.newTable("x");
  eq(Engine.awardTotals(t), []);
  const a = crew(t, 4, "2026-10-01", ["Wren"], 3), b = crew(t, 5, "2026-10-08", ["Wren"], 3);
  crew(t, 6, "2026-10-15", ["Wren"]);
  Engine.writeCloseOut(t, a, { lines: [here("Wren", 15, { credits: 100 }), here("Rook", 15)] });
  Engine.writeCloseOut(t, b, { lines: [here("wren", 20, { credits: 50 }), away(" ROOK", "novice", 80), here("Dez", null, { milestone: false })] });
  t.sessions.find(s => s.id === a).close.at = "2026-10-01T20:00:00.000Z";
  t.sessions.find(s => s.id === b).close.at = "2026-10-08T20:00:00.000Z";
  eq(Engine.awardTotals(t), [
    { name: "Wren", tag: null, ip: 35, milestones: 2, credits: 150, sessions: 2 },
    { name: "Rook", tag: null, ip: 15, milestones: 1, credits: 80, sessions: 1 },
    { name: "Dez", tag: null, ip: 0, milestones: 0, credits: 0, sessions: 1 },
  ]);
});

test("206: a thread settled with closed: this closes in this session, not the newest", () => {
  const t = Engine.newTable("x");
  const mine = Engine.addSession(t, { number: 4, date: "2026-10-01" }).id;
  const newest = Engine.addSession(t, { number: 6, date: "2026-10-15" }).id;
  const h = Engine.addThread(t, { title: "T" }).id;
  assert.ok(Engine.editThread(t, h, { status: "resolved", closed: mine }).ok);
  assert.equal(thrOf(t, h).closed, mine);
  assert.notEqual(thrOf(t, h).closed, newest);
});

test("206: the draft's arc reminder goes by the session's number, not how many sessions there are", () => {
  const t = Engine.newTable("x");
  const five = Engine.addSession(t, { number: 5, date: "2026-10-01" }).id;
  eq(Engine.closeOutDraft(t, five).arc, { minor: true, major: false }, "a table's only session, numbered 5");
  const u = Engine.newTable("y");
  for (let n = 1; n <= 4; n++) Engine.addSession(u, { number: n * 3, date: "2026-10-0" + n });
  const ten = Engine.addSession(u, { number: 10, date: "2026-10-09" }).id;
  eq(Engine.closeOutDraft(u, ten).arc, { minor: false, major: true });
  const none = Engine.addSession(u, { number: null, date: "2026-10-09" });
  eq(Engine.closeOutDraft(u, none.id).arc, { minor: false, major: false });
});

test("206: an off-screen job needs a tier: a blank one is refused with the field named, and the table is untouched; the gate stays lenient", () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Wren"], 3);
  Engine.writeCloseOut(t, a, { lines: [here("Wren", 5)] });
  const before = plain(t);
  for (const tier of [null, "", undefined]) {
    eq(Engine.writeCloseOut(t, a, { lines: [here("Wren", 5), away("Dez", tier)] }), { ok: false, why: "Choose a tier.", field: "tier", name: "Dez" });
    eq(t, before, "a refusal changes nothing");
  }
  assert.ok(Engine.writeCloseOut(t, a, { lines: [here("Wren", 5, { tier: null })] }).ok, "a present line needs none");
  const old = plain(t);
  old.sessions[0].close.lines.push(away("Dez", null));
  eq(Engine.migrateTable(old).sessions[0].close.lines.map(l => l.tier), [null, null], "a stored away line with no tier still loads");
});

// ── The Reference (Decision 207) ────────────────────────────────────────

const refEq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);   // the engine runs in its own realm
const refIds = () => D.gmReference.panels.map(p => p.id);
const refPanel = (v, id) => v.find(p => p.id === id);
const refStrings = v => {
  const out = [];
  (function walk(x) { if (typeof x === "string") out.push(x); else if (x && typeof x === "object") Object.values(x).forEach(walk); })(v);
  return out;
};

test("207: gmReference with no pack and no search returns every panel in the data, in order, each with every key; the Codex is there with no parts", () => {
  const v = Engine.gmReference([], {});
  refEq(v.map(p => p.id), refIds());
  for (const p of v) {
    refEq(Object.keys(p).sort(), ["id", "parts", "title"]);
    assert.ok(p.title && Array.isArray(p.parts));
    for (const part of p.parts) {
      refEq(Object.keys(part).sort(), ["columns", "footText", "items", "rows", "text", "title"]);
      for (const i of part.items) refEq(Object.keys(i).sort(), ["more", "term", "text"]);
    }
  }
  refEq(refPanel(v, "codex").parts, []);
  assert.ok(v.filter(p => p.id !== "codex").every(p => p.parts.length), "every other panel has something");
});

test("207: every `from` in the data resolves, and a bad panel is left out, not thrown", () => {
  const froms = D.gmReference.panels.filter(p => p.from).map(p => p.from);
  refEq(froms, ["conditions", "packs", "hits", "pain", "recovery", "weaponTags", "crank", "skills", "powers", "equipment"]);
  assert.equal(Engine.gmReference([], {}).length, D.gmReference.panels.length, "no panel the data lists is left out");
  withData(D, "weaponTagGlossary", [], () => assert.ok(!Engine.gmReference([], {}).some(p => p.id === "tags"), "a panel with nothing to show is left out, not drawn empty"));
  const old = D.gmReference.panels;
  try {
    D.gmReference.panels = [{ id: "a", title: "A", from: "nowhere" }, { title: "No id", parts: [] }, { id: "bad id", title: "x", parts: [] },
      { id: "c", title: "C", parts: [{ rows: "x", items: "y" }] },
      { id: "d", title: "D", parts: [{ columns: [1], rows: [[1, null, "ok"], "x", 5] }] }];
    const v = Engine.gmReference([], {});
    refEq(v.map(p => p.id), ["c", "d"], "an unknown `from`, no id and a bad id are left out");
    refEq(v[0].parts[0].rows, []);
    refEq(v[1].parts[0].rows, [["", "", "ok"]], "cells that aren't strings read empty; a row that isn't a list is dropped");
    refEq(v[1].parts[0].columns, [""]);
  } finally { D.gmReference.panels = old; }
});

test("207: gmReference is total: any packs, any filter, a hostile pack", () => {
  const hostile = Engine.migratePack(syntheticPack({
    origins: [{ id: "o1", name: "<img onerror=x>", text: "t", modifiers: { BOD: "x", REF: 2, "__proto__": 1 } }, null, 5],
    traits: [{ id: "t1", name: null, text: 5, kind: "nope", origin: "o1" }, { id: "t2", name: "n", text: "t", kind: "origin", origin: "zz" }],
    tiers: [{ id: "x", name: 5, text: null }] }));
  for (const packs of [undefined, null, "x", 5, [{}], [null, 5, { meta: 1 }], [hostile], twoPacks()])
    for (const f of [undefined, null, 5, "prone", { q: {} }, { q: 5 }, { q: "prone" }, { q: "  " }]) {
      const v = Engine.gmReference(packs, f);
      assert.ok(Array.isArray(v));
    }
  const old = D.gmReference;
  try {
    for (const bad of [undefined, null, "x", {}, { panels: "x" }, { panels: [null, 5, "x"] }]) {
      D.gmReference = bad;
      refEq(Engine.gmReference([], { q: "x" }), []);
      assert.ok(Array.isArray(Engine.gmReference([], {})));
    }
  } finally { D.gmReference = old; }
});

test("207: no flagNote reaches the Reference", () => {
  const notes = [];
  (function walk(x) { if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (k === "flagNote" && typeof v === "string") notes.push(v); else walk(v); } })(D);
  assert.ok(notes.length > 0, "found the data's flag notes");
  const all = refStrings(Engine.gmReference(twoPacks(), {}));
  for (const n of notes) for (const s of all) assert.ok(!s.includes(n.slice(0, 30)), `a flagNote reached the Reference: ${n.slice(0, 40)}`);
  assert.ok(!all.some(s => /\bF\d{1,2}\b/.test(s)), "no flag id reaches the Reference");
  const dying = D.damageRules.whileDying;
  const hits = refPanel(Engine.gmReference([], {}), "hits");
  assert.ok(refStrings(hits).includes(dying.resetText), "Dying's Reset text shows (F24 closed: Decision 220, no player note left)");
  assert.ok(!dying.flagNote && !dying.playerNote && !dying.flagged, "whileDying carries no F24 note");
});

test("207: Conditions: one item per Condition, in order, with its effect and recovery, then how they work", () => {
  const [list, how] = refPanel(Engine.gmReference([], {}), "conditions").parts;
  refEq(list.items.map(i => i.term), D.conditions.map(c => c.name));
  list.items.forEach((i, n) => { assert.equal(i.text, D.conditions[n].effect); assert.ok(i.more.includes(D.conditions[n].recovery)); });
  assert.equal(how.title, "How Conditions work");
  refEq(how.items.map(i => i.text), [D.conditionRules.noStacking, D.conditionRules.helpless, D.conditionRules.painClamp,
    D.conditionRules.rollPenalty.text, D.conditionRules.penaltyStacking.text]);
  assert.ok(how.items.every(i => i.term === "" && i.more.length === 0));
});

test("207: the Codex: a pack's tiers, roles, origins and traits; two packs each name theirs", () => {
  const one = refPanel(Engine.gmReference([Engine.migratePack(syntheticPack())], {}), "codex").parts;
  refEq(one.map(p => p.title), ["Tiers", "Enemy roles", "NPC roles", "Origins", "Traits"]);
  const [tiers, enemy, npc, origins, traits] = one;
  refEq(tiers.items.map(i => i.term), ["Slight", "Middling"]);
  refEq(tiers.items[0].more, ["Mostly low scores, one standout.", "A trait or two, no more."]);
  refEq(enemy.items[0].more, ["Tier 1"]);
  refEq(npc.items.map(i => i.term), ["Gatherer", "Lookout"]);
  refEq(origins.items[0].more, ["BOD +1 · REF −1"], "the modifiers as STAT +n, in the stats' order");
  refEq(traits.items.map(i => i.more[0]), ["Universal", "Origin · Dock", "Signature", "Origin · Spire"]);
  assert.ok(one.every(p => p.items.every(i => !i.more.includes("Test Pack"))), "one pack: its name isn't repeated");
  const two = refPanel(Engine.gmReference(twoPacks(), {}), "codex").parts;
  refEq(two.find(p => p.title === "Origins").items.map(i => i.more.at(-1)), ["Test Pack", "Test Pack", "Second", "Second"]);
  assert.ok(two.every(p => p.items.every(i => ["Test Pack", "Second"].includes(i.more.at(-1)))), "each item ends with its pack");
});

test("207: Pain Levels: the text's three numbers follow painPenaltiesPerLevel", () => {
  const text = () => refPanel(Engine.gmReference([], {}), "pain").parts[0].text;
  assert.equal(text(), "Each Pain Level: −1 to Skill Checks, −1 Essence die, −5% on Breaker Checks.");
  const pp = D.resources.healthLevels.painPenaltiesPerLevel;
  withData(pp, "skillChecks", -2, () => assert.match(text(), /−2 to Skill Checks/));
  withData(pp, "essenceCheckDice", -3, () => assert.match(text(), /−3 Essence dice/));
  withData(pp, "breakerCheckPercent", -7, () => assert.match(text(), /−7% on Breaker/));
  const rows = refPanel(Engine.gmReference([], {}), "pain").parts[0].rows;
  refEq(rows, D.resources.healthLevels.painLevels.map(l => [l.label, l.description]));
});

test("Decision 295: the close-out offers the floor, and no job at Legendary", () => {
  const t = Engine.newTable("x");
  crew(t, 1, "2026-09-01", ["Dez", "Ash"]);
  const s2 = crew(t, 2, "2026-09-08", ["Wren"]);
  assert.ok(Engine.writeCloseOut(t, s2, { lines: [here("Wren", 5), away("Dez", "competent"), away("Ash", "legendary")] }).ok);
  const s3 = crew(t, 3, "2026-09-15", ["Wren"]);
  const d = Engine.closeOutDraft(t, s3);
  eq(d.absent.map(a => [a.name, a.tier, a.pay, a.noJob]), [["Dez", "competent", 300, false], ["Ash", "legendary", null, true]]);
  eq(Engine.closeOutDraft(t, s2).absent.map(a => [a.tier, a.pay, a.noJob]), [[null, null, false], [null, null, false]], "a name with no tier yet has neither");
  assert.ok(Engine.writeCloseOut(t, s3, { lines: [here("Wren", 5), away("Dez", "competent"), away("Ash", "legendary")] }).ok, "a Legendary away line still writes, with no credits");
});

test("207: CRANK: a row per tier, the off-screen column is offScreenPay's, and Legendary's is a dash", () => {
  const part = refPanel(Engine.gmReference([], {}), "crank").parts[0];
  assert.equal(part.text, D.resources.crank.description);
  refEq(part.rows.map(r => r[0]), D.resources.crank.tiers.map(t => t.name));
  const leg = part.rows.at(-1);
  assert.equal(leg[2], Engine.crankPayText(D.resources.crank.tiers.at(-1)));
  assert.equal(leg[3], "—");
  assert.equal(part.rows[1][3], `${Engine.creditSymbol()}300`);
  assert.equal(part.rows[0][3], `${Engine.creditSymbol()}50`);
});

test("207: Rate of fire agrees with the data: the Mode and Rounds columns are weaponRules.rofModes", () => {
  const rows = refPanel(Engine.gmReference([], {}), "rof").parts[0].rows;
  refEq(rows.map(r => [r[0], Number(r[1])]), D.weaponRules.rofModes.map(m => [m.name, m.rounds]));
});

test("207: the search folds case, space and the minus, and keeps what matches", () => {
  const ids = (q, packs = []) => Engine.gmReference(packs, { q }).map(p => p.id);
  refEq(ids("prone"), ["conditions", "actions", "hits", "tags"]);
  const v = Engine.gmReference([], { q: "prone" });
  refEq(refPanel(v, "conditions").parts.flatMap(p => p.items).map(i => i.term), ["Prone"]);
  refEq(refPanel(v, "actions").parts.flatMap(p => p.items).map(i => i.term), ["Drop prone"]);
  refEq(refPanel(v, "hits").parts.map(p => p.title), ["Shock", "At zero"]);
  refEq(refPanel(v, "tags").parts.flatMap(p => p.items).map(i => i.term), ["Knockdown"]);
  refEq(ids("PRONE"), ids("prone"));
  refEq(ids("  prone "), ids("prone"));
  // A part's title keeps the whole part; a panel's, the whole panel.
  const mv = refPanel(Engine.gmReference([], { q: "movement" }), "actions").parts;
  refEq(mv.map(p => p.title), ["Movement"]);
  assert.equal(mv[0].rows.length, 3, "no cell says movement, the part's title does");
  assert.equal(refPanel(Engine.gmReference([], { q: "conditions" }), "conditions").parts.length, 2);
  assert.equal(refPanel(Engine.gmReference([], { q: "conditions" }), "conditions").parts[0].items.length, D.conditions.length);
  // A minus is a minus: U+2212 folds to a hyphen; nothing else does.
  const partial = q => refPanel(Engine.gmReference([], { q }), "modifiers");
  refEq(partial("-1").parts[0].rows.map(r => r[0]), ["Partial −1"], "a hyphen finds the true minus");
  assert.ok(partial("−1"), "and so does the minus itself");
  assert.ok(!Engine.gmReference([], { q: "–5" }).some(p => p.id === "modifiers"), "an en dash isn't a minus");
  // A column heading or a footnote that matches keeps the whole part.
  const cover = refPanel(Engine.gmReference([], { q: "cover" }), "modifiers").parts;
  refEq(cover.map(p => p.title), ["Modifiers"]);
  assert.equal(cover[0].rows.length, 4); assert.match(cover[0].footText, /Area attacks/);
  refEq(refPanel(Engine.gmReference([], { q: "extreme" }), "modifiers").parts.map(p => p.title), ["Range bands"]);
  assert.equal(refPanel(Engine.gmReference([], { q: "off-screen" }), "crank").parts[0].rows.length, D.resources.crank.tiers.length);
  assert.ok(refPanel(Engine.gmReference([], { q: "area attacks" }), "modifiers"), "the footnote is searched");
  refEq(Engine.gmReference([], { q: "zzzz" }), []);
  refEq(Engine.gmReference([], { q: "" }), Engine.gmReference([], {}));
  // A kept row keeps its footnote; a part kept whole keeps everything.
  assert.equal(partial("blind").parts[0].footText, D.gmReference.panels.find(p => p.id === "modifiers").parts[0].footText);
  assert.equal(partial("range bands").parts[0].footText, "", "the Range bands part has none");
  // The Codex: no pack, no search keeps the panel; a search with no pack drops it.
  assert.ok(ids("").includes("codex"));
  assert.ok(!ids("tier").includes("codex"));
  assert.ok(ids("salt nerve", twoPacks()).includes("codex"));
});

// ── The secretary (Decision 208) ───────────────────────────────────────────
const eq208 = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
function secretaryTable() {
  const cond = D.conditions.find(c => !c.location && !c.counter).id;
  return Engine.migrateTable({
    meta: { kind: "shadows-table", id: Engine.newTable().meta.id, tableSchemaVersion: "0.10" },
    cast: [
      { id: "C-AAAA0001", name: "Marta Voss", flavor: "a fixer", line: "works the docks", affiliations: ["Dockhands"],
        block: { traits: [{ name: "Quick", text: "never sleeps at the tide" }], armor: ["Duster"], gear: ["grapnel"] } },
      { id: "C-AAAA0002", name: "Rook’s Cousin", gmNote: "owes the Lantern" },
    ],
    sessions: [
      { id: "SE-AAAAAAA1", number: 3, date: "2026-10-01", journal: { happened: "A long night. ".repeat(14) + "the warehouse burned", seed: "find the courier" },
        close: { at: "2026-10-01T10:00:00Z", lines: [{ name: "Nyx", present: true, ip: 5, note: "bled for the cause" }] } },
    ],
    interactions: [{ id: "I-AAAAAAA1", kind: "shared", cast: [{ kind: "cast", id: "C-GNNE0000", name: "Wendell Ghost" }], text: "met" }],
    threads: [{ id: "TH-AAAAAAA1", title: "The courier", notes: "ask about the ferry" }],
    notes: [{ id: "N-AAAAAAA1", title: "Lantern bartender", text: "Ike" }],
    encounters: [{ id: "EN-AAAAAAA1", name: "Dock fight", status: "planned",
      rows: [{ id: "R-AAAAAAA1", kind: "pc", name: "Nyx", conditions: [{ id: cond, source: "a rusted harpoon" }] }] }],
  });
}
const found = (t, q) => Engine.tableSearch(t, q).map(h => [h.kind, h.id, h.field]);

test("208: table schema 0.10; a note's session is null for an old table, kept when real, nulled when not", () => {
  assert.equal(Engine.newTable().meta.tableSchemaVersion, "0.23");
  const base = v => ({ meta: { tableSchemaVersion: v }, sessions: [{ id: "SE-AAAAAAA1", number: 1 }],
    notes: [{ id: "N-AAAAAAA1", session: "SE-AAAAAAA1" }, { id: "N-AAAAAAA2", session: "S-NOPE0000" }] });
  for (const n of Engine.migrateTable(base("0.9")).notes) assert.equal(n.session, null, "an old table guesses nothing");
  const m = Engine.migrateTable(base("0.10"));
  eq208(m.notes.map(n => n.session), ["SE-AAAAAAA1", null]);
  for (const bad of [5, {}, "__proto__", ["SE-AAAAAAA1"], true]) {
    const x = base("0.10"); x.notes[0].session = bad;
    assert.equal(Engine.migrateTable(x).notes[0].session, null, JSON.stringify(bad));
  }
  // The loop order: a session defined later in its array is still checked against.
  const later = { meta: { tableSchemaVersion: "0.10" }, notes: [{ id: "N-AAAAAAA1", session: "SE-BBBBBBB2" }],
    sessions: [{ id: "SE-AAAAAAA1" }, { id: "SE-BBBBBBB2" }] };
  assert.equal(Engine.migrateTable(later).notes[0].session, "SE-BBBBBBB2");
});

test("208 (U2): a jot files to the open session, however long ago it was dated; an explicit session wins; blank is refused", () => {
  const t = Engine.newTable("x");
  const a = Engine.addSession(t, { number: 1, date: "2026-10-05" }).id;
  const sess = id => t.notes.find(n => n.id === id).session;
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", date: "2026-10-05", jot: true }).id), a);
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", date: "2026-10-06", jot: true }).id), a, "a jot's own day no longer decides it");
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", jot: true }).id), a);
  const b = Engine.addSession(t, { number: 2, date: "2026-10-05" }).id;
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", jot: true }).id), b, "the latest one is open");
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", date: "2026-10-05", session: a }).id), a);
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", session: "S-NOPE0000" }).id), null, "no jot, no session: the Notes tab's New note");
  Engine.writeCloseOut(t, b, { lines: [{ name: "Mara", present: true }] });
  assert.equal(sess(Engine.addTableNote(t, { text: "Ike", jot: true }).id), null, "the latest is closed out: nothing is open");
  const n = t.notes.length;
  for (const text of ["", "  \n ", undefined, 5]) eq208(Engine.addTableNote(t, { text, jot: true }), { ok: false, why: "Write something first." });
  assert.equal(t.notes.length, n, "nothing added");
  assert.ok(Engine.addTableNote(t, {}).ok, "the Notes tab's New note may be empty");
});

const nextWeek = (() => { const d = new Date(); d.setDate(d.getDate() + 7); const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();

test("U2: the open session is the latest not after today, while not closed out", () => {
  const t = Engine.newTable("x");
  assert.equal(Engine.openSession(t), null);
  const six = Engine.addSession(t, { number: 6, date: "2026-10-24" }).id;
  const seven = Engine.addSession(t, { number: 7, date: "2026-10-31" }).id;
  const eight = Engine.addSession(t, { number: 8, date: nextWeek }).id;
  assert.equal(Engine.openSession(t).id, seven, "next week's is planned, not open (mutation: drop the date rule and this is 8)");
  Engine.writeCloseOut(t, seven, { lines: [{ name: "Mara", present: true }] });
  assert.equal(Engine.openSession(t), null, "closed out: none is open, and 6 does not take over (mutation: drop the close rule)");
  Engine.editSession(t, eight, { date: TODAY });
  assert.equal(Engine.openSession(t).id, eight, "dated today and not closed out");
  assert.ok(six);
  // Total over junk: a session or null, never a throw.
  for (const junk of [null, undefined, 5, "x", {}, { sessions: "no" }, { sessions: [null, 3, { number: "x", date: 7, close: "yes" }, { id: "a", number: 2, date: "nope", close: null }] }]) {
    const r = Engine.openSession(junk);
    assert.ok(r === null || typeof r === "object", "junk gives a session or null");
  }
});

test("U2: a jot files to the open session; an interaction keeps its day", () => {
  const t = Engine.newTable("x");
  const seven = Engine.addSession(t, { number: 7, date: "2026-10-31" }).id;
  const jot = Engine.addTableNote(t, { text: "Ike", date: TODAY, jot: true });
  assert.equal(t.notes.find(n => n.id === jot.id).session, seven, "today is not 10/31, and the jot still goes to Session 7");
  const line = Engine.addInteraction(t, { text: "Met Ike", date: TODAY });
  assert.equal(t.interactions.find(x => x.id === line.id).session, null, "an interaction takes only the session dated its day (203)");
  const old = Engine.addInteraction(t, { text: "Met Ike", date: "2026-10-31" });
  assert.equal(t.interactions.find(x => x.id === old.id).session, seven);
});

test("U2: Next session counts an open session as being played", () => {
  const t = Engine.newTable("x");
  const six = Engine.addSession(t, { number: 6, date: "2026-10-24" }).id;
  const seven = Engine.addSession(t, { number: 7, date: "2026-10-31" }).id;
  Engine.editSession(t, six, { journal: { seed: "six's seed" } });
  Engine.editSession(t, seven, { journal: { seed: "seven's seed" } });
  let n = Engine.nextSession(t);
  assert.deepEqual([n.last.id, n.seed], [six, "six's seed"], "7, resumed on another night, is being played: last is 6");
  Engine.writeCloseOut(t, seven, { lines: [{ name: "Mara", present: true }] });
  n = Engine.nextSession(t);
  assert.deepEqual([n.last.id, n.seed], [seven, "seven's seed"], "closed out, 7 is behind us");
});

test("U2: clocks near full, nearest first, ownerless included", () => {
  const t = deadAir();
  const near = Array.from(Engine.clocksNearFull(t));
  assert.deepEqual(near.map(e => e.clock.name), ["Dex before the full moon", "Joss's network", "Ibarra's patience", "Rook's contract on Mara"], "the order named three; Rook's 2 of 4 is two from full too");
  assert.equal(near[0].owner, null, "no owner");
  assert.equal(near[2].owner.kind, "faction");
  assert.ok(near[2].owner.name && near[2].owner.id);
  const full = t.clocks.find(c => c.name === "Ibarra's patience");
  full.filled = full.segments;
  assert.ok(!Engine.clocksNearFull(t).some(e => e.clock === full), "a full clock isn't near");
  assert.equal(Engine.clocksNearFull(t, 0).length, 0);
  for (const junk of [null, 5, {}, { clocks: "no" }, { clocks: [null, 3, { segments: "x", filled: 2 }, { segments: 4, filled: NaN }, { segments: 0, filled: 0 }, { segments: 4, filled: 3, on: 7 }] }]) {
    const r = Array.from(Engine.clocksNearFull(junk));
    assert.ok(r.every(e => e.clock && typeof e.clock === "object"));
  }
  assert.equal(Array.from(Engine.clocksNearFull({ clocks: [{ segments: 4, filled: 3, on: 7 }] })).length, 1, "a junk owner is no owner");
});

test("208: editTableNote sets and clears session; removeSession nulls its notes; sessionNotes newest first", () => {
  const t = Engine.newTable("x");
  const s = Engine.addSession(t, {}).id, other = Engine.addSession(t, {}).id;
  const mk = (text, created, session) => { const r = Engine.addTableNote(t, { text, session }); t.notes.find(n => n.id === r.id).created = created; return r.id; };
  const old = mk("old", "2026-10-01T00:00:00Z", s), mid = mk("mid", "2026-10-02T00:00:00Z", s), nu = mk("new", "2026-10-03T00:00:00Z", s);
  mk("elsewhere", "2026-10-04T00:00:00Z", other);
  eq208(Engine.sessionNotes(t, s).map(n => n.text), ["new", "mid", "old"]);
  eq208(Engine.sessionNotes(t, "S-NOPE0000"), []); eq208(Engine.sessionNotes(null, s), []); eq208(Engine.sessionNotes(t, undefined), []);
  assert.ok(Engine.editTableNote(t, mid, { session: other }).ok);
  assert.equal(t.notes.find(n => n.id === mid).session, other);
  assert.ok(Engine.editTableNote(t, mid, { session: null }).ok);
  assert.equal(t.notes.find(n => n.id === mid).session, null);
  for (const bad of ["S-NOPE0000", 5, {}, undefined]) {
    Engine.editTableNote(t, old, { session: bad });
    assert.equal(t.notes.find(n => n.id === old).session, s, "a stranger leaves it");
  }
  Engine.removeSession(t, s);
  assert.equal(t.notes.find(n => n.id === nu).session, null);
  assert.equal(t.notes.find(n => n.text === "elsewhere").session, other);
});

test("208: tableSearch finds each kind by a word only in its least obvious field, and names the record and the field", () => {
  const t = secretaryTable();
  eq208(found(t, "tide"), [["cast", "C-AAAA0001", "Trait"]]);
  eq208(found(t, "grapnel"), [["cast", "C-AAAA0001", "Gear"]]);
  eq208(found(t, "dockhands"), [["cast", "C-AAAA0001", "Affiliation"]]);
  eq208(found(t, "bled for"), [["session", "SE-AAAAAAA1", "Close-out"]]);
  eq208(found(t, "courier").filter(h => h[0] === "session"), [["session", "SE-AAAAAAA1", "journal.seed"]]);
  eq208(found(t, "wendell"), [["interaction", "I-AAAAAAA1", "With"]]);
  eq208(found(t, "ferry"), [["thread", "TH-AAAAAAA1", "Notes"]]);
  eq208(found(t, "bartender"), [["note", "N-AAAAAAA1", "Title"]]);
  eq208(found(t, "harpoon"), [["encounter", "EN-AAAAAAA1", "Condition"]]);
  assert.equal(Engine.tableSearch(t, "wendell")[0].title, "Wendell Ghost");
  assert.equal(Engine.tableSearch(t, "ike")[0].title, "Lantern bartender");
});

test("208: every word, in any order", () => {
  const t = secretaryTable();
  eq208(found(t, "docks fixer"), [["cast", "C-AAAA0001", "Line"]]);
  eq208(found(t, "fixer dock"), [["cast", "C-AAAA0001", "Flavor"]], "the first word names the field");
  eq208(found(t, "fixer zzzz"), []);
});

test("208: folding: case, spaces and apostrophes; hit is the text as written, even past a char that lowercases longer", () => {
  const t = secretaryTable();
  for (const q of ["ROOK", "  rook  ", "rook's", "ROOK’S", "rook‘s"]) eq208(found(t, q), [["cast", "C-AAAA0002", "Name"]], q);
  assert.equal(Engine.tableSearch(t, "rook's")[0].snip.hit, "Rook’s");
  assert.equal(Engine.tableSearch(t, "ROOK")[0].snip.hit, "Rook");
  t.cast[1].gmNote = "İİ then Rook’s cut";
  t.cast[1].name = "Zed";
  const h = Engine.tableSearch(t, "rook’s")[0];
  assert.equal(h.field, "GM note"); assert.equal(h.snip.hit, "Rook’s"); assert.equal(h.snip.before, "İİ then ");
});

test("208: the snippet cuts at a space, with an ellipsis where it cut", () => {
  const t = secretaryTable();
  const h = Engine.tableSearch(t, "burned")[0];
  assert.equal(h.field, "journal.happened");
  assert.ok(h.snip.before.startsWith("…") && h.snip.before.length <= 61, h.snip.before);
  assert.match(h.snip.before, /^…(A long night\. )*(long night\. |night\. )?/, "cut after a space: " + h.snip.before);
  assert.ok(!/^…[a-z]/.test(h.snip.before) || /^…(long|night)/.test(h.snip.before), h.snip.before);
  assert.equal(h.snip.after, "");
  const start = Engine.tableSearch(t, "a long night")[0];
  assert.equal(start.snip.before, "");
  assert.ok(start.snip.after.endsWith("…") && start.snip.after.length <= 61);
});

test("208: results come back in order: cast, sessions, interactions, threads, notes, encounters", () => {
  const t = secretaryTable();
  t.cast[0].gmNote = "zq"; t.sessions[0].journal.fallout = "zq"; t.interactions[0].text = "zq";
  t.threads[0].notes = "zq"; t.notes[0].text = "zq"; t.encounters[0].name = "zq";
  // Kind order holds within each half; a hit whose title holds the word comes first (Decision 336): here the encounter named "zq".
  eq208(Engine.tableSearch(t, "zq").map(h => h.kind), ["encounter", "cast", "session", "interaction", "thread", "note"]);
});

test("208: under two characters is nothing; tableSearch is total and never writes", () => {
  const t = secretaryTable();
  for (const q of ["", " ", "d", "  d ", undefined, null, 5, {}, []]) eq208(Engine.tableSearch(t, q), [], String(q));
  const before = JSON.stringify(t);
  for (const tt of [undefined, null, {}, 5, "x", [], { cast: 5, sessions: [null], notes: [5], encounters: [{ rows: 5 }] }, Engine.migrateTable({ cast: [{ name: { a: 1 } }], notes: "x" })])
    for (const q of ["dock", undefined, 5, {}]) assert.ok(Array.isArray(Engine.tableSearch(tt, q)));
  Engine.tableSearch(t, "dock"); Engine.tableSearch(t, "a long night");
  assert.equal(JSON.stringify(t), before);
});

test("208: a search over 200 members and 100 sessions is quick", () => {
  const t = Engine.newTable("big");
  for (let i = 0; i < 200; i++) { const r = Engine.addCastMember(t, { name: "Member " + i }); Engine.editCastMember(t, r.id, { flavor: "a person who lives by the docks " + i, gmNote: "x".repeat(300) }); }
  for (let i = 0; i < 100; i++) { const r = Engine.addSession(t, {}); Engine.editSession(t, r.id, { journal: { happened: "the crew went to the harbor and argued. ".repeat(40), seed: "next" } }); }
  Engine.tableSearch(t, "warm up");
  const t0 = performance.now();
  for (let i = 0; i < 10; i++) Engine.tableSearch(t, "harbor docks");
  const per = (performance.now() - t0) / 10;
  console.log(`# tableSearch, 200 members + 100 sessions: ${per.toFixed(1)} ms`);
  assert.ok(per < 50, `${per} ms`);
});

// ── Wave Initiative (Decision 210) ─────────────────────────────────────────
function waveTable() {
  const t = Engine.newTable("W");
  const e = Engine.addEncounter(t, { name: "Docks" }).id;
  const other = encOf(t, e).sides[1].id;
  const pcA = addPc(t, e, "PC14", { order: 14 }), pcB = addPc(t, e, "PC8", { order: 8 });
  const t16 = addPc(t, e, "T16", { order: 16 }), tNone = addPc(t, e, "TNone");
  Engine.editParticipant(t, e, t16, { side: other }); Engine.editParticipant(t, e, tNone, { side: other });
  return { t, e, other, pcA, pcB, t16, tNone };
}
const names = (t, e) => Engine.encounterView(t, e, []).rows.map(r => r.name);
const wave = (t, e) => assert.ok(Engine.editEncounter(t, e, { by: "wave" }).ok);
const roll = (t, e, side, n) => assert.ok(Engine.setSideRoll(t, e, side, n).ok);

test("210: table schema 0.11; a 0.10 table opens one at a time with two sides, PCs on the crew's, nobody an ally", () => {
  assert.equal(Engine.newTable().meta.tableSchemaVersion, "0.23");
  const t = Engine.newTable("Old");
  const e = Engine.addEncounter(t, { name: "E" }).id;
  const m1 = Engine.addCastMember(t, { name: "Marta" }).id;
  addPc(t, e, "P"); Engine.addParticipant(t, e, { kind: "cast", id: m1 });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.10";
  delete old.encounters[0].by; delete old.encounters[0].sides;
  for (const r of old.encounters[0].rows) delete r.side;
  old.cast[0].ally = true;   // a 0.10 file has none: nothing is guessed
  const m = Engine.migrateTable(old), en = m.encounters[0];
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq([en.by, en.sides.length, en.sides[0]], ["person", 2, { id: "crew", name: "", roll: null }]);
  eq(en.rows.map(r => r.side), ["crew", en.sides[1].id]);
  eq(m.cast.map(n => n.ally), [false]);
  eq(Engine.migrateTable(old), m, "the same table opens the same way twice");
});

test("210: a 0.11 file's hostile by, sides and side read their defaults; real values are kept", () => {
  const t = Engine.newTable("H");
  const e = Engine.addEncounter(t, {}).id;
  addPc(t, e, "P"); addPc(t, e, "Q");
  const hostile = plain(t), en = hostile.encounters[0];
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: "SD-AAAAAAA" + i, name: "n" + i }));
  en.by = "side";
  en.sides = [{ id: "SD-AAAAAAA1", name: 5 }, { id: "SD-AAAAAAA1", name: "dup" }, { id: "__proto__", name: "p" }, null, 7, ...nine];
  en.rows[0].side = "enemy"; en.rows[1].side = "SD-AAAAAAA3";
  hostile.cast = [{ id: "N-AAAAAAAA", name: "A", ally: "yes" }, { id: "N-AAAAAAAB", name: "B", ally: true }];
  const m = Engine.migrateTable(hostile), me = m.encounters[0];
  assert.equal(me.by, "person");
  assert.equal(me.sides[0].id, "crew");
  assert.ok(me.sides.length <= 6);
  assert.equal(new Set(me.sides.map(s => s.id)).size, me.sides.length);
  assert.ok(me.sides.every(s => s.id === "crew" || /^SD-[0-9A-HJKMNP-TV-Z]{8}$/.test(s.id)));
  assert.equal(me.sides[1].name, "", "a name that is not text reads blank");
  assert.equal(me.rows[0].side, "crew", "a side that names nothing reads from the kind");
  assert.equal(me.rows[1].side, "SD-AAAAAAA3", "a real one is kept");
  eq(m.cast.map(n => n.ally), [false, true]);
  const kept = plain(t); kept.encounters[0].by = "wave";
  assert.equal(Engine.migrateTable(kept).encounters[0].by, "wave");
});

test("261: in waves each side's own roll orders the sides, not its rows' results", () => {
  const { t, e, other } = waveTable();
  eq(names(t, e), ["T16", "PC14", "PC8", "TNone"], "one at a time: everyone by result");
  wave(t, e);
  roll(t, e, "crew", 12); roll(t, e, other, 9);
  eq(names(t, e), ["PC14", "PC8", "T16", "TNone"], "the crew's 12 beats 9, whatever the rows' results");
  roll(t, e, other, 13);
  eq(names(t, e), ["T16", "TNone", "PC14", "PC8"], "13 beats 12");
});

test("261: within a side rows go in the order added, Goes last at the end; a row's own result is not read in waves", () => {
  const { t, e, other, pcA, pcB } = waveTable();
  wave(t, e);
  roll(t, e, "crew", 12); roll(t, e, other, 9);
  Engine.editParticipant(t, e, pcB, { order: 20 });
  eq(names(t, e), ["PC14", "PC8", "T16", "TNone"], "PC8's 20 doesn't move it, nor its side");
  Engine.editParticipant(t, e, pcA, { last: true });
  eq(names(t, e), ["PC8", "PC14", "T16", "TNone"], "Goes last is last of its side");
  Engine.editParticipant(t, e, pcA, { last: false });
  assert.ok(Engine.editEncounter(t, e, { by: "person" }).ok);
  eq(names(t, e).slice(0, 1), ["PC8"], "one at a time reads the 20 again");
});

test("261: a side with no roll goes after those with one, in list order; none anywhere is list order, the crew first", () => {
  const { t, e, other } = waveTable();
  wave(t, e);
  const third = Engine.addSide(t, e, { name: "The Saints" }).id;
  Engine.editParticipant(t, e, addPc(t, e, "S", { order: 3 }), { side: third });
  eq(Engine.encounterView(t, e, []).sides.map(s => s.id), ["crew", other, third], "none anywhere: list order, the crew first");
  roll(t, e, third, 10);
  eq(Engine.encounterView(t, e, []).sides.map(s => s.id), [third, "crew", other], "the one with a roll first, the rest in list order");
  roll(t, e, third, null);
  eq(Engine.encounterView(t, e, []).sides.map(s => s.id), ["crew", other, third]);
});

test("261: equal side rolls flag both sides, never a row; one at a time still flags rows", () => {
  const { t, e, other, pcB } = waveTable();
  addPc(t, e, "Two", { order: 14 });
  eq(Engine.encounterView(t, e, []).rows.filter(r => r.ties).length, 2, "one at a time: the two 14s");
  wave(t, e);
  roll(t, e, "crew", 14); roll(t, e, other, 14);
  const v = Engine.encounterView(t, e, []);
  eq(v.sides.map(s => s.tied), [true, true]);
  assert.equal(v.rows.some(r => r.ties), false, "no row is flagged");
  roll(t, e, other, 9);
  eq(Engine.encounterView(t, e, []).sides.map(s => s.tied), [false, false]);
  Engine.editParticipant(t, e, pcB, { order: 14 });
  assert.equal(Engine.encounterView(t, e, []).rows.some(r => r.ties), false, "rows' results are not read in waves");
});

test("261: three sides: the middle roll goes second", () => {
  const { t, e, other } = waveTable();
  wave(t, e);
  const s = Engine.addSide(t, e, { name: "The Saints" });
  assert.ok(s.ok);
  Engine.editParticipant(t, e, addPc(t, e, "S15", { order: 15 }), { side: s.id });
  roll(t, e, other, 16); roll(t, e, s.id, 15); roll(t, e, "crew", 14);
  eq(names(t, e), ["T16", "TNone", "S15", "PC14", "PC8"]);
  eq(Engine.encounterView(t, e, []).sides.map(x => x.title), ["The other side", "The Saints", "The crew"]);
});

test("261: Start in waves lands on the higher roll's first row; Next goes side by side, then Reset, then round 2", () => {
  const { t, e, other, t16, tNone, pcA, pcB } = waveTable();
  wave(t, e);
  roll(t, e, other, 16); roll(t, e, "crew", 14);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).turn, t16, "the other side is first");
  const seen = [encOf(t, e).turn];
  for (let i = 0; i < 3; i++) { assert.ok(Engine.nextTurn(t, e).ok); seen.push(encOf(t, e).turn); }
  eq(seen, [t16, tNone, pcA, pcB]);
  const last = Engine.nextTurn(t, e);
  eq([last.reset, encOf(t, e).turn], [true, null]);
  assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
  eq([encOf(t, e).round, encOf(t, e).turn], [2, t16], "round 2 starts on the first side's first row");
});

test("210: Start in waves picks the first side by its place, not the best row added first", () => {
  const t = Engine.newTable("S");
  const e = Engine.addEncounter(t, {}).id, other = encOf(t, e).sides[1].id;
  const tough = addPc(t, e, "Tough", { order: 14 }); Engine.editParticipant(t, e, tough, { side: other });
  const wren = addPc(t, e, "Wren", { order: 14 });
  wave(t, e);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).turn, wren, "a tie between sides: the crew, first in the list, goes first, though the Tough was added first");
});

test("261: switching mid-round keeps who has acted and the turn; Next never offers an acted row again", () => {
  const { t, e, other, t16 } = waveTable();
  wave(t, e);
  roll(t, e, other, 16); roll(t, e, "crew", 14);
  Engine.startEncounter(t, e); Engine.nextTurn(t, e);
  const before = plain([encOf(t, e).turn, encOf(t, e).acted, encOf(t, e).round]);
  assert.ok(Engine.editEncounter(t, e, { by: "person" }).ok);
  eq([encOf(t, e).turn, encOf(t, e).acted, encOf(t, e).round], before);
  const seen = [];
  for (let i = 0; i < 4; i++) { const n = Engine.nextTurn(t, e); if (n.reset) break; seen.push(encOf(t, e).turn); }
  assert.equal(seen.includes(t16), false, "T16 acted already");
  eq(new Set(seen).size, seen.length);
  assert.equal(seen.length, 2, "the two who hadn't gone");
});

test("261: an Out or Goes last row doesn't move its side, nor split its side's wave", () => {
  for (const f of [{ out: true }, { last: true }]) {
    const t = Engine.newTable("S");
    const e = Engine.addEncounter(t, {}).id, other = encOf(t, e).sides[1].id;
    const pc14 = addPc(t, e, "PC14", { order: 14 }), pc8 = addPc(t, e, "PC8", { order: 8 });
    const mk = (n, o) => addPc(t, e, n, { order: o, side: other });
    const a = mk("A", 16), b = mk("B", 5), c = mk("C", 4);
    wave(t, e); roll(t, e, other, 16); roll(t, e, "crew", 14);
    Engine.startEncounter(t, e); Engine.nextTurn(t, e);
    assert.equal(encOf(t, e).turn, b);
    assert.ok(Engine.editParticipant(t, e, a, f).ok);
    eq(Engine.encounterView(t, e, []).sides.map(s => s.id), [other, "crew"], JSON.stringify(f) + ": the sides keep their places");
    const seen = [encOf(t, e).turn];
    for (let n = 0; n < 4; n++) { const r = Engine.nextTurn(t, e); if (r.reset) break; seen.push(encOf(t, e).turn); }
    eq(seen, [b, c, pc14, pc8], JSON.stringify(f));
    assert.equal(encOf(t, e).turn, null, "at Reset");
    assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
    eq([encOf(t, e).round, encOf(t, e).turn], [2, b], "round 2: the other side still leads, on its first row that can act");
  }
});

test("210: setTurn in waves gives the turn to any side; Next marks it done", () => {
  const { t, e, pcB } = waveTable();
  wave(t, e); Engine.startEncounter(t, e);
  assert.ok(Engine.setTurn(t, e, pcB).ok);
  assert.equal(encOf(t, e).turn, pcB);
  Engine.nextTurn(t, e);
  assert.ok(encOf(t, e).acted.includes(pcB));
  assert.notEqual(encOf(t, e).turn, pcB);
});

test("210: sides: add to six, rename (not the crew), remove moves the rows and reports how many", () => {
  const { t, e, other, t16, tNone } = waveTable();
  for (let i = 0; i < 4; i++) assert.ok(Engine.addSide(t, e, { name: "S" + i }).ok);
  assert.equal(encOf(t, e).sides.length, 6);
  const no = Engine.addSide(t, e, { name: "7" });
  eq([no.ok, no.why], [false, "Six sides at most."]);
  eq([Engine.renameSide(t, e, "crew", "x").why, Engine.renameSide(t, e, "SD-NOPE0000", "x").why], ["The crew keeps its name.", "No such side."]);
  assert.ok(Engine.renameSide(t, e, other, "Toughs").ok);
  assert.equal(Engine.sideTitle(encOf(t, e), other), "Toughs");
  assert.equal(Engine.sideTitle(encOf(t, e), "crew"), "The crew");
  const third = encOf(t, e).sides[2].id;
  Engine.editParticipant(t, e, t16, { side: third });
  const r = Engine.removeSide(t, e, third);
  eq([r.ok, r.moved], [true, 1]);
  assert.equal(rowOf(t, e, t16).side, other, "to the first other side left");
  assert.equal(encOf(t, e).sides.length, 5);
  eq(Engine.removeSide(t, e, "crew").why, "The crew stays.");
  for (const s of encOf(t, e).sides.slice(2).map(x => x.id)) assert.ok(Engine.removeSide(t, e, s).ok);
  eq(Engine.removeSide(t, e, other).why, "A fight needs another side.");
  assert.equal(rowOf(t, e, tNone).side, other);
});

test("210: a blank side name reads by its place", () => {
  const { t, e, other } = waveTable();
  const s = Engine.addSide(t, e, {}).id, s2 = Engine.addSide(t, e, {}).id;
  eq([other, s, s2].map(id => Engine.sideTitle(encOf(t, e), id)), ["The other side", "Side 3", "Side 4"]);
  assert.equal(Engine.sideTitle(encOf(t, e), "nope"), "");
});

test("261: editParticipant moves a row; a moved row is ordered with its new side", () => {
  const { t, e, other, t16 } = waveTable();
  wave(t, e);
  roll(t, e, "crew", 12); roll(t, e, other, 9);
  assert.ok(Engine.editParticipant(t, e, t16, { side: "crew" }).ok);
  eq(names(t, e), ["PC14", "PC8", "T16", "TNone"], "T16 is the crew's now, last of those added");
  assert.equal(Engine.encounterView(t, e, []).rows[2].side, "crew");
});

test("261: setSideRoll changes before anyone acts and at the Reset; mid-round it is refused and writes nothing", () => {
  const { t, e, other, t16, pcA } = waveTable();
  wave(t, e);
  roll(t, e, "crew", 12); roll(t, e, other, 9);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).turn, pcA, "the crew is first on 12");
  assert.ok(Engine.setSideRoll(t, e, other, 13).ok);
  assert.equal(encOf(t, e).turn, t16, "nobody has acted: the turn is re-picked on the side that now leads");
  Engine.nextTurn(t, e);
  const before = JSON.stringify(t);
  eq(Engine.setSideRoll(t, e, other, 20), { ok: false, why: "Someone has acted. Roll again at the Reset." });
  assert.equal(JSON.stringify(t), before, "nothing written, the stamp included");
  eq(Engine.encounterView(t, e, []).sides.map(s => s.open), [false, false]);
  while (!Engine.nextTurn(t, e).reset);
  assert.equal(encOf(t, e).turn, null);
  eq(Engine.encounterView(t, e, []).sides.map(s => s.open), [true, true], "at the Reset the rolls can change");
  assert.ok(Engine.setSideRoll(t, e, "crew", 30).ok);
  assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
  eq([encOf(t, e).round, encOf(t, e).turn], [2, pcA], "round 2 opens on the crew");
});

test("261: a roll typed before anyone acts keeps the GM's tapped turn while its side still goes first, and moves it when another side leads", () => {
  const t = Engine.newTable("K");
  const e = Engine.addEncounter(t, {}).id, other = encOf(t, e).sides[1].id;
  const wren = addPc(t, e, "Wren"), juno = addPc(t, e, "Juno");
  const tough = addPc(t, e, "Tough"); Engine.editParticipant(t, e, tough, { side: other });
  wave(t, e); roll(t, e, "crew", 10); roll(t, e, other, 5);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).turn, wren);
  assert.ok(Engine.setTurn(t, e, juno).ok);
  roll(t, e, other, 6);
  assert.equal(encOf(t, e).turn, juno, "still lower: the tap stays");
  roll(t, e, other, 11);
  assert.equal(encOf(t, e).turn, tough, "another side leads now: its first row");
});

test("261: setSideRoll refuses a bad side and an ended encounter, and reads a non-number as none", () => {
  const { t, e, other } = waveTable();
  eq(Engine.setSideRoll(t, e, "SD-NOPE0000", 5), { ok: false, why: "No such side." });
  eq(Engine.setSideRoll(t, "ENC-NOPE0000", other, 5).why, "No such encounter.");
  const sideRoll = () => encOf(t, e).sides.find(s => s.id === other).roll;
  roll(t, e, other, "14"); assert.equal(sideRoll(), 14);
  for (const bad of ["x", {}, 1.5, NaN, "", null, undefined, [14], true]) {
    roll(t, e, other, 14); roll(t, e, other, bad);
    assert.equal(sideRoll(), null, String(bad));
  }
  Engine.startEncounter(t, e); Engine.endEncounter(t, e);
  eq(Engine.setSideRoll(t, e, other, 5).why, `${Engine.encounterTitle(encOf(t, e))} has ended.`);
});

test("261: a side's roll undoes in one step, and puts the turn back", () => {
  const { t, e, other, t16, pcA } = waveTable();
  wave(t, e);
  roll(t, e, "crew", 12); roll(t, e, other, 9);
  Engine.startEncounter(t, e);
  assert.equal(encOf(t, e).turn, pcA);
  const before = undoBase(t);
  const r = recorded(t, () => Engine.setSideRoll(t, e, other, 13), undefined, { fold: false });
  assert.ok(r.ok);
  assert.equal(encOf(t, e).turn, t16);
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), before, "the old roll and the old turn");
});

test("261: encounterView's sides carry a roll that is a number or null, on a hostile table too", () => {
  const { t, e } = waveTable();
  wave(t, e);
  const h = plain(t);
  h.meta.tableSchemaVersion = "0.18";
  h.encounters[0].by = "wave"; h.encounters[0].status = "running"; h.encounters[0].acted = "x"; h.encounters[0].rows = [7, null, { id: "R-AAAAAAAA", kind: "pc", order: "14", side: "crew" }];
  const m = Engine.migrateTable(h);
  for (const enc of m.encounters) for (const s of Engine.encounterView(m, enc.id, []).sides) assert.ok(s.roll === null || Number.isSafeInteger(s.roll), String(s.roll));
  eq(Engine.encounterView(m, m.encounters[0].id, []).sides.map(s => s.roll), [14, null]);
});

test("261: a 0.18 table: an open wave fight takes each side's old best; an ended or one-at-a-time one gets none; it opens the same twice", () => {
  const { t, e, pcB } = waveTable();
  wave(t, e);
  Engine.startEncounter(t, e);
  Engine.editParticipant(t, e, pcB, { out: true });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.18";
  for (const s of old.encounters[0].sides) delete s.roll;
  const m = Engine.migrateTable(old), me = m.encounters[0];
  eq(me.sides.map(s => s.roll), [14, 16], "an Out row is left out, as 210 read it");
  eq(Engine.migrateTable(old), m, "the same old table opens the same way twice");
  const ended = plain(old); ended.encounters[0].status = "ended";
  eq(Engine.migrateTable(ended).encounters[0].sides.map(s => s.roll), [null, null], "an ended fight gets none");
  const person = plain(old); person.encounters[0].by = "person";
  eq(Engine.migrateTable(person).encounters[0].sides.map(s => s.roll), [null, null], "one at a time gets none");
  const same = plain(t);
  for (const s of same.encounters[0].sides) s.roll = null;
  eq(Engine.migrateTable(same).encounters[0].sides.map(s => s.roll), [null, null], "a 0.19 table is not seeded");
  // The seed reads typed rows: a hostile order is not a number.
  const odd = plain(old);
  odd.encounters[0].rows.find(r => r.name === "PC14").order = "14";
  odd.encounters[0].rows.find(r => r.name === "T16").order = {};
  eq(Engine.migrateTable(odd).encounters[0].sides.map(s => s.roll), [14, null]);
});

test("210: a cast member who fights with the crew joins the crew's side; others, entries and groups, the other side", () => {
  const { t, e, other } = waveTable();
  const m = Engine.addCastMember(t, { name: "Marta" }).id, n = Engine.addCastMember(t, { name: "Nix" }).id;
  assert.equal(t.cast.find(x => x.id === m).ally, false);
  assert.ok(Engine.editCastMember(t, m, { ally: true }).ok);
  Engine.editCastMember(t, n, { ally: "yes" });
  assert.equal(t.cast.find(x => x.id === n).ally, false, "only a boolean sets it");
  const a = Engine.addParticipant(t, e, { kind: "cast", id: m }).id, b = Engine.addParticipant(t, e, { kind: "cast", id: n }).id;
  eq([rowOf(t, e, a).side, rowOf(t, e, b).side], ["crew", other]);
  const pack = Engine.migratePack(syntheticPack());
  assert.equal(rowOf(t, e, Engine.participantFromEntry(t, e, pack, "gull").id).side, other);
  assert.equal(Engine.participantsFromGroup(t, e, pack, "pier-watch").ids.every(id => rowOf(t, e, id).side === other), true);
});

test("210: a refused press writes nothing, the stamp included", () => {
  const { t, e, t16 } = waveTable();
  for (let i = 0; i < 4; i++) Engine.addSide(t, e, {});
  const snap = () => JSON.stringify([t.meta.updated, encOf(t, e)]);
  t.meta.updated = encOf(t, e).updated = "2000-01-01T00:00:00.000Z";   // a stamp that did happen would show
  {
    const run = f => { const before = snap(), r = f(); assert.equal(r.ok, false); assert.equal(snap(), before); };
    run(() => Engine.editEncounter(t, e, { by: "side", name: "changed" }));
    run(() => Engine.addSide(t, e, { name: "7" }));
    run(() => Engine.renameSide(t, e, "crew", "x"));
    run(() => Engine.removeSide(t, e, "crew"));
    run(() => Engine.editParticipant(t, e, t16, { side: "enemy", name: "changed" }));
    Engine.endEncounter(t, e);
    run(() => Engine.addSide(t, e, {}));
    run(() => Engine.editEncounter(t, e, { by: "wave" }));
  }
});

test("210: the wrap-up's crew is the PC rows; an ally on the crew's side isn't among them (193)", () => {
  const { t, e } = waveTable();
  const m = Engine.addCastMember(t, { name: "Marta" }).id;
  Engine.editCastMember(t, m, { ally: true });
  Engine.addParticipant(t, e, { kind: "cast", id: m });
  wave(t, e); Engine.startEncounter(t, e);
  const crew = Engine.encounterWrapUp(t, e).crew;
  assert.equal(crew.includes("Marta"), false);
  assert.ok(crew.includes("PC14") && crew.includes("PC8"));
});

test("210: the order and the view are total over a table whose by, sides, names and side are junk", () => {
  const { t, e } = waveTable();
  for (const v of [{}, [], 5, "x", null, { a: 1 }]) {
    const c = plain(t), en = c.encounters[0];
    en.by = v; en.sides = [{ id: v, name: v }, v]; en.rows[0].side = v; en.rows[1].side = { a: 1 };
    for (const tt of [c, Engine.migrateTable(c)]) {
      assert.doesNotThrow(() => Engine.encounterView(tt, en.id, []));
      assert.doesNotThrow(() => Engine.sideTitle(tt.encounters[0], "crew"));
    }
  }
  const mig = Engine.migrateTable(plain(t));
  mig.encounters[0].by = "wave";
  assert.doesNotThrow(() => { Engine.startEncounter(mig, e); Engine.nextTurn(mig, e); Engine.encounterView(mig, e, []); });
});

// ---- Adding to a fight (211) -------------------------------------------------------------

function fightTable() {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Dez" });
  return { t, dez: t.cast[0] };
}
const fightPacks = () => [Engine.migratePack(syntheticPack())];

test("211: encounterFor is the open one, else the running one, else the newest planned; ended ones are never it", () => {
  const { t } = fightTable();
  assert.equal(Engine.encounterFor(t, null), null);
  const a = Engine.addEncounter(t, { name: "A" }).id, b = Engine.addEncounter(t, { name: "B" }).id;
  const get = id => t.encounters.find(x => x.id === id);
  get(a).created = "2026-10-01T00:00:00.000Z"; get(b).created = "2026-10-02T00:00:00.000Z";
  assert.equal(Engine.encounterFor(t, null).id, b, "the newest planned");
  get(a).created = "2026-10-03T00:00:00.000Z";
  assert.equal(Engine.encounterFor(t, null).id, a, "newest by created, not by list position");
  get(b).created = get(a).created;
  assert.equal(Engine.encounterFor(t, null).id, b, "a tie goes to the earlier in the list (index 0)");
  assert.equal(t.encounters[0].id, b);
  assert.equal(Engine.encounterFor(t, a).id, a, "the open one wins over a newer planned one");
  Engine.addParticipant(t, a, { kind: "pc", name: "Wren" });
  assert.ok(Engine.startEncounter(t, a).ok);
  assert.equal(Engine.encounterFor(t, b).id, b, "an open planned one wins over a running one");
  assert.equal(Engine.encounterFor(t, null).id, a, "the running one beats a newer planned one");
  assert.equal(Engine.encounterFor(t, "nope").id, a, "an unknown open id falls through");
  assert.ok(Engine.endEncounter(t, a).ok);
  assert.equal(Engine.encounterFor(t, a).id, b, "an open ended one falls through");
  assert.ok(Engine.removeEncounter(t, b).ok);
  assert.equal(Engine.encounterFor(t, a), null, "only ended ones → null");
});

test("211: encounterFor never throws on a hostile table", () => {
  for (const t of ["x", 7, null, undefined, [], { encounters: {} }, { encounters: [null, 3, "s"] },
                   { encounters: [{ id: "E1", status: "planned" }, { id: "E2", status: "planned", created: 5 }] }])
    for (const open of [null, 4, "E1", {}, undefined]) assert.doesNotThrow(() => Engine.encounterFor(t, open));
  assert.equal(Engine.encounterFor({ encounters: [{ id: "E1", status: "planned" }] }, 4).id, "E1");
});

test("211: addToEncounter adds a cast member, an entry and a group through the existing writers; the cast is untouched by the last two", () => {
  const { t, dez } = fightTable();
  const packs = fightPacks(), enc = Engine.addEncounter(t, { name: "Dock" }).id;
  const castLen = t.cast.length;
  const c = Engine.addToEncounter(t, null, { kind: "cast", id: dez.id }, packs);
  assert.ok(c.ok); assert.equal(c.encId, enc); assert.equal(c.made, false);
  eq(rowOf(t, enc, c.ids[0]).cast, { kind: "cast", id: dez.id, name: "Dez" });
  const e = Engine.addToEncounter(t, null, { kind: "entry", pack: PACK_ID, id: "gull" }, packs);
  assert.ok(e.ok); assert.equal(rowOf(t, enc, e.ids[0]).kind, "entry");
  const g = Engine.addToEncounter(t, null, { kind: "group", pack: PACK_ID, id: "pier-watch" }, packs);
  assert.ok(g.ok); assert.equal(g.ids.length, 4);
  assert.equal(encOf(t, enc).rows.length, 6);
  assert.equal(t.cast.length, castLen, "an entry or group row is never a cast member (188)");
});

test("211: with no target, an add makes one planned encounter, and the next add goes to the same one", () => {
  const { t } = fightTable();
  const packs = fightPacks();
  const a = Engine.addToEncounter(t, null, { kind: "entry", pack: PACK_ID, id: "gull" }, packs);
  assert.ok(a.ok); assert.equal(a.made, true);
  assert.equal(t.encounters.length, 1);
  assert.equal(encOf(t, a.encId).status, "planned");
  assert.equal(encOf(t, a.encId).rows.length, 1);
  const b = Engine.addToEncounter(t, null, { kind: "entry", pack: PACK_ID, id: "wren" }, packs);
  assert.equal(b.encId, a.encId); assert.equal(b.made, false);
  assert.equal(t.encounters.length, 1);
  assert.equal(encOf(t, a.encId).rows.length, 2);
});

test("211: a refused add writes nothing: no encounter made, meta.updated unchanged, with or without an encounter already there", () => {
  const empty = Engine.migratePack(syntheticPack());
  empty.groups[0].members = [{ entry: "gone", count: 2 }];
  for (const withEnc of [false, true]) {
    const { t, dez } = fightTable();
    const packs = fightPacks();
    if (withEnc) {
      const enc = Engine.addEncounter(t, { name: "Dock" }).id;
      assert.ok(Engine.addParticipant(t, enc, { kind: "cast", id: dez.id }).ok);
    }
    const before = JSON.stringify(t);
    const tries = [
      [{ kind: "cast", id: "C-ZZZZZZZZ" }, "No such cast member.", packs],
      [{ kind: "entry", pack: PACK_ID, id: "nobody" }, "No such entry.", packs],
      [{ kind: "entry", pack: "no-pack", id: "gull" }, "No such entry.", packs],
      [{ kind: "group", pack: PACK_ID, id: "no-such" }, "No such group.", packs],
      [{ kind: "group", pack: PACK_ID, id: "pier-watch" }, "Nobody in that group can be found.", [empty]],
      [{ kind: "x" }, "Nothing to add.", packs],
      [null, "Nothing to add.", packs],
    ];
    if (withEnc) tries.push([{ kind: "cast", id: dez.id }, "Already in.", packs]);
    for (const [src, why, p] of tries) {
      const r = Engine.addToEncounter(t, null, src, p);
      assert.equal(r.ok, false); assert.equal(r.why, why);
      assert.equal(JSON.stringify(t), before, `${why} wrote something (encounter ${withEnc})`);
    }
  }
});

test("211: the open encounter gets the row even when a newer planned one exists; a running one elsewhere doesn't win", () => {
  const { t } = fightTable();
  const packs = fightPacks();
  const older = Engine.addEncounter(t, { name: "Older" }).id, newer = Engine.addEncounter(t, { name: "Newer" }).id;
  encOf(t, older).created = "2026-10-01T00:00:00.000Z"; encOf(t, newer).created = "2026-10-05T00:00:00.000Z";
  const r = Engine.addToEncounter(t, older, { kind: "entry", pack: PACK_ID, id: "gull" }, packs);
  assert.equal(r.encId, older);
  assert.equal(encOf(t, newer).rows.length, 0);
  Engine.addParticipant(t, newer, { kind: "pc", name: "Wren" });
  assert.ok(Engine.startEncounter(t, newer).ok);
  assert.equal(Engine.addToEncounter(t, older, { kind: "entry", pack: PACK_ID, id: "gull" }, packs).encId, older);
  assert.equal(Engine.addToEncounter(t, null, { kind: "entry", pack: PACK_ID, id: "gull" }, packs).encId, newer);
});

test("211: a group is found by its origin's name; addToEncounter refuses a table that isn't one, writing nothing", () => {
  const packs = fightPacks();
  eq(Engine.packGroups(packs, { q: "dock" }).map(x => x.group.id), ["pier-watch"]);
  assert.equal(Engine.packGroups(packs, { q: "spire" }).length, 0);
  for (const t of [null, "x", 7, [], {}, { cast: [] }]) {
    let r; assert.doesNotThrow(() => { r = Engine.addToEncounter(t, null, { kind: "entry", pack: PACK_ID, id: "gull" }, packs); });
    assert.equal(r.ok, false);
    assert.equal(JSON.stringify(t) === undefined ? "" : JSON.stringify(t).includes("encounters"), false, "a refusal wrote an encounter");
  }
});

// ---- The table's activity log (212) ------------------------------------------------------

const PIN_CHAR = () => ({ identity: { name: "A" }, damage: { hp: 2 }, stats: { BOD: { base: 5, raises: 0 } }, gear: [{ id: "x" }, { id: "y" }], tags: ["a", "b"] });
const PIN_EDITS = {
  damage: a => { a.damage.hp = 5; },
  raise: a => { a.stats.BOD.raises = 1; a.stats.BOD.base = 6; },
  gearAppend: a => { a.gear.push({ id: "z" }); },
  gearRemove: a => { a.gear.splice(0, 1); },
  gearInsert: a => { a.gear.unshift({ id: "w" }); },
  gearEdit: a => { a.gear[1].id = "q"; },
  adminEdit: a => { a.identity.name = "B"; a.tags = ["c"]; delete a.damage; a.extra = 1; },
};
// What diffChar gave before 212, pinned byte for byte: a saved character's audit holds these.
const PIN_OPS = '{"damage":[{"path":["damage","hp"],"type":"scalar","before":2}],"raise":[{"path":["stats","BOD","base"],"type":"scalar","before":5},{"path":["stats","BOD","raises"],"type":"scalar","before":0}],"gearAppend":[{"path":["gear"],"type":"array","op":"append","count":1}],"gearRemove":[{"path":["gear"],"type":"array","op":"removeAt","index":0,"item":{"id":"x"}}],"gearInsert":[{"path":["gear"],"type":"array","op":"set","before":[{"id":"x"},{"id":"y"}]}],"gearEdit":[{"path":["gear"],"type":"array","op":"set","before":[{"id":"x"},{"id":"y"}]}],"adminEdit":[{"path":["identity","name"],"type":"scalar","before":"A"},{"path":["damage"],"type":"scalar","before":{"hp":2}},{"path":["tags"],"type":"array","op":"set","before":["a","b"]},{"path":["extra"],"type":"scalar"}]}';

test("212: a character's audit is untouched: diffChar gives the same ops, byte for byte", () => {
  const out = {};
  for (const [k, edit] of Object.entries(PIN_EDITS)) { const a = PIN_CHAR(); edit(a); out[k] = Engine.diffChar(PIN_CHAR(), a); }
  assert.equal(JSON.stringify(out), PIN_OPS);
});

/** A table as a GM's would be after a few sessions: 40 cast, 150 lines, a session, a thread, a note. */
function bigTable() {
  const t = Engine.newTable("Big");
  for (let i = 0; i < 40; i++) {
    const id = Engine.addCastMember(t, { name: `Cast ${i}`, line: "A person with a line about them that runs a little long" }).id;
    Engine.editCastMember(t, id, { motivation: "Wants the ledger back, and says so to anyone who will stand still for it.", resources: "A van, a debt, a cousin." });
  }
  for (let i = 0; i < 150; i++)
    Engine.addInteraction(t, { kind: "met", cast: [t.cast[i % 40].id], text: `Met on the pier, night ${i}, and they did not say much about it.`, date: "2026-10-01" });
  const s = Engine.addSession(t, { number: 3, date: "2026-10-01" }).id;
  Engine.editSession(t, s, { present: ["Wren", "Rook"], hours: 3 });
  Engine.addThread(t, { title: "The Ledger" });
  Engine.addTableNote(t, { title: "N", text: "Something" });
  return { t, s };
}
const undoBase = t => { const o = plain(t); delete o.audit; o.meta.updated = null; return o; };
/** Run `fn` against `t` and record it, the way tableChange does. */
function recorded(t, fn, label, opts) {
  const base = plain(t);
  fn();
  return Engine.recordTableAction(t, base, label, undefined, opts);
}

test("212: diffTable is two scalar ops for a rename, one insertAt for an add, a removeAt for a removal; stamps and the log never diff", () => {
  const { t } = bigTable();
  const b = plain(t);
  Engine.editCastMember(t, t.cast[3].id, { name: "Renamed" });
  const ops = Engine.diffTable(b, t);
  eq(ops.map(o => [o.path.join("."), o.type]), [["cast.3.name", "scalar"], ["cast.3.updated", "scalar"]], "the record's own stamp is a field; meta.updated is not a change a GM made");
  const b2 = plain(t);
  Engine.addCastMember(t, { name: "New" });
  eq(Engine.diffTable(b2, t), [{ path: ["cast"], type: "array", op: "insertAt", index: 0 }]);
  const gone = t.cast[1];
  const b3 = plain(t);
  Engine.removeCastMember(t, gone.id);
  const rm = Engine.diffTable(b3, t).find(o => o.path.join(".") === "cast");
  eq([rm.op, rm.index, rm.item.id], ["removeAt", 1, gone.id]);
  const b4 = plain(t);
  t.meta.updated = "2030-01-01T00:00:00.000Z"; t.audit.push({ seq: 1 });
  eq(Engine.diffTable(b4, t), []);
  t.meta.name = "Other";
  eq(Engine.diffTable(b4, t), [{ path: ["meta", "name"], type: "scalar", before: "Big" }]);
  t.meta.id = "TBL-ZZZZ-ZZZZ-ZZZZ";
  assert.equal(Engine.diffTable(b4, t).length, 1, "the id is never a diff");
  eq(Engine.diffTable(null, "x"), []);
});


test("212: every entry on the realistic table is under a kilobyte, the average under 500 bytes, and End's under 4 KB", () => {
  const { t } = bigTable();
  const sizes = [];
  const size = (name, fn) => { const r = recorded(t, fn); assert.ok(r.ok, name); sizes.push([name, JSON.stringify(r.entry).length]); };
  size("rename", () => Engine.editCastMember(t, t.cast[5].id, { name: "Marta" }));
  size("add member", () => Engine.addCastMember(t, { name: "Gull" }));
  size("add line", () => Engine.addInteraction(t, { kind: "met", text: "Talked.", date: "2026-10-02" }));
  size("remove member", () => Engine.removeCastMember(t, t.cast[7].id));
  let e, g;
  size("add encounter", () => { e = Engine.addEncounter(t, { name: "Dock" }).id; });
  size("add rows", () => { Engine.addParticipant(t, e, { kind: "pc", name: "Wren" }); g = Engine.addParticipant(t, e, { kind: "cast", id: t.cast[2].id }).id; });
  size("start", () => Engine.startEncounter(t, e));
  size("hit", () => Engine.participantDamage(t, e, g, 3));
  size("next turn", () => Engine.nextTurn(t, e));
  for (const [n, s] of sizes) assert.ok(s < 1024, `${n} is ${s} bytes`);
  const avg = sizes.reduce((a, [, s]) => a + s, 0) / sizes.length;
  assert.ok(avg < 500, `average ${avg}`);
  const x = endTable();
  const r = recorded(x.t, () => Engine.endEncounter(x.t, x.e, { rows: { [x.gull]: { keep: true, line: true, text: "Got away." } } }, [x.pack]), "Ended");
  assert.ok(r.ok);
  assert.ok(JSON.stringify(r.entry).length < 4096, `End is ${JSON.stringify(r.entry).length} bytes`);
});

test("212: record then undo restores the table exactly, for the cast, lines, sessions with a close-out, threads, notes and a fight", () => {
  const { t, s } = bigTable();
  const stepsList = [
    ["cast add", () => Engine.addCastMember(t, { name: "Marta" })],
    ["cast edit", () => Engine.editCastMember(t, t.cast[0].id, { motivation: "Money" })],
    ["cast block", () => Engine.setCastBlock(t, t.cast[0].id, { stats: { BOD: 6 }, skills: [{ name: "Awareness", total: 7, skill: "awareness" }] })],
    ["cast remove", () => Engine.removeCastMember(t, t.cast[4].id)],
    ["line", () => Engine.addInteraction(t, { kind: "fought", cast: [t.cast[1].id], text: "Fought.", date: "2026-10-03" })],
    ["session", () => Engine.addSession(t, { number: 4, date: "2026-10-08" })],
    ["close-out", () => assert.ok(Engine.writeCloseOut(t, s, { lines: [here("Wren", 5), away("Dez", "novice")] }).ok)],
    ["session remove", () => Engine.removeSession(t, s)],
    ["thread", () => Engine.addThread(t, { title: "Another" })],
    ["thread remove", () => Engine.removeThread(t, t.threads[0].id)],
    ["note", () => Engine.addTableNote(t, { title: "Hi", text: "there" })],
    ["note remove", () => Engine.removeTableNote(t, t.notes[0].id)],
    ["rename", () => { t.meta.name = "Renamed"; }],
  ];
  const states = [undoBase(t)];
  for (const [name, fn] of stepsList) {
    const r = recorded(t, fn, undefined, { fold: false });
    assert.ok(r.ok && !r.folded, name);
    states.push(undoBase(t));
  }
  assert.equal(t.audit.length, stepsList.length);
  for (let i = stepsList.length - 1; i >= 0; i--) {
    const r = Engine.undoTableAction(t);
    assert.ok(r.ok, stepsList[i][0]);
    eq(undoBase(t), states[i], `undo of ${stepsList[i][0]} did not restore the table`);
  }
  assert.equal(t.audit.length, 0);
});

test("212: a fight undoes step by step: a hit, damage, End with a Keep", () => {
  const x = endTable();
  const { t, e, gull, wren } = x;
  const steps = [
    ["hit", () => assert.ok(Engine.applyEncounterHit(t, e, wren, { damage: 3, damageType: "blade" }, {}).ok)],
    ["damage", () => Engine.participantDamage(t, e, gull, 2)],
    ["end", () => assert.ok(Engine.endEncounter(t, e, { rows: { [gull]: { keep: true, line: true, text: "Got away." } } }, [x.pack]).ok)],
  ];
  const states = [undoBase(t)];
  for (const [name, fn] of steps) { assert.ok(recorded(t, fn, name, { fold: false }).ok, name); states.push(undoBase(t)); }
  assert.equal(t.encounters[0].status, "ended");
  for (let i = steps.length - 1; i >= 0; i--) { assert.ok(Engine.undoTableAction(t).ok); eq(undoBase(t), states[i], steps[i][0]); }
  assert.equal(t.encounters[0].status, "running");
  assert.equal(t.cast.some(n => n.from && n.from.id === "gull"), false, "the kept member went with the undo");
});

test("212: Reset undoes whole", () => {
  const { t, e } = encTable();
  const a = addPc(t, e, "A", { order: 9 });
  Engine.participantAddCondition(t, e, a, { id: "bleeding", rounds: 2 });
  assert.ok(Engine.startEncounter(t, e).ok);
  Engine.nextTurn(t, e);
  const before = undoBase(t);
  assert.ok(recorded(t, () => assert.ok(Engine.applyEncounterReset(t, e, {}, {}).ok), "Reset").ok);
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), before);
});

test("212: undo is last in, first out, isn't recorded, and says so when there is nothing", () => {
  const t = Engine.newTable("T");
  eq(Engine.undoTableAction(t), { ok: false, why: "Nothing to undo." });
  const s0 = undoBase(t);
  recorded(t, () => Engine.addCastMember(t, { name: "A" }), undefined, { fold: false });
  const s1 = undoBase(t);
  recorded(t, () => Engine.addCastMember(t, { name: "B" }), undefined, { fold: false });
  const s2 = undoBase(t);
  recorded(t, () => Engine.addCastMember(t, { name: "C" }), undefined, { fold: false });
  eq(t.audit.map(e => e.seq), [1, 2, 3]);
  const r = Engine.undoTableAction(t);
  assert.equal(r.undone.label, "Added C to the cast");
  eq(undoBase(t), s2);
  Engine.undoTableAction(t); eq(undoBase(t), s1);
  assert.equal(t.audit.length, 1, "an undo adds nothing");
  Engine.undoTableAction(t); eq(undoBase(t), s0);
  assert.equal(Engine.undoTableAction(t).ok, false);
  for (const bad of [null, "x", 3, [], {}, { meta: {} }]) assert.equal(Engine.undoTableAction(bad).ok, false);
});

test("212: labels name the record, from what changed", () => {
  const t = Engine.newTable("T");
  const L = fn => recorded(t, fn, undefined, { fold: false }).entry.label;
  assert.equal(L(() => Engine.addCastMember(t, { name: "Marta" })), "Added Marta to the cast");
  assert.equal(L(() => Engine.editCastMember(t, t.cast[0].id, { motivation: "x" })), "Changed Marta");
  assert.equal(L(() => Engine.addInteraction(t, { kind: "met", text: "Hi" })), "Added a line");
  assert.equal(L(() => Engine.addSession(t, { number: 3 })), "Added Session 3");
  assert.equal(L(() => Engine.addThread(t, { title: "The Ledger" })), "Added the thread The Ledger");
  assert.equal(L(() => Engine.addTableNote(t, { title: "", text: "x" })), "Added a note");
  assert.equal(L(() => { t.meta.name = "New"; }), "Renamed the table");
  const e = Engine.newTable("E");
  assert.equal(recorded(e, () => Engine.addEncounter(e, { name: "Dock fight" })).entry.label, "Added Dock fight");
  assert.equal(L(() => Engine.removeSession(t, t.sessions[0].id)), "Removed Session 3");
  assert.equal(L(() => { Engine.addCastMember(t, { name: "Q" }); Engine.addSession(t, { number: 9 }); }), "Added Session 9 and 1 more");
  assert.equal(Engine.tableActionLabel(null, null, null), "Changed the table");
  assert.equal(Engine.tableActionLabel({}, {}, [{ path: ["cast", 0], type: "scalar" }]), "Changed the table");
  assert.equal(recorded(t, () => Engine.addCastMember(t, { name: "  " }), "Named by the press").entry.label, "Named by the press");
});

test("212: typing in one field is one entry, undone to the original; typed and erased is none; later, or elsewhere, is another", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Marta" });
  Engine.editCastMember(t, t.cast[0].id, { motivation: "Old" });
  const T0 = Date.parse("2026-10-10T12:00:00Z");
  const type = (field, v, at) => { const base = plain(t); Engine.editCastMember(t, t.cast[0].id, { [field]: v }); return Engine.recordTableAction(t, base, undefined, new Date(T0 + at)); };
  const r1 = type("motivation", "N", 0);
  assert.ok(r1.ok && !r1.folded);
  for (const [i, v] of ["Ne", "New", "New!", "New!!"].entries()) { const r = type("motivation", v, 1000 * (i + 1)); assert.ok(r.folded, v); }
  assert.equal(t.audit.length, 1);
  assert.equal(t.audit[0].label, "Changed Marta");
  assert.equal(t.audit[0].date, new Date(T0 + 4000).toISOString(), "the date follows the last keystroke");
  Engine.undoTableAction(t);
  assert.equal(t.cast[0].motivation, "Old");
  // Typed and erased back to what it was: nothing is left.
  const a = type("motivation", "X", 10_000), b = type("motivation", "Old", 11_000);
  assert.ok(a.ok && b.folded && b.dropped);
  assert.equal(t.audit.length, 0);
  // Six minutes later is a new entry; another field is a new entry.
  type("motivation", "A", 20_000);
  assert.equal(type("motivation", "AB", 20_000 + 6 * 60_000).folded, false);
  assert.equal(type("resources", "R", 20_000 + 6 * 60_000 + 1000).folded, false);
  assert.equal(t.audit.length, 3);
  // A press never folds.
  const base = plain(t); Engine.editCastMember(t, t.cast[0].id, { resources: "RR" });
  assert.equal(Engine.recordTableAction(t, base, undefined, new Date(T0 + 20_000 + 6 * 60_000 + 2000), { fold: false }).folded, false);
  assert.equal(t.audit.length, 4);
});

test("212: the log keeps the newest 500, seqs rising", () => {
  const t = Engine.newTable("T");
  for (let i = 0; i < 520; i++) recorded(t, () => Engine.addTableNote(t, { title: `n${i}`, text: "x" }), undefined, { fold: false });
  assert.equal(t.audit.length, 500);
  assert.equal(t.audit[0].seq, 21);
  assert.equal(t.audit[499].seq, 520);
  assert.equal(t.audit[499].label, "Added the note n519");
});

test("212: a trail in a file is gated: unsafe paths, bad ops and bad numbers are dropped, neighbours kept", () => {
  const good = (seq, label = "Changed Marta") => ({ seq, date: "2026-10-10T12:00:00.000Z", label, patch: [{ path: ["cast", 0, "name"], type: "scalar", before: "Old" }] });
  const bad = [
    ["__proto__", ["__proto__", "x"]], ["meta.id", ["meta", "id"]], ["version", ["meta", "tableSchemaVersion"]],
    ["audit", ["audit", 0]], ["unknown root", ["evil"]], ["constructor", ["cast", "constructor", "x"]], ["empty", []], ["not a path", "cast"],
    ["negative index in path", ["cast", -1, "name"]], ["fraction in path", ["cast", 1.5, "name"]],
  ].map(([n, path], i) => ({ seq: 100 + i, date: null, label: n, patch: [{ path, type: "scalar", before: "x" }] }));
  const ops = [
    { path: ["cast"], type: "x" }, { path: ["cast"], type: "array", op: "nope" },
    { path: ["cast"], type: "array", op: "insertAt", index: -1 }, { path: ["cast"], type: "array", op: "insertAt", index: 1.5 },
    { path: ["cast"], type: "array", op: "insertAt", index: "2" }, { path: ["cast"], type: "array", op: "append", count: -1 },
    { path: ["cast"], type: "array", op: "set", before: "no" }, { path: ["cast"], type: "array", op: "removeAt", index: 0 },
    "no", null, 7,
  ].map((op, i) => ({ seq: 200 + i, date: null, label: "op", patch: [op] }));
  const shapes = [{ seq: 300, date: "nope", label: "d", patch: good(1).patch }, { seq: "3", date: null, label: "s", patch: good(1).patch },
    { seq: 301, date: null, label: 5, patch: good(1).patch }, { seq: 302, date: null, label: "e", patch: [] }, { seq: 303, date: null, label: "e", patch: "x" },
    null, "x", 4, [], { seq: 304, date: null, label: "mixed", patch: [good(1).patch[0], { path: ["meta", "id"], type: "scalar", before: "x" }] }];
  const t = Engine.newTable("T");
  t.audit = [good(1), ...bad, good(2), ...ops, good(3), ...shapes, good(4)];
  const m = Engine.migrateTable(t);
  eq(m.audit.map(e => e.seq), [1, 2, 3, 4]);
  // Entries carry only what they should.
  t.audit = [{ ...good(1), extra: "kept?" }];
  eq(Object.keys(Engine.migrateTable(t).audit[0]), ["seq", "date", "label", "patch"]);
  // The meta name and every record root are allowed.
  const roots = ["notes", "cast", "interactions", "encounters", "sessions", "threads"].map((r, i) => ({ seq: i + 1, date: null, label: r, patch: [{ path: [r], type: "array", op: "insertAt", index: 0 }] }));
  t.audit = [...roots, { seq: 9, date: null, label: "n", patch: [{ path: ["meta", "name"], type: "scalar", before: "x" }] }];
  assert.equal(Engine.migrateTable(t).audit.length, 7);
  // 700 valid entries keep the newest 500.
  t.audit = Array.from({ length: 700 }, (_, i) => good(i + 1));
  const kept = Engine.migrateTable(t).audit;
  eq([kept.length, kept[0].seq, kept[499].seq], [500, 201, 700]);
  // Not a list, or not there: an empty one.
  for (const v of [undefined, null, "x", 3, {}]) { t.audit = v; eq(Engine.migrateTable(t).audit, []); }
});

test("212: what an undo restores is gated: a number stored as a string comes out a number, and meta.id is never written", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Dez" });
  Engine.addEncounter(t, { name: "E" });
  const id = t.meta.id;
  t.audit = [{ seq: 1, date: null, label: "x", patch: [{ path: ["encounters", 0, "round"], type: "scalar", before: "5" }] }];
  assert.ok(Engine.undoTableAction(t).ok);
  assert.equal(typeof t.encounters[0].round, "number");
  assert.equal(t.meta.id, id);
  // A crafted entry that slipped past a load (a hand-built table) still can't leave the id wrong.
  t.audit = [{ seq: 1, date: null, label: "x", patch: [{ path: ["meta", "id"], type: "scalar", before: "NOPE" }] }];
  Engine.undoTableAction(t);
  assert.equal(Engine.isTableId(t.meta.id), true, "the gate replaces a bad id with a valid one");
  assert.equal(Object.prototype.polluted, undefined);
});

test("212: a table saved before 0.12 loads with an empty trail, and a new table round-trips with audit []", () => {
  const t = Engine.newTable("T");
  eq(t.audit, []);
  eq(Engine.migrateTable(t), t);
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.11";
  old.audit = [{ seq: 1, date: null, label: "x", patch: [{ path: ["cast", 0, "name"], type: "scalar", before: "x" }] }];
  eq(Engine.migrateTable(old).audit, []);
  delete old.audit; delete old.meta.tableSchemaVersion;
  eq(Engine.migrateTable(old).audit, []);
  assert.equal(Engine.migrateTable(old).meta.tableSchemaVersion, "0.23");
  // A file from a newer app keeps its trail gated, not emptied.
  const newer = plain(t);
  newer.meta.tableSchemaVersion = "0.23";
  newer.audit = [{ seq: 1, date: null, label: "x", patch: [{ path: ["cast", 0, "name"], type: "scalar", before: "x" }] }];
  assert.equal(Engine.migrateTable(newer).audit.length, 1);
  assert.ok(Engine.clearTableActivity(t).ok); eq(t.audit, []);
});

test("212 (review): End on the realistic table, three cast rows each writing a line and two Keeps, is under 4 KB, and undoes whole", () => {
  const { t } = bigTable();
  const pack = Engine.migratePack(syntheticPack());
  const e = Engine.addEncounter(t, { name: "Dock" }).id;
  const cast = [0, 1, 2].map(i => Engine.addParticipant(t, e, { kind: "cast", id: t.cast[i].id }).id);
  const gulls = [0, 1].map(() => Engine.participantFromEntry(t, e, pack, "gull").id);
  Engine.addParticipant(t, e, { kind: "pc", name: "Wren" });
  assert.ok(Engine.startEncounter(t, e).ok);
  const base = plain(t);
  const rows = {};
  for (const id of cast) rows[id] = { line: true };
  for (const id of gulls) rows[id] = { keep: true, line: true, text: "Got away." };
  const r = recorded(t, () => assert.ok(Engine.endEncounter(t, e, { rows }, [pack]).ok), "Ended Dock");
  assert.ok(r.ok);
  assert.equal(t.interactions.length, 150 + 5, "five lines were written");
  assert.equal(t.cast.length, 42, "two members were kept");
  const size = JSON.stringify(r.entry).length;
  assert.ok(size < 4096, `End is ${size} bytes`);
  assert.ok(!r.entry.patch.some(o => o.op === "set"), "a whole array was stored");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
});

test("212 (review): a block of records in or out is one op each way, and round-trips", () => {
  const extras = () => { const x = Engine.newTable("X"); for (const n of ["N1", "N2", "N3"]) Engine.addCastMember(x, { name: n }); return x.cast; };
  const cases = {
    "three at the head": [t => t.cast.unshift(...extras()), ["insertAt"], 3],
    "two at the tail": [t => t.cast.push(...extras().slice(0, 2)), ["insertAt"], 2],
    "two in the middle": [t => t.cast.splice(2, 0, ...extras().slice(0, 2)), ["insertAt"], 2],
    "two out of the head": [t => t.cast.splice(0, 2), ["removeAt", "removeAt"], 0],
    "two out of the middle": [t => t.cast.splice(1, 2), ["removeAt", "removeAt"], 0],
  };
  for (const [name, [mutate, ops, count]] of Object.entries(cases)) {
    const t = Engine.newTable("T");
    for (let i = 0; i < 5; i++) Engine.addCastMember(t, { name: `m${i}` });
    const base = plain(t), want = undoBase(t);
    const r = recorded(t, () => mutate(t), "x", { fold: false });
    eq(r.entry.patch.map(o => o.op), ops, name);
    if (count > 1) assert.equal(r.entry.patch[0].count, count, name);
    assert.ok(Engine.undoTableAction(t).ok);
    eq(undoBase(t), want, name);
    assert.ok(base);
  }
  // Not contiguous, and not records with ids to match: the whole array, as before.
  const ops = Engine.diffTable({ cast: [{ n: "a" }, { n: "b" }, { n: "c" }] }, { cast: [{ n: "x" }, { n: "a" }, { n: "b" }, { n: "y" }, { n: "c" }, { n: "z" }] });
  assert.equal(ops[0].op, "set");
});

test("212 (review): an insert's count is a whole number of at least 1, or absent", () => {
  const t = Engine.newTable("T");
  const entry = count => ({ seq: 1, date: null, label: "x", patch: [Object.assign({ path: ["cast"], type: "array", op: "insertAt", index: 0 }, count === undefined ? {} : { count })] });
  for (const [c, ok] of [[undefined, true], [1, true], [3, true], [0, false], [-1, false], [1.5, false], ["2", false]]) {
    t.audit = [entry(c)];
    assert.equal(Engine.migrateTable(t).audit.length, ok ? 1 : 0, String(c));
  }
});

test("212 (review): a stamp-only diff after an entry joins it, and is never an entry of its own", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Marta" });
  const T0 = Date.parse("2026-10-10T12:00:00Z");
  let base = plain(t);
  Engine.editCastMember(t, t.cast[0].id, { motivation: "Want" });
  assert.ok(Engine.recordTableAction(t, base, undefined, new Date(T0)).ok);
  // The change handler re-sends the same value: only the stamp moves.
  base = plain(t);
  t.cast[0].updated = "2030-01-01T00:00:00.000Z";
  const r = Engine.recordTableAction(t, base, undefined, new Date(T0 + 1000), { fold: false });
  assert.ok(r.ok && r.folded, "a stamp-only diff became its own entry");
  assert.equal(t.audit.length, 1);
  assert.ok(Engine.undoTableAction(t).ok);
  assert.equal(t.cast[0].motivation, "");
  // With nothing to join, it records nothing.
  const u = Engine.newTable("U");
  Engine.addCastMember(u, { name: "A" });
  const b2 = plain(u);
  u.cast[0].updated = "2030-01-01T00:00:00.000Z";
  assert.deepEqual(plain(Engine.recordTableAction(u, b2)), { ok: false, noop: true });
});

test("212 (review): a removal or an add names what came and went; collateral Changed lines drop out", () => {
  const t = Engine.newTable("T");
  const id = Engine.addCastMember(t, { name: "Marta" }).id;
  Engine.addCastMember(t, { name: "Dez" });
  for (let i = 0; i < 4; i++) Engine.addInteraction(t, { kind: "met", cast: [id], text: `Met ${i}`, date: "2026-10-01" });
  const L = fn => recorded(t, fn, undefined, { fold: false }).entry.label;
  assert.equal(L(() => Engine.removeCastMember(t, id)), "Removed Marta");
  assert.equal(L(() => { Engine.addCastMember(t, { name: "A" }); Engine.addCastMember(t, { name: "B" }); }), "Added B to the cast and 1 more");
  assert.equal(L(() => { Engine.editCastMember(t, t.cast[0].id, { motivation: "x" }); Engine.editCastMember(t, t.cast[1].id, { motivation: "y" }); }), "Changed B and 1 more");
});

test("212 (review 2): End that keeps a copy and kills and loses cast members is under 4 KB with no whole array, and undoes whole", () => {
  const { t } = bigTable();
  const pack = Engine.migratePack(syntheticPack());
  const e = Engine.addEncounter(t, { name: "Dock" }).id;
  const [dez, ivo] = [5, 20].map(i => Engine.addParticipant(t, e, { kind: "cast", id: t.cast[i].id }).id);
  const gull = Engine.participantFromEntry(t, e, pack, "gull").id;
  assert.ok(Engine.startEncounter(t, e).ok);
  const want = undoBase(t);
  const rows = { [dez]: { line: true, status: "dead" }, [ivo]: { line: true, status: "missing" }, [gull]: { keep: true, line: true, text: "Got away." } };
  const r = recorded(t, () => assert.ok(Engine.endEncounter(t, e, { rows }, [pack]).ok), "Ended Dock");
  assert.ok(r.ok);
  assert.equal(t.cast.length, 41);
  assert.deepEqual(plain(t.cast.filter(n => n.status !== "alive").map(n => n.status).sort()), ["dead", "missing"]);
  const size = JSON.stringify(r.entry).length;
  assert.ok(size < 4096, `End is ${size} bytes`);
  assert.ok(!r.entry.patch.some(o => o.op === "set"), "a whole array was stored");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), want);
});

test("212 (review 2): records are matched by id when a list grew or shrank and was edited too; a reorder still falls back to set", () => {
  const mk = () => { const t = Engine.newTable("T"); for (let i = 0; i < 6; i++) Engine.addCastMember(t, { name: `m${i}` }); return t; };
  const extra = n => { const x = Engine.newTable("X"); Engine.addCastMember(x, { name: n }); return x.cast; };
  const cases = {
    "insert at the head, edit in the middle": t => { t.cast.unshift(...extra("N1")); t.cast[3].motivation = "edited"; },
    "removal, edit": t => { t.cast.splice(1, 1); t.cast[3].motivation = "edited"; },
    "insert, removal, edit": t => { t.cast.splice(4, 1); t.cast.unshift(...extra("N1")); t.cast[3].motivation = "edited"; t.cast[5].name = "renamed"; },
    "two runs of inserts, edits at both ends": t => { t.cast.unshift(...extra("N1")); t.cast.push(...extra("N2")); t.cast[1].motivation = "a"; t.cast[t.cast.length - 2].motivation = "b"; },
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const t = mk(), want = undoBase(t);
    const r = recorded(t, () => mutate(t), "x", { fold: false });
    assert.ok(r.ok, name);
    assert.ok(!r.entry.patch.some(o => o.op === "set"), `${name}: a whole array was stored`);
    assert.ok(Engine.undoTableAction(t).ok);
    eq(undoBase(t), want, name);
  }
  // A reorder: the survivors swapped places, so the alignment doesn't apply.
  const t = mk();
  const base = plain(t);
  t.cast.splice(0, 1); [t.cast[0], t.cast[1]] = [t.cast[1], t.cast[0]];
  assert.equal(Engine.diffTable(base, t).find(o => o.path.join() === "cast").op, "set");
});

test("212 (review 3): typed and erased back folds and drops whatever the clock does to the record's stamp", () => {
  const t = Engine.newTable("T");
  Engine.addCastMember(t, { name: "Marta" });
  t.cast[0].motivation = "Old";
  const T0 = Date.parse("2026-10-10T12:00:00Z"), stamp = t.cast[0].updated;
  // The stamp is pinned, as when two keystrokes land in the same millisecond: the patch is the field alone.
  const press = (v, at) => { const base = plain(t); t.cast[0].motivation = v; t.cast[0].updated = stamp; return Engine.recordTableAction(t, base, undefined, new Date(T0 + at)); };
  const a = press("X", 0), b = press("Old", 1000);
  assert.ok(a.ok && !a.folded);
  assert.ok(a.entry.patch.every(o => o.path[o.path.length - 1] !== "updated"), "the stamp moved; the case isn't pinned");
  assert.ok(b.ok && b.folded && b.dropped, "typed and erased back left an entry");
  assert.equal(t.audit.length, 0);
  // And typed twice over, still one entry.
  press("X", 2000);
  assert.ok(press("XY", 3000).folded);
  assert.equal(t.audit.length, 1);
  assert.equal(t.audit[0].label, "Changed Marta");
});

// ── P1 (sheet-wishlist): the local day (W67) ─────────────────────────
test("W67: localDay is the player's own day, never UTC's", () => {
  assert.equal(Engine.localDay(new Date(2026, 9, 5, 23, 30)), "2026-10-05");
  assert.equal(Engine.localDay(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(Engine.localDay(new Date(2026, 0, 1, 0, 5)), "2026-01-01");
});

test("W67 guard: nothing in src/ turns an instant into a day with toISOString().slice(0, 10)", () => {
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".js") ? [join(d, e.name)] : []);
  const bad = walk(join(ROOT, "src")).filter(f => /toISOString\(\)\.slice\(0,\s*10\)/.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, [], "use Engine.localDay(): toISOString is UTC");
});

test("Decision 213, 236: every painLevel grant says onlyIfHurt, true or false, or the engine would ignore it (Decision 135)", () => {
  const all = [...D.advantages, ...D.disadvantages, ...(D.milestones.majorGeneral || [])];
  const gs = all.flatMap(e => (e.grants || []).filter(g => g && g.type === "painLevel"));
  assert.ok(gs.length >= 1, "no painLevel grant to guard");
  for (const g of gs) assert.ok(g.onlyIfHurt === true || g.onlyIfHurt === false, "a painLevel grant with no onlyIfHurt is ignored by grants()");
});

test("Decision 213: ipRoll reads a Minor's dice from the data; ipRollTotal adds the flat amount", () => {
  assert.deepEqual({ ...Engine.ipRoll("improved") }, { count: 3, sides: 10, plus: 30 });
  assert.equal(Engine.ipRoll("skilled"), null);
  assert.equal(Engine.ipRoll("nope"), null);
  assert.equal(Engine.ipRoll(undefined), null);
  assert.equal(Engine.ipRollTotal({ count: 2, sides: 10, plus: 15 }, 14), 29);
  assert.equal(Engine.ipRollTotal({ count: 2, sides: 10, plus: 15 }, "junk"), 15);
  assert.equal(Engine.ipRollTotal(null, 14), 14);
});

// ── P5: powers learned in play, and custom powers (Decision 216) ─────────
const learnList = ch => Engine.powerRanks(ch).filter(p => p.learn).map(p => p.id);
const vampPowers = bl => D.archetypes.find(a => a.id === "vampire").powers.filter(p => (p.origin || null) === bl).map(p => p.id);
const proChar = () => { const c = subject(); c.identity.archetype = "professional"; return c; };

test("Decision 216: a Strigoi learns an unheld power of its Bloodline for 40 IP, raises it at rank x 20, and one Undo takes it back", () => {
  const ch = vampire("strigoi", { pl: "street" });
  ch.archetypeChoices.basePowers = { "shadow-play": 1 };
  ch.progression.ip.earned = 100;
  same(learnList(ch), vampPowers("strigoi").filter(id => id !== "shadow-play"), "the Learn list is the Bloodline's unheld powers, no more");
  const before = JSON.parse(JSON.stringify(ch));
  assert.ok(Engine.spendIP(ch, "power", "veil-of-night").ok);
  Engine.recordAction(ch, "ip", "IP: Veil of Night learned", before);
  const e = ch.progression.ip.log.at(-1);
  same([rankOf(ch, "veil-of-night").rank, rankOf(ch, "veil-of-night").learn, Engine.ipState(ch).available, e.to, e.amount, e.name], [1, undefined, 60, 1, 40, "Veil of Night (Masked)"]);
  assert.ok(Engine.archetypeContent(ch).powers.some(p => p.id === "veil-of-night"), "a learned power isn't on the Character tab");
  assert.equal(learnList(ch).includes("veil-of-night"), false);
  same(Engine.versionCheck(ch).filter(x => /power/i.test(x)), []);
  same(Engine.ipCost(ch, "power", "veil-of-night"), { ok: true, cost: 20, from: 1, to: 2, name: "Veil of Night (Masked)" });
  assert.ok(Engine.undoLastAction(ch).ok);
  same([learnList(ch).includes("veil-of-night"), Engine.ipState(ch).available], [true, 100]);
  assert.equal(Engine.archetypeContent(ch).powers.some(p => p.id === "veil-of-night"), false, "an unheld power reached the Character tab");
});

test("Decision 216: no rank is NaN for a learned power, and a granted Innate or another Bloodline's power is never on the Learn list", () => {
  const ch = vampire("strigoi", { pl: "street" });
  ch.progression.powerIpe["veil-of-night"] = 2;
  for (const p of Engine.archetypePowers(ch)) assert.ok(Number.isInteger(p.rank), `${p.id} rank ${p.rank}`);
  same(rankOf(ch, "veil-of-night").rank, 2, "IP alone holds it at the ranks it bought");
  const list = learnList(vampire("strigoi", { pl: "street" }));
  for (const id of vampPowers(null)) assert.equal(list.includes(id), false, `${id} is granted`);
  for (const id of [...vampPowers("upyr"), ...vampPowers("draugur")]) assert.equal(list.includes(id), false, `${id} is another Bloodline's`);
  assert.equal(Engine.powerRanks(vampire(null)).some(p => p.learn), false);
});

test("Decision 216: a power with no ranks is learned at 40 and is then held, with no ranks to raise", () => {
  const ch = vampire("draugur", { pl: "street" });
  ch.progression.ip.earned = 50;
  assert.ok(learnList(ch).includes("deathless-resilience"));
  const name = Engine.powerPool(ch).find(p => p.id === "deathless-resilience").name;
  same(Engine.ipCost(ch, "power", "deathless-resilience"), { ok: true, cost: 40, from: 0, to: 1, name });
  assert.ok(Engine.spendIP(ch, "power", "deathless-resilience").ok);
  const held = Engine.archetypePowers(ch).find(p => p.id === "deathless-resilience");
  same([held.rank, held.ranked, Engine.ipState(ch).available], [1, false, 10]);
  assert.match(Engine.ipCost(ch, "power", "deathless-resilience").why, /has no ranks/);
  same(Engine.versionCheck(ch).filter(x => /power/i.test(x)), []);
});

test("Decision 216: Custom power is open to every archetype: 40 IP in play, free on Admin only, and one Undo", () => {
  const pro = proChar(); pro.progression.ip.earned = 50;
  same(Engine.powerRanks(pro), []);
  const before = JSON.parse(JSON.stringify(pro));
  const r = Engine.addCustomPower(pro, { name: "Ghost Sight", effect: "Sees the dead." });
  assert.ok(r.ok, r.why); same(r.cost, 40);
  Engine.recordAction(pro, "power", "Custom power: Ghost Sight (40 IP)", before);
  same([Engine.ipState(pro).available, rankOf(pro, r.id).rank, Engine.archetypeContent(pro).powers.map(p => `${p.name}:${p.rank}`)], [10, 1, ["Ghost Sight:1"]]);
  assert.equal(pro.progression.ip.log.at(-1).name, "Ghost Sight");
  assert.ok(Engine.undoLastAction(pro).ok);
  same([pro.powers.length, Engine.ipState(pro).available], [0, 50]);

  const admin = proChar(); admin.progression.ip.earned = 50;
  const f = Engine.addCustomPower(admin, { name: "Ghost Sight", cost: "" }, { admin: true });
  same([f.ok, f.cost, Engine.ipState(admin).available, admin.progression.ip.log.length], [true, 0, 50, 0]);
  // Off Admin a blank cost box means nothing: the price is 40.
  const off = Engine.addCustomPower(admin, { name: "B", cost: "" });
  same([off.ok, off.cost], [true, 40]);
  for (const bad of ["-1", "1.5", "x"]) assert.equal(Engine.addCustomPower(admin, { name: "C", cost: bad }, { admin: true }).ok, false, bad);
  same(Engine.addCustomPower(admin, { name: "D", cost: "7" }, { admin: true }).cost, 7);
  // It raises like a written power: 1 + IP, at rank x 20.
  same(Engine.ipCost(admin, "power", f.id).cost, 20);
});

test("Decision 216: Custom power refuses a creation call on a write-in archetype or a character with no power level", () => {
  const wi = subject(); wi.identity.archetype = D.archetypes.find(a => a.writeIn).id; wi.creation.locked = false; wi.creation.powerLevel = D.powerLevels[0].id;
  assert.equal(Engine.addCustomPower(wi, { name: "X" }, { creation: true }).ok, false);
  const bare = proChar(); bare.creation.locked = false; bare.creation.powerLevel = null;
  assert.equal(Engine.addCustomPower(bare, { name: "X", free: true }, { creation: true }).ok, false);
  assert.equal(bare.powers.length, 0);
});

test("Decision 216: Custom power refuses a blank name, short IP, and the wrong door for the lock", () => {
  const pro = proChar(); pro.progression.ip.earned = 30;
  same(Engine.addCustomPower(pro, { name: "  " }), { ok: false, why: "Give the power a name." });
  same(Engine.addCustomPower(pro, { name: "Ghost Sight" }), { ok: false, why: "Not enough IP (need 40)." });
  assert.equal(pro.powers.length, 0);
  assert.equal(Engine.addCustomPower(pro, { name: "Ghost Sight" }, { creation: true }).ok, false, "a creation call on a locked character");
  const open = proChar(); open.creation.locked = false;
  assert.equal(Engine.addCustomPower(open, { name: "Ghost Sight" }).ok, false, "an in-play call on an unlocked one");
});

test("Decision 216: a custom power at creation costs one power rank's CP unless it's a GM grant, on every archetype, and keeps its mark through a specialization change", () => {
  const price = D.creationFlow.boostRules.cpPerPowerRank;
  const cases = { werewolf: werewolf("trueborn"), professional: proChar(), vampire: vampire("strigoi") };
  for (const [name, ch] of Object.entries(cases)) {
    ch.creation.locked = false;
    ch.creation.powerLevel = "heroic";
    const left = Engine.cp(ch).left;
    const paid = Engine.addCustomPower(ch, { name: "Moon-Eye" }, { creation: true });
    assert.ok(paid.ok, `${name}: ${paid.why}`);
    same([ch.powers[0].boughtWithCp, Engine.cp(ch).left, paid.cost], [true, left - price, price], name);
    assert.ok(Engine.addCustomPower(ch, { name: "Gift", free: true }, { creation: true }).ok);
    same([ch.powers[1].boughtWithCp, Engine.cp(ch).left], [false, left - price], `${name}: a GM grant spent CP`);
  }
  const w = cases.werewolf, spent = Engine.cp(w).spent;
  w.archetypeChoices.specialization = ["wildblood"];
  w.archetypeChoices.powerCp = {};
  same(Engine.cp(w).spent, spent, "a specialization change made a paid custom power free");
  // Too little CP left: the paid one is refused and a GM grant isn't.
  const poor = proChar(); poor.creation.locked = false; poor.creation.powerLevel = "heroic";
  const bal = Engine.cp(poor).left;
  poor.creation.boosts.push({ targetType: "stat", targetId: "BOD", times: bal / D.creationFlow.boostRules.cpCostPerPoint });
  assert.equal(Engine.cp(poor).left, 0);
  same(Engine.addCustomPower(poor, { name: "X" }, { creation: true }), { ok: false, why: "No Character Points left." });
  assert.ok(Engine.addCustomPower(poor, { name: "X", free: true }, { creation: true }).ok);
});

test("Decision 216: newPower and addPower still refuse an archetype with no powers panel, and nothing throws on any archetype", () => {
  const pro = proChar();
  assert.equal(Engine.newPower(pro).ok, false);
  assert.equal(Engine.addPower(pro, { name: "X" }, { free: true }).ok, false);
  for (const a of D.archetypes) { const c = subject(); c.identity.archetype = a.id; Engine.powerRanks(c); Engine.archetypeContent(c); Engine.cp(c); }
});

test("schema 0.21: a 0.20 file's written power gets boughtWithCp false, and only a strict true keeps it", () => {
  const old = proChar();
  old.meta.schemaVersion = "0.20";
  old.powers = [{ id: "pw-AAAAAAAA", custom: true, name: "Fade", uses: "", effect: "", notes: "" }, { id: "pw-BBBBBBBB", name: "Paid", boughtWithCp: true }];
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same([m.meta.schemaVersion, m.powers.map(p => p.boughtWithCp)], ["0.37", [false, true]]);
  for (const v of ["yes", 1, {}, [], null, "true"]) {
    const c = Engine.migrate(Object.assign(JSON.parse(JSON.stringify(old)), { powers: [{ id: "pw-CCCCCCCC", name: "X", boughtWithCp: v }] }));
    assert.equal(c.powers[0].boughtWithCp, false, JSON.stringify(v));
  }
  same(Engine.migrate(JSON.parse(JSON.stringify(m))).powers, m.powers, "a round trip moved a row");
});

// ── P6: Milestones (Decision 217) ────────────────────────────────────────
const msChar = (arch = "professional", mp = 100) => { const c = subject(); c.identity.archetype = arch; c.progression.milestonePoints = mp; return c; };
const snap = c => JSON.stringify(c);
const refusesAndKeeps = (ch, fn, why) => { const before = snap(ch); const r = fn(); assert.equal(r.ok, false, why); assert.equal(snap(ch), before, `${why}: a refusal changed the character`); return r; };

test("Decision 217: any Minor repeats; the only refusal left is none unlocked", () => {
  for (const m of D.milestones.minorShared) {
    const c = msChar("professional", 5);
    assert.equal(Engine.canTakeMinor(c, m.id).ok, true, m.id);
    c.progression.milestones.minor.push({ id: m.id });
    assert.equal(Engine.canTakeMinor(c, m.id).why, "No Minor Milestone unlocked (next at 15 MP).", `${m.id} again with none left`);
  }
  const two = msChar("professional", 15);
  two.progression.milestones.minor.push({ id: "improved" });
  assert.equal(Engine.canTakeMinor(two, "improved").ok, true, "Improved twice");
  assert.equal(Engine.canTakeMinor(two, "nope").ok, false);
});

test("Decision 217: Improved is 3d10+30, and ipRollTotal adds the 30", () => {
  same(Engine.ipRoll("improved"), { count: 3, sides: 10, plus: 30 });
  assert.equal(Engine.ipRollTotal(Engine.ipRoll("improved"), 17), 47);
});

test("Decision 217: only the Professional is offered the General Majors; a taken one is still found, counts and grants", () => {
  const shared = D.milestones.majorGeneral.map(m => m.id);
  for (const a of D.archetypes) {
    const c = msChar(a.id), offered = Engine.majorOffered(c).map(m => m.id);
    const mm = (a.growth || {}).majorMilestones;
    const own = Array.isArray(mm) ? mm.map(m => m.id) : [];
    same([...offered].sort(), [...(mm === "general" ? shared : []), ...own].sort(), `${a.id}: the offer is read from growth.majorMilestones`);
    if (mm !== "general") for (const id of shared) assert.ok(Engine.majorById(c, id), `${a.id} lost the name of a taken ${id}`);
  }
  const arc = msChar("arcanist");
  same(refusesAndKeeps(arc, () => Engine.takeMilestone(arc, "major", "specialist")).why, "That Milestone isn't open to your archetype.");
  const saved = withMajors(msChar("arcanist"), "signature-weapon", "iconic-weapon");
  assert.equal(Engine.majorById(saved, "iconic-weapon").name, D.milestones.majorGeneral.find(m => m.id === "iconic-weapon").name);
  assert.equal(Engine.majorPrereqs(saved, { id: "x", prerequisites: { milestones: ["signature-weapon"] } }).ok, true);
  assert.equal(Engine.majorPrereqs(saved, { id: "x", prerequisites: { majorCount: 2 } }).ok, true);
  assert.doesNotThrow(() => Engine.grants(withMajors(msChar("arcanist"), "specialist")));
});

test("Decision 217: versionCheck names a taken General Major off the list once, and a Professional's is silent", () => {
  const arc = withMajors(msChar("arcanist"), "specialist", "specialist", "defensive-dance");
  const issues = Engine.versionCheck(arc).filter(i => /Major list/.test(i));
  assert.equal(issues.length, 2, JSON.stringify(issues));
  assert.match(issues[0], /Specialist isn't on this archetype's Major list any more\. The character keeps it\./);
  assert.equal(arc.progression.milestones.major.length, 3, "versionCheck removed something");
  assert.equal(Engine.versionCheck(withMajors(msChar("professional"), "specialist")).filter(i => /Major/.test(i)).length, 0);
  const hostile = msChar("arcanist");
  hostile.progression.milestones.major = [null, 7, { id: 5 }, { id: "zzz" }, { id: "specialist", custom: "yes" }];
  assert.doesNotThrow(() => Engine.versionCheck(hostile));
});

test("Decision 217: Skilled is two different Skills, one free rank each, journalled at 0 IP, one call", () => {
  const ch = msChar();
  ch.skills.evocation = { rank: 3, ipe: 0 }; ch.skills.dodge = { rank: 10, ipe: 0 };
  assert.ok(Engine.minorChoice(ch, "skilled").options.find(o => o.id === "dodge").off, "a Skill at 10 is offered");
  const ipBefore = Engine.ipState(ch).available;
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "skilled", ["handguns"]), "one pick");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "skilled", ["handguns", "handguns"]), "a repeated Skill");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "skilled", ["handguns", "dodge"]), "a Skill at the cap");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "skilled", ["handguns", "nope"]), "an unknown id");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "skilled", "handguns"), "a bare string");
  refusesAndKeeps(ch, () => Engine.takeMilestone(ch, "minor", "skilled"), "takeMilestone with no pick");
  const before = Engine.skillLine(ch, "handguns").rank;
  assert.equal(Engine.takeMinorChoice(ch, "skilled", ["handguns", "combat-sense"]).ok, true);
  assert.equal(Engine.skillLine(ch, "handguns").rank, before + 1);
  assert.equal(Engine.ipState(ch).available, ipBefore, "Skilled moved IP");
  assert.equal(ch.progression.ip.log.filter(e => e.amount === 0 && e.targetType === "skill").length, 2);
  assert.equal(ch.progression.milestones.minor.length, 1);
  assert.equal(Engine.versionCheck(ch).filter(i => /IPE/.test(i)).length, 0, "the rank count didn't balance");
  const tampered = JSON.parse(JSON.stringify(ch)); tampered.skills.handguns.ipe += 1;
  assert.ok(Engine.versionCheck(tampered).some(i => /IPE/.test(i)), "the rank check is live: an extra rank with no row is a hand edit");
});

test("Decision 217: Steadied restores only what was lost, never below 0, never adds a level", () => {
  const ch = msChar();
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "steadied", "san"), "full SAN");
  assert.equal(Engine.minorChoice(ch, "steadied").none, "Nothing to restore.");
  ch.trackers.san.loss = 12;
  assert.equal(Engine.takeMinorChoice(ch, "steadied", "san").ok, true);
  assert.equal(ch.trackers.san.loss, 2);
  ch.trackers.san.loss = 4;
  Engine.takeMinorChoice(ch, "steadied", "san");
  assert.equal(ch.trackers.san.loss, 0, "restored 10, not 4");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "steadied", "massiveLevel"), "no Massive level lost");
  ch.trackers.massiveLevels = 1;
  assert.equal(Engine.takeMinorChoice(ch, "steadied", "massiveLevel").ok, true);
  assert.equal(ch.trackers.massiveLevels, 0);
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "steadied", "withering"), "any other restore");
});

test("Decision 217: Honed is a +1 Adjustment on any of the eleven Stats; Basic Stats stop at 10", () => {
  const read = (ch, t) => t === "LUCK" ? Engine.luckState(ch).max : ["WILL", "TOL"].includes(t) ? Engine.derived(ch)[t] : Engine.statValue(ch, t);
  for (const t of ["BOD", "REF", "WILL", "TOL", "LUCK"]) {
    const ch = msChar(), before = read(ch, t);
    assert.equal(Engine.takeMinorChoice(ch, "honed", t).ok, true, t);
    assert.equal(read(ch, t), before + 1, t);
    same(ch.trackers.adjustments.map(a => [a.target, a.amount, a.note]), [[t, 1, "Honed"]]);
  }
  const top = msChar(); top.stats.BOD.base = 10;
  assert.equal(refusesAndKeeps(top, () => Engine.takeMinorChoice(top, "honed", "BOD")).why, "Stat cap 10.");
  refusesAndKeeps(top, () => Engine.takeMinorChoice(top, "honed", "SAN"), "SAN is not a Stat");
  refusesAndKeeps(top, () => Engine.takeMinorChoice(top, "honed", "__proto__"), "hostile id");
  const hi = msChar(); for (const s of ["INT", "BOD", "EMP"]) hi.stats[s].base = 10;
  assert.equal(Engine.takeMinorChoice(hi, "honed", "WILL").ok, true, "a derived WILL past 10 by its formula is not refused");
});

test("Decision 217: Redeemed lowers a Disadvantage worth 5 or less a rank, and removes it at rank 1", () => {
  const ch = msChar();
  ch.disadvantages = [{ id: "addiction", rank: 2, notes: "" }, { id: "age", rank: 1, notes: "" }];
  same(Engine.minorChoice(ch, "redeemed").options.map(o => o.id), ["addiction"], "a Disadvantage worth 8 a rank was listed");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "redeemed", "age"), "worth over 5");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "redeemed", "cursed"), "not held");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "redeemed", "constructor"), "hostile");
  const ip = JSON.stringify(Engine.ipState(ch));
  Engine.takeMinorChoice(ch, "redeemed", "addiction");
  assert.equal(ch.disadvantages.find(d => d.id === "addiction").rank, 1);
  Engine.takeMinorChoice(ch, "redeemed", "addiction");
  assert.equal(ch.disadvantages.some(d => d.id === "addiction"), false);
  assert.equal(JSON.stringify(Engine.ipState(ch)), ip, "IP moved");
  const none = msChar(); none.disadvantages = [{ id: "age", rank: 1, notes: "" }];
  assert.equal(Engine.minorChoice(none, "redeemed").none, "No Disadvantage to redeem.");
  refusesAndKeeps(none, () => Engine.takeMinorChoice(none, "redeemed", "age"), "nothing to redeem");
  assert.equal(Engine.versionCheck(ch).filter(i => /Disadvantage/.test(i)).length, 0);
});

test("Decision 217: Talented raises a held Advantage at any price, or takes a new one worth 5 or less, free", () => {
  const ch = msChar();
  ch.advantages = [{ id: "archery-master", rank: 1, notes: "" }, { id: "bullseye", rank: 3, notes: "" }];
  const view = Engine.minorChoice(ch, "talented").options;
  assert.ok(view.some(o => o.id === "archery-master" && o.group === "raise"), "a 6-point Advantage with a rank to spare");
  assert.ok(!view.some(o => o.id === "bullseye"), "one at its maxRank");
  assert.ok(view.some(o => o.id === "charismatic" && o.group === "new"));
  assert.ok(!view.some(o => o.id === "gun-master"), "a new one worth 6");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "talented", "gun-master"), "a new one over 5");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "talented", "bullseye"), "at maxRank");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "talented", "nope"), "unknown");
  const ip = JSON.stringify(Engine.ipState(ch));
  Engine.takeMinorChoice(ch, "talented", "archery-master");
  assert.equal(ch.advantages.find(a => a.id === "archery-master").rank, 2);
  Engine.takeMinorChoice(ch, "talented", "charismatic");
  same(ch.advantages.find(a => a.id === "charismatic"), { id: "charismatic", rank: 1, notes: "" });
  assert.equal(ip, JSON.stringify(Engine.ipState(ch)));
  const v = msChar("vampire"); v.advantages = [{ id: "archery-master", rank: 1, notes: "" }];
  const vo = Engine.minorChoice(v, "talented").options;
  assert.ok(vo.some(o => o.id === "archery-master" && o.group === "raise"));
  for (const o of vo.filter(o => o.group === "new")) assert.equal(D.advantages.find(a => a.id === o.id).universal, true, o.id);
  refusesAndKeeps(v, () => Engine.takeMinorChoice(v, "talented", "charismatic"), "a non-universal one on a Supernatural");
});

test("Decision 217: a Minor with no choice is not a choice, and none unlocked refuses first", () => {
  const ch = msChar("professional", 5);
  ch.progression.milestones.minor.push({ id: "honed" });
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "honed", "BOD"), "none unlocked");
  const open = msChar();
  refusesAndKeeps(open, () => Engine.takeMinorChoice(open, "improved", "x"), "a Minor with no choice");
  assert.equal(Engine.minorChoice(open, "improved").ok, false);
});

test("Decision 217: a Major can be written in; it uses a slot, Admin needs none, and migrate keeps only a strict true", () => {
  const arc = msChar("arcanist", 0);
  refusesAndKeeps(arc, () => Engine.addCustomMajor(arc, { name: "  ", benefit: "x" }, { admin: true }), "a blank name");
  refusesAndKeeps(arc, () => Engine.addCustomMajor(arc, { name: "Aetheric Potency", benefit: "x" }), "no slot");
  assert.equal(Engine.addCustomMajor(arc, { name: "Aetheric Potency", benefit: "More." }, { admin: true }).ok, true);
  const slot = msChar("arcanist", 10);
  assert.equal(Engine.addCustomMajor(slot, { name: "Aetheric Potency", benefit: "More." }).ok, true);
  assert.equal(Engine.milestoneState(slot).majorLeft, 0);
  const id = slot.progression.milestones.major[0].id;
  assert.equal(Engine.majorById(slot, id).name, "Aetheric Potency");
  assert.doesNotThrow(() => Engine.grants(slot));
  assert.equal(Engine.versionCheck(slot).filter(i => /Major/.test(i)).length, 0, "versionCheck calls a written-in Major gone");
  const m = Engine.migrate(JSON.parse(JSON.stringify(slot)));
  same(m.progression.milestones.major[0], slot.progression.milestones.major[0], "a round trip changed it");
  for (const v of ["yes", 1, {}, [], null, "true", 0]) {
    const c = JSON.parse(JSON.stringify(slot)); c.progression.milestones.major[0].custom = v;
    const e = Engine.migrate(c).progression.milestones.major[0];
    assert.equal("custom" in e, false, JSON.stringify(v));
    assert.equal("name" in e, false);
  }
  assert.equal(m.meta.schemaVersion, "0.37");
});

// ── P6 review fixes (Decision 217) ──────────────────────────────────────
test("Decision 217: Talented counts a trait held on two rows (Natural Advantage + bought) and raises the bought one", () => {
  const ch = msChar();
  ch.advantages = [{ id: "favored-skill", rank: 1, source: "natural", notes: "" }, { id: "favored-skill", rank: 4, notes: "" }];
  assert.equal(Engine.minorChoice(ch, "talented").options.some(o => o.id === "favored-skill" && o.group === "raise"), false, "offered at 5 of 5");
  refusesAndKeeps(ch, () => Engine.takeMinorChoice(ch, "talented", "favored-skill"), "at the summed maxRank");
  ch.advantages[1].rank = 3;
  const o = Engine.minorChoice(ch, "talented").options.find(x => x.id === "favored-skill");
  assert.equal(o.move, "rank 4 → 5", "the summed rank is shown");
  Engine.takeMinorChoice(ch, "talented", "favored-skill");
  same(ch.advantages.map(a => a.rank), [1, 4], "the rank landed on the natural row");
});

test("Decision 217: Redeemed trims the selections a lower rank can no longer show", () => {
  const ch = msChar();
  ch.disadvantages = [{ id: "defect-flaw", rank: 2, notes: "", selections: { skill: ["dodge", "handguns"] } }];
  const pick = D.disadvantages.find(d => d.id === "defect-flaw").picks[0].id;
  ch.disadvantages[0].selections = { [pick]: ["dodge", "handguns"] };
  Engine.takeMinorChoice(ch, "redeemed", "defect-flaw");
  assert.equal(ch.disadvantages[0].rank, 1);
  assert.equal(ch.disadvantages[0].selections[pick].length, 1, "a rank-1 trait still holds two picks");
});

test("Decision 217: Skilled writes one 0-IP journal row per rank, whatever the data's ranks", () => {
  const ch = msChar();
  const spec = D.milestones.minorShared.find(m => m.id === "skilled").choice;
  const was = spec.ranks;
  spec.ranks = 2;
  try {
    Engine.takeMinorChoice(ch, "skilled", ["handguns", "combat-sense"]);
    const rows = ch.progression.ip.log.filter(e => e.targetId === "handguns");
    same(rows.map(e => [e.from, e.to, e.amount]), [[rows[0].from, rows[0].from + 1, 0], [rows[0].from + 1, rows[0].from + 2, 0]]);
    assert.equal(Engine.versionCheck(ch).filter(i => /IPE/.test(i)).length, 0, "ranks: 2 reads as edited by hand");
  } finally { spec.ranks = was; }
});

test("Decision 217: an Admin-added written-in Major borrows the next unlocked slot", () => {
  const ch = msChar("arcanist", 0);
  Engine.addCustomMajor(ch, { name: "Borrowed", benefit: "x" }, { admin: true });
  assert.equal(Engine.milestoneState(ch).majorLeft, -1);
  ch.progression.milestonePoints = 10;
  assert.equal(Engine.milestoneState(ch).majorLeft, 0, "the next unlocked Major is spent on it");
});

// ── P7: LUCK bought with CP counts against the Max Character Point Boost (Decision 218) ──
function unlockedAt(levelId) {
  const ch = subject();
  ch.creation.locked = false;
  ch.creation.powerLevel = levelId;
  ch.advantages = [];
  return ch;
}

test("Decision 218: LUCK takes exactly maxBoost points at every level, then canBoost refuses", () => {
  for (const pl of D.powerLevels) {
    const ch = unlockedAt(pl.id);
    let bought = 0;
    while (Engine.canBoost(ch, "luck", "LUCK").ok && bought < 50) { ch.trackers.luck.bonus++; bought++; }
    assert.equal(bought, pl.maxBoost, `${pl.id}: LUCK bought`);
    assert.equal(Engine.luckState(ch).max, D.resources.luck.startingValue + pl.maxBoost, `${pl.id}: the starting value sits outside the cap`);
    const r = Engine.canBoost(ch, "luck", "LUCK");
    assert.equal(r.why, `Max Character Point Boost reached: ${pl.maxBoost} each at ${pl.name}.`);
  }
});

test("Decision 218: canBoost reads LUCK's own price, resources.luck.cpCostPerPoint, not the stat Boost's", () => {
  const ch = unlockedAt(D.powerLevels[0].id);
  const bal = Engine.cp(ch).left;
  ch.creation.boosts = [{ targetType: "stat", targetId: "BOD", times: 0 }];
  const luckPrice = D.resources.luck.cpCostPerPoint, boostPrice = D.creationFlow.boostRules.cpCostPerPoint;
  try {
    D.resources.luck.cpCostPerPoint = bal + 1;
    assert.equal(Engine.canBoost(ch, "luck", "LUCK").ok, false, "LUCK's price isn't the one read");
    assert.equal(Engine.canBoost(ch, "luck", "LUCK").why, "No Character Points left.");
    D.resources.luck.cpCostPerPoint = luckPrice; D.creationFlow.boostRules.cpCostPerPoint = bal + 1;
    assert.equal(Engine.canBoost(ch, "luck", "LUCK").ok, true, "the stat Boost's price leaked into LUCK");
  } finally { D.resources.luck.cpCostPerPoint = luckPrice; D.creationFlow.boostRules.cpCostPerPoint = boostPrice; }
});

test("Decision 218: spendable('cp') is false when only capped LUCK could take the CP", () => {
  const ch = unlockedAt(D.powerLevels[0].id);
  const cap = Engine.powerLevel(ch).maxBoost;
  ch.trackers.luck.bonus = cap;
  // CP left over, with every stat and skill at its own cap so nothing else can take it.
  for (const s of D.stats) ch.stats[s.id].base = D.statRules.max;
  for (const s of D.skills) { const c = Engine.skillRankCap(ch, s.id); if (c != null) ch.skills[s.id] = { rank: c, notes: "" }; }
  ch.creation.boosts = [];
  assert.ok(Engine.cp(ch).left >= D.resources.luck.cpCostPerPoint, "the probe needs CP left over");
  assert.equal(Engine.canBoost(ch, "luck", "LUCK").ok, false);
  assert.equal(Engine.spendable(ch, "cp"), false, "capped LUCK is CP left to spend");
  ch.trackers.luck.bonus = cap - 1;
  assert.equal(Engine.spendable(ch, "cp"), true, "an uncapped LUCK point is");
});

test("Decision 218: validate names LUCK and a stat or skill over the cap, as errors", () => {
  const ch = unlockedAt(D.powerLevels[0].id);
  const pl = Engine.powerLevel(ch), errs = () => Engine.validate("character-points", ch).filter(i => i.level === "error").map(i => i.msg);
  ch.trackers.luck.bonus = pl.maxBoost;
  assert.ok(!errs().some(m => /Max Character Point Boost/.test(m)), "LUCK at the cap is fine");
  ch.trackers.luck.bonus = pl.maxBoost + 1;
  assert.ok(errs().includes(`LUCK is bought up ${pl.maxBoost + 1}. Max Character Point Boost at ${pl.name} is ${pl.maxBoost}.`), errs().join(" | "));
  ch.trackers.luck.bonus = 0;
  ch.creation.boosts = [{ targetType: "stat", targetId: "BOD", times: pl.maxBoost + 1 }];
  const bod = D.stats.find(s => s.id === "BOD").name;
  assert.ok(errs().includes(`${bod} is boosted ${pl.maxBoost + 1} times. Max Character Point Boost at ${pl.name} is ${pl.maxBoost}.`), errs().join(" | "));
});

test("Decision 218: a locked file over the cap loads as it is, and nothing reports it", () => {
  const ch = subject();                               // locked
  ch.trackers.luck.bonus = Engine.powerLevel(ch).maxBoost + 1;
  const back = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  assert.equal(back.trackers.luck.bonus, ch.trackers.luck.bonus, "migrate trimmed a locked file's LUCK");
  assert.equal(Engine.luckState(back).max, D.resources.luck.startingValue + ch.trackers.luck.bonus);
  assert.equal(Engine.versionCheck(back).filter(m => /luck/i.test(m)).length, 0, "versionCheck mentions a locked file's LUCK");
});

test("Decision 218 / 162: a buyable power rank still counts as CP to spend once LUCK is capped", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });   // Street's Max Starting Rank 1 leaves no rank to buy (Decision 240)
  ch.advantages = [];
  for (const s of D.stats) ch.stats[s.id].base = D.statRules.max;
  for (const s of D.skills) { const c = Engine.skillRankCap(ch, s.id); if (c != null) ch.skills[s.id] = { rank: c, notes: "" }; }
  ch.creation.boosts = [];
  ch.trackers.luck.bonus = Engine.powerLevel(ch).maxBoost;
  // Disadvantages grant the CP: enough that every held power could be raised to its cap.
  ch.disadvantages = D.disadvantages.filter(d => d.pointsGranted > 0).slice(0, 4).map(d => ({ id: d.id, rank: 1, notes: "" }));
  assert.equal(Engine.canBoost(ch, "luck", "LUCK").ok, false);
  assert.ok(Engine.cp(ch).left >= Engine.powerRankCost(), "the probe needs a rank's worth of CP");
  assert.ok(Engine.powerCpState(ch).some(r => r.cap == null || r.rank < r.cap), "the probe needs a power with a rank to buy");
  assert.equal(Engine.spendable(ch, "cp"), true, "a buyable power rank isn't CP left to spend");
  // Every power at its cap, held or learned (Decision 264), CP still in hand: nothing is left to buy.
  for (const r of Engine.powerCpState(ch)) ch.archetypeChoices.powerCp[r.id] = (ch.archetypeChoices.powerCp[r.id] || 0) + (r.cap - r.rank);
  withData(Engine.powerLevel(ch), "characterPoints", 500, () => {
    assert.ok(Engine.cp(ch).left >= Engine.powerRankCost(), "the probe needs CP in hand once the powers are capped");
    assert.equal(Engine.powerCpState(ch).some(r => r.cap == null || r.rank < r.cap), false);
    assert.equal(Engine.spendable(ch, "cp"), false, "powers at their cap, LUCK at its cap, nothing else: no CP to spend");
  });
});

// ── P8a: the hit (Decision 219) ───────────────────────────────────────
// The Urban Tactics Vest: PROT 1d6, RES 2, Integrity 20, two mod slots, light coverage.
function vestWith(...upgrades) {
  const ch = subject({ bod: 6 });
  ch.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades });
  return ch;
}

test("P8a 2: a halved hit PROT stops is still soaked and costs 1 Integrity", () => {
  const r = Engine.resolveHit(vestWith("Resistance — Electric"), { damage: 6, damageType: "electric", protRoll: 3 });
  assert.deepEqual([r.halved.to, r.absorbed, r.through, r.soaked, r.integrityLost], [3, 3, 0, true, 1]);
});

test("P8a 2b: a 1-damage hit halved to 0 is still soaked and costs 1 Integrity, as it does without the lining", () => {
  const hit = ch => Engine.resolveHit(ch, { damage: 1, damageType: "electric", protRoll: 1 });
  for (const ch of [vestWith(), vestWith("Resistance — Electric")]) {
    const r = hit(ch);
    assert.deepEqual([r.soaked, r.integrityLost], [true, 1]);
  }
});

test("P8a 3: Resistance answers its own type only", () => {
  const hit = ch => Engine.resolveHit(ch, { damage: 12, damageType: "burning", protRoll: 2 });
  const e = hit(vestWith("Resistance — Electric"));
  assert.deepEqual([e.halved, e.through], [null, 10], "Electric doesn't answer Burning");
  const t = hit(vestWith("Resistance — Thermal"));
  assert.deepEqual([t.halved.to, t.through], [6, 4]);
  // Electric and Energy share a class; the lining answers only the one type.
  assert.equal(Engine.resolveHit(vestWith("Resistance — Electric"), { damage: 12, damageType: "energy", protRoll: 2 }).halved, null);
});

test("P8a 4: Resistance skips Massive, an uncovered part and Compromised armor", () => {
  const ch = vestWith("Resistance — Electric");
  const m = Engine.resolveHit(ch, { damage: 20, damageType: "electric", category: "massive" });
  assert.deepEqual([m.halved, m.integrityLost], [null, 20]);
  assert.equal(Engine.resolveHit(ch, { damage: 12, damageType: "electric", location: "left-arm", protRoll: 2 }).halved, null, "the vest doesn't cover an arm");
  ch.armor[0].integrityLoss = 20;
  const c = Engine.resolveHit(ch, { damage: 12, damageType: "electric", protRoll: 2 });
  assert.deepEqual([c.armor.compromised, c.halved], [true, null]);
  ch.armor[0].integrityLoss = 0; ch.armor[0].scrapped = true;
  assert.equal(Engine.resolveHit(ch, { damage: 12, damageType: "electric", protRoll: 2 }).halved, null, "scrap");
});

test("P8a 5: AP doesn't touch Resistance", () => {
  const r = Engine.resolveHit(vestWith("Resistance — Electric"), { damage: 12, damageType: "electric", ap: true, protRoll: 2 });
  assert.deepEqual([r.halved.to, r.resSkipped, r.through], [6, "ap", 4]);
});

test("P8a 6: the retired Resistance stops nothing and isn't offered", () => {
  const ch = vestWith("Resistance");
  const r = Engine.resolveHit(ch, { damage: 12, damageType: "electric", protRoll: 2 });
  assert.deepEqual([r.halved, r.through, r.notes.length], [null, 10, 0]);
  const ids = Engine.upgradeOptions(vestWith(), 0).options.map(o => o.id);
  assert.ok(!ids.includes("Resistance"));
  for (const t of ["Thermal", "Electric", "Freezing"]) assert.ok(ids.includes(`Resistance — ${t}`), t);
  assert.deepEqual(Engine.armorState(vestWith("Resistance", "Resistance")).worn.upgrades, ["Resistance", "Resistance"]);
});

test("P8a 7: each typed Resistance installs once", () => {
  const ch = subject({ bod: 6 });
  ch.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  assert.equal(Engine.addUpgrade(ch, 0, "Resistance — Electric").ok, true);
  assert.match(Engine.addUpgrade(ch, 0, "Resistance — Electric").why, /Already installed/);
  assert.equal(Engine.addUpgrade(ch, 0, "Resistance — Thermal").ok, true);
});

test("P8a 11: GM mode's encounter hit is unchanged but for the note", () => {
  const { t, e, id } = hitTable({ armor: JACKET });
  const r = Engine.resolveEncounterHit(t, e, id, shot({ damageType: "electric" }));
  eq([r.prot, r.res, r.absorbed, r.through], [3, 0, 3, 9]);
  assert.equal(r.notes.length, 0);
});

test("P8a: Freezing's note never shows, and the hit is total with the typed upgrades on junk armor", () => {
  const f = Engine.resolveHit(vestWith("Resistance — Freezing"), { damage: 12, damageType: "electric", protRoll: 2 });
  assert.deepEqual([f.halved, f.notes.length], [null, 0]);
  for (const [label, ch] of Object.entries(degenerates())) {
    ch.armor.push(null, 4, { custom: true, worn: true, upgrades: ["Resistance — Electric", "Resistance — Thermal", 7, { id: "Resistance — Electric" }] },
                  { id: "urban-tactics-vest", worn: true, upgrades: ["Resistance — Electric"] });
    for (const type of ["electric", "burning", "blade"]) for (const spell of [true, false]) for (const ap of [true, false])
      assert.doesNotThrow(() => Engine.resolveHit(ch, { damage: 9, damageType: type, ap, spell, protRoll: 2 }), `${label} ${type}`);
  }
});

// ── P8b: healing counts from 0 HP (Decision 220) ───────────────────────────
// A Professional-sized subject: BOD 6 is 6 Health Levels x 5 = 30 HP. "7 past zero" is damage 37.
const p8b = (damage, extra = {}) => { const ch = subject({ bod: 6 }); ch.trackers.damage = damage; Object.assign(ch.trackers, extra); return ch; };

test("P8b 2: a character not past zero heals as before", () => {
  const ch = p8b(12);
  const r = Engine.heal(ch, { kind: "natural", hp: 5 });
  assert.deepEqual([ch.trackers.damage, r.discarded, r.healed], [7, 0, 5]);
});

test("P8b 3: the overflow goes before a Massive level comes back", () => {
  const ch = p8b(32, { massiveLevels: 1 });                    // capacity 25, so 7 past zero
  const r = Engine.heal(ch, { kind: "focused", hp: 3, massive: 1 });
  assert.ok(r.ok);
  assert.deepEqual([ch.trackers.damage, ch.trackers.massiveLevels, Engine.hlState(ch).hpLeft], [22, 0, 8]);
  assert.deepEqual([r.discarded, r.healed, r.restored, r.before, r.after], [7, 3, 1, 32, 22]);
});

test("P8b 4: a heal that restores nothing wipes nothing", () => {
  const ch = p8b(37, { conditions: [{ id: "bleeding" }, { id: "injured", location: "left-arm" }] });
  const r = Engine.heal(ch, { kind: "focused", hp: 0, clear: [1] });
  assert.ok(r.ok);
  assert.equal(r.discarded, 0);
  assert.equal(ch.trackers.damage, 37);
  assert.deepEqual(ch.trackers.conditions.map(c => c.id), ["bleeding"]);
});

test("P8b 5: Withering past zero is wiped with the rest", () => {
  const ch = p8b(37, { witheringDamage: 35 });
  Engine.heal(ch, { kind: "natural", hp: 1 });
  assert.deepEqual([ch.trackers.damage, ch.trackers.witheringDamage], [29, 29]);
});

test("P8b 6: keeping damage past zero heals from the full total", () => {
  const ch = p8b(37);
  ch.houseRules.keepDamagePastZero = true;
  const r = Engine.heal(ch, { kind: "natural", hp: 1 });
  assert.deepEqual([ch.trackers.damage, Engine.hlState(ch).hpLeft, r.discarded, r.before, r.after], [36, 0, 0, 37, 36]);
  const s = p8b(37); s.houseRules.keepDamagePastZero = true;
  assert.equal(Engine.healStep(s, 5).discarded, 0);
  assert.equal(s.trackers.damage, 32);
});

test("P8b 7: a hit past zero still adds to the total", () => {
  const ch = p8b(37);
  // The torso: LOC is the head, which doubles now (Decision 236).
  const r = Engine.applyHit(ch, { damage: 4, damageType: "blunt", category: "regular", location: "torso" });
  assert.ok(r.ok, r.why);
  assert.equal(ch.trackers.damage, 41);
  assert.equal(Engine.hlState(ch).pastZero, 11);
});

test("P8b 9: Dying with nothing ticking is the check alone", () => {
  const ch = p8b(30, { conditions: [{ id: "dying", marks: 0 }] });
  const r = Engine.resolveReset(ch);
  assert.equal(r.marks, 0);
  assert.ok(r.prompts.dyingCheck);
});

test("P8b 10: GM mode's Reset asks the check beside the marks", () => {
  const { t, e } = encTable();
  const W = D.damageRules.whileDying;
  const a = addPc(t, e, "A", { order: 9 }), b = addPc(t, e, "B", { order: 8 });
  for (const id of [a, b]) Engine.participantAddCondition(t, e, id, { id: "dying" });
  Engine.participantAddCondition(t, e, a, { id: "bleeding" });
  assert.ok(Engine.startEncounter(t, e).ok);
  const [ra, rb] = Engine.resolveEncounterReset(t, e, {}).rows;
  assert.equal(ra.dying, W.resetCheck);
  assert.equal(ra.dyingMarks, 1);
  assert.equal(ra.dyingText, W.text);
  assert.equal(rb.dying, W.resetCheck);
  assert.equal(rb.dyingMarks, 0);
  assert.equal(rb.dyingText, null);
});

test("P8b 11: a GM's heal on a row past zero starts at 0 HP", () => {
  const { t, e, dez } = encTable();
  const npc = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id;       // BOD 6: 30 HP
  const pc = addPc(t, e, "Wren", { hp: 30, levels: 6 });
  for (const id of [npc, pc]) {
    rowOf(t, e, id).damage = 37;
    assert.equal(viewRow(t, e, id).health.pastZero, 7);
    assert.ok(Engine.participantDamage(t, e, id, -1).ok);
    assert.equal(rowOf(t, e, id).damage, 29);
    assert.equal(viewRow(t, e, id).health.left, 1);
    assert.equal(viewRow(t, e, id).health.pastZero, 0);
    // Not past zero: as before.
    rowOf(t, e, id).damage = 12;
    Engine.participantDamage(t, e, id, 4); Engine.participantDamage(t, e, id, -4);
    assert.equal(rowOf(t, e, id).damage, 12);
  }
});

test("P8b 12: house rules survive migrate and a hostile file", () => {
  assert.equal(Engine.newCharacter().houseRules.keepDamagePastZero, false);
  const old = Engine.newCharacter(); delete old.houseRules; old.meta.schemaVersion = "0.22";
  const m = Engine.migrate(old);
  assert.equal(m.meta.schemaVersion, "0.37");
  eq(m.houseRules, { keepDamagePastZero: false, training: false });
  for (const junk of ["yes", 1, [], null, "true", { keepDamagePastZero: "yes" }, { keepDamagePastZero: 1 }]) {
    const c = Engine.newCharacter(); c.houseRules = junk;
    const out = Engine.migrate(c);
    eq(out.houseRules, { keepDamagePastZero: false, training: false }, JSON.stringify(junk));
  }
  const on = Engine.newCharacter(); on.houseRules = { keepDamagePastZero: true, extra: 1 };
  eq(Engine.migrate(on).houseRules, { keepDamagePastZero: true, training: false }, "true round-trips, unknown keys drop");
  const fresh = Engine.newCharacter();
  eq(Engine.migrate(JSON.parse(JSON.stringify(fresh))).houseRules, fresh.houseRules);
});

// ── P9a: a mod's refusal says why, from data (Decision 221) ─────────────────
test("P9a 2: a refusal with no reason for that kind of weapon reads as before", () => {
  const opt = (ch, id) => Engine.weaponModOptions(ch, 0).options.find(o => o.id === id);
  const viper = armed("ads-lp9-viper"), sg = armed("sg88-siege-breaker");
  const scope = D.weaponModGlossary.find(m => m.id === "Scope"), silencer = D.weaponModGlossary.find(m => m.id === "Silencer");
  assert.match(opt(viper, "Scope").why, /^Doesn't fit ADS LP-9/, "an onlyFor refusal with no entry for handguns");
  assert.doesNotMatch(opt(viper, "Scope").why, /Shotgun/, "a handgun was told about shotguns");
  assert.equal(opt(sg, "Silencer").why, "Doesn't go on Shotguns.");
  withData(silencer, "refusalText", { shotguns: "Too loud." }, () => assert.equal(opt(sg, "Silencer").why, "Too loud.", "a notFor refusal ignored its refusalText"));
  withData(silencer, "refusalText", { handguns: "Not for this." }, () => assert.equal(opt(sg, "Silencer").why, "Doesn't go on Shotguns.", "another category's reason was used"));
  for (const junk of ["x", [], null, 7, { shotguns: 5 }, { shotguns: "" }, { shotguns: null }, { shotguns: ["x"] }])
    withData(scope, "refusalText", junk, () => assert.equal(opt(sg, "Scope").why, `Doesn't fit ${Engine.weaponLine(sg, 0).name}.`, `junk ${JSON.stringify(junk)} wasn't ignored`));
  withData(scope, "refusalText", { constructor: "x", toString: "y" }, () => assert.match(opt(sg, "Scope").why, /^Doesn't fit/, "an inherited key was read"));
});

test("P9a 3: Anti-Materiel and Reach read as rules, with no note", () => {
  // Deighton's rulings (2026-10-10, Q9, Q10).
  for (const id of ["Anti-Materiel", "Reach"]) {
    const g = D.weaponTagGlossary.find(t => t.id === id);
    assert.ok(!g.flagged && !g.flagNote && !g.playerNote, `${id} is still flagged`);
    assert.equal(Engine.glossary(id).note, null);
  }
  assert.match(Engine.glossary("Anti-Materiel").text, /vehicle armor/i);
  assert.doesNotMatch(Engine.glossary("Reach").text + Engine.glossary("Anti-Materiel").text, /yet|isn't written/);
});

test("P9a 7: a Magical being says what it is in its own words", () => {
  const ch = writtenIn({ cls: "magical-being" });
  const warns = () => Engine.validate("archetype", ch).filter(i => i.level === "warn").map(i => i.msg);
  assert.ok(warns().some(w => /Say what Magical being means for you/.test(w)), `no warning: ${JSON.stringify(warns())}`);
  ch.archetypeChoices.writeIn.classificationText = "Fae";
  assert.ok(!warns().some(w => /Say what/.test(w)), "warned with the words given");
});

// ── P17: the Vampire's Major Milestones (Decision 223, schema 0.25) ────────
const vMaj = (bl = "strigoi", { pl = "heroic" } = {}) => { const c = vampire(bl, { pl }); for (const id of Object.keys(c.stats)) c.stats[id].base = 6; c.progression.milestonePoints = 100; return c; };
const vTake = (ch, ...ids) => { ids.forEach(id => ch.progression.milestones.major.push({ id, date: "2026-10-15" })); return ch; };
const vThirst = ch => Engine.feedView(ch, Engine.archPanels(ch).find(p => p.type === "feed"));
const heldIds = ch => Engine.archetypePowers(ch).map(p => p.id);
const learnIds = ch => Engine.powerRanks(ch).filter(p => p.learn).map(p => p.id);
const UPYR = () => VAD().powers.filter(p => p.origin === "upyr").map(p => p.id);
const clone17 = ch => JSON.parse(JSON.stringify(ch));

test("P17 3: Blood Feast and Blood Alchemist change the Thirst", () => {
  const ch = vMaj();
  const k = (c, id) => vThirst(c).kinds.find(x => x.id === id);
  assert.deepEqual([k(ch, "fresh").perHL, k(ch, "stored").upTo], [3, 8], "the baseline moved");
  ch.trackers.sfr.spent = 17;   // empty, so a feeding has room
  vTake(ch, "blood-feast");
  assert.equal(k(ch, "fresh").perHL, 4);
  assert.equal(k(ch, "stored").perHL, 2, "Blood Feast changed the stored blood too");
  assert.equal(Engine.feedGain(ch, "thirst", "fresh", 2).gain, 8, "feedGain didn't follow the Thirst");
  vTake(ch, "reservoir", "blood-alchemist");
  assert.equal(k(ch, "stored").upTo, 17, "stored blood still stops at half");
  assert.equal(k(ch, "stored").perHL, 2, "Blood Alchemist is still 2 SFR per HL");
  assert.equal(Engine.feedGain(ch, "thirst", "stored", 20).gain, 17);
  same(k(ch, "fresh").by, ["Blood Feast"]);
  same(k(ch, "stored").by, ["Blood Alchemist"]);
  const twice = vTake(vMaj(), "blood-feast", "blood-feast");
  assert.equal(k(twice, "fresh").perHL, 4, "a Major listed twice counted twice");
  same(k(vMaj(), "fresh").by, [], "nothing changed it and it says something did");
});

test("P17 4: Wither Ward halves Withering through a hit, never below 1", () => {
  const hit = (ch, damage, category, extra) => Engine.resolveHit(ch, Object.assign({ damage, damageType: "blade", category }, extra));
  const ward = vTake(vMaj(), "wither-ward");
  const r = hit(ward, 7, "withering");
  same([r.through, r.patch.witheringDamage, r.patch.damage], [3, 3, 3]);
  same(r.witherHalved, { by: "Wither Ward", from: 7, to: 3 });
  const one = hit(ward, 1, "withering");
  same([one.through, one.witherHalved.to], [1, 1], "a point of Withering went to nothing");
  assert.equal(hit(ward, 0, "withering").through, 0, "nothing through became 1");
  assert.equal(hit(ward, 0, "withering").witherHalved, null);
  const reg = hit(ward, 7, "regular");
  same([reg.through, reg.witherHalved], [7, null], "Wither Ward halved Regular damage");
  assert.equal(hit(vMaj(), 7, "withering").through, 7);
  assert.equal(hit(vMaj(), 7, "withering").witherHalved, null);
  assert.equal(hit(ward, 7, "massive").witherHalved, null);
  // Last: after Natural Armor. Iron Hide at rank 1 is Natural Armor 2: 12 goes to 10, and half of that is 5 (halving first would give 6 - 2 = 4).
  const skin = (c) => { c.archetypeChoices.basePowers = { "iron-hide": 1 }; return c; };
  const withNat = hit(vTake(skin(vMaj("upyr")), "wither-ward"), 12, "withering", { natural: ["iron-hide"] });
  const plain = hit(skin(vMaj("upyr")), 12, "withering", { natural: ["iron-hide"] });
  same([plain.through, withNat.through, withNat.witherHalved.from], [10, 5, 10], "Wither Ward halved before Natural Armor");
});

test("P17 5: Pure Blooded and Splice bar each other, and Pure Blooded bars a second Bloodline", () => {
  const pre = (ch, id) => Engine.majorPrereqs(ch, Engine.majorById(ch, id));
  const pb = vTake(vMaj(), "pure-blooded");
  same(pre(pb, "splice").unmet, ["Can't be taken with Pure Blooded"]);
  assert.equal(Engine.takeMilestone(pb, "major", "splice").ok, false);
  const g = Engine.gainSpecialization(pb, "upyr");
  same([g.ok, g.why], [false, "Pure Blooded bars it."]);
  same(Engine.gainedSpecializations(pb), []);
  const sp = vTake(vMaj(), "splice");
  same(pre(sp, "pure-blooded").unmet, ["Can't be taken with Splice"]);
  assert.ok(Engine.gainSpecialization(sp, "upyr").ok, "Splice barred opening a Bloodline");
  // A Bloodline opened bars Pure Blooded; holding Cursed Evolution (every Vampire does) never does.
  const clean = vMaj();
  assert.equal(pre(clean, "pure-blooded").ok, true, "holding Cursed Evolution barred Pure Blooded");
  assert.ok(Engine.gainSpecialization(clean, "upyr").ok);
  same(pre(clean, "pure-blooded").unmet, ["Can't be taken once another Bloodline is open"]);
  assert.equal(Engine.takeMilestone(clean, "major", "pure-blooded").ok, false);
  assert.equal(Engine.takeMilestone(vMaj(), "major", "pure-blooded").ok, true);
});

test("P17 6: Splice holds one power of another Bloodline at rank 1, and IP raises it", () => {
  const ch = vMaj();
  const before = JSON.stringify(ch);
  for (const [pick, why] of [[undefined, "no pick"], [{}, "empty pick"], [{ power: "shadow-play" }, "a power of the Bloodline it already has"],
    [{ power: "bestial-blessings" }, "an Innate power"], [{ power: "no-such-power" }, "an unknown id"], [{ power: 7 }, "a number"], [{ power: { id: "x" } }, "an object"]]) {
    assert.equal(Engine.takeMajorChoice(ch, "splice", pick).ok, false, why);
    assert.equal(JSON.stringify(ch), before, `${why} changed the character`);
  }
  assert.equal(Engine.takeMajorChoice(ch, "splice", { power: "shadow-play" }).why, "Choose a power of another Bloodline.");
  assert.equal(Engine.takeMilestone(ch, "major", "splice").ok, false, "takeMilestone took Splice without asking");
  assert.equal(Engine.takeMajorChoice(ch, "blood-conditioning", { power: "iron-hide" }).ok, false, "a Major with no choice took a pick");
  const locked = vMaj(); locked.progression.milestonePoints = 0;
  assert.equal(Engine.takeMajorChoice(locked, "splice", { power: "iron-hide" }).ok, false, "no Major unlocked, and it took one");
  const r = Engine.takeMajorChoice(ch, "splice", { power: "iron-hide" });
  same([r.ok, r.power.id, r.power.name], [true, "iron-hide", "Iron Hide"]);
  same(ch.progression.milestones.major.map(m => [m.id, m.power]), [["splice", "iron-hide"]]);
  const p = Engine.archetypePowers(ch).find(x => x.id === "iron-hide");
  same([p.rank, p.start, p.ipe], [1, 1, 0]);
  assert.equal(learnIds(ch).includes("iron-hide"), false, "a held power is listed under Learn a new power");
  ch.progression.ip.log.push({ date: "2026-10-15", kind: "grant", amount: 500, note: "t" });
  const c = Engine.ipCost(ch, "power", "iron-hide");
  same([c.ok, c.cost, c.from, c.to], [true, 20, 1, 2], "IP raises it at rank x 20");
  assert.ok(Engine.spendIP(ch, "power", "iron-hide").ok);
  assert.equal(Engine.archetypePowers(ch).find(x => x.id === "iron-hide").rank, 2);
  // Taking it away leaves the IP spent and the power unheld; taking it again holds it at its old rank.
  Engine.untakeMilestone(ch, "major", 0);
  assert.equal(heldIds(ch).includes("iron-hide"), false, "an untaken Splice still holds its power");
  assert.equal(ch.progression.powerIpe["iron-hide"], 1, "removing Splice wrote into the IP ledger");
  assert.equal(Engine.takeMajorChoice(ch, "splice", { power: "iron-hide" }).ok, true);
  assert.equal(Engine.archetypePowers(ch).find(x => x.id === "iron-hide").rank, 2);
  // Base Powers never see it.
  assert.equal(Engine.powerPool(ch).some(x => x.id === "iron-hide"), false, "powerPool grew");
  assert.equal(Engine.basePowerState(ch).rows.some(x => x.id === "iron-hide"), false);
  // Every other power held: the chooser has nothing to offer, and a pick refuses, saying so. (A Strigoi with Upyr opened and
  // Draugur's powers out of the data is the case the real data can't reach.)
  const all = vMaj();
  all.progression.specializationsGained = ["upyr"];
  for (const id of UPYR()) all.progression.powerIpe[id] = 1;
  withData(VAD(), "powers", VAD().powers.filter(x => x.origin !== "draugur"), () => {
    const none = Engine.majorChoice(all, "splice");
    same([none.ok, none.open, none.none], [true, 0, "You hold every power of the other Bloodlines."]);
    const held = Engine.takeMajorChoice(all, "splice", { power: "iron-hide" });
    same([held.ok, held.why], [false, "You hold that already."]);
    assert.equal(JSON.stringify(all.progression.milestones.major), "[]");
  });
});

test("P17 7: Cursed Evolution opens one other Bloodline, whose powers are learned at the New Power price", () => {
  const ch = vMaj();
  same(learnIds(ch).filter(id => UPYR().includes(id)), [], "Upyr's powers were listed before it was opened");
  const op = Engine.specializationOpening(ch);
  same([op.allowed, op.used, op.barredBy, op.options.map(o => o.id)], [1, 0, null, ["upyr", "draugur"]]);
  const r = Engine.gainSpecialization(ch, "upyr");
  same([r.ok, r.name], [true, "Upyr"]);
  same(ch.progression.specializationsGained, ["upyr"]);
  same(learnIds(ch).filter(id => UPYR().includes(id)), UPYR(), "Upyr's six aren't all listed at rank 0");
  assert.equal(Engine.ipCost(ch, "power", UPYR()[0]).cost, 40, "the New Power price");
  assert.equal(Engine.powerRanks(ch).find(p => p.id === UPYR()[0]).rank, 0);
  ch.progression.ip.log.push({ date: "2026-10-15", kind: "grant", amount: 100, note: "t" });
  assert.ok(Engine.spendIP(ch, "power", UPYR()[0]).ok);
  assert.equal(Engine.archetypePowers(ch).find(p => p.id === UPYR()[0]).rank, 1);
  // One, and not the Bloodline it was made with.
  const again = Engine.gainSpecialization(ch, "draugur");
  same([again.ok, again.why], [false, "You've opened as many as you can."]);
  const fresh = vMaj();
  const self = Engine.gainSpecialization(fresh, "strigoi");
  same([self.ok, self.why], [false, "Choose another Bloodline."]);
  assert.equal(Engine.gainSpecialization(fresh, "no-such").ok, false);
  same(fresh.progression.specializationsGained, []);
  // Base Powers and powerPool still see only the Bloodline it was made with.
  same([...new Set(Engine.basePowerState(ch).rows.map(r => r.origin))], ["strigoi"]);
  assert.equal(Engine.powerPool(ch).some(p => p.origin === "upyr"), false, "a gained Bloodline is in powerPool");
  // Nothing to do: every option opened leaves nothing to press; a sheet with nothing that opens one refuses.
  same(Engine.specializationOpening(ch).options, [], "a full set of opened Bloodlines still offers one");
  const arc = subject();
  const nothing = Engine.gainSpecialization(arc, "upyr");
  same([nothing.ok, nothing.why], [false, "Nothing you hold opens another."]);
  same(Engine.specializationOpening(arc).options, []);
});

test("P17 8: a gained Bloodline doesn't count for a Bloodline's Majors", () => {
  const ch = vMaj();
  assert.ok(Engine.gainSpecialization(ch, "upyr").ok);
  const offered = () => Engine.majorOffered(ch).map(m => m.id);
  assert.equal(offered().includes("breath-of-winter"), false, "Upyr's Major was offered to a Strigoi who opened Upyr");
  assert.equal(offered().includes("stolen-face"), true);
  assert.equal(Engine.takeMilestone(ch, "major", "breath-of-winter").ok, false);
  same(Engine.specializationIds(ch), ["strigoi"]);
});

test("P17 9: the Major's power and the gained Bloodlines survive migrate and a hostile file", () => {
  same(Engine.newCharacter().progression.specializationsGained, []);
  assert.equal(Engine.migrate({}).meta.schemaVersion, "0.37");
  const ch = vMaj();
  Engine.takeMajorChoice(ch, "splice", { power: "iron-hide" });
  Engine.gainSpecialization(ch, "draugur");
  const round = Engine.migrate(clone17(ch));
  eq(round.progression, ch.progression);
  assert.equal(round.meta.schemaVersion, "0.37");
  const junk = clone17(ch);
  junk.progression.milestones.major = [{ id: "splice", power: 7 }, { id: "x", power: { a: 1 } }, { id: "y", power: "" }, { id: "z", power: "<b>x</b>" }];
  junk.progression.specializationsGained = [1, {}, null, "upyr", "upyr", "strigoi", "no-such", "<img src=x>"];
  const m = Engine.migrate(junk);
  same(m.progression.milestones.major.map(x => x.power === undefined ? "none" : x.power), ["none", "none", "none", "<b>x</b>"], "a junk power survived migrate");
  assert.ok(m.progression.specializationsGained.every(x => typeof x === "string"));
  for (const bad of ["upyr", 7, { upyr: 1 }, null]) {
    const h = clone17(ch); h.progression.specializationsGained = bad;
    assert.ok(Array.isArray(Engine.migrate(h).progression.specializationsGained), `${JSON.stringify(bad)} stayed`);
  }
  // Readers keep only this archetype's other options, up to what the held powers open.
  same(Engine.gainedSpecializations(m), ["upyr"], "the made-with, an unknown id or a duplicate counted");
  const two = vMaj(); two.progression.specializationsGained = ["upyr", "draugur"];
  same(Engine.gainedSpecializations(two), ["upyr"], "more opened than the powers allow");
  const bad2 = vMaj(); bad2.progression.milestones.major = [{ id: "splice", power: "bestial-blessings" }, { id: "splice", power: "no-such" }, { id: "splice" }, { id: "splice", power: 7 }];
  same(heldIds(bad2), heldIds(vMaj()), "a junk Splice held something");
});

test("P17 (totality): the new readers and writers never throw on a hostile Vampire", () => {
  const cases = {
    "junk power": (() => { const c = vMaj(); c.progression.milestones.major = [{ id: "splice", power: 7 }, { id: "splice", power: { a: 1 } }, { id: "splice", power: "__proto__" }]; return c; })(),
    "junk gained": (() => { const c = vMaj(); c.progression.specializationsGained = "upyr"; return c; })(),
    "junk gained 2": (() => { const c = vMaj(); c.progression.specializationsGained = [1, {}, null, "constructor", "strigoi"]; return c; })(),
    "no archetype": Engine.migrate({}),
    "arcanist": subject(),
  };
  for (const [label, ch] of Object.entries(cases)) {
    for (const f of ["archetypePowers", "powerRanks", "archetypeContent", "gainedSpecializations", "specializationOpening", "grants", "majorOffered", "milestoneState"])
      assert.doesNotThrow(() => Engine[f](ch), `${f}(${label})`);
    for (const id of ["splice", "pure-blooded", "no-such", "", null, 7]) {
      assert.doesNotThrow(() => Engine.majorChoice(ch, id), `majorChoice(${label}, ${id})`);
      for (const pick of [undefined, null, 7, "x", {}, { power: null }, { power: [] }, { power: "iron-hide" }, { power: "__proto__" }])
        assert.doesNotThrow(() => Engine.takeMajorChoice(clone17(ch), id, pick), `takeMajorChoice(${label}, ${id}, ${JSON.stringify(pick)})`);
    }
    for (const id of ["upyr", "strigoi", null, 7, {}, [], "__proto__", ""])
      assert.doesNotThrow(() => Engine.gainSpecialization(clone17(ch), id), `gainSpecialization(${label}, ${JSON.stringify(id)})`);
  }
});

// ── P10: holding a spell (W87, Deighton's ruling Q17–Q19 of 2026-10-10) ─────────────────────────
// An Arcanist with Evocation at `rank` and the given book spells in the Grimoire.
function holder(rank, ids = ["fog-shroud"]) {
  const ch = subject();
  const base = Engine.disciplineRanks(ch).find(d => d.id === "evocation").rank;
  ch.archetypeChoices.disciplines = { evocation: rank - base };
  ch.panelData.grimoire = ids.map(spellId => ({ spellId, stage: "known", notes: "" }));
  return ch;
}
const jsonOf = x => JSON.parse(JSON.stringify(x));
const shotAt = (damage) => ({ damage, damageType: "ballistic", category: "regular", location: "torso" });

test("P10 3: only a Concentration spell can be held, and the tag and duration agree", () => {
  const ch = holder(3, ["fog-shroud", "zap"]);
  const no = Engine.holdSpell(ch, "zap");
  same([no.ok, no.why], [false, "Zap isn't held; it's cast and released."]);
  same(Engine.holdSpell(ch, "glasswalk").why, "That spell isn't in your Grimoire.");
  same(Engine.holdSpell(ch, "no-such-spell").why, "That spell isn't in your Grimoire.");
  same(ch.trackers.heldSpells, [], "a refusal still wrote");
  assert.ok(Engine.holdSpell(ch, "fog-shroud").ok);
  same(Engine.holdSpell(ch, "fog-shroud").why, "You're holding that already.");
  same(ch.trackers.heldSpells, ["fog-shroud"]);
  const untagged = D.spells.filter(s => s.duration === "Concentration" && !(s.tags || []).includes(D.spellcraftRules.concentration.tag)).map(s => s.id);
  same(untagged, [], "a spell the book gives Duration: Concentration lacks the tag");
  for (const id of ["veil-of-shadows", "dread-pulse"]) assert.ok(D.spells.find(s => s.id === id).tags.includes("Concentration"), id);
});

test("P10 4: Beyond your pool reads the dice left", () => {
  const ch = holder(3, ["fog-shroud", "wind-walker", "blazing-fury"]);
  const th2 = () => Engine.grimoire(ch).lines.find(l => l.id === "blazing-fury").beyondPool;
  assert.equal(th2(), false, "TH 2 inside Evocation 3");
  Engine.holdSpell(ch, "fog-shroud"); Engine.holdSpell(ch, "wind-walker");
  const pool = Engine.grimoire(ch).pool;
  same([pool.rank, pool.held, pool.rolls], [3, 2, 1]);
  assert.equal(th2(), true, "a TH 2 spell is beyond the one die left");
  Engine.releaseSpell(ch, "wind-walker");
  assert.equal(th2(), false, "letting one go gave the die back");
});

test("P10 5: Let go releases, and removing a held spell releases it (asserted on the saved array)", () => {
  const ch = holder(3, ["fog-shroud", "wind-walker"]);
  Engine.holdSpell(ch, "fog-shroud"); Engine.holdSpell(ch, "wind-walker");
  const r = Engine.releaseSpell(ch, "fog-shroud");
  same([r.ok, ch.trackers.heldSpells], [true, ["wind-walker"]]);
  same(Engine.releaseSpell(ch, "fog-shroud").why, "You aren't holding that.");
  const idx = ch.panelData.grimoire.findIndex(r => r.spellId === "wind-walker");
  assert.ok(Engine.removeGrimoireRow(ch, idx).ok);
  same(ch.trackers.heldSpells, [], "the saved list kept a dead id");
  Engine.addSpell(ch, "wind-walker");
  same(Engine.heldSpells(ch).held, [], "adding the spell back resurrected the hold");
  Engine.holdSpell(ch, "fog-shroud");
  Engine.removeGrimoireRow(ch, ch.panelData.grimoire.findIndex(r => r.spellId === "wind-walker"));
  same(ch.trackers.heldSpells, ["fog-shroud"], "removing another spell touched this hold");
});

test("P10 6: past the cap reads as not held, and nothing is deleted", () => {
  const ch = holder(2, ["fog-shroud", "wind-walker", "blazing-fury"]);
  ch.trackers.heldSpells = ["fog-shroud", "wind-walker", "blazing-fury"];
  let h = Engine.heldSpells(ch);
  same([h.held.map(x => x.id), h.over.map(x => x.id), h.dice, h.cap, h.capName], [["fog-shroud", "wind-walker"], ["blazing-fury"], 2, 2, "Evocation"]);
  ch.archetypeChoices.disciplines.evocation -= 1;                    // an Admin edit: Evocation 1
  h = Engine.heldSpells(ch);
  same([h.held.map(x => x.id), h.over.map(x => x.id), h.dice, h.cap], [["fog-shroud"], ["wind-walker", "blazing-fury"], 1, 1]);
  same(ch.trackers.heldSpells, ["fog-shroud", "wind-walker", "blazing-fury"], "a reader deleted a hold");
  same(Engine.castingPool(ch).rolls, 0);
  assert.ok(Engine.releaseSpell(ch, "blazing-fury").ok, "an over hold can't be let go");
  same(ch.trackers.heldSpells, ["fog-shroud", "wind-walker"]);
});

test("P10 7: a hit that gets through prompts the WILL check while holding, and releases nothing (Q19)", () => {
  const ch = holder(3, ["fog-shroud"]);
  Engine.holdSpell(ch, "fog-shroud");
  const r = Engine.resolveHit(ch, shotAt(5));
  assert.ok(r.ok && r.tookDamage);
  same(r.prompts.concentration.spells.map(s => s.id), ["fog-shroud"]);
  assert.equal(r.prompts.concentration.text, D.spellcraftRules.concentration.checkText);
  Engine.applyHit(ch, shotAt(5));
  same(ch.trackers.heldSpells, ["fog-shroud"], "applying the hit let go of the spell");
  assert.ok(Engine.resolveHit(ch, shotAt(500)).ok);
  Engine.applyHit(ch, shotAt(500));
  same(ch.trackers.heldSpells, ["fog-shroud"], "going down dropped the hold on its own");
  const none = Engine.resolveHit(holder(3, ["fog-shroud"]), shotAt(5));
  assert.equal(none.prompts.concentration, null, "nothing held, yet a prompt");
  const zero = Engine.resolveHit(ch, shotAt(0));
  assert.equal(zero.prompts.concentration, null, "nothing got through, yet a prompt");
});

test("P10 7b: Turn Reset damage that ticks prompts the check too", () => {
  const ch = holder(3, ["fog-shroud"]);
  Engine.holdSpell(ch, "fog-shroud");
  assert.ok(Engine.addCondition(ch, { id: "burning" }).ok);
  const tick = Engine.resolveReset(ch, { sources: { 0: 2 } });
  assert.ok(tick.ok, tick.why);
  same(tick.prompts.concentration.spells.map(s => s.id), ["fog-shroud"]);
  const out = Engine.resolveReset(ch, { sources: { 0: 0 } });
  assert.equal(out.prompts.concentration, null, "no damage ticked, yet a prompt");
  Engine.applyReset(ch, { sources: { 0: 2 } }, {});
  same(ch.trackers.heldSpells, ["fog-shroud"], "a Reset let go of the spell");
});

test("P10 8: holds survive migrate and a hostile file (asserted on the migrated array)", () => {
  same(Engine.newCharacter().trackers.heldSpells, []);
  const junk = Engine.migrate({ identity: { archetype: "arcanist" }, trackers: { heldSpells: [1, {}, null, "fog-shroud", "fog-shroud", "__proto__", ["x"], "y".repeat(500)] } });
  same(junk.trackers.heldSpells.slice(0, 2), ["fog-shroud", "__proto__"], "a non-string or a duplicate stayed");
  assert.ok(junk.trackers.heldSpells.every(x => typeof x === "string" && x.length <= 120));
  same(Engine.heldSpells(junk).held, [], "an id that isn't in the Grimoire counted as held");
  for (const bad of ["fog-shroud", 7, {}, null, true]) same(Engine.migrate({ trackers: { heldSpells: bad } }).trackers.heldSpells, [], `${JSON.stringify(bad)} stayed`);
  same(Engine.migrate({ trackers: { heldSpells: Array.from({ length: 50 }, (_, i) => `s${i}`) } }).trackers.heldSpells.length, 20);
  const ok = holder(3, ["fog-shroud"]); Engine.holdSpell(ok, "fog-shroud");
  same(Engine.migrate(jsonOf(ok)).trackers.heldSpells, ["fog-shroud"], "a round trip lost the hold");
  same(Engine.migrate(jsonOf(Engine.migrate(jsonOf(ok)))), Engine.migrate(jsonOf(ok)));
});

test("P10 (totality): the readers and writers never throw on junk holds", () => {
  const withJunk = v => { const c = holder(3); c.trackers.heldSpells = v; return c; };
  const cases = {
    "string": withJunk("fog-shroud"),
    "junk entries": withJunk([1, {}, null, "no-such", "zap", "__proto__", "fog-shroud", "fog-shroud"]),
    "no grimoire": Engine.migrate({}),
    "null": null,
  };
  for (const [label, ch] of Object.entries(cases)) {
    for (const f of ch ? ["heldSpells", "castingPool", "grimoire"] : ["heldSpells"]) assert.doesNotThrow(() => Engine[f](ch), `${f}(${label})`);
    for (const id of ["fog-shroud", "zap", "__proto__", "", null, 7, {}, []]) {
      assert.doesNotThrow(() => Engine.holdSpell(jsonOf(ch), id), `holdSpell(${label}, ${JSON.stringify(id)})`);
      assert.doesNotThrow(() => Engine.releaseSpell(jsonOf(ch), id), `releaseSpell(${label}, ${JSON.stringify(id)})`);
    }
  }
  same(Engine.heldSpells(cases["junk entries"]).held.map(x => x.id), ["fog-shroud"]);
  same(Engine.heldSpells(Engine.migrate({ identity: { archetype: "professional" } })), { held: [], over: [], dice: 0, cap: 0, capName: "" });
});

test("P10 (mutant 3): the cap reads the discipline the data names", () => {
  const ch = holder(3, ["fog-shroud", "wind-walker"]);
  const R = D.spellcraftRules.concentration, was = R.capDiscipline;
  try {
    R.capDiscipline = "enchantment";
    const enchant = Engine.disciplineRanks(ch).find(d => d.id === "enchantment").rank;
    assert.notEqual(enchant, 3, "the case needs Enchantment to differ from Evocation");
    assert.equal(Engine.heldSpells(ch).cap, enchant);
  } finally { R.capDiscipline = was; }
});

test("P10 12: at the cap no dice are left, no spell is marked Beyond your pool, and two holds read the plural check", () => {
  const ch = holder(2, ["fog-shroud", "wind-walker", "zap"]);
  Engine.holdSpell(ch, "fog-shroud"); Engine.holdSpell(ch, "wind-walker");
  const g = Engine.grimoire(ch);
  same([g.pool.rolls, g.pool.held], [0, 2], "the case needs the cap to leave nothing");
  same(g.lines.map(l => l.beyondPool), [false, false, false], "a line was marked Beyond your pool with no dice to roll");
  const r = Engine.resolveHit(ch, shotAt(5));
  same(r.prompts.concentration.spells.map(s => s.id), ["fog-shroud", "wind-walker"]);
  assert.equal(r.prompts.concentration.text, D.spellcraftRules.concentration.eachCheckText);
  assert.match(r.prompts.concentration.text, /keeps each one/);
});

// ── P11: SFR spent this round, a Custom pool's max, and movement (W97, W54, W98) ─────────────

function rou11() {
  const ch = vampire("strigoi", { pl: "street" });
  const s = Engine.sfr(ch);
  assert.equal(s.rou, 4, "the case needs Street Level's RoU of 4");
  return ch;
}
const sfrTurn = ch => ch.trackers.sfr.turn;

test("P11 3: a round's spend is counted, and only spending counts", () => {
  const ch = rou11();
  Engine.adjustPanelTracker(ch, "sfr", 3);
  same([sfrTurn(ch), ch.trackers.sfr.spent], [3, 3]);
  Engine.adjustPanelTracker(ch, "sfr", -1);
  same([sfrTurn(ch), ch.trackers.sfr.spent], [2, 2]);
  Engine.adjustPanelTracker(ch, "sfr", -5);
  same([sfrTurn(ch), ch.trackers.sfr.spent], [0, 0]);
  // A correction takes back from the round first, never below 0 (PQ3): spent from before the round stays spent.
  ch.trackers.sfr.spent = 6; ch.trackers.sfr.turn = 0;
  Engine.adjustPanelTracker(ch, "sfr", 2); Engine.adjustPanelTracker(ch, "sfr", -3);
  same([sfrTurn(ch), ch.trackers.sfr.spent], [0, 5]);
  // A Werewolf's pool counts the same way (Rate of Use is a turnCap on both).
  const w = werewolf("trueborn");
  Engine.adjustPanelTracker(w, "sfr", 2);
  same([w.trackers.sfr.turn, w.trackers.sfr.spent], [2, 2]);
});

test("P11 4: Feeding and the Thirst move the pool, never the round", () => {
  const ch = rou11();
  Engine.adjustPanelTracker(ch, "sfr", 2);
  same(sfrTurn(ch), 2);
  assert.ok(Engine.goUnfed(ch, "thirst").ok);
  assert.ok(ch.trackers.sfr.spent > 2, "a day unfed didn't take SFR");
  same(sfrTurn(ch), 2, "A day unfed counted as channelling");
  const before = ch.trackers.sfr.spent;
  assert.ok(Engine.feed(ch, "thirst", "fresh", 1).ok);
  assert.ok(ch.trackers.sfr.spent < before, "Feeding gave nothing back");
  same(sfrTurn(ch), 2, "Feeding changed the round's count");
  assert.ok(Engine.goUnrested(ch, "thirst").ok);
  same(sfrTurn(ch), 2, "A day without rest counted as channelling");
});

test("P11 5: at RoU and past it the count says so, and the spend still lands (warn, never block: PQ1)", () => {
  const ch = rou11();
  const p = () => Engine.panelTracker(ch, Engine.archPanels(ch).find(x => x.id === "sfr"));
  Engine.adjustPanelTracker(ch, "sfr", 4);
  same(p().turn, { spent: 4, cap: 4, at: true, past: 0 });
  Engine.adjustPanelTracker(ch, "sfr", 2);
  same(p().turn, { spent: 6, cap: 4, at: false, past: 2 });
  same(ch.trackers.sfr.spent, 6, "the +1 past the cap was refused");
});

test("P11 6: Turn Reset clears the round, and can be applied for that alone", () => {
  const ch = rou11();
  assert.equal(Engine.resolveReset(ch, {}).hasEffect, false, "an idle Reset became pressable");
  Engine.adjustPanelTracker(ch, "sfr", 3);
  const r = Engine.resolveReset(ch, {});
  assert.equal(r.hasEffect, true);
  same(r.turnSpend.map(t => [t.title, t.spent]), [["SFR", 3]]);
  assert.ok(Engine.applyReset(ch, {}, {}).ok);
  same([sfrTurn(ch), ch.trackers.sfr.spent], [0, 3]);
  assert.equal(Engine.resolveReset(ch, {}).hasEffect, false);
  same(Engine.resolveReset(subject(), {}).turnSpend, []);
});

test("P11 7: a Custom pool's max is read by the engine, and it has no Rate of Use", () => {
  const ch = writtenIn({ mechanics: ["sfr"] });
  const panel = () => Engine.archPanels(ch).find(x => x.id === "sfr");
  assert.equal(Engine.sfr(ch), null, "a pool with no max answered");
  assert.equal(Engine.panelMax(ch, panel()), null);
  ch.trackers.panel = { sfr: { value: 0, max: 12 } };
  ch.trackers.sfr.spent = 5;
  same(Engine.sfr(ch), { value: 12, rou: null, formula: "", setBy: "player", byHand: { sfrMax: 0, rou: 0 } });
  const t = Engine.panelTracker(ch, panel());
  same([t.max, t.shown, t.turn], [12, 7, null]);
  Engine.adjustPanelTracker(ch, "sfr", 2);
  same(sfrTurn(ch), 0, "a Custom pool counted a round it has no Rate of Use for");
  // A Vampire's is unchanged.
  same(Engine.sfr(rou11()).rou, 4);
  // A max that isn't a number reads as none.
  ch.trackers.panel.sfr.max = "<b>12</b>";
  assert.equal(Engine.sfr(ch), null);
});

test("P11 8: the round's count survives migrate and a hostile file", () => {
  assert.equal(Engine.newCharacter().trackers.sfr.turn, 0);
  assert.equal(Engine.newCharacter().meta.schemaVersion, "0.37");
  for (const [label, sfrVal] of [["a string", "x"], ["turn text", { spent: 2, turn: "x" }], ["negative", { turn: -3 }], ["null", null], ["fraction", { turn: 2.7 }], ["infinite", { turn: 1e999 }]]) {
    const m = Engine.migrate({ identity: { archetype: "vampire" }, trackers: { sfr: sfrVal } });
    assert.equal(typeof m.trackers.sfr.turn, "number", label);
    assert.ok(Number.isInteger(m.trackers.sfr.turn) && m.trackers.sfr.turn >= 0, `${label}: turn is ${m.trackers.sfr.turn}`);
    same(m.meta.schemaVersion, "0.37");
  }
  same(Engine.migrate({ trackers: { sfr: { turn: -3 } } }).trackers.sfr.turn, 0);
  const ch = rou11(); Engine.adjustPanelTracker(ch, "sfr", 3);
  same(Engine.migrate(JSON.parse(JSON.stringify(ch))).trackers.sfr, { spent: 3, turn: 3 });
});

test("P11 9: movement reads the live MOB and names a Condition that changes it", () => {
  const ch = werewolf("trueborn", { base: 5 });
  same(Engine.movement(ch).paces.map(p => [p.id, p.value]), [["walk", 5], ["run", 15], ["sprint", 30]]);
  assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok);
  const m = Engine.movement(ch);
  same([m.mob, m.paces.find(p => p.id === "run").value, m.jump.value], [7, 21, 10], "the form's +2 MOB wasn't counted");
  Engine.addCondition(ch, { id: "prone" });
  const p = Engine.movement(ch);
  same(p.conditions.map(c => c.name), ["Prone"]);
  same(p.paces.map(x => x.value), m.paces.map(x => x.value), "a Condition changed the numbers: it is named, not computed");
  // MOB 0 (an Admin edit) and a junk character: zeros, no throw, never negative.
  const z = subject(); z.stats.MOB.base = 0;
  const zm = Engine.movement(z);
  assert.ok(zm.paces.every(x => x.value >= 0) && zm.jump.value >= 0);
  same(Engine.movement(Engine.migrate({})).paces.map(x => typeof x.value), ["number", "number", "number"]);
});

test("P11: the SFR round and MOB 0 read without throwing, and a junk delta changes nothing", () => {
  const ch = rou11();
  for (const d of [NaN, "x", null, undefined, Infinity, {}, [], 1.5]) {
    assert.doesNotThrow(() => Engine.adjustPanelTracker(ch, "sfr", d));
    assert.ok(Number.isInteger(ch.trackers.sfr.turn) && ch.trackers.sfr.turn >= 0, `delta ${String(d)} left turn ${ch.trackers.sfr.turn}`);
    assert.ok(Number.isInteger(ch.trackers.sfr.spent) && ch.trackers.sfr.spent >= 0, `delta ${String(d)} left spent ${ch.trackers.sfr.spent}`);
  }
  const junk = Engine.migrate({ identity: { archetype: "vampire" }, creation: { powerLevel: "street" }, trackers: { sfr: { turn: "x" } } });
  for (const fn of ["sfr", "movement", "resolveReset", "archPanels"]) assert.doesNotThrow(() => Engine[fn](junk), fn);
});

// ── P12a: IP beyond ranks (Decision N) ──────────────────────────────────────
function ipSubject(arch = "professional") {
  const ch = subject();
  ch.identity.archetype = arch;
  Engine.grantIP(ch, 2000, "test");
  return ch;
}

test("P12a 3: a bought rank and a bought-off row act at once, asserted on the computed values", () => {
  const ch = ipSubject();
  const hp = Engine.health(ch).hpPer;
  assert.equal(Engine.spendIP(ch, "advantage", "hard-to-kill").ok, true);
  assert.equal(Engine.health(ch).hpPer, hp + 1, "Hard to Kill bought: +1 HP a level");
  assert.equal(Engine.spendIP(ch, "advantage", "hard-to-kill").ok, true);
  assert.equal(Engine.health(ch).hpPer, hp + 2, "and again");
  const luck = ipSubject();
  luck.disadvantages = [{ id: "unlucky", rank: 1, notes: "" }];
  const held = JSON.stringify(Engine.grants(luck).luckCost);
  assert.notEqual(held, "{}", "Unlucky changes a LUCK cost");
  assert.equal(Engine.spendIP(luck, "disadvantage", "unlucky").ok, true);
  assert.equal(JSON.stringify(Engine.grants(luck).luckCost), "{}", "Unlucky bought off: its LUCK costs are gone");
});

test("P12a 5: who may buy what", () => {
  const vamp = ipSubject("vampire");
  const nonUniversal = D.advantages.find(a => !a.universal && !a.creationOnly && !a.flagged);
  refusesAndKeeps(vamp, () => Engine.ipCost(vamp, "advantage", nonUniversal.id), "a Supernatural buying a non-Universal Advantage");
  refusesAndKeeps(vamp, () => Engine.spendIP(vamp, "advantage", nonUniversal.id), "…and spending on it");
  const ch = ipSubject();
  withData(Engine.advById("charismatic"), "requires", { stats: { REF: 9 } }, () => {
    refusesAndKeeps(ch, () => Engine.ipCost(ch, "advantage", "charismatic"), "an unmet prerequisite");
    assert.equal(Engine.advantageOffer(ch, Engine.advById("charismatic")).ok, false);
  });
  assert.equal(Engine.ipCost(ch, "advantage", "charismatic").ok, true, "and the same Advantage without it");
  const ll = Engine.advById("long-lived");
  assert.equal(Engine.advantageOffer(ch, ll).ok, false, "Long-Lived is creation only");
  refusesAndKeeps(ch, () => Engine.ipCost(ch, "advantage", "long-lived"), "Long-Lived bought with IP");
  const view = Engine.minorChoice(msChar(), "talented").options;
  assert.equal(view.some(o => o.id === "long-lived"), false, "Long-Lived is gone from Talented's offer");
  const tal = msChar();
  refusesAndKeeps(tal, () => Engine.takeMinorChoice(tal, "talented", "long-lived"), "Talented taking it");
  const edu = Engine.ipCost(ch, "advantage", "educated");
  assert.equal(edu.ok, false, "Educated waits on a ruling");
  assert.ok(edu.why && !/\bF\d+/.test(edu.why), "and says why in the player's words, no flag id");
  assert.ok(Engine.minorChoice(msChar(), "talented").options.some(o => o.id === "educated"), "Talented is unchanged (Q25)");
  // A natural row is never the one raised.
  const nat = ipSubject();
  nat.advantages = [{ id: "favored-skill", rank: 1, source: "natural", notes: "" }];
  assert.equal(Engine.spendIP(nat, "advantage", "favored-skill", "", { picks: { skill: "handguns" } }).ok, true);
  assert.equal(nat.advantages.length, 2, "a second, bought row");
  assert.equal(nat.advantages[0].rank, 1, "the natural row is untouched");
  assert.equal(nat.advantages[1].source, undefined, "the bought row carries the rank");
});

test("P12a 6: a pick is asked and saved with the rank", () => {
  const ch = ipSubject();
  const need = Engine.ipCost(ch, "advantage", "favored-skill");
  assert.equal(need.ok, true);
  assert.ok(need.picks.length > 0 && need.picks[0].pick.id, "the cost says what the rank asks");
  refusesAndKeeps(ch, () => Engine.spendIP(ch, "advantage", "favored-skill"), "no pick");
  refusesAndKeeps(ch, () => Engine.spendIP(ch, "advantage", "favored-skill", "", { picks: { skill: "no-such-skill" } }), "a pick that isn't an option");
  assert.equal(Engine.spendIP(ch, "advantage", "favored-skill", "", { picks: { skill: "handguns" } }).ok, true);
  same(ch.advantages[0].selections.skill, ["handguns"]);
  refusesAndKeeps(ch, () => Engine.spendIP(ch, "advantage", "favored-skill", "", { picks: { skill: "handguns" } }), "the same skill twice (distinct)");
  assert.equal(Engine.spendIP(ch, "advantage", "favored-skill", "", { picks: { skill: "dodge" } }).ok, true);
  same(ch.advantages[0].selections.skill, ["handguns", "dodge"]);
  assert.equal(ch.advantages[0].rank, 2);
  const imm = ipSubject();
  assert.equal(Engine.spendIP(imm, "advantage", "immunity", "", { picks: { detail: "" } }).ok, true, "an empty text pick is fine (Decision 78)");
  const imm2 = ipSubject();
  assert.equal(Engine.spendIP(imm2, "advantage", "immunity").ok, true, "…and so is none at all");
});

test("P12a 7: the journal names it and versionCheck doesn't call it a hand edit", () => {
  const ch = ipSubject();
  ch.disadvantages = [{ id: "minor-insanity", rank: 1, notes: "" }];
  ch.trackers.san.loss = 12; ch.trackers.massiveLevels = 2;
  assert.equal(Engine.spendIP(ch, "advantage", "hard-to-kill").ok, true);
  assert.equal(Engine.spendIP(ch, "disadvantage", "minor-insanity").ok, true);
  assert.equal(Engine.spendIP(ch, "restore", "san", "", { count: 5 }).ok, true);
  assert.equal(Engine.spendIP(ch, "restore", "massiveLevel").ok, true);
  const kinds = ch.progression.ip.log.filter(e => e.kind === "spend").map(e => e.targetType);
  same(kinds, ["advantage", "disadvantage", "restore", "restore"]);
  ch.meta.gamedataVersion = D.meta.gamedataVersion;
  same(Engine.versionCheck(ch), []);
  const e = ch.progression.ip.log.find(x => x.kind === "spend");
  same([e.from, e.to, e.name], [0, 1, "Hard to Kill"]);
});

test("P12a 8: an unknown kind or id is refused, never priced as a skill", () => {
  const ch = ipSubject();
  const skills = JSON.stringify(ch.skills);
  for (const [t, id] of [["advantage", "nope"], ["disadvantage", "nope"], ["wat", "x"], ["skill", "favored-skill"], ["skill", "nope"], ["", ""], [undefined, undefined], ["restore", "nope"]]) {
    assert.equal(Engine.ipCost(ch, t, id).ok, false, `${t}/${id} priced`);
    assert.equal(Engine.spendIP(ch, t, id).ok, false, `${t}/${id} spent`);
  }
  assert.equal(JSON.stringify(ch.skills), skills, "a junk skill was written");
  assert.equal(ch.progression.ip.log.filter(e => e.kind === "spend").length, 0);
  assert.equal(Engine.ipCost(ch, "skill", "handguns").ok, true, "a real skill still prices");
});

test("P12a: the new IP kinds are total on junk arguments and a hostile journal", () => {
  for (const [label, ch] of Object.entries(degenerates())) {
    for (const [t, id, n] of [["advantage", "nope"], ["advantage", {}], ["disadvantage", []], ["restore", "san", "x"], ["restore", "san", NaN], ["restore", "san", -1],
                              ["restore", "san", 1.5], ["restore", "san", 1e9], ["restore", "massiveLevel"], ["advantage", "__proto__"], ["disadvantage", "constructor"]]) {
      assert.doesNotThrow(() => { Engine.ipCost(ch, t, id, n); Engine.spendIP(ch, t, id, "", { count: n, picks: "x" }); }, `${label}: ${t}/${String(id)}/${n}`);
    }
  }
  const bad = Engine.migrate({ progression: { ip: { log: [{ kind: "spend", amount: 5, targetType: "advantage", targetId: {}, from: "x", to: null, name: "<img onerror>" },
                                                          { kind: "spend", amount: 5, targetType: "restore", targetId: [], from: {}, to: "y" }] } } });
  assert.doesNotThrow(() => Engine.versionCheck(bad));
  assert.doesNotThrow(() => Engine.ipState(bad));
});

test("P12a: a restore is clamped to the loss, and n must be a whole number from 1", () => {
  const ch = ipSubject();
  ch.trackers.san.loss = 4;
  for (const n of [0, -1, 1.5, NaN, "2", "x", null, 5, Infinity]) {
    assert.equal(Engine.ipCost(ch, "restore", "san", n).ok, false, `n = ${String(n)}`);
  }
  assert.equal(Engine.ipCost(ch, "restore", "san").cost, 5, "n defaults to 1");
  assert.equal(Engine.ipCost(ch, "restore", "san", 4).cost, 20);
  const poor = subject(); poor.trackers.san.loss = 4;
  assert.match(Engine.spendIP(poor, "restore", "san", "", { count: 1 }).why, /Not enough IP/);
  assert.equal(poor.trackers.san.loss, 4);
});

// ── P12b: learning without IP (W39, 0450 Training) ───────────────────────────
// A locked Professional, every stat 5, Martial Arts at rank 2 with two styles, Handguns at 5.
function p12b({ ma = { rank: 2, ipe: 0 }, styles = ["karate", "jujitsu"], mp = 9, credits = 1250 } = {}) {
  const ch = subject();
  ch.identity.archetype = "professional";
  ch.skills["martial-arts"] = Object.assign({}, ma, styles.length ? { selections: { style: styles.slice() } } : {});
  ch.skills.handguns = { rank: 5, ipe: 0 };
  ch.progression.milestonePoints = mp;
  ch.trackers.credits.current = credits;
  ch.houseRules.training = true;
  return ch;
}
const MA = ["skill", "martial-arts"];
const drawStyles = ch => Engine.picksFor(ch, ...MA).find(s => s.pick.id === "style");

test("P12b 1: a style is added in play with no price, past the creation cap", () => {
  const ch = p12b();
  Engine.grantIP(ch, 100, "test");
  const ip = Engine.ipState(ch).available, credits = ch.trackers.credits.current;
  const r = Engine.addPickInPlay(ch, ...MA, "style", "commando");
  assert.equal(r.ok, true, r.why);
  same(ch.skills["martial-arts"].selections.style, ["karate", "jujitsu", "commando"]);
  assert.equal(drawStyles(ch).need, 3, "picksFor counts the third");
  same(drawStyles(ch).chosen, ["karate", "jujitsu", "commando"]);
  Engine.trimSelections(ch, ...MA);
  same(ch.skills["martial-arts"].selections.style, ["karate", "jujitsu", "commando"], "trimSelections kept the third");
  assert.equal(Engine.ipState(ch).available, ip, "no IP asked");
  assert.equal(ch.trackers.credits.current, credits, "no Çredits asked");
  assert.equal(Engine.addPickInPlay(ch, ...MA, "style", "commando").ok, false, "a held style again");
  const draft = p12b(); draft.creation.locked = false;
  assert.equal(Engine.addPickInPlay(draft, ...MA, "style", "commando").ok, false, "unlocked: refused");
  assert.equal(Engine.setSelection(draft, ...MA, "style", 2, "commando").ok, false, "unlocked: the creation cap stands");
  same(draft.skills["martial-arts"].selections.style, ["karate", "jujitsu"]);
});

test("P12b 1b: an empty slot is filled first, and a rank-0, unknown or non-option pick is refused", () => {
  const ch = p12b({ styles: [] });
  ch.skills["martial-arts"].selections = { style: [null, "karate"] };
  assert.equal(Engine.addPickInPlay(ch, ...MA, "style", "jujitsu").ok, true);
  same(ch.skills["martial-arts"].selections.style, ["jujitsu", "karate"], "the empty slot first");
  for (const [k, id, pick, v] of [["skill", "melee", "style", "karate"], ["skill", "martial-arts", "nope", "karate"], ["skill", "martial-arts", "style", "nope"],
                                  ["skill", "martial-arts", "style", {}], ["skill", "martial-arts", "style", null], ["skill", "nope", "style", "karate"],
                                  ["advantage", "favored-skill", "skill", "melee"], ["nope", "x", "y", "z"]])
    assert.equal(Engine.addPickInPlay(ch, k, id, pick, v).ok, false, `${k}/${id}/${pick}/${String(v)}`);
  const none = p12b({ ma: { rank: 0, ipe: 0 }, styles: [] });
  assert.equal(Engine.addPickInPlay(none, ...MA, "style", "karate").ok, false, "rank 0 holds nothing");
});

test("P12b 2: a Martial Arts learned with IP can hold a style", () => {
  const ch = p12b({ ma: { rank: 0, ipe: 1 }, styles: [] });
  assert.equal(drawStyles(ch).need, 2, "an IP-bought skill holds its styles (main: need 0)");
  assert.equal(Engine.addPickInPlay(ch, ...MA, "style", "karate").ok, true);
  // A boosted-only Martial Arts in an unlocked draft takes a style at slot 0.
  const draft = p12b({ styles: [] }); draft.creation.locked = false;
  delete draft.skills["martial-arts"];
  draft.creation.boosts = [{ targetType: "skill", targetId: "martial-arts", times: 1 }];
  assert.equal(drawStyles(draft).need, 2);
  assert.equal(Engine.setSelection(draft, ...MA, "style", 0, "karate").ok, true);
  same(draft.skills["martial-arts"].selections.style, ["karate", null]);
  assert.equal(Engine.skillLine(draft, "martial-arts").rank, 1, "the boost is still its only rank");
});

test("P12b 4: two styles on one maneuver stack (Ken, PQ6)", () => {
  const ch = p12b({ styles: ["commando", "karate"] });
  const stun = Engine.maneuverChecks(ch, "martial-arts").find(m => m.id === "stun");
  const base = Engine.skillLine(ch, "martial-arts").checkBonus;
  assert.equal(stun.bonus, 2);
  assert.equal(stun.check, base + 2);
  same([...stun.styles].sort(), ["Commando", "Karate"]);
  const dis = Engine.maneuverChecks(p12b({ styles: ["escrima", "krav-maga"] }), "martial-arts").find(m => m.id === "disarm");
  assert.equal(dis.bonus, 2);
  const mixed = Engine.maneuverChecks(p12b({ styles: ["karate", "jujitsu"] }), "martial-arts");
  same(mixed.map(m => [m.id, m.bonus]), [["grapple", 1], ["stun", 1]]);
});

test("P12b 7: a training starts paid, lands at the next Milestone, and reads as one rank with no banner", () => {
  const ch = p12b();
  Engine.grantIP(ch, 500, "test");
  assert.equal(Engine.spendIP(ch, "skill", "handguns").ok, true, "an IP raise beside it (5 → 6)");
  const spent = Engine.ipState(ch).spent;
  const s = Engine.startTraining(ch, "handguns");
  assert.equal(s.ok, true, s.why);
  assert.equal(s.credits, 300, "6 → 7 is 30 IP, so Ç300");
  assert.equal(ch.trackers.credits.current, 950);
  assert.equal(ch.trackers.credits.ledger.at(-1).amount, -300);
  assert.equal(ch.trackers.credits.ledger.at(-1).note, "Training: Handguns 6 → 7");
  assert.equal(ch.progression.training.skill, "handguns");
  assert.equal(ch.progression.training.mp, 9);
  assert.equal(ch.skills.handguns.ipe, 1, "the rank has not landed");
  const r = Engine.logSession(ch, { title: "The docks", ipEarned: 0, milestonePoint: true });
  assert.equal(Engine.milestoneState(ch).mp, 10);
  same(r.trained.map(t => [t.name, t.from, t.to]), [["Handguns", 6, 7]]);
  assert.equal(ch.skills.handguns.ipe, 2);
  assert.equal(ch.progression.training, null);
  const e = ch.progression.ip.log.at(-1);
  same([e.kind, e.amount, e.targetType, e.targetId, e.from, e.to, e.via, e.mp], ["spend", 0, "skill", "handguns", 6, 7, "training", 10]);
  assert.equal(Engine.ipState(ch).spent, spent, "no IP spent");
  same(Engine.versionCheck(ch), [], "the journal balances against IPE");
  same(Engine.logSession(ch, { title: "again" }).trained, [], "idempotent: nothing left to land");
});

test("P12b 8: one training at a time, landing on the Milestone calendar", () => {
  const ch = p12b({ mp: 10 });
  assert.equal(Engine.nextMilestoneAt(ch), 15, "a Minor at 5, 15, 25; a Major at 10, 20");
  assert.equal(Engine.nextMilestoneAt(ch, 9), 10);
  assert.equal(Engine.nextMilestoneAt(ch, 0), 5);
  assert.equal(Engine.nextMilestoneAt(ch, 15), 20);
  assert.equal(Engine.startTraining(ch, "handguns").ok, true);
  const again = Engine.trainingCost(ch, "dodge");
  assert.equal(again.ok, false);
  assert.match(again.why, /Handguns/); assert.match(again.why, /15/);
  assert.equal(Engine.startTraining(ch, "dodge").ok, false);
  assert.equal(Engine.ipCost(ch, "skill", "handguns").why, "In training until 15 Milestone Points.");
  assert.equal(Engine.spendIP(ch, "skill", "handguns").ok, false);
  const skilled = Engine.minorChoice(ch, "skilled").options.find(o => o.id === "handguns");
  assert.equal(skilled.off, "In training until 15 Milestone Points.");
  assert.equal(Engine.ipCost(ch, "skill", "dodge").ok, true, "other skills are untouched");
  ch.progression.milestonePoints = 14;
  same(Engine.settleTraining(ch), []);
  assert.ok(ch.progression.training, "still running at 14");
  ch.progression.milestonePoints = 15;
  same(Engine.settleTraining(ch).map(t => t.to), [6]);
  ch.sessions = [{ title: "x" }];
  assert.equal(Engine.skillLine(ch, "handguns").rank, 6, "a rank already landed stays");
  const next = Engine.trainingCost(ch, "handguns");
  assert.equal(next.landsAt, 20);
  // Long-Lived adds a Milestone without adding MP: the training still waits for the calendar.
  const ll = p12b({ mp: 12 });
  ll.advantages.push({ id: "long-lived", rank: 1, notes: "" });
  const plain = p12b({ mp: 12 });
  assert.ok(Engine.milestoneState(ll).minorAvail + Engine.milestoneState(ll).majorAvail > Engine.milestoneState(plain).minorAvail + Engine.milestoneState(plain).majorAvail,
    "Long-Lived inflates the available count");
  assert.equal(Engine.startTraining(ll, "handguns").ok, true);
  ll.progression.milestonePoints = 14;
  same(Engine.settleTraining(ll), [], "14 is short of 15");
  ll.progression.milestonePoints = 15;
  assert.equal(Engine.settleTraining(ll).length, 1);
});

test("P12b 9: Training is off until Admin turns it on, and refuses a short balance", () => {
  const off = p12b(); off.houseRules.training = false;
  const before = JSON.stringify(off);
  assert.equal(Engine.startTraining(off, "handguns").ok, false);
  assert.equal(JSON.stringify(off), before, "a refusal writes nothing");
  const poor = p12b({ credits: 100 });
  const r = Engine.startTraining(poor, "handguns");
  assert.equal(r.ok, false); assert.match(r.why, /250/); assert.match(r.why, /100/);
  assert.equal(poor.trackers.credits.current, 100, "not −150");
  assert.equal(poor.trackers.credits.ledger.length, 0);
  assert.equal(poor.progression.training, null);
  const on = p12b();
  Engine.startTraining(on, "handguns");
  on.houseRules.training = false;
  on.progression.milestonePoints = 10;
  assert.equal(Engine.settleTraining(on).length, 1, "turned off while one runs: it still lands");
});

test("P12b: Training reads the price before the training is recorded, and is total on junk", () => {
  const ch = p12b();
  const cost = Engine.trainingCost(ch, "handguns");
  same([cost.ok, cost.credits, cost.from, cost.to, cost.teacher, cost.landsAt, cost.name], [true, 250, 5, 6, true, 10, "Handguns"]);
  assert.equal(Engine.startTraining(ch, "handguns").ok, true, "ipCost is asked before the skill is recorded");
  for (const [label, d] of Object.entries(degenerates())) {
    for (const id of ["handguns", "nope", {}, null, undefined, 7, [], "__proto__"]) {
      assert.doesNotThrow(() => { Engine.trainingCost(d, id); Engine.startTraining(d, id); Engine.maneuverChecks(d, id); }, `${label}: ${String(id)}`);
    }
    assert.doesNotThrow(() => { Engine.settleTraining(d); Engine.nextMilestoneAt(d); Engine.nextMilestoneAt(d, "x"); Engine.nextMilestoneAt(d, NaN); }, label);
    for (const v of ["karate", {}, null, 7, [], undefined])
      assert.doesNotThrow(() => { Engine.addPickInPlay(d, ...MA, "style", v); Engine.addPickInPlay(d, "skill", "handguns", "style", v); }, `${label}: ${String(v)}`);
  }
  const junk = Engine.migrate({ skills: { "martial-arts": { rank: 2, ipe: 0 } } });
  junk.houseRules = null; junk.progression.training = { skill: {}, mp: "x" };
  junk.skills["martial-arts"].selections = { style: "x" };
  junk.progression.ip.log.push({ kind: "spend", amount: 0, targetType: "skill", targetId: "handguns", via: {}, mp: "x" });
  for (const fn of ["trainingCost", "startTraining", "maneuverChecks"]) assert.doesNotThrow(() => Engine[fn](junk, "martial-arts"), fn);
  same(Engine.settleTraining(junk), []);
  assert.doesNotThrow(() => Engine.versionCheck(junk));
});

test("P12b: no style, maneuver or Martial Arts id is named in engine or UI code (A8, Decisions 229 and 230)", () => {
  const ma = D.skills.find(s => s.id === "martial-arts");
  const ids = ["martial-arts", ...ma.styles.map(s => s.id).filter(id => id !== "custom"), ...ma.maneuvers.map(m => m.id)];
  assert.ok(ids.length >= 11, `expected the skill, six styles and four maneuvers, got ${ids.length}`);
  const found = [];
  for (const file of CODE_FILES) {
    const src = code(file);
    for (const id of ids) if (new RegExp(`["'\`]${id}["'\`]`).test(src)) found.push(`${file}: "${id}"`);
  }
  same(found, [], "the data names what a style improves and which skill makes maneuvers: `maneuver`, `maneuvers`, `addInPlay`");
});

test("P12b 8: every writer that raises Milestone Points lands a training inside its own commit", () => {
  // Two writers raise MP: logSession (+1 a session) and the manual MP stepper. Deleting a session lowers MP and
  // writes no `push`, so it is the one exempt writer. A third writer that skips settleTraining fails here.
  const WRITE = /\bch\.sessions\.push\(|\bprogression\.milestonePoints\s*[+-]?=(?!=)/;
  const sites = [];
  for (const file of ["src/engine/engine.js", "src/ui/sheet.js"]) {
    const lines = code(file).split("\n");
    lines.forEach((l, i) => {
      if (!WRITE.test(l)) return;
      const around = lines.slice(Math.max(0, i - 8), i + 12).join("\n");
      sites.push({ site: `${file}:${i + 1}`, settles: /settleTraining\(/.test(around) });
    });
  }
  assert.ok(sites.length >= 2, `found only ${sites.length} MP writers: did a name change? ${JSON.stringify(sites)}`);
  same(sites.filter(s => !s.settles).map(s => s.site), [], "a writer of Milestone Points that doesn't land a training");
});

test("P12b 13: a style added beside junk style ids shows, and a training on a skill Admin removed lands nothing", () => {
  const ch = p12b({ styles: [] });
  ch.skills["martial-arts"].selections = { style: ["j1", "j2", "j3", "j4", "j5", "j6", "j7", "j8"] };
  assert.equal(Engine.addPickInPlay(ch, ...MA, "style", "karate").ok, true);
  assert.ok(drawStyles(ch).chosen.includes("karate"), "the added style shows");
  assert.deepEqual(JSON.parse(JSON.stringify(ch.skills["martial-arts"].selections.style)), ["karate"], "junk entries are dropped when one is added");
  const t = p12b({ mp: 9 });
  assert.equal(Engine.startTraining(t, "handguns").ok, true);
  delete t.skills.handguns;                      // Admin removes the skill
  t.progression.milestonePoints = 10;
  assert.deepEqual(JSON.parse(JSON.stringify(Engine.settleTraining(t))), [], "nothing lands");
  assert.equal(t.skills.handguns, undefined, "the skill is not brought back");
  assert.equal(t.progression.training, null, "the training is dropped");
  assert.equal(t.progression.ip.log.length, 0);
});

// ── P18: rule rows are the table's, never the engine's (Decision 231) ──
const p18Rows = () => [...D.advantages, ...D.disadvantages].filter(d => Array.isArray(d.grants) && d.grants.some(g => g && g.type === "rule"));

// A fixture per way a character can hold these: every entry at rank 1, every
// entry at its top rank, hurt and unhurt, and on each archetype.
function p18Characters() {
  const out = [];
  for (const arch of D.archetypes) for (const top of [false, true]) for (const hurt of [false, true]) {
    const ch = subject({ bod: 7 });
    ch.identity.archetype = arch.id;
    ch.advantages = D.advantages.map(a => ({ id: a.id, rank: top ? a.maxRank : 1, notes: "" }));
    ch.disadvantages = D.disadvantages.map(d => ({ id: d.id, rank: top ? d.maxRank : 1, notes: "" }));
    ch.trackers.damage = hurt ? 12 : 0;
    ch.trackers.san.loss = hurt ? 7 : 0;
    ch.trackers.luck.spent = 1;
    out.push(ch);
  }
  return out;
}
function p18Readings(ch) {
  return JSON.stringify({
    grants: Engine.grants(ch), naturalArmor: Engine.naturalArmor(ch, []), luck: Engine.luckState(ch), pain: Engine.painState(ch),
    san: Engine.sanState(ch), health: Engine.health(ch), derived: Engine.derived(ch),
    skills: D.skills.map(s => Engine.skillLine(ch, s.id)),
  });
}

test("P18 4: rule rows change nothing the engine computes", () => {
  const chars = p18Characters(), withRules = chars.map(p18Readings);
  const had = p18Rows();
  assert.ok(had.length >= 65, `only ${had.length} entries carry a rule row — is the data in?`);
  const saved = new Map(had.map(d => [d, d.grants]));
  try {
    for (const d of had) d.grants = d.grants.filter(g => !(g && g.type === "rule"));
    const stripped = chars.map(p18Readings);
    stripped.forEach((r, i) => assert.equal(withRules[i], r, `character ${i}: a computed value moved with the rule rows in`));
  } finally { for (const [d, g] of saved) d.grants = g; }
});

test("P18 5: effectTagsFor is total", () => {
  const probe = { id: "p18-probe", name: "Probe", cost: 1, pointsGranted: 1, maxRank: 2, description: "x" };
  const rows = [null, 5, "s", [], { type: "rule" }, { type: "rule", ruleText: 5 }, { type: "rule", ruleText: "ok", heldText: 7, byRank: "no" },
    { type: "rule", ruleText: "ok", heldText: "{v} {choice}", byRank: [null] }, { type: "hpPerLevel" }, { type: "luckCost", spendId: "nope", delta: 1 },
    { type: "luckCost" }, { type: "milestone", kind: "other" }, { type: "painLevel", amount: 1 }, { type: "weird" }, { ruleText: "no type" }];
  const shapes = [undefined, null, "grants", 7, {}, rows];
  const helds = [undefined, null, 5, "x", [], { rank: "x" }, { rank: -1 }, { rank: 1, selections: 5 }, { rank: 1, selections: { skill: 3 } }, { rank: 2, selections: { skill: { a: 1 } } }, { rank: 1e9 }];
  for (const pool of [D.advantages, D.disadvantages]) {
    const kind = pool === D.advantages ? "advantage" : "disadvantage";
    for (const grants of shapes) for (const held of helds) {
      const def = Object.assign({}, probe, { grants, picks: [{ id: "skill", type: "skill" }, null, 4] });
      pool.push(def);
      try {
        const tags = Engine.effectTagsFor(kind, "p18-probe", held);
        assert.ok(Array.isArray(tags));
        for (const t of tags) assert.ok(typeof t.text === "string" && t.text && typeof t.computed === "boolean", JSON.stringify(t));
      } finally { pool.pop(); }
    }
  }
  for (const [kind, id] of [["advantage", "no-such"], ["disadvantage", "no-such"], ["nothing", "educated"], [undefined, undefined], [null, null], ["advantage", {}]])
    assert.equal(JSON.stringify(Engine.effectTagsFor(kind, id, null)), "[]");
  // A def with no grants at all, and a held row of nonsense on a real entry, give a list.
  assert.equal(JSON.stringify(Engine.effectTagsFor("advantage", "no-such", { rank: 1 })), "[]");
  assert.ok(Array.isArray(Engine.effectTagsFor("advantage", "bullseye", { rank: "two", selections: [] })));
});

// ── P19: skillLine and effectTagsFor are total over hostile rows (Decision 233) ─────────
test("P19 8: skillLine and effectTagsFor are total over hostile rows", () => {
  const bad = [
    { type: "checkMod", amount: 3, skills: "stealth" },                       // skills not an array
    { type: "checkMod", amount: 3, skills: ["no-such-skill", null, 7, {}] },  // unknown ids, junk entries
    { type: "checkMod", amount: 3, skillsFromPick: "no-such-pick" },          // names no pick
    { type: "checkMod", amount: 3, skillsFromPick: "detail" },                // a pick that isn't a Skill pick
    { type: "checkMod", amount: "3", skills: ["stealth"] },                   // a string amount
    { type: "checkMod", amount: NaN, skills: ["stealth"] },
    { type: "checkMod", amount: Infinity, skills: ["stealth"] },
    { type: "checkMod", skills: ["stealth"] },                                // no amount at all
    { type: "checkMod", amount: 3, skills: ["stealth"], whenText: 7 },        // a when that isn't text
    { type: "kicker", die: "1d7", skills: ["medical"] },
    { type: "kicker", die: "<b>1d4</b>", skills: ["medical"] },
    { type: "kicker", die: 4, skills: ["medical"] },
    { type: "kicker", skills: ["medical"] },
    { type: "takeX", x: "6", skills: ["stealth"] },
    { type: "takeX", x: NaN, skills: ["stealth"] },
    { type: "takeX", skills: ["stealth"] },
    { type: "failOn", faces: [], skills: ["stealth"] },
    { type: "failOn", faces: ["x"], skills: ["stealth"] },
    { type: "failOn", faces: "23", skills: ["stealth"] },
    { type: "failOn", faces: [2, 3, 99], skills: ["stealth"] },
    { type: "explodeOn", faces: [null], skillsFromPick: "skill" },
    { type: "visibility", ignore: "dim", on: ["attacks"] },
    { type: "visibility", ignore: ["no-such-level"], on: ["attacks", "awareness"] },
    { type: "visibility", ignore: ["dim"], on: "attacks" },
    { type: "visibility" },
    null, 7, "checkMod", [],
  ];
  const def = { id: "p19-hostile", name: "Hostile", cost: 1, maxRank: 2, description: "x",
    picks: [{ id: "skill", label: "Skill", type: "skill", count: 1, perRank: true, distinct: true }, { id: "detail", label: "d", type: "text" }],
    grants: bad };
  const orphan = { id: "p19-orphan", name: "Orphan", cost: 1, maxRank: 1, description: "x", grants: [{ type: "checkMod", amount: 3, skills: ["no-such-skill"] }, { type: "kicker", die: "1d4", skills: ["no-such-skill"] }] };
  D.advantages.push(def, orphan);
  try {
    const ch = subject();
    ch.skills.stealth = { rank: 2, ipe: 0 }; ch.skills.medical = { rank: 1, ipe: 0 };
    ch.skills["no-such-skill"] = { rank: 3, ipe: 0 };                        // an orphaned Skill on the character
    const before = Object.fromEntries(D.skills.map(s => [s.id, Engine.skillLine(ch, s.id)]));
    // A pick holding a Skill the data lacks, and a text pick holding a Skill's id.
    ch.advantages.push({ id: "p19-hostile", rank: 2, notes: "", selections: { skill: ["no-such-skill", null], detail: "stealth" } },
                       { id: "p19-orphan", rank: 1, notes: "" });
    for (const sel of [undefined, null, 7, "x", [], { skill: "stealth" }, { skill: [5, {}, "__proto__"] }]) {
      ch.advantages[ch.advantages.length - 2].selections = sel;
      for (const s of [...D.skills.map(x => x.id), "no-such-skill", "__proto__", "constructor", "", null, undefined, 7]) {
        let l;
        assert.doesNotThrow(() => { l = Engine.skillLine(ch, s); }, `skillLine(${String(s)})`);
        assert.ok(Number.isFinite(l.checkBonus), `${String(s)}: ${l.checkBonus}`);
        for (const k of ["kickers", "takeX", "marks"]) assert.ok(Array.isArray(l[k]), `${String(s)}.${k}`);
        assert.ok(Array.isArray(l.breakdown.traitParts) && Number.isFinite(l.breakdown.traits));
      }
      assert.doesNotThrow(() => Engine.attackNotes(ch));
      for (const h of [null, undefined, 7, {}, { rank: 2 }, { rank: 2, selections: null }, { rank: 2, selections: { skill: "x" } }, { rank: NaN, selections: { skill: ["stealth"] } }, { rank: 2, selections: { skill: [null, "no-such-skill", "stealth"] } }])
        assert.doesNotThrow(() => Engine.effectTagsFor("advantage", "p19-hostile", h), JSON.stringify(h));
    }
    // A row that applies to a real Skill but is bad is skipped: nothing moved.
    for (const s of D.skills) assert.equal(Engine.skillLine(ch, s.id).checkBonus, before[s.id].checkBonus, `${s.id} moved for a bad row`);
    for (const t of Engine.effectTagsFor("advantage", "p19-hostile", { rank: 2, selections: { skill: ["stealth", "medical"] } }))
      assert.ok(!/[{}]|undefined|NaN/.test(t.text), t.text);
    // The stub for an orphaned Skill is whole.
    const stub = Engine.skillLine(ch, "no-such-skill");
    assert.ok(stub.dataWarning && stub.checkBonus === 0);
    same([stub.kickers, stub.takeX, stub.marks, stub.breakdown.traitParts], [[], [], [], []]);
    // And a hostile character file: junk advantage rows, junk ranks.
    const junk = Engine.migrate({ advantages: [null, 7, { id: 5 }, { id: "ghost-step", rank: "x" }, { id: "refined-skill", rank: 1, selections: { skill: "stealth" } }, { id: "common-sense", rank: 9, selections: { skill: [1, 2, 3] } }],
      disadvantages: [{ id: "defect-flaw", rank: -3, selections: 5 }, { id: "dwarf", rank: 1 }] });
    for (const s of D.skills) assert.doesNotThrow(() => Engine.skillLine(junk, s.id));
    assert.doesNotThrow(() => Engine.attackNotes(junk));
  } finally { D.advantages.splice(D.advantages.indexOf(def), 1); D.advantages.splice(D.advantages.indexOf(orphan), 1); }
  assert.ok(!D.advantages.some(a => a.id === "p19-hostile" || a.id === "p19-orphan"));
});

// ── P20a: numbers at creation (Decision 235) ──
test("P20a 10: the readers are total over hostile rows", () => {
  const bad = [null, 5, "s", [], {}, { type: "derivedMod" },
    { type: "derivedMod", stat: "NOPE", amount: -5 }, { type: "derivedMod", stat: "SAN", amount: "5" }, { type: "derivedMod", stat: "SAN", amount: NaN },
    { type: "derivedMod", stat: "SAN", amount: Infinity }, { type: "derivedMod", stat: "SAN", perRank: "x" }, { type: "derivedMod", stat: 7, amount: 1 },
    { type: "derivedMod", stat: "BOD", amount: 3 },
    { type: "statMax", stat: "BOD", max: -3 }, { type: "statMax", stat: "BOD", max: "8" }, { type: "statMax", stat: "BOD", max: NaN },
    { type: "statMax", stat: "BOD", max: 0 }, { type: "statMax", stat: "NOPE", max: 3 }, { type: "statMax", max: 3 }, { type: "statMax", stat: "BOD" },
    { type: "startingCredits", amount: "10" }, { type: "startingCredits", amount: NaN }, { type: "startingCredits" }, { type: "startingCredits", amount: -Infinity }];
  const probe = { id: "p20a-probe", name: "Probe", cost: 1, pointsGranted: 1, maxRank: 3, description: "x", grants: bad };
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.identity.archetype = "arcanist";
  ch.stats.EMP.base = 6;
  const before = JSON.stringify({ d: Engine.derived(ch), m: D.stats.map(s => Engine.statMax(ch, s.id)), c: Engine.startingCredits(ch) });
  D.disadvantages.push(probe); D.advantages.push(probe);
  try {
    for (const rank of [0, 1, 3, -2, 1.5, "x", null]) for (const list of ["advantages", "disadvantages"]) {
      const held = JSON.parse(JSON.stringify(ch));
      held[list] = [{ id: "p20a-probe", rank, notes: "" }];
      for (const locked of [false, true]) {
        held.creation.locked = locked;
        const read = () => JSON.stringify({ d: Engine.derived(held), m: D.stats.map(s => Engine.statMax(held, s.id)), c: Engine.startingCredits(held),
          p: ["SAN", "TOL", "WILL", "NOPE", null, 7].map(id => Engine.derivedParts(held, id)), s: Engine.sanState(held) });
        assert.doesNotThrow(read, `rank ${rank} in ${list}`);
        for (const step of [...D.creationFlow.steps.map(s => s.id), "review"]) assert.doesNotThrow(() => Engine.validate(step, held), step);
        assert.doesNotThrow(() => Engine.buildExport(held, { lock: true }));
        assert.doesNotThrow(() => Engine.buildExport(held));
        for (const kind of ["advantage", "disadvantage"]) for (const h of [null, { rank: 3 }, { rank: -1 }, { rank: "x" }])
          assert.doesNotThrow(() => Engine.effectTagsFor(kind, "p20a-probe", h));
        // Only the one good derivedMod on BOD isn't a derived stat: nothing here moved a value on a held rank 0 or junk rank.
        if (!(Number(rank) >= 1)) assert.equal(JSON.stringify({ d: Engine.derived(held), m: D.stats.map(s => Engine.statMax(held, s.id)), c: Engine.startingCredits(held) }), before, `rank ${rank}: a bad row moved a value`);
      }
    }
    // Every bad row alone is skipped: SAN and the caps read as if it weren't there.
    const one = JSON.parse(JSON.stringify(ch));
    one.disadvantages = [{ id: "p20a-probe", rank: 2, notes: "" }];
    const after = JSON.stringify({ d: Engine.derived(one), m: D.stats.map(s => Engine.statMax(one, s.id)), c: Engine.startingCredits(one) });
    assert.equal(after, before, "a hostile row moved a value");
  } finally { D.disadvantages.pop(); D.advantages.pop(); }
  // Total over a character migrate() can return, and over none at all.
  for (const junk of [undefined, null, 5, "x", [], {}, Engine.newCharacter()]) {
    for (const id of ["BOD", "NOPE", null, undefined, 7, {}]) assert.doesNotThrow(() => Engine.statMax(junk, id));
    assert.doesNotThrow(() => Engine.derivedParts(junk, "SAN"));
    assert.doesNotThrow(() => Engine.startingCredits(junk));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(Engine.statMax(null, "BOD"))), { max: 10, by: null });
});

// ── P20b: numbers in play (Decision 236) ──
test("P20b 4b: Scrapper halves before the Wither Ward, and Giant's 4 before Scrapper", () => {
  const hit = (ch, extra) => Engine.resolveHit(ch, Object.assign({ damage: 12, damageType: "blade", category: "withering", melee: true }, extra));
  const mk = () => { const c = vTake(vMaj(), "wither-ward"); c.advantages.push({ id: "scrapper", rank: 1, notes: "" }); c.disadvantages.push({ id: "giant", rank: 1, notes: "" }); return c; };
  const r = hit(mk());
  same(r.taken.map(t => [t.name, t.from, t.to]), [["Giant", 12, 8], ["Scrapper", 8, 4]]);
  same(r.witherHalved, { by: "Wither Ward", from: 4, to: 2 });
  assert.equal(r.through, 2);
  const w = vTake(vMaj(), "wither-ward"); w.advantages.push({ id: "scrapper", rank: 1, notes: "" });
  const one = hit(w, { damage: 1 });
  same([one.through, one.taken.length], [1, 0], "1 through with Scrapper: nothing to halve below the floor");
  assert.equal(hit(w, { melee: false }).taken.length, 0);
});

test("P20b 5b: an NPC stand-in's head hit doubles, and a stand-in holds no trait to ask or answer", () => {
  const stand = Engine.newCharacter();
  stand.stats.BOD.base = 6;
  same(Engine.hitAsks(stand), { melee: false, silver: false });
  const r = Engine.resolveHit(stand, { damage: 5, damageType: "blade", location: "head" });
  same([r.doubled, r.through], [{ from: 5, to: 10 }, 10]);
});

test("P20b 8: the readers are total over hostile rows", () => {
  const bad = [null, 5, "s", [], {}, { type: "painIgnore" }, { type: "painIgnore", perRank: "1" }, { type: "painIgnore", perRank: NaN }, { type: "painIgnore", perRank: -2 }, { type: "painIgnore", perRank: Infinity },
    { type: "healTimes" }, { type: "healTimes", byRank: "2" }, { type: "healTimes", byRank: [] }, { type: "healTimes", byRank: ["2", "x", null] }, { type: "healTimes", byRank: [NaN, 3] }, { type: "healTimes", byRank: [1, 1, 1] },
    { type: "meleeTaken" }, { type: "meleeTaken", minus: NaN }, { type: "meleeTaken", minus: "4" }, { type: "meleeTaken", minus: -3 }, { type: "meleeTaken", halve: "yes" }, { type: "meleeTaken", halve: 1 },
    { type: "headBonus" }, { type: "headBonus", ignore: "yes" }, { type: "painLevel", amount: "1", onlyIfHurt: false }, { type: "painLevel", amount: NaN, onlyIfHurt: false }, { type: "painLevel", onlyIfHurt: "no" }];
  const probe = { id: "p20b-probe", name: "Probe", cost: 1, pointsGranted: 1, maxRank: 3, description: "x", grants: bad };
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.stats.BOD.base = 6;
  ch.trackers.damage = 12;
  const read = c => JSON.stringify({ p: Engine.painState(c), n: Engine.naturalHealing(c, { days: 2, speed: true }), a: Engine.hitAsks(c),
    h: ["regular", "withering", "massive"].map(category => Engine.resolveHit(c, { damage: 9, damageType: "blade", category, location: "head", melee: true })) });
  const before = read(ch);
  D.disadvantages.push(probe); D.advantages.push(probe);
  try {
    for (const rank of [0, 1, 3, -2, 1.5, "x", null]) for (const list of ["advantages", "disadvantages"]) {
      const held = JSON.parse(JSON.stringify(ch));
      held[list] = [{ id: "p20b-probe", rank, notes: "" }];
      assert.doesNotThrow(() => read(held), `rank ${rank} in ${list}`);
      for (const kind of ["advantage", "disadvantage"]) for (const h of [null, { rank: 3 }, { rank: -1 }, { rank: "x" }])
        assert.doesNotThrow(() => Engine.effectTagsFor(kind, "p20b-probe", h));
      assert.doesNotThrow(() => Engine.buildExport(held));
      // Every bad row alone is skipped, so nothing moved (the one good-looking row of each kind is the exception: none is here).
      assert.equal(read(held), before, `rank ${rank} in ${list}: a bad row moved a value`);
    }
    for (const bool of [true, "true", 1, "yes", null, undefined, {}, []]) assert.doesNotThrow(() => Engine.resolveHit(ch, { damage: 9, damageType: "blade", melee: bool }));
    same(Engine.resolveHit(ch, { damage: 9, damageType: "blade", melee: "true" }).taken, []);
  } finally { D.disadvantages.pop(); D.advantages.pop(); }
  const a = D.aberrations.find(x => x.id === "fast-metabolism"), was = a.naturalHealingTimes;
  try {
    for (const v of ["2", NaN, Infinity, null, -4, 0, 1, [2], {}]) {
      a.naturalHealingTimes = v;
      const c = JSON.parse(JSON.stringify(ch)); c.trackers.aberrations = [{ id: "fast-metabolism", permanence: "temporary" }];
      assert.doesNotThrow(() => Engine.naturalHealing(c, { days: 1 }));
      assert.equal(Engine.naturalHealing(c, { days: 1 }).proposed, 6, `naturalHealingTimes ${JSON.stringify(v)} was read`);
    }
  } finally { a.naturalHealingTimes = was; }
  for (const junk of [undefined, null, 5, "x", [], {}, Engine.newCharacter()]) {
    assert.doesNotThrow(() => Engine.hitAsks(junk));
    assert.doesNotThrow(() => Engine.naturalHealing(Engine.newCharacter(), junk));
  }
  same(Engine.hitAsks(null), { melee: false, silver: false });
});

// ── P21 8: traitRows and skillLine are total over hostile sources (Decision 237) ──
test("P21 8: Skill rows are total over hostile sources, and a bad row is skipped", () => {
  const ww = () => { const ch = subject(); ch.identity.archetype = "werewolf"; ch.archetypeChoices.specialization = ["trueborn"]; return ch; };
  const everyLine = ch => D.skills.map(s => Engine.skillLine(ch, s.id));
  const base = JSON.stringify(everyLine(ww()).map(l => l.checkBonus));
  // Hostile characters: a spec id the data lacks, a Major {}, a power rank that is a string or NaN, aberrations not an array.
  const hostile = [
    c => { c.archetypeChoices.specialization = ["no-such-option", null, 7]; },
    c => { c.progression.milestones.major.push({}, null, { id: 5 }, { id: "no-such-major" }); },
    c => { c.progression.powerIpe = { "scent-tracking": "3" }; },
    c => { c.progression.powerIpe = { "scent-tracking": NaN }; c.archetypeChoices.basePowers = { "scent-tracking": "x", nope: NaN }; },
    c => { c.trackers.aberrations = "night-eyes"; },
    c => { c.trackers.aberrations = [null, 4, { id: {} }, { id: "no-such" }]; },
    c => { c.identity.archetype = "no-such-archetype"; },
  ];
  for (const set of hostile) {
    const ch = ww(); set(ch);
    assert.doesNotThrow(() => { everyLine(ch); Engine.attackNotes(ch); Engine.checkNotes(ch); }, String(set));
  }
  assert.equal(JSON.stringify(everyLine(ww()).map(l => l.checkBonus)), base);
  // Hostile data rows: each is skipped, and the rest of the Skill reads as before.
  const power = D.archetypes.find(a => a.id === "werewolf").powers.find(p => p.id === "scent-tracking");
  const nocturnal = D.aberrations.find(a => a.id === "nocturnal"), eyes = D.aberrations.find(a => a.id === "night-eyes");
  const was = [power.grants, nocturnal.grants, eyes.grants];
  try {
    for (const row of [
      { type: "checkMod", perRank: "1", skills: ["tracking"], whenText: "w" },
      { type: "checkMod", perRank: 1, plus: Infinity, skills: ["tracking"], whenText: "w" },
      { type: "checkMod", perRank: NaN, skills: ["tracking"], whenText: "w" },
      { type: "checkMod", plus: null, perRank: null, skills: ["tracking"], whenText: "w" },
      { type: "checkMod", amount: "3", skills: ["tracking"], whenText: "w" },
      { type: "kicker", die: "1d7", skills: ["tracking"], whenText: "w" },
      { type: "kicker", die: "1d4", skillsFrom: "all", whenText: "w" },
      { type: "takeX", x: -1, skills: ["tracking"] },
    ]) {
      power.grants = [row];
      const ch = ww(), clean = ww();
      power.grants = [];
      const before = JSON.stringify(Engine.skillLine(clean, "tracking"));
      power.grants = [row];
      assert.equal(JSON.stringify(Engine.skillLine(ch, "tracking")), before, JSON.stringify(row));
    }
    eyes.grants = [{ type: "visibility", shift: { dark: "nope", blind: "blind", bright: 5 }, on: ["attacks", "awareness"] }];
    nocturnal.grants = [{ type: "visibility", mod: { dim: "x", dark: NaN, nope: 1, bright: 0 }, on: ["checks"] }];
    const ch = ww(); ch.trackers.aberrations = [{ id: "night-eyes" }, { id: "nocturnal" }];
    assert.deepEqual(JSON.parse(JSON.stringify(Engine.attackNotes(ch))), []);
    assert.deepEqual(JSON.parse(JSON.stringify(Engine.checkNotes(ch))), []);
    assert.equal(JSON.stringify(Engine.skillLine(ch, "awareness").marks.filter(m => m.kind === "visibility")), "[]");
  } finally { [power.grants, nocturnal.grants, eyes.grants] = was; }
});

// ── P21 8b: an Aberration counts once, and a power's row is always a mark (Decision 237) ──
test("P21 8b: an Aberration a file holds twice reads once, and every power's Skill row has a when", () => {
  const ch = subject();
  ch.trackers.aberrations = [{ id: "mimetic-skin", permanence: "permanent" }, { id: "mimetic-skin", permanence: "temporary" }, { id: "nocturnal" }, { id: "nocturnal" }];
  assert.equal(Engine.skillLine(ch, "stealth").marks.filter(m => m.from === "Mimetic Skin").length, 1);
  assert.equal(Engine.checkNotes(ch).length, 1);
  // Nothing stores that a power runs, so its effect never reaches a number: each Skill row on a power carries a whenText.
  const rows = [];
  for (const a of D.archetypes) JSON.stringify(a, (k, v) => {
    if (k === "powers" && Array.isArray(v)) for (const p of v) for (const g of (p && Array.isArray(p.grants) ? p.grants : []))
      if (["checkMod", "kicker", "takeX", "failOn", "explodeOn"].includes(g && g.type)) rows.push([a.id, p.id, g]);
    return v;
  });
  assert.ok(rows.length >= 12, `found only ${rows.length} power rows`);
  for (const [a, p, g] of rows) assert.ok(typeof g.whenText === "string" && g.whenText.trim(), `${a} · ${p}: a power's ${g.type} needs a whenText, or it lands in the number`);
});

// ── A line reads as a sentence (Decision 241) ───────────────────────────────
const sentenceText = (t, x) => Engine.interactionSentence(t, x).parts.map(p => p.kind === "day" ? p.date : p.kind === "text" ? p.text : p.name).join("");
function sentTable() {
  const t = Engine.newTable("S");
  const bob = Engine.addCastMember(t, { name: "Bob" }).id, gull = Engine.addCastMember(t, { name: "Gull" }).id;
  return { t, bob, gull };
}
const L = (kind, cast, crew, text, date, encounter) => ({ kind, cast: cast.map(id => ({ kind: "cast", id })), crew, text, date, encounter: encounter || null });

test("241: interactionSentence reads each kind, crew first, with the words after the day", () => {
  const { t, bob, gull } = sentTable();
  const day = "2026-10-08";
  eq(sentenceText(t, L("shared", [bob], ["Scott"], "the lake is on fire", day)), "Scott told Bob “the lake is on fire” on 2026-10-08");
  eq(sentenceText(t, L("learned", [bob], ["Scott", "D"], "it is a front", day)), "Scott and D learned from Bob “it is a front” on 2026-10-08");
  eq(sentenceText(t, L("helped", [bob], ["Scott"], "carried the bags", day)), "Scott helped Bob on 2026-10-08: carried the bags");
  eq(sentenceText(t, L("wronged", [bob, gull], ["Scott", "D", "Rook"], "", day)), "Scott, D and Rook wronged Bob and Gull on 2026-10-08");
  eq(sentenceText(t, L("killed", [bob], ["Scott"], "", null)), "Scott killed Bob");
  eq(sentenceText(t, L("fought", [bob], ["Scott"], "2 of 4 Health Levels left.", day)), "Scott fought Bob on 2026-10-08: 2 of 4 Health Levels left.");
  // owes agrees with the crew; owed puts the member first and agrees with the members
  eq(sentenceText(t, L("owes", [bob], ["Scott"], "a favour", day)), "Scott owes Bob on 2026-10-08: a favour");
  eq(sentenceText(t, L("owes", [bob], ["Scott", "D"], "", null)), "Scott and D owe Bob");
  eq(sentenceText(t, L("owed", [bob], ["Scott"], "for the van", day)), "Bob owes Scott on 2026-10-08: for the van");
  eq(sentenceText(t, L("owed", [bob, gull], ["Scott"], "", null)), "Bob and Gull owe Scott");
  // no kind
  eq(sentenceText(t, L(null, [bob], ["Scott"], "met at the pier", day)), "Bob, with Scott, on 2026-10-08: met at the pier");
  eq(sentenceText(t, L(null, [bob], ["Scott"], "met", null)), "Bob, with Scott: met");
  eq(sentenceText(t, L(null, [bob], [], "met", day)), "Bob, on 2026-10-08: met");
});

test("241: interactionSentence — no crew, no member, an unnamed one, a gone one, and the part kinds", () => {
  const { t, bob } = sentTable();
  eq(sentenceText(t, L("shared", [bob], [], "x", null)), "The crew told Bob “x”");
  eq(sentenceText(t, L("helped", [], ["Scott"], "", null)), "Scott helped someone");
  eq(sentenceText(t, L("owed", [], ["Scott"], "", null)), "Someone owes Scott");
  eq(sentenceText(t, L("owed", [bob], [], "", null)), "Bob owes the crew");
  const blank = Engine.addCastMember(t, { name: "" }).id;
  eq(sentenceText(t, L("helped", [blank], ["Scott"], "", null)), "Scott helped them");
  eq(sentenceText(t, L("owed", [blank], ["Scott"], "", null)), "Unnamed owes Scott");
  eq(sentenceText(t, L(null, [blank], ["Scott"], "met", null)), "Unnamed, with Scott: met");
  eq(sentenceText(t, L("owed", [bob], ["Scott"], "", null)), "Bob owes Scott", "a real name is never touched");
  const gone = Engine.addCastMember(t, { name: "Marta" }).id;
  Engine.removeCastMember(t, gone);
  const parts = Engine.interactionSentence(t, { ...L("helped", [bob], ["Scott"], "", "2026-10-08"), cast: [{ kind: "cast", id: gone, name: "Marta" }, { kind: "cast", id: bob }] }).parts;
  eq(parts.filter(p => p.kind === "cast").map(p => [p.name, p.gone]), [["Marta", true], ["Bob", false]]);
  eq(parts.find(p => p.kind === "day"), { kind: "day", date: "2026-10-08" });
  assert.ok(parts.every(p => ["text", "cast", "encounter", "day"].includes(p.kind)));
});

test("241: interactionSentence is total", () => {
  const { t } = sentTable();
  for (const x of [null, undefined, 5, "x", [], {}, { cast: "x" }, { crew: [1, {}] }, { kind: "zap", cast: [null, 3, {}] }, { kind: "fought", encounter: "x" }, { kind: "fought", encounter: { kind: "encounter" } }]) {
    const r = Engine.interactionSentence(t, x);
    assert.ok(Array.isArray(r.parts) && r.parts.length > 0, JSON.stringify(x));
  }
  for (const tt of [null, undefined, {}, { cast: "x", encounters: 7 }])
    assert.ok(Engine.interactionSentence(tt, { kind: "fought", cast: [{ kind: "cast", id: "C-X" }], encounter: { kind: "encounter", id: "EN-AAAAAAAA" } }).parts.length > 0);
});

test("241: a fight's line links its encounter, which follows a rename and survives a removal", () => {
  const { t, bob } = sentTable();
  const e = Engine.addEncounter(t, { name: "Dock fight" }).id;
  const ok = Engine.addInteraction(t, { kind: "fought", cast: [bob], crew: ["Scott"], text: "figures", date: "2026-10-08", encounter: e });
  const nope = Engine.addInteraction(t, { kind: "fought", cast: [bob], crew: ["Scott"], text: "x", encounter: "EN-AAAAAAAA" });
  const x = id => t.interactions.find(i => i.id === id);
  assert.ok(x(ok.id).encounter, "End's caller passed an encounter and the line has no link");
  eq(x(ok.id).encounter, { kind: "encounter", id: e });
  assert.equal(x(nope.id).encounter, null, "an encounter not on the table is no link");
  eq(Engine.linkName(t, x(ok.id).encounter), { name: "Dock fight", gone: false });
  assert.equal(sentenceText(t, x(ok.id)), "Scott fought Bob in Dock fight on 2026-10-08: figures");
  Engine.editEncounter(t, e, { name: "The Pier" });
  eq(Engine.linkName(t, x(ok.id).encounter), { name: "The Pier", gone: false });
  assert.ok(Engine.removeEncounter(t, e).ok);
  eq(x(ok.id).encounter, { kind: "encounter", id: e, name: "The Pier" });
  eq(Engine.linkName(t, x(ok.id).encounter), { name: "The Pier", gone: true });
  assert.equal(sentenceText(t, x(ok.id)), "Scott fought Bob in The Pier on 2026-10-08: figures");
  eq(Engine.linkName(t, { kind: "encounter", id: "EN-AAAAAAAA" }), { name: "An encounter removed", gone: true });
  // only fought and killed name the fight
  assert.equal(sentenceText(t, { ...L("helped", [bob], ["Scott"], "", null), encounter: x(ok.id).encounter }), "Scott helped Bob");
});

test("241: End writes the link on every line it writes, at its realistic worst, and undoes deep-equal", () => {
  const { t } = bigTable();
  const pack = Engine.migratePack(syntheticPack());
  const e = Engine.addEncounter(t, { name: "Dock" }).id;
  const cast = [0, 1, 2].map(i => Engine.addParticipant(t, e, { kind: "cast", id: t.cast[i].id }).id);
  const gulls = [0, 1].map(() => Engine.participantFromEntry(t, e, pack, "gull").id);
  Engine.addParticipant(t, e, { kind: "pc", name: "Wren" });
  assert.ok(Engine.startEncounter(t, e).ok);
  const base = plain(t);
  const rows = {};
  for (const id of cast) rows[id] = { line: true };
  rows[cast[2]] = { line: true, status: "dead" };
  rows[gulls[0]] = { keep: true, line: true, text: "Got away." };
  rows[gulls[1]] = { keep: true, line: true, status: "dead" };
  const r = recorded(t, () => assert.ok(Engine.endEncounter(t, e, { rows }, [pack]).ok), "Ended Dock");
  assert.ok(r.ok);
  const written = t.interactions.slice(0, 5);
  assert.equal(t.interactions.length, 150 + 5);
  assert.ok(written.every(x => x.encounter && x.encounter.id === e && x.encounter.kind === "encounter"), "every line carries the link");
  assert.equal(written.filter(x => x.kind === "killed").length, 2, "the two that died");
  assert.ok(written.every(x => !/Fought them/.test(x.text)), "the text is the figures alone");
  assert.equal(written.find(x => x.text === "Got away.").kind, "fought");
  const size = JSON.stringify(r.entry).length;
  assert.ok(size < 4096, `End is ${size} bytes`);
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
});

test("241: the default text of a fight's line is the figures, then Conditions", () => {
  const { t, e, dezRow } = endTable();
  Engine.participantDamage(t, e, dezRow, 7);
  const hl = Engine.encounterView(t, e, []).rows.find(r => r.row.id === dezRow).health;
  assert.equal(Engine.encounterWrapUp(t, e).rows[0].line, `${hl.levelsLeft} of ${hl.levels} Health Levels left.`);
  Engine.participantAddCondition(t, e, dezRow, { id: "bleeding", location: LOC });
  assert.match(Engine.encounterWrapUp(t, e).rows[0].line, /^\d+ of \d+ Health Levels left; [A-Z][^.]*\.$/);
});

test("241: Who knows what and Find both find a fight's line by its fight", () => {
  const { t, bob } = sentTable();
  const e = Engine.addEncounter(t, { name: "Dock fight" }).id;
  Engine.addInteraction(t, { kind: "fought", cast: [bob], crew: ["Scott"], text: "2 of 4", encounter: e });
  Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "unrelated" });
  eq(Engine.crewView(t, { q: "dock" }).map(g => [g.name, g.interactions.length]), [["Scott", 1]]);
  Engine.editEncounter(t, e, { name: "The Pier" });
  eq(Engine.crewView(t, { q: "pier" }).map(g => g.interactions.length), [1]);
  eq(Engine.crewView(t, { q: "dock" }), []);
  const hits = Engine.tableSearch(t, "Pier");
  assert.ok(JSON.stringify(hits).includes("Fight"), "the Fight field: " + JSON.stringify(hits));
});

test("241: the gate keeps a good encounter link, drops a bad one, and converts nothing", () => {
  const t = Engine.newTable("G");
  const bob = Engine.addCastMember(t, { name: "Bob" }).id;
  const mk = enc => ({ kind: "fought", cast: [{ kind: "cast", id: bob }], crew: ["Scott"], text: "Fought them in Dock.", encounter: enc });
  const bad = ["EN-AAAAAAAA", { kind: "cast", id: bob }, { kind: "encounter", id: "__proto__" }, { kind: "encounter", id: "EN-1" }, [], 5, true];
  const f = Engine.migrateTable({ ...plain(t), interactions: [...bad.map(mk), mk({ kind: "encounter", id: "EN-AAAAAAAA", name: 7 }), mk({ kind: "encounter", id: "EN-AAAAAAAA", name: "Gone", extra: 1 })] });
  const links = f.interactions.map(x => x.encounter);
  eq(links.slice(0, bad.length), bad.map(() => null));
  eq(links[bad.length], { kind: "encounter", id: "EN-AAAAAAAA" }, "a numeric name is dropped, the link kept");
  eq(links[bad.length + 1], { kind: "encounter", id: "EN-AAAAAAAA", name: "Gone" });
  assert.ok(f.interactions.every(x => x.text === "Fought them in Dock." && x.crew[0] === "Scott"), "the neighbours are kept");
  assert.equal(({}).polluted, undefined);
  // a 0.12 table loads with encounter: null on every line and its text untouched
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.12";
  old.interactions = [{ ...mk({ kind: "encounter", id: "EN-AAAAAAAA" }), id: "I-AAAAAAAA" }];
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  assert.equal(m.interactions[0].encounter, null);
  assert.equal(m.interactions[0].text, "Fought them in Dock.");
  // constraint 8: new, add, migrate round-trips
  const r = Engine.newTable("R");
  const c = Engine.addCastMember(r, { name: "Bob" }).id, en = Engine.addEncounter(r, { name: "Dock" }).id;
  Engine.addInteraction(r, { kind: "fought", cast: [c], crew: ["Scott"], text: "x", encounter: en });
  eq(Engine.migrateTable(r).interactions, r.interactions);
});

// ── The gazetteer (Decision 242) and the crew's places (Decision 243) ─────────
const G = () => D.gazetteer;
const gEntry = id => G().entries.find(e => e.id === id);

test("242: the gazetteer holds every Territory, Zone, Site, Business, Faction and place Beyond in 1100", () => {
  const book = readPlaces();
  const want = expectedGazetteer();
  const count = k => G().entries.filter(e => e.kind === k).length;
  eq([book.territories.length, count("territory")], [6, 6]);
  const sum = k => book.territories.reduce((n, t) => n + t[k].length, 0);
  eq([sum("zones"), count("zone")], [34, 34]);
  eq([sum("sites"), count("site")], [17, 17]);
  eq([sum("businesses"), count("business")], [42, 42]);
  eq([sum("factions"), count("faction")], [24, 24]);
  eq([book.beyond.length, count("region")], [11, 11]);
  // by name, kind, Territory, zone and real-world place, in the book's order, with no extras. Ids are not compared:
  // they are permanent (constraint 6), so a rename in the book changes a name here and never an id.
  const names = list => new Map(list.map(e => [e.id, e.name]));
  const strip = (e, n) => ({ kind: e.kind, name: e.name, territory: e.territory ? n.get(e.territory) : null, zone: e.zone ? n.get(e.zone) : null, realWorld: e.realWorld, group: e.group });
  const have = names(G().entries), wantN = names(want.entries);
  eq(G().entries.map(e => strip(e, have)), want.entries.map(e => strip(e, wantN)));
});

test("242: the powers are 1200's and the kinds of ground are 1300's", () => {
  const powers = G().entries.filter(e => e.kind === "power");
  assert.equal(powers.length, 16);
  eq(powers.map(p => [p.group, p.name]), readPowers().map(p => [p.group, p.name]));
  eq([...new Set(powers.map(p => p.group))], ["Corporations", "The Unseen Court", "Other Guys"]);
  assert.equal(powers.filter(p => p.group === "Corporations").length, 5);
  eq(powers.filter(p => p.group === "The Unseen Court").map(p => p.name), ["The Unseen Court", "Vampire", "Werewolf", "Deadmen", "Fae"]);
  assert.equal(powers.filter(p => p.group === "Other Guys").length, 6);
  eq(G().environments.map(e => e.name), readEnvironments());
  eq(G().environments.map(e => e.name), ["Combat Zones", "Genius Loci", "Convergences", "Thin Places", "Gates"]);
  assert.ok(G().entries.every(e => e.bookSource === (e.kind === "power" ? "1200" : "1100")) && G().environments.every(e => e.bookSource === "1300"));
});

test("242: every territory and zone an entry names is one, and every id is unique and shaped", () => {
  const ids = [...G().entries, ...G().environments].map(e => e.id);
  assert.equal(new Set(ids).size, ids.length, "an id repeats");
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  for (const e of G().entries) {
    if (e.territory) assert.equal(gEntry(e.territory)?.kind, "territory", `${e.id}: territory`);
    if (e.zone) {
      const z = gEntry(e.zone);
      assert.equal(z?.kind, "zone", `${e.id}: zone`);
      assert.equal(z.territory, e.territory, `${e.id}: a zone in another Territory`);
    }
    if (["zone", "site", "business", "faction"].includes(e.kind)) assert.ok(e.territory, `${e.id} has no Territory`);
    else assert.equal(e.territory, null, `${e.id}: ${e.kind} has a Territory`);
  }
});

test("242: every id ever shipped is still there, with the entry it named (constraint 6)", () => {
  // tests/gazetteer-ids.json is frozen: append a new entry's id to it, never edit or remove one. The data keeps
  // the book's order, so a new entry may sit anywhere in it; only that every shipped id is still there is checked.
  const frozen = JSON.parse(readFileSync(join(ROOT, "tests", "gazetteer-ids.json"), "utf8"));
  const now = new Set([...G().entries, ...G().environments].map(e => e.id));
  for (const id of frozen) assert.ok(now.has(id), `${id} was shipped and is gone`);
});

test("242: a zone is set only where the book names a listed one", () => {
  assert.equal(gEntry("eclipse").zone, "metro-core");
  assert.equal(gEntry("eclipse").territory, "central-city");
  assert.equal(gEntry("orion-arms").zone, "riverlands");
  assert.equal(gEntry("orion-arms").territory, "north-quarter", "HQ in the Daedalus Belt is a qualifier, not the Territory");
  assert.equal(gEntry("continuum-health").zone, "metro-core");
  assert.equal(gEntry("reclaim-solutions").zone, "delmarva");
  assert.equal(gEntry("southern-syndicate").zone, "lowcountry");
  for (const [id, words] of [["wormwood-swamp", "Okefenokee Swamp, southeast of Atlantix"], ["birmingham-blight", "Birmingham, AL"], ["elysium-fields", "Florida Everglades"]]) {
    assert.equal(gEntry(id).zone, null, id);
    assert.equal(gEntry(id).realWorld, words, id);
    assert.equal(gEntry(id).territory, "southside-consortium");
  }
  assert.equal(gEntry("aegis-defense-solutions-ads").name, "Aegis Defense Solutions (ADS)");
  assert.equal(gEntry("bushido-defenceworks-bdf").name, "Bushido Defenceworks (BDF)");
});

test("242: every summary is one sentence of at most 20 words", () => {
  for (const e of [...G().entries, ...G().environments]) {
    const s = e.summary;
    assert.equal(typeof s, "string", e.id);
    const words = s.trim().split(/\s+/).length;
    assert.ok(words >= 4 && words <= 20, `${e.id}: ${words} words`);
    assert.match(s, /[.]$/, `${e.id}: one sentence ends with a full stop`);
    assert.ok(!/[.!?]\s+[A-Z]/.test(s.replace(/St\. /g, "St ")), `${e.id}: more than one sentence`);
  }
});

test("242: gazetteer(q) keeps an entry by its name, its line or where it sits, and is total", () => {
  const all = Engine.gazetteer();
  assert.equal(all.territories.length, 6);
  assert.equal(all.beyond.length, 11);
  eq(all.powers.map(p => p.group), ["Corporations", "The Unseen Court", "Other Guys"]);
  assert.equal(all.environments.length, 5);
  const metro = Engine.gazetteer({ q: "metro" });
  const cc = metro.territories.find(r => r.entry.id === "central-city");
  assert.ok(cc, "Central City stays while any of its entries match");
  assert.ok(cc.zones.some(z => z.id === "metro-core"));
  assert.ok(cc.sites.some(z => z.id === "central-park") && cc.factions.some(z => z.id === "eclipse") && cc.businesses.some(z => z.id === "nexacorp"), "Metro Core's entries come with it");
  assert.ok(!cc.zones.some(z => z.id === "capital-region"));
  const ec = Engine.gazetteer({ q: "eclipse" });
  eq(ec.territories.map(r => r.entry.id), ["central-city"]);
  eq(ec.territories[0].factions.map(e => e.id), ["eclipse"]);
  assert.equal(Engine.gazetteer({ q: "okefenokee" }).territories[0].sites[0].id, "wormwood-swamp", "a real-world name finds it");
  assert.equal(Engine.gazetteer({ q: "qwertyzzz" }).territories.length, 0);
  for (const f of [null, undefined, 5, "x", [], { q: 5 }, { q: null }]) {
    const r = Engine.gazetteer(f);
    assert.ok(Array.isArray(r.territories) && Array.isArray(r.beyond) && Array.isArray(r.powers) && Array.isArray(r.environments), String(f));
  }
  const had = D.gazetteer;
  try {
    for (const v of [undefined, null, 5, {}, { entries: "x", environments: 3 }]) {
      D.gazetteer = v;
      const r = Engine.gazetteer({ q: "metro" });
      eq([r.territories, r.beyond, r.powers, r.environments], [[], [], [], []]);
      assert.equal(Engine.gazetteerEntry("eclipse"), null);
    }
  } finally { D.gazetteer = had; }
  assert.equal(Engine.gazetteerEntry("eclipse").name, "Eclipse");
  assert.equal(Engine.gazetteerEntry("thin-places").name, "Thin Places");
  for (const v of [null, undefined, 5, {}, [], "__proto__", "constructor"]) assert.equal(Engine.gazetteerEntry(v), null);
});

const placeTable = () => { const t = Engine.newTable("P"); const bob = Engine.addCastMember(t, { name: "Bob" }).id; return { t, bob }; };

test("243: addPlace from an entry takes its territory and zone; a typed one keeps what it's given", () => {
  const { t } = placeTable();
  const cp = Engine.addPlace(t, { from: "central-park" });
  const p = id => t.places.find(x => x.id === id);
  assert.ok(cp.ok && /^PL-[0-9A-HJKMNP-TV-Z]{8}$/.test(cp.id));
  eq([p(cp.id).territory, p(cp.id).zone, p(cp.id).from], ["central-city", "metro-core", { kind: "gazetteer", id: "central-park", name: "Central Park" }]);
  const mc = Engine.addPlace(t, { from: "metro-core" });
  eq([p(mc.id).territory, p(mc.id).zone], ["central-city", "metro-core"]);
  const cc = Engine.addPlace(t, { from: "central-city" });
  eq([p(cc.id).territory, p(cc.id).zone], ["central-city", null]);
  const be = Engine.addPlace(t, { from: "cascadia" });
  eq([p(be.id).territory, p(be.id).zone], [null, null]);
  const typed = Engine.addPlace(t, { name: "The Rookery", territory: "north-quarter", zone: "riverlands", district: "Old Town", neighborhood: "Dock Row", environment: "thin-places", notes: "Dez's place" });
  eq(p(typed.id), { ...p(typed.id), name: "The Rookery", from: null, territory: "north-quarter", zone: "riverlands", district: "Old Town", neighborhood: "Dock Row", environment: "thin-places", notes: "Dez's place" });
  const newest = Engine.addPlace(t, { name: "x" }).id;
  assert.equal(t.places[0].id, newest, "unshifted: newest first");
  for (const from of ["eclipse", "thin-places", "nowhere", 5, {}, [], "__proto__"]) {
    const n = t.places.length;
    const r = Engine.addPlace(t, { from });
    assert.equal(r.ok, false, String(from));
    assert.equal(t.places.length, n, "a refusal adds nothing");
  }
  assert.equal(Engine.addPlace(t, { name: "N", territory: "central-city", zone: "riverlands" }).ok, true);
  assert.equal(t.places[0].zone, null, "a zone in another Territory is not kept");
});

test("243: a territory that doesn't hold the zone clears it", () => {
  const { t } = placeTable();
  const id = Engine.addPlace(t, { from: "central-park" }).id;
  const p = () => t.places.find(x => x.id === id);
  Engine.editPlace(t, id, { territory: "daedalus-belt" });
  eq([p().territory, p().zone], ["daedalus-belt", null]);
  Engine.editPlace(t, id, { territory: "central-city" });
  eq([p().territory, p().zone], ["central-city", null], "it does not come back");
  Engine.editPlace(t, id, { zone: "metro-core" });
  assert.equal(p().zone, "metro-core");
  Engine.editPlace(t, id, { territory: "central-city" });
  assert.equal(p().zone, "metro-core", "the same Territory holds it");
  Engine.editPlace(t, id, { zone: "garden-state" });
  assert.equal(p().zone, null, "a zone the Territory doesn't hold");
  Engine.editPlace(t, id, { zone: "eclipse" });
  assert.equal(p().zone, null, "a Faction in the Territory isn't a Zone");
  Engine.editPlace(t, id, { zone: "central-city" });
  assert.equal(p().zone, null, "nor is the Territory itself");
  Engine.editPlace(t, id, { zone: "metro-core" });
  Engine.editPlace(t, id, { territory: null });
  eq([p().territory, p().zone], [null, null]);
  Engine.editPlace(t, id, { name: "The Ramble", district: "D", neighborhood: "N", environment: "convergences", notes: "n" });
  eq([p().name, p().district, p().neighborhood, p().environment, p().notes], ["The Ramble", "D", "N", "convergences", "n"]);
  Engine.editPlace(t, id, { name: 5, district: null, environment: "Not an id" });
  eq([p().name, p().district, p().environment], ["", "", null]);
  assert.equal(Engine.editPlace(t, "PL-AAAAAAAA", { name: "x" }).ok, false);
});

test("243: placeTitle reads the typed name, then the entry's, then the kept one, then Unnamed place", () => {
  const { t } = placeTable();
  const id = Engine.addPlace(t, { from: "central-park" }).id;
  const p = () => t.places.find(x => x.id === id);
  assert.equal(Engine.placeTitle(t, p()), "Central Park");
  Engine.editPlace(t, id, { name: "  the Ramble " });
  assert.equal(Engine.placeTitle(t, p()), "the Ramble", "as typed, never recased");
  Engine.editPlace(t, id, { name: "" });
  p().from = { kind: "gazetteer", id: "retired-entry", name: "Kept Name" };
  assert.equal(Engine.placeTitle(t, p()), "Kept Name", "an id this data doesn't have reads the kept name");
  p().from = { kind: "gazetteer", id: "retired-entry" };
  assert.equal(Engine.placeTitle(t, p()), "Unnamed place");
  p().from = null;
  assert.equal(Engine.placeTitle(t, p()), "Unnamed place");
  for (const v of [null, undefined, 5, "x", [], {}, { name: 5, from: [] }]) assert.equal(typeof Engine.placeTitle(t, v), "string");
  assert.equal(typeof Engine.placeTitle(null, null), "string");
});

const PL = (t, name) => Engine.addPlace(t, { name }).id;

test("243: a line names a place; its sentence says at, in each kind's position", () => {
  const { t, bob } = placeTable();
  const gull = Engine.addCastMember(t, { name: "Gull" }).id;
  const pier = PL(t, "the Pier");
  const day = "2026-10-08";
  const S = (kind, cast, crew, text, date, enc) => sentenceText(t, { ...L(kind, cast, crew, text, date, enc), place: { kind: "place", id: pier } });
  eq(S("shared", [bob], ["Scott"], "the lake is on fire", day), "Scott told Bob “the lake is on fire” at the Pier on 2026-10-08");
  eq(S("learned", [bob], ["Scott"], "", null), "Scott learned from Bob at the Pier");
  eq(S("helped", [bob], ["Scott"], "carried the bags", day), "Scott helped Bob at the Pier on 2026-10-08: carried the bags");
  eq(S("wronged", [bob, gull], ["Scott"], "", null), "Scott wronged Bob and Gull at the Pier");
  eq(S("killed", [bob], ["Scott"], "", day), "Scott killed Bob at the Pier on 2026-10-08");
  eq(S("owes", [bob], ["Scott", "D"], "a favour", day), "Scott and D owe Bob at the Pier on 2026-10-08: a favour");
  eq(S("owed", [bob], ["Scott"], "for the van", null), "Bob owes Scott at the Pier: for the van");
  eq(S(null, [bob], ["Scott"], "met", day), "Bob, with Scott, at the Pier, on 2026-10-08: met");
  eq(S(null, [bob], [], "met", null), "Bob, at the Pier: met");
  eq(S(null, [bob], ["Scott"], "", null), "Bob, with Scott, at the Pier");
  // a fight comes first, then the place
  const e = Engine.addEncounter(t, { name: "Dock fight" }).id;
  eq(S("fought", [bob], ["Scott"], "2 of 4", day, { kind: "encounter", id: e }), "Scott fought Bob in Dock fight at the Pier on 2026-10-08: 2 of 4");
  // the part carries id, name and gone, and never leads
  const parts = Engine.interactionSentence(t, { ...L("shared", [bob], ["Scott"], "", null), place: { kind: "place", id: pier } }).parts;
  eq(parts.find(p => p.kind === "place"), { kind: "place", id: pier, name: "the Pier", gone: false });
  assert.notEqual(parts[0].kind, "place");
  // added through addInteraction, and the sentence follows a rename
  const ok = Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "x", place: pier });
  const nope = Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "x", place: "PL-AAAAAAAA" });
  const x = id => t.interactions.find(i => i.id === id);
  eq(x(ok.id).place, { kind: "place", id: pier });
  assert.equal(x(nope.id).place, null, "a place not on the table is no link");
  Engine.editPlace(t, pier, { name: "the Ramble" });
  assert.equal(sentenceText(t, x(ok.id)), "Scott told Bob “x” at the Ramble");
  // editInteraction: set, refuse, clear
  assert.equal(Engine.editInteraction(t, ok.id, { place: "PL-AAAAAAAA" }).ok, false);
  assert.equal(Engine.editInteraction(t, ok.id, { place: 5 }).ok, false);
  eq(x(ok.id).place, { kind: "place", id: pier }, "a refusal changes nothing");
  const other = PL(t, "Elsewhere");
  assert.ok(Engine.editInteraction(t, ok.id, { place: other }).ok);
  eq(x(ok.id).place, { kind: "place", id: other });
  assert.ok(Engine.editInteraction(t, ok.id, { place: null }).ok);
  assert.equal(x(ok.id).place, null);
  assert.ok(Engine.editInteraction(t, ok.id, { place: other }).ok);
  assert.ok(Engine.editInteraction(t, ok.id, { text: "y" }).ok);
  eq(x(ok.id).place, { kind: "place", id: other }, "an edit that doesn't name a place leaves it alone");
});

test("243: interactionSentence and linkName are total with a place", () => {
  const { t, bob } = placeTable();
  for (const place of [null, 5, "x", [], {}, { kind: "place" }, { kind: "place", id: 5 }, { kind: "place", id: "PL-AAAAAAAA", name: 7 }, { kind: "cast", id: bob }]) {
    const r = Engine.interactionSentence(t, { ...L("shared", [bob], ["Scott"], "x", null), place });
    assert.ok(Array.isArray(r.parts) && r.parts.length > 0, JSON.stringify(place));
    assert.equal(typeof Engine.linkName(t, place).name, "string");
  }
  for (const tt of [null, undefined, {}, { places: "x" }, { places: [null, 3] }])
    assert.equal(typeof Engine.linkName(tt, { kind: "place", id: "PL-AAAAAAAA" }).name, "string");
});

test("243: removing a place keeps its name in every line, struck, and undo restores it", () => {
  const { t, bob } = placeTable();
  const id = Engine.addPlace(t, { from: "central-park" }).id;
  const a = Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "the lake is on fire", place: id, date: "2026-10-23" }).id;
  Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "elsewhere" });
  const base = plain(t);
  eq(Engine.linkName(t, t.interactions.find(i => i.id === a).place), { name: "Central Park", gone: false });
  const r = recorded(t, () => assert.ok(Engine.removePlace(t, id).ok));
  assert.equal(r.entry.label, "Removed Central Park");
  const link = t.interactions.find(i => i.id === a).place;
  eq(link, { kind: "place", id, name: "Central Park" });
  eq(Engine.linkName(t, link), { name: "Central Park", gone: true });
  eq(Engine.linkName(t, { kind: "place", id: "PL-AAAAAAAA" }), { name: "A place removed", gone: true });
  assert.equal(sentenceText(t, t.interactions.find(i => i.id === a)), "Scott told Bob “the lake is on fire” at Central Park on 2026-10-23");
  assert.equal(t.places.length, 0);
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
  assert.equal(Engine.removePlace(t, "PL-AAAAAAAA").ok, false);
  assert.equal(Engine.removePlace(null, id).ok, false);
});

test("243: placeLines and placeMet read the lines, newest first, each member once", () => {
  const { t, bob } = placeTable();
  const gull = Engine.addCastMember(t, { name: "Gull" }).id;
  const pier = PL(t, "the Pier"), other = PL(t, "Elsewhere");
  const l1 = Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "one", place: pier, date: "2026-10-01" }).id;
  const l2 = Engine.addInteraction(t, { kind: "helped", cast: [gull, bob], crew: ["Scott"], text: "two", place: pier, date: "2026-10-05" }).id;
  Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "three", place: other, date: "2026-10-07" });
  eq(Engine.placeLines(t, pier).map(x => x.id), [l2, l1]);
  eq(Engine.placeMet(t, pier).map(m => m.name), ["Bob", "Gull"], "in the order first met, once each");
  eq(Engine.placeLines(t, "PL-AAAAAAAA"), []);
  eq(Engine.placeMet(t, "PL-AAAAAAAA"), []);
  for (const v of [null, undefined, 5, {}]) { eq(Engine.placeLines(v, pier), []); eq(Engine.placeMet(v, pier), []); }
  assert.equal(JSON.stringify(t.places).includes(l1), false, "no visit is stored on the place");
});

test("243: Find finds a place by any field, and a line by its place; Who knows what too", () => {
  const { t, bob } = placeTable();
  const cp = Engine.addPlace(t, { from: "central-park", district: "Upper West", neighborhood: "Strawberry Fields", environment: "convergences", notes: "ley lines" }).id;
  Engine.editPlace(t, cp, { name: "The Ramble" });
  const line = Engine.addInteraction(t, { kind: "shared", cast: [bob], crew: ["Scott"], text: "met", place: cp }).id;
  const kinds = q => Engine.tableSearch(t, q).map(h => [h.kind, h.field]);
  eq(kinds("ramble"), [["place", "Name"], ["interaction", "Where"]]);   // the name match first (Decision 336)
  eq(kinds("metro core"), [["place", "Zone"]]);
  eq(kinds("central city"), [["place", "Territory"]]);
  eq(kinds("upper west"), [["place", "District"]]);
  eq(kinds("strawberry"), [["place", "Neighborhood"]]);
  eq(kinds("convergences"), [["place", "Ground"]]);
  eq(kinds("ley"), [["place", "Notes"]]);
  const hit = Engine.tableSearch(t, "ramble").find(h => h.kind === "place");
  assert.equal(hit.id, cp);
  assert.equal(hit.title, "The Ramble");
  eq(Engine.crewView(t, { q: "ramble" }).map(g => [g.name, g.interactions.map(x => x.id)]), [["Scott", [line]]]);
  eq(Engine.crewView(t, { q: "central park" }), []);
  // a place from the book with no typed name is found by the book's
  const t2 = Engine.newTable("Q");
  Engine.addPlace(t2, { from: "central-park" });
  eq(Engine.tableSearch(t2, "central park").map(h => [h.kind, h.field]), [["place", "Name"]]);
  // placeList: by title, filtered by words
  const t3 = Engine.newTable("R");
  for (const n of ["Zed's", "alpha", "Beta"]) PL(t3, n);
  eq(Engine.placeList(t3).map(p => p.name), ["alpha", "Beta", "Zed's"]);
  eq(Engine.placeList(t3, { q: "ZED" }).map(p => p.name), ["Zed's"]);
  eq(Engine.placeList(t3, { q: 5 }).length, 3);
  for (const v of [null, undefined, {}, { places: "x" }]) eq(Engine.placeList(v), []);
});

test("243: the activity log names a place", () => {
  const { t } = placeTable();
  let id;
  assert.equal(recorded(t, () => { id = Engine.addPlace(t, { from: "central-park" }).id; }).entry.label, "Added Central Park");
  assert.equal(recorded(t, () => Engine.editPlace(t, id, { district: "Upper West" }), null, { fold: false }).entry.label, "Changed Central Park");
  assert.equal(recorded(t, () => Engine.removePlace(t, id)).entry.label, "Removed Central Park");
  assert.ok(Engine.diffTable(t, { ...plain(t), places: [{ id: "PL-AAAAAAAA", name: "x" }] }).length > 0, "undo can see a place");
  // all three undo, last first
  for (let i = 0; i < 3; i++) assert.ok(Engine.undoTableAction(t).ok);
  assert.equal(t.places.length, 0);
  // a crafted op on places in a file is gated like any other record's
  const good = { seq: 1, date: null, label: "x", patch: [{ path: ["places", 0, "name"], type: "scalar", before: "x" }] };
  const bad = { seq: 2, date: null, label: "y", patch: [{ path: ["placez", 0, "name"], type: "scalar", before: "x" }] };
  const m = Engine.migrateTable({ ...plain(t), audit: [good, bad] });
  eq(m.audit.map(e => e.seq), [1]);
});

test("243: the gate types places and a line's place, keeps an unknown gazetteer id, and converts nothing", () => {
  const base = Engine.newTable("G");
  const bob = Engine.addCastMember(base, { name: "Bob" }).id;
  const raw = [
    null, 5, "x", [], { id: "PL-AAAAAAAA", name: "A", district: 5, neighborhood: null, notes: {}, territory: "central-city", zone: "metro-core", environment: "thin-places", from: { kind: "gazetteer", id: "central-park", name: "Central Park" } },
    { id: "PL-AAAAAAAA", name: "Repeat" },
    { id: "__proto__", name: "Proto" },
    { id: "PL-BBBBBBBB", name: 7, from: [], territory: ["central-city"], zone: 5, environment: "Not An Id", extra: 1 },
    { id: "PL-CCCCCCCC", name: "Newer", from: { kind: "gazetteer", id: "a-newer-entry", name: 9 }, territory: "a-newer-territory" },
    { id: "PL-DDDDDDDD", name: "Odd kind", from: { kind: "pack", id: "x" } },
  ];
  const f = Engine.migrateTable({ ...plain(base), places: raw });
  assert.equal(f.places.length, 6, "junk records are dropped");
  const ids = f.places.map(p => p.id);
  assert.equal(new Set(ids).size, 6);
  assert.ok(ids.every(i => /^PL-[0-9A-HJKMNP-TV-Z]{8}$/.test(i)));
  eq([f.places[0].district, f.places[0].neighborhood, f.places[0].notes], ["", "", ""]);
  eq(f.places[0].from, { kind: "gazetteer", id: "central-park", name: "Central Park" });
  assert.notEqual(f.places[1].id, "PL-AAAAAAAA", "a repeated id is remade");
  assert.notEqual(f.places[2].id, "__proto__");
  eq([f.places[3].name, f.places[3].from, f.places[3].territory, f.places[3].zone, f.places[3].environment, f.places[3].extra], ["", null, null, null, null, 1]);
  eq([f.places[4].from, f.places[4].territory], [{ kind: "gazetteer", id: "a-newer-entry" }, "a-newer-territory"], "an id this data doesn't have is kept, and reads as nothing");
  assert.equal(Engine.placeTitle(f, f.places[4]), "Newer");
  assert.equal(f.places[5].from, null);
  assert.equal(({}).polluted, undefined);
  // a line's place
  const mk = place => ({ kind: "shared", cast: [{ kind: "cast", id: bob }], crew: ["Scott"], text: "x", place });
  const bad = ["PL-AAAAAAAA", { kind: "cast", id: bob }, { kind: "place", id: "__proto__" }, { kind: "place", id: "PL-1" }, [], 5, true, { kind: "place", id: 7 }];
  const g = Engine.migrateTable({ ...plain(base), interactions: [...bad.map(mk), mk({ kind: "place", id: "PL-AAAAAAAA", name: 7 }), mk({ kind: "place", id: "PL-AAAAAAAA", name: "Gone", extra: 1 })] });
  eq(g.interactions.slice(0, bad.length).map(x => x.place), bad.map(() => null));
  eq(g.interactions[bad.length].place, { kind: "place", id: "PL-AAAAAAAA" }, "a numeric name is dropped, the link kept");
  eq(g.interactions[bad.length + 1].place, { kind: "place", id: "PL-AAAAAAAA", name: "Gone" }, "a link to no place is kept");
  // a place link inside cast is still dropped
  const h = Engine.migrateTable({ ...plain(base), interactions: [{ ...mk(null), cast: [{ kind: "place", id: "PL-AAAAAAAA" }, { kind: "cast", id: bob }] }] });
  eq(h.interactions[0].cast, [{ kind: "cast", id: bob }]);
  // a 0.13 table loads with places [] and place null, its text untouched
  const old = plain(base);
  old.meta.tableSchemaVersion = "0.13";
  old.interactions = [{ ...mk(undefined), id: "I-AAAAAAAA", text: "Unchanged." }];
  old.places = "x";
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.places, []);
  assert.equal(m.interactions[0].place, null);
  assert.equal(m.interactions[0].text, "Unchanged.");
  // constraint 8: new, add, migrate round-trips
  const r = Engine.newTable("R");
  const pid = Engine.addPlace(r, { from: "central-park", district: "d", notes: "n" }).id;
  Engine.addInteraction(r, { kind: "shared", cast: [Engine.addCastMember(r, { name: "B" }).id], crew: ["S"], text: "x", place: pid });
  eq(Engine.migrateTable(r), r);
  eq(Engine.migrateTable(Engine.newTable("N")).places, []);
});

test("243: the new readers are total on junk", () => {
  for (const t of [null, undefined, 5, "x", [], {}, { places: "x" }, { places: [null, 3, "x", { name: 5 }] }, { places: {}, interactions: "x" }]) {
    assert.ok(Array.isArray(Engine.placeList(t)));
    assert.ok(Array.isArray(Engine.placeLines(t, "PL-AAAAAAAA")));
    assert.ok(Array.isArray(Engine.placeMet(t, "PL-AAAAAAAA")));
    assert.ok(Array.isArray(Engine.tableSearch(t, "park")));
    assert.equal(typeof Engine.linkName(t, { kind: "place", id: "PL-AAAAAAAA" }).name, "string");
    assert.equal(Engine.editPlace(t, "PL-AAAAAAAA", {}).ok, false);
    assert.equal(Engine.removePlace(t, "PL-AAAAAAAA").ok, false);
  }
  assert.equal(Engine.addPlace(null, {}).ok, false);
});

// ── The crew's factions and clocks (Decisions 244–245) ──────────────────────
const factionTable = () => { const t = Engine.newTable("F"); const bob = Engine.addCastMember(t, { name: "Bob" }).id; return { t, bob }; };

test("244: addFaction from a gazetteer faction or power takes its name and Territory; anything else is refused", () => {
  const { t } = factionTable();
  const e = Engine.addFaction(t, { from: "eclipse" });
  assert.ok(e.ok && /^FA-[0-9A-HJKMNP-TV-Z]{8}$/.test(e.id));
  const f = id => t.factions.find(x => x.id === id);
  eq([f(e.id).from, f(e.id).territory, f(e.id).type, f(e.id).stance, f(e.id).attention], [{ kind: "gazetteer", id: "eclipse", name: "Eclipse" }, "central-city", null, null, null]);
  const power = Engine.gazetteer().powers.flatMap(g => g.entries)[0];
  const p = Engine.addFaction(t, { from: power.id });
  assert.ok(p.ok);
  eq([f(p.id).territory, f(p.id).from.id], [null, power.id]);
  for (const from of ["central-park", "central-city", "thin-places", "nowhere", 5, {}, [], "__proto__"]) {
    const n = t.factions.length;
    assert.equal(Engine.addFaction(t, { from }).ok, false, String(from));
    assert.equal(t.factions.length, n);
  }
  const typed = Engine.addFaction(t, { name: "Vipers", type: "gang", territory: "north-quarter", base: "A garage", stance: -1, attention: "aware", tippingAgainst: ["x"] });
  eq([f(typed.id).name, f(typed.id).type, f(typed.id).territory, f(typed.id).base, f(typed.id).stance, f(typed.id).attention, f(typed.id).tippingAgainst], ["Vipers", "gang", "north-quarter", "A garage", -1, "aware", ["x"]]);
  assert.equal(t.factions[0].id, typed.id, "unshifted: newest first");
  assert.equal(Engine.addFaction(null, {}).ok, false);
});

test("244: the type, stance and attention ids are frozen", () => {
  // These are written to .shadows-table.json files. A label may change; these never do.
  eq(Engine.FACTION_TYPES, ["gang", "corp", "government", "cult", "collective", "other"]);
  eq(Engine.FACTION_ATTENTION, ["neutral", "aware", "active"]);
  eq(Engine.FACTION_STANCES, [-2, -1, 0, 1, 2]);
  eq(Engine.FACTION_FROM_KINDS, ["faction", "power"]);
  const base = Engine.newTable("G");
  const mk = x => ({ id: "FA-AAAAAAAA", name: "x", ...x });
  const gate = x => Engine.migrateTable({ ...plain(base), factions: [mk(x)] }).factions[0];
  for (const v of ["hostile", "Gang", ["gang"], 5, {}, null]) assert.equal(gate({ type: v }).type, null, JSON.stringify(v));
  for (const v of [3, -3, 1.5, "1", "x", [], {}, null, true, 1e9]) assert.equal(gate({ stance: v }).stance, null, JSON.stringify(v));
  for (const v of ["hostile", "Aware", ["aware"], 1, null]) assert.equal(gate({ attention: v }).attention, null, JSON.stringify(v));
  for (const v of Engine.FACTION_TYPES) assert.equal(gate({ type: v }).type, v);
  for (const v of [-2, -1, 0, 1, 2]) assert.equal(gate({ stance: v }).stance, v);
  for (const v of ["neutral", "aware", "active"]) assert.equal(gate({ attention: v }).attention, v);
  // the writers gate the same way
  const { t } = factionTable();
  const id = Engine.addFaction(t, { name: "A" }).id;
  Engine.editFaction(t, id, { type: "gang", stance: 2, attention: "active" });
  eq([t.factions[0].type, t.factions[0].stance, t.factions[0].attention], ["gang", 2, "active"]);
  Engine.editFaction(t, id, { type: "hostile", stance: 3, attention: "hostile" });
  eq([t.factions[0].type, t.factions[0].stance, t.factions[0].attention], [null, null, null]);
});

test("244: factionTitle reads the typed name, then the entry's, then the kept one, then Unnamed faction", () => {
  const { t } = factionTable();
  const id = Engine.addFaction(t, { from: "eclipse" }).id;
  const f = () => t.factions.find(x => x.id === id);
  assert.equal(Engine.factionTitle(t, f()), "Eclipse");
  Engine.editFaction(t, id, { name: "The Eclipse Gang" });
  assert.equal(Engine.factionTitle(t, f()), "The Eclipse Gang");
  Engine.editFaction(t, id, { name: "  " });
  f().from = { kind: "gazetteer", id: "a-newer-entry", name: "Kept" };
  assert.equal(Engine.factionTitle(t, f()), "Kept");
  f().from = null;
  assert.equal(Engine.factionTitle(t, f()), "Unnamed faction");
  for (const x of [null, undefined, 5, "x", [], {}, { name: 5 }]) assert.equal(Engine.factionTitle(t, x), "Unnamed faction");
});

test("244: a key NPC is a cast link; removing the member keeps their name, and undo restores the link", () => {
  const { t, bob } = factionTable();
  const blank = Engine.addCastMember(t, { name: "" }).id;
  const id = Engine.addFaction(t, { from: "eclipse" }).id;
  assert.ok(Engine.editFaction(t, id, { addKey: bob }).ok);
  assert.ok(Engine.editFaction(t, id, { addKey: blank }).ok);
  assert.ok(Engine.editFaction(t, id, { addKey: bob }).ok, "twice is once");
  assert.equal(t.factions[0].keyNpcs.length, 2);
  assert.equal(Engine.editFaction(t, id, { addKey: "C-AAAAAAAA" }).ok, false, "only a member on the table");
  assert.equal(Engine.editFaction(t, id, { addKey: "__proto__" }).ok, false);
  eq(Engine.linkName(t, t.factions[0].keyNpcs[0]), { name: "Bob", gone: false });
  const base = plain(t);
  const r = recorded(t, () => assert.ok(Engine.removeCastMember(t, bob).ok));
  assert.ok(r.ok);
  eq(t.factions[0].keyNpcs[0], { kind: "cast", id: bob, name: "Bob" });
  eq(Engine.linkName(t, t.factions[0].keyNpcs[0]), { name: "Bob", gone: true });
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
  eq(Engine.linkName(t, t.factions[0].keyNpcs[0]), { name: "Bob", gone: false });
  Engine.removeCastMember(t, blank);
  eq(t.factions[0].keyNpcs[1], { kind: "cast", id: blank }, "a blank name leaves no name");
  eq(Engine.linkName(t, t.factions[0].keyNpcs[1]), { name: "Someone removed", gone: true });
  Engine.editFaction(t, id, { removeKey: bob });
  assert.equal(t.factions[0].keyNpcs.length, 1);
});

test("244: Tied by affiliation reads the cast, folded, and stores nothing", () => {
  const { t, bob } = factionTable();
  Engine.editCastMember(t, Engine.addCastMember(t, { name: "Ann" }).id, { affiliations: ["ECLIPSE"] });
  Engine.editCastMember(t, Engine.addCastMember(t, { name: "Cy" }).id, { affiliations: ["Eclipse’s"] });
  Engine.editCastMember(t, bob, { affiliations: ["eclipse"] });
  const id = Engine.addFaction(t, { from: "eclipse" }).id;
  eq(Engine.factionAffiliated(t, id).map(n => n.name), ["Ann", "Bob"]);
  Engine.editFaction(t, id, { addKey: bob });
  eq(Engine.factionAffiliated(t, id).map(n => n.name), ["Ann"], "a key NPC isn't listed twice");
  const before = plain(t);
  Engine.factionAffiliated(t, id);
  eq(t, before, "the read writes nothing");
  assert.deepEqual(Object.keys(t.factions[0]).sort(), ["attention", "base", "created", "from", "id", "keyNpcs", "name", "notes", "reach", "stance", "territory", "tippingAgainst", "tippingFor", "type", "updated", "wants"]);
  eq(Engine.factionAffiliated(t, "FA-AAAAAAAA"), []);
});

test("244: Find finds a faction by any field", () => {
  const { t, bob } = factionTable();
  const id = Engine.addFaction(t, { from: "eclipse", type: "gang", base: "Dockside lofts", wants: "the harbour", reach: "muscle", tippingFor: ["pays them"], tippingAgainst: ["the crew talks to NCPD"], notes: "watching" }).id;
  Engine.editFaction(t, id, { addKey: bob });
  const find = q => Engine.tableSearch(t, q).filter(h => h.kind === "faction");
  for (const [q, field] of [["ncpd", "Against the crew"], ["bob", "Key NPC"], ["gang", "Type"], ["lofts", "Base"], ["central city", "Territory"], ["muscle", "Reach"], ["harbour", "Wants"], ["pays", "For the crew"], ["watching", "Notes"], ["eclipse", "Name"]]) {
    const h = find(q);
    assert.equal(h.length, 1, q);
    assert.equal(h[0].id, id);
    assert.equal(h[0].field, field, q);
    assert.equal(h[0].title, "Eclipse");
  }
  eq(find("zzzz"), []);
});

test("244: the gate types factions and converts nothing", () => {
  const base = Engine.newTable("G");
  const bob = Engine.addCastMember(base, { name: "Bob" }).id;
  Engine.editCastMember(base, bob, { affiliations: ["Eclipse"] });
  const raw = [
    null, 5, "x", [],
    { id: "FA-AAAAAAAA", name: "A", base: 5, wants: 7, reach: null, notes: {}, type: "gang", territory: "central-city", stance: 2, attention: "active",
      from: { kind: "gazetteer", id: "eclipse", name: "Eclipse" }, keyNpcs: [{ kind: "cast", id: bob }, { kind: "place", id: "PL-AAAAAAAA" }, { kind: "cast", id: "C-AAAAAAAA", name: "Gone" }, [], "x", { kind: "cast", id: bob, name: 7 }],
      tippingFor: ["a", 5, null, "", { x: 1 }], tippingAgainst: "single" },
    { id: "FA-AAAAAAAA", name: "Repeat" },
    { id: "__proto__", name: "Proto" },
    { id: "FA-BBBBBBBB", name: 7, from: { kind: "place", id: "central-park" }, type: ["gang"], territory: ["x"], keyNpcs: "x", extra: 1 },
    { id: "FA-CCCCCCCC", from: { kind: "gazetteer", id: "Not An Id", name: 5 } },
  ];
  const f = Engine.migrateTable({ ...plain(base), factions: raw });
  assert.equal(f.factions.length, 5, "junk records are dropped");
  assert.equal(new Set(f.factions.map(x => x.id)).size, 5);
  assert.ok(f.factions.every(x => /^FA-[0-9A-HJKMNP-TV-Z]{8}$/.test(x.id)));
  const a = f.factions[0];
  eq([a.base, a.wants, a.reach, a.notes], ["", "", "", ""]);
  eq([a.type, a.territory, a.stance, a.attention, a.from], ["gang", "central-city", 2, "active", { kind: "gazetteer", id: "eclipse", name: "Eclipse" }]);
  eq(a.keyNpcs, [{ kind: "cast", id: bob }, { kind: "cast", id: "C-AAAAAAAA", name: "Gone" }, { kind: "cast", id: bob }], "a link to nobody is kept; a place-kind link is no link");
  eq(a.tippingFor, ["a", ""], "strings only; a blank row is kept");
  eq(a.tippingAgainst, ["single"]);
  assert.notEqual(f.factions[1].id, "FA-AAAAAAAA", "a repeated id is remade");
  assert.notEqual(f.factions[2].id, "__proto__");
  eq([f.factions[3].name, f.factions[3].from, f.factions[3].type, f.factions[3].territory, f.factions[3].keyNpcs, f.factions[3].extra], ["", null, null, null, [], 1]);
  assert.equal(f.factions[4].from, null);
  assert.equal(({}).polluted, undefined);
  // a 0.14 table loads with factions and clocks [], every affiliation untouched
  const old = plain(base);
  old.meta.tableSchemaVersion = "0.14";
  old.factions = "x"; old.clocks = 5;
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq([m.factions, m.clocks], [[], []]);
  eq(m.cast[0].affiliations, ["Eclipse"]);
  // constraint 8: new, add, migrate round-trips
  const r = Engine.newTable("R");
  const fid = Engine.addFaction(r, { from: "eclipse", type: "cult", stance: 1, tippingFor: ["x"] }).id;
  Engine.editFaction(r, fid, { addKey: Engine.addCastMember(r, { name: "B" }).id });
  Engine.addClock(r, { on: { kind: "faction", id: fid }, name: "Heat", segments: 6, filled: 2, advances: "a", whenFull: "b" });
  eq(Engine.migrateTable(r), r);
  eq([Engine.migrateTable(Engine.newTable("N")).factions, Engine.migrateTable(Engine.newTable("N")).clocks], [[], []]);
});

test("244: the new faction readers are total on junk", () => {
  for (const t of [null, undefined, 5, "x", [], {}, { factions: "x", clocks: "x", cast: 5 }, { factions: [null, 3, "x", { name: 5, keyNpcs: 7 }], clocks: [null, { on: 5 }] }]) {
    assert.ok(Array.isArray(Engine.factionList(t)));
    assert.ok(Array.isArray(Engine.factionList(t, { q: "x" })));
    assert.ok(Array.isArray(Engine.factionsKeyFor(t, "C-AAAAAAAA")));
    assert.ok(Array.isArray(Engine.factionAffiliated(t, "FA-AAAAAAAA")));
    assert.ok(Array.isArray(Engine.clocksOn(t, { kind: "faction", id: "FA-AAAAAAAA" })));
    assert.ok(Array.isArray(Engine.tableSearch(t, "ab")));
    for (const bad of [null, 5, "x", {}, []]) {
      assert.ok(Array.isArray(Engine.clocksOn(t, bad)));
      assert.equal(Engine.editFaction(t, bad, {}).ok, false);
      assert.equal(Engine.removeFaction(t, bad).ok, false);
      assert.equal(Engine.editClock(t, bad, {}).ok, false);
      assert.equal(Engine.removeClock(t, bad).ok, false);
    }
  }
  assert.equal(Engine.addClock(null, {}).ok, false);
});

test("245: a clock's segments are 2 to 12 and filled stays inside them", () => {
  const { t } = factionTable();
  const fid = Engine.addFaction(t, { name: "A" }).id;
  const on = { kind: "faction", id: fid };
  const gate = x => Engine.migrateTable({ ...plain(t), clocks: [{ id: "CK-AAAAAAAA", on, ...x }] }).clocks[0];
  for (const [s, want] of [[1, 4], [13, 4], ["6", 6], [2, 2], [12, 12], [3.5, 4], ["1e9", 4], [{}, 4], [null, 4], [undefined, 4]]) assert.equal(gate({ segments: s }).segments, want, JSON.stringify(s));
  for (const [fl, want] of [[-1, 0], [9, 4], [2, 2], ["3", 3], [{}, 0], [1.5, 0], [null, 0]]) assert.equal(gate({ segments: 4, filled: fl }).filled, want, JSON.stringify(fl));
  const c = Engine.addClock(t, { on, name: "Heat", segments: 99, filled: 99 }).id;
  eq([t.clocks[0].segments, t.clocks[0].filled], [4, 4]);
  Engine.editClock(t, c, { segments: 3 });
  eq([t.clocks[0].segments, t.clocks[0].filled], [3, 3], "shrinking pulls filled in");
  Engine.editClock(t, c, { filled: 99 });
  assert.equal(t.clocks[0].filled, 3);
  Engine.editClock(t, c, { filled: -5 });
  assert.equal(t.clocks[0].filled, 0);
  Engine.editClock(t, c, { segments: 12, filled: 7 });
  eq([t.clocks[0].segments, t.clocks[0].filled], [12, 7]);
  Engine.editClock(t, c, { segments: 1 });
  eq([t.clocks[0].segments, t.clocks[0].filled], [4, 4]);
});

test("245: a clock is owned by a faction; removing the faction removes its clocks, and one undo restores both", () => {
  const { t } = factionTable();
  const fid = Engine.addFaction(t, { from: "eclipse" }).id;
  const other = Engine.addFaction(t, { name: "Other" }).id;
  const on = { kind: "faction", id: fid };
  Engine.addClock(t, { on, name: "One" }); Engine.addClock(t, { on, name: "Two" });
  Engine.addClock(t, { on: { kind: "faction", id: other }, name: "Theirs" });
  eq(Engine.clocksOn(t, on).map(c => c.name), ["One", "Two"], "oldest first");
  const base = plain(t);
  const r = recorded(t, () => assert.ok(Engine.removeFaction(t, fid).ok));
  assert.equal(r.entry.label, "Removed Eclipse");
  eq(t.clocks.map(c => c.name), ["Theirs"]);
  assert.equal(t.audit.length, 1, "one entry covers its clocks");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
  eq(Engine.clocksOn(t, on).map(c => c.name), ["One", "Two"]);
  assert.equal(Engine.removeClock(t, t.clocks[0].id).ok, true);
  assert.equal(Engine.removeClock(t, "CK-AAAAAAAA").ok, false);
});

test("245: addClock refuses an owner that isn't a faction on the table", () => {
  const { t, bob } = factionTable();
  const fid = Engine.addFaction(t, { name: "A" }).id;
  for (const on of [null, undefined, {}, { kind: "faction", id: "FA-AAAAAAAA" }, { kind: "place", id: fid }, { kind: "cast", id: bob }, fid, [], 5, { kind: "faction", id: "__proto__" }]) {
    assert.equal(Engine.addClock(t, { on }).ok, false, JSON.stringify(on));
  }
  assert.equal(t.clocks.length, 0);
  assert.ok(Engine.addClock(t, { on: { kind: "faction", id: fid } }).ok);
});

test("245: Find finds a clock by its words and gives its owner", () => {
  const { t } = factionTable();
  const fid = Engine.addFaction(t, { from: "eclipse" }).id;
  const cid = Engine.addClock(t, { on: { kind: "faction", id: fid }, name: "Eclipse notices", advances: "each job in Metro Core", whenFull: "they send someone" }).id;
  const orphan = plain(t); orphan.clocks.push({ id: "CK-BBBBBBBB", name: "Lost", on: { kind: "faction", id: "FA-AAAAAAAA" } });
  const h = Engine.tableSearch(t, "send someone").filter(x => x.kind === "clock");
  eq(h.map(x => [x.id, x.field, x.title, x.owner]), [[cid, "When full", "Eclipse notices", fid]]);
  eq(Engine.tableSearch(t, "metro core").filter(x => x.kind === "clock").map(x => x.field), ["Advances"]);
  eq(Engine.tableSearch(orphan, "lost").filter(x => x.kind === "clock"), [], "a clock with no faction on the table is shown nowhere");
});

test("245: the activity log names a clock and a faction, and a crafted op on them is gated like any record's", () => {
  const { t } = factionTable();
  let id, cid;
  assert.equal(recorded(t, () => { id = Engine.addFaction(t, { from: "eclipse" }).id; }).entry.label, "Added Eclipse");
  assert.equal(recorded(t, () => { cid = Engine.addClock(t, { on: { kind: "faction", id }, name: "Eclipse notices the crew" }).id; }).entry.label, "Added Eclipse notices the crew");
  assert.equal(recorded(t, () => Engine.editClock(t, cid, { filled: 1 }), null, { fold: false }).entry.label, "Changed Eclipse notices the crew");
  assert.equal(recorded(t, () => Engine.editFaction(t, id, { base: "x" }), null, { fold: false }).entry.label, "Changed Eclipse");
  assert.equal(recorded(t, () => Engine.removeClock(t, cid)).entry.label, "Removed Eclipse notices the crew");
  assert.ok(Engine.diffTable(t, { ...plain(t), clocks: [{ id: "CK-AAAAAAAA", name: "x" }] }).length > 0, "undo can see a clock");
  assert.ok(Engine.diffTable(t, { ...plain(t), factions: [{ id: "FA-AAAAAAAA", name: "x" }] }).length > 0, "undo can see a faction");
  for (let i = 0; i < 5; i++) assert.ok(Engine.undoTableAction(t).ok);
  eq([t.factions, t.clocks], [[], []]);
  const mk = (seq, coll) => ({ seq, date: null, label: "x", patch: [{ path: [coll, 0, "name"], type: "scalar", before: "x" }] });
  const m = Engine.migrateTable({ ...plain(t), audit: [mk(1, "factions"), mk(2, "clocks"), mk(3, "factionz"), mk(4, "clockz")] });
  eq(m.audit.map(e => e.seq), [1, 2]);
});

// ── Weapon damage types (loadout-and-gear L1, W69) ─────────────────────

test("L1 3 (engine): every weapon's damage type is the book's word, and an untyped weapon is flagged or does no damage", () => {
  // A weapon's damageType is the book's display word: "Normal" (melee and Martial Arts) is the book's
  // own and isn't a damageTypes name; every other value is one, by name.
  const names = D.damageTypes.map(t => t.name);
  assert.ok(D.weapons.length > 0);
  for (const w of D.weapons) {
    if (w.damageType === undefined) {
      assert.ok(!w.damage || (w.flagged && /\bF\d+\b/.test(w.flagNote || "")), `${w.name} deals damage, has no damage type, and isn't flagged under an F-number`);
    } else {
      assert.ok(w.damageType === "Normal" || names.includes(w.damageType), `${w.name}'s damage type "${w.damageType}" isn't a damage type's name or the book's Normal`);
    }
  }
});

// ── L2: a custom weapon reads like the catalog's ───────────────────────
function zipGun(extra = {}) {
  const ch = subject({ bod: 5 });
  ch.skills.handguns = { rank: 3, ipe: 0 };
  ch.weapons.push(Object.assign({ custom: true, name: "Zip gun", damage: "BOD+3", rof: "S", capacity: "4", ammo: "", features: "", notes: "", roundsSpent: 0 }, extra));
  return ch;
}

test("L2 1 (engine): a custom weapon typed Handguns attacks with Handguns, the same number a catalog handgun shows", () => {
  const ch = zipGun({ category: "handguns" });
  const line = Engine.weaponLine(ch, 0);
  assert.equal(line.category, "handguns");
  assert.equal(line.skill.id, "handguns");
  Engine.addLoadout(ch, "weapons", "cheapshot");
  const cat = Engine.weaponLine(ch, 1);
  assert.equal(typeof line.attack, "number");
  assert.equal(line.attack, cat.attack, "a custom handgun doesn't attack as a catalog one does");
  assert.equal(line.attack, 8);
  const bare = Engine.weaponLine(zipGun(), 0);
  assert.equal(bare.skill, null);
  assert.equal(bare.attack, null);
});

test("L2 2 (engine): a custom weapon's damage reads as the book's: BOD+3 is BOD + 3, a number is fixed, anything else is text", () => {
  const read = d => { const l = Engine.weaponLine(zipGun({ damage: d }), 0); return [l.damage, l.damageFormula]; };
  assert.deepEqual(read("BOD+3"), [8, "BOD+3"]);
  assert.deepEqual(read("8"), [8, null]);
  assert.deepEqual(read("2d6"), [null, "2d6"]);
  assert.deepEqual(read(""), [null, null]);
  assert.deepEqual(read("8 plus"), [null, "8 plus"], "a digits-only rule widened to text with a number in it");
  assert.equal(JSON.stringify(Engine.weaponDamage(zipGun(), "8")), JSON.stringify({ value: 8, formula: null }));
});

test("L2 3 (engine): a custom weapon's damage type, range and ACC are its picks, and its damage type reads by name", () => {
  const l = Engine.weaponLine(zipGun({ damageType: "ballistic", range: "Short", acc: 2 }), 0);
  assert.equal(l.damageType, "Ballistic");
  assert.equal(l.range, "Short");
  assert.equal(l.acc, 2);
  const bad = Engine.weaponLine(zipGun({ damageType: "elemental", range: "Low", acc: 2 }), 0);
  assert.equal(bad.damageType, null, "a magical damage type was read");
  assert.equal(bad.range, null, "the catalog's word was read as a band");
  const none = Engine.weaponLine(zipGun(), 0);
  assert.deepEqual([none.damageType, none.range, none.acc], [null, null, null]);
  // The bands agree with the quick reference's table (the book's half is L2 3b, in rules.test.mjs).
  const bands = D.weaponRules.rangeBands;
  const ref = D.gmReference.panels.find(p => p.id === "modifiers").parts.find(p => p.title === "Range bands");
  assert.deepEqual(bands, ref.columns, "weaponRules.rangeBands and the quick reference's Range bands disagree");
});

test("L2 4 (engine): every weapon type names a Skill, and every catalog weapon's Skill is its type's", () => {
  const cats = new Map(D.weaponCategories.map(c => [c.id, c]));
  for (const c of D.weaponCategories) assert.ok(Engine.skillById(c.skill), `${c.id}: skill "${c.skill}" isn't a Skill`);
  for (const w of D.weapons) assert.equal(w.skill, cats.get(w.category).skill, `${w.id}: its Skill isn't ${w.category}'s`);
  // …and the engine reads it: every type, picked on a custom row, attacks with that Skill.
  for (const c of D.weaponCategories) {
    const l = Engine.weaponLine(zipGun({ category: c.id }), 0);
    assert.equal(l.skill.id, c.skill, `${c.id}: the custom line doesn't read its type's Skill`);
  }
});

test("L2 5 (engine): junk in a custom weapon's picks reads as empty, from a file and from a call", () => {
  const junk = { category: "__proto__", damageType: "x", range: "Low", acc: -1 };
  const m = Engine.migrate(zipGun(junk));
  for (const k of Object.keys(junk)) assert.ok(!Object.hasOwn(m.weapons[0], k), `${k} survived migrate()`);
  assert.equal(JSON.stringify(Engine.migrate(JSON.parse(JSON.stringify(m))).weapons), JSON.stringify(m.weapons));
  for (const acc of ["2", 1.5, NaN, {}, null, -1, Infinity]) {
    const r = Engine.migrate(zipGun({ acc }));
    assert.ok(!Object.hasOwn(r.weapons[0], "acc"), `acc ${String(acc)} survived migrate()`);
  }
  for (const [k, v] of [["category", "constructor"], ["category", {}], ["damageType", "elemental"], ["damageType", "toString"], ["range", "Medium "], ["range", 3]]) {
    const r = Engine.migrate(zipGun({ [k]: v }));
    assert.ok(!Object.hasOwn(r.weapons[0], k), `${k} ${String(v)} survived migrate()`);
    assert.doesNotThrow(() => Engine.weaponLine(zipGun({ [k]: v }), 0));
  }
  // …and from a call
  const ch = zipGun();
  const was = JSON.stringify(ch.weapons);
  for (const [f, v] of [["category", "__proto__"], ["category", "nope"], ["damageType", "elemental"], ["damageType", "spirit"], ["damageType", "x"],
    ["range", "Low"], ["range", "short"], ["acc", -1], ["acc", 1.5], ["acc", "2"], ["acc", NaN], ["acc", {}], ["skill", "handguns"], ["name", "x"], ["type", "x"], ["category", 5]]) {
    const r = Engine.setCustomWeapon(ch, 0, f, v);
    assert.equal(r.ok, false, `${f} ← ${String(v)} was accepted`);
    assert.equal(typeof r.why, "string");
    assert.equal(JSON.stringify(ch.weapons), was, `${f} ← ${String(v)} wrote on a refusal`);
  }
  Engine.addLoadout(ch, "weapons", "cheapshot");
  assert.equal(Engine.setCustomWeapon(ch, 1, "category", "handguns").ok, false, "a catalog row took a pick");
  assert.equal(Engine.setCustomWeapon(ch, 7, "category", "handguns").ok, false);
  assert.equal(Engine.setCustomWeapon(ch, -1, "acc", 1).ok, false);
  assert.equal(Engine.setCustomWeapon(null, 0, "acc", 1).ok, false);
  // good picks, then cleared
  for (const [f, v] of [["category", "handguns"], ["damageType", "blade"], ["range", "Extreme"], ["acc", 0], ["acc", 3]])
    assert.equal(JSON.stringify(Engine.setCustomWeapon(ch, 0, f, v)), JSON.stringify({ ok: true, field: f, value: v }));
  assert.equal(ch.weapons[0].acc, 3);
  for (const f of ["category", "damageType", "range", "acc"]) {
    assert.equal(Engine.setCustomWeapon(ch, 0, f, "").ok, true);
    assert.ok(!Object.hasOwn(ch.weapons[0], f), `${f} wasn't cleared`);
  }
  assert.equal(Engine.setCustomWeapon(ch, 0, "acc", null).ok, true);
  // a custom row with all four picks round-trips
  const full = Engine.migrate(zipGun({ category: "handguns", damageType: "ballistic", range: "Short", acc: 1 }));
  assert.equal(full.weapons[0].category, "handguns");
  assert.equal(JSON.stringify(Engine.migrate(JSON.parse(JSON.stringify(full)))), JSON.stringify(full));
  // totality: a non-object row, a bad index
  const odd = zipGun(); odd.weapons.push(null, 5, "x");
  for (let i = -2; i < 6; i++) assert.doesNotThrow(() => { Engine.setCustomWeapon(odd, i, "acc", 1); Engine.weaponLine(odd, i); });
});

test("L2 6 (engine): migrate to 0.30 keeps a saved type as text, shows it until a type is picked, and adds nothing", () => {
  const old = zipGun({ type: "pistol", name: "Old iron" });
  old.meta.schemaVersion = "0.28";
  const m = Engine.migrate(old);
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.equal(m.weapons[0].type, "pistol");
  for (const k of ["category", "damageType", "range", "acc"]) assert.ok(!Object.hasOwn(m.weapons[0], k), `migrate added ${k}`);
  assert.equal(Engine.weaponLine(m, 0).typeText, "pistol");
  Engine.setCustomWeapon(m, 0, "category", "handguns");
  assert.equal(Engine.weaponLine(m, 0).typeText, null);
  assert.equal(m.weapons[0].type, "pistol", "a pick cleared the saved type");
  Engine.setCustomWeapon(m, 0, "category", "");
  assert.equal(m.weapons[0].type, "pistol");
  assert.equal(Engine.weaponLine(m, 0).typeText, "pistol");
  const fresh = Engine.newCharacter();
  Engine.addCustomLoadout(fresh, "weapons");
  assert.ok(!Object.hasOwn(fresh.weapons[0], "type"), "a new custom weapon carries a type");
});

// ── L3: worn armor and gear in use carry modifiers ─────────────────────
function l3Char(base = 5) {
  const ch = subject({ base });
  ch.stats.TECH.base = 8;
  ch.skills.handguns = { rank: 3, ipe: 0 };
  return ch;
}
const l3Have = (ch, kind, id) => { const r = Engine.addLoadout(ch, kind, id); assert.equal(r.ok, true, `${id} was refused`); return r.index; };
const interfaceCheck = ch => Engine.skillLine(ch, "interface");
const DECKS = [["smart-deck-i", 1], ["smart-deck-ii", 2], ["smart-deck-iii", 3]];
const smartLinkIds = () => D.weapons.filter(w => (w.features || []).includes("SMART Link")).map(w => w.id);
function allWeapons(ch) { D.weapons.forEach(w => ch.weapons.push({ id: w.id, notes: "" })); return ch; }
const customRow = extra => Object.assign({ custom: true, name: "Row", damage: "3", rof: "S", capacity: "", ammo: "", features: "", notes: "", roundsSpent: 0 }, extra);
// The gloves' grants, replaced for one test.
const withGloves = (grants, fn) => { let out; withData(D.armor.find(a => a.id === "smartlink-gloves"), "grants", grants, () => { out = fn(); }); return out; };

test("L3 1 (engine): a Smart Deck in use adds to Interface's check, an untrained one without its Synergy, and its rank, price and caps don't move", () => {
  for (const [id, n] of DECKS) {
    for (const rank of [0, 2]) {
      const ch = l3Char();
      if (rank) ch.skills.interface = { rank, ipe: 0 };
      const bare = interfaceCheck(ch), at = l3Have(ch, "gear", id);
      assert.equal(interfaceCheck(ch).checkBonus, bare.checkBonus, `${id}: carried counted`);
      assert.equal(Engine.setInUse(ch, at, true).ok, true);
      const on = interfaceCheck(ch);
      assert.equal(on.checkBonus, bare.checkBonus + n, `${id} rank ${rank}`);
      assert.equal(on.rank, rank);
      assert.equal(on.trained, rank > 0);
      assert.deepEqual(on.breakdown.synergy, bare.breakdown.synergy, "the deck moved the Synergy");
      assert.ok(on.breakdown.traitParts.some(p => p.amount === n && /SMART Deck/.test(p.name)), "traitParts doesn't name the deck");
      const req = { id: "l3-probe", prerequisites: { skills: { all: [["interface", 1]] } } };
      const read = () => [Engine.ipCost(ch, "skill", "interface"), Engine.canBoost(ch, "skill", "interface"), Engine.skillRankCap(ch, "interface"), Engine.majorPrereqs(ch, req).ok];
      const withDeck = read();
      assert.equal(Engine.setInUse(ch, at, false).ok, true);
      assert.equal(interfaceCheck(ch).checkBonus, bare.checkBonus, "put away didn't take it off");
      assert.deepEqual(read(), withDeck, "rank, price or caps moved with the deck in use");
    }
  }
});

test("L3 2 (engine): worn and in-use modifiers stack, and a row counts once however many it holds", () => {
  const ch = l3Char(), bare = interfaceCheck(ch).checkBonus;
  Engine.setInUse(ch, l3Have(ch, "gear", "smart-deck-i"), true);
  Engine.setInUse(ch, l3Have(ch, "gear", "smart-deck-iii"), true);
  assert.equal(interfaceCheck(ch).checkBonus, bare + 4);
  const two = l3Char();
  l3Have(two, "gear", "smart-deck-ii");
  const at = l3Have(two, "gear", "smart-deck-ii");
  assert.equal(two.gear.length, 1);
  assert.equal(two.gear[0].qty, 2);
  Engine.setInUse(two, at, true);
  assert.equal(interfaceCheck(two).checkBonus, bare + 2);
});

test("L3 3 (engine): SMARTLink Gloves worn add 2 ACC to every SMART Link weapon and to nothing else", () => {
  const ch = allWeapons(l3Char());
  const main = D.weapons.map((w, i) => { const l = JSON.parse(JSON.stringify(Engine.weaponLine(ch, i))); delete l.bonuses; return l; });
  const gloves = l3Have(ch, "armor", "smartlink-gloves");
  assert.equal(ch.armor[gloves].worn, true, "buying the gloves doesn't wear them");
  assert.ok(smartLinkIds().length >= 3);
  D.weapons.forEach((w, i) => {
    const l = JSON.parse(JSON.stringify(Engine.weaponLine(ch, i)));
    const rest = { ...l }; delete rest.bonuses;
    if (smartLinkIds().includes(w.id)) {
      assert.equal(l.acc, (main[i].acc || 0) + 2, w.id);
      assert.deepEqual(l.bonuses, [{ to: "acc", amount: 2, from: "SMARTLink Gloves" }]);
    } else {
      assert.deepEqual(rest, main[i], `${w.id} moved`);
      assert.deepEqual(l.bonuses, []);
    }
  });
  const sentry = D.weapons.findIndex(w => w.id === "ap7-sentry");
  Engine.setWorn(ch, gloves, false);
  assert.equal(Engine.weaponLine(ch, sentry).acc, main[sentry].acc);
  Engine.setWorn(ch, gloves, true);
  ch.armor[gloves].scrapped = true;
  assert.equal(Engine.weaponLine(ch, sentry).acc, main[sentry].acc, "a scrapped piece still counted");
  ch.armor[gloves].scrapped = false;
  assert.equal(Engine.weaponLine(ch, sentry).acc, main[sentry].acc + 2);
  ch.weapons.push(customRow({ category: "handguns", features: "SMART Link" }));
  assert.deepEqual(plain(Engine.weaponLine(ch, ch.weapons.length - 1).bonuses), [], "a custom row's typed features matched a feature bonus");
  // a feature matches whole: "SMART" is a piece of "SMART Link", not a feature any weapon carries
  withGloves([{ type: "weaponBonus", to: "acc", amount: 2, feature: "SMART" }], () => {
    D.weapons.forEach((w, i) => assert.deepEqual(plain(Engine.weaponLine(ch, i).bonuses), [], `${w.id} matched a piece of a feature`));
  });
});

test("L3 4 (engine): a weapon's class is read from the data, for catalog and custom weapons alike", () => {
  const ch = allWeapons(l3Char());
  const byName = new Map(D.damageTypes.map(t => [t.name, t]));
  const skillMelee = id => (D.skills.find(s => s.id === id) || {}).melee === true;
  D.weapons.forEach((w, i) => {
    let type = byName.get(w.damageType);
    if (!type && w.style) {
      const words = String(w.style).split("/").map(s => byName.get(s.trim()));
      if (words.every(Boolean) && new Set(words.map(t => t.resClass)).size === 1) type = words[0];
    }
    const want = type && (type.resClass === "kinetic" || type.resClass === "energy") ? type.resClass : null;
    assert.deepEqual(plain(Engine.weaponClass(ch, i)), { melee: skillMelee(w.skill), damageClass: want }, w.id);
  });
  const cls = id => Engine.weaponClass(ch, D.weapons.findIndex(w => w.id === id));
  assert.deepEqual(plain(cls("ap7-sentry")), { melee: false, damageClass: "kinetic" });
  const normalBlade = D.weapons.find(w => w.damageType === "Normal" && /Blade/.test(w.style || ""));
  assert.deepEqual(plain(cls(normalBlade.id)), { melee: true, damageClass: "kinetic" });
  // "Normal" is no class of its own: the style decides, so a Normal weapon whose style is energy reads energy, and one
  // whose style words split across classes reads none (no catalog weapon does either today, so the data can't show it)
  withData(normalBlade, "style", "Electric", () => assert.equal(cls(normalBlade.id).damageClass, "energy"));
  withData(normalBlade, "style", "Blade/Electric", () => assert.equal(cls(normalBlade.id).damageClass, null));
  const electricMelee = D.weapons.find(w => w.damageType === "Electric" && skillMelee(w.skill));
  assert.deepEqual(plain(cls(electricMelee.id)), { melee: true, damageClass: "energy" });
  const beam = D.weapons.find(w => w.skill === "beam-weapons");
  assert.deepEqual(plain(cls(beam.id)), { melee: false, damageClass: "energy" });
  const burning = D.weapons.find(w => w.damageType === "Burning");
  assert.equal(cls(burning.id).damageClass, "energy");
  const grenades = D.weapons.filter(w => w.category === "grenades");
  assert.ok(grenades.length >= 8);
  for (const g of grenades) assert.equal(cls(g.id).melee, true, `${g.id}: a grenade is a melee weapon`);
  assert.equal(cls(grenades.find(g => g.damageType === undefined).id).damageClass, null);
  const cw = extra => { const c = l3Char(); c.weapons.push(customRow(extra)); return Engine.weaponClass(c, 0); };
  assert.deepEqual(plain(cw({ category: "handguns", damageType: "ballistic" })), { melee: false, damageClass: "kinetic" });
  assert.deepEqual(plain(cw({ category: "melee", damageType: "burning" })), { melee: true, damageClass: "energy" });
  assert.equal(cw({ category: "grenades" }).melee, true);
  assert.deepEqual(plain(cw({})), { melee: null, damageClass: null });
  assert.equal(Engine.weaponClass(ch, 999), null);
  // every grants row on armor and equipment is a real checkMod, or a weaponBonus some catalog weapon can match
  const carriers = [...D.armor, ...D.equipment].filter(d => d.grants !== undefined);
  assert.ok(carriers.length >= 4, "the walk found no gear grants");
  for (const d of carriers) for (const g of d.grants) {
    if (g.type === "checkMod") {
      assert.ok(g.skills.every(s => Engine.skillById(s)), `${d.id}: unknown Skill`);
      assert.ok(Number.isInteger(g.amount) && g.amount >= 1, `${d.id}: amount`);
    } else {
      assert.equal(g.type, "weaponBonus", `${d.id}: ${g.type}`);
      assert.ok(["acc", "damage"].includes(g.to) && Number.isInteger(g.amount) && g.amount >= 1, `${d.id}: weaponBonus shape`);
      assert.ok(g.class || g.feature, `${d.id}: neither class nor feature`);
      if (g.feature) assert.ok(D.weapons.some(w => (w.features || []).includes(g.feature)), `${d.id}: no weapon carries ${g.feature}`);
      if (g.class) assert.ok(["melee", "ranged", "kinetic", "energy"].includes(g.class));
    }
  }
});

test("L3 5 (engine): a class modifier reaches every weapon of its class, catalog and custom", () => {
  const build = () => {
    const ch = allWeapons(l3Char());
    ch.weapons.push(customRow({ category: "melee", damageType: "burning" }), customRow({ category: "grenades" }));
    return ch;
  };
  const bare = build(), worn = build();
  l3Have(worn, "armor", "smartlink-gloves");
  const lines = ch => ch.weapons.map((_, i) => JSON.parse(JSON.stringify(Engine.weaponLine(ch, i))));
  const base = lines(bare), torchAt = worn.weapons.length - 2, nadeAt = worn.weapons.length - 1;
  const check = (grant, reaches, prop) => withGloves([grant], () => {
    const now = lines(worn);
    let hit = 0;
    now.forEach((l, i) => {
      const rest = { ...l }, was = { ...base[i] }; delete rest.bonuses; delete was.bonuses;
      if (reaches(Engine.weaponClass(worn, i))) {
        hit++;
        assert.deepEqual(l.bonuses.map(b => [b.to, b.amount]), [[grant.to, grant.amount]], `${l.name}: bonus not listed`);
        if (prop === "damage") assert.equal(l.damage, typeof was.damage === "number" ? was.damage + grant.amount : was.damage, l.name);
        if (prop === "acc") assert.equal(l.acc, (was.acc || 0) + grant.amount, l.name);
      } else assert.deepEqual([rest, l.bonuses], [was, []], `${l.name} moved`);
    });
    assert.ok(hit > 0, "the class reached nothing");
    return now;
  });
  const energy = check({ type: "weaponBonus", to: "damage", amount: 2, class: "energy" }, c => c.damageClass === "energy", "damage");
  assert.equal(energy[torchAt].bonuses.length, 1, "the custom burning Melee row missed an energy bonus");
  const melee = check({ type: "weaponBonus", to: "acc", amount: 1, class: "melee" }, c => c.melee === true, "acc");
  assert.equal(melee[nadeAt].bonuses.length, 1, "a custom Grenades row isn't melee");
  D.weapons.filter(w => w.category === "grenades").forEach(g => assert.equal(melee[D.weapons.indexOf(g)].bonuses.length, 1, g.id));
  const ranged = check({ type: "weaponBonus", to: "acc", amount: 1, class: "ranged" }, c => c.melee === false, "acc");
  D.weapons.filter(w => w.category === "grenades").forEach(g => assert.deepEqual(plain(ranged[D.weapons.indexOf(g)].bonuses), [], `${g.id}: a grenade took a ranged bonus`));
  assert.deepEqual(plain(ranged[nadeAt].bonuses), []);
  withGloves([{ type: "weaponBonus", to: "acc", amount: 1, feature: "SMART Link" }], () => {
    const c = build();
    l3Have(c, "armor", "smartlink-gloves");
    c.weapons.push(customRow({ category: "handguns", features: "SMART Link" }));
    assert.deepEqual(plain(Engine.weaponLine(c, c.weapons.length - 1).bonuses), []);
  });
});

test("L3 6 (engine): junk in a modifier or in inUse reaches nothing, from a file and from a call", () => {
  const deck = () => { const ch = l3Char(); l3Have(ch, "gear", "smart-deck-ii"); return ch; };
  const bare = interfaceCheck(l3Char()).checkBonus;
  for (const junk of ["true", 1, false, {}, null, [true]]) {
    const ch = deck();
    ch.gear[0].inUse = junk;
    assert.equal(interfaceCheck(ch).checkBonus, bare, `${JSON.stringify(junk)} counted as in use`);
    const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
    assert.ok(!Object.hasOwn(m.gear[0], "inUse"), `${JSON.stringify(junk)} survived migrate`);
  }
  const custom = deck();
  custom.gear.push({ custom: true, name: "Rig", type: "tech", notes: "", inUse: true });
  const mag = deck();
  mag.gear.push({ id: "handgun-rounds", qty: 1, notes: "", inUse: true, roundsLeft: 3 });
  for (const ch of [custom, mag]) {
    const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
    assert.ok(m.gear.every(r => !Object.hasOwn(r, "inUse")), "inUse survived on a row that can't carry it");
  }
  const kept = deck();
  kept.gear[0].inUse = true;
  const m1 = Engine.migrate(JSON.parse(JSON.stringify(kept)));
  assert.equal(m1.gear[0].inUse, true);
  assert.deepEqual(Engine.migrate(JSON.parse(JSON.stringify(m1))), m1);
  const junkGrants = [{ amount: -2 }, { amount: 1.5 }, { amount: 0 }, { amount: "2" }, { to: "rof" }, { class: "plasma" }, { class: undefined, feature: undefined }];
  for (const j of junkGrants) {
    const g = Object.assign({ type: "weaponBonus", to: "acc", amount: 2, class: "ranged" }, j);
    withGloves([g], () => {
      const ch = allWeapons(l3Char()), clean = allWeapons(l3Char());
      l3Have(ch, "armor", "smartlink-gloves");
      ch.weapons.forEach((_, i) => {
        assert.doesNotThrow(() => Engine.weaponClass(ch, i));
        assert.deepEqual(plain(Engine.weaponLine(ch, i).bonuses), [], `${JSON.stringify(j)} reached ${i}`);
        assert.equal(Engine.weaponLine(ch, i).acc, Engine.weaponLine(clean, i).acc);
      });
    });
  }
  for (const amount of [-2, 1.5, 0, "2", NaN]) withData(D.equipment.find(e => e.id === "smart-deck-ii"), "grants", [{ type: "checkMod", skills: ["interface"], amount }], () => {
    const ch = deck();
    ch.gear[0].inUse = true;
    assert.equal(interfaceCheck(ch).checkBonus, bare, `checkMod ${amount} moved a check`);
  });
  const ch = deck();
  ch.gear.push({ custom: true, name: "Rig", type: "tech", notes: "" }, { id: "smart-brace", qty: 1, notes: "" }, null, 7);
  const before = JSON.stringify(ch);
  for (const i of [1, 2, 3, 4, -1, 99]) { const r = Engine.setInUse(ch, i, true); assert.equal(r.ok, false, `index ${i}`); assert.ok(r.why); }
  assert.equal(JSON.stringify(ch), before, "a refusal wrote");
  assert.equal(Engine.setInUse(ch, 0, true).ok, true);
  assert.equal(Engine.setInUse(ch, 0, false).ok, true);
  assert.ok(!Object.hasOwn(ch.gear[0], "inUse"));
  for (const bad of [null, 5, "x", { gear: 4 }]) assert.doesNotThrow(() => Engine.setInUse(bad, 0, true));
  assert.equal(Engine.setInUse(l3Char(), 0, true).ok, false);
});

test("L3 8 (engine): migrate to 0.30 keeps inUse only where it's true on a catalog row, and adds nothing", () => {
  const old = l3Char();
  l3Have(old, "gear", "smart-deck-ii");
  old.gear.push({ custom: true, name: "Rig", type: "tech", notes: "" }, { id: "smart-brace", qty: 1, notes: "" });
  old.meta.schemaVersion = "0.29";
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.ok(m.gear.every(r => !Object.hasOwn(r, "inUse")), "migrate added inUse");
  old.gear[0].inUse = true;
  const k = Engine.migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(k.gear[0].inUse, true);
  assert.deepEqual(Engine.migrate(JSON.parse(JSON.stringify(k))), k);
  assert.deepEqual(Engine.migrate(JSON.parse(JSON.stringify(m))), m);
});

// ── L2b: written-in weapons tick their fire modes and reload from carried ammo ──
const l2bGun = (extra = {}, keepRof = true) => {
  const ch = zipGun(Object.assign({ category: "handguns", capacity: "15", roundsSpent: 5, rof: "S/B" }, extra));
  if (!keepRof) delete ch.weapons[0].rof;
  return ch;
};
const l2bCarry = (ch, ...ids) => ids.forEach(id => ch.gear.push({ id, qty: 2, notes: "" }));
const AMMO = () => D.equipment.filter(g => g.reload);

test("L2b 1 (engine): a written-in handgun reloads from carried Handgun Rounds, as a Cheapshot does", () => {
  const ch = l2bGun();
  Engine.addLoadout(ch, "weapons", "cheapshot");
  ch.weapons[1].roundsSpent = 3;
  l2bCarry(ch, "handgun-rounds");
  same(Engine.weaponLine(ch, 0).reloadFrom, Engine.weaponLine(ch, 1).reloadFrom, "a written-in handgun's reloadFrom isn't a Cheapshot's");
  assert.equal(Engine.weaponLine(ch, 0).reloadFrom.carried, 2);
  const r = Engine.reloadWeapon(ch, 0);
  same([r.ok, r.used, r.left], [true, 1, 15]);
  assert.equal(stack(ch, "handgun-rounds"), 1, "the mag didn't come off what's carried");
  assert.equal(ch.weapons[0].roundsSpent, 0);
  same(mags(ch), [["handgun-rounds", 10]], "the half-empty magazine didn't come back as a part-used one (Decision 222)");
  // No weapon type: a free reload, nothing taken, nothing offered (LQ24).
  const bare = l2bGun({ category: undefined }); l2bCarry(bare, "handgun-rounds");
  assert.equal(Engine.weaponLine(bare, 0).reloadFrom, undefined);
  assert.equal(Engine.reloadWeapon(bare, 0).ok, true);
  assert.equal(stack(bare, "handgun-rounds"), 2, "an untyped weapon took a mag");
  assert.equal(bare.weapons[0].roundsSpent, 0);
});

test("L2b 2 (engine): a written-in gun reloads only what fits its type, never by a catalog id or a mod", () => {
  const idsOf = line => (line.reloadFrom ? line.reloadFrom.ammo : []).map(n => AMMO().find(g => g.name === n).id).sort();
  for (const c of D.weaponCategories) {
    const ch = l2bGun({ category: c.id });
    AMMO().forEach(g => ch.gear.push({ id: g.id, qty: 1, notes: "" }));
    const want = AMMO().filter(g => (g.reload.categories || []).includes(c.id) && !g.reload.needsMod).map(g => g.id).sort();
    const line = Engine.weaponLine(ch, 0);
    same(idsOf(line), want, `${c.id}: what a written-in weapon of this type reloads from`);
    if (!want.length) {
      assert.equal(line.reloadFrom, undefined, `${c.id}: nothing fits, but Reload was offered`);
      const before = JSON.stringify(ch.gear);
      assert.equal(Engine.reloadWeapon(ch, 0).ok, true);
      assert.equal(JSON.stringify(ch.gear), before, `${c.id}: a free reload took something`);
    }
  }
  // No ammunition in the data fits a catalog weapon by id alone, so build one: a written-in weapon never matches by id.
  const probe = { id: "l2b-probe-rounds", name: "Probe Rounds", reload: { weapons: ["cheapshot"], fills: "magazine" } };
  withData(D, "equipment", [...D.equipment, probe], () => {
    const ch = l2bGun(); ch.gear.push({ id: probe.id, qty: 1, notes: "" });
    assert.deepEqual(Engine.weaponLine(ch, 0).reloadFrom.ammo, ["Handgun Rounds"], "a written-in handgun fit ammo that names a catalog weapon by id");
    assert.equal(Engine.weaponLine(ch, 0).reloadFrom.carried, 0);
    Engine.addLoadout(ch, "weapons", "cheapshot");
    assert.ok(Engine.weaponLine(ch, 1).reloadFrom.ammo.includes("Probe Rounds"), "the fixture isn't a catalog weapon's ammo");
    const named = l2bGun({ name: "cheapshot" }); named.gear.push({ id: probe.id, qty: 1, notes: "" });
    assert.deepEqual(Engine.weaponLine(named, 0).reloadFrom.ammo, ["Handgun Rounds"], "a written-in weapon named like a catalog id fit its ammo");
  });
  // Angel Rounds need a mod, and a written-in weapon takes none.
  const ch = l2bGun(); l2bCarry(ch, "angel-rounds");
  assert.equal(Engine.reloadWeapon(ch, 0).noAmmo, true, "Angel Rounds loaded a written-in weapon");
  assert.equal(Engine.carriedGear(ch, "angel-rounds").qty, 2);
});

test("L2b 3 (engine): a written-in gun loads Silver Rounds, keeps them across a save, and gives them back when its type stops fitting", () => {
  const ch = l2bGun(); l2bCarry(ch, "handgun-rounds", "silver-rounds");
  const ask = Engine.reloadWeapon(ch, 0);
  same([ask.ok, ask.choose, ask.options.map(o => o.id)], [false, true, ["handgun-rounds", "silver-rounds"]]);
  const r = Engine.reloadWeapon(ch, 0, { ammo: "silver-rounds" });
  same([r.ok, r.loaded], [true, "silver-rounds"]);
  assert.equal(ch.weapons[0].loaded, "silver-rounds");
  const l = Engine.weaponLine(ch, 0);
  assert.equal(l.loaded.name, "Silver Rounds");
  assert.ok(l.tags.includes("Withering (Lycanthropes)"), "the loaded rounds' tag isn't on the line");
  const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  assert.equal(m.weapons[0].loaded, "silver-rounds", "a save lost the loaded rounds");
  // Angel Rounds alone: nothing loads it.
  const a = l2bGun(); l2bCarry(a, "angel-rounds");
  assert.equal(Engine.reloadWeapon(a, 0).noAmmo, true);
  // The type is cleared: the next Reload gives the Silver magazine back and forgets it.
  ch.gear = []; ch.weapons[0].roundsSpent = 4;
  Engine.setCustomWeapon(ch, 0, "category", "");
  assert.equal(Engine.reloadWeapon(ch, 0).ok, true);
  assert.equal(ch.weapons[0].loaded, undefined, "the Silver rounds stayed loaded");
  same(mags(ch), [["silver-rounds", 11]], "the Silver magazine wasn't returned to gear");
  assert.equal(ch.weapons[0].roundsSpent, 0);
});

test("L2b 4 (engine): a written-in weapon's fire modes are a pick, and a typed RoF from before reads until it's ticked", () => {
  const ch = l2bGun({ rofModes: ["B", "S"] }, false);
  const l = Engine.weaponLine(ch, 0);
  assert.equal(l.rof, "S/B", "rofModes read in stored order, not the data's");
  same(l.fireModes.map(f => f.id), ["S", "B"]);
  assert.equal(Engine.fireWeapon(ch, 0, "B").spent, 3);
  assert.equal(Engine.fireWeapon(ch, 0, "F").ok, false, "fired Full Auto, which isn't ticked");
  // A typed RoF from before reads as it did, and a pick wins once it's there.
  same(Engine.weaponLine(l2bGun({ rof: "S/B/F" }), 0).fireModes.map(f => f.id), ["S", "B", "F"]);
  const semi = Engine.weaponLine(l2bGun({ rof: "Semi" }), 0);
  same([semi.fireModes.length, semi.rof], [0, "Semi"]);
  same(Engine.weaponLine(l2bGun({ rof: "S/B/F", rofModes: ["F"] }), 0).fireModes.map(f => f.id), ["F"], "the typed RoF was read beside a pick");
  // The setter.
  const s = l2bGun({}, false);
  same(Engine.setCustomWeapon(s, 0, "rofModes", ["S", "S"]), { ok: true, field: "rofModes", value: ["S"] });
  same(s.weapons[0].rofModes, ["S"]);
  same(Engine.setCustomWeapon(s, 0, "rofModes", ["F", "S"]).value, ["S", "F"]);
  const was = JSON.stringify(s.weapons);
  for (const bad of [["X"], "S", [1], ["S", null], {}, 5, [["S"]]]) {
    const x = Engine.setCustomWeapon(s, 0, "rofModes", bad);
    assert.equal(x.ok, false, `${JSON.stringify(bad)} was accepted`);
    assert.match(x.why, /Single, Burst and Full Auto/);
    assert.equal(JSON.stringify(s.weapons), was, "a refusal wrote");
  }
  assert.equal(Engine.setCustomWeapon(s, 0, "rofModes", []).ok, true);
  assert.ok(!Object.hasOwn(s.weapons[0], "rofModes"), "[] didn't clear it");
  Engine.setCustomWeapon(s, 0, "rofModes", ["B"]);
  assert.equal(Engine.setCustomWeapon(s, 0, "rofModes", null).ok, true);
  assert.ok(!Object.hasOwn(s.weapons[0], "rofModes"));
  const typedRow = l2bGun({ rof: "Semi" });
  Engine.setCustomWeapon(typedRow, 0, "rofModes", ["S"]); Engine.setCustomWeapon(typedRow, 0, "rofModes", []);
  assert.equal(typedRow.weapons[0].rof, "Semi", "a tick rewrote or cleared the typed RoF");
  const fresh = Engine.newCharacter(); Engine.addCustomLoadout(fresh, "weapons");
  assert.ok(!Object.hasOwn(fresh.weapons[0], "rof"), "a new written-in weapon carries a rof");
});

test("L2b 5 (engine): junk in rofModes or loaded reads as nothing, from a file and from a call", () => {
  for (const v of ["S", ["Q"], [], {}, [null], ["S", 3]]) {
    const m = Engine.migrate(l2bGun({ rofModes: v }, false));
    assert.ok(!Object.hasOwn(m.weapons[0], "rofModes"), `rofModes ${JSON.stringify(v)} survived migrate()`);
  }
  same(Engine.migrate(l2bGun({ rofModes: ["F", "S", "F"] }, false)).weapons[0].rofModes, ["S", "F"]);
  for (const v of [7, {}, null, ["silver-rounds"]]) {
    const m = Engine.migrate(l2bGun({ loaded: v }));
    assert.ok(!Object.hasOwn(m.weapons[0], "loaded"), `loaded ${JSON.stringify(v)} survived migrate()`);
  }
  const odd = Engine.migrate(l2bGun({ loaded: "nonsense" }));
  assert.equal(odd.weapons[0].loaded, "nonsense");
  assert.equal(Engine.weaponLine(odd, 0).loaded, undefined, "nonsense read as loaded rounds");
  const once = Engine.migrate(l2bGun({ rofModes: ["F", "S"], loaded: "silver-rounds" }));
  same(Engine.migrate(JSON.parse(JSON.stringify(once))), once, "a second migrate changed something");
  // A call: junk written straight onto the row never throws.
  for (const rofModes of ["S", ["Q"], {}, [null], 5, null, [["S"]]]) for (const loaded of [7, {}, "nonsense", null, ["x"]]) {
    const ch = l2bGun({ rofModes, loaded }); l2bCarry(ch, "handgun-rounds", "silver-rounds");
    assert.doesNotThrow(() => { Engine.weaponLine(ch, 0); Engine.fireWeapon(ch, 0, "S"); Engine.reloadWeapon(ch, 0); Engine.reloadWeapon(ch, 0, { anyway: true }); Engine.reloadWeapon(ch, 0, { ammo: "silver-rounds" }); });
  }
  for (const category of ["__proto__", 5, {}, "nope"]) {
    const ch = l2bGun({ category, loaded: "silver-rounds" }); l2bCarry(ch, "handgun-rounds");
    assert.doesNotThrow(() => { Engine.weaponLine(ch, 0); Engine.reloadWeapon(ch, 0); });
  }
  const ch = l2bGun();
  for (let i = -2; i < 5; i++) assert.doesNotThrow(() => { Engine.setCustomWeapon(ch, i, "rofModes", ["S"]); Engine.setCustomWeapon(ch, i, "rofModes", {}); });
});

test("L2b 9 (engine): migrate to 0.31 keeps a typed rof, adds nothing, and keeps loaded", () => {
  for (const rof of ["S/B", "Semi"]) {
    const old = l2bGun({ rof, loaded: "silver-rounds" });
    old.meta.schemaVersion = "0.30";
    const m = Engine.migrate(old);
    assert.equal(m.meta.schemaVersion, "0.37");
    assert.equal(m.weapons[0].rof, rof);
    assert.ok(!Object.hasOwn(m.weapons[0], "rofModes"), "migrate added rofModes");
    assert.equal(m.weapons[0].loaded, "silver-rounds");
    same(Engine.migrate(JSON.parse(JSON.stringify(m))), m);
  }
});

// ── Site Profiles (Decision 250): the pack's `sites` ─────────────────────────
const SITE_PK = "PK-ABCD2345";
const sitePack = sites => Engine.migratePack({ meta: { id: SITE_PK, packSchemaVersion: "0.3" }, sites });
const longStretch = () => ({
  id: "long-stretch", ref: "TP1", name: "The Long Stretch", category: "thin-places", canon: "The Old Pike", flavor: "Flavor.", presence: "Presence text.",
  rules: "Rules text.", waysIn: ["One", "Two", "Three"], layering: "Layers.",
  track: { kind: "exposure", name: "Exposure", triggers: "Stopping.", steps: [{ at: 3, text: "Disoriented." }, { at: 5, text: "Lost time." }, { at: 8, text: "Gone." }], marks: "A mark." },
  trackText: "", clock: { name: "Drift", segments: 4, advances: "Each round stopped.", whenFull: "When it fills, it ends." }, clockText: "",
  here: "Nobody.", resolution: "Leave.", gmNote: "Note." });
const oldGrowth = () => ({
  id: "old-growth", ref: "GL1", name: "The Old Growth", category: "genius-loci", waysIn: [],
  track: { kind: "levels", name: "Disposition", start: "tolerant", moves: "What moves it.",
           levels: ["welcome", "tolerant", "wary", "hostile"].map(id => ({ id, name: id[0].toUpperCase() + id.slice(1), text: `${id} text` })) },
  clock: null, clockText: "None. The disposition is the clock." });

test("250: migratePack gates sites: text as text, a track of a known shape, a clock of 2 to 12", () => {
  eq(Engine.migratePack({ meta: { id: SITE_PK, packSchemaVersion: "0.2" } }).sites, [], "a 0.2 pack with no sites loads with []");
  eq(Engine.migratePack({ meta: { id: SITE_PK }, sites: "x" }).sites, []);
  const p = sitePack([longStretch(), { ...oldGrowth(), id: "__proto__" }, { ...oldGrowth(), id: "bad id!" }, oldGrowth(), oldGrowth(), "x", null]);
  eq(p.sites.map(s => s.id), ["long-stretch", "old-growth"], "a __proto__ id, a bad id, a repeat and a non-object are dropped");
  assert.equal(({}).polluted, undefined);
  const ls = p.sites[0];
  assert.equal(ls.category, "thin-places"); assert.equal(ls.track.kind, "exposure"); eq(ls.track.steps.map(s => s.at), [3, 5, 8]);
  assert.equal(ls.clock.segments, 4); assert.equal(ls.waysIn.length, 3);
  // Unknown track kind and non-object tracks are null.
  for (const track of [{ kind: "oracle" }, [], 5, "x", null]) assert.equal(sitePack([{ id: "a", track }]).sites[0].track, null, JSON.stringify(track));
  // A level with a bad id is dropped; a start naming a dropped level reads as the first level.
  const lv = sitePack([{ id: "a", track: { kind: "levels", start: "ghost", levels: [{ id: "x y", name: "Bad" }, { id: "calm", name: "Calm" }, { id: "__proto__" }, { id: "calm" }, { id: "surging" }] } }]).sites[0].track;
  eq(lv.levels.map(l => l.id), ["calm", "surging"]); assert.equal(lv.start, "calm");
  assert.equal(sitePack([{ id: "a", track: { kind: "levels", start: "surging", levels: [{ id: "calm" }, { id: "surging" }] } }]).sites[0].track.start, "surging");
  // A step's `at` of 0, "x" or 100 is dropped; steps sort by `at`.
  const ex = sitePack([{ id: "a", track: { kind: "exposure", steps: [{ at: 8 }, { at: 0 }, { at: "x" }, { at: 100 }, { at: 3 }, { at: 1.5 }, "x"] } }]).sites[0].track;
  eq(ex.steps.map(s => s.at), [3, 8]);
  // A table's rows are a roll and a text.
  eq(sitePack([{ id: "a", track: { kind: "table", die: "d6", rows: [{ roll: "1–2", text: "t" }, 5, { roll: 3 }] } }]).sites[0].track.rows,
    [{ roll: "1–2", text: "t" }, { roll: "", text: "" }]);
  // A clock's segments outside 2–12 read as 4; a non-object clock is null; a category that isn't a kind of ground is null.
  assert.equal(sitePack([{ id: "a", clock: { name: "C", segments: 13 } }]).sites[0].clock.segments, 4);
  assert.equal(sitePack([{ id: "a", clock: { name: "C", segments: 12 } }]).sites[0].clock.segments, 12);
  assert.equal(sitePack([{ id: "a", clock: [] }]).sites[0].clock, null);
  assert.equal(sitePack([{ id: "a", category: "elsewhere" }]).sites[0].category, null);
  // Text is text, and an unknown key rides along.
  const t = sitePack([{ id: "a", name: 5, presence: {}, waysIn: [1, "ok"], extra: { keep: 1 } }]).sites[0];
  assert.equal(t.name, ""); assert.equal(t.presence, ""); eq(t.waysIn, ["ok"]); eq(t.extra, { keep: 1 });
  assert.equal(JSON.stringify(Engine.migratePack(p)), JSON.stringify(p), "idempotent");
});

test("250: siteProfiles and packSite read slotted packs by kind of ground then name, and are total", () => {
  const p = sitePack([longStretch(), oldGrowth(), { id: "aaa", name: "Aaa", category: "thin-places" }, { id: "zzz", name: "Zzz", category: null }]);
  eq(Engine.siteProfiles([p]).map(e => e.site.id), ["old-growth", "aaa", "long-stretch", "zzz"], "genius-loci before thin-places; no ground last");
  eq(Engine.siteProfiles([p], { category: "thin-places" }).map(e => e.site.id), ["aaa", "long-stretch"]);
  assert.equal(Engine.packSite([p], SITE_PK, "long-stretch").site.name, "The Long Stretch");
  assert.equal(Engine.packSite([p], SITE_PK, "nope"), null); assert.equal(Engine.packSite([], SITE_PK, "long-stretch"), null);
  for (const bad of [null, {}, "x", 5, [null, 5, {}, { meta: {} }, { meta: {}, sites: "x" }, { meta: { id: SITE_PK }, sites: [null, 5, { id: "a", track: 5 }] }]]) {
    assert.doesNotThrow(() => { Engine.siteProfiles(bad); Engine.siteProfiles(bad, null); Engine.packSite(bad, SITE_PK, "a"); Engine.packSite(bad, null, null); }, JSON.stringify(bad));
  }
  eq(Engine.siteProfiles(null), []);
});

// ── A place's site (Decision 251) ────────────────────────────────────────────
const siteTable = () => {
  const t = Engine.newTable("Sites");
  const id = Engine.addPlace(t, { from: "old-pike" }).id;
  const packs = [sitePack([longStretch(), oldGrowth(), { id: "dead-block", name: "The Dead Block", category: "combat-zones", track: null, trackText: "None. x.",
    clock: { name: "Attention", segments: 4, advances: "a", whenFull: "b" } },
    { id: "deep-door", name: "The Deep Door", category: "gates", track: { kind: "table", name: "What comes through", die: "d6", rows: [{ roll: "1", text: "x" }] } }])];
  return { t, id, packs };
};
const pickSite = (t, id, packs, sid) => Engine.setPlaceSite(t, id, packs, { pack: SITE_PK, id: sid });

test("251: picking a profile sets the ground, copies its clock and clears the old track", () => {
  const { t, id, packs } = siteTable();
  assert.equal(t.places[0].environment, null, "a gazetteer site never picks its profile or its ground (203)");
  assert.ok(pickSite(t, id, packs, "long-stretch").ok);
  assert.equal(t.places[0].environment, "thin-places");
  eq(t.places[0].site, { kind: "site", pack: SITE_PK, id: "long-stretch", name: "The Long Stretch" });
  eq(t.clocks.map(c => [c.name, c.segments, c.filled, c.on.kind, c.on.id]), [["Drift", 4, 0, "place", id]]);
  assert.match(t.clocks[0].advances, /^Each round stopped/); assert.match(t.clocks[0].whenFull, /^When it fills/);
  Engine.editPlace(t, id, { exposure: [{ name: "Vex", n: 4 }] });
  assert.ok(pickSite(t, id, packs, "old-growth").ok);
  assert.equal(t.places[0].siteLevel, null); eq(t.places[0].exposure, []); assert.equal(t.clocks.length, 1, "Old Growth has no clock; Drift stays");
  assert.equal(t.places[0].environment, "genius-loci");
  assert.ok(pickSite(t, id, packs, "dead-block").ok);
  eq(t.clocks.map(c => c.name), ["Drift", "Attention"]);
  Engine.editPlace(t, id, { siteLevel: "wary", exposure: [{ name: "Vex", n: 1 }] });
  assert.ok(Engine.setPlaceSite(t, id, packs, null).ok);
  assert.equal(t.places[0].site, null); assert.equal(t.places[0].siteLevel, null); eq(t.places[0].exposure, []);
  assert.equal(t.clocks.length, 2, "None clears the link and leaves the clocks");
  assert.equal(t.places[0].environment, "combat-zones", "and leaves the ground");
  // A profile with no category leaves the ground alone; a site no slotted pack has is refused.
  const ground = t.places[0].environment;
  assert.ok(Engine.setPlaceSite(t, id, [sitePack([{ id: "x", name: "X" }])], { pack: SITE_PK, id: "x" }).ok);
  assert.equal(t.places[0].environment, ground);
  const before = plain(t);
  eq(Engine.setPlaceSite(t, id, packs, { pack: SITE_PK, id: "nope" }), { ok: false, why: "No such site profile." });
  eq(Engine.setPlaceSite(t, id, [], { pack: SITE_PK, id: "long-stretch" }), { ok: false, why: "No such site profile." });
  eq(Engine.setPlaceSite(t, "PL-AAAAAAAA", packs, null), { ok: false, why: "No such place." });
  for (const bad of ["x", 5, [], { pack: 5 }]) assert.equal(Engine.setPlaceSite(t, id, packs, bad).ok, false, JSON.stringify(bad));
  eq(plain(t), before, "a refusal changes nothing");
});

test("251: placeSite reads the level and each row's step live", () => {
  const { t, id, packs } = siteTable();
  pickSite(t, id, packs, "old-growth");
  assert.equal(Engine.placeSite(t, packs, t.places[0]).level.name, "Tolerant");
  Engine.editPlace(t, id, { siteLevel: "wary" });
  const r = Engine.placeSite(t, packs, t.places[0]);
  assert.equal(r.level.name, "Wary"); assert.equal(r.here, true); assert.equal(r.stale, null);
  Engine.editPlace(t, id, { siteLevel: "frenzied" });
  const s = Engine.placeSite(t, packs, t.places[0]);
  assert.equal(s.level.name, "Tolerant", "a level the pack lacks reads as the start"); assert.equal(s.stale, "frenzied");
  pickSite(t, id, packs, "long-stretch");
  Engine.editPlace(t, id, { exposure: [0, 2, 4, 5, 9].map(n => ({ name: "r" + n, n })) });
  eq(Engine.placeSite(t, packs, t.places[0]).exposure.map(x => x.step && x.step.at), [null, null, 3, 5, 8]);
  const stored = plain(t.places[0]);
  Engine.placeSite(t, packs, t.places[0]);
  eq(plain(t.places[0]), stored, "reading stores nothing");
  const none = Engine.placeSite(t, packs, { id: "PL-AAAAAAAA", site: null });
  assert.equal(none.link, null); assert.equal(none.site, null); eq(none.exposure, []);
});

test("251: a place's link outlives its pack", () => {
  const { t, id, packs } = siteTable();
  pickSite(t, id, packs, "long-stretch");
  Engine.editPlace(t, id, { exposure: [{ name: "Vex", n: 4 }] });
  const before = plain(t);
  const r = Engine.placeSite(t, [], t.places[0]);
  assert.equal(r.here, false); assert.equal(r.site, null); assert.equal(r.link.name, "The Long Stretch");
  eq(r.exposure.map(x => [x.name, x.n, x.step]), [["Vex", 4, null]]);
  eq(plain(t), before, "the level, rows and clocks are untouched");
  assert.equal(Engine.clocksOn(t, { kind: "place", id }).length, 1);
  for (const bad of [null, {}, "x", 5, [{ meta: {} }]]) assert.doesNotThrow(() => Engine.placeSite(t, bad, t.places[0]));
  for (const p of [null, {}, "x", 5, { site: 5, exposure: "x", siteLevel: {} }, { site: { kind: "site" } }]) assert.doesNotThrow(() => Engine.placeSite(t, packs, p), JSON.stringify(p));
});

test("251: a place owns clocks; removing it removes them, and one undo restores all", () => {
  const { t, id, packs } = siteTable();
  pickSite(t, id, packs, "long-stretch"); Engine.addClock(t, { on: { kind: "place", id }, name: "Second" });
  const other = Engine.addPlace(t, { name: "Elsewhere" }).id;
  Engine.addClock(t, { on: { kind: "place", id: other }, name: "Theirs" });
  eq(Engine.clocksOn(t, { kind: "place", id }).map(c => c.name), ["Drift", "Second"]);
  const base = plain(t);
  const r = recorded(t, () => assert.ok(Engine.removePlace(t, id).ok));
  assert.equal(r.entry.label, "Removed The Old Pike");
  eq(t.clocks.map(c => c.name), ["Theirs"]); assert.equal(t.audit.length, 1, "one entry covers its clocks");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), (() => { const o = plain(base); delete o.audit; o.meta.updated = null; return o; })());
  eq(Engine.clocksOn(t, { kind: "place", id }).map(c => c.name), ["Drift", "Second"]);
  // A faction's removal in the same patch still reads "and 1 more" (S7's probe).
  const fid = Engine.addFaction(t, { name: "Crew" }).id; Engine.addClock(t, { on: { kind: "faction", id: fid }, name: "F" });
  const both = plain(t);
  Engine.removePlace(t, id); Engine.removeFaction(t, fid);
  assert.equal(Engine.tableActionLabel(both, t, Engine.diffTable(both, t)), "Removed The Old Pike and 1 more");
});

test("251: the clock gate keeps a place owner and an owner it doesn't know", () => {
  const { t, id } = siteTable();
  const gate = on => Engine.migrateTable({ ...plain(t), clocks: [{ id: "CK-AAAAAAAA", name: "c", on }] }).clocks[0].on;
  eq(gate({ kind: "place", id }), { kind: "place", id });
  eq(gate({ kind: "encounter", id: "EN-AAAAAAAA" }), { kind: "encounter", id: "EN-AAAAAAAA" });
  for (const bad of [{ kind: "Place", id }, [], { kind: "place", id: "PL-short" }, { kind: "faction", id }, { kind: "encounter", id: "x".repeat(41) },
                     { kind: "__proto__", id: "x" }, { kind: "place" }, { kind: 5, id: "x" }, null, "x"]) assert.equal(gate(bad), null, JSON.stringify(bad));
  assert.equal(({}).kind, undefined);
  const m = Engine.migrateTable({ ...plain(t), clocks: [{ id: "CK-AAAAAAAA", name: "c", on: { kind: "encounter", id: "EN-AAAAAAAA" } }] });
  eq(Engine.clocksOn(m, { kind: "place", id }), []);
  eq(Engine.tableSearch(m, "c "), [], "an owner of an unknown kind is shown nowhere");
  assert.ok(Engine.addClock(t, { on: { kind: "place", id } }).ok);
  for (const on of [{ kind: "place", id: "PL-AAAAAAAA" }, { kind: "encounter", id: "EN-AAAAAAAA" }, { kind: "place" }]) assert.equal(Engine.addClock(t, { on }).ok, false, JSON.stringify(on));
});

test("251: Find finds a place by its site and an Exposure name, and a place's clock by its words", () => {
  const { t, id, packs } = siteTable();
  pickSite(t, id, packs, "long-stretch");
  Engine.editPlace(t, id, { exposure: [{ name: "Vex", n: 1 }, { name: "", n: 0 }] });
  const fieldsOf = q => Engine.tableSearch(t, q).filter(x => x.kind === "place").map(x => [x.id, x.field]);
  eq(fieldsOf("stretch"), [[id, "Site"]]); eq(fieldsOf("vex"), [[id, "Exposure"]]);
  const clock = Engine.tableSearch(t, "drift").filter(x => x.kind === "clock");
  eq(clock.map(x => [x.title, x.owner, x.ownerKind]), [["Drift", id, "place"]]);
  eq(Engine.tableSearch(t, "round stopped").filter(x => x.kind === "clock").map(x => x.field), ["Advances"]);
  const fid = Engine.addFaction(t, { name: "Crew" }).id; Engine.addClock(t, { on: { kind: "faction", id: fid }, name: "Heat" });
  eq(Engine.tableSearch(t, "heat").filter(x => x.kind === "clock").map(x => x.ownerKind), ["faction"]);
});

test("251: the gate types a place's site, level and rows, and converts nothing", () => {
  const { t } = siteTable();
  const old = plain(t); old.meta.tableSchemaVersion = "0.15";
  old.places[0].environment = "thin-places"; delete old.places[0].site; delete old.places[0].siteLevel; delete old.places[0].exposure;
  const m = Engine.migrateTable(old).places[0];
  assert.equal(m.site, null); assert.equal(m.siteLevel, null); eq(m.exposure, []); assert.equal(m.environment, "thin-places", "its ground is unchanged and no profile is guessed");
  const gate = over => Engine.migrateTable({ ...plain(t), places: [{ ...plain(t.places[0]), ...over }] }).places[0];
  assert.equal(gate({ site: { kind: "entry", pack: SITE_PK, id: "x" } }).site, null);
  assert.equal(gate({ site: { kind: "site", pack: "nope", id: "x" } }).site, null);
  assert.equal(gate({ site: { kind: "site", pack: SITE_PK, id: "bad id" } }).site, null);
  eq(gate({ site: { kind: "site", pack: SITE_PK, id: "x", name: 5, extra: 1 } }).site, { kind: "site", pack: SITE_PK, id: "x" });
  eq(gate({ site: { kind: "site", pack: SITE_PK, id: "x", name: "N" } }).site, { kind: "site", pack: SITE_PK, id: "x", name: "N" });
  assert.equal(gate({ siteLevel: "wary" }).siteLevel, "wary"); assert.equal(gate({ siteLevel: "<img>" }).siteLevel, null); assert.equal(gate({ siteLevel: 5 }).siteLevel, null);
  eq(gate({ exposure: [{ name: "a", n: -3 }, { name: "b", n: 120 }, { name: "c", n: "4" }, "x", { name: 5, n: {} }, null, { name: "", n: 2.5 }] }).exposure,
    [{ name: "a", n: 0 }, { name: "b", n: 99 }, { name: "c", n: 4 }, { name: "", n: 0 }, { name: "", n: 0 }]);
  eq(gate({ exposure: "x" }).exposure, []);
  // The round trip (constraint 8).
  const fresh = Engine.newTable("R"), pid = Engine.addPlace(fresh, { from: "old-pike" }).id;
  Engine.setPlaceSite(fresh, pid, siteTable().packs, { pack: SITE_PK, id: "long-stretch" }); Engine.editPlace(fresh, pid, { exposure: [{ name: "Vex", n: 4 }] });
  eq(Engine.migrateTable(plain(fresh)), plain(fresh));
  assert.equal(Engine.newTable().meta.tableSchemaVersion, "0.23");
});

test("251: picking a profile reads as a change to the place; its copied clock is collateral, and an added clock alone still reads as added", () => {
  const { t, id, packs } = siteTable();
  assert.equal(recorded(t, () => pickSite(t, id, packs, "long-stretch")).entry.label, "Changed The Old Pike", "a clock copied with the profile");
  Engine.editPlace(t, id, { exposure: [{ name: "Vex", n: 4 }] });
  const r = recorded(t, () => pickSite(t, id, packs, "old-growth"), null, { fold: false });
  assert.equal(r.entry.label, "Changed The Old Pike", "an Exposure row wiped, no clock copied");
  assert.equal(recorded(t, () => pickSite(t, id, packs, "dead-block")).entry.label, "Changed The Old Pike", "over another profile, a clock copied");
  assert.equal(recorded(t, () => Engine.addClock(t, { on: { kind: "place", id }, name: "Alone" })).entry.label, "Added Alone", "Add a clock on a page is still an add");
  const fid = Engine.addFaction(t, { name: "Crew" }).id;
  assert.equal(recorded(t, () => Engine.addClock(t, { on: { kind: "faction", id: fid }, name: "Heat" })).entry.label, "Added Heat");
});

// ── S10f: the encounter's plan (252) and its opening and Delay (253) ──────────
const sheet2642 = () => readFileSync(join(ROOT, "private/crb/2642_Encounter_Design_Worksheet.md"), "utf8");
/** The items under a heading of the worksheet, one per bullet or numbered line. */
const bulletsUnder = heading => {
  const body = sheet2642().split(/^### /m).find(s => s.startsWith(heading)) || "";
  return body.split("\n").map(l => /^(?:- |\d+\.\s+)(.+?):?\s*$/.exec(l)).filter(Boolean).map(m => m[1].trim());
};
const sheetTable = () => {
  const t = Engine.newTable("T");
  const e = Engine.addEncounter(t, { name: "Warehouse" }).id;
  return { t, e };
};

test("252: the worksheet's lists are the book's", () => {
  const book = sheet2642();
  eq(Engine.ENCOUNTER_OBJECTIVES.map(o => o.name), [...book.split("### Objectives Beyond")[1].split("### Escalation")[0].matchAll(/☐\s*([^☐\n]+?)\s*(?=☐|\n|$)/g)].map(m => m[1]),
    "the six objectives, in the book's order");
  eq(Engine.ENCOUNTER_PROMPTS.exits, bulletsUnder("Finding an Out"));
  eq(Engine.ENCOUNTER_PROMPTS.questions, bulletsUnder("GM Notes / Improv Prompts"));
  eq(Engine.ENCOUNTER_PROMPTS.stalls, bulletsUnder("When Momentum Stalls"));
  assert.equal(Engine.ENCOUNTER_OBJECTIVES.length, 6);
  assert.equal(Engine.ENCOUNTER_PROMPTS.exits.length + Engine.ENCOUNTER_PROMPTS.questions.length + Engine.ENCOUNTER_PROMPTS.stalls.length, 12);
});

test("252: editEncounter writes the plan whole and the gate types it", () => {
  const { t, e } = sheetTable();
  const r = Engine.editEncounter(t, e, { design: { hook: "The buyer", stakes: 7, adversaries: ["x", { who: "Rook" }, { who: "", goals: "", tactics: "", leverage: "" }], beyond: ["protect", "x", "protect", {}, "escape"], extra: "rides" } });
  assert.ok(r.ok, r.why);
  const d = encOf(t, e).design;
  eq([d.hook, d.stakes, d.beyond, d.extra], ["The buyer", "", ["protect", "escape"], "rides"], "text typed, ids known and once, an unknown key rides");
  eq(d.adversaries, [{ who: "Rook", goals: "", tactics: "", leverage: "" }, { who: "", goals: "", tactics: "", leverage: "" }], "a string dropped, four blanks kept");
  eq(Engine.encounterView(t, e).design.beyond, ["protect", "escape"]);
  assert.equal(Engine.editEncounter(t, e, { design: 5 }).ok, false);
  assert.ok(Engine.endEncounter(t, e).ok);
  const before = plain(t);
  const refused = Engine.editEncounter(t, e, { design: { hook: "Late" } });
  assert.equal(refused.ok, false);
  eq(t, before, "an ended encounter writes nothing");
});

test("252: an encounter owns clocks; removing it removes them, and one undo restores all", () => {
  const { t, e } = sheetTable();
  const f = Engine.addFaction(t, { name: "Eclipse" }).id;
  assert.ok(Engine.addClock(t, { on: { kind: "faction", id: f }, name: "Heat" }).ok);
  const added = recorded(t, () => assert.ok(Engine.addClock(t, { on: { kind: "encounter", id: e }, name: "Alarm", segments: 4 }).ok));
  assert.equal(added.entry.label, "Added Alarm", "Add a clock on an encounter still reads as an add");
  assert.ok(Engine.addClock(t, { on: { kind: "encounter", id: e }, name: "Second" }).ok);
  assert.equal(Engine.clocksOn(t, { kind: "encounter", id: e }).length, 2);
  const before = undoBase(t);
  const res = recorded(t, () => assert.ok(Engine.removeEncounter(t, e).ok), undefined, { fold: false });
  assert.equal(res.entry.label, "Removed Warehouse", "its clocks are collateral");
  eq(t.clocks.map(c => c.name), ["Heat"], "a faction's clock stays");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), before, "one undo restores the encounter and both clocks");
  const h = recorded(t, () => assert.ok(Engine.removeFaction(t, f).ok), undefined, { fold: false });
  assert.equal(h.entry.label, "Removed Eclipse", "a faction's removal still collapses");
});

test("252: addClock, editClock and removeClock refuse an ended encounter's clock", () => {
  const { t, e } = sheetTable();
  assert.equal(Engine.addClock(t, { on: { kind: "encounter", id: "EN-AAAAAAAA" }, name: "x" }).why, "No such encounter.");
  const id = Engine.addClock(t, { on: { kind: "encounter", id: e }, name: "Alarm" }).id;
  assert.ok(Engine.endEncounter(t, e).ok);
  const before = plain(t);
  for (const r of [Engine.addClock(t, { on: { kind: "encounter", id: e }, name: "Late" }), Engine.editClock(t, id, { name: "Late" }), Engine.removeClock(t, id)]) {
    assert.equal(r.ok, false);
    assert.equal(r.why, "Warehouse has ended.");
  }
  eq(t, before, "nothing written");
});

test("252: the clock gate knows an encounter owner, and still keeps one it doesn't know", () => {
  const { t, e } = sheetTable();
  const base = plain(t);
  base.clocks = [{ id: "K-AAAAAAAA", name: "a", segments: 4, filled: 0, on: { kind: "encounter", id: e } },
                 { id: "K-BBBBBBBB", name: "b", segments: 4, filled: 0, on: { kind: "encounter", id: "X" } },
                 { id: "K-CCCCCCCC", name: "c", segments: 4, filled: 0, on: { kind: "heist", id: "HE-AAAAAAAA" } }];
  const m = Engine.migrateTable(base);
  eq(m.clocks.map(c => c.on), [{ kind: "encounter", id: e }, null, { kind: "heist", id: "HE-AAAAAAAA" }]);
});

test("252: Find finds an encounter by its plan and an encounter's clock by its words", () => {
  const { t, e } = sheetTable();
  Engine.editEncounter(t, e, { design: { hook: "Rook's buyer wants the drive back", beyond: ["protect"], adversaries: [{ who: "Bouncer", goals: "Keep the door" }] } });
  Engine.addClock(t, { on: { kind: "encounter", id: e }, name: "Alarm" });
  eq(Engine.tableSearch(t, "buyer").map(h => [h.kind, h.id, h.field]), [["encounter", e, "Hook"]]);
  eq(Engine.tableSearch(t, "protect").map(h => [h.kind, h.field]), [["encounter", "Objective"]], "by the objective's name");
  eq(Engine.tableSearch(t, "bouncer").map(h => [h.kind, h.field]), [["encounter", "Adversary"]]);
  eq(Engine.tableSearch(t, "alarm").map(h => [h.kind, h.owner, h.ownerKind]), [["clock", e, "encounter"]]);
});

test("252: a 0.16 table gains an empty plan, no opening and no delays, and converts nothing", () => {
  const { t, e } = encTable();
  addPc(t, e, "A", { order: 5 });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.16";
  for (const x of old.encounters) { delete x.design; delete x.opening; for (const r of x.rows) delete r.delay; }
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  for (const x of m.encounters) {
    eq(x.design, { hook: "", stakes: "", objectives: "", terrain: "", hazards: "", city: "", beyondNotes: "", escalations: "", failure: "", success: "", escapes: "", failsafe: "", threads: "", milestones: "", pivot: "", stalls: "", adversaries: [], beyond: [] });
    assert.equal(x.opening, null);
    for (const r of x.rows) assert.equal(r.delay, null);
  }
  const u = sheetTable();
  Engine.editEncounter(u.t, u.e, { design: { hook: "h", adversaries: [{ who: "w" }], beyond: ["intel"] } });
  eq(Engine.migrateTable(plain(u.t)).encounters, plain(u.t).encounters, "a round trip changes nothing (constraint 8)");
});

/** Three on the crew (12, 9, 7) and two on the other side (10, 8). */
function ambushTable(kind = "ambush") {
  const { t, e } = sheetTable();
  const other = encOf(t, e).sides[1].id;
  const crew = [["A", 12], ["B", 9], ["C", 7]].map(([n, o]) => addPc(t, e, n, { order: o }));
  const foe = [["X", 10], ["Y", 8]].map(([n, o]) => addPc(t, e, n, { order: o, side: other }));
  if (kind) assert.ok(Engine.setOpening(t, e, { kind, side: "crew" }).ok);
  return { t, e, other, crew, foe };
}

test("253: an Ambush passes the defenders in round 1 and only then", () => {
  const { t, e, crew, foe } = ambushTable();
  assert.ok(Engine.startEncounter(t, e).ok);
  const turns = [encOf(t, e).turn];
  assert.ok(Engine.nextTurn(t, e).ok); turns.push(encOf(t, e).turn);
  assert.ok(Engine.nextTurn(t, e).ok); turns.push(encOf(t, e).turn);
  eq(turns, crew, "12, 9, 7");
  const last = Engine.nextTurn(t, e);
  eq([last.reset, encOf(t, e).turn], [true, null], "both defenders passed");
  assert.equal(Engine.setTurn(t, e, foe[0]).ok, false);
  assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
  const round2 = [encOf(t, e).turn];
  for (let i = 0; i < 4; i++) { Engine.nextTurn(t, e); round2.push(encOf(t, e).turn); }
  eq(round2, [crew[0], foe[0], crew[1], foe[1], crew[2]], "round 2 runs all five by Combat Sense");
});

test("253: setTurn refuses a defender in round 1 with the row's name", () => {
  const { t, e, foe } = ambushTable();
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(Engine.setTurn(t, e, foe[0]).why, "X is ambushed this round.");
});

test("253: a Surprise passes nobody, and its rows are tagged", () => {
  const { t, e, crew, foe } = ambushTable("surprise");
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(Engine.encounterView(t, e).rows.map(r => r.opening).join(), "attacker,surprised,attacker,surprised,attacker");
  assert.equal(Engine.encounterView(t, e).opening.kind, "surprise");
  const seen = [encOf(t, e).turn];
  for (let i = 0; i < 4; i++) { Engine.nextTurn(t, e); seen.push(encOf(t, e).turn); }
  eq(seen, [crew[0], foe[0], crew[1], foe[1], crew[2]], "nobody passed");
  Engine.nextTurn(t, e);
  assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
  assert.ok(Engine.encounterView(t, e).rows.every(r => r.opening === null), "round 2 tags nothing");
});

test("253: the opening is set before anyone acts and fixed after", () => {
  const { t, e, other, crew } = ambushTable(null);
  assert.ok(Engine.setOpening(t, e, { kind: "surprise", side: other }).ok, "while planned");
  assert.ok(Engine.setOpening(t, e, null).ok);
  assert.equal(encOf(t, e).opening, null);
  eq([Engine.setOpening(t, e, { kind: "ambush", side: "SD-NOPE" }).why, Engine.setOpening(t, e, { kind: "boo", side: "crew" }).ok], ["No such side.", false]);
  assert.ok(Engine.setOpening(t, e, { kind: "ambush", side: other }).ok);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).rows.find(r => r.id === encOf(t, e).turn).order, 10, "the other side acts first, the crew passed");
  assert.ok(Engine.setOpening(t, e, { kind: "ambush", side: "crew" }).ok, "round 1, nobody acted: the turn moves to a crew member");
  assert.equal(encOf(t, e).turn, crew[0]);
  assert.ok(Engine.nextTurn(t, e).ok);
  const before = plain(t);
  const r = Engine.setOpening(t, e, null);
  assert.equal(r.why, "The fight has already opened.");
  eq(t, before, "writing nothing");
  // A side removed clears its opening.
  const u = ambushTable(null);
  const second = Engine.addSide(u.t, u.e, {}).id;
  assert.ok(Engine.setOpening(u.t, u.e, { kind: "ambush", side: second }).ok);
  assert.ok(Engine.removeSide(u.t, u.e, second).ok);
  assert.equal(encOf(u.t, u.e).opening, null);
  // An Ambush whose side has nobody who can act.
  const w = ambushTable(null);
  for (const id of w.crew) Engine.editParticipant(w.t, w.e, id, { out: true });
  assert.ok(Engine.setOpening(w.t, w.e, { kind: "ambush", side: "crew" }).ok);
  assert.equal(Engine.startEncounter(w.t, w.e).why, "The crew has nobody who can act.");
  assert.equal(encOf(w.t, w.e).status, "planned");
  const x = Engine.addEncounter(w.t, {}).id;
  assert.ok(Engine.setOpening(w.t, x, { kind: "ambush", side: "crew" }).ok);
  assert.equal(Engine.startEncounter(w.t, x).why, "Add someone to the encounter first.");
});

test("253: Delay counts as acted, Act now takes the turn back, and Next carries on", () => {
  const { t, e } = sheetTable();
  const [a, b, c] = [["A", 12], ["B", 9], ["C", 7]].map(([n, o]) => addPc(t, e, n, { order: o }));
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(Engine.delayTurn(t, e, b, "x").why, "It isn't B's turn.");
  assert.ok(Engine.delayTurn(t, e, a, "door").ok);
  eq([encOf(t, e).turn, encOf(t, e).acted, encOf(t, e).rows[0].delay], [b, [a], { until: "door" }]);
  assert.equal(Engine.actNow(t, e, b).why, "B isn't waiting.");
  assert.ok(Engine.actNow(t, e, a).ok);
  eq([encOf(t, e).turn, encOf(t, e).rows[0].delay], [a, null]);
  assert.ok(Engine.nextTurn(t, e).ok); assert.equal(encOf(t, e).turn, b, "the first unacted row");
  assert.ok(Engine.nextTurn(t, e).ok); assert.equal(encOf(t, e).turn, c);
});

test("253: Reset lists a delay never triggered as missed, and clears it", () => {
  const { t, e } = sheetTable();
  const ids = [["A", 12], ["B", 9]].map(([n, o]) => addPc(t, e, n, { order: o }));
  Engine.startEncounter(t, e);
  Engine.delayTurn(t, e, ids[0], "door");
  Engine.nextTurn(t, e);
  eq(Engine.resolveEncounterReset(t, e, {}).rows.map(r => r.missed), ["door", null]);
  assert.ok(Engine.applyEncounterReset(t, e, {}).ok);
  eq(encOf(t, e).rows.map(r => r.delay), [null, null]);
  assert.equal(encOf(t, e).turn, ids[0], "round 2's order is round 1's");
});

test("253: End clears every delay, and the gate drops one off an encounter that isn't running", () => {
  const { t, e } = sheetTable();
  const [a] = [["A", 12], ["B", 9]].map(([n, o]) => addPc(t, e, n, { order: o }));
  Engine.startEncounter(t, e);
  Engine.delayTurn(t, e, a, "door");
  assert.ok(Engine.endEncounter(t, e).ok);
  assert.ok(encOf(t, e).rows.every(r => r.delay === null));
  const crafted = plain(t);
  crafted.encounters[0].rows[0].delay = { until: "<img onerror>" };
  assert.equal(Engine.migrateTable(crafted).encounters[0].rows[0].delay, null);
  crafted.encounters[0].status = "running"; crafted.encounters[0].round = 1;
  eq(Engine.migrateTable(crafted).encounters[0].rows[0].delay, { until: "<img onerror>" }, "kept on a running one, as text");
});

test("252/253: the new readers and writers are total", () => {
  const { t, e } = sheetTable();
  const odd = plain(t);
  odd.encounters[0].design = 5; odd.encounters[0].opening = "x"; odd.encounters[0].rows = [{ delay: [] }];
  const gated = Engine.migrateTable(plain(odd));
  for (const bad of [null, {}, gated]) {
    for (const f of [x => Engine.setOpening(x, e, { kind: "ambush", side: "crew" }), x => Engine.delayTurn(x, e, "R-1", "x"), x => Engine.actNow(x, e, "R-1"),
                     x => Engine.editEncounter(x, e, { design: {} }), x => Engine.encounterView(x, e), x => Engine.resolveEncounterReset(x, e, {})]) {
      assert.doesNotThrow(() => f(bad));
    }
  }
  assert.equal(Engine.encounterView(gated, e).design.hook, "");
});

test("253: Reset after an Ambush asks about round 2, so attackers who are all Out don't stop the defenders' round", () => {
  const { t, e, crew, foe } = ambushTable();
  assert.ok(Engine.startEncounter(t, e).ok);
  for (const id of crew) Engine.editParticipant(t, e, id, { out: true });
  while (!Engine.nextTurn(t, e).reset) { /* the attackers' turns */ }
  const r = Engine.applyEncounterReset(t, e, {});
  assert.ok(r.ok, r.why);
  assert.equal(encOf(t, e).turn, foe[0], "round 2 opens on the defenders");
});

test("253: setOpening in round 1 re-picks the turn, and Act now refuses a row that is Out", () => {
  const { t, e, other, crew, foe } = ambushTable(null);
  assert.ok(Engine.setOpening(t, e, { kind: "ambush", side: other }).ok);
  assert.ok(Engine.startEncounter(t, e).ok);
  assert.equal(encOf(t, e).turn, foe[0]);
  assert.ok(Engine.setOpening(t, e, { kind: "surprise", side: other }).ok);
  assert.equal(encOf(t, e).turn, crew[0], "Surprise passes nobody: the first by Combat Sense");
  assert.ok(Engine.setOpening(t, e, { kind: "ambush", side: other }).ok);
  assert.ok(Engine.setOpening(t, e, null).ok);
  assert.equal(encOf(t, e).turn, crew[0], "clearing the Ambush does the same");
  const u = ambushTable(null);
  Engine.startEncounter(u.t, u.e);
  Engine.delayTurn(u.t, u.e, u.crew[0], "door");
  Engine.editParticipant(u.t, u.e, u.crew[0], { out: true });
  const before = plain(u.t);
  assert.equal(Engine.actNow(u.t, u.e, u.crew[0]).why, "A are out of it.");
  eq(u.t, before, "the delay stays, writing nothing");
});

test("253: setTurn onto a delayed row takes the turn and ends its delay, so Reset doesn't call it missed", () => {
  const { t, e } = sheetTable();
  const [a, b] = [["A", 12], ["B", 9]].map(([n, o]) => addPc(t, e, n, { order: o }));
  Engine.startEncounter(t, e);
  Engine.delayTurn(t, e, a, "door");
  assert.ok(Engine.setTurn(t, e, a).ok);
  eq([encOf(t, e).turn, encOf(t, e).rows.find(r => r.id === a).delay], [a, null]);
  Engine.nextTurn(t, e); Engine.nextTurn(t, e);
  eq(Engine.resolveEncounterReset(t, e, {}).rows.map(r => r.missed), [null, null]);
  assert.ok(b);
});

// ── Seats (Decisions 254, 255) ──────────────────────────────────────────────
/** A character file as a player would export it: locked, named, with an explicit meta.updated. */
function seatFile(name, updated, extra = {}) {
  const ch = subject();
  ch.identity.name = name;
  ch.meta.updated = updated;
  return Object.assign(ch, extra);
}
/** A table with Brogan, and Dez seated on him. */
function seated(name = "Dez", updated = "2026-10-01T10:00:00.000Z") {
  const t = Engine.newTable("Seats");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  const file = seatFile(name, updated);
  const r = Engine.importSeat(t, pid, file);
  assert.ok(r.ok, r.why);
  return { t, pid, file, tag: r.tag };
}

test("254: a 0.17 table gains no players and no copies, and converts nothing", () => {
  const t = Engine.newTable("Old");
  Engine.addSession(t, { number: 1, date: "2026-10-01" });
  Engine.editSession(t, t.sessions[0].id, { present: ["Dez"] });
  const old = plain(t);
  delete old.players; delete old.copies; old.meta.tableSchemaVersion = "0.17";
  const m = Engine.migrateTable(old);
  eq([m.players, m.copies, m.meta.tableSchemaVersion], [[], [], "0.23"]);
  eq(m.sessions[0].present, ["Dez"]);
  eq(Engine.playerList(m), [], "no seat is guessed from a typed name");
  const { t: s } = seated();
  eq(Engine.migrateTable(plain(s)).players, s.players, "constraint 8: a table with players round-trips");
  eq(Engine.migrateTable(plain(s)).copies.map(x => x.character.identity.name), ["Dez"]);
});

test("255: importSeat seats a new TAG, updates a newer copy, says the same one is the same, and asks before an older one", () => {
  const { t, pid, tag } = seated("Dez", "2026-10-02T10:00:00.000Z");
  const wren = Engine.addPlayer(t, { name: "Ana" }).id;
  assert.equal(t.players[0].seats.length, 1);
  const file = (u, n = "Dez") => { const f = seatFile(n, u); f.meta.id = tag; return f; };
  const newer = Engine.importSeat(t, pid, file("2026-10-03T10:00:00.000Z"));
  eq([newer.ok, newer.did, newer.tag], [true, "updated", tag]);
  eq(Engine.importSeat(t, pid, file("2026-10-03T10:00:00.000Z")).did, "same");
  const before = plain(t);
  const older = Engine.importSeat(t, pid, file("2026-10-01T10:00:00.000Z"));
  eq([older.ok, older.older, typeof older.why], [false, true, "string"]);
  eq(t, before, "an older copy writes nothing");
  eq(Engine.importSeat(t, pid, file("2026-10-01T10:00:00.000Z"), { older: true }).did, "updated");
  assert.equal(t.copies[0].character.meta.updated, "2026-10-01T10:00:00.000Z");
  const onOther = Engine.importSeat(t, wren, file("2026-10-05T10:00:00.000Z"));
  eq(onOther.did, "updated");
  eq([t.players[0].seats.length, t.players[1].seats.length, t.copies.length], [1, 0, 1], "a seated TAG stays on its own player");
});

test("255: importSeat refuses a draft, a table, a pack and a non-object, by name, writing nothing", () => {
  const { t, pid } = seated();
  const before = plain(t);
  const draft = seatFile("Vex", "2026-10-01T10:00:00.000Z"); draft.creation.locked = false;
  const why = x => Engine.importSeat(t, pid, x).why;
  assert.equal(why(draft), "Vex isn't locked yet: there's no sheet to read.");
  assert.equal(why(Engine.newTable("x")), "That isn't a character.");
  assert.equal(why({ meta: { kind: "shadows-pack", id: "PK-AAAAAAAA" } }), "That isn't a character.");
  for (const bad of [null, 5, "x", [], undefined]) assert.equal(why(bad), "That isn't a character.");
  assert.equal(Engine.importSeat(t, "PY-NOPE0000", seatFile("A", "2026-10-01T10:00:00.000Z")).why, "No such player.");
  assert.equal(Engine.importSeat(null, pid, draft).why, "That isn't a table.");
  eq(t, before, "nothing is written on a refusal");
});

test("254: a copy is migrate()'d by the gate, and one no seat names is dropped", () => {
  const { t, tag } = seated();
  const crafted = plain(t);
  crafted.copies[0].character.stats.BOD.base = "lots";
  const m = Engine.migrateTable(crafted);
  assert.equal(typeof m.copies[0].character.stats.BOD.base, "number", "a string stat comes out a number");
  const other = plain(t);
  other.copies[0].character.meta.id = "TAG-AAAA-AAAA-AAAA";
  eq(Engine.migrateTable(other).copies, [], "a copy whose character isn't its tag is dropped");
  Engine.removeSeat(t, tag);
  assert.equal(t.copies.length, 1, "the copy survives until the gate");
  eq(Engine.migrateTable(t).copies, [], "then goes");
  const two = seated().t;
  const later = plain(two.copies[0]); later.character.meta.updated = "2026-11-01T00:00:00.000Z";
  const dup = plain(two); dup.copies.unshift(later);
  eq(Engine.migrateTable(dup).copies.map(x => x.character.meta.updated), ["2026-11-01T00:00:00.000Z"], "two copies of one tag keep the later");
  const strange = plain(two); strange.copies.push({ tag: two.players[0].seats[0].tag, character: "not a character" }, 5, null);
  eq(Engine.migrateTable(strange).copies.length, 1);
});

test("254: seatFor reads a typed name as the seat that answers to it, and a shared name as neither", () => {
  const { t, pid, tag } = seated();
  assert.equal(Engine.seatFor(t, " DEZ "), tag);
  assert.equal(Engine.seatFor(t, "Dez Okafor"), null);
  assert.ok(Engine.setSeat(t, tag, { names: ["Dez Okafor"] }).ok);
  assert.equal(Engine.seatFor(t, "dez okafor"), tag);
  const second = Engine.importSeat(t, pid, seatFile("Wren", "2026-10-01T10:00:00.000Z"));
  assert.equal(Engine.seatFor(t, "Wren"), second.tag);
  Engine.setSeat(t, second.tag, { names: ["Dez Okafor"] });
  assert.equal(Engine.seatFor(t, "Dez Okafor"), null, "two seats answer to it: neither");
  assert.equal(Engine.seatFor(t, "Dez"), tag, "the rest still answer");
  Engine.setSeat(t, second.tag, { names: [], status: "dead" });
  assert.equal(Engine.seatFor(t, "Wren"), second.tag, "a dead seat still answers");
  for (const bad of [null, undefined, 5, {}]) assert.equal(Engine.seatFor(t, bad), null);
});

test("254: crewView and awardTotals fold a seat's names into one, headed by the character's name", () => {
  const { t, tag } = seated();
  Engine.addInteraction(t, { kind: "shared", crew: ["Dez"], text: "told Ivo", date: "2026-10-05" });
  Engine.addInteraction(t, { kind: "learned", crew: ["dez okafor"], text: "heard it", date: "2026-10-06" });
  eq(Engine.crewView(t, {}).map(g => g.name).sort(), ["Dez", "dez okafor"], "two groups until the name answers to the seat");
  const a = crew(t, 4, "2026-10-01", ["Dez"], 3), b = crew(t, 5, "2026-10-08", ["dez okafor"], 3);
  Engine.writeCloseOut(t, a, { lines: [here("Dez", 15)] });
  Engine.writeCloseOut(t, b, { lines: [here("dez okafor", 25)] });
  assert.equal(Engine.awardTotals(t).length, 2);
  Engine.setSeat(t, tag, { names: ["Dez Okafor"] });
  const groups = Engine.crewView(t, {});
  eq(groups.map(g => [g.name, g.tag, g.interactions.length]), [["Dez", tag, 2]]);
  eq(Engine.crewView(t, { q: "okafor" }).map(g => g.name), ["Dez"], "a search for a typed name finds the seat's group");
  const totals = Engine.awardTotals(t);
  eq(totals.map(r => [r.name, r.tag, r.ip, r.sessions]), [["Dez", tag, 40, 2]]);
  assert.equal(t.interactions.map(x => x.crew[0]).sort().join("|"), "Dez|dez okafor", "nothing typed is rewritten");
});

test("254: players and seats are in the activity log and copies aren't; one undo restores a removed seat with its copy", () => {
  const t = Engine.newTable("Log");
  let base = plain(t);
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  eq(Engine.recordTableAction(t, base).entry.label, "Added Brogan");
  base = plain(t);
  const file = seatFile("Dez", "2026-10-01T10:00:00.000Z");
  const tag = Engine.importSeat(t, pid, file).tag;
  assert.ok(Engine.recordTableAction(t, base, "Seated Dez").ok);
  assert.equal(JSON.stringify(t.audit.at(-1).patch).includes("copies"), false, "no copy in an entry");
  base = plain(t);
  const f2 = seatFile("Dez", "2026-10-09T10:00:00.000Z"); f2.meta.id = tag;
  assert.equal(Engine.importSeat(t, pid, f2).did, "updated");
  eq(Engine.recordTableAction(t, base), { ok: false, noop: true }, "a re-import records nothing");
  base = plain(t);
  Engine.setSeat(t, tag, { status: "benched" });
  eq(Engine.recordTableAction(t, base, undefined, undefined, { fold: false }).entry.label, "Changed Brogan");
  const states = undoBase(t);
  base = plain(t);
  Engine.removeSeat(t, tag);
  Engine.recordTableAction(t, base, "Removed Dez", undefined, { fold: false });
  assert.equal(t.copies.length, 1, "the copy stays until the table is gated");
  assert.ok(Engine.undoTableAction(t).ok);
  eq(undoBase(t), states, "undo is deep-equal, the copy included");
  assert.equal(t.players[0].seats[0].status, "benched");
});

test("254: seatView reads the copy's numbers and is total", () => {
  const { t, tag } = seated();
  const ch = t.copies[0].character;
  ch.trackers.damage = 3;
  Engine.addCondition(ch, { id: "bleeding" });
  const v = Engine.seatView(t, tag);
  eq([v.player.name, v.status, v.name], ["Brogan", "active", "Dez"]);
  eq(v.copy.health.hpLeft, Engine.hlState(ch).hpLeft);
  assert.equal(v.copy.health.lost, Engine.hlState(ch).lost);
  eq(v.copy.conditions, [Engine.conditionState(ch).active[0].label]);
  assert.equal(v.copy.awareness, Engine.skillLine(ch, "awareness").checkBonus);
  eq([v.copy.san.max, v.copy.credits, v.copy.tagNumber], [Engine.sanState(ch).max, ch.trackers.credits.current, Engine.tagNumber(ch)]);
  const s1 = crew(t, 1, "2026-10-01", ["Dez"]), s2 = crew(t, 2, "2026-10-08", ["Dez"]);
  Engine.writeCloseOut(t, s1, { lines: [here("Dez", 10)] });
  Engine.writeCloseOut(t, s2, { lines: [here("dez", 30)] });
  eq(Engine.seatView(t, tag).history, { sessions: 2, last: { id: s2, title: "Session 2" }, ip: 40 });
  const bare = Engine.newTable("b");
  bare.players.push({ id: "PY-AAAAAAAA", name: "Ana", seats: [{ tag: "TAG-AAAA-AAAA-AAAA", status: "active", names: ["Vex"] }] });
  eq(Engine.seatView(bare, "TAG-AAAA-AAAA-AAAA").copy, null);
  assert.equal(Engine.seatView(bare, "TAG-AAAA-AAAA-AAAA").name, "Vex");
  const broken = seated();
  broken.t.copies[0].character.trackers = null;
  const bv = Engine.seatView(broken.t, broken.tag);
  assert.ok(bv && bv.copy, "a copy whose reader fails still gives a view");
  eq([bv.copy.credits, bv.copy.san, bv.copy.luck], [null, null, null], "the parts that need trackers are left out");
  assert.equal(bv.copy.name, "Dez");
  Engine.removeSeat(t, tag);
  assert.equal(Engine.seatView(t, tag), null);
});

test("255: Find finds a seat by an extra name, its player and its TAG", () => {
  const { t, tag } = seated();
  Engine.setSeat(t, tag, { names: ["Okafor"] });
  for (const q of ["okafor", "brogan", tag.slice(4, 13), "dez"]) {
    const hit = Engine.tableSearch(t, q).find(h => h.kind === "seat");
    assert.ok(hit, q);
    eq([hit.id, hit.title], [tag, "Dez"]);
  }
  eq(Engine.tableSearch(t, "nobody-here").filter(h => h.kind === "seat"), []);
});

test("254: the seat functions are total on a table that isn't one, and on one with bad players, seats and copies", () => {
  const { tag } = seated();
  const bads = [null, {}, 5, "x", { meta: {} }, { meta: {}, players: "x", copies: [] },
    { meta: {}, players: [{ id: "PY-AAAAAAAA", seats: [{ tag, names: 5 }] }], copies: [{ tag, character: [] }] }];
  for (const b of bads) {
    for (const fn of [
      () => Engine.addPlayer(b, { name: "x" }), () => Engine.editPlayer(b, "PY-AAAAAAAA", {}), () => Engine.removePlayer(b, "PY-AAAAAAAA"),
      () => Engine.importSeat(b, "PY-AAAAAAAA", seatFile("a", "2026-10-01T10:00:00.000Z")), () => Engine.setSeat(b, tag, { status: "dead" }),
      () => Engine.setSeat(b, tag, { names: 5 }), () => Engine.removeSeat(b, tag), () => Engine.seatFor(b, "Dez"),
      () => Engine.seatView(b, tag), () => Engine.playerList(b), () => Engine.tableSearch(b, "dez"),
    ]) assert.doesNotThrow(fn);
  }
  const t = Engine.newTable("x");
  eq(Engine.setSeat(t, tag, { status: "dead" }), { ok: false, why: "No such character at this table." });
  const s = seated();
  eq(Engine.setSeat(s.t, s.tag, { status: "gone" }), { ok: false, why: "Choose Active, Benched, Retired or Dead." });
  eq(Engine.setSeat(s.t, s.tag, { names: "Dez" }), { ok: false, why: "That isn't a list of names." });
  eq(s.t.players[0].seats[0].status, "active", "nothing written on a refusal");
  eq(Engine.removePlayer(s.t, "PY-NOPE0000"), { ok: false, why: "No such player." });
});

test("254: a removed seat's copy outlives other undos, so the dialog's promise holds, and goes at the next gate", () => {
  const t = Engine.newTable("Undo");
  let base = plain(t);
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  Engine.recordTableAction(t, base, "Added Brogan");
  base = plain(t);
  const tag = Engine.importSeat(t, pid, seatFile("Dez", "2026-10-01T10:00:00.000Z")).tag;
  Engine.recordTableAction(t, base, "Seated Dez");
  base = plain(t);
  Engine.removeSeat(t, tag);
  Engine.recordTableAction(t, base, "Removed Dez", undefined, { fold: false });
  base = plain(t);
  Engine.addPlayer(t, { name: "Ana" });
  Engine.recordTableAction(t, base, "Added Ana", undefined, { fold: false });
  assert.ok(Engine.undoTableAction(t).ok);
  assert.equal(t.copies.length, 1, "one undo after the removal keeps the orphaned copy");
  assert.ok(Engine.undoTableAction(t).ok);
  assert.equal(t.players[0].seats.length, 1);
  assert.equal(t.copies.length, 1, "the second undo brings the seat back with its copy");
  assert.equal(Engine.seatView(t, tag).copy.name, "Dez");
  Engine.removeSeat(t, tag);
  eq(Engine.migrateTable(t).copies, [], "opening the table drops it");
});

test("255: a file with no TAG is refused, writing nothing, and a non-character object isn't called a draft", () => {
  const { t, pid } = seated();
  const before = plain(t);
  const noTag = seatFile("Vex", "2026-10-01T10:00:00.000Z"); delete noTag.meta.id; delete noTag.meta.created;   // no created either: Decision 326 seats the rest
  const r = Engine.importSeat(t, pid, noTag);
  eq([r.ok, r.why], [false, "Vex has no TAG yet. Open the file on Home, then export it again."]);
  assert.equal(Engine.importSeat(t, pid, noTag).ok, false, "the same file twice seats nothing");
  assert.equal(Engine.importSeat(t, pid, { hello: 1 }).why, "That isn't a character.");
  assert.equal(Engine.importSeat(t, pid, { meta: { id: "TAG-AAAA-AAAA-AAAA" } }).why, "That isn't a character.");
  eq(t, before, "nothing is written");
  const old = seatFile("Old", "2026-10-01T10:00:00.000Z"); old.meta.id = "NCR-AAAA-BBBB-CCCC";
  assert.ok(Engine.importSeat(t, pid, old).ok, "an NCR- id is a TAG migrate() converts");
});

test("326: importSeat seats an untagged file with a created, and the same file again is the same copy", () => {
  const { t, pid } = seated();
  const f = seatFile("Vex", "2026-10-01T10:00:00.000Z"); delete f.meta.id; f.meta.created = ONE_MS;
  const a = Engine.importSeat(t, pid, f);
  eq([a.ok, a.did, a.tag], [true, "seated", Engine.tagFromMade(ONE_MS, "Vex")]);
  const b = Engine.importSeat(t, pid, f);
  eq([b.ok, b.did, b.tag], [true, "same", a.tag]);
  eq([t.players[0].seats.length, t.copies.length], [2, 2]);
  const g = seatFile("Vex", "2026-10-01T10:00:00.000Z"); delete g.meta.id; delete g.meta.created;
  assert.equal(Engine.importSeat(t, pid, g).why, "Vex has no TAG yet. Open the file on Home, then export it again.");
});

test("326: importSeat reads an untagged file as the seat whose copy has its created and name", () => {
  const t = Engine.newTable("Seats");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  const refreshed = seatFile("Dax Harlan", "2026-11-12T10:00:00.000Z"); refreshed.meta.id = "TAG-SERS-5VDS-4TQR"; refreshed.meta.created = ONE_MS;
  const r0 = Engine.importSeat(t, pid, refreshed);
  assert.ok(r0.ok, r0.why);
  const old = seatFile("Dax Harlan", "2026-09-23T03:05:27.469Z"); delete old.meta.id; old.meta.created = ONE_MS;
  const before = plain(t);
  const r = Engine.importSeat(t, pid, old);
  eq([r.ok, r.older, r.tag], [false, true, r0.tag]);
  eq(t, before, "nothing is written");
  const other = seatFile("Juno Reyes", "2026-09-23T03:05:27.469Z"); delete other.meta.id; other.meta.created = ONE_MS;
  const o = Engine.importSeat(t, pid, other);
  eq([o.ok, o.did, o.tag], [true, "seated", JUNO], "a different name was read as Dax's seat");
  eq(t.players[0].seats.length, 2);
});

test("255: seatView carries the sheet's own HP past zero and Pain's down, for the card to read", () => {
  const { t, tag } = seated();
  const ch = t.copies[0].character;
  const hp = Engine.hlState(ch);
  ch.trackers.damage = hp.total + 7;
  const v = Engine.seatView(t, tag).copy;
  eq([v.health.hpLeft, v.health.pastZero, v.health.down, v.pain.down], [0, 7, true, Engine.painState(ch).down]);
});

test("256: seatCharacter returns a fresh migrated copy, never the stored one", () => {
  const { t, tag } = seated();
  const before = JSON.stringify(t);
  const a = Engine.seatCharacter(t, tag), b = Engine.seatCharacter(t, tag);
  assert.ok(a && b);
  assert.notEqual(a, t.copies[0].character, "not the stored character");
  assert.notEqual(a, b, "a new object every call");
  assert.equal(a.meta.id, tag);
  a.trackers.damage = 99;
  a.panelData = { junk: [1] };
  a.identity.name = "Changed";
  assert.equal(JSON.stringify(t), before, "a change to the result leaves the table as it was");
  // migrate() changes its argument in place; the stored copy must come through untouched.
  const old = seated();
  delete old.t.copies[0].character.meta.schemaVersion;
  const raw = JSON.stringify(old.t);
  assert.ok(Engine.seatCharacter(old.t, old.tag));
  assert.equal(JSON.stringify(old.t), raw, "migrating the draw doesn't migrate the stored copy");
  const unseated = Engine.newTable("x");
  eq(Engine.seatCharacter(t, "TAG-ZZZZ-ZZZZ-ZZZZ"), null, "a TAG that isn't seated");
  eq(Engine.seatCharacter(unseated, tag), null);
  const bare = Engine.newTable("Bare");
  const pid = Engine.addPlayer(bare, { name: "Brogan" }).id;
  Engine.importSeat(bare, pid, seatFile("Dez", "2026-10-01T10:00:00.000Z"));
  bare.copies = [];
  eq(Engine.seatCharacter(bare, bare.players[0].seats[0].tag), null, "a seat with no copy");
});

test("256: seatCharacter is total on a table that isn't one, and on bad copies", () => {
  const { tag } = seated();
  const bads = [null, undefined, {}, 5, "x", [], { meta: {} }, { meta: {}, players: "x", copies: [] },
    { meta: {}, players: [{ id: "PY-AAAAAAAA", seats: [{ tag }] }], copies: "x" },
    { meta: {}, players: [{ id: "PY-AAAAAAAA", seats: [{ tag }] }], copies: [{ tag, character: [] }] }];
  for (const b of bads) {
    assert.doesNotThrow(() => Engine.seatCharacter(b, tag));
    eq(Engine.seatCharacter(b, tag), null);
  }
  for (const bad of [null, undefined, 5, {}, []]) eq(Engine.seatCharacter(seated().t, bad), null);
  // A copy whose migrate() throws gives null, not a throw.
  const s = seated();
  Object.defineProperty(s.t.copies[0].character, "identity", { get() { throw new Error("boom"); }, enumerable: true });
  eq(Engine.seatCharacter(s.t, s.tag), null);
});

// ── The read-only sheet (Decision 256): no writer runs on a seat's copy ──
// The body of `function name`, by brace-matching from its line.
function fnBody(src, name) {
  const at = src.search(new RegExp(String.raw`^function ${name}\(`, "m"));
  assert.ok(at >= 0, `no function ${name}`);
  const open = src.indexOf("{", src.indexOf(")", at));
  let depth = 0, i = open;
  for (; i < src.length; i++) { if (src[i] === "{") depth++; else if (src[i] === "}" && --depth === 0) break; }
  return src.slice(open, i + 1);
}
const callers = (src, name) => [...src.matchAll(new RegExp(String.raw`(?<!function )\b${name}\(`, "g"))]
  .map(m => [...src.slice(0, m.index).matchAll(/^function (\w+)\(/gm)].pop()[1]);

test("256: bindSheet and bindMain are each called from renderMain alone", () => {
  const ui = ["app", "gm", "sheet", "shared", "wizard"].map(f => code(`src/ui/${f}.js`)).join("\n");
  for (const name of ["bindSheet", "bindMain"]) {
    const from = [...new Set(callers(ui, name))];
    assert.deepEqual(from, ["renderMain"], `${name} is called from ${from}`);
  }
});

test("256: gm.js assigns S.ch only inside drawReadOnly, and the read-only binder calls no writer", () => {
  const gm = code("src/ui/gm.js");
  const sets = [...gm.matchAll(/\bS\.ch\s*=[^=]/g)].map(m => [...gm.slice(0, m.index).matchAll(/^function (\w+)\(/gm)].pop()[1]);
  assert.deepEqual(sets, ["drawReadOnly", "drawReadOnly"], "the set and the restore, nowhere else");
  const body = fnBody(gm, "bindReadOnlySheet");
  for (const w of [/\bcommit\(/, /\bsaveChar\(/, /\blocalStorage\b/, /\bS\.ch\s*=[^=]/, /\bbindSheet\(/, /\bbindMain\(/]) assert.doesNotMatch(body, w, `bindReadOnlySheet matches ${w}`);
});

// ── A seat in a fight (Decision 257): a PC row named for a seat takes the whole hit on a copy ──
/** Dez (every stat 6, 30 HP), filed at 4 damage with Bleeding and a Reinforced Denim Vest at 1 lost, seated on Brogan. */
function seatFightFile(name = "Dez") {
  const ch = subject({ bod: 6, base: 6 });
  ch.identity.name = name;
  ch.meta.updated = "2026-10-01T10:00:00.000Z";
  ch.armor = [{ id: "reinforced-denim-vest", worn: true, integrityLoss: 1 }];
  ch.trackers.damage = 4;
  assert.ok(Engine.addCondition(ch, { id: "bleeding" }).ok);
  return ch;
}
function seatFightTable() {
  const t = Engine.newTable("Fight");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  const r = Engine.importSeat(t, pid, seatFightFile());
  assert.ok(r.ok, r.why);
  const e = Engine.addEncounter(t, { name: "Docks" }).id;
  return { t, pid, tag: r.tag, e };
}
const FIGHT_HIT = { damage: 10, damageType: "ballistic", category: "regular", location: "torso", protRoll: 3 };

test("257: a PC row named for a seat reads its Health and Awareness from the copy", () => {
  const { t, e, tag } = seatFightTable();
  const id = addPc(t, e, "dez"), v = viewRow(t, e, id);
  assert.equal(v.seat.tag, tag);
  eq([v.health.total, v.health.left, v.health.taken, v.awareness], [30, 26, 4, 6]);
  eq(v.unclaimed, null);
  const plainRow = viewRow(t, e, addPc(t, e, "Rook"));
  eq([plainRow.seat, plainRow.unclaimed, plainRow.health.total, plainRow.awareness], [null, null, null, null]);
});

test("257: a claimed row starts from the copy as filed, and a touched row keeps its own", () => {
  const { t, e } = seatFightTable();
  const r = rowOf(t, e, addPc(t, e, "Dez"));
  eq([r.damage, r.conditions.map(c => c.id), r.armorId, r.armorLoss, r.scrapped], [4, ["bleeding"], "reinforced-denim-vest", 1, false]);
  eq([r.conditions[0].source, r.conditions[0].rounds], ["", null]);
  const rook = addPc(t, e, "Rook");
  assert.ok(Engine.participantDamage(t, e, rook, 5).ok);
  assert.ok(Engine.editParticipant(t, e, rook, { name: "Dez" }).ok);
  eq([rowOf(t, e, rook).damage, rowOf(t, e, rook).conditions], [5, []], "a touched row renamed keeps its numbers");
  const fresh = addPc(t, e, "Rook 2");
  assert.ok(Engine.editParticipant(t, e, fresh, { name: "Dez" }).ok);
  eq([rowOf(t, e, fresh).damage, rowOf(t, e, fresh).armorLoss], [4, 1], "an untouched row renamed takes the start");
});

test("257: a hit on a claimed row runs the pipeline on a copy", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez");
  const bad = Engine.resolveEncounterHit(t, e, id, { ...FIGHT_HIT, protRoll: undefined });
  eq([bad.ok, bad.why], [false, "Enter the PROT die you rolled."]);
  const res = Engine.resolveEncounterHit(t, e, id, FIGHT_HIT);
  eq([res.ok, res.absorbed, res.through, res.seat], [true, 7, 3, true]);
  assert.ok(res.prompts.conditions.includes("bleeding"));
  const ap = Engine.applyEncounterHit(t, e, id, FIGHT_HIT, { conditions: [] });
  assert.ok(ap.ok, ap.why);
  const v = viewRow(t, e, id);
  eq([v.row.damage, v.health.left, v.health.total, v.health.levelsLeft], [7, 23, 30, v.health.levels - 1]);
  assert.equal(v.row.struck, true);
  eq(rowOf(t, e, id).conditions.map(c => c.id), ["bleeding"], "the copy's Bleeding is not stacked on the row's");
  // The row's Conditions replace the copy's: with Bleeding dealt with on the row, the next hit offers it again.
  assert.ok(Engine.participantRemoveCondition(t, e, id, 0).ok);
  const again = Engine.applyEncounterHit(t, e, id, FIGHT_HIT, { conditions: ["bleeding"] });
  eq([again.added, again.skipped], [["bleeding"], []], "the copy's Bleeding isn't read under the row's");
});

test("257: the card and the read-only sheet stay as filed while the row moves", () => {
  const { t, e, tag } = seatFightTable();
  const id = addPc(t, e, "Dez");
  assert.ok(Engine.applyEncounterHit(t, e, id, FIGHT_HIT, {}).ok);
  assert.equal(Engine.seatView(t, tag).copy.health.hpLeft, 26);
  assert.equal(Engine.seatCharacter(t, tag).trackers.damage, 4);
});

test("257: a claimed row's armor wear is the row's, across hits", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez");
  const soak = { damage: 5, damageType: "ballistic", category: "regular", location: "torso", protRoll: 1 };
  assert.ok(Engine.applyEncounterHit(t, e, id, soak, {}).ok);
  eq([rowOf(t, e, id).armorLoss, rowOf(t, e, id).damage], [2, 4]);
  assert.ok(Engine.applyEncounterHit(t, e, id, soak, {}).ok);
  assert.equal(rowOf(t, e, id).armorLoss, 3);
  assert.equal(viewRow(t, e, id).armor.integrity, 7);
  assert.equal(Engine.rowCharacter(t, e, id).armor[0].integrityLoss, 3);
});

test("257: the gate keeps a PC row's armor wear, and still cleans it", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez");
  rowOf(t, e, id).armorLoss = 3;
  eq([rowOf(t, e, id).armorId, Engine.migrateTable(plain(t)).encounters[0].rows[0].armorLoss], ["reinforced-denim-vest", 3]);
  const c = plain(t);
  Object.assign(c.encounters[0].rows[0], { armorId: "written-in", scrapped: true });
  const m = Engine.migrateTable(c).encounters[0].rows[0];
  eq([m.armorId, m.armorLoss, m.scrapped], ["written-in", 3, true]);
  for (const bad of [-1, "x", "<b>", null, {}]) {
    const h = plain(t);
    Object.assign(h.encounters[0].rows[0], { armorLoss: bad, scrapped: bad, armorId: bad === "x" ? "a b" : bad });
    const r = Engine.migrateTable(h).encounters[0].rows[0];
    eq([r.armorLoss, r.scrapped, r.armorId], [0, false, null], String(bad));
  }
});

test("257: no encounter writer touches a seat's copy", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez");
  Engine.startEncounter(t, e);
  const copies = () => JSON.stringify(t.copies), was = copies(), seats = JSON.stringify(t.players);
  const step = (label, fn) => {
    const base = plain(t);
    const r = fn();
    assert.ok(r.ok !== false, `${label}: ${r.why}`);
    assert.equal(copies(), was, label);
    Engine.recordTableAction(t, base, label, undefined, { fold: false });
    assert.equal(copies(), was, label + " (recorded)");
  };
  step("regular", () => Engine.applyEncounterHit(t, e, id, FIGHT_HIT, { conditions: ["bleeding"], shock: "fail" }));
  step("withering", () => Engine.applyEncounterHit(t, e, id, { ...FIGHT_HIT, category: "withering" }, {}));
  step("massive", () => Engine.applyEncounterHit(t, e, id, { damage: 12, damageType: "ballistic", category: "massive", location: "torso" }, {}));
  step("take", () => Engine.participantDamage(t, e, id, 3));
  step("heal", () => Engine.participantDamage(t, e, id, -2));
  step("condition", () => Engine.participantAddCondition(t, e, id, { id: "stunned" }));
  step("unmark", () => Engine.participantRemoveCondition(t, e, id, rowOf(t, e, id).conditions.length - 1));
  step("dying", () => Engine.participantAddCondition(t, e, id, { id: "dying" }));
  step("mark", () => Engine.participantConditionMarks(t, e, id, rowOf(t, e, id).conditions.findIndex(c => c.id === "dying"), 1));
  step("rename", () => Engine.editParticipant(t, e, id, { name: "Dez Okafor" }));
  step("rename back", () => Engine.editParticipant(t, e, id, { name: "Dez" }));
  while (encOf(t, e).turn) Engine.nextTurn(t, e);
  step("reset", () => Engine.applyEncounterReset(t, e, {}, {}));
  step("end", () => Engine.endEncounter(t, e, Engine.encounterWrapUp(t, e)));
  for (let i = 0; i < 20 && Engine.undoTableAction(t).ok; i++) assert.equal(copies(), was, "undo");
  assert.equal(JSON.stringify(t.players), seats);
});

test("257: a name two seats answer to is a typed PC row, and says so", () => {
  const { t, e, pid } = seatFightTable();
  const wren = Engine.importSeat(t, pid, seatFightFile("Wren"));
  assert.ok(wren.ok);
  assert.ok(Engine.setSeat(t, wren.tag, { names: ["Dez"] }).ok);
  const id = addPc(t, e, "Dez"), v = viewRow(t, e, id);
  eq([v.seat, v.unclaimed, rowOf(t, e, id).damage], [null, "clash", 0]);
  const res = Engine.resolveEncounterHit(t, e, id, { damage: 10, damageType: "ballistic" });
  eq([res.ok, res.pc, res.through], [true, true, 10]);
});

test("257: a row whose seat or copy goes keeps its damage and reads typed", () => {
  const { t, e, tag } = seatFightTable();
  const id = addPc(t, e, "Dez");
  assert.ok(Engine.applyEncounterHit(t, e, id, FIGHT_HIT, { conditions: ["bleeding"] }).ok);
  const bleeding = rowOf(t, e, id).conditions.length;
  assert.ok(Engine.removeSeat(t, tag).ok);
  const v = viewRow(t, e, id);
  eq([rowOf(t, e, id).damage, rowOf(t, e, id).conditions.length, v.seat, v.canHit, v.health.total], [7, bleeding, null, true, null]);
  const t2 = seatFightTable();
  const id2 = addPc(t2.t, t2.e, "Dez");
  assert.ok(Engine.setSeat(t2.t, t2.tag, { names: ["Dez"] }).ok);
  t2.t.copies = [];
  eq([viewRow(t2.t, t2.e, id2).seat, viewRow(t2.t, t2.e, id2).unclaimed], [null, "nocopy"]);
});

test("257: rowCharacter is total, and fresh every call", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez"), plainId = addPc(t, e, "Rook");
  const a = Engine.rowCharacter(t, e, id), b = Engine.rowCharacter(t, e, id);
  assert.ok(a && b && a !== b);
  eq([a.trackers.damage, a.trackers.conditions.map(c => c.id)], [4, ["bleeding"]]);
  const was = JSON.stringify(t);
  a.trackers.damage = 99; a.armor.length = 0;
  assert.equal(JSON.stringify(t), was);
  eq(Engine.rowCharacter(t, e, plainId), null);
  for (const [tt, ee, rr] of [[null, e, id], [{}, e, id], ["x", e, id], [t, "nope", id], [t, e, "nope"], [t, null, null], [t, 5, {}]]) {
    assert.doesNotThrow(() => Engine.rowCharacter(tt, ee, rr));
    eq(Engine.rowCharacter(tt, ee, rr), null);
  }
  const strCopies = plain(t); strCopies.copies = "x";
  assert.doesNotThrow(() => Engine.encounterView(strCopies, e, []));
  eq(Engine.rowCharacter(strCopies, e, id), null);
  const bad = seatFightTable(), badId = addPc(bad.t, bad.e, "Dez");
  Object.defineProperty(bad.t.copies[0].character, "identity", { get() { throw new Error("boom"); }, enumerable: true });
  assert.doesNotThrow(() => Engine.encounterView(bad.t, bad.e, []));
  eq(Engine.rowCharacter(bad.t, bad.e, badId), null);
  Engine.endEncounter(t, e);
  eq(Engine.rowCharacter(t, e, id), null, "an ended encounter takes no hit");
});

test("257: Shock on a claimed row is answered Passed or Failed, and a failure adds what the sheet's would", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez");
  const big = { damage: 30, damageType: "ballistic", category: "massive", location: "torso" };
  const res = Engine.resolveEncounterHit(t, e, id, big);
  assert.ok(res.prompts.shock, "three Health Levels lost in one hit asks Shock");
  const sheet = Engine.seatCharacter(t, rowOf(t, e, id).armorId ? Engine.seatFor(t, "Dez") : null);
  const asPlayer = Engine.applyHit(sheet, big, { shock: "fail" });
  const ap = Engine.applyEncounterHit(t, e, id, big, { shock: "fail" });
  assert.ok(ap.ok, ap.why);
  eq(ap.added, asPlayer.added, "the row adds what the player's own sheet adds");
  assert.ok(ap.added.length > 0);
  eq(rowOf(t, e, id).conditions.map(c => c.id).sort(), sheet.trackers.conditions.map(c => c.id).sort());
  const passed = seatFightTable();
  const pid = addPc(passed.t, passed.e, "Dez");
  eq(Engine.applyEncounterHit(passed.t, passed.e, pid, big, { shock: "pass" }).added, []);
});

test("257: the wrap-up lists a claimed row only once it was hit, and an unclaimed PC row as before", () => {
  const { t, e } = seatFightTable();
  const id = addPc(t, e, "Dez"), rook = addPc(t, e, "Rook");
  Engine.startEncounter(t, e);
  eq(Engine.encounterWrapUp(t, e).hit, [], "filed damage is not a hit");
  assert.ok(Engine.participantDamage(t, e, rook, 3).ok);
  eq(Engine.encounterWrapUp(t, e).hit.map(h => h.id), [rook]);
  assert.ok(Engine.applyEncounterHit(t, e, id, FIGHT_HIT, {}).ok);
  eq(Engine.encounterWrapUp(t, e).hit.map(h => h.id).sort(), [id, rook].sort());
});


test("257: a row renamed off a seat takes back that seat's start unless something happened since", () => {
  const { t, e, pid } = seatFightTable();
  const wf = seatFightFile("Wren");
  wf.trackers.damage = 9; wf.trackers.conditions = []; wf.armor[0].integrityLoss = 3;
  assert.ok(Engine.importSeat(t, pid, wf).ok);
  const a = addPc(t, e, "Dez");
  assert.ok(Engine.editParticipant(t, e, a, { name: "Wren" }).ok);
  const r = rowOf(t, e, a);
  eq([r.damage, r.armorLoss, r.conditions.map(c => c.id)], [9, 3, []], "Wren's start, not Dez's");
  assert.ok(Engine.editParticipant(t, e, a, { name: "Rook" }).ok);
  eq([rowOf(t, e, a).damage, rowOf(t, e, a).armorId, rowOf(t, e, a).conditions], [0, null, []], "renamed to a typed name: the seat's start goes");
  const b = addPc(t, e, "Dez");
  assert.ok(Engine.participantDamage(t, e, b, 2).ok);
  assert.ok(Engine.editParticipant(t, e, b, { name: "Rook 2" }).ok);
  assert.equal(rowOf(t, e, b).damage, 6, "a row that took something keeps its numbers");
  const c = addPc(t, e, "Dez");
  assert.ok(Engine.applyEncounterHit(t, e, c, FIGHT_HIT, {}).ok);
  assert.ok(Engine.editParticipant(t, e, c, { name: "Rook 3" }).ok);
  assert.equal(rowOf(t, e, c).damage, 7, "a struck row keeps its numbers");
});

// ── The crew as buttons (Decision 262): seatPicks, and a seat added once ──
// The engine runs in its own realm, so lists are copied out before deepEqual.
const names262 = (t, n, f = p => p.name) => Array.from(Engine.seatPicks(t, n), f);
const deadAir = () => Engine.migrateTable(JSON.parse(readFileSync(join(ROOT, "samples", "dead-air.shadows-table.json"), "utf8")));

test("262: seatPicks lists the active seats with a name, in the Players tab's order, and marks those a name answers to", () => {
  const t = deadAir();
  const picks = Array.from(Engine.seatPicks(t, []));
  assert.deepEqual(picks.map(p => p.name), ["Mara Okonkwo", "Dex Villanueva", "Juno Park"]);
  assert.ok(picks.every(p => /^TAG-/.test(p.tag) && typeof p.player === "string" && p.in === false));
  assert.ok(!picks.some(p => p.name.startsWith("TAG-")), "a seat with no name has no button");
  const nameless = Array.from(Engine.playerList(t)).flatMap(g => Array.from(g.folded)).find(v => !v.named);
  assert.ok(nameless, "the sample has a seat that is only a TAG");
  assert.ok(Engine.setSeat(t, nameless.tag, { status: "active" }).ok);
  assert.deepEqual(names262(t, []), ["Mara Okonkwo", "Dex Villanueva", "Juno Park"], "an active seat with no name has no button");
  assert.deepEqual(names262(t, ["dex"], p => p.in), [false, true, false], "a name that answers to a seat marks it");
  assert.deepEqual(names262(t, ["Kit Moreau"], p => p.in), [false, false, false], "a benched seat's name marks no button");
});

test("262: seatPicks is total", () => {
  const t = deadAir();
  for (const bad of [null, undefined, {}, 5, "x", { players: "x" }]) assert.deepEqual(Array.from(Engine.seatPicks(bad, [])), []);
  assert.deepEqual(Array.from(Engine.seatPicks({ ...t, players: "x" }, [])), []);
  assert.deepEqual(names262(t, "nope", p => p.in), [false, false, false]);
  assert.deepEqual(names262(t, [5, {}, null, "Juno"], p => p.in), [false, false, true]);
});

test("262: seatPicks never marks a seat for a name two seats answer to", () => {
  const { t, pid } = seatFightTable();
  const other = seatFightFile("Wren");
  other.meta.id = "TAG-ZZZZ-ZZZZ-ZZZZ";
  const r = Engine.importSeat(t, pid, other);
  assert.ok(r.ok, r.why);
  Engine.setSeat(t, r.tag, { names: ["Dez"] });
  assert.equal(Engine.seatFor(t, "Dez"), null);
  assert.deepEqual(names262(t, ["Dez"], p => p.in), [false, false]);
});

test("262: addParticipant refuses a PC row for a seat already in, and a typed name that answers to it", () => {
  const t = deadAir(), e = t.encounters.find(x => x.status === "running").id;
  const before = JSON.stringify(t);
  for (const name of ["Mara Okonkwo", "mara", "  MARA  "]) {
    const r = Engine.addParticipant(t, e, { kind: "pc", name });
    assert.deepEqual([r.ok, r.why], [false, "Already in."], name);
  }
  assert.equal(JSON.stringify(t), before, "a refusal writes nothing");
  assert.ok(Engine.addParticipant(t, e, { kind: "pc", name: "Wren" }).ok);
  assert.ok(Engine.addParticipant(t, e, { kind: "pc", name: "Wren" }).ok, "a name no seat answers to can be added twice");
});

test("262: once a seat's row is removed it can be added again", () => {
  const t = deadAir(), e = t.encounters.find(x => x.status === "running").id;
  const row = Engine.encounterView(t, e, []).rows.find(r => r.row.name === "Mara Okonkwo").row;
  assert.ok(Engine.removeParticipant(t, e, row.id).ok);
  assert.ok(Engine.addParticipant(t, e, { kind: "pc", name: "Mara" }).ok);
  assert.equal(Engine.addParticipant(t, e, { kind: "pc", name: "Mara Okonkwo" }).why, "Already in.");
});

// ── L5: a Major on one weapon or armor row (Decision 263) ──────────────
const L5_LADDER = ["1d4", "1d6", "1d8", "1d10", "1d12"];
const L5_SIX = ["tuned-edge", "custom-fit", "signature-weapon", "iconic-weapon", "legendary-weapon", "weapon-expert"];
const hold = (ch, ...ids) => ids.forEach(id => ch.progression.milestones.major.push({ id, date: "2026-11-01" }));
// A locked Professional, every stat 5, Handguns and Melee rank 3, carrying a Combat Knife, the AP-7, a Cheapshot,
// a written-in Pipe and the Urban Tactics Vest (worn).
function l5Char() {
  const ch = l3Char(5);
  ch.identity.archetype = "professional";
  ch.skills.melee = { rank: 3, ipe: 0 };
  const at = {};
  at.knife = l3Have(ch, "weapons", "combat-knife");
  at.ap7 = l3Have(ch, "weapons", "ap7-sentry");
  at.cheap = l3Have(ch, "weapons", "cheapshot");
  ch.weapons.push(customRow({ name: "Pipe", damage: "BOD+2", category: "melee" }));
  at.pipe = ch.weapons.length - 1;
  at.vest = l3Have(ch, "armor", "urban-tactics-vest");
  return { ch, at };
}
const lines = ch => ch.weapons.map((w, i) => plain(Engine.weaponLine(ch, i)));
const rowsOf = (ch, id) => Engine.majorRows(ch).find(r => r.id === id);

test("L5 1 (engine): Tuned Edge on a weapon adds 1 to its damage, lists it, and stays on it when another row is removed", () => {
  const { ch, at } = l5Char();
  const before = lines(ch);
  hold(ch, "tuned-edge");
  assert.deepEqual(lines(ch), before, "held and on no row moved a line");
  assert.deepEqual(plain(Engine.setMajorRow(ch, "tuned-edge", at.ap7)), { ok: true, moved: null });
  const now = lines(ch);
  assert.equal(now[at.ap7].damage, before[at.ap7].damage + 1);
  assert.deepEqual(now[at.ap7].bonuses, [{ to: "damage", amount: 1, from: "Tuned Edge" }]);
  assert.deepEqual(now[at.ap7].majors, [{ id: "tuned-edge", name: "Tuned Edge" }]);
  [at.knife, at.cheap, at.pipe].forEach(i => assert.deepEqual(now[i], before[i], `row ${i} moved`));
  // a written-in row: damage + 1 on the line, the stored text untouched
  assert.deepEqual(plain(Engine.setMajorRow(ch, "tuned-edge", at.pipe)), { ok: true, moved: 'AP-7 "Sentry"' });
  assert.equal(Engine.weaponLine(ch, at.pipe).damage, before[at.pipe].damage + 1);
  assert.equal(ch.weapons[at.pipe].damage, "BOD+2", "the stored damage changed");
  assert.ok(!Object.hasOwn(ch.weapons[at.ap7], "majors"), "an empty list stayed on the row it left");
  // the pointer is on the row, not an index: remove an earlier row and it stays on the AP-7
  Engine.setMajorRow(ch, "tuned-edge", at.ap7);
  assert.equal(Engine.removeLoadout(ch, "weapons", at.knife).ok, true);
  const ap7 = ch.weapons.findIndex(w => w.id === "ap7-sentry");
  assert.equal(ap7, at.ap7 - 1);
  assert.deepEqual(plain(Engine.weaponLine(ch, ap7).majors), [{ id: "tuned-edge", name: "Tuned Edge" }]);
  assert.equal(rowsOf(ch, "tuned-edge").index, ap7);
  assert.equal(rowsOf(ch, "tuned-edge").rowName, 'AP-7 "Sentry"');
  // remove its own row: it is on none
  Engine.removeLoadout(ch, "weapons", ap7);
  assert.equal(rowsOf(ch, "tuned-edge").index, null);
  assert.equal(rowsOf(ch, "tuned-edge").rowName, null);
  // removing the Major takes it off its row
  const cheap = ch.weapons.findIndex(w => w.id === "cheapshot");
  Engine.setMajorRow(ch, "tuned-edge", cheap);
  const held = Engine.weaponLine(ch, cheap).damage;
  Engine.untakeMilestone(ch, "major", 0);
  assert.equal(Engine.weaponLine(ch, cheap).damage, held - 1);
  assert.ok(ch.weapons.every(w => !Object.hasOwn(w, "majors")), "untaking left the id on a row");
});

test("L5 2 (engine): Custom Fit steps a body piece's PROT die up the ladder, never past d12, and the hit reads the stepped die", () => {
  assert.deepEqual(plain(D.armorRules.protDice), L5_LADDER);
  const bodies = D.armor.filter(a => (a.slot || "body") === "body" && /^1d\d+$/.test(a.prot || ""));
  assert.ok(bodies.length >= 20);
  for (const def of bodies) {
    const ch = l3Char();
    const i = l3Have(ch, "armor", def.id);
    hold(ch, "custom-fit");
    assert.equal(Engine.setMajorRow(ch, "custom-fit", i).ok, true, def.id);
    const p = Engine.armorState(ch).pieces[i];
    const want = L5_LADDER[Math.min(L5_LADDER.indexOf(def.prot) + 1, 4)];
    assert.equal(p.prot, want, def.id);
    assert.equal(p.protMax, Number(want.slice(2)), def.id);
    assert.equal(p.protBase, def.prot, def.id);
    assert.deepEqual(plain(p.majors), [{ id: "custom-fit", name: "Custom Fit" }]);
    Engine.setWorn(ch, i, false);
    assert.equal(Engine.armorState(ch).pieces[i].prot, want, "a carried piece is stepped too");
  }
  // a written-in piece typed 1d12 stays 1d12; a 2d6 is refused; a head piece is refused
  const { ch, at } = l5Char();
  hold(ch, "custom-fit");
  Engine.addCustomLoadout(ch, "armor"); const top = ch.armor.length - 1;
  ch.armor[top].prot = "1d12"; ch.armor[top].name = "Plate";
  assert.equal(Engine.setMajorRow(ch, "custom-fit", top).ok, true);
  assert.equal(Engine.armorState(ch).pieces[top].prot, "1d12");
  assert.equal(Engine.armorState(ch).pieces[top].protMax, 12);
  ch.armor[top].prot = "2d6";
  assert.deepEqual(plain(Engine.setMajorRow(ch, "custom-fit", top)), { ok: false, why: "Custom Fit needs a PROT that's one die, like 1d6." });
  assert.equal(Engine.armorState(ch).pieces[top].protMax, null, "a die the ladder doesn't hold was stepped");
  const hand = l3Have(ch, "armor", D.armor.find(a => a.slot === "head").id);
  assert.equal(Engine.setMajorRow(ch, "custom-fit", hand).ok, false);
  // the hit: the vest is 1d6 (cap 6); with Custom Fit it takes an 8
  const hit = { damage: 12, damageType: "ballistic", protRoll: 8 };
  assert.equal(Engine.resolveHit(ch, hit).ok, false, "an 8 passed a d6");
  assert.equal(Engine.setMajorRow(ch, "custom-fit", at.vest).ok, true);
  assert.equal(Engine.resolveHit(ch, hit).ok, true);
  const refused = Engine.resolveHit(ch, { ...hit, protRoll: 9 });
  assert.equal(refused.ok, false);
  assert.match(refused.why, /1d8/);
});

test("L5 3 (engine): Signature Weapon adds 2 mod slots to a catalog weapon, and Iconic and Legendary 1 each to the same one", () => {
  const { ch, at } = l5Char();
  const slots = i => Engine.weaponLine(ch, i).modSlots;
  assert.equal(slots(at.ap7).slots, 3);
  hold(ch, "iconic-weapon");
  assert.equal(slots(at.ap7).slots, 3, "Iconic counted without Signature");
  hold(ch, "signature-weapon");
  assert.equal(slots(at.ap7).slots, 3, "Signature counted on no row");
  assert.equal(Engine.setMajorRow(ch, "signature-weapon", at.ap7).ok, true);
  assert.equal(slots(at.ap7).slots, 6, "Signature + Iconic");
  assert.deepEqual(plain(Engine.weaponLine(ch, at.ap7).majors.map(m => m.id)), ["signature-weapon", "iconic-weapon"]);
  hold(ch, "legendary-weapon");
  assert.equal(slots(at.ap7).slots, 7);
  assert.equal(slots(at.ap7).free, 7);
  assert.equal(slots(at.cheap).slots, 0);
  for (const mod of ["Silencer", "Laser Sight", "Holo Sight", "Flashlight"]) assert.equal(Engine.addWeaponMod(ch, at.ap7, mod).ok, true, mod);
  assert.equal(slots(at.ap7).used, 4, "a fourth slot was refused");
  assert.equal(Engine.weaponModOptions(ch, at.ap7).free, 3);
  [3, 2, 1, 0].forEach(n => Engine.removeWeaponMod(ch, at.ap7, n));
  // the Cheapshot has none of its own: Signature gives it two
  assert.equal(Engine.weaponModOptions(ch, at.cheap).options.every(o => /no mod slots/.test(o.why || "")), true);
  assert.equal(Engine.setMajorRow(ch, "signature-weapon", at.cheap).ok, true);
  assert.equal(slots(at.cheap).slots, 4);
  assert.equal(Engine.weaponModOptions(ch, at.cheap).options.some(o => /no mod slots/.test(o.why || "")), false);
  assert.equal(slots(at.ap7).slots, 3, "the old row kept the followers' slots");
  // on a written-in weapon it is refused
  assert.deepEqual(plain(Engine.setMajorRow(ch, "signature-weapon", at.pipe)), { ok: false, why: "A weapon you wrote in takes no mods." });
});

test("L5 4 (engine): Weapon Expert puts a 1d4 kicker on the line, a 1d6 when an unconditional 1d4 already reaches its Skill, and a note for a conditional one", () => {
  const { ch, at } = l5Char();
  hold(ch, "weapon-expert");
  const before = plain(Engine.weaponLine(ch, at.ap7));
  assert.deepEqual(before.kickers, []);
  Engine.setMajorRow(ch, "weapon-expert", at.ap7);
  const l = plain(Engine.weaponLine(ch, at.ap7));
  assert.deepEqual(l.kickers, [{ die: "1d4", from: "Weapon Expert" }]);
  assert.equal(l.attack, before.attack, "a kicker is never in the number");
  assert.equal(l.damage, before.damage);
  assert.deepEqual(plain(Engine.weaponLine(ch, at.knife).kickers), []);
  // no unconditional 1d4 reaches an attack Skill in the real data, so the rest is read from a fixture
  const spec = D.milestones.majorGeneral.find(m => m.id === "specialist");
  hold(ch, "specialist");
  withData(spec, "grants", [{ type: "kicker", die: "1d4", skills: ["handguns"] }], () => {
    assert.deepEqual(plain(Engine.weaponLine(ch, at.ap7).kickers), [{ die: "1d6", from: "Weapon Expert" }]);
    assert.equal(Engine.weaponLine(ch, at.ap7).attack, before.attack);
  });
  withData(spec, "grants", [{ type: "kicker", die: "1d4", skills: ["handguns"], whenText: "while it counts" }], () => {
    assert.deepEqual(plain(Engine.weaponLine(ch, at.ap7).kickers), [{ die: "1d4", from: "Weapon Expert", instead: [{ die: "1d6", whenText: "while it counts" }] }]);
  });
  withData(spec, "grants", [{ type: "kicker", die: "1d6", skills: ["handguns"] }], () => {
    assert.deepEqual(plain(Engine.weaponLine(ch, at.ap7).kickers), [{ die: "1d4", from: "Weapon Expert" }], "a 1d6 isn't the die it grows");
  });
  withData(spec, "grants", [{ type: "kicker", die: "1d4", skills: ["melee"] }], () => {
    assert.deepEqual(plain(Engine.weaponLine(ch, at.ap7).kickers), [{ die: "1d4", from: "Weapon Expert" }], "another Skill's kicker counted");
  });
});

test("L5 5 (engine): setMajorRow puts a Major on one row, moves it, takes it off, and refuses what doesn't fit, writing nothing", () => {
  const { ch, at } = l5Char();
  const refuses = (id, index, why) => {
    const snap = JSON.stringify(ch);
    const r = Engine.setMajorRow(ch, id, index);
    assert.equal(r.ok, false, `${id} → ${index}`);
    if (why) assert.equal(r.why, why);
    assert.equal(JSON.stringify(ch), snap, `a refusal wrote something (${id} → ${index})`);
  };
  refuses("tuned-edge", at.ap7, "Take it on Progression first.");
  hold(ch, "tuned-edge", "custom-fit", "signature-weapon", "iconic-weapon", "weapon-expert", "specialist");
  refuses("specialist", at.ap7);
  refuses("iconic-weapon", at.ap7, "It follows Signature Weapon: put that one on a weapon.");
  refuses("nope", at.ap7);
  refuses("tuned-edge", 99);
  refuses("tuned-edge", -1);
  refuses("tuned-edge", 1.5);
  refuses("custom-fit", 99);
  assert.equal(Engine.setMajorRow(ch, "tuned-edge", at.knife).ok, true);
  // a move takes it off the old row; so does clearing
  assert.deepEqual(plain(Engine.setMajorRow(ch, "tuned-edge", at.ap7)), { ok: true, moved: "Combat Knife" });
  assert.ok(!Object.hasOwn(ch.weapons[at.knife], "majors"));
  assert.deepEqual(plain(ch.weapons[at.ap7].majors), ["tuned-edge"]);
  assert.deepEqual(plain(Engine.setMajorRow(ch, "tuned-edge", null)), { ok: true, moved: 'AP-7 "Sentry"' });
  assert.ok(ch.weapons.every(w => !Object.hasOwn(w, "majors")));
  // LQ32: six slots of mods on a three-slot weapon with Signature and Iconic, and Signature won't leave
  Engine.setMajorRow(ch, "signature-weapon", at.ap7);
  for (const mod of ["Silencer", "Laser Sight", "Holo Sight", "Flashlight", "Biometrics"]) assert.equal(Engine.addWeaponMod(ch, at.ap7, mod).ok, true, mod);
  assert.equal(Engine.weaponLine(ch, at.ap7).modSlots.used, 6);
  refuses("signature-weapon", at.knife, "Take 3 slots of mods off first: Signature Weapon's slots are in use.");
  refuses("signature-weapon", null, "Take 3 slots of mods off first: Signature Weapon's slots are in use.");
  [4, 3, 2].forEach(n => Engine.removeWeaponMod(ch, at.ap7, n));
  assert.equal(Engine.setMajorRow(ch, "signature-weapon", at.knife).ok, true, "two slots of mods fit the weapon's own three");
  // removing the Major itself can't be refused: a line over its slots says so
  Engine.setMajorRow(ch, "signature-weapon", at.ap7);
  Engine.addWeaponMod(ch, at.ap7, "Holo Sight");
  Engine.addWeaponMod(ch, at.ap7, "Flashlight");
  assert.equal(Engine.weaponLine(ch, at.ap7).modSlots.used, 4);
  Engine.untakeMilestone(ch, "major", ch.progression.milestones.major.findIndex(m => m.id === "signature-weapon"));
  const over = Engine.weaponLine(ch, at.ap7).modSlots;
  assert.deepEqual([over.slots, over.used, over.free, over.over], [3, 4, 0, 1]);
  assert.equal(Engine.weaponModOptions(ch, at.ap7).options.every(o => !o.ok), true, "a mod fit a weapon over its slots");
  // a move to the row it is on changes nothing
  Engine.setMajorRow(ch, "tuned-edge", at.ap7);
  assert.deepEqual(plain(Engine.setMajorRow(ch, "tuned-edge", at.ap7)), { ok: true, moved: null });
  assert.deepEqual(plain(ch.weapons[at.ap7].majors), ["tuned-edge"]);
});

test("L5 6 (engine): migrate to 0.32 keeps a well-formed majors list and drops the rest", () => {
  const mk = (weapons, armor) => {
    const { ch } = l5Char();
    ch.meta.schemaVersion = "0.31";
    while (ch.weapons.length < weapons.length) ch.weapons.push(customRow({}));
    weapons.forEach((m, i) => { ch.weapons[i].majors = m; });
    (armor || []).forEach((m, i) => { ch.armor[i].majors = m; });
    return ch;
  };
  const clean = (w, a) => Engine.migrate(plain(mk(w, a)));
  assert.equal(clean([]).meta.schemaVersion, "0.37");
  const w = clean(["tuned-edge", ["tuned-edge", "tuned-edge"], [5, null, "nope", "custom-fit"], ["iconic-weapon"], ["tuned-edge", "weapon-expert"]]).weapons;
  assert.ok(!Object.hasOwn(w[0], "majors"), "a string");
  assert.deepEqual(w[1].majors, ["tuned-edge"], "once");
  assert.ok(!Object.hasOwn(w[2], "majors"), "junk and an armor Major on a weapon");
  assert.ok(!Object.hasOwn(w[3], "majors"), "a follows Major is never placed");
  assert.deepEqual(w[4].majors, ["weapon-expert"], "the first row holding an id keeps it, the later loses it");
  assert.deepEqual(clean([], [["custom-fit", "tuned-edge"]]).armor[0].majors, ["custom-fit"]);
  const twice = clean([["tuned-edge"], ["tuned-edge"]]);
  assert.deepEqual(twice.weapons[0].majors, ["tuned-edge"]);
  assert.ok(!Object.hasOwn(twice.weapons[1], "majors"));
  assert.deepEqual(Engine.migrate(plain(twice)), twice, "migrate twice changed something");
  // a file with no majors comes through the same
  const { ch } = l5Char();
  ch.meta.schemaVersion = "0.31";
  const none = Engine.migrate(plain(ch));
  assert.ok(none.weapons.every(x => !Object.hasOwn(x, "majors")) && none.armor.every(x => !Object.hasOwn(x, "majors")));
  // held is computed, not stored: the id stays on a row of a character who holds nothing, and counts for nothing
  const unheld = clean([["tuned-edge"]]);
  assert.deepEqual(unheld.weapons[0].majors, ["tuned-edge"]);
  assert.equal(Engine.weaponLine(unheld, 0).damage, Engine.weaponLine(none, 0).damage, "an unheld Major counted");
});

test("L5 7 (engine): a row Major's grants reach only its row, never a Skill's row or another weapon", () => {
  const { ch, at } = l5Char();
  const skills = () => Object.fromEntries(D.skills.map(s => [s.id, plain(Engine.skillLine(ch, s.id))]));
  const bare = skills();
  hold(ch, ...L5_SIX);
  Engine.setMajorRow(ch, "tuned-edge", at.ap7);
  Engine.setMajorRow(ch, "custom-fit", at.vest);
  Engine.setMajorRow(ch, "signature-weapon", at.ap7);
  Engine.setMajorRow(ch, "weapon-expert", at.ap7);
  const held = skills();
  for (const id of Object.keys(bare)) {
    const a = plain(held[id]), b = plain(bare[id]);
    if (["deception", "intimidation", "persuasion", "seduction"].includes(id)) {
      assert.ok(a.marks.some(m => m.from === "Iconic Weapon"), `${id}: Iconic's +5 is gone`);
      a.marks = a.marks.filter(m => m.from !== "Iconic Weapon");
    }
    assert.deepEqual(a, b, `${id} moved`);
  }
  [at.knife, at.cheap, at.pipe].forEach(i => {
    const l = plain(Engine.weaponLine(ch, i));
    assert.deepEqual([l.bonuses, l.kickers, l.majors], [[], [], []], `row ${i} took a Major that is on another row`);
  });
});

test("L5 6b (engine): every reader survives a row, and a majors list, of any shape", () => {
  const junk = [undefined, null, "x", 5, [], [null], [5, {}], ["tuned-edge"], ["nope"], ["x".repeat(10000)], Array.from({ length: 500 }, (_, i) => "m" + i), { a: 1 }];
  const readers = [c => Engine.majorRows(c), c => Engine.setMajorRow(c, "tuned-edge", 0), c => Engine.setMajorRow(c, "custom-fit", null), c => Engine.weaponLine(c, 0), c => Engine.armorState(c)];
  const odd = { ...degenerates(), null: null, empty: {}, "rows a string": { weapons: "x", armor: "y" },
    "rows 5": { weapons: [5], armor: [5], progression: { milestones: { major: [{ id: "tuned-edge" }] } } } };
  for (const [label, ch] of Object.entries(odd)) for (const f of readers) assert.doesNotThrow(() => f(ch), label);
  for (const m of junk) {
    const { ch, at } = l5Char();
    hold(ch, ...L5_SIX);
    if (m !== undefined) { ch.weapons.forEach(w => { w.majors = m; }); ch.armor.forEach(w => { w.majors = m; }); }
    assert.doesNotThrow(() => { Engine.majorRows(ch); Engine.armorState(ch); ch.weapons.forEach((w, i) => Engine.weaponLine(ch, i)); Engine.setMajorRow(ch, "tuned-edge", at.ap7); });
    const mig = Engine.migrate(plain(ch));
    assert.ok(mig.weapons.concat(mig.armor).every(r => r.majors === undefined || (Array.isArray(r.majors) && r.majors.length > 0 && r.majors.length <= 3 && r.majors.every(x => typeof x === "string"))));
  }
});

// ── W143: powers bought with Character Points (Decisions 264, 265) ──────────
// A power of the character's own pool is learned at rank 1 for 5 CP, every power
// rank CP buys is a Boost, and an Arcanist's Disciplines follow Scott's rule.
const wcpRank = (ch, id) => (Engine.archetypePowers(ch).find(p => p.id === id) || { rank: 0 }).rank;

test("Decision 264: 5 CP learns an unheld Bloodline power at rank 1, and a second rank to Max Starting Rank", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });   // 10 CP, Max Starting Rank 2, nothing placed
  const before = Engine.cp(ch).spent;
  assert.ok(Engine.powerRanks(ch).find(p => p.id === "bone-spines").learn, "Bone Spines isn't offered to learn first");
  assert.ok(Engine.buyPowerRank(ch, "bone-spines", 1).ok);
  same([wcpRank(ch, "bone-spines"), Engine.cp(ch).spent - before], [1, 5]);
  assert.ok(Engine.buyPowerRank(ch, "bone-spines", 1).ok);
  same([wcpRank(ch, "bone-spines"), Engine.cp(ch).spent - before], [2, 10]);
  assert.equal(Engine.buyPowerRank(ch, "bone-spines", 1).why, `${VAD().powers.find(p => p.id === "bone-spines").name} is at its highest starting rank, 2.`);
  assert.ok(!Engine.powerRanks(ch).find(p => p.id === "bone-spines").learn, "a learned power is still offered to learn");
});

test("Decision 264: giving back a learned power's last rank refunds 5 CP and it is unheld again", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  Engine.buyPowerRank(ch, "bone-spines", 1); Engine.buyPowerRank(ch, "bone-spines", 1);
  assert.ok(Engine.buyPowerRank(ch, "bone-spines", -1).ok);
  same(Engine.cp(ch).spent, 5);
  assert.ok(Engine.buyPowerRank(ch, "bone-spines", -1).ok);
  same([Engine.cp(ch).spent, "bone-spines" in ch.archetypeChoices.powerCp], [0, false]);
  assert.ok(Engine.powerRanks(ch).find(p => p.id === "bone-spines").learn, "not back in Learn a new power");
  const row = Engine.powerCpState(ch).find(r => r.id === "bone-spines");
  same([row.held, row.start, row.cp], [false, 0, 0]);
});

test("Decision 264: a Street Vampire learns one power at rank 1 with its 5 CP, and raises none", () => {
  const ch = vampire("strigoi", { pl: "street", locked: false });   // 5 CP, Max Starting Rank 1
  Engine.placeBasePower(ch, "shadow-play", 1); Engine.placeBasePower(ch, "veil-of-night", 1);
  assert.ok(Engine.buyPowerRank(ch, "bone-spines", 1).ok);
  same([wcpRank(ch, "bone-spines"), Engine.cp(ch).left], [1, 0]);
  assert.match(Engine.buyPowerRank(ch, "shadow-play", 1).why, /highest starting rank, 1/);
  assert.match(Engine.buyPowerRank(ch, "bone-spines", 1).why, /highest starting rank, 1/);
});

test("Decision 264: a power with no ranks is learned for 5 CP, reads rank 1, and raises no further", () => {
  const ch = vampire("draugur", { pl: "shadows", locked: false });
  assert.ok(Engine.powerRanks(ch).find(p => p.id === "deathless-resilience").learn);
  assert.ok(Engine.buyPowerRank(ch, "deathless-resilience", 1).ok);
  const held = Engine.archetypePowers(ch).find(p => p.id === "deathless-resilience");
  same([held.rank, held.ranked, Engine.cp(ch).spent], [1, false, 5]);
  assert.match(Engine.buyPowerRank(ch, "deathless-resilience", 1).why, /^Deathless Resilience has no ranks\.$/);
  assert.ok(!Engine.powerRanks(ch).find(p => p.id === "deathless-resilience").learn, "still offered to learn");
  // The learned row stays, to take back, and the lock isn't told it's a stray.
  const row = Engine.powerCpState(ch).find(r => r.id === "deathless-resilience");
  same([row.held, row.learned, row.rank, row.cap], [true, true, 1, 1]);
  assert.ok(!Engine.validate("character-points", ch).some(i => /Take back the CP/.test(i.msg)), "a CP-learned unranked power is a stray");
  assert.ok(Engine.buyPowerRank(ch, "deathless-resilience", -1).ok);
  assert.ok(Engine.powerRanks(ch).find(p => p.id === "deathless-resilience").learn);
});

test("Decision 264: a CP rank is a Boost, so the Max CP Boost binds below Max Starting Rank; a placement counts none", () => {
  const ch = vampire("strigoi", { pl: "shadows", locked: false });   // Max Starting Rank 2
  withData(Engine.powerLevel(ch), "maxBoost", 1, () => {
    assert.ok(Engine.buyPowerRank(ch, "bone-spines", 1).ok);
    assert.equal(wcpRank(ch, "bone-spines"), 1);
    assert.match(Engine.buyPowerRank(ch, "bone-spines", 1).why, /^Max Character Point Boost reached: 1 each at Shadows\.$/);
    // A placed power starts at 1 and the placement is no Boost: one CP rank still reaches 2.
    Engine.placeBasePower(ch, "shadow-play", 1);
    assert.ok(Engine.buyPowerRank(ch, "shadow-play", 1).ok);
    assert.equal(wcpRank(ch, "shadow-play"), 2);
    assert.match(Engine.buyPowerRank(ch, "shadow-play", 1).why, /Max Character Point Boost reached/);
  });
});

test("Decision 264: a Base Power can't go in a power CP learned, and Base Powers left don't wait on it", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  withData(VAD().campaignPowerScaling.byPowerLevel.heroic, "basePowers", 6, () => {
    Engine.buyPowerRank(ch, "bone-spines", 1);
    const r = Engine.placeBasePower(ch, "bone-spines", 1);
    assert.equal(r.why, `You learned ${VAD().powers.find(p => p.id === "bone-spines").name} with CP. Take those CP back to place a Base Power on it.`);
    assert.equal(ch.archetypeChoices.basePowers["bone-spines"], undefined);
    assert.ok(Engine.basePowerState(ch).rows.find(x => x.id === "bone-spines").learned);
    for (const id of ["shadow-play", "nightmare-echo", "veil-of-night", "monstrous-maw", "rending-claws"]) assert.ok(Engine.placeBasePower(ch, id, 1).ok, id);
    same(Engine.basePowerState(ch).left, 1);
    assert.equal(Engine.spendable(ch, "basePowers"), false, "Review waits on a Base Power that can't be placed");
  });
});

test("Decision 264: taking back a Base Power takes the CP on it too (BQ5)", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  Engine.placeBasePower(ch, "shadow-play", 1); Engine.buyPowerRank(ch, "shadow-play", 1);
  assert.ok(Engine.placeBasePower(ch, "shadow-play", -1).ok);
  same([ch.archetypeChoices.powerCp["shadow-play"], wcpRank(ch, "shadow-play")], [undefined, 0]);
});

test("Decision 264: powerCpState lists every unheld Bloodline power at rank 0, and only the character's own", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  Engine.placeBasePower(ch, "shadow-play", 1); Engine.placeBasePower(ch, "veil-of-night", 1);
  const want = VAD().powers.filter(p => p.origin === "strigoi" && !["shadow-play", "veil-of-night"].includes(p.id)).map(p => p.id);
  const rows = Engine.powerCpState(ch).filter(r => !r.held);
  same(rows.map(r => r.id), want);
  for (const r of rows) same([r.start, r.cp, r.rank, r.cap, r.origin], [0, 0, 0, 2, "strigoi"], r.id);
  const own = new Set(VAD().powers.filter(p => !p.origin || p.origin === "strigoi").map(p => p.id));
  assert.ok(Engine.powerCpState(ch).every(r => own.has(r.id)), "another Bloodline's power is offered");
});

test("Decision 264: a Professional buys a custom power for 5 CP at creation, and has no learn list", () => {
  const pro = subject(); pro.identity.archetype = "professional"; pro.creation.locked = false;
  same(Engine.powerCpState(pro), []);
  const r = Engine.addCustomPower(pro, { name: "Ghost Sight" }, { creation: true });
  assert.ok(r.ok, r.why); same(r.cost, 5);
});

test("Decision 264: junk in powerCp never throws, and a pool power with CP is no stray", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  for (const junk of ["x", -3, 1.5, null, [], {}, { "iron-hide": 2 }, { "no-such": 1 }, { "bone-spines": "7" }]) {
    ch.archetypeChoices.powerCp = junk;
    assert.doesNotThrow(() => { Engine.powerCpState(ch); Engine.buyPowerRank(ch, "bone-spines", 1); Engine.validate("character-points", ch); Engine.archetypePowers(ch); Engine.spendable(ch, "cp"); });
  }
  ch.archetypeChoices.powerCp = { "iron-hide": 2 };       // an Upyr power on a Strigoi
  assert.ok(Engine.validate("character-points", ch).some(i => i.level === "error" && /Iron Hide isn't a power you hold/.test(i.msg)));
  ch.archetypeChoices.powerCp = { "bone-spines": 1 };     // a pool power CP learned: no error
  assert.ok(!Engine.validate("character-points", ch).some(i => /isn't a power you hold/.test(i.msg)));
  assert.match(Engine.buyPowerRank(ch, "iron-hide", 1).why, /^That power isn't one you can take\.$/);
});

test("Decision 265: Evocation rises the Max CP Boost above its start, and no further, at every power level", () => {
  for (const pl of D.powerLevels) {
    const ch = subject(); ch.creation.locked = false; ch.creation.powerLevel = pl.id;
    withData(pl, "characterPoints", 60, () => {
      const start = Engine.disciplineRanks(ch).find(d => d.id === "evocation").start;
      let n = 0; while (Engine.buyDisciplineRank(ch, "evocation", 1).ok) n++;
      same(Engine.disciplineRanks(ch).find(d => d.id === "evocation").rank, start + pl.maxBoost, pl.id);
      assert.equal(n, pl.maxBoost, pl.id);
      assert.match(Engine.buyDisciplineRank(ch, "evocation", 1).why, new RegExp(`^Max Character Point Boost reached: ${pl.maxBoost} each at ${pl.name}\\.$`));
    });
  }
});

test("Decision 265: Enchantment needs Evocation 3, and Alchemy Enchantment 3, at creation", () => {
  const ch = subject(); ch.creation.locked = false; ch.creation.powerLevel = "heroic";   // Evocation starts at 2, 10 CP
  const rank = id => Engine.disciplineRanks(ch).find(d => d.id === id).rank;
  assert.match(Engine.buyDisciplineRank(ch, "enchantment", 1).why, /^Enchantment needs Evocation 3\.$/);
  assert.ok(Engine.buyDisciplineRank(ch, "evocation", 1).ok);
  assert.ok(Engine.buyDisciplineRank(ch, "enchantment", 1).ok);
  same([rank("evocation"), rank("enchantment"), Engine.cp(ch).left], [3, 1, 0]);
  assert.match(Engine.buyDisciplineRank(ch, "alchemy", 1).why, /^Alchemy needs Enchantment 3\.$/);
  const d = Engine.disciplineRanks(ch);
  same([d.find(x => x.id === "enchantment").needs, d.find(x => x.id === "evocation").needs], [{ id: "evocation", name: "Evocation", rank: 3, met: true }, null]);
});

test("Decision 265: lowering Evocation under Enchantment's prerequisite is allowed and blocks the lock", () => {
  const ch = subject(); ch.creation.locked = false; ch.creation.powerLevel = "heroic";
  Engine.buyDisciplineRank(ch, "evocation", 1); Engine.buyDisciplineRank(ch, "enchantment", 1);
  assert.ok(Engine.buyDisciplineRank(ch, "evocation", -1).ok);
  const errs = Engine.validate("character-points", ch).filter(i => i.level === "error").map(i => i.msg);
  assert.ok(errs.includes("Enchantment needs Evocation 3. Raise Evocation or take back Enchantment."), errs.join(" | "));
  assert.equal(Engine.buyDisciplineRank(ch, "nothing", -1).ok, false);
  assert.equal(Engine.buyDisciplineRank(ch, "alchemy", -1).ok, false, "nothing bought to give back");
});

test("Decision 265: IP can't buy Enchantment's first rank before Evocation 3, and can after", () => {
  const ch = subject(); ch.creation.powerLevel = "heroic"; ch.progression.ip.earned = 1000;   // locked; Evocation 2
  assert.match(Engine.ipCost(ch, "power", "enchantment").why, /^Enchantment needs Evocation 3\.$/);
  ch.progression.powerIpe = { evocation: 1 };
  const c = Engine.ipCost(ch, "power", "enchantment");
  assert.ok(c.ok && c.cost === D.ip.powerIncreaseCost.newPower, JSON.stringify(c));
  // After lock the full rank counts, IP included: an Arcanist who raised Evocation in play can buy it.
  assert.equal(Engine.disciplineRanks(ch).find(d => d.id === "enchantment").needs.met, true);
});

test("Decisions 264, 265: a locked file over the new caps loads unchanged and is reported nowhere", () => {
  const a = subject(); a.creation.powerLevel = "street";
  a.archetypeChoices.disciplines = { enchantment: 2 };
  const v = vampire("strigoi", { pl: "heroic", locked: true });
  v.archetypeChoices.powerCp = { "shadow-play": 3 }; v.archetypeChoices.basePowers = { "shadow-play": 1 };
  for (const ch of [a, v]) {
    ch.meta.gamedataVersion = D.meta.gamedataVersion;
    const saved = JSON.parse(JSON.stringify(ch)), mig = Engine.migrate(JSON.parse(JSON.stringify(ch)));
    same(mig.archetypeChoices, saved.archetypeChoices);
    same(Engine.versionCheck(mig), []);
  }
  same(Engine.migrate(JSON.parse(JSON.stringify(v))).archetypeChoices.powerCp, { "shadow-play": 3 });
  // The sheet shows the stored ranks, not capped ones.
  const ma = Engine.migrate(JSON.parse(JSON.stringify(a))), mv = Engine.migrate(JSON.parse(JSON.stringify(v)));
  same(Engine.disciplineRanks(ma).map(d => `${d.id}:${d.rank}`).filter(x => /^(evocation|enchantment|alchemy)/.test(x)), ["evocation:1", "enchantment:2", "alchemy:0"]);
  assert.equal(Engine.archetypePowers(mv).find(p => p.id === "shadow-play").rank, 4);
});

test("Decision 264: a file saved with CP on a pool power it didn't hold round-trips through migrate() byte for byte", () => {
  const ch = vampire("strigoi", { pl: "heroic", locked: false });
  ch.archetypeChoices.powerCp = { "bone-spines": 2 };
  const saved = JSON.stringify(ch.archetypeChoices);
  assert.equal(JSON.stringify(Engine.migrate(JSON.parse(JSON.stringify(ch))).archetypeChoices), saved);
});

test("Decisions 264, 265: the new readers are total on junk", () => {
  const ch = subject(); ch.creation.locked = false;
  for (const junk of ["x", -1, null, [], { evocation: "9", enchantment: -2, nope: 5 }]) {
    ch.archetypeChoices.disciplines = junk;
    assert.doesNotThrow(() => { Engine.disciplineRanks(ch); Engine.buyDisciplineRank(ch, "enchantment", 1); Engine.buyDisciplineRank(ch, "evocation", -1); Engine.ipCost(ch, "power", "alchemy"); Engine.validate("character-points", ch); Engine.spendable(ch, "cp"); });
  }
  const spec = D.archetypes.find(a => a.coreMechanic && a.coreMechanic.disciplines).coreMechanic.disciplines;
  const alch = spec.list.find(d => d.id === "alchemy");
  withData(alch, "prerequisite", { discipline: "no-such", rank: 3 }, () => {
    ch.archetypeChoices.disciplines = {};
    assert.doesNotThrow(() => Engine.disciplineRanks(ch));
    assert.equal(Engine.disciplineRanks(ch).find(d => d.id === "alchemy").needs, null);
    assert.doesNotThrow(() => Engine.buyDisciplineRank(ch, "alchemy", 1));
  });
});

test("Decision 265: the Arcanist's Discipline ceiling is the Max CP Boost, and a declared maxRankBy is still honoured", () => {
  const ch = subject(); ch.creation.locked = false; ch.creation.powerLevel = "heroic";
  const spec = D.archetypes.find(a => a.coreMechanic && a.coreMechanic.disciplines).coreMechanic.disciplines;
  assert.equal(spec.maxRankBy, undefined, "maxRankBy is still on the Arcanist");
  assert.equal(Engine.disciplineCap(ch), null);
  withData(spec, "maxRankBy", "powerLevel.characterPoints", () => {
    assert.equal(Engine.disciplineCap(ch), 10);
    const evo = Engine.disciplineRanks(ch).find(d => d.id === "evocation");
    same([evo.cap, evo.capBy], [5, "boost"]);   // start 2 + 3 Boosts
    withData(spec, "maxRankBy", "powerLevel.maxBoost", () => same(Engine.disciplineRanks(ch).find(d => d.id === "evocation").cap, 3));
  });
});

// ── Sustained powers run (H1, Decision 266, W110) ─────────────────────
// A power with `run` is started by its player; Start and every Turn Reset spend its SFR through the
// tracker's one writer, so the round's count (Decision 225) includes it. runningPowers is the one reader.
function upyrRunning(ranks = { "iron-hide": 2 }) {
  const ch = vampire("upyr", { pl: "heroic" });
  ch.archetypeChoices.basePowers = Object.assign({}, ranks);
  return ch;
}
const sfrNow = ch => [ch.trackers.sfr.spent, ch.trackers.sfr.turn];
function wildblood(rankIpe = 3) {
  const ch = werewolf("wildblood");
  ch.creation.powerLevel = "street";
  ch.archetypeChoices.basePowers = { "let-it-loose": 1 };
  ch.progression.powerIpe["let-it-loose"] = rankIpe;
  return ch;
}

test("Decision 266: starting Iron Hide spends rank SFR into this round", () => {
  const ch = upyrRunning();
  same([Engine.sfr(ch).value, Engine.sfr(ch).rou], [17, 6]);
  const r = Engine.startPower(ch, "iron-hide");
  assert.equal(r.ok, true, r.why);
  same(ch.trackers.running, [{ id: "iron-hide" }]);
  same(sfrNow(ch), [2, 2]);
  assert.equal(Engine.isRunning(ch, "iron-hide"), true);
  assert.equal(Engine.runningPowers(ch)[0].sfr, 2);
  same([r.sfr, r.turn, r.overCap], [2, 2, null]);
});

test("Decision 266: a Turn Reset charges a running power again", () => {
  const ch = upyrRunning();
  Engine.startPower(ch, "iron-hide");
  Engine.adjustPanelTracker(ch, "sfr", 2);
  same(sfrNow(ch), [4, 4]);
  const r = Engine.resolveReset(ch, {});
  same(r.running, [{ id: "iron-hide", name: "Iron Hide", sfr: 2, payable: true, left: 13 }]);
  assert.equal(r.hasEffect, true);
  const a = Engine.applyReset(ch, {}, {});
  same(sfrNow(ch), [6, 2], "zero the round, then charge the kept power into the new one");
  same(a.charged, [{ id: "iron-hide", sfr: 2 }]);
  assert.equal(Engine.isRunning(ch, "iron-hide"), true);
});

test("Decision 266: a power stopped at Turn Reset isn't charged", () => {
  const ch = upyrRunning();
  Engine.startPower(ch, "iron-hide");
  Engine.adjustPanelTracker(ch, "sfr", 2);
  const a = Engine.applyReset(ch, {}, { stop: ["iron-hide"] });
  same(sfrNow(ch), [4, 0]);
  same(ch.trackers.running, []);
  same(a.stopped, [{ id: "iron-hide", why: "stop" }]);
});

test("Decision 266: a running power the pool can't pay stops at Turn Reset (HQ2)", () => {
  const ch = upyrRunning();
  ch.trackers.sfr.spent = 16;
  ch.trackers.running = [{ id: "iron-hide" }];
  const r = Engine.resolveReset(ch, {});
  same([r.running[0].payable, r.running[0].left], [false, 1]);
  const a = Engine.applyReset(ch, {}, {});
  same(sfrNow(ch), [16, 0], "nothing is charged for a power the pool can't pay");
  same(ch.trackers.running, []);
  same(a.stopped, [{ id: "iron-hide", why: "unpaid" }]);
});

test("Decision 266: a Reset pays running powers in order, each from what the one before left", () => {
  const ch = upyrRunning({ "iron-hide": 2, "cold-embrace": 1 });
  ch.trackers.sfr.spent = 13;                  // 4 left: Iron Hide 2 and Cold Embrace 1 both fit
  ch.trackers.running = [{ id: "iron-hide" }, { id: "cold-embrace" }];
  same(Engine.resolveReset(ch, {}).running.map(x => x.payable), [true, true]);
  ch.trackers.sfr.spent = 15;                  // 2 left: Iron Hide takes both, Cold Embrace can't
  same(Engine.resolveReset(ch, {}).running.map(x => x.payable), [true, false]);
  const a = Engine.applyReset(ch, {}, {});
  same([a.charged.map(x => x.id), a.stopped.map(x => x.id), sfrNow(ch)], [["iron-hide"], ["cold-embrace"], [17, 2]]);
});

test("Decision 266: a Werewolf's power runs only in Werewolf Form, and shifting back stops it (0414)", () => {
  const ch = wildblood(0);                      // rank 1
  const no = Engine.startPower(ch, "let-it-loose");
  assert.equal(no.ok, false);
  assert.equal(no.why, "Let It Loose works only in Werewolf Form.");
  assert.equal(Engine.setToggle(ch, "form", "Werewolf").ok, true);
  const yes = Engine.startPower(ch, "let-it-loose");
  assert.equal(yes.ok, true, yes.why);
  assert.equal(ch.trackers.sfr.spent, 1);
  const back = Engine.setToggle(ch, "form", "Human");
  same(back.stopped, ["let-it-loose"]);
  same(ch.trackers.running, []);
  assert.equal(ch.trackers.sfr.spent, 1);
  // A running power read in the wrong form is not running, whatever is stored.
  ch.trackers.running = [{ id: "let-it-loose" }];
  assert.equal(Engine.isRunning(ch, "let-it-loose"), false);
  // Nothing runs outside the form, so a stored entry (a hand-edited file) doesn't start free when the form comes back.
  same(Engine.setToggle(ch, "form", "Werewolf").stopped, []);
  assert.equal(Engine.isRunning(ch, "let-it-loose"), false, "a stale entry ran on the shift without paying");
  same([ch.trackers.running, ch.trackers.sfr.spent], [[], 1]);
});

test("Decision 266: past Rate of Use a Werewolf's power still starts, and says it costs more than the RoU (HQ7, 0414)", () => {
  const w = wildblood(3);                       // rank 4, costs 4
  Engine.setToggle(w, "form", "Werewolf");
  same([Engine.sfr(w).value, Engine.sfr(w).rou], [8, 3]);
  const r = Engine.startPower(w, "let-it-loose");
  assert.equal(r.ok, true, r.why);
  same([w.trackers.sfr.spent, r.overCap, r.turn > r.cap, r.cap], [4, { sfr: 4, rou: 3 }, true, 3]);
  const d = vampire("draugur", { pl: "street" });
  d.archetypeChoices.basePowers = { "spectral-veil": 1 };
  d.progression.powerIpe["spectral-veil"] = 2;  // rank 3, costs 5
  same([Engine.sfr(d).value, Engine.sfr(d).rou], [11, 4]);
  const v = Engine.startPower(d, "spectral-veil");
  assert.equal(v.ok, true, v.why);
  same([d.trackers.sfr.spent, v.turn > v.cap, v.cap, v.overCap], [5, true, 4, null]);
});

test("Decision 266: an unranked sustained power costs its flat price (Preternatural Speed)", () => {
  const ch = vampire("strigoi", { pl: "heroic" });
  assert.equal(Engine.startPower(ch, "preternatural-speed").ok, true);
  assert.equal(ch.trackers.sfr.spent, 2);
});

test("Decision 266: a power can't start twice, and Stop refunds nothing (HQ8, HQ9)", () => {
  const ch = upyrRunning();
  Engine.startPower(ch, "iron-hide");
  const again = Engine.startPower(ch, "iron-hide");
  assert.equal(again.ok, false);
  assert.equal(again.why, "Iron Hide is already running.");
  assert.equal(ch.trackers.sfr.spent, 2);
  assert.equal(Engine.stopPower(ch, "iron-hide").ok, true);
  same([ch.trackers.running, ch.trackers.sfr.spent], [[], 2]);
  const gone = Engine.stopPower(ch, "iron-hide");
  assert.equal(gone.ok, false);
  assert.equal(gone.why, "Iron Hide isn't running.");
  assert.equal(Engine.startPower(ch, "bestial-blessings").why, "That power doesn't run.");
  const open = vampire("upyr", { pl: "heroic", locked: false });
  open.archetypeChoices.basePowers = { "iron-hide": 1 };
  assert.equal(Engine.startPower(open, "iron-hide").why, "Powers run once the character is locked.");
});

test("Decision 266: logging a session stops every running power (HQ3)", () => {
  const ch = upyrRunning({ "iron-hide": 2, "cold-embrace": 1 });
  Engine.startPower(ch, "iron-hide"); Engine.startPower(ch, "cold-embrace");
  const r = Engine.logSession(ch, { title: "x" });
  same(r.stopped, ["iron-hide", "cold-embrace"]);
  same(ch.trackers.running, []);
});

test("Decision 266: a running power that isn't held is read as not running, and kept", () => {
  const ch = vampire("strigoi", { pl: "heroic" });
  ch.trackers.running = [{ id: "iron-hide" }];
  same(Engine.runningPowers(ch), []);
  assert.equal(Engine.isRunning(ch, "iron-hide"), false);
  same(Engine.migrate(JSON.parse(JSON.stringify(ch))).trackers.running, [{ id: "iron-hide" }]);
  const r = Engine.resolveReset(ch, {});
  same([r.running, r.hasEffect], [[], false]);
  Engine.applyReset(ch, {}, {});
  assert.equal(ch.trackers.sfr.spent, 0);
});

test("Decision 266: trackers.running round-trips through migrate(), and junk is dropped", () => {
  const old = Engine.newCharacter();
  delete old.trackers.running;
  old.meta.schemaVersion = "0.32";
  const m = Engine.migrate(JSON.parse(JSON.stringify(old)));
  same(m.trackers.running, []);
  assert.equal(m.meta.schemaVersion, "0.37");
  const junk = Engine.newCharacter();
  junk.trackers.running = ["x", { id: 3 }, { id: "iron-hide", used: 2 }, { id: "iron-hide" }, null, { id: "" }];
  same(Engine.migrate(JSON.parse(JSON.stringify(junk))).trackers.running, [{ id: "iron-hide", used: 2 }]);
  const long = Engine.newCharacter();
  long.trackers.running = Array.from({ length: 30 }, (_, i) => ({ id: "p" + i + "x".repeat(200) }));
  const out = Engine.migrate(JSON.parse(JSON.stringify(long))).trackers.running;
  assert.equal(out.length, 20);
  assert.ok(out.every(e => e.id.length <= 120));
  const str = Engine.newCharacter(); str.trackers.running = "iron-hide";
  same(Engine.migrate(JSON.parse(JSON.stringify(str))).trackers.running, []);
});

test("Decision 266: every reader and writer is total on a character with junk in running", () => {
  for (const junk of ["x", 5, {}, [null, {}, { id: 4 }, "iron-hide"], null]) {
    for (const ch of [upyrRunning(), Engine.newCharacter(), vampire(null)]) {
      ch.trackers.running = junk;
      Engine.runningPowers(ch); Engine.runnablePowers(ch); Engine.isRunning(ch, "iron-hide");
      Engine.startPower(ch, "iron-hide"); Engine.stopPower(ch, "iron-hide");
      ch.trackers.running = junk;
      Engine.resolveReset(ch, {}); Engine.applyReset(ch, {}, { stop: "x" });
      Engine.applyReset(ch, {}, null);
    }
  }
  const noArch = Engine.newCharacter();
  same([Engine.runningPowers(noArch), Engine.runnablePowers(noArch)], [[], []]);
  // A run with strings for numbers, and a runsIn naming no panel: no throw, no NaN.
  const ch = upyrRunning();
  const iron = D.archetypes.find(a => a.id === "vampire").powers.find(p => p.id === "iron-hide");
  withData(iron, "run", { sfr: { perRank: "x", plus: "y" }, each: "round" }, () => {
    assert.equal(Engine.runnablePowers(ch).find(p => p.id === "iron-hide").sfr, 0);
    assert.equal(Engine.startPower(ch, "iron-hide").ok, true);
  });
  const wc = wildblood(0); Engine.setToggle(wc, "form", "Werewolf");
  withData(WWD(), "runsIn", { panel: "nope", option: "x" }, () => {
    assert.equal(Engine.startPower(wc, "let-it-loose").ok, true, "a runsIn naming no panel asks for nothing");
    Engine.setToggle(wc, "form", "Human");
  });
});

test("Decision 266 (Ken, 2026-11-05): Start is refused when the pool can't pay, and says what's left", () => {
  const ch = upyrRunning();
  ch.trackers.sfr.spent = 16;                   // 1 left of 17; Iron Hide rank 2 costs 2
  const r = Engine.startPower(ch, "iron-hide");
  assert.equal(r.ok, false);
  assert.equal(r.why, "Iron Hide needs 2 SFR, 1 left.");
  same([ch.trackers.sfr.spent, ch.trackers.running], [16, []]);
  const can = Engine.runnablePowers(ch).find(p => p.id === "iron-hide").can;
  same([can.ok, can.why, can.short], [false, "Iron Hide needs 2 SFR, 1 left.", "Not enough SFR"]);
  ch.trackers.sfr.spent = 15;                   // exactly 2 left pays
  assert.equal(Engine.startPower(ch, "iron-hide").ok, true);
  const w = wildblood(0);
  same(Engine.runnablePowers(w).find(p => p.id === "let-it-loose").can.short, "Werewolf Form only");
});

// ── Powers that answer a hit (H2, Decision 267, W132) ─────────────────
// A running power can make a hit nothing (immune), soak it (absorb), or be ticked to reduce it (react). hitAnswers is the
// one reader of the grant; resolveHit does the stages: immune → armor → Natural Armor → Odin's Aegis → Null Field → melee → Wither Ward / silver.
function draugurAnswers(ranks = { "spectral-veil": 1 }, bod = 6) {
  const ch = vampire("draugur", { pl: "heroic", bod });
  ch.archetypeChoices.basePowers = Object.assign({}, ranks);
  return ch;
}
function forgeFang(ranks = { "null-field": 1 }) {
  const ch = werewolf("forge-fang");
  ch.creation.powerLevel = "street";
  ch.archetypeChoices.basePowers = Object.assign({}, ranks);
  return ch;
}
const vestOn = ch => { ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] }); return ch; };
const H2 = { damageType: "ballistic", category: "regular", location: "torso" };
const pickKeys = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));

test("Decision 267: a running Spectral Veil makes a Physical hit nothing, and Spirit still lands", () => {
  const ch = draugurAnswers();
  assert.equal(Engine.startPower(ch, "spectral-veil").ok, true);
  same([ch.trackers.sfr.spent, ch.trackers.sfr.turn], [3, 3]);
  const on = Engine.resolveHit(ch, { ...H2, damage: 10, powers: ["spectral-veil"] });
  same([on.ok, on.through, on.immuneBy, on.levelsLost, on.prompts.conditions], [true, 0, "Spectral Veil", 0, []]);
  assert.equal(Engine.resolveHit(ch, { ...H2, damage: 10, powers: [] }).through, 10);
  assert.equal(Engine.resolveHit(ch, { ...H2, damage: 10, damageType: "spirit", powers: ["spectral-veil"] }).through, 10);
  const massive = Engine.resolveHit(ch, { ...H2, damage: 10, category: "massive", powers: ["spectral-veil"] });
  same([massive.through, massive.levelsLost, massive.immuneBy], [0, 0, "Spectral Veil"]);
  // Not running: ticking it does nothing.
  const idle = draugurAnswers();
  assert.equal(Engine.resolveHit(idle, { ...H2, damage: 10, powers: ["spectral-veil"] }).through, 10);
});

test("Decision 267: immunity asks no PROT and wears no armor (HQ13)", () => {
  const ch = vestOn(draugurAnswers());
  Engine.startPower(ch, "spectral-veil");
  const on = Engine.resolveHit(ch, { ...H2, damage: 10, protRoll: "", powers: ["spectral-veil"] });
  same([on.ok, on.through, on.patch.armor], [true, 0, null]);
  const off = Engine.resolveHit(ch, { ...H2, damage: 10, protRoll: "", powers: [] });
  same([off.ok, off.why], [false, "Enter the PROT die you rolled."]);
});

test("Decision 267: Red Mist runs from Start and Turn Reset charges nothing for it", () => {
  const ch = upyrRunning({ "red-mist": 1 });
  const r = Engine.startPower(ch, "red-mist");
  assert.equal(r.ok, true, r.why);
  same(sfrNow(ch), [3, 3]);
  const a = Engine.applyReset(ch, {}, {});
  same(sfrNow(ch), [3, 0]);
  same([Engine.isRunning(ch, "red-mist"), a.charged], [true, []]);
  assert.equal(Engine.resolveHit(ch, { ...H2, damage: 10, powers: ["red-mist"] }).through, 0);
});

test("Decision 267: Odin's Aegis takes BOD bonus + 2 × rank off a Spirit hit and spends rank SFR (HQ18)", () => {
  const ch = draugurAnswers({ "odins-aegis": 2 }, 8);
  const a = Engine.applyHit(ch, { ...H2, damage: 10, damageType: "spirit", react: ["odins-aegis"] }, {});
  assert.equal(a.ok, true, a.why);
  same([a.result.reactBy.from, a.result.reactBy.to, a.result.reactBy.sfr], [10, 4, 2]);
  same([ch.trackers.damage, sfrNow(ch)], [4, [2, 2]]);
  const phys = draugurAnswers({ "odins-aegis": 2 }, 8);
  const p = Engine.applyHit(phys, { ...H2, damage: 10, react: ["odins-aegis"] }, {});
  same([p.result.through, phys.trackers.sfr.spent], [10, 0]);
  const low = draugurAnswers({ "odins-aegis": 2 }, 8);
  low.trackers.sfr.spent = Engine.sfr(low).value - 1;
  same(pickKeys(Engine.resolveHit(low, { ...H2, damage: 10, damageType: "spirit", react: ["odins-aegis"] }), ["ok", "why"]), { ok: false, why: "Odin's Aegis needs 2 SFR, 1 left." });
  assert.equal(Engine.applyHit(low, { ...H2, damage: 10, damageType: "spirit", react: ["odins-aegis"] }, {}).ok, false);
  same([low.trackers.sfr.spent, low.trackers.damage], [Engine.sfr(low).value - 1, 0]);
});

test("Decision 267: Null Field absorbs across hits and stops when used up (HQ14)", () => {
  const ch = forgeFang();
  assert.equal(Engine.setToggle(ch, "form", "Werewolf").ok, true);
  const spent0 = ch.trackers.sfr.spent;
  assert.equal(Engine.startPower(ch, "null-field").ok, true);
  assert.equal(ch.trackers.sfr.spent, spent0 + 1);
  const first = Engine.applyHit(ch, { ...H2, damage: 3, damageType: "spirit", powers: ["null-field"] }, {});
  same([first.result.through, first.result.absorbedBy.usedAfter, first.result.absorbedBy.usedUp], [0, 3, false]);
  same(ch.trackers.running, [{ id: "null-field", used: 3 }]);
  same(Engine.hitAnswers(ch).absorb.map(x => x.left), [2]);
  const dmg = ch.trackers.damage;
  const second = Engine.applyHit(ch, { ...H2, damage: 8, damageType: "spirit", powers: ["null-field"] }, {});
  same([second.result.through, second.result.absorbedBy.usedUp, Engine.isRunning(ch, "null-field")], [6, true, false]);
  assert.equal(ch.trackers.damage, dmg + 6);
  // A Physical hit leaves it alone.
  const ph = forgeFang(); Engine.setToggle(ph, "form", "Werewolf"); Engine.startPower(ph, "null-field");
  Engine.applyHit(ph, { ...H2, damage: 8, powers: ["null-field"] }, {});
  same(ph.trackers.running, [{ id: "null-field" }]);
});

test("Decision 267: Silverscar halves Withering from silver, never below 1, and nothing else (HQ16)", () => {
  const ch = werewolf("wildblood"); withMajors(ch, "silverscar");
  const hit = (damage, extra) => Engine.resolveHit(ch, { ...H2, damage, damageType: "blade", category: "withering", ...extra });
  same([hit(9, { silver: true }).through, hit(9, { silver: false }).through, hit(1, { silver: true }).through, hit(9, { silver: true, category: "regular" }).through], [4, 9, 1, 9]);
  same(hit(9, { silver: true }).silverHalved, { by: "Silverscar", from: 9, to: 4 });
  assert.equal(Engine.grants(ch).witheringHalvedBy, null, "Silverscar was read as Wither Ward");
  assert.equal(Engine.hitAsks(ch).silver, true);
  assert.equal(Engine.hitAsks(werewolf("wildblood")).silver, false);
  const v = vTake(vMaj(), "wither-ward");
  const w = Engine.resolveHit(v, { ...H2, damage: 9, damageType: "blade", category: "withering" });
  same([w.through, w.witherHalved.by], [4, "Wither Ward"]);
  assert.equal(Engine.hitAsks(v).silver, false);
});

test("Decision 267: Adaptive Skeleton runs in either form and its Natural Armor starts ticked (HQ17, 0414)", () => {
  const ch = forgeFang({ "null-field": 1 });
  const r = Engine.startPower(ch, "adaptive-skeleton");
  assert.equal(r.ok, true, r.why);
  assert.equal(r.sfr, 2);
  const n = Engine.naturalArmor(ch, ["adaptive-skeleton"]);
  same([n.conditional.map(c => [c.id, c.amount]), n.total], [[["adaptive-skeleton", 2]], 2]);
  assert.equal(Engine.naturalArmor(ch, []).total, 0);
  Engine.setToggle(ch, "form", "Werewolf"); Engine.startPower(ch, "null-field");
  assert.equal(Engine.isRunning(ch, "adaptive-skeleton"), true, "stopped on the shift");
  const back = Engine.setToggle(ch, "form", "Human");
  assert.equal(Engine.isRunning(ch, "adaptive-skeleton"), true, "stopped on the shift back");
  assert.equal(Engine.isRunning(ch, "null-field"), false);
  assert.equal(back.stopped.includes("adaptive-skeleton"), false);
});

test("Decision 267: Icebound Resilience runs, and its +1 doesn't stack with Iron Hide (HQ17, Decision 215)", () => {
  const ch = upyrRunning({ "icebound-resilience": 1, "iron-hide": 1 });
  ch.progression.powerIpe["iron-hide"] = 1;
  assert.equal(Engine.startPower(ch, "icebound-resilience").ok, true);
  assert.equal(Engine.startPower(ch, "iron-hide").ok, true);
  assert.equal(Engine.naturalArmor(ch, ["icebound-resilience", "iron-hide"]).total, 3);
});

test("Decision 267: a running entry keeps a whole used through migrate(), and junk goes", () => {
  const ch = Engine.newCharacter();
  ch.trackers.running = [{ id: "null-field", used: 3.7 }, { id: "a", used: -2 }, { id: "b", used: "x" }, { id: "c", used: 5000 }, { id: "d", used: NaN }];
  const m = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  same(m.trackers.running, [{ id: "null-field", used: 3 }, { id: "a", used: 0 }, { id: "b" }, { id: "c", used: 999 }, { id: "d" }]);
  assert.equal(m.meta.schemaVersion, "0.37");
});

test("Decision 267: hitAnswers, resolveHit and applyHit are total on junk powers, react and silver", () => {
  for (const junk of ["x", 5, {}, [null, 4, {}, "nope", "spectral-veil"], null, true]) {
    for (const ch of [draugurAnswers(), forgeFang(), Engine.newCharacter(), vampire(null)]) {
      Engine.hitAnswers(ch);
      const r = Engine.resolveHit(ch, { ...H2, damage: 5, powers: junk, react: junk, silver: junk });
      assert.equal(r.ok === true && Number.isFinite(r.through), true);
      Engine.applyHit(ch, { ...H2, damage: 5, powers: junk, react: junk, silver: junk }, {});
    }
  }
  const ch = draugurAnswers({ "odins-aegis": 1 });
  const aegis = VAD().powers.find(p => p.id === "odins-aegis");
  withData(aegis, "grants", [{ type: "hitTaken", minus: { stat: "BOD", perRank: "x" }, magical: "y" }], () => {
    const r = Engine.resolveHit(ch, { ...H2, damage: 5, damageType: "spirit", react: ["odins-aegis"] });
    assert.equal(Number.isFinite(r.through), true);
  });
});

test("Decision 267: a seat's hit drops Odin's Aegis and Null Field, keeps immunity, and writes nothing to the copy (HQ15, Decision 257)", () => {
  const seatWith = file => {
    file.meta.updated = "2026-10-01T10:00:00.000Z";
    const t = Engine.newTable("Fight"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
    assert.ok(Engine.importSeat(t, pid, file).ok);
    const e = Engine.addEncounter(t, { name: "Docks" }).id;
    return { t, e, id: addPc(t, e, file.identity.name || "Test Subject") };
  };
  const dr = draugurAnswers({ "spectral-veil": 1, "odins-aegis": 2 }, 8);
  dr.trackers.running = [{ id: "spectral-veil" }];
  dr.trackers.sfr.spent = 3;
  const a = seatWith(dr);
  const spirit = { damage: 10, damageType: "spirit", category: "regular", location: "torso", react: ["odins-aegis"], powers: ["spectral-veil"] };
  assert.equal(Engine.resolveEncounterHit(a.t, a.e, a.id, spirit).through, 10, "a seat's Odin's Aegis reduced the hit");
  assert.equal(Engine.resolveEncounterHit(a.t, a.e, a.id, { ...spirit, damageType: "ballistic" }).through, 0, "immunity didn't pass");
  const before = JSON.stringify(Engine.rowCharacter(a.t, a.e, a.id));
  assert.ok(Engine.applyEncounterHit(a.t, a.e, a.id, spirit, {}).ok);
  assert.equal(JSON.stringify(Engine.rowCharacter(a.t, a.e, a.id).trackers.sfr), JSON.stringify(JSON.parse(before).trackers.sfr), "the hit spent from the copy");
  const ff = forgeFang(); Engine.setToggle(ff, "form", "Werewolf"); Engine.startPower(ff, "null-field");
  const b = seatWith(ff);
  const nf = { damage: 3, damageType: "spirit", category: "regular", location: "torso", powers: ["null-field"] };
  assert.equal(Engine.resolveEncounterHit(b.t, b.e, b.id, nf).through, 3, "a seat's Null Field absorbed");
  assert.ok(Engine.applyEncounterHit(b.t, b.e, b.id, nf, {}).ok);
  same(Engine.rowCharacter(b.t, b.e, b.id).trackers.running, [{ id: "null-field" }]);
});

test("Decision 267: a hitTaken row answers magical types only when it says magical (Decision 135)", () => {
  const nf = forgeFang(); Engine.setToggle(nf, "form", "Werewolf"); Engine.startPower(nf, "null-field");
  const wolf = D.archetypes.find(a => a.id === "werewolf").powers.find(p => p.id === "null-field");
  const phys = { ...H2, damage: 3, powers: ["null-field"] };
  assert.equal(Engine.resolveHit(nf, phys).through, 3, "Null Field absorbed a Physical hit");
  withData(wolf.grants[0], "magical", false, () => {
    assert.equal(Engine.resolveHit(nf, phys).through, 0, "a row that isn't magical should answer any type");
    assert.equal(Engine.hitAnswers(nf).absorb[0].magical, false);
  });
  const dr = draugurAnswers({ "odins-aegis": 2 });
  const aegis = VAD().powers.find(p => p.id === "odins-aegis");
  const hit = { ...H2, damage: 10, react: ["odins-aegis"] };
  assert.equal(Engine.resolveHit(dr, hit).through, 10);
  withData(aegis.grants[0], "magical", false, () => same([Engine.resolveHit(dr, hit).through, Engine.resolveHit(dr, hit).reactBy.sfr], [6, 2]));
});

test("Decision 267 (Ken, 2026-11-05): an Odin's Aegis tick that cuts nothing costs nothing, and the pool refusal is only for a spend", () => {
  const ch = vestOn(draugurAnswers({ "odins-aegis": 2 }, 8));
  ch.trackers.sfr.spent = Engine.sfr(ch).value - 1;           // 1 SFR left; the Aegis costs 2
  const soaked = { ...H2, damage: 2, damageType: "spirit", protRoll: 6, react: ["odins-aegis"] };
  const r = Engine.resolveHit(ch, soaked);
  assert.equal(r.ok, true, r.why);
  same([r.through, r.reactBy, r.patch.sfrSpend], [0, null, 0]);
  const a = Engine.applyHit(ch, soaked, {});
  assert.equal(a.ok, true);
  assert.equal(ch.trackers.sfr.spent, Engine.sfr(ch).value - 1, "a tick that cut nothing was charged");
  // The refusal still holds where the Aegis would cut something.
  const cuts = Engine.resolveHit(ch, { ...soaked, damage: 10, protRoll: 1 });
  same([cuts.ok, cuts.why], [false, "Odin's Aegis needs 2 SFR, 1 left."]);
});

// ── Powers that heal (Decision 268, W132; H3) ─────────────────────────────
// A round's healing happens at Turn Reset, and none of it restores Withering.
const inForm = (ch, form = "Werewolf") => { assert.equal(Engine.setToggle(ch, "form", form).ok, true); return ch; };
const hurt = (ch, damage, wither = 0) => { ch.trackers.damage = damage; ch.trackers.witheringDamage = wither; return ch; };
const wolfHurt = (damage, wither = 0) => hurt(inForm(wildblood(0)), damage, wither);
function bovDraugur(rank = 2) {
  const ch = draugurAnswers({ "blood-of-valhalla": rank });
  return ch;
}
function surger() {
  const ch = draugurAnswers({});
  ch.archetypeChoices.powerCp = { "vitality-surge": 1 };
  return ch;
}

test("Decision 268: a Werewolf in form regenerates 1 HL at Turn Reset, never Withering, and not in human form", () => {
  const ch = wolfHurt(20, 5);
  same([Engine.hlState(ch).hpPer, Engine.hlState(ch).total], [5, 50]);
  const r = Engine.resolveReset(ch, {});
  same([r.heals[0].name, r.heals[0].hl, r.heals[0].hp, r.hasEffect], ["Regeneration", 1, 5, true]);
  assert.ok(Engine.applyReset(ch, {}, {}).ok);
  same([ch.trackers.damage, ch.trackers.witheringDamage], [15, 5]);
  const low = wolfHurt(7, 5);
  Engine.applyReset(low, {}, {});
  same([low.trackers.damage, low.trackers.witheringDamage], [5, 5], "Withering is the floor: only 2 of the 5 healed");
  same([r.notes.length, Engine.resolveReset(wolfHurt(0, 0), {}).notes], [1, []], "F51's note shows where Regeneration has damage to act on, not at full health");
  const human = hurt(wildblood(0), 20, 5);
  assert.equal(Engine.resolveReset(human, {}).heals.length, 0);
  Engine.applyReset(human, {}, {});
  assert.equal(human.trackers.damage, 20);
});

test("Decision 268: Bone and Sinew regenerates 2 HL (not 1 + 2) and ends Maimed on shifting in (HQ25)", () => {
  const mk = bone => {
    const ch = wildblood(0); if (bone) withMajors(ch, "bone-and-sinew");
    Engine.addCondition(ch, { id: "maimed", location: "left-arm" });
    Engine.addCondition(ch, { id: "bleeding" });
    Engine.addCondition(ch, { id: "maimed", location: "right-arm" });
    return hurt(ch, 20);
  };
  const ch = mk(true), s = Engine.setToggle(ch, "form", "Werewolf");
  same(s.ended.map(e => e.label), ["Maimed (Left Arm)", "Maimed (Right Arm)"]);
  same(ch.trackers.conditions.map(c => c.id), ["bleeding"], "only Maimed went; index shifts must not eat Bleeding");
  const r = Engine.resolveReset(ch, {});
  same([r.heals[0].hl, r.heals[0].name, r.heals[0].by], [2, "Regeneration", "Bone and Sinew"]);
  Engine.applyReset(ch, {}, {});
  assert.equal(ch.trackers.damage, 11, "20 + 1 from Bleeding, then 2 HL (10) healed");
  // Shifting back ends nothing; without the Major both Maimed stay.
  const back = mk(true); inForm(back); back.trackers.conditions.push({ id: "maimed", location: "head" });
  same(Engine.setToggle(back, "form", "Human").ended, []);
  assert.equal(back.trackers.conditions.length, 2, "Bleeding and the new Maimed stay when shifting back");
  const plain = mk(false);
  same(Engine.setToggle(plain, "form", "Werewolf").ended, []);
  assert.equal(plain.trackers.conditions.length, 3);
});

test("Decision 268: a form Withering has ended doesn't regenerate, though the toggle says Werewolf (HQ23)", () => {
  const ch = wolfHurt(25, 25);
  assert.equal(Engine.formView(ch).ended, true);
  const r = Engine.resolveReset(ch, {});
  same([r.heals[0].why, r.heals[0].hp, r.hasEffect], ["The form has ended.", 0, false]);
  Engine.applyReset(ch, {}, {});
  assert.equal(ch.trackers.damage, 25);
});

test("Decision 268: Blood of Valhalla heals rank HL at Reset while it runs, never Withering, and heals the round that ends (HQ20)", () => {
  const ch = bovDraugur(); hurt(ch, 20, 4);
  assert.equal(Engine.startPower(ch, "blood-of-valhalla").ok, true);
  same(sfrNow(ch), [4, 4]);
  Engine.applyReset(ch, {}, {});
  same([ch.trackers.damage, ch.trackers.witheringDamage, ch.trackers.sfr.spent, ch.trackers.sfr.turn], [10, 4, 8, 4]);
  hurt(ch, 12, 4);
  const a = Engine.applyReset(ch, {}, { stop: ["blood-of-valhalla"] });
  same([ch.trackers.damage, ch.trackers.witheringDamage, ch.trackers.running, a.stopped.map(x => x.id)], [4, 4, [], ["blood-of-valhalla"]], "8 healed, Withering kept, stopped");
  const idle = bovDraugur(); hurt(idle, 20, 4);
  Engine.applyReset(idle, {}, {});
  assert.equal(idle.trackers.damage, 20, "not running: no heal");
});

test("Decision 268: Vitality Surge heals 1 to rank HL and spends 2 SFR an HL, in one commit (HQ21)", () => {
  const ch = surger(); hurt(ch, 20, 4);
  same([Engine.sfr(ch).value, Engine.surgeable(ch)[0].maxHl, Engine.surgeable(ch)[0].rank], [17, 2, 2]);
  const r = Engine.surgePower(ch, "vitality-surge", 2);
  assert.equal(r.ok, true, r.why);
  same([r.hp, r.hl, r.sfr, ch.trackers.damage, ch.trackers.witheringDamage, ...sfrNow(ch)], [10, 2, 4, 10, 4, 4, 4]);
  same([hurt(surger(), 7, 4)].map(c => Engine.surgeable(c)[0].maxHl), [1]);
  const one = hurt(surger(), 20, 0); Engine.surgePower(one, "vitality-surge", "1");
  same([one.trackers.damage, sfrNow(one)], [15, [2, 2]]);
});

test("Decision 268: Vitality Surge refuses a short pool, Blood of Valhalla, only Withering, a count out of range, and writes nothing", () => {
  const snap = ch => JSON.stringify(ch.trackers);
  const refuse = (ch, hl, why) => { const s = snap(ch), r = Engine.surgePower(ch, "vitality-surge", hl); same([r.ok, r.why], [false, why]); assert.equal(snap(ch), s, "a refusal wrote something"); return r; };
  const poor = hurt(surger(), 20, 0); poor.trackers.sfr.spent = 14;
  refuse(poor, 2, "Vitality Surge needs 4 SFR, 3 left.");
  same(Engine.surgeable(poor)[0].can, { ok: true, why: "", short: "" }, "1 HL still fits");
  const run = hurt(draugurAnswers({ "blood-of-valhalla": 1 }), 20, 0);
  run.archetypeChoices.powerCp = { "vitality-surge": 1 };
  Engine.startPower(run, "blood-of-valhalla");
  const r = refuse(run, 1, "Vitality Surge can't be used while Blood of Valhalla runs.");
  assert.equal(r.short, "Not while Blood of Valhalla runs");
  refuse(hurt(surger(), 4, 4), 1, "Only Withering is left, and Vitality Surge can't heal it.");
  refuse(hurt(surger(), 0, 0), 1, "Nothing to heal.");
  const ok = hurt(surger(), 20, 0);
  for (const bad of [3, 0, -1, 1.5, "x", NaN, null, undefined, "2.5"]) refuse(ok, bad, "Pick 1 to 2 HL.");
  const un = hurt(surger(), 20, 0); un.creation.locked = false;
  refuse(un, 1, "Powers run once the character is locked.");
});

test("Decision 268: Quick Clot ends Bleeding at Turn Reset after it ticks once (HQ22)", () => {
  const mk = clot => { const ch = subject(); if (clot) Engine.recordAberration(ch, { id: "quick-clot", permanence: "permanent" });
    Engine.addCondition(ch, { id: "bleeding" }); return hurt(ch, 3); };
  const ch = mk(true), r = Engine.resolveReset(ch, {});
  same([r.ends.length, r.ends[0].id, r.ends[0].by, r.hasEffect], [1, "bleeding", "Quick Clot", true]);
  Engine.applyReset(ch, {}, {});
  same([ch.trackers.damage, ch.trackers.conditions], [4, []]);
  const no = mk(false); Engine.applyReset(no, {}, {});
  same([no.trackers.damage, no.trackers.conditions.map(c => c.id)], [4, ["bleeding"]]);
});

test("Decision 268: a Reset ticks first, asks from the ticks, then heals (HQ19)", () => {
  const ch = wolfHurt(49, 0); Engine.addCondition(ch, { id: "bleeding" });
  const r = Engine.resolveReset(ch, {});
  same([r.after.hpLeft, r.final.damage, !!r.prompts.atZero], [0, 45, true]);
});

test("Decision 268: a round's heal wipes damage past zero first (Decision 220)", () => {
  const ch = wolfHurt(54, 0);
  Engine.applyReset(ch, {}, {});
  assert.equal(ch.trackers.damage, 45, "the 4 past zero go, then 5");
});

test("Decision 268: roundHeals, resolveReset, surgeable and surgePower are total on junk in the new keys, and never lower Withering", () => {
  const wolf = D.archetypes.find(a => a.id === "werewolf"), opt = wolf.coreMechanic.panels.find(p => p.id === "form").options[1];
  for (const junk of ["x", null, [], { hl: "1" }, { hl: -3 }, { hl: NaN, trait: 5 }, { hl: 1, trait: "no-such" }]) {
    withData(opt, "regenerates", junk, () => {
      const ch = wolfHurt(20, 5);
      const r = Engine.resolveReset(ch, {});
      assert.equal(r.ok, true);
      for (const h of r.heals) assert.ok(Number.isFinite(h.hp) && Number.isFinite(h.to), JSON.stringify(h));
      Engine.applyReset(ch, {}, {});
      assert.ok(ch.trackers.witheringDamage === 5 && Number.isFinite(ch.trackers.damage));
    });
  }
  const vs = D.archetypes.find(a => a.id === "vampire").powers.find(p => p.id === "vitality-surge");
  for (const junk of ["x", null, [], { hl: "a", sfr: 3 }, { hl: { perRank: "1" }, sfr: { perHl: "2" } }]) {
    withData(vs, "surge", junk, () => {
      const ch = hurt(surger(), 20, 4);
      Engine.surgeable(ch); const r = Engine.surgePower(ch, "vitality-surge", 1);
      assert.ok(typeof r.ok === "boolean");
      assert.ok(Number.isFinite(ch.trackers.damage) && ch.trackers.witheringDamage === 4);
    });
  }
  const bov = D.archetypes.find(a => a.id === "vampire").powers.find(p => p.id === "blood-of-valhalla");
  for (const junk of [{ type: "roundHeal", perRank: "2" }, { type: "roundHeal" }]) withData(bov, "grants", [junk], () => {
    const ch = hurt(bovDraugur(), 20, 4); Engine.startPower(ch, "blood-of-valhalla");
    Engine.applyReset(ch, {}, {});
    assert.ok(ch.trackers.damage === 20 && ch.trackers.witheringDamage === 4);
  });
  withData(bov, "blocks", "vitality-surge", () => assert.equal(Engine.surgePower(hurt(surger(), 5, 0), "vitality-surge", 1).ok, true));
  const qc = D.aberrations.find(a => a.id === "quick-clot");
  withData(qc, "resetEnds", ["no-such", 7], () => {
    const ch = subject(); Engine.recordAberration(ch, { id: "quick-clot", permanence: "permanent" });
    Engine.addCondition(ch, { id: "bleeding" });
    assert.equal(Engine.resolveReset(ch, {}).ends.length, 0);
  });
  const bare = Engine.newCharacter();
  same([Engine.roundHeals(bare), Engine.surgeable(bare), Engine.surgePower(bare, "vitality-surge", 1).ok], [[], [], false]);
  same([Engine.roundHeals(null), Engine.surgeable(null)], [[], []]);
});

// ── U1: what a row needs to draw itself ───────────────────────────────────
test("U1: a row's health carries hpPer, and a row that names another reads A and B by the order added", () => {
  const { t, e } = encTable();
  const wren = addPc(t, e, "Wren", { hp: 30, levels: 6 });
  const odd = addPc(t, e, "Odd", { hp: 31, levels: 6 });
  const bare = addPc(t, e, "Bare");
  const v = Engine.encounterView(t, e, []);
  const row = id => v.rows.find(r => r.row.id === id);
  assert.equal(row(wren).health.hpPer, 5);
  assert.equal(row(odd).health.hpPer, null, "HP that doesn't divide by its levels has no whole Health Level");
  assert.equal(row(bare).health.hpPer, null);
  // An NPC with a BOD reads its stand-in's hpPer, which is what hlState says.
  const cast = Engine.addParticipant(t, e, { kind: "cast", id: t.cast.find(n => n.name === "Dez").id }).id;
  assert.equal(Engine.encounterView(t, e, []).rows.find(r => r.row.id === cast).health.hpPer > 0, true);
  // Labels: one name is itself; two (case and spaces aside) get A and B by when they were added, not by turn.
  assert.deepEqual(v.rows.map(r => r.label), v.rows.map(r => r.name), "no duplicates, no letters");
  const a = addPc(t, e, "Reclaim cleaner"), b = addPc(t, e, "  reclaim CLEANER"), c = addPc(t, e, "Reclaim cleaner");
  assert.ok(Engine.editParticipant(t, e, a, { order: 1 }).ok); assert.ok(Engine.editParticipant(t, e, c, { order: 20 }).ok);
  const w = Engine.encounterView(t, e, []);
  const label = id => w.rows.find(r => r.row.id === id).label;
  assert.equal(w.rows[0].row.id, c, "C leads the turn order");
  assert.deepEqual([label(a), label(b), label(c)], ["Reclaim cleaner A", "reclaim CLEANER B", "Reclaim cleaner C"]);
  assert.equal(label(wren), "Wren");
  // Nothing is stored.
  assert.doesNotMatch(JSON.stringify(t), /cleaner [ABC]"/);
});

test("U1: past Z the letters are numbers, and a removed cast member still counts so no letter shifts", () => {
  const { t, e } = encTable();
  const ids = Array.from({ length: 28 }, () => addPc(t, e, "Goon"));
  const labels = () => Engine.encounterView(t, e, []).rows.map(r => r.label);
  const byId = Object.fromEntries(Engine.encounterView(t, e, []).rows.map(r => [r.row.id, r.label]));
  assert.equal(byId[ids[0]], "Goon A"); assert.equal(byId[ids[25]], "Goon Z");
  assert.equal(byId[ids[26]], "Goon 27"); assert.equal(byId[ids[27]], "Goon 28");
  assert.equal(new Set(labels()).size, 28);
  // A cast member removed from the cast keeps its row, and its letter.
  const dez = t.cast.find(n => n.name === "Dez");
  const r1 = Engine.addParticipant(t, e, { kind: "cast", id: dez.id }).id, r2 = addPc(t, e, "Dez");
  assert.deepEqual([Engine.encounterView(t, e, []).rows.find(r => r.row.id === r1).label, Engine.encounterView(t, e, []).rows.find(r => r.row.id === r2).label], ["Dez A", "Dez B"]);
  Engine.removeCastMember(t, dez.id);
  const after = Engine.encounterView(t, e, []).rows;
  assert.equal(after.find(r => r.row.id === r2).label, "Dez B", "a letter never shifts when the other is struck through");
});

test("U2: a session dated today and closed out is last session", () => {
  const t = Engine.newTable("x");
  const six = Engine.addSession(t, { number: 6, date: "2026-10-24" }).id;
  const seven = Engine.addSession(t, { number: 7, date: TODAY }).id;
  assert.equal(Engine.nextSession(t).last.id, six, "being played today: last is 6");
  Engine.writeCloseOut(t, seven, { lines: [{ name: "Mara", present: true }] });
  assert.equal(Engine.nextSession(t).last.id, seven, "closed out, 7 is last whatever its date");
});

// ── Decision 274: a choice not yet made is a to-do; only something wrong is an error ──
test("Decision 274: a choice not yet made is a to-do; a wrong value isn't", () => {
  const fresh = Engine.newCharacter();
  const pl = Engine.validate("power-level", fresh);
  assert.equal(pl.length, 1);
  assert.deepEqual([pl[0].level, pl[0].todo], ["error", true], "a missing Power Level isn't a to-do");

  // The first subtype with a stat demand, read from the data: below its demands it is wrong, not undone.
  const arch = D.archetypes.find(a => ((a.specialization || {}).options || []).some(o => o.requires && o.requires.stats));
  const opt = arch.specialization.options.find(o => o.requires && o.requires.stats);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe"; ch.identity.archetype = arch.id; ch.creation.powerLevel = D.powerLevels[0].id;
  ch.archetypeChoices.specialization = [opt.id];
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base;
  const unmet = Engine.validate("archetype", ch).filter(i => i.msg.startsWith(opt.name + " requires"));
  assert.ok(unmet.length, "the demand isn't reported");
  assert.ok(unmet.every(i => i.level === "error" && !i.todo), "an unmet requirement was marked a to-do");
  assert.ok(Engine.validate("archetype", ch).some(i => i.todo), "the picks not yet made aren't to-dos");

  // Overspent Stat Points: something entered is wrong.
  const over = Engine.newCharacter(); over.creation.powerLevel = D.powerLevels[0].id;
  for (const id of Object.keys(over.stats)) over.stats[id].base = 10;
  const spent = Engine.validate("stats", over).filter(i => /overspent/.test(i.msg));
  assert.ok(spent.length && spent.every(i => !i.todo), "an overspend was marked a to-do");
});

test("Decision 274: validate returns an array for every step, and todo is only ever true", () => {
  const steps = D.creationFlow.steps.map(s => s.id).concat("review");
  for (const ch of [Engine.newCharacter(), Engine.migrate({}), subject()]) {
    for (const s of steps) {
      const out = Engine.validate(s, ch);
      assert.ok(Array.isArray(out), s);
      for (const i of out) assert.ok(i.todo === undefined || i.todo === true, `${s}: ${i.msg}`);
    }
  }
  // Review re-reads the other steps' issues: a to-do stays one.
  const r = Engine.validate("review", Engine.newCharacter());
  assert.ok(r.some(i => i.todo), "Review dropped the to-dos it re-read");
});

test("E5: every orphan line is appCopy.orphanLine, and none says 'game data'", () => {
  const ch = subject();
  ch.skills["gone-skill"] = { rank: 1, ipe: 0 };
  ch.advantages = [{ id: "gone-adv", rank: 1 }];
  ch.disadvantages = [{ id: "gone-dis", rank: 1 }];
  ch.trackers.conditions = [{ id: "gone-cond" }];
  ch.trackers.aberrations = [{ id: "gone-aber", permanence: "permanent" }];
  ch.weapons = [{ id: "gone-gun" }]; ch.armor = [{ id: "gone-vest" }]; ch.gear = [{ id: "gone-kit", qty: 1 }];
  ch.panelData = { grimoire: [{ spellId: "gone-spell", stage: "known" }] };
  ch.archetypeChoices.specialization = ["gone-origin"];
  ch.progression.milestones = { minor: [{ id: "gone-minor" }], major: [{ id: "gone-major" }, { id: "" }, {}] };
  const issues = Engine.versionCheck(Engine.migrate(ch));
  const line = (kind, name) => D.appCopy.orphanLine.replace("{kind}", kind).replace("{name}", () => name);
  for (const [kind, name] of [["Skill", "gone-skill"], ["Advantage", "gone-adv"], ["Disadvantage", "gone-dis"], ["Condition", "gone-cond"],
    ["Aberration", "gone-aber"], ["Weapon", "gone-gun"], ["Armor", "gone-vest"], ["Gear", "gone-kit"], ["Spell", "gone-spell"],
    ["Specialization", "gone-origin"], ["Minor Milestone", "gone-minor"], ["Major Milestone", "gone-major"]])
    assert.ok(issues.includes(line(kind, name)), `${kind} "${name}" isn't the shared line: ${issues.join(" · ")}`);
  assert.ok(issues.every(i => typeof i === "string" && i.trim()), "a line came back empty");
  // A Major with no id (or an empty one) still gives a line: fillTag drops one whose placeholder is empty.
  const bare = Engine.migrate(ch); bare.progression.milestones.major = [{}, { id: "" }];   // set after migrate, which would drop them
  const majors = Engine.versionCheck(bare).filter(i => i.startsWith("Major Milestone"));
  assert.equal(majors.length, 2, "a Major with no id gave no line: " + majors.join(" · "));
  assert.ok(majors.every(i => i.endsWith(D.appCopy.orphanLine.split('"{name}"')[1])));
  assert.doesNotMatch(issues.join("\n"), /game data/);
  assert.equal(Engine.skillLine(Engine.migrate(ch), "gone-skill").dataWarning, line("Skill", "gone-skill"));
});

// ── E8: the game's words inside a sentence (W133) ─────────────────────
const E8_HOSTILE = [null, undefined, 42, {}, [], true, "", "   ", "Dim".repeat(500), Symbol.iterator.toString()];
const condName = () => D.conditions[0].name;
const spans = t => J(Engine.termSpans(t));
const J = v => JSON.parse(JSON.stringify(v));
const e8Hurt = () => { const ch = subject({ bod: 8 }); ch.trackers.damage = 5 * Engine.health(ch).hpPer + 2; return ch; };   // five Health Levels gone: Pain Level 2

test("K5: Synergy Bonus is one tip trigger, not Synergy alone (the Skills rule line says it)", () => {
  assert.match(D.appCopy.introSkills, /Synergy Bonus/, "the Skills rule line doesn't say Synergy Bonus");
  // Only the first of each term's forms in a sentence is a trigger, so the form is proved on a sentence where it leads.
  const s = spans("Its Synergy Bonus adds to the roll.").filter(x => x.id === "skill-check");
  assert.deepEqual(s.map(x => [x.start, x.end]), [[4, 17]], "Synergy Bonus isn't a single trigger");
});

test("E8 1: termSpans finds each listed term once, whole words, longest first", () => {
  assert.equal(typeof Engine.termSpans, "function", "Engine.termSpans doesn't exist");
  const dd = spans("No Dim or Dark penalty on visual checks");
  assert.deepEqual(dd.map(s => [s.id, s.start]), [["dim", 3], ["dark", 10]]);
  assert.deepEqual(spans("Dimmer lights"), []);
  const pl = spans("Pain Level 2 — all checks take −2");
  assert.equal(pl.length, 1); assert.equal(pl[0].id, "pain-level"); assert.equal(pl[0].n, 2);
  const tk = spans("Take 6: 19 on your next Pilot check");
  assert.equal(tk.length, 1); assert.equal(tk[0].id, "take-x"); assert.equal(tk[0].n, 6);
  const text = "a trained Skill rolls 1d10 + its Rank, its Primary Stat and its Synergy";
  const sk = spans(text);
  assert.equal(sk.length, 1, "the check's parts are one term, found once: " + JSON.stringify(sk));
  assert.equal(sk[0].id, "skill-check"); assert.equal(text.slice(sk[0].start, sk[0].end), "Rank");
  assert.deepEqual(spans("Primary Stat").map(s => s.id), ["skill-check"], "Stat inside Primary Stat is a second span");
  // two Pain Levels are two terms; the same one twice is one
  assert.deepEqual(spans("Pain Level 2 then Pain Level 3 then Pain Level 2").map(s => s.n), [2, 3]);
  const c = condName();
  const cs = spans(`You are ${c} now`);
  assert.deepEqual(cs.map(s => s.id), [D.conditions[0].id]);
  assert.equal(`You are ${c} now`.slice(cs[0].start, cs[0].end), c);
  assert.deepEqual(spans(`${D.stats[0].id} and ${D.stats[0].id}`).map(s => s.start), [0]);
  for (const v of [null, 42, {}, undefined]) assert.deepEqual(spans(v), []);
  // the longest form wins where two overlap: a shorter row's word is inside a longer one's
  const { Engine: e, D: d } = loadEngine();
  d.gameTerms.push({ id: "short", forms: ["Primary"], from: { visibility: "dim" } });
  assert.deepEqual(J(e.termSpans("its Primary Stat")).map(x => x.id), ["skill-check"], "the shorter form took the overlap");
  assert.deepEqual(J(e.termSpans("its Primary one")).map(x => x.id), ["short"]);
});

test("E8 2: every term resolves to a tip, and its numbers are the table's", () => {
  assert.equal(typeof Engine.term, "function", "Engine.term doesn't exist");
  const ch = e8Hurt();
  assert.equal(Engine.painState(ch).level, 2, "the fixture isn't at Pain Level 2");
  assert.ok(ch.trackers.damage < Engine.health(ch).total, "the fixture is down");
  const rows = D.gameTerms;
  assert.ok(Array.isArray(rows) && rows.length, "no gameTerms");
  for (const r of rows) {
    const ids = r.id === "stat" ? D.stats.map(s => s.id) : r.id === "condition" ? D.conditions.map(c => c.id) : [r.id];
    for (const id of ids) {
      const t = Engine.term(id, ch, 2);
      assert.ok(t && t.title, `term ${id} resolves to nothing`);
    }
  }
  const dark = Engine.term("dark", ch);
  const row = D.visibility.find(v => v.id === "dark");
  assert.ok(dark.more.some(m => m.signed && Object.values(m.signed).includes(row.attack)), "Dark's tip doesn't carry the table's attack number");
  const pl = Engine.term("pain-level", ch, 2), P = D.resources.healthLevels.painPenaltiesPerLevel;
  const nums = pl.more.flatMap(m => m.signed ? Object.values(m.signed) : []);
  assert.deepEqual(J(nums), [P.skillChecks * 2, P.essenceCheckDice * 2, P.breakerCheckPercent * 2]);
  assert.equal(Engine.term("nope"), null);
  assert.ok(Engine.term("dim", null));
  assert.equal(Engine.term("pain-level", ch, 99), null);
});

test("E8 3: termSpans and term are total, and an unreadable row says nothing", () => {
  for (const v of E8_HOSTILE) { assert.doesNotThrow(() => Engine.termSpans(v)); assert.doesNotThrow(() => Engine.term(v, v, v)); }
  for (const [name, ch] of Object.entries(degenerates())) for (const id of ["dim", "pain-level", "BOD", "TOL", "luck", "LUCK", "condition", "milestone-point"]) assert.doesNotThrow(() => Engine.term(id, ch, 1), name + " " + id);
  // a row whose `from` kind the engine doesn't know, or a level that isn't in the table, contributes nothing
  const { Engine: e, D: d } = loadEngine();
  d.gameTerms.push({ id: "bogus", forms: ["Bogosity"], from: { telepathy: true } }, { id: "ghost-light", forms: ["Gloaming"], from: { visibility: "gloaming" } });
  assert.deepEqual(J(e.termSpans("Bogosity and Gloaming")), []);
  assert.equal(e.term("bogus"), null); assert.equal(e.term("ghost-light"), null);
});

test("E8 4: no game term is typed in engine.js or the UI", () => {
  const words = new Set([...D.gameTerms.flatMap(r => r.forms || []), ...D.conditions.map(c => c.name), ...D.stats.map(s => s.id)]);
  const eng = readFileSync(join(ROOT, "src/engine/engine.js"), "utf8").replace(/\r/g, "");
  const ui = readFileSync(join(ROOT, "src/ui/shared.js"), "utf8").replace(/\r/g, "");
  const from = eng.indexOf("inside a sentence (Decision"), to = eng.indexOf("// W4 — one catalog entry");
  const regions = [["engine", eng.slice(from, to)], ["ui", ui.slice(ui.indexOf("function termsHtml"), ui.indexOf("let tipState"))]];
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const [name, code] of regions) {
    assert.ok(code.length > 200, name + ": the region the guard reads is empty");
    const body = code.split("\n").filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    for (const w of words) assert.ok(!new RegExp("[\"'`]" + esc(w) + "[\"'`]").test(body), name + " types the term \"" + w + "\"");
  }
});

test("E8 5: the tips' sentences come from appCopy, and the engine hands back the numbers", () => {
  const { Engine: e, D: d } = loadEngine();
  const keys = ["termLightPenalty", "termLightNone", "termPainPenalties", "termMilestoneSession", "termMilestoneMinor", "termMilestoneMajor", "termConditionRecovery", "termLuckSpend"];
  for (const k of keys) assert.equal(typeof D.appCopy[k], "string", `appCopy.${k} is missing`);
  for (const k of keys) d.appCopy[k] = "ZZ" + k + " " + d.appCopy[k];
  const lines = id => J(e.term(id, e8Hurt(), 2).more).map(m => m.text);
  assert.ok(lines("dark")[0].startsWith("ZZtermLightPenalty "), lines("dark")[0]);
  assert.ok(lines("dark")[0].includes("{n}") && J(e.term("dark").more)[0].signed.n === D.visibility.find(v => v.id === "dark").attack, "the number stays a number for the UI");
  assert.ok(lines("bright")[0].startsWith("ZZtermLightNone "));
  assert.ok(lines("pain-level")[0].startsWith("ZZtermPainPenalties "));
  assert.ok(e.term("milestone-point").text.startsWith("ZZtermMilestoneSession "));
  assert.ok(lines("milestone-point")[0].startsWith("ZZtermMilestoneMinor ") && lines("milestone-point")[1].startsWith("ZZtermMilestoneMajor "));
  assert.ok(lines(D.conditions.find(c => c.recovery).id)[0].startsWith("ZZtermConditionRecovery "));
  assert.ok(lines("LUCK").every(l => l.startsWith("ZZtermLuckSpend ")) && lines("LUCK").length === D.resources.luck.spend.length);
  // the cadence reads the data's numbers, and LUCK's cost and word are the data's
  const fresh = J(Engine.term("milestone-point").more).map(m => m.text);
  assert.ok(fresh[0].includes(String(D.milestones.rules.minorFirstAt)) && fresh[0].includes(String(D.milestones.rules.minorEvery)), fresh[0]);
  const spend = D.resources.luck.spend[0], row = J(Engine.term("LUCK").more)[0].text;
  assert.ok(row.includes(spend.action) && row.includes(String(spend.cost)) && row.includes(D.gameTerms.find(r => r.id === "LUCK").title), row);
  // a missing key says nothing rather than something typed in code
  delete d.appCopy.termLightPenalty;
  assert.deepEqual(J(e.term("dark").more), []);
});

// ── L4: natural attacks (Decision 290) ──────────────────────────────────
const natNames = ch => Engine.naturalAttacks(ch).lines.map(l => l.name);
const naturalOf = (ch, name) => Engine.naturalAttacks(ch).lines.find(l => l.name === name);
const warrior = (bod = 8) => { const ch = subject({ bod }); ch.identity.archetype = "professional"; ch.archetypeChoices.specialization = ["true-warrior"]; return ch; };
const withMelee = (ch, id, rank) => { ch.advantages = [{ id, rank, notes: "" }]; return ch; };

test("Decision 290: every character has Fists — Martial Arts, BOD damage, Blunt — and two natural attacks a round", () => {
  const ch = subject({ bod: 5 });
  const n = Engine.naturalAttacks(ch);
  assert.equal(n.lines.length, 1);
  const f = n.lines[0];
  assert.deepEqual([f.name, f.kind, f.damage, f.damageFormula, f.skill, f.source], ["Fists", "fist", 5, "BOD", "Martial Arts", "fists"]);
  assert.equal(f.attack, Engine.skillLine(ch, "martial-arts").checkBonus);
  assert.equal(n.perRound, 2);
  assert.equal(n.heading, "Natural attacks: 2 a round");
  assert.match(n.each, /Standard Action/);
  assert.match(n.rules, /^Two different natural weapons/);
});

test("Decision 290: Melee Master adds one natural attack a rank, not a pair", () => {
  const ch = withMelee(subject(), "melee-master", 2);
  ch.identity.archetype = "professional";
  const n = Engine.naturalAttacks(ch);
  assert.equal(n.perRound, 4);
  assert.deepEqual(plain(n.addedBy), [{ name: "Melee Master", rank: 2, plus: 2 }]);
  assert.equal(n.heading, "Natural attacks: 4 a round (Melee Master +2)");
  assert.deepEqual(plain(Engine.naturalAttacks(withMelee(subject(), "melee-master", 1)).addedBy), [{ name: "Melee Master", rank: 1, plus: 1 }]);
  assert.equal(Engine.naturalAttacks(subject()).addedBy.length, 0);
});

test("Decision 290: a Vampire's bite and claws are natural; the Ancient Weapon is not", () => {
  const ch = vampire("draugur", { pl: "wcd", bod: 7 });
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  same(natNames(ch), ["Bite", "Claws", "Fists"]);
  same(Engine.naturalAttacks(ch).lines.map(l => l.kind), ["bite", "claw", "fist"]);
  const blunt = Engine.archetypeWeapons(ch).find(w => w.name === "Blunt");
  assert.ok(blunt, "the Ancient Weapon is still in archetypeWeapons");
  assert.equal(blunt.kind, null);
  // Kept, Broken and none picked: never in the group.
  assert.ok(Engine.setToggle(ch, "code", "Broken").ok);
  same(natNames(ch), ["Bite", "Claws", "Fists"]);
  delete ch.archetypeChoices.optionPicks;
  same(natNames(ch), ["Bite", "Claws", "Fists"]);
});

test("Decision 290: a Werewolf's claws and fangs join the group only in form", () => {
  const ch = werewolf("trueborn");
  same(natNames(ch), ["Fists"]);
  assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok);
  same(natNames(ch), ["Claws", "Fangs", "Fists"]);
  same(Engine.naturalAttacks(ch).lines.map(l => l.kind), ["claw", "bite", "fist"]);
  same(Engine.naturalAttacks(ch).lines.map(l => l.source), ["form", "form", "fists"]);
  assert.ok(Engine.setToggle(ch, "form", "Human").ok);
  same(natNames(ch), ["Fists"]);
});

test("Decision 290: a natural line rolls the higher of Melee and Martial Arts and names it", () => {
  const ch = werewolf("trueborn", { base: 8 });
  assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok);
  ch.skills.melee = { rank: 2, ipe: 0 }; ch.skills["martial-arts"] = { rank: 2, ipe: 0 };
  const melee = Engine.skillLine(ch, "melee").checkBonus, ma = Engine.skillLine(ch, "martial-arts").checkBonus;
  assert.equal(melee, ma, "the fixture needs the two to tie");
  same([naturalOf(ch, "Claws").skill, naturalOf(ch, "Claws").attack], ["Melee", melee], "a tie goes to the line's own Skill");
  same([naturalOf(ch, "Fists").skill], ["Martial Arts"]);
  ch.skills["martial-arts"].rank = 5;
  const total = Engine.skillLine(ch, "martial-arts").checkBonus;
  assert.ok(total > melee);
  same([naturalOf(ch, "Claws").skill, naturalOf(ch, "Claws").attack, naturalOf(ch, "Fangs").skill], ["Martial Arts", total, "Martial Arts"]);
  // The same Skill from the form's own reader, so Main's rows and the group can't disagree.
  same(Engine.formView(ch).weapons.map(w => [w.skill, w.attack]), [["Martial Arts", total], ["Martial Arts", total]]);
  ch.skills.melee.rank = 8;
  same([naturalOf(ch, "Claws").skill, naturalOf(ch, "Fists").skill], ["Melee", "Melee"], "Fists roll Melee too when it's higher");
  // A Vampire's bite does the same, and the Ancient Weapon keeps its own Skill.
  const v = vampire("draugur", { pl: "wcd", bod: 7 });
  v.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  v.skills["martial-arts"] = { rank: 6, ipe: 0 };
  assert.equal(naturalOf(v, "Bite").skill, "Martial Arts");
  assert.equal(Engine.archetypeWeapons(v).find(w => w.name === "Blunt").skill, "Melee");
});

test("Decision 290: Death Touch marks a Martial Arts natural line AP, conditional, never on a carried weapon", () => {
  const ch = warrior();
  const f = naturalOf(ch, "Fists");
  same(f.conditional, [{ tag: "AP", from: "Death Touch", applies: true, text: "AP while Death Touch is active" }]);
  assert.ok(!f.tags.includes("AP"), "stored as always on");
  assert.deepEqual(plain(naturalOf(subject(), "Fists").conditional), []);
  // Rolled with Melee, the mark stays and says what it takes: Martial Arts, and what that would total.
  ch.skills.melee = { rank: 9, ipe: 0 };
  const ma = Engine.skillLine(ch, "martial-arts").checkBonus;
  same(naturalOf(ch, "Fists").conditional, [{ tag: "AP", from: "Death Touch", applies: false, text: `AP while Death Touch is active, when rolled with Martial Arts (+${ma})` }]);
  // A carried Martial Arts weapon has no natural line and no conditional.
  const staff = warrior(); const at = l3Have(staff, "weapons", "carbon-fiber-bo-staff");
  const line = Engine.weaponLine(staff, at);
  assert.ok(!line.tags.includes("AP"));
  same(line.conditional, []);
  same(natNames(staff), ["Fists"]);
  // The mark is read from the data's grant, not named in code.
  const spec = D.archetypes.find(a => a.id === "professional").specialization.options.find(o => o.id === "true-warrior");
  withData(spec, "grants", spec.grants.filter(g => g.type !== "attackTag"), () => same(naturalOf(warrior(), "Fists").conditional, []));
  withData(spec, "grants", spec.grants.map(g => g.type === "attackTag" ? { ...g, natural: false } : g), () => same(naturalOf(warrior(), "Fists").conditional, []));
});

test("Decision 290: a worn melee bonus reaches every natural line, a ranged one none", () => {
  const build = () => {
    const ch = l3Char(); ch.identity.archetype = "vampire"; ch.creation.powerLevel = "wcd";
    ch.archetypeChoices.specialization = ["draugur"];
    l3Have(ch, "weapons", "combat-knife"); l3Have(ch, "armor", "smartlink-gloves");
    return ch;
  };
  const gloves = grant => withGloves([grant], () => {
    const ch = build();
    return { fists: plain(naturalOf(ch, "Fists")), bite: plain(naturalOf(ch, "Bite")), knife: plain(Engine.weaponLine(ch, 0)) };
  });
  const base = withGloves([], () => { const ch = build(); return { fists: naturalOf(ch, "Fists"), bite: naturalOf(ch, "Bite"), knife: Engine.weaponLine(ch, 0) }; });
  const melee = gloves({ type: "weaponBonus", to: "damage", amount: 2, class: "melee" });
  for (const k of ["fists", "bite", "knife"]) {
    assert.equal(melee[k].damage, base[k].damage + 2, `${k} didn't take +2`);
    assert.deepEqual(melee[k].bonuses, [{ to: "damage", amount: 2, from: "SMARTLink Gloves" }]);
  }
  const ranged = gloves({ type: "weaponBonus", to: "damage", amount: 2, class: "ranged" });
  for (const k of ["fists", "bite", "knife"]) assert.deepEqual([ranged[k].damage, ranged[k].bonuses], [base[k].damage, []], k);
  const kinetic = gloves({ type: "weaponBonus", to: "damage", amount: 2, class: "kinetic" });
  assert.equal(kinetic.fists.damage, base.fists.damage + 2, "Fists are Blunt, so kinetic");
  assert.equal(kinetic.bite.damage, base.bite.damage, "a bite has no damage type");
  const feature = gloves({ type: "weaponBonus", to: "damage", amount: 2, feature: "SMART Link" });
  assert.deepEqual([feature.fists.bonuses, feature.bite.bonuses], [[], []], "a feature bonus reached a natural line");
});

test("Decision 290: weaponDamage shows BOD+0 as BOD and never computes a bare word", () => {
  const ch = subject({ bod: 6 });
  same(Engine.weaponDamage(ch, "BOD+0"), { value: 6, formula: "BOD" });
  same(Engine.weaponDamage(ch, "BOD+3"), { value: 9, formula: "BOD+3" });
  same(Engine.weaponDamage(ch, "EMP"), { value: null, formula: "EMP" });
  same(Engine.weaponDamage(ch, "BOD"), { value: null, formula: "BOD" });
  // The EG-3's damage is text, whatever the book calls it ("EM pulse" since the 2026-11-12 copy; "EMP" before): it never computes.
  const eg3 = D.weapons.find(w => w.id === "eg3-blackout").damage;
  assert.equal(typeof eg3, "string");
  same(Engine.weaponDamage(ch, eg3), { value: null, formula: eg3 });
});

test("Decision 290: naturalAttacks is total, and its data reads as it should when wrong", () => {
  for (const [label, ch] of Object.entries(degenerates())) {
    let n;
    assert.doesNotThrow(() => { n = Engine.naturalAttacks(ch); }, label);
    assert.ok(Array.isArray(n.lines) && Number.isInteger(n.perRound) && Array.isArray(n.addedBy), label);
  }
  for (const arch of D.archetypes) for (const o of [null, ...(((arch.specialization || {}).options) || [])]) {
    const ch = subject(); ch.identity.archetype = arch.id; ch.archetypeChoices.specialization = o ? [o.id] : [];
    for (const form of [null, ...((arch.panels || []).filter(p => p.type === "toggle").flatMap(p => p.options.map(x => [p.id, x.name])))]) {
      if (form) Engine.setToggle(ch, form[0], form[1]);
      assert.doesNotThrow(() => Engine.naturalAttacks(ch), `${arch.id}/${o && o.id}/${form}`);
    }
  }
  const R = D.weaponRules.naturalAttacks, ch = werewolf("trueborn");
  Engine.setToggle(ch, "form", "Werewolf");
  const claws = Engine.formState(ch).naturalWeapons[0];
  withData(claws, "kind", 7, () => same(natNames(ch), ["Fangs", "Fists"]));
  withData(claws, "kind", "tail", () => same(natNames(ch), ["Fangs", "Fists"]));
  withData(R, "perRound", -1, () => assert.equal(Engine.naturalAttacks(ch).perRound, 2));
  withData(R, "perRound", 1.5, () => assert.equal(Engine.naturalAttacks(ch).perRound, 2));
  withData(R, "perRound", 3, () => assert.equal(Engine.naturalAttacks(ch).perRound, 3));
  withData(R, "addedBy", [{}, null, 7, { advantage: "no-such", perRank: 1 }], () => assert.equal(Engine.naturalAttacks(withMelee(ch, "melee-master", 2)).perRound, 2));
  withData(R, "fists", null, () => same(natNames(ch), ["Claws", "Fangs"]));
  withData(R, "fists", { name: "Fists", kind: "tail", skill: "martial-arts", damage: "BOD+0" }, () => same(natNames(ch), ["Claws", "Fangs"]));
  withData(D.weaponRules, "naturalAttacks", undefined, () => {
    const n = Engine.naturalAttacks(ch);
    same([n.perRound, n.lines, n.heading, n.each, n.rules], [2, [], "", "", ""]);
  });
});

// ── K2: Every word (help-on-the-sheet, Decision 291) ──────────────────
// One reader, `Engine.word`, answers a reference to any of the game's words; `Engine.words` lists them, one row per meaning.
const k2Char = (arch = "professional") => { const ch = subject(); ch.identity.archetype = arch; return Engine.migrate(JSON.parse(JSON.stringify(ch))); };
const k2Rows = id => D.gameTerms.find(r => r.id === id);

test("K2: Engine.word answers every kind, and nothing else", () => {
  const ch = k2Char("arcanist");
  assert.equal(Engine.word("TOL", ch).title, "Tolerance");
  const bod = Engine.word({ stat: "BOD" }, ch);
  assert.match(bod.title, /^Body/);
  assert.match(bod.title, /\d/, "a Stat carries its score for the open character");
  assert.notEqual(Engine.word({ tag: "EMP" }).text, Engine.word({ stat: "EMP" }, ch).text, "EMP the tag and EMP the Stat are two words");
  assert.equal(Engine.word({ tag: "EMP" }).kind, "tag");
  assert.equal(Engine.word({ stat: "EMP" }, ch).kind, "stat");
  assert.equal(Engine.word({ spellTag: "EMP" }).kind, "spellTag");
  const mod = Engine.word({ mod: "Scope" }), feat = Engine.word({ feature: "Scope" });
  assert.equal(mod.kind, "mod");
  assert.equal(mod.text, D.weaponModGlossary.find(m => m.id === "Scope").description, "the mod Scope, which glossary can't reach");
  assert.notEqual(mod.text, feat.text, "the mod and the feature differ");
  const blunt = Engine.word({ damageType: "blunt" });
  assert.match(blunt.text, /^Impact force: fists, clubs, bludgeons, pressure waves\./);
  const aether = Engine.word({ damageType: "aether" });
  assert.equal(aether.flagged, true);
  assert.equal(aether.text, "");
  assert.ok(aether.note && aether.note.length > 0, "a flagged word shows its playerNote");
  assert.match(Engine.word("prot", ch).text, /PROT/, "PROT reads armorRules.protNote");
  assert.ok(Engine.word({ resource: "credits" }, ch).text.length > 0);
  assert.equal(Engine.word({ condition: "bleeding" }, ch).kind, "condition");
  const pl = Engine.word({ painLevel: "2" }, ch);
  assert.equal(pl.title, "Pain Level 2");
  assert.match(pl.text, /Fractures/);
  assert.ok(pl.more.length > 0, "a Pain Level says what it costs");
  assert.equal(Engine.words(ch).filter(w => w.kind === "painLevel").length, D.resources.healthLevels.painLevels.length, "every Pain Level is a word");
  for (const bad of [{ nope: "x" }, null, undefined, 42, "", "no-such-word", { stat: "ZZZ" }, {}, [], { stat: 5 }, { tag: "No such tag" }, { damageType: "__proto__" }, { stat: "__proto__" }])
    assert.equal(Engine.word(bad, ch), null, `${JSON.stringify(bad)} is no word`);
});

test("K2: Engine.words lists each meaning once, A to Z", () => {
  const ch = k2Char("arcanist"), all = Engine.words(ch);
  const rows = id => all.filter(w => w.id.toLowerCase() === id.toLowerCase());
  assert.equal(all.filter(w => w.id === "TOL").length, 1, "TOL is one row: gameTerms' TOL is Tolerance");
  assert.equal(all.filter(w => w.title === "Tolerance").length, 1);
  assert.equal(all.filter(w => w.id.toLowerCase() === "luck").length, 1, "LUCK is one row");
  assert.deepEqual([...rows("EMP").map(w => w.kind).sort()], ["spellTag", "stat", "tag"]);
  assert.deepEqual([...rows("AP").map(w => w.kind).sort()], ["spellTag", "tag"]);
  for (const id of ["Bleeding", "Burning", "Conceal", "Scope"]) assert.ok(rows(id).length >= 2, `${id} has two meanings`);
  assert.ok(rows("EMP").every(w => w.homonym === true), "a name with two meanings says so");
  assert.ok(rows("TOL").every(w => !w.homonym));
  const sorted = [...all].sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
  assert.deepEqual([...all.map(w => w.title)], [...sorted.map(w => w.title)], "A to Z by title, case-insensitive");
  assert.ok(all.every(w => /^([A-Z]|#)$/.test(w.letter)), "a letter is A to Z or #");
  assert.equal(all.find(w => w.kind === "resource" && w.id === "credits").letter, "C", "Çredits files under C, not #");
  const merged = D.gameTerms.filter(r => r.from && (r.from.derived || r.from.luck || r.from.stats || r.from.conditions || r.from.painLevel)).length;
  const sum = D.stats.length + D.derived.length + D.conditions.length + D.damageTypes.length + D.weaponTagGlossary.length + D.weaponFeatureGlossary.length
    + D.weaponModGlossary.length + D.armorFeatureGlossary.length + D.armorUpgradeGlossary.length + D.spellTagGlossary.length
    + (D.gameTerms.length - merged) + D.resources.healthLevels.painLevels.length + ["luck", "credits", "crank", "sfr"].length;
  assert.equal(all.length, sum, "the count is the sources' sum, less the merges");
  assert.equal(new Set(all.map(w => w.kind + "|" + w.id)).size, all.length, "no meaning twice");
  assert.ok(Engine.words(null).length > 100, "no character: the rows without a reading");
});

test("K2: the data a word reads is shaped", () => {
  const roots = ["armorRules", "weaponRules", "spellcraftRules", "skillCheckRules", "resources", "tag", "ip", "damageRules", "recoveryRules"];
  let rules = 0;
  for (const r of D.gameTerms) {
    if (r.from && r.from.rule !== undefined) {
      rules++;
      assert.ok(roots.includes(String(r.from.rule).split(".")[0]), `${r.id}: ${r.from.rule} starts outside the closed list`);
      assert.ok(Engine.term(r.id), `${r.id}: its rule ${r.from.rule} says nothing`);
      assert.equal(r.forms, undefined, `${r.id}: a K2 row carries no forms (KQ13)`);
    }
    if (r.description) assert.ok(r.bookSource, `${r.id} quotes the book and names no bookSource`);
  }
  assert.ok(rules >= 4, "the gap words read the data's own rules");
  for (const d of D.damageTypes) {
    if (d.flagged) assert.ok(d.playerNote && /F\d+/.test(d.flagNote), `${d.id}: a flagged damage type has a playerNote and a flagNote naming its F-number`);
    else { assert.ok(d.description, `${d.id} has no description`); assert.ok(d.bookSource, `${d.id} names no bookSource`); }
  }
  assert.deepEqual([...D.damageTypes.filter(d => d.flagged).map(d => d.id).sort()], ["aether", "elemental", "spirit"]);
  for (const id of ["prot", "res", "integrity", "tn", "th", "difficulty", "ip", "health-levels", "acc", "rof", "capacity", "range", "tag"])
    assert.ok(k2Rows(id), `gameTerms has no ${id}`);
});

test("K2: every context's words resolve, for each archetype", () => {
  const bad = [];
  for (const [id, c] of Object.entries(D.sheetGuide.contexts)) for (const w of c.words) for (const arch of ["professional", "arcanist", "vampire", "werewolf"]) {
    if (!Engine.word(w, k2Char(arch))) bad.push(`${id}: ${JSON.stringify(w)} doesn't resolve for a ${arch}`);
  }
  assert.deepEqual([...bad], []);
  const named = new Set(Object.values(D.sheetGuide.contexts).flatMap(c => c.words).map(w => typeof w === "string" ? w : Object.values(w)[0]));
  for (const id of ["prot", "ip", "health-levels", "difficulty", "acc"]) assert.ok(named.has(id), `${id} is on no tab`);
});

test("K2: word and words are total, and never throw", () => {
  const junk = [null, undefined, 0, "x", [], {}, { stats: null }, { stats: { BOD: null }, trackers: 5, armor: "x", conditions: [null] }];
  const refs = ["TOL", "LUCK", "prot", { stat: "BOD" }, { derived: "SAN" }, { condition: "bleeding" }, { tag: "AP" }, { feature: "Scope" }, { mod: "Scope" },
    { armorFeature: "Rapid Repair" }, { upgrade: "Tri-Weave" }, { spellTag: "AP" }, { damageType: "aether" }, { resource: "crank" }, { resource: "sfr" }, { term: "ip" },
    { stat: { toString() { throw new Error("boom"); } } }, { get tag() { throw new Error("boom"); } }, new Proxy({}, { get() { throw new Error("boom"); } }),
    "__proto__", { stat: "__proto__" }, { resource: "constructor" }];
  const chars = [...junk, ...["professional", "arcanist", "vampire", "werewolf"].map(k2Char), Engine.newCharacter()];
  for (const ch of chars) {
    for (const r of refs) assert.doesNotThrow(() => Engine.word(r, ch));
    assert.doesNotThrow(() => Engine.words(ch));
  }
  assert.equal(Engine.word({ resource: "sfr" }, k2Char("professional")).absent, true, "a Professional has no SFR: the word says so, for a tab to leave it out");
  assert.ok(!Engine.word({ resource: "sfr" }, k2Char("werewolf")).absent);
});

// ── L5b: a power on the weapons it changes (Decision 292) ───────────────
const l5Vamp = (bl, powers, { pl = "heroic", bod = 6 } = {}) => {
  const ch = vampire(bl, { pl, bod }); ch.archetypeChoices.basePowers = Object.assign({}, powers); return ch;
};
const l5Wolf = (origin, powers, ipe = {}) => {
  const ch = werewolf(origin); ch.creation.powerLevel = "street"; ch.archetypeChoices.basePowers = Object.assign({}, powers);
  Object.assign(ch.progression.powerIpe, ipe); return ch;
};
const marksOf = l => l.conditional.map(c => c.from.replace(/ \(Unmasked\)/, ""));
const textOf = (l, from) => (l.conditional.find(c => c.from.startsWith(from)) || {}).text;

test("Decision 292: Bone Spines marks every melee line at its rank, and no ranged one", () => {
  const ch = l5Vamp("strigoi", { "bone-spines": 1 });
  ch.archetypeChoices.powerCp = { "bone-spines": 1 };          // rank 2
  const knife = l3Have(ch, "weapons", "combat-knife"), pistol = l3Have(ch, "weapons", "bdf-oni");
  const before = [naturalOf(ch, "Bite").damage, naturalOf(ch, "Fists").damage];
  for (const name of ["Bite", "Claws", "Fists"]) {
    const l = naturalOf(ch, name);
    assert.equal(l.conditional.filter(c => /Bone Spines/.test(c.from)).length, 1, name);
    assert.match(textOf(l, "Bone Spines"), /^\+4 damage/, name);
  }
  assert.match(textOf(Engine.weaponLine(ch, knife), "Bone Spines"), /^\+4 damage/);
  same(Engine.weaponLine(ch, pistol).conditional, []);
  same([naturalOf(ch, "Bite").damage, naturalOf(ch, "Fists").damage], before, "a mark moved a number");
  // Ken, 2026-11-15: a thrown grenade is melee by its Skill, and Bone Spines don't reach it.
  const nade = l3Have(ch, "weapons", "fg1-thunderclap");
  same(Engine.weaponLine(ch, nade).conditional, [], "a grenade took a Bone Spines mark");
});

test("Decision 292: a power reaches the kinds it names, never a line by its name", () => {
  const st = l5Vamp("strigoi", { "monstrous-maw": 1, "rending-claws": 1 });
  same(marksOf(naturalOf(st, "Bite")), ["Monstrous Maw"]);
  same(marksOf(naturalOf(st, "Claws")), ["Rending Claws"]);
  same(marksOf(naturalOf(st, "Fists")), []);
  const up = l5Vamp("upyr", { "rend-and-tear": 1 });
  same([marksOf(naturalOf(up, "Bite")), marksOf(naturalOf(up, "Claws")), marksOf(naturalOf(up, "Fists"))], [["Rend and Tear"], ["Rend and Tear"], []]);
  // A Forge Fang's bite is named Fangs: it is reached by its kind.
  const ff = l5Wolf("forge-fang", { "steel-fangs": 1, "serrated-claws": 1 });
  assert.ok(Engine.setToggle(ff, "form", "Werewolf").ok);
  same(marksOf(naturalOf(ff, "Fangs")), ["Steel Fangs"]);
  same(marksOf(naturalOf(ff, "Claws")), ["Serrated Claws"]);
  same(marksOf(naturalOf(ff, "Fists")), []);
});

test("Decision 292: rank moves damage and rounds as plus + perRank × (rank − 1)", () => {
  const at = (id, rank) => { const ch = l5Vamp("strigoi", { [id]: 1 }); ch.archetypeChoices.powerCp = { [id]: rank - 1 }; return ch; };
  assert.match(textOf(naturalOf(at("rending-claws", 1), "Claws"), "Rending"), /^\+2 damage, Bleeding for 1 round on this round's claw attacks/);
  assert.match(textOf(naturalOf(at("rending-claws", 3), "Claws"), "Rending"), /^\+6 damage, Bleeding for 3 rounds/);
  const up = l5Vamp("upyr", { "rend-and-tear": 1 }); up.archetypeChoices.powerCp = { "rend-and-tear": 2 };
  assert.match(textOf(naturalOf(up, "Claws"), "Rend"), /^AP 2, Bleeding for 4 rounds/);
});

test("Decision 292: Blood of Valhalla is a mark while stopped and the line's number while it runs", () => {
  const ch = l5Vamp("draugur", { "blood-of-valhalla": 1 }, { pl: "wcd", bod: 7 });
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  const knife = l3Have(ch, "weapons", "combat-knife");
  const blunt = () => Engine.archetypeWeapons(ch).find(w => w.name === "Blunt");
  const nums = () => ({ bite: naturalOf(ch, "Bite").damage, fists: naturalOf(ch, "Fists").damage, blunt: blunt().damage, knife: Engine.weaponLine(ch, knife).damage });
  const rows = () => [naturalOf(ch, "Bite"), naturalOf(ch, "Claws"), naturalOf(ch, "Fists"), blunt(), Engine.weaponLine(ch, knife)];
  const stopped = nums();
  for (const l of rows()) { assert.match(textOf(l, "Blood of Valhalla"), /^\+2 damage while Blood of Valhalla runs$/); same(l.bonuses.filter(b => b.from === "Blood of Valhalla"), []); }
  assert.equal(Engine.startPower(ch, "blood-of-valhalla").ok, true);
  const run = nums();
  for (const k of Object.keys(stopped)) assert.equal(run[k], stopped[k] + 2, k);
  for (const l of rows()) { same(l.conditional, []); same(l.bonuses.filter(b => b.from === "Blood of Valhalla"), [{ to: "damage", amount: 2, from: "Blood of Valhalla" }]); }
  assert.equal(Engine.stopPower(ch, "blood-of-valhalla").ok, true);
  same(nums(), stopped);
});

test("Decision 292: Let It Loose running turns claws and fangs to Spirit, and leaves Fists", () => {
  const ch = l5Wolf("wildblood", { "let-it-loose": 1 }, { "let-it-loose": 1 });
  ch.progression.ip.earned = 1000;
  assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok);
  const rank = Engine.archetypePowers(ch).find(p => p.id === "let-it-loose").rank;
  assert.ok(rank >= 2, "the test wants a rank past the first");
  const base = { Claws: naturalOf(ch, "Claws").damage, Fangs: naturalOf(ch, "Fangs").damage, Fists: naturalOf(ch, "Fists").damage };
  assert.match(textOf(naturalOf(ch, "Claws"), "Let It Loose"), /^\+\d+ damage, Spirit damage, and it strikes Unbodied creatures while Let It Loose runs$/);
  assert.notEqual(naturalOf(ch, "Claws").damageType, "Spirit", "a stopped power changed the type");
  assert.equal(Engine.startPower(ch, "let-it-loose").ok, true);
  for (const name of ["Claws", "Fangs"]) {
    const l = naturalOf(ch, name);
    assert.equal(l.damageType, "Spirit", name);
    assert.equal(l.damage, base[name] + rank - 1, name);
    assert.match(l.conditional[0].text, /Unbodied/); assert.equal(l.conditional[0].running, true);
  }
  const f = naturalOf(ch, "Fists");
  same([f.damage, f.damageType, f.conditional], [base.Fists, "Blunt", []]);
});

test("Decision 292: a running power's type goes first, so a worn kinetic bonus no longer reaches a Spirit claw", () => {
  const build = () => {
    const ch = l5Wolf("wildblood", { "let-it-loose": 1 }, { "let-it-loose": 1 });
    ch.creation.locked = true; ch.progression.ip.earned = 1000;
    assert.ok(Engine.setToggle(ch, "form", "Werewolf").ok); l3Have(ch, "armor", "smartlink-gloves");
    return ch;
  };
  withGloves([{ type: "weaponBonus", to: "damage", amount: 5, class: "kinetic" }], () => {
    const ch = build();
    assert.equal(naturalOf(ch, "Claws").bonuses.length, 0, "Claws have no type while stopped");
    assert.equal(Engine.startPower(ch, "let-it-loose").ok, true);
    assert.equal(naturalOf(ch, "Claws").bonuses.some(b => b.from === "SMARTLink Gloves"), false);
    assert.equal(naturalOf(ch, "Fists").bonuses.some(b => b.from === "SMARTLink Gloves"), true);
  });
});

test("Decision 292: a Code-broken Ancient Weapon takes no power's mark", () => {
  const ch = l5Vamp("draugur", { "blood-of-valhalla": 1 }, { pl: "wcd" });
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  const blunt = () => Engine.archetypeWeapons(ch).find(w => w.name === "Blunt");
  assert.equal(blunt().conditional.length, 1);
  assert.ok(Engine.setToggle(ch, "code", "Broken").ok);
  same(blunt().conditional, []);
});

test("Decision 292: attackMods reads bad data as nothing, and the readers stay total", () => {
  const base = () => l5Vamp("strigoi", { "bone-spines": 1, "monstrous-maw": 1 });
  const power = D.archetypes.find(a => a.id === "vampire").powers.find(p => p.id === "bone-spines");
  const marksAfter = fn => { let out; withData(power, "grants", [fn(power.grants[0])], () => { out = naturalOf(base(), "Fists").conditional.filter(c => /Bone Spines/.test(c.from)); }); return out; };
  same(marksAfter(g => ({ ...g, kinds: 7, class: undefined })), [], "kinds that isn't a list");
  same(marksAfter(g => ({ ...g, class: undefined, kinds: ["tail"] })), [], "a kind nothing has");
  same(marksAfter(g => ({ ...g, kinds: ["fist"] })), [], "both kinds and class");
  same(marksAfter(g => ({ ...g, class: undefined })), [], "neither");
  assert.match(marksAfter(g => ({ ...g, damage: { plus: "x" } }))[0].text, /^\+5 while grappling/, "a damage that isn't a number reads as 0");
  assert.match(marksAfter(g => ({ ...g, damageType: "Plasma" }))[0].text, /^\+3 damage/, "an unknown type is ignored");
  withData(D.weaponRules, "attackMods", undefined, () => same(naturalOf(base(), "Fists").conditional, []));
  // Total: each of the eight held and running, in and out of form; and a character migrate() made from nothing.
  for (const ch of [Engine.migrate({}), l5Vamp("strigoi", { "bone-spines": 1 }), l5Vamp("draugur", { "blood-of-valhalla": 1 }), l5Wolf("wildblood", { "let-it-loose": 1 }), l5Wolf("forge-fang", { "steel-fangs": 1 })]) {
    for (const form of ["Human", "Werewolf"]) {
      Engine.setToggle(ch, "form", form);
      for (const id of ["blood-of-valhalla", "let-it-loose"]) Engine.startPower(ch, id);
      assert.doesNotThrow(() => { Engine.naturalAttacks(ch); Engine.archetypeWeapons(ch); const at = l3Have(ch, "weapons", "combat-knife"); Engine.weaponLine(ch, at); }, form);
    }
  }
  same(Engine.attackMods(null, null), { marks: [], applied: [] });
});

test("Decision 292: the Ancient Weapon is reached as melee by its Skill, not by being the archetype's", () => {
  const ch = l5Vamp("draugur", { "blood-of-valhalla": 1 }, { pl: "wcd" });
  ch.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  const blunt = () => Engine.archetypeWeapons(ch).find(w => w.name === "Blunt");
  assert.equal(blunt().conditional.length, 1);
  const def = JSON.stringify(D.archetypes).includes('"ancient-weapon"') ? (function find(o) {
    if (Array.isArray(o)) { for (const x of o) { const r = find(x); if (r) return r; } return null; }
    if (o && typeof o === "object") { if (o.id === "blunt" && o.skill) return o; for (const k of Object.keys(o)) { const r = find(o[k]); if (r) return r; } }
    return null; })(D.archetypes) : null;
  assert.ok(def, "the Blunt option isn't in the data");
  withData(def, "skill", "handguns", () => same(blunt().conditional, [], "a ranged Skill's Ancient Weapon took a melee power's mark"));
  assert.equal(blunt().conditional.length, 1);
});

// ── S24: an NPC's TOL and WILL, and wounds that carry (Decisions 293, 294) ───
const s24Block = (o = {}) => ({ stats: { BOD: 5, INT: 5, COOL: 7, EMP: 8, ...(o.stats || {}) }, authored: { TOL: null, WILL: null, ...(o.authored || {}) } });

test("Decision 293: a blank TOL reads its formula, and a typed one that differs is an override", () => {
  const blank = Engine.npc(s24Block()).authored.TOL;
  assert.equal(typeof blank.formula, "number");
  eq([blank.value, blank.used, blank.override, blank.below], [null, blank.formula, false, false]);
  assert.ok(!Engine.npc(s24Block()).blanks.includes("TOL") && !Engine.npc(s24Block()).blanks.includes("WILL"));
  const zero = Engine.npc(s24Block({ authored: { TOL: 0 } })).authored.TOL;
  eq([zero.used, zero.override, zero.below], [0, true, false]);
  const same = Engine.npc(s24Block({ authored: { TOL: blank.formula } })).authored.TOL;
  eq([same.used, same.override], [blank.formula, false]);
});

test("Decision 293: a WILL below its formula is kept, flagged below, and the floor is used", () => {
  const f = Engine.npc(s24Block()).authored.WILL.formula;
  const low = Engine.npc(s24Block({ authored: { WILL: f - 1 } })).authored.WILL;
  eq([low.value, low.below, low.used, low.override], [f - 1, true, f, false]);
  const high = Engine.npc(s24Block({ authored: { WILL: f + 2 } })).authored.WILL;
  eq([high.used, high.below, high.override], [f + 2, false, false]);
});

test("Decision 293: with a stat blank there is no formula, and nothing is flagged", () => {
  const b = Engine.npc(s24Block({ stats: { BOD: null }, authored: { TOL: 3, WILL: 1 } }));
  eq([b.authored.TOL.formula, b.authored.TOL.used, b.authored.TOL.override], [null, 3, false]);
  eq([b.authored.WILL.below, b.authored.WILL.used], [false, 1]);
  const none = Engine.npc(s24Block({ stats: { BOD: null } }));
  assert.ok(none.blanks.includes("TOL") && none.blanks.includes("WILL"));
});

test("Decision 293: the rule is the data's", () => {
  const tol = D.derived.find(d => d.id === "TOL"), was = tol.npcRule;
  const f = Engine.npc(s24Block()).authored.TOL.formula;
  try {
    tol.npcRule = "floor";
    const r = Engine.npc(s24Block({ authored: { TOL: f - 1 } })).authored.TOL;
    eq([r.override, r.below, r.used], [false, true, f]);
    delete tol.npcRule;
    assert.equal(Engine.npc(s24Block({ authored: { TOL: f - 1 } })).authored.TOL.override, true, "missing reads override");
  } finally { tol.npcRule = was; }
});

test("Decision 293: npc is total on junk", () => {
  for (const b of [null, undefined, {}, "x", 4, [], { stats: "x", authored: [] }]) assert.doesNotThrow(() => Engine.npc(b));
});

test("Decision 294: a cast member's wounds carry out of the wrap-up and into the next fight", () => {
  const { t, e, dez, dezRow } = endTable();
  Engine.participantDamage(t, e, dezRow, 10);
  assert.ok(Engine.endEncounter(t, e, { rows: {} }).ok);
  eq(castOf(t, dez.id).wounds, { damage: 10, massive: 0 });
  const e2 = Engine.addEncounter(t, { name: "Next" }).id;
  const row = Engine.addParticipant(t, e2, { kind: "cast", id: dez.id }).id;
  Engine.addParticipant(t, e2, { kind: "pc", name: "Wren" });
  assert.equal(rowOf(t, e2, row).damage, 0, "planned: not yet");
  assert.ok(Engine.startEncounter(t, e2).ok);
  assert.equal(rowOf(t, e2, row).damage, 10);
  assert.equal(Engine.castHealth(t, dez.id).damage, 10);
});

test("Decision 294: a row nothing has happened to takes its member's wounds at Start, not when planned", () => {
  const { t, e, dez, dezRow } = endTable();
  Engine.participantDamage(t, e, dezRow, 10);
  Engine.endEncounter(t, e, { rows: {} });
  const e2 = Engine.addEncounter(t, { name: "Next" }).id;
  const row = Engine.addParticipant(t, e2, { kind: "cast", id: dez.id }).id;
  Engine.addParticipant(t, e2, { kind: "pc", name: "Wren" });
  assert.ok(Engine.healCast(t, dez.id, { hp: 6 }).ok);
  const other = Engine.addParticipant(t, e2, { kind: "cast", id: Engine.addCastMember(t, { name: "Hit" }).id }).id;
  castOf(t, rowOf(t, e2, other).cast.id).wounds = { damage: 9, massive: 0 };
  rowOf(t, e2, other).damage = 2;
  Engine.startEncounter(t, e2);
  assert.equal(rowOf(t, e2, row).damage, 4);
  assert.equal(rowOf(t, e2, other).damage, 2, "a row something has happened to keeps its own");
  // A row already hit is not overwritten, and a heal mid-fight doesn't touch the row.
  Engine.participantDamage(t, e2, row, 2);
  Engine.healCast(t, dez.id, { all: true });
  assert.equal(rowOf(t, e2, row).damage, 6);
  // Adding to a running fight takes them too.
  Engine.endEncounter(t, e2);
  const mem = castOf(t, dez.id); mem.wounds = { damage: 5, massive: 1 };
  const f = Engine.addEncounter(t, { name: "Third" }).id;
  Engine.addParticipant(t, f, { kind: "pc", name: "Wren" });
  assert.ok(Engine.startEncounter(t, f).ok);
  const late = Engine.addParticipant(t, f, { kind: "cast", id: dez.id }).id;
  eq([rowOf(t, f, late).damage, rowOf(t, f, late).massive], [5, 1]);
});

test("Decision 294: Heal takes HP, Heal all clears Massive too, and the refusals", () => {
  const { t, e, dez, dezRow } = endTable();
  eq(Engine.healCast(t, dez.id, { hp: 1 }), { ok: false, why: "They aren't hurt." });
  Engine.participantDamage(t, e, dezRow, 10);
  Engine.endEncounter(t, e, { rows: {} });
  const m = castOf(t, dez.id);
  m.wounds = { damage: 10, massive: 1 };
  eq(Engine.healCast(t, dez.id, { hp: 0 }), { ok: false, why: "Heal at least 1." });
  eq(Engine.healCast(t, "CA-NOPE", { hp: 1 }), { ok: false, why: "No such cast member." });
  assert.ok(Engine.healCast(t, dez.id, { hp: 3 }).ok);
  eq(m.wounds, { damage: 7, massive: 1 });
  assert.ok(Engine.healCast(t, dez.id, { hp: 99 }).ok);
  eq(m.wounds, { damage: 0, massive: 1 }, "Heal N takes HP only");
  const before = JSON.stringify(m);
  eq(Engine.healCast(t, dez.id, { hp: 1 }), { ok: false, why: "Only Heal all clears Massive." });
  assert.equal(JSON.stringify(m), before, "a refused Heal changes nothing");
  assert.ok(Engine.healCast(t, dez.id, { all: true }).ok);
  assert.equal(m.wounds, null);
  m.wounds = { damage: 2, massive: 0 };
  Engine.healCast(t, dez.id, { hp: 2 });
  assert.equal(m.wounds, null, "null at 0");
});

test("Decision 294: a Kept copy becomes a member carrying the row's wounds; Conditions don't carry", () => {
  const { t, e, gull, pack, dezRow, dez } = endTable();
  Engine.participantDamage(t, e, gull, 5);
  Engine.participantAddCondition(t, e, dezRow, { id: "bleeding", location: LOC });
  Engine.participantDamage(t, e, dezRow, 3);
  const r = Engine.endEncounter(t, e, { rows: { [gull]: { keep: true, name: "Gull" } } }, [pack]);
  assert.ok(r.ok, r.why);
  const kept = castOf(t, r.kept[0]);
  eq(kept.wounds, { damage: 5, massive: 0 });
  eq(castOf(t, dez.id).wounds, { damage: 3, massive: 0 });
  assert.ok(!JSON.stringify(castOf(t, dez.id)).includes("bleeding"));
});

test("Decision 294: the quick end writes no wounds, and a PC row is untouched", () => {
  const { t, e, dez, dezRow, wren } = endTable();
  Engine.participantDamage(t, e, dezRow, 10);
  Engine.participantDamage(t, e, wren, 3);
  Engine.endEncounter(t, e);
  assert.equal(castOf(t, dez.id).wounds, null);
});

test("Decision 294: castHealth and healCast are total", () => {
  for (const t of [null, {}, "x", { meta: {}, cast: "x" }]) {
    assert.doesNotThrow(() => { Engine.castHealth(t, "x"); Engine.healCast(t, "x", { hp: 1 }); });
    assert.equal(Engine.castHealth(t, "x"), null);
  }
  const t = Engine.newTable("T"), id = Engine.addCastMember(t, { name: "Bare" }).id;
  assert.equal(Engine.castHealth(t, id), null, "no block, no BOD");
  assert.doesNotThrow(() => Engine.healCast(t, id, null));
});

test("Table schema 0.20: a 0.19 file's members get wounds null, and nothing is converted", () => {
  const t = Engine.newTable("T"); Engine.addCastMember(t, { name: "A" });
  t.meta.tableSchemaVersion = "0.19"; t.cast[0].wounds = { damage: 9, massive: 0 };
  const m = Engine.migrateTable(t);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  assert.equal(m.cast[0].wounds, null);
  // From 0.20 on, wounds survive the gate.
  const w = Engine.migrateTable(Object.assign(JSON.parse(JSON.stringify(m)), {}));
  w.cast[0].wounds = { damage: 9, massive: 2 };
  eq(Engine.migrateTable(w).cast[0].wounds, { damage: 9, massive: 2 });
});

test("Decision 294: a cast row healed mid-fight carries what's left, not what it started with", () => {
  const { t, e, dez, dezRow } = endTable();
  Engine.participantDamage(t, e, dezRow, 10);
  Engine.participantDamage(t, e, dezRow, -6);   // the row's own Heal (U1): a werewolf regenerating
  assert.equal(rowOf(t, e, dezRow).damage, 4);
  assert.ok(Engine.endEncounter(t, e, { rows: {} }).ok);
  eq(castOf(t, dez.id).wounds, { damage: 4, massive: 0 });
});

// ── The CRANK Job Generator (Decision 297) ──────────────────────────────
test("Decision 297: crankJob reads a pick as the d10", () => {
  const j = Engine.crankJob({ type: 1, client: 2, target: 10, location: 5, complication: 1 });
  assert.equal(j.title, "CRANK: Courier for a Street Gang");
  assert.equal(j.complete, true);
  const lines = j.notes.split("\n");
  assert.equal(lines.length, 5);
  assert.ok(lines[0].startsWith("Job Type: Courier. Move something"), lines[0]);
  assert.ok(lines[2].startsWith("Target: Unknown Package. No description. No manifest"), lines[2]);
  assert.ok(lines[4].startsWith("Complication: Double-Cross."), lines[4]);
  assert.equal(JSON.stringify(j.parts.map(p => [p.name, p.roll, p.entry])), JSON.stringify([["Job Type", 1, "Courier"], ["Client", 2, "Street Gang"], ["Target", 10, "Unknown Package"], ["Location", 5, "Neon Nightclub"], ["Complication", 1, "Double-Cross"]]));
});

test("Decision 297: crankJob is total, and a bad pick is no pick", () => {
  for (const bad of [null, undefined, {}, "x", 7, [], { type: 0 }, { type: 11 }, { type: "3" }, { type: 2.5 }, { type: NaN }, { type: -1 }, { type: {} }]) {
    let j;
    assert.doesNotThrow(() => { j = Engine.crankJob(bad); });
    assert.equal(j.parts.length, 5);
    assert.equal(j.complete, false);
    assert.equal(j.title, "CRANK job");
    assert.ok(j.parts.every(p => p.roll === null && p.entry === "" && p.text === ""), "a bad pick leaves its row empty");
  }
  const half = Engine.crankJob({ type: 3, client: 99 });
  assert.equal(half.title, "CRANK job", "while either of the two is missing");
  assert.equal(half.parts[0].entry, "Espionage");
  assert.equal(half.complete, false);
  assert.equal(half.notes.split("\n").length, 1, "only the rows that are set make notes");
  assert.equal(Engine.crankJob({ type: 10 }).parts[0].entry, "Blacksite Raid", "10 is a pick, the edge of the die");
  assert.equal(Engine.crankJob({ type: 1 }).parts[0].entry, "Courier");
});

test("Decision 297: crankJob is total over hostile data", () => {
  const keep = D.resources.crank.jobs;
  try {
    for (const bad of [undefined, null, "x", {}, { columns: "x" }, { columns: [null, 4, { id: "type", rows: "x" }, { id: "type", rows: [null, { name: 4 }] }] }]) {
      D.resources.crank.jobs = bad;
      let j; assert.doesNotThrow(() => { j = Engine.crankJob({ type: 1, client: 1 }); });
      assert.equal(j.complete, false);
    }
  } finally { D.resources.crank.jobs = keep; }
});

test("Decision 297: the engine never rolls: crankJob gives the same contract every time, and the engine's only randomness is the id maker's", () => {
  const a = Engine.crankJob({ type: 4, client: 6, target: 3, location: 9, complication: 7 });
  assert.deepEqual(a, Engine.crankJob({ type: 4, client: 6, target: 3, location: 9, complication: 7 }));
  const src = readFileSync(join(ROOT, "src/engine/engine.js"), "utf8");
  assert.equal((src.match(/Math\.random/g) || []).length, 1, "Math.random is only the id maker's fallback");
  assert.equal((src.match(/getRandomValues/g) || []).length, 2, "and crypto is only the id maker's");
});

test("Decision 297: a pick's bound is the column's own row count, not a fixed 10", () => {
  const keep = D.resources.crank.jobs;
  try {
    D.resources.crank.jobs = { text: "", columns: [{ id: "a", name: "A", rows: Array.from({ length: 12 }, (_, i) => ({ name: `r${i + 1}`, text: "t" })) }] };
    assert.equal(Engine.crankJob({ a: 12 }).parts[0].entry, "r12");
    assert.equal(Engine.crankJob({ a: 13 }).parts[0].roll, null);
    assert.equal(Engine.crankJob({ a: 0 }).parts[0].roll, null);
  } finally { D.resources.crank.jobs = keep; }
});

test("Decision 297: the title's article follows the client: an Underground Resistance, an Unknown Entity, a Street Gang", () => {
  const titles = D.resources.crank.jobs.columns[1].rows.map((_, i) => Engine.crankJob({ type: 1, client: i + 1 }).title);
  assert.equal(titles[5], "CRANK: Courier for an Underground Resistance");
  assert.equal(titles[9], "CRANK: Courier for an Unknown Entity");
  assert.equal(titles.filter(t => t.includes(" for an ")).length, 2, "only the two vowel clients take an");
  assert.equal(titles[1], "CRANK: Courier for a Street Gang");
});

// K3 (Decision 298): every guide line is drawn by one helper, and the move out of sheet.js is complete.
test("K3: every guide line is read, and every {tab:} names a tab", () => {
  const lines = D.sheetGuide.lines || {}, src = readFileSync(join(ROOT, "src/ui/sheet.js"), "utf8");
  const ids = [...readFileSync(join(ROOT, "src/ui/shared.js"), "utf8").matchAll(/\{id:"(\w+)",\s+label:/g)].map(m => m[1]);
  assert.ok(Object.keys(lines).length > 0, "sheetGuide.lines is empty");
  const called = [...src.matchAll(/sheetLine\("(\w+)"/g)].map(m => m[1]);
  const bad = [];
  for (const k of Object.keys(lines)) if (!called.includes(k)) bad.push(`sheetGuide.lines.${k} is read by no sheetLine("${k}")`);
  for (const k of called) if (!(k in lines)) bad.push(`sheetLine("${k}") names no sheetGuide.lines key`);
  for (const [k, t] of Object.entries(lines)) {
    if (typeof t !== "string") bad.push(`lines.${k} isn't text`);
    for (const m of String(t).matchAll(/\{tab:(\w+)\}/g)) if (!ids.includes(m[1])) bad.push(`lines.${k}: {tab:${m[1]}} is no sheet tab`);
    // The move is complete: the sentence isn't also written in sheet.js.
    const bare = String(t).replace(/\*\*/g, "").replace(/\{[^}]*\}/g, "").trim();
    for (const part of bare.split(/(?<=[.!?])\s+|,\s+on\s+|\bon\s*\./).map(s => s.trim()).filter(s => s.length > 20))
      if (src.includes(part)) bad.push(`"${part}" is still written in sheet.js`);
  }
  for (const k of Object.keys(D.appCopy)) if (/^(ranksAdvanceInPlay)$/.test(k)) bad.push(`appCopy.${k} is a guide line now: it lives in sheetGuide.lines`);
  assert.deepEqual(bad, []);
});

test("S23: an encounter's Next logs what it did", () => {
  const t = Engine.newTable("S23");
  const e = Engine.addEncounter(t, { name: "Docks" }).id;
  const rook = addPc(t, e, "Rook", { order: 14 }), wren = addPc(t, e, "Wren", { order: 8 });
  const last = () => t.audit[t.audit.length - 1].label;
  let r = recorded(t, () => assert.ok(Engine.startEncounter(t, e).ok));
  assert.ok(r.ok); assert.equal(last(), "Started Docks");
  recorded(t, () => assert.ok(Engine.nextTurn(t, e).ok));
  assert.equal(last(), "Next: round 1, Wren acts", "a Next names the round and who acts");
  assert.ok(!/^Changed /.test(last()), "not the encounter's name alone");
  recorded(t, () => assert.ok(Engine.nextTurn(t, e).ok));
  assert.equal(last(), "Next: round 1 is over", "the Next that ends the round says so");
  recorded(t, () => assert.ok(Engine.applyEncounterReset(t, e, { sources: {} }, { keep: [] }).ok));
  assert.equal(last(), "Reset: round 2");
  recorded(t, () => assert.ok(Engine.setTurn(t, e, wren).ok));
  assert.equal(last(), "Wren acts");
  recorded(t, () => assert.ok(Engine.participantAddCondition(t, e, rook, { id: "agonized" }).ok));
  assert.equal(last(), "Added a Condition to Rook");
  recorded(t, () => assert.ok(Engine.participantRemoveCondition(t, e, rook, 0).ok));
  assert.equal(last(), "Removed a Condition from Rook");
  const added = recorded(t, () => assert.ok(Engine.addParticipant(t, e, { kind: "pc", name: "Dez" }).ok));
  assert.ok(added.ok); assert.equal(last(), "Added Dez to Docks");
  const dez = encOf(t, e).rows.find(x => x.name === "Dez").id;
  recorded(t, () => assert.ok(Engine.removeParticipant(t, e, dez).ok));
  assert.equal(last(), "Removed Dez from Docks");
  // Undo and redo over the steps still round-trip (Decision 124).
  const before = plain(t);
  const u = Engine.undoTableAction(t);
  assert.ok(u.ok);
  assert.equal(encOf(t, e).rows.length, 3, "undoing the removal brings Dez back");
  assert.notDeepEqual(plain(t).encounters, before.encounters);
});

// ── S11b: a CRANK job settled at the close-out (Decision 302) ──────────────
const jobOf = (extra = {}) => ({ title: "CRANK: Courier for a Street Gang", thread: null, outcome: "done", tier: "skilled", pay: 2400,
  crew: [{ name: "Mara", share: 800 }, { name: "Dex", share: 800 }, { name: "Juno", share: 800 }], ...extra });
const jobNight = () => {
  const t = Engine.newTable("x");
  const a = crew(t, 4, "2026-10-01", ["Mara", "Dex", "Juno"], 3);
  return { t, a, lines: [here("Mara", 6), here("Dex", 6), here("Juno", 6)] };
};

test("Decision 302: a job seen through gives its crew their shares and +1 rep", () => {
  const { t, a, lines } = jobNight();
  const r = Engine.writeCloseOut(t, a, { lines, jobs: [jobOf()] });
  assert.ok(r.ok);
  const j = closeOf(t, a).jobs;
  eq(j.map(x => [x.title, x.outcome, x.tier, x.pay, x.crew.map(m => [m.name, m.share])]),
    [["CRANK: Courier for a Street Gang", "done", "skilled", 2400, [["Mara", 800], ["Dex", 800], ["Juno", 800]]]]);
  // No screen reads awardTotals' credits today: the test is the reader.
  eq(Engine.awardTotals(t).map(x => [x.name, x.credits]), [["Mara", 800], ["Dex", 800], ["Juno", 800]]);
  // A line's own Çredits and a share add.
  Engine.writeCloseOut(t, a, { lines: [here("Mara", 6, { credits: 50 }), here("Dex", 6), here("Juno", 6)], jobs: [jobOf()] });
  eq(Engine.awardTotals(t).find(x => x.name === "Mara").credits, 850);
});

test("Decision 302: writeCloseOut refuses a bad job with its index and changes nothing; the jobs and lines undo together", () => {
  const { t, a, lines } = jobNight();
  Engine.writeCloseOut(t, a, { lines, jobs: [] });
  const before = plain(t);
  const bad = (job, field) => {
    const r = Engine.writeCloseOut(t, a, { lines, jobs: [jobOf(), job] });
    assert.equal(r.ok, false); assert.equal(r.job, 1); assert.equal(r.field, field);
    eq(t, before, "a refusal changes nothing");
  };
  bad(jobOf({ title: "  " }), "title");
  bad(jobOf({ outcome: "x" }), "outcome");
  bad(jobOf({ tier: "mythic" }), "tier");
  bad(jobOf({ pay: -1 }), "pay");
  bad(jobOf({ crew: [{ name: "Mara", share: 1.5 }] }), "share");
  bad(jobOf({ crew: [{ name: "Mara", share: -5 }] }), "share");
  bad(jobOf({ crew: [{ name: "Nobody", share: 5 }] }), "crew");
  bad(jobOf({ crew: [] }), "crew");
  bad(jobOf({ crew: [{ name: "Mara", share: 1 }, { name: "mara", share: 1 }] }), "crew");
  const base = plain(t);
  assert.ok(Engine.writeCloseOut(t, a, { lines, jobs: [jobOf()] }).ok);
  assert.equal(closeOf(t, a).jobs.length, 1);
  assert.ok(Engine.recordTableAction(t, base, "Closed out").ok);
  assert.ok(Engine.undoTableAction(t).ok);
  eq(t.sessions, base.sessions, "one undo takes the lines and the jobs");
  eq(closeOf(t, a).jobs, []);
});

test("Decision 302: the gate keeps a job only with a title, an outcome and a crew on the log", () => {
  const { t, a, lines } = jobNight();
  Engine.writeCloseOut(t, a, { lines: [...lines, away("Rook", "novice")], jobs: [jobOf()] });
  const gate = jobs => { const o = plain(t); o.sessions[0].close.jobs = jobs; return Engine.migrateTable(o).sessions[0].close.jobs; };
  for (const junk of [null, "x", 5, {}, [null, "x", 4]]) eq(gate(junk), [], String(junk));
  eq(gate([jobOf({ outcome: "x" }), jobOf({ title: " " }), jobOf({ crew: [{ name: "Rook", share: 5 }] }), jobOf({ crew: "Mara" })]), [], "bad ones dropped whole");
  const [one] = gate([jobOf({ thread: "nope", tier: "mythic", pay: "x", crew: [{ name: "mara", share: -5 }, { name: "Rook", share: 1 }, { name: "Dex", share: "800" }, { name: "dex", share: 9 }, { name: "Juno", share: 1.5 }] })]);
  eq([one.thread, one.tier, one.pay, one.crew], [null, null, null, [{ name: "Mara", share: null }, { name: "Dex", share: 800 }, { name: "Juno", share: null }]],
    "a bad part is dropped; an away name, a repeat and a name's case are fixed");
  const [failed] = gate([jobOf({ outcome: "failed" })]);
  eq([failed.pay, failed.crew.map(m => m.share)], [null, [null, null, null]], "a failed job pays nothing");
  assert.doesNotThrow(() => gate([{ get title() { throw new Error("x"); } }].slice(1)));
});

test("Decision 302: migrateTable 0.21 gives every written log jobs: [], and an unwritten close stays null", () => {
  const { t, a, lines } = jobNight();
  const b = crew(t, 5, "2026-10-08", ["Mara"], 3);
  Engine.writeCloseOut(t, a, { lines });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.20";
  for (const s of old.sessions) if (s.close) delete s.close.jobs;
  old.sessions.find(s => s.id === a).close.jobs = [jobOf()]; // not guessed, not kept: 0.20 had none
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.sessions.find(s => s.id === a).close.jobs, []);
  assert.equal(m.sessions.find(s => s.id === b).close, null);
});

test("Decision 302: Find reaches a job's title", () => {
  const { t, a, lines } = jobNight();
  Engine.writeCloseOut(t, a, { lines, jobs: [jobOf({ title: "Zebra courier" })] });
  assert.ok(Engine.tableSearch(t, "zebra").some(h => h.kind === "session"));
});

test("Decision 303: a session's name reads after its number", () => {
  const T = Engine.sessionTitle;
  assert.equal(T({ number: 5, title: "The Hub" }), "Session 5: The Hub");
  assert.equal(T({ number: 5, title: "" }), "Session 5");
  assert.equal(T({ number: 0, title: "The Hub" }), "Session 0: The Hub");
  assert.equal(T({ number: null, title: "The Hub" }), "The Hub");
  assert.equal(T({ number: null, title: "" }), "Session");
  assert.equal(T({ number: 5, title: "   " }), "Session 5", "spaces are no name");
  assert.equal(T({ number: null, title: "  " }), "Session");
  assert.equal(T({ number: 5 }), "Session 5");
  assert.equal(T(null), "Session");
  assert.equal(T({ number: 5, title: { x: 1 } }), "Session 5");
});

test("Decision 303: migrateTable 0.22 gives every session a title", () => {
  const t = Engine.newTable();
  Engine.addSession(t, { number: 1 });
  const old = plain(t);
  old.meta.tableSchemaVersion = "0.21";
  for (const s of old.sessions) delete s.title;
  old.sessions[0].title = "kept? no: 0.21 had none";
  const m = Engine.migrateTable(old);
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  eq(m.sessions.map(s => s.title), [""]);
  for (const bad of [7, { a: 1 }, "<b onclick=x>The Hub</b>", null, ["x"]]) {
    const cur = plain(t);
    cur.sessions[0].title = bad;
    const g = Engine.migrateTable(cur).sessions[0].title;
    assert.equal(typeof g, "string", String(bad));
    assert.equal(g, typeof bad === "string" ? bad : "");
  }
});

test("Decision 303: editSession saves a name, trimmed, and the list still sorts by number", () => {
  const t = Engine.newTable();
  const a = Engine.addSession(t, { number: 1, title: "  Zed  " }).id;
  const b = Engine.addSession(t, { number: 2 }).id;
  const c = Engine.addSession(t, { number: 3 }).id;
  assert.equal(t.sessions.find(s => s.id === a).title, "Zed");
  assert.equal(Engine.editSession(t, b, { title: "  Aardvark " }).ok, true);
  assert.equal(t.sessions.find(s => s.id === b).title, "Aardvark");
  Engine.editSession(t, c, { title: "Mid" });
  eq(Engine.sessionList(t).map(s => s.id), [c, b, a], "by number, never by name");
  Engine.editSession(t, b, { title: "" });
  assert.equal(Engine.sessionTitle(t.sessions.find(s => s.id === b)), "Session 2");
  Engine.editSession(t, b, { date: "2026-01-01" });
  assert.equal(t.sessions.find(s => s.id === b).title, "", "a save of another field leaves the name");
  assert.equal(Engine.tableSearch(t, "mid").some(h => h.kind === "session" && h.id === c), true, "Find reads the name");
});

// ── J1: SFR max and Rate of Use by hand (Decision 312) ───────────────
const j1Adj = (ch, target, amount) => { ch.trackers.adjustments.push({ target, amount, note: "", date: "2026-11-22" }); return ch; };
const j1Panel = ch => Engine.archPanels(ch).find(x => x.id === "sfr");
const j1Custom = typed => { const c = writtenIn({ mechanics: ["sfr"] }); c.trackers.panel = { sfr: { value: 0, max: typed } }; return c; };

test("J1: an SFR adjustment moves a Werewolf's pool and its tracker", () => {
  const ch = werewolf("trueborn", { base: 5 });
  const base = Engine.sfr(ch).value;
  j1Adj(ch, "SFR", 2);
  const s = Engine.sfr(ch), t = Engine.panelTracker(ch, j1Panel(ch));
  same([s.value, s.byHand.sfrMax, t.max, t.shown], [base + 2, 2, base + 2, base + 2]);
});

test("J1: a ROU adjustment moves Rate of Use and the round's cap", () => {
  const ch = rou11();
  j1Adj(ch, "ROU", 1);
  same(Engine.sfr(ch).rou, 5);
  Engine.adjustPanelTracker(ch, "sfr", 5);
  const t = Engine.panelTracker(ch, j1Panel(ch));
  same([t.turn.cap, t.turn.at], [5, true]);
});

test("J1: SFR and Rate of Use never go below 0, and the floor comes after the sum", () => {
  const ch = werewolf("trueborn");
  j1Adj(ch, "SFR", -50); j1Adj(ch, "ROU", -50);
  const s = Engine.sfr(ch), t = Engine.panelTracker(ch, j1Panel(ch));
  same([s.value, s.rou, t.max, t.shown, t.turn.cap], [0, 0, 0, 0, 0]);
  const g = Engine.sfr(werewolf("trueborn")).value;
  const huge = j1Adj(werewolf("trueborn"), "SFR", -(g + 3));
  same(Engine.sfr(huge).value, 0);
  assert.equal(Engine.sfr(j1Adj(werewolf("trueborn"), "SFR", 1e300)).value > 0, true);
  assert.ok(Number.isFinite(Engine.sfr(j1Adj(werewolf("trueborn"), "SFR", -1e300)).value));
});

test("J1: a Custom pool's adjustment adds to its typed max, and the box keeps what was typed", () => {
  const ch = j1Custom(20);
  j1Adj(ch, "SFR", -3);
  const t = Engine.panelTracker(ch, j1Panel(ch));
  same([Engine.sfr(ch).value, t.max, t.typed], [17, 17, 20]);
  same(Engine.sfr(ch).value, t.max, "the twin: sfr() and the panel agree");
  j1Adj(ch, "SFR", -50);
  same([Engine.sfr(ch).value, Engine.panelTracker(ch, j1Panel(ch)).max], [0, 0]);
  const none = writtenIn({ mechanics: ["sfr"] }); j1Adj(none, "SFR", 4);
  same([Engine.sfr(none), Engine.panelMax(none, j1Panel(none))], [null, null], "no typed max: still none");
});

test("J1: sfr() and the SFR panel's max agree for every SFR archetype and specialization, adjusted or not", () => {
  for (const a of D.archetypes) for (const sp of [null, ...(a.coreMechanic && a.coreMechanic.specializations || []).map(x => x.id)]) {
    const ch = subject(); ch.identity.archetype = a.id; ch.archetypeChoices.specialization = sp ? [sp] : [];
    for (const adj of [0, 3, -2]) {
      ch.trackers.adjustments = adj ? [{ target: "SFR", amount: adj, note: "", date: "d" }] : [];
      const s = Engine.sfr(ch), p = Engine.archPanels(ch).find(x => x.type === "tracker" && x.resource === "sfr");
      if (!s || !p) continue;
      assert.equal(Engine.panelTracker(ch, p).max, s.value, `${a.id}/${sp}/${adj}`);
    }
  }
});

test("J1: a character with no SFR pool ignores SFR and ROU adjustments", () => {
  const ch = subject(); ch.identity.archetype = "professional";
  j1Adj(ch, "SFR", 5); j1Adj(ch, "ROU", 5);
  assert.equal(Engine.sfr(ch), null);
  assert.equal(Engine.archPanels(ch).some(x => x.resource === "sfr"), false);
});

test("J1: a Custom pool has no Rate of Use to adjust", () => {
  const ch = j1Custom(12); j1Adj(ch, "ROU", 2);
  assert.equal(Engine.sfr(ch).rou, null);
});

test("J1: Feeding's cap and the Thirst's day follow SFR max and Rate of Use by hand", () => {
  const feed = ch => Engine.feedView(ch, Engine.archPanels(ch).find(x => x.id === "thirst"));
  const base = vampire("draugur", { pl: "street" }), b = feed(base);
  const up = j1Adj(vampire("draugur", { pl: "street" }), "SFR", 2), u = feed(up);
  same(u.max, b.max + 2);
  same(u.kinds.map((k, i) => k.upTo - b.kinds[i].upTo).filter(d => d !== 0).length > 0, true);
  same(u.kinds.filter((k, i) => b.kinds[i].upTo === b.max).every(k => k.upTo === u.max), true, "a kind that fills the pool stopped at the old max");
  assert.ok(u.kinds.some((k, i) => k.upTo > b.kinds[i].upTo), "no Feeding cap moved with the max");
  const lo = feed(j1Adj(vampire("draugur", { pl: "street" }), "ROU", -1));
  assert.ok(lo.unfed.amount <= b.unfed.amount, "the day unfed grew when Rate of Use fell");
  same(lo.rou, b.rou - 1);
});

test("J1: a Werewolf's Start says 'more than your RoU' at the old RoU and not at the adjusted one", () => {
  const w = wildblood(3);
  Engine.setToggle(w, "form", "Werewolf");
  j1Adj(w, "ROU", 1);
  same([Engine.sfr(w).rou], [4]);
  const r = Engine.startPower(w, "let-it-loose");
  assert.equal(r.ok, true, r.why);
  same([w.trackers.sfr.spent, r.overCap, r.turn > r.cap, r.cap], [4, null, false, 4]);
});

// J2 (Decision 313): a Custom archetype's pool the player names. `writeIn.pools` holds up to four; a perPool panel is drawn once per pool.
test("J2: a perPool panel is drawn once per named pool, with its id and name", () => {
  const ch = writtenIn({ mechanics: ["pools"] });
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "Glamour" }, { id: "pool-bbbbbbbb", name: "Chi" }];
  const pools = Engine.archPanels(ch).filter(p => p.id.startsWith("pool-"));
  same(pools.map(p => [p.id, p.title, p.type, p.counts, "perPool" in p]), [["pool-aaaaaaaa", "Glamour", "tracker", "down", false], ["pool-bbbbbbbb", "Chi", "tracker", "down", false]]);
  same(Engine.archPanels(ch).map(p => p.id), ["pool-aaaaaaaa", "pool-bbbbbbbb", "powers"], "a pool sits after SFR and before Powers, in the order they were added");
  ch.archetypeChoices.writeIn.mechanics = [];
  same(Engine.archPanels(ch).map(p => p.id), ["powers"], "unticked: no pool panel");
  assert.equal(ch.archetypeChoices.writeIn.pools.length, 2, "unticking keeps the pools");
});

test("J2: a named pool is a tracker that counts down from the max you type", () => {
  const ch = writtenIn({ mechanics: ["pools"] });
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "Glamour" }];
  ch.trackers.panel = { "pool-aaaaaaaa": { value: 2, max: 6 } };
  const p = Engine.archPanels(ch).find(x => x.id === "pool-aaaaaaaa");
  const t = Engine.panelTracker(ch, p);
  same([t.max, t.shown, t.count], [6, 4, 2]);
  same(Engine.adjustPanelTracker(ch, "pool-aaaaaaaa", 1), { ok: true });
  assert.equal(ch.trackers.panel["pool-aaaaaaaa"].value, 3);
  ch.trackers.panel = { "pool-aaaaaaaa": { value: 2 } };
  same([Engine.panelTracker(ch, p).max, Engine.panelTracker(ch, p).shown], [null, null], "no max typed: no max");
});

test("J2: an unnamed pool warns and reads Pool", () => {
  const ch = writtenIn({ mechanics: ["pools"] });
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "  " }];
  const issues = Engine.validate("archetype", ch);
  same(issues.filter(i => i.msg.includes("pool")).map(i => [i.level, i.msg]), [["warn", "Name your pool, or remove it."]]);
  assert.equal(issues.filter(i => i.level === "error" && i.msg.includes("pool")).length, 0, "an unnamed pool never blocks");
  same(Engine.archPanels(ch).find(x => x.id === "pool-aaaaaaaa").title, "Pool");
  // One line for every unnamed pool, not one per pool (Ken, PR #383).
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "" }, { id: "pool-bbbbbbbb", name: " " }, { id: "pool-cccccccc", name: "Chi" }];
  same(Engine.validate("archetype", ch).filter(i => i.msg.includes("pool")).map(i => i.msg), ["Name your pool, or remove it."], "two unnamed pools gave two warnings");
});

test("J2: a named pool is a suggestion in a power's Uses", () => {
  const ch = writtenIn({ mechanics: ["pools"] });
  ch.archetypeChoices.writeIn.pools = [
    { id: "pool-aaaaaaaa", name: "Glamour" }, { id: "pool-bbbbbbbb", name: "  Chi " },
    { id: "pool-cccccccc", name: "  " }, { id: "pool-dddddddd", name: "Glamour" }];
  same(Engine.writeInOptions(ch).powerUses, [...WRITE_IN.writeIn.powerUses, "Glamour", "Chi"]);
  ch.archetypeChoices.writeIn.mechanics = [];
  same(Engine.writeInOptions(ch).powerUses, WRITE_IN.writeIn.powerUses, "unticked: the data's only");
});

test("J2: migrate gives pools [] and keeps a file's own", () => {
  const old = writtenIn();
  old.meta.schemaVersion = "0.34";
  delete old.archetypeChoices.writeIn.pools;
  const m = Engine.migrate(old);
  same([m.meta.schemaVersion, m.archetypeChoices.writeIn.pools], ["0.37", []]);
  const two = writtenIn({ mechanics: ["pools"] });
  two.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "Glamour" }, { id: "pool-bbbbbbbb", name: "Chi" }];
  same(Engine.migrate(two).archetypeChoices.writeIn.pools, [{ id: "pool-aaaaaaaa", name: "Glamour" }, { id: "pool-bbbbbbbb", name: "Chi" }]);
  const five = writtenIn({ mechanics: ["pools"] });
  five.archetypeChoices.writeIn.pools = ["a", 1, "pool-aaaaaaaa", "pool-bbbbbbbb", "pool-cccccccc", "pool-dddddddd", "pool-eeeeeeee"].map((id, i) => typeof id === "string" && id.startsWith("pool-") ? { id, name: "P" + i } : { id: 3, name: "x" + i });
  same(Engine.migrate(five).archetypeChoices.writeIn.pools.map(p => p.id), ["pool-aaaaaaaa", "pool-bbbbbbbb", "pool-cccccccc", "pool-dddddddd"], "a fifth is dropped");
});

test("J2: an id a count still holds is never given out again", () => {
  const ch = writtenIn({ mechanics: ["pools"] });
  ch.trackers.panel = { "pool-aaaaaaaa": { value: 1 } };
  assert.equal(Engine.poolIdFree(ch, "pool-aaaaaaaa"), false, "a removed pool's count is still held");
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-bbbbbbbb", name: "Chi" }];
  assert.equal(Engine.poolIdFree(ch, "pool-bbbbbbbb"), false, "a held pool's id");
  assert.equal(Engine.poolIdFree(ch, "sfr"), false, "a data panel's id");
  assert.equal(Engine.poolIdFree(ch, "pool-cccccccc"), true);
  const id = Engine.newPoolId(ch);
  assert.match(id, /^pool-[a-z0-9]{8}$/);
  assert.equal(Engine.poolIdFree(ch, id), true);
});

test("J2: no pool reaches the SFR readers (its panel has no resource, turn cap, feed or toggle)", () => {
  const ch = writtenIn({ mechanics: ["sfr", "pools"] });
  ch.archetypeChoices.writeIn.pools = [{ id: "pool-aaaaaaaa", name: "Glamour" }];
  ch.trackers.panel = { "pool-aaaaaaaa": { value: 1, max: 6 } };
  const pool = Engine.archPanels(ch).find(p => p.id === "pool-aaaaaaaa");
  assert.ok(pool, "the pool panel is drawn");
  same([pool.resource, pool.turnCap, pool.feed, pool.toggle, pool.resource === "sfr"], [undefined, undefined, undefined, undefined, false]);
  const without = JSON.parse(JSON.stringify(ch));
  without.archetypeChoices.writeIn.mechanics = ["sfr"];
  same(Engine.sfr(ch), Engine.sfr(without), "the SFR pool reads the same with a named pool beside it");
});

test("J4: adjustPanelTracker takes an amount, takes a take-back from the round first, clamps at zero, and moves nothing on a non-finite delta", () => {
  const ch = vampire("strigoi", { pl: "street", locked: false });
  const p = Engine.archPanels(ch).find(x => x.type === "tracker" && x.resource === "sfr");
  assert.equal(Engine.sfr(ch).rou, 4, "the probe needs a Street vampire at RoU 4");
  const round = () => [ch.trackers.sfr.spent, ch.trackers.sfr.turn];
  assert.equal(Engine.adjustPanelTracker(ch, p.id, 6).ok, true);
  assert.deepEqual(round(), [6, 6], "an amount of 6 didn't count as 6 on the round");
  Engine.adjustPanelTracker(ch, p.id, -2);
  assert.deepEqual(round(), [4, 4], "a take-back didn't come off the round");
  Engine.adjustPanelTracker(ch, p.id, -9);
  assert.deepEqual(round(), [0, 0], "a take-back went below zero");
  assert.equal(Engine.adjustPanelTracker(ch, p.id, Infinity).ok, true, "a non-finite delta didn't report ok");
  assert.deepEqual(round(), [0, 0], "a non-finite delta moved the count");
  ch.trackers.sfr.spent = 4; ch.trackers.sfr.turn = 4;
  Engine.adjustPanelTracker(ch, p.id, 1);
  assert.deepEqual(round(), [5, 5], "a spend past Rate of Use didn't count on the round");
});

test("F56 is the Custom archetype's only: a Rupture's Cascade is the CRB's (0480), so the Arcanist's TOL Spent isn't flagged, and Custom's note doesn't promise one", () => {
  const panel = id => D.archetypes.find(a => a.id === id).coreMechanic.panels.find(p => p.id === "tol-spent");
  const arc = panel("arcanist"), custom = panel("custom");
  assert.ok(!arc.flagged && !arc.flagNote, "the Arcanist's TOL Spent carries a flag the CRB answers");
  assert.equal(custom.flagged, true);
  assert.match(custom.flagNote, /^F56:/);
  assert.match(custom.note, /GM's call/, "Custom's note doesn't say the GM decides past zero");
  assert.doesNotMatch(custom.note, /you Cascade/, "Custom's note still states the unruled Cascade as a rule");
  assert.doesNotMatch(custom.flagNote, /\bBound\b/, "the flag names an archetype that doesn't exist");
});

// ── Skills, Powers and Equipment on the Reference (Decision 322, S27) ────────

const refPartRows = (v, id) => refPanel(v, id).parts.flatMap(p => p.rows);
const refPartItems = (v, id) => refPanel(v, id).parts.flatMap(p => p.items);
const REF_THIRTEEN = JSON.parse(readFileSync(new URL("./ref-thirteen.fixture.json", import.meta.url), "utf8"));   // Engine.gmReference([], {}) on main before S27

test("322: the Reference has Skills, Powers and Equipment after CRANK, and the thirteen are unchanged", () => {
  const v = Engine.gmReference([], {});
  assert.equal(v.length, 16);
  refEq(v.slice(-4).map(p => p.id), ["crank", "skills", "powers", "equipment"]);
  refEq(v.slice(0, 13), REF_THIRTEEN, "the thirteen read exactly as they did before the three were added");
  refEq(D.gmReference.panels.slice(-3).map(p => p.from), ["skills", "powers", "equipment"]);
});

test("322: Skills lists every skill with its stats, and the roll is skillCheckRules'", () => {
  const v = Engine.gmReference([], {}), parts = refPanel(v, "skills").parts;
  assert.ok(parts[0].text.includes(D.skillCheckRules.trained) && parts[0].text.includes(D.skillCheckRules.untrained), "the roll, trained and untrained");
  refEq(parts.slice(1).map(p => p.title), ["Combat", "Utility", "General"]);
  const rows = refPartRows(v, "skills");
  assert.equal(rows.length, D.skills.length, "a row per skill, counted from the data");
  for (const s of D.skills) {
    const r = rows.find(x => x[0] === s.name);
    assert.ok(r, `${s.name} has a row`);
    refEq(r.slice(0, 3), [s.name, s.primaryStat, s.synergyStat]);
    assert.equal(r[3], s.covers.join("; "));
  }
  for (const p of parts.slice(1)) refEq(p.columns, ["Skill", "Primary", "Synergy", "Covers"]);
});

test("322: Powers lists the Vampire's and the Werewolf's, with cost and effect, and no flagNote", () => {
  const v = Engine.gmReference([], {}), parts = refPanel(v, "powers").parts;
  assert.equal(parts[0].text, D.resources.sfr.description);
  const withPowers = D.archetypes.filter(a => Array.isArray(a.powers) && a.powers.length);
  // Each archetype: its innate powers, then one part per specialization, in the data's order (as the sheet groups them).
  const titles = withPowers.flatMap(a => [a.name, ...a.specialization.options.map(o => `${a.name}: ${o.name}`)]);
  refEq(parts.slice(1).map(p => p.title), titles);
  for (const a of withPowers) {
    const innate = parts.find(p => p.title === a.name).items.map(i => i.term), mine = a.powers.filter(p => !p.origin).map(p => p.name);
    refEq(innate, mine, `${a.name}'s innate powers`);
    for (const o of a.specialization.options) refEq(parts.find(p => p.title === `${a.name}: ${o.name}`).items.map(i => i.term), a.powers.filter(p => p.origin === o.id).map(p => p.name), `${a.name}: ${o.name}`);
  }
  const items = refPartItems(v, "powers");
  assert.equal(items.length, withPowers.reduce((n, a) => n + a.powers.length, 0), "every power, counted from the data");
  for (const a of withPowers) for (const p of a.powers) {
    const i = items.find(x => x.term === p.name);
    assert.ok(i, `${p.name} is listed`);
    assert.equal(i.text, p.effect);
    assert.ok(i.more.includes(`Cost: ${p.cost}`), `${p.name}'s cost`);
    if (p.playerNote) assert.ok(i.more.includes(p.playerNote), `${p.name} shows its playerNote`);
  }
  assert.ok(withPowers.some(a => a.powers.some(p => p.flagged && p.playerNote)), "the data still has a flagged power to show a playerNote for");
});

const refFlagNotes = () => {
  const out = [];
  (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (k === "flagNote" && typeof v === "string") out.push(v); else walk(v); } })(D);
  return out;
};

test("322: no flagNote reaches the three panels, and a flagged entry shows its playerNote", () => {
  const notes = refFlagNotes();
  assert.ok(notes.length > 10, "the data's flagNotes were found");
  const v = Engine.gmReference([], {}), text = ["skills", "powers", "equipment"].flatMap(id => refStrings(refPanel(v, id))).join("\n");
  for (const n of notes) assert.ok(!text.includes(n), `a flagNote is on the page: ${n.slice(0, 60)}`);
  const w = D.weapons.find(x => x.flagged && x.playerNote), a = D.armor.find(x => x.flagged && x.playerNote);
  assert.ok(w && a, "a flagged weapon and armor piece with a playerNote");
  assert.ok(refPartRows(v, "equipment").some(r => r[0] === `${w.name} — ${w.playerNote}`), "the weapon's playerNote");
  assert.ok(refPartRows(v, "equipment").some(r => r[0] === `${a.name} — ${a.playerNote}`), "the armor's playerNote");
});

test("322: Equipment lists gear, weapons and armor, counted from the data", () => {
  const v = Engine.gmReference([], {}), parts = refPanel(v, "equipment").parts;
  const count = pre => parts.filter(p => p.title.startsWith(pre)).reduce((n, p) => n + p.rows.length, 0);
  assert.equal(count("Gear: "), D.equipment.length);
  assert.equal(count("Weapons: "), D.weapons.length);
  assert.equal(parts.find(p => p.title === "Armor").rows.length, D.armor.length);
  refEq(parts.find(p => p.title === "Armor").columns, ["Name", "Slot", "PROT", "RES", "Integrity", "Cost", "Notes"]);
  refEq(parts.find(p => p.title.startsWith("Weapons: ")).columns, ["Name", "Skill", "Damage", "Reach / Range", "Cost", "Tags", "Notes"]);
  refEq(parts.find(p => p.title.startsWith("Gear: ")).columns, ["Name", "Availability", "Cost", "What it does"]);
  const rows = parts.flatMap(p => p.rows), cr = D.resources.credits.symbol;
  const row = name => rows.find(r => r[0] === name);
  const knife = D.weapons.find(w => w.id === "combat-knife");
  refEq(row(knife.name), [knife.name, "Melee", "BOD+3", "1m", `100${cr}`, "Conceal", ""]);
  const brace = D.equipment.find(e => e.costText && e.cost === null);
  assert.equal(row(brace.name)[2], brace.costText, "a costText reads as the sheet prints it");
  const worded = D.weapons.filter(w => typeof w.cost === "string");
  assert.ok(worded.length, "a weapon whose cost is words");
  for (const w of worded) assert.equal(rows.find(r => r[0] === w.name || r[0].startsWith(w.name + " — "))[4], w.cost, `${w.id}: a cost in words reads as written, not a dash`);
  assert.ok(rows.every(r => r.every(c => typeof c === "string")));
  // Notes: an armor piece's features and notes, a weapon's notes, and a grenade's blast.
  const helm = D.armor.find(x => !x.prot && (x.feature || x.notes));
  assert.ok(helm, "a piece with no PROT and a feature");
  assert.equal(rows.find(r => r[0] === helm.name || r[0].startsWith(helm.name + " — "))[6], [helm.feature, helm.preInstalledFeatures, helm.notes].map(v => [].concat(v || []).join(", ")).filter(Boolean).join(" · "), "a helmet's effect reads in Notes");
  const nade = D.weapons.find(x => x.escalation);
  const nr = rows.find(r => r[0] === nade.name || r[0].startsWith(nade.name + " — "))[6];
  for (const bit of [nade.notes, `Radius ${nade.radius}`, `Defense ${nade.defense}`, ...Object.entries(nade.escalation).map(([k, v]) => `${k}: ${v}`)]) assert.ok(nr.includes(bit), `a grenade's Notes has "${bit}"`);
  assert.ok(D.weapons.filter(x => x.notes).every(x => rows.find(r => r[0] === x.name || r[0].startsWith(x.name + " — "))[6].includes(x.notes)), "a weapon's notes read in Notes");
  const gear = parts.filter(p => p.title.startsWith("Gear: ")).flatMap(p => p.rows);
  assert.ok(gear.every(r => r[3].trim()), `a gear row says nothing about what it does: ${gear.filter(r => !r[3].trim()).map(r => r[0])}`);
});

test("322: a search reaches the new panels", () => {
  const ids = q => Engine.gmReference([], { q }).map(p => p.id);
  assert.ok(ids("nanomed").includes("equipment") && ids("nanomed").includes("recovery"));
  const skill = D.skills.find(s => s.name === "Spellcraft") || D.skills[0];
  assert.ok(ids(skill.name).includes("skills"));
  assert.ok(ids("Bestial").includes("powers"), "a power's name");
  const eff = D.archetypes.find(a => a.id === "vampire").powers[0];
  assert.ok(ids(eff.effect.split(" ").slice(0, 4).join(" ")).includes("powers"), "a power's effect");
  const razor = Engine.gmReference([], { q: "razorwhip" });
  refEq(razor.map(p => p.id).filter(id => ["skills", "powers"].includes(id)), [], "a weapon's name keeps neither Skills nor Powers");
  assert.ok(razor.some(p => p.id === "equipment"));
  const tag = refPanel(Engine.gmReference([], { q: "silent" }), "equipment");
  assert.ok(tag && tag.parts.every(p => p.title.startsWith("Gear: ") || p.title.startsWith("Weapons: ")) && tag.parts.flatMap(p => p.rows).some(r => /Silent/.test(r[5] || "")), "a weapon's tag cell");
  assert.ok(refPanel(Engine.gmReference([], { q: "Equipment" }), "equipment").parts.length > 10, "the panel's title keeps the whole panel");
});

test("322: the new readers are total", () => {
  const hostile = [[], null, "x", 5, [null, 5, "x", [], { name: {}, category: {}, powers: "x", covers: 5, tags: "x", cost: {}, costText: 5 }, { name: "<b>", powers: [null, 7, { name: {}, effect: [], cost: null }] }], {}];
  for (const [obj, key] of [[D, "skills"], [D, "archetypes"], [D, "equipment"], [D, "weapons"], [D, "armor"], [D, "equipmentCategories"], [D, "weaponCategories"], [D, "skillCheckRules"], [D.resources, "sfr"], [D, "resources"]]) {
    for (const h of hostile) withData(obj, key, h, () => {
      const v = Engine.gmReference([], {});
      assert.ok(Array.isArray(v), `${key} = ${JSON.stringify(h)}`);
      assert.ok(Array.isArray(Engine.gmReference([], { q: "x" })));
    });
  }
  withData(D, "skills", [], () => assert.ok(!Engine.gmReference([], {}).some(p => p.id === "skills" && p.parts.some(x => x.rows.length)), "no skills, no rows"));
  withData(D, "archetypes", [], () => assert.ok(!Engine.gmReference([], {}).some(p => p.id === "powers" && p.parts.some(x => x.items.length)), "no powers, none listed"));
  withData(D, "equipment", [], () => withData(D, "weapons", [], () => withData(D, "armor", [], () => assert.ok(!Engine.gmReference([], {}).some(p => p.id === "equipment"), "nothing to list leaves the panel out"))));
});

// ── Notes with a category and tags (Decision 323, S30 PR 1) ─────────────
const plain323 = v => JSON.parse(JSON.stringify(v));
const grp = (...a) => plain323(Engine.noteGroups(...a));
const noteOf = (t, title) => t.notes.find(n => n.title === title);

test("323: an older table's notes open uncategorized and untagged, and keep everything else", () => {
  const now = plain323(deadAir());
  assert.equal(now.notes.length, 8);
  const old = plain323(now);
  old.meta.tableSchemaVersion = "0.22";
  for (const n of old.notes) { delete n.category; delete n.tags; }
  // A stray value on a note is not guessed from (Decision 203): the step blanks it.
  old.notes[0].category = "Stray"; old.notes[0].tags = ["stray"];
  const m = plain323(Engine.migrateTable(old));
  assert.equal(m.meta.tableSchemaVersion, "0.23");
  assert.equal(m.notes.length, 8);
  for (const [i, n] of m.notes.entries()) {
    assert.equal(n.category, "", n.title); assert.deepEqual(n.tags, [], n.title);
    const was = plain323(now.notes[i]); delete was.category; delete was.tags;
    const is = { ...n }; delete is.category; delete is.tags;
    assert.deepEqual(is, was, `${n.title}: nothing else moved`);
  }
  assert.deepEqual(m.notes.filter(n => n.session).map(n => n.title), now.notes.filter(n => n.session).map(n => n.title));
  // A table already at 0.23 keeps what it holds.
  assert.equal(Engine.migrateTable(now).notes[2].category, "Secrets");
});

test("323: a note's tags are trimmed and kept once whatever their case", () => {
  const t = deadAir(), n = noteOf(t, "House rulings so far");
  assert.ok(Engine.editTableNote(t, n.id, { tags: [" Lead", "lead", "", 5, null, "Ibarra "] }).ok);
  assert.deepEqual(plain323(n.tags), ["Lead", "Ibarra"]);
  Engine.editTableNote(t, n.id, { tags: ["x".repeat(41), "y".repeat(40)] });
  assert.deepEqual(plain323(n.tags.map(x => x.length)), [40, 40]);
  Engine.editTableNote(t, n.id, { tags: "not a list", category: "  Rules  " });
  assert.deepEqual(plain323(n.tags), []); assert.equal(n.category, "Rules");
  const a = Engine.addTableNote(t, { title: "New", category: 7, tags: ["a", "A"] });
  assert.equal(t.notes[0].id, a.id); assert.equal(t.notes[0].category, ""); assert.deepEqual(plain323(t.notes[0].tags), ["a"]);
  // A jot carries neither: the Jot dialog passes none (Decision 270).
  const j = Engine.addTableNote(t, { text: "Owes Rook", jot: true });
  const jot = t.notes.find(x => x.id === j.id);
  assert.equal(jot.category, ""); assert.deepEqual(plain323(jot.tags), []);
});

test("323: noteGroups groups by category, session and newest, and a tag filters", () => {
  const mk = (title, category, tags) => ({ title, category, tags, session: null });
  const notes = [mk("a", "Rules", ["lead"]), mk("b", "", []), mk("c", "Rules", ["Lead", "ibarra"])];
  const byCat = grp(notes, [], {});
  assert.deepEqual(byCat.map(g => [g.title, g.notes.map(n => n.title)]), [["Rules", ["a", "c"]], [null, ["b"]]]);
  assert.deepEqual(grp(notes, [], { by: "category", tag: "LEAD" }).flatMap(g => g.notes.map(n => n.title)), ["a", "c"]);
  assert.deepEqual(grp(notes, [], { by: "nonsense" }).map(g => g.title), ["Rules", null], "an unknown `by` reads as category");
  assert.deepEqual(grp(notes, [], { by: "newest" }).map(g => g.notes.length), [3]);
  const t = deadAir(), sid = t.sessions.find(s => s.number === 6).id;
  const bySession = grp(t.notes, t.sessions, { by: "session" });
  const g = bySession.find(x => x.key === sid);
  assert.deepEqual(g.notes.map(n => n.title).sort(), ["Session 6: loose ends", "The Listener (spoilers)"]);
  assert.equal(bySession[bySession.length - 1].key, "", "the unfiled last");
  assert.equal(bySession[bySession.length - 1].title, null);
  // A category is one group whatever its case, as first written.
  assert.deepEqual(grp([mk("a", "Rules", []), mk("b", "rules", [])], [], {}).map(x => [x.title, x.notes.length]), [["Rules", 2]]);
});

test("323: Find reaches a note by its category and its tags", () => {
  const t = deadAir(), n = noteOf(t, "House rulings so far");
  Engine.editTableNote(t, n.id, { category: "Table", tags: ["ruling", "backstop"] });
  const hit = q => Engine.tableSearch(t, q).find(h => h.kind === "note" && h.id === n.id);
  assert.ok(hit("ruling"), "by the tag (its title holds the word too, and the title is read first)");
  assert.equal(hit("backstop").field, "Tag");
  assert.equal(hit("backstop").snip.hit.toLowerCase(), "backstop");
  assert.equal(hit("Table").field, "Category");
  assert.equal(Engine.tableSearch(deadAir(), "backstop").length, 0);
});

test("323: tagging and untagging a note is one undoable entry each, with its own label", () => {
  const t = Engine.newTable("T");
  const id = Engine.addTableNote(t, { title: "Ibarra", text: "owes" }).id;
  const start = plain323(t.notes[0]);
  const press = fn => { const base = plain323(t); fn(); return Engine.recordTableAction(t, base, undefined, undefined, { fold: false }); };
  const a = press(() => Engine.editTableNote(t, id, { tags: ["lead"] }));
  const b = press(() => Engine.editTableNote(t, id, { tags: ["lead", "debt"] }));
  const c = press(() => Engine.editTableNote(t, id, { tags: ["debt"] }));
  assert.deepEqual([a.entry.label, b.entry.label, c.entry.label], ['Tagged "Ibarra" lead', 'Tagged "Ibarra" debt', 'Untagged "Ibarra" lead']);
  assert.equal(t.audit.length, 3);
  const d = press(() => Engine.editTableNote(t, id, { category: "Leads" }));
  assert.equal(d.entry.label, 'Filed "Ibarra" under Leads');
  const e = press(() => Engine.editTableNote(t, id, { category: "" }));
  assert.equal(e.entry.label, 'Filed "Ibarra" under no category');
  for (let i = 0; i < 5; i++) assert.ok(Engine.undoTableAction(t).ok);
  assert.deepEqual(plain323(t.notes[0]).tags, start.tags);
  assert.equal(t.notes[0].category, "");
});

test("323: a category typed is one entry whose label follows the words", () => {
  const t = Engine.newTable("T");
  const id = Engine.addTableNote(t, { title: "Ibarra" }).id;
  const T0 = Date.now();
  let step = 0;
  for (const c of ["R", "Ru", "Rul", "Rules"]) {
    const base = plain323(t);
    Engine.editTableNote(t, id, { category: c });
    Engine.recordTableAction(t, base, undefined, new Date(T0 + 1000 * ++step));
  }
  assert.equal(t.audit.length, 1, "one entry for the burst");
  assert.equal(t.audit[0].label, 'Filed "Ibarra" under Rules');
});

test("323: noteGroups and the note cleaner are total", () => {
  const junk = [null, undefined, "x", 5, {}, [], [null, 5, "x", {}, [], { title: {}, category: [], tags: "x", session: {} }, { tags: [null, 5, {}, "ok"], category: 7 }]];
  for (const notes of junk) for (const sessions of junk) for (const by of ["category", "session", "newest", null, 5]) {
    assert.ok(Array.isArray(grp(notes, sessions, { by, tag: "x" })));
    assert.ok(Array.isArray(grp(notes, sessions, { by })));
  }
  assert.ok(Array.isArray(grp(null, null, null)));
  for (const notes of junk) { assert.ok(Array.isArray(Engine.noteTagsInUse(notes))); assert.ok(Array.isArray(Engine.noteCategoriesInUse(notes))); }
  const m = Engine.migrateTable({ meta: { tableSchemaVersion: "0.23" }, notes: [{ title: 1, category: { a: 1 }, tags: [{}, "__proto__", "<img src=x>", "a", "A", 7] }, { tags: "x", category: [] }] });
  assert.deepEqual(plain323(m.notes[0].tags), ["__proto__", "<img src=x>", "a"]); assert.equal(m.notes[0].category, "");
  assert.deepEqual(plain323(m.notes[1].tags), []);
  assert.equal(JSON.stringify(Engine.migrateTable(m)), JSON.stringify(m), "idempotent");
});

test("323: tags and categories in use are folded-unique, in first-use order", () => {
  const notes = [{ category: "Rules", tags: ["Lead", "x"] }, { category: "rules", tags: ["lead", "y"] }, { category: "", tags: [] }, { category: "Hooks", tags: [] }];
  assert.deepEqual(Array.from(Engine.noteTagsInUse(notes)), ["Lead", "x", "y"]);
  assert.deepEqual(Array.from(Engine.noteCategoriesInUse(notes)), ["Rules", "Hooks"]);
});

test("323: newTable and migrateTable keep both new fields on a note (a round trip)", () => {
  const t = Engine.newTable("R");
  Engine.addTableNote(t, { title: "x", category: "C", tags: ["a", "b"] });
  const m = Engine.migrateTable(plain323(t));
  assert.equal(m.notes[0].category, "C"); assert.deepEqual(plain323(m.notes[0].tags), ["a", "b"]);
});

// ── The sheet's notes (Decision 324, S30 PR 2) ───────────────────────────
const plain324 = v => JSON.parse(JSON.stringify(v));
const logged324 = () => {
  const ch = Engine.migrate(Engine.newCharacter());
  Engine.logSession(ch, { date: "2026-11-01", title: "Dead drop", ipEarned: 4 });
  Engine.logSession(ch, { date: "2026-11-08", title: "The Listener", ipEarned: 6 });
  return ch;
};

test("324: an older character opens with no listed notes, its free notes and sessions intact, each session with an id", () => {
  const old = plain324(Engine.newCharacter());
  old.meta.schemaVersion = "0.35";
  delete old.noteCards;
  old.notes = "Contacts";
  old.sessions = [
    { date: "2026-11-01", title: "Dead drop", ipEarned: 4, milestonePoint: true, notes: "a" },
    { date: "2026-11-08", title: "The Listener", ipEarned: 6, milestonePoint: false, notes: "b" },
  ];
  const m = plain324(Engine.migrate(plain324(old)));
  assert.equal(m.meta.schemaVersion, "0.37");
  assert.deepEqual(plain324(m.noteCards), []);
  assert.equal(m.notes, "Contacts");
  assert.equal(m.sessions.length, 2);
  m.sessions.forEach((s, i) => { const { id, ...rest } = s; assert.match(id, /^S-[0-9A-HJKMNP-TV-Z]{8}$/); assert.deepEqual(rest, old.sessions[i]); });
  assert.notEqual(m.sessions[0].id, m.sessions[1].id);
  // Round trip (constraint 8): the key survives, and an id already there is kept.
  const again = plain324(Engine.migrate(plain324(m)));
  assert.deepEqual(again.sessions.map(s => s.id), m.sessions.map(s => s.id));
  assert.deepEqual(plain324(Engine.newCharacter().noteCards), []);
  assert.equal(typeof Engine.newCharacter().notes, "string", "notes stays a string");
});

test("324: a note card is the table's shape, and a session naming no Log entry comes out null", () => {
  const ch = logged324();
  const [a, b] = ch.sessions.map(s => s.id);
  const id = Engine.addNoteCard(ch, { title: "Ibarra", category: " Leads ", tags: [" Lead", "lead", 5, "Debt "], session: a }).id;
  const n = plain324(ch.noteCards[0]);
  assert.deepEqual(Object.keys(n).sort(), ["category", "created", "id", "session", "tags", "text", "title", "updated"]);
  assert.equal(n.id, id); assert.match(n.id, /^N-[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.equal(n.category, "Leads"); assert.deepEqual(n.tags, ["Lead", "Debt"]); assert.equal(n.session, a);
  // The same cleaner as a table's: a stray session, a bad id, a repeated id, junk fields.
  const raw = plain324(ch);
  raw.noteCards = [
    { id: "N-AAAAAAAA", title: "x", session: "S-ZZZZZZZZ", tags: ["t", "T"], category: 5 },
    { id: "N-AAAAAAAA", session: b },
    { id: {}, title: {}, text: [], tags: "x", session: {} },
    null, 5, "x",
  ];
  const m = plain324(Engine.migrate(raw));
  assert.equal(m.noteCards.length, 3, "only objects stay");
  assert.equal(m.noteCards[0].session, null, "a session naming no Log entry is unfiled");
  assert.deepEqual(m.noteCards[0].tags, ["t"]); assert.equal(m.noteCards[0].category, "");
  assert.equal(m.noteCards[1].session, b);
  assert.equal(new Set(m.noteCards.map(x => x.id)).size, 3, "ids are made distinct");
  assert.equal(m.noteCards[2].title, ""); assert.deepEqual(m.noteCards[2].tags, []);
  // Edit takes a session only from the Log; remove takes it out.
  assert.ok(Engine.editNoteCard(ch, id, { session: b }).ok); assert.equal(ch.noteCards[0].session, b);
  Engine.editNoteCard(ch, id, { session: "S-ZZZZZZZZ" }); assert.equal(ch.noteCards[0].session, b, "a session not in the Log is refused");
  assert.equal(Engine.removeNoteCard(ch, "N-NOPE0000").ok, false);
  assert.ok(Engine.removeNoteCard(ch, id).ok); assert.deepEqual(plain324(ch.noteCards), []);
  // The groupings read a character's Log: by session, newest first.
  Engine.addNoteCard(ch, { title: "one", session: a }); Engine.addNoteCard(ch, { title: "two", session: b }); Engine.addNoteCard(ch, { title: "three" });
  const groups = plain324(Engine.noteGroups(ch.noteCards, ch.sessions.slice().reverse(), { by: "session" }));
  assert.deepEqual(groups.map(g => [g.title, g.notes.map(x => x.title)]), [["The Listener", ["two"]], ["Dead drop", ["one"]], [null, ["three"]]]);
});

test("324: deleting a session clears the notes that named it, and one undo restores both", () => {
  const ch = logged324();
  const [a, b] = ch.sessions.map(s => s.id);
  Engine.addNoteCard(ch, { title: "keep", session: a }); Engine.addNoteCard(ch, { title: "go", session: b });
  const before = plain324(ch);
  assert.ok(Engine.removeSessionEntry(ch, 1).ok);
  assert.deepEqual(plain324(ch.sessions.map(s => s.id)), [a]);
  assert.equal(ch.noteCards.find(n => n.title === "go").session, null);
  assert.equal(ch.noteCards.find(n => n.title === "keep").session, a, "another session's note is left alone");
  assert.equal(Engine.removeSessionEntry(ch, 9).ok, false); assert.equal(Engine.removeSessionEntry(ch, -1).ok, false);
  Engine.recordAction(ch, "session", "Delete session", before);
  assert.ok(Engine.undoLastAction(ch).ok);
  assert.deepEqual(plain324(ch.sessions), before.sessions);
  assert.deepEqual(plain324(ch.noteCards), before.noteCards);
});

test("324: a tag, a category and a session are entries that undo, and the notes around them stay", () => {
  const ch = logged324();
  const a = ch.sessions[0].id;
  const id = Engine.addNoteCard(ch, { title: "Ibarra" }).id;
  const press = (label, f) => { const base = plain324(ch); Engine.editNoteCard(ch, id, f); return Engine.recordAction(ch, "notes", label, base); };
  press("tag", { tags: ["lead"] });
  Engine.editNoteCard(ch, id, { text: "typed after the tag, never logged" });
  press("cat", { category: "Leads" });
  press("session", { session: a });
  assert.equal(ch.audit.length, 3);
  for (let i = 0; i < 3; i++) assert.ok(Engine.undoLastAction(ch).ok);
  assert.deepEqual(plain324(ch.noteCards[0].tags), []);
  assert.equal(ch.noteCards[0].category, ""); assert.equal(ch.noteCards[0].session, null);
  assert.equal(ch.noteCards[0].text, "typed after the tag, never logged", "typing isn't in the log, so undo leaves it");
});

test("324: a hostile file's noteCards and session ids come out clean", () => {
  const bad = plain324(Engine.newCharacter());
  bad.sessions = [{ id: "__proto__", date: "x" }, { id: "S-AAAAAAAA" }, { id: "S-AAAAAAAA" }, 7, null];
  bad.noteCards = [{ id: "__proto__", title: "t", session: "__proto__", category: { a: 1 }, tags: [{}, "x".repeat(10000), "<img src=x>"] }, "x", []];
  const m = plain324(Engine.migrate(bad));
  assert.equal(m.sessions.length, 3);
  assert.equal(new Set(m.sessions.map(s => s.id)).size, 3);
  assert.ok(m.sessions.every(s => /^S-[0-9A-HJKMNP-TV-Z]{8}$/.test(s.id)));
  assert.equal(m.noteCards.length, 1);
  assert.equal(m.noteCards[0].session, null); assert.equal(m.noteCards[0].category, "");
  assert.deepEqual(m.noteCards[0].tags.map(x => x.length), [40, 11]);
  assert.equal({}.title, undefined, "nothing reached the prototype");
  for (const v of [null, "x", 5, {}, [], { noteCards: "x" }, { noteCards: {} }]) {
    assert.deepEqual(plain324(Engine.migrate(plain324({ noteCards: v && v.noteCards !== undefined ? v.noteCards : v }))).noteCards.filter(x => x), plain324(Engine.migrate({ noteCards: [] })).noteCards);
  }
  assert.equal(Engine.addNoteCard(null, {}).ok, false); assert.equal(Engine.editNoteCard({}, "x", {}).ok, false);
});

// ── Decision 327 (W122): a copy of a character ───────────────────────────
const copyable = () => {
  const ch = subject({ bod: 6 });
  ch.identity.name = "Mara Vance"; ch.trackers.damage = 4; ch.trackers.luck.spent = 2; ch.notes = "owes Kell";
  ch.meta.created = "2026-01-02T03:04:05.006Z"; ch.meta.updated = "2026-01-03T03:04:05.006Z";
  ch.audit = ["a", "b", "c"].map((label, i) => ({ seq: i + 1, date: "2026-01-03T03:04:05.006Z", kind: "edit", label, patch: [{ op: "set", path: ["notes"], before: "" }] }));
  return Engine.migrate(ch);
};

test("327: copyCharacter gives a new TAG, created and updated, an empty trail and the name with (copy)", () => {
  const ch = copyable(), before = JSON.parse(JSON.stringify(ch));
  assert.equal(ch.audit.length, 3, "the fixture lost its audit trail in migrate()");
  const t0 = Date.now(), c = Engine.copyCharacter(ch), t1 = Date.now();
  assert.ok(Engine.isIntakeId(c.meta.id), "the copy's TAG isn't valid");
  assert.notEqual(c.meta.id, ch.meta.id);
  for (const k of ["created", "updated"]) {
    assert.notEqual(c.meta[k], ch.meta[k], `the copy kept ${k}`);
    const ms = Date.parse(c.meta[k]); assert.ok(ms >= t0 && ms <= t1, `${k} isn't now`);
  }
  assert.equal(JSON.stringify(c.audit), "[]");
  assert.equal(c.identity.name, "Mara Vance (copy)");
  assert.equal(c.trackers.damage, 4); assert.equal(c.notes, "owes Kell");
  assert.equal(JSON.stringify(ch), JSON.stringify(before), "copyCharacter changed the character it was given");
});

test("327: a copy reads the same as its original", () => {
  // Every one-argument export, except the ones that read the TAG or the trail, or make a random id.
  const skip = new Set(["fileTag", "migrate", "undoLastAction", "newPoolId", "newTable", "migratePack", "copyCharacter", "newCharacter", "newIntakeId", "untaggedMatch", "tagNumber"]);   // tagNumber reads the TAG itself
  for (const locked of [true, false]) {
    const ch = copyable(); ch.creation.locked = locked;
    const c = Engine.copyCharacter(ch); c.identity.name = ch.identity.name;
    const run = (fn, x) => { try { return JSON.stringify(fn(JSON.parse(JSON.stringify(x)))); } catch (e) { return "threw " + e.message; } };
    const moved = [];
    let n = 0;
    for (const [name, fn] of Object.entries(Engine)) {
      if (typeof fn !== "function" || fn.length !== 1 || skip.has(name)) continue;
      n++;
      if (run(fn, ch) !== run(fn, c)) moved.push(name);
    }
    assert.ok(n > 100, `only ${n} readers compared`);
    assert.deepEqual(moved, [], `readers that moved between a ${locked ? "sheet" : "draft"} and its copy`);
  }
});

test("327: copyCharacter is total, and an unnamed character's copy stays unnamed", () => {
  for (const junk of [null, 5, "x", [], {}, { meta: "x" }]) {
    const c = Engine.copyCharacter(junk);
    assert.ok(Engine.isIntakeId(c.meta.id), `no TAG from ${JSON.stringify(junk)}`);
    assert.equal(JSON.stringify(c.audit), "[]");
  }
  for (const name of ["", "   "]) {
    const ch = Engine.newCharacter(); ch.identity.name = name;
    assert.equal(Engine.copyCharacter(ch).identity.name, "");
  }
});

// ── S32 (Decisions 328, 330) ────────────────────────────────────────────────
const PRIYA_RETIRED = "TAG-S7GW-10QH-HW76";
test("328: an unnamed seat reads as its player's character, is not a name, and a player with no name gives 'An unnamed character'", () => {
  const t = deadAir();
  const v = Engine.seatView(t, PRIYA_RETIRED);
  eq([v.name, v.named], ["Priya Raman's character", false]);
  assert.equal(Engine.seatFor(t, "Priya Raman's character"), null, "the label answers to nothing (GQ103)");
  const bare = Engine.newTable("Bare");
  const pid = Engine.addPlayer(bare, { name: "" }).id;
  const f = seatFile("", "2026-10-01T10:00:00.000Z");
  assert.ok(Engine.importSeat(bare, pid, f).ok);
  const bv = Engine.playerList(bare)[0].active[0];
  eq([bv.name, bv.named], ["An unnamed character", false]);
});

test("328: the label agrees in picks, Find and clashes, and becomes the name once the copy is named", () => {
  const t = deadAir();
  assert.ok(Engine.setSeat(t, PRIYA_RETIRED, { status: "active" }).ok);
  assert.ok(!Array.from(Engine.seatPicks(t, [])).some(p => p.tag === PRIYA_RETIRED), "an unnamed seat has no crew button");
  const hit = Array.from(Engine.tableSearch(t, "Priya")).find(h => h.kind === "seat" && h.id === PRIYA_RETIRED);
  assert.equal(hit.title, "Priya Raman's character");
  // Name it with a typed name: every reader changes with it.
  assert.ok(Engine.setSeat(t, PRIYA_RETIRED, { names: ["Ruth Adair"] }).ok);
  const v = Engine.seatView(t, PRIYA_RETIRED);
  eq([v.name, v.named], ["Ruth Adair", true]);
  assert.equal(Engine.seatFor(t, "Ruth Adair"), PRIYA_RETIRED);
  assert.ok(Array.from(Engine.seatPicks(t, [])).some(p => p.tag === PRIYA_RETIRED && p.name === "Ruth Adair"));
});

test("328: importing an unnamed file seats it under the label", () => {
  const t = Engine.newTable("T");
  const pid = Engine.addPlayer(t, { name: "Priya" }).id;
  const r = Engine.importSeat(t, pid, seatFile("", "2026-10-01T10:00:00.000Z"));
  eq([r.ok, r.did, r.name], [true, "seated", "Priya's character"]);
});

test("328: no src line compares a seat's name to its tag", () => {
  for (const f of ["engine/engine.js", "ui/gm.js", "ui/shared.js", "ui/sheet.js", "ui/app.js"]) {
    const src = readFileSync(join(ROOT, "src", f), "utf8");
    assert.doesNotMatch(src, /\b(?:v|view|seat)\.name\s*[!=]==?\s*(?:v|view|seat)\.tag|\.tag\s*[!=]==?\s*(?:v|view|seat)\.name/, f);
  }
});

test("330: Find finds a seat by its gear, written-in pieces included; a seat with no copy has none", () => {
  const t = deadAir();
  const mara = Array.from(Engine.playerList(t)).flatMap(g => Array.from(g.active)).find(v => v.name === "Mara Okonkwo");
  const hits = q => Array.from(Engine.tableSearch(t, q));
  for (const q of ["kevlar", "cheapshot", "commlink"]) {
    const h = hits(q);
    eq([h.length, h[0].kind, h[0].id, h[0].field], [1, "seat", mara.tag, "Gear"]);
  }
  eq(hits("kevlar")[0].snip.hit, "Kevlar");
  // A written-in weapon is found by its name, off the stored copy and not into it.
  const ch = t.copies.find(c => c.tag === mara.tag).character;
  ch.weapons.push({ custom: true, name: "Zzyzx Cutter", notes: "" });
  const h = hits("zzyzx");
  eq([h.length, h[0].id, h[0].field], [1, mara.tag, "Gear"]);
  assert.equal(hits("priya").filter(x => x.id === PRIYA_RETIRED && x.field === "Gear").length, 0, "no copy, no Gear field");
  assert.equal(hits("TAG-S7GW").filter(x => x.id === PRIYA_RETIRED)[0].field, "TAG");
});

test("330: a hostile copy's gear names leave Find total", () => {
  const t = deadAir();
  const mara = Array.from(Engine.playerList(t)).flatMap(g => Array.from(g.active)).find(v => v.name === "Mara Okonkwo");
  const ch = t.copies.find(c => c.tag === mara.tag).character;
  ch.weapons.push({ custom: true, name: "<img src=x onerror=alert(1)>" }, { custom: true, name: { a: 1 } }, { custom: true, name: "W".repeat(5000) }, 7, null);
  ch.gear.push({ custom: true, name: ["x"] }, { id: "no-such-thing" }, "str");
  ch.armor.push({ custom: true, name: 42 });
  for (const q of ["img", "WWWW", "xyzzy", "[object"]) assert.ok(Array.isArray(Engine.tableSearch(t, q)));
  assert.equal(Engine.tableSearch(t, "onerror")[0].field, "Gear");
});

test("328: a re-import of an unnamed seat goes by the seat's own label, typed names included", () => {
  const t = Engine.newTable("T");
  const pid = Engine.addPlayer(t, { name: "Priya" }).id;
  const other = Engine.addPlayer(t, { name: "Someone Else" }).id;
  const f = seatFile("", "2026-10-02T10:00:00.000Z");
  const r = Engine.importSeat(t, pid, f);
  assert.ok(r.ok);
  assert.ok(Engine.setSeat(t, r.tag, { names: ["Ruth Adair"] }).ok);
  eq(Engine.importSeat(t, pid, f).name, "Ruth Adair");
  const older = Engine.importSeat(t, pid, seatFile("", "2026-10-01T10:00:00.000Z", { meta: { ...f.meta, updated: "2026-10-01T10:00:00.000Z" } }));
  assert.match(older.why || "", /Ruth Adair/);
  eq(Engine.importSeat(t, other, f).name, "Ruth Adair");
});

test("O1 10: Steadied restores only what shows", () => {
  const ch = msChar(); ch.stats.EMP.base = 7;
  ch.trackers.san.loss = 200;
  assert.equal(Engine.minorChoice(ch, "steadied").options.find(o => o.id === "san").amount, 10);
  assert.equal(Engine.takeMinorChoice(ch, "steadied", "san").ok, true);
  assert.equal(Engine.sanState(ch).lost, 50, "60 showing, less 10; not 190");
});

test("O1: every write of trackers.san.loss goes through the one writer (Decision 331)", () => {
  // The floor holds only if nothing else writes the loss: IP's restore and Steadied go through sanLoss too.
  const at = (file) => readFileSync(join(ROOT, file), "utf8").replace(/\r/g, "").split("\n")
    .map((l, i) => [i + 1, l]).filter(([, l]) => /san\.loss\s*=(?!=)/.test(l));
  const eng = at("src/engine/engine.js");
  assert.equal(eng.length, 1, `writes outside sanSetLost: ${eng.map(([n, l]) => `${n}: ${l.trim()}`).join(" | ")}`);
  assert.match(eng[0][1], /ch\.trackers\.san\.loss = next;/);
  for (const f of ["src/ui/shared.js", "src/ui/sheet.js", "src/ui/gm.js", "src/ui/app.js", "src/ui/wizard.js"]) assert.deepEqual(at(f), [], f);
});

// ── Q2: the stats step knows the archetype (Decision 333) ─────────────────
const enforcer = (set = {}) => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "professional";
  ch.creation.powerLevel = "street";
  ch.archetypeChoices.specialization = ["enforcer"];
  for (const [k, v] of Object.entries({ BOD: 7, REF: 7, MOB: 6, INT: 6, TECH: 5, COOL: 6, MAG: 3, EMP: 5, ...set })) ch.stats[k].base = v;
  return ch;
};
const statLeft = c => Engine.statPool(c).total - Engine.statSpent(c);
const statErrs = c => Engine.validate("archetype", c).filter(i => i.level === "error" && /requires/.test(i.msg));

test("Q2: raising to the minimums spends as the steppers would", () => {
  const ch = enforcer();
  assert.equal(statLeft(ch), 6);
  assert.equal(statErrs(ch).length, 2);
  const r = Engine.raiseStatsToRequirements(ch);
  assert.equal(r.ok, true);
  same(r.raised, [{ id: "BOD", from: 7, to: 8 }, { id: "COOL", from: 6, to: 7 }]);
  same(r.short, []);
  assert.equal(statLeft(ch), 2);
  assert.equal(statErrs(ch).length, 0);
  // A Boost already bought counts toward the demand, and the fix doesn't pay for it twice.
  const b = enforcer();
  Engine.addBoost(b, "stat", "BOD", 1);
  assert.equal(Engine.statValue(b, "BOD"), 8);
  Engine.raiseStatsToRequirements(b);
  assert.equal(b.stats.BOD.base, 7, "it paid for a point the Boost already gave");
  assert.equal(b.stats.COOL.base, 7);
});

test("Q2: raising to the minimums stops where the pool does, and never lowers a stat", () => {
  const ch = enforcer({ TECH: 6, MAG: 5, EMP: 6 });
  assert.equal(statLeft(ch), 2);
  const before = Object.fromEntries(Object.entries(ch.stats).map(([k, v]) => [k, v.base]));
  const r = Engine.raiseStatsToRequirements(ch);
  assert.equal(r.ok, true);
  same(r.raised, [{ id: "BOD", from: 7, to: 8 }]);
  same(r.short, [{ id: "COOL", need: 7, have: 6 }]);
  for (const [k, v] of Object.entries(ch.stats)) assert.ok(v.base >= before[k], `${k} was lowered`);
  same(Object.keys(before).filter(k => ch.stats[k].base !== before[k]), ["BOD"]);
  // Totality: no pool yet, nothing unmet, no archetype, an unknown stat in the data.
  const none = enforcer(); none.creation.powerLevel = null;
  assert.equal(Engine.raiseStatsToRequirements(none).ok, false);
  const met = enforcer({ BOD: 8, COOL: 7 });
  assert.equal(Engine.raiseStatsToRequirements(met).ok, false);
  const bare = Engine.newCharacter(); bare.creation.powerLevel = "street";
  assert.equal(Engine.raiseStatsToRequirements(bare).ok, false);
  const opt = D.archetypes.find(a => a.id === "professional").specialization.options.find(o => o.id === "enforcer");
  const was = opt.requires.stats;
  try {
    opt.requires.stats = { BOD: 8, NOPE: 9 };
    const odd = enforcer();
    assert.doesNotThrow(() => Engine.raiseStatsToRequirements(odd));
    assert.equal(odd.stats.BOD.base, 8);
  } finally { opt.requires.stats = was; }
});

test("Q2: only an unmet stat demand's error carries the fix", () => {
  const issues = Engine.validate("archetype", enforcer());
  const reqs = issues.filter(i => /requires/.test(i.msg));
  assert.equal(reqs.length, 2);
  assert.ok(reqs.every(i => i.fix === "stats" && i.level === "error" && !i.todo));
  assert.ok(issues.filter(i => !/requires/.test(i.msg)).every(i => i.fix === undefined), "a to-do carries a fix");
  assert.ok(Engine.validate("archetype", enforcer({ BOD: 8, COOL: 7 })).every(i => i.fix === undefined));
});

test("Q2: a single pick of a label that starts with a vowel reads 'an'", () => {
  const ch = Engine.newCharacter();
  ch.identity.archetype = "arcanist"; ch.creation.powerLevel = "street";
  const msgs = Engine.validate("archetype", ch).map(i => i.msg);
  assert.ok(msgs.includes("Choose an Aberration."), msgs.join(" | "));
  assert.ok(!msgs.includes("Choose a Aberration."));
});

test("Q2: no rule tag repeats its entry's description", () => {
  const norm = s => String(s).trim().replace(/\s+/g, " ").toLowerCase();
  const twins = [...D.advantages, ...D.disadvantages].filter(e => (e.grants || []).some(g => g.type === "rule" && norm(g.ruleText) === norm(e.description || "")));
  same(twins.map(e => e.id), []);
});

test("Q2: a custom power with too few CP says what it costs and what's left", () => {
  const ch = vampire("strigoi", { pl: "street", locked: false });
  ch.advantages = [];
  const cost = Engine.powerRankCost();
  const drain = left => {
    const luck = D.resources.luck.cpCostPerPoint, cap = Engine.powerLevel(ch).maxBoost;
    let toSpend = Engine.cp(ch).left - left;
    for (const t of [...D.stats.map(s => ["stat", s.id]), ...D.skills.map(s => ["skill", s.id])]) {
      const n = Math.min(cap, toSpend);
      if (n > 0) { Engine.addBoost(ch, t[0], t[1], n); toSpend -= n; }
    }
    assert.equal(toSpend, 0);
  };
  drain(2);
  assert.ok(Engine.cp(ch).left === 2 && cost > 2);
  assert.equal(Engine.addCustomPower(ch, { name: "Ghost", effect: "x" }, { creation: true }).why, `A power costs ${cost} CP; 2 left.`);
  const b = vampire("strigoi", { pl: "street", locked: false });
  b.advantages = [];
  const drainTo0 = c => { const cap = Engine.powerLevel(c).maxBoost; let t = Engine.cp(c).left; for (const x of [...D.stats.map(s => ["stat", s.id]), ...D.skills.map(s => ["skill", s.id])]) { const n = Math.min(cap, t); if (n > 0) { Engine.addBoost(c, x[0], x[1], n); t -= n; } } return t; };
  assert.equal(drainTo0(b), 0);
  assert.equal(Engine.cp(b).left, 0);
  assert.equal(Engine.addCustomPower(b, { name: "Ghost", effect: "x" }, { creation: true }).why, "No Character Points left.");
});

test("Q2 review (Q3 rule): Set all to 4 stops at a stat's trait cap, and the minimums' fix says why a capped stat stays short", () => {
  const dw = Engine.newCharacter(); dw.creation.powerLevel = "street";
  dw.disadvantages = [{ id: "dwarf", rank: 1, notes: "" }];
  assert.equal(Engine.statMax(dw, "MOB").max, 3, "the Dwarf's cap moved");
  const r = Engine.raiseStatsToFloor(dw);
  assert.equal(dw.stats.MOB.base, 3);
  same(r.short, []);
  const cl = Engine.newCharacter(); cl.identity.archetype = "professional"; cl.creation.powerLevel = "street";
  cl.archetypeChoices.specialization = ["cleaner"];
  cl.disadvantages = [{ id: "giant", rank: 1, notes: "" }];
  for (const [k, v] of Object.entries({ BOD: 6, REF: 5 })) cl.stats[k].base = v;
  assert.ok(statLeft(cl) >= 3);
  const c = Engine.raiseStatsToRequirements(cl);
  assert.equal(c.ok, true);
  assert.equal(cl.stats.REF.base, 5);
  same(c.short, [{ id: "REF", need: 8, have: 5, cap: { max: 5, by: "Giant" } }]);
});

// ── Q3: no lock without the Çredits roll (PT5, Decision 334) ──────────────────────────────────────

const q3Review = (pl, roll, mut) => {
  const ch = Engine.newCharacter(); ch.creation.powerLevel = pl; ch.creation.rolls.credits = roll;
  if (mut) mut(ch);
  return Engine.validate("review", ch).filter(i => /Çredits roll|roll is/.test(i.msg));
};

// A Street Level Professional (Focused Skills) with every pool spent and the Çredits roll left blank, so the roll is the one thing
// Review has left to ask for (Decision 334). Stats and skills go up round-robin while the pool pays; advantages are bought while CP last.
const spentOnlyCredits = () => {
  const ch = Engine.newCharacter();
  ch.identity.name = "Spent"; ch.identity.archetype = "professional"; ch.creation.powerLevel = "street";
  ch.archetypeChoices.specialization = ["focused-skills"];
  ch.archetypeChoices.naturalAdvantages = [{ id: "danger-sense", rank: 2 }];
  for (let moved = true; moved;) {
    moved = false;
    for (const s of D.stats) if (!Engine.statAtCap(ch, s.id) && Engine.nextStatCost(ch, s.id) <= Engine.statPool(ch).total - Engine.statSpent(ch)) { ch.stats[s.id].base += 1; moved = true; }
  }
  for (let moved = true; moved;) {
    moved = false;
    for (const s of D.skills) {
      const cur = (ch.skills[s.id] || { rank: 0 }).rank;
      if (cur < Engine.skillRankCap(ch, s.id) && Engine.skillSpent(ch) < Engine.skillPool(ch).total) { ch.skills[s.id] = Object.assign(ch.skills[s.id] || {}, { rank: cur + 1 }); moved = true; }
    }
  }
  for (const a of D.advantages) {
    if (Engine.cp(ch).left <= 0) break;
    if (!Engine.canBuyAdvantage(ch, a)) continue;
    ch.advantages.push({ id: a.id, rank: 1, notes: "" });
    if (Engine.cp(ch).left < 0 || Engine.validate("character-points", ch).some(i => i.level === "error" && !i.todo)) ch.advantages.pop();
  }
  return ch;
};

test("Q3: a blank Çredits roll is a to-do that holds the lock", () => {
  const ch = spentOnlyCredits(), pl = Engine.powerLevel(ch);
  const errs = Engine.validate("review", ch).filter(i => i.level === "error");
  assert.equal(errs.length, 1, errs.map(e => e.msg).join(" | "));
  assert.equal(errs[0].todo, true);
  assert.equal(errs[0].msg, `Enter your starting Çredits roll (${pl.startingCredits.roll} × ${pl.startingCredits.multiplier}).`);
  ch.creation.rolls.credits = 7;
  assert.equal(Engine.validate("review", ch).filter(i => i.level === "error").length, 0, "a roll its dice can make left an error");
});

test("Q3: a Çredits roll its dice can't make is wrong", () => {
  const range = id => { const m = /^(\d+)d(\d+)$/.exec(D.powerLevels.find(p => p.id === id).startingCredits.roll); return [+m[1], +m[1] * +m[2]]; };
  for (const id of ["street", "wcd"]) {
    const pl = D.powerLevels.find(p => p.id === id), [lo, hi] = range(id);
    for (const bad of [lo - 1, 0, hi + 1]) {
      const got = q3Review(id, bad);
      assert.equal(got.length, 1, `${id} ${bad}`);
      assert.equal(got[0].level, "error"); assert.ok(!got[0].todo, "a wrong entry is not a to-do");
      assert.equal(got[0].msg, `A ${pl.startingCredits.roll} roll is ${lo} to ${hi}. Enter what you rolled.`);
    }
    for (const ok of [lo, hi]) assert.equal(q3Review(id, ok).length, 0, `${id} ${ok}`);
  }
});

test("Q3: a power level with no Çredits roll asks for none", () => {
  const pl = D.powerLevels.find(p => p.id === "street"), keep = pl.startingCredits;
  try {
    delete pl.startingCredits;
    const ch = Engine.newCharacter(); ch.creation.powerLevel = "street";
    let got; assert.doesNotThrow(() => { got = Engine.validate("review", ch); });
    assert.ok(!got.some(i => /Çredits roll|roll is/.test(i.msg)));
  } finally { pl.startingCredits = keep; }
});

test("Q3: Set all to 4 stops a stat at its trait's cap", () => {
  const floor = Engine.statFloor();
  const dw = Engine.newCharacter(); dw.creation.powerLevel = "street";
  dw.disadvantages = [{ id: "dwarf", rank: 1, notes: "" }];
  const capped = D.stats.map(s => s.id).filter(id => Engine.statMax(dw, id).by && Engine.statMax(dw, id).max < floor);
  assert.ok(capped.length >= 1, "no stat is capped under the floor");
  const r = Engine.raiseStatsToFloor(dw);
  assert.equal(r.ok, true);
  for (const s of D.stats) assert.equal(dw.stats[s.id].base, capped.includes(s.id) ? Engine.statMax(dw, s.id).max : floor, s.id);
  same(r.short, []);
  same(Engine.belowFloor(dw), []);
  assert.equal(Engine.raiseStatsToFloor(dw).ok, false, "a second press is not ok");
  assert.ok(!Engine.validate("stats", dw).some(i => /over .*max/.test(i.msg)), "an over-cap error follows the press");
});

// ── Q5 (PT8): a Grimoire line's roll ──────────────────────────────────────────

test("Q5 11: a Grimoire line's roll counts its form's dice less held dice, and is total", () => {
  const arc = (book, tweak = () => {}) => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = "arcanist"; ch.creation.powerLevel = D.powerLevels[0].id; ch.creation.locked = true;
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
    ch.panelData.grimoire = book.map(spellId => ({ spellId, stage: "known", notes: "" }));
    tweak(ch);
    return ch;
  };
  const line = (ch, id) => Engine.grimoire(ch).lines.find(l => l.id === id);
  const g = arc(["dart", "firebolt", "lightning-trap"]);
  const base = Engine.disciplineRanks(g).find(d => d.id === "evocation").rank;
  same(line(g, "dart").roll, { dice: base, tn: 7, th: 1, parts: [{ discipline: "Evocation", rank: base }], held: 0, live: true, needs: null });
  assert.equal(line(g, "dart").roll.dice, Engine.grimoire(g).pool.rolls, "a live line's dice are the pool's");
  const lt = line(g, "lightning-trap").roll;
  assert.equal(lt.live, false);
  assert.equal(lt.th, 4);
  assert.equal(lt.needs, "Enchantment");
  assert.equal(lt.dice, base, "Enchantment at 0 adds no dice");
  same(lt.parts.map(p => p.discipline), ["Evocation", "Enchantment"]);
  // Enchantment 1: Evocation + Enchantment.
  g.archetypeChoices.disciplines = { enchantment: 1 };
  const lt1 = line(g, "lightning-trap").roll;
  assert.equal(lt1.dice, base + 1); assert.equal(lt1.needs, null);
  // Held dice come off every form's roll.
  const h = arc(["fog-shroud", "wind-walker", "blazing-fury", "dart", "lightning-trap"], ch => { ch.archetypeChoices.disciplines = { evocation: 3 - base, enchantment: 1 }; ch.trackers.heldSpells = ["fog-shroud"]; });
  const e = Engine.disciplineRanks(h).find(d => d.id === "evocation").rank, n = Engine.disciplineRanks(h).find(d => d.id === "enchantment").rank;
  assert.equal(line(h, "dart").roll.dice, e - 1);
  assert.equal(line(h, "dart").roll.held, 1);
  assert.equal(line(h, "lightning-trap").roll.dice, e + n - 1, "held dice come off an inscribed form too");
  h.trackers.heldSpells = ["fog-shroud", "wind-walker", "blazing-fury"];
  assert.equal(line(h, "dart").roll.dice, Math.max(0, e - Engine.heldSpells(h).dice));
  // Totality: a missing spell, hostile rows and a character with no Grimoire never throw.
  const bad = arc(["no-such-spell", "dart"]);
  bad.panelData.grimoire.push(null, 7, { spellId: 5 }, { spellId: "__proto__" });
  const lines = Engine.grimoire(bad).lines;
  assert.ok(lines.find(l => l.id === "dart").roll);
  assert.ok(!("roll" in lines[0]) || lines[0].roll == null);
  for (const hostile of [{}, { identity: { archetype: "arcanist" }, panelData: { grimoire: "x" } }, { identity: { archetype: "arcanist" }, panelData: { grimoire: [{ spellId: "dart" }] }, archetypeChoices: null }]) {
    assert.doesNotThrow(() => Engine.grimoire(Engine.migrate(hostile)));
  }
});

// ── Q7 (PT11, PT12; Decision 336): an NPC's rolls on its row, Find's name match first ───────────────────
function q7Rows(...blocks) {
  const t = Engine.newTable("Q7");
  const e = Engine.addEncounter(t, { name: "Job" }).id;
  const ids = blocks.map((b, i) => {
    const id = Engine.addCastMember(t, { name: "N" + i }).id;
    Engine.setCastBlock(t, id, b);
    Engine.addParticipant(t, e, { kind: "cast", id });
    return id;
  });
  const rolls = () => JSON.parse(JSON.stringify(ids.map(id => Engine.encounterView(t, e).rows.find(r => r.row.cast && r.row.cast.id === id).rolls.map(k => `${k.name} ${k.total}`))));
  return { t, e, ids, rolls };
}
const q7Sk = (skill, name, total) => ({ skill, name, total });

test("Q7: a row's rolls are its best attack, then the next two by total", () => {
  const ibarra = { stats: { BOD: 6 }, skills: [q7Sk("handguns", "Handguns", 11), q7Sk("intimidation", "Intimidation", 12), q7Sk("streetwise", "Streetwise", 11), q7Sk("tactics", "Tactics", 9), q7Sk("dodge", "Dodge", 9)] };
  const noAttack = { skills: [q7Sk("dodge", "Dodge", 9), q7Sk("tactics", "Tactics", 12), q7Sk("streetwise", "Streetwise", 11), q7Sk("awareness", "Awareness", 10)] };
  const one = { skills: [q7Sk("melee", "Melee", 8)] };
  const lowAttack = { skills: [q7Sk("intimidation", "Intimidation", 14), q7Sk("rifles", "Rifles", 7), q7Sk("smgs", "SMGs", 9), q7Sk("dodge", "Dodge", 13)] };
  const r = q7Rows(ibarra, noAttack, one, lowAttack, {});
  assert.deepEqual(r.rolls(), [
    ["Handguns 11", "Intimidation 12", "Streetwise 11"],
    ["Tactics 12", "Streetwise 11", "Awareness 10"],
    ["Melee 8"],
    ["SMGs 9", "Intimidation 14", "Dodge 13"],   // the best attack leads even when it is not the highest total
    [],
  ]);
  // The flag is the data's, not a list in the engine: every attack skill is a combat skill, and the eight are the book's.
  assert.deepEqual(Array.from(D.skills.filter(s => s.attack === true).map(s => s.id).sort()), ["archery", "beam-weapons", "handguns", "heavy-weapons", "martial-arts", "melee", "rifles", "smgs"]);
  // A typed-name row and a PC row have no block, so no line; a Codex entry's own block reads the same.
  const t = Engine.newTable("Q7b"), e = Engine.addEncounter(t, { name: "Job" }).id;
  Engine.addParticipant(t, e, { kind: "pc", name: "Wren" });
  assert.equal(JSON.stringify(Engine.encounterView(t, e).rows.map(v => v.rolls)), "[[]]");
});

test("Q7: a garbage block gives no rolls, or its valid skills, and never throws", () => {
  const r = q7Rows({}, {}, {}, {});
  const set = [{ skills: "x" }, { skills: [null, 7, { skill: "handguns", total: "9" }, { skill: "handguns", name: "", total: NaN }, { total: 4 }] }, { skills: [{ skill: "no-such", name: "Odd", total: 6 }, { skill: "melee", total: 5 }] }, null];
  set.forEach((b, i) => { r.t.cast.find(n => n.id === r.ids[i]).block = b; });
  assert.deepEqual(r.rolls(), [[], [], ["Melee 5", "Odd 6"], []]);
});

test("Q7: Find lists a name match first", () => {
  const t = Engine.newTable("Find");
  Engine.addInteraction(t, { kind: "shared", crew: ["Scott"], text: "Met at Achterberg's door" });
  Engine.addTableNote(t, { title: "A note", text: "Achterberg owes a favour" });
  const pl = Engine.addPlace(t, { name: "Achterberg's Clinic" });
  const e = Engine.addEncounter(t, { name: "Achterberg's clinic, moonrise" });
  const hits = Engine.tableSearch(t, "achterberg");
  assert.equal(hits.length, 4, hits.map(h => h.kind).join());
  assert.equal(JSON.stringify(hits.slice(0, 2).map(h => h.kind)), '["encounter","place"]', "the two names come first, in kind order");
  assert.equal(JSON.stringify(hits.slice(2).map(h => h.kind)), '["interaction","note"]', "then the mentions, in kind order");
  assert.equal(hits[1].id, pl.id); assert.equal(hits[0].id, e.id);
  // On Dead Air a line is titled by the member it was with, which is not its name: the place and the encounter still lead every mention.
  const dead = Engine.tableSearch(deadAir(), "achterberg").map(h => h.kind);
  const mention = dead.findIndex(k => ["interaction", "session", "faction"].includes(k));
  assert.ok(mention > dead.indexOf("place") && mention > dead.indexOf("encounter"), dead.join());
});

// ── Q8 (PT10; Decision 337): quick stats written into the block a row reads ───────────────────────────
const q8Id = name => D.armor.find(a => a.slot === "body" && a.name === name).id;
function q8Fight(...kinds) {
  const t = Engine.newTable("Q8"), e = Engine.addEncounter(t, { name: "Job" }).id, rows = [];
  for (const k of kinds) {
    if (k === "cast") { const id = Engine.addCastMember(t, { name: "Ganger" }).id; rows.push({ id, row: Engine.addParticipant(t, e, { kind: "cast", id }).id }); }
    else rows.push({ row: Engine.addParticipant(t, e, { kind: "pc", name: "Wren" }).id });
  }
  const view = i => Engine.encounterView(t, e).rows.find(v => v.row.id === rows[i].row);
  return { t, e, rows, view, set: (i, f) => Engine.setRowStats(t, e, rows[i].row, f) };
}

test("Q8: quick stats write into the block the row reads", () => {
  const f = q8Fight("cast");
  assert.equal(f.view(0).canHit, false);
  const r = f.set(0, { bod: 4, armor: q8Id("Leather Jacket"), combatSense: 8, attack: { skill: "handguns", total: 10, weapon: "Pistol" } });
  assert.equal(r.ok, true);
  assert.deepEqual(Array.from(r.changed), ["HP 20", "Leather Jacket", "Combat Sense 8", "Handguns 10", "Pistol"]);
  const b = f.t.cast[0].block;
  assert.equal(b.stats.BOD, 4);
  assert.deepEqual(Array.from(b.armor), ["Leather Jacket"]);
  assert.deepEqual(Array.from(b.gear), ["Pistol"]);
  assert.deepEqual(Array.from(b.skills.map(k => `${k.skill} ${k.total}`)), ["combat-sense 8", "handguns 10"]);
  const v = f.view(0);
  assert.equal(v.health.total, 20);
  assert.equal(v.canHit, true);
  assert.equal(v.armor.stops.prot + v.armor.stops.res, 5);
  assert.deepEqual(Array.from(v.rolls.map(k => `${k.name} ${k.total}`)), ["Handguns 10", "Combat Sense 8"]);
  // The same values again change nothing and stamp nothing.
  const stamp = f.t.meta.updated;
  assert.deepEqual(Array.from(f.set(0, { bod: 4, armor: q8Id("Leather Jacket"), combatSense: 8, attack: { skill: "handguns", total: 10, weapon: "Pistol" } }).changed), []);
  assert.equal(f.t.meta.updated, stamp);
});

test("Q8: the pick goes first, so it is the piece worn; a Codex copy owns its block; a PC row is refused", () => {
  const f = q8Fight("cast");
  Engine.setCastBlock(f.t, f.rows[0].id, { stats: { BOD: 6 }, armor: ["Eclipse longcoat (weave, PROT 4)", "Denim Jacket (patched)"] });
  assert.equal(f.view(0).armor.piece.name, "Denim Jacket");
  f.set(0, { armor: q8Id("Kevlar Vest") });
  assert.deepEqual(Array.from(f.t.cast[0].block.armor), ["Kevlar Vest", "Eclipse longcoat (weave, PROT 4)"]);
  assert.equal(f.view(0).armor.piece.name, "Kevlar Vest");
  assert.equal(f.set(0, { armor: null }).ok, true);
  assert.deepEqual(Array.from(f.t.cast[0].block.armor), ["Eclipse longcoat (weave, PROT 4)"], "None drops the catalog pieces, never a line the catalog lacks");
  assert.deepEqual(Array.from(f.set(0, { armor: null }).changed), [], "and nothing is recorded when there was none to drop");
  // A Codex copy: only the row's own block moves.
  const t = Engine.newTable("Q8b"), e = Engine.addEncounter(t, { name: "Job" }).id;
  const pack = { meta: { id: "PK-ABCDEFGH" }, entries: [{ id: "g1", name: "Goon", block: { stats: { BOD: 3 }, skills: [] } }] };
  const rid = Engine.participantFromEntry(t, e, pack, "g1").id;
  const before = JSON.stringify(pack);
  assert.equal(Engine.setRowStats(t, e, rid, { bod: 8, combatSense: 7 }).ok, true);
  assert.equal(JSON.stringify(pack), before);
  assert.equal(Engine.encounterView(t, e).rows[0].row.block.stats.BOD, 8);
  // A PC row is refused.
  const p = q8Fight("pc");
  assert.equal(p.set(0, { bod: 4 }).ok, false);
  assert.equal(p.t.cast.length, 0);
});

test("Q8: damage already taken stays when HP drops, and garbage changes nothing and never throws", () => {
  const f = q8Fight("cast");
  Engine.setCastBlock(f.t, f.rows[0].id, { stats: { BOD: 8 } });
  Engine.participantDamage(f.t, f.e, f.rows[0].row, 22);
  assert.equal(f.view(0).health.down, false);
  f.set(0, { bod: 4 });
  assert.equal(f.view(0).health.total, 20);
  assert.equal(f.view(0).health.down, true);
  assert.equal(f.view(0).row.damage, 22);
  const g = q8Fight("cast"), before = JSON.stringify(g.t);
  for (const bad of [{ bod: "x" }, { bod: 0 }, { bod: 2.5 }, { armor: "nope" }, { armor: 7 }, { combatSense: "x" }, { attack: { skill: "dodge", total: 5 } },
    { attack: { skill: "handguns", total: "x" } }, { attack: "handguns" }, { attack: null }, null, "x", 7, [], {}]) {
    const r = g.set(0, bad);
    assert.equal(typeof r.ok, "boolean");
  }
  assert.equal(JSON.stringify(g.t), before);
  assert.equal(Engine.setRowStats(null, "x", "y", { bod: 4 }).ok, false);
  assert.equal(Engine.setRowStats(g.t, "no", "no", { bod: 4 }).ok, false);
  assert.equal(Engine.rowStatsView(null, "x", "y").bod, null);
  // A bad value refuses the whole save: nothing before it is written.
  assert.equal(g.set(0, { bod: 4, armor: "nope" }).ok, false);
  assert.equal(JSON.stringify(g.t), before);
});

test("Q8: the HP list is what BOD gives", () => {
  const steps = Engine.hpSteps();
  assert.deepEqual(JSON.parse(JSON.stringify(steps.slice(0, 2))), [{ bod: 1, hp: 5 }, { bod: 2, hp: 10 }]);
  assert.deepEqual(JSON.parse(JSON.stringify(steps.find(s => s.bod === 10))), { bod: 10, hp: 50 });
  assert.deepEqual(JSON.parse(JSON.stringify(steps.find(s => s.bod === 11))), { bod: 11, hp: 60 });
  for (const s of steps) assert.equal(Engine.npc({ stats: { BOD: s.bod } }).health.total, s.hp, `BOD ${s.bod}`);
  // It follows the data: a copy whose hpPerLevel is 7 lists 7, 14, …
  const alt = loadEngine();
  alt.D.resources.healthLevels.hpPerLevel = 7;
  assert.deepEqual(JSON.parse(JSON.stringify(alt.Engine.hpSteps().slice(0, 2))), [{ bod: 1, hp: 7 }, { bod: 2, hp: 14 }]);
  // Every piece the form lists is one the pipeline wears.
  for (const a of Engine.bodyArmorChoices()) assert.equal(Engine.encounterArmor({ armor: [a.name] }).piece.id, a.id, a.name);
  const stops = Engine.bodyArmorChoices().map(a => a.stops);
  assert.deepEqual(Array.from(stops), [...stops].sort((x, y) => x - y));
  assert.equal(Engine.bodyArmorChoices().find(a => a.name === "Leather Jacket").stops, 5);
});

// ── AE1: an Improvised own spell counts its way to Known (Decision 338) ──

const ownSpell = (th, extra = {}) => {
  const ch = subject();
  ch.panelData.grimoire = [Object.assign({ custom: true, "Spell Name": "Ember Lash", "Discipline": "Evocation", "TN": "8", "TH": th,
    "Effect": "A whip of fire", "Overflow": "x", "Notes": "mine", stage: "improvised", casts: 0 }, extra)];
  return ch;
};

test("AE1: a success counts to the goal and stops there", () => {
  const ch = ownSpell("1");
  for (let i = 1; i <= 9; i++) assert.equal(Engine.countCast(ch, 0, "success").casts, i);
  assert.equal(Engine.formalizing(ch, 0).ready, false);
  const tenth = Engine.countCast(ch, 0, "success");
  assert.deepEqual([tenth.ok, tenth.casts, tenth.goal], [true, 10, 10]);
  assert.equal(Engine.formalizing(ch, 0).ready, true);
  const eleventh = Engine.countCast(ch, 0, "success");
  assert.equal(eleventh.ok, false);
  assert.equal(ch.panelData.grimoire[0].casts, 10);
});

test("AE1: a Rupture sets progress back one, never below 0", () => {
  const ch = ownSpell("2", { casts: 3 });
  assert.equal(Engine.countCast(ch, 0, "rupture").casts, 2);
  assert.equal(ch.panelData.grimoire[0].casts, 2);
  ch.panelData.grimoire[0].casts = 0;
  const r = Engine.countCast(ch, 0, "rupture");
  assert.deepEqual([r.ok, r.changed], [true, false]);
  assert.equal(ch.panelData.grimoire[0].casts, 0);
});

test("AE1: a TH that isn't a whole number gives no goal and says why", () => {
  for (const th of ["", "2 (3 unwilling)", "0", "-1", "1.5", "two"]) {
    const ch = ownSpell(th);
    const f = Engine.formalizing(ch, 0);
    assert.equal(f.goal, null, `TH ${JSON.stringify(th)} gave a goal`);
    assert.equal(f.th, null);
    assert.equal(f.ready, false);
    assert.ok(f.why, `TH ${JSON.stringify(th)} gave no reason`);
    assert.equal(Engine.countCast(ch, 0, "success").ok, false);
    assert.equal(ch.panelData.grimoire[0].casts, 0);
  }
  assert.equal(Engine.formalizing(ownSpell(" 2 "), 0).goal, 20, "a padded whole number should count");
});

test("AE1: Formalize makes the row Known and keeps every typed field", () => {
  const ch = ownSpell("1", { casts: 9 });
  const before = JSON.parse(JSON.stringify(ch.panelData.grimoire[0]));
  assert.equal(Engine.formalizeSpell(ch, 0).ok, false, "formalized below the goal");
  assert.deepEqual(ch.panelData.grimoire[0], before);
  Engine.countCast(ch, 0, "success");
  const r = Engine.formalizeSpell(ch, 0);
  assert.deepEqual([r.ok, r.name], [true, "Ember Lash"]);
  const row = ch.panelData.grimoire[0];
  assert.equal(row.stage, undefined);
  assert.equal(row.casts, undefined);
  for (const k of Object.keys(before)) if (k !== "stage" && k !== "casts") assert.equal(row[k], before[k], k);
  assert.equal(Engine.formalizing(ch, 0), null, "a Known row has no formalizing");
  assert.equal(Engine.grimoire(ch).lines[0].stage, "known");
});

test("AE1: setOwnStage flips Improvised on and off, and a count past the goal is kept", () => {
  const ch = ownSpell("2");
  delete ch.panelData.grimoire[0].stage; delete ch.panelData.grimoire[0].casts;
  assert.equal(Engine.grimoire(ch).lines[0].formalizing, null);
  assert.deepEqual([Engine.setOwnStage(ch, 0, "known").ok, Engine.setOwnStage(ch, 0, "known").changed], [true, false]);
  const on = Engine.setOwnStage(ch, 0, "improvised");
  assert.deepEqual([on.ok, on.changed], [true, true]);
  assert.deepEqual([ch.panelData.grimoire[0].stage, ch.panelData.grimoire[0].casts], ["improvised", 0]);
  assert.equal(Engine.grimoire(ch).lines[0].formalizing.goal, 20);
  ch.panelData.grimoire[0].casts = 24;
  assert.equal(Engine.formalizing(ch, 0).ready, true);
  assert.equal(Engine.formalizing(ch, 0).casts, 24, "a count past the goal is kept as stored");
  assert.equal(Engine.countCast(ch, 0, "success").ok, false);
  Engine.setOwnStage(ch, 0, "known");
  assert.equal("stage" in ch.panelData.grimoire[0] || "casts" in ch.panelData.grimoire[0], false);
  assert.equal(Engine.setOwnStage(ch, 0, "banana").ok, false);
});

test("AE1: an own row's stage round-trips through migrate", () => {
  const ch = ownSpell("2", { casts: 7 });
  const plain = { custom: true, "Spell Name": "Plain", "TH": "1" };
  ch.panelData.grimoire.push(plain);
  const before = JSON.parse(JSON.stringify(ch.panelData.grimoire));
  const back = Engine.migrate(JSON.parse(JSON.stringify(ch)));
  assert.deepEqual(back.panelData.grimoire, before);
  assert.equal("stage" in back.panelData.grimoire[1], false, "a row with no stage gained one");
});

test("AE1: the formalizing functions are total", () => {
  const book = subject(); book.panelData.grimoire = [{ spellId: "firebolt", stage: "known", notes: "" }];
  const nonArc = Engine.newCharacter(); nonArc.identity.archetype = "professional";
  const known = ownSpell("2"); delete known.panelData.grimoire[0].stage; delete known.panelData.grimoire[0].casts;
  for (const [ch, i] of [[{}, 0], [null, 0], [undefined, 0], [nonArc, 0], [subject(), 5], [ownSpell("2"), -1], [ownSpell("2"), 9], [book, 0], [known, 0], [ownSpell("2"), "x"]]) {
    assert.equal(Engine.formalizing(ch, i), null);
    assert.equal(Engine.countCast(ch, i, "success").ok, false);
    assert.equal(Engine.countCast(ch, i, "rupture").ok, false);
    assert.equal(Engine.formalizeSpell(ch, i).ok, false);
    if (ch !== known) assert.equal(Engine.setOwnStage(ch, i, "known").ok, false);
  }
  assert.equal(Engine.setOwnStage(known, 0, "improvised").ok, true);
  assert.equal(Engine.countCast(ownSpell("2"), 0, "dance").ok, false);
  assert.equal(book.panelData.grimoire[0].stage, "known", "a book row was touched");
});

test("AE1: spellcraftRules.formalizing agrees with progression's words", () => {
  const F = D.spellcraftRules.formalizing, P = D.spellcraftRules.progression;
  assert.equal(F.castsPerTH, 10);
  assert.equal(F.ruptureSetback, 1);
  assert.match(P.known, /10 x TH successful casts/);
  assert.match(P.known, /back by 1 successful cast/);
});
