/**
 * SM1 (docs/plans/archive/smoother-for-players.md), the wizard's half: a press on the bottom bar or the step list straight after typing
 * saves and counts, "N to fix first" takes the keyboard along, and section titles are headings. Where the bar covers a
 * focused control is layout, so here it's the stylesheet's rule that is pinned.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { D, draftOn, onStep, draft, focused, clickIn, wizCss } from "./smokekit.mjs";

const title = app => app.$("#main h1").textContent;
const STREET = D.powerLevels[0].id;
/** Type into a stepper's field and leave it uncommitted, as a finger does on its way to the bar. */
const typeInto = (app, n, value) => { const f = app.$$("#main [data-val]")[n]; f.focus(); f.value = value; return f.dataset.val.split("|")[1]; };
const settled = app => new Promise(r => app.window.setTimeout(r, 30));

test("PT50: Continue, Back and a step in the list save a number typed just before", async () => {
  for (const sel of ['[data-nav="1"]', '[data-nav="-1"]', '#ledger [data-goto="0"]']) {
    const app = draftOn("professional", "stats"), was = title(app), id = typeInto(app, 0, "6");
    const b = app.$(sel), down = new app.window.MouseEvent("mousedown", { bubbles: true, cancelable: true });
    b.dispatchEvent(down);
    assert.ok(down.defaultPrevented, `${sel}: the press takes focus from the field, which redraws the page under it`);
    clickIn(app, b); await settled(app);
    assert.notEqual(title(app), was, `${sel} did nothing`);
    assert.equal(draft(app).stats[id].base, 6, `${sel} lost the number`);
    assert.deepEqual(app.errors, []);
  }
});

test("PT50: a typed number that greys Continue out stops the press, and is kept", async () => {
  const app = draftOn("professional", "stats"), was = title(app);
  // No stat a player can type is an error by itself today, so this window calls a low one wrong.
  app.window.eval('{ const real = Engine.validate; Engine.validate = (id, ch) => id==="stats" && Object.values(ch.stats).some(s=>s.base<5) ? [{ level:"error", text:"Too low." }] : real(id, ch); }');
  assert.equal(app.$('[data-nav="1"]').disabled, false);
  const id = typeInto(app, 0, String(D.statRules.base));
  clickIn(app, app.$('[data-nav="1"]')); await settled(app);
  assert.equal(draft(app).stats[id].base, D.statRules.base);
  assert.equal(app.$('[data-nav="1"]').disabled, true, "this number should leave something to fix");
  assert.equal(title(app), was, "Continue went on past an error");
});

test("PT50: a press on the bar with nothing typed moves on as before", () => {
  const app = draftOn("professional", "stats"), was = title(app);
  clickIn(app, app.$('[data-nav="1"]'));
  assert.notEqual(title(app), was);
});

test("PT44: N to fix first goes to the list of what's wrong, with the keyboard", () => {
  const app = onStep("professional", STREET, "stats", ch => { for (const id in ch.stats) ch.stats[id].base = 10; });
  const why = app.$("#main a.wiznav-why");
  assert.ok(why, "nothing here is wrong"); assert.match(why.textContent, /to fix first/);
  app.window.HTMLElement.prototype.scrollIntoView = function () {};
  clickIn(app, why);
  assert.ok(focused(app).closest("#wiz-issues"), `focus is on ${focused(app).tagName}`);
  assert.deepEqual(app.errors, []);
});

test("PT48: every section title in the wizard is a heading", () => {
  let n = 0;
  for (const arch of ["professional", "arcanist", "vampire", "werewolf"])
    for (const step of ["archetype", "skills", "character-points"])
      for (const s of onStep(arch, STREET, step).$$("#main .sect")) {
        n++;
        assert.ok(/^H\d$/.test(s.tagName) || s.getAttribute("role") === "heading", `${arch}, ${step}: "${s.textContent}"`);
      }
  assert.ok(n > 8, `only ${n} titles read`);
});

test("PT47, PT50: a step ahead isn't faded, and Tab scrolls clear of the bar", () => {
  const css = wizCss();
  assert.doesNotMatch(css, /\.step-row:disabled\{[^}]*opacity/);
  assert.match(css, /\.step-row \.n\{[^}]*color:var\(--dim\)/);
  assert.match(css, /#main:has\(\.wiznav\) :is\(button, input, select, textarea, summary, a\)\{scroll-margin-bottom:/);
});
