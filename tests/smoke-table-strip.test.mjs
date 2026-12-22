/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: the turn strip in a running fight's bar (Decision 368, TM1). Where it sits, how far it slides and what the
 * header and bar cost on a phone are measured in real Chromium (tools/phone-check.mjs); jsdom has no layout, so the
 * scroll arithmetic here gets widths of its own (see `laidOut`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, GM_ON, deadAirApp, runTable, type, focused, wizCss } from "./smokekit.mjs";

const wait = ms => new Promise(r => setTimeout(r, ms));
const calmed = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const fire = (app, el, kind) => el.dispatchEvent(new app.window.Event(kind, { bubbles: true }));
const clinic = () => { const app = deadAirApp("encounters"); app.click('[data-tn="fight"]'); return app; };
const items = app => app.$$(".enc-strip > li");
const chips = app => app.$$(".enc-strip [data-echip]");
const chip = (app, id) => app.$(`.enc-strip [data-echip="${id}"]`);
const nameIn = el => el.querySelector(".enc-chip-name").textContent;
const wordIn = el => { const w = el.querySelector(".enc-chip-word"); return w ? w.textContent : ""; };
const said = el => el.querySelector(".vh").textContent;
const rowIds = app => app.$$("[data-erow]").map(li => li.dataset.erow);
const actingId = app => app.$(".enc-row.active").dataset.erow;
const toReset = app => { for (let i = 0; i < 20 && !app.$("[data-efinish]"); i++) app.click("[data-enext]"); assert.ok(app.$("[data-efinish]"), "never reached the reset"); };
const tableJson = app => app.window.eval("JSON.stringify(S.table)");

/** A table with one encounter of `names`, running, open on its page. `setup` runs before Start, with the row ids. */
function fight(names, setup = "", { start = true } = {}) {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.click('[data-tsec="encounters"]');
  app.window.eval(`
    const e = Engine.addEncounter(S.table, { name: "Yard" }).id;
    const ids = ${JSON.stringify(names)}.map(name => Engine.addParticipant(S.table, e, { kind: "pc", name }).id);
    ${setup}
    ${start ? "Engine.startEncounter(S.table, e);" : ""}
    tableChange(()=>{});
  `);
  app.click("[data-enc-open]");
  return app;
}
const wrenFight = setup => fight(["Wren", "Dex", "Nox"], setup);

test("TM1: a running fight's strip has a chip for every row, in the order they act", () => {
  const app = clinic();
  assert.equal(rowIds(app).length, 7);
  assert.deepEqual(chips(app).map(c => c.dataset.echip), rowIds(app));
  const list = app.$(".enc-strip");
  assert.equal(list.getAttribute("aria-label"), "Turn order");
  assert.equal(app.$(".enc-bar").lastElementChild, list, "the strip is the bar's last child");
  const acting = chips(app).filter(c => c.getAttribute("aria-current") === "true");
  assert.deepEqual(acting.map(c => c.dataset.echip), [actingId(app)]);
  assert.ok(acting[0].querySelector(".enc-mark"), "the acting chip holds the marker");
  assert.equal(app.$$('[aria-current="step"]').length, 1, "only the acting row is a step");
  assert.deepEqual(app.errors, []);
});

test("TM1: a row that has gone folds to its initials, and a new round opens them", () => {
  const app = wrenFight();
  const first = actingId(app);
  assert.equal(items(app).filter(li => li.classList.contains("gone")).length, 0);
  app.click("[data-enext]");
  const folded = chip(app, first).closest("li");
  assert.ok(folded.classList.contains("gone"), "the actor who passed is folded");
  assert.match(nameIn(folded), /^\p{L}{2,3}$/u, "to its initials");
  assert.equal(chip(app, first).title, chip(app, first).querySelector(".vh").textContent.split(",")[0], "the full label is the title");
  toReset(app);
  assert.equal(items(app).length, 3);
  assert.equal(app.$$(".enc-strip button").length, 0, "nothing is a button at the Reset");
  assert.equal(items(app).filter(li => li.classList.contains("gone")).length, 3, "everyone folded");
  app.click("[data-efinish]");
  assert.equal(items(app).filter(li => li.classList.contains("gone")).length, 0, "a new round opens them");
  assert.equal(chips(app).length, 3);
  assert.deepEqual(app.errors, []);
});

test("TM1: at the Reset a waiting row and an ambushed one fold too, though neither has gone", () => {
  const app = fight(["Wren", "Dex", "Nox"], `
    Engine.editParticipant(S.table, e, ids[1], { side: S.table.encounters[0].sides[1].id });
    Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });
  `);
  app.click(`[data-edelay-open="${actingId(app)}"]`);
  app.$("[data-edelayform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  assert.deepEqual(chips(app).filter(c => !c.closest("li").classList.contains("gone")).length, 3, "all full before the Reset");
  toReset(app);
  assert.deepEqual(items(app).map(li => wordIn(li)).filter(Boolean).sort(), ["No turn", "Waiting"]);
  assert.equal(items(app).filter(li => li.classList.contains("gone")).length, 3, "everyone folded");
});

test("TM1: waiting isn't gone", () => {
  const app = wrenFight();
  const id = actingId(app);
  app.click(`[data-edelay-open="${id}"]`);
  type(app, "[data-edelay-until]", "the door opens");
  app.$("[data-edelayform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  let c = chip(app, id);
  assert.ok(!c.closest("li").classList.contains("gone"), "a waiting chip is full");
  assert.equal(wordIn(c), "Waiting");
  assert.equal(c.getAttribute("aria-current"), null);
  app.click(`[data-eacnow="${id}"]`);
  c = chip(app, id);
  assert.equal(c.getAttribute("aria-current"), "true", "Act now holds the marker");
  assert.ok(c.querySelector(".enc-mark"));
  assert.ok(!c.closest("li").classList.contains("gone"));
});

test("TM1: a row that acted and is picked again is the actor, not folded", () => {
  const app = wrenFight();
  const id = actingId(app);
  app.click("[data-enext]");
  assert.ok(chip(app, id).closest("li").classList.contains("gone"));
  app.$(`[data-erow="${id}"] [data-eturn]`).click();
  assert.equal(actingId(app), id);
  assert.ok(!chip(app, id).closest("li").classList.contains("gone"));
  assert.equal(chip(app, id).getAttribute("aria-current"), "true");
});

test("TM1: a chip jumps and changes nothing", () => {
  const app = clinic();
  const other = rowIds(app).find(id => id !== actingId(app));
  const before = tableJson(app), was = actingId(app);
  const audit = app.window.eval("S.table.audit.length");
  chip(app, other).click();
  assert.equal(tableJson(app), before);
  assert.equal(app.window.eval("S.table.audit.length"), audit);
  assert.equal(actingId(app), was);
  assert.equal(focused(app), app.$(`[data-erow="${other}"]`), "focus is on that row");
  assert.equal(app.$$(".beat-slide, .beat-edge").length, 0);
  assert.deepEqual(app.errors, []);
});

test("TM1: Down, Out and an ambushed row say so", () => {
  const app = fight(["Wren", "Dex", "Nox", "Ana"], `
    Engine.editParticipant(S.table, e, ids[0], { hp: 20, levels: 4, order: 9 });
    Engine.editParticipant(S.table, e, ids[1], { hp: 10, levels: 2, order: 8, side: S.table.encounters[0].sides[1].id });
    Engine.editParticipant(S.table, e, ids[2], { order: 7 });
    Engine.editParticipant(S.table, e, ids[3], { order: 6 });
    Engine.participantDamage(S.table, e, ids[0], 25);
    Engine.editParticipant(S.table, e, ids[2], { out: true });
    Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });
  `);
  const by = name => chips(app).find(c => said(c).startsWith(name));
  const down = by("Wren"), ambushed = by("Dex"), out = by("Nox"), fine = by("Ana");
  assert.equal(wordIn(down), "Down");
  assert.match(said(down), /^Wren, HP 0 of 20, Down$/);
  assert.equal(wordIn(ambushed), "No turn");
  assert.match(said(ambushed), /^Dex, HP 10 of 10, No turn$/);
  assert.ok(out.closest("li").classList.contains("gone"), "Out folds");
  assert.equal(wordIn(out), "Out");
  assert.match(said(out), /^Nox, Out$/);
  assert.equal(wordIn(fine), "");
  assert.equal(said(fine), "Ana", "unknown HP says nothing");
  // Folded and Down: pass Wren on, and the word stays.
  app.click("[data-enext]");
  const after = chips(app).find(c => said(c).startsWith("Wren"));
  assert.ok(after.closest("li").classList.contains("gone"));
  assert.equal(wordIn(after), "Down");
  assert.match(said(after), /^Wren, HP 0 of 20, Down, acted$/);
});

test("TM1: initials tell duplicates apart", () => {
  const names = ["Guard", "Guard", "Guard", "Mara Okonkwo", "Max Ortiz", "Dr. Imani Achterberg", "Wren", "Åsa Öberg", "…"];
  // Max acts before Mara, so turn order isn't the order added: MO goes to Mara anyway.
  const app = fight(names, `[9,8,7,5,6,4,3,2,1].forEach((o,i)=>Engine.editParticipant(S.table, e, ids[i], { order: o }));`);
  const ids = app.window.eval("S.table.encounters[0].rows.map(r=>r.id).join()").split(",");
  const want = ["GA", "GB", "GC", "MO", "MO2", "DIA", "Wre", "ÅÖ", "?"];
  const check = () => {
    for (const li of items(app).filter(li => li.classList.contains("gone"))){
      const el = li.querySelector(".enc-chip"), at = ids.findIndex(id => el.dataset.echip === id);
      if (at >= 0) assert.equal(nameIn(li), want[at]);
    }
  };
  for (let i = 0; i < 9 && !app.$("[data-efinish]"); i++){ app.click("[data-enext]"); check(); }
  toReset(app);
  assert.deepEqual(items(app).map(nameIn).sort(), want.slice().sort());
});

test("TM1: planned, wrapping up, ended and waves have no strip", () => {
  const app = fight(["Wren", "Dex"], "", { start: false });
  const bar = () => app.$(".enc-bar").innerHTML.replace(/\s*\n\s*/g, "");
  const none = what => { assert.equal(app.$(".enc-strip"), null, what); assert.equal(app.$(".enc-foot"), null, what); assert.ok(!app.$(".enc-bar").classList.contains("has-strip"), what); };
  none("planned");
  assert.equal(bar(), '<button class="btn sm" data-enc-back="">Back to encounters</button><b class="enc-status">Planned</b><button class="btn primary" data-enc-start="">Start</button><button class="btn" data-enc-end="">End</button>');
  app.click("[data-enc-start]");
  assert.ok(app.$(".enc-strip"), "a running fight has one");
  app.click('[data-eby="wave"]');
  none("waves");
  assert.match(bar(), /^<button class="btn sm" data-enc-back="">Back to encounters<\/button><b class="enc-status">Round <span data-eround="">1<\/span>/);
  assert.match(bar(), /<button class="btn" data-enc-end="">End the encounter<\/button>$/);
  app.click('[data-eby="person"]');
  assert.ok(app.$(".enc-strip"), "and back again");
  app.click(".enc-bar [data-enc-end]");
  none("wrapping up");
  assert.match(bar(), /<b class="enc-status">Round <span data-eround="">1<\/span> · <span data-eactor="">/);
  app.click("[data-ew-end]");
  app.click("[data-enc-open]");
  none("ended");
  assert.match(bar(), /<b class="enc-status">Ended · 1 round<\/b>/);
});

test("TM1: the bar still reads as one sentence", () => {
  const app = fight(["Wren", "Dex", "Nox"], `
    Engine.editParticipant(S.table, e, ids[1], { side: S.table.encounters[0].sides[1].id });
    Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });
  `);
  app.click("[data-enext]");   // past the opening's own control, the bar says who ambushed
  const title = app.window.eval("Engine.encounterView(S.table, S.table.encounters[0].id).opening.title");
  const actor = app.$(".enc-row.active .enc-name").textContent;
  assert.equal(app.$(".enc-status").textContent, `Round 1 · ${actor} · Ambush by ${title}`);
  assert.equal(app.$("[data-enc-back]").textContent, "Back to encounters");
  assert.ok(app.$(".enc-status .enc-after"), "what follows the round is one span, to hide on a phone");
  assert.equal(app.$("[data-enc-back] .enc-backmore").textContent, " to encounters");
});

test("TM1: Cancel in the wrap-up lands on the End that shows", () => {
  const app = wrenFight();
  assert.equal(app.$$("[data-enc-end]").length, 2, "the bar's and the foot's");
  const end = app.$(".enc-foot [data-enc-end]");
  assert.equal(app.$("#main").lastElementChild, end.parentElement, "the foot is the last thing on the page");
  app.click(".enc-bar [data-enc-end]");
  app.click("[data-ew-cancel]");
  assert.equal(focused(app), app.$(".enc-bar [data-enc-end]"), "the bar's shows here");
  // A phone: the bar's hidden, the foot's shown.
  const phone = app.doc.createElement("style");
  phone.textContent = ".enc-bar [data-enc-end]{display:none} .enc-foot{display:block}";
  app.doc.head.appendChild(phone);
  app.click(".enc-foot [data-enc-end]");
  app.click("[data-ew-cancel]");
  assert.equal(focused(app), app.$(".enc-foot [data-enc-end]"));
  // jsdom focuses a hidden button and a browser doesn't, so what's held here is that a redraw finds the foot's own.
  app.window.eval("renderTable()");
  assert.equal(focused(app), app.$(".enc-foot [data-enc-end]"), "a redraw keeps the foot's End");
});

test("TM1: the marker slides when the turn moves, and not on undo, a redraw or under reduced motion", async () => {
  const sliding = app => app.$$(".enc-mark.beat-slide");
  const app = fight(["Wren", "Dex", "Nox"], "", { start: false });
  app.click("[data-enc-start]");
  await wait(60);
  assert.equal(sliding(app).length, 0, "Start doesn't slide");
  app.click("[data-enext]");
  await wait(60);
  assert.equal(sliding(app).length, 1);
  assert.ok(chips(app).find(c => c.getAttribute("aria-current") === "true").querySelector(".enc-mark.beat-slide"), "on the new actor");
  assert.ok(!sliding(app)[0].classList.contains("long"));
  await wait(700);
  assert.equal(sliding(app).length, 0, "and lands");
  // Undo.
  app.click("[data-toastundo]");
  await wait(60);
  assert.equal(sliding(app).length, 0, "undo");
  // A plain redraw.
  app.window.eval("renderTable()");
  await wait(60);
  assert.equal(sliding(app).length, 0, "a redraw");
  // A tab switch and back.
  app.click('[data-tsec="notes"]'); app.click('[data-tsec="encounters"]');
  if (app.$("[data-enc-open]")) app.click("[data-enc-open]");
  await wait(60);
  assert.equal(sliding(app).length, 0, "opening the page");
  // Finish the round: from the strip's end, the longer slide.
  toReset(app);
  await wait(700);
  app.click("[data-efinish]");
  await wait(60);
  assert.equal(sliding(app).length, 1);
  assert.ok(sliding(app)[0].classList.contains("long"), "a new round takes longer");
  await wait(700);
  // Reduced motion.
  calmed(app);
  app.click("[data-enext]");
  await wait(60);
  assert.equal(sliding(app).length, 0, "reduced motion");
  assert.ok(app.window.eval("document.querySelector('.enc-strip [aria-current=true]')"), "still marked");
  assert.deepEqual(app.errors, []);
});

// ── The scroll, with widths of its own ─────────────────────────────────
/** jsdom lays nothing out: chips are 100px apart in a 300px strip, so the arithmetic has something to work on. */
function laidOut(app) {
  const p = app.window.HTMLElement.prototype, strip = el => el.classList.contains("enc-strip"), isChip = el => el.classList.contains("enc-chip");
  Object.defineProperty(p, "offsetLeft", { configurable: true, get(){ return isChip(this) ? 100 * [...this.closest("ul").querySelectorAll(".enc-chip")].indexOf(this) : 0; } });
  Object.defineProperty(p, "offsetWidth", { configurable: true, get(){ return isChip(this) ? 100 : 0; } });
  Object.defineProperty(app.window.Element.prototype, "clientWidth", { configurable: true, get(){ return strip(this) ? 300 : 0; } });
  Object.defineProperty(app.window.Element.prototype, "scrollWidth", { configurable: true, get(){ return strip(this) ? 100 * this.querySelectorAll(".enc-chip").length : 0; } });
}
const SIX = ["A", "B", "C", "D", "E", "F"];
const left = app => app.$(".enc-strip").scrollLeft;
/** Where a chip at `at` (of six) sits home: one folded chip before it, never past what the strip can scroll. */
const homeAt = at => Math.max(0, Math.min(100 * at - 48, 300));
const actorAt = app => chips(app).findIndex(c => c.getAttribute("aria-current") === "true");
const six = () => { const app = fight(SIX); laidOut(app); app.window.eval("renderTable()"); return app; };

test("TM1: the strip slides to keep the acting chip in view, and a redraw keeps it there", async () => {
  const app = six();
  for (let i = 0; i < 4; i++) app.click("[data-enext]");
  await wait(800);
  assert.equal(left(app), homeAt(4));
  app.$(".enc-strip").scrollLeft = 7;
  app.window.eval("renderTable()");
  assert.equal(left(app), 7, "the same turn: where the GM left it");
  app.click("[data-toastundo]");
  assert.equal(left(app), homeAt(actorAt(app)), "undo puts it home at once");
  calmed(app);
  app.click("[data-enext]");
  assert.equal(left(app), homeAt(actorAt(app)), "reduced motion puts it home at once");
});

test("TM1: a redraw that moves the chips keeps the actor in view, unless the GM had scrolled away", () => {
  const before = () => app.window.eval(`
    const e = S.table.encounters[0].id;
    for (const name of ["X", "Y", "Z"]) Engine.editParticipant(S.table, e, Engine.addParticipant(S.table, e, { kind: "pc", name }).id, { order: 99 });
    tableChange(()=>{});
  `);
  let app = six();
  assert.equal(left(app), 0, "the actor is first and in view");
  before();
  assert.equal(actorAt(app), 3, "three now act before them");
  assert.equal(left(app), 252, "and the strip follows");
  app = six();
  app.$(".enc-strip").scrollLeft = 250;   // the GM looking at someone else
  before();
  assert.equal(left(app), 250, "their place is theirs");
});

test("TM1: a chip's health bar reads apart, empty, healthy and hurt, in both themes", () => {
  const css = wizCss().replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel).flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = { ...dark, ...tokens(':root[data-theme="light"]') };
  const bg = sel => /(?:^|;)\s*background:\s*([^;]+)/.exec(rules.find(r => r.sel === sel).body)[1].trim();
  const resolve = (v, t) => { const m = /^var\(--([\w-]+)\)$/.exec(v); return m ? resolve(t[m[1]], t) : v.toLowerCase(); };
  assert.match(rules.find(r => r.sel === ".enc-chip-bar").body, /border:1px solid var\(--frame\)/, "the empty part still has an edge");
  for (const [theme, t] of [["dark", dark], ["light", light]]){
    const track = bg(".enc-chip-bar"), healthy = resolve(bg(".enc-chip-bar i"), t), hurt = resolve(bg(".enc-chip-bar.hurt i"), t);
    // A see-through track shows the chip under it: the panel, or the acting chip's panel-2.
    const unders = track === "transparent" ? [t.panel, t["panel-2"]] : [track];
    for (const under of unders.map(v => resolve(v, t))) assert.equal(new Set([under, healthy, hurt]).size, 3, `${theme}: empty ${under}, healthy ${healthy}, hurt ${hurt}`);
  }
});

test("TM1: a change of the strip's width keeps the actor in view, unless the GM had scrolled away", async () => {
  const app = fight(SIX);
  let width = 300, told = null, watching = [];
  app.window.ResizeObserver = class { constructor(fn){ told = fn; } observe(el){ watching.push(el); } disconnect(){ watching = []; } };
  laidOut(app);
  Object.defineProperty(app.window.Element.prototype, "clientWidth", { configurable: true, get(){ return this.classList.contains("enc-strip") ? width : 0; } });
  app.window.eval("renderTable()");
  for (let i = 0; i < 2; i++) app.click("[data-enext]");
  await wait(800);
  assert.equal(watching.length, 1, "one strip watched, however many redraws");
  const turn = w => { width = w; told(watching.map(target => ({ target }))); };
  const s = app.$(".enc-strip");
  turn(600);                                    // wide: the actor (third) is in view from the start
  s.scrollLeft = 0; fire(app, s, "scroll");
  turn(150);
  assert.equal(left(app), 152, "turned narrow, the actor is brought back");
  assert.equal(app.$$(".enc-mark.beat-slide").length, 0, "no beat, no slide");
  s.scrollLeft = 450; fire(app, s, "scroll");   // the GM looks at the far end
  turn(300);
  assert.equal(left(app), 450, "their place is theirs");
});

test("TM1: a redraw that interrupts a slide puts the strip home", () => {
  const app = six();
  for (let i = 0; i < 3; i++) app.click("[data-enext]");
  // Mid-slide: the frame hasn't run, so the strip is still where the old turn left it.
  app.window.eval("renderTable()");
  assert.equal(left(app), homeAt(actorAt(app)));
});

test("TM1: five quick Nexts end with the actor in view, and the GM's finger stops the slide", async () => {
  const app = six();
  for (let i = 0; i < 5; i++) app.click("[data-enext]");
  await wait(800);
  assert.equal(left(app), homeAt(5));
  app.click("[data-enext]");   // the Reset
  app.click("[data-efinish]");
  app.click("[data-enext]");
  const s = app.$(".enc-strip");
  fire(app, s, "pointerdown");
  s.scrollLeft = 13;
  await wait(800);
  assert.equal(left(app), 13, "the finger wins: the slide and its landing leave it alone");
});

test("TM1: a typed field left by a chip tap saves, and the deferred redraw keeps the row's focus and the strip", async () => {
  const app = wrenFight();
  app.window.eval("S.encMore = Object.fromEntries(S.table.encounters[0].rows.map(r=>[r.id, true])); renderTable();");
  const [a, b] = rowIds(app);
  const box = app.$(`#main [data-ehp="${a}"]`), c = chip(app, b);
  box.focus(); box.value = "25";
  fire(app, c, "pointerdown"); box.blur(); fire(app, box, "change");
  assert.equal(c.isConnected, true, "the chip was replaced before its click");
  fire(app, c, "pointerup"); c.click();
  await wait(10);
  assert.equal(box.isConnected, false, "the page redrew");
  assert.equal(app.window.eval(`String(S.table.encounters[0].rows.find(r=>r.id==="${a}").hp)`), "25");
  assert.equal(focused(app), app.$(`[data-erow="${b}"]`), "focus is still on the row jumped to");
  assert.deepEqual(app.errors, []);
});

test("TM1: a strip survives rows with no HP, no name, a gone cast member and a seat with no copy", () => {
  const app = fight(["Ann", "Wren"], `
    Engine.editParticipant(S.table, e, ids[0], { name: "" });
    const m = Engine.addCastMember(S.table, { name: "Ghost" });
    Engine.addParticipant(S.table, e, { kind: "cast", id: m.id });
    Engine.removeCastMember(S.table, m.id);   // the row keeps the name, struck through
    const p = Engine.addPlayer(S.table, { name: "Seat" });
    Engine.addParticipant(S.table, e, { kind: "pc", name: "Seat" });
  `);
  assert.equal(chips(app).length, 4);
  assert.ok(chips(app).every(c => said(c).length > 0));
  assert.deepEqual(app.errors, []);
});

test("TM1: a name of markup is text in the chip, its title and its accessible name", () => {
  const evil = '<img src=x onerror="window.pwned=1">';
  const app = fight([evil, "Wren"]);
  app.click("[data-enext]");
  const c = chips(app).find(c => c.closest("li").classList.contains("gone"));
  assert.ok(c, "one is folded");
  assert.equal(app.$(".enc-strip img"), null);
  assert.equal(c.title, evil);
  assert.ok(said(c).startsWith(evil));
  assert.equal(app.window.pwned, undefined);
});

test("TM1: a pane that never draws still ends with the actor in view", async () => {
  const app = six();
  app.window.requestAnimationFrame = () => 0;
  for (let i = 0; i < 4; i++) app.click("[data-enext]");
  await wait(800);
  assert.equal(left(app), homeAt(4), "the beat's own timer lands the scroll");
  assert.equal(app.$$(".enc-mark.beat-slide").length, 0);
});

test("TM1: the stylesheet hides what a phone can't fit, clears the taller bar and stops the slide under reduced motion", () => {
  const css = wizCss().replace(/\r\n/g, "\n");
  const phone = css.slice(css.indexOf("@media (max-width:640px){\n  .enc-bar .enc-status"));
  assert.match(phone, /\.enc-bar\.has-strip \.enc-after, \.enc-bar\.has-strip \.enc-backmore\{position:absolute/);
  assert.match(phone, /\.enc-bar\.has-strip \[data-enc-end\]\{display:none\}/);
  assert.match(css, /\.enc-bar\.has-strip ~ \.enc-rows \.enc-row\{scroll-margin-top:calc\(var\(--hdr-off\) \+ 128px\)\}/);
  assert.match(css, /prefers-reduced-motion: reduce\)\{\n  \.enc-mark\.beat-slide,/);
});
