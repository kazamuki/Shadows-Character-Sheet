/* The lab's motion for a turn, on the drawings in src/ui/skims-art.js. The app holds still until SK3, which starts from this. */
globalThis.SkimMotion = (() => {
  'use strict';
  const S = Skims;
  const spin = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [4 - y, x]; return [x, y]; };
  const P = v => 50 + v * 100;
  /* ── what moves ── */
  const still = globalThis.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  function move(root, a, b, q) {
    if (still.matches || !root || !a || a.game !== b.game) return;
    const all = s => root.querySelectorAll(s), at = k => spin(S.xy(k), q).map(P), slide = (el, from, to, ms = 300) => { if (!el || from === to) return; const [x, y] = at(from), [X, Y] = at(to); el.animate([{ transform: `translate(${x - X}px,${y - Y}px)` }, { transform: 'none' }], { duration: ms, easing: EASE }); };
    if (b.game === 'packet') { if (a.next !== b.next) for (const e of all('.you')) e.animate([{ transform: 'translate(-62px,0)' }, { transform: 'none' }], { duration: 320, easing: EASE }); }
    else {
      slide(all('.you')[0], a.at, b.at);
      if (b.scanners && a.scanners[0].dir !== b.scanners[0].dir) for (const e of all('.turns')) e.animate([{ transform: 'rotate(-90deg)' }, { transform: 'none' }], { duration: 350, easing: EASE });
      (b.hunters || []).forEach((h, i) => slide(all('.h' + i)[0], a.hunters[i], h, 350));
      if (b.hounds && b.turn !== a.turn) a.hounds.forEach((h, i) => { const el = all('.d' + i)[0], path = [S.key(h.x, h.y), ...S.houndPath(a, h).path], [X, Y] = at(path[path.length - 1]); if (el && path.length > 1) el.animate(path.map(k => { const [x, y] = at(k); return { transform: `translate(${x - X}px,${y - Y}px)` }; }), { duration: Math.min(620, 150 * path.length), easing: 'linear' }); });
      for (const k of b.walls) if (!a.walls.includes(k)) for (const e of all(`[data-cell="${k}"] .wall`)) e.animate([{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE });
      if (b.powered) for (const k of b.powered) if (!a.powered.includes(k)) for (const e of all(`[data-cell="${k}"] .wire`)) e.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 350, easing: EASE });
    }
    if (b.status !== a.status) { for (const e of all('.flood')) e.animate([{ opacity: 0 }, { opacity: .85, offset: .25 }, { opacity: .3, offset: .45 }, { opacity: .62 }], { duration: 480 }); for (const e of all('.halo')) e.animate([{ opacity: 0, strokeWidth: 60 }, { opacity: 1, strokeWidth: 7 }], { duration: 450, easing: EASE }); }
  }
  return move;
})();
