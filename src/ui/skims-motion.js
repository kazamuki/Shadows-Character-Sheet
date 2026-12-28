/* The CRANK skims' motion (order SK3). Each press draws the finished page first, then art moves from where it was, once, and
   is gone: your mark, the enemies along the paths they really take, the dice, the cable, the Trace, the end of a run. It holds no
   state and measures nothing: the run before and after say what moved, and a redraw takes a running beat with its elements.
   Buttons, cards and nodes never move, and moving art never takes a tap. Every call into here is made through skimMoves()
   (skims.js), so reduced motion plays none of it and a beat that breaks can't stop a run. */
const SkimMotion = (() => {
  'use strict';
  const S = Skims, C = SkimArt.C, OUT = 'cubic-bezier(.16,1,.3,1)', NS = 'http://www.w3.org/2000/svg';
  /* Milliseconds, in the order's words. `at` is the start of something after the press. */
  const MS = { open: 420, die: 240, dieGap: 50, rings: 180, ringsAt: 120, move: 200, moveHit: 140, passHit: 120, turn: 280, node: 80, run: 400,
    ring: 380, pick: 300, land: 220, twist: 140, seat: 140, step: 80, current: 320, short: 160, fade: 100, cell: 400, cellGap: 60, cleared: 350,
    route: 600, core: 360, coreAt: 480, dim: 100, dark: 160, path: [180, 620], lamp: 80, back: 200, pause: 120, total: 980, spread: 45, tile: 240 };
  const spin = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [4 - y, x]; return [x, y]; };
  /* Two ways to start one. go: something arriving, which waits hidden through its delay. flick: a flash over something already
     there, which waits as the page stands. Neither holds anything after it ends, so what's left is the drawn page. */
  const go = (el, frames, ms, delay = 0, easing = OUT) => el && el.animate ? el.animate(frames, { duration: ms, delay, easing, fill: 'backwards' }) : null;
  const flick = (el, frames, ms, delay = 0, easing = OUT) => { const an = go(el, frames, ms, delay, easing); if (an) an.effect.updateTiming({ fill: 'none' }); return an; };
  const slideFrom = (x, y) => [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }];
  const jump = [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .4 }, { transform: 'none' }];

  /* The live cable, from the way in outward: each node, how many cables along it is, and the one that feeds it. `powered` is
     in that order, so the first fed neighbour listed is the shortest way the current came. */
  function flow(s) {
    const open = k => k === S.IN || s.relays.includes(k) ? [0, 1, 2, 3] : S.ports(s.pipes.find(p => p.k === k)), out = [];
    for (const k of s.powered) {
      const [x, y] = S.xy(k), from = out.find(o => {
        const d = S.DIRS.findIndex(([i, j]) => S.key(x - i, y - j) === o.k);
        return d >= 0 && o.k !== S.VAULT && open(o.k).includes(d) && (k === S.VAULT || open(k).includes((d + 2) % 4));
      });
      out.push({ k, from, d: from ? from.d + 1 : 0 });
    }
    return out;
  }

  /* a and b: the run before the press and after it. events: every one between. turnBy: how the board is turned. trail: your route. */
  function play(box, { a, b, events, turnBy: q, trail }) {
    const room = box.querySelector('svg.room'); if (!room || typeof room.animate !== 'function' || a.game !== b.game) return;
    const has = c => events.find(e => e.code === c), one = s => room.querySelector(s), every = s => [...room.querySelectorAll(s)];
    const at = k => spin(S.xy(k), q).map(v => 50 + v * 100);
    const wire = b.game === 'circuit', pk = b.game === 'packet', you = one('.you');
    const marked = el => { el.setAttribute('class', 'beat'); el.setAttribute('pointer-events', 'none'); el.setAttribute('aria-hidden', 'true'); return el; };
    /* Extra art, from the bottom: flood squares and sliding copies, then rings, so a hit is never covered. */
    const add = (tag, attrs) => {
      const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]);
      room.insertBefore(marked(el), tag === 'rect' ? one('circle.beat') : null); return el;
    };
    const flash = (el, frames, ms, delay, ease) => { const an = flick(el, frames, ms, delay, ease); if (an) an.onfinish = () => el.remove(); else el.remove(); };
    const ring = (x, y, color, delay = 0, r = 40) => {
      const origin = `${x}px ${y}px`, harm = color === C.harm;
      flash(add('circle', { cx: x, cy: y, r, fill: 'none', stroke: color, 'stroke-width': 7, opacity: 0 }), [
        { transform: 'scale(.8)', transformOrigin: origin, opacity: 1, stroke: harm ? '#fff' : color, strokeWidth: 12 },     // white first, so it shows on a magenta grid
        { transform: 'scale(1.3)', transformOrigin: origin, opacity: 1, stroke: color, strokeWidth: 9, offset: .55 },
        { transform: 'scale(1.5)', transformOrigin: origin, opacity: 0, stroke: color, strokeWidth: 5 }], MS.ring, delay, 'ease-out');
    };
    /* A piece slides as a copy on top of the board: in its own node it would pass under every node drawn after it. The real
       one shows as it lands. */
    const glide = (el, frames, ms, easing) => {
      if (!el) return;
      const copy = marked(el.parentNode.cloneNode(true));
      room.insertBefore(copy, one('.beat'));
      go(el, [{ opacity: 0 }, { opacity: 0 }], ms);
      const an = go(copy.firstChild, frames, ms, 0, easing); if (an) an.onfinish = () => copy.remove(); else copy.remove();
    };
    const icon = (name, delay) => go(box.querySelector(`.sk-got[aria-label$="${name}"] .ico`), jump, MS.pick, delay);
    let hit = 0;                                                               // when the harm lands

    /* a roll: its dice land, then what they opened lights */
    if (has('ap') || has('rolled')) box.querySelectorAll('.sk-say .die, .sk-split .die').forEach((d, i) =>
      go(d, [{ transform: 'translateY(-10px) rotate(-100deg) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], MS.die, (i % 2) * MS.dieGap));
    if (has('ap') || has('signal')) every('.ring').forEach(r => go(r, [{ opacity: 0 }, {}], MS.rings, MS.ringsAt, 'ease-out'));

    /* Packet War: your mark moves up the line, the Cipher it passed is marked, the next one shows */
    if (pk && b.next !== a.next) {
      const where = s => s.status === 'WIN' ? 104 + s.stack.length * 62 + 6 - 58 : 104 + s.next * 62 - 47;    // as the corridor draws it
      const me = where(b), was = where(a);
      glide(you, slideFrom(was - me, 0), MS.move); hit = MS.passHit;
      if (b.status !== 'WIN') for (const p of every('.route')) go(p, [{ strokeDasharray: `${me} ${me}`, strokeDashoffset: me - was }, { strokeDasharray: `${me} ${me}`, strokeDashoffset: 0 }], MS.move);
      go(every('.gone')[a.next], [{ opacity: 0 }, { opacity: 1 }], MS.land, hit, 'ease-out');
      go(every('.shut')[1], [{ opacity: .15 }, { opacity: 1 }], MS.land, hit, 'ease-out');
      if (has('lost')) ring(104 + a.next * 62, 116, C.harm, hit, 30);
    }
    /* a move: your mark slides one node and your route lights behind it */
    if (b.at && a.at !== b.at) {
      const [x, y] = at(a.at), [X, Y] = at(b.at); glide(you, slideFrom(x - X, y - Y), MS.move);
      const len = (trail.length - 1) * 100;
      for (const p of every('.route')) go(p, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: 100 }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], MS.move);
      hit = MS.moveHit;
      if (has('key')) { ring(X, Y, C.go, hit); icon('keys', hit); }
    }
    if (has('cache')) { if (!wire) ring(...at(b.at), C.vi, hit); icon('caches', wire ? MS.seat : hit); }

    /* the end of a turn: what's hunting you takes its go, then it lands */
    if (b.scanners && has('clock')) { every('.turns').forEach(e => go(e, [{ transform: 'rotate(-90deg)' }, { transform: 'none' }], MS.turn)); hit = has('seen') ? MS.turn : 0; }
    const run = (el, path) => {                                               // along the nodes it really crosses, at a steady pace
      if (!el || path.length < 2) return 0;
      const [X, Y] = at(path[path.length - 1]), ms = Math.min(MS.run, MS.node * (path.length - 1));
      glide(el, path.map(k => { const [x, y] = at(k); return { transform: `translate(${x - X}px,${y - Y}px)` }; }), ms, 'linear');
      return ms;
    };
    if (b.hounds && has('clock')) a.hounds.forEach((h, i) => {
      const path = [S.key(h.x, h.y), ...S.houndPath(a, h).path], ms = run(one('.d' + i), path), n = path.indexOf(b.at, 1);
      if (n > 0 && has('caught')) hit = Math.max(hit, ms * n / (path.length - 1));
    });
    if (b.hunters && has('hunt')) a.hunters.forEach((h, i) => {
      const path = [h, ...S.huntPath(a, h)], ms = run(one('.h' + i), path);
      if (has('hunted') && path[path.length - 1] === b.at) hit = Math.max(hit, ms);      // only one that reaches you
    });

    /* cable: it seats, then the current runs out from the way in */
    const won = b.status === 'WIN', live = k => every(`[data-cell="${k}"] .live`), cables = wire ? flow(b) : [];
    const laid = wire ? b.pipes.find(p => !a.pipes.some(o => o.k === p.k && o.type === p.type && o.rot === p.rot)) : null;
    if (wire) {
      if (laid) go(one(`[data-cell="${laid.k}"] .pipe`), [{ transform: 'scale(1.25)' }, { transform: 'none' }], MS.seat);
      const fresh = cables.filter(c => !a.powered.includes(c.k));
      hit = laid ? MS.seat : 0;
      if (!won && fresh.length) {
        const first = Math.min(...fresh.map(c => c.d)), deep = Math.max(...fresh.map(c => c.d)) - first;
        const gap = Math.min(MS.step, (b.status === 'BURNOUT' ? MS.short : MS.current) / Math.max(1, deep));
        for (const c of fresh) {
          const when = MS.seat + (c.d - first) * gap;
          live(c.k).forEach(w => go(w, [{ opacity: 0 }, { opacity: 1 }], MS.fade, when, 'linear'));
          if (a.caches.includes(c.k)) ring(...at(c.k), C.vi, when);
        }
        hit = MS.seat + deep * gap + MS.fade;
      }
      const fb = has('feedback'); if (fb) ring(...at(fb.at), C.harm, hit);
    }
    /* a firewall or a block drops into place */
    if (!pk) for (const k of [...b.walls, ...Object.keys(b.blocks || {})]) if (!a.walls.includes(k) && !(a.blocks && a.blocks[k]))
      for (const e of every(`[data-cell="${k}"] .wall`)) go(e, [{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], MS.land, wire ? hit : 0);
    if (has('scramble')) { const c = b.scanners.find((s, i) => s.blind > a.scanners[i].blind); if (c) ring(...at(S.key(c.x, c.y)), C.go); }   // already blind: no ring
    if (has('erase')) { const k = a.walls.find(w => !b.walls.includes(w)); if (k) ring(...at(k), C.go); }

    /* the Trace: each segment it gains flashes as the harm lands; a cleared one takes the green line a heal gets */
    const cells = [...box.querySelectorAll('.sk-meter i')], bar = box.querySelector('.sk-meter div');
    for (let i = a.trace, n = 0; i < Math.min(b.trace, b.maxTrace); i++, n++)
      flick(cells[i], [{ backgroundColor: '#fff', boxShadow: `0 0 16px 2px ${C.fill}` }, { boxShadow: '0 0 16px 2px transparent' }], MS.cell, hit + n * MS.cellGap, 'ease-out');
    if (b.trace < a.trace) go(bar, [{ boxShadow: `0 0 0 2px ${C.gr}` }, { boxShadow: '0 0 0 2px transparent' }], MS.cleared, 0, 'ease-out');
    if (you && ['crossed', 'seen', 'caught', 'hunted'].some(has)) ring(...at(b.at), C.harm, hit);
    if (won) win(); else if (b.status === 'BURNOUT') burned();

    /* The hit shows first. Then the flood spreads a node at a time from what went wrong. */
    function burned() {
      const fb = has('feedback');
      const from = pk ? [104 + a.next * 62, 116] : at(!wire ? b.at : fb ? fb.at : laid ? laid.k : S.IN);
      const W = pk ? 104 + b.stack.length * 62 + 6 + 56 : 500, H = pk ? 230 : 500, step = pk ? 62 : 100, tall = pk ? 230 : 100;
      const t = hit + MS.pause, list = [];
      for (let x = 0; x < W; x += step) for (let y = 0; y < H; y += tall)
        list.push([x, y, Math.round((Math.abs(x + step / 2 - from[0]) + (pk ? 0 : Math.abs(y + tall / 2 - from[1]))) / step)]);
      const most = Math.max(...list.map(s => s[2])), gap = Math.min(MS.spread, (MS.total - MS.tile - t) / most);
      for (const [x, y, d] of list)
        flash(add('rect', { x, y, width: Math.min(step, W - x), height: tall, fill: 'url(#sk-tiles)', opacity: 0 }), [{ opacity: .95 }, { opacity: .76, offset: .5 }, { opacity: 0 }], MS.tile, t + d * gap, 'ease-out');
      go(one('.flood'), [{ opacity: 0 }, { opacity: .62 }], most * gap + 200, t, 'linear');
    }

    /* Your route lights from the way in to the core, then the core rings. */
    function win() {
      let core = MS.coreAt;
      if (wire) {
        const [t0, t1] = MS.path, path = [];
        for (let c = cables.find(c => c.k === S.VAULT).from; c && c.k !== S.IN; c = c.from) path.unshift(c.k);
        core = t1;
        /* all the live cable goes dark but the way in, and each node lights again in its turn: its own fade ends at t + ms */
        const light = (k, t, ms) => {
          const end = t + ms, was = a.powered.includes(k) ? 1 : 0;
          const frames = (lit, dark, full) => [{ opacity: lit, offset: 0 }, { opacity: lit, offset: MS.dim / end }, { opacity: dark, offset: MS.dark / end }, { opacity: dark, offset: t / end }, { opacity: full, offset: 1 }];
          live(k).forEach(w => go(w, frames(was, 0, 1), end, 0, 'linear'));
          every(`[data-cell="${k}"] .pipe`).forEach(w => go(w, frames(1, .3, 1), end, 0, 'linear'));
          if (a.caches.includes(k)) ring(...at(k), C.vi, Math.min(t, MS.total - MS.ring));
        };
        path.forEach((k, i) => light(k, t0 + i * (t1 - t0 - MS.lamp) / Math.max(1, path.length - 1), MS.lamp));
        for (const c of cables) if (c.k !== S.IN && c.k !== S.VAULT && !path.includes(c.k)) light(c.k, core, MS.back);
      } else {
        const len = pk ? 104 + b.stack.length * 62 + 6 : (trail.length - 1) * 100;
        for (const p of every('.route')) go(p, [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }], MS.route, 0, 'cubic-bezier(.4,0,.2,1)');
      }
      go(one('.halo'), [{ opacity: 0, strokeWidth: 44 }, { opacity: 1, strokeWidth: 7 }], MS.core, core);
      go(one('.core'), [{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: .35 }, { transform: 'none' }], MS.core, core);
      flick(box.querySelector('.sk-big'), [{ color: C.go, textShadow: `0 0 14px ${C.go}` }, {}], MS.core, core, 'ease-out');
    }
  }
  /* Start: the board opens out from the way in, where you stand. */
  function open(box, turnBy) {
    const room = box.querySelector('svg.room'); if (!room || typeof room.animate !== 'function') return;
    if (box.querySelector('.sk-g-packet')) { go(room, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], MS.open); return; }
    const [x, y] = spin(S.xy(S.IN), turnBy).map(v => 10 + v * 20);
    go(room, [{ clipPath: `circle(8% at ${x}% ${y}%)` }, { clipPath: `circle(150% at ${x}% ${y}%)` }], MS.open, 0, 'ease-out');
  }
  /* A cable you're turning, on the board and in the message. */
  const twist = box => box.querySelectorAll('.room .draft, .sk-say .ico>*').forEach(e => go(e, [{ transform: 'rotate(-90deg)' }, { transform: 'none' }], MS.twist));
  return { play, open, twist, MS };
})();
