/* The lab's drawings: a dark network, square by square. A scanner's grid is what hurts you. Cyan is you and what you can do,
   magenta is harm, green is the vault, gold is what you spend or hold, violet is a cache. No rules in here. */
globalThis.SkimArt = (() => {
  'use strict';
  const S = globalThis.Skims;
  const C = { harm: '#D36FB3', fill: '#BC489A', cy: '#1BBBC4', cyHi: '#8CE6EA', gr: '#71C388', go: '#F2C94C', vi: '#B47AD0', rail: '#4163AE', edge: '#4F72B8', dim: '#8C97B5', ink: '#060A16', night: '#0D1731', text: '#E7E7E7' };
  const spin = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [4 - y, x]; return [x, y]; };
  const P = v => 50 + v * 100;
  const g = (x, y, body, cls = '', rot = 0) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}"><g class="${cls}">${body}</g></g>`;

  /* ── things in the room, each drawn around 0,0 in a 100 square ── */
  /* What you look like in there. The ring stays; the mark inside is yours to pick. */
  const ln = (d, w = 5.5) => `<path d="${d}" fill="none" stroke="${C.cy}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, sh = d => `<path d="${d}" fill="${C.cy}"/>`;
  const MARKS = [
    ['Prompt', ln('M-14 -11L-3 0 -14 11M3 12H15', 6)],
    ['Cursor', sh('M-10 -18L16 5 5 7 11 18 3 22 -3 11 -10 18Z')],
    ['Hash', ln('M-6 -16L-10 16M10 -16L6 16M-16 -6H16M-16 7H16', 5)],
    ['Branch', ln('M-9 -8V9M-9 6Q9 5 9 -6', 5) + `<g fill="${C.ink}" stroke="${C.cy}" stroke-width="4"><circle cx="-9" cy="-13" r="5"/><circle cx="-9" cy="13" r="5"/><circle cx="9" cy="-11" r="5"/></g>`],
    ['Moon', sh('M6 -19A19 19 0 1 0 17 11A16 16 0 0 1 6 -19Z')],
    ['Moth', sh('M0 -7L-21 -14Q-22 3 -7 5Q-15 10 -10 18Q-3 17 0 9Q3 17 10 18Q15 10 7 5Q22 3 21 -14Z') + ln('M-2 -10L-7 -19M2 -10L7 -19', 2.5)]
  ];
  const YOU = (m, veiled) => `<path d="M-38 0H-30M30 0H38M0 -38V-30M0 30V38" stroke="${C.cy}" stroke-width="9"/><circle r="30" fill="${C.ink}" stroke="${C.cy}" stroke-width="5"${veiled ? ' stroke-dasharray="7 6"' : ''}/>${(MARKS[m] || MARKS[0])[1]}`;
  const HUNTER = `<path d="M0 -41L9 -20 29 -29 20 -9 41 0 20 9 29 29 9 20 0 41 -9 20 -29 29 -20 9 -41 0 -20 -9 -29 -29 -9 -20Z" fill="${C.fill}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><circle r="17" fill="${C.ink}"/><circle r="8" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 -14V-5M0 14V5M-14 0H-5M14 0H5" stroke="#fff" stroke-width="3"/>`;
  /* A chip with legs and jaws. The jaws point where it goes next. Its number stays upright. */
  const KILLER = `<path d="M-27 -2H-38M-27 11H-39M-26 24H-37M27 -2H38M27 11H39M26 24H37" stroke="${C.harm}" stroke-width="5"/><path d="M-4 -15L-12 -44 -29 -20 -27 26 -12 37H12L27 26 29 -20 12 -44 4 -15Z" fill="${C.fill}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-20 -13L-9 -6M20 -13L9 -6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  const core1 = (n, x = 0, y = 0) => `<circle cx="${x}" cy="${y}" r="13" fill="${C.ink}"/><text x="${x}" y="${y + 6.5}" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text>`;
  const PROBE = blind => { const c = blind ? C.dim : C.fill; return `<path d="M-23 -5H-31M-23 7H-31M-23 19H-31M23 -5H31M23 7H31M23 19H31M-10 29V37M0 29V37M10 29V37" stroke="${c}" stroke-width="5"/><rect x="-23" y="-15" width="46" height="45" rx="5" fill="${C.ink}" stroke="${c}" stroke-width="6"/><circle cy="7" r="8" fill="${blind ? C.dim : '#fff'}"/>${blind ? `<path d="M-15 -8L15 22M15 -8L-15 22" stroke="${C.text}" stroke-width="4"/>` : `<path d="M-13 -23Q0 -32 13 -23M-22 -31Q0 -46 22 -31" stroke="#F3B9DF" stroke-width="5" fill="none" stroke-linecap="round"/>`}`; };
  const KEY = `<path d="M0 -31L27 -15.5V15.5L0 31 -27 15.5V-15.5Z" fill="#2B2611" stroke="${C.go}" stroke-width="5" stroke-linejoin="round"/><g transform="translate(-5 0) scale(.92)" fill="none" stroke="${C.go}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="-6" r="7"/><path d="M2 0H19M12 0V7M19 0V7"/></g>`;
  const CASE = `<path d="M-25 -32H9L25 -16V32H-25Z" fill="#3C2350" stroke="${C.vi}" stroke-width="5" stroke-linejoin="round"/><path d="M-14 -24V-12M-4 -24V-12M6 -24V-12" stroke="${C.vi}" stroke-width="5"/><path d="M0 -3L12 9 0 23 -12 9Z" fill="${C.vi}"/>`;
  const VAULT = open => { const c = open ? '#143222' : C.gr; return `<path d="M0 -42L36 -21V21L0 42 -36 21V-21Z" fill="${open ? C.gr : '#14291F'}" stroke="${C.gr}" stroke-width="6" stroke-linejoin="round"/><path d="M-19 -14V14Q0 27 19 14V-14M-19 0Q0 13 19 0" fill="none" stroke="${c}" stroke-width="5"/><ellipse cy="-14" rx="19" ry="8" fill="${open ? C.gr : '#14291F'}" stroke="${c}" stroke-width="5"/>`; };
  const LOCK = `<g transform="translate(25 25)"><circle r="17" fill="${C.ink}"/><path d="M-6 -1V-6Q-6 -11 0 -11Q6 -11 6 -6V-1" fill="none" stroke="${C.go}" stroke-width="3.5"/><rect x="-9" y="-2" width="18" height="13" rx="2" fill="${C.go}"/></g>`;
  const DOOR = `<path d="M-42 -42H42V30H24V42H-24V30H-42Z" fill="#101B38" stroke="${C.dim}" stroke-width="5" stroke-linejoin="round"/><path d="M-27 -42V-28M-14 -42V-28M0 -42V-28M14 -42V-28M27 -42V-28" stroke="${C.dim}" stroke-width="5"/>`;
  const WALL = `<rect x="-48" y="-48" width="96" height="96" fill="url(#brick)" stroke="${C.edge}" stroke-width="4"/>`;
  const BLOCK = left => `<rect x="-38" y="-20" width="76" height="54" rx="3" fill="${C.ink}" stroke="${C.go}" stroke-width="4"/><path d="M-38 -2H38M-38 16H38M-12 -20V-2M14 -20V-2M-24 -2V16M1 -2V16M26 -2V16M-12 16V34M14 16V34" stroke="${C.go}" stroke-width="3"/>${Array.from({ length: left }, (_, i) => `<circle cx="${(i - (left - 1) / 2) * 15}" cy="-32" r="5" fill="${C.go}"/>`).join('')}`;
  const RELAY = lit => `<path d="M0 -50V50M-50 0H50" stroke="${lit ? C.cy : C.edge}" stroke-width="15"/><rect x="-25" y="-25" width="50" height="50" rx="5" fill="${C.ink}" stroke="${lit ? C.cy : C.edge}" stroke-width="6"/><path d="M5 -16L-9 3H0L-5 16L9 -3H0Z" fill="${lit ? C.cyHi : C.edge}"/>`;
  const PIPE = (p, live, draft) => { const arms = S.ports(p).map(d => `M0 0${['V-50', 'H50', 'V50', 'H-50'][d]}`).join(''), c = live ? C.cy : C.dim; return `<path d="${arms}" stroke="${C.ink}" stroke-width="27" stroke-linejoin="round" fill="none"/><path class="wire" pathLength="1" d="${arms}" stroke="${c}" stroke-width="${draft ? 15 : 17}" fill="none"${draft ? ' stroke-dasharray=".09 .05"' : ''}/>${live && !draft ? `<path d="${arms}" stroke="${C.cyHi}" stroke-width="4" fill="none"/>` : ''}<circle r="12" fill="${draft ? C.ink : c}" stroke="${c}" stroke-width="4"/>`; };
  const DEFS = `<defs><pattern id="tiles" width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill="#84367A"/><path d="M0 0H25V25" fill="none" stroke="#BE63A6" stroke-width="1.5"/></pattern><pattern id="brick" width="32" height="24" x="2" y="2" patternUnits="userSpaceOnUse"><rect width="32" height="24" fill="#0F1B3A"/><path d="M1 1H29V9H1ZM-15 13H13V21H-15ZM17 13H45V21H17Z" fill="#1F3568"/></pattern><pattern id="code" width="20" height="18" patternUnits="userSpaceOnUse"><rect width="20" height="18" fill="#0F1B3A"/><path d="M4 3V8M10 3V8M14 3H18V8H14ZM2 12H6V17H2ZM11 12V17M17 12V17" fill="none" stroke="#3A5CA8" stroke-width="1.6"/></pattern><clipPath id="floor"><rect width="500" height="500"/></clipPath></defs>`;
  const cost = (n, x, y, now) => `<g class="cost"><circle cx="${x}" cy="${y}" r="19" fill="${now ? C.fill : C.ink}" stroke="${C.harm}" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="21" font-weight="700" fill="#fff">+${n}</text></g>`;

  /* How far a scanner's beam runs, `turn` quarter turns from now. */
  function reach(s, c, turn) {
    const d = (c.dir + turn) % 4, [dx, dy] = S.DIRS[d], len = S.RULES.ghost.beam[s.tier - 1]; let n = 0;
    if (!c.blind) while (n < len) { const x = c.x + dx * (n + 1), y = c.y + dy * (n + 1); if (!S.inside(x, y) || s.walls.includes(S.key(x, y))) break; n++; }
    return { d, n };
  }

  /* A grid over every square a scanner is on now: a soft line under a bright one. */
  function lasers({ n, d }) {
    const end = -n * 100 - 43; let p = '';
    for (const x of [-43, -21.5, 0, 21.5, 43]) p += `M${x / 4.3} -40L${x} -57V${end}`;
    for (let y = -57; y >= end - 1; y -= (-57 - end) / (n * 4)) p += `M-43 ${y.toFixed(1)}H43`;
    return `<path d="${d}" fill="${C.fill}" opacity=".2"/><path d="${p}" fill="none" stroke="${C.fill}" stroke-width="7" opacity=".45"/><path d="${p}" fill="none" stroke="#F08CCB" stroke-width="2"/>`;
  }

  /* this one ends the run */
  const burns = (x, y) => { const X = Math.max(34, Math.min(466, x)); return `<g><rect x="${X - 31}" y="${y - 14}" width="62" height="27" rx="4" fill="${C.fill}" stroke="#fff" stroke-width="2"/><text x="${X}" y="${y + 6}" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">Burns</text></g>`; };
  /* what a tap does, in a word, on the thing it does it to */
  const verb = (text, x, y, c) => { const w = text.length * 9.6 + 14, X = Math.max(w / 2 + 3, Math.min(497 - w / 2, x)); return `<g><rect x="${X - w / 2}" y="${y - 13}" width="${w}" height="25" rx="4" fill="${C.ink}" stroke="${c}" stroke-width="2"/><text x="${X}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="600" fill="#fff">${text}</text></g>`; };
  const DOES = { MOVE: ['Move', 'tap to move'], SCRAMBLE: ['Scramble: 2', 'tap to scramble, 2 actions'], ERASE: ['Erase', 'tap to erase'], BLOCK: ['', 'tap to block'], PLACE: ['', 'tap to lay cable'] };

  /* a small magenta die: this happens if that die is the one that hurts you */
  const tag = (n, x, y) => `<g transform="translate(${x - 23} ${y - 25}) scale(1.06)">${dieArt(n, true)}</g>`;

  /* s: the run. o: { q quarter turns, hits what a tap does, trail where you've been, draft a pipe not laid, hunter its name } */
  function board(s, o) {
    const q = o.q, at = k => spin(S.xy(k), q).map(P), pos = (x, y) => spin([x, y], q).map(P), dir = d => (d + q) % 4;
    const over = s.status !== 'ACTIVE', wire = s.game === 'circuit', beam = s.game === 'ghost' && !s.cloaked && !over ? S.beams(s) : new Set(), soon = s.game === 'ghost' && !s.cloaked && !over ? S.danger(s) : new Set();
    let out = DEFS + `<rect width="500" height="500" fill="${C.ink}"/>`, top = '';
    if (s.status === 'BURNOUT') out += '<rect class="flood" width="500" height="500" fill="url(#tiles)" opacity=".62"/>';
    out += `<path d="${[1, 2, 3, 4].map(i => `M${i * 100} 0V500M0 ${i * 100}H500`).join('')}" stroke="#15234A" stroke-width="1.5"/>`;
    /* the lines in the floor */
    const open = k => !s.walls.includes(k); let rails = '', stops = '';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const k = S.key(x, y); if (!open(k)) continue; const [X, Y] = at(k);
      stops += wire ? `<circle cx="${X}" cy="${Y}" r="6" fill="${C.ink}" stroke="${C.rail}" stroke-width="5"/>` : `<rect x="${X - 12}" y="${Y - 12}" width="24" height="24" rx="4" fill="${C.ink}" stroke="${C.rail}" stroke-width="5"/><rect x="${X - 4}" y="${Y - 4}" width="8" height="8" fill="${C.rail}"/>`;
      if (!wire) for (const [dx, dy] of [[1, 0], [0, 1]]) { const n = S.key(x + dx, y + dy); if (S.inside(x + dx, y + dy) && open(n)) { const [A, B] = at(n); rails += `M${X} ${Y}L${A} ${B}`; } }
    }
    out += `<path d="${rails}" stroke="${C.rail}" stroke-width="13"/><path d="${rails}" stroke="${C.ink}" stroke-width="8"/><path d="${rails}" stroke="${C.rail}" stroke-width="3"/>${stops}`;
    /* light */
    if (s.scanners) {
      const cone = (c, t) => { const { d, n } = reach(s, c, t); return n ? { n, d: `M-10 -40L-43 -57V${-n * 100 - 43}H43V-57L10 -40Z`, r: dir(d) * 90 } : null; };
      out += '<g clip-path="url(#floor)">';
      for (const c of s.scanners) { const n = cone(c, 1), [X, Y] = pos(c.x, c.y); if (n && !s.cloaked && !over) out += g(X, Y, `<path d="${n.d}" fill="${C.fill}" fill-opacity=".1" stroke="${C.harm}" stroke-width="3" stroke-dasharray="10 8"/>`, '', n.r); }
      for (const c of s.scanners) { const n = cone(c, 0), [X, Y] = pos(c.x, c.y); if (n) out += g(X, Y, `<g opacity="${s.cloaked ? .35 : 1}">${lasers(n)}</g>`, 'turns', n.r); }
      out += '</g>';
    }
    if (!wire && o.trail.length > 1) { const p = o.trail.map(k => at(k).join(' ')).join('L'); out += `<path d="M${p}" stroke="${C.cy}" stroke-width="9" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path class="flow" d="M${p}" stroke="${C.cyHi}" stroke-width="4" fill="none" stroke-linejoin="round"/>`; }
    /* where hounds run next */
    const warn = {}, notes = {}, tell = (k, t) => { (notes[k] = notes[k] || new Set()).add(t); };
    const [vx, vy] = at(S.VAULT), edge = ([[x, y], [a, b], ...rest]) => { const r = x === vx && y === vy ? 52 : 36; return [[x + Math.sign(a - x) * r, y + Math.sign(b - y) * r], [a, b], ...rest]; };
    if (s.hounds && !over) s.hounds.forEach((h, i) => {
      const path = S.houndPath(s, h).path, off = i ? 9 : -9; for (const k of new Set(path)) warn[k] = (warn[k] || 0) + 2;
      if (path.length) { const [X, Y] = pos(h.x, h.y), pts = edge([[X, Y], ...path.map(at)]).map(([a, b]) => [a + off, b + off]), [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1]; top += `<g opacity="${s.phased ? .6 : 1}"><path d="M${pts.map(p => p.join(' ')).join('L')}" fill="none" stroke="${C.harm}" stroke-width="5" stroke-dasharray="${i ? '15 9' : '2 11'}" stroke-linecap="${i ? 'butt' : 'round'}" stroke-linejoin="round"/><path d="M-12 11L0 -8 12 11Z" fill="${C.harm}" transform="translate(${bx} ${by}) rotate(${Math.atan2(by - ay, bx - ax) * 180 / Math.PI + 90})"/></g>`; if (s.hounds.length > 1 && !s.phased) top += `<circle cx="${bx + (i ? 19 : -19)}" cy="${by + (i ? 19 : -19)}" r="14" fill="none" stroke="${C.harm}" stroke-width="2.5"/>` + core1(i + 1, bx + (i ? 19 : -19), by + (i ? 19 : -19)); }
    });
    if (o.zap) { const [X, Y] = at(o.zap); tell(o.zap, 'burns into a firewall if you lay it there'); top += `<rect x="${X - 43}" y="${Y - 43}" width="86" height="86" fill="url(#brick)" fill-opacity=".45" stroke="${C.harm}" stroke-width="4" stroke-dasharray="10 8"/>`; }
    /* Split-Die: what each die would do to you, tagged with that die, before you choose */
    if (s.game === 'split' && s.phase === 'ASSIGN' && !over) for (const [n, stat] of [...new Set(s.dice)].map((d, i) => [i, d])) {
      if (stat > 4 && stat < 8) { const next = S.step(s, { type: 'ASSIGN', signal: s.dice[0] === stat ? 1 : 0 }).state, k = next.walls.find(w => !s.walls.includes(w)); if (k) { const [X, Y] = at(k); tell(k, `a firewall lands here if the ${stat} hurts you`); out += `<rect x="${X - 43}" y="${Y - 43}" width="86" height="86" fill="url(#brick)" opacity=".55"/><rect x="${X - 43}" y="${Y - 43}" width="86" height="86" fill="none" stroke="${C.harm}" stroke-width="4" stroke-dasharray="10 8"/>`; top += tag(stat, X + 27, Y + 25); } }
      if (stat > 7 && !(n && s.dice[0] > 7)) s.hunters.forEach((h, i) => { const path = S.huntPath(s, h); if (!path.length) return; const off = i ? 9 : -9, pts = edge([h, ...path].map(at)).map(([a, b]) => [a + off, b + off]), [ax, ay] = pts[pts.length - 2], [bx, by] = pts[pts.length - 1]; for (const k of path) tell(k, `${o.hunter} comes this way if the ${stat} hurts you`); top += `<path d="M${pts.map(p => p.join(' ')).join('L')}" fill="none" stroke="${C.harm}" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round" stroke-linejoin="round"/>`; top += (path[path.length - 1] === s.at ? '' : `<path d="M-12 11L0 -8 12 11Z" fill="${C.harm}" stroke="${C.ink}" stroke-width="2" transform="translate(${bx} ${by}) rotate(${Math.atan2(by - ay, bx - ax) * 180 / Math.PI + 90})"/>`) + `${tag(stat, bx + (i ? 22 : -22), by + (i ? 22 : -22))}`; });
    }
    /* everything standing in it */
    const stop = Object.keys(o.hits)[0] || (wire ? S.IN : s.at);
    const FACE = ['up', 'right', 'down', 'left'], joins = p => `, joins ${S.ports(p).map(d => FACE[(d + q) % 4]).join(' and ')}`;
    for (let i = 0; i < 25; i++) {
      const [x, y] = spin([i % 5, Math.floor(i / 5)], (4 - q) % 4), k = S.key(x, y), [X, Y] = [P(i % 5), P(Math.floor(i / 5))], t = o.hits[k], what = []; let b = '';
      const put = (art, word, cls = '', rot = 0) => { b += g(X, Y, art, cls, rot); what.push(word); };
      const cam = s.scanners && s.scanners.find(c => S.key(c.x, c.y) === k), dogs = (s.hounds || []).map((h, i) => [h, i]).filter(([h]) => S.key(h.x, h.y) === k), pipe = s.pipes && s.pipes.find(p => p.k === k), draft = o.draft && o.draft.at === k;
      const guard = !over && (dogs.length || (s.hunters || []).includes(k)), onCore = guard && k === S.VAULT, small = a => onCore ? `<g transform="translate(-17 -17) scale(.68)">${a}</g>` : a;
      if (k === S.IN) put(DOOR + (wire ? `<path d="M0 -50V50M-50 0H50" stroke="${C.cy}" stroke-width="15"/><circle r="17" fill="${C.cyHi}" stroke="${C.cy}" stroke-width="6"/>` : ''), 'entry port');
      if (s.relays.includes(k)) put(RELAY(s.powered && s.powered.includes(k)), 'relay');
      if (pipe && !draft) put(PIPE({ ...pipe, rot: pipe.rot + q }, s.powered.includes(k)), (s.powered.includes(k) ? 'live cable' : 'dead cable') + joins(pipe), 'pipe');
      if (k === S.VAULT) put(onCore ? `<g transform="translate(19 19) scale(.6)">${VAULT(!s.keys.length)}</g>` : VAULT(!s.keys.length), s.keys.length ? 'core, locked' : 'core');
      if (s.caches.includes(k)) put(pipe || draft ? `<g transform="translate(-25 25) scale(.5)"><rect x="-36" y="-42" width="72" height="84" fill="${C.ink}"/>${CASE}</g>` : CASE, 'cache'); if (s.keys.includes(k)) put(KEY, 'key');
      if (draft) put(PIPE({ type: s.piece, rot: o.draft.rot + q }, true, true), 'your cable, not laid yet' + joins({ type: s.piece, rot: o.draft.rot }));
      if (s.walls.includes(k)) put(WALL, 'firewall', 'wall');
      if (s.blocks && s.blocks[k]) put(BLOCK(s.blocks[k]), `block, ${s.blocks[k]} turn${s.blocks[k] > 1 ? 's' : ''} left`, 'wall');
      if (cam) put(PROBE(cam.blind), cam.blind ? `blind scanner, ${cam.blind} turn${cam.blind > 1 ? 's' : ''} left` : `scanner facing ${FACE[dir(cam.dir)]}`, 'turns', dir(cam.dir) * 90);
      if (t) b += `<path class="ring ${t}" d="M${X - 43} ${Y - 21}V${Y - 43}H${X - 21}M${X + 21} ${Y - 43}H${X + 43}V${Y - 21}M${X + 43} ${Y + 21}V${Y + 43}H${X + 21}M${X - 21} ${Y + 43}H${X - 43}V${Y + 21}"/>`;
      (s.hunters || []).forEach((h, n) => { if (h === k) put(small(HUNTER), o.hunter, 'hunter h' + n); });
      for (const [h, n] of dogs) { const to = S.houndPath(s, h).path[0], turn = to ? S.DIRS.findIndex(([a, b]) => S.key(h.x + a, h.y + b) === to) : h.dir, f = dir(turn), [a, c] = [[0, 12], [-12, 0], [0, -12], [12, 0]][f]; put(small(`<g transform="rotate(${f * 90})">${KILLER}</g>${s.hounds.length > 1 ? core1(n + 1, a, c) : ''}`), `hunter-killer${s.hounds.length > 1 ? ' ' + (n + 1) : ''} facing ${FACE[f]}`, 'dog d' + n); }
      if (cam && cam.blind) b += Array.from({ length: cam.blind }, (_, i) => `<circle cx="${X + (i - (cam.blind - 1) / 2) * 15}" cy="${Y - 41}" r="5" fill="${C.text}"/>`).join('');
      if (k === s.at && !wire) { const veil = s.cloaked || s.phased, you = YOU(o.mark, veil), shared = dogs.length || (s.hunters || []).includes(k); put(shared ? `<g transform="translate(${onCore ? -20 : 17} ${onCore ? 22 : 17}) scale(.62)">${you}</g>` : you, s.cloaked ? 'you, cloaked' : s.phased ? 'you, phased' : 'you', 'you'); }
      if (k === S.IN) top += `<text x="${X - 45}" y="${Y + 45}" font-size="19" font-weight="700" fill="${C.text}" stroke="${C.ink}" stroke-width="5" paint-order="stroke">IN</text>`;
      if (k === S.VAULT && s.keys.length) top += `<g transform="translate(${X + (onCore ? 10 : 0)} ${Y + (onCore ? 10 : 0)})">${LOCK}</g>`;
      if (o.fresh === k && !over) top += `<rect x="${X - 46}" y="${Y - 46}" width="92" height="92" fill="none" stroke="${C.harm}" stroke-width="6"/>`;
      /* something standing on a thing you want: show the thing again, small, in the corner */
      const under = !over && (dogs.length || (s.hunters || []).includes(k) || (k === s.at && !wire)) && (s.keys.includes(k) ? KEY : s.caches.includes(k) ? CASE : '');
      if (under) b += `<g transform="translate(${X - 32} ${Y + 32})"><circle r="16" fill="${C.ink}"/><g transform="scale(.4)">${under}</g></g>`;
      if (beam.has(k) && k !== s.at) { const dead = s.trace + 1 >= s.maxTrace; top += dead ? burns(X - 16, Y - 32) : cost(1, X - 30, Y - 30, true); what.push(`scan grid now, 1 Trace to step in${dead ? ', and you burn' : ''}`); }
      const end = soon.has(k) ? 2 : !s.phased && warn[k]; if (end) { const dead = s.trace + end + 1 >= s.maxTrace; if ((t || k === s.at) && !(dead && beam.has(k) && k !== s.at && s.trace + 1 >= s.maxTrace)) top += dead ? burns(X + 16, Y - (beam.has(k) && k !== s.at ? 4 : 32)) : cost(end, X + 30, Y - 30); what.push(`${end} Trace if you end here${dead ? ', and you burn' : ''}`); }
      if (notes[k]) what.push(...notes[k]);
      if (t) { const [word, aria] = DOES[t]; if (word) top += verb(word, X + (k === S.IN ? 12 : 0), Y + 38, t === 'MOVE' ? C.cy : C.go); what.push(aria); }
      out += `<g class="hot${t ? ' tap' : ''}" id="c${i}" data-cell="${k}" role="button" tabindex="${k === stop ? 0 : -1}"${t ? '' : ' aria-disabled="true"'} aria-label="Row ${Math.floor(i / 5) + 1}, column ${i % 5 + 1}: ${what.join(', ') || 'open'}"><rect class="pad0" x="${X - 47}" y="${Y - 47}" width="94" height="94"/>${b}<rect class="frame" x="${X - 45}" y="${Y - 45}" width="90" height="90"/></g>`;
    }
    /* rolling your own surge: which die is which */
    if (o.axes) for (let i = 0; i < 5; i++) for (const [x, y] of [[P(i), 16], [27, P(i) + 6]]) top += `<g><rect x="${x - 25}" y="${y - 15}" width="50" height="24" rx="4" fill="${C.ink}" stroke="${C.go}" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">${i * 2 + 1}–${i * 2 + 2}</text></g>`;
    if (s.status === 'WIN') { const [X, Y] = at(S.VAULT); out += `<circle class="halo" cx="${X}" cy="${Y}" r="64" fill="none" stroke="${C.gr}" stroke-width="7"/>`; }
    return `<svg class="room${wire || o.placing ? ' many' : ''}" viewBox="-3 -3 506 506" role="group" aria-label="Board. Arrow keys move, Enter taps.">${out}<g pointer-events="none">${top}</g><rect width="500" height="500" fill="none" stroke="${C.edge}" stroke-width="6" pointer-events="none"/></svg>`;
  }

  /* Packet War: a corridor of doors on one line. fate: 'beat' or 'lost' for each one behind you. */
  function corridor(s, fate, name, mark) {
    const n = s.stack.length, X = i => 104 + i * 62, me = X(s.next) - 47, end = X(n) + 6;
    let o = DEFS + `<rect width="${end + 56}" height="230" fill="${C.ink}"/>`; if (s.status === 'BURNOUT') o += `<rect class="flood" width="${end + 56}" height="230" fill="url(#tiles)" opacity=".62"/>`;
    o += `<path d="M0 116H${end}" stroke="${C.rail}" stroke-width="15"/><path d="M0 116H${end}" stroke="${C.ink}" stroke-width="9"/><path d="M0 116H${end}" stroke="${C.rail}" stroke-width="3"/><path d="M0 116H${s.status === 'WIN' ? end : me}" stroke="${C.cy}" stroke-width="9"/><path class="flow" d="M0 116H${s.status === 'WIN' ? end : me}" stroke="${C.cyHi}" stroke-width="4"/>`;
    s.stack.forEach((v, i) => {
      const past = i < s.next, seen = i <= s.next + 1, now = i === s.next, x = X(i), c = now ? C.harm : seen ? C.edge : C.rail;
      if (past) { const lost = fate[i] === 'lost', c = lost ? C.harm : C.cy; o += `<path d="M${x} 74V112" stroke="${c}" stroke-width="4"/><circle cx="${x}" cy="56" r="20" fill="${C.ink}" stroke="${c}" stroke-width="4"/>` + (lost ? `<path d="M${x - 7} 49l14 14M${x + 7} 49l-14 14" stroke="${c}" stroke-width="5"/>` : `<path d="M${x - 9} 57l7 7 12-15" stroke="${c}" stroke-width="5" fill="none"/>`); return; }
      o += `<path d="M${x} 24L${x + 25} 46V186L${x} 208 ${x - 25} 186V46Z" fill="${seen ? 'url(#code)' : C.night}" stroke="${c}" stroke-width="${now ? 6 : 4}" stroke-linejoin="round"/>${now ? `<path d="M${x} 24L${x + 25} 46V186L${x} 208 ${x - 25} 186V46Z" fill="${C.fill}" opacity=".45"/>` : ''}<circle cx="${x}" cy="116" r="21" fill="${C.ink}" stroke="${c}" stroke-width="4"/><text x="${x}" y="126" text-anchor="middle" font-size="28" font-weight="700" fill="${seen ? '#fff' : C.dim}">${seen ? v : '?'}</text>`;
    });
    o += g(end, 116, VAULT(s.status === 'WIN') + (s.status === 'WIN' ? '' : LOCK)); o += g(s.status === 'WIN' ? end - 58 : me, 116, `<g transform="scale(.72)">${YOU(mark)}</g>`, 'you');
    const say = s.stack.map((v, i) => i < s.next ? `${v} ${fate[i] === 'lost' ? 'cost you' : 'beaten'}` : i === s.next ? `${v} now` : i === s.next + 1 ? `${v} next` : 'hidden').join(', ');
    return `<svg class="room" viewBox="-2 -2 ${end + 60} 234" role="img" aria-label="${name}s: ${say}">${o}<rect width="${end + 56}" height="230" fill="none" stroke="${C.edge}" stroke-width="5"/></svg>`;
  }

  /* ── small ones ── */
  const icon = (body, box = '-50 -50 100 100') => `<svg class="ico" viewBox="${box}" aria-hidden="true">${body}</svg>`;
  const dieArt = (n, harm) => `<path d="M22 2L42 21 37 34 22 46 7 34 2 21Z" fill="${harm ? '#4A2148' : '#0C4B52'}" stroke="${harm ? C.harm : C.cy}" stroke-width="3" stroke-linejoin="round"/><path d="M22 2L10 27 22 34 34 27ZM10 27L2 21M34 27L42 21M22 34V46" fill="none" stroke="${harm ? C.harm : C.cy}" stroke-width="1.5" opacity=".55"/><text x="22" y="28" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text>`;
  const die = (n, harm) => `<svg class="die" viewBox="0 0 44 48" aria-hidden="true">${dieArt(n, harm)}</svg>`;
  const GAME = {
    any: icon(`<path d="M0 -44L42 -6 32 22 0 46 -32 22 -42 -6Z" fill="#0C4B52" stroke="${C.cy}" stroke-width="6" stroke-linejoin="round"/><path d="M0 -44L-24 8 0 24 24 8ZM-24 8L-42 -6M24 8L42 -6M0 24V46" fill="none" stroke="${C.cy}" stroke-width="4"/>`),
    packet: icon(`<path d="M0 -47L26 -28V28L0 47 -26 28V-28Z" fill="#5B2A5A" stroke="${C.harm}" stroke-width="6" stroke-linejoin="round"/><circle r="19" fill="${C.ink}" stroke="${C.harm}" stroke-width="4"/><text y="10" text-anchor="middle" font-size="28" font-weight="700" fill="#fff">7</text>`),
    ghost: icon(`<g transform="translate(0 24) scale(.92 .48)">${lasers({ n: 1, d: 'M-10 -40L-43 -57V-143H43V-57L10 -40Z' })}</g><g transform="translate(0 24) scale(.62)">${PROBE(0)}</g>`),
    hound: icon(`<g transform="rotate(45) scale(1.1)">${KILLER}</g>`), split: icon(`<g transform="translate(-48 -46) scale(1.22)">${dieArt(8)}</g><g transform="translate(-5 -12) scale(1.22)">${dieArt(3, true)}</g>`),
    circuit: icon(`<path d="M-34 28H-4V-18H22" fill="none" stroke="${C.cy}" stroke-width="13" stroke-linejoin="round"/><path d="M-34 28H-4V-18H22" fill="none" stroke="${C.cyHi}" stroke-width="3"/><circle cx="-34" cy="28" r="11" fill="${C.cyHi}" stroke="${C.cy}" stroke-width="5"/><path d="M27 -38L45 -28V-8L27 2 9 -8V-28Z" fill="${C.gr}" stroke="${C.ink}" stroke-width="3"/>`)
  };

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
  const mini = b => `<svg class="mini" viewBox="0 0 34 26" aria-hidden="true">${b}</svg>`;
  const NOW = mini(`<rect x="3" y="2" width="28" height="22" fill="#4A2148"/><path d="M3 2V24M12.3 2V24M21.7 2V24M31 2V24M2 2H32M2 9.3H32M2 16.7H32M2 24H32" stroke="#F08CCB" stroke-width="2"/>`), SOON = mini(`<path d="M3 2H31V24H3Z" fill="#2A1330" stroke="${C.harm}" stroke-width="2.5" stroke-dasharray="5 3"/>`), RUN = mini(`<path d="M2 13H22" stroke="${C.harm}" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M22 5L33 13 22 21Z" fill="${C.harm}"/>`);
  const held = (type, rot = 0) => icon(PIPE({ type, rot }, true), '-54 -54 108 108');
  return { held, MARKS: MARKS.map(([n], i) => [n, icon(YOU(i), '-40 -40 80 80')]), NOW, SOON, RUN, C, board, corridor, die, GAME, move, KEY: icon(KEY), CASE: icon(CASE) };
})();
