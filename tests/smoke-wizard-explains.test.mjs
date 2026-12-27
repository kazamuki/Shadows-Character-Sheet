/**
 * SM4 (docs/plans/archive/smoother-for-players/SM4-the-wizard-explains-itself.md): the wizard explains itself. Its words open their
 * rule, a ⛔ says why, Help covers every step, Stats says what each archetype wants, and the lock says where the file is.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { D, Engine, onStep, clickIn, draft, lockedCharacter, openSheet, seedTable, withDownloads, tip, tipShown, wizCss } from "./smokekit.mjs";
import { boot, stored } from "./harness.mjs";
import { readFileSync } from "node:fs";

const STEPS = [...D.creationFlow.steps.map(s => s.id), "review"];
const WIDE = { width: 1280 }, NARROW = { width: 900 }, PHONE = { width: 375 };
const press = (app, sel) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); clickIn(app, el); return el; };
const help = app => app.$("#ghelp");
const helpOpen = app => help(app).classList.contains("open");
const helpText = app => help(app).textContent.replace(/\s+/g, " ");
const heading = app => app.$("#ghelp-h").textContent;
const ask = app => press(app, "#hdractions [data-whelp]");
const here = (id, mutate = () => {}, opts = {}) => onStep("arcanist", "heroic", id, mutate || (() => {}), {}, opts);
const plain = s => String(s).replace(/\s+/g, " ").trim();

// ── 1: every step's words open their rule ─────────────────────────────
const word = (ref, ch) => Engine.word(ref, ch);
const opens = (app, sel, ref) => {
  const el = app.$(sel);
  assert.ok(el, `no trigger ${sel}`);
  clickIn(app, el);
  const w = word(ref, app.window.eval("S.ch"));
  assert.ok(w && w.text, `no words for ${JSON.stringify(ref)}`);
  assert.ok(plain(tipShown(app)).includes(plain(w.text)), `${sel}: the tip doesn't say ${w.title}'s rule: ${tipShown(app)}`);
  clickIn(app, el);   // shut it
};
const term = id => `#main [data-tip="term"][data-term="${id}"]`;

test("SM4: every step's words open their rule", () => {
  const pl = here("power-level");
  for (const id of ["stat-points", "character-points", "max-skill-rank", "boost-cap"]) opens(pl, term(id), id);
  assert.match(plain(pl.$("#main .numbers-mean").textContent), /^What the numbers mean: Stat Points Character Points Max Skill Rank Max Character Point Boost$/);

  const st = here("stats");
  for (const s of D.stats) opens(st, `#main [data-tip="stat"][data-term="${s.id}"]`, { stat: s.id });
  opens(st, term("modifier"), "modifier");

  const sk = onStep("professional", "heroic", "skills", ch => { ch.archetypeChoices.specialization = ["enforcer"]; });
  opens(sk, term("max-skill-rank"), "max-skill-rank");
  opens(sk, term("focused-skill"), "focused-skill");
  assert.ok(sk.$("#main .roll-entry").textContent.includes("Beside each Skill: its Primary Stat, then its Synergy Bonus (syn), which counts once you've trained it."));

  const cp = here("character-points");
  opens(cp, term("boost-cap"), "boost-cap");

  // The vitals rail and the Vitals drawer.
  const rail = here("stats");
  for (const [id, ref] of [["TOL", "TOL"], ["WILL", "WILL"], ["SAN", "SAN"], ["health-levels", "health-levels"], ["LUCK", "LUCK"]]) {
    const sel = `#vitals [data-tip="term"][data-term="${id}"]`;
    clickIn(rail, rail.$(sel));
    const w = word(ref, rail.window.eval("S.ch"));
    assert.ok(plain(tipShown(rail)).includes(plain(w.text)), `rail ${id}`);
    clickIn(rail, rail.$(sel));
  }
  rail.click("[data-wiz-vitals]");
  for (const id of ["TOL", "WILL", "SAN", "health-levels", "LUCK"]) assert.ok(rail.$(`#vdrawer [data-tip="term"][data-term="${id}"]`), `drawer ${id}`);
});

test("SM4: the Archetype card says which stats are primary", () => {
  const app = onStep("vampire", "heroic", "archetype");
  assert.equal(app.$('#main [data-arch="vampire"] .sub').textContent, "Primary Stats: BOD, REF, MOB");
  assert.equal(app.$('#main [data-arch="professional"] .sub'), null);
  assert.ok(!app.$("#main").textContent.includes(D.appCopy.applyFromText), "the wizard drops the staff line");
});

// ── 2: a ⛔ says why ───────────────────────────────────────────────────
const reason = (app, el) => { assert.ok(el, "no ⛔ button"); clickIn(app, el); const t = tipShown(app); clickIn(app, el); return t; };
const whyIn = (row) => row.querySelector('button.why[data-tip="why"]');
const rowOf = (app, name) => app.$$("#main .alloc-row, #main .pick").find(r => r.querySelector(`[data-step$="|${name}|1"]`));

test("SM4: a ⛔ says why", () => {
  const app = onStep("arcanist", "heroic", "character-points", ch => {
    ch.creation.boosts = [];
    for (let i = 0; i < 3; i++) Engine.addBoost(ch, "stat", "INT", 1);
  });
  const int = app.$('#main [data-step="boost|stat|INT|1"]').closest(".alloc-row");
  const t = reason(app, whyIn(int));
  assert.equal(t, "Not right nowMax Character Point Boost reached: 3 each at Heroic.");
  assert.equal(whyIn(int).getAttribute("aria-label"), "Why Intelligence can't go up");
  const ench = app.$('#main [data-step="disc|enchantment|1"]').closest(".pick");
  assert.equal(reason(app, whyIn(ench)), "Not right nowEnchantment needs Evocation 3.");
});

test("SM4: all six places say why, and none keeps a hover title", () => {
  const places = [
    ["Base Powers", onStep("vampire", "heroic", "archetype", ch => { ch.archetypeChoices.specialization = ["draugur"]; ch.archetypeChoices.powerCp = { "battleborn-instinct": 1 }; })],
  ];
  const cp = onStep("arcanist", "street", "character-points", ch => { ch.trackers.luck.bonus = 2; ch.skills = { handguns: { rank: 4 } }; });
  places.push(["CP", cp]);
  for (const [what, app] of places) {
    assert.equal(app.$$('#main [title*="⛔"], #main .mod[title]:not([title="check bonus"])').length, 0, `${what}: a hover title is left`);
    for (const b of app.$$("#main button.why")) assert.ok(b.getAttribute("data-term"), `${what}: a ⛔ with no reason`);
    assert.ok(app.$("#main button.why"), `${what}: no ⛔ at all`);
  }
  // LUCK, a boosted stat and a boosted skill at the Street cap of 2.
  assert.ok(whyIn(cp.$('#main [data-step="luck|x|1"]').closest(".pick")), "LUCK");
  assert.match(cp.$('#main [data-step="luck|x|1"]').closest(".pick").querySelector("button.why").getAttribute("data-term"), /Max Character Point Boost reached/);
  // An archetype's own powers, on the same step.
  const pow = onStep("vampire", "street", "character-points", ch => { ch.archetypeChoices.specialization = ["draugur"]; ch.archetypeChoices.powerCp = { "battleborn-instinct": 2 }; });
  const rows = pow.$$('#main [data-step^="apow|"][data-step$="|1"]').filter(b => b.disabled);
  assert.ok(rows.length, "no power is held back");
  for (const b of rows) assert.ok(whyIn(b.closest(".pick")), `${b.dataset.step}: no ⛔ button`);
  assert.equal(pow.$$("#main .mod[title]").length, 0, "Powers: a hover title is left");
  // No reason, no ⛔: the columns hold an empty span.
  assert.ok(cp.$('#main [data-step="boost|stat|BOD|1"]').closest(".alloc-row").querySelector("span.mod:empty"));
});

// ── 3: Help covers every step ─────────────────────────────────────────
test("SM4: the guide has a context per step, and every word it names resolves", () => {
  const g = D.wizardGuide;
  assert.deepEqual(Object.keys(g.contexts).sort(), [...STEPS].sort());
  const ch = Engine.newCharacter(); ch.identity.archetype = "arcanist"; ch.creation.powerLevel = "heroic";
  const bad = [];
  for (const [id, c] of Object.entries(g.contexts)) {
    if (!c.title || !c.for) bad.push(`${id}: no title or text`);
    for (const key of Object.keys(c.wordsBy || {})) if (!D.archetypes.some(a => a.id === key)) bad.push(`${id}: no archetype ${key}`);
    for (const ref of [...c.words, ...Object.values(c.wordsBy || {}).flat()]) {
      const w = Engine.word(ref, ch);
      if (!w || !w.text) bad.push(`${id}: ${JSON.stringify(ref)} has no words`);
    }
  }
  assert.deepEqual(bad, []);
});

test("SM4: Help covers every step", () => {
  const app = here("power-level", null, NARROW);
  for (const id of STEPS) {
    press(app, `#ledger [data-goto="${STEPS.indexOf(id)}"]`);
    assert.ok(!helpOpen(app), `${id}: Help was left open`);
    ask(app);
    assert.ok(helpOpen(app), `${id}: Help didn't open`);
    const c = D.wizardGuide.contexts[id];
    assert.equal(heading(app), c.title);
    assert.ok(helpText(app).includes(c.for.replace(/\*\*/g, "")), `${id}: its text`);
    assert.equal(!!help(app).querySelector(".help-words dt"), c.words.length > 0, `${id}: its word list`);
    for (const ref of c.words) assert.ok([...help(app).querySelectorAll(".help-words dt")].some(d => d.textContent === Engine.word(ref, app.window.eval("S.ch")).title), `${id}: ${JSON.stringify(ref)}`);
    assert.equal(help(app).querySelector(".help-tabs .help-tab").textContent, "This step");
    ask(app);
    assert.ok(!helpOpen(app));
  }
  press(app, `#ledger [data-goto="${STEPS.indexOf("history")}"]`);
  ask(app);
  assert.ok(!helpText(app).includes("On this step"), "History has no words, so no list");
});

test("SM4: Help's Vocab is the sheet's, and its focus goes to Close and back to the ?", () => {
  const app = here("stats", null, NARROW);
  ask(app);
  assert.equal(app.window.document.activeElement, help(app).querySelector("[data-help-close]"));
  press(app, "#ghelp [data-hwords]");
  assert.equal(heading(app), "Vocab");
  assert.ok(help(app).querySelectorAll(".help-word").length > 100);
  press(app, "#ghelp [data-help-close]");
  assert.equal(app.window.document.activeElement, app.$("#hdractions [data-whelp]"));
});

// ── 4: Help adds the archetype's words ────────────────────────────────
test("SM4: Help adds the archetype's words", () => {
  const has = (app, title) => [...help(app).querySelectorAll(".help-words dt")].some(d => d.textContent === title);
  const at = (arch, id) => { const app = onStep(arch, "heroic", id); ask(app); return app; };
  assert.ok(has(at("arcanist", "archetype"), "Rupture"));
  assert.ok(has(at("professional", "skills"), "Focused Skills"));
  for (const arch of ["vampire", ""]) {
    for (const id of ["archetype", "skills"]) {
      const app = at(arch, id);
      assert.ok(!has(app, "Rupture") && !has(app, "Focused Skills"), `${arch || "no archetype"}/${id}`);
    }
  }
});

// ── 5: Help and the step ──────────────────────────────────────────────
test("SM4: Help and the step", () => {
  const narrow = here("stats", null, NARROW);
  ask(narrow);
  press(narrow, '#main [data-nav="1"]');
  assert.ok(!helpOpen(narrow), "narrow: Continue closes it");
  assert.equal(narrow.window.document.activeElement, narrow.$("#main h1.step-title"), "narrow: focus goes to the step's heading");

  const wide = here("stats", null, WIDE);
  ask(wide);
  assert.ok(wide.$("#app").classList.contains("help-pinned"));
  press(wide, '#main [data-nav="1"]');
  assert.ok(helpOpen(wide), "wide: it stays");
  assert.equal(heading(wide), "Archetype");
  // From 1280px the column takes the rail's place (CSS; phone-check measures it).
  assert.match(wizCss(), /\.app\.help-pinned:not\(\.sheet-mode\):not\(\.table-mode\):not\(\.home-mode\) aside\.vitals\{display:none\}/);
});

test("SM4: Home and the lock close Help, and the sheet's Help then opens on its own tab", () => {
  for (const opts of [NARROW, WIDE]) {
    const app = here("stats", null, opts);
    ask(app);
    press(app, "#hdractions [data-home]");
    assert.ok(!helpOpen(app), `Home at ${opts.width}`);

    const lock = here("review", ch => { ch.identity.archetype = "custom"; }, opts);
    withDownloads(lock);
    ask(lock);
    // A search typed in the wizard's Vocab: the sheet's Help must not open with it.
    press(lock, "#ghelp [data-hwords]");
    const q = lock.$("#ghelp [data-help-q]");
    q.value = "stat"; q.dispatchEvent(new lock.window.Event("input", { bubbles: true }));
    press(lock, "#main [data-lock]");
    assert.equal(lock.window.eval("S.screen"), "sheet", "not locked");
    assert.ok(!helpOpen(lock), `the lock at ${opts.width}`);
    // Nothing of the wizard's Help is left behind: opening resets it too, so this is the only place a leftover shows.
    assert.equal(lock.window.eval("JSON.stringify([S.helpFrom, S.helpCtx, S.helpView, S.helpQ])"), '[null,null,null,""]');
    press(lock, "[data-shelp]");
    assert.equal(heading(lock), "Main");
    assert.equal(help(lock).querySelector(".help-tabs .help-tab").textContent, "This tab");
    press(lock, "#ghelp [data-hwords]");
    assert.equal(lock.$("#ghelp [data-help-q]").value, "", "the wizard's search came to the sheet");
  }
});

// ── 6: a half-typed number keeps the press ────────────────────────────
const typeREF = (app, v) => {
  const f = app.$('#main [data-val="stat|REF"]');
  f.focus(); f.value = v;
  return f;
};
const mouse = (app, el) => {
  const down = new app.window.MouseEvent("mousedown", { bubbles: true, cancelable: true });
  el.dispatchEvent(down);
  clickIn(app, el);
  return down;
};
const ref = app => app.window.eval("S.ch.stats.REF.base");
const five = (arch = "arcanist") => onStep(arch, "heroic", "stats", ch => { for (const id of Object.keys(ch.stats)) ch.stats[id].base = 4; ch.stats.REF.base = 5; }, {}, NARROW);
// SM6 (Decision 404): a stat takes no typing on a phone, so the phone's cases type in LUCK's box on Character Points.
const onLuck = () => onStep("arcanist", "heroic", "character-points", ch => { ch.archetypeChoices.rolls.startingSpells = 3; }, {}, PHONE);
const typeLuck = (app, v) => { const f = app.$('#main [data-val="luck|x"]'); assert.ok(f, "no LUCK field"); f.focus(); f.value = v; return f; };
const luckNow = app => app.window.eval("S.ch.trackers.luck.bonus");

test("SM4: a half-typed number keeps the press", () => {
  const cases = [
    ["Modifier", term("modifier"), app => assert.ok(tipShown(app).includes("penalty"), "Modifier's tip"), false],
    ["BOD", '#main [data-tip="stat"][data-term="BOD"]', app => assert.ok(tipShown(app).startsWith("Body"), "BOD's tip"), false],
    ["?", "#hdractions [data-whelp]", app => assert.ok(helpOpen(app), "Help"), true],
    ["⋮", "#hdractions [data-menu-toggle]", app => assert.equal(app.$("#hdrmenu").hidden, false, "the menu"), true],
    ["Expert mode", "#hdractions [data-expert]", app => assert.equal(app.$("#hdractions [data-expert]").getAttribute("aria-pressed"), "true", "Expert"), true],
    ["Home", "#hdractions [data-home]", app => assert.equal(app.window.eval("S.screen"), "home", "Home"), true],
    ["the fold", "#main [data-demands] > summary", app => assert.ok(app.$("#main [data-demands]").open, "the fold"), false],
  ];
  for (const [name, sel, worked, saves] of cases) {
    const app = five(name === "the fold" ? "" : "arcanist");   // only an archetype with minimums, or none, has a fold
    const f = typeREF(app, "7");
    const down = mouse(app, app.$(sel));
    assert.ok(down.defaultPrevented, `${name}: the press takes focus from the field`);
    worked(app);
    if (saves) assert.equal(name === "Home" ? stored(app, { locked: false }).stats.REF.base : ref(app), 7, `${name}: the number`);
    else {
      assert.equal(app.window.document.activeElement, f, `${name}: the box keeps the keyboard`);
      assert.equal(f.value, "7", `${name}: the number stays typed`);
      f.dispatchEvent(new app.window.Event("change", { bubbles: true }));
    }
  }
});

test("SM4: a half-typed number keeps the press on a phone's header buttons", () => {
  for (const [name, sel, worked] of [
    ["?", "#hdractions [data-whelp]", app => assert.ok(helpOpen(app), "Help")],
    ["⋮", "#hdractions [data-menu-toggle]", app => assert.equal(app.$("#hdrmenu").hidden, false, "the menu")],
    ["Expert mode", "#hdractions [data-expert]", app => assert.equal(app.$("#hdractions [data-expert]").getAttribute("aria-pressed"), "true", "Expert")],
    ["Home", "#hdractions [data-home]", app => assert.equal(app.window.eval("S.screen"), "home", "Home")],
  ]) {
    const app = onLuck();
    typeLuck(app, "1");
    assert.ok(mouse(app, app.$(sel)).defaultPrevented, `${name}: the press takes focus from the field`);
    worked(app);
    assert.equal(name === "Home" ? stored(app, { locked: false }).trackers.luck.bonus : luckNow(app), 1, `${name}: the number`);
  }
});

test("SM4: a half-typed number keeps the press on Vitals, Show all and the spell picker", () => {
  const typed = (app, key, v) => { const f = app.$(`#main [data-val="${key}"]`); assert.ok(f, `no field ${key}`); f.focus(); f.value = v; return f; };
  const luck = luckNow;
  // Vitals on a phone, from LUCK's box.
  const pv = onLuck();
  typeLuck(pv, "1");
  assert.ok(mouse(pv, pv.$("#vitals [data-wiz-vitals]")).defaultPrevented, "Vitals: the press takes focus from the field");
  assert.equal(luck(pv), 1, "Vitals: the number");
  assert.ok(pv.$("#vdrawer").classList.contains("open"), "Vitals: the drawer");
  // Vitals: the drawer opens, and the number is saved.
  const v = five();
  typeREF(v, "7");
  assert.ok(mouse(v, v.$("#vitals [data-wiz-vitals]")).defaultPrevented, "Vitals: the press takes focus from the field");
  assert.equal(ref(v), 7, "Vitals: the number");
  assert.ok(v.$("#vdrawer").classList.contains("open"), "Vitals: the drawer");
  // Show all and the spell picker, on Character Points.
  const cp = () => onStep("arcanist", "heroic", "character-points", ch => { ch.archetypeChoices.rolls.startingSpells = 3; }, {}, PHONE);
  for (const [name, sel, worked] of [
    ["Show all", "#main [data-cp-all]", app => assert.equal(app.$("#main [data-cp-all]").getAttribute("aria-expanded"), "true", "Show all: the list")],
    ["the spell picker", '#main [data-spellpickopen="wizard"]', app => assert.ok(app.$("#modal[open]"), "the spell picker")],
  ]) {
    const app = cp();
    typed(app, "luck|x", "1");
    assert.ok(mouse(app, app.$(sel)).defaultPrevented, `${name}: the press takes focus from the field`);
    assert.equal(luck(app), 1, `${name}: the number`);
    worked(app);
    assert.deepEqual(app.errors, []);
  }
});

test("SM4: a header press with no number held is as before, and the listeners don't pile up", () => {
  const phone = onLuck();
  for (let i = 0; i < 10; i++) phone.window.eval("update()");
  typeLuck(phone, "1");
  mouse(phone, phone.$("#hdractions [data-expert]"));
  assert.equal(luckNow(phone), 1);
  assert.equal(phone.$("#hdractions [data-expert]").getAttribute("aria-pressed"), "true", "one press, one flip");
  const app = five();
  for (let i = 0; i < 10; i++) app.window.eval("update()");
  typeREF(app, "7");
  mouse(app, app.$("#hdractions [data-expert]"));
  assert.equal(ref(app), 7);
  assert.equal(app.$("#hdractions [data-expert]").getAttribute("aria-pressed"), "true", "one press, one flip");
});

test("SM4: ⋮ straight after typing a name keeps it, opens the menu and takes the keyboard", () => {
  const app = here("concept", null, PHONE);
  const f = app.$('#main [data-id="name"]');
  f.focus(); f.value = "Zed";
  f.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  mouse(app, app.$("#hdractions [data-menu-toggle]"));
  assert.equal(app.window.eval("S.ch.identity.name"), "Zed");
  assert.equal(app.$("#hdrmenu").hidden, false);
  assert.equal(app.window.document.activeElement, app.$("#hdractions [data-menu-toggle]"));
});

test("SM4: a tip's press isn't kept as the press the page holds its place for", () => {
  const app = here("stats");
  press(app, term("modifier"));
  assert.equal(app.window.eval("wizTap"), null);
});

// ── 7: Stats says what each archetype wants ───────────────────────────
const wants = app => app.$("#main [data-wants]") ? plain(app.$("#main [data-wants]").textContent) : "";
const summary = app => app.$("#main [data-demands] > summary");
const isOpen = app => app.$("#main [data-demands]").open;
const above = (app, el) => !!(el.compareDocumentPosition(app.$('#main [data-val="stat|BOD"]')) & app.window.Node.DOCUMENT_POSITION_FOLLOWING);

test("SM4: Stats says what each archetype wants", () => {
  const none = onStep("", "heroic", "stats");
  assert.equal(wants(none), "Arcanist wants INT, COOL, EMP. Vampire and Werewolf want BOD, REF, MOB.");
  assert.equal(summary(none).textContent, "Professional depends on the Subtype");
  assert.ok(!isOpen(none));
  assert.ok(above(none, none.$("#main [data-wants]")) && above(none, none.$("#main [data-demands]")));
  assert.equal(none.$$("#main [data-demands] li").length, 8);

  const vamp = onStep("vampire", "heroic", "stats");
  assert.equal(wants(vamp), "Vampire: Focus Stats BOD, REF, MOB, its bonus points go here, and can pass 10.");
  assert.equal(vamp.$("#main [data-demands]"), null);

  const pro = onStep("professional", "heroic", "stats");
  assert.equal(pro.$("#main [data-wants]"), null);
  assert.equal(summary(pro).textContent, "What each Subtype needs");
  assert.ok(isOpen(pro));

  const enf = onStep("professional", "heroic", "stats", ch => { ch.archetypeChoices.specialization = ["enforcer"]; ch.stats.BOD.base = 5; ch.stats.COOL.base = 7; });
  assert.equal(wants(enf), "Enforcer needs BOD 8 (you have 5), COOL 7 ✓.");
  assert.ok(!isOpen(enf));
  assert.equal(enf.$$("#main [data-demands] li").length, 8, "the fold lists every Subtype");

  const custom = onStep("custom", "heroic", "stats");
  assert.equal(custom.$("#main [data-wants]"), null);
  assert.equal(custom.$("#main [data-demands]"), null);
});

test("SM4: a name in a file can't write markup into the Stats line or a ⛔", () => {
  const app = onStep("custom", "heroic", "character-points", ch => { ch.archetypeChoices.writeIn.name = '<img src=x onerror="alert(1)">'; });
  assert.equal(app.$$("#main img[src=x], #ghelp img").length, 0);
});

// ── 8 to 11: the line after the lock ──────────────────────────────────
const lockIt = (name, credits, opts = {}) => {
  const app = onStep("custom", "heroic", "review", ch => {
    ch.identity.name = name;
    ch.creation.rolls.credits = credits;
  }, {}, opts);
  const got = withDownloads(app);
  press(app, "#main [data-lock]");
  return { app, got };
};
const lineText = app => { const el = app.$("#main [data-lockednext]"); return el ? plain(el.textContent) : ""; };

test("SM4: the line after the lock", () => {
  const rich = lockIt("Mara Vossington", 10);
  const c = rich.app.window.eval("S.ch.trackers.credits.current");
  assert.equal(lineText(rich.app),
    `Look for Mara_Vossington.shadows.json in your browser's downloads. That file is your character: keep it, and send a copy to your GM. Next, spend your ${c}Ç on Loadout. Save it again Got it`);
  assert.equal(rich.app.window.document.activeElement, rich.app.$("#main h1.step-title"), "focus is on the name");

  const poor = lockIt("ღ", 0);
  assert.equal(poor.app.window.eval("S.ch.trackers.credits.current"), 0);
  assert.equal(lineText(poor.app),
    "Look for character.shadows.json in your browser's downloads. That file is your character: keep it, and send a copy to your GM. Next, see what you carry on Loadout. Save it again Got it");
});

test("SM4: Guide lines off takes the Next sentence and keeps the file's", () => {
  const { app } = lockIt("Mara Vossington", 10);
  app.window.eval("setSheetGuide(false); update()");
  assert.ok(lineText(app).startsWith("Look for Mara_Vossington"));
  assert.ok(!lineText(app).includes("Next,"));
});

test("SM4: what ends the line", () => {
  const a = lockIt("Mara Vossington", 10).app;
  press(a, "#main [data-lockgotit]");
  assert.equal(a.$("#main [data-lockednext]"), null);
  assert.equal(a.window.document.activeElement, a.$("#main h1.step-title"));

  const b = lockIt("Mara Vossington", 10).app;
  press(b, '#topnav [data-sec="loadout"]');
  press(b, '#topnav [data-sec="main"]');
  assert.ok(b.$("#main [data-lockednext]"), "a tab change doesn't end it");
  press(b, "[data-menu-toggle]"); press(b, "#hdrmenu [data-home]");
  press(b, "#main [data-open], #main .roster-card");
  assert.ok(b.$("#main [data-lockednext]"), "Home and back doesn't end it");

  const reloaded = openSheet(lockIt("Mara Vossington", 10).app.window.eval("S.ch"), "main");
  assert.equal(reloaded.$("#main [data-lockednext]"), null, "a reload ends it");

  const other = lockIt("Mara Vossington", 10).app;
  const two = lockedCharacter(); two.identity.name = "Someone Else";
  other.window.eval(`S.ch = Engine.migrate(${JSON.stringify(two)}); update()`);
  assert.equal(other.$("#main [data-lockednext]"), null, "another character never shows it");
});

test("SM4: the line's Loadout takes the keyboard to Loadout's heading", () => {
  const { app } = lockIt("Mara Vossington", 10);
  press(app, "#main [data-lockednext] [data-gotab]");
  assert.equal(app.window.eval("S.section"), "loadout");
  assert.equal(app.window.document.activeElement, app.$("#main h1.step-title"));
});

test("SM4: Save it again exports once and names the same file", () => {
  const { app, got } = lockIt("Mara Vossington", 10);
  assert.equal(got.length, 1);
  const btn = app.$("#main [data-lockagain]");
  btn.focus();
  clickIn(app, btn);
  assert.equal(got.length, 2);
  assert.ok(app.$("#undotoast .toast-msg").textContent === "Saved again as Mara_Vossington.shadows.json.", app.$("#undotoast .toast-msg").textContent);
  assert.equal(app.window.document.activeElement, btn);
});

test("SM4: renamed since the lock, Save it again names the file it saved", () => {
  const { app } = lockIt("Mara Vossington", 10);
  app.window.eval('S.ch.identity.name = "Zed Vossington"; update()');
  assert.match(lineText(app), /^Look for Mara_Vossington\.shadows\.json /, "the file in the downloads is still the first");
  press(app, "#main [data-lockagain]");
  assert.match(lineText(app), /^Look for Zed_Vossington\.shadows\.json /);
  app.window.eval("update()");
  assert.match(lineText(app), /^Look for Zed_Vossington\.shadows\.json /, "and a redraw keeps it");
});

test("SM4: a seat's sheet never draws the line, nor does print", () => {
  const { app } = lockIt("Mara Vossington", 10);
  app.window.eval("S.screen='table'");
  assert.equal(app.window.eval("lockedNextHtml(S.ch)"), "", "a table screen");
  assert.match(readFileSync(new URL("../src/styles/print.css", import.meta.url), "utf8"), /\.locked-next\s*\{\s*display:none\s*\}/);
});

// ── 12: below 480px ───────────────────────────────────────────────────
test("SM4: below 480px Expert mode and Home are in ⋮, and the switch shows its state", () => {
  const app = here("stats", null, PHONE);
  const sheet = wizCss();
  assert.match(sheet, /@media \(max-width:479px\)\{ \.hdr-actions \.wiz-wide\{display:none\} \.hdr-actions \.wiz-narrow\{display:inline-block\} \}/);
  assert.ok(app.$("#hdractions [data-expert]").classList.contains("wiz-wide") && app.$("#hdractions > [data-home]").classList.contains("wiz-wide"));
  assert.ok(app.$("#hdractions [data-menu-toggle]").classList.contains("wiz-narrow"));
  press(app, "#hdractions [data-menu-toggle]");
  const sw = () => app.$('#hdrmenu [data-menu-switch="expert"]');
  assert.equal(sw().getAttribute("aria-pressed"), "false");
  assert.equal(sw().querySelector(".menu-state").textContent, "Off");
  press(app, '#hdrmenu [data-menu-switch="expert"]');
  assert.equal(sw().getAttribute("aria-pressed"), "true");
  assert.equal(sw().querySelector(".menu-state").textContent, "On");
  assert.equal(app.$("#hdrmenu").hidden, false, "the menu stays open");
  assert.equal(app.window.document.activeElement, sw(), "focus stays on the switch");
  assert.ok(app.$("#hdrmenu [data-home]"));
});
