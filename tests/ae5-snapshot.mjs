/**
 * AE5's "nothing else moves" snapshot (docs/plans/archive/magic-glow-up/AE5-origins.md §11).
 *
 * `takeSnapshot` reads, for a character with no Origin:
 *   - `derived` and `startingSpells` (with a roll of 2) for every archetype at every power level;
 *   - for an Arcanist, every book spell Known and Mastered at two Evocation ranks: `spellNumbers` and
 *     Mastery's price (the Known line's `masteryCost`, and `ipCost` for the spell).
 * `tests/ae5-snapshot.fixture.json` was taken on `main` before AE5 changed anything. The test compares to it.
 * AE5 adds `origin: null` to `startingSpells` and `numbers` to an own Grimoire line; neither is read here, and the
 * test says so by comparing the keys the snapshot names.
 */
export function takeSnapshot(Engine, D) {
  const out = { derived: {}, starting: {}, spells: {} };
  const mk = (archetype, powerLevel) => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = archetype;
    ch.creation.powerLevel = powerLevel;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
    ch.creation.locked = true;
    return ch;
  };
  const keep = st => st && { roll: st.roll, base: st.base, count: st.count, have: st.have, cap: st.cap };
  for (const a of D.archetypes) for (const pl of D.powerLevels) {
    const ch = mk(a.id, pl.id);
    ch.archetypeChoices.rolls.startingSpells = 2;
    out.derived[`${a.id}|${pl.id}`] = Engine.derived(ch);
    out.starting[`${a.id}|${pl.id}`] = keep(Engine.startingSpells(ch));
  }
  for (const s of D.spells) for (const stage of ["known", "mastered"]) for (const ev of [1, 3]) {
    const ch = mk("arcanist", D.powerLevels[0].id);
    ch.archetypeChoices.disciplines = { evocation: ev, enchantment: 1, alchemy: 1 };
    ch.progression.ip.earned = 5000;
    ch.panelData.grimoire = [{ spellId: s.id, stage, notes: "" }];
    const line = Engine.grimoire(ch).lines[0];
    out.spells[`${s.id}|${stage}|ev${ev}`] = { numbers: Engine.spellNumbers(ch, { index: 0 }), masteryCost: line.masteryCost, cost: stage === "known" ? Engine.ipCost(ch, "spell", s.id) : null };
  }
  return out;
}
