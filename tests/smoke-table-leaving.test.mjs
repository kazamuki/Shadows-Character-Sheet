/**
 * W211 in GM mode: an encounter row's typed fields keep the press that left them, in jsdom against the built single-file artifact.
 * The sheet's half is smoke-sheet-leaving.test.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { GM_ON, runTable, type, focused } from "./smokekit.mjs";

const fire = (app, el, kind) => el.dispatchEvent(new app.window.Event(kind, { bubbles: true }));
const settle = app => new Promise(r => app.window.setTimeout(r, 5));
const rows = app => JSON.parse(app.window.eval("JSON.stringify(S.table.encounters[0].rows)"));

/** A planned encounter with two player rows, open on its page. */
function fight() {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.click('[data-tsec="encounters"]');
  type(app, "[data-enc-name]", "Warehouse job"); app.click("[data-enc-new]");
  app.click("[data-enc-player]");
  for (const name of ["Wren", "Dex"]) { type(app, "[data-enc-pname]", name); app.click("[data-enc-addplayer]"); }
  // The name and Awareness are in a row's More, which jsdom doesn't hide: open both rows', as a GM would have to.
  app.window.eval("S.encMore = Object.fromEntries(S.table.encounters[0].rows.map(r=>[r.id, true])); renderTable();");
  return app;
}

for (const [sel, key, first, second] of [["data-eorder", "order", "9", "12"], ["data-ehp", "hp", "30", "25"], ["data-elevels", "levels", "6", "5"],
  ["data-eaware", "awareness", "4", "3"], ["data-ename", "name", "Wrenna", "Wren B"]])
  test(`W211: ${sel} on an encounter row keeps the next click, a Tab's focus, and its own on Enter`, async () => {
    const app = fight(), [a, b] = rows(app).map(r => r.id);
    const box = id => { const el = app.$(`#main [${sel}="${id}"]`); assert.ok(el, `no ${sel}`); return el; };
    const stored = () => String(rows(app).find(r => r.id === a)[key]);

    // Tab: the next field keeps the focus, and the page redraws once it has it.
    const one = box(a);
    one.focus(); one.value = first; one.blur(); fire(app, one, "change");
    assert.equal(stored(), first, "saved on leaving");
    box(b).focus();
    await settle(app);
    assert.equal(one.isConnected, false, "the page never redrew");
    assert.equal(focused(app), box(b), "focus went back to the field that was left");

    // A press: its button is still there for the click.
    const two = box(a), go = app.$("#main [data-enc-pick]");
    two.focus(); two.value = second;
    fire(app, go, "pointerdown"); two.blur(); fire(app, two, "change");
    assert.equal(stored(), second);
    assert.equal(go.isConnected, true, "the pressed button was replaced before its click");
    fire(app, go, "pointerup"); go.click();
    await settle(app);
    assert.ok(app.$("#main [data-encpicklist]"), "the click was lost");
    assert.equal(box(a).value, second);

    // Enter: nothing left the field, so it redraws at once and keeps the keyboard.
    const three = box(a);
    three.focus(); three.value = first; fire(app, three, "change");
    assert.equal(three.isConnected, false, "Enter waited to redraw");
    assert.equal(focused(app), box(a), "Enter lost the field");
    assert.deepEqual(app.errors, []);
  });
