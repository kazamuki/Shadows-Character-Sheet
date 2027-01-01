// GM mode's interface (Decisions 170–173): a GM's table, its storage in the
// browser, its screen and Home's door to it. A classic script sharing the
// global scope with shared.js, wizard.js and sheet.js (Decisions 86, 172); its
// engine is the Tables section of engine.js. Everything here sits behind the
// feature switch (Decision 173): featureOn("gm").
//
// The three places the other UI files call in: update() saves the open table
// (saveTable), renderMain() draws the table screen (renderTable, and
// renderTableChrome for the header), and Home draws its table list and routes
// an imported table or pack (gmTablesHtml, gmDoorHtml, bindGmHome, gmImportFile).

const GM_NOT_A_FILE = "That file isn't a character, a table or a pack.";

// ── Storage: one key per table, beside the roster's (Decision 171) ─────
// An entry is { table, section, changed, exported }, by the roster's rules:
// `changed` moves only forward and only when the table really differs, and
// `exported` is the `changed` it had when it last went to a file. Guarded
// throughout: the app works without storage.
const TABLE_PREFIX = "shadows.table.v1.";
const tableKey = id => TABLE_PREFIX + id;
let lastTableSaved = null;   // { id, json, changed, exported, raw, auditLen }: the open table as last written
function readTableEntry(key){
  try{
    const r=localStorage.getItem(key), v=r && JSON.parse(r);
    return v && typeof v==="object" && v.table && typeof v.table==="object" ? v : null;
  }catch(e){ return null; }
}
function savedTable(id){ return Engine.isTableId(id) ? readTableEntry(tableKey(id)) : null; }
function writeTableEntry(id, table, section, changed, exported){
  const s=JSON.stringify({ table, section:section||TABLE_SECTIONS[0].id, changed, exported:exported||null });
  localStorage.setItem(tableKey(id), s);
  return s;
}
function saveTable(){
  const t=S.table, id=t && t.meta && t.meta.id; if (!Engine.isTableId(id)) return;
  const json=JSON.stringify(t);
  if (!lastTableSaved || lastTableSaved.id!==id) lastTableSaved=baselineOf("table", id);   // shared.js: the one check, Decision 325
  else if (!mayWrite("table", id, lastTableSaved)) return;
  let changed=lastTableSaved.changed;
  if (json!==lastTableSaved.json || !changed){
    const was=Date.parse(changed); let n=Date.now();
    if (Number.isFinite(was) && n<=was) n=was+1;
    changed=new Date(n).toISOString();
  }
  try{
    lastTableSaved.raw=writeTableEntry(id, t, S.tsection, changed, lastTableSaved.exported);
    lastTableSaved.json=json; lastTableSaved.changed=changed; lastTableSaved.auditLen=Array.isArray(t.audit) ? t.audit.length : 0; saveFailed=false;
  }catch(e){ saveFailed=true; }
}
// Called on every export: the file now holds what's stored.
// `open`: the file is the open tab's own copy, so a tab that isn't holding the newest marks nothing (Decision 325).
function markTableExported(id, open){
  if (open && openIsStale("table", id)) return;
  const e=savedTable(id); if (!e) return;
  e.exported=e.changed;
  let s=null;
  try{ s=JSON.stringify(e); localStorage.setItem(tableKey(id), s); }catch(err){ s=null; }
  if (lastTableSaved && lastTableSaved.id===id){ lastTableSaved.exported=e.exported; if (s) lastTableSaved.raw=s; if (S.screen==="table") S.keepUnx=false; paintTonight(); }   // the file holds what's saved, so Unexported goes at once, and the close-out's hold on it ends (Decision 270)
}
function removeTable(id){
  try{ localStorage.removeItem(tableKey(id)); }catch(e){}
  if (lastTableSaved && lastTableSaved.id===id) lastTableSaved=null;
}
// Every saved table, the most recently changed first.
function tableEntries(){
  const out=[];
  try{
    for (let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if (!k || k.indexOf(TABLE_PREFIX)!==0 || !Engine.isTableId(k.slice(TABLE_PREFIX.length))) continue;
      const e=readTableEntry(k); if (e) out.push(Object.assign(e, { id:k.slice(TABLE_PREFIX.length) }));
    }
  }catch(e){}
  const t = e => { const n=Date.parse(e.changed); return Number.isFinite(n) ? n : 0; };
  return out.sort((a,b)=>t(b)-t(a));
}
const tableUnexported = e => !e.exported || e.exported!==e.changed;

// Every change to the open table goes through here: run it, record it, stamp it, save it.
// `redraw` false keeps the keyboard where it is while a GM types. `label` names a press whose
// words the diff can't (Decision 212); it is read before the writer runs where the writer has
// already run, so a few call sites compute it first.
//
// The record is a diff against `tableBase`, the table as it stood after the last record or undo,
// not against a copy taken here: most Encounters presses call their Engine writer first and
// tableChange(()=>{}) after, so a copy taken now would miss the change.
let tableBase = null;   // { table, copy }
// A copy of a seat's character isn't a record the log holds (Decision 254), so the baseline leaves the copies out.
const tableCopy = t => clone(Object.assign({}, t, { audit:undefined, copies:undefined }));
function rebaseTable(){ tableBase = S.table ? { table:S.table, copy:tableCopy(S.table) } : null; }
function typingNow(){
  const ev=lastEvent, el=ev && ev.target;
  if (!ev || ev.type!=="input" || !el || !el.tagName) return false;
  const m=$("main");
  return !!m && m.contains(el) && isTextField(el);
}
// What a delete's ask says (Decisions 171, 176, 212): the table can always take it back.
const UNDO_ASK = "Undo brings it back, from the toast or ⋮ → Activity.";
// ── The table moves once (Decision 318, I3) ───────────────────────────
// tableChange notes what the press moved, against the table as of the last record (tableBase.copy: a press writes first and calls
// tableChange after, so a copy taken inside would see nothing). update() plays it (playTableBeats), on update(false) too, so a
// clock's + plays on its own press. Module state, never S (openTable and renderTable replace S): taken once, by the update
// that follows. The close-out's end page is a render-time take-once instead (coJustWritten), because Write's tableChange
// doesn't redraw and the page draws on the update after. Undo, typing and reduced motion never get a beat.
let tableBeat=null;
let coJustWritten=null;
// The run's length: 550 with nothing hit, 950 once a row is (the float and the segments end by then), 1840 with the
// strip's trip there and back (Decision 371).
const BEAT_TABLE_MS=550, BEAT_HIT_MS=950, BEAT_TRIP_MS=1840, TRIP_BACK_MS=1500;
const HIT_SEG_MS=180, HIT_SEG_BY_MS=950;   // a segment's fill, and when the last of them is done
// TM4: the Reset prints (.3s each, all done by .85s), a new round's chips brighten (.22s, by .5s), the end of a fight prints
// its heading and then its lines (.38s, then from .42s), and the smaller beats on their own elements.
const RESET_MS=300, RESET_BY_MS=850, RESET_GAP_MS=90;
const BRIGHT_MS=220, BRIGHT_BY_MS=500, BRIGHT_GAP_MS=45;
const END_HEAD_MS=420, END_GAP_MS=70, END_LINES=8;
const PIP_MS=250, PIP_GAP_MS=60, GOLD_MS=700, STEP_FLASH_MS=700, SMALL_MS=300;
const tableEncs = x => x && Array.isArray(x.encounters) ? x.encounters.filter(e=>e && typeof e==="object") : [];
const downRows = (t, e) => { const down=new Set(); try { Engine.encounterView(t, e.id, packsMemo).rows.forEach(v=>{ if (v && v.health && v.health.down && v.row) down.add(v.row.id); }); } catch(x){} return down; };
// What a press did to the rows (Decision 371): one entry per row that changed, in any fight that isn't ended. It compares
// damage (taken and gone), never the HP left, so a typed total, Quick stats or a newer sheet is no hit. The seat copies
// aren't in the baseline (tableCopy), so the "before" borrows them, as downRows does. A row it can't compare is left out.
const condKey = c => `${c.id}|${c.location||""}`;
function rowHit(enc, v, w){
  const h=v.health, g=w.health;
  const up=h.taken>g.taken || h.gone>g.gone, kind=up ? "hurt" : h.taken<g.taken ? "heal" : null;
  const totals=Number.isFinite(h.total) && Number.isFinite(g.total);
  // A heal floats the HP it restored: the damage it took off, less what was past zero and only wiped, which
  // participantDamage does for every row. A hit keeps its full amount, past zero included.
  const n=!totals ? h.taken-g.taken : kind==="heal" ? g.taken-h.taken-(g.pastZero||0)
    : (h.left-(h.pastZero||0))-(g.left-(g.pastZero||0));
  const count=!kind ? null : totals ? (h.down ? null : { from:g.down ? 0 : g.left, to:h.left }) : { from:g.taken, to:h.taken };
  const share=x=>Math.max(0, Math.min(1, x.down ? 0 : x.left/x.total));
  const bar=kind && totals && h.total>0 && g.total>0 ? { from:share(g), to:share(h) } : null;
  let cells=null;
  if (kind && h.levels===g.levels && h.levels>0 && h.levels<=ENC_SEG_MAX && h.hpPer>0 && g.hpPer>0){
    const of=x=>hlCellsOf({ levels:x.levels, hpPer:x.hpPer, damage:x.taken, massive:x.gone });
    const was=of(g);
    cells=of(h).map((c, i)=>({ i, from:was[i].frac, to:c.frac })).filter(c=>c.from!==c.to);
    if (kind==="heal") cells.reverse();
  }
  // Conditions have no ids: matched by id and place, counting repeats. Marks are read only when the count held.
  const seen=new Map(), before=new Map(), now=new Map();
  w.conditions.forEach(c=>{ const k=condKey(c); (before.get(k) || before.set(k, []).get(k)).push(c); });
  v.conditions.forEach(c=>now.set(condKey(c), (now.get(condKey(c))||0)+1));
  const added=[], marked=[];
  v.conditions.forEach(c=>{
    const k=condKey(c), at=seen.get(k)||0, was=(before.get(k)||[]);
    seen.set(k, at+1);
    if (at>=was.length) added.push(c.index);
    else if (now.get(k)===was.length && c.marks>was[at].marks) marked.push(c.index);
  });
  // Pain flashes for harm only: a hit, or a Condition that landed. A typed total that moves the level is no hit.
  const pain=!!(h.pain && g.pain && h.pain.level>g.pain.level && (kind==="hurt" || added.length));
  const broke=k=>!!(v.armor && w.armor && v.armor[k] && !w.armor[k]);
  const armor=broke("compromised") || broke("scrapped");
  return kind || pain || added.length || marked.length || armor ? { enc, row:v.row.id, kind, n, count, bar, cells, pain, added, marked, armor } : null;
}
function rowHits(before, t){
  const hits=[];
  try {
    const lent=Object.assign({}, before, { copies:t.copies });
    tableEncs(t).filter(e=>e.status!=="ended").forEach(e=>{
      try {
        if (!tableEncs(before).some(x=>x.id===e.id)) return;
        const was=new Map(Engine.encounterView(lent, e.id, packsMemo).rows.map(v=>[v.row.id, v]));
        Engine.encounterView(t, e.id, packsMemo).rows.forEach(v=>{
          try { const w=was.get(v.row.id), hit=w && rowHit(e.id, v, w); if (hit) hits.push(hit); } catch(x){}
        });
      } catch(x){}
    });
  } catch(x){}
  return hits;
}
function tableBeatsFrom(before, t){
  const b={ turn:null, round:null, reset:null, end:null, clocks:[], exposure:[], out:[], down:[], hits:rowHits(before, t) };
  try {
    tableEncs(t).forEach(e=>{
      const was=tableEncs(before).find(x=>x.id===e.id); if (!was || was.status!=="running") return;
      if (e.status==="ended") b.end=e.id;
      else if (e.status==="running" && typeof was.turn==="string" && e.turn===null) b.reset=e.id;
    });
  } catch(x){}
  try { b.exposure=exposureBeats(before, t); } catch(x){}
  try {
    tableEncs(t).filter(e=>e.status==="running").forEach(e=>{
      const was=tableEncs(before).find(x=>x.id===e.id); if (!was) return;
      try {
        const rows=Array.isArray(e.rows) ? e.rows : [];
        if (!b.turn && typeof e.turn==="string" && e.turn!==was.turn && rows.some(r=>r && r.id===e.turn)) b.turn={ enc:e.id, row:e.turn };
        if (!b.round && Number.isFinite(e.round) && e.round>(Number.isFinite(was.round) ? was.round : 0)) b.round={ enc:e.id, n:e.round };
      } catch(x){}
    });
  } catch(x){}
  try {
    const was=new Map((Array.isArray(before && before.clocks) ? before.clocks : []).filter(c=>c && typeof c==="object").map(c=>[c.id, c]));
    (Array.isArray(t && t.clocks) ? t.clocks : []).forEach(c=>{
      const w=c && was.get(c.id);
      if (w && Number.isFinite(w.filled) && Number.isFinite(c.filled) && c.filled>w.filled)
        b.clocks.push({ id:c.id, from:w.filled, to:c.filled, full:Number.isFinite(c.segments) && c.filled>=c.segments });
    });
  } catch(x){}
  try {
    tableEncs(t).forEach(e=>{
      const was=tableEncs(before).find(x=>x.id===e.id); if (!was) return;
      const rowsWas=new Map((Array.isArray(was.rows) ? was.rows : []).filter(r=>r && typeof r==="object").map(r=>[r.id, r]));
      (Array.isArray(e.rows) ? e.rows : []).forEach(r=>{ const w=r && rowsWas.get(r.id); if (w && r.out===true && w.out!==true) b.out.push(r.id); });
      if (e.status==="running"){
        // The seat copies aren't in the baseline (tableCopy), so the "before" borrows them: a copy never changes in a press.
        const was2=downRows(Object.assign({}, before, { copies:t.copies }), e), now=downRows(t, e);
        now.forEach(id=>{ if (!was2.has(id) && rowsWas.has(id)) b.down.push(id); });
      }
    });
  } catch(x){}
  return b.turn || b.round || b.reset || b.end || b.clocks.length || b.exposure.length || b.out.length || b.down.length || b.hits.length ? b : null;
}
// Which exposure counts moved. Only when both lists have the same names in the same order, so typing a name or adding a row is
// never a beat. `rose` is a step reached going up that has text; with no pack slotted there is no step.
function exposureBeats(before, t){
  const out=[], places=x=>Array.isArray(x && x.places) ? x.places.filter(p=>p && typeof p==="object") : [];
  places(t).forEach(p=>{
    const w=places(before).find(q=>q.id===p.id); if (!w) return;
    const now=Engine.placeSite(t, packsMemo, p).exposure, was=Engine.placeSite(before, packsMemo, w).exposure;
    if (now.length!==was.length || now.some((x, i)=>x.name!==was[i].name)) return;
    now.forEach((x, i)=>{
      const o=was[i];
      if (x.n===o.n) return;
      const rose=!!(x.n>o.n && x.step && (!o.step || o.step.at!==x.step.at) && String(x.step.text||"").trim());
      out.push({ place:p.id, row:i, from:o.n, to:x.n, rose });
    });
  });
  return out;
}
// The post-render pass. Everything runs in the first frame, after the binders' in-place paints and toActive's scroll, so every
// element is looked up there and a pane that never draws shows the right table and nothing else. Reduced motion still says the round.
function playTableBeats(){
  const b=tableBeat; tableBeat=null;
  if (!b) return;
  if (b.round) announce((((D.appCopy||{}).tableRound)||"Round {n}").replace("{n}", String(b.round.n)));
  if (calm() || typeof requestAnimationFrame!=="function") return;
  // The strip's trip is the draw's own (placeStrip made it). This run ends only that one.
  const trip=stripTrip && stripTrip.fresh ? stripTrip : null; if (trip) trip.fresh=false;
  stopBeats();
  const run=beatRun={ raf:0, timers:[], off:null }, added=[], undo=[];
  const hits=b.hits.filter(h=>h.enc===S.encOpen);
  // The run is as long as its longest beat. The Reset's and the end's parts are counted off the page.
  const resetBox=b.reset && b.reset===S.encOpen ? document.querySelector("#main .enc-reset") : null;
  const resetParts=resetBox ? [...resetBox.children].filter(c=>c.id!=="enc-reset-h") : [];
  const resetGap=resetParts.length ? Math.min(RESET_GAP_MS, Math.floor((RESET_BY_MS-RESET_MS)/resetParts.length)) : 0;
  const overLines=b.end && b.end===S.encOpen ? document.querySelectorAll("#main .enc-over li").length : 0;
  const length=Math.max(trip ? BEAT_TRIP_MS : hits.length ? BEAT_HIT_MS : BEAT_TABLE_MS,
    resetBox ? resetParts.length*resetGap+RESET_MS+50 : 0,
    overLines ? END_HEAD_MS+(Math.min(overLines, END_LINES)-1)*END_GAP_MS+SMALL_MS+50 : 0,
    ...b.clocks.map(c=>(c.to-c.from-1)*PIP_GAP_MS+Math.max(PIP_MS, SMALL_MS+150)+50),
    b.clocks.length ? GOLD_MS+50 : 0,
    b.exposure.some(x=>x.rose) ? STEP_FLASH_MS+50 : 0);
  // The rows' beats are for the page this press drew: a redraw before the frame plays none of them.
  const page=$("main").firstElementChild;
  // The strip this draw made: landing it must not touch a later one.
  const landing=document.querySelector("#main .enc-strip");
  const mark=(el, cls, delay)=>{ if (!el) return; el.classList.add(cls); if (delay) el.style.animationDelay=`${delay}ms`; added.push([el, cls, !!delay]); };
  run.off=()=>{
    added.forEach(([el, cls, d])=>{ el.classList.remove(cls); if (d) el.style.animationDelay=""; });
    undo.forEach(f=>f());
    if (trip){
      if (stripTrip!==trip) return;
      const s=document.querySelector("#main .enc-strip");
      if (s && s.dataset.enc===trip.enc && !s.dataset.touched){ stripAnim++; s.scrollLeft=trip.back; s.dataset.sliding=""; }
      stripTrip=null;
    } else if (landing && !landing.dataset.touched && landing.dataset.sliding==="1"){ stripAnim++; landing.scrollLeft=stripHome(landing); landing.dataset.sliding=""; }
  };
  run.timers.push(setTimeout(()=>{ if (beatRun===run){ run.off(); beatRun=null; } }, length));
  run.raf=requestAnimationFrame(()=>{
    if (beatRun!==run) return;
    const main=document.getElementById("main"); if (!main) return;
    const bar=main.querySelector(".enc-bar .enc-status"), row=id=>main.querySelector(attrSel("data-erow", id));
    if (b.round && bar && S.encOpen===b.round.enc) mark(bar.querySelector("[data-eround]"), "beat-stamp");
    // A new round one at a time: each chip comes up in turn (in waves the first side opens instead). Start has no strip before it.
    if (b.round && S.encOpen===b.round.enc){
      const strip=main.querySelector(".enc-strip");
      if (strip && strip.dataset.by==="person" && stripWas && stripWas.enc===b.round.enc && stripWas.by==="person"){
        const items=[...strip.querySelectorAll(":scope > .enc-item")];
        const gap=items.length>1 ? Math.min(BRIGHT_GAP_MS, Math.floor((BRIGHT_BY_MS-BRIGHT_MS)/(items.length-1))) : 0;
        items.forEach((li, i)=>mark(li, "beat-bright", i*gap));
      }
    }
    if (b.turn){
      if (bar && S.encOpen===b.turn.enc) mark(bar.querySelector("[data-eactor]"), "beat-stamp");
      const r=row(b.turn.row); if (r && r.classList.contains("active")) mark(r, "beat-edge");
      // The strip: the marker slides from where it was, the strip slides home. A draw that isn't this turn's (an undo at once) plays nothing.
      const strip=main.querySelector(".enc-strip"), chip=strip && strip.querySelector('[aria-current="true"]'), was=stripWas && stripWas.enc===b.turn.enc ? stripWas : null;
      if (strip && chip && was && strip.dataset.enc===b.turn.enc && chip.dataset.echip===b.turn.row && !strip.dataset.touched){
        const card=chip.closest(".enc-card");
        if (card && was.side!==card.dataset.side){
          // In waves a side that starts opens (Decision 379): its card is ringed and its people slide out, all done by .5s.
          // The marker never slides to it, since the card it left has closed.
          const people=[...card.querySelectorAll(".enc-card-people > li")];
          const gap=people.length>1 ? Math.min(SIDE_GAP_MS, Math.floor((SIDE_DONE_MS-SIDE_OUT_MS)/(people.length-1))) : 0;
          mark(card, "beat-open");
          people.forEach((li, i)=>mark(li, "beat-out", i*gap));
        } else {
          const m=chip.querySelector(".enc-mark"), width=chip.offsetWidth || 0;
          // After a Reset there's no old marker: it comes from the strip's right end.
          const from=was.mark || { left:(strip.scrollLeft || 0)+(strip.clientWidth || 0)-width, width };
          if (m){
            m.style.setProperty("--mk-dx", `${from.left-stripX(strip, chip)}px`);
            m.style.setProperty("--mk-sx", `${width ? from.width/width : 1}`);
            mark(m, "beat-slide"); if (b.round) mark(m, "long");
          }
        }
        stripSlide(strip, stripHome(strip), STRIP_SLIDE_MS);
      }
    }
    // The Reset: the heading stamps, then everything under it prints in, in page order.
    if (b.reset && S.encOpen===b.reset){
      const box=main.querySelector(".enc-reset");
      if (box){
        mark(box.querySelector("#enc-reset-h"), "beat-stamp");
        resetParts.forEach((el, i)=>mark(el, "beat-print", (i+1)*resetGap));
      }
    }
    // The end of a fight: Encounter over, then a line for each person, eight at most and the rest with the eighth.
    if (b.end && S.encOpen===b.end){
      mark(main.querySelector("[data-eover-h]"), "beat-print");
      main.querySelectorAll(".enc-over li").forEach((li, i)=>mark(li, "beat-print", END_HEAD_MS+Math.min(i, END_LINES-1)*END_GAP_MS));
    }
    b.clocks.forEach(c=>{
      main.querySelectorAll(attrSel("data-cline", c.id)).forEach(line=>{
        const pips=line.querySelectorAll(".clock-pips i");
        for (let i=c.from; i<c.to; i++) mark(pips[i], "beat-draw", (i-c.from)*PIP_GAP_MS);
        mark(line.querySelector("[data-cline-n]"), "beat-stamp", c.full ? 150 : 0);
      });
      // Tonight is rebuilt just before the beats run, so its item is looked up here. A full clock has left it.
      const tn=main.querySelector(attrSel("data-tnclock", c.id));
      if (tn){ mark(tn, "beat-gold"); mark(tn.querySelector(".tn-n"), "beat-stamp"); }
      main.querySelectorAll(attrSel("data-clock", c.id)).forEach(root=>{
        const boxes=root.querySelectorAll(".clock-box");
        for (let i=c.from; i<c.to; i++) mark(boxes[i], "beat-draw", (i-c.from)*60);
        if (c.full) mark(root.querySelector("[data-clockfull] strong"), "beat-stamp", 150);
      });
    });
    // An exposure count ticks on that place's page only: a fight's row carries data-erow too, and isn't in [data-erows].
    b.exposure.filter(x=>x.place===S.placeOpen).forEach(x=>{
      const li=main.querySelector(`[data-erows] ${attrSel("data-erow", x.row)}`); if (!li) return;
      mark(li.querySelector("[data-ecount]"), x.to>x.from ? "beat-tick-up" : "beat-tick-down");
      if (x.rose) mark(li.querySelector("[data-estep]"), "beat-print");
    });
    b.out.forEach(id=>{ const r=row(id); if (r && r.classList.contains("out")) mark(r, "beat-fade"); });
    b.down.forEach(id=>{ const r=row(id); if (r) mark(r.querySelector(".enc-down"), "beat-stamp"); });
    // A trip's chip beats start when the strip arrives.
    let arrive=0;
    const strip=main.querySelector(".enc-strip");
    if (trip && stripTrip===trip && strip && !strip.dataset.touched){
      if (strip.scrollLeft!==trip.there){ arrive=STRIP_SLIDE_MS; stripSlide(strip, trip.there, STRIP_SLIDE_MS); }
      else strip.dataset.sliding="";
      run.timers.push(setTimeout(()=>{
        const s=main.querySelector(".enc-strip");
        if (stripTrip===trip && s && !s.dataset.touched) stripSlide(s, trip.back, STRIP_SLIDE_MS);
      }, TRIP_BACK_MS));
    }
    if (main.firstElementChild!==page) return;
    hits.forEach(h=>playHit(h, { row:row(h.row), chip:strip && stripTarget(strip, h.row), arrive, mark, run, undo }));
  });
}
// One row's beats. The right values are already in the HTML: a count writes the old number and the run's end writes the
// new one, and a bar or segment is set back with no transition and then let go. Everything is looked up here, never held.
function playHit(hit, { row, chip, arrive, mark, run, undo }){
  // Set a fill back to `from` with no transition, then let it go to `to` over `ms`, `delay` in; the run's end clears the styles.
  const fill=(el, from, to, ms, delay)=>{
    if (!el) return;
    const st=el.style;
    st.transitionProperty="none"; st.transform=`scaleX(${from.toFixed(3)})`; void el.offsetWidth;
    st.transitionProperty="transform"; st.transitionDuration=`${ms}ms`; st.transitionTimingFunction="ease-out"; st.transitionDelay=`${delay}ms`;
    st.transform=`scaleX(${to.toFixed(3)})`;
    undo.push(()=>{ st.transitionProperty=st.transitionDuration=st.transitionTimingFunction=st.transitionDelay=""; st.transform=`scaleX(${to.toFixed(3)})`; });
  };
  if (row){
    const num=row.querySelector(".enc-health .enc-count");
    if (hit.kind && hit.count && num){
      const { from, to }=hit.count;
      let t0=null;
      num.textContent=String(Math.round(from));
      const step=now=>{
        if (beatRun!==run || !num.isConnected) return;
        if (t0===null) t0=now;
        const k=Math.min(1, (now-t0)/BEAT_COUNT_MS);
        num.textContent=String(Math.round(from+(to-from)*(1-Math.pow(1-k, 3))));
        if (k<1) run.raf=requestAnimationFrame(step);
      };
      run.raf=requestAnimationFrame(step);
      undo.push(()=>{ num.textContent=String(Math.round(to)); });
    }
    const host=row.querySelector(".enc-health .enc-hp, .enc-health .enc-takenbox");
    if (hit.kind && hit.n && host){
      const f=document.createElement("span");
      f.className=`beat-float k-hp ${hit.kind==="hurt" ? "dn" : "up"} enc-float`; f.setAttribute("aria-hidden", "true");
      f.textContent=(hit.kind==="hurt" ? "−" : "+")+Math.abs(hit.n);
      host.appendChild(f);
      f.addEventListener("animationend", ()=>f.remove());
      undo.push(()=>f.remove());
    }
    if (hit.cells && hit.cells.length){
      const segs=row.querySelectorAll(".enc-segs .seg");
      const gap=hit.cells.length>1 ? Math.min(BEAT_STEP_MS, Math.floor((HIT_SEG_BY_MS-HIT_SEG_MS)/(hit.cells.length-1))) : 0;
      hit.cells.forEach((c, n)=>{
        const seg=segs[c.i]; if (!seg) return;
        mark(seg, "beat-seg");
        fill(seg.querySelector("i"), c.from, c.to, HIT_SEG_MS, n*gap);
      });
    }
    if (hit.pain) mark(row.querySelector(".enc-health .tag"), "beat-pain");
    const lis=row.querySelectorAll(".enc-conds > li");
    hit.added.forEach(i=>mark(lis[i], "beat-print"));
    hit.marked.forEach(i=>mark(lis[i] && lis[i].querySelector(".enc-markn"), "beat-stamp"));
    if (hit.armor) mark(row.querySelector(".enc-armor:not(.enc-seat-armor) .enc-broke"), "beat-stamp");
  }
  if (chip){
    if (hit.kind) mark(chip, hit.kind==="hurt" ? "beat-hurt" : "beat-heal", arrive);
    if (hit.bar) fill(chip.querySelector(chip.dataset.echip ? ".enc-chip-bar i" : `${attrSel("data-emini", hit.row)} i`), hit.bar.from, hit.bar.to, BEAT_COUNT_MS, arrive);
    if (hit.added.length) mark(chip.querySelector(".enc-chip-cond"), "beat-pop", arrive);
  }
}
// A beat that isn't a press's table diff (a thread, a toggle's mark, a newer copy): the same run as the rest, so any new one
// ends it. `play` marks what moves; it runs in the first frame, after the draw. `now`, if given, runs at once and names what
// the run's end must put back.
function oneBeat(length, play, now){
  if (calm() || typeof requestAnimationFrame!=="function") return;
  stopBeats();
  const run=beatRun={ raf:0, timers:[], off:null }, added=[], undo=[];
  const mark=(el, cls)=>{ if (!el) return; el.classList.add(cls); added.push([el, cls]); };
  run.off=()=>{ added.forEach(([el, cls])=>el.classList.remove(cls)); undo.forEach(f=>f()); };
  if (now) now(undo);
  run.timers.push(setTimeout(()=>{ if (beatRun===run){ run.off(); beatRun=null; } }, length));
  run.raf=requestAnimationFrame(()=>{ if (beatRun===run) play(mark, undo, run); });
}
// The pressed mark slides from the old button to the new, across lines too (the group wraps on a phone). It is a pressed
// copy of the group's labels laid over it and clipped to the mark's place, so a label is always one readable pair or the
// other; the buttons under it all read unpressed for the length of the slide.
function toggleSlide(old, to, from){
  oneBeat(SMALL_MS+50, (mark, undo)=>{
    const group=to.parentElement; if (!group || !old.isConnected || !to.isConnected) return;
    const g=group.getBoundingClientRect(), bl=group.clientLeft||0, bt=group.clientTop||0;
    const place=r=>({ left:r.left-g.left-bl, top:r.top-g.top-bt, width:r.width, height:r.height });
    const inset=r=>`${r.top}px ${(group.clientWidth||0)-r.left-r.width}px ${(group.clientHeight||0)-r.top-r.height}px ${r.left}px`;
    const m=document.createElement("span"); m.className="tg-mark"; m.setAttribute("aria-hidden", "true");
    group.querySelectorAll(":scope > button").forEach(btn=>{
      const at=place(btn.getBoundingClientRect()), cs=getComputedStyle(btn), lab=document.createElement("span");
      lab.textContent=btn.textContent;
      Object.assign(lab.style, { left:`${at.left}px`, top:`${at.top}px`, width:`${at.width}px`, height:`${at.height}px`,
        font:cs.font, letterSpacing:cs.letterSpacing, textTransform:cs.textTransform });
      m.appendChild(lab);
    });
    m.style.setProperty("--tg-from", inset(place(from))); m.style.setProperty("--tg-to", inset(place(to.getBoundingClientRect())));
    mark(group, "beat-slidegroup");
    group.appendChild(m); undo.push(()=>m.remove());
  });
}
// `typed` is a field that saves as it's left: saved now, drawn once the press or Tab that left it has landed (afterPress).
// Focus goes back to its twin (`typed.back`) only if it never left, as on Enter.
function tableChange(fn, redraw=true, label, typed){
  const t=S.table;
  fn();
  const typing=typingNow();
  let r=null;
  if (tableBase && tableBase.table===t){
    // A typed field never plays (Decision 371), Down's stamp included.
    if (!typing) tableBeat=typed ? null : tableBeatsFrom(tableBase.copy, t);
    r=Engine.recordTableAction(t, tableBase.copy, label, undefined, { fold:typing });
  }
  rebaseTable();
  t.meta.updated=new Date().toISOString();
  if (typed){ saveTable(); afterPress(()=>{ const stay=document.activeElement===typed.el; update(); if (stay) typed.back(); }); }
  else update(redraw);
  // A press shows its Undo; typing shows nothing, and a fold is the same entry.
  if (r && r.ok && !r.folded && !typing) paintTableToast(r.entry.label, t, r.entry, true);
}
// Take back the newest entry if it is `entry` on `table`. Returns its label, or null if it isn't
// the newest any more (a leftover toast, 107's rule). Used by the toast and by Activity.
function undoTableEntry(table, entry){
  if (S.table!==table || !entry) return null;
  const log=table.audit||[];
  if (log[log.length-1]!==entry) return null;
  const r=Engine.undoTableAction(table);
  if (!r.ok) return null;
  rebaseTable();
  table.meta.updated=new Date().toISOString();
  // Drafts over rows that may have moved close; a draft whose record is gone goes with it.
  S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encReset=null; S.encWrap=null;
  if (S.closeOut && !table.sessions.some(x=>x.id===S.closeOut.id)) S.closeOut=null;
  if (S.intAdd && S.castOpen && !table.cast.some(x=>x.id===S.castOpen)) S.intAdd=null;
  update();
  return entry.label;
}
const tableName = (t, none="Untitled table") => String((t && t.meta && t.meta.name) || "").trim() || none;
function openTable(t, section){
  lastTableSaved=null; untouched=null; stale=null;
  S={ screen:"table", ch:null, step:0, maxReached:0, section:"main", admin:false, table:t, tsection:TABLE_SECTIONS.some(s=>s.id===section) ? section : TABLE_SECTIONS[0].id };
  rebaseTable();
  // A table opens at the top of its tab with its heading focused, whatever Home was scrolled to (Decision 270).
  scrollPageTop();
  update();
  const h=$("main") && $("main").querySelector("h1"); if (h) takeFocus(h, true);
}
function exportTable(t, open){
  const c=Engine.migrateTable(clone(t));
  markTableExported(c.meta.id, open);
  const name=String(c.meta.name||"").trim().replace(/[^\w\- ]+/g,"").replace(/\s+/g,"_")||"table";
  const blob=new Blob([JSON.stringify(c,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url; a.download=name+".shadows-table.json"; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  return a.download;
}

// ── A file that would put an older copy over a newer saved one ─────────
// Worded as the character one is (guardReplace); a newer copy replaces
// silently. Copied, not shared: the roster's functions stay as they are.
function tableSupersedes(incoming, saved){
  if (!saved) return true;
  const a=Date.parse(incoming.meta.updated), b=Date.parse(saved.meta.updated);
  return Number.isFinite(a) && Number.isFinite(b) && a>=b;
}
function guardReplaceTable(saved, incoming, proceed){
  saved = saved && Engine.migrateTable(clone(saved));
  if (tableSupersedes(incoming, saved)){ proceed(); return; }
  const who=esc(tableName(saved));
  openModal({ title:`Open an older copy of ${tableName(saved)}?`,
    html:`<p>This file is an older copy of <b>${who}</b> than the one saved in this browser. Opening it puts it in place of the newer one.</p>
      <p class="step-note">Anything about <b>${who}</b> that you haven't exported is lost.</p>`,
    foot:`<button class="btn" data-replaceexport>Export ${who} first</button>
      <button class="btn primary" data-replacego>Open the older copy</button>
      <button class="btn" data-modalclose>Cancel</button>`,
    bind(body, foot){
      foot.querySelector("[data-replaceexport]").onclick=()=>{ exportTable(saved); closeModal(); proceed(); };
      foot.querySelector("[data-replacego]").onclick=()=>{ closeModal(); proceed(); };
    } });
}
// Home's one Import hands a table or a pack here, already known to be one
// (Decision 181): the third call-in point, widened.
function gmImportFile(raw, kind, file){
  if (kind==="pack") gmImportPack(raw, file); else gmImportTable(raw, file);
}
function gmImportTable(raw, file){
  const t=Engine.migrateTable(raw), id=t.meta.id;
  guardReplaceTable((savedTable(id)||{}).table, t, ()=>{
    openTable(t);
    markTableExported(id);   // the file just opened holds what's now saved
    readIn("table", t, { file, warnings:Engine.tableCheck(t) });   // last: the toast says the line, then the warning (Decision 319)
  });
}

// ── Home: the door and the list ────────────────────────────────────────
function gmTableCardHtml(e){
  const t=Engine.migrateTable(clone(e.table)), id=esc(e.id), ns=t.sessions.length, nc=t.cast.length;
  // Sessions, cast, and when it last changed; a count of none is left out, and a table with neither says Empty.
  const held=[ns ? `${ns} session${ns===1?"":"s"}` : "", nc ? `${nc} cast` : ""].filter(Boolean);
  const bits=[...(held.length ? held : ["Empty"]), whenText(e.changed)?"changed "+whenText(e.changed):""].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card" data-tcard="${id}">
    <div class="roster-top"><b class="roster-name">${esc(tableName(t))}</b></div>
    <div class="roster-meta">${bits}</div>
    ${tableUnexported(e)?`<div class="roster-unexported">Changes not exported yet</div>`:""}
    <div class="roster-actions">
      <button class="btn primary sm" data-topen="${id}">Open</button>
      <button class="btn sm" data-texport="${id}">Export</button>
      <button class="btn sm" data-tremove="${id}">Remove</button>
    </div></li>`;
}
// Switched off, both of these are empty and Home is as it was.
function gmTablesHtml(tables){
  return gmTableListHtml(tables) + gmPacksHtml();
}
function gmTableListHtml(tables){
  if (!featureOn("gm") || !tables.length) return "";
  return `<section class="roster tables" aria-labelledby="tables-h">
      <h2 id="tables-h" class="roster-h">Your tables</h2>
      <ul class="roster-list">${tables.map(gmTableCardHtml).join("")}</ul>
      <p class="step-note">Tables stay in this browser until you remove them, but it isn't a backup. The exported <span class="mono">.shadows-table.json</span> is the copy that lasts.</p>
    </section>`;
}
function gmDoorHtml(){
  if (!featureOn("gm")) return "";
  return `<p class="step-note gm-door">Running the game? <button class="btn sm" id="btn-run-table">Run a table</button></p>`;
}
function gmTableEntries(){ return featureOn("gm") ? tableEntries() : []; }

// One field, one primary button: Run a table and Rename share it. Enter does
// what the button does; Esc and Cancel change nothing.
function openNameModal({ title, value, yes, then, label="Table name", placeholder="Tuesday nights" }){
  openModal({ title,
    html:`<label class="field"><span>${esc(label)}</span>
      <input type="text" id="tbl-name" value="${esc(value||"")}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`,
    foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn primary" data-nameyes>${esc(yes)}</button>`,
    bind(body, foot){
      const input=body.querySelector("#tbl-name"), go=()=>{ const v=input.value; closeModal(); then(v); };
      foot.querySelector("[data-nameyes]").onclick=go;
      input.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); go(); } });
      input.select();
    } });
}
function askRemoveTable(e){
  const t=Engine.migrateTable(clone(e.table)), who=esc(tableName(t));
  const risk = !e.exported ? `This browser holds the only copy of <b>${who}</b>. Once it's removed, it's gone.`
    : tableUnexported(e) ? `<b>${who}</b> has changes you haven't exported. Once it's removed, they're gone.`
    : `Your exported file of <b>${who}</b> isn't touched. Import it to bring the table back.`;
  openModal({ title:`Remove ${tableName(t)}?`,
    html:`<p>This removes <b>${who}</b> from this browser.</p><p class="step-note">${risk}</p>`,
    foot:`<button class="btn" data-modalclose>Cancel</button>
      <button class="btn" data-removeexport>Export, then remove</button>
      <button class="btn danger" data-removego>Remove</button>`,
    bind(body, foot){
      const go=()=>{ closeModal(); removeTable(e.id); renderHome(); };
      foot.querySelector("[data-removeexport]").onclick=()=>{ exportTable(t); go(); };
      foot.querySelector("[data-removego]").onclick=go;
      foot.querySelector("[data-modalclose]").focus();
    } });
}
function bindGmHome(tables){
  if (!featureOn("gm")) return;
  const main=$("main"), byId = id => tables.find(e=>e.id===id);
  bindPacksHome(main);
  const run=$("btn-run-table");
  if (run) run.onclick=()=>openNameModal({ title:"Run a table", yes:"Create", then:name=>{ openTable(Engine.newTable(name)); const b=document.querySelector("[data-snew]"); if (b) b.focus(); } });
  // The stored copy as it is now, not the one Home drew: another tab may have played since (Decision 325).
  const open = e => { if (!e) return; const now=savedTable(e.id); if (!now){ notice("That table isn't in this browser any more."); renderHome(); return; } openTable(Engine.migrateTable(clone(now.table)), now.section); };
  main.querySelectorAll("[data-topen]").forEach(b=>b.onclick=()=>open(byId(b.dataset.topen)));
  main.querySelectorAll("[data-texport]").forEach(b=>b.onclick=()=>{ exportTable(byId(b.dataset.texport).table); renderHome(); });
  main.querySelectorAll("[data-tremove]").forEach(b=>b.onclick=()=>askRemoveTable(byId(b.dataset.tremove)));
  // A tap anywhere on a card opens it; its buttons keep their own.
  main.querySelectorAll("[data-tcard]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) open(byId(li.dataset.tcard)); });
}

// ── The table screen ───────────────────────────────────────────────────
// Sessions is first: a table opens on it (Decision 204), and reopens where it was left (171).
const TABLE_SECTIONS = [{ id:"sessions", label:"Sessions", ui:"gmtab_sessions" }, { id:"players", label:"Players", ui:"gmtab_players" }, { id:"cast", label:"Cast", ui:"gmtab_cast" }, { id:"city", label:"City", ui:"gmtab_city" }, { id:"threats", label:"Threats", ui:"gmtab_threats" }, { id:"encounters", label:"Encounters", ui:"gmtab_encounters" }, { id:"reference", label:"Reference", ui:"gmtab_reference" }, { id:"notes", label:"Notes", ui:"gmtab_notes" }];
// A twin of the sheet's tabButtonsHtml, with its own attribute, so the
// sheet's [data-sec] binder never sees these.
function tableTabButtonsHtml(){
  return TABLE_SECTIONS.map(sec=>{
    const on=sec.id===S.tsection, cls=["tab", on?"active":""].join(" ");
    const ico=sec.ui ? `<span class="tico">${uiIcon(sec.ui)}</span>` : "";
    // The open section is where the GM is, whatever page of it is showing (Decision 272); keyHints adds the digit while the keys are on.
    return `<button class="${cls}" data-tsec="${sec.id}"${on ? ' aria-current="page"' : ""}>${ico}${esc(sec.label)}</button>`;
  }).join("");
}
// A tab press's reset, shared with the Tonight strip's jumps: the tab you're on also takes you back from a member's page to the list.
function pickTableTab(id){
  S.tsection=id; S.editing=null; S.noteOpen=null; S.backFromLine=null; S.backEnc=null; S.placeRoute=null; S.factionRoute=null; S.clockEdit=null; S.backCity=null;
  if (S.tsection==="city"){ S.placeOpen=null; S.factionOpen=null; }
  if (S.tsection==="sessions"){ S.sessOpen=null; S.coEnd=null; }
  if (S.tsection==="players"){ S.seatOpen=null; S.seatSheet=null; }
  if (S.tsection==="cast"){ S.castOpen=null; S.backEnc=null; S.backSess=false; S.backClose=false; S.backCity=null; }
  if (S.tsection==="threats"){ S.threatOpen=null; S.threatGroup=null; S.threatMember=null; S.threatEnc=null; }
}
// A tab press, and the digit keys, which are the same press (Decision 272).
function pressTableTab(id){
  pickTableTab(id); scrollPageTop(); update();
  const now=$("topnav") && $("topnav").querySelector(attrSel("data-tsec", id)); if (now) now.focus({ preventScroll:true });
}
function renderTableChrome(){
  const ctx=$("brandctx"), nav=$("topnav"), act=$("hdractions"), t=S.table;
  document.title = `${tableName(t)} — Shadows`;
  if (!ctx || !nav) return;
  nav.setAttribute("aria-label", "Table sections");   // the sheet's chrome puts its own back
  ctx.textContent = tableName(t);
  nav.innerHTML = tableTabButtonsHtml();
  // The tab you're on also takes you back from a member's page to the list.
  // The keyboard stays in the tab row (Decision 271): the press rebuilt the buttons, so the pressed one is focused again.
  nav.querySelectorAll("[data-tsec]").forEach(b=>b.onclick=()=>pressTableTab(b.dataset.tsec));
  showActiveTab(nav);
  if (!act) return;
  act.innerHTML = `<button type="button" class="hdr-act" data-tfind>Find</button><button type="button" class="hdr-act" data-tjot>Jot</button><button type="button" class="hdr-act" data-thelp aria-label="Help" aria-controls="ghelp" aria-expanded="${helpShown()}">?</button>
    <button class="kebab" data-menu-toggle aria-haspopup="true" aria-expanded="false" aria-label="Table actions">⋮</button>
    <div class="hdr-menu" id="hdrmenu" hidden>
      <button data-tjot-menu="1">Jot</button>
      <button data-thelp-menu="1">Help</button>
      <button data-trename="1">Rename</button>
      <button data-texport-open="1">Export .shadows-table.json</button>
      <button data-tactivity="1">Activity</button>
      <button data-tkeys="1">Shortcuts</button>
      ${menuSwitchHtml("guide", gmGuide().ui.guideSwitch, guideOn(), gmGuide().ui)}
      <button data-whatsnew="1">What's new</button>
      <button data-thome="1">Home</button>
    </div>`;
  act.querySelector("[data-tfind]").onclick=()=>openFind();
  act.querySelector("[data-tjot]").onclick=()=>openJot();
  act.querySelector("[data-thelp]").onclick=()=>toggleHelp();
  // Below 480px Jot and ? are in ⋮, so the table's name keeps its room (Decision 336); their keys still work.
  act.querySelector("[data-tjot-menu]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); kb.focus(); openJot(); };
  act.querySelector("[data-thelp-menu]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); toggleHelp({ returnTo:kb }); };
  keyHints();
  const menu=$("hdrmenu"), kb=act.querySelector("[data-menu-toggle]");
  kb.onclick=e=>{ e.stopPropagation(); const willOpen=menu.hidden; menu.hidden=!willOpen; kb.setAttribute("aria-expanded", willOpen?"true":"false"); };
  act.querySelector("[data-trename]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false");
    openNameModal({ title:"Rename table", value:t.meta.name, yes:"Save", then:name=>{ tableChange(()=>{ t.meta.name=name; }); const k=document.querySelector("[data-menu-toggle]"); if (k) k.focus(); } }); };
  act.querySelector("[data-texport-open]").onclick=()=>{ menu.hidden=true; exportTable(S.table, true); };
  act.querySelector("[data-tactivity]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); kb.focus(); openActivity(); };
  // Focus ⋮ first: the item that was clicked is about to be hidden, and a box returns focus to what opened it.
  act.querySelector("[data-tkeys]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); kb.focus(); openKeys(); };
  act.querySelector("[data-thome]").onclick=()=>{ lastTableSaved=null; goHome(); };
  bindMenuSwitch(act, "guide", guideOn, on=>{ setGuide(on); renderTable(); }, gmGuide().ui);
}
// ── Keys (Decisions 259, 272) ──────────────────────────────────────────
// F opens Find and J opens Jot on a table's screen; the preference that turns them off (`shadows.ui.keys`) is shared.js's.
function setKeys(on){ try{ if (on) localStorage.removeItem(KEYS_PREF); else localStorage.setItem(KEYS_PREF, "off"); }catch(e){} keyHints(); }
// The header's buttons, the tabs, Next turn and Activity say their key to a screen reader while the keys are on.
function keyHints(){
  const on=keysOn();
  // The keys show nowhere else but ⋮ → Keys, so the tabs and Next carry theirs in a tooltip too, while the keys are on (S23).
  const hint=(b, key, tip)=>{ if (!b) return; if (on){ b.setAttribute("aria-keyshortcuts", key); if (tip) b.title=`Key: ${key}`; } else { b.removeAttribute("aria-keyshortcuts"); if (tip) b.removeAttribute("title"); } };
  for (const [sel, key] of [["[data-tfind]","F"],["[data-tjot]","J"],["[data-thelp]","?"],["[data-shelp]","?"],["[data-tactivity]","A"],["#main [data-enext]","N"],["#main .enc-bar [data-efinish]","N"]]) hint(document.querySelector(sel), key, sel.indexOf("#main")===0);
  TABLE_SECTIONS.forEach((sec, i)=>hint(document.querySelector(attrSel("data-tsec", sec.id)), String(i+1), true));
}
function openKeys({ viaKey, returnTo }={}){
  const draw=()=>{ const on=keysOn(); return `<div class="form-toggle" role="group" aria-label="${esc(gmGuide().ui.keysLink)}">
      <button type="button" data-keyon class="${on?"on":""}" aria-pressed="${on}"${on?" autofocus":""}>On</button>
      <button type="button" data-keyoff class="${on?"":"on"}" aria-pressed="${!on}"${on?"":" autofocus"}>Off</button></div>`; };
  openModal({ title:gmGuide().ui.keysLink, returnTo:returnTo || "[data-menu-toggle]", viaKey,
    html:`<ul class="step-note keys-list">
        <li><b>1–8</b> · The sections, in order: Sessions to Notes</li>
        <li><b>N</b> · Next turn, or Finish the round at a Reset, on a running fight's page</li>
        <li><b>${modKey()}+Z</b> · Take back the last change, on any page</li>
        <li><b>A</b> · Activity</li>
        <li><b>?</b> · Help</li>
        <li><b>F</b> · Find</li>
        <li><b>J</b> · Jot</li>
        <li><b>Esc</b> · Close a box</li>
        <li><b>${modKey()}+Enter</b> · Save a jot</li></ul>
      <p class="step-note">None of these work while you're typing in a field.</p>
      <div class="field tag-choice"><span>${esc(gmGuide().ui.keysLink)}</span><div data-keyswitch>${draw()}</div></div>`,
    foot:`<button type="button" class="btn" data-modalclose>Close</button>`,
    bind(body){
      const sw=body.querySelector("[data-keyswitch]");
      const wire=()=>{
        sw.querySelector("[data-keyon]").onclick=()=>{ setKeys(true); sw.innerHTML=draw(); wire(); sw.querySelector("[data-keyon]").focus(); };
        sw.querySelector("[data-keyoff]").onclick=()=>{ setKeys(false); sw.innerHTML=draw(); wire(); sw.querySelector("[data-keyoff]").focus(); };
      };
      wire();
    } });
}
// ── Help (Decision 278) ────────────────────────────────────────────────
// A ? in the header and the ? key open a panel for the page that's open: what it's for, when in a night you'd use it, the words
// on it and a tip or two. Every string is the data's `gmGuide`; this code holds none. The panel itself (open, close, focus, the
// column and the flyout) is shared.js's, and a table is one host of it; this is the table's: its context, its body and its
// switch. From 1280px the panel is a column beside the page and stays as the browser left it (`shadows.ui.gmHelp`); narrower it
// is a flyout over the page that shuts at any move, as the vitals flyout does (Decision 166), with its own element and setter.
// `shadows.ui.gmGuide` is "off" or nothing: it turns the one-line guides under each section's list off for this browser. Neither
// is stored in the table. The panel's state is view state on S (helpOpen, helpView, helpFrom).
const HELP_PREF="shadows.ui.gmHelp", GUIDE_PREF="shadows.ui.gmGuide";
const gmGuide = () => D.gmGuide;
function helpPref(){ try{ return localStorage.getItem(HELP_PREF)==="open"; }catch(e){ return false; } }
function setHelpPref(on){ try{ if (on) localStorage.setItem(HELP_PREF, "open"); else localStorage.removeItem(HELP_PREF); }catch(e){} }
function guideOn(){ try{ return localStorage.getItem(GUIDE_PREF)!=="off"; }catch(e){ return true; } }
function setGuide(on){ try{ if (on) localStorage.removeItem(GUIDE_PREF); else localStorage.setItem(GUIDE_PREF, "off"); }catch(e){} }
// A section's empty state is the data's line. `mark` says it stands for the whole section being empty (no guide line then).
const emptyHtml = (key, mark) => `<p class="step-note"${mark ? " data-sec-empty" : ""}>${helpMd(gmGuide().empty[key])}</p>`;
// The context id of whatever is on the page: a key of gmGuide.contexts, and the section's own when nothing narrower matches.
// Total: a state it doesn't know is the section's, and it never throws (constraint 8's shape, for a view).
function tableHelpContext(){
  const G=gmGuide().contexts, sec = TABLE_SECTIONS.some(s=>s.id===S.tsection) ? S.tsection : TABLE_SECTIONS[0].id;
  let id=sec;
  try{
    if (sec==="sessions"){ const s=sessOpenNow(); if (s) id = closeEndNow(s) || closeSheetNow(s) ? "closeout" : "session"; }
    else if (sec==="players"){ if (seatSheetNow(seatPageNow())) id="character"; }
    else if (sec==="cast"){ id = castOpenMember() ? "member" : S.castView==="crew" ? "whoKnows" : "cast"; }
    else if (sec==="city"){ id = cityPageNow() ? "place" : factionPageNow() ? "faction" : S.cityView==="city" ? "gazetteer" : S.cityView==="factions" ? "factions" : "city"; }
    else if (sec==="threats"){ if (threatPageNow()) id="threat"; }
    else if (sec==="encounters"){ const e=encOpenNow(); if (e) id = e.status==="running" ? "encounterRunning" : e.status==="planned" ? "encounterPlan" : e.status==="ended" ? "encounterPast" : sec; }
    else if (sec==="notes"){ if (S.noteOpen) id="note"; }
  }catch(e){ id=sec; }
  return G[id] ? id : sec;
}
const helpWordsHtml = ids => `<dl class="help-words">${ids.map(w=>{ const x=gmGuide().words[w]; return x ? `<dt>${esc(x.term)}</dt><dd>${helpMd(x.text)}</dd>` : ""; }).join("")}</dl>`;
// K3 (KQ6): Help on a seat's sheet names the tab that's open and lists that tab's words, read for the seat's copy. null for any other page.
function seatHelpTab(id){
  try{
    if (id!=="character") return null;
    const tab=RO_SECTIONS.find(s=>s.id===S.seatSheet), c=tab && sheetGuide().contexts[tab.id], ch=tab && Engine.seatCharacter(S.table, S.seatOpen);
    return c && ch ? { label:tab.label, words:c.words||[], ch } : null;
  }catch(e){ return null; }
}
function helpBodyHtml(id){
  const g=gmGuide(), u=g.ui, c=g.contexts[id], seat=seatHelpTab(id);
  // K4: the tabs are one row under the heading, in reach as the panel scrolls; Shortcuts opens its box, so it is a button after them.
  const head = title => helpHeadHtml(title, [{ view:null, attr:"data-hpage", label:u.pageTab }, { view:"night", attr:"data-hnight", label:u.nightLink }, { view:"words", attr:"data-hwords", label:u.wordsLink }], u,
    `<button type="button" class="btn sm help-keys" data-hkeys>${esc(u.keysLink)}</button>`);
  if (S.helpView==="night")
    return head(u.nightLink) + `<p class="dos-p">${helpMd(u.nightIntro)}</p>` + g.night.map(p=>`<h3 class="ref-sub dos-l">${esc(u.when[p.when])}</h3><p class="dos-p">${helpMd(p.text)}</p>
      <p class="help-secs">${p.sections.map(sid=>{ const sec=TABLE_SECTIONS.find(s=>s.id===sid); return sec ? `<button type="button" class="btn sm" data-hsec="${esc(sid)}">${esc(sec.label)}</button>` : ""; }).join(" ")}</p>`).join("");
  if (S.helpView==="words")
    return head(u.wordsLink) + helpListHtml(Object.keys(g.words).sort((a, b)=>g.words[a].term.toLowerCase().localeCompare(g.words[b].term.toLowerCase()))
      .map(w=>({ title:g.words[w].term, kind:"", html:helpMd(g.words[w].text), find:g.words[w].term, text:g.words[w].text })), u);
  const seatWords = seat ? sheetHelpWordsHtml(seat.words, seat.ch) : "";
  return head(seat ? u.seatTab.replace("{title}", c.title).replace("{tab}", seat.label) : c.title) + `<h3 class="ref-sub dos-l">${esc(u.forLabel)}</h3><p class="dos-p">${helpMd(c.for)}</p>
    <h3 class="ref-sub dos-l">${esc(u.whenLabel)}</h3><ul class="help-when">${c.when.map(w=>`<li class="tag plain">${esc(u.when[w])}</li>`).join("")}</ul>
    ${seat ? (seatWords ? `<h3 class="ref-sub dos-l">${esc(u.wordsLabel)}</h3>${seatWords}` : "") : c.words.length ? `<h3 class="ref-sub dos-l">${esc(u.wordsLabel)}</h3>${helpWordsHtml(c.words)}` : ""}
    ${c.tips.length ? `<h3 class="ref-sub dos-l">${esc(u.tipsLabel)}</h3><ul class="help-tips">${c.tips.map(t=>`<li>${helpMd(t)}</li>`).join("")}</ul>` : ""}`;
}
// What a press in the table's panel does, once the shared panel has drawn it (the tabs are the shared panel's).
function bindTableHelp(el){
  const keys=el.querySelector("[data-hkeys]"); if (keys) keys.onclick=()=>openKeys({ returnTo:"[data-hkeys]" });
  el.querySelectorAll("[data-hsec]").forEach(b=>b.onclick=()=>{
    // The page is where the GM is going: a flyout is done, and a column shows that page's help, not this view.
    S.helpView=null; S.helpCtx=null;
    if (!helpPinRoom()){ S.helpOpen=false; syncHelp(); }
    pressTableTab(b.dataset.hsec);
  });
}
// The table's host of the shared panel (shared.js): its button, its state, its context and its body.
HELP_HOSTS.table = {
  id:"table", btn:"[data-thelp]",
  open:()=>!!S.table && !!S.helpOpen,
  setOpen(on){ S.helpOpen=on; if (helpPinRoom()) setHelpPref(on); },
  context:tableHelpContext, bodyHtml:helpBodyHtml, bind:bindTableHelp,
  // A seat's tab press keeps the context "character", so the open tab is part of what the panel was painted from (K3).
  key:id=>id + "|" + (S.helpView||"") + (id==="character" ? "|" + (S.seatSheet||"") : ""),
};
// What a key does, if it is one of ours (Decisions 259, 272). Each carries its own modifier rule; a key that is
// none of these, or whose rule the press breaks, returns null and is the browser's.
function keyAction(e){
  const k=e.key.toLowerCase(), bare=!e.ctrlKey && !e.metaKey && !e.altKey;
  // The digits match the physical key and may carry Shift (AZERTY's top row needs it); no other key but ? gets that.
  // With NumLock off the numpad's 1–8 are End, the arrows, Home and PageDown, which scroll the page: only a numpad key that types a digit is ours.
  const m=bare && /^(?:Digit|Numpad)([1-8])$/.exec(typeof e.code==="string" ? e.code : "");
  if (m && e.code.indexOf("Numpad")===0 && !/^[1-8]$/.test(e.key)) return null;
  if (m) return { run:()=>pressTableTab(TABLE_SECTIONS[Number(m[1])-1].id) };
  if (bare && e.key==="?") return { run:()=>toggleHelp({ viaKey:true }) };
  if (bare && !e.shiftKey){
    if (k==="f") return { run:()=>openFind({ viaKey:true }) };
    if (k==="j") return { run:()=>openJot({ viaKey:true }) };
    if (k==="a") return { run:()=>openActivity({ viaKey:true }) };
    // Next turn, only where the page draws it: the button's own press carries the reset, the focus and the announcement.
    if (k==="n"){ const b=document.querySelector("#main [data-enext]:not([disabled]), #main .enc-bar [data-efinish]:not([disabled])"); return b ? { run:()=>b.click() } : null; }
  }
  // Exactly one of Ctrl and ⌘, and no Shift: Ctrl+Shift+Z is Redo in a browser.
  if (k==="z" && (e.ctrlKey!==e.metaKey) && !e.altKey && !e.shiftKey)
    return { run:()=>{
      const toast=document.getElementById("undotoast"), inToast=!!toast && toast.contains(document.activeElement);
      const log=S.table.audit||[], label=undoTableEntry(S.table, log[log.length-1]);
      if (label===null) showTableNote("Nothing to undo."); else showTableDone(label);
      // The undo redrew the page: focus that was on the toast's own button, or on a control the undo took away, lands on the page, as the toast's Undo does.
      const af=document.activeElement;
      if (inToast || !af || af===document.body || !af.isConnected) toastLanding();
    } };
  return null;
}
document.addEventListener("keydown", e=>{
  if (typeof e.key!=="string" || !featureOn("gm") || S.screen!=="table" || !S.table || !keysOn()) return;
  if (e.repeat || e.isComposing) return;
  // A field first: Ctrl+Z there is the browser's own text undo.
  if (inField(e.target) || inField(document.activeElement)) return;
  if (document.querySelector("dialog.modal[open]")) return;
  // The ⋮ menu is a layer: a box opened over it would hand focus back to a menu item the same Esc hides.
  const menu=$("hdrmenu"); if (menu && !menu.hidden) return;
  const a=keyAction(e); if (!a) return;
  // Held back before the box opens: focus moves during this keydown, and the letter would be typed into it.
  e.preventDefault();
  a.run();
});
// ── Read first (Decision 271) ──────────────────────────────────────────────
// A record opens to read; Edit swaps in today's form and Done swaps back. S.editing = { kind, id } is view state: nothing
// is stored. renderTable drops it the moment the record it names is no longer the one on the page, so a route away (a tab, Back,
// Find, a link) never carries it to the next time the record opens. S.noteOpen is the one note open in Notes, cleared the same way.
const editingNow = (kind, id) => !!S.editing && S.editing.kind===kind && S.editing.id===id;
const editBtnHtml = (kind, id, name) => `<button type="button" class="btn sm" data-edit="${kind}|${esc(id)}" aria-label="Edit ${esc(name)}">Edit</button>`;
const doneBtnHtml = (kind, id, name) => `<button type="button" class="btn sm primary" data-edit-done="${kind}|${esc(id)}" aria-label="Done editing ${esc(name)}">Done</button>`;
// A page's name with Edit beside it (and no Edit while it is being edited: the bar's Done is the way out).
// `extra` is the page's other head buttons (Print, Copy as Markdown), shown with Edit and gone while it is edited.
const recHeadHtml = (h1, kind, id, name, extra="") => `<div class="rec-head">${h1}${editingNow(kind, id) ? "" : editBtnHtml(kind, id, name) + extra}</div>`;
const printBtnHtml = name => `<button type="button" class="btn sm" data-tprint aria-label="Print ${esc(name)}">Print</button>`;
// Prose under a Mono Caps label; nothing at all when there is nothing to say.
const proseHtml = (label, text) => String(text||"").trim() ? `<h2 class="ref-sub dos-l">${esc(label)}</h2><p class="dos-p">${esc(text)}</p>` : "";
// Edit puts the keyboard in the form's first field; Done puts it back on Edit.
function bindEdit(main, kind, id){
  main.querySelectorAll(`[data-edit="${kind}|${id}"]`).forEach(b=>b.onclick=()=>{
    S.editing={ kind, id };
    // Edit is never a new note: New note doesn't come through here, so a note made earlier and left without Done holds its group too.
    if (kind==="note"){ const n=S.table.notes.find(x=>x.id===id); S.noteNew=null; S.noteHold = n ? { id, category:n.category, session:n.session } : null; }
    renderTable();
    // A member's form opens with Status above Name; Edit lands on Name (S23).
    const first=(kind==="member" && $("main").querySelector('[data-cf="name"]')) || Array.from($("main").querySelectorAll("input, select, textarea")).find(el=>!el.closest(".tbl-bar") && el.type!=="hidden");
    if (first) first.focus();
  });
  main.querySelectorAll(`[data-edit-done="${kind}|${id}"]`).forEach(b=>b.onclick=()=>{
    S.editing=null; if (kind==="note"){ unhideNote(id); S.noteHold=null; S.noteNew=null; } renderTable();
    const e=$("main").querySelector(`[data-edit="${kind}|${id}"]`); if (e) e.focus();
  });
}
// The notes list is shared.js's (Decision 323): the table says who edits, how a session reads and what its buttons are.
// Group by and the tag filter are view state (S.noteGroup, S.noteTag): nothing about them is stored.
const notesViewNow = () => ({ by:S.noteGroup, tag:S.noteTag });
function notesTabHtml(t){
  if (!t.notes.length) return `${emptyHtml("notes", true)}
    <p><button class="btn primary" data-tnew>New note</button></p>`;
  const sessions = Engine.sessionList(t);
  if (S.noteTag && !Engine.noteTagsInUse(t.notes).some(x=>x.toLowerCase()===S.noteTag.toLowerCase())) S.noteTag=null;   // the last note holding it let go
  return `${notesListHtml(t.notes, t.sessions, notesViewNow(), { open:S.noteOpen, editing:S.editing && S.editing.kind==="note" ? S.editing.id : null, editable:true, pin:S.noteNew, held:S.noteHold,
      sessions:sessions.map(s=>({ id:s.id, label:Engine.sessionTitle(s) + (s.date ? ` · ${dayText(s.date)}` : "") })),
      sessionLabel:id=>{ const s=sessionById(id); return s ? Engine.sessionTitle(s) : ""; },
      editBtn:n=>editBtnHtml("note", n.id, noteName(n)), doneBtn:n=>doneBtnHtml("note", n.id, noteName(n)) })}
    <p><button class="btn primary" data-tnew>New note</button></p>`;
}
// ── Tonight (Decision 270) ───────────────────────────────────────────────
// One line of the night in the tables bar, on every tab and page while a fight runs or a session is open: who acts,
// who is down, the thread, the clock about to fill, and whether the table needs exporting. Each item is a jump and
// none changes the table (Unexported runs Export, which writes a file and nothing else). It is read from the engine
// on every update() and stored nowhere (constraint 7). update(false) skips renderTable, so update() paints it
// (paintTonight); its node persists across redraws, so focus kept on an item survives a repaint (Decision 164).
let tonightEl = null, tonightGo = {};
const clockName = c => String(c.name||"").trim() || "A clock";
// Shown while a fight runs or a session is open; and after Write closes the session out, Unexported alone stays until the table is
// exported or closed (S.keepUnx, view state only: nothing is stored).
function tonightShows(){ const t=S.table; return !!(t && (Engine.runningEncounter(t) || Engine.openSession(t) || S.keepUnx)); }
function tonightItems(){
  const t=S.table, items=[], enc=Engine.runningEncounter(t);
  if (enc){
    const v=Engine.encounterView(t, enc.id, packsMemo), actor=v.rows.find(r=>r.active), title=Engine.encounterTitle(enc);
    items.push({ key:"fight", html:`<span class="tn-h">Round <b class="tn-n">${esc(enc.round)}</b>${actor ? " ·" : ""}</span>${actor ? `<span class="tn-t tn-actor">${esc(actor.label)}</span>` : ""}`,
      name:actor ? `Go to ${actor.label}, acting in ${title}` : `Go to ${title}, round ${enc.round}`, go:()=>goFight(enc.id) });
    const down=v.rows.filter(r=>r.health && r.health.down && !r.row.out);
    if (down.length) items.push({ key:"down", cls:" tn-down",
      html:down.length===1 ? `<span class="tn-h">Down:</span><span class="tn-t">${esc(down[0].label)}</span>` : `<span class="tn-h"><b class="tn-n">${down.length}</b> down</span>`,
      name:down.length===1 ? `Go to ${down[0].label}, down in ${title}` : `Go to the ${down.length} who are down in ${title}`, go:()=>goFight(enc.id, down[0].row.id) });
  }
  const cur=Engine.nextSession(t).current;
  if (cur) items.push({ key:"thread", html:`<span class="tn-t">${esc(threadTitle(cur))}</span>`, name:`Go to the thread ${threadTitle(cur)}`, go:()=>goThread(cur.id) });
  const near=Array.from(Engine.clocksNearFull(t))[0];
  // One segment from full is the urgent one: its figure takes the colour a downed row's name does (S23).
  if (near) items.push({ key:"clock", clock:near.clock.id, cls:near.clock.segments-near.clock.filled<=1 ? " tn-hot" : "", html:`<span class="tn-t">${esc(clockName(near.clock))}</span><span class="tn-h"><b class="tn-n">${near.clock.filled} of ${near.clock.segments}</b></span>`,
    name:`Go to ${clockName(near.clock)} on Next session`, go:()=>goClock(near.clock.id) });
  if (lastTableSaved && tableUnexported(lastTableSaved)) items.push({ key:"unx", cls:" tn-unx", html:"Unexported", name:"Export the table", go:exportFromStrip });
  const lead=items.find(i=>i.key!=="unx"); if (lead) lead.cls=(lead.cls||"") + " tn-lead";
  return items;
}
// The strip's node lives in the page's bar if it has one; a tab with none gets a bar of its own (.tn-bar), made and
// taken away here with no redraw, so a typed field keeps its caret.
function paintTonight(){
  if (S.screen!=="table" || !S.table) return;
  const main=$("main"); if (!main) return;
  const own=main.querySelector(":scope > .tn-bar"), items=!main.querySelector(":scope > .enc-bar") && tonightShows() ? tonightItems() : [];
  if (!items.length){ if (tonightEl && tonightEl.parentNode) tonightEl.remove(); if (own) own.remove(); return; }
  if (!tonightEl){
    tonightEl=document.createElement("div"); tonightEl.className="tn"; tonightEl.setAttribute("role","region"); tonightEl.setAttribute("aria-label","Status");
    tonightEl.addEventListener("click", ev=>{ const b=ev.target.closest("[data-tn]"); if (b && tonightGo[b.dataset.tn]) tonightGo[b.dataset.tn](); });
  }
  let bar=main.querySelector(":scope > .tbl-bar");
  if (!bar){
    bar=document.createElement("div"); bar.className="tbl-bar tn-bar";
    const first=main.firstElementChild;
    main.insertBefore(bar, first && first.classList.contains("import-issues") ? first.nextSibling : first);
  }
  if (tonightEl.parentNode!==bar) bar.appendChild(tonightEl);
  tonightGo=Object.fromEntries(items.map(i=>[i.key, i.go]));
  const html=items.map(i=>`<button type="button" class="tn-item${i.cls||""}" data-tn="${i.key}"${i.clock ? ` data-tnclock="${esc(i.clock)}"` : ""} aria-label="${esc(i.name)}">${i.html}</button>`).join("");
  if (tonightEl._html===html) return;
  const af=document.activeElement, key=af && tonightEl.contains(af) ? dataKey(af) : null;
  tonightEl.innerHTML=html; tonightEl._html=html;
  const back=key && tonightEl.querySelector(key); if (back) back.focus({ preventScroll:true });
}
// A jump resets nothing a tab press doesn't, and keeps a draft when it lands where the GM already is.
function goFight(eid, rowId){
  const here=S.tsection==="encounters" && S.encOpen===eid;
  pickTableTab("encounters"); S.encOpen=eid;
  if (!here){ S.backFromLine=null; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encDelay=null; S.encPick=false; S.encQ=""; S.encCodex=false; S.encCodexQ=""; }
  scrollPageTop(); update();
  const main=$("main"), row=rowId && main.querySelector(attrSel("data-erow", rowId));
  if (row){ takeFocus(row, true); if (row.scrollIntoView) row.scrollIntoView({ block:"nearest" }); return; }
  const next=main.querySelector("[data-esrc], [data-efinish]:not([disabled]), [data-enext]"); if (next) next.focus({ preventScroll:true });
  const act=main.querySelector(".enc-row.active"); if (act && act.scrollIntoView) act.scrollIntoView({ block:"nearest" });
}
function goThread(id){ pickTableTab("sessions"); scrollPageTop(); renderTableChrome(); showThread(id); }
function goClock(cid){
  pickTableTab("sessions"); scrollPageTop(); update();
  const row=$("main").querySelector(attrSel("data-cline", cid)), plus=row && row.querySelector("[data-clkplus]:not([disabled])");
  if (plus){ plus.focus({ preventScroll:true }); if (row.scrollIntoView) row.scrollIntoView({ block:"center" }); }
}
// Export from the strip: the file, a notice naming it, and focus on what is left of the strip (the marker is gone).
function exportFromStrip(){
  const name=exportTable(S.table, true);
  notice(`Exported ${name}.`);
  const first=tonightEl && tonightEl.querySelector("[data-tn]");
  if (first) first.focus({ preventScroll:true }); else if (tonightEl){ tonightEl.tabIndex=-1; tonightEl.focus({ preventScroll:true }); }
}

function renderTable(){
  // Only reachable with the switch on: with it off, Home draws instead.
  if (!featureOn("gm") || !S.table){ S=homeState(); return renderHome(); }
  closeVitals(); renderDrawer(); closePopover(false);
  readOnlyChar=null;   // the tips' character: set again if this draw is the read-only sheet
  if (!TABLE_SECTIONS.some(s=>s.id===S.tsection)) S.tsection=TABLE_SECTIONS[0].id;
  const t=S.table, main=$("main");
  const made=Date.parse(t.meta.created);
  const failed = staleBannerHtml("table") || (saveFailed ? `<div class="import-issues" role="alert">${issuesHtml([{level:"error", msg:"This browser couldn't save your last change. Export the table now so nothing is lost."}])}</div>` : "");
  packsNow();   // a fresh read of the browser's packs on every full draw
  const threatPage = S.tsection==="threats" && threatPageNow();
  const encPage = S.tsection==="encounters" && encOpenNow();
  const sessPage = S.tsection==="sessions" && sessOpenNow();
  // TM4: how a fight ended is kept only while its page is the one drawn: Back, a tab, Undo and Delete all drop it here.
  if (S.encOver && !(encPage && encPage.id===S.encOver.enc && encPage.status==="ended")) S.encOver=null;
  const seatPage = seatPageNow();
  const seatSheet = seatSheetNow(seatPage);
  if (!seatSheet) S.seatSheet=null;
  const placePage = cityPageNow(), factionPage = placePage ? null : factionPageNow();
  const onPage = (S.tsection==="cast" && castOpenMember()) || threatPage || encPage || sessPage || placePage || factionPage || seatPage;
  // Edit and an open note belong to the record on the page now (Decision 271): any route away leaves the next opening to read.
  const ed=S.editing;
  if (ed){
    const here = ed.kind==="member" ? S.tsection==="cast" && !!onPage && onPage.id===ed.id
      : ed.kind==="place" ? !!placePage && placePage.id===ed.id : ed.kind==="faction" ? !!factionPage && factionPage.id===ed.id
      : ed.kind==="session" ? !!sessPage && sessPage.id===ed.id
      : ed.kind==="thread" ? S.tsection==="sessions" && !sessPage && (t.threads||[]).some(h=>h.id===ed.id)
      : ed.kind==="note" ? S.tsection==="notes" && S.noteOpen===ed.id : false;
    if (!here) S.editing=null;
  }
  if (S.tsection!=="notes") S.noteOpen=null;
  // Help (Decision 278): a pinned panel is open as the browser left it; a flyout shuts at any move to another page.
  if (S.helpOpen===undefined) S.helpOpen = helpPinRoom() && helpPref();
  if (S.helpOpen && !helpPinRoom() && S.helpFrom && S.helpFrom!==helpContext()) S.helpOpen=false;
  const body = S.tsection==="sessions" ? (sessPage ? (closeEndNow(sessPage) ? closeEndHtml(sessPage) : closeSheetNow(sessPage) ? closeSheetHtml(sessPage) : sessionPageHtml(sessPage)) : sessionsTabHtml(t))
    : S.tsection==="players" ? (seatSheet ? readOnlySheetHtml(seatSheet) : seatPage ? seatPageHtml(seatPage) : playersTabHtml(t))
    : S.tsection==="cast" ? (onPage ? castPageHtml(onPage) : castTabHtml(t))
    : S.tsection==="city" ? (placePage ? placePageHtml(placePage) : factionPage ? factionPageHtml(factionPage) : cityTabHtml(t))
    : S.tsection==="threats" ? (threatPage ? threatPage.html : threatsTabHtml(t)) : S.tsection==="encounters" ? encountersTabHtml(t) : S.tsection==="reference" ? referenceTabHtml() : notesTabHtml(t);
  // The guide line sits on a section's list; a page inside a section and a section with nothing in it (its empty state teaches) have none.
  const guide = !onPage && guideOn() && !body.includes("data-sec-empty") ? `<p class="step-note guide-line" data-guide>${helpMd(gmGuide().contexts[S.tsection].intro)}</p>` : "";
  // The name block leads the table's first tab only (S23, GQ66): on a phone it was chrome above every list. Every other tab keeps
  // an h1, unseen, that names the section ("Cast"), so a heading jump lands on where you are and where the table opens has a heading.
  const first = S.tsection===TABLE_SECTIONS[0].id, here = TABLE_SECTIONS.find(x=>x.id===S.tsection);
  const head = onPage ? "" :
    `<h1 class="step-title tbl-title${first ? "" : " sr-only"}">${esc(first ? tableName(t) : here.label)}</h1>
    ${first ? `<p class="step-note">Table${Number.isFinite(made)?` · created ${esc(new Date(made).toLocaleDateString())}`:""}</p>` : ""}${guide}`;
  // A redraw a press causes keeps the keyboard's place (Decision 164).
  keepPlace(main, ()=>{ stripWas=stripRead(main); main.innerHTML = failed + head + body; paintTonight(); bindTable(); placeStrip(main); }, ["[data-cadd-name]", "[data-pyadd-name]", "[data-padd-name]", "[data-fadd-name]", "[data-tnew]", "[data-tsearch]", "[data-pslot]", "[data-enc-new]", "[data-thadd]", "[data-snew]", "[data-jumpfilter]"]);
  syncHelp(); paintHelp();
}
function bindTable(){
  // The page's bar is a sideways row like the sheet's tabs: fades, a kept place and the wheel (Decision 165). An encounter's
  // bar is not: it wraps (U1), so its buttons are never scrolled out of reach. Its turn strip scrolls inside itself (Decision 368),
  // and on a phone End the encounter is at the foot of the page.
  const bar=$("main").querySelector(":scope > .tbl-bar:not(.tn-bar)"); if (bar){
    // A row's place is kept by its key, and S.section is "main" on a table, so each page names its own: the next page's bar opens at the start.
    bar.dataset.row += ":" + [S.tsection, S.castOpen, S.placeOpen, S.factionOpen, S.sessOpen, S.closeOut && S.closeOut.id, S.seatOpen, S.seatSheet, S.threatOpen, S.threatGroup, S.encOpen].filter(x=>typeof x==="string" && x).join(":");
    bindScrollRows(bar);
  }
  const main=$("main");
  main.onclick=main.onchange=main.oninput=main.onsubmit=main.onkeydown=null;   // the Encounters tab delegates; no other tab does
  if (main.querySelector("[data-tnew]")) bindNotes(main);
  else if (S.tsection==="sessions") bindSessions(main);
  else if (S.tsection==="players") bindPlayers(main);
  else if (S.tsection==="cast") bindCast(main);
  else if (S.tsection==="city") bindCity(main);
  else if (S.tsection==="threats") bindThreats(main);
  else if (S.tsection==="encounters") bindEncounters(main);
  else if (S.tsection==="reference") bindReference(main);
  main.querySelectorAll("[data-tprint]").forEach(b=>b.onclick=()=>printTablePage(b));
  main.querySelectorAll("[data-smd]").forEach(b=>b.onclick=()=>copySessionMarkdown(sessOpenNow(), b));
}
function bindNotes(main){
  const titleOf = id => main.querySelector(`[data-ntitle="${id}"]`);
  // Saved on `input`, not `change`: a GM who types and goes Home at once
  // would otherwise lose the last words. No redraw while typing.
  main.querySelectorAll("[data-ntitle]").forEach(el=>el.oninput=()=>{
    tableChange(()=>Engine.editTableNote(S.table, el.dataset.ntitle, { title:el.value }), false); });
  main.querySelectorAll("[data-ntext]").forEach(el=>el.oninput=()=>{
    tableChange(()=>Engine.editTableNote(S.table, el.dataset.ntext, { text:el.value }), false); });
  main.querySelectorAll("[data-nsess]").forEach(el=>el.onchange=()=>{
    tableChange(()=>Engine.editTableNote(S.table, el.dataset.nsess, { session:el.value || null }), false); });
  main.querySelectorAll("[data-ncat]").forEach(el=>el.oninput=()=>{
    tableChange(()=>Engine.editTableNote(S.table, el.dataset.ncat, { category:el.value }), false); });
  // A tag is a press: one entry, its own words (Decision 212). Enter or a comma in the field adds it, so does Add.
  const tagsOf = id => (S.table.notes.find(n=>n.id===id) || { tags:[] }).tags;
  const addTags = id => {
    const inp=main.querySelector(`[data-ntagin="${id}"]`), typed=inp ? inp.value.split(",").map(x=>x.trim()).filter(Boolean) : [];
    if (!typed.length) return;
    tableChange(()=>Engine.editTableNote(S.table, id, { tags:tagsOf(id).concat(typed) }));
    const again=$("main").querySelector(`[data-ntagin="${id}"]`); if (again){ again.value=""; again.focus(); }
  };
  main.querySelectorAll("[data-ntagadd]").forEach(b=>b.onclick=()=>addTags(b.dataset.ntagadd));
  main.querySelectorAll("[data-ntagin]").forEach(el=>el.onkeydown=ev=>{
    if (ev.key==="Enter" || ev.key===","){ ev.preventDefault(); addTags(el.dataset.ntagin); } });
  main.querySelectorAll("[data-ntagrm]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ntagrm, at=Number(b.dataset.ntagi);
    tableChange(()=>Engine.editTableNote(S.table, id, { tags:tagsOf(id).filter((x, i)=>i!==at) }));
    const m=$("main"), next=m.querySelector(`[data-ntagrm="${id}"][data-ntagi="${at}"]`) || m.querySelector(`[data-ntagin="${id}"]`);
    if (next) next.focus();
  });
  // Group by and the tag filter change what is shown, never the table: a note the filter hides shuts.
  const reshow = focusAttr => {
    const v=notesViewNow(), shown=new Set(Engine.noteGroups(S.table.notes, S.table.sessions, v).flatMap(g=>g.notes.map(n=>n.id)));
    if (S.noteOpen && !shown.has(S.noteOpen)){ S.noteOpen=null; S.editing=null; }
    renderTable();
    const el=$("main").querySelector(focusAttr); if (el) el.focus();
  };
  main.querySelectorAll("[data-ngroup]").forEach(b=>b.onclick=()=>{ S.noteGroup=b.dataset.ngroup; reshow(attrSel("data-ngroup", S.noteGroup)); });
  main.querySelectorAll("[data-ntag]").forEach(b=>b.onclick=()=>{
    const tag=b.dataset.ntag, same=S.noteTag && S.noteTag.toLowerCase()===tag.toLowerCase();
    S.noteTag = same ? null : tag; reshow(attrSel("data-ntag", tag));
  });
  // One note open at a time: a press opens that note and shuts the other; pressing the open one shuts it. Focus stays on the row.
  main.querySelectorAll("[data-nopen]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.nopen; S.noteOpen = S.noteOpen===id ? null : id; S.editing=null; renderTable();
    const el=$("main").querySelector(attrSel("data-nopen", id)); if (el) el.focus();
  });
  main.querySelectorAll("[data-edit^='note|']").forEach(b=>bindEdit(main, "note", b.dataset.edit.split("|")[1]));
  main.querySelectorAll("[data-edit-done^='note|']").forEach(b=>bindEdit(main, "note", b.dataset.editDone.split("|")[1]));
  main.querySelector("[data-tnew]").onclick=()=>{
    let id; tableChange(()=>{ id=Engine.addTableNote(S.table, { title:"", text:"" }).id; });
    S.noteOpen=id; S.editing={ kind:"note", id }; S.noteNew=id; S.noteHold=null; renderTable();
    const el=titleOf(id); if (el) el.focus();
  };
  main.querySelectorAll("[data-ndel]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ndel, n=S.table.notes.find(x=>x.id===id);
    // The next note is the next one in its group as the list groups it (under the filter), not the next one stored.
    const shown=Engine.noteGroups(S.table.notes, S.table.sessions, notesViewNow()).flatMap(g=>g.notes.map(x=>x.id)), at=shown.indexOf(id), nextId=at<0 ? null : shown[at + 1];
    askFirst({ title:`Delete "${noteName(n)}"?`, text:UNDO_ASK, yes:"Delete",
      then(){
        S.noteOpen=null; S.editing=null;
        tableChange(()=>Engine.removeTableNote(S.table, id));
        const el=nextId && $("main").querySelector(attrSel("data-nopen", nextId)) || $("main").querySelector("[data-tnew]");
        if (el) el.focus();
      } });
  });
}

// ── Activity (Decision 212) ────────────────────────────────────────────
// ⋮ → Activity: the table's log, newest first, with an Undo for the newest and a guarded Clear.
// A modal like Find's, not a tab. The page behind redraws after each Undo.
const activityTime = iso => {
  const d=new Date(iso); if (!Number.isFinite(d.getTime())) return "";
  const time=d.toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
  return d.toDateString()===new Date().toDateString() ? time : `${d.toLocaleDateString([], { month:"short", day:"numeric" })}, ${time}`;
};
function activityHtml(){
  const log=S.table.audit||[];
  if (!log.length) return `<p class="step-note">Nothing to undo yet. Every change you make to this table shows here.</p>`;
  const newest=log[log.length-1];
  return `<p><button type="button" class="btn primary" data-act-undo>Undo: ${esc(newest.label)}</button></p>
    <ol class="act-list">${log.slice().reverse().map(e=>`<li><span class="act-label">${esc(e.label)}</span> <span class="act-time">${esc(activityTime(e.date))}</span></li>`).join("")}</ol>
    <p class="step-note">${log.length} action${log.length===1 ? "" : "s"} kept; the oldest go after 500.</p>
    <p><button type="button" class="btn danger" data-act-clear>Clear activity</button></p>`;
}
function openActivity({ viaKey }={}){
  openModal({ title:"Activity", returnTo:"[data-menu-toggle]", viaKey, html:`<div data-act>${activityHtml()}</div>`,
    bind(body){
      const draw=()=>{
        body.querySelector("[data-act]").innerHTML=activityHtml();
        const u=body.querySelector("[data-act-undo]"), c=body.querySelector("[data-act-clear]");
        if (u) u.onclick=()=>{
          const log=S.table.audit||[], label=undoTableEntry(S.table, log[log.length-1]);
          if (label===null) return;
          draw(); showTableDone(label);
          takeFocus(body.querySelector("[data-act-undo]") || document.getElementById("modal-title"), true);
        };
        if (c) c.onclick=()=>askFirst({ title:"Clear this table's activity?", text:"You won't be able to undo anything before now.", yes:"Clear activity",
          then(){ tableChange(()=>Engine.clearTableActivity(S.table), false); openActivity(); takeFocus(document.getElementById("modal-title"), true); } });
      };
      draw();
      // Focus: the heading. A press of Enter on an open Activity must not undo anything (S23): Undo is one Tab away.
      takeFocus(document.getElementById("modal-title"), true);
    } });
}

// ── Find and Jot (Decision 208) ────────────────────────────────────────
// Both live in the header, so they work from any page of a table, a running encounter
// included. Find is Engine.tableSearch, computed on every keystroke and stored nowhere;
// S.findQ is the search as typed, S.jotDraft an unsaved jot, and both go with the table.
// The field is never redrawn while typing: the results below it are.
// [kind, the group's label, one hit's kind]: a name match says what it is in the singular (Decision 337).
const FIND_KINDS = [["cast", "Cast", "Cast member"], ["session", "Sessions", "Session"], ["interaction", "Lines", "Line"], ["thread", "Threads", "Thread"], ["note", "Notes", "Note"], ["encounter", "Encounters", "Encounter"], ["place", "Places", "Place"], ["faction", "Factions", "Faction"], ["clock", "Clocks", "Clock"], ["seat", "Players", "Player"]];
const findFieldLabel = f => f.indexOf("journal.")===0 ? (JOURNAL.find(j=>"journal."+j[0]===f) || [0, f])[1] : f;
const findSnipHtml = s => `${esc(s.before)}<mark>${esc(s.hit)}</mark>${esc(s.after)}`;
function findResultsHtml(q){
  if (String(q||"").trim().length < 2) return "";
  const hits=Engine.tableSearch(S.table, q);
  if (!hits.length) return `<p class="step-note">Nothing on the table matches.</p>`;
  // A hit whose title is a name match leads, in a group of its own, each keeping its kind; the kinds then hold the rest (Decision 336).
  const hitHtml = (h, kind) => `<li><button type="button" class="find-hit" data-fkind="${esc(h.kind)}" data-fid="${esc(h.id)}" data-ffield="${esc(h.field)}"><span class="find-title">${esc(h.title)}</span>${kind ? ` <span class="find-kind">${esc(kind)}</span>` : ""}
        <span class="find-field">${esc(findFieldLabel(h.field))}</span> <span class="find-snip">${findSnipHtml(h.snip)}</span></button></li>`;
  const names=hits.filter(h=>h.name), lead = names.length ? `<h3 class="find-h">Name matches <span class="find-n">${names.length}</span></h3><ul class="find-list find-names">${names.map(h=>hitHtml(h, (FIND_KINDS.find(k=>k[0]===h.kind)||[0, 0, h.kind])[2])).join("")}</ul>` : "";
  return lead + FIND_KINDS.map(([kind, label])=>{
    const of=hits.filter(h=>h.kind===kind && !h.name);
    return of.length ? `<h3 class="find-h">${esc(label)} <span class="find-n">${of.length}</span></h3><ul class="find-list">${of.map(h=>hitHtml(h)).join("")}</ul>` : "";
  }).join("");
}
function openFind({ viaKey }={}){
  openModal({ title:"Find on this table", returnTo:"[data-tfind]", viaKey,
    html:`<label class="field"><span>Search</span><input type="search" data-findq value="${esc(S.findQ||"")}" placeholder="Names, places, anything you wrote" autocomplete="off"></label>
      <p class="sr-only" data-findcount role="status" aria-live="polite"></p>
      <div data-findres>${findResultsHtml(S.findQ)}</div>`,
    bind(body){
      const q=body.querySelector("[data-findq]"), res=body.querySelector("[data-findres]");
      const count=body.querySelector("[data-findcount]");
      const redraw=()=>{ res.innerHTML=findResultsHtml(q.value); const n=res.querySelectorAll("[data-fkind]").length;
        count.textContent = q.value.trim().length<2 ? "" : n ? `${n} found` : "Nothing on the table matches."; };
      q.oninput=()=>{ S.findQ=q.value; redraw(); };
      res.onclick=ev=>{ const b=ev.target.closest("[data-fkind]"); if (!b) return; const kind=b.dataset.fkind, id=b.dataset.fid; closeModal(); openFound(kind, id, b.dataset.ffield); };
    } });
}
// A hit opens its record and lands on its title (Decision 164: focus never falls to <body>).
function openFound(kind, id, field){
  S.backFromLine=null; S.placeRoute=null; S.factionRoute=null; S.backCity=null;
  const t=S.table, main=()=>$("main");
  const land=sel=>{ const el=main().querySelector(sel); if (el){ takeFocus(el, true); if (el.scrollIntoView) el.scrollIntoView({ block:"center" }); } return el; };
  S.editing=null;
  const toMember=cid=>{ S.tsection="cast"; S.castOpen=cid; S.castView="cast"; S.backEnc=null; S.backSess=false; S.backClose=false; S.backCity=null; S.castFrom=null; S.intAdd=null; };
  const toSession=sid=>{ S.tsection="sessions"; S.sessOpen=sid; S.coEnd=null; if (S.closeOut) S.closeOut.view=false; };
  scrollPageTop();
  if (kind==="cast"){
    // A hit in the GM note lands on its field, which is under Edit (Decision 271); anything else lands on the dossier's name.
    toMember(id); if (field==="GM note") S.editing={ kind:"member", id };
    update(); (field==="GM note" && land('[data-cf="gmNote"]')) || land("[data-ctitle]");
  }
  else if (kind==="session"){
    // A hit in a journal part lands on the part, and opens the Debrief fold it sits in (Decision 270).
    const part=typeof field==="string" && field.startsWith("journal.") ? field.slice(8) : null;
    if (part) (S.debriefOpen || (S.debriefOpen={}))[id]=true;
    toSession(id); if (part) S.editing={ kind:"session", id };
    update(); (part && land(attrSel("data-sj", part))) || land("h1");
  }
  else if (kind==="seat"){ S.tsection="players"; openSeat(id); land("[data-seath]") || land("h1"); }
  else if (kind==="interaction"){
    const x=(t.interactions||[]).find(i=>i.id===id); if (!x) return;
    const live=(x.cast||[]).find(l=>l && (t.cast||[]).some(n=>n.id===l.id));
    if (x.session && (t.sessions||[]).some(s=>s.id===x.session)){ toSession(x.session); update(); land(attrSel("data-sline", id)) || land("h1"); }
    else if (live){ toMember(live.id); update(); land(attrSel("data-int", id)) || land("[data-ctitle]"); }
    else { S.tsection="cast"; S.castOpen=null; S.castView="crew"; update(); land("h1, h2"); }
  }
  else if (kind==="thread"){ S.tsection="sessions"; S.sessOpen=null; renderTableChrome(); showThread(id); }
  else if (kind==="note") openNote(id);
  else if (kind==="place"){ S.tsection="city"; S.placeOpen=id; S.factionOpen=null; S.cityView="places"; update(); land("[data-ptitle]"); }
  else if (kind==="faction"){ S.tsection="city"; S.factionOpen=id; S.placeOpen=null; S.cityView="factions"; update(); land("[data-ftitle]"); }
  else if (kind==="clock"){
    const c=(t.clocks||[]).find(x=>x && x.id===id), on=c && c.on, owner=on && (on.kind==="faction" || on.kind==="place" || on.kind==="encounter") ? on.id : null;
    if (!owner) return;
    if (on.kind==="encounter"){
      S.tsection="encounters"; S.encOpen=owner; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encDelay=null; S.encPick=false; S.encQ=""; S.encCodex=false; S.encCodexQ="";
      update(); land(attrSel("data-clock", id) + " [data-clockname]") || land("[data-enc-h]") || land("[data-enc-title]") || land("h1");
      return;
    }
    S.tsection="city"; S.cityView=on.kind==="place" ? "places" : "factions";
    S.factionOpen=on.kind==="faction" ? owner : null; S.placeOpen=on.kind==="place" ? owner : null; update();
    land(attrSel("data-clock", id) + " [data-clockname]") || land(attrSel("data-cline", id)) || land(on.kind==="place" ? "[data-ptitle]" : "[data-ftitle]");
  }
  else if (kind==="encounter"){
    S.tsection="encounters"; S.encOpen=id; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encPick=false; S.encQ=""; S.encCodex=false; S.encCodexQ="";
    update(); land("[data-enc-h]") || land("[data-esrc], [data-efinish]:not([disabled]), [data-enext]") || land("[data-enc-title]") || land("h1");
  }
}
// The Notes tab with that note open to read and its row focused (Decision 271).
// A tag filter the note doesn't hold would hide it: clear it, so a note opened (or finished) is a note drawn (Decision 323).
function unhideNote(id){
  const n=(S.table.notes||[]).find(x=>x.id===id);
  if (n && S.noteTag && !(n.tags||[]).some(x=>x.toLowerCase()===S.noteTag.toLowerCase())) S.noteTag=null;
}
function openNote(id){
  unhideNote(id); S.tsection="notes"; S.noteOpen=id; S.editing=null; scrollPageTop(); update();
  const el=$("main").querySelector(attrSel("data-nopen", id)); if (el){ el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block:"center" }); }
}
// Where a jot would go, said before it is saved: the session being played, whatever day it is dated (Decision 270).
function jotWhere(){
  const open=Engine.openSession(S.table);
  return open ? `Goes with ${Engine.sessionTitle(open)}.` : "Goes on the table's notes. No session is open.";
}
function openJot({ viaKey }={}){
  const opener=document.activeElement;
  openModal({ title:"Jot it down", returnTo:"[data-tjot]", viaKey,
    html:`<label class="field"><span>Jot</span><textarea data-jottext rows="5" autofocus placeholder="A name, a debt, a line to keep.">${esc(S.jotDraft||"")}</textarea></label>
      <p class="step-note" data-jotwhy role="alert"></p>
      <p class="step-note">${esc(jotWhere())}</p>`,
    foot:`<button type="button" class="btn primary" data-jotsave>Save</button> <button type="button" class="btn" data-modalclose>Cancel</button>`,
    bind(body, foot){
      const ta=body.querySelector("[data-jottext]"), why=body.querySelector("[data-jotwhy]");
      ta.oninput=()=>{ S.jotDraft=ta.value; why.textContent=""; };
      const save=()=>{
        const text=ta.value;
        // Nothing written, nothing saved: tableChange would stamp the table as changed.
        if (!text.trim()){ why.textContent="Write something first."; ta.focus(); return; }
        let r; tableChange(()=>{ r=Engine.addTableNote(S.table, { text, date:localDay(), jot:true }); }, false);
        if (!r.ok){ why.textContent=r.why; ta.focus(); return; }
        S.jotDraft="";
        const note=S.table.notes.find(n=>n.id===r.id);
        closeModal();
        // The page under the jot stays as it was, unless it is the list the jot lands in.
        if (S.tsection==="notes" || (S.tsection==="sessions" && note && S.sessOpen && S.sessOpen===note.session)) renderTable();
        notice("Jotted.");
        // Where J was pressed, if that is still on the page; else the header's Jot (Decision 164).
        if (viaKey && opener && opener!==document.body && opener.isConnected) return opener.focus({ preventScroll:true });
        const j=document.querySelector("[data-tjot]"); if (j) viaKey ? j.focus({ preventScroll:true }) : j.focus();
      };
      foot.querySelector("[data-jotsave]").onclick=save;
      ta.onkeydown=ev=>{ if (ev.key==="Enter" && (ev.ctrlKey || ev.metaKey)){ ev.preventDefault(); save(); } };
    } });
}

// ── The CRANK Job Generator (Decision 297) ─────────────────────────────
// Five columns of the book's d10 tables, each rolled or picked, and the contract that results saved as a
// thread. The picks live on S.crankJob while the modal is open and nowhere else: closing keeps nothing.
const jobData = () => { const j=D.resources.crank.jobs; return j && Array.isArray(j.columns) ? j : { text:"", columns:[] }; };
function jobRowHtml(c){
  const rows=Array.isArray(c.rows) ? c.rows : [];
  return `<div class="job-row" data-jobrow="${esc(c.id)}">
    <label class="job-col" for="job-${esc(c.id)}">${esc(c.name)}</label>
    <div class="job-pick"><select id="job-${esc(c.id)}" data-jobsel="${esc(c.id)}"><option value="">—</option>${rows.map((r, i)=>
      `<option value="${i+1}">${i+1} · ${esc(r.name)}</option>`).join("")}</select>
      <button type="button" class="btn sm" data-jobroll="${esc(c.id)}" aria-label="Roll ${esc(c.name)}">Roll</button></div>
    <p class="job-text" data-jobtext="${esc(c.id)}"></p></div>`;
}
function openCrankJob({ opened }={}){
  const cols=jobData().columns;
  S.crankJob={};
  const rollAll=()=>{ for (const c of cols) S.crankJob[c.id]=rollD(c.rows.length); };
  rollAll();
  openModal({ title:"A CRANK job", returnTo:"[data-crankjob]",
    html:`<p class="step-note">${esc(jobData().text)}</p><p class="step-note" data-jobtier>${esc(jobData().tierText)}</p>${cols.map(jobRowHtml).join("")}`,
    foot:`<button type="button" class="btn" data-jobrollall>Roll all</button> <button type="button" class="btn primary" data-jobadd>Add as a thread</button> <button type="button" class="btn" data-modalclose>Close</button>`,
    onClose(){ delete S.crankJob; },
    bind(body, foot){
      const add=foot.querySelector("[data-jobadd]");
      const paint=()=>{
        const job=Engine.crankJob(S.crankJob);
        for (const p of job.parts){
          body.querySelector(`[data-jobsel="${p.column}"]`).value=p.roll===null ? "" : String(p.roll);
          body.querySelector(`[data-jobtext="${p.column}"]`).textContent=p.text;
        }
        add.disabled=!job.complete;
      };
      body.querySelectorAll("[data-jobsel]").forEach(el=>el.onchange=()=>{
        const v=parseInt(el.value, 10);
        if (v>=1) S.crankJob[el.dataset.jobsel]=v; else delete S.crankJob[el.dataset.jobsel];
        paint();
      });
      body.querySelectorAll("[data-jobroll]").forEach(b=>b.onclick=()=>{
        const c=cols.find(x=>x.id===b.dataset.jobroll);
        if (c){ S.crankJob[c.id]=rollD(c.rows.length); paint(); }
      });
      foot.querySelector("[data-jobrollall]").onclick=()=>{ rollAll(); paint(); };
      add.onclick=()=>{
        const job=Engine.crankJob(S.crankJob);
        if (!job.complete) return;
        closeModal();
        // One tableChange, so the thread and its notes are one undo.
        let r; tableChange(()=>{
          r=Engine.addThread(S.table, { title:job.title, opened });
          if (r.ok) Engine.editThread(S.table, r.id, { notes:job.notes });
        }, false);
        if (!r.ok){ notice(r.why); return; }
        if (opened){
          (S.threadMore || (S.threadMore={}))[r.id]=true;
          renderTable();
          const el=$("main").querySelector(attrSel("data-thopen", r.id)); if (el) el.focus();
        } else showThread(r.id);
      };
      paint();
    } });
}
// The button beside a thread add, on the Sessions tab and on a session's page (`opened` is that session).
function bindCrankJob(main, opened){
  const b=main.querySelector("[data-crankjob]");
  if (b) b.onclick=()=>openCrankJob({ opened });
}

// ── The Reference (Decision 207) ───────────────────────────────────────
// Everything a GM looks up, on one page that reads the data and the slotted packs on every
// draw and stores nothing. State is on S: S.refQ, the search as typed. The field is never
// redrawn while typing: the panels and the chips below it are. The chips wrap, all in
// view at every width (Decision 209).
const refItemHtml = i => {
  const sep = !i.term || !i.text ? "" : /[.!?]$/.test(i.term) ? " " : " — ";
  return `<li>${i.term ? `<b>${esc(i.term)}</b>` : ""}${sep}${esc(i.text)}${i.more.map(m=>`<span class="ref-more">${esc(m)}</span>`).join("")}</li>`;
};
function refPartHtml(p, panelTitle){
  const label = p.title || panelTitle;
  const table = p.rows.length || p.columns.length ? `<div class="ref-frame" role="region" tabindex="0" aria-label="${esc(label)}"><table class="ref">
      ${p.columns.length ? `<thead><tr>${p.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>` : ""}
      <tbody>${p.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  return `<div class="ref-part">${p.title ? `<h3 class="ref-sub">${esc(p.title)}</h3>` : ""}${p.text ? `<p class="ref-text">${esc(p.text)}</p>` : ""}${table}${
    p.footText ? `<p class="ref-foot">${esc(p.footText)}</p>` : ""}${p.items.length ? `<ul class="ref-items">${p.items.map(refItemHtml).join("")}</ul>` : ""}</div>`;
}
function refPanelsHtml(view){
  if (!view.length)
    return `<p class="step-note">Nothing in the reference matches.</p><p><button class="btn sm" data-refclear>Clear the search</button></p>`;
  return view.map(p=>{
    const none = !p.parts.length;
    const body = !none ? p.parts.map(x=>refPartHtml(x, p.title)).join("")
      : `<p class="step-note">${packsMemo.length>1 ? "The imported packs have no tiers, roles, origins or traits." : packsMemo.length ? "The imported pack has no tiers, roles, origins or traits." : "Import a pack on the Threats tab, and its tiers, roles, origins and traits show here."}</p>`;
    return `<section class="ref-panel"><h2 class="ref-h" id="gr-${esc(p.id)}" tabindex="-1">${esc(p.title)}</h2>${body}</section>`;
  }).join("");
}
const refChipsHtml = view => view.map(p=>`<button class="jump" data-jump="gr-${esc(p.id)}">${esc(p.title)}</button>`).join("");
function referenceTabHtml(){
  const view=Engine.gmReference(packsMemo, { q:S.refQ||"" });
  return `${jumpBarHtml(view.map(p=>({ id:`gr-${p.id}`, label:p.title })), { sticky:true, wrap:true, filter:{ value:S.refQ||"", placeholder:"Search the reference" } })}
    <div data-refpanels>${refPanelsHtml(view)}</div>`;
}
function redrawReference(main){
  const view=Engine.gmReference(packsMemo, { q:S.refQ||"" });
  main.querySelector("[data-refpanels]").innerHTML=refPanelsHtml(view);
  main.querySelector(".jump-row").innerHTML=refChipsHtml(view);
  const n=main.querySelector("[data-jumpcount]"); if (n) n.textContent=(S.refQ||"").trim() ? `${view.length} ${view.length===1 ? "panel" : "panels"}` : "";
  bindReferenceBody(main);
}
function bindReferenceBody(main){
  main.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>jumpTo(b.dataset.jump));
  const clear=main.querySelector("[data-refclear]");
  if (clear) clear.onclick=()=>{ S.refQ=""; const q=main.querySelector("[data-jumpfilter]"); q.value=""; redrawReference(main); q.focus(); };
}
function bindReference(main){
  const q=main.querySelector("[data-jumpfilter]");
  q.oninput=()=>{ S.refQ=q.value; redrawReference(main); showFirstMatch(main, "[data-refpanels] > section"); };
  bindReferenceBody(main);
}

// ── The cast (Decisions 174–176) ───────────────────────────────────────
// State is on S, so it goes with the open table and no further: S.castOpen
// (a member's id, or null for the list), S.castQ and S.castStatus (the filters).
const CAST_STATUS_LABELS = { alive:"Alive", dead:"Dead", missing:"Missing", gone:"Out of the picture" };
const CAST_FILTER_STATUSES = ["inplay","alive","all","dead","missing","gone"];
const castStatusLabel = s => s==="all" ? "All" : s==="inplay" ? "In play" : CAST_STATUS_LABELS[s] || "Alive";
// The affiliation filter names what the cast has: one that has since left it filters nothing.
const castAffNow = () => { const w=String(S.castAff||"").toLowerCase(); return w && Engine.castAffiliations(S.table).find(a=>a.toLowerCase()===w) || ""; };
const castFilterNow = () => ({ q:S.castQ||"", status:S.castStatus||"inplay", affiliation:castAffNow() });
// The eight kinds, read from the crew's side (Decisions 177, 193), in the order they're pressed.
const INTERACTION_KINDS = [["shared","Told them"], ["learned","Learned from them"], ["helped","Helped them"], ["wronged","Wronged them"],
  ["killed","Killed them"], ["owes","Owes them"], ["owed","They owe"], ["fought","Fought them"]];
const splitList = (v, re) => String(v).split(re).map(s=>s.trim()).filter(Boolean);
// The add row's draft: kept while the page is open, so three lines in a scene are three Enters.
const intAdd = () => S.intAdd || (S.crewAdd==="ia" && (S.crewAdd=null), S.intAdd={ kind:null, crew:[], date:localDay(), what:"", where:"" });
// A line's crew is the crew picker (Decision 310): the add row's holds a list until Add, a line's Edit saves at once.
const crewLinePicker = (key, names, save) => ({ key, label:"Crew", list:"crew-names", choices:()=>crewNameChoices(S.table), names, save });
const addCrewPicker = () => crewLinePicker("ia", ()=>intAdd().crew, list=>{ intAdd().crew=list; return true; });
const editCrewPicker = (xid, save) => crewLinePicker(`il|${xid}`, ()=>{ const x=S.table.interactions.find(i=>i && i.id===xid); return x ? x.crew : []; }, save || (()=>false));
// Where (Decision 243): the table's places by title, and none. A line whose place was removed shows its kept name, struck, until it is changed.
function whereSelectHtml(attr, x){
  const places=Engine.placeList(S.table, {}), cur=x && x.place && typeof x.place==="object" ? x.place : null;
  const mine=cur ? cur.id : ((x && x.where) || "");
  const live=places.some(p=>p.id===mine);
  const gone=cur && !live ? `<option value="~gone" selected>${esc(Engine.linkName(S.table, cur).name)} (removed)</option>` : "";
  return `<label class="field"><span>Where</span><select ${attr}>${gone}<option value=""${!live && !gone ? " selected" : ""}>Nowhere in particular</option>${places.map(p=>
    `<option value="${esc(p.id)}"${p.id===mine && live ? " selected" : ""}>${esc(Engine.placeTitle(S.table, p))}</option>`).join("")}</select></label>`;
}
const kindToggleHtml = (attr, current, label, prefix="") => `<div class="form-toggle int-kinds" role="group" aria-label="${esc(label)}">${INTERACTION_KINDS.map(([k,name])=>
  `<button type="button" ${attr}="${esc(prefix+k)}" class="${k===current?"on":""}" aria-pressed="${k===current}">${esc(name)}</button>`).join("")}</div>`;
function castOpenMember(){ return S.castOpen ? S.table.cast.find(n=>n.id===S.castOpen) || null : null; }
const numAttr = v => typeof v==="number" && Number.isFinite(v) ? v : "";
const castSigned = n => n===0 ? "0" : signed(n);   // sheet.js's, with a zero
const hasNumber = b => Engine.blockHasNumber(b);

// A card's figures (Decision 308): the stats with a value, TOL and WILL, then Health, read off Engine.npc and castHealth as the
// read panel's are (readBlockHtml) and never summed again here. A hurt member reads what is left of the total.
function cardFiguresHtml(n){
  if (!hasNumber(n.block)) return "";
  const r=Engine.npc(n.block), bits=[], fig=(id, v)=>`<span class="cast-fig"><span class="cast-stat-id">${esc(id)}</span> <b class="threat-val">${esc(v)}</b></span>`;
  for (const s of D.stats){ const v=r.stats[s.id]; if (v && v.value!==null) bits.push(fig(s.id, v.value)); }
  for (const d of D.derived.filter(x=>x.type==="sumOfModifiers")){ const a=r.authored[d.id]; if (a && a.used!==null) bits.push(fig(d.id, a.used)); }
  const h=n.wounds ? Engine.castHealth(S.table, n.id) : null;
  if (h && h.total!==null) bits.push(`<span class="cast-fig"><span class="cast-stat-id">Health</span> <b class="threat-val">${esc(h.left)}</b> of <b class="threat-val">${esc(h.total)}</b></span>`);
  else if (r.health) bits.push(`<span class="cast-fig"><span class="cast-stat-id">Health</span> <b class="threat-val">${esc(r.health.total)}</b></span>`);
  return bits.length ? `<p class="cast-figs">${bits.join(" · ")}</p>` : "";
}
function castCardHtml(n){
  const id=esc(n.id);
  const bits=[ n.affiliations.length ? n.affiliations.join(" / ") : "", n.origin, n.npcRoles.length ? n.npcRoles.join(" / ") : "", n.enemyRole ? `Enemy: ${n.enemyRole}` : "",
    n.tier!==null ? `Tier ${n.tier}` : "", n.status!=="alive" ? castStatusLabel(n.status) : ""
  ].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card cast-card" data-ccard="${id}" data-status="${esc(n.status)}">
    <button class="cast-open" data-copen="${id}">${esc(n.name.trim() || "Unnamed")}</button>
    ${n.flavor ? `<div class="cast-line">${esc(n.flavor)}</div>` : ""}
    ${bits ? `<div class="roster-meta cast-meta">${bits}</div>` : ""}${cardFiguresHtml(n)}</li>`;
}
function castListHtml(t){
  if (S.castView==="crew") return crewViewHtml(t);
  if (!t.cast.length) return emptyHtml("cast", true);
  const list=Engine.castFilter(t, castFilterNow());
  if (!list.length) return `<p class="step-note">No one matches.</p><p><button class="btn sm" data-cclear>Clear the filter</button></p>`;
  return `<ul class="roster-list">${list.map(castCardHtml).join("")}</ul>`;
}
// A line as the engine's sentence (Decision 241). The engine builds the parts; this only joins them.
// o.where is the prefix of a name's data-cwhere (Back lands on it), o.own a member shown as plain text
// on their own page, o.ownPlace a place shown as plain text on its own page (Decision 243), and o.plain drops every button (the open line's live sentence, the wrap-up's preview).
const goneHtml = name => `<s>${esc(name)}</s><span class="vh">, removed</span>`;
function sentenceHtml(t, x, o={}){
  let ci=0;
  return Engine.interactionSentence(t, x).parts.map(p=>{
    if (p.kind==="text") return esc(p.text);
    if (p.kind==="day") return `<span class="int-date">${esc(dayText(p.date))}</span>`;
    if (p.kind==="cast"){
      const i=ci++;
      if (o.plain) return esc(p.name);
      if (p.gone) return goneHtml(p.name);
      if (p.id===o.own) return esc(p.name);
      return `<button class="cast-open int-who" data-copen="${esc(p.id)}"${o.where ? ` data-cwhere="${esc(o.where+"|"+i)}"` : ""}>${esc(p.name)}</button>`;
    }
    if (o.plain) return esc(p.name);
    if (p.kind==="place")
      return p.gone ? goneHtml(p.name) : p.id===o.ownPlace ? esc(p.name)
        : `<button class="cast-open int-who int-place" data-popenline="${esc(x.id)}|${esc(p.id)}${o.where ? "|"+esc(o.where) : ""}">${esc(p.name)}</button>`;
    return p.gone ? goneHtml(p.name)
      : `<button class="cast-open int-who int-fight" data-eopenline="${esc(x.id)}|${esc(p.id)}${o.where ? "|"+esc(o.where) : ""}">${esc(p.name)}</button>`;
  }).join("");
}
// Who knows what (Decision 179): the same records, by crew name.
function crewViewHtml(t){
  const groups=Engine.crewView(t, { q:S.castQ||"" });
  if (!groups.length) return S.castQ && String(S.castQ).trim() ? `<p class="step-note">No one matches.</p>` : `<p class="step-note">Nothing between the crew and anyone yet.</p>`;
  return groups.map(g=>`<section class="crew-group"><h2 class="cast-h rec-name crew-name">${esc(g.name || "No one named")}</h2><ul class="int-list">${g.interactions.map(x=>{
    return `<li class="int-line">${sentenceHtml(t, x, { where:`${g.name.trim().toLowerCase()}|${x.id}` })}</li>`; }).join("")}</ul></section>`).join("");
}
// A day as the GM's locale shows it. Built from its parts, so it is the day it says in any zone.
function dayText(day){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(day||""); if (!m) return "";
  return new Date(+m[1], +m[2]-1, +m[3]).toLocaleDateString();
}
function castTabHtml(t){
  const f=castFilterNow(), crew=S.castView==="crew", affs=Engine.castAffiliations(t);
  const view=[["cast","The cast"],["crew","Who knows what"]];
  return `<div class="form-toggle cast-view" role="group" aria-label="View">${view.map(([k,name])=>
      `<button type="button" data-cview="${k}" class="${(k==="crew")===crew?"on":""}" aria-pressed="${(k==="crew")===crew}">${esc(name)}</button>`).join("")}</div>
    <div class="cast-filters">
      <label class="field"><span>Search</span><input type="search" data-csearch placeholder="${crew?"Search who knows what":"Search the cast"}" autocomplete="off" value="${esc(f.q)}"></label>
      ${crew ? "" : `<label class="field"><span>Show</span><select data-cstatus>${CAST_FILTER_STATUSES.map(s=>`<option value="${s}"${s===f.status?" selected":""}>${esc(castStatusLabel(s))}</option>`).join("")}</select></label>
      <label class="field"><span>Affiliation</span><select data-caff><option value="">Any</option>${affs.map(a=>`<option value="${esc(a)}"${a===f.affiliation?" selected":""}>${esc(a)}</option>`).join("")}</select></label>`}
    </div>
    <div data-castlist>${castListHtml(t)}</div>
    ${crew ? "" : `<div class="cast-add">
      <label class="field"><span>Name</span><input type="text" data-cadd-name placeholder="Who did they meet?" autocomplete="off"></label>
      <label class="field"><span>Who they are</span><input type="text" data-cadd-line placeholder="One line: who they are" autocomplete="off"></label>
      <button class="btn primary" data-cadd>Add</button></div>`}`;
}

// ── A member's page ──
const castText = (n, key, label, ph, area) => `<label class="field"><span>${esc(label)}</span>${area
  ? `<textarea data-cf="${key}" placeholder="${esc(ph||"")}">${esc(n[key])}</textarea>`
  : `<input type="text" data-cf="${key}" value="${esc(n[key])}" placeholder="${esc(ph||"")}" autocomplete="off">`}</label>`;
const PACK_KINDS = [["universal","Universal"], ["origin","Origin"], ["signature","Signature"]];
const packKindLabel = k => (PACK_KINDS.find(x=>x[0]===k) || [])[1] || "";
const foldName = v => String(v||"").trim().toLowerCase();
function castStatBlockHtml(n){
  const packs=packsMemo.length, hasTraits=packs && Engine.packTraits(packsMemo, {}).length>0;
  const b=n.block || {}, st=b.stats||{}, au=b.authored||{};
  const num = (attr, v, label) => `<input type="number" step="1" inputmode="numeric" ${attr} value="${numAttr(v)}" aria-label="${esc(label)}">`;
  const stats = D.stats.map(s=>`<div class="cast-stat"><span class="cast-stat-id">${esc(s.id)}</span>${num(`data-cstat="${esc(s.id)}"`, st[s.id], s.name||s.id)}<span class="cast-fig" data-cbonus="${esc(s.id)}"></span>${packs ? `<span class="cast-fig cast-mod" data-cmod="${esc(s.id)}"></span>` : ""}</div>`).join("");
  const authored = D.derived.filter(d=>d.type==="sumOfModifiers").map(d=>`<div class="cast-stat"><span class="cast-stat-id">${esc(d.id)}</span>${num(`data-cauth="${esc(d.id)}"`, au[d.id], d.name||d.id)}<span class="cast-fig" data-cformula="${esc(d.id)}"></span></div>`).join("");
  const authoredErrs = D.derived.filter(d=>d.type==="sumOfModifiers").map(d=>`<p class="enc-err" data-cauth-err="${esc(d.id)}" hidden></p>`).join("");
  const skills = (b.skills||[]).map((k,i)=>`<div class="cast-row" data-cskill="${i}">
      <input type="text" data-cskname="${i}" value="${esc(k.name)}" placeholder="Skill" aria-label="Skill name" autocomplete="off">
      <input type="number" step="1" inputmode="numeric" data-csktotal="${i}" value="${numAttr(k.total)}" aria-label="Total" class="cast-total">
      <button class="btn sm danger" data-cskdel="${i}" aria-label="Remove skill">Remove</button></div>`).join("");
  const lines = (key, label) => `<div class="cast-lines"><span class="cast-sub">${esc(label)}</span>${(b[key]||[]).map((l,i)=>`<div class="cast-row" data-cline="${key}|${i}">
      <input type="text" data-clinev="${key}|${i}" value="${esc(l)}" aria-label="${esc(label)} line" autocomplete="off">
      <button class="btn sm danger" data-clinedel="${key}|${i}" aria-label="Remove line">Remove</button></div>`).join("")}
      <button class="btn sm" data-clineadd="${key}">Add a line</button></div>`;
  const traits = (b.traits||[]).map((k,i)=>`<div class="cast-trait" data-ctrait="${i}">
      <input type="text" data-ctname="${i}" value="${esc(k.name)}" placeholder="Trait" aria-label="Trait name" autocomplete="off">
      <textarea data-cttext="${i}" aria-label="Trait text" placeholder="What it does.">${esc(k.text)}</textarea>
      <button class="btn sm danger" data-ctdel="${i}">Remove</button></div>`).join("");
  return `<h2 class="cast-h sec-h" id="cast-block" tabindex="-1">Stat block</h2>
    <p class="cast-health" data-chealth-row hidden>Health <b data-chealth></b></p>
    ${packs ? `<p class="cast-guide" data-cmodnote hidden></p><p class="cast-guide" data-cstatguide hidden></p>` : ""}
    <div class="cast-stats">${stats}${authored}</div>${authoredErrs}
    <div class="cast-lines"><span class="cast-sub">Skills</span>${skills}<button class="btn sm" data-cskadd>Add a skill</button></div>
    ${lines("armor","Armor")}${lines("gear","Gear")}
    <div class="cast-lines"><span class="cast-sub">Traits</span>${packs ? `<p class="cast-guide" data-ctcount hidden></p><p class="cast-guide" data-ctguide hidden></p>` : ""}${traits}
      <button class="btn sm" data-ctadd>Add a trait</button>${hasTraits ? ` <button class="btn sm" data-ctpick>Add from a pack</button>` : ""}</div>`;
}
// What passed between this member and the crew (Decisions 177–179, 241): each line reads as its sentence;
// Edit opens one at a time (S.intEdit), with its fields in the add row's order.
const intEditId = n => { if (S.intEditOf!==n.id) S.intEdit=null; return S.intEdit; };
const sentTag = x => { const sess=sessionById(x.session); return sess ? `<span class="int-session">${esc(Engine.sessionTitle(sess))}</span>` : ""; };
function interactionRowHtml(x, n){
  const id=esc(x.id), tag=sentTag(x);
  if (intEditId(n)!==x.id)
    return `<li class="int-line" data-int="${id}"><span class="int-sentence">${sentenceHtml(S.table, x, { own:n.id })}</span> ${tag}
      <button type="button" class="btn sm int-edit" data-iedit="${id}" aria-label="Edit this line">Edit</button></li>`;
  return `<li class="int-row" data-int="${id}">
    <p class="int-sentence" data-isent="${id}">${sentenceHtml(S.table, x, { plain:true })} ${tag}</p>
    <div class="int-fields">${crewPickHtml(editCrewPicker(x.id))}</div>
    ${kindToggleHtml("data-ikind", x.kind, "What kind", x.id+"|")}
    <div class="int-fields">
      <label class="field"><span>What</span><textarea rows="2" data-itext="${id}" placeholder="What passed between them">${esc(x.text)}</textarea></label>
      <label class="field"><span>When</span><input type="date" data-idate="${id}" value="${esc(x.date||"")}"></label>
      ${whereSelectHtml(`data-iwhere="${id}"`, x)}</div>
    <p class="int-actions"><button type="button" class="btn sm danger" data-idel="${id}">Delete</button>
      <button type="button" class="btn sm primary" data-idone="${id}">Done</button></p></li>`;
}
// The add row. In a member's read view it is folded behind Add a line, below their lines (Decision 300); Edit keeps it open above them.
function castInteractionsHtml(n, folded){
  const a=intAdd(), rows=Engine.interactionsFor(S.table, n.id);
  const row=`<div class="int-add">
      <div class="int-fields">${crewPickHtml(addCrewPicker())}</div>
      ${kindToggleHtml("data-iakind", a.kind, "What kind")}
      <div class="int-fields">
        <label class="field"><span>What</span><input type="text" data-iwhat value="${esc(a.what||"")}" placeholder="What passed between them" autocomplete="off"></label>
        <label class="field"><span>When</span><input type="date" data-iadate value="${esc(a.date||"")}"></label>
        ${whereSelectHtml("data-iawhere", { where:a.where })}
        <button class="btn primary" data-iadd>Add</button>${folded ? `<button type="button" class="btn" data-iacancel>Cancel</button>` : ""}</div></div>`;
  const list=`<ul class="int-list" data-intlist>${rows.map(x=>interactionRowHtml(x, n)).join("")}</ul>`;
  if (!folded) return `<h2 class="cast-h sec-h">Between them and the crew</h2>${row}${list}`;
  return `<h2 class="cast-h sec-h">Between them and the crew</h2>${list}${a.open ? row : `<p><button type="button" class="btn sm" data-iaopen>Add a line</button></p>`}`;
}
// The pack's names for the fields the GM types (Decision 184): a list to pick from, and the roles as toggles.
function castRolesHtml(n){
  const roles=Engine.packChoices(packsMemo).npcRoles;
  return roles.length ? `<div class="form-toggle cast-roles" role="group" aria-label="Roles in the pack">${roles.map(r=>
    `<button type="button" data-crole="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join("")}</div>` : "";
}
const datalistHtml = (id, names) => names.length ? `<datalist id="${id}">${names.map(x=>`<option value="${esc(x)}"></option>`).join("")}</datalist>` : "";
// Origin and Enemy role (Decision 309): the packs' names as buttons under the field, one pick each. The field keeps any name; the pressed one is the one it holds.
const castPickHtml = (key, names, label) => names.length ? `<div class="form-toggle cast-roles" role="group" aria-label="${esc(label)}">${names.map(r=>
  `<button type="button" data-cpick="${key}" data-cname="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join("")}</div>` : "";
// A member opens to read (Decision 271); Edit is today's form.
function castPageHtml(n){
  return editingNow("member", n.id) ? castFormHtml(n) : castReadHtml(n);
}
// Scroll a heading to just under the pinned header and the table's sticky bar, without moving focus (Q7: from an encounter row's name,
// the member's page opens with its stat block in view). `jumpTo` counts the header alone, which left the heading behind the bar.
function jumpUnderBar(id){
  const el=document.getElementById(id); if (!el) return;
  const hdr=document.querySelector("header.top"), bar=document.querySelector("#main > .tbl-bar");
  const stuck=bar && getComputedStyle(bar).position==="sticky";
  const off=(hdr ? hdr.getBoundingClientRect().bottom : 0) + (stuck ? bar.offsetHeight : 0) + 8;
  const calm=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try{ pageScrollTo(el.getBoundingClientRect().top + pageScrollTop() - off, calm); }catch(e){}
}
const castBarHtml = (n, editing) => {
  const back=encBackTitle() || (S.backClose && S.closeOut ? "the close-out" : S.backSess ? (sessOpenNow() ? Engine.sessionTitle(sessOpenNow()) : "sessions") : cityBackTitle());
  return `<div class="tbl-bar scroll-row" data-row="tblbar">${editing ? doneBtnHtml("member", n.id, n.name.trim() || "Unnamed")
    : `<button class="btn sm" data-cback>${back ? `Back to ${esc(back)}` : "Back to the cast"}</button>`}${encAddBtnHtml("data-cenc", "")}</div>`;
};
// Who they are, what they want, their line, their clocks, then the rest. A field with nothing in it is not drawn.
function castClocksHtml(n){
  const rows=[];
  for (const f of Engine.factionsKeyFor(S.table, n.id)){
    const owner={ kind:"faction", id:f.id, name:Engine.factionTitle(S.table, f) };
    for (const c of Engine.clocksOn(S.table, { kind:"faction", id:f.id })) rows.push(clockLineHtml(c, { owner }));
  }
  return rows.length ? `<h2 class="cast-h sec-h">Clocks</h2><ul class="int-list clock-lines">${rows.join("")}</ul>` : "";
}
// A member's wounds and how the GM heals them (Decision 294). Drawn only when they are hurt.
function castWoundsHtml(n){
  const w=n.wounds; if (!w) return "";
  const h=Engine.castHealth(S.table, n.id);
  const e=Engine.runningEncounter(S.table), inFight=!!e && (Array.isArray(e.rows) ? e.rows : []).some(r=>r && r.kind==="cast" && r.cast && r.cast.id===n.id);
  const hurt = h && h.total!==null ? `Hurt: ${h.left} of ${h.total} HP left` : `Hurt: ${w.damage} damage`;
  const massive = w.massive ? `, ${w.massive} level${w.massive===1 ? "" : "s"} gone to Massive` : "";
  // In a running fight the row has the numbers and the wrap-up writes them back, so the heal is the row's own (Decision 294).
  const controls = inFight
    ? `<p class="step-note" data-cwounds-fight>In a fight now. Heal them on their row in <button type="button" class="cast-open" data-cwounds-enc="${esc(e.id)}">${esc(Engine.encounterTitle(e))}</button>.</p>`
    : `<div class="cast-heal">${w.damage>0 ? `<label class="field"><span>Heal</span><input type="number" step="1" min="1" inputmode="numeric" data-cheal autocomplete="off"></label>
      <button type="button" class="btn sm" data-cheal-go>Heal</button>` : ""}<button type="button" class="btn sm" data-cheal-all>Heal all</button></div>
    <p class="enc-err" data-cheal-err hidden></p>`;
  return `<div class="cast-wounds" data-cwounds><h2 class="cast-h sec-h">Wounds</h2>
    <p class="cast-health" data-cwounds-text>${esc(hurt + massive)}</p>
    ${controls}</div>`;
}
function castReadHtml(n){
  const name=n.name.trim() || "Unnamed", b=n.block, panel=b ? readBlockHtml(b) : "";
  const keyTo=castKeyToHtml(n), clocks=castClocksHtml(n);
  const codex=[n.origin, n.npcRoles.length ? n.npcRoles.join(" / ") : "", n.enemyRole ? `Enemy: ${n.enemyRole}` : "", n.tier!==null ? `Tier ${n.tier}` : ""].filter(x=>String(x).trim()).map(esc).join(" · ");
  const quiet = ![n.flavor, n.motivation, n.ifPushed, n.line, n.resources, n.description, n.gmNote, codex].some(x=>String(x||"").trim()) && !n.ally && !n.affiliations.length && !clocks && !keyTo && !panel;
  const aff=n.affiliations.length ? `<h2 class="ref-sub dos-l">Affiliations</h2><p class="dos-p">${n.affiliations.map(esc).join(" / ")}</p>` : "";
  return `${castBarHtml(n, false)}
    <div class="cast-layout${panel ? " read" : " solo"}"><div class="cast-col">
    ${recHeadHtml(`<h1 class="step-title tbl-title cast-title" data-ctitle tabindex="-1">${esc(name)}</h1>`, "member", n.id, name, printBtnHtml(name))}
    ${n.status!=="alive" ? `<p class="dos-tags"><span class="tag plain">${esc(castStatusLabel(n.status))}</span></p>` : ""}
    ${castFromHtml(n)}
    ${String(n.flavor||"").trim() ? `<p class="dos-sum">${esc(n.flavor)}</p>` : ""}
    ${quiet ? `<p class="step-note">Nothing on file yet. Edit to add who they are and what they want.</p>` : ""}
    ${proseHtml("What they want", n.motivation)}${proseHtml("If pushed", n.ifPushed)}
    ${String(n.line||"").trim() ? `<h2 class="ref-sub dos-l">Their line</h2><blockquote class="dos-quote">${esc(n.line)}</blockquote>` : ""}
    ${clocks}
    ${castWoundsHtml(n)}
    </div>${panel ? `<div class="cast-panel">${panel}</div><div class="cast-col cast-rest">` : `<div class="cast-col cast-rest">`}
    ${proseHtml("What they've got", n.resources)}${proseHtml("Description", n.description)}
    ${codex ? `<p class="dos-meta">${codex}</p>` : ""}
    ${n.ally ? `<p class="dos-tags"><span class="tag plain">Fights with the crew</span></p>` : ""}
    ${aff}${keyTo}
    ${castInteractionsHtml(n, true)}
    ${proseHtml("GM note", n.gmNote)}
    </div></div>`;
}
function castFormHtml(n){
  const c=Engine.packChoices(packsMemo), packs=packsMemo.length;
  return `${castBarHtml(n, true)}
    <div class="cast-layout"><div class="cast-col">
    <h1 class="step-title tbl-title cast-title" data-ctitle>${esc(n.name.trim() || "Unnamed")}</h1>
    <label class="field cast-status"><span>Status</span><select data-cf="status">${["alive","dead","missing","gone"].map(s=>`<option value="${s}"${s===n.status?" selected":""}>${esc(castStatusLabel(s))}</option>`).join("")}</select></label>
    ${castFromHtml(n)}
    ${castText(n,"name","Name","Who did they meet?")}
    ${castText(n,"flavor","Who they are","One line: who they are")}
    ${castText(n,"description","Description","What you'd see.",true)}
    <div class="cast-codex">
      <div>${castText(n,"origin","Origin")}${castPickHtml("origin", c.origins, "Origins in the pack")}</div>
      <div><label class="field"><span>NPC roles</span><input type="text" data-cf="npcRoles" value="${esc(n.npcRoles.join(" / "))}" placeholder="Separate with / or ," autocomplete="off"></label>${castRolesHtml(n)}</div>
      <div>${castText(n,"enemyRole","Enemy role")}${castPickHtml("enemyRole", c.enemyRoles, "Enemy roles in the pack")}</div>
      <div><label class="field"><span>Tier</span><input type="number" step="1" min="1" inputmode="numeric" data-cf="tier" value="${numAttr(n.tier)}"></label>${packs ? `<p class="cast-guide" data-ctier hidden></p>` : ""}</div>
      <div class="field cast-ally"><span>In a fight</span><div class="form-toggle" role="group" aria-label="In a fight"><button type="button" data-cally class="${n.ally?"on":""}" aria-pressed="${n.ally}">Fights with the crew</button></div></div>
    </div>
    ${castText(n,"motivation","What they want","",true)}
    ${castText(n,"resources","What they've got","",true)}
    ${castText(n,"line","Their line","Where they stop.",true)}
    ${castText(n,"ifPushed","If pushed","What happens when they are.",true)}
    ${castText(n,"gmNote","GM note","Yours alone.",true)}
    <label class="field"><span>Affiliations</span><input type="text" data-cf="affiliations" value="${esc(n.affiliations.join(" / "))}" placeholder="Who they answer to" autocomplete="off"></label>
    ${castKeyToHtml(n)}
    ${castInteractionsHtml(n)}
    </div><div class="cast-panel">${castStatBlockHtml(n)}</div></div>
    <p class="cast-delete"><button class="btn danger" data-cdel>Delete</button></p>`;
}

// ── Binding ──
function bindCast(main){
  const m=castOpenMember();
  if (m) bindCastPage(main, m); else bindCastList(main);
  if (m) bindEdit(main, "member", m.id);
}
function redrawCastList(){
  const box=$("main").querySelector("[data-castlist]"); if (!box) return;
  box.innerHTML=castListHtml(S.table);
  bindCastCards($("main"));
}
// A fight's name in a sentence opens that encounter and remembers where it was pressed, so Back returns
// there, on the link (Decision 241). The route is cleared when the GM leaves the encounter any other way.
function bindFightLinks(main){
  bindPlaceLinks(main);
  main.querySelectorAll("[data-eopenline]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    const [line, enc]=b.dataset.eopenline.split("|"), key=b.dataset.eopenline;
    if (!encList().some(e=>e.id===enc)) return;
    S.backFromLine={ line, enc, key, tsection:S.tsection, castOpen:S.castOpen, castView:S.castView, castFrom:S.castFrom, backEnc:S.backEnc, backSess:S.backSess,
      backClose:S.backClose, backCity:S.backCity, placeOpen:S.placeOpen, placeRoute:S.placeRoute, sessOpen:S.sessOpen, castQ:S.castQ, closeView:S.closeOut ? S.closeOut.view : false };
    S.intEdit=null; S.tsection="encounters"; S.encOpen=enc; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encPick=false; S.encQ=""; S.encCodex=false; S.encCodexQ="";
    scrollPageTop(); update();
    const h=$("main").querySelector("[data-enc-h]"); if (h) takeFocus(h, true);
  });
}
// Where the fight's Back goes, if the GM came from a line: the page as it was.
function backFromLineNow(){
  const r=S.backFromLine;
  return r && r.enc===S.encOpen ? r : null;
}
function backFromLineTitle(){ return routeTitle(backFromLineNow()); }
// The page a saved route returns to, in words (Decisions 241, 243).
function routeTitle(r){
  if (!r) return "";
  if (r.tsection==="city" && r.placeOpen){ const p=placeRecords().find(x=>x.id===r.placeOpen); return p ? Engine.placeTitle(S.table, p) : "the crew's places"; }
  if (r.tsection==="sessions" && r.sessOpen){ const s=(S.table.sessions||[]).find(x=>x.id===r.sessOpen); return s ? Engine.sessionTitle(s) : "sessions"; }
  if (r.castOpen){ const n=S.table.cast.find(x=>x.id===r.castOpen); return n ? (n.name.trim() || "Unnamed") : "the cast"; }
  return "Who knows what";
}
function bindCastCards(main){
  bindFightLinks(main);
  // A member opened from Who knows what remembers which name it was, so Back lands on it.
  const open = (id, from) => { S.castOpen=id; S.backEnc=null; S.backSess=false; S.backClose=false; S.backCity=null; S.castFrom=from||null; S.intAdd=null; scrollPageTop(); update(); const el=$("main").querySelector("[data-cback]"); if (el) el.focus(); };
  main.querySelectorAll("[data-copen]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    open(b.dataset.copen, b.dataset.cwhere ? attrSel("data-cwhere", b.dataset.cwhere) : null); });
  main.querySelectorAll("[data-ccard]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) open(li.dataset.ccard); });
  const clear=main.querySelector("[data-cclear]");
  if (clear) clear.onclick=()=>{ S.castQ=""; S.castStatus="all"; S.castAff="";
    const q=main.querySelector("[data-csearch]"), s=main.querySelector("[data-cstatus]"), a=main.querySelector("[data-caff]");
    if (q) q.value=""; if (s) s.value="all"; if (a) a.value=""; redrawCastList(); if (q) q.focus(); };
}
function bindCastList(main){
  const nameEl=main.querySelector("[data-cadd-name]"), lineEl=main.querySelector("[data-cadd-line]");
  const add=()=>{
    const name=nameEl.value; if (!name.trim()) return;
    let id; tableChange(()=>{ id=Engine.addCastMember(S.table, { name, line:lineEl.value }).id; });
    // A new member the filters would hide is shown anyway: clear them.
    if (!Engine.castFilter(S.table, castFilterNow()).some(n=>n.id===id)){ S.castQ=""; S.castStatus="inplay"; S.castAff=""; renderTable(); }
    const el=$("main").querySelector("[data-cadd-name]"); if (el) el.focus();
  };
  if (nameEl){
    main.querySelector("[data-cadd]").onclick=add;
    for (const el of [nameEl, lineEl]) el.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  }
  main.querySelector("[data-csearch]").oninput=ev=>{ S.castQ=ev.target.value; redrawCastList(); };
  const st=main.querySelector("[data-cstatus]"), af=main.querySelector("[data-caff]");
  if (st) st.onchange=()=>{ S.castStatus=st.value; redrawCastList(); };
  if (af) af.onchange=()=>{ S.castAff=af.value; redrawCastList(); };
  main.querySelectorAll("[data-cview]").forEach(b=>b.onclick=()=>{
    S.castView=b.dataset.cview; renderTable();
    const el=$("main").querySelector(`[data-cview="${S.castView}"]`); if (el) el.focus(); });
  bindCastCards(main);
}
// The figures beside the fields: worked out from the block, never stored.
// What sits beside an NPC's TOL or WILL (Decision 293): the formula, an override of it, or a floor that held.
function authoredNote(a){
  if (!a || a.formula===null) return "";
  if (a.below) return a.value===null ? "" : `printed ${a.value}`;
  if (a.override) return `override · formula ${a.formula}`;
  return `formula ${a.formula}`;
}
function castFigures(main, n){
  const r=Engine.npc(n.block);
  main.querySelectorAll("[data-cbonus]").forEach(el=>{ const s=r.stats[el.dataset.cbonus]; el.textContent = s && s.mod!==null ? castSigned(s.mod) : ""; });
  main.querySelectorAll("[data-cformula]").forEach(el=>{ const a=r.authored[el.dataset.cformula]; el.textContent = a && a.formula!==null && !a.below ? authoredNote(a) : ""; });
  main.querySelectorAll("[data-cauth]").forEach(el=>{ const a=r.authored[el.dataset.cauth]; el.placeholder = a && a.formula!==null ? String(a.formula) : ""; });
  main.querySelectorAll("[data-cauth-err]").forEach(el=>{ const a=r.authored[el.dataset.cauthErr]; el.hidden = !(a && a.below); if (a && a.below) el.setAttribute("role", "alert"); else el.removeAttribute("role"); el.textContent = a && a.below ? `${el.dataset.cauthErr} can't be below ${a.formula}, its formula.` : ""; });
  const row=main.querySelector("[data-chealth-row]");
  if (row){
    row.hidden = !r.health;
    if (r.health) main.querySelector("[data-chealth]").textContent = `${r.health.total} (${r.health.levels} Health Level${r.health.levels===1?"":"s"})`;
  }
}
// What the slotted packs say about what's typed, beside it (Decision 184). Rewritten in place like
// castFigures, on every input: never a redraw, so the caret stays. Nothing here is stored, and
// nothing is a warning: the tier's words are the book's, and the GM overrides them as the story needs.
function castGuide(main, n){
  if (!packsMemo.length) return;
  const m=Engine.castPackMatch(packsMemo, n), set=(sel, html)=>{ const el=main.querySelector(sel); if (el){ el.innerHTML=html; el.hidden=!html; } };
  const mods=m.origin ? m.origin.rec.modifiers || {} : {}, who=m.origin ? m.origin.rec.name.trim() || "Origin" : "";
  main.querySelectorAll("[data-cmod]").forEach(el=>{ const v=mods[el.dataset.cmod]; el.textContent = v ? `${who} ${castSigned(v)}` : ""; });
  const have=new Set((Array.isArray(n.npcRoles) ? n.npcRoles : []).map(foldName));
  main.querySelectorAll("[data-crole]").forEach(b=>{ const on=have.has(foldName(b.dataset.crole)); b.setAttribute("aria-pressed", String(on)); b.classList.toggle("on", on); });
  main.querySelectorAll("[data-cpick]").forEach(b=>{ const on=foldName(n[b.dataset.cpick])===foldName(b.dataset.cname); b.setAttribute("aria-pressed", String(on)); b.classList.toggle("on", on); });
  const t=m.tier, tn=t ? t.rec.id : null, guide=(key)=>t && String(t.rec[key]||"").trim() ? `Tier ${tn}: ${esc(t.rec[key])}` : "";
  const e=m.enemyRole, usual=e && e.rec.tier!==null && e.rec.tier!==n.tier ? e.rec.name.trim() || "Enemy role" : "";
  set("[data-ctier]", [ t && packChipHtml(t.pack, "tiers", t.rec, t.rec.name.trim() || `Tier ${tn}`),
    usual && `${/^[aeiou]/i.test(usual) ? "An" : "A"} ${esc(usual)} is usually Tier ${e.rec.tier}` ].filter(Boolean).join(" · "));
  // A Use copy's numbers are the book's, which already include its origin: say so while the origin is still its entry's.
  const from=n.from, src=from && from.kind==="entry" ? Engine.packEntry(packsMemo, from.pack, from.id) : null;
  const same=src && m.origin && src.origin && m.origin.pack.meta.id===from.pack && m.origin.rec.id===src.origin.id && Object.keys(mods).length>0;
  set("[data-cmodnote]", same ? `The book's stats for ${esc(src.entry.name.trim() || String(from.name||"").trim() || "Unnamed")} already include ${esc(who)}'s modifiers.` : "");
  set("[data-cstatguide]", guide("statGuide"));
  set("[data-ctguide]", guide("traitGuide"));
  const c=m.counts, bits=PACK_KINDS.map(([k,name])=>c[k] ? `${c[k]} ${name}` : "").concat(c.written ? `${c.written} written` : "").filter(Boolean);
  set("[data-ctcount]", c.total ? `${c.total} trait${c.total===1 ? "" : "s"}: ${bits.join(" · ")}` : "");
}
// The glossary picker: every slotted pack's traits, by search, kind and origin (Decision 185).
// Its filters sit on S for as long as the table is open. `add` gets the chosen trait.
function traitFilterNow(){
  const origins=Engine.packChoices(packsMemo).traitOrigins, w=foldName(S.traitOrigin);
  return { q:S.traitQ||"", kind:PACK_KINDS.some(k=>k[0]===S.traitKind) ? S.traitKind : "", origin:w && origins.find(o=>foldName(o)===w) || "" };
}
function traitRowHtml({ pack, trait }, multi){
  const o=pack.origins.find(x=>x.id===trait.origin);
  const meta=[ packKindLabel(trait.kind), o && o.name, multi ? packName(pack) : "" ].filter(Boolean).map(esc).join(" · ");
  const name=trait.name.trim() || "Unnamed";
  return `<li class="trait-pick"><div class="trait-pick-head"><b>${esc(name)}</b>${meta ? ` <span class="roster-meta">${meta}</span>` : ""}</div>
    ${trait.text.trim() ? `<p class="threat-text">${esc(trait.text)}</p>` : ""}
    <button class="btn sm" data-tpadd="${esc(`${pack.meta.id}|${trait.id}`)}" aria-label="Add ${esc(name)}">Add</button></li>`;
}
function traitListHtml(){
  const f=traitFilterNow(), rows=Engine.packTraits(packsMemo, f), multi=packsMemo.length>1;
  if (!rows.length) return `<p class="step-note">Nothing matches.</p><p><button class="btn sm" data-tpclear>Clear the filters</button></p>`;
  return `<ul class="roster-list trait-picks">${rows.map(r=>traitRowHtml(r, multi)).join("")}</ul>`;
}
function traitPickerHtml(){
  const f=traitFilterNow(), c=Engine.packChoices(packsMemo);
  const sel = (attr, label, now, opts) => `<label class="field"><span>${esc(label)}</span><select ${attr}><option value="">Any</option>${opts.map(([v,name])=>
    `<option value="${esc(v)}"${v===now?" selected":""}>${esc(name)}</option>`).join("")}</select></label>`;
  return `<div class="threat-filters">
      <label class="field"><span>Search</span><input type="search" data-tpsearch placeholder="Search traits" autocomplete="off" value="${esc(f.q)}"></label>
      ${sel("data-tpkind","Kind", f.kind, PACK_KINDS)}${sel("data-tporigin","Origin", f.origin, c.traitOrigins.map(o=>[o,o]))}
    </div>
    <div data-tplist>${traitListHtml()}</div>`;
}
function openTraitPicker(add){
  openModal({ title:"Add a trait", html:traitPickerHtml(), returnTo:"[data-ctpick]", foot:`<button class="btn" data-modalclose>Cancel</button>`,
    bind(body){
      const box=body.querySelector("[data-tplist]");
      const draw=()=>{
        box.innerHTML=traitListHtml();
        box.querySelectorAll("[data-tpadd]").forEach(b=>b.onclick=()=>{
          const [pid, id]=b.dataset.tpadd.split("|"), hit=Engine.packTraits(packsMemo, {}).find(x=>x.pack.meta.id===pid && x.trait.id===id);
          if (hit) add({ name:hit.trait.name, text:hit.trait.text });
        });
        const clear=box.querySelector("[data-tpclear]");
        if (clear) clear.onclick=()=>{ S.traitQ=""; S.traitKind=""; S.traitOrigin="";
          for (const sel of ["[data-tpsearch]","[data-tpkind]","[data-tporigin]"]) body.querySelector(sel).value="";
          draw(); body.querySelector("[data-tpsearch]").focus(); };
      };
      const q=body.querySelector("[data-tpsearch]");
      q.oninput=()=>{ S.traitQ=q.value; draw(); };
      for (const [sel, key] of [["[data-tpkind]","traitKind"], ["[data-tporigin]","traitOrigin"]]) body.querySelector(sel).onchange=ev=>{ S[key]=ev.target.value; draw(); };
      draw();
    } });
}
// The add row keeps its kind, crew and date between entries (they're on S, so a
// redraw keeps them too); Enter in What adds. Only a Killed them goes back to none.
function bindInteractions(main, n){
  const id=n.id, a=intAdd(), whatEl=main.querySelector("[data-iwhat]");
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); };
  const found = xid => S.table.interactions.find(x=>x.id===xid);
  // Folded (a member's read view): Add a line opens the row on its first field; Cancel and a save fold it again (Decision 300).
  const folded=!!main.querySelector("[data-iaopen], [data-iacancel]");
  const opener=main.querySelector("[data-iaopen]"), cancel=main.querySelector("[data-iacancel]");
  if (opener) opener.onclick=()=>{ a.open=true; renderTable(); focus(`${crewBoxSel("ia")} button`); };
  if (cancel) cancel.onclick=()=>{ a.open=false; if (S.crewAdd==="ia") S.crewAdd=null; renderTable(); focus("[data-iaopen]"); };
  if (whatEl){
    main.querySelectorAll("[data-iakind]").forEach(b=>b.onclick=()=>{
      a.kind = a.kind===b.dataset.iakind ? null : b.dataset.iakind;
      main.querySelectorAll("[data-iakind]").forEach(x=>{ const on=x.dataset.iakind===a.kind; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
    });
    bindCrewPick(main, addCrewPicker());
    const dateEl=main.querySelector("[data-iadate]");
    dateEl.oninput=dateEl.onchange=()=>{ a.date=dateEl.value||null; };
    const whereEl=main.querySelector("[data-iawhere]");
    if (whereEl) whereEl.oninput=whereEl.onchange=()=>{ a.where=whereEl.value; };
    whatEl.addEventListener("input", ()=>{ a.what=whatEl.value; });
    const add=()=>{
      const text=whatEl.value;
      if (!a.kind && !text.trim()) return;
      let r; tableChange(()=>{ r=Engine.addInteraction(S.table, { kind:a.kind, cast:[id], crew:a.crew.slice(), text, date:a.date, place:a.where||null }); }, false);
      if (!r.ok) return;
      if (a.kind==="killed") a.kind=null;
      a.what="";
      if (folded) a.open=false;
      renderTable(); focus(folded ? "[data-iaopen]" : "[data-iwhat]");
    };
    main.querySelector("[data-iadd]").onclick=add;
    whatEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  }
  // The rows are saved on input, with no redraw, so a GM who types and goes Home keeps the words.
  // The open line's sentence follows in place, so the fields keep their caret (Decision 241).
  const edit = (xid, f) => {
    tableChange(()=>Engine.editInteraction(S.table, xid, f), false);
    const sent=main.querySelector(attrSel("data-isent", xid)), cur=found(xid);
    if (sent && cur) sent.innerHTML=sentenceHtml(S.table, cur, { plain:true }) + (sentTag(cur) ? " " + sentTag(cur) : "");
  };
  main.querySelectorAll("[data-iedit]").forEach(b=>b.onclick=()=>{
    S.intEdit=b.dataset.iedit; S.intEditOf=id; if (String(S.crewAdd).startsWith("il|")) S.crewAdd=null; renderTable(); focus(`${crewBoxSel(`il|${b.dataset.iedit}`)} button`); });
  main.querySelectorAll("[data-idone]").forEach(b=>b.onclick=()=>{
    S.intEdit=null; renderTable(); focus(attrSel("data-iedit", b.dataset.idone)); });
  bindCastCards(main);
  main.querySelectorAll("[data-ikind]").forEach(b=>b.onclick=()=>{
    const [xid, k]=b.dataset.ikind.split("|"), cur=found(xid); if (!cur) return;
    edit(xid, { kind: cur.kind===k ? null : k });
    renderTable(); focus(`[data-ikind="${xid}|${k}"]`);
  });
  main.querySelectorAll("[data-itext]").forEach(el=>el.oninput=()=>edit(el.dataset.itext, { text:el.value }));
  main.querySelectorAll("[data-iwhere]").forEach(el=>el.oninput=el.onchange=()=>{ if (el.value!=="~gone") edit(el.dataset.iwhere, { place:el.value || null }); });
  main.querySelectorAll('[data-crew-key^="il|"]').forEach(box=>{ const xid=box.dataset.crewKey.slice(3); bindCrewPick(main, editCrewPicker(xid, list=>{ edit(xid, { crew:list }); return true; })); });
  main.querySelectorAll("[data-idate]").forEach(el=>{
    const save=()=>edit(el.dataset.idate, { date:el.value });
    el.oninput=save;
    el.onchange=()=>{ save(); const x=found(el.dataset.idate); el.value = x && x.date || ""; };
  });
  main.querySelectorAll("[data-idel]").forEach(b=>b.onclick=()=>{
    const xid=b.dataset.idel, order=Engine.interactionsFor(S.table, id), at=order.findIndex(x=>x.id===xid);
    askFirst({ title:"Delete this?", text:"It goes from the crew's view too.", yes:"Delete",
      then(){
        S.intEdit=null;
        tableChange(()=>Engine.removeInteraction(S.table, xid));
        const next=order[at+1], el=next && $("main").querySelector(attrSel("data-iedit", next.id)) || $("main").querySelector("[data-iwhat], [data-iaopen]");
        if (el) el.focus();
      } });
  });
}
function bindCastPage(main, n){
  const id=n.id, own=()=>castOpenMember();
  const edit = (key, v) => tableChange(()=>Engine.editCastMember(S.table, id, { [key]:v }), false);
  main.querySelectorAll("[data-cf]").forEach(el=>{
    const key=el.dataset.cf, list=key==="npcRoles" || key==="affiliations", fn=()=>{
      edit(key, list ? splitList(el.value, /[\/,]/) : el.value);
      castGuide(main, own());
      if (key==="name"){ const h=main.querySelector("[data-ctitle]"); if (h) h.textContent=el.value.trim() || "Unnamed"; }
    };
    el.addEventListener("input", fn); el.addEventListener("change", fn);
    // On blur a list shows what was stored: trimmed, empties dropped.
    if (key==="affiliations") el.addEventListener("change", ()=>{ el.value=own().affiliations.join(" / "); });
  });
  const ally=main.querySelector("[data-cally]");
  if (ally) ally.onclick=()=>{ const on=!own().ally; tableChange(()=>Engine.editCastMember(S.table, id, { ally:on }), false); ally.classList.toggle("on", on); ally.setAttribute("aria-pressed", String(on)); };
  bindInteractions(main, n);
  // Heal: some HP, or all of it. One recorded change either way, so Undo takes it back.
  const healGo=main.querySelector("[data-cheal-go]"), healAll=main.querySelector("[data-cheal-all]"), healIn=main.querySelector("[data-cheal]");
  const who=()=>own().name.trim() || "Unnamed";
  if (healAll) healAll.onclick=()=>{ tableChange(()=>{ Engine.healCast(S.table, id, { all:true }); }, true, `Healed ${who()} fully`); const f=$("main").querySelector("[data-ctitle]"); if (f) f.focus(); };
  if (healGo){
    const err=msg=>{ const el=main.querySelector("[data-cheal-err]"); el.textContent=msg; el.hidden=!msg; if (msg) el.setAttribute("role", "alert"); else el.removeAttribute("role"); };
    healGo.onclick=()=>{
      const hp=Number(healIn.value);
      if (!(hp>=1)){ err("Heal at least 1."); healIn.focus(); return; }
      tableChange(()=>{ Engine.healCast(S.table, id, { hp }); }, true, `Healed ${who()} ${Math.floor(hp)}`);
      // Hurt on: back to the emptied field; only Massive left: the field is gone, so Heal all; nothing left: the heading.
      const f=$("main").querySelector(own().wounds ? "[data-cheal], [data-cheal-all]" : "[data-ctitle]"); if (f){ if ("value" in f) f.value=""; f.focus(); } };
    healIn.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); healGo.click(); } });
  }
  const wEnc=main.querySelector("[data-cwounds-enc]");
  if (wEnc) wEnc.onclick=()=>openFound("encounter", wEnc.dataset.cwoundsEnc);
  const fromBtn=main.querySelector("[data-tfrom]");
  if (fromBtn) fromBtn.onclick=()=>openThreat(fromBtn.dataset.tfrom, null, n.id);
  // A change to the block: `redraw` for a row added or removed, else the
  // fields keep their place and only the figures beside them are rewritten.
  const block = (fn, redraw) => tableChange(()=>{
    const cur=own(), b=cur.block ? JSON.parse(JSON.stringify(cur.block)) : { stats:{}, authored:{}, skills:[], armor:[], gear:[], traits:[] };
    fn(b); Engine.setCastBlock(S.table, id, b);
  }, redraw);
  const typed = (sel, fn) => main.querySelectorAll(sel).forEach(el=>el.oninput=()=>{ block(b=>fn(b, el), false); castFigures(main, own()); castGuide(main, own()); });
  const num = el => el.value.trim()==="" ? null : Number(el.value);
  typed("[data-cstat]", (b,el)=>{ b.stats[el.dataset.cstat]=num(el); });
  typed("[data-cauth]", (b,el)=>{ b.authored[el.dataset.cauth]=num(el); });
  typed("[data-cskname]", (b,el)=>{ const k=b.skills[+el.dataset.cskname]; if (!k) return; k.name=el.value;
    const want=el.value.trim().toLowerCase(), hit=want && D.skills.find(s=>String(s.name).toLowerCase()===want); k.skill=hit ? hit.id : null; });
  typed("[data-csktotal]", (b,el)=>{ const k=b.skills[+el.dataset.csktotal]; if (k) k.total=num(el); });
  typed("[data-clinev]", (b,el)=>{ const [key,i]=el.dataset.clinev.split("|"); if (b[key] && i in b[key]) b[key][+i]=el.value; });
  typed("[data-ctname]", (b,el)=>{ const k=b.traits[+el.dataset.ctname]; if (k) k.name=el.value; });
  typed("[data-cttext]", (b,el)=>{ const k=b.traits[+el.dataset.cttext]; if (k) k.text=el.value; });
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  // Rows: a new one puts the keyboard in its first field, a removed one on
  // that list's Add button.
  const rows = (addSel, delAttr, list, fresh, firstSel, addFocus) => {
    const add=main.querySelector(addSel);
    add.onclick=()=>{ let at; block(b=>{ b[list].push(fresh()); at=b[list].length-1; }, true); focus(firstSel(at)); };
    main.querySelectorAll(`[${delAttr}]`).forEach(btn=>btn.onclick=()=>{ block(b=>{ b[list].splice(+btn.getAttribute(delAttr), 1); }, true); focus(addFocus); });
  };
  if (main.querySelector("[data-cskadd]")){
    rows("[data-cskadd]", "data-cskdel", "skills", ()=>({ skill:null, name:"", total:null }), i=>`[data-cskname="${i}"]`, "[data-cskadd]");
    rows("[data-ctadd]", "data-ctdel", "traits", ()=>({ name:"", text:"" }), i=>`[data-ctname="${i}"]`, "[data-ctadd]");
    for (const key of ["armor","gear"]){
      main.querySelector(`[data-clineadd="${key}"]`).onclick=()=>{ let at; block(b=>{ b[key].push(""); at=b[key].length-1; }, true); focus(`[data-clinev="${key}|${at}"]`); };
      main.querySelectorAll(`[data-clinedel^="${key}|"]`).forEach(btn=>btn.onclick=()=>{
        const i=+btn.dataset.clinedel.split("|")[1]; block(b=>{ b[key].splice(i, 1); }, true); focus(`[data-clineadd="${key}"]`); });
    }
  }
  bindClockLines(main);
  // On blur or Enter a number field shows what was stored: blank if it was refused.
  const stored = el => { const m=own(), b=m.block||{};
    if (el.dataset.cf==="tier") return m.tier;
    if (el.dataset.cstat) return (b.stats||{})[el.dataset.cstat];
    if (el.dataset.cauth) return (b.authored||{})[el.dataset.cauth];
    const k=(b.skills||[])[+el.dataset.csktotal]; return k ? k.total : null; };
  main.querySelectorAll('input[type=number]:not([data-cheal])').forEach(el=>el.addEventListener("change", ()=>{
    const v=stored(el); el.value = typeof v==="number" ? v : ""; castFigures(main, own()); }));
  castFigures(main, n);
  castGuide(main, n);
  // A role toggle edits the field's list: the pack's spelling in, or the matching entry out.
  main.querySelectorAll("[data-crole]").forEach(btn=>btn.onclick=()=>{
    const w=foldName(btn.dataset.crole), cur=own().npcRoles, has=cur.some(r=>foldName(r)===w);
    edit("npcRoles", has ? cur.filter(r=>foldName(r)!==w) : [...cur, btn.dataset.crole]);
    main.querySelector('[data-cf="npcRoles"]').value=own().npcRoles.join(" / ");
    castGuide(main, own());
  });
  // Origin and Enemy role: the pressed button's name goes in the field, pressed again it clears it. The field stays the one source.
  main.querySelectorAll("[data-cpick]").forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.cpick, same=foldName(own()[key])===foldName(btn.dataset.cname), v=same ? "" : btn.dataset.cname;
    edit(key, v);
    main.querySelector(`[data-cf="${key}"]`).value=own()[key];
    castGuide(main, own());
  });
  const pick=main.querySelector("[data-ctpick]");
  if (pick) pick.onclick=()=>openTraitPicker(t=>{
    let at; closeModal();
    block(b=>{ b.traits.push({ name:t.name, text:t.text }); at=b.traits.length-1; }, true);
    focus(`[data-ctname="${at}"]`);
  });
  main.querySelectorAll("[data-fopen]").forEach(b=>b.onclick=()=>{
    const fid=b.dataset.fopen; if (!factionRecords().some(f=>f.id===fid)) return;
    openFactionPage(fid, memberRoute(b.dataset.fopen));
  });
  const addEnc=main.querySelector("[data-cenc]");
  if (addEnc) addEnc.onclick=()=>{
    encAddPress({ kind:"cast", id }, own().name.trim() || "Unnamed");
  };
  const backBtn=main.querySelector("[data-cback]");
  if (backBtn) backBtn.onclick=()=>{
    if (S.backEnc && encList().some(e=>e.id===S.backEnc)){
      S.encOpen=S.backEnc; S.backEnc=null; S.castOpen=null; S.tsection="encounters"; scrollPageTop(); update();
      focus(attrSel("data-eopencast", id)) || focus("[data-enext]"); return;
    }
    if (S.backClose && S.closeOut){
      S.backClose=false; S.castOpen=null; S.intAdd=null; S.tsection="sessions"; S.closeOut.view=true; scrollPageTop(); update();
      const el=$("main").querySelector(attrSel("data-co-open-cast", id)) || $("main").querySelector('[data-crew-seat], [data-crew-name], [data-crew-add]'); if (el) el.focus();
      return;
    }
    if (S.backSess){
      const back=S.castFrom; S.backSess=false; S.castFrom=null; S.castOpen=null; S.intAdd=null; S.tsection="sessions"; scrollPageTop(); update();
      const el=(back && $("main").querySelector(back)) || $("main").querySelector(S.sessOpen ? "[data-sback]" : "[data-snew]"); if (el) el.focus();
      return;
    }
    const cb=cityBackNow();
    if (cb){
      const back=S.castFrom;
      if (cb.kind==="faction"){ S.factionOpen=cb.id; S.placeOpen=null; S.cityView="factions"; } else { S.placeOpen=cb.id; S.factionOpen=null; }
      S.backCity=null; S.castFrom=null; S.castOpen=null; S.intAdd=null; S.tsection="city"; scrollPageTop(); update();
      const el=(back && $("main").querySelector(back)) || $("main").querySelector(cb.kind==="faction" ? "[data-ftitle]" : "[data-ptitle]"); if (el) takeFocus(el, true);
      return;
    }
    S.backCity=null; S.backEnc=null;
    const from=S.castFrom;
    S.castOpen=null; S.castFrom=null; S.intAdd=null; scrollPageTop(); update();
    // Back to Who knows what lands on the name that was pressed; to the list, on the card, or quick-add if the filter hides them.
    if (from) focus(from); else focus(`[data-copen="${id}"]`);
    if (document.activeElement===document.body) focus("[data-cadd-name]");
    if (document.activeElement===document.body) focus(`[data-cview="${S.castView==="crew"?"crew":"cast"}"]`);
  };
  const delBtn=main.querySelector("[data-cdel]");
  if (delBtn) delBtn.onclick=()=>{
    const order=Engine.castFilter(S.table, castFilterNow()), at=order.findIndex(x=>x.id===id);
    askFirst({ title:`Delete ${n.name.trim() || "Unnamed"}?`, text:"Their page goes with them. What they had to do with the crew stays, under their name.", yes:"Delete",
      then(){
        S.castOpen=null; S.castFrom=null; S.intAdd=null;
        tableChange(()=>Engine.removeCastMember(S.table, id));
        const crew=S.castView==="crew", next=!crew && order[at+1];
        const el=next && $("main").querySelector(`[data-copen="${next.id}"]`) || $("main").querySelector("[data-cadd-name]") || $("main").querySelector("[data-cview][aria-pressed=true]");
        if (el) el.focus();
      } });
  };
}

// ── The City tab (Decisions 242–243) ───────────────────────────────────
// Two views (S.cityView): the crew's places, which are the table's own records, and the city, which is the
// gazetteer read and searched. State is on S: S.placeOpen (a place's id, or null), S.placeQ and S.cityQ (the
// searches), S.placeRoute (where a place's Back goes: null for the list, { kind:"city", sel }, or the page a
// sentence was tapped on), S.backCity (a member opened from a place or faction page). A place's history is read from
// its lines every time and stored nowhere.
const CITY_VIEWS = [["places","The crew's places"], ["factions","Factions"], ["city","The city"]];
const placeRecords = () => Array.isArray(S.table.places) ? S.table.places.filter(p=>p && typeof p==="object") : [];
const cityPageNow = () => S.tsection==="city" && S.placeOpen ? placeRecords().find(p=>p.id===S.placeOpen) || null : null;
// The page a member was opened from, if it is still there: { kind, id, title }.
function cityBackNow(){
  const b=S.backCity; if (!b || typeof b!=="object") return null;
  if (b.kind==="place"){ const p=placeRecords().find(x=>x.id===b.id); return p ? { kind:"place", id:p.id, title:Engine.placeTitle(S.table, p) } : null; }
  if (b.kind==="faction"){ const f=factionRecords().find(x=>x.id===b.id); return f ? { kind:"faction", id:f.id, title:Engine.factionTitle(S.table, f) } : null; }
  return null;
}
const cityBackTitle = () => { const b=cityBackNow(); return b ? b.title : ""; };
const gazName = id => { const e=Engine.gazetteerEntry(id); return e ? String(e.name||"") : ""; };
// Where a place is, each name once: the gazetteer's zone often reads the same as the typed district (Decision 271).
function placeNames(p){
  const seen=new Set();
  return [gazName(p.zone), gazName(p.territory), p.district, p.neighborhood, gazName(p.environment)].map(x=>String(x||"").trim()).filter(x=>{
    const k=x.toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; });
}
function placeCardHtml(t, p){
  const n=Engine.placeLines(t, p.id).length;
  const bits=[...placeNames(p), p.site && typeof p.site.name==="string" ? p.site.name : "", n ? `${n} ${n===1 ? "thing" : "things"} happened here` : ""].filter(s=>String(s).trim()).map(esc).join(" · ");
  return `<li class="roster-card cast-card place-card" data-pcard="${esc(p.id)}"><button class="cast-open" data-popen="${esc(p.id)}">${esc(Engine.placeTitle(t, p))}</button>
    ${bits ? `<div class="roster-meta cast-meta">${bits}</div>` : ""}${clockLinesHtml(Engine.clocksOn(t, { kind:"place", id:p.id }))}</li>`;
}
function placeListHtml(t){
  if (!placeRecords().length) return emptyHtml("places", true);
  const list=Engine.placeList(t, { q:S.placeQ||"" });
  return list.length ? `<ul class="roster-list">${list.map(p=>placeCardHtml(t, p)).join("")}</ul>` : `<p class="step-note">No place matches.</p>`;
}
// A gazetteer entry: its name, the real-world place beside it, its line, and the button that makes it a place (SQ7).
function gazEntryHtml(e, tag){
  const mine=placeRecords().find(p=>p.from && p.from.id===e.id);
  const fmine=factionRecords().find(f=>f.from && f.from.id===e.id);
  const act=Engine.FACTION_FROM_KINDS.includes(e.kind) ? (fmine
      ? `<button type="button" class="btn sm" data-gfopen="${esc(e.id)}" aria-label="Open ${esc(e.name)}">Open</button>`
      : `<button type="button" class="btn sm" data-gfadd="${esc(e.id)}" aria-label="Add ${esc(e.name)} to the crew's factions">Add to the crew's factions</button>`)
    : !Engine.PLACE_FROM_KINDS.includes(e.kind) ? ""
    : mine ? `<button type="button" class="btn sm" data-gopen="${esc(e.id)}" aria-label="Open ${esc(e.name)}">Open</button>`
    : `<button type="button" class="btn sm" data-gadd="${esc(e.id)}" aria-label="Add ${esc(e.name)} to the crew's places">Add to the crew's places</button>`;
  return `<article class="city-entry" data-gentry="${esc(e.id)}"><${tag} class="city-name"${tag==="h2" ? ` id="gz-${esc(e.id)}" tabindex="-1"` : ""}>${esc(e.name)}${e.realWorld ? ` <span class="city-rw">${esc(e.realWorld)}</span>` : ""}</${tag}>
    <p class="city-sum">${esc(e.summary)}</p>${act}</article>`;
}
const GAZ_KIND_HEADS = [["zones","Notable Zones"], ["sites","Supernatural Sites"], ["businesses","Business Interests"], ["factions","Factions"]];
function cityChips(g){
  return [...g.territories.map(r=>({ id:`gz-${r.entry.id}`, label:r.entry.name })),
    ...(g.beyond.length ? [{ id:"gz-beyond", label:"Beyond NYTE City" }] : []),
    ...(g.powers.length ? [{ id:"gz-powers", label:"The powers" }] : []),
    ...(g.environments.length ? [{ id:"gz-ground", label:"Kinds of ground" }] : [])];
}
function cityPanelsHtml(g){
  if (!cityChips(g).length) return `<p class="step-note">Nothing in the city by that name.</p>`;
  const terr=g.territories.map(r=>`<section class="ref-panel city-terr">${gazEntryHtml(r.entry, "h2")}${GAZ_KIND_HEADS.filter(([k])=>r[k].length).map(([k, head])=>
    `<h3 class="ref-sub">${esc(head)}</h3>${r[k].map(e=>gazEntryHtml(e, "h4")).join("")}`).join("")}</section>`).join("");
  const beyond=g.beyond.length ? `<section class="ref-panel city-terr"><h2 class="ref-h" id="gz-beyond" tabindex="-1">Beyond NYTE City</h2>${g.beyond.map(e=>gazEntryHtml(e, "h4")).join("")}</section>` : "";
  const powers=g.powers.length ? `<section class="ref-panel city-terr"><h2 class="ref-h" id="gz-powers" tabindex="-1">The powers</h2>${g.powers.map(x=>
    `<h3 class="ref-sub">${esc(x.group)}</h3>${x.entries.map(e=>gazEntryHtml(e, "h4")).join("")}`).join("")}</section>` : "";
  const ground=g.environments.length ? `<section class="ref-panel city-terr"><h2 class="ref-h" id="gz-ground" tabindex="-1">Kinds of ground</h2>${g.environments.map(e=>gazEntryHtml(e, "h4")).join("")}</section>` : "";
  return terr + beyond + powers + ground;
}
function cityTabHtml(t){
  const view=S.cityView==="city" ? "city" : S.cityView==="factions" ? "factions" : "places";
  const toggle=`<div class="form-toggle cast-view" role="group" aria-label="View">${CITY_VIEWS.map(([k, name])=>
    `<button type="button" data-cityview="${k}" class="${k===view ? "on" : ""}" aria-pressed="${k===view}">${esc(name)}</button>`).join("")}</div>`;
  if (view==="city"){
    const g=Engine.gazetteer({ q:S.cityQ||"" });
    return `${toggle}${jumpBarHtml(cityChips(g), { sticky:true, wrap:true, filter:{ value:S.cityQ||"", placeholder:"Search the city" } })}
      <div data-citypanels>${cityPanelsHtml(g)}</div>`;
  }
  if (view==="factions") return `${toggle}${factionsViewHtml(t)}`;
  return `${toggle}<div class="cast-filters"><label class="field"><span>Search</span><input type="search" data-psearch placeholder="Search the crew's places" autocomplete="off" value="${esc(S.placeQ||"")}"></label></div>
    <div data-placelist>${placeListHtml(t)}</div>
    <div class="cast-add">
      <label class="field"><span>Name</span><input type="text" data-padd-name placeholder="Where did they go?" autocomplete="off"></label>
      <button class="btn primary" data-padd>Add</button></div>`;
}
const uniqueTyped = key => { const seen=new Map(); for (const p of placeRecords()){ const s=String(p[key]||"").trim(); if (s && !seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s); } return [...seen.values()]; };
function placeBackTitle(){
  const r=S.placeRoute;
  return !r ? "the crew's places" : r.kind==="city" ? "The city" : routeTitle(r) || "the crew's places";
}
// ── A place's Site Profile (Decisions 250–251) ──────────────────────────
// The profile is the pack's: it is read here every time and a place keeps only the link, the level a levels
// track was set to, and each character's Exposure. Its text is the book's and is drawn as text, never run.
const siteOwner = p => ({ kind:"place", id:p.id });
const siteValue = e => `${e.pack.meta.id}|${e.site.id}`;
// The select of every slotted pack's profiles, the place's own kind of ground first.
function siteSelectHtml(p, info){
  const list=Engine.siteProfiles(packsMemo);
  if (!list.length && !info.link) return `<p class="step-note" data-psite-none>No site profiles on file. A pack from the Threats tab can bring some.</p>`;
  const groups=[];
  for (const e of list){
    let g=groups.find(x=>x.cat===e.site.category);
    if (!g){ g={ cat:e.site.category, items:[] }; groups.push(g); }
    g.items.push(e);
  }
  groups.sort((a, b)=>(b.cat && b.cat===p.environment ? 1 : 0) - (a.cat && a.cat===p.environment ? 1 : 0));
  const picked=info.link ? `${info.link.pack}|${info.link.id}` : "";
  const opt=(v, name) => `<option value="${esc(v)}"${v===picked ? " selected" : ""}>${esc(name)}</option>`;
  const lost=info.link && !info.here ? opt(picked, String(info.link.name||"").trim() || "A site profile") : "";
  return `<div class="place-site"><label class="field"><span>Site profile</span><select data-psite><option value=""${picked ? "" : " selected"}>None</option>${lost}${groups.map(g=>{
    const items=g.items.map(e=>opt(siteValue(e), e.site.name)).join("");
    return g.cat ? `<optgroup label="${esc(gazName(g.cat) || g.cat)}">${items}</optgroup>` : items;
  }).join("")}</select></label>
    <button type="button" class="btn" data-psite-use disabled>Use</button></div>`;
}
// A part of the profile is an h3, beside the track's; a part of the track (What moves it, Marks here) is an h4 under it.
const siteText = (label, text, h="h3") => String(text||"").trim() ? `<${h} class="site-h">${esc(label)}</${h}><p class="site-text">${esc(text)}</p>` : "";
function siteLevelsHtml(track, info){
  const levels=Array.isArray(track.levels) ? track.levels.filter(l=>l && typeof l==="object") : [], on=info.level ? info.level.id : null;
  return `<div class="form-toggle int-kinds" role="group" aria-label="${esc(track.name || "Level")}">${levels.map(l=>
    `<button type="button" data-slevel="${esc(l.id)}" class="${l.id===on ? "on" : ""}" aria-pressed="${l.id===on}">${esc(l.name)}</button>`).join("")}</div>
    <p class="site-text" data-slevel-text>${esc(info.level ? info.level.text : "")}</p>
    <p class="step-note" data-slevel-stale${info.stale ? "" : " hidden"}>${info.stale ? `Last set to “${esc(info.stale)}”, which this pack doesn't have.` : ""}</p>`;
}
// A row's buttons say whose they are, the typed name or the row's number; typing a name renames them.
const exposureLabels = (name, i) => { const nm=String(name||"").trim() || `row ${i+1}`; return { eminus:`Take one off ${nm}`, eplus:`Add one to ${nm}`, edel:`Remove ${nm}` }; };
function exposureRowHtml(r, i, read){
  const L=exposureLabels(r.name, i);
  return `<li class="int-line exposure-row" data-erow="${i}">
    ${read ? `<span class="exp-name">${esc(r.name.trim() || `Row ${i+1}`)}</span>` : `<input type="text" data-ename="${i}" list="exposure-names" value="${esc(r.name)}" placeholder="Who?" aria-label="Who, row ${i+1}" autocomplete="off">`}
    <span class="clock-btns"><button type="button" class="btn sm clock-step" data-eminus="${i}" aria-label="${esc(L.eminus)}"${r.n<=0 ? " disabled" : ""}>−</button>
      <span class="clock-count" data-ecount="${i}" role="status">${r.n}</span>
      <button type="button" class="btn sm clock-step" data-eplus="${i}" aria-label="${esc(L.eplus)}"${r.n>=99 ? " disabled" : ""}>+</button></span>
    ${read ? "" : `<button type="button" class="btn sm" data-edel="${i}" aria-label="${esc(L.edel)}">Remove</button>`}
    <span class="exposure-step" data-estep="${i}">${r.step ? esc(r.step.text) : ""}</span></li>`;
}
// The active seats with no row yet, as buttons that add one named for the seat (W175): a row is a counter per person.
function exposureSeatsHtml(info){
  const picks=Engine.seatPicks(S.table, info.exposure.map(r=>r.name)).filter(p=>!p.in);
  return picks.map(p=>`<button type="button" class="btn crew-btn" data-eseat="${esc(p.tag)}">${esc(p.name)}</button>`).join("");
}
function exposureRowsHtml(info, read){ return info.exposure.map((r, i)=>exposureRowHtml(r, i, read)).join(""); }
function siteTrackHtml(p, site, info, read){
  const track=site.track && typeof site.track==="object" ? site.track : null;
  if (!track) return String(site.trackText||"").trim() ? `<h3 class="site-h3">Track</h3><p class="site-text">${esc(site.trackText)}</p>` : "";
  const head=`<h3 class="site-h3">${esc(track.name)}</h3>`;
  if (track.kind==="levels") return head + siteLevelsHtml(track, info) + siteText("What moves it", track.moves, "h4");
  if (track.kind==="table") return `<h3 class="site-h3">${esc(track.name)} · ${esc(track.die)}</h3><ul class="site-list">${(track.rows||[]).map(r=>
    `<li><strong>${esc(r.roll)}</strong> ${esc(r.text)}</li>`).join("")}</ul>`;
  const names=crewNameChoices(S.table);
  return head + (String(track.triggers||"").trim() ? `<p class="site-text">${esc(track.triggers)}</p>` : "")
    + (read ? "" : datalistHtml("exposure-names", names))
    + `<ul class="int-list" data-erows>${exposureRowsHtml(info, read)}</ul>
    ${read ? "" : `<div class="crew-btns" role="group" aria-label="Add a seat to the track" data-eseats${exposureSeatsHtml(info) ? "" : " hidden"}>${exposureSeatsHtml(info)}</div>
    <p><button type="button" class="btn sm" data-eadd>Add someone</button></p>`}
    <ul class="site-list">${(track.steps||[]).map(s=>`<li><strong>${esc(s.at)}</strong> ${esc(s.text)}</li>`).join("")}</ul>`
    + siteText("Marks here", track.marks, "h4");
}
// The profile under the select, or the line that says its pack isn't slotted in.
function siteProfileHtml(p, info, read){
  if (!info.link) return "";
  const s=info.site;
  if (!s) return `<p class="step-note" data-psite-gone>${esc(String(info.link.name||"").trim() || "This site profile")} isn't in any imported pack.</p>`;
  return `<div class="site-profile" data-psite-profile>
    <h2 class="cast-h rec-name site-name">${esc(s.name)}</h2>
    <p class="roster-meta">${esc([gazName(s.category), s.canon].filter(x=>String(x||"").trim()).join(" · "))}</p>
    ${String(s.flavor||"").trim() ? `<p class="site-flavor"><em>${esc(s.flavor)}</em></p>` : ""}
    ${siteText("Presence", s.presence)}${siteText("Rules", s.rules)}
    ${(s.waysIn||[]).length ? `<h3 class="site-h">Ways in</h3><ul class="site-list">${s.waysIn.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    ${siteText("Layering", s.layering)}
    ${siteTrackHtml(p, s, info, read)}
    ${siteText("Who's already here", s.here)}${siteText("Resolution", s.resolution)}${siteText("GM note", s.gmNote)}</div>`;
}
function bindSiteProfile(main, id, own, focus){
  const packs=()=>packsMemo, info=()=>Engine.placeSite(S.table, packs(), own());
  const sel=main.querySelector("[data-psite]");
  // The select only chooses (an arrow key fires a change per option); Use commits, once, as a cast member takes a pack entry (182).
  const same=()=>{ const cur=info().link; return cur ? `${cur.pack}|${cur.id}` : ""; };
  const use=main.querySelector("[data-psite-use]");
  if (sel && use){
    sel.onchange=()=>{ use.disabled=sel.value===same(); };
    use.onclick=()=>{
      if (sel.value===same()) return;
      const ref=sel.value ? { pack:sel.value.split("|")[0], id:sel.value.split("|")[1] } : null;
      tableChange(()=>{ const r=Engine.setPlaceSite(S.table, id, packs(), ref); if (!r.ok) notice(r.why); });
      focus("[data-psite]");
    };
  }
  // A levels track: one level is always pressed; a tap sets it, and only that group and its text repaint.
  main.querySelectorAll("[data-slevel]").forEach(b=>b.onclick=()=>{
    const now=info();
    if (!now.level || b.dataset.slevel===now.level.id) return;
    tableChange(()=>Engine.editPlace(S.table, id, { siteLevel:b.dataset.slevel }), false);
    const cur=info();
    main.querySelectorAll("[data-slevel]").forEach(x=>{ const pressed=cur.level && x.dataset.slevel===cur.level.id; x.classList.toggle("on", !!pressed); x.setAttribute("aria-pressed", String(!!pressed)); });
    const txt=main.querySelector("[data-slevel-text]"); if (txt) txt.textContent=cur.level ? cur.level.text : "";
    const stale=main.querySelector("[data-slevel-stale]"); if (stale){ stale.hidden=true; stale.textContent=""; }
  });
  const box=main.querySelector("[data-erows]");
  if (!box) return;
  const rows=()=>own().exposure.map(r=>({ name:r.name, n:r.n }));
  const save=list=>tableChange(()=>Engine.editPlace(S.table, id, { exposure:list }), false);
  const paintRow=i=>{
    const r=info().exposure[i], li=box.querySelector(`[data-erow="${i}"]`); if (!r || !li) return;
    li.querySelector("[data-ecount]").textContent=r.n;
    li.querySelector("[data-estep]").textContent=r.step ? r.step.text : "";
    li.querySelector("[data-eminus]").disabled=r.n<=0;
    li.querySelector("[data-eplus]").disabled=r.n>=99;
  };
  const reading=!main.querySelector("[data-eadd]");
  // With every seat on the track the group is hidden, so a reader isn't left an empty "Add a seat to the track".
  const seatBox=main.querySelector("[data-eseats]"), paintSeats=()=>{ if (!seatBox) return; seatBox.innerHTML=exposureSeatsHtml(info()); seatBox.hidden=!seatBox.firstChild; };
  const redraw=()=>{ box.innerHTML=exposureRowsHtml(info(), reading); bindRows(); paintSeats(); };
  const bindRows=()=>box.querySelectorAll("[data-erow]").forEach(li=>{
    const i=Number(li.dataset.erow), q=sel=>li.querySelector(sel);
    const step=d=>{ const list=rows(); if (!list[i]) return; list[i].n=Math.max(0, Math.min(99, list[i].n+d)); save(list); paintRow(i);
      const other=d>0 ? "[data-eminus]" : "[data-eplus]", same=d>0 ? "[data-eplus]" : "[data-eminus]"; if (q(same).disabled) q(other).focus(); };
    q("[data-eplus]").onclick=()=>step(1);
    q("[data-eminus]").onclick=()=>step(-1);
    const name=q("[data-ename]"), fn=()=>{ const list=rows(); if (!list[i]) return; list[i].name=name.value; save(list); paintSeats();
      for (const [k, label] of Object.entries(exposureLabels(name.value, i))) q(`[data-${k}]`).setAttribute("aria-label", label); };
    if (name){ name.addEventListener("input", fn); name.addEventListener("change", fn); }
    const del=q("[data-edel]"); if (del) del.onclick=()=>{
      const list=rows(); list.splice(i, 1); save(list); redraw();
      const next=box.querySelector(`[data-erow="${Math.min(i, list.length-1)}"] [data-ename]`);
      if (list.length && next) next.focus(); else focus("[data-eadd]");
    };
  });
  bindRows();
  // A seat's button adds a row named for it, count 0, at the foot, and goes (W175). Typing over the name later is the GM's own.
  if (seatBox) seatBox.onclick=ev=>{
    const b=ev.target.closest("[data-eseat]"); if (!b) return;
    const p=Engine.seatPicks(S.table, rows().map(r=>r.name)).find(x=>x.tag===b.dataset.eseat && !x.in); if (!p) return;
    const list=[...rows(), { name:p.name, n:0 }]; save(list); redraw();
    const el=box.querySelector(`[data-erow="${list.length-1}"] [data-eplus]`); if (el) el.focus();
  };
  const addSomeone=main.querySelector("[data-eadd]");
  if (addSomeone) addSomeone.onclick=()=>{
    const list=[...rows(), { name:"", n:0 }]; save(list); redraw();
    const el=box.querySelector(`[data-erow="${list.length-1}"] [data-ename]`); if (el) el.focus();
  };
}
// A place opens to read (Decision 271); Edit is today's form.
function placePageHtml(p){
  return editingNow("place", p.id) ? placeFormHtml(p) : placeReadHtml(p);
}
const placeBarHtml = (p, editing) => `<div class="tbl-bar scroll-row" data-row="tblbar">${editing ? doneBtnHtml("place", p.id, Engine.placeTitle(S.table, p)) : `<button class="btn sm" data-pback>Back to ${esc(placeBackTitle())}</button>`}</div>`;
function placeLinesHtml(t, p, lines){
  return `<h2 class="cast-h sec-h">What happened here</h2>
    ${lines.length ? `<ul class="int-list">${lines.map(x=>`<li class="int-line">${sentenceHtml(t, x, { where:`place|${x.id}`, ownPlace:p.id })}</li>`).join("")}</ul>`
      : `<p class="step-note">Nothing yet. Name this place as Where on a line.</p>`}`;
}
function placeMetHtml(met){
  return `<h2 class="cast-h sec-h">Met here</h2>
    ${met.length ? `<ul class="int-list">${met.map(m=>`<li class="int-line">${m.gone ? goneHtml(m.name)
      : `<button class="cast-open int-who" data-copen="${esc(m.id)}" data-cwhere="met|${esc(m.id)}">${esc(m.name)}</button>`}</li>`).join("")}</ul>`
      : `<p class="step-note">No one yet.</p>`}`;
}
function placeReadHtml(p){
  const t=S.table, entry=Engine.gazetteerEntry(p.from && p.from.id), lines=Engine.placeLines(t, p.id), met=Engine.placeMet(t, p.id), info=Engine.placeSite(t, packsMemo, p);
  const title=Engine.placeTitle(t, p), clocks=Engine.clocksOn(t, siteOwner(p)), summary=placeNames(p).join(" · ");
  const clockText=info.here && !info.site.clock && String(info.site.clockText||"").trim() ? `<p class="site-text">${esc(info.site.clockText)}</p>` : "";
  return `${placeBarHtml(p, false)}
    ${recHeadHtml(`<h1 class="step-title tbl-title cast-title" data-ptitle tabindex="-1">${esc(title)}</h1>`, "place", p.id, title)}
    ${summary ? `<p class="dos-sum">${esc(summary)}</p>` : ""}
    ${clocks.length || clockText ? `<h2 class="cast-h sec-h">Clocks</h2>${clockText}${clockLinesHtml(clocks)}` : ""}
    ${proseHtml("Notes", p.notes)}
    ${siteProfileHtml(p, info, true)}
    ${placeLinesHtml(t, p, lines)}
    ${placeMetHtml(met)}
    ${entry && entry.summary ? `<h2 class="cast-h sec-h">From the book</h2><p class="city-sum">${esc(entry.summary)}</p>` : ""}`;
}
function placeFormHtml(p){
  const t=S.table, id=esc(p.id), entry=Engine.gazetteerEntry(p.from && p.from.id), g=Engine.gazetteer({});
  const terr=g.territories.find(r=>r.entry.id===p.territory), zones=terr ? terr.zones : [];
  const opt=(value, name, on) => `<option value="${esc(value)}"${on ? " selected" : ""}>${esc(name)}</option>`;
  const unknownT=p.territory && !terr ? opt(p.territory, p.territory, true) : "";
  const unknownZ=p.zone && !zones.some(z=>z.id===p.zone) ? opt(p.zone, p.zone, true) : "";
  const lines=Engine.placeLines(t, p.id), met=Engine.placeMet(t, p.id), info=Engine.placeSite(t, packsMemo, p);
  return `${placeBarHtml(p, true)}
    <h1 class="step-title tbl-title cast-title" data-ptitle tabindex="-1">${esc(Engine.placeTitle(t, p))}</h1>
    <label class="field"><span>Name</span><input type="text" data-pf="name" value="${esc(p.name)}" placeholder="${esc(entry ? entry.name : p.from && p.from.name || "Where is it?")}" autocomplete="off"></label>
    <div class="cast-codex">
      <label class="field"><span>Territory</span><select data-pf="territory"><option value=""${!p.territory ? " selected" : ""}>None</option>${g.territories.map(r=>opt(r.entry.id, r.entry.name, r.entry.id===p.territory)).join("")}${unknownT}</select></label>
      <label class="field"><span>Zone</span><select data-pf="zone"><option value=""${!p.zone ? " selected" : ""}>None</option>${zones.map(z=>opt(z.id, z.name, z.id===p.zone)).join("")}${unknownZ}</select></label>
      <label class="field"><span>District</span><input type="text" data-pf="district" list="place-districts" value="${esc(p.district)}" autocomplete="off"></label>
      <label class="field"><span>Neighborhood</span><input type="text" data-pf="neighborhood" list="place-neighborhoods" value="${esc(p.neighborhood)}" autocomplete="off"></label>
    </div>
    ${datalistHtml("place-districts", uniqueTyped("district"))}${datalistHtml("place-neighborhoods", uniqueTyped("neighborhood"))}
    <div class="tag-choice place-ground"><span>Kind of ground</span><div class="form-toggle int-kinds" role="group" aria-label="Kind of ground">${g.environments.map(e=>
      `<button type="button" data-pground="${esc(e.id)}" class="${e.id===p.environment ? "on" : ""}" aria-pressed="${e.id===p.environment}">${esc(e.name)}</button>`).join("")}</div></div>
    ${siteSelectHtml(p, info)}
    ${siteProfileHtml(p, info)}
    <h2 class="cast-h sec-h">Clocks</h2>
    ${info.here && !info.site.clock && String(info.site.clockText||"").trim() ? `<p class="site-text">${esc(info.site.clockText)}</p>` : ""}
    ${clocksHtml(siteOwner(p))}
    <label class="field"><span>Notes</span><textarea data-pf="notes" placeholder="What the crew should remember about it.">${esc(p.notes)}</textarea></label>
    ${entry && entry.summary ? `<h2 class="cast-h sec-h">From the book</h2><p class="city-sum">${esc(entry.summary)}</p>` : ""}
    ${placeLinesHtml(t, p, lines)}
    ${placeMetHtml(met)}
    <p class="cast-delete"><button class="btn danger" data-pdel>Delete</button></p>`;
}
// A place in a sentence opens its page and remembers where it was pressed, so Back returns there, on the link (Decision 243).
// It is a second link of the fight's kind: keyed with the same `where`, so Back finds the copy that was tapped.
function bindPlaceLinks(main){
  main.querySelectorAll("[data-popenline]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    const key=b.dataset.popenline, pid=key.split("|")[1];
    if (!placeRecords().some(p=>p.id===pid)) return;
    S.placeRoute={ kind:"line", key, tsection:S.tsection, castOpen:S.castOpen, castView:S.castView, castFrom:S.castFrom, backEnc:S.backEnc, backSess:S.backSess,
      backClose:S.backClose, backCity:S.backCity, placeOpen:S.placeOpen, placeRoute:S.placeRoute, sessOpen:S.sessOpen, castQ:S.castQ, closeView:S.closeOut ? S.closeOut.view : false };
    S.intEdit=null; S.tsection="city"; S.placeOpen=pid; S.factionOpen=null; S.cityView="places";
    scrollPageTop(); update();
    const h=$("main").querySelector("[data-ptitle]"); if (h) takeFocus(h, true);
  });
}
function placeBack(){
  const r=S.placeRoute, id=S.placeOpen, focus=sel=>{ const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  S.placeOpen=null; S.placeRoute=null; S.clockEdit=null;
  if (r && r.kind==="line"){
    Object.assign(S, { tsection:r.tsection, castOpen:r.castOpen, castView:r.castView, castFrom:r.castFrom, backEnc:r.backEnc, backSess:r.backSess, backClose:r.backClose,
      backCity:r.backCity||null, placeOpen:r.placeOpen||null, placeRoute:r.placeRoute||null, sessOpen:r.sessOpen, castQ:r.castQ });
    if (S.closeOut) S.closeOut.view=r.closeView;
    scrollPageTop(); update();
    const link=$("main").querySelector(attrSel("data-popenline", r.key));
    if (link) link.focus(); else { const h=$("main").querySelector("h1"); if (h) takeFocus(h, true); }
    return;
  }
  S.tsection="city"; scrollPageTop();
  if (r && r.kind==="city"){ S.cityView="city"; update(); focus(r.sel) || focus('[data-cityview="city"]'); return; }
  S.cityView="places"; update();
  focus(attrSel("data-popen", id)) || focus("[data-padd-name]") || focus('[data-cityview="places"]');
}
function bindCity(main){
  const p=cityPageNow();
  if (p){ bindPlacePage(main, p); return; }
  const fp=factionPageNow();
  if (fp){ bindFactionPage(main, fp); return; }
  main.querySelectorAll("[data-cityview]").forEach(b=>b.onclick=()=>{
    S.cityView=b.dataset.cityview; renderTable(); const el=$("main").querySelector(`[data-cityview="${S.cityView}"]`); if (el) el.focus(); });
  if (S.cityView==="city") bindCityView(main); else if (S.cityView==="factions") bindFactionList(main); else bindPlaceList(main);
}
function openPlacePage(id, route){
  S.placeOpen=id; S.factionOpen=null; S.placeRoute=route||null; S.clockEdit=null; scrollPageTop(); update();
  const h=$("main").querySelector("[data-ptitle]"); if (h) takeFocus(h, true);
}
function bindPlaceList(main){
  const nameEl=main.querySelector("[data-padd-name]");
  const add=()=>{
    const name=nameEl.value; if (!name.trim()) return;
    let id; tableChange(()=>{ id=Engine.addPlace(S.table, { name }).id; });
    // A new place the search would hide is shown anyway: clear it.
    if (!Engine.placeList(S.table, { q:S.placeQ||"" }).some(p=>p.id===id)){ S.placeQ=""; renderTable(); }
    const el=$("main").querySelector("[data-padd-name]"); if (el) el.focus();
  };
  main.querySelector("[data-padd]").onclick=add;
  nameEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  main.querySelector("[data-psearch]").oninput=ev=>{ S.placeQ=ev.target.value; main.querySelector("[data-placelist]").innerHTML=placeListHtml(S.table); bindPlaceCards(main); };
  bindPlaceCards(main);
}
function bindPlaceCards(main){
  main.querySelectorAll("[data-popen]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); openPlacePage(b.dataset.popen, null); });
  main.querySelectorAll("[data-pcard]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) openPlacePage(li.dataset.pcard, null); });
  bindClockLines(main);
}
function redrawCity(main){
  const g=Engine.gazetteer({ q:S.cityQ||"" });
  main.querySelector("[data-citypanels]").innerHTML=cityPanelsHtml(g);
  main.querySelector(".jump-row").innerHTML=cityChips(g).map(c=>`<button class="jump" data-jump="${esc(c.id)}">${esc(c.label)}</button>`).join("");
  // The entries shown, not the chips: one Territory can hold thirty of them.
  const k=main.querySelectorAll("[data-gentry]").length;
  const n=main.querySelector("[data-jumpcount]"); if (n) n.textContent=(S.cityQ||"").trim() ? `${k} ${k===1 ? "entry" : "entries"}` : "";
  bindCityBody(main);
}
function bindCityBody(main){
  main.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>jumpTo(b.dataset.jump));
  main.querySelectorAll("[data-gadd]").forEach(b=>b.onclick=()=>{
    const eid=b.dataset.gadd;
    tableChange(()=>{ Engine.addPlace(S.table, { from:eid }); }, false);
    redrawCity(main);
    const el=$("main").querySelector(attrSel("data-gopen", eid)); if (el) el.focus();
  });
  main.querySelectorAll("[data-gopen]").forEach(b=>b.onclick=()=>{
    const eid=b.dataset.gopen, p=placeRecords().find(x=>x.from && x.from.id===eid);
    if (p) openPlacePage(p.id, { kind:"city", sel:attrSel("data-gopen", eid) });
  });
  main.querySelectorAll("[data-gfadd]").forEach(b=>b.onclick=()=>{
    const eid=b.dataset.gfadd;
    tableChange(()=>{ Engine.addFaction(S.table, { from:eid }); }, false);
    redrawCity(main);
    const el=$("main").querySelector(attrSel("data-gfopen", eid)); if (el) el.focus();
  });
  main.querySelectorAll("[data-gfopen]").forEach(b=>b.onclick=()=>{
    const eid=b.dataset.gfopen, f=factionRecords().find(x=>x.from && x.from.id===eid);
    if (f) openFactionPage(f.id, { kind:"city", sel:attrSel("data-gfopen", eid) });
  });
}
function bindCityView(main){
  main.querySelector("[data-jumpfilter]").oninput=ev=>{ S.cityQ=ev.target.value; redrawCity(main); showFirstMatch(main, "[data-citypanels] > section"); };
  bindCityBody(main);
}
function bindPlacePage(main, p){
  const id=p.id, own=()=>placeRecords().find(x=>x.id===id) || p;
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); };
  const edit = f => tableChange(()=>Engine.editPlace(S.table, id, f), false);
  main.querySelectorAll("[data-pf]").forEach(el=>{
    const key=el.dataset.pf, fn=()=>{
      const was=own()[key];
      edit({ [key]:el.value });
      if (key==="name"){ const h=main.querySelector("[data-ptitle]"); if (h) h.textContent=Engine.placeTitle(S.table, own()); }
      // A Territory change redraws the Zone select: it lists that Territory's zones, and may have lost the one chosen.
      if (key==="territory" && own()[key]!==was){ renderTable(); focus('[data-pf="territory"]'); }
    };
    el.addEventListener("input", fn); el.addEventListener("change", fn);
  });
  main.querySelectorAll("[data-pground]").forEach(b=>b.onclick=()=>{
    const gid=b.dataset.pground, on=own().environment===gid ? null : gid;
    edit({ environment:on });
    main.querySelectorAll("[data-pground]").forEach(x=>{ const pressed=x.dataset.pground===on; x.classList.toggle("on", pressed); x.setAttribute("aria-pressed", String(pressed)); });
  });
  bindSiteProfile(main, id, own, focus);
  if (main.querySelector("[data-clkadd]")) bindClocks(main, siteOwner(p));
  bindFightLinks(main);
  main.querySelectorAll("[data-copen]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    S.tsection="cast"; S.castOpen=b.dataset.copen; S.backEnc=null; S.backSess=false; S.backClose=false; S.backCity={ kind:"place", id };
    S.castFrom=b.dataset.cwhere ? attrSel("data-cwhere", b.dataset.cwhere) : null; S.intAdd=null;
    scrollPageTop(); update(); focus("[data-cback]"); });
  bindClockLines(main);
  bindEdit(main, "place", id);
  const pback=main.querySelector("[data-pback]"); if (pback) pback.onclick=placeBack;
  const pdel=main.querySelector("[data-pdel]"); if (pdel) pdel.onclick=()=>{
    const title=Engine.placeTitle(S.table, own()), n=Engine.clocksOn(S.table, siteOwner(p)).length;
    askFirst({ title:`Delete ${title}?`, text:`Its page goes with it${n ? `, and its ${n} ${n===1 ? "clock" : "clocks"}` : ""}. Lines that named it keep its name, struck through.`, yes:"Delete",
      then(){
        S.placeOpen=null; S.placeRoute=null; S.clockEdit=null; S.cityView="places";
        tableChange(()=>Engine.removePlace(S.table, id));
        const el=$("main").querySelector("[data-padd-name]") || $("main").querySelector("[data-cityview][aria-pressed=true]"); if (el) el.focus();
      } });
  };
}

// ── Factions and clocks (Decisions 244–245) ─────────────────────────────
// The Factions view of the City tab, a faction's page and the clocks on it. State is on S: S.cityView
// "factions", S.factionOpen (a faction's id, or null), S.factionQ (the search), S.factionRoute (where its Back
// goes: null for the list, { kind:"city", sel }, or { kind:"member", ... } for the member's page it was opened
// from), S.clockEdit (the clock whose fields are open, view state only). Everything saves as typed, like a place.
// What is tied to a faction by affiliation is read from the cast every time and stored nowhere.
const FACTION_ATTENTION_LABELS = { neutral:"Neutral", aware:"Aware", active:"Active" };
// [step, the words on the button, the name a screen reader hears]: the book labels only the ends and the middle.
const FACTION_STANCE_STEPS = [[-2, "Hostile", "Hostile"], [-1, "", "One step toward Hostile"], [0, "Neutral", "Neutral"], [1, "", "One step toward Allied"], [2, "Allied", "Allied"]];
const stanceWord = s => s===-2 ? "Hostile" : s===0 ? "Neutral" : s===2 ? "Allied" : "";
const factionRecords = () => Array.isArray(S.table.factions) ? S.table.factions.filter(f=>f && typeof f==="object") : [];
const factionPageNow = () => S.tsection==="city" && S.factionOpen ? factionRecords().find(f=>f.id===S.factionOpen) || null : null;
const factionClocks = f => Engine.clocksOn(S.table, { kind:"faction", id:f.id });
function factionCardHtml(t, f){
  const bits=[Engine.FACTION_TYPE_LABELS[f.type], gazName(f.territory), stanceWord(f.stance)].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card cast-card place-card" data-fcard="${esc(f.id)}"><button class="cast-open" data-fcardopen="${esc(f.id)}">${esc(Engine.factionTitle(t, f))}</button>
    ${bits ? `<div class="roster-meta cast-meta">${bits}</div>` : ""}${clockLinesHtml(factionClocks(f))}</li>`;
}
function factionListHtml(t){
  if (!factionRecords().length) return emptyHtml("factions", true);
  const list=Engine.factionList(t, { q:S.factionQ||"" });
  return list.length ? `<ul class="roster-list">${list.map(f=>factionCardHtml(t, f)).join("")}</ul>` : `<p class="step-note">No faction matches.</p>`;
}
function factionsViewHtml(t){
  return `<div class="cast-filters"><label class="field"><span>Search</span><input type="search" data-fsearch placeholder="Search the crew's factions" autocomplete="off" value="${esc(S.factionQ||"")}"></label></div>
    <div data-factionlist>${factionListHtml(t)}</div>
    <div class="cast-add">
      <label class="field"><span>Name</span><input type="text" data-fadd-name placeholder="Who are they?" autocomplete="off"></label>
      <button class="btn primary" data-fadd>Add</button></div>`;
}
function factionBackTitle(){
  const r=S.factionRoute;
  return !r ? "Factions" : r.kind==="city" ? "The city" : routeTitle(r) || "Factions";
}
// A group of toggles, one pressed or none.
const factionToggleHtml = (attr, label, items, current) => `<div class="form-toggle int-kinds" role="group" aria-label="${esc(label)}">${items.map(([v, text, name])=>
  `<button type="button" ${attr}="${esc(v)}" class="${v===current ? "on" : ""}" aria-pressed="${v===current}"${name ? ` aria-label="${esc(name)}"` : ""}>${text ? esc(text) : `<span aria-hidden="true">·</span>`}</button>`).join("")}</div>`;
function factionKeysHtml(t, f){
  const keys=(Array.isArray(f.keyNpcs) ? f.keyNpcs : []).filter(l=>l && typeof l==="object");
  const listed=new Set(keys.map(l=>l.id));
  const cast=(t.cast||[]).filter(n=>n && !listed.has(n.id)).sort((a, b)=>String(a.name||"").toLowerCase().localeCompare(String(b.name||"").toLowerCase()));
  return `${keys.length ? `<ul class="int-list">${keys.map(l=>{ const r=Engine.linkName(t, l);
      return `<li class="int-line fac-key">${r.gone ? goneHtml(r.name) : `<button class="cast-open int-who" data-copen="${esc(l.id)}" data-cwhere="key|${esc(l.id)}">${esc(r.name)}</button>`}
        <button type="button" class="btn sm" data-fkeydel="${esc(l.id)}" aria-label="Remove ${esc(r.name)}">Remove</button></li>`; }).join("")}</ul>` : `<p class="step-note">No one yet.</p>`}
    <label class="field"><span>Add a key NPC</span><select data-fkeyadd><option value="">Pick someone</option>${cast.map(n=>`<option value="${esc(n.id)}">${esc(String(n.name||"").trim() || "Unnamed")}</option>`).join("")}</select></label>`;
}
function factionTipHtml(f, which){
  const list=which==="for" ? f.tippingFor : f.tippingAgainst, rows=Array.isArray(list) ? list : [];
  const name=which==="for" ? "For the crew" : "Against the crew";
  return `<h3 class="ref-sub">${name}</h3>${rows.length ? `<ul class="int-list">${rows.map((x, i)=>
      `<li class="int-line fac-tip"><input type="text" data-ftip="${which}|${i}" value="${esc(x)}" aria-label="${name}, line ${i+1}" autocomplete="off">
        <button type="button" class="btn sm" data-ftipdel="${which}|${i}" aria-label="Remove line ${i+1} of ${name}">Remove</button></li>`).join("")}</ul>` : ""}
    <p><button type="button" class="btn sm" data-ftipadd="${which}" aria-label="Add a line to ${name}">Add a line</button></p>`;
}
function clockHtml(c){
  const editing=S.clockEdit===c.id, full=c.filled>=c.segments, nm=String(c.name||"").trim() || "A clock";
  const fields=editing ? `<div class="cast-codex clock-fields">
      <label class="field"><span>Name</span><input type="text" data-kf="name" value="${esc(c.name)}" autocomplete="off"></label>
      <label class="field"><span>Segments</span><input type="number" step="1" min="2" max="12" inputmode="numeric" data-kf="segments" value="${esc(c.segments)}"></label>
    </div>
    <label class="field"><span>What advances it</span><textarea data-kf="advances">${esc(c.advances)}</textarea></label>
    <label class="field"><span>When it fills</span><textarea data-kf="whenFull">${esc(c.whenFull)}</textarea></label>
    <p class="clock-btns"><button type="button" class="btn danger" data-clkdel>Delete</button> <button type="button" class="btn" data-clkdone>Done</button></p>` : "";
  return `<div class="clock${full ? " full" : ""}" data-clock="${esc(c.id)}">
    <h3 class="clock-name" data-clockname tabindex="-1">${esc(nm)}</h3>
    <div class="clock-row"><div class="clock-boxes" aria-hidden="true">${clockBoxesHtml(c)}</div>
      <span class="clock-count" role="status">${c.filled} of ${c.segments}</span>
      <span class="clock-btns"><button type="button" class="btn sm clock-step" data-clkminus="${esc(c.id)}" aria-label="Take one off ${esc(nm)}"${c.filled<=0 ? " disabled" : ""}>−</button>
      <button type="button" class="btn sm clock-step" data-clkplus="${esc(c.id)}" aria-label="Add one to ${esc(nm)}"${full ? " disabled" : ""}>+</button>
      ${editing ? "" : `<button type="button" class="btn sm" data-clkedit aria-label="Edit ${esc(nm)}">Edit</button>`}</span></div>
    <p class="clock-full" data-clockfull${full ? "" : " hidden"}><strong>Full</strong>${c.whenFull.trim() ? ` · ${esc(c.whenFull)}` : ""}</p>
    ${fields}</div>`;
}
const clockBoxesHtml = c => Array.from({ length:c.segments }, (_, i)=>`<span class="clock-box${i<c.filled ? " on" : ""}"></span>`).join("");
// A line's boxes (TM4): the words already say the count, so a reader is told nothing twice.
const clockPipsHtml = c => `<span class="clock-pips" aria-hidden="true">${Array.from({ length:c.segments }, (_, i)=>`<i${i<c.filled ? ` class="on"` : ""}></i>`).join("")}</span>`;
// One clock as a line, "Ibarra's patience 4 of 6" with − and +, a full one reading Full (Decision 270). A card lists its clocks
// this way, and so does Next session's Close to full, where `owner` adds a link to whose it is. An ended encounter's are
// text with no buttons (252). The same words as a clock's own block and the Activity label, one number five times over.
function clockLineHtml(c, o={}){
  const nm=clockName(c), full=c.filled>=c.segments, id=esc(c.id);
  const link=o.owner ? ` · <button type="button" class="cast-open clock-owner" data-cown="${esc(o.owner.kind)}|${esc(o.owner.id)}">${esc(o.owner.name)}</button>` : "";
  return `<li class="clock-line${full ? " full" : ""}" data-cline="${id}"><span class="clock-line-t">${esc(nm)} <b class="clock-line-n" data-cline-n>${full ? "Full" : `${c.filled} of ${c.segments}`}</b>${link}${clockPipsHtml(c)}</span>${o.readOnly ? "" :
    `<span class="clock-btns"><button type="button" class="btn sm clock-step" data-clkminus="${esc(c.id)}" aria-label="Take one off ${esc(nm)}"${c.filled<=0 ? " disabled" : ""}>−</button><button type="button" class="btn sm clock-step" data-clkplus="${esc(c.id)}" aria-label="Add one to ${esc(nm)}"${full ? " disabled" : ""}>+</button></span>`}</li>`;
}
const clockLinesHtml = (clocks, o) => clocks.length ? `<ul class="int-list clock-lines">${clocks.map(c=>clockLineHtml(c, o)).join("")}</ul>` : "";
function bindClockLines(main){
  const clockById = id => (S.table.clocks||[]).find(x=>x && x.id===id);
  const paint = row => {
    const c=clockById(row.dataset.cline); if (!c) return;
    const full=c.filled>=c.segments;
    row.querySelector("[data-cline-n]").textContent = full ? "Full" : `${c.filled} of ${c.segments}`;
    row.querySelectorAll(".clock-pips i").forEach((pip, i)=>pip.classList.toggle("on", i<c.filled));
    row.classList.toggle("full", full);
    row.querySelector("[data-clkminus]").disabled=c.filled<=0; row.querySelector("[data-clkplus]").disabled=full;
  };
  const step = (row, by) => {
    const c=clockById(row.dataset.cline); if (!c) return;
    const now=Math.max(0, Math.min(c.segments, c.filled+by)); let r;
    tableChange(()=>{ r=Engine.editClock(S.table, c.id, { filled:now }); }, false, `${clockName(c)}: ${now} of ${c.segments}`);
    if (!r.ok){ notice(r.why); return; }
    main.querySelectorAll(attrSel("data-cline", c.id)).forEach(paint);   // every copy of the line says the same
    const plus=row.querySelector("[data-clkplus]"), minus=row.querySelector("[data-clkminus]");
    if (plus.disabled && by>0) minus.focus(); else if (minus.disabled && by<0) plus.focus();
  };
  main.querySelectorAll("[data-cline]").forEach(row=>{
    const plus=row.querySelector("[data-clkplus]"), minus=row.querySelector("[data-clkminus]");
    if (plus) plus.onclick=()=>step(row, 1);
    if (minus) minus.onclick=()=>step(row, -1);
  });
  // From a member's page a faction's clock opens its page with a route back here, on the link, as Key to does (Decision 244; S23).
  main.querySelectorAll("[data-cown]").forEach(b=>b.onclick=()=>{ const [kind, id]=b.dataset.cown.split("|");
    if (kind==="faction" && S.tsection==="cast" && S.castOpen){ const route=memberRoute(id); route.sel=attrSel("data-cown", b.dataset.cown); openFactionPage(id, route); }
    else openFound(kind, id); });
}
// The clocks an owner has, `owner` being { kind, id }, and the press that adds one. One piece on every page that owns clocks.
// An ended encounter's clocks (252): the stored values as text, with no buttons, so it is never bound.
function clockReadHtml(c){
  const full=c.filled>=c.segments, nm=String(c.name||"").trim() || "A clock";
  return `<div class="clock${full ? " full" : ""}" data-clock="${esc(c.id)}">
    <h3 class="clock-name" data-clockname tabindex="-1">${esc(nm)}</h3>
    <div class="clock-row"><div class="clock-boxes" aria-hidden="true">${clockBoxesHtml(c)}</div><span class="clock-count">${c.filled} of ${c.segments}</span></div>
    ${full ? `<p class="clock-full"><strong>Full</strong>${c.whenFull.trim() ? ` · ${esc(c.whenFull)}` : ""}</p>` : ""}</div>`;
}
function clocksHtml(owner, opts){
  if (opts && opts.readOnly){
    const list=Engine.clocksOn(S.table, owner);
    return list.length ? `<div data-fclocks>${list.map(clockReadHtml).join("")}</div>` : "";
  }
  return `<div data-fclocks>${Engine.clocksOn(S.table, owner).map(clockHtml).join("")}</div>
    <p><button type="button" class="btn sm" data-clkadd>Add a clock</button></p>`;
}
function bindClocks(main, owner){
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); };
  const clockEdit = (cid, o, label) => tableChange(()=>Engine.editClock(S.table, cid, o), false, label);
  const clockStep = (cid, by) => { const c=clockOf(cid); if (!c) return; const now=Math.max(0, Math.min(c.segments, c.filled+by)); clockEdit(cid, { filled:now }, `${String(c.name||"").trim() || "A clock"}: ${now} of ${c.segments}`); };
  const clockOf = cid => Engine.clocksOn(S.table, owner).find(c=>c.id===cid);
  const paintClock = cid => {
    const c=clockOf(cid), root=main.querySelector(attrSel("data-clock", cid)); if (!c || !root) return;
    const full=c.filled>=c.segments;
    root.querySelector(".clock-boxes").innerHTML=clockBoxesHtml(c);
    root.querySelector(".clock-count").textContent=`${c.filled} of ${c.segments}`;
    root.querySelector("[data-clkminus]").disabled=c.filled<=0;
    root.querySelector("[data-clkplus]").disabled=full;
    root.classList.toggle("full", full);
    const msg=root.querySelector("[data-clockfull]");
    msg.hidden=!full;
    msg.innerHTML=`<strong>Full</strong>${c.whenFull.trim() ? ` · ${esc(c.whenFull)}` : ""}`;
  };
  const redrawClocks = () => { main.querySelector("[data-fclocks]").innerHTML=Engine.clocksOn(S.table, owner).map(clockHtml).join(""); bindAll(); };
  const bindAll = () => main.querySelectorAll("[data-clock]").forEach(root=>{
    const cid=root.dataset.clock, q = sel => root.querySelector(sel);
    q("[data-clkplus]").onclick=()=>{ if (!clockOf(cid)) return; clockStep(cid, 1); paintClock(cid); if (q("[data-clkplus]").disabled) q("[data-clkminus]").focus(); };
    q("[data-clkminus]").onclick=()=>{ if (!clockOf(cid)) return; clockStep(cid, -1); paintClock(cid); if (q("[data-clkminus]").disabled) q("[data-clkplus]").focus(); };
    const ed=q("[data-clkedit]");
    if (ed) ed.onclick=()=>{ S.clockEdit=cid; redrawClocks(); focus(`${attrSel("data-clock", cid)} [data-kf="name"]`); };
    root.querySelectorAll("[data-kf]").forEach(el=>{
      const key=el.dataset.kf, fn=ev=>{
        if (key==="segments"){
          // Typing "12" passes through "1": only a whole number from 2 to 12 is taken, while typing or on leaving the field.
          const n=Number(el.value.trim());
          if (!(el.value.trim()!=="" && Number.isInteger(n) && n>=2 && n<=12)){
            // Writes nothing: a refused number must not reset the clock. Leaving the field puts back what is stored.
            if (ev.type==="change"){ const c=clockOf(cid); if (c) el.value=c.segments; }
            return;
          }
        }
        clockEdit(cid, { [key]:el.value });
        if (key==="name"){ const c=clockOf(cid); root.querySelector("[data-clockname]").textContent=c && c.name.trim() || "A clock"; }
        if (key==="segments" || key==="whenFull") paintClock(cid);
        if (key==="segments" && ev.type==="change"){ const c=clockOf(cid); if (c) el.value=c.segments; }
      };
      el.addEventListener("input", fn); el.addEventListener("change", fn);
    });
    const done=q("[data-clkdone]");
    if (done) done.onclick=()=>{ S.clockEdit=null; redrawClocks(); focus(`${attrSel("data-clock", cid)} [data-clkedit]`); };
    const del=q("[data-clkdel]");
    if (del) del.onclick=()=>{ tableChange(()=>Engine.removeClock(S.table, cid), false); S.clockEdit=null; redrawClocks(); focus("[data-clkadd]"); };
  });
  bindAll();
  main.querySelector("[data-clkadd]").onclick=()=>{
    let cid; tableChange(()=>{ cid=Engine.addClock(S.table, { on:owner, name:"New clock", segments:4 }).id; }, false);
    S.clockEdit=cid; redrawClocks();
    const el=$("main").querySelector(`${attrSel("data-clock", cid)} [data-kf="name"]`); if (el){ el.focus(); el.select(); }
  };
}
// A faction opens to read (Decision 271); Edit is today's form.
function factionPageHtml(f){
  return editingNow("faction", f.id) ? factionFormHtml(f) : factionReadHtml(f);
}
const factionBarHtml = (f, editing) => `<div class="tbl-bar scroll-row" data-row="tblbar">${editing ? doneBtnHtml("faction", f.id, Engine.factionTitle(S.table, f)) : `<button class="btn sm" data-fback>Back to ${esc(factionBackTitle())}</button>`}</div>`;
function factionReadHtml(f){
  const t=S.table, entry=Engine.gazetteerEntry(f.from && f.from.id), title=Engine.factionTitle(t, f), tied=Engine.factionAffiliated(t, f.id);
  const summary=[Engine.FACTION_TYPE_LABELS[f.type], gazName(f.territory), stanceWord(f.stance)].filter(Boolean).join(" · ");
  const keys=(Array.isArray(f.keyNpcs) ? f.keyNpcs : []).filter(l=>l && typeof l==="object");
  const tips = (label, list) => { const rows=(Array.isArray(list) ? list : []).filter(x=>String(x||"").trim()); return rows.length ? `<h3 class="ref-sub">${label}</h3><ul class="int-list">${rows.map(x=>`<li class="int-line">${esc(x)}</li>`).join("")}</ul>` : ""; };
  const tipping=tips("For the crew", f.tippingFor) + tips("Against the crew", f.tippingAgainst);
  const clocks=factionClocks(f);
  return `${factionBarHtml(f, false)}
    ${recHeadHtml(`<h1 class="step-title tbl-title cast-title" data-ftitle tabindex="-1">${esc(title)}</h1>`, "faction", f.id, title)}
    ${summary ? `<p class="dos-sum">${esc(summary)}</p>` : ""}
    ${proseHtml("What they want", f.wants)}
    ${clocks.length ? `<h2 class="cast-h sec-h">Clocks</h2>${clockLinesHtml(clocks)}` : ""}
    ${keys.length ? `<h2 class="cast-h sec-h">Key NPCs</h2><div data-fkeys><ul class="int-list">${keys.map(l=>{ const r=Engine.linkName(t, l);
      return `<li class="int-line fac-key">${r.gone ? goneHtml(r.name) : `<button class="cast-open int-who" data-copen="${esc(l.id)}" data-cwhere="key|${esc(l.id)}">${esc(r.name)}</button>`}</li>`; }).join("")}</ul></div>` : ""}
    ${proseHtml("Resources & reach", f.reach)}${proseHtml("Base", f.base)}
    ${tipping ? `<h2 class="cast-h sec-h">Tipping points</h2>${tipping}` : ""}
    ${f.attention ? proseHtml("Attention", FACTION_ATTENTION_LABELS[f.attention] || f.attention) : ""}
    ${proseHtml("Notes", f.notes)}
    ${tied.length ? `<h2 class="cast-h sec-h">Tied by affiliation</h2><ul class="int-list">${tied.map(n=>
      `<li class="int-line"><button class="cast-open int-who" data-copen="${esc(n.id)}" data-cwhere="aff|${esc(n.id)}">${esc(String(n.name||"").trim() || "Unnamed")}</button></li>`).join("")}</ul>` : ""}
    ${entry && entry.summary ? `<h2 class="cast-h sec-h">From the book</h2><p class="city-sum">${esc(entry.summary)}</p>` : ""}`;
}
function factionFormHtml(f){
  const t=S.table, entry=Engine.gazetteerEntry(f.from && f.from.id), g=Engine.gazetteer({});
  const opt=(value, name, on) => `<option value="${esc(value)}"${on ? " selected" : ""}>${esc(name)}</option>`;
  const terr=g.territories.find(r=>r.entry.id===f.territory);
  const unknownT=f.territory && !terr ? opt(f.territory, f.territory, true) : "";
  const tied=Engine.factionAffiliated(t, f.id), title=Engine.factionTitle(t, f);
  return `${factionBarHtml(f, true)}
    <h1 class="step-title tbl-title cast-title" data-ftitle tabindex="-1">${esc(title)}</h1>
    <label class="field"><span>Name</span><input type="text" data-ff="name" value="${esc(f.name)}" placeholder="${esc(entry ? entry.name : f.from && f.from.name || "Who are they?")}" autocomplete="off"></label>
    <div class="tag-choice"><span>Type</span><div data-ftypes>${factionToggleHtml("data-ftype", "Type", Engine.FACTION_TYPES.map(k=>[k, Engine.FACTION_TYPE_LABELS[k], ""]), f.type)}</div></div>
    <div class="cast-codex">
      <label class="field"><span>Territory</span><select data-ff="territory"><option value=""${!f.territory ? " selected" : ""}>None</option>${g.territories.map(r=>opt(r.entry.id, r.entry.name, r.entry.id===f.territory)).join("")}${unknownT}</select></label>
      <label class="field"><span>Base</span><input type="text" data-ff="base" value="${esc(f.base)}" autocomplete="off"></label>
    </div>
    <h2 class="cast-h sec-h">Key NPCs</h2>
    <div data-fkeys>${factionKeysHtml(t, f)}</div>
    <label class="field"><span>What they want</span><textarea data-ff="wants">${esc(f.wants)}</textarea></label>
    <label class="field"><span>Resources &amp; reach</span><textarea data-ff="reach">${esc(f.reach)}</textarea></label>
    <h2 class="cast-h sec-h">Tipping points</h2>
    <div data-ftipgroup="for">${factionTipHtml(f, "for")}</div>
    <div data-ftipgroup="against">${factionTipHtml(f, "against")}</div>
    <div class="tag-choice"><span>Stance</span><div data-fstances>${factionToggleHtml("data-fstance", "Stance", FACTION_STANCE_STEPS.map(([v, text, name])=>[String(v), text, name]), f.stance===null ? "" : String(f.stance))}</div></div>
    <div class="tag-choice"><span>Attention</span><div data-fattns>${factionToggleHtml("data-fattn", "Attention", Engine.FACTION_ATTENTION.map(k=>[k, FACTION_ATTENTION_LABELS[k], ""]), f.attention)}</div></div>
    <label class="field"><span>Notes</span><textarea data-ff="notes" placeholder="What the crew should remember about them.">${esc(f.notes)}</textarea></label>
    ${entry && entry.summary ? `<h2 class="cast-h sec-h">From the book</h2><p class="city-sum">${esc(entry.summary)}</p>` : ""}
    ${tied.length ? `<h2 class="cast-h sec-h">Tied by affiliation</h2><ul class="int-list">${tied.map(n=>
      `<li class="int-line"><button class="cast-open int-who" data-copen="${esc(n.id)}" data-cwhere="aff|${esc(n.id)}">${esc(String(n.name||"").trim() || "Unnamed")}</button></li>`).join("")}</ul>` : ""}
    <h2 class="cast-h sec-h">Clocks</h2>
    ${clocksHtml({ kind:"faction", id:f.id })}
    <p class="cast-delete"><button class="btn danger" data-fdel>Delete</button></p>`;
}
// Opened from a member's page: the page as it was, so Back returns there, on the link (Decision 244).
function memberRoute(key){
  return { kind:"member", key, tsection:S.tsection, castOpen:S.castOpen, castView:S.castView, castFrom:S.castFrom, backEnc:S.backEnc, backSess:S.backSess,
    backClose:S.backClose, backCity:S.backCity, placeOpen:S.placeOpen, placeRoute:S.placeRoute, sessOpen:S.sessOpen, castQ:S.castQ, closeView:S.closeOut ? S.closeOut.view : false,
    factionOpen:S.factionOpen, factionRoute:S.factionRoute, cityView:S.cityView };
}
function castKeyToHtml(n){
  const of=Engine.factionsKeyFor(S.table, n.id);
  return of.length ? `<h2 class="cast-h sec-h">Key to</h2><p class="step-note">The factions that count them as a key NPC.</p><ul class="int-list">${of.map(f=>
    `<li class="int-line"><button class="cast-open int-who" data-fopen="${esc(f.id)}">${esc(Engine.factionTitle(S.table, f))}</button></li>`).join("")}</ul>` : "";
}
function openFactionPage(id, route){
  S.factionOpen=id; S.factionRoute=route||null; S.placeOpen=null; S.clockEdit=null; S.cityView="factions"; S.tsection="city";
  scrollPageTop(); update();
  const h=$("main").querySelector("[data-ftitle]"); if (h) takeFocus(h, true);
}
function factionBack(){
  const r=S.factionRoute, id=S.factionOpen, focus=sel=>{ const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  S.factionOpen=null; S.factionRoute=null; S.clockEdit=null;
  if (r && r.kind==="member"){
    Object.assign(S, { tsection:r.tsection, castOpen:r.castOpen, castView:r.castView, castFrom:r.castFrom, backEnc:r.backEnc, backSess:r.backSess, backClose:r.backClose,
      backCity:r.backCity||null, placeOpen:r.placeOpen||null, placeRoute:r.placeRoute||null, sessOpen:r.sessOpen, castQ:r.castQ });
    S.factionOpen=r.factionOpen||null; S.factionRoute=r.factionRoute||null; if (r.cityView) S.cityView=r.cityView;
    if (S.closeOut) S.closeOut.view=r.closeView;
    scrollPageTop(); update();
    const link=$("main").querySelector(r.sel || attrSel("data-fopen", r.key));
    if (link) link.focus(); else { const h=$("main").querySelector("h1"); if (h) takeFocus(h, true); }
    return;
  }
  S.tsection="city"; scrollPageTop();
  if (r && r.kind==="city"){ S.cityView="city"; update(); focus(r.sel) || focus('[data-cityview="city"]'); return; }
  S.cityView="factions"; update();
  focus(attrSel("data-fcardopen", id)) || focus("[data-fadd-name]") || focus('[data-cityview="factions"]');
}
function bindFactionList(main){
  const nameEl=main.querySelector("[data-fadd-name]");
  const add=()=>{
    const name=nameEl.value; if (!name.trim()) return;
    let id; tableChange(()=>{ id=Engine.addFaction(S.table, { name }).id; });
    if (!Engine.factionList(S.table, { q:S.factionQ||"" }).some(f=>f.id===id)){ S.factionQ=""; renderTable(); }
    const el=$("main").querySelector("[data-fadd-name]"); if (el) el.focus();
  };
  main.querySelector("[data-fadd]").onclick=add;
  nameEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  main.querySelector("[data-fsearch]").oninput=ev=>{ S.factionQ=ev.target.value; main.querySelector("[data-factionlist]").innerHTML=factionListHtml(S.table); bindFactionCards(main); };
  bindFactionCards(main);
}
function bindFactionCards(main){
  main.querySelectorAll("[data-fcardopen]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); openFactionPage(b.dataset.fcardopen, null); });
  main.querySelectorAll("[data-fcard]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) openFactionPage(li.dataset.fcard, null); });
  bindClockLines(main);
}
function bindFactionPage(main, f){
  const id=f.id, own=()=>factionRecords().find(x=>x.id===id) || f;
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); };
  const edit = o => tableChange(()=>Engine.editFaction(S.table, id, o), false);
  main.querySelectorAll("[data-ff]").forEach(el=>{
    const key=el.dataset.ff, fn=()=>{
      edit({ [key]:el.value });
      if (key==="name"){ const h=main.querySelector("[data-ftitle]"); if (h) h.textContent=Engine.factionTitle(S.table, own()); }
    };
    el.addEventListener("input", fn); el.addEventListener("change", fn);
  });
  // A group of toggles: the pressed one is cleared by a second press; only that group repaints.
  const toggles = (attr, key, parse) => main.querySelectorAll(`[${attr}]`).forEach(b=>b.onclick=()=>{
    const v=parse(b.getAttribute(attr)), was=own()[key], on=was===v ? null : v;
    const old=main.querySelector(`[${attr}].on`), from=old && old.getBoundingClientRect();   // read before the repaint
    edit({ [key]:on });
    main.querySelectorAll(`[${attr}]`).forEach(x=>{ const pressed=on!==null && parse(x.getAttribute(attr))===on; x.classList.toggle("on", pressed); x.setAttribute("aria-pressed", String(pressed)); });
    // A first choice, or a cleared one, has nothing to slide from.
    if (old && on!==null && was!==null && old!==b) toggleSlide(old, b, from);
  });
  toggles("data-ftype", "type", v=>v);
  toggles("data-fstance", "stance", v=>Number(v));
  toggles("data-fattn", "attention", v=>v);
  bindFightLinks(main);
  const bindKeys = () => {
    const box=main.querySelector("[data-fkeys]"); if (!box) return;
    box.querySelectorAll("[data-copen]").forEach(b=>b.onclick=ev=>openMember(ev, b));
    box.querySelectorAll("[data-fkeydel]").forEach(b=>b.onclick=()=>{ edit({ removeKey:b.dataset.fkeydel }); redrawKeys(); focus("[data-fkeyadd]"); });
    const sel=box.querySelector("[data-fkeyadd]");
    if (sel) sel.addEventListener("change", ()=>{ if (!sel.value) return; edit({ addKey:sel.value }); redrawKeys(); focus("[data-fkeyadd]"); });
  };
  const redrawKeys = () => { main.querySelector("[data-fkeys]").innerHTML=factionKeysHtml(S.table, own()); bindKeys(); };
  const openMember = (ev, b) => { ev.stopPropagation();
    S.tsection="cast"; S.castOpen=b.dataset.copen; S.backEnc=null; S.backSess=false; S.backClose=false; S.backCity={ kind:"faction", id };
    S.castFrom=b.dataset.cwhere ? attrSel("data-cwhere", b.dataset.cwhere) : null; S.intAdd=null;
    scrollPageTop(); update(); focus("[data-cback]"); };
  bindKeys();
  main.querySelectorAll(".int-list [data-copen]").forEach(b=>{ if (!b.closest("[data-fkeys]")) b.onclick=ev=>openMember(ev, b); });
  // Tipping points: typed lines, added and removed one at a time.
  const tipKey = which => which==="for" ? "tippingFor" : "tippingAgainst";
  const bindTips = which => {
    const box=main.querySelector(`[data-ftipgroup="${which}"]`); if (!box) return;
    box.querySelectorAll("[data-ftip]").forEach(el=>{
      const i=+el.dataset.ftip.split("|")[1], fn=()=>{ const list=[...own()[tipKey(which)]]; list[i]=el.value; edit({ [tipKey(which)]:list }); };
      el.addEventListener("input", fn); el.addEventListener("change", fn);
    });
    box.querySelectorAll("[data-ftipdel]").forEach(b=>b.onclick=()=>{
      const i=+b.dataset.ftipdel.split("|")[1], list=[...own()[tipKey(which)]]; list.splice(i, 1);
      edit({ [tipKey(which)]:list }); redrawTips(which);
      focus(`[data-ftip="${which}|${Math.min(i, list.length-1)}"]`); if (!list.length) focus(`[data-ftipadd="${which}"]`);
    });
    box.querySelector("[data-ftipadd]").onclick=()=>{
      const list=[...own()[tipKey(which)], ""]; edit({ [tipKey(which)]:list }); redrawTips(which); focus(`[data-ftip="${which}|${list.length-1}"]`);
    };
  };
  const redrawTips = which => { main.querySelector(`[data-ftipgroup="${which}"]`).innerHTML=factionTipHtml(own(), which); bindTips(which); };
  bindTips("for"); bindTips("against");
  if (main.querySelector("[data-clkadd]")) bindClocks(main, { kind:"faction", id });
  bindClockLines(main);
  bindEdit(main, "faction", id);
  const fback=main.querySelector("[data-fback]"); if (fback) fback.onclick=factionBack;
  const fdel=main.querySelector("[data-fdel]"); if (fdel) fdel.onclick=()=>{
    const title=Engine.factionTitle(S.table, own()), n=factionClocks(own()).length;
    askFirst({ title:`Delete ${title}?`, text:`Its page goes with it${n ? `, and its ${n} ${n===1 ? "clock" : "clocks"}` : ""}. Key NPCs stay in the cast.`, yes:"Delete",
      then(){
        S.factionOpen=null; S.factionRoute=null; S.clockEdit=null; S.cityView="factions";
        tableChange(()=>Engine.removeFaction(S.table, id));
        const el=$("main").querySelector("[data-fadd-name]") || $("main").querySelector("[data-cityview][aria-pressed=true]"); if (el) el.focus();
      } });
  };
}

// ── Sessions and threads (Decisions 203–204) ───────────────────────────
// State is on S: S.sessOpen (a session's id, or null for the tab), S.threadAdd
// (the add field's text), and which Threads rows have their More open. Every
// field saves as it's typed, like a note, with no draft kept anywhere else.
const JOURNAL = [
  ["happened", "What happened", "Major events · Key decisions made by the PCs"],
  ["fallout", "Consequences and fallout", "Immediate consequences · Unresolved outcomes · Who was affected? · Escalations in motion"],
  ["threads", "New threads", "Open hooks · Player interests · Questions raised"],
  ["impact", "Faction and city impact", "Faction shifts · City-level changes"],
  ["reflection", "Session close reflection", "What worked well? · What felt slow or unclear?"],
  ["seed", "Seed for next session", "Situation · Likely turning point · Possible escalation"]];
const THREAD_STATUS_LABELS = { open:"Open", resolved:"Resolved", dropped:"Dropped" };
function sessOpenNow(){ return S.sessOpen ? (S.table.sessions||[]).find(s=>s.id===S.sessOpen) || null : null; }
const threadTitle = h => String(h.title||"").trim() || "Untitled";
const sessionById = id => id ? (S.table.sessions||[]).find(s=>s.id===id) || null : null;
// A session with a number or a name says which; with neither it's just "Session", and a screen says "this session" instead.
const sessionNamed = s => Engine.sessionTitle(s)!=="Session";
// One line for a session: its number, day, who came and how long.
function sessionLine(s){
  return [ Engine.sessionTitle(s), s.date ? dayText(s.date) : "", (s.present||[]).join(", "), typeof s.hours==="number" ? hoursText(s.hours) : "" ].filter(Boolean).join(" · ");
}
// The crew as buttons (Decision 262): a button per active seat with a name, in the Players tab's order
// (Engine.seatPicks), then Add a player for anyone else. Which seat a name answers to is the engine's alone.
function crewAddHtml(open, tog){
  return `<button type="button" class="btn crew-add" ${tog} aria-expanded="${open}">Add a player</button>`;
}
function crewFieldHtml(field, go, listId="sess-crew", names=sessionCrewNames(S.table)){
  return `<div class="cast-add crew-field"><label class="field"><span>Name</span><input type="text" ${field} list="${listId}" autocomplete="off"></label>
    <button type="button" class="btn" ${go}>Add</button></div>${datalistHtml(listId, names)}`;
}
// One picker for the crew (Decisions 262, 310): Who was there, and a line's Crew in the add row and in Edit. `o` says what it is a picker of:
// { key (which one's Add a player field is open, on S.crewAdd), label, names() (the list now), save(list) (true when it kept it),
//   after() (runs once saved), list (the Add a player field's datalist id), choices() (its names) }.
// A seat's button is pressed while a name in the list answers to it; any other name follows as a pressed button of its own.
// A press adds the seat's name, or takes off every name that answers to it, and never rewrites a name the GM typed.
const crewBoxSel = key => `[data-crew-box]${attrSel("data-crew-key", key)}`;
function crewPickHtml(o){
  const t=S.table, present=o.names(), picks=Engine.seatPicks(t, present), tags=new Set(picks.map(p=>p.tag));
  const seen=new Set(), others=present.filter(n=>{ const k=foldName(n); if (!k || seen.has(k)) return false; seen.add(k); return !tags.has(Engine.seatFor(t, n)); });
  const open=S.crewAdd===o.key, mark=`<span class="crew-mark" aria-hidden="true">✓</span> `;
  return `<div class="field crew-who" data-crew-box data-crew-key="${esc(o.key)}"><span class="crew-label">${esc(o.label)}</span>
    <div class="crew-btns" role="group" aria-label="${esc(o.label)}">${picks.map(p=>`<button type="button" class="btn crew-btn${p.in ? " on" : ""}" data-crew-seat="${esc(p.tag)}" aria-pressed="${p.in}">${p.in ? mark : ""}${esc(p.name)}</button>`).join("")}${others.map(n=>`<button type="button" class="btn crew-btn on" data-crew-name="${esc(n)}" aria-pressed="true">${mark}${esc(n)}</button>`).join("")}${crewAddHtml(open, "data-crew-add")}</div>
    ${open ? crewFieldHtml("data-crew-input", "data-crew-go", o.list, o.choices()) : ""}</div>`;
}
// Binds the picker `o` describes, wherever it is drawn on the page.
function bindCrewPick(main, o){
  const box=main.querySelector(`[data-crew-box]${attrSel("data-crew-key", o.key)}`); if (!box) return;
  const foc=sel=>{ const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; }, mine=`[data-crew-box]${attrSel("data-crew-key", o.key)}`;
  const draw=()=>{ box.outerHTML=crewPickHtml(o); bindCrewPick($("main"), o); };
  const has=(list, n)=>list.some(x=>foldName(x)===foldName(n));
  const finish=sel=>{ if (o.after) o.after(); draw(); foc(sel); };
  const addName=()=>{
    const input=box.querySelector("[data-crew-input]"), names=input ? splitList(input.value, /,/) : []; if (!names.length){ if (input) input.focus(); return; }
    const present=o.names(), list=present.slice();
    // A comma separates names, as the old field did. A name already there, or answering to a seat already pressed, is skipped.
    for (const name of names){
      const seat=Engine.seatFor(S.table, name);
      if (has(list, name) || (seat && Engine.seatPicks(S.table, list).some(p=>p.tag===seat && p.in))) continue;
      list.push(name);
    }
    if (list.length===present.length){ notice("Already in."); input.focus(); return; }
    if (o.save(list)) finish(`${mine} [data-crew-input]`); else input.focus();
  };
  box.onclick=ev=>{
    const b=ev.target.closest("button"); if (!b || !box.contains(b)) return;
    const t=S.table, present=o.names();
    if ("crewSeat" in b.dataset){
      const tag=b.dataset.crewSeat, p=Engine.seatPicks(t, present).find(x=>x.tag===tag); if (!p) return;
      const list=p.in ? present.filter(n=>Engine.seatFor(t, n)!==tag) : has(present, p.name) ? present : present.concat([p.name]);
      if (o.save(list)) finish(`${mine} [data-crew-seat="${tag}"]`);
    } else if ("crewName" in b.dataset){
      const at=[...box.querySelectorAll(".crew-btns button")].indexOf(b);
      if (o.save(present.filter(n=>foldName(n)!==foldName(b.dataset.crewName)))){
        if (o.after) o.after(); draw();
        const all=$("main").querySelectorAll(`${mine} .crew-btns button`); (all[at] || all[all.length-1]).focus(); }
    } else if ("crewAdd" in b.dataset){
      S.crewAdd=S.crewAdd===o.key ? null : o.key; draw(); foc(S.crewAdd ? `${mine} [data-crew-input]` : `${mine} [data-crew-add]`);
    } else if ("crewGo" in b.dataset) addName();
  };
  box.onkeydown=ev=>{ if (ev.key==="Enter" && ev.target.matches("[data-crew-input]")){ ev.preventDefault(); addName(); } };
}
// Who was there (a session's page and its close-out): the picker over a session's `present`. `after` runs once it's saved (the close-out redraws its lists).
function whoPicker(id, key, after){
  const cur=()=>sessionById(id);
  return { key, label:"Who was there", list:"sess-crew", choices:()=>sessionCrewNames(S.table), after,
    names:()=>{ const s=cur(); return s && Array.isArray(s.present) ? s.present : []; },
    save:list=>{ let r; tableChange(()=>{ r=Engine.editSession(S.table, id, { present:list }); }, false); if (!r.ok){ notice(r.why); return false; } return true; } };
}
const whoHtml = (s, key) => crewPickHtml(whoPicker(s.id, key));
const bindWho = (main, id, key, after) => bindCrewPick(main, whoPicker(id, key, after));
// Every crew name the table knows, spelled as first written, for the Add a player fields.
function sessionCrewNames(t){
  const seen=new Map(), add = n => { const k=String(n||"").trim(); if (k && !seen.has(k.toLowerCase())) seen.set(k.toLowerCase(), k); };
  Engine.crewView(t, {}).forEach(g=>add(g.name));
  (t.sessions||[]).forEach(s=>(s.present||[]).forEach(add));
  (t.encounters||[]).forEach(e=>(e.rows||[]).forEach(r=>{ if (r && r.kind==="pc") add(r.name); }));
  // The seats' names lead (Decision 254); the rest follow, as before.
  const byName=(a, b)=>a.toLowerCase().localeCompare(b.toLowerCase()), lead=namesSeatsFirst(t, []), led=new Set(lead.map(n=>n.toLowerCase()));
  return [...lead.sort(byName), ...[...seen.values()].filter(n=>!led.has(n.toLowerCase())).sort(byName)];
}
// Close to full (Decision 270): every clock within two of full, any owner or none, nearest first, with − and +. The clocks no page
// shows (an ownerless one) live here. Read from the engine on every draw.
function nearFullHtml(t){
  const near=Array.from(Engine.clocksNearFull(t));
  return near.length ? `<h3 class="next-h" tabindex="-1" data-near-h>Close to full</h3><ul class="int-list clock-lines near-list">${near.map(e=>clockLineHtml(e.clock, { owner:e.owner })).join("")}</ul>` : "";
}
function nextSessionHtml(t){
  const n=Engine.nextSession(t), near=nearFullHtml(t);
  if (!(t.sessions||[]).length && !(t.threads||[]).length)
    return near ? `<div class="next-session">${near}</div>`
      : emptyHtml("sessions", true);
  const open = h => `<button type="button" class="cast-open" data-thopen="${esc(h.id)}">${esc(threadTitle(h))}</button>`;
  if (!n.current && !n.open.length && !n.seed && !n.unbuilt.length)
    return near ? `<div class="next-session">${near}</div>`
      : `<p class="step-note">${n.last ? "Nothing open, and last session set nothing up." : "Nothing open yet."}</p>`;
  return `<div class="next-session">
    ${near}
    ${n.current ? `<p class="next-current"><span class="next-tag">Current</span> ${open(n.current)}</p>` : ""}
    ${n.open.length ? `<h3 class="next-h">Still open</h3><ul class="int-list next-list">${n.open.map(h=>`<li>${open(h)}</li>`).join("")}</ul>` : ""}
    ${n.seed ? `<h3 class="next-h">Last session set up</h3>
      <p><button type="button" class="cast-open" data-sopen="${esc(n.last.id)}">${esc(sessionLine(n.last))}</button></p>
      <p class="next-seed">${esc(n.seed)}</p>` : ""}
    ${n.unbuilt.length ? `<h3 class="next-h">Met last session, no stat block yet</h3><ul class="int-list next-list">${n.unbuilt.map(m=>
      `<li><button type="button" class="cast-open int-who" data-copen="${esc(m.id)}" data-cwhere="met|${esc(m.id)}">${esc(m.name.trim() || "Unnamed")}</button></li>`).join("")}</ul>` : ""}
  </div>`;
}
// A thread reads as its title with Make current or Current; Edit turns the row into its fields (Decision 271).
function threadRowHtml(h){
  const id=esc(h.id), open=h.status==="open", sessions=Engine.sessionList(S.table);
  if (editingNow("thread", h.id)) return `<li class="thread-row editing" data-thread="${id}">
    <div class="thread-main">
      <input type="text" data-thtitle="${id}" value="${esc(h.title)}" placeholder="Name the thread" aria-label="Thread title" autocomplete="off">
      <select data-thstatus="${id}" aria-label="Status">${Object.keys(THREAD_STATUS_LABELS).map(k=>`<option value="${k}"${k===h.status?" selected":""}>${THREAD_STATUS_LABELS[k]}</option>`).join("")}</select>
      ${open ? "" : `<select data-thclosed="${id}" aria-label="Closed in"><option value="">Closed in…</option>${sessions.map(s=>
        `<option value="${esc(s.id)}"${s.id===h.closed?" selected":""}>${esc(sessionLine(s))}</option>`).join("")}</select>`}
    </div>
    <label class="field"><span>Notes</span><textarea data-thnotes="${id}" placeholder="What's known, who's involved.">${esc(h.notes)}</textarea></label>
    <p class="note-acts">${doneBtnHtml("thread", h.id, threadTitle(h))} <button type="button" class="btn sm danger" data-thdel="${id}">Delete</button></p></li>`;
  const notes=String(h.notes||"").trim(), more=!!notes && !!(S.threadMore && S.threadMore[h.id]);
  const name = notes ? `<button type="button" class="cast-open thread-name" data-thname="${id}" aria-expanded="${more}">${esc(threadTitle(h))}</button>`
    : `<b class="thread-name" data-thname="${id}" tabindex="-1">${esc(threadTitle(h))}</b>`;
  return `<li class="thread-row" data-thread="${id}">
    <div class="thread-main">${name}
      ${open ? "" : `<span class="tag plain">${esc(THREAD_STATUS_LABELS[h.status] || h.status)}</span>`}
      ${open ? `<button type="button" class="btn sm thread-cur${h.current?" on":""}" data-thcur="${id}" aria-pressed="${h.current}">${h.current ? "Current" : "Make current"}</button>` : ""}
      ${editBtnHtml("thread", h.id, threadTitle(h))}
    </div>
    ${more ? `<p class="dos-p thread-notes">${esc(h.notes)}</p>` : ""}</li>`;
}
function threadsHtml(t){
  const all=Engine.threadList(t), open=all.filter(h=>h.status==="open"), shut=all.filter(h=>h.status!=="open");
  return `<h2 class="cast-h sec-h" tabindex="-1" data-threads-h>Threads</h2>
    ${open.length ? `<ul class="int-list">${open.map(threadRowHtml).join("")}</ul>` : all.length ? "" : emptyHtml("threads")}
    ${shut.length ? `<details class="thread-shut" data-thshut${S.threadsShut?" open":""}><summary>Closed (${shut.length})</summary><ul class="int-list">${shut.map(threadRowHtml).join("")}</ul></details>` : ""}
    <div class="cast-add thread-add">
      <label class="field"><span>New thread</span><input type="text" data-thadd value="${esc(S.threadAdd||"")}" placeholder="What's still open?" autocomplete="off"></label>
      <div class="thread-btns"><button type="button" class="btn primary" data-thadd-btn>Add</button> <button type="button" class="btn" data-crankjob>CRANK job</button></div></div>`;
}
function sessionsTabHtml(t){
  const list=Engine.sessionList(t), live=Engine.openSession(t);
  // While a session is open, the first thing says so, with the way in (S23, GQ65); the list marks the same one.
  const openLine = live ? `<p class="sess-live" data-sess-live><b>${esc(Engine.sessionTitle(live))} is open</b> <button type="button" class="btn sm" data-sopen="${esc(live.id)}" aria-label="Open ${esc(Engine.sessionTitle(live))}">Open</button></p>` : "";
  return `${openLine}<h2 class="cast-h sec-h" tabindex="-1">Next session</h2>${nextSessionHtml(t)}
    ${threadsHtml(t)}
    <h2 class="cast-h sec-h" tabindex="-1">Sessions</h2>
    ${coTotalsHtml(t)}
    ${list.length ? `<ul class="roster-list sess-list">${list.map(s=>
      `<li class="sess-item"><button type="button" class="cast-open sess-open" data-sopen="${esc(s.id)}">${esc(sessionLine(s))}</button>${live && live.id===s.id ? ` <span class="tag plain">Open</span>` : ""}</li>`).join("")}</ul>`
      : emptyHtml("sessionsList")}
    <p><button type="button" class="btn primary" data-snew>New session</button></p>`;
}
function sessionInteractionHtml(t, x, offered){
  return `<li class="int-line" data-sline="${esc(x.id)}">${sentenceHtml(t, x, { where:`sess|${x.id}` })}${offered ? ` <button type="button" class="btn sm" data-sadd="${esc(x.id)}">Add to this session</button>` : ""}</li>`;
}
// What was jotted in this session (Decision 208): the text, then the title when it has one.
function jottedHtml(s){
  const jots=Engine.sessionNotes(S.table, s.id);
  return jots.length ? `<h2 class="cast-h sec-h">Jotted</h2><ul class="int-list">${jots.map(n=>{
    const text=n.text.trim(), title=n.title.trim();
    return `<li class="int-line"><button type="button" class="cast-open" data-jotopen="${esc(n.id)}">${esc(text || title || "Untitled note")}${text && title ? ` <span class="int-kind">${esc(title)}</span>` : ""}</button></li>`; }).join("")}</ul>` : "";
}
// ── A session as Markdown (Decision 305) ───────────────────────────────
// Built from the page's own functions, so a line in the file is the line on the page: the HTML they return is read back as
// text, with <strong> and <em> as ** and *. Nothing here writes a sentence of its own but the section labels.
function mdOfHtml(html){
  const box=document.createElement("div"); box.innerHTML=html;
  const kids = n => Array.from(n.childNodes).map(walk).join("");
  const walk = n => n.nodeType===3 ? n.nodeValue : n.nodeType!==1 ? "" : n.tagName==="STRONG" ? `**${kids(n)}**` : n.tagName==="EM" ? `*${kids(n)}*` : kids(n);
  return kids(box).replace(/\s+/g, " ").trim();
}
// A line that would start a Markdown block by accident is escaped at its start.
const mdSafe = t => t.replace(/^([#>])/, "\\$1").replace(/^(\d+)([.)])/, "$1\\$2");
// A typed part, one bullet a line. A line already bulleted keeps one bullet and its leading spaces, so an outline stays nested.
function mdBullets(text){
  return String(text||"").split(/\r?\n/).map(l=>{
    const m=/^(\s*)[-*\u2022]\s+(.*)$/.exec(l), lead=m ? m[1] : "", body=(m ? m[2] : l).trim();
    return body ? `${lead}- ${mdSafe(body)}` : "";
  }).filter(Boolean);
}
function sessionMarkdown(s){
  const t=S.table, one = x => String(x||"").replace(/\s+/g, " ").trim(), out=[`# ${one(Engine.sessionTitle(s))}`];
  const block = (label, lines) => { if (lines.length) out.push("", `## ${label}`, ...lines); };
  const day=[ s.date ? dayText(s.date) : "", (s.present||[]).join(", "), typeof s.hours==="number" ? hoursText(s.hours) : "" ].filter(Boolean).join(" · ");
  if (day) out.push("", day);
  for (const [k, label] of JOURNAL) block(label, mdBullets((s.journal||{})[k]));
  const th=[];
  for (const h of t.threads||[]) if (h.opened===s.id) th.push(`- Opened: ${one(threadTitle(h))}`);
  for (const h of t.threads||[]) if (h.closed===s.id && h.status!=="open") th.push(`- ${THREAD_STATUS_LABELS[h.status]}: ${one(threadTitle(h))}`);
  block("Threads", th);
  block("What passed between the crew and the cast", Engine.sessionInteractions(t, s.id).map(x=>`- ${mdOfHtml(sentenceHtml(t, x))}`));
  const jots=document.createElement("div"); jots.innerHTML=jottedHtml(s);
  block("Jotted", Array.from(jots.querySelectorAll("li button")).map(b=>{
    const kind=b.querySelector(".int-kind"), title=kind ? one(kind.textContent) : "";
    if (kind) kind.remove();
    return `- ${one(b.textContent)}${title ? ` (${title})` : ""}`; }));
  const c=s.close;
  if (c && c.lines.length) block("Close-out", [...c.lines.map(l=>`- ${mdOfHtml(coLogLine(l, c))}`), ...(coJobsLine(c) ? [`- ${mdOfHtml(coJobsLine(c))}`] : [])]);
  return out.join("\n") + "\n";
}
// Copy it; where the browser won't give the clipboard, save it as a .md file instead. Focus stays on the button.
function copySessionMarkdown(s, btn){
  if (!s) return;
  const md=sessionMarkdown(s);
  const back = () => { if (btn && btn.isConnected) btn.focus(); };
  const save = () => {
    const name=Engine.sessionTitle(s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "").replace(/\s+/g, " ").trim() || "Session";
    const url=URL.createObjectURL(new Blob([md], { type:"text/markdown" }));
    const a=document.createElement("a"); a.href=url; a.download=name+".md"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 2000);
    notice("Saved as Markdown."); back();
  };
  const cb=navigator.clipboard;
  if (!cb || typeof cb.writeText!=="function"){ save(); return; }
  let p; try { p=cb.writeText(md); } catch (e) { save(); return; }
  Promise.resolve(p).then(()=>{ notice("Copied as Markdown."); back(); }, save);
}
// Print the page as it reads (Decision 304): the class shows #app and hides #printSheet; the folds that hold the page's words
// open for the paper (not an encounter row's More, which holds buttons); an empty field is marked by its value now, not by the
// markup it was drawn with; a textarea is sized to its text; and all of it goes back after the print, not when print() returns,
// since a phone's print() returns before the page is captured. The character's print is not touched.
function printTablePage(btn){
  const ready=prepareTablePrint();
  if (!ready) return;
  try { window.print(); } catch (e) { ready.restore(); throw e; }
  ready.armTouch();
  if (btn && btn.isConnected) btn.focus();
}
// The page as it reads, made ready for paper, with its own undo. The Print button and the browser's own Print (beforeprint in
// app.js, Decision 329) both come here. The class is the flag that it is done: called again before it is undone, this is nothing.
function prepareTablePrint(){
  const main=$("main");
  if (!main || document.body.classList.contains("table-print")) return null;
  const shut=Array.from(main.querySelectorAll("details:not(.enc-more):not([open])"));
  const marked=[], grown=[];
  main.querySelectorAll(".field").forEach(f=>{
    const c=f.querySelector("input:not([type=checkbox]):not([type=radio]), textarea");
    if (c && !String(c.value).trim()){ f.setAttribute("data-print-empty", ""); marked.push(f); }
  });
  const live=main.querySelector("[data-print-title]"), input=main.querySelector("[data-enc-title]");
  const was=live ? live.textContent : "";
  if (live && input) live.textContent=input.value.trim() || input.placeholder || was;
  shut.forEach(d=>{ d.open=true; });
  document.body.classList.add("table-print");
  // Sized on the screen's layout (the print rules only apply once the paper is drawn), so the screen's 150px floor is lifted for the measure.
  main.querySelectorAll("textarea").forEach(t=>{ grown.push([t, t.style.height, t.style.minHeight]); t.style.minHeight="0"; t.style.height="0px"; t.style.height=t.scrollHeight+"px"; });
  const mql=typeof window.matchMedia==="function" ? window.matchMedia("print") : null;
  let done=false;
  const restore = () => {
    if (done) return; done=true;
    document.body.classList.remove("table-print");
    shut.forEach(d=>{ d.open=false; });
    marked.forEach(f=>f.removeAttribute("data-print-empty"));
    grown.forEach(([t, h, m])=>{ t.style.height=h; t.style.minHeight=m; });
    if (live) live.textContent=was;
    window.removeEventListener("afterprint", restore);
    document.removeEventListener("pointerdown", restore, true); document.removeEventListener("keydown", restore, true);
    if (mql && mql.removeEventListener) mql.removeEventListener("change", onMql);
  };
  const onMql = ev => { if (!ev.matches) restore(); };
  window.addEventListener("afterprint", restore);
  if (mql && mql.addEventListener) mql.addEventListener("change", onMql);
  // Where print() returns before the page is captured and afterprint never comes, the next touch of the page puts it back.
  const armTouch = () => setTimeout(()=>{ if (!done){ document.addEventListener("pointerdown", restore, true); document.addEventListener("keydown", restore, true); } }, 0);
  return { restore, armTouch };
}
// What the browser's own Print should print for the table page in front: a seat's read-only sheet is that character's, every
// other table page is the page as it reads (Decision 329).
function seatSheetPrintCharacter(){
  const v=seatSheetNow(seatPageNow());
  return v ? Engine.seatCharacter(S.table, v.tag) : null;
}
// The Campaign Journal's six parts, folded while the session is being played and open once it is closed out (Decision 270).
// Opening it keeps it open for that session until the table closes: S.debriefOpen[id].
const debriefOpen = s => { const live = Engine.openSession(S.table); return !(live && live.id === s.id) || !!(S.debriefOpen && S.debriefOpen[s.id]); };
const debriefText = s => `Debrief · ${JOURNAL.length} parts, ${JOURNAL.filter(([k])=>String((s.journal||{})[k]||"").trim()).length} written`;
function debriefHtml(s){
  const j=s.journal||{};
  return `<details class="sess-debrief" data-debrief="${esc(s.id)}"${debriefOpen(s) ? " open" : ""}><summary data-debrief-sum>${esc(debriefText(s))}</summary>
    ${JOURNAL.map(([k, label, hint])=>`<label class="field sess-part"><span>${esc(label)}</span><small class="field-hint">${esc(hint)}</small>
      <textarea data-sj="${k}">${esc(j[k]||"")}</textarea></label>`).join("")}</details>`;
}
// A session opens to read, with the night's own controls live (Decision 271); Edit is today's form.
function sessionPageHtml(s){
  return editingNow("session", s.id) ? sessionFormHtml(s) : sessionReadHtml(s);
}
const sessionBarHtml = (s, editing) => `<div class="tbl-bar scroll-row" data-row="tblbar">${editing ? doneBtnHtml("session", s.id, Engine.sessionTitle(s))
  : `<button type="button" class="btn sm" data-sback>Back to sessions</button>`}</div>`;
// Who was there, the hours, the threads it left open, the lines, the jots and the close-out: shared by the read view and the form.
function sessionBodyHtml(s){
  const t=S.table, opened=(t.threads||[]).filter(h=>h.opened===s.id), closed=(t.threads||[]).filter(h=>h.closed===s.id && h.status!=="open");
  const lines=Engine.sessionInteractions(t, s.id), offered=Engine.sessionOffered(t, s.id);
  const threadsBlock = `<div class="sess-threads">
      ${opened.length ? `<ul class="int-list">${opened.map(h=>`<li><button type="button" class="cast-open" data-thopen="${esc(h.id)}">${esc(threadTitle(h))}</button></li>`).join("")}</ul>` : ""}
      <div class="cast-add"><label class="field"><span>Open a thread</span><input type="text" data-sthadd placeholder="What did this session leave open?" autocomplete="off"></label>
        <div class="thread-btns"><button type="button" class="btn" data-sthadd-btn>Open a thread</button> <button type="button" class="btn" data-crankjob>CRANK job</button></div></div>
      ${closed.length ? `<ul class="int-list">${closed.map(h=>`<li><span class="int-kind">${h.status==="dropped" ? "Dropped" : "Resolved"}</span> ${esc(threadTitle(h))}</li>`).join("")}</ul>` : ""}</div>`;
  return { threadsBlock, rest:`<h2 class="cast-h sec-h" tabindex="-1" data-sint-h>What passed between the crew and the cast</h2>
    ${lines.length ? `<ul class="int-list">${lines.map(x=>sessionInteractionHtml(t, x, false)).join("")}</ul>` : `<p class="step-note">Nothing yet.</p>`}
    ${offered.length ? `<h3 class="next-h">Also that day</h3><ul class="int-list" data-soffered>${offered.map(x=>sessionInteractionHtml(t, x, true)).join("")}</ul>` : ""}
    ${jottedHtml(s)}
    ${closeOutSectionHtml(s)}` };
}
const hoursFieldHtml = s => `<label class="field"><span>Hours</span><input type="number" step="0.5" min="0" max="24" inputmode="decimal" data-sf="hours" value="${numAttr(s.hours)}"></label>`;
function debriefReadHtml(s){
  const j=s.journal||{}, written=JOURNAL.filter(([k])=>String(j[k]||"").trim());
  return `<details class="sess-debrief" data-debrief="${esc(s.id)}"${debriefOpen(s) ? " open" : ""}><summary data-debrief-sum>${esc(debriefText(s))}</summary>
    ${written.length ? written.map(([k, label])=>`<h3 class="ref-sub dos-l">${esc(label)}</h3><p class="dos-p">${esc(j[k])}</p>`).join("") : `<p class="step-note">Nothing written yet.</p>`}</details>`;
}
const sessionSummary = s => s.date ? dayText(s.date) : "";   // the day alone: who and hours are the live row beneath
function sessionReadHtml(s){
  const title=Engine.sessionTitle(s), body=sessionBodyHtml(s), summary=sessionSummary(s);
  return `${sessionBarHtml(s, false)}
    ${recHeadHtml(`<h1 class="step-title tbl-title">${esc(title)}</h1>`, "session", s.id, title, `<button type="button" class="btn sm" data-smd aria-label="Copy ${esc(title)} as Markdown">Copy as Markdown</button>${printBtnHtml(title)}`)}
    <p class="dos-sum"${summary ? "" : " hidden"}>${esc(summary)}</p>
    <div class="sess-head">${whoHtml(s, `s|${s.id}`)}${hoursFieldHtml(s)}</div>
    ${body.threadsBlock}
    ${body.rest}
    ${debriefReadHtml(s)}`;
}
function sessionFormHtml(s){
  const j=s.journal||{}, body=sessionBodyHtml(s);
  return `${sessionBarHtml(s, true)}
    <h1 class="step-title tbl-title">${esc(Engine.sessionTitle(s))}</h1>
    <div class="sess-head">
      <label class="field"><span>Number</span><input type="number" step="1" min="0" inputmode="numeric" data-sf="number" value="${numAttr(s.number)}"></label>
      <label class="field"><span>Name</span><input type="text" data-sf="title" value="${esc(s.title||"")}" placeholder="The night in a few words" autocomplete="off"></label>
      <label class="field"><span>Day</span><input type="date" data-sf="date" value="${esc(s.date||"")}"></label>
      ${whoHtml(s, `s|${s.id}`)}
      ${hoursFieldHtml(s)}
    </div>
    ${body.threadsBlock}
    ${debriefHtml(s)}
    ${body.rest}
    <p class="cast-delete"><button type="button" class="btn danger" data-sdel>Delete</button></p>`;
}
function bindSessions(main){
  main.querySelectorAll("[data-jotopen]").forEach(b=>b.onclick=()=>openNote(b.dataset.jotopen));
  const s=sessOpenNow();
  if (s && closeEndNow(s)) bindCloseEnd(main, s);
  else if (s && closeSheetNow(s)) bindCloseOut(main, s);
  else if (s) bindSessionPage(main, s);
  else bindSessionsTab(main);
}
// A Met-last-session name, a thread in Next session, a session in either: the shared taps.
function bindSessionOpeners(main){
  bindFightLinks(main);
  main.querySelectorAll("[data-sopen]").forEach(b=>b.onclick=()=>{
    S.sessOpen=b.dataset.sopen; S.coEnd=null; if (S.closeOut) S.closeOut.view=false; scrollPageTop(); update();
    const el=$("main").querySelector("[data-sback]"); if (el) el.focus(); });
  main.querySelectorAll("[data-copen]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    S.tsection="cast"; S.castOpen=b.dataset.copen; S.backEnc=null; S.backSess=true; S.backClose=false; S.backCity=null; S.castFrom=b.dataset.cwhere ? attrSel("data-cwhere", b.dataset.cwhere) : null; S.intAdd=null;
    scrollPageTop(); update(); const el=$("main").querySelector("[data-cback]"); if (el) el.focus(); });
}
// Open a thread's row in Threads, its More open, and land on its title.
function showThread(id){
  const h=(S.table.threads||[]).find(x=>x.id===id); if (!h) return;
  (S.threadMore || (S.threadMore={}))[id]=true;
  if (h.status!=="open") S.threadsShut=true;
  S.sessOpen=null; S.editing=null; scrollPageTop(); renderTable();
  const el=$("main").querySelector(attrSel("data-thname", id)); if (el){ el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block:"center" }); }
}
function bindSessionsTab(main){
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  bindSessionOpeners(main);
  bindClockLines(main);
  main.querySelectorAll("[data-thopen]").forEach(b=>b.onclick=()=>showThread(b.dataset.thopen));
  main.querySelector("[data-snew]").onclick=()=>{
    let r; tableChange(()=>{ r=Engine.addSession(S.table, {}); }, false);
    if (!r.ok){ notice(r.why); return; }
    S.sessOpen=r.id; scrollPageTop(); update(); const h=$("main").querySelector("h1"); if (h) takeFocus(h, true);
  };
  const addEl=main.querySelector("[data-thadd]");
  const add=()=>{
    let r; tableChange(()=>{ r=Engine.addThread(S.table, { title:addEl.value }); }, false);
    if (!r.ok){ notice(r.why); addEl.focus(); return; }
    S.threadAdd=""; renderTable(); focus("[data-thadd]");
  };
  addEl.addEventListener("input", ()=>{ S.threadAdd=addEl.value; });
  addEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  main.querySelector("[data-thadd-btn]").onclick=add;
  bindCrankJob(main, null);
  const found = id => S.table.threads.find(h=>h.id===id);
  const edit = (id, f) => { let r; tableChange(()=>{ r=Engine.editThread(S.table, id, f); }, false); return r; };
  main.querySelectorAll("[data-thtitle]").forEach(el=>{
    const id=el.dataset.thtitle;
    el.addEventListener("input", ()=>{ edit(id, { title:el.value }); });
    // A blank title is refused: on blur the field shows what's stored.
    el.addEventListener("change", ()=>{ const r=edit(id, { title:el.value }); if (!r.ok) notice(r.why); const h=found(id); if (h) el.value=h.title; });
  });
  main.querySelectorAll("[data-thnotes]").forEach(el=>el.addEventListener("input", ()=>edit(el.dataset.thnotes, { notes:el.value })));
  main.querySelectorAll("[data-thname]").forEach(b=>{ if (b.tagName==="BUTTON") b.onclick=()=>{
    const id=b.dataset.thname; (S.threadMore || (S.threadMore={}))[id]=!(S.threadMore && S.threadMore[id]); renderTable(); focus(attrSel("data-thname", id)); }; });
  main.querySelectorAll("[data-thread]").forEach(li=>bindEdit(main, "thread", li.dataset.thread));
  const shut=main.querySelector("[data-thshut]");
  if (shut) shut.addEventListener("toggle", ()=>{ S.threadsShut=shut.open; });
  main.querySelectorAll("[data-thcur]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.thcur, h=found(id); if (!h) return;
    const r=edit(id, { current:!h.current }); if (!r.ok) notice(r.why);
    renderTable(); focus(attrSel("data-thcur", id));
  });
  main.querySelectorAll("[data-thstatus]").forEach(sel=>sel.onchange=()=>{
    const id=sel.dataset.thstatus, r=edit(id, { status:sel.value }); if (!r.ok) notice(r.why);
    const h=found(id); if (h && h.status!=="open") S.threadsShut=true;
    renderTable(); focus(attrSel("data-thtitle", id));
    // Marked Resolved or Dropped, its status stamps where it landed (TM4).
    if (r.ok && h && h.status!=="open") oneBeat(SMALL_MS+50, mark=>mark($("main").querySelector(attrSel("data-thstatus", id)), "beat-stamp"));
  });
  main.querySelectorAll("[data-thclosed]").forEach(sel=>sel.onchange=()=>{
    const id=sel.dataset.thclosed; edit(id, { closed:sel.value });
    sel.value=(found(id)||{}).closed||"";
  });
  main.querySelectorAll("[data-thdel]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.thdel, h=found(id); if (!h) return;
    askFirst({ title:`Delete ${threadTitle(h)}?`, text:UNDO_ASK, yes:"Delete",
      then(){ S.editing=null; tableChange(()=>Engine.removeThread(S.table, id)); focus("[data-thadd]"); } });
  });
}
function bindSessionPage(main, s){
  const id=s.id, own=()=>sessOpenNow();
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const edit = f => { let r; tableChange(()=>{ r=Engine.editSession(S.table, id, f); }, false); return r; };
  const title = () => { const h=main.querySelector(".tbl-title"); if (h && own()) h.textContent=Engine.sessionTitle(own()); };
  // Saved as typed. A refused number or hours changes nothing; on blur the field shows what's stored.
  main.querySelectorAll("[data-sf]").forEach(el=>{
    const key=el.dataset.sf, val = () => el.value;
    el.addEventListener("input", ()=>{ const r=edit({ [key]:val() }); if (r.ok && (key==="number" || key==="title")) title(); });
    el.addEventListener("change", ()=>{
      const r=edit({ [key]:val() }); if (!r.ok) notice(r.why);
      const cur=own(); if (!cur) return;
      el.value = key==="number" || key==="hours" ? numAttr(cur[key]) : (cur[key]||"");   // a name shows trimmed
      title();
    });
  });
  // The journal's boxes grow with what's written, so a long part reads without a scroll inside it.
  const grow = el => { el.style.height="auto"; el.style.height=(el.scrollHeight+el.offsetHeight-el.clientHeight)+"px"; };
  bindWho(main, id, `s|${id}`);
  const deb=main.querySelector("[data-debrief]"), debSum=main.querySelector("[data-debrief-sum]");
  const debrief = () => { const cur=own(); if (cur && debSum) debSum.textContent=debriefText(cur); };
  main.querySelectorAll("[data-sj]").forEach(el=>{ grow(el); el.addEventListener("input", ()=>{ edit({ journal:{ [el.dataset.sj]:el.value } }); grow(el); debrief(); }); });
  // A fold opened is a fold kept; its boxes size themselves when it opens, since a closed one has no height to measure.
  debSum.addEventListener("click", ()=>{ (S.debriefOpen || (S.debriefOpen={}))[id]=!deb.open; });   // the state before the press flips it
  deb.addEventListener("toggle", ()=>{ (S.debriefOpen || (S.debriefOpen={}))[id]=deb.open; if (deb.open) deb.querySelectorAll("[data-sj]").forEach(grow); });
  const sback=main.querySelector("[data-sback]");
  if (sback) sback.onclick=()=>{
    S.sessOpen=null; scrollPageTop(); update(); focus(".sess-open" + attrSel("data-sopen", id));
  };
  bindEdit(main, "session", id);
  main.querySelectorAll("[data-thopen]").forEach(b=>b.onclick=()=>showThread(b.dataset.thopen));
  bindSessionOpeners(main);
  const thEl=main.querySelector("[data-sthadd]");
  const open=()=>{
    let r; tableChange(()=>{ r=Engine.addThread(S.table, { title:thEl.value, opened:id }); }, false);
    if (!r.ok){ notice(r.why); thEl.focus(); return; }
    renderTable(); focus("[data-sthadd]");
  };
  thEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); open(); } });
  main.querySelector("[data-sthadd-btn]").onclick=open;
  bindCrankJob(main, id);
  main.querySelectorAll("[data-sadd]").forEach(b=>b.onclick=()=>{
    const xid=b.dataset.sadd, order=Engine.sessionOffered(S.table, id), at=order.findIndex(x=>x.id===xid);
    let r; tableChange(()=>{ r=Engine.editInteraction(S.table, xid, { session:id }); }, false);
    if (!r.ok){ notice(r.why); return; }
    renderTable();
    // The next offer takes the place of the one added; with none left, the list's heading.
    const btns=$("main").querySelectorAll("[data-sadd]");
    if (btns.length) btns[Math.min(at, btns.length-1)].focus(); else focus("[data-sint-h]");
  });
  const sdel=main.querySelector("[data-sdel]");
  if (sdel) sdel.onclick=()=>{
    askFirst({ title:`Delete ${Engine.sessionTitle(s)}?`, text:"Its threads and interactions stay; they just won't say which session they were in.", yes:"Delete",
      then(){ S.sessOpen=null; if (S.closeOut && S.closeOut.id===id) S.closeOut=null; tableChange(()=>Engine.removeSession(S.table, id)); focus("[data-snew]"); } });
  };
  bindCloseOutSection(main, s);
}

// ── The close-out (Decisions 205–206) ──────────────────────────────────
// The sheet edits a draft on S before it writes anything, as the encounter's
// wrap-up does (Decision 193), but Back keeps it: S.closeOut = { id, view,
// lines, jobs, typed, newcomers } until the log is written or the table closes.
// A job (Decision 302) is { thread, other, title, outcome, tier, pay, crew:[{ name, share, typed }] }: crew are
// present names only, and a share the GM typed is theirs, so a re-split leaves it be.
// A line is { name, present, ip, milestone, credits, note } or, for someone
// away, { name, present:false, took, tier, credits, note }; numbers are the
// field's text. `typed` holds `<name>|<field>` for what the GM has typed, so
// a recompute of the hours leaves it be.
const coKey = name => String(name||"").trim().toLowerCase().replace(/[‘’ʼ]/g, "'");
const coTyped = (c, l, f) => !!c.typed[`${coKey(l.name)}|${f}`];
const coNum = v => typeof v==="number" && Number.isFinite(v) ? String(v) : "";
const coMoney = n => n.toLocaleString("en-US");
// Decision 295: an away line's credits start at its tier's floor, for the GM to change; a tier with no off-screen work leaves them blank.
const coFloor = tier => { const p=tier ? Engine.offScreenPay(tier) : null; return p===null ? "" : String(p); };
const coNoJob = tier => !!tier && (((D.resources||{}).crank||{}).tiers||[]).some(k=>k.id===tier && k.offScreen===false);
const crankTiers = () => (((D.resources||{}).crank||{}).tiers)||[];
const crankTierName = id => (crankTiers().find(k=>k.id===id)||{}).name || "";
function closeSheetNow(s){ return !!(S.closeOut && S.closeOut.view && S.closeOut.id===s.id); }
// A new draft from the engine's proposal, or one from what was written.
function closeDraftNew(id, written){
  const d=Engine.closeOutDraft(S.table, id); if (!d) return null;
  const c={ id, view:true, lines:[], jobs:[], typed:{}, newcomers:d.newcomers.map(n=>n.id) };
  const done=new Map(written ? written.lines.map(l=>[coKey(l.name), l]) : []);
  for (const p of d.present){
    const w=done.get(coKey(p.name));
    c.lines.push(w && w.present ? { name:w.name, present:true, ip:coNum(w.ip), milestone:w.milestone, credits:coNum(w.credits), note:w.note }
      : { name:p.name, present:true, ip:coNum(p.ip), milestone:true, credits:"", note:"" });
  }
  for (const a of d.absent){
    const w=done.get(coKey(a.name));
    c.lines.push(w && !w.present ? { name:w.name, present:false, took:true, tier:w.tier||"", credits:coNum(w.credits), note:w.note }
      : { name:a.name, present:false, took:!written, tier:a.tier||"", credits:written ? "" : coFloor(a.tier), note:"" });
  }
  // What was written but can't be found again (a session since deleted) is kept as it was.
  if (written) for (const w of written.lines) if (!c.lines.some(l=>coKey(l.name)===coKey(w.name)))
    c.lines.push(w.present ? { name:w.name, present:true, ip:coNum(w.ip), milestone:w.milestone, credits:coNum(w.credits), note:w.note }
      : { name:w.name, present:false, took:true, tier:w.tier||"", credits:coNum(w.credits), note:w.note });
  // The jobs come back as written, so a redo never pays one twice. A crew name no longer present is let go.
  if (written) c.jobs=(written.jobs||[]).map(j=>{
    const h=(S.table.threads||[]).find(x=>x.id===j.thread);
    const crew=j.crew.filter(m=>c.lines.some(l=>l.present && coKey(l.name)===coKey(m.name)));
    // As for IP: a written share that is still the even split is the app's, so a changed payout moves it; any other is the GM's.
    const even=j.pay!==null && crew.length ? Math.floor(j.pay/crew.length) : null;
    return { thread:h ? h.id : "", other:!h, title:j.title, outcome:j.outcome, tier:j.tier||"", pay:coNum(j.pay),
      crew:crew.map(m=>({ name:m.name, share:coNum(m.share), typed:m.share!==null && m.share!==even })) };
  });
  // What was written stays as typed, but an IP that still matches the hours is the app's: changing Hours should move it.
  if (written){
    const mine=new Map(d.present.map(p=>[coKey(p.name), p.ip]));
    for (const l of c.lines){
      const k=coKey(l.name);
      for (const f of ["credits","note","tier"]) c.typed[`${k}|${f}`]=true;
      const worked=mine.get(k);
      if (!l.present || l.ip==="" || worked===undefined || worked===null || String(worked)!==l.ip) c.typed[`${k}|ip`]=true;
    }
  }
  return c;
}
// Who was there or Hours changed: rebuild the lists, keeping what the GM set.
function closeSync(){
  const c=S.closeOut, d=Engine.closeOutDraft(S.table, c.id); if (!d) return;
  // A name typed away mid-edit comes back with what the GM had set: lines that drop out wait in c.gone.
  // Carried by name and side: a name typed away is away for a moment (seen earlier), and must not take the present line's place.
  const side = l => `${coKey(l.name)}|${l.present ? "p" : "a"}`;
  const old=new Map([...Object.entries(c.gone||{}), ...c.lines.map(l=>[side(l), l])]), lines=[];
  for (const p of d.present){
    const o=old.get(`${coKey(p.name)}|p`);
    lines.push({ name:p.name, present:true, ip:o && coTyped(c, o, "ip") ? o.ip : coNum(p.ip),
      milestone:o ? o.milestone : true, credits:o ? o.credits : "", note:o ? o.note : "" });
  }
  for (const a of d.absent){
    const o=old.get(`${coKey(a.name)}|a`);
    const tier=o && coTyped(c, o, "tier") ? o.tier : (a.tier||"");
    lines.push({ name:a.name, present:false, took:o ? o.took : true, tier,
      credits:o && coTyped(c, o, "credits") ? o.credits : coFloor(tier), note:o ? o.note : "" });
  }
  for (const o of old.values()) if (!o.present && !lines.some(l=>side(l)===side(o)) && !d.present.some(p=>coKey(p.name)===coKey(o.name))) lines.push(o);
  c.gone=Object.fromEntries([...old].filter(([k])=>!lines.some(l=>side(l)===k)));
  c.lines=lines;
  // A name that left Who was there leaves every crew; one that comes back isn't put back.
  for (const j of (c.jobs||[])){ j.crew=j.crew.filter(m=>lines.some(l=>l.present && coKey(l.name)===coKey(m.name))); coResplit(j); }
}
const crankOutcomes = () => (((D.resources||{}).crank||{}).outcomes)||[];
const crankOutcome = id => crankOutcomes().find(o=>o.id===id) || null;
const coAn = w => /^[aeiou]/i.test(w) ? "an" : "a";
// What a written job did for one name: their share and the ending's rep, in the log's words (Decision 302).
function coJobClauses(c, name){
  const out=[];
  for (const j of ((c && c.jobs) || [])){
    const m=j.crew.find(e=>coKey(e.name)===coKey(name)), o=crankOutcome(j.outcome); if (!m || !o) continue;
    const bits=[ m.share ? `+${coMoney(m.share)} Çredits` : "", o.rep>0 ? `+${o.rep} CRANK rep` : o.rep<0 ? `−${-o.rep} CRANK rep` : "" ].filter(Boolean);
    out.push(`From <em>${esc(j.title)}</em>, ${esc(o.name.toLowerCase())}: ${bits.length ? bits.join(" and ") : "no rep lost"}.`);
  }
  return out;
}
// The jobs once, at the foot of the log.
function coJobsLine(c){
  const jobs=(c && c.jobs) || []; if (!jobs.length) return "";
  const one=j=>{
    const o=crankOutcome(j.outcome), t=crankTierName(j.tier);
    return `<em>${esc(j.title)}</em>, ${esc(o ? o.name.toLowerCase() : j.outcome)}${j.pay ? `, ${coMoney(j.pay)} Çredits` : ""}${t ? ` (${coAn(t)} ${esc(t)} job)` : ""}`;
  };
  return `<li class="int-line co-jobs-log">Jobs: ${jobs.map(one).join("; ")}.</li>`;
}
function coLogLine(l, c){
  const who=esc(l.name), note=l.note ? esc(l.note) : "";
  if (l.present){
    const head=(l.ip!==null || l.milestone) ? `log a session${l.ip!==null ? ` with <strong>${l.ip} IP</strong>` : ""}${l.milestone ? `${l.ip!==null ? " and" : " with"} <span class="co-mp">the Milestone Point</span>` : ""}` : "";
    const bits=[ head, l.credits!==null ? `+${coMoney(l.credits)} Çredits` : "" ].filter(Boolean).join("; ");
    return `${who}: ${[bits ? bits + "." : "", note, ...coJobClauses(c, l.name)].filter(Boolean).join(" ") || "nothing this time."}`;
  }
  const job=`an off-screen job${crankTierName(l.tier) ? `, ${esc(crankTierName(l.tier))}` : ""}`;
  return `${who} (away): no session to log; ${job}${l.credits!==null ? `; +${coMoney(l.credits)} Çredits` : ""}.${note ? ` ${note}` : ""}`;
}
function writtenDay(at){
  const d=new Date(at); if (typeof at!=="string" || isNaN(d)) return "";
  return d.toLocaleDateString(undefined, { day:"numeric", month:"short" });
}
function closeOutSectionHtml(s){
  const c=s.close, name=sessionNamed(s) ? Engine.sessionTitle(s) : "this session";
  if (!c) return `<h2 class="cast-h sec-h tprint-skip" tabindex="-1" data-sco-h>Close-out</h2>
    <p class="tprint-skip"><button type="button" class="btn primary" data-co-open>Close out ${esc(name)}</button></p>`;
  const day=writtenDay(c.at);
  return `<h2 class="cast-h sec-h" tabindex="-1" data-sco-h>Close-out</h2>
    <p class="step-note">${day ? `Written ${esc(day)}.` : "Written."}</p>
    ${c.lines.length ? `<ul class="int-list co-log">${c.lines.map(l=>`<li class="int-line">${coLogLine(l, c)}</li>`).join("")}${coJobsLine(c)}</ul>` : `<p class="step-note">It said nothing.</p>`}
    <p><button type="button" class="btn" data-co-redo>Redo the close-out</button></p>`;
}
function coTotalsHtml(t){
  const totals=Engine.awardTotals(t);
  return totals.length ? `<p class="step-note co-totals">IP so far: ${totals.map(a=>`${esc(a.name)} ${a.ip}`).join(" · ")}</p>` : "";
}
function coIpRows(c){
  const rows=c.lines.map((l, i)=>[l, i]).filter(([l])=>l.present);
  const s=sessionById(c.id);
  return `<h2 class="cast-h sec-h" tabindex="-1" data-co-ip-h>Improvement Points</h2>
    <p class="field-hint">${esc(D.ip.perHour)} an hour, rounded up. Change any of it.</p>
    ${!rows.length ? `<p class="step-note">Add who was there to work out IP.</p>` : s && typeof s.hours!=="number" ? `<p class="step-note">Add the hours to work out IP.</p>` : ""}
    <ul class="int-list co-rows">${rows.map(([l, i])=>`<li class="co-row" data-co-row="${i}">
      <span class="co-name">${esc(l.name)}</span>
      <label class="field"><span>IP</span><input type="number" min="0" step="1" inputmode="numeric" data-co="ip" value="${esc(l.ip)}"></label>
      <label class="co-check"><input type="checkbox" data-co="milestone"${l.milestone ? " checked" : ""}> <span>Milestone Point</span></label>
      <label class="field"><span>Çredits</span><input type="number" min="0" step="1" inputmode="numeric" data-co="credits" value="${esc(l.credits)}"></label>
      <label class="field co-note"><span>Note</span><input type="text" data-co="note" value="${esc(l.note)}" autocomplete="off"></label></li>`).join("")}</ul>`;
}
function coAwayRows(c){
  const rows=c.lines.map((l, i)=>[l, i]).filter(([l])=>!l.present);
  if (!rows.length) return "";
  return `<h2 class="cast-h sec-h" tabindex="-1" data-co-away-h>Away tonight</h2>
    <ul class="int-list co-rows">${rows.map(([l, i])=>{
      const head=`<span class="co-name">${esc(l.name)}</span>
        <label class="co-check"><input type="checkbox" data-co="took"${l.took ? " checked" : ""}> <span>Took a job</span></label>`;
      if (!l.took) return `<li class="co-row co-folded" data-co-row="${i}">${head}</li>`;
      return `<li class="co-row" data-co-row="${i}">${head}
        <label class="field"><span>Tier</span><select data-co="tier">${l.tier ? "" : `<option value="" selected>Choose a tier</option>`}${crankTiers().map(k=>
          `<option value="${esc(k.id)}"${k.id===l.tier ? " selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label>
        <span class="co-range">${coNoJob(l.tier) ? `No off-screen work at ${esc(crankTierName(l.tier))}.` : coFloor(l.tier) ? `Pays Ç${esc(coMoney(Number(coFloor(l.tier))))}` : ""}</span>
        <label class="field"><span>Çredits</span><input type="number" min="0" step="1" inputmode="numeric" data-co="credits" value="${esc(l.credits)}"></label>
        <label class="field co-note"><span>Note</span><input type="text" data-co="note" value="${esc(l.note)}" autocomplete="off"></label></li>`;
    }).join("")}</ul>`;
}
// A payout split evenly across the crew, rounded down, into every share the GM hasn't typed.
function coResplit(j){
  const pay=j.pay==="" ? NaN : Number(j.pay), n=j.crew.length;
  for (const m of j.crew) if (!m.typed) m.share = Number.isFinite(pay) && pay>=0 && n ? String(Math.floor(pay/n)) : "";
}
// What's left of the payout once the shares are counted: positive is unsplit, negative is over.
function coLeft(j){
  const pay=j.pay==="" ? NaN : Number(j.pay); if (!Number.isFinite(pay)) return 0;
  return pay - j.crew.reduce((a, m)=>a + (Number(m.share)||0), 0);
}
const coLeftText = j => { const n=coLeft(j); return n>0 ? `Ç${coMoney(n)} not split` : n<0 ? `Ç${coMoney(-n)} over the payout` : ""; };
// The open threads, those closed in this session, and the one this job already names.
const coJobThreads = (c, j) => Engine.threadList(S.table).filter(h=>h.status==="open" || h.closed===c.id || h.id===j.thread);
function coJobCard(c, j, i){
  const o=crankOutcome(j.outcome), paid=!!(o && o.paid), tier=crankTiers().find(k=>k.id===j.tier);
  const present=c.lines.filter(l=>l.present), pick=j.other ? "*" : j.thread;
  return `<li class="co-row co-job" data-co-job="${i}">
    <label class="field"><span>Job</span><select data-cj="thread">${pick ? "" : `<option value="" selected>Choose a job</option>`}${coJobThreads(c, j).map(h=>
      `<option value="${esc(h.id)}"${h.id===pick ? " selected" : ""}>${esc(threadTitle(h))}</option>`).join("")}<option value="*"${pick==="*" ? " selected" : ""}>Something else…</option></select></label>
    ${j.other ? `<label class="field co-note"><span>Job name</span><input type="text" data-cj="title" value="${esc(j.title)}" autocomplete="off"></label>` : ""}
    <label class="field"><span>How it ended</span><select data-cj="outcome">${crankOutcomes().map(e=>
      `<option value="${esc(e.id)}"${e.id===j.outcome ? " selected" : ""}>${esc(e.name)}</option>`).join("")}</select></label>
    <label class="field"><span>Tier</span><select data-cj="tier"><option value=""${j.tier ? "" : " selected"}>No tier</option>${crankTiers().map(k=>
      `<option value="${esc(k.id)}"${k.id===j.tier ? " selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label>
    ${tier ? `<span class="co-range">Pays ${esc(Engine.crankPayText(tier))}</span>` : ""}
    ${paid ? `<label class="field"><span>Payout</span><input type="number" min="0" step="1" inputmode="numeric" data-cj="pay" value="${esc(j.pay)}"></label>` : ""}
    <ul class="co-crew" aria-label="Crew">${present.map(l=>{
      const m=j.crew.find(e=>coKey(e.name)===coKey(l.name));
      return `<li class="co-crew-row" data-cj-key="${esc(coKey(l.name))}"><label class="co-check"><input type="checkbox" data-cj="on"${m ? " checked" : ""}> <span class="co-crew-name">${esc(l.name)}</span></label>${m && paid ?
        `<label class="field"><span>Share</span><input type="number" min="0" step="1" inputmode="numeric" data-cj="share" value="${esc(m.share)}"></label>` : ""}</li>`; }).join("")}</ul>
    ${paid ? `<span class="co-range" data-cj-left aria-live="polite">${esc(coLeftText(j))}</span>` : ""}
    <button type="button" class="btn sm" data-cj-remove>Remove this job</button></li>`;
}
function coJobs(c){
  const present=c.lines.some(l=>l.present);
  return `<h2 class="cast-h sec-h" tabindex="-1" data-co-jobs-h>CRANK jobs</h2>
    <p class="field-hint">A job the crew finished, failed or abandoned tonight. Each name on it gets their share and their rep in the log.</p>
    ${c.jobs.length ? `<ul class="int-list co-rows">${c.jobs.map((j, i)=>coJobCard(c, j, i)).join("")}</ul>` : ""}
    ${present ? `<p><button type="button" class="btn" data-cj-add>Add a job</button></p>` : `<p class="step-note">Add who was there to put a job on the crew.</p>`}`;
}
function coThreads(){
  const open=Engine.threadList(S.table).filter(h=>h.status==="open");
  return `<h2 class="cast-h sec-h" tabindex="-1" data-co-threads-h>Threads</h2>
    ${open.length ? `<ul class="int-list">${open.map(h=>{ const id=esc(h.id); return `<li class="thread-row" data-co-thread="${id}"><div class="thread-main">
      <span class="co-name">${esc(threadTitle(h))}</span>
      <button type="button" class="btn sm thread-cur${h.current?" on":""}" data-co-cur="${id}" aria-pressed="${h.current}">Current</button>
      <select data-co-status="${id}" aria-label="Status">${Object.keys(THREAD_STATUS_LABELS).map(k=>`<option value="${k}"${k===h.status?" selected":""}>${THREAD_STATUS_LABELS[k]}</option>`).join("")}</select></div></li>`; }).join("")}</ul>`
      : `<p class="step-note">No open threads.</p>`}`;
}
function coNewcomers(c){
  const members=c.newcomers.map(id=>(S.table.cast||[]).find(n=>n.id===id)).filter(Boolean);
  if (!members.length) return "";
  return `<h2 class="cast-h sec-h" tabindex="-1" data-co-new-h>Anyone new?</h2>
    <ul class="int-list">${members.map(n=>{ const id=esc(n.id); return `<li class="co-new" data-co-member="${id}">
      <button type="button" class="cast-open" data-co-open-cast="${id}">${esc(n.name.trim() || "Unnamed")}</button>
      <div class="co-new-fields">
      <label class="field"><span>What they want</span><input type="text" data-co-cf="motivation" value="${esc(n.motivation)}" autocomplete="off"></label>
      <label class="field"><span>What they've got</span><input type="text" data-co-cf="resources" value="${esc(n.resources)}" autocomplete="off"></label>
      <label class="field"><span>Their line</span><input type="text" data-co-cf="line" value="${esc(n.line)}" autocomplete="off"></label></div></li>`; }).join("")}</ul>`;
}
function coArcHtml(s){
  const a=Engine.arcDue(s.number), t=Engine.sessionTitle(s);
  return [a.minor ? "a Minor" : "", a.major ? "a Major" : ""].filter(Boolean).map(w=>
    `<p class="co-arc">${esc(t)}: ${w} Milestone comes due. Each player's sheet counts their own.</p>`).join("");
}
function coListsHtml(s){
  const c=S.closeOut;
  return `${coIpRows(c)}${coAwayRows(c)}${coJobs(c)}${coArcHtml(s)}${coThreads()}${coNewcomers(c)}`;
}
function closeSheetHtml(s){
  const hasNumber=sessionNamed(s), title=Engine.sessionTitle(s);
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button type="button" class="btn sm" data-co-back>Back to ${hasNumber ? esc(title) : "the session"}</button></div>
    <h1 class="step-title tbl-title">Close out ${hasNumber ? esc(title) : "this session"}</h1>
    <div class="sess-head">
      ${whoHtml(s, `c|${s.id}`)}
      <label class="field"><span>Hours</span><input type="number" step="0.5" min="0" max="24" inputmode="decimal" data-cosf="hours" value="${numAttr(s.hours)}"></label>
    </div>
    <div data-co-lists>${coListsHtml(s)}</div>
    <p class="co-write"><button type="button" class="btn primary" data-co-write>Write the award log</button></p>`;
}
// Writing the award log ends here, not back on the session page (Decision 270): what everyone got, then Export the table
// as the one primary press, and Done. View state only (S.coEnd = the session's id); nothing is stored. No Delete is in reach.
const closeEndNow = s => S.coEnd===s.id && !!s.close;
function closeEndHtml(s){
  const title=Engine.sessionTitle(s), lines=(s.close && s.close.lines) || [];
  // Decision 318: the page Write just drew takes the beat once (read and cleared here), under reduced motion not at all. The
  // heading stamps, and each line prints in 60ms apart, eight at most, the rest with the eighth.
  const fresh=coJustWritten===s.id && !calm(); coJustWritten=null;
  const print=html=>fresh ? html.replace('<li class="int-line', '<li class="beat-print int-line') : html;   // bindCloseEnd spaces them (no inline style here)
  const items=lines.map(l=>print(`<li class="int-line">${coLogLine(l, s.close)}</li>`));
  const jobs=coJobsLine(s.close);
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button type="button" class="btn sm" data-coend-back>Back to ${esc(title)}</button></div>
    <h1 class="step-title tbl-title${fresh ? " beat-stamp" : ""}" tabindex="-1" data-coend-h>${esc(title)} is closed out</h1>
    ${lines.length ? `<ul class="int-list co-log">${items.join("")}${jobs ? print(jobs) : ""}</ul>` : `<p class="step-note">It said nothing.</p>`}
    <p class="co-end-btns"><button type="button" class="btn primary" data-coend-export>Export the table</button> <button type="button" class="btn" data-coend-done>Done</button></p>`;
}
function bindCloseEnd(main, s){
  // The lines print in 60ms apart, eight at most, the rest with the eighth (Decision 318).
  main.querySelectorAll(".co-log > .beat-print").forEach((li, i)=>{ li.style.animationDelay=`${Math.min(i, 7)*60}ms`; });
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const leave = () => { S.coEnd=null; scrollPageTop(); update(); focus("[data-sco-h]"); };
  main.querySelector("[data-coend-back]").onclick=leave;
  main.querySelector("[data-coend-done]").onclick=leave;
  main.querySelector("[data-coend-export]").onclick=()=>{ const name=exportTable(S.table, true); notice(`Exported ${name}.`); focus("[data-coend-done]"); };
}
function bindCloseOut(main, s){
  const id=s.id, c=S.closeOut;
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const box=main.querySelector("[data-co-lists]");
  const lineOf = el => c.lines[+el.closest("[data-co-row]").dataset.coRow];
  const drawLists = () => { box.innerHTML=coListsHtml(sessionById(id)||s); bindLists(); };
  const edit = f => { let r; tableChange(()=>{ r=Engine.editSession(S.table, id, f); }, false); return r; };
  const cur = () => sessionById(id) || s;
  main.querySelectorAll("[data-cosf]").forEach(el=>{
    const key=el.dataset.cosf, val = () => el.value;
    el.addEventListener("input", ()=>{
      const r=edit({ [key]:val() });
      if (r.ok){ closeSync(); drawLists(); }
    });
    el.addEventListener("change", ()=>{
      const r=edit({ [key]:val() }); if (!r.ok) notice(r.why);
      el.value = numAttr(cur().hours);
      closeSync(); drawLists();
    });
  });
  bindWho(main, id, `c|${id}`, ()=>{ closeSync(); drawLists(); });
  main.querySelector("[data-co-back]").onclick=()=>{
    c.view=false; scrollPageTop(); update(); focus("[data-co-open]");
  };
  main.querySelector("[data-co-write]").onclick=()=>{
    const lines=c.lines.filter(l=>l.present || l.took).map(l=>l.present
      ? { name:l.name, present:true, ip:l.ip, milestone:l.milestone, credits:l.credits, note:l.note }
      : { name:l.name, present:false, ip:null, milestone:false, credits:l.credits, tier:l.tier, note:l.note });
    const sess=S.table.sessions.find(x=>x.id===id);
    // A job names its thread as the thread is titled now, so the log reads the same whatever the thread becomes.
    const jobs=c.jobs.map(j=>{ const o=crankOutcome(j.outcome), paid=!!(o && o.paid), h=j.other ? null : (S.table.threads||[]).find(x=>x.id===j.thread);
      return { title:h ? threadTitle(h) : j.title, thread:h ? h.id : null, outcome:j.outcome, tier:j.tier||null, pay:paid ? j.pay : null,
        crew:j.crew.map(m=>({ name:m.name, share:paid ? m.share : null })) }; });
    let r; tableChange(()=>{ r=Engine.writeCloseOut(S.table, id, { lines, jobs }); }, false, `Closed out ${Engine.sessionTitle(sess)}`);
    if (!r.ok){
      notice(r.why);
      if (Number.isInteger(r.job)){
        const card=main.querySelector(`[data-co-job="${r.job}"]`);
        const el=card && (r.field==="crew" ? card.querySelector('[data-cj="on"]') : card.querySelector(`[data-cj="${r.field}"]`) || card.querySelector('[data-cj="thread"]'));
        if (el) el.focus();
        return;
      }
      const at = r.field ? c.lines.findIndex(l=>l.name===r.name) : -1;
      const el = at>=0 && main.querySelector(`[data-co-row="${at}"] [data-co="${r.field}"]`);
      if (el) el.focus(); else focus('[data-crew-seat], [data-crew-name], [data-crew-add]');
      return;
    }
    S.closeOut=null; S.coEnd=id; S.keepUnx=true; coJustWritten=id; scrollPageTop(); update(); focus("[data-coend-h]");
  };
  function bindLists(){
    box.querySelectorAll("[data-co]").forEach(el=>{
      const f=el.dataset.co;
      if (f==="took"){
        el.onchange=()=>{ const l=lineOf(el); l.took=el.checked; drawLists(); focus(`[data-co-row="${c.lines.indexOf(l)}"] [data-co="took"]`); };
      } else if (f==="milestone"){
        el.onchange=()=>{ lineOf(el).milestone=el.checked; };
      } else if (f==="tier"){
        el.onchange=()=>{ const l=lineOf(el); l.tier=el.value; c.typed[`${coKey(l.name)}|tier`]=true; if (!coTyped(c, l, "credits")) l.credits=coFloor(l.tier); drawLists(); focus(`[data-co-row="${c.lines.indexOf(l)}"] [data-co="tier"]`); };
      } else {
        el.oninput=()=>{ const l=lineOf(el); l[f]=el.value; c.typed[`${coKey(l.name)}|${f}`]=true; };
      }
    });
    // CRANK jobs (Decision 302). A payout or a tick re-splits the shares nobody typed; typing a share re-splits nothing.
    const jobSel = (i, f) => `[data-co-job="${i}"] [data-cj="${f}"]`;
    const paintShares = (card, j) => {
      card.querySelectorAll("[data-cj-key]").forEach(row=>{
        const m=j.crew.find(e=>coKey(e.name)===row.dataset.cjKey), inp=row.querySelector('[data-cj="share"]');
        if (m && inp && document.activeElement!==inp) inp.value=m.share;
      });
      const left=card.querySelector("[data-cj-left]"); if (left) left.textContent=coLeftText(j);
    };
    const addJob=box.querySelector("[data-cj-add]");
    if (addJob) addJob.onclick=()=>{
      const crew=c.lines.filter(l=>l.present).map(l=>({ name:l.name, share:"", typed:false }));
      c.jobs.push({ thread:"", other:false, title:"", outcome:((crankOutcomes()[0])||{}).id||"", tier:"", pay:"", crew });
      drawLists(); focus(jobSel(c.jobs.length-1, "thread"));
    };
    box.querySelectorAll("[data-cj-remove]").forEach(b=>b.onclick=()=>{
      c.jobs.splice(+b.closest("[data-co-job]").dataset.coJob, 1);
      drawLists(); if (!focus("[data-cj-add]")) focus("[data-co-jobs-h]");
    });
    box.querySelectorAll("[data-cj]").forEach(el=>{
      const f=el.dataset.cj, card=el.closest("[data-co-job]"), i=+card.dataset.coJob, j=c.jobs[i];
      if (f==="thread") el.onchange=()=>{
        if (el.value==="*"){ j.other=true; j.thread=""; }
        else { const h=S.table.threads.find(x=>x.id===el.value); j.other=false; j.thread=h ? h.id : ""; j.title=h ? threadTitle(h) : ""; }
        drawLists(); focus(jobSel(i, j.other ? "title" : "thread"));
      };
      else if (f==="title") el.oninput=()=>{ j.title=el.value; };
      else if (f==="outcome") el.onchange=()=>{ j.outcome=el.value; drawLists(); focus(jobSel(i, "outcome")); };
      else if (f==="tier") el.onchange=()=>{ j.tier=el.value; drawLists(); focus(jobSel(i, "tier")); };
      else if (f==="pay") el.oninput=()=>{ j.pay=el.value; coResplit(j); paintShares(card, j); };
      else if (f==="share") el.oninput=()=>{
        const m=j.crew.find(e=>coKey(e.name)===el.closest("[data-cj-key]").dataset.cjKey);
        if (m){ m.share=el.value; m.typed=true; paintShares(card, j); }
      };
      else if (f==="on") el.onchange=()=>{
        const row=el.closest("[data-cj-key]"), key=row.dataset.cjKey, at=[...card.querySelectorAll("[data-cj-key]")].indexOf(row);
        // The crew stays in the order of Who was there.
        const keep=new Set(j.crew.map(m=>coKey(m.name))); if (el.checked) keep.add(key); else keep.delete(key);
        j.crew=c.lines.filter(l=>l.present && keep.has(coKey(l.name))).map(l=>j.crew.find(m=>coKey(m.name)===coKey(l.name)) || { name:l.name, share:"", typed:false });
        coResplit(j); drawLists();
        const back=box.querySelectorAll(`[data-co-job="${i}"] [data-cj="on"]`)[at]; if (back) back.focus();
      };
    });
    box.querySelectorAll("[data-co-cur]").forEach(b=>b.onclick=()=>{
      const tid=b.dataset.coCur, h=S.table.threads.find(x=>x.id===tid); if (!h) return;
      let r; tableChange(()=>{ r=Engine.editThread(S.table, tid, { current:!h.current }); }, false);
      if (!r.ok) notice(r.why);
      drawLists(); focus(attrSel("data-co-cur", tid));
    });
    box.querySelectorAll("[data-co-status]").forEach(sel=>sel.onchange=()=>{
      const tid=sel.dataset.coStatus, ids=[...box.querySelectorAll("[data-co-status]")].map(e=>e.dataset.coStatus), at=ids.indexOf(tid);
      let r; tableChange(()=>{ r=Engine.editThread(S.table, tid, { status:sel.value, closed:id }); }, false);
      if (!r.ok) notice(r.why);
      drawLists();
      // The thread leaves the list: focus goes to the one that took its place, else the heading.
      const left=[...box.querySelectorAll("[data-co-status]")];
      if (left.length && sel.value!=="open") left[Math.min(at, left.length-1)].focus();
      else if (!focus(attrSel("data-co-status", tid))) focus("[data-co-threads-h]");
    });
    box.querySelectorAll("[data-co-cf]").forEach(el=>el.oninput=()=>{
      const mid=el.closest("[data-co-member]").dataset.coMember;
      tableChange(()=>Engine.editCastMember(S.table, mid, { [el.dataset.coCf]:el.value }), false);
    });
    box.querySelectorAll("[data-co-open-cast]").forEach(b=>b.onclick=()=>{
      S.tsection="cast"; S.castOpen=b.dataset.coOpenCast; S.backEnc=null; S.backSess=false; S.backClose=true; S.castFrom=null; S.intAdd=null;
      scrollPageTop(); update(); focus("[data-cback]");
    });
  }
  bindLists();
}
function bindCloseOutSection(main, s){
  const id=s.id, focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const open=main.querySelector("[data-co-open]"), redo=main.querySelector("[data-co-redo]");
  const show = c => { S.closeOut=c; scrollPageTop(); update(); focus('[data-crew-seat], [data-crew-name], [data-crew-add]'); };
  if (open) open.onclick=()=>{
    if (S.closeOut && S.closeOut.id===id){
      // Resuming: the same lines, and a fresh look at who is new.
      const d=Engine.closeOutDraft(S.table, id);
      S.closeOut.view=true; S.closeOut.newcomers=d ? d.newcomers.map(n=>n.id) : [];
      closeSync(); show(S.closeOut); return;
    }
    show(closeDraftNew(id, null));
  };
  if (redo) redo.onclick=()=>{
    askFirst({ title:"Redo the close-out?", text:"You'll start from what's written; writing again replaces it.", yes:"Redo", danger:false,
      then(){ show(closeDraftNew(id, s.close)); } });
  };
}

// ── Packs: a book a GM slots in, one key each, outside every table ─────
// (Decisions 180–181.) An entry is { pack, imported }. Every table in the
// browser reads every pack here; no table file carries pack content. A pack
// in storage goes back through the gate on every read: a person could have
// edited it.
const PACK_PREFIX = "shadows.pack.v1.";
const packKey = id => PACK_PREFIX + id;
let packsMemo = [];   // the packs the last table draw read, in the order packEntries() gives
const packName = (p, none="Untitled pack") => String((p && p.meta && p.meta.name) || "").trim() || none;
function readPackEntry(key){
  try{
    const r=localStorage.getItem(key), v=r && JSON.parse(r);
    return v && typeof v==="object" && v.pack && typeof v.pack==="object" ? v : null;
  }catch(e){ return null; }
}
function savedPack(id){ return Engine.isPackId(id) ? readPackEntry(packKey(id)) : null; }
// Every slotted pack, by name.
function packEntries(){
  const out=[];
  try{
    for (let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if (!k || k.indexOf(PACK_PREFIX)!==0 || !Engine.isPackId(k.slice(PACK_PREFIX.length))) continue;
      const e=readPackEntry(k); if (!e) continue;
      const pack=Engine.migratePack(e.pack), id=k.slice(PACK_PREFIX.length);
      if (pack.meta.id===id) out.push({ id, pack, imported:e.imported });
    }
  }catch(e){}
  return out.sort((a,b)=>packName(a.pack).toLowerCase().localeCompare(packName(b.pack).toLowerCase()) || (a.id<b.id ? -1 : 1));
}
function removePack(id){ try{ localStorage.removeItem(packKey(id)); }catch(e){} }
function packsNow(){ packsMemo = featureOn("gm") ? packEntries().map(e=>e.pack) : []; return packsMemo; }

// The newer copy of a pack is the one with the later meta.updated, as a table's is.
function packSupersedes(incoming, saved){
  if (!saved) return true;
  const a=Date.parse(incoming.meta.updated), b=Date.parse(saved.meta.updated);
  return Number.isFinite(a) && Number.isFinite(b) && a>=b;
}
function gmImportPack(raw, file){
  const p=Engine.migratePack(raw), chk=Engine.packCheck(p);
  if (chk.refuse){ notice(chk.refuse); return; }
  const have=savedPack(p.meta.id), haveP=have && Engine.migratePack(have.pack);
  if (haveP && !packSupersedes(p, haveP)){
    openModal({ title:`Put an older copy of ${packName(haveP)} in place of the newer one?`,
      html:`<p>This file is older than the copy of <b>${esc(packName(haveP))}</b> imported here. Importing it puts it in place of the newer one.</p>`,
      foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn primary" data-replacego>Put the older copy in place</button>`,
      bind(body, foot){
        foot.querySelector("[data-replacego]").onclick=()=>{ closeModal(); slotPack(p, chk.warnings, file); };
        foot.querySelector("[data-modalclose]").focus();
      } });
    return;
  }
  slotPack(p, chk.warnings, file);
}
// One setItem, so a pack that doesn't fit leaves what was there as it was.
function slotPack(p, warnings, file){
  try{ localStorage.setItem(packKey(p.meta.id), JSON.stringify({ pack:p, imported:new Date().toISOString() })); }
  catch(e){ notice("This browser is out of room for that pack."); return; }
  if (S.screen==="table"){
    renderTable();
    const el=$("main").querySelector("[data-tsearch]"); if (el) el.focus();
  } else {
    renderHome();
    const el=$("main").querySelector(attrSel("data-pcard", p.meta.id)); if (el) el.focus();
  }
  readIn("pack", p, { file, warnings });   // last: today's words are the toast's, the readout goes over the page (Decision 319)
}
// The picker on the empty Threats tab: its own input, and only a pack goes through.
function bindPackPicker(main){
  const btn=main.querySelector("[data-pslot]"), input=main.querySelector("#pack-file"); if (!btn || !input) return;
  btn.onclick=()=>input.click();
  input.onchange=()=>{
    const f=input.files[0]; if (!f) return;
    const rd=new FileReader();
    rd.onload=()=>{
      let raw;
      try{ raw=JSON.parse(rd.result); }catch(err){ notice("That file isn't a pack."); return; }
      if (Engine.fileKind(raw)!=="pack"){ notice("That file isn't a pack."); return; }
      gmImportFile(raw, "pack", f.name);
    };
    rd.readAsText(f);
    input.value="";
  };
}

// ── Home: Your packs ──
function gmPackCardHtml(e){
  const p=e.pack, n=p.entries.length, id=esc(e.id);
  const bits=[ p.meta.contentVersion.trim() ? `version ${p.meta.contentVersion.trim()}` : "", `${n} ${n===1?"entry":"entries"}`,
    whenText(e.imported) ? "imported "+whenText(e.imported) : "" ].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card" data-pcard="${id}" tabindex="-1">
    <div class="roster-top"><b class="roster-name">${esc(packName(p))}</b></div>
    <div class="roster-meta">${bits}</div>
    <div class="roster-actions"><button class="btn sm" data-premove="${id}">Remove</button></div></li>`;
}
function gmPacksHtml(){
  if (!featureOn("gm")) return "";
  const list=packEntries(); if (!list.length) return "";
  return `<section class="roster packs" aria-labelledby="packs-h">
      <h2 id="packs-h" class="roster-h">Your packs</h2>
      <ul class="roster-list">${list.map(gmPackCardHtml).join("")}</ul>
      <p class="step-note">Packs stay in this browser until you remove them. The file you imported is the copy that lasts.</p>
    </section>`;
}
function askRemovePack(e){
  const order=packEntries().map(x=>x.id), at=order.indexOf(e.id);
  askFirst({ title:`Remove ${packName(e.pack)}?`, text:"Your tables keep everyone you've used from it. Import the file to bring it back.", yes:"Remove",
    then(){
      removePack(e.id); renderHome();
      const next=order[at+1], el=next && $("main").querySelector(attrSel("data-premove", next)) || $("btn-import");
      if (el) el.focus();
    } });
}
function bindPacksHome(main){
  const list=packEntries();
  main.querySelectorAll("[data-premove]").forEach(b=>b.onclick=()=>{ const e=list.find(x=>x.id===b.dataset.premove); if (e) askRemovePack(e); });
}

// ── The Threats tab (Decision 182) ─────────────────────────────────────
// State is on S, as the cast's is: S.threatView ("threat", "npc" or "group"),
// S.threatQ and the four filters, S.threatOpen ({ pack, id }: an entry's page)
// and S.threatGroup (a group's page, or the one an entry was opened from).
// Every focus target carries an entry, group or pack id, never a position.
const THREAT_VIEWS = [["threat","Threats"], ["npc","People"], ["group","Groups"]];
const THREAT_WORDS = { threat:"threats", npc:"people", group:"groups" };
const entryKey = (pack, id) => `${pack}|${id}`;
// A tip kind gm.js adds must be new: it may add one to shared.js's TIPS, never replace one (a test reads both files).
// What a pack says about one of its own words, as a tip (139). A word with no text says nothing.
TIPS.packrec = term => {
  const [pid, sec, id]=String(term).split("|");
  const pack=packsMemo.find(p=>p.meta.id===pid), list=pack && ["origins","npcRoles","enemyRoles","tiers"].includes(sec) ? pack[sec] : null;
  const r=list && list.find(x=>String(x.id)===id);   // a tier's id is a number
  return r && String(r.text||"").trim() ? { title:r.name.trim() || (sec==="tiers" ? `Tier ${id}` : "Unnamed"), text:r.text } : null;
};
function packChipHtml(pack, sec, rec, label){
  const term=`${pack.meta.id}|${sec}|${rec.id}`, shown=label || rec.name;
  return TIPS.packrec(term) ? `<button type="button" class="tag" data-tip="packrec" data-term="${esc(term)}">${esc(shown)}</button>`
    : `<span class="tag plain">${esc(shown)}</span>`;
}
function threatFilterNow(){
  const choices=Engine.packChoices(packsMemo);
  // A choice a pack no longer offers filters nothing.
  const keep = (v, list) => { const w=String(v||"").toLowerCase(); return w && list.find(a=>a.toLowerCase()===w) || ""; };
  const tier=Number(S.threatTier);
  return { choices, view:S.threatView==="npc" || S.threatView==="group" ? S.threatView : "threat", q:S.threatQ||"",
    origin:keep(S.threatOrigin, choices.origins), npcRole:keep(S.threatRole, choices.npcRoles), enemyRole:keep(S.threatEnemy, choices.enemyRoles),
    tier:choices.tiers.includes(tier) ? tier : null };
}
const threatFiltering = f => !!(f.q.trim() || (f.view!=="group" && (f.origin || f.npcRole || f.enemyRole || f.tier!==null)));
function entryMetaText(pack, entry, multi){
  const found=Engine.packEntry([pack], pack.meta.id, entry.id);
  return [ entry.ref, found.origin && found.origin.name, found.npcRoles.length && `NPC role: ${found.npcRoles.map(r=>r.name).join(" / ")}`, found.enemyRole && `Enemy: ${found.enemyRole.name}`,
    entry.tier!==null ? `Tier ${entry.tier}` : "", multi ? packName(pack) : "" ].filter(Boolean).map(esc).join(" · ");
}
function threatCardHtml({ pack, entry }, multi){
  const key=esc(entryKey(pack.meta.id, entry.id)), bits=entryMetaText(pack, entry, multi);
  return `<li class="roster-card cast-card" data-tcard="${key}">
    <button class="cast-open" data-tentry="${key}">${esc(entry.name.trim() || "Unnamed")}</button>
    ${bits ? `<div class="roster-meta cast-meta">${bits}</div>` : ""}
    <div class="card-actions"><button class="btn sm" data-tcardcast="${key}" aria-label="Add ${esc(entry.name.trim() || "Unnamed")} to the cast">Add to cast</button>${encAddBtnHtml(`data-tcardenc="${key}"`, entry.name.trim() || "Unnamed", " sm")}</div></li>`;
}
function threatGroupCardHtml({ pack, group, members }, multi){
  const key=esc(entryKey(pack.meta.id, group.id)), o=group.origin && pack.origins.find(x=>x.id===group.origin);
  const bits=[ group.ref, o && o.name, members.map(m=>`${m.count}× ${m.entry.name.trim() || "Unnamed"}`).join(" · "), multi ? packName(pack) : "" ].filter(Boolean).map(esc).join(" · ");
  return `<li class="roster-card cast-card" data-tcard="${key}">
    <button class="cast-open" data-tgroup="${key}">${esc(group.name.trim() || "Unnamed")}</button>
    <div class="roster-meta cast-meta">${bits}</div>
    <div class="card-actions">${encAddBtnHtml(`data-tcardgrp="${key}"`, group.name.trim() || "Unnamed", " sm")}</div></li>`;
}
function threatListHtml(){
  const f=threatFilterNow(), multi=packsMemo.length>1;
  const rows = f.view==="group" ? Engine.packGroups(packsMemo, { q:f.q }) : Engine.packFilter(packsMemo, f);
  if (!rows.length){
    return threatFiltering(f)
      ? `<p class="step-note">Nothing matches.</p><p><button class="btn sm" data-tclear>Clear the filters</button></p>`
      : `<p class="step-note">Nothing in ${multi ? "these packs" : "this pack"} under ${esc(THREAT_WORDS[f.view])}.</p>`;
  }
  return `<ul class="roster-list">${rows.map(r=>f.view==="group" ? threatGroupCardHtml(r, multi) : threatCardHtml(r, multi)).join("")}</ul>`;
}
function threatsTabHtml(){
  if (!packsMemo.length){
    return `${emptyHtml("threats", true)}
      <p><button class="btn primary" data-pslot>Import a pack</button>
      <input type="file" id="pack-file" accept=".json,.shadows-pack.json" hidden></p>`;
  }
  const f=threatFilterNow(), c=f.choices;
  const sel = (attr, label, now, opts, text=x=>x) => `<label class="field"><span>${esc(label)}</span><select ${attr}><option value="">Any</option>${opts.map(o=>
    `<option value="${esc(o)}"${String(o)===String(now)?" selected":""}>${esc(text(o))}</option>`).join("")}</select></label>`;
  return `<div class="form-toggle cast-view" role="group" aria-label="View">${THREAT_VIEWS.map(([k,name])=>
      `<button type="button" data-tview="${k}" class="${k===f.view?"on":""}" aria-pressed="${k===f.view}">${esc(name)}</button>`).join("")}</div>
    <div class="threat-filters">
      <label class="field"><span>Search</span><input type="search" data-tsearch placeholder="Search ${esc(THREAT_WORDS[f.view])}" autocomplete="off" value="${esc(f.q)}"></label>
      ${f.view==="group" ? "" : sel("data-torigin","Origin", f.origin, c.origins)
        + sel("data-trole","NPC role", f.npcRole, c.npcRoles) + sel("data-tenemy","Enemy role", f.enemyRole, c.enemyRoles)
        + sel("data-ttier","Tier", f.tier===null ? "" : f.tier, c.tiers, n=>`Tier ${n}`)}
    </div>
    <div data-threatlist>${threatListHtml()}</div>`;
}

// ── An entry's page: what the book prints, and nothing to edit ──
function readBlockHtml(block){
  if (!block) return "";
  const r=Engine.npc(block), b=block, rows=[];
  for (const s of D.stats){ const v=r.stats[s.id]; if (v.value!==null) rows.push([s.id, v.value, castSigned(v.mod), v.mod>0 ? " pos" : v.mod<0 ? " neg" : ""]); }
  for (const d of D.derived.filter(x=>x.type==="sumOfModifiers")){ const a=r.authored[d.id]; if (a && a.used!==null) rows.push([d.id, a.used, authoredNote(a)]); }
  // The figures read as the sheet's numbers do, in Oxanium; a modifier is green above zero and magenta below it (S23).
  const stats=rows.map(([id, v, fig, sign])=>`<div class="cast-stat"><span class="cast-stat-id">${esc(id)}</span><b class="threat-val">${esc(v)}</b><span class="cast-fig${sign||""}">${esc(fig)}</span></div>`).join("");
  const skills=b.skills.filter(k=>k.name.trim() || k.total!==null).map(k=>`<li>${esc(k.name.trim() || "Skill")}${k.total!==null ? " "+esc(k.total) : ""}</li>`).join("");
  const list=(label, items)=>{ const l=items.filter(x=>x.trim()); return l.length ? `<div class="cast-lines"><span class="cast-sub">${esc(label)}</span><ul class="threat-list">${l.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>` : ""; };
  const traits=b.traits.filter(k=>k.name.trim() || k.text.trim()).map(k=>`<li>${k.name.trim() ? `<b>${esc(k.name)}</b> ` : ""}${esc(k.text)}</li>`).join("");
  const health=r.health ? `<p class="cast-health">Health <b>${r.health.total}</b> (${r.health.levels} Health Level${r.health.levels===1?"":"s"})</p>` : "";
  if (!stats && !skills && !health && !traits && !b.armor.some(x=>x.trim()) && !b.gear.some(x=>x.trim())) return "";
  return `<h2 class="cast-h sec-h" id="cast-block" tabindex="-1">Stat block</h2>${health}${stats ? `<div class="cast-stats">${stats}</div>` : ""}
    ${skills ? `<div class="cast-lines"><span class="cast-sub">Skills</span><ul class="threat-list">${skills}</ul></div>` : ""}
    ${list("Armor", b.armor)}${list("Gear", b.gear)}
    ${traits ? `<div class="cast-lines"><span class="cast-sub">Traits</span><ul class="threat-list">${traits}</ul></div>` : ""}`;
}
const threatText = (label, text) => String(text||"").trim() ? `<h2 class="cast-h sec-h">${esc(label)}</h2><p class="threat-text">${esc(text)}</p>` : "";
function entryPageHtml(found){
  const { pack, entry:e }=found, multi=packsMemo.length>1;
  const tier=e.tier!==null && (pack.tiers.find(t=>t.id===e.tier) || { id:e.tier, name:"" });
  const meta=[ e.ref.trim() && esc(e.ref), found.origin && packChipHtml(pack, "origins", found.origin),
    found.npcRoles.length && `NPC role: ${found.npcRoles.map(r=>packChipHtml(pack, "npcRoles", r)).join(" / ")}`,
    found.enemyRole && `Enemy: ${packChipHtml(pack, "enemyRoles", found.enemyRole)}`,
    tier && packChipHtml(pack, "tiers", tier, `Tier ${e.tier}`), multi && esc(packName(pack)) ].filter(Boolean).join(" · ");
  const member=S.threatMember && S.table.cast.find(n=>n.id===S.threatMember);
  const enc = S.threatEnc && encList().find(x=>x.id===S.threatEnc);
  const backText = enc ? `Back to ${esc(Engine.encounterTitle(enc))}` : member ? `Back to ${esc(member.name.trim() || "Unnamed")}` : S.threatGroup ? "Back to the group" : "Back to threats";
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button class="btn sm" data-tback="entry">${backText}</button>${encAddBtnHtml("data-tenc", "")}</div>
    <h1 class="step-title tbl-title cast-title" data-ttitle tabindex="-1">${esc(e.name.trim() || "Unnamed")}</h1>
    ${meta ? `<p class="roster-meta cast-meta">${meta}</p>` : ""}
    ${e.flavor.trim() ? `<p class="cast-line">${esc(e.flavor)}</p>` : ""}
    <p><button class="btn primary" data-tuse>Add to cast</button></p>
    ${threatText("Description", e.description)}${threatText("What they want", e.motivation)}${threatText("What they've got", e.resources)}
    ${threatText("Their line", e.line)}${threatText("If pushed", e.ifPushed)}
    ${readBlockHtml(e.block)}
    ${threatText("GM note", e.gmNote)}`;
}
function groupPageHtml({ pack, group:g, members }){
  const o=g.origin && pack.origins.find(x=>x.id===g.origin);
  const meta=[ g.ref.trim() && esc(g.ref), o && packChipHtml(pack, "origins", o), packsMemo.length>1 && esc(packName(pack)) ].filter(Boolean).join(" · ");
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button class="btn sm" data-tback="group">Back to threats</button>${encAddBtnHtml("data-tgrpenc", "")}</div>
    <h1 class="step-title tbl-title cast-title" data-ttitle tabindex="-1">${esc(g.name.trim() || "Unnamed")}</h1>
    ${meta ? `<p class="roster-meta cast-meta">${meta}</p>` : ""}
    ${members.length ? `<h2 class="cast-h sec-h">Who's in it</h2><ul class="threat-list threat-members">${members.map(m=>
      `<li>${m.count}× <button class="cast-open" data-tmember="${esc(entryKey(pack.meta.id, m.entry.id))}">${esc(m.entry.name.trim() || "Unnamed")}</button></li>`).join("")}</ul>` : ""}
    ${threatText("The situation", g.situation)}${threatText("Tactics", g.tactics)}`;
}
// The page to draw, if one is open and its record is still there: a pack
// removed in another tab leaves the list, not a page about nothing.
function threatPageNow(){
  const o=S.threatOpen;
  if (o){ const found=Engine.packEntry(packsMemo, o.pack, o.id); if (found) return { html:entryPageHtml(found) }; S.threatOpen=null; }
  const g=S.threatGroup;
  if (g){ const hit=Engine.packGroups(packsMemo, {}).find(x=>x.pack.meta.id===g.pack && x.group.id===g.id); if (hit) return { html:groupPageHtml(hit) }; S.threatGroup=null; }
  return null;
}
// An entry's page, from a card, a group's member or a cast member's From.
// `group` or `member` (a cast member's id) says where Back returns; any other way in clears both.
function openThreat(key, group, member, enc){
  const [pack, id]=String(key).split("|"), found=Engine.packEntry(packsMemo, pack, id); if (!found) return;
  S.tsection="threats"; S.threatOpen={ pack, id }; S.threatGroup=group||null; S.threatMember=member||null; S.threatEnc=enc||null; S.backEnc=null;
  if (!group) S.threatView = found.entry.kind==="npc" ? "npc" : "threat";
  scrollPageTop(); update();
  const el=$("main").querySelector("[data-ttitle]"); if (el) el.focus();
}
// Under a member's title: where the copy came from, a button while the pack is here.
function castFromHtml(n){
  const l=Engine.entryLink(packsMemo, n.from); if (!l.packId) return "";
  const name=esc(l.name.trim() || "Unnamed");
  return `<p class="cast-from">From ${l.here ? `<button class="cast-open" data-tfrom="${esc(entryKey(l.packId, l.id))}">${name}</button>` : name}</p>`;
}

function redrawThreatList(){
  const box=$("main").querySelector("[data-threatlist]"); if (!box) return;
  box.innerHTML=threatListHtml();
  bindThreatCards($("main"));
}
function bindThreatCards(main){
  main.querySelectorAll("[data-tentry]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); openThreat(b.dataset.tentry); });
  main.querySelectorAll("[data-tgroup]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); openGroup(b.dataset.tgroup); });
  main.querySelectorAll("[data-tcard]").forEach(li=>li.onclick=ev=>{ if (ev.target.closest("button")) return;
    const b=li.querySelector("[data-tentry], [data-tgroup]"); if (b) b.click(); });
  main.querySelectorAll("[data-tcardcast]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    const [pack, id]=String(b.dataset.tcardcast).split("|"), found=Engine.packEntry(packsMemo, pack, id);
    if (!found){ notice("No such entry."); return; }
    const r=Engine.castFromEntry(S.table, found.pack, id); if (!r.ok){ notice(r.why); return; }
    tableChange(()=>{}, false); notice(`${found.entry.name.trim() || "Unnamed"} is in the cast.`); });
  main.querySelectorAll("[data-tcardenc]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    const [pack, id]=String(b.dataset.tcardenc).split("|"); encAddPress({ kind:"entry", pack, id }, b.dataset.encname); });
  main.querySelectorAll("[data-tcardgrp]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation();
    const [pack, id]=String(b.dataset.tcardgrp).split("|"); encAddPress({ kind:"group", pack, id }, b.dataset.encname); });
  const clear=main.querySelector("[data-tclear]");
  if (clear) clear.onclick=()=>{ S.threatQ=""; S.threatOrigin=""; S.threatRole=""; S.threatEnemy=""; S.threatTier="";
    for (const sel of ["[data-tsearch]","[data-torigin]","[data-trole]","[data-tenemy]","[data-ttier]"]){ const el=main.querySelector(sel); if (el) el.value=""; }
    redrawThreatList(); const q=main.querySelector("[data-tsearch]"); if (q) q.focus(); };
}
function openGroup(key){
  const [pack, id]=String(key).split("|");
  if (!Engine.packGroups(packsMemo, {}).some(x=>x.pack.meta.id===pack && x.group.id===id)) return;
  S.threatGroup={ pack, id }; S.threatOpen=null; scrollPageTop(); update();
  const el=$("main").querySelector("[data-ttitle]"); if (el) el.focus();
}
function bindThreats(main){
  bindPackPicker(main);
  const focusFirst = (...sels) => { for (const s of sels){ const el=$("main").querySelector(s); if (el){ el.focus(); if (document.activeElement===el) return; } } };
  const back=main.querySelector("[data-tback]");
  if (back){ bindThreatPage(main, back, focusFirst); return; }
  main.querySelectorAll("[data-tview]").forEach(b=>b.onclick=()=>{ S.threatView=b.dataset.tview; renderTable(); focusFirst(attrSel("data-tview", S.threatView)); });
  const q=main.querySelector("[data-tsearch]"); if (!q) return;
  q.oninput=()=>{ S.threatQ=q.value; redrawThreatList(); };
  for (const [sel, key] of [["[data-torigin]","threatOrigin"], ["[data-trole]","threatRole"], ["[data-tenemy]","threatEnemy"], ["[data-ttier]","threatTier"]]){
    const el=main.querySelector(sel); if (el) el.onchange=()=>{ S[key]=el.value; redrawThreatList(); };
  }
  bindThreatCards(main);
}
function bindThreatPage(main, back, focusFirst){
  const entry=S.threatOpen, group=S.threatGroup;
  back.onclick=()=>{
    if (S.threatEnc && encList().some(e=>e.id===S.threatEnc)){
      S.encOpen=S.threatEnc; S.threatEnc=null; S.threatOpen=null; S.threatGroup=null; S.tsection="encounters"; scrollPageTop(); update();
      focusFirst(attrSel("data-eopenentry", entryKey(entry.pack, entry.id)), "[data-enext]"); return;
    }
    S.threatEnc=null;
    const member=entry && S.threatMember && S.table.cast.find(n=>n.id===S.threatMember);
    if (member){
      S.tsection="cast"; S.castOpen=member.id; S.castFrom=null; S.intAdd=null; S.threatOpen=null; S.threatMember=null;
      scrollPageTop(); update(); focusFirst("[data-tfrom]", "[data-cback]"); return;
    }
    S.threatMember=null;
    if (entry && group){ S.threatOpen=null; scrollPageTop(); update(); focusFirst(attrSel("data-tmember", entryKey(entry.pack, entry.id)), "[data-tback]"); return; }
    const key = entry ? entryKey(entry.pack, entry.id) : group ? entryKey(group.pack, group.id) : "";
    S.threatOpen=null; S.threatGroup=null; scrollPageTop(); update();
    focusFirst(attrSel(entry ? "data-tentry" : "data-tgroup", key), "[data-tsearch]", "[data-tview]");
  };
  main.querySelectorAll("[data-tmember]").forEach(b=>b.onclick=()=>openThreat(b.dataset.tmember, group));
  const encBtn=main.querySelector("[data-tenc]"), grpBtn=main.querySelector("[data-tgrpenc]");
  // Add to the encounter open on the Encounters tab: one row (a group, all its members), a notice, and the page stays.
  if (encBtn) encBtn.onclick=()=>encAddPress({ kind:"entry", pack:entry.pack, id:entry.id }, "They");
  if (grpBtn) grpBtn.onclick=()=>{
    const hit=group && Engine.packGroups(packsMemo, {}).find(x=>x.pack.meta.id===group.pack && x.group.id===group.id);
    encAddPress({ kind:"group", pack:group && group.pack, id:group && group.id }, hit ? hit.group.name.trim() || "Unnamed" : "They");
  };
  const use=main.querySelector("[data-tuse]");
  if (use) use.onclick=()=>{
    const found=Engine.packEntry(packsMemo, entry.pack, entry.id); if (!found){ notice("No such entry."); return; }
    const r=Engine.castFromEntry(S.table, found.pack, entry.id); if (!r.ok){ notice(r.why); return; }
    tableChange(()=>{}, false);
    // The copy opens, in the cast, in Edit with its name selected: a Street Tough is Vinnie from here (Decision 271). A filter that would hide it is cleared.
    S.tsection="cast"; S.castOpen=r.id; S.castFrom=null; S.intAdd=null; S.castView="cast"; S.threatMember=null; S.editing={ kind:"member", id:r.id };
    if (!Engine.castFilter(S.table, castFilterNow()).some(n=>n.id===r.id)){ S.castQ=""; S.castStatus="inplay"; S.castAff=""; }
    scrollPageTop(); update();
    const el=$("main").querySelector('[data-cf="name"]'); if (el){ el.focus(); el.select(); }
  };
}

// ── The Encounters tab (Decisions 188–190) ─────────────────────────────
// Who's in an encounter, whose turn it is, and every Condition on everyone. State is on S, so it
// goes with the open table and no further: S.encOpen (an encounter's id; it stays when the GM
// moves to Threats or Cast, where it comes first for their Add buttons), S.encPick and S.encQ (the cast
// picker), S.encCodex and S.encCodexQ (From the Codex), S.encPlayer (the encounter whose Add a player field is open, Decision 262), S.encDmg (a Hurt or Heal field open on a row), S.encHit (the Hit panel open on a row, with
// its fields and answers), S.encCond (the Add a Condition draft), S.encMore (rows whose More is open)
// S.encReset (the numbers and Keeps typed at a Reset) and S.encWrap (the wrap-up's draft, Decision 193). One of Hurt, Hit and the Condition form is
// open at a time.
// A rule the sheet names is a tap away, through the same tip (139): a Condition's, and a Pain Level's.
TIPS.condition = id => { const d=Engine.conditionById(id); return d && { title:d.name, text:d.effect, more:[d.recovery].filter(Boolean) }; };
// A trait's text on the active row (Decision 192): keyed row id | index in the block.
TIPS.enctrait = key => { const [row, i]=String(key).split("|"), e=encOpenNow(), v=e && Engine.encounterView(S.table, e.id, packsMemo).rows.find(x=>x.row.id===row),
  k=v && v.traits.find(x=>String(x.index)===i); return k && { title:k.name.trim() || "Trait", text:k.text }; };
// What Wave Initiative means (Decision 210): the book's words for it, in the table's.
TIPS.wave = () => ({ title:"Wave Initiative", text:"Whoever on each side is closest to the danger rolls Combat Sense for it. The side with the higher roll acts first, everyone on it in any order, then the next side. At the Reset, roll again if the fight has changed. The book runs a round “as individuals or as sides, in waves”." });
// The book's Surprise and Ambush (0530), a tap away from the Opening. The bonus and the Difficulty are the table's to apply.
const OPENING_LIMITS = "Surprise or Ambush is limited to once per encounter. Weapons with the Silent tag are an exception, so long as Stealth is not broken.";
TIPS.surprise = () => ({ title:"Surprise", text:"At least one attacker wins the check: the attackers' Stealth against the defenders' Awareness, made during Engagement.",
  more:["Attackers gain +1 to their first Attack roll.", "Surprised defenders are limited to Fast Actions on their first turn.", "No penalty to defense."], note:OPENING_LIMITS });
TIPS.ambush = () => ({ title:"Ambush", text:"Every attacker wins the check: the attackers' Stealth against the defenders' Awareness, made during Engagement.",
  more:["Attackers gain +3 to their first Attack roll.", "Ambushed defenders cannot act during the first round.", "Ambushed defenders cannot defend, and attacks are resolved against Difficulty 10."], note:OPENING_LIMITS });
TIPS.painlevel = lv => { const p=D.resources.healthLevels.painLevels.find(x=>String(x.level)===String(lv)); return p && { title:p.label, text:p.description }; };
const encList = () => Array.isArray(S.table.encounters) ? S.table.encounters : [];
function encOpenNow(){
  const e=S.encOpen && encList().find(x=>x.id===S.encOpen);
  if (!e) S.encOpen=null;
  return e || null;
}
// The encounter an Add to button means (Decision 211): the one open on the tab, else the running one,
// else the newest planned, else none (it then makes one). Computed on every draw, never stored.
const encTarget = () => Engine.encounterFor(S.table, S.encOpen);
// An Add to button always shows. `subject` names who it adds, for a screen reader, where a list holds many.
const encAddText = e => e ? `Add to encounter: ${Engine.encounterTitle(e)}` : "Add to a new encounter";
const encAddAria = (subject, e) => `Add ${subject} to ${e ? `the encounter ${Engine.encounterTitle(e)}` : "a new encounter"}`;
function encAddBtnHtml(attr, subject, cls=""){
  const e=encTarget();
  return ` <button class="btn${cls}" data-encadd ${attr} title="${esc(encAddText(e))}"${subject ? ` data-encname="${esc(subject)}" aria-label="${esc(encAddAria(subject, e))}"` : ""}>${esc(encAddText(e))}</button>`;
}
// After a press, every Add to button on the page names where the next one goes, in place.
function encRelabel(){
  const e=encTarget();
  $("main").querySelectorAll("[data-encadd]").forEach(b=>{
    b.textContent=encAddText(e); b.title=b.textContent;
    if (b.dataset.encname) b.setAttribute("aria-label", encAddAria(b.dataset.encname, e));
  });
}
// One press for every Add to button (Decision 211): the engine finds the encounter or makes one.
function encAddPress(src, name){
  const r=Engine.addToEncounter(S.table, S.encOpen, src, packsMemo);
  if (!r.ok){ notice(r.why); return; }
  tableChange(()=>{}, false);
  const enc=encList().find(x=>x.id===r.encId), title=enc ? Engine.encounterTitle(enc) : "the encounter", where=r.made ? `a new encounter, ${title}` : title;
  // A new encounter's toast opens it, beside its Undo (Decisions 212, 336).
  const open = r.made && enc ? { label:"Open", run:()=>goFight(enc.id, enc.rows[0] && enc.rows[0].id) } : null;
  if (src.kind==="group") notice(`${name}: ${r.ids.length} added to ${where}.`, open);
  else { const row=enc && enc.rows.find(x=>x.id===r.ids[0]); notice(`${row ? row.name : name} is in ${where}.`, open); }
  encRelabel();
}
// Where Back goes from a member's page the encounter sent the GM to.
const encBackTitle = () => { const e=S.backEnc && encList().find(x=>x.id===S.backEnc); return e ? Engine.encounterTitle(e) : ""; };
const encRounds = n => `${n} round${n===1?"":"s"}`;
const encCount = n => n ? `${n} in it` : "Nobody yet";

function encListHtml(t){
  const all=encList(), by=s=>all.filter(e=>e.status===s);
  const clocksOf = e => clockLinesHtml(Engine.clocksOn(t, { kind:"encounter", id:e.id }), { readOnly:e.status==="ended" });
  const day = e => { const d=Date.parse(e.updated || e.created); return Number.isFinite(d) ? new Date(d).toLocaleDateString() : ""; };
  const card = (e, meta) => { const clocks=clocksOf(e); return `<li class="roster-card cast-card${e.status==="running" ? " enc-live" : ""}" data-ecard="${esc(e.id)}">
    <button class="cast-open" data-enc-open="${esc(e.id)}">${esc(Engine.encounterTitle(e))}</button>
    <div class="roster-meta cast-meta">${esc(meta)}</div>${clocks}</li>`; };
  const sect = (h, items) => items.length ? `<h2 class="cast-h sec-h">${h}</h2><ul class="roster-list">${items.join("")}</ul>` : "";
  return `${all.length ? "" : emptyHtml("encounters", true)}
    ${sect("Running", by("running").map(e=>card(e, [`Round ${e.round}`, encCount(e.rows.length)].filter(Boolean).join(" · "))))}
    ${sect("Planned", by("planned").map(e=>card(e, [encCount(e.rows.length)].filter(Boolean).join(" · "))))}
    ${sect("Past encounters", by("ended").map(e=>card(e, [e.round ? encRounds(e.round) : "Not run", day(e)].filter(Boolean).join(" · "))))}
    <div class="cast-add">
      <label class="field"><span>Name</span><input type="text" data-enc-name placeholder="Warehouse job (optional)" autocomplete="off"></label>
      <button class="btn primary" data-enc-new>New encounter</button></div>`;
}

// ── A row ──
function encHealthHtml(v){
  const h=v.health, bits=[];
  // The HP figure is the readout (U1): styled as one, its words exactly the sentence's.
  if (h.total!==null) bits.push(`<span class="enc-hp${h.down ? " down" : hpTone(h.pain && { level:h.pain.level, down:false }, { damage:h.taken, massive:h.gone })}">${h.down ? `<b class="enc-down">Down</b>${h.pastZero ? ` · ${h.pastZero} past zero` : ""}` : `HP <span class="enc-count">${h.left}</span> / ${h.total}`}</span>`);
  // The number that counts (Decision 371): HP left, or what has been taken where there's no total.
  bits.push(h.total===null ? `<span class="enc-takenbox"><span class="enc-count">${h.taken}</span> taken</span>` : `${h.taken} taken`);
  if (h.levels!==null) bits.push(`${h.levelsLeft} of ${h.levels} Health Levels`);
  if (h.pain) bits.push(`<button type="button" class="tag" data-tip="painlevel" data-term="${esc(h.pain.level)}">${esc(h.pain.label)}</button>`);
  return `<p class="enc-health">${bits.join(" · ")}</p>`;
}
// One segment per Health Level under the sentence, the sheet's own (hlCellsOf): a row with none to draw gets none.
const ENC_SEG_MAX = 30;
function encSegsHtml(v){
  const h=v.health;
  if (h.levels===null || !(h.hpPer>0) || !(h.levels>0) || h.levels>ENC_SEG_MAX) return "";
  return `<span class="hl-mini enc-segs" aria-hidden="true">${hlCellsOf({ levels:h.levels, hpPer:h.hpPer, damage:h.taken, massive:h.gone }).map(c=>
    `<span class="seg ${c.gone?"gone":""} ${c.massive?"massive":""}"><i style="transform:scaleX(${c.frac.toFixed(2)})"></i></span>`).join("")}</span>`;
}
function encCondHtml(v, c, ended){
  const id=esc(v.row.id), label=c.name + (c.locationName ? ` (${c.locationName})` : "");
  const name = c.def ? `<button type="button" class="tag" data-tip="condition" data-term="${esc(c.id)}">${esc(label)}</button>` : `<span class="tag plain">${esc(label)}</span>`;
  const marks = c.counter ? `<span class="enc-marks">${esc(c.counter.label)} <span class="enc-markn">${c.marks}/${c.counter.max}</span>${ended ? "" :
    ` <button class="btn sm" data-emarks="${id}|${c.index}|-1" aria-label="Fewer ${esc(c.counter.label)}">−</button><button class="btn sm" data-emarks="${id}|${c.index}|1" aria-label="More ${esc(c.counter.label)}">+</button>`}</span>` : "";
  return `<li class="cond-chip enc-cond">${name}
    ${c.rounds ? `<small>${esc(encRounds(c.rounds))}</small>` : ""}${c.source ? `<small class="enc-src">${esc(c.source)}</small>` : ""}
    ${c.note ? `<small class="enc-src">${esc(c.note)}</small>` : ""}${marks}
    ${ended ? "" : `<button class="btn sm" data-econdrm="${id}|${c.index}" aria-label="Remove ${esc(label)}">Remove</button>`}</li>`;
}
// The word that armor's breaking stamps (Decision 371).
const brokeHtml = word => ` · <span class="enc-broke">${word}</span>`;
// A claimed row's worn piece as the sheet reads it (Decision 257): the row's line and its Hit panel's.
const seatArmorText = (name, die, w) => `${esc(name)} · PROT ${esc(die || "—")} · ${resOffHtml(w, `RES +${w.res}`)} · DUR ${w.integrity}/${w.integrityMax}${w.scrapped ? brokeHtml("Scrap") : w.compromised ? brokeHtml("Compromised")+": RES is gone" : ""}`;
// The armor on one line (Decision 191): the Gear piece, what it stops, its Durability; or the printed line, marked.
function encArmorHtml(v){
  const a=v.armor; if (!a || a.line===null) return "";
  let main;
  if (a.seat) main = seatArmorText(a.piece.name, a.die, a);
  else if (!a.piece) main = `${esc(a.line)} · not a piece the book lists`;
  else if (a.scrapped) main = `${esc(a.piece.name)}${brokeHtml("Scrap")}`;
  else main = `${esc(a.piece.name)} · stops ${a.stops.prot + (a.compromised ? 0 : a.stops.res)} · DUR ${a.integrity}/${a.integrityMax}${a.compromised ? brokeHtml("Compromised")+": RES is gone" : ""}`;
  return `<p class="enc-armor">${main}</p>${a.extra ? `<p class="enc-armor enc-armor-extra">${esc(a.extra)}</p>` : ""}`;
}
// What the row's NPC rolls (Decision 336): its best attack, then its next two skills by total, as the block prints them.
// Every row with a block, planned, running or ended. It wraps; it never scrolls sideways.
function encRollsHtml(v){
  if (!v.rolls || !v.rolls.length) return "";
  return `<p class="enc-rolls" aria-label="Rolls: ${esc(v.rolls.map(k=>`${k.name} ${k.total}`).join(", "))}">${v.rolls.map(k=>
    `<span class="enc-roll">${esc(k.name)} <b>${esc(k.total)}</b></span>`).join(" · ")}</p>`;
}
function encTraitsHtml(v, running){
  if (!running || !v.active || !v.traits.length) return "";
  return `<p class="enc-traits"><span>Traits:</span> ${v.traits.map(k=>
    `<button type="button" class="tag" data-tip="enctrait" data-term="${esc(v.row.id)}|${k.index}">${esc(k.name.trim() || "Trait")}</button>`).join(" ")}</p>`;
}

// ── Hit: the panel, its preview and the prompts the hit raises ──
const hlWords = n => `${n} Health Level${n===1 ? "" : "s"}`;
const condNames = ids => (ids||[]).map(id=>{ const c=Engine.conditionById(id); return c ? c.name : id; }).join(", ");
const encHitNew = row => ({ row, damage:"", type:D.damageTypes[0].id, cat:"regular", ap:false, spell:false, melee:false, prot:"", nat:{}, pw:{}, silver:false, loc:D.armorRules.defaultHitLocation, from:"", shock:"", atZero:"", conds:{}, err:"" });
// A claimed row's hit is the sheet's own input (Decision 257): the player's PROT roll, Natural Armor ticks, spell and melee.
const encHitInput = (d, seat) => Object.assign({ damage:d.damage, gone:d.damage, damageType:d.type, category:d.cat, ap:d.ap, location:d.loc, from:d.from },
  seat ? { spell:d.spell, melee:d.melee, protRoll:d.prot, natural:Object.keys(d.nat).filter(k=>d.nat[k]), powers:Object.keys(d.pw).filter(k=>d.pw[k]), silver:d.silver===true } : {});
const encSeatOn = r => { const e=encOpenNow(); return !!(r && r.kind==="pc" && e && Engine.rowCharacter(S.table, e.id, r.id)); };
function encHitRow(){ const e=encOpenNow(), d=S.encHit; return e && d ? e.rows.find(r=>r.id===d.row) || null : null; }
function encHitTicked(d, res){ return res.prompts.conditions.filter(id=>id in d.conds ? d.conds[id] : res.prompts.always.includes(id)); }
function encHitPreview(res, pc){
  const bits=[];
  if (res.bypassesArmor){
    bits.push(`Massive: ${hlWords(pc ? res.gone : res.levelsLost)} gone`);
    if (!pc && res.scrap) bits.push(`${res.armor.name} scrapped`);
  } else if (pc){
    bits.push(res.after.levels!==null ? `${res.through} through` : `${res.through} taken`);
    if (res.after.levels!==null) bits.push(hlWords(res.lostThisHit));
  } else {
    const a=res.armor;
    if (res.doubled) bits.push(`${copy("hitDoubled")} (${res.doubled.from} → ${res.doubled.to})`);
    if (a && a.piece && res.covered){
      bits.push(`${a.name} stops ${res.absorbed} (PROT ${res.prot}${res.res ? ` + RES ${res.res}` : ""})`);
      if (res.resSkipped) bits.push(`RES doesn't apply: ${res.resSkipped==="ap" ? "AP" : res.resSkipped==="compromised" ? "Compromised" : `not against ${res.type.name}`}`);
    } else if (a && a.piece) bits.push(`Not covered: ${(Engine.locationById(res.location)||{}).name || res.location}`);
    bits.push(`${res.through} through`, hlWords(res.lostThisHit));
  }
  if (res.after.down) bits.push("Down");
  return bits.join(" · ");
}
// A claimed row's preview, in the sheet's own terms (Decision 257).
function encSeatPreview(res){
  const bits=[], a=res.armor;
  if (res.immuneBy){ bits.push(`${res.immuneBy}: no damage`); if (res.after.down) bits.push("Down"); return bits.join(" · "); }   // Decision 267: nothing to soak, so no armor line
  if (res.bypassesArmor){
    bits.push(`Massive: ${hlWords(res.levelsLost)} gone`);
    if (res.scrap) bits.push(`${a.name} scrapped`);
    else if (res.integrityLost > 0) bits.push(`${a.name} DUR −${res.integrityLost}`);
  } else {
    if (res.doubled) bits.push(`${copy("hitDoubled")} (${res.doubled.from} → ${res.doubled.to})`);
    if (a && res.covered){
      bits.push(`${a.name} stops ${res.absorbed} (PROT ${res.prot}${res.res ? ` + RES ${res.res}` : ""})`);
      if (res.resSkipped) bits.push(`RES doesn't apply: ${res.resSkipped==="ap" ? "AP" : res.resSkipped==="compromised" ? "Compromised" : `not against ${res.type.name}`}`);
    } else if (a) bits.push(`Not covered: ${(Engine.locationById(res.location)||{}).name || res.location}`);
    if (res.natural.absorbed) bits.push(`Natural Armor stops ${res.natural.absorbed}`);
    if (res.witherHalved) bits.push(`${res.witherHalved.by} halves it: ${res.witherHalved.from} → ${res.witherHalved.to}`);
    if (res.silverHalved) bits.push(`${res.silverHalved.by} halves it: ${res.silverHalved.from} → ${res.silverHalved.to}`);
    bits.push(`${res.through} through`, hlWords(res.lostThisHit));
    if (res.integrityLost > 0) bits.push(`DUR −${res.integrityLost}`);
  }
  if (res.after.down) bits.push("Down");
  return bits.join(" · ");
}
// The check this hit raises, Shock or At zero (never both), or the line that says there is none. A typed PC has nothing to
// press, so the question itself takes focus from the cue.
function encHitCheckHtml(d, st){
  const { res, seat } = st, typed=st.pc && !seat, names=condNames;
  const p=res.ok ? res.prompts : {}, pc=st.pc || seat, who = pc ? "they make a " : "";
  const ask = (key, label) => typed ? "" : `<span class="form-toggle" role="group" aria-label="${esc(label)}">
      <button type="button" data-ehit-ans="${key}|pass" class="${d[key]==="pass" ? "on" : ""}" aria-pressed="${d[key]==="pass"}">Passed</button>
      <button type="button" data-ehit-ans="${key}|fail" class="${d[key]==="fail" ? "on" : ""}" aria-pressed="${d[key]==="fail"}">Failed</button></span>`;
  const box = (text, key, label) => `<div class="enc-prompt"${typed ? ` tabindex="-1"` : ""}><p>${text}</p>${ask(key, label)}</div>`;
  if (p.shock) return box(`Shock: ${who}${esc(p.shock.check)}${pc ? " on their sheet" : ""}. Failed: ${esc(names(p.shock.onFail))}.`, "shock", "Shock check");
  if (p.atZero) return box(`At zero: ${who}${esc(p.atZero.check)}${pc ? " on their sheet" : ""}. Passed: ${esc(names(p.atZero.onPass))}. Failed: ${esc(names(p.atZero.onFail))}.`, "atZero", "At Zero check");
  return `<p class="enc-nocheck">No check to make.</p>`;
}
// What Type and Kind say the hit can cause, drawn from the start: the notes, a Death Mark, and the Conditions. Once the hit
// resolves and can't: the Death Mark line goes, keeping its room, and a Condition's box is disabled with its tick kept.
function encHitCondsHtml(d, st){
  const { res, ahead } = st;
  const on = id => id in d.conds ? d.conds[id] : ahead.always.includes(id);
  const out=[];
  if (ahead.enemy) out.push(`<p class="enc-armor enc-armor-extra">${esc(D.armorRules.enemyText)}</p>`);
  ahead.notes.forEach(n=>out.push(`<p class="enc-armor enc-armor-extra">${esc(n)}</p>`));
  if (ahead.deathMark) out.push(`<div class="enc-prompt enc-hit-mark${res.ok && !res.prompts.deathMark ? " off" : ""}"><p>Dying: this hit is a Death Mark.</p></div>`);
  if (ahead.conditions.length){
    out.push(`<div class="enc-prompt"><p>This hit can cause:</p><ul class="enc-offered">${ahead.conditions.map(id=>{
      const c=Engine.conditionById(id), loc=c.location ? Engine.locationById(ahead.location) : null, off=res.ok && !res.prompts.conditions.includes(id);
      return `<li><label class="enc-check"><input type="checkbox" data-ehit-cond="${esc(id)}"${on(id) ? " checked" : ""}${off ? " disabled" : ""}> ${esc(c.name + (loc ? ` (${loc.name})` : ""))}</label>
        <button type="button" class="tag" data-tip="condition" data-term="${esc(id)}" aria-label="What ${esc(c.name)} does">?</button></li>`; }).join("")}</ul></div>`);
  }
  return out.join("");
}
// What this hit could ask before its damage is known: the engine's own answer to one big enough to get through, so
// what a Type and Kind can cause stays the engine's rule.
function encHitAhead(d, r, seat){
  const res=Engine.resolveEncounterHit(S.table, S.encOpen, r.id, encHitInput(Object.assign({}, d, { damage:"1000000", prot:"1" }), seat));
  if (!res.ok) return { conditions:[], always:[], notes:[], deathMark:null, enemy:false, location:d.loc };
  return { conditions:res.prompts.conditions, always:res.prompts.always, notes:res.notes||[], deathMark:res.prompts.deathMark,
    enemy:r.kind!=="pc" && !!(res.armor && res.armor.piece), location:res.location };
}
function encHitState(d, r){
  const seat=encSeatOn(r), pc=r.kind==="pc" && !seat;
  return { seat, pc, res:Engine.resolveEncounterHit(S.table, S.encOpen, r.id, encHitInput(d, seat)), ahead:encHitAhead(d, r, seat) };
}
const encHitPreviewText = st => st.res.ok ? (st.seat ? encSeatPreview(st.res) : encHitPreview(st.res, st.pc)) : st.res.why;
const encHitErrHtml = d => d.err ? `<p class="enc-err" role="alert">${esc(d.err)}</p>` : "";
// The check nobody has answered, named for the foot's button; "" when none waits.
const encHitDue = (d, st) => !st.res.ok ? "" : st.res.prompts.shock && !d.shock ? "Shock check" : st.res.prompts.atZero && !d.atZero ? "At zero" : "";
// The result, Cancel and Apply, pinned to the bottom of the screen while the form runs past it. The preview is one node,
// a polite live region changed in place; a refusal takes its place until the next edit.
function encHitFootHtml(d, st){
  const due=encHitDue(d, st);
  return `<div class="enc-hit-foot"><div class="enc-hit-res${d.err ? " refused" : ""}"><p class="enc-preview${st.res.ok ? "" : " enc-refusal"}" data-ehit-preview role="status" aria-live="polite">${esc(encHitPreviewText(st))}</p>
    <div data-ehit-err>${encHitErrHtml(d)}</div></div>
    <div class="enc-hit-btns"><button type="button" class="btn sm enc-hit-cue${due ? "" : " off"}" data-ehit-cue>${esc(due || "Shock check")}</button>
    <button type="button" class="btn sm" data-ehit-cancel>Cancel</button><button type="button" class="btn sm primary" data-ehit-apply${st.res.ok ? "" : " disabled"}>Apply</button></div></div>`;
}
function encHitHtml(v){
  const d=S.encHit, r=v.row, seat=encSeatOn(r), pc=r.kind==="pc" && !seat, massive=d.cat==="massive";
  const ch = seat ? Engine.rowCharacter(S.table, S.encOpen, r.id) : null, st = encHitState(d, r);
  const toggle = (attr, label, items, off) => `<span class="form-toggle" role="group" aria-label="${esc(label)}">${items.map(([val, label, on])=>
    `<button type="button" ${attr}="${esc(val)}" class="${on ? "on" : ""}" aria-pressed="${on}"${off ? " disabled" : ""}>${esc(label)}</button>`).join("")}</span>`;
  // Fields, then what the hit can cause, then the result with Cancel and Apply. The foot is a child of .enc-hit, or it doesn't pin.
  return `<div class="enc-hit" data-ehitpanel="${esc(r.id)}">
    <div class="enc-hit-fields">
    <label class="field enc-f-dmg${pc ? " typed" : ""}"><span>${pc ? (massive ? "Health Levels gone" : "Got through") : "Damage"}</span><input type="number" min="0" step="1" inputmode="numeric" data-ehit-damage value="${esc(d.damage)}"></label>
    <label class="field enc-f-type"><span>Type</span><select data-ehit-type>${D.damageTypes.map(t=>`<option value="${esc(t.id)}"${t.id===d.type ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
    <div class="field enc-f-kind"><span>Kind</span>${toggle("data-ehit-cat", "Kind", D.damageCategories.map(c=>[c.id, c.name, c.id===d.cat]))}</div>
    <label class="field enc-f-loc"><span>Where</span><select data-ehit-loc>${D.bodyLocations.map(l=>`<option value="${esc(l.id)}"${l.id===d.loc ? " selected" : ""}>${esc(l.name)}</option>`).join("")}</select></label>
    ${pc ? "" : `<div class="field enc-f-ap"><span>Armor</span>${toggle("data-ehit-ap", "Armor-piercing", [["1", "Armor-piercing", d.ap]], seat && massive)}</div>`}
    ${seat ? encSeatAsksHtml(d, ch, r) : ""}
    <label class="field enc-f-from"><span>From</span><input type="text" data-ehit-from value="${esc(d.from)}" placeholder="Rook's SMG" autocomplete="off"></label>
    </div>
    <div class="enc-hit-asks"><div class="enc-hit-conds" data-ehit-conds>${encHitCondsHtml(d, st)}</div><div class="enc-hit-check" data-ehit-check>${encHitCheckHtml(d, st)}</div></div>
    ${encHitFootHtml(d, st)}</div>`;
}
// The PROT field: asked when armor could answer. An immune hit (Decision 267) has nothing to soak, so it isn't. While the
// seat wears armor its place is kept, so the fields after it don't move.
const encSeatProtHtml = (d, worn, bypass, probe) => !worn ? "" : !bypass && !(probe.ok && probe.immuneBy) && (!probe.ok || probe.covered)
  ? `<label class="field"><span>PROT roll</span><input type="text" inputmode="numeric" pattern="[0-9]*" data-ehit-prot value="${esc(d.prot)}"></label>`
  : `<div class="field enc-prot-gap" aria-hidden="true"><span>PROT roll</span><input type="text" disabled></div>`;
// What the player's own Take a hit also asks (Decision 257): PROT roll, From a spell, melee, Natural Armor ticks.
function encSeatAsksHtml(d, ch, r){
  const bypass=d.cat==="massive", as=Engine.armorState(ch), worn=as.worn, nat=Engine.naturalArmor(ch, Object.keys(d.nat).filter(k=>d.nat[k]));
  const probe=Engine.resolveEncounterHit(S.table, S.encOpen, r.id, encHitInput(d, true));
  const check = (attr, on, label) => `<label class="check enc-check"><input type="checkbox" ${attr}${on ? " checked" : ""}> ${esc(label)}</label>`;
  const bits=[];
  if (!bypass && d.ap && (nat.base>0 || nat.conditional.length)) bits.push(check("data-ehit-spell", d.spell, "From a spell"));
  if (!bypass && Engine.hitAsks(ch).melee) bits.push(check("data-ehit-melee", d.melee, copy("hitMelee")));
  // Decision 267 (HQ15): immunity writes nothing, so a seat's hit offers it; Null Field and Odin's Aegis spend or run down, which a seat's clone would lose.
  const ans=Engine.hitAnswers(ch);
  ans.immune.forEach(x=>bits.push(check(`data-ehit-pow="${esc(x.id)}"`, d.pw[x.id], `${x.name}: immune to Physical`)));
  if (d.cat==="withering" && Engine.hitAsks(ch).silver) bits.push(check("data-ehit-silver", d.silver, "From silver"));
  const own=ans.absorb.concat(ans.react).map(x=>x.name);   // only the powers this copy holds
  if (own.length) bits.push(`<p class="enc-armor enc-armor-extra" data-ehit-ownsheet>${esc(own.join(" and "))} ${own.length>1 ? "answer" : "answers"} on the player's own sheet.</p>`);
  // The sheet's own armor problems ("2 body pieces are marked worn…") say which piece counts.
  const armor = (worn ? `<p class="enc-armor enc-seat-armor">${seatArmorText(worn.name, worn.prot, worn)}</p>`
    : `<p class="enc-armor enc-seat-armor">No body armor worn</p>`) + as.problems.map(p=>`<p class="enc-armor enc-armor-extra">${esc(p)}</p>`).join("");
  const prot = encSeatProtHtml(d, worn, bypass, probe);
  const natLine = nat.base>0 || nat.conditional.length
    ? `<p class="enc-armor enc-seat-armor">Natural Armor ${nat.total}</p>${nat.conditional.map(c=>check(`data-ehit-nat="${esc(c.id)}"`, c.active, `${c.name} (${c.amount ? `+${c.amount}` : `answers ${c.resAgainst.join(", ")}`}, ${c.while})`)).join("")}` : "";
  const ticks = x => x ? `<div class="enc-hit-ticks">${x}</div>` : "";
  return `<div class="enc-seat-asks">${ticks(bits.join(""))}${armor}<span class="enc-protslot" data-ehit-protslot>${prot}</span>${ticks(natLine)}</div>`;
}
function encCondFormHtml(v){
  const d=S.encCond, def=Engine.conditionById(d.id);
  return `<div class="enc-condform" data-econdform="${esc(v.row.id)}">
    <label class="field"><span>Condition</span><select data-econd-id><option value="">Choose…</option>${D.conditions.map(c=>
      `<option value="${esc(c.id)}"${c.id===d.id?" selected":""}>${esc(c.name)}</option>`).join("")}</select></label>
    ${def && def.location ? `<label class="field"><span>Body part</span><select data-econd-loc><option value="">Body part…</option>${D.bodyLocations.map(l=>
      `<option value="${esc(l.id)}"${l.id===d.loc?" selected":""}>${esc(l.name)}</option>`).join("")}</select></label>` : ""}
    <label class="field"><span>Source</span><input type="text" data-econd-src value="${esc(d.source)}" placeholder="Corner Shot's burst" autocomplete="off"></label>
    <label class="field"><span>Rounds</span><input type="number" min="1" step="1" inputmode="numeric" data-econd-rounds value="${esc(d.rounds)}" placeholder="Until it's dealt with"></label>
    <div class="enc-condbtns"><button class="btn sm primary" data-econd-add>Add</button><button class="btn sm" data-econd-cancel>Cancel</button></div>
    ${d.err ? `<p class="enc-err" role="alert">${esc(d.err)}</p>` : ""}</div>`;
}
// Quick stats (Decision 337): HP, armor, Combat Sense and one attack, each filled from the block the row reads.
// Only a field the GM changed is saved. HP is a list because the block derives Health from BOD.
function encStatsHtml(v, e){
  const rid=esc(v.row.id), cur=Engine.rowStatsView(S.table, e.id, v.row.id), steps=Engine.hpSteps();
  const hpOpts=steps.map(x=>[x.bod, x.hp]);
  if (cur.bod!==null && !steps.some(x=>x.bod===cur.bod) && cur.hp!==null) hpOpts.push([cur.bod, cur.hp]);
  const atks=D.skills.filter(k=>k.attack===true), a=cur.attack;
  return `<form class="enc-stats" data-estatsform="${rid}" aria-label="Quick stats for ${esc(v.label)}">
    <label class="field"><span>HP</span><select data-estats-bod><option value="">—</option>${hpOpts.map(([bod, hp])=>`<option value="${bod}"${bod===cur.bod ? " selected" : ""}>HP ${hp}</option>`).join("")}</select></label>
    <label class="field"><span>Armor</span><select data-estats-armor><option value="">None from the catalog</option>${Engine.bodyArmorChoices().map(x=>`<option value="${esc(x.id)}"${x.id===cur.armor ? " selected" : ""}>${esc(x.name)} · stops ${x.stops}</option>`).join("")}</select></label>
    <label class="field"><span>Combat Sense</span><input type="number" step="1" inputmode="numeric" data-estats-cs value="${numAttr(cur.combatSense)}"></label>
    <div class="enc-stats-atk" role="group" aria-label="Attack">
      <label class="field"><span>Attack</span><select data-estats-atk><option value="">—</option>${atks.map(k=>`<option value="${esc(k.id)}"${a && a.skill===k.id ? " selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label>
      <label class="field"><span>Total</span><input type="number" step="1" inputmode="numeric" data-estats-atkn value="${numAttr(a ? a.total : null)}"></label>
      <label class="field enc-stats-weapon"><span>Weapon (optional)</span><input type="text" data-estats-weapon value="" autocomplete="off"></label></div>
    <div class="enc-condbtns"><button class="btn sm primary" type="submit">Save</button><button class="btn sm" type="button" data-estatscancel>Cancel</button></div></form>`;
}
function encRowHtml(v, e, sides){
  const r=v.row, id=esc(r.id), ended=e.status==="ended", running=e.status==="running", seat=!!v.seat, pc=r.kind==="pc" && !seat;
  const ref = r.kind==="entry" && v.from && v.from.packId ? (()=>{
    const f=Engine.packEntry(packsMemo, v.from.packId, v.from.id), label=(f && f.entry.ref.trim()) || v.from.name.trim() || "Codex";
    return v.from.here ? `<button type="button" class="tag" data-eopenentry="${esc(entryKey(v.from.packId, v.from.id))}">${esc(label)}</button>` : `<span class="tag plain">${esc(label)}</span>`; })() : "";
  const name = r.kind==="cast" && r.cast && !v.gone ? `<button type="button" class="cast-open enc-name" data-eopencast="${esc(r.cast.id)}">${esc(v.label)}</button>`
    : v.gone ? `<s class="enc-name">${esc(v.label)}</s><span class="vh">, removed</span>`
    : seat ? `<button type="button" class="cast-open enc-name" data-eopenseat="${esc(v.seat.tag)}">${esc(v.label)}</button>` : `<b class="enc-name">${esc(v.label)}</b>`;
  const hurtM = e.status==="planned" && r.kind==="cast" && r.cast && !v.gone ? S.table.cast.find(n=>n.id===r.cast.id) : null;
  const hurt = hurtM && hurtM.wounds ? `<span class="enc-hurt">Hurt: ${esc(hurtM.wounds.damage)} damage${hurtM.wounds.massive ? `, ${esc(hurtM.wounds.massive)} Massive` : ""}</span>` : "";
  const mark = r.kind==="pc" ? `<span class="tag plain">PC</span>` : r.kind==="cast" ? `<span class="tag plain">Cast</span>` : ref;
  const num = (attr, val, label) => ended ? `${esc(label)} ${val===null ? "—" : esc(val)}`
    : `<label class="enc-num"><span>${esc(label)}</span><input type="number" step="1" inputmode="numeric" ${attr}="${id}" value="${numAttr(val)}"></label>`;
  const aware = pc && !seat ? num("data-eaware", v.awareness, "Awareness") : v.awareness!==null ? `<span class="enc-num">Awareness ${esc(v.awareness)}</span>` : "";
  const waiting = running && r.delay ? r.delay : null;
  // Running, Combat Sense is a fact about the row, read as text in its head; the field to fix it is under More (Decision 270).
  const csText = running && e.by!=="wave";
  // Hit and Heal are the row's own (U1); Hurt stands in where a row can't be hit, and a waiting row leads with Act now.
  // A Down row offers no Hit unless it's Dying, when a hit is a Death Mark. The rest is under More.
  const dying = v.conditions.some(c=>c.id==="dying"), hitOn = v.canHit && (!v.health.down || dying);
  const take = lead => `<button class="btn sm${lead ? " primary" : ""}" data-edmg="${id}|1">Hurt</button>`;
  // Quick stats (Decision 337): a cast member's or a Codex copy's row, never a PC's, and not one whose member is gone.
  const statsOpen = !pc && !seat && r.kind!=="pc" && !v.gone;
  const acts = ended ? "" : `<div class="enc-acts">
      ${waiting && !r.out ? `<button class="btn sm" data-eacnow="${id}">Act now</button>` : ""}${!v.canHit ? take(true) : hitOn ? `<button class="btn sm primary" data-ehit="${id}">Hit</button>` : ""}${statsOpen && v.health.total===null ? `<button class="btn sm" data-estats="${id}|top">Stats</button>` : ""}<button class="btn sm" data-edmg="${id}|-1">Heal</button>
      <details class="enc-more" data-emore="${id}"${S.encMore && S.encMore[r.id] ? " open" : ""}><summary>More</summary>
        <div class="enc-more-grp" data-emore-grp="play" role="group" aria-labelledby="emg-play-${id}"><p class="enc-more-h" id="emg-play-${id}">Play</p>
          <div class="enc-more-acts">${v.canHit ? take(false) : ""}<button class="btn sm" data-econdopen="${id}">Add a Condition</button>${running && v.active ? `<button class="btn sm" data-edelay-open="${id}">Delay</button>` : ""}</div></div>
        <div class="enc-more-grp" data-emore-grp="setup" role="group" aria-labelledby="emg-setup-${id}"><p class="enc-more-h" id="emg-setup-${id}">Setup</p>
          ${r.kind==="cast" ? "" : `<label class="field"><span>Name</span><input type="text" data-ename="${id}" value="${esc(r.name)}" autocomplete="off"></label>`}
          ${statsOpen ? `<button class="btn sm" data-estats="${id}|more">Quick stats</button>` : ""}
          ${csText ? num("data-eorder", r.order, "Combat Sense") : ""}
          <div class="form-toggle" role="group" aria-label="${esc(v.label)}">
            <button type="button" data-elast="${id}" class="${r.last?"on":""}" aria-pressed="${r.last}">Goes last</button>
            <button type="button" data-eout="${id}" class="${r.out?"on":""}" aria-pressed="${r.out}">Out</button></div>
          ${sides ? `<label class="field"><span>Side</span><select data-eside="${id}">${sides.map(s=>`<option value="${esc(s.id)}"${s.id===v.side ? " selected" : ""}>${esc(s.title)}</option>`).join("")}</select></label>` : ""}</div>
        <div class="enc-more-grp enc-more-rm" data-emore-grp="remove" role="group" aria-label="Remove"><button class="btn sm danger" data-erm="${id}">Remove</button></div></details></div>
    ${S.encDmg && S.encDmg.row===r.id ? `<form class="enc-dmg" data-edmgform="${id}">
        <input type="number" min="0" step="1" inputmode="numeric" data-edmgn aria-label="${S.encDmg.sign>0?"HP lost":"HP healed"}">
        <button class="btn sm primary" type="submit">OK</button><button class="btn sm" type="button" data-edmgcancel>Cancel</button></form>` : ""}
    ${S.encStats && S.encStats.row===r.id && statsOpen ? encStatsHtml(v, e) : ""}
    ${S.encHit && S.encHit.row===r.id && v.canHit ? encHitHtml(v) : ""}
    ${S.encCond && S.encCond.row===r.id ? encCondFormHtml(v) : ""}
    ${S.encDelay && S.encDelay.row===r.id && v.active ? `<form class="enc-dmg" data-edelayform="${id}">
        <input type="text" data-edelay-until placeholder="the door opens" aria-label="Until…" autocomplete="off">
        <button class="btn sm primary" type="submit">OK</button><button class="btn sm" type="button" data-edelaycancel>Cancel</button></form>` : ""}`;
  // The opening's reminder (253): shown on the rows it applies to, never applied.
  const openTag = !v.opening ? "" : v.opening==="attacker" ? `+${e.opening && e.opening.kind==="ambush" ? 3 : 1} on their first attack roll`
    : v.opening==="ambushed" ? "Ambushed: no turn, can't defend, hit at Difficulty 10" : "Surprised: Fast Actions only";
  // A claimed row reads the character, and an unclaimed one that once answered to a seat says why it doesn't (Decision 257).
  const joinNames = ns => ns.length<2 ? ns.join("") : `${ns.slice(0, -1).join(", ")} and ${ns[ns.length-1]}`;
  const seatLine = seat ? `<p class="enc-seat">From ${esc(v.seat.name)}'s sheet${stampText(v.seat.updated) ? ` · file from ${esc(stampText(v.seat.updated))}` : ""}</p>`
    : v.unclaimed==="clash" ? `<p class="enc-seat">${esc(joinNames(v.clashNames))} ${v.clashNames.length>2 ? "all answer to this name, so it counts as none of them" : "both answer to this name, so it counts as neither"}.</p>`
    : v.unclaimed==="nocopy" ? `<p class="enc-seat">${esc(v.seatName)} has no copy at this table yet. Import their file to read it here.</p>` : "";
  const pcFields = pc && !ended ? `<div class="enc-pcnums">${num("data-ehp", r.hp, "HP")}${num("data-elevels", r.levels, "Health Levels")}</div>` : "";
  // The member an entry row was kept as (Decision 193): a tap to their page, struck through once they're removed.
  const kept = v.kept ? `<p class="enc-kept">Kept as ${v.kept.gone ? `<s>${esc(v.kept.name)}</s><span class="vh">, removed</span>`
    : `<button type="button" class="cast-open enc-name" data-eopencast="${esc(r.kept.id)}">${esc(v.kept.name)}</button>`}</p>` : "";
  return `<li class="enc-row${v.active?" active":""}${r.out?" out":""}" data-erow="${id}" tabindex="-1"${v.active ? ` aria-current="step"` : ""}>
    <div class="enc-head"${running && !r.out ? ` data-eturn="${id}"` : ""}>${name} ${mark}${hurt ? " "+hurt : ""}${v.active ? ` <span class="tag plain enc-now">Now</span>` : ""}${r.out ? ` <span class="tag plain">Out</span>` : ""}${v.acted && !waiting ? ` <span class="tag plain">Done</span>` : ""}${openTag ? ` <span class="tag plain enc-open-tag">${esc(openTag)}</span>` : ""}${r.last ? ` <span class="tag plain">Goes last</span>` : ""}
      ${e.by==="wave" ? "" : csText ? `<span class="enc-cs"><span class="enc-cs-k">CS</span> <span class="enc-cs-v">${r.order===null ? "—" : esc(r.order)}</span></span>` : num("data-eorder", r.order, "Combat Sense")}${v.ties ? `<span class="tag enc-tied">Tied: reroll</span>` : ""}${aware ? ` ${aware}` : ""}</div>
    ${waiting ? `<p class="enc-wait">Waiting${waiting.until.trim() ? `: ${esc(waiting.until)}` : ""}</p>` : ""}${kept}${seatLine}${encHealthHtml(v)}${encSegsHtml(v)}${encRollsHtml(v)}${encArmorHtml(v)}${pcFields}${encTraitsHtml(v, running)}
    ${v.conditions.length ? `<ul class="enc-conds">${v.conditions.map(c=>encCondHtml(v, c, ended)).join("")}</ul>` : ""}
    ${acts}</li>`;
}

// ── Reset: what ticks, what runs out, what asks for a save ──
function encResetNow(){ return S.encReset || (S.encReset={ sources:{}, keep:{} }); }
function encResetInput(){
  const s=encResetNow().sources, out={};
  for (const k of Object.keys(s)){ out[k]={}; for (const i of Object.keys(s[k])) out[k][i]=s[k][i]; }
  return { sources:out };
}
function encResetHtml(e, v){
  const st=encResetNow(), res=Engine.resolveEncounterReset(S.table, e.id, encResetInput());
  const rows=res.rows, quiet=[];
  const body = rows.map(x=>{
    if (!x.ticks.length && !x.expiring.length && !x.recovery.length && !x.dying && x.missed===null && !x.heals.length && !x.ends.length){ const vw=v.rows.find(r=>r.row.id===x.rowId); quiet.push(vw ? vw.label : (x.name.trim() || "Unnamed")); return ""; }
    const id=esc(x.rowId), view=v.rows.find(r=>r.row.id===x.rowId), shown=view ? view.label : x.name;
    const ticks = x.ticks.map(k=> k.source
      ? `<li><label class="enc-num"><span>${esc(k.name)}:</span><input type="number" min="0" step="1" inputmode="numeric" required data-esrc="${id}|${k.index}" value="${esc(((st.sources[x.rowId]||{})[k.index])??"")}"><span>HP</span></label></li>`
      : `<li>${esc(k.name)}: ${k.hp} HP</li>`).join("");
    const out = x.expiring.map(k=>{
      const key=`${x.rowId}|${k.index}`, keep=!!st.keep[key];
      return `<li>${esc(k.name)}${k.source ? ` <small class="enc-src">${esc(k.source)}</small>` : ""}
        <span class="form-toggle" role="group" aria-label="${esc(k.name)}">
          <button type="button" data-ekeep="${esc(key)}|end" class="${keep?"":"on"}" aria-pressed="${!keep}">End</button>
          <button type="button" data-ekeep="${esc(key)}|keep" class="${keep?"on":""}" aria-pressed="${keep}">Keep</button></span></li>`; }).join("");
    const saves = x.recovery.map(k=>`<li><b>${esc(k.name)}:</b> ${esc(k.recovery)}</li>`).join("");
    const dc = x.dyingIndex!==null ? view && view.conditions.find(c=>c.index===x.dyingIndex) : null;
    // Decision 220: the marks first, then the check, which is asked every Reset while Dying.
    const mk = x.dyingMarks ? `${x.dyingMarks} source${x.dyingMarks===1 ? "" : "s"} ticked: ${x.dyingMarks} Death Mark${x.dyingMarks===1 ? "" : "s"}.` : "";
    const dyingWords = [mk, x.dying ? (mk ? "Then " : "") + esc(x.dying) + (mk ? "." : "") : ""].filter(Boolean).join(" ");
    const dying = x.dying || x.dyingMarks ? `<li><b>Dying:</b> ${dyingWords}${dc && dc.counter ? ` <span class="enc-marks">${esc(dc.counter.label)} ${dc.marks}/${dc.counter.max}
        <button class="btn sm" data-emarks="${id}|${dc.index}|-1" aria-label="Fewer ${esc(dc.counter.label)}">−</button><button class="btn sm" data-emarks="${id}|${dc.index}|1" aria-label="More ${esc(dc.counter.label)}">+</button></span>` : ""}</li>` : "";
    const missed = x.missed===null ? "" : `<p class="enc-wait">${x.missed.trim() ? `Waited for “${esc(x.missed)}”. It never came: no action this round.` : "Waited. Nothing came: no action this round."}</p>`;
    // Decision 268 (HQ24): a seat's row keeps no Withering, so nothing heals here; the line says what heals on the player's own sheet.
    const heals = x.heals.length ? `<p class="step-note" data-eheals="${id}">${esc(x.heals.join(" and "))} ${x.heals.length===1 ? "heals" : "heal"} on the player's own sheet.</p>` : "";
    const clot = x.ends.map(e=>`<p class="step-note" data-eends="${id}">${esc(e.by)} ends ${esc(e.name)} on the player's own sheet.</p>`).join("");
    return `<section class="enc-reset-row"><h3 class="cast-h rec-name">${esc(shown.trim() || "Unnamed")}</h3>
      ${missed}${heals}${clot}${ticks || dying ? `<ul class="enc-list">${ticks}${dying}</ul>` : ""}
      ${out ? `<p class="cast-sub">Runs out now</p><ul class="enc-list">${out}</ul>` : ""}
      ${saves ? `<p class="cast-sub">Calls for a check</p><ul class="enc-list">${saves}</ul>` : ""}</section>`;
  }).join("");
  // Waves (Decision 261): the next round's rolls, in the sides' own order so a field doesn't move as it is typed.
  const next = e.by==="wave" ? `<section class="enc-reset-row"><h3 class="cast-h rec-name">Next round</h3><p class="step-note">If the fight has changed, each side rolls Combat Sense again.</p>
      <div class="enc-side-head">${(e.sides || []).map(s=>`<label class="enc-num"><span>${esc(Engine.sideTitle(e, s.id))}</span><input type="number" step="1" inputmode="numeric" data-esideroll="${esc(s.id)}" value="${numAttr(s.roll)}" aria-label="Combat Sense, ${esc(Engine.sideTitle(e, s.id))}"></label>`).join("")}</div></section>` : "";
  return `<section class="enc-reset" aria-labelledby="enc-reset-h"><h2 class="cast-h sec-h" id="enc-reset-h" tabindex="-1">Reset: round ${e.round} ends</h2>
    ${next}${body}${quiet.length ? `<p class="step-note">Nothing on: ${esc(quiet.join(", "))}.</p>` : ""}
    <p><button class="btn primary" data-efinish${res.ok ? "" : " disabled"}>Finish the round</button></p>
    ${res.ok ? "" : `<p class="step-note">${esc(res.why)}</p>`}</section>`;
}

// ── The wrap-up: End on a running encounter (Decision 193) ──
// The draft is S.encWrap = { enc, rows:{ [rowId]:{ keep, name, status, line, text } }, diff, err }; nothing is
// written until End the encounter. A field left alone is absent, so it reads the engine's default.
function encWrapNow(e){ return S.encWrap && S.encWrap.enc===e.id && e.status==="running" ? S.encWrap : null; }
function encWrapDraft(id){ return S.encWrap.rows[id] || (S.encWrap.rows[id]={}); }
function encEndedWords(u){
  const x=u.ended, bits=[];
  if (x.levels!==null) bits.push(x.down ? "Down" : `${Math.max(0, x.levelsLeft)} of ${x.levels} Health Levels`);
  if (x.conditions.length) bits.push(x.conditions.join(", "));
  return bits.join(" · ") || "Nothing recorded";
}
// What the record will say above the figures (Decision 241): the engine's sentence for the line End will write.
function encWrapSentence(u, e, crew){
  const st=S.encWrap.rows[u.row.id]||{}, keep=u.kind!=="cast";
  const status=st.status ?? (keep ? "alive" : u.status);
  const killed = keep ? status==="dead" : status==="dead" && u.status!=="dead";
  const link=!keep && u.row.cast && typeof u.row.cast==="object" ? u.row.cast.id : null;
  if (!keep && typeof link!=="string") return "";
  // A Keep's name as End will write it: what's typed, else the row's (castFromRow).
  const who = keep ? { kind:"cast", id:"", name:String(st.name ?? "").trim() || u.row.name } : { kind:"cast", id:link };
  const x={ kind:killed ? "killed" : "fought", cast:[who], crew, encounter:{ kind:"encounter", id:e.id }, date:localDay(), text:"" };
  return `${sentenceHtml(S.table, x, { plain:true })}:`;
}
function encWrapRowHtml(u, e, crew, labels){
  const st=S.encWrap.rows[u.row.id]||{}, id=esc(u.row.id), name=esc(labels.get(u.row.id) || u.name);
  const statusSel = cur => `<label class="field"><span>Status</span><select data-ew-status="${id}">${Object.keys(CAST_STATUS_LABELS).map(k=>
    `<option value="${esc(k)}"${k===cur?" selected":""}>${esc(CAST_STATUS_LABELS[k])}</option>`).join("")}</select></label>`;
  const lineOn = st.line!==false;
  const lineBox = `<label class="enc-check"><input type="checkbox" data-ew-line="${id}"${lineOn?" checked":""}> Add this fight to their record</label>
    ${lineOn ? `<p class="step-note" data-ew-sent="${id}">${encWrapSentence(u, e, crew)}</p><label class="field"><span>What the record says</span><textarea data-ew-text="${id}" rows="2">${esc(st.text ?? u.line)}</textarea></label>` : ""}`;
  let body;
  if (u.kind==="cast"){
    body = u.gone ? `<p class="step-note">Removed from the cast, so there is no record to add to.</p>`
      : `${statusSel(st.status ?? u.status)}${lineBox}`;
  } else {
    body = `<label class="enc-check"><input type="checkbox" data-ew-keep="${id}"${st.keep?" checked":""}> Keep as a cast member</label>
      ${st.keep ? `<label class="field"><span>Name</span><input type="text" data-ew-name="${id}" value="${esc(st.name ?? u.row.name)}" autocomplete="off"></label>
        ${statusSel(st.status ?? "alive")}${lineBox}` : ""}`;
  }
  // Wounds go with the member out of the fight (Decision 294): a cast row's, and a Kept copy's.
  const c=u.carries, hurtBits=c ? [c.damage>0 ? `${c.damage} damage` : "", c.massive>0 ? `${c.massive} Massive level${c.massive===1 ? "" : "s"}` : ""].filter(Boolean).join(" and ") : "";
  const carries = !hurtBits || u.gone ? "" : u.kind==="cast" ? `<p class="step-note" data-ew-carries="${id}">Carries ${esc(hurtBits)} into the next fight</p>`
    : st.keep ? `<p class="step-note" data-ew-carries="${id}">Kept, carrying ${esc(hurtBits)}</p>` : "";
  return `<li class="enc-row" data-ewrow="${id}"><div class="enc-head"><b class="enc-name">${u.gone ? `<s>${name}</s>` : name}</b>
      <span class="tag plain">${u.kind==="cast" ? "Cast" : "Codex"}</span></div>
    <p class="enc-health">${esc(encEndedWords(u))}</p>${carries}${body}</li>`;
}
// What the players are told about armor wear: the die for the fight, and who rolls it.
function encWearSays(w, diff){
  const die = (w.dice.find(d=>d.id===diff)||{}).die;
  return !die ? "" : w.hit.length ? `${w.hit.map(h=>h.name).join(", ")}: roll ${die} for armor wear on your sheet.` : "No player took a hit.";
}
function encWearHtml(w){
  if (!w.crew.length && !w.hit.length) return "";
  const says = encWearSays(w, S.encWrap.diff);
  return `<section class="enc-wear"><h3 class="cast-h sec-h">Armor wear</h3>
    <label class="field"><span>How hard was it</span><select data-ew-diff><option value="">Choose…</option>${w.dice.map(d=>
      `<option value="${esc(d.id)}"${d.id===S.encWrap.diff?" selected":""}>${esc(`${d.name} (${d.die})`)}</option>`).join("")}</select></label>
    <p class="step-note" data-ew-says>${esc(says)}</p></section>`;
}
function encWrapHtml(e, title){
  const w=Engine.encounterWrapUp(S.table, e.id), labels=new Map(Engine.encounterView(S.table, e.id, packsMemo).rows.map(v=>[v.row.id, v.label]));
  return `<section class="enc-wrap" aria-labelledby="enc-wrap-h"><h2 class="cast-h rec-name" id="enc-wrap-h" data-ew-h tabindex="-1">Wrap up ${esc(title)}</h2>
    <p class="step-note">Nothing is saved until you end it.</p>
    ${w.rows.length ? `<ul class="enc-rows">${w.rows.map(u=>encWrapRowHtml(u, e, w.crew, labels)).join("")}</ul>` : ""}
    ${encWearHtml(w)}
    <p class="enc-condbtns"><button class="btn primary" data-ew-end>End the encounter</button><button class="btn" data-ew-cancel>Cancel</button></p>
    ${S.encWrap.err ? `<p class="enc-err" role="alert">${esc(S.encWrap.err)}</p>` : ""}</section>`;
}

// ── How it ended (TM4): the page an ended fight stays on until the GM leaves it ──
// One line each, players included, from the view (which works on an ended fight). Total: a row with no health says what it has.
function encOverLine(v){
  const h=v.health || {}, conds=(v.conditions||[]).map(c=>c.name);
  const state=h.down ? "Down" : Number.isFinite(h.total) && Number.isFinite(h.left) ? `${h.left} of ${h.total} HP` : h.taken>0 ? `${h.taken} HP taken` : conds.length ? "" : "No damage recorded";
  return [v.row.out ? "Out" : "", state, ...conds].filter(Boolean);
}
function encOverHtml(v, over){
  const lines=v.rows.map(x=>`<li class="int-line"><b>${esc(x.label)}</b> · ${esc(encOverLine(x).join(" · "))}</li>`);
  if (over.wear) lines.push(`<li class="int-line">${esc(over.wear)}</li>`);
  return `<section class="enc-over" aria-labelledby="enc-over-h"><h2 class="cast-h sec-h" id="enc-over-h" data-eover-h tabindex="-1">Encounter over</h2>
    ${lines.length ? `<ul class="int-list">${lines.join("")}</ul>` : ""}</section>`;
}

// ── The encounter ──
function encPickHtml(e){
  const q=foldName(S.encQ);
  const inIt=new Set(e.rows.filter(r=>r.cast).map(r=>r.cast.id));
  const members=Engine.castFilter(S.table, { q:S.encQ||"", status:"all" });
  // Decision 337: a name nobody in the cast has makes a new NPC, in the fight, with its quick stats open.
  const typed=(S.encQ||"").trim(), makes=q.length>=2 && !members.some(n=>foldName(n.name)===q);
  const make=makes ? `<ul class="roster-list"><li class="roster-card enc-pickrow"><span class="enc-name">New NPC: "${esc(typed)}"</span>
      <button class="btn sm" data-enc-newnpc aria-label="Add a new NPC named ${esc(typed)}">Add</button></li></ul>` : "";
  return `<div data-encpicklist>${members.length ? `<ul class="roster-list">${members.map(n=>`<li class="roster-card enc-pickrow"><span class="enc-name">${esc(n.name.trim() || "Unnamed")}</span>
      ${inIt.has(n.id) ? `<span class="step-note">Already in</span>` : `<button class="btn sm" data-enc-addcast="${esc(n.id)}" aria-label="Add ${esc(n.name.trim() || "Unnamed")}">Add</button>`}</li>`).join("")}</ul>`
    : `<p class="step-note">${q ? "No one matches." : "No one in the cast yet."}</p>`}${make}</div>`;
}
// From the Codex (Decision 211): the slotted packs' entries and groups, from two characters, 25 at most.
const CODEX_SHOWN = 25;
function encCodexMatches(){
  const q=S.encCodexQ||"";
  if (foldName(q).length<2) return null;
  // Entries in pack order (SQ4), the book's own order within a pack, then groups.
  const at=r=>[packsMemo.indexOf(r.pack), r.pack.entries.indexOf(r.entry)];
  const rows=[...Engine.packFilter(packsMemo, { view:"threat", q }), ...Engine.packFilter(packsMemo, { view:"npc", q })]
    .sort((a, b)=>{ const x=at(a), y=at(b); return x[0]-y[0] || x[1]-y[1]; })
    .map(r=>({ kind:"entry", ...r })).concat(Engine.packGroups(packsMemo, { q }).map(r=>({ kind:"group", ...r })));
  return rows;
}
function encCodexHtml(){
  const rows=encCodexMatches(), multi=packsMemo.length>1;
  if (!rows) return `<div data-enccodexlist><p class="step-note">Type a name, a role or an origin.</p></div>`;
  if (!rows.length) return `<div data-enccodexlist><p class="step-note">Nothing matches.</p></div>`;
  const li=r=>{
    const isG=r.kind==="group", name=(isG ? r.group.name : r.entry.name).trim() || "Unnamed", key=esc(entryKey(r.pack.meta.id, isG ? r.group.id : r.entry.id));
    const meta=isG ? r.members.map(m=>`${m.count}× ${m.entry.name.trim() || "Unnamed"}`).map(esc).join(" · ") : entryMetaText(r.pack, r.entry, multi);
    return `<li class="roster-card enc-pickrow"><span class="enc-name">${esc(name)}${isG ? ` <span class="step-note">Group</span>` : ""}${meta ? `<span class="roster-meta cast-meta">${meta}</span>` : ""}</span>
      <button class="btn sm" data-enc-addcodex="${key}" data-enc-codexkind="${r.kind}" aria-label="Add ${esc(name)}">Add</button></li>`;
  };
  const more=rows.length - CODEX_SHOWN;
  return `<div data-enccodexlist><ul class="roster-list">${rows.slice(0, CODEX_SHOWN).map(li).join("")}</ul>${more>0 ? `<p class="step-note">${more} more. Keep typing.</p>` : ""}</div>`;
}
// The crew as buttons (Decision 262): a seat already in the fight is disabled and marked In, the engine's own rule.
function encCrewHtml(e){
  const picks=Engine.seatPicks(S.table, e.rows.filter(r=>r.kind==="pc").map(r=>r.name)), open=S.encPlayer===e.id;
  return `<div class="crew-btns" role="group" aria-label="Crew">${picks.map(p=>p.in
    ? `<button type="button" class="btn crew-btn" data-enc-seat="${esc(p.tag)}" disabled aria-label="${esc(p.name)}, already in">${esc(p.name)} <span class="crew-in" aria-hidden="true">In</span></button>`
    : `<button type="button" class="btn crew-btn" data-enc-seat="${esc(p.tag)}">${esc(p.name)}</button>`).join("")}${crewAddHtml(open, "data-enc-player")}</div>
    ${open ? crewFieldHtml("data-enc-pname", "data-enc-addplayer") : ""}`;
}
function encAddHtml(e){
  return `<section class="enc-add"><h2 class="cast-h sec-h">Add</h2>
    <p><button class="btn" data-enc-pick aria-expanded="${!!S.encPick}">From the cast</button></p>
    ${S.encPick ? `<label class="field"><span>Search the cast</span><input type="search" data-enc-q value="${esc(S.encQ||"")}" autocomplete="off"></label>${encPickHtml(e)}` : ""}
    ${encCrewHtml(e)}
    ${packsMemo.length ? `<p><button class="btn" data-enc-codex aria-expanded="${!!S.encCodex}">From the Codex</button></p>
    ${S.encCodex ? `<label class="field"><span>Search the Codex</span><input type="search" data-enc-codexq value="${esc(S.encCodexQ||"")}" autocomplete="off"></label>${encCodexHtml()}` : ""}`
      : `<p class="step-note">From the Codex: import a pack on Threats.</p>`}</section>`;
}
// A side's Combat Sense in waves (Decision 261): a field while its roll can change (the engine says so, `open`),
// the number as text mid-round, and nothing when the fight has ended with none.
function encSideRollHtml(s, ended){
  if (s.open) return `<label class="enc-num"><span>Combat Sense</span><input type="number" step="1" inputmode="numeric" data-esideroll="${esc(s.id)}" value="${numAttr(s.roll)}"></label>`;
  return ended && s.roll===null ? "" : `<span class="enc-num">Combat Sense ${s.roll===null ? "—" : esc(s.roll)}</span>`;
}
// A side under Wave Initiative (Decisions 210, 261): its heading, its Combat Sense and a tie between sides, a More
// for its name and Remove, and its rows. The crew's name and the last other side can't be changed or taken away.
function encSideHtml(s, v, e){
  const ended=e.status==="ended", crew=s.id==="crew", id=esc(s.id), others=v.sides.length - 1;
  const more = ended ? "" : `<details class="enc-more enc-side-more" data-emore="${id}"${S.encMore && S.encMore[s.id] ? " open" : ""}><summary>More</summary>
      ${crew ? "" : `<label class="field"><span>Name</span><input type="text" data-esidename="${id}" value="${esc(((e.sides || []).find(x=>x.id===s.id) || {}).name || "")}" placeholder="${esc(s.title)}" autocomplete="off"></label>`}
      ${crew || others < 2 ? "" : `<button class="btn sm danger" data-esiderm="${id}">Remove side</button>`}</details>`;
  const rows = s.rowIds.map(rid=>v.rows.find(r=>r.row.id===rid)).filter(Boolean);
  return `<section class="enc-side" data-eside-sec="${id}">
    <div class="enc-side-head"><h2 class="enc-side-h" tabindex="-1">${esc(s.title)}</h2>${encSideRollHtml(s, ended)}${s.tied ? `<span class="tag enc-tied">Tied: reroll</span>` : ""}${more}</div>
    ${rows.length ? `<ul class="enc-rows">${rows.map(r=>encRowHtml(r, e, ended ? null : v.sides)).join("")}</ul>` : `<p class="step-note">Nobody on this side.</p>`}</section>`;
}
// The plan (252): the book's Encounter Design worksheet. Labels and printed lists are 2642's words.
// A long worksheet label is a short one and a hint (U1); the hint is the field's description, not its placeholder.
const planField = (d, key, label, hint) => hint
  ? `<label class="field"><span>${esc(label)}</span><small class="field-hint" id="eplan-${key}-hint">${esc(hint)}</small><textarea data-eplan="${key}" rows="3" aria-describedby="eplan-${key}-hint">${esc(d[key])}</textarea></label>`
  : `<label class="field"><span>${esc(label)}</span><textarea data-eplan="${key}" rows="3">${esc(d[key])}</textarea></label>`;
const planList = (items, tag) => `<${tag} class="enc-prompts">${items.map(x=>`<li>${esc(x)}</li>`).join("")}</${tag}>`;
const advRemoveLabel = (a, i) => a.who.trim() ? `Remove ${a.who.trim()}` : `Remove adversary ${i+1}`;
function encAdvHtml(e, v){
  const d=v.design, names=v.rows.map(r=>r.name);
  return `<datalist id="eadv-names">${names.map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
    ${d.adversaries.map((a, i)=>`<div class="enc-adv" role="group" aria-label="Adversary ${i+1}" data-eadvrow="${i}">
      <label class="field"><span>NPC/Enemy</span><input type="text" list="eadv-names" data-eadv="${i}|who" value="${esc(a.who)}" autocomplete="off"></label>
      <label class="field"><span>Goals</span><textarea data-eadv="${i}|goals" rows="2">${esc(a.goals)}</textarea></label>
      <label class="field"><span>Tactics</span><textarea data-eadv="${i}|tactics" rows="2">${esc(a.tactics)}</textarea></label>
      <label class="field"><span>Leverage/Pressure</span><textarea data-eadv="${i}|leverage" rows="2">${esc(a.leverage)}</textarea></label>
      <button type="button" class="btn sm danger" data-eadvrm="${i}" aria-label="${esc(advRemoveLabel(a, i))}">Remove</button></div>`).join("")}`;
}
function encPlanEditHtml(e, v){
  const d=v.design, P=Engine.ENCOUNTER_PROMPTS;
  const open = S.encPlan && e.id in S.encPlan ? S.encPlan[e.id] : e.status==="planned";
  return `<details class="enc-plan" data-eplan-d="${esc(e.id)}"${open ? " open" : ""}><summary><h2 class="cast-h sec-h">The plan</h2></summary>
    <h3 class="ref-sub">Encounter Basics</h3>
    ${planField(d, "hook", "Scene Hook / Trigger")}${planField(d, "stakes", "Core Stakes")}${planField(d, "objectives", "Player Objectives")}
    <h3 class="ref-sub">NPCs / Adversaries</h3>
    <div data-eadvs>${encAdvHtml(e, v)}</div>
    <p><button type="button" class="btn sm" data-eadvadd>Add an adversary</button></p>
    <h3 class="ref-sub">Environment &amp; Hazards</h3>
    ${planField(d, "terrain", "Terrain", "Cover, elevation, visibility")}${planField(d, "hazards", "Hazards / Pressure Points")}${planField(d, "city", "NYTE City Interactions")}
    <h3 class="ref-sub">Objectives Beyond “Defeat Enemy”</h3>
    <div class="form-toggle enc-objs" role="group" aria-label="Objectives Beyond “Defeat Enemy”">${Engine.ENCOUNTER_OBJECTIVES.map(o=>
      `<button type="button" data-eobj="${o.id}" class="${d.beyond.includes(o.id) ? "on" : ""}" aria-pressed="${d.beyond.includes(o.id)}">${esc(o.name)}</button>`).join("")}</div>
    ${planField(d, "beyondNotes", "Notes")}
    <h3 class="ref-sub">Escalation &amp; Consequences</h3>
    ${planField(d, "escalations", "Possible Escalations")}${planField(d, "failure", "Consequences of Failure")}${planField(d, "success", "Consequences of Success")}
    <h3 class="ref-sub">Finding an Out</h3>
    ${planField(d, "escapes", "Planned Escape Options")}
    <p class="cast-sub">Improvised GM Exit Options</p>${planList(P.exits, "ul")}
    ${planField(d, "failsafe", "Fail-Safe Narrative Outcome")}
    <h3 class="ref-sub">Hooks for Next Scene</h3>
    ${planField(d, "threads", "New threads", "Clues, NPC attitudes")}${planField(d, "milestones", "Character goals", "Links to goals and Milestones")}
    <h3 class="ref-sub">GM Notes / Improv Prompts</h3>
    ${planList(P.questions, "ol")}
    ${planField(d, "pivot", "Quick pivot", "If the encounter goes off-script")}
    <h3 class="ref-sub">When Momentum Stalls</h3>
    ${planList(P.stalls, "ul")}
    ${planField(d, "stalls", "Notes")}</details>`;
}
// An ended encounter's plan: only what was written, as text. Absent when nothing was.
function encPlanReadHtml(v){
  const d=v.design, field=(label, text)=> text.trim() ? `<p class="enc-plan-field"><b>${esc(label)}</b> ${esc(text)}</p>` : "";
  const advs=d.adversaries.filter(a=>a.who.trim() || a.goals.trim() || a.tactics.trim() || a.leverage.trim());
  const picked=Engine.ENCOUNTER_OBJECTIVES.filter(o=>d.beyond.includes(o.id));
  const section=(h, body)=> body ? `<h3 class="ref-sub">${h}</h3>${body}` : "";
  const body=[
    section("Encounter Basics", field("Scene Hook / Trigger", d.hook) + field("Core Stakes", d.stakes) + field("Player Objectives", d.objectives)),
    section("NPCs / Adversaries", advs.length ? `<ul class="enc-prompts">${advs.map(a=>`<li><b>${esc(a.who.trim() || "Unnamed")}</b>${a.goals.trim() ? ` · Goals: ${esc(a.goals)}` : ""}${a.tactics.trim() ? ` · Tactics: ${esc(a.tactics)}` : ""}${a.leverage.trim() ? ` · Leverage/Pressure: ${esc(a.leverage)}` : ""}</li>`).join("")}</ul>` : ""),
    section("Environment &amp; Hazards", field("Terrain", d.terrain) + field("Hazards / Pressure Points", d.hazards) + field("NYTE City Interactions", d.city)),
    section("Objectives Beyond “Defeat Enemy”", (picked.length ? `<ul class="enc-prompts">${picked.map(o=>`<li>${esc(o.name)}</li>`).join("")}</ul>` : "") + field("Notes", d.beyondNotes)),
    section("Escalation &amp; Consequences", field("Possible Escalations", d.escalations) + field("Consequences of Failure", d.failure) + field("Consequences of Success", d.success)),
    section("Finding an Out", field("Planned Escape Options", d.escapes) + field("Fail-Safe Narrative Outcome", d.failsafe)),
    section("Hooks for Next Scene", field("New threads", d.threads) + field("Character goals", d.milestones)),
    section("GM Notes / Improv Prompts", field("Quick pivot", d.pivot)),
    section("When Momentum Stalls", field("Notes", d.stalls)) ].join("");
  return body ? `<h2 class="cast-h sec-h">The plan</h2>${body}` : "";
}
// The opening (253): set while planned, or in round 1 before anyone has acted; text after.
function encOpeningHtml(v){
  const cur=v.opening ? v.opening.kind : "none";
  const kinds=[["none", "None"], ["surprise", "Surprise"], ["ambush", "Ambush"]];
  return `<div class="enc-opening" data-eopening>
    <div class="tag-choice"><span>Opening</span><div class="form-toggle" role="group" aria-label="Opening">${kinds.map(([k, name])=>
      `<button type="button" data-eopen-kind="${k}" class="${k===cur ? "on" : ""}" aria-pressed="${k===cur}">${name}</button>`).join("")}</div>
      <span class="enc-tips"><button type="button" class="tag" data-tip="surprise" data-term="surprise" aria-label="What Surprise means">Surprise ?</button>
      <button type="button" class="tag" data-tip="ambush" data-term="ambush" aria-label="What Ambush means">Ambush ?</button></span></div>
    ${v.opening ? `<div class="tag-choice"><span>By</span><div class="form-toggle" role="group" aria-label="By">${v.sides.map(s=>
      `<button type="button" data-eopen-side="${esc(s.id)}" class="${s.id===v.opening.side ? "on" : ""}" aria-pressed="${s.id===v.opening.side}">${esc(s.title)}</button>`).join("")}</div></div>` : ""}</div>`;
}
// Whether the Reset's inputs are complete (a number for each source that ticks): the bar's Finish the round follows the checklist's own (Decision 299).
const encResetOk = e => Engine.resolveEncounterReset(S.table, e.id, encResetInput()).ok;
// ── The turn strip (Decisions 368, 379; TM1, TM3) ─────────────────────
// A chip for every row in a running one-at-a-time fight, in the order they act. In waves, a card for each side: the one
// acting is open on its people's chips, and the rest show health and how many have acted. Computed from encounterView on
// every draw; nothing about it is saved. The scroll is view state only, carried across a redraw in module state (never S).
const STRIP_LEAD = 48;       // one folded chip and the gap after it: what stays visible before the actor
const STRIP_SLIDE_MS = 280;
const SIDE_GAP_MS = 50, SIDE_OUT_MS = 250, SIDE_DONE_MS = 500;   // a side opening: each person's slide, and when all are done
let stripWas = null;         // { enc, by, side, turn, left, shown, sliding, mark:{left,width}|null }, read off the old strip before a redraw
let stripAnim = 0;           // the running slide; any newer slide or the GM's own finger makes it stale
const encStripOn = e => e.status==="running" && !encWrapNow(e);
const chipGone = v => !!v.row.out || (v.acted && !v.active && !v.row.delay);
const chipWord = v => v.row.out ? "Out" : v.health.down ? "Down" : v.row.delay ? "Waiting" : v.opening==="ambushed" ? "No turn" : "";
// Initials in the order the rows were added (encounter.rows), so they don't change as the turn moves.
function chipInitials(rows, labels){
  const out=new Map(), used=new Set();
  rows.forEach(r=>{
    const words=String(labels.get(r.id) ?? "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean);
    const base=words.length===0 ? "?" : words.length===1 ? Array.from(words[0]).slice(0, 3).join("") : words.slice(0, 3).map(w=>Array.from(w)[0].toUpperCase()).join("");
    let made=base; for (let n=2; used.has(made); n++) made=base+n;
    used.add(made); out.set(r.id, made);
  });
  return out;
}
// One person's <li>: the same in both modes.
function encStripItem(v, x, initials){
  const id=x.row.id, h=x.health, gone=v.atReset || chipGone(x), word=chipWord(x), acted=x.acted && !x.active && !x.row.delay;
  const hp=Number.isFinite(h.total) && Number.isFinite(h.left) ? `HP ${h.left} of ${h.total}` : "";
  const n=x.conditions.length, has=n ? `${n} ${n===1 ? "Condition" : "Conditions"}` : "";
  const say=[x.label, hp, word, has, acted ? "acted" : ""].filter(Boolean).join(", ");
  const tone=hpTone(h.pain && { level:h.pain.level, down:false }, { damage:h.taken, massive:h.gone });
  const under=word ? `<span class="enc-chip-word${word==="Down" ? " down" : ""}" aria-hidden="true">${esc(word)}</span>`
    : hp && h.total>0 ? `<span class="enc-chip-bar${tone}" aria-hidden="true"><i style="transform:scaleX(${Math.max(0, Math.min(1, h.left/h.total)).toFixed(3)})"></i></span>` : "";
  const inner=`<span class="vh">${esc(say)}</span><span class="enc-chip-name" aria-hidden="true">${esc(gone ? initials.get(id) : x.label)}</span>${under}${n ? `<i class="enc-chip-cond" aria-hidden="true"></i>` : ""}${x.active ? `<i class="enc-mark" aria-hidden="true"></i>` : ""}`;
  const title=gone ? ` title="${esc(x.label)}"` : "";
  return `<li class="enc-item${gone ? " gone" : ""}">${v.atReset ? `<span class="enc-chip"${title}>${inner}</span>`
    : `<button type="button" class="enc-chip" data-echip="${esc(id)}"${x.active ? ` aria-current="true"` : ""}${title}>${inner}</button>`}</li>`;
}
// A closed side's small bar for one person: Down is a flat line, not an empty bar, and no Health total an empty frame.
function encMiniHtml(x){
  const h=x.health, id=esc(x.row.id);
  if (h.down) return `<span class="enc-mini down" data-emini="${id}"></span>`;
  const known=Number.isFinite(h.total) && Number.isFinite(h.left) && h.total>0;
  const tone=hpTone(h.pain && { level:h.pain.level, down:false }, { damage:h.taken, massive:h.gone });
  return `<span class="enc-mini${known ? tone : ""}" data-emini="${id}">${known ? `<i style="transform:scaleX(${Math.max(0, Math.min(1, h.left/h.total)).toFixed(3)})"></i>` : ""}</span>`;
}
// A card for every side, in the order the sides act (Decision 379). The side holding the row with the turn is open, its
// name over `item` for each person. Every other side is one card: its name, a bar for each person who isn't out, how many
// have acted, and one mark if any of them has a Condition. It lists everyone on the side (data-epeople), since someone
// who is out has no bar and can still be hit.
function encSideStripHtml(v, item){
  const act=v.rows.find(x=>x.active), byId=new Map(v.rows.map(x=>[x.row.id, x]));
  return v.sides.map(s=>{
    const people=s.rowIds.map(id=>byId.get(id)).filter(Boolean), id=esc(s.id), name=esc(s.title);
    if (act && act.side===s.id) return `<li class="enc-card open" data-side="${id}"><span class="enc-card-name" aria-hidden="true">${name}</span><ul class="enc-card-people" aria-label="${name}">${people.map(item).join("")}</ul></li>`;
    const live=people.filter(x=>!x.row.out);
    // Someone waiting is in the engine's acted list, so the count asks chipGone.
    const gone=live.filter(chipGone).length, waiting=live.filter(x=>x.row.delay).length;
    const counting=live.length>0 && !live.every(x=>x.opening==="ambushed");
    const acted=`${gone} of ${live.length} acted`;
    const words=!people.length ? "Nobody" : !live.length ? "All out" : !counting ? "No turn" : acted+(waiting ? ` · ${waiting} waiting` : "");
    const down=live.filter(x=>x.health.down).length, marked=live.filter(x=>x.conditions.length).length;
    const say=[s.title, !counting ? words : acted, counting && waiting ? `${waiting} waiting` : "", down ? `${down} Down` : "", marked ? `${marked} with Conditions` : ""].filter(Boolean).join(", ");
    const inner=`<span class="vh">${esc(say)}</span><span class="enc-card-name" aria-hidden="true">${name}</span><span class="enc-card-bars" aria-hidden="true">${live.map(encMiniHtml).join("")}</span><span class="enc-card-words" aria-hidden="true">${words}</span>${marked ? `<i class="enc-chip-cond" aria-hidden="true"></i>` : ""}`;
    const attrs=`class="enc-chip${counting && gone===live.length ? " done" : ""}" data-ecard="${id}" data-epeople="${esc(JSON.stringify(people.map(x=>x.row.id)))}"`;
    return `<li class="enc-card" data-side="${id}">${v.atReset ? `<span ${attrs}>${inner}</span>` : `<button type="button" ${attrs}>${inner}</button>`}</li>`;
  }).join("");
}
function encStripHtml(v){
  const e=v.encounter, initials=chipInitials(e.rows, new Map(v.rows.map(x=>[x.row.id, x.label])));
  const item=x=>encStripItem(v, x, initials);
  const items=v.by==="wave" ? encSideStripHtml(v, item) : v.rows.map(item).join("");
  return `<ul class="enc-strip" aria-label="Turn order" data-enc="${esc(e.id)}" data-by="${v.by}" data-turn="${esc(e.turn || "")}">${items}</ul>`;
}
// A chip's left edge inside the strip. An open card is positioned, so a chip's own offsetLeft counts from the card.
const stripX = (strip, el) => { let x=0; for (let n=el; n && n!==strip; n=n.offsetParent) x+=n.offsetLeft || 0; return x; };
// Where someone shows on the strip: their chip, else the closed card of the side they're on.
function stripTarget(strip, rowId){
  return [...strip.querySelectorAll("[data-echip]")].find(c=>c.dataset.echip===rowId)
    || [...strip.querySelectorAll("[data-ecard]")].find(c=>JSON.parse(c.dataset.epeople).includes(rowId)) || null;
}
// Where the actor shows with one folded chip before them. Nobody acting: the start.
function stripAt(strip, chip){
  const max=(strip.scrollWidth || 0)-(strip.clientWidth || 0);
  return Math.max(0, Math.min(stripX(strip, chip)-STRIP_LEAD, max));
}
function stripHome(strip){
  const chip=strip.querySelector('[aria-current="true"]'); return chip ? stripAt(strip, chip) : 0;
}
// The strip on its way to who was hit off its edge, and back (Decision 371): { enc, turn, row, back, shown, there, fresh }.
// `back` is where it returns to, which isn't where it is while it holds; `shown` is whether the actor was in view before.
let stripTrip=null;
// Never the browser's smooth scroll: it started about 900ms late in the lab.
function stripSlide(strip, to, ms){
  const mine=++stripAnim, from=strip.scrollLeft || 0; let t0=null;
  strip.dataset.sliding="1";
  const step=now=>{
    if (mine!==stripAnim || !strip.isConnected) return;
    if (t0===null) t0=now;
    const k=Math.min(1, (now-t0)/ms);
    strip.scrollLeft=from+(to-from)*(1-Math.pow(1-k, 3));
    if (k<1) requestAnimationFrame(step); else strip.dataset.sliding="";
  };
  requestAnimationFrame(step);
}
// Whether a chip is wholly on screen, the strip scrolled to `left`; `stripShows` asks it of the actor's.
const stripHolds = (strip, c, left) => { const x=stripX(strip, c); return x>=left-1 && x+(c.offsetWidth || 0)<=left+(strip.clientWidth || 0)+1; };
const stripShows = (strip, left) => {
  const c=strip.querySelector('[aria-current="true"]'); return !!c && stripHolds(strip, c, left);
};
// A strip whose width changes (a phone turned, a column opening) brings the actor back, if they were wholly in view before; a
// GM who had scrolled away keeps their place. No beat, no slide. What was in view is noted as the strip is placed and scrolled,
// since by the time a resize is told, the layout has already changed. One observer for the sitting, moved to each new strip.
let stripWatch=null;
function stripResized(s){
  const seen=s.stripSeen; if (!seen || !s.isConnected || (s.clientWidth || 0)===seen.width) return;
  // A trip ends: the actor's place if they were in view before it (its own scrolls have overwritten `seen.shown`), else back.
  if (stripTrip && stripTrip.enc===s.dataset.enc){
    const trip=stripTrip; stripTrip=null;
    stripAnim++; s.dataset.sliding=""; s.scrollLeft=trip.shown ? stripHome(s) : trip.back;
  }
  else if (s.dataset.sliding==="1" || (seen.shown && !stripShows(s, s.scrollLeft || 0))){ stripAnim++; s.dataset.sliding=""; s.scrollLeft=stripHome(s); }
  seen.width=s.clientWidth || 0; seen.shown=stripShows(s, s.scrollLeft || 0);
}
function stripWatched(s, shown){
  s.stripSeen={ width:s.clientWidth || 0, shown };
  // A scroll the resize itself causes isn't the GM's: the width has moved, so it's left for stripResized.
  s.addEventListener("scroll", ()=>{ const seen=s.stripSeen; if ((s.clientWidth || 0)===seen.width) seen.shown=stripShows(s, s.scrollLeft || 0); }, { passive:true });
  if (typeof ResizeObserver!=="function") return;
  if (!stripWatch) stripWatch=new ResizeObserver(entries=>entries.forEach(x=>stripResized(x.target)));
  stripWatch.disconnect(); stripWatch.observe(s);
}
const stripRead = main => {
  const s=main.querySelector(".enc-strip"); if (!s) return null;
  const c=s.querySelector('[aria-current="true"]'), open=s.querySelector(".enc-card.open");
  return { enc:s.dataset.enc, by:s.dataset.by, side:open ? open.dataset.side : "", turn:s.dataset.turn, left:s.scrollLeft || 0, shown:stripShows(s, s.scrollLeft || 0), sliding:s.dataset.sliding==="1", mark:c ? { left:stripX(s, c), width:c.offsetWidth || 0 } : null };
};
// The new strip, placed. A turn that moves and will be played starts where the old one was, and the beat slides it home
// (playTableBeats). The same turn keeps the GM's place, unless a slide was under way, or the redraw moved the actor out of a
// view it was in (people added ahead of them). Anything else is put home at once.
function placeStrip(main){
  const s=main.querySelector(".enc-strip"); if (!s){ stripTrip=null; return; }
  // A change of mode draws another layout: where the old one was scrolled means nothing in it.
  const was=stripWas && stripWas.enc===s.dataset.enc && stripWas.by===s.dataset.by ? stripWas : null;
  const plays=!calm() && typeof requestAnimationFrame==="function";
  const moved=was && tableBeat && tableBeat.turn && tableBeat.turn.enc===s.dataset.enc && plays;
  // A trip under way when this draw came: the strip goes back to where it started, unless this draw makes another.
  const old=was && stripTrip && stripTrip.enc===s.dataset.enc && stripTrip.turn===s.dataset.turn ? stripTrip : null;
  stripTrip=null;
  if (moved){ s.scrollLeft=was.left; s.dataset.sliding="1"; }
  else if (old) s.scrollLeft=old.back;
  else if (was && was.turn===s.dataset.turn && !was.sliding && (!was.shown || stripShows(s, was.left))) s.scrollLeft=was.left;
  else s.scrollLeft=stripHome(s);
  // One row hurt or healed, the turn where it was, and their chip off the edge: the strip goes to them and comes back.
  // A second hit during a trip goes from where the strip is and still returns to the first place.
  const hurt=!moved && plays && was && was.turn===s.dataset.turn && tableBeat && tableBeat.hits ? tableBeat.hits.filter(h=>h.enc===s.dataset.enc && h.kind) : [];
  if (hurt.length===1){
    const chip=stripTarget(s, hurt[0].row), back=s.scrollLeft || 0;
    if (chip && (old || !stripHolds(s, chip, back))){
      const from=was.left, there=old && stripHolds(s, chip, from) ? from : stripAt(s, chip);
      stripTrip={ enc:s.dataset.enc, turn:s.dataset.turn, row:hurt[0].row, back, shown:old ? old.shown : was.shown, there, fresh:true };
      s.scrollLeft=from; s.dataset.sliding="1";
    }
  }
  const stop=()=>{ stripAnim++; s.dataset.sliding=""; s.dataset.touched="1"; if (stripTrip && stripTrip.enc===s.dataset.enc) stripTrip=null; };
  s.addEventListener("pointerdown", stop, { passive:true }); s.addEventListener("wheel", stop, { passive:true });
  stripWatched(s, moved || stripShows(s, s.scrollLeft || 0));   // a slide that's coming ends with them in view
}
function encPageHtml(e){
  const v=Engine.encounterView(S.table, e.id, packsMemo), title=v.title, ended=e.status==="ended", running=e.status==="running", wrapping=!!encWrapNow(e);
  const canOpen = !ended && !wrapping && (e.status==="planned" || (running && e.round===1 && !(e.acted||[]).length));
  const openingText = v.opening && !canOpen && (ended || (running && e.round===1)) ? ` · ${v.opening.kind==="ambush" ? "Ambush" : "Surprise"} by ${v.opening.title}` : "";
  const strip = encStripOn(e);
  const actor = running ? v.rows.find(r=>r.active) : null;
  // The round and the name are their own spans, so the turn's beat can stamp each (Decision 318); the words are the same.
  // With the strip, what follows the round is one span a phone hides from the eye (the strip shows who's acting).
  const afterRound = (actor ? ` · <span data-eactor>${esc(actor.label)}</span>` : "") + esc(openingText);
  const statusHtml = running ? `Round <span data-eround>${esc(e.round)}</span>${strip && afterRound ? `<span class="enc-after">${afterRound}</span>` : afterRound}`
    : esc(ended ? (e.round ? `Ended · ${encRounds(e.round)}` : "Ended · not run") : "Planned") + esc(openingText);
  const from=backFromLineTitle();
  // Back is the bar's first button, and the bar is the page's first thing (Decision 258).
  const backTo = from ? ` to ${esc(from)}` : " to encounters";
  const bar = `<div class="enc-bar${strip ? " has-strip" : ""}"><button class="btn sm" data-enc-back>Back${strip ? `<span class="enc-backmore">${backTo}</span>` : backTo}</button><b class="enc-status">${statusHtml}</b>
    ${e.status==="planned" ? `<button class="btn primary" data-enc-start>Start</button><button class="btn" data-enc-end>End</button>` : ""}
    ${running && !wrapping ? `${v.atReset ? `<button class="btn primary" data-efinish${encResetOk(e) ? "" : " disabled"}${keysOn() ? ' aria-keyshortcuts="N" title="Key: N"' : ""}>Finish the round</button>` : `<button class="btn primary" data-enext${keysOn() ? ' aria-keyshortcuts="N" title="Key: N"' : ""}>Next</button>`}<button class="btn" data-enc-end>End the encounter</button>` : ""}${strip ? encStripHtml(v) : ""}</div>`;
  const turns = `${!ended && !wrapping ? `<div class="enc-turns"><div class="form-toggle" role="group" aria-label="Turns">
        <button type="button" data-eby="person" class="${v.by==="person"?"on":""}" aria-pressed="${v.by==="person"}">One at a time</button>
        <button type="button" data-eby="wave" class="${v.by==="wave"?"on":""}" aria-pressed="${v.by==="wave"}">Wave Initiative</button></div>
      <button type="button" class="tag" data-tip="wave" data-term="wave" aria-label="What Wave Initiative means">?</button></div>`
      : ended && v.by==="wave" ? `<p class="enc-turns"><span class="enc-mode">Wave Initiative</span></p>` : ""}`;
  const rows = v.by==="wave" ? v.sides.map(s=>encSideHtml(s, v, e)).join("") + (!ended && v.sides.length < 6 ? `<p><button class="btn" data-eaddside>Add a side</button></p>` : "")
    : v.rows.length ? `<ul class="enc-rows">${v.rows.map(r=>encRowHtml(r, e, null)).join("")}</ul>` : `<p class="step-note">Nobody in it yet.</p>`;
  const clockOwner={ kind:"encounter", id:e.id };
  const clocks = ended ? (Engine.clocksOn(S.table, clockOwner).length ? `<h2 class="cast-h sec-h">Clocks</h2>${clocksHtml(clockOwner, { readOnly:true })}` : "")
    : wrapping ? "" : `<h2 class="cast-h sec-h">Clocks</h2>${clocksHtml(clockOwner)}`;
  const plan = ended ? encPlanReadHtml(v) : encPlanEditHtml(e, v);
  return `${bar}
    ${ended ? `<div class="enc-title-row"><h1 class="step-title tbl-title cast-title" data-enc-h tabindex="-1">${esc(title)}</h1>${printBtnHtml(title)}<button type="button" class="btn sm danger" data-enc-del aria-label="Delete ${esc(title)}">Delete</button></div>`
      : running ? `<div class="enc-title-row"><h1 class="step-title tbl-title cast-title" data-enc-h tabindex="-1">${esc(title)}</h1><button type="button" class="btn sm" data-enc-rename>Rename</button>${printBtnHtml(title)}<button type="button" class="btn sm danger" data-enc-del aria-label="Delete ${esc(title)}">Delete</button></div>`
      : `<div class="enc-title-row"><h1 class="step-title tbl-title print-only" data-print-title>${esc(title)}</h1><label class="field enc-name-field"><span>Name</span><input type="text" data-enc-title value="${esc(e.name)}" placeholder="${esc(title)}" autocomplete="off"></label>${printBtnHtml(title)}<button type="button" class="btn sm danger" data-enc-del aria-label="Delete ${esc(title)}">Delete</button></div>`}
    ${ended && S.encOver && S.encOver.enc===e.id ? encOverHtml(v, S.encOver) : ""}
    ${turns}
    ${canOpen ? encOpeningHtml(v) : ""}
    ${wrapping ? encWrapHtml(e, title) : v.atReset ? encResetHtml(e, v) : rows}
    ${ended || v.atReset || wrapping ? "" : encAddHtml(e)}
    ${clocks}
    ${plan}${strip ? `\n    <p class="enc-foot"><button class="btn" data-enc-end="foot">End the encounter</button></p>` : ""}`;
}
function encountersTabHtml(t){
  const e=encOpenNow();
  return e ? encPageHtml(e) : encListHtml(t);
}

function bindEncounters(main){
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const redraw = () => { renderTable(); };
  const change = fn => { tableChange(fn); };
  // The wrap-up's preview follows a status or a Keep's name as it's set, with no redraw (Decision 241).
  const wrapSentenceNow = rid => {
    const e=encOpenNow(), u=e && Engine.encounterWrapUp(S.table, e.id), row=u && u.rows.find(x=>x.row.id===rid), box=main.querySelector(attrSel("data-ew-sent", rid));
    if (box && row) box.innerHTML=encWrapSentence(row, e, u.crew);
  };
  const open = id => {
    S.backFromLine=null; S.encOpen=id; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encDelay=null; S.clockEdit=null; S.encPick=false; S.encQ=""; S.encCodex=false; S.encCodexQ="";
    scrollPageTop(); redraw();
    const e=encOpenNow(); if (!e) return;
    if (e.status==="planned") focus("[data-enc-title]");
    else if (e.status==="running"){ focus("[data-esrc], [data-efinish]:not([disabled]), [data-enext]") || focus("[data-efinish]"); toActive(); }   // the acting row is on screen when the page opens
    else focus("[data-enc-h]");
  };
  const eid = () => S.encOpen;
  const edit = (rowId, f) => change(()=>Engine.editParticipant(S.table, eid(), rowId, f));
  const rowEl = id => $("main").querySelector(attrSel("data-erow", id));
  // A jump to a row clears the bar at its real height, which wraps to more lines with an ambush's words or a long name
  // (Decision 368). The stylesheet's margin stands where nothing is laid out to measure.
  // A row's HP line has no margin of its own in the stylesheet, so it measures the bar whether or not it has a strip.
  const scrollRow = (el, block) => { const line=el.classList.contains("enc-health"), bar=$("main").querySelector(line ? ".enc-bar" : ".enc-bar.has-strip"), h=bar ? bar.offsetHeight : 0;
    el.style.scrollMarginTop = h ? `calc(var(--hdr-off) + ${h+(line ? 24 : 12)}px)` : "";
    el.scrollIntoView({ block }); el.style.scrollMarginTop=""; };
  // Decision 318 (IQ19): while the undo toast shows, the row is kept above it: its scroll margin is what the toast covers, plus 8, plus the 8px it is still sliding up (its rect is read mid-slide).
  const rowClear = el => { if (!el || !el.scrollIntoView) return false;
    const toast=document.getElementById("undotoast"), top=toast && !toast.hidden ? toast.getBoundingClientRect().top : 0;
    el.style.scrollMarginBottom = top>0 ? `${Math.ceil(window.innerHeight-top)+16}px` : "";
    scrollRow(el, "nearest"); el.style.scrollMarginBottom=""; return true; };
  // TM4: if the acting row's top is still under the bar, up to it, as showNums does.
  const toActive = () => { const el=$("main").querySelector(".enc-row.active"), bar=$("main").querySelector(".enc-bar");
    if (rowClear(el) && bar && el.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) scrollRow(el, "start"); };
  // Where the screen ends for something that must be seen: the toast's top while it shows (read mid-slide, so 8px more), else the edge.
  const floorNow = () => { const toast=document.getElementById("undotoast"), top=toast && !toast.hidden ? toast.getBoundingClientRect().top : 0;
    return top>0 ? top-16 : window.innerHeight; };
  // The Reset after the last Next, a Delay or a removal that ends the round (TM4): the field focused without scrolling, the heading just under the bar, and
  // then on until a damage field is clear of the toast and the edge. It has the focus, so it wins.
  const toReset = () => {
    const main=$("main"), field=main.querySelector("[data-esrc]"), el=field || main.querySelector("[data-efinish]");
    if (el) el.focus({ preventScroll:true });
    const h=main.querySelector("#enc-reset-h");
    if (h && h.scrollIntoView) scrollRow(h, "start");
    if (field){ const over=field.getBoundingClientRect().bottom-floorNow(); if (over>0) pageScrollBy(over); }
  };
  // Ending a running fight stays on its page: the top, unless the lines don't all fit, and then the heading under the bar.
  const toOver = () => {
    const main=$("main"), h=main.querySelector("[data-eover-h]"); if (!h) return;
    h.focus({ preventScroll:true }); scrollPageTop();
    const list=main.querySelector(".enc-over ul"), bar=main.querySelector(".enc-bar");
    if (list && bar && list.getBoundingClientRect().bottom>floorNow()){
      h.style.scrollMarginTop=`calc(var(--hdr-off) + ${bar.offsetHeight+8}px)`;
      h.scrollIntoView({ block:"start" }); h.style.scrollMarginTop="";
    }
  };
  // After the GM's own Hit, Hurt or Heal (Decision 371): nothing while the row's HP line is in view, between the bar and the
  // toast, however much of the row is cut off. Otherwise the row clear of the toast, and if its HP line is still under the
  // bar (a row taller than the space, a phone on its side), up to that line.
  const showNums = id => { const el=rowEl(id); if (!el) return;
    const line=el.querySelector(".enc-health"), bar=$("main").querySelector(".enc-bar");
    if (line && bar){
      // The toast is read as rowClear reads it: mid-slide, 8px below where it comes to rest.
      const toast=document.getElementById("undotoast"), top=toast && !toast.hidden ? toast.getBoundingClientRect().top : 0;
      const at=line.getBoundingClientRect();
      if (at.top>=bar.getBoundingClientRect().bottom && at.bottom<=(top>0 ? top-8 : window.innerHeight)) return;
    }
    if (!rowClear(el)) return;
    if (line && bar && line.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) scrollRow(line, "start"); };
  // Next keeps focus on Next and says who acts, once, from the page's one live region (outside <main>, so a redraw leaves it).
  const next = () => { const r=Engine.nextTurn(S.table, eid()); if (!r.ok){ notice(r.why); return; } S.encDelay=null; tableChange(()=>{});
    if (r.reset) toReset();
    else { focus("[data-enext]"); toActive(); const a=Engine.encounterView(S.table, eid(), packsMemo).rows.find(x=>x.active); if (a) announce(`${a.label} acts`); } };
  // A press inside More leaves it open through the redraw, so the focus that comes back has somewhere to land.
  const keepMore = b => { const m=b.closest("[data-emore]"); if (m) S.encMore=Object.assign(S.encMore||{}, { [m.dataset.emore]:true }); };
  // The plan is written whole (252). A copy of the stored one is changed and sent, so a key this version doesn't know rides along.
  const planWrite = fn => { const e=encOpenNow(); if (!e) return { ok:false, why:"No such encounter." };
    const d=Object.assign({}, e.design); d.adversaries=(Array.isArray(e.design.adversaries) ? e.design.adversaries : []).map(a=>Object.assign({}, a)); d.beyond=[...e.design.beyond];
    fn(d); return Engine.editEncounter(S.table, e.id, { design:d }); };
  const planTyped = (fn, redraw) => { let r; tableChange(()=>{ r=planWrite(fn); }, !!redraw); if (r && !r.ok) notice(r.why); return r; };
  const planKey = el => {
    if ("eplan" in el.dataset) planTyped(d=>{ d[el.dataset.eplan]=el.value; });
    else if ("eadv" in el.dataset){
      const [i, key]=el.dataset.eadv.split("|");
      planTyped(d=>{ if (d.adversaries[+i]) d.adversaries[+i][key]=el.value; });
      if (key==="who"){ const b=main.querySelector(attrSel("data-eadvrm", i)); if (b) b.setAttribute("aria-label", advRemoveLabel({ who:el.value }, +i)); }
    }
  };
  const openingWrite = f => { const r=Engine.setOpening(S.table, eid(), f); if (!r.ok){ notice(r.why); return false; } tableChange(()=>{}); return true; };
  const pickNextAdd = id => { const ids=[...$("main").querySelectorAll("[data-enc-addcast]")].map(b=>b.dataset.encAddcast); const at=ids.indexOf(id); return ids[at+1] || ids[at-1] || null; };
  // The questions and the foot redraw on their own, so a field keeps its value and its caret.
  const hitLive = () => { const form=main.querySelector("[data-ehitpanel]"), r=encHitRow();
    if (!form || !r) return;
    const d=S.encHit, st=encHitState(d, r), q=sel=>form.querySelector(sel), pre=q("[data-ehit-preview]"), text=encHitPreviewText(st), due=encHitDue(d, st), cue=q("[data-ehit-cue]");
    if (pre.textContent!==text) pre.textContent=text;
    pre.classList.toggle("enc-refusal", !st.res.ok);
    q("[data-ehit-conds]").innerHTML=encHitCondsHtml(d, st);
    q("[data-ehit-check]").innerHTML=encHitCheckHtml(d, st);
    q("[data-ehit-err]").innerHTML=encHitErrHtml(d);
    q(".enc-hit-res").classList.toggle("refused", !!d.err);
    q("[data-ehit-apply]").disabled=!st.res.ok;
    cue.classList.toggle("off", !due); if (due && cue.textContent!==due) cue.textContent=due;
    // A seat's PROT field comes and goes with an immune hit; it is swapped only when that changes, so typing in it isn't disturbed.
    const slot=q("[data-ehit-protslot]");
    if (slot && encSeatOn(r)){ const ch=Engine.rowCharacter(S.table, S.encOpen, r.id),
        html=encSeatProtHtml(d, Engine.armorState(ch).worn, d.cat==="massive", Engine.resolveEncounterHit(S.table, S.encOpen, r.id, encHitInput(d, true)));
      if (html.includes("data-ehit-prot")!==!!slot.querySelector("[data-ehit-prot]")) slot.innerHTML=html; } };
  // Focus back on a control the press redrew, without moving the page under the GM's hand: the hit form's controls have
  // scroll margins that clear the bar and the pinned foot, and a plain focus would scroll to honour them.
  const stay = sel => { const el=$("main").querySelector(sel); if (el) el.focus({ preventScroll:true }); };
  const applyHitNow = () => { const d=S.encHit, row=d.row, r=encHitRow(); if (!r) return;
    const seat=encSeatOn(r), res=Engine.resolveEncounterHit(S.table, eid(), row, encHitInput(d, seat));
    const choices={ shock:d.shock, atZero:d.atZero, conditions: res.ok ? encHitTicked(d, res) : [] };
    const hitRow=Engine.encounterView(S.table, eid(), packsMemo).rows.find(x=>x.row.id===row), who=hitRow && String(hitRow.name||"").trim() || "a row";
    const a=Engine.applyEncounterHit(S.table, eid(), row, encHitInput(d, seat), choices);
    if (!a.ok){ d.err=a.why; hitLive(); focus("[data-ehit-apply]"); return; }
    S.encHit=null; tableChange(()=>{}, true, `Hit ${who}: ${encHitPreviewText({ seat, pc:r.kind==="pc" && !seat, res })}`); focus(attrSel("data-ehit", row)) || focus(attrSel("data-edmg", `${row}|-1`)); showNums(row); };
  const act = {
    "data-enc-new": () => { const input=main.querySelector("[data-enc-name]"); let id; change(()=>{ id=Engine.addEncounter(S.table, { name:input.value }).id; }); open(id); },
    "data-enc-open": b => open(b.dataset.encOpen),
    "data-enc-back": () => { const r=backFromLineNow();
      if (r){
        S.backFromLine=null; S.encOpen=null; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.intEdit=null;
        Object.assign(S, { tsection:r.tsection, castOpen:r.castOpen, castView:r.castView, castFrom:r.castFrom, backEnc:r.backEnc, backSess:r.backSess, backClose:r.backClose, backCity:r.backCity||null, placeOpen:r.placeOpen||null, placeRoute:r.placeRoute||null, sessOpen:r.sessOpen, castQ:r.castQ });
        if (S.closeOut) S.closeOut.view=r.closeView;
        scrollPageTop(); update();
        const link=$("main").querySelector(attrSel("data-eopenline", r.key)); if (link) link.focus(); else { const h=$("main").querySelector("h1"); if (h) takeFocus(h, true); }
        return;
      }
      const id=S.encOpen; S.encOpen=null; S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; scrollPageTop(); redraw(); focus(attrSel("data-enc-open", id)) || focus("[data-enc-new]"); },
    "data-enc-start": () => { const r=Engine.startEncounter(S.table, eid()); if (!r.ok){ notice(r.why); return; } S.encReset=null; if (S.encPlan) delete S.encPlan[eid()]; tableChange(()=>{}); focus("[data-enext]"); toActive(); },
    "data-enc-end": () => { const e=encOpenNow(), t=Engine.encounterTitle(e);
      if (e.status==="running"){ S.encWrap={ enc:e.id, rows:{}, diff:"", err:"" }; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; redraw(); focus("[data-ew-h]"); return; }
      askFirst({ title:`End ${t}?`, text:"It's kept, read-only, under Past encounters.", yes:"End it", danger:false, then(){
        const id=eid(); S.encOpen=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; change(()=>Engine.endEncounter(S.table, id)); focus("[data-enc-new]"); } }); },
    "data-enc-del": () => { const e=encOpenNow(), t=Engine.encounterTitle(e), n=Engine.clocksOn(S.table, { kind:"encounter", id:e.id }).length;
      askFirst({ title:`Delete ${t}?`, text:n ? `It and its ${n} ${n===1 ? "clock" : "clocks"} go. Undo brings ${n===1 ? "it" : "them"} back, from the toast or ⋮ → Activity.` : UNDO_ASK, yes:"Delete", then(){
        const id=eid(); S.clockEdit=null; S.encOpen=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; change(()=>Engine.removeEncounter(S.table, id)); focus("[data-enc-new]"); } }); },
    // The End that shows: the bar's, or on a phone the foot's (Decision 368). The foot's has a value, so a redraw's keepPlace
    // tells the two apart: by the bare attribute it would find the bar's first, which a phone hides.
    "data-ew-cancel": () => { S.encWrap=null; redraw();
      const shown=el=>{ for (let n=el; n && n!==main; n=n.parentElement) if (getComputedStyle(n).display==="none") return false; return true; };
      const ends=[...$("main").querySelectorAll("[data-enc-end]")]; const to=ends.find(shown) || ends[0]; if (to) to.focus(); },
    // A chip jumps to its row and never acts (Decision 270).
    "data-echip": b => { const el=rowEl(b.dataset.echip); if (!el) return; if (el.scrollIntoView) scrollRow(el, "start"); el.focus({ preventScroll:true }); },
    // A side's card jumps to its heading and never gives the side the turn (Decision 379). At the Reset it's a span.
    "data-ecard": b => { if (b.tagName!=="BUTTON") return; const h=$("main").querySelector(`${attrSel("data-eside-sec", b.dataset.ecard)} .enc-side-h`); if (!h) return; if (h.scrollIntoView) scrollRow(h, "start"); h.focus({ preventScroll:true }); },
    "data-ew-end": () => { const e=encOpenNow(), w=Engine.encounterWrapUp(S.table, e.id), rows={};
      for (const u of w.rows){
        const st=S.encWrap.rows[u.row.id]||{}, keep=u.kind==="entry" && !!st.keep;
        rows[u.row.id]={ keep, name:st.name, status:st.status, line:(u.kind==="cast" || keep) && st.line!==false, text:st.text };
      }
      // The wear line is read before End is written: it isn't kept anywhere.
      const id=e.id, title=Engine.encounterTitle(e), wear=encWearSays(w, S.encWrap.diff), r=Engine.endEncounter(S.table, id, { rows }, packsMemo);
      if (!r.ok){ S.encWrap.err=r.why; redraw(); focus("[data-ew-end]"); return; }
      S.encWrap=null; S.encReset=null; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; S.encOver={ enc:id, wear }; tableChange(()=>{}, true, `Ended ${title}`); toOver(); },
    "data-enext": next,
    "data-eopen-kind": b => { const k=b.dataset.eopenKind, cur=encOpenNow().opening; openingWrite(k==="none" ? null : { kind:k, side:cur ? cur.side : "crew" }); focus(attrSel("data-eopen-kind", k)); },
    "data-eopen-side": b => { const cur=encOpenNow().opening; if (!cur) return; openingWrite({ kind:cur.kind, side:b.dataset.eopenSide }); focus(attrSel("data-eopen-side", b.dataset.eopenSide)); },
    "data-eadvadd": () => { let at; planTyped(d=>{ at=d.adversaries.length; d.adversaries.push({ who:"", goals:"", tactics:"", leverage:"" }); }, true); S.encPlan=Object.assign(S.encPlan||{}, { [eid()]:true }); focus(`[data-eadv="${at}|who"]`); },
    "data-eadvrm": b => { const i=+b.dataset.eadvrm; let left;
      planTyped(d=>{ d.adversaries.splice(i, 1); left=d.adversaries.length; }, true);
      focus(`[data-eadv="${Math.min(i, left-1)}|who"]`) || focus("[data-eadvadd]"); },
    "data-eobj": b => { const id=b.dataset.eobj; let on;
      const r=planTyped(d=>{ on=!d.beyond.includes(id); d.beyond=on ? d.beyond.concat([id]) : d.beyond.filter(x=>x!==id); }, false);
      if (r && r.ok){ b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); } b.focus(); },
    "data-edelay-open": b => { keepMore(b); S.encDelay={ row:b.dataset.edelayOpen }; S.encDmg=null; S.encHit=null; S.encCond=null; S.encStats=null; redraw(); focus("[data-edelay-until]"); },
    "data-edelaycancel": () => { const row=S.encDelay && S.encDelay.row; S.encDelay=null; redraw(); focus(attrSel("data-edelay-open", row)); },
    "data-eacnow": b => { const r=Engine.actNow(S.table, eid(), b.dataset.eacnow); if (!r.ok){ notice(r.why); return; } S.encDelay=null; tableChange(()=>{}); focus(attrSel("data-erow", b.dataset.eacnow)); toActive(); },
    "data-eby": b => { if (b.dataset.eby===encOpenNow().by){ focus(attrSel("data-eby", b.dataset.eby)); return; } const r=Engine.editEncounter(S.table, eid(), { by:b.dataset.eby }); if (!r.ok){ notice(r.why); return; } tableChange(()=>{}); focus(attrSel("data-eby", b.dataset.eby)); },
    "data-eaddside": () => { const r=Engine.addSide(S.table, eid(), {}); if (!r.ok){ notice(r.why); return; }
      S.encMore=Object.assign(S.encMore||{}, { [r.id]:true }); tableChange(()=>{}); focus(attrSel("data-esidename", r.id)); },
    "data-esiderm": b => { const e=encOpenNow(), r=Engine.removeSide(S.table, e.id, b.dataset.esiderm); if (!r.ok){ notice(r.why); return; }
      tableChange(()=>{}); const to=Engine.sideTitle(encOpenNow(), encOpenNow().sides[1].id);
      notice(r.moved ? `Moved ${r.moved} to ${to}.` : "Side removed. Nobody was on it."); focus("[data-eaddside]") || focus("[data-eby]"); },
    "data-enc-pick": () => { S.encPick=!S.encPick; redraw(); if (S.encPick) focus("[data-enc-q]"); else focus("[data-enc-pick]"); },
    "data-enc-codex": () => { S.encCodex=!S.encCodex; redraw(); if (S.encCodex) focus("[data-enc-codexq]"); else focus("[data-enc-codex]"); },
    "data-enc-addcodex": b => { const key=b.dataset.encAddcodex, [pack, id]=key.split("|"), isG=b.dataset.encCodexkind==="group", e=encOpenNow();
      let r, msg;
      if (isG){
        const hit=Engine.packGroups(packsMemo, {}).find(x=>x.pack.meta.id===pack && x.group.id===id);
        r=hit ? Engine.participantsFromGroup(S.table, e.id, hit.pack, id) : { ok:false, why:"No such group." };
        if (r.ok) msg=`${hit.group.name.trim() || "Unnamed"}: ${r.ids.length} added to ${Engine.encounterTitle(e)}.`;
      } else {
        const found=Engine.packEntry(packsMemo, pack, id);
        r=found ? Engine.participantFromEntry(S.table, e.id, found.pack, id) : { ok:false, why:"No such entry." };
        if (r.ok){ const row=encOpenNow().rows.find(x=>x.id===r.id); msg=`${row ? row.name : "They"} is in ${Engine.encounterTitle(e)}.`; }
      }
      if (!r.ok){ notice(r.why); return; }
      tableChange(()=>{}); notice(msg); focus(attrSel("data-enc-addcodex", key)); },
    "data-enc-addcast": b => { const id=b.dataset.encAddcast, after=pickNextAdd(id), r=Engine.addParticipant(S.table, eid(), { kind:"cast", id });
      if (!r.ok){ notice(r.why); return; } tableChange(()=>{}); focus(after ? attrSel("data-enc-addcast", after) : "[data-enc-q]"); },
    "data-enc-addplayer": () => addPlayer(),
    "data-enc-player": () => { S.encPlayer=S.encPlayer===eid() ? null : eid(); redraw(); focus(S.encPlayer ? "[data-enc-pname]" : "[data-enc-player]"); },
    "data-enc-seat": b => { const tag=b.dataset.encSeat, order=[...$("main").querySelectorAll("[data-enc-seat]")].map(x=>x.dataset.encSeat);
      const p=Engine.seatPicks(S.table, encOpenNow().rows.filter(r=>r.kind==="pc").map(r=>r.name)).find(x=>x.tag===tag); if (!p || p.in) return;
      const r=Engine.addParticipant(S.table, eid(), { kind:"pc", name:p.name }); if (!r.ok){ notice(r.why); return; }
      tableChange(()=>{});
      const to=order.slice(order.indexOf(tag)+1).find(x=>{ const el=$("main").querySelector(attrSel("data-enc-seat", x)); return el && !el.disabled; });
      focus(to ? attrSel("data-enc-seat", to) : "[data-enc-player]"); },
    "data-eopencast": b => { const id=b.dataset.eopencast; if (!S.table.cast.some(n=>n.id===id)) return;
      S.tsection="cast"; S.castOpen=id; S.castFrom=null; S.intAdd=null; S.backSess=false; S.backClose=false; S.backEnc=eid(); S.castView="cast"; scrollPageTop(); update(); jumpUnderBar("cast-block"); focus("[data-cback]"); },
    "data-eopenseat": b => { const tag=b.dataset.eopenseat; if (!Engine.seatView(S.table, tag)) return;
      S.backEnc=eid(); S.tsection="players"; openSeat(tag); },
    "data-eopenentry": b => openThreat(b.dataset.eopenentry, null, null, eid()),
    // Quick stats (Decision 337): one form at a time, opened from Stats beside Hurt or from More's Setup.
    "data-estats": b => { keepMore(b); const [row, from]=b.dataset.estats.split("|"); S.encStats={ row, from }; S.encDmg=null; S.encHit=null; S.encCond=null; S.encDelay=null; redraw(); focus("[data-estats-bod]"); },
    "data-estatscancel": () => closeStats(),
    "data-enc-newnpc": () => { const name=(S.encQ||"").trim(); if (foldName(name).length<2) return;
      const m=Engine.addCastMember(S.table, { name }), r=Engine.addParticipant(S.table, eid(), { kind:"cast", id:m.id });
      if (!r.ok){ Engine.removeCastMember(S.table, m.id); notice(r.why); return; }
      S.encStats={ row:r.id, from:"top" }; S.encDmg=null; S.encHit=null; S.encCond=null; S.encDelay=null; S.encPick=false; S.encQ="";
      tableChange(()=>{}, true, `New NPC: ${name}`); focus("[data-estats-bod]"); },
    "data-edmg": b => { keepMore(b); const [row, sign]=b.dataset.edmg.split("|"); S.encDmg={ row, sign:+sign }; S.encHit=null; S.encCond=null; S.encStats=null; redraw(); focus("[data-edmgn]"); },
    "data-ehit": b => { S.encHit=encHitNew(b.dataset.ehit);
      // Decision 266: a seat's running power starts its Natural Armor box ticked, as on the player's own sheet.
      const hr=encHitRow(); if (encSeatOn(hr)){ const copyCh=Engine.rowCharacter(S.table, S.encOpen, hr.id); S.encHit.nat=runningNatural(copyCh); S.encHit.pw=Object.fromEntries(Engine.hitAnswers(copyCh).immune.map(x=>[x.id, true])); }
      S.encDmg=null; S.encCond=null; S.encStats=null; redraw(); toastAboveFoot(); focus("[data-ehit-damage]"); },   // the toast's room is known before focus scrolls
    "data-ehit-cancel": () => { const row=S.encHit.row; S.encHit=null; redraw(); focus(attrSel("data-ehit", row)) || focus(attrSel("data-edmg", `${row}|-1`)); },
    "data-ehit-cat": b => { const d=S.encHit; d.cat=b.dataset.ehitCat; d.conds={}; d.shock=""; d.atZero=""; d.err=""; redraw(); stay(attrSel("data-ehit-cat", d.cat)); },
    "data-ehit-ap": () => { const d=S.encHit; d.ap=!d.ap; d.err=""; redraw(); stay("[data-ehit-ap]"); },
    "data-ehit-ans": b => { const d=S.encHit, [k, a]=b.dataset.ehitAns.split("|"); d[k]= d[k]===a ? "" : a; d.err=""; hitLive(); stay(attrSel("data-ehit-ans", b.dataset.ehitAns)); },
    // The cue: the waiting question into view between the bar and the foot, and focus on Passed, or on the question.
    "data-ehit-cue": () => { const box=$("main").querySelector("[data-ehit-check]"), q=box && box.querySelector(".enc-prompt"); if (!q) return;
      if (q.scrollIntoView) q.scrollIntoView({ block:"nearest" });
      // A tall question on a short screen can still run under the foot: take up what room is left below the bar.
      const at=q.getBoundingClientRect(), bar=$("main").querySelector(".enc-bar"), foot=$("main").querySelector(".enc-hit-foot");
      if (bar && foot){ const dy=Math.min(at.bottom - foot.getBoundingClientRect().top, at.top - bar.getBoundingClientRect().bottom); if (dy>0) pageScrollBy(Math.ceil(dy)); }
      const to=q.querySelector('[data-ehit-ans$="|pass"]') || q; to.focus({ preventScroll:true }); },
    // A hit of more than twice what the row holds asks first (U1). Cancel lands back in the damage field with its number.
    "data-ehit-apply": () => { const d=S.encHit, r=encHitRow(); if (!r) return;
      const hr=Engine.encounterView(S.table, eid(), packsMemo).rows.find(x=>x.row.id===d.row), n=Math.floor(Number(d.damage));
      const massive=d.cat==="massive", h=hr && hr.health;
      const held = h ? (massive ? h.levels : h.total) : null;
      if (held>0 && n>2*held){
        const field=main.querySelector("[data-ehit-damage]"); if (field) field.focus();
        askFirst({ title:"Apply this hit?", text:`That's ${n} against ${massive ? hlWords(held) : `${held} HP`}.`, yes:"Apply it", danger:false, then(){ applyHitNow(); } });
        return;
      }
      applyHitNow(); },
    "data-edmgcancel": () => { const row=S.encDmg && S.encDmg.row, sign=S.encDmg ? S.encDmg.sign : 1; S.encDmg=null; redraw(); focus(attrSel("data-edmg", `${row}|${sign}`)); },
    "data-econdopen": b => { keepMore(b); S.encCond={ row:b.dataset.econdopen, id:"", loc:"", source:"", rounds:"", err:"" }; S.encDmg=null; S.encHit=null; S.encStats=null; redraw(); focus("[data-econd-id]"); },
    "data-econd-cancel": () => { const row=S.encCond.row; S.encCond=null; S.encStats=null; redraw(); focus(attrSel("data-econdopen", row)); },
    "data-econd-add": () => { const d=S.encCond, rowId=d.row, rounds=d.rounds.trim();
      const r=Engine.participantAddCondition(S.table, eid(), rowId, { id:d.id, location:d.loc, source:d.source, rounds:rounds==="" ? null : rounds });
      if (!r.ok){ d.err=r.why; redraw(); focus("[data-econd-add]"); return; }
      S.encCond=null; S.encStats=null; tableChange(()=>{});
      const chips=$("main").querySelectorAll(`${attrSel("data-erow", rowId)} .enc-cond [data-tip]`);
      if (chips.length) chips[chips.length-1].focus(); else focus(attrSel("data-econdopen", rowId)); },
    "data-econdrm": b => { const [row, i]=b.dataset.econdrm.split("|"); change(()=>Engine.participantRemoveCondition(S.table, eid(), row, +i)); focus(attrSel("data-econdopen", row)); },
    "data-emarks": b => { const [row, i, d]=b.dataset.emarks.split("|"), e=encOpenNow(), r=e && e.rows.find(x=>x.id===row), c=r && r.conditions[+i];
      if (c) change(()=>Engine.participantConditionMarks(S.table, eid(), row, +i, (c.marks||0) + (+d))); },
    "data-elast": b => { const id=b.dataset.elast, r=encOpenNow().rows.find(x=>x.id===id); S.encMore=Object.assign(S.encMore||{}, { [id]:true }); edit(id, { last:!r.last }); focus(attrSel("data-elast", id)); },
    "data-eout": b => { const id=b.dataset.eout, r=encOpenNow().rows.find(x=>x.id===id); S.encMore=Object.assign(S.encMore||{}, { [id]:true }); edit(id, { out:!r.out }); focus(attrSel("data-eout", id)); },
    "data-enc-rename": b => { const e=encOpenNow(); if (!e) return;
      openNameModal({ title:"Rename encounter", label:"Encounter name", placeholder:Engine.encounterTitle(e), value:e.name, yes:"Save",
        then:name=>{ const r=Engine.editEncounter(S.table, eid(), { name }); if (!r.ok){ notice(r.why); return; } tableChange(()=>{}); focus("[data-enc-rename]"); } }); },
    "data-erm": b => { const id=b.dataset.erm, e=encOpenNow(), at=e.rows.findIndex(x=>x.id===id), r=e.rows[at];
      askFirst({ title:`Remove ${r.name.trim() || "this row"}?`, text:"Their damage and Conditions in this encounter go with them.", yes:"Remove", then(){
        const ids=Engine.encounterView(S.table, eid(), packsMemo).rows.map(x=>x.row.id), pos=ids.indexOf(id), after=ids[pos+1] || ids[pos-1];
        const turn=encOpenNow().turn;
        change(()=>Engine.removeParticipant(S.table, eid(), id));
        // Taking out the last one to act ends the round, so the Reset comes into view as it does for Next (TM4).
        const now=encOpenNow(); if (now.status==="running" && typeof turn==="string" && now.turn===null){ toReset(); return; }
        const el=after && rowEl(after); if (el) el.focus(); else focus("[data-enc-seat]:not([disabled])") || focus("[data-enc-player]"); } }); },
    "data-ekeep": b => { const [row, i, what]=b.dataset.ekeep.split("|"); encResetNow().keep[`${row}|${i}`]= what==="keep"; redraw(); focus(attrSel("data-ekeep", b.dataset.ekeep)); },
    "data-efinish": () => { const st=encResetNow(), keep=Object.keys(st.keep).filter(k=>st.keep[k]).map(k=>{ const [row, i]=k.split("|"); return [row, +i]; });
      const was=encOpenNow(), words=`Reset ${Engine.encounterTitle(was)}, round ${was.round}`;
      const r=Engine.applyEncounterReset(S.table, eid(), encResetInput(), { keep }); if (!r.ok){ notice(r.why); return; }
      S.encReset=null; tableChange(()=>{}, true, words); focus("[data-enext]"); toActive(); },
    // Last: a tap on a row's name area makes it active, and a tap on anything with its own job does that job.
    "data-eturn": (el, ev) => { if (ev.target.closest("button, input, select, label, a, summary")) return;
      const r=Engine.setTurn(S.table, eid(), el.dataset.eturn); if (!r.ok){ notice(r.why); return; } tableChange(()=>{}); toActive(); },
  };
  // Cancel, and Esc in the form: the row is as it was, and focus goes back to the button that opened the form.
  function closeStats(){ const d=S.encStats; if (!d) return; S.encStats=null; redraw();
    focus(attrSel("data-estats", `${d.row}|${d.from}`)) || focus(attrSel("data-estats", `${d.row}|top`)) || focus(attrSel("data-estats", `${d.row}|more`)); }
  // Save writes what the GM changed, never the whole form (Decision 337): a field left as it was isn't sent.
  function saveStats(sf){
    const row=sf.dataset.estatsform, cur=Engine.rowStatsView(S.table, eid(), row), q=sel=>sf.querySelector(sel), f={};
    const fail = why => { let p=sf.querySelector(".enc-err"); if (!p){ p=document.createElement("p"); p.className="enc-err"; p.setAttribute("role", "alert"); sf.appendChild(p); } p.textContent=why; };
    // HP is changed only against the option the form opened on: a BOD the list can't show (BOD 0) opens as "—" and stays.
    const bodSel=q("[data-estats-bod]"), bodRaw=bodSel.value, bodWas=([...bodSel.options].find(o=>o.defaultSelected) || { value:"" }).value;
    if (bodRaw!==bodWas) f.bod=bodRaw==="" ? null : Number(bodRaw);
    const armor=q("[data-estats-armor]").value || null;
    if (armor!==cur.armor) f.armor=armor;
    const csRaw=q("[data-estats-cs]").value.trim();
    if (csRaw==="" ? cur.combatSense!==null : Number(csRaw)!==cur.combatSense) f.combatSense= csRaw==="" ? null : csRaw;
    const skill=q("[data-estats-atk]").value, totalRaw=q("[data-estats-atkn]").value.trim(), weapon=q("[data-estats-weapon]").value.trim(), was=cur.attack;
    if (skill!=="" && (!was || was.skill!==skill || totalRaw==="" || Number(totalRaw)!==was.total || weapon)) f.attack={ skill, total:totalRaw, weapon };
    else if (skill==="" && (weapon || totalRaw!=="") && !was){ fail("Pick the attack first."); focus("[data-estats-atk]"); return; }
    if (!Object.keys(f).length){ closeStats(); return; }
    const r=Engine.setRowStats(S.table, eid(), row, f);
    if (!r.ok){ fail(r.why); return; }
    if (!r.changed.length){ closeStats(); return; }
    const named=Engine.encounterView(S.table, eid(), packsMemo).rows.find(x=>x.row.id===row), who=named && String(named.label||"").trim() || "a row";
    S.encStats=null; tableChange(()=>{}, true, `${who}: ${r.changed.join(", ")}`);
    focus(attrSel("data-ehit", row)) || focus(attrSel("data-edmg", `${row}|1`)) || focus(attrSel("data-estats", `${row}|more`));
  }
  function addPlayer(){
    const input=$("main").querySelector("[data-enc-pname]"); if (!input || !input.value.trim()) return;
    const r=Engine.addParticipant(S.table, eid(), { kind:"pc", name:input.value });
    if (!r.ok){ notice(r.why); input.focus(); return; }
    tableChange(()=>{}); focus("[data-enc-pname]");
  }
  if (!encOpenNow()){
    bindClockLines(main);
    main.onclick = ev => { const b=ev.target.closest("[data-enc-new], [data-enc-open], [data-ecard]"); if (!b) return;
      if (b.matches("[data-enc-new]")) act["data-enc-new"](); else if (b.matches("[data-enc-open]")) act["data-enc-open"](b);
      else if (!ev.target.closest("button")) open(b.dataset.ecard); };
    const input=main.querySelector("[data-enc-name]");
    if (input) input.onkeydown = ev => { if (ev.key==="Enter"){ ev.preventDefault(); act["data-enc-new"](); } };
    return;
  }
  main.onclick = ev => {
    for (const attr of Object.keys(act)){
      const el=ev.target.closest(`[${attr}]`);
      if (el && main.contains(el)){ act[attr](el, ev); return; }
    }
  };
  // Typed fields save on change; a number field that can't be a whole number shows what was stored (the redraw).
  // The quick-stats form keeps its draft on S.encStats, as the Condition form's lives on S.encCond, so a redraw (Next, Act now, an Undo of something else) refills what was typed.
  const STATS_FIELDS = ["bod", "armor", "cs", "atk", "atkn", "weapon"];
  const statsDraft = el => { const f=el.closest("[data-estatsform]"); if (!f || !S.encStats) return false;
    S.encStats.draft=Object.fromEntries(STATS_FIELDS.map(k=>[k, f.querySelector(`[data-estats-${k}]`).value])); return true; };
  { const f=main.querySelector("[data-estatsform]"), dr=S.encStats && S.encStats.draft;
    if (f && dr) for (const k of STATS_FIELDS) f.querySelector(`[data-estats-${k}]`).value=dr[k]; }
  main.onchange = ev => {
    const el=ev.target, d=el.dataset;
    if (statsDraft(el)) return;
    keepMore(el);   // a field changed inside More leaves it open through the redraw
    const typed = (fn, sel) => tableChange(fn, true, undefined, { el, back:()=>focus(sel) });
    const row = (key, f) => typed(()=>Engine.editParticipant(S.table, eid(), el.dataset[key], f(el.value)), attrSel(`data-${key}`, el.dataset[key]));
    if ("eplan" in d || "eadv" in d) planKey(el);
    else if ("eorder" in d) row("eorder", v=>({ order:v })); else if ("ehp" in d) row("ehp", v=>({ hp:v }));
    else if ("elevels" in d) row("elevels", v=>({ levels:v })); else if ("eaware" in d) row("eaware", v=>({ awareness:v }));
    else if ("eside" in d){ const r=Engine.editParticipant(S.table, eid(), d.eside, { side:el.value }); if (!r.ok){ notice(r.why); return; }
      S.encMore=Object.assign(S.encMore||{}, { [d.eside]:true }); tableChange(()=>{}); focus(attrSel("data-eside", d.eside)); }
    else if ("esideroll" in d){ let r; typed(()=>{ r=Engine.setSideRoll(S.table, eid(), d.esideroll, el.value); }, attrSel("data-esideroll", d.esideroll)); if (!r.ok) notice(r.why); }
    else if ("esidename" in d){ const r=Engine.renameSide(S.table, eid(), d.esidename, el.value); if (!r.ok){ notice(r.why); return; }
      typed(()=>{}, attrSel("data-esidename", d.esidename)); }
    else if ("ename" in d) row("ename", v=>({ name:v }));
    else if ("econdId" in d){ S.encCond.id=el.value; S.encCond.loc=""; S.encCond.err=""; redraw(); focus("[data-econd-id]"); }
    else if ("econdLoc" in d) S.encCond.loc=el.value;
    else if ("ehitType" in d){ S.encHit.type=el.value; S.encHit.conds={}; S.encHit.err=""; hitLive(); }
    else if ("ehitLoc" in d){ S.encHit.loc=el.value; S.encHit.err=""; if (encSeatOn(encHitRow())){ redraw(); stay("[data-ehit-loc]"); } else hitLive(); }
    else if ("ehitSpell" in d){ S.encHit.spell=el.checked; S.encHit.err=""; hitLive(); }
    else if ("ehitMelee" in d){ S.encHit.melee=el.checked; S.encHit.err=""; hitLive(); }
    else if ("ehitPow" in d){ S.encHit.pw[d.ehitPow]=el.checked; S.encHit.err=""; redraw(); stay(attrSel("data-ehit-pow", d.ehitPow)); }
    else if ("ehitSilver" in d){ S.encHit.silver=el.checked; S.encHit.err=""; hitLive(); }
    else if ("ehitNat" in d){ S.encHit.nat[d.ehitNat]=el.checked; S.encHit.err=""; redraw(); stay(attrSel("data-ehit-nat", d.ehitNat)); }
    else if ("ehitCond" in d){ S.encHit.conds[d.ehitCond]=el.checked; }
    else if ("ewKeep" in d){ encWrapDraft(d.ewKeep).keep=el.checked; redraw(); focus(attrSel("data-ew-keep", d.ewKeep)); }
    else if ("ewLine" in d){ encWrapDraft(d.ewLine).line=el.checked; redraw(); focus(attrSel("data-ew-line", d.ewLine)); }
    else if ("ewStatus" in d){ encWrapDraft(d.ewStatus).status=el.value; wrapSentenceNow(d.ewStatus); focus(attrSel("data-ew-status", d.ewStatus)); }
    else if ("ewDiff" in d){ S.encWrap.diff=el.value; redraw(); focus("[data-ew-diff]"); }
  };
  main.oninput = ev => {
    const el=ev.target, d=el.dataset;
    if (statsDraft(el)) return;
    if ("encTitle" in d) tableChange(()=>Engine.editEncounter(S.table, eid(), { name:el.value }), false);
    else if ("eplan" in d || "eadv" in d) planKey(el);
    else if ("ewText" in d) encWrapDraft(d.ewText).text=el.value;
    else if ("ewName" in d){ encWrapDraft(d.ewName).name=el.value; wrapSentenceNow(d.ewName); }
    else if ("econdSrc" in d) S.encCond.source=el.value;
    else if ("econdRounds" in d) S.encCond.rounds=el.value;
    else if ("ehitDamage" in d){ S.encHit.damage=el.value; S.encHit.err=""; hitLive(); }
    else if ("ehitFrom" in d){ S.encHit.from=el.value; hitLive(); }
    else if ("ehitProt" in d){ S.encHit.prot=el.value; S.encHit.err=""; hitLive(); }
    else if ("encCodexq" in d){ S.encCodexQ=el.value; const box=main.querySelector("[data-enccodexlist]"); if (box) box.outerHTML=encCodexHtml(); }
    else if ("encQ" in d){ S.encQ=el.value; const box=main.querySelector("[data-encpicklist]"); if (box) box.outerHTML=encPickHtml(encOpenNow()); }
    else if ("esrc" in d){
      const [row, i]=d.esrc.split("|"), st=encResetNow(); (st.sources[row]||(st.sources[row]={}))[i]=el.value;
      const res=Engine.resolveEncounterReset(S.table, eid(), encResetInput());
      main.querySelectorAll("[data-efinish]").forEach(fin=>{ fin.disabled=!res.ok; });
    }
  };
  main.onsubmit = ev => {
    const dl=ev.target.closest("[data-edelayform]");
    if (dl){
      ev.preventDefault();
      const row=dl.dataset.edelayform, r=Engine.delayTurn(S.table, eid(), row, dl.querySelector("[data-edelay-until]").value);
      if (!r.ok){ notice(r.why); return; }
      S.encDelay=null; S.encReset=null; tableChange(()=>{});
      if (r.reset) toReset(); else { focus("[data-enext]"); toActive(); }
      return;
    }
    const sf=ev.target.closest("[data-estatsform]");
    if (sf){ ev.preventDefault(); saveStats(sf); return; }
    const f=ev.target.closest("[data-edmgform]"); if (!f) return;
    ev.preventDefault();
    const row=f.dataset.edmgform, sign=S.encDmg ? S.encDmg.sign : 1, raw=f.querySelector("[data-edmgn]").value.trim();
    if (raw==="") { S.encDmg=null; redraw(); focus(attrSel("data-edmg", `${row}|${sign}`)); return; }
    if (Number(raw) < 0){ notice("Enter a whole number."); return; }
    const r=Engine.participantDamage(S.table, eid(), row, Number(raw) * sign);
    if (!r.ok){ notice(r.why); return; }
    const named=Engine.encounterView(S.table, eid(), packsMemo).rows.find(x=>x.row.id===row), who=named && String(named.name||"").trim() || "a row";
    S.encDmg=null; tableChange(()=>{}, true, sign>0 ? `${who} lost ${Number(raw)}` : `Healed ${who} ${Number(raw)}`); focus(attrSel("data-edmg", `${row}|${sign}`)); showNums(row);
  };
  main.onkeydown = ev => {
    if (ev.key==="Escape" && ev.target.closest("[data-estatsform]")){ ev.preventDefault(); closeStats(); return; }
    if (ev.key==="Enter" && ev.target.matches("[data-enc-pname]")){ ev.preventDefault(); addPlayer(); }
    else if (ev.key==="Enter" && ev.target.matches("[data-econd-src], [data-econd-rounds]")){ ev.preventDefault(); act["data-econd-add"](); }
    else if (ev.key==="Enter" && ev.target.matches("[data-ehit-damage], [data-ehit-prot], [data-ehit-from]")){ ev.preventDefault(); const b=main.querySelector("[data-ehit-apply]"); if (b && !b.disabled) act["data-ehit-apply"](); }
  };
  // The encounter's clocks are S7's, bound where the page draws the Add a clock (an ended encounter's are text, and wrap-up hides them).
  const here=encOpenNow();
  if (here && main.querySelector("[data-clkadd]")) bindClocks(main, { kind:"encounter", id:here.id });
  const planBox=main.querySelector("[data-eplan-d]");
  // A <details> drawn open fires one toggle a tick later with no click; only the GM's own toggle is recorded (Q12). One that matches what was drawn counts once a record exists: open then close with no redraw between.
  if (planBox){ const drawn=planBox.open;
    planBox.ontoggle=()=>{ const id=planBox.dataset.eplanD;
      if (planBox.open===drawn && !(S.encPlan && id in S.encPlan)) return;
      S.encPlan=Object.assign(S.encPlan||{}, { [id]:planBox.open }); }; }
  // A More that was opened stays open through a redraw.
  main.querySelectorAll("[data-emore]").forEach(d=>d.ontoggle=()=>{ S.encMore=Object.assign(S.encMore||{}, { [d.dataset.emore]:d.open }); });
}

// ── The Players tab: seats and the card spread (Decisions 254, 255) ───────
// State is on S: S.seatOpen (a seat's TAG: its page, or null for the tab), S.seatShut (which
// players have their folded list open) and S.playerMore (which More is open). A card is read
// from Engine.seatView every time it is drawn and cached nowhere. A copy never reaches the roster:
// update() saves S.ch, which only drawReadOnly sets, and only while it draws (Decision 256). S.seatSheet is the read-only sheet's tab.
const SEAT_STATUS_LABELS = { active:"Active", benched:"Benched", retired:"Retired", dead:"Dead" };
const playerTitle = p => String(p && p.name || "").trim() || "Unnamed player";
function seatPageNow(){ return S.tsection==="players" && S.seatOpen ? Engine.seatView(S.table, S.seatOpen) : null; }
// A stamp as the GM's local date, else "".
function stampText(iso){ const d=new Date(iso); return typeof iso==="string" && !isNaN(d) ? d.toLocaleDateString() : ""; }
// The seats' names for a typed-name field: each active seat's character and the names it answers to.
function seatNames(t){
  const out=[];
  for (const g of Engine.playerList(t)) for (const v of g.active){ if (v.named) out.push(v.name); out.push(...v.names); }
  return out;
}
// Seats first, then the rest, each name once as first spelled (case aside).
function namesSeatsFirst(t, rest){
  const seen=new Set(), out=[], add=n=>{ const k=String(n||"").trim(); if (k && !seen.has(k.toLowerCase())){ seen.add(k.toLowerCase()); out.push(k); } };
  seatNames(t).forEach(add); rest.forEach(add);
  return out;
}
const crewNameChoices = t => namesSeatsFirst(t, Engine.crewView(t, {}).map(g=>g.name));
// A number a newer copy counts to (TM4), in a span of its own.
const seatNum = (key, text) => `<span data-sn="${key}">${esc(text)}</span>`;
// What a copy's card counts: null where the number is missing, or HP is past zero.
function seatNumbers(c){
  const n = x => Number.isFinite(x) ? x : null;
  return { hp:c && c.health && !c.health.pastZero ? n(c.health.hpLeft) : null, san:c && c.san ? n(c.san.current) : null,
    luck:c && c.luck ? n(c.luck.current) : null, credits:c ? n(c.credits) : null, ip:c ? n(c.ip) : null };
}
// Every newer copy a press brought in counts from its old numbers to its new ones, together, once. `olds` is TAG → numbers.
function countSeats(olds){
  if (!olds.size || calm() || typeof requestAnimationFrame!=="function") return;
  const moves=[];
  olds.forEach((old, tag)=>{
    const v=Engine.seatView(S.table, tag), now=seatNumbers(v && v.copy);
    const root=S.seatOpen===tag ? $("main").querySelector("[data-seatblock]") : $("main").querySelector(attrSel("data-seatcard", tag));
    if (!root) return;
    for (const k of Object.keys(now)){
      const el=root.querySelector(attrSel("data-sn", k));
      if (el && old[k]!==null && now[k]!==null && old[k]!==now[k]) moves.push({ el, k, from:old[k], to:now[k] });
    }
  });
  if (!moves.length) return;
  const text=(m, n)=>m.k==="credits" ? numText(Math.round(n)) : String(Math.round(n));
  // Written from the old number at once, so a frame never shows the new one first; the run's end writes the new.
  oneBeat(SMALL_MS+50, (mark, undo, run)=>{
    let t0=null;
    const step=now=>{
      if (beatRun!==run) return;
      if (t0===null) t0=now;
      const k=Math.min(1, (now-t0)/BEAT_COUNT_MS), e=1-Math.pow(1-k, 3);
      moves.forEach(m=>{ m.el.textContent=text(m, m.from+(m.to-m.from)*e); });
      if (k<1) run.raf=requestAnimationFrame(step);
    };
    run.raf=requestAnimationFrame(step);
  }, undo=>moves.forEach(m=>{ m.el.textContent=text(m, m.from); undo.push(()=>{ m.el.textContent=text(m, m.to); }); }));
}
// The first three lines of a card, and of the page's first block: Health, Awareness, Conditions.
function seatTopHtml(v){
  const c=v.copy;
  if (!c) return "";
  const hp=c.health, line = html => `<div class="seat-line">${html}</div>`, out=[];
  if (hp){
    const rest=[hp.lost ? `${hp.lost} Health Level${hp.lost===1 ? "" : "s"} lost` : "", hp.down ? "Down" : ""].filter(Boolean).join(" · ");
    out.push(line(`<span class="seat-key">HP</span> <span class="seat-hp${hp.down ? " down" : hpTone({ level:hp.pain, down:false }, { damage:hp.damage, massive:hp.massive })}">${hp.pastZero ? esc("−"+hp.pastZero) : seatNum("hp", hp.hpLeft)}/${esc(hp.total)}</span>${rest ? `<span class="seat-val"> · ${esc(rest)}</span>` : ""}`));
  }
  if (typeof c.awareness==="number") out.push(line(`<span class="seat-key">Awareness</span> <span class="seat-val">${esc(castSigned(c.awareness))}</span>`));
  if (Array.isArray(c.conditions)) out.push(line(c.conditions.length ? `<span class="seat-key">Conditions:</span> <span class="seat-val">${esc(c.conditions.join(", "))}</span>` : `<span class="seat-val">No Conditions</span>`));
  return out.join("");
}
// How old a copy is, in the card's words: the file's own date, then when it was imported.
const seatWhen = c => [ stampText(c.updated) ? `File from ${stampText(c.updated)}` : "", stampText(c.importedAt) ? `Imported ${stampText(c.importedAt)}` : "" ].filter(Boolean);
// What follows the name: archetype and TAG, the sheet's vitals, how old the copy is, and the history.
function seatRestHtml(v){
  const c=v.copy;
  if (!c) return `${v.named ? "" : `<div class="roster-meta cast-meta seat-tag">${esc(v.tag)}</div>`}<div class="roster-meta cast-meta">No copy yet. Import their file.</div>`;
  // `raw` bits are markup already (a number in its own span, TM4); every other is escaped here.
  const row = (bits, cls="", raw=false) => { const s=bits.filter(Boolean).map(x=>raw ? x : esc(x)).join(" · "); return s ? `<div class="roster-meta cast-meta${cls}">${s}</div>` : ""; };
  const stats=[ c.pain && c.pain.level>0 && !c.pain.down ? esc(`Pain Lv ${c.pain.level} (${signed(c.pain.skillPenalty||0)} skill)`) : "", c.san ? `SAN ${seatNum("san", c.san.current)}/${esc(c.san.max)}%` : "", c.luck ? `Luck ${seatNum("luck", c.luck.current)}/${esc(c.luck.max)}` : "",
    typeof c.credits==="number" ? `Çredits ${seatNum("credits", numText(c.credits))}` : "", typeof c.ip==="number" ? `IP to spend ${seatNum("ip", c.ip)}` : "",
    crankOn() && c.crank && c.crank.tier ? esc(`CRANK ${c.crank.tier}`) : "" ];
  const when=seatWhen(c);
  const h=v.history, hist = h && h.sessions>0 && h.last ? [`Last at ${h.last.title}`, `${h.ip} IP awarded here`] : [];
  return row([c.archetype, c.tagNumber]) + row(stats, " seat-stats", true) + row(when) + row(hist);
}
function seatCardHtml(v, tagged){
  const tag=esc(v.tag);
  return `<li class="roster-card cast-card seat-card" data-seatcard="${tag}" data-status="${esc(v.status)}">
    ${seatTopHtml(v)}
    <button type="button" class="cast-open" data-seat="${tag}">${esc(v.name)}</button>${tagged ? ` <span class="chip seat-status">${esc(SEAT_STATUS_LABELS[v.status] || v.status)}</span>` : ""}
    ${seatRestHtml(v)}</li>`;
}
function playerHtml(g){
  const p=g.player, id=esc(p.id), more=!!(S.playerMore && S.playerMore[p.id]), shut=!!(S.seatShut && S.seatShut[p.id]);
  return `<section class="player" data-player="${id}">
    <h2 class="cast-h rec-name" tabindex="-1" data-pyh="${id}">${esc(playerTitle(p))}</h2>
    <p><button type="button" class="btn" data-pyimport="${id}">Import characters</button>
      <input type="file" class="seat-file" accept=".json,application/json" multiple hidden data-pyfile="${id}" aria-label="Characters to import for ${esc(playerTitle(p))}"></p>
    ${g.active.length ? `<ul class="roster-list">${g.active.map(v=>seatCardHtml(v, false)).join("")}</ul>` : g.folded.length ? "" : `<p class="step-note">No characters yet.</p>`}
    ${g.folded.length ? `<details class="seat-shut" data-seatshut="${id}"${shut ? " open" : ""}><summary>Benched, retired and dead (${g.folded.length})</summary><ul class="roster-list">${g.folded.map(v=>seatCardHtml(v, true)).join("")}</ul></details>` : ""}
    <details class="thread-more" data-pymore="${id}"${more ? " open" : ""}><summary>More</summary>
      <label class="field"><span>Name</span><input type="text" data-pyname="${id}" value="${esc(p.name)}" placeholder="Unnamed player" autocomplete="off"></label>
      <button type="button" class="btn sm danger" data-pydel="${id}" aria-label="Remove ${esc(playerTitle(p))}">Remove</button></details></section>`;
}
function playersTabHtml(t){
  const list=Engine.playerList(t);
  return `${list.length ? list.map(playerHtml).join("") : emptyHtml("players", true)}
    <div class="cast-add">
      <label class="field"><span>Name</span><input type="text" data-pyadd-name placeholder="Player's name" autocomplete="off"></label>
      <button type="button" class="btn primary" data-pyadd>Add a player</button></div>`;
}
// The names a seat answers to: its character's own, then the typed rows.
function seatNameRowsHtml(v){
  const own=v.copy && v.copy.name && v.copy.name.trim();
  const rows=v.names.map((n, i)=>{ const label = n.trim() ? `Remove ${n.trim()}` : `Remove name ${i+1}`;
    return `<li class="int-line fac-tip"><input type="text" data-seatname="${i}" value="${esc(n)}" aria-label="${esc(n.trim() ? `Name: ${n.trim()}` : `Name ${i+1}`)}" autocomplete="off">
      <button type="button" class="btn sm" data-seatnamedel="${i}" aria-label="${esc(label)}">Remove</button></li>`; }).join("");
  return `<ul class="int-list seat-names">${own ? `<li class="int-line">${esc(own)} <span class="step-note">always</span></li>` : ""}${rows}</ul>
    <p><button type="button" class="btn sm" data-seatnameadd>Add a name</button></p>`;
}
const seatClashHtml = v => v.clashes.map(c=>`<p class="step-note">${esc(c.others.join(", "))} answers to ${esc(c.name)} too, so it counts as neither.</p>`).join("");
function seatBlockHtml(v){ return `${seatTopHtml(v)}${seatRestHtml(v)}`; }
function seatPageHtml(v){
  const name=playerTitle({ name:v.name });
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button type="button" class="btn sm" data-seatback>${esc(seatBackLabel())}</button></div>
    <h1 class="step-title tbl-title cast-title" tabindex="-1" data-seath>${esc(v.name)}</h1>
    <p class="step-note">${esc(playerTitle(v.player))}</p>
    <div class="roster-card seat-block" data-seatblock>${seatBlockHtml(v)}</div>
    <div class="field"><span>Status</span><div class="form-toggle int-kinds" role="group" aria-label="Status" data-seatstatus>${Object.keys(SEAT_STATUS_LABELS).map(k=>
      `<button type="button" data-seatst="${k}" class="${k===v.status ? "on" : ""}" aria-pressed="${k===v.status}">${esc(SEAT_STATUS_LABELS[k])}</button>`).join("")}</div></div>
    <h2 class="cast-h sec-h">Answers to</h2>
    <div data-seatnames>${seatNameRowsHtml(v)}</div>
    <p class="step-note">Sessions, the award log and lines that use any of these names count as ${esc(name)}.</p>
    <div data-seatclash>${seatClashHtml(v)}</div>
    <p>${v.copy ? `<button type="button" class="btn" data-seatread>Read the sheet</button> ` : ""}<button type="button" class="btn" data-seatreplace>Replace from a file</button>
      <input type="file" class="seat-file" accept=".json,application/json" hidden data-seatfile aria-label="A character file to replace ${esc(name)}'s copy"></p>
    <p class="cast-delete"><button type="button" class="btn danger" data-seatdel>Remove from the table</button></p>`;
}

// ── The read-only sheet: a seat's copy on the sheet's own renderers (Decision 256) ──
// The page draws a fresh clone (Engine.seatCharacter) with the sheet's renderers, then inertSheet disables
// whatever would write. No sheet binder runs: bindReadOnlySheet binds the readers (bindSheetReaders) and
// its own chrome. S.ch holds the clone only inside drawReadOnly, because update() saves whatever S.ch holds.
const RO_SECTIONS = SHEET_SECTIONS.filter(s=>s.id!=="admin");
// What stays live on the page: tips, jumps, another tab, a description. The page's own chrome is bound by bindReadOnlySheet.
const RO_READERS = "[data-tip], [data-jump], [data-skillfind], [data-gotab], [data-skilldesc], [data-untrainedfold], [data-natmore], [data-derivdesc], [data-rotab], [data-roseat], [data-roprint], [data-seatback], [data-ngroup], [data-ntag], [data-nopen], .intake-flip";
function drawReadOnly(ch, section){
  const keep = { ch:S.ch, section:S.section, admin:S.admin, issues:S.importIssues, failed:saveFailed };
  try {
    S.ch=ch; S.section=section; S.admin=false; S.importIssues=[]; saveFailed=false;
    const html = (section==="main" ? "" : sheetVitalsBar(ch)) + SHEET_RENDER[section]();
    readOnlyChar=ch;
    return html;
  } catch (e) {
    readOnlyChar=null;
    return `<p class="step-note" role="status">This copy can't show this tab. Ask the player for a fresh file.</p>`;
  } finally {
    S.ch=keep.ch; S.section=keep.section; S.admin=keep.admin; S.importIssues=keep.issues; saveFailed=keep.failed;
  }
}
// Disable every control in `root` that isn't a reader: buttons, selects and checkboxes off; fields read-only.
function inertSheet(root){
  root.querySelectorAll("button, select, textarea, input, summary").forEach(el=>{
    if (el.matches(RO_READERS) || el.tagName==="SUMMARY") return;
    const type=(el.getAttribute("type")||"").toLowerCase();
    if (el.tagName==="TEXTAREA" || (el.tagName==="INPUT" && !["checkbox","radio","button","submit","reset","file","range","color","image"].includes(type))){
      el.readOnly=true; el.setAttribute("aria-readonly","true");
    } else el.disabled=true;
  });
}
// The seat to draw as a sheet, or null: the sheet is open, the seat is there and it has a copy.
function seatSheetNow(v){ return v && v.copy && S.seatSheet && RO_SECTIONS.some(s=>s.id===S.seatSheet) ? v : null; }
function readOnlyTabsHtml(){
  return `<p class="ro-label" id="ro-tabs-l">Sheet</p><div data-rotabs><nav class="ro-tabs scroll-row" data-row="rotabs" aria-labelledby="ro-tabs-l">${RO_SECTIONS.map(sec=>{
    const on=sec.id===S.seatSheet;
    return `<button type="button" class="tab${on ? " active" : ""}" data-rotab="${sec.id}"${on ? ` aria-current="page"` : ""}>${esc(sec.label)}</button>`;
  }).join("")}</nav></div>`;
}
function readOnlySheetHtml(v){
  const ch=Engine.seatCharacter(S.table, v.tag);
  const tagged = v.status!=="active" ? ` <span class="chip seat-status">${esc(SEAT_STATUS_LABELS[v.status] || v.status)}</span>` : "";
  const when = seatWhen(v.copy).map(esc).join(" · ");
  return `<div class="tbl-bar scroll-row" data-row="tblbar"><button type="button" class="btn sm" data-seatback>${esc(seatBackLabel())}</button></div>
    <h1 class="step-title tbl-title cast-title" tabindex="-1" data-seath data-rosheeth>${esc(v.name)}</h1>${tagged}
    <p class="step-note"><strong>Read only</strong>${when ? ` · ${when}` : ""}</p>
    <p class="step-note">${esc(playerTitle(v.player))}</p>
    <p><button type="button" class="btn sm" data-roseat>Seat details</button> <button type="button" class="btn sm" data-roprint>Print</button></p>
    ${readOnlyTabsHtml()}
    <div class="ro-sheet" data-rosheet>${ch ? drawReadOnly(ch, S.seatSheet) : `<p class="step-note" role="status">This copy can't show this tab. Ask the player for a fresh file.</p>`}</div>`;
}
function bindReadOnlySheet(main, v){
  const tag=v.tag, focus = sel => { const el=$("main").querySelector(sel); if (el) takeFocus(el, true); };
  const goTab = id => {
    if (!RO_SECTIONS.some(s=>s.id===id)) id="main";
    S.seatSheet=id; scrollPageTop(); update(); focus(`[data-rotab="${id}"]`);
  };
  // The page's own h1 is the copy's name (Decision 256's focus target); the sheet draws it again, so the copy drops its own.
  const own=main.querySelector("[data-rosheet] > h1.step-title"); if (own) own.remove();
  inertSheet(main.querySelector("[data-rosheet]"));
  bindSheetReaders(main.querySelector("[data-rosheet]"), goTab);
  bindScrollRows(main.querySelector("[data-rotabs]"));   // the nav is a scroll-row itself, so its wrapper is what we hand over
  main.querySelectorAll("[data-rotab]").forEach(b=>b.onclick=()=>goTab(b.dataset.rotab));
  main.querySelector("[data-seatback]").onclick=()=>seatBack(tag);
  main.querySelector("[data-roseat]").onclick=()=>{ S.seatSheet=null; scrollPageTop(); update(); focus("[data-seath]"); };
  main.querySelector("[data-roprint]").onclick=()=>{
    const ch=Engine.seatCharacter(S.table, tag);
    if (ch) printSheet(ch);
    focus("[data-roprint]");
  };
}

// ── Import ──
const readFileText = f => new Promise(res=>{ const rd=new FileReader(); rd.onload=()=>res(String(rd.result)); rd.onerror=()=>res(null); rd.readAsText(f); });
function askOlderCopy(r, fileName){
  return new Promise(res=>{
    const said={ v:false };
    openModal({ title:`Use an older copy of ${r.name}?`,
      html:`<p>${esc(`This file was saved ${stampText(r.fileUpdated) || "an unknown date"}; the table's copy is from ${stampText(r.haveUpdated) || "an unknown date"}.`)}</p>`,
      foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn danger" data-askyes>Use the older copy</button>`,
      onClose:()=>res(said.v),
      bind:(body, foot)=>{
        foot.querySelector("[data-askyes]").onclick=()=>{ said.v=true; closeModal(); };
        foot.querySelector("[data-modalclose]").focus();
      } });
  });
}
// Files onto a player, one at a time, one notice line each. A new TAG is a seat and is logged as one;
// a newer or the same copy changes the copy only, which the log doesn't hold (Decision 254).
async function seatImport(pid, files, land){
  const table=S.table, lines=[]; let firstNew=null, seated=0;
  // TM4: each replaced copy's numbers, read before its own import; the first read for a TAG is kept. A copy chosen on purpose
  // over a newer one counts nothing.
  const olds=new Map(), skip=new Set();
  const numbersNow = () => new Map(Engine.playerList(table).flatMap(g=>[...g.active, ...g.folded]).filter(v=>v.copy).map(v=>[v.tag, seatNumbers(v.copy)]));
  for (const f of files){
    const text=await readFileText(f);
    if (S.table!==table) return;
    let raw; try{ raw=JSON.parse(text); }catch(e){ raw=undefined; }
    let before=numbersNow();
    let r=Engine.importSeat(table, pid, raw), chosen=false;
    if (r.older){
      const yes=await askOlderCopy(r, f.name);
      if (S.table!==table) return;
      if (!yes) continue;
      before=numbersNow(); chosen=true;
      r=Engine.importSeat(table, pid, raw, { older:true });
    }
    if (r.ok && chosen){ skip.add(r.tag); olds.delete(r.tag); }
    else if (r.ok && r.did==="updated" && !skip.has(r.tag) && !olds.has(r.tag) && before.has(r.tag)) olds.set(r.tag, before.get(r.tag));
    if (!r.ok){ lines.push(`${f.name}: ${r.why}`); continue; }
    if (r.did==="seated"){ tableChange(()=>{}, false, `Seated ${r.name}`); lines.push(`Seated ${r.name}`); seated++; if (!firstNew) firstNew=r.tag; }
    else if (r.did==="updated"){ tableChange(()=>{}, false); lines.push(`Updated ${r.name}`); }
    else lines.push(`${r.name} is already up to date.`);
  }
  if (S.tsection==="players"){ renderTable(); countSeats(olds); }
  const main=$("main");
  if (land==="page") { const h=main.querySelector("[data-seath]"); if (h) takeFocus(h, true); }
  else {
    const card=firstNew && main.querySelector(`[data-seatcard="${firstNew}"] [data-seat]`);
    const el=card || main.querySelector(attrSel("data-pyimport", pid));
    if (el) takeFocus(el);
  }
  // One entry's Undo would take back the last file only: a batch of seatings shows its notice without one (Activity has each).
  if (lines.length){ if (seated>1) hideUndoToast(); notice(lines.join("\n")); }
}

// ── Binding ──
function openSeat(tag){
  const v=Engine.seatView(S.table, tag);
  S.seatOpen=tag; S.seatSheet = v && v.copy ? "main" : null; scrollPageTop(); update();
  const h=$("main").querySelector("[data-seath]"); if (h) takeFocus(h, true);
}
function bindPlayers(main){
  const v=seatPageNow();
  if (v && seatSheetNow(v)){ bindReadOnlySheet(main, v); return; }
  if (v){ bindSeatPage(main, v); return; }
  const nameEl=main.querySelector("[data-pyadd-name]");
  const add=()=>{
    const name=nameEl.value; if (!name.trim()) return;
    let id; tableChange(()=>{ id=Engine.addPlayer(S.table, { name }).id; });
    const el=$("main").querySelector(attrSel("data-pyimport", id)); if (el) el.focus();
  };
  main.querySelector("[data-pyadd]").onclick=add;
  nameEl.addEventListener("keydown", ev=>{ if (ev.key==="Enter"){ ev.preventDefault(); add(); } });
  main.querySelectorAll("[data-pyimport]").forEach(b=>b.onclick=()=>main.querySelector(attrSel("data-pyfile", b.dataset.pyimport)).click());
  main.querySelectorAll("[data-pyfile]").forEach(input=>input.onchange=()=>{
    const files=[...input.files]; input.value="";
    if (files.length) seatImport(input.dataset.pyfile, files);
  });
  main.querySelectorAll("[data-seat]").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); openSeat(b.dataset.seat); });
  main.querySelectorAll("[data-seatcard]").forEach(li=>li.onclick=ev=>{ if (!ev.target.closest("button")) openSeat(li.dataset.seatcard); });
  main.querySelectorAll("[data-seatshut]").forEach(d=>d.ontoggle=()=>{ S.seatShut=Object.assign(S.seatShut||{}, { [d.dataset.seatshut]:d.open }); });
  main.querySelectorAll("[data-pymore]").forEach(d=>d.ontoggle=()=>{ S.playerMore=Object.assign(S.playerMore||{}, { [d.dataset.pymore]:d.open }); });
  main.querySelectorAll("[data-pyname]").forEach(el=>{
    const id=el.dataset.pyname, fn=()=>{
      tableChange(()=>Engine.editPlayer(S.table, id, { name:el.value }), false);
      const g=Engine.playerList(S.table).find(x=>x.player.id===id), h=main.querySelector(attrSel("data-pyh", id));
      if (g && h) h.textContent=playerTitle(g.player);
    };
    el.addEventListener("input", fn); el.addEventListener("change", fn);
  });
  main.querySelectorAll("[data-pydel]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.pydel, g=Engine.playerList(S.table).find(x=>x.player.id===id); if (!g) return;
    const title=playerTitle(g.player), n=g.active.length + g.folded.length;
    askFirst({ title:`Remove ${title}?`,
      text: n ? `${title} and their ${n} ${n===1 ? "character" : "characters"} go. Undo brings them back until the table is next opened.` : `${title} goes. Undo brings them back.`,
      yes:"Remove",
      then(){
        tableChange(()=>Engine.removePlayer(S.table, id));
        const el=$("main").querySelector("[data-pyadd-name]"); if (el) el.focus();
      } });
  });
}
// Back to the Players tab, onto the seat's card.
const seatBackLabel = () => encBackTitle() ? `Back to ${encBackTitle()}` : "Back to players";
function seatBack(tag){
  // From a claimed row (Decision 257) it goes back to the encounter, onto that row's name.
  const enc = S.backEnc && encList().find(x=>x.id===S.backEnc);
  if (enc){
    S.backEnc=null; S.seatOpen=null; S.seatSheet=null; S.encOpen=enc.id; S.tsection="encounters"; scrollPageTop(); update();
    const view=Engine.encounterView(S.table, enc.id, packsMemo), hit=view && view.rows.find(x=>x.seat && x.seat.tag===tag);
    const name=hit && $("main").querySelector(`${attrSel("data-erow", hit.row.id)} [data-eopenseat]`);
    if (name) takeFocus(name); else { const list=$("main").querySelector("[data-erow]"); if (list) takeFocus(list); }
    return;
  }
  S.seatOpen=null; S.seatSheet=null; scrollPageTop(); update();
  // A folded card can't take focus: its list's summary does.
  const el=$("main").querySelector(attrSel("data-seat", tag)), shut=el && el.closest("details:not([open])");
  if (shut) takeFocus(shut.querySelector("summary")); else if (el) takeFocus(el);
}
function bindSeatPage(main, v0){
  const tag=v0.tag, own=()=>Engine.seatView(S.table, tag) || v0;
  const focus = sel => { const el=$("main").querySelector(sel); if (el) el.focus(); return !!el; };
  const edit = o => tableChange(()=>Engine.setSeat(S.table, tag, o), false);
  // The first block and the warnings follow what is typed, with no redraw of the fields.
  const refresh = () => { const v=own();
    main.querySelector("[data-seatblock]").innerHTML=seatBlockHtml(v);
    main.querySelector("[data-seatclash]").innerHTML=seatClashHtml(v); };
  main.querySelector("[data-seatback]").onclick=()=>seatBack(tag);
  const read=main.querySelector("[data-seatread]");
  if (read) read.onclick=()=>{ S.seatSheet="main"; scrollPageTop(); update(); const h=$("main").querySelector("[data-seath]"); if (h) takeFocus(h, true); };
  main.querySelectorAll("[data-seatst]").forEach(b=>b.onclick=()=>{
    edit({ status:b.dataset.seatst });
    main.querySelectorAll("[data-seatst]").forEach(x=>{ const on=x.dataset.seatst===own().status; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  });
  const bindNames = () => {
    const box=main.querySelector("[data-seatnames]");
    box.querySelectorAll("[data-seatname]").forEach(el=>{
      const i=+el.dataset.seatname, fn=()=>{
        const names=[...own().names]; names[i]=el.value; edit({ names });
        const typed=el.value.trim(), del=box.querySelector(`[data-seatnamedel="${i}"]`);
        el.setAttribute("aria-label", typed ? `Name: ${typed}` : `Name ${i+1}`);
        if (del) del.setAttribute("aria-label", typed ? `Remove ${typed}` : `Remove name ${i+1}`);
        refresh();
      };
      el.addEventListener("input", fn); el.addEventListener("change", fn);
    });
    box.querySelectorAll("[data-seatnamedel]").forEach(b=>b.onclick=()=>{
      const i=+b.dataset.seatnamedel, names=[...own().names]; names.splice(i, 1);
      edit({ names }); redrawNames(); refresh();
      focus(`[data-seatname="${Math.min(i, names.length-1)}"]`) || focus("[data-seatnameadd]");
    });
    box.querySelector("[data-seatnameadd]").onclick=()=>{
      const names=[...own().names, ""]; edit({ names }); redrawNames(); refresh(); focus(`[data-seatname="${names.length-1}"]`);
    };
  };
  const redrawNames = () => { main.querySelector("[data-seatnames]").innerHTML=seatNameRowsHtml(own()); bindNames(); };
  bindNames();
  const file=main.querySelector("[data-seatfile]");
  main.querySelector("[data-seatreplace]").onclick=()=>file.click();
  file.onchange=()=>{ const files=[...file.files]; file.value=""; if (files.length) seatImport(own().player.id, files, "page"); };
  main.querySelector("[data-seatdel]").onclick=()=>{
    const v=own(), pid=v.player.id, label=v.name;
    askFirst({ title:`Remove ${label}?`,
      text: v.copy ? `${label}'s copy goes with the seat. Undo brings both back until the table is next opened; after that, import the file again.` : `${label} leaves the table. Undo brings the seat back.`,
      yes:"Remove",
      then(){
        S.seatOpen=null; S.seatSheet=null;
        tableChange(()=>Engine.removeSeat(S.table, tag), true, `Removed ${label}`);
        const el=$("main").querySelector(attrSel("data-pyimport", pid)); if (el) el.focus();
      } });
  };
}
