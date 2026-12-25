/* CRANK skims: the rules, v12. No DOM, no dice of its own, and it never changes the state it's given.
   Skims.start(opts) makes a run. Skims.step(state, action) returns { state, events }, and a refused action returns the same
   state with no events. An action that needs dice carries them (action.dice, 1 to 10); Skims.diceFor() says how many.
   The board is always played with the way in at bottom left (0,4) and the vault at top right (4,0). Turning it is the
   screen's business, as it is on paper. */
globalThis.Skims = (() => {
  'use strict';
  const VERSION = 'v12';
  const GAMES = [
    { id: 'packet', name: 'Packet War', roll: '1–2' }, { id: 'ghost', name: 'Ghost Sweep', roll: '3–4' },
    { id: 'hound', name: 'Hunter-Killer', roll: '5–6' }, { id: 'split', name: 'Split-Die Breach', roll: '7–8' },
    { id: 'circuit', name: 'Circuit Breach', roll: '9–10' }
  ];
  /* Trace ticks every turn in Ghost Sweep and Hound. A beam costs 1 to step into and 2 to finish a turn in. */
  /* Every list below runs T1 to T5. */
  const TIERS = {
    name: ['Novice', 'Competent', 'Skilled', 'Expert', 'Legendary'],
    win: [25, 75, 200, 500, 1000], cache: [15, 25, 50, 100, 250], diff: [12, 12, 15, 20, 25]
  };
  const RULES = {
    packet: { trace: [2, 2, 2, 2, 2] },
    ghost: { trace: [5, 4, 4, 4, 3], keys: [0, 1, 1, 2, 2], walls: [2, 3, 4, 4, 4], scanners: [2, 2, 3, 4, 4], beam: [2, 2, 3, 3, 3] },
    hound: { trace: [4, 4, 3, 3, 3], keys: [0, 0, 1, 2, 2], walls: [3, 4, 4, 5, 5], hounds: [1, 2, 2, 2, 2], speed: [2, 3, 3, 5, 6], blocks: [1, 1, 1, 1, 0] },
    split: { trace: [3, 3, 3, 2, 2], keys: [1, 1, 1, 2, 2], walls: [3, 4, 5, 5, 6], hunters: [1, 2, 2, 2, 2], speed: [2, 3, 3, 3, 4] },
    circuit: { trace: [5, 5, 5, 5, 5], walls: [3, 4, 4, 5, 5], relays: [2, 2, 1, 1, 0], clean: [2, 2, 0, 0, 0] }
  };
  const STACKS = [
    [[3,4,5,3,5],[2,5,4,4,5],[4,3,5,4,5],[3,5,3,5,5],[4,4,4,4,5]],
    [[4,5,6,4,5,5],[3,6,5,5,5,5],[5,4,6,5,4,5],[4,6,4,6,4,5],[5,5,5,4,5,5]],
    [[5,6,7,5,6,6],[4,7,6,6,6,6],[6,5,7,6,5,6],[5,7,5,7,5,6],[6,5,6,5,6,6]],
    [[6,7,8,6,7,7],[5,8,7,7,7,6],[7,6,8,7,6,7],[6,8,6,8,6,7],[7,6,7,6,7,7]],
    [[7,8,9,7,8,9],[6,9,8,8,9,8],[8,7,9,8,8,8],[7,9,7,9,8,8],[8,8,8,7,9,8]]
  ];
  /* BP2 and BP5 had a firewall at (2,4) that sealed the vault off at the higher tiers. It's at (4,4) now. */
  const BOARDS = [
    { id: 'BP1', name: 'Metro Core Transit Relay', place: 'Central City', walls: [[1,2],[3,2],[2,0],[2,4],[0,1],[4,3]], caches: [[0,3],[3,0]], keys: [[2,2],[1,3]], relays: [[2,2],[3,1]], scanners: [[0,2,1],[4,2,3],[1,0,2],[3,4,0]] },
    { id: 'BP2', name: 'Covenant Medical Clinical Ledger', place: 'Liberty Yards', walls: [[1,1],[3,3],[1,3],[4,2],[0,2],[4,4]], caches: [[0,3],[4,1]], keys: [[2,2],[3,1]], relays: [[1,2],[3,2]], scanners: [[2,0,2],[0,1,1],[4,3,3],[2,4,0]] },
    { id: 'BP3', name: 'Hyde Dynomat Discreet Node', place: 'Neo Jersey', walls: [[1,2],[3,2],[3,3],[0,1],[4,3],[1,4]], caches: [[0,3],[4,1]], keys: [[2,1],[2,3]], relays: [[2,2],[3,1]], scanners: [[0,2,1],[4,2,3],[1,0,2],[3,4,0]] },
    { id: 'BP4', name: 'Atlantix Freight Manifest', place: 'Southside Consortium', walls: [[2,1],[2,3],[3,3],[1,1],[4,2],[0,2]], caches: [[0,3],[4,1]], keys: [[1,2],[3,2]], relays: [[2,2],[3,1]], scanners: [[0,1,1],[4,3,3],[3,0,2],[1,4,0]] },
    { id: 'BP5', name: 'Garden State Black-Manifest', place: 'Daedalus Belt', walls: [[1,1],[2,2],[1,3],[0,1],[4,4],[4,3]], caches: [[0,3],[3,0]], keys: [[3,2],[2,3]], relays: [[2,3],[3,1]], scanners: [[2,0,2],[0,2,1],[4,2,3],[3,4,0]] }
  ];
  const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];          // north, east, south, west: +1 is a right turn
  const IN = '0,4', VAULT = '4,0';
  const PIECES = { Straight: [0,2], Elbow: [0,1], Cross: [0,1,2,3] };

  const key = (x, y) => x + ',' + y;
  const xy = k => [+k[0], +k[2]];
  const inside = (x, y) => x >= 0 && x < 5 && y >= 0 && y < 5;
  const near = (a, b) => { const [ax, ay] = xy(a), [bx, by] = xy(b); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };
  const isDie = d => Number.isInteger(d) && d >= 1 && d <= 10;
  const pick = (n, lo, hi, d) => Number.isInteger(n) && n >= lo && n <= hi ? n : d;
  const pointsFor = (tier, caches) => TIERS.win[tier - 1] + caches * TIERS.cache[tier - 1];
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

  function start(o = {}) {
    const game = RULES[o.game] ? o.game : 'packet', tier = pick(o.tier, 1, 5, 1), board = pick(o.board, 0, 4, 0);
    const t = tier - 1, r = RULES[game], b = BOARDS[board], at = list => list.map(([x, y]) => key(x, y));
    const s = { game, tier, board, turn: 1, trace: 0, maxTrace: r.trace[t] + pick(o.bonusTrace, 0, 1, 0), buffer: Math.min(3, pick(o.buffer, 0, 5, 0)), held: 0, status: 'ACTIVE' };
    if (game === 'packet') {
      const hand = Array.isArray(o.hand) && o.hand.length === 6 && o.hand.every(isDie) ? o.hand.slice() : [1, 2, 3, 4, 5, 6];
      return { ...s, hand: hand.sort((x, y) => x - y), stack: STACKS[t][board].slice(), next: 0, boost: false };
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
    const out = new Set(), len = RULES.ghost.beam[s.tier - 1];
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
    for (let i = 0; i < RULES.hound.speed[s.tier - 1]; i++) {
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
    for (let i = 0; i < RULES.split.speed[s.tier - 1] && (x !== px || y !== py); i++) {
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
    if (!prev || !a || prev.status !== 'ACTIVE') return no;
    const s = copy(prev), events = [], say = (code, x) => { events.push({ code, ...x }); };
    const t = s.tier - 1, r = RULES[s.game], want = diceFor(s, a.type);
    if (want && !(Array.isArray(a.dice) && a.dice.length === want && a.dice.every(isDie))) return no;
    const done = () => {
      if (s.status === 'ACTIVE' && s.trace >= s.maxTrace) { s.status = 'BURNOUT'; s.points = 0; say('burnout'); }
      return { state: s, events };
    };
    const win = () => { s.status = 'WIN'; s.points = pointsFor(s.tier, s.held); say('win', { points: s.points }); return { state: s, events }; };
    const spend = () => { s.buffer--; };
    const land = k => {                                  // step onto a square and take what's there
      s.at = k;
      if (s.caches.includes(k)) { s.caches = s.caches.filter(c => c !== k); s.held++; say('cache', { points: TIERS.cache[t] }); }
      if (s.keys.includes(k)) { s.keys = s.keys.filter(c => c !== k); s.got++; say('key', { got: s.got, need: s.need }); }
      if (k === VAULT) { if (s.keys.length === 0) return win(); say('locked', { left: s.keys.length }); }
      return null;
    };
    const hit = targets(s, a.type === 'BLOCK')[a.at];

    /* Jack out: hold both caches and one is yours. Otherwise you leave with nothing. */
    if (a.type === 'JACK') {
      s.status = 'OUT'; s.points = s.held >= 2 ? TIERS.cache[t] : 0; say('out', { points: s.points }); return { state: s, events };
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
      if (a.type !== 'PLAY' || !isDie(s.hand[a.card])) return no;
      const card = s.hand[a.card], total = card + (s.boost ? 3 : 0), zero = card === 1 && lock >= 8;
      s.hand.splice(a.card, 1); s.boost = false; s.next++; s.turn++;
      if (zero || total >= lock) { say('beat', { card, total, lock, zero }); if (card === 5 && s.trace) { s.trace--; say('scrub'); } }
      else { s.trace++; say('lost', { card, total, lock }); }
      if (s.trace < s.maxTrace && s.next === s.stack.length) return win();
      return done();
    }

    if (s.game === 'ghost' || s.game === 'hound') {
      if (a.type === 'ROLL' && want) { s.ap = apFor(a.dice[0]); s.phase = 'ACT'; s.cloaked = s.phased = false; say('ap', { die: a.dice[0], ap: s.ap }); return done(); }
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
      for (const c of s.caches.filter(c => s.powered.includes(c))) { s.caches = s.caches.filter(k => k !== c); s.held++; say('cache', { points: TIERS.cache[t] }); }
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
    const total = dice.reduce((n, d) => n + d, 0) + bonus, diff = TIERS.diff[tier - 1];
    return { total, diff, result: total < diff ? 'fail' : dice[0] === 10 || total >= diff + 5 ? 'crit' : 'pass' };
  }

  return { VERSION, GAMES, TIERS, RULES, STACKS, BOARDS, DIRS, PIECES, IN, VAULT, key, xy, inside, ports, pieceFor, pointsFor, spikeAt, start, step, targets, diceFor, beams, danger, houndPath, huntPath, power, check };
})();
