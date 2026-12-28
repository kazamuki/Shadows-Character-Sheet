/* node tools/skim-lab/build.mjs [out.html]: the lab as one file that needs no network. Its rules are the app's
   (src/engine/skims.js), and of the game data it carries only resources.crank.skims. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './load.mjs';
const at = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const skims = JSON.stringify(globalThis.window.SHADOWS_DATA.resources.crank.skims);
const engine = `window.SHADOWS_DATA = { resources: { crank: { skims: ${skims} } } };\n${at('../../src/engine/skims.js')}\nglobalThis.Skims = Skims;`;
const parts = { FONTS: at('../../src/styles/fonts.css'), CSS: at('lab.css'), ENGINE: engine, BOT: at('bot.js'), WORDS: at('../../src/ui/skims-words.js'), ART: at('../../src/ui/skims-art.js'), MOTION: at('../../src/ui/skims-motion.js'), LAB: at('lab.js') };
/* the screen and the printed sheet share the app's words; stop here if a line broke, or an old word came back */
const { check } = await import('./check-words.mjs');
const bad = check(parts.LAB + parts.ART + parts.MOTION); if (bad.length) { console.error('Not built:\n  ' + bad.join('\n  ')); process.exit(1); }
const out = process.argv[2] || fileURLToPath(new URL('crank-skims-lab.html', import.meta.url));
writeFileSync(out, at('lab.html').replace(/\/\*(FONTS|CSS|ENGINE|BOT|WORDS|ART|MOTION|LAB)\*\//g, (_, k) => parts[k]));
console.log('wrote ' + out);
