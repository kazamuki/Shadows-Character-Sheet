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

test("SK2 17: still", () => {
  const src = ["src/ui/skims.js", "src/ui/skims-art.js", "src/ui/skims-words.js"].map(f => readFileSync(join(ROOT, f), "utf8")).join("\n");
  assert.doesNotMatch(src, /\.animate\(|requestAnimationFrame|\banimation\s*:|\btransition\s*:/);
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const mine = [...css.matchAll(/([^{}]*(?:modal-skims|\.sk-)[^{}]*)\{([^{}]*)\}/g)];
  assert.ok(mine.length > 20, "the skims' styles are there to check");
  assert.deepEqual(mine.filter(m => /(^|[;\s])(animation|transition)(-[\w-]+)?\s*:\s*(?!none)/.test(m[2])).map(m => m[1].trim()), []);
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
