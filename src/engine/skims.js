/* Shadows — the CRANK skims' rules. Pure: no DOM, no dice of its own, no words for a player, and it never changes the run it's given.
   Skims.start(opts) makes a run. Skims.step(run, action) returns { state, events }, and a refused action returns the same
   run with no events. An action that needs dice carries them (action.dice, 1 to 10); Skims.diceFor() says how many.
   Skims.readRun(raw) is the only way a saved run comes back: clean, or null. The numbers and boards are data, under
   resources.crank.skims, and are read when asked for. A run is never on the character.
   The board is always played with the way in at bottom left (0,4) and the vault at top right (4,0). Turning it is the
   screen's business, as it is on paper. */
const Skims = (() => {
  'use strict';
  const data = () => window.SHADOWS_DATA.resources.crank.skims;
  const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];          // north, east, south, west: +1 is a right turn
  const IN = '0,4', VAULT = '4,0';
  const PIECES = { Straight: [0,2], Elbow: [0,1], Cross: [0,1,2,3] };

  const key = (x, y) => x + ',' + y;
  const xy = k => [+k[0], +k[2]];
  const inside = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5;
  const near = (a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };
  const isDie = d => Number.isInteger(d) && d >= 1 && d <= 10;
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  const pick = (n, lo, hi, d) => int(n, lo, hi) ? n : d;
  /* Array.from, so a hole in a list is looked at too. */
  const allDice = (list, n) => Array.isArray(list) && list.length === n && Array.from(list).every(isDie);
  /* A game the data has. hasOwn, because every object inherits a "constructor". */
  const isGame = g => typeof g === 'string' && Object.hasOwn(data().rules, g);
  const pointsFor = (tier, caches) => data().tiers.win[tier - 1] + caches * data().tiers.cache[tier - 1];
  const apFor = d => d <= 3 ? 1 : d <= 7 ? 2 : 3;
  const pieceFor = d => d <= 4 ? 'Straight' : d <= 8 ? 'Elbow' : 'Cross';
  const ports = p => PIECES[p.type].map(d => (d + p.rot) % 4);
  /* Where a Static 5 to 7 lands in Split-Die: 5 and 6 in the middle column, 7 one to its right, on the row above you. */
  const spikeAt = (s, d) => key(d === 7 ? 3 : 2, Math.max(0, xy(s.at)[1] - 1));
  const spikeLands = (s, k) => k !== s.at && k !== VAULT && k !== IN && !s.keys.includes(k) && !s.caches.includes(k);

  function copy(s) {
    const n = { ...s };
    for (const f of ['walls', 'caches', 'keys', 'relays', 'hand', 'stack', 'dice']) if (s[f]) n[f] = s[f].slice();
    for (const f of ['scanners', 'hounds']) if (s[f]) n[f] = s[f].map(o => ({ ...o }));
    if (s.hunters) n.hunters = s.hunters.slice();
    if (s.blocks) n.blocks = { ...s.blocks };
    if (s.pipes) { n.pipes = s.pipes.map(p => ({ ...p })); n.powered = s.powered.slice(); }
    return n;
  }

  function start(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const game = isGame(o.game) ? o.game : 'packet', tier = pick(o.tier, 1, 5, 1), board = pick(o.board, 0, 4, 0);
    const t = tier - 1, r = data().rules[game], b = data().boards[board], at = list => list.map(([x, y]) => key(x, y));
    const s = { game, tier, board, turn: 1, trace: 0, maxTrace: r.trace[t] + pick(o.bonusTrace, 0, 1, 0), buffer: Math.min(3, pick(o.buffer, 0, 5, 0)), held: 0, status: 'ACTIVE' };
    if (game === 'packet') {
      const hand = allDice(o.hand, 6) ? o.hand.slice() : [1, 2, 3, 4, 5, 6];
      return { ...s, hand: hand.sort((x, y) => x - y), stack: data().stacks[t][board].slice(), next: 0, boost: false };
    }
    Object.assign(s, { at: IN, caches: at(b.caches), keys: r.keys ? at(b.keys).slice(0, r.keys[t]) : [], relays: r.relays ? at(b.relays).slice(0, r.relays[t]) : [], got: 0, phase: 'ROLL' });
    s.need = s.keys.length;
    const clear = [...s.keys, ...s.relays];
    if (game === 'ghost') {
      s.scanners = b.scanners.slice(0, r.scanners[t]).map(([x, y, dir]) => ({ x, y, dir, blind: 0 }));
      clear.push(...s.scanners.map(c => key(c.x, c.y)));
      Object.assign(s, { ap: 0, cloaked: false });
    } else if (game === 'hound') {
      s.hounds = [{ x: 4, y: 0, dir: 3, turn: 1 }, { x: 0, y: 0, dir: 1, turn: 3 }].slice(0, r.hounds[t]);
      clear.push(...s.hounds.map(c => key(c.x, c.y)));
      Object.assign(s, { ap: 0, phased: false, blocks: {}, blocksLeft: r.blocks[t] });
    } else if (game === 'split') {
      s.hunters = [VAULT, '2,0'].slice(0, r.hunters[t]);
      clear.push(...s.hunters);
      Object.assign(s, { dice: null, moves: 0, spoof: false, slip: false });
    } else {
      Object.assign(s, { dice: null, pipes: [], powered: [IN], piece: null, stat: 0 });
    }
    s.walls = at(b.walls).slice(0, r.walls[t]).filter(k => !clear.includes(k));
    if (game === 'circuit') s.powered = power(s);
    return s;
  }

  /* ── What the pieces on the board do ── */
  function beams(s, scanners = s.scanners) {
    const out = new Set(), len = data().rules.ghost.beam[s.tier - 1];
    for (const c of scanners) {
      if (c.blind > 0) continue;
      const [dx, dy] = DIRS[c.dir];
      for (let i = 1; i <= len; i++) {
        const k = key(c.x + dx * i, c.y + dy * i);
        if (!inside(c.x + dx * i, c.y + dy * i) || s.walls.includes(k)) break;
        out.add(k);
      }
    }
    return out;
  }
  /* Where the beams will be when this turn ends, which is when you're checked. */
  const danger = s => beams(s, s.scanners.map(c => ({ ...c, dir: (c.dir + 1) % 4 })));
  function houndPath(s, h) {
    let { x, y, dir } = h; const path = [];
    for (let i = 0; i < data().rules.hound.speed[s.tier - 1]; i++) {
      let moved = false;
      for (let t = 0; t < 4 && !moved; t++) {
        const nx = x + DIRS[dir][0], ny = y + DIRS[dir][1], k = key(nx, ny);
        if (inside(nx, ny) && !s.walls.includes(k) && !s.blocks[k]) { x = nx; y = ny; path.push(k); moved = true; }
        else dir = (dir + h.turn) % 4;
      }
      if (!moved) break;
    }
    return { x, y, dir, path };
  }
  /* A tracer's way to you: the longer gap first, sideways on a tie, through anything. */
  function huntPath(s, h) {
    const [px, py] = xy(s.at), path = []; let [x, y] = xy(h);
    for (let i = 0; i < data().rules.split.speed[s.tier - 1] && (x !== px || y !== py); i++) {
      const dx = px - x, dy = py - y;
      if (Math.abs(dx) >= Math.abs(dy) && dx) x += Math.sign(dx); else y += Math.sign(dy);
      path.push(key(x, y));
    }
    return path;
  }
  function power(s) {
    const lit = [IN], open = k => {
      if (k === IN || s.relays.includes(k)) return PIECES.Cross;
      const p = s.pipes.find(p => p.k === k); return p ? ports(p) : [];
    };
    for (let i = 0; i < lit.length; i++) {
      const [x, y] = xy(lit[i]);
      for (const d of open(lit[i])) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = key(nx, ny);
        if (!inside(nx, ny) || lit.includes(k) || s.walls.includes(k)) continue;
        if (k === VAULT || open(k).includes((d + 2) % 4)) lit.push(k);
      }
    }
    return lit;
  }

  /* ── What you can do ── */
  function diceFor(s, type) {
    if (s.status !== 'ACTIVE') return 0;
    if (type === 'ROLL' && s.phase === 'ROLL') return s.game === 'ghost' || s.game === 'hound' ? 1 : 2;
    if (type === 'REROLL' && s.game === 'split' && s.phase === 'ASSIGN' && s.buffer > 0) return 2;
    if (type === 'SPIKE' && s.phase === 'SPIKE') return 2;
    return 0;
  }
  /* Squares a tap does something to, by what it does. */
  function targets(s, placing) {
    const out = {};
    if (s.status !== 'ACTIVE' || s.game === 'packet') return out;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const k = key(x, y), wall = s.walls.includes(k);
      if (s.game === 'circuit') { if (s.phase === 'PLACE' && k !== IN && k !== VAULT && !wall && !s.relays.includes(k)) out[k] = 'PLACE'; continue; }
      const adj = near(k, s.at);
      if (s.game === 'ghost' && s.phase === 'ACT' && adj) {
        const c = s.scanners.find(c => key(c.x, c.y) === k);
        if (c) { if (s.ap >= 2) out[k] = 'SCRAMBLE'; } else if (!wall && s.ap >= 1) out[k] = 'MOVE';
      }
      if (s.game === 'hound' && s.phase === 'ACT') {
        if (placing) { if (s.blocksLeft > 0 && !wall && !s.blocks[k] && k !== s.at && k !== VAULT && !s.keys.includes(k) && !s.hounds.some(h => key(h.x, h.y) === k)) out[k] = 'BLOCK'; }
        else if (adj && s.ap >= 1 && !wall && !s.blocks[k]) out[k] = 'MOVE';
      }
      if (s.game === 'split' && s.phase === 'MOVE' && adj) {
        if (wall && s.spoof) out[k] = 'ERASE'; else if (s.moves > 0 && (!wall || s.slip)) out[k] = 'MOVE';
      }
    }
    return out;
  }

  function step(prev, a) {
    const no = { state: prev, events: [] };
    if (!prev || !a || prev.status !== 'ACTIVE' || !isGame(prev.game)) return no;
    const s = copy(prev), events = [], say = (code, x) => { events.push({ code, ...x }); };
    const t = s.tier - 1, tiers = data().tiers, r = data().rules[s.game], want = diceFor(s, a.type);
    if (want && !allDice(a.dice, want)) return no;
    const done = () => {
      if (s.status === 'ACTIVE' && s.trace >= s.maxTrace) { s.status = 'BURNOUT'; s.points = 0; say('burnout'); }
      return { state: s, events };
    };
    const win = () => { s.status = 'WIN'; s.points = pointsFor(s.tier, s.held); say('win', { points: s.points }); return { state: s, events }; };
    const spend = () => { s.buffer--; };
    const land = k => {                                  // step onto a square and take what's there
      s.at = k;
      if (s.caches.includes(k)) { s.caches = s.caches.filter(c => c !== k); s.held++; say('cache', { points: tiers.cache[t] }); }
      if (s.keys.includes(k)) { s.keys = s.keys.filter(c => c !== k); s.got++; say('key', { got: s.got, need: s.need }); }
      if (k === VAULT) { if (s.keys.length === 0) return win(); say('locked', { left: s.keys.length }); }
      return null;
    };
    const hit = typeof a.at === 'string' ? targets(s, a.type === 'BLOCK')[a.at] : undefined;   // a list of one square reads as its name

    /* Jack out: hold both caches and one is yours. Otherwise you leave with nothing. */
    if (a.type === 'JACK') {
      s.status = 'OUT'; s.points = s.held >= 2 ? tiers.cache[t] : 0; say('out', { points: s.points }); return { state: s, events };
    }
    if (a.type === 'PURGE') {
      if (s.game === 'packet' || s.game === 'hound' || !s.buffer || !s.trace) return no;
      spend(); s.trace--; say('purge'); return done();
    }

    if (s.game === 'packet') {
      const lock = s.stack[s.next];
      if (a.type === 'BOOST' && s.buffer && !s.boost) { spend(); s.boost = true; say('boost'); return done(); }
      if (a.type === 'SWAP' && s.buffer && s.next + 1 < s.stack.length) {
        spend(); [s.stack[s.next], s.stack[s.next + 1]] = [s.stack[s.next + 1], lock]; say('swap'); return done();
      }
      if (a.type !== 'PLAY' || !Number.isInteger(a.card) || !isDie(s.hand[a.card])) return no;
      const card = s.hand[a.card], total = card + (s.boost ? 3 : 0), zero = card === 1 && lock >= 8;
      s.hand.splice(a.card, 1); s.boost = false; s.next++; s.turn++;
      if (zero || total >= lock) { say('beat', { card, total, lock, zero }); if (card === 5 && s.trace) { s.trace--; say('scrub'); } }
      else { s.trace++; say('lost', { card, total, lock }); }
      if (s.trace < s.maxTrace && s.next === s.stack.length) return win();
      return done();
    }

    if (s.game === 'ghost' || s.game === 'hound') {
      if (a.type === 'ROLL' && want) { s.ap = apFor(a.dice[0]); s.phase = 'ACT'; if (s.game === 'ghost') s.cloaked = false; else s.phased = false; say('ap', { die: a.dice[0], ap: s.ap }); return done(); }
      if (s.phase !== 'ACT') return no;
      if (a.type === 'MOVE' && hit === 'MOVE') {
        s.ap--;
        if (s.game === 'ghost' && !s.cloaked && beams(s).has(a.at)) { s.trace++; say('crossed'); if (s.trace >= s.maxTrace) { s.at = a.at; return done(); } }
        return land(a.at) || done();
      }
    }
    if (s.game === 'ghost') {
      if (a.type === 'SCRAMBLE' && hit === 'SCRAMBLE') { s.ap -= 2; s.scanners.find(c => key(c.x, c.y) === a.at).blind = 2; say('scramble'); return done(); }
      if (a.type === 'CLOAK' && s.ap >= 1 && !s.cloaked) { s.ap--; s.cloaked = true; say('cloak'); return done(); }
      if (a.type === 'BUFFER_AP' && s.buffer) { spend(); s.ap++; say('extra'); return done(); }
      if (a.type !== 'END') return no;
      for (const c of s.scanners) c.dir = (c.dir + 1) % 4;
      if (beams(s).has(s.at)) { if (s.cloaked) say('unseen'); else { s.trace += 2; say('seen'); } }
      for (const c of s.scanners) if (c.blind) c.blind--;
    } else if (s.game === 'hound') {
      if (a.type === 'BLOCK' && hit === 'BLOCK') { s.blocks[a.at] = 2; s.blocksLeft--; say('block'); return done(); }
      if (a.type === 'BUFFER_BLOCK' && s.buffer) { spend(); s.blocksLeft++; say('extraBlock'); return done(); }
      if (a.type === 'PHASE' && s.buffer && !s.phased) { spend(); s.phased = true; if (s.trace) s.trace--; say('phase'); return done(); }
      if (a.type !== 'END') return no;
      for (const h of s.hounds) {
        const p = houndPath(s, h); Object.assign(h, { x: p.x, y: p.y, dir: p.dir });
        if (p.path.includes(s.at)) { if (s.phased) say('through'); else { s.trace += 2; say('caught'); } }
      }
      for (const k of Object.keys(s.blocks)) if (--s.blocks[k] <= 0) delete s.blocks[k];
    }
    if (s.game === 'ghost' || s.game === 'hound') {      // the end of a turn
      s.trace++; say('clock'); s.turn++; s.phase = 'ROLL'; s.ap = 0; return done();
    }

    if (s.game === 'split') {
      const endTurn = () => { Object.assign(s, { phase: 'ROLL', moves: 0, spoof: false, slip: false, dice: null }); s.turn++; };
      if ((a.type === 'ROLL' && want) || (a.type === 'REROLL' && want)) {
        if (a.type === 'REROLL') spend();
        s.dice = a.dice.slice(); s.phase = 'ASSIGN'; say('rolled', { dice: s.dice }); return done();
      }
      if (a.type === 'ASSIGN' && s.phase === 'ASSIGN' && (a.signal === 0 || a.signal === 1)) {
        const sig = s.dice[a.signal], stat = s.dice[1 - a.signal];
        if (stat <= 4) { s.trace++; say('drag', { die: stat }); }
        else if (stat <= 7) { const k = spikeAt(s, stat); if (spikeLands(s, k) && !s.walls.includes(k)) { s.walls.push(k); say('spike', { die: stat, at: k }); } else say('fizzle', { die: stat }); }
        else {
          say('hunt', { die: stat });
          s.hunters = s.hunters.map(h => { const end = huntPath(s, h).pop() || h; if (end === s.at) { s.trace += 2; say('hunted'); } return end; });
        }
        s.moves = sig <= 3 ? 1 : sig <= 7 ? 2 : sig <= 9 ? 1 : 2; s.spoof = sig === 8 || sig === 9; s.slip = sig === 10; s.phase = 'MOVE';
        say('signal', { die: sig, moves: s.moves, spoof: s.spoof, slip: s.slip }); return done();
      }
      if (s.phase !== 'MOVE') return no;
      if (a.type === 'SPOOF' && s.spoof && s.trace) { s.trace--; s.spoof = false; say('spoofTrace'); return done(); }
      if (a.type === 'ERASE' && hit === 'ERASE') { s.walls = s.walls.filter(k => k !== a.at); s.spoof = false; say('erase'); return done(); }
      if (a.type === 'MOVE' && hit === 'MOVE') { s.moves--; return land(a.at) || done(); }
      if (a.type === 'END') { endTurn(); return done(); }
      return no;
    }

    /* Circuit Breach */
    if (a.type === 'ROLL' && want) { s.dice = a.dice.slice(); s.phase = 'ASSIGN'; say('rolled', { dice: s.dice }); return done(); }
    if (a.type === 'ASSIGN' && s.phase === 'ASSIGN' && (a.signal === 0 || a.signal === 1)) {
      s.piece = pieceFor(s.dice[a.signal]); s.stat = s.dice[1 - a.signal]; s.phase = 'PLACE'; say('piece', { die: s.dice[a.signal], piece: s.piece });
      if (!Object.keys(targets(s)).length) { say('boxed'); s.trace = s.maxTrace; }   // nowhere left to lay it
      return done();
    }
    if (a.type === 'PLACE' && hit === 'PLACE') {
      s.pipes = s.pipes.filter(p => p.k !== a.at); s.pipes.push({ k: a.at, type: s.piece, rot: pick(a.rot, 0, 3, 0) });
      s.powered = power(s);
      for (const c of s.caches.filter(c => s.powered.includes(c))) { s.caches = s.caches.filter(k => k !== c); s.held++; say('cache', { points: tiers.cache[t] }); }
      if (s.powered.includes(VAULT)) return win();
      const loose = s.pipes.find(p => !s.powered.includes(p.k)), next = () => { s.phase = 'ROLL'; s.dice = null; s.turn++; };
      if (s.stat <= r.clean[t]) { say('clean', { die: s.stat }); next(); }
      else if (s.stat <= 5) { s.trace++; say('drag', { die: s.stat }); next(); }
      else if (s.tier >= 4 && loose) { s.pipes = s.pipes.filter(p => p !== loose); s.walls.push(loose.k); say('zap', { die: s.stat, at: loose.k }); next(); }
      else { s.phase = 'SPIKE'; say('surge', { die: s.stat }); }
      return done();
    }
    if (a.type === 'SPIKE' && want) {                    // two d10: 1–2 is the first column or row, 9–10 the last
      const k = key(Math.ceil(a.dice[0] / 2) - 1, Math.ceil(a.dice[1] / 2) - 1);
      if (k === VAULT || s.powered.includes(k) || s.relays.includes(k)) { s.trace++; say('feedback', { at: k }); }
      else if (s.walls.includes(k) || s.caches.includes(k)) say('fizzle', {});
      else { s.pipes = s.pipes.filter(p => p.k !== k); s.walls.push(k); say('spike', { at: k }); }
      s.phase = 'ROLL'; s.dice = null; s.turn++; return done();
    }
    return no;
  }

  /* The Interface check before a run: 'fail', 'pass' (+1 Buffer or +1 Trace) or 'crit' (both). A 10 rolls again. */
  function check(tier, bonus, dice) {
    const rolled = Array.isArray(dice) ? dice.filter(isDie) : [];
    const total = rolled.reduce((n, d) => n + d, 0) + (Number.isInteger(bonus) ? bonus : 0), diff = data().tiers.diff[pick(tier, 1, 5, 1) - 1];
    return { total, diff, result: total < diff ? 'fail' : rolled[0] === 10 || total >= diff + 5 ? 'crit' : 'pass' };
  }

  /* ── A saved run ──
     A file or a browser's storage is untrusted. The run is built the way start() builds it, then each field start() makes is
     checked and copied over. Nothing else is taken, and points, got and powered are worked out. */
  const STATUS = ['ACTIVE', 'WIN', 'BURNOUT', 'OUT'];
  const PHASES = { ghost: ['ROLL', 'ACT'], hound: ['ROLL', 'ACT'], split: ['ROLL', 'ASSIGN', 'MOVE'], circuit: ['ROLL', 'ASSIGN', 'PLACE', 'SPIKE'] };
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isSquare = k => typeof k === 'string' && /^[0-4],[0-4]$/.test(k);
  const isPiece = p => typeof p === 'string' && Object.hasOwn(PIECES, p);
  const squares = v => Array.isArray(v) && Array.from(v).every(isSquare);
  const listOf = (v, n, ok) => Array.isArray(v) && v.length === n && Array.from(v).every(o => isObj(o) && ok(o));
  const fromOwn = (v, own) => squares(v) && v.every(k => own.includes(k)) && new Set(v).size === v.length;
  const sorted = list => list.slice().sort((x, y) => x - y).join();

  function readPacket(s, raw, live) {
    const { stack, hand, next, boost } = raw;
    if (!Array.isArray(stack) || !Array.from(stack).every(Number.isInteger) || sorted(stack) !== sorted(s.stack)) return false;
    if (!int(next, 0, s.stack.length) || (live && next === s.stack.length) || !allDice(hand, 6 - next)) return false;
    if (s.held !== 0 || typeof boost !== 'boolean') return false;
    Object.assign(s, { stack: stack.slice(), hand: hand.slice(), next, boost });
    return true;
  }
  function readGrid(s, raw) {
    const { phase, caches, keys, walls, at, ap, dice } = raw, game = s.game;
    if (!PHASES[game].includes(phase)) return false;
    if (!fromOwn(caches, s.caches) || caches.length + s.held !== s.caches.length || !fromOwn(keys, s.keys)) return false;
    if (!squares(walls) || walls.includes(IN) || walls.includes(VAULT)) return false;
    if (!isSquare(at) || (game !== 'split' && walls.includes(at)) || (game === 'circuit' && at !== IN)) return false;
    Object.assign(s, { phase, at, caches: caches.slice(), keys: keys.slice(), walls: walls.slice(), got: s.need - keys.length });

    if (game === 'ghost') {
      const { scanners, cloaked } = raw;
      if (!listOf(scanners, s.scanners.length, c => int(c.dir, 0, 3) && int(c.blind, 0, 2))) return false;
      if (!int(ap, 0, 6) || typeof cloaked !== 'boolean') return false;
      s.scanners = s.scanners.map((c, i) => ({ ...c, dir: scanners[i].dir, blind: scanners[i].blind }));
      Object.assign(s, { ap, cloaked });
    } else if (game === 'hound') {
      const { hounds, phased, blocks, blocksLeft } = raw;
      if (!listOf(hounds, s.hounds.length, h => int(h.x, 0, 4) && int(h.y, 0, 4) && int(h.dir, 0, 3))) return false;
      if (!isObj(blocks) || !Object.entries(blocks).every(([k, v]) => isSquare(k) && int(v, 1, 2))) return false;
      if (!int(ap, 0, 3) || !int(blocksLeft, 0, 4) || typeof phased !== 'boolean') return false;
      s.hounds = s.hounds.map((h, i) => ({ ...h, x: hounds[i].x, y: hounds[i].y, dir: hounds[i].dir }));
      Object.assign(s, { ap, phased, blocksLeft, blocks: Object.fromEntries(Object.entries(blocks)) });
    } else {
      if (phase === 'ROLL' ? dice != null : !allDice(dice, 2)) return false;
      s.dice = phase === 'ROLL' ? null : dice.slice();
      if (game === 'split') {
        const { hunters, moves, spoof, slip } = raw;
        if (!squares(hunters) || hunters.length !== s.hunters.length || !int(moves, 0, 2) || typeof spoof !== 'boolean' || typeof slip !== 'boolean') return false;
        Object.assign(s, { hunters: hunters.slice(), moves, spoof, slip });
      } else {
        const { pipes, piece, stat } = raw;
        if (!Array.isArray(pipes) || !listOf(pipes, pipes.length, p => isSquare(p.k) && isPiece(p.type) && int(p.rot, 0, 3))) return false;
        if (new Set(pipes.map(p => p.k)).size !== pipes.length) return false;
        if (pipes.some(p => p.k === IN || p.k === VAULT || walls.includes(p.k) || s.relays.includes(p.k))) return false;   // nowhere PLACE lays one
        if (!(piece === null || isPiece(piece)) || !int(stat, 0, 10) || (phase === 'PLACE' && !(piece && stat))) return false;
        Object.assign(s, { pipes: pipes.map(({ k, type, rot }) => ({ k, type, rot })), piece, stat });
        s.powered = power(s);
      }
    }
    return true;
  }
  function readRun(raw) {
    try {
      if (!isObj(raw)) return null;
      const { game, tier, board, status, maxTrace, trace, turn, buffer, held } = raw;
      if (!isGame(game) || !int(tier, 1, 5) || !int(board, 0, 4) || !STATUS.includes(status)) return null;
      const s = start({ game, tier, board }), live = status === 'ACTIVE';
      if (maxTrace !== s.maxTrace && maxTrace !== s.maxTrace + 1) return null;
      if (!int(trace, 0, maxTrace + 4) || (live && trace >= maxTrace) || !int(turn, 1, 9999) || !int(buffer, 0, 3) || !int(held, 0, 2)) return null;
      Object.assign(s, { status, maxTrace, trace, turn, buffer, held });
      if (!(game === 'packet' ? readPacket(s, raw, live) : readGrid(s, raw))) return null;
      if (!live) s.points = status === 'WIN' ? pointsFor(tier, held) : status === 'OUT' && held >= 2 ? data().tiers.cache[tier - 1] : 0;
      return s;
    } catch { return null; }
  }

  return {
    get GAMES() { return data().games; },
    get TIERS() { return data().tiers; },
    get RULES() { return data().rules; },
    get STACKS() { return data().stacks; },
    get BOARDS() { return data().boards; },
    DIRS, PIECES, IN, VAULT, key, xy, inside, ports, pieceFor, pointsFor, spikeAt, start, step, readRun, targets, diceFor, beams, danger, houndPath, huntPath, power, check,
  };
})();
