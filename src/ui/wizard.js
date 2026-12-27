// Creation wizard: the eight-step intake ledger + rail, every step's
// renderer, then its binders (bindMain, applyStep). Reads/writes the shared
// state and helpers declared in shared.js.

// ── Ledger ───────────────────────────────────────────────────────────
// WZ1: every move between steps, Continue, Back, Enter and the ledger alike, lands on the new step's title: the page at its top and the
// keyboard and a screen reader on the heading. The render drops focus on purpose (sameView), so it is set after it.
// `cont` is Continue's press (Enter's too), which Review prints from (Decision 380).
function goStep(i, cont){
  const to = Math.max(0, Math.min(STEPS.length-1, i));
  if (to!==S.step) wizMove = { from:S.step, to, cont:!!cont };
  S.step = to;
  S.maxReached = Math.max(S.maxReached, S.step);
  scrollPageTop(); update();
  const t=document.querySelector("#main h1.step-title");
  if (t){ t.tabIndex=-1; t.focus({ preventScroll:true }); }
}
// ── Step to step (Decision 380) ─────────────────────────────────────────
// What the beats remember, in the module and never saved. wizMove is the move goStep made, taken once by the next draw.
// wizWas is what the last draw showed: the character, the step, each row's mark, the bar's words and whether Continue
// was held. wizDraw is what this draw found, for the step list, which is drawn after the page.
// WZ3: wizKey is the row applyStep last changed, wizTap the control a click landed on and where it was, wizGroup true while
// wizAction's presses redraw, wizWatch the watcher for an Archetype's choices.
let wizMove=null, wizWas=null, wizDraw=null, wizTyped=false, wizKey=null, wizTap=null, wizGroup=false, wizWatch=null, wizLight=[];
function wizForget(){
  wizMove=wizWas=wizDraw=wizKey=wizTap=null; wizLight=[]; wizUnwatch();
  wizBacks=[]; wizMarks=wizHeld=null;
  if (wizToast && wizToast.el.isConnected) hideUndoToast();   // it goes with its page and its character
  wizToast=null;
}
// A redraw that starts with the keyboard in a text field is typing: nothing plays (a committed number is wizAction's). A click on a
// button is a press wherever the keyboard is (a + keeps it in a field holding a typed number, and its own part still plays).
const wizTyping = main => {
  const f=document.activeElement;
  return !!(!wizTap && f && main.contains(f) && f.matches('textarea, input:not([type]), input[type="text"], input[type="number"], input[type="search"]'));
};
// What was tapped, where it was, until the press ends: a press that redraws nothing can't move the page later. A button's
// press is its click. A checkbox's is its change, which comes after its click has ended, by the box or by its label. No other
// field's change touches the note: Chromium fires one inside a + 's click, as the redraw takes a typed box away.
const wizNote = (e, sel) => {
  const c = S.screen==="wizard" && e.target && e.target.closest && e.target.closest(sel);
  const key = c ? dataKey(c) : null;
  wizTap = key ? { key, top: c.getBoundingClientRect().top } : null;
};
document.addEventListener("click", e => wizNote(e, "#main button:not([data-tip])"), true);
document.addEventListener("click", () => { wizTap=null; });
const wizBox = e => !!e.target && e.target.type==="checkbox";
document.addEventListener("change", e => { if (wizBox(e)) wizNote(e, "#main input"); }, true);
document.addEventListener("change", e => { if (wizBox(e)) wizTap=null; });
// After the draw, filters and folds: the page goes as far as the tapped control moved, at once. Gone or hidden, it stays put.
function wizHold(main){
  const el = wizTap && main.querySelector(wizTap.key);
  if (!el || el.closest("[hidden]")) return;
  const dy = el.getBoundingClientRect().top - wizTap.top; if (dy) pageScrollBy(dy);
}
// Several presses in one action (a chip, a strip's rank) play once: what the page showed before the first, against what it
// shows after the last. The draws in between are quiet, and one more draw plays it. Typed, nothing plays.
function wizAction(fn){
  if (wizGroup || S.screen!=="wizard") return fn();
  const was = wizWas; let did = 0;
  wizGroup = true;
  try { did = fn(); } finally { wizGroup = false; }
  if (did && !wizTyped && was){ wizWas = was; update(); }
  else { wizKey = null; if (did) renderLedger(); }   // no last redraw, so the marks are compared here, once (Decision 392)
  return did;
}
// Before the page is swapped: the move to play, or whether a press made this redraw.
function wizBegin(main){
  if (wizGroup) return { was:null, move:null, press:false, quiet:true };
  const was = wizWas && wizWas.ch===S.ch ? wizWas : null;
  const move = was && wizMove && wizMove.to===S.step ? wizMove : null;
  wizMove = null;
  return { was, move, press: !move && !!was && was.step===S.step && !wizTyping(main) };
}
// What the bar shows, for the next draw to compare with.
function wizBar(main){
  const why=main.querySelector(".wiznav-why"), cont=main.querySelector('[data-nav="1"]');
  return { why, cont, words: why ? why.dataset.words || why.textContent : "", held: !!cont && cont.disabled };
}
// After the swap, never in the HTML a renderer returns: the classes that play (a redraw drops them with the nodes).
function wizPlay(main, d){
  const bar=wizBar(main), picks=wizPicks(main);
  wizWas = { ch:S.ch, step:S.step, words:bar.words, held:bar.held, states: d.was ? d.was.states : null,
    vit: vitalReads(S.ch), taken: new Set(picks.keys()), arch: S.ch.identity.archetype,
    bases: Object.fromEntries(D.stats.map(s=>[s.id, S.ch.stats[s.id].base])) };
  wizDraw = d;
  wizUnwatch();   // a redraw ends any choices still waiting
  paintArrow();
  if (d.quiet) return;
  const key = wizKey; wizKey = null;
  if (!d.move) wizHold(main);
  if (calm()) return;
  if (d.move){
    const dx = d.move.to>d.move.from ? "28px" : "-28px";
    const prints = d.move.cont && STEPS[S.step].id==="review";
    for (const el of main.children){
      if (el.classList.contains("wiznav")) continue;   // the bar stays still
      if (prints && el.classList.contains("review-block")){ printReview(el); continue; }
      el.style.setProperty("--wiz-dx", dx); el.classList.add("wiz-in");
    }
  } else if (d.press){
    // The count is hidden below 640px, so there a count that moved on its own changed no words.
    const wide = !window.matchMedia || window.matchMedia("(min-width:640px)").matches, seen = w => wide ? w : w.split("|")[0];
    if (bar.why && bar.words && seen(bar.words)!==seen(d.was.words)) bar.why.classList.add("beat-words");
    if (bar.cont && d.was.held && !bar.held) bar.cont.classList.add("beat-pulse");
    wizBeats(main, d.was, wizWas, picks, key);
  }
}

// ── Picks and points (Decision 383) ──
// What's selected on the page, by each card's or row's own heading.
function wizPicks(main){
  const seen=new Map(), out=new Map();
  for (const el of main.querySelectorAll(".card.selected, .pick.selected")){
    const h=el.querySelector("h2, h3"), t=h ? h.textContent.trim() : "", n=(seen.get(t)||0)+1;
    seen.set(t, n); out.set(t+"#"+n, el);
  }
  return out;
}
// The three creation pools, and Vitals' numbers in the order the rail draws them. Vitals draws from these, so a number can't
// be compared that isn't the one shown.
function vitalPools(ch){
  const sp=Engine.statPool(ch), kp=Engine.skillPool(ch), cp=Engine.cp(ch);
  return { stats: sp.total==null ? null : { left: sp.total-Engine.statSpent(ch), total: sp.total },
    skills: { left: kp.total-Engine.skillSpent(ch), total: kp.total }, cp: { left: cp.left, total: cp.budget } };
}
function vitalNums(ch){
  const der=Engine.derived(ch), hp=Engine.health(ch), t=Engine.statTable(ch), sfr=Engine.sfr(ch);
  const n=(key, name, v, pct)=>({ key, name, v, pct: !!pct });
  const out = D.stats.map(s=>n(s.id, s.id, t[s.id].value));
  out.push(n("TOL", "TOL", der.TOL), n("WILL", "WILL", der.WILL), n("SAN", "SAN", der.SAN, true), n("Health", "HP", hp.total),
    n("LUCK", "LUCK", D.resources.luck.startingValue + ch.trackers.luck.bonus));
  if (sfr && sfr.value!=null) out.push(n("SFR", "SFR", sfr.value));
  return out;
}
function vitalReads(ch){
  try { return ch && Engine.powerLevel(ch) ? { pools: vitalPools(ch), nums: vitalNums(ch) } : null; }
  catch(e){ return null; }
}
const signedNum = d => (d<0 ? "−" : "+") + Math.abs(d);
// The pool counts that moved. A pool's size never floats, nor a change of size alone, nor anything on Skills or the first Power Level.
function wizCounts(was, now, stepId){
  const counts={}; if (!now) return counts;
  for (const k of ["stats", "skills", "cp"]){
    const b=now.pools[k], a=was ? was.pools[k] : { left:0, total:0 };
    if (!a || !b) continue;
    const quiet = !was || stepId==="skills" || a.total-a.left === b.total-b.left;
    if (a.left!==b.left) counts["wz:"+k] = { from:a.left, to:b.left, quiet };
    if (a.total!==b.total) counts[`wz:${k}:max`] = { from:a.total, to:b.total, quiet:true };
  }
  return counts;
}
// The numbers that moved, each with its difference.
function wizMoved(was, now){
  if (!was || !now) return [];
  return now.nums.map(n=>{ const a=was.nums.find(x=>x.key===n.key); return Object.assign({ d: n.v-(a ? a.v : 0) }, n); }).filter(n=>n.d);
}
// What a row says it bought: more Skill Points, then Vitals' numbers, leaving out the row's own stat.
function wizSays(was, now, key){
  if (!was || !now) return "";
  const [kind, ...rest] = key.split("|");
  const own = kind==="stat" || kind==="focus" || kind==="wwbonus" ? rest[0] : kind==="boost" && rest[0]==="stat" ? rest.slice(1).join("|") : null;
  const parts=[], sk = now.pools.skills.total - was.pools.skills.total;
  if (sk) parts.push(`${signedNum(sk)} Skill Point${Math.abs(sk)===1 ? "" : "s"}`);
  for (const n of wizMoved(was, now)) if (n.key!==own) parts.push(`${signedNum(n.d)}${n.pct ? "%" : ""} ${n.name}`);
  return parts.join(" · ");
}
// A row's stepper, and the cell its print goes in: under a card's stepper, or over the end of a stat's description.
function wizRow(main, key){
  const b=main.querySelector(attrSel("data-step", key+"|1")), st=b && b.closest(".stepper");
  if (!st) return null;
  const row=st.closest(".alloc-row");
  // On a phone the name has no box (its description spans the row), so the print goes in the name's own line.
  const name = row && row.querySelector(".name");
  return { st, cell: st.closest(".pick") ? st.parentElement : name && (name.getClientRects().length ? name : name.querySelector(".name-line") || name) };
}
function wizTick(st, i=0){
  for (const el of st.querySelectorAll(".val, .rankbtn")){ el.classList.add("beat-tick"); el.style.animationDelay = (i*35)+"ms"; }
}
function wizBeats(main, was, now, picks, key){
  const stepId = STEPS[S.step].id, onSkills = stepId==="skills";
  if (!onSkills) for (const [k, el] of picks) if (!was.taken.has(k)) el.classList.add("beat-take");
  const counts = wizCounts(was.vit, now.vit, stepId);
  // playBeats runs last in update(), after Vitals is drawn, so Vitals' own numbers count too.
  if (Object.keys(counts).length) beatsNow = { counts, cells:[], host: wzHost };
  const row = key && wizRow(main, key);
  if (row){
    wizTick(row.st);
    const say = onSkills ? "" : wizSays(was.vit, now.vit, key);
    if (say && row.cell){
      const p=document.createElement("span");
      p.className="wz-print"; p.setAttribute("aria-hidden", "true"); p.textContent=say;
      row.cell.appendChild(p); setTimeout(()=>p.remove(), 1300);
    }
  } else if (!key && stepId==="stats"){
    D.stats.filter(s=>was.bases[s.id]!==now.bases[s.id]).forEach((s, i)=>{ const r=wizRow(main, "stat|"+s.id); if (r) wizTick(r.st, i); });
  }
  if (was.arch!==now.arch && now.arch) wizArrive(main);
  wizLight = wizMoved(was.vit, now.vit).map(n=>n.key);   // Vitals is drawn after the page: renderVitals lights them
}
// The float comes off the first of these that can be seen: the step's line, its jump bar, the phone's line of points, Vitals.
function wzHost(key){
  const main=$("main"), laid = main.getClientRects().length>0;   // a page with no layout (the tests') takes the first there is
  const places = [`#main .roll-entry [data-float="${key}"]`, `#main .jumpbar [data-float="${key}"]`, "#vitals .wz-line", `#vitals .vfull [data-float="${key}"]`];
  for (const sel of places){
    const host=document.querySelector(sel), num=host && host.querySelector(`[data-count="${key}"]`);
    if (!num) continue;
    if (!laid) return host;
    if (!num.getClientRects().length) continue;
    const r=num.getBoundingClientRect(), inMain=main.contains(host), bar=main.querySelector(".wiznav");
    const top = sel.includes(".roll-entry") ? pinnedFoot() : 0, bottom = window.innerHeight - (inMain && bar ? bar.offsetHeight : 0);
    if (r.top>=top && r.bottom<=bottom) return host;
  }
  return null;
}
// An Archetype's choices are below the screen as it's picked, so each prints or rises as it first comes above the bar.
function wizUnwatch(){ if (wizWatch){ wizWatch.disconnect(); wizWatch=null; } }
function wizArrive(main){
  const grid=main.querySelector('[data-todo="archetype"]');
  if (!grid || typeof IntersectionObserver!=="function") return;
  const els=[...main.querySelectorAll(".sect, .sub-sect, .pick, .card")].filter(el=>!grid.contains(el) && grid.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (!els.length) return;
  const bar=main.querySelector(".wiznav"), box=pageScroller(), inApp = box===$("app");
  wizWatch = new IntersectionObserver(found=>{
    let i=0;
    for (const f of found){
      if (!f.isIntersecting) continue;
      const el=f.target; wizWatch && wizWatch.unobserve(el);
      el.classList.remove("wz-wait");
      el.classList.add(el.matches(".sect, .sub-sect") ? "wz-head" : "wz-rise");
      el.style.animationDelay = (i++*60)+"ms";
    }
    // Everything above the bar counts, however far up, so one scrolled straight past isn't left waiting.
  }, { root: inApp ? box : null, rootMargin: `100000px 0px -${bar ? bar.offsetHeight : 0}px 0px` });
  els.forEach(el=>{ el.classList.add("wz-wait"); wizWatch.observe(el); });
}
// The name and barcode first, then each line of the block, 70ms apart.
function printReview(block){
  block.classList.add("beat-review");
  block.querySelectorAll(".kv > span").forEach((el, i)=>{ el.style.animationDelay = (.42 + Math.floor(i/2)*.07).toFixed(2)+"s"; });
}

// ── Change your mind (Decision 391) ─────────────────────────────────────
// A change of Archetype, Subtype or Classification keeps the whole character as it was, in the page only: never in S or the
// character. Newest last: { ch, json, name, words, rest }. `rest` is the character after the change without the archetype's
// own choices, so a later edit anywhere else ends the way back. wizToast is the wizard's toast and what it is about: an Undo's
// entry, or a Go there's steps. It goes when they do.
let wizBacks=[], wizToast=null;
const wzCopy = () => (D.appCopy||{}).changeMind || {};
const wizFill = (s, vars) => String(s||"").replace(/\{(\w+)\}/g, (m, k)=>vars && vars[k]!=null ? String(vars[k]) : m);
function wizRest(ch){
  const c=clone(ch);
  delete c.meta; delete c.identity.archetype; delete c.archetypeChoices; delete c.powers; delete c.trackers.panel;
  c.advantages=c.advantages.filter(a=>a.source!=="natural");
  return JSON.stringify(c);
}
function wizBackNow(){
  const e=wizBacks[wizBacks.length-1];
  if (e && e.ch===S.ch && e.rest===wizRest(S.ch)) return e;
  wizBacks=[]; return null;
}
// What the old choice is called, to say what went. No archetype, or a Custom with no Classification yet, has no name:
// changeMind.none holds its three whole lines.
function wizOldName(kind){
  const ch=S.ch, a=Engine.archetype(ch), own=a ? Engine.archetypeContent(ch).name : "";
  if (kind==="spec"){ const o=((a||{}).specialization||{}).options; const was=(o||[]).find(x=>x.id===ch.archetypeChoices.specialization[0]); return was ? was.name : own; }
  if (kind==="cls"){ const c=Engine.classification(ch); return c ? c.name : ""; }
  return own;
}
const wizWrote = ch => {
  const w=ch.archetypeChoices.writeIn||{};
  return !!(w.name || w.description || w.classification || w.classificationText || (w.mechanics||[]).length
    || [w.pools, w.traits, w.vulnerabilities, ch.powers].some(rows=>(rows||[]).length));
};
const wizSay = (key, name, vars) => wizFill((name ? wzCopy() : wzCopy().none||{})[key], { name, ...vars });
// What a change took, in words, what takes longest to redo first.
function wizLost(before, after){
  const C=wzCopy(), b=before.archetypeChoices, a=after.archetypeChoices, words=[];
  const count=(key, n, label)=>{ if (n>0) words.push(wizFill(C[key][n===1 ? 0 : 1], { n, label })); };
  const sum=o=>Object.values(o||{}).reduce((t,v)=>t+(Number(v)||0), 0);
  const rows=c=>Object.values(c.panelData||{}).reduce((t,r)=>t+(Array.isArray(r) ? r.length : 0), 0);
  const rolled=c=>Object.values(c.archetypeChoices.rolls).filter(v=>v!=null).length;
  const free=c=>c.archetypeChoices.naturalAdvantages.reduce((t,n)=>t+n.rank, 0);
  const bought=c=>c.advantages.filter(x=>x.source!=="natural").map(x=>x.id);
  const picked=o=>Object.values(o||{}).filter(v=>v && (typeof v!=="object" || Object.values(v).some(Boolean))).length;
  const kept=new Set(bought(after));
  count("spells", rows(before)-rows(after));
  if (wizWrote(before) && !wizWrote(after)) words.push(C.wrote);
  count("basePowers", sum(b.basePowers)-sum(a.basePowers));
  count("boughtRanks", sum(b.powerCp)+sum(b.disciplines)-sum(a.powerCp)-sum(a.disciplines));
  count("rolls", rolled(before)-rolled(after));
  count("focusPoints", sum(b.focusAllocation)-sum(a.focusAllocation));
  count("statBonusPoints", sum(b.statBonusAllocation)-sum(a.statBonusAllocation));
  count("freeRanks", free(before)-free(after));
  count("advantages", bought(before).filter(id=>!kept.has(id)).length);
  count("focusedSkills", b.focusedSkillPicks.length-a.focusedSkillPicks.length);
  count("choices", picked(b.optionPicks)-picked(a.optionPicks));
  const old=D.archetypes.find(x=>x.id===before.identity.archetype)||{};
  if (b.origin && !a.origin) words.push(wizFill(C.origin, { label:(old.origin||{}).label||"Origin" }));
  // A new Subtype in place of the old one isn't a loss; a new Archetype is.
  if (before.identity.archetype!==after.identity.archetype && b.specialization.length){
    const n=b.specialization.length, label=(old.specialization||{}).label;
    words.push(wizFill(C.subtype[n>1 ? 1 : 0], { n, label }));
  }
  return words;
}
const wizList = words => words.length>3 ? words.slice(0,3).join(", ")+wzCopy().more : joinAnd(words);
// update() with any note about a reopened step held back, so the press says one thing.
function wizRedraw(){
  wizHolding=true;
  try { update(); } finally { wizHolding=false; }
  const note=wizHeld; wizHeld=null; return note;
}
// A press that can clear picks. The dead list goes first, so a change that drops a bought Advantage can't be taken for an edit.
function wizChange(name, fn){
  const ch=S.ch; wizBackNow();
  const json=JSON.stringify(ch);
  fn();
  const lost=wizLost(JSON.parse(json), ch);
  const entry=lost.length ? { ch, json, name, words:wizList(lost), rest:wizRest(ch) } : null;
  if (entry) wizBacks.push(entry);
  const note=wizRedraw();
  if (!entry){ if (note) wizSayNote(note); return; }
  const C=wzCopy();
  wizToastShow(wizSay("cleared", name, { list:entry.words }) + (note ? " "+note.words : ""), { label:C.undo, run:()=>wizUndo(entry, true) }, entry);
}
function wizToastShow(msg, act, entry, steps){
  notice(msg, act);
  wizToast={ el:document.querySelector("#undotoast .toast-msg"), entry, steps };
}
// Last in, first out, and the whole character. The object is emptied and refilled in place: the handlers hold it.
function wizUndo(entry, fromToast){
  // A number still in its field is saved first. A finger's tap reaches here before the field's own commit, which a mouse's
  // press lets run: a number on another step ends the way back either way.
  const typed=[...$("main").querySelectorAll("[data-val]")].find(f=>f.value!==f.defaultValue);
  if (typed) commitTyped(typed);
  if (wizBackNow()!==entry) return;
  wizBacks.pop();
  const ch=S.ch, old=JSON.parse(entry.json);
  Object.keys(ch).forEach(k=>delete ch[k]);
  Object.assign(ch, old);
  S.natAll=false; S.specAll=false;
  const note=wizRedraw(), C=wzCopy();
  wizToastShow(wizSay("undone", entry.name) + (note ? " "+note.words : ""), note ? wizGo(note) : undefined, null, note && note.steps);
  // The toast's own button has gone, and the redraw took the heading focus landed on (W47).
  const at=document.activeElement;
  if (fromToast && (!at || at===document.body)) toastLanding();
}
// The way back under the archetype cards, while there is one.
function wizBackHtml(){
  const e=wizBackNow(), C=wzCopy();
  return e ? `<div class="wiz-back"><p>${esc(wizSay("setAside", e.name, { list:e.words }))}</p><button type="button" class="btn sm" data-wizback>${esc(C.undo)}</button></div>` : "";
}

// ── A step reopened says so (Decision 392) ──
// The marks last drawn, for this character on this step. A ✓ that is now a ! was broken by the press that redrew it.
let wizMarks=null, wizHeld=null, wizHolding=false;
const wizInText = () => wizTyping($("main")) && !document.activeElement.matches("[data-val]");
function wizMarked(states){
  if (wizGroup) return;   // a chip's presses are compared once, after the last
  const was=wizMarks; wizMarks={ ch:S.ch, step:S.step, states };
  if (!was || was.ch!==S.ch || was.step!==S.step || (!wizTyped && wizInText())) return;
  const broke=states.flatMap((st, i)=>st==="attn" && was.states[i]==="done" ? [i] : []);
  if (!broke.length) return;
  const note=wizBroke(broke);
  if (wizHolding) wizHeld=note; else wizSayNote(note);
}
function wizBroke(steps){
  const C=wzCopy();
  const words = steps.length===1
    ? wizFill(C.broke, { step:STEPS[steps[0]].short, problem:Engine.validate(STEPS[steps[0]].id, S.ch).find(x=>x.level==="error"||x.level==="warn").msg })
    : wizFill(C.brokeMany, { steps:joinAnd(steps.map(i=>STEPS[i].short)) });
  return { words, step:steps[0], steps };
}
// Go there belongs to the character it was said about.
function wizGo(note){
  const ch=S.ch;
  return { label:wzCopy().goThere, run:()=>{ if (S.ch===ch && S.screen==="wizard") goStep(note.step); } };
}
const wizSayNote = note => wizToastShow(note.words, wizGo(note), null, note.steps);

// ── The bar names what's next (Decision 381) ──
// The first to-do whose place is on the page, in the page's order; with none there, the first that names another step.
function nextTodo(issues){
  const main=$("main"), todos=issues.filter(i=>i.todo && typeof i.at==="string" && typeof i.short==="string");
  let best=null, bestEl=null;
  for (const i of todos){
    const el = main && main.querySelector(attrSel("data-todo", i.at));
    if (el && (!bestEl || bestEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)){ best=i; bestEl=el; }
  }
  return best || todos.find(i=>i.step) || null;
}
// Once the page is in, "N left to do" becomes the name of the next thing: it is the page that says which comes first.
function paintNext(main){
  const why=main.querySelector(".wiznav-why"), st=STEPS[S.step]; if (!why || !st) return;
  const errs=Engine.validate(st.id, S.ch).filter(i=>i.level==="error");
  if (!errs.length || !errs.every(i=>i.todo)) return;
  const t=nextTodo(errs); if (!t) return;
  const n=errs.length;
  why.outerHTML = `<button type="button" class="wiznav-why wiznav-next" data-next-at="${esc(t.at)}" data-next-step="${esc(t.step||"")}" data-words="${esc(t.short+"|"+n)}"><span class="next-name">${esc(t.short)}</span>&nbsp;<span class="next-arrow" aria-hidden="true">↓</span>${
    n>1 ? `<span class="next-count" aria-hidden="true"> · ${esc(copy("leftCount").replace("{n}", n))}</span><span class="sr-only">. ${esc(copy("leftToDo").replace("{n}", n))}</span>` : ""}</button>`;
}
// How far down the screen what's pinned at the top reaches: the header, the phone's line of points and a sticky jump bar.
function pinnedFoot(){
  let foot=0;
  const pin = el => {
    if (!el) return;
    const cs=getComputedStyle(el);
    if (cs.position==="sticky" || cs.position==="fixed") foot=Math.max(foot, (parseFloat(cs.top)||0) + el.offsetHeight);
  };
  pin(document.querySelector("header.top"));
  const rail=document.querySelector("aside.vitals"), line=rail && rail.querySelector(".vstrip");
  if (line && getComputedStyle(line).display!=="none") pin(rail);
  pin(document.querySelector("#main .jumpbar.sticky"));
  return foot;
}
// The arrow follows the page's scroll: ↓, ↑ when the place is above the screen, ← for an earlier step.
function paintArrow(){
  if (S.screen!=="wizard") return;
  const b=document.querySelector("#main .wiznav-next"); if (!b) return;
  const i=STEPS.findIndex(s=>s.id===b.dataset.nextStep);
  let arrow="↓";
  if (i>=0 && i<S.step) arrow="←";
  else {
    const el=$("main").querySelector(attrSel("data-todo", b.dataset.nextAt));
    if (el && el.getClientRects().length && el.getBoundingClientRect().bottom <= pinnedFoot()) arrow="↑";
  }
  const a=b.querySelector(".next-arrow"); if (a && a.textContent!==arrow) a.textContent=arrow;
}
document.addEventListener("scroll", paintArrow, { capture:true, passive:true });
window.addEventListener("resize", paintArrow);
// A press on the name: its place just under everything pinned, the keyboard on its control. From Review it goes to the step first.
function goToTodo(at, step){
  const i=STEPS.findIndex(s=>s.id===step);
  if (i>=0 && i!==S.step) goStep(i);
  const main=$("main"), find=()=>main.querySelector(attrSel("data-todo", at));
  let el=find(); if (!el) return;   // not marked there: the step's title, which goStep has focused
  // A filter hides a list's rows, never the list, so a pool's place can be a list with nothing showing. Asked only with a
  // filter on: a folded list shows nothing either, and clearing for it would redraw over the move's glide.
  const on = STEPS[S.step] && STEPS[S.step].id==="skills" ? !!S.skillFilter : !!(S.cpFilter || S.cpHeld);
  const filtered = x => !!x.closest("[hidden]") || (x.matches("[data-filterable]") && ![...x.querySelectorAll(".pick, .alloc-row")].some(r=>!r.hidden));
  if (on && filtered(el)){ S.skillFilter=""; S.cpFilter=""; S.cpHeld=false; update(); el=find(); if (!el) return; }
  // The first control that wouldn't take something back: in the place's own section, not already chosen and not a "−".
  // With none there, the first control at or after the mark.
  const after=(a, b)=>a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
  const end=[...main.querySelectorAll(".sect, [data-todo]")].find(x=>x!==el && !el.contains(x) && after(el, x));
  const usable=[...main.querySelectorAll("input, select, textarea, button")].filter(c=>
    (c===el || el.contains(c) || after(el, c)) && !c.disabled && c.tabIndex>=0 && !c.matches("[data-fold]") && !c.closest(".wiznav, [hidden]"));
  const fresh=usable.filter(c=>(!end || after(c, end)) && c.getAttribute("aria-pressed")!=="true" && c.textContent.trim()!=="−");
  let got=null;
  for (const c of [...fresh, ...usable]){
    c.focus({ preventScroll:true });
    if (document.activeElement===c){ got=c; break; }   // a field CSS hides (a phone's skill number) can't take it
  }
  const now=pageScrollTop(), foot=pinnedFoot()+8;
  let to=el.getBoundingClientRect().top + now - foot;
  if (got){   // further down only as far as it takes to show the control above the bar
    const r=got.getBoundingClientRect(), bar=main.querySelector(".wiznav");
    const room=window.innerHeight - (bar ? bar.offsetHeight : 0) - 8;
    to=Math.min(Math.max(to, r.bottom + now - room), Math.max(to, r.top + now - foot));
  }
  pageScrollTo(to, calm());
}

// WZ1: up to 1060px the ledger is one line that scrolls sideways. The step you're on is put mid-line when it changes, and only then:
// a redraw on the same step leaves the line where the player scrolled it. After a move it slides there, timed by the app
// (the browser's own smooth scroll began late); a finger, wheel or pointer on the line ends it.
let ledgerStep = null, ledgerSlide = null;
function showActiveStep(el, slide){
  if (ledgerStep===S.step){ if (ledgerSlide){ el.scrollLeft=ledgerSlide.to; ledgerSlide=null; } return; }
  ledgerStep = S.step; ledgerSlide = null;
  const a=el.querySelector(".step-row.active"); if (!a) return;
  const n=el.getBoundingClientRect(), r=a.getBoundingClientRect(), from=el.scrollLeft||0;
  let to = from + r.left - n.left - (n.width - r.width)/2;
  const max = el.scrollWidth - el.clientWidth; if (max>0) to = Math.max(0, Math.min(to, max));
  if (!slide || to===from || typeof requestAnimationFrame!=="function"){ el.scrollLeft = to; return; }
  if (!el.dataset.slides){
    el.dataset.slides="1";
    ["pointerdown","wheel","touchstart"].forEach(ev=>el.addEventListener(ev, ()=>{ ledgerSlide=null; }, { passive:true }));
  }
  const mine = ledgerSlide = { to }; let t0=null;
  const step = now => {
    if (ledgerSlide!==mine) return;
    if (t0===null) t0=now;
    const k=Math.min(1, (now-t0)/320);
    el.scrollLeft = from+(to-from)*(1-Math.pow(1-k, 3));
    if (k<1) requestAnimationFrame(step); else ledgerSlide=null;
  };
  requestAnimationFrame(step);
}
// The marker starts on the row it last sat on and slides: down the list, or along the line.
function slideMark(rows, from){
  const a=rows[S.step], b=rows[from], mark=a && a.querySelector(".ledger-mark"); if (!mark || !b) return;
  const set=(k, v)=>mark.style.setProperty(k, v);
  set("--mk-dx", (b.offsetLeft-a.offsetLeft)+"px"); set("--mk-dy", (b.offsetTop-a.offsetTop)+"px");
  set("--mk-sx", String(a.offsetWidth ? b.offsetWidth/a.offsetWidth : 1)); set("--mk-sy", String(a.offsetHeight ? b.offsetHeight/a.offsetHeight : 1));
  mark.classList.add("beat-slide");
}
// A passed step with open warnings (e.g. unspent Skill Points) used
// to render the same ✓ as one with nothing left to fix. "done" now means no
// errors AND no warnings; a reached step that still has warnings is its own
// "attn" state, and the callout jumps back to the first one. Every step up to the
// furthest reached is marked, ahead as well as behind, except the current one and
// Review, which repeats every other step's problems (Decision 392).
function renderLedger(){
  const el = $("ledger");
  const d = wizDraw; wizDraw = null;   // taken once: a redraw of the list alone plays nothing
  if (S.screen!=="wizard"){ ledgerStep = null; ledgerSlide = null; wizForget(); }
  if (S.screen==="sheet"){ el.innerHTML=""; return; }   // nav moved to the top tab bar
  if (S.screen!=="wizard"){ el.innerHTML=""; return; }
  let firstAttn = -1, attnCount = 0;
  const states = [];
  const rows = STEPS.map((st,i)=>{
    let state = "";
    if (i <= S.maxReached && i !== S.step && st.id !== "review"){
      const flagged = Engine.validate(st.id,S.ch).some(x=>x.level==="error"||x.level==="warn");
      state = flagged ? "attn" : "done";
      if (flagged){ attnCount++; if (firstAttn<0) firstAttn=i; }
    }
    states.push(state);
    const icon = state==="attn" ? "!" : state==="done" ? "✓" : st.n;
    const cls = ["step-row", i===S.step?"active":"", state].join(" ");
    const dis = i>S.maxReached ? "disabled":"";
    const mark = i===S.step ? `<i class="ledger-mark" aria-hidden="true"></i>` : "";
    const said = state ? `<span class="sr-only"> ${esc(state==="done" ? wzCopy().finished : wzCopy().again)}</span>` : "";
    return `<button class="${cls}" data-goto="${i}" ${dis}><span class="n">${icon}</span>${esc(st.short)}${said}${mark}</button>`;
  }).join("");
  const callout = attnCount ? `<button class="ledger-callout" data-goto="${firstAttn}">
    ⚠ ${attnCount} step${attnCount>1?"s":""} could still use a second look</button>` : "";
  el.innerHTML = `<h2>Intake Ledger</h2>` + rows + callout;
  el.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>goStep(Number(b.dataset.goto)));
  const plays = !!d && !calm(), list = el.querySelectorAll(".step-row");
  if (plays && d.move) slideMark(list, d.move.from);
  // A ✓ or ! that is new, by a move or a press, stamps.
  if (plays && (d.move || d.press) && d.was && d.was.states)
    states.forEach((st, i)=>{ if (st && st!==d.was.states[i]) list[i].querySelector(".n").classList.add("beat-stamp"); });
  if (wizWas) wizWas.states = states;
  // A way back that has ended, or a step that is mended, takes its toast with it, before this press says anything of its own.
  const back = wizBackNow();
  if (wizToast && wizToast.el.isConnected && ((wizToast.entry && back!==wizToast.entry) || (wizToast.steps && wizToast.steps.some(i=>states[i]!=="attn")))) hideUndoToast();
  wizMarked(states);
  showActiveStep(el, plays && !!d.move);
  toastAboveFoot();   // the redraw may have moved the bar from under a toast
}

// ── Vitals rail ──────────────────────────────────────────────────────
// The rail is the wizard's live readout only. Once locked, the sheet hides it
// and uses the horizontal vitals bar (sheetVitalsBar) instead.
// Below 1060px the full rail would push the step off the screen, so the rail
// is one sticky line of what's left to spend, and Vitals opens the whole rail
// in the sheet's flyout (Decision 161). Both are drawn; the CSS shows one.
function renderVitals(){
  const el = $("vitals");
  if (!S.ch || S.screen==="sheet"){ el.innerHTML=""; return; }
  el.innerHTML = wizardStripHtml(S.ch) + `<div class="vfull"><h2>Vitals</h2>${wizardRailHtml(S.ch)}</div>`;
  el.querySelectorAll("[data-wiz-vitals]").forEach(b=>b.onclick=()=>{ S.vitalsOpen=true; renderDrawer(); });
  for (const k of wizLight){ const v=el.querySelector(`[data-vit="${k}"]`); if (v) v.classList.add("beat-lit"); }
  wizLight=[];
}
// The one line: the points left in each creation pool, which is what a
// player is spending, then the way to everything else.
function wizardStripHtml(ch){
  const pill=(k,v,over)=>`<div class="vpill${over?" danger":""}"><span class="vtext"><span class="vk">${k}</span><span class="vv">${v}</span></span></div>`;
  // The line scrolls sideways and clips, so a float off it hangs under this box instead (WZ3).
  let h = `<div class="wz-line"><div class="vstrip" aria-label="Points left">`;
  if (Engine.powerLevel(ch) && !ch.creation.locked){
    const pools=vitalPools(ch);
    // W152: an overspent pool reads with a true minus (numText, as the sheet's numbers do), not a hyphen.
    const count = (k, p) => `${countHtml("wz:"+k, numText(p.left))}<small>/${countHtml(`wz:${k}:max`, numText(p.total))}</small>`;
    h += pools.stats ? pill("Stats", count("stats", pools.stats), pools.stats.left<0) : pill("Stats", "roll "+esc(Engine.statPool(ch).rollDie));
    h += pill("Skills", count("skills", pools.skills), pools.skills.left<0);
    h += pill("CP", count("cp", pools.cp), pools.cp.left<0);
  }
  return h + `<button type="button" class="vpill toggle" data-wiz-vitals aria-haspopup="dialog" aria-label="Open full vitals"><span class="vtext"><span class="vk">Vitals</span><span class="vv"><span class="vv-word">View </span>▸</span></span></button></div></div>`;
}
// Everything the rail shows, for the rail beside the step and for the flyout.
function wizardRailHtml(ch){
  const pl=Engine.powerLevel(ch), a=Engine.archetype(ch);
  const hp=Engine.health(ch), t=Engine.statTable(ch);
  const locked = ch.creation.locked;
  let h = `<div class="vgroup">
    <div class="vname">${esc(charName(ch, "—"))}</div>
    <div class="vsub">${a?esc(a.name):"no archetype"} · ${pl?esc(pl.name):"no power level"}</div></div>`;
  // Decision 274: before a Power Level there is nothing to count, so the rail says so in one line, not a column of dashes.
  if (!pl && !locked) return h + `<div class="vgroup"><div class="vsub vempty">${esc(copy("railEmpty"))}</div></div>`;
  if (pl && !locked){
    const pools=vitalPools(ch);
    const row = (label, k, p, cls) => vrow(label, p ? countHtml("wz:"+k, numText(p.left))+" / "+countHtml(`wz:${k}:max`, numText(p.total)) : "roll "+esc(Engine.statPool(ch).rollDie),
      p && p.left<0 ? "over" : cls, "", "", { float:"wz:"+k });
    h += `<div class="vgroup">`;
    h += row("Stat Points", "stats", pools.stats, "");
    h += row("Skill Points", "skills", pools.skills, "");
    h += row("Character Pts", "cp", pools.cp, "gold");
    h += `</div>`;
  }
  if (locked){
    // Condition readout — current values, computed maxima
    const pain=Engine.painState(ch), luck=Engine.luckState(ch), san=Engine.sanState(ch);
    const ip=Engine.ipState(ch), ms=Engine.milestoneState(ch);
    h += `<div class="vgroup">`;
    h += vrow("HP", pain.hpLeft+" / "+hp.total, pain.down?"over":"hp", "", "", {});
    h += vrow("Pain", pain.down?"DOWN":"Lv "+pain.level+(pain.level?" ("+signed(pain.skillPenalty)+" skill)":""), pain.level?"over":"", "", "", {});
    h += vrow("SAN", san.current+" / "+san.max+"%", san.band?"over":"", "", "", {});
    h += vrow("LUCK", luck.current+" / "+luck.max, luck.current===0?"over":"gold", "", "", {});
    const sfr = Engine.sfr(ch);
    if (sfr && sfr.value!=null) h += vrow("SFR", Math.max(0,sfr.value-(ch.trackers.sfr.spent||0))+" / "+sfr.value, "", "", "", {});
    h += vrow(CR, numText(ch.trackers.credits.current), "gold", "", "", {});
    h += `</div><div class="vgroup">`;
    h += vrow("IP", numText(ip.available), ip.available<0?"over":"", "", "", {});
    h += vrow("Milestone Pts", ms.mp, "", "", "", {});
    h += `</div>`;
  }
  // Before any Stat Point is spent the stats are only their floor, so the
  // rail says "not yet" rather than a score nobody chose (Decision 161).
  const unset = !locked && Engine.statSpent(ch)===0 && D.stats.every(s=>t[s.id].value===ch.stats[s.id].base);
  const dash = "&mdash;";
  const nums = Object.fromEntries(vitalNums(ch).map(n=>[n.key, n]));
  const lit = (k, v, cls="", ico="") => vrow(k, v, cls, ico, "", { vit:k });
  h += `<div class="vgroup">` + D.stats.map(s=>
    lit(s.id, unset ? dash : nums[s.id].v+" ("+modText(t[s.id].mod)+")", "", s.id)).join("") + `</div>`;
  h += `<div class="vgroup">`;
  // Decision 393: each of these names a word, so its label opens the rule (the rail and the Vitals drawer).
  const named = (id, label, v, cls="", ico="") => vrow(soloTermHtml(id, label), v, cls, ico, "", { vit:label });
  h += named("TOL", "TOL", unset?dash:nums.TOL.v, "", "TOL") + named("WILL", "WILL", unset?dash:nums.WILL.v, "", "WILL");
  if (!locked){
    h += named("SAN", "SAN", unset?dash:nums.SAN.v+"%", "", "SAN");
    h += named("health-levels", "Health", unset?dash:hp.levels+" HL · "+nums.Health.v+" HP", "hp");
    h += named("LUCK", "LUCK", nums.LUCK.v);
    const sfr = Engine.sfr(ch);
    if (nums.SFR) h += lit("SFR", nums.SFR.v+(sfr.rou!=null ? " · RoU "+sfr.rou : ""));
  }
  h += `</div>`;
  return h;
}

// ── Wizard-only widgets ──────────────────────────────────────────────
// `name` is what the row changes ("Body", "Handguns"): the buttons read
// "Raise Body", and announceStep() reads it back with the new value (W59).
// `up` is the + button's verb: "Learn" for a power not held yet (W59), "Raise" otherwise.
// J3 (W121): the value is a field keyed as its buttons are (data-val). Typing a whole number commits it
// through the same press the buttons make (typedCommit, below); the field's own text is never the truth.
function stepper(val, dataAttr, downOk, upOk, name, up = "Raise", mid = ""){
  const n = esc(name);
  return `<div class="stepper" data-name="${n}">
    <button data-step="${dataAttr}|-1" ${downOk?"":"disabled"} aria-label="Lower ${n}">−</button>
    <input class="val" type="text" inputmode="numeric" pattern="-?[0-9]*" autocomplete="off" data-val="${dataAttr}" value="${val}" aria-label="${n}">${mid}
    <button data-step="${dataAttr}|1" ${upOk?"":"disabled"} aria-label="${esc(up)} ${n}">+</button></div>`;
}
// Q1 (Decision 332): quick-set chips, drawn from 640px up (CSS). 0, 2, 4 and the row's cap, each value once and none
// above the cap. A press steps the row through the buttons' own presses (stepTo), as a typed number does.
let freshKey = null;   // the stepper field whose click just gave it focus (select on focus, below)
const quickValues = cap => [...new Set([0, 2, 4, cap])].filter(v => v<=cap);
function quickSet(key, name, rank, cap){
  const n = esc(name);
  return `<div class="qset" role="group" aria-label="Set ${n}">${quickValues(cap).map(v=>
    `<button type="button" class="qchip" tabindex="-1" data-qset="${esc(key)}|${v}" aria-pressed="${v===rank}" aria-label="Set ${n} to ${v}">${v}</button>`).join("")}</div>`;
}
// WZ4 (Decisions 378 and 404): on a phone a skill's and a stat's number is a button (CSS shows it below 640px and hides the field, which stays
// in the page for stepTo, pressKey and announceField). It opens a strip of every rank from 0 to the row's cap.
function rankButton(key, name, rank, what = "rank"){
  return `<button type="button" class="rankbtn" data-ranks="${esc(key)}" aria-expanded="${S.rankOpen===key}" aria-label="${esc(name)}, ${what} ${rank}. Pick a ${what}">${rank}</button>`;
}
// The open row's strip. A rank is out of reach when it costs more than the pool holds; a rank over the cap (a Power Level
// lowered after spending) draws 0 to the cap, none pressed.
function rankStrip(key, name, rank, cap, left){
  if (S.rankOpen!==key || cap==null) return "";
  const n = esc(name);
  return `<div class="ranks" role="group" aria-label="${n}: pick a rank">${Array.from({length:cap+1}, (_,v)=>{
    const out = v>rank && v>rank+Math.max(0,left), short = v-rank-left;
    const label = v===rank ? `${n} is at ${v}` : out ? `${n} to ${v}: ${short} more Skill Point${short===1?"":"s"} needed` : `Set ${n} to ${v}`;
    return `<button type="button" class="rchip" data-rankset="${esc(key)}|${v}" aria-pressed="${v===rank}" aria-label="${label}"${out?" disabled":""}>${v}</button>`;
  }).join("")}</div>`;
}
// The open stat's strip (Decision 404): every score from the floor to the stat's cap (under a trait's cap, less its Focus and
// bonus points, where + stops), each with what it does to the pool: "−2" costs,
// "+1" gives back, "now" is where it is. A score the pool can't pay for is disabled, and says how many more points it needs.
function statStrip(ch, stat, value, left){
  const key="stat|"+stat.id; if (S.rankOpen!==key) return "";
  const pool=Engine.statPool(ch), cap=Engine.statBaseTop(ch, stat.id), floor=D.statRules.base, n=esc(stat.name);
  const points = k => `${k} Stat Point${k===1?"":"s"}`;
  // PT54: the strip says what its small numbers are, so the line comes and goes with it.
  return `<div class="ranks" role="group" aria-label="${n}: pick a score"><p class="strip-key">${esc(copy("statPrices"))}</p>${Array.from({length:cap-floor+1}, (_,i)=>{
    const v=floor+i, cost=Engine.statCost(v)-Engine.statCost(value), noRoll=v>value && pool.total==null, out=v>value && (noRoll || cost>left);
    const label = v===value ? `${n} is at ${v}` : noRoll ? `${n} to ${v}: enter your Stat Point roll first` : out ? `${n} to ${v}: ${cost-left} more Stat Point${cost-left===1?"":"s"} needed`
      : `Set ${n} to ${v}, ${cost>0 ? "costs "+points(cost) : "gives back "+points(-cost)}`;
    const price = v===value ? "now" : cost>0 ? "−"+cost : "+"+(-cost);
    return `<button type="button" class="rchip schip" data-rankset="${esc(key)}|${v}" aria-pressed="${v===value}" aria-label="${label}"${out?" disabled":""}>${v}<small aria-hidden="true">${price}</small></button>`;
  }).join("")}</div>`;
}
// A stat a trait caps says so under its name, a price-like line Expert mode never folds (Decision 235).
const capLine = t => t ? `<small class="next-cost stat-max">${esc(t)}</small>` : "";
const statNameOf = id => (D.stats.find(s=>s.id===id)||{}).name || id;
// The controls for one entry's picks. Rendered off Engine.picksFor,
// which has already resolved how many slots exist and what may go in them, so
// this function knows nothing about ranks, categories or archetypes. Used by
// the Character Points step and the Skills step alike.
function picksHtml(kind, id){
  const states = Engine.picksFor(S.ch, kind, id);
  if (!states.length) return "";
  let marked = false;   // the bar's place for this entry's to-do: its first block
  const at = () => marked ? "" : (marked=true, ` data-todo="pick|${esc(kind)}|${esc(id)}"`);
  return states.map(st=>{
    const p = st.pick, key = `${kind}|${id}|${p.id}`;
    if (p.type==="text"){
      return `<div class="picks"${at()}><label class="field"><span>${esc(p.label||"Detail")}</span>
        <input type="text" data-sel="${esc(key)}|0" value="${esc(st.chosen)}"
          placeholder="${esc(p.gmApproval?"Settle this with your GM":"")}"></label>
        ${p.note?`<p class="step-note">${esc(p.note)}</p>`:""}</div>`;
    }
    if (!st.need) return "";
    const slots = Array.from({length:st.need}, (_,i)=>{
      const cur = st.chosen[i] || "";
      return `<select data-sel="${esc(key)}|${i}" aria-label="${esc(p.label||"choice")} ${i+1}">
        <option value="">— choose —</option>` +
        st.options.map(o=>`<option value="${esc(o.id)}" ${o.id===cur?"selected":""}>${esc(o.name)}${o.description?" — "+esc(o.description):""}</option>`).join("") +
        `</select>`;
    }).join("");
    return `<div class="picks"${at()}><div class="picks-label">${esc(p.label||"Choose")}${st.need>1?` — ${st.filled}/${st.need}`:""}${p.optional?" (optional)":""}</div>
      ${slots}${p.note?`<p class="step-note">${esc(p.note)}</p>`:""}</div>`;
  }).join("");
}
// The lock/gate line for one entry: why a stepper is disabled, in words.
function constraintHtml(kind, id){
  const lock = Engine.optionLock(S.ch, kind, id);
  const req  = Engine.requirementState(S.ch, kind, id);
  let h = "";
  if (lock.locked) h += `<span class="cost" title="${esc(lock.by)}">⛔ locked by ${esc(lock.by)}</span>`;
  if (req.unmet.length) h += `<span class="cost">requires ${esc(req.unmet.join(", "))}</span>`;
  else if (req.met.length) h += `<span class="cost grant">requires ${esc(req.met.join(", "))}</span>`;
  return h;
}
// The nav sticks to the bottom of the screen, so Continue is in reach from
// anywhere on a long step. The issues sit just above it, and while one
// blocks, the bar says so and jumps to them.
// refreshNav redraws the same two pieces in place.
const navErrors = issues => issues.filter(i=>i.level==="error").length;
// Decision 333: while an issue carries `fix:"stats"` (a chosen subtype's stat minimum is unmet), one button under the list
// raises the stats to meet it. It lives here, never in issuesHtml, which the sheet and GM mode share. refreshNav redraws
// this and binds nothing, so the press is delegated on #main (bindMain). S.reqNote is what the last press said: one render.
const wizIssuesHtml = issues => {
  const note = S.reqNote; S.reqNote = null;
  const fix = issues.some(i=>i.fix==="stats");
  return `<div id="wiz-issues">${note?`<p class="step-note" data-req-note>${esc(note)}</p>`:""}${issuesHtml(issues)}${fix?`<p class="issue-fix"><button class="btn sm" type="button" data-raise-reqs>Raise to meet the minimums</button></p>`:""}</div>`;
};
// What a press of Raise to meet the minimums did, in words: "Raised BOD to 8 and COOL to 7." / "COOL is 1 short of 7: …".
const joinAnd = a => a.length>1 ? a.slice(0,-1).join(", ")+" and "+a[a.length-1] : a[0]||"";
function raiseReqsSay(r){
  const done = r.raised.length ? `Raised ${joinAnd(r.raised.map(x=>`${x.id} to ${x.to}`))}.` : "";
  // A stat a trait caps can't be helped by lowering another; only the pool's shortfall gets that advice.
  const capped = r.short.filter(x=>x.cap), pooled = r.short.filter(x=>!x.cap);
  const capSay = capped.map(x=>`${x.id} can't pass ${x.cap.max}${x.cap.by?` (${x.cap.by})`:""}, ${x.need-x.have} short of ${x.need}.`).join(" ");
  const short = pooled.length ? `${joinAnd(pooled.map(x=>`${x.id} is ${x.need-x.have} short of ${x.need}`))}: lower another stat on Stats to make room.` : "";
  return [done, capSay, short].filter(Boolean).join(" ");
}
// Decision 274: "N left to do" while every error is a to-do, "N to fix first" once anything entered is wrong.
const wizWhyHtml = issues => {
  const errs = issues.filter(i=>i.level==="error"), n = errs.length;
  if (!n) return "";
  const t = errs.every(i=>i.todo) ? copy("leftToDo") : copy("toFix");
  return `<a class="wiznav-why" href="#wiz-issues">${esc(t.replace("{n}", n))}</a>`;
};
function wizNav(stepId){
  const issues = Engine.validate(stepId, S.ch), errors = navErrors(issues);
  const last = S.step===STEPS.length-1;
  return `${wizIssuesHtml(issues)}<div class="wiznav">
    ${S.step>0?`<button class="btn" data-nav="-1">Back</button>`:""}
    ${!last?`<button class="btn primary" data-nav="1" aria-keyshortcuts="Enter" title="Continue (Enter)" ${errors?"disabled":""}>Continue</button>`:""}
    ${wizWhyHtml(issues)}
  </div>`;
}

// ── Step renderers ───────────────────────────────────────────────────
// One title (the step's short name), then the step's sentence under it.
// The label is a sentence whether or not the data ends it with one (W60:
// "…assign your Base Stats Explosions do not happen…").
const sentence = s => /[.?!…]$/.test(s) ? s : s+".";
// SM6: below 640px a step's longer explanation waits behind a button at the end of its sentence. What folds is marked
// data-stepfold and takes .step-fold while closed (the CSS reads it on a phone only). S.stepMore is browser state.
const moreCls = id => S.stepMore===id ? "" : " step-fold";
const STEP_FOLDS = ["power-level", "stats", "skills"];   // what folds there whatever the Expert line does
function stepHeader(st){
  // A step can word itself for a rolled Stat Point pool (Stats: roll, or point buy).
  const v = st.byStatMethod && S.ch && st.byStatMethod[S.ch.creation.statMethod==="rolled" ? "rolled" : "flat"];
  if (v) st = Object.assign({}, st, v);
  const hint = expertHintHtml(moreCls(st.id)), open = S.stepMore===st.id;
  const more = STEP_FOLDS.includes(st.id) || st.note || hint
    ? ` <button type="button" class="step-more" data-stepmore="${st.id}" aria-expanded="${open}">${esc(copy(open ? "stepLess" : "stepMore"))}</button>` : "";
  return importIssuesHtml() + `<div class="step-head"><div class="eyebrow">Step ${st.n} of ${STEPS.length}</div>
    <h1 class="step-title">${esc(st.short)}</h1></div>
    <p class="step-note">${esc(sentence(st.label))}${st.note?` <em data-stepfold class="${moreCls(st.id).trim()}">${esc(st.note)}</em>`:""}${more}</p>${st.id==="power-level"?`<p class="step-note${moreCls(st.id)}" data-stepfold>${esc(copy("stepOneIntro"))}<br>${esc(copy("stepOneGm"))}</p>`:""}${hint}`;
}

function renderPowerLevel(){
  const ch=S.ch, rolled = ch.creation.statMethod==="rolled";
  let h = `<div class="numbers-mean${moreCls("power-level")}" data-stepfold><span>${esc(copy("numbersMean"))}</span> ${["stat-points","character-points","max-skill-rank","boost-cap"].map(id=>{
    const w=Engine.word(id, ch); return w ? soloTermHtml(id, w.title) : ""; }).join(" ")}</div>`;
  h += `<div class="cards two" data-todo="power-level">` + D.powerLevels.map(p=>`
    <button class="card ${ch.creation.powerLevel===p.id?"selected":""}" data-pl="${p.id}" aria-pressed="${ch.creation.powerLevel===p.id}">
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.description||"")}</p>
      <div class="stat-line">
        <span>Stat Points <b>${rolled ? `${p.statPoints.rolled.base}+${p.statPoints.rolled.roll}` : p.statPoints.flat}</b></span>
        <span>Skill Points <b>${p.skillPoints.base}+${(p.skillPoints.plusStats||[]).join("+")}</b></span>
        <span>Character Points <b>${p.characterPoints}</b></span>
        <span>Skills start at <b>${p.maxSkillRank}</b> at most</span>
        <span>Max Character Point Boost <b>${p.maxBoost}</b></span>
        <span>${CR} <b>${p.startingCredits.roll} × ${p.startingCredits.multiplier}</b></span>
      </div>
    </button>`).join("") + `</div>`;
  return h + statMethodHtml(ch);
}

// Decision 150: Stat Points are a flat pool or a rolled one, the GM's pick.
// The book prints the flat pool, so that's the default and rolling is a box
// a GM's table ticks (Decision 198).
function statMethodHtml(ch){
  const on = ch.creation.statMethod==="rolled";
  const p = D.powerLevels.find(x=>x.id===ch.creation.powerLevel) || D.powerLevels[0], sp = p.statPoints;
  return `<div class="field stat-method"><label class="check"><input type="checkbox" data-stat-rolled ${on?"checked":""}>
      <span><b>Roll for Stat Points instead</b> <small>Only if your GM says so. The book gives everyone the same pool; rolling starts lower and the dice decide: ${esc(p.name)} is ${sp.rolled.base} + ${esc(sp.rolled.roll)} instead of ${sp.flat}.</small></span></label></div>`;
}

function renderConcept(){
  const id=S.ch.identity;
  return `<div class="grid-2">
    <label class="field"><span>Name</span><input type="text" data-id="name" data-todo="name" value="${esc(id.name)}"></label>
    <label class="field"><span>Age</span><input type="number" data-id="age" min="0" value="${id.age==null?"":id.age}"></label>
    <label class="field"><span>Build</span><input type="text" data-id="build" value="${esc(id.build)}"></label>
    <label class="field"><span>Hair</span><input type="text" data-id="hair" value="${esc(id.hair)}"></label>
    <label class="field"><span>Eyes</span><input type="text" data-id="eyes" value="${esc(id.eyes)}"></label>
    <label class="field"><span>Skin</span><input type="text" data-id="skin" value="${esc(id.skin)}"></label>
  </div>${taglessToggleHtml(S.ch, "tagless")}`;
}

function renderStats(){
  const ch=S.ch, pool=Engine.statPool(ch);
  const left = pool.total==null?0:pool.total-Engine.statSpent(ch);
  const rolled = pool.method==="rolled", floor = Engine.statFloor();
  const note = S.statNote; S.statNote = null;               // one render, then gone
  let h = `<div class="roll-entry">${rolled ? `
    <span class="die">${pool.base}+${pool.rollDie}</span>
    <input type="text" inputmode="numeric" pattern="[0-9]*" data-roll="statPoints" data-todo="stat-roll" value="${pool.roll==null?"":pool.roll}" aria-label="stat point roll">` : ""}
    <span class="pool" data-float="wz:stats">Pool <b data-count="wz:stats:max">${pool.total==null?"—":pool.total}</b> · Remaining <b data-count="wz:stats">${pool.total==null?"—":numText(left)}</b></span>
    <button class="btn sm" data-stat-floor ${pool.total==null || !Engine.belowFloor(ch).length ? "disabled" : ""}>Set all to ${floor}</button>
    ${rolled ? `<span class="dice-note"><span class="${moreCls("stats").trim()}" data-stepfold>${esc(D.statRules.buyText)}</span> Roll your dice at the table and enter the result — the app never rolls for you. Explosions do not happen on creation rolls.</span>` : `<span class="dice-note${moreCls("stats")}" data-stepfold>${esc(D.statRules.buyText)}</span>`}
    <span class="dice-note rank-hint">${esc(copy("statHint"))}</span>
  </div>${note?`<p class="step-note">${esc(note)}</p>`:""}${demandsHtml(ch)}<div class="alloc stats" data-todo="pool|stats">
    <div class="alloc-cap"><span></span><span></span><span class="cap-mod">${soloTermHtml("modifier", copy("statModifier"))}</span></div>`;
  for (const s of D.stats){
    const v = ch.stats[s.id].base, m = Engine.statMod(Engine.statValue(ch,s.id));
    const atCap = Engine.statAtCap(ch, s.id), capText = Engine.statMaxText(ch, s.id);
    const next = atCap ? null : Engine.nextStatCost(ch, s.id);
    h += `<div class="alloc-row">
      <div class="name"><span class="name-line">${esc(s.name)} <button type="button" class="term solo" data-tip="stat" data-term="${esc(s.id)}">${esc(s.id)}</button>${foldBtn("stat|"+s.id, s.name)}</span> <small${foldAttr("stat|"+s.id)}>${esc(s.description)}</small>${next>1?`<small class="next-cost">The next point costs ${next}.</small>`:""}${capLine(capText)}</div>
      ${stepper(v, "stat|"+s.id, v>D.statRules.base, next!=null && next<=left && pool.total!=null, s.name, "Raise", rankButton("stat|"+s.id, s.name, v, "score"))}
      <span class="mod ${m>0?"pos":m<0?"neg":""}">${modText(m)}</span>
      ${statStrip(ch, s, v, left)}
    </div>`;
  }
  return h + `</div>`;
}

// Decision 394: what each archetype's choices ask of the stats, above the stats. The line names an archetype's Focus Stats, or
// the chosen Subtype's minimums, met or short; before an archetype it groups them by Focus Stats. The fold lists every
// Subtype's minimums (`requires.stats` in the data), closed until an archetype with minimums is chosen without a Subtype.
// Browser state (S.demandsOpen) keeps what was pressed through a redraw.
const demandsOf = a => ((a.specialization||{}).options||[]).filter(o=>o.requires && o.requires.stats && Object.keys(o.requires.stats).length);
const focusStatsOf = a => (a.campaignPowerScaling||{}).focusStats || [];
function demandsHtml(ch){
  const sel = Engine.archetype(ch);
  const archs = sel ? [sel] : D.archetypes.filter(a=>!a.retired);
  const withMins = archs.filter(a=>demandsOf(a).length);
  const bold = n => `<b>${esc(n)}</b>`;
  const needs = o => Object.entries(o.requires.stats).map(([sid, need])=>{
    const have = Engine.statValue(ch, sid), ok = have>=need;
    return `<span class="${ok?"met":"short"}">${esc(sid)} ${need} ${ok?"✓":`(you have ${have})`}</span>`;
  }).join(", ");
  const ids = Engine.specializationIds(ch);
  let line = "";
  if (!sel){
    const groups = [];
    for (const a of archs){
      const stats = focusStatsOf(a); if (!stats.length) continue;
      let g = groups.find(x=>x.key===stats.join("|"));
      if (!g) groups.push(g = { key:stats.join("|"), stats, names:[] });
      g.names.push(a.name);
    }
    line = groups.map(g=>copyFill(g.names.length>1 ? "demandsWant" : "demandsWants", { names:joinAnd(g.names.map(bold)), stats:esc(g.stats.join(", ")) })).join(" ");
  } else {
    const chosen = demandsOf(sel).filter(o=>ids.includes(o.id));
    const focus = focusStatsOf(sel);
    if (chosen.length) line = chosen.map(o=>copyFill("demandsNeeds", { name:bold(o.name), list:needs(o) })).join(" ");
    else if (focus.length) line = `${bold(sel.name)}: ${copyFill("demandsFocusStats", { stats:esc(focus.join(", ")), focus:esc(copy("demandsFocus")) })}`;
  }
  let fold = "";
  if (withMins.length){
    const open = S.demandsOpen!=null ? S.demandsOpen : (!!sel && !ids.length && !narrowScreen());   // SM6: closed on a phone, where open it hides the first stat
    const label = withMins[0].specialization.label;
    const title = sel ? copyFill("demandsEach", { label }) : copyFill("demandsDepends", { name:joinAnd(withMins.map(a=>a.name)), label });
    const rows = withMins.flatMap(a=>demandsOf(a).map(o=>`<li><b>${esc(sel ? o.name : a.name+" · "+o.name)}</b> — ${needs(o)}</li>`));
    fold = `<details class="demands" data-demands ${open?"open":""}><summary>${esc(title)}</summary><ul>${rows.join("")}</ul></details>`;
  }
  return (line ? `<p class="wants" data-wants>${line}</p>` : "") + fold;
}
// A card's demand, naming each stat that's short: "requires BOD 8 (you have 7), COOL 7". A short stat takes the
// problem style, a met one stays as it was (Decision 333).
function specReqHtml(ch, o){
  if (!(o.requires && o.requires.stats)) return "";
  const ents = Object.entries(o.requires.stats), unmet = ents.filter(([sid,r])=>Engine.statValue(ch,sid)<r);
  const txt = ents.map(([sid,r])=>{ const have = Engine.statValue(ch,sid); return have<r ? `<span class="over">${esc(sid+" "+r+` (you have ${have})`)}</span>` : esc(sid+" "+r); }).join(", ");
  return `<span class="cost ${unmet.length?"":"grant"}">requires ${txt}</span>`;
}

function renderArchetype(){
  const ch=S.ch, ac=ch.archetypeChoices, sel=Engine.archetype(ch);
  // Decision 277: a retired archetype has no card, unless it's this character's own.
  let h = `<div class="cards two" data-todo="archetype">` + D.archetypes.filter(a=>!a.retired || a.id===ch.identity.archetype).map(a=>{
    const card = `
    <button class="card ${ch.identity.archetype===a.id?"selected":""}" data-arch="${a.id}" aria-pressed="${ch.identity.archetype===a.id}">
      ${showsStatus(a)?`<span class="badge ${a.status}">${esc(statusLabel(a.status))}</span>`:""}
      <h3>${esc(a.name)}</h3>
      ${(a.primaryStats||[]).length ? `<div class="sub">${esc(copy("primaryStats"))} ${esc(a.primaryStats.join(", "))}</div>` : ""}
      <p${foldAttr("arch|"+a.id)}>${esc(a.summary||"")}</p>
    </button>`;
    // A ? can't sit inside the card's button, so it sits beside it (Expert mode only).
    return expertOn() ? `<div class="card-fold">${card}${foldBtn("arch|"+a.id, a.name)}</div>` : card;
  }).join("") + `</div>`;
  h += wizBackHtml();
  if (!sel) return h;
  // A write-in archetype (Decision 153) is the player's to describe.
  const wi = Engine.writeInOptions(ch);
  if (wi) return h + writeInHtml(ch, wi);
  if (sel.flagged) h += flagHtml(sel);
  if (sel.lore) h += `<p class="flavor arch-lore"${foldAttr("arch|"+sel.id)}>${esc(sel.lore)}</p>`;
  if (sel.gameplayStyle) h += `<p class="step-note" style="margin-top:16px"${foldAttr("arch|"+sel.id)}>${esc(sel.gameplayStyle)}</p>`;

  const row = Engine.scalingRow(ch);
  const pl = Engine.powerLevel(ch);
  if (row && Object.keys(row).length){
    h += `<div class="sect" role="heading" aria-level="2">Campaign Power Scaling — ${esc(pl.name)}</div>`;
    // A formula cell (a Werewolf's starting SFR) is numbers in the data and
    // reads as "WILL × 3 + 5" here (Decision 135).
    h += `<table class="ref"><tbody>` + Object.entries(row).map(([k,v])=>
      `<tr><td>${esc(k.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase()))}</td><td class="num">${esc(v && typeof v==="object" ? Engine.formulaText(v) : v)}</td></tr>`).join("") + `</tbody></table>`;
    if (sel.campaignPowerScaling.notes) h += `<p class="step-note">${esc(sel.campaignPowerScaling.notes)}</p>`;
  }

  // Specialization — ONE block for every archetype (A3). How many to pick
  // comes from the data (`countBy`, or 1); the app does not know or care
  // which archetype it is rendering. This replaces the generic single-select
  // block AND the Arcanist-only aberration block that used to run beside it.
  // Decision 342: an archetype's Origin, one choice above its specialization. Nothing here names an archetype.
  const origins = Engine.originOptions(ch);
  if (origins && origins.length){
    const chosen = Engine.originChosen(ch), cid = chosen && !chosen.missing ? chosen.id : null;
    h += `<div class="sect origin-sect" role="heading" aria-level="2" data-todo="origin">${esc(sel.origin.label||"Origin")}</div>`;
    if (sel.origin.intro) h += `<p class="step-note">${esc(sel.origin.intro)}</p>`;
    h += origins.map(o=>{
      const seld = o.id===cid;
      return `<div class="pick origin-pick ${seld?"selected":""}">
        <div class="head"><h2>${esc(o.name)}${o.epithet?` <small>${esc(o.epithet)}</small>`:""}</h2>${o.description?foldBtn("origin|"+o.id, o.name):""}
          <div class="controls"><button class="toggle" data-origin="${esc(o.id)}" aria-label="${seld?"Selected: ":"Select "}${esc(o.name)}" aria-pressed="${seld}">${seld?"Selected":"Select"}</button></div></div>
        ${o.motto?`<p class="flavor origin-motto">“${esc(o.motto)}”</p>`:""}
        <div class="desc"${foldAttr("origin|"+o.id)}>${esc(o.description||"")}</div>
        ${originBodyHtml(o)}
      </div>`;
    }).join("");
  }
  if (sel.specialization && (sel.specialization.options||[]).length){
    const need = Engine.specializationNeed(ch);
    const picked = Engine.specializationIds(ch);
    h += `<div class="sect" role="heading" aria-level="2" data-todo="spec">${esc(sel.specialization.label)}${need>1?` — choose ${need}`:""}</div>`;
    if (sel.specialization.intro) h += `<p class="step-note">${esc(sel.specialization.intro)}</p>`;
    if (need>1) h += `<p class="step-note"><em>${picked.length}/${need} chosen.</em></p>`;
    // Decision 276: once the set is complete, what wasn't chosen folds to a line each (S.specAll opens it again).
    const opts = sel.specialization.options, done = need>0 && picked.length>=need, fold = done && !S.specAll;
    if (done && opts.length>picked.length){
      h += `<div class="spec-fold"><button class="btn sm" type="button" data-spec-all aria-expanded="${!fold}">${esc(fold ? copy("showAllOptions").replace("{n}", opts.length).replace("{label}", sel.specialization.label) : copy("showFewerOptions"))}</button></div>`;
    }
    h += opts.map(o=>{
      const seld = picked.includes(o.id);
      const req = specReqHtml(ch, o);
      if (fold && !seld) return `<div class="pick folded"><div class="head"><h2>${esc(o.name)}</h2>${req}
          <div class="controls"><button class="toggle" data-spec="${o.id}" aria-label="${need>1?"Choose":"Select"} ${esc(o.name)}" aria-pressed="false">${need>1?"Choose":"Select"}</button></div></div></div>`;
      return `<div class="pick ${seld?"selected":""}">${o.flagged?flagHtml(o):""}
        <div class="head"><h2>${esc(o.name)}</h2>${o.description?foldBtn("spec|"+o.id, o.name):""}${req}
          <div class="controls"><button class="toggle" data-spec="${o.id}" aria-label="${need>1?(seld?"Chosen: ":"Choose "):(seld?"Selected: ":"Select ")}${esc(o.name)}" aria-pressed="${seld}">${need>1?(seld?"Chosen":"Choose"):(seld?"Selected":"Select")}</button></div></div>
        <div class="desc"${foldAttr("spec|"+o.id)}>${esc(o.description||"")}</div>
        ${o.focusedSkills?`<div class="desc"${mechAttr()}><b>Focused Skills:</b> ${esc(focusedSkillsText(o.focusedSkills))}</div>`:""}
        ${o.tweak?`<div class="desc"${mechAttr()}><b>Tweak — ${esc(o.tweak.name)}:</b> ${esc(o.tweak.description)} ${(o.tweak.benefits||[]).map(esc).join(" ")}</div>`:""}
        ${o.benefit?`<div class="desc"${mechAttr()}><b>Benefit:</b> ${esc(o.benefit)}</div>`:""}
        ${optionFeatures(o).map(f=>`<div class="desc"${mechAttr()}><b>${esc(f.name)}:</b> ${esc(f.text)}</div>`).join("")}
        ${optionPowersHtml(o)}
      </div>`;
    }).join("");
  } else if (sel.specialization && sel.specialization.required){
    h += `<div class="sect" role="heading" aria-level="2">${esc(sel.specialization.label)}</div>
      <p class="step-note">${esc(copy("specializationUnwritten").replace("{label}", sel.specialization.label))}</p>`;
  }

  // What the chosen specialization asks for at creation, and the Base Powers
  // it spends (Decision 200). Both come from the data: no archetype is named.
  h += optionChoicesHtml(ch) + basePowersHtml(ch, sel);

  // Creation rolls the scaling row asks for (Decision 135): a Focus Stat
  // bonus on the stats `focusStats` names, or a Stat Bonus on any stat. The
  // row's own keys say which, so no archetype is named here.
  if (row && row.focusStatBonusRoll){
    const focus = sel.campaignPowerScaling.focusStats||[];
    h += `<div class="sect" role="heading" aria-level="2" data-todo="focus-roll">Focus Stat Bonus</div>
      <div class="roll-entry"><span class="die">${esc(row.focusStatBonusRoll)}</span>
      <input type="text" inputmode="numeric" pattern="[0-9]*" data-archroll="focusStatBonus" value="${ac.rolls.focusStatBonus==null?"":ac.rolls.focusStatBonus}" aria-label="focus stat bonus roll">
      <span class="pool">Allocate among ${esc(focus.join(" · "))} — these points can push a stat past ${Engine.humanMax()}.</span></div>`;
    const total = ac.rolls.focusStatBonus||0;
    const used = Object.values(ac.focusAllocation).reduce((s,v)=>s+v,0);
    h += `<div class="alloc" data-todo="pool|focusBonus">` + focus.map(sid=>{
      const v = ac.focusAllocation[sid]||0;
      return `<div class="alloc-row"><div class="name">${esc(sid)} <small>current ${Engine.statValue(ch,sid)}</small>${capLine(Engine.statMaxText(ch,sid))}</div>
        ${stepper(v,"focus|"+sid, v>0, used<total && !Engine.statAtCap(ch,sid,true), statNameOf(sid))}<span class="mod"></span></div>`;
    }).join("") + `</div>`;
  }

  // A1 closed here: the aberration list used to render a SECOND time in
  // this block, with its own [data-aber] buttons and its own validate rule.
  // It is the specialization block above, and always was. What follows is
  // written from the disciplines' starting ranks and the starting-spells rule.
  const starts = Engine.disciplineRanks(ch).filter(d=>d.base>0).map(d=>`${d.name} starts at rank ${d.base}.`);
  const ssRule = (D.spellcraftRules||{}).startingSpells;
  if (row && ssRule && row.startingSpellsRoll){
    const disc = Engine.disciplineRanks(ch).find(d=>d.id===ssRule.discipline);
    const step = D.creationFlow.steps.find(s=>s.id==="character-points");
    starts.push(`You choose your starting spells (${ssRule.countFrom||"TOL"} + ${row.startingSpellsRoll}) in Step ${step?step.n:""}, once your ${disc?disc.name:""} rank is set.`);
  }
  if (starts.length) h += `<p class="step-note">${esc(starts.join(" "))}</p>`;

  if (row && row.statBonusRoll){
    h += `<div class="sect" role="heading" aria-level="2" data-todo="stat-bonus-roll">Stat Bonus</div>
      <div class="roll-entry"><span class="die">${esc(row.statBonusRoll)}</span>
      <input type="text" inputmode="numeric" pattern="[0-9]*" data-archroll="statBonus" value="${ac.rolls.statBonus==null?"":ac.rolls.statBonus}" aria-label="stat bonus roll">
      <span class="pool">Allocate to any Stats (cap ${Engine.humanMax()}).</span></div>`;
    const total = ac.rolls.statBonus||0;
    const used = Object.values(ac.statBonusAllocation).reduce((s,v)=>s+v,0);
    h += `<div class="alloc" data-todo="pool|statBonus">` + D.stats.map(s=>{
      const v = ac.statBonusAllocation[s.id]||0;
      return `<div class="alloc-row"><div class="name">${s.id} <small>current ${Engine.statValue(ch,s.id)}</small>${capLine(Engine.statMaxText(ch,s.id))}</div>
        ${stepper(v,"wwbonus|"+s.id, v>0, used<total && Engine.statValue(ch,s.id)<Engine.statMax(ch,s.id).max, s.name)}<span class="mod"></span></div>`;
    }).join("") + `</div>`;
  }

  // Focused Skill picks and the free Natural Advantage pool (Decision 134):
  // drawn for any archetype whose chosen specialization and data carry them.
  if (Engine.specializationIds(ch).length){
    const fp = Engine.focusedPicks(ch);
    if (fp && fp.need){
      h += `<div class="sect" role="heading" aria-level="2" data-todo="focused">Focused Skills — choose ${fp.need} ${esc(Engine.focusedCategoryName(fp.category))} Skill${fp.need>1?"s":""}</div>`;
      h += focusedPickHtml(ch, "data-fskill");
    }
    const nat = Engine.naturalAdvantagePool(sel);
    const rowP = Engine.scalingRow(ch);
    if (nat && rowP && rowP.naturalAdvantageRanks!=null){
      const have = ac.naturalAdvantages.reduce((s,n)=>s+n.rank,0);
      h += `<div class="sect" role="heading" aria-level="2" data-todo="natural">Natural Advantages — allocate ${rowP.naturalAdvantageRanks} ranks (free)</div>
        <p class="step-note">${esc(nat.description)} <em>${have}/${rowP.naturalAdvantageRanks} allocated.</em></p>`;
      // Decision 280: once every rank is allocated, what has none folds to a line each (S.natAll opens it again).
      const natDone = have>=rowP.naturalAdvantageRanks, natFold = natDone && !S.natAll;
      if (natDone && nat.pool.some(p=>!((ac.naturalAdvantages.find(n=>n.id===p.advantageId)||{rank:0}).rank>0)))
        h += `<div class="spec-fold"><button class="btn sm" type="button" data-nat-all aria-expanded="${!natFold}">${esc(natFold ? copy("showAllOptions").replace("{n}", nat.pool.length).replace("{label}", "Natural Advantage") : copy("showFewerOptions"))}</button></div>`;
      h += nat.pool.map(p=>{
        const def = Engine.advById(p.advantageId);
        const cur = (ac.naturalAdvantages.find(n=>n.id===p.advantageId)||{rank:0}).rank;
        if (natFold && !(cur>0)) return `<div class="pick folded"><div class="head"><h2>${esc(def?def.name:p.advantageId)}</h2>
          <span class="cost grant">max rank ${p.maxRank}</span>
          <div class="controls">${stepper(cur,"natadv|"+p.advantageId, false, false, def?def.name:p.advantageId)}</div></div></div>`;
        return `<div class="pick ${cur>0?"selected":""}"><div class="head"><h2>${esc(def?def.name:p.advantageId)}</h2>${def&&def.description?foldBtn("nat|"+p.advantageId, def.name):""}
          <span class="cost grant">max rank ${p.maxRank}</span>
          <div class="controls">${stepper(cur,"natadv|"+p.advantageId, cur>0, cur<p.maxRank && have<rowP.naturalAdvantageRanks, def?def.name:p.advantageId)}</div></div>
          ${def?effectsHtml(ch,"advantage",p.advantageId):""}
          <div class="desc"${foldAttr("nat|"+p.advantageId)}>${esc(def?def.description:"")}</div>
          ${cur>0?picksHtml("advantage",p.advantageId):""}</div>`;
      }).join("");
    }
  }

  // Baseline traits reference
  if (sel.baselineTraits && sel.baselineTraits.length){
    h += `<details class="group"><summary>Baseline Traits — ${esc(sel.name)}</summary>` +
      sel.baselineTraits.map((t,i)=>`<div class="pick"><div class="head"><h2>${esc(t.name)}</h2>${foldBtn("trait|"+i, t.name)}</div>
        <div class="desc"${foldAttr("trait|"+i)}>${esc(t.description||"")}${t.benefit?"\n"+esc(t.benefit):""}${t.effects?"\n• "+t.effects.map(esc).join("\n• "):""}</div></div>`).join("") + `</details>`;
  }
  return h;
}

// A specialization's creation choices (Decision 200): one of a list of
// weapons (the Ancient Weapon), or fields the player writes with the GM (the Code), with the book's examples.
function optionChoicesHtml(ch){
  return Engine.optionChoices(ch).map(c=>{
    let h = `<div class="sect" role="heading" aria-level="2" data-todo="choice|${esc(c.id)}">${esc(c.name)}</div>${c.flagged?flagHtml(c):""}${c.text?`<p class="step-note">${esc(c.text)}</p>`:""}`;
    const pickBtn = (id, on, name) => `<div class="controls"><button class="toggle" data-optpick="${esc(c.id)}|${esc(id)}" aria-label="${on?"Chosen: ":"Choose "}${esc(name)}" aria-pressed="${on}">${on?"Chosen":"Choose"}</button></div>`;
    if (c.type==="weapon"){
      h += (c.options||[]).filter(o=>o && o.id).map(o=>{ const on = c.value===o.id;
        const stats = [o.damage, o.style, o.reach&&`Reach ${o.reach}`, o.parry&&`Parry ${o.parry}`, o.damageType].filter(Boolean).join(" · ");
        return `<div class="pick ${on?"selected":""}"><div class="head"><h2>${esc(o.name)}</h2><span class="cost">${esc(stats)}</span>${pickBtn(o.id, on, o.name)}</div>
          <div class="desc">${o.examples?esc(o.examples):""}</div>${(o.tags||[]).length?`<div class="tags">${tagChipsHtml(o.tags)}</div>`:""}</div>`; }).join("");
    } else if (c.type==="text"){
      h += c.fields.map(f=>`<label class="field"><span>${esc(f.name)}</span>
        <input type="text" data-opttext="${esc(c.id)}|${esc(f.id)}" value="${esc(f.value)}" placeholder="${esc(f.prompt)}" aria-label="${esc(f.name)}"></label>`).join("");
      const ex = (Array.isArray(c.examples) ? c.examples : []).filter(r=>r && typeof r==="object");
      if (ex.length) h += `<table class="ref"><thead><tr><th></th>${c.fields.map(f=>`<th>${esc(f.name)}</th>`).join("")}</tr></thead><tbody>${
        ex.map(r=>`<tr><td><b>${esc(r.name||"")}</b></td>${c.fields.map((f, i)=>`<td>${esc((Array.isArray(r.values) ? r.values : [])[i]||"")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    }
    return h;
  }).join("");
}
// Base Powers (Decisions 200, 240): one into each power the chosen
// specialization offers, at rank 1; CP raises it on the Character Points
// step. Innate powers are granted: listed, with no stepper.
function basePowersHtml(ch, sel, creating = true){
  const st = Engine.basePowerState(ch);
  if (!st || !Engine.specializationIds(ch).length) return "";
  const spec = Engine.specializationChosen(ch), noun = (sel.specialization && sel.specialization.label) || "specialization";
  // The to-do's place is the first list that takes a Base Power: the Innate ones above it have no control, and on a phone
  // a tap that stopped at this heading left the first stepper off the screen.
  const marked = st.rows.some(r=>spec.some(o=>o.id===r.origin)), at = ' data-todo="pool|basePowers"';
  let h = `<div class="sect" role="heading" aria-level="2"${marked?"":at}>Powers${st.count!=null?` — place ${st.count} Base Power${st.count>1?"s":""}`:""}</div>
    <p class="step-note">Your Innate powers are yours at rank 1. Each Base Power takes one of your ${esc(noun)}'s powers at rank 1. ${st.cap==null||!creating?"":st.cap>1?`On the Character Points step, CP raises any of your powers up to rank ${st.cap}, or learns a new one. `:`On the Character Points step, ${Engine.powerRankCost()} CP learns a new power at rank 1. None goes higher at this Power Level. `}<em>${st.spent}/${st.count==null?"—":st.count} placed.</em></p>`;
  const defs = sel.powers||[];
  const innate = Engine.archetypePowers(ch).filter(p=>!p.origin);
  if (innate.length) h += `<h3 class="sub-sect">Innate powers</h3>` + innate.map(p=>`<div class="pick selected"><div class="head"><h2>${esc(p.name)}</h2>
      ${p.cost?`<span class="cost">${esc(p.cost)}</span>`:""}<span class="cost grant">${p.ranked?"granted · rank 1":"granted"}</span></div>
      <div class="desc">${esc(p.effect||"")}${p.perRank&&p.ranked?"\nPer rank: "+esc(p.perRank):""}</div></div>`).join("");
  const groups = spec.map(o=>[`${o.name} powers`, st.rows.filter(r=>r.origin===o.id)]);
  const row = r => { const p = defs.find(x=>x && x.id===r.id) || {};
    // A power CP learned takes no Base Power (Decision 264): the stepper says why.
    const up = (st.left==null || st.left > 0) && r.placed < r.cap && !r.learned;
    const why = r.learned ? Engine.placeBasePower(clone(ch), r.id, 1).why : "";
    return `<div class="pick ${r.placed?"selected":""}"><div class="head"><h2>${esc(r.name)}</h2>
      ${p.cost?`<span class="cost">${esc(p.cost)}</span>`:""}<span class="cost grant">${r.ranked?"rank 1":"no ranks"}</span>
      <div class="controls">${stepper(r.placed, "bp|"+esc(r.id), r.placed>0, up, "Base Powers in "+r.name)}${creating ? whyHtml(why, r.name) : why?`<span class="mod" title="${esc(why)}">⛔</span>`:""}</div></div>
      ${p.flagged?flagHtml(p):""}
      <div class="desc">${esc(p.effect||"")}${p.perRank&&r.ranked?"\nPer rank: "+esc(p.perRank):""}</div></div>`; };
  groups.filter(([, rows])=>rows.length).forEach(([title, rows], i)=>{ h += `<h3 class="sub-sect"${i?"":at}>${esc(title)}</h3>` + rows.map(row).join(""); });
  if (st.stray.length) h += st.stray.map(r=>`<div class="pick"><div class="head"><h2>${esc(r.name)}</h2>
    <span class="cost">not one of your powers</span><div class="controls">${stepper(r.placed, "bp|"+esc(r.id), true, false, "Base Powers in "+r.name)}</div></div></div>`).join("");
  return h;
}

// The write-in block (Decision 153): what it is, its classification, the
// mechanics it uses, then three lists the player writes. Text fields save as
// they're typed without a redraw, so focus stays put; a click redraws.
function writeInHtml(ch, wi){
  const w = ch.archetypeChoices.writeIn, cls = Engine.classification(ch);
  let h = `<div class="sect" role="heading" aria-level="2">Your archetype</div>
    <p class="step-note">${esc(copy("writeInIntro"))}</p>
    <label class="field"><span>What are you?</span>
      <input type="text" data-wi="name" data-todo="writein-name" value="${esc(w.name)}" placeholder="Changeling, ghoul, something worse" maxlength="80"></label>
    <label class="field"><span>Description (optional)</span>
      <textarea data-wi="description" rows="2" placeholder="A sentence or two the table will read.">${esc(w.description||"")}</textarea></label>`;
  h += `<div class="sect" role="heading" aria-level="2">Classification</div>
    <p class="step-note">${esc(copy("writeInClassification"))}</p>
    <div class="cards three" data-todo="writein-class">` + wi.classifications.map(c=>`
    <button class="card ${cls&&cls.id===c.id?"selected":""}" data-wicls="${esc(c.id)}" aria-pressed="${!!cls&&cls.id===c.id}">
      <h3>${esc(c.name)}</h3><p>${esc(c.description||"")}</p></button>`).join("") + `</div>`;
  if (cls && cls.writeIn) h += `<label class="field"><span>${esc(cls.name)}: in your words</span>
    <input type="text" data-wi="classificationText" value="${esc(w.classificationText)}" placeholder="In a word or two" maxlength="60"></label>`;
  h += `<div class="sect" role="heading" aria-level="2">What it uses</div><div class="wi-mechanics">` + wi.mechanics.map(m=>`
    <label class="check"><input type="checkbox" data-wimech="${esc(m.id)}" ${m.on?"checked":""}>
      <span><b>${esc(m.label)}</b>${m.note?` <small>${esc(m.note)}</small>`:""}</span></label>`).join("") + `</div>`;
  if (wi.mechanics.some(m=>m.id==="pools" && m.on)) h += poolsHtml(ch);
  const textList = (key, title, note, noun) => {
    const rows = Array.isArray(w[key]) ? w[key] : [];
    return `<div class="sect" role="heading" aria-level="2">${esc(title)}</div><p class="step-note">${esc(note)}</p>` +
      rows.map((r, i)=>`<div class="pick wi-row">
        <label class="field"><span>Name</span><input type="text" data-wirow="${key}|${i}|name" value="${esc(r.name)}"></label>
        <label class="field"><span>What it does</span><textarea rows="2" data-wirow="${key}|${i}|description">${esc(r.description)}</textarea></label>
        <button class="btn sm" data-wirm="${key}|${i}" aria-label="Remove this ${noun}">Remove</button></div>`).join("") +
      `<button class="btn sm" data-wiadd="${key}">+ Add a ${noun}</button>`;
  };
  h += textList("traits", "Baseline traits", copy("writeInTraits"), "trait");
  const powers = Engine.archetypeContent(ch).powers;
  h += `<div class="sect" role="heading" aria-level="2">Powers</div><p class="step-note">${esc(copy("writeInPowers"))}</p>
    <datalist id="power-uses">${wi.powerUses.map(u=>`<option value="${esc(u)}">`).join("")}</datalist>` +
    powers.map(p=>`<div class="pick wi-row">
      <div class="wi-pair">
        <label class="field"><span>Name</span><input type="text" data-pwf="${esc(p.id)}|name" value="${esc(p.name)}"></label>
        <label class="field"><span>Uses</span><input type="text" list="power-uses" data-pwf="${esc(p.id)}|uses" value="${esc(p.uses)}" placeholder="SFR, TOL, a Kicker die…"></label>
      </div>
      <label class="field"><span>Effect</span><textarea rows="2" data-pwf="${esc(p.id)}|effect">${esc(p.effect)}</textarea></label>
      <button class="btn sm" data-pwrm="${esc(p.id)}" aria-label="Remove this power">Remove</button></div>`).join("") +
    `<button class="btn sm" data-pwadd>+ Add a power</button>`;
  h += textList("vulnerabilities", "Vulnerabilities", copy("writeInVulnerabilities"), "vulnerability");
  return h;
}

// The pools a player names under "Uses another pool" (Decision 313): a row each, the name and Remove, then Add while
// there are fewer than four. Each row is keyed by its id, so a rename or a removal finds its own row.
function poolsHtml(ch){
  const pools = Engine.poolsOf(ch);
  return `<div class="sect" role="heading" aria-level="2">Pools</div>` + pools.map(p=>`<div class="pick wi-row">
      <label class="field"><span>Name</span><input type="text" data-wipool="${esc(p.id)}" value="${esc(p.name)}" placeholder="Glamour, Chi…" maxlength="40"></label>
      <button class="btn sm" data-wipoolrm="${esc(p.id)}" aria-label="Remove this pool">Remove</button></div>`).join("") +
    (pools.length<4 ? `<button class="btn sm" data-wipooladd>+ Add a pool</button>` : "");
}

function renderHistory(){
  return `<label class="field"><span>History</span>
    <textarea data-id="history" placeholder="What shaped them? What do they owe, fear, or want?">${esc(S.ch.identity.history)}</textarea></label>`;
}

function renderSkills(){
  const ch=S.ch, pool=Engine.skillPool(ch), pl=Engine.powerLevel(ch);
  const left = pool.total-Engine.skillSpent(ch);
  // Focused Skills start higher (Decision 134); the header says by how much.
  const focused = Engine.focusedSkillIds(ch);
  const fCap = focused.length ? Engine.skillRankCap(ch, focused[0]) : null;
  const sum = [pool.base, ...pool.stats.map(x=>`${x.id} ${x.value}`), ...(pool.granted?[`${pool.granted} from Advantages`]:[])].join(" + ");
  let h = `<div class="roll-entry">
    <span class="pool">Pool <b data-count="wz:skills:max">${pool.total}</b> <small class="${moreCls("skills").trim()}" data-stepfold>(${esc(sum)})</small> · Remaining <b data-count="wz:skills">${numText(left)}</b> · ${termButtonHtml("max-skill-rank", "Max Rank")} <b>${pl.maxSkillRank}</b>${fCap!=null&&fCap>pl.maxSkillRank?` · ${termButtonHtml("focused-skill", "Focused")} <b>${fCap}</b>`:""}</span>
    <span class="dice-note${moreCls("skills")}" data-stepfold>${termsHtml(copy("skillLineRead"))}</span>
    <span class="dice-note${moreCls("skills")}" data-stepfold>Trained checks: ${esc(D.skillCheckRules.trained)}. Untrained: ${esc(D.skillCheckRules.untrained)}.</span>
    <span class="dice-note rank-hint">Tap a skill's number to pick its rank.</span>
  </div>`;
  const dataWarns = D.skills.map(s=>Engine.skillLine(ch,s.id).dataWarning).filter(Boolean);
  if (dataWarns.length) h += `<div class="flag">⚑ Data issue: ${dataWarns.map(esc).join(" ")}</div>`;
  h += "@@BAR@@BAR";
  const cats = [["combat","Combat"],["utility","Utility"],["general","General"]], secs = sectionList("sk");
  for (const [cid,cname] of cats){
    h += secs.sect(cname) + `<div class="alloc skills" data-filterable${cid===cats[0][0] ? ` data-todo="pool|skills"` : ""}>`;
    for (const s of D.skills.filter(x=>x.category===cid)){
      const rank = ch.skills[s.id]?ch.skills[s.id].rank:0;
      const line = Engine.skillLine(ch, s.id), cap = Engine.skillRankCap(ch, s.id);
      h += `<div class="alloc-row" data-skillrow="${esc(s.id)}">
        <div class="name"><span class="name-line">${esc(s.name)}${focused.includes(s.id)?' <span class="chip gold">focused</span>':""} ${skillStatsHtml(line)}${foldBtn("skill|"+s.id, s.name)}</span><small${foldAttr("skill|"+s.id)}>${esc(s.description)}</small></div>
        ${quickSet("skill|"+s.id, s.name, rank, cap)}
        ${stepper(rank, "skill|"+s.id, rank>0, rank<cap && left>0 && pool.total!=null, s.name, "Raise", rankButton("skill|"+s.id, s.name, rank))}
        <span class="mod ${line.trained?"pos":""}" title="check bonus">${modText(line.checkBonus)}</span>
        ${rankStrip("skill|"+s.id, s.name, rank, cap, pool.total==null ? 0 : left)}
      </div>`;
      // A trained skill may demand choices of its own — Martial Arts styles
      // are the first, and the machinery is the same one the traits use.
      if (rank>0) h += picksHtml("skill", s.id);
    }
    h += `</div>`;
  }
  // P13: the CP step's sticky bar comes here: Remaining in view, a filter, and a jump to each group.
  const bar = jumpBarHtml(secs.list, { sticky:true, filter:{ value:S.skillFilter, placeholder:"Filter skills" }, chipRow:"wiz-skills",
    extra:`<span class="jump-cp ${left<0?"over":""}">Remaining <b data-count="wz:skills">${numText(left)}</b> Skill Points</span>` });
  // A function, so a "$&" or "$'" typed in the filter is text, not a replacement pattern.
  return h.replace("@@BAR@@BAR", ()=>bar);
}

// Decision 279: the fold row at the top of a Character Points list. Which picks it hides is
// applyPickFilter's to decide (S.cpAll is passed to it), so a redraw and a cleared filter agree.
function cpFoldRow(key, n, anyHeld){
  const open = !!(S.cpAll && S.cpAll[key]), singular = key==="advantages" ? "Advantage" : "Disadvantage";
  return `<div class="cp-fold">${open || anyHeld ? "" : `<span class="cp-fold-note"><b>${esc(copy("cpNoneTaken"))}</b></span>`}`
    + `<button class="btn sm" type="button" data-cp-all="${key}" aria-expanded="${open}">${esc(open ? copy("showFewerOptions") : copy("showAllOptions").replace("{n}", n).replace("{label}", singular))}</button></div>`;
}

function renderCP(){
  const ch=S.ch, pl=Engine.powerLevel(ch), a=Engine.archetype(ch);
  const bal = Engine.cp(ch);
  // Decision 152: the classification says which Advantages are open.
  const cls = Engine.classification(ch), gated = !!cls && cls.advantages==="universal";
  const secs = sectionList("cp");
  let top = `<div class="roll-entry">
    <span class="pool" style="margin-left:0" data-float="wz:cp">Base <b>${bal.base}</b> + Disadvantages <b>${bal.granted}</b> = Budget <b data-count="wz:cp:max">${numText(bal.budget)}</b> · Spent <b>${bal.spent}</b> · <span style="color:${bal.left<0?"var(--magenta)":"var(--gold)"}">Remaining <b data-count="wz:cp">${numText(bal.left)}</b></span></span></div>`;
  if (gated) top += ruleHtml(`${a.name} · ${cls.name}: only Universal Advantages are open. Disadvantages, LUCK, and boosts remain open.`);

  // Disadvantages
  let h = secs.sect("Disadvantages", "Disadvantages — grant Character Points (no cap)");
  h += `<div class="group" data-filterable data-cp-list="disadvantages">` +
    cpFoldRow("disadvantages", D.disadvantages.length, D.disadvantages.some(dd=>ch.disadvantages.some(x=>x.id===dd.id && x.rank>0))) +
    D.disadvantages.map(dd=>{
      const cur = (ch.disadvantages.find(x=>x.id===dd.id)||{rank:0}).rank;
      const lock = Engine.optionLock(ch,"disadvantage",dd.id);
      const req  = Engine.requirementState(ch,"disadvantage",dd.id);
      return `<div class="pick ${cur>0?"selected":""}"${cur>0?" data-held":""}>${dd.flagged?flagHtml(dd):""}
        <div class="head"><h2>${esc(dd.name)}</h2>${foldBtn("disadvantage|"+dd.id, dd.name)}<span class="cost grant">+${dd.pointsGranted} CP/rank · max ${dd.maxRank}</span>
        ${constraintHtml("disadvantage",dd.id)}
        <div class="controls">${stepper(cur,"disadv|"+dd.id, cur>0, cur<dd.maxRank && !lock.locked && req.ok, dd.name)}</div></div>
        ${effectsHtml(ch,"disadvantage",dd.id)}
        <div class="desc"${foldAttr("disadvantage|"+dd.id)}>${esc(dd.description)}</div>
        ${cur>0?picksHtml("disadvantage",dd.id):""}</div>`;
    }).join("") + `</div>`;

  // Advantages
  h += secs.sect("Advantages", "Advantages — cost Character Points");
  // A gated classification sees what it can buy first, in the book's order, so a
  // Werewolf doesn't scroll past every Mortal-only Advantage to find its fifteen.
  const heldAdv = ad => ch.advantages.some(x=>x.id===ad.id && x.source!=="natural" && x.rank>0);
  const advList = gated ? D.advantages.filter(ad=>Engine.canBuyAdvantage(ch, ad)).concat(D.advantages.filter(ad=>!Engine.canBuyAdvantage(ch, ad) && heldAdv(ad))) : D.advantages;
  const openCount = gated ? D.advantages.filter(ad=>Engine.canBuyAdvantage(ch, ad)).length : D.advantages.length;
  const heldClosed = gated ? advList.length-openCount : 0;
  h += `<div class="group" data-filterable data-cp-list="advantages" data-todo="pool|cp">${gated?`<p class="cp-count">${openCount} open to ${esc(cls.name)}s${heldClosed?` · ${heldClosed} held that aren't`:""}</p>`:""}` +
    cpFoldRow("advantages", advList.length, advList.some(heldAdv) || D.advantages.some(ad=>ch.advantages.some(x=>x.id===ad.id && x.rank>0))) +
    advList.map(ad=>{
      const cur = (ch.advantages.find(x=>x.id===ad.id && x.source!=="natural")||{rank:0}).rank;
      const natural = ch.advantages.find(x=>x.id===ad.id && x.source==="natural");
      const affordable = bal.left>=ad.cost;
      const lock = Engine.optionLock(ch,"advantage",ad.id);
      const req  = Engine.requirementState(ch,"advantage",ad.id);
      const open = Engine.canBuyAdvantage(ch, ad);
      return `<div class="pick ${cur>0?"selected":""}"${cur>0||(natural&&natural.rank>0)?" data-held":""}>${ad.flagged?flagHtml(ad):""}
        <div class="head"><h2>${esc(ad.name)}</h2>${foldBtn("advantage|"+ad.id, ad.name)}<span class="cost">${ad.cost} CP/rank · max ${ad.maxRank}</span>
        ${natural?`<span class="cost grant">natural ×${natural.rank}</span>`:""}
        ${gated&&ad.universal?`<span class="cost grant">Universal</span>`:""}
        ${constraintHtml("advantage",ad.id)}
        <div class="controls">${open?stepper(cur,"adv|"+ad.id, cur>0, cur<ad.maxRank && affordable && !lock.locked && req.ok, ad.name):cur>0?stepper(cur,"adv|"+ad.id, true, false, ad.name):`<span class="cost">Not for ${esc(cls.name)}s</span>`}</div></div>
        ${effectsHtml(ch,"advantage",ad.id)}
        <div class="desc"${foldAttr("advantage|"+ad.id)}>${esc(ad.description)}</div>
        ${(cur>0||(natural&&natural.rank>0))?picksHtml("advantage",ad.id):""}</div>`;
    }).join("") + `</div>`;

  // LUCK
  const luck = D.resources.luck;
  h += secs.sect("LUCK");
  if (luck.flagged) h += flagHtml(luck);
  const luckCan = Engine.canBoost(ch, "luck", "LUCK");
  h += `<div class="pick"><div class="head"><h2>Buy up LUCK</h2>${foldBtn("luck", "LUCK")}
    <span class="cost">${luck.cpCostPerPoint} CP a point · up to ${pl.maxBoost} (${termButtonHtml("boost-cap", "Max Character Point Boost")})</span>
    <div class="controls"><small class="luck-now">LUCK ${luck.startingValue+ch.trackers.luck.bonus}</small>${stepper(ch.trackers.luck.bonus, "luck|x", ch.trackers.luck.bonus>0, luckCan.ok, "boosts to LUCK")}${whyHtml(luckCan.ok?"":luckCan.why, "LUCK")}</div></div>
    <div class="desc"${foldAttr("luck")}>Everyone starts at ${luck.startingValue}. ${esc(luck.refresh)}</div></div>`;

  // Disciplines: price, starting ranks and prerequisites are the data's (Decision 135); each CP rank is a
  // Boost, so a Discipline rises at most the Max CP Boost above where it starts (Decision 265). The words a
  // refused + shows come from the engine, asked of a copy.
  const refusal = (fn) => { const c = clone(ch), r = fn(c); return r && !r.ok ? r.why : ""; };
  const discs = Engine.disciplineRanks(ch);
  if (discs.length){
    const per = Engine.powerRankCost();
    h += secs.sect("Disciplines", `Disciplines — ${per} CP per rank · up to +${pl.maxBoost} each (Max CP Boost)`);
    h += discs.map(d=>{
      const why = refusal(c=>Engine.buyDisciplineRank(c, d.id, 1)), locked = d.needs && !d.needs.met;
      return `<div class="pick ${d.rank>0?"selected":""}"><div class="head"><h2>${esc(d.name)}</h2>${d.description?foldBtn("disc|"+d.id, d.name):""}
        <span class="cost">${d.base?`starts at ${d.base} · `:""}rank ${d.rank}${d.cap==null?"":` · up to ${d.cap}`}</span>
        ${locked?`<span class="cost">needs ${esc(d.needs.name)} ${d.needs.rank}</span>`:""}
        <div class="controls">${stepper(d.rank,"disc|"+d.id, d.bought>0, !why, d.name)}${whyHtml(why, d.name)}</div></div>
        <div class="desc"${foldAttr("disc|"+d.id)}>${esc(d.description)}</div></div>`; }).join("");
  }

  // Powers CP raises or learns (Decisions 215, 240, 264): the held, ranked archetype powers, then the ones of
  // the character's own Bloodline or Origin it could learn at rank 1. One price, the Disciplines'; a rank is a
  // Boost, held to the Max CP Boost and to Max Starting Rank (or the book's printed maximum, if lower).
  const pcs = Engine.powerCpState(ch);
  if (pcs.length){
    const per = Engine.powerRankCost(), defs = (Engine.archetype(ch)||{}).powers || [];
    const heldRows = pcs.filter(r=>r.held), learnRows = pcs.filter(r=>!r.held);
    const pickRow = r => {
      const why = refusal(c=>Engine.buyPowerRank(c, r.id, 1));
      const p = defs.find(x=>x && x.id===r.id) || {};
      return `<div class="pick ${r.cp>0?"selected":""}"><div class="head"><h2>${esc(r.name)}</h2>${p.effect?foldBtn("apow|"+r.id, r.name):""}
        <span class="cost">${r.learned?"learned with CP · ":r.start>1||(r.cp&&!r.learned)?`starts at ${r.start} · `:""}rank ${r.rank}${r.cap==null?"":` · cap ${r.cap}`}</span>
        <div class="controls">${stepper(r.rank,"apow|"+r.id, r.cp>0, !why, r.name+" with CP", r.held ? "Raise" : "Learn")}${whyHtml(why, r.name)}</div></div>
        ${p.flagged?flagHtml(p):""}
        <div class="desc"${foldAttr("apow|"+r.id)}>${esc(p.effect||"")}${p.perRank&&r.ranked?"\nPer rank: "+esc(p.perRank):""}</div></div>`; };
    h += secs.sect("Powers", `Powers — ${per} CP per rank`);
    if (heldRows.length && heldRows.every(r=>r.cap!=null && r.start >= r.cap))
      h += `<p class="step-note">At this Power Level your powers start, and stay, at rank 1.${learnRows.length?` ${Engine.powerRankCost()} CP still learns one you don't have.`:""}</p>`;
    h += heldRows.map(pickRow).join("");
    if (learnRows.length){
      h += `<h3 class="sub-sect">Powers you don't have yet</h3>`;
      for (const o of Engine.specializationChosen(ch)){
        const own = learnRows.filter(r=>r.origin===o.id);
        if (own.length) h += `<h3 class="sub-sect">${esc(o.name)} powers</h3>` + own.map(pickRow).join("");
      }
      h += learnRows.filter(r=>!r.origin).map(pickRow).join("");
    }
    h += `<p class="step-note">Or write one with your GM under Custom powers, below.</p>`;
  }
  // CP on a power with no row (a hand-edited file, an undo): take-back only.
  const rowIds = new Set(pcs.map(r=>r.id)), cpOn = Engine.powerCpOf(ch);
  const strays = Object.keys(cpOn).filter(id=>!rowIds.has(id));
  const held = new Set(Engine.archetypePowers(ch).map(x=>x.id));
  if (strays.length){
    if (!pcs.length) h += secs.sect("Powers", `Powers — ${Engine.powerRankCost()} CP per rank`);
    h += strays.map(id=>{ const p = ((Engine.archetype(ch)||{}).powers||[]).find(x=>x && x.id===id);
      return `<div class="pick"><div class="head"><h2>${esc(p ? p.name : id)}</h2><span class="cost">${held.has(id) ? "no ranks to raise" : "not a power you hold"}</span>
        <div class="controls">${stepper(cpOn[id],"apow|"+esc(id), true, false, (p ? p.name : id)+" with CP")}</div></div></div>`; }).join("");
  }

  // Custom powers (Decision 216): a GM's gift to a character it is building,
  // for every archetype but the write-in one, whose powers are written free on
  // the Archetype step. One power rank's CP, or free as a GM grant; rank 1.
  if (!Engine.writeInOptions(ch)){
    const per = Engine.powerRankCost(), mine = Engine.ownPowers(ch);
    h += secs.sect("Custom powers", `Custom powers — a GM's, ${per} CP each, or free`);
    h += `<p class="step-note">${esc(copy("powerCustomNote"))}</p>`;
    h += mine.map(p=>`<div class="pick selected"><div class="head"><h2>${esc(p.name)||"Unnamed power"}</h2>
        <span class="cost">${p.boughtWithCp ? `${per} CP` : "GM grant"}</span>
        <div class="controls"><button class="toggle" data-pwrm="${esc(p.id)}" aria-label="Remove ${esc(p.name)||"this power"}">Remove</button></div></div>
        <div class="desc">${esc(p.effect)||"No effect written."}</div></div>`).join("");
    const short = bal.left < per;
    h += `<div class="pick wi-row pw-custom">
      <label class="field"><span>Name</span><input type="text" data-pwcustom="name"></label>
      <label class="field"><span>Description</span><textarea rows="2" data-pwcustom="effect"></textarea></label>
      <label class="check"><input type="checkbox" data-pwcustom-free> GM grant (free)</label>
      <button class="btn" data-pwcustom-go ${short?"disabled":""}>Add power</button>
      <span class="step-note" data-pwcustom-why ${short?"":"hidden"}>${esc(Engine.powerShortWhy(bal.left))}</span></div>`;
  }

  // Starting spells (Decision 111). Here, not on the Archetype step, because
  // Evocation rank and TOL are only final once this step's ranks and boosts
  // are spent. Buying a rank above opens the next tier in the picker.
  const ss = Engine.startingSpells(ch);
  if (ss){
    const gr = Engine.grimoire(ch), book = gr.lines.filter(l=>!l.custom && !l.missing), spellPow = gr.spellPower && gr.spellPower.value;
    // The Origin's part of the count, said only when it adds something: Bound's line reads as no Origin's does.
    const og = ss.origin && ss.origin.adds ? ss.origin : null;
    h += secs.sect("Starting spells", `Starting spells — ${esc(ss.countFrom)} + ${esc(ss.rollDie)}`) + `
      <div class="roll-entry"><span class="die">${esc(ss.rollDie)}</span>
      <input type="text" inputmode="numeric" pattern="[0-9]*" data-archroll="startingSpells" value="${ss.roll==null?"":ss.roll}" aria-label="starting spells roll">
      <span class="pool">${esc(ss.countFrom)} ${ss.base} + roll${og&&ss.roll!=null?` ${ss.roll}`:""}${og?` ${og.adds<0?"−":"+"} ${esc(og.name)} ${Math.abs(og.adds)}`:""} = <b>${ss.count==null?"—":ss.count}</b> spell${ss.count===1?"":"s"} · chosen <b>${ss.have}</b> · TH up to ${ss.cap} (${esc(ss.discipline)} ${ss.cap})</span></div>
      <p class="step-note">${esc(ss.text)}</p>`;
    h += book.map(l=>{
      const over = ss.over.some(o=>o.id===l.id);
      return `<div class="pick selected"><div class="head"><h2>${esc(l.name)}</h2>${foldBtn("spell|"+l.index, l.name)}
        <span class="cost">${esc(l.tier)} · TN ${l.tn==null?"—":l.tn} · TH ${l.th==null?"—":l.th}</span>
        ${over?`<span class="cost over">needs ${esc(ss.discipline)} ${l.printedTH}</span>`:""}
        <div class="controls"><button class="toggle" data-startrm="${l.index}" aria-label="Remove ${esc(l.name)}">Remove</button></div></div>
        <div class="desc"${foldAttr("spell|"+l.index)}>${spText(l.sp&&l.sp.effect, l.effect||"", spellPow)}${spellFlagHtml(Engine.spellById(l.id))}</div></div>`;
    }).join("");
    h += `<button class="btn" data-spellpickopen="wizard">Choose from the book</button>`;
  }

  // Boosts
  h += secs.sect("CP Boosts", `Character Point Boosts — leftover CP on Stats &amp; Skills · Max CP Boost +${pl.maxBoost}, LUCK included`);
  if (D.creationFlow.boostRules.flagged) h += flagHtml(D.creationFlow.boostRules);
  h += `<div class="alloc">`;
  for (const s of D.stats){
    const times = Engine.boostsFor(ch,"stat",s.id);
    const can = Engine.canBoost(ch,"stat",s.id);
    h += `<div class="alloc-row"><div class="name">${s.id} <small>value ${Engine.statValue(ch,s.id)}</small></div>
      ${stepper(times,"boost|stat|"+s.id, times>0, can.ok, "boosts to "+s.name)}${whyHtml(can.ok?"":can.why, s.name)}</div>`;
  }
  h += `</div><div class="alloc" style="margin-top:14px">`;
  for (const id of Object.keys(ch.skills)){
    const def = Engine.skillById(id); if (!def) continue;
    const times = Engine.boostsFor(ch,"skill",id);
    const can = Engine.canBoost(ch,"skill",id);
    h += `<div class="alloc-row"><div class="name">${esc(def.name)} <small>rank ${Engine.skillLine(ch,id).rank}</small></div>
      ${stepper(times,"boost|skill|"+id, times>0, can.ok, "boosts to "+def.name)}${whyHtml(can.ok?"":can.why, def.name)}</div>`;
  }
  if (!Object.keys(ch.skills).length) h += `<p class="step-note">Train skills in Step 6 to boost them here.</p>`;
  h += `</div>`;
  // W22: step 7 is the longest page in the app, so a bar sticks under the
  // header with a filter over the picks, a jump to each section, and the CP
  // still to spend.
  const left = `<button class="jump" type="button" data-heldonly aria-pressed="${!!S.cpHeld}">Held only</button><span class="jump-cp ${bal.left<0?"over":""}" data-float="wz:cp">Remaining <b data-count="wz:cp">${numText(bal.left)}</b> CP</span>`;
  return top + jumpBarHtml(secs.list, { sticky:true, filter:{ value:S.cpFilter, placeholder:"Filter Advantages and Disadvantages" }, extra:left, chipRow:"wiz-cp" }) + h;
}

// "Starting Ç: 12,000 + 10,000 Wealthy = 22,000": the roll times the multiplier, and what a trait adds at the start.
function startingCreditsLine(ch){
  const sc=Engine.startingCredits(ch);
  if (sc.total==null) return `Starting ${CR} <b>—</b>`;
  const n=v=>v.toLocaleString("en-US");
  if (!sc.bonus.length) return `Starting ${CR} <b>${sc.total}</b>`;
  return `Starting ${CR} <b>${n(sc.roll*sc.multiplier)}</b>${sc.bonus.map(b=>` + <b>${n(b.amount)}</b> ${esc(b.name)}`).join("")} = <b>${n(sc.total)}</b>`;
}

// Q11 (PT24): a Boost's target as the player knows it: a skill's name, a stat's key, anything else as written.
function boostLabel(b){
  const id = b && b.targetId;
  const def = b && b.targetType==="skill" && typeof id==="string" ? Engine.skillById(id) : null;
  return def ? def.name : String(id==null ? "" : id);
}
function renderReview(){
  const ch=S.ch, pl=Engine.powerLevel(ch), a=Engine.archetype(ch);
  const der=Engine.derived(ch), hp=Engine.health(ch), t=Engine.statTable(ch);
  const issues = Engine.validate("review",ch);
  const blocked = issues.some(i=>i.level==="error");
  let h = `<div class="roll-entry"><span class="die">Çredits: ${esc(pl.startingCredits.roll)} × ${pl.startingCredits.multiplier}</span>
    <input type="text" inputmode="numeric" pattern="[0-9]*" data-roll="credits" data-todo="credits" value="${ch.creation.rolls.credits==null?"":ch.creation.rolls.credits}" aria-label="credits roll">
    <span class="pool">${startingCreditsLine(ch)}</span></div>`;
  h += `<div class="review-block"><h2>${esc(charName(ch, "Unnamed"))}</h2>${intakeHtml(ch)}<div class="kv">
    <span class="k">Archetype</span><span class="v">${a?esc(Engine.archetypeContent(ch).name):"—"}${Engine.archetypeLine(ch)?" · "+esc(Engine.archetypeLine(ch)):""}${showsStatus(a)?" · "+esc(statusLabel(a.status)):""}</span>
    <span class="k">Power Level</span><span class="v">${esc(pl.name)}</span>
    <span class="k">Stats</span><span class="v">${D.stats.map(s=>s.id+" "+t[s.id].value).join(" · ")}</span>
    <span class="k">Derived</span><span class="v">TOL ${der.TOL} · WILL ${der.WILL} · SAN ${der.SAN}% · ${hp.levels} HL / ${hp.total} HP · LUCK ${D.resources.luck.startingValue+ch.trackers.luck.bonus}</span>
    <span class="k">Skills</span><span class="v">${Object.keys(ch.skills).map(id=>{const l=Engine.skillLine(ch,id);return esc(l.def.name)+" "+l.rank;}).join(" · ")||"—"}</span>
    <span class="k">Advantages</span><span class="v">${ch.advantages.map(x=>{const d2=Engine.advById(x.id);return esc(d2?d2.name:x.id)+(x.rank>1?" ×"+x.rank:"")+(x.source==="natural"?" (natural)":"");}).join(" · ")||"—"}</span>
    <span class="k">Disadvantages</span><span class="v">${ch.disadvantages.map(x=>{const d2=Engine.disById(x.id);return esc(d2?d2.name:x.id)+(x.rank>1?" ×"+x.rank:"");}).join(" · ")||"—"}</span>
    <span class="k">Boost ledger</span><span class="v">${ch.creation.boosts.map(b=>esc(boostLabel(b))+" ×"+b.times).join(" · ")||"—"}</span>
  </div></div>`;
  h += wizIssuesHtml(issues);
  h += `<div class="wiznav">
    <button class="btn" data-nav="-1">Back</button>
    <button class="btn" data-export="draft">Export draft</button>
    <button class="btn go${blocked ? "" : lockRingCls()}" data-lock="1" ${blocked?"disabled":""}>Lock &amp; Export</button>
    ${wizWhyHtml(issues)}
  </div>
  <p class="step-note" style="margin-top:12px">Locking finalizes creation. The exported <span style="font-family:var(--mono)">.shadows.json</span> is the character — keep it, share it, bring it to the table.</p>`;
  return h;
}

// ── Home ─────────────────────────────────────────────────────────────
// The roster (R10, Decision 141): every character this browser keeps, the
// most recently changed first, each with open, export, copy (Decision 327) and remove. A card
// says when its changes haven't reached a file, because browser storage is
// a convenience and the exported file is the copy that lasts.
function whenText(iso){
  const t=Date.parse(iso); if (!Number.isFinite(t)) return "";
  const m=Math.round((Date.now()-t)/60000);
  if (m<1) return "just now";
  if (m<60) return m+" min ago";
  const h=Math.round(m/60); if (h<24) return h+" h ago";
  const d=Math.round(h/24); if (d===1) return "yesterday";
  return d<7 ? d+" days ago" : new Date(t).toLocaleDateString();
}
const stepOf = (n, max=STEPS.length-1) => { n=Number(n); return Number.isInteger(n) && n>=0 && n<=max ? n : 0; };
function rosterCardHtml(e){
  const c=Engine.migrate(clone(e.ch)), locked=!!c.creation.locked, id=esc(e.id);
  const arch=D.archetypes.find(a=>a.id===c.identity.archetype);
  const dead=Engine.deathState(c).dead;   // DD1: computed here, never stored
  const where = dead ? deathCopy().dead : locked ? "Sheet · "+((SHEET_SECTIONS.find(s=>s.id===normSection(e.section))||SHEET_SECTIONS[0]).label)
                       : `Draft · step ${stepOf(e.step)+1} of ${STEPS.length}`;
  const bits=[arch?Engine.archetypeContent(c).name:"", whenText(e.changed)?"changed "+whenText(e.changed):""].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card${dead?" dead":""}" data-card="${id}">
    <div class="roster-top"><b class="roster-name">${esc(charName(c, "Unnamed"))}</b><span class="roster-where">${esc(where)}</span></div>
    <div class="roster-meta"><span class="roster-tag">${esc(Engine.tagNumber(c)||e.id)}</span>${bits?" · "+bits:""}</div>
    ${unexported(e)?`<div class="roster-unexported">Changes not exported yet</div>`:""}
    <div class="roster-actions">
      <button class="btn primary sm" data-open="${id}">${locked?"Open sheet":"Resume draft"}</button>
      <button class="btn sm" data-exportchar="${id}">Export</button>
      <button class="btn sm" data-copychar="${id}">Copy</button>
      <button class="btn sm" data-remove="${id}">Remove</button>
    </div></li>`;
}
// Opens what's stored now, not the copy Home drew: another tab may have played since (Decision 325). `section`: the tab of the
// sheet to land on (Load the newer copy keeps this tab's).
function openEntry(drawn, section){
  const e=savedChar(drawn.id);
  if (!e){ notice("That character isn't in this browser any more."); renderHome(); return; }
  const c=Engine.migrate(clone(e.ch));
  lastSaved=null; untouched=null; stale=null;
  // Resume must migrate like every other load path: a draft saved under an
  // older schema otherwise comes back with its data where no reader looks.
  S = c.creation.locked
    ? Object.assign({screen:"sheet", ch:c, step:0, maxReached:STEPS.length-1, section:normSection(section || e.section)}, loadFindings(c))
    : {screen:"wizard", ch:c, step:stepOf(e.step), maxReached:Math.max(stepOf(e.step), stepOf(e.maxReached)), section:"main"};
  update();
}
// Decision 327: Copy reads what's stored now, not the entry Home drew (Decision 325), makes the copy in the engine, saves it as its
// own entry at the original's step or tab, and opens it. A refused write adds nothing and leaves Home as it was.
const COPY_FAILED = "This browser couldn't save a copy. Export or remove a character to make room, then try again.";
function copyEntry(drawn){
  const e=savedChar(drawn.id);
  if (!e){ notice("That character isn't in this browser any more."); renderHome(); return; }
  const c=Engine.copyCharacter(clone(e.ch)), id=c.meta.id;
  try{ writeEntry(id, c, e, c.meta.updated, null); }
  catch(err){ renderHome(); notice(COPY_FAILED); return; }
  openEntry({ id });
  const name=charName(c, "");
  notice(name ? `This is ${name}. The original is still on Home.` : "This is a copy. The original is still on Home.");
}
function exportEntry(e){ exportCharacter(Engine.migrate(clone(e.ch))); }
function askRemove(e){
  const c=Engine.migrate(clone(e.ch)), who=esc(charName(c));
  const risk = !e.exported ? `This browser holds the only copy of <b>${who}</b>. Once it's removed, it's gone.`
    : unexported(e) ? `<b>${who}</b> has changes you haven't exported. Once it's removed, they're gone.`
    : `Your exported file of <b>${who}</b> isn't touched. Import it to bring the character back.`;
  openModal({ title:`Remove ${charName(c)}?`,
    html:`<p>This removes <b>${who}</b> (${esc(e.id)}) from this browser.</p><p class="step-note">${risk}</p>`,
    foot:`<button class="btn" data-modalclose>Cancel</button>
      <button class="btn" data-removeexport>Export, then remove</button>
      <button class="btn danger" data-removego>Remove</button>`,
    bind(body, foot){
      const go=()=>{ closeModal(); removeChar(e.id); renderHome(); };
      foot.querySelector("[data-removeexport]").onclick=()=>{ exportEntry(e); go(); };
      foot.querySelector("[data-removego]").onclick=go;
      foot.querySelector("[data-modalclose]").focus();
    } });
}
// Home's New character, and the death prompt's (DD1).
function startNewCharacter(){
  // A new character is saved once the player changes something, so a
  // stray click leaves no empty entry behind.
  const fresh=Engine.newCharacter();
  lastSaved=null; untouched=JSON.stringify(fresh);
  S={screen:"wizard", ch:fresh, step:0, maxReached:0, section:"main"}; update();
}
function renderHome(){
  paintDeath(null);   // DD1: goHome comes here without renderMain
  const app=$("app"); if (app){ app.classList.remove("sheet-mode", "table-mode"); app.classList.add("home-mode"); }
  renderTopChrome(); closeVitals(); renderDrawer();   // a pinned panel goes with the sheet
  syncHelp();   // and a table's Help goes with the table (gm.js, Decision 278)
  releaseMain();
  readOnlyChar=null;   // a seat's copy the GM read goes with the table (Decision 256)
  const roster = rosterEntries(), tables = gmTableEntries();
  $("main").innerHTML = `<div class="home-hero">
    <h1>Character Intake</h1>
    <p>NYTE City doesn't care who you were. Build who you're going to be.</p>
    <div class="home-actions">
      <button class="btn go" id="btn-new">New character</button>
      <button class="btn" id="btn-import">${featureOn("gm")?"Import a file":"Import .shadows.json"}</button>
      <input type="file" id="file-import" accept=".json,.shadows.json" style="display:none">
    </div>
    ${roster.length?`<section class="roster" aria-labelledby="roster-h">
      <h2 id="roster-h" class="roster-h">Your characters</h2>
      <ul class="roster-list">${roster.map(rosterCardHtml).join("")}</ul>
      <p class="step-note">Characters stay in this browser until you remove them, but it isn't a backup: clearing site data erases every one. The exported <span style="font-family:var(--mono)">.shadows.json</span> is the copy that lasts.</p>
    </section>`:""}${gmTablesHtml(tables)}
    <div class="home-news" id="homenews">${whatsNewHomeHtml()}</div>
    <p class="step-note" style="margin-top:14px">Playing at the table instead? <button class="btn sm" id="btn-print-blank">Print a blank character sheet</button></p>${gmDoorHtml()}
    </div>`;
  $("btn-new").onclick=startNewCharacter;
  $("btn-print-blank").onclick=()=>printSheet(null);
  const byId = id => roster.find(e=>e.id===id);
  const main=$("main");
  main.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openEntry(byId(b.dataset.open)));
  main.querySelectorAll("[data-exportchar]").forEach(b=>b.onclick=()=>{ exportEntry(byId(b.dataset.exportchar)); renderHome(); });
  main.querySelectorAll("[data-copychar]").forEach(b=>b.onclick=()=>copyEntry(byId(b.dataset.copychar)));
  main.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>askRemove(byId(b.dataset.remove)));
  // A tap anywhere on a card opens it; its buttons keep their own.
  main.querySelectorAll("[data-card]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) openEntry(byId(li.dataset.card)); });
  $("btn-import").onclick=()=>$("file-import").click();
  $("file-import").onchange=e=>{
    const f=e.target.files[0]; if(!f) return;
    const rd=new FileReader();
    rd.onload=()=>{
      let raw;
      try{ raw=JSON.parse(rd.result); }
      catch(err){ notice(featureOn("gm") ? GM_NOT_A_FILE : "That file didn't parse as a character: "+err.message); return; }
      // Read the file's kind before anything else: migrate() reads any object as
      // a character, so a table file used to open as a blank one (Decision 170).
      const kind=Engine.fileKind(raw);
      if ((kind==="table" || kind==="pack") && featureOn("gm")){ gmImportFile(raw, kind, f.name); return; }
      if (kind!=="character"){ notice(featureOn("gm") ? GM_NOT_A_FILE : "That file isn't a character."); return; }
      let c;
      const asRead=clone(raw);   // migrate() fills raw's own TAG in, so what the file brought is read before it
      try{ c=Engine.migrate(raw); }
      catch(err){ notice("That file didn't parse as a character: "+err.message); return; }
      // An old file with no TAG: if this browser already holds that character (same created
      // and name) under another TAG, read the file as it, so the older-copy ask decides (Decision 326).
      if (!savedChar(intakeOf(c)) && Engine.fileTag(asRead)===null){
        const hit=Engine.untaggedMatch(asRead, rosterEntries().map(e=>Engine.migrate(clone(e.ch))));
        if (hit) c.meta.id=hit;
      }
      const locked=!!(c.creation && c.creation.locked), id=intakeOf(c);
      // A different character is added. The only question left is a file
      // older than the copy this browser keeps of the same character (B18).
      const have=(savedChar(id)||{}).ch;
      guardReplace(have, c, { title:`Open an older copy of ${charName(have)}?`,
        lead:`This file is an older copy of <b>${esc(charName(c))}</b> (${esc(Engine.tagNumber(c))}) than the one saved in this browser. Opening it puts it in place of the newer one.`,
        go:"Open the older copy" }, ()=>{
          lastSaved=null; untouched=null;
          const found=loadFindings(c);   // counted before the render: a plain version note is shown once and then cleared
          S=Object.assign({screen: locked?"sheet":"wizard", ch:c, step:0, maxReached:STEPS.length-1, section:"main"}, found);
          update();
          markExported(id);   // the file just opened holds what's now saved
          readIn("character", c, { file:f.name, issues:found.importIssues.length });   // last: the page is open, the readout goes over it (Decision 319)
        });
    };
    rd.readAsText(f);
    e.target.value="";      // the same file can be chosen again after a Cancel
  };
  bindGmHome(tables);
  renderLedger(); renderVitals();
}

const RENDER = { "power-level":renderPowerLevel, "concept":renderConcept, "stats":renderStats,
  "archetype":renderArchetype, "history":renderHistory, "skills":renderSkills,
  "character-points":renderCP, "review":renderReview };

// ── A press while a number is half typed (Decision 393) ──────────────
// The field that holds the keyboard, if it is one of the step's fields; and a stepper's field whose typed number isn't saved.
const wizField = () => { const a=document.activeElement, main=$("main"); return a && main && main.contains(a) && a.matches("input:not([type=checkbox],[type=radio]), textarea") ? a : null; };
const wizDirty = main => [...main.querySelectorAll("[data-val]")].find(f => f.value !== f.defaultValue) || null;
// One owner for the presses that don't save a typed number themselves: a tip, a ⛔, the fold's summary, the header's buttons,
// Vitals, Show all and the spell picker keep the field's focus, so no blur redraws them from under the press. Registered
// once, so no redraw ever adds a second. The steppers, chips, ranks, the bar and the step list save for themselves.
const WIZ_SAVE_FIRST = "header.top button, [data-wiz-vitals], [data-cp-all], [data-spellpickopen]";
document.addEventListener("mousedown", e=>{
  if (S.screen!=="wizard" || !wizField()) return;
  if (e.target.closest && e.target.closest("[data-tip], [data-demands] > summary, [data-stepmore], " + WIZ_SAVE_FIRST)) e.preventDefault();
});
// Those buttons save the number first; the save redraws them, so the press goes on to the new button.
document.addEventListener("click", e=>{
  if (S.screen!=="wizard" || !wizField()) return;
  const b = e.target.closest && e.target.closest(WIZ_SAVE_FIRST); if (!b) return;
  const main = $("main"), dirty = wizDirty(main);
  if (!dirty){ b.focus({ preventScroll:true }); return; }
  const root = b.closest("header.top, #vitals, #main");
  const key = b.isConnected && root ? (root.id ? "#"+root.id : "header.top") + " " + (b.id ? "#"+b.id : dataKey(b)) : null;
  commitTyped(dirty);
  e.preventDefault(); e.stopPropagation();
  const now = key && document.querySelector(key);
  if (now && !now.disabled){ now.focus({ preventScroll:true }); now.click(); }
}, true);

// ── Help in the wizard (Decision 393) ────────────────────────────────
// A third host of shared.js's Help: its head, list and Vocab are the sheet's, its words and text `wizardGuide`'s, one context
// per step. It starts closed; from 1280px it is a column in the rail's place, narrower a flyout that a change of step shuts.
const wizUi = () => Object.assign({}, sheetGuide().ui, D.wizardGuide.ui);
const wizHelpContext = () => { const st=STEPS[S.step]; return st && D.wizardGuide.contexts[st.id] ? st.id : "power-level"; };
function wizHelpHtml(id){
  const u=wizUi(), c=D.wizardGuide.contexts[id], by=c.wordsBy||{}, arch=S.ch.identity.archetype;
  const words=sheetHelpWordsHtml([...c.words, ...(Object.prototype.hasOwnProperty.call(by, arch) ? by[arch] : [])]);
  const head = helpHeadHtml(c.title, [{ view:null, attr:"data-hpage", label:u.pageTab }, { view:"words", attr:"data-hwords", label:u.wordsLink }], u);
  return head + `<h3 class="ref-sub dos-l">${esc(u.forLabel)}</h3><p class="dos-p">${helpMd(c.for)}</p>
    ${words ? `<h3 class="ref-sub dos-l">${esc(u.wordsLabel)}</h3>${words}` : ""}
    ${c.tips.length ? `<h3 class="ref-sub dos-l">${esc(u.tipsLabel)}</h3><ul class="help-tips">${c.tips.map(t=>`<li>${helpMd(t)}</li>`).join("")}</ul>` : ""}`;
}
const wizPanelHtml = id => S.helpView==="words" ? sheetWordsHtml() : wizHelpHtml(id);
const wizPanelKey = id => S.helpView==="words" ? sheetPanelKey(id) : wizHelpHtml(id);
HELP_HOSTS.wizard = {
  id:"wizard", btn:"[data-whelp]",
  open:()=>!!S.wizHelpOpen,
  setOpen(on){ S.wizHelpOpen=on; },
  // One flyout at a time (Decision 166): below 1280px an open vitals flyout gives way.
  opened(){ if (!helpPinRoom() && S.vitalsOpen) closeVitals(); },
  left(){ S.wizHelpOpen=false; },
  context:wizHelpContext,
  keepView:view=>view==="words",
  key:wizPanelKey, bodyHtml:wizPanelHtml, bind(){},
};

// SM6: how tall Continue's bar is, for the focus margin on a phone: large text makes it two or three rows.
let navWatch = null;
function bindNavHeight(main){
  if (navWatch){ navWatch.disconnect(); navWatch=null; }
  const nav=main.querySelector(".wiznav"); if (!nav) return;
  const set=()=>main.style.setProperty("--nav-live", nav.offsetHeight+"px");
  set();
  if (window.ResizeObserver){ navWatch=new ResizeObserver(set); navWatch.observe(nav, { box:"border-box" }); }
}

// SM6: the chips' row scrolls sideways, and the sticky bar's `top` goes up by the row's height, so the row slides under the header
// while the filter and the count stay. The height is measured (the filter's place in the bar), not written: text can be large.
let chipRowWatch = null;
function bindChipRow(main){
  if (chipRowWatch){ chipRowWatch.disconnect(); chipRowWatch=null; }
  const bar=main.querySelector(".jumpbar.chiprow"); if (!bar) return;
  bindScrollRows(bar);
  const input=bar.querySelector("input");
  const set=()=>bar.style.setProperty("--chips-live", Math.max(0, input.offsetTop - (parseFloat(getComputedStyle(bar).paddingTop)||0))+"px");
  set();
  if (window.ResizeObserver){ chipRowWatch=new ResizeObserver(set); chipRowWatch.observe(bar); }
}

// ── Wizard event wiring ──────────────────────────────────────────────
// Runs on the sheet too, for what both screens share: Home, the load notice.
function bindMain(){
  const main=$("main"), ch=S.ch;
  // navigation
  main.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>goStep(S.step+Number(b.dataset.nav), b.dataset.nav==="1"));
  main.querySelectorAll("[data-importdismiss]").forEach(b=>b.onclick=()=>{ S.importIssues=[]; update(); });
  // selections
  main.querySelectorAll("[data-pl]").forEach(b=>b.onclick=()=>{ ch.creation.powerLevel=b.dataset.pl; update(); });
  main.querySelectorAll("[data-stat-rolled]").forEach(b=>b.onchange=()=>{ ch.creation.statMethod=b.checked?"rolled":"flat"; update(); });
  main.querySelectorAll("[data-arch]").forEach(b=>b.onclick=()=>{
    if (ch.identity.archetype===b.dataset.arch){ update(); return; }
    wizChange(wizOldName("arch"), ()=>{
      ch.identity.archetype=b.dataset.arch;
      resetArchetypeChoices(ch);
      S.natAll=false;
      S.specAll=false;   // Decision 276: Show all was for the last archetype's options; a new one's complete set folds
    });
  });
  // The press keeps focus in a typed field, so no redraw takes the button from under it (as a stepper's does, J3).
  main.querySelectorAll("[data-wizback]").forEach(b=>b.onmousedown=e=>{ if ([...main.querySelectorAll("[data-val]")].some(f=>f.value!==f.defaultValue)) e.preventDefault(); });
  main.querySelectorAll("[data-wizback]").forEach(b=>b.onclick=()=>{
    const e=wizBackNow(); if (!e){ update(); return; }
    wizUndo(e);
    const card=main.querySelector(attrSel("data-arch", S.ch.identity.archetype)); if (card) card.focus({ preventScroll:true });
  });
  // One handler for every archetype's specialization (A3). Single-select
  // replaces; multi-select toggles. Over-picking is deliberately allowed —
  // validate() says "Too many", and an error you can read beats a click that
  // silently does nothing.
  main.querySelectorAll("[data-spec-all]").forEach(b=>b.onclick=()=>{ S.specAll=!S.specAll; update(); });
  main.querySelectorAll("[data-nat-all]").forEach(b=>b.onclick=()=>{ S.natAll=!S.natAll; update(); });
  main.querySelectorAll("[data-cp-all]").forEach(b=>b.onclick=()=>{
    const k=b.dataset.cpAll; S.cpAll=Object.assign({}, S.cpAll, { [k]: !(S.cpAll && S.cpAll[k]) });
    update();
    const again=main.querySelector(`[data-cp-all="${k}"]`); if (again) again.focus({ preventScroll:true });
  });
  main.querySelectorAll("[data-demands]").forEach(d=>d.ontoggle=()=>{ S.demandsOpen=d.open; });
  // In place, so a half-typed number keeps its field and what's in it (the mousedown, below, keeps the focus).
  main.querySelectorAll("[data-stepmore]").forEach(b=>b.onclick=()=>{
    const open = S.stepMore!==b.dataset.stepmore; S.stepMore = open ? b.dataset.stepmore : null;
    main.querySelectorAll("[data-stepfold]").forEach(el=>el.classList.toggle("step-fold", !open));
    b.setAttribute("aria-expanded", String(open)); b.textContent = copy(open ? "stepLess" : "stepMore");
  });
  // Decision 342: the Origin. One choice; the chosen one again clears it. The Origin isn't a specialization, so nothing
  // of its pools changes with it, and no spell already chosen is removed (AEQ49).
  main.querySelectorAll("[data-origin]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.origin, chosen=Engine.originChosen(ch);
    Engine.setOrigin(ch, chosen && chosen.id===id ? null : id);
    update();
    const again=main.querySelector(`[data-origin="${id}"]`); if (again) again.focus({ preventScroll:true });
  });
  main.querySelectorAll("[data-spec]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.spec, ac=ch.archetypeChoices;
    if (!Array.isArray(ac.specialization)) ac.specialization=[];
    const before = ac.specialization[0], name = wizOldName("spec");
    wizChange(name, ()=>{
    if (Engine.specializationNeed(ch) <= 1) ac.specialization=[id];
    else {
      const i=ac.specialization.indexOf(id);
      if (i>=0) ac.specialization.splice(i,1); else ac.specialization.push(id);
    }
    // The Professional's focused-skill and natural-advantage pools hang off
    // the subtype, so changing it invalidates both — including the entries
    // natural advantages mirror into ch.advantages, which the old
    // single-select handler cleared on one side only.
    if (ac.specialization[0]!==before){
      S.natAll=false;   // Decision 280: Show all was for the last subtype's pool
      ac.focusedSkillPicks=[]; ac.naturalAdvantages=[];
      ch.advantages=ch.advantages.filter(x=>x.source!=="natural");
      // Decision 200: the choices were the old Bloodline's, and so were the
      // Base Powers placed in its powers. Innate ones stay where they are.
      ac.optionPicks={};
      const pool=new Set(Engine.powerPool(ch).map(p=>p.id));
      for (const id of Object.keys(ac.basePowers||{})) if (!pool.has(id)) delete ac.basePowers[id];
      for (const id of Object.keys(ac.powerCp||{})) if (!pool.has(id)) delete ac.powerCp[id];
    }
    });
  });
  // A specialization's creation choices (Decision 200). Picking redraws;
  // typing a tenet saves without one, so focus stays put.
  main.querySelectorAll("[data-optpick]").forEach(b=>b.onclick=()=>{
    const [cid, val]=b.dataset.optpick.split("|");
    Engine.setOptionPick(ch, cid, val); update();
  });
  main.querySelectorAll("[data-opttext]").forEach(inp=>inp.oninput=()=>{
    const [cid, fid]=inp.dataset.opttext.split("|");
    Engine.setOptionPick(ch, cid, inp.value, fid); update(false); refreshNav();
  });
  // Pick controls. `data-sel` is "<kind>|<entryId>|<pickId>|<slot>"; the
  // engine owns distinctness and the slot cap, so a refusal comes back with a
  // reason and the control simply re-renders to what is actually stored.
  const applySel = (el, val) => {
    const [kind, entryId, pickId, slot] = el.dataset.sel.split("|");
    const r = Engine.setSelection(ch, kind, entryId, pickId, Number(slot), val);
    if (!r.ok && r.why) el.title = r.why;
    return r;
  };
  main.querySelectorAll("select[data-sel]").forEach(el=>el.onchange=()=>{ applySel(el, el.value); update(); });
  main.querySelectorAll("input[data-sel]").forEach(el=>el.oninput=()=>{
    applySel(el, el.value);
    update(false); refreshNav();
  });
  main.querySelectorAll("[data-fskill]").forEach(b=>b.onclick=()=>{
    const r = Engine.toggleFocusedPick(ch, b.dataset.fskill);
    if (!r.ok && r.why) b.title = r.why;
    update();
  });
  // steppers
  // J3: a press on a stepper's buttons while its field holds a typed value. The mousedown keeps focus in the field (so
  // no blur and no redraw land between the press and its click); the click commits the typed value first, then presses.
  // Any stepper's field in #main, not only the pressed button's own: a field left with a typed value (even another
  // stepper's) would otherwise blur on the press, and its deferred commit would run after the press's redraw.
  const dirtyField = () => wizDirty(main);
  main.querySelectorAll("[data-step]").forEach(b=>b.onmousedown=e=>{ if (dirtyField()) e.preventDefault(); });
  main.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{
    // A typed value commits first, then the press is taken on the button as the commit left it: a value that greys
    // the button out stops the press (its disabled state is the gate, not applyStep).
    let btn = b;
    const pending = dirtyField();
    if (pending){
      commitTyped(pending);
      btn = main.querySelector(attrSel("data-step", b.dataset.step));
      if (!btn || btn.disabled) return;
    }
    const [key,delta]=btn.dataset.step.split("|").reduce((acc,part,i,arr)=>{
      if(i===arr.length-1) acc[1]=Number(part); else acc[0]=(acc[0]?acc[0]+"|":"")+part; return acc; },[null,0]);
    // Decision 279: a − that folds the pick away takes the stepper with it; the list's fold button stands in.
    const list = btn.closest("[data-cp-list]"), listKey = list && list.dataset.cpList, had = document.activeElement===btn;
    applyStep(key, delta); update(); announceStep(btn.dataset.step);
    const now = document.activeElement;   // keepPlace may have put it on the pick before the filter hid it
    if (had && listKey && (!now || now===document.body || now.closest("[hidden]"))){
      const fb = main.querySelector(`[data-cp-all="${listKey}"]`); if (fb) fb.focus({ preventScroll:true });
    }
  });
  // J3 (W121): a stepper's value is a field. Enter or leaving it commits a whole number; Escape puts the value back;
  // the arrows step by one, through the same press the buttons make.
  // Leaving the field by Tab or a click elsewhere: the commit waits a tick, so focus has moved, and the redraw puts
  // focus on whatever the player went to (its twin), not on <body>.
  // Q1 (Decision 332): a field takes focus with its value selected, so a typed number replaces it. A click's own
  // mouseup would put the caret back, so the first mouseup after a click that gave it focus is let go; a click into a
  // field already holding focus places the caret as usual.
  main.querySelectorAll("[data-val]").forEach(f=>{
    f.onfocus = () => f.select();
    // The flag is the field's key, held outside the page: leaving the last field redraws between this mousedown and its
    // mouseup (the deferred commit), and the new node must still know its click gave it focus. Not a data- attribute:
    // keepPlace finds a field by all of them.
    f.onmousedown = () => { freshKey = document.activeElement!==f ? f.dataset.val : null; };
    f.onmouseup = e => { if (freshKey!==null && freshKey===f.dataset.val){ e.preventDefault(); freshKey = null; } };
    f.onchange = () => setTimeout(() => commitTyped(f), 0);
    f.onkeydown = e => {
      if (e.key==="Enter"){
        e.preventDefault();
        const held = [...main.querySelectorAll("[data-val]")].some(g => g.value.trim()!==g.defaultValue);   // a change commits and stays (Decision 314); none moves on
        commitTyped(f);
        if (!held && !e.repeat && !e.isComposing) continueByEnter();   // a held-down Enter commits, never moves on too
      }
      else if (e.key==="Escape"){ e.preventDefault(); f.value = f.defaultValue; }
      else if (e.key==="ArrowUp" || e.key==="ArrowDown"){ e.preventDefault(); pressOne(f, e.key==="ArrowUp" ? 1 : -1); }
    };
  });
  // A chip is a press like the stepper's buttons (J3): a typed value left in a field commits first, and the mousedown
  // keeps focus where it is so no blur and no redraw land between the press and its click.
  // A redraw refocuses the field's twin (keepPlace) before these handlers are bound, so its focus never ran onfocus:
  // a field holding focus as the handlers go on is selected here.
  { const af = document.activeElement; if (af && af.matches && af.matches("[data-val]") && main.contains(af)) af.select(); }
  main.querySelectorAll("[data-qset]").forEach(b=>b.onmousedown=e=>{ if (dirtyField()) e.preventDefault(); });
  main.querySelectorAll("[data-qset]").forEach(b=>b.onclick=()=>{
    const want = b.dataset.qset, pending = dirtyField();
    let chip = b;
    if (pending){
      commitTyped(pending);
      chip = main.querySelector(attrSel("data-qset", want));
      if (!chip) return;
    }
    if (chip.getAttribute("aria-pressed")==="true") return;
    const i = want.lastIndexOf("|"), key = want.slice(0,i);
    stepTo(key, Number(want.slice(i+1)));
    announceField(key);
  });
  // WZ4: the number opens and closes its strip, a rank in it steps the row there. A typed value left in a field commits
  // first, as a chip's press does. Both leave the number where it was on the screen and give it the focus.
  const rankNumber = key => main.querySelector(attrSel("data-ranks", key));
  const rankTop = key => { const b=rankNumber(key); return b ? b.getBoundingClientRect().top : null; };
  const holdNumber = (key, was) => {
    const b=rankNumber(key); if (!b) return;
    b.focus({ preventScroll:true });
    const dy = was==null ? 0 : b.getBoundingClientRect().top - was; if (dy) pageScrollBy(dy);
  };
  const commitPending = () => { const f=dirtyField(); if (f) commitTyped(f); };
  // PT50: a press on the bar or the step list straight after typing. Leaving the field moved the bar on a phone and redrew it
  // under the press, so Continue did nothing, or went on without the number. The mousedown keeps focus where it is, and the
  // click saves first; a value that greys the button out stops the press.
  const saveFirst = (e, root) => {
    const b = e.target.closest && e.target.closest("[data-nav],[data-lock],[data-goto]"), key = b && ["nav","lock","goto"].find(k=>k in b.dataset);
    if (dirtyField()){
      commitPending();
      const twin = key && root().querySelector(attrSel("data-"+key, b.dataset[key]));
      if (b && (!twin || twin.disabled)){ e.preventDefault(); e.stopPropagation(); return; }
    }
    const f = wizField(); if (f && !f.matches("[data-val]")) f.blur();   // a field that saves on change saves now
  };
  const bar = main.querySelector(".wiznav"), steps = $("ledger");
  if (S.screen==="wizard" && bar){
    bar.onmousedown = e=>{ if (wizField()) e.preventDefault(); };
    bar.addEventListener("click", e=>saveFirst(e, ()=>main), true);
    // One pair on the step list, which outlives the page's redraws.
    steps.onmousedown = e=>{ if (S.screen==="wizard" && wizField()) e.preventDefault(); };
    if (steps._saveFirst) steps.removeEventListener("click", steps._saveFirst, true);
    steps._saveFirst = e=>{ if (S.screen==="wizard") saveFirst(e, ()=>steps); };
    steps.addEventListener("click", steps._saveFirst, true);
  }
  main.querySelectorAll("[data-ranks], [data-rankset]").forEach(b=>b.onmousedown=e=>{ if (dirtyField()) e.preventDefault(); });
  main.querySelectorAll("[data-ranks]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.ranks, was=rankTop(key);
    commitPending();
    S.rankOpen = S.rankOpen===key ? null : key;
    update();
    holdNumber(key, was);
    // A strip whose foot is under Continue's bar comes up just far enough to clear it, 8px clear.
    const strip=main.querySelector(".ranks"), nav=main.querySelector(".wiznav");
    if (S.rankOpen===key && strip && nav){
      const over = strip.getBoundingClientRect().bottom + 8 - nav.getBoundingClientRect().top;
      if (over>0 && strip.getClientRects().length) pageScrollBy(Math.ceil(over));
    }
  });
  main.querySelectorAll("[data-rankset]").forEach(b=>b.onclick=()=>{
    const want=b.dataset.rankset, i=want.lastIndexOf("|"), key=want.slice(0,i), target=Number(want.slice(i+1));
    const was=rankTop(key);
    commitPending();
    const chip=main.querySelector(attrSel("data-rankset", want));
    if (!chip || chip.disabled) return;
    const same = chip.getAttribute("aria-pressed")==="true";
    rankNumber(key).focus({ preventScroll:true });   // keepPlace holds it through every press's redraw
    S.rankOpen = null;                               // before the draw, which would open the strip again
    if (same) update(); else { rankTo(key, target); announceField(key); }
    holdNumber(key, was);
  });
  // Q1: Enter in a single-line text field of a step moves on, as Continue does (a stepper's field has its own, above).
  main.onkeydown = S.screen==="wizard" ? e => {
    const t = e.target;
    // WZ4: Escape on the open row's number or in its strip closes the strip.
    if (e.key==="Escape" && S.rankOpen && t && t.dataset){
      const at = t.dataset.ranks || (t.dataset.rankset||"").replace(/\|\d+$/, "");
      if (at===S.rankOpen){ e.preventDefault(); const was=rankTop(at); commitPending(); S.rankOpen=null; update(); holdNumber(at, was); }
      return;
    }
    if (e.key!=="Enter" || e.repeat || e.isComposing || e.defaultPrevented) return;   // as the sheet's keys: a held key or an IME's Enter isn't a press
    if (!t || t.tagName!=="INPUT" || t.type!=="text" || t.dataset.val!==undefined) return;
    if (t.closest("dialog, [data-pwcustom], .modal")) return;
    e.preventDefault(); continueByEnter();
  } : null;
  // Decision 333: delegated, so it still works after refreshNav has redrawn the issue list in place.
  main.onclick = S.screen==="wizard" ? e => {
    const next = e.target && e.target.closest && e.target.closest("[data-next-at]");
    if (next){ goToTodo(next.dataset.nextAt, next.dataset.nextStep); return; }
    // PT44: "4 to fix first" goes to the list of what's wrong, and the keyboard goes with it.
    const why = e.target && e.target.closest && e.target.closest("a.wiznav-why");
    if (why){
      const list = main.querySelector("#wiz-issues"); if (!list) return;
      e.preventDefault(); list.scrollIntoView({ block:"start" });
      takeFocus(list.querySelector("button:not([disabled])") || list.querySelector("li") || list, true); return;
    }
    const b = e.target && e.target.closest && e.target.closest("[data-raise-reqs]");
    if (!b) return;
    const r = Engine.raiseStatsToRequirements(ch);
    const say = r.ok ? raiseReqsSay(r) : r.why;
    S.reqNote = say;
    update();
    // Set after the redraw, which refocuses before it binds. Left: the button if it's still there, else Continue,
    // else the first line of the list.
    let to = !r.ok || r.short.length ? main.querySelector("[data-raise-reqs]") : null;
    if (!to){ const c = main.querySelector('[data-nav="1"]'); if (c && !c.disabled) to = c; }
    if (!to){ to = main.querySelector("#wiz-issues li") || main.querySelector("#wiz-issues"); if (to) to.tabIndex = -1; }
    if (to) to.focus({ preventScroll:true });
    const left = Engine.statPool(ch).total - Engine.statSpent(ch);
    announce(r.ok && !r.short.length ? `${say} ${left} Stat Point${left===1?"":"s"} left.` : say);
  } : null;
  main.querySelectorAll("[data-stat-floor]").forEach(b=>b.onclick=()=>{
    const r = Engine.raiseStatsToFloor(ch);
    if (r.ok && r.short.length){
      const names = r.short.map(statNameOf);
      S.statNote = `Not enough Stat Points to bring ${names.length>1 ? names.slice(0,-1).join(", ")+" and "+names[names.length-1] : names[0]} up to ${Engine.statFloor()}.`;
    }
    if (r.ok && !r.short.length){
      // Q3: a stat a trait caps under the floor stays at its cap; say so, since "every stat is at 4" would be wrong.
      const capped = D.stats.filter(st=>ch.stats[st.id].base<Engine.statFloor() && Engine.statAtCap(ch, st.id))
        .map(st=>{ const m = Engine.statMax(ch, st.id); return `${statNameOf(st.id)} at its cap of ${m.max} (${m.by})`; });
      if (capped.length) S.statNote = `Every stat is at ${Engine.statFloor()}, ${capped.join(", ")}.`;
    }
    const note = S.statNote;
    update();
    // The button may now be disabled, which drops focus to <body>: land on the pool line.
    if (document.activeElement===document.body || !document.activeElement){
      const pool = main.querySelector(".roll-entry .pool");
      if (pool){ pool.tabIndex=-1; pool.focus({ preventScroll:true }); }
    }
    const left = Engine.statPool(ch).total - Engine.statSpent(ch);
    announce(`${note || `Every stat is at ${Engine.statFloor()}.`} ${left} Stat Points left.`);
  });
  // dice rolls — re-render main so pool-gated steppers enable, but keep focus on the input
  const rerenderKeepFocus = (selAttr, val) => {
    update(); // full re-render: steppers re-evaluate against the new pool
    const again = main.querySelector(`[${selAttr}]`);
    if (again){ again.focus(); try{ again.setSelectionRange(String(val).length, String(val).length); }catch(e){} }
  };
  main.querySelectorAll("[data-roll]").forEach(inp=>inp.oninput=()=>{
    const clean = inp.value.replace(/[^0-9]/g,"");
    if (clean !== inp.value) inp.value = clean;
    ch.creation.rolls[inp.dataset.roll] = clean===""?null:Math.max(0,Number(clean));
    rerenderKeepFocus(`data-roll="${inp.dataset.roll}"`, clean);
  });
  main.querySelectorAll("[data-archroll]").forEach(inp=>inp.oninput=()=>{
    const clean = inp.value.replace(/[^0-9]/g,"");
    if (clean !== inp.value) inp.value = clean;
    ch.archetypeChoices.rolls[inp.dataset.archroll] = clean===""?null:Math.max(0,Number(clean));
    rerenderKeepFocus(`data-archroll="${inp.dataset.archroll}"`, clean);
  });
  // Jump bars (W5, W22). The filter works on the rendered page, so typing
  // keeps focus; S.cpFilter carries it across the re-render a stepper causes.
  main.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>jumpTo(b.dataset.jump));
  // The Skills step's filter is its own (S.skillFilter); Held only is the CP step's.
  const jf=main.querySelector("[data-jumpfilter]"), heldBtn=main.querySelector("[data-heldonly]");
  const fkey = STEPS[S.step] && STEPS[S.step].id==="skills" ? "skillFilter" : "cpFilter";
  if (jf){
    const run=()=>{ const held=!!S.cpHeld && !!heldBtn, r=applyPickFilter(main, jf.value, { held, fold: S.cpAll||{} }), c=main.querySelector("[data-jumpcount]");
      if (c) c.textContent = held ? `${r.held} held` : r.active ? `${r.shown} of ${r.total}` : ""; };
    jf.oninput=()=>{ S[fkey]=jf.value; run(); showFirstMatch(main, "[data-filterable] .pick, [data-filterable] .alloc-row"); };
    if (heldBtn) heldBtn.onclick=()=>{ S.cpHeld=!S.cpHeld; heldBtn.setAttribute("aria-pressed", String(!!S.cpHeld)); run(); };
    run();
  }
  if (S.screen==="wizard"){ bindChipRow(main); bindNavHeight(main); }
  bindFolds(main);
  // The book's spell picker, a modal on the sheet and in the wizard (Decision 111)
  main.querySelectorAll("[data-spellpickopen]").forEach(b=>b.onclick=()=>openSpellPicker(b.dataset.spellpickopen));
  main.querySelectorAll("[data-startrm]").forEach(b=>b.onclick=()=>{ Engine.removeGrimoireRow(ch, Number(b.dataset.startrm)); update(); });
  // identity / history text
  main.querySelectorAll("[data-id]").forEach(inp=>inp.oninput=()=>{
    const k=inp.dataset.id;
    ch.identity[k] = inp.type==="number" ? (inp.value===""?null:Number(inp.value)) : inp.value;
    update(false); refreshNav();
  });
  main.querySelectorAll("[data-tagless]").forEach(b=>b.onclick=()=>{ ch.identity.tagless = b.dataset.tagless==="1"; update(); });
  bindWriteIn(main, ch);
  // export / lock
  main.querySelectorAll("[data-export]").forEach(b=>b.onclick=()=>exportChar());
  main.querySelectorAll("[data-lock]").forEach(b=>b.onclick=()=>{
    // Locking turns this character's own entry into a sheet (Decision 141):
    // nothing else is replaced, so nothing is asked. It saves before it
    // exports, so the file holds what's stored and Home shows no marker.
    ch.creation.locked=true;
    // Decision 347 (CHQ45): what a specialization issues is installed at the lock, by the engine, which also decides whether
    // this body takes it. It is part of the locked character, so it has no entry of its own.
    Engine.installIssued(ch);
    S.ch=Engine.migrate(Engine.buildExport(ch, { lock:true }));
    S.screen="sheet"; S.section="main"; S.issued=true;
    // Decision 395: the line under the name says which file is theirs, until Got it or a reload (nothing is stored).
    lockedNow = { id:S.ch.meta.id, file:exportFileName(S.ch) };
    scrollPageTop(); update();
    // W46 (Decision 163): the export stays in this click, so the download
    // keeps its permission; the TAG prints alongside it, never in front.
    const file=exportChar(), C=D.appCopy||{};
    const say=(S.ch.identity.tagless ? C.lockIssuedTagless : C.lockIssued)||"";
    if (say) notice(say.replace("{tag}", Engine.tagNumber(S.ch)).replace("{file}", file));
    const title=document.querySelector("#main h1");
    if (title){ title.tabIndex=-1; title.focus({preventScroll:true}); }
  });
}

// The write-in block's controls (Decision 153). Typing saves without a
// redraw; adding, removing and picking redraw, and an added row takes focus.
function bindWriteIn(main, ch){
  const w = ch.archetypeChoices.writeIn;
  if (!w || typeof w!=="object") return;
  const typed = () => { update(false); refreshNav(); };
  const focusLast = sel => { const all = main.querySelectorAll(sel); if (all.length) all[all.length-1].focus(); };
  main.querySelectorAll("[data-wi]").forEach(inp=>inp.oninput=()=>{
    const k = inp.dataset.wi;
    w[k] = k==="description" && inp.value==="" ? null : inp.value;
    typed();
  });
  main.querySelectorAll("[data-wicls]").forEach(b=>b.onclick=()=>wizChange(wizOldName("cls"), ()=>{
    w.classification = b.dataset.wicls;
    // Decision 152: a classification that can't buy an Advantage drops it.
    ch.advantages = ch.advantages.filter(x=>x.source==="natural" || Engine.canBuyAdvantage(ch, x.id));
  }));
  main.querySelectorAll("[data-wimech]").forEach(box=>box.onchange=()=>{
    const id = box.dataset.wimech, on = new Set(Array.isArray(w.mechanics) ? w.mechanics : []);
    box.checked ? on.add(id) : on.delete(id);
    w.mechanics = [...on];
    // Ticking Uses another pool with none yet adds one empty row, and its name takes the focus (Decision 313).
    const pools = id==="pools" && box.checked;
    if (pools){ if (!Array.isArray(w.pools)) w.pools = []; if (!w.pools.length) w.pools.push({ id:Engine.newPoolId(ch), name:"" }); }
    update();
    if (pools) focusLast(`[data-wipool]`);
  });
  main.querySelectorAll("[data-wipool]").forEach(inp=>inp.oninput=()=>{
    const row = (w.pools||[]).find(r=>r && r.id===inp.dataset.wipool);
    if (row) { row.name = inp.value; typed(); }
  });
  main.querySelectorAll("[data-wipooladd]").forEach(b=>b.onclick=()=>{
    if (!Array.isArray(w.pools)) w.pools = [];
    if (w.pools.length>=4) return;
    w.pools.push({ id:Engine.newPoolId(ch), name:"" });
    update(); focusLast(`[data-wipool]`);
  });
  // Remove takes the pool's count with it (its tracker's entry), and the focus goes to the next row's name, or to Add.
  main.querySelectorAll("[data-wipoolrm]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.wipoolrm, at = Engine.poolsOf(ch).findIndex(p=>p.id===id);
    if (Array.isArray(w.pools)) w.pools = w.pools.filter(r=>!(r && r.id===id));
    if (ch.trackers && ch.trackers.panel && typeof ch.trackers.panel==="object") delete ch.trackers.panel[id];
    update();
    const rows = main.querySelectorAll("[data-wipool]");
    if (rows[at]) rows[at].focus();
    else { const add = main.querySelector("[data-wipooladd]"); if (add) add.focus(); }
  });
  main.querySelectorAll("[data-wirow]").forEach(inp=>inp.oninput=()=>{
    const [key, i, field] = inp.dataset.wirow.split("|"), row = (w[key]||[])[Number(i)];
    if (row) { row[field] = inp.value; typed(); }
  });
  main.querySelectorAll("[data-wiadd]").forEach(b=>b.onclick=()=>{
    const key = b.dataset.wiadd;
    if (!Array.isArray(w[key])) w[key] = [];
    w[key].push({ name:"", description:"" });
    update(); focusLast(`[data-wirow^="${key}|"][data-wirow$="|name"]`);
  });
  main.querySelectorAll("[data-wirm]").forEach(b=>b.onclick=()=>{
    const [key, i] = b.dataset.wirm.split("|");
    if (Array.isArray(w[key])) w[key].splice(Number(i), 1);
    update();
  });
  main.querySelectorAll("[data-pwf]").forEach(inp=>inp.oninput=()=>{
    const [id, field] = inp.dataset.pwf.split("|"), row = (ch.powers||[]).find(p=>p && p.id===id);
    if (row) { row[field] = inp.value; typed(); }
  });
  main.querySelectorAll("[data-pwadd]").forEach(b=>b.onclick=()=>{
    if (Engine.newPower(ch).ok) { update(); focusLast(`[data-pwf$="|name"]`); }
  });
  main.querySelectorAll("[data-pwrm]").forEach(b=>b.onclick=()=>{ Engine.removePower(ch, b.dataset.pwrm); update(); });
  // Custom power on the CP step (Decision 216): its Add is off, with its
  // reason, while CP is short and the box (a GM grant) is unticked.
  const cpFree = main.querySelector("[data-pwcustom-free]"), cpGo = main.querySelector("[data-pwcustom-go]");
  if (cpFree && cpGo){
    const gate = () => { const short = cpFree.checked ? false : (Engine.cp(ch).left < Engine.powerRankCost());
      cpGo.disabled = short; const why = main.querySelector("[data-pwcustom-why]"); if (why){ why.hidden = !short; why.textContent = Engine.powerShortWhy(Engine.cp(ch).left); } };
    cpFree.onchange = gate; gate();
    cpGo.onclick = ()=>{
      const input = { free: cpFree.checked };
      main.querySelectorAll("[data-pwcustom]").forEach(el=>{ input[el.dataset.pwcustom] = el.value; });
      const r = Engine.addCustomPower(ch, input, { creation:true });
      if (!r.ok){ notice(r.why); return; }
      update();
    };
  }
}

// Decision 317 (I2): Lock & Export rings three times the first time it's drawn ready for this character in a sitting, then holds
// still. lockRung (shared.js) is a sitting's view state (a Set of meta.id), never saved. Reading it is what rings it: ask once per draw.
function lockRingCls(){
  const id = S.ch && S.ch.meta && S.ch.meta.id || "?";
  if (lockRung.has(id) || calm()) return "";
  lockRung.add(id);
  return " beat-ring";
}

function refreshNav(){
  // re-evaluate Continue button + issue list without nuking input focus
  const st=STEPS[S.step]; if(!st) return;
  const nav=document.querySelector(".wiznav"); if(!nav) return;
  const issues=Engine.validate(st.id,S.ch), errors=navErrors(issues);
  const btn=nav.querySelector('[data-nav="1"]');
  if(btn) btn.disabled=errors>0;
  const lock=nav.querySelector("[data-lock]");
  if(lock){ lock.disabled=errors>0; if (errors===0 && lockRingCls()) lock.classList.add("beat-ring"); }
  const old=document.getElementById("wiz-issues"); if(old) old.remove();
  nav.insertAdjacentHTML("beforebegin", wizIssuesHtml(issues));
  const why=nav.querySelector(".wiznav-why"); if(why) why.remove();
  nav.insertAdjacentHTML("beforeend", wizWhyHtml(issues));
  paintNext($("main")); paintArrow();
  if (wizWas){ const bar=wizBar($("main")); wizWas.words=bar.words; wizWas.held=bar.held; wizWas.vit=vitalReads(S.ch); }   // typed, so the next press compares with this
}

function applyStep(key, delta){
  const ch=S.ch, [kind,...rest]=key.split("|"), id=rest.join("|");
  if (kind==="stat"){
    const v=ch.stats[id].base+delta;
    if (v<D.statRules.base || (delta>0 && Engine.statAtCap(ch,id))) return;
    ch.stats[id].base=v;
  }
  if (kind==="skill"){
    const cur=ch.skills[id]?ch.skills[id].rank:0, v=cur+delta;
    const pl=Engine.powerLevel(ch);
    // WZ4: the cap stops a raise only, so a rank over it (a Power Level lowered after spending) can still come down.
    if (v<0 || (delta>0 && v>Engine.skillRankCap(ch,id))) return;
    if (v===0) delete ch.skills[id];
    else {
      const prev = ch.skills[id] || {};
      ch.skills[id] = Object.assign({}, prev, {rank:v, ipe:prev.ipe||0});
      Engine.trimSelections(ch,"skill",id);
    }
  }
  if (kind==="focus"){
    const cur=ch.archetypeChoices.focusAllocation[id]||0, v=cur+delta;
    if (v<0 || (delta>0 && Engine.statAtCap(ch,id,true))) return; ch.archetypeChoices.focusAllocation[id]=v;
    if (v===0) delete ch.archetypeChoices.focusAllocation[id];
  }
  if (kind==="wwbonus"){
    const cur=ch.archetypeChoices.statBonusAllocation[id]||0, v=cur+delta;
    if (v<0) return; ch.archetypeChoices.statBonusAllocation[id]=v;
    if (v===0) delete ch.archetypeChoices.statBonusAllocation[id];
  }
  if (kind==="natadv"){
    const list=ch.archetypeChoices.naturalAdvantages;
    let e=list.find(n=>n.id===id);
    if (!e && delta>0){ e={id, rank:0}; list.push(e); }
    if (!e) return;
    e.rank=Math.max(0,e.rank+delta);
    if (e.rank===0) ch.archetypeChoices.naturalAdvantages=list.filter(n=>n!==e);
    // Mirror into advantages with source:"natural". The mirror is rebuilt from
    // the ledger each time, so any `selections` the row was carrying have to
    // be carried across — dropping them would silently wipe a player's picks
    // on every rank change.
    const keep = new Map(ch.advantages.filter(x=>x.source==="natural" && x.selections)
                                      .map(x=>[x.id, x.selections]));
    ch.advantages=ch.advantages.filter(x=>x.source!=="natural")
      .concat(ch.archetypeChoices.naturalAdvantages.map(n=>{
        const row={id:n.id, rank:n.rank, notes:"", source:"natural"};
        if (keep.has(n.id)) row.selections=keep.get(n.id);
        return row;
      }));
    Engine.trimSelections(ch,"advantage",id);
  }
  if (kind==="adv"){
    let e=ch.advantages.find(x=>x.id===id && x.source!=="natural");
    if (!e && delta>0){ e={id, rank:0, notes:""}; ch.advantages.push(e); }
    if (!e) return;
    e.rank=Math.max(0,e.rank+delta);
    if (e.rank===0) ch.advantages=ch.advantages.filter(x=>x!==e);
    else Engine.trimSelections(ch,"advantage",id);
  }
  if (kind==="disadv"){
    let e=ch.disadvantages.find(x=>x.id===id);
    if (!e && delta>0){ e={id, rank:0, notes:""}; ch.disadvantages.push(e); }
    if (!e) return;
    e.rank=Math.max(0,e.rank+delta);
    if (e.rank===0) ch.disadvantages=ch.disadvantages.filter(x=>x!==e);
    else Engine.trimSelections(ch,"disadvantage",id);
  }
  if (kind==="luck"){ ch.trackers.luck.bonus=Math.max(0, ch.trackers.luck.bonus+delta); }
  if (kind==="disc") Engine.buyDisciplineRank(ch, id, delta);
  if (kind==="bp") Engine.placeBasePower(ch, id, delta);
  if (kind==="apow") Engine.buyPowerRank(ch, id, delta);
  if (kind==="boost"){ const [type,tid]=[rest[0],rest.slice(1).join("|")]; Engine.addBoost(ch,type,tid,delta); }
  wizKey = key;
}

// ── J3 (W121): a typed value goes through the buttons' press ────────
// A typed number never writes the character: each step is applyStep(key, ±1), the same press a button makes, and
// the loop stops at the first press the button greys out or applyStep refuses. The gates a button reads (a pool's
// room, an Advantage's affordability, a pick) live in the render, so each press is followed by the redraw the
// button's own press makes, and the next press reads the new button state. Decision 164's focus rule and
// Decision 279's fold re-focus apply to each press, as they do to a button.
function pressKey(key, delta){
  const main=$("main"); if (!main) return false;
  const b=main.querySelector(attrSel("data-step", `${key}|${delta}`));
  if (!b || b.disabled) return false;
  const anchor=main.querySelector(attrSel("data-val", key)) || b;
  const list=anchor.closest("[data-cp-list]"), listKey=list && list.dataset.cpList, had=document.activeElement===anchor;
  applyStep(key, delta); update();
  const now=document.activeElement;   // Decision 279: a fold that takes the stepper with it leaves its list's button in charge
  if (had && listKey && (!now || now===document.body || now.closest("[hidden]"))){
    const fb=$("main").querySelector(`[data-cp-all="${listKey}"]`); if (fb) fb.focus({ preventScroll:true });
  }
  return true;
}
// Steps the stepper `key` toward `target` one press at a time, and returns how many presses were taken. The loop is
// bounded by the distance (and a hard cap), and stops where the button greys out, a press is refused, or the stepper is gone.
function stepTo(key, target){ return wizAction(()=>stepEach(key, target)); }
function stepEach(key, target){
  const field=()=>$("main") && $("main").querySelector(attrSel("data-val", key));
  let pressed=0;
  while (pressed<200){
    const f=field(); if (!f) break;
    const cur=Number(f.defaultValue);
    if (cur===target) break;
    if (!pressKey(key, target>cur ? 1 : -1)) break;
    pressed++;
    const g=field(); if (!g || Number(g.defaultValue)===cur) break;   // the press changed nothing: refused
  }
  return pressed;
}
// SM6 (Decision 404): a strip's pick takes its presses and draws once. Returns how many it applied, which wizAction reads to
// draw and play them. applyStep checks a cap, not the pool: the strip's disabled scores are what stop an overspend.
const rankAt = key => { const [kind, ...rest]=key.split("|"), id=rest.join("|"); return kind==="stat" ? S.ch.stats[id].base : (S.ch.skills[id]||{}).rank || 0; };
function rankTo(key, target){
  return wizAction(()=>{
    let n=0;
    while (n<200){
      const was=rankAt(key); if (was===target) break;
      applyStep(key, target>was ? 1 : -1);
      if (rankAt(key)===was) break;   // refused: a cap
      n++;
    }
    return n;
  });
}
// The announcement for a stepper's value after a typed commit or an arrow press: "<name> <value>", once (W59).
function announceField(key){
  const g=$("main") && $("main").querySelector(attrSel("data-val", key)), st=g && g.closest(".stepper");
  if (st) announce(`${st.dataset.name} ${g.defaultValue}`);
}
// The arrow keys: one press, as the + and − buttons make it.
function pressOne(f, delta){
  if (pressKey(f.dataset.val, delta)) announceField(f.dataset.val);
}
// Enter or leaving the field. A field a redraw has replaced is stale: the new one is the stepper now.
// Returns true when it committed a change.
function typedCommit(f){
  if (!f.isConnected) return false;
  const key=f.dataset.val, text=f.value.trim();
  if (!/^-?\d+$/.test(text)){ f.value=f.defaultValue; return false; }   // not a whole number: no change, no message
  const target=Number(text);
  if (target===Number(f.defaultValue)){ f.value=f.defaultValue; return false; }
  wizTyped=true;
  try { stepTo(key, target); } finally { wizTyped=false; }
  const g=$("main") && $("main").querySelector(attrSel("data-val", key));
  if (g) g.value=g.defaultValue;   // a value the buttons can't reach stops short, and the field shows where it stopped
  announceField(key);
  return true;
}
// Leaving a field: its commit redraws the step, which would swallow a number already typed into the next field (Q1).
// So every field holding a typed value is noted first, and each is committed in turn on the page as the last left it.
function commitTyped(f){
  const main=$("main"); if (!main) return;
  const held=[...main.querySelectorAll("[data-val]")].filter(g=>g===f || g.value.trim()!==g.defaultValue).map(g=>[g.dataset.val, g.value]);
  for (const [key, text] of held){
    const g=main.querySelector(attrSel("data-val", key)); if (!g) continue;
    g.value=text; typedCommit(g);
  }
}
// Enter on a step with nothing to fix: the same move Continue's click makes. Never on Review, which has no Continue.
function continueByEnter(){
  const b=$("main") && $("main").querySelector('[data-nav="1"]');
  if (b && !b.disabled) b.click();
}
