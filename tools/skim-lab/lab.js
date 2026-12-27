/* The lab's screens. The rules are all the app's, in src/engine/skims.js; this only draws them, rolls, and keeps score in this browser. */
{
  const S = globalThis.Skims, $ = s => document.querySelector(s), KEEP = 'skimlab.v12', VERSION = 'v12';
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const T = S.TIERS, pts = n => n.toLocaleString('en-US') + (n === 1 ? ' point' : ' points'), many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const d10 = () => 1 + Math.floor(Math.random() * 10);
  const VIEWS = [['play', 'Play'], ['points', 'Points'], ['paper', 'Paper'], ['words', 'Words'], ['balance', 'Balance']];
  const NAMES = [['Cipher', 'Tracer'], ['Lock', 'Daemon'], ['Gate', 'Sentinel']];
  const INTROS = [
    'CRANK’s feed never sleeps. Under the paying jobs there’s a second list: small systems, badly guarded, no client. Nobody pays you for these. People do keep score.',
    'Full contracts pay the rent. Skims are for three in the morning. Orphaned nodes, dead-drop ledgers, caches nobody hired a crew to crack. Reach the core before the Trace fills.',
    'Somebody left a port open. It’s five nodes wide, and it’s already looking for you. Take what you can carry.'
  ];

  /* ── kept in this browser ── */
  const blank = { who: 'Ghostline', runs: [], opts: { game: 'any', tier: 1, board: 'any', deck: 1, visor: false, own: false, bonus: 8 }, names: 0, mark: 0, intro: 0, run: null, chk: null, ask: null };
  let mem = { ...blank };
  try { const k = JSON.parse(localStorage.getItem(KEEP)); if (k && Array.isArray(k.runs)) mem = { ...blank, ...k, opts: { ...blank.opts, ...k.opts } }; } catch { /* a new browser, or none to keep it in */ }
  const save = () => { mem.run = run && { s: run.s, turnBy: run.turnBy, log: run.log.slice(0, 40), saved: run.saved, trail: run.trail, fate: run.fate, past: run.past, say, pipe, placing, sure, ask: ask && ask.kind ? { kind: ask.kind, got: ask.got } : null }; mem.chk = run ? null : chk; mem.ask = ask && ask.pre ? { pre: ask.pre, got: ask.got } : null; try { localStorage.setItem(KEEP, JSON.stringify(mem)); } catch { /* plays fine unsaved */ } };
  /* A run comes back exactly as it was left, half-made moves included. */
  const kept = mem.run && mem.run.s ? mem.run : {};
  let run = kept.s ? { ...kept, log: kept.log || [], past: kept.past || [] } : null, ask = null, view = 'play', placing = !!kept.placing, pipe = kept.pipe || null, sure = !!kept.sure, chk = mem.chk, say = kept.say || '', before = null, fresh = '', menu = false;
  if (run && mem.opts.own) run.turnBy = 0;
  const lockName = () => NAMES[mem.names][0], hunterName = () => NAMES[mem.names][1];

  /* ── the rules, once, for the screen and the sheet: words.js ── */
  const W = globalThis.SkimWords, rulesFor = (id, t = 0) => W.rules(id, t, NAMES[mem.names]), goal = s => W.goal(s, NAMES[mem.names]);

  /* ── the board: art.js draws it ── */
  const A = globalThis.SkimArt;
  const KEYS = {
    ghost: s => s.cloaked ? 'Cloaked: no grid can see you this turn' : `<span>${A.NOW}Grid now: +1 to enter</span><span>${A.SOON}At turn’s end: +2</span>`,
    hound: s => s.phased ? 'Phased: nothing can touch you this turn' : `<span>${A.RUN}Where ${s.hounds.length > 1 ? 'they run' : 'it runs'} at turn’s end: +2 if you’re on it</span>`,
    split: s => s.phase === 'ASSIGN' && s.dice.some(d => d > 4) ? `<span>${A.die(7, true)}On the board: what that die would do</span>` : ''
  };
  /* What ending the turn, or laying the cable, would do now: asked of the rules themselves. */
  const endCost = s => { if (s.game !== 'ghost' && s.game !== 'hound') return ''; const n = S.step(s, { type: 'END' }).state, up = n.trace - s.trace; return `<small>${n.status === 'BURNOUT' ? `You burn: ${up > 1 ? `+${up - 1} from ${s.game === 'ghost' ? 'a grid' : 'a hit'}, ` : ''}+1 for the turn` : up > 1 ? `+${up - 1} Trace from ${s.game === 'ghost' ? 'a grid' : 'a hit'}, +1 for the turn` : 'Nothing hits you. +1 Trace for the turn'}</small>`; };
  /* Nothing left to spend, tap or move: the turn ends itself. */
  const idle = s => s.status === 'ACTIVE' && (s.phase === 'ACT' || s.phase === 'MOVE') && !Object.keys(S.targets(s)).length && !Object.keys(S.targets(s, true)).length && !['CLOAK', 'BUFFER_AP', 'BUFFER_BLOCK', 'PHASE', 'SPOOF', 'PURGE'].some(type => S.step(s, { type }).state !== s);
  const settle = () => { const s = run && run.s; if (s && idle(s)) setTimeout(() => { if (run && run.s === s) act({ type: 'END' }, true); }, 700); };
  const layIt = s => pipe && S.step(s, { type: 'PLACE', ...pipe });
  const layCost = s => { const n = layIt(s), has = c => n && n.events.some(e => e.code === c); return n ? `<small>${has('win') ? 'Reaches the core' : has('zap') ? 'Then dead cable burns' : has('surge') ? 'Then a surge hits' : has('drag') ? 'Then +1 Trace' : 'No static'}${n.state.status === 'BURNOUT' ? '. You burn' : ''}</small>` : ''; };
  const board = s => A.board(s, { q: run.turnBy, hits: S.targets(s, placing), trail: run.trail || [], draft: pipe, placing, hunter: hunterName().toLowerCase(), mark: mem.mark, fresh, axes: s.phase === 'SPIKE', zap: ((s.phase === 'PLACE' && layIt(s) || { events: [] }).events.find(e => e.code === 'zap') || {}).at }) + (KEYS[s.game] && s.status === 'ACTIVE' ? `<div class="key">${KEYS[s.game](s)}</div>` : '');

  /* ── dice: the app's, or yours ── */
  function dice(n, label, then, kind, pre) {
    if (!mem.opts.own) return then(Array.from({ length: n }, d10));
    ask = { n, label, got: [], then, kind, pre }; save(); draw(); const b = $('.pad button'); if (b) b.focus();
  }
  const padHTML = () => `<p class="say"><b>${esc(ask.label)}</b><br>Roll ${many(ask.n, 'die').replace('dies', 'd10s').replace('1 die', '1d10')}, then tap what you got.${ask.n > 1 ? ` ${ask.got.length ? 'So far: ' + ask.got.join(', ') + '.' : ''}` : ''}</p><div class="pad">${Array.from({ length: 10 }, (_, i) => `<button data-die="${i + 1}" id="die${i + 1}">${i + 1}</button>`).join('')}</div>${ask.got.length ? '<button class="quiet" data-do="undie" id="do-undie">Take the last one back</button>' : ''}${ask.kind === 'SPIKE' ? '' : '<button class="quiet" data-do="unask" id="do-unask">Not yet, go back</button>'}`;
  const ROLLS = { ROLL: s => [S.diceFor(s, 'ROLL'), 'Your roll'], REROLL: () => [2, 'Both again'], SPIKE: () => [2, 'Where does it hit? Column first, then row'] };
  const roll = kind => dice(...ROLLS[kind](run.s), d => act({ type: kind, dice: d }), kind);

  /* ── a run ── */
  const WORDS = {
    ap: e => [`Rolled ${e.die}: ${many(e.ap, 'action')}.`], cache: e => [`Cache taken. +${e.points} if you win.`, 'good'], key: e => [`Key taken, ${e.got} of ${e.need}.`, 'good'], locked: e => [`The core’s locked. ${many(e.left, 'key')} to go.`],
    crossed: () => ['You stepped into a scan grid. +1 Trace.', 'bad'], seen: () => ['A scan grid swung onto you. +2 Trace.', 'bad'], unseen: () => ['A scan grid passed over you. Cloaked.', 'good'], caught: () => ['A hunter-killer ran you down. +2 Trace.', 'bad'], through: () => ['A hunter-killer went straight through you.', 'good'], clock: () => ['+1 Trace for the turn.'],
    cloak: () => ['Cloaked for the turn.'], scramble: () => ['Scanner blinded.', 'good'], extra: () => ['Buffer spent. +1 action.'], purge: () => ['Buffer spent. 1 Trace cleared.', 'good'], block: () => ['Block down for 2 turns.'], extraBlock: () => ['Buffer spent. +1 block.'], phase: () => ['Phased. Hunter-killers can’t touch you this turn.', 'good'],
    boost: () => ['Buffer spent. +3 on your next packet.'], swap: () => [`Buffer spent. The first two ${lockName().toLowerCase()}s swap.`], beat: e => [`${e.card}${e.total > e.card ? ' +3' : ''} cracks ${e.lock}.${e.zero ? ' Nobody guards against a 1.' : ''}`, 'good'], scrub: () => ['The 5 clears 1 Trace.', 'good'], lost: e => [`${e.total} against ${e.lock}. +1 Trace, but the ${lockName().toLowerCase()}’s gone.`, 'bad'],
    rolled: e => [`Rolled ${e.dice.join(' and ')}.`], signal: e => [`You move on the ${e.die}.`], drag: e => [`The ${e.die} costs you. +1 Trace.`, 'bad'], spike: () => ['A firewall goes up.', 'bad'], fizzle: () => ['The firewall has nowhere to land.', 'good'], hunt: e => [`${run.s.hunters.length > 1 ? `${hunterName()}s move` : `The ${hunterName().toLowerCase()} moves`} on the ${e.die}.`], hunted: () => [`A ${hunterName().toLowerCase()} reached you. +2 Trace.`, 'bad'], spoofTrace: () => ['1 Trace cleared.', 'good'], erase: () => ['Firewall erased.', 'good'],
    piece: e => [`The ${e.die} is ${{ Straight: 'a straight', Elbow: 'an elbow', Cross: 'a cross' }[e.piece]}.`], clean: e => [`Static ${e.die}. Clean.`, 'good'], surge: e => [`Static ${e.die}. It surges.`], zap: () => ['The surge burns out dead cable. It’s a firewall now.', 'bad'], feedback: () => ['The surge hit something live. +1 Trace.', 'bad'], boxed: () => ['Nowhere left to lay it.', 'bad'],
    win: e => [`Core cracked. ${pts(e.points)}.`, 'good'], burnout: () => ['Trace is full. You’re burned.', 'bad'], out: e => [e.points ? `Out clean, one cache in hand. ${pts(e.points)}.` : 'Out clean, with nothing.']
  };
  /* What would have helped, for whatever filled the Trace. */
  const TIP = { seen: 'be off the dashed nodes, or cloaked, when the turn ends.', crossed: 'go round the grids, or cloak first.', caught: 'be off the dotted paths when the turn ends, or block one.', hunted: 'the dots show how far they’ll come.', lost: 'save the high packets for the high numbers.', drag: 'clear Trace with Buffer while there’s room.', feedback: 'clear Trace with Buffer while there’s room.', clock: 'take fewer turns. Trace goes up on every one.' };
  function act(a, auto) {
    const n = S.step(run.s, a), was = run.s; if (n.state === was) return;
    /* Undo goes back as far as the last roll. Nothing hidden shows up between rolls, so it gives nothing away. Packet War turns up a new one every play, so it has none. */
    if (a.dice || was.game === 'packet') run.past = []; else if (!auto) run.past = [...run.past, { s: was, trail: run.trail.slice() }].slice(-12);
    const told = auto ? say + ' ' : '', worst = Object.keys(TIP).find(c => n.events.some(e => e.code === c)); run.tip = worst ? TIP[worst] : '';
    run.s = n.state; before = was; if (run.s.at && run.s.at !== was.at) run.trail.push(run.s.at);
    for (const e of n.events) if (e.code === 'beat' || e.code === 'lost') run.fate.push(e.code); pipe = null; sure = false; placing = false; fresh = (n.events.find(e => e.code === 'spike' || e.code === 'zap') || {}).at || '';
    for (const e of n.events) { const [text, tone] = WORDS[e.code](e); run.log.unshift([text, tone || '']); }
    say = told + n.events.filter(e => e.code !== 'rolled' && e.code !== 'burnout' && e.code !== 'win').map(e => WORDS[e.code](e)[0]).join(' ');
    if (run.s.status !== 'ACTIVE' && !run.saved) { run.saved = true; const s = run.s; mem.runs.push({ who: mem.who, g: s.game, t: s.tier, b: s.board, res: s.status, pts: s.points, turns: s.turn, held: s.held, at: Date.now() }); }
    save(); draw();
    if (run.s.phase === 'SPIKE') roll('SPIKE');
    settle();
  }
  function undo() {
    const p = run.past.pop(); if (!p) return;
    run.s = p.s; run.trail = p.trail; before = null; pipe = null; sure = placing = false; fresh = ''; say = 'Taken back.'; run.log.unshift([say, '']); save(); draw();
  }
  /* Whatever still has to be rolled before a run starts, one step at a time. A step waiting on your own dice is saved, so it comes back. */
  const ranges = names => names.map((n, i) => `${i * 2 + 1}–${i * 2 + 2} ${n}`).join(', ') + '.';
  function begin(p = {}) {
    const o = mem.opts, ask1 = (n, label, take) => dice(n, label, d => begin({ ...p, ...take(d) }), '', p); chk = chk || {};
    if (!p.game) { if (o.game !== 'any') p = { ...p, game: o.game }; else return ask1(1, `Which game? ${ranges(S.GAMES.map(g => g.name))}`, ([d]) => ({ game: S.GAMES[Math.ceil(d / 2) - 1].id })); }
    if (p.board === undefined) { if (o.board !== 'any') p = { ...p, board: +o.board }; else return ask1(1, `Which board? ${ranges(S.BOARDS.map(b => b.name))}`, ([d]) => ({ board: Math.ceil(d / 2) - 1 })); }
    if (p.game === 'packet' && !p.hand) return ask1(6, 'Your hand', hand => ({ hand }));
    run = { s: S.start({ ...p, tier: o.tier, buffer: o.deck + (o.visor ? 1 : 0) + (chk.buffer ? 1 : 0), bonusTrace: chk.trace ? 1 : 0 }), turnBy: p.game === 'packet' || o.own ? 0 : Math.floor(Math.random() * 4), log: [], saved: false, trail: [S.IN], fate: [], past: [] };
    before = null; fresh = ''; menu = false; chk = null; say = ''; pipe = null; sure = false; placing = false; save(); draw(); window.scrollTo(0, 0);
  }
  function check(got = []) {
    dice(1, got.length ? 'A 10. Roll again and add it' : 'Interface check', ([d]) => {
      got = [...got, d]; if (d === 10 && got.length < 6) return check(got);
      const r = S.check(mem.opts.tier, mem.opts.bonus, got); chk = { ...r, dice: got, buffer: r.result === 'crit', trace: r.result === 'crit' }; save(); draw();
    }, '', { check: got });
  }

  const marks = () => `<fieldset><legend class="vh">Your icon</legend><div class="marks">${A.MARKS.map(([n, art], i) => press(mem.mark === i, `data-mark="${i}" id="m${i}"`, art + n)).join('')}</div></fieldset>`;
  const press = (on, attrs, text, small) => `<button aria-pressed="${on}" ${attrs}>${text}${small ? `<small>${small}</small>` : ''}</button>`;
  function setup() {
    const o = mem.opts, opt = (v, t, now) => `<option value="${v}"${String(now) === String(v) ? ' selected' : ''}>${t}</option>`;
    const c = chk && chk.result, about = { any: 'Roll for which one', packet: 'Six packets, one stack', ghost: 'Slip between turning scanners', hound: 'Outrun it, block it off', split: 'One die moves you, one hurts', circuit: 'Run cable to the core' };
    return `<p class="lead">${INTROS[mem.intro]}</p>
    <fieldset><legend>Tier</legend><div class="opts tiers">${T.name.map((n, i) => press(o.tier === i + 1, `data-tier="${i + 1}" id="t${i + 1}"`, 'T' + (i + 1), T.win[i].toLocaleString('en-US') + ' <span>pts</span>')).join('')}</div></fieldset>
    <fieldset><legend>Game</legend><div class="opts">${[{ id: 'any', name: 'Any' }, ...S.GAMES].map(g => press(o.game === g.id, `data-game="${g.id}" id="g-${g.id}" class="pick"`, A.GAME[g.id] + `<span>${g.name}<small>${about[g.id]}</small></span>`)).join('')}</div></fieldset>
    <p class="note about">${esc(about[o.game])}.</p>
    <button class="go" data-do="begin" id="do-begin"${c === 'pass' && !chk.buffer && !chk.trace ? ' disabled' : ''}>Start the skim</button>
    <details id="d-gear"${chk || o.own ? ' open' : ''}><summary>Gear, board and dice: <span class="dim">${o.deck + (o.visor ? 1 : 0) + (chk && chk.buffer ? 1 : 0)} Buffer, ${o.board === 'any' ? 'any board' : S.BOARDS[o.board].name}, ${o.own ? 'your own dice' : 'the app rolls'}</span></summary>
    <p class="note" style="margin:0 0 12px">Buffer is a handful of small rescues: clear Trace, act again, roll again. A better deck starts you with more.</p>
    <div class="row"><label class="f"><span>Board</span><select id="o-board">${opt('any', 'Roll for it', o.board)}${S.BOARDS.map((b, i) => opt(i, b.name, o.board)).join('')}</select></label>
      <label class="f"><span>SMART Deck</span><select id="o-deck">${['None, 0 Buffer', 'Deck I, 1 Buffer', 'Deck II, 2 Buffer', 'Deck III, 3 Buffer'].map((t, i) => opt(i, t, o.deck)).join('')}</select></label>
      <label class="f"><span>Dice</span><select id="o-own">${opt('0', 'The app rolls', o.own ? 1 : 0)}${opt('1', 'I’ll roll my own', o.own ? 1 : 0)}</select></label></div>
    <label class="tick"><input type="checkbox" id="o-visor"${o.visor ? ' checked' : ''}> Hacking Visor, or Interface 6 or more: +1 Buffer (3 is the most you can hold)</label>
    ${c ? `<div class="say"><b>${{ fail: 'Failed', pass: 'Passed', crit: 'Critical' }[c]}</b>: ${chk.dice.join(' + ')} + ${mem.opts.bonus} is ${chk.total} against ${chk.diff}. ${{ fail: 'You go in with what you’ve got.', pass: 'Pick one:', crit: '+1 Buffer, and your Trace limit goes up 1.' }[c]}</div>${c === 'pass' ? `<div class="acts">${press(!!chk.buffer, `data-do="chkbuf" id="cb"${o.deck + (o.visor ? 1 : 0) >= 3 ? ' disabled' : ''}`, '+1 Buffer', o.deck + (o.visor ? 1 : 0) >= 3 ? 'You’re at 3 already' : '')}${press(!!chk.trace, 'data-do="chktr" id="ct"', 'Trace limit +1')}</div>` : ''}`
      : `<div class="row"><label class="f" style="flex:0 1 150px"><span>Interface bonus</span><input type="number" id="o-bonus" min="0" max="30" value="${o.bonus}"></label><button data-do="check" id="do-check">Roll the check, against ${T.diff[o.tier - 1]}</button><span class="note">Optional. A pass gives +1 Buffer or a Trace limit 1 higher.</span></div>`}
    </details>
    <details id="d-mark0"><summary>Your icon: <span class="dim">${A.MARKS[mem.mark][0]}</span></summary>${marks()}</details>`;
  }

  const btn = (type, text, small, on = true, more = '') => `<button data-act="${type}" id="a-${type}"${on ? '' : ' disabled'} ${more}>${text}${small ? `<small>${small}</small>` : ''}</button>`;
  function actions(s) {
    const buf = s.buffer > 0, purge = btn('PURGE', 'Clear 1 Trace', '1 Buffer', buf && s.trace > 0), end = `<button class="go" data-act="END" id="a-END">End turn${endCost(s)}</button>`;
    if (s.game === 'packet') return btn('BOOST', s.boost ? '+3 is ready' : '+3 to next packet', '1 Buffer', buf && !s.boost) + btn('SWAP', 'Swap the first two', '1 Buffer', buf && s.next + 1 < s.stack.length);
    if (s.phase === 'ROLL') return `<button class="go" data-do="roll" id="do-roll">Roll ${S.diceFor(s, 'ROLL')}d10</button>` + (s.game === 'hound' ? '' : purge);
    if (s.phase === 'ASSIGN') {
      const both = [0, 1].map(i => {
        const n = S.step(s, { type: 'ASSIGN', signal: i }), sig = s.dice[i], stat = s.dice[1 - i], has = c => n.events.some(e => e.code === c), burn = n.state.status === 'BURNOUT';
        let good, bad;
        if (s.game === 'split') { good = `<span class="vh">Move with the ${sig}: </span>${sig <= 3 ? '1 node' : sig <= 7 ? '2 nodes' : sig <= 9 ? '1 node, and clear 1 Trace or erase a firewall' : '2 nodes, through firewalls'}`; bad = stat <= 4 ? '+1 Trace' : has('spike') ? 'a firewall, where it’s dashed' : has('fizzle') ? 'nothing lands' : has('hunted') ? `caught: +${n.state.trace - s.trace} Trace` : `${s.hunters.length > 1 ? `${hunterName()}s come` : `the ${hunterName().toLowerCase()} comes`} at you, along the dots`; }
        else { good = `<span class="vh">Lay the ${sig}: </span>${{ Straight: 'A straight', Elbow: 'An elbow', Cross: 'A cross' }[S.pieceFor(sig)]}`; bad =  stat <= S.RULES.circuit.clean[s.tier - 1] ? 'nothing' : stat <= 5 ? '+1 Trace' : s.tier > 3 ? 'a surge: burns dead cable or a random node' : 'a surge: a firewall on a random node'; }
        return `<button class="split" data-sig="${i}" id="sig${i}"><span>${A.die(sig)}<span>${good}</span></span><span class="hurt">${A.die(stat, true)}<span>${bad[0].toUpperCase() + bad.slice(1)}${burn ? '. You burn' : ''}</span></span></button>`;
      }).join('');
      return both + (s.game === 'split' ? '<button data-do="reroll" id="do-reroll"' + (buf ? '' : ' disabled') + '>Roll both again<small>1 Buffer</small></button>' : '') + purge;
    }
    if (s.game === 'ghost') return btn('CLOAK', s.cloaked ? 'Cloaked' : 'Cloak', '1 action', s.ap >= 1 && !s.cloaked) + btn('BUFFER_AP', '+1 action', '1 Buffer', buf) + purge + end;
    if (s.game === 'hound') return `<button data-do="placing" id="do-placing" aria-pressed="${placing}"${s.blocksLeft ? '' : ' disabled'}>${placing ? 'Pick a node' : 'Drop a block'}<small>${s.blocksLeft} left</small></button>` + btn('BUFFER_BLOCK', '+1 block', '1 Buffer', buf) + btn('PHASE', s.phased ? 'Phased' : 'Phase, clear 1 Trace', '1 Buffer', buf && !s.phased) + end;
    if (s.game === 'split') return (s.spoof ? btn('SPOOF', 'Clear 1 Trace', 'Instead of erasing a firewall', s.trace > 0) : '') + purge + end;
    return `<button data-do="turn" id="do-turn"${pipe && s.piece !== 'Cross' ? '' : ' disabled'}>Turn it</button><button class="go" data-do="lay" id="do-lay"${pipe ? '' : ' disabled'}>Lay it here${layCost(s)}</button>` + purge;
  }
  function prompt(s) {
    if (s.game === 'packet') return `Send a packet at the ${s.stack[s.next]}.`;
    if (s.phase === 'ROLL') return `Turn ${s.turn}. ${s.turn < 2 || s.game === 'circuit' ? '' : s.keys.length ? `${many(s.keys.length, 'key')} to go, then the core. ` : 'The core’s open. '}${s.game === 'split' || s.game === 'circuit' ? 'Roll two dice, then choose which one hurts.' : 'Roll for actions.'}`;
    if (s.phase === 'ASSIGN') return `You rolled ${s.dice.join(' and ')}. Pick a pair: cyan is ${s.game === 'circuit' ? 'your cable, magenta is static' : 'yours, magenta happens to you'}.`;
    if (s.phase === 'ACT') return placing ? 'Tap a node for the block.' : idle(s) ? 'Nothing left to do. The turn ends.' : s.ap ? `${many(s.ap, 'action')} left.${s.turn < 2 ? ' Tap a node to move there.' : ''}` : `No actions left. ${s.blocksLeft ? 'Drop a block' : 'Spend Buffer'}, or end your turn.`;
    if (s.phase === 'MOVE') return idle(s) ? 'Nothing left to do. The turn ends.' : `${s.moves ? `${many(s.moves, 'move')} left${s.slip ? '; firewalls don’t stop you' : ''}.${s.turn < 2 ? ' Tap a node to move there.' : ''}` : 'No moves left.'}${s.spoof ? ` You can clear 1 Trace${Object.values(S.targets(s)).includes('ERASE') ? ' or erase the firewall next to you' : ''}.` : s.moves ? '' : ' Clear Trace, or end your turn.'}`;
    const x = s.stat <= S.RULES.circuit.clean[s.tier - 1] ? 'nothing' : s.stat <= 5 ? '+1 Trace' : 'a surge';
    return `${pipe ? s.piece === 'Cross' ? 'A cross joins every side. Lay it, or tap another node.' : 'Tap the node again to turn it, then lay it.' : `Tap a node for the ${s.piece.toLowerCase()}.`} After that, static ${s.stat}: ${x}.`;
  }
  function runHTML() {
    const s = run.s, g = S.GAMES.find(g => g.id === s.game), over = s.status !== 'ACTIVE', me = tally().find(r => r.who === mem.who);
    const table = s.game !== 'packet' ? board(s) : `${A.corridor(s, run.fate || [], lockName(), mem.mark)}
      <div class="hand">${s.hand.map((c, i) => { const n = over ? null : S.step(s, { type: 'PLAY', card: i }), has = c => n && n.events.some(e => e.code === c), w = has('beat'); return `<button data-card="${i}" id="card${i}" class="${w && !over ? 'win' : ''}"${over ? ' disabled' : ''}>${c}<small>${over ? '' : w ? has('scrub') ? 'cracks it, clears 1' : 'cracks it' : n.state.status === 'BURNOUT' ? 'burns you' : '+1 Trace'}</small></button>`; }).join('')}</div>`;
    const lost = s.status === 'BURNOUT', last = mem.runs[mem.runs.length - 1] || {};
    const why = lost ? `${say} Trace hit ${s.maxTrace}.${run.tip ? ` Next time: ${run.tip}` : ''}` : s.status === 'WIN' ? `${T.win[s.tier - 1].toLocaleString('en-US')} for the win${s.held ? `, ${s.held * T.cache[s.tier - 1]} for ${many(s.held, 'cache')}` : ''}.` : s.points ? 'You kept one cache.' : 'You left with nothing.';
    const end = over ? `<div class="end ${lost ? 'lost' : ''}"><h2 tabindex="-1" id="endhead">${{ WIN: 'You’re in and out', BURNOUT: 'Burned', OUT: 'Jacked out' }[s.status]}</h2><div><span class="big">${s.points.toLocaleString('en-US')}</span> points${s.status === 'WIN' && me ? `, streak ${me.streak}` : ''}</div><p>${esc(why)}</p>
      <div class="acts"><button class="go" data-do="begin" id="do-begin">Run another</button><button data-do="setup" id="do-setup">Change the setup</button></div>
      <div><p class="note" style="margin-bottom:6px">How did that feel?</p><div class="acts feel">${['Too easy', 'About right', 'Too hard'].map((f, i) => press(last.feel === f, `data-feel="${f}" id="feel${i}"`, f)).join('')}</div></div></div>` : '';
    const n = Math.min(s.trace, s.maxTrace), count = (art, got, of, word) => `<span class="got" role="img" aria-label="${got} of ${of} ${word}">${art.replace('class="ico"', `class="ico${got ? '' : ' off'}"`)}<b>${got}<small>/${of}</small></b></span>`;
    const first = s.turn === 1 && !s.trace && !run.log.length, streak = me ? me.streak : 0;
    return `<div class="run g-${s.game}${over ? ' over' : ''}"><div class="hud"><h2>${g.name}, T${s.tier}</h2><span class="dim board">${S.BOARDS[s.board].name}</span>${over ? '' : `<button class="quiet menu" data-do="menu" id="do-menu" aria-expanded="${menu}">Menu</button>`}
      <div class="meter" role="img" aria-label="Trace ${n} of ${s.maxTrace}"><span>Trace</span><div>${Array.from({ length: s.maxTrace }, (_, i) => `<i class="${i < n ? 'on' : ''}${i === n - 1 && before && before.trace < s.trace ? ' hit' : ''}"></i>`).join('')}</div><b>${n}<small>/${s.maxTrace}</small></b></div>
      <div class="kit"><span class="got" role="img" aria-label="${s.buffer} Buffer"><span>Buffer</span><span class="cells">${'<i></i>'.repeat(s.buffer) || '<b>0</b>'}</span></span>${s.need ? count(A.KEY, s.got, s.need, 'keys') : ''}${s.game !== 'packet' ? count(A.CASE, s.held, 2, 'caches') : ''}</div></div>
      <div class="table">${table}</div><div class="right">${end || `<div class="dock">${ask ? padHTML() : `<div class="say" id="say" tabindex="-1">${s.phase === 'PLACE' ? A.held(s.piece, pipe ? pipe.rot + run.turnBy : 0) : ''}<p>${first ? `${goal(s)}<br>` : say ? `<span class="dim">${esc(say)}</span><br>` : ''}<b>${prompt(s)}</b></p></div><div class="acts n${s.phase === 'ASSIGN' ? ' pairs' : ''}">${actions(s)}</div>`}</div>
      <div class="acts">${run.past.length && !ask && !idle(s) ? '<button class="quiet" data-do="back" id="do-back">Undo</button>' : ''}${sure ? `<button data-act="JACK" id="a-JACK">${s.held >= 2 ? `Leave with ${pts(T.cache[s.tier - 1])}` : 'Leave with nothing'}${streak ? `<small>Ends your streak of ${streak}</small>` : ''}</button><button class="quiet" data-do="stay" id="do-stay">Stay in</button>` : '<button class="quiet" data-do="jack" id="do-jack">Jack out</button>'}</div>`}
      <details id="d-rules"><summary>How it works</summary><ul>${rulesFor(s.game, s.tier).map(t => `<li>${t}</li>`).join('')}<li>Jack out: ${W.OUT}</li></ul></details>
      <details id="d-mark"><summary>Change your icon</summary>${marks()}</details>
      <details id="d-log"><summary>What happened</summary><ol class="log">${run.log.map(([t, c]) => `<li class="${c}">${esc(t)}</li>`).join('') || '<li>Nothing yet.</li>'}</ol></details></div></div>`;
  }

  /* ── points ── */
  function tally() {
    const by = {};
    for (const r of mem.runs) { const m = by[r.who] = by[r.who] || { who: r.who, pts: 0, runs: 0, wins: 0, streak: 0, best: 0 }; m.pts += r.pts; m.runs++; if (r.res === 'WIN') { m.wins++; m.streak++; m.best = Math.max(m.best, m.streak); } else m.streak = 0; }
    return Object.values(by).sort((a, b) => b.pts - a.pts || b.best - a.best);
  }
  function report() {
    const rows = {}; for (const r of mem.runs) { const k = `${S.GAMES.find(g => g.id === r.g)?.name} T${r.t}`, m = rows[k] = rows[k] || { n: 0, w: 0, f: {} }; m.n++; if (r.res === 'WIN') m.w++; if (r.feel) m.f[r.feel] = (m.f[r.feel] || 0) + 1; }
    return `Skim lab ${VERSION}\n` + Object.keys(rows).sort().map(k => `${k}: won ${rows[k].w} of ${rows[k].n}${Object.entries(rows[k].f).map(([f, n]) => `, ${f.toLowerCase()} ×${n}`).join('')}`).join('\n');
  }
  function points() {
    const rows = tally();
    $('#v-points').innerHTML = `<h2>The board</h2>${rows.length ? `<table><thead><tr><th>Handle</th><th class="n">Points</th><th class="n">Won</th><th class="n">Best streak</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.who)}</td><td class="n">${r.pts.toLocaleString('en-US')}</td><td class="n">${r.wins} of ${r.runs}</td><td class="n">${r.best}</td></tr>`).join('')}</tbody></table>` : '<p class="lead">Nobody’s on it yet. Win a skim.</p>'}
      <div class="row"><label class="f"><span>Playing as</span><input type="text" id="who" maxlength="24" value="${esc(mem.who)}"></label></div>
      <p class="note">Scores stay in this browser. Pass the device around and change the handle.</p>
      <h3>Played on paper?</h3><div class="row"><label class="f"><span>Game</span><select id="p-game">${S.GAMES.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}</select></label><label class="f"><span>Tier</span><select id="p-tier">${[1, 2, 3, 4, 5].map(t => `<option value="${t}">T${t} ${T.name[t - 1]}</option>`).join('')}</select></label><label class="f"><span>Caches</span><select id="p-held"><option>0</option><option>1</option><option>2</option></select></label><label class="f"><span>How it ended</span><select id="p-res"><option value="WIN">Won</option><option value="BURNOUT">Burned</option><option value="OUT">Jacked out</option></select></label><button data-do="paper">Add the run</button></div>
      <h3>Playtest results</h3><p class="note">Wins and how each run felt, by game and tier, ready to paste into a message.</p><div class="acts"><button data-do="copy"${mem.runs.length ? '' : ' disabled'}>Copy my results</button><button class="quiet" data-do="undo"${mem.runs.length ? '' : ' disabled'}>Take back the last run</button></div><pre class="note" id="copied" style="white-space:pre-wrap"></pre>`;
  }

  /* ── paper: drawn from the same numbers ── */
  function map(b, size = 5) {
    let o = `<svg viewBox="0 0 252 252" role="img" aria-label="${b ? b.id : 'Blank grid'}"><rect x="1" y="1" width="250" height="250" fill="#fff" stroke="#111" stroke-width="2"/>`;
    const at = {}; const add = (x, y, t, f) => { (at[x + ',' + y] = at[x + ',' + y] || []).push([t, f]); };
    if (b) { add(0, 4, 'IN'); add(4, 0, 'CORE'); b.walls.forEach(([x, y], i) => add(x, y, 'W' + (i + 1), 1)); b.keys.forEach(([x, y], i) => add(x, y, 'K' + (i + 1))); b.relays.forEach(([x, y], i) => add(x, y, 'R' + (i + 1))); b.caches.forEach(([x, y]) => add(x, y, 'C')); b.scanners.forEach(([x, y, d], i) => add(x, y, 'S' + (i + 1) + ' ' + '↑→↓←'[d])); }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const m = at[x + ',' + y] || [], X = 1 + x * 50, Y = 1 + y * 50;
      o += `<rect x="${X}" y="${Y}" width="50" height="50" fill="${m.some(t => t[1]) ? '#ddd' : 'none'}" stroke="#777"/>` + m.map(([t], i) => `<text x="${X + 25}" y="${Y + 25 + (i - (m.length - 1) / 2) * 16 + 5}" text-anchor="middle" font-family="Roboto Mono,monospace" font-size="${15}" font-weight="700" fill="#111">${t}</text>`).join('');
    }
    return o + '</svg>';
  }
  function paper() {
    const R = S.RULES, box = (n, c = '') => `<span class="boxes ${c}">${'<i></i>'.repeat(n)}</span>`, g = id => `<h3>${S.GAMES.find(g => g.id === id).roll}: ${S.GAMES.find(g => g.id === id).name}</h3>${rulesFor(id).map(t => `<p>${t}</p>`).join('')}`;
    const tiers = f => [0, 1, 2, 3, 4].map(f).join('');
    $('#v-paper').innerHTML = `<div class="row"><h2>On paper</h2>${window.self === window.top ? '<button data-do="print">Print both pages</button>' : ''}</div><p class="lead">You need a pencil and a few d10s. ${window.self === window.top ? '' : 'To print it, open the lab’s own file in a browser. This page can’t.'}</p>
    <div class="sheet"><h2>CRANK skims</h2><p><i>${INTROS[mem.intro]}</i></p>
      <div class="two"><div><h3>Set up</h3><p><b>1.</b> Pick a tier.</p><p><b>2.</b> Roll 1d10 for the game (overleaf) and 1d10 for the board: 1–2 is BP1, 3–4 BP2, 5–6 BP3, 7–8 BP4, 9–10 BP5.</p><p><b>3.</b> Buffer: SMART Deck I, II or III gives 1, 2 or 3. A Hacking Visor, or Interface 6 or more, gives +1. Start with 3 at most.</p><p><b>4.</b> If you like, roll Interface against the tier’s Diff. Pass: +1 Buffer or +1 Trace box. Critical (a 10, or beat it by 5): both. Still 3 Buffer at most.</p><p><b>5.</b> Copy what the game uses onto the grid. Each square is a node. IN is the entry port, where you start.</p>
        <h3>Win, burn, or jack out</h3><p><b>Win:</b> ${W.WIN}</p><p><b>Burn:</b> ${W.BURN}</p><p><b>Jack out:</b> ${W.OUT}</p></div>
      <div><h3>Your run</h3><div class="blank">${map(null)}</div><p style="margin-top:8px"><b>Trace</b> ${box(6)}</p><p style="margin-top:6px"><b>Buffer</b> ${box(3, 'r')}</p><p style="margin-top:6px"><b>Packets</b> ${box(6)}</p></div></div>
      <h3>Tiers</h3><div class="scroll"><table><thead><tr><th></th>${tiers(i => `<th class="n">T${i + 1} ${T.name[i]}</th>`)}</tr></thead><tbody><tr><td>Win</td>${tiers(i => `<td class="n">${T.win[i].toLocaleString('en-US')}</td>`)}</tr><tr><td>Each cache</td>${tiers(i => `<td class="n">+${T.cache[i]}</td>`)}</tr><tr><td>Interface Diff</td>${tiers(i => `<td class="n">${T.diff[i]}</td>`)}</tr></tbody></table></div>
      <h3>Score</h3><div class="scroll"><table><thead><tr><th>Game and tier</th><th>Won, burned or out</th><th>Points</th><th>Streak</th></tr></thead><tbody>${'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>'.repeat(8)}</tbody></table></div>
      <h3>Packet War stacks</h3><p>Cover the row and slide the cover along, so you only see the first two.</p><div class="scroll"><table><thead><tr><th></th>${S.BOARDS.map(b => `<th class="n">${b.id}</th>`).join('')}</tr></thead><tbody>${tiers(i => `<tr><td>T${i + 1}</td>${S.STACKS[i].map(k => `<td class="n">${k.join(' ')}</td>`).join('')}</tr>`)}</tbody></table></div></div>
    <div class="sheet"><h2>The five games</h2><p>Numbers with slashes run T1 to T5.</p><div class="two"><div>${g('packet')}${g('ghost')}${g('hound')}</div><div>${g('split')}${g('circuit')}</div></div>
      <h3>Boards</h3><p>K is a key, C a cache, R a relay (Circuit Breach only), S a scanner and the way it starts (Ghost Sweep only). Use them in number order. W is a firewall: use the first few, as below. If one shares a node with something you’re using, leave it off.</p>
      <div class="scroll"><table><thead><tr><th>Firewalls</th>${tiers(i => `<th class="n">T${i + 1}</th>`)}</tr></thead><tbody>${['ghost', 'hound', 'split', 'circuit'].map(k => `<tr><td>${S.GAMES.find(g => g.id === k).name}</td>${tiers(i => `<td class="n">${R[k].walls[i]}</td>`)}</tr>`).join('')}</tbody></table></div>
      <div class="maps" style="margin-top:8px">${S.BOARDS.map(b => `<div>${map(b)}<b>${b.id}</b> ${b.name}</div>`).join('')}</div></div>`;
  }

  function words() {
    $('#v-words').innerHTML = `<h2>Words to pick</h2><p class="lead">These are drafts. Pick one of each and the whole lab uses it, the sheet included.</p>
    <fieldset><legend>What guards a system</legend><p class="note" style="margin-bottom:8px">In place of “ICE”. The first is a number you beat in Packet War, the second chases you in Split-Die Breach.</p><div class="opts">${NAMES.map(([a, b], i) => press(mem.names === i, `data-names="${i}" id="n${i}"`, `${a}s and ${b}s`)).join('')}</div></fieldset>
    <fieldset><legend>The opening</legend><div class="opts" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${INTROS.map((t, i) => press(mem.intro === i, `data-intro="${i}" id="i${i}"`, t)).join('')}</div></fieldset>`;
  }

  /* ── balance ── */
  const BANDS = [[75, 95], [65, 85], [55, 75], [40, 62], [25, 48]]; let job = 0;
  function balance() {
    $('#v-balance').innerHTML = `<h2>How often a good player wins</h2><p class="lead">A bot that plans one turn ahead plays each tier. The gold box is the range we’re after. A sharp person can beat the bot.</p>
      <div class="row"><label class="f"><span>Game</span><select id="b-game">${S.GAMES.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}</select></label><label class="f"><span>Buffer</span><select id="b-buf"><option>0</option><option selected>1</option><option>2</option><option>3</option></select></label><button class="go" data-do="sim">Run 300 a tier</button></div><div id="b-out" aria-live="polite"></div>`;
  }
  async function sim() {
    const me = ++job, game = $('#b-game').value, buffer = +$('#b-buf').value, res = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0];
    for (let t = 0; t < 5; t++) while (n[t] < 300) {
      const until = performance.now() + 60; while (n[t] < 300 && performance.now() < until) { n[t]++; if (globalThis.SkimBot.play({ game, tier: t + 1, buffer }).status === 'WIN') res[t]++; }
      if (me !== job) return;
      $('#b-out').innerHTML = BANDS.map(([lo, hi], i) => { const w = n[i] ? Math.round(100 * res[i] / n[i]) : 0; return `<div class="balrow"><b>T${i + 1}</b><div class="bar"><i style="width:${w}%"></i><u style="left:${lo}%;width:${hi - lo}%"></u></div><span>${n[i] ? w + '%' : '…'} <span class="dim">${lo}–${hi}</span></span></div>`; }).join('');
      await new Promise(r => setTimeout(r));
    }
  }

  /* ── drawing and tapping ── */
  let heard = '';
  function draw() {
    const held = document.activeElement && document.activeElement.id, open = [...document.querySelectorAll('#v-play details[open]')].map(d => d.id);
    $('nav').innerHTML = VIEWS.map(([id, t]) => `<button data-view="${id}" id="nav-${id}"${id === view ? ' aria-current="page"' : ''}>${t}</button>`).join('');
    document.body.classList.toggle('running', view === 'play' && !!run && run.s.status === 'ACTIVE' && !menu);
    for (const [id] of VIEWS) $('#v-' + id).hidden = id !== view;
    if (view === 'play') {
      $('#v-play').innerHTML = run ? (ask && run.s.status !== 'ACTIVE' ? padHTML() : runHTML()) : ask ? padHTML() : setup();
      const room = $('#v-play .room'); if (room && before) { A.move(room, before, run.s, run.turnBy); } before = null;
      for (const id of open) { const d = document.getElementById(id); if (d) d.open = true; }
      const el = held && document.getElementById(held), s = run && run.s, live = run && s.status === 'ACTIVE' && !ask;
      const spot = live && sure ? $('#a-JACK') : held === 'do-stay' ? $('#do-jack') : live && Object.keys(S.targets(s, placing)).length ? $('.hot[tabindex="0"]') : $('#say') || $('.pad button') || $('#do-begin'); let told = false;
      if (run && run.s.status !== 'ACTIVE' && !ask && !(held && /^(nav|g-|t\d)/.test(held)) && $('#endhead') && !run.shown) { run.shown = true; $('#endhead').focus({ preventScroll: true }); $('.end').scrollIntoView({ block: 'nearest' }); told = true; } else if (el && !el.disabled) el.focus({ preventScroll: true }); else if (held && spot) { spot.focus({ preventScroll: true }); told = spot.id === 'say'; if (sure) spot.scrollIntoView({ block: 'nearest' }); }
      /* read out what just happened, unless focus is about to do it */
      const laid = live && pipe ? ` ${s.piece} joins ${S.ports({ type: s.piece, rot: pipe.rot }).map(d => ['up', 'right', 'down', 'left'][(d + run.turnBy) % 4]).join(' and ')}.` : '';
      const now = ask ? `${ask.label}${ask.got.length ? ` So far: ${ask.got.join(', ')}.` : ''}` : live ? `${say}${laid} ${sure ? 'Leave now?' : prompt(s)}`.trim() : run ? $('.end').innerText.split('Run another')[0] : ''; if (now !== heard) { heard = now; $('#live').textContent = told && live ? '' : now; }
    } else { ({ points, paper, words, balance })[view](); const el = held && document.getElementById(held); if (el) el.focus({ preventScroll: true }); }
  }
  const DO = {
    back: undo, begin: () => { run = null; begin(); }, setup: () => { run = null; ask = null; save(); draw(); }, check: () => check(),
    chkbuf: () => { chk.buffer = true; chk.trace = false; save(); draw(); }, chktr: () => { chk.trace = true; chk.buffer = false; save(); draw(); },
    roll: () => roll('ROLL'), reroll: () => roll('REROLL'), menu: () => { menu = !menu; draw(); }, unask: () => { ask = null; save(); draw(); },
    placing: () => { placing = !placing; save(); draw(); }, jack: () => { sure = true; save(); draw(); }, stay: () => { sure = false; save(); draw(); },
    turn: () => { pipe.rot = (pipe.rot + 1) % 4; save(); draw(); }, lay: () => act({ type: 'PLACE', at: pipe.at, rot: pipe.rot }), undie: () => { ask.got.pop(); save(); draw(); },
    paper: () => { const t = +$('#p-tier').value, res = $('#p-res').value, held = +$('#p-held').value; mem.runs.push({ who: mem.who, g: $('#p-game').value, t, res, held, paper: true, pts: res === 'WIN' ? S.pointsFor(t, held) : res === 'OUT' && held === 2 ? T.cache[t - 1] : 0, at: Date.now() }); save(); draw(); },
    undo: () => { mem.runs.pop(); save(); draw(); }, copy: async () => { const t = report(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { /* shown below instead */ } $('#copied').textContent = (ok ? 'Copied:' : 'Copy this:') + '\n' + t; },
    print: () => window.print(), sim: () => sim()
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button,.tap'); if (!b || b.disabled) return; const d = b.dataset, s = run && run.s;
    if (d.mark) { mem.mark = +d.mark; save(); return draw(); }
    if (d.view) { view = d.view; menu = false; job++; draw(); window.scrollTo(0, 0); }
    else if (d.do) DO[d.do]();
    else if (d.die) { ask.got.push(+d.die); if (ask.got.length === ask.n) { const a = ask; ask = null; a.then(a.got); } else { save(); draw(); } }
    else if (d.tier) { mem.opts.tier = +d.tier; chk = null; save(); draw(); } else if (d.game) { mem.opts.game = d.game; save(); draw(); }
    else if (d.names) { mem.names = +d.names; save(); draw(); } else if (d.intro) { mem.intro = +d.intro; save(); draw(); }
    else if (d.feel) { mem.runs[mem.runs.length - 1].feel = d.feel; save(); draw(); }
    else if (ask) return;
    else if (d.card) act({ type: 'PLAY', card: +d.card }); else if (d.sig) act({ type: 'ASSIGN', signal: +d.sig }); else if (d.act) act({ type: d.act });
    else if (d.cell) {
      const type = S.targets(s, placing)[d.cell]; if (!type) return;
      if (type !== 'PLACE') return act({ type, at: d.cell });
      if (pipe && pipe.at === d.cell) pipe.rot = (pipe.rot + 1) % 4;
      else { const grow = rot => S.power({ ...s, pipes: [...s.pipes.filter(p => p.k !== d.cell), { k: d.cell, type: s.piece, rot }] }).length; pipe = { at: d.cell, rot: [0, 1, 2, 3].reduce((a, r) => grow(r) > grow(a) ? r : a, 0) }; }
      save(); draw();
    }
  });
  document.addEventListener('keydown', e => {                    // arrows walk the board; Enter or Space taps
    const on = e.target.closest && e.target.closest('.hot'); if (on && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (on.classList.contains('tap')) on.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
    const at = /^c(\d+)$/.exec(document.activeElement && document.activeElement.id), go = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!at || !go) return; const i = +at[1], n = i + go; e.preventDefault();
    if (n < 0 || n > 24 || (Math.abs(go) === 1 && Math.floor(n / 5) !== Math.floor(i / 5))) return; document.getElementById('c' + n).focus();
  });
  document.addEventListener('change', e => {
    const o = mem.opts, v = e.target.value, id = e.target.id;
    if (id === 'o-board') o.board = v; else if (id === 'o-deck') o.deck = +v; else if (id === 'o-own') o.own = v === '1'; else if (id === 'o-visor') o.visor = e.target.checked;
    else if (id === 'o-bonus') o.bonus = Math.max(0, Math.min(30, Math.round(+v) || 0)); else if (id === 'who') { mem.who = v.trim().slice(0, 24) || 'Ghostline'; } else return;
    save();
  });
  if (!run && mem.ask && mem.ask.pre && mem.opts.own) { const { pre, got } = mem.ask; pre.check ? check(pre.check) : begin(pre); if (ask && Array.isArray(got)) ask.got = got.slice(0, ask.n - 1); }
  if (run && run.s.status === 'ACTIVE') { const a = kept.ask, kind = run.s.phase === 'SPIKE' ? 'SPIKE' : a && ROLLS[a.kind] && S.diceFor(run.s, a.kind) ? a.kind : ''; if (kind && (mem.opts.own || kind === 'SPIKE')) { roll(kind); if (ask && a && a.kind === kind && Array.isArray(a.got)) ask.got = a.got.slice(0, ask.n - 1); } }
  draw(); settle();
}
