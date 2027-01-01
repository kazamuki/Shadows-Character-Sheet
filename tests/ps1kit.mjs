/**
 * PS1 (Decision 416): the characters the rested copy is tried on, shared by engine.test.mjs and smoke-sheet-print.test.mjs.
 * `wreck` is built from TRACKER_KINDS, so a tracker added later with no hurt value fails PS1 2.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../tools/build.mjs";

export const subjectOf = (Engine, D) => ({ bod = 5 } = {}) => {
  const ch = Engine.newCharacter();
  ch.identity.name = "Test Subject"; ch.identity.archetype = "arcanist"; ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  ch.stats.BOD.base = bod; ch.creation.locked = true;
  return ch;
};

// `ps1Kit` takes the caller's engine, so each test file's objects come from one realm.
export const ps1Kit = (Engine, D, subject) => { const ps1 = {
  plain: v => JSON.parse(JSON.stringify(v)),
  // The sample table's characters, and one locked character of each archetype.
  sample: () => JSON.parse(readFileSync(join(ROOT, "samples", "dead-air.shadows-table.json"), "utf8")).copies.map(c => Engine.migrate(c.character)),
  each() {
    return D.archetypes.map(a => {
      const ch = subject(); ch.identity.archetype = a.id; ch.identity.name = a.id;
      if (a.id === "werewolf") ch.archetypeChoices.specialization = ["trueborn"];
      if (a.id === "vampire") ch.archetypeChoices.specialization = ["draugur"];
      if (a.id === "custom") ch.archetypeChoices.writeIn = { name: "Odd", description: null, classification: "mortal", classificationText: "", mechanics: ["magic", "sfr", "pools"], pools: [{ id: "pool-aaaaaaaa", name: "Nerve" }], traits: [], vulnerabilities: [] };
      return Engine.migrate(ch);
    });
  },
  // A character carrying something for every wear the rested copy undoes: chrome, armor, a weapon with rounds, a charged
  // Talisman and a toggle. Run before the wreck, so its rested twin holds the same belongings.
  kit(ch) {
    ch.armor.push({ id: "kevlar-vest", worn: true, upgrades: [] });
    ch.weapons.push({ id: D.weapons.find(w => /^\d/.test(String(w.capacity || ""))).id, notes: "" });
    ch.gear.push({ id: D.equipment.find(e => e.charges).id, qty: 1, notes: "" });
    if (Engine.chromeAllowed(ch).level === "all" && !ch.cyberware.length) {
      { const r = Engine.installCyberware(ch, { category: "nci", class: "class-ii" }); assert.ok(r.ok, `${ch.identity.name}: ${r.why}`); }
      assert.ok(Engine.installCyberware(ch, { category: "implant", name: "Arm blade", location: "arm", side: "left", energy: 2 }).ok);
      assert.ok(Engine.installCyberware(ch, { category: "implant", name: "Flare", location: "torso", energy: 1, draws: "use", shop: { name: "Ray", chopshop: true } }).ok);
      assert.ok(Engine.installCyberware(ch, { category: "implant", name: "Fuse", location: "torso", singleUse: true }).ok);
      for (const r of ch.cyberware) delete r.postOp;   // a chopshop install owes its first check: the wreck sets it, the twin has had it
    }
    return Engine.migrate(ch);
  },
  // One value that would pass, per tracker key. A key added to newCharacter() with no entry here fails PS1 2.
  hurt: {
    san: () => ({ loss: 30 }), damage: () => 12, massiveLevels: () => 2, witheringDamage: () => 5,
    conditions: () => D.conditions.map(c => ({ id: c.id, ...(c.location ? { location: "left-arm" } : {}), ...(c.counter ? { marks: 2 } : {}) })),
    sfr: () => ({ spent: 3, turn: 1 }), heldSpells: () => ["x"], interventions: () => [{ id: "nudge" }],
    chrome: ch => { const parts = ch.cyberware.filter(r => r.energy > 0), on = parts.filter(r => r.draws === "sustained").map(r => r.rid), use = parts.filter(r => r.draws === "use");
      return { on, billed: on, uses: Object.fromEntries(use.map(r => [r.rid, 2])), aux: true, auxTH: 2, emsSpent: 1, trauma: D.cyberwareRules.rejection.trauma.map(c => c.id) }; },
    timers: () => [{ condition: D.conditions.find(c => !c.location).id, rounds: 3 }], uses: () => ({ "nine-lives": 1, "junkyard-genius": 1 }),   // real ids: an unknown one is dropped on load
    encounter: () => ({ round: 2, from: 0 }), running: () => [{ id: "blood-of-valhalla" }],
    luck: (ch, v) => ({ ...v, spent: 3 }),
    aberrations: (ch, v) => [...v, { id: D.aberrations[0].id, permanence: "temporary" }],
    panel: ch => Object.fromEntries(Engine.archPanels(ch).filter(p => p.type === "tracker").map(p => [p.id, { ...((ch.trackers.panel || {})[p.id] || {}), value: 2 }])),
  },
  wreck(ch) {
    const h = ps1.plain(ch);
    for (const [k, kind] of Object.entries(Engine.TRACKER_KINDS)) {
      if (kind === "lasting") continue;
      assert.ok(ps1.hurt[k], `no hurt value for the ${k} tracker: say what passes in it`);
      h.trackers[k] = ps1.hurt[k](h, h.trackers[k]);
    }
    for (const w of h.weapons) w.roundsSpent = 3;
    for (const a of h.armor) a.integrityLoss = 4;
    for (const g of h.gear) g.chargesUsed = 1;
    for (const r of h.cyberware) { r.integrating = 2; r.rejected = true; if (r.singleUse) r.spent = true; if (r.shop) r.postOp = true; }
    for (const p of Engine.archPanels(h)) if (p.type === "toggle") h.panelData[p.id] = Engine.toggleOptions(p)[1].name;
    return Engine.migrate(h);
  },
};
  return ps1; };
