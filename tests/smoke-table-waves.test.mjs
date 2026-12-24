/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: the turn strip in Wave Initiative (Decision 379, TM3). A card for each side, the acting one open on its
 * people's chips. Where things land on screen, what the header and bar cost on a phone and that the bar holds still are
 * measured in real Chromium (tools/phone-check.mjs, `stripWaves`); jsdom has no layout, so `laidOut` gives the strip
 * widths of its own, with an open card's chips counting from the card as they do in a browser.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot } from "./harness.mjs";
import { GM_ON, runTable, type, focused, wizCss } from "./smokekit.mjs";

const wait = ms => new Promise(r => setTimeout(r, ms));
const FRAME = 60, RUN = 1150, TRIP_RUN = 2100, SLIDE = 420;
const frames = app => new Promise(r => app.window.requestAnimationFrame(() => app.window.requestAnimationFrame(() => r())));
const calmed = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const ev = (app, expr) => app.window.eval(expr);
const fire = (app, el, kind) => el.dispatchEvent(new app.window.Event(kind, { bubbles: true }));
const press = (app, js) => ev(app, `${js}; tableChange(()=>{});`);
const rowNamed = (app, name) => app.$$("[data-erow]").find(li => li.querySelector(".enc-name").textContent === name);
const idNamed = (app, name) => ev(app, `S.table.encounters[0].rows.find(r=>r.name===${JSON.stringify(name)}).id`);
const row = (app, id) => app.$(`[data-erow="${id}"]`);
const damage = (app, name, n) => press(app, `Engine.participantDamage(S.table, S.encOpen, "${idNamed(app, name)}", ${n})`);

const cards = app => app.$$(".enc-strip > .enc-card");
const card = (app, title) => cards(app).find(c => c.querySelector(".enc-card-name").textContent === title);
const openCard = app => app.$(".enc-strip > .enc-card.open");
const openTitle = app => { const c = openCard(app); return c ? c.querySelector(".enc-card-name").textContent : ""; };
const closedChip = (app, title) => card(app, title).querySelector(":scope > .enc-chip");
const words = (app, title) => closedChip(app, title).querySelector(".enc-card-words").textContent;
const said = (app, title) => closedChip(app, title).querySelector(".vh").textContent;
const mini = (app, title, name) => closedChip(app, title).querySelector(`[data-emini="${idNamed(app, name)}"]`);
const chip = (app, name) => app.$(`.enc-strip [data-echip="${idNamed(app, name)}"]`);
const chipNames = app => [...openCard(app).querySelectorAll(".enc-chip .vh")].map(v => v.textContent.split(",")[0]);
const actor = app => app.$('.enc-strip [aria-current="true"] .vh').textContent.split(",")[0];
const scroll = app => app.$(".enc-strip").scrollLeft;
const tableJson = app => ev(app, "JSON.stringify(S.table)");
const beats = app => app.$$(".beat-open, .beat-out, .beat-slide, .beat-hurt, .beat-heal, .beat-pop, .beat-float, .beat-seg, .beat-edge, .beat-stamp");
const pick = (app, name) => row(app, idNamed(app, name)).querySelector("[data-eturn]").click();
const toReset = app => { for (let i = 0; i < 20 && !app.$("[data-efinish]"); i++) app.click("[data-enext]"); assert.ok(app.$("[data-efinish]"), "never reached the reset"); };
const finish = app => {
  for (const inp of app.$$("[data-esrc]")) type(app, `[data-esrc="${inp.dataset.esrc}"]`, "4");
  app.click("[data-efinish]");
};
const changeField = (app, sel, value) => { const el = app.$(sel); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

/**
 * The fight of TM3 §10: The crew (A, B, C) on 18, Saints (D, E) on 12, and a third side with nobody. `setup` is engine
 * code run before Start, with `e`, `ids` (by name), `set(name, fields)` and `sides` (crew, Saints, third) in scope.
 */
function fight({ setup = "", start = true, extra = [], by = "wave" } = {}) {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.click('[data-tsec="encounters"]');
  const names = ["A", "B", "C", "D", "E", ...extra];
  ev(app, `
    const e = Engine.addEncounter(S.table, { name: "Yard" }).id;
    const enc = () => S.table.encounters[0];
    const saints = enc().sides[1].id;
    Engine.renameSide(S.table, e, saints, "Saints");
    const third = Engine.addSide(S.table, e, {}).id;
    const sides = ["crew", saints, third];
    const ids = {};
    ${JSON.stringify(names)}.forEach(name => { ids[name] = Engine.addParticipant(S.table, e, { kind: "pc", name }).id; });
    const set = (name, f) => Engine.editParticipant(S.table, e, ids[name], f);
    Object.keys(ids).forEach((name, i) => set(name, { hp: 20, levels: 4, order: 99 - i }));
    ["D", "E"].forEach(n => set(n, { side: saints }));
    Engine.editEncounter(S.table, e, { by: "${by}" });
    Engine.setSideRoll(S.table, e, "crew", 18);
    Engine.setSideRoll(S.table, e, saints, 12);
    ${setup}
    ${start ? "Engine.startEncounter(S.table, e);" : ""}
    tableChange(()=>{});
  `);
  app.click("[data-enc-open]");
  return app;
}

/** jsdom lays nothing out: each chip or closed card is 100px wide, in order, in a strip `__stripW` wide (300). An open
 *  card is positioned, so its chips count from the card (offsetParent), and `stripX` has to walk up to the strip. */
function laidOut(app) {
  const p = app.window.HTMLElement.prototype, W = app.window;
  W.__stripW = 300;
  const all = el => [...el.closest(".enc-strip").querySelectorAll(".enc-chip")];
  const openOf = el => el.closest(".enc-card.open");
  const at = el => 100 * all(el).indexOf(el);
  const cardAt = c => { const first = c.querySelector(".enc-chip"); return first ? at(first) : 0; };
  Object.defineProperty(p, "offsetParent", { configurable: true, get(){
    if (this.classList.contains("enc-chip")) return openOf(this) || this.closest(".enc-strip");
    if (this.classList.contains("enc-card")) return this.closest(".enc-strip");
    return null;
  } });
  Object.defineProperty(p, "offsetLeft", { configurable: true, get(){
    if (this.classList.contains("enc-card")) return this.classList.contains("open") ? cardAt(this) : 0;
    if (!this.classList.contains("enc-chip")) return 0;
    const c = openOf(this); return c ? at(this) - cardAt(c) : at(this);
  } });
  Object.defineProperty(p, "offsetWidth", { configurable: true, get(){ return this.classList.contains("enc-chip") ? 100 : 0; } });
  Object.defineProperty(W.Element.prototype, "clientWidth", { configurable: true, get(){ return this.classList.contains("enc-strip") ? W.__stripW : 0; } });
  Object.defineProperty(W.Element.prototype, "scrollWidth", { configurable: true, get(){ return this.classList.contains("enc-strip") ? 100 * this.querySelectorAll(".enc-chip").length : 0; } });
}
const laid = (opts) => { const app = fight(opts); laidOut(app); ev(app, "renderTable()"); return app; };
/** A card's small bar's transform as each style change saw it, to read where a bar started. */
function watchStyle(app, el){
  const seen = [];
  new app.window.MutationObserver(list => list.forEach(m => seen.push(m.oldValue || ""))).observe(el, { attributes: true, attributeFilter: ["style"], attributeOldValue: true });
  return seen;
}

// ── Cards ──────────────────────────────────────────────────────────────
test("TM3: a waves fight has a card per side, the acting one open", () => {
  const app = fight();
  assert.ok(app.$(".enc-bar").classList.contains("has-strip"));
  assert.ok(app.$(".enc-foot [data-enc-end]"), "End is at the foot too");
  assert.equal(app.$(".enc-strip").dataset.by, "wave");
  assert.deepEqual(cards(app).map(c => c.querySelector(".enc-card-name").textContent), ["The crew", "Saints", "Side 3"]);
  assert.equal(openTitle(app), "The crew");
  assert.deepEqual(chipNames(app), ["A", "B", "C"]);
  assert.equal(openCard(app).querySelector("ul").getAttribute("aria-label"), "The crew");
  assert.equal(app.$(".enc-strip").getAttribute("aria-label"), "Turn order");
  assert.equal(words(app, "Saints"), "0 of 2 acted");
  assert.equal(words(app, "Side 3"), "Nobody");
  assert.equal(actor(app), "A");
  assert.ok(chip(app, "A").querySelector(".enc-mark"));
  assert.equal(closedChip(app, "Saints").tagName, "BUTTON");
  assert.equal(closedChip(app, "Saints").querySelectorAll(".enc-mini").length, 2, "a bar a person");
  assert.equal(closedChip(app, "Saints").querySelector(".enc-card-bars").getAttribute("aria-hidden"), "true");
  assert.equal(app.$(".enc-side-h").getAttribute("tabindex"), "-1");
  assert.deepEqual(app.errors, []);
});

test("TM3: a closed card counts who has acted", () => {
  const app = fight();
  for (let i = 0; i < 3; i++) app.click("[data-enext]");
  assert.equal(openTitle(app), "Saints");
  assert.equal(words(app, "The crew"), "3 of 3 acted");
  assert.ok(closedChip(app, "The crew").classList.contains("done"), "a side all acted dims its name");
  assert.ok(!closedChip(app, "Side 3").classList.contains("done"), "nobody is not all acted");
});

test("TM3: out, waiting, ambushed and Down on a closed card", () => {
  // Out: D and E both.
  let app = fight({ setup: `set("D", { out: true }); set("E", { out: true });` });
  assert.equal(words(app, "Saints"), "All out");
  assert.equal(said(app, "Saints"), "Saints, All out");
  assert.equal(closedChip(app, "Saints").querySelectorAll(".enc-mini").length, 0, "no bar for someone out");
  assert.ok(!closedChip(app, "Saints").classList.contains("done"));
  // One out: not counted.
  app = fight({ setup: `set("E", { out: true });` });
  assert.equal(words(app, "Saints"), "0 of 1 acted");
  assert.equal(closedChip(app, "Saints").querySelectorAll(".enc-mini").length, 1);
  // Waiting: D picked, then delays. It's in the engine's acted list, and never counted as acted.
  app = fight();
  pick(app, "D");
  app.click(`[data-edelay-open="${idNamed(app, "D")}"]`);
  app.$("[data-edelayform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(openTitle(app), "The crew", "the turn went back to the first side");
  assert.equal(words(app, "Saints"), "0 of 2 acted · 1 waiting");
  assert.equal(said(app, "Saints"), "Saints, 0 of 2 acted, 1 waiting");
  assert.equal(mini(app, "Saints", "D").querySelector("i") !== null, true, "someone waiting keeps a bar");
  // Ambushed: the crew ambushes, so Saints has no turn this round, and at its Reset too.
  app = fight({ setup: `Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });` });
  assert.equal(words(app, "Saints"), "No turn");
  assert.equal(said(app, "Saints"), "Saints, No turn");
  assert.ok(!closedChip(app, "Saints").classList.contains("done"));
  toReset(app);
  assert.equal(words(app, "Saints"), "No turn", "at round 1's Reset too");
  // Down, no Health total, and what a screen reader hears.
  app = fight({ extra: ["F"], setup: `
    set("F", { side: saints, hp: null, levels: null });
    Engine.participantDamage(S.table, e, ids.D, 30);
    Engine.participantAddCondition(S.table, e, ids.D, { id: "agonized" });
    Engine.participantAddCondition(S.table, e, ids.E, { id: "agonized" });
  ` });
  assert.equal(words(app, "Saints"), "0 of 3 acted");
  assert.equal(said(app, "Saints"), "Saints, 0 of 3 acted, 1 Down, 2 with Conditions");
  const down = mini(app, "Saints", "D");
  assert.ok(down.classList.contains("down"));
  assert.equal(down.querySelector("i"), null, "a flat line, not an empty bar");
  assert.equal(mini(app, "Saints", "F").querySelector("i"), null, "no total: an empty frame");
  assert.ok(!mini(app, "Saints", "F").classList.contains("down"));
  assert.match(mini(app, "Saints", "E").querySelector("i").getAttribute("style"), /scaleX\(1\.000\)/);
  assert.ok(closedChip(app, "Saints").querySelector(".enc-chip-cond"), "one mark");
  assert.equal(closedChip(app, "Saints").querySelectorAll(".enc-chip-cond").length, 1);
});

test("TM3: picking inside a side never re-sorts it", () => {
  const app = fight();
  pick(app, "C");
  assert.equal(actor(app), "C");
  assert.deepEqual(chipNames(app), ["A", "B", "C"]);
  pick(app, "A");
  assert.deepEqual(chipNames(app), ["A", "B", "C"]);
});

// ── What plays ─────────────────────────────────────────────────────────
test("TM3: a side that starts opens, and the marker doesn't slide to it", async () => {
  const app = fight();
  app.click("[data-enext]"); app.click("[data-enext]");
  await wait(RUN);
  app.click("[data-enext]");                     // Saints
  await frames(app);
  assert.equal(openTitle(app), "Saints");
  assert.ok(openCard(app).classList.contains("beat-open"), "ringed");
  assert.equal(app.$$(".enc-mark.beat-slide").length, 0, "no marker slide");
  const out = [...openCard(app).querySelectorAll(".enc-item")];
  assert.deepEqual(out.map(li => li.classList.contains("beat-out")), [true, true]);
  assert.deepEqual(out.map(li => li.style.animationDelay), ["", "50ms"], "left to right");
  await wait(RUN);
  assert.equal(beats(app).length, 0, "nothing is left behind");
  assert.ok(out.every(li => li.style.animationDelay === ""));
});

test("TM3: a big side's people are all out by .5s", async () => {
  const extra = ["F", "G", "H", "I", "J", "K"];
  const app = fight({ extra, setup: `${JSON.stringify(extra)}.forEach(n => set(n, { side: saints }));` });
  app.click("[data-enext]"); app.click("[data-enext]"); app.click("[data-enext]");
  await frames(app);
  assert.equal(openTitle(app), "Saints");
  const delays = [...openCard(app).querySelectorAll(".enc-item")].map(li => parseInt(li.style.animationDelay || "0", 10));
  assert.equal(delays.length, 8);
  assert.ok(delays.every((d, i) => i === 0 || d > delays[i - 1]));
  assert.ok(delays[7] + 250 <= 500, `the last ends at ${delays[7] + 250}ms`);
});

test("TM3: within a side the marker slides and who has gone folds", async () => {
  const app = fight();
  app.click("[data-enext]");
  await frames(app);
  assert.ok(chip(app, "B").querySelector(".enc-mark.beat-slide"));
  assert.ok(chip(app, "A").closest("li").classList.contains("gone"));
  assert.equal(app.$$(".beat-open, .beat-out").length, 0);
});

test("TM3: a new round opens the first side, with the stamp and no sweep", async () => {
  const app = fight();
  toReset(app);
  await wait(RUN);
  finish(app);
  await frames(app);
  assert.equal(openTitle(app), "The crew");
  assert.ok(openCard(app).classList.contains("beat-open"));
  assert.equal(app.$$(".enc-mark.beat-slide").length, 0, "no sweep of the marker");
  assert.ok(app.$(".enc-status [data-eround]").classList.contains("beat-stamp"));
});

test("TM3: Start plays nothing on the strip", async () => {
  const app = fight({ start: false });
  app.click("[data-enc-start]");
  await frames(app);
  assert.ok(openCard(app));
  assert.equal(app.$$(".beat-open, .beat-out, .enc-mark.beat-slide").length, 0);
});

test("TM3: Pick across sides opens the side picked", async () => {
  const app = fight();
  pick(app, "D");
  await frames(app);
  assert.equal(openTitle(app), "Saints");
  assert.ok(openCard(app).classList.contains("beat-open"));
  assert.equal(app.$$(".enc-mark.beat-slide").length, 0);
});

test("TM3: a delay and Act now open the side they move to", async () => {
  const app = fight();
  for (let i = 0; i < 2; i++) app.click("[data-enext]");   // C is the crew's last
  await wait(RUN);
  app.click(`[data-edelay-open="${idNamed(app, "C")}"]`);
  app.$("[data-edelayform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  await frames(app);
  assert.equal(openTitle(app), "Saints");
  assert.ok(openCard(app).classList.contains("beat-open"), "a delay moved the turn across");
  await wait(RUN);
  app.click(`[data-eacnow="${idNamed(app, "C")}"]`);
  await frames(app);
  assert.equal(openTitle(app), "The crew");
  assert.ok(openCard(app).classList.contains("beat-open"), "Act now");
});

test("TM3: removing the acting row opens the side the turn goes to", async () => {
  const app = fight();
  for (let i = 0; i < 2; i++) app.click("[data-enext]");
  await wait(RUN);
  press(app, `Engine.removeParticipant(S.table, S.encOpen, "${idNamed(app, "C")}")`);
  await frames(app);
  assert.equal(openTitle(app), "Saints");
  assert.ok(openCard(app).classList.contains("beat-open"));
});

// ── Hits on a closed side ──────────────────────────────────────────────
test("TM3: a hit on a closed side plays on its card", async () => {
  const app = fight();
  const dBar = mini(app, "Saints", "D").querySelector("i");
  damage(app, "E", 5);
  const eBar = mini(app, "Saints", "E").querySelector("i");
  const seen = watchStyle(app, eBar);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").classList.contains("beat-hurt"));
  assert.match(seen.join("|"), /scaleX\(1\)/, "from full");
  assert.match(eBar.style.transform, /scaleX\(0\.750?\)/, "to 0.750");
  assert.equal(dBar.isConnected, false, "the draw replaced the strip");
  assert.equal(mini(app, "Saints", "D").querySelector("i").style.transitionProperty, "", "D's bar doesn't move");
  assert.equal(row(app, idNamed(app, "E")).querySelector(".beat-float").textContent, "−5", "the row as in TM2");
  await wait(RUN);
  assert.equal(beats(app).length, 0);
  assert.match(eBar.style.transform, /scaleX\(0\.750?\)/);
  assert.equal(eBar.style.transitionProperty, "");
  // A heal.
  damage(app, "E", -3);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").classList.contains("beat-heal"));
  assert.match(mini(app, "Saints", "E").querySelector("i").style.transform, /scaleX\(0\.90*\)/);
});

test("TM3: a hit on someone waiting or ambushed moves their bar too", async () => {
  let app = fight();
  pick(app, "D");
  app.click(`[data-edelay-open="${idNamed(app, "D")}"]`);
  app.$("[data-edelayform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
  await wait(RUN);
  damage(app, "D", 5);
  await wait(FRAME);
  let bar = mini(app, "Saints", "D").querySelector("i");
  assert.match(bar.style.transform, /scaleX\(0\.750?\)/);
  assert.equal(bar.style.transitionProperty, "transform", "someone waiting");
  app = fight({ setup: `Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });` });
  damage(app, "D", 5);
  await wait(FRAME);
  bar = mini(app, "Saints", "D").querySelector("i");
  assert.equal(bar.style.transitionProperty, "transform", "someone ambushed");
});

test("TM3: a hit that puts someone Down, or heals them out of it, is shown on the card", async () => {
  const app = fight();
  damage(app, "D", 30);
  await wait(FRAME);
  assert.ok(mini(app, "Saints", "D").classList.contains("down"));
  assert.ok(closedChip(app, "Saints").classList.contains("beat-hurt"));
  await wait(RUN);
  damage(app, "D", -15);
  await wait(FRAME);
  assert.ok(!mini(app, "Saints", "D").classList.contains("down"));
});

test("TM3: a new Condition on a closed side pops the card's mark, whether or not it was there", async () => {
  const app = fight();
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${idNamed(app, "D")}", { id: "agonized" })`);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").querySelector(".enc-chip-cond.beat-pop"));
  await wait(RUN);
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${idNamed(app, "E")}", { id: "agonized" })`);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").querySelector(".enc-chip-cond.beat-pop"), "already marked, popped again");
});

test("TM3: someone out who is hit flashes their card with no bar to move", async () => {
  const app = fight({ setup: `set("E", { out: true });` });
  damage(app, "E", 5);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").classList.contains("beat-hurt"));
  assert.deepEqual(app.errors, []);
});

test("TM3: two people hurt on one card flash it once and move both bars", async () => {
  const app = fight({ setup: `["D", "E"].forEach(n => Engine.participantAddCondition(S.table, e, ids[n], { id: "burning" }));` });
  toReset(app);
  await wait(RUN);
  finish(app);
  await wait(FRAME);
  assert.equal(openTitle(app), "The crew");
  assert.ok(closedChip(app, "Saints").classList.contains("beat-hurt"));
  for (const n of ["D", "E"]) assert.equal(mini(app, "Saints", n).querySelector("i").style.transitionProperty, "transform", n);
  await wait(RUN);
  assert.equal(beats(app).length, 0);
  assert.deepEqual(app.errors, []);
});

// ── The trip to a closed card, with widths of its own ──────────────────
const E_AT = 300;   // A, B, C open (0 to 300), Saints' card at 300, Side 3's at 400; 500 wide in all, 300 on screen
const THERE = 200;  // a card at 300, less the lead, clamped to what the strip can scroll
const F = "E";

test("TM3: the strip goes to a closed card and comes back", async () => {
  const app = laid();
  assert.equal(scroll(app), 0);
  damage(app, F, 5);
  await wait(SLIDE);
  assert.equal(scroll(app), THERE, "there");
  assert.equal(E_AT - scroll(app) + 100 <= 300, true, "the card is on screen");
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 0, "and back");
  assert.equal(beats(app).length, 0);
});

test("TM3: the card's beats start when the strip arrives", async () => {
  const app = laid();
  damage(app, F, 5);
  await wait(FRAME);
  assert.ok(closedChip(app, "Saints").classList.contains("beat-hurt"));
  assert.equal(closedChip(app, "Saints").style.animationDelay, "280ms");
});

test("TM3: a card already in view makes no trip, and a hit in the open side goes to the chip", async () => {
  const app = laid();
  app.window.__stripW = 500;
  damage(app, F, 5);
  await wait(SLIDE);
  assert.equal(ev(app, "stripTrip"), null);
  const open = laid();
  damage(open, "B", 5);
  await wait(SLIDE);
  assert.equal(ev(open, "stripTrip"), null);
  assert.ok(chip(open, "B").classList.contains("beat-hurt"));
});

test("TM3: another hit ends the first and returns to the first place", async () => {
  const app = laid();
  damage(app, F, 5);
  await wait(SLIDE);
  damage(app, "D", 3);
  await wait(SLIDE);
  assert.equal(scroll(app), THERE, "D is on the same card");
  assert.equal(ev(app, "stripTrip.back"), 0);
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 0);
});

test("TM3: Next during a trip slides to the new actor and doesn't return", async () => {
  const app = laid();
  damage(app, F, 5);
  await wait(SLIDE);
  app.click("[data-enext]");
  await wait(TRIP_RUN);
  assert.equal(scroll(app), 52, "B is at 100, one folded chip before");
  assert.equal(ev(app, "stripTrip"), null);
});

test("TM3: a redraw, Undo or a typed field's late draw puts the strip back at once", async () => {
  for (const [what, act] of [
    ["a redraw", app => ev(app, "renderTable()")],
    ["Undo", app => app.click("[data-toastundo]")],
    ["a typed field", app => changeField(app, `[data-ehp="${idNamed(app, "B")}"]`, "30")],
  ]) {
    const app = laid();
    damage(app, F, 5);
    await wait(SLIDE);
    assert.equal(scroll(app), THERE, what);
    act(app);
    await wait(FRAME);
    assert.equal(scroll(app), 0, `${what}: at back, at once`);
    assert.equal(app.$$(".beat-hurt, .beat-float").length, 0, `${what}: no beat`);
    await wait(TRIP_RUN);
    assert.equal(scroll(app), 0, `${what}: and stays`);
  }
});

test("TM3: a finger or the wheel on the strip leaves it where the GM puts it", async () => {
  for (const kind of ["pointerdown", "wheel"]) {
    const app = laid();
    damage(app, F, 5);
    await wait(SLIDE);
    fire(app, app.$(".enc-strip"), kind);
    app.$(".enc-strip").scrollLeft = 123;
    await wait(TRIP_RUN);
    assert.equal(scroll(app), 123, kind);
  }
});

test("TM3: a turned phone takes the actor's place if they were in view, else back", async () => {
  let app = laid();
  damage(app, F, 5);
  await wait(SLIDE);
  app.window.__stripW = 200;
  ev(app, "stripResized(document.querySelector('.enc-strip'))");
  assert.equal(scroll(app), 0, "the actor's place");
  app = laid();
  app.$(".enc-strip").scrollLeft = 150;
  damage(app, F, 5);
  await wait(SLIDE);
  app.window.__stripW = 200;
  ev(app, "stripResized(document.querySelector('.enc-strip'))");
  assert.equal(scroll(app), 150, "back");
});

test("TM3: a hit during a turn's slide comes back to the actor's place", async () => {
  const app = laid();
  app.click("[data-enext]");
  await wait(20);
  damage(app, F, 5);
  assert.equal(ev(app, "stripTrip.back"), 52);
  await wait(TRIP_RUN);
  assert.equal(scroll(app), 52);
});

test("TM3: a GM who had scrolled away gets their place back", async () => {
  const app = laid();
  app.$(".enc-strip").scrollLeft = 80;   // A is no longer wholly in view
  damage(app, F, 5);
  await wait(SLIDE);
  assert.equal(scroll(app), THERE);
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 80);
});

test("TM3: Finish the round doesn't travel, however many it hurts", async () => {
  for (const who of [["E"], ["D", "E", "A"]]) {
    const app = laid({ setup: `${JSON.stringify(who)}.forEach(n => Engine.participantAddCondition(S.table, e, ids[n], { id: "burning" }));` });
    toReset(app);
    await wait(900);
    finish(app);
    await wait(SLIDE);
    assert.equal(ev(app, "stripTrip"), null, who.join());
    assert.equal(scroll(app), 0, "the actor's place");
  }
});

// The open card is positioned, so a chip in it counts from the card. With the second side open, its card starts 100 in.
const onSaints = () => { const app = laid(); for (let i = 0; i < 3; i++) app.click("[data-enext]"); app.window.__stripW = 150; return app; };
const at = (app, name) => { const c = chip(app, name); return ev(app, "stripX")(app.$(".enc-strip"), c); };

test("TM3: in a later side, the actor's place and whether they're in view count from the strip", async () => {
  const app = onSaints();
  await wait(SLIDE);
  ev(app, "renderTable()");
  assert.equal(at(app, "D"), 100);
  app.click("[data-enext]");                       // E acts, at 200
  await wait(SLIDE);
  assert.equal(scroll(app), 152, "one folded chip before E");
  // In view before the redraw, out of it after: the strip follows.
  app.$(".enc-strip").scrollLeft = 160; fire(app, app.$(".enc-strip"), "scroll");
  app.window.__stripW = 120; ev(app, "stripResized(document.querySelector('.enc-strip'))");
  assert.equal(scroll(app), 152);
  app.$(".enc-strip").scrollLeft = 100;
  ev(app, "renderTable()");
  assert.equal(scroll(app), 100, "they weren't in view, so the GM's place is kept");
  app.$(".enc-strip").scrollLeft = 190;
  ev(app, "renderTable()");
  assert.equal(scroll(app), 190, "wholly in view, so kept");
});

test("TM3: in a later side, the marker slides from where the last chip was", async () => {
  const app = onSaints();
  await wait(SLIDE);
  app.click("[data-enext]");
  await frames(app);
  const m = chip(app, "E").querySelector(".enc-mark.beat-slide");
  assert.ok(m);
  assert.equal(m.style.getPropertyValue("--mk-dx"), "-100px", "from D, 100 to the left");
});

// ── Changing mode and the layout ───────────────────────────────────────
test("TM3: changing mode mid-fight brings the actor into view and plays nothing", async () => {
  for (const [from, to] of [["person", "wave"], ["wave", "person"]]) {
    const app = fight({ by: from, extra: ["F", "G", "H"] });
    laidOut(app); ev(app, "renderTable()");
    app.$(".enc-strip").scrollLeft = 350; fire(app, app.$(".enc-strip"), "scroll");   // the GM has scrolled far away
    app.click(`[data-eby="${to}"]`);
    await frames(app);
    assert.equal(app.$(".enc-strip").dataset.by, to);
    const at = chip(app, actor(app));
    assert.ok(at, "the actor has a chip");
    assert.equal(scroll(app), 0, `${from} to ${to}: the actor is in view`);
    assert.equal(beats(app).length, 0, `${from} to ${to}: nothing plays`);
    assert.equal(focused(app), app.$(`[data-eby="${to}"]`));
  }
});

test("TM3: a change of mode during a trip forgets where the strip was", async () => {
  const app = laid();
  damage(app, F, 5);
  await wait(SLIDE);
  app.click('[data-eby="person"]');
  await frames(app);
  assert.equal(ev(app, "stripTrip"), null);
  assert.equal(scroll(app), 0);
});

test("TM3: someone else's Side moves the bars and counts, and the strip stays", async () => {
  const app = laid();
  app.$(".enc-strip").scrollLeft = 120; fire(app, app.$(".enc-strip"), "scroll");
  changeField(app, `[data-eside="${idNamed(app, "D")}"]`, "crew");
  await wait(FRAME);
  assert.deepEqual(chipNames(app), ["A", "B", "C", "D"]);
  assert.equal(words(app, "Saints"), "0 of 1 acted");
  assert.equal(scroll(app), 120);
  assert.equal(beats(app).length, 0);
});

test("TM3: the actor's Side opens their new one, in view, with no beat", async () => {
  const app = laid();
  changeField(app, `[data-eside="${idNamed(app, "A")}"]`, ev(app, "S.table.encounters[0].sides[1].id"));
  await wait(FRAME);
  assert.equal(openTitle(app), "Saints");
  assert.equal(actor(app), "A");
  assert.ok(scroll(app) <= 200 && scroll(app) + 300 >= 200 + 100, `the actor is in view at ${scroll(app)}`);
  assert.equal(beats(app).length, 0);
});

test("TM3: adding, renaming and removing a side changes its card with no beat", async () => {
  const app = fight();
  app.click("[data-eaddside]");
  await frames(app);
  assert.equal(cards(app).length, 4);
  assert.equal(beats(app).length, 0);
  const third = ev(app, "S.table.encounters[0].sides[2].id");
  changeField(app, `[data-esidename="${third}"]`, "Rats");
  await wait(FRAME);
  assert.ok(card(app, "Rats"));
  app.click(`[data-esiderm="${third}"]`);
  await frames(app);
  assert.equal(card(app, "Rats"), undefined);
  assert.equal(cards(app).length, 3);
  assert.equal(beats(app).length, 0);
});

test("TM3: a side's roll before anyone has acted re-orders the cards with no beat", async () => {
  const app = fight();
  changeField(app, `[data-esideroll="${ev(app, "S.table.encounters[0].sides[1].id")}"]`, "20");
  await wait(FRAME);
  assert.deepEqual(cards(app).map(c => c.querySelector(".enc-card-name").textContent), ["Saints", "The crew", "Side 3"]);
  assert.equal(openTitle(app), "Saints", "the side now first opens");
  assert.equal(beats(app).length, 0);
});

test("TM3: Undo of a layout press shows the table as it now stands, actor in view", async () => {
  const app = laid();
  changeField(app, `[data-eside="${idNamed(app, "D")}"]`, "crew");
  await wait(FRAME);
  app.click("[data-toastundo]");
  await frames(app);
  assert.deepEqual(chipNames(app), ["A", "B", "C"]);
  assert.equal(scroll(app), 0);
  assert.equal(beats(app).length, 0);
});

test("TM3: a card jumps to its side and changes nothing", () => {
  const app = fight();
  const before = tableJson(app), audit = ev(app, "S.table.audit.length");
  closedChip(app, "Saints").click();
  assert.equal(tableJson(app), before);
  assert.equal(ev(app, "S.table.audit.length"), audit);
  assert.equal(openTitle(app), "The crew", "the turn stays");
  assert.equal(focused(app), app.$(`[data-eside-sec="${ev(app, "S.table.encounters[0].sides[1].id")}"] .enc-side-h`));
  assert.equal(beats(app).length, 0);
  assert.deepEqual(app.errors, []);
});

test("TM3: the Reset has every card closed and nothing to press", async () => {
  const app = fight();
  toReset(app);
  assert.equal(openCard(app), null);
  assert.equal(cards(app).length, 3);
  assert.equal(app.$$(".enc-strip button").length, 0);
  assert.equal(words(app, "The crew"), "3 of 3 acted");
  const span = closedChip(app, "The crew"), before = tableJson(app);
  span.click();
  assert.equal(tableJson(app), before);
  assert.deepEqual(app.errors, []);
  changeField(app, `[data-esideroll="${ev(app, "S.table.encounters[0].sides[1].id")}"]`, "25");
  await wait(FRAME);
  assert.equal(cards(app)[0].querySelector(".enc-card-name").textContent, "Saints", "a typed roll re-orders the cards");
  assert.equal(beats(app).length, 0, "with no beat");
  finish(app);
  assert.equal(openTitle(app), "Saints", "the side with the higher roll");
});

test("TM3: undo, typing, a redraw, opening the page and reduced motion play nothing", async () => {
  const app = fight();
  damage(app, "E", 5);
  await wait(RUN);
  const none = what => assert.equal(beats(app).length, 0, what);
  app.click("[data-toastundo]");
  await frames(app); none("undo");
  ev(app, "renderTable()");
  await frames(app); none("a redraw");
  app.click('[data-tsec="notes"]'); app.click('[data-tsec="encounters"]');
  if (app.$("[data-enc-open]")) app.click("[data-enc-open]");
  await frames(app); none("opening the page");
  changeField(app, `[data-ehp="${idNamed(app, "E")}"]`, "30");
  await wait(FRAME); none("typing");
  calmed(app);
  damage(app, "D", 3);
  await frames(app); none("reduced motion, a hit");
  for (let i = 0; i < 3; i++) app.click("[data-enext]");
  await frames(app); none("reduced motion, a side");
  assert.equal(openTitle(app), "Saints");
  assert.deepEqual(app.errors, []);
});

test("TM3: a strip survives six sides, 13 people, long and marked-up names, junk sides and a gone cast member", () => {
  const extra = ["F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R"];
  const long = "A".repeat(60), evil = '<img src=x onerror="window.pwned=1">';
  const app = fight({ extra, setup: `
    Engine.renameSide(S.table, e, saints, ${JSON.stringify(long)});
    Engine.renameSide(S.table, e, third, ${JSON.stringify(evil)});
    for (let i = 4; i < 7; i++) Engine.addSide(S.table, e, {});
    ${JSON.stringify(extra)}.forEach(n => set(n, { side: third }));
    S.table.encounters[0].rows.find(r => r.id === ids.B).side = "nonsense";
    const m = Engine.addCastMember(S.table, { name: "Ghost" });
    Engine.addParticipant(S.table, e, { kind: "cast", id: m.id });
    Engine.removeCastMember(S.table, m.id);
  ` });
  assert.equal(cards(app).length, 6);
  assert.equal(app.$(".enc-strip img"), null);
  assert.equal(app.window.pwned, undefined);
  assert.ok(card(app, evil), "the markup is text");
  assert.equal(closedChip(app, evil).querySelectorAll(".enc-mini").length, 13);
  assert.ok(chipNames(app).includes("B"), "a junk side falls to the crew");
  const ghost = ev(app, `S.table.encounters[0].rows.find(r => r.kind === "cast").id`);
  assert.ok(app.$$(".enc-strip [data-epeople]").some(c => JSON.parse(c.dataset.epeople).includes(ghost)), "the gone member is on a card");
  assert.deepEqual(app.errors, []);
});

test("TM3: one at a time's strip is the same", () => {
  const main = JSON.parse(readFileSync(new URL("./tm3-strip-main.fixture.json", import.meta.url), "utf8"));
  const names = ["Full", "Hurt", "Down", "Out", "Wait", "Ambushed", "Marked", "Bare", "Mara Okonkwo"];
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.click('[data-tsec="encounters"]');
  ev(app, `
    const e = Engine.addEncounter(S.table, { name: "Yard" }).id;
    const ids = ${JSON.stringify(names)}.map(name => Engine.addParticipant(S.table, e, { kind: "pc", name }).id);
    const set = (i, f) => Engine.editParticipant(S.table, e, ids[i], f);
    ids.forEach((id, i) => set(i, { order: 20 - i }));
    [0,1,2,3,4,5,6,8].forEach(i => set(i, { hp: 20, levels: 4 }));
    set(5, { side: S.table.encounters[0].sides[1].id });
    Engine.participantDamage(S.table, e, ids[1], 11);
    Engine.participantDamage(S.table, e, ids[2], 30);
    set(3, { out: true });
    Engine.participantAddCondition(S.table, e, ids[6], { id: "agonized" });
    Engine.setOpening(S.table, e, { kind: "ambush", side: "crew" });
    Engine.startEncounter(S.table, e);
    tableChange(()=>{});
  `);
  app.click("[data-enc-open]");
  // The copy was taken from the code before TM3; the only new thing in it is data-by.
  const take = () => {
    ev(app, "renderTable()");
    const [enc, ids] = ev(app, "[S.table.encounters[0].id, S.table.encounters[0].rows.map(r=>r.id)]");
    let html = app.$(".enc-strip").outerHTML;
    assert.match(html, / data-by="person"/);
    html = html.replace(' data-by="person"', "");
    ids.forEach((id, i) => { html = html.split(id).join(`ROW${i}`); });
    return html.split(enc).join("ENC");
  };
  const rowId = i => ev(app, `S.table.encounters[0].rows[${i}].id`);
  ev(app, `Engine.setTurn(S.table, S.encOpen, "${rowId(4)}"); Engine.delayTurn(S.table, S.encOpen, "${rowId(4)}", "the door"); Engine.setTurn(S.table, S.encOpen, "${rowId(0)}"); tableChange(()=>{});`);
  app.click("[data-enext]");
  assert.equal(take(), main.mid);
  toReset(app);
  assert.equal(take(), main.reset);
});

test("TM3: the cards' marks, bars and rings read in both themes, and without color", () => {
  const css = wizCss().replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel).flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = { ...dark, ...tokens(':root[data-theme="light"]') };
  const rule = sel => { const r = rules.find(x => x.sel === sel); assert.ok(r, sel); return r.body; };
  const bg = sel => /(?:^|;)\s*background:\s*([^;]+)/.exec(rule(sel))[1].trim();
  const resolve = (v, t) => { const m = /^var\(--([\w-]+)\)$/.exec(v); return m ? resolve(t[m[1]], t) : v.toLowerCase(); };
  const lum = hex => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [theme, t] of [["dark", dark], ["light", light]]) {
    const ground = resolve("var(--panel)", t);
    for (const [what, value] of [
      ["the bar's frame", /border:1px solid (var\(--[\w-]+\))/.exec(rule(".enc-mini"))[1]],
      ["a healthy fill", bg(".enc-mini i")], ["a hurt fill", bg(".enc-mini.hurt i")], ["the Down line", bg(".enc-mini.down")],
      ["the mark", bg(".enc-chip-cond")],
      ["the open ring", /border:2px solid (var\(--[\w-]+\))/.exec(rule(".enc-card.beat-open::after"))[1]],
      ["the hurt ring", "var(--magenta-text)"], ["the heal ring", "var(--green)"],
    ]) assert.ok(ratio(resolve(value, t), ground) >= 3, `${theme}: ${what} is ${ratio(resolve(value, t), ground).toFixed(2)}:1`);
  }
  // Without color: full and hurt differ by length, Down by shape (a 2px line, no frame), empty by having no fill.
  assert.match(rule(".enc-mini"), /height:6px/);
  assert.match(rule(".enc-mini.down"), /height:2px;\s*border:0/);
  assert.match(rule(".enc-card"), /min-height:60px/, "the same least height open or closed");
  assert.match(rule(".enc-card-bars"), /overflow:hidden/, "a very full side's bars stay on its own card");
});

test("TM3: above a phone's width a strip fight's status is one line, cut with an ellipsis, in either mode", () => {
  const css = wizCss().replace(/\r\n/g, "\n");
  assert.match(css, /@media \(min-width:641px\)\{\n  \.enc-bar\.has-strip \.enc-status\{flex:1 1 0; min-width:12ch; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;/);
  // Its sideways margin is the bar's gap and no more, or the status covers the edge of Back and takes its press.
  const gap = /\n\.enc-bar\{[^}]*\bgap:(\d+)px/.exec(css), side = /\.enc-bar\.has-strip \.enc-status\{[^}]*margin:-\d+px -(\d+)px\}/.exec(css);
  assert.ok(gap && side && Number(side[1]) <= Number(gap[1]), "the status stays off Back");
  // The whole name stays in the page for a screen reader: the cut is CSS alone.
  const app = fight();
  press(app, `Engine.editParticipant(S.table, S.encOpen, "${idNamed(app, "A")}", { name: "A very long name that would wrap the status line" })`);
  assert.match(app.$(".enc-status").textContent, /A very long name that would wrap the status line$/);
});

test("TM3: the stylesheet clears the taller bar and stops the new motion under reduced motion", () => {
  const css = wizCss().replace(/\r\n/g, "\n");
  assert.match(css, /\.enc-bar\.has-strip ~ \.enc-side :is\(\.enc-row, \.enc-side-h\)\{scroll-margin-top:calc\(var\(--hdr-off\) \+ 140px\)\}/);
  assert.match(css, /\.enc-card\.beat-open::after, \.enc-item\.beat-out,/);
});
