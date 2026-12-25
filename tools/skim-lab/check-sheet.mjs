/* node tools/skim-lab/check-sheet.mjs: the printed sheet must come out on two pages, whichever names are picked. Needs Chrome or Edge. */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
let br; for (const channel of ['chrome', 'msedge']) try { br = await chromium.launch({ channel }); break; } catch { /* try the next one */ }
if (!br) { console.error('No Chrome or Edge to print with'); process.exit(1); }
const p = await br.newPage(), at = new URL('crank-skims-lab.html', import.meta.url); let bad = 0;
await p.goto(at.href);
for (let n = 0; await p.click('#nav-words'), await p.$('#n' + n); n++) {
  await p.click('#n' + n); await p.click('#nav-paper');
  const pages = ((await p.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(`names ${n + 1}: ${pages} pages`); if (pages !== 2) bad++;
}
await br.close();
if (bad) { console.error('The sheet has to fit on two pages: shorten a line in words.js. ' + fileURLToPath(at)); process.exit(1); }
