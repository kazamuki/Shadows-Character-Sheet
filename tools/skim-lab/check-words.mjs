/* The words' check (src/ui/skims-words.js): no dropped word comes back, a tier with no keys mentions none, and no line has a hole.
   build.mjs runs it and won't build if a line breaks; tests/skims.test.mjs runs it on the rules and the goal. */
import { run } from './load.mjs';
run('../../src/ui/skims-words.js', '\n;globalThis.SkimWords = SkimWords;');

export function check(source = '') {
  const S = globalThis.Skims, { rules, goal } = globalThis.SkimWords, KEYED = ['ghost', 'hound', 'split'];
  /* Words we've dropped. They come back by accident, on one of the two and not the other, so the build looks for them. */
  const GONE = /laser grid|clock \+1|the clock|trace ticks|sight line|cyan brackets/i, GONE_IN_RULES = /\b(hounds?|vaults?|walls?|squares?|pipes?|beams?|dogs?)\b/i;
  const bad = [], data = globalThis.window.SHADOWS_DATA.resources.crank.skims, old = GONE.exec(source);
  const names = data.names ? [data.names.lock, data.names.hunter] : ['Cipher', 'Daemon'];
  if (old) bad.push(`the screen still says "${old[0]}"`);
  for (const { id } of S.GAMES) for (let t = 0; t <= 5; t++) {
    const where = `${id} ${t ? 'T' + t : 'on paper'}`, lines = rules(id, t, names); if (t) lines.push(goal(S.start({ game: id, tier: t, board: 0, buffer: 1, hand: [1, 2, 3, 4, 5, 6] }), names));
    const text = lines.join(' '), none = t && KEYED.includes(id) && !S.RULES[id].keys[t - 1], hit = GONE.exec(text) || GONE_IN_RULES.exec(text);
    if (hit) bad.push(`${where}: "${hit[0]}"`);
    if (none && /take (the|every)[^.]*key|keys:/i.test(text)) bad.push(`${where}: asks for a key, and has none`);
    if (/undefined|NaN/.test(text)) bad.push(`${where}: a hole in the text`);
  }
  return bad;
}
