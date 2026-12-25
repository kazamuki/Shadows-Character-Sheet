/* The skims' rules in words, once, for the screen and the printed sheet. Neither keeps a copy of its own: change a line here
   and both change. build.mjs runs check() and won't build if a line breaks. No DOM in here. */
globalThis.SkimWords = (() => {
  'use strict';
  const S = globalThis.Skims, T = S.TIERS, KEYED = ['ghost', 'hound', 'split'];
  /* tier 0 is the printed sheet: it lists all five tiers, and says which way things face, because paper never gets turned. */
  let tier = 0, lock = 'cipher', hunter = 'tracer';
  const cap = w => w[0].toUpperCase() + w.slice(1);
  const five = a => tier ? String(a[tier - 1]) : a.every(v => v === a[0]) ? String(a[0]) : a.join(' / ');
  const paper = t => tier ? [] : [t];
  const at0 = a => tier && !a[tier - 1];                  // on screen, a tier that has none of these doesn't mention them
  const line = (...parts) => parts.filter(([, a]) => !at0(a)).map(([name, a]) => `${name}: ${five(a)}.`).join(' ');
  const win = r => tier ? `${r.keys[tier - 1] ? 'Take every key, then reach the core,' : 'Reach the core'} before your Trace fills.` : `Take every key${r.keys[0] ? '' : ', if your tier has any'}, then reach the core, before your Trace fills.`;
  const EACH = 'Then Trace goes up 1, every turn.';

  const RULE = {
    packet: r => [`Crack every ${lock} in the stack before your Trace fills.`, `Roll 6d10. Those are your packets. The ${lock}s wait in a stack; you see the first two.`, `Send a packet at the first ${lock}. Equal or higher cracks it. Lower costs 1 Trace. Either way the ${lock} and the packet are gone.`, 'A 1 cracks an 8, 9 or 10. A 5 that cracks one clears 1 Trace.', 'Buffer: +3 to your next packet, or swap the first two in the stack.', line(['Trace', r.trace])],
    ghost: r => [win(r), 'Roll 1d10 for actions: 1–3 gives 1, 4–7 gives 2, 8–10 gives 3.', 'Move costs 1. Cloak costs 1 and hides you from scan grids this turn. Scramble a scanner next to you for 2: it’s blind for this check and the next.', 'Each scanner throws a scan grid in front of it. Stepping into one: +1 Trace.', `To end your turn, every scanner makes a quarter turn right. If a grid is on you now: +2 Trace. ${EACH}`, 'Firewalls stop grids. Scanners block your way.', 'Buffer: +1 action, or clear 1 Trace.', line(['Trace', r.trace], ['Keys', r.keys], ['Scanners', r.scanners], ['Grid length', r.beam])],
    hound: r => [win(r), 'Roll 1d10 for actions: 1–3 gives 1, 4–7 gives 2, 8–10 gives 3. Each moves you 1 node. You can slip past a hunter-killer on your own move.', `Then each hunter-killer runs. It goes straight until something stops it, then turns${at0([0, 1, 1, 1, 1]) ? ' right' : ': the first one right, the second one left'}. Its path crosses you: +2 Trace. ${EACH}`, 'Blocks go on any open node and last 2 turns. Not on a key, a hunter-killer or the core.', 'Buffer: +1 block, or phase (they can’t touch you this turn, and clear 1 Trace).', ...paper('The first starts on the core facing left. The second starts top left facing right.'), line(['Trace', r.trace], ['Keys', r.keys], ['Hunter-killers', r.hounds], ['Speed', r.speed], ['Blocks', r.blocks])],
    split: r => [win(r), 'Roll 2d10. Pick one to move with. The other one happens to you first.', 'Move: 1–3 is 1 node. 4–7 is 2. 8–9 is 1, and you may clear 1 Trace or erase a firewall next to you. 10 is 2, straight through firewalls.', `Happens to you: 1–4 is +1 Trace. 5–7 puts up a firewall${tier ? ' where the board shows it dashed' : ' on the row above you (5 or 6 in the middle column, 7 in the fourth)'}. 8–10 moves every ${hunter} toward you, through firewalls.`, `A ${hunter} closes the longer gap first, sideways on a tie. It reaches you: +2 Trace.`, 'A new firewall never lands on you, a key, a cache, the entry port or the core.', ...paper('In the top row, it lands in your own row.'), 'Buffer: roll both again, or clear 1 Trace.', ...paper(`The first ${hunter} starts on the core, the second at the top middle.`), line(['Trace', r.trace], ['Keys', r.keys], [cap(hunter) + 's', r.hunters], ['Speed', r.speed])],
    circuit: r => ['Run live cable from the entry port to the core before your Trace fills.', 'Roll 2d10. Pick one for cable, then lay it on any open node, turned how you like. 1–4 is a straight, 5–8 an elbow, 9–10 a cross.', 'The other die is static. 1–2 is nothing at T1 and T2. Otherwise 1–5 is +1 Trace, and 6–10 surges.', 'Surge: roll 2d10 for a column and a row (1–2 is the first, 9–10 the fifth). A firewall goes up there. On live cable, a relay, the entry port or the core: +1 Trace instead. On a firewall or a cache: nothing.', 'At T4 and T5 a surge burns the first cable you laid that isn’t live, if there is one. It becomes a firewall.', 'Relays connect on all sides. Live cable through a cache takes it.', 'Buffer: clear 1 Trace.', line(['Trace', r.trace], ['Relays', r.relays])]
  };
  const using = (names, t, f) => { [lock, hunter] = names.map(n => n.toLowerCase()); tier = t; try { return f(); } finally { tier = 0; } };
  const rules = (id, t, names) => using(names, t, () => RULE[id](S.RULES[id]));

  /* The point of a run in a line or two, before the first roll. */
  const goal = (s, names) => using(names, s.tier, () => {
    const what = { packet: `Crack all ${s.stack && s.stack.length} ${lock}s.`, circuit: 'Run live cable to the core.' }[s.game] || (s.need ? `Take ${s.need > 1 ? `the ${s.need} keys` : 'the key'}, then reach the core.` : 'Reach the core.');
    return `${what} ${s.game === 'ghost' || s.game === 'hound' ? `Trace goes up 1 every turn. At ${s.maxTrace}` : `If Trace hits ${s.maxTrace}`}, you burn and score nothing.${s.game === 'packet' ? '' : ` Caches are extra: ${T.cache[s.tier - 1]} each if you win.`}`;
  });

  const WIN = 'Do what the game asks: crack the whole stack, or reach the core with every key your tier has. Score the win, plus each cache you hold.';
  const BURN = 'Your Trace fills. You score nothing and your streak ends.';
  const OUT = 'Leave any time. Hold both caches and you score one. Otherwise nothing. Your streak ends.';

  /* Words we've dropped. They come back by accident, on one of the two and not the other, so the build looks for them. */
  const GONE = /laser grid|clock \+1|the clock|trace ticks|sight line|cyan brackets/i, GONE_IN_RULES = /\b(hounds?|vaults?|walls?|squares?|pipes?|beams?|dogs?)\b/i;
  function check(source) {
    const bad = [], names = ['Cipher', 'Tracer'], old = GONE.exec(source); if (old) bad.push(`lab.js still says "${old[0]}"`);
    for (const { id } of S.GAMES) for (let t = 0; t <= 5; t++) {
      const where = `${id} ${t ? 'T' + t : 'on paper'}`, lines = rules(id, t, names); if (t) lines.push(goal(S.start({ game: id, tier: t, board: 0, buffer: 1, hand: [1, 2, 3, 4, 5, 6] }), names));
      const text = lines.join(' '), none = t && KEYED.includes(id) && !S.RULES[id].keys[t - 1], hit = GONE.exec(text) || GONE_IN_RULES.exec(text);
      if (hit) bad.push(`${where}: "${hit[0]}"`);
      if (none && /take (the|every)[^.]*key|keys:/i.test(text)) bad.push(`${where}: asks for a key, and has none`);
      if (/undefined|NaN/.test(text)) bad.push(`${where}: a hole in the text`);
    }
    return bad;
  }
  return { rules, goal, WIN, BURN, OUT, check };
})();
