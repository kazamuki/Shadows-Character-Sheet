/**
 * AE4's "nothing else moves" snapshot (docs/plans/archive/magic-glow-up/AE4-custom-casting-gear.md §11).
 *
 * `takeSnapshot` reads, for a character that carries no casting modifier on a written-in row:
 *   - spellNumbers for every book spell, Known and Mastered, at two Evocation ranks;
 *   - gearLine for a spread of rows: every catalog entry carried and in use, written-in rows, a missing id,
 *     and every gear row of the sample table's characters.
 * `tests/ae4-snapshot.fixture.json` was taken on `main` before AE4 changed anything. The test compares to it.
 * AE4 adds keys to a written-in row's gearLine (`spellMod`, `gives`, `inUse`), so a written-in row is compared by
 * the keys it had before, and its new keys must say "nothing": no modifier, nothing to switch on.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const OLD_CUSTOM_KEYS = ["index", "custom", "name", "type", "notes"];

export function takeSnapshot(Engine, D, root) {
  const out = { spells: {}, gear: {}, sample: {} };
  const arc = (rows, ev) => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = "arcanist";
    ch.creation.powerLevel = D.powerLevels[0].id;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
    ch.creation.locked = true;
    ch.archetypeChoices.disciplines = { evocation: ev, enchantment: 1, alchemy: 1 };
    ch.panelData.grimoire = rows;
    return ch;
  };
  for (const s of D.spells) for (const stage of ["known", "mastered"]) for (const ev of [1, 3]) {
    const ch = arc([{ spellId: s.id, stage, notes: "" }], ev);
    out.spells[`${s.id}|${stage}|ev${ev}`] = Engine.spellNumbers(ch, { index: 0 });
  }
  const lines = (ch) => ch.gear.map((_, i) => {
    const l = Engine.gearLine(ch, i);
    if (!l || !l.custom) return l;
    const old = {}; for (const k of OLD_CUSTOM_KEYS) old[k] = l[k];
    return { old, spellMod: l.spellMod === undefined ? null : l.spellMod, gives: l.gives === undefined ? [] : l.gives, inUse: l.inUse === true };
  });
  const rows = [];
  for (const e of D.equipment) rows.push({ id: e.id, qty: 1, notes: "" }, { id: e.id, qty: 1, notes: "", inUse: true });
  rows.push({ custom: true, name: "Charm", type: "focus", notes: "n" }, { custom: true, name: "", type: "", notes: "" },
    { id: "no-such-thing", qty: 2, notes: "" });
  const ch = arc([], 1); ch.gear = rows;
  out.gear = lines(ch);
  const table = JSON.parse(readFileSync(join(root, "samples/dead-air.shadows-table.json"), "utf8"));
  const found = [];
  const walk = (o, path) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o.gear) && o.stats && typeof o.stats === "object") found.push([path, o]);
    for (const k of Object.keys(o)) walk(o[k], `${path}.${k}`);
  };
  walk(table, "table");
  for (const [path, c] of found) {
    const m = Engine.migrate(JSON.parse(JSON.stringify(c)));
    out.sample[path] = lines(m);
  }
  return out;
}
