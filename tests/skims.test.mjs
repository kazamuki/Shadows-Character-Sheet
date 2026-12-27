/**
 * The skims' rules (src/engine/skims.js, work order SK1): the worked examples, then a seeded random player over every
 * game, tier and board. Objects from loadSkims() belong to another realm, so they are compared as JSON.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadSkims } from "./harness.mjs";
import { buildHtml, ROOT } from "../tools/build.mjs";

const { Skims: S } = loadSkims();
const plain = v => JSON.parse(JSON.stringify(v));
const same = (a, b, msg) => assert.deepEqual(plain(a), plain(b), msg);
const codes = r => [...r.events].map(e => e.code);
const GRID = ["ghost", "hound", "split", "circuit"];

/* Plays the actions in turn, and fails on one that's refused. */
function play(run, ...actions) {
  let events = [];
  for (const a of actions) {
    const r = S.step(run, a);
    assert.notEqual(r.state, run, `refused: ${JSON.stringify(a)}`);
    run = r.state; events = events.concat(codes(r));
  }
  return { state: run, events };
}
const refused = (run, a) => {
  const r = S.step(run, a);
  assert.equal(r.state, run, `accepted: ${JSON.stringify(a)}`);
  assert.equal(r.events.length, 0);
};

// ── The worked examples ──

test("SK1 1: a run starts from the data", () => {
  const s = S.start({ game: "ghost", tier: 3, board: 0, buffer: 1 });
  assert.equal(s.maxTrace, 4);
  assert.equal(s.scanners.length, 3);
  same(s.keys, ["2,2"]);
  same(s.walls, ["1,2", "3,2", "2,0", "2,4"]);
  assert.equal(s.at, "0,4");
  assert.equal(s.phase, "ROLL");
});

test("SK1 2: Packet War, a clean win", () => {
  let s = S.start({ game: "packet", tier: 1, board: 0, hand: [9, 8, 7, 6, 5, 4] });
  for (let i = 0; i < 5; i++) s = play(s, { type: "PLAY", card: 0 }).state;
  assert.equal(s.status, "WIN");
  assert.equal(s.points, 25);
  assert.equal(s.trace, 0);
});

test("SK1 3: Packet War, a 1 cracks an 8 or more and a lost lock goes", () => {
  let s = S.start({ game: "packet", tier: 5, board: 0, hand: [1, 2, 2, 2, 3, 3] });
  let r = play(s, { type: "PLAY", card: 1 });          // a 2 against 7
  assert.equal(r.state.trace, 1);
  r = play(r.state, { type: "PLAY", card: 0 });        // the 1 against 8
  assert.ok(r.events.includes("beat"));
  assert.equal(r.state.trace, 1);
  r = play(r.state, { type: "PLAY", card: 0 });        // a 2 against 9
  assert.equal(r.state.status, "BURNOUT");
  assert.equal(r.state.points, 0);
});

test("SK1 4: Packet War, Buffer and the 5", () => {
  const s = S.start({ game: "packet", tier: 1, board: 3, buffer: 1, hand: [1, 1, 2, 4, 5, 5] });
  let r = play(s, { type: "PLAY", card: 0 });          // a 1 against 3
  assert.equal(r.state.trace, 1);
  r = play(r.state, { type: "BOOST" }, { type: "PLAY", card: 1 });   // the 2, boosted, against 5
  assert.ok(r.events.includes("beat"));
  r = play(r.state, { type: "PLAY", card: 2 });        // a 5 against 3
  assert.ok(r.events.includes("scrub"));
  assert.equal(r.state.trace, 0);
  assert.equal(r.state.buffer, 0);
});

test("SK1 5: Ghost Sweep, dice come with the roll", () => {
  const s = S.start({ game: "ghost", tier: 1, board: 0 });
  refused(s, { type: "ROLL" });
  refused(s, { type: "ROLL", dice: [11] });
  let r = play(s, { type: "ROLL", dice: [4] });
  assert.equal(r.state.ap, 2);
  r = play(r.state, { type: "MOVE", at: "0,3" });
  assert.ok(r.events.includes("cache"));
  assert.equal(r.state.held, 1);
  refused(r.state, { type: "MOVE", at: "2,2" });
  r = play(r.state, { type: "CLOAK" }, { type: "END" });
  assert.ok(r.events.includes("unseen"));
  assert.equal(r.state.trace, 1);
  assert.equal(r.state.turn, 2);
});

test("SK1 6: Hunter-Killer, a block turns it", () => {
  let s = play(S.start({ game: "hound", tier: 1, board: 0 }), { type: "ROLL", dice: [8] }).state;
  refused(s, { type: "BLOCK", at: "4,0" });
  s = play(s, { type: "BLOCK", at: "3,0" }, { type: "END" }).state;
  assert.equal(`${s.hounds[0].x},${s.hounds[0].y}`, "4,2");
  assert.equal(s.hounds[0].dir, 2);
  assert.equal(s.blocks["3,0"], 1);
  assert.equal(s.trace, 1);
});

test("SK1 7: Split-Die, each die does its half", () => {
  const s = S.start({ game: "split", tier: 1, board: 0 });
  const a = play(s, { type: "ROLL", dice: [10, 3] }, { type: "ASSIGN", signal: 0 }).state;
  assert.equal(a.moves, 2);
  assert.equal(a.slip, true);
  assert.equal(a.trace, 1);
  const b = play(s, { type: "ROLL", dice: [9, 7] }, { type: "ASSIGN", signal: 0 }).state;
  assert.ok([...b.walls].includes("3,3"));
});

test("SK1 8: Circuit Breach, a surge on live cable", () => {
  const s = S.start({ game: "circuit", tier: 4, board: 0 });
  let r = play(s, { type: "ROLL", dice: [9, 6] }, { type: "ASSIGN", signal: 0 }, { type: "PLACE", at: "1,4", rot: 0 });
  assert.equal(r.state.piece, "Cross");
  assert.equal(r.state.phase, "SPIKE");
  const walls = r.state.walls.length;
  r = play(r.state, { type: "SPIKE", dice: [5, 5] });
  assert.ok(r.events.includes("feedback"));
  assert.equal(r.state.trace, 1);
  assert.equal(r.state.walls.length, walls);
});

test("SK1 9: jack out", () => {
  for (let tier = 1; tier <= 5; tier++) {
    const s = S.start({ game: "ghost", tier });
    const leave = held => play({ ...plain(s), held }, { type: "JACK" }).state;
    for (const [held, points] of [[0, 0], [1, 0], [2, S.TIERS.cache[tier - 1]]]) {
      assert.equal(leave(held).status, "OUT");
      assert.equal(leave(held).points, points, `T${tier}, ${held} held`);
    }
  }
});

test("SK1 10: the Interface check", () => {
  same(S.check(1, 8, [4]), { total: 12, diff: 12, result: "pass" });
  assert.equal(S.check(1, 8, [3]).result, "fail");
  assert.equal(S.check(3, 8, [10, 2]).result, "crit");
  assert.equal(S.check(1, 8, [9]).result, "crit");
});

test("SK1 11: every board can be won", () => {
  const sealed = [];
  for (const game of GRID) for (let tier = 1; tier <= 5; tier++) for (let board = 0; board < S.BOARDS.length; board++) {
    const s = S.start({ game, tier, board });
    const solid = new Set([...s.walls, ...[...(s.scanners || [])].map(c => S.key(c.x, c.y))]);
    const seen = new Set([S.IN]), q = [S.IN];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = S.xy(q[i]);
      for (const [dx, dy] of S.DIRS) {
        const k = S.key(x + dx, y + dy);
        if (S.inside(x + dx, y + dy) && !solid.has(k) && !seen.has(k)) { seen.add(k); q.push(k); }
      }
    }
    if (![...s.keys, S.VAULT].every(k => seen.has(k))) sealed.push(`${game} T${tier} ${S.BOARDS[board].id}`);
  }
  assert.deepEqual(sealed, []);
});

// ── A seeded random player over every game, tier and board ──

function random(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const below = (rnd, n) => Math.floor(rnd() * n);
const d10s = (rnd, n) => Array.from({ length: n }, () => 1 + below(rnd, 10));

/* Everything a player might try here. step() says which are legal. JACK is left out: it's tried on its own. */
function tries(run, rnd) {
  const list = [];
  for (const type of ["ROLL", "REROLL", "SPIKE"]) { const n = S.diceFor(run, type); if (n) list.push({ type, dice: d10s(rnd, n) }); }
  for (const placing of [false, true]) for (const [at, type] of Object.entries(S.targets(run, placing))) list.push({ type, at, rot: below(rnd, 4) });
  for (const signal of [0, 1]) list.push({ type: "ASSIGN", signal });
  for (const type of ["END", "CLOAK", "BUFFER_AP", "BUFFER_BLOCK", "PHASE", "SPOOF", "PURGE", "BOOST", "SWAP"]) list.push({ type });
  for (let card = 0; card < 6; card++) list.push({ type: "PLAY", card });
  return list;
}

/* One legal move at random, or null when there is none. `before` sees the run and each action as they're tried. */
function move(run, rnd, before) {
  const list = tries(run, rnd);
  while (list.length) {
    const [a] = list.splice(below(rnd, list.length), 1);
    before?.(run, a);
    const r = S.step(run, a);
    if (r.state !== run) return r.state;
  }
  return null;
}

function everyRun(seed, visit) {
  const rnd = random(seed);
  for (const { id: game } of [...S.GAMES]) for (let tier = 1; tier <= 5; tier++) for (let board = 0; board < S.BOARDS.length; board++) {
    const run = S.start({ game, tier, board, buffer: below(rnd, 4), bonusTrace: below(rnd, 2), hand: d10s(rnd, 6) });
    visit(run, rnd, `${game} T${tier} ${S.BOARDS[board].id}`);
  }
}

const deepFreeze = v => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.values(v).forEach(deepFreeze); Object.freeze(v); }
  return v;
};

test("SK1 12: step never changes what it's given", () => {
  everyRun(12, (run, rnd) => {
    for (let i = 0; run && run.status === "ACTIVE" && i < 400; i++) run = move(run, rnd, (r, a) => { deepFreeze(r); deepFreeze(a); });
  });
});

test("SK1 13: every run ends", () => {
  everyRun(13, (run, rnd, where) => {
    for (let i = 0; run.status === "ACTIVE" && i < 400; i++) {
      const next = move(run, rnd);
      if (!next) break;
      run = next;
    }
    if (run.status === "ACTIVE") run = play(run, { type: "JACK" }).state;
    assert.ok(["WIN", "BURNOUT", "OUT"].includes(run.status), where);
  });
});

/* Every state the seeded player reaches, jacking out included. */
function reached(seed, visit) {
  everyRun(seed, (run, rnd, where) => {
    for (let i = 0; i < 400; i++) {
      visit(run, rnd, where);
      if (run.status !== "ACTIVE") return;
      const jacked = i % 10 === 9 ? S.step(run, { type: "JACK" }).state : null;
      if (jacked) visit(jacked, rnd, where);
      const next = move(run, rnd);
      if (!next) return;
      run = next;
    }
  });
}

test("SK1 14: a saved run comes back the same", () => {
  let n = 0;
  reached(14, (run, rnd, where) => {
    const back = S.readRun(JSON.parse(JSON.stringify(run)));
    assert.ok(back, `${where}: read as null: ${JSON.stringify(run)}`);
    same(back, run, where);
    n++;
  });
  assert.ok(n > 1000, `only ${n} states`);
});

const JUNK = [null, -1, 99, 1.5, 0, 1, 3, "", "x", "0,0", "4,0", "0,4", "9,9", "__proto__", "constructor", "toString", [], {}, [null], [99], ["0,0", "0,0"], true, false, NaN];

/* Every place in a run a value could be swapped out: [holder, key]. */
function places(v, out = []) {
  if (v && typeof v === "object") for (const k of Object.keys(v)) { out.push([v, k]); places(v[k], out); }
  return out;
}

test("SK1 15: a damaged run is null or safe", () => {
  const pool = [];
  reached(15, (run, rnd) => { if (rnd() < 0.2) pool.push(plain(run)); });
  const rnd = random(150);
  let passed = 0;
  for (let i = 0; i < 6000; i++) {
    const run = structuredClone(pool[below(rnd, pool.length)]);
    for (let hits = 1 + below(rnd, 2); hits; hits--) {
      const all = places(run); if (!all.length) break;
      const [holder, k] = all[below(rnd, all.length)];
      const junk = JUNK[below(rnd, JUNK.length)];
      if (rnd() < 0.1) Object.defineProperty(holder, "__proto__", { value: junk, enumerable: true, configurable: true, writable: true });
      else if (rnd() < 0.1) delete holder[k];
      else holder[k] = structuredClone(junk);
    }
    let back = S.readRun(run);
    if (!back) continue;
    passed++;
    for (let m = 0; m < 30 && back && back.status === "ACTIVE"; m++) back = move(back, rnd);
  }
  assert.ok(passed > 100, `only ${passed} damaged runs got through: the loop proves little`);

  // What is worked out never comes from the file.
  for (const run of pool.slice(0, 300)) {
    const lied = S.readRun({ ...structuredClone(run), points: 123456, got: 99, powered: ["4,0"], extra: 1 });
    same(lied, run);
  }
});

test("SK1 15b: a saved pipe is only where one can be laid", () => {
  const run = plain(S.start({ game: "circuit", tier: 5, board: 2 }));
  const at = k => S.readRun({ ...run, pipes: [{ k, type: "Cross", rot: 0 }] });
  assert.ok(at("1,3"));
  for (const k of [S.IN, S.VAULT, run.walls[0]]) assert.equal(at(k), null, k);
  const relay = plain(S.start({ game: "circuit", tier: 1, board: 0 }));
  assert.equal(S.readRun({ ...relay, pipes: [{ k: relay.relays[0], type: "Cross", rot: 0 }] }), null);
});

test("SK1 15c: a field just outside its bound reads as null", () => {
  const begin = o => plain(S.start(o));
  const next = (run, a) => plain(play(run, a).state);
  const packet = begin({ game: "packet" }), ghost = begin({ game: "ghost", tier: 3 }), hound = begin({ game: "hound", tier: 3 });
  const split = begin({ game: "split", tier: 3 }), assign = next(split, { type: "ROLL", dice: [9, 3] });
  const circuit = begin({ game: "circuit" }), place = next(next(circuit, { type: "ROLL", dice: [9, 6] }), { type: "ASSIGN", signal: 0 });
  const over = { ...packet, status: "BURNOUT" };
  const [s0, ...scanners] = ghost.scanners, [h0, ...hounds] = hound.hounds;
  const pipe = { k: "1,4", type: "Cross", rot: 0 };
  const squares = ["1,2", "3,4"];   // neither is a cache or a key on the first board
  const rows = [
    [ghost, { tier: 0 }], [packet, { tier: 6 }], [ghost, { board: 5 }], [ghost, { status: "DONE" }],
    [ghost, { maxTrace: ghost.maxTrace - 1 }], [ghost, { maxTrace: ghost.maxTrace + 2 }],
    [ghost, { trace: -1 }], [ghost, { trace: ghost.maxTrace }], [over, { trace: over.maxTrace + 5 }],
    [ghost, { turn: 0 }], [ghost, { turn: 10000 }], [ghost, { buffer: -1 }], [ghost, { buffer: 4 }],

    [packet, { stack: [...packet.stack.slice(1), 9] }], [packet, { stack: packet.stack.map(String) }],
    [packet, { hand: packet.hand.slice(1) }], [packet, { hand: [...packet.hand.slice(1), 11] }],
    [over, { next: -1, hand: [1, 1, 1, 1, 1, 1, 1] }], [over, { next: packet.stack.length + 1, hand: [] }],
    [packet, { next: packet.stack.length, hand: packet.hand.slice(packet.stack.length) }],
    [packet, { held: 1 }], [packet, { boost: 0 }],

    [ghost, { phase: "MOVE" }], [split, { phase: "ACT" }],
    [ghost, { caches: [ghost.caches[0], squares[0]] }], [ghost, { caches: [ghost.caches[0], ghost.caches[0]] }], [ghost, { caches: [ghost.caches[0]] }],
    [ghost, { keys: [squares[1]] }], [hound, { keys: [hound.keys[0], hound.keys[0]] }],
    [split, { walls: [...split.walls, S.IN] }], [ghost, { walls: [...ghost.walls, S.VAULT] }], [ghost, { walls: [...ghost.walls, "9,9"] }],
    [split, { at: "9,9" }], [ghost, { at: ghost.walls[0] }], [circuit, { at: "1,4" }],

    [ghost, { scanners: ghost.scanners.slice(1) }], [ghost, { scanners: [...ghost.scanners, s0] }], [ghost, { scanners: [{ ...s0, dir: 4 }, ...scanners] }],
    [ghost, { scanners: [{ ...s0, blind: 3 }, ...scanners] }], [ghost, { ap: 7 }], [ghost, { cloaked: 0 }],

    [hound, { hounds: hound.hounds.slice(1) }], [hound, { hounds: [...hound.hounds, h0] }], [hound, { hounds: [{ ...h0, x: 5 }, ...hounds] }],
    [hound, { hounds: [{ ...h0, y: -1 }, ...hounds] }], [hound, { hounds: [{ ...h0, dir: 4 }, ...hounds] }],
    [hound, { blocks: [] }], [hound, { blocks: { "9,9": 1 } }], [hound, { blocks: { "1,0": 0 } }], [hound, { blocks: { "1,0": 3 } }],
    [hound, { ap: 4 }], [hound, { blocksLeft: 5 }], [hound, { phased: 0 }],

    [split, { dice: [1, 2] }], [assign, { dice: null }], [assign, { dice: [1] }],
    [split, { hunters: split.hunters.slice(1) }], [split, { hunters: ["9,9", ...split.hunters.slice(1)] }],
    [split, { moves: 3 }], [split, { spoof: 0 }], [split, { slip: 0 }],

    [circuit, { dice: [1, 2] }], [place, { dice: null }],
    [circuit, { pipes: [{ ...pipe, k: "9,9" }] }], [circuit, { pipes: [{ ...pipe, type: "Tee" }] }], [circuit, { pipes: [{ ...pipe, rot: 4 }] }],
    [circuit, { pipes: [pipe, pipe] }],
    [circuit, { piece: "Tee" }], [circuit, { stat: -1 }], [circuit, { stat: 11 }],
    [place, { piece: null }], [place, { stat: 0 }],
  ];
  for (const [run, change] of rows) {
    const what = `${run.game} ${JSON.stringify(change)}`;
    assert.ok(S.readRun(run), `${what}: the run it starts from doesn't read`);
    assert.equal(S.readRun({ ...run, ...change }), null, what);
  }
});

test("SK1 16: start, step, readRun and check are total", () => {
  const odd = [undefined, null, 0, 5, NaN, "", "ghost", [], {}, { game: "constructor" }, { game: "__proto__" }, { game: ["ghost"] }, { status: "ACTIVE" }, { status: "ACTIVE", game: "constructor" }];
  for (const v of odd) {
    const s = S.start(v);
    assert.equal(s.game, "packet");
    assert.equal(s.tier, 1);
    assert.equal(s.board, 0);
    assert.equal(s.buffer, 0);
    assert.equal(S.readRun(v), null);
    const r = S.step(v, { type: "END" });
    assert.equal(r.state, v);
    assert.equal(r.events.length, 0);
    S.check(v, v, v);
  }
  assert.equal(S.start().game, "packet");
  assert.equal(S.step().events.length, 0);
  assert.equal(S.readRun(), null);
  S.check();
  same(S.check("x", "8", [4]), { total: 4, diff: 12, result: "fail" });
  same(S.check(1, 8, [4, 11, "2", null]), { total: 12, diff: 12, result: "pass" });
  assert.equal(S.start({ hand: new Array(6) }).hand.join(""), "123456");

  const ghost = S.start({ game: "ghost" });
  for (const a of odd) refused(ghost, a);
  refused(ghost, { type: "ROLL", dice: new Array(1) });
  const packet = play(S.start({ game: "packet" }), { type: "PLAY", card: 0 }).state;
  const acting = play(ghost, { type: "ROLL", dice: [4] }).state;
  refused(acting, { type: "MOVE", at: ["0,3"] });
  for (const card of ["length", "0", -1, 6, 0.5]) refused(packet, { type: "PLAY", card });
});

test("SK1 17: no dice and no page in the rules", () => {
  const src = readFileSync(join(ROOT, "src/engine/skims.js"), "utf8");
  for (const word of ["Math.random", "document", "localStorage"]) assert.ok(!src.includes(word), `skims.js has ${word}`);
  assert.ok(!buildHtml().includes("SkimBot"), "the bot ships");
});

test("SK1 18: the numbers are the data's", () => {
  const { Skims, D } = loadSkims();
  D.resources.crank.skims.rules.ghost.trace[0] = 9;
  D.resources.crank.skims.tiers.win[0] = 30;
  D.resources.crank.skims.tiers.cache[0] = 7;
  const s = Skims.start({ game: "ghost" });
  assert.equal(s.maxTrace, 9);
  const near = { ...plain(s), at: "3,0", held: 1, phase: "ACT", ap: 1, caches: ["0,3"] };
  const won = Skims.step(near, { type: "MOVE", at: "4,0" }).state;
  assert.equal(won.status, "WIN");
  assert.equal(won.points, 37);
});

// ── The words (src/ui/skims-words.js) ──
test("SK2 14: the words fit every game and tier", async () => {
  const vm = await import("node:vm");
  const sandbox = { window: {}, console }; sandbox.globalThis = sandbox; vm.createContext(sandbox);
  for (const [f, after] of [["src/data/shadows-data.js", ""], ["src/engine/skims.js", "\nglobalThis.Skims = Skims;"], ["src/ui/skims-words.js", "\nglobalThis.W = SkimWords;"]])
    vm.runInContext(readFileSync(join(ROOT, f), "utf8") + after, sandbox);
  const { Skims: K, W } = sandbox, names = ["Cipher", "Daemon"], KEYED = ["ghost", "hound", "split"];
  const GONE = /laser grid|clock \+1|the clock|trace ticks|sight line|cyan brackets|\b(hounds?|vaults?|walls?|squares?|pipes?|beams?|dogs?)\b|\bICE\b/i;
  for (const { id } of K.GAMES) for (let t = 0; t <= 5; t++) {
    const lines = [...W.rules(id, t, names)];
    if (t) lines.push(W.goal(K.start({ game: id, tier: t, board: 0, buffer: 1, hand: [1, 2, 3, 4, 5, 6] }), names));
    const text = lines.join(" "), where = `${id} ${t ? "T" + t : "on paper"}`;
    assert.doesNotMatch(text, GONE, where);
    assert.doesNotMatch(text, /undefined|NaN/, where);
    if (t && KEYED.includes(id) && !K.RULES[id].keys[t - 1]) assert.doesNotMatch(text, /take (the|every)[^.]*key|keys:/i, where);
  }
});
