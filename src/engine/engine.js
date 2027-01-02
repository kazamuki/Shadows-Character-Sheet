/*ENGINE-START*/
// Pure rules engine. No DOM. Reads window.SHADOWS_DATA; characters store inputs,
// everything else is computed here (SCHEMA.md core principle).
const Engine = (() => {
  const D = () => window.SHADOWS_DATA;
  // A catalog lookup by id — one shape for every table, null when absent.
  const byId = key => id => (D()[key]||[]).find(x=>x && x.id===id) || null;
  // A stored count (damage, Durability lost, a typed RES…) read as a whole
  // number ≥ 0. Anything unreadable is 0: the engine is total (constraint 8).
  const nonNegInt = v => Math.max(0, Math.floor(Number(v)||0));

  // A character's TAG, the Trusted Authentication Gateway NYTE City issues
  // every resident (Gear): its permanent identity (B18, Decisions 128 and
  // 133). Twelve characters from Crockford's base-32 alphabet (no I, L, O or
  // U, so it reads aloud cleanly), about 60 random bits, grouped
  // TAG-XXXX-XXXX-XXXX. It tells two characters apart when a file would
  // replace a saved one, and it's what a roster will key on. Never reissued:
  // a copy of the file is the same character. Schema 0.11 wrote the same
  // twelve characters after NCR-; migrate() carries them over.
  const INTAKE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const INTAKE_BODY = "[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}";
  const INTAKE_RE = new RegExp(`^TAG-${INTAKE_BODY}$`);
  const OLD_INTAKE_RE = new RegExp(`^NCR-(${INTAKE_BODY})$`);
  // The character file's shape. A bump needs a migrate() step in the same change.
  const SCHEMA_VERSION = "0.51";
  const isIntakeId = v => typeof v==="string" && INTAKE_RE.test(v);
  function randomChars(n){
    const c = typeof globalThis!=="undefined" && globalThis.crypto && typeof globalThis.crypto.getRandomValues==="function" ? globalThis.crypto : null;
    const bytes = new Uint8Array(n);
    if (c) c.getRandomValues(bytes); else for (let i=0;i<n;i++) bytes[i] = Math.floor(Math.random()*256);
    return [...bytes].map(b=>INTAKE_ALPHABET[b & 31]).join("");
  }
  function newIntakeId(){
    const s = randomChars(12);
    return `TAG-${s.slice(0,4)}-${s.slice(4,8)}-${s.slice(8,12)}`;
  }

  // An old file with no TAG (Decision 326, W147). It is given one derived from when it was
  // made and its name, so the same file is always the same character. The time alone isn't
  // enough: a script made three of the test characters in one millisecond. Only the app's own
  // toISOString() shape counts, because a hand-made "2026" belongs to no one character.
  // PINNED: this derivation may never change once shipped. A different output makes every
  // old file a new character again. tests/engine.test.mjs pins its results.
  const MADE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  const madeAt = v => typeof v==="string" && MADE_RE.test(v) && Number.isFinite(Date.parse(v)) ? v : null;
  // FNV-1a, 32 bits, over UTF-16 code units, from the standard offset basis.
  function fnv32(s){ let h=0x811c9dc5; for (let i=0;i<s.length;i++) h=Math.imul(h ^ s.charCodeAt(i), 16777619)>>>0; return h; }
  const sixChars = h => Array.from({length:6}, (_, i)=>INTAKE_ALPHABET[(h >>> (5*i)) & 31]).join("");
  function tagFromMade(created, name){
    const input = `${created}|${typeof name==="string" ? name.trim() : ""}`;
    const s = sixChars(fnv32("A|"+input)) + sixChars(fnv32("B|"+input));
    return `TAG-${s.slice(0,4)}-${s.slice(4,8)}-${s.slice(8,12)}`;
  }
  // A raw file's own TAG, as migrate() will keep it (a TAG, or an NCR- number's carry-over);
  // null when migrate() makes one up. The one predicate Home's Import and importSeat share.
  function fileTag(raw){
    try {
      const id = raw && typeof raw==="object" && raw.meta && typeof raw.meta==="object" ? raw.meta.id : null;
      if (isIntakeId(id)) return id;
      const old = typeof id==="string" && OLD_INTAKE_RE.exec(id);
      return old ? `TAG-${old[1]}` : null;
    } catch (e) { return null; }
  }
  // Decision 326: the TAG of the most recently changed character in `chars` (migrated
  // characters, Home's or a table's copies) with the same created and trimmed name as an
  // untagged file; otherwise null. Total: junk lists and entries are skipped.
  function untaggedMatch(raw, chars){
    try {
      if (fileTag(raw)!==null || !Array.isArray(chars)) return null;
      const made = madeAt(raw.meta && raw.meta.created);
      if (!made) return null;
      const nm = raw.identity && typeof raw.identity==="object" && typeof raw.identity.name==="string" ? raw.identity.name.trim() : "";
      let best = null, bestMs = -Infinity;
      for (const c of chars){
        if (!c || typeof c!=="object" || !c.meta || typeof c.meta!=="object" || !isIntakeId(c.meta.id)) continue;
        if (c.meta.created!==made) continue;
        const cn = c.identity && typeof c.identity==="object" && typeof c.identity.name==="string" ? c.identity.name.trim() : "";
        if (cn!==nm) continue;
        const ms = Date.parse(c.meta.updated), v = Number.isFinite(ms) ? ms : -Infinity;
        if (best===null || v > bestMs){ best = c.meta.id; bestMs = v; }
      }
      return best;
    } catch (e) { return null; }
  }

  function newCharacter(){
    return {
      meta:{ schemaVersion:SCHEMA_VERSION, id:newIntakeId(), gamedataVersion:D().meta.gamedataVersion,
             created:new Date().toISOString(), updated:new Date().toISOString() },
      // No `specialization` here: schema 0.5 stores it once, in
      // archetypeChoices.specialization, and derives the display string (A3).
      // Schema 0.14 (W41): `tagless` is the player's, like the name; false is TAG'd.
      identity:{ name:"", age:null, build:"", hair:"", eyes:"", skin:"",
                 archetype:null, history:"", tagless:false },
      // Schema 0.15 (Decision 150): `statMethod` is the GM's pick, a flat
      // Stat Point pool or a rolled one. Skill Points have no roll any more.
      creation:{ powerLevel:null, statMethod:"flat",
                 rolls:{ statPoints:null, credits:null },
                 boosts:[], locked:false },
      // Archetype-specific creation inputs (schema 0.2 addition; see SCHEMA.md §3)
      archetypeChoices:{ rolls:{}, focusAllocation:{}, statBonusAllocation:{},
                         specialization:[], focusedSkillPicks:[],
                         naturalAdvantages:[], disciplines:{},
                         // Schema 0.19 (Decision 200): the ranks placed with
                         // Base Powers, per archetype power id, and what a
                         // specialization's `choices` asked for, per choice id.
                         basePowers:{}, optionPicks:{},
                         // Schema 0.20 (Decision 215): the ranks CP raised in an
                         // archetype power the character holds.
                         powerCp:{},
                         // Schema 0.16 (Decision 153): what a write-in archetype
                         // is, in the player's words. Read only when the
                         // archetype declares `writeIn`; its powers are `powers`.
                         // Schema 0.35 (Decision 313): `pools` are the named pools of "Uses another pool".
                         writeIn:{ name:"", description:null, classification:null,
                                   classificationText:"", mechanics:[], pools:[],
                                   traits:[], vulnerabilities:[] } },
      // Schema 0.23 (Decision 220): a GM's rule for this character, off by default.
      // `keepDamagePastZero` keeps the damage past zero when healing starts, so
      // healing counts up from the full total. Set in Admin; never in the wizard.
      // Schema 0.28 (Decision 230): `training` puts Train a Skill on Progression (0450's optional rule), off by default.
      houseRules:{ keepDamagePastZero:false, training:false },
      stats: Object.fromEntries(D().stats.map(s=>[s.id,{base:1, ipe:0}])),
      skills:{},                       // id -> {rank, ipe}
      advantages:[], disadvantages:[], // {id, rank, notes, selections?}
      trackers:{ damage:0, luck:{bonus:0, spent:0}, san:{loss:0},
                 sfr:{spent:0, turn:0},     // turn: SFR spent since the last Turn Reset (schema 0.27, Decision 225)
                 // Schema 0.8 (Decision 95). Active Conditions are inputs;
                 // their Pain, penalties and the Helpless banner are derived.
                 conditions:[],                // { id, location?, marks?, note? }
                 massiveLevels:0,              // HL removed by Massive damage (read from Session 3)
                 witheringDamage:0,            // the part of `damage` that can't regenerate
                 // Schema 0.9 (magic plan M7): Aberrations a Cascade left.
                 aberrations:[],               // { id, permanence: "temporary"|"permanent", note? }
                 credits:{current:0, ledger:[]},
                 crank:{rep:0, ledger:[]},     // schema 0.17 (Decision 169); the tier is derived, never stored
                 heldSpells:[],                // schema 0.26 (Decision 224): ids of the Concentration spells being held
                 interventions:[],             // schema 0.40 (Decision 343): { id } of each Cosmic Intervention whose effect waits (Nudge's +3), until the player marks it used
                 // Schema 0.42 (Decision 349): the round's chrome. `on` is the sustained parts switched on, `billed` the ones the round bills however they end it,
                 // `uses` the per-use parts' uses. The free window and the draw are read from these, never stored.
                 // Schema 0.43 (Decisions 351, 352, 353): `aux` is on Auxiliary Power, `auxTH` the TH the next check on it adds to, `emsSpent` the EMS used.
                 // EMS left, Aux's capacity and what a timer took offline are read, never stored.
                 chrome:{ on:[], billed:[], uses:{}, aux:false, auxTH:0, emsSpent:0 },
                 // Schema 0.49 (Decision 366): everything that lasts a number of rounds, counted down once by each Turn Reset. See timersOf.
                 timers:[],
                 // Schema 0.50 (Decision 369): how many times each limited effect has been used, { key: n }. See usesOf.
                 uses:{},
                 // Schema 0.47 (Decision 359): the open encounter, or null. { round, from }: the round (1 to 999) and the Activity Log seq of the Start entry.
                 encounter:null,
                 running:[],                   // schema 0.33 (Decision 266): { id, used? } of each power the player has started; schema 0.34 (Decision 267): `used` is what Null Field has absorbed
                 adjustments:[],               // manual adjustments ledger
                 panel:{} },                   // generic archetype tracker panels
      panelData:{},                            // archetype table/toggle panel content
      powers:[], gear:[], weapons:[], armor:[],
      // Schema 0.41 (Decision 347): chrome on the body, one row a part and the NCI. See cyRow for the fields.
      // Schema 0.48 (Decision 364): a row holds no `modSlots`; a Frame takes any number of Mods that fit.
      cyberware:[],
      // Schema 0.18 (Decision 194): `powerIpe` is the ranks IP bought, per
      // power id: a Discipline's data id or a written power's row id.
      progression:{ ip:{earned:0, log:[]}, milestonePoints:0,
                    milestones:{minor:[], major:[]}, powerIpe:{},
                    // Schema 0.44 (Decision 355): Maximum SAN bought back from chrome, in points. An input: points paid for.
                    sanBought:0,
                    // Schema 0.25 (Decision 223): the other specializations a held power opened.
                    specializationsGained:[],
                    // Schema 0.28 (Decision 230): the training under way, { skill, mp, credits, date }, or null.
                    // `mp` is the Milestone Points it started at; when it lands is read from the cadence.
                    training:null },
      sessions:[], notes:"",
      // Schema 0.36 (Decision 324): the Notes tab's list, in Decision 323's shape. `notes` stays the free text, a string: an
      // older copy of the app sets a `notes` that isn't one to "", so the list lives under its own key.
      noteCards:[],
      audit:[]                                 // reversible action log
    };
  }

  const powerLevel = ch => D().powerLevels.find(p=>p.id===ch.creation.powerLevel) || null;
  const archetype  = ch => D().archetypes.find(a=>a.id===ch.identity.archetype) || null;
  const skillById  = id => D().skills.find(s=>s.id===id);
  const advById    = id => D().advantages.find(a=>a.id===id);
  const disById    = id => D().disadvantages.find(d=>d.id===id);
  // Decision 152: what kind of being the archetype is, and so which Advantages
  // it may buy: "all", or "universal" (only those carrying 0430's Universal
  // tag). No archetype, or none named, gates nothing. A write-in archetype
  // (Decision 153) has none of its own: the character's pick is its classification.
  const writeInSpec = ch => { const a = archetype(ch); return a && a.writeIn && typeof a.writeIn==="object" ? a.writeIn : null; };
  const writeInOf = ch => { const w = ((ch||{}).archetypeChoices||{}).writeIn; return w && typeof w==="object" && !Array.isArray(w) ? w : {}; };
  const classificationById = id => (D().classifications||[]).find(c=>c.id===id) || null;
  const classification = ch => {
    const a = archetype(ch);
    if (!a) return null;
    return classificationById(writeInSpec(ch) ? writeInOf(ch).classification : a.classification);
  };
  function canBuyAdvantage(ch, adv){
    const c = classification(ch);
    if (!c || c.advantages!=="universal") return true;
    const def = typeof adv==="string" ? advById(adv) : adv;
    return !!(def && def.universal===true);
  }

  // Modifier curve. Past 10 (Arcanist focus bonus, supernaturals) gains slow
  // down: +1 more for every `stepEvery` points, so 11-15 = +5, 16-20 = +6
  // (design-team ruling, Decision 98).
  function statMod(v){
    const m = D().statRules.modifiers;
    const step = ((D().statRules.beyondTen)||{}).stepEvery || 5;
    if (v > 10) return m["10"] + Math.ceil((v - 10) / step);
    if (v < 1) v = 1;
    return m[String(v)];
  }

  function boostsFor(ch, type, id){
    const e = ch.creation.boosts.find(b=>b.targetType===type && b.targetId===id);
    return e ? e.times : 0;
  }

  // Archetype-granted stat bonuses (Arcanist focus stats / Werewolf stat bonus)
  function archStatBonus(ch, statId){
    const ac = ch.archetypeChoices;
    return (ac.focusAllocation[statId]||0) + (ac.statBonusAllocation[statId]||0);
  }

  // The manual adjustments ledger — for milestone benefits (e.g. Honed)
  // and other un-modeled effects. Stat adjustments cascade like any input.
  const adjFor = (ch, target) => (ch.trackers.adjustments||[])
    .reduce((s,a)=>s + (a.target===target ? a.amount : 0), 0);

  // An advantage/disadvantage's `grants` array is a static
  // mechanical effect, not a player choice (unlike `picks`): Educated's +10
  // Skill Points/rank, Hard to Kill's +1 HP/Health Level/rank, Lucky/Unlucky's
  // LUCK spend-cost deltas, Long-Lived's Milestone slots. Computed fresh from
  // held advantages/disadvantages every call — nothing is written back onto
  // the character (constraint #7), so buying/selling one just changes what
  // this returns next render.
  function grants(ch){
    const out = { skillPoints:0, hpPerLevel:0, luckCost:{}, minorMilestones:0, majorMilestones:0, rou:0, sfrMax:0, painLevel:0, painLevelFrom:[], painLevelAlways:0, painLevelAlwaysFrom:[], painIgnore:0, painIgnoreFrom:[],
                  healTimes:[], meleeTaken:[], headIgnoredBy:null, feed:{}, witheringHalvedBy:null, witheringHalvedFrom:{} };
    // Decision 236: a trait on two rows counts once for the rows that read a rank, its ranks summed.
    const counted = new Set();
    const scan = (list, lookup) => (list||[]).forEach(entry=>{
      const def = entry && lookup(entry.id);
      for (const g of (def && def.grants) || []){
        if (!g) continue;
        if (g.type==="rou" || g.type==="sfrMax"){ out[g.type] += Number(g.amount)||0; continue; }
        // Decision 223: a Thirst kind's numbers. `perHL` adds, `upToShare` is the highest asked for; `by` names who.
        if (g.type==="feed" && typeof g.kind==="string"){
          const f = Object.prototype.hasOwnProperty.call(out.feed, g.kind) ? out.feed[g.kind] : (out.feed[g.kind] = { perHL:0, upToShare:0, by:[] });
          f.perHL += nonNegInt(g.perHL); f.upToShare = Math.max(f.upToShare, Number(g.upToShare)||0);
          if (!f.by.includes(txt(def.name))) f.by.push(txt(def.name));
          continue;
        }
        // Decision 223: Withering through a hit is halved, never below 1 (resolveHit does it).
        // Decision 267: a row with `from` (Silverscar) halves only a hit marked from that source, and is never Wither Ward.
        if (g.type==="withering"){
          if (g.halve!==true) continue;
          if (typeof g.from==="string" && g.from){
            if (g.from!=="__proto__" && !Object.prototype.hasOwnProperty.call(out.witheringHalvedFrom, g.from)) out.witheringHalvedFrom[g.from] = txt(def.name);
          } else if (out.witheringHalvedBy==null) out.witheringHalvedBy = txt(def.name);
          continue;
        }
        // Decision 213: a shift to the Pain Level, once per entry. "Only when hurt" (Pain Sensitive) is one kind;
        // Decision 236: `onlyIfHurt: false` (Terminal Disease) is the other, and counts as hurt for the first.
        if (g.type==="painLevel"){
          const n = Number(g.amount)||0;
          if (g.onlyIfHurt===true && n){ out.painLevel += n; out.painLevelFrom.push(txt(def.name)); }
          else if (g.onlyIfHurt===false && typeof g.amount==="number" && Number.isFinite(g.amount) && n){ out.painLevelAlways += n; out.painLevelAlwaysFrom.push(txt(def.name)); }
          continue;
        }
        // Decision 236: the traits that answer Pain, rest and a hit. Each reads only a number it can trust and skips the rest.
        // A trait held on two rows (a free natural one and a bought one) counts once, with its ranks summed.
        const rank = (list||[]).reduce((n, e)=>n + (e && e.id===entry.id ? Math.max(0, Math.floor(Number(e.rank))||0) : 0), 0);
        if (["painIgnore", "healTimes", "meleeTaken", "headBonus"].includes(g.type)){
          const key = g.type+":"+entry.id+":"+def.grants.indexOf(g);
          if (counted.has(key)) continue;
          counted.add(key);
        }
        if (g.type==="painIgnore"){
          if (typeof g.perRank==="number" && Number.isFinite(g.perRank) && g.perRank>0 && rank>=1){ out.painIgnore += g.perRank * rank; out.painIgnoreFrom.push(txt(def.name)); }
          continue;
        }
        if (g.type==="healTimes"){
          const x = Array.isArray(g.byRank) && rank>=1 ? g.byRank[rank-1] : null;
          if (typeof x==="number" && Number.isFinite(x) && x>1) out.healTimes.push({ name: txt(def.name), x });
          continue;
        }
        if (g.type==="meleeTaken"){
          if (typeof g.minus==="number" && Number.isFinite(g.minus) && g.minus>0) out.meleeTaken.push({ name: txt(def.name), minus: g.minus });
          else if (g.halve===true) out.meleeTaken.push({ name: txt(def.name), halve: true, floor: typeof g.floor==="number" && Number.isFinite(g.floor) ? Math.max(0, Math.floor(g.floor)) : 1 });
          continue;
        }
        if (g.type==="headBonus"){ if (g.ignore===true && out.headIgnoredBy==null) out.headIgnoredBy = txt(def.name); continue; }
        if (g.type==="skillPoints") out.skillPoints += (g.perRank||0) * entry.rank;
        else if (g.type==="hpPerLevel") out.hpPerLevel += (g.perRank||0) * entry.rank;
        else if (g.type==="luckCost") out.luckCost[g.spendId] = (out.luckCost[g.spendId]||0) + (g.delta||0);
        else if (g.type==="milestone" && entry.rank >= (g.atRank||1)){
          if (g.kind==="minor") out.minorMilestones++;
          else if (g.kind==="major") out.majorMilestones++;
        }
      }
    });
    scan(ch.advantages, advById);
    scan(ch.disadvantages, disById);
    // Decision 199: a taken Major's grants count too. Majors are once each,
    // so each counts once however many times a file lists it.
    const taken = [...new Set(majorTakenIds(ch))].map(id=>({ id, rank:1 }));
    scan(taken, id=>majorById(ch, id));
    // Decision 358: a working chrome part that ignores Pain Levels (Pain Inhibitor, while on). Read through chromeGrants, which says what works.
    for (const src of chromeGrants(ch)) for (const g of src.def.grants) if (g && g.type==="painIgnore" && goodNum(g.perRank) && g.perRank>0){
      out.painIgnore += g.perRank; out.painIgnoreFrom.push(txt(src.def.name));
    }
    return out;
  }

  // ── Where a trait's effects are stated (Decisions 235, 237) ───────────────
  // One walk over the places a character's traits are written: held Advantages and Disadvantages (one entry each,
  // ranks summed), taken Majors (once each, Decision 199), the chosen specialization's options, and held archetype
  // powers at their rank. `wide` adds the three the Skill rows read and the numbers don't: the archetype's baseline
  // traits, the chosen Origin's starter power (a row per augmentation) and held Aberrations. Each is `{ def, rank, kind,
  // id }`; `kind` is set for an Advantage or Disadvantage only. Total: a source that can't be read for a half-made
  // character reads as none, and a row the data or a file got wrong is not yielded.
  function grantSources(ch, wide){
    const out = [];
    if (!isPlainObj(ch)) return out;
    const safe = fn => { try { fn(); } catch (e) { /* a character migrate() didn't make has no archetype to read */ } };
    for (const [kind, list, lookup] of [["advantage", ch.advantages, advById], ["disadvantage", ch.disadvantages, disById]]){
      if (!Array.isArray(list)) continue;
      const seen = new Set();
      for (const row of list){
        if (!isPlainObj(row) || typeof row.id!=="string" || seen.has(row.id)) continue;
        seen.add(row.id);
        safe(() => out.push({ def: lookup(row.id), rank: heldRank(ch, kind, row.id), kind, id: row.id }));
      }
    }
    safe(() => [...new Set(majorTakenIds(ch))].forEach(id=>out.push({ def: majorById(ch, id), rank: 1 })));
    safe(() => specializationChosen(ch).forEach(o=>out.push({ def: o, rank: 1 })));
    // The chosen Origin (Decision 342), once, at rank 1. An id the data no longer holds has no grants to give.
    safe(() => { const o = originChosen(ch); if (o && !o.missing) out.push({ def: o, rank: 1 }); });
    safe(() => archetypePowers(ch).forEach(p=>out.push({ def: p, rank: Number(p.rank) })));
    if (wide){
      safe(() => { const a = archetype(ch); if (a && Array.isArray(a.baselineTraits)) a.baselineTraits.forEach(t=>out.push({ def: t, rank: 1 })); });
      safe(() => specializationChosen(ch).forEach(o=>{
        const rows = isPlainObj(o.starterPower) && Array.isArray(o.starterPower.rows) ? o.starterPower.rows : [];
        rows.filter(isPlainObj).forEach(r=>out.push({ def: Object.assign({}, r, { name: r.augmentation }), rank: 1 }));
      }));
      // Once each, like a Major: recordAberration refuses a second, but a file can hold one twice.
      safe(() => { const seen = new Set(); aberrationState(ch).active.forEach(x=>{ if (seen.has(x.id)) return; seen.add(x.id); out.push({ def: x.def, rank: 1 }); }); });
    }
    return out;
  }

  // ── A trait's numbers on a build (Decision 235) ───────────────────────────
  // `derivedMod` (a cut or bonus to a derived stat), `statMax` (a cap on a Basic Stat) and `startingCredits` are
  // computed `grants` rows. They are read from grantSources()' six (held Advantages and Disadvantages, taken Majors,
  // the chosen specialization's options, the chosen Origin, held archetype powers), not grants()'s three. An Origin
  // carries `spellMod`s, `preparedTime` and `talismanCharges` (Decision 344), none of which these read, so it gives these nothing:
  // Arcane Fortitude is a specialization option. One entry per trait however many rows hold it, with the ranks
  // summed, so an amount counts once and a `perRank` counts its rank. They do NOT read a baseline trait, a starter
  // power or an Aberration (Decision 237): those only reach a Skill's row.
  function traitGrants(ch, type){
    const out = [];
    for (const { def, rank } of grantSources(ch, false)){
      if (!isPlainObj(def) || !Array.isArray(def.grants) || !(rank >= 1)) continue;
      for (const g of def.grants) if (isPlainObj(g) && g.type===type) out.push({ g, name: txt(def.name), id: txt(def.id), rank: Math.floor(rank) });
    }
    return out;
  }
  const goodNum = n => typeof n==="number" && Number.isFinite(n);

  // What moves a derived stat, by name, in data order: [{ name, amount }]. `amount` is a flat number and `perRank`
  // is times the rank held. A derived stat the data lacks, or a row that isn't a number, is skipped.
  function traitParts(ch, id){
    if (typeof id!=="string" || !(D().derived||[]).some(d=>d.id===id)) return [];
    const out = [];
    for (const { g, name, rank } of traitGrants(ch, "derivedMod")){
      if (g.stat!==id) continue;
      const n = goodNum(g.amount) ? g.amount : goodNum(g.perRank) ? g.perRank * rank : null;
      if (n!=null && n!==0) out.push({ name, amount:n });
    }
    return out;
  }
  // Decision 354: Max SAN's parts are a held trait's (above), then what chrome takes and what was bought back (chromeSan), in that order.
  // derived() reads the trait rows alone, since the chrome's cut comes after their modFloor; its sum of both is the same value.
  function derivedParts(ch, id){
    const out = traitParts(ch, id);
    if (id==="SAN"){
      const c = chromeSan(ch), names = (D().cyberwareRules||{}).sanParts || {};
      if (c.charged>0) out.push({ name:txt(names.chrome) || "Chrome", amount:-c.charged });
      if (c.back>0) out.push({ name:txt(names.back) || "Bought back", amount:c.back });
    }
    return out;
  }

  // The one cap on a Basic Stat. At creation it is the lowest cap a held trait sets (Age's BOD 5 over Giant's 11,
  // PQ4), else statRules.max. Once the character is locked a lower cap is gone and only a lift above statRules.max
  // stays (Giant's BOD 11), so IP, Honed, gear and Admin pass a Dwarf's MOB 3 in play. `by` names the trait, or null
  // when nothing but the human maximum is in the way.
  function statMax(ch, id){
    const base = D().statRules.max, none = { max:base, by:null };
    if (typeof id!=="string" || !D().stats.some(s=>s.id===id)) return none;
    const rows = traitGrants(ch, "statMax").filter(r=>r.g.stat===id && Number.isInteger(r.g.max) && r.g.max>=1);
    if (!rows.length) return none;
    if (!(ch.creation && ch.creation.locked===true)){
      const low = rows.reduce((a, b)=>b.g.max < a.g.max ? b : a);
      return { max:low.g.max, by:low.name };
    }
    const lift = rows.filter(r=>r.g.max > base).reduce((a, b)=>!a || b.g.max > a.g.max ? b : a, null);
    return lift ? { max:lift.g.max, by:lift.name } : none;
  }
  // Whether the next point on a stat has nowhere to go. Under the human maximum it reads the base, as the Stats step
  // always did (a Focus point can carry the stat past 10, wizard.js); under a trait's cap the whole value counts
  // (PQ3: Focus points stop there).
  // `pastHuman` is a Focus point's question (PQ3): it can carry a stat past the human maximum, so only a trait's cap stops it.
  function statAtCap(ch, id, pastHuman){
    const m = statMax(ch, id);
    return m.by ? statValue(ch, id) >= m.max : !pastHuman && ch.stats[id].base >= m.max;
  }
  // The highest Base score the Stats step can set: under a trait's cap, that cap less what already counts toward it
  // (Focus and bonus points, boosts), exactly where statAtCap stops the +. With no trait it's the human maximum, and a
  // Focus point may carry the value past it.
  function statBaseTop(ch, id){
    const m = statMax(ch, id);
    return m.by ? Math.max(D().statRules.base, m.max - (statValue(ch, id) - ch.stats[id].base)) : m.max;
  }
  // What a stat tops out at with no trait in the way, for the Stats step's words about Focus and bonus points.
  const humanMax = () => statMax(null, (D().stats[0]||{}).id).max;
  // Basic Stats past the cap a trait set. Only creation has one to be past (Ken, PQ2); the engine reports it and
  // never lowers the stat or refunds a point (PQ5).
  function statOverCaps(ch){
    const out = [];
    if (!isPlainObj(ch) || !isPlainObj(ch.stats) || (ch.creation && ch.creation.locked===true)) return out;
    for (const s of D().stats){
      const m = statMax(ch, s.id);
      if (!m.by || !isPlainObj(ch.stats[s.id])) continue;
      const value = statValue(ch, s.id);
      if (!(value > m.max)) continue;
      // Where the points sit, so the player is sent to a step that can lower them: the Stats step holds the base, the
      // Archetype step a Focus or Stat Bonus point, the Character Points step a boost. The first that can clear the
      // excess alone; else the step holding the most.
      const excess = value - m.max, held = [["character-points", boostsFor(ch, "stat", s.id)], ["archetype", archStatBonus(ch, s.id)], ["stats", Math.max(0, ch.stats[s.id].base - D().statRules.base)]];
      const pick = held.find(([, n])=>n >= excess) || held.reduce((a, b)=>b[1] > a[1] ? b : a);
      const st = (D().creationFlow.steps||[]).find(x=>x.id===pick[0]);
      out.push({ stat:s.id, value, max:m.max, by:m.by, stepId:pick[0], step: st && st.short ? st.short : pick[0] });
    }
    return out;
  }
  const copyOf = (key, fallback, vars) => fillTag(((D().appCopy)||{})[key], vars) || fillTag(fallback, vars) || "";
  // What the game data no longer has, said one way (E5): the load check's lines and skillLine's warning read this. fillTag drops a
  // line whose placeholder is empty, so the name always goes in as a string, and an empty one as "?".
  const ORPHAN_LINE = "{kind} \"{name}\" isn't in the current rules. The character keeps it, and your GM says what it does now.";
  const orphanLine = (kind, name) => copyOf("orphanLine", ORPHAN_LINE, { kind, name: String(name) || "?" });
  const OVER_CAP = "{stat} is {value}, over {by}'s max of {max}.";
  // "Max 3 (Dwarf)." for a stat a trait caps (the Stats step's line and canBoost's refusal), or "" when only the human maximum is in the way.
  function statMaxText(ch, id){
    const m = statMax(ch, id);
    return m.by ? copyOf("statMaxBy", "Max {max} ({by}).", m) : "";
  }
  // The CP card's line for a trait whose cap a stat is already past, or "".
  function statOverCap(ch, traitId){
    const def = advById(traitId) || disById(traitId), name = def ? txt(def.name) : "";
    const hit = name && statOverCaps(ch).find(o=>o.by===name);
    return hit ? copyOf("statMaxOver", OVER_CAP, hit) : "";
  }

  // Starting Çredits: the roll times the level's multiplier, plus what a held trait adds at the start. Each trait
  // counts once however many ranks it has (Wealthy's rank pays its Ç2,000 a month, never the Ç10,000 again).
  function startingCredits(ch){
    const made = isPlainObj(ch) && isPlainObj(ch.creation), pl = made ? powerLevel(ch) : null, sc = pl && pl.startingCredits;
    const raw = made && isPlainObj(ch.creation.rolls) ? ch.creation.rolls.credits : null;
    const roll = goodNum(raw) ? raw : null, multiplier = sc && goodNum(sc.multiplier) ? sc.multiplier : null;
    const bonus = traitGrants(ch, "startingCredits").filter(r=>goodNum(r.g.amount) && r.g.amount!==0).map(r=>({ name:r.name, amount:r.g.amount }));
    return { roll, multiplier, bonus, total: roll==null || multiplier==null ? null : roll * multiplier + bonus.reduce((s, b)=>s + b.amount, 0) };
  }

  // ── Effect tags (Decision 231) ────────────────────────────────────────────
  // What an Advantage or Disadvantage does, as short lines, read off its
  // `grants`. A computed row (one grants() applies) is written from the row's
  // own numbers through `effectTags[type]`, so the words can't drift from the
  // rule. A `rule` row is the table's: grants() skips it, and it carries its own
  // `ruleText`. With `held` ({ rank, selections }) a rule row says `heldText`
  // filled with the held rank (`{rank}`), that rank's `byRank` value (`{v}`,
  // indexed from 0 for rank 1) and the picks (`{choice}`, `{choice:<pickId>}`);
  // a placeholder with nothing to fill means the whole `ruleText`, never a
  // half-filled line. Decision 232: a held card's computed row states its total
  // (`effectTagsHeld[type]`, filled with `{total}` = perRank × the held rank), and
  // a Milestone row past the held rank isn't the character's yet, so it's left
  // off; an entry not held reads the general lines, as before. Total: bad data
  // and bad input skip the row.
  const fillTag = (tpl, vars) => {
    if (typeof tpl!=="string") return null;
    let ok = true;
    const s = tpl.replace(/\{([^{}]+)\}/g, (_, k)=>{
      const v = Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : null;
      if (v==null || v==="" || (typeof v==="number" && !Number.isFinite(v))){ ok = false; return ""; }
      return String(v);
    });
    return ok && s.trim() ? s : null;
  };
  // What the player chose on a pick, by name: a skill's or option's name, or the text typed.
  const chosenNames = (def, pick, selections) => {
    if (!isPlainObj(pick) || !isPlainObj(selections)) return "";
    const raw = selections[pick.id];
    if (pick.type==="text") return typeof raw==="string" ? raw.trim() : "";
    if (!Array.isArray(raw)) return "";
    let opts = [];
    try { opts = pickOptions(pick, def); } catch (e) { opts = []; }
    return raw.filter(v=>typeof v==="string" && v!=="").map(v=>{ const o = opts.find(x=>x.id===v); return txt(o ? o.name : v); }).filter(Boolean).join(", ");
  };
  // ── A trait on a Skill's check (Decision 233) ──────────────────────────────
  // Six computed `grants` types, each naming its Skills (`skills`) or a pick (`skillsFromPick`, the picks cut to the
  // rank, so a row never names a Skill the picker lacks). A row with `whenText` is a MARK, never a number. A bad row
  // (a number that isn't one, a die that isn't a die, a face off the die, a Skill the data lacks) is skipped, never thrown.
  const TRAIT_TYPES = ["checkMod","kicker","takeX","failOn","explodeOn","visibility"];
  const KICKER_DIE = /^\d*d(?:4|6|8|10|12)$/;
  // The light a `visibility` row's `on` can name, and the template that says it.
  const VIS_TEXT = { attacks:"visibilityAttacks", awareness:"visibilityAwareness" };
  const WHEN_KEY = { checkMod:"checkModWhen", takeX:"takeXWhen", failOn:"failOnWhen" };
  const signedMinus = n => (n<0 ? "−" : "+") + Math.abs(n);
  const joinList = (items, last) => items.length<2 ? items.join("") : items.slice(0,-1).join(", ") + " " + last + " " + items[items.length-1];
  // undefined: unconditional; text: a "when"; false: a bad row.
  const whenOf = g => g.whenText==null ? undefined : (typeof g.whenText==="string" && g.whenText.trim() ? g.whenText.trim() : false);
  const goodAmount = g => typeof g.amount==="number" && Number.isFinite(g.amount) && g.amount!==0;
  const goodX = g => typeof g.x==="number" && Number.isFinite(g.x) && g.x>0;
  const goodFaces = g => Array.isArray(g.faces) && g.faces.length>0 && g.faces.every(f=>Number.isInteger(f) && f>=1 && f<=10);
  const goodDie = g => typeof g.die==="string" && KICKER_DIE.test(g.die);
  const cutPick = (pick, rank, list) => {
    const per = pick.count==null ? 1 : pick.count, need = pick.perRank ? per*rank : per;
    return list.slice(0, Math.max(0, need)).filter(v=>typeof v==="string" && v);
  };
  // The levels a `visibility` row ignores: "Dim or Dark", and "Dim −1 and Dark −3" with the attack penalties.
  function visLevels(g){
    const table = Array.isArray(D().visibility) ? D().visibility.filter(isPlainObj) : [];
    const rows = (Array.isArray(g.ignore) ? g.ignore : []).map(id=>typeof id==="string" ? table.find(v=>v.id===id) : null).filter(Boolean);
    if (!rows.length) return null;
    return { names: joinList(rows.map(r=>txt(r.name)).filter(Boolean), "or"),
             levels: joinList(rows.map(r=>txt(r.name) + (Number.isFinite(r.attack) && r.attack ? " " + signedMinus(r.attack) : "")), "and") };
  }
  const visOn = g => (Array.isArray(g.on) ? g.on : []).filter(t=>typeof t==="string" && Object.prototype.hasOwnProperty.call(VIS_TEXT, t));
  // The Skills a card names on a tag: the row's own, or the picks held (cut to the rank), else "the Skill you choose".
  function tagSkillNames(def, g, h, T){
    const name = id => { const s = typeof id==="string" ? skillById(id) : null; return s ? txt(s.name) : ""; };
    if (Array.isArray(g.skills)){ const n = g.skills.map(name).filter(Boolean); return n.length ? n.join(", ") : null; }
    if (typeof g.skillsFromPick!=="string") return null;
    const pick = (Array.isArray(def.picks) ? def.picks : []).find(p=>isPlainObj(p) && p.id===g.skillsFromPick && p.type==="skill");
    if (!pick) return null;
    const rank = h ? Math.floor(Number(h.rank)) : NaN, sel = h && isPlainObj(h.selections) ? h.selections[pick.id] : null;
    const n = rank>=1 && Array.isArray(sel) ? cutPick(pick, rank, sel).map(name).filter(Boolean) : [];
    return n.length ? n.join(", ") : (typeof T.pickedSkill==="string" && T.pickedSkill ? T.pickedSkill : null);
  }
  function traitTags(def, g, h, T){
    const when = whenOf(g);
    if (when===false) return [];
    const tpl = type => T[when ? WHEN_KEY[type] : type];
    const skills = g.type==="visibility" ? null : tagSkillNames(def, g, h, T);
    let text = null;
    if (g.type==="visibility"){
      const v = visLevels(g);
      return v ? visOn(g).map(t=>fillTag(T[VIS_TEXT[t]], v)).filter(Boolean) : [];
    }
    if (!skills) return [];
    if (g.type==="checkMod" && goodAmount(g)) text = fillTag(tpl("checkMod"), { amount: signedMinus(g.amount), skills, whenText: when });
    else if (g.type==="kicker" && goodDie(g) && !when) text = fillTag(tpl("kicker"), { die: g.die, skills });
    else if (g.type==="takeX" && goodX(g)) text = fillTag(tpl("takeX"), { x: g.x, skills, whenText: when });
    else if (g.type==="failOn" && goodFaces(g)) text = fillTag(tpl("failOn"), { faces: joinList(g.faces.map(String), "or"), skills, whenText: when });
    else if (g.type==="explodeOn" && goodFaces(g) && !when) text = fillTag(tpl("explodeOn"), { faces: joinList(g.faces.map(String), "or"), skills });
    return text ? [text] : [];
  }
  function effectTagsFor(kind, id, held){
    const out = [];
    const def = kind==="advantage" ? advById(id) : kind==="disadvantage" ? disById(id) : null;
    if (!isPlainObj(def)) return out;
    const tags = D().effectTags, heldTags = D().effectTagsHeld;
    const T = isPlainObj(tags) ? tags : {}, TH = isPlainObj(heldTags) ? heldTags : {};
    const h = isPlainObj(held) ? held : null;
    const rank = h ? Math.floor(Number(h.rank)) : NaN;
    for (const g of Array.isArray(def.grants) ? def.grants : []){
      if (!isPlainObj(g)) continue;
      if (g.type==="rule"){
        if (typeof g.ruleText!=="string" || !g.ruleText.trim()) continue;
        let text = null;
        if (h && rank>=1 && typeof g.heldText==="string"){
          const vars = { rank };
          if (Array.isArray(g.byRank) && rank<=g.byRank.length && (typeof g.byRank[rank-1]==="string" || typeof g.byRank[rank-1]==="number")) vars.v = g.byRank[rank-1];
          const picks = Array.isArray(def.picks) ? def.picks.filter(isPlainObj) : [];
          picks.forEach((p, i)=>{ const names = chosenNames(def, p, h.selections); if (typeof p.id==="string") vars["choice:"+p.id] = names; if (!i) vars.choice = names; });
          text = fillTag(g.heldText, vars);
        }
        out.push({ computed:false, text: text || g.ruleText });
        continue;
      }
      // Decision 354: Cyber-Prophetical is computed (chromeSan reads it), so its chip is too.
      if (g.type==="chromeSanFree"){ if (typeof T.chromeSanFree==="string" && T.chromeSanFree) out.push({ computed:true, text:T.chromeSanFree }); continue; }
      // Decision 356: Cyber Psion is computed too (chromeUpkeep reads it).
      if (g.type==="chromeUpkeepFree"){ if (typeof T.chromeUpkeepFree==="string" && T.chromeUpkeepFree) out.push({ computed:true, text:T.chromeUpkeepFree }); continue; }
      // Decision 233: a trait on a Skill's check, written from the row's own numbers.
      if (TRAIT_TYPES.includes(g.type)){
        for (const t of traitTags(def, g, h, T)) out.push({ computed:true, text:t });
        continue;
      }
      let vars = null, text = null;
      if (g.type==="skillPoints" || g.type==="hpPerLevel" || g.type==="naturalArmor"){
        vars = { perRank: g.perRank };
        // A held card says its total; with nothing to total, the general line.
        if (h && rank>=1) text = fillTag(TH[g.type], { perRank: g.perRank, total: Number(g.perRank) * rank });
      }
      else if (g.type==="luckCost"){
        const sa = ((D().resources||{}).luck||{}).spend;
        const s = (Array.isArray(sa) ? sa : []).find(x=>isPlainObj(x) && x.id===g.spendId);
        if (s) vars = { action: s.action, cost: Math.max(0, (Number(s.cost)||0) + (Number(g.delta)||0)) };
      }
      else if (g.type==="milestone" && (g.kind==="minor" || g.kind==="major")){
        // A held card lists the Milestones its rank has; the rest aren't its own yet.
        if (h && rank>=1 && (g.atRank==null ? 1 : Number(g.atRank)) > rank) continue;
        vars = { kind: g.kind==="minor" ? "Minor" : "Major", atRank: g.atRank==null ? 1 : g.atRank };
      }
      // Only the "once you're hurt" kind is computed (Decision 213).
      else if (g.type==="painLevel" && g.onlyIfHurt===true) vars = { amount: g.amount };
      // Decision 236: the traits that answer Pain, rest and a hit. A held card states its total where there is one.
      else if (g.type==="painLevel" && g.onlyIfHurt===false && goodNum(g.amount) && g.amount>0) text = fillTag(T.painLevelAlways, { amount: g.amount });
      else if (g.type==="painIgnore" && goodNum(g.perRank) && g.perRank>0){
        if (h && rank>=1){ const total = g.perRank * rank; text = fillTag(total===1 ? TH.painIgnoreOne : TH.painIgnoreMany, { total }); }
        if (!text) text = fillTag(T.painIgnore, { perRank: g.perRank });
      }
      else if (g.type==="healTimes" && Array.isArray(g.byRank) && g.byRank.length && g.byRank.every(x=>goodNum(x) && x>1)){
        if (h && rank>=1 && rank<=g.byRank.length) text = fillTag(TH.healTimes, { v: g.byRank[rank-1] });
        if (!text) text = fillTag(T.healTimes, { ranks: joinList(g.byRank.map((x, i)=>i ? `×${x} (${i+1})` : `×${x} (rank 1)`), "or") });
      }
      else if (g.type==="meleeTaken" && goodNum(g.minus) && g.minus>0) vars = { minus: g.minus }, text = fillTag(T.meleeTakenMinus, vars);
      else if (g.type==="meleeTaken" && g.halve===true) text = fillTag(T.meleeTakenHalve, { floor: goodNum(g.floor) ? Math.max(0, Math.floor(g.floor)) : 1 });
      else if (g.type==="headBonus" && g.ignore===true) text = fillTag(T.headBonus, {});
      // Decision 235: a cut or bonus to a derived stat, a cap on a Basic Stat, Çredits at the start. A held card
      // states the total for its rank (a flat amount is its own total).
      else if (g.type==="derivedMod" && (D().derived||[]).some(d=>d.id===g.stat) && (goodNum(g.amount) || goodNum(g.perRank))){
        const flat = goodNum(g.amount), n = flat ? g.amount : g.perRank;
        if (n!==0){
          if (h && rank>=1) text = fillTag(TH.derivedMod, { stat: g.stat, total: signedMinus(flat ? n : n * rank) });
          if (!text) text = fillTag(flat ? T.derivedMod : T.derivedModPerRank, { stat: g.stat, amount: signedMinus(n) });
        }
      }
      else if (g.type==="statMax" && D().stats.some(s=>s.id===g.stat) && Number.isInteger(g.max) && g.max>=1) vars = { stat: g.stat, max: g.max };
      else if (g.type==="startingCredits" && goodNum(g.amount) && g.amount!==0) vars = { amount: String(Math.abs(g.amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") };
      // Decision 296: a start for CRANK rep. A held card says its own figure (capped at maxRank); the general line says them all.
      else if (g.type==="crankStart" && ((Array.isArray(g.byRank) && g.byRank.length && g.byRank.every(goodNum)) || (goodNum(g.perRank) && g.perRank!==0))){
        const byRank = Array.isArray(g.byRank);
        if (h && rank>=1){ const top = Number.isInteger(def.maxRank) && def.maxRank>=1 ? def.maxRank : rank, r = Math.min(rank, top), v = byRank ? g.byRank[r-1] : g.perRank * r;
          if (goodNum(v)) text = fillTag(TH.crankStart, { v: v<0 ? "−" + Math.abs(v) : String(v) }); }
        if (!text) text = byRank ? fillTag(T.crankStart, { ranks: joinList(g.byRank.map(String), "or") }) : fillTag(T.crankStartPerRank, { amount: signedMinus(g.perRank) });
      }
      if (!text) text = vars && fillTag(T[g.type], vars);
      if (text) out.push({ computed:true, text });
    }
    if (def.creationOnly===true){
      const text = fillTag(T.creationOnly, {});
      if (text) out.push({ computed:false, text });
    }
    return out;
  }

  // ── Major Milestones: the lookup and the offer (Decisions 199, 217) ───────
  // Two jobs, kept apart. The LOOKUP is every Major a taken id could name: the
  // shared list, the archetype's own, and any the character had written in.
  // Everything that reads a taken Major (grants, prerequisites, the journal)
  // goes through it, so a saved file's Major keeps its name and its effect.
  // The OFFER is what Progression lets a character take (majorOffered).
  const majorOwnList = ch => {
    const a = ch && ch.identity && archetype(ch), g = a && a.growth;
    return g && Array.isArray(g.majorMilestones) ? g.majorMilestones.filter(m=>m && typeof m==="object" && typeof m.id==="string") : [];
  };
  // Decision 217: the shared list is offered where the archetype's
  // `growth.majorMilestones` says "general" (a string, not a list). A
  // character with no archetype yet is offered it, as before one is chosen.
  const majorGeneralOffered = ch => {
    const a = ch && ch.identity && archetype(ch);
    if (!a) return true;
    return !!a.growth && a.growth.majorMilestones==="general";
  };
  // The Majors the character wrote in (Decision 217): text only, read from the
  // character, never from the data. Nothing here computes anything from them.
  const customMajors = ch => ((((ch||{}).progression||{}).milestones||{}).major || [])
    .filter(m=>m && m.custom===true && typeof m.id==="string")
    .map(m=>({ id:m.id, name:txt(m.name), benefit:txt(m.benefit), custom:true }));
  function majorPool(ch){
    return (D().milestones.majorGeneral||[]).concat(majorOwnList(ch), customMajors(ch));
  }
  const majorById = (ch, id) => majorPool(ch).find(m=>m.id===id) || null;
  const majorTakenIds = ch => ((((ch||{}).progression||{}).milestones||{}).major || [])
    .filter(m=>m && typeof m.id==="string").map(m=>m.id);
  // The Majors this archetype's list names, Origin or not.
  const majorListed = ch => (majorGeneralOffered(ch) ? (D().milestones.majorGeneral||[]) : []).concat(majorOwnList(ch));
  // What Progression offers: the archetype's list without the Majors only
  // another Origin can take. Before an Origin is chosen, all of them show.
  function majorOffered(ch){
    const mine = specializationIds(ch);
    return majorListed(ch).filter(m=>{
      const only = m.prerequisites && Array.isArray(m.prerequisites.specialization) ? m.prerequisites.specialization : null;
      return !only || !mine.length || only.some(id=>mine.includes(id));
    });
  }
  // A held Major's `form` grants, merged: what they change on a form
  // (Decision 199). `by` names the Majors, for the sheet to say why.
  function formGrants(ch){
    const out = { withering:null, weaponTags:[], barsPenalty:null, regenerates:null, regenBy:null, ends:[], by:[] };
    for (const id of new Set(majorTakenIds(ch))){
      const m = majorById(ch, id);
      const gs = ((m && Array.isArray(m.grants)) ? m.grants : []).filter(g=>g && g.type==="form");
      if (!gs.length) continue;
      out.by.push({ name: txt(m.name), text: txt(m.benefit) });
      for (const g of gs){
        if (g.withering===false) out.withering = false;
        if (Array.isArray(g.weaponTags)) out.weaponTags.push(...g.weaponTags.filter(t=>typeof t==="string"));
        if (Number.isFinite(Number(g.barsPenalty)) && g.barsPenalty!=null) out.barsPenalty = Number(g.barsPenalty);
        // Decision 268: the highest number wins (it replaces the form's own, it doesn't add to it), and the Conditions that
        // shifting in ends. A string for a number, or an id that is no Condition, counts as nothing.
        if (typeof g.regenerates==="number" && Number.isFinite(g.regenerates) && g.regenerates>=0 && (out.regenerates==null || g.regenerates>out.regenerates)){
          out.regenerates = g.regenerates; out.regenBy = txt(m.name);
        }
        if (Array.isArray(g.ends)) out.ends.push(...g.ends.filter(c=>typeof c==="string" && conditionById(c)));
      }
    }
    out.weaponTags = [...new Set(out.weaponTags)];
    out.ends = [...new Set(out.ends)];
    return out;
  }

  // W31: how a character's TAG reads. The number itself never changes
  // (Decision 133); an Advantage or Disadvantage held with `tagReads` (Ghost
  // TAG) names what the TAG is and what hovering it says. W41: a TAGless
  // character's reads as the data's `tag.tagless`. A counterfeit is what a
  // scanner sees, so a Ghost TAG's label wins, and its text says both.
  // Null when nothing changes how it reads.
  function tagReading(ch){
    const T = (D().tag||{}).tagless;
    const off = !!(ch && ch.identity && ch.identity.tagless===true) && !!T && typeof T.label==="string"
      ? { label:T.label, text: typeof T.text==="string" ? T.text : "", tagless:true } : null;
    for (const [list, lookup] of [[ch && ch.advantages, advById], [ch && ch.disadvantages, disById]])
      for (const e of Array.isArray(list) ? list : []){
        const def = e && Number(e.rank)>0 && lookup(e.id), r = def && def.tagReads;
        if (r && typeof r==="object" && typeof r.label==="string"){
          const text = typeof r.text==="string" ? r.text : "";
          return { label:r.label, text: off ? `${text} ${off.text}`.trim() : text, tagless: !!off, counterfeit:true };
        }
      }
    return off;
  }
  // Decision 155: the number as it reads. A TAGless character's drops the
  // TAG- (it was only ever the prefix); a counterfeit is a TAG, so a Ghost
  // TAG keeps it. The stored number never changes (Decision 133). "" when
  // the character has none.
  function tagNumber(ch){
    const id = ch && ch.meta && isIntakeId(ch.meta.id) ? ch.meta.id : "";
    const r = id && tagReading(ch);
    return r && r.tagless && !r.counterfeit ? id.replace(/^TAG-/, "") : id;
  }

  // Decision 320 (Z1): the bars under a character's name are a real Code 128 (subset B) of the TAG's
  // twelve characters. The table is the standard's: each of the 106 symbols is six runs (bar, space,
  // bar, space, bar, space) of 11 units; the stop is seven, 13. It lives here and nowhere else.
  const CODE128 = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"];
  // The runs, alternating bar and space and starting with a bar, or null (never a throw) for anything
  // that isn't a non-empty string of codes 32-126.
  function code128Runs(text){
    if (typeof text!=="string" || !text) return null;
    const vals = [104]; let sum = 104;
    for (let i=0;i<text.length;i++){
      const v = text.charCodeAt(i) - 32;
      if (v<0 || v>94) return null;
      vals.push(v); sum += v*(i+1);
    }
    vals.push(sum % 103, 106);
    const out = [];
    for (const v of vals) for (const d of CODE128[v]) out.push(+d);
    return out;
  }
  // The TAG's barcode: its twelve characters, the runs, and the units across. null unless the id is a TAG.
  function tagBars(id){
    if (!isIntakeId(id)) return null;
    const text = id.replace(/^TAG-/, "").replace(/-/g, ""), runs = code128Runs(text);
    return runs ? { text, runs, modules: runs.reduce((a,b)=>a+b, 0) } : null;
  }

  // Final stat value = creation base + archetype bonus + CP boosts + IPE + adjustments
  function statValue(ch, id){
    return ch.stats[id].base + archStatBonus(ch,id)
         + boostsFor(ch,"stat",id) + ch.stats[id].ipe + adjFor(ch,id);
  }
  // The stats as stored: what prices, caps, prerequisites, SAN and starting spells read (Decisions 195, 363), so a shift never
  // moves an IP price. TOL and WILL read derivedStats.
  function baseStatTable(ch){
    const out = {};
    for (const s of D().stats){
      const v = statValue(ch, s.id);
      out[s.id] = { value:v, mod:statMod(v) };
    }
    return out;
  }
  // The stats as played: the stored values plus whatever the form the
  // character is in adds (Werewolf form's +2 REF, +2 MOB, +4 BOD) and whatever the chrome that is working adds (Decision 350).
  // Skills, Health Levels and weapon damage read this. `form` is what the form added, `chrome` what the chrome did.
  function statTable(ch){
    const out = baseStatTable(ch), lift = (formState(ch)||{}).stats || {}, cl = chromeLift(ch);
    for (const id of new Set([...Object.keys(lift), ...Object.keys(cl)])) if (out[id]){
      const v = out[id].value + (lift[id]||0) + (cl[id]||0), o = { value:v, mod:statMod(v) };
      if (id in lift) o.form = lift[id];
      if (cl[id]) o.chrome = cl[id];
      out[id] = o;
    }
    return out;
  }

  // What a sum-type derived stat adds up (Decision 363): the stored stats plus what working chrome adds, never a form's lift
  // (195). Total: a character that can't be read gives an empty table.
  function derivedStats(ch){
    let out;
    try { out = baseStatTable(ch); } catch (e) { return {}; }
    const cl = chromeLift(ch);
    for (const id of Object.keys(cl)) if (out[id]){
      const v = out[id].value + cl[id];
      out[id] = { value:v, mod:statMod(v), chrome:cl[id] };
    }
    return out;
  }

  // ── A form (Decision 195) ─────────────────────────────────────────────
  // A toggle panel's options are names, or objects whose `name` is what the
  // character stores in panelData. An option can carry what being in it does:
  // `stats` ({ stat, plus }), `naturalWeapons`, `bars` (a stat whose skills
  // are out of reach), `costFrom` (a key on the chosen specialization naming
  // what entering it costs) and `endsAtWithering` (the share of Health that
  // Withering takes to end it). Nothing names an archetype.
  const toggleOptions = p => (Array.isArray(p && p.options) ? p.options : [])
    .map(o => typeof o==="string" ? { name:o } : (o && typeof o==="object" && typeof o.name==="string") ? o : null)
    .filter(Boolean);
  const toggleCurrent = (ch, p) => {
    const opts = toggleOptions(p), pd = ch && ch.panelData && typeof ch.panelData==="object" ? ch.panelData : {};
    return opts.find(o=>o.name===pd[p.id]) || opts[0] || null;
  };
  // ── Natural attacks (Decision 290) ──
  // A weapon line is natural when its data names a `kind` the rules list (weaponRules.naturalAttacks.kinds). The key a row sits
  // in (`naturalWeapons`) isn't the rule: the Ancient Weapon is in it and is carried. An unknown kind reads as not natural.
  const naturalRules = () => { const r = (D().weaponRules||{}).naturalAttacks; return isPlainObj(r) ? r : null; };
  const naturalKind = k => { const R = naturalRules(); return typeof k==="string" && R && Array.isArray(R.kinds) && R.kinds.some(x=>isPlainObj(x) && x.id===k) ? k : null; };
  // The line's Skill. A natural line rolls the highest of the rules' `skills`, its own winning a tie (Decision 290, LQ35).
  function naturalSkill(ch, ownId, kind){
    let best = skillById(ownId) ? skillLine(ch, ownId) : null;
    const R = naturalRules();
    if (!kind || !R || !Array.isArray(R.skills)) return best;
    for (const id of R.skills){
      if (id===ownId || typeof id!=="string" || !skillById(id)) continue;
      const sl = skillLine(ch, id);
      if (!best || sl.checkBonus > best.checkBonus) best = sl;
    }
    return best;
  }
  const hasForm = o => !!o && ["stats","naturalWeapons","bars"].some(k=>o[k]!=null);
  // The form the character is in, or null when none of its toggles is on an
  // option that does anything. Stored nowhere but the toggle (constraint 7).
  function formState(ch){
    for (const p of archPanels(ch)){
      if (p.type!=="toggle") continue;
      const o = toggleCurrent(ch, p);
      if (!hasForm(o)) continue;
      const stats = {};
      for (const s of Array.isArray(o.stats) ? o.stats : []){
        const id = s && normStat(s.stat), n = Number(s && s.plus);
        if (id && Number.isFinite(n)) stats[id] = (stats[id]||0) + n;
      }
      const fg = formGrants(ch);
      // Decision 268: what the form restores at Turn Reset. A Major's number replaces the option's when higher (Bone and
      // Sinew's 2 is 2, not 1 + 2). The name is the baseline trait's; the option's own when the trait is missing.
      let regen = null;
      const rg = isPlainObj(o.regenerates) ? o.regenerates : null, rgHl = rg && typeof rg.hl==="number" && Number.isFinite(rg.hl) && rg.hl>=0 ? rg.hl : null;
      if (rgHl!=null){
        const a = archetype(ch), tr = (a && Array.isArray(a.baselineTraits) ? a.baselineTraits : []).find(x=>isPlainObj(x) && x.id===rg.trait);
        const raised = fg.regenerates!=null && fg.regenerates>rgHl;
        regen = { hl: raised ? fg.regenerates : rgHl, name: tr && txt(tr.name) ? txt(tr.name) : txt(o.name), by: raised ? fg.regenBy : null,
                  id: typeof rg.trait==="string" && rg.trait ? rg.trait : p.id, note: o.flagged===true ? txt(o.playerNote) : "" };
      }
      const bars = o.bars && normStat(o.bars.stat) ? { stat:normStat(o.bars.stat), name:txt(o.bars.name), penalty:fg.barsPenalty } : null;
      return { panelId:p.id, name:o.name, stats, bars, weaponTags:fg.weaponTags, changedBy:fg.by,
               naturalWeapons: (Array.isArray(o.naturalWeapons) ? o.naturalWeapons : []).filter(isPlainObj),
               endsAtWithering: Number(o.endsAtWithering) || null, summary:txt(o.summaryText), endsText:txt(o.endsText), regen };
    }
    return null;
  }
  // The form as the sheet shows it: its natural weapons computed like any
  // weapon (the attack is the skill's, the damage BOD+n), and whether the
  // Withering taken has ended it. The engine says so; it never shifts back.
  function formView(ch){
    const f = formState(ch);
    if (!f) return null;
    const weapons = f.naturalWeapons.map(w=>{
      const d = weaponDamage(ch, w.damage), kind = naturalKind(w.kind), skill = naturalSkill(ch, w.skill, kind);
      return { name:txt(w.name), kind, skill: skill ? skill.def.name : "", skillId: skill ? skill.def.id : null, attack: skill ? skill.checkBonus : null,
               damage:d.value, damageFormula:d.formula, damageType: txt(w.damageType) || null, tags:f.weaponTags };
    });
    const hs = hlState(ch), withering = nonNegInt((ch.trackers||{}).witheringDamage);
    const ended = !!f.endsAtWithering && hs.total>0 && withering >= hs.total * f.endsAtWithering;
    return Object.assign({}, f, { weapons, ended });
  }
  // Switching a toggle. Entering an option whose `costFrom` the chosen
  // specialization answers (a Forge Fang's `shiftCost`) takes that cost:
  // `hl` Health Levels of damage, at the Health Level the character has now,
  // in the damage category named, so Withering is recorded as Withering. The
  // caller's commit() makes it one Undo. Leaving costs nothing.
  // What entering one option costs this character: null when free. An HL is
  // priced in the form being entered, so the track shows exactly the Health
  // Levels spent while it's on (a Forge Fang at BOD 12 shifted spends 7 HP).
  function toggleCost(ch, p, o){
    const c = o && o.costFrom && specializationChosen(ch).map(s=>s[o.costFrom]).find(isPlainObj);
    if (!c || !(nonNegInt(c.hl) > 0)) return null;
    const cat = formGrants(ch).withering===false && hasForm(o) ? damageCategoryById("regular") : damageCategoryById(c.category);
    const pd = Object.assign({}, isPlainObj(ch.panelData) ? ch.panelData : {}, { [p.id]: o.name });
    const hpPer = health(Object.assign({}, ch, { panelData: pd })).hpPer;
    return { hl:nonNegInt(c.hl), hp:nonNegInt(c.hl) * hpPer, withering: !!(cat && cat.recordsWithering), category: cat ? cat.name : "" };
  }
  function setToggle(ch, panelId, name){
    const p = archPanels(ch).find(x=>x.id===panelId && x.type==="toggle");
    if (!p) return { ok:false, why:"That isn't on this sheet." };
    const o = toggleOptions(p).find(x=>x.name===name);
    if (!o) return { ok:false, why:"That isn't one of its options." };
    const was = toggleCurrent(ch, p), wasRunning = runningPowers(ch).map(r=>r.id);
    if (!ch.panelData || typeof ch.panelData!=="object") ch.panelData = {};
    const cost = was && was.name===o.name ? null : toggleCost(ch, p, o);
    if (cost){
      const t = ch.trackers;
      t.damage = nonNegInt(t.damage) + cost.hp;
      if (cost.withering) t.witheringDamage = nonNegInt(t.witheringDamage) + cost.hp;
    }
    ch.panelData[p.id] = o.name;
    // Decision 268: shifting into a form from one that isn't ends the Conditions the held Majors name (Bone and Sinew's
    // Maimed), on every body part, in this press. Shifting back ends nothing. Highest index first, so none shifts under another.
    const ended = [];
    if (hasForm(o) && !hasForm(was)){
      const ids = formGrants(ch).ends, list = isPlainObj(ch.trackers) && Array.isArray(ch.trackers.conditions) ? ch.trackers.conditions : [];
      list.map((e,i)=>({ e, i })).filter(x=>x.e && ids.includes(x.e.id)).reverse().forEach(({ e, i })=>{
        const def = conditionById(e.id), loc = locationById(e.location);
        ended.unshift({ id:e.id, name:def.name, location: loc ? loc.name : "", label: def.name + (loc ? ` (${loc.name})` : "") });
        removeCondition(ch, i);
      });
    }
    // Decision 266: leaving the form a power runs in stops it, in the same press (and the same undo).
    return { ok:true, cost, ended, stopped: stopRunningOutsideForm(ch, p.id, o.name, wasRunning, !!was && was.name===o.name) };
  }
  // A toggle panel as the sheet draws it: each option, which is on, and
  // what pressing an option that isn't would cost.
  function toggleView(ch, p){
    const cur = toggleCurrent(ch, p);
    // `effectText` is what being in an option means when nothing computes it
    // (a Draugur's broken Code, Decision 200): Main shows it while it's on.
    return toggleOptions(p).map(o=>({ name:o.name, on: !!cur && cur.name===o.name, does: hasForm(o), text: txt(o.effectText),
      cost: cur && cur.name===o.name ? null : toggleCost(ch, p, o) }));
  }

  // Scaling row for the chosen archetype at the chosen power level
  function scalingRow(ch){
    const a = archetype(ch), pl = powerLevel(ch);
    if (!a || !pl || !a.campaignPowerScaling || !a.campaignPowerScaling.byPowerLevel) return null;
    return a.campaignPowerScaling.byPowerLevel[pl.id] || null;
  }

  // A data path names a number another table holds (Decisions 79, 135):
  // "campaignPowerScaling.<key>" reads the current power level's scaling row,
  // "powerLevel.<key>" the power level, anything else the archetype itself.
  // Null when it can't resolve to a number: the caller decides what that means.
  function dataPath(ch, path){
    const keys = String(path).split(".");
    let node;
    if (keys[0]==="campaignPowerScaling"){ node = scalingRow(ch); keys.shift(); }
    else if (keys[0]==="powerLevel"){ node = powerLevel(ch); keys.shift(); }
    else node = archetype(ch);
    for (const k of keys){ if (node==null) break; node = node[k]; }
    return typeof node==="number" && isFinite(node) ? node : null;
  }

  // A formula the data states as numbers, never as text (Decision 135):
  // { stat, times, plus } is stat × times + plus. SAN is EMP × 10 and a
  // Werewolf's starting SFR is WILL × 3 + 5; the text is written from the same
  // numbers, so it can't say something the engine doesn't do.
  const isFormula = f => !!f && typeof f==="object" && typeof f.stat==="string" && typeof f.times==="number";
  const formulaValue = (f, input) => typeof input==="number" ? input * f.times + (Number(f.plus)||0) : null;
  const formulaText = f => isFormula(f) ? `${f.stat} × ${f.times}${f.plus ? ` + ${f.plus}` : ""}` : "";

  // TOL and WILL add the synergy bonuses of the stats as working chrome leaves them (Decision 363); SAN reads the stored stat, and
  // neither reads a form's lift: the book's shift enhances skills, speed and Health Levels, not WILL or TOL (Decision 195).
  // `derived` is derivedCore (the stats' formulas, then a held trait's parts with their modFloor) less chrome's cut (Decision 354).
  // `stored: true` leaves chrome's stat bonus out; only startingSpells asks for it.
  function derivedCore(ch, opts){
    const t = baseStatTable(ch), lifted = opts && opts.stored===true ? t : derivedStats(ch), out = {};
    for (const d of D().derived){
      if (d.type === "sumOfModifiers"){
        let v = d.base + d.inputs.reduce((s,id)=>s + lifted[id].mod, 0);
        if (d.floor != null) v = Math.max(d.floor, v);
        out[d.id] = v;
      } else if (d.type === "percent"){
        if (!isFormula(d.formula) || !t[d.formula.stat]) continue;
        let v = formulaValue(d.formula, t[d.formula.stat].value);
        if (d.floor != null) v = Math.max(d.floor, v);
        if (d.cap   != null) v = Math.min(d.cap, v);
        out[d.id] = v;
      }
    }
    // Structured archetype scaling: Arcanist TOL bonus applies on top
    const row = scalingRow(ch);
    if (row && typeof row.tolBonus === "number") out.TOL += row.tolBonus;
    // A held trait's cut or bonus (Decision 235) comes after the stat's own floor and cap, and before the manual
    // adjustments, which still read last. `modFloor` is the lowest a stat can be cut to (max SAN is never 0).
    for (const d of D().derived){
      const parts = typeof out[d.id]==="number" ? traitParts(ch, d.id) : [];
      if (!parts.length) continue;
      const v = out[d.id] + parts.reduce((n, p)=>n + p.amount, 0);
      out[d.id] = typeof d.modFloor==="number" ? Math.max(d.modFloor, v) : v;
    }
    return out;
  }
  function derived(ch, opts){
    const out = derivedCore(ch, opts);
    // Decision 354: installed chrome lowers Max SAN after a trait's cut, and never takes it under the row's modFloor (Decision 331).
    // chromeSan reads the same derivedCore, so what it says it cut is what is cut here.
    if (typeof out.SAN==="number") out.SAN -= chromeSan(ch).cut;
    // Manual adjustments (flat, post-compute)
    out.TOL += adjFor(ch,"TOL"); out.WILL += adjFor(ch,"WILL"); out.SAN += adjFor(ch,"SAN");
    // 0300: SAN "never drops below 10%", and Ken ruled it holds for an adjustment too (O1, OQ6): the row's own floor,
    // read again after the last thing that moves it. No other derived stat is touched.
    const sanRow = D().derived.find(d=>d.id==="SAN");
    if (sanRow && typeof sanRow.floor==="number" && typeof out.SAN==="number") out.SAN = Math.max(sanRow.floor, out.SAN);
    // Aberrations the character has (Decision 110) move a derived stat after
    // its own floor: Drained takes max TOL below 1, never below adjustFloor.
    // Never lifts a value already under that floor from something else.
    const ab = aberrationState(ch).adjust, abFloor = (D().aberrationRules||{}).adjustFloor;
    for (const k of Object.keys(ab)) if (typeof out[k]==="number" && ab[k]){
      const v = out[k] + ab[k];
      out[k] = typeof abFloor==="number" ? Math.max(Math.min(out[k], abFloor), v) : v;
    }
    return out;
  }

  function health(ch){
    const hl = D().resources.healthLevels;
    const bod = statTable(ch).BOD.value;   // a form's BOD counts (Decision 195)
    const levels = Math.min(bod, hl.maxLevels);
    const hpPer  = hl.hpPerLevel + Math.max(0, bod - hl.maxLevels) // BOD>10 rule
                 + grants(ch).hpPerLevel;                          // Hard to Kill
    return { levels, hpPer, total: levels*hpPer + adjFor(ch,"HP") };
  }

  // Starting SFR is a formula on the scaling row. Its stat can be a derived
  // one (WILL) or a Basic Stat; one the engine can't find gives no value,
  // and the tracker then asks for its max instead of inventing one.
  function sfr(ch){
    const row = scalingRow(ch);
    // What the GM has moved by hand (Decision 312): added after the formula and the Majors, floored once after the sum.
    const h = { sfrMax:adjFor(ch,"SFR"), rou:adjFor(ch,"ROU") };
    // A pool the player sizes (a Custom archetype that ticks Uses SFR) has no scaling row
    // to read: its size is what they typed on Trackers, and it has no Rate of Use (Decision 225).
    if (!row || !row.startingSFR){
      const own = playerPool(ch);
      return own==null ? null : { value:Math.max(0, own + h.sfrMax), rou:null, formula:"", setBy:"player", byHand:h };
    }
    const f = row.startingSFR;
    const g = grants(ch), rou = typeof row.rou==="number" ? Math.max(0, row.rou + g.rou + h.rou) : row.rou;
    if (!isFormula(f)) return { value:null, rou, formula:"" };
    const d = derived(ch);
    const input = typeof d[f.stat]==="number" ? d[f.stat] : D().stats.some(s=>s.id===f.stat) ? statValue(ch, f.stat) : null;
    const v = formulaValue(f, input);
    return { value: v==null ? v : Math.max(0, v + g.sfrMax + h.sfrMax), rou, formula: formulaText(f), fromMilestones: { rou:g.rou, sfrMax:g.sfrMax }, byHand:h };
  }

  // ── Pools ────────────────────────────────────────────────────────────
  // "3d10" -> [3, 30], "1d4+1" -> [2, 5]; anything else has no range to check against.
  function diceRange(die){
    const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(String(die||""));
    if (!m) return null;
    const n = Number(m[1]), add = Number(m[3]||0);
    return [n + add, n*Number(m[2]) + add];
  }
  // What's wrong with an entered roll, in the Stat Point roll's words; "" when the die can make it, or has no range.
  function rollError(die, roll){
    const r = diceRange(die);
    return r && (roll < r[0] || roll > r[1]) ? `A ${die} roll is ${r[0]} to ${r[1]}. Enter what you rolled.` : "";
  }
  // Decision 150: the Stat Point pool is flat or rolled, the GM's pick.
  const statMethod = ch => ch.creation.statMethod==="rolled" ? "rolled" : "flat";
  function statPool(ch){
    const pl = powerLevel(ch);
    if (!pl) return null;
    const sp = pl.statPoints || {};
    if (statMethod(ch)==="rolled"){
      const r = sp.rolled || {}, roll = ch.creation.rolls.statPoints;
      return { method:"rolled", base:r.base, roll, rollDie:r.roll, range:diceRange(r.roll),
               total: roll==null ? null : r.base + roll };
    }
    return { method:"flat", base:sp.flat, roll:null, rollDie:null, range:null, total:sp.flat };
  }
  // What a stat at `score` cost to buy from the free base: `raiseCost` is
  // the price of raising TO each score. Past the table (an admin edit), each
  // point costs what the table's last one does. Closed form past the table,
  // so a hostile score can't make this loop.
  function statCost(score){
    const R = D().statRules, rc = R.raiseCost || {};
    const keys = Object.keys(rc).map(Number).filter(Number.isFinite);
    const top = keys.length ? Math.max(...keys) : R.base;
    const topCost = keys.length ? Number(rc[top])||0 : 1;
    const n = Number(score);
    if (!Number.isFinite(n)) return 0;
    let c = 0;
    for (let v = R.base+1; v <= Math.min(n, top); v++) c += Number(rc[v]) || 0;
    if (n > top) c += (Math.floor(n) - top) * topCost;
    return c;
  }
  const statSpent = ch => D().stats.reduce((s,st)=>s + statCost(ch.stats[st.id].base), 0);
  // What raising this stat's base by one more point costs.
  const nextStatCost = (ch, id) => statCost(ch.stats[id].base + 1) - statCost(ch.stats[id].base);
  // The lowest score whose modifier is 0 or more, read from the modifier table.
  function statFloor(){
    const R = D().statRules, m = R.modifiers || {};
    for (let v = R.base; v <= R.max; v++) if (Number(m[String(v)]) >= 0) return v;
    return R.max;
  }
  // The stats "Set all to the floor" can still raise: below the floor, and not stopped by a trait's cap (Q3). The Stats
  // button reads this for its `disabled`, so it and raiseStatsToFloor can't drift.
  function belowFloor(ch){
    const floor = statFloor();
    return D().stats.filter(s => ch.stats[s.id].base < floor && !statAtCap(ch, s.id)).map(s => s.id);
  }
  // "Set all to the floor": raise each stat below it, in stat order, one point at a time as the stepper would, while
  // the pool pays for the next point. A stat a trait caps under the floor goes to the cap and is neither raised past
  // it nor short (Decision 235: the cap binds creation).
  function raiseStatsToFloor(ch){
    const pool = statPool(ch);
    if (!pool || pool.total==null) return {ok:false, why:"Enter your Stat Point roll first."};
    const floor = statFloor(), stats = D().stats;
    if (!belowFloor(ch).length) return {ok:false, why:"Every stat is already there."};
    const targets = {};
    for (const s of stats) targets[s.id] = floor;
    const r = raiseBases(ch, targets, pool, true);
    return {ok:true, raised:r.raised.map(x=>x.id), short:r.short.filter(x=>!statAtCap(ch, x.id)).map(x=>x.id)};
  }
  // One loop for both raises (Decision 333): each stat in stat order goes up one point at a time, as the stepper
  // would, while the pool pays for the next point. `targets` is {statId: targetBase}. It writes only `base`, never
  // lowers a stat, and skips an id that isn't a stat. A point past a cap stops there (a trait's cap or the human max).
  function raiseBases(ch, targets, pool, capped){
    const raised = [], short = [];
    for (const s of D().stats){
      const to = targets[s.id];
      if (typeof to !== "number" || !Number.isFinite(to)) continue;
      const before = ch.stats[s.id].base;
      while (ch.stats[s.id].base < to && !(capped && statAtCap(ch, s.id)) && nextStatCost(ch, s.id) <= pool.total - statSpent(ch))
        ch.stats[s.id].base += 1;
      if (ch.stats[s.id].base > before) raised.push({id:s.id, from:before, to:ch.stats[s.id].base});
      if (ch.stats[s.id].base < to) short.push({id:s.id, target:to, have:ch.stats[s.id].base});
    }
    return {raised, short};
  }
  // The stat demands a chosen option leaves unmet, read the way checkPrereqs reads them (statValue: the base plus
  // the bonus, Boosts and adjustments). [{id, need, have}] in the data's order; an unknown stat id is skipped.
  function unmetStatDemands(ch, requires){
    const out = [];
    if (!requires || !isPlainObj(requires.stats)) return out;
    for (const [sid, need] of Object.entries(requires.stats)){
      const id = normStat(sid), n = Number(need);
      if (!id || !Number.isFinite(n)) continue;
      const have = statValue(ch, id);
      if (have < n) out.push({id, need:n, have, key:sid});
    }
    return out;
  }
  // Decision 333: "Raise to meet the minimums". Merges every chosen option's stat demands (the highest need per stat),
  // then raises each short stat's BASE by (need - statValue), so a Boost already bought isn't paid for twice.
  // {ok:false, why} with no pool or nothing unmet; else {ok:true, raised:[{id,from,to}], short:[{id,need,have}]}.
  function raiseStatsToRequirements(ch){
    const pool = statPool(ch);
    if (!pool || pool.total==null) return {ok:false, why:"Enter your Stat Point roll first."};
    const need = {};
    for (const o of specializationChosen(ch))
      for (const u of unmetStatDemands(ch, o.requires)) need[u.id] = Math.max(need[u.id]||0, u.need);
    const targets = {};
    for (const [id, n] of Object.entries(need)) targets[id] = ch.stats[id].base + (n - statValue(ch, id));
    if (!Object.keys(targets).length) return {ok:false, why:"Every minimum is already met."};
    const r = raiseBases(ch, targets, pool, true);
    // A stat a trait (or the human maximum) stops carries `cap`, so the words can say why it can't go up, not that the pool ran out.
    const short = [];
    for (const id of Object.keys(need)){
      const have = statValue(ch, id);
      if (have >= need[id]) continue;
      const e = {id, need:need[id], have};
      if (statAtCap(ch, id)){ const m = statMax(ch, id); e.cap = {max:m.max, by:m.by}; }
      short.push(e);
    }
    return {ok:true, raised:r.raised, short};
  }

  // Decision 150: Skill Points are the level's base plus the scores of its
  // `plusStats` (INT and REF), with no roll. The score counts the archetype's
  // bonus and CP Boosts too (Ken, 2026-09-27): a Boost bought on a later step
  // raises the pool, and the Skills step then warns of points unspent.
  function skillPool(ch){
    const pl = powerLevel(ch);
    if (!pl) return null;
    const k = pl.skillPoints || {};
    const stats = (k.plusStats||[]).filter(id=>ch.stats[id])
      .map(id=>({ id, value: ch.stats[id].base + archStatBonus(ch, id) + boostsFor(ch, "stat", id) }));
    const granted = grants(ch).skillPoints;
    return { base:k.base, stats, granted,
             total: (Number(k.base)||0) + stats.reduce((s,x)=>s + x.value, 0) + granted };
  }
  const skillSpent = ch => Object.values(ch.skills).reduce((s,k)=>s + k.rank, 0);

  // ── Character Points ─────────────────────────────────────────────────
  // Ranked Advantages cost `cost` per rank (Decision 16).
  const advSpent  = ch => ch.advantages.reduce((s,a)=>{
    if (a.source === "natural") return s;                   // Professional pool: free
    const def = advById(a.id); return s + (def ? def.cost * a.rank : 0);
  }, 0);
  const disGranted = ch => ch.disadvantages.reduce((s,d)=>{
    const def = disById(d.id); return s + (def ? def.pointsGranted * d.rank : 0);
  }, 0);
  const luckSpent = ch => ch.trackers.luck.bonus * D().resources.luck.cpCostPerPoint;
  const boostSpent = ch => ch.creation.boosts
    .filter(b=>b.targetType!=="power")
    .reduce((s,b)=>s + b.times * D().creationFlow.boostRules.cpCostPerPoint, 0);
  // A power rank bought at creation costs one price for every power, a
  // Discipline included (Decision 157). The cap is the power level's.
  const powerRankCost = () => Number(D().creationFlow.boostRules.cpPerPowerRank)||0;
  // Why a power can't be bought: none left says so; some left says what a power costs (Decision 333).
  const powerShortWhy = left => left>0 ? `A power costs ${powerRankCost()} CP; ${left} left.` : "No Character Points left.";
  // Disciplines (Decision 135): the cap and each one's starting rank come from
  // the archetype's data, so any archetype that declares
  // `coreMechanic.disciplines` gets them.
  const disciplineSpec = ch => { const a = archetype(ch); return (a && a.coreMechanic && a.coreMechanic.disciplines) || null; };
  function disciplineSpent(ch){
    const spec = disciplineSpec(ch);
    if (!spec) return 0;
    const cost = powerRankCost();
    return Object.values(disciplinesOf(ch)).reduce((s,r)=>s + nonNegInt(r)*cost, 0);
  }
  // The ceiling a Discipline's data declares for its creation rank (Decision 265), or null. The Arcanist
  // declares none: the Max CP Boost above its start is the only creation limit. An archetype that sets
  // `maxRankBy` still gets one.
  const disciplineCap = ch => { const spec = disciplineSpec(ch); const n = spec && spec.maxRankBy ? dataPath(ch, spec.maxRankBy) : null; return typeof n==="number" ? n : null; };
  // One Boost limit for any power or Discipline CP raises (Decision 264): `start` is the rank before CP, the
  // Boosts are the ranks CP bought, so the rank stops at start + Max CP Boost, or at the ceiling if that's
  // lower. `by` is the one that binds ("ceiling" on a tie). No power level: no Boost limit.
  function powerBoostCap(ch, start, ceiling){
    const pl = powerLevel(ch), top = typeof ceiling==="number" ? ceiling : null;
    if (!pl) return { cap: top, by: top==null ? null : "ceiling" };
    const boost = start + nonNegInt(pl.maxBoost);
    return top!=null && top <= boost ? { cap: top, by: "ceiling" } : { cap: boost, by: "boost" };
  }
  // The refusal when a target already has the Max Character Point Boost (Decision 218), said once.
  const boostReached = pl => `Max Character Point Boost reached: ${pl.maxBoost} each at ${pl.name}.`;
  // The custom powers creation paid CP for (Decision 216): each is one power
  // rank's price. The mark is on the row, not in powerCp, which the wizard
  // prunes to the specialization's powers.
  const customPowerCpSpent = ch => ownPowers(ch).filter(p=>p.boughtWithCp).length * powerRankCost();
  function cp(ch){
    const pl = powerLevel(ch);
    if (!pl) return null;
    const budget = pl.characterPoints + disGranted(ch);
    const spent  = advSpent(ch) + luckSpent(ch) + boostSpent(ch) + disciplineSpent(ch) + powerCpSpent(ch) + customPowerCpSpent(ch);
    return { base:pl.characterPoints, granted:disGranted(ch), budget, spent, left:budget-spent };
  }

  // ── Boost rules (Locked Decision #3) ────────────────────────────────
  function canBoost(ch, type, id){
    const pl = powerLevel(ch);
    if (!pl) return {ok:false, why:"No power level."};
    // LUCK bought with CP is a Boost of LUCK like any other (Decision 218):
    // its count is the stored bonus, its price is LUCK's own.
    const isLuck = type==="luck";
    const times = isLuck ? nonNegInt(ch.trackers.luck.bonus) : boostsFor(ch, type, id);
    if (times >= pl.maxBoost)
      return {ok:false, why:boostReached(pl)};
    if (type==="stat"){
      const cap = statMax(ch, id);
      if (statValue(ch,id) >= cap.max)
        return {ok:false, why: statMaxText(ch, id) || `Stat cap ${cap.max}.`};
    }
    if (type==="skill"){
      const rank = (ch.skills[id] ? ch.skills[id].rank : 0) + times;
      const cap = skillRankCap(ch, id);
      if (rank >= cap) return {ok:false, why:`Max Skill Rank ${cap}.`};
    }
    const bal = cp(ch);
    const price = isLuck ? D().resources.luck.cpCostPerPoint : D().creationFlow.boostRules.cpCostPerPoint;
    if (bal && bal.left < price)
      return {ok:false, why:"No Character Points left."};
    return {ok:true};
  }
  function addBoost(ch, type, id, delta){
    let e = ch.creation.boosts.find(b=>b.targetType===type && b.targetId===id);
    if (!e && delta>0){ e = {targetType:type, targetId:id, times:0}; ch.creation.boosts.push(e); }
    if (!e) return;
    e.times = Math.max(0, e.times + delta);
    if (e.times===0) ch.creation.boosts = ch.creation.boosts.filter(b=>b!==e);
  }

  // Normalize stat ids referenced by skills (tolerates legacy aliases like "BODY").
  // The keys are the pre-Shadows stat vocabulary; every value must be a live id in
  // `stats`. B2: ATTRACTIVENESS and MOVEMENT pointed at "ATTR"/"MA" — the old
  // system's own abbreviations, not Shadows ids — and an unresolvable alias came
  // back truthy, so skillLine threw on `t[pri].value` instead of raising its
  // dataWarning. The target is now verified, so a stale alias degrades to null.
  const STAT_ALIASES = { BODY:"BOD", REFLEX:"REF", REFLEXES:"REF", INTELLIGENCE:"INT", EMPATHY:"EMP", TECHNIQUE:"TECH", ATTRACTIVENESS:"MAG", MOVEMENT:"MOB" };
  // "a" or "an" for a label's first letter, for the engine's "Choose a …" lines (Decision 333).
  const aOrAn = s => /^[aeiou]/i.test(String(s).trim()) ? "an" : "a";
  function normStat(id){
    if (!id) return null;
    const known = v => D().stats.some(s=>s.id===v);
    const u = String(id).toUpperCase();
    if (known(u)) return u;
    const alias = STAT_ALIASES[u];
    return (alias && known(alias)) ? alias : null;
  }

  // What a worn piece of armor and a piece of gear in use carry (Decision 248): a catalog armor entry that is worn
  // and not scrapped, and a catalog gear row marked `inUse`, whose entry has `grants`. A row counts once however
  // many it holds. Only the well-formed grants come through (a whole number of 1 or more, never negative), as a
  // source with no `kind`, so a `skillsFromPick` on gear reads as none. traitGrants() and naturalArmor() read
  // grantSources() and never see these: gear reaches only a Skill's row and a weapon's line. Total.
  const goodWhole = n => typeof n==="number" && Number.isInteger(n) && n>=1;
  // A well-formed `spellMod` (Decision 339): `to` is tn, th or hits; `amount` is a whole number, not 0, negative allowed;
  // `domain`, `glyph`, `discipline` and `stage` are optional non-empty lists of non-empty strings; no other key.
  // spellNumbers() and wornGrant() share this, so gear can't carry one the reader would ignore.
  const SPELL_MOD_KEYS = ["type", "to", "amount", "domain", "glyph", "discipline", "stage"];
  const SPELL_MOD_FILTERS = ["domain", "glyph", "discipline", "stage"];
  const spellModOk = g => isPlainObj(g) && g.type==="spellMod" && ["tn", "th", "hits"].includes(g.to)
    && typeof g.amount==="number" && Number.isInteger(g.amount) && g.amount!==0
    && Object.keys(g).every(k=>SPELL_MOD_KEYS.includes(k))
    && SPELL_MOD_FILTERS.every(k=>g[k]===undefined || (Array.isArray(g[k]) && g[k].length>0 && g[k].every(v=>typeof v==="string" && v)));
  // The one casting modifier a written-in gear row may carry (Decision 341): `{ to, amount }` and at most one of
  // `domain`, `glyph` or `discipline`, a list of exactly one string. The sign is the writer's rule (Decision 341):
  // negative for tn and th, positive for hits. Whether the filter's value is in the data is not checked: an unknown
  // value matches no spell, and a filter that can't be read is a malformed modifier, never "every spell".
  // gearSpellModOk() is what migrate(), wornGrants(), setInUse() and gearLine() all ask.
  const GEAR_SPELL_FILTERS = ["domain", "glyph", "discipline"];
  const gearSpellModOk = m => isPlainObj(m) && Object.keys(m).every(k=>k==="to" || k==="amount" || GEAR_SPELL_FILTERS.includes(k))
    && spellModOk(Object.assign({ type:"spellMod" }, m))
    && (m.to==="hits" ? m.amount>0 : m.amount<0)
    && GEAR_SPELL_FILTERS.filter(k=>m[k]!==undefined).every(k=>m[k].length===1)
    && GEAR_SPELL_FILTERS.filter(k=>m[k]!==undefined).length<=1;
  // The same modifier, rebuilt from its parts, so nothing but those parts is ever kept or handed on.
  const gearSpellModCopy = m => {
    const out = { to:m.to, amount:m.amount }, k = GEAR_SPELL_FILTERS.find(x=>m[x]!==undefined);
    if (k) out[k] = [m[k][0]];
    return out;
  };
  // A gear row you wrote in (Decision 121): custom, or with no catalog id. gearLine draws a row by this, so wornGrants,
  // setInUse and setGearSpellMod read the same rows it draws: an `id` of "" is written-in to all four, never "in use"
  // on the sheet while the reader skips it. migrate() tags every row with a non-string id custom before any of them reads it.
  const writtenGear = e => isPlainObj(e) && (!!e.custom || !e.id);
  const UNNAMED_GEAR = "Unnamed gear";
  const wornGrant = g => isPlainObj(g) && ((g.type==="checkMod" && Array.isArray(g.skills) && goodWhole(g.amount))
    || (g.type==="weaponBonus" && goodWhole(g.amount)) || spellModOk(g));
  // A written-in gear row in use with a well-formed `spellMod` gives that and nothing else (Decision 341), so it
  // reaches spellNumbers() and no Skill's check and no weapon's line.
  function wornGrants(ch){
    const out = [];
    const take = (def, from, index) => {
      if (!isPlainObj(def) || !Array.isArray(def.grants)) return;
      const grants = def.grants.filter(wornGrant);
      if (grants.length) out.push({ def: { name: txt(def.name), grants }, rank: 1, from, index });
    };
    listOf(ch, "armor").forEach((e, index)=>{
      if (isPlainObj(e) && !e.custom && e.worn===true && e.scrapped!==true) take(armorDefById(e.id), "armor", index);
    });
    listOf(ch, "gear").forEach((e, index)=>{
      if (!isPlainObj(e) || e.inUse!==true) return;
      if (writtenGear(e)){
        if (gearSpellModOk(e.spellMod)) out.push({ def: { name: txt(e.name) || UNNAMED_GEAR, grants: [Object.assign({ type:"spellMod" }, gearSpellModCopy(e.spellMod))] }, rank: 1, from: "gear", index });
      } else take(equipmentById(e.id), "gear", index);
    });
    return out;
  }
  // What an entry's well-formed gear grants say, as the sheet words them (Decision 248): "+2 to Interface checks",
  // "+2 ACC with SMART Link weapons", "+2 damage with energy weapons", and a spellMod's (Decision 341): "TN −1 on Fire
  // spells", "+2 Hits on Evocation spells". Empty for an entry with none.
  const signedNum = n => (n<0 ? "−" : "+") + Math.abs(n);
  function spellModWords(g){
    const ch = spellModChoices();
    const named = (k, v) => { const c = (ch[k]||[]).find(x=>x.id===v); return c ? c.name : String(v); };
    const on = ["stage", "domain", "glyph", "discipline"].filter(k=>g[k]!==undefined).map(k=>joinList(g[k].map(v=>k==="stage" ? String(v).charAt(0).toUpperCase() + String(v).slice(1) : named(k, v)), "or"));
    const what = g.to==="hits" ? `${signedNum(g.amount)} ${Math.abs(g.amount)===1 ? "Hit" : "Hits"}` : `${g.to==="tn" ? "TN" : "TH"} ${signedNum(g.amount)}`;
    return `${what} on ${on.length ? on.join(" ") + " spells" : "every spell"}`;
  }
  function givesOf(def){
    if (!isPlainObj(def) || !Array.isArray(def.grants)) return [];
    return def.grants.filter(wornGrant).map(g=>{
      if (g.type==="checkMod"){
        const names = g.skills.map(id=>{ const sk = skillById(id); return sk ? txt(sk.name) : ""; }).filter(Boolean);
        return names.length ? `+${g.amount} to ${joinList(names, "and")} checks` : null;
      }
      if (g.type==="spellMod") return spellModWords(g);
      if (g.to!=="acc" && g.to!=="damage") return null;
      const kinds = [g.class, g.feature].filter(v=>typeof v==="string" && v);
      if (!kinds.length || (g.class!==undefined && !BONUS_CLASSES.includes(g.class))) return null;
      return `+${g.amount} ${g.to==="acc" ? "ACC" : "damage"} with ${kinds.join(" ")} weapons`;
    }).filter(Boolean);
  }
  // The traits whose `grants` change a Skill's check (Decisions 233, 237), one per source however many rows hold it
  // (natural and bought ranks sum, heldRank), with the Skills each row names: held Advantages and Disadvantages, taken
  // Majors, the chosen specialization's options, held powers (at their rank), the archetype's baseline traits, the
  // Origin's starter power and held Aberrations. A row's own `name` is its source (a tweak's Chi ability); else the
  // part's. Total: a row the data or a file got wrong is not here.
  const allSkillIds = () => (Array.isArray(D().skills) ? D().skills : []).map(x=>isPlainObj(x) ? x.id : null).filter(v=>typeof v==="string" && v);
  function traitRows(ch){
    const out = [];
    // A Cosmic Intervention whose effect waits (Decision 343) is a source only while it waits, and only when the chosen
    // Origin still carries it (waitingEntries). It is never one of grantSources: that would be always.
    const waiting = waitingEntries(ch).filter(w=>w.def).map(w=>({ def:w.def, rank:1, waits:true }));
    for (const { def, rank, kind, id, waits } of [...grantSources(ch, true), ...wornGrants(ch), ...waiting, ...chromeGrants(ch)]){
      if (!isPlainObj(def) || !Array.isArray(def.grants) || !(rank >= 1)) continue;
      for (const g of def.grants){
        if (!isPlainObj(g) || !TRAIT_TYPES.includes(g.type)) continue;
        let ids = [];
        if (Array.isArray(g.skills)) ids = g.skills.filter(v=>typeof v==="string" && v);
        else if (g.skillsFrom==="all") ids = allSkillIds();
        else if (g.skillsFrom==="focused"){ try { ids = focusedSkillIds(ch).filter(v=>typeof v==="string" && v); } catch (e) { ids = []; } }
        else if (typeof g.skillsFromPick==="string" && kind){
          const st = picksFor(ch, kind, id).find(x=>x.pick.id===g.skillsFromPick);
          if (st && st.pick.type==="skill") ids = st.chosen.filter(v=>typeof v==="string" && v);
        }
        out.push({ g, ids, name: txt(g.name) || txt(def.name), rank: Math.floor(rank), everyWaiting: !!waits && g.skillsFrom==="all" });
      }
    }
    return out;
  }
  const rowText = () => isPlainObj(D().skillRowText) ? D().skillRowText : {};
  // A checkMod's number: `amount`, or `perRank` × the rank held + `plus` (how naturalArmor reads Iron Hide, Decision 200).
  // Each must be a finite number; a bad row has none.
  function modAmount(g, rank){
    if (g.amount!=null) return goodAmount(g) ? g.amount : null;
    if (g.perRank==null && g.plus==null) return null;
    if ((g.perRank!=null && !goodNum(g.perRank)) || (g.plus!=null && !goodNum(g.plus))) return null;
    const n = (g.perRank==null ? 0 : g.perRank * rank) + (g.plus==null ? 0 : g.plus);
    return n!==0 ? n : null;
  }
  // The light levels a `visibility` row moves or modifies, read off the table (`visibility`), never typed here.
  const visTable = () => Array.isArray(D().visibility) ? D().visibility.filter(isPlainObj) : [];
  const visHas = (o, id) => isPlainObj(o) && Object.prototype.hasOwnProperty.call(o, id);
  // `shift`: { from: to }, the level a check reads as instead ("Treat Dark visibility as Dim"). An unknown level is skipped.
  function visShifts(g){
    const table = visTable();
    return table.filter(v=>visHas(g.shift, v.id)).map(from=>{
      const to = table.find(v=>v.id===g.shift[from.id]);
      return to && to.id!==from.id ? { from, to } : null;
    }).filter(Boolean);
  }
  function visShiftText(g, on){
    const SRT = rowText(), parts = [];
    for (const { from, to } of visShifts(g)){
      const tpl = on==="attacks" ? SRT[parts.length ? "visibilityShiftAttacksMore" : "visibilityShiftAttacks"] : SRT[parts.length ? "visibilityShiftAwarenessMore" : "visibilityShiftAwareness"];
      const t = fillTag(tpl, { from: txt(from.name), to: txt(to.name), penalty: goodNum(to.attack) && to.attack ? signedMinus(to.attack) : null,
                               was: goodNum(from.attack) && from.attack ? signedMinus(from.attack) : null });
      if (t) parts.push(t);
    }
    // "In Dark, your attacks take −1 instead of −3; in Blind, −3 instead of −5"; "Dark counts as Dim, and Blind as Dark".
    if (!parts.length) return null;
    if (on==="attacks") return parts.join("; ");
    return parts.length<2 ? parts[0] : parts.slice(0, -1).join(", ") + ", and " + parts[parts.length-1];
  }
  // `mod`: { level: amount } on every check, grouped by amount, the biggest first ("+1 to every check in Dim or Dark, −1 in Bright").
  function visModText(g){
    const SRT = rowText(), rows = visTable().filter(v=>visHas(g.mod, v.id) && goodNum(g.mod[v.id]) && g.mod[v.id]!==0);
    const groups = [...new Set(rows.map(v=>g.mod[v.id]))].sort((a, b)=>b - a)
      .map((n, i)=>fillTag(i ? SRT.visibilityChecksEach : SRT.visibilityChecks, { amount: signedMinus(n), levels: joinList(rows.filter(v=>g.mod[v.id]===n).map(v=>txt(v.name)).filter(Boolean), "or") }));
    return groups.length && groups.every(Boolean) ? groups.join(", ") : null;
  }
  // What the held traits do to one Skill's check. `parts` are in the number; `kickers` sit beside it; a Take X is
  // finished by skillLine (it needs the whole check); `marks` change nothing the sheet adds up: a conditional bonus or
  // kicker, a die face, a light level, and every effect of a power (nothing says it is running, Decision 237).
  function traitEffects(ch, skillId){
    const fx = { parts:[], kickers:[], takeX:[], marks:[] }, SRT = rowText();
    const mark = (kind, g, name, tpl, vars, when) => { const text = fillTag(tpl, vars); if (text) fx.marks.push({ kind, text, from:name, whenText: when===undefined ? null : when }); };
    for (const { g, ids, name, rank, everyWaiting } of traitRows(ch)){
      const when = whenOf(g);
      if (when===false) continue;
      if (g.type==="visibility"){
        if (!visOn(g).includes(skillId)) continue;
        const v = visLevels(g);
        if (v) mark("visibility", g, name, SRT[VIS_TEXT[skillId]], v);
        const shifted = skillId==="awareness" ? visShiftText(g, "awareness") : null;
        if (shifted) fx.marks.push({ kind:"visibility", text:shifted, from:name, whenText:null });
        continue;
      }
      if (!ids.includes(skillId)) continue;
      const amount = g.type==="checkMod" ? modAmount(g, rank) : null;
      if (amount!=null){
        if (when===undefined) fx.parts.push(everyWaiting ? { name, amount, everyWaiting:true } : { name, amount });
        else mark("checkMod", g, name, SRT.checkModWhen, { amount: signedMinus(amount), whenText: when }, when);
      }
      else if (g.type==="kicker" && goodDie(g)){
        if (when===undefined) fx.kickers.push({ die:g.die, from:name });
        else mark("kicker", g, name, SRT.kickerWhen, { die:g.die, whenText: when }, when);
      }
      else if (g.type==="takeX" && goodX(g)) fx.takeX.push({ x:g.x, from:name, whenText: when===undefined ? null : when });
      else if (g.type==="failOn" && goodFaces(g)) mark("failOn", g, name, when===undefined ? SRT.failOn : SRT.failOnWhen, { faces: joinList(g.faces.map(String), "or"), whenText: when }, when);
      else if (g.type==="explodeOn" && goodFaces(g) && when===undefined) mark("explodeOn", g, name, SRT.explodeOn, { faces: joinList(g.faces.map(String), "or") }, when);
    }
    return fx;
  }

  // Effective skill data for display: rank incl. boosts + IPE; check preview.
  // The current Pain Level penalty applies to all skill checks and is
  // carried in the breakdown so the sheet can show *why* a total is modified.
  function skillLine(ch, id){
    const def = skillById(id);
    const rank = ((ch.skills||{})[id] ? ch.skills[id].rank + ch.skills[id].ipe : 0) + boostsFor(ch,"skill",id);
    // B10: a saved character can hold a skill id the game data no longer
    // defines — versionCheck reports exactly that case, so every reader has to
    // survive it. Found by the totality guard on its first run: the review
    // screen iterates ch.skills directly and died on an orphaned id.
    if (!def) return { def:{ id, name:id, category:"", description:"", flavorLine:"",
                             primaryStat:null, synergyStat:null },
                       rank, trained:rank>0, checkBonus:0, kickers:[], takeX:[], marks:[],
                       breakdown:{ rank, primary:{id:null,value:0}, synergy:{id:null,mod:0}, pain:0, conditions:0, traits:0, traitParts:[] },
                       dataWarning:orphanLine("Skill", id) };
    const t = statTable(ch);
    const pri = normStat(def.primaryStat), syn = normStat(def.synergyStat);
    const priVal = pri ? t[pri].value : 0;
    const synMod = syn ? t[syn].mod : 0;
    const pain = painState(ch).skillPenalty;        // 0 or negative
    // Decision 96: a Condition's flat "-1 to all rolls" lands on the Skill
    // Check total, separately from Pain so the breakdown can say why (F20/F21).
    const conditions = conditionState(ch).rollPenalty;
    const base = rank>0 ? rank + priVal + synMod : priVal;
    // A form can put a stat's skills out of reach (Feral Mind): `barred`
    // names what does. The total still shows; the sheet says it can't be used.
    // Clear Head (Decision 199) turns the bar into a penalty: `formPenalty`.
    const form = formState(ch), hit = form && form.bars && pri===form.bars.stat;
    const formPenalty = hit && form.bars.penalty!=null ? form.bars.penalty : 0;
    const barred = hit && form.bars.penalty==null ? (form.bars.name || form.name) : null;
    // Decision 233: what the held traits do to this check. A trait's number is in it (so the row, an attack, a
    // maneuver and print all follow); a kicker sits beside it; Take X is X plus the whole check; a mark changes nothing.
    const fx = traitEffects(ch, id), traits = fx.parts.reduce((n, p)=>n + p.amount, 0);
    const checkBonus = base + pain + conditions + formPenalty + traits, SRT = rowText();
    // Decision 237 (Ken, 2026-10-17): a kicker is always added to the roll, Take X or not. So the line names each
    // unconditional kicker ("Take 6: 13 + 1d4"), and the total is still X plus the check; a conditional kicker is a mark.
    const dice = fx.kickers.map(k=>k.die).join(" + ");
    const takeX = fx.takeX.map(t=>{
      const total = t.x + checkBonus, vars = { x:t.x, total, whenText:t.whenText, kickers:dice };
      const tpl = dice ? (t.whenText ? SRT.takeXKickerWhen : SRT.takeXKicker) : (t.whenText ? SRT.takeXWhen : SRT.takeX);
      return { x:t.x, total, from:t.from, whenText:t.whenText, text: fillTag(tpl, vars) || "" };
    });
    const unconditional = list => list.filter(x=>!x.whenText).concat(list.filter(x=>x.whenText));
    return { def, rank, trained:rank>0, checkBonus, barred, formPenalty,
             kickers: fx.kickers, takeX: unconditional(takeX), marks: unconditional(fx.marks),
             breakdown:{ rank, primary:{id:pri, value:priVal}, synergy:{id:syn, mod:synMod}, pain, conditions, form:formPenalty, traits, traitParts:fx.parts },
             dataWarning: (pri && syn) ? null : `Skill "${def.name}" references an unknown stat (${!pri?def.primaryStat:def.synergyStat}).` };
  }
  // The printed Skills page's sum (Decision 419): the total and the parts that make it. `mods` is every part of the check
  // that isn't the Stats or the Rank, and `synergy.counts` is false untrained, when the check leaves Synergy out. Total:
  // an id the data hasn't got, or a character it can't read, is zeros and no Stats.
  function skillSum(ch, id){
    const none = { total:0, kickers:[], trained:false, primary:{ id:null, value:0 }, synergy:{ id:null, mod:0, counts:false }, rank:0, mods:0 };
    try {
      if (!skillById(id)) return none;
      const l = skillLine(ch, id), b = l.breakdown || {}, n = v => Number(v) || 0;
      const part = p => ({ id:(p && p.id) || null, value:n(p && p.value), mod:n(p && p.mod) });
      const pri = part(b.primary), syn = part(b.synergy);
      return { total:n(l.checkBonus), kickers:l.kickers, trained:l.trained, primary:{ id:pri.id, value:pri.value },
               synergy:{ id:syn.id, mod:syn.mod, counts:l.trained }, rank:n(b.rank),
               mods:n(b.pain) + n(b.conditions) + n(b.form) + n(b.traits) };
    } catch (e) { return none; }
  }
  // What Night Vision and its kind cancel on an attack (Decision 233), and what Night Eyes shifts (Decision 237): one
  // line per held trait that names attacks, its light levels and their penalties read from the `visibility` table.
  function attackNotes(ch){
    const out = [], SRT = rowText();
    for (const { g, name } of traitRows(ch)){
      if (g.type!=="visibility" || !visOn(g).includes("attacks")) continue;
      const v = visLevels(g), text = v ? fillTag(SRT.visibilityAttacks, v) : null, shifted = visShiftText(g, "attacks");
      if (text) out.push({ from:name, text });
      if (shifted) out.push({ from:name, text:shifted });
    }
    return out;
  }
  // What a trait does to every check by the light (Nocturnal, Decision 237): one line for the Skills tab, from the table.
  function checkNotes(ch){
    const out = [];
    for (const { g, name } of traitRows(ch)){
      if (g.type!=="visibility" || !Array.isArray(g.on) || !g.on.includes("checks")) continue;
      const text = visModText(g);
      if (text) out.push({ from:name, text });
    }
    return out;
  }

  // ════ CONDITION, PROGRESSION, SESSIONS ═══════════════════════════════

  // ── Conditions (Decision 95) ─────────────────────────────────────────
  // The character stores which Conditions are active; everything they DO is
  // read here from the catalog's structured hooks. Nothing is written back.
  const conditionById = byId("conditions");
  const locationById  = byId("bodyLocations");
  // "You have it or you don't" — one entry per id, except a location-bearing
  // Condition, which is one per body part (F22 stub: an Injured arm and an
  // Injured leg are two entries).
  const conditionKey = e => {
    const def = conditionById(e && e.id);
    return String(e && e.id) + (def && def.location ? "@" + String(e.location||"") : "");
  };

  function conditionState(ch){
    const list = (((ch||{}).trackers||{}).conditions) || [];
    const active = [];
    let painLevels = 0, rollPenalty = 0;
    const conditional = [], attackDefense = [], helpless = [], ongoing = [], counters = [];
    const counted = conditionCounts(ch);
    list.forEach((e, index)=>{
      if (!e || typeof e!=="object") return;
      const def = conditionById(e.id);
      const loc = e.location ? locationById(e.location) : null;
      const name = def ? def.name : String(e.id);
      const label = name + (loc ? ` (${loc.name})` : (e.location ? ` (${e.location})` : ""));
      const row = { index, id:e.id, def, name, label, location:e.location||null,
                    locationName: loc ? loc.name : (e.location||null),
                    note: typeof e.note==="string" ? e.note : "",
                    missing: !def };
      const count = counted.get(conditionKey(e));
      if (count){ row.rounds = count.rounds; if (count.failure) row.counted = "failure"; }
      if (def && def.counter){
        const max = def.counter.max||0;
        row.marks = Math.max(0, Math.min(max, Math.floor(Number(e.marks)||0)));
        row.counter = def.counter;
      }
      active.push(row);
      if (!def) return;                 // versionCheck reports the orphan
      if (typeof def.painLevels==="number") painLevels += def.painLevels;
      if (typeof def.rollPenalty==="number") rollPenalty += def.rollPenalty;
      if (def.rollPenaltyWhen) conditional.push({ name, ...def.rollPenaltyWhen });
      if (typeof def.attackDefense==="number") attackDefense.push({ name, value:def.attackDefense });
      if (def.helpless) helpless.push(name);
      if (def.ongoing) ongoing.push({ name, ...def.ongoing });
      if (def.counter) counters.push({ name, index, marks:row.marks, max:def.counter.max,
                                       label:def.counter.label, full: row.marks >= def.counter.max,
                                       atMax:def.counter.atMax||"" });
    });
    // Different Conditions stack, but every penalty on one roll tops out at
    // the cap (Decision 98). Conditions alone can't reach it today; range and
    // cover, which the sheet never sees, are what usually push a roll there.
    const cap = (((D().conditionRules||{}).penaltyStacking)||{}).cap;
    if (typeof cap==="number") rollPenalty = Math.max(cap, rollPenalty);
    return { active, painLevels, rollPenalty, conditional, attackDefense,
             helpless, ongoing, counters, isHelpless: helpless.length>0 };
  }

  // DD1: where a character stands with Dying, for the sheet's tunnel, death prompt and recovery. The Condition is
  // whichever damageRules.whileDying.condition names, and its counter is what fills. `dead` is computed here and never
  // stored. Total: no Condition, no counter or a broken file says alive and not Dying.
  function deathState(ch){
    const none = { dying:false, marks:0, max:0, label:"", dead:false };
    const id = (((D().damageRules||{}).whileDying)||{}).condition;
    const def = id ? conditionById(id) : null;
    const counter = def && def.counter;
    const list = ((ch||{}).trackers||{}).conditions;
    if (!counter || !Array.isArray(list)) return none;
    const held = list.filter(e=>e && e.id===id);
    if (!held.length) return none;
    const max = Math.max(0, Math.floor(Number(counter.max)||0));
    const marks = Math.max(...held.map(e=>Math.max(0, Math.min(max, Math.floor(Number(e.marks)||0)))));
    return { dying:true, marks, max, label:String(counter.label||""), dead: max>0 && marks>=max };
  }

  // Mutators, following addBoost: the no-duplicates rule lives next to the
  // rules, not next to the DOM.
  function addCondition(ch, entry){
    const def = conditionById(entry && entry.id);
    if (!def) return { ok:false, why:"Choose a Condition." };
    const e = { id:def.id };
    if (def.location){
      if (!locationById(entry.location)) return { ok:false, why:`${def.name} needs a body part.` };
      e.location = entry.location;
    }
    if (def.counter) e.marks = 0;
    if (entry.note) e.note = String(entry.note);
    const list = ch.trackers.conditions;
    if (list.some(x=>conditionKey(x)===conditionKey(e)))
      return { ok:false, why: def.location
        ? `${def.name} is already on that body part.` : `Already ${def.name} — it doesn't stack with itself.` };
    list.push(e);
    return { ok:true };
  }
  function removeCondition(ch, index){
    const list = ch.trackers.conditions;
    if (!(index>=0 && index<list.length)) return { ok:false, why:"No such Condition." };
    const gone = list.splice(index, 1)[0];
    timersForget(ch, gone);
    return { ok:true };
  }
  function setConditionMarks(ch, index, marks){
    const e = ch.trackers.conditions[index], def = conditionById(e && e.id);
    if (!def || !def.counter) return { ok:false, why:"That Condition has no counter." };
    e.marks = Math.max(0, Math.min(def.counter.max, Math.floor(Number(marks)||0)));
    return { ok:true };
  }

  // Health Levels as the track draws them (Decision 99). `damage` empties
  // levels left to right; Massive damage removes them from the right — gone,
  // not emptied. Both count as lost, and so toward Pain (CQ6, Decision 98).
  // `over` lets resolveHit ask "what would this look like after the hit"
  // without touching the character.
  function hlState(ch, over){
    const h = health(ch);
    const t = (ch && ch.trackers) || {};
    const pick = k => (over && over[k]!=null) ? over[k] : t[k];
    const damage  = nonNegInt(pick("damage"));
    const massive = Math.max(0, Math.min(h.levels, Math.floor(Number(pick("massiveLevels"))||0)));
    const emptied = h.hpPer>0 ? Math.max(0, Math.min(h.levels - massive, Math.floor(damage / h.hpPer))) : 0;
    const capacity = Math.max(0, h.total - massive*h.hpPer);
    // `pastZero` (Decision 220) is the damage beyond what the capacity holds: the
    // reference while Dying, which the first healing wipes. `hpLeft` floors at 0.
    return { levels:h.levels, hpPer:h.hpPer, total:h.total, capacity, damage, massive,
             emptied, lost: emptied + massive,
             hpLeft: Math.max(0, capacity - damage),
             pastZero: h.total>0 ? Math.max(0, damage - capacity) : 0,
             down: h.total>0 && damage >= capacity };
  }

  // The trait that changes which Health Levels count toward Pain, or null.
  function painImmunity(ch){
    const a = ch && ch.identity && archetype(ch);
    if (!a || writeInSpec(ch)) return null;
    return (Array.isArray(a.baselineTraits) ? a.baselineTraits : [])
      .find(t=>isPlainObj(t) && isPlainObj(t.pain) && t.pain.healthLevelsFrom==="withering") || null;
  }
  // Pain Level = the band for Health Levels lost, plus any Condition Pain
  // (Agonized), clamped to the table — "never below 0 or above 3" (0540).
  function painState(ch){
    const hl = D().resources.healthLevels;
    const hs = hlState(ch);
    const hlLost = hs.lost;
    // Decision 202: a trait whose `pain.healthLevelsFrom` is "withering"
    // (Pain Immunity) puts only the Health Levels Withering took on the
    // table: sunlight is the one pain a Vampire feels. Conditions add as ever.
    const immune = painImmunity(ch);
    const banded = immune ? (hs.hpPer>0 ? Math.min(hs.emptied, Math.floor(Math.min(hs.damage, nonNegInt(((ch||{}).trackers||{}).witheringDamage)) / hs.hpPer)) : 0) : hlLost;
    let band = hl.painLevels[0];
    for (const p of hl.painLevels) if (banded >= p.hlLostThreshold) band = p;
    const cs = conditionState(ch), as = aberrationState(ch);
    const fromConditions = cs.painLevels, fromAberrations = as.painLevels;
    // Who's adding Pain, by name, so the sheet can say "Agonized, Phantom Pain".
    const painSources = cs.active.filter(a=>a.def && typeof a.def.painLevels==="number").map(a=>a.name)
      .concat(as.active.filter(a=>a.def && typeof a.def.painLevels==="number").map(a=>a.name));
    const top = hl.painLevels.reduce((m,p)=>Math.max(m,p.level), 0);
    const tg = grants(ch);
    const clamp = n => Math.max(0, Math.min(top, n));
    const base = clamp(band.level + fromConditions + fromAberrations);
    // Decision 236: a trait that holds you at some Pain (Terminal Disease) adds with the rest, and counts as hurt.
    const held = clamp(band.level + fromConditions + fromAberrations + tg.painLevelAlways);
    // Decision 213: a trait that shifts Pain (Pain Sensitive) does so only
    // once there's some Pain to shift, and never past the table's top.
    const target = clamp(held + (held>=1 ? tg.painLevel : 0));
    const fromTraits = target - base;               // what the traits actually added
    if (held>base) painSources.push(...tg.painLevelAlwaysFrom);
    if (target>held) painSources.push(...tg.painLevelFrom);
    // Decision 236: Pain Tolerance comes off last, after the clamp, never below 0. `ignored` is what it took.
    const ignored = Math.min(target, tg.painIgnore);
    const level = target - ignored;
    const lvl = hl.painLevels.find(p=>p.level===level) || band;
    const pen = hl.painPenaltiesPerLevel;
    return { hlLost, level: lvl.level, label: lvl.label, description: lvl.description,
             fromHealth: band.level, immunity: immune ? { name:immune.name, banded } : null, fromConditions, fromAberrations, fromTraits, painSources,
             ignored, ignoredBy: ignored>0 ? tg.painIgnoreFrom.slice() : [],
             // `|| 0` normalises the -0 that `0 * -1` produces at Pain Level 0.
             skillPenalty:   lvl.level * pen.skillChecks || 0,
             essencePenalty: lvl.level * pen.essenceCheckDice || 0,
             breakerPenalty: lvl.level * pen.breakerCheckPercent || 0,
             // B8: the CRB floors these two "to prevent automatic loss". They're
             // carried out to be displayed beside the penalty; essenceRoll also
             // applies the Essence one where the data names the stat rolled.
             essenceFloor:   pen.essenceCheckDiceFloor,
             breakerFloor:   pen.breakerCheckPercentFloor,
             penaltyNotes: pen.notes,
             hpLeft: hs.hpLeft, pastZero: hs.pastZero, down: hs.down, massiveLevels: hs.massive };
  }

  // ── What a check the sheet asks for rolls (SM2, Decision 390) ─────────
  // `roll` is the data's { stat, tn, th, pain }: the live stat, no more of it than the book's most dice (`cap` says when that
  // bit), less a die for each Pain Level (never below the book's floor)
  // when `pain` says it applies, less a die for each spell held (Decision 224, no floor of its own). Pain is what the character
  // has now, so a caller asking about a hit passes the character from before it. Total: what it can't read is null.
  function essenceRoll(ch, roll){
    try {
      if (!isPlainObj(roll) || typeof roll.stat!=="string") return null;
      const id = roll.stat, T = statTable(ch), own = o => Object.prototype.hasOwnProperty.call(o, id);
      let value = null;
      if (own(T)) value = T[id].value;
      else { const d = derived(ch); if (own(d)) value = d[id]; }
      if (typeof value!=="number" || !isFinite(value)) return null;
      const num = v => typeof v==="number" && isFinite(v) ? v : null;
      const pain = painState(ch), floor = typeof pain.essenceFloor==="number" ? pain.essenceFloor : 0;
      const most = num((D().diceRules||{}).essenceMaxDice), cap = most!==null && value>most ? most : null;
      const start = cap===null ? value : cap;
      const taken = roll.pain===true ? Math.max(0, Math.min(-pain.essencePenalty, start - floor)) : 0;
      const hs = heldSpells(ch);
      return { stat:id, value, cap, tn:num(roll.tn), th:num(roll.th), pain:{ level:pain.level, dice:taken },
               held:{ dice:hs.dice, names:hs.held.map(s=>s.name) }, dice:Math.max(0, start - taken - hs.dice) };
    } catch (e){ return null; }
  }

  // ── What to roll when you're attacked (SM5, Decision 396) ─────────────
  // `defenseRules.actions` names each way to answer: a `skill`'s check, a Parry for each weapon in the `weapons`
  // categories (that weapon's own skill plus its Parry Bonus), or an Essence `roll` (essenceRoll's). A Condition that
  // lists an action in `barsDefense` rules it out, and a Helpless one rules out every one. Nothing is added up into a
  // single Defense number (Decision 122): no rule has one. Total: what it can't read, it leaves out.
  function defenses(ch){
    const out = { rows:[], helpless:[], attackDefense:[], armor:null };
    try {
      const cs = conditionState(ch), R = D().defenseRules || {};
      out.helpless = cs.helpless; out.attackDefense = cs.attackDefense;
      out.armor = armorState(ch).worn;
      const barred = id => {
        const by = cs.active.filter(a=>a.def && Array.isArray(a.def.barsDefense) && a.def.barsDefense.includes(id)).map(a=>a.name);
        return by.length ? by.join(" and ") : null;
      };
      const line = (action, extra) => Object.assign({ id:action.id, name:txt(action.name), with:null, trained:true, checkBonus:0,
        kickers:[], takeX:[], marks:[], barredBy:barred(action.id) }, extra);
      for (const action of (Array.isArray(R.actions) ? R.actions : [])){
        if (!isPlainObj(action)) continue;
        if (action.roll){
          const roll = essenceRoll(ch, action.roll);
          if (roll) out.rows.push({ id:action.id, name:txt(action.name), roll });
        } else if (Array.isArray(action.weapons)){
          const rows = parryRows(ch, action.weapons).map(r=>line(action, r));
          const seen = new Set();
          const one = rows.filter(r=>{ const k = `${r.with}|${r.checkBonus}|${r.kickers.map(x=>x.die).join()}`; return seen.has(k) ? false : !!seen.add(k); });
          if (one.length) out.rows.push(...one);
          else out.rows.push(line(action, { none:txt(action.noneText) }));
        } else if (skillById(action.skill)){
          const sl = skillLine(ch, action.skill);
          out.rows.push(line(action, { trained:sl.trained, checkBonus:sl.checkBonus, kickers:sl.kickers, takeX:sl.takeX, marks:sl.marks }));
        }
      }
    } catch (e) { return out; }
    return out;
  }
  // Each handheld weapon that can Parry: the carried ones in `cats` (Loadout's rows, by their category), then an archetype's
  // weapon that isn't part of the body (the Ancient Weapon), by the skill its category uses. Chrome, claws and fists aren't carried.
  function parryRows(ch, cats){
    const out = [], bonus = v => Number(String(v==null ? "" : v).replace(/^\s*\+/, "")) || 0;
    const add = (name, skillId, parry) => {
      const sl = skillById(skillId) ? skillLine(ch, skillId) : null;
      if (sl) out.push({ with:txt(String(name==null ? "" : name)) || "—", trained:sl.trained, checkBonus:sl.checkBonus + bonus(parry), kickers:sl.kickers });
    };
    listOf(ch, "weapons").forEach((e, i)=>{
      if (!isPlainObj(e) || !cats.includes(weaponCategory(ch, i))) return;
      const l = weaponLine(ch, i);
      if (l && !l.missing && l.skill) add(l.custom ? e.name : l.name, l.skill.id, l.parry);
    });
    for (const w of archetypeWeapons(ch)){
      if (w.kind || w.off || !(D().weaponCategories||[]).some(c=>cats.includes(c.id) && c.skill===w.skillId)) continue;
      add(w.name, w.skillId, w.parry);
    }
    return out;
  }
  // The newest line of the Activity Log that is a hit (SM5, Decision 397): nothing is stored, so undoing a hit takes it
  // away. A Turn Reset, Hurt and Heal share the kind `damage`; "Hit: " is what a hit's own label starts with.
  function lastHit(ch){
    const log = isPlainObj(ch) && Array.isArray(ch.audit) ? ch.audit : [], head = "Hit: ";
    for (let i=log.length-1;i>=0;i--){
      const e = log[i];
      if (isPlainObj(e) && e.kind==="damage" && typeof e.label==="string" && e.label.startsWith(head))
        return { text:e.label.slice(head.length), date:typeof e.date==="string" ? e.date : "" };
    }
    return null;
  }
  // ── Find a skill (SM5, Decision 399) ──────────────────────────────────
  // Whether a search means one of these `searchWords`: the word starts with the text, or the text is the word with an "s"
  // on it (Decision 405). `text` is trimmed and lower case. Skills and the catalog both ask here.
  function wordFinds(words, text){
    return Array.isArray(words) && words.some(w=>typeof w==="string" && (w.toLowerCase().startsWith(text) || `${w.toLowerCase()}s`===text));
  }
  // The skills a search means, as ids: a name that contains the text, or one of the skill's `searchWords` it means
  // (wordFinds); when none does, the skills whose Covers contains it. No text is every skill. One reader for the Skills tab,
  // a GM's seat and the wizard.
  function skillFinds(text){
    const all = Array.isArray(D().skills) ? D().skills.filter(isPlainObj) : [];
    const k = String(text==null ? "" : text).trim().toLowerCase();
    if (!k) return all.map(s=>s.id);
    const named = all.filter(s=>String(s.name||"").toLowerCase().includes(k) || wordFinds(s.searchWords, k));
    const found = named.length ? named : all.filter(s=>[].concat(s.covers||[]).join(", ").toLowerCase().includes(k));
    return found.map(s=>s.id);
  }

  // ── Armor and taking a hit (combat plan Session 3, Decision 99) ──────
  // The engine never rolls (plan P1): the player enters the PROT die. Every
  // number here is read from `armorRules`, `damageTypes`, `damageRules` and
  // the upgrade/feature glossaries, so a new upgrade or damage type is data.
  const armorDefById   = byId("armor");
  const upgradeById    = byId("armorUpgradeGlossary");
  const featureById    = byId("armorFeatureGlossary");
  const damageTypeById = byId("damageTypes");
  const damageCategoryById = byId("damageCategories");
  const dieMax = s => { const m = /^\s*1?d(\d+)\s*$/i.exec(String(s||"")); return m ? Number(m[1]) : null; };

  function armorPiece(entry, index){
    const R = D().armorRules || {};
    const def = entry.custom ? null : armorDefById(entry.id);
    const src = def || entry;
    const slot = src.slot || "body";                 // a custom piece is body armor
    const upgrades = Array.isArray(entry.upgrades) ? entry.upgrades.filter(u=>typeof u==="string") : [];
    const features = [...(src.preInstalledFeatures||[]), ...(src.feature ? [src.feature] : [])];
    // Only upgrades the player installs add their effect. A manufacturer's
    // built-in upgrade (the Plasteel Weave Jacket's Tri-Weave) is read as
    // already in the printed stats. Ken's ruling, Decision 100.
    const effects = upgrades;
    const bonus = effects.reduce((n,u)=>n + (Number((upgradeById(u)||{}).integrityBonus)||0), 0);
    // Head and hand pieces don't roll PROT or track DUR — features only (Gear).
    const tracks = slot==="body";
    const integrityMax = tracks ? (Number(src.integrity)||0) + bonus : 0;
    const integrityLoss = Math.min(nonNegInt(entry.integrityLoss), integrityMax);
    const integrity = Math.max(0, integrityMax - integrityLoss);
    // An upgrade answers one class or a list (the retired Warding, all three kinds).
    const resAgainst = [...new Set([...(R.baseResAgainst||[]),
                        ...effects.flatMap(u=>[].concat((upgradeById(u)||{}).resAgainst || []))])];
    // The damage types an installed Resistance halves (Decision 219), read by
    // mitigateArmor. The type is in the upgrade's id, not on an object here.
    const halves = effects.flatMap(u=>[].concat((upgradeById(u)||{}).halves || []).map(h=>({ type:h, by:u })));
    const coverage = tracks ? ((R.coverageLocations||{})[src.coverage || R.defaultCoverage] || []) : [];
    return { index, id: entry.id || null, custom: !!entry.custom, missing: !entry.custom && !def,
             name: src.name || (entry.custom ? "Custom armor" : String(entry.id || "Armor")), slot, worn: entry.worn===true,
             prot: tracks ? (src.prot || null) : null, protMax: tracks ? dieMax(src.prot) : null,
             res: tracks ? (Number(src.res)||0) : 0,
             integrityMax, integrityLoss, integrity,
             compromised: tracks && integrity<=0, scrapped: entry.scrapped===true,
             resAgainst, halves, coverage, features, upgrades,
             quality: src.quality || null, mods: def ? (Number(def.mods)||0) : null, gives: givesOf(def),
             coverageName: tracks ? (src.coverage || R.defaultCoverage) : null };
  }

  // One worn body piece rolls PROT (no layering, Decision 98 CQ7). Compromised
  // is derived from integrityLoss; only `scrapped` is stored.
  function armorState(ch){
    const list = Array.isArray(ch && ch.armor) ? ch.armor : [];
    const pieces = [];
    list.forEach((e,i)=>{ if (e && typeof e==="object") pieces.push(applyArmorMajors(ch, armorPiece(e,i))); });
    const wornBody = pieces.filter(p=>p.worn && p.slot==="body");
    const problems = [];
    if (wornBody.length>1)
      problems.push(`${wornBody.length} body pieces are marked worn. Armor doesn't layer, so only ${wornBody[0].name} counts.`);
    const redirects = [];
    pieces.filter(p=>p.worn).forEach(p=>p.features.forEach(f=>{
      const r = (featureById(f)||{}).redirect;
      if (r) redirects.push({ from:r.from, to:r.to, by:p.name, feature:f });
    }));
    return { worn: wornBody[0] || null, pieces, redirects, problems };
  }

  // Natural Armor (Decision 104): the armor a body has without wearing any.
  // Every source is a `grants` entry of type "naturalArmor" on a held
  // advantage/disadvantage (`perRank`), a Major Milestone (`amount` per time
  // taken) or a chosen specialization option. `stat` + `plus` reads that
  // stat's modifier (Iron Shirt: BOD bonus + 1). A grant with `while` is
  // conditional: listed, never summed, unless its id is in `activeIds` (the
  // hit panel asks). How it answers a hit is `naturalArmorRules` (Decisions
  // 104 and 219) -- which classes, whether AP gets past it.
  function naturalArmor(ch, activeIds){
    const R = D().naturalArmorRules || {};
    const t = statTable(ch), on = new Set(activeIds || []);
    const always = [], conditional = [];
    const add = (g, from, times, chrome) => {
      if (!g || g.type!=="naturalArmor") return;
      const sid = g.stat ? normStat(g.stat) : null;
      const amount = Math.max(0, (Number(g.amount)||0) * times + (Number(g.perRank)||0) * times
                                 + (sid ? t[sid].mod : 0) + (Number(g.plus)||0));
      const e = { id: g.id || from.id, name: g.name || from.name, amount,
                  resAgainst: Array.isArray(g.resAgainst) ? g.resAgainst : [], while: g.while || null,
                  noStack: typeof g.noStack==="string" && g.noStack ? g.noStack : null, ...(chrome===true ? { chrome:true } : {}) };
      if (!e.while) always.push(e);
      else conditional.push(Object.assign(e, { active: on.has(e.id) }));
    };
    const held = (list, lookup) => (list||[]).forEach(entry=>{
      const def = entry && lookup(entry.id);
      ((def && def.grants) || []).forEach(g=>add(g, def, Number(entry.rank)||1));
    });
    held(ch && ch.advantages, advById);
    held(ch && ch.disadvantages, disById);
    const taken = {};
    ((((ch||{}).progression||{}).milestones||{}).major || []).forEach(m=>{ if (m && m.id) taken[m.id] = (taken[m.id]||0) + 1; });
    Object.keys(taken).forEach(id=>{
      const def = majorById(ch, id);
      ((def && def.grants) || []).forEach(g=>add(g, def, taken[id]));
    });
    specializationChosen(ch).forEach(o=>(o.grants||[]).forEach(g=>add(g, o, 1)));
    // A held archetype power's grants count at its rank (Iron Hide's rank + 1,
    // Decision 200); every one so far is `while` it's running.
    archetypePowers(ch).forEach(p=>(Array.isArray(p.grants) ? p.grants : []).forEach(g=>add(g, p, p.rank)));
    // Decision 267: a starter-power row that runs (Adaptive Skeleton) counts at rank 1.
    starterDefs(ch).forEach(p=>(Array.isArray(p.grants) ? p.grants : []).forEach(g=>add(g, p, 1)));
    // Decision 358: working chrome adds its own, each part once; `cyberwareRules.naturalArmorCap`, when set, caps what chrome adds in all.
    chromeGrants(ch).forEach(src=>src.def.grants.forEach(g=>add(g, src.def, 1, true)));
    const counted = [...always, ...conditional.filter(c=>c.active)];
    // Grants that share a `noStack` group count once, the highest (Decision
    // 215: Iron Hide and Icebound Resilience). Only the sum reads it.
    const best = {};
    counted.forEach(c=>{ if (c.noStack && !(best[c.noStack] >= c.amount)) best[c.noStack] = c.amount; });
    let summed = counted.filter(c=>!c.noStack).reduce((n,c)=>n + c.amount, 0) + Object.values(best).reduce((n,v)=>n + v, 0);
    let baseSum = always.reduce((n,c)=>n + c.amount, 0);
    const cap = (D().cyberwareRules || {}).naturalArmorCap;
    if (typeof cap==="number" && Number.isFinite(cap) && cap>=0){
      const over = (list) => Math.max(0, list.filter(c=>c.chrome).reduce((n,c)=>n + c.amount, 0) - cap);
      summed -= over(counted.filter(c=>!c.noStack)); baseSum -= over(always);
    }
    const resAgainst = [...new Set([...(R.resAgainst||[]), ...counted.flatMap(c=>c.resAgainst)])];
    // `noStack` is honoured in `total` only: every `noStack` grant so far is
    // conditional (`while`), so `base`, the always-on sum, never holds one. An
    // always-on one would need it here too.
    return { total: summed, base: baseSum,
             always, conditional, resAgainst, ignoresAp: R.ignoresAp===true, spellApPierces: R.spellApPierces===true,
             text: R.text || "" };
  }

  // Movement (Decision 226, 0530 Movement): each pace is the live MOB times its multiplier, Jump is
  // one pace divided and rounded down (Q23). A grant of type "movement" with `while` is listed, not
  // summed: its paces are multiplied and Jump is read from the multiplied pace. A Condition flagged
  // `movement` is named, never computed (PQ7). Total: a character with no stats reads zeros.
  function movement(ch){
    const R = D().movementRules || {}, unit = txt(R.unit);
    const row = (R.stat && statTable(ch)[normStat(R.stat)]) || null;
    const mob = row && Number.isFinite(row.value) ? Math.max(0, row.value) : 0;
    const defs = (Array.isArray(R.paces) ? R.paces : []).filter(p=>isPlainObj(p) && typeof p.id==="string");
    const paces = times => defs.map(p=>({ id:p.id, name:txt(p.name), attack:Number(p.attack)||0,
      value: Math.floor(mob * (Number(p.times)||0) * (times && Object.prototype.hasOwnProperty.call(times, p.id) ? times[p.id] : 1)) }));
    const J = isPlainObj(R.jump) ? R.jump : null, div = J && Number(J.divideBy)>0 ? Number(J.divideBy) : 1;
    const jumpOf = list => J ? { name:txt(J.name), value: Math.floor(((list.find(p=>p.id===J.from)||{}).value||0) / div) } : null;
    const base = paces(null);
    const conditional = [];
    const add = (g, from) => {
      if (!isPlainObj(g) || g.type!=="movement" || !g.while) return;
      const k = Number(g.times)||0, ids = Array.isArray(g.paces) ? g.paces : [], times = {};
      ids.forEach(id=>{ times[id] = k; });
      const mine = paces(times).filter(p=>ids.includes(p.id));
      const all = base.map(p=>mine.find(m=>m.id===p.id) || p);
      conditional.push({ id:txt(g.id) || from.id, name:txt(g.name) || txt(from.name), while:txt(g.while), paces:mine, jump:jumpOf(all) });
    };
    const held = (list, lookup) => (Array.isArray(list) ? list : []).forEach(e=>{ const def = isPlainObj(e) && lookup(e.id); ((def && def.grants) || []).forEach(g=>add(g, def)); });
    held(ch && ch.advantages, advById);
    held(ch && ch.disadvantages, disById);
    const taken = new Set();
    ((((ch||{}).progression||{}).milestones||{}).major || []).forEach(m=>{ if (m && m.id) taken.add(m.id); });
    taken.forEach(id=>{ const def = majorById(ch, id); ((def && def.grants) || []).forEach(g=>add(g, def)); });
    specializationChosen(ch).forEach(o=>(o.grants||[]).forEach(g=>add(g, o)));
    archetypePowers(ch).forEach(p=>(Array.isArray(p.grants) ? p.grants : []).forEach(g=>add(g, p)));
    const conditions = conditionState(ch).active.filter(c=>c.def && c.def.movement===true)
      .map(c=>({ name:c.def.name, text:txt(c.def.movementText) }));
    return { mob, unit, paces:base, jump:jumpOf(base), conditional, conditions };
  }

  // resolveHit's stages, in the order a hit happens. Each takes what it needs
  // and returns plain values, so Session 4 can change one without the rest.

  // Which armor answers: the worn body piece, or none. Armor that isn't in
  // the catalog goes on Loadout as a custom piece -- Decision 100 retired the
  // stand-in this panel used to take, which tracked no wear.
  function hitArmor(as){
    return as.worn ? Object.assign({ source:"worn" }, as.worn) : null;
  }

  // Where it lands: the part aimed at, moved by a worn redirect (Headshot
  // Defense: head → torso). Everything downstream — coverage AND the body part
  // a Condition lands on — uses `location`, never `aimed`.
  function hitLocation(as, hit){
    const aimed = locationById(hit.location) ? hit.location : ((D().armorRules||{}).defaultHitLocation || "torso");
    const rd = as.redirects.find(r=>r.from===aimed) || null;
    return { aimed, location: rd ? rd.to : aimed, redirectedBy: rd };
  }

  // 0530 Massive: skips PROT and RES; strips DUR equal to the damage; 1 HL per
  // 10; +1 if the armor ends at 0 or there was none. Ending at 0 is scrap.
  function mitigateBypass(damage, armor, covered){
    const M = (D().damageRules||{}).massive || {};
    const intBefore = covered ? armor.integrity : null;
    const integrityLost = covered ? Math.min(damage, intBefore) : 0;
    const gone = !covered || intBefore - integrityLost <= 0;
    return { ok:true, prot:0, res:0, resSkipped:null, halved:null, absorbed:0, through:0, soaked:false, integrityLost,
             levelsLost: damage>0 ? Math.floor(damage / (M.damagePerLevel||10)) + (gone ? (M.extraLevelWhenArmorGone||0) : 0) : 0,
             scrap: covered && damage>0 && gone };
  }

  // 0530 regular: a matching Resistance halves the damage first (Decision
  // 219: rounded down, a covered part, armor that isn't Compromised or scrap,
  // AP or not), then PROT (the die rolled) + RES if the type matches and the
  // hit isn't AP and the armor isn't Compromised/scrap. Fully soaked costs DUR.
  // Everything after the halving counts from the halved damage.
  function mitigateArmor(damage, type, hit, armor, covered, head){
    let prot = 0, res = 0, resSkipped = null, halved = null, doubled = null;
    const incoming = damage;      // soaked reads what was thrown, not what the lining left
    // Decision 236: a head hit not turned aside doubles (0530), after Resistance and before PROT.
    const double = () => { if (head){ doubled = { from: damage, to: damage * 2 }; damage = doubled.to; } };
    if (!covered) double();
    if (covered){
      const roll = Math.floor(Number(hit.protRoll));
      if (hit.protRoll==null || hit.protRoll==="" || !(roll>=1)) return { ok:false, why:"Enter the PROT die you rolled." };
      if (armor.protMax && roll>armor.protMax)
        return { ok:false, why:`${armor.name} rolls ${armor.prot} for PROT, so the roll can't be more than ${armor.protMax}.` };
      prot = roll;
      const lining = !(armor.compromised || armor.scrapped) && (armor.halves||[]).find(h=>h.type===type.id);
      if (lining){ halved = { by: lining.by, from: damage, to: Math.floor(damage / 2) }; damage = halved.to; }
      double();
      if (hit.ap) resSkipped = "ap";
      else if (armor.compromised || armor.scrapped) resSkipped = "compromised";
      else if (!(armor.resAgainst||[]).includes(type.resClass)) resSkipped = "type";
      else res = armor.res;
    }
    const absorbed = Math.min(damage, prot + res), through = damage - absorbed;
    const soaked = covered && incoming>0 && through===0;
    const intBefore = covered ? armor.integrity : null;
    const integrityLost = soaked && intBefore!=null
      ? Math.min(Number((D().armorRules||{}).soakedIntegrityLoss)||0, intBefore) : 0;
    return { ok:true, prot, res, resSkipped, absorbed, through, soaked, integrityLost, levelsLost:0, scrap:false, halved, doubled };
  }

  // Decision 236: what a held trait does to Melee and Martial Arts damage that has got through. Giant's flat cut comes
  // first, then Scrapper's halving (never below its floor while something got through). A hit that isn't flagged
  // `melee` (a real boolean) is untouched. Total over a row the data or a file got wrong: it is skipped.
  function mitigateMelee(ch, through, hit, cat){
    const out = { through, taken: [] };
    if (hit.melee!==true || cat.bypassesArmor) return out;
    const rows = grants(ch).meleeTaken;
    for (const r of rows.filter(x=>x.minus!==undefined).concat(rows.filter(x=>x.halve===true))){
      if (!(out.through>0)) break;
      const to = r.halve ? Math.max(r.floor, Math.floor(out.through / 2)) : Math.max(0, out.through - r.minus);
      if (to!==out.through) out.taken.push({ name: r.name, from: out.through, to });
      out.through = to;
    }
    return out;
  }
  // Does Take a hit have a question only a held trait asks? (Decision 236, PQ10)
  // Decision 267 (HQ16): "From silver" is asked on a Withering hit only, and only of a character whose trait reads it.
  function hitAsks(ch){
    const ok = !!ch && typeof ch==="object";
    return { melee: ok && grants(ch).meleeTaken.length>0, silver: ok && Object.keys(grants(ch).witheringHalvedFrom).includes("silver") };
  }

  // Natural Armor (Decision 104): after worn armor, on any body part, when
  // the damage's class is one it answers. AP doesn't get past it (Thick
  // Skin), unless the hit is marked as a spell (Decision 219). Massive skips it, as it skips PROT and RES. `hit.natural`
  // is the ids of the conditional sources that are on (Iron Shirt).
  function mitigateNatural(ch, left, type, hit, cat){
    const n = naturalArmor(ch, hit.natural);
    const out = { total: n.total, absorbed: 0, skipped: null,
                  sources: [...n.always, ...n.conditional.filter(c=>c.active)] };
    if (!(n.total>0)) return out;
    if (cat.bypassesArmor) out.skipped = "massive";
    else if (hit.ap && !(n.ignoresAp && !(hit.spell && n.spellApPierces))) out.skipped = "ap";
    else if (!n.resAgainst.includes(type.resClass)) out.skipped = "type";
    else out.absorbed = Math.min(left, n.total);
    return out;
  }

  // 0540's consequences of taking damage, hit or not: At Zero, and the Death
  // Mark while Dying. Turn Reset's ongoing damage shares this. Shock doesn't:
  // 0540 asks it of "a single hit", and a Bleeding tick isn't one.
  function isDying(ch){
    const dyingId = ((D().damageRules||{}).whileDying||{}).condition;
    return !!dyingId && (((ch||{}).trackers||{}).conditions||[]).some(e=>e && e.id===dyingId);
  }
  function damagePrompts(ch, before, after){
    const DR = D().damageRules || {};
    const tookDamage = after.damage>before.damage || after.massive>before.massive;
    const dying = isDying(ch);
    const freePass = (DR.atZero||{}).freePass;
    // Decision 224 (Q19): damage that gets through asks for a WILL Essence check on each held
    // spell. The sheet only asks; Let go is the player's press, never ours.
    const hs = tookDamage ? heldSpells(ch) : null, R = concentrationRules();
    return { tookDamage, dying,
      concentration: hs && hs.held.length ? { spells: hs.held, text: (R && (hs.held.length>1 && R.eachCheckText ? R.eachCheckText : R.checkText)) || "" } : null,
      atZero: tookDamage && after.down && !dying
        ? Object.assign({}, DR.atZero, { freePassHeld: !!(freePass && ((ch||{}).advantages||[]).some(a=>a && a.id===freePass.advantage)) })
        : null,
      deathMark: tookDamage && dying ? DR.whileDying : null };
  }
  // A hit adds Shock, and the Conditions it can cause (its type's `inflicts`
  // plus its category's), to those.
  function hitPrompts(ch, type, cat, before, after){
    const DR = D().damageRules || {};
    const lostThisHit = after.lost - before.lost;
    const d = damagePrompts(ch, before, after);
    const shockAt = Math.ceil(before.levels * ((DR.shock||{}).fractionOfMaxLevels ?? 0.5));
    const offered = d.tookDamage ? [...new Set([...(type.inflicts||[]), ...(cat.inflicts||[])])].filter(id=>conditionById(id)) : [];
    return { lostThisHit, tookDamage: d.tookDamage, dying: d.dying, prompts: {
      shock: d.tookDamage && !after.down && shockAt>0 && lostThisHit >= shockAt
        ? Object.assign({ threshold: shockAt }, DR.shock) : null,
      atZero: d.atZero, deathMark: d.deathMark, concentration: d.concentration,
      conditions: offered, always: (type.always||[]).filter(id=>offered.includes(id))
    } };
  }

  // Pure: what a hit WOULD do (plan P6). Returns the breakdown, the patch and
  // the prompts; applyHit() is the only thing that writes. `hit`:
  //   { damage, damageType, category, ap, spell, location, protRoll }
  // `spell` matters only with `ap`, and only to Natural Armor (Decision 219).
  // How a category resolves is data: `bypassesArmor` takes the Massive path,
  // `recordsWithering` marks what got through, `inflicts` adds Conditions.
  function resolveHit(ch, hit){
    hit = hit || {};
    const damage = Math.floor(Number(hit.damage));
    if (hit.damage==null || hit.damage==="" || !(damage>=0)) return { ok:false, why:"Enter the damage." };
    const type = damageTypeById(hit.damageType);
    if (!type) return { ok:false, why:"Choose a damage type." };
    const category = hit.category || "regular";
    const cat = damageCategoryById(category);
    if (!cat) return { ok:false, why:"Choose Regular, Withering or Massive." };

    const as = armorState(ch);
    const armor = hitArmor(as);
    const where = hitLocation(as, hit);
    const covered = !!armor && armor.coverage.includes(where.location);
    // Decision 236: Regular only, and only a head that was not turned aside; Thick Skull answers it.
    const headHit = where.location==="head" && !where.redirectedBy && !cat.bypassesArmor && !cat.recordsWithering;
    const skull = headHit ? grants(ch).headIgnoredBy : null;
    // Decision 267: a ticked running power that makes Physical damage (not `magical`) nothing answers first. Nothing gets
    // through, so there is no PROT to ask for and no armor to wear: the hit is the zero hit.
    const ids = x => Array.isArray(x) ? x.filter(v=>typeof v==="string") : [];
    const answers = hitAnswers(ch), ticked = new Set(ids(hit.powers));
    const immune = type.magical!==true ? answers.immune.find(x=>ticked.has(x.id)) || null : null;
    const m = immune ? { ok:true, prot:0, res:0, resSkipped:null, halved:null, absorbed:0, through:0, soaked:false, integrityLost:0, levelsLost:0, scrap:false, doubled:null }
      : cat.bypassesArmor ? mitigateBypass(damage, armor, covered)
                          : mitigateArmor(damage, type, hit, armor, covered, headHit && !skull);
    if (!m.ok) return m;
    const nat = immune ? { total:0, absorbed:0, skipped:null, sources:[] } : mitigateNatural(ch, m.through, type, hit, cat);
    // Decision 267 (HQ12): after armor and Natural Armor, on magical damage that got through: Odin's Aegis, then Null Field.
    let left = m.through - nat.absorbed, reactBy = null, absorbedBy = null, sfrSpend = 0, running = null;
    // A row marked `magical` answers magical types only; one that isn't answers any.
    const applies = x => !x.magical || type.magical===true;
    if (!immune){
      const reacts = answers.react.filter(x=>applies(x) && ids(hit.react).includes(x.id));
      // Ken, 2026-11-05: a tick that cuts nothing costs nothing, so the pool refuses only a react that would spend.
      for (const x of reacts){
        if (!(left>0)) break;
        if (!x.can.ok) return { ok:false, why:x.can.why };
        const to = Math.max(0, left - x.minus);
        reactBy = { id:x.id, name:x.name, from:left, to, sfr:x.sfr }; sfrSpend += x.sfr; left = to;
      }
      for (const x of answers.absorb.filter(y=>applies(y) && ticked.has(y.id))){
        if (!(left>0)) break;
        const take = Math.min(left, x.left), usedAfter = x.used + take;
        if (!absorbedBy) absorbedBy = { id:x.id, name:x.name, from:left, to:left - take, absorbed:take, usedAfter, usedUp: usedAfter>=x.cap };
        running = (running || runEntries(ch)).map(e=>e.id===x.id ? Object.assign(keepEntry(e), { used:usedAfter }) : keepEntry(e)).filter(e=>!(e.id===x.id && usedAfter>=x.cap));
        left -= take;
      }
    }
    const mel = mitigateMelee(ch, left, hit, cat);
    let through = mel.through;
    // Decision 223: Wither Ward halves Withering last, after armor and Natural Armor, never below 1.
    const ward = cat.recordsWithering && through > 0 ? grants(ch).witheringHalvedBy : null;
    let witherHalved = null;
    if (ward){ const to = Math.max(1, Math.floor(through / 2)); witherHalved = { by:ward, from:through, to }; through = to; }
    // Decision 267 (HQ16): Silverscar halves Withering from silver, after Wither Ward if both hold, never below 1.
    const silverBy = cat.recordsWithering && hit.silver===true && through > 0 ? grants(ch).witheringHalvedFrom.silver : null;
    let silverHalved = null;
    if (silverBy){ const to = Math.max(1, Math.floor(through / 2)); silverHalved = { by:silverBy, from:through, to }; through = to; }

    const before = hlState(ch);
    const after = hlState(ch, { damage: before.damage + through,
                                massiveLevels: Math.min(before.levels, before.massive + m.levelsLost) });
    const c = hitPrompts(ch, type, cat, before, after);
    const notes = [];
    if (type.flagged && type.playerNote) notes.push(type.playerNote);
    // A Resistance (it has `halves`) says its piece in Loadout; on a hit it would speak only if
    // it governed the damage, which Freezing never does yet (F42).
    if (covered) armor.upgrades.forEach(u=>{
      const g = upgradeById(u); if (g && g.flagged && g.playerNote && (!g.halves || g.halves.includes(type.id)) && !notes.includes(g.playerNote)) notes.push(g.playerNote);
    });

    const intBefore = covered ? armor.integrity : null;
    const t = ((ch||{}).trackers) || {};
    return {
      ok: true, damage, type, category, cat, bypassesArmor: !!cat.bypassesArmor, ap: !!hit.ap,
      location: where.location, aimed: where.aimed, redirectedBy: where.redirectedBy, covered,
      armor: armor ? { source: armor.source, name: armor.name, prot: armor.prot, res: armor.res,
                       integrityBefore: intBefore, integrityAfter: intBefore==null ? null : intBefore - m.integrityLost,
                       integrityMax: armor.integrityMax ?? null, compromised: !!armor.compromised } : null,
      prot: m.prot, res: m.res, resSkipped: m.resSkipped, halved: m.halved, absorbed: m.absorbed, through, witherHalved,
      doubled: m.doubled || null, headIgnoredBy: skull || null, taken: mel.taken,
      immuneBy: immune ? immune.name : null, reactBy, absorbedBy, silverHalved,
      natural: { total: nat.total, absorbed: nat.absorbed, skipped: nat.skipped, sources: nat.sources },
      soaked: m.soaked, integrityLost: m.integrityLost, levelsLost: m.levelsLost, scrap: m.scrap,
      before, after, lostThisHit: c.lostThisHit, tookDamage: c.tookDamage,
      patch: {
        damage: after.damage, massiveLevels: after.massive,
        witheringDamage: nonNegInt(t.witheringDamage) + (cat.recordsWithering ? through : 0),
        armor: covered && (m.integrityLost>0 || m.scrap)
          ? { index: armor.index, integrityLoss: armor.integrityLoss + m.integrityLost, scrapped: armor.scrapped || m.scrap }
          : null,
        deathMark: c.tookDamage && c.dying,
        running, sfrSpend
      },
      prompts: c.prompts,
      notes
    };
  }

  // The one writer. Re-resolves from the same inputs rather than trusting a
  // stored preview, so a stale dialog can't write stale numbers. `choices`:
  //   { shock: "pass"|"fail", atZero: "pass"|"fail", conditions: [id | {id, location}] }
  // Conditions go through addCondition(), so its no-duplicates rule holds.
  function applyHit(ch, hit, choices){
    const r = resolveHit(ch, hit);
    if (!r.ok) return r;
    choices = choices || {};
    const t = ch.trackers, p = r.patch, massiveWas = hlState(ch).massive;
    t.damage = p.damage; t.massiveLevels = p.massiveLevels; t.witheringDamage = p.witheringDamage;
    if (p.massiveLevels>massiveWas) chromeTrauma(ch, "massive");   // Decision 356: a Health Level lost to Massive Damage
    if (p.running) t.running = p.running;
    // Odin's Aegis's cost goes through the one writer that counts a round (Decision 225, 267).
    const panel = p.sfrSpend>0 ? sfrTrackerPanel(ch) : null;
    if (panel) adjustPanelTracker(ch, panel.id, p.sfrSpend);
    if (p.armor && ch.armor[p.armor.index]){
      ch.armor[p.armor.index].integrityLoss = p.armor.integrityLoss;
      if (p.armor.scrapped) ch.armor[p.armor.index].scrapped = true;
    }
    const want = [];
    if (r.prompts.shock && choices.shock==="fail") want.push(...(r.prompts.shock.onFail||[]));
    if (r.prompts.atZero && choices.atZero==="pass") want.push(...(r.prompts.atZero.onPass||[]));
    if (r.prompts.atZero && choices.atZero==="fail") want.push(...(r.prompts.atZero.onFail||[]));
    // A body-part Condition from a hit lands where the HIT landed — after any
    // redirect — whatever the caller passed. The engine owns that, not the UI.
    (choices.conditions||[]).forEach(c=>{
      const id = typeof c==="string" ? c : (c && c.id);
      if (!r.prompts.conditions.includes(id)) return;
      want.push((conditionById(id)||{}).location ? { id, location: r.location } : { id });
    });
    const added = [], skipped = [];
    for (const w of want){
      const e = typeof w==="string" ? { id:w } : w;
      (addCondition(ch, e).ok ? added : skipped).push(e.id);
    }
    if (p.deathMark){
      const i = t.conditions.findIndex(e=>e && e.id===r.prompts.deathMark.condition);
      if (i>=0) setConditionMarks(ch, i, (Number(t.conditions[i].marks)||0) + 1);
    }
    return { ok:true, result:r, added, skipped };
  }

  // ── Loadout & recovery (combat plan Session 4, Decision 100) ─────────
  // Writers change stored inputs only, and the UI wraps each in commit(), so
  // every one is a single undoable action. The player rolls every die (plan
  // P1): a function that takes a roll checks the number fits the die.
  const weaponDefById = byId("weapons");
  const listOf = (ch, kind) => Array.isArray(ch && ch[kind]) ? ch[kind] : [];
  const priceOf = def => (typeof def.cost==="number" && def.cost>0) ? def.cost : null;
  const equipmentById = byId("equipment");
  const loadoutDef = (kind, id) => kind==="armor" ? armorDefById(id) : kind==="weapons" ? weaponDefById(id)
                                 : kind==="gear" ? equipmentById(id) : null;
  function checkRoll(die, roll, what){
    const max = dieMax(die), n = Math.floor(Number(roll));
    if (roll==null || roll==="" || !(n>=1)) return { ok:false, why:`Enter the ${what} you rolled.` };
    if (max && n>max) return { ok:false, why:`That's a ${die}, so the roll can't be more than ${max}.` };
    return { ok:true, value:n };
  }

  // "BOD+3" is "calculated by adding the BOD score to the bonus" (0530): BOD 5
  // does 8. A number is fixed damage, and so is a string of digits (a written-in
  // weapon's "8", Decision 247); anything else ("6/round") stays text.
  function weaponDamage(ch, d){
    if (typeof d==="number") return { value:d, formula:null };
    if (typeof d==="string" && /^\s*\d+\s*$/.test(d)) return { value:Number(d), formula:null };
    const m = /^\s*([A-Za-z]+)\s*\+\s*(\d+)\s*$/.exec(String(d==null ? "" : d));
    const stat = m && normStat(m[1]);
    // "BOD+0" reads "BOD" (Decision 290). "+n" stays required: a bare word is text, and "EMP" is a stat (the EG-3's damage).
    if (stat) return { value: statTable(ch)[stat].value + Number(m[2]), formula: Number(m[2])===0 ? stat : `${stat}+${m[2]}` };
    return { value:null, formula: d==null || d==="" ? null : String(d) };
  }

  // A written-in weapon's four picks (Decision 247): a weapon type (its
  // Skill), a damage type, a range band and an ACC. Each is real or it reads
  // as empty, from a file and from a call. Returns the stored value, or
  // undefined when it isn't one. Decision 249 adds a fifth, its fire modes: a
  // set of `weaponRules.rofModes` ids, kept in the data's order.
  const CUSTOM_WEAPON_PICKS = ["category", "damageType", "range", "acc", "rofModes"];
  function customWeaponPick(field, v){
    if (field==="rofModes"){
      const modes = (D().weaponRules||{}).rofModes||[];
      if (!Array.isArray(v) || !v.length || !v.every(x=>typeof x==="string" && modes.some(m=>m.id===x))) return undefined;
      return modes.filter(m=>v.includes(m.id)).map(m=>m.id);
    }
    if (field==="category") return typeof v==="string" && (D().weaponCategories||[]).some(c=>c.id===v) ? v : undefined;
    if (field==="damageType") return typeof v==="string" && (D().damageTypes||[]).some(t=>t.id===v && !t.magical) ? v : undefined;
    if (field==="range") return typeof v==="string" && ((D().weaponRules||{}).rangeBands||[]).includes(v) ? v : undefined;
    if (field==="acc") return typeof v==="number" && Number.isInteger(v) && v>=0 ? v : undefined;
    return undefined;
  }
  const customText = v => typeof v==="string" && v.trim() ? v : null;
  // Its RoF reads from the ticked modes, else from the text typed before they existed.
  const customRof = e => { const m = customWeaponPick("rofModes", e.rofModes); return m ? m.join("/") : customText(e.rof); };
  function customWeaponLine(ch, e){
    const category = customWeaponPick("category", e.category)||null;
    const def = category && (D().weaponCategories||[]).find(c=>c.id===category);
    const sk = def && def.skill && skillById(def.skill) ? skillLine(ch, def.skill) : null;
    const dmg = weaponDamage(ch, typeof e.damage==="string" || Number.isFinite(e.damage) ? e.damage : "");
    const dt = customWeaponPick("damageType", e.damageType);
    const acc = customWeaponPick("acc", e.acc);
    return { category,
             skill: sk ? { id:sk.def.id, name:sk.def.name, trained:sk.trained } : null,
             attack: sk ? sk.checkBonus : null, acc: acc==null ? null : acc, accPicked: acc==null ? null : acc,   // accPicked: the stored pick, before any worn bonus
             damage: dmg.value, damageFormula: dmg.formula,
             damageType: dt ? damageTypeById(dt).name : null,
             range: customWeaponPick("range", e.range)||null, rof: customRof(e), capacity: customText(e.capacity),
             typeText: category ? null : customText(e.type), tags: [], features: [] };
  }
  // One pick on a written-in weapon. "" or null clears it. A refusal writes nothing.
  function setCustomWeapon(ch, index, field, value){
    const e = ch && typeof ch==="object" ? listOf(ch, "weapons")[index] : null;
    if (!e || typeof e!=="object") return { ok:false, why:"That weapon isn't on the sheet." };
    if (!e.custom && e.id) return { ok:false, why:"Only a weapon you wrote in can be changed here." };
    if (!CUSTOM_WEAPON_PICKS.includes(field)) return { ok:false, why:"That can't be changed here." };
    if (value==="" || value==null || (field==="rofModes" && Array.isArray(value) && !value.length)){ delete e[field]; return { ok:true, field, value:null }; }
    const v = customWeaponPick(field, value);
    const modeNames = ((D().weaponRules||{}).rofModes||[]).map(m=>m.name);
    if (v===undefined) return { ok:false, why: field==="rofModes" ? `Pick from ${modeNames.length>1 ? modeNames.slice(0, -1).join(", ")+" and "+modeNames[modeNames.length-1] : modeNames.join("")}.`
      : field==="acc" ? "ACC is a whole number, 0 or more."
      : field==="category" ? "Pick one of the weapon types." : field==="damageType" ? "Pick one of the damage types listed." : "Pick one of the range bands." };
    e[field] = v;
    return { ok:true, field, value:v };
  }

  // Everything a player reads off the sheet to make an attack with a catalog
  // weapon. The attack total is the skill's, so Pain and Conditions are in it;
  // ACC is apart because only Single fire adds it (0530). A custom weapon
  // attacks with its type's Skill, with the damage, damage type, range and
  // ACC the player picked or typed (Decision 247).
  // A weapon's class (Decision 248), read from the data and never stored: `melee` is its Skill's flag (a grenade's Skill
  // is Melee), `damageClass` the `resClass` of its damage type when that is kinetic or energy. A catalog weapon's
  // `damageType` is the book's word, so it is read as a damage type's NAME; one that names none reads its `style`
  // instead (each word, split on "/", a type's name, all of one class). A written-in weapon stores the type's id
  // and its Skill is its weapon type's. `melee` is null with no Skill; null for a row that isn't there.
  const byDamageTypeName = n => (D().damageTypes||[]).find(t=>isPlainObj(t) && t.name===n) || null;
  const classOfType = type => { const c = isPlainObj(type) ? type.resClass : null; return c==="kinetic" || c==="energy" ? c : null; };
  function weaponClass(ch, index){
    const e = listOf(ch, "weapons")[index];
    if (!isPlainObj(e)) return null;
    let skillId = null, type = null;
    if (e.custom || !e.id){
      const cat = customWeaponPick("category", e.category), c = cat && (D().weaponCategories||[]).find(x=>x.id===cat);
      skillId = c ? c.skill : null;
      const dt = customWeaponPick("damageType", e.damageType);
      type = dt ? damageTypeById(dt) : null;
    } else {
      const def = weaponDefById(e.id);
      if (!def) return null;
      skillId = def.skill;
      const byName = byDamageTypeName;
      type = typeof def.damageType==="string" ? byName(def.damageType) : null;
      if (!type && typeof def.style==="string"){
        const words = def.style.split("/").map(w=>byName(w.trim()));
        if (words.every(Boolean) && new Set(words.map(t=>t.resClass)).size===1) type = words[0];
      }
    }
    const sk = skillId ? skillById(skillId) : null;
    return { melee: sk ? sk.melee===true : null, damageClass: classOfType(type) };
  }
  // The worn and in-use `weaponBonus`es that reach this weapon (Decision 248), each { to, amount, from }. It reaches by
  // `class` (melee, ranged, kinetic, energy), by `feature` (a string a catalog weapon's features carry, matched whole;
  // a written-in row's `features` is text, so no feature reaches it), or by both, when it must match both. Neither, or
  // an unknown class or `to`, reaches nothing. They add into `acc` (a null acc becomes the amount) and into a numeric
  // `damage`; a text damage keeps its text and the bonus is still listed.
  const BONUS_CLASSES = ["melee", "ranged", "kinetic", "energy"];
  function applyWeaponBonuses(ch, index, line, features){
    return applyBonusesFor(ch, weaponClass(ch, index), line, features);
  }
  // The same reach for a class however it was read: a loadout row's (above) or a natural line's (Decision 290).
  function applyBonusesFor(ch, cls, line, features){
    line.bonuses = [];
    if (!cls) return line;
    for (const { def } of wornGrants(ch)) for (const g of def.grants){
      if (g.type!=="weaponBonus" || (g.to!=="acc" && g.to!=="damage")) continue;
      const hasClass = g.class!==undefined, hasFeature = g.feature!==undefined;
      if (!hasClass && !hasFeature) continue;
      if (hasClass && !(BONUS_CLASSES.includes(g.class) && (g.class==="melee" ? cls.melee===true : g.class==="ranged" ? cls.melee===false : cls.damageClass===g.class))) continue;
      if (hasFeature && !(typeof g.feature==="string" && features.includes(g.feature))) continue;
      if (g.to==="acc") line.acc = (line.acc||0) + g.amount;
      else if (typeof line.damage==="number") line.damage += g.amount;
      line.bonuses.push({ to:g.to, amount:g.amount, from:def.name });
    }
    return line;
  }
  // ── A Major on one weapon or armor row (Decision 263) ──
  // A General Major whose data has `row` goes on one row of its `kind`, kept as its id in that row's `majors` (never
  // an index: rows move when one is removed). Held is computed: a row names the Major, and it counts only while the
  // character holds it. A `follows` Major (Iconic, Legendary) is never placed; it adds to the row of the Major it
  // follows. Its `row.grants` are read here and nowhere else, so none reaches a Skill's row.
  const majorsOn = e => Array.isArray(e && e.majors) ? [...new Set(e.majors.filter(x=>typeof x==="string"))] : [];
  const rowMajorDefs = () => (D().milestones.majorGeneral||[]).filter(m=>isPlainObj(m) && isPlainObj(m.row));
  const writtenIn = e => isPlainObj(e) && (e.custom===true || !e.id);
  function loadoutName(kind, e, index){
    const n = kind==="weapons" ? (writtenIn(e) ? String(e.name||"") : (weaponDefById(e.id)||{ name:String(e.id) }).name)
                               : armorPiece(e, index).name;
    return n || (kind==="weapons" ? "Unnamed weapon" : "Unnamed armor");
  }
  // The held Majors that apply to this row, those placed on it and then those that follow one of them.
  function rowMajors(ch, kind, index){
    const e = listOf(ch, kind)[index];
    if (!isPlainObj(e)) return [];
    const held = new Set(majorTakenIds(ch)), defs = rowMajorDefs(), here = [];
    for (const id of majorsOn(e)){
      const m = defs.find(x=>x.id===id);
      if (!m || m.row.kind!==kind || !held.has(id) || m.row.follows) continue;
      if (m.row.catalog && writtenIn(e)) continue;
      if (m.row.slot && armorPiece(e, index).slot!==m.row.slot) continue;
      here.push(m);
    }
    for (const m of defs) if (held.has(m.id) && typeof m.row.follows==="string" && here.some(x=>x.id===m.row.follows)) here.push(m);
    return here;
  }
  function applyWeaponMajors(ch, index, line){
    line.kickers = []; line.majors = [];
    for (const m of rowMajors(ch, "weapons", index)){
      let applied = false;
      for (const g of Array.isArray(m.row.grants) ? m.row.grants : []){
        if (!isPlainObj(g)) continue;
        if (g.type==="weaponBonus" && (g.to==="acc" || g.to==="damage") && goodWhole(g.amount)){
          if (g.to==="acc") line.acc = (line.acc||0) + g.amount;
          else if (typeof line.damage==="number") line.damage += g.amount;
          line.bonuses.push({ to:g.to, amount:g.amount, from:txt(m.name) });
          applied = true;
        } else if (g.type==="modSlots" && goodWhole(g.amount) && line.modSlots){
          line.modSlots.slots += g.amount;
          line.modSlots.free = Math.max(0, line.modSlots.slots - line.modSlots.used);
          applied = true;
        } else if (g.type==="kicker" && goodDie(g)){
          // "If a +1d4 already applies, it increases to +1d6": the 1d4 that counts is one on this weapon's own Skill.
          let die = g.die, instead = [];
          if (typeof g.over==="string" && typeof g.becomes==="string" && KICKER_DIE.test(g.becomes) && line.skill){
            for (const { g: k, ids } of traitRows(ch)){
              if (k.type!=="kicker" || !goodDie(k) || k.die!==g.over || !ids.includes(line.skill.id)) continue;
              const when = whenOf(k);
              if (when===false) continue;
              if (when===undefined){ die = g.becomes; instead = []; break; }
              instead.push({ die:g.becomes, whenText:when });
            }
          }
          line.kickers.push(instead.length ? { die, from:txt(m.name), instead } : { die, from:txt(m.name) });
          applied = true;
        }
      }
      if (applied) line.majors.push({ id:m.id, name:txt(m.name) });
    }
    // Mods left without a slot (the Major that gave them was removed) are named, and no new one fits.
    if (line.modSlots && line.modSlots.used>line.modSlots.slots) line.modSlots.over = line.modSlots.used - line.modSlots.slots;
    return line;
  }
  // Custom Fit: a body piece's PROT die moves up the book's ladder, stopping at its last. `protBase` keeps the die
  // before it. A die the ladder doesn't hold (a written-in "2d6") is left as typed.
  function applyArmorMajors(ch, p){
    p.protBase = p.prot; p.majors = [];
    const ladder = Array.isArray((D().armorRules||{}).protDice) ? D().armorRules.protDice : [];
    for (const m of rowMajors(ch, "armor", p.index)){
      let applied = false;
      for (const g of Array.isArray(m.row.grants) ? m.row.grants : []){
        if (!isPlainObj(g) || g.type!=="protStep" || !goodWhole(g.amount) || p.protMax==null) continue;
        const at = ladder.findIndex(d=>dieMax(d)===p.protMax);
        if (at<0) continue;
        p.prot = ladder[Math.min(at + g.amount, ladder.length - 1)];
        p.protMax = dieMax(p.prot);
        applied = true;
      }
      if (applied) p.majors.push({ id:m.id, name:txt(m.name) });
    }
    return p;
  }
  // Where each held row Major is, in the order they were taken: `index` and `rowName` are null when it is on no row.
  // A `follows` Major reads the row of the one it follows (null when that one isn't held or isn't placed).
  function majorRows(ch){
    const out = [];
    if (!isPlainObj(ch)) return out;
    const taken = majorTakenIds(ch), held = new Set(taken), defs = rowMajorDefs();
    for (const id of held){
      const def = defs.find(x=>x.id===id);
      if (!def) continue;
      const base = def.row.follows ? defs.find(x=>x.id===def.row.follows) : def;
      const kind = base ? base.row.kind : null;
      let index = null, rowName = null;
      if (base && held.has(base.id) && (kind==="weapons" || kind==="armor")){
        const list = listOf(ch, kind), at = list.findIndex(e=>isPlainObj(e) && majorsOn(e).includes(base.id));
        if (at>=0){ index = at; rowName = loadoutName(kind, list[at], at); }
      }
      out.push({ id, name:txt(def.name), kind: kind || null, index, rowName, follows: def.row.follows || null });
    }
    return out;
  }
  // Puts a held Major on the row at `index`, or takes it off (null). It leaves every other row of its kind, and
  // `moved` is the name of the row it left. A refusal writes nothing.
  function setMajorRow(ch, id, index){
    if (!isPlainObj(ch)) return { ok:false, why:"That isn't on the sheet." };
    if (typeof id!=="string" || !majorTakenIds(ch).includes(id)) return { ok:false, why:"Take it on Progression first." };
    const defs = rowMajorDefs(), def = defs.find(x=>x.id===id);
    if (!def || (def.row.kind!=="weapons" && def.row.kind!=="armor" && !def.row.follows)) return { ok:false, why:"That Milestone doesn't go on a weapon or armor." };
    if (def.row.follows){
      const to = defs.find(x=>x.id===def.row.follows);
      return { ok:false, why:`It follows ${to ? txt(to.name) : "another Major"}: put that one on a weapon.` };
    }
    const kind = def.row.kind, list = listOf(ch, kind);
    const holders = list.map((e, i)=>isPlainObj(e) && majorsOn(e).includes(id) ? i : -1).filter(i=>i>=0);
    if (index!==null){
      const e = Number.isInteger(index) ? list[index] : null;
      if (!isPlainObj(e)) return { ok:false, why:`That ${kind==="weapons" ? "weapon" : "armor"} isn't on the sheet.` };
      if (def.row.catalog && writtenIn(e)) return { ok:false, why:"A weapon you wrote in takes no mods." };
      if (def.row.slot && armorPiece(e, index).slot!==def.row.slot) return { ok:false, why:`${txt(def.name)} goes on body armor.` };
      const ladder = (D().armorRules||{}).protDice;
      if ((def.row.grants||[]).some(g=>isPlainObj(g) && g.type==="protStep") && !(Array.isArray(ladder) && ladder.some(d=>dieMax(d)===armorPiece(e, index).protMax)))
        return { ok:false, why:"Custom Fit needs a PROT that's one die, like 1d6." };
    }
    // Its slots go when it leaves a row, and a mod can't be left without a slot (Decision 263).
    if ((def.row.grants||[]).some(g=>isPlainObj(g) && g.type==="modSlots"))
      for (const at of holders){
        if (at===index) continue;
        const own = Number((weaponDefById(list[at].id)||{}).mods)||0, used = (weaponLine(ch, at).modSlots||{}).used||0;
        if (used>own){
          const n = used - own;
          return { ok:false, why:`Take ${n} slot${n===1 ? "" : "s"} of mods off first: ${txt(def.name)}'s slots are in use.` };
        }
      }
    const moved = holders.length && !(holders.length===1 && holders[0]===index) ? loadoutName(kind, list[holders[0]], holders[0]) : null;
    list.forEach(e=>{
      if (!isPlainObj(e) || !majorsOn(e).includes(id)) return;
      const rest = majorsOn(e).filter(x=>x!==id);
      if (rest.length) e.majors = rest; else delete e.majors;
    });
    if (index!==null){ const e = list[index]; e.majors = majorsOn(e).concat(id); }
    return { ok:true, moved };
  }
  // ── A power on a weapon line (Decision 292) ──
  // A held power's `attackMod` grant reaches the lines whose `kind` it names, or with `class: "melee"` every melee line (Decision
  // 248's class: the natural lines, the Ancient Weapon, a carried melee weapon) except a category the rules leave out (grenades).
  // damage and rounds are plus + perRank × (rank − 1). A power that isn't running is a mark and moves nothing (Decision 104); one that
  // runs (Decision 266) is applied. The one place a power reaches a line. `line` is { kind, melee, category, off }. Total.
  // The category a weapon row is in (a catalog weapon's, or a written-in one's picked type), or null.
  function weaponCategory(ch, index){
    const e = listOf(ch, "weapons")[index];
    if (!isPlainObj(e)) return null;
    if (e.custom || !e.id) return customWeaponPick("category", e.category) || null;
    const def = weaponDefById(e.id);
    return def && typeof def.category==="string" ? def.category : null;
  }
  const weaponReach = (ch, index) => Object.assign({ kind:null, category:weaponCategory(ch, index) }, weaponClass(ch, index));
  const attackModRules = () => { const r = (D().weaponRules||{}).attackMods; return isPlainObj(r) ? r : {}; };
  const modAt = (o, rank) => isPlainObj(o) ? finiteOr0(o.plus) + finiteOr0(o.perRank) * Math.max(0, rank - 1) : 0;
  function attackMods(ch, line){
    const out = { marks:[], applied:[] };
    if (!isPlainObj(line) || line.off) return out;
    const R = attackModRules(), left = Array.isArray(R.excludeCategories) ? R.excludeCategories : [];
    const held = traitGrants(ch, "attackMod").filter(({ g })=>{
      const byKind = Array.isArray(g.kinds), byClass = g.class==="melee";
      if (byKind===(g.class!==undefined)) return false;
      if (byKind) return typeof line.kind==="string" && g.kinds.includes(line.kind);
      return byClass && line.melee===true && !(typeof line.category==="string" && left.includes(line.category));
    });
    if (!held.length) return out;
    const running = runningPowers(ch);
    for (const { g, name, id, rank } of held){
      const amount = Math.max(0, Math.floor(modAt(g.damage, rank))), n = Math.max(0, Math.floor(modAt(g.rounds, rank)));
      const rounds = n>=1 ? fillTag(n===1 ? R.roundText : R.roundsText, { n }) : null;
      const said = typeof g.text==="string" && g.text ? fillTag(g.text, { rounds }) : null;
      const dmg = amount ? fillTag(R.damageText, { n:amount }) : null;
      const type = typeof g.damageType==="string" && byDamageTypeName(g.damageType) ? g.damageType : null;
      if (running.some(r=>r.id===id)){
        const text = said ? fillTag(R.runningText, { effects:said, from:name }) : null;
        if (amount || type || text) out.applied.push({ from:name, amount, damageType:type, text });
      } else {
        const text = fillTag(R.markText, { effects:[dmg, said].filter(Boolean).join(", "), whenText:txt(g.whenText) });
        if (text) out.marks.push({ from:name, applies:true, running:false, text });
      }
    }
    return out;
  }
  // What a running power does to the line: its damage joins the number and `bonuses`, its type replaces the line's.
  function applyAttackMods(line, mods){
    for (const a of mods.applied){
      if (a.amount){
        if (typeof line.damage==="number") line.damage += a.amount;
        line.bonuses = (Array.isArray(line.bonuses) ? line.bonuses : []).concat({ to:"damage", amount:a.amount, from:a.from });
      }
      if (a.damageType) line.damageType = a.damageType;
    }
    return mods.marks.concat(mods.applied.filter(a=>a.text).map(a=>({ from:a.from, applies:true, running:true, text:a.text })));
  }
  // ── A counted weapon (PT29, Decision 387) ──
  // A weapon whose category is `counted` stores how many you carry as `qty`; absent is one, and 0 is none. A written-in one
  // whose typed capacity reads as rounds keeps them instead, so it never shows both; words or "0" give no rounds, so it counts.
  // null for a weapon that isn't counted.
  const countedCategory = id => (D().weaponCategories||[]).some(c=>c.id===id && c.counted===true);
  const wholeCount = v => Math.max(0, Math.floor(_num(v, 0)));   // not finite, words or an object is 0; "3" is 3, as everywhere _num reads
  const qtyOf = e => e.qty==null ? 1 : wholeCount(e.qty);
  function countOf(ch, index, e){
    if (!countedCategory(weaponCategory(ch, index))) return null;
    if ((e.custom || !e.id) && roundsOf(e.capacity, e)) return null;
    return qtyOf(e);
  }
  function weaponLine(ch, index){
    const e = listOf(ch, "weapons")[index];
    if (!e || typeof e!=="object") return null;
    const notes = typeof e.notes==="string" ? e.notes : "";
    if (e.custom || !e.id){
      const line = Object.assign({ index, custom:true, name:String(e.name||""), notes },
        customWeaponLine(ch, e), { rounds: roundsOf(e.capacity, e), count: countOf(ch, index, e) });
      line.fireModes = fireModesOf(line.rof);
      loadedAndReloadFrom(ch, line, e);
      applyWeaponBonuses(ch, index, line, []);
      applyWeaponMajors(ch, index, line);
      line.conditional = applyAttackMods(line, attackMods(ch, weaponReach(ch, index)));
      return line;
    }
    const def = weaponDefById(e.id);
    if (!def) return { index, missing:true, name:String(e.id), notes };
    const line = Object.assign({ index, notes }, weaponDefLine(ch, def));
    // W16: what's installed changes the line. A mod's tags join the
    // weapon's, its damage bonus adds to every hit, and a sight's ACC is
    // carried apart as `aimed`, since it's for aimed shots, not Single fire.
    const mods = modsOf(e).map(id=>weaponModById(id)).filter(Boolean);
    line.mods = mods.map(m=>({ id:m.id, slots:Number(m.slots)||0, description:m.description||"" }));
    line.modSlots = { slots: Number(def.mods)||0, used: mods.reduce((n,m)=>n+(Number(m.slots)||0),0) };
    line.modSlots.free = Math.max(0, line.modSlots.slots - line.modSlots.used);
    const bonus = mods.reduce((n,m)=>n+(Number(m.damageBonus)||0),0);
    if (bonus){ line.damageBonus = bonus; if (line.damage!=null) line.damage += bonus; }
    line.tags = [...new Set([...line.tags, ...mods.flatMap(m=>m.grantsTags||[])])];
    const sights = mods.filter(m=>m.aimedAcc && !m.aimedAt), far = mods.filter(m=>m.aimedAcc && m.aimedAt);
    line.aimed = [];
    if (sights.length) line.aimed.push({ acc: sights.reduce((n,m)=>n+m.aimedAcc,0), by: sights.map(m=>m.id), when:null });
    far.forEach(m=>line.aimed.push({ acc:m.aimedAcc, by:[m.id], when:m.aimedAt,
      instead: (m.notWith||[]).filter(x=>sights.some(g=>g.id===x)) }));
    line.rounds = roundsOf(def.capacity, e);
    line.count = countOf(ch, index, e);
    line.fireModes = fireModesOf(def.rof);
    loadedAndReloadFrom(ch, line, e);
    applyWeaponBonuses(ch, index, line, Array.isArray(def.features) ? def.features : []);
    applyWeaponMajors(ch, index, line);
    line.conditional = applyAttackMods(line, attackMods(ch, weaponReach(ch, index)));
    return line;
  }
  // W40: specialty rounds in the magazine name themselves, and their tags join
  // the weapon's. W30: what Reload would take, and how much of it you carry.
  // W40: every kind carried, and whether one would swap what's loaded.
  // P9b: `carried` is whole magazines; `parts` the part-used ones, their
  // rounds apart in `partRounds`, fullest first. A kind counts if either is
  // carried. One helper for a catalog line and a written-in one (Decision 249).
  function loadedAndReloadFrom(ch, line, e){
    const loadedDef = line.rounds && loadedOf(e) ? equipmentById(loadedOf(e)) : null;
    if (loadedDef && loadsAs(loadedDef)){
      line.loaded = { id:loadedDef.id, name:loadedDef.name, tags:ammoTags(loadedDef) };
      line.tags = [...new Set([...line.tags, ...line.loaded.tags])];
    }
    const src = line.rounds && reloadSource(ch, e);
    if (src){ const have = src.have, parts = src.parts;
      const held = [...new Map([...have.map(h=>h.def), ...parts.map(p=>p.def)].map(d=>[d.id, d])).values()];
      line.reloadFrom = { ammo: held.length ? held.map(d=>d.name) : src.ammo, carried: have.reduce((n,h)=>n+h.qty, 0),
                          unit: held.length===1 ? held[0].unit||null : null, kinds: held.length,
                          parts: parts.length, partRounds: parts.map(p=>p.roundsLeft), countUnit: held.length===1 ? countUnitOf(held[0]) : "round",
                          swap: have.some(h=>loadsAs(h.def)!==loadedOf(e)) || parts.some(p=>loadsAs(p.def)!==loadedOf(e)) };
    }
  }
  // ── Rounds and mods (W16, Decision 120) ──
  // A capacity reads as its leading number plus any chambered "+N": "15+1"
  // holds 16, "100 (belt)" 100, "10 bursts" 10. Anything else isn't tracked
  // (null). `roundsSpent` is the stored input, so a full magazine is 0 and a
  // catalog capacity that changes can't strand a stale count.
  const weaponModById = byId("weaponModGlossary");
  const modsOf = e => Array.isArray(e && e.mods) ? e.mods.filter(x=>typeof x==="string") : [];
  function roundsOf(capacity, e){
    const m = /^\s*(\d+)\s*(?:\+\s*(\d+))?/.exec(String(capacity==null ? "" : capacity));
    const max = m ? Number(m[1]) + Number(m[2]||0) : 0;
    if (!(max>0)) return null;
    const spent = Math.min(max, nonNegInt(e && e.roundsSpent));
    return { max, spent, left: max - spent };
  }
  function fireModesOf(rof){
    const ids = String(rof==null ? "" : rof).toUpperCase().split(/[^A-Z]+/).filter(Boolean);
    return ((D().weaponRules||{}).rofModes||[]).filter(r=>ids.includes(r.id)).map(r=>({ id:r.id, name:r.name, rounds:Number(r.rounds)||1 }));
  }
  function weaponEntry(ch, index){
    const e = listOf(ch, "weapons")[index];
    return e && typeof e==="object" ? e : null;
  }
  // Fire a mode (or a bare count, for a weapon with no RoF: a bow, the
  // Hellmouth's bursts). Refused, with the reason, if the magazine can't pay.
  function fireWeapon(ch, index, mode){
    const e = weaponEntry(ch, index), l = e && weaponLine(ch, index);
    if (!l || l.missing) return { ok:false, why:"That weapon isn't on the sheet." };
    if (!l.rounds) return { ok:false, why:`${l.name||"This weapon"} doesn't track rounds.` };
    const fm = (l.fireModes||[]).find(f=>f.id===mode);
    const n = fm ? fm.rounds : mode==null || mode==="" ? 1 : Math.floor(Number(mode));
    if (!(n>=1)) return { ok:false, why:"Choose how it's fired." };
    if (n>l.rounds.left) return { ok:false, why:`${fm?fm.name:"That"} spends ${n} round${n===1?"":"s"}, and ${l.rounds.left} ${l.rounds.left===1?"is":"are"} left. Reload.` };
    e.roundsSpent = l.rounds.spent + n;
    return { ok:true, name:l.name, spent:n, mode: fm ? fm.name : null, left: l.rounds.left - n, max: l.rounds.max };
  }
  // PT29: throw n of a counted weapon (1 by default; a negative n puts some back). The row stays at zero. Refused with
  // nothing written for a row that isn't counted or isn't there, a count that isn't a number, and more than you have.
  function throwWeapon(ch, index, n){
    const e = weaponEntry(ch, index), l = e && weaponLine(ch, index);
    if (!l || l.missing) return { ok:false, why:"That weapon isn't on the sheet." };
    if (l.count==null) return { ok:false, why:`${l.name||"This weapon"} isn't used up.` };
    const k = n==null ? 1 : Math.trunc(Number(n));
    if (!Number.isFinite(k) || !k) return { ok:false, why:"Say how many." };
    if (k>l.count) return { ok:false, why: l.count ? `You have ${l.count}.` : "You have none left." };
    e.qty = l.count - k;
    return { ok:true, name:l.name, used:k, left:e.qty };
  }
  // W30: what reloads a catalog weapon. An ammo entry's `reload` names what it
  // fits (Gear's Weapon Type column, as weapon categories or ids) and what one
  // unit fills: the whole "magazine" (a mag, a cell) or one "round" (a shell).
  // A weapon nothing fits (a launcher, the belt-fed guns Gear treats as
  // unlimited, a written-in weapon with no type or a type nothing fits)
  // reloads as it always did. W40: rounds that
  // `needsMod` fit only a weapon with that mod, and a mod that `firesOnly`
  // certain rounds (the Angel Mod) takes nothing else.
  function ammoFor(def, mods){
    if (!def) return [];
    const only = mods.map(id=>weaponModById(id)).filter(m=>m && Array.isArray(m.firesOnly)).flatMap(m=>m.firesOnly);
    return (D().equipment||[]).filter(g=>{ const r = g && g.reload;
      if (!r || typeof r!=="object") return false;
      if (!((r.categories||[]).includes(def.category) || (r.weapons||[]).includes(def.id))) return false;
      if (r.needsMod && !mods.includes(r.needsMod)) return false;
      return !only.length || only.includes(g.id); });
  }
  // What ammoFor reads a weapon by (Decision 249): a catalog weapon's def, or for a
  // written-in one just its type, never an id. reloadSource (what goes in) and
  // putBack (what a half-empty magazine comes back as) both go through here.
  function ammoDefOf(e){
    if (!e || typeof e!=="object") return null;
    if (e.custom || !e.id){ const category = customWeaponPick("category", e.category); return category ? { category } : null; }
    return weaponDefById(e.id);
  }
  function reloadSource(ch, e){
    const kinds = ammoFor(ammoDefOf(e), modsOf(e));
    if (!kinds.length) return null;
    const have = kinds.map(k=>{ const c = carriedGear(ch, k.id); return c && Object.assign({ def:k }, c); }).filter(Boolean);
    // P9b: the part-used magazines of any kind that fits, fullest first.
    const parts = kinds.flatMap(k=>partUsedMags(ch, k.id).map(p=>Object.assign({ def:k }, p)))
      .sort((a, b)=>b.roundsLeft - a.roundsLeft || a.index - b.index);
    // What to say it takes: the standard rounds, or what's left when a mod
    // allows only specialty ones.
    const standard = kinds.filter(k=>!loadsAs(k));
    return { ammo: (standard.length ? standard : kinds).map(k=>k.name), have, parts };
  }
  // W40: what a weapon remembers is in its magazine: a specialty round's id,
  // or nothing for standard rounds. Specialty rounds change the weapon (their
  // tags join its line), unless they need a mod, whose own tags already say it.
  const loadsAs = def => def && def.reload && def.reload.specialty ? def.id : null;
  const loadedOf = e => e && typeof e.loaded==="string" ? e.loaded : null;
  const ammoTags = def => def && def.reload && !def.reload.needsMod && Array.isArray(def.tags) ? def.tags : [];
  const ammoOption = (h, loaded) => ({ id:h.def.id, name:h.def.name, qty:h.qty, unit:h.def.unit||null, tags:ammoTags(h.def),
                                       loaded: loadsAs(h.def)===loaded });
  // The word a part-used magazine's count reads in: a Power Cell's "shot", else "round".
  const countUnitOf = def => def.reload && typeof def.reload.countUnit==="string" && def.reload.countUnit.trim() ? def.reload.countUnit : "round";
  const partOption = (p, loaded) => ({ id:p.def.id, part:p.index, roundsLeft:p.roundsLeft, countUnit:countUnitOf(p.def), name:p.def.name, unit:p.def.unit||null,
                                      tags:ammoTags(p.def), loaded: loadsAs(p.def)===loaded });
  // Reload takes one unit of what fits from what you carry. With none on the
  // sheet it's refused, saying so, unless the player reloads anyway (`anyway`),
  // which the result marks so the audit can say it was. W40: with more than
  // one kind carried it asks which (`choose`, answered with `opts.ammo`), and
  // a full weapon reloads only to swap kinds (0530). P9b (Decision 222, F34): a
  // part-used magazine is a pick of its own (`opts.part`, a gear row index).
  // One tap takes a whole magazine when one kind is carried, else the fullest
  // part-used one. What comes out of the weapon is kept (`kept`), and put
  // back only after what goes in has come off, so no index held above moves.
  function reloadWeapon(ch, index, opts){
    const e = weaponEntry(ch, index), l = e && weaponLine(ch, index);
    if (!l || l.missing) return { ok:false, why:"That weapon isn't on the sheet." };
    if (!l.rounds) return { ok:false, why:`${l.name||"This weapon"} doesn't track rounds.` };
    const src = reloadSource(ch, e), loaded = loadedOf(e), full = !l.rounds.spent;
    const done = { ok:true, name:l.name, max:l.rounds.max, left:l.rounds.max, kept:null };
    const wholes = !src ? [] : full ? src.have.filter(h=>loadsAs(h.def)!==loaded) : src.have;
    const parts = !src ? [] : full ? src.parts.filter(p=>loadsAs(p.def)!==loaded) : src.parts;
    if (full && !wholes.length && !parts.length) return { ok:false, why:"It's already full." };
    if (!src){
      // A written-in weapon whose type stopped fitting gives back the specialty magazine it held.
      if (loadedOf(e)) done.kept = putBack(ch, e, l.rounds.max, l.rounds.left, false);
      e.roundsSpent = 0; delete e.loaded;
      return done;
    }
    if (!src.have.length && !src.parts.length){
      if (!(opts && opts.anyway)) return { ok:false, noAmmo:true, ammo:src.ammo, why:`You carry no ${src.ammo.join(" or ")}.` };
      const kept = putBack(ch, e, l.rounds.max, l.rounds.left, false);
      e.roundsSpent = 0; delete e.loaded;
      return Object.assign(done, { anyway:true, ammo:src.ammo, kept });
    }
    const want = opts && typeof opts.ammo==="string" ? opts.ammo : null;
    const wantPart = !want && !!opts && opts.part!==undefined;
    let k = null, p = null;
    if (want){
      k = wholes.find(h=>h.def.id===want);
      if (!k) return { ok:false, why: full ? "It's already loaded with those." : "That doesn't load this weapon." };
    } else if (wantPart){
      p = Number.isInteger(opts.part) ? parts.find(x=>x.index===opts.part) : null;
      if (!p) return { ok:false, why:"That magazine doesn't load this weapon." };
    } else if (!full && new Set([...wholes, ...parts].map(x=>x.def.id)).size===1){
      // One kind held: a whole magazine first, else the fullest part-used one. A tap
      // never lowers the weapon's rounds, so a part of the kind already in it must hold more.
      if (wholes.length) k = wholes[0];
      else if (loadsAs(parts[0].def)===loaded && parts[0].roundsLeft<=l.rounds.left)
        return { ok:false, why:"No magazine you carry holds more than it has." };
      else p = parts[0];
    }   // swapping a full magazine, or holding two kinds, is always a choice the player names
    if (!k && !p) return { ok:false, choose:true, full, left:l.rounds.left, why:"Choose which rounds to load.",
      options: [...wholes.map(h=>ammoOption(h, loaded)), ...parts.map(x=>partOption(x, loaded))] };
    const def = (k||p).def, kind = loadsAs(def), swap = kind!==loaded, perRound = def.reload.fills==="round", out = l.rounds.left;
    let res;
    if (p){
      // The magazine loads what the weapon takes; the rest stays in its row (PQ3).
      const n = Math.min(p.roundsLeft, l.rounds.max), rest = p.roundsLeft - n;
      if (rest>0) ch.gear[p.index].roundsLeft = rest; else ch.gear.splice(p.index, 1);
      e.roundsSpent = l.rounds.max - n;
      res = { used:0, ammoLeft:rest, part:{ roundsLeft:p.roundsLeft, loaded:n, countUnit:countUnitOf(def) } };
    } else {
      // A swap on a weapon loaded a round at a time empties it first.
      const empty = perRound && swap ? l.rounds.max : l.rounds.spent;
      const n = perRound ? Math.min(empty, k.qty) : 1;
      useGear(ch, k.index, n);
      e.roundsSpent = perRound ? empty - n : 0;
      res = { used:n, ammoLeft:k.qty - n };
    }
    const kept = putBack(ch, e, l.rounds.max, out, perRound && swap);
    if (kind) e.loaded = kind; else delete e.loaded;
    return Object.assign(done, res, { left: l.rounds.max - e.roundsSpent, ammo:[def.name], unit: def.unit||null, loaded: kind, swapped: swap, kept });
  }
  // P9b: the magazine that came out of a weapon, with `left` rounds in it. Its
  // kind is what was loaded, or else the weapon's standard rounds. None left
  // and nothing is kept; all of them and it's a whole magazine on that kind's
  // stack; some, and a part-used row of its own. Shells taken out by a swap
  // (`shells`) go back in the box (PQ5); a plain top-up takes none out.
  function putBack(ch, e, max, left, shells){
    if (!(left>0) || !Array.isArray(ch.gear)) return null;
    const loadedDef = loadedOf(e) ? equipmentById(loadedOf(e)) : null;
    const def = loadedDef && loadsAs(loadedDef) ? loadedDef : ammoFor(ammoDefOf(e), []).find(g=>!loadsAs(g));
    if (!def) return null;
    if (def.reload.fills==="round"){ if (shells) stackGear(ch, def.id, left); return null; }
    const whole = left>=max;
    if (whole) stackGear(ch, def.id, 1); else ch.gear.push({ id:def.id, qty:1, roundsLeft:left, notes:"" });
    return { id:def.id, name:def.name, roundsLeft:left, countUnit:countUnitOf(def), whole };
  }
  // A mod's own reason for a weapon category it doesn't fit (Decision 221): a map
  // from category id to text. Anything else, or no entry, is null and the
  // caller words the refusal as before.
  function refusalFor(g, def){
    const map = g.refusalText;
    if (!map || typeof map!=="object" || Array.isArray(map) || !Object.prototype.hasOwnProperty.call(map, def.category)) return null;
    const t = map[def.category];
    return typeof t==="string" && t.trim() ? t : null;
  }
  // What can go on a catalog weapon: every mod, with the reason one can't.
  function weaponModOptions(ch, index){
    const e = weaponEntry(ch, index);
    if (!e || e.custom || !e.id) return null;
    const def = weaponDefById(e.id); if (!def) return null;
    const l = weaponLine(ch, index), have = modsOf(e);
    const options = (D().weaponModGlossary||[]).map(g=>{
      const need = Number(g.slots)||0, only = g.onlyFor, not = g.notFor;
      let why = null;
      if (!l.modSlots.slots) why = `${def.name} has no mod slots.`;
      else if (have.includes(g.id)) why = "Already installed.";
      else if (not && (not.categories||[]).includes(def.category)) why = refusalFor(g, def) || `Doesn't go on ${categoryName(def.category)}.`;
      else if (only && !(only.categories||[]).includes(def.category) && !(only.weapons||[]).includes(def.id)) why = refusalFor(g, def) || `Doesn't fit ${def.name}.`;
      else if (need>l.modSlots.free) why = need===1 ? "No slot free." : `Needs ${need} slots; ${l.modSlots.free} free.`;
      return { id:g.id, slots:need, ok:!why, why, description:g.description||"" };
    });
    return { name:def.name, slots:l.modSlots.slots, used:l.modSlots.used, free:l.modSlots.free, options };
  }
  const categoryName = id => ((D().weaponCategories||[]).find(c=>c.id===id)||{ name:String(id||"this weapon") }).name;
  function addWeaponMod(ch, index, id){
    const u = weaponModOptions(ch, index);
    const o = u && u.options.find(x=>x.id===id);
    if (!o) return { ok:false, why: u ? "Choose a mod." : "Only a catalog weapon takes mods." };
    if (!o.ok) return { ok:false, why:o.why };
    const e = ch.weapons[index];
    e.mods = modsOf(e).concat(id);
    return { ok:true, name:u.name };
  }
  function removeWeaponMod(ch, index, at){
    const e = weaponEntry(ch, index);
    if (!e || !Array.isArray(e.mods) || !(at>=0 && at<e.mods.length)) return { ok:false, why:"No such mod." };
    const id = e.mods.splice(at, 1)[0];
    return { ok:true, id };
  }
  // A catalog weapon's numbers for this character, before anyone carries it.
  function weaponDefLine(ch, def){
    const sk = def.skill && skillById(def.skill) ? skillLine(ch, def.skill) : null;
    const dmg = weaponDamage(ch, def.damage);
    return { id:def.id, name:def.name, category:def.category||null,
             skill: sk ? { id:sk.def.id, name:sk.def.name, trained:sk.trained } : null,
             attack: sk ? sk.checkBonus : null, acc: typeof def.acc==="number" ? def.acc : null,
             damage: dmg.value, damageFormula: dmg.formula,
             style: def.style||null, damageType: def.damageType||null,
             reach: def.reach||null, parry: def.parry||null, range: def.range||null, radius: def.radius||null,
             rof: def.rof||null, capacity: def.capacity||null,
             escalation: def.escalation&&typeof def.escalation==="object" ? def.escalation : null, defense: def.defense||null,
             tags: def.tags||[], features: def.features||[], weaponNotes: def.notes||null };
  }

  // A tag read out (Decision 139): what a weapon's, an arrowhead's or a
  // spell's tag means, from its glossary. A tag with a parameter ("Blast
  // (10m)", "Withering (Undead / Demonic)") is found by the words before the
  // bracket. A spell's tag reads the spell glossary first, since the two
  // share a few words (AP, Decision 116). Null for a tag no glossary has.
  function glossary(term, kind){
    const t = String(term==null ? "" : term).trim();
    if (!t) return null;
    const base = t.replace(/\s*\(.*\)\s*$/, "");
    const lists = kind==="spell" ? ["spellTagGlossary", "weaponTagGlossary", "weaponFeatureGlossary"]
                                 : ["weaponTagGlossary", "weaponFeatureGlossary", "spellTagGlossary"];
    for (const key of base===t ? [t] : [t, base])
      for (const list of lists){
        const g = (D()[list]||[]).find(x=>x && x.id===key);
        if (g) return { id:g.id, term:t, text:g.description||"", note:g.playerNote||null };
      }
    return null;
  }

  // What a stat's score means (Decision 139): the book's range the score
  // sits in, how the modifier works, and past 10, what changes. `ranges`
  // run up the scale; the first one the score fits is its reading.
  function statReading(ch, id){
    const R = D().statRules||{}, def = (D().stats||[]).find(s=>s.id===id);
    if (!def) return null;
    const v = statTable(ch)[id].value;     // as played: a form's lift counts
    const range = (R.ranges||[]).find(r=>(r.min==null || v>=r.min) && (r.max==null || v<=r.max)) || null;
    const hlRule = (((D().resources||{}).healthLevels)||{}).bodAbove10Rule;
    return { id, name:def.name||id, description:def.description||"", value:v, mod:statMod(v), range,
             rule: R.modifierRuleText||"", beyond: v>10 ? (R.beyondHumanLimits||null) : null,
             health: v>10 && id==="BOD" && hlRule ? hlRule : null };
  }

  // ── The game's words inside a sentence (Decision 287, W133) ────────────
  // `gameTerms` lists the words a sentence on the sheet can name and where each one's rule lives. termSpans says where the
  // first of each sits in a string; term says what it means. Both read the data and never touch a DOM, and neither throws.
  // The `from` kinds are a closed set; a row with another kind, or one pointing at what the data doesn't hold, says nothing.
  const TERM_KINDS = ["visibility", "painLevel", "check", "derived", "luck", "stats", "milestones", "conditions", "rule"];
  const termKind = row => {
    const f = row && row.from;
    return isPlainObj(f) ? TERM_KINDS.find(k => f[k] !== undefined) || null : null;
  };
  const termRows = () => (Array.isArray(D().gameTerms) ? D().gameTerms : []).filter(r => isPlainObj(r) && typeof r.id==="string" && r.id);
  const termPainLevels = () => ((((D().resources||{}).healthLevels)||{}).painLevels||[]).filter(isPlainObj);
  // Does this row's rule exist in the data? An n-form row is checked again for its number.
  function termReadable(row){
    const k = termKind(row), f = row.from;
    if (!k) return typeof row.description==="string" && !!row.description && !row.from;
    if (k==="visibility") return visTable().some(v=>v.id===f.visibility);
    if (k==="painLevel") return termPainLevels().length>0;
    if (k==="check") return typeof (D().skillCheckRules||{})[f.check]==="string";
    if (k==="derived") return (D().derived||[]).some(d=>d && d.id===f.derived);
    if (k==="luck") return isPlainObj(((D().resources||{}).luck));
    if (k==="stats") return Array.isArray(D().stats);
    if (k==="milestones") return isPlainObj((D().milestones||{}).rules);
    if (k==="rule") return !!ruleAt(f.rule);
    return Array.isArray(D().conditions);
  }
  // Each readable row's words: [{ id, form, row }]. A `stats` row takes the stat ids, a `conditions` row the names.
  function termForms(){
    const out = [];
    for (const row of termRows()){
      if (!termReadable(row)) continue;
      const k = termKind(row);
      if (k==="stats") (D().stats||[]).forEach(s=>{ if (s && typeof s.id==="string" && s.id) out.push({ id:s.id, form:s.id, row }); });
      else if (k==="conditions") (D().conditions||[]).forEach(c=>{ if (c && typeof c.name==="string" && c.name && typeof c.id==="string") out.push({ id:c.id, form:c.name, row }); });
      else (Array.isArray(row.forms) ? row.forms : []).forEach(f=>{ if (typeof f==="string" && f) out.push({ id:row.id, form:f, row }); });
    }
    return out;
  }
  const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Where each listed term first appears in `text`: [{ start, end, id, n? }], whole words, case kept, the longest form where
  // two overlap, none overlapping, and only the first of each id (and number). A value that isn't a string has none.
  function termSpans(text){
    if (typeof text!=="string" || !text) return [];
    let forms; try { forms = termForms(); } catch (e){ return []; }
    if (!forms.length) return [];
    const plain = new Map(), withN = [];
    for (const f of forms){
      if (f.form.includes("{n}")) withN.push({ id:f.id, re:new RegExp("^" + f.form.split("{n}").map(escapeRe).join("(\\d+)") + "$"), src:f.form });
      else if (!plain.has(f.form)) plain.set(f.form, f.id);
    }
    const alts = [...plain.keys(), ...withN.map(w=>w.src.split("{n}").map(escapeRe).join("\\d+"))].sort((a, b)=>b.length-a.length);
    const body = alts.map(a => plain.has(a) ? escapeRe(a) : a).join("|");
    const re = new RegExp("(?<![\\p{L}\\p{N}])(?:" + body + ")(?![\\p{L}\\p{N}])", "gu");
    const seen = new Set(), spans = [];
    let m;
    while ((m = re.exec(text))){
      if (!m[0]) { re.lastIndex++; continue; }
      let id = plain.get(m[0]), n;
      if (id===undefined){
        const w = withN.find(x=>x.re.test(m[0]));
        if (!w) continue;
        id = w.id; n = Number(w.re.exec(m[0])[1]);
        if (!termRows().some(r=>r.id===id && termBody(r, id, null, n))) continue;
      }
      const key = id + "|" + (n===undefined ? "" : n);
      if (seen.has(key)) continue;
      seen.add(key);
      spans.push(n===undefined ? { start:m.index, end:m.index+m[0].length, id } : { start:m.index, end:m.index+m[0].length, id, n });
    }
    return spans;
  }
  // What a term means, from the rule the data already holds. Numbers a sentence needs signed come back in `signed`, keyed by the
  // {name} they fill in `text`, for the UI to write (the engine never formats a minus). Null for a term nobody lists.
  function termBody(row, id, ch, n){
    const k = termKind(row), f = row.from || {}, title = typeof row.title==="string" && row.title ? row.title : null;
    if (!k) return termReadable(row) ? { title:title || (Array.isArray(row.forms) && row.forms[0]) || row.id, text:row.description, more:[] } : null;
    if (k==="visibility"){
      const v = visTable().find(x=>x.id===f.visibility); if (!v) return null;
      // The sentence is appCopy's; the number stays {n} for the UI to sign.
      const t = typeof v.attack==="number" && v.attack!==0 ? copyOf("termLightPenalty", "", { name:v.name, n:"{n}" }) : copyOf("termLightNone", "", { name:v.name });
      return { title:v.name, text:v.description||"", more:t ? [typeof v.attack==="number" && v.attack!==0 ? { text:t, signed:{ n:v.attack } } : { text:t }] : [] };
    }
    if (k==="painLevel"){
      const lvl = Number(n), p = Number.isInteger(lvl) ? termPainLevels().find(x=>x.level===lvl) : null; if (!p) return null;
      const P = ((((D().resources||{}).healthLevels)||{}).painPenaltiesPerLevel)||{};
      const more = [];
      if (lvl>0 && [P.skillChecks, P.essenceCheckDice, P.breakerCheckPercent].every(x=>typeof x==="number"))
        { const t = copyOf("termPainPenalties", "", { s:"{s}", e:"{e}", b:"{b}" });
          if (t) more.push({ text:t, signed:{ s:P.skillChecks*lvl, e:P.essenceCheckDice*lvl, b:P.breakerCheckPercent*lvl } }); }
      if (lvl>0 && typeof P.notes==="string" && P.notes) more.push({ text:P.notes });
      return { title:p.label||"", text:p.description||"", more };
    }
    if (k==="check"){
      const R = D().skillCheckRules||{}, t = R[f.check]; if (typeof t!=="string") return null;
      return { title:title || f.check, text:t, more: f.check==="trained" && typeof R.untrained==="string" ? [{ text:R.untrained }] : [] };
    }
    if (k==="derived"){
      const d = (D().derived||[]).find(x=>x && x.id===f.derived); if (!d) return null;
      return { title:d.name||d.id, text:d.description||"", more:[] };
    }
    if (k==="luck"){
      const R = (D().resources||{}).luck; if (!isPlainObj(R)) return null;
      return { title:title || row.id, text:typeof R.refresh==="string" ? R.refresh : "",
        more:(Array.isArray(R.spend) ? R.spend : []).filter(isPlainObj).map(s=>copyOf("termLuckSpend", "", { action:s.action, cost:s.cost, luck:title || row.id, effect:s.effect })).filter(Boolean).map(text=>({ text })) };
    }
    if (k==="stats"){
      const def = (D().stats||[]).find(s=>s && s.id===id); if (!def) return null;
      let r = null; try { r = ch && typeof ch==="object" ? statReading(ch, id) : null; } catch (e){ r = null; }
      return r ? { title:`${r.name} ${r.value}`, text:r.description, more:[], stat:id } : { title:def.name||id, text:def.description||"", more:[], stat:id };
    }
    if (k==="milestones"){
      const R = (D().milestones||{}).rules; if (!isPlainObj(R)) return null;
      const num = x => typeof x==="number" && Number.isFinite(x);
      const bits = [num(R.milestonePointsPerSession) && copyOf("termMilestoneSession", "", { n:R.milestonePointsPerSession }),
        num(R.minorFirstAt) && num(R.minorEvery) && copyOf("termMilestoneMinor", "", { first:R.minorFirstAt, every:R.minorEvery }),
        num(R.majorFirstAt) && num(R.majorEvery) && copyOf("termMilestoneMajor", "", { first:R.majorFirstAt, every:R.majorEvery })].filter(Boolean);
      return { title:title || row.id, text:bits[0]||"", more:bits.slice(1).map(text=>({ text })) };
    }
    if (k==="rule"){ const t = ruleAt(f.rule); return t ? { title:title || row.id, text:t, more:[] } : null; }
    const c = (D().conditions||[]).find(x=>x && x.id===id); if (!c) return null;
    return { title:c.name||c.id, text:c.effect||"", more:c.recovery && copyOf("termConditionRecovery", "", { text:c.recovery }) ? [{ text:copyOf("termConditionRecovery", "", { text:c.recovery }) }] : [] };
  }
  function term(id, ch, n){
    try {
      if (typeof id!=="string" || !id) return null;
      const rows = termRows();
      const row = rows.find(r=>r.id===id && termReadable(r))
        || rows.find(r=>termKind(r)==="stats" && termReadable(r) && (D().stats||[]).some(s=>s && s.id===id))
        || rows.find(r=>termKind(r)==="conditions" && termReadable(r) && (D().conditions||[]).some(c=>c && c.id===id));
      return row ? termBody(row, id, ch, n) : null;
    } catch (e){ return null; }
  }

  // ── Every word (Decision 291, W156) ─────────────────────────────────────
  // One reader for the game's words, each read from where its rule already lives: `word` answers a reference to one, `words` lists
  // them all. A reference is a plain string (a gameTerms id) or `{ <kind>: <id> }`. Nothing here keeps text of its own: a `term` is
  // read through `termBody`, a glossary row through its `description`. Neither throws, and neither touches a DOM.
  const WORD_KINDS = ["stat", "derived", "term", "condition", "painLevel", "damageType", "resource", "tag", "feature", "mod", "armorFeature", "upgrade", "spellTag"];
  const WORD_LISTS = { tag:"weaponTagGlossary", feature:"weaponFeatureGlossary", mod:"weaponModGlossary", armorFeature:"armorFeatureGlossary", upgrade:"armorUpgradeGlossary", spellTag:"spellTagGlossary" };
  // `from.rule` roots: the data's own rules a word may point at. The path ends at a non-empty string, or an object with a
  // `description` or a `text`.
  const RULE_ROOTS = ["armorRules", "weaponRules", "spellcraftRules", "skillCheckRules", "resources", "tag", "ip", "damageRules", "recoveryRules", "statRules"];
  function ruleAt(path){
    if (typeof path!=="string" || !path) return null;
    const segs = path.split("."); if (!RULE_ROOTS.includes(segs[0])) return null;
    let v = D()[segs[0]];
    for (const s of segs.slice(1)){ if (!isPlainObj(v) || !Object.prototype.hasOwnProperty.call(v, s)) return null; v = v[s]; }
    if (typeof v==="string") return v || null;
    if (!isPlainObj(v)) return null;
    return typeof v.description==="string" && v.description ? v.description : typeof v.text==="string" && v.text ? v.text : null;
  }
  const wordRow = (kind, id, p, extra) => Object.assign({ kind, id, title:p.title, text:p.text || "", more:Array.isArray(p.more) ? p.more : [], note:null, flagged:false }, extra || {});
  function wordOf(ref, ch){
    if (typeof ref==="string") ref = { term:ref };
    if (!isPlainObj(ref)) return null;
    const keys = Object.keys(ref); if (keys.length!==1) return null;
    const kind = keys[0], id = ref[kind];
    if (!WORD_KINDS.includes(kind) || typeof id!=="string" || !id) return null;
    if (kind==="stat"){
      const p = termBody({ id:"stat", from:{ stats:true } }, id, ch); if (!p) return null;
      // What the score means (the book's range, the modifier rule) is statReading's, read for the open character: the UI words it as the tip does.
      let reading = null; try { reading = ch && typeof ch==="object" ? statReading(ch, id) : null; } catch (e){ reading = null; }
      return wordRow(kind, id, p, reading ? { reading } : null);
    }
    if (kind==="derived"){ const p = termBody({ id, from:{ derived:id } }, id, ch); return p ? wordRow(kind, id, p) : null; }
    if (kind==="condition"){ const p = termBody({ id:"condition", from:{ conditions:true } }, id, ch); return p ? wordRow(kind, id, p) : null; }
    if (kind==="term"){
      const row = termRows().find(r => r.id===id && termReadable(r)); if (!row) return null;
      const k = termKind(row), f = row.from || {};
      // A row that points at another word's rule is that word, not a second one.
      if (k==="derived") return wordOf({ derived:f.derived }, ch);
      if (k==="luck") return wordOf({ resource:"luck" }, ch);
      if (k==="stats" || k==="conditions" || k==="painLevel") return null;
      const p = termBody(row, id, ch); return p ? wordRow("term", id, p) : null;
    }
    if (kind==="painLevel"){
      // One row per Pain Level: the level's own label and description, and what it costs, read through termBody as a tip reads it.
      const lvl = Number(id), row = termRows().find(r => termKind(r)==="painLevel" && termReadable(r));
      const p = row && /^\d+$/.test(id) ? termBody(row, row.id, ch, lvl) : null; return p ? wordRow(kind, id, p) : null;
    }
    if (kind==="damageType"){
      const d = (D().damageTypes||[]).find(x => x && x.id===id); if (!d) return null;
      const title = d.name || d.id;
      if (d.flagged===true || !d.description) return wordRow(kind, id, { title }, { note:typeof d.playerNote==="string" ? d.playerNote : null, flagged:d.flagged===true });
      return wordRow(kind, id, { title, text:d.description });
    }
    if (kind==="resource"){
      const R = D().resources; if (!isPlainObj(R) || !Object.prototype.hasOwnProperty.call(R, id) || !isPlainObj(R[id])) return null;
      const r = R[id];
      if (id==="luck"){ const row = termRows().find(x => termKind(x)==="luck"); const p = row && termBody(row, row.id, ch); return p ? wordRow(kind, id, p) : null; }
      if (typeof r.description!=="string" || !r.description) return null;
      const w = wordRow(kind, id, { title:r.name || id, text:r.description });
      if (Array.isArray(r.tiers)) w.more = r.tiers.filter(isPlainObj).map(t => ({ text:`${t.name} · ${t.rep} rep · ${crankPayText(t)}` }));
      if (id==="crank" && typeof r.belowText==="string" && r.belowText){
        let st = null; try { st = ch && typeof ch==="object" ? crankState(ch) : null; } catch (e){ st = null; }
        if (st && st.below) w.more = [{ text:r.belowText }, ...(w.more||[])];
      }
      if (id==="sfr" && ch && typeof ch==="object"){ let s = null; try { s = sfr(ch); } catch (e){ s = null; } if (!s || s.value==null) w.absent = true; }
      return w;
    }
    const g = (D()[WORD_LISTS[kind]]||[]).find(x => x && x.id===id); if (!g) return null;
    return wordRow(kind, id, { title:g.id, text:typeof g.description==="string" ? g.description : "" }, { note:typeof g.playerNote==="string" ? g.playerNote : null, flagged:g.flagged===true });
  }
  function word(ref, ch){ try { return wordOf(ref, ch); } catch (e){ return null; } }
  // Every word, one row per meaning, A to Z by title. A gameTerms row that points at a rule another source already holds (TOL, WILL,
  // SAN, LUCK, the Stats, the Conditions) is that source's row, not a second one. Two sources that share a name keep a row each.
  function words(ch){
    try {
      const refs = [];
      (D().stats||[]).forEach(s => s && refs.push({ stat:s.id }));
      (D().derived||[]).forEach(d => d && refs.push({ derived:d.id }));
      termRows().forEach(r => { if (termReadable(r) && !["derived", "luck", "stats", "conditions", "painLevel"].includes(termKind(r))) refs.push({ term:r.id }); });
      (D().conditions||[]).forEach(c => c && refs.push({ condition:c.id }));
      termPainLevels().forEach(p => refs.push({ painLevel:String(p.level) }));
      (D().damageTypes||[]).forEach(d => d && refs.push({ damageType:d.id }));
      if (isPlainObj(D().resources)) Object.keys(D().resources).forEach(k => refs.push({ resource:k }));
      for (const kind of Object.keys(WORD_LISTS)) (D()[WORD_LISTS[kind]]||[]).forEach(g => g && refs.push({ [kind]:g.id }));
      const rows = [];
      for (const ref of refs){
        const w = word(ref, ch); if (!w) continue;
        const base = String(w.title).normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase();
        rows.push(Object.assign(w, { ref, letter:/^[A-Z]$/.test(base) ? base : "#", homonym:false }));
      }
      const names = new Map();
      for (const w of rows) for (const n of new Set([String(w.id).toLowerCase(), String(w.title).toLowerCase()])){ const s = names.get(n) || new Set(); s.add(w.kind + "|" + w.id); names.set(n, s); }
      for (const w of rows) w.homonym = [String(w.id).toLowerCase(), String(w.title).toLowerCase()].some(n => names.get(n).size > 1);
      const order = k => WORD_KINDS.indexOf(k);
      return rows.sort((a, b) => String(a.title).toLowerCase().localeCompare(String(b.title).toLowerCase()) || order(a.kind) - order(b.kind));
    } catch (e){ return []; }
  }

  // W4 — one catalog entry as the browser shows it, before it's added: the
  // same line Loadout would draw (a weapon's attack and damage for this
  // character, an armor piece's PROT, RES and Durability), its price, and
  // whether Buy can go ahead and, if not, why. Null for an unknown id.
  // The currency sign is the data's (Decision 135), like every other number here.
  const creditSymbol = () => (((D().resources||{}).credits||{}).symbol) || "";
  function catalogLine(ch, kind, id){
    if (kind==="cyberware") return cyberwareLine(ch, id);
    const def = loadoutDef(kind, id);
    if (!def || !ch || typeof ch!=="object") return null;
    const line = kind==="armor" ? armorPiece({ id }, null) : kind==="gear" ? gearDefLine(def) : weaponDefLine(ch, def);
    const price = priceOf(def), have = Number(ch && ch.trackers && ch.trackers.credits && ch.trackers.credits.current)||0;
    const cr = creditSymbol();
    const buy = price==null ? { ok:false, why:"No street price. Add it, then log what it cost under Çredits." }
              : price>have ? { ok:false, why:`Costs ${price.toLocaleString("en-US")}${cr}. You have ${have.toLocaleString("en-US")}${cr}.` }
              : { ok:true };
    return Object.assign(line, { kind, price, availability: def.availability||null,
      flavorLine: def.flavorLine||null, buy });
  }

  // Add a catalog piece. `buy` also pays its price out of Çredits, in the
  // same action, so one undo takes back both. A price the catalog doesn't
  // state ("By Contract") can be added but not bought.
  function addLoadout(ch, kind, id, opts){
    const def = loadoutDef(kind, id);
    if (!def) return { ok:false, why:"Choose something from the list first." };
    const buy = !!(opts && opts.buy), price = priceOf(def);
    if (buy){
      if (price==null) return { ok:false, why:`${def.name} has no street price. Add it instead, and record what it cost under Çredits.` };
      const have = Number(ch.trackers.credits.current)||0;
      if (price>have) return { ok:false, why:`${def.name} costs ${price}${creditSymbol()}. You have ${have}${creditSymbol()}.` };
    }
    if (kind==="gear"){
      const r = addGearEntry(ch, def);
      if (buy) addCredits(ch, -price, `Bought ${def.name}`);
      return Object.assign(r, { name:def.name, paid: buy ? price : 0 });
    }
    const list = ch[kind];
    if (kind==="armor"){
      const e = { id, integrityLoss:0, notes:"", worn:false, scrapped:false, upgrades:[] };
      // The first piece in a slot goes on. Nobody buys a vest to leave it home.
      const slot = def.slot || "body";
      if (!list.some((o,i)=>o && typeof o==="object" && o.worn===true && armorPiece(o,i).slot===slot)) e.worn = true;
      list.push(e);
    } else if (countedCategory(def.category)){
      // PT29: one you carry gains one, on the first row of its id.
      const at = list.findIndex(o=>o && typeof o==="object" && !o.custom && o.id===id);
      if (at>=0){
        list[at].qty = qtyOf(list[at]) + 1;
        if (buy) addCredits(ch, -price, `Bought ${def.name}`);
        return { ok:true, index:at, name:def.name, paid: buy ? price : 0, stacked:true, left:list[at].qty };
      }
      list.push({ id, notes:"", mods:[], roundsSpent:0, qty:1 });
      if (buy) addCredits(ch, -price, `Bought ${def.name}`);
      return { ok:true, index:list.length-1, name:def.name, paid: buy ? price : 0, stacked:false, left:1 };
    } else list.push({ id, notes:"", mods:[], roundsSpent:0 });
    if (buy) addCredits(ch, -price, `Bought ${def.name}`);
    return { ok:true, index:list.length-1, name:def.name, paid: buy ? price : 0 };
  }
  // ── Equipment (W17 + W27, Decision 121) ──
  // A gear row is a catalog reference ({ id, qty, notes }, plus chargesUsed
  // for a charged Talisman) or the player's own typed row (custom:true), the
  // same split weapons have. A stackable entry (anything without charges)
  // adds to the row you already have; a charged Talisman is its own row,
  // since each one keeps its own charges.
  const gearCategoryName = id => ((D().equipmentCategories||[]).find(c=>c.id===id)||{ name:String(id||"") }).name;
  function gearDefLine(def){
    const sp = def.spell ? spellById(def.spell) : null;
    return { id:def.id, name:def.name, category:def.category||null, categoryName:gearCategoryName(def.category),
             consumable:!!def.consumable, pack: Math.max(1, nonNegInt(def.pack)||1), unit:def.unit||null,
             chargesMax: nonNegInt(def.charges)||null, material:def.material||null,
             spell: sp ? { id:sp.id, name:sp.name, tn:sp.tn, th:sp.th, effect:sp.effect||"" } : null,
             spellName: def.spellName||null, action:def.action||null, itemNotes:def.notes||null, costText:def.costText||null,
             startsEmpty: !!def.startsEmpty, tags: def.tags||[], gives: givesOf(def) };
  }
  // P9b (Decision 222): a part-used magazine is a catalog row of an ammo entry
  // that fills by the magazine and holds a `roundsLeft`. The one place that is
  // written: every reader of a gear row that takes "the first of an id" skips
  // these. A `roundsLeft` on any other row is ignored.
  const isPartMag = o => {
    if (!o || typeof o!=="object" || o.custom || o.roundsLeft==null) return false;
    const d = equipmentById(o.id);
    return !!(d && d.reload && d.reload.fills==="magazine");
  };
  const wholeGearAt = (list, id) => list.findIndex(o=>o && typeof o==="object" && !o.custom && o.id===id && !isPartMag(o));
  // The part-used magazines of an id with rounds in them, fullest first.
  function partUsedMags(ch, id){
    return listOf(ch, "gear").map((o, index)=>isPartMag(o) && o.id===id ? { index, roundsLeft:nonNegInt(o.roundsLeft) } : null)
      .filter(x=>x && x.roundsLeft>0).sort((a, b)=>b.roundsLeft - a.roundsLeft || a.index - b.index);
  }
  // Put n back onto the id's whole row, or start one.
  function stackGear(ch, id, n){
    const at = wholeGearAt(ch.gear, id);
    if (at>=0) ch.gear[at].qty = nonNegInt(ch.gear[at].qty) + n; else ch.gear.push({ id, qty:n, notes:"" });
  }
  function gearLine(ch, index){
    const e = listOf(ch, "gear")[index];
    if (!e || typeof e!=="object") return null;
    const notes = typeof e.notes==="string" ? e.notes : "";
    if (writtenGear(e)){
      // Decision 341: a written-in row may carry one casting modifier, and be In use only with it.
      const mod = gearSpellModOk(e.spellMod) ? gearSpellModCopy(e.spellMod) : null;
      return { index, custom:true, name:String(e.name||""), type:String(e.type||""), notes, spellMod:mod,
               gives: mod ? givesOf({ grants:[Object.assign({ type:"spellMod" }, mod)] }) : [], inUse: !!mod && e.inUse===true };
    }
    const def = equipmentById(e.id);
    if (!def) return { index, missing:true, name:String(e.id), notes, qty: nonNegInt(e.qty) };
    const part = isPartMag(e);
    const l = Object.assign({ index, notes, qty: part ? 1 : nonNegInt(e.qty) }, gearDefLine(def), { flavorLine: def.flavorLine||null });
    // P9b: a part-used magazine says how many it holds, and in what word.
    l.roundsLeft = part ? nonNegInt(e.roundsLeft) : null;
    l.inUse = e.inUse===true && l.gives.length>0;
    l.countUnit = part ? countUnitOf(def) : null;
    if (l.chargesMax){ const used = Math.min(l.chargesMax, nonNegInt(e.chargesUsed));
      l.charges = { max:l.chargesMax, used, left:l.chargesMax-used }; }
    return l;
  }
  function addGearEntry(ch, def){
    const list = ch.gear, pack = Math.max(1, nonNegInt(def.pack)||1), charges = nonNegInt(def.charges);
    if (!charges){
      const at = wholeGearAt(list, def.id);
      if (at>=0){ list[at].qty = nonNegInt(list[at].qty) + pack; return { ok:true, index:at, stacked:true, added:pack }; }
      list.push({ id:def.id, qty:pack, notes:"" });
    } else list.push({ id:def.id, qty:1, notes:"", chargesUsed: def.startsEmpty ? charges : 0 });
    return { ok:true, index:list.length-1, added:pack };
  }
  // The first row of an id you still have some of, for a panel that can use
  // one you carry (a Nanomed Kit, a dose of Speed Heal, a Field Repair Kit).
  function carriedGear(ch, id){
    const list = listOf(ch, "gear");
    const index = list.findIndex(o=>o && typeof o==="object" && !o.custom && o.id===id && nonNegInt(o.qty)>0 && !isPartMag(o));
    return index<0 ? null : { index, qty: nonNegInt(list[index].qty) };
  }
  // Use one (n) of a consumable, or put some back (negative n). A count that
  // reaches zero takes the row off, as crossing it off the sheet would.
  function useGear(ch, index, n){
    const l = gearLine(ch, index);
    if (!l || l.custom || l.missing) return { ok:false, why:"That isn't a catalog item on the sheet." };
    const k = n==null ? 1 : Math.trunc(Number(n));
    if (!k) return { ok:false, why:"Say how many." };
    // P9b: a part-used magazine is one magazine. Using it drops it; it takes no +1.
    if (l.roundsLeft!=null){
      if (k<0) return { ok:false, why:"A part-used magazine is one magazine." };
      ch.gear.splice(index, 1);
      return { ok:true, name:l.name, used:1, left:0, removed:true };
    }
    if (k>0 && !l.consumable) return { ok:false, why:`${l.name} isn't used up.` };
    if (k>l.qty) return { ok:false, why:`You have ${l.qty}.` };
    const left = l.qty - k;
    if (left<=0) ch.gear.splice(index, 1); else ch.gear[index].qty = left;
    return { ok:true, name:l.name, used:k, left: Math.max(0, left), removed: left<=0 };
  }
  // A charged Talisman: spend a charge, or recharge it full (by TOL or a
  // paid service; the sheet records that it's full, the player the price).
  function useCharge(ch, index){
    const l = gearLine(ch, index);
    if (!l || !l.charges) return { ok:false, why:"That doesn't hold charges." };
    if (!l.charges.left) return { ok:false, why:`${l.name} is spent. Recharge it first.` };
    ch.gear[index].chargesUsed = l.charges.used + 1;
    return { ok:true, name:l.name, left: l.charges.left - 1, max:l.charges.max };
  }
  function rechargeGear(ch, index){
    const l = gearLine(ch, index);
    if (!l || !l.charges) return { ok:false, why:"That doesn't hold charges." };
    if (!l.charges.used) return { ok:false, why:"It's already full." };
    ch.gear[index].chargesUsed = 0;
    return { ok:true, name:l.name, restored:l.charges.used, max:l.charges.max };
  }

  // A custom piece is typed by the player. Armor's `coverage` is optional and
  // reads as light (torso) when absent, so a file without it is still valid.
  function addCustomLoadout(ch, kind){
    if (kind==="armor") ch.armor.push({ custom:true, name:"", prot:"", res:0, integrity:0, coverage:"light",
                                        integrityLoss:0, notes:"", worn:false, scrapped:false, upgrades:[] });
    else if (kind==="weapons") ch.weapons.push({ custom:true, name:"", damage:"", capacity:"", ammo:"", features:"", notes:"", roundsSpent:0 });
    else return { ok:false, why:"Weapons or armor only." };
    return { ok:true, index:ch[kind].length-1 };
  }
  function removeLoadout(ch, kind, index){
    const list = listOf(ch, kind);
    if (!(index>=0 && index<list.length)) return { ok:false, why:"That isn't on the sheet." };
    list.splice(index, 1);
    return { ok:true };
  }

  // Wearing is per slot: one body piece (no layering, CQ7), one helmet, one
  // pair of gloves. Putting one on takes off whatever held that slot.
  function setWorn(ch, index, on){
    const list = listOf(ch, "armor"), e = list[index];
    if (!e || typeof e!=="object") return { ok:false, why:"That armor isn't on the sheet." };
    const slot = armorPiece(e, index).slot;
    if (on) list.forEach((o,i)=>{ if (i!==index && o && typeof o==="object" && armorPiece(o,i).slot===slot) o.worn = false; });
    e.worn = !!on;
    return { ok:true };
  }
  // Decision 248: a gear row whose entry carries `grants` is either in use or carried. On writes `inUse: true`, off
  // deletes the key; an entry with nothing to switch on is refused, and a refusal writes nothing. A written-in row can
  // be In use only while it carries a well-formed `spellMod` (Decision 341).
  function setInUse(ch, index, on){
    const e = listOf(ch, "gear")[index];
    if (!isPlainObj(e)) return { ok:false, why:"That isn't on the sheet." };
    if (writtenGear(e)){
      if (!gearSpellModOk(e.spellMod)) return { ok:false, why:"This has nothing to switch on." };
      if (on) e.inUse = true; else delete e.inUse;
      return { ok:true, name:txt(e.name) || UNNAMED_GEAR };
    }
    const def = !e.custom && typeof e.id==="string" ? equipmentById(e.id) : null;
    if (!def || !Array.isArray(def.grants) || !def.grants.some(wornGrant)) return { ok:false, why:"This has nothing to switch on." };
    if (on) e.inUse = true; else delete e.inUse;
    return { ok:true, name:def.name };
  }
  // What a written-in row's Spellcasting picks can name (Decision 341), read from the data: the Domains, the Glyph
  // words in Domain order, and the forms' Disciplines with the names the Arcanist's list gives them. Total.
  function spellModChoices(){
    const out = { domain:[], glyph:[], discipline:[] };
    try {
      for (const d of Array.isArray(D().domains) ? D().domains : []){
        if (!isPlainObj(d) || typeof d.id!=="string" || !d.id) continue;
        out.domain.push({ id:d.id, name:txt(d.name) || d.id });
        for (const w of Array.isArray(d.glyphs) ? d.glyphs : []) if (typeof w==="string" && w) out.glyph.push({ id:w, name:w, domain:d.id });
      }
      const named = ((D().archetypes||[]).map(a=>a && a.coreMechanic && a.coreMechanic.disciplines).find(x=>x && Array.isArray(x.list))||{}).list || [];
      const forms = ((D().spellcraftRules||{}).forms||{}).disciplines;
      for (const id of Array.isArray(forms) ? forms : []){
        if (typeof id!=="string" || !id) continue;
        const n = named.find(x=>x && x.id===id);
        out.discipline.push({ id, name: n && txt(n.name) ? n.name : id });
      }
    } catch (e) { /* total */ }
    return out;
  }
  // Decision 341: set, change or clear the one casting modifier on a row you wrote in. `mod` is { to, amount, on }:
  // `to` tn, th or hits; `amount` the size, a whole number from 1, typed positive (the sign is stored here: tn and th
  // down, hits up); `on` "" for any spell, or "domain:<id>", "glyph:<word>" or "discipline:<id>". `null` clears it,
  // and In use with it. A first modifier on a row ticks In use (you wrote it in to use it); later changes leave the
  // box as it is. A refusal writes nothing.
  function setGearSpellMod(ch, index, mod){
    const e = listOf(ch, "gear")[index];
    if (!isPlainObj(e)) return { ok:false, why:"That isn't on the sheet." };
    if (!writtenGear(e)) return { ok:false, why:"Only gear you wrote in can be changed here." };
    if (mod===null){ delete e.spellMod; delete e.inUse; return { ok:true, spellMod:null, inUse:false }; }
    if (!isPlainObj(mod) || !["tn", "th", "hits"].includes(mod.to)) return { ok:false, why:"Pick TN, TH or Hits." };
    const amount = typeof mod.amount==="string" ? (/^\s*\d+\s*$/.test(mod.amount) ? parseInt(mod.amount, 10) : NaN) : mod.amount;
    if (typeof amount!=="number" || !Number.isSafeInteger(amount) || amount<1) return { ok:false, why:"How much is a whole number, 1 or more." };
    const on = mod.on===undefined || mod.on===null ? "" : mod.on;
    let filter = null;
    if (typeof on!=="string") return { ok:false, why:"Pick from the list." };
    if (on!==""){
      const at = on.indexOf(":"), kind = at<0 ? "" : on.slice(0, at), value = at<0 ? "" : on.slice(at + 1);
      const list = GEAR_SPELL_FILTERS.includes(kind) ? spellModChoices()[kind] : null;
      if (!list || !list.some(c=>c.id===value)) return { ok:false, why:"Pick from the list." };
      filter = [kind, [value]];
    }
    const had = gearSpellModOk(e.spellMod);
    const next = { to:mod.to, amount: mod.to==="hits" ? amount : -amount };
    if (filter) next[filter[0]] = filter[1];
    e.spellMod = next;
    if (!had) e.inUse = true;
    if (e.inUse!==true) delete e.inUse;
    return { ok:true, spellMod:gearSpellModCopy(next), inUse:e.inUse===true };
  }

  // Which upgrades a piece can take, and why not when it can't (Gear: one mod
  // slot each, a quality floor, and only the `repeatable` ones twice). A
  // custom piece states no slots or quality, so neither limit applies to it.
  function upgradeOptions(ch, index){
    const e = listOf(ch, "armor")[index];
    if (!e || typeof e!=="object") return null;
    const p = armorPiece(e, index), order = (D().armorRules||{}).qualityOrder || [];
    const body = p.slot==="body";
    const slots = !body ? 0 : p.custom ? null : p.mods;
    const used = p.upgrades.length;
    const rank = q => order.indexOf(q);
    // A `retired` upgrade still works where it's installed; it just isn't offered (Decision 143).
    const options = (D().armorUpgradeGlossary||[]).filter(g=>!g.retired).map(g=>{
      let why = null;
      if (!body) why = "Only body armor takes upgrades.";
      else if (slots!=null && used>=slots) why = slots===1 ? "Its one mod slot is taken." : slots ? `All ${slots} mod slots are taken.` : `${p.name} has no mod slots.`;
      else if (!g.repeatable && (p.upgrades.includes(g.id) || p.features.includes(g.id))) why = "Already installed.";
      else if (g.minQuality && rank(p.quality)>=0 && rank(p.quality)<rank(g.minQuality)) why = `Needs ${g.minQuality} quality or better.`;
      return { id:g.id, ok:!why, why, description:g.description||"" };
    });
    return { name:p.name, slots, used, free: slots==null ? null : Math.max(0, slots-used), options };
  }
  function addUpgrade(ch, index, id){
    const u = upgradeOptions(ch, index);
    const o = u && u.options.find(x=>x.id===id);
    if (!o) return { ok:false, why:"Choose an upgrade." };
    if (!o.ok) return { ok:false, why:o.why };
    const e = ch.armor[index];
    if (!Array.isArray(e.upgrades)) e.upgrades = [];
    e.upgrades.push(id);
    return { ok:true };
  }
  function removeUpgrade(ch, index, at){
    const e = listOf(ch, "armor")[index];
    if (!e || !Array.isArray(e.upgrades) || !(at>=0 && at<e.upgrades.length)) return { ok:false, why:"No such upgrade." };
    e.upgrades.splice(at, 1);
    return { ok:true };
  }

  // The after-fight wear roll (0530): the die is the GM's call by difficulty,
  // and the roll comes off the top of Durability. It can leave armor
  // Compromised, never scrap -- only Massive does that. A feature with an
  // `afterEncounter` roll (Self-Healing) is asked for in the same action.
  // `noHit` (End encounter's form, Decision 372): no wear die, only that roll. It's after *each* encounter, hit or not.
  function armorWear(ch, index, input){
    input = input || {};
    const e = listOf(ch, "armor")[index];
    if (!e || typeof e!=="object") return { ok:false, why:"That armor isn't on the sheet." };
    const p = armorPiece(e, index);
    if (p.slot!=="body") return { ok:false, why:`${p.name} doesn't track Durability.` };
    const noHit = input.noHit===true;
    const die = noHit ? "" : ((D().armorRules||{}).integrityLossByDifficulty||{})[input.difficulty];
    if (!noHit && !die) return { ok:false, why:"Choose how hard the fight was." };
    const r = noHit ? { ok:true, value:0 } : checkRoll(die, input.roll, "wear die");
    if (!r.ok) return r;
    const lost = Math.min(r.value, p.integrity);
    let loss = p.integrityLoss + lost, selfHeal = null;
    const sh = p.scrapped ? null : p.features.map(f=>featureById(f)).find(f=>f && f.afterEncounter);
    if (sh){
      const A = sh.afterEncounter;
      const c = checkRoll(A.checkDie, input.selfHealCheck, `${sh.id} roll`);
      if (!c.ok) return c;
      let healed = 0;
      if (c.value >= A.succeedsOn){
        const h = checkRoll(A.restoresDie, input.selfHealRoll, "Durability it regains");
        if (!h.ok) return h;
        healed = Math.min(h.value, loss);       // "Cannot restore DUR beyond the armor's maximum" (the book's INT)
        loss -= healed;
      }
      selfHeal = { feature:sh.id, check:c.value, healed };
    }
    e.integrityLoss = loss;
    return { ok:true, name:p.name, die, rolled:r.value, lost, selfHeal,
             before:p.integrity, after:p.integrityMax - loss };
  }
  // Repair: a Field Repair Kit (the player's roll on `repairKitDie`) or an
  // armorer (all of it). Scrap can't be repaired (0530).
  function repairArmor(ch, index, input){
    input = input || {};
    const e = listOf(ch, "armor")[index];
    if (!e || typeof e!=="object") return { ok:false, why:"That armor isn't on the sheet." };
    const p = armorPiece(e, index);
    if (p.slot!=="body") return { ok:false, why:`${p.name} doesn't track Durability.` };
    if (p.scrapped) return { ok:false, why:`${p.name} is scrap. It can't be repaired.` };
    if (p.integrityLoss<=0) return { ok:false, why:`${p.name} is already at full Durability.` };
    let restored = p.integrityLoss;
    if (!input.full){
      const r = checkRoll((D().armorRules||{}).repairKitDie, input.roll, "repair die");
      if (!r.ok) return r;
      restored = Math.min(r.value, p.integrityLoss);
    }
    e.integrityLoss = p.integrityLoss - restored;
    return { ok:true, name:p.name, restored, after:p.integrityMax - e.integrityLoss };
  }

  // Natural Healing (0550): BOD per day of real rest. The engine proposes the
  // number; the GM may halve it for pushing on, so the player can change it.
  // Decision 236: Rapid Healing and Fast Metabolism multiply it (`times`), and with Speed Heal they multiply each other
  // on the day it doubles (a rest of more than one day: Speed Heal doubles one day, not all of them).
  // `opts` ({ days, speed }) asks for `proposed`, and `factors` names each multiplier that went into it. The Rest panel,
  // its history label and the tests all read this one number.
  function naturalHealing(ch, opts){
    const N = ((D().recoveryRules||{}).naturalHealing) || {};
    const stat = normStat(N.stat || "BOD");
    const perDay = stat ? Math.max(0, statTable(ch)[stat].value) : 0;
    const speedHealMultiplier = Number(N.speedHealMultiplier)||1;
    const times = grants(ch).healTimes.concat(aberrationState(ch).healTimes).map(t=>({ name:t.name, x:t.x }));
    const o = isPlainObj(opts) ? opts : {};
    const days = Math.max(0, Math.floor(Number(o.days))||0);
    // Speed Heal is "2× healing rate for 24 hours" (0460): one dose doubles one day, so its factor carries `days: 1`
    // and every other factor (no `days`) multiplies each day of the rest.
    const factors = times.slice();
    const dosed = o.speed===true && speedHealMultiplier>1;
    if (dosed) factors.push({ name:"Speed Heal", x:speedHealMultiplier, days:1 });
    const daily = times.reduce((n, f)=>n * f.x, perDay);
    return { stat, perDay, speedHealMultiplier, times, factors, days, daily,
             proposed: Math.floor(daily * days + (dosed && days>=1 ? daily * (speedHealMultiplier - 1) : 0)),
             text: N.text||"", speedHealText: N.speedHealText||"" };
  }
  // One writer for both kinds of healing. Natural takes HP and nothing else:
  // it never touches Massive levels or clears a Condition. Focused Healing can
  // also clear the Conditions `recoveryRules.focusedHealing.clears` names
  // (Injured), by index, and restore Massive levels (CQ6: with a replacement).
  // Withering is trimmed to the damage left, as every lowering of it is.
  // A Nanomed Kit (Decision 105, 0540's list): dose n inside a day regenerates
  // 1 HP every n rounds for BOD rounds, so it proposes floor(BOD / n). The
  // player can change the number: a fight that ends early stops it.
  function nanomedKit(ch, dose){
    const N = ((D().recoveryRules||{}).nanomed) || {};
    const n = Math.max(1, Math.floor(Number(dose)||1));
    const stat = normStat(N.roundsStat || "BOD");
    const rounds = stat ? Math.max(0, statTable(ch)[stat].value) : 0;
    const dying = ((D().damageRules||{}).whileDying||{}).condition;
    const clears = [...(N.clears||[]), ...(N.endsDying && dying ? [dying] : [])];
    return { dose: n, rounds, everyRounds: n, proposed: Math.floor(rounds / n), clears,
             text: N.text || "", doseText: N.doseText || "" };
  }
  // Focused Healing clears only what the player ticks; a Nanomed Kit clears
  // everything on its list that's active, Dying and its Death Marks included.
  function heal(ch, input){
    input = input || {};
    const F = ((D().recoveryRules||{}).focusedHealing) || {};
    const focused = input.kind==="focused", nanomed = input.kind==="nanomed";
    if (!focused && !nanomed && input.kind!=="natural") return { ok:false, why:"Natural or Focused Healing?" };
    const hp = (input.hp==null || input.hp==="") ? 0 : Math.floor(Number(input.hp));
    if (!(hp>=0)) return { ok:false, why:"Enter the HP restored." };
    const t = ch.trackers, conds = t.conditions, hs = hlState(ch);
    const kit = nanomed ? nanomedKit(ch, input.dose) : null;
    // Decision 367: with `byRound` (an encounter is running) the kit heals nothing now; its HP comes at each Turn Reset.
    const byRound = nanomed && input.byRound===true;
    const clear = nanomed ? conds.map((e,i)=>i).filter(i=>conds[i] && kit.clears.includes(conds[i].id))
      : focused ? [...new Set((input.clear||[]).map(Number))]
      .filter(i=>conds[i] && (F.clears||[]).includes(conds[i].id)) : [];
    const massive = focused ? Math.min(nonNegInt(input.massive), hs.massive) : 0;
    const w = _healMath(hs, byRound ? kit.proposed : hp, massive>0, ch.houseRules);
    if (!w.healed && !clear.length && !massive)
      return { ok:false, why: !hs.damage ? "There's no damage to heal." : hs.capacity ? (byRound ? "This dose wouldn't heal anything." : "Enter the HP restored.") : "Every Health Level is gone. Focused Healing can bring one back." };
    if (!byRound){
      t.damage = w.after;
      t.witheringDamage = Math.min(nonNegInt(t.witheringDamage), t.damage);
      t.massiveLevels = hs.massive - massive;
    }
    const cleared = clear.sort((a,b)=>b-a).map(i=>{ const e = conds[i]; removeCondition(ch, i); return e; }).reverse();
    if (byRound){
      startKitTimer(ch, kit);
      return { ok:true, healed:0, restored:0, cleared, discarded:0, before:hs.damage, after:hs.damage,
               byRound:{ rounds:kit.rounds, every:kit.everyRounds, total:kit.proposed } };
    }
    return { ok:true, healed:w.healed, restored:massive, cleared, discarded:w.discarded, before:w.before, after:w.after };
  }
  // The one place healing's arithmetic lives (Decision 220), so no panel subtracts
  // on its own. Healing counts from 0 HP: when it restores HP or a Massive level
  // (`alsoRestoring`), damage past zero is wiped first, against TODAY's capacity,
  // before the HP comes off and before a restored level raises it. A heal that
  // restores nothing wipes nothing. `houseRules.keepDamagePastZero` keeps it all.
  // Pure: it returns the new total; the caller writes it.
  function _healMath(hs, hp, alsoRestoring, rules){
    const kept = !!rules && rules.keepDamagePastZero===true;
    const wiped = kept ? hs.damage : Math.min(hs.damage, hs.capacity);
    const healed = Math.min(hp, wiped);
    const base = healed>0 || alsoRestoring ? wiped : hs.damage;
    return { healed, discarded: hs.damage - base, before:hs.damage, after: base - healed };
  }
  // One Heal step from Main's or the popover's stepper: n HP, counted from 0 HP
  // like any healing, and Withering trimmed to what is left. Refuses nothing --
  // a step at no damage is the stepper's greyed state, not the engine's.
  function healStep(ch, n){
    const t = ch.trackers;
    const w = _healMath(hlState(ch), nonNegInt(n), false, ch.houseRules);
    t.damage = w.after;
    t.witheringDamage = Math.min(nonNegInt(t.witheringDamage), t.damage);
    return Object.assign({ ok:true }, w);
  }

  // ── A round's healing (Decision 268, W132) ──
  // Supernatural healing never restores Withering ("never Withering": 0413, 0414). heal() and healStep() trim Withering to
  // the damage left, so a heal capped after the fact would still lower it: the HP is capped at what is left above
  // Withering BEFORE _healMath, which still wipes damage past zero first (Decision 220). witheringDamage is never written.
  function _healable(ch, over){
    const hs = hlState(ch, over), w = nonNegInt(((ch||{}).trackers||{}).witheringDamage);
    const room = Math.max(0, _healMath(hs, Infinity, false, ch && ch.houseRules).healed - w);
    return { hs, room };
  }
  function _supernaturalHeal(ch, hl, over){
    const { hs, room } = _healable(ch, over);
    const hp = Math.min(Math.max(0, Math.floor(hl)) * hs.hpPer, room);
    const m = _healMath(hs, hp, false, ch && ch.houseRules);
    const why = hp>0 ? "" : !hs.damage ? "Nothing to heal." : "Only Withering is left.";
    return { hp:m.healed, from:m.before, to:m.after, why };
  }
  // The one reader of what heals at the next Turn Reset: the form's Regeneration (unless Withering has ended the form) and
  // each running power's `roundHeal`. Each heal sees the last one's result. `over` ({ damage }) is the ticked state.
  function roundHeals(ch, over){
    const out = [];
    if (!ch || typeof ch!=="object" || !isPlainObj(ch.trackers)) return out;
    let damage = hlState(ch, over).damage;
    const push = (id, name, hl, by, ended, note)=>{
      const h = ended ? { hp:0, from:damage, to:damage, why:"The form has ended." } : _supernaturalHeal(ch, hl, { damage });
      damage = h.to;
      out.push({ id, name, hl, hp:h.hp, from:h.from, to:h.to, leftFrom:hlState(ch, { damage:h.from }).hpLeft, leftTo:hlState(ch, { damage:h.to }).hpLeft, why:h.why, by, note:note||"" });
    };
    const view = formView(ch);
    if (view && view.regen && view.regen.hl>0) push(view.regen.id, view.regen.name, view.regen.hl, view.regen.by, view.ended, view.regen.note);
    for (const r of runningPowers(ch)){
      const g = (Array.isArray(r.def.grants) ? r.def.grants : []).find(x=>isPlainObj(x) && x.type==="roundHeal");
      if (!g) continue;
      const hl = Math.floor(finiteOr0(g.perRank) * (Number(r.rank) || 1) + finiteOr0(g.plus));
      if (hl>0) push(r.id, r.name, hl, null, false);
    }
    // Decision 367: a timed heal comes after the supernatural ones, from each last one's result, and is not held back by
    // Withering: it trims it to the damage left, as heal() does (applyReset).
    for (const row of timers(ch)){
      if (!row.heal) continue;
      const hs = hlState(ch, { damage }), m = _healMath(hs, row.heal, false, ch.houseRules);
      damage = m.after;
      out.push({ id:row.key.slice("effect:".length), name:row.name, hl:null, hp:m.healed, from:m.before, to:m.after, leftFrom:hs.hpLeft,
                 leftTo:hlState(ch, { damage:m.after }).hpLeft, why: m.healed ? "" : "Nothing to heal.", by:null, note:"" });
    }
    return out;
  }

  // Turn Reset (plan P8): a bookkeeping helper, not an automation. Each active
  // Condition with `ongoing` damage ticks -- a fixed amount (Bleeding) or the
  // number entered for its source (Burning, Shocked). The damage goes straight
  // onto the total: it isn't a hit, so armor and Shock don't come into it
  // (0540 asks Shock of "a single hit"), but At Zero and Dying do. `input`:
  //   { sources: { [condition index]: hp } }
  // Every Condition's recovery is listed as text; the one check run is Dying's,
  // which is asked (the player marks it) and applyReset adds a failed one's mark.
  function resolveReset(ch, input){
    input = input || {};
    const W = (D().damageRules||{}).whileDying || {};
    const conds = (((ch||{}).trackers||{}).conditions) || [];
    const ticks = [], recovery = [];
    conds.forEach((e,i)=>{
      const def = e && conditionById(e.id);
      if (!def) return;
      const loc = locationById(e.location);
      recovery.push({ index:i, name: def.name + (loc ? ` (${loc.name})` : ""), recovery: def.recovery||"" });
      const o = def.ongoing;
      if (!o) return;
      const v = o.source ? (input.sources||{})[i] : o.hp;
      ticks.push({ index:i, id:def.id, name:def.name, source:!!o.source,
                   hp: v==null || v==="" ? null : nonNegInt(v) });
    });
    const missing = ticks.find(t=>t.hp==null);
    if (missing) return { ok:false, why:`Enter this round's ${missing.name} damage. Put 0 if it's out.`, ticks, recovery };
    // Decisions 351 and 352: the chrome bill's check is asked here. A Power Short the player picked for a fail on Aux is damage this
    // round (the NCI's Aux, as raw damage), so it is in `total` and At Zero and Dying read it.
    const chromeNow = chromeBill(ch), chromeCk = chromeCheck(ch, chromeNow);
    const pick = isPlainObj(input.sysFail) ? input.sysFail : null, pickRow = pick && pick.held!==true && typeof pick.row==="string" ? sfRow(pick.row) : null;
    const shortDmg = chromeCk && chromeCk.sysFail && pickRow && pickRow.damage==="aux" && nciWorks(ch) ? nci(ch).aux : 0;
    const total = ticks.reduce((n,t)=>n+t.hp, 0) + shortDmg;
    const before = hlState(ch), after = hlState(ch, { damage: before.damage + total });
    const d = damagePrompts(ch, before, after);
    // Decision 220 (F24 closed, Deighton Q5): while Dying the WILL check is asked
    // at every Reset, and each source that ticks is a Death Mark on top.
    const ticking = ticks.filter(t=>t.hp>0).length;
    const marks = d.dying ? ticking : 0;
    const dyingCheck = d.dying ? { check:W.resetCheck, text:W.resetText } : null;
    const notes = [];
    // Decision 225: the SFR spent this round is cleared by a Reset, and that alone is worth applying.
    const turnSpend = archPanels(ch).filter(p=>p && p.type==="tracker" && p.turnCap && p.resource && turnCount(ch, p)>0)
      .map(p=>({ title:txt(p.title), spent:turnCount(ch, p) }));
    // Decision 266: what is running is charged again into the new round. `input.stop` is the ids the player ticked Stop on.
    const running = resetRunning(ch, input.stop).map(({ id, name, sfr, payable, left })=>({ id, name, sfr, payable, left: Number.isFinite(left) ? left : null }));
    // Decision 268 (HQ19): At Zero, Dying and a held spell's check are asked from the ticks above. The round's heals come
    // after, against the ticked damage, and a Condition an Aberration ends goes last. `final` is the track after the heals.
    const heals = roundHeals(ch, { damage: after.damage });
    const final = hlState(ch, { damage: heals.length ? heals[heals.length - 1].to : after.damage });
    const enders = aberrationState(ch).resetEnds;
    const ends = [];
    conds.forEach((e,i)=>{
      const by = e && enders.find(x=>x.id===e.id);
      if (!by) return;
      const def = conditionById(e.id), loc = locationById(e.location);
      ends.push({ index:i, id:def.id, name: def.name + (loc ? ` (${loc.name})` : ""), by:by.by });
      if (by.note && !notes.includes(by.note)) notes.push(by.note);
    });
    // a flagged rule says it is unsettled (F50, F51), only where it has damage to act on: not every round at full health
    heals.forEach(h=>{ if (h.note && h.from>0 && !notes.includes(h.note)) notes.push(h.note); });
    // Decision 349: Turn Reset bills chrome, every part on and every use (CHQ56).
    // Decisions 351 and 352: the check it would ask.
    const chrome = { ...chromeNow, check:chromeCk, sysFail:!!(chromeCk && chromeCk.sysFail) };
    // Decision 366: each timer a Reset counts down (one that reaches 0 ends). A Condition an Aberration ends this press
    // is one line already, so its count isn't listed too.
    const gone = new Set(ends.map(x=>x.index));
    const counting = timers(ch).filter(x=>!(x.kind==="condition" && gone.has(x.conditionIndex)))
      .map(x=>({ ...x, rounds:x.rounds - 1, ends:x.rounds - 1<=0 }));
    // Decision 359: an open encounter's round closes with this Reset, and that alone makes it worth applying.
    const round = encounterOpen(ch) ? { closes:ch.trackers.encounter.round, next:Math.min(ENCOUNTER_ROUND_MAX, ch.trackers.encounter.round + 1) } : null;
    const due = total>0 || !!dyingCheck || turnSpend.length>0 || running.length>0 || heals.some(h=>h.hp>0) || ends.length>0 || chrome.draw>0 || chrome.clears || counting.length>0;
    return { ok:true, ticks, total, before, after, dying:d.dying, marks,
             prompts: { atZero:d.atZero, dyingCheck, concentration:d.concentration, chromeCheck:chromeCk ? { th:chromeCk.th, onAux:chromeCk.onAux } : null },
             recovery, notes, turnSpend, running, heals, ends, final, chrome, timers:counting, round,
             due, hasEffect: due || !!round };
  }
  // The one writer, re-resolving from its inputs like applyHit. `choices`:
  //   { atZero: "pass"|"fail", dyingCheck: "pass"|"fail", chromeCheck: "pass"|"fail", stop: [power ids to stop rather than keep running] }
  // A missing chromeCheck answer applies neither outcome (as the Dying check's does, Decision 220). `input.sysFail` is the System Failure
  // pick, read only when a fail on Aux is marked.
  function applyReset(ch, input, choices){
    choices = isPlainObj(choices) ? choices : {};
    const stop = Array.isArray(choices.stop) ? choices.stop.filter(x=>typeof x==="string") : [];
    const failed = choices.chromeCheck==="fail";
    const r = resolveReset(ch, Object.assign({}, input, { stop, sysFail:failed && isPlainObj(input) ? input.sysFail : undefined }));
    if (!r.ok) return r;
    const ck = r.chrome.check, answer = ck && (choices.chromeCheck==="fail" || choices.chromeCheck==="pass") ? choices.chromeCheck : null;
    if (ck && ck.sysFail && answer==="fail"){ const v = systemFailurePick(ch, isPlainObj(input) ? input.sysFail : null); if (v.why) return { ok:false, why:v.why }; }
    const t = ch.trackers;
    t.damage = r.final.damage;      // the ticks, then the round's heals (Decision 268 and, last, Decision 367's timed ones)
    // Supernatural heals never touch Withering; a timed heal does, and trims it to the damage left, as heal() does.
    if (r.heals.some(h=>h.hl===null && h.hp>0)) t.witheringDamage = Math.min(nonNegInt(t.witheringDamage), t.damage);
    sfrRoundClear(ch);
    // Decision 266: the round is cleared first, then each kept power is charged into the new one, through the one writer.
    const { charged, stopped } = chargeRunning(ch, stop);
    const marks = r.marks + (r.prompts.dyingCheck && choices.dyingCheck==="fail" ? 1 : 0);
    const added = [];
    const A = r.prompts.atZero;
    if (A) ((choices.atZero==="pass" ? A.onPass : choices.atZero==="fail" ? A.onFail : null) || [])
      .forEach(id=>{ if (addCondition(ch, { id }).ok) added.push(id); });
    if (marks){
      const i = t.conditions.findIndex(e=>e && e.id===((D().damageRules||{}).whileDying||{}).condition);
      if (i>=0) setConditionMarks(ch, i, (Number(t.conditions[i].marks)||0) + marks);
    }
    // Decision 268: Conditions an Aberration ends go last, highest index first, after anything this press added.
    r.ends.map(x=>x.index).sort((a,b)=>b-a).forEach(i=>removeCondition(ch, i));
    // Decision 349: the chrome bill goes last. Overdraw is Exhaustion, through the one TOL writer, then the round clears.
    let exhaustion = null;
    if (r.chrome.over>0){ const g = gainExhaustion(ch, r.chrome.over); if (g.ok) exhaustion = { before:g.before, after:g.after }; }
    chromeClear(ch);
    // Decisions 351, 352 and 366: the timers already running count down first (so a row landed now starts at its full count), then the check's outcome.
    const counted = countDown(ch);
    let sysFail = null;
    if (ck && answer==="fail" && !ck.onAux) chromeSet(ch, { aux:true, auxTH:ck.th });
    else if (ck && answer==="fail"){ chromeSet(ch, { auxTH:ck.th }); sysFail = systemFailure(ch, input.sysFail, { noDamage:true }); }
    else if (ck && answer==="pass" && ck.onAux) chromeSet(ch, { auxTH:ck.th });
    // Decision 363: a timer ending or a System Failure moves a part's BOD, and TOL with it, so `after` is read once both have landed.
    if (exhaustion){ const now = tolLeft(ch); if (now) exhaustion.after = now.left; }
    // Decision 359: an open encounter's round closes with the Reset, in the same commit.
    let round = null;
    if (encounterOpen(ch)){ round = Math.min(ENCOUNTER_ROUND_MAX, ch.trackers.encounter.round + 1); ch.trackers.encounter.round = round; ch.trackers.encounter.at = lastSeq(ch) + 1; }
    return { ok:true, result:r, marks, added, charged, stopped, ended: r.ends, round, timersEnded:counted.names,
             chrome:{ draw:r.chrome.draw, capacity:r.chrome.capacity, over:r.chrome.over, exhaustion, check:ck ? { th:ck.th, onAux:ck.onAux, answer } : null, sysFail, ended:counted.failures } };
  }

  // What `read` says once this Reset is applied, read off a copy so nothing is written. A System Failure pick that isn't finished is
  // left out. Null where `read` has nothing to say.
  function resetLands(ch, input, choices, read){
    try {
      const run = c => { const copy = JSON.parse(JSON.stringify(ch)), r = applyReset(copy, input, c); return r.ok ? { copy, r } : null; };
      const done = run(choices) || run(Object.assign({}, choices, { chromeCheck:undefined }));
      const left = done ? read(done.copy) : null;
      return left==null ? null : { left, ended:done.r.chrome.ended, sysFail:!!done.r.chrome.sysFail && !done.r.chrome.sysFail.held };
    } catch (e) { return null; }
  }
  // TOL and HP both rest on a part's BOD, which a timer ending or a System Failure moves after the bill and the ticks.
  function resetTol(ch, input, choices){ return resetLands(ch, input, choices, c=>{ const t = tolLeft(c); return t ? t.left : null; }); }
  function resetHp(ch, input, choices){ return resetLands(ch, input, choices, c=>hlState(c).hpLeft); }

  function luckState(ch){
    const L = D().resources.luck;
    const max = L.startingValue + ch.trackers.luck.bonus + adjFor(ch,"LUCK");
    const spent = ch.trackers.luck.spent||0;
    // Lucky/Unlucky shift what each spend action costs; never below 0.
    const costDelta = grants(ch).luckCost;
    const spendActions = (L.spend||[]).map(sa=>
      ({ ...sa, cost: Math.max(0, sa.cost + (costDelta[sa.id]||0)) }));
    return { max, spent, current: Math.max(0, max - spent),
             spendActions, refresh: L.refresh };
  }

  // Sanity (0300, 0540, 0550; O1). `loss` is the stored input as written; `lost` is the SAN that is actually gone
  // (never past the floor), and what IP and Steadied restore from. A stored loss past the floor reads as the floor
  // and is normalised by the next writer, never by a reader or migrate() (constraint 7).
  const sanityRules = () => (D().sanityRules)||{};
  function sanFloor(){ const r = D().derived.find(d=>d.id==="SAN"); return r && typeof r.floor==="number" ? r.floor : 0; }
  function sanStored(ch){
    const t = ch && ch.trackers && ch.trackers.san, n = t && typeof t==="object" ? t.loss : 0;
    return typeof n==="number" && Number.isFinite(n) && n>0 ? n : 0;
  }
  function sanState(ch){
    const max = derived(ch).SAN, floor = sanFloor(), loss = sanStored(ch);
    const current = Math.min(max, Math.max(floor, max - loss));
    const lost = max - current;
    const band = ((sanityRules().bands)||[]).find(b=>current>=b.from && current<=b.to) || null;
    // 0540 takes Pain off Breaker Checks; the SAN Breaker Check is one. Never below the Pain table's floor.
    const ps = painState(ch), pain = -(Number(ps.breakerPenalty)||0) || 0;
    const bf = typeof ps.breakerFloor==="number" ? ps.breakerFloor : floor;
    return { max, loss, current, lost, floor, onFloor: current===floor && lost>0, band,
             breaker:{ target: Math.max(bf, current - pain), pain, floor: bf } };
  }
  // The one writer of `trackers.san.loss`: it stops at the floor and stores nothing past it.
  function sanSetLost(ch, to, from, wanted){
    if (!ch.trackers.san || typeof ch.trackers.san!=="object") ch.trackers.san = { loss:0 };
    const room = Math.max(0, sanState(ch).max - sanFloor());
    const next = Math.max(0, Math.min(room, to));
    ch.trackers.san.loss = next;
    return { ok:true, from, to:next, stopped: wanted>room };
  }
  function sanLoss(ch, delta){
    if (!Number.isInteger(delta)) return { ok:false, why:"Say a whole number of SAN." };
    const from = sanState(ch).lost;
    return sanSetLost(ch, from + delta, from, from + delta);
  }
  function setSanLost(ch, n){
    if (typeof n!=="number" || !Number.isFinite(n)) return { ok:false, why:"Say a whole number of SAN." };
    return sanSetLost(ch, Math.floor(n), sanState(ch).lost, Math.floor(n));
  }
  // A break: its SAN and its Condition(s) in one write. On the floor the SAN stops and the Condition still lands.
  function sanBreak(ch, o){
    const opts = o && typeof o==="object" ? o : {};
    const sev = (sanityRules().severities||[]).find(x=>x.id===opts.severity);
    if (!sev) return { ok:false, why:"Choose Minor, Major or Severe." };
    const ids = opts.sourcePresent===false && Array.isArray(sev.noSource) ? sev.noSource : sev.conditions;
    const source = typeof opts.source==="string" ? opts.source.trim() : "";
    const r = sanLoss(ch, sev.loss);
    const added = [];
    for (const id of ids){
      const entry = { id };
      if (id==="frightened" && source) entry.note = "of " + source;
      if (id==="stunned" && sev.stunNote) entry.note = sev.stunNote;
      if (addCondition(ch, entry).ok) added.push(id);     // one already held doesn't stack: skipped, not a refusal
    }
    return { ok:true, why:"", severity:sev.id, lost: r.to - r.from, conditions:added, held: ids.filter(i=>!added.includes(i)), onFloor:r.stopped, source };
  }
  function sanRecovery(ch, o){
    const R = sanityRules().recovery || {}, opts = o && typeof o==="object" ? o : {};
    const perDay = Math.max(0, Number(R.perDay)||0), days = Math.max(0, Math.floor(Number(opts.days))||0);
    const multiplier = opts.vr===true ? Math.max(1, Number(R.vrMultiplier)||1) : 1;
    const lost = sanState(ch).lost, def = R.gear ? equipmentById(R.gear) : null;
    const gear = def && carriedGear(ch, def.id) ? { id:def.id, name:def.name } : null;
    return { perDay, days, multiplier, proposed: Math.max(0, Math.min(Math.floor(lost), Math.floor(perDay * days * multiplier))), lost, gear,
             text:R.text||"", vrText:R.vrText||"" };
  }

  // Focused Skills (Decision 134). Whatever specialization the character chose
  // may carry `focusedSkills: { ids, choose: { count, category }, all: {
  // throughRank } }`; nothing here asks which archetype that is. The first
  // chosen option that carries one is the one read.
  function focusedSkillSpec(ch){
    for (const o of specializationChosen(ch)){
      const f = o.focusedSkills;
      if (f && typeof f==="object" && !Array.isArray(f))
        return { ids: Array.isArray(f.ids) ? f.ids : [], choose: f.choose || null, all: f.all || null, source: o };
    }
    return null;
  }
  // The creation pick: which skills may be chosen (the category, less the ones
  // the specialization already names), how many, and which stored picks count.
  function focusedPicks(ch){
    const f = focusedSkillSpec(ch);
    if (!f || !f.choose) return null;
    const need = Math.max(0, Number(f.choose.count)||0);
    const options = D().skills.filter(s=>s.category===f.choose.category && !f.ids.includes(s.id)).map(s=>s.id);
    const stored = Array.isArray((ch.archetypeChoices||{}).focusedSkillPicks) ? ch.archetypeChoices.focusedSkillPicks : [];
    const picks = stored.filter((id,i)=>options.includes(id) && stored.indexOf(id)===i);
    const invalid = stored.filter(id=>!options.includes(id));
    return { need, have: picks.length, picks, invalid, options, category: f.choose.category,
             complete: picks.length===need && !invalid.length };
  }
  // Choose or unchoose one pick. The engine owns eligibility and the count, so
  // the wizard and the sheet refuse the same things for the same reason.
  function toggleFocusedPick(ch, skillId){
    const p = focusedPicks(ch);
    if (!p) return { ok:false, why:"Nothing to choose here." };
    const list = ch.archetypeChoices.focusedSkillPicks;
    const i = list.indexOf(skillId);
    if (i>=0){ list.splice(i,1); return { ok:true }; }
    if (!p.options.includes(skillId)) return { ok:false, why:"That skill can't be one of these picks." };
    if (p.have >= p.need) return { ok:false, why:`You've chosen ${p.need}. Unchoose one first.` };
    list.push(skillId);
    return { ok:true };
  }
  // The skills that are Focused by name: the specialization's own plus valid
  // picks. An `all` rule (Jack of All Trades) is a price, not a list, and is
  // read by focusedPrice() alone: it raises no starting cap (0412, F33 closed).
  function focusedSkillIds(ch){
    const f = focusedSkillSpec(ch);
    if (!f) return [];
    const p = focusedPicks(ch);
    return [...new Set([...f.ids, ...(p ? p.picks : [])])];
  }
  // "combat" → "Combat", for the copy that names a pick's category.
  const focusedCategoryName = c => c ? String(c).charAt(0).toUpperCase() + String(c).slice(1) : "";
  // The archetype's free-ranks pool (the Professional's Natural Advantages):
  // the baseline trait that carries a `pool`, sized by the scaling row's
  // naturalAdvantageRanks.
  const naturalAdvantagePool = a => ((a||{}).baselineTraits||[]).find(t=>Array.isArray(t.pool)) || null;
  // Does raising this skill to `toRank` pay the Focused price?
  function focusedPrice(ch, skillId, toRank){
    if (focusedSkillIds(ch).includes(skillId)) return true;
    const f = focusedSkillSpec(ch);
    return !!(f && f.all && toRank <= (Number(f.all.throughRank)||0));
  }
  // The most a skill can start at. 0420: the Power Level's Max Skill Rank caps
  // starting rank only, so this is a creation rule; play is capped by
  // ip.rankCap. A Focused Skill adds the scaling row's focusedSkillMaxBonus.
  function skillRankCap(ch, skillId){
    const pl = powerLevel(ch);
    if (!pl) return null;
    const row = scalingRow(ch);
    const bonus = row && focusedSkillIds(ch).includes(skillId) ? (Number(row.focusedSkillMaxBonus)||0) : 0;
    return pl.maxSkillRank + bonus;
  }

  // ── Improvement Points: the journal is the audit trail ────────────────
  function ipState(ch){
    const log = ch.progression.ip.log||[];
    const fromSessions = (ch.sessions||[]).reduce((s,x)=>s + (Number(x.ipEarned)||0), 0);
    const grants = log.filter(e=>e.kind==="grant").reduce((s,e)=>s+e.amount, 0);
    const spent  = log.filter(e=>e.kind!=="grant").reduce((s,e)=>s+e.amount, 0);
    const earned = (ch.progression.ip.earned||0) + fromSessions + grants;
    return { earned, spent, available: earned - spent, log };
  }
  // Decision 227: the one rule for taking a NEW Advantage, shared by Talented and
  // the IP buy. Decision 152's classification, the prerequisites, an option lock,
  // and never a creation-only one (Long-Lived). `opts.ip` adds the IP buy's own
  // gate: an entry whose rule is unsettled (flagged) isn't sold. Pure data decides.
  const advantageBarred = (def, ip) => {
    if (def.creationOnly===true) return `${def.name} can only be taken when a character is made.`;
    if (ip && def.flagged===true) return txt(def.playerNote) || txt((D().appCopy||{}).unsettledRule);
    return "";
  };
  function advantageOffer(ch, def, opts){
    const d = typeof def==="string" ? advById(def) : def;
    if (!isPlainObj(d)) return {ok:false, why:"That isn't an Advantage."};
    const barred = advantageBarred(d, !!(opts && opts.ip));
    if (barred) return {ok:false, why:barred};
    if (!canBuyAdvantage(ch, d)) return {ok:false, why:`${d.name} isn't one a ${((classification(ch)||{}).name)||"being like you"} can buy.`};
    const req = requirementState(ch, "advantage", d.id);
    if (!req.ok) return {ok:false, why:`Needs ${req.unmet.join(", ")}.`};
    const lock = optionLock(ch, "advantage", d.id);
    if (lock.locked) return {ok:false, why:`Locked out by ${lock.by}.`};
    return {ok:true, why:""};
  }
  // What the new rank asks for: a skill or option pick per new slot, or a text.
  // A per-rank pick asks for one slot at the rank it lands on; a flat one asks only
  // when the trait is new. Resolved with the pick's own options, as picksFor does.
  function advantageAsks(def, from, to){
    const out = [];
    for (const pick of Array.isArray(def.picks) ? def.picks : []){
      const per = pick.count==null ? 1 : Math.max(1, Math.floor(Number(pick.count)||1));
      const text = pick.type==="text";
      if (text){ if (from===0) out.push({ pick, text:true, indices:[0], options:[], optional:pick.optional===true, gmApproval:pick.gmApproval===true }); continue; }
      if (!pick.perRank && from>0) continue;
      const start = pick.perRank ? per*(to-1) : 0;
      out.push({ pick, text:false, indices:Array.from({length:per}, (_,i)=>start+i), options:pickOptions(pick, def),
                 optional:pick.optional===true, gmApproval:pick.gmApproval===true });
    }
    return out;
  }
  function ipCost(ch, targetType, targetId, n=1){
    if (targetType==="stat"){
      if (D().ip.cannotRaiseDirectly.includes(targetId))
        return {ok:false, why:`${targetId} cannot be raised directly with IP.`};
      const cur = statValue(ch, targetId);
      const cap = statMax(ch, targetId).max;
      if (cur >= cap) return {ok:false, why:`Stat cap ${cap}.`};
      return {ok:true, cost: cur * D().ip.statIncreaseCost.perPoint, from:cur, to:cur+1};
    }
    // Decision 108: Mastering a Known book spell, 30 IP × its printed TH.
    if (targetType==="spell"){
      const line = grimoire(ch).lines.find(l=>l.id===targetId);
      if (!line) return {ok:false, why:"That spell isn't in the Grimoire."};
      if (line.mastered) return {ok:false, why:`${line.name} is already Mastered.`};
      if (line.masteryCost==null) return {ok:false, why:`${line.name} has no Threshold to master.`};
      return {ok:true, cost: line.masteryCost, from:"known", to:"mastered", index: line.index};
    }
    // Decision 194 (0450): a power or Discipline costs its current rank × 20,
    // and rank 1 in one never trained is a new power's flat price. The cap is
    // IPE's, as for skills.
    if (targetType==="power"){
      const p = powerRanks(ch).find(x=>x.id===targetId);
      if (!p) return {ok:false, why:"That power isn't on this sheet."};
      // A Discipline's first rank waits on its prerequisite in play too (Decision 265).
      const need = p.kind==="discipline" && p.rank===0 ? (disciplineRanks(ch).find(d=>d.id===p.id) || {}).needs : null;
      if (need && !need.met) return {ok:false, why:`${p.name} needs ${need.name} ${need.rank}.`};
      if (p.ranked===false && p.rank >= 1) return {ok:false, why:`${p.name} has no ranks.`};
      if (p.rank >= D().ip.rankCap) return {ok:false, why:`Rank cap ${D().ip.rankCap}.`};
      const price = D().ip.powerIncreaseCost;
      return {ok:true, cost: p.rank===0 ? price.newPower : price.perRank * p.rank, from:p.rank, to:p.rank+1, name:p.name};
    }
    // Decision 227 (0450, Deighton Q24): an Advantage is its `cost` x timesPoints a
    // rank, the same at every rank. Held, it goes up a rank on the bought row;
    // new, it must pass the one eligibility rule Talented shares.
    if (targetType==="advantage"){
      const def = typeof targetId==="string" ? advById(targetId) : null;
      if (!def) return {ok:false, why:"That isn't an Advantage."};
      const rank = heldRank(ch, "advantage", def.id), top = Math.max(1, Math.floor(Number(def.maxRank)||1));
      const times = Number(((D().ip||{}).advantageCost||{}).timesPoints), points = Number(def.cost);
      if (!(times>0) || !(points>=0)) return {ok:false, why:`${def.name} has no price.`};
      const barred = advantageBarred(def, true);
      if (barred) return {ok:false, why:barred};
      if (rank>=top) return {ok:false, why:`${def.name} is at its top rank.`};
      if (rank===0){
        const offer = advantageOffer(ch, def, { ip:true });
        if (!offer.ok) return {ok:false, why:offer.why};
      }
      return {ok:true, cost:points*times, from:rank, to:rank+1, name:def.name, isNew:rank===0, picks:advantageAsks(def, rank, rank+1)};
    }
    // The cost of buying a Disadvantage off, a rank at a time: its pointsGranted x timesPoints. No CP comes back (0450).
    if (targetType==="disadvantage"){
      const def = typeof targetId==="string" ? disById(targetId) : null;
      if (!def) return {ok:false, why:"That isn't a Disadvantage."};
      const rank = heldRank(ch, "disadvantage", def.id);
      if (rank<=0) return {ok:false, why:`You don't have ${def.name}.`};
      // Decision 296 (0431, Ken 2026-11-18): an entry with a `noBuyOff` line isn't sold off for IP, at any rep.
      if (typeof def.noBuyOff==="string" && def.noBuyOff.trim()) return {ok:false, why:def.noBuyOff};
      const times = Number(((D().ip||{}).disadvantageBuyOff||{}).timesPoints), points = Number(def.pointsGranted);
      if (!(times>0) || !(points>=0)) return {ok:false, why:`${def.name} has no price.`};
      return {ok:true, cost:points*times, from:rank, to:rank-1, name:def.name};
    }
    // Lost SAN at sanPerPoint a point, or a Health Level lost to a maiming at healthLevel.
    // Decision 355 adds a third, "sanCeiling": it raises the maximum chrome lowered, and current SAN stays.
    // The first two are clamped to what was lost: nothing here adds past the maximum. Withering isn't a maiming.
    if (targetType==="restore"){
      const R = (D().ip||{}).restore || {};
      if (targetId==="san"){
        // Nothing caps the stored loss, but SAN below the floor isn't lost SAN: only what shows is sold (`lost`).
        const loss = Math.floor(sanState(ch).lost), per = Number(R.sanPerPoint);
        if (!(per>0)) return {ok:false, why:"SAN has no restore price."};
        if (!loss) return {ok:false, why:"No SAN is lost."};
        if (typeof n!=="number" || !Number.isInteger(n) || n<1) return {ok:false, why:"Choose a whole number of SAN."};
        if (n>loss) return {ok:false, why:`Only ${loss} SAN is lost.`};
        return {ok:true, cost:n*per, from:loss, to:loss-n, count:n};
      }
      if (targetId==="massiveLevel"){
        const massive = hlState(ch).massive, price = Number(R.healthLevel);
        if (!(price>0)) return {ok:false, why:"A Health Level has no restore price."};
        if (!massive) return {ok:false, why:"No Health Level is lost to a maiming."};
        return {ok:true, cost:price, from:massive, to:massive-1};
      }
      // Decision 355: Maximum SAN chrome took, bought back at sanCeilingPerPoint, never past what chrome took (chromeSan.room).
      if (targetId==="sanCeiling"){
        const per = Number(R.sanCeilingPerPoint), c = chromeSan(ch);
        if (!(per>0)) return {ok:false, why:"Maximum SAN has no buy-back price."};
        if (!c.room) return {ok:false, why: c.charged>0 ? "Everything chrome took is bought back." : "Chrome hasn't lowered your Maximum SAN."};
        if (typeof n!=="number" || !Number.isInteger(n) || n<1) return {ok:false, why:"Choose a whole number of points."};
        if (n>c.room) return {ok:false, why:`Only ${c.room} can be bought back.`};
        return {ok:true, cost:n*per, from:c.bought, to:c.bought+n, count:n};
      }
      return {ok:false, why:"That can't be restored."};
    }
    // Everything left is a skill. An id that isn't one is refused: it used to be
    // priced as a new skill, and spendIP would write the junk row.
    if (!skillById(targetId)) return {ok:false, why:"That isn't on this sheet."};
    const held = trainingHold(ch, targetId);
    if (held) return {ok:false, why:held};
    const line = skillLine(ch, targetId);
    const cur = line.rank;
    if (cur >= D().ip.rankCap) return {ok:false, why:`Rank cap ${D().ip.rankCap}.`};
    const price = D().ip.skillIncreaseCost;
    const focused = focusedPrice(ch, targetId, cur+1);
    // Decision 97: "5 × current rank" would price rank 0→1 at zero; a new skill
    // after creation is a flat price from the data instead.
    const cost = cur===0 ? price.newSkill : (focused ? price.focusedPerRank : price.perRank) * cur;
    return {ok:true, cost, from:cur, to:cur+1, focused};
  }
  // `extra` is { count } for a SAN restore (default 1), or { picks: { <pickId>: value } }
  // for an Advantage's new rank. Every refusal is made before anything is written.
  function spendIP(ch, targetType, targetId, note, extra){
    const ex = isPlainObj(extra) ? extra : {};
    const c = ipCost(ch, targetType, targetId, ex.count===undefined ? 1 : ex.count);
    if (!c.ok) return c;
    let slots = [];
    if (targetType==="advantage"){
      const r = resolveAsks(ch, targetId, c, ex.picks);
      if (!r.ok) return r;
      slots = r.slots;
    }
    if (ipState(ch).available < c.cost) return {ok:false, why:`Not enough IP (need ${c.cost}).`};
    if (targetType==="stat") ch.stats[targetId].ipe += 1;
    else if (targetType==="spell") grimoireRows(ch)[c.index].stage = "mastered";
    else if (targetType==="power"){
      const ipe = powerIpeOf(ch, targetId) + 1, pr = ch.progression;
      if (!isPlainObj(pr.powerIpe)) pr.powerIpe = {};
      pr.powerIpe[targetId] = ipe;
    }
    else if (targetType==="advantage"){
      if (!Array.isArray(ch.advantages)) ch.advantages = [];
      // The bought row takes the rank; a Natural Advantage's free row is never raised (as Talented).
      const bought = ch.advantages.find(x=>x && x.id===targetId && x.source!=="natural");
      if (bought) bought.rank = Math.floor(Number(bought.rank)||0) + 1;
      else {
        const row = { id:targetId, rank:1, notes:"" }, nat = ch.advantages.find(x=>x && x.id===targetId);
        if (nat && isPlainObj(nat.selections)) row.selections = JSON.parse(JSON.stringify(nat.selections));
        ch.advantages.push(row);
      }
      for (const s of slots) setSelection(ch, "advantage", targetId, s.pickId, s.index, s.value);
    }
    else if (targetType==="disadvantage"){
      const row = canonicalEntry(ch, "disadvantage", targetId), rank = Math.floor(Number(row.rank)||1);
      if (rank > 1) row.rank = rank - 1; else ch.disadvantages = ch.disadvantages.filter(r=>r!==row);
      trimSelections(ch, "disadvantage", targetId);
    }
    else if (targetType==="restore"){
      if (targetId==="san") setSanLost(ch, c.to);             // through the one writer (Decision 331); c.to is what stays lost, whole
      else if (targetId==="sanCeiling"){
        const before = sanState(ch).current;
        ch.progression.sanBought = c.to;                      // Decision 355: points paid for; Max SAN reads them, current SAN stays
        chromeHold(ch, before);
      }
      else ch.trackers.massiveLevels = Math.max(0, hlState(ch).massive - 1);
    }
    else { if (!ch.skills[targetId]) ch.skills[targetId]={rank:0, ipe:0}; ch.skills[targetId].ipe += 1; }
    // A power's or a trait's entry carries its name, as a written power's Add and Improve do.
    const named = targetType==="power" || targetType==="advantage" || targetType==="disadvantage";
    ch.progression.ip.log.push(Object.assign({ date:new Date().toISOString(), kind:"spend", amount:c.cost,
      targetType, targetId, from:c.from, to:c.to, note:note||"" }, named ? { name:c.name } : {}));
    return {ok:true, cost:c.cost};
  }
  // Check the picks a new Advantage rank asks for against their options, before any write.
  function resolveAsks(ch, id, c, given){
    const have = isPlainObj(given) ? given : {}, slots = [];
    const held = picksFor(ch, "advantage", id);
    for (const a of c.picks){
      const label = String(a.pick.label || "choice").toLowerCase(), raw = have[a.pick.id];
      if (a.text){
        const v = raw==null ? "" : raw;
        if (typeof v!=="string") return {ok:false, why:`Write the ${label} as text.`};
        if (!v.trim() && !a.gmApproval && !a.optional) return {ok:false, why:`Write the ${label}.`};
        slots.push({ pickId:a.pick.id, index:0, value:v });
        continue;
      }
      const vals = Array.isArray(raw) ? raw : [raw];
      const taken = new Set((((held.find(h=>h.pick.id===a.pick.id)||{}).chosen)||[]).filter(Boolean));
      for (let i=0; i<a.indices.length; i++){
        const v = vals[i];
        if (v==null || v===""){ if (a.optional) continue; return {ok:false, why:`Choose ${aOrAn(label)} ${label}.`}; }
        if (typeof v!=="string" || !a.options.some(o=>o.id===v && !o.missing)) return {ok:false, why:`That isn't one of the ${label} options.`};
        if (a.pick.distinct){
          if (taken.has(v)) return {ok:false, why:`${(a.options.find(o=>o.id===v)||{name:v}).name} is already chosen. This trait takes a different one for each rank.`};
          taken.add(v);
        }
        slots.push({ pickId:a.pick.id, index:a.indices[i], value:v });
      }
    }
    return {ok:true, slots};
  }
  function grantIP(ch, amount, note){
    amount = nonNegInt(amount);
    if (!amount) return {ok:false, why:"Enter an IP amount."};
    ch.progression.ip.log.push({ date:new Date().toISOString(), kind:"grant", amount, note:note||"" });
    return {ok:true};
  }
  // undoIP was retired by Decision 49 and removed by B4: every IP mutation goes
  // through commit() -> recordAction(), so undoLastAction reverses it structurally.

  // ── Milestones ────────────────────────────────────────────────────────
  function milestoneState(ch){
    // B9: the cadence used to be stated twice -- as prose in the data ("5, 15,
    // 25...") and as arithmetic here -- with nothing connecting them, and
    // milestonePointsPerSession was inert. Both now come from the data, and
    // so does every "5, 15, 25…" a player reads (Decision 135).
    const r = D().milestones.rules;
    const per = r.milestonePointsPerSession==null ? 1 : r.milestonePointsPerSession;
    const sessionMP = (ch.sessions||[]).filter(s=>s.milestonePoint!==false).length * per;
    const mp = sessionMP + ((ch.progression||{}).milestonePoints||0);
    const avail = (first, every) => (every>0 && mp>=first) ? Math.floor((mp-first)/every)+1 : 0;
    // The next Milestone Point total that unlocks one more, or null if none will.
    const next = (first, every) => mp<first ? first : every>0 ? first + avail(first, every)*every : null;
    const cadence = (first, every) => every>0 ? `${first}, ${first+every}, ${first+2*every}…` : `${first}`;
    const g = grants(ch);
    // Long-Lived's Milestone grants land as extra unlocked slots, not an
    // auto-picked Milestone — the existing pick lists handle the rest.
    const minorAvail = avail(r.minorFirstAt, r.minorEvery) + g.minorMilestones;
    const majorAvail = avail(r.majorFirstAt, r.majorEvery) + g.majorMilestones;
    const minorTaken = ch.progression.milestones.minor||[];
    const majorTaken = ch.progression.milestones.major||[];
    return { mp, sessionMP, manualMP: ch.progression.milestonePoints||0,
             minorAvail, majorAvail, minorTaken, majorTaken,
             minorLeft: minorAvail - minorTaken.length,
             majorLeft: majorAvail - majorTaken.length,
             nextMinorAt: next(r.minorFirstAt, r.minorEvery), nextMajorAt: next(r.majorFirstAt, r.majorEvery),
             minorCadence: cadence(r.minorFirstAt, r.minorEvery), majorCadence: cadence(r.majorFirstAt, r.majorEvery) };
  }
  // The printed ladder (Decision 419): a rung for each Milestone the rules give, to 50 or as far as the character's own
  // points reach, with what was taken on it, in the order it was taken. What's past the rungs reached (a trait's or a GM's
  // extra) is in `extras`. A Major's `text` is its benefit and its details; a Minor's is "". A Major from an archetype the
  // character has left keeps its name and no `text`, since it gives them nothing now. Total: no character, or one it can't
  // read, is the empty ladder to 50.
  function milestoneLadder(ch){
    const r = (D().milestones||{}).rules || {};
    let st = null;
    try { if (ch) st = milestoneState(ch); } catch (e) { st = null; }
    const mp = st ? Number(st.mp)||0 : 0, top = Math.max(50, mp), rungs = [];
    for (const [kind, first, every] of [["minor", r.minorFirstAt, r.minorEvery], ["major", r.majorFirstAt, r.majorEvery]]){
      for (let at = Number(first); at<=top && at>0; at += Number(every)){
        rungs.push({ kind, at, taken:null });
        if (!(Number(every)>0)) break;
      }
    }
    rungs.sort((a, b) => a.at - b.at);
    const entry = (kind, t) => {
      const id = txt(t && t.id);
      let m = null;
      try { m = kind==="minor" ? minorDef(id) : majorById(ch, id); } catch (e) { m = null; }
      const text = kind==="major" && m ? [m.benefit, ...(Array.isArray(m.details) ? m.details : []), m.playerNote].filter(x=>typeof x==="string" && x).join(" ") : "";
      const left = kind==="major" && !m ? (D().archetypes||[]).flatMap(a => a && a.growth && Array.isArray(a.growth.majorMilestones) ? a.growth.majorMilestones : []).find(x => x && x.id===id) : null;
      return { id, name:txt((m || left || {}).name) || id, text, power:kind==="major" && m && m.choice && typeof t.power==="string" ? t.power : null };
    };
    const listOf = k => st && Array.isArray(st[k+"Taken"]) ? st[k+"Taken"].filter(isPlainObj) : [];
    const used = { minor:0, major:0 };
    for (const g of rungs){
      const t = listOf(g.kind)[used[g.kind]];
      if (g.at<=mp && t){ g.taken = entry(g.kind, t); used[g.kind]++; }
    }
    const extras = ["minor","major"].flatMap(k => listOf(k).slice(used[k]).map(t => ({ kind:k, taken:entry(k, t) })));
    return { rungs, extras };
  }
  const noneUnlocked = (tier, at) => `No ${tier} Milestone unlocked${at==null ? "" : ` (next at ${at} MP)`}.`;
  const minorDef = id => (D().milestones.minorShared||[]).find(m=>m && m.id===id) || null;
  // Decision 217: any Minor repeats, at any time. The one refusal left is that
  // none is unlocked (0450: "can be picked again in subsequent Minor Milestones").
  function canTakeMinor(ch, id){
    if (!minorDef(id)) return {ok:false, why:"Unknown milestone."};
    const st = milestoneState(ch);
    if (st.minorLeft<=0) return {ok:false, why:noneUnlocked("Minor", st.nextMinorAt)};
    return {ok:true};
  }
  // One prerequisite vocabulary, one place it's checked (Decision 91). Milestone
  // `prerequisites`, an advantage/disadvantage/skill's `requires`, and a
  // Professional subtype's stat gate all speak the same shape; before this they
  // were three copies that inevitably drifted (`requirementState` never learned
  // `majorCount`/`milestones`/`gear`/`note`/`gmApproval`, so those fields in a
  // `requires` block were silently treated as satisfied). Machine-checkable
  // parts land in `met`/`unmet`; prose parts are surfaced for the table to
  // adjudicate, in `manual`.
  function checkPrereqs(ch, p){
    const met=[], unmet=[], manual=[];
    if (!p) return { met, unmet, manual, ok:true };
    if (p.stats) for (const [sid, need] of Object.entries(p.stats)){
      const norm = normStat(sid);
      const have = norm ? statValue(ch, norm) : 0;
      (have>=need ? met : unmet).push(`${sid} ${need} (you have ${have})`);
    }
    if (p.majorCount){
      const st = milestoneState(ch);
      (st.majorTaken.length>=p.majorCount ? met : unmet)
        .push(`${p.majorCount} Major Milestone${p.majorCount>1?"s":""} taken`);
    }
    const skillName = id => (skillById(id)||{name:id}).name;
    if (p.skills){
      if (p.skills.any){
        const ok = p.skills.any.some(([id,r])=> skillById(id) && skillLine(ch,id).rank>=r);
        (ok?met:unmet).push("Skill: "+p.skills.any.map(([id,r])=>`${skillName(id)} ${r}+`).join(" or "));
      }
      if (p.skills.all){
        const ok = p.skills.all.every(([id,r])=> skillById(id) && skillLine(ch,id).rank>=r);
        (ok?met:unmet).push("Skills: "+p.skills.all.map(([id,r])=>`${skillName(id)} ${r}+`).join(" and "));
      }
      if (p.skills.note) manual.push(p.skills.note);
    }
    if (p.advantages){
      if (p.advantages.all){
        const ok = p.advantages.all.every(([id,r])=>
          (ch.advantages||[]).some(a=>a.id===id && a.rank>=r));
        (ok?met:unmet).push("Advantages: "+p.advantages.all.map(([id,r])=>`${traitName(id)}${r>1?" "+r+"+":""}`).join(", "));
      }
      if (p.advantages.note) manual.push(p.advantages.note);
    }
    if (p.milestones){
      const ok = p.milestones.every(id=>milestoneState(ch).majorTaken.some(t=>t.id===id));
      const names = p.milestones.map(id=>(majorById(ch, id)||{name:id}).name);
      (ok?met:unmet).push("Milestone: "+names.join(", "));
    }
    // Decision 199: `specialization` names the Origins (any of) that may take it.
    if (Array.isArray(p.specialization) && p.specialization.length){
      const mine = specializationIds(ch), opts = ((archetype(ch)||{}).specialization||{}).options || [];
      const name = id => txt((opts.find(o=>o.id===id)||{}).name) || String(id);
      (p.specialization.some(id=>mine.includes(id)) ? met : unmet).push(p.specialization.map(name).join(" or "));
    }
    // Decision 223: `notWith` lists Majors that bar this one if taken; `noSpecializationGained` bars it once another
    // specialization is open.
    if (Array.isArray(p.notWith) && p.notWith.length){
      const taken = new Set(majorTakenIds(ch)), hit = p.notWith.filter(id=>taken.has(id));
      if (hit.length) unmet.push(`Can't be taken with ${hit.map(id=>txt((majorById(ch, id)||{}).name) || String(id)).join(" or ")}`);
    }
    if (p.noSpecializationGained===true && gainedSpecializations(ch).length)
      unmet.push(`Can't be taken once another ${specLabel(ch)} is open`);
    if (p.gear) manual.push(typeof p.gear==="string" ? p.gear : "Gear requirement — see text");
    if (p.note) manual.push(p.note);
    if (p.gmApproval) manual.push("Requires GM approval");
    return { met, unmet, manual, ok: unmet.length===0 };
  }
  // Major prerequisites: everything from checkPrereqs, plus the once-each rule
  // that's about the milestone's own identity rather than its prerequisites.
  function majorPrereqs(ch, m){
    const already = milestoneState(ch).majorTaken.some(t=>t.id===m.id);
    const r = checkPrereqs(ch, m.prerequisites||{});
    const unmet = already ? ["Already taken — Majors are once each.", ...r.unmet] : r.unmet;
    return { met:r.met, unmet, manual:r.manual, ok: unmet.length===0 };
  }
  // A Minor's IP roll (Decision 213): the dice the player rolls and the flat
  // amount added to them. null when the Minor has none, or its spec is malformed.
  function ipRoll(id){
    const m = ((D().milestones||{}).minorShared||[]).find(x=>x && x.id===id);
    const r = m && m.ipRoll;
    if (!isPlainObj(r)) return null;
    const count = Number(r.count), sides = Number(r.sides), plus = Number(r.plus);
    if (!(Number.isInteger(count) && count>0 && Number.isInteger(sides) && sides>0 && Number.isInteger(plus) && plus>=0)) return null;
    return { count, sides, plus };
  }
  const ipRollTotal = (spec, dice) => nonNegInt(dice) + nonNegInt(spec && spec.plus);

  function takeMilestone(ch, tier, id){
    if (tier==="minor"){
      const c = canTakeMinor(ch, id); if (!c.ok) return c;
      if (minorChoiceSpec(id)) return {ok:false, why:"Choose what it gives."};
      ch.progression.milestones.minor.push({id, date:new Date().toISOString()});
    } else {
      const c = majorTakeCheck(ch, id); if (!c.ok) return c;
      if (c.m.choice) return {ok:false, why:"Choose what it gives."};
      ch.progression.milestones.major.push({id, date:new Date().toISOString()});
    }
    return {ok:true};
  }
  // What every way of taking a Major checks first.
  function majorTakeCheck(ch, id){
    const m = majorPool(ch).find(x=>x.id===id);
    if (!m) return {ok:false, why:"Unknown milestone."};
    // Decision 217: the offer follows the archetype. Hiding a Major in the
    // sheet isn't enforcing it, so the engine refuses one that isn't listed.
    if (!majorListed(ch).some(x=>x.id===id)) return {ok:false, why:"That Milestone isn't open to your archetype."};
    const st = milestoneState(ch);
    if (st.majorLeft<=0) return {ok:false, why:noneUnlocked("Major", st.nextMajorAt)};
    const pre = majorPrereqs(ch, m); if (!pre.ok) return {ok:false, why:pre.unmet.join(" ")};
    return {ok:true, m};
  }
  // ── A Major that asks which power (Decision 223) ───────────────────────────
  // A Major's `choice` of type `power` makes taking it ask for one power of another specialization of the
  // archetype. The pick is kept on the Major's row (`power`) and held at rank 1 (splicedPowers); the name of
  // the specialization comes from the data's `specialization.label`.
  const specLabel = ch => txt(((archetype(ch)||{}).specialization||{}).label) || "specialization";
  const specOptionIds = ch => (Array.isArray(((archetype(ch)||{}).specialization||{}).options) ? archetype(ch).specialization.options : [])
    .filter(o=>isPlainObj(o) && typeof o.id==="string" && o.id).map(o=>o.id);
  // Every power of one of this archetype's other specializations: not the one it was made with, not an Innate one.
  function otherSpecPowers(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch)) return [];
    const opts = specOptionIds(ch), mine = specializationIds(ch);
    return (Array.isArray(a.powers) ? a.powers : []).filter(p=>isPlainObj(p) && typeof p.id==="string" && p.id
      && typeof p.origin==="string" && opts.includes(p.origin) && !mine.includes(p.origin));
  }
  // The powers a taken Major's pick holds. A pick that isn't another specialization's power reads as nothing.
  function splicedPowers(ch){
    const out = new Set(), rows = ((((ch||{}).progression||{}).milestones||{}).major);
    if (!Array.isArray(rows) || !rows.length) return out;
    const valid = new Set(otherSpecPowers(ch).map(p=>p.id));
    for (const row of rows){
      if (!isPlainObj(row) || typeof row.power!=="string" || !valid.has(row.power)) continue;
      const m = majorById(ch, row.id);
      if (m && isPlainObj(m.choice) && m.choice.type==="power") out.add(row.power);
    }
    return out;
  }
  // The chooser's view: each other specialization with its powers, and which are held.
  function majorChoice(ch, id){
    const m = majorById(ch, id), spec = m && m.choice;
    if (!isPlainObj(spec) || spec.type!=="power") return {ok:false, why:"That Milestone doesn't ask for anything."};
    const label = specLabel(ch), held = new Set(archetypePowers(ch).map(p=>p.id)), pool = otherSpecPowers(ch);
    const groups = (Array.isArray(archetype(ch).specialization.options) ? archetype(ch).specialization.options : [])
      .filter(o=>isPlainObj(o) && pool.some(p=>p.origin===o.id)).map(o=>({ id:o.id, name:txt(o.name),
        powers: pool.filter(p=>p.origin===o.id).map(p=>({ id:p.id, name:txt(p.name), cost:txt(p.cost), effect:txt(p.effect),
          held:held.has(p.id), off: held.has(p.id) ? "You hold that already." : "" })) }));
    const open = groups.reduce((n, g)=>n + g.powers.filter(p=>!p.held).length, 0);
    return { ok:true, label, groups, open, none: open ? "" : `You hold every power of the other ${label}s.` };
  }
  // Takes a Major that asks, with its pick `{ power }`, or refuses and changes nothing.
  function takeMajorChoice(ch, id, pick){
    const c = majorTakeCheck(ch, id); if (!c.ok) return c;
    if (!isPlainObj(c.m.choice) || c.m.choice.type!=="power") return {ok:false, why:"That Milestone doesn't ask for anything."};
    const pid = isPlainObj(pick) && typeof pick.power==="string" ? pick.power : "";
    const p = otherSpecPowers(ch).find(x=>x.id===pid);
    if (!p) return {ok:false, why:`Choose a power of another ${specLabel(ch)}.`};
    if (archetypePowers(ch).some(x=>x.id===pid)) return {ok:false, why:"You hold that already."};
    ch.progression.milestones.major.push({ id, date:new Date().toISOString(), power:pid });
    return {ok:true, power:{ id:pid, name:txt(p.name) }};
  }
  // Removing a Major also takes its id off the weapon or armor row it was on (Decision 263), unless another copy is held.
  function untakeMilestone(ch, tier, idx){
    const gone = ch.progression.milestones[tier].splice(idx, 1);
    const id = tier==="major" && gone[0] && typeof gone[0].id==="string" ? gone[0].id : null;
    if (id && !majorTakenIds(ch).includes(id))
      for (const kind of ["weapons", "armor"]) listOf(ch, kind).forEach(e=>{
        if (!isPlainObj(e) || !majorsOn(e).includes(id)) return;
        const rest = majorsOn(e).filter(x=>x!==id);
        if (rest.length) e.majors = rest; else delete e.majors;
      });
    return gone;
  }

  // A Major a GM wrote in (Decision 217): a name and what it does, kept on the
  // character as text. It uses a Major slot unless `admin`, costs nothing, and
  // the app computes nothing from it.
  function addCustomMajor(ch, input, opts){
    const name = txt(input && input.name).trim().slice(0, 120), benefit = txt(input && input.benefit).trim().slice(0, 2000);
    if (!name) return {ok:false, why:"Give it a name."};
    const st = milestoneState(ch);
    if (!(opts && opts.admin) && st.majorLeft<=0) return {ok:false, why:noneUnlocked("Major", st.nextMajorAt)};
    const taken = new Set(majorTakenIds(ch));
    let id; do { id = `mm-${randomChars(8)}`; } while (taken.has(id));
    ch.progression.milestones.major.push({ id, custom:true, name, benefit, date:new Date().toISOString() });
    return {ok:true, id};
  }

  // ── Minors that ask a question (Decision 217) ───────────────────────────
  // A Minor's `choice` in the data names what taking it asks: Skilled's two
  // Skills, Honed's Stat, Redeemed's and Talented's Disadvantage or Advantage,
  // Steadied's two restores. `minorChoice` lists the options with their reasons,
  // `takeMinorChoice` validates the pick, applies it and takes the Minor in one
  // call, or refuses and changes nothing. Nothing here names a Minor.
  const minorChoiceSpec = id => { const m = minorDef(id); return m && isPlainObj(m.choice) ? m.choice : null; };
  const choiceCap = () => Math.max(1, Number((D().ip||{}).rankCap)||10);
  // The eleven Stats Honed can raise: the Basic Stats, then the derived and
  // pooled ones the Adjustments ledger already takes (TOL, WILL, LUCK).
  const honedTargets = ch => D().stats.map(s=>({ id:s.id, name:s.name||s.id, value:statValue(ch, s.id), basic:true }))
    .concat(["WILL","TOL"].map(id=>({ id, name:((D().derived||[]).find(d=>d.id===id)||{}).name||id, value:derived(ch)[id], basic:false })),
            [{ id:"LUCK", name:"Luck", value:luckState(ch).max, basic:false }]);
  const heldRow = (ch, kind, id) => (Array.isArray(ch[kind]) ? ch[kind] : []).find(r=>r && r.id===id) || null;
  // What a choice offers this character: { ok, type, count, options:[{ id,
  // name, sub, move, group, off }], none }. `off` is the reason one option
  // can't be picked; `none` is why the Minor can't be taken at all (PQ6), or "".
  function minorChoice(ch, id){
    const spec = minorChoiceSpec(id);
    if (!spec) return { ok:false, why:"That Minor asks nothing." };
    const out = { ok:true, type:spec.type, count:1, options:[], none:"" };
    if (spec.type==="skillRanks"){
      const ranks = Math.max(1, Math.floor(Number(spec.ranks)||1)), cap = choiceCap();
      out.count = Math.max(1, Math.floor(Number(spec.count)||1)); out.ranks = ranks;
      for (const s of D().skills){
        const r = skillLine(ch, s.id).rank;
        out.options.push({ id:s.id, name:s.name, sub:`rank ${r}`, move:`${r} → ${Math.min(cap, r + ranks)}`, trained:r>0, off: trainingHold(ch, s.id) || (r + ranks > cap ? `Rank cap ${cap}.` : "") });
      }
      if (out.options.filter(o=>!o.off).length < out.count) out.none = `Fewer than ${out.count} Skills can go up.`;
    } else if (spec.type==="statPoint"){
      for (const t of honedTargets(ch)){
        const max = t.basic ? statMax(ch, t.id).max : null;
        out.options.push({ id:t.id, name:t.name, sub:t.id, move:`${t.value} → ${t.value+1}`, value:t.value, off: t.basic && t.value >= max ? `Stat cap ${max}.` : "" });
      }
    } else if (spec.type==="disadvantageRank"){
      const max = Number(spec.maxPoints), seen = new Set();
      for (const row of ch.disadvantages||[]){
        const def = row && disById(row.id), rank = Math.max(1, Math.floor(Number(row && row.rank)||1));
        if (!def || seen.has(def.id) || !(Number(def.pointsGranted) <= max)) continue;
        seen.add(def.id);
        out.options.push({ id:def.id, name:def.name, sub:`${def.pointsGranted} a rank · rank ${rank}`, move: rank>1 ? `rank ${rank} → ${rank-1}` : "removed", off:"" });
      }
      if (!out.options.length) out.none = "No Disadvantage to redeem.";
    } else if (spec.type==="advantageRank"){
      const max = Number(spec.maxPoints), held = new Set();
      for (const row of ch.advantages||[]){
        const def = row && advById(row.id);
        if (!def || held.has(def.id)) continue;
        held.add(def.id);
        // One trait can sit on two rows (a free Natural Advantage and a bought one): the ranks add up.
        const rank = Math.max(1, heldRank(ch, "advantage", def.id)), top = Math.max(1, Math.floor(Number(def.maxRank)||1));
        if (rank < top) out.options.push({ id:def.id, name:def.name, group:"raise", sub:`${def.cost} a rank · rank ${rank}`, move:`rank ${rank} → ${rank+1}`, off:"", picks:advantageAsks(def, heldRank(ch, "advantage", def.id), rank+1) });
      }
      for (const def of D().advantages){
        if (held.has(def.id) || !(Number(def.cost) <= max) || !advantageOffer(ch, def).ok) continue;
        out.options.push({ id:def.id, name:def.name, group:"new", sub:`${def.cost} point${Number(def.cost)===1?"":"s"}`, move:"new, rank 1", off:"", picks:advantageAsks(def, 0, 1) });
      }
      if (!out.options.length) out.none = "Nothing to take.";
    } else if (spec.type==="restore"){
      const hs = hlState(ch), san = sanState(ch);
      for (const o of Array.isArray(spec.options) ? spec.options : []){
        if (o && o.kind==="san"){
          const n = Math.min(nonNegInt(o.points), Math.floor(san.lost));
          out.options.push({ id:"san", name: n ? `Restore ${n} SAN` : "Restore SAN", sub:"", amount:n, off: n ? "" : "Nothing to restore." });
        } else if (o && o.kind==="massiveLevel"){
          const n = Math.min(Math.max(1, nonNegInt(o.levels)), hs.massive);
          out.options.push({ id:"massiveLevel", name: n ? `Restore ${n===1?"a Health Level":n+" Health Levels"}` : "Restore a Health Level", sub:"", amount:n, off: n ? "" : "Nothing to restore." });
        }
      }
      if (!out.options.some(o=>!o.off)) out.none = "Nothing to restore.";
    } else return { ok:false, why:"Unknown choice." };
    return out;
  }
  // Check the pick against the options and build what applying it does. Every
  // refusal is made here, before anything is written.
  function planMinorChoice(ch, id, pick){
    const spec = minorChoiceSpec(id), view = minorChoice(ch, id);
    if (!spec || !view.ok) return { ok:false, why:"Unknown milestone." };
    if (view.none) return { ok:false, why:view.none };
    const find = v => view.options.find(o=>o.id===v);
    const refuse = why => ({ ok:false, why });
    const now = () => new Date().toISOString();
    if (spec.type==="skillRanks"){
      const ids = Array.isArray(pick) ? pick : [];
      if (ids.length !== view.count || new Set(ids).size !== ids.length) return refuse(`Choose ${view.count} different Skills.`);
      for (const sid of ids){
        const o = typeof sid==="string" && find(sid);
        if (!o) return refuse("That isn't a Skill.");
        if (o.off) return refuse(o.off);
      }
      return { ok:true, label: ids.map(sid=>find(sid).name).join(", "), apply:()=>{
        for (const sid of ids){
          const from = skillLine(ch, sid).rank;
          if (!ch.skills[sid]) ch.skills[sid] = { rank:0, ipe:0 };
          ch.skills[sid].ipe += view.ranks;
          // Free, but journalled at 0 IP, a row per rank, so the rank count still balances.
          for (let i = 0; i < view.ranks; i++)
            ch.progression.ip.log.push({ date:now(), kind:"spend", amount:0, targetType:"skill", targetId:sid, from:from + i, to:from + i + 1, note:minorDef(id).name });
        }
      } };
    }
    // Talented's pick may carry what the new rank asks: { id, picks: { <pickId>: value } } (W117).
    const asked = spec.type==="advantageRank" && isPlainObj(pick), pid = asked ? pick.id : pick;
    const o = typeof pid==="string" ? find(pid) : null;
    if (!o) return refuse("Choose one of the options.");
    if (o.off) return refuse(o.off);
    if (spec.type==="statPoint")
      return { ok:true, label:o.id, apply:()=>{ ch.trackers.adjustments.push({ target:o.id, amount:1, note:minorDef(id).name, date:now() }); } };
    if (spec.type==="disadvantageRank")
      return { ok:true, label:o.name, apply:()=>{
        const row = heldRow(ch, "disadvantages", o.id), rank = Math.floor(Number(row.rank)||1);
        if (rank > 1) row.rank = rank - 1; else ch.disadvantages = ch.disadvantages.filter(r=>r!==row);
        trimSelections(ch, "disadvantage", o.id);
      } };
    if (spec.type==="advantageRank"){
      const r = resolveAsks(ch, o.id, { picks:o.picks }, asked ? pick.picks : null);
      if (!r.ok) return refuse(r.why);
      return { ok:true, label:o.name, apply:()=>{
        const row = canonicalEntry(ch, "advantage", o.id);      // the bought row when there is one
        if (row) row.rank = Math.floor(Number(row.rank)||1) + 1; else ch.advantages.push({ id:o.id, rank:1, notes:"" });
        for (const s of r.slots) setSelection(ch, "advantage", o.id, s.pickId, s.index, s.value);
      } };
    }
    // restore: clamp to what was lost; nothing here ever adds a level or SAN.
    return { ok:true, label:o.name, apply:()=>{
      if (o.id==="san") sanLoss(ch, -o.amount);              // the one writer (Decision 331); it stops at nothing lost
      else ch.trackers.massiveLevels = Math.max(0, hlState(ch).massive - o.amount);
    } };
  }
  function takeMinorChoice(ch, id, pick){
    const c = canTakeMinor(ch, id); if (!c.ok) return c;
    const plan = planMinorChoice(ch, id, pick); if (!plan.ok) return plan;
    plan.apply();
    ch.progression.milestones.minor.push({id, date:new Date().toISOString()});
    return { ok:true, label:plan.label };
  }

  // ── Sessions ─────────────────────────────────────────────────────────
  // Records the session's IP (Log a session on Progression fills it from the hours, Decision 228) + 1 Milestone Point, and
  // refreshes LUCK — it only resets "when a session truly ends".
  // The player's local day, YYYY-MM-DD. Not toISOString(): that is UTC, and in the evening in the Americas it says tomorrow.
  function localDay(d=new Date()){
    const p = n => String(n).padStart(2,"0");
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  }
  function logSession(ch, s){
    const stopped = runningPowers(ch).map(r=>r.id);   // Decision 266 (HQ3): a session ending stops every running power
    // Decision 366: every timer ends, named once. Read before anything ends; a power's own count goes with the power.
    const timersEnded = timers(ch).filter(x=>!x.run).map(x=>x.name);
    const chromeWas = chromeStored(ch, chromeParts(ch)).on;
    // Decision 359: an open encounter ends first, keeping nothing; what follows switches everything off as it always has.
    const enc = encounterOpen(ch) ? encounterEnd(ch, {}) : null;
    ch.trackers.running = [];
    // Decision 349: it switches every system off and clears the round, and takes one off each Integration count. It bills nothing:
    // Turn Reset is the only thing that bills.
    const chromeOff = chromeWas;
    // Decisions 352, 353 and 366: the timers end and take their Conditions off; Aux, its TH and EMS stay (rest restores them, CHQ78).
    const healed = (enc && enc.healed || 0) + endTimers(ch, []).healed;
    ch.trackers.chrome = { on:[], billed:[], uses:{}, ...chromeExtrasOf(ch) };
    const integrated = integrate(ch);
    const down = chromeDowntime(ch, s && s.downtime);
    for (const rid of down.integrated) if (!integrated.includes(rid)) integrated.push(rid);
    const usesCleared = [...(enc && enc.usesCleared || [])];
    for (const u of clearUses(ch, ["session","encounter","scene"])) if (!usesCleared.some(x=>x.key===u.key)) usesCleared.push(u);
    ch.sessions.push({
      id: newLogSessionId(new Set((ch.sessions||[]).map(e=>e && e.id))),
      date: s.date || localDay(),
      title: s.title||"",
      ipEarned: Math.max(0, Number(s.ipEarned)||0),
      milestonePoint: s.milestonePoint!==false,
      notes: s.notes||""
    });
    ch.trackers.luck.spent = 0;
    // The Milestone Point this session earned may be the one a training was waiting for (Decision 230).
    return {ok:true, trained:settleTraining(ch), stopped, chromeOff, integrated, timersEnded, healed, usesCleared, encounter: enc ? { rounds: enc.rounds } : null, ...(enc && enc.did && enc.did.length ? { did: enc.did } : {}),
            downtime:{ maintained:down.maintained, held:down.held, rejected:down.rejected, kept:down.kept }};
  }

  // ── Çredits ──────────────────────────────────────────────────────────
  function addCredits(ch, amount, note){
    amount = Math.trunc(Number(amount)||0);
    if (!amount) return {ok:false, why:"Enter an amount."};
    ch.trackers.credits.current = (ch.trackers.credits.current||0) + amount;
    ch.trackers.credits.ledger.push({date:new Date().toISOString(), amount, note:note||""});
    return {ok:true};
  }


  // ── Training (Decision 230, 0450's optional rule) ──────────────────────
  // A REF, INT or TECH Skill the character already has is trained a rank for Çredits, one at a time. The
  // Çredits come off when it starts; the rank arrives when Milestone Points reach the next Minor or Major
  // threshold, inside the commit that gets them there (logSession and the manual MP stepper).
  const trainingRules = () => ((D().ip||{}).training) || {};
  const trainable = ch => isPlainObj(ch) && isPlainObj(ch.progression) && isPlainObj(ch.trackers) && isPlainObj(ch.creation)
    && Array.isArray(ch.creation.boosts) && isPlainObj(ch.skills);
  // The training under way, or null. Anything that isn't the saved shape is no training.
  const runningTraining = ch => {
    const t = isPlainObj(ch) && isPlainObj(ch.progression) ? ch.progression.training : null;
    return isPlainObj(t) && typeof t.skill==="string" && t.skill && Number.isInteger(t.mp) && t.mp>=0 ? t : null;
  };
  const mpText = n => `${n} Milestone Point${n===1 ? "" : "s"}`;
  // The smallest Minor or Major threshold above `mp`, from the cadence and MP alone. Never minorAvail:
  // Long-Lived adds a Milestone without adding MP, and a training must not land on it.
  function nextMilestoneAt(ch, mp){
    const r = (D().milestones||{}).rules || {};
    const at = typeof mp==="number" && Number.isFinite(mp) ? mp : mp==null && isPlainObj(ch) && isPlainObj(ch.progression) ? milestoneState(ch).mp : 0;
    const next = (first, every) => !Number.isFinite(first) ? null : at<first ? first : every>0 ? first + (Math.floor((at-first)/every)+1)*every : null;
    const c = [next(Number(r.minorFirstAt), Number(r.minorEvery)), next(Number(r.majorFirstAt), Number(r.majorEvery))].filter(x=>x!==null);
    return c.length ? Math.min(...c) : null;
  }
  // Why a skill in training can't be raised another way, or "".
  function trainingHold(ch, skillId){
    const t = runningTraining(ch);
    if (!t || t.skill!==skillId) return "";
    const at = nextMilestoneAt(ch, t.mp);
    return at==null ? "In training." : `In training until ${mpText(at)}.`;
  }
  // What starting a training on this skill would cost and when it lands, or why not. Asked before the
  // training is recorded: once progression.training names the skill, ipCost refuses it.
  function trainingCost(ch, skillId){
    const refuse = why => ({ ok:false, why });
    if (!trainable(ch)) return refuse("Training isn't available.");
    const T = trainingRules(), run = runningTraining(ch);
    if (run){
      const at = nextMilestoneAt(ch, run.mp), name = (skillById(run.skill)||{ name:run.skill }).name;
      return refuse(`${name} is in training${at==null ? "" : ` until ${mpText(at)}`}.`);
    }
    if (!isPlainObj(ch.houseRules) || ch.houseRules.training!==true) return refuse("Training is off for this character.");
    const per = Number(T.creditsPerIP), stats = Array.isArray(T.stats) ? T.stats : [];
    if (!(per>0) || !stats.length) return refuse("Training has no price.");
    const def = typeof skillId==="string" ? skillById(skillId) : null;
    if (!def) return refuse("That isn't a Skill.");
    const stat = normStat(def.primaryStat);
    if (!stat || !stats.includes(stat))
      return refuse(`Training takes a ${stats.length>1 ? stats.slice(0, -1).join(", ") + " or " + stats[stats.length-1] : stats[0]} Skill.`);
    const line = skillLine(ch, def.id);
    if (!line.trained) return refuse(`${def.name} isn't trained yet. Training sharpens a Skill you already have; learn it with IP.`);
    const top = Number(T.maxRank);
    if (Number.isFinite(top) && line.rank >= top) return refuse(`Training stops at rank ${top}. The last rank is always bought.`);
    const c = ipCost(ch, "skill", def.id);
    if (!c.ok) return refuse(c.why);
    const credits = c.cost * per, have = Number((ch.trackers.credits||{}).current) || 0, cr = creditSymbol();
    if (credits > have) return refuse(`Needs ${cr}${credits.toLocaleString("en-US")}; you have ${cr}${have.toLocaleString("en-US")}.`);
    const landsAt = nextMilestoneAt(ch);
    if (landsAt==null) return refuse("No Milestone is ahead.");
    return { ok:true, credits, from:c.from, to:c.to, name:def.name, teacher:(Array.isArray(T.teacherStats) ? T.teacherStats : []).includes(stat), landsAt, focused:!!c.focused };
  }
  // The Çredits off through the ledger and the training recorded, in one call.
  function startTraining(ch, skillId){
    const c = trainingCost(ch, skillId);
    if (!c.ok) return c;
    const paid = addCredits(ch, -c.credits, `Training: ${c.name} ${c.from} → ${c.to}`);
    if (!paid.ok) return paid;
    ch.progression.training = { skill:skillId, mp:milestoneState(ch).mp, credits:c.credits, date:new Date().toISOString() };
    return c;
  }
  // Land a training whose Milestone the character has reached: one rank on the skill's IPE, journalled at
  // 0 IP so the journal still balances. Idempotent, and blind to the house rule: a started training is paid for.
  function settleTraining(ch){
    const t = runningTraining(ch);
    if (!t) return [];
    const at = nextMilestoneAt(ch, t.mp);
    if (at==null || milestoneState(ch).mp < at) return [];
    ch.progression.training = null;            // it lands, or it's dropped: either way it's done
    const def = skillById(t.skill), top = Number(trainingRules().maxRank);
    if (!def || !trainable(ch) || !Array.isArray(ch.progression.ip && ch.progression.ip.log)) return [];
    const from = skillLine(ch, def.id).rank;
    // A skill Admin took away since the start is dropped like one past the cap: training never teaches a skill (PQ3).
    if (from < 1 || (Number.isFinite(top) && from >= top)) return [];
    if (!isPlainObj(ch.skills[def.id])) ch.skills[def.id] = { rank:0, ipe:0 };
    ch.skills[def.id].ipe = (Number(ch.skills[def.id].ipe)||0) + 1;
    ch.progression.ip.log.push({ date:new Date().toISOString(), kind:"spend", amount:0, targetType:"skill", targetId:def.id,
      from, to:from + 1, note:"", via:"training", mp:milestoneState(ch).mp });
    return [{ name:def.name, from, to:from + 1 }];
  }

  // ── CRANK reputation (Decision 169) ──────────────────────────────────
  // rep is the input; tier, next tier and pay come from resources.crank.tiers
  // (read in data order, ascending by rep -- a test pins that).
  const crankData = () => (D().resources||{}).crank || {};
  function crankState(ch){
    const c = crankData(), tiers = Array.isArray(c.tiers) ? c.tiers : [];
    const cr = ch && ch.trackers && ch.trackers.crank;
    const rep = Number(cr && cr.rep) || 0;
    let i = -1;
    tiers.forEach((t, k) => { if (t.rep <= rep) i = k; });
    if (i < 0 && tiers.length) i = 0;          // below every tier reads the first (F37's stub)
    const tier = i >= 0 ? tiers[i] : null, next = tier && tiers[i+1] || null;
    // Decision 296: below 0 only Burned goes. `below` is Novice at half pay; `paidOff` is a held Burned whose rep is back to 0.
    let burned = false; try { burned = cranksDown(ch).length > 0; } catch (e){ burned = false; }
    return { rep, tier, next, toNext: next ? next.rep - rep : null, below: rep < 0, paidOff: burned && rep >= 0 };
  }
  // What a character's gear gives a CRANK skim (resources.crank.skims.gear): Buffer from the best SMART Deck in use, 1 more, once, for
  // the armor worn and not scrapped or the skill at its rank, 3 at most; and the check's bonus as the sheet words that Skill. A written-in
  // deck has no id, so it gives nothing. Total.
  function skimGear(ch){
    const none = { buffer:0, bonus:0 };
    try {
      const gear = ((crankData().skims)||{}).gear;
      if (!isPlainObj(ch) || !gear || !Array.isArray(gear.decks)) return none;
      const extra = gear.extra || {};
      let best = 0;
      listOf(ch, "gear").forEach(e=>{
        const d = isPlainObj(e) && e.inUse===true && e.qty!==0 && !writtenGear(e) && gear.decks.find(x=>x.id===e.id);
        if (d) best = Math.max(best, d.buffer);
      });
      const line = skillById(extra.skill) ? skillLine(ch, extra.skill) : null;
      const worn = listOf(ch, "armor").some(e=>isPlainObj(e) && !e.custom && e.id===extra.armor && e.worn===true && e.scrapped!==true);
      const buffer = Math.min(3, best + (worn || (line && line.rank>=extra.rank) ? extra.buffer : 0));
      return { buffer, bonus: line ? line.checkBonus : 0 };
    } catch (e) { return none; }
  }
  // Decision 296: what a held trait starts CRANK rep at, read from its `crankStart` grant, one entry a trait with its rank
  // capped at maxRank (an old Reputation rank 4 reads as 3). Read only; the lock is what writes it (buildExport).
  function crankStart(ch){
    const out = [];
    for (const { g, name, id, rank } of traitGrants(ch, "crankStart")){
      const def = advById(id) || disById(id), top = def && Number.isInteger(def.maxRank) && def.maxRank>=1 ? def.maxRank : rank, r = Math.min(rank, top);
      const amount = Array.isArray(g.byRank) ? g.byRank[r-1] : goodNum(g.perRank) ? g.perRank * r : null;
      if (goodNum(amount) && amount!==0 && !out.some(e=>e.id===id)) out.push({ id, name, rank:r, amount });
    }
    return out;
  }
  // The held traits that start rep below 0 (Burned): the ones a paid-off line is about.
  const cranksDown = ch => crankStart(ch).filter(e=>e.amount<0);
  // A loss never takes rep below 0, or below where it already is (Decision 296): a Burned character at -4 who walks out
  // stays at -4, a character at 1 who walks out goes to 0. The ledger records what was applied. A gain is whole.
  // `opts.free` is Admin's correction: a GM sets rep wherever the table says, so the floor doesn't apply.
  function addCrankRep(ch, amount, note, opts){
    amount = Math.trunc(Number(amount)||0);
    if (!amount) return {ok:false, why:"Enter an amount."};
    const rep = Number(ch.trackers.crank.rep)||0;
    let applied = amount, said = note||"";
    if (amount<0 && !(opts && opts.free===true)){
      applied = Math.max(rep + amount, Math.min(rep, 0)) - rep;
      if (applied!==amount) said = `${said ? said + " " : ""}(${signedMinus(amount)}, stopped at ${rep<0 ? "−" + Math.abs(rep) : 0})`;
    }
    ch.trackers.crank.rep = rep + applied;
    ch.trackers.crank.ledger.push({date:new Date().toISOString(), amount:applied, note:said});
    return {ok:true};
  }
  function crankPayText(tier){
    const p = tier && tier.pay;
    if (!p) return "";
    const n = v => Number(v).toLocaleString("en-US"), cr = creditSymbol();
    return p.max==null ? `${cr}${n(p.min)}+` : `${cr}${n(p.min)}–${n(p.max)}`;
  }

  // ── Cascade (Decision 106) ──
  // Lookups on the player's own dice (Decision 11): `cascadeTable` for 1d10 +
  // the Rupture's degree, then `aberrationTable` if that row calls for one.
  // `pick` is the Aberration the GM chose from the rolled category. Every
  // step it can't take yet comes back as `pending`, never a throw. The sheet
  // no longer calls it: the GM reads the tables (Decision 115). It stays as
  // the reader the CRB conformance tests pin the tables through.
  const rangeRow = (rows, n) => (rows||[]).find(r => r && n>=r.min && (r.max==null || n<=r.max)) || null;
  const aberrationById = id => (D().aberrations||[]).find(a=>a.id===id) || null;
  function cascade(ch, input){
    input = input || {};
    const T = D().cascadeTable || {}, rows = T.rows || [];
    const r = checkRoll(T.die || "1d10", input.roll, "Cascade die");
    if (!r.ok) return r;
    const degree = Math.floor(Number(input.degree));
    if (input.degree==null || input.degree==="" || !(degree>=1))
      return { ok:false, why:"Enter the Rupture's degree: its Duds minus its Hits." };
    const total = r.value + degree, row = rangeRow(rows, total);
    if (!row) return { ok:false, total, why: rows.length
      ? `The Cascade Table starts at ${rows[0].min}. Casting needs TOL above zero, so the Rupture that broke through was at least ${Math.max(1, rows[0].min-1)}.`
      : "There's no Cascade Table to read." };
    const out = { ok:true, roll:r.value, degree, total, result:{ id:row.id, name:row.name, effect:row.effect||"" }, aberration:null };
    if (!row.aberration) return out;
    const A = D().aberrationTable || {};
    const ab = out.aberration = { permanence: row.aberration, pending: true, category: null, options: [], pick: null };
    if (input.aberrationRoll==null || input.aberrationRoll==="") return out;
    const ar = checkRoll(A.die || "1d10", input.aberrationRoll, "Aberration die");
    if (!ar.ok) return Object.assign(out, { ok:false, why: ar.why });
    const catId = (rangeRow(A.rows, ar.value)||{})[row.aberration];
    const cat = (D().aberrationCategories||[]).find(c=>c.id===catId) || (catId ? { id:catId, name:catId } : null);
    ab.roll = ar.value; ab.pending = false; ab.category = cat;
    ab.options = (D().aberrations||[]).filter(a=>cat && a.category===cat.id);
    const pick = input.pick ? aberrationById(input.pick) : null;
    if (pick && ab.options.includes(pick)) ab.pick = pick;
    return out;
  }
  // ── Aberrations the character has (magic plan M7/M8, Decision 110) ──
  // `trackers.aberrations` stores { id, permanence, note? } and nothing else
  // (constraint 7). What an entry does is read from the catalog every time:
  // `painLevels` adds to Pain like Agonized, `adjust` moves a derived stat
  // (Drained, max TOL -2). One per id, like a Condition (Ken, 2026-09-23).
  function aberrationState(ch){
    const raw = (((ch||{}).trackers||{}).aberrations), list = Array.isArray(raw) ? raw : [];
    const active = [], adjust = {};
    let painLevels = 0;
    const healTimes = [], resetEnds = [];
    list.forEach((e, index)=>{
      if (!e || typeof e!=="object") return;
      const def = aberrationById(e.id);
      const cat = def && (D().aberrationCategories||[]).find(c=>c.id===def.category);
      active.push({ index, id:e.id, def, name: def ? def.name : String(e.id),
                    permanence: e.permanence==="permanent" ? "permanent" : "temporary",
                    category: cat ? cat.name : (def ? def.category : null),
                    note: typeof e.note==="string" ? e.note : "", missing: !def });
      if (!def) return;                 // versionCheck reports the orphan
      if (typeof def.painLevels==="number") painLevels += def.painLevels;
      if (typeof def.naturalHealingTimes==="number" && Number.isFinite(def.naturalHealingTimes) && def.naturalHealingTimes>1) healTimes.push({ name: def.name, x: def.naturalHealingTimes });
      // Decision 268: the Conditions this Aberration ends at Turn Reset (Quick Clot's Bleeding). Resolve reads it.
      if (Array.isArray(def.resetEnds)) for (const c of def.resetEnds) if (typeof c==="string" && conditionById(c)) resetEnds.push({ id:c, by:def.name, note: def.flagged===true ? txt(def.playerNote) : "" });
      for (const [k, v] of Object.entries(def.adjust||{})) if (typeof v==="number") adjust[k] = (adjust[k]||0) + v;
    });
    return { resetEnds, active, permanent: active.filter(a=>a.permanence==="permanent"),
             temporary: active.filter(a=>a.permanence==="temporary"), painLevels, healTimes, adjust };
  }
  // Current TOL doesn't move when an Aberration changes max TOL (MQ2,
  // Decision 109). The sheet stores TOL *Spent* (current = max - spent), so
  // every tracker counting against TOL shifts by the change in max, floored
  // at 0: current never rises above the new max, and a rise is rested back.
  function keepCurrentTOL(ch, before){
    const delta = derived(ch).TOL - before;
    if (!delta) return;
    const t = ch.trackers, panel = t.panel && typeof t.panel==="object" ? t.panel : (t.panel = {});
    for (const p of archPanels(ch)) if (p && p.type==="tracker" && p.max==="TOL"){
      const e = panel[p.id] && typeof panel[p.id]==="object" ? panel[p.id] : (panel[p.id] = { value:0 });
      e.value = Math.max(0, nonNegInt(e.value) + delta);
    }
  }
  const aberrationList = ch => Array.isArray(ch.trackers.aberrations) ? ch.trackers.aberrations : (ch.trackers.aberrations = []);
  function recordAberration(ch, entry){
    const def = aberrationById(entry && entry.id);
    if (!def) return { ok:false, why:"Choose an Aberration." };
    const list = aberrationList(ch);
    if (list.some(x=>x && x.id===def.id)) return { ok:false, why:`Already ${def.name}. An Aberration doesn't stack with itself.` };
    const before = derived(ch).TOL;
    const e = { id:def.id, permanence: entry.permanence==="permanent" ? "permanent" : "temporary" };
    if (entry.note) e.note = String(entry.note);
    list.push(e);
    keepCurrentTOL(ch, before);
    return { ok:true, name:def.name };
  }
  function removeAberration(ch, index){
    const list = aberrationList(ch);
    if (!(index>=0 && index<list.length)) return { ok:false, why:"No such Aberration." };
    const before = derived(ch).TOL;
    list.splice(index, 1);
    keepCurrentTOL(ch, before);
    return { ok:true };
  }
  // ── Grimoire (Decision 108) ──
  // A row is a book spell ({ spellId, stage, notes }, everything else read
  // from `spells` every time, constraint 7) or the player's own (the panel's
  // typed columns, custom:true). The panel names its catalog in the data.
  const spellById = id => (D().spells||[]).find(s=>s && s.id===id) || null;
  const spellKey = s => String(s==null ? "" : s).toLowerCase().replace(/[^a-z0-9]/g, "");
  function grimoirePanelIds(){
    const ids = new Set();
    for (const a of D().archetypes||[])
      for (const p of ((a && a.coreMechanic && a.coreMechanic.panels) || [])) if (p && p.type==="grimoire") ids.add(p.id);
    return [...ids];
  }
  const grimoirePanel = ch => archPanels(ch).find(p=>p && p.type==="grimoire") || null;
  // Writers only: it creates the row list if it's missing. grimoire() reads without it.
  function grimoireRows(ch){
    const p = grimoirePanel(ch);
    if (!p) return null;
    const pd = ch.panelData && typeof ch.panelData==="object" ? ch.panelData : (ch.panelData = {});
    if (!Array.isArray(pd[p.id])) pd[p.id] = [];
    return pd[p.id];
  }
  function spellPower(ch){
    const R = (D().spellcraftRules||{}).spellPower;
    if (!R) return null;
    const d = disciplineRanks(ch).find(x=>x.id===R.discipline);
    const stat = derived(ch)[R.stat];
    if (!d || typeof stat!=="number") return null;
    return { value: d.rank + stat, rank: d.rank, discipline: d.name, stat: R.stat, statValue: stat, text: R.text||"" };
  }
  // W32: what an entry's Spell Power amounts come to for this character. The
  // entry's `sp` names the text it sits beside (`effect`, `defending`,
  // `description`, or an `overflow` tier) and how much Spell Power it is:
  // `times` an amount, `adds` an increase. Halves round up (Ken). Null with no
  // Spell Power, and the book's words show alone. `power` saves a caller that
  // reads many entries from working Spell Power out again for each.
  function spAmounts(ch, entry, power){
    const sp = power===undefined ? spellPower(ch) : power, f = entry && entry.sp;
    if (!sp || typeof sp.value!=="number" || !f || typeof f!=="object") return null;
    const one = x => {
      if (!x || typeof x!=="object") return null;
      const adds = typeof x.adds==="number", n = adds ? x.adds : x.times;
      return typeof n==="number" && n>0 && isFinite(n) ? { value: Math.ceil(sp.value*n), times:n, adds, spellPower: sp.value } : null;
    };
    const out = { overflow:{} };
    for (const k of Object.keys(f)) if (k!=="overflow"){ const a = one(f[k]); if (a) out[k] = a; }
    if (f.overflow && typeof f.overflow==="object")
      for (const k of Object.keys(f.overflow)){ const a = one(f.overflow[k]); if (a) out.overflow[k] = a; }
    return out;
  }
  // Spell Attack = Evocation rank + the REF and WILL scores themselves, not
  // their bonuses (Deighton, Decision 109). A Basic Stat reads its score, a
  // derived one (WILL) its value.
  function spellAttack(ch){
    const R = (D().spellcraftRules||{}).spellAttack;
    if (!R || !Array.isArray(R.stats)) return null;
    const d = disciplineRanks(ch).find(x=>x.id===R.discipline);
    if (!d) return null;
    const dv = derived(ch), basic = new Set(D().stats.map(s=>s.id));
    const parts = R.stats.map(id=>({ stat:id, value: basic.has(id) ? statValue(ch, id) : dv[id] }));
    if (parts.some(p=>typeof p.value!=="number" || !isFinite(p.value))) return null;
    return { value: d.rank + parts.reduce((s,p)=>s+p.value, 0), rank: d.rank, discipline: d.name, parts, text: R.text||"" };
  }
  // The forms a spell takes (Decision 136). Magic's Three Forms: any spell can
  // be an Evocation, a Talisman or an Artifact, so the default list is the
  // data's `forms.disciplines`; a spell naming its own `disciplines` exists
  // only in those. `th` stays the tier's own, what a live cast rolls against;
  // any other form's TH and time are the Enchantment table's row for the tier.
  function spellForms(s){
    const all = ((D().spellcraftRules||{}).forms||{}).disciplines || [];
    const own = s && Array.isArray(s.disciplines) ? s.disciplines.filter(d=>all.includes(d)) : [];
    return own.length ? own : all.slice();
  }
  const liveDiscipline = () => ((D().spellcraftRules||{}).castingPool||{}).discipline || null;
  function spellForm(ch, s, discipline){
    const id = discipline || spellForms(s)[0] || null;
    const named = disciplineRanks(ch).find(d=>d.id===id)
      || (((D().archetypes||[]).map(a=>a && a.coreMechanic && a.coreMechanic.disciplines).find(x=>x && Array.isArray(x.list))||{}).list||[]).find(d=>d && d.id===id);
    const row = (D().enchantmentTimeTable||[]).find(r=>r && r.tier===(s||{}).tier) || {};
    const live = id===liveDiscipline();
    const th = live ? (s||{}).th : ((row.th||{})[id]);
    return { discipline:id, name: named ? named.name : String(id||""), live, only: spellForms(s).length===1,
             th: typeof th==="number" ? th : null, time: live ? null : ((row.minTime||{})[id] || null) };
  }
  // ── A spell's numbers (Decision 339) ──
  // The one place a spell's TN, TH and bonus Hits are worked out. TN: the printed TN, plus each matching `spellMod`,
  // less Charging's turns, then held to the data's `floors.tn`. TH: the form's TH, plus each matching `spellMod` and
  // the Sovereign Soul's, then held at `floors.th` (a form's own floor, by key, from the data), and only then
  // Mastery's reduction, on a Mastered book row alone. A prepared form (Decision 344) takes `extraTime` and its `preparedTime`
  // grants first, and Mastery never takes it below its floor; Charging and the Soul don't reach it. `charged` and `soul` are context for one cast, never stored
  // (constraint 7). `ref` is { index } (a Grimoire row, book or own), { spellId } (a book spell, read as Known) or
  // { tn, th, stage } (typed numbers). A spellMod's grant comes from held traits and from worn or in-use gear
  // (grantSources, wornGrants), once each whatever its rank. Total: null where `ref` names nothing.
  const wholeNum = v => typeof v==="number" && Number.isInteger(v) ? v : (typeof v==="string" && /^\s*\d+\s*$/.test(v) ? parseInt(v, 10) : null);
  // ── Prepared forms (Decision 344) ──
  // A form made rather than cast live (Enchantment, Alchemy) is listed by the data's `spellcraftRules.prepared.forms`; nothing
  // here names one. Its TH is the table's, less the extra time spent and any `preparedTime` grant together, capped by the
  // form's own Discipline rank, then held at the form's floor. A grant is `{ type, <list>, amount }`: a non-empty list of
  // text ids and a whole amount from 1, no other key; a malformed one is ignored.
  const preparedRules = () => { const P = (D().spellcraftRules||{}).prepared; return isPlainObj(P) ? P : {}; };
  const isPreparedForm = f => typeof f==="string" && Array.isArray(preparedRules().forms) && preparedRules().forms.includes(f);
  const preparedGrantOk = (g, list) => isPlainObj(g) && Object.keys(g).length===3 && Array.isArray(g[list]) && g[list].length>0
    && g[list].every(x=>typeof x==="string" && x) && Number.isInteger(g.amount) && g.amount>=1;
  const preparedUnit = form => { const u = preparedRules().unit; return isPlainObj(u) && isPlainObj(u[form]) ? u[form] : null; };
  // The most extra time a rank can use: the data's row at the rank, or the highest row below it; 0 at rank 0.
  function extendedCap(rank){
    const rows = (D().enchantmentExtendedTime||{}).reductionCapByRank;
    if (!isPlainObj(rows) || !(rank>=1)) return 0;
    let at = 0, cap = 0;
    for (const k of Object.keys(rows)){ const n = Number(k); if (Number.isInteger(n) && n>=1 && n<=rank && n>at && Number.isInteger(rows[k]) && rows[k]>=0){ at = n; cap = rows[k]; } }
    return cap;
  }
  const formRank = (ch, form) => { const d = disciplineRanks(ch).find(x=>x.id===form); return d ? d.rank : 0; };
  function spellNumbers(ch, ref, context){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ref)) return null;
      const R = D().spellcraftRules || {}, F = isPlainObj(R.floors) ? R.floors : {}, cx = isPlainObj(context) ? context : {};
      let s = null, stage = "known", printedTN = null, printedTH = null, form = null, mastered = false;
      if (Number.isInteger(ref.index)){
        const p = grimoirePanel(ch), pd = isPlainObj(ch.panelData) ? ch.panelData : {};
        const rows = p && Array.isArray(pd[p.id]) ? pd[p.id] : null, r = rows ? rows[ref.index] : null;
        if (!isPlainObj(r)) return null;
        if (typeof r.spellId==="string"){
          s = spellById(r.spellId);
          if (!s) return null;
          mastered = r.stage==="mastered" || cx.mastered===true; stage = mastered ? "mastered" : "known";
        } else {
          stage = r.stage==="improvised" ? "improvised" : "known";
          const cols = p.columns || [];
          printedTN = wholeNum(cols[2] ? r[cols[2]] : null); printedTH = wholeNum(cols[3] ? r[cols[3]] : null);
        }
      } else if (typeof ref.spellId==="string"){
        s = spellById(ref.spellId);
        if (!s) return null;
      } else if ("tn" in ref || "th" in ref || "stage" in ref){
        printedTN = wholeNum(ref.tn); printedTH = wholeNum(ref.th);
        stage = ["improvised", "known", "mastered"].includes(ref.stage) ? ref.stage : "known";
      } else return null;
      if (s){
        const f = spellForms(s).includes(cx.form) ? spellForm(ch, s, cx.form) : spellForm(ch, s);
        form = f.discipline; printedTN = typeof s.tn==="number" ? s.tn : null; printedTH = f.th;
      } else if (((R.forms||{}).disciplines||[]).includes(cx.form)) form = cx.form;
      const match = g => {
        const has = (k, v) => g[k]===undefined || (v!=null && (Array.isArray(v) ? v : [v]).some(x=>g[k].includes(x)));
        return has("domain", s && s.domain) && has("glyph", s && s.glyph) && has("discipline", form) && has("stage", stage);
      };
      const mods = [];
      for (const { def, rank } of [...grantSources(ch, true), ...wornGrants(ch)]){
        if (!isPlainObj(def) || !Array.isArray(def.grants) || !(rank >= 1)) continue;
        for (const g of def.grants) if (spellModOk(g) && match(g)) mods.push({ kind:"spellMod", on:g.to, amount:g.amount, from:txt(def.name) });
      }
      // A Cosmic Intervention asked for in this cast (Decision 343): its `spellMod` grants join, and its cost is the spend.
      // Only the id the caller names, and only one the chosen Origin carries; any other is ignored.
      let spend = null;
      if (typeof cx.intervention==="string"){
        const iv = (interventionDefs(ch) || []).find(d=>d.id===cx.intervention);
        const own = iv && Array.isArray(iv.grants) ? iv.grants.filter(g=>spellModOk(g) && match(g)) : [];
        if (own.length){
          for (const g of own) mods.push({ kind:"intervention", on:g.to, amount:g.amount, from:txt(iv.name) });
          spend = { id:iv.id, name:txt(iv.name), tol:iv.tolCost };
        }
      }
      const sum = on => mods.filter(m=>m.on===on).reduce((n, m)=>n+m.amount, 0);
      const C = isPlainObj(R.charging) ? R.charging : {}, per = wholeNum(C.tnReductionPerTurn) || 0, maxT = wholeNum(C.maxTurns) || 0;
      const prep = isPreparedForm(form);
      const turns = !prep && typeof cx.charged==="number" && isFinite(cx.charged) ? Math.min(maxT, Math.max(0, Math.floor(cx.charged))) : 0;
      const SS = isPlainObj(R.sovereignSoul) && isPlainObj(R.sovereignSoul.th) ? R.sovereignSoul.th : {};
      const soul = !prep && typeof cx.soul==="string" && Object.prototype.hasOwnProperty.call(SS, cx.soul) ? wholeNum(SS[cx.soul]) || 0 : 0;
      // A prepared form's time: the free hours fill the cap first, then the paid ones take what is left.
      let time = null;
      if (prep){
        const grants = traitGrants(ch, "preparedTime").filter(r=>preparedGrantOk(r.g, "discipline") && r.g.discipline.includes(form));
        const free = grants.reduce((n, r)=>n + r.g.amount, 0), extra = Number.isInteger(cx.extraTime) && cx.extraTime>=0 ? cx.extraTime : 0;
        const cap = extendedCap(formRank(ch, form)), freeCounted = Math.min(free, cap), paidCounted = Math.min(extra, cap - freeCounted);
        if (free>0 || extra>0) time = { form, unit: preparedUnit(form), free, freeCounted, extra, paidCounted, cap, from: [...new Set(grants.map(r=>r.name))].join(", ") };
      }
      const sources = [], floors = [];
      sources.push(...mods.filter(m=>m.on==="tn"));
      if (turns*per) sources.push({ kind:"charging", on:"tn", amount:-turns*per, from:"Charging" });
      sources.push(...mods.filter(m=>m.on==="th"));
      if (soul) sources.push({ kind:"soul", on:"th", amount:soul, from:"Sovereign Soul" });
      if (time && time.freeCounted) sources.push({ kind:"freeTime", on:"th", amount:-time.freeCounted, from:time.from });
      if (time && time.paidCounted){
        const n = time.paidCounted, w = time.unit ? (n===1 ? time.unit.one : time.unit.many) : "";
        sources.push({ kind:"extraTime", on:"th", amount:-n, from: w ? `${n} extra ${w}` : `${n} extra` });
      }
      const bound = (on, raw, lo, hi) => {
        let v = raw;
        if (lo!=null && v<lo){ floors.push({ on, kind:"min", at:lo, by:lo-v }); v = lo; }
        if (hi!=null && v>hi){ floors.push({ on, kind:"max", at:hi, by:v-hi }); v = hi; }
        return v;
      };
      const T = isPlainObj(F.tn) ? F.tn : {}, H = isPlainObj(F.th) ? F.th : {}, byForm = isPlainObj(H.byForm) ? H.byForm : {};
      const tn = printedTN==null ? null : bound("tn", printedTN + sum("tn") - turns*per, wholeNum(T.min), wholeNum(T.max));
      const formMin = form!=null && Object.prototype.hasOwnProperty.call(byForm, form) ? wholeNum(byForm[form]) : null;
      const thMin = Math.max(wholeNum(H.min) || 0, formMin || 0) || null;
      const timeCut = time ? time.freeCounted + time.paidCounted : 0;
      let th = printedTH==null ? null : bound("th", printedTH + sum("th") + soul - timeCut, thMin, null);
      const red = wholeNum((R.mastery||{}).thReduction) || 0;
      if (mastered && red){
        if (prep && th!=null){
          // AEQ67: a prepared form is held at its floor, Mastery too ("will always have a minimum TH").
          const next = Math.max(thMin || 0, th - red), took = th - next;
          if (took>0) sources.push({ kind:"mastery", on:"th", amount:-took, from:"Mastered" });
          if (took<red && thMin!=null){
            // One floor says it once: when extra time already held the TH here, Mastery adds to that entry.
            const held = floors.find(x=>x.on==="th" && x.kind==="min");
            if (held) held.by += red-took; else floors.push({ on:"th", kind:"min", at:thMin, by:red-took });
          }
          th = next;
        } else {
          sources.push({ kind:"mastery", on:"th", amount:-red, from:"Mastered" });
          if (th!=null) th = Math.max(0, th - red);
        }
      }
      sources.push(...mods.filter(m=>m.on==="hits"));
      const out = { tn, th, hits: Math.max(0, sum("hits")), printedTN, printedTH, stage, form, sources, floors };
      if (spend) out.spend = spend;   // a key only when there is one: every result without an intervention is what it was
      if (time){ const { from, ...t } = time; out.time = t; }   // likewise: only a prepared form with time to say
      return out;
    } catch (e) { return null; }
  }
  // ── The improvised builder (Decision 345) ──
  // A suggestion for an improvised spell's TN and TH, from the data's `spellcraftRules.potency` and never from a spell's words.
  // Each picked option adds its `steps` from the first tier (an axis that `combine`s as "add") or sets a floor under the tier
  // ("floor"); the tier stops at the last one; the TN is the tier's, the TH is the tier's for the form (a prepared form takes
  // the Enchantment table's row, Decision 344) plus `glyphTH` for each Glyph past the first. The Origin and every other modifier
  // are never in it: they come from spellNumbers() when the numbers are cast, which also gives `will`, the cast's Evocation TH
  // set against WILL for a note. WILL refuses nothing: a player can always try (Ken, 2026-12-12). Nothing is stored (constraint 7).
  // `picks` is { glyphs: [names], <axis id>: <option id> }; a missing or unknown option is its axis's first. Total: junk is a blank pick.
  // The axes the table can read, in the data's order: an axis with a combine it doesn't know, or no option with whole steps, is skipped, and so is
  // such an option. The builder draws exactly these, so what is drawn is what is worked.
  function improvisedAxes(){
    try {
      const P = (D().spellcraftRules||{}).potency, whole = v => Number.isInteger(v) && v>=0;
      return (isPlainObj(P) && Array.isArray(P.axes) ? P.axes : []).filter(a=>isPlainObj(a) && typeof a.id==="string" && (a.combine==="add" || a.combine==="floor") && Array.isArray(a.options))
        .map(a=>({ id:a.id, name:txt(a.name), combine:a.combine, options:a.options.filter(o=>isPlainObj(o) && typeof o.id==="string" && whole(o.steps)).map(o=>({ id:o.id, name:txt(o.name), steps:o.steps })) })).filter(a=>a.options.length);
    } catch (e) { return []; }
  }
  function improvisedSuggestion(ch, picks, form){
    try {
      const P = (D().spellcraftRules||{}).potency, pk = isPlainObj(picks) ? picks : {};
      const known = new Set();
      for (const d of D().domains||[]) if (isPlainObj(d) && Array.isArray(d.glyphs)) for (const g of d.glyphs) if (typeof g==="string") known.add(g);
      const glyphs = [];
      if (Array.isArray(pk.glyphs)) for (const g of pk.glyphs) if (typeof g==="string" && known.has(g) && !glyphs.includes(g)) glyphs.push(g);
      if (!glyphs.length) return { ok:false, why:"Pick at least one Glyph." };
      const tiers = (Array.isArray(D().spellTiers) ? D().spellTiers : []).filter(t=>isPlainObj(t) && typeof t.id==="string");
      const whole = v => Number.isInteger(v) && v>=0, axes = improvisedAxes();
      if (!tiers.length || !axes.length) return { ok:false, why:"There's no table to suggest from." };
      let sum = 0, floor = 0;
      const steps = [];
      for (const a of axes){
        const id = Object.prototype.hasOwnProperty.call(pk, a.id) ? pk[a.id] : null, o = a.options.find(x=>x.id===id) || a.options[0];
        if (a.combine==="add") sum += o.steps; else floor = Math.max(floor, o.steps);
        if (o.steps>0) steps.push({ axis:a.name, option:txt(o.name), steps:o.steps, combine:a.combine });
      }
      const last = tiers.length-1, tier = tiers[Math.min(last, Math.max(sum, floor))], capped = sum>last;
      const prepared = isPreparedForm(form) ? form : null, row = (D().enchantmentTimeTable||[]).find(r=>isPlainObj(r) && r.tier===tier.id);
      const base = prepared ? (isPlainObj(row) && isPlainObj(row.th) ? row.th[prepared] : null) : tier.th;
      if (!whole(base) || !whole(tier.tn)) return { ok:false, why:"There's no table row for that." };
      const per = whole(P.glyphTH) ? P.glyphTH : 0, more = per*(glyphs.length-1), tierName = txt(tier.name);
      const noun = prepared && isPlainObj(preparedRules().made) && isPlainObj(preparedRules().made[prepared]) ? txt(preparedRules().made[prepared].noun) : "";
      const parts = [{ from: prepared && noun ? `${tierName} ${noun}` : tierName, amount: base }];
      if (more>0) parts.push({ from:`${glyphs.length} Glyphs`, amount: more });
      let will = null;
      try {
        const v = derived(ch).WILL, live = whole(tier.th) ? tier.th + more : null, n = live==null ? null : spellNumbers(ch, { tn: tier.tn, th: live, stage:"improvised" });
        if (typeof v==="number" && isFinite(v) && n && typeof n.th==="number") will = { value:v, th:n.th, over:n.th>v };
      } catch (e) { will = null; }
      return { ok:true, tier:{ id:tier.id, name:tierName }, tn:tier.tn, th:base + more, steps, parts, capped, glyphs, will };
    } catch (e) { return { ok:false, why:"Pick at least one Glyph." }; }
  }
  // The price per TH: the chosen Origin's `masteryIpPerTH` when it's a whole number from 1 up, else the data's (Decision 342).
  function masteryIpPerTH(ch){
    const M = (D().spellcraftRules||{}).mastery || {};
    try {
      const o = originChosen(ch);
      if (o && !o.missing && Number.isInteger(o.masteryIpPerTH) && o.masteryIpPerTH >= 1) return o.masteryIpPerTH;
    } catch (e) { /* no Origin to read: the data's price */ }
    return M.ipPerTH;
  }
  function spellMasteryCost(ch, s, th){
    const t = th===undefined ? s && s.th : th, per = masteryIpPerTH(ch);
    return typeof t==="number" && t>=1 && per ? per * t : null;
  }
  // The dice a live cast rolls: the named Discipline's rank (0480_Magic.md, Step 2).
  // A TH above it can still be cast, but only an exploding 10 reaches it
  // (Ken, Decision 111). A held Concentration spell sets a die aside from every
  // Essence roll (Decision 224), so `rolls` is what's left of `rank`.
  // `form` (Decision 344) names a prepared form: its pool is Evocation + that form's rank (0480, Step 2). No form, or the live
  // one, is the object it always was. An unknown form is null.
  function castingPool(ch, form){
    try {
      const R = (D().spellcraftRules||{}).castingPool;
      if (!R) return null;
      const ranks = disciplineRanks(ch), d = ranks.find(x=>x.id===R.discipline);
      if (!d) return null;
      const hs = heldSpells(ch);
      if (form===undefined || form===null || form===R.discipline)
        return { rank: d.rank, discipline: d.name, text: R.beyond||"", held: hs.held.length, rolls: Math.max(0, d.rank - hs.dice) };
      if (!isPreparedForm(form)) return null;
      const f = ranks.find(x=>x.id===form);
      if (!f) return null;
      return { rank: d.rank + f.rank, discipline: `${d.name} + ${f.name}`, parts:[{ discipline:d.name, rank:d.rank }, { discipline:f.name, rank:f.rank }],
               held: hs.held.length, rolls: Math.max(0, d.rank + f.rank - hs.dice), needs: f.rank===0 ? f.name : null, form, text: R.beyond||"" };
    } catch (e) { return null; }
  }
  // Is this TH past the pool? The one comparison, for a book row and an own row alike (AE5): a live cast only, with dice left.
  const beyondPool = (pool, th, live) => !!live && !!pool && typeof th==="number" && pool.rolls>0 && th > pool.rolls;
  // ── Holding a spell (Decision 224, W87) ──
  // `trackers.heldSpells` is the ids the player pressed Hold on. A reader keeps
  // the book spells in the Grimoire that carry the data's Concentration tag,
  // each once, in saved order: the first `cap` are held, the rest `over`. It
  // deletes nothing (constraint 7).
  const concentrationRules = () => { const R = (D().spellcraftRules||{}).concentration; return isPlainObj(R) ? R : null; };
  function heldSpells(ch){
    const none = { held:[], over:[], dice:0, cap:0, capName:"" };
    const R = concentrationRules(), p = ch && typeof ch==="object" ? grimoirePanel(ch) : null;
    if (!R || !p) return none;
    const d = disciplineRanks(ch).find(x=>x.id===R.capDiscipline);
    const cap = d ? d.rank : 0;
    const pd = ch.panelData && typeof ch.panelData==="object" ? ch.panelData : {};
    const inBook = new Set((Array.isArray(pd[p.id]) ? pd[p.id] : []).filter(r=>r && typeof r.spellId==="string").map(r=>r.spellId));
    const saved = (ch.trackers||{}).heldSpells;
    const seen = new Set(), keep = [];
    for (const id of Array.isArray(saved) ? saved : []){
      if (typeof id!=="string" || seen.has(id) || !inBook.has(id)) continue;
      const s = spellById(id);
      if (!s || !(s.tags||[]).includes(R.tag)) continue;
      seen.add(id); keep.push({ id, name:s.name });
    }
    return { held: keep.slice(0, cap), over: keep.slice(cap), dice: Math.min(keep.length, cap) * (R.diceEach||1), cap, capName: d ? d.name : "" };
  }
  // Why a spell can or can't be held right now, in words the engine writes (Decision 224).
  function holdCheck(ch, id){
    const R = concentrationRules(), rows = ch && typeof ch==="object" ? grimoireRows(ch) : null;
    if (!R || !rows) return { ok:false, why:"This archetype keeps no Grimoire." };
    if (typeof id!=="string" || !rows.some(r=>r && r.spellId===id)) return { ok:false, why:"That spell isn't in your Grimoire." };
    const s = spellById(id);
    if (!s || !(s.tags||[]).includes(R.tag)) return { ok:false, why:`${s ? s.name : "That spell"} isn't held; it's cast and released.` };
    const hs = heldSpells(ch);
    if (hs.held.some(x=>x.id===id) || hs.over.some(x=>x.id===id)) return { ok:false, why:"You're holding that already." };
    if (hs.held.length >= hs.cap) return { ok:false, why:`You hold as many as your ${hs.capName || "casting"} rank (${hs.cap}).` };
    return { ok:true, name:s.name };
  }
  function holdSpell(ch, id){
    const c = holdCheck(ch, id);
    if (!c.ok) return c;
    const t = isPlainObj(ch.trackers) ? ch.trackers : (ch.trackers = {});
    const list = Array.isArray(t.heldSpells) ? t.heldSpells : (t.heldSpells = []);
    if (!list.includes(id)) list.push(id);
    return { ok:true, name:c.name };
  }
  function releaseSpell(ch, id){
    const t = ch && typeof ch==="object" ? ch.trackers : null;
    const list = isPlainObj(t) && Array.isArray(t.heldSpells) ? t.heldSpells : null;
    if (typeof id!=="string" || !list || !list.includes(id)) return { ok:false, why:"You aren't holding that." };
    t.heldSpells = list.filter(x=>x!==id);
    const s = spellById(id);
    return { ok:true, name: s ? s.name : id };
  }
  // Q5 (PT8): what casting this line rolls (0480_Magic.md, Step 2): d10s equal to the form's Disciplines' ranks (a live cast:
  // Evocation; an inscribed form: Evocation and the form's own Discipline), less the dice a held spell sets aside (Decision 224).
  // `needs` names a Discipline of the form that is at rank 0 (Evocation excepted, which the pool line already says). Never throws.
  function spellRoll(ch, form, th, tn){
    const live = liveDiscipline(), ranks = disciplineRanks(ch);
    if (!live || !form || !ranks.length) return null;
    const ids = form.live ? [live] : [live, form.discipline];
    const parts = ids.map(id=>{ const d = ranks.find(x=>x.id===id); return d ? { discipline:d.name, rank:d.rank, id } : null; });
    if (parts.some(x=>!x)) return null;
    const held = heldSpells(ch).dice, sum = parts.reduce((n,x)=>n+x.rank, 0);
    const zero = parts.find(x=>x.id!==live && x.rank===0);
    return { dice: Math.max(0, sum - held), tn: typeof tn==="number" ? tn : null, th, parts: parts.map(x=>({ discipline:x.discipline, rank:x.rank })),
             held, live: !!form.live, needs: zero ? zero.discipline : null };
  }
  function grimoire(ch){
    const p = grimoirePanel(ch);
    if (!p) return { panel:null, lines:[], spellPower:null, spellAttack:null, pool:null };
    const pool = castingPool(ch), power = spellPower(ch), holds = heldSpells(ch);
    const pd = ch.panelData && typeof ch.panelData==="object" ? ch.panelData : {};
    const rows = Array.isArray(pd[p.id]) ? pd[p.id] : [], M = (D().spellcraftRules||{}).mastery || {};
    const held = new Set(rows.filter(r=>r && typeof r.spellId==="string").map(r=>r.spellId));
    const nameCol = (p.columns||[])[0];
    const tiers = D().spellTiers||[], domains = D().domains||[];
    const lines = rows.map((r, index)=>{
      if (!r || typeof r!=="object") return { index, custom:true, row:{} };
      if (typeof r.spellId!=="string"){
        // "Link to the book": a typed name that is a book spell not already held.
        const k = spellKey(nameCol ? r[nameCol] : "");
        const m = k ? (D().spells||[]).find(s=>s && spellKey(s.name)===k && !held.has(s.id)) : null;
        const stage = r.stage==="improvised" ? "improvised" : "known";
        const numbers = spellNumbers(ch, { index });
        // An own row names its Discipline as free text: blank or the live one casts live; another one is an inscribed form, which has no pool to be past.
        const dcol = (p.columns||[])[1], dtext = dcol && typeof r[dcol]==="string" ? r[dcol].trim().toLowerCase() : "";
        const dl = disciplineRanks(ch).find(x=>x.id===liveDiscipline());
        const live = !dtext || (!!dl && (dtext===String(dl.name).toLowerCase() || dtext===String(dl.id).toLowerCase()));
        return { index, custom:true, row:r, match: m ? { id:m.id, name:m.name } : null, stage, numbers, beyondPool: beyondPool(pool, numbers ? numbers.th : null, live), formalizing: stage==="improvised" ? formalizing(ch, index) : null };
      }
      const s = spellById(r.spellId), notes = typeof r.notes==="string" ? r.notes : "";
      if (!s) return { index, missing:true, spellId:r.spellId, notes };
      const mastered = r.stage==="mastered", form = spellForm(ch, s);
      const numbers = spellNumbers(ch, { index }), th = numbers ? numbers.th : null;
      // Decision 224: a Concentration spell is held, held past the cap (kept, not counted), or free to hold.
      const hold = !(s.tags||[]).includes((concentrationRules()||{}).tag) ? null
        : holds.held.some(x=>x.id===s.id) ? { state:"held" }
        : holds.over.some(x=>x.id===s.id) ? { state:"over", why:`Not held: past your ${holds.capName} rank` }
        : Object.assign({ state:"free" }, holdCheck(ch, s.id));
      // W191: Mastery would lower nothing when the row read as Mastered has the TH it has now (a floor already reached).
      const asMastered = mastered ? null : spellNumbers(ch, { index }, { mastered:true });
      return { index, id:s.id, name:s.name, notes, mastered, th, printedTH:form.th, noRoll: th===0, form, hold, roll: spellRoll(ch, form, th, numbers ? numbers.tn : null),
               masteryIdle: !!asMastered && th!=null && asMastered.th===th,
               beyondPool: beyondPool(pool, th, form.live),
               tier: (tiers.find(t=>t.id===s.tier)||{name:s.tier}).name, tierId:s.tier,
               domain: (domains.find(d=>d.id===s.domain)||{name:s.domain}).name, domainId:s.domain,
               glyph:s.glyph, tn: numbers ? numbers.tn : null, printedTN: s.tn, numbers, range:s.range, spellType:s.spellType, damageType:s.damageType,
               target:s.target, effect:s.effect, duration:s.duration||null, defending:s.defending, overflow:s.overflow||null,
               tags:s.tags||[], flavorLine:s.flavorLine||"", spellNotes:s.notes||"", sp: spAmounts(ch, s, power),
               masteryCost: mastered ? null : spellMasteryCost(ch, s, form.th) };
    });
    return { panel:p, lines, held:[...held], spellPower: power, spellAttack: spellAttack(ch), pool, masteryText: String(M.text||"").replace("{n}", String(masteryIpPerTH(ch)||"")) };
  }
  function addSpell(ch, spellId){
    const rows = grimoireRows(ch), s = spellById(spellId);
    if (!rows) return { ok:false, why:"This archetype keeps no Grimoire." };
    if (!s) return { ok:false, why:"That spell isn't in the book." };
    if (rows.some(r=>r && r.spellId===s.id)) return { ok:false, why:`${s.name} is already in the Grimoire.` };
    rows.push({ spellId:s.id, stage:"known", notes:"" });
    return { ok:true, name:s.name };
  }
  // Swap a typed row for the book spell its name matches, keeping its notes.
  function linkSpell(ch, index){
    const g = grimoire(ch), line = g.lines[index];
    if (!line || !line.custom || !line.match) return { ok:false, why:"That row doesn't match a book spell." };
    const notesCol = (g.panel.columns||[]).find(c=>/^notes$/i.test(c));
    const rows = grimoireRows(ch);
    rows[index] = { spellId: line.match.id, stage:"known", notes: notesCol ? String(line.row[notesCol]||"") : "" };
    return { ok:true, name: line.match.name };
  }
  function removeGrimoireRow(ch, index){
    const rows = grimoireRows(ch);
    if (!rows || !(index>=0 && index<rows.length)) return { ok:false, why:"No such row." };
    const gone = rows[index] && rows[index].spellId;
    rows.splice(index, 1);
    // Decision 224: a held spell leaves the saved list with its row, so it holds no dead id.
    const t = ch.trackers;
    if (typeof gone==="string" && t && Array.isArray(t.heldSpells) && !rows.some(r=>r && r.spellId===gone))
      t.heldSpells = t.heldSpells.filter(x=>x!==gone);
    return { ok:true };
  }

  // ── Formalizing an own spell (Decision 338) ──
  // An own row may be Improvised: `stage:"improvised"` with `casts`, the successful
  // casts so far. The goal is derived, never stored: the book's 10 x the row's own
  // TH, read only when the typed TH is a whole number from 1 (it is free text, so
  // "2 (3 unwilling)" gives no goal rather than a guess). Book rows are never touched.
  function ownImprovised(ch, index){
    const p = ch && typeof ch==="object" && ch.identity && typeof ch.identity==="object" ? grimoirePanel(ch) : null;
    const pd = ch && typeof ch==="object" && ch.panelData && typeof ch.panelData==="object" ? ch.panelData : null;
    const rows = p && pd && Array.isArray(pd[p.id]) ? pd[p.id] : null;
    if (!rows || !Number.isInteger(index) || index<0 || index>=rows.length) return null;
    const r = rows[index];
    if (!r || typeof r!=="object" || typeof r.spellId==="string" || r.stage!=="improvised") return null;
    return { panel:p, row:r };
  }
  function formalizing(ch, index){
    const o = ownImprovised(ch, index);
    if (!o) return null;
    const R = (D().spellcraftRules||{}).formalizing;
    const thCol = (o.panel.columns||[])[3], raw = thCol ? o.row[thCol] : "";
    const th = typeof raw==="string" && /^\s*\d+\s*$/.test(raw) && parseInt(raw, 10)>=1 ? parseInt(raw, 10) : null;
    const per = R && Number.isFinite(R.castsPerTH) && R.castsPerTH>=1 ? R.castsPerTH : null;
    const casts = Number.isFinite(o.row.casts) && o.row.casts>=0 ? Math.floor(o.row.casts) : 0;
    const goal = th!=null && per!=null ? per*th : null;
    return { casts, th: goal!=null ? th : null, goal, ready: goal!=null && casts>=goal,
             why: !R ? "Formalizing isn't in this data." : goal==null ? "Give it a whole-number TH to start the count." : "" };
  }
  function countCast(ch, index, kind){
    const f = formalizing(ch, index);
    if (!f) return { ok:false, why:"That spell isn't being counted toward Known." };
    const row = ownImprovised(ch, index).row, R = (D().spellcraftRules||{}).formalizing;
    if (kind==="success"){
      if (f.goal==null) return { ok:false, why:f.why };
      if (f.casts>=f.goal) return { ok:false, why:"The count is full. Formalize it." };
      row.casts = f.casts + 1;
      return { ok:true, casts:row.casts, goal:f.goal, changed:true };
    }
    if (kind==="rupture"){
      const back = R && Number.isFinite(R.ruptureSetback) ? R.ruptureSetback : 1;
      const next = Math.max(0, f.casts - back);
      if (next===f.casts) return { ok:true, casts:f.casts, goal:f.goal, changed:false };
      row.casts = next;
      return { ok:true, casts:next, goal:f.goal, changed:true };
    }
    return { ok:false, why:"Count a success or a Rupture." };
  }
  // ── Casting a spell (Decision 340) ──
  // The app never rolls (Decision 11): the player reads their dice and gives the counts. `tolLeft` is the one reader of
  // TOL left, the tracker that declares `tol: true` (the Arcanist's Tolerance, Custom's Uses magic, an NCI's: Decision 348): the
  // strip, Main's card, the popover and the panel all read it. `casting` adds who may cast, which is a character with a Grimoire
  // panel (read by its `type`, never an archetype id, Decision 135). `spellcraft` says what a roll came to, and `applyCast`
  // writes it, in one function, so one commit can undo it whole (Decision 99).
  function tolLeft(ch){
    try {
      if (!isPlainObj(ch)) return null;
      const p = archPanels(ch).find(x=>isPlainObj(x) && x.type==="tracker" && x.tol===true);
      if (!p) return null;
      const t = panelTracker(ch, p);
      if (!t || t.max==null) return null;
      const spent = Number(t.count) || 0;
      return { panelId:p.id, max:t.max, spent, exhaustion:spent, left:t.max - spent, atMax: typeof p.atMax==="string" ? p.atMax : "" };
    } catch (e) { return null; }
  }
  // Decision 346: the count is Exhaustion (current TOL is max less Exhaustion), kept on the TOL panel as `tol-spent`.
  // `gainExhaustion` and `restHours` are its only writers (a cast and a Cosmic Intervention call the first); a guard in
  // engine.test.mjs fails on any other adjustPanelTracker call that names the TOL panel. `keepCurrentTOL` isn't a spend
  // (it moves the count so current TOL stays put when Drained comes or goes, Decision 109) and writes the count itself.
  // How many hours of rest give back a point: the largest `restHours` among the held Aberrations (Slow Tide: 2), else 1.
  // A value that isn't a whole number from 1 to 24 is ignored, and anything unreadable is 1.
  function restSource(ch){
    let hours = 1, name = "";
    try {
      for (const a of aberrationState(ch).active){
        const h = a.def && a.def.restHours;
        if (Number.isInteger(h) && h>=1 && h<=24 && h>hours){ hours = h; name = a.name; }
      }
    } catch (e) {}
    return { hours, name };
  }
  const restRate = ch => restSource(ch).hours;
  const noTol = "This sheet doesn't track TOL.";
  // Exhaustion lowers current TOL by n (a whole number from 1). Past zero is the Cascade's (Decision 106): it isn't refused.
  function gainExhaustion(ch, n){
    try {
      const t = tolLeft(ch), amt = wholeNum(n);
      if (!t) return { ok:false, why:noTol };
      if (amt==null || amt<1) return { ok:false, why:"Gain a whole number of Exhaustion, from 1." };
      const w = adjustPanelTracker(ch, t.panelId, amt);
      if (!w.ok) return { ok:false, why:w.why };
      const after = tolLeft(ch).left;
      return { ok:true, moved:t.left - after, before:t.left, after };
    } catch (e) { return { ok:false, why:noTol }; }
  }
  // Rest for n hours gives back a point per `restRate` hours, never past full.
  function restHours(ch, n){
    try {
      const t = tolLeft(ch), hours = wholeNum(n);
      if (!t) return { ok:false, why:noTol };
      if (hours==null || hours<1) return { ok:false, why:"Rest a whole number of hours, from 1." };
      if (t.spent<=0) return { ok:false, why:"TOL is full." };
      const src = restSource(ch), points = Math.floor(hours / src.hours);
      if (points<1) return { ok:false, why:`${src.name || "Rest"}: ${src.hours} hours a point.` };
      const w = adjustPanelTracker(ch, t.panelId, -Math.min(points, t.spent));
      if (!w.ok) return { ok:false, why:w.why };
      const after = tolLeft(ch).left;
      // Decisions 351 and 353: an hour's rest also gives back an EMS point, and TOL back at the Aux value ends Aux (CHQ26, CHQ27).
      let ems = 0, auxOff = false;
      const em = isPlainObj(ch.trackers) ? emsRestore(ch, hours) : { ok:false };
      if (em.ok) ems = em.back;
      if (isPlainObj(ch.trackers) && chromeExtrasOf(ch).aux){
        const n = nci(ch), at = n && n.off!==true ? n.aux : 0;
        if (after>=at){ chromeSet(ch, { aux:false, auxTH:0 }); auxOff = true; }
      }
      return { ok:true, moved:after - t.left, hours, before:t.left, after, ems, auxOff };
    } catch (e) { return { ok:false, why:noTol }; }
  }
  function casting(ch){
    try {
      if (!isPlainObj(ch) || !grimoirePanel(ch)) return null;
      const t = tolLeft(ch);
      if (!t) return null;
      const exhausted = t.left <= 0;
      return { panelId:t.panelId, tol:{ max:t.max, spent:t.spent, left:t.left }, exhausted, can:!exhausted,
               why: exhausted ? (t.atMax || "Exhausted. No Spellcraft until TOL is back above zero.") : "" };
    } catch (e) { return null; }
  }
  // The roll's counts: a whole number from 0, or a string of digits. 10s may be left blank (none).
  function spellcraft(ch, numbers, roll){
    try {
      if (!isPlainObj(numbers) || !isPlainObj(roll)) return { ok:false, why:"Hits, Duds and 10s are whole numbers." };
      // Aid is paid before the roll (Decision 343): the roll starts from what is left after it, and it is refused when
      // nothing would be left to cast with, since an Exhausted Arcanist can't Spellcraft. Said first, before any count is
      // typed, so the player sees why the moment they ask; `spend` tells the caller it was the intervention that refused.
      const tl = tolLeft(ch), sp = isPlainObj(numbers.spend) && tl ? wholeNum(numbers.spend.tol) : null;
      if (sp && tl.left - sp <= 0) return { ok:false, spend:true, why:`${txt(numbers.spend.name) || "That"} would leave you no TOL to cast with.` };
      const count = (v, blank) => (blank && (v===undefined || v===null || v==="")) ? 0 : wholeNum(v);
      const hits = count(roll.hits), duds = count(roll.duds), tens = count(roll.tens, true);
      if ([hits, duds, tens].some(n=>n==null || n<0)) return { ok:false, why:"Hits, Duds and 10s are whole numbers." };
      if (tens > hits) return { ok:false, why:"A 10 is a Hit, so there can't be more 10s than Hits." };
      const th = wholeNum(numbers.th);
      if (th==null) return { ok:false, why:"Give it a TH to cast it." };
      if (th===0) return { ok:false, why:"No roll: it simply works." };
      const bonus = Math.max(0, wholeNum(numbers.hits) || 0), net = hits + bonus - duds;
      const R = D().spellcraftRules || {}, ox = isPlainObj(R.overflowX) ? R.overflowX : {};
      const perHit = Number.isFinite(ox.perHit) ? ox.perHit : 1, perTen = Number.isFinite(ox.perTen) ? ox.perTen : 1;
      const tensWhen = ox.tensWhen==="pastTH" ? "pastTH" : "works";
      let outcome, degree = 0;
      if (duds > hits + bonus){ outcome = "rupture"; degree = duds - hits - bonus; }
      else if (net > th) outcome = "overflow";
      else if (net === th) outcome = "manifest";
      else outcome = "fizzle";
      const tol = tl ? { before:tl.left - (sp || 0), after:tl.left - (sp || 0) - degree } : null;
      if (outcome==="rupture" && tol && tol.after < 0) outcome = "cascade";
      const works = outcome==="overflow" || outcome==="manifest";
      const x = outcome==="overflow" ? (net - th)*perHit + tens*perTen : outcome==="manifest" && tensWhen==="works" ? tens*perTen : 0;
      const pool = castingPool(ch, numbers.form);
      const note = pool && hits + duds > pool.rolls + tens ? `That's more dice than your pool of ${pool.rolls} and its 10s.` : "";
      const res = { ok:true, hits, bonus, duds, tens, net, th, outcome, works, x, degree, tol, note };
      if (sp) res.spend = { id:numbers.spend.id, name:txt(numbers.spend.name), tol:sp };
      return res;
    } catch (e) { return { ok:false, why:"Hits, Duds and 10s are whole numbers." }; }
  }
  // ── Making a Talisman or an Artifact (Decision 344) ──
  // The forms the cast panel offers for a Grimoire book row ({ index }), a book spell ({ spellId }) or Something else (any
  // other ref): `[{ id, name, live, rank, can, why, unit, minTime, cap, noun, verb }]` in the data's order, or null for an own
  // row (AEQ71), a missing spell or a sheet with no Grimoire. A form with no rank is not `can`, and `why` says so.
  function preparedForms(ch, ref){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ref) || !grimoirePanel(ch)) return null;
      const R = D().spellcraftRules || {}, all = (R.forms||{}).disciplines || [], P = preparedRules(), live = liveDiscipline();
      let s = null;
      if (Number.isInteger(ref.index)){
        const rows = grimoireRows(ch), r = rows ? rows[ref.index] : null;
        if (!isPlainObj(r) || typeof r.spellId!=="string") return null;
        s = spellById(r.spellId);
        if (!s) return null;
      } else if (typeof ref.spellId==="string"){
        s = spellById(ref.spellId);
        if (!s) return null;
      }
      const ids = s ? spellForms(s) : all.slice(), ranks = disciplineRanks(ch), row = s ? (D().enchantmentTimeTable||[]).find(r=>r && r.tier===s.tier) : null;
      const made = isPlainObj(P.made) ? P.made : {};
      return all.filter(id=>ids.includes(id)).map(id=>{
        const d = ranks.find(x=>x.id===id), name = d ? d.name : String(id), isLive = id===live, rank = d ? d.rank : 0, can = isLive || rank>=1;
        const mt = row && !isLive && isPlainObj(row.minTime) ? row.minTime[id] : null, m = isPlainObj(made[id]) ? made[id] : {};
        return { id, name, live:isLive, rank, can,
                 why: can ? "" : s ? `${s.name} is made with ${name}, and you have no rank in it.` : `You have no rank in ${name}.`,
                 unit: isLive ? null : preparedUnit(id), minTime: typeof mt==="string" ? mt : null, cap: isLive ? 0 : extendedCap(rank),
                 noun: txt(m.noun), verb: txt(m.verb) };
      });
    } catch (e) { return null; }
  }
  // What a Talisman made of `material` holds: the material's charges and every `talismanCharges` grant that names it, a
  // Degradable Cantrip's batch (the data's `prepared.batch`, one per rank of the Discipline it counts from and per X), or the X
  // an Overflow stores. Null for a material the data doesn't hold. Blood's +1 is on what you make: nothing here reads Gear.
  function talismanYield(ch, o){
    try {
      if (!isPlainObj(ch) || !isPlainObj(o) || typeof o.material!=="string") return null;
      const m = (D().enchantmentMaterialCategories||[]).find(c=>isPlainObj(c) && c.id===o.material);
      if (!m) return null;
      const x = Number.isInteger(o.x) && o.x>=0 ? o.x : 0;
      const parts = [{ from:txt(m.name), amount:m.charges }];
      for (const r of traitGrants(ch, "talismanCharges")) if (preparedGrantOk(r.g, "material") && r.g.material.includes(m.id)) parts.push({ from:r.name, amount:r.g.amount });
      const B = preparedRules().batch;
      let batch = null;
      if (isPlainObj(B) && B.material===m.id && B.tier===o.tier){
        const d = disciplineRanks(ch).find(v=>v.id===B.countFrom), per = Number.isInteger(B.perX) ? B.perX : 0;
        if (d){
          const bp = [{ from:d.name, amount:d.rank }];
          if (x*per>0) bp.push({ from:"Overflow", amount:x*per });
          batch = { count: bp.reduce((n, p)=>n+p.amount, 0), parts: bp };
        }
      }
      return { material:{ id:m.id, name:txt(m.name) }, charges: parts.reduce((n, p)=>n+p.amount, 0), parts, batch, keepsX: batch ? 0 : x, onRupture: txt(m.onRupture) };
    } catch (e) { return null; }
  }
  // The name a cast goes under: the book spell's, the own row's, or "Something else".
  function castName(ch, ref){
    try {
      if (isPlainObj(ref) && Number.isInteger(ref.index)){
        const l = grimoire(ch).lines[ref.index];
        if (l && l.name) return l.name;
        const col = (grimoirePanel(ch).columns||[])[0], n = l && l.row && col ? String(l.row[col]||"").trim() : "";
        if (n) return n;
      }
    } catch (e) {}
    return "Something else";
  }
  // Records one cast. It writes, in this order: Exhaustion (a Rupture's degree, through `gainExhaustion`), an own
  // Improvised row's count (a success +1, a Rupture -1; a full count is a note, not a refusal), and a Hold on a book
  // Concentration spell that worked and can be held. `changed` is whether anything was written.
  function applyCast(ch, ref, context, roll, opts){
    try {
      const cs = casting(ch);
      if (!cs) return { ok:false, why:"This sheet keeps no Grimoire to cast from." };
      if (!cs.can) return { ok:false, why:cs.why };
      const numbers = spellNumbers(ch, ref, context);
      if (!numbers) return { ok:false, why:"That isn't a spell you can cast." };
      // A prepared form you have no rank in is refused with the reason the panel gives, and nothing is written (AEQ70).
      const offered = isPreparedForm(numbers.form) ? (preparedForms(ch, ref) || []).find(f=>f.id===numbers.form) : null;
      if (offered && !offered.can) return { ok:false, why:offered.why };
      const sc = spellcraft(ch, numbers, roll);
      if (!sc.ok) return sc;
      const name = castName(ch, ref), out = { ok:true, name, outcome:sc.outcome, degree:sc.degree, x:sc.x, changed:false, count:null, countNote:"", held:false, spend:null };
      if (sc.spend){ gainExhaustion(ch, sc.spend.tol); out.spend = { name:sc.spend.name, tol:sc.spend.tol }; out.changed = true; }
      if (sc.degree > 0){ gainExhaustion(ch, sc.degree); out.changed = true; }
      const i = isPlainObj(ref) ? ref.index : null;
      if (Number.isInteger(i) && ownImprovised(ch, i)){
        if (sc.works || sc.degree > 0){
          const c = countCast(ch, i, sc.works ? "success" : "rupture");
          if (c.ok){ if (c.changed) out.changed = true; } else out.countNote = c.why;
        }
        const f = formalizing(ch, i);
        out.count = f ? { casts:f.casts, goal:f.goal } : null;
      }
      if (isPlainObj(opts) && opts.hold && sc.works && Number.isInteger(i) && !isPreparedForm(numbers.form)){
        const rows = grimoireRows(ch), r = rows && rows[i];
        if (r && typeof r.spellId==="string" && holdSpell(ch, r.spellId).ok){ out.held = true; out.changed = true; }
      }
      return out;
    } catch (e) { return { ok:false, why:"That cast couldn't be recorded." }; }
  }

  function ownRow(ch, index){
    const p = ch && typeof ch==="object" && ch.identity && typeof ch.identity==="object" ? grimoirePanel(ch) : null;
    const pd = ch && typeof ch==="object" && ch.panelData && typeof ch.panelData==="object" ? ch.panelData : null;
    const rows = p && pd && Array.isArray(pd[p.id]) ? pd[p.id] : null;
    const r = rows && Number.isInteger(index) && index>=0 ? rows[index] : null;
    return r && typeof r==="object" && typeof r.spellId!=="string" ? { panel:p, row:r } : null;
  }
  function setOwnStage(ch, index, stage){
    const o = ownRow(ch, index);
    if (!o) return { ok:false, why:"That isn't one of your own spells." };
    if (stage!=="improvised" && stage!=="known") return { ok:false, why:"Improvised or Known." };
    const now = o.row.stage==="improvised" ? "improvised" : "known";
    if (now===stage) return { ok:true, changed:false };
    if (stage==="improvised"){ o.row.stage = "improvised"; o.row.casts = 0; }
    else { delete o.row.stage; delete o.row.casts; }
    return { ok:true, changed:true };
  }
  function formalizeSpell(ch, index){
    const f = formalizing(ch, index);
    if (!f || !f.ready) return { ok:false, why: f ? (f.goal==null ? f.why : "Not enough casts yet.") : "That spell isn't being counted toward Known." };
    const o = ownImprovised(ch, index), nameCol = (o.panel.columns||[])[0];
    delete o.row.stage; delete o.row.casts;
    return { ok:true, name: String((nameCol && o.row[nameCol]) || "").trim() };
  }

  // ── Starting spells (Decision 111) ──
  // How many: TOL + the power level's roll, which the player enters (Decision
  // 11). Which: at creation a spell's TH can't pass the named Discipline's
  // rank, counting ranks bought at creation (Deighton, Decision 109). After
  // lock nothing gates it, like a skill past the creation cap. The picks are
  // the Grimoire's own book rows, so there's no second store.
  function startingSpells(ch){
    const R = (D().spellcraftRules||{}).startingSpells, row = scalingRow(ch);
    if (!R || !grimoirePanel(ch) || !row || !row.startingSpellsRoll) return null;
    const raw = (((ch||{}).archetypeChoices||{}).rolls||{}).startingSpells;
    const roll = typeof raw==="number" && isFinite(raw) && raw>=0 ? raw : null;
    // Decision 363: starting spells are chosen at creation, so a part bought in play adds none.
    const base = derived(ch, { stored:true })[R.countFrom || "TOL"];
    const d = disciplineRanks(ch).find(x=>x.id===R.discipline);
    const cap = d ? d.rank : 0;
    const og = originChosen(ch), adds = og && !og.missing && Number.isInteger(og.startingSpells) ? og.startingSpells : 0;
    const book = grimoire(ch).lines.filter(l=>!l.custom && !l.missing);
    // A starting spell is one you cast with the named Discipline (Decision 136).
    const castable = l => spellForms(spellById(l.id)).includes(R.discipline);
    return { rollDie: row.startingSpellsRoll, roll, base, countFrom: R.countFrom || "TOL",
             count: roll==null || typeof base!=="number" ? null : Math.max(0, base + roll + adds),
             origin: og && !og.missing ? { name: og.name, adds } : null,
             have: book.length, picked: book.map(l=>l.id), cap, discipline: d ? d.name : R.discipline,
             over: book.filter(l=>castable(l) && typeof l.printedTH==="number" && l.printedTH > cap).map(l=>({ id:l.id, name:l.name, th:l.printedTH })),
             notCast: book.filter(l=>!castable(l)).map(l=>({ id:l.id, name:l.name, form:l.form.name })),
             disciplineId: R.discipline, text: R.text||"" };
  }
  function canAddStartingSpell(ch, spellId){
    const st = startingSpells(ch), s = spellById(spellId);
    if (!st) return { ok:false, why:"This archetype keeps no Grimoire." };
    if (!s) return { ok:false, why:"That spell isn't in the book." };
    if (st.picked.includes(s.id)) return { ok:false, why:`${s.name} is already chosen.` };
    if (!spellForms(s).includes(st.disciplineId))
      return { ok:false, why:`${s.name} is made with ${spellForm(ch, s).name}, never cast. Learn it after creation.` };
    if (typeof s.th==="number" && s.th > st.cap)
      return { ok:false, needs:s.th, why:`${s.name} needs ${st.discipline} ${s.th}.` };
    if (st.count!=null && st.have >= st.count) return { ok:false, full:true, why:`That's all ${st.count} starting spells.` };
    return { ok:true };
  }
  function addStartingSpell(ch, spellId){
    const c = canAddStartingSpell(ch, spellId);
    return c.ok ? addSpell(ch, spellId) : c;
  }

  // ── Chrome on the body (Decision 347) ──
  // A character's `cyberware` is one row per installed part, the NCI included. A row stores what was typed or
  // chosen: what it does, what it costs and what it reads at (halved while it integrates, "Needs an NCI") is computed,
  // never written (constraint 7). `chromeAllowed` is the one gate and the writers call it, so a hidden button isn't the
  // rule and a hostile file can't run a part the body wouldn't take. Running chrome (draw, Overdraw, SAN, failure)
  // isn't here: this is the install half.
  const CHROME_RANK = { none:0, unpowered:1, all:2 };
  const chromeLevelOf = v => v==="all" || v==="unpowered" || v==="none" ? v : null;
  // Who may take what. The most specific of classification, archetype and specialization sets the level (a Custom's
  // `all` rides over the classification it names); a trait (Advantage or Disadvantage) only narrows. `why` is the note
  // of whatever set or narrowed it. Total: a character it can't read takes everything.
  function chromeAllowed(ch){
    try {
      if (!isPlainObj(ch)) return { level:"all", why:"" };
      let level = "all", why = "";
      const set = def => { const l = isPlainObj(def) ? chromeLevelOf(def.chrome) : null; if (l){ level = l; why = txt(def.chromeNote); } };
      set(classification(ch)); set(archetype(ch));
      for (const o of specializationChosen(ch)) set(o);
      for (const [kind, find] of [["advantages", advById], ["disadvantages", disById]]){
        for (const r of Array.isArray(ch[kind]) ? ch[kind] : []){
          const def = isPlainObj(r) && typeof r.id==="string" ? find(r.id) : null, l = def ? chromeLevelOf(def.chrome) : null;
          if (l && CHROME_RANK[l] < CHROME_RANK[level]){ level = l; why = txt(def.chromeNote); }
        }
      }
      return { level, why };
    } catch (e) { return { level:"all", why:"" }; }
  }
  const cyRules = () => D().cyberwareRules || {};
  const cyCategory = id => (cyRules().categories||[]).find(c=>c.id===id) || null;
  const cyLocation = id => (cyRules().locations||[]).find(l=>l.id===id) || null;
  const nciClassById = id => (D().nciClasses||[]).find(c=>c.id===id) || null;
  const CY_RID = /^CY-[A-Za-z0-9]{8}$/;
  const cyInt = (v, min, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
  const cyOpt = (v, max) => (v==null || v==="" || typeof v==="boolean" || !Number.isFinite(Number(v))) ? null : cyInt(v, 0, max);
  // A part's bonuses (Decision 350), as stored: a stat bonus or a Skill check bonus, each from 1 to 10, up to six. A row that
  // isn't one of the two, names a stat or Skill the rules don't hold, or has no number is dropped, never the part; a number
  // out of range is clamped. `cyGrantsCheck` is the same rule with words, for a write.
  const CY_GRANT_MAX = 6, CY_GRANT_SKILLS = 3;
  const cyAmount = v => {
    const n = typeof v==="number" ? v : (typeof v==="string" && v.trim()!=="" ? Number(v) : NaN);
    return Number.isFinite(n) ? Math.min(10, Math.max(1, Math.floor(n))) : null;
  };
  const cyStatId = v => typeof v==="string" && (D().stats||[]).some(s=>s.id===v) ? v : null;
  const cySkillIds = v => [...new Set((Array.isArray(v) ? v : []).filter(x=>typeof x==="string" && skillById(x)))];
  function cyGrant(g){
    if (!isPlainObj(g)) return null;
    if (g.type==="stat"){
      const stat = cyStatId(g.stat), plus = cyAmount(g.plus);
      return stat && plus ? { type:"stat", stat, plus } : null;
    }
    if (g.type==="checkMod"){
      const skills = cySkillIds(g.skills).slice(0, CY_GRANT_SKILLS), amount = cyAmount(g.amount);
      return skills.length && amount ? { type:"checkMod", skills, amount } : null;
    }
    return null;
  }
  const cyGrants = raw => (Array.isArray(raw) ? raw : []).map(cyGrant).filter(Boolean).slice(0, CY_GRANT_MAX);
  function cyGrantsCheck(raw){
    if (raw==null) return { v:[] };
    if (!Array.isArray(raw)) return { why:"A part's bonuses are a list." };
    if (raw.length>CY_GRANT_MAX) return { why:`A part can give up to ${CY_GRANT_MAX} bonuses.` };
    for (const g of raw){
      if (!isPlainObj(g) || (g.type!=="stat" && g.type!=="checkMod")) return { why:"A bonus is a stat or a Skill's checks." };
      if (g.type==="stat" && !cyStatId(g.stat)) return { why:"Choose which stat a bonus adds to." };
      if (g.type==="checkMod" && !cySkillIds(g.skills).length) return { why:"Choose which Skill a bonus adds to." };
      if (g.type==="checkMod" && cySkillIds(g.skills).length>CY_GRANT_SKILLS) return { why:`A bonus names up to ${CY_GRANT_SKILLS} Skills.` };
      const n = g.type==="stat" ? g.plus : g.amount;
      if (!(typeof n==="number" ? Number.isInteger(n) : typeof n==="string" && /^\d+$/.test(n.trim())) || cyAmount(n)!==Number(n)) return { why:"A bonus is a whole number from 1 to 10." };
    }
    return { v:cyGrants(raw) };
  }
  const cyShop = raw => {
    if (!isPlainObj(raw)) return null;
    const s = { name:txt(raw.name).trim().slice(0, 80), chopshop:raw.chopshop===true, discount:raw.chopshop===true ? cyInt(raw.discount, 0, 100) : 0 };
    return s.name || s.chopshop || s.discount ? s : null;
  };
  // ── The Body Shop (Decision 357) ──
  // `cyberware` in the data lists each part once. A character's catalog row stores its id and what install chose, and nothing of the
  // part's own numbers (constraint 7): cyResolve reads the two into the shape a custom row has, so no reader asks which kind a row is.
  const cyCatalog = () => Array.isArray(D().cyberware) ? D().cyberware.filter(isPlainObj) : [];
  const cyPart = id => typeof id==="string" && id ? cyCatalog().find(p=>p.id===id) || null : null;
  const cyDie = v => { const m = typeof v==="string" ? /^1d([46])$/.exec(v.trim()) : null; return m ? Number(m[1]) : 0; };
  const cyHasFits = p => Array.isArray(p.fits) && p.fits.some(x=>typeof x==="string" && x);
  // The part a catalog row names and its category, when the data holds both; else null (the row reads as missing).
  const cyPartOf = r => { const part = cyPart(r.id); return part && cyCategory(part.category) ? part : null; };
  // A stored row's category: a custom row's own, a catalog row's from its part.
  const cyKind = r => !isPlainObj(r) ? "" : r.custom===true ? txt(r.category) : (cyPartOf(r) || {}).category || "";
  // A catalog row (CH6): `side` only where the part sits on the body at a sided place, `frame` only on a part with `fits`, `sanCost` only when
  // the part's SAN is a die (clamped to it), `restorative` only on a Frame, `postOp` only on a chopshop row. An id the data doesn't hold keeps
  // the same keys under a custom row's own ranges, so a part added later picks up the choices already made.
  function cyCatalogRow(r, rid, frames){
    const id = r.id.slice(0, 80), part = cyPartOf({ id }), cat = part ? cyCategory(part.category) : null;
    const fits = !!part && cyHasFits(part), loc = part ? cyLocation(part.location) : null, die = part ? cyDie(part.san) : 0;
    const out = { rid, id };
    if ((r.side==="left" || r.side==="right") && (part ? !fits && !!loc && loc.sided===true : true)) out.side = r.side;
    if ((!part || fits) && typeof r.frame==="string" && frames.has(r.frame)) out.frame = r.frame;
    if (!part || die){
      const n = cyOpt(r.sanCost, part ? 99 : 20);
      if (n!==null) out.sanCost = die ? Math.min(die, Math.max(1, n)) : n;
    }
    if (r.restorative===true && (!part || cat.restorative===true)) out.restorative = true;
    const shop = cyShop(r.shop);
    if (shop) out.shop = shop;
    out.integrating = part && cat.inFrame===true ? 0 : cyInt(r.integrating, 0, 9);
    if (r.issued===true) out.issued = true;
    if (r.spent===true && (!part || part.singleUse===true)) out.spent = true;
    if (r.rejected===true) out.rejected = true;
    if (r.postOp===true && shop && shop.chopshop===true) out.postOp = true;
    out.notes = txt(r.notes).slice(0, 2000);
    return out;
  }
  // A part's bonuses as a catalog row gives them: the types in cyberwareRules.grantTypes, each checked the way its reader needs. A row that
  // isn't one, names a stat or Skill the rules don't hold, or has no number is dropped, never the part.
  function cyCatalogGrant(g){
    if (!isPlainObj(g) || !(Array.isArray(cyRules().grantTypes) ? cyRules().grantTypes : []).includes(g.type)) return null;
    const when = typeof g.whenText==="string" && g.whenText.trim() ? { whenText:g.whenText.trim().slice(0, 120) } : {};
    if (g.type==="stat" || g.type==="checkMod"){
      const base = cyGrant(g);
      return base ? { ...base, ...(g.type==="checkMod" ? when : {}) } : null;
    }
    if (g.type==="takeX"){
      const skills = cySkillIds(g.skills).slice(0, CY_GRANT_SKILLS), x = typeof g.x==="number" && Number.isFinite(g.x) && g.x>0 ? Math.floor(g.x) : 0;
      return skills.length && x ? { type:"takeX", skills, x, ...when } : null;
    }
    if (g.type==="naturalArmor"){
      const plus = cyAmount(g.plus);
      return plus ? { type:"naturalArmor", plus, ...(typeof g.while==="string" && g.while.trim() ? { while:g.while.trim().slice(0, 80) } : {}) } : null;
    }
    if (g.type==="painIgnore"){
      const per = cyAmount(g.perRank);
      return per ? { type:"painIgnore", perRank:per } : null;
    }
    return null;
  }
  const cyCatalogGrants = raw => (Array.isArray(raw) ? raw : []).map(cyCatalogGrant).filter(Boolean).slice(0, CY_GRANT_MAX);
  // The custom-shaped row a stored catalog row stands for. A row that is custom already (or isn't a row) comes back as it is; an id the data
  // doesn't hold comes back with `missing: true`. `onBody` is a Mod or Feature that sits on the body at its place, in no Frame.
  function cyResolve(r){
    if (!isPlainObj(r) || r.custom===true) return r;
    const part = cyPartOf(r);
    if (!part) return { ...r, missing:true };
    const cat = cyCategory(part.category), inFrame = cat.inFrame===true, fits = cyHasFits(part), onBody = inFrame && !fits;
    const loc = cyLocation(part.location), die = cyDie(part.san), flagged = part.flagged===true;
    const out = { rid:r.rid, custom:true, catalog:true, id:r.id, category:part.category, name:txt(part.name).slice(0, 80),
      location:fits ? null : loc ? loc.id : null, side:!fits && typeof r.side==="string" ? r.side : null, frame:fits && typeof r.frame==="string" ? r.frame : null,
      energy:cyInt(part.energy, 0, 99), draws:part.draws==="use" ? "use" : "sustained",
      sanCost:die ? (typeof r.sanCost==="number" ? r.sanCost : null) : goodNum(part.san) ? cyInt(part.san, 0, 99) : null,
      restorative:r.restorative===true && cat.restorative===true, singleUse:part.singleUse===true,
      price:goodNum(part.cost) && part.cost>=0 ? Math.floor(part.cost) : null, shop:r.shop || null, integrating:r.integrating, issued:r.issued===true, notes:r.notes,
      grants:cyCatalogGrants(part.grants), onBody, effect:txt(part.effect), flagged, playerNote:flagged ? txt(part.playerNote) : "" };
    if (r.spent===true) out.spent = true;
    if (r.rejected===true) out.rejected = true;
    if (r.postOp===true) out.postOp = true;
    return out;
  }
  // The one question every reader asks of a resolved row: is it one the data knows (custom, or a catalog part), or only an id it holds?
  const cyKnown = r => isPlainObj(r) && r.custom===true;
  // One row, as it may be stored: only the keys it needs, every number in range, text capped. A row that isn't an object, or
  // is a part with no name or an unknown category, is null (dropped). A catalog row ({ id } without `custom`) is kept as its id and
  // choices (cyCatalogRow). `frames` is the rids of the list's Frames.
  function cyRow(r, frames){
    if (!isPlainObj(r)) return null;
    const rid = typeof r.rid==="string" && CY_RID.test(r.rid) ? r.rid : "";
    if (r.custom!==true && typeof r.id==="string") return cyCatalogRow(r, rid, frames);
    const category = txt(r.category);
    const base = { rid, custom:true, category, price:cyOpt(r.price, 999999999), shop:cyShop(r.shop),
                   integrating:cyInt(r.integrating, 0, 9), issued:r.issued===true, notes:txt(r.notes).slice(0, 2000) };
    // Schema 0.45 (Decision 356): `rejected` is only `true`, and `postOp` is only `true` on a chopshop row. A catalog row keeps the same two (0.46).
    const marks = row => {
      if (r.rejected===true) row.rejected = true;
      if (r.postOp===true && row.shop && row.shop.chopshop===true) row.postOp = true;
      return row;
    };
    if (category==="nci") return marks({ ...base, class:txt(r.class).slice(0, 40) });
    const cat = cyCategory(category);
    if (!cat) return null;
    const name = txt(r.name).trim().slice(0, 80);
    if (!name) return null;
    const inFrame = cat.inFrame===true, loc = cyLocation(r.location);
    const sided = !inFrame && !!loc && loc.sided===true;
    const row = { ...base, name, location:!inFrame && loc ? loc.id : null, side:sided && (r.side==="left" || r.side==="right") ? r.side : null,
             frame:inFrame && typeof r.frame==="string" && frames.has(r.frame) ? r.frame : null,
             energy:cyInt(r.energy, 0, 99), draws:r.draws==="use" ? "use" : "sustained",
             sanCost:cyOpt(r.sanCost, 20), restorative:r.restorative===true && cat.restorative===true, singleUse:r.singleUse===true,
             integrating:inFrame ? 0 : base.integrating };
    // Schema 0.42 (Decision 350): what the part gives, kept only when there is something to keep. A catalog row and the NCI keep none.
    const grants = cyGrants(r.grants);
    if (grants.length) row.grants = grants;
    // Schema 0.43 (Decision 353): a single-use part an EM pulse fried, kept only as `true` on a custom single-use row.
    if (row.singleUse && r.spent===true) row.spent = true;
    return marks(row);
  }
  // The whole list: `mint` makes a row id when one is missing or taken. migrate() gives it a random one; a reader gives
  // a stable one from the row's place, so reading never changes what it reads.
  function cyNormList(raw, mint){
    const list = Array.isArray(raw) ? raw : [];
    const frames = new Set(list.filter(r=>isPlainObj(r) && typeof r.rid==="string" && CY_RID.test(r.rid) && cyKind(r)==="frame").map(r=>r.rid));
    const out = [], used = new Set();
    list.forEach((r, i)=>{
      const row = cyRow(r, frames);
      if (!row) return;
      if (!row.rid || used.has(row.rid)){ let n = 0, rid; do rid = mint(i, n++); while (used.has(rid)); row.rid = rid; }
      used.add(row.rid);
      out.push(row);
    });
    // A Frame whose duplicate id was reissued above no longer holds a Mod that named it by the old one, which is the same
    // as a Mod naming no Frame: kept, "not in a Frame".
    const kept = new Set(out.filter(r=>cyKind(r)==="frame").map(r=>r.rid));
    for (const r of out) if (r.frame && !kept.has(r.frame)){ if (r.custom===true) r.frame = null; else delete r.frame; }
    return out;
  }
  const cyMintRandom = () => `CY-${randomChars(8)}`;
  const cyMintStable = (i, n) => `CY-${String(i).padStart(4, "0")}${String(n).padStart(4, "0")}`.slice(0, 11);
  // The gate for `trackers.chrome` (migrate()): what is kept is exactly what chromeStored and chromeExtras would read, and it is
  // exactly six keys: CH3's three, then `aux`, `auxTH` and `emsSpent` (schema 0.43; 0.49 moved the timers to trackers.timers).
  function chromeMigrate(raw, rows){
    const src = isPlainObj(raw) ? raw : {};
    rows = rows.map(cyResolve);
    const can = r => cyKnown(r) && r.category!=="nci" && r.energy>0 && !r.singleUse;
    const sus = new Set(rows.filter(r=>can(r) && r.draws==="sustained").map(r=>r.rid)), per = new Set(rows.filter(r=>can(r) && r.draws==="use").map(r=>r.rid));
    const list = a => [...new Set((Array.isArray(a) ? a : []).filter(x=>typeof x==="string" && sus.has(x)))];
    const on = list(src.on);
    let billed = list(src.billed);
    const uses = {};
    if (isPlainObj(src.uses)) for (const k of Object.keys(src.uses)) if (per.has(k)){ const n = chromeUseCount(src.uses[k]); if (n) uses[k] = n; }
    if (billed.length || Object.keys(uses).length) billed = [...new Set([...billed, ...on])];
    return { on, billed, uses, ...chromeExtras(src) };
  }
  // A whole number, from 0 up to `max`: a number (floored) or a string of digits; anything else (text, null, true, NaN) is 0.
  function chromeCount(v, max){
    const n = typeof v==="number" ? v : typeof v==="string" && /^\d+$/.test(v.trim()) ? Number(v) : NaN;
    return Number.isFinite(n) && n>=0 ? Math.min(max, Math.floor(n)) : 0;
  }
  const CHROME_TIMERS_MAX = 12, CHROME_ROUNDS_MAX = 10, CHROME_AUXTH_MAX = 99, CHROME_EMS_MAX = 9;
  // One stored timer as it may be kept, or null: `from` names a System Failure row, `rounds` is a whole number from 1 to 10, `rid` and
  // `rids` name this character's own rows, `location` is a body location (with its `side` only where it has sides), `cond` is exactly true.
  // Any other key is dropped. A timer whose `rid` is a stranger's, or whose `rids` named parts and none are left, is dropped: it names a part that's gone.
  function chromeTimer(raw, own){
    if (!isPlainObj(raw)) return null;
    const rows = (cyRules().systemFailure || {}).rows;
    if (!Array.isArray(rows) || !rows.some(r=>isPlainObj(r) && r.id===raw.from)) return null;
    const rounds = raw.rounds;
    if (typeof rounds!=="number" || !Number.isInteger(rounds) || rounds<1 || rounds>CHROME_ROUNDS_MAX) return null;
    const t = { from:raw.from, rounds };
    if (raw.rid!==undefined){ if (typeof raw.rid!=="string" || !own.has(raw.rid)) return null; t.rid = raw.rid; }
    if (raw.rids!==undefined){
      const named = Array.isArray(raw.rids) ? raw.rids.filter(x=>typeof x==="string") : [], kept = [...new Set(named.filter(x=>own.has(x)))];
      if (named.length && !kept.length) return null;
      t.rids = kept;
    }
    if (raw.location!==undefined){
      const loc = cyLocation(raw.location);
      if (!loc) return null;
      t.location = loc.id;
      if (loc.sided===true && (raw.side==="left" || raw.side==="right")) t.side = raw.side;
    }
    if (raw.cond===true) t.cond = true;
    return t;
  }
  // The three keys schema 0.43 adds, and `trauma` (0.45, Decision 356), kept only while it holds something: ids from the data, once each,
  // in data order. Total: any input comes out in range.
  function chromeExtras(src){
    const t = isPlainObj(src) ? src : {};
    const aux = t.aux===true;
    const out = { aux, auxTH:aux ? chromeCount(t.auxTH, CHROME_AUXTH_MAX) : 0, emsSpent:chromeCount(t.emsSpent, CHROME_EMS_MAX) };
    const trauma = rejectionCauses().filter(c=>Array.isArray(t.trauma) && t.trauma.includes(c.id)).map(c=>c.id);
    if (trauma.length) out.trauma = trauma;
    return out;
  }
  // What a reader sees: the list as it would be stored, in order.
  // What a reader sees: the list as it would be stored, in order, each row resolved. The writers work on cyNormList's stored shape.
  const cyRows = ch => cyNormList(isPlainObj(ch) ? ch.cyberware : null, cyMintStable).map(cyResolve);
  const cyPowered = r => !!r && r.energy>0 && !r.singleUse;
  // ── Chrome costs Sanity (Decisions 354, 355) ──
  // What one stored row takes off Max SAN, before a floor. A catalog row takes what its part's SAN says (a die is the roll typed at install); the NCI takes its
  // class's `sanCost`; a part takes its typed `sanCost` (blank is 0), halved (rounded down, at least 1) when it is restorative, which
  // cyRow keeps only on a category the data marks `restorative`. `free` (a `chromeSanFree` grant held) takes it all away.
  function chargeOf(r, free){
    if (!cyKnown(r)) return { cost:null, charge:0, why:"" };
    let cost = r.category==="nci" ? (nciClassById(r.class) || {}).sanCost : r.sanCost;
    cost = goodNum(cost) && cost>0 ? Math.floor(cost) : 0;
    const half = r.category!=="nci" && r.restorative===true && cost>0, base = half ? Math.max(1, Math.floor(cost/2)) : cost;
    if (free && base>0) return { cost, charge:0, why:"free" };
    return { cost, charge:base, why:half ? "restorative" : "" };
  }
  // A whole number from 0 to the breaker cap, read the way migrate() reads it: a number (floored) or a string of digits.
  const SAN_BOUGHT_MAX = 95;
  function sanBoughtRead(v){
    const n = typeof v==="number" ? v : typeof v==="string" && /^\s*\d+\s*$/.test(v) ? parseInt(v, 10) : NaN;
    return Number.isFinite(n) && n>0 ? Math.min(SAN_BOUGHT_MAX, Math.floor(n)) : 0;
  }
  const CHROME_SAN_EMPTY = () => ({ take:0, charged:0, bought:0, back:0, cut:0, room:0, free:"", rows:[] });
  const chromeFreeName = ch => { const g = traitGrants(ch, "chromeSanFree")[0]; return g ? g.name : ""; };
  // Decision 356: the name of the trait that gives chrome no Maintenance and no Rejection (Cyber Psion), or "".
  const chromeUpkeepFreeName = ch => { const g = traitGrants(ch, "chromeUpkeepFree")[0]; return g ? g.name : ""; };
  // What chrome takes off Max SAN, and what IP bought back (Decisions 354, 355). Total: any character, and null, reads the empty shape.
  function chromeSan(ch){
    try {
      if (!isPlainObj(ch)) return CHROME_SAN_EMPTY();
      const list = cyRows(ch), bought = sanBoughtRead(isPlainObj(ch.progression) ? ch.progression.sanBought : 0);
      if (!list.length && !bought) return CHROME_SAN_EMPTY();
      const free = chromeFreeName(ch);
      const rows = list.map(r=>{ const c = chargeOf(r, !!free); return { rid:r.rid, name:cyKnown(r) ? cyRowName(r) : r.id, cost:c.cost, charge:c.charge, why:c.why }; });
      const take = rows.reduce((n, r)=>n + r.charge, 0);
      // `pre` is Max SAN after a trait's cut: derived() reads the same one, so they can't disagree. The cut stops at the row's modFloor.
      const row = D().derived.find(d=>d.id==="SAN"), pre = derivedCore(ch).SAN;
      const lowest = row && typeof row.modFloor==="number" ? row.modFloor : 0;
      const charged = typeof pre==="number" ? Math.min(take, Math.max(0, pre - lowest)) : 0;
      const back = Math.min(bought, charged);
      return { take, charged, bought, back, cut:charged - back, room:Math.max(0, charged - bought), free, rows };
    } catch (e) { return CHROME_SAN_EMPTY(); }
  }
  // Current SAN stays where it was unless it is now over the new maximum (0470, Decision 354): one line, after a write that succeeded,
  // through the one writer. `before` is current SAN taken before the write.
  function chromeHold(ch, before){
    if (!isPlainObj(ch.trackers)) ch.trackers = {};
    const max = sanState(ch).max;
    setSanLost(ch, max - Math.min(max, before));
  }
  // The NCI: what it gives, from 0470's table, halved (rounded up) while it integrates. `off` says a body that doesn't take
  // an NCI has one on file (a file's, or a trait taken after): it plays as absent and says why.
  function nci(ch){
    try {
      const r = cyRows(ch).find(x=>x.category==="nci");
      if (!r) return null;
      const ca = chromeAllowed(ch);
      if (ca.level!=="all") return { off:true, rid:r.rid, why:ca.why, charge:chargeOf(r, !!chromeFreeName(ch)).charge, rejected:r.rejected===true && !chromeUpkeepFreeName(ch) };
      const cls = nciClassById(r.class), half = r.integrating>0, h = n => half ? Math.ceil(n/2) : n;
      // A class the rules don't list plays as absent: no tracker, no powered parts (the card names it and keeps Change class and Remove).
      if (!cls) return { off:true, missing:true, rid:r.rid, id:r.class, name:r.class || "NCI", why:"" };
      const c = cls;
      return { rid:r.rid, id:c.id, name:c.name, models:c.models, ems:h(c.ems), aux:h(c.aux), firewall:h(c.firewall), nsb:h(c.nsb),
               sanCost:c.sanCost, charge:chargeOf(r, !!chromeFreeName(ch)).charge, cost:c.cost, integrating:r.integrating, half, issued:r.issued, price:r.price, shop:r.shop, notes:r.notes,
               rejected:r.rejected===true && !chromeUpkeepFreeName(ch), postOp:r.postOp===true && !chromeUpkeepFreeName(ch) };
    } catch (e) { return null; }
  }
  const nciWorks = ch => { const n = nci(ch); return !!n && n.off!==true; };
  function cyberware(ch){
    const empty = { allowed:{ level:"all", why:"" }, nci:null, rows:[], byLocation:[], extraNci:[] };
    try {
      if (!isPlainObj(ch)) return empty;
      const list = cyRows(ch), allowed = chromeAllowed(ch), n = nci(ch), works = !!n && n.off!==true, offline = chromeOffline(ch, list);
      const frame = rid => list.find(r=>r.category==="frame" && r.rid===rid) || null, free = !!chromeFreeName(ch), upkeepFree = !!chromeUpkeepFreeName(ch);
      const rows = list.filter(r=>r.category!=="nci").map(r=>{
        if (r.missing===true) return { rid:r.rid, id:r.id, name:r.id, category:"", categoryName:"", location:null, locationName:"", side:null, frame:null, frameName:"",
          energy:0, draws:"sustained", powered:false, sanCost:null, charge:0, chargeWhy:"", restorative:false, singleUse:false, price:null, shop:null,
          integrating:0, issued:false, notes:r.notes, missing:true, grants:[], grantText:[], spent:false, offline:null, rejected:false, postOp:false };
        const cat = cyCategory(r.category), f = r.frame ? frame(r.frame) : null, loc = cyLocation(f ? f.location : r.location);
        const powered = cyPowered(r), side = f ? f.side : r.side, chg = chargeOf(r, free);
        const out = { rid:r.rid, name:r.name, category:r.category, categoryName:cat.name, location:loc ? loc.id : null, locationName:loc ? loc.name : "", side,
          frame:r.frame, frameName:f ? f.name : "", energy:r.energy, draws:r.draws, powered, sanCost:r.sanCost, charge:chg.charge, chargeWhy:chg.why, restorative:r.restorative, singleUse:r.singleUse,
          price:r.price, shop:r.shop, integrating:r.integrating, issued:false, notes:r.notes, grants:r.grants || [],
          spent:r.spent===true, offline:offline.get(r.rid) || null, rejected:r.rejected===true && !upkeepFree, postOp:r.postOp===true && !upkeepFree };
        // Decision 357: a catalog row carries its part's words, and a Mod that sits on the body (no Frame holds it) says so.
        if (r.catalog===true) Object.assign(out, { catalog:true, id:r.id, effect:r.effect, flagged:r.flagged===true, playerNote:r.playerNote, onBody:r.onBody===true });
        out.grantText = cyGrantText(out, out.grants);
        if (powered && !works) out.dead = "Needs an NCI to run.";
        return out;
      });
      const byLocation = [];
      const place = (id, name, row) => { let g = byLocation.find(x=>x.id===id); if (!g){ g = { id, name, rows:[] }; byLocation.push(g); } g.rows.push(row); };
      const inFrameRow = r => (cyCategory(r.category)||{}).inFrame===true && r.onBody!==true;
      const top = rows.filter(r=>!inFrameRow(r));
      for (const l of cyRules().locations||[]) for (const r of top) if (r.location===l.id) place(l.id, l.name, r);
      for (const r of rows){ if (inFrameRow(r) ? !r.frame : !r.location) place("unplaced", "Not in a Frame", r); }
      for (const g of byLocation) for (const r of g.rows) if (cyCategory(r.category) && cyCategory(r.category).holdsMods) r.mods = rows.filter(m=>m.frame===r.rid);
      return { allowed, nci:n, rows, byLocation, extraNci:list.filter(r=>r.category==="nci").slice(1).map(r=>r.rid) };
    } catch (e) { return empty; }
  }
  // A number a part's dialog typed: blank is `dflt`, anything that isn't a whole number in range is refused with its words.
  function cyNum(v, dflt, min, max, label){
    if (v==null || v==="") return { v:dflt };
    const n = wholeNum(v);
    if (n===null || n<min || n>max) return { why:`${label} is a whole number from ${min} to ${max}.` };
    return { v:n };
  }
  // The checks both writers run on a whole row, in the order the order gives them. `rows` is the list without the row
  // being edited. Returns { why } or { row }, the row as it will be stored (the engine sets Integration, never the caller).
  function cyCheck(ch, rows, raw, self){
    const ca = chromeAllowed(ch);
    if (ca.level==="none") return { why:ca.why || "This body doesn't take chrome." };
    const nciRow = raw.category==="nci";
    const cat = nciRow ? null : cyCategory(raw.category);
    if (!nciRow && !cat) return { why:"Choose a category." };
    const price = cyNum(raw.price, null, 0, 999999999, "The price"), shopRaw = raw.shop;
    if (price.why) return price;
    const shop = cyShop(shopRaw);
    if (shop && shopRaw.discount!=null && shopRaw.discount!=="" && cyNum(shopRaw.discount, 0, 0, 100, "The discount").why) return { why:"The discount is a whole number from 0 to 100." };
    const notes = txt(raw.notes);
    if (notes.length>2000) return { why:"Notes can run to 2000 characters." };
    if (nciRow){
      if (ca.level!=="all") return { why:ca.why || "This body doesn't take an NCI." };
      if (rows.some(r=>r.category==="nci" && r.rid!==self)) return { why:"A body takes one NCI." };
      if (!nciClassById(raw.class)) return { why:"Choose a class." };
      return { row:{ rid:raw.rid, custom:true, category:"nci", class:raw.class, price:price.v, shop, integrating:0, issued:raw.issued===true, notes } };
    }
    const name = txt(raw.name).trim();
    if (!name) return { why:"Name the part." };
    if (name.length>80) return { why:"A name can run to 80 characters." };
    const inFrame = cat.inFrame===true;
    let loc = null, side = null;
    if (!inFrame){
      loc = cyLocation(raw.location);
      if (!loc) return { why:"Choose where it goes." };
      if (loc.sided){ if (raw.side!=="left" && raw.side!=="right") return { why:"Choose left or right." }; side = raw.side; }
    }
    const energy = cyNum(raw.energy, 0, 0, 99, "Energy"), san = cyNum(raw.sanCost, null, 0, 20, "SAN cost");
    if (energy.why) return energy;
    if (san.why) return san;
    const draws = raw.draws==="use" ? "use" : "sustained", singleUse = raw.singleUse===true;
    const gives = cyGrantsCheck(raw.grants);
    if (gives.why) return gives;
    const powered = energy.v>0 && !singleUse;
    if (powered){
      if (ca.level==="unpowered") return { why:ca.why || "This body takes mechanical and single-use chrome only." };
      if (!rows.some(r=>r.category==="nci" && r.rid!==self)) return { why:"A powered part needs an NCI. Install one first, or make it single-use." };
    }
    let frame = null;
    if (inFrame){
      frame = typeof raw.frame==="string" ? rows.find(r=>r.category==="frame" && r.rid===raw.frame) : null;
      if (!frame) return { why:"Choose a Frame." };
    }
    return { row:{ rid:raw.rid, custom:true, category:raw.category, name, location:loc ? loc.id : null, side, frame:frame ? frame.rid : null, energy:energy.v, draws,
      sanCost:san.v, restorative:raw.restorative===true, singleUse, price:price.v, shop, integrating:0, issued:false, notes, grants:gives.v } };
  }
  // Integration is the engine's: 0 for a Mod or Feature (CHQ46), an unpowered part of any kind and an issued NCI; else the
  // category's window (the NCI's own) and a chopshop's extra session.
  function cyIntegration(row, issued){
    if (issued) return 0;
    const rules = cyRules(), cat = cyCategory(row.category), shop = row.shop && row.shop.chopshop ? ((rules.chopshop||{}).window||0) : 0;
    const win = row.category==="nci" ? (rules.nciWindow||0) : cat && !cat.inFrame && cyPowered(row) ? cat.window||0 : 0;
    return win>0 ? win + shop : 0;
  }
  // A checked row as it is stored: the normalizer's key order and ranges, so what an install writes is what migrate() would give back.
  const cyStore = (row, rows) => cyRow(row, new Set(rows.filter(r=>cyKind(r)==="frame").map(r=>r.rid)));
  const cyNewRid = rows => { let rid; do rid = cyMintRandom(); while (rows.some(r=>r.rid===rid)); return rid; };
  const cyRowName = r => r.missing===true ? txt(r.id) : r.category==="nci" ? `${(nciClassById(r.class)||{ name:"An" }).name} NCI` : r.name;
  const cyWhere = r => { const l = cyLocation(r.location); return l ? `${r.side ? r.side+" " : ""}${l.name.toLowerCase()}` : ""; };
  function installCyberware(ch, row){
    try {
      if (!isPlainObj(ch) || !isPlainObj(row)) return { ok:false, why:"Nothing to install." };
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom);
      const c = cyCheck(ch, rows.map(cyResolve), { ...row, rid:undefined, issued:false }, null);
      if (!c.row) return { ok:false, why:c.why };
      c.row.rid = cyNewRid(rows);
      c.row.integrating = cyIntegration(c.row, false);
      if (c.row.shop && c.row.shop.chopshop===true) c.row.postOp = true;   // Decision 356: its first Maintenance check is at -2
      const stored = cyStore(c.row, rows), before = sanState(ch).current;
      rows.push(stored);
      chromeHold(ch, before);   // Decision 354: the part's cost lowers the maximum, current SAN stays unless it's over it
      if (stored.postOp===true) chromeTrauma(ch, "chopshop");
      return { ok:true, rid:stored.rid, name:cyRowName(stored), where:cyWhere(stored) };
    } catch (e) { return { ok:false, why:"That part couldn't be installed." }; }
  }
  // The fields a player may change. Category and Frame can't (remove it and install another); on the NCI, `class` can.
  const CY_EDITABLE = ["name", "location", "side", "energy", "draws", "sanCost", "restorative", "singleUse", "price", "shop", "notes", "class", "grants"];
  function editCyberware(ch, rid, patch){
    try {
      if (!isPlainObj(ch) || !isPlainObj(patch)) return { ok:false, why:"Nothing to change." };
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), at = rows.findIndex(r=>r.rid===rid), old = rows[at];
      if (!old) return { ok:false, why:"That part isn't installed." };
      if (!cyKnown(old)) return editCatalogRow(ch, rows, at, patch);
      const merged = { ...old };
      for (const k of CY_EDITABLE) if (Object.prototype.hasOwnProperty.call(patch, k)) merged[k] = patch[k];
      const c = cyCheck(ch, rows.map(cyResolve), merged, old.rid);
      if (!c.row) return { ok:false, why:c.why };
      if (old.category==="frame"){
        const clash = cyMoveClash(rows.map(cyResolve), old.rid, c.row.location, c.row.side);
        if (clash) return { ok:false, why:clash };
      }
      c.row.rid = old.rid;
      c.row.integrating = old.integrating; c.row.issued = false;
      if (old.rejected===true) c.row.rejected = true;   // Decision 356: Maintenance and the Downtime question set these, never an edit
      if (old.spent===true) c.row.spent = true;         // Fried stays Fried through an edit (Decisions 353, 356)
      if (old.postOp===true) c.row.postOp = true;       // cyRow drops it again if the edit took chopshop off
      if (old.category==="nci"){
        if (c.row.class!==old.class){ c.row.integrating = cyIntegration(c.row, false); }
        else { c.row.issued = old.issued; }
      } else if (old.category==="frame"){ c.row.frame = null; }
      else c.row.frame = old.frame;
      if ((cyCategory(old.category)||{}).inFrame) c.row.integrating = 0;
      const was = old.category==="nci" ? nciClassById(old.class) : null;
      const stored = cyStore(c.row, rows), before = sanState(ch).current;
      rows[at] = stored;
      // Decisions 351, 353: a different class is a different NCI, so Aux, its TH and spent EMS start over.
      if (old.category==="nci" && stored.class!==old.class && isPlainObj(ch.trackers)) chromeSet(ch, { aux:false, auxTH:0, emsSpent:0 });
      chromeHold(ch, before);   // Decision 354, CHQ83: a cost, a restorative tick or a class changes the maximum; current SAN stays
      return { ok:true, name:cyRowName(stored), changedClass:old.category==="nci" && stored.class!==old.class, from:was ? was.name : "" };
    } catch (e) { return { ok:false, why:"That part couldn't be changed." }; }
  }
  // A Frame takes its Mods and Features with it, in the same change (CHQ30). The NCI may come out with powered parts
  // still in: they stay and read "Needs an NCI to run" (CHQ50).
  function removeCyberware(ch, rid){
    try {
      if (!isPlainObj(ch)) return { ok:false, why:"That part isn't installed." };
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), view = rows.map(cyResolve), r = view.find(x=>x.rid===rid);
      if (!r) return { ok:false, why:"That part isn't installed." };
      const gone = new Set([r.rid]);
      if (r.category==="frame") for (const m of view) if (m.frame===r.rid) gone.add(m.rid);
      const before = sanState(ch).current;
      const removed = view.filter(x=>gone.has(x.rid)).sort((a, b)=>(a.rid===r.rid ? 0 : 1) - (b.rid===r.rid ? 0 : 1)).map(cyRowName);
      ch.cyberware = rows.filter(x=>!gone.has(x.rid));
      // Decisions 351, 353: with the NCI gone there is no Aux to be on and no EMS to have spent.
      if (r.category==="nci" && isPlainObj(ch.trackers)) chromeSet(ch, { aux:false, auxTH:0, emsSpent:0 });
      chromeHold(ch, before);   // Decision 354: the ceiling comes back, current SAN doesn't (0470, Removal)
      return { ok:true, removed };
    } catch (e) { return { ok:false, why:"That part couldn't be removed." }; }
  }
  // What a specialization issues (the Enforcer's Interpreter): data's `issues`, read here and never by an id. Listed while the
  // body has no NCI and may take one.
  function issuedCyberware(ch){
    try {
      if (!isPlainObj(ch) || chromeAllowed(ch).level!=="all" || cyRows(ch).some(r=>r.category==="nci")) return [];
      const out = [];
      for (const o of specializationChosen(ch)) for (const i of Array.isArray(o.issues) ? o.issues : []){
        const cls = isPlainObj(i) && i.category==="nci" ? nciClassById(i.class) : null;
        if (cls && !out.some(x=>x.category==="nci")) out.push({ category:"nci", class:cls.id, name:`${cls.name} NCI` });
      }
      return out;
    } catch (e) { return []; }
  }
  // Installed already integrated, marked issued, no price paid.
  function installIssued(ch){
    try {
      const installed = [], before = sanState(ch).current;
      for (const i of issuedCyberware(ch)){
        const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom);
        const c = cyCheck(ch, rows.map(cyResolve), { category:i.category, class:i.class, issued:true }, null);
        if (!c.row) continue;
        c.row.rid = cyNewRid(rows); c.row.integrating = 0; c.row.issued = true;
        rows.push(cyStore(c.row, rows)); installed.push(i.name);
      }
      if (installed.length) chromeHold(ch, before);   // Decision 354, CHQ14: the Interpreter's NCI costs its class's SAN
      return { ok:true, installed };
    } catch (e) { return { ok:false, installed:[], why:"That couldn't be installed." }; }
  }


  // ── Installing from the Body Shop (Decision 357) ──
  // A catalog Frame an in-Frame part may go in: a catalog Frame by the part's `fits`, a custom Frame by location (CHQ103).
  function cyFrameTakes(part, frame){
    const fits = (Array.isArray(part.fits) ? part.fits : []).filter(x=>typeof x==="string");
    if (frame.catalog===true) return fits.includes(frame.id);
    return fits.some(id=>{ const f = cyPart(id); return !!f && f.location===frame.location; });
  }
  const cyFrameName = r => `${r.name}${r.side ? ` (${r.side})` : ""}`;
  // ── One of each part to a place (Decision 365) ──
  // The place a location counts as: an arm and its hand are one, as are a leg and its foot (`partOf` in the data).
  const cyPlaceOf = id => { const l = cyLocation(id); return l ? (cyLocation(l.partOf) || l) : null; };
  const cySpotKey = (location, side) => { const l = cyPlaceOf(location); return l ? `${l.id}|${l.sided===true && side ? side : ""}` : ""; };
  // Where a resolved row sits: its Frame's place if it has one, else its own. "" for a row that sits nowhere. The one reader of a place.
  function cySpot(row, frames){
    const at = row.frame ? frames.get(row.frame) || row : row;
    return cySpotKey(at.location, at.side);
  }
  const cySpotName = (location, side) => { const l = cyPlaceOf(location); return l ? `${side ? side+" " : ""}${l.name.toLowerCase()}` : ""; };
  const cyFrameMap = rows => new Map(rows.filter(r=>r.category==="frame").map(r=>[r.rid, r]));
  const cyMaxOf = part => Number.isInteger(part.max) && part.max>0 ? part.max : 1;
  // How many copies of a catalog part sit in one place. A custom part isn't counted.
  const cyCopies = (rows, frames, id, key) => rows.filter(r=>r.catalog===true && r.id===id && cySpot(r, frames)===key).length;
  const cyFull = max => max>1 ? `You can install ${max} of these.` : "You already have one. A body takes one.";
  // Moving a Frame carries its Mods: why they can't go to `location`/`side`, or "". `rows` is the list, resolved. A move that
  // stays in one place is never refused, nor is one to a place with no copy, so a Frame loaded with two of one Mod can still move.
  function cyMoveClash(rows, frameRid, location, side){
    const frames = cyFrameMap(rows), frame = frames.get(frameRid), to = cySpotKey(location, side);
    if (!frame || !to || cySpotKey(frame.location, frame.side)===to) return "";
    const moving = rows.filter(r=>r.frame===frameRid && r.catalog===true), stay = rows.filter(r=>r.frame!==frameRid && r.rid!==frameRid);
    for (const m of moving){
      const part = cyPartOf({ id:m.id });
      const there = part ? cyCopies(stay, frames, m.id, to) : 0;
      if (there && there + moving.filter(x=>x.id===m.id).length > cyMaxOf(part))
        return `${m.name} is already in your ${cySpotName(location, side)}. Take one out first.`;
    }
    return "";
  }
  const cyOrList = a => a.length<2 ? a.join("") : a.slice(0, -1).join(", ") + (a.length>2 ? "," : "") + " or " + a[a.length-1];
  // What the body and the list say about a part before anything is chosen: the Frames that can hold it, the sides open to it, whether
  // it asks a side, a roll, a restorative tick, and `why` (set only when nothing can take it): chrome not allowed, no NCI for a powered
  // part, no place left (Decision 365). `taken` and `takenSides` say why a Frame or side that isn't offered is closed. `self` is the row
  // being edited: it is left out of every count, and its own Frame and side are always offered.
  function catalogFits(ch, id, self){
    const none = why => ({ frames:[], sided:false, sides:[], taken:{}, takenSides:{}, sanDie:"", restorative:false, why });
    try {
      const part = cyPartOf({ id });
      if (!part || !isPlainObj(ch)) return none("That part isn't in the Body Shop.");
      const ca = chromeAllowed(ch), cat = cyCategory(part.category), all = cyRows(ch), view = all.filter(r=>r.rid!==self);
      const own = self ? all.find(r=>r.rid===self) : null;
      if (ca.level==="none") return none(ca.why || "This body doesn't take chrome.");
      const energy = cyInt(part.energy, 0, 99);
      if (energy>0 && part.singleUse!==true){
        if (ca.level==="unpowered") return none(ca.why || "This body takes mechanical and single-use chrome only.");
        if (!view.some(r=>r.category==="nci")) return none("A powered part needs an NCI. Install one first.");
      }
      const max = cyMaxOf(part), frameMap = cyFrameMap(all), fits = cyHasFits(part), loc = cyLocation(part.location);
      const out = { frames:[], sided:!fits && !!loc && loc.sided===true, sides:[], taken:{}, takenSides:{},
        sanDie:cyDie(part.san) ? part.san : "", restorative:cat.restorative===true };
      const full = key => cyCopies(view, frameMap, part.id, key)>=max;
      const inPlace = (location, side) => `There's already one in your ${cySpotName(location, side)}.`;
      if (fits){
        const takes = view.filter(r=>r.category==="frame" && cyFrameTakes(part, r));
        if (!takes.length){
          const names = (part.fits || []).map(f=>(cyPart(f) || {}).name).filter(Boolean);
          return none(`It goes in a Frame: ${cyOrList(names)}. Install one first.`);
        }
        for (const r of takes){
          if ((own && own.frame===r.rid) || !full(cySpot(r, frameMap))) out.frames.push({ rid:r.rid, name:cyFrameName(r) });
          else out.taken[r.rid] = inPlace(r.location, r.side);
        }
        if (!out.frames.length) return none("Every Frame it fits already has one.");
      } else if (out.sided){
        for (const side of ["left", "right"]){
          if ((own && own.side===side) || !full(cySpotKey(loc.id, side))) out.sides.push(side);
          else out.takenSides[side] = inPlace(loc.id, side);
        }
        if (!out.sides.length) return none(max>1 ? cyFull(max) : "You already have one on each side.");
      } else if (!own && loc && full(cySpotKey(loc.id, null))) return none(cyFull(max));
      return out;
    } catch (e) { return none("That part couldn't be installed."); }
  }
  // The choices a catalog part leaves open, checked: { why } or { raw }, the keys as they are stored. Total.
  function cyCatalogChoices(part, fit, c){
    const raw = {};
    if (cyHasFits(part)){
      const f = typeof c.frame==="string" ? fit.frames.find(x=>x.rid===c.frame) : null;
      if (!f) return { why:(typeof c.frame==="string" && Object.prototype.hasOwnProperty.call(fit.taken, c.frame) && fit.taken[c.frame]) || "Choose a Frame." };
      raw.frame = f.rid;
    }
    if (fit.sided){
      if (c.side!=="left" && c.side!=="right") return { why:"Choose left or right." };
      if (!fit.sides.includes(c.side)) return { why:fit.takenSides[c.side] };
      raw.side = c.side;
    }
    if (fit.sanDie){
      const n = cyNum(c.sanCost, null, 1, cyDie(part.san), `Rolled SAN (${fit.sanDie})`);
      if (n.why) return n;
      if (n.v===null) return { why:`Roll ${fit.sanDie} and type what came up.` };
      raw.sanCost = n.v;
    }
    if (fit.restorative && c.restorative===true) raw.restorative = true;
    const shop = cyShop(c.shop);
    if (shop && c.shop.discount!=null && c.shop.discount!=="" && cyNum(c.shop.discount, 0, 0, 100, "The discount").why) return { why:"The discount is a whole number from 0 to 100." };
    if (shop) raw.shop = shop;
    const notes = txt(c.notes);
    if (notes.length>2000) return { why:"Notes can run to 2000 characters." };
    raw.notes = notes;
    return { raw };
  }
  // Install a part from the catalog: its id and the choices, stored; its SAN held; its price paid when `opts.buy`, less a chopshop's
  // typed discount, rounded down. One call, so the caller's commit is one Undo.
  function installCatalog(ch, id, choices, opts){
    try {
      if (!isPlainObj(ch)) return { ok:false, why:"Nothing to install." };
      const part = cyPartOf({ id });
      if (!part) return { ok:false, why:"Choose a part from the list first." };
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom);
      const fit = catalogFits(ch, id);
      if (fit.why) return { ok:false, why:fit.why };
      const c = cyCatalogChoices(part, fit, isPlainObj(choices) ? choices : {});
      if (!c.raw) return { ok:false, why:c.why };
      const shop = c.raw.shop || null, buy = !!(opts && opts.buy), price = goodNum(part.cost) && part.cost>=0 ? Math.floor(part.cost) : null;
      const paid = buy && price!==null ? Math.floor(price * (100 - (shop && shop.chopshop===true ? shop.discount : 0)) / 100) : 0;
      if (buy){
        if (price===null) return { ok:false, why:`${txt(part.name)} has no price. Add it instead.` };
        const cr = isPlainObj(ch.trackers) && isPlainObj(ch.trackers.credits) ? ch.trackers.credits : null, have = cr ? Number(cr.current)||0 : 0;
        if (!cr || paid>have) return { ok:false, why:`${txt(part.name)} costs ${paid}${creditSymbol()}. You have ${have}${creditSymbol()}.` };
      }
      const row = cyStore({ ...c.raw, rid:cyNewRid(rows), id:part.id, integrating:0, ...(shop && shop.chopshop===true ? { postOp:true } : {}) }, rows);
      row.integrating = cyIntegration(cyResolve(row), false);
      const before = sanState(ch).current, res = cyResolve(row);
      rows.push(row);
      chromeHold(ch, before);   // Decision 354: the part's cost lowers the maximum, current SAN stays unless it's over it
      if (row.postOp===true) chromeTrauma(ch, "chopshop");
      if (paid>0) addCredits(ch, -paid, `Bought ${res.name}`);
      const frame = res.frame ? cyResolve(rows.find(r=>r.rid===res.frame)) : null;
      return { ok:true, rid:row.rid, name:res.name, where:frame ? `in the ${cyFrameName(frame)}` : cyWhere(res), paid };
    } catch (e) { return { ok:false, why:"That part couldn't be installed." }; }
  }
  // A catalog row's edit: the install's choices only (side, Frame, rolled SAN, restorative, shop, notes). The part's numbers are the catalog's;
  // to change them, remove it and Add your own. The marks (Rejection, Fried, first check) ride through (Decisions 353, 356).
  function editCatalogRow(ch, rows, at, patch){
    const old = rows[at], part = cyPartOf(old);
    if (!part) return { ok:false, why:"That part isn't installed." };
    const fit = catalogFits(ch, old.id, old.rid);
    if (fit.why) return { ok:false, why:fit.why };
    const merged = {};
    for (const k of ["side", "frame", "sanCost", "restorative", "shop", "notes"]) merged[k] = Object.prototype.hasOwnProperty.call(patch, k) ? patch[k] : old[k];
    const c = cyCatalogChoices(part, fit, merged);
    if (!c.raw) return { ok:false, why:c.why };
    if (part.category==="frame"){
      const loc = cyLocation(part.location), clash = loc ? cyMoveClash(rows.map(cyResolve), old.rid, loc.id, c.raw.side || null) : "";
      if (clash) return { ok:false, why:clash };
    }
    const next = { rid:old.rid, id:old.id, integrating:old.integrating, ...c.raw };
    for (const k of ["issued", "spent", "rejected", "postOp"]) if (old[k]===true) next[k] = true;
    const stored = cyStore(next, rows), before = sanState(ch).current;
    rows[at] = stored;
    chromeHold(ch, before);   // a rolled SAN or a restorative tick changes the maximum; current SAN stays
    return { ok:true, name:txt(part.name), changedClass:false, from:"" };
  }
  // The parts of the Body Shop, for the browser: each with where it sits and what it is. The numbers come from the data; nothing here is stored.
  function cyberwareCatalog(){
    try {
      const groups = Array.isArray(cyRules().catalogGroups) ? cyRules().catalogGroups.filter(isPlainObj) : [];
      return cyCatalog().filter(p=>cyPartOf(p) && typeof p.id==="string").map(p=>{
        const cat = cyCategory(p.category), loc = cyLocation(p.location), g = groups.find(x=>Array.isArray(x.locations) && x.locations.includes(p.location));
        return { id:p.id, name:txt(p.name), category:p.category, categoryName:cat.name, location:p.location, locationName:loc ? loc.name : "", group:g ? g.id : "", groupName:g ? txt(g.name) : "" };
      });
    } catch (e) { return []; }
  }
  const cySanText = p => cyDie(p.san) ? p.san : goodNum(p.san) ? String(cyInt(p.san, 0, 99)) : "";
  // The browser's line for one part, as catalogLine gives the other kinds: price, Energy, SAN, Effect, and `buy` / `add` ({ ok, why }).
  function cyberwareLine(ch, id){
    const part = cyPartOf({ id });
    if (!part) return null;
    const cat = cyCategory(part.category), loc = cyLocation(part.location), fit = isPlainObj(ch) ? catalogFits(ch, id) : { why:"" };
    const price = goodNum(part.cost) && part.cost>=0 ? Math.floor(part.cost) : null, have = isPlainObj(ch) && isPlainObj(ch.trackers) && isPlainObj(ch.trackers.credits) ? Number(ch.trackers.credits.current)||0 : 0;
    const cr = creditSymbol();
    const add = fit.why ? { ok:false, why:fit.why } : { ok:true };
    const buy = fit.why ? { ok:false, why:fit.why } : price===null ? { ok:false, why:"No price. Add it instead." }
              : price>have ? { ok:false, why:`Costs ${price.toLocaleString("en-US")}${cr}. You have ${have.toLocaleString("en-US")}${cr}.` } : { ok:true };
    const energy = cyInt(part.energy, 0, 99), fits = cyHasFits(part);
    return { id:part.id, name:txt(part.name), kind:"cyberware", category:part.category, categoryName:cat.name, location:part.location, locationName:loc ? loc.name : "",
      price, energy, draws:part.draws==="use" ? "use" : "sustained", san:cySanText(part), effect:txt(part.effect), flagged:part.flagged===true, playerNote:part.flagged===true ? txt(part.playerNote) : "",
      goesIn:fits ? cyOrList(part.fits.map(f=>(cyPart(f) || {}).name).filter(Boolean)) : "", max:Number.isInteger(part.max) && part.max>0 ? part.max : 0,
      tags:[], features:[], availability:null, flavorLine:null, add, buy };
  }
  // ── A chrome weapon on Main (Decision 358) ──
  // One line a working part with an `attack`, built the way a catalog weapon's is (weaponDefLine), or, with a natural `kind`, the way a natural
  // line's is (naturalSkill and weaponDamage). A part that's off keeps its line: it's used, and the Chrome panel bills the use. An offline, Fried,
  // missing or dead part gives none. Ranged chrome names no Skill unless the data does, so it has no attack total.
  function chromeAttacks(ch){
    try {
      if (!isPlainObj(ch) || !Array.isArray(ch.cyberware) || !ch.cyberware.length || chromeAllowed(ch).level==="none") return [];
      const out = [];
      for (const r of cyberware(ch).rows){
        const part = r.catalog===true && !r.missing && !r.offline && !r.dead && r.spent!==true ? cyPart(r.id) : null, a = part && isPlainObj(part.attack) ? part.attack : null;
        if (!a) continue;
        const kind = naturalKind(a.kind), where = [r.side, r.locationName ? r.locationName.toLowerCase() : ""].filter(Boolean).join(" ");
        const base = { source:"chrome", rid:r.rid, partId:r.id, name:r.name, kind, from:`Chrome · ${where || "body"}`,
          energy:r.energy, draws:r.draws, powered:r.powered,
          energyText:r.powered ? `${r.energy} Energy a ${r.draws==="use" ? (a.range || a.rof ? "shot" : "strike") : "round"}` : "",
          useNote:r.powered && r.draws==="use" ? "Use it on the Chrome panel" : "", playerNote:r.playerNote || "", effect:r.effect, off:false, offText:"", rank:null, bonuses:[], conditional:[] };
        if (kind){
          const d = weaponDamage(ch, a.damage), sk = naturalSkill(ch, undefined, kind);
          out.push({ ...base, skill:sk ? sk.def.name : "", skillId:sk ? sk.def.id : null, attack:sk ? sk.checkBonus : null, damage:d.value, damageFormula:d.formula,
            damageType:txt(a.damageType) || null, tags:(Array.isArray(a.tags) ? a.tags : []).filter(t=>typeof t==="string"),
            extra:[typeof a.acc==="number" && a.acc ? `ACC ${a.acc>0 ? "+" : "−"}${Math.abs(a.acc)}` : "", a.reach ? `Reach ${txt(a.reach)}` : ""].filter(Boolean), acc:typeof a.acc==="number" ? a.acc : null });
        } else {
          const def = { id:part.id, name:r.name, skill:a.skill, damage:a.damage, damageType:a.damageType, acc:a.acc, range:a.range, rof:a.rof, capacity:a.capacity, reach:a.reach,
            radius:a.radius, tags:Array.isArray(a.tags) ? a.tags : [] };
          const l = weaponDefLine(ch, def);
          out.push({ ...base, skill:l.skill ? l.skill.name : "", skillId:l.skill ? l.skill.id : null, attack:l.attack, acc:l.acc, damage:l.damage, damageFormula:l.damageFormula,
            damageType:l.damageType, tags:l.tags, extra:[], reach:l.reach, range:l.range, rof:l.rof, capacity:l.capacity, radius:l.radius });
        }
      }
      return out;
    } catch (e) { return []; }
  }

  // ── Running chrome (Decisions 349, 350, 351, 352, 353) ──
  // `trackers.chrome` is { on, billed, uses } and `chromeRun` is its one reader. A powered part is switched on (sustained) or
  // used (per use); Turn Reset is the round's end and bills them (Decisions 225, 266), so nothing here writes TOL
  // but `applyReset`, through `gainExhaustion`. The free window (a part carried from last round switches off at no cost)
  // is read from what is stored: open while `billed` and `uses` are both empty. The first switch-on or Use closes it by putting every
  // `on` part into `billed`, and a switch-off never takes a part out of `billed`. There is no flag for it.
  const CHROME_USES_MAX = 99;
  // One reader for a stored use count, for the gate and the reader both: a number or a digit string, finite and at least 1, floored and capped; anything else (0, negatives, null, booleans, text) is dropped.
  function chromeUseCount(v){ const n = typeof v==="number" ? v : typeof v==="string" && /^\d+$/.test(v.trim()) ? Number(v) : NaN; return Number.isFinite(n) && n>=1 ? Math.min(CHROME_USES_MAX, Math.floor(n)) : 0; }
  const chromeLocked = ch => isPlainObj(ch) && isPlainObj(ch.creation) && ch.creation.locked===true;
  // The powered parts that can run: a working NCI, and a part that draws Energy, isn't marked `dead` and isn't a catalog row.
  function chromeParts(ch){
    try {
      if (!isPlainObj(ch) || !nciWorks(ch)) return [];
      return cyberware(ch).rows.filter(r=>r.powered && !r.dead && !r.missing);
    } catch (e) { return []; }
  }
  // What is stored, read tolerantly: rids that name a part that can run, `on` and `billed` for a sustained part, `uses` for a per-use one.
  function chromeStored(ch, parts){
    const t = isPlainObj(ch) && isPlainObj(ch.trackers) && isPlainObj(ch.trackers.chrome) ? ch.trackers.chrome : {};
    const sus = new Set(parts.filter(p=>p.draws==="sustained").map(p=>p.rid)), per = new Set(parts.filter(p=>p.draws==="use").map(p=>p.rid));
    const list = a => [...new Set((Array.isArray(a) ? a : []).filter(x=>typeof x==="string" && sus.has(x)))];
    const uses = {};
    if (isPlainObj(t.uses)) for (const k of Object.keys(t.uses)) if (per.has(k)){ const n = chromeUseCount(t.uses[k]); if (n) uses[k] = n; }
    return { on:list(t.on), billed:list(t.billed), uses };
  }
  const chromeCost = p => p.integrating>0 ? p.energy*2 : p.energy;
  // The round's bill as it stands: every part billed or on, at its cost, and every use. Capacity is current TOL, never below 0 (CHQ57),
  // or the NCI's Aux while the character is on it (Decision 351).
  function chromeBillOf(ch, parts, st){
    const capacity = chromeCapacity(ch).capacity, billedSet = new Set([...st.billed, ...st.on]);
    const rows = [];
    for (const p of parts){
      if (p.draws==="sustained" && billedSet.has(p.rid)) rows.push({ rid:p.rid, name:p.name, cost:chromeCost(p), uses:0 });
      else if (p.draws==="use" && st.uses[p.rid]) rows.push({ rid:p.rid, name:p.name, cost:chromeCost(p), uses:st.uses[p.rid] });
    }
    const draw = rows.reduce((a, r)=>a + (r.uses || 1) * r.cost, 0);
    return { draw, capacity, over:Math.max(0, draw - capacity), parts:rows, clears:st.billed.length>0 || Object.keys(st.uses).length>0 };
  }
  const chromeBill = ch => { const parts = chromeParts(ch); return chromeBillOf(ch, parts, chromeStored(ch, parts)); };
  // A data key on a trait, read by its key and never an id (Decision 135): { name, text }, two non-empty strings.
  function chromeReminders(ch){
    try {
      const out = [], from = [archetype(ch), ...specializationChosen(ch)];
      for (const d of from){
        const r = isPlainObj(d) ? d.chromeReminder : null;
        if (isPlainObj(r) && typeof r.name==="string" && r.name.trim() && typeof r.text==="string" && r.text.trim() && !out.some(x=>x.name===r.name)) out.push({ name:r.name, text:r.text });
      }
      return out;
    } catch (e) { return []; }
  }
  // The last three bills, newest first, read from the Activity Log: the numbers in the label of a Turn Reset that billed chrome (CHQ25).
  // Only the numbers are used; an entry whose label doesn't parse is skipped, and an Undo that took the entry away took the line.
  const CHROME_LABEL = /chrome drew (\d{1,6}) of (\d{1,6})(?:, (\d{1,6}) Exhaustion)?/;
  function chromeHistory(ch){
    try {
      const out = [];
      const log = isPlainObj(ch) && Array.isArray(ch.audit) ? ch.audit : [];
      for (let i = log.length - 1; i>=0 && out.length<3; i--){
        const e = log[i], m = isPlainObj(e) && e.kind==="damage" && typeof e.label==="string" ? CHROME_LABEL.exec(e.label) : null;
        if (m) out.push({ draw:Number(m[1]), capacity:Number(m[2]), exhaustion:m[3]!==undefined ? Number(m[3]) : 0 });
      }
      return out;
    } catch (e) { return []; }
  }
  const chromeBillText = bill => isPlainObj(bill) && bill.draw>0 ? `chrome drew ${bill.draw} of ${bill.capacity}${bill.over>0 ? `, ${bill.over} Exhaustion` : ""}` : "";
  const CHROME_EMPTY = () => ({ show:false, capacity:0, draw:0, over:0, freeOff:true, locked:false, parts:[], history:[], reminders:[],
    aux:false, auxValue:0, auxTH:0, check:null, nci:null, timers:[] });
  // ── Past zero, System Failure and EM pulses (Decisions 351, 352, 353) ──
  // The keys schema 0.43 adds to `trackers.chrome`, read tolerantly (the same reader migrate() runs), and the one writer of them.
  const chromeExtrasOf = ch => chromeExtras(isPlainObj(ch) && isPlainObj(ch.trackers) ? ch.trackers.chrome : null);
  function chromeSet(ch, patch){
    const st = chromeStored(ch, chromeParts(ch));
    const next = { on:st.on, billed:st.billed, uses:st.uses, ...chromeExtrasOf(ch), ...patch };
    // Decision 356: `trauma` is absent while it's empty, so an old file's exact shape stays the same.
    if (!(Array.isArray(next.trauma) && next.trauma.length)) delete next.trauma;
    ch.trackers.chrome = next;
  }
  // ── Maintenance and Rejection (Decision 356) ──
  // The one writer that adds a cause: while any non-catalog row is installed, once each, in data order.
  const rejectionRules = () => cyRules().rejection || {};
  const rejectionCauses = () => (Array.isArray(rejectionRules().trauma) ? rejectionRules().trauma : []).filter(c=>isPlainObj(c) && typeof c.id==="string");
  function chromeTrauma(ch, cause){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ch.trackers) || !rejectionCauses().some(c=>c.id===cause)) return false;
      if (!cyRows(ch).some(cyKnown)) return false;
      const have = chromeExtrasOf(ch).trauma || [];
      if (have.includes(cause)) return false;
      chromeSet(ch, { trauma:[...have, cause] });
      return true;
    } catch (e) { return false; }
  }
  // ── Everything that lasts a number of rounds (Decision 366) ──
  // `trackers.timers` is the one list, and countDown() the one thing that lowers a `rounds` in it. Each entry is one of:
  //   { from, rounds, rid?, rids?, location?, side?, cond? }   a System Failure row (Decision 352)
  //   { condition, location?, rounds }                         a Condition the character has, one each
  //   { effect, rounds }                                       an effect, one each
  //   { effect, rounds, of, every }                            a timed heal; two can run at once
  // derived() reaches this list through chromeOffline(), so nothing on that path (failureRows, timersOf) may ask for a
  // derived number or for cyberware(): that one calls chromeOffline, and the loop only shows as a slow derived().
  const TIMERS_MAX = 24, TIMER_ROUNDS_MAX = 99, TIMER_EVERY_MAX = 5;
  const rawTimers = ch => isPlainObj(ch) && isPlainObj(ch.trackers) && Array.isArray(ch.trackers.timers) ? ch.trackers.timers : [];
  const goodRounds = (v, max) => Number.isInteger(v) && v>=1 && v<=(max || TIMER_ROUNDS_MAX);
  const heldConditions = ch => isPlainObj(ch) && isPlainObj(ch.trackers) && Array.isArray(ch.trackers.conditions) ? ch.trackers.conditions.filter(isPlainObj) : [];
  const timerCondKey = t => conditionKey({ id:t.condition, location:t.location });
  // System Failure's rows alone: what chromeOffline, chromeDeSynced and conditionState read, asking about no other kind.
  function failureRows(ch){
    const raw = rawTimers(ch).filter(e=>isPlainObj(e) && e.from!==undefined && e.condition===undefined && e.effect===undefined);
    if (!raw.length) return [];
    const own = new Set(cyRows(ch).map(r=>r.rid));
    return raw.map(e=>chromeTimer(e, own)).filter(Boolean).slice(0, CHROME_TIMERS_MAX);
  }
  // The rounds each held Condition has left, by conditionKey: { rounds, failure }.
  function conditionCounts(ch){
    const out = new Map();
    if (!rawTimers(ch).length) return out;
    for (const t of rawTimers(ch)) if (isPlainObj(t) && typeof t.condition==="string" && goodRounds(t.rounds)) out.set(timerCondKey(t), { rounds:t.rounds, failure:false });
    for (const t of failureRows(ch)) if (t.cond){
      const id = (sfRow(t.from) || {}).condition;
      for (const c of heldConditions(ch)) if (c.id===id) out.set(conditionKey(c), { rounds:t.rounds, failure:true });
    }
    return out;
  }
  // The `timer` grant on a trait, or null.
  const timerGrant = def => (isPlainObj(def) && Array.isArray(def.grants) ? def.grants.find(g=>isPlainObj(g) && g.type==="timer" && g.rounds!==undefined) : null) || null;
  const nanomedRules = () => (D().recoveryRules || {}).nanomed || {};
  // Where an effect's rounds come from (Decision 367): a `timer` grant on a trait the character holds, a `timer` key on an
  // installed part, or the Nanomed Kit's recovery rule (a kit is used up, so it needs no source on the character).
  function timerSources(ch){
    const out = new Map();
    try {
      for (const { def, rank } of grantSources(ch, false)){
        const tag = timerGrant(def);
        if (tag && typeof def.id==="string" && !out.has(def.id)) out.set(def.id, { id:def.id, tag, name:txt(def.name), rank:Number(rank) || 1, heal:0 });
      }
      for (const r of cyRows(ch)){
        const part = cyKnown(r) && r.catalog===true ? cyPartOf(r) : null;
        if (part && isPlainObj(part.timer) && !out.has(part.id)) out.set(part.id, { id:part.id, tag:part.timer, name:txt(part.name), rank:1, rid:r.rid, heal:Math.max(0, Math.floor(finiteOr0(part.timer.heal))) });
      }
      const N = nanomedRules();
      if (typeof N.gear==="string") out.set(N.gear, { id:N.gear, kit:true, tag:{ text:`Heals ${N.healPerRound} HP a round.` },
        name:txt(((D().equipment || []).find(e=>e.id===N.gear) || {}).name), rank:1, heal:Math.max(0, Math.floor(finiteOr0(N.healPerRound))) });
    } catch (e) { /* a half-made character has no sources */ }
    return out;
  }
  // The one normalizer: load, Undo and every reader use it. Drops an entry with none or more than one of `from`,
  // `condition` and `effect`; rounds out of range; a Condition the character doesn't have, or a second for one; an effect
  // with no source, or tied to a power that isn't running; a second of an effect that isn't a heal; any other key.
  function timersOf(ch){
    try {
      const raw = rawTimers(ch);
      if (!raw.length) return [];
      const own = new Set(cyRows(ch).map(r=>r.rid)), conds = heldConditions(ch), out = [], seen = new Set();
      let failures = 0, sources = null;
      for (const e of raw){
        if (out.length>=TIMERS_MAX) break;
        if (!isPlainObj(e) || ["from","condition","effect"].filter(k=>e[k]!==undefined).length!==1) continue;
        if (e.from!==undefined){
          const t = failures<CHROME_TIMERS_MAX ? chromeTimer(e, own) : null;
          if (t){ out.push(t); failures++; }
          continue;
        }
        if (!goodRounds(e.rounds)) continue;
        if (e.condition!==undefined){
          const def = conditionById(e.condition);
          if (!def) continue;
          const t = { condition:def.id, rounds:e.rounds };
          if (def.location && typeof e.location==="string") t.location = e.location;
          const k = timerCondKey(t);
          if (seen.has("c:" + k) || !conds.some(c=>conditionKey(c)===k)) continue;
          seen.add("c:" + k); out.push(t); continue;
        }
        sources = sources || timerSources(ch);
        const src = typeof e.effect==="string" ? sources.get(e.effect) : null;
        if (!src) continue;
        if (src.heal){
          if (!Number.isInteger(e.of) || e.of<e.rounds || e.of>TIMER_ROUNDS_MAX || !goodRounds(e.every, TIMER_EVERY_MAX)) continue;
          out.push({ effect:src.id, rounds:e.rounds, of:e.of, every:e.every }); continue;
        }
        if (seen.has("e:" + src.id) || (src.tag.run===true && !isRunning(ch, src.id))) continue;
        seen.add("e:" + src.id); out.push({ effect:src.id, rounds:e.rounds });
      }
      return out;
    } catch (e) { return []; }
  }
  // A timer's key: kind, id and place, so it stays the same over a redraw (a second kit shares its key).
  const timerKey = t => t.from!==undefined ? `failure:${t.from}:${t.location || ""}:${t.side || ""}`
    : t.condition!==undefined ? `condition:${timerCondKey(t)}` : `effect:${t.effect}`;
  // How many of a heal's rounds up to `n` heal: one in every `every`.
  const healTicks = (n, every) => Math.floor(n / every);
  // The list as the screens read it, in stored order; `index` is that list's.
  function timers(ch){
    try {
      const list = timersOf(ch);
      if (!list.length) return [];
      const src = timerSources(ch), held = ch.trackers.conditions;
      return list.map((t, index)=>{
        const row = { index, key:timerKey(t), kind:"effect", name:"", text:"", rounds:t.rounds, conditionIndex:null, heal:0, healLeft:0, run:false, canEnd:false };
        if (t.from!==undefined){
          const def = sfRow(t.from) || {}, cond = t.cond ? conditionById(def.condition) : null;
          return Object.assign(row, { kind:"failure", name:txt(def.name), text:txt(def.effect), from:t.from, cond:t.cond===true, condition: cond ? txt(cond.name) : "",
            conditionIndex: cond ? held.findIndex(c=>isPlainObj(c) && c.id===cond.id) : null });
        }
        if (t.condition!==undefined){
          const def = conditionById(t.condition) || {}, loc = locationById(t.location);
          return Object.assign(row, { kind:"condition", name: txt(def.name) + (loc ? ` (${loc.name})` : ""), text:txt(def.short),
            conditionIndex: held.findIndex(c=>isPlainObj(c) && conditionKey(c)===timerCondKey(t)) });
        }
        const s = src.get(t.effect) || {}, tag = s.tag || {};
        if (t.every){
          const done = t.of - t.rounds, next = (done + 1) % t.every===0;
          row.heal = next ? s.heal : 0;
          row.healLeft = (healTicks(t.of, t.every) - healTicks(done, t.every)) * s.heal;
        }
        // A later dose heals less often than the tag's words say.
        const text = t.every>1 ? `Heals ${s.heal} HP every ${t.every} rounds.` : txt(tag.text);
        return Object.assign(row, { name: tag.after===true ? `${s.name}'s crash` : s.name, text, run:tag.run===true, canEnd:tag.run!==true });
      });
    } catch (e) { return []; }
  }
  // removeCondition's other half: that Condition's count goes, and a System Failure row no longer claims to have added it.
  function timersForget(ch, gone){
    if (!isPlainObj(gone) || !isPlainObj(ch.trackers) || !Array.isArray(ch.trackers.timers) || !ch.trackers.timers.length) return;
    const k = conditionKey(gone);
    ch.trackers.timers = ch.trackers.timers.filter(t=>!(isPlainObj(t) && t.condition!==undefined && timerCondKey(t)===k)).map(t=>{
      if (!isPlainObj(t) || t.from===undefined || t.cond!==true || (sfRow(t.from) || {}).condition!==gone.id) return t;
      const { cond, ...rest } = t;
      return rest;
    });
  }
  // What ending one timer does, beyond leaving the list: its Condition comes off, or its power stops.
  function endEntry(ch, t){
    if (t.from!==undefined) chromeTimerCond(ch, t);
    else if (t.condition!==undefined){
      const at = ch.trackers.conditions.findIndex(c=>isPlainObj(c) && conditionKey(c)===timerCondKey(t));
      if (at>=0) removeCondition(ch, at);
    } else if ((timerSources(ch).get(t.effect) || { tag:{} }).tag.run===true)
      ch.trackers.running = runEntries(ch).filter(e=>e.id!==t.effect).map(keepEntry);
  }
  // Turn Reset counts each timer down a round; one that reaches 0 ends. The one place a `rounds` in the list is lowered.
  function countDown(ch){
    const list = timersOf(ch), rows = timers(ch), keep = [], ended = [];
    list.forEach((t, i)=>{ if (t.rounds>1) keep.push({ ...t, rounds:t.rounds - 1 }); else ended.push({ t, row:rows[i] }); });
    if (rawTimers(ch).length) ch.trackers.timers = keep;
    for (const { t } of ended) endEntry(ch, t);
    return { names: ended.map(x=>x.row.name), failures: ended.filter(x=>x.t.from!==undefined).map(x=>x.row.name) };
  }
  // End encounter and a logged session: every timer not named in `keep` ends, a timed heal giving what it had left. A
  // count that belongs to a running power stays with the power.
  function endTimers(ch, keep){
    const out = { names:[], kept:[], healed:0 };
    if (!rawTimers(ch).length) return out;
    const list = timersOf(ch), rows = timers(ch), stay = [], ended = [];
    list.forEach((t, i)=>{
      const row = rows[i];
      if (row.run) stay.push(t);
      else if (keep.includes(row.key)){ stay.push(t); if (!out.kept.includes(row.key)) out.kept.push(row.key); }
      else ended.push({ t, row });
    });
    ch.trackers.timers = stay;
    for (const { t, row } of ended){
      if (row.healLeft) out.healed += healStep(ch, row.healLeft).healed;
      endEntry(ch, t);
      out.names.push(row.name);
    }
    return out;
  }
  // A System Failure's row joins the list; past its twelve, or the list's cap, the oldest goes.
  function addFailureTimer(ch, tm){
    let list = timersOf(ch);
    if (list.filter(t=>t.from!==undefined).length>=CHROME_TIMERS_MAX) list.splice(list.findIndex(t=>t.from!==undefined), 1);
    if (list.length>=TIMERS_MAX) list.shift();
    ch.trackers.timers = list.concat([tm]);
  }
  // A kit's heal: BOD rounds, one HP in every `dose` of them. Nothing to count when the dose would heal nothing.
  function startKitTimer(ch, kit){
    const N = nanomedRules(), of = Math.min(TIMER_ROUNDS_MAX, kit.rounds), every = Math.min(TIMER_EVERY_MAX, kit.everyRounds);
    const list = timersOf(ch);
    if (typeof N.gear!=="string" || !kit.proposed || of<1 || list.length>=TIMERS_MAX) return;
    ch.trackers.timers = list.concat([{ effect:N.gear, rounds:of, of, every }]);
  }
  // A tag's rounds for this character; null when a die says it, 0 when it gives none.
  function timerRounds(ch, tag, rank){
    const R = tag.rounds;
    let v = 0;
    if (typeof R==="number") v = R;
    else if (isPlainObj(R)){
      if (R.die!==undefined) return null;
      if (typeof R.stat==="string") v = ((statTable(ch)[normStat(R.stat)]) || {}).value;
      else if (typeof R.derived==="string") v = derived(ch)[R.derived];
      else v = modAt(R, rank);
    }
    v = Math.floor(finiteOr0(v));
    return v<1 ? 0 : Math.min(TIMER_ROUNDS_MAX, v);
  }
  const timerDie = tag => { const m = /^1d(\d+)$/.exec(isPlainObj(tag.rounds) ? txt(tag.rounds.die) : ""); return m ? Number(m[1]) : 0; };
  // Why this effect can't start now, or "". `die` is left to startTimer, which has the roll.
  function startBlock(ch, src){
    if (!chromeLocked(ch)) return "Timers start once the character is locked.";
    if (src.rid){
      const row = cyberware(ch).rows.find(r=>r.rid===src.rid);
      if (row && row.dead) return row.dead;
      if (row && row.offline) return `${row.name} is offline: ${offlineWhy(row.offline)}.`;
    }
    if (src.tag.after===true && isRunning(ch, src.id)) return `${src.name} is still running.`;
    const list = timersOf(ch);
    if (!src.heal && list.some(t=>t.effect===src.id)) return `${src.tag.after===true ? `${src.name}'s crash` : src.name} is already counting.`;
    return list.length>=TIMERS_MAX ? "Too much is counting at once." : "";
  }
  // What the character could start now. Never a power's own count (it starts with the power) or a kit (it starts by being used).
  function timerStarts(ch){
    try {
      if (!isPlainObj(ch)) return [];
      return [...timerSources(ch).values()].filter(s=>!s.kit && s.tag.run!==true && !(s.tag.after===true && isRunning(ch, s.id))).map(s=>{
        const why = startBlock(ch, s), die = timerDie(s.tag);
        return { id:s.id, name: s.tag.after===true ? `${s.name}'s crash` : s.name, text:txt(s.tag.text),
          rounds: die ? null : timerRounds(ch, s.tag, s.rank), die, limited:taggedLimits().has(s.id), can:{ ok:!why, why } };
      });
    } catch (e) { return []; }
  }
  // Start an effect's count. `rounds` is what the player rolled, and only for a die.
  function startTimer(ch, id, input){
    try {
      const no = why => ({ ok:false, why }), src = isPlainObj(ch) && isPlainObj(ch.trackers) ? timerSources(ch).get(id) : null;
      if (!src || src.kit || src.tag.run===true) return no("That isn't one you can start.");
      const why = startBlock(ch, src);
      if (why) return no(why);
      const die = timerDie(src.tag);
      const n = die ? wholeNum(input && input.rounds) : timerRounds(ch, src.tag, src.rank);
      if (die && (n==null || n<1 || n>die)) return no(`Type what you rolled, 1 to ${die}.`);
      if (!n) return no(`${src.name} has no rounds to count.`);
      let healed = 0;
      const first = isPlainObj(src.tag.first) ? nonNegInt(src.tag.first.hl) : 0;
      if (first) healed = healStep(ch, first * hlState(ch).hpPer).healed;
      const t = src.heal ? { effect:src.id, rounds:n, of:n, every:1 } : { effect:src.id, rounds:n };
      ch.trackers.timers = timersOf(ch).concat([t]);
      return { ok:true, name: src.tag.after===true ? `${src.name}'s crash` : src.name, rounds:n, healed };
    } catch (e) { return { ok:false, why:"That couldn't be started." }; }
  }
  // End an effect early. One tied to a power ends with the power; a timed heal gives what it had left.
  function endTimer(ch, index){
    try {
      const row = isPlainObj(ch) && Number.isInteger(index) ? timers(ch)[index] : null;
      if (!row || !row.canEnd) return { ok:false, why:"That isn't counting." };
      const list = timersOf(ch), healed = row.healLeft ? healStep(ch, row.healLeft).healed : 0;
      ch.trackers.timers = list.filter((_, i)=>i!==index);
      return { ok:true, name:row.name, healed };
    } catch (e) { return { ok:false, why:"That isn't counting." }; }
  }
  // The rounds a Condition has left, typed by the player: 1 to 99, or null to clear.
  function setConditionRounds(ch, index, rounds){
    try {
      const list = isPlainObj(ch) && isPlainObj(ch.trackers) ? ch.trackers.conditions : null;
      const e = Array.isArray(list) && Number.isInteger(index) ? list[index] : null, def = e && conditionById(e.id);
      if (!def) return { ok:false, why:"No such Condition." };
      const k = conditionKey(e), count = conditionCounts(ch).get(k);
      if (count && count.failure) return { ok:false, why:"System Failure is counting this one." };
      const n = rounds==null || rounds==="" ? null : wholeNum(rounds);
      if (rounds!=null && rounds!=="" && (n==null || !goodRounds(n))) return { ok:false, why:`Type 1 to ${TIMER_ROUNDS_MAX} rounds, or leave it blank.` };
      const rest = timersOf(ch).filter(t=>!(t.condition!==undefined && timerCondKey(t)===k));
      if (n!=null && rest.length>=TIMERS_MAX) return { ok:false, why:"Too much is counting at once." };
      ch.trackers.timers = n==null ? rest : rest.concat([ Object.assign({ condition:def.id, rounds:n }, def.location ? { location:e.location } : {}) ]);
      return { ok:true, name:def.name, rounds:n };
    } catch (e) { return { ok:false, why:"No such Condition." }; }
  }
  // ── Limited uses (Decisions 369, 370) ──
  // A `limit` grant says how often an effect may be used and what clears the count: { per, text, max?, pick?, sfr?, gives?, passes?, name? }.
  // `trackers.uses` stores only how many were used, by key (the effect's id, or id:skill for a `pick`).
  const USE_PERS = ["encounter","scene","session","ever"], USES_MAX = 99;
  const limitGrant = def => (isPlainObj(def) && Array.isArray(def.grants) ? def.grants.find(g=>isPlainObj(g) && g.type==="limit" && USE_PERS.includes(g.per)) : null) || null;
  // Every row the data tags, held or not, in the data's order: a count outlives losing its effect (an `ever` use can't be had twice).
  let limitRows = null;
  function taggedLimits(){
    if (limitRows) return limitRows;
    const out = new Map();
    const walk = o => {
      if (Array.isArray(o)) o.forEach(walk);
      else if (isPlainObj(o)){
        const tag = typeof o.id==="string" ? limitGrant(o) : null;
        if (tag && !out.has(o.id)) out.set(o.id, { tag, def:o, order:out.size });
        Object.values(o).forEach(walk);
      }
    };
    walk(D());
    limitRows = out;
    return out;
  }
  const useKeyId = k => k.split(":")[0];
  // The one normalizer: load, Undo and every reader use it. Built fresh, so a stranger's key never gets in. A key is its id, plus
  // :option only for a `pick` effect; the count 1 to 99; an encounter's or a scene's only while an encounter is open.
  function usesOf(ch){
    const out = {};
    try {
      const raw = isPlainObj(ch) && isPlainObj(ch.trackers) ? ch.trackers.uses : null;
      if (!isPlainObj(raw)) return out;
      const rows = taggedLimits();
      for (const key of Object.keys(raw)){
        const n = raw[key], id = useKeyId(key), row = rows.get(id);
        if (!row || !Number.isInteger(n) || n<1 || n>USES_MAX) continue;
        const { tag, def } = row;
        if (tag.pick){
          const pick = (Array.isArray(def.picks) ? def.picks : []).find(p=>p.id===tag.pick);
          if (!pick || !pickOptions(pick, def).some(o=>key===`${id}:${o.id}`)) continue;
        } else if (key!==id) continue;
        if ((tag.per==="encounter" || tag.per==="scene") && !encounterOpen(ch)) continue;
        out[key] = n;
      }
    } catch (e) { return {}; }
    return out;
  }
  // How many uses a tag allows this character: a number (1 unless said), a rank's, or a stat's bonus. Never below 0.
  function limitMax(ch, tag, rank){
    const M = tag.max;
    let v = 1;
    if (typeof M==="number") v = M;
    else if (isPlainObj(M)) v = typeof M.bonus==="string" ? ((statTable(ch)[normStat(M.bonus)]) || {}).mod : modAt(M, rank);
    return Math.max(0, Math.floor(finiteOr0(v)));
  }
  const usePool = ch => {
    const sf = sfr(ch), s = ch.trackers && ch.trackers.sfr, panel = sfrTrackerPanel(ch);
    if (!panel) return { panel:null, left:0, spent:0 };
    const spent = nonNegInt(isPlainObj(s) ? s.spent : 0);
    return { panel, spent, left: sf && sf.value!=null ? Math.max(0, sf.value - spent) : Infinity };
  };
  // Why a use would be refused, or "". It never refuses because the limit is reached: the sheet warns and never blocks (225).
  function useBlock(ch, row, timer){
    if (!chromeLocked(ch)) return "Uses are counted once the character is locked.";
    if ((row.per==="encounter" || row.per==="scene") && !encounterOpen(ch)) return "Start an encounter first.";
    if (row.paid) return `${row.name} is already paid for this scene.`;
    if (row.sfr){
      const { left } = usePool(ch);
      if (left < row.sfr) return `${row.name} needs ${row.sfr} SFR, ${left} left.`;
    }
    if (timer){
      const why = startBlock(ch, timer);
      if (why) return why;
    }
    if (row.regain && !row.gives) return "Your SFR is full.";
    return "";
  }
  // The effect's own countdown, where it has one the player starts (True Faith, Between Forms).
  const useTimer = (sources, id) => { const t = sources.get(id); return t && !t.kit && t.tag.run!==true && !t.heal ? t : null; };
  // Every limited effect the character holds, in USE_PERS order, then the data's.
  function limitedUses(ch){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ch.trackers)) return [];
      const rows = taggedLimits(), used = usesOf(ch), out = [], seen = new Set(), sources = timerSources(ch);
      for (const { def, rank, kind, id:heldId } of grantSources(ch, false)){
        const id = txt(isPlainObj(def) && def.id) || heldId, row = rows.get(id);
        if (!row || seen.has(id)) continue;
        seen.add(id);
        const tag = limitGrant(def) || row.tag, max = limitMax(ch, tag, Number(rank) || 1);
        if (!max) continue;
        const name = txt(tag.name) || txt(def.name);
        const picks = !tag.pick ? [{ key:id, name }] : (picksFor(ch, kind, id).find(p=>p.pick.id===tag.pick) || { chosen:[], options:[] });
        const list = !tag.pick ? picks : [...new Set(picks.chosen.filter(v=>v!=null && v!==""))].map(v=>{
          const o = picks.options.find(x=>x.id===v);
          return o ? { key:`${id}:${v}`, name:`${name} (${o.name})` } : null;
        }).filter(Boolean);
        for (const e of list){
          const n = used[e.key] || 0, price = nonNegInt(tag.sfr), give = isPlainObj(tag.gives) ? Math.max(0, Math.floor(modAt(tag.gives.sfr, Number(rank) || 1))) : 0;
          const view = { key:e.key, id, name:e.name, text:txt(tag.text), per:tag.per, max, used:n, left:Math.max(0, max - n), past:Math.max(0, n - max),
            marks: kind==="disadvantage", sfr:price, regain:give, gives: give ? Math.min(give, usePool(ch).spent) : 0,
            paid: !!price && tag.per==="scene" && n>0, passes:txt(tag.passes), timer:!!useTimer(sources, id), order:row.order };
          const why = useBlock(ch, view, useTimer(sources, id));
          view.can = { ok:!why, why };
          out.push(view);
        }
      }
      return out.sort((a, b)=>USE_PERS.indexOf(a.per) - USE_PERS.indexOf(b.per) || a.order - b.order);
    } catch (e) { return []; }
  }
  const useRow = (ch, key) => limitedUses(ch).find(r=>r.key===key) || null;
  // The one place a use is added: its price, its regain and its countdown go with it, so one press is one commit.
  function useLimited(ch, key){
    try {
      const no = why => ({ ok:false, why });
      if (!chromeLocked(ch)) return no("Uses are counted once the character is locked.");
      const row = useRow(ch, key);
      if (!row) return no("That isn't one you can use.");
      if (!row.can.ok) return no(row.can.why);
      let gained = 0, rounds = 0;
      if (row.sfr){
        const panel = sfrTrackerPanel(ch);
        adjustPanelTracker(ch, panel.id, row.sfr);
      }
      if (row.gives){
        // Written as feed() does it: the pool refills, and the round's spend (Decision 225) stays.
        const { panel, spent } = usePool(ch);
        if (!isPlainObj(ch.trackers[panel.resource])) ch.trackers[panel.resource] = { spent:0 };
        const next = Math.max(0, spent - row.gives);
        gained = spent - next;
        ch.trackers[panel.resource].spent = next;
      }
      if (row.timer){
        const r = startTimer(ch, row.id, {});
        rounds = r.ok ? r.rounds : 0;
      }
      const used = Math.min(USES_MAX, row.used + 1);
      ch.trackers.uses = { ...usesOf(ch), [row.key]:used };
      return { ok:true, name:row.name, used, max:row.max, left:Math.max(0, row.max - used), past:Math.max(0, used - row.max), sfr:row.sfr, gained, rounds };
    } catch (e) { return { ok:false, why:"That couldn't be used." }; }
  }
  // One use back, the count only: never the SFR or the rounds (ENQ51). The one place a use is taken back.
  function putBackUse(ch, key){
    try {
      const row = useRow(ch, key);
      if (!row || !row.used) return { ok:false, why:"There's no use to put back." };
      const uses = usesOf(ch), used = row.used - 1;
      if (used) uses[row.key] = used; else delete uses[row.key];
      ch.trackers.uses = uses;
      return { ok:true, name:row.name, used, max:row.max, left:Math.max(0, row.max - used) };
    } catch (e) { return { ok:false, why:"There's no use to put back." }; }
  }
  // The row that answers a check and can be used now, or null: Nine Lives for At zero, Unfazed for a SAN Breaker Check.
  const passFor = (ch, check) => limitedUses(ch).find(r=>r.passes===check && r.left>0 && r.can.ok) || null;
  // End encounter and a logged session: the one place a count is cleared. Names what the character holds, each once; an effect
  // it no longer holds is cleared too, unnamed.
  function clearUses(ch, pers){
    const raw = isPlainObj(ch.trackers) && isPlainObj(ch.trackers.uses) ? ch.trackers.uses : null;
    if (!raw) return [];
    // Named in the order the rows are drawn, so End's form and its line agree.
    const rows = taggedLimits(), keep = {};
    const out = limitedUses(ch).filter(r=>pers.includes(r.per) && raw[r.key]).map(r=>({ key:r.key, name:r.name, used:raw[r.key] }));
    for (const key of Object.keys(raw)){
      const row = rows.get(useKeyId(key));
      if (!row || !pers.includes(row.tag.per)) keep[key] = raw[key];
    }
    ch.trackers.uses = keep;
    return out;
  }
  const sfRules = () => cyRules().systemFailure || {};
  const sfRow = id => (Array.isArray(sfRules().rows) ? sfRules().rows : []).find(r=>isPlainObj(r) && r.id===id) || null;
  const cyLocName = (id, side) => { const l = cyLocation(id); return l ? (side ? `${l.name} (${side})` : l.name) : ""; };
  // What a live timer took offline, per part id: a Sensor Drop's stored `rids` (Standby), a Limb DeSync's stored `location` (every part
  // there, as the rows stand today). Read from the timer, never from what a part gives now. { why, rounds } for the longest.
  function chromeOffline(ch, list){
    const out = new Map();
    try {
      const rows = (cyberwareLocations(list));
      for (const tm of failureRows(ch)){
        const def = sfRow(tm.from), mark = (rid, why) => { const cur = out.get(rid); if (!cur || cur.rounds<tm.rounds) out.set(rid, { why, rounds:tm.rounds }); };
        if (!def) continue;
        if (def.offline==="sensors" && tm.rids) for (const rid of tm.rids) mark(rid, "Standby");
        if (def.offline==="limb" && tm.location){
          const label = `${(cyLocation(tm.location)||{}).name}${tm.side ? `, ${tm.side}` : ""}`;
          for (const r of rows) if (r.location===tm.location && (!tm.side || r.side===tm.side)) mark(r.rid, `DeSynced (${label})`);
        }
      }
    } catch (e) {}
    return out;
  }
  // Each stored row with the location and side it sits at (a Mod sits where its Frame does).
  function cyberwareLocations(list){
    const frames = new Map(list.filter(r=>r.category==="frame").map(r=>[r.rid, r]));
    return list.filter(r=>cyKnown(r) && r.category!=="nci").map(r=>{
      const f = r.frame ? frames.get(r.frame) : null, src = f || r;
      return { rid:r.rid, location:src.location || null, side:src.side || null };
    });
  }
  // The NCI's play numbers, through nci() (already halved while it integrates): EMS used and left.
  function chromeEms(ch){
    const n = nci(ch);
    if (!n || n.off===true) return { max:0, spent:0, left:0 };
    const spent = Math.min(n.ems, chromeExtrasOf(ch).emsSpent);
    return { max:n.ems, spent, left:n.ems - spent };
  }
  // Capacity: current TOL (never below 0), or the NCI's Aux while on it. A character is on Aux while it's stored, an NCI works and
  // current TOL is below the Aux value (rest that gets TOL back to it ends it, in restHours).
  function chromeCapacity(ch){
    try {
      const t = tolLeft(ch), n = nci(ch), works = !!n && n.off!==true;
      if (t && works && chromeExtrasOf(ch).aux && t.left<n.aux) return { capacity:n.aux, aux:true, auxValue:n.aux };
      return { capacity:t ? Math.max(0, t.left) : 0, aux:false, auxValue:works ? n.aux : 0 };
    } catch (e) { return { capacity:0, aux:false, auxValue:0 }; }
  }
  // What the next Turn Reset would ask for this bill (CHQ69): off Aux, a BOD check when the bill's Exhaustion takes TOL to 0 or below, TH that
  // Exhaustion; on Aux, one whenever the bill has Exhaustion, TH the last plus the new, and a fail is a System Failure.
  function chromeCheck(ch, bill){
    try {
      const t = tolLeft(ch);
      if (!t || !isPlainObj(bill) || !(bill.over>0)) return null;
      if (chromeCapacity(ch).aux) return { th:chromeExtrasOf(ch).auxTH + bill.over, onAux:true, sysFail:true };
      return t.left - bill.over<=0 ? { th:bill.over, onAux:false, sysFail:false } : null;
    } catch (e) { return null; }
  }
  // The timers as the popover reads them: the book's words, and where each one bites.
  function chromeTimerLines(ch){
    const rows = cyberware(ch).rows;
    return timersOf(ch).map((tm, index)=>{
      if (tm.from===undefined) return null;
      const def = sfRow(tm.from) || {};
      let where = "";
      if (def.offline==="limb") where = tm.location ? cyLocName(tm.location, tm.side) : "no chromed limb";
      else if (def.offline==="sensors") where = tm.rids && tm.rids.length ? andListText(tm.rids.map(r=>(rows.find(x=>x.rid===r)||{}).name).filter(Boolean)) : "nothing to drop";
      return { index, from:tm.from, name:txt(def.name), effect:txt(def.effect), rounds:tm.rounds, where, cond:tm.cond===true, early:def.offline==="limb" && !!tm.location };
    }).filter(Boolean);
  }
  const andListText = a => a.length<2 ? a.join("") : a.length===2 ? a.join(" and ") : a.slice(0, -1).join(", ") + ", and " + a[a.length-1];
  const offlineWhy = o => `${o.why}, ${o.rounds} round${o.rounds===1 ? "" : "s"}`;
  function chromeRun(ch){
    try {
      if (!isPlainObj(ch)) return CHROME_EMPTY();
      const parts = chromeParts(ch), st = chromeStored(ch, parts), b = chromeBillOf(ch, parts, st), cap = chromeCapacity(ch), ex = chromeExtrasOf(ch);
      const freeOff = st.billed.length===0 && Object.keys(st.uses).length===0, on = new Set(st.on), billed = new Set(st.billed);
      const n = nci(ch), works = !!n && n.off!==true, ems = chromeEms(ch);
      return { show:works || parts.length>0, capacity:b.capacity, draw:b.draw, over:b.over, freeOff, locked:chromeLocked(ch),
        parts:parts.map(p=>({ rid:p.rid, name:p.name, draws:p.draws, energy:p.energy, cost:chromeCost(p), integrating:p.integrating,
          on:on.has(p.rid), billed:billed.has(p.rid), uses:st.uses[p.rid] || 0, carried:on.has(p.rid) && freeOff, offline:p.offline, rejected:p.rejected===true })),
        history:chromeHistory(ch), reminders:chromeReminders(ch),
        aux:cap.aux, auxValue:cap.auxValue, auxTH:ex.auxTH, check:chromeCheck(ch, b),
        nci:works ? { name:n.name, ems:ems.max, emsLeft:ems.left, firewall:n.firewall, nsb:n.nsb, half:n.half===true } : null,
        timers:chromeTimerLines(ch) };
    } catch (e) { return CHROME_EMPTY(); }
  }
  // The checks a switch or a Use runs, in the order the order gives them. Returns { why } or { part, parts, st }.
  function chromeGate(ch, rid, wantUse, wantOff){
    if (!chromeLocked(ch)) return { why:"Chrome runs once the character is locked." };
    const row = cyberware(ch).rows.find(r=>r.rid===rid && !r.missing);
    if (!row) return { why:"That part isn't installed." };
    if (!row.powered) return { why:`${row.name} doesn't draw Energy.` };
    if (!wantUse && row.draws==="use") return { why:"That part is used, not switched on." };
    if (row.dead) return { why:row.dead };
    if (row.offline && !wantOff) return { why:`${row.name} is offline: ${offlineWhy(row.offline)}.` };
    const ca = chromeAllowed(ch);
    if (ca.level!=="all") return { why:ca.why || "This body doesn't run powered chrome." };
    if (wantUse && row.draws!=="use") return { why:"That part switches on; it isn't used." };
    const parts = chromeParts(ch);
    return { row, parts, st:chromeStored(ch, parts) };
  }
  const chromeWrite = (ch, st) => { ch.trackers.chrome = { on:st.on, billed:st.billed, uses:st.uses, ...chromeExtrasOf(ch) }; };
  // Switch a sustained part on or off. On closes the free window (every part on is now billed); off takes it out of `on` and
  // leaves `billed` alone, so a part switched off after the window closed is still billed. Never touches Exhaustion; a part that raises a stat moves
  // max and current TOL together (Decision 363).
  function chromeSwitch(ch, rid, on){
    try {
      const g = chromeGate(ch, rid, false, !on);
      if (g.why) return { ok:false, why:g.why };
      const { row, parts, st } = g, isOn = st.on.includes(rid);
      if (on && isOn) return { ok:false, why:`${row.name} is already on.` };
      if (!on && !isOn) return { ok:false, why:`${row.name} is already off.` };
      if (on){ st.on.push(rid); st.billed = [...new Set([...st.billed, ...st.on])]; }
      else st.on = st.on.filter(x=>x!==rid);
      chromeWrite(ch, st);
      const b = chromeBillOf(ch, parts, st);
      return { ok:true, name:row.name, draw:b.draw, capacity:b.capacity };
    } catch (e) { return { ok:false, why:"That part couldn't be switched." }; }
  }
  // Use a per-use part once: the round bills it at Turn Reset. Closes the free window as a switch-on does.
  function chromeUse(ch, rid){
    try {
      const g = chromeGate(ch, rid, true);
      if (g.why) return { ok:false, why:g.why };
      const { row, st } = g, n = st.uses[rid] || 0;
      if (n>=CHROME_USES_MAX) return { ok:false, why:`That's ${CHROME_USES_MAX} uses this round.` };
      st.uses[rid] = n + 1;
      st.billed = [...new Set([...st.billed, ...st.on])];
      chromeWrite(ch, st);
      return { ok:true, name:row.name, cost:chromeCost({ energy:row.energy, integrating:row.integrating }), uses:n + 1 };
    } catch (e) { return { ok:false, why:"That part couldn't be used." }; }
  }
  // What a Turn Reset does to chrome after its bill: the round clears, and what is on carries into the next one with the window open.
  function chromeClear(ch){
    const parts = chromeParts(ch), st = chromeStored(ch, parts);
    if (!isPlainObj(ch.trackers)) return;
    // A part a timer holds offline stays off into the next round (Decision 352); Aux, EMS and the timers are kept.
    const off = new Set(parts.filter(p=>p.offline).map(p=>p.rid)), on = st.on.filter(x=>!off.has(x));
    if (st.billed.length || Object.keys(st.uses).length || st.on.length || isPlainObj(ch.trackers.chrome)) ch.trackers.chrome = { on, billed:[], uses:{}, ...chromeExtrasOf(ch) };
  }
  // Integration counts down: a logged session takes one off every part still integrating.
  function integrate(ch, rids){
    const rows = Array.isArray(ch && ch.cyberware) ? ch.cyberware : [], reached = [];
    for (const r of rows){
      if (!isPlainObj(r) || !(r.integrating>0) || (rids && !rids.includes(r.rid))) continue;
      r.integrating = r.integrating - 1;
      if (r.integrating===0) reached.push(r.rid);
    }
    return reached;
  }
  // **Calibrated in Downtime** (0470:226): one session off a part's Integration. The sheet doesn't roll (Decision 11).
  function calibrateCyberware(ch, rid){
    try {
      if (!isPlainObj(ch)) return { ok:false, why:"That part isn't installed." };
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), r = rows.find(x=>x.rid===rid);
      if (!r) return { ok:false, why:"That part isn't installed." };
      const name = cyRowName(cyResolve(r));
      if (!(r.integrating>0)) return { ok:false, why:`${name} is already integrated.` };
      r.integrating -= 1;
      return { ok:true, name, integrating:r.integrating };
    } catch (e) { return { ok:false, why:"That part couldn't be calibrated." }; }
  }
  // ── Maintenance and Rejection, as playtest rules (Decision 356) ──
  const upkeepRules = () => (isPlainObj(cyRules().maintenance) ? cyRules().maintenance : {});
  const UPKEEP_EMPTY = () => ({ show:false, free:"", note:"", due:null, check:null, rejected:[], postOp:[], cost:null });
  // A live Limb DeSync timer covering an installed row.
  const chromeDeSynced = (ch, list) => {
    const rows = cyberwareLocations(list);
    return failureRows(ch).some(tm=>{
      const def = sfRow(tm.from);
      return !!def && def.offline==="limb" && !!tm.location && rows.some(r=>r.location===tm.location && (!tm.side || r.side===tm.side));
    });
  };
  // What Maintenance and Rejection ask of this character: the due trauma, the check's Difficulty and what moves it, what's Rejected, what the
  // failure costs. Total: anything else reads the empty shape.
  function chromeUpkeep(ch){
    try {
      if (!isPlainObj(ch)) return UPKEEP_EMPTY();
      const rules = upkeepRules(), list = cyRows(ch).filter(cyKnown), note = txt(rules.playerNote);
      if (!list.length) return UPKEEP_EMPTY();
      const free = chromeUpkeepFreeName(ch);
      if (free) return { ...UPKEEP_EMPTY(), free, note };
      if (!chromeLocked(ch)) return UPKEEP_EMPTY();
      const trauma = chromeExtrasOf(ch).trauma || [], causes = rejectionCauses();
      const due = trauma.length ? { causes:trauma.slice(), names:trauma.map(id=>txt((causes.find(c=>c.id===id)||{}).name)) } : null;
      const hard = [];
      if (list.some(r=>r.shop && r.shop.chopshop===true)) hard.push("a chopshop part");
      if (list.some(r=>r.spent===true)) hard.push("Fried hardware");
      if (chromeDeSynced(ch, list)) hard.push("DeSynced hardware");
      const kit = isPlainObj(rules.kit) ? rules.kit : {}, bonus = goodNum(kit.bonus) ? kit.bonus : 0;
      const held = typeof kit.gear==="string" && !!carriedGear(ch, kit.gear);
      const sk = skillById(rules.skill), line = sk ? skillLine(ch, sk.id) : null;
      const priced = list.filter(r=>typeof r.price==="number");
      const share = goodNum(rules.partsShare) ? rules.partsShare : 0;
      return { show:true, free:"", note, due,
        check:{ difficulty:hard.length ? rules.hardDifficulty : rules.difficulty, hard,
                chopFirst:list.some(r=>r.postOp===true) ? (goodNum(rules.chopshopFirst) ? rules.chopshopFirst : 0) : 0,
                kit:{ bonus, held }, skill:{ name:sk ? txt(sk.name) : "", rank:line ? line.rank : 0 } },
        rejected:list.filter(r=>r.rejected===true).map(r=>({ rid:r.rid, name:cyRowName(r) })),
        postOp:list.filter(r=>r.postOp===true).map(r=>r.rid),
        cost:priced.length ? Math.round(priced.reduce((n, r)=>n + r.price, 0) * share / 100) : null };
    } catch (e) { return UPKEEP_EMPTY(); }
  }
  // What Maintenance does, Passed or Failed alike (CHQ89): the trauma, every Rejected, first-check and Fried mark goes, and 1 comes off every
  // Integration count. The rows are normalized first, so the marks are written on rows the way migrate() keeps them.
  function chromeMaintain(ch){
    const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), restored = [], cleared = [];
    for (const r of rows){
      if (r.spent===true){ delete r.spent; restored.push(r.rid); }
      if (r.rejected===true){ delete r.rejected; cleared.push(r.rid); }
      delete r.postOp;
    }
    if (isPlainObj(ch.trackers) && chromeExtrasOf(ch).trauma) chromeSet(ch, { trauma:[] });
    return { restored, cleared, integrated:integrate(ch) };
  }
  // **Maintenance** (0470, TRY THIS OUT): the player says whether the Cybernetics check passed. The sheet doesn't roll (Decision 11).
  function maintainCyberware(ch, o){
    try {
      if (!isPlainObj(ch) || !chromeLocked(ch)) return { ok:false, why:"Chrome runs once the character is locked." };
      if (!cyRows(ch).some(cyKnown)) return { ok:false, why:"There's no chrome to maintain." };
      const free = chromeUpkeepFreeName(ch);
      if (free) return { ok:false, why:`${free}: your chrome needs no Maintenance.` };
      const passed = isPlainObj(o) ? o.passed : undefined;
      if (typeof passed!=="boolean") return { ok:false, why:"Say whether the check passed." };
      const cost = passed ? null : chromeUpkeep(ch).cost;
      const r = chromeMaintain(ch);
      return { ok:true, passed, integrated:r.integrated, restored:r.restored, cleared:r.cleared, cost };
    } catch (e) { return { ok:false, why:"That couldn't be maintained." }; }
  }
  // What a logged session does with the chrome's Downtime (Decision 356). Never refuses: with no valid answer the trauma carries to the next
  // session. Returns what happened and the parts that reached 0 Integration.
  function chromeDowntime(ch, answer){
    const out = { maintained:null, held:false, rejected:[], kept:false, integrated:[] };
    const rows = cyRows(ch).filter(cyKnown);
    if (!rows.length){
      // No chrome left: the trauma went with it (Decision 356). It stood until this log, so a later install starts clean.
      if (isPlainObj(ch.trackers) && chromeExtrasOf(ch).trauma) chromeSet(ch, { trauma:[] });
      return out;
    }
    const trauma = isPlainObj(ch.trackers) ? chromeExtrasOf(ch).trauma : null;
    if (chromeUpkeepFreeName(ch)){
      if (trauma) chromeSet(ch, { trauma:[] });
      return out;
    }
    const a = isPlainObj(answer) ? answer : {};
    if (a.maintained==="pass" || a.maintained==="fail"){
      const r = chromeMaintain(ch);
      out.maintained = a.maintained; out.integrated = r.integrated;
      return out;
    }
    if (!trauma) return out;
    if (a.rejection==="held"){
      chromeSet(ch, { trauma:[] });
      out.held = true;
    } else if (a.rejection==="fail"){
      const mine = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), known = new Set(mine.map(cyResolve).filter(cyKnown).map(r=>r.rid));
      const rids = [...new Set(Array.isArray(a.rids) ? a.rids.filter(x=>typeof x==="string") : [])].filter(rid=>known.has(rid));
      if (rids.length){
        for (const r of mine) if (rids.includes(r.rid)) r.rejected = true;
        chromeSet(ch, { trauma:[] });
        out.rejected = rids;
      } else out.kept = true;
    } else out.kept = true;
    return out;
  }
  // What a working part gives: a passive part's always, a powered part's while it's on, a single-use part's never (CHQ62). A
  // missing row, a dead one and one the body won't take give nothing.
  function chromeGrants(ch){
    try {
      if (!isPlainObj(ch) || !Array.isArray(ch.cyberware) || !ch.cyberware.length) return [];
      const ca = chromeAllowed(ch);
      if (ca.level==="none") return [];
      const rows = cyberware(ch).rows, on = new Set(chromeStored(ch, chromeParts(ch)).on), out = [];
      const stored = new Map(cyRows(ch).map(r=>[r.rid, r]));
      for (const r of rows){
        const raw = stored.get(r.rid);
        if (r.missing || r.dead || r.singleUse || r.offline || !raw || !Array.isArray(raw.grants) || !raw.grants.length) continue;
        if (r.powered && (ca.level!=="all" || !on.has(r.rid))) continue;
        out.push({ def:{ name:r.name, id:r.id, grants:raw.grants }, rank:1, from:"cyberware", rid:r.rid });
      }
      return out;
    } catch (e) { return []; }
  }
  // The stat lift from chrome, per stat id: the sum of every working part's `stat` bonuses.
  function chromeLift(ch){
    const out = {};
    for (const s of chromeGrants(ch)) for (const g of s.def.grants) if (g.type==="stat" && cyStatId(g.stat)) out[g.stat] = (out[g.stat]||0) + g.plus;
    return out;
  }
  // "+2 BOD", "+2 to Awareness checks", with " while on" for a part that draws Energy.
  function cyGrantText(row, grants){
    const tail = row.powered ? " while on" : "";
    return grants.map(g=>{
      if (g.type==="stat") return `+${g.plus} ${g.stat}${tail}`;
      if (g.type==="naturalArmor") return `+${g.plus} Natural Armor${g.while ? ` ${g.while}` : tail}`;
      if (g.type==="painIgnore") return `Ignore ${g.perRank} Pain Level${g.perRank===1 ? "" : "s"}${tail}`;
      const names = g.skills.map(id=>{ const sk = skillById(id); return sk ? txt(sk.name) : ""; }).filter(Boolean);
      const when = g.whenText ? ` ${g.whenText}` : "";
      if (g.type==="takeX") return `Take ${g.x} on ${joinList(names, "and")}${when}${tail}`;
      return `+${g.amount} to ${joinList(names, "and")} checks${when}${tail}`;
    });
  }

  // ── System Failure (Decision 352) ──
  // The chromed limbs: each sided location a part sits at (a Mod where its Frame does), in the order the rules list them.
  function chromedLimbs(ch){
    const out = [], seen = new Set();
    for (const l of cyRules().locations || []) if (l.sided===true) for (const r of cyberwareLocations(cyRows(ch))){
      if (r.location!==l.id || !r.side) continue;
      const k = l.id + "|" + r.side;
      if (!seen.has(k)){ seen.add(k); out.push({ location:l.id, side:r.side, name:cyLocName(l.id, r.side) }); }
    }
    return out;
  }
  // The Breaker target of a System Failure check (Decisions 331 and 352): Current SAN less Pain's penalty (never below the floor), plus the NCI's NSB
  // (read through nci(), so halved while it integrates), plus EMP Shielding against a pulse, never above the cap. Also the table, for the panel.
  function systemFailureCheck(ch, o){
    try {
      const n = nci(ch);
      if (!isPlainObj(ch) || !n || n.off===true) return { ok:false, why:"There's no NCI to fail." };
      const pulse = isPlainObj(o) && o.pulse===true, rules = sfRules(), cap = Number(cyRules().breakerCap) || 95, san = sanState(ch);
      const sh = cyRules().empShielding, worn = armorState(ch).pieces.filter(p=>p.worn && Array.isArray(p.features) && sh && p.features.includes(sh.feature));
      const shield = pulse && worn.length ? Number(sh.plus) || 0 : 0;
      const raw = san.breaker.target + n.nsb + shield, target = Math.min(cap, raw);
      const limbs = chromedLimbs(ch);
      return { ok:true, target, pulse, parts:{ san:san.current, nsb:n.nsb, shield, pain:san.breaker.pain, cap:raw>cap ? cap : null },
        die:txt(rules.die), limbs,
        rows:(Array.isArray(rules.rows) ? rules.rows : []).filter(isPlainObj).map(r=>({ id:r.id, min:r.min, max:r.max, name:txt(r.name), effect:txt(r.effect),
          dieRounds:typeof r.roundsDie==="string", needsLimb:r.offline==="limb" && limbs.length>0, hasLimb:r.offline==="limb" })) };
    } catch (e) { return { ok:false, why:"There's no NCI to fail." }; }
  }
  // A pick, checked: { held } or { row, rounds, limb }, or { why }. Said the same by the panel and by Turn Reset.
  function systemFailurePick(ch, pick){
    if (!isPlainObj(pick)) return { why:"Mark Held, or the row it broke on." };
    if (pick.held===true) return { held:true };
    const row = typeof pick.row==="string" ? sfRow(pick.row) : null;
    if (!row) return { why:"Mark Held, or the row it broke on." };
    let limb = null;
    if (row.offline==="limb"){
      const limbs = chromedLimbs(ch);
      if (limbs.length){
        limb = limbs.find(l=>l.location===pick.location && l.side===(pick.side || null)) || null;
        if (!limb) return { why:"Choose which limb." };
      }
    }
    let rounds = Number(row.rounds) || 0;
    if (typeof row.roundsDie==="string"){
      const r = pick.rounds, n = typeof r==="number" ? r : typeof r==="string" && /^\d+$/.test(r.trim()) ? Number(r) : NaN;
      if (!Number.isInteger(n) || n<1 || n>4) return { why:"Say how many rounds you rolled, 1 to 4." };
      rounds = n;
    }
    return { row, rounds, limb };
  }
  // The parts a Sensor Drop takes: those whose bonus names a Skill in `sensorSkills`. A single-use or fried part gives none.
  function chromeSensorParts(ch){
    const skills = new Set(Array.isArray(cyRules().sensorSkills) ? cyRules().sensorSkills : []);
    return cyRows(ch).filter(r=>cyKnown(r) && r.category!=="nci" && !r.singleUse && Array.isArray(r.grants) && r.grants.some(g=>g.type==="checkMod" && g.skills.some(x=>skills.has(x)))).map(r=>r.rid);
  }
  // Applies a System Failure's result: Held writes nothing; a Break lands its row, in one write (the caller's commit is one Undo). `opt.noDamage`
  // is Turn Reset's: a Power Short's damage is already in its `total`. Never writes TOL.
  function systemFailure(ch, pick, opt){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ch.trackers)) return { ok:false, why:"There's no NCI to fail." };
      if (!chromeLocked(ch)) return { ok:false, why:"Chrome runs once the character is locked." };
      if (!nciWorks(ch)) return { ok:false, why:"There's no NCI to fail." };
      const v = systemFailurePick(ch, pick);
      if (v.why) return { ok:false, why:v.why };
      const applied = { damage:0, conditions:[], timers:[] }, said = [];
      if (v.held) return { ok:true, held:true, row:null, applied, said:["Held. No crash."] };
      const def = v.row, n = nci(ch), tm = { from:def.id, rounds:v.rounds };
      const take = rids => { const st = chromeStored(ch, chromeParts(ch)); st.on = st.on.filter(x=>!rids.includes(x)); return st; };
      let off = [];
      if (def.offline==="limb"){
        if (v.limb){
          tm.location = v.limb.location; tm.side = v.limb.side;
          off = cyberwareLocations(cyRows(ch)).filter(r=>r.location===v.limb.location && r.side===v.limb.side).map(r=>r.rid);
        } else said.push("There's no chromed limb to take offline.");
      }
      if (typeof def.condition==="string" && (def.offline!=="limb" || v.limb)){
        const c = addCondition(ch, { id:def.condition, ...(v.limb ? { note:v.limb.name } : {}) });
        if (c.ok){ tm.cond = true; applied.conditions.push(def.condition); }
        else said.push(`You're already ${(conditionById(def.condition)||{}).name}; the timer still runs.`);
      }
      if (def.offline==="sensors"){ tm.rids = chromeSensorParts(ch); off = tm.rids; if (!off.length) said.push("Nothing here to drop."); }
      if (def.damage==="aux" && !(opt && opt.noDamage===true)){ applied.damage = n.aux; ch.trackers.damage = (Number(ch.trackers.damage)||0) + n.aux; }
      else if (def.damage==="aux") applied.damage = n.aux;
      const st = take(off);
      ch.trackers.chrome = { on:st.on, billed:st.billed, uses:st.uses, ...chromeExtrasOf(ch) };
      if (tm.rounds>0){ addFailureTimer(ch, tm); applied.timers.push(tm); }
      chromeTrauma(ch, "failure");   // Decision 356: a Break is trauma, Held is not
      return { ok:true, held:false, row:{ id:def.id, name:txt(def.name), effect:txt(def.effect) }, applied, said };
    } catch (e) { return { ok:false, why:"That couldn't be applied." }; }
  }
  // A DeSynced Condition a timer added comes off when it ends, and a Disoriented one: by id, and only while `cond` says
  // this timer added it (removeCondition keeps that true, so an edited note can't strand it and one arm's timer can't
  // take another limb's). A file from before may still claim one the player cleared by hand, so a Condition another
  // counting row also claims stays.
  function chromeTimerCond(ch, tm){
    if (tm.cond!==true) return;
    const def = sfRow(tm.from), id = def && def.condition, list = ch.trackers && ch.trackers.conditions;
    if (!id || !Array.isArray(list)) return;
    if (failureRows(ch).some(t=>t.cond && (sfRow(t.from) || {}).condition===id)) return;
    const at = list.findIndex(e=>isPlainObj(e) && e.id===id);
    if (at>=0) removeCondition(ch, at);
  }
  // **Cleared early**: a Limb DeSync clears with a TECH Essence Check (TN 8, TH 2). The player says it passed; this takes the timer and its Condition off.
  function clearTimer(ch, index){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ch.trackers)) return { ok:false, why:"That's not running." };
      // `index` is the shared list's, as chromeTimerLines and timers() hand it out.
      const list = timersOf(ch), tm = Number.isInteger(index) ? list[index] : null;
      if (!tm || tm.from===undefined) return { ok:false, why:"That's not running." };
      const def = sfRow(tm.from) || {};
      if (def.offline!=="limb") return { ok:false, why:"Only a DeSync clears early." };
      ch.trackers.timers = list.filter((_, i)=>i!==index);
      chromeTimerCond(ch, tm);
      return { ok:true, name:txt(def.name) };
    } catch (e) { return { ok:false, why:"That's not running." }; }
  }
  // ── EM pulses (Decision 353) ──
  // With a working NCI: EMS absorbs it, 1 a pulse; at 0 it's a System Failure check, said and not written. With none, mechanical chrome ignores
  // it and every unused single-use part is fried (`spent`).
  function emPulse(ch){
    try {
      if (!isPlainObj(ch) || !isPlainObj(ch.trackers)) return { ok:false, why:"Nothing here answers a pulse." };
      if (!chromeLocked(ch)) return { ok:false, why:"Chrome runs once the character is locked." };
      if (nciWorks(ch)){
        const ems = chromeEms(ch);
        if (ems.left<1) return { ok:true, failure:true, check:systemFailureCheck(ch, { pulse:true }) };
        chromeSet(ch, { emsSpent:ems.spent + 1 });
        return { ok:true, absorbed:true, emsLeft:ems.left - 1 };
      }
      const rows = ch.cyberware = cyNormList(ch.cyberware, cyMintRandom), fried = [];
      for (const r of rows){ const v = cyResolve(r); if (cyKnown(v) && v.category!=="nci" && v.singleUse===true && r.spent!==true){ r.spent = true; fried.push(r.rid); } }
      if (!fried.length) return { ok:false, why:"Nothing here answers a pulse." };
      return { ok:true, fried, names:fried.map(rid=>cyRowName(cyResolve(rows.find(r=>r.rid===rid)))) };
    } catch (e) { return { ok:false, why:"Nothing here answers a pulse." }; }
  }
  // EMS back, from 1: never past what was spent.
  function emsRestore(ch, n){
    try {
      const k = wholeNum(n);
      if (k==null || k<1) return { ok:false, why:"Gain back a whole number of EMS, from 1." };
      const ems = chromeEms(ch);
      if (!nciWorks(ch) || ems.spent<1) return { ok:false, why:"EMS is full." };
      const back = Math.min(k, ems.spent);
      chromeSet(ch, { emsSpent:chromeExtrasOf(ch).emsSpent - back });
      return { ok:true, back, emsLeft:ems.left + back };
    } catch (e) { return { ok:false, why:"EMS is full." }; }
  }

  // ── Archetype sheet panels (declared in data; rendered generically) ──
  // A panel with `when` shows only while its write-in mechanic is ticked
  // (Decision 153): "Uses magic" turns on Tolerance and its Exhaustion, and nothing names an id.
  // A panel with `origin` is that specialization's alone (a Draugur's Code).
  // A panel with `perPool` is drawn once per pool the player named (Decision 313): its id and title are the pool's,
  // and it reads as any tracker does. Its `perPool` key is dropped, so no panel carries it.
  const archPanels = ch => {
    const a = archetype(ch);
    const on = mechanicsOn(ch), origins = specializationIds(ch);
    const list = ((a && a.coreMechanic && a.coreMechanic.panels) || []).filter(p=>p && (!p.when || on.includes(p.when)) && (!p.origin || origins.includes(p.origin)))
      .flatMap(p => {
        if (!p.perPool) return [p];
        if (!writeInSpec(ch)) return [];
        return poolsOf(ch).map(pl => { const { perPool, ...rest } = p; return { ...rest, id:pl.id, title:pl.name.trim() || p.title }; });
      });
    // Decision 348: a working NCI is a second way to have TOL's tracker. A panel that already declares `tol` (the Arcanist's, a
    // Custom's with Uses magic) is the one tracker, so the NCI's is added only when none is: never two.
    const tp = cyRules().tolPanel;
    if (tp && !list.some(p=>isPlainObj(p) && p.tol===true) && nciWorks(ch)) list.push({ ...tp });
    return list;
  };
  // Schema 0.35 (Decision 313): the pools a write-in archetype names, `writeIn.pools`. `keptPools` is the one
  // normalizer: migrate() runs it on a file, and every reader runs it again, because an undo can put anything back.
  // A row keeps its id only when the id is `pool-` and eight lowercase letters or digits, unique; at most four.
  // A name is text. The pattern is what keeps a file's id from naming another panel: no data id matches it.
  const POOL_ID = /^pool-[a-z0-9]{8}$/, POOL_MAX = 4;
  const keptPools = raw => {
    const out = [], seen = new Set();
    for (const r of Array.isArray(raw) ? raw : []){
      if (out.length>=POOL_MAX) break;
      if (!isPlainObj(r) || typeof r.id!=="string" || !POOL_ID.test(r.id) || seen.has(r.id)) continue;
      seen.add(r.id); out.push({ id:r.id, name:txt(r.name) });
    }
    return out;
  };
  const poolsOf = ch => keptPools(writeInOf(ch).pools);
  // Free for a new pool: not held in the list, and not a key of trackers.panel (a removed pool's count must never come
  // back onto a new pool, Decision 313).
  const poolIdFree = (ch, id) => {
    if (typeof id!=="string" || !POOL_ID.test(id)) return false;
    const held = Array.isArray(writeInOf(ch).pools) && writeInOf(ch).pools.some(r=>isPlainObj(r) && r.id===id);
    const panel = ch && ch.trackers && isPlainObj(ch.trackers.panel) ? ch.trackers.panel : null;
    return !held && !(panel && Object.prototype.hasOwnProperty.call(panel, id));
  };
  function newPoolId(ch){
    let id;
    do id = `pool-${randomChars(8).toLowerCase()}`; while (!poolIdFree(ch, id));
    return id;
  }
  // The size a player typed for a tracker whose data gives none: a number or nothing.
  const storedMax = (ch, p) => {
    const panel = ch && ch.trackers && isPlainObj(ch.trackers.panel) ? ch.trackers.panel : null;
    const v = panel && isPlainObj(panel[p.id]) ? panel[p.id].max : null;
    return typeof v==="number" && Number.isFinite(v) && v>=0 ? Math.floor(v) : null;
  };
  // The SFR pool a panel sizes by hand: a tracker on the `sfr` resource with no max of its own.
  const playerPool = ch => {
    const p = archPanels(ch).find(x=>x && x.type==="tracker" && x.resource==="sfr" && x.max==null);
    return p ? storedMax(ch, p) : null;
  };
  function panelMax(ch, p){
    if (p.max==="TOL") return derived(ch).TOL;
    if (p.max==="startingSFR"){ const s=sfr(ch); return s && s.value!=null ? s.value : null; }
    if (typeof p.max==="number") return p.max;
    // A pool the player sizes reads its typed number here and in sfr(): both add the hand adjustment (Decision 312).
    const typed = storedMax(ch, p);
    return typed!=null && p.resource==="sfr" ? Math.max(0, typed + adjFor(ch,"SFR")) : typed;
  }
  // A panel's `turnCap` names what caps one round's spend: "rou" is the pool's Rate of Use.
  // A number (or null) only; the round's count is `trackers.<resource>.turn` (Decision 225).
  const panelTurnCap = (ch, p) => {
    if (!p.turnCap || !p.resource) return null;
    const c = p.turnCap==="rou" ? (sfr(ch)||{}).rou : p.turnCap;
    return typeof c==="number" && Number.isFinite(c) && c>=0 ? c : null;
  };
  const turnCount = (ch, p) => {
    const o = p.resource && ch && ch.trackers ? ch.trackers[p.resource] : null;
    const n = isPlainObj(o) ? Number(o.turn) : 0;
    return Number.isFinite(n) && n>0 ? Math.floor(n) : 0;
  };
  // A tracker panel's count. It lives on the panel's own entry, or with
  // `resource` on that resource's tracker (SFR's spend is `trackers.sfr`, which
  // Main reads too). `counts: "down"` shows what's left of the max instead of
  // what's been counted (Decision 135): no panel id is special.
  // `create` is for the writer only: reading a count never adds to the file.
  const panelStore = (ch, p, create) => {
    const t = (ch && ch.trackers) || {};
    if (p.resource && t[p.resource] && typeof t[p.resource]==="object") return { obj:t[p.resource], key:"spent" };
    const panel = t.panel && typeof t.panel==="object" ? t.panel : null;
    if (panel && panel[p.id] && typeof panel[p.id]==="object") return { obj:panel[p.id], key:"value" };
    if (!create) return { obj:{}, key:"value" };
    if (!panel) t.panel = {};
    return { obj: (t.panel[p.id] = { value:0 }), key:"value" };
  };
  // A tracker with `stepsFrom` counts steps whose text the chosen
  // specialization holds under that key ({ need, steps }): Call of the Wild's
  // withdrawal, a column per Origin (Decision 196). It stops at its last step.
  const panelSteps = (ch, p) => {
    if (!p.stepsFrom) return null;
    const w = specializationChosen(ch).map(o=>o[p.stepsFrom]).find(isPlainObj);
    return w ? { need:txt(w.need), steps:(Array.isArray(w.steps) ? w.steps : []).map(txt) } : { need:"", steps:[] };
  };
  function panelTracker(ch, p){
    const max = panelMax(ch, p), s = panelStore(ch, p, false), count = Number(s.obj[s.key])||0;
    const down = p.counts==="down", st = panelSteps(ch, p);
    const out = { count, max, down, shown: down ? (max!=null ? Math.max(0, max-count) : null) : count,
                  manual: p.max==null && max!=null, typed: p.max==null ? storedMax(ch, p) : null, turn: null };
    const cap = panelTurnCap(ch, p);
    if (cap!=null){ const n = turnCount(ch, p); out.turn = { spent:n, cap, at: n>0 && n===cap, past: Math.max(0, n-cap) }; }
    if (st) Object.assign(out, { need:st.need, step: count>0 ? (st.steps[Math.min(count, st.steps.length)-1] || "") : "" });
    return out;
  }
  function adjustPanelTracker(ch, panelId, delta){
    const p = archPanels(ch).find(x=>x.id===panelId && x.type==="tracker");
    if (!p) return { ok:false, why:"That tracker isn't on this sheet." };
    const s = panelStore(ch, p, true);
    const d = Number.isFinite(Number(delta)) ? Math.trunc(Number(delta)) : 0;
    let v = Math.max(0, (Number(s.obj[s.key])||0) + d);
    const max = panelMax(ch, p);
    if (p.stepsFrom && max!=null) v = Math.min(max, v);
    s.obj[s.key] = v;
    // Only this writer counts a round (Decision 225): a +1 adds to it, a -1 takes back from it first.
    // Feeding and the Thirst move the pool through their own writers and never reach here.
    if (p.turnCap && p.resource && s.key==="spent"){
      const was = turnCount(ch, p), turn = Math.max(0, was + (d>0 ? d : -Math.min(was, -d)));
      s.obj.turn = turn;
      return { ok:true, turn, cap:panelTurnCap(ch, p) };
    }
    return { ok:true };
  }
  // ── Sustained powers run (Decision 266, W110) ──
  // A power with `run` ({ sfr: { perRank, plus }, each: "round" }) is started by its player. `trackers.running` holds
  // { id } for each; whether one is really running is `runningPowers`, the one reader: held, in its archetype's
  // `runsIn` form (a toggle panel and the option it needs: the Werewolf's, 0414), and with a `run`. Start and every Turn
  // Reset spend the cost through adjustPanelTracker, the one writer that counts a round (Decision 225), so `turn` and
  // the Rate of Use warning follow. Nothing here names an archetype, a power or a panel: they are all the data's.
  const sfrTrackerPanel = ch => archPanels(ch).find(x=>x && x.type==="tracker" && x.resource==="sfr" && x.turnCap) || null;
  const finiteOr0 = v => typeof v==="number" && Number.isFinite(v) ? v : 0;
  // What a running power costs now: perRank × rank + plus. Null for a power with no `run`.
  function runCost(ch, p){
    if (!p || !isPlainObj(p.run)) return null;
    const s = isPlainObj(p.run.sfr) ? p.run.sfr : {};
    return Math.max(0, Math.floor(finiteOr0(s.perRank) * (Number(p.rank) || 1) + finiteOr0(s.plus)));
  }
  const runEntries = ch => { const t = ch && ch.trackers; return isPlainObj(t) && Array.isArray(t.running) ? t.running.filter(e=>isPlainObj(e) && typeof e.id==="string" && e.id) : []; };
  // The form the archetype's powers need: null when they need none, or the panel and option, and whether it's on.
  function runForm(ch){
    const a = archetype(ch), r = a && a.runsIn;
    if (!isPlainObj(r) || typeof r.panel!=="string" || typeof r.option!=="string") return null;
    const p = archPanels(ch).find(x=>x && x.id===r.panel && x.type==="toggle");
    if (!p) return null;                                    // names no panel on this sheet: it asks for nothing
    const cur = toggleCurrent(ch, p);
    return { panel:r.panel, option:r.option, title:txt(p.title), on: !!cur && cur.name===r.option };
  }
  // Decision 267: the chosen options' starter-power rows that carry an `id` and a `run` (Adaptive Skeleton) or `grants`
  // are powers too, at rank 1. A row is a power only if it has an `id`: the rest of the table is text. Total: a
  // starterPower that isn't an object, or a row that isn't, is skipped.
  function starterDefs(ch){
    let chosen = [];
    try { chosen = specializationChosen(ch); } catch (e) { return []; }
    const out = [];
    for (const o of chosen){
      const rows = isPlainObj(o) && isPlainObj(o.starterPower) && Array.isArray(o.starterPower.rows) ? o.starterPower.rows : [];
      for (const r of rows) if (isPlainObj(r) && typeof r.id==="string" && r.id) out.push({ id:r.id, name:r.augmentation, rank:1, run:r.run, grants:r.grants, starter:true });
    }
    return out;
  }
  // A starter row isn't under `runsIn` (that reads `powers` only): CyberWolf Protocol works in both forms (0414).
  const runnableDefs = ch => archetypePowers(ch).concat(starterDefs(ch)).filter(p=>isPlainObj(p.run));
  const inForm = (form, p) => !form || form.on || p.starter===true;
  const hitRows = p => (p && Array.isArray(p.grants) ? p.grants : []).filter(g=>isPlainObj(g) && g.type==="hitTaken");
  // What Null Field can absorb in all: perRank × rank, a number the data wrote.
  const absorbCap = p => { const g = hitRows(p).find(x=>isPlainObj(x.absorb)); return g ? Math.max(0, Math.floor(finiteOr0(g.absorb.perRank) * (Number(p.rank) || 1) + finiteOr0(g.absorb.plus))) : null; };
  // A stored entry keeps its `used` where it has one (migrate() made it a whole number).
  const keepEntry = e => typeof e.used==="number" && Number.isFinite(e.used) ? { id:e.id, used:nonNegInt(e.used) } : { id:e.id };
  // Each stored entry that is a held power with `run`, in the form it needs. The one place running is decided.
  function runningPowers(ch){
    const form = runForm(ch);
    const defs = runnableDefs(ch).filter(p=>inForm(form, p)), seen = new Set(), out = [];
    for (const e of runEntries(ch)){
      const p = defs.find(x=>x.id===e.id);
      if (!p || seen.has(e.id)) continue;
      seen.add(e.id);
      const cap = absorbCap(p), used = cap==null ? 0 : Math.min(cap, nonNegInt(e.used));
      // Decision 367: the rounds left on a power that counts itself down, read straight from the list (timersOf asks this).
      const tag = timerGrant(p), count = tag && tag.run===true ? rawTimers(ch).find(x=>isPlainObj(x) && x.effect===p.id) : null;
      out.push({ id:p.id, name:txt(p.name), rank:p.rank, sfr:runCost(ch, p), each: p.run.each==="start" ? "start" : "round", cap, used, absorbLeft: cap==null ? null : cap - used,
                 rounds: count && goodRounds(count.rounds) ? count.rounds : null, def:p });
    }
    return out;
  }
  const isRunning = (ch, id) => runningPowers(ch).some(r=>r.id===id);
  const nameOfRunnable = (ch, id) => { const p = archetypePowers(ch).concat(starterDefs(ch)).find(x=>x.id===id); return p ? txt(p.name) : "That power"; };
  // Why Start would refuse, in words the engine writes.
  function startCheck(ch, id){
    if (!ch || !ch.creation || ch.creation.locked!==true) return { ok:false, why:"Powers run once the character is locked.", short:"Locked sheets only" };
    const p = runnableDefs(ch).find(x=>x.id===id);
    if (!p) return { ok:false, why:"That power doesn't run." };
    const name = txt(p.name);
    if (isRunning(ch, id)) return { ok:false, why:`${name} is already running.`, short:"Already running" };
    const form = runForm(ch);
    if (!inForm(form, p)) return { ok:false, why:`${name} works only in ${form.option} Form.`, short:`${form.option} Form only` };
    // Decision 367: a power with a crash (its tag says `after`) waits out the crash.
    const tag = timerGrant(p), crash = tag && tag.after===true ? timersOf(ch).find(t=>t.effect===id) : null;
    if (crash) return { ok:false, why:`${name}'s crash has ${crash.rounds} round${crash.rounds===1 ? "" : "s"} left.`, short:"Crash not over" };
    // Ken, 2026-11-05: Start refuses what the pool can't pay, as Turn Reset stops it (Decision 266).
    const cost = runCost(ch, p), sf = sfr(ch), s = ch.trackers && ch.trackers.sfr;
    const left = sf && sf.value!=null ? Math.max(0, sf.value - nonNegInt(isPlainObj(s) ? s.spent : 0)) : Infinity;
    if (left < cost) return { ok:false, why:`${name} needs ${cost} SFR, ${left} left.`, short:"Not enough SFR" };
    return { ok:true, p };
  }
  // The held sustained powers, for a Start control: what each costs and whether it can start.
  function runnablePowers(ch){
    if (!ch || typeof ch!=="object") return [];
    return runnableDefs(ch).map(p=>{ const c = startCheck(ch, p.id);
      const run = runningPowers(ch).find(r=>r.id===p.id);
      return { id:p.id, name:txt(p.name), rank:p.rank, sfr:runCost(ch, p), each: p.run.each==="start" ? "start" : "round", left: run ? run.absorbLeft : null, running:!!run, can:{ ok:c.ok, why:c.ok ? "" : c.why, short:c.ok ? "" : c.short } }; });
  }
  // The most one power may cost in a round, where the archetype says so (`powerCostCap`, as a panel's `turnCap`).
  const powerCostCap = ch => { const a = archetype(ch), c = a && a.powerCostCap==="rou" ? (sfr(ch)||{}).rou : a && a.powerCostCap;
    return typeof c==="number" && Number.isFinite(c) && c>=0 ? c : null; };
  // A power's own count goes with it (and Start always writes a fresh one, so an old count can't come back).
  function dropRunCount(ch, id){
    const t = ch.trackers;
    if (Array.isArray(t.timers) && t.timers.some(e=>isPlainObj(e) && e.effect===id)) t.timers = t.timers.filter(e=>!(isPlainObj(e) && e.effect===id));
  }
  // `opts.count` writes the power's countdown, if it has one (Decision 367). Only the switched-on encounter passes it.
  function startPower(ch, id, opts){
    const c = startCheck(ch, id);
    if (!c.ok) return c;
    const cost = runCost(ch, c.p), t = ch.trackers;
    t.running = runEntries(ch).filter(e=>e.id!==id).map(keepEntry).concat([{ id }]);   // starting it again starts it empty
    const tag = timerGrant(c.p);
    if (tag && tag.run===true){
      dropRunCount(ch, id);
      const n = opts && opts.count===true ? timerRounds(ch, tag, Number(c.p.rank) || 1) : 0;
      if (n) t.timers = timersOf(ch).concat([{ effect:id, rounds:n }]);
    }
    const panel = sfrTrackerPanel(ch), w = panel && cost>0 ? adjustPanelTracker(ch, panel.id, cost) : null;
    const cap = powerCostCap(ch);
    return { ok:true, name:txt(c.p.name), sfr:cost, turn: w ? w.turn : null, cap: w ? w.cap : null,
             overCap: cap!=null && cost>cap ? { sfr:cost, rou:cap } : null };
  }
  // Stop takes nothing back: the SFR was spent when it was paid (HQ9).
  function stopPower(ch, id){
    const had = runEntries(ch).some(e=>e.id===id);
    if (!had) return { ok:false, why:`${nameOfRunnable(ch, id)} isn't running.` };
    const p = runnableDefs(ch).find(x=>x.id===id), tag = timerGrant(p);
    if (tag && tag.run===true) dropRunCount(ch, id);
    ch.trackers.running = runEntries(ch).filter(e=>e.id!==id).map(keepEntry);
    return { ok:true, name:nameOfRunnable(ch, id) };
  }
  // ── Vitality Surge (Decision 268, W132) ──
  // A power with `surge` ({ hl: { perRank, plus }, sfr: { perHl } }) heals 1 to its HL cap on a press, spending perHl SFR an
  // HL through adjustPanelTracker, never Withering. A running power whose `blocks` names it refuses it. The engine refuses;
  // the button only shows the reason.
  const surgeDefs = ch => archetypePowers(ch).filter(p=>isPlainObj(p.surge));
  const surgePerHl = p => Math.max(0, Math.floor(finiteOr0((isPlainObj(p.surge.sfr) ? p.surge.sfr : {}).perHl)));
  const sfrLeft = ch => { const sf = sfr(ch), s = ch && ch.trackers && ch.trackers.sfr;
    return sf && sf.value!=null ? Math.max(0, sf.value - nonNegInt(isPlainObj(s) ? s.spent : 0)) : Infinity; };
  function surgeMax(ch, p){
    const g = isPlainObj(p.surge.hl) ? p.surge.hl : {}, { hs, room } = _healable(ch);
    const cap = Math.max(0, Math.floor(finiteOr0(g.perRank) * (Number(p.rank) || 1) + finiteOr0(g.plus)));
    return Math.min(cap, hs.hpPer>0 ? Math.ceil(room / hs.hpPer) : 0);
  }
  function surgeCheck(ch, p, hl){
    const name = txt(p.name);
    if (!ch.creation || ch.creation.locked!==true) return { ok:false, why:"Powers run once the character is locked.", short:"Locked sheets only" };
    const blocker = runningPowers(ch).find(r=>Array.isArray(r.def.blocks) && r.def.blocks.includes(p.id));
    if (blocker) return { ok:false, why:`${name} can't be used while ${blocker.name} runs.`, short:`Not while ${blocker.name} runs` };
    const { hs, room } = _healable(ch), max = surgeMax(ch, p);
    if (!hs.damage) return { ok:false, why:"Nothing to heal.", short:"Nothing to heal" };
    if (room<=0) return { ok:false, why:`Only Withering is left, and ${name} can't heal it.`, short:"Only Withering left" };
    const n = hl===undefined ? 1 : (typeof hl==="number" || (typeof hl==="string" && /^\s*\d+\s*$/.test(hl))) ? Number(hl) : NaN;
    if (!Number.isInteger(n) || n<1 || n>max) return { ok:false, why:`Pick 1 to ${max} HL.`, short:`Pick 1 to ${max}` };
    const cost = n * surgePerHl(p), left = sfrLeft(ch);
    if (left < cost) return { ok:false, why:`${name} needs ${cost} SFR, ${left} left.`, short:"Not enough SFR" };
    return { ok:true, n, cost, max };
  }
  // The held powers that surge, for a control: how many HL it can take now and whether it can press.
  function surgeable(ch){
    if (!ch || typeof ch!=="object" || !isPlainObj(ch.trackers)) return [];
    return surgeDefs(ch).map(p=>{ const c = surgeCheck(ch, p);
      return { id:p.id, name:txt(p.name), rank:p.rank, maxHl:surgeMax(ch, p), sfrPerHl:surgePerHl(p), payHl: surgePerHl(p)>0 && Number.isFinite(sfrLeft(ch)) ? Math.floor(sfrLeft(ch) / surgePerHl(p)) : surgeMax(ch, p),
               can:{ ok:c.ok, why:c.ok ? "" : c.why, short:c.ok ? "" : c.short } }; });
  }
  function surgePower(ch, id, hl){
    const p = ch && isPlainObj(ch.trackers) ? surgeDefs(ch).find(x=>x.id===id) : null;
    if (!p) return { ok:false, why:"That power doesn't heal." };
    const c = surgeCheck(ch, p, hl===undefined ? null : hl);   // a press names its count; only surgeable() asks without one
    if (!c.ok) return c;
    const h = _supernaturalHeal(ch, c.n);
    ch.trackers.damage = h.to;
    const panel = sfrTrackerPanel(ch), w = panel && c.cost>0 ? adjustPanelTracker(ch, panel.id, c.cost) : null, cap = powerCostCap(ch);
    return { ok:true, name:txt(p.name), hl:c.n, hp:h.hp, sfr:c.cost, before:h.from, after:h.to, turn: w ? w.turn : null,
             overCap: cap!=null && c.cost>cap ? { sfr:c.cost, rou:cap } : null };
  }
  // Changing the form a power needs clears every held sustained power's entry, whether or not it read as running:
  // leaving it ends them, and entering it starts none, so a stale entry (a hand-edited file) can't run unpaid when
  // the form comes back. Returns the ids that were running and stopped.
  function stopRunningOutsideForm(ch, panelId, option, was, same){
    const a = archetype(ch), r = a && a.runsIn;
    if (!isPlainObj(r) || r.panel!==panelId || same || !isPlainObj(ch.trackers)) return [];
    const defs = new Set(runnableDefs(ch).filter(p=>!p.starter).map(p=>p.id));   // a starter row runs in either form (Decision 267)
    ch.trackers.running = runEntries(ch).filter(e=>!defs.has(e.id)).map(keepEntry);
    return r.option===option ? [] : was.filter(id=>defs.has(id));
  }
  // What a Turn Reset would do to each running power that pays each round, in order: whether the pool covers it,
  // and what the pool had left when its turn came (`left`, null when the sheet knows no pool).
  // A power the player ticked Stop on takes nothing from the pool.
  function resetRunning(ch, stop){
    const gone = Array.isArray(stop) ? stop : [], sf = sfr(ch), s = ch && ch.trackers && ch.trackers.sfr;
    let left = sf && sf.value!=null ? Math.max(0, sf.value - nonNegInt(isPlainObj(s) ? s.spent : 0)) : Infinity;
    return runningPowers(ch).filter(r=>r.each==="round").map(r=>{
      if (gone.includes(r.id)) return Object.assign({ payable:true, left }, r);
      const payable = left >= r.sfr, had = left;
      if (payable) left -= r.sfr;
      return Object.assign({ payable, left:had }, r);
    });
  }
  // The round is already cleared: charge each kept, payable power into the new one; stop the rest.
  function chargeRunning(ch, stop){
    const rows = resetRunning(ch, stop), panel = sfrTrackerPanel(ch), charged = [], stopped = [], drop = new Set();
    for (const r of rows){
      if (stop.includes(r.id)){ drop.add(r.id); stopped.push({ id:r.id, why:"stop" }); }
      else if (!r.payable){ drop.add(r.id); stopped.push({ id:r.id, why:"unpaid" }); }
      else { if (panel && r.sfr>0) adjustPanelTracker(ch, panel.id, r.sfr); charged.push({ id:r.id, sfr:r.sfr }); }
    }
    for (const id of stop) if (!drop.has(id) && runEntries(ch).some(e=>e.id===id)){ drop.add(id); stopped.push({ id, why:"stop" }); }
    if (drop.size) ch.trackers.running = runEntries(ch).filter(e=>!drop.has(e.id)).map(keepEntry);
    return { charged, stopped };
  }
  // The round's SFR count clears (Decision 225): a Turn Reset's first step, and End's. The one place it is written.
  function sfrRoundClear(ch){
    const t = ch.trackers;
    archPanels(ch).forEach(p=>{ if (p && p.type==="tracker" && p.turnCap && p.resource && isPlainObj(t[p.resource])) t[p.resource].turn = 0; });
  }

  // ── The encounter on the sheet (Decisions 359, 360) ──
  // trackers.encounter is null, or exactly { round, from, at }. The names are the sheet's: startEncounter, endEncounter and
  // encounterWrapUp are GM mode's table functions.
  const ENCOUNTER_ROUND_MAX = 999;
  const encounterOpen = ch => isPlainObj(ch) && isPlainObj(ch.trackers) && isPlainObj(ch.trackers.encounter)
    && Number.isInteger(ch.trackers.encounter.round) && ch.trackers.encounter.round>=1;
  const lastSeq = ch => { const a = isPlainObj(ch) && Array.isArray(ch.audit) ? ch.audit : [], e = a[a.length - 1]; return isPlainObj(e) && Number.isFinite(e.seq) ? e.seq : 0; };
  // Decision 361: the roll for Order of Engagement is the first skill row marked `initiative`, its check as Main shows it.
  function initiativeRoll(ch){
    try {
      const row = (D().skills||[]).find(s=>s.initiative===true);
      if (!row) return null;
      const l = skillLine(ch, row.id);
      return { name:txt(row.name), total:l.checkBonus, kickers:l.kickers };
    } catch (e) { return null; }
  }
  function encounterState(ch){
    try {
      const open = encounterOpen(ch);
      const locked = isPlainObj(ch) && isPlainObj(ch.creation) && ch.creation.locked===true;
      const canStart = !locked ? { ok:false, why:"Encounters start once the character is locked." }
        : open ? { ok:false, why:"An encounter is already running." } : { ok:true, why:"" };
      if (!open) return { open:false, round:0, from:0, canStart, running:[], chrome:[], resetDue:false, initiative:null };
      const rr = resolveReset(ch, {});
      const parts = chromeParts(ch), on = new Set(chromeStored(ch, parts).on);
      return { open:true, round:ch.trackers.encounter.round, from:nonNegInt(ch.trackers.encounter.from), canStart,
        running: runningPowers(ch).map(r=>({ id:r.id, name:r.name, sfr:r.sfr, each:r.each })),
        chrome: parts.filter(p=>on.has(p.rid)).map(p=>({ rid:p.rid, name:p.name })),
        resetDue: (!rr.ok || rr.due===true) && lastSeq(ch) > nonNegInt(ch.trackers.encounter.at),
        initiative: initiativeRoll(ch) };
    } catch (e) {
      return { open:false, round:0, from:0, canStart:{ ok:false, why:"Encounters start once the character is locked." }, running:[], chrome:[], resetDue:false, initiative:null };
    }
  }
  // `from` is the Start entry's seq: the commit that holds this call records the next one.
  function encounterStart(ch){
    try {
      const c = encounterState(ch);
      if (!c.canStart.ok) return { ok:false, why:c.canStart.why };
      ch.trackers.encounter = { round:1, from:lastSeq(ch) + 1, at:lastSeq(ch) + 1 };
      return { ok:true, round:1 };
    } catch (e) { return { ok:false, why:"Encounters start once the character is locked." }; }
  }
  // ── What a fight's end does, and what it cost (Decisions 372 and 373) ──
  // An `endsWith` grant says what an effect does when the encounter ends: `when:"used"` applies only if a use was spent; `ask`
  // is the one question the sheet can't answer ("took" a dose, or a "count" of them); `sfr:"rou"` refills the pool by the Rate
  // of Use, `tracker` adds a step, `losesLevels` takes that many Health Levels a dose, and `empties` names the Condition if it
  // takes the last one. A grant with only `text` is said and nothing else.
  const endGrant = def => isPlainObj(def) && Array.isArray(def.grants) ? def.grants.find(g=>isPlainObj(g) && g.type==="endsWith") || null : null;
  const logOf = ch => isPlainObj(ch) && Array.isArray(ch.audit) ? ch.audit : [];
  const encounterOp = e => isPlainObj(e) && Array.isArray(e.patch) ? e.patch.find(o=>isPlainObj(o) && Array.isArray(o.path)
    && o.path.length===2 && o.path[0]==="trackers" && o.path[1]==="encounter") || null : null;
  // The encounter a log entry closed, { round, from }, or null: End's entry and Log session's hold it as it was.
  function closedEncounter(entry){
    const b = (encounterOp(entry) || {}).before;
    return isPlainObj(b) && Number.isInteger(b.round) && b.round>=1 ? { round:b.round, from:nonNegInt(b.from) } : null;
  }
  // The Start entry's place in the log, before `end`: the one at `from` that opened an encounter, never `seq` alone (a cleared
  // log starts again at 1). -1 when it isn't there.
  function startIndex(log, from, end){
    for (let i=end-1;i>=0;i--){
      const e = log[i], op = encounterOp(e);
      if (op && e.seq===from && !isPlainObj(op.before)) return i;
    }
    return -1;
  }
  // Undoes the log one entry at a time, newest first, on a copy without the log, down to (not through) `lo`. `see(i, state)`
  // hears each entry before it's undone, when the copy is the character just after it; `was` hears the state before it.
  function walkLog(ch, lo, see){
    const log = logOf(ch), copy = {};
    for (const k of Object.keys(ch)) if (k!=="audit") copy[k] = ch[k];
    const S = _clone(copy);
    for (let i=log.length-1;i>lo;i--){
      const was = see(i, S);
      const patch = isPlainObj(log[i]) && Array.isArray(log[i].patch) ? log[i].patch : [];
      for (let j=patch.length-1;j>=0;j--){ try { _applyOp(S, patch[j]); } catch (e) { /* a file's op that can't be undone */ } }
      if (was) was(S);
    }
  }
  // Steps as the walk hears them, newest first, added up in the order they happened. A step down takes back only when
  // `back` says it's a correction, and never below none.
  const tallied = (steps, back) => steps.reduceRight((n, d)=>d>0 ? n+d : back(d) ? Math.max(0, n+d) : n, 0);
  // A dose's way back: +1 in Loadout. A strip bought is more than one and corrects nothing.
  const doseBack = d => d===-1;
  const gearCount = (ch, id) => listOf(ch, "gear").reduce((n, o)=>n + (isPlainObj(o) && !o.custom && o.id===id && !isPartMag(o) ? nonNegInt(o.qty) : 0), 0);
  // How many of each of `ids` left the gear since Start: every drop, less each +1 that put one back. {} with no Start in the log.
  function gearGone(ch, ids){
    const out = {};
    if (!ids.length) return out;
    const log = logOf(ch), start = startIndex(log, nonNegInt(ch.trackers.encounter.from), log.length);
    if (start<0) return out;
    const steps = ids.map(()=>[]);
    walkLog(ch, start, (i, S)=>{
      const after = ids.map(id=>gearCount(S, id));
      return was => ids.forEach((id, k)=>steps[k].push(gearCount(was, id) - after[k]));
    });
    ids.forEach((id, k)=>{ const n = tallied(steps[k], doseBack); if (n) out[id] = n; });
    return out;
  }
  const endRow = (id, name, g, took) => ({ key:id, name, text:txt(g.text), ask: g.ask==="took" || g.ask==="count" ? g.ask : "", took,
    sfr:txt(g.sfr), tracker:txt(g.tracker), losesLevels:nonNegInt(g.losesLevels), empties:txt(g.empties), need:"" });
  // What the fight's end does to this character, as it stands: held effects whose `when` is met, and tagged gear carried now or
  // gone since Start. [] with no encounter open.
  function endEffects(ch){
    try {
      if (!encounterOpen(ch)) return [];
      const used = Object.keys(usesOf(ch)).map(useKeyId), out = [], seen = new Set();
      for (const { def, id:heldId } of grantSources(ch, false)){
        const id = txt(isPlainObj(def) && def.id) || heldId, g = endGrant(def);
        if (!g || !id || seen.has(id)) continue;
        seen.add(id);
        if (g.when==="used" && !used.includes(id)) continue;
        const row = endRow(id, txt(g.name) || txt(def.name), g, 0);
        row.need = txt((def.withdrawal || {}).need);      // what a "took" question asks after, in the data's words
        out.push(row);
      }
      const gear = (D().equipment||[]).filter(d=>endGrant(d)), gone = gearGone(ch, gear.map(d=>d.id));
      for (const d of gear){
        if (seen.has(d.id) || (!gone[d.id] && !carriedGear(ch, d.id))) continue;
        out.push(endRow(d.id, txt(d.name), endGrant(d), gone[d.id]||0));
      }
      return out;
    } catch (e) { return []; }
  }
  // The Conditions on that can end with the scene and aren't counting down (those are with the timers), for End's form.
  function sceneConditions(ch){
    try {
      const counting = new Set(timers(ch).filter(t=>t.conditionIndex!=null).map(t=>t.conditionIndex)), out = [], seen = new Set();
      ch.trackers.conditions.forEach((e, i)=>{
        const def = isPlainObj(e) ? conditionById(e.id) : null;
        if (!def || def.endsWithScene!==true || counting.has(i) || seen.has(def.id)) return;
        seen.add(def.id); out.push({ id:def.id, name:txt(def.name) });
      });
      return out;
    } catch (e) { return []; }
  }
  // The armor End's form asks to have wear rolled for: the body armor worn and not scrap, when you took damage or it lost
  // Durability since Start, or it repairs itself after each fight and has something to repair. Null otherwise.
  function wearAsked(ch){
    try {
      if (!encounterOpen(ch)) return null;
      const w = armorState(ch).worn;
      if (!w || w.scrapped) return null;
      if (w.integrityLoss>0 && w.features.some(f=>(featureById(f)||{}).afterEncounter)) return w;
      const log = logOf(ch), start = startIndex(log, nonNegInt(ch.trackers.encounter.from), log.length);
      if (start<0) return w;                                    // the log can't say, so ask: a blank answer is none
      const read = S => { const t = isPlainObj(S.trackers) ? S.trackers : {};
        return [nonNegInt(t.damage), nonNegInt(t.massiveLevels), nonNegInt((listOf(S, "armor")[w.index] || {}).integrityLoss)]; };
      let hit = false;
      walkLog(ch, start, (i, S)=>{ const after = read(S); return was=>{ const before = read(was); if (after.some((v, k)=>v>before[k])) hit = true; }; });
      return hit ? w : null;
    } catch (e) { return null; }
  }
  const DOSES_MAX = 99;
  // Refuel: before a kept power pays. The refill is the Rate of Use, never past what's spent.
  function refill(ch, row, asked, did){
    if (row.sfr!=="rou" || (row.ask && asked[row.key]!==true)) return;
    const panel = sfrTrackerPanel(ch), rou = (sfr(ch)||{}).rou;
    if (!panel || !(rou>0)) return;
    const gain = Math.min(Math.floor(rou), usePool(ch).spent);
    const back = -gain;
    if (gain>0){ adjustPanelTracker(ch, panel.id, back); did.push({ key:row.key, name:row.name, sfr:gain }); }
  }
  // The withdrawal step, never past the tracker's last; then the Health Levels the doses cost.
  function fightEnds(ch, rows, asked, did){
    for (const row of rows){
      if (!row.tracker) continue;
      const p = archPanels(ch).find(x=>x && x.id===row.tracker && x.type==="tracker");
      if (!p) continue;
      const from = panelTracker(ch, p).count;
      adjustPanelTracker(ch, row.tracker, 1);
      did.push({ key:row.key, name:row.name, from, to:panelTracker(ch, p).count });
    }
    for (const row of rows){
      if (!row.losesLevels) continue;
      const n = asked[row.key], doses = Number.isInteger(n) && n>0 ? Math.min(DOSES_MAX, n) : 0;
      if (!doses) continue;
      const hs = hlState(ch);
      if (hs.down || !hs.hpPer) continue;        // already at zero: nothing to lose, nothing past it
      const to = Math.min(hs.capacity, hs.damage + row.losesLevels * doses * hs.hpPer), down = to>=hs.capacity;
      ch.trackers.damage = to;
      if (down && row.empties) addCondition(ch, { id:row.empties });      // refuses when it's on already
      did.push({ key:row.key, name:row.name, hp:to - hs.damage, down });
    }
  }
  // The effects that only have words.
  const saidOnly = (rows, did) => rows.filter(r=>!r.ask && !r.sfr && !r.tracker && !r.losesLevels).forEach(r=>did.push({ key:r.key, name:r.name, text:r.text }));
  // choices: { keep:{ powers, chrome, timers }, asked:{ <effect id>: true | n }, wear:{ difficulty, roll, selfHealCheck,
  // selfHealRoll, noHit }, ended:[condition ids] }. A missing or senseless answer means none. The order, and the only one
  // (Decision 372): what applies is read and the wear checked before any write; the round's SFR clears, Refuel refills, kept
  // powers pay; unkept timers end and give their healing; the ticked Conditions end; chrome's round clears (nothing is billed:
  // only Turn Reset bills); the withdrawal step, then the doses' Health Levels; the uses come back and the encounter closes.
  function encounterEnd(ch, choices){
    try {
      if (!encounterOpen(ch)) return { ok:false, why:"No encounter is running." };
      const keep = isPlainObj(choices) && isPlainObj(choices.keep) ? choices.keep : {};
      const keepP = Array.isArray(keep.powers) ? keep.powers.filter(x=>typeof x==="string") : [];
      const keepC = Array.isArray(keep.chrome) ? keep.chrome.filter(x=>typeof x==="string") : [];
      const keepT = Array.isArray(keep.timers) ? keep.timers.filter(x=>typeof x==="string") : [];
      const rounds = ch.trackers.encounter.round;
      const effects = endEffects(ch), asked = isPlainObj(choices) && isPlainObj(choices.asked) ? choices.asked : {};
      // Wear first: it can refuse, and nothing has been written yet (armorWear writes only when it succeeds).
      let wear = null;
      const w = isPlainObj(choices) && isPlainObj(choices.wear) ? choices.wear : null;
      if (w && [w.roll, w.selfHealCheck, w.selfHealRoll].some(v=>v!=null && v!=="")){
        const worn = armorState(ch).worn;
        if (worn){
          const r = armorWear(ch, worn.index, w);
          if (!r.ok) return { ok:false, why:r.why };
          wear = r;
        }
      }
      const did = [];
      const run = runningPowers(ch), names = Object.fromEntries(run.map(r=>[r.id, r.name]));
      const stopIds = run.map(r=>r.id).filter(id=>!keepP.includes(id));
      sfrRoundClear(ch);
      effects.forEach(row=>refill(ch, row, asked, did));
      const { charged, stopped } = chargeRunning(ch, stopIds);
      // Decision 366: what isn't kept ends here, before chrome's round clears, so a part a timer held is judged without it.
      const counted = endTimers(ch, keepT);
      const ended = isPlainObj(choices) && Array.isArray(choices.ended) ? choices.ended : [], conditionsEnded = [];
      for (const id of new Set(ended.filter(x=>typeof x==="string"))){
        const def = conditionById(id);
        if (!def || def.endsWithScene!==true) continue;
        for (let i=ch.trackers.conditions.length-1;i>=0;i--)
          if (isPlainObj(ch.trackers.conditions[i]) && ch.trackers.conditions[i].id===id){ removeCondition(ch, i); if (!conditionsEnded.includes(def.name)) conditionsEnded.push(txt(def.name)); }
      }
      const parts = chromeParts(ch), st = chromeStored(ch, parts), off = new Set(parts.filter(p=>p.offline).map(p=>p.rid));
      const on = st.on.filter(x=>keepC.includes(x) && !off.has(x));
      ch.trackers.chrome = { on, billed:[], uses:{}, ...chromeExtrasOf(ch) };
      fightEnds(ch, effects, asked, did);
      saidOnly(effects, did);
      const usesCleared = clearUses(ch, ["encounter","scene"]);
      ch.trackers.encounter = null;
      const nm = id => names[id] || nameOfRunnable(ch, id);
      return { ok:true, rounds,
        stopped: stopped.filter(x=>x.why==="stop").map(x=>({ id:x.id, name:nm(x.id) })),
        kept: charged.map(x=>({ id:x.id, name:nm(x.id), sfr:x.sfr })),
        unpaid: stopped.filter(x=>x.why==="unpaid").map(x=>({ id:x.id, name:nm(x.id) })),
        chromeOff: st.on.filter(x=>!on.includes(x)), chromeKept: on,
        timersEnded: counted.names, timersKept: counted.kept, healed: counted.healed, usesCleared, did, wear, conditionsEnded };
    } catch (e) { return { ok:false, why:"No encounter is running." }; }
  }
  // Decision 373: the wrap-up is read back from the log's recorded changes, never from a label, and nothing of it is stored.
  // With no `endSeq` it reads the open encounter so far; with one, the encounter that entry closed. Damage, Massive damage,
  // SAN, LUCK, SFR, Exhaustion and uses add up every rise; Conditions count what came and went; End's own changes aren't
  // the fight's. `ok:false` (with the rounds) when the Start entry isn't in the log. Pure: it works on a copy. Never throws.
  function encounterSummary(ch, endSeq){
    const none = rounds => ({ ok:false, rounds, damage:0, massive:0, san:0, luck:0, sfr:0, exhaustion:0, gained:[], shed:[], uses:[], running:[], took:[] });
    let rounds = 0;
    try {
      const log = logOf(ch), open = endSeq===undefined || endSeq===null;
      let end = log.length, from = 0;
      if (open){
        if (!encounterOpen(ch)) return none(0);
        rounds = ch.trackers.encounter.round; from = nonNegInt(ch.trackers.encounter.from);
      } else {
        for (end=log.length-1; end>=0 && !(log[end] && log[end].seq===endSeq && closedEncounter(log[end])); end--);
        if (end<0) return none(0);
        ({ round:rounds, from } = closedEncounter(log[end]));
      }
      const start = startIndex(log, from, end);
      if (start<0) return none(rounds);
      const tol = tolLeft(ch), tolPanel = tol ? archPanels(ch).find(x=>x && x.id===tol.panelId) : null;
      const gearIds = (D().equipment||[]).filter(d=>endGrant(d)).map(d=>d.id);
      const measure = S => {
        const t = isPlainObj(S.trackers) ? S.trackers : {};
        const sub = k => isPlainObj(t[k]) ? t[k] : {};
        const cond = new Map();
        (Array.isArray(t.conditions) ? t.conditions : []).forEach(e=>{
          const def = isPlainObj(e) ? conditionById(e.id) : null;
          if (!def) return;
          const loc = def.location ? locationById(e.location) : null;
          cond.set(conditionKey(e), txt(def.name) + (loc ? ` (${loc.name})` : ""));
        });
        let exhaustion = 0;
        if (tolPanel && isPlainObj(t.panel)){ const s = panelStore(S, tolPanel, false); exhaustion = nonNegInt(s.obj[s.key]); }
        return { damage:nonNegInt(t.damage), massive:nonNegInt(t.massiveLevels), san:nonNegInt(sub("san").loss), luck:nonNegInt(sub("luck").spent),
          sfr:nonNegInt(sub("sfr").spent), exhaustion, cond, uses:usesOf(S), gear:Object.fromEntries(gearIds.map(id=>[id, gearCount(S, id)])) };
      };
      const totals = { damage:0, massive:0, san:0, luck:0, sfr:0, exhaustion:0 };
      const gained = new Map(), shed = new Map(), used = new Map(), taken = new Map();
      const step = (m, k, d) => { if (!d) return; if (!m.has(k)) m.set(k, []); m.get(k).push(d); };
      // Every key with anything left after its corrections, newest first.
      const left = (m, back) => [...m].map(([k, steps])=>[k, tallied(steps, back)]).filter(([, n])=>n>0);
      const bump = (m, k, n) => m.set(k, (m.get(k)||0) + n);
      let running = open ? runningNow(ch) : [];
      walkLog(ch, start, (i, S)=>{
        if (i===end) running = runningNow(S);      // what was left on after End
        const after = i<end ? measure(S) : null;
        return after && (was=>{
          const before = measure(was);
          for (const k of Object.keys(totals)) if (after[k]>before[k]) totals[k] += after[k] - before[k];
          for (const [k, name] of after.cond) if (!before.cond.has(k)) bump(gained, name, 1);
          for (const [k, name] of before.cond) if (!after.cond.has(k)) bump(shed, name, 1);
          for (const k of new Set([...Object.keys(before.uses), ...Object.keys(after.uses)])) step(used, k, (after.uses[k]||0) - (before.uses[k]||0));
          for (const id of gearIds) step(taken, id, before.gear[id] - after.gear[id]);
        });
      });
      const rows = limitedUses(ch), named = rows.map(r=>r.key);
      return { ok:true, rounds, ...totals,
        // The log is walked newest first; these read in the order they happened.
        gained:[...gained].map(([name, n])=>({ name, n })).reverse(), shed:[...shed].map(([name, n])=>({ name, n })).reverse(),
        // Named and ordered as the sheet draws them; one it no longer holds is named by its id's data.
        uses:left(used, ()=>true).sort((a, b)=>named.indexOf(a[0]) - named.indexOf(b[0])).map(([key, n])=>{
          const r = rows.find(x=>x.key===key), def = (taggedLimits().get(useKeyId(key)) || {}).def;
          return { key, name: r ? r.name : txt(def && def.name) || key, n };
        }),
        running, took: left(taken, doseBack).map(([id, n])=>({ id, name:txt((equipmentById(id)||{}).name), n })) };
    } catch (e) { return none(rounds); }
  }
  // What is still on: running powers, chrome left on, timers that aren't a power's own count, and Conditions.
  function runningNow(S){
    const out = [];
    try {
      runningPowers(S).forEach(r=>out.push(r.name));
      const parts = chromeParts(S), on = new Set(chromeStored(S, parts).on);
      parts.filter(p=>on.has(p.rid)).forEach(p=>out.push(p.name));
      timers(S).filter(t=>!t.run && t.conditionIndex==null).forEach(t=>out.push(t.name));
      conditionState(S).active.forEach(a=>out.push(a.label));
    } catch (e) { /* a copy a file's log made strange: say what was read */ }
    return [...new Set(out)];
  }
  // ── What a power answers a hit with (Decision 267, W132) ──
  // The one reader of a `hitTaken` grant. `immune`: running powers whose grant makes a hit that isn't `magical` nothing.
  // `absorb`: running powers that soak up to a cap of magical damage, with what they have used. `react`: held powers that
  // cost SFR when ticked and take `minus` off a magical hit (a stat's modifier + perRank × rank), with whether the pool
  // can pay now. Nothing else reads the grant; the panels and resolveHit ask here.
  function hitAnswers(ch){
    const out = { immune:[], absorb:[], react:[] };
    if (!ch || typeof ch!=="object") return out;
    for (const r of runningPowers(ch)){
      const rows = hitRows(r.def);
      if (rows.some(g=>g.immune===true)) out.immune.push({ id:r.id, name:r.name });
      if (r.cap!=null && r.absorbLeft>0) out.absorb.push({ id:r.id, name:r.name, cap:r.cap, used:r.used, left:r.absorbLeft, magical: rows.some(g=>isPlainObj(g.absorb) && g.magical===true) });
    }
    const locked = !!ch.creation && ch.creation.locked===true, form = runForm(ch);
    const sf = sfr(ch), s = ch.trackers && ch.trackers.sfr;
    const left = sf && sf.value!=null ? Math.max(0, sf.value - nonNegInt(isPlainObj(s) ? s.spent : 0)) : Infinity;
    const t = statTable(ch);
    for (const p of archetypePowers(ch)){
      const g = isPlainObj(p.react) ? hitRows(p).find(x=>isPlainObj(x.minus)) : null;
      if (!g || !inForm(form, p)) continue;
      const sid = typeof g.minus.stat==="string" ? normStat(g.minus.stat) : null, rank = Number(p.rank) || 1;
      const minus = Math.max(0, Math.floor((sid && t[sid] ? t[sid].mod : 0) + finiteOr0(g.minus.perRank) * rank + finiteOr0(g.minus.plus)));
      const sp = isPlainObj(p.react.sfr) ? p.react.sfr : {};
      const cost = Math.max(0, Math.floor(finiteOr0(sp.perRank) * rank + finiteOr0(sp.plus))), name = txt(p.name);
      const can = !locked ? { ok:false, why:"Powers run once the character is locked.", short:"Locked sheets only" }
        : left < cost ? { ok:false, why:`${name} needs ${cost} SFR, ${left} left.`, short:"Not enough SFR" }
        : { ok:true, why:"", short:"" };
      out.react.push({ id:p.id, name, minus, sfr:cost, can, magical: g.magical===true });
    }
    return out;
  }
  // A Discipline's bought ranks, normalized: an undo or a hand edit can put anything in the map.
  const disciplinesOf = ch => { const m = (((ch||{}).archetypeChoices)||{}).disciplines; return isPlainObj(m) ? m : {}; };
  // Each Discipline with its ranks. `base` is its starting rank, `bought` the CP ranks (each a Boost, Decision
  // 265), `start` base + bought (the creation rank), `rank` that + IP. `cap` is the creation limit on `start`:
  // the Max CP Boost above `base`, or the data's declared ceiling if lower (`capBy` says which). `needs` is the
  // Discipline and rank its first rank wants, from the data's `prerequisite`: `met` reads the creation rank
  // before lock and the full rank, IP included, after it.
  function disciplineRanks(ch){
    const spec = disciplineSpec(ch);
    if (!spec) return [];
    const ceiling = disciplineCap(ch), locked = !!ch.creation && ch.creation.locked===true;
    const rows = (spec.list||[]).map(d=>{
      const base = d.startingRankBy ? (dataPath(ch, d.startingRankBy)||0) : 0;
      const m = disciplinesOf(ch), bought = Object.prototype.hasOwnProperty.call(m, d.id) ? nonNegInt(m[d.id]) : 0;
      const ipe = powerIpeOf(ch, d.id), c = powerBoostCap(ch, base, ceiling);
      // `cap` bounds base + bought, never what IP buys afterwards (Ken, 2026-10-08).
      return { id:d.id, name:d.name, base, bought, ipe, start: base+bought, rank: base+bought+ipe, cap:c.cap, capBy:c.by, needs:null, description:d.description, dataWarning:null };
    });
    (spec.list||[]).forEach((d, i)=>{
      const pre = d.prerequisite;
      if (!isPlainObj(pre)) return;
      const need = rows.find(r=>r.id===pre.discipline);
      if (!need){ rows[i].dataWarning = `${d.name} names a prerequisite Discipline that isn't in the list.`; return; }
      const rank = nonNegInt(pre.rank);
      rows[i].needs = { id:need.id, name:need.name, rank, met: (locked ? need.rank : need.start) >= rank };
    });
    return rows;
  }
  // CP raising (delta 1) or giving back (delta -1) one rank of a Discipline (Decisions 135, 265). Each rank is a
  // Boost; the first rank of one with a prerequisite waits on it. Giving back is never refused while a bought
  // rank is there: a pick the prerequisite no longer covers is named by validate, not blocked here.
  function buyDisciplineRank(ch, id, delta){
    const d = disciplineRanks(ch).find(r=>r.id===id);
    if (!d) return { ok:false, why:"That isn't a Discipline you can raise." };
    const ac = ch.archetypeChoices;
    if (!isPlainObj(ac.disciplines)) ac.disciplines = {};
    if (delta < 0){
      if (d.bought < 1) return { ok:false, why:`There's no CP in ${d.name}.` };
      if (d.bought > 1) ac.disciplines[id] = d.bought - 1; else delete ac.disciplines[id];
      return { ok:true };
    }
    const pl = powerLevel(ch);
    if (!pl) return { ok:false, why:"Pick a Power Level first." };
    if (d.bought >= pl.maxBoost) return { ok:false, why:boostReached(pl) };
    if (d.capBy==="ceiling" && d.start >= d.cap) return { ok:false, why:`${d.name} is at its highest starting rank, ${d.cap}.` };
    if (d.start < 1 && d.needs && !d.needs.met) return { ok:false, why:`${d.name} needs ${d.needs.name} ${d.needs.rank}.` };
    const bal = cp(ch);
    if (bal && bal.left < powerRankCost()) return { ok:false, why:powerShortWhy(bal.left) };
    ac.disciplines[id] = d.bought + 1;
    return { ok:true };
  }
  // Ranks IP bought for one power (Decision 194). An undo can put anything a
  // file's audit holds back into the map, so the read normalizes.
  function powerIpeOf(ch, id){
    const m = (((ch||{}).progression)||{}).powerIpe;
    return isPlainObj(m) && Object.prototype.hasOwnProperty.call(m, id) ? nonNegInt(m[id]) : 0;
  }
  // The archetype's own powers the character holds (Decision 196): every
  // one of its pool (powerPool, below), at rank 1 + what IP bought. An
  // archetype with `powersBought` (a Vampire, a Werewolf: Decisions 200,
  // 215, 240) holds a power if it is granted (`granted: "innate"` and no
  // `origin`: rank 1, nothing spent) or a Base Power is placed in it.
  // Its rank is that start + the CP that raised it + what IP bought. A power
  // with `ranked: false` is held or not, at rank 1, and nothing raises it.
  // `maxRank` is the book's printed maximum, a creation cap: play stops at
  // IPE's 10 (VQ14).
  function archetypePowers(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch)) return [];
    const bought = isPlainObj(a.powersBought), placed = basePowersOf(ch), cpOn = powerCpOf(ch);
    const spliced = splicedPowers(ch);
    return playPool(ch).filter(p=>!bought || isHeld(ch, a, p, placed))
      .map(p=>{ const ranked = p.ranked!==false, ipe = ranked ? powerIpeOf(ch, p.id) : 0;
        // A learned power (Decision 216) has no placement: `|| 0`, or rank is NaN. A Major's pick starts at 1 (Decision 223).
        const start = bought && ranked && !isGranted(a, p) && !spliced.has(p.id) ? (placed[p.id] || 0) : 1, cpR = bought && ranked ? (cpOn[p.id]||0) : 0;
        return Object.assign({}, p, { rank:start+cpR+ipe, start, cp:cpR, ipe, ranked, maxRank: Number(p.maxRank) || null }); });
  }
  // Under `powersBought` a pool power is held if it is granted, a Base Power
  // is placed in it, CP learned it (Decision 264), or IP learned it (Decision 216). The IP is read raw: an
  // unranked power's `ipe` shows as 0, but its learning is still IP in the map.
  // CP on a pool power holds it too (Decision 264): 5 CP learns a power at rank 1. This is the one test for held.
  const isHeld = (ch, a, p, placed) => isGranted(a, p) || placed[p.id] > 0 || powerCpOf(ch)[p.id] > 0 || powerIpeOf(ch, p.id) > 0 || splicedPowers(ch).has(p.id);
  // Whether `powersBought` grants this power outright (Decision 215).
  const isGranted = (a, p) => !!a && isPlainObj(a.powersBought) && a.powersBought.granted==="innate" && !p.origin;
  // The archetype's powers this character could hold: every Innate one (no
  // `origin`) and every one of its chosen specialization's.
  function powerPool(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch)) return [];
    const origins = specializationIds(ch);
    return (Array.isArray(a.powers) ? a.powers : [])
      .filter(p=>isPlainObj(p) && typeof p.id==="string" && p.id && (!p.origin || origins.includes(p.origin)));
  }
  // What the character can hold in play (Decision 223): powerPool plus every power of a specialization a held power
  // opened plus each pick a Major holds. `powerPool` stays the Bloodline it was made with: Base Powers and Admin's
  // prune read that, and place no rank in another's.
  function playPool(ch){
    const base = powerPool(ch);
    if (!archetype(ch) || writeInSpec(ch)) return base;
    const gained = gainedSpecializations(ch), spliced = splicedPowers(ch);
    if (!gained.length && !spliced.size) return base;
    const have = new Set(base.map(p=>p.id));
    return base.concat(otherSpecPowers(ch).filter(p=>(gained.includes(p.origin) || spliced.has(p.id)) && !have.has(p.id)));
  }
  // How many other specializations the held powers open (`gainsSpecialization`), and which are open (Decision 223).
  function specializationAllowance(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch)) return 0;
    const bought = isPlainObj(a.powersBought), placed = basePowersOf(ch);
    return powerPool(ch).filter(p=>!bought || isHeld(ch, a, p, placed)).reduce((n, p)=>n + nonNegInt(p.gainsSpecialization), 0);
  }
  // Only this archetype's other options, once each, up to the allowance. A saved list can hold anything.
  function gainedSpecializations(ch){
    const raw = (((ch||{}).progression)||{}).specializationsGained;
    if (!Array.isArray(raw) || !raw.length || !archetype(ch) || writeInSpec(ch)) return [];
    const opts = specOptionIds(ch), mine = specializationIds(ch), out = [];
    for (const id of raw) if (typeof id==="string" && opts.includes(id) && !mine.includes(id) && !out.includes(id)) out.push(id);
    return out.slice(0, specializationAllowance(ch));
  }
  // The Major that bars opening one, if it's taken.
  const openingBar = ch => majorTakenIds(ch).map(id=>majorById(ch, id)).find(m=>m && isPlainObj(m.prerequisites) && m.prerequisites.noSpecializationGained===true) || null;
  // What the Archetype tab's card shows: how many may open, which have, which could, and what bars it.
  function specializationOpening(ch){
    const a = archetype(ch), allowed = specializationAllowance(ch), gained = gainedSpecializations(ch);
    const mine = specializationIds(ch), name = id => { const o = ((a && a.specialization && a.specialization.options) || []).find(x=>x && x.id===id); return txt(o && o.name) || id; };
    const bar = openingBar(ch);
    const options = allowed > gained.length ? specOptionIds(ch).filter(id=>!mine.includes(id) && !gained.includes(id)).map(id=>({ id, name:name(id) })) : [];
    const bought = a && isPlainObj(a.powersBought), placed = basePowersOf(ch);
    const power = a && !writeInSpec(ch) ? powerPool(ch).find(p=>nonNegInt(p.gainsSpecialization) > 0 && (!bought || isHeld(ch, a, p, placed))) : null;
    return { label:specLabel(ch), allowed, used:gained.length, gained:gained.map(id=>({ id, name:name(id) })), options,
             barredBy: bar ? txt(bar.name) : null, power: power ? { id:power.id, name:txt(power.name), text:txt(power.gainsSpecializationText) } : null,
             canOpen: allowed > gained.length && options.length > 0 && !bar };
  }
  // Opens one other specialization (Decision 223), or refuses and changes nothing.
  function gainSpecialization(ch, id){
    if (!isPlainObj(ch && ch.progression) || specializationAllowance(ch) < 1) return {ok:false, why:"Nothing you hold opens another."};
    const gained = gainedSpecializations(ch);
    if (gained.length >= specializationAllowance(ch)) return {ok:false, why:"You've opened as many as you can."};
    const mine = specializationIds(ch);
    if (typeof id!=="string" || !specOptionIds(ch).includes(id) || mine.includes(id) || gained.includes(id)) return {ok:false, why:`Choose another ${specLabel(ch)}.`};
    const bar = openingBar(ch);
    if (bar) return {ok:false, why:`${txt(bar.name)} bars it.`};
    if (!Array.isArray(ch.progression.specializationsGained)) ch.progression.specializationsGained = [];
    ch.progression.specializationsGained.push(id);
    const o = ((archetype(ch).specialization || {}).options || []).find(x=>x && x.id===id);
    return {ok:true, name:txt(o && o.name) || id};
  }
  // The ranks Base Powers placed, normalized: an undo can put anything a
  // file's audit holds back into the map.
  const basePowersOf = ch => {
    const m = (((ch||{}).archetypeChoices)||{}).basePowers, out = {};
    if (isPlainObj(m)) for (const k of Object.keys(m)){ const n = nonNegInt(m[k]); if (n > 0) out[k] = n; }
    return out;
  };
  // Base Powers (Decisions 200, 240): each takes one power of the chosen
  // specialization, once, at rank 1 (CP raises it to Max Starting Rank, see
  // powerCpState); a power with no ranks takes one to hold. An Innate power is
  // granted, so it is no row: a placement in one is `stray`. Null for an
  // archetype that doesn't buy.
  function basePowerState(ch){
    const a = archetype(ch), spec = a && !writeInSpec(ch) && isPlainObj(a.powersBought) ? a.powersBought : null;
    if (!spec) return null;
    // `cap` is Max Starting Rank, kept for the copy: a row's own cap is 1.
    const count = spec.countBy ? dataPath(ch, spec.countBy) : null, cap = spec.maxRankBy ? dataPath(ch, spec.maxRankBy) : null;
    const placed = basePowersOf(ch), cpOn = powerCpOf(ch), pool = powerPool(ch).filter(p=>!isGranted(a, p)), ids = new Set(pool.map(p=>p.id));
    const rows = pool.map(p=>{
      const ranked = p.ranked!==false;
      // `learned`: CP took this power (Decision 264), so a Base Power can't go in it and it is no open row.
      return { id:p.id, name:txt(p.name), origin:p.origin || null, ranked, placed: placed[p.id] || 0, cap: 1, learned: !placed[p.id] && cpOn[p.id] > 0 };
    });
    const spent = Object.values(placed).reduce((s, n)=>s + n, 0);
    // Ranks placed in a power the character can't hold (another Bloodline's)
    // or one that's granted: validate names them.
    const stray = Object.keys(placed).filter(id=>!ids.has(id)).map(id=>{
      const p = (a.powers||[]).find(x=>x && x.id===id);
      return { id, name: p ? txt(p.name) : id, placed: placed[id] };
    });
    return { count, cap, spent, left: count==null ? null : count - spent, rows, stray };
  }
  // A Base Power placed or taken back, in the wizard. { ok } or { ok, why }.
  // Taking a power's last placement back takes the CP raised on it too, so CP
  // is never left on a power nobody holds.
  function placeBasePower(ch, id, delta){
    const st = basePowerState(ch);
    if (!st) return { ok:false, why:"This archetype doesn't spend Base Powers." };
    const row = st.rows.find(r=>r.id===id);
    const ac = ch.archetypeChoices;
    if (!isPlainObj(ac.basePowers)) ac.basePowers = {};
    const cur = nonNegInt(ac.basePowers[id]), next = cur + (delta < 0 ? -1 : 1);
    if (next < cur){
      if (next > 0) ac.basePowers[id] = next;
      else { delete ac.basePowers[id]; if (isPlainObj(ac.powerCp)) delete ac.powerCp[id]; }
      return { ok:true };
    }
    if (!row){
      const a = archetype(ch), p = (a.powers||[]).find(x=>x && x.id===id);
      return { ok:false, why: p && isGranted(a, p) ? `${txt(p.name)} is yours already. Innate powers aren't bought.` : "That power isn't one you can take." };
    }
    if (row.learned) return { ok:false, why:`You learned ${row.name} with CP. Take those CP back to place a Base Power on it.` };
    if (next > row.cap) return { ok:false, why: row.ranked ? `${row.name} is yours already: a Base Power takes a power once, at rank 1.` : `${row.name} has no ranks.` };
    if (st.left!=null && st.left < 1) return { ok:false, why:"No Base Powers left." };
    ac.basePowers[id] = next;
    return { ok:true };
  }
  // CP on archetype powers (Decision 215): the ranks CP raised on a held,
  // ranked power, normalized like basePowersOf. An undo can put anything a
  // file's audit holds back into the map.
  const powerCpOf = ch => {
    const m = (((ch||{}).archetypeChoices)||{}).powerCp, out = {};
    if (isPlainObj(m)) for (const k of Object.keys(m)){ const n = nonNegInt(m[k]); if (n > 0) out[k] = n; }
    return out;
  };
  const powerCpSpent = ch => {
    const a = archetype(ch);
    if (!a || writeInSpec(ch) || !isPlainObj(a.powersBought)) return 0;
    return Object.values(powerCpOf(ch)).reduce((s, n)=>s + n, 0) * powerRankCost();
  };
  // The rows the Character Points step raises (Decisions 215, 240, 264): every held, ranked archetype power, and
  // every power of the character's own pool it doesn't hold yet, at rank 0, to learn for one rank's CP. A held
  // power with no ranks has no row unless CP learned it (to take back). `start` is the rank before CP (1 granted,
  // the Base Powers placed otherwise, 0 learned or not held), `rank` start + CP at creation. `cap` is the
  // lowest of Max Starting Rank (`powersBought.maxRankBy`), the book's printed maximum and start + Max CP Boost,
  // and `capBy` says whether the ceiling or the Boost limit binds. `learned` is held by CP alone. Held rows come
  // first, in archetypePowers' order, then the unheld by Bloodline or Origin in the data's order.
  function powerCpState(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch) || !isPlainObj(a.powersBought)) return [];
    const msr = a.powersBought.maxRankBy ? dataPath(ch, a.powersBought.maxRankBy) : null, most = typeof msr==="number" ? msr : Infinity;
    const placed = basePowersOf(ch), cpOn = powerCpOf(ch), spliced = splicedPowers(ch);
    const make = (p, held, start, cpR) => {
      const ranked = p.ranked!==false, printed = Number(p.maxRank) || Infinity;
      const c = powerBoostCap(ch, start, ranked ? Math.min(most, printed) : 1);
      return { id:p.id, name:txt(p.name), origin:p.origin || null, ranked, held, learned: held && cpR > 0 && !isGranted(a, p) && !(placed[p.id] > 0) && !spliced.has(p.id),
               start, cp:cpR, rank:start + cpR, cap:c.cap===Infinity ? null : c.cap, capBy:c.by, effect:txt(p.effect), perRank:txt(p.perRank) };
    };
    const rows = [];
    for (const p of archetypePowers(ch)){
      const cpR = cpOn[p.id] || 0, learned = cpR > 0 && !isGranted(a, p) && !(placed[p.id] > 0) && !spliced.has(p.id);
      if (p.ranked) rows.push(make(p, true, learned ? 0 : p.start, cpR));
      else if (learned) rows.push(make(p, true, 0, cpR));
    }
    const heldIds = new Set(archetypePowers(ch).map(p=>p.id)), origins = specializationIds(ch);
    const unheld = powerPool(ch).filter(p=>!heldIds.has(p.id)).map(p=>make(p, false, 0, 0));
    const order = id => { const i = origins.indexOf(id); return i < 0 ? origins.length : i; };
    return rows.concat(unheld.sort((x, y)=>order(x.origin) - order(y.origin)));
  }
  // CP raising (delta 1) or giving back (delta -1) one rank of a power, learning it at rank 1 if it isn't held
  // (Decision 264). Each CP rank is a Boost.
  function buyPowerRank(ch, id, delta){
    const ac = ch.archetypeChoices;
    if (!isPlainObj(ac.powerCp)) ac.powerCp = {};
    const cur = nonNegInt(ac.powerCp[id]);
    if (delta < 0){
      if (cur < 1) return { ok:false, why:"There's no CP in that power." };
      if (cur > 1) ac.powerCp[id] = cur - 1; else delete ac.powerCp[id];
      return { ok:true };
    }
    const row = powerCpState(ch).find(r=>r.id===id);
    if (!row){
      const held = archetypePowers(ch).find(p=>p.id===id);
      return { ok:false, why: held ? `${txt(held.name)} has no ranks.` : "That power isn't one you can take." };
    }
    if (!row.ranked && row.rank >= 1) return { ok:false, why:`${row.name} has no ranks.` };
    const pl = powerLevel(ch);
    if (pl && row.cp >= pl.maxBoost) return { ok:false, why:boostReached(pl) };
    if (row.cap!=null && row.rank >= row.cap) return { ok:false, why:`${row.name} is at its highest starting rank, ${row.cap}.` };
    const bal = cp(ch);
    if (bal && bal.left < powerRankCost()) return { ok:false, why:powerShortWhy(bal.left) };
    ac.powerCp[id] = cur + 1;
    return { ok:true };
  }

  // ── A specialization's creation choices (Decision 200) ──────────────
  // `choices` on a chosen specialization option ask for something at
  // creation: `weapon` (one of `options`, weapon rows, the Ancient Weapon) or
  // `text` (`fields`
  // the player writes, the Code). Stored in archetypeChoices.optionPicks.
  function optionChoiceDefs(ch){
    return specializationChosen(ch).flatMap(o=>(Array.isArray(o.choices) ? o.choices : [])
      .filter(c=>isPlainObj(c) && typeof c.id==="string").map(c=>Object.assign({}, c, { origin:o.id })));
  }
  const optionPickOf = (ch, id) => {
    const m = (((ch||{}).archetypeChoices)||{}).optionPicks;
    return isPlainObj(m) && Object.prototype.hasOwnProperty.call(m, id) ? m[id] : undefined;
  };
  // Each choice with what's chosen: `value` is an option's id (or null), or
  // for text, each field's words. `option` is the chosen option's row.
  function optionChoices(ch){
    return optionChoiceDefs(ch).map(c=>{
      const v = optionPickOf(ch, c.id), opts = Array.isArray(c.options) ? c.options : [];
      if (c.type==="text"){
        const w = isPlainObj(v) ? v : {};
        const fields = (Array.isArray(c.fields) ? c.fields : []).filter(isPlainObj).map(f=>({ id:txt(f.id), name:txt(f.name), prompt:txt(f.prompt), value:txt(w[f.id]) }));
        return Object.assign({}, c, { fields, done: fields.every(f=>f.value.trim()) });
      }
      const ids = opts.map(o=>typeof o==="string" ? o : (isPlainObj(o) ? o.id : null));
      const value = typeof v==="string" && ids.includes(v) ? v : null;
      const option = value==null ? null : opts.find(o=>isPlainObj(o) && o.id===value);
      return Object.assign({}, c, { value, option: option || null, done: value!=null });
    });
  }
  // Setting one. A text choice takes a field id and its words; any other an
  // option's id.
  function setOptionPick(ch, choiceId, value, fieldId){
    const c = optionChoiceDefs(ch).find(x=>x.id===choiceId);
    if (!c) return { ok:false, why:"That isn't a choice your character has." };
    const ac = ch.archetypeChoices;
    if (!isPlainObj(ac.optionPicks)) ac.optionPicks = {};
    if (c.type==="text"){
      if (!(Array.isArray(c.fields) ? c.fields : []).some(f=>f && f.id===fieldId)) return { ok:false, why:"That isn't one of its fields." };
      const w = isPlainObj(ac.optionPicks[c.id]) ? ac.optionPicks[c.id] : (ac.optionPicks[c.id] = {});
      w[fieldId] = txt(value);
      return { ok:true };
    }
    const ids = (Array.isArray(c.options) ? c.options : []).map(o=>typeof o==="string" ? o : (isPlainObj(o) ? o.id : null));
    if (!ids.includes(value)) return { ok:false, why:"That isn't one of its options." };
    ac.optionPicks[c.id] = value;
    return { ok:true };
  }

  // ── Weapons an archetype gives (Decision 200) ───────────────────────
  // `naturalWeapons` on the archetype: one a trait gives (Fangs of the
  // Fallen's bite), one a held power gives (`power`, plus `perRank` damage
  // for each rank past the first), and one a creation choice names
  // (`choice`: its option row is the weapon). `offWhen` names a toggle
  // option that silences it. Computed like the form's.
  function archetypeWeapons(ch){
    const a = archetype(ch);
    if (!a || writeInSpec(ch) || !Array.isArray(a.naturalWeapons)) return [];
    const held = archetypePowers(ch), picks = optionChoices(ch);
    const out = [];
    for (const w of a.naturalWeapons.filter(isPlainObj)){
      let src = w, power = null;
      if (w.power){ power = held.find(p=>p.id===w.power); if (!power) continue; }
      if (w.choice){ const c = picks.find(x=>x.id===w.choice); if (!c || !isPlainObj(c.option)) continue; src = c.option; }
      let dmg = src.damage;
      const m = /^\s*([A-Za-z]+)\s*\+\s*(\d+)\s*$/.exec(String(dmg==null ? "" : dmg));
      if (power && m && Number(w.perRank)) dmg = `${m[1]}+${Number(m[2]) + Number(w.perRank) * Math.max(0, power.rank - 1)}`;
      const kind = naturalKind(src.kind), d = weaponDamage(ch, dmg), skill = naturalSkill(ch, src.skill, kind);
      const off = isPlainObj(w.offWhen) && (()=>{ const p = archPanels(ch).find(x=>x.id===w.offWhen.panel && x.type==="toggle");
        const cur = p && toggleCurrent(ch, p); return !!cur && cur.name===w.offWhen.option; })();
      const extra = [src.reach && `Reach ${src.reach}`, src.parry && `Parry ${src.parry}`].filter(Boolean).map(txt);
      out.push({ name:txt(src.name), kind, parry:txt(src.parry) || null, from:txt(w.from), skill: skill ? skill.def.name : "", skillId: skill ? skill.def.id : null, attack: skill && !off ? skill.checkBonus : null,
                 damageType: txt(src.damageType) || null, damage: off ? null : d.value, damageFormula: off ? null : d.formula, rank: power ? power.rank : null,
                 tags:(Array.isArray(src.tags) ? src.tags : []).filter(t=>typeof t==="string"), extra,
                 off: !!off, offText: off ? txt(w.offWhen.text) : "", bonuses:[], conditional:[] });
      // A natural row gets its power marks once, in naturalAttacks; the Ancient Weapon (no kind) here.
      if (!kind){
        const row = out[out.length-1];
        row.conditional = applyAttackMods(row, attackMods(ch, { kind:null, melee: skill ? skill.def.melee===true : null, category:null, off:row.off }));
      }
    }
    return out;
  }

  // ── Natural attacks (Decision 290) ────────────────────────────────────
  // One group, one count: a Werewolf's form lines, an archetype's natural lines (a Vampire's bite and claws) and the Fists every
  // character has. Built from formView and archetypeWeapons, never a third computation, so Main and print can't disagree. The
  // Ancient Weapon is in archetypeWeapons with no `kind`: carried, never in the group. Total: any character, always the shape.
  function naturalAttacks(ch){
    const R = naturalRules() || {};
    const out = { perRound:2, addedBy:[], heading:"", each:"", rules:"", more:"", lines:[] };
    let n = Number.isInteger(R.perRound) && R.perRound>=1 ? R.perRound : 2;
    for (const a of Array.isArray(R.addedBy) ? R.addedBy : []){
      const def = isPlainObj(a) && typeof a.advantage==="string" ? advById(a.advantage) : null;
      const rank = def ? nonNegInt(heldRank(ch, "advantage", def.id)) : 0, per = isPlainObj(a) ? nonNegInt(a.perRank) : 0;
      if (!def || !rank || !per) continue;
      out.addedBy.push({ name:txt(def.name), rank, plus:rank*per });
      n += rank*per;
    }
    out.perRound = n;
    if (Array.isArray(R.kinds)){
      const added = out.addedBy.map(a=>`${a.name} +${a.plus}`).join(", ");
      const head = fillTag(R.headingText, { n }), tail = added ? fillTag(R.addedText, { added }) : null;
      out.heading = head ? (tail ? `${head} ${tail}` : head) : "";
      out.each = txt(R.eachText); out.rules = txt(R.rulesText); out.more = txt(R.moreText);
    }
    const sources = [];
    const f = formView(ch);
    if (f) f.weapons.filter(w=>w.kind).forEach(w=>sources.push(Object.assign({ source:"form", from:txt(f.name), off:false, offText:"", extra:[], rank:null }, w)));
    archetypeWeapons(ch).filter(w=>w.kind).forEach(w=>sources.push(Object.assign({ source:"archetype" }, w)));
    // Decision 358: chrome whose attack names a natural kind (a claw, a fist) is in the group, from the part, under the one count.
    chromeAttacks(ch).filter(w=>w.kind).forEach(w=>sources.push(w));
    const fx = isPlainObj(R.fists) ? R.fists : null, fk = fx && naturalKind(fx.kind);
    if (fk){
      const d = weaponDamage(ch, fx.damage), sk = naturalSkill(ch, fx.skill, fk);
      sources.push({ source:"fists", name:txt(fx.name), kind:fk, from:"", skill: sk ? sk.def.name : "", skillId: sk ? sk.def.id : null,
        attack: sk ? sk.checkBonus : null, damage:d.value, damageFormula:d.formula, damageType: txt(fx.damageType) || null,
        tags:[], extra:[], rank:null, off:false, offText:"" });
    }
    const marks = traitGrants(ch, "attackTag").filter(({ g })=>g.natural===true && typeof g.tag==="string" && g.tag && Array.isArray(g.skills));
    out.lines = sources.map(w=>{
      const line = Object.assign({}, w, { tags: Array.isArray(w.tags) ? w.tags.slice() : [] });
      const sk = line.skillId ? skillById(line.skillId) : null;
      // A power that runs may change the damage type, so it goes first and a worn kinetic bonus no longer reaches a Spirit claw.
      const mods = attackMods(ch, { kind:line.kind, melee:true, category:null, off:line.off });
      const swap = mods.applied.find(a=>a.damageType);
      if (swap) line.damageType = swap.damageType;
      if (!line.off) applyBonusesFor(ch, { melee: sk ? sk.melee===true : null, damageClass: classOfType(byDamageTypeName(line.damageType)) }, line, []);
      else line.bonuses = [];
      // A mark (Death Touch) names the Skills it answers to. On a line rolled with one it just reads; on a line rolled with another
      // it still shows, saying what it takes: the Skill and what that Skill would total (Ken, 2026-11-15).
      line.conditional = line.off ? [] : marks.map(({ g, name })=>{
        const from = txt(g.name) || name, applies = g.skills.includes(line.skillId);
        const alt = applies ? null : g.skills.find(id=>typeof id==="string" && skillById(id));
        if (!applies && !alt) return null;
        const sl = alt ? skillLine(ch, alt) : null, n = sl ? (sl.checkBonus<0 ? `−${Math.abs(sl.checkBonus)}` : `+${sl.checkBonus}`) : null;
        const text = applies ? fillTag(R.markText, { tag:g.tag, from }) : fillTag(R.markAltText, { tag:g.tag, from, skill: sl.def.name, n });
        return text ? { tag:g.tag, from, applies, text } : null;
      }).filter(Boolean).concat(applyAttackMods(line, mods));
      return line;
    });
    return out;
  }

  // ── Feeding (Decision 201) ──────────────────────────────────────────
  // A `feed` panel refills the resource it names (`trackers.<resource>.spent`
  // counts down from the SFR max): each kind's `perHL` for every HL drained,
  // never past the max, and never past `upToShare` of it (stored blood) once
  // there. `unfed` takes `share` of RoU. At `low.at` (RoU) or under, `low` speaks.
  const feedPanel = (ch, panelId) => archPanels(ch).find(x=>x.id===panelId && x.type==="feed") || null;
  function feedView(ch, p){
    const s = sfr(ch), max = s && s.value!=null ? s.value : null, rou = s && typeof s.rou==="number" ? s.rou : null;
    const store = (ch.trackers||{})[p.resource], spent = nonNegInt(isPlainObj(store) ? store.spent : 0);
    const current = max==null ? null : Math.max(0, max - spent);
    // Decision 223: a taken Major can add to a kind's `perHL` and raise its `upToShare`; `by` names it.
    const gf = grants(ch).feed;
    const kinds = (Array.isArray(p.kinds) ? p.kinds : []).filter(k=>isPlainObj(k) && typeof k.id==="string").map(k=>{
      const g = Object.prototype.hasOwnProperty.call(gf, k.id) ? gf[k.id] : null;
      const share = Math.min(1, Math.max(Number(k.upToShare) || 0, g ? g.upToShare : 0));
      return { id:k.id, name:txt(k.name), text:txt(k.text), perHL: nonNegInt(k.perHL) + (g ? g.perHL : 0),
        upTo: max!=null && share > 0 ? Math.floor(max * share) : max, by: g ? g.by.slice() : [] };
    });
    const u = isPlainObj(p.unfed) ? p.unfed : null;
    const unfed = u && rou!=null ? { label:txt(u.label), amount: Math.floor(rou * (Number(u.share)||0)) } : null;
    // A day without rest takes the day's Thirst and `plus` more (Decision 215).
    const r = isPlainObj(p.unrested) ? p.unrested : null;
    const unrested = r && rou!=null ? { label:txt(r.label), text:txt(r.text), amount: Math.floor(rou * (Number(r.share)||0)) + nonNegInt(r.plus) } : null;
    const L = isPlainObj(p.low) ? p.low : null;
    const low = !!L && L.at==="rou" && current!=null && rou!=null && current <= rou;
    return { current, max, rou, kinds, unfed, unrested, low, lowName: low ? txt(L.name) : "", lowText: low ? txt(L.text) : "", unit:txt(p.unit) };
  }
  // What feeding on `hl` HL of a kind gives back, before it's done.
  function feedGain(ch, panelId, kindId, hl){
    const p = feedPanel(ch, panelId);
    if (!p) return { ok:false, why:"Feeding isn't on this sheet." };
    const v = feedView(ch, p), k = v.kinds.find(x=>x.id===kindId);
    if (!k) return { ok:false, why:"Choose what you're feeding on." };
    const n = Number(hl);
    if (!Number.isInteger(n) || n < 1) return { ok:false, why:"Enter the HL drained, 1 or more." };
    if (v.max==null) return { ok:false, why:"Your SFR has no maximum yet." };
    const gain = Math.max(0, Math.min(k.perHL * n, k.upTo - v.current));
    return { ok:true, gain, kind:k, hl:n, capped: gain < k.perHL * n, upTo:k.upTo };
  }
  function feed(ch, panelId, kindId, hl){
    const g = feedGain(ch, panelId, kindId, hl);
    if (!g.ok) return g;
    const p = feedPanel(ch, panelId), t = ch.trackers;
    if (!isPlainObj(t[p.resource])) t[p.resource] = { spent:0 };
    // Spend past the max (a max that fell since) counts as empty, not deeper.
    const max = feedView(ch, p).max;
    t[p.resource].spent = Math.max(0, Math.min(nonNegInt(t[p.resource].spent), max) - g.gain);
    return g;
  }
  // A full day without feeding. The pool stops at empty.
  function goUnfed(ch, panelId){
    const p = feedPanel(ch, panelId);
    if (!p) return { ok:false, why:"Feeding isn't on this sheet." };
    const v = feedView(ch, p);
    if (!v.unfed || v.max==null) return { ok:false, why:"Your SFR has no maximum yet." };
    const t = ch.trackers;
    if (!isPlainObj(t[p.resource])) t[p.resource] = { spent:0 };
    const lost = Math.min(v.unfed.amount, v.current);
    t[p.resource].spent = nonNegInt(t[p.resource].spent) + lost;
    return { ok:true, lost };
  }
  // A day without rest. Pressed instead of A day unfed: its amount already
  // holds the day's Thirst. The pool stops at empty.
  function goUnrested(ch, panelId){
    const p = feedPanel(ch, panelId);
    if (!p) return { ok:false, why:"Feeding isn't on this sheet." };
    const v = feedView(ch, p);
    if (!v.unrested || v.max==null) return { ok:false, why:"Your SFR has no maximum yet." };
    const t = ch.trackers;
    if (!isPlainObj(t[p.resource])) t[p.resource] = { spent:0 };
    const lost = Math.min(v.unrested.amount, v.current);
    t[p.resource].spent = nonNegInt(t[p.resource].spent) + lost;
    return { ok:true, lost };
  }
  // The archetype's Base Powers and Max Starting Rank, read off the scaling
  // row for the Character tab. Null when the row has neither.
  function powerAllowance(ch){
    const row = scalingRow(ch);
    if (!row || (row.basePowers==null && row.maxStartingRank==null)) return null;
    return { basePowers: typeof row.basePowers==="number" ? row.basePowers : null,
             maxStartingRank: typeof row.maxStartingRank==="number" ? row.maxStartingRank : null };
  }
  // Every power the character holds that has a rank, and so can be raised:
  // Disciplines (rank 0 is one not yet trained), the archetype's own powers,
  // then the character's own written powers, rank 1 at creation (XQ2:
  // creation's powers are free).
  function powerRanks(ch){
    const ds = disciplineRanks(ch).map(d=>({ id:d.id, name:d.name, kind:"discipline", rank:d.rank, ipe:d.ipe }));
    const arch = archetypePowers(ch).map(p=>({ id:p.id, name:p.name, kind:"archetype", rank:p.rank, ipe:p.ipe, maxRank:p.maxRank, ranked:p.ranked, origin:p.origin || null }));
    const own = ownPowers(ch).filter(p=>p.id).map(p=>{ const ipe = powerIpeOf(ch, p.id);
      return { id:p.id, name:p.name || "Unnamed power", kind:"written", rank:1+ipe, ipe }; });
    // The pool's powers it doesn't hold yet, at rank 0, for Learn a new power
    // (Decision 216). The modal lists them; archetypeContent never does.
    const a = archetype(ch), placed = basePowersOf(ch);
    const learn = isPlainObj(a && a.powersBought) ? playPool(ch).filter(p=>!isHeld(ch, a, p, placed)).map(p=>
      ({ id:p.id, name:p.name, kind:"archetype", rank:0, ipe:0, maxRank:Number(p.maxRank) || null, ranked:p.ranked!==false, learn:true, origin:p.origin || null })) : [];
    return [...ds, ...arch, ...learn, ...own];
  }

  // ── A write-in archetype (Decision 153) ─────────────────────────────
  // An archetype that declares `writeIn` has no content of its own: the
  // character writes it in archetypeChoices.writeIn and keeps its powers in
  // `powers`. Every reader normalizes what it reads, since an undo can put
  // anything a file's audit holds back into these fields.
  const txt = v => typeof v==="string" ? v : "";
  const isPlainObj = o => !!o && typeof o==="object" && !Array.isArray(o);
  const textRow = r => ({ name:txt(r.name), description:txt(r.description) });
  const textRows = v => (Array.isArray(v) ? v : []).filter(isPlainObj).map(textRow);
  // `boughtWithCp` (schema 0.21, Decision 216): creation's CP paid for this row.
  const powerRow = r => ({ id:txt(r.id), custom:true, name:txt(r.name), uses:txt(r.uses), effect:txt(r.effect), notes:txt(r.notes), boughtWithCp:r.boughtWithCp===true });
  // The mechanics a character ticked, of those its archetype offers.
  function mechanicsOn(ch){
    const spec = writeInSpec(ch);
    if (!spec) return [];
    const offered = (spec.mechanics||[]).map(m=>m.id), ticked = writeInOf(ch).mechanics;
    return Array.isArray(ticked) ? offered.filter(id=>ticked.includes(id)) : [];
  }
  // What the wizard offers a write-in archetype: its checkboxes, each with
  // whether it's ticked, and what a power might spend. Null for any other.
  function writeInOptions(ch){
    const spec = writeInSpec(ch);
    if (!spec) return null;
    const on = mechanicsOn(ch);
    // A named pool is a suggestion in a power's Uses while its mechanic is ticked (Decision 313): trimmed, no blanks, no repeats.
    const names = on.includes("pools") ? poolsOf(ch).map(p=>p.name.trim()).filter(Boolean) : [];
    return { mechanics:(spec.mechanics||[]).map(m=>({ id:m.id, label:m.label, note:m.note||"", on:on.includes(m.id) })),
             powerUses:[...new Set([...(spec.powerUses||[]), ...names])],
             classifications:(D().classifications||[]).slice() };
  }
  // The panel gate (the write-in archetype's Add power, the wizard's blank
  // row). Reading, Improve, Remove and addCustomPower are open to every
  // archetype (Decision 216).
  const hasPowers = ch => archPanels(ch).some(p=>p.type==="powers");
  const ownPowers = ch => listOf(ch, "powers").filter(isPlainObj).map(powerRow);
  // As read for display: each with its rank, 1 + what IP bought (Decision 194).
  const rankedOwnPowers = ch => ownPowers(ch).map(p=>Object.assign(p, { rank: 1 + powerIpeOf(ch, p.id) }));
  // The one reader for what an archetype is, whichever kind: the Archetype
  // tab, the wizard card, the header, the roster and print all draw this.
  function archetypeContent(ch){
    const a = archetype(ch);
    if (!a) return null;
    const c = classification(ch), spec = writeInSpec(ch), w = writeInOf(ch);
    const text = spec && c && c.writeIn ? txt(w.classificationText).trim() : "";
    const cls = c ? { id:c.id, name:c.name, text } : null;
    // A power or vulnerability with an `origin` belongs to that
    // specialization alone (a Forge Fang's EMP): the others never see it.
    const origins = specializationIds(ch);
    if (!spec) return { writeIn:false, name:a.name, description:a.summary||null, status:a.status, classification:cls,
      traits:a.baselineTraits||[], powers:[...archetypePowers(ch), ...rankedOwnPowers(ch)], powersText:txt(a.powersText),
      vulnerabilities:(a.vulnerabilities||[]).filter(v=>!v || !v.origin || origins.includes(v.origin)) };
    const desc = txt(w.description).trim();
    return { writeIn:true, name:txt(w.name).trim() || a.name, description:desc || null, status:a.status, classification:cls,
      traits:textRows(w.traits), powers:rankedOwnPowers(ch), powersText:"", vulnerabilities:textRows(w.vulnerabilities) };
  }
  // A power row's id is local to the character, so the IP journal can name
  // the row a spend bought. Never reissued within one character.
  function newPowerId(ch){
    const held = new Set(listOf(ch, "powers").map(p=>p && p.id));
    let id;
    do id = `pw-${randomChars(8)}`; while (held.has(id));
    return id;
  }
  // What rewriting a power costs (Decision 154), the price the GM names: a
  // whole number of IP, at least 1, and IP enough to pay it. `free` is
  // Admin's adding one: blank or 0 is allowed, for what creation missed.
  // { cost } or { why }.
  function powerCost(ch, raw, free){
    const blank = raw==null || String(raw).trim()==="";
    if (blank && free) return { cost:0 };
    if (blank) return { why:"A power costs IP in play. Enter what your GM says it costs." };
    const cost = Number(raw);
    if (!Number.isInteger(cost) || cost < 0) return { why:"An IP cost is a whole number." };
    if (cost < 1 && !free) return { why:"A power costs at least 1 IP in play. Admin adds one free." };
    if (cost && ipState(ch).available < cost) return { why:`Not enough IP (need ${cost}).` };
    return { cost };
  }
  const spendOnPower = (ch, cost, id, name, note) => {
    if (cost) ch.progression.ip.log.push({ date:new Date().toISOString(), kind:"spend", amount:cost,
      targetType:"power", targetId:id, name, note:txt(note) });
  };
  // A new power in play is 0450's flat price (Decision 194), not one the GM
  // names, as Decision 154 had it.
  function newPowerCost(ch){
    const cost = D().ip.powerIncreaseCost.newPower;
    return ipState(ch).available < cost ? { why:`Not enough IP (need ${cost}).` } : { cost };
  }
  // A power is written, and audited by the caller's commit(), with its IP
  // cost as a journal spend: one commit, one Undo. Admin's `free` adds one at
  // no cost, or at a cost Admin types.
  function addPower(ch, input, { free=false }={}){
    if (!hasPowers(ch)) return { ok:false, why:"Powers aren't on this sheet." };
    const i = isPlainObj(input) ? input : {}, name = txt(i.name).trim();
    if (!name) return { ok:false, why:"Give the power a name." };
    const c = free ? powerCost(ch, i.cost, true) : newPowerCost(ch);
    if (c.why) return { ok:false, why:c.why };
    const row = powerRow({ id:newPowerId(ch), name, uses:txt(i.uses).trim(), effect:i.effect, notes:i.notes });
    if (!Array.isArray(ch.powers)) ch.powers = [];
    ch.powers.push(row);
    spendOnPower(ch, c.cost, row.id, name, i.note);
    return { ok:true, id:row.id, cost:c.cost };
  }
  // A custom power (Decision 216): something a GM grants that no book lists, a
  // name and a description, open to every archetype. Three prices, two doors:
  // in play it is 0450's new-power price in IP, or on Admin whatever cost Admin
  // types (blank is free); at creation (not locked) it is one power rank's CP,
  // marked `boughtWithCp`, or free with `free`, a GM's grant. In play the
  // spend is a journal entry, so the commit is one Undo.
  function addCustomPower(ch, input, { admin=false, creation=false }={}){
    const locked = ch.creation && ch.creation.locked===true;
    if (creation && locked) return { ok:false, why:"This character is locked. Custom powers are added in play." };
    if (creation && (writeInSpec(ch) || !cp(ch))) return { ok:false, why:"Custom powers aren't bought with Character Points here." };
    if (!creation && !locked) return { ok:false, why:"Custom powers are added in play, once the character is locked." };
    const i = isPlainObj(input) ? input : {}, name = txt(i.name).trim();
    if (!name) return { ok:false, why:"Give the power a name." };
    let cost = 0, boughtWithCp = false;
    if (creation){
      if (i.free!==true){
        const bal = cp(ch);
        if (bal && bal.left < powerRankCost()) return { ok:false, why:powerShortWhy(bal.left) };
        boughtWithCp = true;
      }
    } else {
      const c = admin ? powerCost(ch, i.cost, true) : newPowerCost(ch);
      if (c.why) return { ok:false, why:c.why };
      cost = c.cost;
    }
    const row = powerRow({ id:newPowerId(ch), name, effect:i.effect, boughtWithCp });
    if (!Array.isArray(ch.powers)) ch.powers = [];
    ch.powers.push(row);
    spendOnPower(ch, cost, row.id, name, i.note);
    return { ok:true, id:row.id, cost: creation ? (boughtWithCp ? powerRankCost() : 0) : cost };
  }
  // Decision 154: in play a power's name, uses and effect change only by
  // improving it, for IP; Admin edits them in place. Notes are the player's.
  // The new words and the spend are one commit, one Undo.
  function improvePower(ch, id, input){
    const p = listOf(ch, "powers").find(x=>isPlainObj(x) && x.id===id);
    if (!p) return { ok:false, why:"That power isn't on this sheet." };
    const i = isPlainObj(input) ? input : {};
    const next = { name:txt(i.name).trim(), uses:txt(i.uses).trim(), effect:txt(i.effect) };
    if (!next.name) return { ok:false, why:"Give the power a name." };
    if (["name","uses","effect"].every(k=>next[k]===txt(p[k]))) return { ok:false, why:"Nothing changed. Rewrite its name, uses or effect to improve it." };
    const c = powerCost(ch, i.cost, false);
    if (c.why) return { ok:false, why:c.why };
    Object.assign(p, next);
    spendOnPower(ch, c.cost, p.id, next.name, i.note);
    return { ok:true, cost:c.cost };
  }
  // A blank row for the wizard's powers editor, where the player types into
  // it (XQ2: creation's powers are free). Play adds powers through addPower.
  function newPower(ch){
    if (!hasPowers(ch)) return { ok:false, why:"Powers aren't on this sheet." };
    const row = powerRow({ id:newPowerId(ch) });
    if (!Array.isArray(ch.powers)) ch.powers = [];
    ch.powers.push(row);
    return { ok:true, id:row.id };
  }
  // Removing a power leaves its IP spend in the journal: IP spent stays spent,
  // and versionCheck says the power is gone. The ranks it bought go with it.
  function removePower(ch, id){
    const list = listOf(ch, "powers"), at = list.findIndex(p=>p && p.id===id);
    if (at < 0) return { ok:false, why:"That power isn't on this sheet." };
    list.splice(at, 1);
    const m = ((ch||{}).progression||{}).powerIpe;
    if (isPlainObj(m)) delete m[id];
    return { ok:true };
  }

  // ════ AUDIT TRAIL & UNDO ═════════════════════════════════════════════
  // A reversible record of every play/admin action, stored on ch.audit. Each
  // entry is { seq, date, kind, label, patch }, where patch is a compact diff
  // (scalars by path; arrays as append / removeAt / set) sufficient to restore
  // the prior state. Undo is last-in-first-out: it pops the most recent entry
  // and applies its inverse. Older mistakes are corrected in Admin mode, which
  // records here too — so this log is the single, complete history.
  function _eq(a,b){
    if (a===b) return true;
    if (a==null || b==null) return a===b;
    if (typeof a!=="object" || typeof b!=="object") return false;
    if (Array.isArray(a)!==Array.isArray(b)) return false;
    const ak=Object.keys(a), bk=Object.keys(b);
    if (ak.length!==bk.length) return false;
    for (const k of ak){ if(!(k in b)) return false; if(!_eq(a[k],b[k])) return false; }
    return true;
  }
  const _clone = x => (x===undefined ? undefined : JSON.parse(JSON.stringify(x)));

  // `deep` is the table's switch (Decision 212). Off, these are the character's
  // and their ops are pinned byte for byte; on, a same-length array is walked
  // element by element and a single insert is one op, so an edit inside a
  // record stores the field, not the whole list.
  function _walk(b, a, path, ops, deep){
    const bArr=Array.isArray(b), aArr=Array.isArray(a);
    if (bArr && aArr) return _arrayDiff(b, a, path, ops, deep);
    const bObj = b && typeof b==="object" && !bArr;
    const aObj = a && typeof a==="object" && !aArr;
    if (bObj && aObj){
      const keys = new Set([...Object.keys(b), ...Object.keys(a)]);
      for (const k of keys) _walk(b[k], a[k], path.concat(k), ops, deep);
      return;
    }
    // scalar, or a shape change (object<->array<->scalar): store prior value
    if (!_eq(b, a)) ops.push({ path:path.slice(), type:"scalar", before:_clone(b) });
  }
  // Records are matched by id when a list grew or shrank and was edited too (End keeps a copy and
  // marks another member dead): what left, what came in, and each survivor's own edits. Only when
  // every element is an object with a unique string id on both sides and the survivors kept their
  // order; anything else is left to the fallbacks. Forward order is removals (highest b index
  // first), then inserts (lowest a index first, a run as one op), then the survivors' edits at
  // their a indexes, so an undo, which runs backwards, lands on b exactly.
  function _idAligned(b, a, path, ops){
    const ids = list => {
      const at = new Map();
      for (let i=0;i<list.length;i++){
        const r = list[i];
        if (!r || typeof r!=="object" || Array.isArray(r) || typeof r.id!=="string" || at.has(r.id)) return null;
        at.set(r.id, i);
      }
      return at;
    };
    const bAt = ids(b), aAt = ids(a);
    if (!bAt || !aAt) return false;
    let last = -1;
    for (let j=0;j<a.length;j++){
      const i = bAt.get(a[j].id);
      if (i===undefined) continue;
      if (i < last) return false;
      last = i;
    }
    for (let i=b.length-1;i>=0;i--) if (!aAt.has(b[i].id)) ops.push({ path:path.slice(), type:"array", op:"removeAt", index:i, item:_clone(b[i]) });
    for (let j=0;j<a.length;j++){
      if (bAt.has(a[j].id)) continue;
      let k = 1;
      while (j+k<a.length && !bAt.has(a[j+k].id)) k++;
      const op = { path:path.slice(), type:"array", op:"insertAt", index:j };
      if (k > 1) op.count = k;
      ops.push(op);
      j += k-1;
    }
    for (let j=0;j<a.length;j++){
      const i = bAt.get(a[j].id);
      if (i!==undefined) _walk(b[i], a[j], path.concat(j), ops, true);
    }
    return true;
  }
  function _arrayDiff(b, a, path, ops, deep){
    if (_eq(b, a)) return;
    if (deep && a.length===b.length){
      for (let i=0;i<b.length;i++) _walk(b[i], a[i], path.concat(i), ops, true);
      return;
    }
    if (deep && a.length!==b.length){
      // A contiguous block went in or out: the common head and tail say where, in one pass.
      const lo = Math.min(a.length, b.length);
      let head = 0, tail = 0;
      while (head<lo && _eq(a[head], b[head])) head++;
      while (tail<lo-head && _eq(a[a.length-1-tail], b[b.length-1-tail])) tail++;
      if (a.length > b.length && head+tail===b.length){
        const op = { path:path.slice(), type:"array", op:"insertAt", index:head };
        if (a.length-b.length > 1) op.count = a.length-b.length;
        ops.push(op);
        return;
      }
      if (b.length > a.length && head+tail===a.length){
        // Highest first, so an undo (which runs them backwards) puts each back at its own index.
        for (let i=head+(b.length-a.length)-1;i>=head;i--) ops.push({ path:path.slice(), type:"array", op:"removeAt", index:i, item:_clone(b[i]) });
        return;
      }
      if (_idAligned(b, a, path, ops)) return;
    }
    if (a.length > b.length && _eq(a.slice(0, b.length), b)){
      ops.push({ path:path.slice(), type:"array", op:"append", count:a.length-b.length });
      return;
    }
    if (b.length === a.length+1){
      for (let i=0;i<b.length;i++){
        if (_eq(b.slice(0,i).concat(b.slice(i+1)), a)){
          ops.push({ path:path.slice(), type:"array", op:"removeAt", index:i, item:_clone(b[i]) });
          return;
        }
      }
    }
    ops.push({ path:path.slice(), type:"array", op:"set", before:_clone(b) });   // fallback
  }
  // Diff prior vs current character. Skips the log itself and volatile meta.updated.
  function diffChar(before, after){
    const ops=[];
    const keys = new Set([...Object.keys(before||{}), ...Object.keys(after||{})]);
    // `noteCards` is walked as the table's lists are (Decision 324): a tag, a category or a session is that field of that note, so
    // undoing it leaves the title and text typed since, which no entry holds. Every other key's ops stay as they were.
    for (const k of keys){ if (k==="audit"||k==="meta") continue; _walk((before||{})[k], (after||{})[k], [k], ops, k==="noteCards"); }
    return ops;
  }
  // A patch path is only ever the character's own keys. The audit rides in a
  // player-supplied file, so a crafted entry must not walk into a prototype
  // (["__proto__", …] would write onto every object in the page) or through
  // a missing link (B16, the 2026-09-24 audit).
  const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);
  const safePath = p => Array.isArray(p) && p.length>0
    && p.every(k=>(typeof k==="string" || typeof k==="number") && !UNSAFE_KEYS.has(String(k)));
  function _container(ch, path){
    let o=ch;
    for (let i=0;i<path.length-1;i++){ if (!o || typeof o!=="object") return null; o=o[path[i]]; }
    return o;
  }
  function _applyOp(ch, op){
    if (!op || !safePath(op.path)) return;
    const cont=_container(ch, op.path), key=op.path[op.path.length-1];
    if (!cont || typeof cont!=="object") return;
    if (op.type==="scalar"){
      if (op.before===undefined) delete cont[key];
      else cont[key]=_clone(op.before);
      return;
    }
    const arr=cont[key];
    if (op.op==="append"){ if (Array.isArray(arr)) arr.length=Math.max(0, arr.length-op.count); }
    else if (op.op==="removeAt"){ if (Array.isArray(arr)) arr.splice(op.index,0,_clone(op.item)); }
    else if (op.op==="insertAt"){ if (Array.isArray(arr)) arr.splice(op.index, Number.isInteger(op.count) && op.count>0 ? op.count : 1); }
    else if (op.op==="set"){ cont[key]=_clone(op.before); }
  }
  function recordAction(ch, kind, label, before){
    if (!Array.isArray(ch.audit)) ch.audit=[];
    const patch=diffChar(before, ch);
    if (!patch.length) return { ok:false, noop:true };
    const seq=(ch.audit.length ? ch.audit[ch.audit.length-1].seq : 0) + 1;
    ch.audit.push({ seq, date:new Date().toISOString(), kind:kind||"edit", label:label||"", patch });
    return { ok:true, seq };
  }
  function undoLastAction(ch){
    const log=ch.audit||[];
    if (!log.length) return { ok:false, why:"Nothing to undo." };
    const entry=log[log.length-1];
    const patch=Array.isArray(entry && entry.patch) ? entry.patch : [];
    for (let i=patch.length-1;i>=0;i--) _applyOp(ch, patch[i]);
    log.pop();
    // What an entry restores came from the file too: hold the numbers to
    // the same guarantee a load gives them.
    _coerceNumbers(ch);
    _gateEncounter(ch);     // an entry's patch may carry a trackers.encounter the file wrote: the same gate as a load
    _gateTimers(ch);        // and a trackers.timers
    _gateUses(ch);          // and a trackers.uses, after the encounter's gate (Decision 369)
    return { ok:true, undone:entry };
  }

  // ── Migration: fill missing fields on older character files ──────────
  // B6: migrate() is version-agnostic — it backfills unconditionally rather
  // than stepping 0.1 -> 0.2 -> 0.3 -> 0.4. That makes its COMPLETENESS the
  // migration guarantee: every field newCharacter() has ever grown must be
  // reachable here, or an old file opens with holes and the engine throws
  // straight through them. archetypeChoices arrived in 0.2 and never got a
  // backfill, so a pre-0.2 character crashed statValue() on the first render
  // and the sheet could not open at all.
  //
  // _fillDefaults walks the CURRENT shape, so a field added tomorrow is
  // covered by construction instead of by remembering to add a line here.
  function _fillDefaults(target, shape){
    for (const k of Object.keys(shape)){
      const d = shape[k];
      if (Array.isArray(d)){
        if (!Array.isArray(target[k])) target[k] = _clone(d);
      } else if (d && typeof d === "object"){
        if (!target[k] || typeof target[k] !== "object" || Array.isArray(target[k])) target[k] = _clone(d);
        else _fillDefaults(target[k], d);
      } else if (target[k] === undefined){
        target[k] = d;
      }
    }
    return target;
  }

  // Every number a character file stores is read back as a number (B16, the
  // 2026-09-24 audit). A file is player-supplied: a string where a count
  // belongs rode `+` as text ("5" + 1 is "51") and reached the page as
  // markup, on every tab, without a single throw. Everything that loads a
  // character runs migrate(), and undo runs this too, so no reader or
  // renderer has to distrust a stored number. A plain numeric string is
  // read as its number; anything else falls back to the field's default.
  // `null` stays where a field allows it (a roll not entered, an age blank).
  const _num = (v, d) => {
    const n = typeof v==="number" ? v : (typeof v==="string" && /^\s*-?\d+(\.\d+)?\s*$/.test(v)) ? Number(v) : NaN;
    return Number.isFinite(n) ? n : d;
  };
  const _numOrNull = v => v==null || v==="" ? null : _num(v, null);
  // Is this file's schema older than `v`? A file with no readable version is.
  function _schemaBefore(meta, v){
    const parse = x => String(x).split(".").map(Number);
    const have = meta && typeof meta==="object" && typeof meta.schemaVersion==="string" ? parse(meta.schemaVersion) : null;
    if (!have || have.some(n=>!Number.isFinite(n))) return true;
    const want = parse(v);
    for (let i=0;i<Math.max(have.length, want.length);i++){
      const d = (have[i]||0) - (want[i]||0);
      if (d) return d < 0;
    }
    return false;
  }
  // Schema 0.47 (Decision 359): the one gate for `trackers.encounter`, run by migrate() and by undo. Total on any character.
  function _gateEncounter(c){
    if (!isPlainObj(c) || !isPlainObj(c.trackers)) return;
    const t = c.trackers, e = t.encounter, last = lastSeq(c);
    if (!isPlainObj(e) || !isPlainObj(c.creation) || c.creation.locked!==true) t.encounter = null;
    else {
      const round = Number.isFinite(e.round) ? Math.min(ENCOUNTER_ROUND_MAX, Math.max(1, Math.floor(e.round))) : 1;
      const from = !Number.isFinite(e.from) || e.from<1 ? last : Math.min(last, Math.floor(e.from));
      const at = !Number.isFinite(e.at) || e.at<1 ? last : Math.min(last, Math.floor(e.at));
      t.encounter = { round, from, at: Math.max(from, at) };
    }
  }
  // Schema 0.49 (Decision 366): the one gate for `trackers.timers`, run by migrate() and by undo. Total on any character.
  function _gateTimers(c){
    if (isPlainObj(c) && isPlainObj(c.trackers)) c.trackers.timers = timersOf(c);
  }
  // Schema 0.50 (Decision 369): the one gate for `trackers.uses`. It runs after the encounter's.
  function _gateUses(c){
    if (isPlainObj(c) && isPlainObj(c.trackers)) c.trackers.uses = usesOf(c);
  }
  // Schema 0.49: a file from before kept System Failure's timers in trackers.chrome. They move to trackers.timers, and each
  // Activity Log patch that names them is rewritten, so an old Undo still finds them. The test is the OLD key: _fillDefaults
  // has made the new one already.
  function _moveChromeTimers(c){
    const t = c.trackers;
    if (!isPlainObj(t) || !isPlainObj(t.chrome) || !Array.isArray(t.chrome.timers)) return;
    t.timers = (Array.isArray(t.timers) ? t.timers : []).concat(t.chrome.timers);
    delete t.chrome.timers;
    for (const e of (Array.isArray(c.audit) ? c.audit : [])) for (const op of (isPlainObj(e) && Array.isArray(e.patch) ? e.patch : [])){
      const p = isPlainObj(op) && Array.isArray(op.path) ? op.path : null;
      if (p && p[0]==="trackers" && p[1]==="chrome" && p[2]==="timers") op.path = ["trackers", "timers"].concat(p.slice(3));
    }
  }
  function _coerceNumbers(c){
    const isObj = o => !!o && typeof o==="object" && !Array.isArray(o);
    const fix = (o, k, d) => { if (isObj(o) && k in o) o[k] = _num(o[k], d); };
    const fixAll = (o, d) => { if (isObj(o)) for (const k of Object.keys(o)) o[k] = _num(o[k], d); };
    const fixNull = o => { if (isObj(o)) for (const k of Object.keys(o)) o[k] = _numOrNull(o[k]); };
    const rows = a => Array.isArray(a) ? a.filter(isObj) : [];
    if (!isObj(c)) return c;
    if (isObj(c.identity) && "age" in c.identity) c.identity.age = _numOrNull(c.identity.age);
    if (isObj(c.creation)){
      fixNull(c.creation.rolls);
      c.creation.boosts = rows(c.creation.boosts);
      c.creation.boosts.forEach(b=>fix(b, "times", 0));
    }
    const ac = c.archetypeChoices;
    if (isObj(ac)){
      fixNull(ac.rolls);
      fixAll(ac.focusAllocation, 0); fixAll(ac.statBonusAllocation, 0); fixAll(ac.disciplines, 0);
      ac.naturalAdvantages = rows(ac.naturalAdvantages);
      ac.naturalAdvantages.forEach(n=>fix(n, "rank", 0));
    }
    if (isObj(c.stats)) for (const s of Object.values(c.stats)) { fix(s, "base", 1); fix(s, "ipe", 0); }
    if (isObj(c.skills)) for (const id of Object.keys(c.skills)){
      const s = c.skills[id];
      if (!isObj(s)) { delete c.skills[id]; continue; }
      s.rank = _num(s.rank, 0); s.ipe = _num(s.ipe, 0);
    }
    for (const k of ["advantages","disadvantages"]) if (Array.isArray(c[k])) c[k].forEach(e=>{ if (isObj(e)) e.rank = _num(e.rank, 1); });
    const t = c.trackers;
    if (isObj(t)){
      for (const k of ["damage","massiveLevels","witheringDamage"]) fix(t, k, 0);
      fix(t.luck, "bonus", 0); fix(t.luck, "spent", 0); fix(t.san, "loss", 0); fix(t.sfr, "spent", 0); fix(t.sfr, "turn", 0);
      if (isObj(t.credits)){
        fix(t.credits, "current", 0);
        t.credits.ledger = rows(t.credits.ledger);
        t.credits.ledger.forEach(e=>{ e.amount = _num(e.amount, 0); });
      }
      if (isObj(t.crank)){
        fix(t.crank, "rep", 0);
        t.crank.ledger = rows(t.crank.ledger);
        t.crank.ledger.forEach(e=>{ e.amount = _num(e.amount, 0); });
      }
      if (Array.isArray(t.adjustments)){ t.adjustments = rows(t.adjustments); t.adjustments.forEach(e=>{ e.amount = _num(e.amount, 0); }); }
      if (Array.isArray(t.conditions)) t.conditions.forEach(e=>fix(e, "marks", 0));
      if (isObj(t.panel)) for (const id of Object.keys(t.panel)){
        const p = t.panel[id];
        if (!isObj(p)) { delete t.panel[id]; continue; }
        p.value = _num(p.value, 0);
        if ("max" in p) p.max = _numOrNull(p.max);
      }
    }
    const pr = c.progression;
    if (isObj(pr)){
      fix(pr, "milestonePoints", 0);
      if (isObj(pr.ip)){
        fix(pr.ip, "earned", 0);
        if (Array.isArray(pr.ip.log)){ pr.ip.log = rows(pr.ip.log); pr.ip.log.forEach(e=>{ e.amount = _num(e.amount, 0); }); }
      }
    }
    if (Array.isArray(c.sessions)){ c.sessions = rows(c.sessions); c.sessions.forEach(s=>{ s.ipEarned = _num(s.ipEarned, 0); }); }
    if (Array.isArray(c.weapons)) c.weapons.forEach(w=>{ if (!isObj(w)) return;
      w.roundsSpent = nonNegInt(w.roundsSpent);
      if (w.qty!=null) w.qty = wholeCount(w.qty); else delete w.qty; });
    if (Array.isArray(c.armor)) c.armor.forEach(a=>{ if (isObj(a)) a.integrityLoss = nonNegInt(a.integrityLoss); });
    if (Array.isArray(c.gear)) c.gear.forEach(g=>{ if (isObj(g) && !g.custom){ g.qty = nonNegInt(g.qty);
      if (g.chargesUsed!=null) g.chargesUsed = nonNegInt(g.chargesUsed);
      if (g.roundsLeft!=null) g.roundsLeft = nonNegInt(g.roundsLeft); } });
    if (Array.isArray(c.audit)) c.audit.forEach(e=>{ if (isObj(e)) e.seq = _num(e.seq, 0); });
    return c;
  }

  // Decision 197 (0414): an archetype whose scaling row rolls a Focus Stat
  // bonus, and no Stat Bonus, spends its roll on its Focus Stats. A file
  // from when it rolled a Stat Bonus on any stat (a Werewolf before game
  // data 0.31) has the roll and its points moved across, so a locked
  // character's stats don't move. A draft's points on a stat that isn't a
  // Focus Stat are given back to place again: the wizard shows only the
  // Focus Stats, so they'd be points nobody could take off.
  function _statBonusToFocus(c){
    const a = archetype(c), row = scalingRow(c), ac = c.archetypeChoices;
    if (!a || !row || !row.focusStatBonusRoll || row.statBonusRoll) return;
    if (![ac, ac && ac.rolls, ac && ac.statBonusAllocation, ac && ac.focusAllocation].every(isPlainObj)) return;
    const pts = Object.entries(ac.statBonusAllocation).filter(([, v])=>v > 0);
    if (ac.rolls.statBonus==null && !pts.length) return;
    const focus = ((a.campaignPowerScaling||{}).focusStats) || [];
    if (ac.rolls.focusStatBonus==null && ac.rolls.statBonus!=null) ac.rolls.focusStatBonus = ac.rolls.statBonus;
    delete ac.rolls.statBonus;
    for (const [id, v] of pts) if (c.creation.locked===true || focus.includes(id))
      ac.focusAllocation[id] = (ac.focusAllocation[id]||0) + v;
    ac.statBonusAllocation = {};
  }
  // Decision 327: a copy of a character, the same sheet and play with a new identity. A new TAG (128: never reissued), a
  // created and updated of now, and an empty trail (undo in the copy holds only the copy's own play). Total: any input is
  // read through migrate() first, and the one passed in is never written.
  function copyCharacter(ch){
    const c = migrate(JSON.parse(JSON.stringify(ch && typeof ch==="object" && !Array.isArray(ch) ? ch : {})));
    const now = new Date().toISOString();
    c.meta.id = newIntakeId(); c.meta.created = now; c.meta.updated = now;
    c.audit = [];
    const name = typeof c.identity.name==="string" ? c.identity.name.trim() : "";
    c.identity.name = name ? `${name} (copy)` : "";
    return c;
  }
  // Decision 416: the printed sheet is the character, rested. Every key of newCharacter().trackers says here what the rested
  // copy does with it: "passing" takes a new character's value, "lasting" is kept, "part" is handled in restedCopy.
  const TRACKER_KINDS = { san:"passing", damage:"passing", massiveLevels:"passing", witheringDamage:"passing", conditions:"passing", sfr:"passing",
    heldSpells:"passing", interventions:"passing", chrome:"passing", timers:"passing", uses:"passing", encounter:"passing", running:"passing",
    credits:"lasting", crank:"lasting", adjustments:"lasting", luck:"part", aberrations:"part", panel:"part" };
  const readClone = ch => migrate(JSON.parse(JSON.stringify(isPlainObj(ch) ? ch : {})));
  // The character with everything they can get back put back (damage, Conditions, pools, wear, a shifted form). Total, and never
  // writes the one passed in.
  function restedCopy(ch){
    const c = readClone(ch), t = c.trackers, fresh = newCharacter().trackers;
    for (const [k, kind] of Object.entries(TRACKER_KINDS)) if (kind==="passing") t[k] = fresh[k];
    t.luck.spent = 0;
    t.aberrations = t.aberrations.filter(e=>e.permanence==="permanent");
    // A count of 0 and no count read the same, and so do an empty entry and none.
    for (const [id, e] of Object.entries(t.panel)){
      if (!isPlainObj(e)) continue;
      delete e.value;
      if (!Object.keys(e).length) delete t.panel[id];
    }
    for (const p of archPanels(c)) if (p.type==="toggle") delete c.panelData[p.id];   // the first option is the stored one's absence
    for (const w of c.weapons) if (isPlainObj(w)) w.roundsSpent = 0;
    for (const a of c.armor) if (isPlainObj(a)) a.integrityLoss = 0;
    for (const g of c.gear) if (isPlainObj(g)) g.chargesUsed = 0;
    for (const r of c.cyberware){ r.integrating = 0; delete r.spent; delete r.rejected; delete r.postOp; }   // as Maintenance does
    return c;
  }
  // What the rested copy leaves blank, with what it is now: [{ page, what, now }], in the order the pages print. Each line comes from
  // a reader the sheet uses. Total, and never writes `ch`.
  function pencilList(ch){
    try {
      const c = readClone(ch), r = restedCopy(ch), out = [];
      const add = (page, what, now) => out.push({ page, what:String(what), now:String(now) });
      const rounds = n => `${n} round${n===1 ? "" : "s"}`;
      const hs = hlState(c);
      if (hs.damage>0 || hs.massive>0) add("front", "Current HP", `${hs.hpLeft} of ${hs.total}${hs.pastZero>0 ? ` (${hs.pastZero} past zero)` : ""}`);
      if (hs.massive>0) add("front", "Massive damage", `${hs.massive} Health Level${hs.massive===1 ? "" : "s"} gone`);
      if (c.trackers.witheringDamage>0) add("front", "Withering damage", c.trackers.witheringDamage);
      const level = painState(c).level;
      if (level!==painState(r).level) add("front", "Pain Level", level);
      for (const a of conditionState(c).active){
        add("front", "Condition", a.label);
        if (a.counter) add("front", a.counter.label || "Counter", `${a.marks} of ${a.counter.max}`);
      }
      const luck = luckState(c);
      if (luck.spent>0) add("front", "LUCK", `${luck.current} of ${luck.max}`);
      const san = sanState(c);
      if (san.lost>0) add("front", "SAN", `${san.current}%`);
      for (const t of timers(c)) add("skills", t.name, `${rounds(t.rounds)} left`);   // the Timers card is on the Skills page (Decision 419)

      for (const p of armorState(c).pieces) if (p.integrityLoss>0 && !p.scrapped) add("loadout", `${p.name} Durability`, `${p.integrity} of ${p.integrityMax}`);
      c.weapons.forEach((w, i)=>{
        const line = weaponLine(c, i);
        if (line && line.rounds && line.rounds.spent>0) add("loadout", `${line.name || "Weapon"} rounds`, `${line.rounds.left} of ${line.rounds.max}`);
      });
      c.gear.forEach((g, i)=>{
        const line = gearLine(c, i);
        if (line && line.charges && line.charges.used>0) add("loadout", `${line.name} charges`, `${line.charges.left} of ${line.charges.max}`);
      });

      // The Cybernetics page prints before the archetype's.
      const free = !!chromeUpkeepFreeName(c), ex = chromeExtrasOf(c);
      for (const row of cyRows(c).filter(cyKnown)){
        const name = cyRowName(row);
        if (row.integrating>0) add("chrome", name, `Integrating, ${row.integrating} session${row.integrating===1 ? "" : "s"} left`);
        if (row.spent===true) add("chrome", name, "Fried");
        if (row.rejected===true && !free) add("chrome", name, "Rejected");
        if (row.postOp===true && !free) add("chrome", name, "First check due");
      }
      if (ex.emsSpent>0){ const ems = chromeEms(c); add("chrome", "EMS", ems.max>0 ? `${ems.left} of ${ems.max} left` : `${ex.emsSpent} used`); }
      if (ex.aux) add("chrome", "Auxiliary Power", ex.auxTH>0 ? `on, +${ex.auxTH} TH` : "on");
      if (ex.trauma){ const causes = rejectionCauses(); add("chrome", "Rejection check due", ex.trauma.map(id=>txt((causes.find(x=>x.id===id)||{}).name)).join(", ")); }
      const parts = chromeParts(c), st = chromeStored(c, parts), named = rid => (parts.find(p=>p.rid===rid)||{}).name;
      for (const rid of st.on) add("chrome", named(rid), "on");
      for (const rid of st.billed) if (!st.on.includes(rid)) add("chrome", named(rid), "drawn this round");
      for (const rid of Object.keys(st.uses)) add("chrome", named(rid), `used ${st.uses[rid]}× this round`);

      for (const p of archPanels(c)){
        if (p.type==="tracker"){
          const t = panelTracker(c, p), turn = t.turn ? t.turn.spent : 0;
          if (t.count!==0) add("archetype", p.title, t.step ? `${t.count}: ${t.step}` : t.down && t.max!=null ? `${t.shown} of ${t.max} left`
            : t.max!=null ? `${t.count} of ${t.max}` : t.count);
          else if (turn>0) add("archetype", p.title, `${turn} this round`);
        } else if (p.type==="toggle"){
          const cur = toggleCurrent(c, p), first = toggleOptions(p)[0];
          if (cur && first && cur.name!==first.name) add("archetype", p.title, cur.name);
        }
      }
      for (const a of aberrationState(c).temporary) add("archetype", "Temporary Aberration", a.name);
      for (const u of limitedUses(c)) if (u.used>0) add("archetype", u.name, `${u.used} of ${u.max} used`);
      const held = heldSpells(c);
      for (const s of held.held.concat(held.over)) add("archetype", "Holding", s.name);
      for (const p of runningPowers(c)) add("archetype", p.name, p.used>0 ? `running, ${p.used} absorbed` : "running");
      for (const w of waitingInterventions(c)) add("archetype", "Intervention waiting", w.name);
      return out;
    } catch (e) { return []; }
  }
  // Every form a toggle can put this character in, computed as if it were on: one formView for each option that does anything.
  // Total, and never writes `ch`.
  function formsOf(ch){
    try {
      const c = readClone(ch), toggles = archPanels(c).filter(p=>p.type==="toggle"), out = [];
      for (const p of toggles) for (const o of toggleOptions(p)){
        if (!hasForm(o)) continue;
        const x = readClone(c);
        for (const other of toggles) delete x.panelData[other.id];
        x.panelData[p.id] = o.name;
        const view = formView(x);
        if (view) out.push(view);
      }
      return out;
    } catch (e) { return []; }
  }
  // The Skill penalty at each Health Level, as if that many were lost to ordinary damage, less the penalty the rested totals already
  // include. `only` names the one kind of damage that hurts a character immune to the rest. With no character, the plain row.
  function painLadder(ch){
    const hl = D().resources.healthLevels, per = hl.painPenaltiesPerLevel.skillChecks;
    const level = i => hl.painLevels.reduce((lvl, p)=>i>=p.hlLostThreshold ? p.level : lvl, 0);
    const plain = n => { const levels = Array.from({ length:n }, (_, i)=>level(i)); return { boxes:levels.map(l=>l * per || 0), levels, only:"" }; };
    if (!isPlainObj(ch)) return plain(10);
    try {
      const r = restedCopy(ch), h = health(r), immune = painImmunity(r), base = painState(r).skillPenalty;
      const states = Array.from({ length:h.levels }, (_, i)=>{
        const damage = i * h.hpPer;
        return painState({ ...r, trackers:{ ...r.trackers, damage, witheringDamage: immune ? damage : 0 } });
      });
      return { boxes:states.map(p=>(p.skillPenalty - base) || 0), levels:states.map(p=>p.level), only: immune ? "Withering damage only" : "" };
    } catch (e) { return plain(10); }
  }
  function migrate(c){
    if (!c || typeof c !== "object") c = {};
    // meta is filled explicitly below: seeding gamedataVersion from the current
    // data would mask the exact mismatch versionCheck exists to report.
    const shape = newCharacter(); delete shape.meta;
    _fillDefaults(c, shape);
    const t = c.trackers = Object.assign({damage:0}, c.trackers||{});
    // Schema 0.7 (Decision 93): Exhaustion was never its own resource -- it's
    // TOL at zero, a condition, not something tracked alongside TOL. Drop a
    // pre-0.7 character's old accrual rather than migrate it forward.
    delete t.exhaustion;
    t.luck    = Object.assign({bonus:0, spent:0}, t.luck);
    t.san     = Object.assign({loss:0}, t.san);
    // Schema 0.27 (Decision 225): the SFR spent since the last Turn Reset. A whole number, 0 or more; junk is 0.
    t.sfr     = Object.assign({spent:0, turn:0}, isPlainObj(t.sfr) ? t.sfr : {});
    t.sfr.turn = Number.isFinite(t.sfr.turn) ? nonNegInt(t.sfr.turn) : 0;
    t.credits = Object.assign({current:0, ledger:[]}, t.credits);
    if (!Array.isArray(t.credits.ledger)) t.credits.ledger=[];
    t.crank = Object.assign({rep:0, ledger:[]}, t.crank);
    if (!Array.isArray(t.crank.ledger)) t.crank.ledger=[];
    if (!Array.isArray(t.adjustments)) t.adjustments=[];
    // Schema 0.26 (Decision 224): the ids of held spells. Strings only, each once, at most 20, 120 characters
    // each. Which of them is a held Concentration spell is read every time (heldSpells), never trusted.
    t.heldSpells = [...new Set((Array.isArray(t.heldSpells) ? t.heldSpells : []).filter(x=>typeof x==="string" && x).map(x=>x.slice(0, 120)))].slice(0, 20);
    // Schema 0.33 (Decision 266): the powers the player started, as { id }. Plain entries with a string id, each id
    // once, at most 20, 120 characters each. Schema 0.34 (Decision 267): `used`, what Null Field has absorbed, is kept
    // when it is a finite number, as a whole number from 0 to 999, and dropped otherwise; no other key survives. Whether
    // the power is held, and in the form it needs, is read every time (runningPowers), never trusted: an id the
    // character no longer holds is kept, and not running.
    { const seenRun = new Set();
      t.running = (Array.isArray(t.running) ? t.running : []).filter(e=>isPlainObj(e) && typeof e.id==="string" && e.id)
        .filter(e=>!seenRun.has(e.id.slice(0, 120)) && seenRun.add(e.id.slice(0, 120))).slice(0, 20)
        .map(e=>typeof e.used==="number" && Number.isFinite(e.used) ? { id:e.id.slice(0, 120), used:Math.min(999, Math.max(0, Math.floor(e.used))) } : { id:e.id.slice(0, 120) }); }
    // Schema 0.40 (Decision 343): the interventions whose effect waits, as { id }. Plain entries with a non-empty string id,
    // each id once, at most 20, 120 characters each; no other key survives. Whether one is a waiting effect the Origin still
    // gives is read every time (waitingInterventions), never trusted: an id the data doesn't know is kept, and reads nothing.
    { const seenIv = new Set();
      t.interventions = (Array.isArray(t.interventions) ? t.interventions : []).filter(e=>isPlainObj(e) && typeof e.id==="string" && e.id)
        .map(e=>({ id:e.id.slice(0, 120) })).filter(e=>!seenIv.has(e.id) && seenIv.add(e.id)).slice(0, 20); }
    if (!t.panel || typeof t.panel!=="object") t.panel={};
    // Schema 0.8 (Decision 95): Conditions, plus the two damage inputs the hit
    // resolver writes. A hand-edited file can hold junk or a duplicate; keep
    // the first of each ("you have it or you don't"), drop what isn't an entry.
    const seen = new Set();
    t.conditions = t.conditions.filter(e=>{
      if (!e || typeof e!=="object" || typeof e.id!=="string") return false;
      const k = conditionKey(e);
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    for (const k of ["massiveLevels","witheringDamage"])
      t[k] = nonNegInt(t[k]);
    if (!c.panelData || typeof c.panelData!=="object") c.panelData={};
    // Schema 0.23 (Decision 220): house rules are a plain object of strict booleans;
    // anything else is replaced, an unknown key is dropped (Decision 124).
    // Schema 0.28 (Decision 230): `training` joins it, the same strict boolean.
    c.houseRules = { keepDamagePastZero: isPlainObj(c.houseRules) && c.houseRules.keepDamagePastZero===true,
                     training: isPlainObj(c.houseRules) && c.houseRules.training===true };
    const pr = c.progression = Object.assign({milestonePoints:0}, c.progression||{});
    // Schema 0.28: a training under way is exactly { skill, mp, credits, date } or nothing. mp is a whole
    // number of Milestone Points, credits a number, never negative; anything else is no training.
    const tr = pr.training;
    pr.training = isPlainObj(tr) && typeof tr.skill==="string" && tr.skill && Number.isInteger(tr.mp) && tr.mp>=0
      && typeof tr.credits==="number" && Number.isFinite(tr.credits) && tr.credits>=0 && typeof tr.date==="string"
      ? { skill:tr.skill.slice(0, 120), mp:tr.mp, credits:tr.credits, date:tr.date.slice(0, 64) } : null;
    pr.ip = Object.assign({earned:0, log:[]}, pr.ip);
    if (!Array.isArray(pr.ip.log)) pr.ip.log=[];
    // Schema 0.28: a landed training's journal line carries `via: "training"` and the `mp` it landed at.
    // via is that exact string or absent; mp a whole number of Milestone Points or absent.
    pr.ip.log.forEach(e=>{
      if (!isPlainObj(e)) return;
      if (e.via!=="training") delete e.via;
      if (!Number.isInteger(e.mp) || e.mp<0) delete e.mp;
    });
    pr.milestones = Object.assign({minor:[], major:[]}, pr.milestones);
    // Schema 0.18 (Decision 194): ranks IP bought, per power id. A file from
    // before has none; a file's own keeps only whole, finite, positive counts.
    // Schema 0.44 (Decision 355): Maximum SAN bought back, a whole number from 0 to the breaker cap; anything else is 0.
    pr.sanBought = sanBoughtRead(pr.sanBought);
    pr.powerIpe = Object.fromEntries(Object.entries(isPlainObj(pr.powerIpe) ? pr.powerIpe : {})
      .map(([k, v])=>[k, nonNegInt(_num(v, 0))]).filter(([, v])=>v > 0));
    // Decision 104: a held entry that isn't an object with an id was reaching
    // grants()/advSpent() and throwing. Drop it, as conditions already do.
    const isEntry = e => !!e && typeof e==="object" && typeof e.id==="string";
    for (const k of ["advantages","disadvantages"]) c[k] = Array.isArray(c[k]) ? c[k].filter(isEntry) : [];
    for (const k of ["minor","major"]) pr.milestones[k] = Array.isArray(pr.milestones[k]) ? pr.milestones[k].filter(isEntry) : [];
    // Schema 0.22 (Decision 217): a Major a GM wrote in is `custom: true` with a
    // text name and benefit. `custom` is a strict true; anything else is a plain entry.
    pr.milestones.major.forEach(e=>{
      if (e.custom===true && typeof e.name==="string" && e.name.trim()){
        e.name = e.name.trim().slice(0, 120);
        e.benefit = typeof e.benefit==="string" ? e.benefit.slice(0, 2000) : "";
        if (typeof e.date!=="string") e.date = "";
      } else { delete e.custom; delete e.name; delete e.benefit; }
      // Schema 0.25 (Decision 223): the power a Major with a choice holds. Only a non-empty string stays.
      if (typeof e.power==="string" && e.power) e.power = e.power.slice(0, 120); else delete e.power;
    });
    // Schema 0.25: the specializations a held power opened, as text. The readers keep only this archetype's options.
    pr.specializationsGained = [...new Set((Array.isArray(pr.specializationsGained) ? pr.specializationsGained : [])
      .filter(x=>typeof x==="string" && x).map(x=>x.slice(0, 64)))].slice(0, 20);
    if (!Array.isArray(c.sessions)) c.sessions=[];
    // Schema 0.36 (Decision 324): a Log entry keeps an id, and a listed note's session is one of them. A file from before gets
    // an id on every entry; one that holds a bad or repeated id gets a new one. A note naming no entry is unfiled.
    {
      const usedLog = new Set();
      c.sessions = c.sessions.filter(isPlainObj);
      for (const e of c.sessions){
        if (!(typeof e.id==="string" && LOG_SESSION_ID_RE.test(e.id)) || usedLog.has(e.id)) e.id = newLogSessionId(usedLog);
        usedLog.add(e.id);
      }
      const usedNote = new Set();
      c.noteCards = (Array.isArray(c.noteCards) ? c.noteCards : []).filter(isPlainObj);
      for (const n of c.noteCards) _note(n, usedNote, usedLog);
    }
    c.gear=c.gear||[]; c.weapons=c.weapons||[]; c.armor=c.armor||[];
    // Schema 0.41 (Decision 347): `cyberware` is this gate's. Not an array is none; a row that isn't an object, or a part with no
    // name or an unknown category, is dropped; every number comes out a number in range, text is capped, an id that is
    // missing or taken is reissued, and a Mod naming no Frame is kept, not in a Frame. Nothing is computed into a row.
    // Schema 0.46 (Decision 357): a catalog row keeps the choices install made (cyCatalogRow). A file from before holds none, so there is nothing to convert.
    c.cyberware = cyNormList(c.cyberware, cyMintRandom);
    _moveChromeTimers(c);
    // Schema 0.42 (Decision 349): `trackers.chrome` is this gate's. It is exactly { on, billed, uses }: rids that name a part of this
    // character's that can run (a sustained one for `on` and `billed`, a per-use one for `uses`), uses whole numbers from 1 to 99, and
    // every part on in `billed` once the round has one. Any other key is dropped.
    t.chrome = chromeMigrate(t.chrome, c.cyberware);
    // Schema 0.16 (Decision 153): a power is the player's own row, every
    // field text, with an id local to the character. A row with no id, or one
    // another row already holds, gets a new one, so a spend names one row.
    const powerIds = new Set();
    c.powers = (Array.isArray(c.powers) ? c.powers : []).filter(isPlainObj).map(r=>{
      const p = powerRow(r);
      while (!p.id || powerIds.has(p.id)) p.id = `pw-${randomChars(8)}`;
      powerIds.add(p.id);
      return p;
    });
    // Schema 0.6 (Weapons/Ammo/Armor data batch): a weapons entry may now
    // reference the gear catalog by id (notes only, stats computed from the
    // catalog) or stay freeform (custom:true, every field preserved as typed).
    // A pre-0.6 entry has neither marker -- tag it custom rather than guess
    // which catalog weapon a free-typed name was supposed to mean.
    c.weapons.forEach(w => { if (w && !w.id && !w.custom) w.custom = true; });
    // Schema 0.10 (W17 + W27, Decision 121): a gear row is a catalog
    // reference ({ id, qty }, `chargesUsed` on a charged Talisman) or typed
    // (custom:true). Every row from before is typed text, so it's tagged
    // custom, never matched to a catalog name, as the 0.6 step did weapons.
    c.gear = (Array.isArray(c.gear) ? c.gear : []).filter(g=>g && typeof g==="object").map(g=>{
      if (g.custom || typeof g.id!=="string"){
        g.custom = true;
        // Schema 0.38 (Decision 341): a written-in row keeps a well-formed `spellMod` and, with it, `inUse: true`.
        // Anything else of either goes, so a modifier that can't be read never widens to every spell.
        if (gearSpellModOk(g.spellMod)) g.spellMod = gearSpellModCopy(g.spellMod); else delete g.spellMod;
        if (g.inUse!==true || !g.spellMod) delete g.inUse;
        return g;
      }
      g.qty = g.qty==null ? 1 : nonNegInt(g.qty);
      if (g.chargesUsed!=null) g.chargesUsed = nonNegInt(g.chargesUsed);
      // Schema 0.24 (Decision 222): a part-used magazine's `roundsLeft`. No row from before has one.
      if (g.roundsLeft!=null) g.roundsLeft = nonNegInt(g.roundsLeft);
      if (typeof g.notes!=="string") g.notes = "";
      // Schema 0.30 (Decision 248): `inUse` is true or absent, on a catalog row that isn't a part-used magazine.
      if (g.inUse!==true || isPartMag(g)) delete g.inUse;
      return g;
    });
    // Schema 0.10 (W16, Decision 120): a weapon keeps its installed mods (a
    // catalog weapon's `mods`, weaponModGlossary ids) and the rounds spent
    // since its last reload. Nothing is guessed: a file from before starts
    // with no mods and a full magazine.
    if (!Array.isArray(c.weapons)) c.weapons = [];
    c.weapons.forEach(w => {
      if (!w || typeof w!=="object") return;
      w.roundsSpent = nonNegInt(w.roundsSpent);
      // Schema 0.51 (PT29, Decision 387): a counted weapon's `qty`. Absent stays absent (the reader supplies the one),
      // and nothing is added, moved or merged.
      if (w.qty!=null) w.qty = wholeCount(w.qty); else delete w.qty;
      // Schema 0.29 (Decision 247): a written-in weapon's four picks are kept
      // only when they're real. `type` (the old free text) is left as it is.
      if (w.custom) for (const f of CUSTOM_WEAPON_PICKS){
        const v = customWeaponPick(f, w[f]);
        if (v===undefined) delete w[f]; else w[f] = v;
      }
      if (w.custom) delete w.mods;
      else w.mods = Array.isArray(w.mods) ? w.mods.filter(x=>typeof x==="string") : [];
      // Schema 0.14 (W40): `loaded` is a specialty round's id; standard
      // rounds, and every weapon from before, have none.
      // Schema 0.31 (Decision 249): a written-in weapon keeps one too.
      if (typeof w.loaded!=="string") delete w.loaded;
    });
    // Schema 0.8 (plan P5, landed now so there's one migration): `worn` marks
    // the body piece that rolls PROT, `scrapped` is the one state
    // integrityLoss can't express (driven to 0 by Massive), `upgrades` holds
    // armorUpgradeGlossary ids. Compromised is derived, never stored.
    c.armor.forEach(a => {
      if (!a || typeof a!=="object") return;
      if (typeof a.worn!=="boolean") a.worn = false;
      if (typeof a.scrapped!=="boolean") a.scrapped = false;
      if (!Array.isArray(a.upgrades)) a.upgrades = [];
    });
    // Schema 0.32 (Decision 263): a row's `majors` keeps only ids of a General Major that goes on a row of this list's
    // kind, each once, the first row holding an id keeping it. Whether the Major is held is the readers' to check.
    for (const [kind, rows] of [["weapons", c.weapons], ["armor", c.armor]]){
      const ok = new Set(rowMajorDefs().filter(m=>m.row.kind===kind && !m.row.follows).map(m=>m.id)), seen = new Set();
      rows.forEach(r=>{
        if (!isPlainObj(r)) return;
        const keep = (Array.isArray(r.majors) ? r.majors : []).filter(x=>typeof x==="string" && ok.has(x) && !seen.has(x) && seen.add(x));
        if (keep.length) r.majors = keep; else delete r.majors;
      });
    }
    if (typeof c.notes!=="string") c.notes="";
    if (!Array.isArray(c.audit)) c.audit=[];
    // An audit entry is only what recordAction writes: a patch of ops on the
    // character's own keys. Anything else in a file is dropped, never undone
    // (B16): undo would otherwise write wherever a crafted path pointed.
    c.audit = c.audit.filter(e=>e && typeof e==="object" && Array.isArray(e.patch)
      && e.patch.every(op=>op && typeof op==="object" && safePath(op.path)));
    // Schema 0.9 (Decision 108): a Grimoire row is a book spell ({ spellId,
    // stage, notes }) or the player's own (the typed columns, custom:true).
    // A pre-0.9 row is typed text. Tag it custom and never guess which book
    // spell a typed name meant; "Link to the book" is the player's call, the
    // same rule the 0.6 step uses for weapons. Junk rows are dropped.
    for (const id of grimoirePanelIds()){
      const rows = c.panelData[id];
      if (rows===undefined) continue;
      c.panelData[id] = (Array.isArray(rows) ? rows : []).filter(r=>r && typeof r==="object").map(r=>{
        if (typeof r.spellId!=="string"){
          // Schema 0.37 (Decision 338): an own row is Improvised or it has no stage. The count only rides with the stage.
          r.custom = true;
          if (r.stage==="improvised") r.casts = Number.isFinite(r.casts) && r.casts>0 ? Math.floor(r.casts) : 0;
          else { delete r.stage; delete r.casts; }
          return r;
        }
        const b = Object.assign({ notes:"" }, r, { stage: r.stage==="mastered" ? "mastered" : "known" });
        delete b.custom; delete b.casts;
        return b;
      });
    }
    t.aberrations = (Array.isArray(t.aberrations) ? t.aberrations : [])
      .filter(e=>e && typeof e==="object" && typeof e.id==="string")
      .map(e=>Object.assign({}, e, { permanence: e.permanence==="permanent" ? "permanent" : "temporary" }));
    // Schema 0.5 (A3): ONE specialization array replaces the three fields that
    // used to hold the same idea — identity.specialization (single-select),
    // archetypeChoices.subtype (its duplicate) and archetypeChoices.aberrations
    // (multi-select). Two parallel models were the root of A1 and A2.
    // _fillDefaults ran above against the current shape, so it has already
    // seeded an empty array; only a pre-0.5 file has anything to move.
    const ac = c.archetypeChoices;
    if (!Array.isArray(ac.specialization)) ac.specialization = [];
    if (!ac.specialization.length){
      const legacy = Array.isArray(ac.aberrations) && ac.aberrations.length ? ac.aberrations.slice()
                   : ac.subtype ? [ac.subtype]
                   : ((c.identity||{}).specialization ? [c.identity.specialization] : []);
      ac.specialization = legacy.filter(Boolean);
    }
    delete ac.aberrations; delete ac.subtype;
    // Focused Skill picks are skill ids (Decision 134): anything else is junk.
    ac.focusedSkillPicks = (Array.isArray(ac.focusedSkillPicks) ? ac.focusedSkillPicks : []).filter(x=>typeof x==="string");
    if (c.identity && typeof c.identity==="object") delete c.identity.specialization;
    // Schema 0.39 (Decision 342): an Origin is one id (text). Anything else is junk and goes; an id the data no longer
    // holds is kept (constraint 6) and read as missing.
    if (typeof ac.origin!=="string" || !ac.origin) delete ac.origin;
    // Schema 0.16 (Decision 153): a write-in archetype's own words. Every file
    // from before has none, which _fillDefaults seeded; a file's own is kept
    // field by field, as text, and anything else in it is dropped.
    const w = isPlainObj(ac.writeIn) ? ac.writeIn : {};
    ac.writeIn = { name:txt(w.name), description: typeof w.description==="string" ? w.description : null,
      classification: typeof w.classification==="string" ? w.classification : null,
      classificationText:txt(w.classificationText),
      mechanics:[...new Set((Array.isArray(w.mechanics) ? w.mechanics : []).filter(x=>typeof x==="string"))],
      // Schema 0.35 (Decision 313): a file from before has none, and gets []. The pools a file names are kept as keptPools reads them.
      pools:keptPools(w.pools),
      traits:textRows(w.traits), vulnerabilities:textRows(w.vulnerabilities) };
    // Schema 0.19 (Decision 200): Base Powers placed, a whole positive count
    // per power id, and a specialization's creation picks: an option id, or
    // a text choice's fields as text. Anything else in a file is dropped;
    // whether a pick fits the archetype is validate()'s, read when used.
    const bp = isPlainObj(ac.basePowers) ? ac.basePowers : {};
    ac.basePowers = Object.fromEntries(Object.keys(bp).map(k=>[k, Math.min(D().ip.rankCap, nonNegInt(_num(bp[k], 0)))]).filter(([, v])=>v > 0));
    // Schema 0.20 (Decision 215): the ranks CP raised on a power, normalized
    // like Base Powers. An archetype whose `powersBought` grants its Innate
    // powers gives back a Base Power placed in one (a Vampire's, before):
    // that power is rank 1, and the freed Base Powers are placed again.
    const pc = isPlainObj(ac.powerCp) ? ac.powerCp : {};
    ac.powerCp = Object.fromEntries(Object.keys(pc).map(k=>[k, Math.min(D().ip.rankCap, nonNegInt(_num(pc[k], 0)))]).filter(([, v])=>v > 0));
    const arch0 = archetype(c);
    if (arch0 && isPlainObj(arch0.powersBought) && Array.isArray(arch0.powers))
      for (const p of arch0.powers) if (isPlainObj(p) && isGranted(arch0, p)) delete ac.basePowers[p.id];
    const op = isPlainObj(ac.optionPicks) ? ac.optionPicks : {};
    ac.optionPicks = {};
    for (const k of Object.keys(op)){
      if (typeof op[k]==="string") ac.optionPicks[k] = op[k];
      else if (isPlainObj(op[k])) ac.optionPicks[k] = Object.fromEntries(Object.keys(op[k]).filter(f=>typeof op[k][f]==="string").map(f=>[f, op[k][f]]));
    }
    // The Vampire's Blood Pool panel (a max nobody computed) is its SFR now.
    if (_schemaBefore(c.meta, "0.19")) delete t.panel["blood-pool"];
    // Schema 0.14 (W41): TAGless only when a file says so, as `true`. Every
    // character from before is TAG'd, which _fillDefaults already seeded.
    c.identity.tagless = c.identity.tagless===true;
    // Schema 0.13 (A11, Decision 142): a Professional's free advantage is
    // marked `source: "natural"`, and `notes` is only ever text. Before, the
    // marker WAS the notes. Only a file from before 0.13 is read that way,
    // so a note that happens to say "natural" can't make a bought advantage
    // free. The audit's stored undo patches get the same step (C8): a patch
    // of `advantages` is the whole list or one row, never a field inside a
    // row (_arrayDiff), so an undo past this migration restores the new shape.
    if (_schemaBefore(c.meta, "0.13")){
      const mark = e => { if (e && typeof e==="object" && e.notes==="natural" && e.source===undefined){ e.source = "natural"; e.notes = ""; } };
      c.advantages.forEach(mark);
      for (const e of c.audit) for (const op of e.patch){
        if (op.path.length!==1 || op.path[0]!=="advantages") continue;
        if (Array.isArray(op.before)) op.before.forEach(mark);
        mark(op.item);
      }
    }
    for (const e of c.advantages) if (e.source!=="natural") delete e.source;
    // Schema 0.15 (Decision 150): a file from before rolled its Stat Points,
    // or hadn't yet. A locked one was built under the earlier table, whose
    // pools no longer exist in the data, so `earlierTable` says its creation
    // budgets can't be recomputed. A draft carries on under the new rules.
    const cr = c.creation;
    if (_schemaBefore(c.meta, "0.15")){
      cr.statMethod = cr.rolls.statPoints!=null && cr.rolls.statPoints!=="" ? "rolled" : "flat";
      if (cr.locked===true) cr.earlierTable = true;
    }
    if (cr.statMethod!=="rolled") cr.statMethod = "flat";
    if (cr.earlierTable!==true) delete cr.earlierTable;
    _coerceNumbers(c);
    // Schema 0.47 (Decision 359): `trackers.encounter` is this gate's. It is null, or exactly { round, from, at } on a locked character:
    // the round a whole number from 1 to 999, and `from` and `at` whole numbers from 1 to the log's last seq (one past the log reads
    // nothing, never the whole history). Anything else is null; any other key is dropped.
    _gateEncounter(c);
    _gateTimers(c);
    _gateUses(c);
    _statBonusToFocus(c);
    // meta exists but gamedataVersion is deliberately NOT seeded: inventing it
    // from the loaded data would mask the mismatch versionCheck must report.
    if (!c.meta || typeof c.meta!=="object") c.meta = {};
    // Schema 0.11 (B18, Decision 128): a file from before gets its number
    // here, and keeps it from its next save on. Schema 0.12 (Decision 133):
    // the number is a TAG, and a 0.11 NCR- number keeps its twelve characters
    // under the new prefix, so a player's older export is still the same
    // character. Anything else in the field (a hand edit, a payload) is
    // replaced, not trusted: with a TAG derived from the file's created time
    // and name when it has a valid created (Decision 326, W147), so the same
    // old file is always the same character; with a random one when not.
    // migrate() still invents no time (Decision 63): created is read, never written.
    const old = typeof c.meta.id==="string" && OLD_INTAKE_RE.exec(c.meta.id);
    if (old) c.meta.id = `TAG-${old[1]}`;
    if (!isIntakeId(c.meta.id)){
      const made = madeAt(c.meta.created);
      c.meta.id = made ? tagFromMade(made, c.identity && c.identity.name) : newIntakeId();
    }
    c.meta.schemaVersion = SCHEMA_VERSION;
    return c;
  }


  // ════ SELECTION & CONSTRAINT SYSTEM ═══════════════════════════════════
  // One system, three jobs: mutual locks and gating on advantages and
  // disadvantages, the inputs an entry demands when it is taken (a skill, an
  // option, a line of text), and the archetype specialization pick. The rev 9
  // audit §1 traced A1 and A2 to two parallel models for "the required pick";
  // this is the one model. Entries declare `excludes` / `requires` / `picks`;
  // a character stores `selections` on the entry that owns them.

  // Three kinds host picks: "advantage", "disadvantage" and "skill" (Martial
  // Arts styles). A skill's entry is a map value rather than an array element,
  // which is the only difference the rest of the system ever sees.
  const defFor = (kind, id) => kind==="disadvantage" ? disById(id)
                             : kind==="skill"        ? skillById(id)
                             : advById(id);
  const listFor  = (ch, kind) => (kind==="disadvantage" ? ch.disadvantages : ch.advantages) || [];
  const entryFor = (ch, kind, id) => kind==="skill"
    ? (((ch||{}).skills||{})[id] || null)
    : (listFor(ch, kind).find(x=>x && x.id===id) || null);

  // A character can hold the SAME advantage on two ledger rows — once free
  // through the Professional Natural Advantages pool (source:"natural") and once
  // bought with CP. They are two rows for ONE trait: the ranks add up, and the
  // choices the trait demands belong to the trait rather than to a row.
  // `favored-skill` sits in that pool AND carries picks, so this is reachable
  // with shipped data. A plain `.find(id)` returned whichever row came first,
  // so reads and writes landed on different rows depending on allocation order.
  const entryCopies = (ch, kind, id) => kind==="skill"
    ? (entryFor(ch, kind, id) ? [entryFor(ch, kind, id)] : [])
    : listFor(ch, kind).filter(x=>x && x.id===id);
  // The purchased row owns the store when there is one, so the address is
  // stable however the rows happen to be ordered.
  function canonicalEntry(ch, kind, id){
    const copies = entryCopies(ch, kind, id);
    return copies.find(x=>x.source!=="natural") || copies[0] || null;
  }
  // A skill's rank counts every source, as skillLine does: creation, IP and boosts (Decision 229).
  // Advantages and Disadvantages are their rows' ranks.
  const heldRank = (ch, kind, id) => kind==="skill"
    ? Math.max(0, ((entryFor(ch, kind, id) || {}).rank||0) + ((entryFor(ch, kind, id) || {}).ipe||0)) + boostsFor(ch, "skill", id)
    : entryCopies(ch, kind, id).reduce((s,x)=>s + Math.max(0, x.rank||0), 0);
  const traitName = id => (advById(id) || disById(id) || skillById(id) || {name:id}).name;
  // Skills host picks (Martial Arts styles) same as advantages/disadvantages, so
  // they belong in the held set too — otherwise a skill can never take part in
  // an excludes/requires pair (Decision 91, engine.js heldIds).
  const heldIds = ch => [...(ch.advantages||[]), ...(ch.disadvantages||[])]
    .filter(x=>x && x.rank>0).map(x=>x.id)
    .concat(Object.entries(ch.skills||{}).filter(([,l])=>l && l.rank>0).map(([id])=>id));

  // Mutual lock. Symmetric by construction: A excluding B locks B against A
  // even though B's entry says nothing, so the rule is stated once in the data.
  function optionLock(ch, kind, id){
    const def = defFor(kind, id);
    if (!def) return { locked:false, by:null };
    const held = heldIds(ch).filter(h=>h!==id);
    for (const other of (def.excludes||[]))
      if (held.includes(other)) return { locked:true, by:traitName(other) };
    for (const h of held){
      const d = advById(h) || disById(h) || skillById(h);
      if (d && (d.excludes||[]).includes(id)) return { locked:true, by:traitName(h) };
    }
    return { locked:false, by:null };
  }

  // Gating. Deliberately the same vocabulary as milestone prerequisites, so
  // there is one way to say "you need REF 6" in this data file, not two
  // (Decision 91 — routes through checkPrereqs).
  function requirementState(ch, kind, id){
    const def = defFor(kind, id);
    return checkPrereqs(ch, (def||{}).requires);
  }

  // The option list a pick draws from. `from.ids` is a fixed list (Common
  // Sense's four named skills), `from.category` a skill category, and an absent
  // `from` on a skill pick means the whole catalog. For option picks,
  // `from.optionsFrom` names a list the OWNING entry already carries — Martial
  // Arts styles point at `styles` rather than restating it, which is the whole
  // lesson of A1: one list, or the two drift.
  function pickOptions(pick, def){
    const f = pick.from || {};
    if (pick.type==="skill"){
      const src = f.ids ? f.ids.map(id=>skillById(id) || {id, name:id, missing:true})
                : f.category ? D().skills.filter(s=>s.category===f.category)
                : D().skills;
      return src.map(s=>({ id:s.id, name:s.name, missing:s.missing===true }));
    }
    if (pick.type==="option"){
      const src = f.optionsFrom ? ((def||{})[f.optionsFrom] || []) : (f.options||[]);
      return src.map(o=>({ id:o.id, name:o.name,
                           description:o.description || o.bonus || "" }));
    }
    return [];
  }

  // Everything the UI needs about one entry's picks, resolved once here so the
  // renderer never re-derives a count. Total: an entry that is not taken, or
  // carries no `selections`, reports need vs. nothing chosen.
  function picksFor(ch, kind, id){
    const def = defFor(kind, id);
    if (!def || !Array.isArray(def.picks)) return [];
    const entry = canonicalEntry(ch, kind, id);
    const rank  = heldRank(ch, kind, id);          // both rows, one trait
    const sel   = (entry && entry.selections && typeof entry.selections==="object") ? entry.selections : {};
    const locked = !!(ch && ch.creation && ch.creation.locked===true);
    return def.picks.map(pick=>{
      const per  = pick.count==null ? 1 : pick.count;
      const raw  = sel[pick.id];
      // Rank 0 means the entry is not held, so it asks for nothing.
      let need = rank<=0 ? 0
                 : pick.type==="text" ? 1
                 : (pick.perRank ? per*rank : per);
      // `count` is the creation cap (Decision 56). A pick marked `addInPlay` on a locked character
      // holds what was added past it, up to the options there are (Decision 229).
      if (need>0 && pick.addInPlay===true && locked && Array.isArray(raw))
        need = Math.max(need, Math.min(raw.length, pickOptions(pick, def).length));
      const text = pick.type==="text";
      const chosen = text ? (typeof raw==="string" ? raw : "")
                          : (Array.isArray(raw) ? raw.slice(0, need) : []);
      const filled = text ? (chosen.trim() ? 1 : 0)
                          : chosen.filter(v=>v!=null && v!=="").length;
      return { pick, need, chosen, filled, options: pickOptions(pick, def),
               // `optional` means the slots are a CAP, not a demand: the CRB
               // says "up to two Martial Arts styles", and one style, or none,
               // is a legal character.
               complete: pick.optional===true || filled >= need,
               // A freeform pick the CRB hands to the table ("work out the
               // details with your GM") warns; it never blocks the lock.
               gmApproval: pick.gmApproval===true };
    });
  }

  // Mutator, following addBoost: distinctness and the slot cap are rules, and
  // rules live next to the rules, not next to the DOM.
  function setSelection(ch, kind, id, pickId, index, value){
    const def = defFor(kind, id);
    let entry = canonicalEntry(ch, kind, id);
    // A skill held only by boosts has no entry yet: its first answer makes one, with no rank of its own.
    if (!entry && def && kind==="skill" && isPlainObj(ch.skills) && heldRank(ch, kind, id)>0 && (def.picks||[]).some(p=>p.id===pickId))
      entry = ch.skills[id] = { rank:0, ipe:0 };
    if (!def || !entry) return { ok:false, why:"That trait is not taken." };
    const pick = (def.picks||[]).find(p=>p.id===pickId);
    if (!pick) return { ok:false, why:"No such choice on that trait." };
    if (!entry.selections || typeof entry.selections!=="object") entry.selections = {};
    // One trait, one store. A second row must never grow its own, or the two
    // drift apart exactly the way A1/A2 did.
    for (const other of entryCopies(ch, kind, id)) if (other!==entry) delete other.selections;
    if (pick.type==="text"){
      entry.selections[pickId] = value==null ? "" : String(value);
      return { ok:true };
    }
    const state = picksFor(ch, kind, id).find(s=>s.pick.id===pickId);
    const i = Math.max(0, Number(index)||0);
    if (i >= state.need) return { ok:false, why:"No slot for that choice." };
    const v = (value==null || value==="") ? null : String(value);
    const list = Array.isArray(entry.selections[pickId]) ? entry.selections[pickId].slice() : [];
    if (v && pick.distinct && list.some((x,j)=>x===v && j!==i)){
      const nm = (state.options.find(o=>o.id===v)||{name:v}).name;
      return { ok:false, why:`${nm} is already chosen — this trait takes a different one for each rank.` };
    }
    while (list.length < state.need) list.push(null);
    list[i] = v;
    entry.selections[pickId] = list.slice(0, state.need);
    return { ok:true };
  }

  // Rank went down: drop the slots that no longer exist. Called after any rank
  // change so a saved character never carries selections it cannot show.
  function trimSelections(ch, kind, id){
    const entry = canonicalEntry(ch, kind, id);
    for (const other of entryCopies(ch, kind, id)) if (other!==entry) delete other.selections;
    if (!entry || !entry.selections) return ch;
    for (const st of picksFor(ch, kind, id)){
      if (st.pick.type==="text") continue;
      const list = entry.selections[st.pick.id];
      if (Array.isArray(list) && list.length > st.need) entry.selections[st.pick.id] = list.slice(0, st.need);
      if (st.need === 0) delete entry.selections[st.pick.id];
    }
    if (!Object.keys(entry.selections).length) delete entry.selections;
    return ch;
  }


  // Learned in play, with no price (Decision 229, Q29): a pick marked `addInPlay` takes one more answer on a
  // locked character, past its creation `count`. The GM's word is the gate; the engine asks only that the
  // entry is held and the answer is a live option not held yet. The first empty slot, else a new one.
  function addPickInPlay(ch, kind, id, pickId, value){
    const refuse = why => ({ ok:false, why });
    if (!isPlainObj(ch) || !isPlainObj(ch.creation) || ch.creation.locked!==true) return refuse("That is learned in play, once the sheet is locked.");
    const def = typeof id==="string" ? defFor(kind, id) : null;
    if (!def) return refuse("That isn't on this sheet.");
    const pick = (def.picks||[]).find(p=>p.id===pickId);
    if (!pick || pick.addInPlay!==true || pick.type==="text") return refuse("That can't be added in play.");
    if (heldRank(ch, kind, id) < 1) return refuse(`You don't have ${def.name}.`);
    const live = pickOptions(pick, def).filter(o=>!o.missing);
    const opt = typeof value==="string" ? live.find(o=>o.id===value) : null;
    if (!opt) return refuse("That isn't one of the options.");
    let entry = canonicalEntry(ch, kind, id);
    // What a file holds that isn't a live option never shows (picksFor caps at the options there are), so adding drops it
    // rather than letting it crowd the new answer out.
    const had = (entry && isPlainObj(entry.selections) && Array.isArray(entry.selections[pickId]) ? entry.selections[pickId] : [])
      .filter(v=>v==null || v==="" || live.some(o=>o.id===v));
    if (pick.distinct && had.includes(value)) return refuse(`${opt.name} is already learned.`);
    if (!entry){
      if (kind!=="skill" || !isPlainObj(ch.skills)) return refuse("That isn't on this sheet.");
      entry = ch.skills[id] = { rank:0, ipe:0 };           // held by boosts alone: its first answer makes the entry
    }
    if (!isPlainObj(entry.selections)) entry.selections = {};
    for (const other of entryCopies(ch, kind, id)) if (other!==entry) delete other.selections;
    const list = had.slice(), gap = list.findIndex(v=>v==null || v==="");
    if (gap>=0) list[gap] = value; else list.push(value);
    entry.selections[pickId] = list;
    return { ok:true, index: gap>=0 ? gap : list.length-1, name:opt.name };
  }

  // The Combat Maneuvers a held style sharpens (Decisions 229, 0530): each maneuver the skill lists, with the
  // sum of its held styles' amounts (two styles on one maneuver stack, Ken's PQ6) added to the skill's own
  // check. Only maneuvers with a bonus come back. Everything is read from the data: the skill's `maneuvers`
  // and the `maneuver` and `amount` on the entries a pick draws from (`from.optionsFrom`).
  function maneuverChecks(ch, skillId){
    const def = typeof skillId==="string" ? skillById(skillId) : null;
    if (!def || !Array.isArray(def.maneuvers) || !def.maneuvers.length) return [];
    const held = new Map(), seen = new Set();
    for (const st of picksFor(ch, "skill", skillId)){
      const list = st.pick.from && st.pick.from.optionsFrom;
      if (typeof list!=="string" || !Array.isArray(def[list])) continue;
      for (const v of st.chosen){
        const o = typeof v==="string" && !seen.has(v) ? def[list].find(x=>x && x.id===v) : null;
        const amount = o ? Number(o.amount) : 0;
        if (!o || !(amount>0) || !def.maneuvers.some(m=>m && m.id===o.maneuver)) continue;
        seen.add(v);
        const h = held.get(o.maneuver) || { bonus:0, styles:[], parts:[] };
        h.bonus += amount; h.styles.push(o.name); h.parts.push({ name:o.name, amount });
        held.set(o.maneuver, h);
      }
    }
    if (!held.size) return [];
    const base = skillLine(ch, skillId).checkBonus;
    return def.maneuvers.filter(m=>m && held.has(m.id)).map(m=>{
      const h = held.get(m.id);
      return { id:m.id, name:m.name, inflicts:(conditionById(m.inflicts)||{ name:m.inflicts }).name, bonus:h.bonus, check:base + h.bonus, styles:h.styles, parts:h.parts };
    });
  }

  // ── A3: one specialization model ─────────────────────────────────────
  // How many the archetype asks for. `countBy` is a path — "campaignPowerScaling.
  // aberrations" resolves against the current power level's scaling row. Its
  // ABSENCE means exactly one, which is what four of the five archetypes need,
  // so no data entry has to say what its silence already says.
  function specializationNeed(ch){
    const a = archetype(ch);
    const spec = a && a.specialization;
    if (!spec || !(spec.options||[]).length) return 0;
    if (!spec.countBy) return 1;
    // An entry that DECLARES a count and cannot resolve one asks for nothing.
    // Falling back to 1 invented a requirement the data never stated — on a
    // corrupt import with no power level, main raised nothing here.
    const n = dataPath(ch, spec.countBy);
    return n==null ? 0 : n;
  }
  const specializationIds = ch => (((ch||{}).archetypeChoices||{}).specialization) || [];
  // Resolved option objects, in the order chosen. Orphans (an id the data no
  // longer defines) come back name-only rather than disappearing.
  function specializationChosen(ch){
    const a = archetype(ch);
    const opts = ((a||{}).specialization||{}).options || [];
    return specializationIds(ch).map(id => opts.find(o=>o.id===id) || { id, name:id, missing:true });
  }
  // The display string that identity.specialization used to store.
  const specializationLabel = ch => specializationChosen(ch).map(o=>o.name).join(" · ");

  // ── An archetype's Origin (Decision 342) ─────────────────────────────
  // One choice beside the specialization, in the archetype's data under `origin`, stored as archetypeChoices.origin.
  // Not a specialization: nothing here reads or writes archetypeChoices.specialization. originChosen() is the one
  // answer to "has an Origin"; every other place asks it.
  function originOptions(ch){
    try {
      const b = (archetype(ch)||{}).origin;
      return isPlainObj(b) && Array.isArray(b.options) ? b.options.filter(o=>isPlainObj(o) && typeof o.id==="string" && o.id) : null;
    } catch (e) { return null; }
  }
  function originChosen(ch){
    const opts = originOptions(ch);
    if (!opts) return null;
    const ac = isPlainObj(ch.archetypeChoices) ? ch.archetypeChoices : {}, id = ac.origin;
    if (typeof id!=="string" || !id) return null;
    return opts.find(o=>o.id===id) || { id, name:id, missing:true };
  }
  function setOrigin(ch, id){
    try {
      const opts = originOptions(ch);
      if (!opts) return { ok:false, why:"This archetype has no Origin." };
      if (id!==null && !opts.some(o=>o.id===id)) return { ok:false, why:"Pick from the list." };
      if (!isPlainObj(ch.archetypeChoices)) return { ok:false, why:"This archetype has no Origin." };
      if (id===null) delete ch.archetypeChoices.origin; else ch.archetypeChoices.origin = id;
      return { ok:true, origin:id, name: id===null ? "" : txt(opts.find(o=>o.id===id).name) };
    } catch (e) { return { ok:false, why:"This archetype has no Origin." }; }
  }
  // What an Origin changes, in short phrases from its numbers: ["Starting spells +3", "Improvised spells TH +1",
  // "Mastery 25 IP × TH"]. Total: anything unreadable says nothing.
  function originChanges(o){
    if (!isPlainObj(o) || o.missing) return [];
    const signed = n => (n>0 ? "+" : "−") + Math.abs(n), out = [];
    if (Number.isInteger(o.startingSpells) && o.startingSpells) out.push(`Starting spells ${signed(o.startingSpells)}`);
    for (const g of Array.isArray(o.grants) ? o.grants : []){
      if (!spellModOk(g) || !g.amount) continue;
      const on = Array.isArray(g.stage) && g.stage.length ? `${g.stage.map(x=>x[0].toUpperCase()+x.slice(1)).join(" or ")} spells ` : "Spells ";
      out.push(`${on}${g.to.toUpperCase()} ${signed(g.amount)}`);
    }
    if (Number.isInteger(o.masteryIpPerTH) && o.masteryIpPerTH >= 1) out.push(`Mastery ${o.masteryIpPerTH} IP × TH`);
    return out;
  }
  // The Origin's name, then the specialization's, for the archetype line.
  function archetypeLine(ch){
    try {
      const o = originChosen(ch), sp = specializationLabel(ch);
      return [o ? txt(o.name) : "", sp].filter(Boolean).join(" · ");
    } catch (e) { return ""; }
  }

  // ── Cosmic Intervention (Decision 343) ─────────────────────────────────
  // An Origin may carry `interventions`: [{ id, name, tolCost, effect }], each a voluntary Rupture a player asks for by
  // spending its `tolCost` in TOL. Nothing here names an Origin or an intervention: a `spellMod` in `grants` is what a cast
  // can ask for (Aid's +3 Hits), `cascade: "always"` is a Cascade at any TOL (Save), and `lasts: "nextCheck"` is an effect
  // that waits in `trackers.interventions` until the player marks it used (Nudge). An intervention's `grants` never reach
  // grantSources, so they count only where the caller asks. The spend is Exhaustion, through `gainExhaustion`.
  // The chosen Origin's usable interventions, in the data's order, or null: an entry needs a text id and name and a whole
  // tolCost from 1.
  function interventionDefs(ch){
    try {
      const o = originChosen(ch);
      if (!o || o.missing || !Array.isArray(o.interventions)) return null;
      const list = o.interventions.filter(d=>isPlainObj(d) && typeof d.id==="string" && d.id && txt(d.name) && Number.isInteger(d.tolCost) && d.tolCost>=1);
      return list.length ? list : null;
    } catch (e) { return null; }
  }
  const ivLasts = d => isPlainObj(d) && d.lasts==="nextCheck";
  const ivStored = ch => { const t = isPlainObj(ch) ? ch.trackers : null; return isPlainObj(t) && Array.isArray(t.interventions) ? t.interventions.filter(e=>isPlainObj(e) && typeof e.id==="string" && e.id) : []; };
  // Each stored waiting entry with the intervention it names, when the chosen Origin still carries one that waits.
  function waitingEntries(ch){
    try {
      const defs = interventionDefs(ch) || [];
      return ivStored(ch).map(e=>({ id:e.id, def: defs.find(d=>d.id===e.id && ivLasts(d)) || null }));
    } catch (e) { return []; }
  }
  const ivAmount = def => Array.isArray(def.grants) ? def.grants.filter(g=>isPlainObj(g) && g.type==="checkMod" && g.amount!=null).reduce((n, g)=>n + (modAmount(g, 1) || 0), 0) : 0;
  // An entry the chosen Origin no longer carries still shows under the name any of the archetype's Origins gives it, else its id.
  const ivNameAnywhere = (ch, id) => { try {
    for (const o of originOptions(ch) || []) for (const d of Array.isArray(o.interventions) ? o.interventions : []) if (isPlainObj(d) && d.id===id && txt(d.name)) return txt(d.name);
  } catch (e) {} return id; };
  function waitingInterventions(ch){
    return waitingEntries(ch).map(w=>({ id:w.id, name: w.def ? txt(w.def.name) : ivNameAnywhere(ch, w.id), effect: w.def ? txt(w.def.effect) : "", amount: w.def ? ivAmount(w.def) : 0, known:!!w.def }));
  }
  function interventions(ch){
    try {
      const defs = interventionDefs(ch), tl = defs ? tolLeft(ch) : null;
      if (!defs || !tl) return null;
      const waiting = new Set(ivStored(ch).map(e=>e.id));
      const list = defs.map(d=>{
        const after = tl.left - d.tolCost, always = d.cascade==="always";
        return { id:d.id, name:txt(d.name), tolCost:d.tolCost, effect:txt(d.effect),
                 hits: (Array.isArray(d.grants) ? d.grants : []).filter(g=>spellModOk(g) && g.to==="hits").reduce((n, g)=>n + g.amount, 0),
                 after, cascade: after < 0 || always ? { degree:d.tolCost, always } : null,
                 note: d.flagged===true ? txt(d.playerNote) : "", lasts:ivLasts(d), waiting:waiting.has(d.id), amount:ivAmount(d) };
      });
      return { tol:{ max:tl.max, spent:tl.spent, left:tl.left }, list };
    } catch (e) { return null; }
  }
  function intervene(ch, id){
    try {
      const iv = interventions(ch);
      if (!iv) return { ok:false, why:"Only a patron intervenes." };
      const e = typeof id==="string" ? iv.list.find(x=>x.id===id) : null;
      if (!e) return { ok:false, why:"Pick from the list." };
      if (e.lasts && e.waiting) return { ok:false, why:`Your ${e.name} is still waiting. Mark it used first.` };
      const tl = tolLeft(ch), w = gainExhaustion(ch, e.tolCost);
      if (!w.ok) return { ok:false, why:w.why };
      const after = tolLeft(ch).left, out = { ok:true, id:e.id, name:e.name, cost:e.tolCost, tol:{ before:tl.left, after },
        cascade: after < 0 || e.cascade ? { degree:e.tolCost, always: !!(e.cascade && e.cascade.always) } : null };
      if (e.lasts){
        if (!Array.isArray(ch.trackers.interventions)) ch.trackers.interventions = [];
        ch.trackers.interventions.push({ id:e.id });
        out.waiting = true;
      }
      return out;
    } catch (e) { return { ok:false, why:"Only a patron intervenes." }; }
  }
  // Used: the entry goes, for anyone holding one, so a file that carries an effect can always clear it.
  function useIntervention(ch, id){
    try {
      const t = isPlainObj(ch) ? ch.trackers : null, had = typeof id==="string" && id && ivStored(ch).find(e=>e.id===id);
      if (!had) return { ok:false, why:"Nothing is waiting." };
      const w = waitingInterventions(ch).find(x=>x.id===id);
      t.interventions = t.interventions.filter(e=>!(isPlainObj(e) && e.id===id));
      return { ok:true, name: w ? w.name : id };
    } catch (e) { return { ok:false, why:"Nothing is waiting." }; }
  }

  // Decision 162: every creation point is spent before a character locks.
  // A pool with points left blocks the lock only while one of them can still
  // buy something, so a player whose last point fits nowhere (a stat's next
  // point costs 2, every skill at its cap) is never stuck.
  function spendable(ch, pool){
    if (pool==="stats"){
      const p = statPool(ch);
      if (!p || p.total==null) return false;
      const left = p.total - statSpent(ch);
      return D().stats.some(s => !statAtCap(ch, s.id) && nextStatCost(ch, s.id) <= left);
    }
    if (pool==="skills") return D().skills.some(s => {
      const cap = skillRankCap(ch, s.id);
      return cap!=null && (ch.skills[s.id] ? ch.skills[s.id].rank : 0) < cap;
    });
    if (pool==="focusBonus") return true;
    if (pool==="basePowers"){
      const st = basePowerState(ch);
      // A row CP learned takes no Base Power (Decision 264), so it is not one left to place.
      return !!st && st.left > 0 && st.rows.some(r=>!r.learned && (r.cap==null || r.placed < r.cap));
    }
    if (pool==="statBonus") return D().stats.some(s => statValue(ch, s.id) < statMax(ch, s.id).max);
    if (pool==="cp"){
      // LUCK asks canBoost, so a capped LUCK is not CP left to spend (218).
      // A power rank (Decision 215) and a Discipline's rank (135) are sinks of
      // their own, at the power rank price: LUCK no longer covers them, now
      // that it caps out (Decision 162). Custom powers and picks aren't sinks.
      const bal = cp(ch);
      if (!bal) return false;
      // A power to learn or raise (Decision 264) and a Discipline whose prerequisite is met are sinks too.
      const rankOpen = bal.left >= powerRankCost()
        && (powerCpState(ch).some(r => r.cap==null || r.rank < r.cap)
            || disciplineRanks(ch).some(d => (d.cap==null || d.start < d.cap) && (d.start > 0 || !d.needs || d.needs.met)));
      return canBoost(ch, "luck", "LUCK").ok || rankOpen
        || D().stats.some(s => canBoost(ch, "stat", s.id).ok)
        || D().skills.some(s => canBoost(ch, "skill", s.id).ok);
    }
    return false;
  }

  // Decision 392: a pool line ends the same on its step and at Review, by whether any of the points can still buy something.
  // Base Powers are placed, not spent.
  const poolTail = (ch, pool, n) => spendable(ch, pool)
    ? `. ${pool==="basePowers" ? "Place" : "Spend"} ${n===1 ? "it" : "them"} before you lock.`
    : `, and nothing left ${n===1 ? "it" : "they"} can buy.`;
  // What the bar says to do about each pool still unspent at Review.
  const poolShort = { stats:"Spend your Stat Points", skills:"Spend your Skill Points", cp:"Spend your Character Points",
    focusBonus:"Spend your Focus Stat points", statBonus:"Spend your Stat Bonus points", basePowers:"Place your Base Powers" };
  function validate(stepId, ch){
    const out = [], pl = powerLevel(ch), a = archetype(ch);
    // Decision 274: T() is an error that asks for something not yet entered (a choice, a roll, a name),
    // and E() one where something entered is wrong. Both block; only the tone differs. A to-do also says where on the
    // page it is (`at`, the wizard's data-todo) and in a few words what to do (`short`, the bar's); `step` names the
    // step its place is on, when that isn't this one.
    const E=(m)=>out.push({level:"error",msg:m}), T=(m, at, short, step)=>out.push(step ? {level:"error",msg:m,todo:true,at,short,step} : {level:"error",msg:m,todo:true,at,short}), W=(m, pool)=>out.push(pool ? {level:"warn",msg:m,pool} : {level:"warn",msg:m});
    // A pool line with points left: "3 Skill Points unspent. Spend them before you lock."
    const P=(n, one, many, verb, pool)=>W(`${n} ${n===1 ? one : many} ${verb}${poolTail(ch, pool, n)}`, pool);
    // The starting cap (Decision 134): the stepper and canBoost refuse to pass
    // it, but changing Subtype after assigning ranks can leave a skill over.
    // The skills step reports a rank over the cap; Character Points reports
    // one that only Boosts carried over.
    const overCap = withBoosts => {
      if (!pl) return;
      for (const [id, s] of Object.entries(ch.skills||{})){
        const def = skillById(id), cap = skillRankCap(ch, id);
        if (!def || cap==null) continue;
        const base = Number(s.rank)||0, boosted = base + boostsFor(ch, "skill", id);
        if (!withBoosts && base > cap) E(`${def.name} is rank ${base}. It can start at ${cap} at most.`);
        if (withBoosts && base <= cap && boosted > cap) E(`${def.name} is rank ${boosted} with Boosts. It can start at ${cap} at most.`);
      }
    };
    // The Max Character Point Boost (Decision 218): the steppers stop at it,
    // so only an old draft or a lower Campaign Power Level leaves a target over.
    const overBoost = () => {
      if (!pl) return;
      const luckBought = nonNegInt(ch.trackers.luck.bonus);
      if (luckBought > pl.maxBoost)
        E(`LUCK is bought up ${luckBought}. Max Character Point Boost at ${pl.name} is ${pl.maxBoost}.`);
      for (const b of ch.creation.boosts){
        if (b.targetType==="power" || !(b.times > pl.maxBoost)) continue;
        const def = b.targetType==="stat" ? D().stats.find(x=>x.id===b.targetId) : skillById(b.targetId);
        E(`${def ? def.name : b.targetId} is boosted ${b.times} times. Max Character Point Boost at ${pl.name} is ${pl.maxBoost}.`);
      }
    };
    // Decision 235: a stat past a trait's cap refuses the lock, on the step that can lower it (its base, a Focus or Stat
    // Bonus point, or a boost), so Continue is only held where the player can clear it. The engine never lowers one.
    for (const o of statOverCaps(ch)) if (o.stepId===stepId) E(copyOf("statMaxLock", "{stat} is {value}, over {by}'s max of {max}. Lower it on the {step} step.", o));
    if (stepId==="power-level"){ if (!pl) T("Choose a Campaign Power Level.", "power-level", "Choose a Power Level"); }
    if (stepId==="concept"){ if (!String((ch.identity||{}).name||"").trim()) T("Your character needs a name.", "name", "Name your character"); }
    if (stepId==="stats"){
      // B7: the pools are null until a power level is chosen. validate() must
      // report that, never throw — a corrupt import or an admin edit gets here
      // even though the wizard gates it.
      const p = statPool(ch);
      if (!p) T("Choose a Campaign Power Level before assigning Stat Points.", "power-level", "Choose a Power Level", "power-level");
      else if (p.total==null) T(`Enter your ${p.rollDie} Stat Point roll.`, "stat-roll", "Enter your Stat Point roll");
      else if (rollError(p.rollDie, p.roll)) E(rollError(p.rollDie, p.roll));
      else {
        const left = p.total - statSpent(ch);
        if (left < 0) E(`Stat Points overspent by ${-left}.`);
        else if (left > 0) P(left, "Stat Point", "Stat Points", "unspent", "stats");
      }
    }
    if (stepId==="archetype"){
      if (!a) { T("Choose an Archetype.", "archetype", "Choose an Archetype"); return out; }
      // Decision 153: a write-in archetype needs a name and a classification.
      // Other's own words are the table's business: warned, never blocked (78).
      if (writeInSpec(ch)){
        const w = writeInOf(ch), c = classification(ch);
        if (!txt(w.name).trim()) T("Name your archetype. What are you?", "writein-name", "Name your archetype");
        if (!c) T("Choose a classification for your archetype.", "writein-class", "Choose a classification");
        else if (c.writeIn && !txt(w.classificationText).trim()) W(`Say what ${c.name} means for you, in a word or two.`);
        // A named pool is the only thing a pool needs (Decision 313): one with no name warns, and the lock stays open.
        if (mechanicsOn(ch).includes("pools") && poolsOf(ch).some(p=>!p.name.trim())) W("Name your pool, or remove it.");
        // A row with words but no name never shows on the sheet; an empty one is just unused.
        const nameless = rows => rows.filter(r=>!r.name.trim() && [r.description, r.uses, r.effect, r.notes].some(v=>txt(v).trim())).length;
        for (const [rows, noun] of [[textRows(w.traits), "trait"], [ownPowers(ch), "power"], [textRows(w.vulnerabilities), "vulnerability"]]){
          const n = nameless(rows);
          if (n) W(`${n===1?`A ${noun}`:`${n} ${noun==="vulnerability"?"vulnerabilities":noun+"s"}`} with no name won't show on your sheet. Name ${n===1?"it":"them"}.`);
        }
      }
      // A3: one rule for every archetype. The count comes from the data
      // (`countBy`, or 1 by default), so an archetype that wants three picks
      // needs no app change — which is the point of unifying the two models.
      if (a.specialization && (a.specialization.options||[]).length){
        const need = specializationNeed(ch), have = specializationIds(ch).length;
        const label = a.specialization.label || "Specialization";
        if (a.specialization.required !== false && have < need){
          const more = need-have;
          T(need>1 ? `Choose ${need} ${label}s (${have}/${need}).` : `Choose ${aOrAn(label)} ${label}.`, "spec",
            need<=1 ? `Choose your ${label}` : `Choose ${have ? more+" more" : need} ${label}${more===1 && have ? "" : "s"}`);
        }
        if (have > need)
          E(need>1 ? `Too many ${label}s chosen (${have}/${need}).` : `Choose only one ${label}.`);
      }
      // Decision 342: an Origin is asked for like a specialization, at creation only (a locked character is asked on the sheet).
      const og = a.origin;
      if (isPlainObj(og) && (originOptions(ch)||[]).length && og.required!==false && !originChosen(ch))
        T(`Choose ${aOrAn(og.label || "Origin")} ${og.label || "Origin"}.`, "origin", `Choose your ${og.label || "Origin"}`);
      // Player-facing: the engine writes copy as well as the UI. Pulled from
      // appCopy so the voice stays a data edit (Decision 71).
      if (a.status==="tbd"){
        const t = ((D().appCopy||{}).archetypeUnwritten) || "{name}'s rules aren't finished yet.";
        W(t.replace("{name}", a.name));
      }
      const row = scalingRow(ch);
      if (row && row.focusStatBonusRoll){
        const r = ch.archetypeChoices.rolls.focusStatBonus;
        if (r==null) T(`Enter your ${row.focusStatBonusRoll} Focus Stat bonus roll.`, "focus-roll", "Enter your Focus Stat roll");
        else if (rollError(row.focusStatBonusRoll, r)) E(rollError(row.focusStatBonusRoll, r));
        else {
          const used = Object.values(ch.archetypeChoices.focusAllocation).reduce((s,v)=>s+v,0);
          if (used > r) E(`Focus Stat bonus overspent by ${used-r}.`);
          else if (used < r) P(r-used, "Focus Stat bonus point", "Focus Stat bonus points", "unallocated", "focusBonus");
        }
      }
      if (row && row.statBonusRoll){
        const r = ch.archetypeChoices.rolls.statBonus;
        if (r==null) T(`Enter your ${row.statBonusRoll} Stat Bonus roll.`, "stat-bonus-roll", "Enter your Stat Bonus roll");
        else if (rollError(row.statBonusRoll, r)) E(rollError(row.statBonusRoll, r));
        else {
          const used = Object.values(ch.archetypeChoices.statBonusAllocation).reduce((s,v)=>s+v,0);
          if (used > r) E(`Stat Bonus overspent by ${used-r}.`);
          else if (used < r) P(r-used, "Stat Bonus point", "Stat Bonus points", "unallocated", "statBonus");
        }
      }
      // Decision 91: a specialization's gate is `requires` data, read by
      // checkPrereqs. Decision 134: it and the two pools below run for any
      // archetype whose data carries them, not for one named archetype.
      for (const o of specializationChosen(ch)){
        if (!o.requires) continue;
        const r = checkPrereqs(ch, o.requires);
        // Decision 333: an unmet stat demand carries `fix:"stats"`, which the wizard's issue list turns into a button.
        const statLines = new Set(unmetStatDemands(ch, o.requires).map(u=>`${u.key} ${u.need} (you have ${u.have})`));
        for (const u of r.unmet){
          out.push(statLines.has(u) ? {level:"error", msg:`${o.name} requires ${u}.`, fix:"stats"} : {level:"error", msg:`${o.name} requires ${u}.`});
        }
      }
      const fp = focusedPicks(ch);
      if (fp){
        const cat = focusedCategoryName(fp.category);
        for (const id of fp.invalid) E(`${(skillById(id)||{name:id}).name} can't be one of your Focused Skill picks. Unchoose it.`);
        if (fp.have !== fp.need){
          const m = `Choose ${fp.need} ${cat} Skill${fp.need>1?"s":""} for your Focused Skills (${fp.have}/${fp.need}).`, more = fp.need-fp.have;
          if (fp.have < fp.need) T(m, "focused", `Choose ${fp.have ? more+" more" : fp.need} Focused Skill${(fp.have ? more : fp.need)===1?"":"s"}`);
          else E(m);
        }
      }
      // Base Powers (Decisions 200, 240), once a Bloodline is chosen:
      // short warns (the lock wants them spent), over or out of reach blocks.
      const bps = basePowerState(ch);
      if (bps && specializationIds(ch).length){
        if (bps.count==null) T("Choose a Campaign Power Level before placing Base Powers.", "power-level", "Choose a Power Level", "power-level");
        else if (bps.left < 0) E(`Base Powers overspent by ${-bps.left}.`);
        else if (bps.left > 0) P(bps.left, "Base Power", "Base Powers", "unplaced", "basePowers");
        for (const r of bps.rows) if (r.placed > r.cap)
          E(r.ranked ? `${r.name} has ${r.placed} Base Powers. One takes it at rank 1: take ${r.placed-1} back${bps.cap>1 ? ", and raise it with CP" : ""}.` : `${r.name} has no ranks. Place one Base Power in it.`);
        for (const r of bps.stray) E(`${r.name} isn't one of your powers. Take back its Base Power${r.placed>1?"s":""}.`);
      }
      // A specialization's creation choices (Decision 200). The Code's
      // tenets are written with the GM: warned, never blocked (Decision 78).
      for (const c of optionChoices(ch)){
        if (c.type==="text"){
          const left = c.fields.filter(f=>!f.value.trim()).map(f=>f.name.replace(/^The /, "the "));
          if (left.length) W(`${c.name}: write ${left.length>1 ? left.slice(0, -1).join(", ")+" and "+left[left.length-1] : left[0]} with your GM.`);
        }
        else if (!c.done) T(`Choose ${c.name}.`, "choice|"+c.id, `Choose your ${String(c.name).replace(/^The /, "")}`);
      }
      const row2 = scalingRow(ch);
      if (specializationIds(ch).length && naturalAdvantagePool(a) && row2 && row2.naturalAdvantageRanks!=null){
        const have = ch.archetypeChoices.naturalAdvantages.reduce((s,n)=>s+n.rank,0);
        if (have !== row2.naturalAdvantageRanks){
          const m = `Allocate ${row2.naturalAdvantageRanks} Natural Advantage ranks (${have}/${row2.naturalAdvantageRanks}).`, more = row2.naturalAdvantageRanks-have;
          if (more>0) T(m, "natural", `Place ${more}${have ? " more" : ""} free rank${more===1?"":"s"}`);
          else E(m);
        }
      }
    }
    if (stepId==="skills"){
      const p = skillPool(ch);
      if (!p) T("Choose a Campaign Power Level before assigning Skill Points.", "power-level", "Choose a Power Level", "power-level");
      else {
        const left = p.total - skillSpent(ch);
        if (left < 0) E(`Skill Points overspent by ${-left}.`);
        else if (left > 0) P(left, "Skill Point", "Skill Points", "unspent", "skills");
      }
      overCap(false);
      // Skills host picks too (Martial Arts styles). Same rule, same voice.
      for (const id of Object.keys(ch.skills||{})){
        const def = skillById(id);
        if (!def || !Array.isArray(def.picks)) continue;
        for (const st of picksFor(ch, "skill", id)){
          if (st.complete) continue;
          T(`Choose ${st.need} ${st.pick.label||"option"}${st.need>1?"s":""} for ${def.name} (${st.filled}/${st.need}).`, "pick|skill|"+id, `Finish ${def.name}`);
        }
      }
    }
    if (stepId==="character-points"){
      const bal = cp(ch);
      if (!bal) T("Choose a Campaign Power Level before spending Character Points.", "power-level", "Choose a Power Level", "power-level");
      else if (bal.left < 0) E(`Character Points overspent by ${-bal.left}.`);
      else if (bal.left > 0) P(bal.left, "Character Point", "Character Points", "unspent", "cp");
      overCap(true);
      overBoost();
      // Decision 152. A Professional's free Advantages are the archetype's, not bought.
      const cls = classification(ch);
      const barred = ch.advantages.filter(x=>x.source!=="natural" && !canBuyAdvantage(ch, x.id));
      if (barred.length)
        E(`${cls.name}s can't buy ${barred.map(x=>(advById(x.id)||{name:x.id}).name).join(", ")}. Only Universal Advantages are open to them.`);
      // The discipline cap (Decisions 135, 265) is its start plus the Max CP Boost, or a ceiling the data declares.
      // buyDisciplineRank stops at it, so only an edited file or a lower power level chosen afterwards can pass it.
      // Enchantment needs Evocation 3 and Alchemy Enchantment 3: lowering the one before is allowed, and named here.
      for (const d of disciplineRanks(ch)){
        if (d.cap!=null && d.start > d.cap) E(`${d.name} is rank ${d.start}. It can start at ${d.cap} at most.`);
        if (d.bought > 0 && d.needs && !d.needs.met) E(`${d.name} needs ${d.needs.name} ${d.needs.rank}. Raise ${d.needs.name} or take back ${d.name}.`);
      }
      // CP in archetype powers (Decision 215): the stepper stops at the cap
      // and at a power not held, so only an edited file, a lower power level
      // or a Base Power taken back can leave CP where it can't stay.
      const pcs = powerCpState(ch), pcIds = new Set(pcs.map(r=>r.id));
      for (const id of Object.keys(powerCpOf(ch)).filter(id=>!pcIds.has(id))){
        const p = ((a||{}).powers||[]).find(x=>x && x.id===id), held = archetypePowers(ch).some(x=>x.id===id);
        E(held ? `${txt(p.name)} has no ranks to raise. Take back the CP in it.` : `${p ? txt(p.name) : id} isn't a power you hold. Take back the CP in it.`);
      }
      for (const r of pcs) if (r.cap!=null && r.rank > r.cap) E(`${r.name} is rank ${r.rank}. It can start at ${r.cap} at most.`);
      // Starting spells (Decision 111). Evocation and TOL are only final on
      // this step, so the picks are checked here. Short of the count warns,
      // like an unspent pool; a spell above the rank or one too many blocks.
      const ss = startingSpells(ch);
      if (ss){
        const wrong = ss.roll==null ? "" : rollError(ss.rollDie, ss.roll);
        if (ss.roll==null) W(`Enter your ${ss.rollDie} starting spells roll.`);
        else if (wrong) E(wrong);
        for (const o of ss.over) E(`${o.name} needs ${ss.discipline} ${o.th}. Buy the rank or choose another spell.`);
        for (const o of ss.notCast) E(`${o.name} is made with ${o.form}, never cast, so it can't be a starting spell. Choose another.`);
        const counted = !wrong && ss.count!=null;   // a roll the die can't make says nothing of how many spells are left
        if (counted && ss.have > ss.count) E(`Too many starting spells (${ss.have}/${ss.count}).`);
        else if (counted && ss.have < ss.count)
          W(`${ss.count-ss.have} starting spell${ss.count-ss.have>1?"s":""} left to choose (${ss.have}/${ss.count}).`);
      }
      // Locks, gates, and the inputs a trait demands. Reported once
      // per taken entry, in the order the player sees them.
      for (const [kind, list] of [["advantage", ch.advantages||[]], ["disadvantage", ch.disadvantages||[]]]){
        for (const entry of list){
          if (!entry || !(entry.rank>0)) continue;
          const def = defFor(kind, entry.id);
          if (!def) continue;                       // versionCheck reports orphans
          const lock = optionLock(ch, kind, entry.id);
          if (lock.locked) E(`${def.name} and ${lock.by} can't be taken together.`);
          const req = requirementState(ch, kind, entry.id);
          if (!req.ok) E(`${def.name} requires ${req.unmet.join("; ")}.`);
          // Prose prerequisites (gear/note/gmApproval) are the table's call, same
          // as a milestone's manual prereqs — warned, never blocked (Decision 91).
          for (const m of req.manual) W(`${def.name} — ${m}`);
          for (const st of picksFor(ch, kind, entry.id)){
            if (st.complete) continue;
            const label = st.pick.label || def.name;
            if (st.pick.type==="text"){
              // The mechanical picks are the app's business; the fiction is the
              // table's. A player who has not had the GM conversation yet is
              // warned, never blocked out of locking their character.
              const m = `${def.name} — ${label}${/[.!?]$/.test(label)?"":"."}`;
              st.gmApproval ? W(m) : T(m, `pick|${kind}|${entry.id}`, `Finish ${def.name}`);
            } else {
              const noun = st.pick.type==="skill" ? "Skill" : "option";
              T(`Choose ${st.need} ${noun}${st.need>1?"s":""} for ${def.name} (${st.filled}/${st.need}).`, `pick|${kind}|${entry.id}`, `Finish ${def.name}`);
            }
          }
        }
      }
    }
    if (stepId==="review"){
      // Decision 334: the Çredits roll is the player's, and the lock waits for it, as it does for the Stat Point roll (150).
      const cr = pl && pl.startingCredits;
      if (cr){
        const roll = ch.creation.rolls.credits;
        if (roll==null) T(`Enter your starting Çredits roll (${cr.roll} × ${cr.multiplier}).`, "credits", "Enter your Çredits roll");
        else if (rollError(cr.roll, roll)) E(rollError(cr.roll, roll));
      }
      // Decision 162: a step only warns of points left, so the player can
      // move freely; the lock needs them spent while any can still buy.
      // Decision 392: the step's words already end as the lock's rule does.
      for (const s of ["power-level","concept","stats","archetype","skills","character-points"])
        for (const i of validate(s,ch)){
          if (!i.pool) out.push(Object.assign({}, i, { step: i.step || s }));
          else if (spendable(ch, i.pool)) T(i.msg, "pool|"+i.pool, poolShort[i.pool] || "Spend your points", s);
          else out.push({level:"warn", msg:i.msg, step:s});
        }
      // At lock, a written-in archetype is the GM's call (Decision 153). Copy
      // from appCopy, so the voice stays a data edit (Decision 71).
      if (writeInSpec(ch)){
        const t = ((D().appCopy||{}).archetypeWrittenIn) || "{name} is your GM's call.";
        W(t.replace("{name}", archetypeContent(ch).name));
      }
    }
    return out;
  }

  // Decision 235: starting Çredits are seeded at the lock (`opts.lock`, the lock click) or while the character is still
  // being made, and never again once locked. A Wealthy bought in play pays nothing; the ledger is how a locked
  // character's Çredits move, so an empty one with a locked sheet holds what the lock seeded.
  function buildExport(ch, opts){
    const c = JSON.parse(JSON.stringify(ch));
    c.meta.updated = new Date().toISOString();
    c.meta.gamedataVersion = D().meta.gamedataVersion;
    const pl = powerLevel(ch);
    // Seed starting Çredits from the creation roll — but never overwrite a
    // tracked total once play transactions exist.
    const seeding = !(ch.creation && ch.creation.locked===true) || !!(opts && opts.lock===true), total = startingCredits(ch).total;
    if (pl && seeding && total!=null && (c.trackers.credits.ledger||[]).length===0)
      c.trackers.credits.current = total;
    // Decision 296: Reputation's and Burned's starts are written once, at the lock, as ledger lines, so rep stays an input.
    // The `start` marker on a line is what makes a second lock write nothing for that trait.
    if (opts && opts.lock===true && isPlainObj(c.trackers) && isPlainObj(c.trackers.crank)){
      const cr = c.trackers.crank;
      if (!Array.isArray(cr.ledger)) cr.ledger = [];
      for (const e of crankStart(ch)){
        if (cr.ledger.some(l=>isPlainObj(l) && l.start===e.id)) continue;
        cr.ledger.push({ date:new Date().toISOString(), amount:e.amount, note:`Start: ${e.name} rank ${e.rank}`, start:e.id });
        cr.rep = (Number(cr.rep)||0) + e.amount;
      }
    }
    return c;
  }

  function versionCheck(c){
    const issues = [];
    const saved = (c.meta||{}).gamedataVersion;
    if (saved !== D().meta.gamedataVersion)
      issues.push("This file was saved under older rules and opens under the current ones. Export it to keep this copy.");
    for (const id of Object.keys(c.skills||{}))
      if (!skillById(id)) issues.push(orphanLine("Skill", id));
    for (const a of c.advantages||[])
      if (!advById(a.id)) issues.push(orphanLine("Advantage", a.id));
    for (const d of c.disadvantages||[])
      if (!disById(d.id)) issues.push(orphanLine("Disadvantage", d.id));
    for (const e of ((c.trackers||{}).conditions)||[])
      if (e && !conditionById(e.id)) issues.push(orphanLine("Condition", e.id));
    const abs = (c.trackers||{}).aberrations;
    for (const e of Array.isArray(abs) ? abs : [])
      if (e && !aberrationById(e.id)) issues.push(orphanLine("Aberration", e.id));
    // Loadout, Grimoire and specialization ids (C9). Each reader already shows
    // an orphan as a name with nothing behind it; this says so on load, too.
    listOf(c, "weapons").forEach((e, i)=>{ const l = weaponLine(c, i);
      if (l && l.missing) issues.push(orphanLine("Weapon", l.name)); });
    listOf(c, "armor").forEach(e=>{ if (e && typeof e==="object" && !e.custom && !armorDefById(e.id))
      issues.push(orphanLine("Armor", String(e.id))); });
    listOf(c, "gear").forEach((e, i)=>{ const l = gearLine(c, i);
      if (l && l.missing) issues.push(orphanLine("Gear", l.name)); });
    for (const l of grimoire(c).lines)
      if (l.missing) issues.push(orphanLine("Spell", l.spellId));
    for (const o of specializationChosen(c))
      if (o.missing) issues.push(orphanLine("Specialization", o.id));
    { const o = originChosen(c); if (o && o.missing) issues.push(orphanLine("Origin", o.id)); }
    // Milestone ids, then the IP journal against IPE
    for (const t of ((c.progression||{}).milestones||{}).minor||[])
      if (!(D().milestones.minorShared||[]).some(m=>m.id===t.id))
        issues.push(orphanLine("Minor Milestone", t.id));
    const noted = new Set();
    for (const t of ((c.progression||{}).milestones||{}).major||[]){
      if (!majorById(c, t && t.id)){
        issues.push(orphanLine("Major Milestone", t && t.id));
        continue;
      }
      // Decision 217: a General Major on an archetype that isn't offered them
      // stays on the character; this only says so, once.
      const g = (D().milestones.majorGeneral||[]).find(m=>m.id===t.id);
      if (g && !t.custom && !noted.has(t.id) && !majorListed(c).some(m=>m.id===t.id)){
        noted.add(t.id);
        issues.push(`${txt(g.name)} isn't on this archetype's Major list any more. The character keeps it.`);
      }
    }
    const log = (((c.progression||{}).ip)||{}).log||[];
    const perTarget = {};
    // An Advantage, a Disadvantage or a restore leaves no IPE to match: the rows and the
    // trackers are the record (Decision 227), so they are never read as a hand edit.
    const UNLEDGERED = ["advantage", "disadvantage", "restore"];
    for (const e of log) if (e.kind!=="grant" && !UNLEDGERED.includes(e.targetType))
      perTarget[e.targetType+"|"+e.targetId] = (perTarget[e.targetType+"|"+e.targetId]||0)+1;
    for (const [k,n] of Object.entries(perTarget)){
      const [type,id] = k.split("|");
      // Mastery isn't IPE (Decision 108): a spell's spend is matched by its
      // Grimoire row saying Mastered. Read as a skill it looked like a hand
      // edit on every Arcanist who had mastered anything (B11).
      if (type==="spell"){
        const p = grimoirePanel(c), rows = p && c.panelData && Array.isArray(c.panelData[p.id]) ? c.panelData[p.id] : [];
        const row = rows.find(r=>r && r.spellId===id), name = (spellById(id)||{name:id}).name;
        if (!row || row.stage!=="mastered")
          issues.push(`IP journal shows ${name} Mastered, but the Grimoire doesn't — it may have been edited by hand.`);
        continue;
      }
      // A power's spend bought a row (Decision 153) or a rank (Decision 194);
      // its id names the row or the Discipline. A rank's entry has a `to`,
      // and their count is the IPE the power should hold.
      if (type==="power"){
        const e = log.find(x=>x.targetType==="power" && x.targetId===id);
        const name = e && txt(e.name) ? e.name : "a power";
        if (!powerRanks(c).some(p=>p.id===id)){
          issues.push(`IP journal shows IP spent on ${name}, but that power isn't on the sheet any more.`);
          continue;
        }
        const raises = log.filter(x=>x && x.kind!=="grant" && x.targetType==="power" && x.targetId===id && typeof x.to==="number").length;
        const ipe = powerIpeOf(c, id);
        if (raises !== ipe) issues.push(`IP journal shows ${raises} rank${raises===1?"":"s"} bought for ${name} but it holds ${ipe} — totals may have been edited by hand.`);
        continue;
      }
      const ipe = type==="stat" ? ((c.stats||{})[id]||{}).ipe||0
                                : ((c.skills||{})[id]||{}).ipe||0;
      if (ipe !== n) issues.push(`IP journal shows ${n} increase${n>1?"s":""} on ${id} but IPE is ${ipe} — totals may have been edited by hand.`);
    }
    return issues;
  }

  // ── Tables (GM mode, Decisions 170–173) ─────────────────────────────────
  // A GM's table is its own file, .shadows-table.json, with its own id and its
  // own schema version. migrateTable() is its gate, as migrate() is a
  // character's: a table file is made to be shared, so it's untrusted
  // (Decision 124). The engine knows nothing of the feature switch (173).
  const TABLE_ID_RE = new RegExp(`^TBL-${INTAKE_BODY}$`);
  const NOTE_ID_RE = /^N-[0-9A-HJKMNP-TV-Z]{8}$/;
  const CAST_ID_RE = /^C-[0-9A-HJKMNP-TV-Z]{8}$/;
  const INTERACTION_ID_RE = /^I-[0-9A-HJKMNP-TV-Z]{8}$/;
  const ENCOUNTER_ID_RE = /^EN-[0-9A-HJKMNP-TV-Z]{8}$/;
  const ROW_ID_RE = /^R-[0-9A-HJKMNP-TV-Z]{8}$/;
  const SESSION_ID_RE = /^SE-[0-9A-HJKMNP-TV-Z]{8}$/;
  const LOG_SESSION_ID_RE = /^S-[0-9A-HJKMNP-TV-Z]{8}$/;   // a player's Session Log entry (Decision 324), apart from a table's SE-
  const THREAD_ID_RE = /^TH-[0-9A-HJKMNP-TV-Z]{8}$/;
  const PLACE_ID_RE = /^PL-[0-9A-HJKMNP-TV-Z]{8}$/;
  const FACTION_ID_RE = /^FA-[0-9A-HJKMNP-TV-Z]{8}$/;
  const CLOCK_ID_RE = /^CK-[0-9A-HJKMNP-TV-Z]{8}$/;
  const GAZETTEER_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const isTableId = v => typeof v==="string" && TABLE_ID_RE.test(v);
  function newTableId(){
    const s = randomChars(12);
    return `TBL-${s.slice(0,4)}-${s.slice(4,8)}-${s.slice(8,12)}`;
  }
  const _str = v => typeof v==="string" ? v : "";
  const _isoOrNull = v => typeof v==="string" && Number.isFinite(Date.parse(v)) ? v : null;
  // A note, both sides (Decision 323): { id, title, text, category, tags, session, created, updated }. A category is one typed
  // string; tags are typed strings, trimmed, at most 40 characters, each kept once whatever its case (the first spelling wins).
  // Stored as written: nothing here is derived (constraint 7).
  const NOTE_TAG_MAX = 40;
  const _noteCategory = v => _str(v).trim();
  function _noteTags(v){
    const out = [], seen = new Set();
    for (const x of (Array.isArray(v) ? v : [])){
      if (typeof x!=="string") continue;
      const tag = x.trim().slice(0, NOTE_TAG_MAX).trim(), key = tag.replace(/[‘’ʼ]/g, "'").toLowerCase();
      if (!tag || seen.has(key)) continue;
      seen.add(key); out.push(tag);
    }
    return out;
  }
  // Cleans one note in place. `sessionIds` is the set of ids the same file's sessions hold; a note naming none is unfiled.
  function _note(n, usedIds, sessionIds){
    n.title = _str(n.title);
    n.text = _str(n.text);
    n.category = _noteCategory(n.category);
    n.tags = _noteTags(n.tags);
    n.session = typeof n.session==="string" && sessionIds && sessionIds.has(n.session) ? n.session : null;
    if (!(typeof n.id==="string" && NOTE_ID_RE.test(n.id)) || usedIds.has(n.id)) n.id = newTableNoteId(usedIds);
    usedIds.add(n.id);
    n.created = _isoOrNull(n.created);
    n.updated = _isoOrNull(n.updated);
    return n;
  }
  const _isObj = o => !!o && typeof o==="object" && !Array.isArray(o);
  // Is `v` a version string newer than `base`? (_schemaBefore reads
  // meta.schemaVersion, so a table's own stamp needs its own twin.)
  function _versionNewer(v, base){
    if (typeof v!=="string") return false;
    const parse = x => x.split(".").map(Number);
    const have = parse(v), want = parse(base);
    if (have.some(n=>!Number.isFinite(n))) return false;
    for (let i=0;i<Math.max(have.length, want.length);i++){
      const d = (have[i]||0) - (want[i]||0);
      if (d) return d > 0;
    }
    return false;
  }
  function newTableNoteId(used){
    let id;
    do id = `N-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newCastId(used){
    let id;
    do id = `C-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newInteractionId(used){
    let id;
    do id = `I-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newLogSessionId(used){
    let id;
    do id = `S-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newSessionId(used){
    let id;
    do id = `SE-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newThreadId(used){
    let id;
    do id = `TH-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newPlaceId(used){
    let id;
    do id = `PL-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newFactionId(used){
    let id;
    do id = `FA-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newClockId(used){
    let id;
    do id = `CK-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  // A whole number, or null: "6" is 6, and 6.5, {} and "x" are nothing.
  function _int(v){
    if (typeof v==="string" && /^\s*-?\d+\s*$/.test(v)) v = Number(v);
    return typeof v==="number" && Number.isSafeInteger(v) ? v : null;
  }
  const _tier = v => { const n = _int(v); return n!==null && n>=1 ? n : null; };
  const CAST_STATUSES = ["alive","dead","missing","gone"];
  // The list's order, whatever the filter: who is in play first, the dead last.
  const CAST_ORDER = ["alive","missing","gone","dead"];
  const CAST_TEXT = ["name","flavor","description","origin","enemyRole","motivation","resources","line","ifPushed","gmNote"];
  const _strList = v => (Array.isArray(v) ? v : typeof v==="string" ? [v] : []).filter(x=>typeof x==="string");
  // Roles are trimmed and never empty, so a card never reads "Fixer /".
  const _roleList = v => _strList(v).map(x=>x.trim()).filter(Boolean);
  // The ids a block is keyed by come from the data (Decision 135): the stats,
  // and the derived stats of type sumOfModifiers, which the Codex authors.
  const _authoredDefs = () => D().derived.filter(d=>d.type==="sumOfModifiers");
  // A stat block, coerced (Decision 175). Unknown keys ride along, never read.
  function _block(b){
    if (!_isObj(b)) return null;
    if (!_isObj(b.stats)) b.stats = {};
    for (const s of D().stats) b.stats[s.id] = _int(b.stats[s.id]);
    if (!_isObj(b.authored)) b.authored = {};
    for (const d of _authoredDefs()) b.authored[d.id] = _int(b.authored[d.id]);
    b.skills = (Array.isArray(b.skills) ? b.skills : []).filter(_isObj);
    for (const k of b.skills){
      k.name = _str(k.name);
      k.total = _int(k.total);
      k.skill = typeof k.skill==="string" && skillById(k.skill) ? k.skill : null;
    }
    b.armor = (Array.isArray(b.armor) ? b.armor : []).filter(x=>typeof x==="string");
    b.gear = (Array.isArray(b.gear) ? b.gear : []).filter(x=>typeof x==="string");
    b.traits = (Array.isArray(b.traits) ? b.traits : []).filter(_isObj);
    for (const k of b.traits){ k.name = _str(k.name); k.text = _str(k.text); }
    return b;
  }
  // Where a copy came from (Decision 182): an entry in a pack, by the pack's id,
  // the entry's id and the name it had. The pack lives outside the table, so the
  // name is stored; anything that isn't exactly that is nothing.
  const PACK_ID_RE = /^PK-[0-9A-HJKMNP-TV-Z]{8}$/;
  const RECORD_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;
  function _castFrom(f){
    if (!_isObj(f) || f.kind!=="entry" || typeof f.name!=="string") return null;
    if (!(typeof f.pack==="string" && PACK_ID_RE.test(f.pack))) return null;
    if (!(typeof f.id==="string" && RECORD_ID_RE.test(f.id))) return null;
    return f;
  }
  // Wounds a member carries between fights (Decision 294): damage and Massive levels,
  // two whole non-negative numbers capped at 999, or null when both are 0. Anything else is 0.
  function _wounds(v){
    if (!_isObj(v)) return null;
    const n = x => typeof x==="number" && Number.isFinite(x) && x>0 ? Math.min(999, Math.floor(x)) : 0;
    const damage = n(v.damage), massive = n(v.massive);
    return damage || massive ? { damage, massive } : null;
  }
  // One cast member, coerced the way a note is. `used` holds the ids taken.
  function _castMember(n, used){
    n.wounds = _wounds(n.wounds);
    for (const k of CAST_TEXT) n[k] = _str(n[k]);
    n.npcRoles = _roleList(n.npcRoles);
    n.affiliations = _roleList(n.affiliations);
    n.tier = _tier(n.tier);
    if (!CAST_STATUSES.includes(n.status)) n.status = "alive";
    if (!(typeof n.id==="string" && CAST_ID_RE.test(n.id)) || used.has(n.id)) n.id = newCastId(used);
    used.add(n.id);
    n.block = _block(n.block);
    n.from = _castFrom(n.from);
    // Schema 0.11 (Decision 210): Fights with the crew. True only when it is.
    n.ally = n.ally===true;
    n.created = _isoOrNull(n.created);
    n.updated = _isoOrNull(n.updated);
  }
  // What passed between the crew and the cast (Decision 177). The kind is the
  // only part anything reads, so it is a fixed list; anything else is null.
  // "fought" is written by an encounter's end (Decision 193).
  const INTERACTION_KINDS = ["shared","learned","helped","wronged","killed","owes","owed","fought"];
  const _kind = v => INTERACTION_KINDS.includes(v) ? v : null;
  // A local day, YYYY-MM-DD, that is a real one: 2026-02-30 is nothing.
  function _day(v){
    const m = typeof v==="string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2]-1, +m[3]));
    return d.getUTCFullYear()===+m[1] && d.getUTCMonth()===+m[2]-1 && d.getUTCDate()===+m[3] ? v : null;
  }
  // A link to a cast member (Decision 178). One that points at nobody is kept:
  // it reads as the name it was given, or as gone.
  function _castLinks(v){
    const out = (Array.isArray(v) ? v : []).filter(l=>_isObj(l) && l.kind==="cast" && typeof l.id==="string" && CAST_ID_RE.test(l.id));
    for (const l of out) if (typeof l.name!=="string") delete l.name;
    return out;
  }
  // A link to an encounter (Decision 241): a fight's line names the encounter it was written at.
  // A link to none on the table is kept (178); a name rides only as a string. Anything else is no link.
  function _encounterLink(v){
    if (!_isObj(v) || v.kind!=="encounter" || typeof v.id!=="string" || !ENCOUNTER_ID_RE.test(v.id)) return null;
    const out = { kind:"encounter", id:v.id };
    if (typeof v.name==="string") out.name = v.name;
    return out;
  }
  // A link to a place (Decision 243): a line says where it happened. A link to none on the table
  // is kept (178); a name rides only as a string. A cast-kind link, or anything else, is no link.
  function _placeLink(v){
    if (!_isObj(v) || v.kind!=="place" || typeof v.id!=="string" || !PLACE_ID_RE.test(v.id)) return null;
    const out = { kind:"place", id:v.id };
    if (typeof v.name==="string") out.name = v.name;
    return out;
  }
  // A gazetteer id, or nothing. One this version's data doesn't have is kept: a newer app may know it.
  const _gazId = v => typeof v==="string" && GAZETTEER_ID_RE.test(v) ? v : null;
  // Where a place came from (Decision 243): the gazetteer entry, and its name as it was when copied.
  function _gazFrom(v){
    const id = _isObj(v) && v.kind==="gazetteer" ? _gazId(v.id) : null;
    if (!id) return null;
    const out = { kind:"gazetteer", id };
    if (typeof v.name==="string") out.name = v.name;
    return out;
  }
  // A place's Site Profile (Decision 251): a pack link as a cast member's is, and the name it had when picked.
  // The profile itself is read from the pack every time. Anything but that shape is no link.
  function _siteLink(v){
    if (!_isObj(v) || v.kind!=="site" || !(typeof v.pack==="string" && PACK_ID_RE.test(v.pack)) || _recordId(v.id)===null) return null;
    const out = { kind:"site", pack:v.pack, id:v.id };
    if (typeof v.name==="string") out.name = v.name;
    return out;
  }
  // One row a character: a typed name (blank while it is being typed) and a count from 0 to 99. A row that isn't one is dropped.
  const _exposureRows = v => (Array.isArray(v) ? v : []).filter(_isObj).map(r=>{ const n = _int(r.n); return { name:_str(r.name), n:n===null ? 0 : Math.max(0, Math.min(99, n)) }; });
  function _place(p, used){
    p.name = _str(p.name);
    p.from = _gazFrom(p.from);
    p.territory = _gazId(p.territory);
    p.zone = _gazId(p.zone);
    p.district = _str(p.district);
    p.neighborhood = _str(p.neighborhood);
    p.environment = _gazId(p.environment);
    p.notes = _str(p.notes);
    p.site = _siteLink(p.site);
    p.siteLevel = _recordId(p.siteLevel);
    p.exposure = _exposureRows(p.exposure);
    if (!(typeof p.id==="string" && PLACE_ID_RE.test(p.id)) || used.has(p.id)) p.id = newPlaceId(used);
    used.add(p.id);
    p.created = _isoOrNull(p.created);
    p.updated = _isoOrNull(p.updated);
  }
  // A faction and its clocks (Decisions 244–245). The ids below are written to files and never change;
  // the words a GM reads for them are FACTION_TYPE_LABELS and the UI's.
  const FACTION_TYPES = ["gang", "corp", "government", "cult", "collective", "other"];
  const FACTION_TYPE_LABELS = { gang:"Gang", corp:"Corp", government:"Government", cult:"Cult", collective:"Collective", other:"Other" };
  const FACTION_ATTENTION = ["neutral", "aware", "active"];
  const FACTION_STANCES = [-2, -1, 0, 1, 2];
  const FACTION_FROM_KINDS = ["faction", "power"];
  const CLOCK_SEGMENTS_MIN = 2, CLOCK_SEGMENTS_MAX = 12, CLOCK_SEGMENTS_DEFAULT = 4;
  const _factionType = v => typeof v==="string" && FACTION_TYPES.includes(v) ? v : null;
  const _factionAttention = v => typeof v==="string" && FACTION_ATTENTION.includes(v) ? v : null;
  const _factionStance = v => { const n = typeof v==="string" ? null : _int(v); return n!==null && n>=-2 && n<=2 ? n : null; };
  const _clockSegments = v => { const n = _int(v); return n!==null && n>=CLOCK_SEGMENTS_MIN && n<=CLOCK_SEGMENTS_MAX ? n : CLOCK_SEGMENTS_DEFAULT; };
  const _clockFilled = (v, segments) => { const n = _int(v); return n===null ? 0 : Math.max(0, Math.min(segments, n)); };
  function _faction(f, used){
    for (const k of ["name", "base", "wants", "reach", "notes"]) f[k] = _str(f[k]);
    f.from = _gazFrom(f.from);
    f.type = _factionType(f.type);
    f.territory = _gazId(f.territory);
    f.keyNpcs = _castLinks(f.keyNpcs);
    f.tippingFor = _strList(f.tippingFor);
    f.tippingAgainst = _strList(f.tippingAgainst);
    f.stance = _factionStance(f.stance);
    f.attention = _factionAttention(f.attention);
    if (!(typeof f.id==="string" && FACTION_ID_RE.test(f.id)) || used.has(f.id)) f.id = newFactionId(used);
    used.add(f.id);
    f.created = _isoOrNull(f.created);
    f.updated = _isoOrNull(f.updated);
  }
  // Who owns a clock (Decisions 245, 251, 252): a faction, a place or an encounter, by its id. An owner of a kind this version doesn't
  // know is kept as it is and shown nowhere, so a newer app's file loses none; anything else is no owner.
  function _clockOwner(on){
    if (!_isObj(on) || typeof on.kind!=="string" || typeof on.id!=="string") return null;
    if (on.kind==="faction") return FACTION_ID_RE.test(on.id) ? { kind:"faction", id:on.id } : null;
    if (on.kind==="place") return PLACE_ID_RE.test(on.id) ? { kind:"place", id:on.id } : null;
    if (on.kind==="encounter") return ENCOUNTER_ID_RE.test(on.id) ? { kind:"encounter", id:on.id } : null;
    return /^[a-z]+$/.test(on.kind) && on.id.length<=40 ? on : null;
  }
  function _clock(c, used){
    for (const k of ["name", "advances", "whenFull"]) c[k] = _str(c[k]);
    c.segments = _clockSegments(c.segments);
    c.filled = _clockFilled(c.filled, c.segments);
    c.on = _clockOwner(c.on);
    if (!(typeof c.id==="string" && CLOCK_ID_RE.test(c.id)) || used.has(c.id)) c.id = newClockId(used);
    used.add(c.id);
    c.created = _isoOrNull(c.created);
    c.updated = _isoOrNull(c.updated);
  }
  // A session (Decision 203): the number is the GM's, the journal is the Campaign
  // Journal's six parts (227). Unknown keys ride along, never read.
  const JOURNAL_PARTS = ["happened","fallout","threads","impact","reflection","seed"];
  // Hours are half hours from 0 to 24, else nothing.
  const _hours = v => {
    if (typeof v==="string" && /^\s*\d+(\.\d+)?\s*$/.test(v)) v = Number(v);
    return typeof v==="number" && Number.isFinite(v) && v>=0 && v<=24 && v*2===Math.round(v*2) ? v : null;
  };
  const _number = v => { const n = _int(v); return n!==null && n>=0 ? n : null; };
  // The award log (Decisions 205–206): null until the GM writes the close-out,
  // then { at, lines, jobs } (jobs: Decision 302). A line that makes no sense is dropped, never repaired.
  // An away line has no Milestone Point; a present one has no off-screen tier.
  function _closeLine(l){
    if (!_isObj(l)) return null;
    const name = _str(l.name).trim();
    if (!name) return null;
    l.name = name;
    l.present = l.present===true;
    const ip = _int(l.ip), credits = _int(l.credits);
    l.ip = ip!==null && ip>=0 ? ip : null;
    l.credits = credits!==null && credits>=0 ? credits : null;
    l.milestone = l.present && l.milestone===true;
    l.tier = !l.present && typeof l.tier==="string" && (crankData().tiers||[]).some(k=>k.id===l.tier) ? l.tier : null;
    l.note = _str(l.note);
    return l;
  }
  // A CRANK job settled tonight (Decision 302): a title, how it ended, an optional tier and thread, a payout
  // on a paid ending, and a crew of present names with their shares. A part that makes no sense is dropped;
  // a job with no title, no known ending or no crew on the log is dropped whole. Rep is the ending's, never stored.
  const crankOutcomes = () => (Array.isArray(crankData().outcomes) ? crankData().outcomes : []).filter(_isObj);
  function _closeJob(j, present){
    if (!_isObj(j)) return null;
    const title = _str(j.title).trim();
    const o = crankOutcomes().find(e=>e.id===j.outcome);
    if (!title || !o) return null;
    const crew = [], seen = new Set();
    for (const m of (Array.isArray(j.crew) ? j.crew : [])){
      if (!_isObj(m)) continue;
      const k = _fold(_str(m.name));
      if (!present.has(k) || seen.has(k)) continue;
      seen.add(k);
      crew.push({ name:present.get(k), share:o.paid===true ? _number(m.share) : null });
    }
    if (!crew.length) return null;
    return { title, thread:typeof j.thread==="string" && THREAD_ID_RE.test(j.thread) ? j.thread : null, outcome:o.id,
             tier:typeof j.tier==="string" && (crankData().tiers||[]).some(k=>k.id===j.tier) ? j.tier : null,
             pay:o.paid===true ? _number(j.pay) : null, crew };
  }
  function _close(c){
    if (!_isObj(c) || !Array.isArray(c.lines)) return null;
    c.at = _isoOrNull(c.at);
    const seen = new Set();
    c.lines = c.lines.map(_closeLine).filter(l=>{
      if (!l) return false;
      const k = _fold(l.name);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const present = new Map(c.lines.filter(l=>l.present).map(l=>[_fold(l.name), l.name]));
    c.jobs = (Array.isArray(c.jobs) ? c.jobs : []).map(j=>_closeJob(j, present)).filter(Boolean);
    return c;
  }
  function _session(x, used){
    x.title = _str(x.title);
    x.close = _close(x.close);
    x.number = _number(x.number);
    x.date = _day(x.date);
    x.present = _roleList(x.present);
    x.hours = typeof x.hours==="number" ? _hours(x.hours) : null;
    if (!_isObj(x.journal)) x.journal = {};
    for (const k of JOURNAL_PARTS) x.journal[k] = _str(x.journal[k]);
    if (!(typeof x.id==="string" && SESSION_ID_RE.test(x.id)) || used.has(x.id)) x.id = newSessionId(used);
    used.add(x.id);
    x.created = _isoOrNull(x.created);
    x.updated = _isoOrNull(x.updated);
  }
  const THREAD_STATUSES = ["open","resolved","dropped"];
  function _thread(x, used, sessions){
    x.title = _str(x.title);
    x.notes = _str(x.notes);
    if (!THREAD_STATUSES.includes(x.status)) x.status = "open";
    x.opened = typeof x.opened==="string" && sessions.has(x.opened) ? x.opened : null;
    x.closed = x.status!=="open" && typeof x.closed==="string" && sessions.has(x.closed) ? x.closed : null;
    x.current = x.current===true && x.status==="open";
    if (!(typeof x.id==="string" && THREAD_ID_RE.test(x.id)) || used.has(x.id)) x.id = newThreadId(used);
    used.add(x.id);
    x.created = _isoOrNull(x.created);
    x.updated = _isoOrNull(x.updated);
  }
  function _interaction(x, used, sessions){
    x.session = typeof x.session==="string" && sessions && sessions.has(x.session) ? x.session : null;
    x.kind = _kind(x.kind);
    x.cast = _castLinks(x.cast);
    x.encounter = _encounterLink(x.encounter);
    x.place = _placeLink(x.place);
    x.crew = _roleList(x.crew);
    x.text = _str(x.text);
    x.date = _day(x.date);
    if (!(typeof x.id==="string" && INTERACTION_ID_RE.test(x.id)) || used.has(x.id)) x.id = newInteractionId(used);
    used.add(x.id);
    x.created = _isoOrNull(x.created);
    x.updated = _isoOrNull(x.updated);
  }
  // The table file's shape. A bump needs a migrateTable() step in the same change.
  const TABLE_SCHEMA_VERSION = "0.23";
  function newTable(name){
    const now = new Date().toISOString();
    return { meta:{ kind:"shadows-table", id:newTableId(), name:String(name ?? ""),
                    tableSchemaVersion:TABLE_SCHEMA_VERSION, created:now, updated:now },
             notes:[], cast:[], places:[], factions:[], clocks:[], interactions:[], encounters:[], sessions:[], threads:[], players:[], copies:[], audit:[] };
  }
  // Which kind of file is this? A file with no kind is a character: every file
  // ever exported is. Only a table says so.
  function fileKind(obj){
    if (!_isObj(obj)) return "unknown";
    const m = obj.meta;
    if (!_isObj(m) || !("kind" in m)) return "character";
    return m.kind==="shadows-table" ? "table" : m.kind==="shadows-pack" ? "pack" : "unknown";
  }
  // `opts.keepCopies` is an undo's: a removed seat's copy outlives the undos that follow the removal, until the table is next opened (Decision 254).
  function migrateTable(t, opts){
    // Work on a copy, so nothing aliases the caller's object. Unknown keys
    // ride along untouched and are never read; known ones are set by name.
    let c;
    try { c = _isObj(t) ? JSON.parse(JSON.stringify(t)) : {}; } catch (e) { c = {}; }
    if (!_isObj(c.meta)) c.meta = {};
    const m = c.meta;
    m.kind = "shadows-table";
    if (!isTableId(m.id)) m.id = newTableId();
    m.name = _str(m.name);
    // Decision 63: the gate invents no timestamps.
    m.created = _isoOrNull(m.created);
    m.updated = _isoOrNull(m.updated);
    // A newer stamp is kept (and reported by tableCheck): an older app must
    // not lower it and so hide that it dropped what it didn't know.
    // Version-gated steps go here, in the order migrate() keeps its own. They
    // read the stamp the file arrived with, so they run before it's rewritten.
    //   Schema 0.2 (Decision 174): a table gets a cast.
    const arrived = m.tableSchemaVersion;
    if (typeof arrived!=="string" || _versionNewer("0.2", arrived)){
      if (!Array.isArray(c.cast)) c.cast = [];
    }
    //   Schema 0.3 (Decision 177): a table gets interactions, and a cast member affiliations.
    if (typeof arrived!=="string" || _versionNewer("0.3", arrived)){
      if (!Array.isArray(c.interactions)) c.interactions = [];
    }
    //   Schema 0.4 (Decision 182): a cast member remembers the pack entry it was copied from.
    if (typeof arrived!=="string" || _versionNewer("0.4", arrived)){
      for (const n of (Array.isArray(c.cast) ? c.cast : [])) if (_isObj(n)) n.from = null;
    }
    //   Schema 0.5 (Decision 188): a table gets encounters.
    if (typeof arrived!=="string" || _versionNewer("0.5", arrived)){
      if (!Array.isArray(c.encounters)) c.encounters = [];
    }
    //   Schema 0.6 (Decision 191): a row keeps its Massive levels and its armor's wear.
    if (typeof arrived!=="string" || _versionNewer("0.6", arrived)){
      for (const e of (Array.isArray(c.encounters) ? c.encounters : [])) if (_isObj(e))
        for (const r of (Array.isArray(e.rows) ? e.rows : [])) if (_isObj(r)){ r.massive = 0; r.armorLoss = 0; r.scrapped = false; r.armorId = null; }
    }
    //   Schema 0.7 (Decision 193): a row remembers who it was kept as, and whether it was hit.
    if (typeof arrived!=="string" || _versionNewer("0.7", arrived)){
      for (const e of (Array.isArray(c.encounters) ? c.encounters : [])) if (_isObj(e))
        for (const r of (Array.isArray(e.rows) ? e.rows : [])) if (_isObj(r)){ r.kept = null; r.struck = false; }
    }
    //   Schema 0.8 (Decisions 203–204): a table keeps its sessions and threads; an interaction, its session.
    if (typeof arrived!=="string" || _versionNewer("0.8", arrived)){
      if (!Array.isArray(c.sessions)) c.sessions = [];
      if (!Array.isArray(c.threads)) c.threads = [];
      for (const x of (Array.isArray(c.interactions) ? c.interactions : [])) if (_isObj(x)) x.session = null;
    }
    //   Schema 0.9 (Decisions 205–206): a session keeps its award log.
    if (typeof arrived!=="string" || _versionNewer("0.9", arrived)){
      for (const x of (Array.isArray(c.sessions) ? c.sessions : [])) if (_isObj(x)) x.close = null;
    }
    //   Schema 0.10 (Decision 208): a note remembers the session it was written in. Nothing is guessed.
    if (typeof arrived!=="string" || _versionNewer("0.10", arrived)){
      for (const n of (Array.isArray(c.notes) ? c.notes : [])) if (_isObj(n)) n.session = null;
    }
    //   Schema 0.11 (Decision 210): an encounter runs one at a time and has the crew and one other side;
    //   a row is on a side by its kind; no cast member is an ally. Nothing is guessed.
    if (typeof arrived!=="string" || _versionNewer("0.11", arrived)){
      for (const e of (Array.isArray(c.encounters) ? c.encounters : [])) if (_isObj(e)){
        const other = _firstOtherId(e);
        e.by = "person";
        e.sides = [{ id:"crew", name:"" }, { id:other, name:"" }];
        for (const r of (Array.isArray(e.rows) ? e.rows : [])) if (_isObj(r)) r.side = r.kind==="pc" ? "crew" : other;
      }
      for (const n of (Array.isArray(c.cast) ? c.cast : [])) if (_isObj(n)) n.ally = false;
    }
    //   Schema 0.12 (Decision 212): a table keeps an activity log. Nothing is guessed.
    if (typeof arrived!=="string" || _versionNewer("0.12", arrived)) c.audit = [];
    //   Schema 0.13 (Decision 241): a line may link the encounter it was written at. Nothing is guessed (203).
    if (typeof arrived!=="string" || _versionNewer("0.13", arrived))
      for (const x of (Array.isArray(c.interactions) ? c.interactions : [])) if (_isObj(x)) x.encounter = null;
    //   Schema 0.14 (Decision 243): a table keeps places, and a line may say where. Nothing is guessed (203).
    if (typeof arrived!=="string" || _versionNewer("0.14", arrived)){
      if (!Array.isArray(c.places)) c.places = [];
      for (const x of (Array.isArray(c.interactions) ? c.interactions : [])) if (_isObj(x)) x.place = null;
    }
    //   Schema 0.15 (Decisions 244–245): a table keeps factions and clocks. Nothing is converted (203).
    if (typeof arrived!=="string" || _versionNewer("0.15", arrived)){
      if (!Array.isArray(c.factions)) c.factions = [];
      if (!Array.isArray(c.clocks)) c.clocks = [];
    }
    //   Schema 0.16 (Decision 251): a place may take a Site Profile, and keeps its level and each character's Exposure.
    //   Nothing is converted, and no profile is guessed from a place's ground (203).
    if (typeof arrived!=="string" || _versionNewer("0.16", arrived))
      for (const p of (Array.isArray(c.places) ? c.places : [])) if (_isObj(p)){
        if (!("site" in p)) p.site = null;
        if (!("siteLevel" in p)) p.siteLevel = null;
        if (!("exposure" in p)) p.exposure = [];
      }
    //   Schema 0.17 (Decisions 252, 253): an encounter keeps the worksheet's plan and an opening, and a row its delay.
    //   Nothing is converted, and no opening is guessed from a row's Stealth (203).
    if (typeof arrived!=="string" || _versionNewer("0.17", arrived))
      for (const e of (Array.isArray(c.encounters) ? c.encounters : [])) if (_isObj(e)){
        if (!("design" in e)) e.design = {};
        if (!("opening" in e)) e.opening = null;
        for (const r of (Array.isArray(e.rows) ? e.rows : [])) if (_isObj(r) && !("delay" in r)) r.delay = null;
      }
    //   Schema 0.18 (Decisions 254, 255): a table keeps players, their seats and the copies of their characters.
    //   Nothing is converted, and no seat is guessed from a typed name (203).
    if (typeof arrived!=="string" || _versionNewer("0.18", arrived)){
      if (!Array.isArray(c.players)) c.players = [];
      if (!Array.isArray(c.copies)) c.copies = [];
    }
    //   Schema 0.20 (Decision 294): a cast member carries wounds. Nothing is converted (203): every member is unhurt.
    if (typeof arrived!=="string" || _versionNewer("0.20", arrived))
      for (const n of (Array.isArray(c.cast) ? c.cast : [])) if (_isObj(n)) n.wounds = null;
    //   Schema 0.21 (Decision 302): a written award log keeps the night's CRANK jobs. Nothing is guessed from a line's credits (203).
    if (typeof arrived!=="string" || _versionNewer("0.21", arrived))
      for (const x of (Array.isArray(c.sessions) ? c.sessions : [])) if (_isObj(x) && _isObj(x.close)) x.close.jobs = [];
    //   Schema 0.22 (Decision 303): a session keeps a name. Nothing is guessed (203): every session starts unnamed.
    if (typeof arrived!=="string" || _versionNewer("0.22", arrived))
      for (const x of (Array.isArray(c.sessions) ? c.sessions : [])) if (_isObj(x)) x.title = "";
    //   Schema 0.23 (Decision 323): a note keeps a category and tags. Nothing is guessed (203): every note starts with neither.
    if (typeof arrived!=="string" || _versionNewer("0.23", arrived))
      for (const n of (Array.isArray(c.notes) ? c.notes : [])) if (_isObj(n)){ n.category = ""; n.tags = []; }
    //   Schema 0.19 (Decision 261): a side keeps its Combat Sense roll. A wave fight not ended takes each side's best
    //   as 210 read it, so a fight saved mid-round opens in the order it had; everything else starts with none.
    //   The seed reads the gated rows, so the gate does it (_encounters).
    const seedRolls = typeof arrived!=="string" || _versionNewer("0.19", arrived);
    if (!_versionNewer(m.tableSchemaVersion, TABLE_SCHEMA_VERSION)) m.tableSchemaVersion = TABLE_SCHEMA_VERSION;
    const usedCast = new Set();
    c.cast = (Array.isArray(c.cast) ? c.cast : []).filter(_isObj);
    for (const n of c.cast) _castMember(n, usedCast);
    // Sessions first: the ids threads and interactions name are checked against them.
    const usedSession = new Set();
    c.sessions = (Array.isArray(c.sessions) ? c.sessions : []).filter(_isObj);
    for (const x of c.sessions) _session(x, usedSession);
    // Notes after sessions: a note's session is checked against the ids above (Decision 208).
    const used = new Set();
    c.notes = (Array.isArray(c.notes) ? c.notes : []).filter(_isObj);
    for (const n of c.notes) _note(n, used, usedSession);
    const usedPlace = new Set();
    c.places = (Array.isArray(c.places) ? c.places : []).filter(_isObj);
    for (const p of c.places) _place(p, usedPlace);
    const usedFaction = new Set();
    c.factions = (Array.isArray(c.factions) ? c.factions : []).filter(_isObj);
    for (const f of c.factions) _faction(f, usedFaction);
    const usedClock = new Set();
    c.clocks = (Array.isArray(c.clocks) ? c.clocks : []).filter(_isObj);
    for (const k of c.clocks) _clock(k, usedClock);
    const usedThread = new Set();
    c.threads = (Array.isArray(c.threads) ? c.threads : []).filter(_isObj);
    for (const x of c.threads) _thread(x, usedThread, usedSession);
    let sawCurrent = false;
    for (const x of c.threads){ if (x.current){ if (sawCurrent) x.current = false; sawCurrent = true; } }
    const usedInteraction = new Set();
    c.interactions = (Array.isArray(c.interactions) ? c.interactions : []).filter(_isObj);
    for (const x of c.interactions) _interaction(x, usedInteraction, usedSession);
    _encounters(c, seedRolls);
    // Players first, then the copies, which read the seats (Decision 254).
    _players(c);
    _copies(c, !!(opts && opts.keepCopies));
    // Undo never crosses a schema step (Decision 48's Revisit): a file saved by an older
    // app comes in with an empty trail. Otherwise every entry is gated.
    c.audit = typeof arrived!=="string" || _versionNewer(TABLE_SCHEMA_VERSION, arrived) ? [] : _tableAuditGate(c.audit);
    return c;
  }
  function tableCheck(t){
    const v = _isObj(t) && _isObj(t.meta) ? t.meta.tableSchemaVersion : null;
    return _versionNewer(v, TABLE_SCHEMA_VERSION)
      ? ["This table was saved by a newer version of the app. What this version doesn't know is kept, but not shown."]
      : [];
  }
  // ════ THE TABLE'S ACTIVITY LOG (Decision 212) ════════════════════════
  // A table keeps the character's audit model: every change one entry
  // { seq, date, label, patch }, undone last first. A table stores only inputs
  // (constraint 7), so one structural diff covers every writer, named or not.
  // The diff runs against a baseline the caller keeps (the table as it stood
  // after the last record), because most writers have already run by the time
  // the UI records.
  const TABLE_AUDIT_MAX = 500;            // entries kept; the oldest go first
  const TABLE_FOLD_MS = 5*60*1000;        // typing in one field folds while the last keystroke is this recent
  // The records a table holds, in the order a label names them.
  // `players` is one (Decision 254); `copies` is not: a copy is a whole character per import, and the player's file is its source.
  const TABLE_RECORDS = ["encounters", "sessions", "cast", "places", "factions", "clocks", "interactions", "threads", "notes", "players"];
  const _tableCore = t => { const o = { meta:{ name:_isObj(t) && _isObj(t.meta) ? t.meta.name : undefined } };
    for (const k of TABLE_RECORDS) o[k] = _isObj(t) ? t[k] : undefined; return o; };
  // The ops between two tables. Only the records and the table's name: the
  // stamps and the log itself are not changes a GM made.
  function diffTable(before, after){
    const ops = [], b = _tableCore(before), a = _tableCore(after);
    _walk(b.meta.name, a.meta.name, ["meta", "name"], ops, true);
    for (const k of TABLE_RECORDS) _walk(b[k], a[k], [k], ops, true);
    return ops;
  }
  const _recName = (coll, r) => coll==="cast" ? (_str(r.name).trim() || "Unnamed")
    : coll==="sessions" ? sessionTitle(r)
    : coll==="encounters" ? encounterTitle(r)
    : coll==="places" ? placeTitle(null, r)
    : coll==="factions" ? factionTitle(null, r)
    : coll==="clocks" ? (_str(r.name).trim() || "a clock")
    : coll==="threads" ? (_str(r.title).trim() || "Untitled")
    : coll==="notes" ? (_str(r.title).trim() || "a note")
    : coll==="players" ? (_str(r.name).trim() || "Unnamed player")
    : "a line";
  function _recLabel(verb, coll, r){
    const n = _recName(coll, r);
    if (coll==="interactions") return `${verb} a line`;
    if (verb==="Added"){
      if (coll==="cast") return `Added ${n} to the cast`;
      if (coll==="threads") return `Added the thread ${n}`;
      if (coll==="notes") return n==="a note" ? "Added a note" : `Added the note ${n}`;
      return `Added ${n}`;
    }
    if (verb==="Removed"){
      if (coll==="threads") return `Removed the thread ${n}`;
      if (coll==="notes") return n==="a note" ? "Removed a note" : `Removed the note ${n}`;
      return `Removed ${n}`;
    }
    return coll==="notes" && n!=="a note" ? `Changed the note ${n}` : `Changed ${n}`;
  }
  // The words for an entry, read from the records the patch touches: the verb
  // from what happened to each, the name from the record. Changes inside an
  // encounter's rows, sides or Conditions belong to the encounter.
  // The collections whose records own clocks, and the kind a clock's `on` names them by.
  const CLOCK_OWNER_RECORDS = { factions:"faction", places:"place", encounters:"encounter" };
  function _clockOwnerChanged(before, after, c){
    const coll = _isObj(c.on) ? Object.keys(CLOCK_OWNER_RECORDS).find(k=>CLOCK_OWNER_RECORDS[k]===c.on.kind) : null;
    if (!coll) return false;
    const find = t => (_isObj(t) && Array.isArray(t[coll]) ? t[coll] : []).find(r=>_isObj(r) && r.id===c.on.id);
    const was = find(before), now = find(after);
    return !!was && !!now && !_eq(was, now);
  }
  // What a step in a running fight did, from the encounter before and after it (S23). An encounter's own writers
  // (Next, Start, Act now, a row added or removed, a Condition) all land as "Changed <the encounter's name>" otherwise,
  // which says which fight and nothing about the step. Null when nothing here is worth naming: the caller falls back.
  function _encChangeLabel(was, now){
    const rowName = r => _str(r && r.name).trim() || "Someone";
    const rows = e => (_isObj(e) && Array.isArray(e.rows) ? e.rows : []).filter(_isObj);
    const title = encounterTitle(now), wr = rows(was), nr = rows(now);
    if (was.status==="planned" && now.status==="running") return `Started ${title}`;
    const ids = new Set(wr.map(r=>r.id)), nids = new Set(nr.map(r=>r.id));
    const came = nr.filter(r=>!ids.has(r.id)), went = wr.filter(r=>!nids.has(r.id));
    if (came.length || went.length){
      const one = came.length ? came[0] : went[0], n = came.length ? came.length : went.length;
      const who = n===1 ? rowName(one) : `${n} rows`;
      return came.length ? `Added ${who} to ${title}` : `Removed ${who} from ${title}`;
    }
    if (now.status==="running"){
      const actor = nr.find(r=>r.id===now.turn);
      const wa = Array.isArray(was.acted) ? was.acted.length : 0, na = Array.isArray(now.acted) ? now.acted.length : 0;
      if ((_int(now.round) || 0) > (_int(was.round) || 0)) return `Reset: round ${now.round}`;
      const waiting = nr.find(r=>_isObj(r.delay) && !_isObj((wr.find(x=>x.id===r.id) || {}).delay));
      if (waiting) return `${rowName(waiting)} waits`;
      if (na > wa) return actor ? `Next: round ${now.round}, ${rowName(actor)} acts` : `Next: round ${now.round} is over`;
      if (was.turn!==now.turn && actor) return `${rowName(actor)} acts`;
    }
    if (!_eq(was.opening, now.opening)) return `Changed the opening of ${title}`;
    const conds = r => Array.isArray(r && r.conditions) ? r.conditions : [];
    for (const r of nr){
      const w = wr.find(x=>x.id===r.id); if (!w) continue;
      if (conds(r).length > conds(w).length) return `Added a Condition to ${rowName(r)}`;
      if (conds(r).length < conds(w).length) return `Removed a Condition from ${rowName(r)}`;
      if (!_eq(conds(w), conds(r))) return `Changed a Condition on ${rowName(r)}`;
    }
    return null;
  }
  // What a press on a note's tags or category did, from the note before and after it (Decision 323). Typing a title or text
  // isn't one of these: null, and the caller falls back to "Changed the note ...".
  function _noteChangeLabel(was, now){
    const name = _str(now.title).trim(), wt = _noteTags(was.tags), nt = _noteTags(now.tags);
    const key = x => _fold(x), has = (list, x) => list.some(y=>key(y)===key(x));
    const who = name ? `"${name}"` : "a note";
    const added = nt.filter(x=>!has(wt, x)), dropped = wt.filter(x=>!has(nt, x));
    if (added.length || dropped.length){
      return added.length ? `Tagged ${who} ${added.join(", ")}` : `Untagged ${who} ${dropped.join(", ")}`;
    }
    const c = _noteCategory(now.category);
    if (c!==_noteCategory(was.category) && _str(was.title)===_str(now.title) && _str(was.text)===_str(now.text))
      return c ? `Filed ${who} under ${c}` : `Filed ${who} under no category`;
    return null;
  }
  function tableActionLabel(before, after, patch){
    const fallback = "Changed the table";
    try {
      const touched = new Set();
      let renamed = false;
      for (const op of (Array.isArray(patch) ? patch : [])){
        if (!_isObj(op) || !Array.isArray(op.path)) continue;
        if (op.path[0]==="meta") renamed = true; else touched.add(op.path[0]);
      }
      // An add or a remove names only what came and went: the lines a removal renames are collateral.
      const came = [], changed = [];
      const gone = new Set();
      for (const coll of TABLE_RECORDS){
        if (!touched.has(coll)) continue;
        const was = new Map(), now = new Set();
        for (const r of (_isObj(before) && Array.isArray(before[coll]) ? before[coll] : [])) if (_isObj(r)) was.set(r.id, r);
        for (const r of (_isObj(after) && Array.isArray(after[coll]) ? after[coll] : [])){
          if (!_isObj(r)) continue;
          now.add(r.id);
          // A clock added with its owner changed in the same patch is collateral of that change (251): a profile's clock copied onto a place.
          if (!was.has(r.id) && coll==="clocks" && _clockOwnerChanged(before, after, r)) continue;
          if (!was.has(r.id)) came.push(_recLabel("Added", coll, r));
          else if (!_eq(was.get(r.id), r)) changed.push((coll==="encounters" && _encChangeLabel(was.get(r.id), r)) || (coll==="notes" && _noteChangeLabel(was.get(r.id), r)) || _recLabel("Changed", coll, was.get(r.id)));
        }
        // An owner's removal names the owner; the clocks that went with it are collateral, whoever owned them (245, 251).
        for (const [id, r] of was) if (!now.has(id)){
          if (CLOCK_OWNER_RECORDS[coll]) gone.add(`${CLOCK_OWNER_RECORDS[coll]}:${id}`);
          if (coll==="clocks" && _isObj(r.on) && gone.has(`${r.on.kind}:${r.on.id}`)) continue;
          came.push(_recLabel("Removed", coll, r));
        }
      }
      const found = came.length ? came : changed;
      if (!found.length) return renamed ? "Renamed the table" : fallback;
      return found.length===1 ? found[0] : `${found[0]} and ${found.length-1} more`;
    } catch (e) { return fallback; }
  }
  const _pathGet = (o, path) => { for (const k of path){ if (!o || typeof o!=="object") return undefined; o = o[k]; } return o; };
  const _nowIso = v => { const d = v==null ? new Date() : new Date(v); return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString(); };
  // Record what changed in `t` since `before`, as one entry. Nothing changed:
  // nothing recorded. Typing in one field folds into one entry while it
  // touches the same paths under the same label within five minutes, keeping
  // the first keystroke's `before`; a field that ends where it began leaves
  // no entry. `opts.fold === false` is for a press, which is never typing.
  function recordTableAction(t, before, label, now, opts){
    if (!_isObj(t) || !_isObj(before)) return { ok:false, noop:true };
    const patch = diffTable(before, t);
    if (!patch.length) return { ok:false, noop:true };
    if (!Array.isArray(t.audit)) t.audit = [];
    const log = t.audit, when = _nowIso(now), last = log[log.length-1];
    const scalar = ops => ops.every(o=>o.type==="scalar");
    const pathsOf = ops => ops.map(o=>JSON.stringify(o.path)).sort().join("|");
    // A record's own `updated` stamp moves with every keystroke, unless two land in one
    // millisecond: it's not one of the fields a burst is matched on, or kept to.
    const isStamp = o => o.path[o.path.length-1]==="updated";
    const core = ops => ops.filter(o=>!isStamp(o));
    const gap = last ? Date.parse(when) - Date.parse(last.date) : NaN;
    if (!core(patch).length){
      // Only stamps moved (a field's change handler re-sending what its input events already wrote):
      // nothing a GM did, so never an entry of its own. The newest takes them, so an undo puts them back.
      if (!last || !Array.isArray(last.patch)) return { ok:false, noop:true };
      for (const o of patch) if (!last.patch.some(q=>pathsOf([q])===pathsOf([o]))) last.patch.push(o);
      return { ok:true, folded:true, entry:last };
    }
    if (!(opts && opts.fold===false) && last && Array.isArray(last.patch) && scalar(last.patch) && scalar(patch)
        && core(patch).length && gap>=0 && gap<TABLE_FOLD_MS && pathsOf(core(last.patch))===pathsOf(core(patch))){
      // The paths above pin the burst to the same fields of the newest entry's record (the baseline is
      // rebased after every record and undo, so no index moved between). An explicit label must match;
      // otherwise the entry keeps the words it got on its first keystroke, naming the record as it was
      // before the burst, so a name being typed doesn't rename its own entry.
      const same = label ? label===last.label : true;
      if (same){
        last.date = when;
        // A category being typed is one entry whose words follow it: "Filed X under Ru" becomes "... under Rules" (Decision 323).
        if (!label && /^Filed /.test(last.label)) last.label = tableActionLabel(before, t, patch);
        for (const o of patch) if (isStamp(o) && !last.patch.some(q=>pathsOf([q])===pathsOf([o]))) last.patch.push(o);
        if (core(last.patch).every(o=>_eq(o.before, _pathGet(t, o.path)))){ log.pop(); return { ok:true, folded:true, dropped:true, entry:null }; }
        return { ok:true, folded:true, entry:last };
      }
    }
    const entry = { seq:(last && Number.isInteger(last.seq) ? last.seq : 0) + 1, date:when,
                    label:label || tableActionLabel(before, t, patch), patch };
    log.push(entry);
    while (log.length > TABLE_AUDIT_MAX) log.shift();
    return { ok:true, entry, folded:false };
  }
  // Undo the newest entry, last in first out. It isn't logged. What it restores
  // came from the file too, so the table is gated afresh, in place: S.table
  // stays the same object.
  function undoTableAction(t){
    if (!_isObj(t) || !_isObj(t.meta) || t.meta.kind!=="shadows-table") return { ok:false, why:"That isn't a table." };
    const log = Array.isArray(t.audit) ? t.audit : [];
    if (!log.length) return { ok:false, why:"Nothing to undo." };
    const entry = log[log.length-1];
    const patch = Array.isArray(entry && entry.patch) ? entry.patch : [];
    for (let i=patch.length-1;i>=0;i--) _applyOp(t, patch[i]);
    log.pop();
    t.audit = log;
    const gated = migrateTable(t, { keepCopies:true });
    for (const k of Object.keys(t)) delete t[k];
    Object.assign(t, gated);
    return { ok:true, undone:entry };
  }
  function clearTableActivity(t){
    if (!_isObj(t)) return { ok:false, why:"That isn't a table." };
    t.audit = [];
    return { ok:true };
  }
  // The gate for a trail that came from a file. An entry survives only if every
  // op can be applied and lands on a table record (or the table's name): never
  // meta.id, the version, the stamps or the log itself.
  const _wholeNum = n => Number.isInteger(n) && n>=0;
  function _tableOpOk(op){
    if (!_isObj(op) || !safePath(op.path)) return false;
    const p = op.path;
    if (!p.every(k=>typeof k==="string" || _wholeNum(k))) return false;
    if (!((p.length===2 && p[0]==="meta" && p[1]==="name") || TABLE_RECORDS.includes(p[0]))) return false;
    if (op.type==="scalar") return true;
    if (op.type!=="array") return false;
    if (op.op==="append") return _wholeNum(op.count);
    if (op.op==="removeAt") return _wholeNum(op.index) && op.item!==undefined;
    if (op.op==="insertAt") return _wholeNum(op.index) && (op.count===undefined || (_wholeNum(op.count) && op.count>=1));
    if (op.op==="set") return Array.isArray(op.before);
    return false;
  }
  function _tableAuditGate(list){
    const out = [];
    for (const e of (Array.isArray(list) ? list : [])){
      if (!_isObj(e) || !_wholeNum(e.seq) || typeof e.label!=="string") continue;
      if (e.date!==null && _isoOrNull(e.date)===null) continue;
      if (!Array.isArray(e.patch) || !e.patch.length || !e.patch.every(_tableOpOk)) continue;
      out.push({ seq:e.seq, date:e.date, label:e.label, patch:e.patch });
    }
    return out.slice(-TABLE_AUDIT_MAX);
  }
  const _tableStamp = (t, n) => { const now = new Date().toISOString(); t.meta.updated = now; if (n) n.updated = now; };
  // The one session dated that day, else null: none, or more than one (Decisions 203, 208).
  function _sessionOnDay(t, day){
    const d = _day(day);
    const days = d ? _sessions(t).filter(e=>e.date===d) : [];
    return days.length===1 ? days[0].id : null;
  }
  function addTableNote(t, f){
    f = _isObj(f) ? f : {};
    // A jot is a note with a line to say; the Notes tab's New note may still be empty.
    if (f.jot===true && !_str(f.text).trim()) return { ok:false, why:"Write something first." };
    const now = new Date().toISOString();
    const used = new Set(t.notes.map(n=>n.id));
    // A jot files to the session being played (Decision 270); the Notes tab's New note, with no jot, keeps the day's one.
    const session = _sessions(t).some(e=>e.id===f.session) ? f.session
      : f.jot===true ? (openSession(t) || {}).id ?? null : _sessionOnDay(t, f.date);
    const n = { id:newTableNoteId(used), title:_str(f.title), text:_str(f.text), category:_noteCategory(f.category), tags:_noteTags(f.tags), session, created:now, updated:now };
    t.notes.unshift(n);
    _tableStamp(t);
    return { ok:true, id:n.id };
  }
  function editTableNote(t, id, f){
    const n = t.notes.find(x=>x.id===id);
    if (!n) return { ok:false, why:"No such note." };
    if (_isObj(f)){
      if ("title" in f) n.title = _str(f.title);
      if ("text" in f) n.text = _str(f.text);
      if ("category" in f) n.category = _noteCategory(f.category);
      if ("tags" in f) n.tags = _noteTags(f.tags);
      if ("session" in f && (f.session===null || _sessions(t).some(e=>e.id===f.session))) n.session = f.session;
    }
    _tableStamp(t, n);
    return { ok:true };
  }
  function removeTableNote(t, id){
    const i = t.notes.findIndex(x=>x.id===id);
    if (i < 0) return { ok:false, why:"No such note." };
    t.notes.splice(i, 1);
    _tableStamp(t);
    return { ok:true };
  }

  // ── A player's notes (Decision 324): Decision 323's shape on the sheet, under `noteCards` ────────────────────────────────
  // A note's session is the id of an entry in the Session Log. Typed text, so each is a stored input (constraint 7).
  const _cards = ch => Array.isArray(ch && ch.noteCards) ? ch.noteCards : (ch && typeof ch==="object" ? (ch.noteCards = []) : []);
  const _logIds = ch => new Set((Array.isArray(ch && ch.sessions) ? ch.sessions : []).filter(_isObj).map(e=>e.id).filter(x=>typeof x==="string"));
  function addNoteCard(ch, f){
    if (!ch || typeof ch!=="object") return { ok:false, why:"No character." };
    f = _isObj(f) ? f : {};
    const list = _cards(ch), used = new Set(list.filter(_isObj).map(n=>n.id));
    const now = new Date().toISOString();
    const n = { id:newTableNoteId(used), title:_str(f.title), text:_str(f.text), category:_noteCategory(f.category), tags:_noteTags(f.tags),
      session:typeof f.session==="string" && _logIds(ch).has(f.session) ? f.session : null, created:now, updated:now };
    list.unshift(n);
    return { ok:true, id:n.id };
  }
  function editNoteCard(ch, id, f){
    const n = _cards(ch).find(x=>_isObj(x) && x.id===id);
    if (!n) return { ok:false, why:"No such note." };
    if (_isObj(f)){
      if ("title" in f) n.title = _str(f.title);
      if ("text" in f) n.text = _str(f.text);
      if ("category" in f) n.category = _noteCategory(f.category);
      if ("tags" in f) n.tags = _noteTags(f.tags);
      if ("session" in f && (f.session===null || _logIds(ch).has(f.session))) n.session = f.session;
    }
    n.updated = new Date().toISOString();
    return { ok:true };
  }
  function removeNoteCard(ch, id){
    const list = _cards(ch), i = list.findIndex(x=>_isObj(x) && x.id===id);
    if (i < 0) return { ok:false, why:"No such note." };
    list.splice(i, 1);
    return { ok:true };
  }
  // Deletes a Session Log entry, and unfiles the notes that named it, in one change (Decision 324).
  function removeSessionEntry(ch, i){
    if (!ch || !Array.isArray(ch.sessions) || !Number.isInteger(i) || i < 0 || i >= ch.sessions.length) return { ok:false, why:"No such session." };
    const [gone] = ch.sessions.splice(i, 1), id = _isObj(gone) ? gone.id : null;
    if (typeof id==="string") for (const n of _cards(ch)) if (_isObj(n) && n.session===id) n.session = null;
    return { ok:true };
  }

  // ── The cast (Decisions 174–176) ────────────────────────────────────────
  // Health and the bonuses are derived here and stored nowhere (constraint 7);
  // TOL and WILL are stored as the Codex authors them, with the formula's
  // value beside (Decision 175). The players' Health rule is copied from
  // health(), which reads a character, not a block.
  function npc(block){
    let copy = {};
    try { copy = _isObj(block) ? JSON.parse(JSON.stringify(block)) : {}; } catch (e) {}
    const b = _block(copy);
    const stats = {}, blanks = [];
    for (const s of D().stats){
      const v = b.stats[s.id];
      stats[s.id] = v===null ? { value:null, mod:null } : { value:v, mod:statMod(v) };
      if (v===null) blanks.push(s.id);
    }
    const hl = D().resources.healthLevels, bod = b.stats.BOD;
    let health = null;
    if (typeof bod==="number" && bod>=1){
      const levels = Math.min(bod, hl.maxLevels), hpPer = hl.hpPerLevel + Math.max(0, bod - hl.maxLevels);
      health = { levels, hpPer, total: levels*hpPer };
    }
    const authored = {};
    for (const d of _authoredDefs()){
      const mods = d.inputs.map(id=>stats[id] ? stats[id].mod : null);
      let formula = mods.some(m=>m===null) ? null : d.base + mods.reduce((a,m)=>a+m, 0);
      if (formula!==null && d.floor!=null) formula = Math.max(d.floor, formula);
      // Decision 293: the data says which rule each follows. A blank is the formula; a "floor"
      // (WILL) never reads below it; anything else is an "override" (TOL), used as typed.
      const value = b.authored[d.id], floor = d.npcRule==="floor";
      const both = typeof value==="number" && formula!==null;
      const below = floor && both && value < formula;
      const override = !floor && both && value !== formula;
      const used = value===null ? formula : below ? formula : value;
      authored[d.id] = { value, formula, used, override, below };
      if (used===null) blanks.push(d.id);
    }
    // Rows are kept while a GM is mid-edit, so a list is blank when no row has content.
    const filled = {
      skills: b.skills.some(k=>k.name.trim() || k.total!==null),
      armor: b.armor.some(l=>l.trim()), gear: b.gear.some(l=>l.trim()),
      traits: b.traits.some(k=>k.name.trim() || k.text.trim()) };
    for (const k of ["skills","armor","gear","traits"]) if (!filled[k]) blanks.push(k);
    return { stats, health, authored, blanks };
  }
  function addCastMember(t, f){
    const now = new Date().toISOString();
    const used = new Set(t.cast.map(n=>n.id));
    const n = { id:newCastId(used), name:_str((f||{}).name), flavor:_str((f||{}).line), description:"",
                origin:"", npcRoles:[], affiliations:[], enemyRole:"", tier:null, motivation:"", resources:"", line:"",
                ifPushed:"", gmNote:"", status:"alive", block:null, from:null, ally:false, wounds:null, created:now, updated:now };
    t.cast.unshift(n);
    _tableStamp(t);
    return { ok:true, id:n.id };
  }
  function editCastMember(t, id, f){
    const n = t.cast.find(x=>x.id===id);
    if (!n) return { ok:false, why:"No such cast member." };
    if (_isObj(f)){
      for (const k of CAST_TEXT) if (k in f) n[k] = _str(f[k]);
      if ("npcRoles" in f) n.npcRoles = _roleList(f.npcRoles);
      if ("affiliations" in f) n.affiliations = _roleList(f.affiliations);
      if ("tier" in f) n.tier = _tier(f.tier);
      if ("status" in f && CAST_STATUSES.includes(f.status)) n.status = f.status;
      if ("ally" in f && typeof f.ally==="boolean") n.ally = f.ally;
    }
    _tableStamp(t, n);
    return { ok:true };
  }
  function setCastBlock(t, id, block){
    const n = t.cast.find(x=>x.id===id);
    if (!n) return { ok:false, why:"No such cast member." };
    let copy = null;
    try { copy = _isObj(block) ? JSON.parse(JSON.stringify(block)) : null; } catch (e) {}
    n.block = _block(copy);
    _tableStamp(t, n);
    return { ok:true };
  }
  function removeCastMember(t, id){
    const i = t.cast.findIndex(x=>x.id===id);
    if (i < 0) return { ok:false, why:"No such cast member." };
    // What they had to do with the crew stays, under their name (Decision 178).
    const name = _str(t.cast[i].name);
    if (name.trim()) for (const x of _interactions(t)) for (const l of (Array.isArray(x.cast) ? x.cast : [])) if (_isObj(l) && l.id===id) l.name = name;
    if (name.trim()) for (const e of _encList(t)) for (const r of (Array.isArray(e.rows) ? e.rows : []))
      if (_isObj(r)){
        if (_isObj(r.cast) && r.cast.id===id) r.cast.name = name;
        if (_isObj(r.kept) && r.kept.id===id) r.kept.name = name;
      }
    if (name.trim()) for (const f of _factionRecords(t)) for (const l of (Array.isArray(f.keyNpcs) ? f.keyNpcs : [])) if (_isObj(l) && l.id===id) l.name = name;
    t.cast.splice(i, 1);
    _tableStamp(t);
    return { ok:true };
  }
  // Names and searches compare folded (Decisions 184, 187): case, and the three typographic
  // apostrophes as ', on both sides, so a typed name and the text it searches agree.
  const _fold = v => _str(v).replace(/[‘’ʼ]/g, "'").trim().toLowerCase();
  const _folded = _fold;
  function castFilter(t, f){
    const q = _folded((f||{}).q), st = (f||{}).status, aff = _folded((f||{}).affiliation);
    const rank = n => CAST_ORDER.indexOf(n.status);
    return (Array.isArray(t && t.cast) ? t.cast : []).filter(n=>{
      if (st==="inplay" ? n.status!=="alive" && n.status!=="missing" : CAST_STATUSES.includes(st) && n.status!==st) return false;
      const affs = Array.isArray(n.affiliations) ? n.affiliations : [];
      if (aff && !affs.some(a=>_folded(a)===aff)) return false;
      return !q || [n.name, n.flavor, n.origin, ...(n.npcRoles||[]), ...affs].some(x=>_fold(x).includes(q));
    }).sort((a, b)=>rank(a) - rank(b));   // stable: each group keeps the cast's own order
  }
  // Every affiliation in the cast, once (case folded), A–Z, as first spelled.
  function castAffiliations(t){
    const seen = new Map();
    for (const n of (Array.isArray(t && t.cast) ? t.cast : []).slice().reverse())   // oldest first, so the first spelling is the first written
      for (const a of (Array.isArray(n.affiliations) ? n.affiliations : [])){
        const s = _str(a).trim(); if (s && !seen.has(_fold(s))) seen.set(_fold(s), s);
      }
    return [...seen.values()].sort((a, b)=>a.toLowerCase().localeCompare(b.toLowerCase()));
  }

  // ── Interactions (Decisions 177–179) ────────────────────────────────────
  const _interactions = t => Array.isArray(t && t.interactions) ? t.interactions.filter(_isObj) : [];
  // Newest first: the later day, a day-less line after the dated, then the later created.
  function _newest(a, b){
    if (a.date!==b.date){ if (!a.date) return 1; if (!b.date) return -1; return a.date < b.date ? 1 : -1; }
    const x = _str(a.created), y = _str(b.created);
    return x===y ? 0 : x < y ? 1 : -1;
  }
  // The link rule (Decision 178): a live link reads its target's name, a link
  // with no target the name it was left, else a stand-in. Never throws.
  function linkName(t, link){
    const id = _isObj(link) ? link.id : null;
    if (_isObj(link) && link.kind==="encounter"){
      const e = _encList(t).find(x=>x.id===id);
      if (e) return { name:encounterTitle(e), gone:false };
      const kept = _str(link.name).trim();
      return { name:kept || "An encounter removed", gone:true };
    }
    if (_isObj(link) && link.kind==="place"){
      const p = _placeRecords(t).find(x=>x.id===id);
      if (p) return { name:placeTitle(t, p), gone:false };
      const kept = _str(link.name).trim();
      return { name:kept || "A place removed", gone:true };
    }
    const n = (Array.isArray(t && t.cast) ? t.cast : []).find(x=>_isObj(x) && x.id===id);
    if (n) return { name:_str(n.name).trim() || "Unnamed", gone:false };
    const kept = _isObj(link) ? _str(link.name).trim() : "";
    return { name:kept || "Someone removed", gone:true };
  }
  function _killLinked(t, x){
    if (x.kind!=="killed") return;
    for (const l of (Array.isArray(x.cast) ? x.cast : [])){
      const n = _isObj(l) && (Array.isArray(t.cast) ? t.cast : []).find(c=>c.id===l.id);
      if (n){ n.status = "dead"; _tableStamp(t, n); }
    }
  }
  function addInteraction(t, f){
    f = _isObj(f) ? f : {};
    const kind = _kind(f.kind), text = _str(f.text);
    if (!kind && !text.trim()) return { ok:false, why:"Say what happened." };
    if (!Array.isArray(t.interactions)) t.interactions = [];
    const now = new Date().toISOString();
    const used = new Set(t.interactions.map(x=>x && x.id));
    const date = _day(f.date);
    // A new line takes the one session dated that day (Decision 203); a gate never does.
    const session = _sessions(t).some(e=>e.id===f.session) ? f.session : _sessionOnDay(t, date);
    // Only a fight that is on the table is linked; End is the one caller that passes one (Decision 241).
    const encounter = typeof f.encounter==="string" && _encList(t).some(e=>e.id===f.encounter) ? _encounterLink({ kind:"encounter", id:f.encounter }) : null;
    // Likewise only a place that is on the table (Decision 243).
    const place = typeof f.place==="string" && _placeRecords(t).some(p=>p.id===f.place) ? _placeLink({ kind:"place", id:f.place }) : null;
    const x = { id:newInteractionId(used), kind,
                cast:_castLinks((Array.isArray(f.cast) ? f.cast : []).filter(id=>typeof id==="string").map(id=>({ kind:"cast", id }))),
                encounter, place, crew:_roleList(f.crew), text, date, session, created:now, updated:now };
    t.interactions.unshift(x);
    _killLinked(t, x);
    _tableStamp(t);
    return { ok:true, id:x.id };
  }
  function editInteraction(t, id, f){
    const x = _interactions(t).find(i=>i.id===id);
    if (!x) return { ok:false, why:"No such interaction." };
    if (_isObj(f) && "session" in f && f.session!==null && !_sessions(t).some(e=>e.id===f.session))
      return { ok:false, why:"No such session." };
    if (_isObj(f) && "place" in f && f.place!==null && !(typeof f.place==="string" && _placeRecords(t).some(p=>p.id===f.place)))
      return { ok:false, why:"No such place." };
    if (_isObj(f)){
      const was = x.kind;
      if ("place" in f) x.place = f.place===null ? null : _placeLink({ kind:"place", id:f.place });
      if ("session" in f) x.session = f.session;
      if ("kind" in f) x.kind = _kind(f.kind);
      if ("crew" in f) x.crew = _roleList(f.crew);
      if ("text" in f) x.text = _str(f.text);
      if ("date" in f) x.date = _day(f.date);
      if (x.kind==="killed" && was!=="killed") _killLinked(t, x);
    }
    _tableStamp(t, x);
    return { ok:true };
  }
  function removeInteraction(t, id){
    const i = Array.isArray(t && t.interactions) ? t.interactions.findIndex(x=>_isObj(x) && x.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such interaction." };
    t.interactions.splice(i, 1);
    _tableStamp(t);
    return { ok:true };
  }
  // A line as one sentence (Decision 241): the crew, the verb, the cast, the fight for a fought or
  // killed line, the day, then the words. Returns parts for the UI to join, since the engine has no
  // locale: { kind:"text", text } | { kind:"cast"|"encounter"|"place", id, name, gone } | { kind:"day", date }.
  const _SENTENCE_VERBS = { helped:"helped", wronged:"wronged", killed:"killed", fought:"fought" };
  function _nameList(items, one){
    const out = [];
    items.forEach((it, i)=>{
      if (i > 0) out.push({ kind:"text", text: i===items.length - 1 ? " and " : ", " });
      out.push(one(it));
    });
    return out;
  }
  function interactionSentence(t, x){
    x = _isObj(x) ? x : {};
    const kind = _kind(x.kind), text = _str(x.text).trim(), date = _day(x.date);
    const crew = _roleList(x.crew);
    const members = (Array.isArray(x.cast) ? x.cast : []).filter(l=>_isObj(l)).map(l=>{
      const n = (Array.isArray(t && t.cast) ? t.cast : []).find(c=>_isObj(c) && c.id===l.id);
      if (n && !_str(n.name).trim()) return { kind:"cast", id:_str(l.id), name:"them", gone:false, standIn:true };
      const r = linkName(t, l);
      return { kind:"cast", id:_str(l.id), name:r.name, gone:r.gone };
    });
    const T = s => ({ kind:"text", text:s });
    const who = crew.length ? _nameList(crew, name=>T(name)) : [T("the crew")];
    const whom = members.length ? _nameList(members, m=>m) : [T("someone")];
    const link = _isObj(x.encounter) && x.encounter.kind==="encounter" ? x.encounter : null;
    const fight = link ? linkName(t, link) : null;
    const when = date ? [T(" on "), { kind:"day", date }] : [];
    const pl = _isObj(x.place) && x.place.kind==="place" ? linkName(t, x.place) : null;
    const spot = pl ? { kind:"place", id:_str(x.place.id), name:pl.name, gone:pl.gone } : null;
    const where = spot ? [T(" at "), spot] : [];
    const tail = text ? [T(`: ${text}`)] : [];
    let parts;
    if (kind==="shared" || kind==="learned")
      parts = [...who, T(kind==="shared" ? " told " : " learned from "), ...whom, ...(text ? [T(` “${text}”`)] : []), ...where, ...when];
    else if (kind==="owes")
      parts = [...who, T(crew.length > 1 ? " owe " : " owes "), ...whom, ...where, ...when, ...tail];
    else if (kind==="owed")
      parts = [...whom, T(members.length > 1 ? " owe " : " owes "), ...who, ...where, ...when, ...tail];
    else if (kind)
      parts = [...who, T(` ${_SENTENCE_VERBS[kind]} `), ...whom,
               ...(fight && (kind==="killed" || kind==="fought") ? [T(" in "), { kind:"encounter", id:link.id, name:fight.name, gone:fight.gone }] : []),
               ...where, ...when, ...tail];
    else
      parts = [...whom, ...(crew.length ? [T(", with "), ..._nameList(crew, name=>T(name))] : []), ...(spot ? [T(", at "), spot] : []), ...(date ? [T(", on "), { kind:"day", date }] : []), ...tail];
    // The first word is a capital, whatever stood in for a missing name.
    const first = parts[0];
    if (first.kind==="text" && first.text) parts[0] = T(first.text.charAt(0).toUpperCase() + first.text.slice(1));
    else if (first.kind==="cast" && first.standIn) parts[0] = { ...first, name:"Unnamed" };   // a stand-in leads as the cast list names them (Ken, PR #234); never a real name
    return { parts };
  }
  function interactionsFor(t, castId){
    return _interactions(t).filter(x=>(Array.isArray(x.cast) ? x.cast : []).some(l=>_isObj(l) && l.id===castId)).sort(_newest);
  }
  const _sessions = t => Array.isArray(t && t.sessions) ? t.sessions.filter(_isObj) : [];
  const _notes = t => Array.isArray(t && t.notes) ? t.notes.filter(_isObj) : [];
  const _threads = t => Array.isArray(t && t.threads) ? t.threads.filter(_isObj) : [];
  // Who knows what: the same records, from the crew's end. Names that differ
  // only in case or spaces are one person, shown as first spelled. A line with
  // no crew name is the last group, named "", so it can always be read.
  function crewView(t, f){
    const q = _folded((f||{}).q), groups = new Map(), nameless = [];
    const hit = (x, name) => !q || _fold(name).includes(q) || _fold(x.text).includes(q)
      || (Array.isArray(x.cast) ? x.cast : []).some(l=>_fold(linkName(t, l).name).includes(q))
      || (_isObj(x.encounter) && _fold(linkName(t, x.encounter).name).includes(q))
      || (_isObj(x.place) && _fold(linkName(t, x.place).name).includes(q));
    // A name that answers to a seat groups under that seat, headed by its character's name (Decision 254).
    const seats = _seatIndex(t), bySeat = new Map();
    for (const x of _interactions(t).reverse()){   // oldest first, so the heading is the spelling first written
      const names = (Array.isArray(x.crew) ? x.crew : []).map(r=>_str(r).trim()).filter(Boolean);
      if (!names.length){ if (hit(x, "")) nameless.push(x); continue; }
      for (const name of names){
        const key = name.toLowerCase(), tag = seats.by.get(_fold(name)) || null;
        if (!(hit(x, key) || (tag && q && _fold(seats.head.get(tag)).includes(q)))) continue;
        const book = tag ? bySeat : groups, id = tag || key;
        if (!book.has(id)) book.set(id, { name:tag ? seats.head.get(tag) : name, tag, interactions:[] });
        const g = book.get(id);
        if (!g.interactions.includes(x)) g.interactions.push(x);
      }
    }
    const out = [...groups.values(), ...bySeat.values()].sort((a, b)=>a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    if (nameless.length) out.push({ name:"", tag:null, interactions:nameless });
    for (const g of out) g.interactions.sort(_newest);
    return out;
  }

  // ── The gazetteer and the crew's places (Decisions 242, 243) ───────────────
  // The gazetteer is data (the book's setting, one line each); a place is a record on the table.
  // A place stores only what the GM chose: where it came from, the Territory and Zone ids, the
  // typed District and Neighborhood, one kind of ground, notes. Its history is read from the
  // lines that name it, never stored (243).
  const _placeRecords = t => Array.isArray(t && t.places) ? t.places.filter(_isObj) : [];
  const _gazData = () => { const g = D().gazetteer; return _isObj(g) ? g : {}; };
  const _gazEntries = () => { const g = _gazData(); return Array.isArray(g.entries) ? g.entries.filter(_isObj) : []; };
  const _gazEnvironments = () => { const g = _gazData(); return Array.isArray(g.environments) ? g.environments.filter(_isObj) : []; };
  // The entry or kind of ground with that id, else null.
  function gazetteerEntry(id){
    try {
      if (typeof id!=="string") return null;
      return _gazEntries().find(e=>e.id===id) || _gazEnvironments().find(e=>e.id===id) || null;
    } catch (e) { return null; }
  }
  const _gazName = id => { const e = gazetteerEntry(id); return e ? _str(e.name) : ""; };
  // `f.q` keeps an entry when every word is in its name, its real-world place or its line, or in the
  // name of its Territory or Zone. A Territory stays while any of its entries match.
  function gazetteer(f){
    const out = { territories:[], beyond:[], powers:[], environments:[] };
    try {
      const q = _refFold(_isObj(f) && typeof f.q==="string" ? f.q : ""), words = q.split(/\s+/).filter(Boolean);
      const entries = _gazEntries();
      const keep = e => !words.length || (() => {
        const hay = _refFold([e.name, e.realWorld, e.summary, _gazName(e.territory), _gazName(e.zone)].map(_str).join(" "));
        return words.every(w=>hay.includes(w));
      })();
      for (const terr of entries.filter(e=>e.kind==="territory")){
        const mine = entries.filter(e=>e.territory===terr.id);
        const pick = kind => mine.filter(e=>e.kind===kind && keep(e));
        const row = { entry:terr, zones:pick("zone"), sites:pick("site"), businesses:pick("business"), factions:pick("faction") };
        if (!words.length || keep(terr) || row.zones.length || row.sites.length || row.businesses.length || row.factions.length) out.territories.push(row);
      }
      out.beyond = entries.filter(e=>e.kind==="region" && keep(e));
      const groups = [];
      for (const e of entries.filter(e=>e.kind==="power" && keep(e))){
        let g = groups.find(x=>x.group===e.group);
        if (!g){ g = { group:_str(e.group), entries:[] }; groups.push(g); }
        g.entries.push(e);
      }
      out.powers = groups;
      out.environments = _gazEnvironments().filter(keep);
    } catch (e) {}
    return out;
  }
  // What a GM can add as a place: the book's Territories, Zones, Sites, Businesses and the places Beyond (SQ7).
  const PLACE_FROM_KINDS = ["territory", "zone", "site", "business", "region"];
  // A Territory that doesn't hold the Zone clears it, and so does an entry that isn't a Zone. An id the
  // data doesn't have can't be judged, and stays.
  function _fitZone(territory, zone){
    if (!zone) return null;
    if (!territory) return null;
    const z = gazetteerEntry(zone);
    return z && (z.kind!=="zone" || z.territory!==territory) ? null : zone;
  }
  // The typed name, else the entry's (read live), else the name kept when it was copied, else a stand-in.
  function placeTitle(t, p){
    try {
      if (!_isObj(p)) return "Unnamed place";
      const typed = _str(p.name).trim();
      if (typed) return typed;
      const from = _gazFrom(p.from);
      const live = from ? _gazName(from.id).trim() : "";
      return live || (from ? _str(from.name).trim() : "") || "Unnamed place";
    } catch (e) { return "Unnamed place"; }
  }
  function addPlace(t, f){
    f = _isObj(f) ? f : {};
    if (!_isObj(t)) return { ok:false, why:"That isn't a table." };
    let from = null, territory = _gazId(f.territory), zone = _gazId(f.zone);
    if (f.from!==undefined && f.from!==null){
      const e = gazetteerEntry(f.from);
      if (!e || !PLACE_FROM_KINDS.includes(e.kind)) return { ok:false, why:"No such place in the city." };
      from = { kind:"gazetteer", id:e.id, name:_str(e.name) };
      territory = e.kind==="territory" ? e.id : _gazId(e.territory);
      zone = e.kind==="zone" ? e.id : _gazId(e.zone);
    }
    if (!Array.isArray(t.places)) t.places = [];
    const now = new Date().toISOString();
    const p = { id:newPlaceId(new Set(t.places.map(x=>x && x.id))), name:_str(f.name), from, territory, zone:_fitZone(territory, zone),
                district:_str(f.district), neighborhood:_str(f.neighborhood), environment:_gazId(f.environment),
                notes:_str(f.notes), site:null, siteLevel:null, exposure:[], created:now, updated:now };
    t.places.unshift(p);
    _tableStamp(t);
    return { ok:true, id:p.id };
  }
  function editPlace(t, id, f){
    const p = _placeRecords(t).find(x=>x.id===id);
    if (!p) return { ok:false, why:"No such place." };
    if (_isObj(f)){
      for (const k of ["name", "district", "neighborhood", "notes"]) if (k in f) p[k] = _str(f[k]);
      if ("territory" in f) p.territory = _gazId(f.territory);
      if ("zone" in f) p.zone = _gazId(f.zone);
      if ("environment" in f) p.environment = _gazId(f.environment);
      if ("siteLevel" in f) p.siteLevel = _recordId(f.siteLevel);
      if ("exposure" in f) p.exposure = _exposureRows(f.exposure);
      if ("territory" in f || "zone" in f) p.zone = _fitZone(p.territory, p.zone);
    }
    _tableStamp(t, p);
    return { ok:true };
  }
  // A line keeps the place's name under its link, as a removed member's does (Decision 178).
  // Its clocks go with it (251), as a faction's do: a clock means nothing without its owner.
  function removePlace(t, id){
    const i = _isObj(t) && Array.isArray(t.places) ? t.places.findIndex(p=>_isObj(p) && p.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such place." };
    const name = placeTitle(t, t.places[i]);
    for (const x of _interactions(t)) if (_isObj(x.place) && x.place.id===id) x.place.name = name;
    t.places.splice(i, 1);
    if (Array.isArray(t.clocks)) t.clocks = t.clocks.filter(c=>!(_isObj(c) && _isObj(c.on) && c.on.kind==="place" && c.on.id===id));
    _tableStamp(t);
    return { ok:true };
  }
  // A place takes a Site Profile from a slotted pack (Decision 251): it keeps the link, and the profile is read
  // from the pack every time. Picking one sets the ground to the profile's kind, clears the old track's level and
  // rows (they were the old profile's), and copies the profile's clock onto the place, to edit or delete. `ref` null
  // clears the link, the level and the rows and leaves every clock. Nothing a profile says is run.
  function setPlaceSite(t, id, packs, ref){
    const p = _placeRecords(t).find(x=>x.id===id);
    if (!p) return { ok:false, why:"No such place." };
    if (ref===null || ref===undefined){
      p.site = null; p.siteLevel = null; p.exposure = [];
      _tableStamp(t, p);
      return { ok:true, clock:null };
    }
    const found = _isObj(ref) ? packSite(packs, ref.pack, ref.id) : null;
    if (!found) return { ok:false, why:"No such site profile." };
    const s = found.site;
    p.site = { kind:"site", pack:found.pack.meta.id, id:s.id, name:_str(s.name) };
    p.siteLevel = null; p.exposure = [];
    if (s.category) p.environment = s.category;
    let clock = null;
    if (_isObj(s.clock)){
      const r = addClock(t, { on:{ kind:"place", id }, name:s.clock.name, segments:s.clock.segments, advances:s.clock.advances, whenFull:s.clock.whenFull });
      clock = r.ok ? r.id : null;
    }
    _tableStamp(t, p);
    return { ok:true, clock };
  }
  // What a place's page reads of its profile, every time and stored nowhere: the link, the profile (null when its pack
  // isn't slotted in), the level on show (the stored one, else the profile's start) and each row's step reached.
  // `stale` is a stored level the profile doesn't have. Never throws.
  function placeSite(t, packs, p){
    const out = { link:null, site:null, here:false, level:null, stale:null, exposure:[] };
    try {
      const link = _isObj(p) ? _siteLink(p.site) : null;
      if (!link) return out;
      out.link = link;
      const rows = (Array.isArray(p.exposure) ? p.exposure : []).filter(_isObj).map(r=>({ name:_str(r.name), n:_int(r.n)===null ? 0 : _int(r.n), step:null }));
      out.exposure = rows;
      const found = packSite(packs, link.pack, link.id);
      if (!found) return out;
      out.site = found.site; out.here = true;
      const track = _isObj(found.site.track) ? found.site.track : null;
      if (track && track.kind==="levels"){
        const levels = _list(track.levels), stored = _recordId(p.siteLevel);
        const at = stored===null ? null : levels.find(l=>l.id===stored) || null;
        out.level = at || levels.find(l=>l.id===track.start) || levels[0] || null;
        if (stored!==null && !at) out.stale = stored;
      } else if (track && track.kind==="exposure"){
        const steps = _list(track.steps);
        for (const r of rows){
          const reached = steps.filter(x=>_int(x.at)!==null && _int(x.at) <= r.n).sort((a, b)=>b.at - a.at)[0];
          r.step = reached || null;
        }
      }
    } catch (e) {}
    return out;
  }
  function _placeFields(t, p){
    return [["Name", placeTitle(t, p)], ["Territory", _gazName(p.territory)], ["Zone", _gazName(p.zone)],
            ["District", _str(p.district)], ["Neighborhood", _str(p.neighborhood)], ["Ground", _gazName(p.environment)],
            ["Site", _siteLink(p.site) ? _str(p.site.name) : ""], ...(Array.isArray(p.exposure) ? p.exposure : []).filter(_isObj).map(r=>["Exposure", _str(r.name)]),
            ["Notes", _str(p.notes)]].filter(e=>e[1]);
  }
  // The crew's places by title, `f.q` read as Find reads its words.
  function placeList(t, f){
    try {
      const words = _foldPlace(_isObj(f) && typeof f.q==="string" ? f.q : "").trim().split(/\s+/).filter(Boolean);
      const key = p => _fold(placeTitle(t, p));
      return _placeRecords(t).map((p, i)=>({ p, i, k:key(p) })).sort((a, b)=>a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i).map(e=>e.p).filter(p=>{
        if (!words.length) return true;
        const lows = _placeFields(t, p).map(e=>_foldPlace(e[1]));
        return words.every(w=>lows.some(l=>l.includes(w)));
      });
    } catch (e) { return []; }
  }
  // The lines that name it, newest first. Read every time and stored nowhere (243).
  function placeLines(t, id){
    try { return _interactions(t).filter(x=>_isObj(x.place) && x.place.kind==="place" && x.place.id===id).sort(_newest); }
    catch (e) { return []; }
  }
  // Who was met there: the cast links on those lines, once each, in the order they were first met.
  function placeMet(t, id){
    const out = [], seen = new Set();
    for (const x of placeLines(t, id).reverse()) for (const l of (Array.isArray(x.cast) ? x.cast : [])){
      if (!_isObj(l) || typeof l.id!=="string" || seen.has(l.id)) continue;
      seen.add(l.id);
      const r = linkName(t, l);
      out.push({ id:l.id, name:r.name, gone:r.gone });
    }
    return out;
  }

  // ── Factions and clocks (Decisions 244–245) ─────────────────────────────
  // A faction is the Faction Tracker worksheet (2644) as typed fields and a stance: nothing derived,
  // no standing and no score (2410). Who is tied to it by affiliation is read from the cast every time.
  const _factionRecords = t => Array.isArray(t && t.factions) ? t.factions.filter(_isObj) : [];
  const _clockRecords = t => Array.isArray(t && t.clocks) ? t.clocks.filter(_isObj) : [];
  // The typed name, else the entry's (read live), else the name kept when it was copied, else a stand-in.
  function factionTitle(t, f){
    try {
      if (!_isObj(f)) return "Unnamed faction";
      const typed = _str(f.name).trim();
      if (typed) return typed;
      const from = _gazFrom(f.from);
      const live = from ? _gazName(from.id).trim() : "";
      return live || (from ? _str(from.name).trim() : "") || "Unnamed faction";
    } catch (e) { return "Unnamed faction"; }
  }
  function addFaction(t, f){
    f = _isObj(f) ? f : {};
    if (!_isObj(t)) return { ok:false, why:"That isn't a table." };
    let from = null, territory = _gazId(f.territory);
    if (f.from!==undefined && f.from!==null){
      const e = gazetteerEntry(f.from);
      if (!e || !FACTION_FROM_KINDS.includes(e.kind)) return { ok:false, why:"No such faction in the city." };
      from = { kind:"gazetteer", id:e.id, name:_str(e.name) };
      territory = e.kind==="faction" ? _gazId(e.territory) : null;
    }
    if (!Array.isArray(t.factions)) t.factions = [];
    const now = new Date().toISOString();
    const r = { id:newFactionId(new Set(t.factions.map(x=>x && x.id))), name:_str(f.name), from, type:_factionType(f.type), territory,
                base:_str(f.base), keyNpcs:[], wants:_str(f.wants), reach:_str(f.reach), tippingFor:_strList(f.tippingFor),
                tippingAgainst:_strList(f.tippingAgainst), stance:_factionStance(f.stance), attention:_factionAttention(f.attention),
                notes:_str(f.notes), created:now, updated:now };
    t.factions.unshift(r);
    _tableStamp(t);
    return { ok:true, id:r.id };
  }
  // `addKey` and `removeKey` are cast ids: a key NPC is a cast link (178), so only a member on the table can be added.
  function editFaction(t, id, f){
    const r = _factionRecords(t).find(x=>x.id===id);
    if (!r) return { ok:false, why:"No such faction." };
    if (_isObj(f)){
      if ("addKey" in f){
        const n = (Array.isArray(t.cast) ? t.cast : []).find(x=>_isObj(x) && x.id===f.addKey);
        if (!n) return { ok:false, why:"No such cast member." };
        if (!Array.isArray(r.keyNpcs)) r.keyNpcs = [];
        if (!r.keyNpcs.some(l=>_isObj(l) && l.id===n.id)) r.keyNpcs.push({ kind:"cast", id:n.id });
      }
      if ("removeKey" in f && Array.isArray(r.keyNpcs)) r.keyNpcs = r.keyNpcs.filter(l=>!(_isObj(l) && l.id===f.removeKey));
      for (const k of ["name", "base", "wants", "reach", "notes"]) if (k in f) r[k] = _str(f[k]);
      if ("type" in f) r.type = _factionType(f.type);
      if ("territory" in f) r.territory = _gazId(f.territory);
      if ("stance" in f) r.stance = _factionStance(f.stance);
      if ("attention" in f) r.attention = _factionAttention(f.attention);
      for (const k of ["tippingFor", "tippingAgainst"]) if (k in f) r[k] = _strList(f[k]);
    }
    _tableStamp(t, r);
    return { ok:true };
  }
  // Its clocks go with it (245): a clock means nothing without its owner.
  function removeFaction(t, id){
    const i = _isObj(t) && Array.isArray(t.factions) ? t.factions.findIndex(f=>_isObj(f) && f.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such faction." };
    t.factions.splice(i, 1);
    if (Array.isArray(t.clocks)) t.clocks = t.clocks.filter(c=>!(_isObj(c) && _isObj(c.on) && c.on.kind==="faction" && c.on.id===id));
    _tableStamp(t);
    return { ok:true };
  }
  function _factionFields(t, f){
    const f2 = [["Name", factionTitle(t, f)], ["Type", FACTION_TYPE_LABELS[f.type] || ""], ["Territory", _gazName(f.territory)], ["Base", _str(f.base)]];
    for (const l of (Array.isArray(f.keyNpcs) ? f.keyNpcs : [])) if (_isObj(l)) f2.push(["Key NPC", linkName(t, l).name]);
    f2.push(["Wants", _str(f.wants)], ["Reach", _str(f.reach)]);
    for (const s of _strList(f.tippingFor)) f2.push(["For the crew", s]);
    for (const s of _strList(f.tippingAgainst)) f2.push(["Against the crew", s]);
    f2.push(["Notes", _str(f.notes)]);
    return f2.filter(e=>e[1]);
  }
  // The crew's factions by title, `f.q` read as Find reads its words.
  function factionList(t, f){
    try {
      const words = _foldPlace(_isObj(f) && typeof f.q==="string" ? f.q : "").trim().split(/\s+/).filter(Boolean);
      const key = r => _fold(factionTitle(t, r));
      return _factionRecords(t).map((r, i)=>({ r, i, k:key(r) })).sort((a, b)=>a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i).map(e=>e.r).filter(r=>{
        if (!words.length) return true;
        const lows = _factionFields(t, r).map(e=>_foldPlace(e[1]));
        return words.every(w=>lows.some(l=>l.includes(w)));
      });
    } catch (e) { return []; }
  }
  // The factions that list that member as a key NPC, by title. Read every time (244).
  function factionsKeyFor(t, castId){
    try {
      return factionList(t).filter(f=>(Array.isArray(f.keyNpcs) ? f.keyNpcs : []).some(l=>_isObj(l) && l.id===castId));
    } catch (e) { return []; }
  }
  // The cast whose affiliations, folded (187), equal the faction's title, not already key NPCs, by name. Read, never stored.
  function factionAffiliated(t, id){
    try {
      const f = _factionRecords(t).find(x=>x.id===id);
      if (!f) return [];
      const title = _fold(factionTitle(t, f));
      if (!title) return [];
      const keys = new Set((Array.isArray(f.keyNpcs) ? f.keyNpcs : []).filter(_isObj).map(l=>l.id));
      return (Array.isArray(t.cast) ? t.cast : []).filter(n=>_isObj(n) && !keys.has(n.id) && (Array.isArray(n.affiliations) ? n.affiliations : []).some(a=>_fold(a)===title))
        .map((n, i)=>({ n, i, k:_fold(n.name) })).sort((a, b)=>a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i).map(e=>e.n);
    } catch (e) { return []; }
  }
  // A clock is owned by a faction or a place on the table (S7, S12b). Segments 2 to 12, filled inside them.
  function addClock(t, f){
    f = _isObj(f) ? f : {};
    if (!_isObj(t)) return { ok:false, why:"That isn't a table." };
    const kind = _isObj(f.on) && (f.on.kind==="place" || f.on.kind==="encounter") ? f.on.kind : "faction", on = _isObj(f.on) ? f.on.id : null;
    const owners = kind==="place" ? _placeRecords(t) : kind==="encounter" ? _encList(t) : _factionRecords(t);
    const owner = owners.find(x=>x.id===on);
    if (!owner) return { ok:false, why:kind==="place" ? "No such place." : kind==="encounter" ? "No such encounter." : "No such faction." };
    if (kind==="encounter" && owner.status==="ended") return { ok:false, why:`${encounterTitle(owner)} has ended.` };
    if (!Array.isArray(t.clocks)) t.clocks = [];
    const now = new Date().toISOString(), segments = _clockSegments(f.segments);
    const c = { id:newClockId(new Set(t.clocks.map(x=>x && x.id))), name:_str(f.name), segments, filled:_clockFilled(f.filled, segments),
                advances:_str(f.advances), whenFull:_str(f.whenFull), on:{ kind, id:on }, created:now, updated:now };
    t.clocks.push(c);
    _tableStamp(t);
    return { ok:true, id:c.id };
  }
  // An ended encounter's clocks are as read-only as the rest of it (252).
  function _clockEnded(t, c){
    const e = _isObj(c.on) && c.on.kind==="encounter" ? _enc(t, c.on.id) : null;
    return e && e.status==="ended" ? `${encounterTitle(e)} has ended.` : null;
  }
  function editClock(t, id, f){
    const c = _clockRecords(t).find(x=>x.id===id);
    if (!c) return { ok:false, why:"No such clock." };
    const ended = _clockEnded(t, c);
    if (ended) return { ok:false, why:ended };
    if (_isObj(f)){
      for (const k of ["name", "advances", "whenFull"]) if (k in f) c[k] = _str(f[k]);
      if ("segments" in f) c.segments = _clockSegments(f.segments);
      if ("filled" in f) c.filled = _clockFilled(f.filled, c.segments);
      c.filled = _clockFilled(c.filled, c.segments);
    }
    _tableStamp(t, c);
    return { ok:true };
  }
  function removeClock(t, id){
    const i = _isObj(t) && Array.isArray(t.clocks) ? t.clocks.findIndex(c=>_isObj(c) && c.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such clock." };
    const ended = _clockEnded(t, t.clocks[i]);
    if (ended) return { ok:false, why:ended };
    t.clocks.splice(i, 1);
    _tableStamp(t);
    return { ok:true };
  }
  // The clocks that link owns, oldest first. Appended in order, so the list's own order is the age.
  function clocksOn(t, link){
    try {
      if (!_isObj(link)) return [];
      return _clockRecords(t).filter(c=>_isObj(c.on) && c.on.kind===link.kind && c.on.id===link.id);
    } catch (e) { return []; }
  }

  // ── Sessions and threads (Decisions 203–204) ────────────────────────────
  // A blank number or hours is null, not a refusal; anything else must be right.
  const _blank = v => v===null || v===undefined || (typeof v==="string" && !v.trim());
  function addSession(t, f){
    f = _isObj(f) ? f : {};
    if (!Array.isArray(t.sessions)) t.sessions = [];
    const list = _sessions(t);
    const number = _number(f.number) ?? list.reduce((m, s)=>Math.max(m, s.number ?? -1), 0) + 1;
    const now = new Date().toISOString();
    const used = new Set(list.map(s=>s.id));
    const x = { id:newSessionId(used), number, title:_str(f.title).trim(), date:"date" in f ? _day(f.date) : _today(), present:[], hours:null,
                journal:Object.fromEntries(JOURNAL_PARTS.map(k=>[k, ""])), close:null, created:now, updated:now };
    t.sessions.unshift(x);
    _tableStamp(t);
    return { ok:true, id:x.id };
  }
  function editSession(t, id, f){
    const x = _sessions(t).find(s=>s.id===id);
    if (!x) return { ok:false, why:"No such session." };
    f = _isObj(f) ? f : {};
    let number, hours;
    if ("number" in f){
      number = _blank(f.number) ? null : _number(f.number);
      if (number===null && !_blank(f.number)) return { ok:false, why:"Enter a whole number." };
    }
    if ("hours" in f){
      hours = _blank(f.hours) ? null : _hours(f.hours);
      if (hours===null && !_blank(f.hours)) return { ok:false, why:"Enter hours, in halves." };
    }
    if ("number" in f) x.number = number;
    if ("hours" in f) x.hours = hours;
    if ("title" in f) x.title = _str(f.title).trim();
    if ("date" in f) x.date = _day(f.date);
    if ("present" in f) x.present = _roleList(f.present);
    if (_isObj(f.journal)){
      if (!_isObj(x.journal)) x.journal = {};
      for (const k of JOURNAL_PARTS) if (k in f.journal) x.journal[k] = _str(f.journal[k]);
    }
    _tableStamp(t, x);
    return { ok:true };
  }
  function removeSession(t, id){
    const x = _sessions(t).find(s=>s.id===id);
    if (!x) return { ok:false, why:"No such session." };
    t.sessions.splice(t.sessions.indexOf(x), 1);
    for (const i of _interactions(t)) if (i.session===id) i.session = null;
    for (const n of _notes(t)) if (n.session===id) n.session = null;
    for (const h of _threads(t)){ if (h.opened===id) h.opened = null; if (h.closed===id) h.closed = null; }
    _tableStamp(t);
    return { ok:true };
  }
  // By number, highest first (none last), then the later day, then the later made.
  function sessionList(t){
    return _sessions(t).slice().sort((a, b)=>{
      if (a.number!==b.number){ if (a.number===null) return 1; if (b.number===null) return -1; return b.number - a.number; }
      if (a.date!==b.date){ if (!a.date) return 1; if (!b.date) return -1; return a.date < b.date ? 1 : -1; }
      const x = _str(a.created), y = _str(b.created);
      return x===y ? 0 : x < y ? 1 : -1;
    });
  }
  function sessionTitle(s){
    if (!_isObj(s)) return "Session";
    const n = Number.isFinite(s.number) ? `Session ${s.number}` : "";
    const name = _str(s.title).trim();
    return n && name ? `${n}: ${name}` : n || name || "Session";
  }
  // The notes jotted in a session, newest first (Decision 208).
  const sessionNotes = (t, id) => _notes(t).filter(n=>n.session===id && typeof id==="string")
    .map((n, i)=>({ n, i })).sort((a, b)=>-_made(a.n, b.n) || a.i - b.i).map(e=>e.n);
  // The notes' tags and categories in use, folded-unique, in first-use order: the tag row's chips and the forms' suggestions (Decision 323).
  const _noteList = notes => (Array.isArray(notes) ? notes : []).filter(_isObj);
  function _inUse(notes, read){
    const out = [], seen = new Set();
    for (const n of _noteList(notes)) for (const v of read(n)){
      const k = _fold(v); if (!v || seen.has(k)) continue;
      seen.add(k); out.push(v);
    }
    return out;
  }
  const noteTagsInUse = notes => _inUse(notes, n=>_noteTags(n.tags));
  const noteCategoriesInUse = notes => _inUse(notes, n=>{ const c = _noteCategory(n.category); return c ? [c] : []; });
  // The notes in groups: [{ key, title, notes }] (Decision 323). `by` is "category" (the default), "session" or "newest"; `tag`
  // keeps only the notes holding it. A view, computed: nothing here is stored. Groups keep the list's order; it never sorts within one.
  // A category is one group whatever its case, titled as first written; "" is the last group, titled null ("No category"). The
  // session groups are newest first, the unfiled last, titled null ("No session"). `sessions` is a list of session records.
  function noteGroups(notes, sessions, opts){
    try {
      const o = _isObj(opts) ? opts : {};
      const tag = typeof o.tag==="string" && _fold(o.tag) ? _fold(o.tag) : null;
      const list = _noteList(notes).filter(n=>!tag || _noteTags(n.tags).some(x=>_fold(x)===tag));
      if (o.by==="newest") return list.length ? [{ key:"newest", title:null, notes:list }] : [];
      const groups = [], at = new Map();
      const put = (key, title, n) => { if (!at.has(key)){ at.set(key, { key, title, notes:[] }); groups.push(at.get(key)); } at.get(key).notes.push(n); };
      if (o.by==="session"){
        const known = sessionList({ sessions:Array.isArray(sessions) ? sessions : [] });
        const ids = new Map(known.map(s=>[s.id, s]));
        const order = new Map(known.map((s, i)=>[s.id, i]));
        for (const n of list){
          const s = typeof n.session==="string" ? ids.get(n.session) : null;
          put(s ? s.id : "", s ? sessionTitle(s) : null, n);
        }
        return groups.sort((a, b)=>(a.key==="" ? 1 : 0) - (b.key==="" ? 1 : 0) || (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0));
      }
      for (const n of list){
        const c = _noteCategory(n.category);
        put(c ? _fold(c) : "", c || null, n);
      }
      return groups.sort((a, b)=>(a.key==="" ? 1 : 0) - (b.key==="" ? 1 : 0));
    } catch (e) { return []; }
  }
  const sessionInteractions = (t, id) => _interactions(t).filter(x=>x.session===id).sort(_newest);
  function sessionOffered(t, id){
    const s = _sessions(t).find(e=>e.id===id);
    if (!s || !s.date) return [];
    return _interactions(t).filter(x=>!x.session && x.date===s.date).sort(_newest);
  }
  function addThread(t, f){
    f = _isObj(f) ? f : {};
    const title = _str(f.title).trim();
    if (!title) return { ok:false, why:"Name the thread." };
    if (!Array.isArray(t.threads)) t.threads = [];
    const now = new Date().toISOString();
    const used = new Set(_threads(t).map(h=>h.id));
    const x = { id:newThreadId(used), title, status:"open", current:false,
                opened:_sessions(t).some(s=>s.id===f.opened) ? f.opened : null, closed:null, notes:"", created:now, updated:now };
    t.threads.unshift(x);
    _tableStamp(t);
    return { ok:true, id:x.id };
  }
  function editThread(t, id, f){
    const x = _threads(t).find(h=>h.id===id);
    if (!x) return { ok:false, why:"No such thread." };
    f = _isObj(f) ? f : {};
    const hasSession = v => _sessions(t).some(s=>s.id===v);
    if ("title" in f && !_str(f.title).trim()) return { ok:false, why:"Name the thread." };
    if ("status" in f && !THREAD_STATUSES.includes(f.status)) return { ok:false, why:"Choose a status." };
    const status = "status" in f ? f.status : x.status;
    if (f.current===true && status!=="open") return { ok:false, why:"Only an open thread can be current." };
    if ("title" in f) x.title = f.title.trim();
    if ("notes" in f) x.notes = _str(f.notes);
    if (status!==x.status){
      // Closing from open records the session; between resolved and dropped it stays what the GM set.
      if (status==="open") x.closed = null;
      else if (x.status==="open"){
        const first = sessionList(t)[0];
        x.closed = hasSession(f.closed) ? f.closed : first ? first.id : null;
      } else if ("closed" in f) x.closed = hasSession(f.closed) ? f.closed : null;
      x.status = status;
    } else if (status!=="open" && "closed" in f) x.closed = hasSession(f.closed) ? f.closed : null;
    if (x.status!=="open") x.current = false;
    else if ("current" in f){
      if (f.current===true){ for (const h of _threads(t)) h.current = false; x.current = true; }
      else x.current = false;
    }
    _tableStamp(t, x);
    return { ok:true };
  }
  function removeThread(t, id){
    const h = _threads(t).find(e=>e.id===id);
    if (!h) return { ok:false, why:"No such thread." };
    t.threads.splice(t.threads.indexOf(h), 1);
    _tableStamp(t);
    return { ok:true };
  }
  const _made = (a, b) => { const x = _str(a.created), y = _str(b.created); return x===y ? 0 : x < y ? -1 : 1; };
  // Open first (the current one, then the oldest), then the closed, the latest touched first.
  function threadList(t){
    const all = _threads(t);
    // New threads go on the front of the list, so of two made in one instant the later in it is the older.
    const older = (a, b) => all.indexOf(b) - all.indexOf(a);
    const open = all.filter(h=>h.status==="open").sort((a, b)=>(b.current===true) - (a.current===true) || _made(a, b) || older(a, b));
    const shut = all.filter(h=>h.status!=="open").sort((a, b)=>_made({ created:b.updated }, { created:a.updated }) || older(b, a));
    return open.concat(shut);
  }
  // ── Find (Decision 208) ─────────────────────────────────────────────────
  // One search over the whole table, computed on every call and stored nowhere
  // (constraint 7). Every word must be somewhere in a record; a hit says which
  // field the first word was in and cuts the words around it.
  // The fold the snippet needs: every character keeps its place, so an index in
  // the folded text is an index in the original. A character is lowercased only
  // when its lowercase is as long as it was; no trim.
  function _foldPlace(v){
    let out = "";
    for (const ch of _str(v)){
      if (ch==="‘" || ch==="’" || ch==="ʼ"){ out += "'"; continue; }
      const low = ch.toLowerCase();
      out += low.length===ch.length ? low : ch;
    }
    return out;
  }
  const SNIP_REACH = 60;
  function _snip(text, at, len){
    let before = text.slice(Math.max(0, at - SNIP_REACH), at), after = text.slice(at + len, at + len + SNIP_REACH);
    if (at > SNIP_REACH){
      const i = before.indexOf(" ");
      if (i >= 0) before = before.slice(i + 1);
      before = "…" + before;
    }
    if (at + len + SNIP_REACH < text.length){
      const i = after.lastIndexOf(" ");
      if (i >= 0) after = after.slice(0, i);
      after += "…";
    }
    return { before, hit:text.slice(at, at + len), after };
  }
  // The fields of each record, in the order they are searched: [label, text].
  function _castFields(n){
    const f = [];
    const add = (label, v) => { const s = _str(v); if (s) f.push([label, s]); };
    add("Name", n.name); add("Flavor", n.flavor); add("Description", n.description); add("Origin", n.origin);
    for (const r of _strList(n.npcRoles)) add("Role", r);
    add("Enemy role", n.enemyRole);
    for (const a of _strList(n.affiliations)) add("Affiliation", a);
    add("Motivation", n.motivation); add("Resources", n.resources); add("Line", n.line);
    add("If pushed", n.ifPushed); add("GM note", n.gmNote);
    const b = _isObj(n.block) ? n.block : null;
    if (b){
      for (const k of (Array.isArray(b.traits) ? b.traits : [])) if (_isObj(k)){ add("Trait", k.name); add("Trait", k.text); }
      for (const a of _strList(b.armor)) add("Armor", a);
      for (const g of _strList(b.gear)) add("Gear", g);
    }
    return f;
  }
  function _sessionFields(s){
    const f = [["Session", sessionTitle(s)]];
    for (const p of _strList(s.present)) f.push(["Who was there", p]);
    const j = _isObj(s.journal) ? s.journal : {};
    for (const k of JOURNAL_PARTS) f.push(["journal." + k, _str(j[k])]);
    for (const l of (_isObj(s.close) && Array.isArray(s.close.lines) ? s.close.lines : [])) if (_isObj(l)){
      f.push(["Close-out", _str(l.name)]); f.push(["Close-out", _str(l.note)]);
    }
    for (const j of (_isObj(s.close) && Array.isArray(s.close.jobs) ? s.close.jobs : [])) if (_isObj(j)) f.push(["Close-out", _str(j.title)]);
    return f;
  }
  function _interactionFields(t, x){
    const f = [["What happened", _str(x.text)]];
    for (const c of _strList(x.crew)) f.push(["Crew", c]);
    for (const l of (Array.isArray(x.cast) ? x.cast : [])) f.push(["With", linkName(t, l).name]);
    if (_isObj(x.encounter)) f.push(["Fight", linkName(t, x.encounter).name]);
    if (_isObj(x.place)) f.push(["Where", linkName(t, x.place).name]);
    return f;
  }
  function _encounterFields(t, e){
    const f = [["Encounter", encounterTitle(e)]];
    for (const r of _rowList(e)){
      f.push(["In it", r.kind==="cast" && r.cast ? linkName(t, r.cast).name : _str(r.name)]);
      for (const c of (Array.isArray(r.conditions) ? r.conditions : [])) if (_isObj(c)){
        f.push(["Condition", _str(c.note)]); f.push(["Condition", _str(c.source)]);
      }
    }
    // The plan (252): each worksheet field that has something in it, by the short name the page uses.
    const d = _designRead(e.design);
    for (const [k, label] of DESIGN_LABELS) f.push([label, d[k]]);
    for (const a of d.adversaries) for (const [k, label] of ADVERSARY_LABELS) f.push([label, a[k]]);
    for (const o of ENCOUNTER_OBJECTIVES) if (d.beyond.includes(o.id)) f.push(["Objective", o.name]);
    return f;
  }
  const _byMade = list => list.map((x, i)=>({ x, i })).sort((a, b)=>-_made(a.x, b.x) || a.i - b.i).map(e=>e.x);
  function tableSearch(t, q){
    try {
      if (typeof q!=="string" || !_isObj(t)) return [];
      const folded = _foldPlace(q).trim();
      if (folded.length < 2) return [];
      const words = folded.split(/\s+/).filter(Boolean);
      const hits = [];
      const test = (kind, id, title, fields) => {
        const lows = fields.map(([label, text])=>[label, text, _foldPlace(text)]);
        if (!words.every(w=>lows.some(e=>e[2].includes(w)))) return;
        const e = lows.find(x=>x[2].includes(words[0]));
        hits.push({ kind, id, title, field:e[0], snip:_snip(e[1], e[2].indexOf(words[0]), words[0].length) });
      };
      const cast = (Array.isArray(t.cast) ? t.cast : []).filter(_isObj)
        .map((n, i)=>({ n, i, k:_fold(n.name) })).sort((a, b)=>a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i);
      for (const { n } of cast) test("cast", n.id, _str(n.name).trim() || "Unnamed", _castFields(n));
      for (const s of sessionList(t)) test("session", s.id, sessionTitle(s), _sessionFields(s));
      for (const x of _interactions(t).sort(_newest)){
        const first = Array.isArray(x.cast) && x.cast.length ? linkName(t, x.cast[0]).name : _strList(x.crew)[0];
        test("interaction", x.id, first || "A line", _interactionFields(t, x));
      }
      for (const h of threadList(t)) test("thread", h.id, _str(h.title).trim() || "Untitled", [["Thread", _str(h.title)], ["Notes", _str(h.notes)]]);
      for (const n of _byMade(_notes(t))) test("note", n.id, _str(n.title).trim() || "Untitled note", [["Title", _str(n.title)], ["Category", _str(n.category)], ..._noteTags(n.tags).map(x=>["Tag", x]), ["Note", _str(n.text)]]);
      for (const e of _byMade(_encList(t))) test("encounter", e.id, encounterTitle(e), _encounterFields(t, e));
      for (const p of placeList(t)) test("place", p.id, placeTitle(t, p), _placeFields(t, p));
      for (const f of factionList(t)) test("faction", f.id, factionTitle(t, f), _factionFields(t, f));
      for (const c of _clockRecords(t)){
        const owner = !_isObj(c.on) ? null : c.on.kind==="faction" ? _factionRecords(t).find(f=>f.id===c.on.id) : c.on.kind==="place" ? _placeRecords(t).find(p=>p.id===c.on.id)
          : c.on.kind==="encounter" ? _encList(t).find(e=>e.id===c.on.id) : null;
        if (!owner) continue;
        test("clock", c.id, _str(c.name).trim() || "A clock", [["Clock", _str(c.name)], ["Advances", _str(c.advances)], ["When full", _str(c.whenFull)]]);
        if (hits.length && hits[hits.length-1].kind==="clock" && hits[hits.length-1].id===c.id) { hits[hits.length-1].owner = owner.id; hits[hits.length-1].ownerKind = c.on.kind; }
      }
      // A seat (Decisions 255, 330): by its character's name, the names it answers to, its player, its TAG and its gear.
      for (const p of _playerRecords(t)) for (const s of _seatRecords(p)){
        const v = seatView(t, s.tag);
        if (v) test("seat", s.tag, v.name, [["Character", _copyName(_copyOf(t, s.tag))], ...v.names.map(n=>["Answers to", n]), ["Player", v.player.name], ["TAG", s.tag], ..._seatGear(t, s.tag)]);
      }
      // A hit whose title holds every word comes first, in kind order within each half (Decision 336). A line's "title" is who it was
      // with, not its name, so a line is always a mention.
      const inTitle = h => { if (h.kind=="interaction") return false; const low = _foldPlace(h.title); return words.every(w=>low.includes(w)); };
      for (const h of hits) h.name = inTitle(h);   // the screen's "Name matches" group reads it
      return hits.map((h, i)=>({ h, i, t:h.name ? 0 : 1 })).sort((a, b)=>a.t - b.t || a.i - b.i).map(x=>x.h);
    } catch (e) { return []; }
  }
  // The names of what a seat's character carries, weapons then armor then gear, as the sheet shows them, read off a
  // fresh migrated copy (Decisions 256, 330). Nothing is stored. A seat with no copy has none.
  function _seatGear(t, tag){
    try {
      const ch = seatCharacter(t, tag);
      if (!ch) return [];
      const names = [];
      listOf(ch, "weapons").forEach((_, i)=>{ const l = weaponLine(ch, i); if (l && l.count!==0) names.push(l.name); });   // PT29: at zero they don't have one
      armorState(ch).pieces.forEach(p=>names.push(p.name));
      listOf(ch, "gear").forEach((_, i)=>{ const l = gearLine(ch, i); if (l) names.push(l.name); });
      return names.map(n=>typeof n==="string" ? n.trim() : "").filter(Boolean).map(n=>["Gear", n]);
    } catch (e) { return []; }
  }
  // Does a stat block hold a number anywhere: a stat, an authored stat or a skill total?
  function blockHasNumber(b){
    return _isObj(b) && Object.values(_isObj(b.stats) ? b.stats : {}).concat(Object.values(_isObj(b.authored) ? b.authored : {}),
      (Array.isArray(b.skills) ? b.skills : []).map(k=>_isObj(k) ? k.total : null)).some(v=>typeof v==="number");
  }
  // The session being played: the latest not dated after today, while it isn't closed out. Read, never stored (Decision 270).
  // A game past midnight, or a night resumed later, stays open; one dated next week is planned, not open.
  function openSession(t){
    try {
      const today = _today();
      const s = sessionList(t).find(x=>!x.date || x.date<=today) || null;
      return s && !s.close ? s : null;
    } catch (e) { return null; }
  }
  // Every clock one or two segments from full, nearest first then by name, owner or none (Decision 270). A full clock isn't near:
  // it shows on its owner as Full. An ended encounter's clocks are left out, as they cannot be ticked (252).
  function clocksNearFull(t, within = 2){
    try {
      const reach = Number.isFinite(within) ? within : 2;
      const ownerOf = c => {
        const on = c.on;
        if (!_isObj(on) || typeof on.id!=="string") return null;
        if (on.kind==="faction"){ const f = _factionRecords(t).find(x=>x.id===on.id); return f ? { kind:"faction", id:f.id, name:factionTitle(t, f) } : null; }
        if (on.kind==="place"){ const p = _placeRecords(t).find(x=>x.id===on.id); return p ? { kind:"place", id:p.id, name:placeTitle(t, p) } : null; }
        if (on.kind==="encounter"){ const e = _encList(t).find(x=>x.id===on.id); return e ? { kind:"encounter", id:e.id, name:encounterTitle(e), ended:e.status==="ended" } : null; }
        return null;
      };
      const out = [];
      for (const c of _clockRecords(t)){
        if (!Number.isFinite(c.segments) || !Number.isFinite(c.filled) || c.segments<1 || c.filled>=c.segments || c.segments - c.filled > reach) continue;
        const owner = ownerOf(c);
        if (owner && owner.ended) continue;
        if (owner) delete owner.ended;
        out.push({ clock:c, owner, k:_fold(c.name), left:c.segments - c.filled });
      }
      return out.map((e, i)=>({ e, i })).sort((a, b)=>a.e.left - b.e.left || (a.e.k < b.e.k ? -1 : a.e.k > b.e.k ? 1 : 0) || a.i - b.i)
        .map(x=>({ clock:x.e.clock, owner:x.e.owner }));
    } catch (e) { return []; }
  }
  // The Sessions tab's top, read every time and never stored (Decision 204).
  function nextSession(t){
    const open = threadList(t).filter(h=>h.status==="open");
    const current = open.find(h=>h.current) || null;
    // Last session is the highest number, unless that one is the open session (Decision 270; a session dated today counted, under 204), and never one dated after today: the open one is being played, so last is the next in the list.
    // A session dated after today is planned, not behind us: it is never last.
    const today = _today(), list = sessionList(t).filter(x=>!x.date || x.date<=today);
    const playing = openSession(t);
    const last = (playing && list[0] && list[0].id===playing.id ? list[1] : list[0]) || null;
    const met = new Set();
    if (last) for (const x of sessionInteractions(t, last.id)) for (const l of (Array.isArray(x.cast) ? x.cast : [])) if (_isObj(l)) met.add(l.id);
    const unbuilt = (Array.isArray(t && t.cast) ? t.cast : []).filter(n=>_isObj(n) && met.has(n.id) && !blockHasNumber(n.block));
    return { current, open:open.filter(h=>h!==current), last, seed:last ? _str(last.journal && last.journal.seed).trim() : "", unbuilt };
  }

  // ── The close-out (Decisions 205–206) ──────────────────────────────────
  // What an off-screen CRANK job pays: the floor of the tier's range, one figure, and null for a tier marked
  // `offScreen: false` (Legendary) or one the data lacks (Decision 295). Data only.
  const _offScreenTier = tierId => (crankData().tiers||[]).find(e=>_isObj(e) && e.id===tierId) || null;
  function offScreenPay(tierId){
    const k = _offScreenTier(tierId);
    if (!k || k.offScreen===false || !_isObj(k.pay) || !Number.isFinite(k.pay.min)) return null;
    return k.pay.min;
  }
  // Does a session number bring a Milestone? By the number, never a count of sessions.
  function arcDue(number){
    const r = (D().milestones||{}).rules || {};
    const due = (first, every) => Number.isFinite(first) && Number.isFinite(every) && every>0 && number>=first && (number - first)%every===0;
    if (!Number.isInteger(number) || number<1) return { minor:false, major:false };
    return { minor:due(r.minorFirstAt, r.minorEvery), major:due(r.majorFirstAt, r.majorEvery) };
  }
  // The local day a stamp falls on, for matching a cast member to a session's date.
  function _localDay(iso){
    const d = new Date(iso);
    if (typeof iso!=="string" || isNaN(d)) return null;
    const p = n=>String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
  }
  // The close-out sheet's first draft. It proposes; writeCloseOut writes.
  function closeOutDraft(t, id){
    const list = sessionList(t), at = list.findIndex(s=>s.id===id);
    if (at<0) return null;
    const session = list[at];
    const rate = (D().ip||{}).perHour;
    const perHour = Number.isFinite(rate) ? rate : 0;
    const seen = new Set(), present = [];
    for (const name of session.present){
      const k = _fold(name);
      if (seen.has(k)) continue;
      seen.add(k);
      present.push({ name, ip:session.hours===null ? null : Math.ceil(session.hours * perHour), milestone:true });
    }
    // Earlier sessions are the ones after this one in the list; the newest written tier wins.
    const earlier = list.slice(at + 1), tiers = new Map(), absent = [];
    for (const s of earlier){
      for (const name of s.present){
        const k = _fold(name);
        if (seen.has(k)) continue;
        seen.add(k);
        absent.push({ name, key:k });
      }
    }
    for (const s of earlier) if (s.close) for (const l of s.close.lines){
      const k = _fold(l.name);
      if (l.tier && !tiers.has(k)) tiers.set(k, l.tier);
    }
    const away = absent.map(a=>{ const tier = tiers.get(a.key) || null; const k = tier ? _offScreenTier(tier) : null; return { name:a.name, tier, pay:tier ? offScreenPay(tier) : null, noJob:!!k && k.offScreen===false }; });
    const named = new Set();
    for (const x of sessionInteractions(t, id)) for (const l of (Array.isArray(x.cast) ? x.cast : [])) if (_isObj(l)) named.add(l.id);
    const newcomers = (Array.isArray(t && t.cast) ? t.cast : []).filter(n=>_isObj(n)
      && (named.has(n.id) || (session.date && _localDay(n.created)===session.date))
      && !_str(n.motivation).trim() && !_str(n.resources).trim() && !_str(n.line).trim())
      .map(n=>({ id:n.id, name:_str(n.name) }));
    return { session, perHour, present, absent:away, arc:arcDue(session.number),
             threads:threadList(t).filter(h=>h.status==="open"), newcomers };
  }
  // Write the award log: replaces any earlier one. Each line is checked as the gate checks it.
  function writeCloseOut(t, id, f){
    const x = _sessions(t).find(s=>s.id===id);
    if (!x) return { ok:false, why:"No such session." };
    const src = _isObj(f) && Array.isArray(f.lines) ? f.lines.filter(_isObj) : [];
    if (!src.length) return { ok:false, why:"Nobody to write down." };
    const whole = v => _blank(v) ? null : _int(v);
    const tiers = crankData().tiers || [], seen = new Set(), lines = [];
    for (const l of src){
      const name = _str(l.name).trim(), k = _fold(name);
      if (!name || seen.has(k)) return { ok:false, why:"Each line needs its own name." };
      seen.add(k);
      const ip = whole(l.ip), credits = whole(l.credits);
      for (const [field, v] of [["ip", ip], ["credits", credits]])
        if (!_blank(l[field]) && (v===null || v<0)) return { ok:false, why:"Enter a whole number.", field, name };
      const present = l.present===true;
      if (!present && !tiers.some(e=>e.id===l.tier)) return { ok:false, why:"Choose a tier.", field:"tier", name };
      lines.push({ name, present, ip, milestone:present && l.milestone===true, credits,
                   tier:present ? null : l.tier, note:_str(l.note) });
    }
    // The jobs (Decision 302): one job at a time, refused with its index, never repaired.
    const jobs = [], onLog = new Map(lines.filter(l=>l.present).map(l=>[_fold(l.name), l.name]));
    for (const [at, j] of (Array.isArray(f.jobs) ? f.jobs : []).entries()){
      const bad = (why, field) => ({ ok:false, why, job:at, field });
      if (!_isObj(j)) return bad("Name the job.", "title");
      const title = _str(j.title).trim(), o = crankOutcomes().find(e=>e.id===j.outcome);
      if (!title) return bad("Name the job.", "title");
      if (!o) return bad("Choose how it ended.", "outcome");
      const tier = _blank(j.tier) ? null : j.tier;
      if (tier!==null && !(crankData().tiers||[]).some(k=>k.id===tier)) return bad("Choose a tier.", "tier");
      const pay = o.paid===true && !_blank(j.pay) ? _int(j.pay) : null;
      if (o.paid===true && !_blank(j.pay) && (pay===null || pay<0)) return bad("Enter a whole number.", "pay");
      const crew = [], seen = new Set();
      for (const m of (Array.isArray(j.crew) ? j.crew : []).filter(_isObj)){
        const k = _fold(_str(m.name)), share = o.paid===true && !_blank(m.share) ? _int(m.share) : null;
        if (!onLog.has(k)) continue;
        if (seen.has(k)) return bad("Each name is on a job once.", "crew");
        if (o.paid===true && !_blank(m.share) && (share===null || share<0)) return bad("Enter a whole number.", "share");
        seen.add(k);
        crew.push({ name:onLog.get(k), share });
      }
      if (!crew.length) return bad("Put someone on the job.", "crew");
      jobs.push({ title, thread:typeof j.thread==="string" && THREAD_ID_RE.test(j.thread) ? j.thread : null, outcome:o.id, tier, pay, crew });
    }
    x.close = { at:new Date().toISOString(), lines, jobs };
    _tableStamp(t, x);
    return { ok:true };
  }
  // What each name has been given, summed over every written log. Oldest log first.
  function awardTotals(t){
    const logged = sessionList(t).filter(s=>s.close).reverse()
      .sort((a, b)=>(a.close.at ?? "") < (b.close.at ?? "") ? -1 : (a.close.at ?? "") > (b.close.at ?? "") ? 1 : 0);
    const by = new Map(), seats = _seatIndex(t);
    for (const s of logged) for (const l of s.close.lines){
      // A name that answers to a seat is that seat's row (Decision 254); the keys can't meet.
      const tag = seats.by.get(_fold(l.name)) || null, k = tag ? `s:${tag}` : `n:${_fold(l.name)}`;
      if (!by.has(k)) by.set(k, { name:tag ? seats.head.get(tag) : l.name, tag, ip:0, milestones:0, credits:0, sessions:0 });
      const a = by.get(k);
      a.ip += l.ip ?? 0;
      a.credits += l.credits ?? 0;
      if (l.milestone) a.milestones++;
      if (l.present) a.sessions++;
    }
    // A crew share is Çredits too (Decision 302). No screen reads `credits` yet; a test does.
    for (const s of logged) for (const j of (s.close.jobs || [])) for (const m of j.crew){
      const tag = seats.by.get(_fold(m.name)) || null, a = by.get(tag ? `s:${tag}` : `n:${_fold(m.name)}`);
      if (a) a.credits += m.share ?? 0;
    }
    return [...by.values()];
  }

  // ── Seats: players and their characters (Decisions 254, 255) ───────────────
  // A player is a record with seats; a seat is a character by its TAG, a status and the typed
  // names it answers to. The character itself is a copy, the last file imported, kept in
  // `copies` outside the activity log (it is not in TABLE_RECORDS) and run through migrate()
  // every time the table is gated. Nothing typed is rewritten: a typed name is read as the seat
  // that answers to it, and a name two seats answer to is neither (254).
  const SEAT_STATUSES = ["active", "benched", "retired", "dead"];
  const PLAYER_ID_RE = /^PY-[0-9A-HJKMNP-TV-Z]{8}$/;
  function newPlayerId(used){
    let id;
    do id = `PY-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  const _playerRecords = t => Array.isArray(t && t.players) ? t.players.filter(_isObj) : [];
  const _seatRecords = p => Array.isArray(p && p.seats) ? p.seats.filter(s=>_isObj(s) && typeof s.tag==="string") : [];
  const _copyRecords = t => Array.isArray(t && t.copies) ? t.copies.filter(x=>_isObj(x) && typeof x.tag==="string") : [];
  const _isTable = t => _isObj(t) && _isObj(t.meta);
  const _copyMs = ch => { const n = _isObj(ch) && _isObj(ch.meta) ? Date.parse(ch.meta.updated) : NaN; return Number.isFinite(n) ? n : -Infinity; };
  // The gate for players and seats. A TAG is a seat once across the whole table, the first kept.
  function _players(c){
    const usedId = new Set(), usedTag = new Set();
    c.players = (Array.isArray(c.players) ? c.players : []).filter(_isObj);
    for (const p of c.players){
      p.name = _str(p.name);
      if (!(typeof p.id==="string" && PLAYER_ID_RE.test(p.id)) || usedId.has(p.id)) p.id = newPlayerId(usedId);
      usedId.add(p.id);
      const seats = [];
      for (const s of (Array.isArray(p.seats) ? p.seats : [])){
        if (!_isObj(s) || !isIntakeId(s.tag) || usedTag.has(s.tag)) continue;
        usedTag.add(s.tag);
        s.status = SEAT_STATUSES.includes(s.status) ? s.status : "active";
        s.names = (Array.isArray(s.names) ? s.names : []).filter(x=>typeof x==="string").map(x=>x.trim());
        seats.push(s);
      }
      p.seats = seats;
      p.created = _isoOrNull(p.created);
      p.updated = _isoOrNull(p.updated);
    }
  }
  // The gate for copies, after the seats: one per seated TAG (the later meta.updated, else the first),
  // each through migrate(), and none whose character isn't the TAG it is kept under.
  function _copies(c, keep){
    const seated = new Set();
    for (const p of c.players) for (const s of p.seats) seated.add(s.tag);
    const kept = new Map();
    for (const x of (Array.isArray(c.copies) ? c.copies : [])){
      if (!_isObj(x) || typeof x.tag!=="string" || (!keep && !seated.has(x.tag)) || !_isObj(x.character)) continue;
      let ch;
      try { ch = migrate(x.character); } catch (e) { continue; }
      if (!_isObj(ch) || !_isObj(ch.meta) || ch.meta.id!==x.tag) continue;
      const have = kept.get(x.tag);
      if (have && !(_copyMs(ch) > _copyMs(have.character))) continue;
      x.importedAt = _isoOrNull(x.importedAt);
      x.character = ch;
      kept.set(x.tag, x);
    }
    c.copies = [...kept.values()];
  }
  function _findSeat(t, tag){
    for (const player of _playerRecords(t)) for (const seat of _seatRecords(player)) if (seat.tag===tag) return { player, seat };
    return null;
  }
  const _copyOf = (t, tag) => _copyRecords(t).find(x=>x.tag===tag) || null;
  const _copyName = copy => { const ch = copy && copy.character; return _isObj(ch) && _isObj(ch.identity) ? _str(ch.identity.name).trim() : ""; };
  const _unnamedLabel = who => { const w = _str(who).trim(); return w ? `${w}'s character` : "An unnamed character"; };
  // Every typed name that means a seat, and the heading each seat goes by. A name two seats answer to maps to null.
  function _seatIndex(t){
    const sets = new Map(), head = new Map(), named = new Map(), copies = new Map();
    for (const x of _copyRecords(t)) if (!copies.has(x.tag)) copies.set(x.tag, x);
    for (const p of _playerRecords(t)) for (const s of _seatRecords(p)){
      const own = _copyName(copies.get(s.tag));
      const typed = (Array.isArray(s.names) ? s.names : []).filter(x=>typeof x==="string");
      const called = own || typed.map(x=>x.trim()).find(Boolean) || "";
      named.set(s.tag, !!called);
      // A seat with no name is its player's character: a label, never a name, so it is in neither sets nor by (Decision 328).
      head.set(s.tag, called || _unnamedLabel(p.name));
      for (const n of [own, ...typed]){
        const k = _fold(n);
        if (!k) continue;
        if (!sets.has(k)) sets.set(k, new Set());
        sets.get(k).add(s.tag);
      }
    }
    const by = new Map();
    for (const [k, set] of sets) by.set(k, set.size===1 ? [...set][0] : null);
    return { by, head, sets, named };
  }
  // The TAG of the one seat a typed name answers to (its character's own name or one the GM added,
  // ignoring case and spacing), else null: no seat, or more than one. Every status counts (254).
  function seatFor(t, name){
    try {
      if (!_isTable(t) || typeof name!=="string") return null;
      return _seatIndex(t).by.get(_fold(name)) || null;
    } catch (e) { return null; }
  }
  function addPlayer(t, f){
    if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
    if (!Array.isArray(t.players)) t.players = [];
    const now = new Date().toISOString();
    const used = new Set(_playerRecords(t).map(p=>p.id));
    const p = { id:newPlayerId(used), name:_str(_isObj(f) ? f.name : "").trim(), seats:[], created:now, updated:now };
    t.players.push(p);
    _tableStamp(t);
    return { ok:true, id:p.id };
  }
  function editPlayer(t, id, f){
    if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
    const p = _playerRecords(t).find(x=>x.id===id);
    if (!p) return { ok:false, why:"No such player." };
    if (_isObj(f) && "name" in f) p.name = _str(f.name);
    _tableStamp(t, p);
    return { ok:true };
  }
  function removePlayer(t, id){
    if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
    const i = Array.isArray(t.players) ? t.players.findIndex(x=>_isObj(x) && x.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such player." };
    t.players.splice(i, 1);   // their copies drop at the next gate
    _tableStamp(t);
    return { ok:true };
  }
  // A parsed character file onto a player (Decision 255). A new TAG is seated there; a seated TAG's copy
  // is replaced when the file is newer, wherever the seat is, and an older one needs opts.older.
  // Nothing is written on a refusal.
  function importSeat(t, playerId, raw, opts){
    try {
      if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
      if (fileKind(raw)!=="character" || !_isObj(raw.identity)) return { ok:false, why:"That isn't a character." };
      let ch;
      try { ch = migrate(JSON.parse(JSON.stringify(raw))); } catch (e) { return { ok:false, why:"That isn't a character." }; }
      const name = _isObj(ch.identity) ? _str(ch.identity.name).trim() : "";
      if (!(_isObj(ch.creation) && ch.creation.locked===true))
        return { ok:false, why:`${name || "This character"} isn't locked yet: there's no sheet to read.` };
      // A file with no TAG and no valid created would be given a new one on every import, and seat twice.
      // One with a created has a derived TAG (Decision 326), so it is seated like any other.
      if (fileTag(raw)===null && !madeAt(_isObj(raw.meta) ? raw.meta.created : null)) return { ok:false, why:`${name || "This character"} has no TAG yet. Open the file on Home, then export it again.` };
      let tag = _isObj(ch.meta) ? ch.meta.id : null;
      if (!isIntakeId(tag)) return { ok:false, why:"That isn't a character." };
      // An untagged file whose created and name match a seat's copy under another TAG is that seat.
      if (fileTag(raw)===null && !_findSeat(t, tag)){
        const hit = untaggedMatch(raw, _copyRecords(t).map(x=>x.character));
        if (hit && _findSeat(t, hit)){ tag = hit; ch.meta.id = hit; }
      }
      const player = _playerRecords(t).find(p=>p.id===playerId);
      if (!player) return { ok:false, why:"No such player." };
      const have = _findSeat(t, tag), copy = _copyOf(t, tag);
      // A seat already at the table goes by its own label (typed names included); a new one by its player's.
      const shown = name || (have ? _seatIndex(t).head.get(tag) : _unnamedLabel(player.name));
      let did = "seated";
      if (have){
        const now = _copyMs(ch), was = copy ? _copyMs(copy.character) : -Infinity;
        if (copy && now===was) return { ok:true, did:"same", tag, name:shown };
        if (copy && now < was && !(_isObj(opts) && opts.older===true))
          return { ok:false, older:true, tag, name:shown, why:`This is an older copy of ${shown} than the table's.`,
                   fileUpdated:_str(ch.meta.updated) || null, haveUpdated:_str(copy.character.meta.updated) || null };
        did = "updated";
      }
      const entry = { tag, importedAt:new Date().toISOString(), character:ch };
      if (!Array.isArray(t.copies)) t.copies = [];
      const at = t.copies.findIndex(x=>_isObj(x) && x.tag===tag);
      t.copies = t.copies.filter(x=>!(_isObj(x) && x.tag===tag));
      t.copies.splice(at >= 0 ? at : t.copies.length, 0, entry);
      if (!have){
        if (!Array.isArray(player.seats)) player.seats = [];
        player.seats.push({ tag, status:"active", names:[] });
      }
      _tableStamp(t, have ? null : player);   // a re-import changes the copy only: the player record, and so the log, is untouched
      return { ok:true, did, tag, name:shown };
    } catch (e) { return { ok:false, why:"That isn't a character." }; }
  }
  function setSeat(t, tag, f){
    if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
    const found = _findSeat(t, tag);
    if (!found) return { ok:false, why:"No such character at this table." };
    f = _isObj(f) ? f : {};
    if ("status" in f && !SEAT_STATUSES.includes(f.status)) return { ok:false, why:"Choose Active, Benched, Retired or Dead." };
    if ("names" in f && !Array.isArray(f.names)) return { ok:false, why:"That isn't a list of names." };
    if ("status" in f) found.seat.status = f.status;
    if ("names" in f) found.seat.names = f.names.map(_str);
    _tableStamp(t, found.player);
    return { ok:true };
  }
  function removeSeat(t, tag){
    if (!_isTable(t)) return { ok:false, why:"That isn't a table." };
    const found = _findSeat(t, tag);
    if (!found) return { ok:false, why:"No such character at this table." };
    found.player.seats.splice(found.player.seats.indexOf(found.seat), 1);   // the copy drops at the next gate
    _tableStamp(t, found.player);
    return { ok:true };
  }
  // A seat as the card reads it. Every reader runs on its own: one that throws leaves its part null (Decision 254).
  const _part = fn => { try { const v = fn(); return v===undefined ? null : v; } catch (e) { return null; } };
  function _copyView(copy){
    const ch = copy.character;
    const def = _part(() => archetype(ch));
    return {
      importedAt:_isoOrNull(copy.importedAt),
      updated:_part(() => _isoOrNull(ch.meta.updated)),
      name:_part(() => _str(ch.identity.name)),
      archetype:_part(() => def && typeof def.name==="string" ? def.name : null),
      tagNumber:_part(() => tagNumber(ch)),
      health:_part(() => { const h = hlState(ch); return { hpLeft:h.hpLeft, pastZero:h.pastZero, total:h.total, lost:h.lost, levels:h.levels, down:h.down, damage:h.damage, massive:h.massive, pain:painState(ch).level }; }),
      awareness:_part(() => skillLine(ch, "awareness").checkBonus),
      conditions:_part(() => conditionState(ch).active.map(a=>a.label)),
      pain:_part(() => { const p = painState(ch); return { level:p.level, label:p.label, skillPenalty:p.skillPenalty, down:!!p.down }; }),
      san:_part(() => { const s = sanState(ch); return { current:s.current, max:s.max }; }),
      luck:_part(() => { const l = luckState(ch); return { current:l.current, max:l.max }; }),
      credits:_part(() => { const v = ch.trackers.credits.current; return Number.isFinite(v) ? v : null; }),
      ip:_part(() => ipState(ch).available),
      crank:_part(() => { const k = crankState(ch); return { tier:k.tier && typeof k.tier.name==="string" ? k.tier.name : null }; })
    };
  }
  // What the closed logs say about a seat: the lines whose name answers to it, read fresh each time.
  function _seatHistory(t, tag, idx){
    let sessions = 0, ip = 0, last = null;
    try {
      for (const s of sessionList(t)){
        if (!_isObj(s.close) || !Array.isArray(s.close.lines)) continue;
        let here = false;
        for (const l of s.close.lines){
          if (!_isObj(l) || idx.by.get(_fold(l.name))!==tag) continue;
          if (Number.isFinite(l.ip)) ip += l.ip;
          if (l.present) here = true;
        }
        if (here){ sessions++; if (!last) last = { id:s.id, title:sessionTitle(s) }; }
      }
    } catch (e) { return { sessions:0, last:null, ip:0 }; }
    return { sessions, last, ip };
  }
  // The names of this seat that another seat answers to as well, with who else: each counts as neither.
  function _seatClashes(seat, copy, idx){
    const out = [], seen = new Set();
    for (const n of [_copyName(copy), ...(Array.isArray(seat.names) ? seat.names : [])]){
      const k = _fold(n), who = idx.sets.get(k);
      if (!k || seen.has(k) || !who || who.size < 2) continue;
      seen.add(k);
      out.push({ name:_str(n).trim(), others:[...who].filter(x=>x!==seat.tag).map(x=>idx.head.get(x)) });
    }
    return out;
  }
  function seatView(t, tag){
    try {
      if (!_isTable(t)) return null;
      const found = _findSeat(t, tag);
      if (!found) return null;
      const idx = _seatIndex(t), copy = _copyOf(t, tag);
      return { tag, player:{ id:found.player.id, name:_str(found.player.name) },
               status:SEAT_STATUSES.includes(found.seat.status) ? found.seat.status : "active",
               names:(Array.isArray(found.seat.names) ? found.seat.names : []).filter(x=>typeof x==="string"),
               name:idx.head.get(tag),
               named:idx.named.get(tag)===true,
               clashes:_seatClashes(found.seat, copy, idx),
               copy:copy && _isObj(copy.character) ? _copyView(copy) : null,
               history:_seatHistory(t, tag, idx) };
    } catch (e) { return null; }
  }
  // A seat's character to draw: a migrated clone of its copy, never the stored object (Decision 256).
  function seatCharacter(t, tag){
    try {
      if (!_isTable(t) || !_findSeat(t, tag)) return null;
      const copy = _copyOf(t, tag);
      if (!copy || !_isObj(copy.character)) return null;
      const ch = migrate(JSON.parse(JSON.stringify(copy.character)));
      return _isObj(ch) ? ch : null;
    } catch (e) { return null; }
  }
  // The crew as buttons (Decision 262): one entry per active seat with a name, in the Players tab's order.
  // `in` is whether some string in `names` answers to the seat (a name two seats answer to answers to neither).
  function seatPicks(t, names){
    try {
      if (!_isTable(t)) return [];
      const typed = Array.isArray(names) ? names.filter(x=>typeof x==="string") : [];
      const hit = new Set(typed.map(n=>seatFor(t, n)).filter(Boolean));
      const out = [];
      for (const g of playerList(t)) for (const v of g.active){
        if (!v.named) continue;
        out.push({ tag:v.tag, name:v.name, player:g.player.name, in:hit.has(v.tag) });
      }
      return out;
    } catch (e) { return []; }
  }
  function playerList(t){
    try {
      if (!_isTable(t)) return [];
      return _playerRecords(t).map(p=>{
        const views = _seatRecords(p).map(s=>seatView(t, s.tag)).filter(Boolean);
        return { player:{ id:p.id, name:_str(p.name) }, active:views.filter(v=>v.status==="active"), folded:views.filter(v=>v.status!=="active") };
      });
    } catch (e) { return []; }
  }

  // ── Packs (Decisions 180–182) ───────────────────────────────────────────
  // A pack is a book a GM slots in: its own file, .shadows-pack.json, kept in
  // the browser outside every table. migratePack() is its gate. An id is the
  // author's, so a bad one is nothing (never a new one): the pack is refused,
  // the record is dropped. The app never makes a pack.
  const PACK_SCHEMA_VERSION = "0.3";
  const PACK_TRAIT_KINDS = ["universal","origin","signature"];
  const isPackId = v => typeof v==="string" && PACK_ID_RE.test(v);
  const _recordId = v => typeof v==="string" && RECORD_ID_RE.test(v) ? v : null;
  // Coerce a section's records in place: objects with a good id, the first of each id.
  function _packSection(list, fix, idOf){
    const seen = new Set(), out = [];
    for (const r of (Array.isArray(list) ? list : [])){
      if (!_isObj(r)) continue;
      const id = idOf(r.id);
      if (id===null || seen.has(id)) continue;
      seen.add(id);
      r.id = id;
      fix(r);
      out.push(r);
    }
    return out;
  }
  function migratePack(p){
    let c;
    try { c = _isObj(p) ? JSON.parse(JSON.stringify(p)) : {}; } catch (e) { c = {}; }
    if (!_isObj(c.meta)) c.meta = {};
    const m = c.meta;
    m.kind = "shadows-pack";
    if (!(typeof m.id==="string" && PACK_ID_RE.test(m.id))) m.id = null;
    m.name = _str(m.name);
    m.contentVersion = _str(m.contentVersion);
    m.created = _isoOrNull(m.created);
    m.updated = _isoOrNull(m.updated);
    if (!_versionNewer(m.packSchemaVersion, PACK_SCHEMA_VERSION)) m.packSchemaVersion = PACK_SCHEMA_VERSION;
    const named = r => { r.name = _str(r.name); r.text = _str(r.text); };
    // Pack schema 0.2 (Decision 183) adds fields, and every one is gated here on
    // every load. So a 0.1 pack, whatever it carried, needs no step of its own:
    // the stamp above is the whole of 0.1 → 0.2.
    const statIds = new Set(D().stats.map(s=>s.id));
    c.origins = _packSection(c.origins, r=>{
      named(r);
      const src = _isObj(r.modifiers) ? r.modifiers : {}, mods = {};
      for (const k of Object.keys(src)){
        if (!statIds.has(k)) continue;
        const v = _int(src[k]);
        if (v) mods[k] = v;
      }
      r.modifiers = mods;
    }, _recordId);
    c.npcRoles = _packSection(c.npcRoles, named, _recordId);
    c.enemyRoles = _packSection(c.enemyRoles, r=>{ named(r); r.tier = _tier(r.tier); }, _recordId);
    c.tiers = _packSection(c.tiers, r=>{ named(r); r.statGuide = _str(r.statGuide); r.traitGuide = _str(r.traitGuide); }, _tier);
    const originIds = new Set(c.origins.map(o=>o.id)), roleIds = new Set(c.npcRoles.map(o=>o.id)),
          enemyIds = new Set(c.enemyRoles.map(o=>o.id));
    const textKeys = ["ref","name","flavor","description","motivation","resources","line","ifPushed","gmNote"];
    c.entries = _packSection(c.entries, e=>{
      for (const k of textKeys) e[k] = _str(e[k]);
      if (e.kind!=="npc") e.kind = "threat";
      e.origin = typeof e.origin==="string" && originIds.has(e.origin) ? e.origin : null;
      e.npcRoles = [...new Set((Array.isArray(e.npcRoles) ? e.npcRoles : []).filter(x=>typeof x==="string" && roleIds.has(x)))];
      e.enemyRole = typeof e.enemyRole==="string" && enemyIds.has(e.enemyRole) ? e.enemyRole : null;
      e.tier = _tier(e.tier);
      e.block = _block(e.block);
    }, _recordId);
    c.traits = _packSection(c.traits, r=>{
      named(r);
      const k = _str(r.kind).toLowerCase();
      r.kind = PACK_TRAIT_KINDS.includes(k) ? k : null;
      r.origin = typeof r.origin==="string" && originIds.has(r.origin) ? r.origin : null;
    }, _recordId);
    const entryIds = new Set(c.entries.map(e=>e.id));
    c.groups = _packSection(c.groups, g=>{
      for (const k of ["ref","name","situation","tactics"]) g[k] = _str(g[k]);
      g.origin = typeof g.origin==="string" && originIds.has(g.origin) ? g.origin : null;
      g.members = (Array.isArray(g.members) ? g.members : []).filter(x=>_isObj(x) && typeof x.entry==="string" && entryIds.has(x.entry));
      for (const x of g.members) x.count = _tier(x.count) || 1;
    }, _recordId);
    // Pack schema 0.3 (Decision 250): a pack carries Site Profiles. `sites` is a list or nothing, and
    // gated on every load like the rest, so a 0.2 pack needs no step beyond the stamp above.
    c.sites = _packSection(c.sites, _site, _recordId);
    return c;
  }
  // A Site Profile (Decision 250): the book's words as text, a category that is one of the kinds of
  // ground, a track of one of three shapes (or none), and a clock to copy (or none). Unknown keys ride along.
  const SITE_TEXT = ["ref", "name", "category", "canon", "flavor", "presence", "rules", "layering", "trackText", "clockText", "here", "resolution", "gmNote"];
  function _siteTrack(t){
    if (!_isObj(t)) return null;
    if (t.kind==="levels"){
      const seen = new Set(), levels = [];
      for (const l of (Array.isArray(t.levels) ? t.levels : [])){
        const id = _isObj(l) ? _recordId(l.id) : null;
        if (id===null || seen.has(id)) continue;
        seen.add(id);
        levels.push({ ...l, id, name:_str(l.name), text:_str(l.text) });
      }
      t.levels = levels;
      t.start = levels.some(l=>l.id===t.start) ? t.start : levels.length ? levels[0].id : null;
      t.moves = _str(t.moves);
    } else if (t.kind==="exposure"){
      const steps = [];
      for (const s of (Array.isArray(t.steps) ? t.steps : [])){
        const at = _isObj(s) ? _int(s.at) : null;
        if (at!==null && at>=1 && at<=99) steps.push({ ...s, at, text:_str(s.text) });
      }
      t.steps = steps.sort((a, b)=>a.at - b.at);
      t.triggers = _str(t.triggers);
      t.marks = _str(t.marks);
    } else if (t.kind==="table"){
      t.die = _str(t.die);
      t.rows = (Array.isArray(t.rows) ? t.rows : []).filter(_isObj).map(r=>({ ...r, roll:_str(r.roll), text:_str(r.text) }));
    } else return null;
    t.name = _str(t.name);
    return t;
  }
  function _site(s){
    for (const k of SITE_TEXT) s[k] = _str(s[k]);
    s.category = _gazEnvironments().some(e=>e.id===s.category) ? s.category : null;
    s.waysIn = _strList(s.waysIn);
    s.track = _siteTrack(s.track);
    s.clock = _isObj(s.clock) ? { ...s.clock, name:_str(s.clock.name), segments:_clockSegments(s.clock.segments),
                                  advances:_str(s.clock.advances), whenFull:_str(s.clock.whenFull) } : null;
  }
  function packCheck(p){
    const m = _isObj(p) && _isObj(p.meta) ? p.meta : {};
    const refuse = typeof m.id==="string" && PACK_ID_RE.test(m.id) ? null : "This pack has no id, so it can't be imported.";
    const warnings = _versionNewer(m.packSchemaVersion, PACK_SCHEMA_VERSION)
      ? ["This pack was saved by a newer version of the app. What this version doesn't know is kept, but not shown."] : [];
    return { refuse, warnings };
  }
  // Every reader takes a list of packs, so two slotted in at once cost nothing
  // (Decision 182). What isn't a pack, or has no list where a list belongs, is skipped.
  const _packList = packs => (Array.isArray(packs) ? packs : []).filter(p=>_isObj(p) && _isObj(p.meta));
  const _list = v => Array.isArray(v) ? v.filter(_isObj) : [];
  const _byId = (list, id) => _list(list).find(r=>r.id===id) || null;
  const _nameOf = (list, id) => { const r = _byId(list, id); return r ? _str(r.name) : ""; };
  // The words a search and a filter read from an entry: its origin's and roles' names.
  function _entryWords(p, e){
    return { origin:_nameOf(p.origins, e.origin),
             roles:(Array.isArray(e.npcRoles) ? e.npcRoles : []).map(id=>_nameOf(p.npcRoles, id)).filter(Boolean),
             enemy:_nameOf(p.enemyRoles, e.enemyRole) };
  }
  function packFilter(packs, f){
    f = _isObj(f) ? f : {};
    const q = _folded(f.q), origin = _folded(f.origin), role = _folded(f.npcRole), enemy = _folded(f.enemyRole),
          tier = _tier(f.tier), view = f.view==="npc" ? "npc" : "threat", out = [];
    for (const pack of _packList(packs)) for (const entry of _list(pack.entries)){
      if ((entry.kind==="npc" ? "npc" : "threat")!==view) continue;
      const w = _entryWords(pack, entry);
      if (origin && _folded(w.origin)!==origin) continue;
      if (role && !w.roles.some(r=>_folded(r)===role)) continue;
      if (enemy && _folded(w.enemy)!==enemy) continue;
      if (tier!==null && _tier(entry.tier)!==tier) continue;
      if (q && ![entry.name, entry.ref, entry.flavor, w.origin, w.enemy, ...w.roles].some(x=>_fold(x).includes(q))) continue;
      out.push({ pack, entry });
    }
    return out;
  }
  // The choices a filter offers: each name once (case folded), as first spelled, A–Z.
  function packChoices(packs){
    const pick = key => {
      const seen = new Map();
      for (const p of _packList(packs)) for (const r of _list(p[key])){
        const s = _str(r.name).trim(); if (s && !seen.has(_fold(s))) seen.set(_fold(s), s);
      }
      return [...seen.values()].sort((a, b)=>a.toLowerCase().localeCompare(b.toLowerCase()));
    };
    const tiers = new Set();
    for (const p of _packList(packs)){
      for (const r of _list(p.tiers)){ const n = _tier(r.id); if (n!==null) tiers.add(n); }
      for (const e of _list(p.entries)){ const n = _tier(e.tier); if (n!==null) tiers.add(n); }
    }
    const traitOrigins = new Map();
    for (const p of _packList(packs)) for (const t of _list(p.traits)){
      const s = _nameOf(p.origins, t.origin).trim(); if (s && !traitOrigins.has(_fold(s))) traitOrigins.set(_fold(s), s);
    }
    return { origins:pick("origins"), npcRoles:pick("npcRoles"), enemyRoles:pick("enemyRoles"), tiers:[...tiers].sort((a, b)=>a - b),
             traitOrigins:[...traitOrigins.values()].sort((a, b)=>a.toLowerCase().localeCompare(b.toLowerCase())) };
  }
  // The glossary (Decision 185): every slotted pack's traits, packs in the order given and
  // traits in each pack's order. Reads only; nothing it returns is written anywhere.
  function packTraits(packs, f){
    f = _isObj(f) ? f : {};
    const q = _folded(f.q), kind = PACK_TRAIT_KINDS.includes(f.kind) ? f.kind : "", origin = _folded(f.origin), out = [];
    for (const pack of _packList(packs)) for (const trait of _list(pack.traits)){
      if (kind && trait.kind!==kind) continue;
      if (origin && _folded(_nameOf(pack.origins, trait.origin))!==origin) continue;
      if (q && ![trait.name, trait.text].some(x=>_fold(x).includes(q))) continue;
      out.push({ pack, trait });
    }
    return out;
  }
  // What a cast member's page shows beside its fields (Decision 184): each name the member
  // typed matched, folded, against the slotted packs. Read on every draw, stored nowhere. Total.
  function castPackMatch(packs, member){
    const list = _packList(packs), m = _isObj(member) ? member : {};
    const first = (key, test) => {
      for (const pack of list) for (const rec of _list(pack[key])) if (test(rec)) return { pack, rec };
      return null;
    };
    const byName = (key, name) => { const w = _folded(name); return w ? first(key, r=>_folded(r.name)===w) : null; };
    const tierN = _tier(m.tier);
    const traits = (_isObj(m.block) && Array.isArray(m.block.traits) ? m.block.traits : []).filter(_isObj).map(t=>{
      const hit = byName("traits", t.name);
      return { name:_str(t.name), pack:hit ? hit.pack : null, rec:hit ? hit.rec : null };
    });
    // A row with neither name nor text isn't a trait yet (npc()'s rule for a filled one): it stays in `traits`, out of the count.
    const rows = (_isObj(m.block) && Array.isArray(m.block.traits) ? m.block.traits : []).filter(_isObj);
    const counts = { total:0, universal:0, origin:0, signature:0, written:0 };
    traits.forEach((t, i)=>{
      if (!_str(rows[i].name).trim() && !_str(rows[i].text).trim()) return;
      counts.total++;
      counts[t.rec && PACK_TRAIT_KINDS.includes(t.rec.kind) ? t.rec.kind : "written"]++;
    });
    return {
      origin:byName("origins", m.origin),
      npcRoles:_roleList(m.npcRoles).map(name=>{ const hit = byName("npcRoles", name); return { name, pack:hit ? hit.pack : null, rec:hit ? hit.rec : null }; }),
      enemyRole:byName("enemyRoles", m.enemyRole),
      tier:tierN===null ? null : first("tiers", r=>r.id===tierN),
      traits, counts };
  }
  // One entry with its records, not its ids: what a page reads. Null when there isn't one.
  function packEntry(packs, packId, id){
    const pack = _packList(packs).find(p=>p.meta.id===packId);
    const entry = pack ? _byId(pack.entries, id) : null;
    if (!pack || !entry) return null;
    return { pack, entry, origin:_byId(pack.origins, entry.origin),
             npcRoles:(Array.isArray(entry.npcRoles) ? entry.npcRoles : []).map(r=>_byId(pack.npcRoles, r)).filter(Boolean),
             enemyRole:_byId(pack.enemyRoles, entry.enemyRole) };
  }
  // Every slotted pack's Site Profiles (Decision 250), by kind of ground in the data's order, then by
  // name. `f.category` keeps one kind. A site whose ground isn't one of the kinds comes last.
  function siteProfiles(packs, f){
    try {
      const cat = _isObj(f) && typeof f.category==="string" ? f.category : null;
      const order = _gazEnvironments().map(e=>e.id);
      const rank = s => { const i = order.indexOf(s.category); return i<0 ? order.length : i; };
      const out = [];
      for (const pack of _packList(packs)) for (const site of _list(pack.sites)) if (!cat || site.category===cat) out.push({ pack, site });
      return out.map((e, i)=>({ e, i, r:rank(e.site), k:_fold(e.site.name) }))
        .sort((a, b)=>a.r - b.r || (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i)).map(x=>x.e);
    } catch (e) { return []; }
  }
  function packSite(packs, packId, id){
    try {
      const pack = _packList(packs).find(p=>p.meta.id===packId);
      const site = pack ? _byId(pack.sites, id) : null;
      return pack && site ? { pack, site } : null;
    } catch (e) { return null; }
  }
  function packGroups(packs, f){
    const q = _folded((f||{}).q), out = [];
    for (const pack of _packList(packs)) for (const group of _list(pack.groups)){
      const members = _list(group.members).map(x=>({ entry:_byId(pack.entries, x.entry), count:_tier(x.count) || 1 })).filter(x=>x.entry);
      const origin = _byId(pack.origins, group.origin);
      if (q && ![group.name, group.ref, origin && origin.name, ...members.map(x=>x.entry.name)].some(x=>_fold(x).includes(q))) continue;
      out.push({ pack, group, members });
    }
    return out;
  }
  // ── The Reference (Decision 207) ────────────────────────────────────────
  // What a GM looks up, on one page: each panel a row of `gmReference.panels`. A panel with
  // `from` draws what the data or the slotted packs already hold; one without carries the
  // book's words in `parts`. Read on every draw, stored nowhere. Total: it reports, never throws.
  const _REF_FROM = ["conditions","packs","pain","hits","recovery","weaponTags","crank","skills","powers","equipment"];
  const _REF_ID = /^[A-Za-z0-9-]+$/;
  const _refFold = v => _fold(v).replace(/−/g, "-");   // a minus is a minus: only U+2212 folds (SQ7)
  const _refItem = (term, text, more) => ({ term:_str(term), text:_str(text), more:(Array.isArray(more) ? more : []).map(_str).filter(s=>s.trim()) });
  const _refPart = (title, o) => Object.assign({ title:_str(title), text:"", columns:[], rows:[], items:[], footText:"" }, o);
  const _refMod = n => (n<0 ? "−" : "+") + Math.abs(n);
  function _refPacks(packs){
    const list = _packList(packs), multi = list.length>1, parts = [];
    const name = p => multi ? [_str(p.meta.name).trim() || "Untitled pack"] : [];
    const section = (title, key, make) => {
      const items = [];
      for (const p of list) for (const r of _list(p[key])) items.push(make(p, r));
      if (items.length) parts.push(_refPart(title, { items }));
    };
    section("Tiers", "tiers", (p, r)=>{ const n = _tier(r.id);
      return _refItem(_str(r.name).trim() || (n===null ? "Tier" : `Tier ${n}`), r.text, [r.statGuide, r.traitGuide, ...name(p)]); });
    section("Enemy roles", "enemyRoles", (p, r)=>{ const n = _tier(r.tier);
      return _refItem(r.name, r.text, [n===null ? "" : `Tier ${n}`, ...name(p)]); });
    section("NPC roles", "npcRoles", (p, r)=>_refItem(r.name, r.text, name(p)));
    const stats = _list(D().stats).map(s=>s.id);
    section("Origins", "origins", (p, r)=>{
      const m = _isObj(r.modifiers) ? r.modifiers : {};
      const mods = stats.filter(id=>Number.isFinite(m[id]) && m[id]!==0).map(id=>`${id} ${_refMod(m[id])}`).join(" · ");
      return _refItem(r.name, r.text, [mods, ...name(p)]); });
    section("Traits", "traits", (p, r)=>{
      const kind = PACK_TRAIT_KINDS.includes(r.kind) ? r.kind[0].toUpperCase() + r.kind.slice(1) : "";
      const from = r.kind==="origin" ? _nameOf(p.origins, r.origin).trim() : "";
      return _refItem(r.name, r.text, [from ? `${kind} · ${from}` : kind, ...name(p)]); });
    return parts;
  }
  function _refPain(){
    const h = (D().resources||{}).healthLevels || {}, pp = _isObj(h.painPenaltiesPerLevel) ? h.painPenaltiesPerLevel : {};
    const num = [pp.skillChecks, pp.essenceCheckDice, pp.breakerCheckPercent];
    const dice = Math.abs(pp.essenceCheckDice)===1 ? "die" : "dice";
    return [_refPart("", {
      text:num.every(Number.isFinite) ? `Each Pain Level: ${_refMod(num[0])} to Skill Checks, ${_refMod(num[1])} Essence ${dice}, ${_refMod(num[2])}% on Breaker Checks.` : "",
      columns:["Pain Level", "What it means"],
      rows:_list(h.painLevels).map(l=>[_str(l.label), _str(l.description)]),
      footText:_str(pp.notes) })];
  }
  function _refHits(){
    const r = _isObj(D().damageRules) ? D().damageRules : {}, o = k => _isObj(r[k]) ? r[k] : {};
    return [
      _refPart("Shock", { items:[_refItem("", o("shock").text, [o("shock").check])] }),
      _refPart("At zero", { items:[_refItem("", o("atZero").text, [o("atZero").check, o("atZero").freePass && o("atZero").freePass.text])] }),
      _refPart("Massive", { items:[_refItem("", o("massive").text, [])] }),
      _refPart("Dying", { items:[_refItem("", o("whileDying").text, [o("whileDying").resetText])] })];
  }
  function _refRecovery(){
    const r = _isObj(D().recoveryRules) ? D().recoveryRules : {}, o = k => _isObj(r[k]) ? r[k] : {};
    return [
      _refPart("Natural healing", { items:[_refItem("", o("naturalHealing").text, [o("naturalHealing").speedHealText])] }),
      _refPart("Focused healing", { items:[_refItem("", o("focusedHealing").text, [o("focusedHealing").massiveText])] }),
      _refPart("Nanomed Kit", { items:[_refItem("", o("nanomed").text, [o("nanomed").doseText])] })];
  }
  // The Job Generator (Decision 297): 2625's five d10 columns, in the data's order. A pick is the d10, a whole number
  // from 1 to the column's row count, typed as a number; anything else is no pick. The engine never rolls: the
  // generator's die is the UI's, and this reads what it was handed.
  const _jobColumns = () => { const j = crankData().jobs; return _isObj(j) && Array.isArray(j.columns) ? j.columns.filter(_isObj) : []; };
  function crankJob(picks){
    const p = _isObj(picks) ? picks : {};
    const parts = _jobColumns().map(c=>{
      const rows = Array.isArray(c.rows) ? c.rows : [], v = p[c.id];
      const ok = typeof v==="number" && Number.isInteger(v) && v>=1 && v<=rows.length && _isObj(rows[v-1]);
      return { column:_str(c.id), name:_str(c.name), roll:ok ? v : null, entry:ok ? _str(rows[v-1].name) : "", text:ok ? _str(rows[v-1].text) : "" };
    });
    const set = parts.filter(x=>x.roll!==null);
    return { parts,
      title:parts.length>1 && parts[0].roll!==null && parts[1].roll!==null ? `CRANK: ${parts[0].entry} for ${/^[AEIOU]/.test(parts[1].entry) ? "an" : "a"} ${parts[1].entry}` : "CRANK job",
      notes:set.map(x=>`${x.name}: ${x.entry}. ${x.text}`).join("\n"),
      complete:parts.length>0 && set.length===parts.length };
  }
  function _refCrank(){
    const c = crankData(), cr = creditSymbol(), n = v => Number(v).toLocaleString("en-US");
    const j = _isObj(c.jobs) ? c.jobs : {};
    const tiers = _refPart("", {
      text:_str(c.description),
      columns:["Tier", "Rep", "Pays", "Off-screen job"],
      rows:_list(c.tiers).map(t=>{ const off = offScreenPay(t.id);
        return [_str(t.name), Number.isFinite(t.rep) ? String(t.rep) : "", crankPayText(t), off!==null ? `${cr}${n(off)}` : "—"]; }) });
    const lead = _refPart("The Job Generator", { text:_str(j.text), footText:_str(j.tierText) });
    const tables = _jobColumns().map(col=>_refPart(_str(col.name), {
      columns:["d10", _str(col.name), "Notes"],
      rows:_list(col.rows).map((r, i)=>[String(i+1), _str(r.name), _str(r.text)]) }));
    return [tiers, lead, ...tables];
  }
  // Skills, Powers and Equipment (Decision 322): read off the data the sheet reads, on every draw, never typed
  // into a panel. A `flagNote` is for the maintainers and isn't read here; a `playerNote` is the player's. A cost
  // reads as the sheet prints it: the entry's `costText`, else its number with the Çredit symbol, else a dash. A
  // cost the data writes as words ("By Contract") reads as written: the weapon tables have no Availability column.
  const _refCost = e => {
    if (typeof e.costText==="string" && e.costText.trim()) return e.costText;
    if (typeof e.cost==="string" && e.cost.trim()) return e.cost;
    return Number.isFinite(e.cost) && e.cost>0 ? `${e.cost.toLocaleString("en-US")}${creditSymbol()}` : "—";
  };
  const _refCap = s => { s = _str(s); return s.charAt(0).toUpperCase() + s.slice(1); };
  const _refNum = v => Number.isFinite(v) ? String(v) : _str(v);
  const _refNameJoin = (name, note) => [_str(name), _str(note).trim()].filter(Boolean).join(" — ");
  const _refList = v => (Array.isArray(v) ? v : [v]).map(_str).filter(x=>x.trim()).join(", ");
  // A grenade's blast and what it does as it climbs (Decision 248), beside the weapon's own notes.
  const _refWeaponNotes = w => [_str(w.notes), _str(w.radius).trim() ? `Radius ${_str(w.radius)}` : "", _str(w.defense).trim() ? `Defense ${_str(w.defense)}` : "",
    _isObj(w.escalation) ? Object.entries(w.escalation).map(([k, v])=>`${k}: ${_str(v)}`).join("; ") : ""].filter(x=>x.trim()).join(" · ");
  function _refSkills(){
    const r = _isObj(D().skillCheckRules) ? D().skillCheckRules : {}, skills = _list(D().skills);
    const roll = [r.trained && `Trained: ${_str(r.trained).replace(/\.$/, "")}.`, r.untrained && `Untrained: ${_str(r.untrained).replace(/\.$/, "")}.`].filter(Boolean).join(" ");
    const cats = [...new Set(skills.map(s=>_str(s.category)).filter(Boolean))];
    return [_refPart("", { text:roll }), ...cats.map(c=>_refPart(_refCap(c), {
      columns:["Skill", "Primary", "Synergy", "Covers"],
      rows:skills.filter(s=>s.category===c).map(s=>[_str(s.name), _str(s.primaryStat), _str(s.synergyStat), (Array.isArray(s.covers) ? s.covers : []).map(_str).filter(x=>x.trim()).join("; ")]) }))];
  }
  function _refPowers(){
    const sfr = _isObj((D().resources||{}).sfr) ? D().resources.sfr : {};
    const lead = _refPart("", { text:_str(sfr.description) });
    const item = p=>_refItem(p.name, p.effect, [
      _str(p.cost).trim() ? `Cost: ${_str(p.cost)}` : "",
      _str(p.perRank).trim() && !/^none$/i.test(_str(p.perRank).trim()) ? `Per rank: ${_str(p.perRank)}` : "",
      p.playerNote]);
    // As the sheet groups them: the archetype's innate powers, then each specialization's, in the data's order.
    const parts = [];
    for (const a of _list(D().archetypes)){
      const powers = _list(a.powers); if (!powers.length) continue;
      const opts = _isObj(a.specialization) ? _list(a.specialization.options) : [];
      const known = new Set(opts.map(o=>o.id));
      parts.push(_refPart(_str(a.name), { items:powers.filter(p=>!p.origin).map(item) }));
      for (const o of opts) parts.push(_refPart(`${_str(a.name)}: ${_str(o.name)}`, { items:powers.filter(p=>p.origin===o.id).map(item) }));
      const stray = powers.filter(p=>p.origin && !known.has(p.origin));
      if (stray.length) parts.push(_refPart(`${_str(a.name)}: other`, { items:stray.map(item) }));
    }
    return [lead, ...parts];
  }
  function _refEquipment(){
    const d = D(), skillName = id => _nameOf(d.skills, id);
    const parts = [];
    const gearCats = _list(d.equipmentCategories), gear = _list(d.equipment);
    for (const c of gearCats) parts.push(_refPart(`Gear: ${_str(c.name)}`, {
      text:_str(c.note), columns:["Name", "Availability", "Cost", "What it does"],
      rows:gear.filter(e=>e.category===c.id).map(e=>[_refNameJoin(e.name, e.playerNote), _str(e.availability), _refCost(e), _str(e.notes).trim() ? _str(e.notes) : _str(e.spellName).trim() ? `Holds ${_str(e.spellName)}` : ""]) }));
    const weapons = _list(d.weapons);
    for (const c of _list(d.weaponCategories)) parts.push(_refPart(`Weapons: ${_str(c.name)}`, {
      text:_str(c.note), columns:["Name", "Skill", "Damage", "Reach / Range", "Cost", "Tags", "Notes"],
      rows:weapons.filter(w=>w.category===c.id).map(w=>[_refNameJoin(w.name, w.playerNote), skillName(w.skill) || _str(w.skill),
        [_refNum(w.damage), _str(w.damageType) && w.damageType!=="Normal" ? _str(w.damageType) : ""].filter(x=>x!=="").join(" "),
        _str(w.reach) || _str(w.range), _refCost(w), (Array.isArray(w.tags) ? w.tags : []).map(_str).filter(x=>x.trim()).join(", "), _refWeaponNotes(w)]) }));
    parts.push(_refPart("Armor", {
      columns:["Name", "Slot", "PROT", "RES", "Durability", "Cost", "Notes"],
      rows:_list(d.armor).map(a=>[_refNameJoin(a.name, a.playerNote), _refCap(a.slot), _str(a.prot), _refNum(a.res), _refNum(a.integrity), _refCost(a), [a.feature, a.preInstalledFeatures, a.notes].map(_refList).filter(Boolean).join(" · ")]) }));
    return parts.filter(p=>p.rows.length);   // a category with nothing in it (or a note on nothing) isn't a table
  }
  const _REF_READERS = {
    skills:_refSkills, powers:_refPowers, equipment:_refEquipment,
    conditions:()=>[
      _refPart("", { items:_list(D().conditions).map(c=>_refItem(c.name, c.effect, [c.recovery, c.playerNote])) }),
      _refPart("How Conditions work", { items:(()=>{ const r = _isObj(D().conditionRules) ? D().conditionRules : {}, o = k => _isObj(r[k]) ? r[k] : {};
        return [r.noStacking, r.helpless, r.painClamp, o("rollPenalty").text, o("penaltyStacking").text].map(_str).filter(s=>s.trim()).map(s=>_refItem("", s, [])); })() })],
    packs:null, pain:_refPain, hits:_refHits, recovery:_refRecovery, crank:_refCrank,
    weaponTags:()=>[_refPart("", { items:_list(D().weaponTagGlossary).map(t=>_refItem(t.id, t.description, [t.playerNote])) })]
  };
  // A data panel's parts, copied and coerced: a cell that isn't a string reads "", a row that isn't a list is dropped.
  function _refBook(parts){
    return _list(parts).map(p=>_refPart(p.title, {
      text:_str(p.text), footText:_str(p.footText),
      columns:(Array.isArray(p.columns) ? p.columns : []).map(_str),
      rows:(Array.isArray(p.rows) ? p.rows : []).filter(Array.isArray).map(r=>r.map(_str)),
      items:_list(p.items).map(i=>_refItem(i.term, i.text, i.more)) }));
  }
  function _refResolve(panel, packs){
    if (!_isObj(panel) || typeof panel.id!=="string" || !_REF_ID.test(panel.id)) return null;
    let parts;
    try {
      if (panel.from===undefined || panel.from===null) parts = _refBook(panel.parts);
      else if (!_REF_FROM.includes(panel.from)) return null;
      else parts = panel.from==="packs" ? _refPacks(packs) : _REF_READERS[panel.from]().filter(p=>p.items.length || p.rows.length || p.text);
    } catch (x) { parts = []; }
    return { id:panel.id, title:_str(panel.title), parts, from:panel.from===undefined ? null : panel.from };
  }
  // The search: folded, with the minus folded. A panel title that matches keeps the whole panel; else a part
  // title, lead, column heading or footnote that matches keeps the whole part; else the rows and items that match.
  function _refFilter(panel, q){
    const has = s => _refFold(s).includes(q);
    if (has(panel.title)) return panel;
    const parts = [];
    for (const p of panel.parts){
      if (has(p.title) || has(p.text) || has(p.footText) || p.columns.some(has)){ parts.push(p); continue; }
      const rows = p.rows.filter(r=>r.some(has)), items = p.items.filter(i=>has(i.term) || has(i.text) || i.more.some(has));
      if (rows.length || items.length) parts.push(Object.assign({}, p, { rows, items, footText:rows.length ? p.footText : "" }));
    }
    return Object.assign({}, panel, { parts });
  }
  function gmReference(packs, f){
    const q = _refFold(_isObj(f) ? f.q : ""), panels = [];
    const data = _isObj(D().gmReference) && Array.isArray(D().gmReference.panels) ? D().gmReference.panels : [];
    for (const raw of data){
      const panel = _refResolve(raw, packs); if (!panel) continue;
      if (!q){ if (panel.parts.length || panel.from==="packs") panels.push(panel); continue; }
      const kept = _refFilter(panel, q);
      if (kept.parts.length) panels.push(kept);
    }
    return panels.map(p=>({ id:p.id, title:p.title, parts:p.parts }));
  }

  // Use (Decision 182): a copy of an entry, first in the cast. Names, not ids,
  // for the origin and roles, since the copy outlives the pack. Never changes
  // with the pack afterwards.
  function _memberFromEntry(t, pack, found, blockSrc){
    const e = found.entry, now = new Date().toISOString();
    const used = new Set(t.cast.map(n=>n.id));
    let block = null;
    try { block = _isObj(blockSrc) ? JSON.parse(JSON.stringify(blockSrc)) : null; } catch (x) {}
    return { id:newCastId(used), name:_str(e.name), flavor:_str(e.flavor), description:_str(e.description),
                origin:found.origin ? _str(found.origin.name) : "", npcRoles:found.npcRoles.map(r=>_str(r.name)).filter(Boolean),
                affiliations:[], enemyRole:found.enemyRole ? _str(found.enemyRole.name) : "", tier:_tier(e.tier),
                motivation:_str(e.motivation), resources:_str(e.resources), line:_str(e.line), ifPushed:_str(e.ifPushed),
                gmNote:_str(e.gmNote), status:"alive", block:_block(block),
                from:{ kind:"entry", pack:pack.meta.id, id:e.id, name:_str(e.name) }, ally:false, wounds:null, created:now, updated:now };
  }
  function castFromEntry(t, pack, id){
    const found = _isObj(pack) && _isObj(pack.meta) ? packEntry([pack], pack.meta.id, id) : null;
    if (!found) return { ok:false, why:"No such entry." };
    const n = _memberFromEntry(t, pack, found, found.entry.block);
    t.cast.unshift(n);
    _tableStamp(t);
    return { ok:true, id:n.id };
  }
  // Where a copy came from, and whether it can still be opened. Never throws.
  function entryLink(packs, from){
    const f = _castFrom(from);
    if (!f) return { name:"", packId:null, id:null, here:false };
    const found = packEntry(packs, f.pack, f.id);
    return { name:_str(f.name).trim() || (found ? _str(found.entry.name) : ""), packId:f.pack, id:f.id, here:!!found };
  }

  // ── Encounters (Decisions 188–190) ──────────────────────────────────────
  // A table keeps its encounters: who is in one, whose turn it is, and what is
  // still on them. An encounter has no type (188). A row stores damage taken and
  // its Conditions; HP left, Health Levels and Pain are derived on every read
  // (constraint 7). Nothing here writes to a pack or a character, and nothing
  // rolls; an encounter writes to the cast only when it ends (Decision 193). The rules it applies are the sheet's, read from the data:
  // conditionKey and addCondition for the Conditions, the Health and Pain
  // bands for the figures, resolveReset's `ongoing` for Reset (Decisions 95,
  // 96, 100).
  const ENCOUNTER_STATUSES = ["planned","running","ended"];
  const ROW_KINDS = ["pc","cast","entry"];
  const _rounds = _tier;   // a whole number of 1 or more, else "until it's dealt with"
  const _encList = t => Array.isArray(t && t.encounters) ? t.encounters.filter(_isObj) : [];
  const _rowList = e => Array.isArray(e && e.rows) ? e.rows.filter(_isObj) : [];
  function newEncounterId(used){
    let id;
    do id = `EN-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  function newRowId(used){
    let id;
    do id = `R-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  // Sides (Decision 210). The crew is always first and keeps the id "crew"; the others are SD- ids.
  const SIDE_ID_RE = /^SD-[0-9A-HJKMNP-TV-Z]{8}$/;
  const MAX_SIDES = 6;
  function newSideId(used){
    let id;
    do id = `SD-${randomChars(8)}`; while (used.has(id));
    return id;
  }
  // The other side a new or old encounter starts with is named from the encounter's own id, so
  // opening the same old table twice gives the same file.
  const _firstOtherId = e => _isObj(e) && typeof e.id==="string" && ENCOUNTER_ID_RE.test(e.id) ? `SD-${e.id.slice(3)}` : newSideId(new Set());
  // An encounter's sides, coerced: the crew first, then at most five others, each once; one other at least.
  // `mint` makes the id of an other side that has to be added.
  function _coerceSides(raw, mint){
    // The crew's entry in a file is rebuilt, but its roll (Decision 261) is read first.
    const list = Array.isArray(raw) ? raw : [], crew = list.find(s=>_isObj(s) && s.id==="crew");
    const out = [{ id:"crew", name:"", roll:crew ? _int(crew.roll) : null }], seen = new Set(["crew"]);
    for (const s of list){
      if (out.length >= MAX_SIDES) break;
      if (!_isObj(s) || typeof s.id!=="string" || !SIDE_ID_RE.test(s.id) || seen.has(s.id)) continue;
      seen.add(s.id);
      out.push({ id:s.id, name:_str(s.name), roll:_int(s.roll) });
    }
    if (out.length===1) out.push({ id:mint(seen), name:"", roll:null });
    return out;
  }
  const _sideList = e => _coerceSides(e && e.sides, ()=>"SD-00000000");
  const _otherSide = e => _sideList(e)[1].id;
  // A row's side, read: its own when that is one of the encounter's, else by its kind.
  function _rowSide(e, sides, r){
    if (typeof r.side==="string" && sides.some(s=>s.id===r.side)) return r.side;
    return r.kind==="pc" ? "crew" : sides[1].id;
  }
  // A side's name as the screen shows it; a blank one reads by its place (SQ11).
  function sideTitle(e, id){
    const sides = _sideList(e), i = sides.findIndex(s=>s.id===id);
    if (i < 0) return "";
    if (i===0) return "The crew";
    return _str(sides[i].name).trim() || (i===1 ? "The other side" : `Side ${i + 1}`);
  }
  // The plan (Decision 252): the Encounter Design worksheet (2642) as typed text. Its printed lists are the book's words,
  // drawn beside their notes and never stored. The names are the book's; the test reads them from the mirror.
  const ENCOUNTER_OBJECTIVES = [
    { id:"intercept", name:"Intercept / secure an item" },
    { id:"force", name:"Force retreat / surrender / negotiation" },
    { id:"stall", name:"Delay / stall enemy" },
    { id:"intel", name:"Gather intel / leverage / resources" },
    { id:"protect", name:"Protect person / asset" },
    { id:"escape", name:"Create distraction / escape" } ];
  const ENCOUNTER_PROMPTS = {
    exits:["Alarm / disruption forces retreat", "NPC retreats or distracts", "Environmental collapse opens path", "Reinforcements shift stakes"],
    questions:["What does each NPC / obstacle want this round?", "How does the environment react to PC choices?", "Is there tension, risk, consequence every round?"],
    stalls:["Reinforcements arrive", "Environmental hazard escalates", "NPC shifts goal or offers deal", "Clock tightens", "Hidden clue or opportunity surfaces"] };
  const DESIGN_LABELS = [["hook","Hook"], ["stakes","Stakes"], ["objectives","Player objectives"], ["terrain","Terrain"], ["hazards","Hazards"], ["city","NYTE City"],
    ["beyondNotes","Objectives notes"], ["escalations","Escalations"], ["failure","Failure"], ["success","Success"], ["escapes","Escape options"],
    ["failsafe","Fail-safe"], ["threads","Threads"], ["milestones","Milestones"], ["pivot","Quick pivot"], ["stalls","Momentum notes"]];
  const ADVERSARY_LABELS = [["who","Adversary"], ["goals","Goals"], ["tactics","Tactics"], ["leverage","Leverage"]];
  const DESIGN_TEXT = DESIGN_LABELS.map(x=>x[0]);
  // A plan read: fresh, known keys only. Total.
  function _designRead(d){
    d = _isObj(d) ? d : {};
    const o = {};
    for (const k of DESIGN_TEXT) o[k] = _str(d[k]);
    o.adversaries = (Array.isArray(d.adversaries) ? d.adversaries : []).filter(_isObj).map(a=>({ who:_str(a.who), goals:_str(a.goals), tactics:_str(a.tactics), leverage:_str(a.leverage) }));
    o.beyond = ENCOUNTER_OBJECTIVES.map(x=>x.id).filter(id=>Array.isArray(d.beyond) && d.beyond.includes(id));
    return o;
  }
  // The gate: the plan coerced in place, so an unknown key rides along at both levels. A row with all four blank is kept (it's being typed).
  function _design(d){
    d = _isObj(d) ? d : {};
    const o = _designRead(d);
    for (const k of DESIGN_TEXT) d[k] = o[k];
    d.beyond = o.beyond;
    d.adversaries = (Array.isArray(d.adversaries) ? d.adversaries : []).filter(_isObj);
    for (const a of d.adversaries) for (const [k] of ADVERSARY_LABELS) a[k] = _str(a[k]);
    return d;
  }
  // A row's Conditions, coerced: the character's entry shape plus a source and rounds.
  // One entry per conditionKey, the first kept.
  function _rowConditions(list){
    const out = [], seen = new Set();
    for (const e of (Array.isArray(list) ? list : [])){
      if (!_isObj(e) || typeof e.id!=="string") continue;
      const def = conditionById(e.id);
      if (!def) continue;
      const c = { id:def.id };
      if (def.location){
        if (typeof e.location==="string" && locationById(e.location)) c.location = e.location;
        else continue;
      }
      if (def.counter){
        const m = _int(e.marks);
        c.marks = Math.max(0, Math.min(def.counter.max||0, m===null ? 0 : m));
      }
      if (typeof e.note==="string" && e.note) c.note = e.note;
      c.source = _str(e.source);
      c.rounds = _rounds(e.rounds);
      const key = conditionKey(c);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(c);
    }
    return out;
  }
  // One row, coerced in place (Decision 188). `used` holds the row ids taken in this encounter.
  function _encRow(r, used){
    r.kind = ROW_KINDS.includes(r.kind) ? r.kind : "pc";
    if (!(typeof r.id==="string" && ROW_ID_RE.test(r.id)) || used.has(r.id)) r.id = newRowId(used);
    used.add(r.id);
    r.name = _str(r.name);
    const link = _castLinks([r.cast])[0];
    r.cast = r.kind==="cast" && link ? link : null;
    r.from = r.kind==="entry" ? _castFrom(r.from) : null;
    r.block = r.kind==="entry" ? _block(r.block) : null;
    // Schema 0.7 (Decision 193): the member an entry row was kept as. A link, with the name it had.
    const kept = _castLinks([r.kept])[0];
    r.kept = r.kind==="entry" && kept ? kept : null;
    // Hit at all, by the armor or the body: whoever was rolls for wear after the fight (0530). Never cleared by Heal.
    r.struck = r.struck===true;
    r.order = _int(r.order);
    r.last = r.last===true;
    r.out = r.out===true;
    const d = _int(r.damage);
    r.damage = d!==null && d > 0 ? d : 0;
    const pc = r.kind==="pc";
    r.hp = pc ? _tier(r.hp) : null;
    r.levels = pc ? _tier(r.levels) : null;
    r.awareness = pc ? _int(r.awareness) : null;
    r.conditions = _rowConditions(r.conditions);
    // Schema 0.6 (Decision 191). The readers cap these (hlState, armorPiece), so no cap here.
    const wholeOrZero = v => { const n = _int(v); return n!==null && n > 0 ? n : 0; };
    r.massive = wholeOrZero(r.massive);
    // A PC row's wear is its own when its name answers to a seat (Decision 257), so every kind is checked the same.
    r.armorLoss = wholeOrZero(r.armorLoss);
    r.scrapped = r.scrapped===true;
    // The piece the wear belongs to, so a block edited to another piece doesn't inherit it. `written-in` is a custom piece.
    r.armorId = typeof r.armorId==="string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(r.armorId) ? r.armorId : null;
  }
  // The gate for t.encounters: called by migrateTable on every load.
  function _encounters(c, seedRolls){
    const used = new Set();
    c.encounters = (Array.isArray(c.encounters) ? c.encounters : []).filter(_isObj);
    for (const e of c.encounters){
      if (!(typeof e.id==="string" && ENCOUNTER_ID_RE.test(e.id)) || used.has(e.id)) e.id = newEncounterId(used);
      used.add(e.id);
      e.name = _str(e.name);
      if (!ENCOUNTER_STATUSES.includes(e.status)) e.status = "planned";
      const round = _int(e.round);
      e.round = round!==null && round > 0 ? round : 0;
      const usedRows = new Set();
      e.rows = (Array.isArray(e.rows) ? e.rows : []).filter(_isObj);
      for (const r of e.rows) _encRow(r, usedRows);
      // Schema 0.11 (Decision 210): how it runs, its sides, and the side each row is on.
      e.by = e.by==="wave" ? "wave" : "person";
      e.sides = _coerceSides(e.sides, ()=>_firstOtherId(e));
      for (const r of e.rows) r.side = _rowSide(e, e.sides, r);
      // Schema 0.17 (Decisions 252, 253): the plan, and an opening by one of the sides.
      e.design = _design(e.design);
      const op = e.opening;
      e.opening = _isObj(op) && (op.kind==="surprise" || op.kind==="ambush") && typeof op.side==="string" && e.sides.some(s=>s.id===op.side)
        ? { kind:op.kind, side:op.side } : null;
      // A member is in an encounter once: a second row for one becomes a PC row with its name.
      const inIt = new Set();
      for (const r of e.rows) if (r.kind==="cast" && r.cast){
        if (inIt.has(r.cast.id)){ r.kind = "pc"; r.name = r.name.trim() ? r.name : _str(r.cast.name); r.cast = null; }
        else inIt.add(r.cast.id);
      }
      e.created = _isoOrNull(e.created);
      e.updated = _isoOrNull(e.updated);
    }
    // One running at most: the newest keeps going, the rest are ended, none dropped.
    const running = c.encounters.filter(e=>e.status==="running");
    if (running.length > 1){
      const when = e => { const n = Date.parse(e.updated); return Number.isFinite(n) ? n : -Infinity; };
      let keep = running[0];
      for (const e of running) if (when(e) > when(keep)) keep = e;
      for (const e of running) if (e!==keep) e.status = "ended";
    }
    for (const e of c.encounters){
      const live = e.status==="running";
      e.turn = live && typeof e.turn==="string" && e.rows.some(r=>r.id===e.turn) ? e.turn : null;
      // Who has acted this round: only while running, existing rows, each once.
      for (const r of e.rows) r.delay = live && _isObj(r.delay) ? { until:_str(r.delay.until) } : null;
      e.acted = live ? [...new Set((Array.isArray(e.acted) ? e.acted : []).filter(id=>typeof id==="string" && e.rows.some(r=>r.id===id)))] : [];
      if (live && e.round < 1) e.round = 1;
      // Schema 0.19 (Decision 261): a wave fight not ended takes each side's best as 210 read it, from the gated rows.
      if (seedRolls && e.by==="wave" && e.status!=="ended"){
        const acted = new Set(e.acted);
        for (const s of e.sides){
          s.roll = null;
          for (const r of e.rows) if (r.side===s.id && (!(r.out || r.last) || acted.has(r.id)) && r.order!==null && (s.roll===null || r.order > s.roll)) s.roll = r.order;
        }
      }
    }
  }

  // A name the GM left blank reads as the day it was made.
  function encounterTitle(e){
    const n = _str(e && e.name).trim();
    if (n) return n;
    // The local day, as the sheet's own are (Decision 336): the UTC slice read "tomorrow" on an American evening.
    const day = _localDay(e && e.created);
    return day ? `Encounter ${day}` : "Encounter";
  }
  const _enc = (t, id) => _encList(t).find(e=>e.id===id) || null;
  // The encounter to write to: it exists and hasn't ended.
  function _live(t, encId){
    const e = _enc(t, encId);
    if (!e) return { why:"No such encounter." };
    if (e.status==="ended") return { why:`${encounterTitle(e)} has ended.` };
    return { e };
  }
  function _liveRow(t, encId, rowId){
    const l = _live(t, encId);
    if (l.why) return l;
    const r = _rowList(l.e).find(x=>x.id===rowId);
    return r ? { e:l.e, r } : { why:"No such row." };
  }
  function runningEncounter(t){ return _encList(t).find(e=>e.status==="running") || null; }

  function addEncounter(t, f){
    if (!Array.isArray(t.encounters)) t.encounters = [];
    const now = new Date().toISOString();
    const used = new Set(t.encounters.map(e=>e && e.id));
    const e = { id:newEncounterId(used), name:_str((f||{}).name).trim(), status:"planned", round:0, turn:null, acted:[], rows:[], created:now, updated:now };
    e.design = _design({}); e.opening = null;
    e.by = "person"; e.sides = [{ id:"crew", name:"", roll:null }, { id:_firstOtherId(e), name:"", roll:null }];
    t.encounters.unshift(e);
    _tableStamp(t);
    return { ok:true, id:e.id };
  }
  function editEncounter(t, id, f){
    const l = _live(t, id);
    if (l.why) return { ok:false, why:l.why };
    // A refused press writes nothing, the stamp included.
    if (_isObj(f) && "by" in f && f.by!=="person" && f.by!=="wave") return { ok:false, why:"Choose one at a time or Wave Initiative." };
    if (_isObj(f) && "design" in f && !_isObj(f.design)) return { ok:false, why:"That isn't a plan." };
    if (_isObj(f) && "name" in f) l.e.name = _str(f.name);
    // The plan is written whole and typed by the gate (252).
    if (_isObj(f) && "design" in f) l.e.design = _design(Object.assign({}, f.design));
    // The turn, who has acted and the round are never touched: the turn follows who has acted (189, 210).
    if (_isObj(f) && "by" in f) l.e.by = f.by;
    _tableStamp(t, l.e);
    return { ok:true };
  }
  // Sides (Decision 210). Every writer refuses before it writes.
  function addSide(t, encId, f){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const sides = _sideList(l.e);
    if (sides.length >= MAX_SIDES) return { ok:false, why:"Six sides at most." };
    const id = newSideId(new Set(sides.map(s=>s.id)));
    l.e.sides = sides.concat([{ id, name:_str((f||{}).name).trim(), roll:null }]);
    _tableStamp(t, l.e);
    return { ok:true, id };
  }
  function renameSide(t, encId, sideId, name){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    if (sideId==="crew") return { ok:false, why:"The crew keeps its name." };
    const sides = _sideList(l.e), s = sides.find(x=>x.id===sideId);
    if (!s) return { ok:false, why:"No such side." };
    s.name = _str(name);
    l.e.sides = sides;
    _tableStamp(t, l.e);
    return { ok:true };
  }
  // Its rows move to the first other side left (SQ9).
  function removeSide(t, encId, sideId){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    if (sideId==="crew") return { ok:false, why:"The crew stays." };
    const sides = _sideList(l.e);
    if (!sides.some(s=>s.id===sideId)) return { ok:false, why:"No such side." };
    if (sides.length < 3) return { ok:false, why:"A fight needs another side." };
    const left = sides.filter(s=>s.id!==sideId), to = left[1].id;
    let moved = 0;
    for (const r of _rowList(l.e)) if (_rowSide(l.e, sides, r)===sideId){ r.side = to; moved++; }
    l.e.sides = left;
    if (_isObj(l.e.opening) && l.e.opening.side===sideId) l.e.opening = null;
    _tableStamp(t, l.e);
    return { ok:true, moved };
  }
  // The one writer that works on an ended encounter: Delete.
  function removeEncounter(t, id){
    const i = Array.isArray(t && t.encounters) ? t.encounters.findIndex(e=>_isObj(e) && e.id===id) : -1;
    if (i < 0) return { ok:false, why:"No such encounter." };
    // A fight's line keeps its name under the link, as a removed member's does (Decisions 178, 241).
    const name = encounterTitle(t.encounters[i]);
    for (const x of _interactions(t)) if (_isObj(x.encounter) && x.encounter.id===id) x.encounter.name = name;
    t.encounters.splice(i, 1);
    // Its clocks go with it (252); one undo restores both.
    if (Array.isArray(t.clocks)) t.clocks = t.clocks.filter(c=>!(_isObj(c) && _isObj(c.on) && c.on.kind==="encounter" && c.on.id===id));
    _tableStamp(t);
    return { ok:true };
  }

  // The order shown (Decisions 189, 210, 261). One at a time: Combat Sense highest first, a row with no
  // result after those that have one in the order added, and Goes last after everyone by the same rule.
  // Wave Initiative: the sides go first, the side with the highest roll first (a side with none after
  // those that have one, in list order), and within a side the rows go in the order added, Goes last at the
  // end; a row's own result isn't read. Ties are shown, never broken: between rows one at a time, between
  // sides' rolls in waves. A stable sort keeps the order added.
  function _encOrder(e){
    if (!_isObj(e)) return { rows:[], tied:()=>false, sides:[] };
    const rows = _rowList(e), wave = e.by==="wave", sides = _sideList(e);
    const of = new Map();
    for (const r of rows) of.set(r, _rowSide(e, sides, r));
    const info = sides.map((s, i)=>({ id:s.id, i, roll:s.roll }));
    const placed = wave ? info.slice().sort((a, b)=>(a.roll===null) - (b.roll===null) || (a.roll!==null ? b.roll - a.roll : 0) || a.i - b.i) : info;
    const place = new Map(placed.map((s, p)=>[s.id, p]));
    const key = wave ? r => [place.get(of.get(r)), r.last ? 1 : 0, 0, 0]
                     : r => [0, r.last ? 1 : 0, r.order===null ? 1 : 0, r.order===null ? 0 : -r.order];
    const sorted = rows.map((r, i)=>({ r, i })).sort((a, b)=>{
      const x = key(a.r), y = key(b.r);
      for (let k = 0; k < 4; k++) if (x[k]!==y[k]) return x[k] - y[k];
      return a.i - b.i;
    }).map(o=>o.r);
    const count = new Map();
    for (const r of rows) if (!r.last && r.order!==null) count.set(r.order, (count.get(r.order)||0) + 1);
    const rolls = new Map();
    for (const s of info) if (s.roll!==null) rolls.set(s.roll, (rolls.get(s.roll)||0) + 1);
    const open = _sideRollOpen(e);
    return { rows:sorted,
             tied:r => !wave && !r.last && r.order!==null && count.get(r.order) > 1,
             sides:placed.map(s=>({ id:s.id, title:sideTitle(e, s.id), roll:s.roll, tied:wave && s.roll!==null && rolls.get(s.roll) > 1, open,
                                    rowIds:sorted.filter(r=>of.get(r)===s.id).map(r=>r.id) })) };
  }
  // Whether a side's roll can change now (Decision 261): not once the encounter has ended, and not mid-round.
  // The view's `open` and setSideRoll's refusal both read this, so the rule is written once.
  const _sideRollOpen = e => e.status!=="ended" && !(e.status==="running" && e.turn!==null && e.turn!==undefined && _actedIds(e).length > 0);
  // A side's Combat Sense roll in waves (Decision 261): a whole number, or none. Before anyone has acted, the turn
  // stays where the GM tapped it while its row is on the side that now goes first, and is re-picked otherwise,
  // so the first row really is on the side that goes first, as setOpening does.
  function setSideRoll(t, encId, sideId, n){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const sides = _sideList(l.e), s = sides.find(x=>x.id===sideId);
    if (!s) return { ok:false, why:"No such side." };
    if (!_sideRollOpen(l.e)) return { ok:false, why:"Someone has acted. Roll again at the Reset." };
    s.roll = typeof n==="number" || typeof n==="string" ? _int(n) : null;
    l.e.sides = sides;
    if (l.e.status==="running" && l.e.turn!==null){
      const next = _pick(l.e), cur = _rowList(l.e).find(r=>r.id===l.e.turn);
      if (next && !(cur && _rowSide(l.e, sides, cur)===_rowSide(l.e, sides, next))) l.e.turn = next.id;
    }
    _tableStamp(t, l.e);
    return { ok:true };
  }

  function addParticipant(t, encId, f){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    f = _isObj(f) ? f : {};
    const used = new Set(_rowList(l.e).map(r=>r.id)), row = { id:newRowId(used), kind:"pc", name:"", cast:null, from:null, block:null, kept:null, struck:false,
      order:null, last:false, out:false, damage:0, massive:0, armorLoss:0, scrapped:false, armorId:null, hp:null, levels:null, awareness:null, conditions:[], side:"crew", delay:null };
    if (f.kind==="cast"){
      const m = (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && n.id===f.id);
      if (!m) return { ok:false, why:"No such cast member." };
      if (_rowList(l.e).some(r=>r.kind==="cast" && _isObj(r.cast) && r.cast.id===m.id)) return { ok:false, why:"Already in." };
      const name = _str(m.name).trim() || "Unnamed";
      row.kind = "cast"; row.name = name; row.cast = { kind:"cast", id:m.id, name };
      if (m.ally!==true) row.side = _otherSide(l.e);
      if (l.e.status==="running") _castStart(t, row);
    } else {
      const name = _str(f.name).trim();
      if (!name) return { ok:false, why:"Name them first." };
      const seat = seatFor(t, name);
      if (seat && _rowList(l.e).some(r=>r.kind==="pc" && seatFor(t, r.name)===seat)) return { ok:false, why:"Already in." };
      row.name = name;
      _claimStart(t, row);
    }
    l.e.rows.push(row);
    _tableStamp(t, l.e);
    return { ok:true, id:row.id };
  }
  // The first of "X", "X 2", "X 3"… that no row in the encounter has.
  function _numbered(e, base){
    const taken = new Set(_rowList(e).map(r=>r.name));
    let name = base;
    for (let n = 2; taken.has(name); n++) name = `${base} ${n}`;
    return name;
  }
  // An entry row is its own copy of the entry's block (Decision 188), as castFromEntry's is,
  // so two copies never share one and the pack is never touched.
  function _entryRow(e, pack, entry){
    let block = null;
    try { block = _isObj(entry.block) ? JSON.parse(JSON.stringify(entry.block)) : null; } catch (x) {}
    const used = new Set(_rowList(e).map(r=>r.id)), base = _str(entry.name).trim() || "Unnamed";
    return { id:newRowId(used), kind:"entry", name:_numbered(e, base), cast:null,
             from:{ kind:"entry", pack:pack.meta.id, id:entry.id, name:_str(entry.name) }, block:_block(block), kept:null, struck:false,
             order:null, last:false, out:false, damage:0, massive:0, armorLoss:0, scrapped:false, armorId:null, hp:null, levels:null, awareness:null, conditions:[], side:_otherSide(e), delay:null };
  }
  function participantFromEntry(t, encId, pack, entryId){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const found = _isObj(pack) && _isObj(pack.meta) ? packEntry([pack], pack.meta.id, entryId) : null;
    if (!found) return { ok:false, why:"No such entry." };
    const row = _entryRow(l.e, pack, found.entry);
    l.e.rows.push(row);
    _tableStamp(t, l.e);
    return { ok:true, id:row.id };
  }
  function participantsFromGroup(t, encId, pack, groupId){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const hit = _isObj(pack) && _isObj(pack.meta) ? packGroups([pack], {}).find(x=>x.group.id===groupId) : null;
    if (!hit) return { ok:false, why:"No such group." };
    if (!hit.members.length) return { ok:false, why:"Nobody in that group can be found." };
    const ids = [];
    for (const m of hit.members) for (let i = 0; i < m.count; i++){
      const row = _entryRow(l.e, pack, m.entry);
      l.e.rows.push(row);
      ids.push(row.id);
    }
    _tableStamp(t, l.e);
    return { ok:true, ids };
  }
  // Which encounter an Add to button means (Decision 211): the one open on the tab if it hasn't
  // ended, else the running one, else the newest planned (by created, ties to the earlier in the list).
  // Read-only and total; the button's label is computed from it on every draw, never stored.
  function encounterFor(t, openId){
    const list = _encList(t), open = typeof openId==="string" ? list.find(e=>e.id===openId) : null;
    if (open && open.status!=="ended") return open;
    const running = list.find(e=>e.status==="running");
    if (running) return running;
    let best = null;
    for (const e of list){
      if (e.status!=="planned") continue;
      if (!best || _str(e.created) > _str(best.created)) best = e;
    }
    return best;
  }
  // The one writer behind every Add to (Decision 211). Resolves what's being added, then finds the
  // encounter or makes one, then adds through the existing writers. A refusal writes nothing, the
  // new encounter and the stamp included.
  function addToEncounter(t, openId, src, packs){
    if (!_isObj(t) || !_isObj(t.meta)) return { ok:false, why:"Nothing to add." };
    src = _isObj(src) ? src : {};
    let pack = null, hit = null;
    const target = encounterFor(t, openId);
    if (src.kind==="cast"){
      const m = (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && n.id===src.id);
      if (!m) return { ok:false, why:"No such cast member." };
      if (target && _rowList(target).some(r=>r.kind==="cast" && _isObj(r.cast) && r.cast.id===m.id)) return { ok:false, why:"Already in." };
    } else if (src.kind==="entry"){
      hit = packEntry(packs, src.pack, src.id);
      if (!hit) return { ok:false, why:"No such entry." };
      pack = hit.pack;
    } else if (src.kind==="group"){
      const g = packGroups(packs, {}).find(x=>x.pack.meta.id===src.pack && x.group.id===src.id);
      if (!g) return { ok:false, why:"No such group." };
      if (!g.members.length) return { ok:false, why:"Nobody in that group can be found." };
      pack = g.pack;
    } else return { ok:false, why:"Nothing to add." };
    let encId = target ? target.id : null, made = false;
    if (!encId){ encId = addEncounter(t, {}).id; made = true; }
    const r = src.kind==="cast" ? addParticipant(t, encId, { kind:"cast", id:src.id })
            : src.kind==="entry" ? participantFromEntry(t, encId, pack, src.id)
            : participantsFromGroup(t, encId, pack, src.id);
    if (!r.ok) return r;
    return { ok:true, encId, ids:r.ids || [r.id], made };
  }
  function editParticipant(t, encId, rowId, f){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const r = l.r;
    // A refused press writes nothing, the stamp included.
    if (_isObj(f) && "side" in f && !_sideList(l.e).some(s=>s.id===f.side)) return { ok:false, why:"No such side." };
    if (_isObj(f)){
      if ("side" in f) r.side = f.side;
      if ("name" in f){ const was = _rowSeat(t, r); r.name = _str(f.name); _claimStart(t, r, was); }
      if ("order" in f) r.order = _int(f.order);
      if ("last" in f) r.last = f.last===true;
      if ("out" in f) r.out = f.out===true;
      if (r.kind==="pc"){
        if ("hp" in f) r.hp = _tier(f.hp);
        if ("levels" in f) r.levels = _tier(f.levels);
        if ("awareness" in f) r.awareness = _int(f.awareness);
      }
    }
    _tableStamp(t, l.e);
    return { ok:true };
  }
  // The next to act: the first row in the order shown that is neither out nor has acted this round.
  // The turn follows who has acted, not a place in the sort, so a result changed mid-round
  // can neither skip a row nor let one act twice (Decision 189).
  const _actedIds = e => Array.isArray(e.acted) ? e.acted : [];
  // Round 1 under an Ambush (253): the defenders have no turn. The rule lives here, so Start, Next, a removal and
  // Reset all follow it. A planned encounter (round 0) is the round it will start in.
  function _ambushed(e, r){
    return _isObj(e.opening) && e.opening.kind==="ambush" && (_int(e.round) || 0) <= 1 && _rowSide(e, _sideList(e), r)!==e.opening.side;
  }
  function _pick(e){
    return _encOrder(e).rows.find(r=>!r.out && !_actedIds(e).includes(r.id) && !_ambushed(e, r)) || null;
  }
  function removeParticipant(t, encId, rowId){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const e = l.e;
    e.rows.splice(e.rows.indexOf(l.r), 1);
    e.acted = _actedIds(e).filter(id=>id!==rowId);
    if (e.turn===rowId){ const n = _pick(e); e.turn = n ? n.id : null; }
    _tableStamp(t, e);
    return { ok:true };
  }
  // HP straight onto a row: no armor, no Shock (Decision 189). A negative number
  // heals, from 0 HP like the sheet (Decision 220): damage past zero is wiped to
  // the row's capacity first. No gritty option for rows.
  function participantDamage(t, encId, rowId, n){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const v = typeof n==="number" || typeof n==="string" ? _int(n) : null;
    if (v===null) return { ok:false, why:"Enter a whole number." };
    if (v < 0){
      const cap = _rowCapacity(t, l.r);
      if (cap!==null) l.r.damage = Math.min(nonNegInt(l.r.damage), cap);
    }
    l.r.damage = Math.max(0, l.r.damage + v);
    if (v > 0) l.r.struck = true;
    _tableStamp(t, l.e);
    return { ok:true };
  }
  // The sheet's Conditions rule, run on the row's list: addCondition's refusals, word for word.
  const _condShim = r => ({ trackers:{ conditions:r.conditions } });
  function participantAddCondition(t, encId, rowId, entry){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const res = addCondition(_condShim(l.r), entry);
    if (!res.ok) return res;
    const c = l.r.conditions[l.r.conditions.length - 1];
    c.source = _str(entry.source).trim();
    c.rounds = _rounds(entry.rounds);
    _tableStamp(t, l.e);
    return { ok:true };
  }
  function participantRemoveCondition(t, encId, rowId, index){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const res = removeCondition(_condShim(l.r), index);
    if (res.ok) _tableStamp(t, l.e);
    return res;
  }
  function participantConditionMarks(t, encId, rowId, index, marks){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const res = setConditionMarks(_condShim(l.r), index, marks);
    if (res.ok) _tableStamp(t, l.e);
    return res;
  }

  function startEncounter(t, encId){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const e = l.e;
    if (e.status!=="planned") return { ok:false, why:`${encounterTitle(e)} is already running.` };
    const other = runningEncounter(t);
    if (other) return { ok:false, why:`${encounterTitle(other)} is still running. End it first.` };
    const first = _pick(Object.assign({}, e, { acted:[] }));
    if (!first && e.opening && _pick(Object.assign({}, e, { acted:[], opening:null }))) return { ok:false, why:`${sideTitle(e, e.opening.side)} has nobody who can act.` };
    if (!first) return { ok:false, why:"Add someone to the encounter first." };
    e.status = "running"; e.round = 1; e.turn = first.id; e.acted = [];
    for (const r of _rowList(e)) _castStart(t, r);
    _tableStamp(t, e);
    return { ok:true };
  }
  function nextTurn(t, encId){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const e = l.e;
    if (e.status!=="running") return { ok:false, why:`${encounterTitle(e)} isn't running.` };
    if (e.turn===null) return { ok:false, why:"Finish the round first." };
    if (!_actedIds(e).includes(e.turn)) e.acted = [..._actedIds(e), e.turn];
    const n = _pick(e);
    e.turn = n ? n.id : null;
    _tableStamp(t, e);
    return n ? { ok:true } : { ok:true, reset:true };
  }
  function setTurn(t, encId, rowId){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    if (l.e.status!=="running") return { ok:false, why:`${encounterTitle(l.e)} isn't running.` };
    if (l.e.turn===null) return { ok:false, why:"Finish the round first." };
    if (l.r.out) return { ok:false, why:`${l.r.name.trim() || "They"} are out of it.` };
    if (_ambushed(l.e, l.r)) return { ok:false, why:`${l.r.name.trim() || "They"} ${l.r.name.trim() ? "is" : "are"} ambushed this round.` };
    l.e.turn = l.r.id;
    // Taking the turn is acting: a delay it carried is over, as Act now ends it.
    l.r.delay = null;
    _tableStamp(t, l.e);
    return { ok:true };
  }

  // The opening (Decision 253): none, or a Surprise or an Ambush by one of the sides. Set while planned, or in round 1
  // before anyone has acted; fixed after. Nothing is rolled: the table rolls the Opposed Check (0530).
  function setOpening(t, encId, f){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const e = l.e;
    if (e.status==="running" && (_int(e.round) || 0) > 1 || _actedIds(e).length) return { ok:false, why:"The fight has already opened." };
    let next = null;
    if (f!==null && f!==undefined){
      if (!_isObj(f) || (f.kind!=="surprise" && f.kind!=="ambush")) return { ok:false, why:"Choose Surprise or Ambush." };
      if (typeof f.side!=="string" || !_sideList(e).some(s=>s.id===f.side)) return { ok:false, why:"No such side." };
      next = { kind:f.kind, side:f.side };
    }
    const was = e.opening;
    e.opening = next;
    // An Ambush whose attackers can't act would leave nobody to take the turn: write nothing.
    if (e.status==="running" && next && next.kind==="ambush" && !_pick(Object.assign({}, e, { acted:[] }))){
      e.opening = was;
      return { ok:false, why:`${sideTitle(e, next.side)} has nobody who can act.` };
    }
    // Nobody has acted, so the turn is the first who can act under the new opening.
    const turn = e.status==="running" ? _rowList(e).find(r=>r.id===e.turn) : null;
    if (turn){ const n = _pick(e); if (n) e.turn = n.id; }
    _tableStamp(t, e);
    return { ok:true };
  }
  // Delay (253): on its own turn a row waits for a typed trigger. It has acted, so Next goes on without it;
  // Act now gives it the turn back any time that round; Reset lists one that never came.
  function delayTurn(t, encId, rowId, until){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    if (l.e.status!=="running") return { ok:false, why:`${encounterTitle(l.e)} isn't running.` };
    if (l.e.turn===null) return { ok:false, why:"Finish the round first." };
    if (l.e.turn!==l.r.id) return { ok:false, why:`It isn't ${l.r.name.trim() || "their"}${l.r.name.trim() ? "'s" : ""} turn.` };
    l.r.delay = { until:_str(until).trim() };
    return nextTurn(t, encId);
  }
  function actNow(t, encId, rowId){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    if (l.e.status!=="running") return { ok:false, why:`${encounterTitle(l.e)} isn't running.` };
    if (l.e.turn===null) return { ok:false, why:"The round is over." };
    if (!_isObj(l.r.delay)) return { ok:false, why:`${l.r.name.trim() || "They"} ${l.r.name.trim() ? "isn't" : "aren't"} waiting.` };
    if (l.r.out) return { ok:false, why:`${l.r.name.trim() || "They"} are out of it.` };
    l.r.delay = null;
    l.e.turn = l.r.id;
    _tableStamp(t, l.e);
    return { ok:true };
  }

  // Reset, row by row (Decision 189), with resolveReset's rule read from the same data:
  // `ongoing` ticks (a number entered for a source), the Conditions whose rounds run out
  // now, every other Condition's recovery as the save to call, and Dying's check by name.
  // `input`: { sources: { [row id]: { [condition index]: hp } } }. Pure.
  function resolveEncounterReset(t, encId, input){
    const e = _enc(t, encId);
    if (!e) return { ok:false, why:"No such encounter." };
    if (e.status!=="running") return { ok:false, why:`${encounterTitle(e)} isn't running.` };
    const W = (D().damageRules||{}).whileDying || {};
    const src = _isObj(input) && _isObj(input.sources) ? input.sources : {};
    const rows = [];
    let missing = null;   // the first tick with no number: the rows are still all drawn, so the screen can ask
    for (const r of _encOrder(e).rows){
      const mine = _isObj(src[r.id]) ? src[r.id] : {};
      const ticks = [], expiring = [], recovery = [];
      let hasDying = false, dyingIndex = null;
      r.conditions.forEach((c, index)=>{
        const def = conditionById(c.id);
        if (!def) return;
        const loc = c.location ? locationById(c.location) : null, name = def.name + (loc ? ` (${loc.name})` : "");
        if (W.condition && def.id===W.condition){ hasDying = true; dyingIndex = index; }
        const o = def.ongoing;
        if (o){
          const v = o.source ? mine[index] : o.hp;
          ticks.push({ index, id:def.id, name:def.name, source:!!o.source, hp:v==null || v==="" ? null : nonNegInt(v) });
        }
        if (c.rounds===1) expiring.push({ index, id:def.id, name, source:c.source });
        else if (_str(def.recovery).trim()) recovery.push({ index, id:def.id, name, recovery:def.recovery, source:c.source });
      });
      const gap = ticks.find(x=>x.hp===null);
      if (gap && !missing) missing = { tick:gap, rowName:r.name };
      // As resolveReset has it (Decision 220): while Dying the check is asked every Reset, and each source
      // that ticks is a Death Mark on top. The marks are the GM's to press.
      const dyingMarks = hasDying ? ticks.filter(x=>x.hp > 0).length : 0;
      const dying = hasDying ? _str(W.resetCheck) || null : null;
      const dyingText = dyingMarks ? _str(W.text) : null;
      // Decision 268 (HQ24): a claimed row keeps no Withering (Decision 257), so it can't honour "never Withering" and is healed by nothing here.
      // The line names only what its copy would regenerate on the player's own sheet.
      const stand = r.kind==="pc" ? _seatStandIn(t, r) : null;
      const heals = stand ? roundHeals(stand, { damage: nonNegInt(r.damage) + ticks.reduce((n, x)=>n + (x.hp||0), 0) }).filter(h=>!h.why).map(h=>h.name) : [];
      // Quick Clot likewise ends a Condition on the copy's own sheet, not on the row (Ken, PR 301).
      const enders = stand ? aberrationState(stand).resetEnds : [];
      const ends = [];
      for (const c of r.conditions){ const by = enders.find(x=>x.id===c.id), def = by && conditionById(c.id); if (by && !ends.some(x=>x.id===c.id)) ends.push({ id:c.id, name:def.name, by:by.by }); }
      rows.push({ rowId:r.id, name:r.name, heals, ends, missed:_isObj(r.delay) ? _str(r.delay.until) : null, ticks, expiring, recovery, dying, dyingMarks, dyingText, dyingIndex,
                  total:ticks.reduce((n, x)=>n + (x.hp||0), 0) });
    }
    if (missing) return { ok:false, why:`Enter this round's ${missing.tick.name} damage for ${missing.rowName.trim() || "them"}. Put 0 if it's out.`, rows };
    return { ok:true, round:e.round, rows };
  }
  // The one writer, re-resolving from its inputs like applyReset. `choices`: { keep: [[row id, index]] }.
  function applyEncounterReset(t, encId, input, choices){
    const res = resolveEncounterReset(t, encId, input);
    if (!res.ok) return res;
    const e = _enc(t, encId);
    if (e.turn!==null) return { ok:false, why:"The round isn't over yet." };
    if (!_pick(Object.assign({}, e, { acted:[], round:e.round + 1 }))) return { ok:false, why:"Everyone's out. Bring someone back or end the encounter." };
    const keep = new Set((_isObj(choices) && Array.isArray(choices.keep) ? choices.keep : [])
      .filter(k=>Array.isArray(k) && typeof k[0]==="string").map(k=>`${k[0]}|${k[1]}`));
    for (const out of res.rows){
      const r = _rowList(e).find(x=>x.id===out.rowId);
      r.damage += out.total;
      const gone = [];
      r.conditions.forEach((c, i)=>{
        if (c.rounds===null) return;
        if (c.rounds===1 && !keep.has(`${r.id}|${i}`)) gone.push(i);
        else c.rounds = c.rounds===1 ? 1 : c.rounds - 1;
      });
      for (const i of gone.reverse()) r.conditions.splice(i, 1);
    }
    e.round += 1;
    e.acted = [];
    for (const r of _rowList(e)) r.delay = null;
    const first = _pick(e);
    e.turn = first ? first.id : null;
    _tableStamp(t, e);
    return { ok:true, round:e.round };
  }
  // ── The encounter's end (Decision 193) ──────────────────────────────────
  // The wrap-up reads how each non-PC row ended; endEncounter with a wrap writes
  // it all at once: the end, the kept members, the statuses and the lines, or nothing.
  const _titleCase = k => _str(k).charAt(0).toUpperCase() + _str(k).slice(1);
  function _wearDice(){
    const dice = (D().armorRules||{}).integrityLossByDifficulty || {};
    return Object.keys(dice).map(id=>({ id, name:_titleCase(id), die:dice[id] }));
  }
  // The default text of a fight's line: the figures alone. The fight is the line's link (Decision 241).
  function _endLine(t, e, ended){
    const hl = ended.levels!==null ? `${Math.max(0, ended.levelsLeft)} of ${ended.levels} Health Levels left${ended.down ? ", Down" : ""}` : "";
    const parts = [hl, ended.conditions.join(", ")].filter(Boolean);
    return parts.length ? `${parts.join("; ")}.` : "";
  }
  function encounterWrapUp(t, encId){
    const out = { rows:[], crew:[], dice:_wearDice(), hit:[] };
    const e = _enc(t, encId);
    if (!e || e.status!=="running") return out;
    const view = encounterView(t, encId);
    for (const v of view.rows){
      const r = v.row;
      if (r.kind==="pc"){
        const nm = _str(r.name).trim();
        if (nm) out.crew.push(nm);
        // A claimed row starts with the copy's filed damage, so only a hit counts for it (Decision 257).
        if (r.struck || (!v.seat && (r.damage > 0 || r.massive > 0))) out.hit.push({ id:r.id, name:v.name });
        continue;
      }
      const h = v.health;
      const ended = { left:h.left, levels:h.levels, levelsLeft:h.levelsLeft, down:h.down, gone:h.gone, conditions:v.conditions.map(c=>c.name) };
      const m = r.kind==="cast" && _isObj(r.cast) ? (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && n.id===r.cast.id) : null;
      out.rows.push({ row:r, kind:r.kind, name:v.name, gone:r.kind==="cast" && !m, ended,
                      carries:{ damage:nonNegInt(r.damage), massive:nonNegInt(r.massive) },
                      status:m ? m.status : "alive", line:_endLine(t, e, ended) });
    }
    return out;
  }
  // A cast member from an entry row: the row's own name and block, and the entry's text when its pack is slotted.
  function castFromRow(t, packs, r, name){
    const from = _castFrom(r.from);
    const pack = from ? (Array.isArray(packs) ? packs : []).find(p=>_isObj(p) && _isObj(p.meta) && p.meta.id===from.pack) : null;
    const found = pack ? packEntry([pack], from.pack, from.id) : null;
    let n;
    if (found) n = _memberFromEntry(t, pack, found, r.block);
    else {
      const now = new Date().toISOString(), used = new Set(t.cast.map(c=>c.id));
      let block = null;
      try { block = _isObj(r.block) ? JSON.parse(JSON.stringify(r.block)) : null; } catch (x) {}
      n = { id:newCastId(used), name:"", flavor:"", description:"", origin:"", npcRoles:[], affiliations:[], enemyRole:"", tier:null,
            motivation:"", resources:"", line:"", ifPushed:"", gmNote:"", status:"alive", block:_block(block), from, ally:false, wounds:null, created:now, updated:now };
    }
    n.name = _str(name).trim() || _str(r.name).trim();
    n.from = from;
    t.cast.unshift(n);
    return n;
  }
  const _today = () => { const d = new Date(), p = n=>String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; };
  function endEncounter(t, encId, wrap, packs){
    const l = _live(t, encId);
    if (l.why) return { ok:false, why:l.why };
    const e = l.e;
    if (wrap===undefined || wrap===null){
      e.status = "ended"; e.turn = null;
      for (const r of _rowList(e)) r.delay = null;
      _tableStamp(t, e);
      return { ok:true };
    }
    if (e.status!=="running") return { ok:false, why:"It hasn't started, so there's nothing to wrap up." };
    const ups = encounterWrapUp(t, encId), asked = _isObj(wrap) && _isObj(wrap.rows) ? wrap.rows : {};
    // Validate every row before anything is written.
    const plan = [];
    for (const u of ups.rows){
      const w = asked[u.row.id];
      if (!_isObj(w)) continue;
      const keep = w.keep===true;
      if (keep && u.kind!=="entry") return { ok:false, why:"Only a copy from a pack can be kept." };
      const takesStatus = u.kind==="cast" ? !u.gone : keep;
      const hasStatus = w.status!==undefined && w.status!==null && w.status!=="";
      if (takesStatus && hasStatus && !CAST_STATUSES.includes(w.status)) return { ok:false, why:"Choose a status." };
      plan.push({ u, w, keep, status:takesStatus && hasStatus ? w.status : null });
    }
    e.status = "ended"; e.turn = null;
    for (const r of _rowList(e)) r.delay = null;
    const out = { ok:true, kept:[], lines:[] };
    // Decision 294: the row is the fight's record and the member is the person, so the end hands the wounds across,
    // whether or not the GM wrote a line. A Kept copy carries them too (below).
    const date = _today();
    for (const p of plan){
      const r = p.u.row;
      let member = null, killed = false;
      if (p.keep){
        member = castFromRow(t, packs, r, p.w.name);
        if (p.status) member.status = p.status;
        killed = member.status==="dead";
        member.wounds = _wounds(p.u.carries);
        r.kept = { kind:"cast", id:member.id, name:member.name };
        out.kept.push(member.id);
      } else if (p.u.kind==="cast" && !p.u.gone){
        member = t.cast.find(n=>n.id===r.cast.id);
        if (p.status && member.status!==p.status){ killed = p.status==="dead"; member.status = p.status; _tableStamp(t, member); }
      }
      if (member && p.w.line===true){
        const text = _str(p.w.text).trim() || p.u.line;
        const a = addInteraction(t, { kind:killed ? "killed" : "fought", cast:[member.id], encounter:e.id, crew:ups.crew, text, date });
        if (a.ok) out.lines.push(a.id);
      }
    }
    for (const u of ups.rows){
      if (u.kind!=="cast" || u.gone) continue;
      const member = t.cast.find(n=>n.id===u.row.cast.id);
      const w = _wounds(u.carries);
      if (member && JSON.stringify(member.wounds)!==JSON.stringify(w)){ member.wounds = w; _tableStamp(t, member); }
    }
    _tableStamp(t, e);
    return out;
  }
  // ── A member's wounds (Decision 294) ────────────────────────────────────
  // A cast member's row starts with the wounds they carry, once, on a row nothing has happened to
  // (the test Decision 257 uses for a claimed PC row). Conditions don't carry.
  function _castStart(t, r){
    if (!_isObj(r) || r.kind!=="cast" || !_isObj(r.cast)) return;
    if (r.struck || r.damage>0 || r.massive>0 || r.conditions.length || r.armorId!==null || r.armorLoss>0 || r.scrapped) return;
    const m = (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && n.id===r.cast.id), w = m ? _wounds(m.wounds) : null;
    if (w){ r.damage = w.damage; r.massive = w.massive; }
  }
  // How hurt a member is, read off the same stand-in a row uses (Decision 191). Total.
  function castHealth(t, id){
    try {
      const m = _isTable(t) ? t.cast.find(n=>_isObj(n) && n.id===id) : null;
      if (!m) return null;
      const w = _wounds(m.wounds) || { damage:0, massive:0 };
      const stand = _standIn(t, { kind:"cast", cast:{ kind:"cast", id }, damage:w.damage, massive:w.massive, conditions:[], armorId:null, armorLoss:0, scrapped:false });
      if (!stand) return null;
      const hs = hlState(stand);
      return { total:hs.total, left:hs.hpLeft, levels:hs.levels, levelsLeft:hs.levels - hs.lost, gone:hs.massive, down:hs.down, damage:w.damage, massive:w.massive };
    } catch (e) { return null; }
  }
  // The GM heals a member between fights: some HP, or all of it (Massive too). Nothing heals on its own.
  function healCast(t, id, f){
    const m = _isTable(t) ? (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && n.id===id) : null;
    if (!m) return { ok:false, why:"No such cast member." };
    const w = _wounds(m.wounds);
    if (!w) return { ok:false, why:"They aren't hurt." };
    if (_isObj(f) && f.all===true) m.wounds = null;
    else {
      const hp = _isObj(f) && typeof f.hp==="number" && Number.isFinite(f.hp) ? Math.floor(f.hp) : 0;
      if (hp < 1) return { ok:false, why:"Heal at least 1." };
      if (w.damage < 1) return { ok:false, why:"Only Heal all clears Massive." };
      m.wounds = _wounds({ damage:Math.max(0, w.damage - hp), massive:w.massive });
    }
    _tableStamp(t, m);
    return { ok:true };
  }

  // ── The hit (Decisions 191–192) ─────────────────────────────────────────
  // A row takes a hit the way the sheet does. An NPC row is hit by resolveHit and
  // applyHit on a stand-in: a newCharacter() with the block's stats and the row's
  // damage, Massive levels and Conditions, wearing the Gear catalog's piece the
  // block names. Nothing in the sheet's pipeline changes. A PC row takes what got
  // through, after the player's own armor, on the GM's own numbers.
  // Enemy armor is static (0530): PROT is the die's average, rounded up.
  const _staticProt = piece => {
    const max = piece ? dieMax(piece.prot) : null;
    return max ? Math.ceil((max + 1) / 2) : null;
  };
  // The first armor line whose name, before " (", is a body piece in the Gear catalog.
  function encounterArmor(block){
    const lines = _isObj(block) && Array.isArray(block.armor) ? block.armor.filter(x=>typeof x==="string" && x.trim()) : [];
    for (const line of lines){
      const open = line.indexOf(" (");
      const name = _fold(open < 0 ? line : line.slice(0, open));
      const piece = (D().armor||[]).find(a=>a && a.slot==="body" && _fold(a.name)===name) || null;
      const prot = _staticProt(piece);
      if (!piece || prot===null) continue;
      const close = open < 0 ? -1 : line.indexOf(")", open);
      const extra = close < 0 ? "" : line.slice(close + 1).replace(/^\s*[—–-]?\s*/, "").trim();
      return { line, piece, extra, stops:{ prot, res:Number(piece.res)||0 } };
    }
    return { line:lines.length ? lines[0] : null, piece:null, extra:"", stops:null };
  }
  // What a claimed row's armorId reads for a written-in piece, which has no id of its own.
  const WRITTEN_IN = "written-in";
  // The seat a PC row's name answers to, with a copy to read; `why` when its name answered to a seat once
  // and no longer reads as one. Computed from the name every time, never stored (Decision 257).
  // `memo` carries the seat index across the rows of one draw.
  function _rowSeat(t, r, memo){
    const none = { tag:null, why:null };
    try {
      if (!_isTable(t) || !_isObj(r) || r.kind!=="pc") return none;
      const k = _fold(_str(r.name));
      const idx = _isObj(memo) ? (memo.idx || (memo.idx = _seatIndex(t))) : _seatIndex(t);
      if (!k || !idx.sets.has(k)) return none;
      const tag = idx.by.get(k);
      if (!tag) return { tag:null, why:"clash", names:[...idx.sets.get(k)].map(x=>idx.head.get(x)) };
      const copy = _copyOf(t, tag), name = idx.head.get(tag);
      if (!copy || !_isObj(copy.character)) return { tag:null, why:"nocopy", name };
      return { tag, name };
    } catch (e) { return none; }
  }
  // A claimed row's character for the pipeline: seatCharacter, a clone (Decision 256), with the
  // fight laid over it. The row's numbers replace the copy's; they are never added to them.
  function _seatStandIn(t, r, memo){
    try {
      const rs = _rowSeat(t, r, memo);
      if (!rs.tag) return null;
      const ch = seatCharacter(t, rs.tag);
      if (!ch) return null;
      ch.trackers.damage = nonNegInt(r.damage);
      ch.trackers.massiveLevels = nonNegInt(r.massive);
      ch.trackers.conditions = JSON.parse(JSON.stringify(r.conditions));
      // Decision 366: the fight counts its own rows' rounds; a player's timed effects stay on their sheet, so only System
      // Failure's rows come across, as they always did.
      ch.trackers.timers = (Array.isArray(ch.trackers.timers) ? ch.trackers.timers : []).filter(x=>x && x.from!==undefined);
      const w = armorState(ch).worn;
      if (w && r.armorId!==null && (r.armorId===w.id || (r.armorId===WRITTEN_IN && w.custom))){
        ch.armor[w.index].integrityLoss = nonNegInt(r.armorLoss);
        ch.armor[w.index].scrapped = r.scrapped===true;
      }
      return ch;
    } catch (e) { return null; }
  }
  // The start of a claimed row (Decision 257): the copy as filed, once, on a row nothing has happened to.
  // What a seat's copy files as a row's start: the copy as filed, not the row laid over it.
  function _fileStart(t, tag){
    const ch = tag ? seatCharacter(t, tag) : null;
    if (!ch) return null;
    const w = armorState(ch).worn;
    return { damage:nonNegInt(ch.trackers.damage), massive:nonNegInt(ch.trackers.massiveLevels),
             conditions:_rowConditions(ch.trackers.conditions.map(c=>Object.assign({}, c, { source:"", rounds:null }))),
             armorId:w ? (w.custom ? WRITTEN_IN : w.id) : null, armorLoss:w ? w.integrityLoss : 0, scrapped:!!w && w.scrapped===true };
  }
  const _startKeys = ["damage", "massive", "conditions", "armorId", "armorLoss", "scrapped"];
  function _claimStart(t, r, was){
    if (r.kind!=="pc") return;
    // A rename off a seat takes back the start that seat gave, if nothing has happened since.
    const old = was && was.tag ? _fileStart(t, was.tag) : null;
    if (old && !r.struck && JSON.stringify(_startKeys.map(k=>r[k]))===JSON.stringify(_startKeys.map(k=>old[k]))){
      Object.assign(r, { damage:0, massive:0, conditions:[], armorId:null, armorLoss:0, scrapped:false });
    }
    if (r.struck || r.damage>0 || r.massive>0 || r.conditions.length || r.armorId!==null || r.armorLoss>0 || r.scrapped) return;
    const start = _fileStart(t, _rowSeat(t, r).tag);
    if (start) Object.assign(r, start);
  }
  // The row's character, for the Hit panel's questions: a fresh object every call, null unless the
  // row is a claimed PC row of an encounter that hasn't ended.
  function rowCharacter(t, encId, rowId){
    try {
      if (!_isTable(t)) return null;
      const l = _liveRow(t, encId, rowId);
      return l.why ? null : _seatStandIn(t, l.r);
    } catch (e) { return null; }
  }
  // A character for the sheet's pipeline to hit. A deep copy of what the row stores,
  // so the stand-in never shares an object with it.
  function _standIn(t, r){
    if (r && r.kind==="pc") return _seatStandIn(t, r);
    if (!r) return null;
    const block = _rowBlock(t, r), b = npc(block);
    if (!b.health) return null;
    const ch = newCharacter(), arm = encounterArmor(block);
    for (const s of D().stats) if (b.stats[s.id].value!==null) ch.stats[s.id].base = b.stats[s.id].value;
    // The wear is the row's only while the block names the piece it was taken on; any other piece reads fresh.
    if (arm.piece){
      const mine = r.armorId===arm.piece.id;
      ch.armor = [{ id:arm.piece.id, worn:true, integrityLoss:mine ? nonNegInt(r.armorLoss) : 0, scrapped:mine && r.scrapped===true }];
    }
    ch.trackers.damage = nonNegInt(r.damage);
    ch.trackers.massiveLevels = nonNegInt(r.massive);
    ch.trackers.conditions = JSON.parse(JSON.stringify(r.conditions));
    return ch;
  }
  // A PC row's Health on the GM's own numbers, by hlState's rule: whole Health Levels need HP that
  // divides by them. `over` asks what it would be after a hit, as hlState's does.
  function _pcHealth(r, over){
    const pick = k => (over && over[k]!=null) ? over[k] : r[k];
    const damage = nonNegInt(pick("damage"));
    const hp = r.hp, lv = r.levels, whole = hp!==null && lv!==null && hp % lv===0;
    if (hp===null) return { total:null, left:null, levels:null, levelsLeft:null, lost:null, down:false, massive:nonNegInt(pick("massive")), hpPer:null, damage, pastZero:0 };
    if (!whole) return { total:hp, left:Math.max(0, hp - damage), levels:null, levelsLeft:null, lost:null, down:damage >= hp, massive:nonNegInt(pick("massive")), hpPer:null, damage, pastZero:Math.max(0, damage - hp) };
    const hpPer = hp / lv, massive = Math.min(lv, nonNegInt(pick("massive")));
    const emptied = Math.max(0, Math.min(lv - massive, Math.floor(damage / hpPer))), capacity = Math.max(0, hp - massive*hpPer);
    return { total:hp, left:Math.max(0, capacity - damage), levels:lv, levelsLeft:lv - emptied - massive, lost:emptied + massive, down:damage >= capacity, massive, hpPer, damage, pastZero:Math.max(0, damage - capacity) };
  }
  // The most damage a row holds before it is past zero, or null when it has no Health to count.
  function _rowCapacity(t, r){
    if (r.kind==="pc"){
      const s = _seatStandIn(t, r);
      if (s) return hlState(s).capacity;
      const hp = r.hp, lv = r.levels;
      if (hp===null) return null;
      return lv!==null && hp % lv===0 ? Math.max(0, hp - Math.min(lv, nonNegInt(r.massive)) * (hp / lv)) : hp;
    }
    const s = _standIn(t, r);
    return s ? hlState(s).capacity : null;
  }
  const NO_BOD = "Their block has no BOD, so there are no Health Levels to hit. Use Hurt.";
  // A PC row: what got through is the damage; for Massive, the Health Levels the player calls out.
  function _resolvePcHit(r, hit){
    hit = _isObj(hit) ? hit : {};
    const category = hit.category || "regular", cat = damageCategoryById(category), massive = !!(cat && cat.bypassesArmor);
    const raw = massive ? hit.gone : hit.damage, n = Math.floor(Number(raw));
    if (raw==null || raw==="" || !(n>=0)) return { ok:false, why: massive ? "Enter the Health Levels gone." : "Enter the damage." };
    const type = damageTypeById(hit.damageType);
    if (!type) return { ok:false, why:"Choose a damage type." };
    if (!cat) return { ok:false, why:"Choose Regular, Withering or Massive." };
    const DR = D().damageRules || {};
    const before = _pcHealth(r);
    const gone = massive ? (before.levels!==null ? Math.max(0, Math.min(n, before.levels - before.massive)) : n) : 0;
    const through = massive ? 0 : n;
    const after = _pcHealth(r, { damage:r.damage + through, massive:before.massive + gone });
    const lostThisHit = before.lost!==null ? after.lost - before.lost : 0;
    const tookDamage = through > 0 || gone > 0, dying = isDying(_condShim(r));
    const offered = tookDamage ? [...new Set([...(type.inflicts||[]), ...(cat.inflicts||[])])].filter(id=>conditionById(id)) : [];
    const shockAt = after.levels!==null ? Math.ceil(after.levels * ((DR.shock||{}).fractionOfMaxLevels ?? 0.5)) : 0;
    const loc = locationById(hit.location) ? hit.location : ((D().armorRules||{}).defaultHitLocation || "torso");
    return { ok:true, pc:true, type, category, cat, bypassesArmor:massive, damage:n, through, gone,
      location:loc, before, after, lostThisHit, tookDamage, from:_str(hit.from).trim(),
      prompts:{
        shock: tookDamage && !after.down && shockAt>0 && lostThisHit >= shockAt ? { check:DR.shock.check, onFail:DR.shock.onFail||[], threshold:shockAt } : null,
        atZero: tookDamage && after.down && !dying && DR.atZero ? { check:DR.atZero.check, onPass:DR.atZero.onPass||[], onFail:DR.atZero.onFail||[] } : null,
        deathMark: tookDamage && dying ? DR.whileDying : null,
        conditions:offered, always:(type.always||[]).filter(id=>offered.includes(id)) } };
  }
  // Pure: what a hit WOULD do to a row. An NPC row's `hit` is resolveHit's, plus `from`, and the
  // GM's protRoll is ignored. A PC row's is { damage | gone, damageType, category, location, from }.
  // Decision 267 (HQ15): a seat's hit runs on a clone and is never written back, so a power that spends or runs down
  // (Odin's Aegis, Null Field) would spend on the clone and be lost. Only immunity, which writes nothing, passes.
  function _seatHit(copy, hit){
    if (!_isObj(hit)) return hit;
    const imm = new Set(hitAnswers(copy).immune.map(x=>x.id));
    return Object.assign({}, hit, { react:undefined, powers:(Array.isArray(hit.powers) ? hit.powers : []).filter(id=>imm.has(id)) });
  }
  function resolveEncounterHit(t, encId, rowId, hit){
    const l = _liveRow(t, encId, rowId);
    if (l.why) return { ok:false, why:l.why };
    const r = l.r;
    if (r.kind==="pc"){
      // A claimed row takes the whole hit, as the player's sheet would, with their PROT roll (Decision 257).
      const mine = _seatStandIn(t, r);
      if (!mine) return _resolvePcHit(r, hit);
      const res = resolveHit(mine, _seatHit(mine, hit));
      return res.ok ? Object.assign(res, { seat:true, from:_str(_isObj(hit) ? hit.from : "").trim() }) : res;
    }
    const s = _standIn(t, r);
    if (!s) return { ok:false, why:NO_BOD };
    const arm = encounterArmor(_rowBlock(t, r));
    const res = resolveHit(s, Object.assign({}, hit, { protRoll:arm.stops ? arm.stops.prot : undefined, natural:undefined, powers:undefined, react:undefined, silver:undefined }));
    if (!res.ok) return res;
    return Object.assign(res, { armor:Object.assign({}, res.armor, arm), from:_str(_isObj(hit) ? hit.from : "").trim() });
  }
  // The one writer. Re-resolves first, so a row that changed under an open panel is read as it is
  // now; nothing is written on a refusal. `choices` is applyHit's, and an unanswered prompt adds
  // nothing. Withering's bookkeeping is dropped: an encounter has no downtime to heal over.
  function applyEncounterHit(t, encId, rowId, hit, choices){
    const res = resolveEncounterHit(t, encId, rowId, hit);
    if (!res.ok) return res;
    const { e, r } = _liveRow(t, encId, rowId);
    choices = _isObj(choices) ? choices : {};
    const source = res.from;
    if (res.seat){
      // The same pipeline on a fresh clone; the row keeps the fight and the clone is dropped, Withering,
      // held-spell prompts and Natural Armor ticks with it. Nothing reaches the copy (Decision 257).
      const s = _seatStandIn(t, r), old = r.conditions.length;
      const ap = applyHit(s, _seatHit(s, hit), choices);
      if (!ap.ok) return ap;
      r.struck = true;
      r.damage = nonNegInt(s.trackers.damage);
      r.massive = nonNegInt(s.trackers.massiveLevels);
      const worn = res.patch.armor ? s.armor[res.patch.armor.index] : null;
      if (worn){ r.armorId = worn.custom ? WRITTEN_IN : worn.id; r.armorLoss = nonNegInt(worn.integrityLoss); r.scrapped = worn.scrapped===true; }
      s.trackers.conditions.forEach((c, i)=>{
        if (i < old){ if (c.marks!==undefined) r.conditions[i].marks = c.marks; }
        else r.conditions.push(Object.assign({}, c, { source, rounds:null }));
      });
      _tableStamp(t, e);
      return { ok:true, result:res, added:ap.added, skipped:ap.skipped };
    }
    if (res.pc){
      r.struck = true;
      // The player rolls Shock and At Zero on their sheet; the GM adds what they call out (Decision 192).
      const pick = (Array.isArray(choices.conditions) ? choices.conditions : []).map(c=>typeof c==="string" ? c : (c && c.id)).filter(id=>res.prompts.conditions.includes(id));
      const added = [], skipped = [];
      r.damage += res.through;
      r.massive = res.after.levels!==null ? Math.min(res.after.levels, r.massive + res.gone) : r.massive + res.gone;
      for (const id of pick){
        const a = addCondition(_condShim(r), (conditionById(id)||{}).location ? { id, location:res.location } : { id });
        if (a.ok){ const c = r.conditions[r.conditions.length - 1]; c.source = source; c.rounds = null; added.push(id); } else skipped.push(id);
      }
      if (res.prompts.deathMark){
        const i = r.conditions.findIndex(c=>c.id===res.prompts.deathMark.condition);
        if (i>=0) setConditionMarks(_condShim(r), i, (Number(r.conditions[i].marks)||0) + 1);
      }
      _tableStamp(t, e);
      return { ok:true, result:res, added, skipped };
    }
    const s = _standIn(t, r), old = r.conditions.length;
    const ap = applyHit(s, Object.assign({}, hit, { protRoll:res.armor && res.armor.stops ? res.armor.stops.prot : undefined, natural:undefined }), choices);
    if (!ap.ok) return ap;
    r.struck = true;
    r.damage = s.trackers.damage;
    r.massive = s.trackers.massiveLevels;
    // A hit that wore the armor writes the wear with the piece's id; a new piece starts its own.
    if (s.armor[0] && res.patch.armor){ r.armorId = s.armor[0].id; r.armorLoss = nonNegInt(s.armor[0].integrityLoss); r.scrapped = s.armor[0].scrapped===true; }
    s.trackers.conditions.forEach((c, i)=>{
      if (i < old){ if (c.marks!==undefined) r.conditions[i].marks = c.marks; }
      else r.conditions.push(Object.assign({}, c, { source, rounds:null }));
    });
    _tableStamp(t, e);
    return { ok:true, result:res, added:ap.added, skipped:ap.skipped };
  }

  // Pain for a count of Health Levels lost, by painState's rule (Decision 96): the highest band
  // the levels lost reach, plus the Pain the Conditions add, clamped to the table. painState
  // reads a character; a row has no character, so this is the band and the clamp on their own,
  // and a test holds the two together.
  function painFor(levelsLost, conditionPain){
    const hl = D().resources.healthLevels, lost = Number(levelsLost)||0;
    let band = hl.painLevels[0];
    for (const p of hl.painLevels) if (lost >= p.hlLostThreshold && p.hlLostThreshold >= band.hlLostThreshold) band = p;
    const top = hl.painLevels.reduce((m, p)=>Math.max(m, p.level), 0);
    const target = Math.max(0, Math.min(top, band.level + (Number(conditionPain)||0)));
    const lvl = hl.painLevels.find(p=>p.level===target) || band;
    return { level:lvl.level, label:lvl.label, description:lvl.description };
  }
  // A row's rolls: its best attack skill, then the next two by total, as the block prints them (Decision 336).
  // Which skills are attacks is the data's `attack` flag. Total: a garbage block gives [] or its valid skills.
  function _rowRolls(block){
    try {
      if (!_isObj(block) || !Array.isArray(block.skills)) return [];
      const all = [];
      for (const k of block.skills){
        if (!_isObj(k) || typeof k.total!=="number" || !isFinite(k.total)) continue;
        const def = typeof k.skill==="string" ? skillById(k.skill) : null;
        const name = _str(k.name).trim() || (def ? _str(def.name).trim() : "");
        if (name) all.push({ name, total:k.total, attack:!!(def && def.attack===true), i:all.length });
      }
      const byTotal = (a, b) => b.total - a.total || a.i - b.i;
      const lead = all.filter(x=>x.attack).sort(byTotal)[0] || null;
      const rest = all.filter(x=>x!==lead).sort(byTotal).slice(0, lead ? 2 : 3);
      return (lead ? [lead] : []).concat(rest).map(x=>({ name:x.name, total:x.total, attack:x.attack }));
    } catch (e) { return []; }
  }
  function _rowBlock(t, r){
    if (r.kind==="entry") return r.block;
    if (r.kind!=="cast") return null;
    const m = (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && _isObj(r.cast) && n.id===r.cast.id);
    return m ? m.block : null;
  }
  // ── Quick stats (Decision 337) ──────────────────────────────────────────
  // The HP each BOD gives, as npc() derives it from the data's healthLevels: BOD 1 up to twice the level cap.
  // Computed, so the list follows the data. Total.
  function hpSteps(){
    try {
      const hl = D().resources.healthLevels, out = [];
      for (let bod = 1; bod <= hl.maxLevels * 2; bod++){
        const h = npc({ stats:{ BOD:bod } }).health;
        if (h) out.push({ bod, hp:h.total });
      }
      return out;
    } catch (e) { return []; }
  }
  const _bodyPiece = id => (D().armor||[]).find(a=>a && a.slot==="body" && a.id===id && _staticProt(a)!==null) || null;
  const _namesCatalogPiece = line => {
    const open = line.indexOf(" ("), name = _fold(open < 0 ? line : line.slice(0, open));
    return (D().armor||[]).some(a=>a && a.slot==="body" && _fold(a.name)===name);
  };
  // The body armor a quick-stats form can list, by what each stops (the die's static PROT plus its RES), as
  // encounterArmor reads it, so every piece listed is one the hit pipeline wears. Total.
  function bodyArmorChoices(){
    try {
      return (D().armor||[]).filter(a=>a && a.slot==="body" && _staticProt(a)!==null)
        .map(a=>({ id:a.id, name:_str(a.name), stops:_staticProt(a) + (Number(a.res)||0) }))
        .sort((x, y)=>x.stops - y.stops || x.name.localeCompare(y.name));
    } catch (e) { return []; }
  }
  // What a row's quick-stats form opens filled with, read from the block the row reads. Total: a block that
  // isn't one reads blank.
  function rowStatsView(t, encId, rowId){
    const blank = { bod:null, hp:null, armor:null, armorLine:"", combatSense:null, attack:null };
    try {
      if (!_isTable(t)) return blank;
      const l = _liveRow(t, encId, rowId);
      if (l.why || (l.r.kind!=="cast" && l.r.kind!=="entry")) return blank;
      const had = _rowBlock(t, l.r);
      let b = null;
      try { b = _isObj(had) ? _block(JSON.parse(JSON.stringify(had))) : null; } catch (x) {}
      if (!b) return blank;
      const arm = encounterArmor(b), cs = b.skills.find(k=>k.skill==="combat-sense" && k.total!==null);
      const atk = b.skills.filter(k=>k.total!==null && k.skill && (skillById(k.skill)||{}).attack===true).sort((x, y)=>y.total - x.total)[0];
      const h = npc(b).health;
      return { bod:b.stats.BOD, hp:h ? h.total : null, armor:arm.piece ? arm.piece.id : null, armorLine:arm.line || "",
               combatSense:cs ? cs.total : null, attack:atk ? { skill:atk.skill, total:atk.total } : null };
    } catch (e) { return blank; }
  }
  // A row's quick stats, written into the block the row already reads: a cast member's own block (made from
  // nothing when it has none) or a Codex copy's own copy, never the pack's entry (Decisions 175, 188). Only the
  // keys of `f` that are present are touched, and only a value that differs counts as a change.
  //   bod: whole number ≥ 1 or null · armor: a catalog body piece's id, or null to drop the catalog pieces (a line the catalog lacks stays)
  //   combatSense: whole number or null (the skill's total, not the row's roll, Decision 189)
  //   attack: { skill, total, weapon } for an attack skill, the weapon's name becoming a gear line
  // A bad value refuses the whole save and writes nothing. Total.
  function setRowStats(t, encId, rowId, f){
    try {
      if (!_isTable(t)) return { ok:false, why:"No such table." };
      const l = _liveRow(t, encId, rowId);
      if (l.why) return { ok:false, why:l.why };
      f = _isObj(f) ? f : {};
      const r = l.r;
      let owner = null;
      if (r.kind==="cast") owner = (Array.isArray(t.cast) ? t.cast : []).find(n=>_isObj(n) && _isObj(r.cast) && n.id===r.cast.id) || null;
      else if (r.kind!=="entry") return { ok:false, why:"Only the GM's people take quick stats." };
      if (r.kind==="cast" && !owner) return { ok:false, why:"No such cast member." };
      const had = r.kind==="cast" ? owner.block : r.block;
      let b = null;
      try { b = _isObj(had) ? JSON.parse(JSON.stringify(had)) : null; } catch (x) {}
      b = _block(b || { stats:{}, authored:{}, skills:[], armor:[], gear:[], traits:[] });
      const before = JSON.stringify(b), changed = [];
      if ("bod" in f){
        const v = f.bod===null ? null : _int(f.bod);
        if (f.bod!==null && (v===null || v<1 || v>999)) return { ok:false, why:"BOD is a whole number from 1." };
        if (b.stats.BOD!==v){ b.stats.BOD = v; changed.push(v===null ? "No HP" : `HP ${npc(b).health.total}`); }
      }
      if ("armor" in f){
        if (f.armor===null){
          if (b.armor.some(_namesCatalogPiece)){ b.armor = b.armor.filter(x=>!_namesCatalogPiece(x)); changed.push("No armor"); }
        } else {
          const piece = typeof f.armor==="string" ? _bodyPiece(f.armor) : null;
          if (!piece) return { ok:false, why:"That isn't a piece of body armor." };
          if (encounterArmor(b).piece!==piece){
            b.armor = [piece.name].concat(b.armor.filter(x=>!_namesCatalogPiece(x)));
            changed.push(piece.name);
          }
        }
      }
      if ("combatSense" in f){
        const v = f.combatSense===null ? null : _int(f.combatSense);
        if (f.combatSense!==null && v===null) return { ok:false, why:"Combat Sense is a whole number." };
        const mine = b.skills.filter(k=>k.skill==="combat-sense");
        if (v===null){
          if (mine.length){ b.skills = b.skills.filter(k=>k.skill!=="combat-sense"); changed.push("No Combat Sense"); }
        } else if (!mine.length){
          b.skills.push({ skill:"combat-sense", name:_str((skillById("combat-sense")||{}).name), total:v });
          changed.push(`Combat Sense ${v}`);
        } else if (mine[0].total!==v){
          mine[0].total = v;
          changed.push(`${mine[0].name.trim() || "Combat Sense"} ${v}`);
        }
      }
      if ("attack" in f){
        const a = f.attack;
        const def = _isObj(a) && typeof a.skill==="string" ? skillById(a.skill) : null;
        const total = _isObj(a) ? _int(a.total) : null;
        if (!def || def.attack!==true || total===null) return { ok:false, why:"An attack is a combat skill and its total." };
        const has = b.skills.find(k=>k.skill===def.id);
        if (!has){ b.skills.push({ skill:def.id, name:_str(def.name), total }); changed.push(`${def.name} ${total}`); }
        else if (has.total!==total){ has.total = total; changed.push(`${has.name.trim() || def.name} ${total}`); }
        const w = typeof a.weapon==="string" ? a.weapon.trim() : "";
        if (w && !b.gear.some(x=>x===w)){ b.gear.push(w); changed.push(w); }
      }
      if (!changed.length || JSON.stringify(b)===before) return { ok:true, changed:[] };
      b = _block(b);
      if (r.kind==="cast"){ owner.block = b; _tableStamp(t, owner); }
      else { r.block = b; }
      _tableStamp(t, l.e);
      return { ok:true, changed, name:_str(r.name) };
    } catch (e) { return { ok:false, why:"That didn't save." }; }
  }
  // A Health Level's HP as the row draws it: a positive number, or null when there is none to draw.
  function _wholePer(n){ return typeof n==="number" && isFinite(n) && n>0 ? n : null; }
  // Two rows named alike read A and B on the page (U1). The letter is drawn, never stored, and goes by the
  // order rows were added (e.rows), not the turn order, so it never shifts mid-fight. Past Z: 27, 28, …
  function _rowLabels(e, names){
    const key = n=>String(n).trim().toLowerCase(), seen = new Map(), used = new Map(), out = new Map();
    for (const r of e.rows) if (names.has(r.id)) seen.set(key(names.get(r.id)), (seen.get(key(names.get(r.id)))||0) + 1);
    for (const r of e.rows){
      if (!names.has(r.id)) continue;
      const n = names.get(r.id), k = key(n);
      if (seen.get(k) < 2){ out.set(r.id, n); continue; }
      const i = (used.get(k)||0) + 1;
      used.set(k, i);
      out.set(r.id, n + " " + (i <= 26 ? String.fromCharCode(64 + i) : String(i)));
    }
    return out;
  }
  // The encounter as the screen reads it: the rows in order, each with its figures. Total.
  function encounterView(t, encId, packs){
    const e = _enc(t, encId);
    if (!e) return null;
    const ord = _encOrder(e);
    const memo = {};
    const rows = ord.rows.map(r=>{
      const conditions = r.conditions.map((c, index)=>{
        const def = conditionById(c.id), loc = c.location ? locationById(c.location) : null;
        return { index, id:c.id, def, name:def ? def.name : String(c.id), location:c.location||null, locationName:loc ? loc.name : null,
                 rounds:c.rounds, source:c.source, note:_str(c.note), marks:def && def.counter ? c.marks : null, counter:def ? def.counter||null : null };
      });
      const condPain = conditions.reduce((n, c)=>n + (c.def && typeof c.def.painLevels==="number" ? c.def.painLevels : 0), 0);
      // An NPC with a BOD is read off its stand-in, by the sheet's own hlState and painState (Decision 191);
      // a PC's are the GM's own numbers; an NPC with no BOD has no totals.
      const taken = r.damage, block = _rowBlock(t, r);
      const rs = r.kind==="pc" ? _rowSeat(t, r, memo) : null, stand = r.kind==="pc" ? (rs.tag ? _seatStandIn(t, r, memo) : null) : _standIn(t, r);
      let health;
      if (stand){
        const hs = hlState(stand), ps = painState(stand);
        health = { taken, total:hs.total, left:hs.hpLeft, pastZero:hs.pastZero, down:hs.down, levels:hs.levels, levelsLeft:hs.levels - hs.lost, gone:hs.massive, hpPer:_wholePer(hs.hpPer),
                   pain:{ level:ps.level, label:ps.label, description:ps.description, fromConditions:ps.fromConditions } };
      } else {
        const ph = r.kind==="pc" ? _pcHealth(r) : { total:null, left:null, down:false, levels:null, lost:null, levelsLeft:null, massive:0, hpPer:null };
        let pain = null;
        if (ph.lost!==null || condPain!==0){
          const p = painFor(ph.lost || 0, condPain);
          pain = { level:p.level, label:p.label, description:p.description, fromConditions:condPain };
        }
        health = { taken, total:ph.total, left:ph.left, pastZero:ph.pastZero||0, down:ph.down, levels:ph.levels, levelsLeft:ph.levelsLeft,
                   gone:ph.levels!==null ? ph.massive : r.massive, hpPer:_wholePer(ph.hpPer), pain };
      }
      const wear = r.kind==="pc" ? null : encounterArmor(block);
      // A claimed row's armor is the copy's worn piece, as the sheet draws it (Decision 257).
      const worn = r.kind==="pc" && stand ? armorState(stand).worn : null;
      const armor = worn ? { line:worn.name, seat:true, piece:{ name:worn.name }, die:worn.prot, res:worn.res, integrity:worn.integrity, integrityMax:worn.integrityMax,
                             compromised:worn.compromised, scrapped:worn.scrapped, extra:"" } : wear && Object.assign({}, wear, wear.piece ? (()=>{
        const mine = r.armorId===wear.piece.id, p = armorPiece({ id:wear.piece.id, integrityLoss:mine ? r.armorLoss : 0, scrapped:mine && r.scrapped }, 0);
        return { integrity:p.integrity, integrityMax:p.integrityMax, compromised:p.compromised, scrapped:p.scrapped };
      })() : {});
      const traits = (_isObj(block) && Array.isArray(block.traits) ? block.traits : []).map((k, index)=>({ index, name:_str(k && k.name), text:_str(k && k.text) }))
        .filter(k=>k.name.trim() || k.text.trim());
      let awareness = null;
      if (r.kind==="pc") awareness = stand ? skillLine(stand, "awareness").checkBonus : r.awareness;
      else {
        const b = _rowBlock(t, r), k = _isObj(b) && Array.isArray(b.skills) ? b.skills.find(x=>_isObj(x) && x.skill==="awareness") : null;
        awareness = k ? _int(k.total) : null;
      }
      const name = r.kind==="cast" && _isObj(r.cast) ? linkName(t, r.cast).name : r.name;
      const gone = r.kind==="cast" && _isObj(r.cast) ? linkName(t, r.cast).gone : false;
      const opening = _isObj(e.opening) && (_int(e.round) || 0) <= 1 && e.status==="running" ? (_rowSide(e, _sideList(e), r)===e.opening.side ? "attacker" : e.opening.kind==="ambush" ? "ambushed" : "surprised") : null;
      const seat = rs && stand && rs.tag ? { tag:rs.tag, name:rs.name, updated:_part(() => _isoOrNull(stand.meta.updated)) } : null;
      const unclaimed = rs && !seat ? (rs.why || (rs.tag ? "nocopy" : null)) : null;
      return { row:r, name:_str(name).trim() || "Unnamed", gone, opening, health, awareness, rolls:_rowRolls(block), seat, unclaimed, seatName:rs ? rs.name || null : null, clashNames:rs && rs.names ? rs.names : [], ties:ord.tied(r), side:_rowSide(e, _sideList(e), r), active:e.status==="running" && e.turn===r.id,
               acted:e.status==="running" && _actedIds(e).includes(r.id),
               from:r.kind==="entry" ? entryLink(packs, r.from) : null,
               kept:r.kind==="entry" && r.kept ? linkName(t, r.kept) : null, conditions, armor, traits, canHit:r.kind==="pc" || !!stand };
    });
    const labels = _rowLabels(e, new Map(rows.map(v=>[v.row.id, v.name])));
    for (const v of rows) v.label = labels.get(v.row.id) || v.name;
    const opening = _isObj(e.opening) && (e.opening.kind==="surprise" || e.opening.kind==="ambush") ? { kind:e.opening.kind, side:e.opening.side, title:sideTitle(e, e.opening.side) } : null;
    return { encounter:e, design:_designRead(e.design), opening, title:encounterTitle(e), by:e.by==="wave" ? "wave" : "person", sides:ord.sides, rows, atReset:e.status==="running" && e.turn===null };
  }


  // The engine's surface, grouped by domain.
  return {
    // Data: lookups by id, paths and formulas the data holds
    D, dataPath, formulaText, creditSymbol, glossary, skillById, advById, disById,
    conditionById, conditionKey, locationById, damageTypeById, damageCategoryById, aberrationById, spellById,
    // The character file: create, load, check, export
    newCharacter, copyCharacter, TRACKER_KINDS, restedCopy, pencilList, formsOf, painLadder, isIntakeId, madeAt, tagFromMade, fileTag, untaggedMatch, tagReading, tagNumber, tagBars, code128Runs, migrate, versionCheck, buildExport,
    statMax, statMaxText, statAtCap, humanMax, statOverCaps, statOverCap, derivedParts, startingCredits,
    // Stats, skills and derived values
    powerLevel, archetype, classification, canBuyAdvantage, archetypeContent, writeInOptions, poolsOf, poolIdFree, newPoolId, addPower, addCustomPower, ownPowers, improvePower, newPower, removePower, statMod, statValue, statTable, baseStatTable, derivedStats, statReading, termSpans, term, word, words, archStatBonus, scalingRow,
    derived, health, sfr, skillLine, skillSum, adjFor, skillRankCap, disciplineCap, disciplineRanks, powerRanks, archetypePowers, powerAllowance,
    powerPool, basePowerState, placeBasePower, powerCpOf, powerCpSpent, powerCpState, buyPowerRank, buyDisciplineRank, optionChoices, setOptionPick, archetypeWeapons, painImmunity,
    feedView, feedGain, feed, goUnfed, goUnrested,
    // Creation: pools, costs, grants and the wizard's checks
    boostsFor, addBoost, canBoost, spendable, statPool, statSpent, statCost, nextStatCost, statBaseTop, statFloor, belowFloor, raiseStatsToFloor, raiseStatsToRequirements, powerShortWhy, skillPool, skillSpent,
    advSpent, disGranted, luckSpent, boostSpent, disciplineSpent, powerRankCost, cp, grants, effectTagsFor, validate,
    // Focused Skills and natural advantages (Decision 134)
    focusedSkillIds, focusedSkillSpec, focusedPicks, toggleFocusedPick, focusedPrice,
    focusedCategoryName, naturalAdvantagePool,
    // Selections and constraints
    optionLock, requirementState, picksFor, setSelection, trimSelections, addPickInPlay, maneuverChecks, attackNotes, checkNotes,
    specializationNeed, specializationIds, specializationChosen, specializationLabel,
    originOptions, originChosen, setOrigin, archetypeLine, originChanges, interventions, intervene, waitingInterventions, useIntervention,
    // Vitals: Pain, LUCK, Sanity, Conditions, taking a hit, recovery
    painState, luckState, sanState, sanLoss, setSanLost, sanBreak, sanRecovery, conditionState, deathState, addCondition, removeCondition, setConditionMarks,
    hlState, armorState, defenses, lastHit, wordFinds, skillFinds, resolveHit, applyHit, hitAsks, naturalArmor, nanomedKit,
    timers, timerStarts, startTimer, endTimer, setConditionRounds,
    limitedUses, useLimited, putBackUse, passFor,
    essenceRoll, naturalHealing, heal, healStep, resolveReset, applyReset, encounterState, encounterStart, encounterEnd, endEffects, sceneConditions, wearAsked, closedEncounter, encounterSummary,
    // Loadout: weapons, gear, armor
    weaponLine, weaponDamage, naturalAttacks, attackMods, setCustomWeapon, catalogLine, addLoadout, weaponModOptions, addWeaponMod, removeWeaponMod, fireWeapon, reloadWeapon, throwWeapon,
    gearLine, carriedGear, useGear, useCharge, rechargeGear, addCustomLoadout, removeLoadout, setWorn, setInUse, setGearSpellMod, spellModChoices, weaponClass, majorRows, setMajorRow,
    upgradeOptions, addUpgrade, removeUpgrade, armorWear, repairArmor,
    // Magic: the Cascade, Aberrations, the Grimoire, starting spells
    cascade, aberrationState, recordAberration, removeAberration,
    spellForms, spellForm, spellNumbers, improvisedSuggestion, improvisedAxes, preparedForms, talismanYield, casting, tolLeft, spellcraft, applyCast, gainExhaustion, restHours, restRate, grimoire, spellPower, spAmounts, spellAttack, addSpell, linkSpell, removeGrimoireRow, formalizing, countCast, setOwnStage, formalizeSpell, heldSpells, holdSpell, releaseSpell,
    runCost, runningPowers, isRunning, runnablePowers, startPower, stopPower, hitAnswers, roundHeals, surgeable, surgePower,
    castingPool, startingSpells, canAddStartingSpell, addStartingSpell,
    // Progression and play: IP, Milestones, sessions, Çredits, panels
    ipState, ipCost, spendIP, grantIP, advantageOffer,
    milestoneState, milestoneLadder, canTakeMinor, majorPrereqs, majorPool, majorOffered, majorListed, majorById, formGrants, takeMilestone, untakeMilestone, minorChoice, takeMinorChoice, addCustomMajor,
    majorChoice, takeMajorChoice, specializationOpening, gainSpecialization, gainedSpecializations,
    logSession, nextMilestoneAt, trainingCost, startTraining, settleTraining, localDay, ipRoll, ipRollTotal, addCredits, skimGear, crankState, crankStart, addCrankRep, crankPayText, crankJob, archPanels, panelMax, chromeAllowed, chromeSan, nci, cyberware, chromeRun, chromeCapacity, chromeCheck, systemFailureCheck, systemFailure, emPulse, emsRestore, clearTimer, chromeSwitch, chromeUse, chromeBill, chromeBillText, chromeHistory, resetTol, resetHp, chromeGrants, calibrateCyberware, chromeUpkeep, maintainCyberware, chromeTrauma, installCyberware, installCatalog, catalogFits, cyberwareCatalog, chromeAttacks, editCyberware, removeCyberware, issuedCyberware, installIssued, panelTracker, adjustPanelTracker, movement,
    // A form (Decision 195): what a toggle is on, what it does, and switching it
    toggleOptions, toggleView, formState, formView, setToggle,
    // Audit trail and undo
    diffChar, recordAction, undoLastAction,
    // The table file (GM mode): create, tell its kind, load, check, edit notes
    newTable, isTableId, fileKind, migrateTable, tableCheck, diffTable, tableActionLabel, recordTableAction, undoTableAction, clearTableActivity, addTableNote, editTableNote, removeTableNote, addNoteCard, editNoteCard, removeNoteCard, removeSessionEntry, sessionNotes, noteGroups, noteTagsInUse, noteCategoriesInUse, tableSearch,
    // Players and seats: a table's characters, kept as copies (Decisions 254, 255)
    addPlayer, editPlayer, removePlayer, importSeat, setSeat, removeSeat, seatFor, seatPicks, seatView, seatCharacter, playerList,
    // The pack file (GM mode): load, check, read, and copy an entry into the cast
    isPackId, migratePack, packCheck, packFilter, packChoices, packTraits, castPackMatch, packEntry, siteProfiles, packSite, packGroups, gmReference, castFromEntry, entryLink,
    // The cast: a stat block read, and a member added, edited, removed, found
    npc, addCastMember, editCastMember, setCastBlock, removeCastMember, castFilter, castAffiliations,
    // Interactions: what passed between the crew and the cast, and who knows it
    addSession, editSession, removeSession, sessionList, sessionTitle, sessionInteractions, sessionOffered,
    addThread, editThread, removeThread, threadList, nextSession, openSession, blockHasNumber, JOURNAL_PARTS,
    offScreenPay, arcDue, closeOutDraft, writeCloseOut, awardTotals,
    addInteraction, editInteraction, removeInteraction, interactionsFor, interactionSentence, crewView, linkName,
    // Places: the gazetteer the book names, and the crew's own places
    gazetteer, gazetteerEntry, PLACE_FROM_KINDS, addPlace, editPlace, removePlace, setPlaceSite, placeSite, placeTitle, placeList, placeLines, placeMet,
    // Factions and clocks: the Faction Tracker as a record, and the counters a faction owns
    FACTION_TYPES, FACTION_TYPE_LABELS, FACTION_ATTENTION, FACTION_STANCES, FACTION_FROM_KINDS, addFaction, editFaction, removeFaction, factionTitle, factionList,
    factionsKeyFor, factionAffiliated, addClock, editClock, removeClock, clocksOn, clocksNearFull,
    // Encounters: who is in one, whose turn it is, and what is still on them
    ENCOUNTER_OBJECTIVES, ENCOUNTER_PROMPTS, addEncounter, editEncounter, addSide, renameSide, setSideRoll, removeSide, sideTitle, removeEncounter, runningEncounter, encounterFor, addToEncounter, encounterTitle, addParticipant, participantFromEntry,
    participantsFromGroup, editParticipant, removeParticipant, participantDamage, participantAddCondition,
    participantRemoveCondition, participantConditionMarks, rowCharacter, startEncounter, nextTurn, setTurn, setOpening, delayTurn, actNow, resolveEncounterReset,
    applyEncounterReset, endEncounter, encounterWrapUp, castHealth, healCast, encounterView, painFor,
    // The hit: an encounter row takes damage the way a character does
    encounterArmor, setRowStats, hpSteps, bodyArmorChoices, rowStatsView, resolveEncounterHit, applyEncounterHit };
})();
/*ENGINE-END*/
