/**
 * The CRANK skims on the sheet (work order SK2): the way in, the dialog, the setup, the run and the saved entry. The rules
 * are tests/skims.test.mjs's; these drive the screen. Behind FEATURES.skims, which ships off.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boot, loadSkims } from "./harness.mjs";
import { ROOT } from "../tools/build.mjs";
import { Engine, D, lockedCharacter, openSheet, clickIn } from "./smokekit.mjs";

const KEY = "shadows.skims.v1";
const ON = { "shadows.feature.skims": "on" };
const plain = v => JSON.parse(JSON.stringify(v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const char = () => { const ch = lockedCharacter(); ch.stats.INT.base = 5; return plain(Engine.migrate(ch)); };

/* The sheet on Main with the switch on, and the skims' dice stubbed: `die` is a number or a list that's eaten. */
function sheet({ ch = char(), storage = {}, features = null, die = null } = {}) {
  const app = openSheet(ch, "main", { storage: { ...ON, ...storage }, features });
  if (die !== null) stubDie(app, die);
  return app;
}
function stubDie(app, die) {
  app.window.eval(`(() => { const q = ${JSON.stringify(die)}; window.__rolls = 0;
    rollD = sides => { window.__rolls++; return Array.isArray(q) ? (q.length ? q.shift() : 1) : Math.min(q, sides); }; })()`);
}
const popout = app => app.click('#main [data-vpop="crank"]');
const open = app => { popout(app); app.click("#vpop [data-skims]"); return app; };
const box = app => app.$("#modal [data-sk]");
const q = (app, sel) => app.$(`#modal ${sel}`);
const press = (app, sel) => app.click(`#modal ${sel}`);
const focus = app => app.doc.activeElement;
const text = (app, sel = "#sk-view") => q(app, sel).textContent.replace(/\s+/g, " ").trim();
const change = (app, sel, value) => {
  const el = q(app, sel);
  if (el.type === "checkbox") el.checked = value; else el.value = value;
  el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
};
const key = (app, el, k) => el.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: k, bubbles: true }));
const kept = app => JSON.parse(app.window.localStorage.getItem(KEY));
const close = app => app.click("#modal [data-modalclose]");
/* Picks in the setup, then Start. */
function start(app, { game, tier, board, own } = {}) {
  if (tier) press(app, `#sk-t${tier}`);
  if (game) press(app, `#sk-g-${game}`);
  if (board !== undefined) change(app, "#sk-board", String(board));
  if (own !== undefined) change(app, "#sk-own", own ? "1" : "0");
  press(app, "#sk-begin");
}

/* ── the way in ── */

test("SK2 2: switched off, CRANK's popout is as it was", () => {
  const off = openSheet(char(), "main");
  popout(off);
  assert.equal(off.$("#vpop [data-skims]"), null);
  const html = off.$("#vpop").innerHTML;
  const on = sheet();
  popout(on);
  assert.ok(on.$("#vpop [data-skims]"));
  assert.equal(on.$("#vpop").innerHTML.replace(/<button[^>]*data-skims[^>]*>.*?<\/button>/, ""), html, "the only difference is the way in");
  const noCrank = sheet({ features: { crank: false } });
  assert.equal(noCrank.$('#main [data-vpop="crank"]'), null, "with CRANK off there is no card, and so no way in");
  assert.equal(noCrank.window.eval("skimsOn()"), false);
});

test("SK2 2b: the way in is a named button, after the ledger link, with no tip", () => {
  const app = sheet();
  popout(app);
  const b = app.$("#vpop [data-skims]");
  assert.equal(b.tagName, "BUTTON");
  assert.equal(b.getAttribute("aria-label"), "Prompt");
  assert.equal(b.getAttribute("data-tip"), null);
  assert.equal(b.getAttribute("title"), null);
  const buttons = [...app.$$("#vpop .pop-body button")];
  assert.equal(buttons[buttons.length - 1], b);
  assert.match(buttons[buttons.length - 2].textContent, /Ledger on Trackers/);
});

test("SK2 3: two taps to the first roll", () => {
  const app = sheet({ die: 4 });
  open(app);                                  // the first tap, after CRANK's card
  assert.equal(focus(app), q(app, "#sk-begin"), "the way in puts focus on Start");
  assert.ok(app.$("#modal").classList.contains("modal-skims"));
  assert.match(app.$("#modal-title").textContent, /^Skims$/);
  press(app, "#sk-begin");
  assert.ok(q(app, "#sk-rules"), "a run is on");
  assert.equal(focus(app), q(app, "#sk-roll") || q(app, "#sk-card0"), "Roll, or the first packet");
  assert.deepEqual(app.errors, []);
});

test("SK2 3b: the setup opens on the last tier and game, with Buffer and the bonus off the sheet", () => {
  const ch = char();
  ch.gear.push({ id: "smart-deck-ii", qty: 1, inUse: true });
  const app = sheet({ ch: plain(Engine.migrate(ch)) });
  open(app);
  assert.match(text(app), /Buffer 2, any board, the app rolls/);
  assert.match(q(app, "#sk-buffer").selectedOptions[0].textContent, /2, from your gear/);
  assert.equal(q(app, "#sk-bonus").value, String(Engine.skimGear(ch).bonus));
  press(app, "#sk-t3"); press(app, "#sk-g-hound");
  close(app); open(app);
  assert.equal(q(app, "#sk-t3").getAttribute("aria-pressed"), "true");
  assert.equal(q(app, "#sk-g-hound").getAttribute("aria-pressed"), "true");
});

/* ── dice ── */

test("SK2 4: the app's dice", () => {
  const app = sheet({ die: 4 });
  open(app);
  start(app, { game: "ghost", tier: 1 });
  press(app, "#sk-roll");
  assert.match(text(app), /2 actions/);
  assert.equal(kept(app).run.s.ap, 2);
  assert.equal(kept(app).run.s.status, "ACTIVE");
  assert.equal(focus(app).closest("svg") !== null, true, "focus on a square with a move");
});

test("SK2 5: your own dice", () => {
  const app = sheet({ die: 4 });
  open(app);
  start(app, { game: "packet", board: 0, own: true });
  assert.ok(q(app, "#sk-die1"), "the pad");
  assert.match(text(app), /Roll 6d10/);
  assert.equal(focus(app), q(app, "#sk-die1"));
  for (const d of [9, 8, 7]) press(app, `#sk-die${d}`);
  close(app); open(app);
  assert.match(text(app), /So far: 9, 8, 7/);
  press(app, "#sk-undie");
  assert.match(text(app), /So far: 9, 8\./);
  for (const d of [7, 6, 5, 4]) press(app, `#sk-die${d}`);
  assert.ok(q(app, "#sk-card0"), "six dice start the run");
  assert.equal(app.window.__rolls, 0, "the app never rolled");
});

test("SK2 5b: the game, the board and the check asked for one at a time, and come back", () => {
  const app = sheet({ die: 3 });                // what a turned board would be rolled with
  open(app);
  change(app, "#sk-own", "1");
  press(app, "#sk-check");
  press(app, "#sk-die10");
  assert.match(text(app), /A 10\. Roll again/);
  close(app); open(app);
  assert.match(text(app), /A 10\. Roll again/);
  press(app, "#sk-die2");
  assert.match(text(app), /10 \+ 2/);
  press(app, "#sk-begin");
  assert.match(text(app), /Which game\?/);
  press(app, "#sk-die3");                       // 3 and 4 are Ghost Sweep
  assert.match(text(app), /Which board\?/);
  close(app); open(app);
  assert.match(text(app), /Which board\?/);
  press(app, "#sk-die1");
  assert.ok(q(app, "#sk-roll"), "the run");
  assert.equal(kept(app).run.s.game, "ghost");
  assert.equal(kept(app).run.s.board, 0);
  assert.equal(kept(app).run.turnBy, 0, "your own dice never get a turned board");
  assert.equal(app.window.__rolls, 0, "the app never rolled");
  assert.equal(kept(app).chk, null, "the check is spent");
});

test("SK2 5c: a passed check holds Start until one is picked, and another tier clears it", () => {
  const app = sheet({ die: 9 });
  open(app);
  change(app, "#sk-bonus", "4");                // 9 + 4 = 13 against 12
  press(app, "#sk-check");
  assert.match(text(app), /Passed/);
  assert.equal(q(app, "#sk-begin").disabled, true);
  press(app, "#sk-cb");
  assert.equal(q(app, "#sk-begin").disabled, false);
  press(app, "#sk-t1");
  assert.equal(kept(app).chk.pick, "buffer", "the tier it's on already keeps it");
  press(app, "#sk-t2");
  assert.equal(q(app, "#sk-cb"), null);
  assert.equal(q(app, "#sk-begin").disabled, false);
});

test("SK2 5d: a blank bonus reads as 0, and a negative one subtracts", () => {
  const app = sheet({ die: 9 });
  open(app);
  change(app, "#sk-bonus", "");
  press(app, "#sk-check");
  assert.equal(kept(app).chk.bonus, 0);
  change(app, "#sk-own", "0");
  press(app, "#sk-t2");
  change(app, "#sk-bonus", "-2");
  press(app, "#sk-check");
  assert.equal(kept(app).chk.bonus, -2);
  assert.match(text(app), /9 − 2 is 7 against 12/);
});

/* ── dropping it loses nothing ── */

function circuitWithCable() {
  const app = sheet({ die: 3 });
  open(app);
  start(app, { game: "circuit", board: 0 });
  press(app, "#sk-roll");
  press(app, "#sk-sig0");
  const cell = q(app, "g.hot.tap").dataset.cell;
  press(app, `[data-cell="${cell}"]`);
  press(app, `[data-cell="${cell}"]`);
  return { app, cell };
}

test("SK2 6: dropped mid-move", () => {
  const { app, cell } = circuitWithCable();
  const state = () => ({ pipe: kept(app).run.pipe, say: kept(app).run.say });
  const before = state(), label = q(app, `[data-cell="${cell}"]`).getAttribute("aria-label"), said = text(app, "#sk-say");
  assert.equal(before.pipe.at, cell);
  assert.match(label, /not laid yet/);
  const stored = app.window.localStorage.getItem(KEY);
  const again = sheet({ storage: { [KEY]: stored }, ch: stateChar(app) });
  open(again);
  assert.deepEqual(kept(again).run.pipe, before.pipe);
  assert.equal(q(again, `[data-cell="${cell}"]`).getAttribute("aria-label"), label);
  assert.equal(text(again, "#sk-say"), said);
});
const stateChar = app => JSON.parse(app.window.eval("JSON.stringify(S.ch)"));

test("SK2 7: Undo stops at the roll", () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0 });
  press(app, "#sk-roll");                       // 3 actions
  const after = JSON.stringify(kept(app).run.s);
  assert.equal(q(app, "#sk-back"), null);
  const step = () => { press(app, `[data-cell="${q(app, "g.hot.tap").dataset.cell}"]`); };
  step(); step();
  assert.ok(q(app, "#sk-back"));
  press(app, "#sk-back"); press(app, "#sk-back");
  assert.equal(JSON.stringify(kept(app).run.s), after);
  assert.equal(q(app, "#sk-back"), null);
  assert.match(text(app, "#sk-say"), /Taken back\./);
  assert.equal(focus(app).closest("svg") !== null, true);
});

test("SK2 7b: Packet War has no Undo, and a roll empties it", () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "packet", board: 0 });
  press(app, "#sk-card0");
  assert.equal(q(app, "#sk-back"), null);
  assert.deepEqual(kept(app).run.past, []);
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  const g = sheet({ die: 9 });
  open(g);
  start(g, { game: "ghost", board: 0 });
  press(g, "#sk-roll"); press(g, `[data-cell="${q(g, "g.hot.tap").dataset.cell}"]`);
  assert.equal(kept(g).run.past.length, 1);
  press(g, "#sk-a-END");
  press(g, "#sk-roll");
  assert.deepEqual(kept(g).run.past, [], "a roll empties it");
});

/* ── the end ── */

test("SK2 8: the end", () => {
  const win = sheet({ die: 10 });
  open(win);
  start(win, { game: "packet", board: 0 });
  for (let i = 0; i < 5; i++) press(win, "#sk-card0");
  assert.equal(focus(win), q(win, "#sk-endhead"), "the heading has focus");
  assert.match(text(win), /You’re in and out.*25 points.*25 for the win\./);
  assert.equal(q(win, "#sk-back"), null);
  assert.equal(kept(win).run.s.status, "WIN");
  const lose = sheet({ die: 2 });
  open(lose);
  start(lose, { game: "packet", board: 0, tier: 5 });
  press(lose, "#sk-card0"); press(lose, "#sk-card0");
  assert.equal(focus(lose), q(lose, "#sk-endhead"));
  assert.match(text(lose), /Burned.*0 points/);
  assert.match(text(lose), /Trace hit 2\. Next time: save the high packets for the high numbers\./);
});

test("SK2 8b: Jack out asks once, in place; Run another and Change the setup", () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0 });
  press(app, "#sk-jack");
  assert.equal(focus(app), q(app, "#sk-a-JACK"));
  assert.match(q(app, "#sk-a-JACK").textContent, /Leave with nothing/);
  press(app, "#sk-stay");
  assert.equal(focus(app), q(app, "#sk-jack"));
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  assert.match(text(app), /Jacked out/);
  press(app, "#sk-again");
  assert.equal(focus(app), q(app, "#sk-roll"), "the same tier and game again");
  press(app, "#sk-jack"); press(app, "#sk-a-JACK"); press(app, "#sk-setup");
  assert.equal(focus(app), q(app, "#sk-begin"));
  assert.equal(kept(app).run, null);
});

test("SK2 8c: a turn with nothing left ends itself, and only in an open dialog", async () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0, tier: 1 });
  press(app, "#sk-roll");                       // 3 actions, at (0,4)
  for (const cell of ["0,3", "0,4", "0,3"]) press(app, `[data-cell="${cell}"]`);
  const s = kept(app).run.s;
  assert.equal(s.ap, 0);
  await wait(900);
  assert.equal(kept(app).run.s.turn, s.turn + 1, "the turn ended itself");
  assert.equal(focus(app), q(app, "#sk-roll"));
});

/* ── leaving and coming back ── */

test("SK2 9: Escape closes it, focus goes to CRANK's card and the character is untouched", () => {
  const app = sheet({ die: 4 });
  const before = app.window.eval("JSON.stringify(S.ch)");
  open(app);
  start(app, { game: "ghost" });
  press(app, "#sk-roll");
  key(app, app.$("#modal"), "Escape");
  assert.equal(app.$("#modal").open, false);
  assert.equal(focus(app), app.$('#main [data-vpop="crank"]'));
  assert.equal(app.window.eval("JSON.stringify(S.ch)"), before);
});

test("SK2 10: another character's run isn't shown, and their tier and game are", () => {
  const a = sheet({ die: 4 });
  open(a);
  start(a, { game: "hound", tier: 3 });
  const stored = a.window.localStorage.getItem(KEY);
  const other = char(); other.meta.id = "TAG-ZZZZ-ZZZZ-ZZZZ";
  const b = sheet({ ch: plain(Engine.migrate(other)), storage: { [KEY]: stored } });
  open(b);
  assert.ok(q(b, "#sk-begin"), "the setup, not their run");
  assert.equal(q(b, "#sk-t3").getAttribute("aria-pressed"), "true");
  assert.equal(q(b, "#sk-g-hound").getAttribute("aria-pressed"), "true");
});

/* ── the gate ── */

const READ = (app, raw, who) => JSON.parse(app.window.eval(`JSON.stringify(readSkimKeep(${JSON.stringify(typeof raw === "string" ? raw : JSON.stringify(raw))}, ${JSON.stringify(who)}))`));
const DEFAULTS = { opts: { tier: 1, game: "any", board: "any", own: false }, run: null, pre: null, chk: null };

/* Real saved entries, made by playing: a Ghost run with two moves behind it, a Packet War one with a card played, a Hound run
   placing a block, a Circuit run mid-cable, and dice half entered. */
let cached = null;
function saved() {
  if (cached) return cached;
  const app = sheet({ die: 3 });
  const WHO = app.window.eval("intakeOf(S.ch)");
  const code = `
    const S_ = Skims, sav = (run, opts) => ({ who: ${JSON.stringify(WHO)}, opts: Object.assign({ tier: run.tier, game: run.game, board: run.board, own: false }, opts), run: null, pre: null, chk: null });
    const run = (s, more) => Object.assign({ s, fate: [], turnBy: 1, trail: [s.at], past: [], say: "said", tip: "seen", placing: false, pipe: null, ask: null }, more);
    const out = {};
    let g = S_.start({ game: "ghost", tier: 1, board: 0, buffer: 1 });
    g = S_.step(g, { type: "ROLL", dice: [9] }).state;
    const g1 = S_.step(g, { type: "MOVE", at: "0,3" }).state, g2 = S_.step(g1, { type: "MOVE", at: "1,3" }).state;
    out.ghost = Object.assign(sav(g2), { run: run(g2, { trail: ["0,4", "0,3", "1,3"], past: [{ s: g, trail: ["0,4"] }, { s: g1, trail: ["0,4", "0,3"] }] }) });
    let p = S_.start({ game: "packet", tier: 2, board: 1, hand: [2, 3, 4, 5, 6, 7] });
    p = S_.step(p, { type: "PLAY", card: 5 }).state;
    out.packet = Object.assign(sav(p), { run: run(p, { turnBy: 0, trail: [], fate: ["beat"] }) });
    let h = S_.start({ game: "hound", tier: 2, board: 0, buffer: 1 });
    h = S_.step(h, { type: "ROLL", dice: [9] }).state;
    out.hound = Object.assign(sav(h), { run: run(h, { placing: true }) });
    let c = S_.start({ game: "circuit", tier: 2, board: 0 });
    c = S_.step(c, { type: "ROLL", dice: [3, 4] }).state;
    c = S_.step(c, { type: "ASSIGN", signal: 0 }).state;
    out.circuit = Object.assign(sav(c), { run: run(c, { pipe: { at: Object.keys(S_.targets(c, true))[0], rot: 2 } }) });
    let sp = S_.start({ game: "split", tier: 2, board: 0, buffer: 1 });
    out.asking = Object.assign(sav(sp, { own: true }), { run: run(sp, { turnBy: 0, ask: { kind: "ROLL", got: [7] } }) });
    out.pre = Object.assign(sav(S_.start({ game: "packet", tier: 1, board: 0 }), { game: "packet", board: 0, own: true }), { run: null, pre: { step: "hand", game: "packet", board: 0, got: [2, 3] } });
    out.chk = Object.assign(sav(sp), { run: null, chk: { tier: 2, bonus: 4, dice: [10, 3], pick: null } });
    out.passed = Object.assign(sav(sp), { run: null, chk: { tier: 2, bonus: 4, dice: [8], pick: "trace" } });
    return out;`;
  cached = { app, who: WHO, all: JSON.parse(app.window.eval(`JSON.stringify((() => { ${code} })())`)) };
  return cached;
}

test("SK2 11: a good entry of each kind comes back whole", () => {
  const { app, all, who: WHO } = saved();
  for (const [name, entry] of Object.entries(all)) {
    const got = READ(app, entry, WHO);
    for (const part of ["opts", "run", "pre", "chk"]) assert.deepEqual(got[part], entry[part], `${name}.${part}`);
  }
});

/* A row for every row of §8's table: the entry to start from, what's done to it, and exactly what comes back for that part. */
const set = (path, value) => e => {
  const parts = path.split(".");
  let o = e;
  while (parts.length > 1) o = o[parts.shift()];
  if (value === undefined) delete o[parts[0]]; else o[parts[0]] = value;
};
/* A run that's good in itself, for `past` to refuse because it isn't this one. Each has the same Trace limit, so only the one difference shows. */
const otherRun = opts => { const s = loadSkims().Skims.start({ tier: 1, board: 0, ...opts }); return e => { e.run.past = [{ s: plain(s), trail: [s.at] }]; }; };
const ROWS = [
  // row: [entry, [[damage, part, expected]]]
  ["the entry", "ghost", [[() => "nonsense{", null, DEFAULTS], [() => "5", null, DEFAULTS], [() => "null", null, DEFAULTS], [() => "[]", null, DEFAULTS]]],
  ["who", "ghost", [[set("who", "TAG-XXXX-XXXX-XXXX"), "run", null], [set("who", undefined), "run", null], [set("who", 5), "run", null], [set("who", ""), "run", null]]],
  ["who", "chk", [[set("who", "TAG-XXXX-XXXX-XXXX"), "chk", null]]],
  ["who", "pre", [[set("who", "TAG-XXXX-XXXX-XXXX"), "pre", null]]],
  ["opts.tier", "ghost", [[set("opts.tier", 6), "opts.tier", 1], [set("opts.tier", "3"), "opts.tier", 1], [set("opts.tier", 2.5), "opts.tier", 1]]],
  ["opts.game", "ghost", [[set("opts.game", "constructor"), "opts.game", "any"], [set("opts.game", ["ghost"]), "opts.game", "any"]]],
  ["opts.board", "ghost", [[set("opts.board", 5), "opts.board", "any"], [set("opts.board", "0"), "opts.board", "any"]]],
  ["opts.own", "asking", [[set("opts.own", "yes"), "opts.own", false], [set("opts.own", 1), "opts.own", false]]],
  ["run.s", "ghost", [[set("run.s", { game: "ghost" }), "run", null], [set("run.s", undefined), "run", null], [set("run.s.at", "9,9"), "run", null]]],
  ["run.fate", "packet", [[set("run.fate", []), "run", null], [set("run.fate", ["beat", "lost"]), "run", null], [set("run.fate", ["won"]), "run", null], [set("run.fate", "beat"), "run", null]]],
  ["run.fate", "ghost", [[set("run.fate", ["beat"]), "run.fate", []]]],
  ["run.turnBy", "ghost", [[set("run.turnBy", 4), "run.turnBy", 0], [set("run.turnBy", "1"), "run.turnBy", 0]]],
  ["run.turnBy", "packet", [[set("run.turnBy", 2), "run.turnBy", 0]]],
  ["run.turnBy", "asking", [[set("run.turnBy", 2), "run.turnBy", 0]]],
  ["run.trail", "ghost", [[set("run.trail", []), "run.trail", ["1,3"]], [set("run.trail", ["0,4"]), "run.trail", ["1,3"]], [set("run.trail", ["9,9", "1,3"]), "run.trail", ["1,3"]], [set("run.trail", "1,3"), "run.trail", ["1,3"]], [set("run.trail", Array(61).fill("1,3")), "run.trail", ["1,3"]]]],
  ["run.past", "ghost", [[set("run.past", "x"), "run.past", []], [set("run.past.0.s", {}), "run.past", []], [set("run.past.0.s.status", "WIN"), "run.past", []], [set("run.past.0.s.board", 1), "run.past", []], [set("run.past.0.s.maxTrace", 6), "run.past", []], [set("run.past.0.trail", ["9,9"]), "run.past", []], [otherRun({ game: "hound", bonusTrace: 1 }), "run.past", []], [otherRun({ game: "ghost", tier: 2, bonusTrace: 1 }), "run.past", []], [otherRun({ game: "ghost", board: 1 }), "run.past", []], [set("run.s.status", "OUT"), "run.past", []], [e => { e.run.past = Array(13).fill(e.run.past[0]); }, "run.past", []], [set("run.past", [null]), "run.past", []]]],
  ["run.past", "packet", [[e => { e.run.past = [{ s: e.run.s, trail: [] }]; }, "run.past", []]]],
  ["run.say", "ghost", [[set("run.say", 7), "run.say", ""], [set("run.say", "a".repeat(400)), "run.say", "a".repeat(300)]]],
  ["run.tip", "ghost", [[set("run.tip", "constructor"), "run.tip", ""], [set("run.tip", "nope"), "run.tip", ""], [set("run.tip", ["seen"]), "run.tip", ""]]],
  ["run.placing", "hound", [[set("run.placing", "yes"), "run.placing", false], [set("run.s.blocksLeft", 0), "run.placing", false], [set("run.s.phase", "ROLL"), "run.placing", false]]],
  ["run.placing", "ghost", [[set("run.placing", true), "run.placing", false]]],
  ["run.pipe", "circuit", [[set("run.pipe.at", "0,4"), "run.pipe", null], [set("run.pipe.at", "constructor"), "run.pipe", null], [set("run.pipe.rot", 4), "run.pipe", null], [set("run.pipe", "x"), "run.pipe", null]]],
  ["run.pipe", "ghost", [[set("run.pipe", { at: "0,3", rot: 0 }), "run.pipe", null]]],
  ["run.ask", "asking", [[set("run.ask.kind", "SPIKE"), "run.ask", null], [set("run.ask.kind", "constructor"), "run.ask", null], [set("run.ask.got", [7, 7]), "run.ask", null], [set("run.ask.got", [11]), "run.ask", null], [set("run.ask.got", "7"), "run.ask", null], [set("opts.own", false), "run.ask", null]]],
  ["pre", "pre", [[set("pre.step", "constructor"), "pre", null], [set("pre.game", "nope"), "pre", null], [set("pre.board", 9), "pre", null], [set("pre.got", Array(6).fill(1)), "pre", null], [set("pre.got", [0]), "pre", null], [set("opts.own", false), "pre", null], [set("pre.step", "game"), "pre", null], [set("pre", { step: "check", got: [3] }), "pre", null], [set("pre", "x"), "pre", null], [set("pre", { step: "board", game: "nope", got: [] }), "pre", null]]],
  ["chk", "chk", [[set("chk.tier", 3), "chk", null], [set("chk.bonus", "4"), "chk", null], [set("chk.bonus", 100), "chk", null], [set("chk.dice", []), "chk", null], [set("chk.dice", [3, 4]), "chk", null], [set("chk.dice", [10]), "chk", null], [set("chk.dice", [11]), "chk", null], [set("chk.pick", "both"), "chk", null], [set("chk.pick", "buffer"), "chk", null]]],
  ["chk", "passed", [[set("chk.pick", "buffer"), "chk.pick", "buffer"], [set("chk.pick", "both"), "chk", null]]],
];

test("SK2 11: readSkimKeep, a row at a time", () => {
  const { app, all, who: WHO } = saved();
  const rows = new Set();
  for (const [row, from, cases] of ROWS) {
    rows.add(row);
    cases.forEach(([damage, part, expected], i) => {
      const entry = plain(all[from]);
      const raw = damage(entry);
      const got = READ(app, typeof raw === "string" ? raw : entry, WHO);
      const value = part === null ? got : part.split(".").reduce((o, k) => o && o[k], got);
      assert.deepEqual(value === undefined ? null : value, expected, `${row} #${i} on ${from}`);
    });
  }
  assert.deepEqual([...rows].sort(), ["chk", "opts.board", "opts.game", "opts.own", "opts.tier", "pre", "run.ask", "run.fate", "run.past", "run.pipe", "run.placing", "run.s", "run.say", "run.tip", "run.trail", "run.turnBy", "the entry", "who"].sort(), "a row of §8 is untested");
});

test("SK2 12: a damaged save never throws and never shows junk", () => {
  const { app, all, who: WHO } = saved();
  let seed = 12; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const junk = [undefined, null, 0, -1, 1.5, 99, true, false, "", "x", "constructor", "__proto__", "toString", "valueOf", [], {}, [1], ["0,0"], "0,0", "9,9", "ROLL", "ghost", "packet", 1e9, NaN];
  const nodes = (o, path, out) => { if (o && typeof o === "object") for (const k of Object.keys(o)) { out.push([o, k]); nodes(o[k], path, out); } return out; };
  const list = Object.values(all);
  const draw = app.window.eval(`raw => { localStorage.setItem(${JSON.stringify(KEY)}, raw); openSkims("#main"); const t = document.querySelector("#modal [data-sk]").textContent; closeModal(); return t; }`);
  for (let i = 0; i < 2000; i++) {
    const e = plain(list[rnd(list.length)]);
    for (let n = 1 + rnd(3); n > 0; n--) {
      const all_ = nodes(e, "", []);
      const [o, k] = all_[rnd(all_.length)];
      if (rnd(8) === 0) delete o[k]; else o[k] = junk[rnd(junk.length)];
    }
    const t = draw(JSON.stringify(e));
    assert.doesNotMatch(t, /undefined|NaN|function|\[object/, `#${i} ${JSON.stringify(e)}`);
  }
  assert.deepEqual(app.errors, []);
});

test("SK2 13: a real run comes back the same, at every step of each game", () => {
  const app = sheet();
  const WHO = app.window.eval("intakeOf(S.ch)");
  const bad = app.window.eval(`(() => {
    const S_ = Skims; let seed = 13; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    const d = n => Array.from({ length: n }, () => 1 + rnd(10)), bad = [];
    for (const game of ["packet", "ghost", "hound", "split", "circuit"]) for (let tier = 1; tier <= 5; tier++) {
      let s = S_.start({ game, tier, board: tier - 1, buffer: rnd(4), hand: game === "packet" ? d(6) : undefined }), fate = [], trail = game === "packet" ? [] : [s.at], turns = 0;
      while (s.status === "ACTIVE" && turns++ < 80) {
        const run = { s, fate, turnBy: game === "packet" ? 0 : 1, trail: trail.slice(-60), past: [], say: "", tip: "", placing: false, pipe: null, ask: null };
        const entry = { who: ${JSON.stringify(WHO)}, opts: { tier, game, board: tier - 1, own: false }, run, pre: null, chk: null };
        const got = readSkimKeep(JSON.stringify(entry), ${JSON.stringify(WHO)});
        if (JSON.stringify(got.run) !== JSON.stringify(run)) { bad.push(game + " T" + tier + " turn " + turns + ": " + JSON.stringify(got.run) + " for " + JSON.stringify(run)); break; }
        const moves = [];
        if (game === "packet") s.hand.forEach((_, card) => moves.push({ type: "PLAY", card }));
        for (const [at, type] of Object.entries(S_.targets(s))) moves.push({ type, at, rot: rnd(4) });
        const want = type => S_.diceFor(s, type);
        for (const type of ["ROLL", "SPIKE"]) if (want(type)) moves.push({ type, dice: d(want(type)) });
        if (s.phase === "ASSIGN") moves.push({ type: "ASSIGN", signal: rnd(2) });
        if (s.phase === "ACT" || s.phase === "MOVE") moves.push({ type: "END" });
        const a = moves[rnd(moves.length)]; if (!a) break;
        const next = S_.step(s, a).state; if (next === s) continue;
        if (game === "packet" && a.type === "PLAY") fate = fate.concat(S_.step(s, a).events.filter(e => e.code === "beat" || e.code === "lost").map(e => e.code));
        s = next; if (s.at && trail[trail.length - 1] !== s.at) trail.push(s.at);
      }
    }
    return bad;
  })()`);
  assert.deepEqual([...bad], []);
});

/* ── tidiness ── */

test("SK2 15: nothing leaks", async () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0 });
  press(app, "#sk-roll");
  for (const cell of ["0,3", "0,4", "0,3"]) press(app, `[data-cell="${cell}"]`);   // the turn would end itself
  const turn = kept(app).run.s.turn;
  close(app);
  await wait(900);
  assert.equal(kept(app).run.s.turn, turn, "a closed run stays put");
  assert.ok(!app.$("#modal").classList.contains("modal-skims"), "the class doesn't outlive the dialog");
  open(app);
  assert.equal(app.$$("#modal [data-sk]").length, 1);
  press(app, "#sk-jack");
  assert.ok(q(app, "#sk-a-JACK"), "one listener: one press, one ask");
  press(app, "#sk-a-JACK");
  assert.equal(kept(app).run.s.status, "OUT");
  close(app);
  app.window.eval(`openModal({ title: "Other", html: "<p>x</p>" })`);
  assert.equal(app.$("#modal").className, "modal");
});

test("SK2 16: the GM's read-only seat has no working way in", () => {
  const ch = char(); ch.identity.name = "Wren"; ch.meta.updated = "2026-10-05T10:00:00.000Z";
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  assert.ok(Engine.importSeat(t, pid, plain(ch)).ok);
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: plain({ table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }), "shadows.feature.gm": "on", ...ON } });
  clickIn(app, [...app.$$("#main [data-topen]")][0]);
  app.click("[data-seat]");
  const card = app.$('[data-rosheet] [data-vpop="crank"]');
  assert.ok(card, "the copy draws CRANK's card");
  assert.equal(card.disabled, true);
  clickIn(app, card);
  assert.equal(app.$("[data-skims]"), null);
});

test("SK2: every square, die and cost is there in words", () => {
  const app = sheet({ die: 6 });
  open(app);
  start(app, { game: "split", board: 0 });
  press(app, "#sk-roll");
  const cells = [...app.$$("#modal g.hot")];
  assert.equal(cells.length, 25);
  for (const c of cells) assert.match(c.getAttribute("aria-label"), /^Row [1-5], column [1-5]: \S/);
  assert.match(text(app), /Move with the 6/);
  assert.match(q(app, "#sk-sig0").textContent, /2 nodes/);
});

test("SK2: arrows walk the board and Enter taps", () => {
  const app = sheet({ die: [1, 9] });          // an unturned board, then 3 actions
  open(app);
  start(app, { game: "ghost", board: 0 });
  press(app, "#sk-roll");
  const at = q(app, "#sk-c20");
  at.focus();
  key(app, at, "ArrowUp");
  assert.equal(focus(app), q(app, "#sk-c15"));
  key(app, focus(app), "ArrowLeft");
  assert.equal(focus(app), q(app, "#sk-c15"), "it stops at the edge");
  key(app, focus(app), "Enter");
  assert.equal(kept(app).run.s.at, "0,3");
  assert.equal(focus(app), q(app, "#sk-c15"), "the same square");
});

test("SK2: the dead's white dialog in the light theme leaves the skims dark", () => {
  const css = readFileSync("src/styles/shadows.css", "utf8");
  const rules = [...css.matchAll(/([^{}\n]*data-theme="light"[^{}\n]*\.modal\b[^{}\n]*)\{([^}]*)\}/g)].filter(m => /(^|;)\s*background/.test(m[2]));
  assert.ok(rules.length, "found the rule");
  for (const [, selector] of rules) assert.match(selector, /:not\(\.modal-skims\)/);
});

test("SK2: Jack out works with the number pad up, on a roll and on a surge", () => {
  const app = sheet();
  open(app);
  start(app, { game: "ghost", board: 0, own: true });
  press(app, "#sk-roll");
  assert.ok(q(app, "#sk-die1"), "the pad for a roll");
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  assert.match(text(app), /Jacked out/);
  press(app, "#sk-setup");
  start(app, { game: "circuit", board: 0 });
  press(app, "#sk-roll");
  press(app, "#sk-die1"); press(app, "#sk-die10");       // a straight, and static 10: a surge
  press(app, "#sk-sig0");
  press(app, "g.hot.tap"); press(app, "#sk-lay");
  assert.equal(kept(app).run.s.phase, "SPIKE");
  assert.ok(q(app, "#sk-die1"), "the pad for a surge");
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  assert.match(text(app), /Jacked out/);
});

test("SK2: a passed check at 3 Buffer puts focus on the one choice left, reopened too", () => {
  const ch = char();
  ch.gear.push({ id: "smart-deck-iii", qty: 1, inUse: true });
  const app = sheet({ ch, die: 9 });
  open(app);
  change(app, "#sk-bonus", "4");
  press(app, "#sk-check");
  assert.equal(q(app, "#sk-cb").disabled, true);
  assert.equal(focus(app), q(app, "#sk-ct"));
  close(app); open(app);
  assert.equal(focus(app), q(app, "#sk-ct"), "reopened with the check unspent");
});

test("SK2: a turn doesn't end itself while the player is leaving, and does after Stay in", async () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0, tier: 1 });
  press(app, "#sk-roll");
  for (const cell of ["0,3", "0,4", "0,3"]) press(app, `[data-cell="${cell}"]`);
  const turn = kept(app).run.s.turn;
  press(app, "#sk-jack");
  await wait(900);
  assert.equal(kept(app).run.s.turn, turn, "held while Leave is showing");
  press(app, "#sk-stay");
  await wait(900);
  assert.equal(kept(app).run.s.turn, turn + 1, "and again once they stay");
});

/* Ghost Sweep with two of three actions spent and the Trace one short: the last move leaves nothing, and ending the turn burns. */
function aboutToBurn() {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0, tier: 1 });
  press(app, "#sk-roll");
  for (const cell of ["0,3", "0,4"]) press(app, `[data-cell="${cell}"]`);
  const e = kept(app);
  e.run.s.trace = e.run.s.maxTrace - 1;
  app.window.localStorage.setItem(KEY, JSON.stringify(e));
  close(app); open(app);
  press(app, `[data-cell="0,3"]`);
  assert.equal(kept(app).run.s.status, "ACTIVE");
  assert.equal(kept(app).run.s.ap, 0);
  return app;
}

test("SK2: a turn that would burn waits for End turn, and reopens still waiting", async () => {
  const app = aboutToBurn();
  const turn = kept(app).run.s.turn;
  const waiting = () => {
    assert.match(text(app), /Nothing left to do\. Ending the turn burns you\./);
    assert.equal(kept(app).run.s.turn, turn);
    assert.equal(kept(app).run.s.status, "ACTIVE");
    assert.notEqual(focus(app), app.doc.body);
    for (const id of ["#sk-back", "#sk-jack", "#sk-a-END"]) assert.ok(q(app, id), id);
  };
  await wait(900); waiting();
  close(app); open(app);
  await wait(900); waiting();
  press(app, "#sk-jack"); press(app, "#sk-stay");
  await wait(900); waiting();
  press(app, "#sk-back");
  assert.equal(kept(app).run.s.ap, 1, "Undo");
  press(app, `[data-cell="0,3"]`);
  press(app, "#sk-a-END");
  assert.match(text(app), /Burned/);
});

test("SK2: a turn that would burn can still be left", () => {
  const app = aboutToBurn();
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  assert.match(text(app), /Jacked out/);
});

test("SK2: a Split-Die move turn with nothing left still ends itself", async () => {
  const app = sheet({ die: [1, 2, 2] });       // an unturned board, then 2 and 2: one move, and +1 Trace
  open(app);
  start(app, { game: "split", board: 0 });
  press(app, "#sk-roll");
  press(app, "#sk-sig0");
  press(app, "g.hot.tap");
  assert.match(text(app), /Nothing left to do\. The turn ends\./);
  const turn = kept(app).run.s.turn;
  await wait(900);
  assert.equal(kept(app).run.s.turn, turn + 1);
});

test("SK2: Run another with Any rolls a new game", () => {
  const app = sheet({ die: [3, 1, 5, 1] });    // Ghost Sweep, then Hunter-Killer
  open(app);
  start(app, { game: "any", board: 0 });
  assert.equal(kept(app).run.s.game, "ghost");
  press(app, "#sk-jack"); press(app, "#sk-a-JACK"); press(app, "#sk-again");
  assert.equal(kept(app).run.s.game, "hound");
});

test("SK2: a tier's button says its number, name and points", () => {
  const app = open(sheet());
  assert.equal(q(app, "#sk-t1").getAttribute("aria-label"), "Tier 1, Novice. 25 points for a win.");
  assert.equal(q(app, "#sk-t5").getAttribute("aria-label"), "Tier 5, Legendary. 1,000 points for a win.");
});

/* ── motion (order SK3) ──
   jsdom has no Element.animate, so it's stubbed: each call is recorded with its element, frames and options. Without the stub
   every test here would pass by doing nothing. The positions are SK3-screens/motion.html's scenes, kept in
   skims-beats.fixture.json: a board one press short of the beat it's named for. */
const BEATS = JSON.parse(readFileSync(join(ROOT, "tests/skims-beats.fixture.json"), "utf8"));
const HARM = "#D36FB3", GOLD = "#F2C94C", VIOLET = "#B47AD0";
const GAMES = ["packet", "ghost", "hound", "split", "circuit"];

function stubAnimate(app) {
  app.window.eval(`(() => { window.__anims = [];
    Element.prototype.animate = function (frames, options) {
      const rec = { el: this, frames, options: { ...options }, onfinish: null };
      rec.effect = { updateTiming: t => Object.assign(rec.options, t) };
      window.__anims.push(rec);
      return rec;
    }; })()`);
}
const calmed = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const anims = app => [...app.window.__anims];
const cls = a => a.el.getAttribute("class") || "";
const has = (a, name) => cls(a).split(" ").includes(name);
const inBeat = a => !!a.el.closest(".beat");
const cellOf = a => { const g = a.el.closest("[data-cell]"); return g && g.dataset.cell; };
const ends = a => a.options.delay + a.options.duration;
const rings = (app, color) => anims(app).filter(a => a.el.tagName === "circle" && has(a, "beat") && (!color || a.el.getAttribute("stroke") === color));
const squares = app => anims(app).filter(a => a.el.tagName === "rect" && has(a, "beat"));
const on = (app, sel) => anims(app).filter(a => a.el.matches(sel));
const centre = (cell, turnBy = 0) => { let [x, y] = cell.split(",").map(Number); for (let i = 0; i < turnBy; i++) [x, y] = [4 - y, x]; return [50 + x * 100, 50 + y * 100]; };
const ringAt = a => [+a.el.getAttribute("cx"), +a.el.getAttribute("cy")];
const slid = (from, to, turnBy = 0) => { const [x, y] = centre(from, turnBy), [X, Y] = centre(to, turnBy); return `translate(${x - X}px,${y - Y}px)`; };

/* A run on the open dialog, one press short of a beat. `patch` changes the fixture's copy first. */
function stage(name, { turnBy = 0, patch = null, die = null } = {}) {
  const sc = plain(BEATS[name]);
  if (patch) patch(sc);
  const app = sheet({ die: die ?? (sc.act.dice ? sc.act.dice.slice() : sc.spike ? sc.spike.slice() : 2) });
  open(app);
  stubAnimate(app);
  app.window.eval(`(() => { const sc = ${JSON.stringify(sc)}, a = sc.act;
    skim.run = { s: sc.s, fate: sc.fate, turnBy: ${turnBy}, trail: sc.trail.slice(), past: [], say: "", tip: "", placing: a.type === "BLOCK",
      pipe: a.type === "PLACE" ? { at: a.at, rot: a.rot } : null }; skim.shown = false; skimDraw(""); })()`);
  app.sc = sc;
  return app;
}
/* The press the scene is waiting for. */
function press1(app) {
  const a = app.sc.act;
  if (a.type === "PLAY") press(app, `#sk-card${a.card}`);
  else if (a.type === "ROLL") press(app, "#sk-roll");
  else if (a.type === "ASSIGN") press(app, `#sk-sig${a.signal}`);
  else if (a.type === "PLACE") press(app, "#sk-lay");
  else if (a.type === "END" || a.type === "SPOOF") press(app, `#sk-a-${a.type}`);
  else press(app, `[data-cell="${a.at}"]`);
  return app;
}
const beat = (name, opts) => press1(stage(name, opts));
/* A whole run, pressed the way a player would: a card, a lay (turned once first), a roll, a pair, a node, End turn. */
function drive(app, after = () => {}) {
  const steps = [];
  for (let i = 0; i < 80; i++) {
    const s = app.window.eval("skim.run && skim.run.s");
    if (!s || s.status !== "ACTIVE") break;
    const hot = () => { const all = [...app.$$("#modal .hot.tap")]; return all[(i * 7) % all.length]; };
    let el = q(app, "[data-card]:not([disabled])");
    if (!el && s.phase === "PLACE") {
      if (!app.window.eval("!!skim.run.pipe")) { const k = hot().dataset.cell; clickIn(app, hot()); after(); clickIn(app, q(app, `[data-cell="${k}"]`)); steps.push("turn"); after(); }
      el = q(app, "#sk-lay:not([disabled])");
    }
    el = el || q(app, "#sk-roll") || q(app, "#sk-sig0") || (i % 3 ? hot() : null) || q(app, "#sk-a-END") || hot();
    if (!el) break;
    steps.push(el.id || el.getAttribute("data-cell"));
    clickIn(app, el);
    after();
  }
  return steps;
}
/* The same dice for two runs of the same game. */
const seed = (app, n) => app.window.eval(`(() => { let n = ${n}; rollD = sides => { n = (n * 75 + 74) % 65537; return n % sides + 1; }; })()`);

test("SK3 1: a move slides your mark from where it was", () => {
  for (const [turnBy, from] of [[0, "translate(-100px,0px)"], [1, "translate(0px,-100px)"], [2, "translate(100px,0px)"], [3, "translate(0px,100px)"]]) {
    const app = beat("winG", { turnBy, patch: sc => { Object.assign(sc.s, { at: "0,4", walls: [], scanners: [] }); sc.act = { type: "MOVE", at: "1,4" }; sc.trail = ["0,4"]; } });
    const copies = anims(app).filter(a => has(a, "you") && inBeat(a));
    assert.equal(copies.length, 1, `board turned ${turnBy}`);
    assert.equal(copies[0].frames[0].transform, from);
    assert.equal(copies[0].options.duration, 200);
    const real = anims(app).find(a => has(a, "you") && !inBeat(a));
    assert.deepEqual([...real.frames].map(f => f.opacity), [0, 0]);
    assert.equal(real.options.duration, 200, "hidden as long as the copy slides");
    const lit = on(app, ".route");
    assert.equal(lit.length, 2, "both lines of your route light behind you");
    for (const a of lit) { assert.equal(a.options.duration, 200); assert.equal(a.frames[0].strokeDashoffset, 100); assert.equal(a.frames[1].strokeDashoffset, 0); }
    const after = [];
    for (let el = copies[0].el.parentNode.nextElementSibling; el; el = el.nextElementSibling) after.push(el);
    assert.deepEqual(after.filter(el => !(el.tagName === "circle" && el.classList.contains("beat"))), [], "the copy is last in the svg but for rings");
    assert.equal(copies[0].el.parentNode.getAttribute("aria-hidden"), "true");
    assert.equal(copies[0].el.parentNode.getAttribute("pointer-events"), "none");
    assert.deepEqual(app.errors, []);
  }
});

/* Hunter-Killer's turn end, with one killer at (0,0) heading east along an empty top row. */
const killer = (speed, at, turnBy = 0) => {
  const app = stage("hound", { turnBy, patch: sc => { Object.assign(sc.s, { tier: 1, walls: [], blocks: {}, hounds: [{ x: 0, y: 0, dir: 1, turn: 1 }], at, trace: 0, maxTrace: 5 }); sc.trail = [at]; } });
  app.window.eval(`SHADOWS_DATA.resources.crank.skims.rules.hound.speed[0] = ${speed}`);
  return press1(app);
};
test("SK3 2: a hunter-killer runs the nodes it crosses", () => {
  for (const [speed, frames, ms] of [[3, 4, 240], [9, 10, 400]]) {
    const run = anims(killer(speed, "0,4")).find(a => has(a, "d0") && inBeat(a));
    assert.equal(run.frames.length, frames, `speed ${speed}`);
    assert.equal(run.options.duration, ms);
    assert.equal(run.options.easing, "linear");
  }
  /* and along the path, not straight to the end of it, at every turn of the board */
  for (const turnBy of [0, 1, 2, 3]) {
    const app = killer(9, "0,4", turnBy);
    const run = anims(app).find(a => has(a, "d0") && inBeat(a));
    const path = [...app.window.eval(`["0,0", ...Skims.houndPath({ ...skim.run.s, hounds: [] }, { x: 0, y: 0, dir: 1, turn: 1 }).path]`)];
    assert.ok(new Set(path.map(k => k[2])).size > 1, "it turned a corner");
    assert.deepEqual([...run.frames].map(f => f.transform), path.map(k => slid(k, path[path.length - 1], turnBy)), `board turned ${turnBy}`);
  }
});

test("SK3 3: the hit lands as it crosses you", () => {
  const app = killer(4, "2,0");                     // the 2nd of the 4 nodes it crosses
  const ring = rings(app, HARM);
  assert.equal(ring.length, 1);
  assert.equal(ring[0].options.delay, 160);
  assert.equal(ring[0].options.fill, "none", "a flash waits as the page stands");
  assert.equal(ring[0].frames[0].stroke, "#fff", "white first, to show on a magenta grid");
  assert.deepEqual(ringAt(ring[0]), centre("2,0"));
});

/* Split-Die with one Daemon next to you and a 9 to hurt: it reaches you, +2 Trace. */
const hunted = trace => beat("daemon", { patch: sc => { Object.assign(sc.s, { tier: 1, walls: [], at: "0,4", hunters: ["1,4"], dice: [1, 9], trace, maxTrace: 3 }); sc.trail = ["0,4"]; } });
const segments = app => { const cells = [...app.$$("#modal .sk-meter i")]; return anims(app).filter(a => cells.includes(a.el)).map(a => [cells.indexOf(a.el) + 1, a.options.delay, a.options.fill]); };
test("SK3 4: Trace flashes only what it gained", () => {
  const app = hunted(1);
  const got = segments(app);
  assert.deepEqual(got.map(g => g[0]), [2, 3]);
  assert.equal(got[1][1] - got[0][1], 60);
  assert.deepEqual(got.map(g => g[2]), ["none", "none"], "a flash never waits hidden or white");
  assert.equal(got[0][1], rings(app, HARM)[0].options.delay, "as the harm lands");
  assert.deepEqual(segments(hunted(2)).map(g => g[0]), [3], "past the top of the meter, only what's left of it");
});

/* Circuit Breach on an emptied board, with the cable laid by the press. */
const circuit = ({ pipes, relays = [], piece = "Straight", at = "1,4", rot = 1, stat = 1, trace = 0, caches = [], die = null }) =>
  stage("cable", { die, patch: sc => {
    Object.assign(sc.s, { tier: 1, walls: [], relays, caches, pipes: pipes.map(([k, type, r]) => ({ k, type, rot: r })), piece, stat, trace, maxTrace: 5 });
    sc.s.powered = [...loadSkims().Skims.power(sc.s)];
    sc.act = { type: "PLACE", at, rot };
  } });
const fades = app => anims(app).filter(a => has(a, "live")).map(a => [cellOf(a), a.options.delay]);
const seats = app => anims(app).filter(a => has(a, "pipe") && a.frames[0].transform === "scale(1.25)");
test("SK3 3b: a killer that starts on you hits as it comes back, not at once", () => {
  const app = killer(16, "0,0");                    // round the edge of the board and home, the 16th of 16 nodes
  assert.deepEqual(rings(app, HARM).map(a => a.options.delay), [400]);
});

test("SK3 3c: a turn that ends itself plays the same beat as one you end", async () => {
  const app = beat("move", { patch: sc => Object.assign(sc.s, { ap: 1, buffer: 0 }) });
  const turn = app.window.eval("skim.run.s.turn");
  assert.equal(on(app, ".turns").length, 0, "the move swings nothing");
  await wait(900);
  assert.equal(app.window.eval("skim.run.s.turn"), turn + 1, "the turn ended itself");
  const swung = on(app, ".turns");
  assert.equal(swung.length, app.$$("#modal .turns").length);
  assert.ok(swung.length >= 2 && segments(app).length >= 1, "the scanners swing and the Trace flashes");
});

test("SK3 5: the current runs from the way in", () => {
  const app = press1(circuit({ relays: ["2,4"], pipes: [["3,4", "Straight", 1], ["4,4", "Straight", 1]] }));
  assert.deepEqual(fades(app), [["1,4", 140], ["2,4", 220], ["3,4", 300], ["4,4", 380]]);
  for (const a of on(app, ".live")) assert.equal(a.frames[0].opacity, 0, "each starts gray");
  assert.deepEqual(seats(app).map(a => [cellOf(a), a.options.duration]), [["1,4", 140]], "and the cable laid seats");
  const branch = press1(circuit({ piece: "Cross", rot: 0, relays: ["2,4"], pipes: [["1,3", "Straight", 0]] }));
  const at = Object.fromEntries(fades(branch));
  assert.ok(at["2,4"] !== undefined, "the branch east lit");
  assert.equal(at["2,4"], at["1,3"], "two branches the same number of steps along start together");
  /* a cache the current reaches rings as it gets there */
  const cache = press1(circuit({ relays: ["2,4"], pipes: [["3,4", "Straight", 1]], caches: ["3,4"] }));
  assert.deepEqual(rings(cache, VIOLET).map(a => [a.options.delay, ...ringAt(a)]), [[300, ...centre("3,4")]]);
});

test("SK3 6: a surge and its cable are one beat", () => {
  const app = circuit({ pipes: [], stat: 8, die: [1, 1] });
  app.window.eval(`(() => { window.__plays = []; const p = SkimMotion.play; SkimMotion.play = (box, o) => { window.__plays.push(o); p(box, o); }; })()`);
  press1(app);
  const plays = app.window.__plays;
  assert.equal(plays.length, 1);
  assert.equal(plays[0].a.phase, "PLACE", "the run before the lay");
  assert.equal(plays[0].b.phase, "ROLL", "and after the surge");
  const codes = [...plays[0].events].map(e => e.code);
  assert.ok(codes.includes("surge") && codes.includes("spike"), codes.join(" "));
  /* the cable first, then the surge's firewall */
  assert.equal(on(app, ".wall")[0].options.delay, Math.max(...on(app, ".live").map(ends)));
  assert.equal(seats(app).length, 1, "and the cable it laid still seats");
});

/* The path the current took to the core, from the rules' own list: every node's depth, then back from the core. */
const wayTo = app => [...app.window.eval(`(() => {
  const s = skim.run.s, S_ = Skims;
  const open = k => k === S_.IN || s.relays.includes(k) ? [0, 1, 2, 3] : S_.ports(s.pipes.find(p => p.k === k));
  const feeds = (j, k) => { const [x, y] = S_.xy(k), d = S_.DIRS.findIndex(([a, b]) => S_.key(x - a, y - b) === j); return d >= 0 && open(j).includes(d) && (k === S_.VAULT || open(k).includes((d + 2) % 4)); };
  const depth = { [S_.IN]: 0 };
  for (const k of s.powered) if (k !== S_.IN) depth[k] = depth[s.powered.find(j => depth[j] !== undefined && j !== S_.VAULT && feeds(j, k))] + 1;
  const out = [];
  for (let k = S_.VAULT; k !== S_.IN;) { k = s.powered.find(j => depth[j] === depth[k] - 1 && feeds(j, k)); if (k !== S_.IN) out.unshift(k); }
  return out;
})()`)];

test("SK3 7: a win lights the run you made", () => {
  for (const name of ["winP", "winG", "winH", "winS", "winC", "winL"]) {
    const app = beat(name);
    assert.equal(app.window.eval("skim.run.s.status"), "WIN", name);
    const halo = app.$("#modal .halo"), core = app.$("#modal .core");
    assert.ok(halo && core, `${name} has a core ring to land`);
    const ring = anims(app).find(a => a.el === halo), swell = anims(app).find(a => a.el === core);
    assert.equal(ring.options.delay, swell.options.delay, name);
    assert.equal(ring.options.duration, 360, name);
    const gold = anims(app).find(a => has(a, "sk-big"));
    assert.equal(gold.options.delay, ring.options.delay, `${name}: points go gold with the core`);
    assert.equal(gold.options.fill, "none");
    assert.deepEqual(app.errors, [], name);
    if (name === "winC" || name === "winL") continue;
    assert.equal(ring.options.delay, 480, name);
    const route = on(app, ".route").filter(a => a.options.duration === 600);
    assert.equal(route.length, 2, `${name}: both lines of the route light from the way in`);
    for (const a of route) { assert.equal(a.frames[1].strokeDashoffset, 0); assert.ok(a.frames[0].strokeDashoffset > 0, "starting dark"); }
  }
});

test("SK3 7: Circuit Breach's win starts dark and lights from IN, short and longest", () => {
  for (const [name, atLeast] of [["winC", 3], ["winL", 18]]) {
    const app = beat(name), way = wayTo(app);
    assert.ok(way.length >= atLeast, `${name}: ${way.length} cables on the path`);
    const light = cell => { const a = anims(app).filter(x => has(x, "live") && cellOf(x) === cell); assert.equal(a.length, 1, `${cell} is lit once`); return a[0]; };
    const starts = way.map(cell => { const a = light(cell); return Math.round(a.frames[3].offset * ends(a)); });
    assert.equal(starts[0], 180);
    for (const cell of way) {
      const a = light(cell), t = starts[0] / ends(a), i = [...a.frames].findIndex(f => f.offset >= t - 1e-9);
      assert.deepEqual([a.frames[i - 1].opacity, a.frames[i].opacity], [0, 0], `${cell} is dark when the first one starts to light`);
      assert.equal(a.frames[a.frames.length - 1].opacity, 1);
    }
    const gaps = starts.slice(1).map((v, i) => v - starts[i]);
    assert.ok(gaps.every(g => g > 0 && Math.abs(g - gaps[0]) <= 1), `in order from the way in, evenly: ${starts}`);
    const core = anims(app).find(a => has(a, "core")), lastEnd = Math.max(...way.map(c => ends(light(c))));
    assert.equal(core.options.delay, 620, "the same time whatever its length");
    assert.ok(core.options.delay >= lastEnd - 1, `the last cable ends at ${lastEnd}`);
    assert.equal(Math.max(...anims(app).map(ends)), 980);
    /* live cable off the path waits dark until the core rings */
    const off = [...app.$$("#modal [data-cell]")].filter(g => g.querySelector(".live") && !way.includes(g.dataset.cell)).map(g => g.dataset.cell);
    for (const cell of off) { const a = light(cell); assert.equal(Math.round(a.frames[3].offset * ends(a)), 620, `${cell} lights with the core`); }
    if (name === "winC") assert.ok(off.length, "a branch off the path was there to check");
  }
});

test("SK3 7: the last cable lights in its turn like the rest, once", () => {
  const app = beat("winC");
  const mine = anims(app).filter(a => has(a, "live") && cellOf(a) === BEATS.winC.act.at);
  assert.equal(mine.length, 1);
  assert.equal(mine[0].frames[0].opacity, 0, "it was never live");
});

/* The flood's first square, the one that starts soonest, is over where the hit was. Returns when it starts. */
function burn(app, x, y) {
  assert.equal(app.window.eval("skim.run.s.status"), "BURNOUT");
  const all = squares(app);
  assert.ok(all.length >= 6, `${all.length} squares`);
  const first = all.reduce((m, a) => (a.options.delay < m.options.delay ? a : m));
  const n = k => +first.el.getAttribute(k);
  assert.ok(x >= n("x") && x < n("x") + n("width") && y >= n("y") && y < n("y") + n("height"), `the first square (${n("x")},${n("y")}) is over (${x},${y})`);
  const order = [...app.$("#modal svg.room").children];
  assert.ok(Math.max(...all.map(a => order.indexOf(a.el))) < Math.min(...rings(app).map(a => order.indexOf(a.el)), Infinity), "rings are above the squares");
  const flood = anims(app).find(a => has(a, "flood"));
  assert.equal(flood.options.delay, first.options.delay, "the flood starts with the first square, not before");
  assert.deepEqual([...flood.frames].map(f => f.opacity), [0, .62]);
  assert.ok(Math.max(...anims(app).map(ends)) < 1000);
  return first.options.delay;
}
test("SK3 7b: a burn starts where it went wrong", () => {
  const split = hunted(2);
  assert.equal(burn(split, ...centre("0,4")), rings(split, HARM)[0].options.delay + 120);
  const circ = press1(circuit({ pipes: [], stat: 4, trace: 4 }));
  assert.equal(burn(circ, ...centre("1,4")), Math.max(...on(circ, ".live").map(ends)) + 120, "after the current");
  const lost = beat("burnP");
  assert.equal(burn(lost, 104 + BEATS.burnP.s.next * 62, 116), 240);
  const shorted = BEATS.burnC.spike.map(d => Math.ceil(d / 2) - 1).join(",");
  const sh = beat("burnC");
  burn(sh, ...centre(shorted));
  assert.deepEqual(rings(sh, HARM).map(ringAt), [centre(shorted)], "the harm ring on the cable that shorted");
});

test("SK3 14: feedback rings on the cable that shorted, after the current", () => {
  const app = press1(circuit({ pipes: [], stat: 8, die: [1, 9] }));   // (0,4) is the way in, always live
  const ring = rings(app, HARM);
  assert.deepEqual(ring.map(ringAt), [centre("0,4")]);
  assert.equal(ring[0].options.delay, Math.max(...on(app, ".live").map(ends)));
  assert.equal(segments(app)[0][1], ring[0].options.delay);
});

test("SK3 r2: Start opens the board out from the way in, or from the left in Packet War", () => {
  const app = sheet({ die: 3 });
  open(app);
  stubAnimate(app);
  start(app, { game: "ghost", board: 0 });
  let room = anims(app).filter(a => has(a, "room"));
  assert.equal(room.length, 1);
  assert.equal(room[0].options.duration, 420);
  const [x, y] = centre("0,4", kept(app).run.turnBy);
  assert.equal(room[0].frames[0].clipPath, `circle(8% at ${x / 5}% ${y / 5}%)`);
  press(app, "#sk-jack"); press(app, "#sk-a-JACK");
  app.window.__anims.length = 0;
  app.window.eval("skim.opts.game = 'packet'");
  press(app, "#sk-again");                           // Run another, another game
  room = anims(app).filter(a => has(a, "room"));
  assert.deepEqual([...room[0].frames].map(f => f.clipPath), ["inset(0 100% 0 0)", "inset(0 0 0 0)"]);
});

test("SK3 r3: a roll's die drops into the message, then the nodes it opens light", () => {
  const app = beat("rollG");
  const die = q(app, "#sk-say .die");
  assert.ok(die, "the die is in the message");
  assert.match(die.textContent, /9/);
  const drop = anims(app).find(a => a.el === die);
  assert.equal(drop.options.duration, 240);
  assert.equal(drop.frames[0].opacity, 0);
  const lit = on(app, ".ring");
  assert.equal(lit.length, app.$$("#modal .ring").length);
  assert.ok(lit.length && lit.every(a => a.options.delay === 120 && a.options.duration === 180));
  clickIn(app, q(app, ".hot.tap"));
  assert.equal(q(app, "#sk-say .die"), null, "until the next action");
  const back = beat("rollG");
  clickIn(back, q(back, ".hot.tap"));
  press(back, "#sk-back");
  assert.equal(q(back, "#sk-say .die"), null, "Undo clears it");
});

test("SK3 r3b: your own dice show the die too, and it isn't kept", () => {
  const app = sheet({ die: 4 });
  open(app);
  stubAnimate(app);
  start(app, { game: "ghost", board: 0, own: true });
  press(app, "#sk-roll");
  press(app, "#sk-die7");
  assert.match(q(app, "#sk-say .die").textContent, /7/);
  assert.ok(anims(app).some(a => has(a, "die")));
  close(app); open(app);
  assert.equal(q(app, "#sk-say .die"), null);
});

test("SK3 r4: a roll of two drops into its buttons, each pair's second behind", () => {
  const app = beat("rollS");
  const drops = on(app, ".sk-split .die");
  assert.deepEqual(drops.map(a => a.options.delay), [0, 50, 0, 50]);
  assert.ok(drops.every(a => a.options.duration === 240 && a.frames[0].opacity === 0));
});

test("SK3 r6: a key and a cache ring as you arrive, and their count jumps", () => {
  for (const [name, color, label] of [["key", GOLD, "keys"], ["cache", VIOLET, "caches"]]) {
    const app = beat(name);
    assert.deepEqual(rings(app, color).map(a => [a.options.delay, a.options.duration]), [[140, 380]], name);
    const jumped = anims(app).find(a => has(a, "ico") && a.el.closest(`.sk-got[aria-label$="${label}"]`));
    assert.deepEqual([jumped.options.delay, jumped.options.duration], [140, 300], name);
  }
});

test("SK3 r7: into a scan grid, the ring and then the Trace", () => {
  const app = beat("crossed");
  assert.deepEqual(rings(app, HARM).map(a => a.options.delay), [140]);
  assert.equal(segments(app)[0][1], 140);
});

test("SK3 r8: Ghost Sweep's turn swings every scanner and its grid a quarter turn", () => {
  const app = beat("turn");
  const turns = on(app, ".turns");
  assert.equal(turns.length, app.$$("#modal .turns").length);
  assert.ok(turns.length >= 2 && turns.every(a => a.frames[0].transform === "rotate(-90deg)" && a.options.duration === 280));
  const seen = beat("seen");
  assert.equal(rings(seen, HARM)[0].options.delay, 280, "what caught you comes after");
  assert.equal(segments(seen)[0][1], 280);
});

test("SK3 r10: the Daemons run their dotted path", () => {
  const app = beat("daemon");
  const run = anims(app).filter(a => inBeat(a) && /\bh\d/.test(cls(a)));
  const paths = plain(app.window.eval(`(() => { const s = ${JSON.stringify(BEATS.daemon.s)}; return s.hunters.map(h => [h, ...Skims.huntPath(s, h)]); })()`));
  assert.equal(run.length, paths.filter(p => p.length > 1).length);
  run.forEach((r, i) => assert.deepEqual([...r.frames].map(f => f.transform), paths[i].map(k => slid(k, paths[i][paths[i].length - 1]))));
});

test("SK3 r10b: a Daemon's hit waits only for the Daemons that reach you", () => {
  /* T5, you at 0,3: the Daemon at 0,2 is one node off, the one at 4,0 runs further and stops short */
  const app = beat("daemon", { patch: sc => { Object.assign(sc.s, { tier: 5, at: "0,3", walls: [], hunters: ["0,2", "4,0"] }); sc.trail = ["0,3"]; } });
  const ms = anims(app).filter(a => inBeat(a) && /\bh\d/.test(cls(a))).map(a => a.options.duration);
  assert.equal(ms[0], 80);
  assert.ok(ms[1] > 80, "the other runs longer");
  assert.deepEqual(rings(app, HARM).map(a => a.options.delay), [80]);
});

test("SK3 r11: a firewall or a block drops into place", () => {
  assert.deepEqual(on(beat("block"), ".wall").map(a => [cellOf(a), a.options.duration, a.frames[0].opacity]), [["4,4", 220, 0]]);
  const spike = on(beat("lands"), ".wall");
  assert.equal(spike.length, 1);
  assert.equal(spike[0].frames[0].transform, "scale(1.3)");
});

test("SK3 r12: Scramble and Erase ring their node in gold", () => {
  assert.deepEqual(rings(beat("erase"), GOLD).map(ringAt), [centre(BEATS.erase.act.at)]);
  const scram = blind => beat("key", { patch: sc => { Object.assign(sc.s, { at: "0,3", ap: 3 }); sc.s.scanners[0].blind = blind; sc.act = { type: "SCRAMBLE", at: "0,2" }; sc.trail = ["0,3"]; } });
  assert.deepEqual(rings(scram(0), GOLD).map(ringAt), [centre("0,2")]);
  assert.equal(rings(scram(2), GOLD).length, 0, "already blind: no ring");
});

test("SK3 r13: turning a cable turns it on the board and in the message", () => {
  const app = stage("cable", { patch: sc => { sc.s.piece = "Straight"; sc.act = { type: "PLACE", at: "2,4", rot: 0 }; } });
  app.window.__anims.length = 0;
  press(app, "#sk-turn");
  const turned = anims(app);
  assert.ok(turned.some(a => has(a, "draft")), "on the board");
  assert.ok(turned.some(a => a.el.closest(".sk-say .ico")), "and in the message");
  assert.ok(turned.every(a => a.frames[0].transform === "rotate(-90deg)" && a.options.duration === 140));
  app.window.__anims.length = 0;
  press(app, '[data-cell="2,4"]');
  assert.ok(anims(app).some(a => has(a, "draft")), "a second tap on the node turns it too");
  app.window.__anims.length = 0;
  press(app, '[data-cell="2,3"]');
  assert.equal(anims(app).length, 0, "placing it is still");
});

test("SK3 r16: a cleared Trace takes the green line", () => {
  const app = beat("clear");
  const bar = q(app, ".sk-meter div");
  const line = anims(app).find(a => a.el === bar);
  assert.equal(line.options.duration, 350);
  assert.match(line.frames[0].boxShadow, /#71C388/);
});

test("SK3 r17: a Packet War play moves you up, marks the Cipher and shows the next", () => {
  const app = beat("beat");
  assert.equal(anims(app).find(a => has(a, "you") && inBeat(a)).frames[0].transform, "translate(-62px,0px)");
  assert.deepEqual(on(app, ".gone").map(a => [a.options.delay, a.options.duration]), [[120, 220]]);
  assert.equal(on(app, ".shut").length, 1);
  assert.equal(rings(app, HARM).length, 0, "a packet that cracks isn't harm");
  const lost = beat("lost");
  assert.equal(rings(lost, HARM)[0].options.delay, 120);
  assert.equal(segments(lost)[0][1], 120);
});

test("SK3 8: still under reduced motion", () => {
  for (const [i, game] of GAMES.entries()) {
    const app = sheet();
    calmed(app);
    open(app);
    stubAnimate(app);
    seed(app, 7 + i);
    start(app, { game, board: 0, tier: 3 });
    const steps = drive(app);
    assert.ok(steps.length >= 2, `${game}: ${steps.length} presses`);
    if (game === "circuit") assert.ok(steps.includes("turn"), "a turned cable was in it");
    assert.equal(anims(app).length, 0, game);
  }
});

test("SK3 9: motion changes nothing", () => {
  const snap = app => {
    const view = q(app, "#sk-view").cloneNode(true);
    view.querySelectorAll(".beat").forEach(el => el.remove());
    return JSON.stringify([app.window.eval("skim.run && skim.run.s"), view.innerHTML, q(app, "#sk-live").textContent, focus(app).id]);
  };
  const play = (game, n, motion) => {
    const app = sheet();
    if (!motion) calmed(app);
    open(app);
    stubAnimate(app);
    seed(app, n);
    start(app, { game, board: 0, tier: 2 });
    const log = [snap(app)];
    drive(app, () => log.push(snap(app)));
    return { app, log };
  };
  for (const [i, game] of GAMES.entries()) for (const n of [3 + i, 401 + i, 977 + i]) {
    const moving = play(game, n, true), still = play(game, n, false);
    assert.equal(moving.log.length, still.log.length, `${game} ${n}`);
    moving.log.forEach((s, j) => assert.equal(s, still.log[j], `${game} ${n}, press ${j}`));
    assert.ok(anims(moving.app).length > 0, `${game} ${n}: motion played`);
    assert.equal(anims(still.app).length, 0, `${game} ${n}: and the other was still`);
    assert.deepEqual(moving.app.errors, []);
  }
});

test("SK3 10: a beat that throws doesn't stop the run", async () => {
  const app = sheet({ die: 9 });
  open(app);
  start(app, { game: "ghost", board: 0, tier: 1 });
  app.window.eval(`SkimMotion.play = () => { throw new Error("boom"); }; SkimMotion.open = () => { throw new Error("boom"); }`);
  press(app, "#sk-roll");
  for (const cell of ["0,3", "0,4", "0,3"]) press(app, `[data-cell="${cell}"]`);
  const turn = kept(app).run.s.turn;
  await wait(900);
  assert.equal(kept(app).run.s.turn, turn + 1, "the turn still ended itself");
  press(app, "#sk-roll");
  assert.equal(kept(app).run.s.phase, "ACT", "and the next press works");
  assert.ok(app.errors.some(e => /boom/.test(e)), "logged");
  press(app, "#sk-jack"); press(app, "#sk-a-JACK"); press(app, "#sk-again");
  assert.ok(q(app, "#sk-roll"), "and a new run starts");
});

test("SK3 11: nothing plays on opening, Undo, reopening, reload, Jack out or a tap that does nothing", () => {
  const app = sheet({ die: 9 });
  popout(app);
  stubAnimate(app);
  app.click("#vpop [data-skims]");
  assert.equal(anims(app).length, 0, "opening the dialog adds nothing to the app's own entrance");
  press(app, "#sk-t2"); press(app, "#sk-g-ghost"); change(app, "#sk-board", "0");
  assert.equal(anims(app).length, 0, "the setup is still");
  press(app, "#sk-begin");
  press(app, "#sk-roll");
  clickIn(app, q(app, ".hot.tap"));
  const quiet = (why, fn) => { const n = anims(app).length; fn(); assert.equal(anims(app).length, n, why); };
  quiet("Undo", () => press(app, "#sk-back"));
  quiet("a tap that does nothing", () => { const dead = q(app, '.hot[aria-disabled="true"]'); assert.ok(dead); clickIn(app, dead); });
  quiet("reopening", () => { close(app); open(app); });
  quiet("Jack out and Stay", () => { press(app, "#sk-jack"); press(app, "#sk-stay"); press(app, "#sk-jack"); press(app, "#sk-a-JACK"); });
  quiet("Change the setup", () => press(app, "#sk-setup"));
  press(app, "#sk-begin"); press(app, "#sk-roll");
  const reload = (from, more = () => {}) => {
    const next = sheet({ storage: { [KEY]: from.window.localStorage.getItem(KEY) }, ch: stateChar(from) });
    popout(next);
    stubAnimate(next);
    more(next);
    next.click("#vpop [data-skims]");
    assert.equal(anims(next).length, 0, "a reload plays nothing");
    return next;
  };
  reload(app);
  /* a run kept in the middle of a surge rolls it as it comes back, and still plays nothing */
  const surging = stage("surge");
  surging.window.eval(`(() => { const r = skim.run; r.s = Skims.step(r.s, { type: "PLACE", ...r.pipe }).state; r.pipe = null; skimSave(); })()`);
  assert.equal(kept(surging).run.s.phase, "SPIKE");
  const back = reload(surging, next => stubDie(next, [1, 1]));
  assert.equal(kept(back).run.s.phase, "ROLL", "the surge was rolled");
});

test("SK3 13: no beat reaches a second", () => {
  const all = [];
  for (const name of Object.keys(BEATS)) {
    const app = beat(name);
    all.push(...anims(app).map(a => [name, ends(a)]));
    assert.deepEqual(app.errors, [], name);
  }
  /* the winning cable also lights a cache off the path, through the relay at 3,1: its ring starts late */
  const late = press1(circuit({ piece: "Cross", rot: 0, at: "4,1", relays: ["3,1"], caches: ["3,0"],
    pipes: [["1,4", "Straight", 1], ["2,4", "Straight", 1], ["3,4", "Straight", 1], ["4,4", "Cross", 0], ["4,3", "Straight", 0], ["4,2", "Straight", 0], ["3,0", "Straight", 0]] }));
  assert.equal(late.window.eval("skim.run.s.status"), "WIN");
  assert.deepEqual(rings(late, VIOLET).map(ringAt), [centre("3,0")]);
  all.push(...anims(late).map(a => ["a cache off the path", ends(a)]));
  for (const [i, game] of GAMES.entries()) for (const n of [5 + i, 640 + i]) {
    const app = sheet();
    open(app);
    stubAnimate(app);
    seed(app, n);
    start(app, { game, board: 4, tier: 5 });
    drive(app);
    all.push(...anims(app).map(a => [`${game} ${n}`, ends(a)]));
  }
  assert.ok(all.length > 500, `${all.length} animations`);
  assert.deepEqual(all.filter(([, ms]) => !(ms < 1000)), []);
});
