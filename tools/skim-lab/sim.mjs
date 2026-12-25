/* Balance check: node tools/skim-lab/sim.mjs [runs] [game] [buffer]. Win % at each tier, against the plan's bands. */
import { fork } from 'node:child_process';
import './engine.js'; import './bot.js';
const S = globalThis.Skims, B = globalThis.SkimBot, BANDS = [[75, 95], [65, 85], [55, 75], [40, 62], [25, 48]];
const [runs = '1000', only, buffer = '1', child] = process.argv.slice(2);
if (process.env.SKIM_SET) for (const [p, v] of Object.entries(JSON.parse(process.env.SKIM_SET))) { const [g, f] = p.split('.'); S.RULES[g][f] = v; }
if (!child) {
  const games = only && only !== 'all' ? [only] : S.GAMES.map(g => g.id);
  console.log(`Win % with ${buffer} Buffer, ${runs} runs a cell. Boards: each board's own rate, BP1 to BP5.`);
  const out = await Promise.all(games.map(g => new Promise(ok => { const c = fork(process.argv[1], [runs, g, buffer, 'child']); let m = ''; c.on('message', x => { m = x; }); c.on('exit', code => ok(code ? `${g} failed` : m)); })));
  console.log(out.join('\n'));
} else {
  const n = +runs, lines = [];
  for (let tier = 1; tier <= 5; tier++) {
    const rate = (skill, board, k) => { let w = 0; for (let i = 0; i < k; i++) if (B.play({ game: only, tier, buffer: +buffer, board }, skill).status === 'WIN') w++; return 100 * w / k; };
    const per = [0, 1, 2, 3, 4].map(b => rate('good', b, Math.ceil(n / 5))), good = per.reduce((a, b) => a + b) / 5, [lo, hi] = BANDS[tier - 1];
    lines.push(`${only.padEnd(8)}T${tier} good ${good.toFixed(0).padStart(3)}  careless ${rate('careless', undefined, Math.ceil(n / 3)).toFixed(0).padStart(3)}  band ${lo}–${hi} ${good < lo ? 'LOW ' : good > hi ? 'HIGH' : 'ok  '} boards ${per.map(p => p.toFixed(0)).join(' ')}`);
  }
  process.send(lines.join('\n'));
}
