/* node tools/skim-lab/build.mjs [out.html]: the lab as one file that needs no network. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const parts = { FONTS: at('../../src/styles/fonts.css'), CSS: at('lab.css'), ENGINE: at('engine.js'), BOT: at('bot.js'), WORDS: at('words.js'), ART: at('art.js'), LAB: at('lab.js') };
/* the screen and the printed sheet share words.js; stop here if a line in it broke, or an old word came back */
await import('./engine.js'); await import('./words.js');
const bad = globalThis.SkimWords.check(parts.LAB + parts.ART); if (bad.length) { console.error('Not built:\n  ' + bad.join('\n  ')); process.exit(1); }
const out = process.argv[2] || fileURLToPath(new URL('crank-skims-lab.html', import.meta.url));
writeFileSync(out, at('lab.html').replace(/\/\*(FONTS|CSS|ENGINE|BOT|WORDS|ART|LAB)\*\//g, (_, k) => parts[k]));
console.log('wrote ' + out);
