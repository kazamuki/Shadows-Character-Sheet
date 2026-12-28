/* The CRANK skims on the sheet (order SK2): the dialog off CRANK's popout, the setup, the run and the saved entry. The
   rules are Skims' (src/engine/skims.js), the drawings SkimArt's, the words SkimWords' and the motion SkimMotion's. Nothing here is written on the
   character: one run is kept in the browser, and comes back only through readSkimKeep(). The app rolls with rollD()
   unless the player takes their own dice. Behind FEATURES.skims (shared.js). */
const SKIM_KEY = "shadows.skims.v1";
const SKIM_ROLLS = ["ROLL", "REROLL", "SPIKE"];
const SKIM_STEPS = ["game", "board", "hand", "check"];
/* What would have helped, for whatever filled the Trace. */
const SKIM_TIPS = { seen: "be off the dashed nodes, or cloaked, when the turn ends.", crossed: "go round the grids, or cloak first.", caught: "be off the dotted paths when the turn ends, or block one.", hunted: "the dots show how far they’ll come.", lost: "save the high packets for the high numbers.", drag: "clear Trace with Buffer while there’s room.", feedback: "clear Trace with Buffer while there’s room.", clock: "take fewer turns. Trace goes up on every one." };
const SKIM_ABOUT = { any: "Roll for which one", packet: "Six packets, one stack", ghost: "Slip between turning scanners", hound: "Outrun it, block it off", split: "One die moves you, one hurts", circuit: "Run cable to the core" };
let skim = null;   // what the open dialog holds; null when it's shut
/* The one door to SkimMotion: none under reduced motion or while a saved run is coming back, and a beat that breaks is logged
   and dropped, so it can't stop a run. */
function skimMoves(f){
  if (calm() || (skim && skim.restoring)) return;
  try { f(); } catch (e) { console.error(e); }
}

/* ── the saved entry ── every field is read, typed and looked up by hasOwn: it's a file anyone could have edited. */
const skimObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const skimInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const skimDie = d => skimInt(d, 1, 10);
const skimDiceList = (v, most) => Array.isArray(v) && v.length <= most && Array.from(v).every(skimDie);
const skimGameId = g => typeof g === "string" && Object.hasOwn(Skims.RULES, g);
const skimTrail = (t, at) => Array.isArray(t) && t.length >= 1 && t.length <= 60
  && Array.from(t).every(k => typeof k === "string" && /^[0-4],[0-4]$/.test(k)) && t[t.length - 1] === at ? t.slice() : null;

function skimReadRun(r, own){
  if (!skimObj(r)) return null;
  const s = Skims.readRun(r.s);
  if (!s) return null;
  const packet = s.game === "packet", live = s.status === "ACTIVE";
  let fate = [];
  if (packet){
    if (!Array.isArray(r.fate) || r.fate.length !== s.next || !Array.from(r.fate).every(f => f === "beat" || f === "lost")) return null;
    fate = r.fate.slice();
  }
  let past = [];
  if (!packet && live && Array.isArray(r.past) && r.past.length <= 12){
    const list = Array.from(r.past).map(p => {
      const ps = skimObj(p) ? Skims.readRun(p.s) : null;
      if (!ps || ps.status !== "ACTIVE" || ps.game !== s.game || ps.tier !== s.tier || ps.board !== s.board || ps.maxTrace !== s.maxTrace) return null;
      const trail = skimTrail(p.trail, ps.at);
      return trail ? { s: ps, trail } : null;
    });
    if (list.every(Boolean)) past = list;
  }
  let pipe = null;
  if (skimObj(r.pipe) && typeof r.pipe.at === "string" && skimInt(r.pipe.rot, 0, 3)){
    const hits = Skims.targets(s, true);
    if (Object.hasOwn(hits, r.pipe.at) && hits[r.pipe.at] === "PLACE") pipe = { at: r.pipe.at, rot: r.pipe.rot };
  }
  let ask = null;
  if (own && skimObj(r.ask) && SKIM_ROLLS.includes(r.ask.kind)){
    const need = Skims.diceFor(s, r.ask.kind);
    if (need && skimDiceList(r.ask.got, need - 1)) ask = { kind: r.ask.kind, got: r.ask.got.slice() };
  }
  return {
    s, fate, id: typeof r.id === "string" && SKIM_ID.test(r.id) ? r.id : skimRunId(),
    turnBy: !packet && !own && skimInt(r.turnBy, 0, 3) ? r.turnBy : 0,
    trail: packet ? [] : skimTrail(r.trail, s.at) || [s.at],
    past,
    say: typeof r.say === "string" ? r.say.slice(0, 300) : "",
    tip: typeof r.tip === "string" && Object.hasOwn(SKIM_TIPS, r.tip) ? r.tip : "",
    placing: r.placing === true && s.game === "hound" && live && s.phase === "ACT" && s.blocksLeft > 0,
    pipe, ask,
  };
}
/* Dice asked for before a run, when they're the player's own. */
function skimReadPre(p, own){
  if (!own || !skimObj(p) || !SKIM_STEPS.includes(p.step)) return null;
  if (p.step === "check")                       // the dice so far are all 10s: any other would have ended the check
    return skimDiceList(p.got, 5) && p.got.every(d => d === 10) ? { step: p.step, got: p.got.slice() } : null;
  const out = { step: p.step };
  if (p.step !== "game"){
    if (!skimGameId(p.game)) return null;
    out.game = p.game;
  }
  if (p.step === "hand"){
    if (p.game !== "packet" || !skimInt(p.board, 0, 4)) return null;
    out.board = p.board;
  }
  if (!skimDiceList(p.got, p.step === "hand" ? 5 : 0)) return null;
  out.got = p.got.slice();
  return out;
}
/* A check rolled and not yet spent. The result is worked out again, never read. */
function skimReadChk(c, tier){
  if (!skimObj(c) || c.tier !== tier || !skimInt(c.bonus, -99, 99) || !skimDiceList(c.dice, 6) || !c.dice.length) return null;
  const last = c.dice[c.dice.length - 1];
  if (!c.dice.slice(0, -1).every(d => d === 10) || (last === 10 && c.dice.length < 6)) return null;
  if (c.pick !== null && c.pick !== "buffer" && c.pick !== "trace") return null;
  if (c.pick !== null && Skims.check(tier, c.bonus, c.dice).result !== "pass") return null;
  return { tier, bonus: c.bonus, dice: c.dice.slice(), pick: c.pick };
}
/* The only way the browser's entry comes back. It never throws, and `run`, `pre` and `chk` are for the character who kept them. */
function readSkimKeep(raw, who){
  const out = { opts: { tier: 1, game: "any", board: "any", own: false }, run: null, pre: null, chk: null };
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!skimObj(v)) return out;
    const o = skimObj(v.opts) ? v.opts : {};
    if (skimInt(o.tier, 1, 5)) out.opts.tier = o.tier;
    if (skimGameId(o.game)) out.opts.game = o.game;
    if (skimInt(o.board, 0, 4)) out.opts.board = o.board;
    if (o.own === true) out.opts.own = true;
    if (typeof v.who !== "string" || !v.who || v.who !== who) return out;
    out.run = skimReadRun(v.run, out.opts.own);
    out.pre = skimReadPre(v.pre, out.opts.own);
    out.chk = skimReadChk(v.chk, out.opts.tier);
  } catch (e) { /* whatever it was, the defaults */ }
  return out;
}
/* One key, the last write wins, and a browser that can't keep it plays unsaved. */
function skimSave(){
  const u = skim, a = u.ask, r = u.run;
  const run = r && { id: r.id, s: r.s, fate: r.fate, turnBy: r.turnBy, trail: r.trail, past: r.past, say: r.say, tip: r.tip, placing: r.placing, pipe: r.pipe,
    ask: a && a.kind ? { kind: a.kind, got: a.got } : null };
  const pre = a && a.pre ? { ...a.pre, got: a.pre.step === "check" ? a.pre.got : a.got } : null;
  try { localStorage.setItem(SKIM_KEY, JSON.stringify({ who: u.who, opts: u.opts, run, pre, chk: r ? null : u.chk })); } catch (e) { /* plays fine unsaved */ }
}

/* ── the score ── one entry for every character this browser plays, by TAG. Totals, never a list of runs. Untrusted, like the run. */
const SKIM_SCORES = "shadows.skimscores.v1";
const skimNoScore = () => ({ pts: 0, runs: 0, wins: 0, streak: 0, best: 0, seen: [] });
const SKIM_ID = /^[0-9a-z]{6,12}$/;
let skimLastId = 0;
/* Tells one run from the next, so a run counts once however many tabs it's open in. */
const skimRunId = () => (skimLastId = Math.max(Date.now(), skimLastId + 1)).toString(36);
/* A streak is never longer than the best one, which is never more than the wins, which are never more than the runs. */
function skimReadScore(r){
  if (!skimObj(r)) return skimNoScore();
  const n = (v, most) => Number.isInteger(v) && v > 0 ? Math.min(v, most) : 0;
  const runs = n(r.runs, 999999), wins = n(r.wins, runs), best = n(r.best, wins);
  return { pts: runs ? n(r.pts, 999999999) : 0, runs, wins, streak: n(r.streak, best), best,
    seen: Array.isArray(r.seen) ? Array.from(r.seen).filter(x => typeof x === "string" && SKIM_ID.test(x)).slice(-8) : [] };
}
/* The only way the scores come back: a Map, so no TAG is ever a property name. It never throws. */
function readSkimScores(raw){
  const out = new Map();
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (skimObj(v)) for (const tag of Object.keys(v)) if (Engine.isIntakeId(tag)){
      const r = skimReadScore(v[tag]);
      if (r.runs) out.set(tag, r);
    }
  } catch (e) { out.clear(); }
  return out;
}
function skimScores(){ try { return readSkimScores(localStorage.getItem(SKIM_SCORES)); } catch (e) { return new Map(); } }
const skimMine = () => skimScores().get(skim.who) || skimNoScore();
/* False when the browser wouldn't keep it. One that won't read the entry isn't written to either: that would wipe everyone's. */
function skimPutScore(row){
  try {
    const all = readSkimScores(localStorage.getItem(SKIM_SCORES));
    if (row.runs) all.set(skim.who, row); else all.delete(skim.who);
    localStorage.setItem(SKIM_SCORES, JSON.stringify(Object.fromEntries(all)));
    return true;
  } catch (e) { return false; }
}
/* A run that ended, on screen (with its id) or on paper (without). Read fresh each time: another tab may have scored since. */
function skimCount(status, points, id){
  const was = skimMine(), won = status === "WIN";
  skim.lost = false;
  if (!skim.who || (id && was.seen.includes(id))) return null;
  const streak = won ? was.streak + 1 : 0;
  const now = skimReadScore({ pts: was.pts + points, runs: was.runs + 1, wins: was.wins + (won ? 1 : 0), streak, best: Math.max(was.best, streak), seen: id ? [...was.seen, id].slice(-8) : was.seen });
  skim.lost = !skimPutScore(now);
  return skim.lost ? null : { was, now };
}
const skimLostLine = "Your browser wouldn’t save that score.";
const skimTotalsHtml = () => { const m = skimMine(); return `<p class="sk-dim" id="sk-total">${skim.lost ? skimLostLine : `${skimPts(m.pts)} in all. Streak ${m.streak}, best ${m.best}.`}</p>`; };
/* Everyone this browser still keeps who has finished a run. A character it no longer has keeps their entry, unlisted, until they're back. */
function skimBoardFold(){
  const all = skimScores(), m = skimMine(), rows = [];
  for (const [tag, r] of all){
    const ch = tag === skim.who ? S.ch : (savedChar(tag) || {}).ch;
    if (ch) rows.push({ ...r, you: tag === skim.who, name: charName(ch, "Unnamed") });
  }
  rows.sort((a, b) => b.pts - a.pts || b.best - a.best || a.name.localeCompare(b.name));
  return `<details id="sk-scores"><summary>Scores: ${m.runs ? `${skimPts(m.pts)}, streak ${m.streak}` : "none for you yet"}</summary>${rows.length
    ? `<table class="sk-scores"><thead><tr><th scope="col">Who</th><th scope="col">Points</th><th scope="col">Won</th><th scope="col">Best streak</th></tr></thead><tbody>${rows.map(r => `<tr${r.you ? ` class="sk-you"` : ""}><th scope="row">${esc(r.name)}${r.you && rows.length > 1 ? " (you)" : ""}</th><td>${r.pts.toLocaleString("en-US")}</td><td>${r.wins} of ${r.runs}</td><td>${r.best}</td></tr>`).join("")}</tbody></table>`
    : `<p class="sk-note">Finish a run, or add one you played on paper.</p>`}<p class="sk-note">Kept in this browser, not in your character’s file.</p></details>`;
}
function skimPaperFold(){
  const T = Skims.TIERS, a = skim.added, f = skim.paper, opt = (v, t, on) => `<option value="${v}"${on ? " selected" : ""}>${esc(t)}</option>`;
  return `<details id="sk-paper"><summary>Play on paper</summary><p class="sk-note">Two pages: the rules, the boards and a grid. Bring a pencil and a few d10s.</p>
  <div class="sk-acts"><button type="button" class="sk-btn" data-do="sheet" id="sk-sheet">Print the two pages</button></div>
  <p class="sk-note">Played one? Add it to your score.</p>
  <div class="sk-row"><label class="sk-field"><span>Tier</span><select id="sk-ptier">${T.name.map((n, i) => opt(i + 1, `T${i + 1}, ${n}`, i + 1 === f.tier)).join("")}</select></label>
    <label class="sk-field"><span>How it ended</span><select id="sk-pend">${[["WIN", "Won"], ["BURNOUT", "Burned"], ["OUT", "Jacked out"]].map(([v, t]) => opt(v, t, v === f.end)).join("")}</select></label>
    <label class="sk-field"><span>Caches held</span><select id="sk-pheld">${[0, 1, 2].map(n => opt(n, n, n === f.held)).join("")}</select></label>
    <button type="button" class="sk-btn" data-do="addrun" id="sk-addrun">Add the run</button></div>
  <p class="sk-note" id="sk-padded" role="status">${skim.lost ? skimLostLine : a ? esc(a.say) : ""}</p>${a && a.was ? `<button type="button" class="sk-btn sk-quiet" data-do="unadd" id="sk-unadd">Take it back</button>` : ""}</details>`;
}
/* What a finished run scores: the rules' own sums, for a run nobody watched. */
const skimPaperPoints = (tier, end, held) => end === "WIN" ? Skims.pointsFor(tier, held) : end === "OUT" && held === 2 ? Skims.TIERS.cache[tier - 1] : 0;
function skimAddPaper(){
  const f = skim.paper, points = skimPaperPoints(f.tier, f.end, f.held);
  const put = skimCount(f.end, points, "");
  skim.added = put ? { ...put, say: `Added: ${skimPts(points)}. Streak ${put.now.streak}.` } : null;
  skimDraw("sk-addrun");
}
/* Only while the score is still the one this put there. */
function skimTakeBack(){
  const a = skim.added;
  const same = a && JSON.stringify(skimMine()) === JSON.stringify(a.now);
  skim.added = { say: !same ? "Your score has changed since, so nothing was taken back." : skimPutScore(a.was) ? "Taken back." : skimLostLine };
  skimDraw("sk-addrun");
}

/* ── opening and closing ── */
function openSkims(returnTo){
  if (!skimsOn() || !S.ch) return;
  const who = intakeOf(S.ch), gear = Engine.skimGear(S.ch);
  let raw = null;
  try { raw = localStorage.getItem(SKIM_KEY); } catch (e) { raw = null; }
  const keep = readSkimKeep(raw, who);
  if (skim) clearTimeout(skim.timer);
  openModal({ title: "Skims", size: "skims", returnTo, onClose: skimClosed,
    html: `<div class="sk" data-sk><p class="sk-vh" role="status" id="sk-live"></p><div id="sk-view"></div></div>` });
  const box = document.querySelector("#modal [data-sk]");
  skim = { box, who, opts: keep.opts, run: keep.run, chk: keep.run ? null : keep.chk, gear: gear.buffer, buffer: gear.buffer, bonus: gear.bonus,
    ask: null, sure: false, shown: false, fresh: "", timer: 0, heard: "", rolled: 0, beat: null, restoring: true, lost: false, added: null, paper: { tier: keep.opts.tier, end: "WIN", held: 0 } };
  box.addEventListener("click", skimClick);          // every listener is on the box, which goes when the dialog shuts
  box.addEventListener("keydown", skimKeys);
  box.addEventListener("change", skimChanged);
  const runAsk = keep.run && keep.run.ask;
  skimDraw("");
  if (!keep.run && keep.pre){
    const pre = keep.pre;
    if (pre.step === "check") skimCheck(pre.got);
    else {
      skimBegin({ game: pre.game, board: pre.board });
      if (skim.ask && skim.ask.pre && skim.ask.pre.step === pre.step){ skim.ask.got = pre.got.slice(); skimSave(); skimDraw(""); }
    }
  } else if (keep.run && keep.run.s.status === "ACTIVE"){
    const s = keep.run.s, kind = s.phase === "SPIKE" ? "SPIKE" : runAsk && Skims.diceFor(s, runAsk.kind) ? runAsk.kind : "";
    if (kind && (skim.opts.own || kind === "SPIKE")){
      skimRoll(kind);
      if (skim.ask && runAsk && runAsk.kind === kind){ skim.ask.got = runAsk.got.slice(); skimSave(); skimDraw(""); }
    }
  }
  skim.restoring = false;
  skimSettle();
}
function skimClosed(){
  if (skim) clearTimeout(skim.timer);
  skim = null;
}

/* ── dice: the app's, or yours ── */
function skimDice(n, label, then, kind, pre){
  if (!skim.opts.own) return then(Array.from({ length: n }, () => rollD(10)));
  skim.ask = { n, label, got: [], then, kind, pre };
  skimSave();
  skimDraw("");
}
function skimRoll(kind){
  const n = kind === "ROLL" ? Skims.diceFor(skim.run.s, "ROLL") : 2;
  const label = { ROLL: "Your roll", REROLL: "Both again", SPIKE: "Where does it hit? Column first, then row" }[kind];
  skimDice(n, label, d => skimAct({ type: kind, dice: d }), kind);
}

/* ── a run ── */
/* Whatever still has to be rolled before a run starts, one step at a time. A step waiting on your own dice is saved. */
function skimBegin(p = {}){
  const o = skim.opts, ranges = names => names.map((n, i) => `${i * 2 + 1}–${i * 2 + 2} ${n}`).join(", ") + ".";
  const ask = (n, label, step, take) => skimDice(n, label, d => skimBegin({ ...p, ...take(d) }), "",
    { step, ...(p.game ? { game: p.game } : {}), ...(p.board !== undefined ? { board: p.board } : {}) });
  if (!p.game){
    if (o.game !== "any") p = { ...p, game: o.game };
    else return ask(1, `Which game? ${ranges(Skims.GAMES.map(g => g.name))}`, "game", ([d]) => ({ game: Skims.GAMES[Math.ceil(d / 2) - 1].id }));
  }
  if (p.board === undefined){
    if (o.board !== "any") p = { ...p, board: o.board };
    else return ask(1, `Which board? ${ranges(Skims.BOARDS.map(b => b.name))}`, "board", ([d]) => ({ board: Math.ceil(d / 2) - 1 }));
  }
  if (p.game === "packet" && !p.hand) return ask(6, "Your hand", "hand", hand => ({ hand }));
  const c = skim.chk, res = c ? Skims.check(c.tier, c.bonus, c.dice).result : "fail";
  const extraBuffer = res === "crit" || (c && c.pick === "buffer") ? 1 : 0, extraTrace = res === "crit" || (c && c.pick === "trace") ? 1 : 0;
  const s = Skims.start({ ...p, tier: o.tier, buffer: skim.buffer + extraBuffer, bonusTrace: extraTrace });
  const turnBy = p.game === "packet" || o.own ? 0 : rollD(4) - 1;          // your own dice never get a turned board
  skim.run = { id: skimRunId(), s, fate: [], turnBy, trail: p.game === "packet" ? [] : [Skims.IN], past: [], say: "", tip: "", placing: false, pipe: null };
  skim.ask = null; skim.chk = null; skim.sure = false; skim.shown = false; skim.added = null; skim.fresh = ""; skim.rolled = 0;
  skimSave();
  skimDraw("");
  skim.box.closest(".modal-body").scrollTop = 0;
  skimMoves(() => SkimMotion.open(skim.box, turnBy));
}
function skimCheck(got = []){
  skimDice(1, got.length ? "A 10. Roll again and add it" : "Interface check", ([d]) => {
    const all = [...got, d];
    if (d === 10 && all.length < 6) return skimCheck(all);
    skim.chk = { tier: skim.opts.tier, bonus: skim.bonus, dice: all, pick: null };
    skim.ask = null;
    skimSave();
    skimDraw("sk-cb");
  }, "", { step: "check", got });
}

const skimPts = n => n.toLocaleString("en-US") + (n === 1 ? " point" : " points");
const skimMany = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const skimText = () => D.resources.crank.skims;
const skimNames = () => [skimText().names.lock, skimText().names.hunter];
/* What just happened, in words, by the engine's code for it. */
function skimSaid(e){
  const [lock, hunter] = skimNames(), l = lock.toLowerCase(), h = hunter.toLowerCase();
  return ({
    ap: () => `Rolled ${e.die}: ${skimMany(e.ap, "action")}.`, cache: () => `Cache taken. +${e.points} if you win.`, key: () => `Key taken, ${e.got} of ${e.need}.`, locked: () => `The core’s locked. ${skimMany(e.left, "key")} to go.`,
    crossed: () => "You stepped into a scan grid. +1 Trace.", seen: () => "A scan grid swung onto you. +2 Trace.", unseen: () => "A scan grid passed over you. Cloaked.", caught: () => "A hunter-killer ran you down. +2 Trace.", through: () => "A hunter-killer went straight through you.", clock: () => "+1 Trace for the turn.",
    cloak: () => "Cloaked for the turn.", scramble: () => "Scanner blinded.", extra: () => "Buffer spent. +1 action.", purge: () => "Buffer spent. 1 Trace cleared.", block: () => "Block down for 2 turns.", extraBlock: () => "Buffer spent. +1 block.", phase: () => "Phased. Hunter-killers can’t touch you this turn.",
    boost: () => "Buffer spent. +3 on your next packet.", swap: () => `Buffer spent. The first two ${l}s swap.`, beat: () => `${e.card}${e.total > e.card ? " +3" : ""} cracks ${e.lock}.${e.zero ? " Nobody guards against a 1." : ""}`, scrub: () => "The 5 clears 1 Trace.", lost: () => `${e.total} against ${e.lock}. +1 Trace, but the ${l}’s gone.`,
    rolled: () => `Rolled ${e.dice.join(" and ")}.`, signal: () => `You move on the ${e.die}.`, drag: () => `The ${e.die} costs you. +1 Trace.`, spike: () => "A firewall goes up.", fizzle: () => "The firewall has nowhere to land.", hunt: () => `${skim.run.s.hunters.length > 1 ? `${hunter}s move` : `The ${h} moves`} on the ${e.die}.`, hunted: () => `A ${h} reached you. +2 Trace.`, spoofTrace: () => "1 Trace cleared.", erase: () => "Firewall erased.",
    piece: () => `The ${e.die} is ${{ Straight: "a straight", Elbow: "an elbow", Cross: "a cross" }[e.piece]}.`, clean: () => `Static ${e.die}. Clean.`, surge: () => `Static ${e.die}. It surges.`, zap: () => "The surge burns out dead cable. It’s a firewall now.", feedback: () => "The surge hit something live. +1 Trace.", boxed: () => "Nowhere left to lay it.",
    win: () => `Core cracked. ${skimPts(e.points)}.`, burnout: () => "Trace is full. You’re burned.", out: () => e.points ? `Out clean, one cache in hand. ${skimPts(e.points)}.` : "Out clean, with nothing.",
  }[e.code])();
}
/* One move. `focus` is where the player pressed; a turn that ended goes on to the next step instead. */
function skimAct(a, auto, focus = ""){
  const run = skim.run, was = run.s, n = Skims.step(was, a);
  if (n.state === was) return;
  const outer = !skim.beat;                          // a surge rolls inside the lay that caused it: one beat for both
  if (outer) skim.beat = { a: was, events: [] };
  skim.beat.events.push(...n.events);
  skim.rolled = (n.events.find(e => e.code === "ap") || {}).die || 0;
  /* Undo goes back as far as the last roll. Nothing hidden shows up between rolls, so it gives nothing away. Packet War
     turns up a new one every play, so it has none. */
  if (a.dice || was.game === "packet") run.past = [];
  else if (!auto) run.past = [...run.past, { s: was, trail: run.trail.slice() }].slice(-12);
  const told = auto ? run.say + " " : "";
  run.tip = Object.keys(SKIM_TIPS).find(c => n.events.some(e => e.code === c)) || "";
  run.s = n.state;
  if (run.s.at && run.s.at !== was.at) run.trail = [...run.trail, run.s.at].slice(-60);
  for (const e of n.events) if (e.code === "beat" || e.code === "lost") run.fate = [...run.fate, e.code];
  run.pipe = null; run.placing = false; skim.sure = false; skim.ask = null;
  skim.fresh = (n.events.find(e => e.code === "spike" || e.code === "zap") || {}).at || "";
  run.say = told + n.events.filter(e => !["rolled", "burnout", "win"].includes(e.code)).map(skimSaid).join(" ");
  if (run.s.status !== "ACTIVE"){ run.past = []; skimCount(run.s.status, run.s.points, run.id); }
  skimSave();
  skimDraw(a.type === "END" ? "" : focus);
  if (run.s.phase === "SPIKE" && run.s.status === "ACTIVE") skimRoll("SPIKE");
  if (outer){
    const beat = skim.beat;
    skim.beat = null;
    skimMoves(() => SkimMotion.play(skim.box, { ...beat, b: run.s, turnBy: run.turnBy, trail: run.trail }));
  }
  skimSettle();
}
function skimUndo(focus){
  const run = skim.run, p = run.past.pop();
  if (!p) return;
  run.s = p.s; run.trail = p.trail; run.pipe = null; run.placing = false; run.say = "Taken back."; run.tip = "";
  skim.sure = false; skim.fresh = ""; skim.rolled = 0;
  skimSave();
  skimDraw(focus);
  skimSettle();
}
/* Nothing left to spend, tap or move: the turn ends itself. */
const skimIdle = s => s.status === "ACTIVE" && (s.phase === "ACT" || s.phase === "MOVE") && !Object.keys(Skims.targets(s)).length && !Object.keys(Skims.targets(s, true)).length
  && !["CLOAK", "BUFFER_AP", "BUFFER_BLOCK", "PHASE", "SPOOF", "PURGE"].some(type => Skims.step(s, { type }).state !== s);
/* Asked of the rules: would ending the turn now burn the run? */
const skimBurns = s => Skims.step(s, { type: "END" }).state.status === "BURNOUT";
const skimIdleLine = s => `Nothing left to do. ${skimBurns(s) ? "Ending the turn burns you." : "The turn ends."}`;
function skimSettle(){
  if (!skim) return;
  clearTimeout(skim.timer);
  const ui = skim, s = ui.run && ui.run.s;
  if (!s || skim.sure || !skimIdle(s) || skimBurns(s)) return;   // nor while the player is leaving, nor when it would burn: then it waits for End turn
  ui.timer = setTimeout(() => { if (skim === ui && ui.box.isConnected && ui.run && ui.run.s === s) skimAct({ type: "END" }, true); }, 700);
}

/* ── the setup ── */
const skimPress = (on, attrs, text, small) => `<button type="button" class="sk-btn" aria-pressed="${on}" ${attrs}>${text}${small ? `<small>${small}</small>` : ""}</button>`;
const skimAboutHtml = v => `<p class="sk-note sk-about">${esc(SKIM_ABOUT[v])}.</p>`;
function skimSetupHtml(){
  const o = skim.opts, T = Skims.TIERS, c = skim.chk, result = c ? Skims.check(c.tier, c.bonus, c.dice) : null, res = result && result.result;
  const opt = (v, t, now) => `<option value="${v}"${String(now) === String(v) ? " selected" : ""}>${esc(t)}</option>`;
  const buffer = Math.min(3, skim.buffer + (res === "crit" || (c && c.pick === "buffer") ? 1 : 0));
  const held = res === "pass" && !c.pick;
  const full = skim.buffer >= 3;
  const checkHtml = c
    ? `<div class="sk-say"><p><b>${{ fail: "Failed", pass: "Passed", crit: "Critical" }[res]}</b>: ${c.dice.join(" + ")} ${c.bonus < 0 ? "−" : "+"} ${Math.abs(c.bonus)} is ${result.total} against ${result.diff}. ${{ fail: "You go in with what you’ve got.", pass: "Pick one:", crit: "+1 Buffer, and your Trace limit goes up 1." }[res]}</p></div>${res === "pass" ? `<div class="sk-acts">${skimPress(c.pick === "buffer", `data-do="cb" id="sk-cb"${full ? " disabled" : ""}`, "+1 Buffer", full ? "You’re at 3 already" : "")}${skimPress(c.pick === "trace", `data-do="ct" id="sk-ct"`, "Trace limit +1")}</div>` : ""}`
    : `<div class="sk-row"><label class="sk-field sk-bonus"><span>Interface bonus</span><input type="number" id="sk-bonus" min="-99" max="99" value="${skim.bonus}"></label><button type="button" class="sk-btn" data-do="check" id="sk-check">Roll the check, against ${T.diff[o.tier - 1]}</button></div><p class="sk-note">Optional. A pass gives +1 Buffer or a Trace limit 1 higher.</p>`;
  return `<p class="sk-lead">${esc(skimText().introText)}</p>
  <fieldset><legend>Tier</legend><div class="sk-opts sk-tiers">${T.name.map((n, i) => skimPress(o.tier === i + 1, `data-tier="${i + 1}" id="sk-t${i + 1}" aria-label="Tier ${i + 1}, ${esc(n)}. ${skimPts(T.win[i])} for a win."`, "T" + (i + 1), `${T.win[i].toLocaleString("en-US")} <span>pts</span>`)).join("")}</div></fieldset>
  <fieldset><legend>Game</legend><div class="sk-opts sk-games">${[{ id: "any", name: "Any" }, ...Skims.GAMES].map(g => skimPress(o.game === g.id, `data-game="${g.id}" id="sk-g-${g.id}"`, `${SkimArt.GAME[g.id]}<span>${esc(g.name)}<small>${esc(SKIM_ABOUT[g.id])}</small></span>`)).join("")}</div></fieldset>
  ${skimAboutHtml(o.game)}
  <button type="button" class="sk-btn sk-go" data-do="begin" id="sk-begin"${held ? " disabled" : ""}>Start the skim</button>
  <details id="sk-gear"${c ? " open" : ""}><summary>Buffer ${buffer}, ${o.board === "any" ? "any board" : esc(Skims.BOARDS[o.board].name)}, ${o.own ? "your own dice" : "the app rolls"}</summary>
  <div class="sk-row"><label class="sk-field"><span>Buffer</span><select id="sk-buffer">${[0, 1, 2, 3].map(n => opt(n, `${n}${n === skim.gear ? ", from your gear" : ""}`, skim.buffer)).join("")}</select></label>
    <label class="sk-field"><span>Board</span><select id="sk-board">${opt("any", "Roll for it", o.board)}${Skims.BOARDS.map((b, i) => opt(i, b.name, o.board)).join("")}</select></label>
    <label class="sk-field"><span>Dice</span><select id="sk-own">${opt("0", "The app rolls", o.own ? 1 : 0)}${opt("1", "I’ll roll my own", o.own ? 1 : 0)}</select></label></div>
  ${checkHtml}</details>
  ${skimBoardFold()}${skimPaperFold()}`;
}

/* ── your own dice ── */
function skimPadHtml(){
  const a = skim.ask;
  return `<div class="sk-say" id="sk-say" tabindex="-1"><p><b>${esc(a.label)}</b><br>Roll ${a.n === 1 ? "1d10" : `${a.n}d10`}, then tap what you got.${a.n > 1 && a.got.length ? ` So far: ${a.got.join(", ")}.` : ""}</p></div>
  <div class="sk-pad">${Array.from({ length: 10 }, (_, i) => `<button type="button" class="sk-btn" data-die="${i + 1}" id="sk-die${i + 1}">${i + 1}</button>`).join("")}</div>
  ${a.got.length ? `<button type="button" class="sk-btn sk-quiet" data-do="undie" id="sk-undie">Take the last one back</button>` : ""}${a.kind === "SPIKE" ? "" : `<button type="button" class="sk-btn sk-quiet" data-do="unask" id="sk-unask">Not yet, go back</button>`}`;
}

/* ── the run ── */
const skimBtn = (type, text, small, on = true) => `<button type="button" class="sk-btn" data-act="${type}" id="sk-a-${type}"${on ? "" : " disabled"}>${text}${small ? `<small>${small}</small>` : ""}</button>`;
/* What ending the turn, or laying the cable, would do now: asked of the rules themselves. */
function skimEndCost(s){
  if (s.game !== "ghost" && s.game !== "hound") return "";
  const n = Skims.step(s, { type: "END" }).state, up = n.trace - s.trace, from = s.game === "ghost" ? "a grid" : "a hit";
  return `<small>${n.status === "BURNOUT" ? `You burn: ${up > 1 ? `+${up - 1} from ${from}, ` : ""}+1 for the turn` : up > 1 ? `+${up - 1} Trace from ${from}, +1 for the turn` : "Nothing hits you. +1 Trace for the turn"}</small>`;
}
const skimLaid = s => skim.run.pipe && Skims.step(s, { type: "PLACE", ...skim.run.pipe });
function skimLayCost(s){
  const n = skimLaid(s), has = c => n && n.events.some(e => e.code === c);
  return n ? `<small>${has("win") ? "Reaches the core" : has("zap") ? "Then dead cable burns" : has("surge") ? "Then a surge hits" : has("drag") ? "Then +1 Trace" : "No static"}${n.state.status === "BURNOUT" ? ". You burn" : ""}</small>` : "";
}
function skimActionsHtml(s){
  const run = skim.run, hunter = skimNames()[1], buf = s.buffer > 0, purge = skimBtn("PURGE", "Clear 1 Trace", "1 Buffer", buf && s.trace > 0);
  const end = `<button type="button" class="sk-btn sk-go" data-act="END" id="sk-a-END">End turn${skimEndCost(s)}</button>`;
  if (s.game === "packet") return skimBtn("BOOST", s.boost ? "+3 is ready" : "+3 to next packet", "1 Buffer", buf && !s.boost) + skimBtn("SWAP", "Swap the first two", "1 Buffer", buf && s.next + 1 < s.stack.length);
  if (s.phase === "ROLL") return `<button type="button" class="sk-btn sk-go" data-do="roll" id="sk-roll">Roll ${Skims.diceFor(s, "ROLL")}d10</button>` + (s.game === "hound" ? "" : purge);
  if (s.phase === "ASSIGN"){
    const both = [0, 1].map(i => {
      const n = Skims.step(s, { type: "ASSIGN", signal: i }), sig = s.dice[i], stat = s.dice[1 - i], has = c => n.events.some(e => e.code === c), burn = n.state.status === "BURNOUT";
      let good, bad;
      if (s.game === "split"){
        good = `<span class="sk-vh">Move with the ${sig}: </span>${sig <= 3 ? "1 node" : sig <= 7 ? "2 nodes" : sig <= 9 ? "1 node, and clear 1 Trace or erase a firewall" : "2 nodes, through firewalls"}`;
        bad = stat <= 4 ? "+1 Trace" : has("spike") ? "a firewall, where it’s dashed" : has("fizzle") ? "nothing lands" : has("hunted") ? `caught: +${n.state.trace - s.trace} Trace` : `${s.hunters.length > 1 ? `${hunter}s come` : `the ${hunter.toLowerCase()} comes`} at you, along the dots`;
      } else {
        good = `<span class="sk-vh">Lay the ${sig}: </span>${{ Straight: "A straight", Elbow: "An elbow", Cross: "A cross" }[Skims.pieceFor(sig)]}`;
        bad = stat <= Skims.RULES.circuit.clean[s.tier - 1] ? "nothing" : stat <= 5 ? "+1 Trace" : s.tier > 3 ? "a surge: burns dead cable or a random node" : "a surge: a firewall on a random node";
      }
      return `<button type="button" class="sk-btn sk-split" data-sig="${i}" id="sk-sig${i}"><span>${SkimArt.die(sig)}<span>${good}</span></span><span class="sk-hurt">${SkimArt.die(stat, true)}<span>${esc(bad[0].toUpperCase() + bad.slice(1))}${burn ? ". You burn" : ""}</span></span></button>`;
    }).join("");
    return both + (s.game === "split" ? `<button type="button" class="sk-btn" data-do="reroll" id="sk-reroll"${buf ? "" : " disabled"}>Roll both again<small>1 Buffer</small></button>` : "") + purge;
  }
  if (s.game === "ghost") return skimBtn("CLOAK", s.cloaked ? "Cloaked" : "Cloak", "1 action", s.ap >= 1 && !s.cloaked) + skimBtn("BUFFER_AP", "+1 action", "1 Buffer", buf) + purge + end;
  if (s.game === "hound") return `<button type="button" class="sk-btn" data-do="placing" id="sk-placing" aria-pressed="${run.placing}"${s.blocksLeft ? "" : " disabled"}>${run.placing ? "Pick a node" : "Drop a block"}<small>${s.blocksLeft} left</small></button>` + skimBtn("BUFFER_BLOCK", "+1 block", "1 Buffer", buf) + skimBtn("PHASE", s.phased ? "Phased" : "Phase, clear 1 Trace", "1 Buffer", buf && !s.phased) + end;
  if (s.game === "split") return (s.spoof ? skimBtn("SPOOF", "Clear 1 Trace", "Instead of erasing a firewall", s.trace > 0) : "") + purge + end;
  return `<button type="button" class="sk-btn" data-do="turn" id="sk-turn"${run.pipe && s.piece !== "Cross" ? "" : " disabled"}>Turn it</button><button type="button" class="sk-btn sk-go" data-do="lay" id="sk-lay"${run.pipe ? "" : " disabled"}>Lay it here${skimLayCost(s)}</button>` + purge;
}
/* The next thing to do, in a line. */
function skimNext(s){
  const run = skim.run;
  if (s.game === "packet") return `Send a packet at the ${s.stack[s.next]}.`;
  if (s.phase === "ROLL") return `Turn ${s.turn}. ${s.turn < 2 || s.game === "circuit" ? "" : s.keys.length ? `${skimMany(s.keys.length, "key")} to go, then the core. ` : "The core’s open. "}${s.game === "split" || s.game === "circuit" ? "Roll two dice, then choose which one hurts." : "Roll for actions."}`;
  if (s.phase === "ASSIGN") return `You rolled ${s.dice.join(" and ")}. Pick a pair: cyan is ${s.game === "circuit" ? "your cable, magenta is static" : "yours, magenta happens to you"}.`;
  if (s.phase === "ACT") return run.placing ? "Tap a node for the block." : skimIdle(s) ? skimIdleLine(s) : s.ap ? `${skimMany(s.ap, "action")} left.${s.turn < 2 ? " Tap a node to move there." : ""}` : `No actions left. ${s.blocksLeft ? "Drop a block" : "Spend Buffer"}, or end your turn.`;
  if (s.phase === "MOVE") return skimIdle(s) ? skimIdleLine(s) : `${s.moves ? `${skimMany(s.moves, "move")} left${s.slip ? "; firewalls don’t stop you" : ""}.${s.turn < 2 ? " Tap a node to move there." : ""}` : "No moves left."}${s.spoof ? ` You can clear 1 Trace${Object.values(Skims.targets(s)).includes("ERASE") ? " or erase the firewall next to you" : ""}.` : s.moves ? "" : " Clear Trace, or end your turn."}`;
  if (s.phase === "SPIKE") return "A surge. Roll for where it hits.";
  const x = s.stat <= Skims.RULES.circuit.clean[s.tier - 1] ? "nothing" : s.stat <= 5 ? "+1 Trace" : "a surge";
  return `${run.pipe ? s.piece === "Cross" ? "A cross joins every side. Lay it, or tap another node." : "Tap the node again to turn it, then lay it." : `Tap a node for the ${s.piece.toLowerCase()}.`} After that, static ${s.stat}: ${x}.`;
}
/* The board, with the key under it where one helps. */
function skimBoardHtml(s){
  const run = skim.run, A = SkimArt, hunter = skimNames()[1];
  const laid = s.phase === "PLACE" && skimLaid(s);
  const board = A.board(s, { q: run.turnBy, hits: Skims.targets(s, run.placing), trail: run.trail, draft: run.pipe, placing: run.placing, hunter: hunter.toLowerCase(), fresh: skim.fresh,
    axes: s.phase === "SPIKE", zap: ((laid || { events: [] }).events.find(e => e.code === "zap") || {}).at });
  const KEYS = {
    ghost: () => s.cloaked ? "Cloaked: no grid can see you this turn" : `<span>${A.NOW}Grid now: +1 to enter</span><span>${A.SOON}At turn’s end: +2</span>`,
    hound: () => s.phased ? "Phased: nothing can touch you this turn" : `<span>${A.RUN}Where ${s.hounds.length > 1 ? "they run" : "it runs"} at turn’s end: +2 if you’re on it</span>`,
    split: () => s.phase === "ASSIGN" && s.dice.some(d => d > 4) ? `<span>${A.die(7, true)}On the board: what that die would do</span>` : "",
  };
  return board + (Object.hasOwn(KEYS, s.game) && s.status === "ACTIVE" ? `<div class="sk-key">${KEYS[s.game]()}</div>` : "");
}
function skimPacketHtml(s){
  const over = s.status !== "ACTIVE";
  return `${SkimArt.corridor(s, skim.run.fate, skimNames()[0])}<div class="sk-hand">${s.hand.map((c, i) => {
    const n = over ? null : Skims.step(s, { type: "PLAY", card: i }), has = code => n && n.events.some(e => e.code === code), w = has("beat");
    return `<button type="button" class="sk-btn sk-card${w ? " sk-win" : ""}" data-card="${i}" id="sk-card${i}"${over ? " disabled" : ""}>${c}<small>${over ? "" : w ? has("scrub") ? "cracks it, clears 1" : "cracks it" : n.state.status === "BURNOUT" ? "burns you" : "+1 Trace"}</small></button>`;
  }).join("")}</div>`;
}
function skimEndHtml(s){
  const run = skim.run, T = Skims.TIERS, lost = s.status === "BURNOUT";
  const why = lost ? `${run.say} Trace hit ${s.maxTrace}.${run.tip ? ` Next time: ${SKIM_TIPS[run.tip]}` : ""}`
    : s.status === "WIN" ? `${T.win[s.tier - 1].toLocaleString("en-US")} for the win${s.held ? `, ${s.held * T.cache[s.tier - 1]} for ${skimMany(s.held, "cache")}` : ""}.`
    : s.points ? "You kept one cache." : "You left with nothing.";
  return `<div class="sk-end${lost ? " sk-lost" : ""}"><h3 tabindex="-1" id="sk-endhead">${{ WIN: "You’re in and out", BURNOUT: "Burned", OUT: "Jacked out" }[s.status]}</h3>
    <p><span class="sk-big">${s.points.toLocaleString("en-US")}</span> points</p><p>${esc(why)}</p>${skimTotalsHtml()}
    <div class="sk-acts"><button type="button" class="sk-btn sk-go" data-do="again" id="sk-again">Run another</button><button type="button" class="sk-btn" data-do="setup" id="sk-setup">Change the setup</button></div></div>`;
}
function skimRunHtml(){
  const run = skim.run, s = run.s, T = Skims.TIERS, g = Skims.GAMES.find(x => x.id === s.game), over = s.status !== "ACTIVE";
  const n = Math.min(s.trace, s.maxTrace);
  const count = (art, got, of, word) => `<span class="sk-got" role="img" aria-label="${got} of ${of} ${word}">${art.replace('class="ico"', `class="ico${got ? "" : " off"}"`)}<b>${got}<small>/${of}</small></b></span>`;
  const first = s.turn === 1 && !s.trace && !run.say;
  const rules = SkimWords.rules(s.game, s.tier, skimNames());
  return `<div class="sk-run sk-g-${s.game}">
    <div class="sk-hud"><h3>${esc(g.name)}, T${s.tier}</h3><span class="sk-dim sk-boardname">${esc(Skims.BOARDS[s.board].name)}</span>
      <div class="sk-meter" role="img" aria-label="Trace ${n} of ${s.maxTrace}"><span>Trace</span><div>${Array.from({ length: s.maxTrace }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div><b>${n}<small>/${s.maxTrace}</small></b></div>
      <div class="sk-kit"><span class="sk-got" role="img" aria-label="${s.buffer} Buffer"><span>Buffer</span><span class="sk-cells">${"<i></i>".repeat(s.buffer) || "<b>0</b>"}</span></span>${s.need ? count(SkimArt.KEY, s.got, s.need, "keys") : ""}${s.game !== "packet" ? count(SkimArt.CASE, s.held, 2, "caches") : ""}</div></div>
    <div class="sk-table">${s.game === "packet" ? skimPacketHtml(s) : skimBoardHtml(s)}</div>
    <div class="sk-right">${over ? skimEndHtml(s) : `<div class="sk-dock">${skim.ask ? skimPadHtml() : `<div class="sk-say" id="sk-say" tabindex="-1">${s.phase === "PLACE" ? SkimArt.held(s.piece, run.pipe ? run.pipe.rot + run.turnBy : 0) : skim.rolled ? SkimArt.die(skim.rolled) : ""}<p>${first ? `${esc(SkimWords.goal(s, skimNames()))}<br>` : run.say ? `<span class="sk-dim">${esc(run.say)}</span><br>` : ""}<b>${esc(skimNext(s))}</b></p></div><div class="sk-acts${s.phase === "ASSIGN" ? " sk-pairs" : ""}">${skimActionsHtml(s)}</div>`}</div>
      <div class="sk-acts sk-leave">${run.past.length && !skim.ask && (!skimIdle(s) || skimBurns(s)) ? `<button type="button" class="sk-btn sk-quiet" data-do="back" id="sk-back">Undo</button>` : ""}${skim.sure
        ? `<button type="button" class="sk-btn" data-act="JACK" id="sk-a-JACK">${s.held >= 2 ? `Leave with ${skimPts(T.cache[s.tier - 1])}` : "Leave with nothing"}${skimMine().streak ? `<small>Ends your streak of ${skimMine().streak}</small>` : ""}</button><button type="button" class="sk-btn sk-quiet" data-do="stay" id="sk-stay">Stay in</button>`
        : `<button type="button" class="sk-btn sk-quiet" data-do="jack" id="sk-jack">Jack out</button>`}</div>`}
      <details id="sk-rules"><summary>How it works</summary><ul>${rules.map(t => `<li>${esc(t)}</li>`).join("")}<li>Jack out: ${esc(SkimWords.OUT)}</li></ul></details></div></div>`;
}

/* ── on paper ── two pages, from the same numbers and words as the screen. Drawn into the print container (app.js printSkims). */
function skimGridSvg(b){
  const at = {}, add = ([x, y], t, wall) => (at[`${x},${y}`] = at[`${x},${y}`] || []).push([t, wall]);
  if (b){
    add([0, 4], "IN"); add([4, 0], "CORE");
    b.walls.forEach((p, i) => add(p, "W" + (i + 1), true)); b.keys.forEach((p, i) => add(p, "K" + (i + 1))); b.relays.forEach((p, i) => add(p, "R" + (i + 1)));
    b.caches.forEach(p => add(p, "C")); b.scanners.forEach((p, i) => add(p, "S" + (i + 1) + "↑→↓←"[p[2]]));
  }
  return `<svg viewBox="0 0 252 252" role="img" aria-label="${b ? esc(b.id) : "Blank grid"}">${Array.from({ length: 25 }, (_, i) => {
    const x = i % 5, y = Math.floor(i / 5), m = at[`${x},${y}`] || [], X = 1 + x * 50, Y = 1 + y * 50;
    return `<rect x="${X}" y="${Y}" width="50" height="50" fill="${m.some(t => t[1]) ? "#ddd" : "#fff"}" stroke="#777"/>${m.map(([t], j) => `<text x="${X + 25}" y="${Y + 30 + (j - (m.length - 1) / 2) * 16}" text-anchor="middle">${t}</text>`).join("")}`;
  }).join("")}<rect x="1" y="1" width="250" height="250" fill="none" stroke="#111" stroke-width="2"/></svg>`;
}
function skimSheetHtml(){
  const T = Skims.TIERS, R = Skims.RULES, W = SkimWords, five = f => [0, 1, 2, 3, 4].map(f).join(""), box = (n, c = "") => `<span class="p-skboxes ${c}">${"<i></i>".repeat(n)}</span>`;
  const range = i => `${i * 2 + 1}–${i * 2 + 2}`, name = id => Skims.GAMES.find(g => g.id === id).name;
  const game = id => `<h3>${range(Skims.GAMES.findIndex(g => g.id === id))}: ${esc(name(id))}</h3>${W.rules(id, 0, skimNames()).map(t => `<p>${esc(t)}</p>`).join("")}`;
  const head = first => `<tr><th>${first}</th>${five(i => `<th>T${i + 1}</th>`)}</tr>`;
  return `<div class="p-skim"><h2>CRANK skims</h2><p><i>${esc(skimText().introText)}</i></p>
    <div class="p-sktwo"><div><h3>Set up</h3>
      <p><b>1.</b> Pick a tier.</p>
      <p><b>2.</b> Roll 1d10 for the game (overleaf) and 1d10 for the board: ${Skims.BOARDS.map((b, i) => `${range(i)} is ${esc(b.id)}`).join(", ")}.</p>
      <p><b>3.</b> ${esc(W.BUFFER)}</p>
      <p><b>4.</b> ${esc(W.CHECK)}</p>
      <p><b>5.</b> Copy what the game uses onto the grid. Each square is a node. IN is the entry port, where you start. Move onto a key or a cache to take it.</p>
      <h3>Win, burn, or jack out</h3><p><b>Win:</b> ${esc(W.WIN)}</p><p><b>Burn:</b> ${esc(W.BURN)}</p><p><b>Jack out:</b> ${esc(W.OUT)}</p></div>
    <div><h3>Your run</h3><div class="p-skrun">${skimGridSvg(null)}</div><p><b>Trace</b> ${box(6)}</p><p><b>Buffer</b> ${box(3, "p-skround")}</p><p><b>Packets</b> ${box(6)}</p></div></div>
    <h3>Tiers</h3><table><thead><tr><th></th>${five(i => `<th>T${i + 1} ${esc(T.name[i])}</th>`)}</tr></thead><tbody>
      <tr><td>Win</td>${five(i => `<td>${T.win[i].toLocaleString("en-US")}</td>`)}</tr><tr><td>Each cache</td>${five(i => `<td>+${T.cache[i]}</td>`)}</tr><tr><td>Interface Difficulty</td>${five(i => `<td>${T.diff[i]}</td>`)}</tr></tbody></table>
    <h3>Score</h3><table class="p-skscore"><thead><tr><th>Game and tier</th><th>Won, burned or out</th><th>Points</th><th>Streak</th></tr></thead><tbody>${"<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>".repeat(8)}</tbody></table>
    <h3>Packet War stacks</h3><p>Cover the row and slide the cover along, so you only see the first two.</p><table><thead><tr><th></th>${Skims.BOARDS.map(b => `<th>${esc(b.id)}</th>`).join("")}</tr></thead><tbody>${five(i => `<tr><td>T${i + 1}</td>${Skims.STACKS[i].map(k => `<td>${k.join(" ")}</td>`).join("")}</tr>`)}</tbody></table></div>
  <div class="p-skim"><h2>The five games</h2><p>Numbers with slashes run T1 to T5. Speed is how many nodes a hunter-killer or ${esc(skimNames()[1].toLowerCase())} moves.</p><div class="p-skgames">${Skims.GAMES.map(g => game(g.id)).join("")}</div>
    <h3>Boards</h3><p>K is a key, C a cache, R a relay (Circuit Breach only), S a scanner and the way it starts (Ghost Sweep only). Use them in number order. W is a firewall: use the first few, as below. If a ${esc(skimNames()[1].toLowerCase())} starts on one, leave it off.</p>
    <table><thead>${head("Firewalls")}</thead><tbody>${["ghost", "hound", "split", "circuit"].map(k => `<tr><td>${esc(name(k))}</td>${five(i => `<td>${R[k].walls[i]}</td>`)}</tr>`).join("")}</tbody></table>
    <div class="p-skmaps">${Skims.BOARDS.map(b => `<div>${skimGridSvg(b)}<b>${esc(b.id)}</b> ${esc(b.name)}</div>`).join("")}</div></div>`;
}

/* ── drawing ── */
/* The thing to do next, for focus. */
function skimNextSpot(view){
  const s = skim.run && skim.run.s, q = sel => view.querySelector(sel);
  if (skim.sure && s) return q("#sk-a-JACK");
  if (s && s.status !== "ACTIVE") return q("#sk-endhead");
  if (skim.ask) return q("#sk-die1");
  return q("#sk-roll") || q("[data-card]:not([disabled])") || (s && Object.keys(Skims.targets(s, skim.run.placing)).length && q('.hot[tabindex="0"]')) || q("#sk-say") || q("#sk-begin:not([disabled])")
    || q("#sk-cb:not([disabled])") || q("#sk-ct");   // a passed check holds Start until one is picked
}
/* Redraws the box and puts focus where the player pressed (`focus`), or on the next step when that's gone. */
function skimDraw(focus){
  const view = skim.box.querySelector("#sk-view"), was = document.activeElement;
  const held = focus !== undefined ? focus : was && view.contains(was) ? was.id : "";
  const open = [...view.querySelectorAll("details[open]")].map(d => d.id);
  view.innerHTML = skim.run ? skimRunHtml() : skim.ask ? skimPadHtml() : skimSetupHtml();
  for (const id of open){ const d = view.querySelector("#" + id); if (d) d.open = true; }
  const s = skim.run && skim.run.s, over = s && s.status !== "ACTIVE";
  const same = held ? view.querySelector("#" + held) : null;
  let spot, told = false;
  if (over && !skim.shown){ skim.shown = true; spot = view.querySelector("#sk-endhead"); told = true; }
  else spot = same && !same.disabled && !(skim.sure && held === "sk-jack") ? same : held === "sk-stay" ? view.querySelector("#sk-jack") : skimNextSpot(view);
  if (spot){
    spot.focus({ preventScroll: true });
    if (spot.id === "sk-endhead" || spot.id === "sk-a-JACK") spot.scrollIntoView && spot.scrollIntoView({ block: "nearest" });
    if (spot.id === "sk-say") told = true;
  }
  /* read out what just happened, unless focus is about to do it */
  const run = skim.run, live = run && !over && !skim.ask;
  const laid = live && run.pipe ? ` ${s.piece} joins ${Skims.ports({ type: s.piece, rot: run.pipe.rot }).map(d => ["up", "right", "down", "left"][(d + run.turnBy) % 4]).join(" and ")}.` : "";
  const now = skim.ask ? `${skim.ask.label}${skim.ask.got.length ? ` So far: ${skim.ask.got.join(", ")}.` : ""}` : live ? `${run.say}${laid} ${skim.sure ? "Leave now?" : skimNext(s)}`.trim() : over ? `${run.say} ${s.points.toLocaleString("en-US")} points.`.trim() : "";
  if (now !== skim.heard){ skim.heard = now; skim.box.querySelector("#sk-live").textContent = told && live ? "" : now; }
}

/* ── tapping ── */
const SKIM_DO = {
  begin: () => { skim.run = null; skim.ask = null; skimBegin(); },
  again: () => { skim.run = null; skim.ask = null; skim.sure = false; skimBegin(); },
  setup: () => { skim.run = null; skim.ask = null; skim.sure = false; skim.lost = false; skimSave(); skimDraw("sk-begin"); },
  check: () => skimCheck(),
  addrun: () => skimAddPaper(),
  unadd: () => skimTakeBack(),
  sheet: () => printSkims(),
  cb: () => { skim.chk.pick = "buffer"; skimSave(); skimDraw("sk-cb"); },
  ct: () => { skim.chk.pick = "trace"; skimSave(); skimDraw("sk-ct"); },
  roll: () => skimRoll("ROLL"),
  reroll: () => skimRoll("REROLL"),
  unask: () => { skim.ask = null; skimSave(); skimDraw(""); },
  undie: () => { skim.ask.got.pop(); skimSave(); skimDraw("sk-undie"); },
  placing: () => { skim.run.placing = !skim.run.placing; skimSave(); skimDraw("sk-placing"); },
  back: () => skimUndo("sk-back"),
  jack: () => { skim.sure = true; skimDraw(""); skimSettle(); },
  stay: () => { skim.sure = false; skimDraw("sk-stay"); skimSettle(); },
  turn: () => { skim.run.pipe.rot = (skim.run.pipe.rot + 1) % 4; skimSave(); skimDraw("sk-turn"); skimMoves(() => SkimMotion.twist(skim.box)); },
  lay: () => skimAct({ type: "PLACE", at: skim.run.pipe.at, rot: skim.run.pipe.rot }, false, "sk-lay"),
};
function skimTap(b){
  if (!skim || b.disabled) return;
  const d = { ...b.dataset }, id = b.id;               // read before a redraw takes the button away
  if (d.die){
    const a = skim.ask;
    if (!a) return;
    a.got.push(+d.die);
    if (a.got.length < a.n){ skimSave(); skimDraw(id); return; }
    skim.ask = null;
    a.then(a.got);
    return;
  }
  if (d.do){ SKIM_DO[d.do](); return; }
  if (d.tier){ if (+d.tier !== skim.opts.tier) skim.chk = null; skim.opts.tier = +d.tier; skimSave(); skimDraw(id); return; }
  if (d.game){ skim.opts.game = d.game; skimSave(); skimDraw(id); return; }
  if (!skim.run || (skim.ask && d.act !== "JACK")) return;   // leaving needs no dice
  const s = skim.run.s;
  if (d.card !== undefined) skimAct({ type: "PLAY", card: +d.card }, false, id);
  else if (d.sig !== undefined) skimAct({ type: "ASSIGN", signal: +d.sig }, false, id);
  else if (d.act) skimAct({ type: d.act }, false, id);
  else if (d.cell){
    const type = Skims.targets(s, skim.run.placing)[d.cell];
    if (!type) return;                                  // a tap that does nothing draws nothing
    if (type !== "PLACE") return skimAct({ type, at: d.cell }, false, id);
    const pipe = skim.run.pipe, turned = pipe && pipe.at === d.cell && s.piece !== "Cross";
    if (pipe && pipe.at === d.cell) pipe.rot = (pipe.rot + 1) % 4;
    else {
      const grow = rot => Skims.power({ ...s, pipes: [...s.pipes.filter(p => p.k !== d.cell), { k: d.cell, type: s.piece, rot }] }).length;
      skim.run.pipe = { at: d.cell, rot: [0, 1, 2, 3].reduce((best, r) => grow(r) > grow(best) ? r : best, 0) };
    }
    skimSave();
    skimDraw(id);
    if (turned) skimMoves(() => SkimMotion.twist(skim.box));
  }
}
function skimClick(e){
  const b = e.target.closest("button, .tap");
  if (b) skimTap(b);
}
function skimKeys(e){                    // arrows walk the board; Enter or Space taps
  const on = e.target.closest && e.target.closest(".hot");
  if (on && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); if (on.classList.contains("tap")) skimTap(on); return; }
  const at = on && /^sk-c(\d+)$/.exec(on.id), go = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!at || !go) return;
  const i = +at[1], n = i + go;
  e.preventDefault();
  if (n < 0 || n > 24 || (Math.abs(go) === 1 && Math.floor(n / 5) !== Math.floor(i / 5))) return;
  skim.box.querySelector("#sk-c" + n).focus();
}
function skimChanged(e){
  if (!skim) return;
  const id = e.target.id, v = e.target.value, o = skim.opts;
  if (id === "sk-bonus"){ skim.bonus = Math.max(-99, Math.min(99, Math.round(+v) || 0)); return; }   // no redraw: it'd take the button being pressed
  if (id === "sk-ptier" || id === "sk-pheld" || id === "sk-pend"){ skim.paper[id.slice(4)] = id === "sk-pend" ? v : +v; return; }
  if (id === "sk-buffer") skim.buffer = Math.max(0, Math.min(3, Math.round(+v) || 0));
  else if (id === "sk-board") o.board = v === "any" ? "any" : +v;
  else if (id === "sk-own") o.own = v === "1";
  else return;
  skimSave();
  skimDraw(id);
}
