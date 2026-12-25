/**
 * AE8's "nothing else moves" snapshot (docs/plans/archive/magic-glow-up/AE8-prepared-magic.md §11).
 *
 * `takeSnapshot` reads, for an Arcanist with no Origin and no context beyond a form:
 *   - `spellNumbers` for every book spell, Known and Mastered, with no context and with each of the data's forms, at
 *     Evocation 1 and 3 and Enchantment and Alchemy 0 to 3;
 *   - `castingPool(ch)` and the Grimoire's `pool` and `roll` at the same ranks.
 * Results are stored once each, in `pool`; `idx` points at them in a fixed order, `names` says which is which (not stored).
 * `tests/ae8-snapshot.fixture.json` was taken on `main` before AE8 changed anything. The test compares to it.
 * AE8 adds `castingPool(ch, form)`, `spellNumbers`' `extraTime` and `time`, and the Book grant; none is read here.
 */
export function takeSnapshot(Engine, D) {
  const pool = [], seen = new Map(), names = [], idx = [];
  const put = (k, v) => {
    const j = JSON.stringify(v === undefined ? null : v);
    if (!seen.has(j)) { seen.set(j, pool.length); pool.push(j); }
    names.push(k); idx.push(seen.get(j));
  };
  const forms = D.spellcraftRules.forms.disciplines;
  const mk = (ev, en, al) => {
    const ch = Engine.newCharacter();
    ch.identity.archetype = "arcanist";
    ch.creation.powerLevel = D.powerLevels[0].id;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
    ch.creation.locked = true;
    ch.archetypeChoices.disciplines = { evocation: ev, enchantment: en, alchemy: al };
    ch.progression.ip.earned = 5000;
    return ch;
  };
  for (const ev of [1, 3]) for (const en of [0, 1, 2, 3]) for (const al of [0, 1, 2, 3]) {
    const probe = mk(ev, en, al);
    probe.panelData.grimoire = [];
    put(`pool|ev${ev}|en${en}|al${al}`, Engine.castingPool(probe));
    put(`gpool|ev${ev}|en${en}|al${al}`, Engine.grimoire(probe).pool);
    for (const s of D.spells) for (const stage of ["known", "mastered"]) {
      const ch = mk(ev, en, al);
      ch.panelData.grimoire = [{ spellId: s.id, stage, notes: "" }];
      const k = `${s.id}|${stage}|ev${ev}|en${en}|al${al}`;
      put(`${k}|none`, Engine.spellNumbers(ch, { index: 0 }));
      for (const f of forms) put(`${k}|${f}`, Engine.spellNumbers(ch, { index: 0 }, { form: f }));
      const line = Engine.grimoire(ch).lines[0];
      put(`${k}|roll`, line.roll);
      put(`${k}|line`, { th: line.th, tn: line.tn, form: line.form, beyondPool: line.beyondPool, noRoll: line.noRoll });
    }
  }
  return { pool, names, idx };
}
