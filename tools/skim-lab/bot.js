/* Players for the balance runs. 'good' plans one turn ahead and spends Buffer when it has to. 'careless' takes the shortest
   way and never spends any. Neither looks past the turn it's on, so a sharp player can beat 'good'. */
globalThis.SkimBot = (() => {
  'use strict';
  const S = globalThis.Skims, d10 = () => 1 + Math.floor(Math.random() * 10), roll = n => Array.from({ length: n }, d10);

  /* Fewest squares from here, through every key still out, to the vault. Walls count, passing things don't. */
  function trip(s, from = s.at, keys = s.keys) {
    const dist = { [from]: 0 }, q = [from];
    const solid = new Set(s.walls); if (s.scanners) for (const c of s.scanners) solid.add(S.key(c.x, c.y));
    for (let i = 0; i < q.length; i++) { const [x, y] = S.xy(q[i]); for (const [dx, dy] of S.DIRS) { const k = S.key(x + dx, y + dy); if (S.inside(x + dx, y + dy) && !(k in dist) && !solid.has(k)) { dist[k] = dist[q[i]] + 1; q.push(k); } } }
    if (!keys.length) return dist[S.VAULT] ?? 30;
    return Math.min(...keys.map(k => k in dist ? dist[k] + trip(s, k, keys.filter(j => j !== k)) : 30));
  }
  /* Pipes still to lay, given what's already down. */
  function pipesLeft(s) {
    const best = {}, q = [[0, S.IN, -1]]; let out = 30;
    const pipe = Object.fromEntries(s.pipes.map(p => [p.k, S.ports(p)]));
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]); const [c, k, side] = q.shift(), id = k + '/' + side;
      if (best[id] <= c) continue; best[id] = c;
      if (k === S.VAULT) { out = c; break; }
      const [x, y] = S.xy(k), free = k === S.IN || s.relays.includes(k);
      for (let d = 0; d < 4; d++) {
        const nx = x + S.DIRS[d][0], ny = y + S.DIRS[d][1], nk = S.key(nx, ny);
        if (d === side || !S.inside(nx, ny) || s.walls.includes(nk)) continue;
        q.push([c + (free || (pipe[k] && pipe[k].includes(side) && pipe[k].includes(d)) ? 0 : 1), nk, (d + 2) % 4]);
      }
    }
    return out;
  }
  const PACE = { ghost: () => 1.6, hound: () => 1.4, split: () => 1, circuit: () => 0.7 };
  function worth(s, good) {
    if (s.status === 'WIN') return 1e6; if (s.status !== 'ACTIVE') return -1e6;
    const far = s.game === 'circuit' ? pipesLeft(s) * 1.7 : trip(s);
    if (!good) return -far;
    let v = (s.maxTrace - s.trace + s.buffer * 0.9 - far / 1.9 * PACE[s.game](s)) * 10 - far;
    if (s.blocksLeft) v += s.blocksLeft * 4;
    if (s.hunters) for (const h of s.hunters) { const [a, b] = S.xy(h), [c, d] = S.xy(s.at); if (Math.abs(a - c) + Math.abs(b - d) <= S.RULES.split.speed[s.tier - 1]) v -= 5; }
    return v;
  }
  /* Everything you could do from here to the end of the turn; returns the first move of the best line. */
  function plan(s, good) {
    let best = null, top = -Infinity; const seen = new Set();
    const visit = (st, first) => {
      const over = st.status !== 'ACTIVE' || st.phase === 'ROLL' || st.phase === 'SPIKE';
      if (over) { const v = worth(st, good); if (v > top) { top = v; best = first; } return; }
      const id = [st.at, st.ap, st.moves, st.buffer, st.trace, st.phase, st.cloaked, st.phased, st.spoof, st.blocksLeft, st.keys, st.walls.length, st.blocks && Object.keys(st.blocks), st.scanners && st.scanners.map(c => c.blind)].join('|');
      if (seen.has(id)) return; seen.add(id);
      const acts = Object.entries(S.targets(st)).map(([at, type]) => ({ type, at }));
      if (st.phase === 'ASSIGN') acts.push({ type: 'ASSIGN', signal: 0 }, { type: 'ASSIGN', signal: 1 });
      if (st.phase === 'ACT' || st.phase === 'MOVE') acts.push({ type: 'END' });
      if (good) {
        if (st.game === 'ghost') acts.push({ type: 'CLOAK' }, { type: 'BUFFER_AP' });
        if (st.game === 'split') acts.push({ type: 'SPOOF' });
        if (st.game === 'hound') {
          acts.push({ type: 'PHASE' });
          const paths = st.hounds.map(h => S.houndPath(st, h).path).filter(p => p.includes(st.at));
          if (paths.length) { if (!st.blocksLeft) acts.push({ type: 'BUFFER_BLOCK' }); for (const p of paths) for (const at of p) acts.push({ type: 'BLOCK', at }); }
        }
        if (st.trace >= st.maxTrace - 2) acts.push({ type: 'PURGE' });
      }
      for (const a of acts) { const n = S.step(st, a); if (n.state !== st) visit(n.state, first || a); }
    };
    visit(s, null); return best || { type: 'END' };
  }
  function planPipe(s, good) {
    let best = null, top = -Infinity;
    for (const signal of [0, 1]) {
      const st = S.step(s, { type: 'ASSIGN', signal }).state, stat = st.stat, t = s.tier - 1;
      for (const at of Object.keys(S.targets(st))) for (let rot = 0; rot < (st.piece === 'Cross' ? 1 : st.piece === 'Straight' ? 2 : 4); rot++) {
        const n = S.step(st, { type: 'PLACE', at, rot }).state;
        let v = worth(n, good); if (good && n.phase === 'SPIKE') v -= 4;
        if (v > top) { top = v; best = [{ type: 'ASSIGN', signal }, { type: 'PLACE', at, rot }]; }
      }
    }
    return best || [{ type: 'ASSIGN', signal: 0 }];
  }
  /* Packet War: fewest losses against the locks you can see, taking the hidden ones as the tier's average. */
  function planCard(s, full) {
    const all = S.STACKS[s.tier - 1].flat(), mean = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
    const locks = s.stack.map((v, i) => full || i <= s.next + 1 ? v : mean), memo = {};
    const go = (hand, i, buf, trace) => {
      if (trace >= s.maxTrace) return [-100 + i]; if (i === locks.length) return [10 - trace + buf * 0.1];
      const id = hand + '|' + i + '|' + buf + '|' + trace; if (memo[id]) return memo[id];
      let best = [-1e9];
      hand.forEach((c, n) => { if (c === hand[n - 1]) return; for (const b of buf ? [0, 1] : [0]) {
        const ok = c + b * 3 >= locks[i] || (c === 1 && locks[i] >= 8); if (b && (!ok || c >= locks[i])) continue;
        const v = go(hand.filter((_, j) => j !== n), i + 1, buf - b, ok ? Math.max(0, trace - (c === 5 ? 1 : 0)) : trace + 1)[0]; if (v > best[0]) best = [v, n, b];
      } });
      return memo[id] = best;
    };
    return go(s.hand, s.next, s.buffer, s.trace);
  }
  function play(o, skill = 'good') {
    const good = skill !== 'careless', act = a => { const n = S.step(s, a); if (n.state === s) throw Error('refused ' + JSON.stringify([a, s])); s = n.state; };
    let s = S.start({ ...o, board: o.board ?? Math.floor(Math.random() * 5), hand: roll(6) }), guard = 0;
    while (s.status === 'ACTIVE') {
      if (++guard > 400) throw Error('stuck ' + JSON.stringify(s));
      if (s.game === 'packet') {
        if (!good) { act({ type: 'PLAY', card: Math.floor(Math.random() * s.hand.length) }); continue; }
        const [, card, boost] = planCard(s, skill === 'best'); if (boost) act({ type: 'BOOST' }); act({ type: 'PLAY', card });
      } else if (s.phase === 'ROLL') act({ type: 'ROLL', dice: roll(S.diceFor(s, 'ROLL')) });
      else if (s.phase === 'SPIKE') act({ type: 'SPIKE', dice: roll(2) });
      else if (s.game === 'circuit') { while (good && s.buffer && s.trace >= s.maxTrace - 1) act({ type: 'PURGE' }); for (const a of planPipe(s, good)) if (s.status === 'ACTIVE') act(a); }
      else act(plan(s, good));
    }
    return s;
  }
  return { play, trip, pipesLeft };
})();
