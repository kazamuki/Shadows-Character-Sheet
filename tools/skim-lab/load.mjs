/* The app's data and the skims' rules, run in this process. The lab's files look for globalThis.Skims, and a script's
   top-level const isn't on globalThis, so it's set here. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export function run(path, after = '') {
  const url = new URL(path, import.meta.url);
  vm.runInThisContext(readFileSync(url, 'utf8') + after, { filename: fileURLToPath(url) });
}
globalThis.window ??= {};   // the data file and the rules both reach for window.SHADOWS_DATA
run('../../src/data/shadows-data.js');
run('../../src/engine/skims.js', '\n;globalThis.Skims = Skims;');
