// The locked character's live sheet: eight tabs plus the hidden Admin section,
// their renderers, then their binders (bindSheet and the pickers and modals).
// Reads/writes the shared state and helpers declared in shared.js.

// B8: the CRB floors Essence dice at 1 and Breaker at 10% "to prevent
// automatic loss". Where the data names the stat a check rolls, Engine.essenceRoll
// applies the Essence floor; elsewhere the sheet never sees the dice pool, so it
// states both floors next to the penalty. Without this a player at Pain Level 3
// reads "-3 Essence die" and rolls nothing.
function painPenaltyLine(pain, long){
  const e = pain.essenceFloor==null ? "" : ` (min ${pain.essenceFloor})`;
  const b = pain.breakerFloor==null ? "" : ` (min ${pain.breakerFloor}%)`;
  return `${signed(pain.skillPenalty)} ${long?"Skill checks":"skill"}`
       + ` · ${signed(pain.essencePenalty)} ${long?"Essence dice":"Essence"}${e}`
       + ` · ${signed(pain.breakerPenalty)}% Breaker${b}`;
}

// Decision 224 (W87): a held Concentration spell sets a die aside from every Essence roll.
// Kept apart from Pain's numbers: Pain's floor of 1 is the CRB's, and nothing rules one for a hold.
function holdingSentence(h){
  return `Holding ${h.held.length===1 ? h.held[0].name : h.held.length+" spells"}: −${h.dice} Essence ${h.dice===1?"die":"dice"}`;
}
const letGoBtn = (s, cls) => `<button class="btn sm${cls?" "+cls:""}" data-letgo="${esc(s.id)}" aria-label="Let go of ${esc(s.name)}">Let go</button>`;
// The same sentence where Pain's line shows in a popover, Pain 0 included.
function holdingNoteHtml(ch){
  const h = Engine.heldSpells(ch);
  return h.held.length ? `<p class="sub holding-note">${esc(holdingSentence(h))}</p>` : "";
}
// Main's line under the vitals: what's held, each with its own Let go.
function holdingHtml(ch){
  const h = Engine.heldSpells(ch);
  if (!h.held.length) return "";
  return `<section class="main-holding" data-holding><div class="sect" role="heading" aria-level="2">Holding</div>
    <p class="step-note">${esc(holdingSentence(h))}.</p>
    <div class="hitrow">${h.held.map(s=>`<span class="hitarmor">${esc(s.name)}</span>${letGoBtn(s)}`).join("")}</div></section>`;
}

// ════ LIVE SHEET ══════════════════════════════════════════════════════
// ── Help on the sheet (K1) ─────────────────────────────────────────────
// The sheet is a host of shared.js's Help panel: a ? in the header and the ? key open it for the tab that's open, from the data's
// `sheetGuide`; this code holds none of its words. It starts closed on every visit (no preference of its own), and from 1280px it
// is a column that takes the pinned vitals' column while it's open: the vitals drawer steps out of the way (CSS, from `.help-pinned`
// meeting `body.vitals-pinned`) and the bar's pills come back. The pin is never written. Below 1280px it is a flyout, one at a time
// with the vitals flyout. `shadows.ui.sheetGuide` is "off" or nothing: it hides each tab's guide line for this browser (a rule line,
// the three that state a rule, stays). A seat's read-only sheet is drawn on a table screen, under the table's Help, and draws no guide
// line at all (K3, KQ20): sheetLine and sheetHeader check S.screen themselves.
const SHEET_GUIDE_PREF="shadows.ui.sheetGuide";
const sheetGuide = () => D.sheetGuide;
function sheetGuideOn(){
  try{ return localStorage.getItem(SHEET_GUIDE_PREF)!=="off"; }catch(e){ return true; }
}
// K3 (Decision 298): every guide sentence the sheet writes besides a tab's intro is a `sheetGuide.lines` key drawn here, and goes when Guide lines is
// off. A seat's copy is drawn on a table screen, where this is "" whatever the table's switch says: a seat draws no sheet guide line (KQ20).
// {tab:id} is that tab's button, {gmChip} the GM chip, any other {x} a value from `vars`. `inline` draws a span, for a row of them; `cls` is its style (a `sub` beside a control). Total: a missing key,
// a line that isn't text and a tab it doesn't know are "" or plain text, never a throw.
function sheetLine(key, vars, opts){
  if (S.screen==="table" || !sheetGuideOn()) return "";
  const lines=sheetGuide().lines, t = lines && lines[key];
  if (typeof t!=="string" || !t) return "";
  const body=helpMd(t)
    .replace(/\{tab:(\w+)\}/g, (m, id)=>{ const sec=SHEET_SECTIONS.find(x=>x.id===id); return sec ? `<button class="btn sm" data-gotab="${sec.id}">${esc(sec.label)}</button>` : m; })
    .replace(/\{gmChip\}/g, '<span class="chip gold">GM</span>')
    .replace(/\{(\w+)\}/g,(m, k)=>vars && Object.prototype.hasOwnProperty.call(vars, k) ? esc(String(vars[k])) : m);
  const tag = opts && opts.inline ? "span" : "p";
  return `<${tag} class="${opts && opts.cls || "step-note"} guide-line" data-guide-line="${esc(key)}">${body}</${tag}>`;
}
function setSheetGuide(on){ try{ if (on) localStorage.removeItem(SHEET_GUIDE_PREF); else localStorage.setItem(SHEET_GUIDE_PREF, "off"); }catch(e){} }
// The id of the tab on the page: a key of sheetGuide.contexts. Total: a section it doesn't know is Main's.
function sheetHelpContext(){
  // normSection answers "admin" only for the Admin tab itself: S.admin stays on while the player visits other tabs.
  const id = normSection(S.section);
  return sheetGuide().contexts[id] ? id : "main";
}
// A word as Help reads it for the open character (Engine.word, K2): its text, the lines under it and, for a word nobody has ruled on,
// the note that says so. A game word inside any of it is a tip trigger, as anywhere.
function sheetWordBodyHtml(w){
  const more=[...(w.reading ? statLines(w.reading) : []), ...(w.more||[]).map(signedFill)];
  return `${w.text ? termsHtml(w.text) : ""}${more.length ? `<ul class="help-more">${more.map(m=>`<li>${termsHtml(m)}</li>`).join("")}</ul>` : ""}${w.note ? `<p class="help-note"><b>${esc(copy("unsettledLabel"))}.</b> ${esc(w.note)}</p>` : ""}`;
}
// Each word the tab names: title, text and the lines under it. A reference is a gameTerms id or { kind: id }; one the character can't
// have (SFR on a Professional) is left out.
function sheetHelpWordsHtml(refs, ch){
  const rows=refs.map(ref=>{
    const w=Engine.word(ref, ch || S.ch); if (!w || w.absent) return "";
    return `<dt>${esc(w.title)}</dt><dd>${sheetWordBodyHtml(w)}</dd>`;
  }).join("");
  return rows ? `<dl class="help-words">${rows}</dl>` : "";
}
// Every word (K2): the game's words in one list, from where each rule lives. A name with more than one meaning says which.
function sheetWordRows(){
  const u=sheetGuide().ui;
  return Engine.words(S.ch).map(w=>({ title:w.title, kind:w.homonym ? u.kinds[w.kind] : "", html:sheetWordBodyHtml(w),
    find:`${w.title} ${w.id}`, text:[w.text, ...(w.reading ? statLines(w.reading) : []), ...(w.more||[]).map(m=>m.text), w.note].filter(Boolean).join(" ") }));
}
// K4: Help's head is the shared one: the tabs This tab and Vocab, in reach as the panel scrolls.
const sheetHelpHead = title => { const u=sheetGuide().ui; return helpHeadHtml(title, [{ view:null, attr:"data-hpage", label:u.pageTab }, { view:"words", attr:"data-hwords", label:u.wordsLink }], u); };
function sheetWordsHtml(){
  const u=sheetGuide().ui;
  return sheetHelpHead(u.wordsLink) + helpListHtml(sheetWordRows(), u);
}
// What the panel is made of: the tab's help, or Every word. The words' key (below) is their content, never the filter.
function sheetPanelHtml(id){ return S.helpView==="words" ? sheetWordsHtml() : sheetHelpHtml(id); }
function sheetPanelKey(id){ return S.helpView==="words" ? "words|" + JSON.stringify(Engine.words(S.ch).map(w=>[w.kind, w.id, w.title, w.text, w.more, w.note, w.reading])) : sheetHelpHtml(id); }
function sheetHelpHtml(id){
  const g=sheetGuide(), u=g.ui, c=g.contexts[id], words=sheetHelpWordsHtml(c.words);
  return sheetHelpHead(c.title) + `<h3 class="ref-sub dos-l">${esc(u.forLabel)}</h3><p class="dos-p">${helpMd(c.for)}</p>
    <h3 class="ref-sub dos-l">${esc(u.whenLabel)}</h3><ul class="help-when">${c.when.map(w=>`<li class="tag plain">${esc(u.when[w])}</li>`).join("")}</ul>
    ${words ? `<h3 class="ref-sub dos-l">${esc(u.wordsLabel)}</h3>${words}` : ""}
    ${c.tips.length ? `<h3 class="ref-sub dos-l">${esc(u.tipsLabel)}</h3><ul class="help-tips">${c.tips.map(t=>`<li>${helpMd(t)}</li>`).join("")}</ul>` : ""}`;
}
// Every tab press is the shared panel's (shared.js bindHelpTabs); this host has nothing to bind.
function bindSheetHelp(el){}
// The pinned vitals' column is Help's while Help is a column: the drawer is out of reach, as well as out of sight (CSS).
let vitalsSwapped=false;
HELP_HOSTS.sheet = {
  id:"sheet", btn:"[data-shelp]",
  // Below 480px the ? is hidden and Help is in ⋮ (KQ1's fallback, shadows.css), so focus goes back to ⋮.
  back:()=>window.matchMedia && !window.matchMedia("(min-width:480px)").matches ? "[data-menu-toggle]" : "[data-shelp]",
  open:()=>!!S.sheetHelpOpen,
  setOpen(on){ S.sheetHelpOpen=on; },
  // One flyout at a time (Decision 166): below 1280px an open vitals flyout gives way. The vitals' own setter does the closing.
  // In an encounter the bottom sheet gives way at every width: Help's column and the panel don't show at once (Decision 361).
  opened(){ if ((!helpPinRoom() || encounterHere()) && S.vitalsOpen) closeVitals(); },
  left(){ S.sheetHelpOpen=false; vitalsSwapped=false; },
  synced(shown){
    if (S.screen==="sheet" && !!$("hdrstrip")!==stripShown()) renderStrip();   // Help's column takes the pinned panel's place, and the strip takes HP's (Decision 335)
    const dr=$("vdrawer"); if (!dr) return;
    const swap = shown && helpPinRoom() && vitalsPinned();
    if (swap){
      if (dr.contains(document.activeElement)){ const x=$("ghelp") && $("ghelp").querySelector("[data-help-close]"); if (x) x.focus({ preventScroll:true }); else document.activeElement.blur(); }
      dr.setAttribute("inert", ""); dr.setAttribute("aria-hidden", "true"); vitalsSwapped=true;
    } else if (vitalsSwapped){ vitalsSwapped=false; syncVitals(); }
  },
  context:sheetHelpContext,
  // Every word is about neither tab: it stays open across a tab press, filter and all, until Back or Close (KQ18). A flyout is shut by
  // the press itself (Decision 166), as it always was.
  keepView:view=>view==="words",
  // The words are read for the character, so a repaint is due whenever what it would say changes.
  key:sheetPanelKey, bodyHtml:sheetPanelHtml, bind:bindSheetHelp,
};
// The ? key, under the table's rules (Decision 272): never in a field, under a modal or with ⋮ open, and the browser's keys setting
// turns it off. The table's listener (gm.js) is gated on a table screen, so the two never both act on a press.
document.addEventListener("keydown", e=>{
  if (typeof e.key!=="string" || e.key!=="?" || S.screen!=="sheet" || !S.ch || !keysOn()) return;
  if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (inField(e.target) || inField(document.activeElement)) return;
  if (document.querySelector("dialog.modal[open]")) return;
  const menu=$("hdrmenu"); if (menu && !menu.hidden) return;
  e.preventDefault();   // held back before the panel opens: focus moves during this keydown
  toggleHelp({ viaKey:true });
});
// `under` is HTML that sits beneath the title: Main puts the intake number there.
// K1: every tab has a guide line from the data's sheetGuide, under the title (Main's under its archetype line) and above the tab's
// rule line, if it has one. A rule line states a rule and stays when the guide lines are off; a guide line only says what a tab is.
function sheetHeader(title, note, under){
  const id=sheetHelpContext(), c=sheetGuide().contexts[id];
  const intro = c && id==="main" && sheetDeath().dead ? deathCopy().intro : c && c.intro;   // DD1: "Who you were."
  const guide = c && S.screen!=="table" && sheetGuideOn() ? `<p class="step-note guide-line" data-guide="${id}">${termsHtml(intro)}</p>` : "";
  const noteHtml = note ? `<p class="step-note">${note}</p>` : "";   // HTML: a caller escapes what it took from appCopy
  let h = importIssuesHtml() + focusedOwedHtml(S.ch);
  h += `<h1 class="step-title">${esc(title)}</h1>${under||""}`;
  return h + (id==="main" ? noteHtml + guide : guide + noteHtml);
}
// Pain on top of Health Levels, from Conditions (Agonized) and Aberrations (Phantom Pain).
const painExtra = pain => (pain.fromConditions||0) + (pain.fromAberrations||0) + (pain.fromTraits||0);
// Decision 236: what moved Pain off the Health Levels' band, in words, and what Pain Tolerance took back off it.
const painIgnoredText = pain => pain.ignored ? `${pain.ignoredBy.join(", ")} ${pain.ignoredBy.length===1?"takes":"take"} ${pain.ignored} off` : "";
const painWhyLine = pain => [painExtra(pain) ? `${signed(painExtra(pain))} Lv from ${pain.painSources.join(", ")}` : "",
  pain.ignored ? `${signed(-pain.ignored)} Lv ${pain.ignoredBy.join(", ")}` : ""].filter(Boolean).join(" · ");
const painChip = pain => pain.level
  ? ` <span class="chip pain">Pain Lv ${pain.level} · ${signed(pain.skillPenalty)} skill</span>` : "";

// ── Dying, death and coming back (DD1) ──────────────────────────────
// Engine.deathState says where the open character stands; nothing about it is stored. The sheet alone draws it: the root's
// data-dying and data-dead turn on the tunnel, the veins and the gray (shadows.css), and a commit that moves it plays a beat
// (deathBeat, from playBeats). The words are appCopy.death.
const deathCopy = () => (D.appCopy||{}).death || {};
const deathFill = (s, vars) => String(s||"").replace(/\{(\w+)\}/g, (m, k)=>Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m);
// The open character's state on the sheet. A GM's seat, the wizard and Home are never Dying here.
const sheetDeath = () => Engine.deathState(S.screen==="sheet" ? S.ch : null);
const DEATH_BEAT_S = [0.95, 1.15, 1.45];   // a heartbeat, by marks: slower as it fails
const DEATH_LAST_BEAT_S = 1.6, DEATH_OPEN_MS = 2250, DEATH_BACK_MS = 3200, DEATH_RISE_MS = 1450;
let deathPending = null;   // { ch, waiting }: the third mark is draining, or its prompt waits for another dialog
let deathHeartMarks = 0;
const deathTimers = { beat:0, rise:0, open:0, back:0, out:0 };
const deathRoot = () => document.documentElement;
function deathStopHeart(){ clearTimeout(deathTimers.beat); deathRoot().classList.remove("dd-beat"); }
function deathClearBand(now){
  const b=document.getElementById("ddback"); if (!b) return;
  clearTimeout(deathTimers.back); clearTimeout(deathTimers.out);
  if (now || calm()){ b.remove(); return; }
  b.classList.add("out"); deathTimers.out=setTimeout(()=>b.remove(), 300);
}
// Called by stopBeats: a new commit's beats start clean.
function deathQuiet(){ deathStopHeart(); deathClearBand(true); }
// Puts away a prompt that hasn't opened yet, and one that has.
function deathCancel(){
  clearTimeout(deathTimers.open); deathPending=null;
  deathRoot().classList.remove("dd-drain");
  const m=document.getElementById("modal");
  if (m && m.open && m.classList.contains("modal-death")) closeModal();
}

// The root's two attributes, on every render of every screen (renderMain, renderHome). The classes that shape a change go on
// first, so its transitions are in place when the values move.
function paintDeath(death){
  const root=deathRoot(), st=sheetDeath();
  if (death && death.to.dead && !death.from.dead && !calm()) root.classList.add("dd-drain");
  if (death && death.from.dying && !death.to.dying && !calm()) root.classList.add("dd-rise");
  if (st.dying){ deathVeins(); root.setAttribute("data-dying", String(st.marks)); } else root.removeAttribute("data-dying");
  root.toggleAttribute("data-dead", st.dead);
  if (!st.dead) deathCancel();
  if (st.dying){ root.classList.remove("dd-rise"); deathClearBand(true); }
  if (!st.dying || st.marks<deathHeartMarks) deathStopHeart();
  if (S.screen!=="sheet"){ root.classList.remove("dd-rise"); deathClearBand(true); }
}

function deathHeartbeat(seconds, times, marks){
  if (calm()) return;
  const root=deathRoot();
  deathStopHeart(); deathHeartMarks=marks;
  root.style.setProperty("--dd-bt", seconds+"s"); root.style.setProperty("--dd-bn", String(times));
  void root.offsetWidth; root.classList.add("dd-beat");
  deathTimers.beat=setTimeout(deathStopHeart, seconds*times*1000+80);
}

// What a commit did to Dying (playBeats). Undo takes no beat, and a mark lowered is only said.
function deathBeat({ from, to }){
  const C=deathCopy();
  if (to.dead && !from.dead) return deathStart();
  if (from.dying && !to.dying) return deathComeBack(from);
  if (!to.dying) return;
  announce(deathFill(C.said, { label:to.label, n:to.marks, max:to.max }));
  if (!from.dying || to.marks>from.marks) deathHeartbeat(DEATH_BEAT_S[Math.min(to.marks, DEATH_BEAT_S.length-1)], 3, to.marks);
}

// The third mark: one last beat while the color drains, then the prompt. A tap or a key brings it at once.
function deathStart(){
  deathPending={ ch:S.ch, waiting:false };
  deathHeartbeat(DEATH_LAST_BEAT_S, 1, deathHeartMarks);
  deathTimers.open=setTimeout(deathOpen, calm() ? 0 : DEATH_OPEN_MS);
}
function deathOpen(){
  clearTimeout(deathTimers.open);
  if (!deathPending) return;
  const ch=deathPending.ch;
  // An Undo by keyboard, or Home, can come first.
  if (S.screen!=="sheet" || S.ch!==ch || !Engine.deathState(ch).dead){ deathCancel(); return; }
  if (document.querySelector("dialog.modal[open]")){ deathPending.waiting=true; return; }
  deathPending=null;
  deathRoot().classList.remove("dd-drain");
  deathPrompt(ch);
}
function deathAfterDialog(){ if (deathPending && deathPending.waiting) deathTimers.open=setTimeout(deathOpen, 0); }
// While it drains, a press does one thing: it opens the prompt. A dialog that's up keeps its own presses.
["pointerdown","mousedown","click","keydown"].forEach(type=>window.addEventListener(type, ev=>{
  if (!deathPending || document.querySelector("dialog.modal[open]")) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (type==="click" || (type==="keydown" && !ev.repeat)) deathOpen();
}, true));

// The newest activity entry that raised the marks, found by taking the log back on a copy: { entry, newest } or null.
// `newest` is true only while undoing it would bring the character back.
function deathEntry(ch){
  const c=clone(ch), n=Array.isArray(c.audit) ? c.audit.length : 0;
  for (let i=n-1;i>=0;i--){
    const now=Engine.deathState(c); if (!Engine.undoLastAction(c).ok) break;
    const was=Engine.deathState(c);
    if (now.marks>was.marks) return { entry:ch.audit[i], newest: i===n-1 && !was.dead };
  }
  return null;
}
function deathDate(iso){
  const d=new Date(iso);
  return iso && !isNaN(d) ? d.toLocaleDateString(undefined, { year:"numeric", month:"long", day:"numeric" }) : "";
}
function deathPrompt(ch){
  const C=deathCopy(), tag=Engine.tagNumber(ch), n=Array.isArray(ch.sessions) ? ch.sessions.length : 0;
  const hit=deathEntry(ch), date=hit ? deathDate(hit.entry && hit.entry.date) : "";
  const record=[n ? deathFill(n===1 ? C.session1 : C.sessions, { n }) : "", date ? deathFill(C.died, { date }) : ""].filter(Boolean);
  closePopover(false);
  const html=`<div class="dd-file">${tag ? `<div class="dd-bars">${intakeBarsSvg(intakeOf(ch))}</div><p class="dd-rec">${esc(tag)}</p>` : ""}
    ${record.map(t=>`<p class="dd-rec">${esc(t)}</p>`).join("")}
    <p class="dd-line" id="dd-line">${esc(C.line)}</p>
    <div class="dd-acts"><button type="button" class="dd-btn main" data-dd="look" autofocus>${esc(C.look)}</button>
      <div class="dd-two"><button type="button" class="dd-btn" data-dd="home">${esc(C.home)}</button><button type="button" class="dd-btn" data-dd="new">${esc(C.new)}</button></div>
      ${hit && hit.newest ? `<button type="button" class="dd-btn dd-undo" data-dd="undo">${esc(C.undo)}</button>` : ""}</div></div>`;
  let chose=null;
  // Look around is what the first button, Escape and the backdrop do. The others act after the dialog is gone.
  const land=()=>{
    if (chose) return;
    // An open encounter panel covers the sheet (as toastLanding has it): land in the panel, on its own What now?.
    takeFocus(S.vitalsOpen && encounterHere()
      ? document.querySelector("#vdrawer [data-whatnow]") || document.querySelector("#vdrawer [data-enchead]")
      : document.querySelector("#main [data-whatnow]") || document.querySelector("#main h1, #main h2, #main .sect"), true);
  };
  openModal({ title:charName(ch, "Unnamed"), html, size:"death", land, bind(body){
    document.getElementById("modal").setAttribute("aria-describedby", "dd-line");
    body.querySelectorAll("[data-dd]").forEach(b=>b.onclick=()=>{
      const what=b.dataset.dd;
      if (what!=="look") chose=what;
      closeModal();
      if (what==="home"){ goHome(); takeFocus(document.querySelector("#main h1"), true); }
      else if (what==="new"){ goHome(); startNewCharacter(); }
      else if (what==="undo") deathUndo(ch, hit.entry);
    });
  } });
}
function deathUndo(ch, entry){
  const log=ch.audit||[];
  if (S.ch!==ch || log[log.length-1]!==entry) return;
  if (!Engine.undoLastAction(ch).ok) return;
  update(); showUndoToast(ch, entry, entry.label || "the last change", true);
  toastLanding();
}

// Coming back: the tunnel opens, color floods in, a green wave runs out and a band says so. It blocks nothing.
function deathComeBack(from){
  const C=deathCopy(), lines=Array.isArray(C.recovery) ? C.recovery : [];
  const line=lines[Math.min(from.marks, lines.length-1)] || "";
  deathClearBand(true);
  const el=document.createElement("div");
  el.id="ddback"; el.className="dd-back"+(calm()?"":" play"); el.setAttribute("aria-hidden","true");
  el.innerHTML=`<b>${esc(C.back)}</b><span>${esc(line)}</span>`;
  document.body.appendChild(el);
  announce(`${C.back} ${line}`);
  deathTimers.back=setTimeout(deathClearBand, DEATH_BACK_MS);
  clearTimeout(deathTimers.rise);
  deathTimers.rise=setTimeout(()=>deathRoot().classList.remove("dd-rise"), DEATH_RISE_MS);
}
// Any tap or key ends the band early, and still does what it was for.
["pointerdown","keydown"].forEach(type=>window.addEventListener(type, ()=>deathClearBand(), { capture:true, passive:true }));

// The veins: grown once from a fixed seed, from the edges in, longest in the corners. Each mark shows another third of them.
let deathVeinSize="";
function deathVeins(){
  const box=document.querySelector(".dd-veins"); if (!box) return;
  const W=window.innerWidth||1024, H=window.innerHeight||768, size=W+"x"+H;
  if (size===deathVeinSize) return;
  deathVeinSize=size;
  let seed=77; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const reach=Math.min(W,H)*.2, per=2*(W+H), count=Math.max(8, Math.min(22, Math.round(per/190))), out=["","",""];
  const grow=(x,y,a,len,w,g,depth,delay)=>{
    const steps=Math.max(4, Math.round(len/11)), pts=[[x,y]];
    for (let i=0;i<steps;i++){
      a+=(rnd()-.5)*.85; x+=Math.cos(a)*len/steps; y+=Math.sin(a)*len/steps; pts.push([x,y]);
      if (depth<3 && i>0 && rnd()<.3) grow(x, y, a+(rnd()<.5?-1:1)*(.45+rnd()*.6), len*(1-i/steps)*(.5+rnd()*.35), w*.6, g, depth+1, delay+i/steps*.5);
    }
    let d=`M${pts[0].map(v=>v.toFixed(1)).join(" ")}`;
    for (let i=1;i<pts.length-1;i++){ const [px,py]=pts[i], [qx,qy]=pts[i+1]; d+=`Q${px.toFixed(1)} ${py.toFixed(1)} ${((px+qx)/2).toFixed(1)} ${((py+qy)/2).toFixed(1)}`; }
    out[g]+=`<path pathLength="1" d="${d}" stroke-width="${Math.max(.5,w).toFixed(2)}" style="--dd-d:${delay.toFixed(2)}s"/>`;
  };
  for (let i=0;i<count*3;i++){
    const g=i%3, p=((i+rnd()*.8)/(count*3))*per; let x, y;
    if (p<W){ x=p; y=-3; } else if (p<W+H){ x=W+3; y=p-W; } else if (p<2*W+H){ x=2*W+H-p; y=H+3; } else { x=-3; y=per-p; }
    const corner=Math.min(1, Math.abs(x/W-.5)+Math.abs(y/H-.5)), a=Math.atan2(H/2-y, W/2-x)+(rnd()-.5)*1.1;
    grow(x, y, a, reach*(.35+g*.22+rnd()*.35)*(corner*corner+.15), 2.6-g*.3, g, 0, rnd()*.25);
  }
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" focusable="false">${out.map((s,g)=>`<g class="g${g}">${s}</g>`).join("")}</svg>`;
  void box.offsetWidth;
}
window.addEventListener("resize", ()=>{ if (deathRoot().hasAttribute("data-dying")) deathVeins(); });

// Over a phone's encounter panel the tunnel is capped where the panel can't scroll, its head and its bottom bar: the CSS needs
// their heights, which change with the text size and the screen. Each render of the panel watches the new pair.
let deathPanelRO=null;
function deathWatchPanel(dr){
  if (deathPanelRO) deathPanelRO.disconnect();
  const head=dr.querySelector(".dhead"), bar=dr.querySelector(".encp-bar");
  if (!head || !bar || !window.ResizeObserver) return;
  deathPanelRO=new ResizeObserver(()=>{
    const s=deathRoot().style;
    s.setProperty("--dd-ph", head.offsetHeight+"px"); s.setProperty("--dd-pf", bar.offsetHeight+"px");
  });
  deathPanelRO.observe(head, { box:"border-box" }); deathPanelRO.observe(bar, { box:"border-box" });
}

// ── Conditions (Decision 95) — one renderer, Main's, the panel's and the Pain &
// Conditions popover's: chips that open their text (Decision 283). Everything shown
// comes from Engine.conditionState() and the catalog; nothing is decided here.
// W14: adding is one click on a chip from the catalog. A body-part Condition
// asks where first (S.condPick), and one you already have is greyed out.
// Decision 386 (EN7): on Main and in the panel the list is a popout, opened by a
// button; in Pain & Conditions it stays folded in place (S.condPalette keeps it
// open across the re-render a click causes). Both have the filter (S.condQ).
function condStateFor(ch){
  if (S.condFor!==ch){ S.condFor=ch; S.condPick=null; S.condQ=""; }
}
const condMatches = (c, q) => { const t=String(q||"").trim().toLowerCase(); return !t || `${c.name}\n${c.short||""}\n${c.effect||""}`.toLowerCase().includes(t); };
const conditionButtonHtml = () => `<button type="button" class="cond-add-btn" data-vpop="condadd" aria-haspopup="dialog" aria-expanded="false">Add a Condition</button>`;
function conditionListHtml(st){
  const has = new Set(st.active.filter(a=>a.def && !a.def.location).map(a=>a.id));
  const pick = S.condPick && Engine.conditionById(S.condPick);
  const chips = D.conditions.map(c=>`<button type="button" class="cond-chip add${c.helpless?" bad":""}${pick&&pick.id===c.id?" on":""}" data-condquick="${esc(c.id)}"
      ${has.has(c.id)?"disabled":""}${condMatches(c, S.condQ)?"":" hidden"} title="${esc(c.effect||"")}"><b>${esc(c.name)}</b>${c.short?` <small>${esc(c.short)}</small>`:""}</button>`).join("");
  const where = pick && pick.location ? `<div class="cond-where"><span>${esc(pick.name)}: where?</span>
      <select data-condadd-loc aria-label="Body part"><option value="">Body part…</option>${
        D.bodyLocations.map(l=>`<option value="${esc(l.id)}">${esc(l.name)}</option>`).join("")}</select>
      <button class="btn sm primary" data-condadd="${esc(pick.id)}">Add</button>
      <button class="btn sm" data-condpickcancel>Cancel</button></div>` : "";
  return `<input type="search" class="cond-q" data-condq placeholder="Filter Conditions" aria-label="Filter Conditions" autocomplete="off" value="${esc(S.condQ||"")}">${where}
    <div class="cond-chips palette">${chips}</div><p class="step-note cond-nomatch" data-condnone role="status"${D.conditions.some(c=>condMatches(c, S.condQ))?" hidden":""}>No Condition matches.</p>`;
}
function conditionFoldHtml(st){
  return `<details class="cond-add" data-condpalette ${S.condPalette||S.condPick?"open":""}><summary data-condaddhead>Add a Condition</summary>${conditionListHtml(st)}</details>`;
}
// A chip opens its effect and recovery in place (S.condInfo = index), then the
// Condition's note, and for one with a roll penalty the rule for how penalties
// stack (Decision 283). Main and the Pain & Conditions popover share this, and
// bindVitalControls binds the note in both.
// Two kits are one thing to say; two limbs coming back are two. Only an effect's repeated line is merged.
const onceForEffects = (rows, text) => [...rows.reduce((m, x, i)=>m.set(x.kind==="effect" ? text(x) : i, text(x)), new Map()).values()];
// Decision 367: every timer control is drawn only on a player's own sheet with the encounter switched on.
const timersShown = () => featureOn("encounter") && S.screen==="sheet";
// S.condInfo is an index, and the list shifts under it: a kit, a Rest, a Reset, End or an Undo adds or takes Conditions
// anywhere in it. So the open chip is followed by its own entry: still there, it stays open; gone, nothing opens in its place.
// An Undo can put back copies of every entry, so one that's missing is looked for by its key before it counts as gone.
function followCondInfo(ch){
  const o = S.condOf;
  if (S.condInfo==null || !o || o.ch!==ch) return;
  const list = ch.trackers.conditions;
  let i = list.indexOf(o.entry);
  if (i<0){ const key = Engine.conditionKey(o.entry); i = list.findIndex(e=>Engine.conditionKey(e)===key); }
  S.condInfo = i<0 ? null : i;
  if (i>=0) o.entry = list[i];
}
// The Rounds left box on an opened chip. A count System Failure owns reads as text.
function conditionRoundsHtml(a){
  if (!timersShown() || a.missing) return "";
  if (a.counted==="failure") return `<p class="hitnote" data-condfailure>${esc(`System Failure ends this in ${roundsText(a.rounds)}.`)}</p>`;
  return `<label class="field cond-rounds"><span>Rounds left</span><input type="number" min="1" max="99" data-condrounds="${a.index}" value="${esc(a.rounds==null ? "" : a.rounds)}" aria-label="${esc(a.label)} rounds left"></label>`;
}
// What's counting that isn't a Condition or System Failure's (those are on their chips and in Chrome), nor a power's own (on its row in SFR).
function timerRowsHtml(ch){
  if (!timersShown()) return "";
  const rows = Engine.timers(ch).filter(t=>t.kind==="effect" && !t.run);
  return rows.length ? `<div class="timer-rows">` + rows.map(t=>`<div class="timer-row" data-timerkey="${esc(t.key)}"><div class="timer-words"><b>${esc(t.name)}</b> <span class="sub">${esc(roundsText(t.rounds))} left</span>${t.text?`<span class="sub">${esc(t.text)}</span>`:""}</div>
    <button type="button" class="btn sm" data-timerend="${t.index}" aria-label="End ${esc(t.name)}">End</button></div>`).join("") + `</div>` : "";
}
// What can start now, in the panel. A die's roll is kept beside the character so a redraw doesn't lose what was typed.
const timerRolls = new WeakMap();
function timerStartsHtml(ch){
  const counting = new Set(Engine.timers(ch).filter(t=>t.kind==="effect" && !t.healLeft).map(t=>t.key));
  const list = Engine.timerStarts(ch).filter(s=>!s.limited && !counting.has("effect:" + s.id));
  if (!list.length) return "";
  const typed = timerRolls.get(ch) || {};
  return `<div class="timer-starts">` + list.map(s=>{
    const off = s.can.ok ? "" : ` disabled title="${esc(s.can.why)}"`, why = s.can.ok ? "" : `<span class="sub" data-runwhy>${esc(s.can.why)}</span>`;
    if (!s.die) return `<div class="run-row"><button type="button" class="btn sm" data-timerstart="${esc(s.id)}" aria-label="Start ${esc(s.name)}"${off}>Start ${esc(s.name)}</button>${why}</div>`;
    return `<div class="run-row"><span class="sub">${esc(s.name)}</span><label class="field timer-roll"><span>Rolled 1d${s.die}</span><input type="number" min="1" max="${s.die}" data-timerroll="${esc(s.id)}" value="${esc(typed[s.id]==null ? "" : typed[s.id])}" aria-label="${esc(s.name)}: rolled 1d${s.die}"></label>
      <button type="button" class="btn sm" data-timerstart="${esc(s.id)}" aria-label="Start ${esc(s.name)}"${off}>Start</button>${why}</div>`;
  }).join("") + `</div>`;
}
// Decisions 369 and 370: limited uses. One renderer for the panel (all of them) and Main's block (a session's and a lifetime's),
// drawn only on a player's own sheet with the encounter switched on; one binder in bindVitalControls serves both.
const USE_WHEN = { encounter:"this encounter", scene:"this scene", session:"this session", ever:"in your lifetime" };
const useLeftWords = r => r.past ? `${r.past} past its limit` : `${r.left} of ${r.max} left ${USE_WHEN[r.per]}`;
function useCountWords(r){
  if (r.past) return `${r.past} past its limit. Your GM's call.`;
  if (r.paid) return "Paid this scene";
  if (r.marks) return r.used ? "Marked this encounter" : "Not yet this encounter";
  return useLeftWords(r);
}
// What the button says: what a use costs or gives back, else Use (Mark for a Disadvantage).
// A marked Disadvantage has one button, Unmark, so it can't be marked twice (Decision 369).
const useWord = r => r.marks ? "Mark" : r.sfr ? `Use, ${r.sfr} SFR` : r.gives ? `Use, +${r.gives} SFR` : "Use";
function useRowHtml(r){
  const why = r.can.ok || r.paid ? "" : `<span class="sub use-why" data-runwhy>${esc(r.can.why)}</span>`;
  const word = useWord(r), label = `${r.marks ? "Mark" : "Use"} ${r.name}${r.sfr ? `, ${r.sfr} SFR` : r.gives ? `, +${r.gives} SFR` : ""}`;
  return `<div class="use-row" data-userow="${esc(r.key)}"><div class="timer-words"><b>${esc(r.name)}</b> <span class="sub use-count${r.past ? " bad" : ""}">${esc(useCountWords(r))}</span><span class="sub">${esc(r.text)}</span>${why}</div>
    <div class="use-btns">${r.paid || (r.marks && r.used) ? "" : `<button type="button" class="btn sm" data-useit="${esc(r.key)}" aria-label="${esc(label)}"${r.can.ok ? "" : ` disabled title="${esc(r.can.why)}"`}>${esc(word)}</button>`}${
      r.used ? `<button type="button" class="btn sm" data-useback="${esc(r.key)}" aria-label="${esc(r.marks ? `Unmark ${r.name}` : `Put one back: ${r.name}`)}">${r.marks ? "Unmark" : "Put one back"}</button>` : ""}</div></div>`;
}
const usesRowsHtml = rows => `<div class="use-rows">` + rows.map(useRowHtml).join("") + `</div>`;
// What a press is logged as.
function useLabel(row, r){
  if (row.marks) return `Marked ${r.name}`;
  if (r.rounds) return `Used ${r.name}: ${roundsText(r.rounds)}`;
  if (r.gained) return `Used ${r.name}: +${r.gained} SFR`;
  if (r.sfr && row.per==="scene") return `Paid ${r.name}: ${r.sfr} SFR this scene`;
  return `Used ${r.name}: ${r.sfr ? `${r.sfr} SFR, ` : ""}${useLeftWords({ ...row, left:r.left, past:r.past })}`;
}
// What taking one back is logged as.
function putBackLabel(row, r){
  if (row.marks) return `Unmarked ${r.name}`;
  if (row.sfr && row.per==="scene") return `Put back ${r.name}: not paid this scene`;
  return `Put back ${r.name}: ${useLeftWords({ ...row, left:r.left, past:Math.max(0, r.used - r.max) })}`;
}
// The third answer to At zero: the row the data says answers that check (Decision 370). It spends one of its uses as a pass.
const FREE_PASS = "free";
const freeRow = ch => timersShown() ? Engine.passFor(ch, "atZero") : null;
const atZeroAnswer = (ch, v) => v===FREE_PASS ? (freeRow(ch) ? "pass" : "") : v;
const freePassOption = (ch) => { const r = freeRow(ch); return r ? { value:FREE_PASS, label:`${r.name} (${r.left} left)` } : null; };
// The data's sentence about the free pass; switched on, it isn't said once there's none left.
const freePassLine = (ch, P) => P.atZero.freePassHeld && (!timersShown() || freeRow(ch)) ? " " + P.atZero.freePass.text : "";
function conditionInfoHtml(st){
  const a = st.active.find(x=>x.index===S.condInfo);
  if (!a) return "";
  const R = D.conditionRules||{}, penalised = !!a.def && typeof a.def.rollPenalty==="number";
  // A Condition the game data no longer has still shows its note (Trackers' card used to).
  return `<div class="cond-info"><b>${esc(a.label)}.</b> ${a.def ? `${esc(a.def.effect)} <b>Recovery:</b> ${esc(a.def.recovery)}` : esc(copyFill("orphanNote", { kind:"Condition" }))}
    <input type="text" class="cond-note" data-condnote="${a.index}" value="${esc(a.note)}" placeholder="note — source, poison, who did it" aria-label="${esc(a.label)} note">${conditionRoundsHtml(a)}${
    penalised ? ruleHtml([(R.rollPenalty||{}).text, (R.penaltyStacking||{}).text].filter(Boolean).join(" ")) : ""}</div>`;
}
// `dead`: the alert says what the line under a full counter would.
function conditionCounterHtml(c, dead){
  let pips = "";
  for (let n=1;n<=c.max;n++)
    pips += `<button class="pip${n<=c.marks?" on":""}" data-condmarks="${c.index}|${n<=c.marks?n-1:n}" aria-label="${esc(c.label)} ${n}" aria-pressed="${n<=c.marks}"></button>`;
  return `<div class="cond-counter${c.full?" full":""}"><span class="k">${esc(c.label)}</span>${pips}
    <span class="v">${c.marks} / ${c.max}</span>${c.full&&c.atMax&&!dead?`<span class="at-max">${esc(c.atMax)}</span>`:""}</div>`;
}
function conditionsHtml(ch, { fold }={}){
  const st = Engine.conditionState(ch), R = D.conditionRules||{};
  let h = "";
  followCondInfo(ch);
  condStateFor(ch);
  const ds = S.screen==="sheet" ? Engine.deathState(ch) : null, dead = !!(ds && ds.dead), C = deathCopy();
  if (dead)
    h += `<div class="cond-alert" role="status"><b>${esc(C.alertWord)} ${esc(deathFill(C.alert, { count: (C.counts||[])[ds.max] || ds.max, label: ds.label }))}</b>
      <button type="button" class="btn sm" data-whatnow>${esc(C.whatNow)}</button></div>`;
  else if (st.isHelpless)
    h += `<div class="cond-alert" role="status"><b>${esc(st.helpless.join(" · "))}</b> — ${esc(R.helpless||"")}</div>`;
  for (const c of st.counters) h += conditionCounterHtml(c, dead);
  if (!st.active.length) h += `<p class="step-note cond-none">No Conditions.</p>`;
  else {
    h += `<div class="cond-chips">` + st.active.map(a=>`<span class="cond-chip${a.def&&a.def.helpless?" bad":""}${S.condInfo===a.index?" on":""}">
      <button class="cond-chip-body" data-condinfo="${a.index}" aria-expanded="${S.condInfo===a.index}" title="${esc(a.def?a.def.effect:"")}"><b>${esc(a.label)}</b>${a.def?` <small>${esc(a.def.short)}</small>`:""}${a.rounds && timersShown()?` <small class="cond-left">${esc(roundsText(a.rounds))}</small>`:""}</button>
      <button class="x" data-condrm="${a.index}" aria-label="Clear ${esc(a.label)}" title="Clear">✕</button></span>`).join("") + `</div>` + conditionInfoHtml(st);
  }
  return h + timerRowsHtml(ch) + (fold ? conditionFoldHtml(st) : conditionButtonHtml());
}
// What a Condition does to the numbers on this tab, in one line. Flat penalties
// are already in the totals; attack/defense and conditional ones are not.
function conditionTotalsNote(ch, combat){
  const st = Engine.conditionState(ch), bits = [];
  if (st.rollPenalty) bits.push(`Conditions take ${signed(st.rollPenalty)}; totals include it.`);
  if (combat && st.attackDefense.length)
    bits.push(`Attack/Defense: ${st.attackDefense.map(a=>`${a.name} ${signed(a.value)}`).join(" · ")} — not in the totals.`);
  for (const c of st.conditional) bits.push(`${c.name}: ${signed(c.amount)} ${c.when} — not in the totals.`);
  return bits.length ? `<p class="step-note cond-note-line">${esc(bits.join(" "))}</p>` : "";
}

// A persistent reminder + jump-to-editor while admin mode is on.
function adminBannerHtml(){
  return `<div class="admin-banner"><span class="dot"></span><b>ADMIN MODE</b>
    <span class="note">Free editing — caps and pools are off. Every change is logged to the Activity Log and can be undone.</span>
    <span class="sp"></span>
    <button class="btn sm" data-admin-open ${S.section==="admin"?"disabled":""}>Open editor</button>
    <button class="btn sm danger" data-admin-exit>Exit admin</button></div>`;
}

// Horizontal tab bar — the sheet's primary navigation once locked.
function tabButtonsHtml(){
  return SHEET_SECTIONS.map(sec=>{
    const on = sec.id===S.section, cls = ["tab", on?"active":""].join(" ");
    const ico = sec.ui ? `<span class="tico">${uiIcon(sec.ui)}</span>` : "";
    return `<button class="${cls}" data-sec="${sec.id}"${on ? ' aria-current="page"' : ""}>${ico}${esc(sec.label)}</button>`;
  }).join("");
}

// Shared fragments reused across tabs ---------------------------------
// The four spheres, in display order. Presentation only (stays out of
// shadows-data.js). SAN is intentionally absent — it lives as the live
// Sanity card in the Main condition strip, so repeating it here would be
// the duplicate Ken flagged. TOL/WILL have no modifier, so they render as
// value-only cells.
const STAT_GROUPS = [
  ["BOD","REF","MOB"],     // Physical
  ["INT","TECH","COOL"],   // Mental
  ["MAG","EMP"],           // Social
  ["TOL","WILL"]           // Soul
];
// A human-readable derivation of a computed attribute, generated
// from shadows-data.js (base + inputs) so it stays correct if a formula changes.
function derivedBreakdownStr(ch, id){
  const def=(D.derived||[]).find(d=>d.id===id), sums=!!def && def.type==="sumOfModifiers";
  const t=sums ? Engine.derivedStats(ch) : Engine.baseStatTable(ch);   // as derived() reads them (Decisions 195, 363)
  // What a held trait moved it by (Decision 235), after the stat's own floor and cap, each named.
  const parts=Engine.derivedParts(ch,id), partsSum=parts.reduce((n,p)=>n+p.amount,0);
  const partsStr=parts.map(p=>` ${p.amount>0?"+":"−"} ${Math.abs(p.amount)} ${p.name}`).join("");
  if (def && def.type==="sumOfModifiers"){
    const sum=def.inputs.reduce((s,sid)=>s+t[sid].mod,0);
    const raw=def.base+sum, core=Math.max(def.floor!=null?def.floor:raw, raw);
    const total=Engine.derived(ch)[id], bonus=total-core-partsSum;     // the scaling row, manual adjustments, Aberrations
    let s = `${def.base} ` + def.inputs.map(sid=>{ const m=t[sid].mod; return `${m>=0?"+":"−"} ${sid} ${Math.abs(m)}`; }).join(" ") + ` = ${raw}`;
    if (core!==raw) s += ` → floor ${core}`;
    s += partsStr;
    if (bonus)     s += ` ${bonus>0?"+":"−"} ${Math.abs(bonus)} bonus`;
    if (bonus || parts.length) s += ` → ${total}`;
    // Decision 363: chrome's lift is inside a stat's figure above, so it is named once, where it counted (the curve has flat steps).
    const stored=Engine.baseStatTable(ch), lifted=def.inputs.filter(sid=>t[sid].chrome && t[sid].mod!==stored[sid].mod).map(sid=>`${sid} ${stored[sid].value} → ${t[sid].value}`);
    if (lifted.length) s += ` (chrome: ${lifted.join(", ")})`;
    return s;
  }
  // A percent is its formula, from the data like everything above (Decision 135).
  if (def && def.type==="percent" && def.formula && t[def.formula.stat]){
    const f=def.formula, v=t[f.stat].value, raw=v*f.times+(Number(f.plus)||0), total=Engine.derived(ch)[id];
    const head=`${f.stat} ${v} × ${f.times}${f.plus?` + ${f.plus}`:""} = ${raw}%`;
    if (!parts.length) return head + (total!==raw ? ` → ${total}% (floor ${def.floor} / cap ${def.cap})` : "");
    // A trait's cut comes after the floor and the cap, so each is said where it applies and the cut is named.
    let core=raw;
    if (def.floor!=null) core=Math.max(def.floor,core);
    if (def.cap!=null) core=Math.min(def.cap,core);
    let s=head;
    if (core!==raw) s += ` → ${core}% (${raw<core?`floor ${def.floor}`:`cap ${def.cap}`})`;
    s += partsStr;
    const least=typeof def.modFloor==="number" && core+partsSum<def.modFloor ? def.modFloor : null;
    const other=total-(least!=null ? least : core+partsSum);
    if (least!=null) s += ` → ${least}% (floor ${least})`;
    if (other)       s += ` ${other>0?"+":"−"} ${Math.abs(other)} bonus`;
    if (least==null || other) s += ` → ${total}%`;
    return s;
  }
  return "";
}
function statCellHtml(ch, id){
  const t=Engine.statTable(ch);
  if (t[id]){
    const m=t[id].mod;
    // A form's lift (Decision 195) is in the value, and said under it.
    // Chrome that is working lifts it the same way (Decision 350), and says so under the value.
    const lift = (n, word) => n ? `<div class="sform">${n>0?"+":"−"}${Math.abs(n)} ${word}</div>` : "";
    return `<div class="statcell${t[id].form||t[id].chrome?" shifted":""}" data-tip="stat" data-term="${esc(id)}" tabindex="0">${statIco(id)}<div class="sid">${id}</div><div class="sv">${t[id].value}</div>
      <div class="sm2 ${m>0?"pos":m<0?"neg":""}">${modText(m)}</div>${lift(t[id].form, "form")}${lift(t[id].chrome, "chrome")}</div>`;
  }
  // derived (TOL/WILL): value only, with a "?" that reveals how it's derived
  const der=Engine.derived(ch), open=!!(S.openDerived && S.openDerived.has(id)), bd=derivedBreakdownStr(ch,id);
  // EQ38: the "?" sits by the name, where a skill's does; the slot under the value stays empty (Decision 36).
  return `<div class="statcell">${statIco(id)}<div class="sid">${id}${bd?` <button class="deriv-q" data-derivdesc="${id}" aria-expanded="${open?"true":"false"}" aria-label="How ${id} is derived" title="How ${id} is derived">?</button>`:""}</div><div class="sv">${der[id]}</div>
    ${bd?`<div class="dvbd" data-derivrow="${id}"${open?"":" hidden"}>${esc(bd)}</div>`:""}</div>`;
}
function groupedStatBlockHtml(ch){
  return `<div class="statgroups">` + STAT_GROUPS.map(g=>
    `<div class="statgroup">` + g.map(id=>statCellHtml(ch,id)).join("") + `</div>`
  ).join("") + `</div>`;
}

// Main health as Health-Level segments (no numbers): one segment
// per HL, filling magenta with damage just like the Trackers HL track, so the
// depletion / "pain journey" reads at a glance. Partial fill on the current HL.
function hlMiniHtml(ch){
  const hp=Engine.health(ch);
  if (hp.levels<=0 || hp.hpPer<=0) return "";
  return `<span class="hl-mini" aria-hidden="true">` + hlCells(ch).map((c,i)=>
    `<span class="seg ${c.gone?"gone":""} ${c.massive?"massive":""}${landedCls("hl",i)}" data-cell="${i}"><i style="transform:scaleX(${c.frac.toFixed(2)})"></i></span>`
  ).join("") + `</span>`;
}

// One entry per Health Level, the way every track draws it (Decision 99):
// damage empties levels from the left, Massive removes them from the right.
function hlCells(ch){ return hlCellsOf(Engine.hlState(ch)); }
// The same cells from the four numbers they need, for a row that has no character (U1): { levels, hpPer, damage, massive }.
function hlCellsOf(hs){
  return Array.from({length:hs.levels}, (_,i)=>{
    if (i >= hs.levels - hs.massive) return { massive:true, gone:true, dmg:hs.hpPer, left:0, frac:1 };
    const dmg=Math.max(0, Math.min(hs.hpPer, hs.damage - i*hs.hpPer));
    return { massive:false, gone:dmg>=hs.hpPer, dmg, left:hs.hpPer-dmg, frac: hs.hpPer ? dmg/hs.hpPer : 0 };
  });
}

// One pill, for the vitals bar and the header's strip alike (Decision 335): a pill with a `pop` key is a button that
// opens that vital's popover (W2); never two builders for one pill.
function vpillHtml(cls, ui, k, v, pop, label){
  const inner=`${ui?`<span class="vico">${uiIcon(ui)}</span>`:""}<span class="vtext"><span class="vk">${k}</span><span class="vv">${v}</span></span>`;
  return pop ? `<button class="vpill act ${cls}" data-vpop="${pop}" aria-haspopup="dialog" aria-expanded="false"${label?` aria-label="${esc(label)}"`:""}>${inner}</button>` : `<div class="vpill ro ${cls}">${inner}</div>`;
}
// TOL left for a caster (Decisions 335, 340) is `Engine.tolLeft`, the one reader the strip, Main's card, the popover and the
// cast panel all draw from. A negative count is written with the sheet's minus.
const tolText = n => n<0 ? "−"+(-n) : String(n);
// The header's strip (Decision 335): the same engine calls and the same pill helper as the bar, one compact row, or two under 640px
// with seven pills (Decision 401). `vmax`
// is the part a phone drops first (QQ35); the popover has it.
function sheetStripHtml(ch){
  const hp=Engine.health(ch), pain=Engine.painState(ch), luck=Engine.luckState(ch), san=Engine.sanState(ch), sf=Engine.sfr(ch);
  const mx = t => `<small class="vmax">${t}</small>`;
  let h=`<div class="vstrip-row" data-row="vstrip">`;
  h+=vpillHtml((pain.down?"hp danger":"hp"+hpTone(pain, Engine.hlState(ch)))+landedCls("hp"),"","HP",`${pain.pastZero?"−"+pain.pastZero:countHtml("hp", pain.hpLeft)}${mx("/"+hp.total)}`,"hp");
  h+=vpillHtml((pain.level?"danger":"")+landedCls("pain"),"","Pain",pain.down?"DOWN":(pain.level?String(pain.level):"&mdash;"),"pain");   // the bare level: "Lv 1" is the card's, and the row has to fit a phone in a fight
  const cs=Engine.conditionState(ch);
  if (cs.active.length) h+=vpillHtml(cs.isHelpless?"danger helpless":"","","Cond",`${cs.active.length}`,"cond",cs.isHelpless?`Cond ${cs.active.length}, Helpless`:"");   // Helpless is the danger colour, a filled pill (PT46) and part of the accessible name, which starts with what the pill shows; the count is what fits
  h+=vpillHtml(san.band?"san danger":"san","","SAN",`${countHtml("san", san.current)}${mx("/"+san.max+"%")}`,"san");
  h+=vpillHtml(luck.current===0?"luck danger":"luck","","LUCK",`${countHtml("luck", luck.current)}${mx("/"+luck.max)}`,"luck");
  const tol=Engine.tolLeft(ch);
  if (tol) h+=vpillHtml("tol"+(tol.left<0?" danger":""),"","TOL",tolText(tol.left),"tol");
  if (sf && sf.value!=null){ const left=Math.max(0,sf.value-(ch.trackers.sfr.spent||0));
    h+=vpillHtml("sfr","","SFR",`${countHtml("sfr", left)}${mx("/"+sf.value)}`, encounterHere()?"sfr":""); }   // read-only, but in an encounter it opens the panel (Decision 361)
  return h+`</div>`;
}

// Decision 361: what the strip ends with: Start encounter, or Round n while one is open. Under 640px it shares the pills' last row.
function stripEncounterHtml(ch){
  if (!featureOn("encounter")) return "";
  const e=Engine.encounterState(ch);
  if (e.open) return `<button type="button" class="enc-pill on" data-encround aria-label="Round ${e.round}, open the encounter">Round ${e.round}</button>`;
  return e.canStart.ok ? `<button type="button" class="btn sm enc-pill enc-go" data-encstart="1">Start encounter</button>` : "";
}

// Horizontal vitals bar — the locked sheet's at-a-glance readout, shown
// below the tab bar on every tab except Main (Main has its condition strip).
// While the header's strip shows (`strip`), the bar keeps only what the strip doesn't: the seat copy passes nothing.
function sheetVitalsBar(ch, opts){
  const strip=!!(opts && opts.strip);
  const hp=Engine.health(ch), pain=Engine.painState(ch), luck=Engine.luckState(ch),
        san=Engine.sanState(ch), sf=Engine.sfr(ch), ip=Engine.ipState(ch), ms=Engine.milestoneState(ch);
  const pill=vpillHtml;
  // W45: one row that scrolls sideways on a phone; the toggle sits outside
  // it, so what opens the full panel (and Pin) is never scrolled away.
  let h=`<div class="vbar" aria-label="Vitals"><div class="vbar-row scroll-row" data-row="vbar">`;
  if (!strip){
  h+=pill((pain.down?"hp danger":"hp"+hpTone(pain, Engine.hlState(ch)))+landedCls("hp"),"health","HP",`${pain.pastZero?"−"+pain.pastZero:countHtml("hp", pain.hpLeft)}<small>/${hp.total}</small>`,"hp");
  h+=pill((pain.level?"danger":"")+landedCls("pain"),"pain","Pain",pain.down?"DOWN":(pain.level?`Lv ${pain.level} <small>${signed(pain.skillPenalty)}</small>`:"&mdash;"),"pain");
  const cs=Engine.conditionState(ch);
  if (cs.active.length) h+=pill(cs.isHelpless?"danger":"","","Cond",cs.isHelpless?"HELPLESS":`${cs.active.length}`,"cond");
  h+=pill(san.band?"san danger":"san","sanity","SAN",`${countHtml("san", san.current)}<small>/${san.max}%</small>`,"san");
  h+=pill(luck.current===0?"luck danger":"luck","luck","LUCK",`${countHtml("luck", luck.current)}<small>/${luck.max}</small>`,"luck");
  if (sf && sf.value!=null){ const left=Math.max(0,sf.value-(ch.trackers.sfr.spent||0));
    h+=pill("sfr","sfr","SFR",`${countHtml("sfr", left)}<small>/${sf.value}</small>`); }
  }
  h+=pill("cred","credits",CR,countHtml("cred", numText(ch.trackers.credits.current)),"cred");
  h+=pill(ip.available<0?"danger":"","","IP",countHtml("ip", numText(ip.available)));
  h+=pill("","","MP",countHtml("mp", ms.mp));
  h+=`</div><button class="vpill toggle" data-vitals-toggle aria-label="Open full vitals"><span class="vtext"><span class="vk">Vitals</span><span class="vv">View ▸</span></span></button>`;
  return h+`</div>`;
}

// Full vitals readout for the flyout drawer — the creation rail's format,
// available from any tab via the bar's "Vitals" toggle.
// The vitals panel's rows that open popovers. The encounter panel leaves SFR out: it leads its own section.
function vitalRowsHtml(ch, sfrRow){
  const hp=Engine.health(ch), pain=Engine.painState(ch), luck=Engine.luckState(ch), san=Engine.sanState(ch), sfr=Engine.sfr(ch);
  // Each one the vitals bar opens, this opens too, to the left (Decision 160).
  const cs=Engine.conditionState(ch);
  let h = vrow("HP", (pain.pastZero?"−"+pain.pastZero:countHtml("hp", pain.hpLeft))+" / "+hp.total, pain.down?"over":"hp"+hpTone(pain, Engine.hlState(ch)), "", "hp");
  h += vrow("Pain", pain.down?"DOWN":"Lv "+pain.level+(pain.level?" ("+signed(pain.skillPenalty)+" skill)":""), pain.level?"over":"", "", "pain");
  if (cs.active.length) h += vrow("Cond", cs.isHelpless?"HELPLESS":cs.active.length, "over", "", "cond");
  h += vrow("SAN", countHtml("san", san.current)+" / "+san.max+"%", san.band?"over":"", "", "san");
  h += vrow("LUCK", countHtml("luck", luck.current)+" / "+luck.max, luck.current===0?"over":"gold", "", "luck");
  if (sfrRow && sfr && sfr.value!=null) h += vrow("SFR", countHtml("sfr", Math.max(0,sfr.value-(ch.trackers.sfr.spent||0)))+" / "+sfr.value);
  return h + vrow(CR, countHtml("cred", numText(ch.trackers.credits.current)), "gold", "", "cred");
}
// The stat and derived rows, with their breakdowns.
function statRowsHtml(ch){
  const der=Engine.derived(ch), t=Engine.statTable(ch), san=Engine.sanState(ch);
  return `<div class="vgroup">` + D.stats.map(s=>{
    const m=t[s.id].mod; return vrow(s.id, t[s.id].value+" ("+modText(m)+")", "", s.id);
  }).join("") + `</div><div class="vgroup">`
     + vrow("TOL", der.TOL, "", "TOL")   + `<div class="vbd">${esc(derivedBreakdownStr(ch,"TOL"))}</div>`
     + vrow("WILL", der.WILL, "", "WILL") + `<div class="vbd">${esc(derivedBreakdownStr(ch,"WILL"))}</div>`
     + vrow("SAN", countHtml("san", san.current)+" / "+san.max+"%", "", "SAN") + `<div class="vbd">${esc(derivedBreakdownStr(ch,"SAN"))}</div>`
     + `</div>`;
}
// Pin (Decision 160): on a wide screen the panel can sit beside the sheet.
function pinButtonsHtml(close){
  const pinned = vitalsPinned();
  return `<button class="dpin" data-vitals-pin aria-pressed="${pinned}" title="${pinned?"Put the vitals back in the bar":"Keep the vitals beside the sheet"}">${pinned?"Unpin":"Pin"}</button>
    <button class="dclose" data-vitals-close aria-label="${close}">✕</button>`;
}
function vitalsPanelHtml(ch){
  if (encounterHere()) return encounterPanelHtml(ch);
  const pl=Engine.powerLevel(ch), a=Engine.archetype(ch), ip=Engine.ipState(ch), ms=Engine.milestoneState(ch);
  // Decision 361: Start sits in the column's head while the panel is a column; elsewhere the strip has it.
  const start = featureOn("encounter") && vitalsPinned() && pinRoom() && Engine.encounterState(ch).canStart.ok
    ? `<button type="button" class="btn sm enc-start" data-encstart="1">Start encounter</button>` : "";
  let h = `<div class="dhead"><h2>Vitals</h2>${start}
    ${pinButtonsHtml("Close vitals")}</div>`;
  h += `<div class="vgroup"><div class="vname">${esc(charName(ch, "—"))}</div>
    <div class="vsub">${a?esc(Engine.archetypeContent(ch).name):"no archetype"} · ${pl?esc(pl.name):"no power level"}</div></div>`;
  h += `<div class="vgroup">` + vitalRowsHtml(ch, true) + `</div><div class="vgroup">`;
  h += vrow("IP", countHtml("ip", numText(ip.available)), ip.available<0?"over":"");
  h += vrow("Milestone Pts", countHtml("mp", ms.mp));
  h += `</div>`;
  return h + statRowsHtml(ch);
}
// Decision 382: the NCI's block folds in the panel. It opens by itself when EMS drops or a System Failure starts counting, and only the
// player closes it. Browser state, never saved: whose it is, whether it's open, and whether it was needed at the last draw.
function encNciOpen(ch, run){
  const needed = run.nci.emsLeft < run.nci.ems || run.timers.length > 0;
  let f = S.encNci;
  if (!f || f.owner!==ch) f = S.encNci = { owner:ch, open:needed, needed };
  else if (needed && !f.needed) f.open = true;
  f.needed = needed;
  return f.open;
}
function encNciHtml(ch, run){
  const n = run.nci;
  if (!n) return "";
  return `<details class="encp-nci" data-encnci${encNciOpen(ch, run)?" open":""}><summary data-encncihead>Pulses and hacks · EMS ${n.emsLeft} / ${n.ems}</summary>${chromeNciHtml(run)}</details>`;
}
// Decision 361: the panel while an encounter is open. A section shows only when it applies, and each heading takes focus.
// Decision 382: End in the sticky head, Turn Reset and Take a hit in a bar at the foot, attacks before resources, two columns when wide.
function encounterPanelHtml(ch){
  const e=Engine.encounterState(ch), sec=(id, title, body)=>`<section class="encp-sec" data-encsec="${id}"><h3 tabindex="-1">${title}</h3>${body}</section>`;
  let h = `<div data-encpanel><div class="dhead"><h2 tabindex="-1" data-enchead>Round ${e.round}</h2><button type="button" class="btn sm encp-end" data-actopen="encend">End encounter</button>${pinButtonsHtml("Close panel")}</div>`;
  if (S.act && S.act.where==="panel" && S.act.owner===ch) h += actPanelHtml(ch);
  const kitId=((D.recoveryRules||{}).nanomed||{}).gear, kit=kitId && Engine.carriedGear(ch, kitId);
  const first = (e.round===1 && e.initiative ? `<p class="sub encp-init" data-encinit>Order of Engagement: ${esc(e.initiative.name)} ${esc(checkText({ checkBonus:e.initiative.total, kickers:e.initiative.kickers }, " "))}</p>` : "")
    + `<div class="vgroup">` + vitalRowsHtml(ch, false) + `</div>`
    + sec("actions", "Actions", (kit ? `<button type="button" class="btn sm" data-actopen="nanomed">Nanomed Kit</button>` : "") + panelAttacksHtml(ch))
    + sec("defense", "When you're attacked", panelDefenseHtml(ch));
  let rest = "";
  const sf=Engine.sfr(ch), sp=sfrPanel(ch), t=Engine.tolLeft(ch), run=Engine.chromeRun(ch);
  if (sf && sf.value!=null && sp){
    const left=Math.max(0, sf.value-(ch.trackers.sfr.spent||0)), turn=Engine.panelTracker(ch, sp).turn, line=sfrRoundText(turn);
    rest += sec("sfr", "SFR", `<p class="encp-count"><span class="big ${turn && (turn.at||turn.past) ? "bad" : ""}">${left} / ${sf.value}</span>${sf.rou!=null?`<span class="sub">RoU ${sf.rou}</span>`:""}</p>
      <div class="trk-row">${trkControlHtml(sp.id, sp.title, sp.counts==="down")}</div>${line ? `<p class="sub sfr-round" data-sfrround>${esc(line)}</p>` : ""}${
      sfrRunsHtml(ch)}${Engine.surgeable(ch).map(x=>surgeHtml(ch, x.id)).join("")}`);
  }
  if (t && !run.show) rest += sec("magic", "Magic", tolPanelHtml(ch));
  if (run.show) rest += sec("chrome", "Chrome", `<p class="encp-count"><span class="big ${run.over?"bad":""}">Draw ${run.draw} / ${run.capacity}</span>${run.over?`<span class="sub">${run.over} Exhaustion at Turn Reset</span>`:""}</p>`
    + chromeStateHtml(run) + chromeBarHtml(run)
    + `<div class="pop-runs" data-popchrome>${run.parts.map(p=>chromePartHtml(run, p)).join("")}</div>` + chromeTimersHtml(run)
    + (t ? `<div class="encp-tol">${tolPanelHtml(ch)}</div>` : "") + encNciHtml(ch, run));
  rest += sec("conditions", "Conditions and timers", conditionsHtml(ch) + timerStartsHtml(ch));
  const uses = Engine.limitedUses(ch);
  if (uses.length) rest += sec("uses", "Limited uses", usesRowsHtml(uses));
  h += `<div class="encp-body"><div class="encp-cols"><div class="encp-col">${first}</div><div class="encp-col">${rest}</div></div></div>`;
  h += `<details class="encp-stats" data-encstats${S.encStatsOpen?" open":""}><summary>Stats</summary>${statRowsHtml(ch)}</details>`;
  return h + `<div class="encp-bar"><button type="button" class="btn sm${e.resetDue?" primary":""}" data-actopen="reset">Turn Reset</button><button type="button" class="btn sm" data-hitopen="1">Take a hit</button></div></div>`;
}
// SM5 (Decision 396): what to roll when someone attacks you, and the armor that answers. Every number is Engine.defenses'
// (Dodge is the Skills tab's own total), the Condition lines are Main's, and nothing here takes a press.
function panelDefenseHtml(ch){
  const d = Engine.defenses(ch), R = D.defenseRules || {};
  const say = (id, name, text) => `<p class="encp-def-say" data-encdef="${esc(id)}"><b>${esc(name)}</b> ${text}</p>`;
  let h = "";
  if (d.helpless.length){
    const n = d.helpless, names = n.length>1 ? `${n.slice(0,-1).join(", ")} and ${n[n.length-1]}` : n[0];
    h += `<p class="encp-def-say" data-encdef="helpless">${esc(String(R.helplessText||"").replace("{names}", names))}</p>`;
  } else for (const r of d.rows){
    if (r.roll){
      const e = r.roll;
      if (e.tn===null || e.th===null) continue;
      if (e.dice) h += say(r.id, r.name, esc(`Roll ${e.dice}d10 of ${e.stat} Essence. TN ${e.tn}, TH ${e.th}, unless the attack says otherwise`));
      else if (e.held.dice) h += say(r.id, r.name, "no dice left. Let go of a spell, or ask your GM");
    }
    else if (r.barredBy) h += say(r.id, r.name, esc(`not while ${r.barredBy}`));
    else if (r.none) h += say(r.id, r.name, esc(r.none));
    else h += `<div class="encp-atk" data-encdef="${esc(r.id)}"><div class="encp-atk-head"><b>${esc(r.name)}${r.with ? ` <span class="encp-def-with">${esc(r.with)}</span>` : ""}</b> <span class="num"><span class="atk">${esc(checkText(r, " "))}</span>${!r.trained && !r.with ? ` <span class="sub">untrained</span>` : ""}</span></div>${skillFxHtml(r)}</div>`;
  }
  if (!d.helpless.length) h += conditionTotalsNote(ch, true);   // no roll to total while one replaces them all
  const a = d.armor, nat = naturalArmorText(ch);
  if (a){
    const res = a.resAgainst.map(titleCase).join(", "), cover = ((D.armorRules||{}).coverageNames||{})[a.coverageName] || titleCase(a.coverageName);
    h += `<div class="encp-atk" data-encarmor><div class="encp-atk-head"><b>${esc(a.name)}</b> <span class="num">PROT ${esc(a.prot||"—")}</span></div> <p class="hitarmor">${resOffHtml(a, `RES +${a.res}${res?` (${esc(res)})`:""}`)} · ${esc(cover)} · Durability ${a.integrity} / ${a.integrityMax}</p>${armorDownNote(a, "p")}</div>`;
  } else h += `<p class="encp-def-say" data-encarmor><b>Armor</b> none worn</p>`;
  if (nat) h += `<p class="hitarmor" data-encarmor="natural">${esc(nat)}</p>`;
  return h;
}
// The character's attacks, one compact row each, with Fire and Reload where Main has them: natural, archetype and chrome weapons
// as Main lists them, then the weapons carried.
function panelAttacksHtml(ch){
  // PT29: a counted row is a place focus can stay (keepPlace), for when the last throw turns Throw off.
  const row=(name, attack, dmg, tail, off, counted)=>`<div class="encp-atk${off?" off":""}${counted?" encp-counted":""}"><div class="encp-atk-head"><b>${name}</b><span class="num">Attack ${attack}</span><span class="num">Dmg ${dmg}</span></div>${tail?`<div class="encp-atk-foot">${tail}</div>`:""}</div>`;
  const dmgOf = w => w.damage!=null?w.damage:esc(w.damageFormula||"—");
  const made = Engine.naturalAttacks(ch).lines.concat(Engine.archetypeWeapons(ch).filter(w=>!w.kind), Engine.chromeAttacks(ch).filter(w=>!w.kind))
    .map(w=>row(esc(w.name), w.attack==null?"—":attackText(w.attack), dmgOf(w), w.off?esc(w.offText):"", !!w.off));
  const carried = (ch.weapons||[]).map((e,i)=>Engine.weaponLine(ch,i)).filter(Boolean).map(l=>{
    const w=ch.weapons[l.index];
    return row(esc((l.custom ? w.name : l.name)||"—"), attackWithKicker(l), dmgOf(l), l.rounds || l.count!=null ? `<div class="lo-rounds">${roundsHtml(l, "")}</div>` : "", false, l.count!=null);
  });
  return made.concat(carried).join("");
}

// Skill rendering -----------------------------------------------------
// A fixed colgroup keeps Rank / Check / Breakdown aligned across categories,
// and each row carries a "?" that expands the skill's description from data.
function skillColgroup(){
  return `<colgroup><col class="c-name"><col class="c-rank"><col class="c-check"><col class="c-break"></colgroup>`;
}
// A skill's option picks (Martial Arts styles), read from the data through
// Engine.picksFor, so no skill is named here (W33). What was chosen shows on
// the skill's row, each with what it gives; its description lists them all.
const skillOptionPicks = (ch, id) => Engine.picksFor(ch, "skill", id).filter(st=>st.pick.type==="option");
function skillChosenHtml(ch, id){
  const picked = skillOptionPicks(ch, id).flatMap(st=>st.chosen.filter(Boolean)
    .map(v=>st.options.find(o=>o.id===v) || { name:v, description:"" }));
  const chips = picked.map(o=>`<span class="chip">${esc(o.name)}${o.description?` <small>${esc(o.description)}</small>`:""}</span>`).join(" ");
  const add = skillAddHtml(ch, id);
  return chips || add ? `<div class="skill-picked">${chips}${add}</div>` : "";
}
// Learned in play (Decision 229): a pick marked `addInPlay` on a locked sheet, for a skill the character has,
// while an option is left. The button's words are the pick's own (`addText`).
function skillAddPick(ch, id){
  if (!ch.creation || ch.creation.locked!==true) return null;
  return skillOptionPicks(ch, id).find(st=>st.pick.addInPlay===true && st.need>0
    && st.options.some(o=>!o.missing && !st.chosen.includes(o.id))) || null;
}
const skillAddHtml = (ch, id) => { const st = skillAddPick(ch, id);
  return st ? `<button class="btn sm" data-addstyle="${esc(id)}" data-addin="${esc(st.pick.id)}">${esc(st.pick.addText || "Add")}</button>` : ""; };
// The Combat Maneuvers a held style sharpens, beside the Rank and Check cells; the skill's own check is not repeated.
function maneuverLineHtml(ch, id){
  const list = Engine.maneuverChecks(ch, id);
  return list.length ? `<div class="skill-maneuvers" data-maneuvers="${esc(id)}"><b>Combat Maneuvers</b>${list.map(m=>
    `<div>${esc(m.name)} → ${esc(m.inflicts)} · 1d10 ${bonusText(m.check)} <small>(${m.parts.map(p=>`${esc(p.name)} +${p.amount}`).join(", ")})</small></div>`).join("")}</div>` : "";
}
// What the held traits say about a Skill's check beyond the number (Decision 233): each Take X as its total, to choose
// before rolling, then each mark (a die face, a conditional bonus, a light level), each with where it comes from.
// The words are the engine's, filled from the rows; they are text here, never markup.
function skillFxHtml(l){
  const line = (what, t) => `<div class="fx-line" data-fx="${what}">${termsHtml(t.text)} <span class="fx-from">· ${esc(t.from)}</span></div>`;
  const rows = (l.takeX||[]).map(t=>line("takeX", t)).concat((l.marks||[]).map(t=>line("mark", t)));
  return rows.length ? `<div class="skill-fx">${rows.join("")}</div>` : "";
}
// The light a trait cancels on an attack, once under Main's attacks table (Decision 233).
const attackNotesHtml = ch => Engine.attackNotes(ch).map(n=>`<p class="attack-note" data-attacknote>${termsHtml(n.text)} <span class="fx-from">· ${esc(n.from)}</span></p>`).join("");
// What the light does to every check, once atop the Skills table (Nocturnal, Decision 237).
const checkNotesHtml = ch => Engine.checkNotes(ch).map(n=>`<p class="attack-note" data-checknote>${termsHtml(n.text)} <span class="fx-from">· ${esc(n.from)}</span></p>`).join("");
// The check as it reads on a row: 1d10 + the number, then each kicker beside it (Decision 233).
// Q5 (PT8): the sign is the sheet's minus (modText's), so a check below zero reads "1d10 − 3", never "1d10 + -3". Every check
// written as words takes its sign from here: the Skills tab, Main's table, a maneuver, print's attacks, the raise list.
const signOf = n => n<0 ? "−" : "+";
const bonusText = (n, sep=" ") => `${signOf(n)}${sep}${Math.abs(n)}`;
const kickersText = (l, sep) => (l.kickers||[]).map(k=>`${sep}+${sep}${k.die}`).join("");
const checkText = (l, sep) => `1d10${sep}${bonusText(l.checkBonus, sep)}` + kickersText(l, sep);
// The same check for the screen: the dice small, the total in an element of its own (largest on its row), then each kicker.
// Its textContent is checkText's with a space, so a check at or over zero reads as it always did.
const checkHtml = l => `<span class="chk-dice">1d10 ${signOf(l.checkBonus)} </span><b class="chk-total">${Math.abs(l.checkBonus)}</b>${(l.kickers||[]).length?`<span class="chk-dice">${esc(kickersText(l, " "))}</span>`:""}`;
// A skill in training shows when its rank arrives (Decision 230).
function trainingChipHtml(ch, id){
  const t = ch.progression && ch.progression.training;
  if (!t || t.skill!==id) return "";
  const at = Engine.nextMilestoneAt(ch, t.mp);
  return ` <span class="chip cyan">in training${at==null ? "" : ` · ${at} MP`}</span>`;
}
function skillDescRow(ch, def, cols, open){
  const covers = Array.isArray(def.covers) ? def.covers.join(", ") : (def.covers||"");
  const offered = skillOptionPicks(ch, def.id).filter(st=>st.options.length).map(st=>
    `<div class="covers">${esc(st.pick.label||"Options")}: ${esc(st.options.map(o=>o.description ? `${o.name} (${o.description})` : o.name).join(" · "))}</div>`).join("");
  return `<tr class="skill-desc" data-descrow="${def.id}"${open?"":" hidden"}><td colspan="${cols}">
    <div class="skill-desc-body">${esc(def.description||"No description on file.")}${covers?`<div class="covers">Covers: ${esc(covers)}</div>`:""}${offered}</div></td></tr>`;
}
// Returns the skill's main row plus its (hidden) description row.
function skillRowPair(ch, l){
  const open = !!(S.openSkills && S.openSkills.has(l.def.id));
  const focused = Engine.focusedSkillIds(ch);
  const b=l.breakdown;
  const parts = l.trained
    ? [`rank ${b.rank}`, skillStatsHtml(l)]
    : [skillStatsHtml(l), `untrained`];
  // Decision 285: Pain's penalty and a Condition's are said once, above the table; the totals include them.
  for (const t of b.traitParts||[]) parts.push(`<span class="trait-part ${t.amount<0?"neg":"pos"}">${modText(t.amount)} ${esc(t.name)}</span>`);
  const ipe = ch.skills[l.def.id] ? ch.skills[l.def.id].ipe : 0;
  const q = `<button class="skill-q" data-skilldesc="${l.def.id}" aria-expanded="${open?"true":"false"}" aria-label="About ${esc(l.def.name)}" title="Description">?</button>`;
  // Decision 284: an untrained row is dimmed whole (`tr.untrained td`); its chips keep their colours.
  let tr = `<tr class="skill-line${l.trained?"":" untrained"}">`;
  tr += `<td data-skillname="${esc(l.def.id)}" tabindex="-1">${esc(l.def.name)}${focused.includes(l.def.id)?' <span class="chip gold">focused</span>':""}${ipe?` <span class="chip cyan">+${ipe} IP</span>`:""}${trainingChipHtml(ch, l.def.id)}${l.barred?` <span class="chip pain" title="${esc(l.barred)}">not while shifted</span>`:""}${l.formPenalty?` <span class="chip pain">${l.formPenalty} while shifted</span>`:""}${q}${skillChosenHtml(ch, l.def.id)}${maneuverLineHtml(ch, l.def.id)}${skillFxHtml(l)}</td>`;
  tr += `<td class="num" data-k="Rank">${l.trained?l.rank:0}</td>`;
  tr += `<td class="num" data-k="Check">${checkHtml(l)}</td>`;
  tr += `<td class="bd">${parts.join(" · ")}</td></tr>`;
  return tr + skillDescRow(ch, l.def, 4, open);
}
// Does this row draw anything beyond its name, rank and check (EQ30, Decision 284)? It asks the same calls
// skillRowPair draws from, so the two can't disagree: a row that carries something never folds.
// A waiting Nudge on every Skill is on every row, so it is no reason to keep one open: its +3 still shows.
function skillRowCarries(ch, l){
  const id = l.def.id;
  return Engine.focusedSkillIds(ch).includes(id) || !!trainingChipHtml(ch, id) || !!l.barred || !!l.formPenalty
    || !!skillChosenHtml(ch, id) || !!maneuverLineHtml(ch, id) || !!skillFxHtml(l)
    || (l.kickers||[]).length>0 || ((l.breakdown||{}).traitParts||[]).some(t=>!t.everyWaiting);
}
// One category as a standalone aligned table (used on Main for Combat). With includeUntrained, the skills you've
// trained and the ones whose row carries something are shown, and the plain untrained rows are drawn after them in a
// second <tbody>, hidden unless S.combatUntrained, under a button (Decision 284). No wrapper: the shown rows sit outside it.
function skillTableHtml(ch, cid, cname, {includeUntrained=false}={}){
  const all = D.skills.filter(s=>s.category===cid).map(s=>Engine.skillLine(ch,s.id));
  const shown = [], folded = [];
  for (const l of all) if (l.trained || includeUntrained) (l.trained || skillRowCarries(ch, l) ? shown : folded).push(l);
  if (!shown.length && !folded.length) return "";
  const open = !!S.combatUntrained, fid = `untrained-${cid}`;
  // Nothing shown: the header row folds with the rows, so a closed fold is the button alone.
  const head = `<thead${shown.length ? "" : ` data-untrainedhead${open ? "" : " hidden"}`}><tr><th>${esc(cname)}</th><th>Rank</th><th>Check</th><th>Breakdown</th></tr></thead>`;
  const body = (rows, extra="") => `<tbody${extra}>` + rows.map(l=>skillRowPair(ch,l)).join("") + `</tbody>`;
  const btn = folded.length ? `<button class="btn sm ghost untrained-fold" data-untrainedfold aria-controls="${fid}" aria-expanded="${open}">${open?"Hide untrained":`Show ${folded.length} untrained`}</button>` : "";
  return `<table class="ref skill-table">${skillColgroup()}${head}${shown.length?body(shown):""}${folded.length?body(folded, ` id="${fid}" data-untrainedrows${open?"":" hidden"}`):""}</table>${btn}`;
}

// ── Sheet: MAIN (what you need right now) ────────────────────────────
// The named pools that have a max, as Main's cards draw them (Decision 313): the panel and its tracker reading.
// A pool's card and its popover both read this, so a pool that's unticked or unsized has neither.
function poolCardsOf(ch){
  return Engine.poolsOf(ch).map(pl => {
    const panel = Engine.archPanels(ch).find(x=>x.id===pl.id && x.type==="tracker") || null;
    const t = panel ? Engine.panelTracker(ch, panel) : null;
    return t && t.max!=null ? { panel, t } : null;
  }).filter(Boolean);
}
// Decision 395: after the lock, Main says which file is yours, what to do with it and what's next, until Got it or a reload.
// Never on a seat's copy (a table screen) or in print. The Next sentences are guide lines, so Guide lines Off hides them.
function lockedNextHtml(ch){
  if (!lockedNow || S.screen!=="sheet" || lockedNow.id!==ch.meta.id) return "";
  const credits = Number(ch.trackers.credits.current)||0;
  const next = credits>0 ? sheetLine("lockedSpend", { credits:numText(credits)+Engine.creditSymbol() }) : sheetLine("lockedCarry");
  return `<div class="locked-next" data-lockednext><p>${esc(copy("lockFile")).replace("{file}", ()=>`<b data-lockfile>${esc(lockedNow.file)}</b>`)}</p> ${next}
    <p class="locked-acts"><button type="button" class="btn sm primary" data-lockagain>${esc(copy("lockAgain"))}</button> <button type="button" class="btn sm" data-lockgotit>${esc(copy("lockGotIt"))}</button></p></div>`;
}
function bindLockedNext(main){
  const box = main.querySelector("[data-lockednext]"); if (!box) return;
  const nameFocus = () => { const h=main.querySelector("h1.step-title"); if (h){ h.tabIndex=-1; h.focus({ preventScroll:true }); } };
  // Renamed on Admin since the lock, it saves under the new name: the line names the file just saved.
  box.querySelector("[data-lockagain]").onclick=()=>{
    const file=lockedNow.file=exportChar(); box.querySelector("[data-lockfile]").textContent=file;
    notice(copy("lockSavedAgain").replace("{file}", ()=>file));
  };
  box.querySelector("[data-lockgotit]").onclick=()=>{ lockedNow=null; update(); nameFocus(); };
  // Loadout's heading takes the keyboard: the line's link goes with the page it was on.
  box.querySelectorAll("[data-gotab]").forEach(b=>b.onclick=()=>{ S.section=normSection(b.dataset.gotab); scrollPageTop(); update(); nameFocus(); });
}
function renderShMain(){
  const ch=S.ch, pl=Engine.powerLevel(ch), a=Engine.archetype(ch);
  const hp=Engine.health(ch), pain=Engine.painState(ch), held=Engine.heldSpells(ch);
  const luck=Engine.luckState(ch), san=Engine.sanState(ch), sf=Engine.sfr(ch);
  const id=ch.identity;
  // The specialization is derived (schema 0.5, Decision 79). This line read
  // the removed identity.specialization and never showed it.
  const spec=Engine.archetypeLine(ch);   // the Origin first, then the Aberrations (Decision 342)
  let h = sheetHeader(charName(ch, "Unnamed"), `${a?esc(Engine.archetypeContent(ch).name):"—"}${spec?" · "+esc(spec):""} · ${pl?esc(pl.name):"—"}`, intakeHtml(ch) + lockedNextHtml(ch));

  // Condition strip — replaces the Vitals rail on this tab (full width)
  const pct = (n,d)=> d>0 ? Math.max(0,Math.min(100,Math.round(n/d*100))) : 0;
  // W3: a card with a `pop` key is a button that opens the same popover as
  // its pill on the other tabs (spans inside, since a button holds no divs).
  const cond = (cls,name,uiName,big,meta,meter,seg,pop)=>{
    const inner=`<span class="corner">${uiIcon(uiName)}</span>
    <span class="lab">${name}</span><span class="big"${pop?` data-float="${esc(pop)}"`:""}>${big}</span>${meta?`<span class="meta">${meta}</span>`:""}${seg?seg:(meter!=null?`<span class="meter"${pop?` data-meter="${esc(pop)}"`:""}><i style="width:${meter}%"></i></span>`:"")}`;
    return pop ? `<button class="cond act opens ${cls}" data-vpop="${pop}" aria-haspopup="dialog" aria-expanded="false">${inner}</button>` : `<div class="cond ${cls}">${inner}</div>`; };
  // W45: Pin, from Main. Main has no vitals bar, so on a screen wide enough
  // to pin, this is how the panel gets there (CSS shows it from 1280px).
  h += `<div class="main-pin"><button class="btn ghost" data-vitals-pin-main>Pin vitals</button></div>`;
  h += `<div class="cond-grid">`;
  h += cond(`hp ${pain.down?"danger":hpTone(pain, Engine.hlState(ch)).trim()}${landedCls("hp")}`,"Health","health",
    `${countHtml("hp", pain.hpLeft)}<small>/${hp.total}</small>`, pain.down?"DOWN"+(pain.pastZero?" · "+pastZeroText(pain):""):`${hp.levels} HL × ${hp.hpPer}`, null, hlMiniHtml(ch), "hp");
  h += cond(`${pain.level?"danger":""}${landedCls("pain")}`,"Pain","pain",
    pain.down?"DOWN":pain.level?`Lv ${pain.level}`:"—", (pain.level?painPenaltyLine(pain,false)+(painWhyLine(pain)?` · ${esc(painWhyLine(pain))}`:""):(painWhyLine(pain)?`no penalties · ${esc(painWhyLine(pain))}`:"no penalties"))
      + (held.held.length ? `<br>${esc(holdingSentence(held))}` : ""), null, "", "pain");
  h += vitalVerbsHtml(ch);     // W42: its own row, straight under Health and Pain
  h += cond(`san ${san.band?"danger":""}`,"Sanity","sanity",
    `${countHtml("san", san.current)}<small>/${san.max}%</small>`, sanBandHtml(ch, san, {card:true}), pct(san.current,san.max), "", "san");
  h += cond(`luck ${luck.current===0?"danger":""}`,"Luck","luck",
    `${countHtml("luck", luck.current)}<small>/${luck.max}</small>`, "", pct(luck.current,luck.max), "", "luck");
  const hasSfr = sf && sf.value!=null, crk = Engine.crankState(ch);
  // A named pool with a max is a card too (Decision 313), after SFR and before Çredits: its count is what's left of its max.
  const poolCards = poolCardsOf(ch);
  const tolNow = Engine.tolLeft(ch);
  const chromeNow = Engine.chromeRun(ch);
  // Decision 353: one card for the TOL pool. A character who runs chrome (any working NCI) has Chrome in TOL's place, its draw over capacity
  // and TOL as its meta; everyone else with TOL keeps TOL's card. So the pool is one card to the alone-last rule either way.
  const cardsAfterLuck = ((tolNow || chromeNow.show)?1:0) + (hasSfr?1:0) + 1 + (crankOn()?1:0) + poolCards.length;
  if (chromeNow.show) h += cond(`chrome${chromeNow.over || chromeNow.aux || (tolNow && tolNow.left<0) ? " danger" : ""}`,"Chrome","tab_loadout", `${chromeNow.draw}<small>/${chromeNow.capacity}</small>`,
    chromeCardMeta(chromeNow, tolNow), null, chromeBarHtml(chromeNow), "chrome");
  // AE3 (Decisions 340, 353): TOL is a card for every caster who runs no chrome, between Luck and SFR; for a character who does, Chrome is the pool's one card. Its count is what's left; it opens the TOL popover.
  else if (tolNow) h += cond(`tol${tolNow.left<0?" danger":""}`,"TOL","tab_archetype", `${tolText(tolNow.left)}<small>/${tolNow.max}</small>`,
    tolNow.left<=0 ? "Exhausted" : "", pct(Math.max(0,tolNow.left), tolNow.max), "", "tol");
  if (hasSfr){
    const sfLeft=Math.max(0,sf.value-(ch.trackers.sfr.spent||0));
    const turn = sfrTurn(ch);
    h += cond(`sfr${turn && (turn.at||turn.past) ? " danger" : ""}`,"SFR","sfr", `${countHtml("sfr", sfLeft)}<small>/${sf.value}</small>`,
      esc(sfrCardMeta(sf, turn)), pct(sfLeft,sf.value), "", "sfr");
  }
  // The pool's name is the player's text: escaped here, since cond() puts its name in unescaped.
  for (const c of poolCards) h += cond("pool", esc(c.panel.title), "tab_trackers", `${countHtml("pool:"+c.panel.id, c.t.shown)}<small>/${c.t.max}</small>`, "", pct(c.t.shown, c.t.max), "", `pool:${c.panel.id}`);
  // W45: whichever card is alone on its row in two columns takes the whole row.
  // Decisions 214, 353 (the pool is one card, TOL or Chrome): that is the last of [TOL, SFR, Çredits, CRANK, the pools] actually shown, when their count is odd.
  const aloneLast = cardsAfterLuck%2===1;
  h += cond(aloneLast && !crankOn() ? "cred alone" : "cred","Çredits","credits", `${CR}${countHtml("cred", numText(ch.trackers.credits.current))}`, "", null, "", "cred");
  // Decision 169, 214: CRANK shows only with its switch on.
  if (crankOn()) h += cond(aloneLast?"crank alone":"crank", "CRANK", "crank", `${crk.rep}`, esc(crankCardMeta(crk)), null, "", "crank");
  h += `</div>`;
  h += holdingHtml(ch);      // Decision 224
  // Feeding (Decision 201) sits under the SFR it refills.
  for (const p of Engine.archPanels(ch).filter(x=>x.type==="feed"))
    h += `<section class="main-feed"><div class="sect" role="heading" aria-level="2">${esc(p.title)}</div>${feedPanelHtml(ch, p)}</section>`;
  h += `<section class="main-conditions"><div class="sect" role="heading" aria-level="2">Conditions</div>${conditionsHtml(ch)}</section>`;
  // Decision 369 (ENQ49): a session's and a lifetime's uses matter outside a fight, where there's no panel.
  const mainUses = timersShown() ? Engine.limitedUses(ch).filter(r=>r.per==="session" || r.per==="ever") : [];
  if (mainUses.length) h += `<section class="main-uses" data-encsec="uses"><h3 class="sect" tabindex="-1">Limited uses</h3>${usesRowsHtml(mainUses)}</section>`;

  // Two-column command console: combat on the left, stats on the right.
  // W45: combat comes first at every width, so a phone reaches the weapon
  // before Stats, and Tab and a screen reader meet them in the order shown.
  h += `<div class="main-grid">`;

  // ── left: what gets rolled in a fight (W13) ──
  // The weapons you carry come first, with their magazines (W16), then the
  // armor that answers, then the combat skills you've trained or have something on (Decision 284). The
  // skill table was long, and it was pushing the lines a player actually rolls below the fold.
  h += `<section class="main-combat"><div class="sect" role="heading" aria-level="2">Combat${painChip(pain)}</div>`;
  if (pain.level) h += `<p class="step-note" style="margin-bottom:10px">${termsHtml(pain.label)} — all checks take ${signed(pain.skillPenalty)}; totals below include it.</p>`;
  h += movementLineHtml(ch);   // Decision 226
  h += conditionTotalsNote(ch, true);
  // Weapons: a catalog piece is computed (Decision 100); a custom one is
  // computed from its picks (Decision 247) and reads the rest as typed.
  // A form the archetype shifts into (Decision 195) is switched here, and only
  // here, whatever its options do (Decision 282); while it's on, its natural
  // weapons lead the weapons.
  for (const p of Engine.archPanels(ch).filter(x=>x.type==="toggle"))
    h += `<div class="main-form"><div class="sect" role="heading" aria-level="2">${esc(p.title)}</div>${togglePanelHtml(ch, p)}</div>`;
  const lines = (ch.weapons||[]).map((e,i)=>Engine.weaponLine(ch,i)).filter(Boolean);
  const natural = naturalGroupHtml(ch) + archetypeWeaponRowsHtml(ch) + chromeWeaponRowsHtml(ch);
  if (lines.length || natural){
    h += `<div class="sect" role="heading" aria-level="2">Weapons</div>
      <table class="ref wpn"><thead><tr><th>Weapon</th><th>Attack</th><th>Dmg</th><th>RoF</th><th>Cap.</th></tr></thead><tbody>` + natural +
      lines.map(l=>{
        if (l.custom){ const w=ch.weapons[l.index];
          return `<tr><td>${esc(w.name)||"—"}${w.features?`<div class="lo-sub">${esc(w.features)}</div>`:""}${condLinesHtml(l)}</td>
            <td class="num">${attackWithKicker(l)}${l.acc?`<div class="lo-sub">+${l.acc} ACC Single</div>`:""}${bonusLinesHtml(l, "acc")}</td>
            <td class="num">${l.damage!=null?l.damage:esc(l.damageFormula||"—")}${bonusLinesHtml(l, "damage")}</td>
            <td class="num">${esc(l.rof||"—")}</td><td class="num lo-rounds">${roundsHtml(l, w.capacity)}${w.ammo?` (${esc(w.ammo)})`:""}</td></tr>`; }
        return `<tr><td>${esc(l.name)}${(l.tags||[]).length+(l.features||[]).length?`<div class="tags">${tagChipsHtml([...(l.tags||[]), ...(l.features||[])])}</div>`:""}${condLinesHtml(l)}</td>
          <td class="num">${attackWithKicker(l)}${l.acc?`<div class="lo-sub">+${l.acc} ACC Single</div>`:""}${bonusLinesHtml(l, "acc")}${aimedHtml(l)}</td>
          <td class="num">${l.damage!=null?l.damage:esc(l.damageFormula||"—")}${bonusLinesHtml(l, "damage")}</td>
          <td class="num">${esc(l.rof||"—")}</td><td class="num lo-rounds">${roundsHtml(l, l.capacity)}</td></tr>`;
      }).join("") + `</tbody></table>` + attackNotesHtml(ch);
  }
  const worn = Engine.armorState(ch).worn, natMain = naturalArmorText(ch);
  if (worn || natMain) h += `<div class="sect" role="heading" aria-level="2">Armor</div>`;
  if (worn) h += `<div class="lo-armor worn${armorDownCls(worn)}"><div class="lo-armor-head"><b>${esc(worn.name)}</b></div>
    <div class="lo-armor-stats"><span class="hitarmor">${armorStatLine(worn)}</span></div><div class="lo-armor-int">${intBar(worn)}</div>${armorDownNote(worn, "p")}</div>`;
  if (natMain) h += `<p class="hitarmor">${esc(natMain)}</p>`;
  if (lines.length || natural || worn || natMain) h += `<div class="sect" role="heading" aria-level="2">Combat skills</div>`;
  h += skillTableHtml(ch, "combat", "Combat Skill", {includeUntrained:true}) || `<p class="step-note">No combat skills defined.</p>`;
  h += `</section>`;
  // ── right: stats, clustered into the four spheres ──
  h += `<section class="main-stats"><div class="sect" role="heading" aria-level="2">Stats</div>${groupedStatBlockHtml(ch)}</section>`;
  h += `</div>`;   // /main-grid

  // Identity — reference, kept at the bottom and collapsible
  if (id.age!=null || id.build || id.hair || id.eyes || id.skin || id.history){
    h += `<details class="group" style="margin-top:8px"><summary>Identity &amp; History</summary>
      <div class="review-block" style="margin-top:8px"><div class="kv">
      ${id.age!=null?`<span class="k">Age</span><span class="v">${id.age}</span>`:""}
      ${id.build?`<span class="k">Build</span><span class="v">${esc(id.build)}</span>`:""}
      ${(id.hair||id.eyes||id.skin)?`<span class="k">Hair / Eyes / Skin</span><span class="v">${[id.hair,id.eyes,id.skin].map(x=>esc(x)||"—").join(" / ")}</span>`:""}
      ${id.history?`<span class="k">History</span><span class="v" style="font-family:var(--body)">${esc(id.history)}</span>`:""}
    </div></div></details>`;
  }
  return h;
}

// ── Sheet: SKILLS (the full ledger) ──────────────────────────────────
function renderShSkills(){
  const ch=S.ch, pain=Engine.painState(ch);
  S.openSkills = S.openSkills || new Set();
  // Q5 (PT8): the filter is first, sticky under the header, and hides rows in place (applySkillFilter), never a redraw.
  let h = skillFindHtml(ch) + sheetHeader("Skills", termsHtml(copy("introSkills")));
  if (pain.level) h += `<p class="step-note">${termsHtml(pain.label)} — all skill checks take ${signed(pain.skillPenalty)}; the totals below already include it.${painChip(pain)}</p>`;
  h += conditionTotalsNote(ch, false) + waitingLinesHtml(ch, "skills") + checkNotesHtml(ch);
  // Decision 156: every skill, trained or not, in its category (Main folds the plain untrained ones; this tab never does), so every
  // character's list reads the same. Two columns from 1000px: the categories
  // in order, the first column taking them until it holds half the skills.
  const cats = [["combat","Combat"],["utility","Utility"],["general","General"]]
    .map(([cid,cname])=>({ cname, lines: D.skills.filter(s=>s.category===cid).map(s=>Engine.skillLine(ch,s.id)) }))
    .filter(c=>c.lines.length);
  const half = cats.reduce((n,c)=>n+c.lines.length, 0) / 2, cols = [[], []];
  let left = 0;
  for (const c of cats){ const i = left < half ? 0 : 1; cols[i].push(c); if (!i) left += c.lines.length; }
  const colHtml = col => col.length ? `<table class="ref skill-table">${skillColgroup()}
      <thead><tr><th>Skill</th><th>Rank</th><th>Check</th><th>Breakdown</th></tr></thead><tbody>` +
    col.map(c=>`<tr class="cat-row"><td colspan="4">${esc(c.cname)}</td></tr>` + c.lines.map(l=>skillRowPair(ch,l)).join("")).join("") +
    `</tbody></table>` : "";
  h += cats.length ? `<div class="skill-cols">${cols.map(c=>`<div class="skill-col">${colHtml(c)}</div>`).join("")}</div>`
                   : `<p class="step-note">No skills defined.</p>`;
  h += checkRulesHtml();
  return h;
}

// Q5 (PT8): "Find a skill". The text is view state (S.skillQ), kept for the character it was typed on and never stored.
const skillQOf = ch => (S.skillQ && ch && S.skillQ.id===(ch.meta&&ch.meta.id||"") ? S.skillQ.q : "");
function skillFindHtml(ch){
  return `<nav class="jumpbar sticky skill-filter" aria-label="Find a skill"><input type="search" data-skillfind value="${esc(skillQOf(ch))}" placeholder="Find a skill" aria-label="Find a skill" autocomplete="off"><span class="jump-count" data-skillcount aria-live="polite"></span></nav><p class="step-note skill-none" data-skillnone role="status" hidden></p>`;
}
// Hide the rows that don't match, in place: the rows Engine.skillFinds names (Decision 399).
// A hidden row takes its description row with it; a category with nothing shown hides its heading. Returns the count.
function applySkillFilter(root, q){
  const k=String(q||"").trim().toLowerCase();
  const rows=[...root.querySelectorAll("tr.skill-line")].map(tr=>({ tr, id:(tr.querySelector("[data-skillname]")||{dataset:{}}).dataset.skillname }));
  const found=new Set(Engine.skillFinds(k));
  let shown=0;
  for (const r of rows){
    const hit = !k || found.has(r.id);
    r.tr.hidden=!hit; if (hit) shown++;
    const desc=r.tr.nextElementSibling;
    if (desc && desc.classList.contains("skill-desc")) desc.hidden = !hit || !(S.openSkills && S.openSkills.has(r.id));
  }
  root.querySelectorAll("tr.cat-row").forEach(c=>{
    let any=false;
    for (let n=c.nextElementSibling; n && !n.classList.contains("cat-row"); n=n.nextElementSibling) if (n.classList.contains("skill-line") && !n.hidden) any=true;
    c.hidden=!any;
  });
  root.querySelectorAll(".skill-col").forEach(c=>{ c.classList.toggle("none-shown", !!k && !c.querySelector("tr.skill-line:not([hidden])")); });   // the column keeps its place, so the other one doesn't reflow as you type
  const none=root.querySelector("[data-skillnone]"), cnt=root.querySelector("[data-skillcount]");
  if (none){ none.hidden = !(k && !shown); none.textContent = none.hidden ? "" : `No skill matches “${String(q).trim()}”.`; }
  if (cnt) cnt.textContent = k ? `${shown} of ${rows.length}` : "";
  return { shown, total:rows.length };
}
function bindSkillFind(main){
  const f=main.querySelector("[data-skillfind]"); if (!f) return;
  const ch = S.screen==="table" ? readOnlyChar : S.ch;
  const id = ch && ch.meta && ch.meta.id || "";
  const run=()=>applySkillFilter(main, f.value);
  f.oninput=()=>{ S.skillQ={ id, q:f.value }; run(); };
  f.onkeydown=e=>{ if (e.key==="Escape" && f.value){ e.preventDefault(); f.value=""; S.skillQ={ id, q:"" }; run(); } };
  run();
}

// How a check works (Decision 139): the roll, the target numbers, the 10
// that explodes and the 1 that botches, from skillCheckRules, collapsed.
function checkRulesHtml(){
  const R = D.skillCheckRules||{}, df = R.difficulties||{};
  const rows = [["Trained", R.trained], ["Untrained", R.untrained], ["A 10", R.explosion], ["A 1", R.botch]].filter(r=>r[1]);
  const tns = Object.entries(df).map(([k,v])=>`<span class="chip">${esc(k)} ${esc(v)}</span>`).join(" ");
  if (!rows.length && !tns) return "";
  return `<details class="group"><summary>How a check works</summary><div class="ref-body">
    <table class="ref"><tbody>${rows.map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
    ${tns?`<p>Target numbers: ${tns}</p>`:""}</div></details>`;
}

// ── Sheet: CHARACTER (the archetype, then Advantages and Disadvantages) ──
// One page for who the character is and what they can do (Decisions 158, 282):
// the archetype's own traits, powers and vulnerabilities side by side, then
// what its panels let you do (Disciplines, the Grimoire, Focused Skills, a
// Tweak), then the Advantages and Disadvantages bought for it, then the
// archetype's reference panels.
// A jump bar reaches each section the page drew.
const TRAITS_OPEN_KEY = "shadows.ui.traitsOpen";
function traitsOpen(){ try{ return localStorage.getItem(TRAITS_OPEN_KEY)==="open"; }catch(e){ return false; } }
function renderShCharacter(){
  const ch=S.ch, a=Engine.archetype(ch), secs=sectionList("chr");
  let h = "";

  if (a){
    const badge = showsStatus(a)?` <span class="chip ${a.status==="tbd"?"pain":"gold"}">${esc(statusLabel(a.status))}</span>`:"";
    // What the archetype is, from the data or the player's own words (Decision 153).
    const content = Engine.archetypeContent(ch), cls = content.classification;
    const specLabel = Engine.archetypeLine(ch);
    // The top band: what the archetype is beside its core mechanic, side by
    // side wherever the page has room for both (Decision 168).
    let who = secs.sect("Archetype", `${esc(content.name+(specLabel?" · "+specLabel:""))}`);
    // A write-in's description is the player's text, so it's escaped like the rest.
    if (content.description||a.gameplayStyle) who += `<p class="step-note">${esc(content.description||a.gameplayStyle)}</p>`;
    // Decision 342: a locked character with no Origin is asked once, on their own sheet. A seat's copy is never asked.
    const askOrigin = ch.creation.locked && S.screen!=="table" && Engine.originOptions(ch) && !Engine.originChosen(ch);
    if (askOrigin) who += originAskHtml(ch, a);
    if (cls) who += `<p class="step-note arch-class"><b>${esc(cls.name)}</b>${cls.text?`: ${esc(cls.text)}`:""}${content.writeIn?` <span class="chip">${esc(statusLabel(a.status))}</span>`:""}</p>`;

    // Lineage (AQ4 2): the archetype's lore, collapsed.
    if (a.lore) who += `<details class="group lineage"><summary>Lineage</summary><div class="ref-body"><p class="flavor">${esc(a.lore)}</p></div></details>`;

    const top = [who];
    if (a.coreMechanic && (a.coreMechanic.name || a.coreMechanic.description)){
      let core = secs.sect(a.coreMechanic.name||"Core Mechanic", `${esc(a.coreMechanic.name||"Core Mechanic")}${badge}`);
      if (a.coreMechanic.description) core += `<p class="step-note">${esc(a.coreMechanic.description)}</p>`;
      top.push(core);
    }
    h += `<div class="arch-top">${top.map(x=>`<div class="arch-top-part">${x}</div>`).join("")}</div>`;

    // Each part starts a row of its own, its cards in one grid every part shares
    // (Decision 246). A part with exactly one card marks it `solo`, which spans
    // two columns where the grid has them: the renderer knows the count, so a
    // note beside the card can't unmark it the way `:only-child` would. Powers
    // are the data's, then the character's own (`uses`, `effect`), which a
    // `powers` panel edits here.
    const parts = [];
    const cardsOf = cards => (cards.length===1 ? [cards[0].replace('class="pick', 'class="pick solo')] : cards).join("");
    const traits = content.traits.filter(t=>t.name);
    const specIds = Engine.specializationIds(ch);
    const powers = content.powers.filter(p=>p.name);
    const vulns = content.vulnerabilities.filter(v=>v.name);
    if (traits.length) parts.push(secs.sect("Baseline Traits") + cardsOf(traits.map(tr=>
      `<div class="pick"><div class="head"><h2>${esc(tr.name)}</h2></div>
        <div class="desc">${esc(tr.description||"")}${tr.benefit?"\n"+esc(tr.benefit):""}</div></div>`)));
    // An archetype's own powers carry a cost and what a rank adds (Decision
    // 196); its Base Powers are shown beside them, and a locked sheet that
    // still has some to place points at Admin, where they go (Decision 215).
    const allow = Engine.powerAllowance(ch), bps = Engine.basePowerState(ch);
    const toPlace = bps && bps.left > 0 && specIds.length ? `<p class="step-note">${bps.left} Base Power${bps.left>1?"s":""} to place, on Admin.</p>` : "";
    const allowHtml = allow && powers.some(p=>!p.custom) ? `<p class="step-note">${[allow.basePowers!=null&&`Base Powers ${allow.basePowers}`, allow.maxStartingRank!=null&&`Max Starting Rank ${allow.maxStartingRank}`].filter(Boolean).join(" · ")}</p>${toPlace}` : "";
    const opening = Engine.specializationOpening(ch);
    const runnable = new Map(Engine.runnablePowers(ch).map(r=>[r.id, r]));
    const panels = Engine.archPanels(ch), powersPanel = panels.find(x=>x.type==="powers");
    // Decision 282: where the archetype declares a `powers` panel, it is the Powers section (the cards, Improve, Add power).
    if (powersPanel) parts.push(secs.sect(powersPanel.title||"Powers") + `<div class="arch-wide">${powersPanelHtml(ch)}</div>` + (content.powersText ? `<p class="step-note">${esc(content.powersText)}</p>` : ""));
    else if (powers.length) parts.push(secs.sect("Powers") + allowHtml + cardsOf(powers.map(p=>
      p.custom && !content.writeIn ? powerCardHtml(p, []) :
      `<div class="pick" ${p.gainsSpecialization?`data-powercard="${esc(p.id)}" tabindex="-1"`:""}><div class="head"><h2>${esc(p.name)}</h2>
        ${p.origin&&!specIds.includes(p.origin)?`<span class="chip">${esc(specNameOf(ch, p.origin))}</span>`:""}
        ${p.rank!=null?`<span class="cost">rank ${p.rank}</span>`:""}${p.cost&&!p.custom?`<span class="cost">${esc(p.cost)}</span>`:""}${p.drain?`<span class="cost">drain ${esc(p.drain)}</span>`:""}${p.uses?`<span class="cost">uses ${esc(p.uses)}</span>`:""}</div>
        ${p.flagged?flagHtml(p):""}
        <div class="desc">${esc(p.description||p.effect||"")}${p.perRank?"\nPer rank: "+esc(p.perRank):""}${p.notes?"\n— "+esc(p.notes):""}${[p.damage&&"Damage "+p.damage,p.range&&"Range "+p.range,p.duration&&"Duration "+p.duration].filter(Boolean).map(x=>"\n"+esc(x)).join("")}</div>${runCardHtml(runnable.get(p.id))}${surgeHtml(ch, p.id)}${p.gainsSpecialization?openingHtml(opening):""}</div>`))
      + (content.powersText ? `<p class="step-note">${esc(content.powersText)}</p>` : ""));
    if (vulns.length) parts.push(secs.sect("Vulnerabilities") + cardsOf(vulns.map(v=>
      `<div class="pick"><div class="head"><h2>${esc(v.name)}</h2></div>
        <div class="desc">${esc(v.description||"")}</div></div>`)));

    // Decision 342: the chosen Origin, above the Aberrations.
    const og = Engine.originChosen(ch);
    if (og){
      const oLabel = (a.origin && a.origin.label) || "Origin";
      parts.push(secs.sect(oLabel, `<span data-origin-head>${esc(oLabel)}</span>`)
        + cardsOf([`<div class="pick selected origin-pick"><div class="head"><h2>${esc(og.name)}${og.epithet?` <small>${esc(og.epithet)}</small>`:""}</h2>
        ${og.missing?`<span class="cost">${esc(copy("orphanChip"))}</span>`:""}</div>
        ${og.motto?`<p class="flavor origin-motto">“${esc(og.motto)}”</p>`:""}${originBodyHtml(og)}</div>`]));
    }

    // Specialization — chosen options. A2 closed here: this read only
    // `aberrations`, so a Professional's subtype or a Werewolf's Origin showed
    // "none chosen" while the header above it displayed the very same pick.
    const chosen = Engine.specializationChosen(ch);
    if (a.specialization && a.specialization.options){
      const label = a.specialization.label||"Specialization";
      parts.push(secs.sect(label, `${esc(label)}${chosen.length?"":" <span class='chip'>none chosen</span>"}`)
        + cardsOf(chosen.map(o=>`<div class="pick selected"><div class="head"><h2>${esc(o.name)}</h2>
        ${o.missing?`<span class="cost">${esc(copy("orphanChip"))}</span>`:""}</div>
        <div class="desc">${esc(o.description||"")}${o.benefit?"\n— "+esc(o.benefit):""}${optionFeaturesText(o)}</div>${optionPowersHtml(o)}${starterRunHtml(ch, o)}${chosenChoicesHtml(ch, o)}</div>`)));
    }

    // Permanent Aberrations a Cascade left (Decision 110), read-only here; the
    // Trackers tab records and removes them.
    const abPerm = Engine.aberrationState(ch).permanent;
    if (abPerm.length){
      parts.push(secs.sect("Permanent Aberrations") + cardsOf(abPerm.map(x=>`<div class="pick selected"><div class="head"><h2>${esc(x.name)}</h2>
        ${x.category?`<span class="cost">${esc(x.category)}</span>`:""}</div>
        <div class="desc">${x.def?(x.def.as?`As ${esc(x.def.as)}. `:"")+esc(x.def.description)+spTail((Engine.spAmounts(ch, x.def)||{}).description):esc(copyFill("orphanNote", { kind:"Aberration" }))}${x.note?"\n— "+esc(x.note):""}</div></div>`)));
    }

    // Disciplines (computed ranks: scaling base + CP-bought), read-only. Where
    // the archetype declares a `rankedList` panel its table, with the
    // descriptions, is the one Disciplines section (Decision 282).
    const dr = (Engine.disciplineRanks && Engine.disciplineRanks(ch)) || [];
    const rankedPanel = panels.find(x=>x.type==="rankedList");
    if (rankedPanel){
      parts.push(secs.sect(rankedPanel.title) + `<div class="arch-wide">` + (dr.length
        ? `<table class="ref"><tbody>` + dr.map(d=>
          `<tr><td>${esc(d.name)}</td><td class="num">rank ${d.rank}</td>
           <td class="disc-desc">${esc(d.description||"")}</td></tr>`).join("") + `</tbody></table>
          ${sheetLine("ranksOnProgression")}`
        : `<p class="step-note">Nothing here yet.</p>`) + `</div>`);
    } else if (dr.length){
      parts.push(secs.sect("Disciplines") + `<table class="ref"><thead><tr><th>Discipline</th><th>Rank</th></tr></thead><tbody>` +
        dr.map(d=>`<tr><td>${esc(d.name||d.id)}</td><td class="num">${d.rank}</td></tr>`).join("") +
        `</tbody></table>`);
    }
    // What else the archetype's panels let you do (Decisions 134, 282): the
    // Grimoire, Focused Skills and a Tweak. Nothing here knows which
    // archetype declared them.
    for (const p of panels){
      if (p.type==="grimoire") parts.push(secs.sect(p.title) + `<div class="arch-wide">${grimoireHtml(ch, p)}</div>`);
      if (p.type==="focusedSkills"){
        const f = Engine.focusedSkillSpec(ch), fp = Engine.focusedPicks(ch);
        const names = Engine.focusedSkillIds(ch).map(id=>(Engine.skillById(id)||{name:id}).name);
        const per = D.ip.skillIncreaseCost.focusedPerRank;
        let fh = "";
        if (f && f.source.flagged) fh += flagHtml(f.source);
        if (names.length) fh += `<p class="step-note">${names.map(esc).join(" · ")} — advance at ${per}× current rank.</p>`;
        if (f && f.all) fh += `<p class="step-note">Every skill advances at ${per}× current rank up to rank ${esc(f.all.throughRank)}.</p>`;
        if (!names.length && !(f && f.all)) fh += `<p class="step-note">None.</p>`;
        // The picker is at the top of the tab (Decision 238), not here.
        fh += focusedOwedLines(fp, true).map(l=>`<p class="step-note">${esc(l)}</p>`).join("");
        parts.push(secs.sect(p.title) + fh);
      }
      if (p.type==="specializationText"){
        const entries = Engine.specializationChosen(ch).map(o=>o[p.field]).filter(x=>x && typeof x==="object");
        parts.push(secs.sect(p.title) + (entries.length ? cardsOf(entries.map(t=>`<div class="pick"><div class="head"><h2>${esc(t.name||"")}</h2></div>
          <div class="desc">${esc(t.description||"")}${(t.benefits||[]).length?"\n• "+t.benefits.map(esc).join("\n• "):""}</div></div>`))
          : `<p class="step-note">No ${esc(p.title||"entry")} on record.</p>`));
      }
    }
    if (parts.length) h += `<div class="arch-flow">${parts.map(x=>`<section class="arch-part">${x}</section>`).join("")}</div>`;
  } else {
    h += `<p class="step-note">No archetype selected.</p>`;
  }

  // Advantages and Disadvantages: two columns from 1000px, like Skills, and
  // inside each the cards sit as many across as fit, on the same 20px gap as
  // the parts above so the lines match (Decisions 168, 246). Each
  // is a card that opens on a tap; Expand all opens every one, and the
  // choice is remembered in this browser for the next visit.
  const open = traitsOpen();
  const traitCard = (name, costHtml, desc, selHtml, tagsHtml) =>
    `<details class="pick trait"${open?" open":""}><summary><span class="th">${esc(name)}</span>${costHtml}${tagsHtml||""}</summary>
      <div class="desc">${esc(desc||"No description on file.")}</div>${selHtml||""}</details>`;
  // What the player actually chose, resolved to names. Without this the sheet
  // states "Favored Skill ×2" and never says which skills.
  const selHtml = (kind, id) => Engine.picksFor(ch, kind, id).map(st=>{
    const vals = st.pick.type==="text" ? (st.chosen ? [st.chosen] : [])
      : st.chosen.filter(Boolean).map(v=>(st.options.find(o=>o.id===v)||{name:v}).name);
    return vals.length ? `<div class="desc"><b>${esc(st.pick.label||"Chosen")}:</b> ${esc(vals.join(", "))}</div>` : "";
  }).join("");
  const advs = ch.advantages.map(x=>{ const d2=Engine.advById(x.id);
    const name=(d2?d2.name:x.id)+(x.rank>1?" ×"+x.rank:"");
    const cost=x.source==="natural" ? '<span class="cost grant">natural</span>'
      : (d2?`<span class="cost">${d2.cost*(x.rank||1)} CP</span>`:"");
    return traitCard(name, cost, d2?d2.description:"", selHtml("advantage",x.id), effectsHtml(ch,"advantage",x.id)); }).join("");
  const diss = ch.disadvantages.map(x=>{ const d2=Engine.disById(x.id);
    const name=(d2?d2.name:x.id)+(x.rank>1?" ×"+x.rank:"");
    const cost=d2?`<span class="cost grant">+${d2.pointsGranted*(x.rank||1)} CP</span>`:"";
    return traitCard(name, cost, d2?d2.description:"", selHtml("disadvantage",x.id), effectsHtml(ch,"disadvantage",x.id)); }).join("");
  const any = ch.advantages.length + ch.disadvantages.length;
  h += `<div class="trait-cols">
    <div class="trait-col">${secs.sect("Advantages")}${advs ? `<div class="trait-grid">${advs}</div>` : `<p class="step-note">No advantages.</p>`}</div>
    <div class="trait-col">${secs.sect("Disadvantages")}${diss ? `<div class="trait-grid">${diss}</div>` : `<p class="step-note">No disadvantages.</p>`}</div></div>`;

  // Reference panels (Decision 110): rules text straight from the data.
  if (a) for (const p of Engine.archPanels(ch).filter(x=>x.type==="reference")) h += referencePanelHtml(ch, p, secs.sect);

  // One span a sentence, its button inline, so a full stop never parts from its button.
  const links = sheetLine("carryOnLoadout", null, { inline:true }) + sheetLine("poolsOnTrackers", null, { inline:true });
  if (links) h += `<div class="tab-links">${links}</div>`;

  const toggle = any ? `<button class="jump jump-end" data-traits-all aria-pressed="${open}">${open?"Collapse all":"Expand all"}</button>` : "";
  return sheetHeader("Character")
    + jumpBarHtml(secs.list, { sticky:true, extra:toggle, row:true }) + h;
}

// ── Reference panels (magic plan M9, Decision 110) ───────────────────
// A `reference` panel names the data sections it shows (`shows`); each
// section has one renderer here, keyed by the data's own name, so an
// archetype picks its reference in data and nothing is special-cased on it.
// A name with no renderer is skipped rather than guessed at.
const rangeLabel = r => r.max==null ? `${r.min}+` : r.min===r.max ? `${r.min}` : `${r.min}–${r.max}`;
// E6: a column table scrolls inside its own frame, so a six-column table never pushes the page sideways (GM mode's Reference does the same).
// Prose tables (a label and a sentence) are not framed: they wrap to the column and never need a frame's sideways scroll (E7).
const refFrame = (label, table) => `<div class="ref-frame" role="region" tabindex="0" aria-label="${esc(label)}">${table}</div>`;
const REFERENCE_SECTIONS = {
  spellcraftRules: (R, ch) => {
    // The character's own Mastery price when they have a Grimoire (Decision 342), else the data's default.
    const mastery = (ch && Engine.grimoire(ch).masteryText) || String((R.mastery||{}).text||"").replace("{n}", (R.mastery||{}).ipPerTH);
    const o = R.outcomes||{}, names = { overflow:"Overflow", manifest:"Manifest", fizzle:"Fizzle", rupture:"Rupture", cascade:"Cascade" };
    return [{ title:"The Spellcraft roll", html:
      `<p>${esc(R.rollNote||"")}</p>
      <table class="ref"><tbody>${Object.keys(names).filter(k=>o[k]).map(k=>`<tr><td><b>${names[k]}</b></td><td>${esc(o[k])}</td></tr>`).join("")}</tbody></table>
      ${[R.exhaustion, (R.spellPower||{}).text, (R.spellAttack||{}).text, mastery, R.castingRequiresVoice].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join("")}` }, spellcraftWorkings(R)];
  },
  domains: list => ({ title:"Domains and Glyphs", html:
    refFrame("Domains and Glyphs", `<table class="ref"><thead><tr><th>Domain</th><th>Glyphs</th><th></th></tr></thead><tbody>${list.map(d=>
      `<tr><td><b>${esc(d.name)}</b></td><td>${esc((d.glyphs||[]).join(", "))}</td><td>${esc(d.description||"")}</td></tr>`).join("")}</tbody></table>`) }),
  // Enchantment and Alchemy (AQ4 4): the Threshold and time for each tier,
  // what extra time buys, and what each material holds.
  enchantmentMaterialCategories: mats => {
    const T = D.enchantmentTimeTable||[], X = D.enchantmentExtendedTime||{};
    const discs = [...new Set(T.flatMap(r=>Object.keys(r.th||{})))];
    const discName = id => { for (const a of D.archetypes){ const d=(((a.coreMechanic||{}).disciplines||{}).list||[]).find(x=>x.id===id); if (d) return d.name; } return id; };
    const timed = discs.filter(k=>T.some(r=>(r.minTime||{})[k]));
    const tier = id => ((D.spellTiers||[]).find(t=>t.id===id)||{ name:id }).name;
    const cap = Object.entries(X.reductionCapByRank||{}).map(([r,n])=>`rank ${r}: ${n}`).join(" · ");
    return { title:"Enchantment and Alchemy", html:
      `${refFrame("Enchantment and Alchemy", `<table class="ref"><thead><tr><th>Tier</th>${discs.map(k=>`<th>${esc(discName(k))} TH</th>`).join("")}${timed.map(k=>`<th>${esc(discName(k))} time</th>`).join("")}</tr></thead><tbody>${
        T.map(r=>`<tr><td><b>${esc(tier(r.tier))}</b></td>${discs.map(k=>`<td class="num">${esc((r.th||{})[k]??"—")}</td>`).join("")}${
          timed.map(k=>`<td>${esc((r.minTime||{})[k]||"—")}</td>`).join("")}</tr>`).join("")}</tbody></table>`)}
      ${X.note?`<p>${esc(X.note)}${cap?` Most TH off, by rank: ${esc(cap)}.`:""}</p>`:""}
      <div class="subsect">Materials</div>${refFrame("Materials", `<table class="ref"><thead><tr><th>Material</th><th>Charges</th><th>Used up</th><th>On a Rupture</th><th>Recharging</th></tr></thead><tbody>${
        mats.map(m=>`<tr><td><b>${esc(m.name)}</b><div class="sub">${esc((m.examples||[]).join(", "))}</div></td><td class="num">${esc(m.charges)}</td>
          <td>${esc(m.onUse||m.onDepletion||"")}</td><td>${esc(m.onRupture||"")}</td><td>${esc(m.recharging||"")}</td></tr>`).join("")}</tbody></table>`)}` };
  },
  spellTiers: T => ({ title:"Spell tiers", html:
    refFrame("Spell tiers", `<table class="ref"><thead><tr><th>Tier</th><th>TN</th><th>TH</th><th></th></tr></thead><tbody>${T.map(t=>
      `<tr><td><b>${esc(t.name)}</b></td><td class="num">${t.tn}</td><td class="num">${t.th}</td><td>${esc(t.description||"")}</td></tr>`).join("")}</tbody></table>`) }),
  cascadeTable: (T, ch) => ({ title:"The Cascade Table", html:
    `<p>${esc(T.rollNote||"")}</p><table class="ref"><tbody>${(T.rows||[]).map(r=>
      `<tr><td class="num">${rangeLabel(r)}</td><td><b>${esc(r.name)}</b></td><td>${spText((Engine.spAmounts(ch, r)||{}).effect, r.effect||"")}</td></tr>`).join("")}</tbody></table>` }),
  aberrationTable: A => {
    const cat = id => ((D.aberrationCategories||[]).find(c=>c.id===id)||{name:id}).name;
    return { title:"The Aberration Table", html:
      `<p>${esc(A.die||"")}. ${esc(A.note||"")}</p>${refFrame("The Aberration Table", `<table class="ref"><thead><tr><th>Roll</th><th>Temporary</th><th>Permanent</th></tr></thead><tbody>${(A.rows||[]).map(r=>
        `<tr><td class="num">${rangeLabel(r)}</td><td>${esc(cat(r.temporary))}</td><td>${esc(cat(r.permanent))}</td></tr>`).join("")}</tbody></table>`)}` };
  },
  aberrations: (list, ch) => {
    const R = D.aberrationRules||{}, power = Engine.spellPower(ch);
    return { title:"Aberrations", html:
      `${R.intro?`<p>${esc(R.intro)}</p>`:""}${(D.aberrationCategories||[]).map(c=>`<div class="subsect">${esc(c.name)}</div><table class="ref"><tbody>${
        list.filter(a=>a.category===c.id).map(a=>`<tr><td><b>${esc(a.name)}</b></td><td>${a.as?`<i>As ${esc(a.as)}.</i> `:""}${esc(a.description)}${spTail((Engine.spAmounts(ch, a, power)||{}).description)}</td></tr>`).join("")}</tbody></table>`).join("")}
      ${R.permanent?`<p>${esc(R.permanent)}</p>`:""}` };
  },
};
// The Spellcraft sub-rules (AQ4 6): charging, holding a spell, the Sovereign
// Soul, how a spell is learned, and teaching one.
function spellcraftWorkings(R){
  const c = R.charging||{}, ss = R.sovereignSoul||{}, pr = R.progression||{}, te = R.teaching||{}, floorTN = ((R.floors||{}).tn||{}).min;
  const row = (k, v) => v ? `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>` : "";
  const charge = c.maxTurns ? `${c.standardAction?"A Standard Action each turn":"Each turn"} takes ${c.tnReductionPerTurn} off the spell's TN, for up to ${c.maxTurns} turns${floorTN!=null?`, never below TN ${floorTN}`:""}.` : "";
  return { title:"Charging, holding and learning", html:
    `<table class="ref"><tbody>${row("Charging", [charge, c.breakCheck].filter(Boolean).join(" "))}${row("Concentration", (R.concentration||{}).text)}</tbody></table>
    ${ss.note?`<div class="subsect">The Sovereign Soul</div><p>${esc(ss.note)}</p><table class="ref"><tbody>${
      row("Willing and conscious", ss.willingConscious)}${row("Unconscious ally", ss.unconsciousAlly)}${row("Unwilling", ss.unwilling)}</tbody></table>`:""}
    <div class="subsect">Improvised, Known, Mastered</div><table class="ref"><tbody>${row("Improvised", pr.improvised)}${row("Known", pr.known)}${row("Mastered", pr.mastered)}</tbody></table>
    <div class="subsect">Teaching</div><table class="ref"><tbody>${row("Taught", te.taught)}${row("Copied cold", te.copiedCold)}</tbody></table>` };
}

// `sect`, when given, is a page's sectionList heading, so its jump bar lists the panel.
function referencePanelHtml(ch, p, sect){
  // A section may draw more than one heading from its block (the Spellcraft rules do).
  const parts = (p.shows||[]).filter(k=>REFERENCE_SECTIONS[k] && D[k]).flatMap(k=>REFERENCE_SECTIONS[k](D[k], ch));
  if (!parts.length) return "";
  return `${sect?sect(p.title||"Reference"):`<div class="sect" role="heading" aria-level="2">${esc(p.title||"Reference")}</div>`}<div class="reference" data-reference="${esc(p.id)}">` +
    parts.map(x=>`<details class="group"><summary>${esc(x.title)}</summary><div class="ref-body">${x.html}</div></details>`).join("") + `</div>`;
}

// ── Sheet: trackers ──────────────────────────────────────────────────
// ── Cascade (Decisions 106, 115) ─────────────────────────────────────
// The GM runs the Cascade (Scott, 2026-09-24): the player rolls 1d10 + the
// Rupture's degree and says the total, and the GM says what it left. So the
// panel gives the instruction and opens the Aberration picker for whatever
// the GM names. The tables stay in the Magic reference for anyone to read.
function cascadePanelHtml(ch, degree, from){
  // From the cast panel (Decision 340) the degree is known, so the instruction names it; Trackers' panel says it generally.
  // `from` says where the degree came from: "spent" is the TOL a Cosmic Intervention cost (Decision 343), else a Rupture's.
  const add = Number.isInteger(degree) && degree>0 ? `add ${degree} (${from==="spent" ? "the TOL you spent" : "your Rupture"})` : "add your Rupture's degree";
  return `<div class="hitpanel" data-cascadepanel><h3>Cascade</h3>
    <p>The Aether broke through. Roll a d10, ${add}, and tell your GM the total. What it left behind is their call.</p>
    <div class="hitrow"><button class="btn primary sm" data-abpickopen="cascade">Record what your GM tells you</button></div>
    <p class="hitnote">Backlash, a Cosmetic Mutation and Burned Out aren't Aberrations. Your GM runs those, and anything that lasts goes in your Notes.</p></div>`;
}

// ── Aberrations the character has (Decision 110) ─────────────────────
// Chips from Engine.aberrationState(): permanent ones get Remove (a quest or
// ritual is the GM's call), temporary ones Clear ("8 hours" is the table's
// clock, not ours). Adding one, by hand or from a Cascade, is the picker
// modal below (Decision 115).
function aberrationsHtml(ch){
  const st = Engine.aberrationState(ch), R = D.aberrationRules||{};
  const chip = a => `<span class="cond-chip${a.def&&a.def.category==="bad"?" bad":""}" title="${esc(a.def?a.def.description:"")}">
      <span class="cond-chip-body"><b>${esc(a.name)}</b>${a.category?` <small>${esc(a.category)}</small>`:""}${a.missing?` <small>${esc(copy("orphanChip"))}</small>`:""}</span>
      <button class="x" data-abrm="${a.index}" aria-label="${a.permanence==="permanent"?"Remove":"Clear"} ${esc(a.name)}" title="${a.permanence==="permanent"?"Remove (a quest or ritual undid it)":"Clear (it wore off)"}">✕</button></span>`;
  const card = a => `<div class="pick cond-card"><div class="head"><h2>${esc(a.name)}</h2>
      ${a.category?`<span class="cost">${esc(a.category)}</span>`:""}
      <div class="controls"><button class="btn sm" data-abrm="${a.index}">${a.permanence==="permanent"?"Remove":"Clear"}</button></div></div>
      <div class="desc">${a.def?(a.def.as?`<i>As ${esc(a.def.as)}.</i> `:"")+esc(a.def.description)+spTail((Engine.spAmounts(ch, a.def)||{}).description):esc(copyFill("orphanNote", { kind:"Aberration" }))}</div>
      <input type="text" class="cond-note" data-abnote="${a.index}" value="${esc(a.note)}" placeholder="note: which Cascade, what it looks like on you" aria-label="${esc(a.name)} note"></div>`;
  let h = `<div class="sect" role="heading" aria-level="2">Aberrations</div>`;
  if (!st.active.length) h += `<p class="step-note cond-none">No Aberrations. ${esc(R.noStacking||"")}</p>`;
  if (st.permanent.length) h += `<div class="subsect">Permanent</div>${st.permanent.map(card).join("")}<p class="step-note">${esc(R.permanent||"")}</p>`;
  if (st.temporary.length) h += `<div class="subsect">Temporary</div><div class="cond-chips">${st.temporary.map(chip).join("")}</div>`;
  if (st.adjust.TOL) h += `<p class="step-note">${esc(R.adjustNote||"")}</p>`;
  h += `<button class="btn sm" data-abpickopen="add">+ Add an Aberration</button>`;
  return h;
}

// ── A Minor that asks what it gives (Decision 217) ───────────────────
// One modal for Skilled, Honed, Redeemed, Talented and Steadied, driven by the
// Minor's `choice` and the engine's options. Take is one commit(): the Minor
// and what it did undo together.
function minorChoiceBodyHtml(ch, st){
  const v = Engine.minorChoice(ch, st.id);
  if (!v.ok) return "";
  const q = String(st.q||"").trim().toLowerCase();
  // The picked Advantage's asks get a row of their own, as the IP buy's do.
  const field = o => (o.picks||[]).length && st.picks.includes(o.id) ? `<tr class="ip-extra"><td colspan="3">${o.picks.map(a=>ipPickHtml(ch, o.id, a, st.asks)).join("")}</td></tr>` : "";
  const rows = o => `<tr class="${o.off?"off":"pickrow"}"><td><b>${esc(o.name)}</b>${o.sub?`<div class="sub">${esc(o.sub)}</div>`:""}${v.type==="advantageRank"?effectsHtml(ch, "advantage", o.id):v.type==="disadvantageRank"?effectsHtml(ch, "disadvantage", o.id):""}${o.off?`<div class="why">${esc(o.off)}</div>`:""}</td>
    <td class="num" data-k="Gets">${esc(o.move||"")}</td>
    <td><button class="btn sm ${st.picks.includes(o.id)?"go":""}" data-mcpick="${esc(o.id)}" aria-pressed="${st.picks.includes(o.id)}" ${o.off?"disabled":""}>${st.picks.includes(o.id)?"Picked":"Pick"}</button></td></tr>${field(o)}`;
  const table = list => `<table class="ref spell-results raise-results"><tbody>${list.map(rows).join("")}</tbody></table>`;
  if (v.type==="restore")
    return `<div class="raise-row">${v.options.map(o=>`<button class="btn ${st.picks.includes(o.id)?"go":""}" data-mcpick="${esc(o.id)}" aria-pressed="${st.picks.includes(o.id)}" ${o.off?"disabled":""} title="${esc(o.off)}">${esc(o.name)}</button>`).join("")}</div>
      ${v.options.filter(o=>o.off).map(o=>`<p class="step-note">${esc(o.name)}: ${esc(o.off)}</p>`).join("")}`;
  if (v.type==="advantageRank"){
    const hit = o => !q || o.name.toLowerCase().includes(q) || st.picks.includes(o.id);   // the picked row, and its field, stay
    const raise = v.options.filter(o=>o.group==="raise" && hit(o)), fresh = v.options.filter(o=>o.group==="new" && hit(o));
    return (raise.length ? `<div class="sect" role="heading" aria-level="3">Raise one you hold</div>${table(raise)}` : "")
      + (fresh.length ? `<div class="sect" role="heading" aria-level="3">Take a new one</div>${table(fresh)}` : "")
      + (!raise.length && !fresh.length ? `<p class="step-note">No Advantage matches that.</p>` : "");
  }
  if (v.type==="skillRanks"){
    const list = v.options.filter(o=>!q || o.name.toLowerCase().includes(q));
    const have = list.filter(o=>o.trained), fresh = list.filter(o=>!o.trained);
    return (have.length ? `<div class="sect" role="heading" aria-level="3">Your skills</div>${table(have)}` : "")
      + (fresh.length ? `<div class="sect" role="heading" aria-level="3">Learn a new skill</div>${table(fresh)}` : "")
      + (!list.length ? `<p class="step-note">No skill matches that.</p>` : "");
  }
  return table(v.options);
}
function minorChoiceFootHtml(ch, st){
  const v = Engine.minorChoice(ch, st.id), nm = (D.milestones.minorShared.find(m=>m.id===st.id)||{name:st.id}).name;
  const left = v.ok ? v.count - st.picks.length : 0;
  // What the picked Advantage still needs, in the engine's own words ("Choose a skill.").
  const o = v.ok && left<=0 ? v.options.find(x=>x.id===st.picks[0]) : null;
  const short = o && o.picks && !ipPicksReady(o.id, o.picks, st.asks) ? Engine.takeMinorChoice(clone(ch), st.id, minorPickOf(v, st)).why : "";
  return `<span class="modal-note">${left>0 ? (v.count>1 ? `Pick ${left} more.` : "Pick one.") : short ? esc(short) : "Ready."}</span>
    <button class="btn" data-modalclose>Cancel</button>
    <button class="btn primary" data-mctake="1" ${left>0||short?"disabled":""}>Take ${esc(nm)}</button>`;
}
// The pick in the engine's shape: an id, the ids for two Skills, or { id, picks } when the Advantage asks.
function minorPickOf(v, st){
  if (v.count>1) return st.picks.slice();
  const id = st.picks[0], o = v.options.find(x=>x.id===id);
  return o && (o.picks||[]).length ? { id, picks: ipPicksFor(id, o.picks, st.asks) } : id;
}
function openMinorChoice(id){
  const ch = S.ch, m = ch && D.milestones.minorShared.find(x=>x.id===id); if (!m) return;
  S.minorPick = { id, picks:[], q:"", asks:{} };
  const v = Engine.minorChoice(ch, id), searchable = v.ok && (v.type==="skillRanks" || v.type==="advantageRank");
  openModal({ title: m.name,
    html: `<div class="spell-pick raise-pick"><div class="pick-head">${searchable?`<div class="hitrow"><input type="search" data-mcq placeholder="Search" aria-label="Search"></div>`:""}
      <p class="pick-status">${esc(m.benefit)}</p></div><div data-mcresults>${minorChoiceBodyHtml(ch, S.minorPick)}</div></div>`,
    foot: minorChoiceFootHtml(ch, S.minorPick), returnTo: `[data-takeminor="${id}"]`, onClose: ()=>{ S.minorPick=null; },
    bind: (body, foot) => {
      const results = body.querySelector("[data-mcresults]");
      const refresh = () => { if (!S.minorPick) return;
        keepPlace(results, ()=>{ results.innerHTML = minorChoiceBodyHtml(S.ch, S.minorPick); }, ["#modal-title"]);
        foot.innerHTML = minorChoiceFootHtml(S.ch, S.minorPick); bindFoot(); };
      const bindFoot = () => foot.querySelectorAll("[data-modalclose]").forEach(b=>b.onclick=closeModal);
      const take = () => {
        const st = S.minorPick; if (!st) return;
        const pick = minorPickOf(Engine.minorChoice(S.ch, id), st);
        const pre = Engine.takeMinorChoice(clone(S.ch), id, pick);          // validate without mutating
        if (!pre.ok){ notice(pre.why); return; }
        commit("milestone", `Take Minor: ${m.name} (${pre.label})`, ()=>{ Engine.takeMinorChoice(S.ch, id, pick); });
        closeModal();
      };
      foot.onclick = e => { const b = e.target.closest("[data-mctake]"); if (b && !b.disabled) take(); };
      bindFoot();
      const q = body.querySelector("[data-mcq]");
      if (q) q.oninput = e => { S.minorPick.q = e.target.value; refresh(); };
      // A select redraws, so Take turns on; typed text redraws only the foot, so the caret stays.
      results.onchange = e => {
        const el = e.target.closest("select[data-ippick]");
        if (el && S.minorPick){ keepIpPick(S.minorPick.asks, el); refresh(); }
      };
      results.oninput = e => {
        const el = e.target.closest("input[data-ippick]");
        if (el && S.minorPick){ keepIpPick(S.minorPick.asks, el); foot.innerHTML = minorChoiceFootHtml(S.ch, S.minorPick); bindFoot(); }
      };
      results.onclick = e => {
        if (e.target.closest("select, input, .ip-extra")) return;   // a press on the field never unpicks the row
        let b = e.target.closest("button");
        if (!b){ const tr = e.target.closest("tr"); b = tr && tr.querySelector("button"); }
        const st = S.minorPick;
        if (!st || !b || b.disabled || !b.dataset.mcpick) return;
        const pid = b.dataset.mcpick, at = st.picks.indexOf(pid);
        if (at>=0) st.picks.splice(at, 1);
        else if (v.count>1 && st.picks.length>=v.count){ notice(`You've picked ${v.count}. Unpick one first.`); return; }
        else if (v.count>1) st.picks.push(pid);
        else st.picks = [pid];
        refresh();
      };
    } });
}

// ── A Major that asks which power (Decision 223) ────────────────────────
// Splice's chooser: the other Bloodlines as groups, each power with its cost and
// effect. Take is one commit(): the Major and its pick undo together.
function majorChoiceBodyHtml(ch, st){
  const v = Engine.majorChoice(ch, st.id);
  if (!v.ok) return "";
  const rows = o => `<tr class="${o.off?"off":"pickrow"}"><td><b>${esc(o.name)}</b>${o.cost?`<div class="sub">${esc(o.cost)}</div>`:""}${o.effect?`<div class="sub">${esc(o.effect)}</div>`:""}${o.off?`<div class="why">${esc(o.off)}</div>`:""}</td>
    <td><button class="btn sm ${st.power===o.id?"go":""}" data-mmpick="${esc(o.id)}" aria-pressed="${st.power===o.id}" ${o.off?"disabled":""}>${st.power===o.id?"Picked":"Pick"}</button></td></tr>`;
  return v.groups.map(g=>`<div class="sect" role="heading" aria-level="3">${esc(g.name)}</div><table class="ref spell-results raise-results"><tbody>${g.powers.map(rows).join("")}</tbody></table>`).join("");
}
function majorChoiceFootHtml(ch, st){
  const nm = (Engine.majorById(ch, st.id)||{name:st.id}).name;
  return `<span class="modal-note">${st.power?"Ready.":"Pick one."}</span>
    <button class="btn" data-modalclose>Cancel</button>
    <button class="btn primary" data-mmtake="1" ${st.power?"":"disabled"}>Take ${esc(nm)}</button>`;
}
function openMajorChoice(id){
  const ch = S.ch, m = ch && Engine.majorById(ch, id); if (!m) return;
  S.majorPick = { id, power:null };
  openModal({ title: m.name,
    html: `<div class="spell-pick raise-pick"><div class="pick-head"><p class="pick-status">${esc(m.benefit)}</p></div><div data-mmresults>${majorChoiceBodyHtml(ch, S.majorPick)}</div></div>`,
    foot: majorChoiceFootHtml(ch, S.majorPick), returnTo: `[data-takemajor="${id}"]`, onClose: ()=>{ S.majorPick=null; },
    bind: (body, foot) => {
      const results = body.querySelector("[data-mmresults]");
      const refresh = () => { if (!S.majorPick) return;
        keepPlace(results, ()=>{ results.innerHTML = majorChoiceBodyHtml(S.ch, S.majorPick); }, ["#modal-title"]);
        foot.innerHTML = majorChoiceFootHtml(S.ch, S.majorPick); bindFoot(); };
      const bindFoot = () => foot.querySelectorAll("[data-modalclose]").forEach(b=>b.onclick=closeModal);
      const take = () => {
        const st = S.majorPick; if (!st || !st.power) return;
        const pick = { power: st.power };
        const pre = Engine.takeMajorChoice(clone(S.ch), id, pick);          // validate without mutating
        if (!pre.ok){ notice(pre.why); return; }
        commit("milestone", `Take Major: ${m.name} (${pre.power.name})`, ()=>{ Engine.takeMajorChoice(S.ch, id, pick); });
        closeModal();
        const taken = document.querySelector(`[data-majorcard="${id}"]`); if (taken) taken.focus();      // the Take button is spent; the card is the place to be
      };
      foot.onclick = e => { const b = e.target.closest("[data-mmtake]"); if (b && !b.disabled) take(); };
      bindFoot();
      results.onclick = e => {
        let b = e.target.closest("button");
        if (!b){ const tr = e.target.closest("tr"); b = tr && tr.querySelector("button"); }
        if (!S.majorPick || !b || b.disabled || !b.dataset.mmpick) return;
        S.majorPick.power = S.majorPick.power===b.dataset.mmpick ? null : b.dataset.mmpick;
        refresh();
      };
    } });
}
// The name of one power of the archetype, or the id if the data has dropped it.
function powerNameOf(ch, id){
  const a = Engine.archetype(ch), p = a && (a.powers||[]).find(x=>x && x.id===id);
  return p && typeof p.name==="string" ? p.name : String(id);
}
function specNameOf(ch, id){
  const a = Engine.archetype(ch), o = a && a.specialization && (a.specialization.options||[]).find(x=>x && x.id===id);
  return o && typeof o.name==="string" ? o.name : String(id);
}
// ── A power that opens another specialization (Decision 223) ───────────
// What the power's card shows: what's open, the button while one still can be,
// or what bars it. Nothing to press shows no button.
function openingHtml(op){
  const label = (op.label||"specialization").toLowerCase();
  let h = "";
  if (op.gained.length) h += `<p class="step-note">Opened: ${op.gained.map(g=>esc(g.name)).join(", ")}</p>`;
  if (op.canOpen) h += `<div class="controls"><button class="btn sm" data-gainspec="1">Gained a ${esc(label)}</button></div>`;
  else if (op.barredBy && !op.gained.length) h += `<p class="step-note">${esc(op.barredBy)} bars it.</p>`;
  return h;
}
function openGainSpecialization(){
  const ch = S.ch, op = ch && Engine.specializationOpening(ch); if (!op || !op.canOpen) return;
  S.specPick = { id:null };
  const label = (op.label||"specialization").toLowerCase();
  const body = () => `<p class="pick-status">${esc((op.power||{}).text||"")}</p><table class="ref spell-results raise-results"><tbody>${op.options.map(o=>
    `<tr class="pickrow"><td><b>${esc(o.name)}</b></td><td><button class="btn sm ${S.specPick.id===o.id?"go":""}" data-gspick="${esc(o.id)}" aria-pressed="${S.specPick.id===o.id}">${S.specPick.id===o.id?"Picked":"Pick"}</button></td></tr>`).join("")}</tbody></table>`;
  const foot = () => `<span class="modal-note">${S.specPick.id?"Ready.":"Pick one."}</span><button class="btn" data-modalclose>Cancel</button>
    <button class="btn primary" data-gsopen="1" ${S.specPick.id?"":"disabled"}>Open</button>`;
  openModal({ title: `Gained a ${label}`, html: `<div class="spell-pick raise-pick"><div data-gsresults>${body()}</div></div>`, foot: foot(),
    returnTo: `[data-powercard="${(op.power||{}).id}"]`, onClose: ()=>{ S.specPick=null; },
    bind: (bodyEl, footEl) => {
      const results = bodyEl.querySelector("[data-gsresults]");
      const refresh = () => { if (!S.specPick) return; keepPlace(results, ()=>{ results.innerHTML = body(); }, ["#modal-title"]); footEl.innerHTML = foot(); bindFoot(); };
      const bindFoot = () => footEl.querySelectorAll("[data-modalclose]").forEach(b=>b.onclick=closeModal);
      footEl.onclick = e => {
        const b = e.target.closest("[data-gsopen]"); if (!b || b.disabled || !S.specPick || !S.specPick.id) return;
        const id = S.specPick.id, pre = Engine.gainSpecialization(clone(S.ch), id);     // validate without mutating
        if (!pre.ok){ notice(pre.why); return; }
        commit("archetype", `Gained a ${label}: ${pre.name}`, ()=>{ Engine.gainSpecialization(S.ch, id); });
        closeModal();
      };
      bindFoot();
      results.onclick = e => {
        const b = e.target.closest("button"); if (!b || !b.dataset.gspick || !S.specPick) return;
        S.specPick.id = S.specPick.id===b.dataset.gspick ? null : b.dataset.gspick; refresh();
      };
    } });
}

// ── The Aberration picker (Decision 115) ─────────────────────────────
// Every Aberration as a card with its whole text, so a player can read what
// they might have caught before the GM says which. The same modal for a
// Cascade and for adding one by hand; one you have is dimmed and says so.
// S.abPick keeps the toggle and the search across the redraws.
const abPermNote = p => (D.aberrationRules||{})[p==="permanent" ? "permanent" : "temporary"] || "";
function aberrationPickerHtml(ch){
  const st = S.abPick;
  return `<div class="ab-pick"><div class="pick-head">
      <div class="hitrow"><div class="form-toggle">${["temporary","permanent"].map(p=>
        `<button class="${st.permanence===p?"on":""}" data-abperm="${p}" aria-pressed="${st.permanence===p}">${p==="permanent"?"Permanent":"Temporary"}</button>`).join("")}</div>
      <input type="search" data-abq value="${esc(st.q)}" placeholder="Search name or text" aria-label="Search Aberrations"></div>
      <p class="pick-status" data-abstatus>${esc(abPermNote(st.permanence))}</p></div>
    <div data-abresults>${aberrationResultsHtml(ch)}</div></div>`;
}
function aberrationResultsHtml(ch){
  const st = S.abPick, q = st.q.trim().toLowerCase();
  const held = new Set(Engine.aberrationState(ch).active.map(a=>a.id)), power = Engine.spellPower(ch);
  const hit = a => !q || [a.name, a.as, a.description].some(s=>s && s.toLowerCase().includes(q));
  const html = (D.aberrationCategories||[]).map(c=>{
    const list = (D.aberrations||[]).filter(a=>a.category===c.id && hit(a));
    return list.length ? `<div class="subsect">${esc(c.name)}</div><div class="ab-cards">${list.map(a=>
      `<button class="ab-card${c.id==="bad"?" bad":""}" data-abpick="${esc(a.id)}" ${held.has(a.id)?"disabled":""}>
        <b>${esc(a.name)}</b>${held.has(a.id)?`<span class="why">You have it</span>`:""}
        <span class="desc">${a.as?`<i>As ${esc(a.as)}.</i> `:""}${esc(a.description)}${spTail((Engine.spAmounts(ch, a, power)||{}).description)}</span></button>`).join("")}</div>` : "";
  }).join("");
  return html || `<p class="step-note">Nothing matches.</p>`;
}

// ── Take a hit (combat plan Session 3, Decision 99) ──────────────────
// The panel is a guided path onto the same inputs the damage buttons edit
// (plan P7): the engine resolves the hit, the player answers the checks it
// asks for, and Apply is one commit(), so the whole hit undoes in one step.
// S.hit holds the form while it's open; nothing is saved until Apply.
// Decision 266: a sustained power that runs is a Start/Stop on its card. `r` is Engine.runnablePowers' row, or
// undefined for a power that doesn't run. Whether it runs is the engine's (runningPowers); this only draws it.
// Ken, 2026-11-05: a refused Start says why on the page, not only in its title (touch, keyboard).
const runWhyHtml = r => !r.running && !r.can.ok ? `<span class="sub" data-runwhy>${esc(r.can.short)}</span>` : "";
// Decision 367: a power that counts itself down says so, switched on.
const runLeft = r => r.rounds && timersShown() ? ` · ${roundsText(r.rounds)} left` : "";
function runCardHtml(r){
  if (!r) return "";
  const btn = r.running
    ? `<button type="button" class="btn sm" data-runtoggle="${esc(r.id)}|stop" aria-label="Stop ${esc(r.name)}">Stop</button>`
    : `<button type="button" class="btn sm" data-runtoggle="${esc(r.id)}|start" aria-label="Start ${esc(r.name)}"${r.can.ok ? "" : ` disabled title="${esc(r.can.why)}"`}>Start</button>`;
  return `<div class="run-row">${r.running ? `<span class="sub" data-runline>${esc(runWords(r, "Running") + runLeft(r))}</span>` : ""}${btn}${runWhyHtml(r)}</div>`;
}
// Decision 268: a power that heals on a press (Vitality Surge). A picker for how many HL, and a button that says what it spends.
// The engine refuses (Engine.surgePower); a disabled button only shows its reason on the page, as Start does.
const surgeLabel = (s, n) => `Surge: heal ${n} HL for ${n*s.sfrPerHl} SFR`;
function surgeHtml(ch, id){
  const s = Engine.surgeable(ch).find(x=>x.id===id);
  if (!s) return "";
  const pick = Math.min(s.maxHl, s.payHl), picker = pick>0 ? `<select class="sm" data-surgehl="${esc(s.id)}" aria-label="HL to heal with ${esc(s.name)}">${Array.from({ length:pick }, (_, i)=>`<option value="${i+1}">${i+1} HL</option>`).join("")}</select>` : "";
  return `<div class="run-row" data-surge="${esc(s.id)}">${picker}<button type="button" class="btn sm" data-surgego="${esc(s.id)}" data-surgeper="${s.sfrPerHl}"${s.can.ok ? "" : ` disabled title="${esc(s.can.why)}"`}>${esc(surgeLabel(s, 1))}</button>${s.can.ok ? "" : `<span class="sub" data-runwhy>${esc(s.can.short)}</span>`}</div>`;
}
// What a running power says it is doing (Decision 267): "a round" is only for a power that pays each round; one that paid
// once at Start just runs, and Null Field says how much it can still soak. `lead` is "Running" on a card or the power's name;
// `alone` is what a started power with nothing to count says ("Running" on a card, "Red Mist · running" in the popover).
function runWords(r, lead, alone = lead){
  const left = r.left!=null ? r.left : r.absorbLeft;
  if (r.each==="round") return `${lead} · ${r.sfr} SFR a round`;
  return left!=null ? `${lead} · ${left} left` : alone;
}
// A starter-power row that runs (Adaptive Skeleton) is not a card of its own: its Start sits under the starter table.
function starterRunHtml(ch, o){
  const rows = o && o.starterPower && Array.isArray(o.starterPower.rows) ? o.starterPower.rows.filter(r=>r && typeof r.id==="string" && r.run) : [];
  if (!rows.length) return "";
  const runnable = new Map(Engine.runnablePowers(ch).map(r=>[r.id, r]));
  return rows.map(row=>{ const r = runnable.get(row.id);
    return r ? `<div class="run-card" data-starterrun="${esc(r.id)}"><span class="sub">${esc(r.name)}</span>${runCardHtml(r)}</div>` : ""; }).join("");
}
// SM2 (PT39, Decision 390): a check's own words, with "Essence Check" as a word to tap, then what to roll. `roll` is the
// data's { stat, tn, th, pain }; one the engine can't read, or with no TN or TH, leaves the words standing alone.
function essenceWordsHtml(text){
  const word="Essence Check", i=typeof text==="string" ? text.indexOf(word) : -1;
  return i<0 ? esc(text) : esc(text.slice(0, i)) + termButtonHtml("essence-check", word) + esc(text.slice(i+word.length));
}
function checkRollHtml(ch, roll){
  const e=Engine.essenceRoll(ch, roll);
  if (!e || e.tn===null || e.th===null) return "";
  const off=[];
  if (e.cap!==null) off.push(`capped at ${e.cap}`);
  if (e.pain.dice) off.push(`−${e.pain.dice} for the Pain you already had`);
  if (e.held.dice) off.push(e.held.names.length===1 ? `−${e.held.dice} for ${e.held.names[0]}` : `−${e.held.dice} for the spells you hold`);
  const why=off.length ? `your ${e.stat} of ${e.value}, ${off.join(", ")}` : `your ${e.stat}`;
  // No dice and nothing held is a stat of 0, which there's nothing to say about.
  if (!e.dice) return e.held.dice ? `<p class="checkroll"><b>No dice left:</b> ${esc(why)}. Let go of a spell, or ask your GM.</p>` : "";
  return `<p class="checkroll"><b>Roll ${e.dice}d10</b> (${esc(why)}). Each ${e.tn} or more is a Hit, and a 10 also rolls one more die. Each 1 cancels a Hit.</p>
    <p class="checkroll"><b>You need ${e.th} Hit${e.th===1?"":"s"}.</b> Traits, chrome and low SAN can change it.</p>`;
}
function newHitForm(){
  return { damage:"", damageType:"ballistic", category:"regular", ap:false, spell:false, melee:false, location:"",
           protRoll:"", shock:"", atZero:"", conds:{}, nat:{}, pw:{}, react:{}, silver:false };
}
const tickedIds = m => Object.keys(m||{}).filter(k=>m[k]);
function hitInput(st){
  return { damage: st.damage, damageType: st.damageType, category: st.category, ap: !!st.ap, spell: !!st.ap && !!st.spell, melee: st.melee===true,
           location: st.location || undefined, protRoll: st.protRoll,
           natural: tickedIds(st.nat), powers: tickedIds(st.pw), react: tickedIds(st.react), silver: st.silver===true };
}
// Decision 267: the boxes a running power opens a hit with ticked (immunity, Null Field). Odin's Aegis costs SFR, so it starts unticked.
function runningHitBoxes(ch){
  const a = Engine.hitAnswers(ch), pw = {};
  a.immune.concat(a.absorb).forEach(x=>{ pw[x.id] = true; });
  return pw;
}
// Condition ids only: the engine puts a body-part Condition where the hit
// landed (after any Headshot Defense redirect), not where it was aimed.
function hitChoices(ch, st, r){
  const on = id => st.conds[id]!==undefined ? st.conds[id] : r.prompts.always.includes(id);
  return { shock: st.shock, atZero: atZeroAnswer(ch, st.atZero), conditions: r.prompts.conditions.filter(on) };
}
function hitLabel(r){
  const kind = r.cat.bypassesArmor || r.cat.recordsWithering ? " "+r.cat.name : "";
  // Decision 267: what a power did goes on the one commit label, so the Undo toast says it.
  const bits = [];
  if (r.immuneBy) bits.push(r.immuneBy);
  if (r.reactBy) bits.push(`${r.reactBy.name} −${r.reactBy.from - r.reactBy.to} (${r.reactBy.sfr} SFR)`);
  if (r.absorbedBy) bits.push(`${r.absorbedBy.name} absorbed ${r.absorbedBy.absorbed}${r.absorbedBy.usedUp ? ", used up" : ""}`);
  return `Hit: ${r.damage} ${r.type.name}${kind} → ` +
    (r.bypassesArmor ? `${r.levelsLost} Health Level${r.levelsLost===1?"":"s"} removed` : `${r.through} through`) + (bits.length ? `, ${bits.join(", ")}` : "");
}
// SM5 (Decision 397): how the hit's check went, on the end of its line. "" when the hit asked for none.
function hitCheckWords(r, choices){
  const how = v => v==="pass" ? "passed" : "failed";
  if (r.prompts.shock && choices.shock) return `Shock Check ${how(choices.shock)}`;
  if (r.prompts.atZero && choices.atZero) return `check at zero ${how(choices.atZero)}`;
  return "";
}
// What still stands between the form and Apply, in words. It gates Apply; the foot shows resolveHit's reason, and a check
// that waits is the foot's own button (SM2).
function hitPending(st, r){
  if (!r.ok) return r.why;
  if (r.prompts.shock && !st.shock) return "Mark the Shock Check as passed or failed first.";
  if (r.prompts.atZero && !st.atZero) return "Mark the check at zero as passed or failed first.";
  return "";
}
// The check nobody has answered, "" when none waits (a hit to zero skips the Shock Check, so never both).
const hitCheckDue = (st, r) => !r.ok ? "" : r.prompts.shock && !st.shock ? "shock" : r.prompts.atZero && !st.atZero ? "atZero" : "";
const HIT_CUES = { shock:"Shock Check", atZero:"Check at zero" };
// SM2: what the foot says, in this order: what the form still needs, an immune hit, what Apply leaves (Q4, PT7: read from
// the character after the hit, a copy; nothing is written here), or that nothing changes.
function hitResultHtml(ch, st, r){
  if (!r.ok) return `<span class="hitwhy">${esc(r.why)}</span>`;
  if (r.immuneBy) return `<span>${esc(r.immuneBy)}: no damage.</span>`;
  const o=hitOutcome(ch, hitInput(st), hitChoices(ch, st, r));
  if (o && o.changed) return `<span class="hitafter" data-hitafter><b>After this hit:</b> ${esc(hitOutcomeWords(o, true))}</span>`;
  return `<span>Nothing gets through.</span>`;
}
// W6: Take a hit is a modal (openModal). The body leads with where the character stands, HP and the Health Level track, then
// the form, the check it raises, the Conditions and how the armor answered. The foot says what the hit leaves beside Apply,
// which stays off until nothing's pending (SM2, Decision 389).
function hitModalParts(ch){
  const st=S.hit, r=Engine.resolveHit(ch, hitInput(st)), pain=Engine.painState(ch), hp=Engine.health(ch);
  const pending=hitPending(st, r), due=hitCheckDue(st, r), result=hitResultHtml(ch, st, r);
  const body=(st.kept ? `<p class="hitkept" data-hitkept>${esc(copy("hitKept"))} <button class="btn" data-hitreset="1">${esc(copy("hitStartOver"))}</button></p>` : "") + `<div class="hit-now"><span class="big ${pain.down?"bad":"hp"}${hpTone(pain, Engine.hlState(ch))}">${pain.hpLeft} / ${hp.total} HP</span>
      <span class="sub">${esc(pain.label)}</span></div>${hlTrackHtml(ch)}` + hitPanelHtml(ch, r);
  const foot=`<div class="hitfoot-res" role="status" data-hitres>${result}</div>
    <button class="btn hit-cue" data-hitcue="1"${due?"":" hidden"}>${esc(HIT_CUES[due]||HIT_CUES.shock)}</button>
    <button class="btn" data-hitcancel="1">Cancel</button>
    <button class="btn primary" data-hitapply="1" ${pending?"disabled":""}>Apply hit</button>`;
  return { body, foot, result, due, pending };
}
// Decision 224 (Q19): the sheet asks; whether the spell holds is the GM's call, and Let go is the player's press.
function concentrationCheckHtml(c){
  const names = c.spells.map(s=>s.name), you = names.length===1 ? names[0] : names.slice(0, -1).join(", ")+" and "+names[names.length-1];
  return `<div class="hitcheck" data-concentration><b>Concentration</b><p>You're holding ${esc(you)}. ${esc(c.text)}</p>
    <div class="hitrow">${c.spells.map(s=>`<span class="hitarmor">${esc(s.name)}</span>${letGoBtn(s)}`).join("")}</div></div>`;
}
function hitPanelHtml(ch, r){
  const st=S.hit, as=Engine.armorState(ch);
  const opt=(v,l,sel)=>`<option value="${esc(v)}" ${sel?"selected":""}>${esc(l)}</option>`;
  // How the chosen category resolves is data (Decision 99): one that
  // bypasses armor asks for Durability instead of a PROT roll, and has no AP.
  const cat=Engine.damageCategoryById(st.category)||{}, bypass=!!cat.bypassesArmor;
  const locName=id=>((Engine.locationById(id)||{}).name||"").toLowerCase();
  const field=(label, inner)=>`<label class="field"><span>${label}</span>${inner}</label>`;
  // Text with a numeric keypad, not type=number: the modal redraws as you
  // type, and only a text field can have its caret put back at the end.
  const num=(k, label)=>field(label, `<input type="text" inputmode="numeric" pattern="[0-9]*" data-hit="${k}" value="${esc(st[k])}">`);
  // SM2: the answers are buttons, as on the GM's form; pressing the lit one again clears it.
  const answers=(k, label, extra)=>`<span class="form-toggle hit-ans" role="group" aria-label="${esc(label)}">${[["pass","Passed"],["fail","Failed"],...(extra?[[extra.value, extra.label]]:[])].map(([v, text])=>
    `<button type="button" data-hitans="${k}|${esc(v)}" class="${st[k]===v?"on":""}" aria-pressed="${st[k]===v}">${esc(text)}</button>`).join("")}</span>`;

  const hasNat=(n=>n.base>0 || n.conditional.length>0)(Engine.naturalArmor(ch, []));   // "From a spell" needs some Natural Armor to pierce
  let h=`<div data-hitpanel>
    <div class="hitrow">
      ${num("damage","Damage")}
      ${field("Type",`<select data-hit="damageType">${D.damageTypes.map(t=>opt(t.id,t.name,t.id===st.damageType)).join("")}</select>`)}
      ${field("Kind",`<select data-hit="category">${D.damageCategories.map(c=>opt(c.id,c.name,c.id===st.category)).join("")}</select>`)}
      ${field("Where",`<select data-hit="location">${opt("","Center mass",!st.location)}${D.bodyLocations.map(l=>opt(l.id,l.name,l.id===st.location)).join("")}</select>`)}
      ${bypass?"":`<label class="check"><input type="checkbox" data-hit="ap" ${st.ap?"checked":""}> Armor-piercing</label>`}
      ${!bypass && st.ap && hasNat?`<label class="check"><input type="checkbox" data-hit="spell" ${st.spell?"checked":""}> From a spell</label>`:""}
      ${!bypass && Engine.hitAsks(ch).melee?`<label class="check"><input type="checkbox" data-hit="melee" ${st.melee?"checked":""}> ${esc(copy("hitMelee"))}</label>`:""}
      ${cat.recordsWithering && Engine.hitAsks(ch).silver?`<label class="check"><input type="checkbox" data-hit="silver" ${st.silver?"checked":""}> From silver</label>`:""}
    </div>
    <p class="hitnote">${esc(cat.text||"")}</p>`;

  // Armor: the worn body piece, from Loadout (Decision 100).
  const skin=Engine.naturalArmor(ch, hitInput(st).natural).total>0;
  if (as.worn){
    const w=as.worn;
    h+=`<div class="hitrow"><span class="hitarmor${armorDownCls(w)}">${esc(w.name)} · PROT ${esc(w.prot||"—")} · ${resOffHtml(w, `RES +${w.res}`)} · Durability ${w.integrity}/${w.integrityMax}${w.scrapped?" · scrap":w.compromised?" · Compromised":""}</span>
      ${!bypass && !(r.ok && r.immuneBy) && (!r.ok || r.covered) ? num("protRoll","PROT roll") : ""}</div>`;
  } else {
    h+=`<div class="hitrow"><span class="hitnote">No body armor worn${skin?"":", so nothing answers the hit"}. Armor goes on under Loadout.</span></div>`;
  }
  as.problems.forEach(p=>{ h+=`<p class="hitnote">${esc(p)}</p>`; });
  // Natural Armor (Decision 104): what's always on, and a tick for each
  // source that's only on some of the time (Iron Shirt, a waning moon).
  const nat=Engine.naturalArmor(ch, hitInput(st).natural);
  if (nat.base>0 || nat.conditional.length)
    h+=`<div class="hitrow"><span class="hitarmor">Natural Armor ${nat.total}</span>${nat.conditional.map(c=>
      `<label class="check"><input type="checkbox" data-hitnat="${esc(c.id)}" ${c.active?"checked":""}> ${esc(c.name)} (${
        c.amount?`+${c.amount}`:`answers ${esc(c.resAgainst.map(titleCase).join(", "))}`}, ${esc(c.while)})</label>`).join("")}</div>`;

  // Decision 267: the powers that answer a hit. Immunity and Null Field start ticked; Odin's Aegis costs SFR and doesn't.
  // The reason an unavailable one is off is on the page, not only in a title.
  const ans=Engine.hitAnswers(ch), magical=(Engine.damageTypeById(st.damageType)||{}).magical===true;
  if (ans.immune.length || ans.absorb.length || ans.react.length){
    const box=(attr, id, on, label, off)=>`<label class="check"><input type="checkbox" ${attr}="${esc(id)}" ${on?"checked":""} ${off?"disabled":""}> ${esc(label)}</label>`;
    h+=`<div class="hitrow" data-hitpowers>` +
      ans.immune.map(x=>box("data-hitpow", x.id, st.pw[x.id], `${x.name}: immune to Physical`)).join("") +
      ans.absorb.map(x=>box("data-hitpow", x.id, st.pw[x.id], `${x.name}: absorbs up to ${x.left} Elemental, Spirit or Aether`)).join("") +
      ans.react.map(x=>{ const why = x.magical && !magical ? "Elemental, Spirit or Aether only" : x.can.ok ? "" : x.can.short;
        return `<span class="hit-react">${box("data-hitreact", x.id, st.react[x.id], `${x.name}: −${x.minus} for ${x.sfr} SFR`, !!why)}${why?`<span class="sub" data-hitreactwhy>${esc(why)}</span>`:""}</span>`; }).join("") + `</div>`;
  }

  // An immune hit raises nothing, and the foot says so.
  if (r.ok && !r.immuneBy){
    // SM2 (Decision 389): the check this hit raises comes first, then what it can cause, then how the armor answered.
    const P=r.prompts;
    if (P.shock) h+=`<div class="hitcheck"><b>Shock Check</b> · ${essenceWordsHtml(P.shock.check)}${checkRollHtml(ch, D.damageRules.shock.roll)}<p>${esc(P.shock.text)}</p>${answers("shock", "Shock Check")}</div>`;
    if (P.atZero) h+=`<div class="hitcheck bad"><b>At zero</b> · ${essenceWordsHtml(P.atZero.check)}${checkRollHtml(ch, D.damageRules.atZero.roll)}<p>${esc(P.atZero.text)}${
      esc(freePassLine(ch, P))}</p>${answers("atZero", "Check at zero", freePassOption(ch))}</div>`;
    if (P.deathMark) h+=`<div class="hitcheck bad"><b>Dying</b><p>${esc(P.deathMark.text)}</p></div>`;
    if (P.concentration) h+=concentrationCheckHtml(P.concentration);
    if (P.conditions.length){
      const on=id=>st.conds[id]!==undefined ? st.conds[id] : P.always.includes(id);
      h+=`<div class="hitconds"><span>Conditions this hit can cause. Tick what your GM rules:</span>` +
        P.conditions.map(id=>{ const d=Engine.conditionById(id);
          return `<label class="check"><input type="checkbox" data-hitcond="${esc(id)}" ${on(id)?"checked":""}> ${esc(d.name)}${
            d.location?` (${esc(locName(r.location))})`:""}</label>`; }).join("") + `</div>`;
    }
    const lines=[];
    if (r.redirectedBy) lines.push(`${r.redirectedBy.feature} (${r.redirectedBy.by}): the head shot lands as a torso hit.`);
    if (r.armor && !r.covered) lines.push(`${r.armor.name} doesn't cover the ${locName(r.location)}.${skin?"":" Nothing answers the hit."}`);
    if (r.doubled) lines.push(`${copy("hitDoubled")} (${r.doubled.from} → ${r.doubled.to}).`);
    else if (r.headIgnoredBy) lines.push(`${copy("hitThickSkull")}.`);
    if (r.bypassesArmor){
      if (r.covered) lines.push(`Strips ${r.integrityLost} Durability from ${r.armor.name}${r.scrap?". It's scrap now, and can't be repaired":""}.`);
      lines.push(`Removes ${r.levelsLost} Health Level${r.levelsLost===1?"":"s"} outright.`);
    } else if (r.covered){
      if (r.halved) lines.push(`${r.halved.by} halves it: ${r.halved.from} → ${r.halved.to}.`);
      const why={ ap:"Armor-piercing skips RES.", compromised:"The armor is Compromised, so no RES.",
                  type:`RES doesn't answer ${r.type.name} damage.` }[r.resSkipped]||"";
      lines.push(`PROT ${r.prot}${r.res?` + RES ${r.res}`:""} stops ${r.absorbed}. ${why}`.trim());
      if (r.soaked) lines.push(`Nothing gets through${r.integrityLost?`, but the armor loses ${r.integrityLost} Durability`:""}.`);
    }
    const N=r.natural;
    const natLine = !(N.total>0) ? "" : N.absorbed ? `Natural Armor stops ${N.absorbed}.`
      : N.skipped==="massive" ? "Massive damage goes straight past Natural Armor."
      : N.skipped==="ap" ? "Armor-piercing magic goes straight past Natural Armor."
      : N.skipped==="type" ? `Natural Armor doesn't answer ${r.type.name} damage.` : "";
    if (natLine) lines.push(natLine);
    if (r.reactBy) lines.push(`${r.reactBy.name} takes off ${r.reactBy.from - r.reactBy.to}: ${r.reactBy.from} → ${r.reactBy.to}.`);
    if (r.absorbedBy) lines.push(`${r.absorbedBy.name} absorbs ${r.absorbedBy.absorbed}: ${r.absorbedBy.from} → ${r.absorbedBy.to}.${r.absorbedBy.usedUp ? " The field is spent." : ""}`);
    r.taken.forEach(t=>lines.push(`${t.name}: ${t.from} → ${t.to}.`));
    if (r.witherHalved) lines.push(`${r.witherHalved.by} halves it: ${r.witherHalved.from} → ${r.witherHalved.to}.`);
    if (r.silverHalved) lines.push(`${r.silverHalved.by} halves it: ${r.silverHalved.from} → ${r.silverHalved.to}.`);
    if (!r.bypassesArmor && !r.soaked) lines.push(r.through ? `${r.through} gets through.` : "Nothing gets through.");
    if (r.tookDamage) lines.push(`Health Levels lost: ${r.before.lost} → ${r.after.lost}. HP left: ${r.before.hpLeft} → ${r.after.hpLeft}.`);
    h+=`<div class="hitresult">${lines.map(l=>`<p>${esc(l)}</p>`).join("")}</div>`;
    r.notes.forEach(n=>{ h+=noticeHtml(copy("unsettledLabel"), n); });

  }
  return h + `</div>`;
}

// ── Recovery and the Turn Reset (combat plan Session 4, Decision 100) ──
// Same shape as Take a hit: S.act holds one open panel's form, the engine
// says what it would do, and Apply is one commit(). Only one panel is open at
// a time, the hit panel included.
function newActForm(kind){
  return { kind, sources:{}, atZero:"", dyingCheck:"", days:"1", speed:false, hp:"",
           clear:{}, stop:{}, massive:"", difficulty:"medium", roll:"", shCheck:"", shRoll:"", dose:"1", fromGear:null,
           sev:"", srcHere:true, source:"", vr:null, san:"",
           chromeCheck:"", sfOut:"", sfRow:"", sfRounds:"", sfLimb:"", pulse:false,
           keep:{},      // End encounter: what the player unticked Switch off on, as "p:<power id>" and "c:<part rid>"
           took:{}, doses:{}, line:"" };    // and its answers: a dose taken, how many, and a line of the player's own
}
// The System Failure pick the panel's fields make (Decision 352): Held, or the table's row with the limb and the rounds it asks. Null until it's one.
function sysFailPick(st){
  if (st.sfOut==="held") return { held:true };
  if (st.sfOut!=="broke" || !st.sfRow) return null;
  const [location, side] = st.sfLimb ? String(st.sfLimb).split("|") : [undefined, undefined];
  const rounds = st.sfRounds==="" || st.sfRounds==null ? undefined : Number(st.sfRounds);
  return { row:st.sfRow, rounds, location, side:side || null };
}
// The fields both panels share: the target and what it is made of, Held or Broke, and on a break the table's rows with the limb and
// the rounds a row asks for. The sheet doesn't roll (Decision 11): the player reads the d% and picks.
function sysFailFieldsHtml(ch, st, pulse){
  const c = Engine.systemFailureCheck(ch, { pulse });
  if (!c.ok) return `<p class="hitwhy">${esc(c.why)}</p>`;
  const pt = c.parts, held = ch.trackers.conditions;
  const made = [`SAN ${pt.san}`, `+ NSB ${pt.nsb}`, pt.shield ? `+ EMP Shielding ${pt.shield}` : "", pt.pain ? `− Pain ${pt.pain}` : "", pt.cap ? `, capped at ${pt.cap}` : ""].filter(Boolean).join(" ").replace(" ,", ",");
  const range = r => `${String(r.min).padStart(2, "0")}–${r.max}`;
  const radio = (name, key, value, on, label) => `<label class="check sanbreak-opt"><input type="radio" name="${name}" data-act="${key}" value="${esc(value)}" ${on ? "checked" : ""}><span>${label}</span></label>`;
  let h = `<div class="sysfail-fields" data-sysfail><p class="hitresult"><span class="big" data-sfto>System Failure: roll d% — ${c.target}% or under holds</span></p>
    <p class="hitnote" data-sfparts>${esc(made)}</p>
    <div class="sanbreak-choices" role="radiogroup" aria-label="System Failure result">${radio("sf-out", "sfOut", "held", st.sfOut==="held", "<b>Held</b>")}${radio("sf-out", "sfOut", "broke", st.sfOut==="broke", "<b>Broke</b>")}</div>`;
  if (st.sfOut==="broke"){
    h += `<div class="sanbreak-choices" role="radiogroup" aria-label="Broke" data-sfrows><span class="sanbreak-head">Broke</span>${c.rows.map(r=>radio("sf-row", "sfRow", r.id, st.sfRow===r.id, `<b>${range(r)} ${esc(r.name)}</b>: ${esc(r.effect)}`)).join("")}</div>`;
    const row = c.rows.find(r=>r.id===st.sfRow);
    if (row && row.needsLimb) h += `<div class="hitrow"><label class="field"><span>Which limb</span><select data-act="sfLimb">${actOpt("", "Choose a limb", !st.sfLimb)}${c.limbs.map(l=>actOpt(`${l.location}|${l.side}`, l.name, st.sfLimb===`${l.location}|${l.side}`)).join("")}</select></label></div>`;
    if (row && row.dieRounds) h += `<div class="hitrow"><label class="field"><span>Rounds you rolled</span><input type="number" min="1" max="4" data-act="sfRounds" value="${esc(st.sfRounds)}"></label></div>`;
    const cid = row && (D.cyberwareRules.systemFailure.rows.find(r=>r.id===row.id)||{}).condition, def = cid && Engine.conditionById(cid);
    if (def && held.some(e=>e && e.id===cid) && !(row.hasLimb && !c.limbs.length)) h += `<p class="hitnote" data-sfheld>${esc(`You're already ${def.name}; the timer still runs.`)}</p>`;
  }
  return h + `</div>`;
}
function sysFailPanelHtml(ch, st){
  const pick = sysFailPick(st), ok = !!pick && Engine.systemFailure(clone(ch), pick).ok;
  return `<div class="hitpanel" data-actpanel="sysfail"><h3 tabindex="-1" data-sfhead>${st.pulse ? "EM pulse with no EMS left" : "System Failure"}</h3>` + sysFailFieldsHtml(ch, st, !!st.pulse) + actButtons(ok, "Apply") + `</div>`;
}
const isSanAct = st => st.kind==="sanbreak" || st.kind==="sanrest";
const actOpt=(v,l,sel)=>`<option value="${esc(v)}" ${sel?"selected":""}>${esc(l)}</option>`;
const actNum=(st,k,label,extra="")=>`<label class="field"><span>${label}</span><input type="number" min="0" data-act="${k}" value="${esc(st[k])}" ${extra}></label>`;
const actPassFail=(st,k,extra)=>`<select data-act="${k}" aria-label="result">${actOpt("","Did you pass?",!st[k])}${actOpt("pass","Passed",st[k]==="pass")}${actOpt("fail","Failed",st[k]==="fail")}${extra ? actOpt(extra.value, extra.label, st[k]===extra.value) : ""}</select>`;
const actButtons=(ok, label)=>`<div class="hitrow"><button class="btn primary" data-actapply="1" ${ok?"":"disabled"}>${esc(label)}</button>
  <button class="btn" data-actcancel="1">Cancel</button></div>`;
function actInput(ch, st){
  if (st.kind==="reset") return { sources: st.sources, stop: Object.keys(st.stop||{}).filter(k=>st.stop[k]), sysFail: st.chromeCheck==="fail" ? (sysFailPick(st) || undefined) : undefined };
  if (st.kind==="rest"){
    // Decision 236: the engine's one proposal, with each multiplier named (Rapid Healing, Fast Metabolism, Speed Heal).
    const nh=Engine.naturalHealing(ch, { days: st.days, speed: st.speed });
    return { kind:"natural", hp: st.hp==="" ? nh.proposed : st.hp, days: nh.days, proposed: nh.proposed, factors: nh.factors };
  }
  if (st.kind==="focused") return { kind:"focused", hp: st.hp,
    clear: Object.keys(st.clear).filter(i=>st.clear[i]).map(Number), massive: st.massive };
  if (st.kind==="nanomed"){
    const proposed=Engine.nanomedKit(ch, st.dose).proposed;
    // Decision 367: in an encounter the kit heals by the round, so there's no HP to type.
    return { kind:"nanomed", dose: st.dose, hp: st.hp==="" ? proposed : st.hp, proposed, byRound: encounterHere() };
  }
  if (st.kind==="wear") return wearInput(st);
  if (st.kind==="encend"){
    const keys = Object.keys(st.keep||{}).filter(k=>st.keep[k]);
    const asked = {};
    for (const x of Engine.endEffects(ch)){
      if (x.ask==="took" && st.took[x.key]) asked[x.key] = true;
      if (x.ask==="count"){ const n = Math.floor(Number(dosesTyped(st, x))); if (n>0) asked[x.key] = n; }
    }
    // Sent only when a roll is typed; on armor that repairs itself, no wear die means no hit landed.
    const w = Engine.wearAsked(ch), wr = wearInput(st);
    const wear = w && (wr.roll!=="" || wr.selfHealCheck!=="") ? Object.assign(wr, wr.roll==="" ? { noHit:true } : {}) : undefined;
    return { keep: { powers: keys.filter(k=>k.startsWith("p:")).map(k=>k.slice(2)), chrome: keys.filter(k=>k.startsWith("c:")).map(k=>k.slice(2)),
      timers: keys.filter(k=>k.startsWith("t:")).map(k=>k.slice(2)) }, asked, wear,
      ended: Engine.sceneConditions(ch).map(c=>c.id).filter(id=>!st.keep["x:"+id]) };
  }
  return {};
}
const wearInput = st => ({ difficulty: st.difficulty, roll: st.roll, selfHealCheck: st.shCheck, selfHealRoll: st.shRoll });
// What the player typed for a count, or what left their gear since Start until they type.
const dosesTyped = (st, x) => st.doses[x.key]!==undefined ? st.doses[x.key] : String(x.took || "");
// What End did, as the log line says it. `effects` is endEffects() of the character before, which names each tracker.
function didWords(ch, did, effects){
  return (did||[]).map(d=>{
    if (d.sfr!==undefined) return `${d.name} +${d.sfr} SFR`;
    if (d.from!==undefined){
      const x = effects.find(e=>e.key===d.key), p = x && Engine.archPanels(ch).find(a=>a.id===x.tracker);
      return `${d.name}: ${p ? p.title : ""} ${d.from} → ${d.to}`;
    }
    if (d.hp!==undefined) return `${d.name} −${d.hp} HP${d.down ? ", Unconscious" : ""}`;
    return `${d.name}: ${String(d.text||"").replace(/\.$/, "")}`;
  });
}
const wearWords = w => [w.lost ? `−${w.lost} Durability` : "", w.selfHeal && w.selfHeal.healed ? `+${w.selfHeal.healed} ${w.selfHeal.feature}` : ""].filter(Boolean).join(", ");
// Decision 369: the uses a path gave back, as its line says them. Nothing with the switch off.
const usesBackWords = r => featureOn("encounter") && (r.usesCleared || []).length ? `Uses back: ${r.usesCleared.map(u=>u.name).join(", ")}` : "";
// Decision 359: what End encounter's log line says, from the engine's own answer.
function encounterEndLabel(r, opts){
  const o = opts || {}, names = rows => andList(rows.map(x=>x.name));
  const line = String(o.line||"").slice(0, LINE_MAX).trim().replace(/\.+$/, "");
  const parts = [`${encendHead(r)}${line ? `: ${line}` : ""}`, ...(o.did||[])];
  if (r.stopped.length) parts.push(`${names(r.stopped)} stopped`);
  if (r.kept.length){ const sfr = r.kept.reduce((n, x)=>n + x.sfr, 0); parts.push(`Kept ${names(r.kept)}${sfr ? `, paid ${sfr} SFR` : ""}`); }
  if (r.chromeKept.length) parts.push(`Kept ${r.chromeKept.length} system${r.chromeKept.length===1 ? "" : "s"} on`);
  if (r.unpaid.length) parts.push(`${names(r.unpaid)} stopped: not enough SFR`);
  const over = [...new Set([...r.timersEnded, ...(r.conditionsEnded||[])])];
  if (over.length) parts.push(`${andList(over)} ended${r.healed ? `, +${r.healed} HP` : ""}`);
  if (r.wear && wearWords(r.wear)) parts.push(`Armor wear: ${r.wear.name} ${wearWords(r.wear)}`);
  const back = usesBackWords(r);
  if (back) parts.push(back);
  return parts.reduce((all, x)=>!all ? x : `${all}${/[!?]$/.test(all) ? "" : "."} ${x}`, "");
}
const LINE_MAX = 140;
// What End's toast says (Decision 372): the head of its log line. The wrap-up under it carries the rest.
const encendHead = r => `Ended the encounter · ${r.rounds} round${r.rounds===1 ? "" : "s"}`;
// The End encounter panel (Decision 360): what is running, each ticked Switch off; unticking keeps it.
function encendPanelHtml(ch, st){
  const e = Engine.encounterState(ch);
  let h = `<div class="hitpanel" data-actpanel="encend"><h3 tabindex="-1" data-acthead>End the encounter after Round ${e.round}?</h3>`;
  if (e.resetDue) h += `<p class="hitnote" data-encresetdue>This round hasn't had its Turn Reset. Ending now clears it unbilled.</p><div class="hitrow"><button class="btn sm" data-encresetfirst="1">Turn Reset first</button></div>`;
  const row = (key, label, note, word="Switch off") => { const kept = !!st.keep[key];
    return `<div class="hitrow"><span class="hitarmor">${esc(label)}</span><label class="check"><input type="checkbox" data-act="keep:${esc(key)}" aria-label="${esc(`${word} ${label}`)}" ${kept ? "" : "checked"}> ${word}</label></div>${note && (word==="End it" ? !kept : kept) ? `<p class="hitnote">${esc(note)}</p>` : ""}`; };
  // Decision 366: what's counting, one line a key (a second kit shares it). A power's own count goes with the power.
  const counting = [];
  Engine.timers(ch).filter(t=>!t.run).forEach(t=>{ const c=counting.find(x=>x.key===t.key);
    if (c) c.healLeft += t.healLeft; else counting.push({ key:t.key, name:t.name, rounds:t.rounds, healLeft:t.healLeft }); });
  const scene = Engine.sceneConditions(ch);
  if (e.running.length || e.chrome.length || counting.length || scene.length){
    h += `<p class="hitnote">Still running:</p>`;
    e.running.forEach(r=>{ h += row("p:" + r.id, `${r.name}${r.each==="round" ? ` · ${r.sfr} SFR a round` : ""}`, r.each==="round" ? `Pays ${r.sfr} SFR for the next scene.` : ""); });
    e.chrome.forEach(c=>{ h += row("c:" + c.rid, c.name, ""); });
    counting.forEach(t=>{ h += row("t:" + t.key, `${t.name} · ${roundsText(t.rounds)} left`, t.healLeft ? `Gives its last ${t.healLeft} HP now.` : "", "End it"); });
    scene.forEach(c=>{ h += row("x:" + c.id, c.name, "", "End it"); });
  } else {
    // PT46: Conditions the encounter's end doesn't touch aren't "nothing".
    const stay = [...new Set(Engine.conditionState(ch).active.map(a=>a.label))];
    h += `<p class="hitnote">${stay.length ? `Nothing to switch off. You'll still have: ${esc(andList(stay))}.` : "Nothing is running."}</p>`;
  }
  const end = encendAnswers(ch, st);
  h += end.html;
  // Decision 369: the encounter's and the scene's uses come back with it.
  const back = timersShown() ? Engine.limitedUses(ch).filter(x=>x.used && (x.per==="encounter" || x.per==="scene")).map(x=>x.name) : [];
  if (back.length) h += `<p class="hitnote" data-usesback>Uses that come back: ${esc(back.join(", "))}.</p>`;
  h += `<div class="hitrow"><label class="field enc-line"><span>Anything to remember? (optional)</span><input type="text" maxlength="${LINE_MAX}" data-act="line" value="${esc(st.line)}"></label></div>`;
  return h + actButtons(end.ok, "End encounter") + `</div>`;
}
// Decision 372: what the fight's end does, each said before the press, and the few things only the player knows. A row draws only
// when it applies, and a blank answer means none. `ok` is false on a wear answer armorWear would refuse.
function encendAnswers(ch, st){
  const effects = Engine.endEffects(ch), input = actInput(ch, st);
  const dry = clone(ch), r = Engine.encounterEnd(dry, Object.assign({}, input, { wear:undefined })), did = (r.ok && r.did) || [];
  const said = x => `<p class="hitnote">${esc(x.text)}</p>`;
  let h = effects.filter(x=>!x.ask).map(x=>`<p class="hitnote" data-encends="${esc(x.key)}"><b>${esc(x.name)}</b> · ${esc(x.text)}</p>`).join("");
  for (const x of effects.filter(x=>x.ask==="took")){
    const on = !!st.took[x.key], d = did.find(y=>y.key===x.key), sf = Engine.sfr(ch), spent = (ch.trackers.sfr && ch.trackers.sfr.spent) || 0;
    const need = x.need ? x.need.charAt(0).toLowerCase() + x.need.slice(1) : x.name;
    h += `<div data-encask="${esc(x.key)}"><div class="hitrow"><label class="check"><input type="checkbox" data-act="took:${esc(x.key)}" ${on?"checked":""}> ${esc(`Took ${need} this scene`)}</label></div>${said(x)}`;
    if (on) h += `<p class="hitnote" data-encpreview>${d ? `SFR ${Math.max(0, sf.value - spent)} / ${sf.value} → ${Math.max(0, sf.value - spent) + d.sfr} / ${sf.value}.` : "Your SFR is full."}</p>`;
    h += `</div>`;
  }
  for (const x of effects.filter(x=>x.ask==="count")){
    const n = input.asked[x.key] || 0, d = did.find(y=>y.key===x.key);
    h += `<div data-encask="${esc(x.key)}"><div class="hitrow"><label class="field"><span>${esc(`${x.name} doses you took this scene`)}</span><input type="number" min="0" inputmode="numeric" data-act="doses:${esc(x.key)}" value="${esc(dosesTyped(st, x))}"></label></div>${said(x)}`;
    if (n && d){
      const left = Engine.hlState(dry).hpLeft, lv = Math.ceil(d.hp / Engine.hlState(dry).hpPer);   // the ones there were to lose
      h += `<p class="hitnote" data-encpreview>You lose ${lv} Health Level${lv===1?"":"s"}: HP left ${left + d.hp} → ${left}.</p>`;
      if (d.down) h += `<p class="hitwhy" data-encdown>That takes your last Health Level. You fall Unconscious, not Dying.</p>`;
    }
    h += `</div>`;
  }
  const w = Engine.wearAsked(ch);
  let ok = true;
  if (w){
    h += `<div data-encwear><p class="hitnote">If a hit landed, roll for wear, or leave it blank and do it later on Trackers.</p>` + wearFieldsHtml(st, w);
    if (input.wear){
      const a = Engine.armorWear(clone(ch), w.index, input.wear);
      ok = a.ok;
      h += a.ok ? `<p class="hitnote" data-encpreview>${esc(wearResult(a))}</p>` : `<p class="hitwhy">${esc(a.why)}</p>`;
    }
    h += `</div>`;
  }
  return { html:h, ok };
}
// The wear fields both forms draw (After the fight on Trackers, and End's).
function wearFieldsHtml(st, w){
  const R=D.armorRules||{}, dice=R.integrityLossByDifficulty||{};
  let h=`<div class="hitrow"><span class="hitarmor${armorDownCls(w)}">${esc(w.name)} · Durability ${w.integrity}/${w.integrityMax}</span>
    <label class="field"><span>How hard was it</span><select data-act="difficulty">${Object.keys(dice).map(k=>actOpt(k, `${titleCase(k)} (${dice[k]})`, st.difficulty===k)).join("")}</select></label>
    ${actNum(st,"roll","Wear die",`max="${esc(String(dice[st.difficulty]||"").replace(/^1?d/,""))}"`)}</div>`;
  const sh = w.scrapped ? null : w.features.map(f=>(D.armorFeatureGlossary||[]).find(g=>g.id===f)).find(g=>g && g.afterEncounter);
  if (sh){
    const A=sh.afterEncounter;
    h+=`<div class="hitrow"><span class="hitnote">${esc(sh.id)}: roll ${esc(A.checkDie)}. On ${A.succeedsOn} or better it regains ${esc(A.restoresDie)} Durability.</span>
      ${actNum(st,"shCheck",`${esc(sh.id)} roll`)}${Number(st.shCheck)>=A.succeedsOn?actNum(st,"shRoll","Durability regained"):""}</div>`;
  }
  return h;
}
const wearResult = r => {
  const sh = r.selfHeal, back = sh && sh.healed || 0;
  if (sh && !r.lost) return back ? `${sh.feature} gives ${r.name} ${back} Durability back: ${r.before} → ${r.after}.` : `${sh.feature} gives nothing back this time.`;
  return `${r.name} loses ${r.lost} Durability${back ? ` and ${sh.feature} gives back ${back}` : ""}: ${r.before} → ${r.after}.`;
};
function resetPanelHtml(ch, st){
  const r=Engine.resolveReset(ch, actInput(ch, st));
  let h=`<div class="hitpanel" data-actpanel="reset"><h3 tabindex="-1" data-acthead>Turn Reset</h3>`;
  if (r.ticks.length) h+=`<div class="hitrow">` + r.ticks.map(t=> t.source
    ? actNum({ [`src:${t.index}`]: st.sources[t.index]==null?"":st.sources[t.index] }, `src:${t.index}`, `${esc(t.name)} damage this round`)
    : `<span class="hitarmor">${esc(t.name)}: ${t.hp} HP</span>`).join("") + `</div>`;
  else h+=`<p class="hitnote">Nothing is ticking this round.</p>`;
  if (!r.ok) h+=`<p class="hitwhy">${esc(r.why)}</p>`;
  else {
    const lines=[];
    // Decision 363: a timer ending, or a System Failure, moves a part's BOD after the bill and the ticks, and TOL and HP with it.
    // So each figure said here ends on where the character lands. With both in one press neither is named.
    const lands=[ch, actInput(ch, st), { atZero:atZeroAnswer(ch, st.atZero), dyingCheck:st.dyingCheck, chromeCheck:st.chromeCheck, stop:actInput(ch, st).stop }];
    const thenText=(end, said, text)=>{
      if (!end || end.left===said) return "";
      const why=end.sysFail && end.ended.length ? "" : end.sysFail ? " after System Failure" : end.ended.length ? ` as ${andList(end.ended)} end${end.ended.length>1?"":"s"}` : "";
      return `, then ${text(end.left)}${why}`;
    };
    const lastHeal=r.heals.filter(x=>x.hp>0).pop(), hpThen=r.total || lastHeal ? thenText(Engine.resetHp(...lands), r.final.hpLeft, String) : "";
    if (r.round && featureOn("encounter")) lines.push(`Ends Round ${r.round.closes}. Round ${r.round.next} starts.`);
    if (r.total) lines.push(`${r.total} damage goes on. HP left: ${r.before.hpLeft} → ${r.after.hpLeft}${lastHeal ? "" : hpThen}.`);
    if (r.marks) lines.push(`You're Dying, so that's ${r.marks} Death Mark${r.marks===1?"":"s"}.`);
    // Decision 268: the round's heals come after the ticks (the At Zero check above is asked from the ticks), then what ends.
    r.heals.forEach(x=>{ if (x.hp>0) lines.push(`${x.name}${x.by?` (${x.by})`:""} heals ${x.hp} HP: HP left ${x.leftFrom} → ${x.leftTo}${x===lastHeal ? hpThen : ""}.`);
      else if (x.why && x.from>0) lines.push(`${x.name}: ${x.why.charAt(0).toLowerCase()+x.why.slice(1)}`); });
    r.ends.forEach(x=>lines.push(`${x.name} ends (${x.by}).`));
    // Decision 266: what is kept running is charged into the new round, so the round does not clear to 0 beside it.
    const kept = r.running.filter(x=>x.payable && !st.stop[x.id]), next = kept.reduce((n, x)=>n + x.sfr, 0);
    r.turnSpend.forEach(t=>lines.push(`${t.title} spent this round: ${t.spent} → ${next}${kept.length ? ` (${andList(kept.map(x=>x.name))} keep${kept.length>1?"":"s"} running)` : ""}.`));
    // Decisions 349, 351: the round's chrome, billed here and nowhere else. Overdraw is Exhaustion, so TOL is said before and after.
    if (r.chrome.draw>0){
      const t=Engine.tolLeft(ch), over=r.chrome.over;
      let tol="";
      if (over){
        const was=t ? t.left : 0, billed=was-over;
        tol=`: ${over} Exhaustion. TOL ${tolText(was)} → ${tolText(billed)}${thenText(Engine.resetTol(...lands), billed, tolText)}.`;
      }
      lines.push(`Chrome drew ${r.chrome.draw} of ${r.chrome.capacity}${tol || "."}`);
    }
    // Decisions 352 and 366: each timer that ends this press says so, and a System Failure's says what comes off.
    onceForEffects(r.timers.filter(x=>x.ends), x=>x.kind==="failure" ? `${x.name} ends${x.condition ? `: ${x.condition} comes off.` : "."}`
      : x.run ? `${x.name} stops.` : `${x.name} ends: its rounds are up.`).forEach(l=>lines.push(l));
    if (lines.length) h+=`<div class="hitresult">${lines.map(l=>`<p>${esc(l)}</p>`).join("")}</div>`;
    r.notes.forEach(n=>{ h+=noticeHtml(copy("unsettledLabel"), n); });
    r.running.forEach(x=>{ h+= x.payable
      ? `<div class="hitrow"><span class="hitarmor">${esc(x.name)}: ${x.sfr} SFR to keep it running</span><label class="check"><input type="checkbox" data-act="stop:${esc(x.id)}" aria-label="Stop ${esc(x.name)}" ${st.stop[x.id]?"checked":""}> Stop</label></div>`
      : `<p class="hitwhy" data-runstops="${esc(x.id)}">${esc(x.name)} stops: it needs ${x.sfr} SFR, ${x.left} left.</p>`; });
    const P=r.prompts;
    if (P.atZero) h+=`<div class="hitcheck bad"><b>At zero</b> · ${essenceWordsHtml(P.atZero.check)}${checkRollHtml(ch, D.damageRules.atZero.roll)}<p>${esc(P.atZero.text)}${
      esc(freePassLine(ch, P))}</p>${actPassFail(st,"atZero", freePassOption(ch))}</div>`;
    if (P.dyingCheck) h+=`<div class="hitcheck bad"><b>Dying</b> · ${essenceWordsHtml(P.dyingCheck.check)}${checkRollHtml(ch, D.damageRules.whileDying.resetRoll)}<p>${esc(P.dyingCheck.text)}</p>${actPassFail(st,"dyingCheck")}</div>`;
    if (P.concentration) h+=concentrationCheckHtml(P.concentration);
    // Decisions 351 and 352: past zero (or on Aux) the bill's Exhaustion is a BOD check, marked here; a fail on Aux is a System Failure.
    if (P.chromeCheck){
      const c=P.chromeCheck;
      h+=`<div class="hitcheck bad" data-chromecheckrow><b>${c.onAux ? "On Aux" : "Past zero"}</b> · ${essenceWordsHtml(`BOD Essence Check, TN 8, TH ${c.th}`)}${c.onAux ? ". A fail is a System Failure." : ""}${
        checkRollHtml(ch, Object.assign({}, D.cyberwareRules.exhaustionRoll, { th:c.th }))}${actPassFail(st,"chromeCheck")}</div>`;
      if (c.onAux && st.chromeCheck==="fail") h+=sysFailFieldsHtml(ch, st, false);
    }
  }
  // Switched on, a Condition that ends on this press isn't listed as waiting for anything.
  const ending = featureOn("encounter") ? new Set([...(r.ends||[]).map(x=>x.index), ...(r.timers||[]).filter(x=>x.ends && x.conditionIndex!=null).map(x=>x.conditionIndex)]) : new Set();
  const waiting = r.recovery.filter(c=>!ending.has(c.index));
  if (waiting.length) h+=`<div class="hitconds"><span>What each Condition needs to end. Your GM calls the checks:</span></div>
    <div class="hitresult">${waiting.map(c=>`<p><b>${esc(c.name)}</b> · ${esc(c.recovery)}</p>`).join("")}</div>`;
  return h + actButtons(r.ok && r.hasEffect, "Apply Reset") + `</div>`;
}
// The result lines of any healing, from heal()'s own before/after (Decision 220):
// a panel never subtracts for itself, since the engine may wipe damage past zero first.
function healLines(r){
  return [r.discarded ? `The ${r.discarded} past zero ${r.discarded===1?"goes":"go"} first.` : "",
    r.before!==r.after ? `Damage ${r.before} → ${r.after}.` : ""].filter(Boolean);
}
const healLinesHtml = r => healLines(r).map(l=>`<p>${esc(l)}</p>`).join("");
function restPanelHtml(ch, st){
  const nh=Engine.naturalHealing(ch, { days: st.days, speed: st.speed }), inp=actInput(ch, st), hs=Engine.hlState(ch);
  const r=Engine.heal(clone(ch), inp);
  // "BOD 6 × 3 (Rapid Healing) × 2 (Speed Heal) = 36 a day", when something multiplies it. On a longer rest the dose
  // doubles one day (0460: "for 24 hours"), so it is added to the days, not multiplied into them: "BOD 6 × 3 (Rapid
  // Healing) = 18 a day × 3 days = 54, + 18 (Speed Heal doubles one day) = 72". Every number is the engine's.
  const dose = nh.days>1 ? nh.factors.find(f=>f.days) : null, everyDay = nh.factors.filter(f=>f!==dose);
  // With nothing multiplying every day, "BOD 6 a day × 3 days = 18", not "BOD 6 = 6 a day".
  const sumText = dose
    ? `${nh.stat} ${nh.perDay}${everyDay.map(f=>` × ${f.x} (${f.name})`).join("")}${everyDay.length ? ` = ${nh.daily}` : ""} a day × ${nh.days} days = ${nh.daily*nh.days}, + ${nh.daily*(dose.x-1)} (${dose.name} doubles one day) = ${nh.proposed}`
    : `${nh.stat} ${nh.perDay}${nh.factors.map(f=>` × ${f.x} (${f.name})`).join("")}${nh.days===1?"":` × ${nh.days} days`} = ${nh.proposed}${nh.days===1?" a day":""}`;
  const sum = nh.factors.length ? `<p class="hitnote" data-restsum>${esc(sumText)}</p>` : "";
  let h=`<div class="hitpanel" data-actpanel="rest"><h3>Rest</h3><p class="hitnote">${termsHtml(nh.text)} ${termsHtml(nh.speedHealText)}</p>${sum}
    <div class="hitrow">${actNum(st,"days","Days of rest")}
      <label class="check"><input type="checkbox" data-act="speed" ${st.speed?"checked":""}> Speed Heal</label>
      ${actNum({ hp: st.hp==="" ? inp.proposed : st.hp }, "hp", "HP recovered")}</div>${st.speed?gearUseHtml(ch, st, "speed-heal", "fromGear"):""}`;
  if (!r.ok) h+=`<p class="hitwhy">${esc(r.why)}</p>`;
  else h+=`<div class="hitresult">${healLinesHtml(r)}${
    hs.massive?`<p>${esc("Rest doesn't bring back Health Levels lost to Massive damage. That takes Focused Healing.")}</p>`:""}</div>`;
  return h + actButtons(r.ok, "Rest") + `</div>`;
}
function focusedPanelHtml(ch, st){
  const F=(D.recoveryRules||{}).focusedHealing||{}, hs=Engine.hlState(ch);
  const r=Engine.heal(clone(ch), actInput(ch, st));
  let h=`<div class="hitpanel" data-actpanel="focused"><h3>Focused Healing</h3><p class="hitnote">${esc(F.text||"")}</p>
    <div class="hitrow">${actNum(st,"hp","HP restored")}${hs.massive?actNum(st,"massive","Massive levels restored",`max="${hs.massive}"`):""}</div>`;
  if (hs.massive) h+=`<p class="hitnote">${esc(F.massiveText||"")}</p>`;
  const clearable = (ch.trackers.conditions||[]).map((e,i)=>({e,i})).filter(x=>(F.clears||[]).includes(x.e.id));
  if (clearable.length) h+=`<div class="hitconds"><span>Conditions this care clears:</span>` + clearable.map(({e,i})=>{
    const d=Engine.conditionById(e.id), l=Engine.locationById(e.location);
    return `<label class="check"><input type="checkbox" data-act="clear:${i}" ${st.clear[i]?"checked":""}> ${esc(d.name)}${l?` (${esc(l.name)})`:""}</label>`; }).join("") + `</div>`;
  if (!r.ok) h+=`<p class="hitwhy">${esc(r.why)}</p>`;
  else {
    const lines=[...healLines(r),
      r.restored?`Massive levels ${hs.massive} → ${hs.massive - r.restored}.`:"",
      ...r.cleared.map(e=>{ const d=Engine.conditionById(e.id), l=Engine.locationById(e.location); return `Clears ${d?d.name:e.id}${l?` (${l.name})`:""}.`; })].filter(Boolean);
    h+=`<div class="hitresult">${lines.map(l=>`<p>${esc(l)}</p>`).join("")}</div>`;
  }
  return h + actButtons(r.ok, "Apply healing") + `</div>`;
}
// W17: a panel that spends something you might carry offers to take it
// from your gear. On by default when you carry one, so the kit comes off the
// count in the same action as the healing, and one undo puts both back.
// `st[key]` is null until the player says otherwise.
function gearUseHtml(ch, st, id, key){
  const c=Engine.carriedGear(ch, id), def=(D.equipment||[]).find(e=>e.id===id);
  if (!c || !def) return "";
  const on = st[key]==null ? true : !!st[key];
  return `<div class="hitrow"><label class="check"><input type="checkbox" data-act="${key}" ${on?"checked":""}> Use one you carry: ${esc(def.name)} (${c.qty} left)</label></div>`;
}
// A Nanomed Kit (Decision 105): clears 0540's list and Dying on its own, and
// proposes the regeneration for the dose. The player can lower the number.
function nanomedPanelHtml(ch, st){
  const inp=actInput(ch, st), kit=Engine.nanomedKit(ch, st.dose), hs=Engine.hlState(ch);
  const r=Engine.heal(clone(ch), inp);
  const doses=["First","Second","Third","Fourth","Fifth"], byRound=!!inp.byRound;
  const note = byRound ? `Heals 1 HP ${kit.everyRounds===1 ? "at each Turn Reset" : `every ${kit.everyRounds} Turn Resets`}, ${kit.proposed} in all.`
    : `1 HP every ${kit.everyRounds===1?"round":kit.everyRounds+" rounds"} for ${kit.rounds} rounds. If it's cut short, lower the number.`;
  let h=`<div class="hitpanel" data-actpanel="nanomed"><h3 tabindex="-1" data-acthead>Nanomed Kit</h3><p class="hitnote">${esc(kit.text)} ${esc(kit.doseText)}</p>
    <div class="hitrow"><label class="field"><span>Kit today</span><select data-act="dose">${doses.map((l,i)=>actOpt(String(i+1), l, String(st.dose)===String(i+1))).join("")}</select></label>
      ${byRound ? "" : actNum({ hp: st.hp==="" ? inp.proposed : st.hp }, "hp", "HP regenerated")}</div>
    <p class="hitnote">${esc(note)}</p>${gearUseHtml(ch, st, ((D.recoveryRules||{}).nanomed||{}).gear, "fromGear")}`;
  if (!r.ok) h+=`<p class="hitwhy">${esc(r.why)}</p>`;
  else {
    const lines=[...healLines(r),
      ...r.cleared.map(e=>{ const d=Engine.conditionById(e.id); return `Clears ${d?d.name:e.id}${e.marks?` and its ${e.marks} Death Mark${e.marks===1?"":"s"}`:""}.`; })].filter(Boolean);
    h+=`<div class="hitresult">${lines.map(l=>`<p>${esc(l)}</p>`).join("")}</div>`;
  }
  return h + actButtons(r.ok, "Use the kit") + `</div>`;
}
function wearPanelHtml(ch, st){
  const R=D.armorRules||{}, w=Engine.armorState(ch).worn;
  let h=`<div class="hitpanel" data-actpanel="wear"><h3>After the fight</h3><p class="hitnote">${esc(R.wearNote||"")}</p>`;
  if (!w) return h + `<p class="hitwhy">No body armor worn.</p>` + actButtons(false, "Apply wear") + `</div>`;
  h+=wearFieldsHtml(st, w);
  const c=clone(ch), r=Engine.armorWear(c, w.index, actInput(ch, st));
  if (!r.ok) h+=`<p class="hitwhy">${esc(r.why)}</p>`;
  else h+=`<div class="hitresult"><p>${esc(`${r.name} loses ${r.lost} Durability${r.selfHeal&&r.selfHeal.healed?` and ${r.selfHeal.feature} gives back ${r.selfHeal.healed}`:""}: ${r.before} → ${r.after}.`)}${
    r.after<=0?` ${esc(R.compromisedNote||"")}`:""}</p></div>`;
  return h + actButtons(r.ok, "Apply wear") + `</div>`;
}
// O1 (W134): the SAN Breaker Check. The target is the engine's (Current SAN less Pain's Breaker penalty, never below the
// floor); Held writes nothing; a break is one commit with its SAN and its Condition.
const sanBreakWords = (ch, r, sev) => {
  const names = r.conditions.map(id=>(Engine.conditionById(id)||{name:id}).name);
  const src = r.source && r.conditions.includes("frightened") ? ` (of ${r.source})` : "";
  return `SAN Breaker Check: ${sev.name}, ${r.lost ? `−${r.lost} SAN` : "on the floor"}${names.length ? `, ${names.join(" and ")}${src}` : ""}`;
};
function sanBreakInput(st){ return { severity:st.sev, sourcePresent:st.srcHere!==false, source:st.source }; }
// Decision 370: a use that passes the check is beside Held (Unfazed). In an encounter only, while one is left.
function sanPassHtml(ch){
  const r = timersShown() ? Engine.passFor(ch, "sanBreak") : null;
  return r ? `<button type="button" class="btn" data-usepass="${esc(r.key)}">${esc(r.name)}</button>` : "";
}
function sanBreakPanelHtml(ch, st){
  const R=D.sanityRules||{}, san=Engine.sanState(ch), b=san.breaker;
  const sevs=R.severities||[], sev=sevs.find(x=>x.id===st.sev);
  const condNames = x => (x.conditions||[]).map(id=>(Engine.conditionById(id)||{name:id}).name).join(" and ");
  let h=`<div class="hitpanel" data-actpanel="sanbreak"><h3>SAN Breaker Check</h3>
    <p class="hitresult"><span class="big" data-sanbreakto>Roll ${b.target}% or under</span></p>
    <p class="hitnote">${esc(b.pain ? `Current SAN ${san.current}%, ${signed(-b.pain)} for Pain${b.target===b.floor && san.current-b.pain<b.floor ? `, never below ${b.floor}%` : ""}.` : `Your Current SAN, ${san.current}%.`)}</p>
    <p class="hitnote">${esc(R.breakerText||"")} ${esc(R.onceText||"")} ${esc(R.isolationText||"")} ${esc(R.chargeText||"")}</p>
    <div class="hitrow"><button class="btn" data-actcancel="1">Held</button>${sanPassHtml(ch)}</div>
    <div class="sanbreak-choices" role="radiogroup" aria-label="Broke" data-sanbreakfields><span class="sanbreak-head">Broke</span>${sevs.map(x=>`<label class="check sanbreak-opt"><input type="radio" name="sanbreak-sev" data-act="sev" data-sev="${esc(x.id)}" value="${esc(x.id)}" ${st.sev===x.id?"checked":""}><span><b>${esc(x.name)}</b>: −${x.loss} SAN, ${esc(condNames(x))}${x.stunNote?` (Stunned for ${esc(x.stunNote)})`:""}. <span class="sub">${esc(x.example)}</span></span></label>`).join("")}</div>`;
  if (sev && sev.noSource) h+=`<div class="hitrow"><label class="check"><input type="checkbox" data-act="srcHere" ${st.srcHere!==false?"checked":""}> Is the source still there?</label>${
    st.srcHere!==false ? `<label class="field"><span>Frightened of what? (optional)</span><input type="text" data-act="source" value="${esc(st.source)}"></label>` : ""}</div>`;
  else if (sev && sev.conditions.includes("frightened")) h+=`<div class="hitrow"><label class="field"><span>Frightened of what? (optional)</span><input type="text" data-act="source" value="${esc(st.source)}"></label></div>`;
  if (san.current<=san.floor) h+=`<p class="hitnote" data-sanbreakfloor>${esc(R.floorText||"")}</p>`;
  return h + actButtons(!!sev, "Apply") + `</div>`;
}
// Recover: 0550's 5 a day, doubled by VR therapy, never past what is lost. The engine proposes; the number can come down.
function sanRestInput(ch, st){
  const gear=Engine.sanRecovery(ch, {days:st.days}).gear, vr = st.vr==null ? !!gear : !!st.vr;
  const rec=Engine.sanRecovery(ch, { days:st.days, vr });
  const n = st.san==="" ? rec.proposed : Math.max(0, Math.min(rec.proposed, Math.floor(Number(st.san))||0));
  return { rec, vr, n };
}
function sanRestPanelHtml(ch, st){
  const R=(D.sanityRules||{}).recovery||{}, { rec, vr, n }=sanRestInput(ch, st);
  const ok = rec.lost>0 && rec.days>0 && n>0;
  const sum = `${rec.perDay}%${vr ? ` × ${rec.multiplier} (VR therapy)` : ""}${rec.days===1 ? " a day" : ` × ${rec.days} days`} = ${rec.proposed}`;
  return `<div class="hitpanel" data-actpanel="sanrest"><h3>Recover</h3><p class="hitnote">${esc(R.text||"")} ${esc(R.vrText||"")}</p>
    <p class="hitnote" data-sanrestsum>${esc(sum)}${rec.proposed<rec.perDay*rec.days*(vr?rec.multiplier:1) ? ` (only ${rec.lost} is lost)` : ""}</p>
    <div class="hitrow">${actNum(st,"days","Days of rest")}
      <label class="check"><input type="checkbox" data-act="vr" ${vr?"checked":""}> VR therapy${rec.gear ? ` (your ${esc(rec.gear.name)})` : ""}</label>
      ${actNum({ san: n }, "san", "SAN recovered")}</div>
    ${rec.lost>0 ? "" : `<p class="hitwhy">No SAN is lost.</p>`}${actButtons(ok, "Recover")}</div>`;
}
function actPanelHtml(ch){
  const st=S.act;
  return st.kind==="sanbreak" ? sanBreakPanelHtml(ch, st) : st.kind==="sanrest" ? sanRestPanelHtml(ch, st) : st.kind==="sysfail" ? sysFailPanelHtml(ch, st)
       : st.kind==="reset" ? resetPanelHtml(ch, st) : st.kind==="rest" ? restPanelHtml(ch, st)
       : st.kind==="focused" ? focusedPanelHtml(ch, st) : st.kind==="nanomed" ? nanomedPanelHtml(ch, st)
       : st.kind==="wear" ? wearPanelHtml(ch, st) : st.kind==="encend" ? encendPanelHtml(ch, st) : "";
}

// The Health Level track: in Trackers' Damage card, and atop the Take a hit
// modal. W10: the boxes are grouped by the Pain Level each one puts you at,
// the print sheet's bands (pPainBandFor), and the band you're standing in is
// marked, so the track shows why you're at Pain 2 rather than a card saying so.
function hlTrackHtml(ch){
  const hpPer=Engine.health(ch).hpPer, cells=hlCells(ch), here=Engine.hlState(ch).lost;   // HL lost, Massive included
  const bands=[];
  cells.forEach((c,i)=>{ const lvl=pPainBandFor(i).level, last=bands[bands.length-1];
    if (last && last.level===lvl) last.cells.push([c,i]); else bands.push({ level:lvl, cells:[[c,i]] }); });
  return `<div class="hl-track">` + bands.map(b=>{
    const at = b.level===pPainBandFor(here).level;
    return `<div class="hl-band pl-${b.level}${at?" here":""}"><span class="hl-band-k">Pain ${b.level}</span><div class="hl-band-cells">` +
      b.cells.map(([c,i])=>`<div class="hl ${c.gone?"gone":""} ${c.massive?"massive":""}${landedCls("hl",i)}" data-cell="${i}" ${c.massive?'title="Removed by Massive damage"':""}><div class="fill" style="transform:scaleX(${c.frac.toFixed(2)})"></div><span>${c.massive?"—":c.gone?"✕":c.left+"/"+hpPer}</span></div>`).join("") +
      `</div></div>`; }).join("") + `</div>`;
}
// Decision 220: the damage past zero, as Trackers' Damage card and Main's Health
// card say it while the character is down. Empty otherwise.
const pastZeroText = pain => pain.pastZero>0 ? `${pain.pastZero} past zero` : "";
// The vitals' controls, drawn by Trackers and by the vitals popovers (W2/W3)
// alike and bound by one binder (bindVitalControls), so they can't drift.
function damageStepperHtml(ch){
  const d=ch.trackers.damage;
  return `<div class="trk-row">
    <button class="btn sm" data-dmg="-5" ${d?"":"disabled"}>Heal 5</button>
    <button class="btn sm" data-dmg="-1" ${d?"":"disabled"}>Heal 1</button>
    <label class="trk-field"><span>Damage taken</span><input type="number" min="0" data-dmgset value="${d}"></label>
    <button class="btn sm" data-dmg="1">Hurt 1</button>
    <button class="btn sm" data-dmg="5">Hurt 5</button>
    <button class="btn sm danger" data-dmgheal="1">Heal all</button></div>`;
}
// W42: the three Health verbs a fight uses most, out on Main under the cards.
// The same data-dmg / data-hitopen as above, so bindVitalControls wires them
// and they can't drift; the ×5 steps, a typed total and Heal all stay in the
// card's popover. At zero Hurt 1 greys out (Decision 151): a raw Hurt skips
// the WILL check and Death Marks a hit at zero brings, which Take a hit asks.
function vitalVerbsHtml(ch){
  const d=ch.trackers.damage, down=Engine.hlState(ch).down;
  return `<div class="vital-verbs" role="group" aria-label="Health">
    <button class="btn sm" data-dmg="-1" ${d?"":"disabled"}>Heal 1</button>
    <button class="btn sm" data-dmg="1" ${down?'disabled aria-describedby="vital-verbs-zero"':""}>Hurt 1</button>
    <button class="btn sm primary" data-hitopen="1">Take a hit</button>
    ${down?`<p class="vital-verbs-note" id="vital-verbs-zero">At zero, every hit asks a WILL check. Use Take a hit.</p>`:""}</div>`;
}
// O1 (W134): the SAN the loss has taken, never past the floor, and the line that says so when it stops there.
const sanControlsHtml = ch => { const san=Engine.sanState(ch), floored=san.current<=san.floor;
  return `<button class="btn sm" data-san="-1">Regain 1</button>
    <label class="trk-field"><span>SAN lost</span><input type="number" min="0" data-sanset value="${san.lost}"></label>
    <button class="btn sm" data-san="1" ${floored?'disabled aria-describedby="san-floor"':""}>Lose 1</button>${
    floored ? `<span class="sub" id="san-floor" data-sanfloor>${esc((D.sanityRules||{}).floorText||"")}</span>` : ""}`; };
// The band that applies (0540, "Where your Head Sits"): its effect while you are in it, and Minor Insanity named, never held.
// `card` is Main's Sanity card. The card is a button and a term is a button, and a button in a button splits the card in two,
// so the card gets the band as plain text. It also leaves out Minor Insanity's paragraph (Ken, 2026-12-19), which the popover and Trackers keep.
function sanBandHtml(ch, san, {card=false}={}){
  const b=san.band; if (!b) return "";
  const R=D.sanityRules||{};
  return `<span class="sub sanband${landedCls("sanband")}" data-sanband>${card ? esc(b.text) : termsHtml(b.text)}${
    b.minorInsanity && !card ? ` ${esc(R.minorInsanityText||"")}` : ""}</span>`; }
const luckControlsHtml = luck => luck.spendActions.map(sa=>`<button class="btn sm" data-luckspend="${sa.cost}" ${luck.current<sa.cost?"disabled":""} title="${esc(sa.effect)}">${esc(sa.action)} (−${sa.cost})</button>`).join("") +
    `<button class="btn sm" data-luckregain="1" ${luck.spent<=0?"disabled":""}>Regain (+1)</button>`;
const creditControlsHtml = () => `<input type="number" data-cramt placeholder="amount" aria-label="credit amount">
    <input type="text" data-crnote placeholder="note (what for)" aria-label="credit note">
    <button class="btn sm" data-cr="1">+ Earn</button>
    <button class="btn sm" data-cr="-1">− Spend</button>`;

const crankControlsHtml = () => { const R=D.resources.crank, up=R.jobDone, down=R.jobWalkedOut, downName=((R.outcomes||[]).find(o=>o.id==="walked")||{}).name||"Abandoned";
  const sg = n => `${n>0?"+":"−"}${Math.abs(n)}`;
  return `<input type="text" data-crknote placeholder="which job" aria-label="CRANK job note">
    <button class="btn sm" data-crk="${up}">Job done ${sg(up)}</button>
    <button class="btn sm" data-crk="${down}">${esc(downName)} ${sg(down)}</button>`; };
const crankSubHtml = st => st.next ? `${st.toNext} to ${esc(st.next.name)}` : "Top tier";
// Decision 296: below 0 a character is a Novice at half pay (only Burned goes there); a held Burned at 0 or more is paid off.
const crankNote = st => st.below ? D.resources.crank.belowText : st.paidOff ? D.resources.crank.paidOffText : "";
// "Remove it on Admin." is a guide sentence (K3): the note is what's true, the line beside it is where to go.
const crankNoteHtml = st => crankNote(st) ? `<p class="step-note crank-note">${esc(crankNote(st))}</p>${st.paidOff && !st.below ? sheetLine("burnedRemove") : ""}` : "";
const crankCardMeta = st => st.below ? crankNote(st) : [st.tier ? st.tier.name : "", st.paidOff ? crankNote(st) : ""].filter(Boolean).join(" · ");

// ── J4: a tracker's − and + spend a typed amount (Decision 315, W176) ──
// The amount is browser state, never saved (constraint 7): a map from a panel id to the amount typed, kept per
// character (a WeakMap on the character, so another character starts at 1). It's 1 until the player types another,
// and a press puts it back to 1 (JQ-J4-3). The engine's adjustPanelTracker takes the amount; nothing here counts.
const trkAmts = new WeakMap();
function trkAmount(id){ const m = S.ch && trkAmts.get(S.ch); return m && m[id] || 1; }
function setTrkAmount(id, n){
  if (!S.ch) return;
  let m = trkAmts.get(S.ch); if (!m) trkAmts.set(S.ch, m = {});
  if (n===1) delete m[id]; else m[id] = n;
}
// What a field's text names: a whole number from 1 to 9999, or null for anything else (zero, a fraction, a sign, letters, a blank).
function amountOf(text){
  const s = String(text==null ? "" : text).trim();
  return /^[0-9]{1,4}$/.test(s) && Number(s)>=1 ? Number(s) : null;
}
// The names of a tracker's − and + (Decision 315) follow which way the panel counts (its data's `counts`, Decision
// 135): a pool that counts down is spent and taken back ("Spend 3 on SFR"); a count that goes up is added to and taken
// off ("Add 2 to Call of the Wild"), since a withdrawal step or a load isn't a spend.
function trkNames(n, title, down){
  return down ? [`Take back ${n} from ${title}`, `Spend ${n} on ${title}`] : [`Take ${n} off ${title}`, `Add ${n} to ${title}`];
}
// The control beside a tracker's name: − , the amount, + . One group on each twin: the Trackers row, the SFR popover,
// a named pool's popover. The amount is read from its field at a press; the − and + keep the `id|d` attribute.
// `down` is the panel's `counts==="down"`: it picks the buttons' names, and the field carries it for the repaint.
function trkControlHtml(id, title, down){
  const n = trkAmount(id), nm = esc(title), [less, more] = trkNames(n, nm, !!down);
  return `<span class="trk-ctl"><button class="btn sm" data-trk="${esc(id)}|-1" aria-label="${less}">−</button>` +
    `<input class="trk-amt" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-trkamt="${esc(id)}" data-trkname="${nm}"${down?" data-trkdown":""} value="${n}" aria-label="${nm} amount">` +
    `<button class="btn sm" data-trk="${esc(id)}|1" aria-label="${more}">+</button></span>`;
}
// Decision 346: TOL's control, on Main's popover and Trackers' Tolerance block (the twins), in words that can't be read
// backwards: Gain Exhaustion lowers the number beside it, Rest gives points back. It has its own attributes and binder, so
// every other tracker's − and + (trkMoved, [data-trk]) stay as they were. The amount is in points; Rest's name says the
// hours it takes (a point a `restRate` hours). It shares the amount memory (trkAmount) with the other controls, by panel id.
function tolNames(n, rate, full){
  return { gain:`Gain ${n} Exhaustion`, rest: full ? "TOL is full" : `Rest ${hoursText(n*rate)}`, restText: full ? "Rest" : `Rest ${hoursText(n*rate)}` };
}
function tolControlHtml(ch){
  const t = Engine.tolLeft(ch);
  if (!t) return "";
  const id = t.panelId, n = trkAmount(id), full = t.exhaustion<=0, nm = tolNames(n, Engine.restRate(ch), full);
  return `<span class="trk-ctl tol-ctl"><button class="btn sm" data-tolgain="${esc(id)}" aria-label="${esc(nm.gain)}">Gain Exhaustion</button>` +
    `<input class="trk-amt" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-tolamt="${esc(id)}" value="${n}" aria-label="Exhaustion amount">` +
    `<button class="btn sm" data-tolrest="${esc(id)}" aria-label="${esc(nm.rest)}"${full ? " disabled" : ""}>${esc(nm.restText)}</button></span>`;
}
// The names follow the amount as it's typed (no commit); Rest's words follow it too.
function paintTolNames(f, n){
  const pid = f.dataset.tolamt, row = f.parentElement, ch = S.ch, t = ch && Engine.tolLeft(ch);
  if (!row || !t) return;
  const nm = tolNames(n, Engine.restRate(ch), t.exhaustion<=0), g = row.querySelector(attrSel("data-tolgain", pid)), r = row.querySelector(attrSel("data-tolrest", pid));
  if (g) g.setAttribute("aria-label", nm.gain);
  if (r){ r.setAttribute("aria-label", nm.rest); r.textContent = nm.restText; }
}
function paintTolAmount(f, n){ f.value = String(n); paintTolNames(f, n); }
// The names of an amount's − and + say what a press does, so they follow the amount as it's typed (no commit).
function paintTrkNames(f, n){
  const pid = f.dataset.trkamt, row = f.parentElement, [less, more] = trkNames(n, f.dataset.trkname, f.hasAttribute("data-trkdown"));
  const minus = row && row.querySelector(attrSel("data-trk", `${pid}|-1`)), plus = row && row.querySelector(attrSel("data-trk", `${pid}|1`));
  if (minus) minus.setAttribute("aria-label", less);
  if (plus) plus.setAttribute("aria-label", more);
}
// Shows an amount in its field and in the names of its − and +.
function paintTrkAmount(f, n){ f.value = String(n); paintTrkNames(f, n); }
// What a spend of `delta` moves a tracker's count by: the count after less the count before, both read by the engine,
// so a clamp (at a max, or at zero) shows in the log and in Undo. Nothing is written: the spend runs on a copy.
function trkMoved(ch, pid, delta){
  const p = Engine.archPanels(ch).find(x=>x.id===pid && x.type==="tracker");
  if (!p) return 0;
  const before = Engine.panelTracker(ch, p).count;
  const dry = clone(ch);
  Engine.adjustPanelTracker(dry, pid, delta);
  const dp = Engine.archPanels(dry).find(x=>x.id===pid && x.type==="tracker");
  return Math.abs(Engine.panelTracker(dry, dp).count - before);
}
// Decision 225: SFR spent this round. The pool's tracker panel is found by its resource, not its id;
// `turn` is null for a pool with no Rate of Use (a written-in one), and nothing is said then.
const sfrPanel = ch => Engine.archPanels(ch).find(x=>x.type==="tracker" && x.resource==="sfr") || null;
function sfrTurn(ch){ const p=sfrPanel(ch); return p ? Engine.panelTracker(ch, p).turn : null; }
// The round's line, in words: the popover's and the Trackers row's (the card's is sfrCardMeta).
function sfrRoundText(t){
  if (!t || !t.spent) return "";
  if (t.past) return `${t.spent} this round, ${t.past} past your Rate of Use. Your GM's call.`;
  if (t.at) return `${t.spent} of ${t.cap} this round: that's your Rate of Use`;
  return `${t.spent} of ${t.cap} this round`;
}
// The card's line never grows into a sentence, so the popover's buttons stay put under the finger;
// the danger class carries at and past RoU, and the popover and Trackers say it in words.
function sfrCardMeta(sf, t){
  return [sf.rou!=null ? `RoU ${sf.rou}` : "", t && t.spent ? `${t.spent} this round` : ""].filter(Boolean).join(" · ");
}
// Decision 226: Walk, Run, Sprint and Jump from MOB, at the top of Main's Combat section. A
// Condition that changes movement is named beside it, never computed (PQ7).
function movementLineHtml(ch){
  const m=Engine.movement(ch), u=esc(m.unit||"");
  if (!m.paces.length) return "";
  const pace = p => `${esc(p.name)} ${p.value}${u}${p.attack ? ` (${signed(p.attack)})` : ""}`;
  let h = `<p class="main-move" data-movement>${m.paces.map(pace).join(" · ")}${m.jump ? ` · ${esc(m.jump.name)} ${m.jump.value}${u}` : ""}`;
  m.conditional.forEach(c=>{ h += `<br><span class="move-while">${esc(c.name)}, ${esc(c.while)}: ${c.paces.map(p=>`${esc(p.name)} ${p.value}${u}`).join(" · ")}${c.jump ? ` · ${esc(c.jump.name)} ${c.jump.value}${u}` : ""}</span>`; });
  m.conditions.forEach(c=>{ h += `<br><span class="move-cond">${esc(c.name)}${c.text ? `: ${esc(c.text)}` : ""}</span>`; });
  return h + `</p>`;
}

// The Chrome card's meta (Decision 353): TOL first, then the state, each part readable on its own.
function chromeCardMeta(run, t){
  const tol = t ? `TOL ${tolText(t.left)}/${t.max}` : "";
  const state = run.aux ? "On Aux" : t && t.left<=0 ? "Exhausted" : run.over ? `${run.over} over` : "";
  return [tol, state].filter(Boolean).join(" · ");
}
// The round's draw against what TOL can carry (Decision 349): a pip for each point of capacity, filled by the draw, then a ceiling marker
// and a hatched pip for each point over. Past 30 pips it is a continuous fill with the same marker. The hatch is a pattern, so it
// reads without its colour, and the words are on the bar for a screen reader.
function chromeBarHtml(run){
  const cap=run.capacity, over=run.over, filled=Math.min(run.draw, cap), words=`Draw ${run.draw} of ${cap}${over?`, ${over} over`:""}`;
  const open=`<span class="chbar" role="img" aria-label="${esc(words)}">`;
  if (cap+over<=30){
    let pips=""; for (let i=0;i<cap;i++) pips+=`<i class="chb-pip${i<filled?" on":""}"></i>`;
    let hatch=""; for (let i=0;i<over;i++) hatch+=`<i class="chb-pip chb-over"></i>`;
    return open + pips + `<i class="chb-ceil"></i>` + hatch + `</span>`;
  }
  const span=Math.max(cap+over, 1), pc=n=>(n/span*100).toFixed(2);
  return open + `<i class="chb-fill" style="width:${pc(filled)}%"></i><i class="chb-ceil chb-ceil-at" style="left:${pc(cap)}%"></i><i class="chb-hatch" style="left:${pc(cap)}%;width:${pc(over)}%"></i></span>`;
}
const chromeUsedText = n => n===1 ? "used once" : n===2 ? "used twice" : `used ${n} times`;
// What a part says it costs: its Energy a round or a use, doubled while it integrates.
const roundsText = n => `${n} round${n===1 ? "" : "s"}`;
// What a part a timer holds offline says: "Standby, 2 rounds" or "Offline: DeSynced (Arm, left), 2 rounds" (Decision 352).
const REJECTED_TEXT = "Rejected: −1 to checks using it";   // Decision 356: told, not applied (CHQ91)
const offlineText = o => o.why==="Standby" ? `Standby, ${roundsText(o.rounds)}` : `Offline: ${o.why}, ${roundsText(o.rounds)}`;
function chromePartHtml(run, p){
  const off = p.offline && !p.on;
  const dis = !run.locked ? ` disabled title="${esc("Chrome runs once the character is locked.")}"`
    : off ? ` disabled title="${esc(`${p.name} is offline: ${p.offline.why}, ${roundsText(p.offline.rounds)}.`)}"` : "";
  const offLine = (p.offline ? `<br><span data-chromeoffline>${esc(offlineText(p.offline))}</span>` : "") + (p.rejected ? `<br><span data-chromerejected>${esc(REJECTED_TEXT)}</span>` : "");
  if (p.draws==="use"){
    return `<div class="run-row chrome-row" data-chromepart="${esc(p.rid)}"><span class="sub">${esc(p.name)} · ${p.cost} ${p.integrating>0 ? "while integrating" : "a use"}${p.uses ? ` · ${chromeUsedText(p.uses)}` : ""}${offLine}</span>
      <button type="button" class="btn sm" data-chromeuse="${esc(p.rid)}" aria-label="Use ${esc(p.name)}"${dis}>Use</button></div>`;
  }
  const word = p.on ? "off" : "on";
  return `<div class="run-row chrome-row${p.on ? " on" : ""}" data-chromepart="${esc(p.rid)}"><span class="sub">${esc(p.name)} · ${p.cost} ${p.integrating>0 ? "while integrating" : "a round"}${p.carried ? `<br>On from last round. Switching it off now costs nothing.` : ""}${offLine}</span>
    <button type="button" class="btn sm" data-chromesw="${esc(p.rid)}|${word}" aria-label="Switch ${word} ${esc(p.name)}"${dis}>Switch ${word}</button></div>`;
}
// The NCI's block in Chrome's popover (Decision 353): EMS left, a pulse and EMS +1, half strength while it integrates, the Firewall's check named
// with its dice, and the System Failure check on its own.
function chromeNciHtml(run){
  const n = run.nci;
  if (!n) return "";
  const dice = `${n.firewall} ${n.firewall===1 ? "die" : "dice"}`;
  return `<div class="chrome-nci" data-chromenci><p class="sub" data-chromeems>EMS ${n.emsLeft} / ${n.ems}</p>
    <div class="trk-actions"><button type="button" class="btn sm" data-empulse>Hit by an EM pulse</button><button type="button" class="btn sm" data-emsplus${n.emsLeft>=n.ems ? " disabled" : ""}>EMS +1</button></div>` +
    (n.half ? `<p class="sub" data-chromehalf>Half strength while it integrates</p>` : "") +
    `<p class="sub" data-chromefirewall>Firewall ${n.firewall}: a Hijack is an Opposed Essence Check (TN 8), your ${dice} against the attacker's pool.</p>
    <div class="trk-actions"><button type="button" class="btn sm" data-sysfailopen>System Failure check</button></div></div>`;
}
// What a System Failure put on a count, each with what it does and how long is left; a Limb DeSync clears early with its TECH Essence Check (Decision 352).
function chromeTimersHtml(run){
  if (!run.timers.length) return "";
  return `<div class="chrome-timers" data-chrometimers>` + run.timers.map(t=>
    `<div class="run-row" data-chrometimer="${t.index}"><span class="sub"><b>${esc(t.name)}</b>: ${esc(t.effect)}${t.where ? ` · ${esc(t.where)}` : ""} · ${roundsText(t.rounds)} left</span>` +
    (t.early ? `<button type="button" class="btn sm" data-clearearly="${t.index}" aria-label="Cleared early: TECH Essence Check passed">Cleared early</button>` : "") + `</div>`).join("") + `</div>`;
}
// TOL's controls, one helper for both popovers that hold them (Decision 353): Gain Exhaustion and Rest 1 hour, Cast a spell (or why it can't)
// for a character who keeps a Grimoire, and Ask your patron. Chrome's popover holds the same block, read from the same readers.
const castRowHtml = cs => cs ? (cs.can ? `<div class="trk-actions"><button class="btn sm primary" data-popcast>Cast a spell</button></div>` : `<p class="sub why" data-castwhy>${esc(cs.why)}</p>`) : "";
const patronRowHtml = ch => askPatronOn(ch) ? `<div class="trk-actions">${askPatronButton()}</div>` : "";
function tolBlockHtml(ch){
  return `<div class="trk-row">${tolControlHtml(ch)}</div>` + castRowHtml(Engine.casting(ch)) + patronRowHtml(ch);
}
// The encounter panel's order (W195): Cast a spell first, then what's left of TOL and its controls.
function tolPanelHtml(ch){
  const t=Engine.tolLeft(ch);
  return castRowHtml(Engine.casting(ch)) +
    `<p class="encp-count" data-toltrk-now><span class="big ${t.left<=0?"bad":""}">TOL ${tolText(t.left)} / ${t.max}</span>${t.left<=0?`<span class="sub">Exhausted</span>`:""}</p>` +
    `<div class="trk-row">${tolControlHtml(ch)}</div>` + patronRowHtml(ch);
}
const tolLinkHtml = p => `<div class="trk-actions"><button class="btn sm" data-popgo="trackers">${esc(p.title)} on Trackers</button></div>`;
// Decision 266 (HQ6): what is running, with Stop, and Start for each sustained power held and not running. The popover's and the panel's.
function sfrRunsHtml(ch){
  const runs=Engine.runningPowers(ch), starts=Engine.runnablePowers(ch).filter(r=>!r.running);
  return runs.length || starts.length ? `<div class="pop-runs" data-poprun>` +
    runs.map(r=>`<div class="run-row"><span class="sub">${esc(runWords(r, r.name, `${r.name} · running`) + runLeft(r))}</span><button type="button" class="btn sm" data-runtoggle="${esc(r.id)}|stop" aria-label="Stop ${esc(r.name)}">Stop</button></div>`).join("") +
    starts.map(r=>`<div class="run-row"><button type="button" class="btn sm" data-runtoggle="${esc(r.id)}|start" aria-label="Start ${esc(r.name)}"${r.can.ok ? "" : ` disabled title="${esc(r.can.why)}"`}>Start ${esc(r.name)}</button>${runWhyHtml(r)}</div>`).join("") + `</div>` : "";
}
// Chrome's Aux and BOD check lines (Decisions 351, 352), the popover's and the panel's.
function chromeStateHtml(run){
  const ck=run.check;
  return (run.aux ? `<p class="sub" data-chromeaux>On Aux (${run.auxValue}). Back on TOL when rest brings it to ${run.auxValue}.</p>` : "") +
    (ck ? `<p class="sub" data-chromecheck>At Turn Reset: ${run.over} Exhaustion and a BOD check, TH ${ck.th}${ck.onAux ? ". A fail is a System Failure." : ""}</p>` : "");
}
// W2/W3: what each vital's popover holds. The same five on the vitals bar
// and on Main's cards, plus SFR on Main's card only (Decision 225); `null`
// when the key isn't one (the popover closes).
// SM5 (Decision 397): what the last hit did, read from the Activity Log when it's asked, so Undo takes it back.
function lastHitHtml(ch){
  const h = Engine.lastHit(ch);
  return h ? `<p class="pop-last sub" data-lasthit><b>Last hit</b> <span class="d">${esc(logWhen(h.date, true))}</span> ${esc(h.text)}</p>` : "";
}
function vitalPopover(ch, key){
  const pain=Engine.painState(ch), hp=Engine.health(ch);
  const now = (big, cls, sub, fl) => `<div class="pop-now"${fl?` data-float="${esc(fl)}"`:""}><span class="big ${cls}">${big}</span>${sub?`<span class="sub">${sub}</span>`:""}</div>`;
  if (key==="hp") return { title:"Health",
    html: now(`${countHtml("hp", pain.hpLeft)} / ${hp.total} HP`, pain.down?"bad":"hp"+hpTone(pain, Engine.hlState(ch)), esc(pain.label)+(pain.pastZero?" · "+pastZeroText(pain):""), "hp") + lastHitHtml(ch) + damageStepperHtml(ch) + Engine.surgeable(ch).map(x=>surgeHtml(ch, x.id)).join("") +
      `<div class="trk-actions"><button class="btn sm primary" data-pophit>Take a hit</button>
       <button class="btn sm" data-popgo="trackers">Recovery on Trackers</button></div>` };
  if (key==="pain" || key==="cond") return { title:"Pain & Conditions",
    html: now(pain.down?"DOWN":pain.level?`Pain Lv ${pain.level}`:"No Pain", pain.level||pain.down?"bad":"",
      pain.level?esc(painPenaltyLine(pain,false)):"no penalties") + holdingNoteHtml(ch) + conditionsHtml(ch, { fold:true }) };
  if (key==="condadd"){ condStateFor(ch); return { title:"Add a Condition", html: conditionListHtml(Engine.conditionState(ch)) }; }
  if (key==="san"){ const san=Engine.sanState(ch);
    return { title:"Sanity", html: now(`${countHtml("san", san.current)} / ${san.max}%`, san.band?"bad":"san", "", "san") + sanBandHtml(ch, san) +
      `<div class="trk-row">${sanControlsHtml(ch)}</div>` }; }
  if (key==="luck"){ const luck=Engine.luckState(ch);
    return { title:"LUCK", html: now(`${countHtml("luck", luck.current)} / ${luck.max}`, luck.current===0?"bad":"gold", "", "luck") +
      `<div class="trk-row">${luckControlsHtml(luck)}</div>` }; }
  if (key==="sfr"){ const sf=Engine.sfr(ch), p=sfrPanel(ch);
    if (!sf || sf.value==null || !p) return null;
    const left=Math.max(0, sf.value-(ch.trackers.sfr.spent||0)), turn=Engine.panelTracker(ch, p).turn, line=sfrRoundText(turn);
    const runHtml = sfrRunsHtml(ch);
    return { title:"SFR",
      html: now(`${countHtml("sfr", left)} / ${sf.value}`, turn && (turn.at||turn.past) ? "bad" : "", sf.rou!=null ? `RoU ${sf.rou}` : "", "sfr") +
        `<div class="trk-row">${trkControlHtml(p.id, p.title, p.counts==="down")}</div>` +
        (line ? `<p class="sub sfr-round" data-sfrround>${esc(line)}</p>` : "") + runHtml +
        (turn && turn.spent ? `<div class="trk-actions"><button class="btn sm" data-popreset>Turn Reset</button></div>` : "") }; }
  // Decisions 349, 353: Chrome's popover, from Main's card only (CHQ58): the round's draw, each part to switch or use, and Turn Reset.
  if (key==="chrome"){ const run=Engine.chromeRun(ch);
    if (!run.show) return null;
    const bill=Engine.chromeBill(ch), hist=run.history, t=Engine.tolLeft(ch), tp=t && Engine.archPanels(ch).find(x=>x.id===t.panelId);
    return { title:"Chrome",
      html: now(`Draw ${run.draw} / ${run.capacity}`, run.over ? "bad" : "", run.over ? `${run.over} Exhaustion at Turn Reset` : "") + chromeStateHtml(run) +
        chromeBarHtml(run) +
        (t ? `<p class="sub chrome-tol" data-chrometol>TOL ${tolText(t.left)} / ${t.max}${t.left<=0 ? " · Exhausted" : ""}</p>` : "") + tolBlockHtml(ch) + (tp ? tolLinkHtml(tp) : "") +
        `<div class="pop-runs" data-popchrome>${run.parts.map(p=>chromePartHtml(run, p)).join("")}</div>` +
        chromeTimersHtml(run) + chromeNciHtml(run) +
        run.reminders.map(r=>`<p class="sub chrome-note"><b>${esc(r.name)}</b> · ${esc(r.text)}</p>`).join("") +
        (hist.length ? `<div class="chrome-hist" data-chromehist><span class="sub">Last rounds</span>${hist.map(x=>`<p class="sub">Drew ${x.draw} of ${x.capacity}${x.exhaustion ? `: ${x.exhaustion} Exhaustion` : ""}</p>`).join("")}</div>` : "") +
        waitingLinesHtml(ch, "trackers") +
        (run.aux ? `<p class="sub chrome-note" data-chromeauxnote>Exhaustion from anything else is a BOD check too: your GM calls it.</p>` : "") +
        `<div class="trk-actions">${bill.draw>0 || bill.clears || run.timers.length ? `<button class="btn sm" data-popreset>Turn Reset</button>` : ""}<button class="btn sm" data-popgo="loadout">Cybernetics on Loadout</button></div>` }; }
  // AE3 (Decisions 340, 353): TOL's popover, from Main's card or the strip's pill. Cast a spell is for a character who keeps a Grimoire;
  // while Exhausted the reason stands in its place, on the page.
  if (key==="tol"){ const t=Engine.tolLeft(ch), p=t && Engine.archPanels(ch).find(x=>x.id===t.panelId);
    if (!t || !p) return null;
    return { title:"TOL",
      html: now(`${tolText(t.left)} / ${t.max}`, t.left<=0 ? "bad" : "", t.left<=0 ? "Exhausted" : "") +
        tolBlockHtml(ch) + waitingLinesHtml(ch, "trackers") + tolLinkHtml(p) }; }
  if (key==="cred") return { title:"Çredits",
    html: now(`${CR} ${countHtml("cred", numText(ch.trackers.credits.current))}`, "gold", "", "cred") + `<div class="trk-row pop-cred">${creditControlsHtml()}</div>
      <button class="btn sm" data-popgo="trackers">Ledger on Trackers</button>` };
  if (key==="crank"){ if (!crankOn()) return null; const st=Engine.crankState(ch);
    return { title:D.resources.crank.name,
      html: now(`${st.rep} · <span data-tip="crank" tabindex="0">${esc(st.tier?st.tier.name:"")}</span>`, "", crankSubHtml(st)) + crankNoteHtml(st) + `<div class="trk-row pop-cred">${crankControlsHtml()}</div>
      <button class="btn sm" data-popgo="trackers">Ledger on Trackers</button>${skimsOn() ? `<button type="button" class="sk-way" data-skims aria-label="Prompt">&gt;_</button>` : ""}` }; }
  // A named pool's popover (Decision 313), keyed `pool:<id>`: its count and −1/+1. Only a pool the player named answers,
  // so a key of `pool:sfr` is nothing, never SFR's popover. Its title is the pool's name, escaped where it's drawn.
  if (key.indexOf("pool:")===0){
    const id = key.slice(5), c = poolCardsOf(ch).find(x=>x.panel.id===id);
    if (!c) return null;
    return { title:c.panel.title,
      html: now(`${countHtml("pool:"+id, c.t.shown)} / ${c.t.max}`, "", "", "pool:"+id) +
        `<div class="trk-row">${trkControlHtml(id, c.panel.title, c.panel.counts==="down")}</div>` +
        `<div class="trk-actions"><button class="btn sm" data-popgo="trackers">On Trackers</button></div>` };
  }
  return null;
}

// What the GM has moved on the SFR pool by hand, as one line for its Trackers panel (Decision 312): "+2 max and −1 RoU by hand, in Manual Adjustments."
function sfrByHandText(s){
  const h = s && s.byHand; if (!h) return "";
  const parts = [];
  if (h.sfrMax) parts.push(`${signed(h.sfrMax)} max`);
  if (h.rou && typeof s.rou==="number") parts.push(`${signed(h.rou)} RoU`);
  return parts.length ? `${parts.join(" and ")} by hand, in Manual Adjustments.` : "";
}
// The labels for the targets the sheet offers beyond the Stats (a journal row reads them; anything else prints as the file wrote it).
const ADJ_LABELS = { SFR:"SFR max", ROU:"SFR Rate of Use" };
const adjLabel = t => Object.prototype.hasOwnProperty.call(ADJ_LABELS, t) ? ADJ_LABELS[t] : t;
// A tracker's name for the Activity Log (Decision 313): its title, never its id ("Glamour +1", "Call of the Wild −1").
const trackerTitle = (ch, pid) => { const p = Engine.archPanels(ch).find(x=>x.id===pid); return p ? p.title : "Tracker"; };
function renderShTrackers(){
  const ch=S.ch, hp=Engine.health(ch), pain=Engine.painState(ch);
  const luck=Engine.luckState(ch), san=Engine.sanState(ch);
  if (S.act && S.act.owner!==ch) S.act=null;     // a different character was loaded
  // Take a hit is a modal (W6), so only a recovery panel holds the page. One opened in the encounter panel is drawn there alone.
  const act = S.act && S.act.where!=="panel" ? S.act : null;
  const open = !!act;
  const hs=Engine.hlState(ch), withering=Math.min(hs.damage, Math.max(0, Math.floor(Number(ch.trackers.witheringDamage)||0)));
  let h = sheetHeader("Trackers");

  // W1: two columns on a wide screen. The body (Damage with its Health
  // Levels, recovery, Armor, Pain) reads down the left; the rest
  // (Sanity, LUCK, archetype trackers, Çredits) down the right. One column on
  // a phone, in the same order.
  h += `<div class="trk-grid"><div class="trk-col">`;

  // Damage. The headline is HP left, so the stepper says Heal and Hurt
  // rather than signs on the damage total it edits (W11).
  h += `<div class="trk" data-float="hp"><h2>Damage</h2>
    <span class="big ${pain.down?"bad":"hp"+hpTone(pain, hs)}${landedCls("hp")}">${countHtml("hp", pain.hpLeft)} / ${hp.total} HP</span>
    ${pain.down?'<span class="chip pain">DOWN</span>':""}${pain.pastZero?`<span class="sub pastzero">${pastZeroText(pain)}</span>`:""}
    ${damageStepperHtml(ch)}
    <span class="sub">${hp.levels} Health Levels × ${hp.hpPer} HP. ${pain.hlLost} HL lost.${
      hs.massive?` ${hs.massive} of them to Massive damage — gone, not emptied. Resting and Heal all don't bring them back; Focused Healing and a replacement do.`:""}${
      withering?` ${withering} of the damage is Withering and won't regenerate.`:""}</span>
    ${hlTrackHtml(ch)}
    <div class="trk-actions">
      <button class="btn sm primary" data-hitopen="1" ${open?"disabled":""}>Take a hit</button>
      <button class="btn sm" data-actopen="reset" ${open?"disabled":""}>Turn Reset</button>
      <button class="btn sm" data-actopen="rest" ${open?"disabled":""}>Rest</button>
      <button class="btn sm" data-actopen="focused" ${open?"disabled":""}>Focused Healing</button>
      <button class="btn sm" data-actopen="nanomed" ${open?"disabled":""}>Nanomed Kit</button></div></div>`;
  if (act && act.kind!=="wear" && !isSanAct(act)) h += actPanelHtml(ch);

  // Armor: the worn body piece's Durability, and the after-fight wear roll.
  const worn = Engine.armorState(ch).worn;
  h += `<div class="trk"><h2>Armor</h2>` + (worn
    ? `<span class="hitarmor${armorDownCls(worn)}">${esc(worn.name)} · ${armorStatLine(worn)}</span>
       <div class="lo-armor-int" style="flex-basis:100%">${intBar(worn)}</div>${armorDownNote(worn, "span")}
       <button class="btn sm" data-actopen="wear" ${open?"disabled":""}>After the fight</button>
       <span class="sub">${esc((D.armorRules||{}).wearNote||"")}</span>${sheetLine("armorRepairs", null, { inline:true, cls:"sub" })}`
    : `<span class="sub">No body armor worn.</span>${sheetLine("armorPutOn", null, { inline:true, cls:"sub" })}`)
    + (naturalArmorText(ch) ? `<span class="hitarmor" style="flex-basis:100%">${esc(naturalArmorText(ch))}</span>` : "") + `</div>`;
  if (act && act.kind==="wear") h += actPanelHtml(ch);
  h += `<div class="pick ${pain.level?"":"selected"}${landedCls("pain")}"><div class="head"><h2>${termsHtml(pain.label)}</h2>
    ${pain.level?`<span class="cost">${esc(painPenaltyLine(pain,true))}</span>`:'<span class="cost grant">no penalties</span>'}${(h=>h.held.length?`<span class="cost">${esc(holdingSentence(h))}</span>`:"")(Engine.heldSpells(ch))}</div>
    <div class="desc">${esc(pain.description)}${pain.immunity?`
${esc(pain.immunity.name)}: only Health Levels lost to Withering count here.`:""}${painExtra(pain)?`\nHealth Levels lost put you at Pain Level ${pain.fromHealth}; ${esc(pain.painSources.join(", "))} add${pain.painSources.length===1?"s":""} ${signed(painExtra(pain))}. `+esc(D.conditionRules.painClamp):""}${pain.ignored?`
${esc(painIgnoredText(pain))}: ${signed(-pain.ignored)} Pain Level${pain.ignored===1?"":"s"}.`:""}${pain.level?"\n"+esc(pain.penaltyNotes):""}</div></div>`;

  h += `</div><div class="trk-col">`;

  // SAN
  h += `<div class="trk" data-float="san"><h2>Sanity</h2>
    <span class="big ${san.band?"bad":""}">${countHtml("san", san.current)} / ${san.max}%</span>
    ${sanControlsHtml(ch)}${sanBandHtml(ch, san)}
    <div class="trk-actions">
      <button class="btn sm" data-actopen="sanbreak" ${open?"disabled":""}>SAN Breaker Check</button>
      <button class="btn sm" data-actopen="sanrest" ${open?"disabled":""}>Recover</button></div>
    <span class="sub">Max is ${esc(Engine.derivedParts(ch,"SAN").length ? derivedBreakdownStr(ch,"SAN") : Engine.formulaText((D.derived.find(d=>d.id==="SAN")||{}).formula))}, computed.</span></div>`;
  if (act && isSanAct(act)) h += actPanelHtml(ch);

  // LUCK
  h += `<div class="trk" data-float="luck"><h2>LUCK</h2>
    <span class="big ${luck.current===0?"bad":"gold"}">${countHtml("luck", luck.current)} / ${luck.max}</span>${luckControlsHtml(luck)}
    <span class="sub">${esc(luck.refresh)} Logging a session refreshes it automatically.</span></div>`;

  // Archetype tracker panels (declared in data, rendered generically)
  for (const p of Engine.archPanels(ch).filter(x=>x.type==="tracker")){
    // Where the count lives and which way it reads are the panel's data
    // (`resource`, `counts`, Decision 135), not its id.
    const t = Engine.panelTracker(ch, p), max = t.max, val = t.count, down = t.down;
    // A pool the player sizes keeps its box once set, so it can be changed; the engine reads the number (W54).
    const effMax = max, manualMax = max==null ? "" : t.manual ? (t.typed==null ? max : t.typed) : null;
    const byHand = p.resource==="sfr" ? sfrByHandText(Engine.sfr(ch)) : "";
    const roundLine = sfrRoundText(t.turn);
    const cur = down ? (effMax!=null?Math.max(0,effMax-val):null) : val;
    // Decision 316: the SFR panel and a named pool are numbers that count; any other tracker panel is plain.
    const bk = p.resource==="sfr" ? "sfr" : Engine.poolsOf(ch).some(pl=>pl.id===p.id) ? "pool:"+p.id : null;
    // Decision 346: the TOL panel (a tracker that declares `tol: true`, a caster's or an NCI's, Decision 348) reads as TOL, current
    // over max, with its own control; past zero (TOL below zero) the Cascade panel opens below it (Decision 106), where the
    // panel declares `overMax: "cascade"`: an NCI's TOL has none. The gate is `tol`, never `overMax`: an NCI holder would
    // otherwise fall to the generic − and +.
    const tl = p.tol===true ? Engine.tolLeft(ch) : null;
    if (tl && tl.panelId===p.id){
      h += `<div class="trk" data-toltrk tabindex="-1"><h2>${esc(p.title)}</h2>
      <span class="big ${tl.left<=0?"bad":""}">${tolText(tl.left)} / ${tl.max}</span>
      ${tolControlHtml(ch)}
      ${tl.exhaustion>0 ? `<span class="sub" data-exhaustion>Exhaustion ${tl.exhaustion}</span>` : ""}
      <span class="sub">${p.atMax&&tl.left<=0?esc(p.atMax):p.note?esc(p.note):"Capped by Tolerance (computed)."}</span>
      ${askPatronOn(ch) ? `<div class="trk-actions">${askPatronButton()}</div>` : ""}
      ${waitingLinesHtml(ch, "trackers")}</div>`;
      if (tl.left<0 && p.overMax==="cascade") h += cascadePanelHtml(ch);
      continue;
    }
    h += `<div class="trk"${bk?` data-float="${esc(bk)}"`:""}><h2>${esc(p.title)}</h2>
      <span class="big ${effMax!=null&&!down&&cur>=effMax?"bad":""}">${cur==null?"—":bk?countHtml(bk, cur):cur}${effMax!=null?" / "+effMax:""}</span>
      ${trkControlHtml(p.id, p.title, down)}
      ${manualMax!==null?`<label class="field" style="margin:0"><input type="number" min="0" data-trkmax="${p.id}" value="${manualMax}" placeholder="max" aria-label="${esc(p.title)} max" style="width:84px"></label>`:""}
      <span class="sub">${p.atMax&&effMax!=null&&cur>=effMax?esc(p.atMax):p.note?esc(p.note):p.max==="TOL"?"Capped by Tolerance (computed).":"Set the max when the rules land — the tracker won't block on un-modeled rules."}</span>
      ${byHand?`<span class="sub sfr-byhand" data-sfrbyhand>${esc(byHand)}</span>`:""}
      ${roundLine?`<span class="sub sfr-round${t.turn.at||t.turn.past?" bad":""}" data-sfrround>${esc(roundLine)}</span>`:""}
      ${t.need!=null?`<span class="sub trk-step">${t.need?`<b>Need:</b> ${esc(t.need)}. `:""}${t.step?`<b>Step ${val}:</b> ${esc(t.step)}`:"No withdrawal."}</span>`:""}</div>`;
  }
  for (const p of Engine.archPanels(ch).filter(x=>x.type==="feed"))
    h += `<div class="trk trk-feed"><h2>${esc(p.title)}</h2>${feedPanelHtml(ch, p)}</div>`;
  // What a Cascade leaves behind (Decision 110): shown wherever a Cascade can
  // happen, and on any sheet that already carries an Aberration.
  if (Engine.archPanels(ch).some(x=>x.overMax==="cascade") || Engine.aberrationState(ch).active.length) h += aberrationsHtml(ch);

  // Çredits
  h += `<div class="sect" role="heading" aria-level="2">Çredits</div>
    <div class="trk" data-float="cred"><h2>Balance</h2><span class="big gold">${CR} ${countHtml("cred", numText(ch.trackers.credits.current))}</span>
    ${creditControlsHtml()}</div>`;
  const ledger = ch.trackers.credits.ledger||[];
  if (ledger.length){
    h += `<details class="group" open><summary>Ledger (${ledger.length})</summary><div class="journal">` +
      ledger.slice().reverse().map(e=>`<div class="jrow"><span class="d">${esc(logWhen(e.date))}</span>
        <span class="amt ${e.amount<0?"spend":"grant"}">${signed(e.amount)}</span>
        <span class="what">${esc(e.note)||"&mdash;"}</span></div>`).join("") + `</div></details>`;
  }

  // CRANK rep (Decision 169; only with the switch on, 214)
  const crk = Engine.crankState(ch);
  if (crankOn()){
    h += `<div class="sect" role="heading" aria-level="2"><span data-tip="crank" tabindex="0">CRANK</span></div>
    <div class="trk"><h2>Rep</h2><span class="big">${crk.rep}</span>
    <span class="sub">${esc(crk.tier?crk.tier.name:"")} · ${crankSubHtml(crk)}</span>
    ${crankNoteHtml(crk)}${crankControlsHtml()}</div>`;
    const crkLedger = ch.trackers.crank.ledger||[];
    if (crkLedger.length){
      h += `<details class="group" open><summary>CRANK ledger (${crkLedger.length})</summary><div class="journal">` +
        crkLedger.slice().reverse().map(e=>`<div class="jrow"><span class="d">${esc(logWhen(e.date))}</span>
          <span class="amt ${e.amount<0?"spend":"grant"}">${signed(e.amount)}</span>
          <span class="what">${esc(e.note)||"&mdash;"}</span></div>`).join("") + `</div></details>`;
    }
  }

  h += `</div></div>`;

  // Manual adjustments. SFR max and Rate of Use are offered only where the pool has that number (Decision 312).
  const sfrNow = Engine.sfr(ch);
  const adjSfrOptions = [];
  if (sfrNow && sfrNow.value!=null) adjSfrOptions.push({ id:"SFR", label:ADJ_LABELS.SFR });
  if (sfrNow && typeof sfrNow.rou==="number") adjSfrOptions.push({ id:"ROU", label:ADJ_LABELS.ROU });
  h += `<div class="sect" role="heading" aria-level="2" data-adjhead>Manual Adjustments</div>
    ${sheetLine("manualAdjustmentsFor")}
    <p class="step-note">A Stat moves everything worked out from it. TOL, WILL, the maximums and Rate of Use take the amount as it is, and the Stats they come from don't move.</p>
    <div class="trk"><h2>Add</h2>
    <select data-adjtarget aria-label="adjustment target">
      ${D.stats.map(s=>`<option value="${s.id}">${s.id} (cascades)</option>`).join("")}
      <option value="TOL">TOL</option><option value="WILL">WILL</option>
      <option value="SAN">SAN max</option><option value="LUCK">LUCK max</option><option value="HP">HP max</option>
      ${adjSfrOptions.map(o=>`<option value="${o.id}">${esc(o.label)}</option>`).join("")}
    </select>
    <input type="number" data-adjamt placeholder="±" aria-label="adjustment amount" style="width:70px">
    <input type="text" data-adjnote placeholder="why (e.g. a ruling)" aria-label="adjustment note">
    <button class="btn sm" data-adjadd="1">Apply</button></div>`;
  const adjs = ch.trackers.adjustments||[];
  if (adjs.length){
    h += `<div class="journal">` + adjs.map((a2,i)=>`<div class="jrow">
      <span class="d">${esc(logWhen(a2.date))}</span>
      <span class="amt ${a2.amount<0?"spend":"grant"}">${signed(a2.amount)}</span>
      <span class="what">${esc(adjLabel(a2.target))}</span><span class="note">${esc(a2.note)}</span>
      <button class="x" data-adjdel="${i}" title="remove">✕</button></div>`).join("") + `</div>`;
  }
  return h;
}

// ── Sheet: progression (IP + Milestones) ─────────────────────────────
// A journal entry is untrusted (Decision 124): a trait is named from its id or its stored name, only if they are text.
const ipTraitName = (e, lookup, fallback) => { const d = typeof e.targetId==="string" ? lookup(e.targetId) : null; return d ? d.name : (typeof e.name==="string" && e.name ? e.name : fallback); };
const ipMove = e => Number.isFinite(e.from) && Number.isFinite(e.to) ? `${e.from} → ${e.to}` : "";
function renderShProgression(){
  const ch=S.ch, ip=Engine.ipState(ch), ms=Engine.milestoneState(ch), secs=sectionList("pr");
  // Decision 281: what happens between sessions, in one page: log one, spend
  // what it earned, read the history, and Undo, each reached from the jump bar.
  // A seat's copy can't log a session: its rule line says the player does (KQ20, Decision 298).
  const seatRule = S.screen==="table" && sheetGuide().seat && sheetGuide().seat.introProgression;
  const head = sheetHeader("Progression", termsHtml(seatRule ? seatRule.replace("{perHour}", String(D.ip.perHour)) : copyFill("introProgression", { perHour: D.ip.perHour })));
  let h = logSessionHtml(ch, secs);

  h += `<div class="trk" ${secs.at("IP")} data-float="ip"><h2>IP</h2><span class="big ${ip.available<0?"bad":""}">${countHtml("ip", numText(ip.available))}</span>
    <span class="sub" style="flex-basis:auto">earned ${ip.earned} · spent ${ip.spent}</span>
    <input type="number" min="0" data-ipamt placeholder="amount" aria-label="IP grant amount">
    <input type="text" data-ipnote placeholder="note (e.g. Improved roll, GM bonus)" aria-label="IP grant note">
    <button class="btn sm" data-ipgrant="1">Grant IP</button></div>`;

  // Spend (Decision 159): a button each, opening a modal that lists every
  // stat, skill or power with its price, so the Milestones below stay in
  // reach. Powers only when the character holds one with a rank (Decision 194).
  h += `<div class="raise-row spend">
    <button class="btn" data-raiseopen="stat">Raise a Stat</button>
    <button class="btn" data-raiseopen="skill">Raise a Skill</button>
    ${(ch.houseRules && ch.houseRules.training===true) || ch.progression.training ? `<button class="btn" data-trainopen="1">Train a Skill</button>` : ""}
    <button class="btn" data-raiseopen="power">Buy or Raise a Power</button>
    <button class="btn" data-ipopen="advantage">Buy an Advantage</button>
    ${(ch.disadvantages||[]).some(r=>r && Engine.disById(r.id)) ? `<button class="btn" data-ipopen="disadvantage">Buy off a Disadvantage</button>` : ""}
    ${Engine.ipCost(ch, "restore", "san", 1).ok || Engine.hlState(ch).massive>0 || Engine.chromeSan(ch).room>0 ? `<button class="btn" data-ipopen="restore">Restore</button>` : ""}</div>`;

  // IP journal
  h += `<details class="group"><summary>IP Journal (${ip.log.length})</summary>`;
  h += ip.log.length ? `<div class="journal">` + ip.log.slice().reverse().map(e=>{
    const what = e.kind==="grant" ? `Grant` :
      e.targetType==="spell" ? `Mastered ${(Engine.spellById(e.targetId)||{name:e.targetId}).name}` :
      e.targetType==="advantage" ? `Advantage: ${ipTraitName(e, Engine.advById, "an Advantage")} ${ipMove(e)}` :
      e.targetType==="disadvantage" ? `Bought off: ${ipTraitName(e, Engine.disById, "a Disadvantage")}${e.to>0 ? " "+ipMove(e) : ""}` :
      e.targetType==="restore" ? (e.targetId==="massiveLevel" ? `Restored a Health Level` : e.targetId==="sanCeiling" ? `Bought back ${Number.isFinite(e.from) && Number.isFinite(e.to) && e.to>e.from ? e.to-e.from+" " : ""}Maximum SAN` : `Restored ${Number.isFinite(e.from) && Number.isFinite(e.to) && e.from>e.to ? e.from-e.to+" " : ""}SAN`) :
      e.targetType==="power" ? (typeof e.to==="number" ? `${typeof e.name==="string" && e.name ? e.name : "A power"} ${e.from} → ${e.to}`
                                                     : `Power: ${typeof e.name==="string" && e.name ? e.name : "unnamed"}`) :
      `${e.via==="training" ? "Trained: " : ""}${e.targetType==="stat"?e.targetId:(Engine.skillById(e.targetId)||{name:e.targetId}).name} ${e.from} → ${e.to}`;
    return `<div class="jrow"><span class="d">${esc(logWhen(e.date))}</span>
      <span class="amt ${e.kind==="grant"?"grant":"spend"}">${e.kind==="grant"?"+":"−"}${e.amount}</span>
      <span class="what">${esc(what)}</span><span class="note">${esc(e.note)}</span></div>`;
  }).join("") + `</div>` : `<p class="step-note">Nothing yet.</p>${sheetLine("ipFromSessions")}`;
  h += `</details>`;

  // Milestones
  h += secs.sect("Milestones", `Milestones — ${ms.mp} Milestone Point${ms.mp===1?"":"s"}`) + `
    <div class="trk" data-float="mp"><h2>MP</h2><span class="big">${countHtml("mp", ms.mp)}</span>
    <span class="sub" style="flex-basis:auto">${ms.sessionMP} from sessions · ${ms.manualMP} manual</span>
    <button class="btn sm" data-mp="-1" ${ms.manualMP<=0?"disabled":""}>−1 manual</button>
    <button class="btn sm" data-mp="1">+1 manual</button>
    <span class="sub">Minor unlock at ${ms.minorCadence} · Major at ${ms.majorCadence}  Unlocked: ${ms.minorAvail} Minor (${ms.minorTaken.length} taken) · ${ms.majorAvail} Major (${ms.majorTaken.length} taken).</span></div>`;

  // Minor
  h += `<details class="group" id="ms-minor" ${ms.minorLeft>0?"open":""}><summary>Minor Milestones ${ms.minorLeft>0?`— <b style="color:var(--green)">${ms.minorLeft} to pick</b>`:""}</summary>`;
  const askSpec = S.askRoll && Engine.ipRoll(S.askRoll);
  if (askSpec){
    const askName = (D.milestones.minorShared.find(m=>m.id===S.askRoll)||{name:S.askRoll}).name;
    h += `<div class="trk"><h2>${esc(askName)}</h2>
    <span class="sub" style="flex-basis:auto">Roll ${askSpec.count}d${askSpec.sides} at the table. ${askSpec.sides}s explode: add up every die you rolled, the extra ones too. Enter the dice:</span>
    <input type="number" min="${askSpec.count}" data-improvroll aria-label="${esc(askName)}: the dice you rolled">
    <span class="sub" style="flex-basis:auto">+ ${askSpec.plus} IP</span>
    <button class="btn sm go" data-improvok="1">Take + grant IP</button>
    <button class="btn sm" data-improvcancel="1">Cancel</button></div>`;
  }
  h += D.milestones.minorShared.map(m=>{
    const taken = ms.minorTaken.filter(t=>t.id===m.id).length;
    const can = Engine.canTakeMinor(ch, m.id), pickView = m.choice ? Engine.minorChoice(ch, m.id) : null;
    const why = can.ok ? (pickView && pickView.none) || "" : can.why;
    return `<div class="pick ms ${taken?"taken":""} ${why?"locked-ms":""}"><div class="head">
      <h2>${esc(m.name)}${taken?` <span class="chip ok">taken${taken>1?" ×"+taken:""}</span>`:""}</h2>
      <div class="controls"><button class="toggle" data-takeminor="${m.id}" aria-label="Take ${esc(m.name)}" ${why?"disabled":""} title="${esc(why)}">Take</button></div></div>
      ${why && can.ok ? `<div class="why">${esc(why)}</div>` : ""}
      <div class="desc">${esc(m.benefit)}</div></div>`;
  }).join("");
  if (ms.minorTaken.length) h += `<div class="journal">` + ms.minorTaken.map((t,i)=>{
    const m=D.milestones.minorShared.find(x=>x.id===t.id)||{name:t.id};
    return `<div class="jrow${settleCls("minor", i)}"><span class="d">${esc(logWhen(t.date))}</span><span class="what">${esc(m.name)}</span>
      <button class="x" data-delminor="${i}" title="Remove" aria-label="Remove ${esc(m.name)}">✕</button></div>`; }).join("") + `</div>`;
  h += `</details>`;

  // Major
  const offered = Engine.majorOffered(ch), shared = new Set((D.milestones.majorGeneral||[]).map(m=>m.id));
  const own = offered.filter(m=>!shared.has(m.id)), arch = D.archetypes.find(a=>a.id===ch.identity.archetype);
  h += `<details class="group" id="ms-major" ${ms.majorLeft>0?"open":""}><summary>Major Milestones ${ms.majorLeft>0?`— <b style="color:var(--green)">${ms.majorLeft} to pick</b>`:""}</summary>
    <p class="step-note">Each once, in any order, when you meet what it asks.</p>${sheetLine("majorGmChip")}`;
  const majorHtml = m=>{
    const taken = ms.majorTaken.some(t=>t.id===m.id);
    const pre = Engine.majorPrereqs(ch, m);
    const canTake = !taken && pre.ok && ms.majorLeft>0;
    const reqs = pre.met.map(x=>`<span class="chip ok">${esc(x)}</span>`)
      .concat(pre.unmet.filter(x=>!/Already taken/.test(x)).map(x=>`<span class="chip pain">${esc(x)}</span>`))
      .concat(pre.manual.map(x=>`<span class="chip gold">GM: ${esc(x)}</span>`)).join("");
    return `<div class="pick ms ${taken?"taken":""} ${canTake||taken?"":"locked-ms"}" data-majorcard="${esc(m.id)}" tabindex="-1">${m.flagged?flagHtml(m):""}
      <div class="head"><h2>${esc(m.name)}${taken?' <span class="chip ok">taken</span>':""}</h2>
      <div class="controls"><button class="toggle" data-takemajor="${m.id}" aria-label="Take ${esc(m.name)}" data-gm="${pre.manual.length?1:0}" ${canTake?"":"disabled"}
        title="${esc(canTake?"":(taken?"Once each.":pre.unmet.concat(ms.majorLeft<=0?["No Major unlocked."]:[]).join(" ")))}">Take</button></div></div>
      ${m.flavor?`<div class="desc" style="font-style:italic">${esc(m.flavor)}</div>`:""}
      <div class="desc">${esc(m.benefit)}${(Array.isArray(m.details)?m.details:[]).map(d=>"\n"+esc(d)).join("")}</div>
      ${reqs?`<div class="req">${reqs}</div>`:""}</div>`;
  };
  const general = offered.filter(m=>shared.has(m.id));
  if (own.length) h += `<div class="sect" role="heading" aria-level="2">${esc(arch?arch.name:"Your archetype")}</div>` + own.map(majorHtml).join("") + (general.length ? `<div class="sect" role="heading" aria-level="2">General</div>` : "");
  h += general.map(majorHtml).join("");
  if (!offered.length) h += `<p class="step-note">No Major Milestones listed for this archetype.</p>`;
  h += `<div class="trk"><h2>Add one</h2>
    <input type="text" data-mmname maxlength="120" placeholder="Name" aria-label="Major Milestone name">
    <input type="text" data-mmdesc maxlength="2000" placeholder="What it does" aria-label="Major Milestone description">
    <button class="btn sm" data-mmadd="1">Add</button></div>`;
  if (ms.majorTaken.length) h += `<div class="journal">` + ms.majorTaken.map((t,i)=>{
    const m=Engine.majorById(ch, t.id)||{name:t.id};
    // A Major that has no card (written in, or kept from a list this archetype no longer has) shows what it does here.
    const card = offered.some(o=>o.id===t.id), text = !card && typeof m.benefit==="string" ? m.benefit : "";
    const pick =typeof t.power==="string" && m.choice ? powerNameOf(ch, t.power) : "";
    // Decision 263: a Major that goes on a weapon or armor says which.
    const mr = Engine.majorRows(ch).find(r=>r.id===t.id);
    const where = !mr ? "" : mr.follows ? `goes with ${(Engine.majorById(ch, mr.follows)||{name:mr.follows}).name}` : mr.rowName || (mr.kind==="armor" ? "not on armor yet" : "not on a weapon yet");
    return `<div class="jrow${settleCls("major", i)}"><span class="d">${esc(logWhen(t.date))}</span><span class="what">${esc(m.name)}${pick?`: ${esc(pick)}`:""}${where?`: ${esc(where)}`:""}</span>
      ${text?`<span class="note">${esc(text)}</span>`:""}<button class="x" data-delmajor="${i}" title="Remove" aria-label="Remove ${esc(m.name)}">✕</button></div>`; }).join("") + `</div>`;
  h += `</details>`;
  h += sessionHistoryHtml(ch, secs);
  return head + jumpBarHtml(secs.list, { row:true }) + h;
}

// ── Progression's other halves: Log a session, History, the Activity Log ──
// (Session Log's page until Decision 281.)
// Decision 356: with Rejection due, Log a session asks how Downtime went for the chrome. The sheet doesn't roll: the player marks each answer.
function downtimeHtml(ch){
  const u = Engine.chromeUpkeep(ch);
  if (!u.show || !u.due) return "";
  const R = (D.cyberwareRules||{}).rejection || {}, v = Engine.cyberware(ch);
  const parts = [...(v.nci && v.nci.rid ? [{ rid:v.nci.rid, name:`${v.nci.name} NCI` }] : []), ...v.rows.filter(r=>!r.missing).map(r=>({ rid:r.rid, name:r.name }))];
  const opt = (value, label) => `<label class="check"><input type="radio" name="sesdown" value="${value}" data-sesdownopt> ${esc(label)}</label>`;
  return `<div class="cy-down" data-sesdowntime><b>Your chrome in Downtime</b>
    <p class="sub">${esc(`After ${andList(u.due.names)}, going into Downtime without Maintenance is a ${R.stat} Essence Check, TN ${R.tn}, TH ${R.th}.`)}</p>
    <p class="sub">${esc(u.note)}</p>
    <div class="cy-down-opts">${opt("pass", "Maintained: passed")}${opt("fail", "Maintained: failed")}${opt("held", "Skipped: BOD check held")}${opt("rfail", "Skipped: BOD check failed")}</div>
    <div class="cy-rejlist" data-sesrej hidden>${parts.map(p=>`<label class="check"><input type="checkbox" data-sesrejpart="${esc(p.rid)}"${u.postOp.includes(p.rid) ? " checked" : ""}> ${esc(p.name)}</label>`).join("")}
      <p class="sub">Rejected hardware takes −1 to checks using it until it's maintained.</p></div></div>`;
}
function logSessionHtml(ch, secs){
  let h = secs.sect("Log a session");
  h += `<div class="review-block">
    <div class="grid-3">
      <label class="field"><span>Date</span><input type="date" data-sesdate value="${localDay()}"></label>
      <label class="field"><span>Title</span><input type="text" data-sestitle placeholder="What the city did to you this time"></label>
      <label class="field"><span>Hours played</span><input type="number" min="0" step="0.5" inputmode="decimal" data-seshours></label>
    </div>
    <div class="grid-3">
      <label class="field"><span>IP earned</span><input type="number" min="0" inputmode="numeric" data-sesip></label>
    </div>
    <label class="field"><span>Notes</span><textarea data-sesnotes style="min-height:70px" placeholder="Leads, debts, names to remember"></textarea></label>
    ${downtimeHtml(ch)}
    ${encounterHere() ? `<p class="sub" data-sesencounter>Logging ends the encounter (Round ${Engine.encounterState(ch).round}) and switches everything off. If you took a dose or a hit to your armor, end it yourself first. <button type="button" class="btn sm" data-encendfirst="1">End encounter first</button></p>` : ""}
    <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap">
      <label class="check ses-mp"><input type="checkbox" data-sesmp checked> Milestone Point</label>
      <button class="btn go" data-seslog="1" disabled>Log session</button>
      <span class="sub" data-seswhy>Enter the hours played or the IP earned.</span>
    </div>
    <div class="night" data-night>${nightLineHtml(ch)}${mpTrackHtml(ch)}${msPlateHtml(ch)}</div></div>`;
  return h;
}
// Decision 317 (I2): the strip under Log session's button. The register line, the track and the plate are all state, drawn from
// the character on every render, so a reload or a tab switch shows them as they stand. Their motion is the render-time classes
// below (the line, History's row, a taken Milestone's row) and playBeats (the point, the bursts, the plate), on a beat only.
const settleCls = (kind, i) => beatsNow && beatsNow.taken && beatsNow.taken.kind===kind && beatsNow.taken.index===i && !calm() ? " beat-settle" : "";
function nightLineHtml(ch){
  const list = ch && Array.isArray(ch.sessions) ? ch.sessions : [], s = list[list.length-1];
  if (!s || typeof s!=="object") return "";
  const per = Number((D.milestones.rules||{}).milestonePointsPerSession);
  const title = typeof s.title==="string" ? s.title.trim() : "", date = typeof s.date==="string" ? s.date : "";
  const ip = Number(s.ipEarned), mp = s.milestonePoint!==false ? (Number.isFinite(per) ? per : 1) : 0;
  const cls = beatsNow && beatsNow.logged && !calm();
  return `<div class="night-line${cls?" beat-print":""}">${title && date ? `<span class="nl-date">${esc(date)}</span>` : ""}
    <b class="nl-title">${esc(title || msCopy("untitled").replace("{date}", date))}</b>
    ${Number.isFinite(ip) ? `<span class="nl-ip${cls?" beat-stamp":""}">${esc(msCopy("lineIp").replace("{n}", numText(Math.max(0, Math.floor(ip)))))}</span>` : ""}
    ${mp>0 ? `<span class="nl-mp${cls?" beat-stamp":""}">${esc(msCopy("lineMp").replace("{n}", String(mp)))}</span>` : ""}</div>`;
}
// One .mp-pip per point in the band the player is in: from the Major before it to the next one (Decision 67: both come from the
// data). It stays on the band that ends at a threshold until the next point, so the point that opens a Major is the last one lit.
function mpTrackHtml(ch){
  try {
    const r = D.milestones.rules, mp = Math.floor(Engine.milestoneState(ch).mp);
    const every = r.majorEvery, first = r.majorFirstAt;
    if (!Number.isInteger(every) || every<1 || every>20 || !Number.isInteger(first) || first<1 || !Number.isFinite(mp) || mp<0) return "";
    const end = mp<=first ? first : first + Math.ceil((mp-first)/every)*every, start = Math.max(1, end-every+1);
    const minorAt = n => Number.isInteger(r.minorFirstAt) && n>=r.minorFirstAt && Number.isInteger(r.minorEvery) && r.minorEvery>0 && (n-r.minorFirstAt)%r.minorEvery===0;
    let h = `<div class="mp-track" aria-hidden="true">`;
    for (let n=start; n<=end; n++){
      const kind = n===end ? "major" : minorAt(n) ? "minor" : "";
      h += `<span class="mp-pip${n<=mp?" on":""}${kind?" mark "+kind:""}" data-pip="${n}"><i></i>${kind ? `<em>${kind==="major" ? "Major" : "Minor"}</em>` : ""}</span>`;
    }
    return h + `</div>`;
  } catch(e){ return ""; }
}
// While a Milestone is owed: Major first, then Minor. State, never the beat; Choose opens the group (data-mschoose, below).
function msPlateHtml(ch){
  try {
    const ms = Engine.milestoneState(ch), kind = ms.majorLeft>0 ? "major" : ms.minorLeft>0 ? "minor" : "";
    if (!kind) return "";
    const n = kind==="major" ? ms.majorLeft : ms.minorLeft;
    return `<div class="ms-plate ${kind}"><div class="ms-txt"><b class="ms-title">${esc(msCopy(kind==="major" ? "majorTitle" : "minorTitle"))}</b>
      <span class="ms-left">${esc(msCopy("left").replace("{n}", String(n)))}</span></div>
      <button class="btn sm go" data-mschoose="${kind}">${esc(msCopy("choose"))}</button></div>`;
  } catch(e){ return ""; }
}
// PT46: records are stamped in UTC, so an evening in the Americas read as tomorrow. Shown in the player's own day and time.
function logWhen(v, time){
  const s=String(v==null ? "" : v), d=new Date(s);
  if (!s.includes("T") || isNaN(d)) return s.slice(0, time ? 16 : 10).replace("T", " ");
  const p=n=>String(n).padStart(2, "0");
  return localDay(d) + (time ? ` ${p(d.getHours())}:${p(d.getMinutes())}` : "");
}
function sessionHistoryHtml(ch, secs){
  const ms=Engine.milestoneState(ch), ip=Engine.ipState(ch);
  let h = secs.sect("History", `History — ${ch.sessions.length} session${ch.sessions.length===1?"":"s"} · ${ms.mp} MP · ${ip.earned} IP earned`);
  h += ch.sessions.length ? ch.sessions.map((s,i)=>`<div class="pick${i===ch.sessions.length-1 && beatsNow && beatsNow.logged && !calm() ? " beat-row" : ""}"><div class="head">
      <h2>${esc(s.title)||"Session "+(i+1)}</h2>
      <span class="cost">${esc(s.date)} · +${s.ipEarned} IP${s.milestonePoint?" · +1 MP":""}</span>
      <div class="controls"><button class="x" data-sesdel="${i}" title="Delete" aria-label="Delete ${esc(s.title||`Session ${i+1}`)}" style="background:none;border:0;color:var(--dim);cursor:pointer">✕</button></div></div>
      ${s.notes?`<div class="desc">${esc(s.notes)}</div>`:""}</div>`).reverse().join("")
    : `<p class="step-note">No sessions yet.</p>${sheetLine("sessionsPatient")}`;

  // Activity Log — the full audit trail. Undo is last-in-first-out.
  const log=ch.audit||[];
  h += secs.sect("Activity Log", `Activity Log — ${log.length} action${log.length===1?"":"s"}`);
  h += `<div class="trk"><h2>Undo</h2>
    <button class="btn sm danger" data-undolast ${log.length?"":"disabled"}>Undo last action</button>
    <span class="sub">Peels back the most recent action — damage, IP, milestones, credits, and admin edits all land here.</span>${sheetLine("undoOlder", null, { inline:true, cls:"sub" })}</div>`;
  if (log.length){
    h += `<div class="journal auditlog">` + log.slice().reverse().map((e,ri)=>
      `<div class="jrow"><span class="d">${esc(logWhen(e.date, true))}</span>
        <span class="chip ${auditChip(e.kind)}">${esc(e.kind)}</span>
        <span class="what">${esc(e.label)||"(change)"}</span>
        ${timersShown() && Engine.closedEncounter(e) ? `<button type="button" class="btn sm" data-wrapup="${esc(e.seq)}">The fight</button>` : ""}
        ${ri===0?`<button class="x" data-undolast title="Undo this action">↶</button>`:""}</div>`).join("") + `</div>`;
    if (S.admin) h += `<button class="btn sm" data-admin-clearlog="1" style="margin-top:10px">Clear activity log</button>
      <span class="sub" style="display:block;margin-top:4px">Admin only · clearing the log can't be undone (it removes history, not character values).</span>`;
  } else {
    h += `<p class="step-note">Nothing recorded yet.</p>`;
  }
  return h;
}
// Maps an audit entry's kind to a chip colour.
function auditChip(kind){
  if (kind==="damage"||kind==="pain"||kind==="san"||kind==="condition"||kind==="aberration") return "pain";
  if (kind==="ip"||kind==="skill"||kind==="stat") return "cyan";
  if (kind==="admin") return "gold";
  if (kind==="milestone") return "ok";
  return "";
}

// ── Loadout: weapons and armor (combat plan Session 4, Decision 100) ──
// A catalog piece shows what the catalog and the engine say, and only its
// notes are editable. A custom piece is typed. Every number on a weapon line
// comes from Engine.weaponLine(); every armor number from armorState().
// E6: the dice sit in a span that never breaks, so on a phone "1d10 + 22" is one line; a kicker or a sub-line after it may wrap.
// Every caller puts it in HTML, never in an attribute or through esc().
const attackText = n => n==null ? "—" : `<span class="atk">1d10 ${bonusText(n)}</span>`;
// Decision 263: a Major's kicker sits beside the attack, never in the number.
const kickerText = l => l.attack==null ? "" : (l.kickers||[]).map(k=>` + ${k.die}`).join("");
const attackWithKicker = l => attackText(l.attack) + esc(kickerText(l));
const priceText = d => typeof d.cost==="number" && d.cost>0 ? `${d.cost.toLocaleString("en-US")}${CR}` : "";
const titleCase = s => String(s||"").replace(/^./, c=>c.toUpperCase());
// ── The catalog browser (W4) ─────────────────────────────────────────
// A modal like the spell picker (Decisions 111–112): search, a group filter,
// "what I can afford", a sort, and every number Loadout would show, before
// Add or Buy. The numbers are Engine.catalogLine(), the same reader Loadout's
// rows use, so the two can't disagree. S.loPick keeps the filters while the
// modal is open; a click on a row (not its buttons) opens its details.
function catalogGroups(kind){
  const R = D.armorRules||{};
  // The Body Shop (Decision 357): the parts, in the data's groups. Each item is a part's id; its numbers come from Engine.catalogLine.
  if (kind==="cyberware"){
    const parts = Engine.cyberwareCatalog();
    return (((D.cyberwareRules||{}).catalogGroups)||[]).map(g=>({ id:g.id, label:g.name, note:"", items:parts.filter(p=>p.group===g.id) })).filter(g=>g.items.length);
  }
  if (kind==="gear") return (D.equipmentCategories||[]).map(c=>({ id:c.id, label:c.name, note:c.note||"", items:(D.equipment||[]).filter(e=>e.category===c.id) }))
    .filter(g=>g.items.length);
  if (kind==="weapons"){
    const known = new Set((D.weaponCategories||[]).map(c=>c.id));
    return (D.weaponCategories||[]).map(c=>({ id:c.id, label:c.name, note:c.note||"", words:c.searchWords||[], items:D.weapons.filter(w=>w.category===c.id) }))
      .concat([{ id:"other", label:"Other", items:D.weapons.filter(w=>!known.has(w.category)) }]).filter(g=>g.items.length);
  }
  const slots = [...new Set(D.armor.map(a=>a.slot||"body"))];
  return slots.flatMap(slot => slot==="body"
    ? Object.keys(R.coverageLocations||{}).map(cov=>({ id:`cov:${cov}`, label:(R.coverageNames||{})[cov]||titleCase(cov),
        items:D.armor.filter(a=>(a.slot||"body")==="body" && (a.coverage||R.defaultCoverage)===cov) }))
    : [{ id:`slot:${slot}`, label:(R.slotNames||{})[slot]||titleCase(slot), items:D.armor.filter(a=>a.slot===slot) }]).filter(g=>g.items.length);
}
const CATALOG_SORTS = {
  weapons: [["book","Book order"],["price","Price, low to high"],["-price","Price, high to low"],["-damage","Damage, high to low"],["name","Name"]],
  armor:   [["book","Book order"],["price","Price, low to high"],["-price","Price, high to low"],["-integrity","Durability, high to low"],["name","Name"]],
  gear:    [["book","Book order"],["price","Price, low to high"],["-price","Price, high to low"],["name","Name"]],
  cyberware: [["book","Book order"],["price","Price, low to high"],["-price","Price, high to low"],["name","Name"]]
};
function catalogMatches(ch, kind){
  const st = S.loPick || {}, k = String(st.q||"").toLowerCase().trim();
  const rows = catalogGroups(kind).filter(g=>!st.group || g.id===st.group)
    .flatMap(g=>g.items.map(d=>({ g, l: Engine.catalogLine(ch, kind, d.id) }))).filter(x=>x.l);
  // Decision 405: a category's words (PT56) show all its weapons, matched as a skill's are.
  const byWord = x => Engine.wordFinds(x.g.words, k);
  const hit = x => !k || byWord(x) || [x.l.name, x.g.label, x.l.skill&&x.l.skill.name, x.l.style, x.l.damageType, x.l.quality,
    ...(x.l.tags||[]), ...(x.l.features||[]), x.l.flavorLine, x.l.itemNotes, x.l.spellName, x.l.material, x.l.categoryName, x.l.effect].filter(Boolean).join(" ").toLowerCase().includes(k);
  const list = rows.filter(x=>hit(x) && (!st.afford || x.l.buy.ok));
  const key = { price: x=>x.l.price==null?Infinity:x.l.price, damage: x=>x.l.damage==null?-Infinity:x.l.damage,
                integrity: x=>x.l.integrityMax||0, name: x=>x.l.name.toLowerCase() };
  const sort = st.sort||"book", desc = sort[0]==="-", f = key[sort.replace(/^-/,"")];
  if (f) list.sort((a,b)=>{ const x=f(a), y=f(b); return (x<y?-1:x>y?1:0)*(desc?-1:1); });
  return { list, total: rows.length };
}
// A grenade's column as printed (0460): what each explosion on the throw adds,
// and the check that gets you clear. Read out, never applied.
const escalationText = l => l.escalation ? `On a 10: ${Object.entries(l.escalation).map(([k,v])=>`${k} ${v}`).join(" · ")}.` : null;
const defenseText = l => l.defense ? `Defense ${l.defense}` : null;
const perPurchase = l => l.chargesMax ? `${l.chargesMax} charges${l.startsEmpty?" (sold empty)":""}` : l.pack>1 ? `${l.pack} ${esc(l.unit||"")}s` : l.unit ? `1 ${esc(l.unit)}` : "1";
// Q10 (PT27): a weapons column that prints "—" on every row of the list as it stands isn't drawn. The columns follow the
// list (a search, a section, "what I can afford"), never the kind, so a search that leaves only guns brings RoF back.
const weaponReach = l => !!(l.reach || l.range || l.radius || l.parry || l.defense);
const WEAPON_BLANK = { Range: l=>!weaponReach(l), RoF: l=>!l.rof, "Cap.": l=>!l.capacity };
function weaponDrop(list){ return Object.keys(WEAPON_BLANK).filter(k=>list.length && list.every(x=>WEAPON_BLANK[k](x.l))); }
const weaponBlank = drop => Object.fromEntries((drop||[]).map(k=>[k, true]));
function catalogCellsHtml(kind, l, drop){
  if (kind==="cyberware")
    return `<td class="num" data-k="Energy">${l.energy ? `${l.energy}${l.draws==="use" ? " per use" : ""}` : "—"}</td>
      <td class="num" data-k="SAN">${esc(l.san || "—")}</td>
      <td data-k="What it does">${esc(l.effect || "—")}${l.playerNote ? `<div class="sub">${esc(l.playerNote)}</div>` : ""}</td>`;
  if (kind==="gear")
    return `<td data-k="Notes">${esc(l.itemNotes||"—")}${l.spell?`<div class="sub">${esc(l.spell.name)}: ${esc(tnth(l.spell))}, ${esc(l.spell.effect)}</div>${spellFlagHtml(Engine.spellById(l.spell.id))}`:""}</td>
      <td class="num" data-k="Comes as">${perPurchase(l)}</td>`;
  if (kind==="weapons"){
    const range = [l.reach ? `Reach ${l.reach}` : l.range, l.radius ? `Radius ${l.radius}` : null, l.parry ? `Parry ${l.parry}` : null, defenseText(l)].filter(Boolean).join(" · ");
    const gone = weaponBlank(drop);
    return `<td class="num" data-k="Attack">${attackText(l.attack)}${l.acc?`<div class="sub">+${l.acc} ACC Single</div>`:""}${l.skill&&!l.skill.trained?`<div class="sub">untrained</div>`:""}</td>
      <td class="num" data-k="Damage">${l.damage!=null?l.damage:esc(l.damageFormula||"—")}${l.damage!=null&&l.damageFormula?`<div class="sub">${esc(l.damageFormula)}</div>`:""}</td>
      ${gone.Range?"":`<td data-k="Range">${esc(range||"—")}</td>`}${gone.RoF?"":`<td class="num" data-k="RoF">${esc(l.rof||"—")}</td>`}${gone["Cap."]?"":`<td class="num" data-k="Cap.">${esc(l.capacity||"—")}</td>`}`;
  }
  const res = l.resAgainst.map(titleCase).join(", ");
  return l.slot==="body"
    ? `<td class="num" data-k="PROT">${esc(l.prot||"—")}</td><td class="num" data-k="RES">+${l.res}${res?`<div class="sub">${esc(res)}</div>`:""}</td>
       <td class="num" data-k="Durability">${l.integrityMax}</td><td class="num" data-k="Mods">${l.mods==null?"—":l.mods}</td>`
    : `<td colspan="4" class="sub">${esc(l.features.join(" · ")||"—")}</td>`;
}
function catalogResultsHtml(ch, kind){
  const { list } = catalogMatches(ch, kind), open = (S.loPick||{}).open;
  if (!list.length) return `<p class="step-note">Nothing in the catalog matches that.</p>`;
  const drop = kind==="weapons" ? weaponDrop(list) : [];
  const head = kind==="weapons" ? ["Weapon","Attack","Damage","Range","RoF","Cap."].filter(h=>!drop.includes(h)) : kind==="gear" ? ["Item","Notes","Comes as"] : kind==="cyberware" ? ["Part","Energy","SAN","What it does"] : ["Armor","PROT","RES","Durability","Mods"];
  const cols = head.length + 2;
  return `<table class="ref cat-results"><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}<th>Price</th><th></th></tr></thead><tbody>` +
    list.map(({ g, l })=>{
      const sub = kind==="weapons"
        ? [g.label, l.skill&&l.skill.name, l.style, l.damageType&&l.damageType!=="Normal"?l.damageType:null]
        : kind==="gear" ? [g.label, l.material, l.spellName?`Holds ${l.spellName}`:null, l.action?`${l.action} Action`:null]
        : kind==="cyberware" ? [l.categoryName, l.locationName, l.goesIn?`Goes in ${l.goesIn}`:null, l.max?`Up to ${l.max}`:null]
        : [g.label, l.quality, ...(l.slot==="body"?l.features:[])];
      const det = [l.flavorLine, l.weaponNotes, kind==="weapons"?escalationText(l):null, g.note].filter(Boolean);
      return `<tr class="catrow${open===l.id?" open":""}" data-catrow="${esc(l.id)}">
        <td><button type="button" class="catopen opens" data-catopen="${esc(l.id)}" aria-expanded="${open===l.id}"><b>${esc(l.name)}</b></button><div class="sub">${esc([...new Set(sub.filter(Boolean))].join(" · "))}</div>${
          kind!=="armor" && (l.tags||[]).length+(l.features||[]).length?`<div class="tags">${tagChipsHtml([...new Set([...(l.tags||[]), ...(l.features||[])])])}</div>`:""}${l.add && !l.add.ok ? `<div class="why">${esc(l.add.why)}</div>` : l.buy.ok||l.price==null?"":`<div class="why">${esc(l.buy.why)}</div>`}</td>
        ${catalogCellsHtml(kind, l, drop)}
        <td class="num" data-k="Price">${priceText({cost:l.price})||esc(l.costText||"—")}${l.availability?`<div class="sub">${esc(l.availability)}</div>`:""}</td>
        <td class="cat-act"><button class="btn sm" data-catadd="${esc(l.id)}" ${l.add && !l.add.ok ? `disabled title="${esc(l.add.why)}"` : `title="Add it without paying: found, issued, or already bought"`} aria-label="Add ${esc(l.name)}">Add</button>
          <button class="btn sm" data-catbuy="${esc(l.id)}" ${l.buy.ok?"":"disabled"} title="${esc(l.buy.ok?`Pay ${priceText({cost:l.price})} from your Çredits`:l.buy.why)}" aria-label="Buy ${esc(l.name)}">Buy</button></td></tr>
      <tr class="cat-detail" ${open===l.id?"":"hidden"}><td colspan="${cols}">${det.length?det.map(t=>`<p>${esc(t)}</p>`).join(""):"<p>No notes in the catalog.</p>"}</td></tr>`;
    }).join("") + `</tbody></table>`;
}
function catalogStatusHtml(ch, kind){
  const { list, total } = catalogMatches(ch, kind);
  return `Showing <b>${list.length}</b> of ${total} · You have <b>${(n=>(n<0?"−":"")+Math.abs(n).toLocaleString("en-US"))(Number(ch.trackers.credits.current)||0)}${CR}</b>`;
}
function catalogPickerHtml(ch, kind){
  const st = S.loPick;
  const opt = (v,l,sel)=>`<option value="${esc(v)}" ${sel?"selected":""}>${esc(l)}</option>`;
  return `<div class="spell-pick cat-pick"><div class="pick-head"><div class="hitrow">
      <input type="search" data-catq value="${esc(st.q)}" placeholder="${kind==="gear"?"Search name, notes, spell":kind==="cyberware"?"Search name, kind, what it does":"Search name, tags, skill"}" aria-label="Search the catalog">
      <select data-catf="group" aria-label="Section">${opt("",kind==="armor"||kind==="cyberware"?"Every kind":"Every section",!st.group)}${catalogGroups(kind).map(g=>opt(g.id,g.label,st.group===g.id)).join("")}</select>
      <select data-catf="sort" aria-label="Sort">${CATALOG_SORTS[kind].map(([v,l])=>opt(v,l,(st.sort||"book")===v)).join("")}</select>
      <label class="check"><input type="checkbox" data-catafford ${st.afford?"checked":""}> What I can afford</label>
    </div><p class="pick-status" data-catstatus aria-live="polite">${catalogStatusHtml(ch, kind)}</p>${kind==="cyberware" && (D.cyberwareRules||{}).catalogNote ? `<p class="step-note" data-cycatnote>${esc(D.cyberwareRules.catalogNote)}</p>` : ""}</div>
    <div data-catresults>${catalogResultsHtml(ch, kind)}</div></div>`;
}
function loadoutAddHtml(kind){
  const what = { armor:"armor", weapons:"weapons", gear:"equipment" }[kind];
  return `<div class="lo-add">
    <button class="btn sm primary" data-lobrowse="${kind}">Browse the ${what} catalog</button>
    ${kind==="gear" ? `<button class="btn sm" data-rowadd="gear">+ Your own</button>`
      : `<button class="btn sm" data-locustom="${kind}">+ Custom ${kind==="armor"?"armor":"weapon"}</button>`}</div>`;
}
// W70: a custom row the player has named reads folded, like a catalog line;
// Edit opens it and Done folds it. It's view state, never saved: S.loOpen
// holds the row objects open this visit, so it follows a row when one above
// it goes, and a fresh S (another character, a reload) folds every named row.
// A row drawn open stays open until Done, so naming it doesn't fold it away.
// An undo replaces the rows with clones (diffChar's same-length "set"), so
// open rows fold, the way a reload folds them (Ken, 2026-10-23).
// The name to read defaults to the row's `name`; the Grimoire's own spells
// pass their panel's first column (E3, Decision 286).
function loOpen(e, name){
  if (!e || typeof e!=="object") return true;
  if (!S.loOpen) S.loOpen = new WeakSet();
  if (S.loOpen.has(e)) return true;
  if (String((arguments.length>1 ? name : e.name)||"").trim()) return false;
  S.loOpen.add(e);
  return true;
}
const loDoneHtml = (kind, i, e) => `<button class="btn sm" data-lodone="${kind}|${i}" ${String(e.name||"").trim()?"":"hidden"}>Done</button>`;
const loEditHtml = (kind, i, name) => `<button class="btn sm" data-loedit="${kind}|${i}" aria-label="Edit ${esc(name)}">Edit</button>`;
// ── Gear (W17 + W27, Decision 121) ───────────────────────────────────
// Catalog rows count what you carry: a consumable says how many and takes
// one off with Use one; a charged Talisman shows its charges; an inscribed
// object names the spell it holds, from the book when the book has it. Your
// own rows are the typed table they always were.
// Admin's half of a write-in archetype (Decision 153): its name, description,
// Other's words, traits and vulnerabilities. Classification stays as locked,
// since changing it would strand bought Advantages (plan §4). Each edit is
// one logged change.
// A specialization and what it asked for at creation, set on a locked sheet
// (Decision 200): a Vampire saved before its Bloodlines were written has
// none. The wizard's own blocks, each change one logged commit.
function adminArchChoicesHtml(ch){
  return adminOriginHtml(ch) + adminSpecHtml(ch);
}
// Decision 342: Admin sets or clears the Origin, for any archetype whose data has one.
function adminOriginHtml(ch){
  const opts = Engine.originOptions(ch);
  if (!opts || !opts.length) return "";
  const label = Engine.archetype(ch).origin.label || "Origin", cur = Engine.originChosen(ch), curId = cur ? cur.id : "";
  return `<div class="trk"><h2>${esc(label)}</h2>
    <select data-admin-origin aria-label="${esc(label)}"><option value="">— none —</option>${opts.map(o=>`<option value="${esc(o.id)}" ${curId===o.id?"selected":""}>${esc(o.name)}</option>`).join("")}${cur && cur.missing ? `<option value="${esc(cur.id)}" selected>${esc(cur.name)}</option>` : ""}</select></div>`;
}
// Decision 342: "How did magic find you?", the three Origins as buttons, for a locked character who hasn't chosen.
function originAskHtml(ch, a){
  const opts = Engine.originOptions(ch);
  return `<div class="origin-ask" role="group" aria-labelledby="origin-ask-h"><p class="step-note" id="origin-ask-h"><b>${esc(copy("originAsk"))}</b></p>
    <div class="origin-ask-row">${opts.map(o=>`<button class="btn origin-opt" data-origin-pick="${esc(o.id)}"><b>${esc(o.name)}</b>${o.motto?` <small>${esc(o.motto)}</small>`:""}</button>`).join("")}</div></div>`;
}
function adminSpecHtml(ch){
  const a = Engine.archetype(ch), spec = a && a.specialization;
  if (!a || !spec || !(spec.options||[]).length || Engine.specializationNeed(ch) > 1) return "";
  const cur = Engine.specializationIds(ch)[0] || "";
  return `<div class="trk"><h2>${esc(spec.label||"Specialization")}</h2>
    <select data-admin-spec aria-label="${esc(spec.label||"Specialization")}"><option value="">— none —</option>${spec.options.map(o=>`<option value="${esc(o.id)}" ${cur===o.id?"selected":""}>${esc(o.name)}</option>`).join("")}</select>
    <span class="sub">Changing it clears what the old one asked for, and Base Powers placed in its powers.</span></div>`
    + `<div class="admin-arch">${optionChoicesHtml(ch)}${basePowersHtml(ch, a, false)}</div>`;
}
// Admin's pools (Decision 313, JQ14) while Uses another pool is ticked: a name and Remove per pool, then Add while fewer than four.
// Each row is keyed by its id, and Remove deletes the pool's count with it, in the one change.
function adminPoolsHtml(ch){
  const pools = Engine.poolsOf(ch);
  return `<div class="sect" role="heading" aria-level="2">Pools</div>` + pools.map(p=>`<div class="pick wi-row">
      <label class="field"><span>Name</span><input type="text" data-admin-pool="${esc(p.id)}" value="${esc(p.name)}" maxlength="40"></label>
      <button class="btn sm danger" data-admin-poolrm="${esc(p.id)}" aria-label="Remove this pool">remove</button></div>`).join("") +
    (pools.length<4 ? `<button class="btn sm" data-admin-pooladd>+ Add a pool</button>` : "");
}
function adminWriteInHtml(ch){
  const opts = Engine.writeInOptions(ch);
  if (!opts) return "";
  const w = ch.archetypeChoices.writeIn, cls = Engine.classification(ch);
  const poolsOn = opts.mechanics.some(m=>m.id==="pools" && m.on);
  const rows = (key, noun) => (Array.isArray(w[key]) ? w[key] : []).map((r, i)=>`<div class="pick wi-row">
      <label class="field"><span>${esc(noun)} name</span><input type="text" data-admin-wirow="${key}|${i}|name" value="${esc(r && r.name)}"></label>
      <label class="field"><span>What it does</span><textarea rows="2" data-admin-wirow="${key}|${i}|description">${esc(r && r.description)}</textarea></label>
      <button class="btn sm danger" data-admin-wirm="${key}|${i}">remove</button></div>`).join("") +
    `<button class="btn sm" data-admin-wiadd="${key}">+ Add a ${esc(noun.toLowerCase())}</button>`;
  return `<div class="sect" role="heading" aria-level="2">Written-in archetype</div>
    <label class="field"><span>What they are</span><input type="text" data-admin-wi="name" value="${esc(w.name)}"></label>
    <label class="field"><span>Description</span><textarea rows="2" data-admin-wi="description">${esc(w.description||"")}</textarea></label>
    ${cls && cls.writeIn ? `<label class="field"><span>${esc(cls.name)}: in their words</span><input type="text" data-admin-wi="classificationText" value="${esc(w.classificationText)}"></label>` : ""}
    <p class="step-note">Classification: <b>${esc(cls ? cls.name : "none")}</b>. It stays as it was at lock.</p>
    ${poolsOn ? adminPoolsHtml(ch) : ""}
    ${sheetLine("powersOnCharacter")}
    <div class="sect" role="heading" aria-level="2">Baseline traits</div>${rows("traits", "Trait")}
    <div class="sect" role="heading" aria-level="2">Vulnerabilities</div>${rows("vulnerabilities", "Vulnerability")}`;
}

// The character's own powers (Decisions 153, 154, 194). In play a power reads
// as written, with its rank: its name, uses and effect change by Improve, for
// the IP the GM names; its rank rises on Progression; and Add power costs a
// new power's price. Each is the change and its spend, one Undo. Admin edits
// the words in place, adds a power free and removes one (its IP stays spent).
// Notes are the player's, always.
function powerFieldsHtml(attr, p, uses){
  const v = k => p ? esc(p[k]) : "";
  return `<div class="wi-pair">
      <label class="field"><span>Name</span><input type="text" ${attr("name")} value="${v("name")}"></label>
      <label class="field"><span>Uses</span><input type="text" list="power-uses" ${attr("uses")} value="${v("uses")}" placeholder="SFR, TOL, a Kicker die…"></label>
    </div>
    <label class="field"><span>Effect</span><textarea rows="2" ${attr("effect")}>${v("effect")}</textarea></label>`;
}
// `priced`: the cost is fixed, so only the journal note is asked (Add power
// in play, Decision 194).
function powerCostHtml(attr, free, priced){
  const note = `<label class="field"><span>Note for the IP journal</span><input type="text" ${attr("note")}></label>`;
  if (priced) return note;
  return `<div class="wi-pair">
      <label class="field"><span>${free?"IP cost (blank for none)":"IP cost"}</span><input type="text" inputmode="numeric" pattern="[0-9]*" ${attr("cost")} placeholder="${free?"0":""}"></label>
      ${note}
    </div>`;
}
// One written power: its fields and Remove on Admin; in play its words, its
// rank and Improve (Decision 154). The Character tab draws a custom power of
// an archetype with no powers panel with this too (Decision 216).
function powerCardHtml(p, uses){
  const notes = `<label class="field"><span>Notes</span><input type="text" data-pwedit="${esc(p.id)}|notes" value="${esc(p.notes)}"></label>`;
  return S.admin
    ? `<div class="pick wi-row">${powerFieldsHtml(k=>`data-pwedit="${esc(p.id)}|${k}"`, p, uses)}${notes}
        <button class="btn sm danger" data-pwdel="${esc(p.id)}" aria-label="Remove ${esc(p.name||"this power")}">Remove</button></div>`
    : `<div class="pick wi-row pw-card"><div class="head"><h2>${esc(p.name)||"Unnamed power"} <span class="chip">rank ${p.rank}</span></h2>${p.uses?`<span class="cost">uses ${esc(p.uses)}</span>`:""}
        <button class="btn sm" data-pwimprove="${esc(p.id)}">Improve</button></div>
        <div class="desc">${esc(p.effect)||"No effect written."}</div>${notes}</div>`;
}
function powersPanelHtml(ch){
  const powers = Engine.archetypeContent(ch).powers.filter(p=>p.custom), wi = Engine.writeInOptions(ch);
  const uses = wi ? wi.powerUses : [], ip = Engine.ipState(ch);
  let h = `<datalist id="power-uses">${uses.map(u=>`<option value="${esc(u)}">`).join("")}</datalist>`;
  h += powers.map(p=>powerCardHtml(p, uses)).join("");
  if (!powers.length) h += `<p class="step-note">No powers yet.</p>`;
  h += `<details class="group pw-add"><summary>Add a power</summary><div class="ref-body">
    ${powerFieldsHtml(k=>`data-pwnew="${k}"`, null, uses)}${powerCostHtml(k=>`data-pwnew="${k}"`, S.admin, !S.admin)}
    <p class="step-note">${esc(S.admin ? copy("powerAddAdminNote") : copy("powerAddNote").replace("{cost}", D.ip.powerIncreaseCost.newPower))} You have ${numText(ip.available)} IP.</p>
    <button class="btn" data-pwadd-go>Add power</button></div></details>`;
  return h;
}
// Improve: the power's words as they stand, to rewrite, and what it costs.
function openImprovePower(ch, id){
  const p = (ch.powers||[]).find(x=>x && x.id===id); if (!p) return;
  const wi = Engine.writeInOptions(ch), uses = wi ? wi.powerUses : [];
  openModal({ title:`Improve ${p.name||"this power"}`,
    html:`${powerFieldsHtml(k=>`data-pwimp="${k}"`, p, uses)}${powerCostHtml(k=>`data-pwimp="${k}"`, false)}
      <p class="step-note">${esc(copy("powerImproveNote"))} You have ${numText(Engine.ipState(ch).available)} IP.</p>`,
    foot:`<button class="btn primary" data-pwimp-go>Improve</button><button class="btn" data-modalclose>Cancel</button>`,
    bind(body, foot){
      foot.querySelector("[data-pwimp-go]").onclick=()=>{
        const input = {};
        body.querySelectorAll("[data-pwimp]").forEach(el=>{ input[el.dataset.pwimp] = el.value; });
        // A refusal leaves the form as typed: try it on a copy first.
        const r = Engine.improvePower(clone(ch), id, input);
        if (!r.ok) { notice(r.why); return; }
        closeModal();
        commit("power", `Improved ${input.name.trim()} (${r.cost} IP)`, ()=>{ Engine.improvePower(ch, id, input); });
      };
    } });
}

// Decision 248 and 341: a gear row's In use box and, while it's ticked, the words of what it gives.
const inUseBoxHtml = l => l.gives.length ? `<label class="check"><input type="checkbox" data-inuse="${l.index}" ${l.inUse?"checked":""}> In use</label>` : "";
const givesLineHtml = l => l.gives.length && l.inUse ? `<div class="lo-sub" data-inuseline>${esc(l.gives.join(" · "))}</div>` : "";
// Decision 341: what a written-in row's Spellcasting pick stores, as the `on` the engine takes ("glyph:Fire"), or "".
const spellModOn = m => { const k = m && ["domain", "glyph", "discipline"].find(x=>m[x]); return k ? `${k}:${m[k][0]}` : ""; };
// An open written-in gear row's Spellcasting picks (Decision 341): what it changes, by how much, for which spells. Each
// is one audited commit through Engine.setGearSpellMod; By and For wait for a choice in Changes. The sign is the
// engine's to store, so By shows a size with the sign beside it.
// Ken's ruling on PR 469: the line shows only where there are spells to change (a Grimoire, which "Uses magic" turns on),
// or on a row that already carries a modifier, so it can be cleared.
function gearSpellRowHtml(l, casts){
  if (!casts && !l.spellMod) return "";
  
  const i = l.index, m = l.spellMod, C = Engine.spellModChoices(), on = spellModOn(m);
  const opt = (v, name, cur) => `<option value="${esc(v)}" ${v===cur?"selected":""}>${esc(name)}</option>`;
  const group = (label, kind) => C[kind].length ? `<optgroup label="${esc(label)}">${C[kind].map(c=>opt(`${kind}:${c.id}`, c.name, on)).join("")}</optgroup>` : "";
  const known = !on || ["domain", "glyph", "discipline"].some(k=>on.startsWith(k+":") && C[k].some(c=>on===`${k}:${c.id}`));
  return `<tr class="lo-picks" data-gearspell-row="${i}"><td colspan="${GEAR_COLS.length+1}"><div class="hitrow" role="group" aria-label="Spellcasting">` +
    `<span class="hitnote">Spellcasting</span>` +
    `<label class="field"><span>Changes</span><select data-gearspell="${i}|to">${opt("", "—", m ? m.to : "")}${[["tn", "TN"], ["th", "TH"], ["hits", "Hits"]].map(([v, n])=>opt(v, n, m ? m.to : "")).join("")}</select></label>` +
    `<label class="field"><span>By</span><span class="lo-sign" aria-hidden="true">${m && m.to==="hits" ? "+" : "−"}</span><input type="number" min="1" step="1" class="lo-by" data-gearspell="${i}|amount" value="${m ? Math.abs(m.amount) : ""}" ${m ? "" : "disabled"}></label>` +
    `<label class="field"><span>For</span><select data-gearspell="${i}|on" ${m ? "" : "disabled"}>${opt("", "Any spell", on)}${known ? "" : opt(on, on.slice(on.indexOf(":")+1), on)}${group("Domain", "domain")}${group("Glyph", "glyph")}${group("Discipline", "discipline")}</select></label>` +
    (m ? inUseBoxHtml(l) : "") +
    `</div><span class="hitnote" data-gearspellnote>${esc(copy("gearSpellNote"))}</span></td></tr>`;
}
function gearRowsHtml(ch){
  const lines = (ch.gear||[]).map((e,i)=>Engine.gearLine(ch,i)).filter(Boolean);
  const cat = lines.filter(l=>!l.custom), mine = lines.filter(l=>l.custom);
  // A caster: a Grimoire, or a TOL tracker that declares the Cascade. An NCI's TOL (Decision 348) isn't casting.
  const tolP = Engine.tolLeft(ch) ? Engine.archPanels(ch).find(x=>x.tol===true) : null;
  const casts = !!(Engine.grimoire(ch).panel || (tolP && tolP.overMax==="cascade"));
  const own = mine.filter(l=>loOpen(ch.gear[l.index])), folded = mine.filter(l=>!own.includes(l));
  let h = "";
  if (cat.length || folded.length) h += `<div class="lo-gear">` + cat.map(l=>{
    if (l.missing) return `<div class="lo-gear-row"><div class="lo-gear-name"><b>${esc(l.name)}</b> <span class="chip pain">${esc(copy("orphanChip"))}</span></div>
      <div class="lo-gear-ctl"></div><input type="text" data-lonote="gear|${l.index}" value="${esc(l.notes)}" aria-label="notes">
      <button class="x" data-lorm="gear|${l.index}" title="Remove" aria-label="Remove ${esc(l.name)}">✕</button></div>`;
    const sub = [l.categoryName, l.material, l.action?`${l.action} Action`:null, l.itemNotes].filter(Boolean);
    const count = l.charges
      ? `<span class="gear-count${l.charges.left?"":" empty"}">${l.charges.left}<small>/${l.charges.max} charges</small></span>
         <button class="btn sm" data-gearcharge="${l.index}" ${l.charges.left?"":"disabled"}>Use a charge</button>
         <button class="btn sm" data-gearrecharge="${l.index}" ${l.charges.used?"":"disabled"}>Recharged</button>`
      : l.roundsLeft!=null
      ? `<span class="gear-count">${l.roundsLeft}<small> ${esc(l.countUnit)}${l.roundsLeft===1?"":"s"} left</small></span>
         <button class="btn sm" data-gearuse="${l.index}">Drop</button>`
      : l.consumable
      ? `<span class="gear-count">×${l.qty}${l.unit?` <small>${esc(l.unit)}${l.qty===1?"":"s"}</small>`:""}</span>
         <button class="btn sm" data-gearuse="${l.index}">Use one</button><button class="btn sm" data-gearplus="${l.index}" aria-label="One more ${esc(l.name)}">+1</button>`
      : l.qty>1 ? `<span class="gear-count">×${l.qty}</span>` : "";
    const inUse = inUseBoxHtml(l), gives = givesLineHtml(l);
    const spell = l.spell ? `<div class="lo-sub">Holds <b>${esc(l.spell.name)}</b> (${esc(tnth(l.spell))}): ${esc(l.spell.effect)}</div>${spellFlagHtml(Engine.spellById(l.spell.id))}`
                : l.spellName ? `<div class="lo-sub">Holds ${esc(l.spellName)}</div>` : "";
    return `<div class="lo-gear-row"><div class="lo-gear-name"><b>${esc(l.name)}</b><div class="lo-sub">${esc(sub.join(" · "))}</div>${gives}${(l.tags||[]).length?`<div class="tags">${tagChipsHtml(l.tags)}</div>`:""}${spell}</div>
      <div class="lo-gear-ctl">${count}${inUse}</div>
      <input type="text" data-lonote="gear|${l.index}" value="${esc(l.notes)}" placeholder="notes" aria-label="${esc(l.name)} notes">
      <button class="x" data-lorm="gear|${l.index}" title="Remove" aria-label="Remove ${esc(l.name)}">✕</button></div>`;
  }).join("") + folded.map(l=>`<div class="lo-gear-row"><div class="lo-gear-name"><b>${esc(l.name)}</b>${l.type?`<div class="lo-sub">${esc(l.type)}</div>`:""}${givesLineHtml(l)}</div>
      <div class="lo-gear-ctl">${inUseBoxHtml(l)}${loEditHtml("gear", l.index, l.name)}</div>
      <input type="text" data-lonote="gear|${l.index}" value="${esc(l.notes)}" placeholder="notes" aria-label="${esc(l.name)} notes">
      <button class="x" data-rowdel="gear|${l.index}" title="Remove" aria-label="Remove ${esc(l.name)}">✕</button></div>`).join("") + `</div>`;
  if (own.length){
    h += `<div class="lo-scroll"><table class="edit"><thead><tr>${GEAR_COLS.map(c=>`<th>${esc(c)}</th>`).join("")}<th></th></tr></thead>` +
      own.map(l=>{ const r=ch.gear[l.index];
        return `<tbody data-gearrow="${l.index}"><tr>` + GEAR_COLS.map(c=>`<td><input type="text" data-cell="gear|${l.index}|${esc(c)}" value="${esc(r[c]||"")}" aria-label="${esc(c)}"></td>`).join("") +
          `<td class="rm lo-btns">${loDoneHtml("gear", l.index, r)}<button class="x" data-rowdel="gear|${l.index}" title="remove row">✕</button></td></tr>${gearSpellRowHtml(l, casts)}</tbody>`; }).join("") + `</table></div>`;
  }
  if (!lines.length) h += `<p class="step-note">Nothing carried yet.</p>`;
  return h + loadoutAddHtml("gear");
}
// Decision 248: what a worn piece or a tool in use added to a weapon's line, one sub line each.
// A power's marks on a weapon line (Decision 292): a stopped power is a conditional line, a running one a plain line.
const condLinesHtml = l => (l.conditional||[]).map(c=>`<div class="lo-sub${c.running?"":" nat-cond"}">${esc(c.text)}</div>`).join("");
const bonusLinesHtml = (l, to) => (l.bonuses||[]).filter(b=>b.to===to).map(b=>`<div class="lo-sub">+${b.amount} from ${esc(b.from)}</div>`).join("");
// Decision 263: the kicker a Major puts beside the attack, with the die it grows to while a condition holds.
const kickerLinesHtml = l => (l.kickers||[]).map(k=>`<div class="lo-sub">${esc(k.die)} from ${esc(k.from)}</div>` +
  (k.instead||[]).map(x=>`<div class="lo-sub">${esc(x.die)} instead ${esc(x.whenText)}</div>`).join("")).join("");
// Decision 263: the held Majors that can go on one weapon or armor row, a box each, ticked while it is on this one.
// One that is on another row is unticked and says where; ticking it moves it.
function majorsLineHtml(ch, kind, index){
  const e = (ch[kind]||[])[index];
  if (!e || typeof e!=="object") return "";
  const piece = kind==="armor" ? Engine.armorState(ch).pieces.find(p=>p.index===index) : null;
  if (kind==="weapons" && Engine.weaponLine(ch, index).missing) return "";
  const mine = Engine.majorRows(ch).filter(r=>{
    if (r.follows || r.kind!==kind) return false;
    const row = ((D.milestones.majorGeneral||[]).find(m=>m.id===r.id)||{}).row||{};
    return !(row.catalog && (e.custom || !e.id)) && !(row.slot && (!piece || piece.slot!==row.slot));
  });
  if (!mine.length) return "";
  const name = kind==="weapons" ? Engine.weaponLine(ch, index).name : piece.name;
  return `<div class="lo-upgrades lo-majors" role="group" aria-label="Majors on ${esc(name)}"><span class="lo-sub">Majors</span>${mine.map(r=>
    `<label class="check"><input type="checkbox" data-majorrow="${kind}|${index}|${esc(r.id)}" ${r.index===index?"checked":""}> ${esc(r.name)}</label>${
      r.index!=null && r.index!==index ? `<span class="hitnote">on ${esc(r.rowName)}</span>` : ""}`).join("")}</div>`;
}
// W16: the magazine, where a weapon line is drawn (Loadout and Main). One
// button per rate of fire the weapon has, each spending that mode's rounds
// (0530), and Reload. A weapon whose capacity doesn't read shows it as text.
// PT29: a counted weapon shows how many you carry and Throw instead, then any capacity typed in words; `more` (Loadout) adds +1.
function roundsHtml(l, capacityText, more){
  if (l.count!=null){
    const name = esc(l.name||"weapon");
    return `<span class="rounds${l.count===0?" empty":""}">×${l.count}</span>
    <span class="fire"><button class="btn sm" data-throw="${l.index}" ${l.count?"":"disabled"} aria-label="Throw one ${name}">Throw</button>${
      more ? `<button class="btn sm" data-restock="${l.index}" aria-label="One more ${name}">+1</button>` : ""}</span>${capacityText?`<div class="lo-sub">${esc(capacityText)}</div>`:""}`;
  }
  const r=l.rounds;
  if (!r) return esc(capacityText||"—");
  const modes = l.fireModes && l.fireModes.length ? l.fireModes : [{ id:"", name:"Fire", rounds:1 }];
  return `<span class="rounds${r.left===0?" empty":""}" title="Rounds left of ${r.max}">${r.left}<small>/${r.max}</small></span>
    <span class="fire">${modes.map(f=>`<button class="btn sm" data-fire="${l.index}|${esc(f.id)}" ${r.left<f.rounds?"disabled":""}
      aria-label="Fire ${esc(f.name)}, ${f.rounds} round${f.rounds===1?"":"s"}" title="${esc(f.name)}: ${f.rounds} round${f.rounds===1?"":"s"}">${esc(f.id||"−1")}</button>`).join("")}
    <button class="btn sm" data-reload="${l.index}" ${r.spent || (l.reloadFrom && l.reloadFrom.swap)?"":"disabled"} title="${esc(reloadTitle(l.reloadFrom))}">Reload</button></span>${
    l.loaded?`<span class="loaded" title="Loaded">${esc(l.loaded.name)}</span>`:""}`;
}
// W30: what Reload takes from, and how much of it is on the sheet.
const plural = (n, unit) => `${n} ${unit||"unit"}${n===1?"":"s"}`;
const reloadTitle = f => !f ? "Fill the magazine"
  : f.kinds>1 ? `Carried: ${f.ammo.join(", ")}${f.parts ? `, ${f.parts} part-used` : ""}`
  : f.carried ? `${f.ammo[0]}: ${plural(f.carried, f.unit)} carried${f.parts ? ` and ${f.parts} part-used` : ""}`
  : f.parts ? `${f.ammo[0]}: ${f.parts} part-used (${f.partRounds.join(" and ")} ${f.countUnit}s)`
  : `You carry no ${f.ammo.join(" or ")}`;
// P9b: what became of the magazine that came out, said in the audit line.
const keptAudit = k => !k ? "" : k.whole ? ", the full mag back on its stack" : `, the old mag kept with ${plural(k.roundsLeft, k.countUnit||"round")}`;
// W40: the audit line for a reload, naming the rounds when a swap loaded them.
const reloadAudit = (name, p) => `${p.swapped ? `Loaded ${name} with ${p.ammo[0]}` : `Reloaded ${name}`} (${p.left}/${p.max})${p.used ? `, −${plural(p.used, p.unit)} of ${p.ammo[0]}` : ""}${
  p.part ? `, from a part-used mag of ${plural(p.part.roundsLeft, p.part.countUnit||"round")}` : ""}${keptAudit(p.kept)}`;
// W40: more than one kind of rounds fits, so Reload asks which. P9b: each
// part-used magazine is a line of its own, and a swap says the old magazine
// comes back (Decision 222).
function reloadChooser(ch, i, name, pre){
  const sw = (D.weaponRules||{}).swap||{};
  const left = pre.left ? `<p class="step-note">${esc(sw.text||"")} ${plural(pre.left, "round")} left in it now.</p>` : "";
  const line = o => o.part!=null
    ? `<div><b>${esc(o.name)}</b> <span class="sub">${plural(o.roundsLeft, o.countUnit)} · part-used</span>${o.tags.length?`<div class="tags">${tagChipsHtml(o.tags)}</div>`:""}</div>
      <button class="btn sm" data-loadpart="${o.part}">Load</button>`
    : `<div><b>${esc(o.name)}</b> <span class="sub">${plural(o.qty, o.unit)} carried${o.loaded?" · in it now":""}</span>${o.tags.length?`<div class="tags">${tagChipsHtml(o.tags)}</div>`:""}</div>
      <button class="btn sm" data-loadammo="${esc(o.id)}">Load</button>`;
  const load = opts=>{
    const p=Engine.reloadWeapon(clone(ch), i, opts);
    closeModal();
    if (!p.ok){ notice(p.why); return; }
    commit("loadout", reloadAudit(name, p), ()=>{ Engine.reloadWeapon(ch, i, opts); });
  };
  openModal({ title:`Load ${name}`, html: `<div class="ammo-pick">${pre.options.map(o=>`<div class="ammo-opt">${line(o)}</div>`).join("")}</div>${left}`,
    foot:`<button class="btn" data-modalclose>Cancel</button>`,
    bind: body=>{
      body.querySelectorAll("[data-loadammo]").forEach(b=>b.onclick=()=>load({ ammo:b.dataset.loadammo }));
      body.querySelectorAll("[data-loadpart]").forEach(b=>b.onclick=()=>load({ part:Number(b.dataset.loadpart) }));
    } });
}
// A sight's ACC is for aimed shots, and a Scope's only at range (Gear), so
// they're listed apart from Single's ACC rather than summed into it.
const aimedHtml = l => (l.aimed||[]).map(a=>`<div class="lo-sub">Aimed${a.when?` ${esc(a.when)}`:""}: +${a.acc} ACC (${esc(a.by.join(", "))}${
  a.instead&&a.instead.length?`, instead of ${esc(a.instead.join(", "))}`:""})</div>`).join("");
function weaponModsHtml(ch, l){
  const u = Engine.weaponModOptions(ch, l.index);
  if (!u || (!u.slots && !l.mods.length)) return "";
  const chips = l.mods.map((m,at)=>`<span class="cond-chip" title="${esc(m.description)}"><b>${esc(m.id)}</b>
    <button class="x" data-wmodrm="${l.index}|${at}" aria-label="Remove ${esc(m.id)}" title="Remove">✕</button></span>`).join("");
  const flagged = (D.weaponModGlossary||[]).filter(g=>g.flagged && l.mods.some(m=>m.id===g.id));
  const slotsFrom = (l.majors||[]).map(m=>{
    const g = ((((D.milestones.majorGeneral||[]).find(x=>x.id===m.id)||{}).row||{}).grants||[]).find(x=>x.type==="modSlots");
    return g ? `<span class="lo-sub">+${g.amount} from ${esc(m.name)}</span>` : "";
  }).join("");
  const slotsText = l.modSlots.over ? `${u.used} of ${u.slots} slot${u.slots===1?"":"s"} used` : `${u.free} of ${u.slots} slot${u.slots===1?"":"s"} free`;
  return `<div class="lo-upgrades"><span class="lo-sub">Mods · ${slotsText}</span>${slotsFrom}${chips}
    ${u.free?`<select data-wmodpick="${l.index}" aria-label="Mod for ${esc(l.name)}"><option value="">Install a mod…</option>${
      u.options.map(o=>`<option value="${esc(o.id)}" ${o.ok?"":"disabled"} title="${esc(o.why||o.description)}">${esc(o.id)} (${o.slots} slot${o.slots===1?"":"s"})${o.ok?"":" — "+esc(o.why)}</option>`).join("")}</select>
    <button class="btn sm" data-wmodadd="${l.index}">Install</button>`:""}</div>${flagged.map(flagHtml).join("")}`;
}
// An open written-in weapon: its typed fields (keystrokes, unaudited) and the
// four picks that change its numbers, each one audited (Decision 247). The old
// free-text `type` shows as a hint until a type is picked.
// The column words. Each header is drawn from its list, and each cell carries its column's word from the same list (`data-k`), which
// labels it where the row is a card (under 900px). A cell with nothing to say is `data-blank`, and a card leaves it out.
const WEAPON_HEAD = ["Weapon","Attack","Damage","Range","RoF","Cap.","Notes",""];
const WEAPON_OPEN_HEAD = [...WEAPON_COLS, "rounds", ""];
const weaponCellHtml = (word, html, cls) => `<td role="cell"${cls?` class="${cls}"`:""} data-k="${esc(word)}"${html==="—"||html===""?" data-blank":""}>${html}</td>`;
function weaponOpenRowHtml(ch, l){
  const r = ch.weapons[l.index], i = l.index;
  const pick = (field, label, opts, cur) => `<label class="field"><span>${label}</span><select data-weaponpick="${i}|${field}"><option value="">—</option>${
    opts.map(o=>`<option value="${esc(o.id)}" ${o.id===cur?"selected":""}>${esc(o.name)}</option>`).join("")}</select></label>`;
  const bands = ((D.weaponRules||{}).rangeBands||[]).map(b=>({ id:b, name:b }));
  const k = WEAPON_OPEN_HEAD;
  return `<tbody data-weaponrow="${i}"><tr role="row">` + WEAPON_COLS.map((c,n)=>weaponCellHtml(k[n], `<input type="text" data-cell="weapons|${i}|${esc(c)}" value="${esc(r[c]||"")}" aria-label="${esc(c)}">`)).join("") +
    weaponCellHtml(k[WEAPON_COLS.length], roundsHtml(l, "", true), "num lo-rounds") +
    weaponCellHtml(k[WEAPON_COLS.length+1], `${loDoneHtml("weapons", i, r)}<button class="x" data-lorm="weapons|${i}" title="Remove" aria-label="Remove ${esc(loName("weapons", i))}">✕</button>`, "rm lo-btns") + `</tr>` +
    `<tr role="row" class="lo-picks"><td role="cell" colspan="${WEAPON_OPEN_HEAD.length}"><div class="hitrow">` +
    pick("category", "Type", D.weaponCategories||[], l.category) +
    pick("damageType", "Damage type", (D.damageTypes||[]).filter(t=>!t.magical), r.damageType) +
    pick("range", "Range", bands, l.range) +
    `<label class="field"><span>ACC</span><input type="number" min="0" step="1" data-weaponpick="${i}|acc" value="${l.accPicked==null?"":l.accPicked}"></label>` +
    // Fire modes (Decision 249): ticks over weaponRules.rofModes, showing what the line fires.
    // A typed RoF from before reads until the first tick, which stores the whole set.
    `<div class="hitrow" role="group" aria-label="Fire modes"><span class="hitnote">Fire modes</span>${
      ((D.weaponRules||{}).rofModes||[]).map(m=>`<label class="check"><input type="checkbox" data-weaponmode="${i}|${esc(m.id)}" ${(l.fireModes||[]).some(f=>f.id===m.id)?"checked":""}> ${esc(m.name)}</label>`).join("")}</div>` +
    (l.typeText ? `<span class="hitnote" data-weapontypehint>You wrote "${esc(l.typeText)}". Pick a type to give it an attack.</span>` : "") +
    (l.rof && !(l.fireModes||[]).length ? `<span class="hitnote" data-weaponrofhint>You wrote "${esc(l.rof)}". Tick its fire modes to give it fire buttons.</span>` : "") +
    `</div>${majorsLineHtml(ch, "weapons", i)}</td></tr></tbody>`;
}
function weaponRowsHtml(ch){
  const lines = ch.weapons.map((e,i)=>Engine.weaponLine(ch,i)).filter(Boolean);
  const cat = lines.filter(l=>!l.custom), mine = lines.filter(l=>l.custom);
  const custom = mine.filter(l=>loOpen(ch.weapons[l.index])), folded = mine.filter(l=>!custom.includes(l));
  let h = "";
  const [W, AT, DM, RG, RF, CP, NT, RM] = WEAPON_HEAD;
  const rm = (l, cls, extra) => weaponCellHtml(RM, `${extra||""}<button class="x" data-lorm="weapons|${l.index}" title="Remove" aria-label="Remove ${esc(l.name)}">✕</button>`, cls);
  const note = (l, label) => weaponCellHtml(NT, `<input type="text" data-lonote="weapons|${l.index}" value="${esc(l.notes)}" aria-label="${label}">`);
  const under = html => html ? `<tr role="row" class="lo-modrow"><td role="cell" colspan="${WEAPON_HEAD.length}">${html}</td></tr>` : "";
  const damage = (l, mods) => `${l.damage!=null?l.damage:esc(l.damageFormula||"—")}${l.damage!=null&&l.damageFormula?`<div class="lo-sub lo-formula">${esc(l.damageFormula)}</div>`:""}${
    mods&&l.damageBonus?`<div class="lo-sub">+${l.damageBonus} from mods</div>`:""}${bonusLinesHtml(l, "damage")}`;
  if (cat.length || folded.length){
    h += `<div class="lo-scroll lo-wscroll"><table role="table" class="ref lo-weapons"><thead><tr>${WEAPON_HEAD.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>` +
      cat.map(l=>{
        if (l.missing) return `<tr role="row">${weaponCellHtml(W, `<b>${esc(l.name)}</b> <span class="chip pain">${esc(copy("orphanChip"))}</span>`)}<td role="cell" colspan="5" data-k="${AT}" data-blank></td>
          ${note(l, "notes")}
          ${rm(l, "rm")}</tr>`;
        const sub = [l.skill&&l.skill.name, l.style, l.damageType && l.damageType!=="Normal" ? l.damageType : null].filter(Boolean);
        const range = [l.reach ? `Reach ${l.reach}` : l.range, l.radius ? `Radius ${l.radius}` : null, l.parry ? `Parry ${l.parry}` : null].filter(Boolean).join(" · ");
        const def = (D.weapons||[]).find(w=>w.id===l.id);
        const mods = weaponModsHtml(ch, l) + (def && def.flagged ? flagHtml(def) : "") + majorsLineHtml(ch, "weapons", l.index);
        return `<tr role="row" data-weaponrow="${l.index}">${
          weaponCellHtml(W, `<b>${esc(l.name)}</b><div class="lo-sub">${esc(sub.join(" · "))}</div>${(l.tags||[]).length+(l.features||[]).length?`<div class="tags">${tagChipsHtml([...(l.tags||[]), ...(l.features||[])])}</div>`:""}${condLinesHtml(l)}`)}${
          weaponCellHtml(AT, `${attackWithKicker(l)}${l.acc?`<div class="lo-sub">+${l.acc} ACC on Single</div>`:""}${bonusLinesHtml(l, "acc")}${kickerLinesHtml(l)}${aimedHtml(l)}`, "num")}${
          weaponCellHtml(DM, damage(l, true), "num")}${
          weaponCellHtml(RG, `${esc(range||"—")}${l.defense?`<div class="lo-sub">${esc(defenseText(l))}</div>`:""}${l.escalation?`<div class="lo-sub">${esc(escalationText(l))}</div>`:""}`)}${
          weaponCellHtml(RF, esc(l.rof||"—"), "num")}${
          weaponCellHtml(CP, roundsHtml(l, l.capacity, true), "num lo-rounds")}
          ${note(l, "notes")}
          ${rm(l, "rm")}</tr>${under(mods)}`;
      }).join("") + folded.map(l=>{ const r=ch.weapons[l.index], t=c=>String(r[c]||"");
        const sub = [l.skill ? l.skill.name : l.typeText, l.damageType].filter(Boolean);
        return `<tr role="row" class="lo-has-edit" data-weaponrow="${l.index}">${
          weaponCellHtml(W, `<b>${esc(l.name)}</b>${sub.length?`<div class="lo-sub">${esc(sub.join(" · "))}</div>`:""}${t("features")?`<div class="lo-sub">${esc(t("features"))}</div>`:""}${condLinesHtml(l)}`)}${
          weaponCellHtml(AT, `${attackWithKicker(l)}${l.acc?`<div class="lo-sub">+${l.acc} ACC on Single</div>`:""}${bonusLinesHtml(l, "acc")}${kickerLinesHtml(l)}`, "num")}${
          weaponCellHtml(DM, damage(l, false), "num")}${
          weaponCellHtml(RG, esc(l.range||"—"))}${weaponCellHtml(RF, esc(l.rof||"—"), "num")}${
          weaponCellHtml(CP, `${roundsHtml(l, t("capacity"), true)}${t("ammo")?`<div class="lo-sub">${esc(t("ammo"))}</div>`:""}`, "num lo-rounds")}
          ${note(l, `${esc(l.name)} notes`)}
          ${rm(l, "rm lo-btns", loEditHtml("weapons", l.index, l.name))}</tr>${under(majorsLineHtml(ch, "weapons", l.index))}`; }).join("") + `</tbody></table></div>`;
    const pain = Engine.painState(ch);
    if (lines.some(l=>l.attack!=null)) h += `<p class="step-note">Attack is 1d10 + the weapon's skill${pain.level?", with Pain and Conditions already in it":""}. Single fire adds the weapon's ACC.</p>`;
  }
  if (custom.length){
    h += `<div class="lo-scroll lo-wscroll"><table role="table" class="edit lo-wopen"><thead><tr>${WEAPON_OPEN_HEAD.map(c=>`<th>${esc(c)}</th>`).join("")}</tr></thead>` +
      custom.map(l=>weaponOpenRowHtml(ch, l)).join("") + `</table></div>`;
  }
  if (!lines.length) h += `<p class="step-note">Nothing carried yet.</p>`;
  return h + loadoutAddHtml("weapons");
}
const intBar = p => {
  const pct = p.integrityMax>0 ? Math.round(100*p.integrity/p.integrityMax) : 0;
  return `<div class="bar ${p.integrity<=0?"bad":pct<=50?"warn":""}"><i style="width:${pct}%"></i></div>
    <span class="lo-int">${p.integrity} / ${p.integrityMax} Durability</span>${
    p.scrapped?' <span class="chip pain">scrap</span>':p.compromised?' <span class="chip pain">Compromised</span>':""}`;
};
// A body piece at Durability 0, compromised or scrap, reads damaged wherever it's drawn: its card or
// line takes the danger line, and RES is struck, because the engine stops applying it (resSkipped).
// PROT still rolls, so it stays a value. The words are the data's own notes.
const armorIsDown = p => !!(p && (p.compromised || p.scrapped));
const armorDownCls = p => armorIsDown(p) ? ` down${p.scrapped?" scrap":""}` : "";
const armorDownNote = (p, tag) => armorIsDown(p)
  ? `<${tag} class="${tag==="p"?"hitnote":"sub"}" data-armordown>${esc((D.armorRules||{})[p.scrapped?"scrapNote":"compromisedNote"]||"")}</${tag}>` : "";
const resOffHtml = (p, text) => armorIsDown(p) ? `<span class="res-off">${text}</span>` : text;
function armorStatLine(p){
  const R = D.armorRules||{};
  const res = p.resAgainst.map(titleCase).join(", ");
  return `PROT ${esc(p.prot||"—")} · ${resOffHtml(p, `RES +${p.res}${res?` (${esc(res)})`:""}`)} · ${esc((R.coverageNames||{})[p.coverageName]||titleCase(p.coverageName))}`;
}
function armorRowHtml(ch, p){
  const R = D.armorRules||{}, e = ch.armor[p.index], body = p.slot==="body";
  const slotName = (R.slotNames||{})[p.slot]||titleCase(p.slot), open = p.custom && loOpen(e);
  let h = `<div class="lo-armor${p.worn?` worn${armorDownCls(p)}`:""}"><div class="lo-armor-head">
    <label class="check"><input type="checkbox" data-worn="${p.index}" ${p.worn?"checked":""}> Worn</label>
    <b>${esc(p.name)}</b> <span class="chip">${esc(slotName)}</span>
    ${p.missing?`<span class="chip pain">${esc(copy("orphanChip"))}</span>`:""}
    ${p.custom && !open ? loEditHtml("armor", p.index, p.name) : ""}<button class="x" data-lorm="armor|${p.index}" title="Remove" aria-label="Remove ${esc(p.name)}">✕</button></div>`;
  if (open){
    const f=(k,label,type)=>`<label class="field"><span>${label}</span><input type="${type}" ${type==="number"?'min="0"':""} data-armorfield="${p.index}|${k}" value="${esc(e[k]==null?"":e[k])}"></label>`;
    h += `<div class="hitrow">${f("name","Name","text")}${f("prot","PROT die","text")}${f("res","RES","number")}${f("integrity","Durability","number")}
      <label class="field"><span>Coverage</span><select data-armorfield="${p.index}|coverage">${Object.keys(R.coverageLocations||{}).map(c=>
        `<option value="${esc(c)}" ${(e.coverage||R.defaultCoverage)===c?"selected":""}>${esc((R.coverageNames||{})[c]||c)}</option>`).join("")}</select></label>${loDoneHtml("armor", p.index, e)}</div>`;
  }
  if (body){
    h += `<div class="lo-armor-stats"><span class="hitarmor">${armorStatLine(p)}</span></div>${
      p.majors.length ? `<p class="lo-sub">${esc(p.protBase)}, a step up from ${esc(p.majors.map(m=>m.name).join(", "))}</p>` : ""}
      <div class="lo-armor-int">${intBar(p)}</div>${p.scrapped ? "" : armorDownNote(p, "p")}${majorsLineHtml(ch, "armor", p.index)}`;
  }
  const piece = p.custom ? null : (D.armor||[]).find(a=>a.id===p.id);
  // A scrapped piece adds nothing though it's worn (wornGrants), so its line dims as an unworn one's does.
  if (p.gives.length) h += `<p class="lo-sub lo-gives${p.worn && !p.scrapped?"":" off"}" data-gives>${p.worn ? "" : "When worn: "}${esc(p.gives.join(" · "))}</p>`;
  if (piece && piece.flagged) h += flagHtml(piece);
  if (p.features.length) h += `<p class="lo-sub">Built in: ${p.features.map(f=>{
    const g=(D.armorFeatureGlossary||[]).find(x=>x.id===f)||(D.armorUpgradeGlossary||[]).find(x=>x.id===f);
    return `<span title="${esc(g?g.description:"")}">${esc(f)}</span>`; }).join(" · ")}</p>`;
  if (body){
    const u = Engine.upgradeOptions(ch, p.index);
    const chips = p.upgrades.map((id,at)=>{ const g=(D.armorUpgradeGlossary||[]).find(x=>x.id===id);
      return `<span class="cond-chip" title="${esc(g?g.description:"")}"><b>${esc(id)}</b>
        <button class="x" data-upgrm="${p.index}|${at}" aria-label="Remove ${esc(id)}" title="Remove">✕</button></span>`; }).join("");
    const slotsTxt = u.slots==null ? "" : u.slots ? ` · ${u.free} of ${u.slots} mod slot${u.slots===1?"":"s"} free` : " · no mod slots";
    h += `<div class="lo-upgrades"><span class="lo-sub">Upgrades${slotsTxt}</span>${chips}
      ${u.slots!==0?`<select data-upgpick="${p.index}" aria-label="Upgrade"><option value="">Install an upgrade…</option>${
        u.options.map(o=>`<option value="${esc(o.id)}" ${o.ok?"":"disabled"} title="${esc(o.why||o.description)}">${esc(o.id)}${o.ok?"":" — "+esc(o.why)}</option>`).join("")}</select>
      <button class="btn sm" data-upgadd="${p.index}">Install</button>`:""}</div>${(D.armorUpgradeGlossary||[]).filter(g=>g.flagged && p.upgrades.includes(g.id)).map(flagHtml).join("")}`;
    const canRepair = !p.scrapped && p.integrityLoss>0, frk = Engine.carriedGear(ch, "field-repair-kit");
    h += `<div class="hitrow lo-repair">
      <label class="field"><span>Repair kit (${esc(R.repairKitDie||"1d6")})</span><input type="number" min="1" data-repairroll="${p.index}" ${canRepair?"":"disabled"}></label>
      <button class="btn sm" data-repairkit="${p.index}" ${canRepair?"":"disabled"}>Field Repair Kit${frk?` (1 of your ${frk.qty})`:""}</button>
      <button class="btn sm" data-repairfull="${p.index}" ${canRepair?"":"disabled"}>Armorer: full repair</button>
      <span class="hitnote">${esc(p.scrapped ? R.scrapNote : p.features.includes("Rapid Repair") ? "Rapid Repair: the kit is an Action here, not an hour." : R.repairKitNote)}</span></div>`;
  }
  h += `<label class="field lo-notes"><span>Notes</span><input type="text" data-lonote="armor|${p.index}" value="${esc(e.notes||"")}"></label></div>`;
  return h;
}
// Natural Armor (Decision 104) as one line: what's always on, and each
// conditional source stated, never summed. Empty when a character has none.
function naturalArmorText(ch){
  const n=Engine.naturalArmor(ch);
  if (!(n.base>0) && !n.conditional.length) return "";
  const when=n.conditional.map(c=>`${c.name} ${c.amount?`+${c.amount}`:`answers ${c.resAgainst.map(titleCase).join(", ")}`} ${c.while}`);
  return [`Natural Armor ${n.base}`, ...when].join(" · ");
}
function armorRowsHtml(ch){
  const as = Engine.armorState(ch), nat = naturalArmorText(ch);
  let h = as.problems.map(p=>`<p class="hitnote">${esc(p)}</p>`).join("");
  if (nat) h += `<p class="hitarmor">${esc(nat)}</p>`;
  h += as.pieces.map(p=>armorRowHtml(ch, p)).join("") || `<p class="step-note">No armor yet.</p>`;
  return h + loadoutAddHtml("armor");
}

// ── Grimoire (Decision 108) ──────────────────────────────────────────
// Book spells read everything from `spells`; your own spells are the typed
// columns. The picker shows a spell's numbers before you add it (W4's lesson),
// and S.spellPick keeps its search across re-renders. Since Decision 111 the
// picker is a modal the sheet and the wizard share; only the button on each
// result and the status line differ (spellPickMode).
// Q5 (PT8): a book spell's card says the roll its cast makes: the dice (the form's pool, less held dice), the TN, and the Hits
// it needs (the TH). Never "1d10 + N": a spell rolls a pool (0480_Magic.md, Step 2). `l.roll` is the engine's; null falls back to TN and TH.
function spellRollHtml(l){
  const r = l.roll, tn = l.tn==null ? "—" : l.tn;
  if (!r) return `<span class="atk">${esc(tnth(l))}${l.noRoll?" · no roll":""}</span>`;
  const title = r.parts.map(x=>`${x.discipline} ${x.rank}`).join(" + ") + (r.held ? ` − ${r.held} held` : "");
  const what = l.noRoll ? "No roll" : r.needs ? `No ${r.needs} · TN ${tn} · need ${l.th}`
    : `${r.dice>0 ? `Roll ${r.dice}d10` : "No dice left"} · TN ${tn} · need ${l.th==null?"—":l.th}`;
  return `<span class="atk" title="${esc(title)}">${esc(what)}</span>`;
}
const tnth = l => `TN ${l.tn==null?"—":l.tn} · TH ${l.th==null?"—":l.th}`;
// AE2 (Decision 339): where a book spell's TN and TH came from, in the open card: the book's number, each source that moved it
// and any floor that held it. One line a number that moved, TN first; nothing for a spell nothing touched. The engine's `numbers`.
// The lines are in the order the reader works them out (sources, then "held at", then Mastered). `name` says a source in
// words: the card says the reader's `from`; the cast panel (AE3) gives Charging and the Soul Ken's (Decision 340).
function spellNumbersLines(n, name, printedBy){
  if (!n) return [];
  const signed = x => `${x<0?"−":"+"}${Math.abs(x)}`, say = x => `${(name && name(x)) || x.from} ${signed(x.amount)}`;
  // Mastery comes after the floor (AEQ3), so the floor is said before it.
  const line = (on, label, now, printed) => {
    const src = n.sources.filter(x=>x.on===on), held = n.floors.filter(x=>x.on===on);
    if (now==null || (!src.length && !held.length)) return "";
    return `${label} ${now}: ` + [`${printedBy||"book"} ${printed}`, ...src.filter(x=>x.kind!=="mastery").map(say), ...held.map(x=>`held at ${x.at}`), ...src.filter(x=>x.kind==="mastery").map(say)].join(", ");
  };
  return [line("tn", "TN", n.tn, n.printedTN), line("th", "TH", n.th, n.printedTH)].filter(Boolean);
}
function spellNumbersHtml(l){
  const text = spellNumbersLines(l.numbers, null, l.custom ? "yours" : "book");
  return text.length ? `<p class="spell-nums sub">${text.map(esc).join("<br>")}</p>` : "";
}
// Q11 (PT22): in the wizard "What I can take" (on unless `all`) hides the spells over the TH cap, by the engine's `needs`
// and never its words. A spell greyed only because the count is full, or a duplicate, stays listed. `sort` is "tier"
// (the default: tier order, then the book's) or "name"; anything else reads as the default.
function spellMatches(g, ch, mode){
  const st = S.spellPick||{}, q = st.q || "", tier = st.tier || "", dom = st.domain || "", disc = st.discipline || "";
  const k = q.toLowerCase().trim(), hide = mode==="wizard" && ch && !st.all;
  const list = (D.spells||[]).filter(s=>(!tier || s.tier===tier) && (!dom || s.domain===dom) &&
    (!disc || Engine.spellForms(s).includes(disc)) &&
    (!k || [s.name, s.glyph, s.effect, (s.tags||[]).join(" ")].join(" ").toLowerCase().includes(k)) &&
    (!hide || !Engine.canAddStartingSpell(ch, s.id).needs));
  if (st.sort==="name") return list.slice().sort((a, b)=>String(a.name).localeCompare(String(b.name)));
  const rank = id => { const i = (D.spellTiers||[]).findIndex(t=>t.id===id); return i<0 ? 99 : i; };
  return list.map((s, i)=>({ s, i })).sort((a, b)=>rank(a.s.tier)-rank(b.s.tier) || a.i-b.i).map(x=>x.s);
}
// The two places the picker opens. `action` is each result's button, and,
// when that button can't act, the reason, which the row shows as text (W24:
// a tooltip never reaches a touch screen). `status` is the line under the
// title that keeps the count and the cap in view.
const spellPickMode = {
  sheet: {
    title: "Add from the book",
    status: ch => { const p = Engine.grimoire(ch).pool;
      return !p ? "" : p.rolls<1 ? `You have no dice left (${esc(p.discipline)} ${p.rank}, holding ${p.held}). You can learn any spell.`
        : `Your pool is ${p.rolls}d10 (${esc(p.discipline)} ${p.rank}${p.held?`, holding ${p.held}`:""}). You can learn any spell; one marked Beyond your pool needs an exploding 10.`; },
    action: (ch, s, g) => {
      // A book spell you've already typed as your own links that row, not a copy.
      const yours = g.lines.find(l=>l.custom && l.match && l.match.id===s.id);
      if (yours) return { btn: `<button class="btn sm" data-spelllink="${yours.index}" aria-label="Link ${esc(s.name)}" title="You typed this one in yourself. Link that row to the book, keeping your notes">Link yours</button>` };
      if ((g.held||[]).includes(s.id)) return { btn: `<button class="btn sm" data-spelladd="${esc(s.id)}" aria-label="Known: ${esc(s.name)}" disabled>Known</button>`, why: "Already in your Grimoire." };
      return { btn: `<button class="btn sm" data-spelladd="${esc(s.id)}" aria-label="Add ${esc(s.name)}">Add</button>` };
    }
  },
  wizard: {
    title: "Choose starting spells",
    status: ch => { const st = Engine.startingSpells(ch); if (!st) return "";
      return `Chosen <b>${st.have}</b>${st.count==null?"":` of <b>${st.count}</b>`} · TH up to ${st.cap} (${esc(st.discipline)} ${st.cap})`; },
    action: (ch, s, g) => {
      const mine = g.lines.find(l=>!l.custom && l.id===s.id);
      if (mine) return { btn: `<button class="btn sm" data-startrm="${mine.index}" aria-label="Remove ${esc(s.name)}" title="Take it back off your list">Remove</button>` };
      const c = Engine.canAddStartingSpell(ch, s.id);
      const label = c.ok ? "Choose" : c.needs ? `Needs ${esc(Engine.startingSpells(ch).discipline)} ${c.needs}` : "Choose";
      const name = c.needs ? `${s.name} needs ${Engine.startingSpells(ch).discipline} ${c.needs}` : `Choose ${s.name}`;
      return { btn: `<button class="btn sm" data-startadd="${esc(s.id)}" aria-label="${esc(name)}" ${c.ok?"":"disabled"}>${label}</button>`, why: c.ok ? "" : c.why };
    }
  }
};
// A spell that exists in fewer than every form says which, and how long it
// takes to make (Decision 136). Its TH is that form's.
// A spell of two Glyphs reads "Binding · Barrier", not the array's comma.
const glyphText = g => [].concat(g||[]).join(" · ");
const formNote = f => f && !f.live ? ` · ${esc(f.name)}${f.only?" only":""}${f.time?` · ${esc(f.time)}`:""}` : "";
// W23: the whole row acts, so a row whose button can't is dimmed (`off`)
// rather than just its button.
function spellResultsHtml(ch, mode){
  const g = Engine.grimoire(ch), M = spellPickMode[mode], list = spellMatches(g, ch, mode), pool = g.pool;
  const tierName = id => ((D.spellTiers||[]).find(t=>t.id===id)||{name:id}).name;
  const domName = id => ((D.domains||[]).find(d=>d.id===id)||{name:id}).name;
  if (!list.length){
    const rest = mode==="wizard" && !(S.spellPick||{}).all && spellMatches(g, ch, "sheet").length;
    return rest ? `<p class="step-note">Nothing you can take matches that. Turn off "What I can take" to see the rest.</p>`
      : `<p class="step-note">No spell in the book matches that.</p>`;
  }
  // Q11 (PT22): `book-results` is this table's own class: .spell-results is shared with the raise and IP-buy tables.
  return `<table class="ref spell-results book-results"><thead><tr><th>Spell</th><th>TN · TH</th><th>Range</th><th>Effect</th><th><span class="sr-only">Pick</span></th></tr></thead><tbody>` + list.map(s=>{ const a = M.action(ch, s, g), f = Engine.spellForm(ch, s);
    return `<tr class="${a.why?"off":"pickrow"}">
      <td><b>${esc(s.name)}</b><div class="sub">${esc(tierName(s.tier))} · ${esc(domName(s.domain))} / ${esc(glyphText(s.glyph))}${formNote(f)}</div>${a.why?`<div class="why">${esc(a.why)}</div>`:""}</td>
      <td class="num" data-k="TN · TH">${esc(tnth({ tn:s.tn, th:f.th }))}${mode==="sheet" && pool && f.live && typeof f.th==="number" && pool.rolls>0 && f.th>pool.rolls?`<div class="beyond" title="${esc(pool.text)}">Beyond your pool</div>`:""}</td>
      <td data-k="Range">${esc(s.range||"")}</td><td data-k="Effect">${spText((Engine.spAmounts(ch, s, g.spellPower)||{}).effect, s.effect||"", g.spellPower && g.spellPower.value)}${spellFlagHtml(s)}</td>
      <td class="book-act">${a.btn}</td></tr>`; }).join("") + `</tbody></table>`;
}
// The modal's body: filters and the status line, which stay in view while the
// results scroll (W25), then the results.
function spellPickerHtml(ch, mode){
  const st = S.spellPick || (S.spellPick = { q:"", tier:"", domain:"", discipline:"", sort:"tier", all:false });
  const forms = (((D.spellcraftRules||{}).forms||{}).disciplines||[]).map(id=>({ id, name: Engine.spellForm(ch, {}, id).name }));
  const opt = (v,l,sel)=>`<option value="${esc(v)}" ${sel?"selected":""}>${esc(l)}</option>`;
  return `<div class="spell-pick"><div class="pick-head"><div class="hitrow">
      <input type="search" data-spellq value="${esc(st.q)}" placeholder="Search name, Glyph, effect" aria-label="Search the book">
      <select data-spellf="tier" aria-label="Tier">${opt("","Every tier",!st.tier)}${(D.spellTiers||[]).map(t=>opt(t.id,t.name,st.tier===t.id)).join("")}</select>
      <select data-spellf="domain" aria-label="Domain">${opt("","Every Domain",!st.domain)}${(D.domains||[]).map(d=>opt(d.id,d.name,st.domain===d.id)).join("")}</select>
      <select data-spellf="discipline" aria-label="Discipline">${opt("","Every Discipline",!st.discipline)}${forms.map(d=>opt(d.id,d.name,st.discipline===d.id)).join("")}</select>
      <select data-spellf="sort" aria-label="Sort">${opt("tier","Sort: Tier",st.sort!=="name")}${opt("name","Sort: Name",st.sort==="name")}</select>
      ${mode==="wizard" ? `<label class="check book-check"><input type="checkbox" data-spellall ${st.all?"":"checked"}> What I can take</label>` : ""}
    </div><p class="pick-status" data-spellstatus aria-live="polite">${spellPickMode[mode].status(ch)}</p></div>
    <div data-spellresults>${spellResultsHtml(ch, mode)}</div></div>`;
}
// W26 (Ken's pick: a Done button, not staged picks). Every pick is saved as
// it's made, so the footer says so and closes.
const pickerFootHtml = () =>
  `<span class="modal-note">Each pick is kept as you make it.</span><button class="btn primary" data-modalclose>Done</button>`;
// Decision 224: a Concentration spell is held once it succeeds, so Hold is pressed after the cast.
function holdControlHtml(l){
  const k = l.hold; if (!k) return "";
  if (k.state==="held") return `<span class="hold"><span class="chip">Held</span> ${letGoBtn(l)}</span>`;
  if (k.state==="over") return `<span class="hold"><span class="chip">${esc(k.why)}</span> ${letGoBtn(l)}</span>`;
  return `<span class="hold"><button class="btn sm" data-hold="${esc(l.id)}" aria-label="Hold ${esc(l.name)}" ${k.ok?'title="After the cast succeeds"':`disabled title="${esc(k.why)}"`}>Hold</button>${k.ok?"":`<span class="why">${esc(k.why)}</span>`}</span>`;
}
// AE1 (Decision 338): an Improvised own spell's count toward Known, under its line. The numbers are the
// engine's (Engine.formalizing); a TH that isn't a whole number says why and offers no count buttons.
function ownProgressHtml(l, name){
  const f = l.stage==="improvised" ? l.formalizing : null;
  if (!f) return "";
  if (f.goal==null) return `<div class="sp-prog"><span class="sub">Improvised · ${esc(f.why)}</span></div>`;
  const i = l.index, nm = name||"This spell";
  return `<div class="sp-prog"><span class="sub">${f.ready ? `Ready: <b>${f.casts} of ${f.goal}</b>` : `Improvised · <b>${f.casts} of ${f.goal}</b> casts to Known`}</span>
    <span class="sp-ctl"><button class="btn sm" data-spellcast="${i}" aria-label="${esc(nm)}: success, +1" ${f.ready?"disabled":""}>Success +1</button>
    <button class="btn sm" data-spellrupture="${i}" aria-label="${esc(nm)}: Rupture, −1" ${f.casts>0?"":"disabled"}>Rupture −1</button>
    ${f.ready?`<button class="btn sm primary" data-spellformal="${i}" aria-label="Formalize ${esc(nm)}">Formalize</button>`:""}</span></div>`;
}
// AE3 (Decision 340): Cast opens the cast panel for one Grimoire row. Exhausted disables it and says why beside it, on the page.
// A no-roll spell (TH 0) simply works, so its Cast stays live while the caster is Exhausted; the panel disables it again once
// a Target raises the TH enough to need a roll (Decision 340).
function castBtnHtml(cs, index, name, cls, noRoll){
  if (!cs) return "";
  const off = !cs.can && !noRoll;
  return `<button class="btn sm${cls?" "+cls:""}" data-castopen="${index}" aria-label="Cast ${esc(name)}"${off?" disabled":""}>Cast</button>${off?`<span class="why" data-castwhy>${esc(cs.why)}</span>`:""}`;
}
// A spell's Overflow lines, one <li> each: the card draws them, and so does the cast panel under an Overflow outcome (Decision 340).
const spellOverflowItems = l => l && l.overflow ? Object.entries(l.overflow).map(([k,v])=>`<li><b>${esc(k)}</b> ${spText(l.sp&&l.sp.overflow[k], v)}</li>`).join("") : "";
// AE6 (Decision 345): an Improvised own row's Edit form offers the builder. Use these writes TN and TH into the row's cells in one commit.
// Never a Known row (its numbers were settled with the GM), never a book row, and never the seat's read-only copy.
const rowBuilds = new WeakMap();
function ownBuildHtml(ch, l, cols){
  if (!cols || l.stage!=="improvised" || S.screen==="table") return "";   // the seat's copy is drawn with S.screen "table"
  const b = rowBuilds.get(l.row);
  if (!b || !b.open) return `<div class="sp-build"><button class="btn sm" data-rowbuild="${l.index}">Suggest TN and TH</button></div>`;
  return buildHtml(ch, b, { box: `data-rowbuildbox="${l.index}"`, act: `<button class="btn sm primary" data-rowuse="${l.index}">Use these</button>`,
    close: `<button class="btn sm" data-rowbuildclose="${l.index}">Close</button>` });
}
function grimoireHtml(ch, p){
  const g = Engine.grimoire(ch), sp = g.spellPower, sa = g.spellAttack, ip = Engine.ipState(ch).available;
  const book = g.lines.filter(l=>!l.custom), own = g.lines.filter(l=>l.custom);
  const cs = Engine.casting(ch);
  let h = sp ? `<p class="grim-sp" title="${esc(sp.text)}">Spell Power <b>${sp.value}</b> <span class="sub">${esc(sp.discipline)} ${sp.rank} + ${esc(sp.stat)} ${sp.statValue}</span></p>` : "";
  if (g.pool && g.pool.held) h += `<p class="grim-sp"${g.pool.rolls?` title="${esc(g.pool.text)}"`:""}>Casting pool <b>${g.pool.rolls}</b> <span class="sub">${esc(g.pool.discipline)} ${g.pool.rank} · holding ${g.pool.held}: ${g.pool.rolls?`roll ${g.pool.rolls}`:"no dice left"}</span></p>`;
  if (sa) h += `<p class="grim-sp" title="${esc(sa.text)}">Spell Attack <span class="atk">1d10 ${signOf(sa.value)} <b>${Math.abs(sa.value)}</b></span> <span class="sub">${esc(sa.discipline)} ${sa.rank}${sa.parts.map(x=>` + ${esc(x.stat)} ${x.value}`).join("")}</span></p>`;

  // From the book
  h += book.length ? book.map(l=>{
    if (l.missing) return `<div class="spell missing"><b>${esc(l.spellId)}.</b> ${esc(copyFill("orphanNote", { kind:"Spell" }))}
      <button class="x" data-spellrm="${l.index}" aria-label="Remove">✕</button></div>`;
    const ov = spellOverflowItems(l);
    return `<details class="spell${l.mastered?" mastered":""}"${S.castCardOpen===l.index?" open":""}><summary class="opens" data-spellcard="${l.index}">
        <b>${esc(l.name)}</b>${l.mastered?` <span class="chip">Mastered</span>`:""}
        <span class="sub">${esc(l.tier)} · ${esc(l.domain)} / ${esc(glyphText(l.glyph))}${formNote(l.form)}</span>
        <span class="num">${spellRollHtml(l)}</span>${l.beyondPool?`<span class="beyond" title="${esc(g.pool.text)}">Beyond your pool</span>`:""}
        <span class="eff">${spText(l.sp&&l.sp.effect, l.effect||"", sp&&sp.value)}</span>${holdControlHtml(l)}</summary>
      <div class="spell-body">
        ${spellNumbersHtml(l)}
        ${l.flavorLine?`<p class="flavor">${esc(l.flavorLine)}</p>`:""}
        <p>${[l.range&&`Range ${l.range}`, l.spellType, l.target&&`Target: ${l.target}`, l.duration&&`Duration: ${l.duration}`].filter(Boolean).map(esc).concat(l.defending?[`Defending: ${spText(l.sp&&l.sp.defending, l.defending)}`]:[]).join(" · ")}</p>
        ${l.spellNotes?`<p>${esc(l.spellNotes)}</p>`:""}
        ${spellFlagHtml(Engine.spellById(l.id))}
        ${ov?`<ul class="overflow">${ov}</ul>`:""}
        ${l.tags.length?`<div class="tags">${tagChipsHtml(l.tags, "spelltag")}</div>`:""}
        <input type="text" class="cond-note" data-spellnote="${l.index}" value="${esc(l.notes)}" placeholder="notes: who taught it, how it behaves for you" aria-label="${esc(l.name)} notes">
        <div class="trk-actions">
          ${castBtnHtml(cs, l.index, l.name, "primary", l.noRoll)}
          ${l.masteryCost!=null?`<button class="btn sm" data-spellmaster="${esc(l.id)}" aria-label="Master (${l.masteryCost} IP): ${esc(l.name)}" ${ip<l.masteryCost?"disabled":""}${l.masteryIdle ? ` aria-describedby="mi-${l.index}"` : ` title="${esc(g.masteryText)}"`}>Master (${l.masteryCost} IP)</button>`:""}
          <button class="btn sm danger" data-spellrm="${l.index}" aria-label="Remove ${esc(l.name)}">Remove</button></div>
        ${l.masteryCost!=null && l.masteryIdle?`<p class="step-note master-idle" id="mi-${l.index}">Mastering it won't lower its TH right now: ${l.th} is as low as ${esc(l.form.name)} goes.</p>`:""}</div></details>`;
  }).join("") : `<p class="step-note">No spells from the book yet.</p>`;

  // Add from the book (a modal since Decision 111)
  h += `<button class="btn sm" data-spellpickopen="sheet">+ Add from the book</button>`;

  // Your own
  h += `<div class="subsect">Your own spells</div>`;
  if (own.length){
    // E3 (Decision 286): a named own spell reads as a line, like the book's; Edit opens its
    // fields and Done folds it, as W70's Loadout rows do. The columns are the panel's, read
    // by position: name, discipline, TN, TH, effect, overflow, notes.
    const cols = p.columns||[], [cName, cDisc, cTN, cTH, cEff, cOv, cNotes] = cols, rows = panelRows(ch, p.id);
    const val = (r, c) => c ? String(r[c]==null ? "" : r[c]).trim() : "";
    const field = (l, c, wrap) => wrap
      ? `<label class="sp-f sp-wide"><span>${esc(c)}</span><textarea rows="2" data-cell="${esc(p.id)}|${l.index}|${esc(c)}" aria-label="${esc(c)}">${esc(l.row[c]||"")}</textarea></label>`
      : `<label class="sp-f"><span>${esc(c)}</span><input type="text" data-cell="${esc(p.id)}|${l.index}|${esc(c)}" value="${esc(l.row[c]||"")}" aria-label="${esc(c)}"></label>`;
    const link = l => l.match ? `<button class="btn sm" data-spelllink="${l.index}" title="Swap this row for the book's ${esc(l.match.name)}, keeping your notes">Link to the book</button>` : "";
    h += own.map(l=>{
      const r = l.row, name = val(r, cName);
      if (!loOpen(rows[l.index], name)){
        // The numbers it is cast at (W188), where they're numbers; else what was typed. An empty field stays out.
        const n = l.numbers || {}, at = (typed, num) => typed && (typeof num==="number" ? String(num) : typed);
        const cast = { tn: at(val(r, cTN), n.tn), th: at(val(r, cTH), n.th) };
        const tt = [cast.tn && `TN ${cast.tn}`, cast.th && `TH ${cast.th}`].filter(Boolean).join(" / ");
        const sub = [val(r, cDisc), tt].filter(Boolean).join(" · ");
        return `<div class="spell own${l.stage==="improvised"?" improvised":""}"><div class="sp-line"><b>${esc(name)}</b>${sub?` <span class="sub">${esc(sub)}</span>`:""}${l.beyondPool?` <span class="beyond" title="${esc(g.pool.text)}">Beyond your pool</span>`:""}
          <span class="sp-ctl">${link(l)}${castBtnHtml(cs, l.index, name, "", l.noRoll)}<button class="btn sm" data-spelledit="${l.index}" aria-label="Edit ${esc(name)}">Edit</button>
          <button class="x" data-spellrm="${l.index}" title="remove spell" aria-label="Remove ${esc(name)}">✕</button></span></div>
          ${spellNumbersHtml(l)}
          ${ownProgressHtml(l, name)}
          ${val(r, cEff)?`<div class="eff">${esc(val(r, cEff))}</div>`:""}
          ${val(r, cOv)?`<div class="sp-more"><span class="sub">${esc(cOv)}:</span> ${esc(val(r, cOv))}</div>`:""}
          ${val(r, cNotes)?`<div class="sp-more sp-notes">${esc(val(r, cNotes))}</div>`:""}</div>`;
      }
      return `<div class="spell own open"><div class="sp-form">
        ${[cName, cDisc, cTN, cTH].filter(Boolean).map(c=>field(l, c, false)).join("")}
        <label class="check sp-improv"><input type="checkbox" data-spellimprov="${l.index}" ${l.stage==="improvised"?"checked":""} aria-label="${esc(name||"This spell")}: Improvised"> Improvised</label>
        ${[cEff, cOv, cNotes].filter(Boolean).map(c=>field(l, c, true)).join("")}</div>
        ${l.beyondPool?`<div><span class="beyond" title="${esc(g.pool.text)}">Beyond your pool</span></div>`:""}
        ${ownBuildHtml(ch, l, cTN && cTH)}
        ${spellNumbersHtml(l)}
        <div class="sp-ctl">${link(l)}<button class="btn sm" data-spelldone="${l.index}" ${name?"":"hidden"}>Done</button>
        <button class="x" data-spellrm="${l.index}" title="remove spell" aria-label="Remove ${esc(name||"this spell")}">✕</button></div></div>`;
    }).join("");
  }
  h += `<button class="btn sm" data-spellown="1">+ Add your own</button>
    <button class="btn sm" data-spellimprov-add="1">+ Improvise a spell</button>
    ${sheetLine("customSpells")}
    <p class="step-note">Their numbers are yours, not the book's.</p>`;
  return h;
}

// ── Loadout › Cybernetics (Decision 347) ─────────────────────────────
// Everything here is read from Engine.cyberware / Engine.nci and written through the engine's installCyberware, editCyberware,
// removeCyberware and installIssued: the engine is the gate, so a dialog only shows the refusal in place (the same `why`).
// Each press is one commit() and so one Undo. Nothing here decides who may take chrome.
const cySessions = n => `${n} session${n===1 ? "" : "s"}`;
// The names of the parts a list of row ids names (the NCI included), for a log line.
function cyPartNames(ch, rids){
  const v = Engine.cyberware(ch);
  return (rids||[]).map(rid=>{ const r = v.rows.find(x=>x.rid===rid); return r ? r.name : v.nci && v.nci.rid===rid ? `${v.nci.name} NCI` : ""; }).filter(Boolean);
}
// Integration's check, taken in Downtime (0470): the sheet doesn't roll it, and the button records that it was made (Decision 349).
const cyCalHtml = (rid, name) => `<button class="btn sm" data-cy-cal="${esc(rid)}" aria-label="${esc(`Calibrated ${name} in Downtime: one session less`)}">Calibrated in Downtime</button>`;
const cyEnergyText = r => r.energy>0 ? (r.singleUse ? `Energy ${r.energy}, single-use` : `Energy ${r.energy}, ${r.draws==="use" ? "per use" : "sustained"}`) : "passive";
// Where the work was done, with what was paid: "Chopshop: Doc Ruiz, 25% off · Ç4,000".
function cyShopText(r){
  const s = r.shop, parts = [];
  if (s){ const where = s.chopshop ? "Chopshop" : "Clinic"; parts.push(s.name ? `${where}: ${s.name}${s.discount ? `, ${s.discount}% off` : ""}` : `${where}${s.discount ? `, ${s.discount}% off` : ""}`); }
  if (r.price!=null) parts.push(crText(r.price));
  return parts.join(" · ");
}
// Edit is offered only where a save could pass: not on a body that takes no chrome (its rows keep Remove alone, as the order
// says), not on a catalog row the rules no longer hold, and not on a Mod left outside a Frame (Edit can't move it into one).
// What a part's SAN cost reads as (Decision 354, CHQ82): the cost, what it takes when that differs, or "No SAN cost" for a blank.
function cySanText(r, free){
  if (r.missing) return "";
  if (r.sanCost==null) return "No SAN cost";
  if (r.chargeWhy==="restorative") return `SAN cost ${r.sanCost} · takes ${r.charge} (restorative)`;
  if (r.chargeWhy==="free") return `SAN cost ${r.sanCost} · takes 0 (${free})`;   // "free" only when chromeSan names the trait
  return `SAN cost ${r.sanCost}`;
}
// A write's Undo label, with how Maximum SAN moved when it did (Decision 354).
const sanTail = (was, now) => was!==now ? `, Maximum SAN ${was} → ${now}` : "";
function cyPartHtml(r, depth, none, free){
  const loc = r.frame ? (r.frameName ? `in ${r.frameName}` : "Not in a Frame") : r.locationName ? `${r.locationName}${r.side ? ` (${r.side})` : ""}` : "";
  const sub = [r.categoryName, loc, cyEnergyText(r), cySanText(r, free), cyShopText(r)].filter(Boolean);
  const isMod = r.category==="mod" || r.category==="feature", canEdit = !none && !r.missing && !(isMod && !r.frame && !r.onBody);
  return `<div class="cy-row${depth ? " cy-mod" : ""}" data-cyrow="${esc(r.rid)}"><div class="cy-line"><b>${esc(r.name)}</b>
    <span class="cy-ctl">${canEdit ? `<button class="btn sm" data-cy-edit="${esc(r.rid)}" aria-label="Edit ${esc(r.name)}">Edit</button>` : ""}
    <button class="btn sm danger" data-cy-rm="${esc(r.rid)}" aria-label="Remove ${esc(r.name)}">Remove</button></span></div>
    <div class="lo-sub">${sub.map(esc).join(" · ")}</div>
    ${!isMod && r.integrating>0 ? `<div class="lo-sub cy-integ">Integrating: ${cySessions(r.integrating)} left${r.powered ? ", double Energy" : ""} ${cyCalHtml(r.rid, r.name)}</div>` : ""}
    ${r.catalog && r.effect ? `<div class="lo-sub cy-effect" data-cyeffect>${esc(r.effect)}</div>` : ""}
    ${r.catalog && r.playerNote ? `<div class="lo-sub cy-pnote" data-cypnote>${esc(r.playerNote)}</div>` : ""}
    ${r.grantText && r.grantText.length ? `<div class="lo-sub cy-gives">${r.grantText.map(esc).join(" · ")}</div>` : ""}
    ${r.dead ? `<div class="lo-sub cy-dead"><span class="chip pain">Needs an NCI to run</span></div>` : ""}
    ${r.spent ? `<div class="lo-sub cy-fried" data-cyfried><span class="chip pain">Fried</span></div>` : ""}
    ${r.rejected ? `<div class="lo-sub cy-rejected" data-cyrejected><span class="chip pain">${esc(REJECTED_TEXT)}</span></div>` : ""}
    ${r.offline ? `<div class="lo-sub cy-offline" data-cyoffline><span class="chip pain">${esc(offlineText(r.offline))}</span></div>` : ""}
    ${r.missing ? `<div class="lo-sub">${esc(copy("orphanChip"))}</div>` : ""}
    ${r.notes ? `<div class="lo-sub cy-notes">${esc(r.notes)}</div>` : ""}
    ${(r.mods||[]).map(m=>cyPartHtml(m, depth+1, none, free)).join("")}</div>`;
}
function cyNciHtml(v, free){
  const n = v.nci;
  if (!n) return "";
  const rm = `<button class="btn sm danger" data-cy-rm="${esc(n.rid)}" aria-label="Remove the NCI">Remove</button>`;
  if (n.missing) return `<div class="cy-nci" data-cy-ncicard><div class="cy-line"><b>NCI</b> <span class="chip pain">${esc(copy("orphanChip"))}</span><span class="cy-ctl"><button class="btn sm" data-cy-class="${esc(n.rid)}">Change class</button>${rm}</span></div></div>`;
  if (n.off) return `<div class="cy-nci" data-cy-ncicard><div class="cy-line"><b>NCI</b><span class="cy-ctl">${rm}</span></div><p class="step-note">${esc(n.why)}</p></div>`;
  const paid = n.issued ? "Issued by your Interpreter" : cyShopText(n);
  return `<div class="cy-nci" data-cy-ncicard><div class="cy-line"><b>${esc(n.name)} NCI</b> <span class="lo-sub">${esc(n.models)}</span>
    <span class="cy-ctl"><button class="btn sm" data-cy-class="${esc(n.rid)}">Change class</button>${rm}</span></div>
    <div class="lo-sub">EMS ${n.ems} · Aux ${n.aux} · Firewall ${n.firewall} · NSB +${n.nsb}%${n.sanCost!=null ? ` · SAN cost ${n.sanCost}` : ""}${n.sanCost>0 && n.charge===0 && free ? ` · takes 0 (${free})` : ""}</div>
    ${n.integrating>0 ? `<div class="lo-sub cy-integ">Integrating: half strength, ${cySessions(n.integrating)} left ${cyCalHtml(n.rid, `${n.name} NCI`)}</div>` : ""}
    ${paid ? `<div class="lo-sub">${esc(paid)}</div>` : ""}
    ${n.rejected ? `<div class="lo-sub cy-rejected" data-cyrejected><span class="chip pain">${esc(REJECTED_TEXT)}</span></div>` : ""}
    ${n.notes ? `<div class="lo-sub cy-notes">${esc(n.notes)}</div>` : ""}</div>`;
}
// Maintenance and Rejection, as the book tries them out (Decision 356): the note, what's due, and the button. Cyber Psion gets one line.
function cyUpkeepHtml(ch){
  const u = Engine.chromeUpkeep(ch);
  if (u.free) return `<p class="lo-sub" data-cyfree>${esc(`Your chrome needs no Maintenance: ${u.free}.`)}</p>`;
  if (!u.show) return "";
  const due = u.due ? `<p class="lo-sub" data-cydue>${esc(`Combat trauma: ${andList(u.due.names)}. Maintain your chrome in Downtime, or it's a BOD check when you log the session.`)}</p>` : "";
  return `<div class="cy-upkeep" data-cyupkeep><p class="lo-sub" data-cynote>${esc(u.note)}</p>${due}
    <div class="lo-add"><button type="button" class="btn sm" data-cy-maint>Maintenance</button></div></div>`;
}
// The parts that have Integration left to count down, the NCI included (what Maintenance and a logged session take a session off).
function cyIntegratingRids(ch){
  const v = Engine.cyberware(ch);
  return [...(v.nci && v.nci.integrating>0 ? [v.nci.rid] : []), ...v.rows.filter(r=>r.integrating>0 && !r.missing && r.category!=="mod" && r.category!=="feature").map(r=>r.rid)];
}
function openMaintenanceDialog(){
  const ch = S.ch; if (!ch) return;
  const u = Engine.chromeUpkeep(ch);
  if (!u.show) return;
  const c = u.check, names = rids => cyPartNames(ch, rids);
  const fail = u.cost!=null ? `Failed: twice as long, or parts for ${crText(u.cost)}.` : "Failed: twice as long, or replacement parts.";
  const lines = [
    `<p data-cycheck><b>Cybernetics check, Difficulty ${c.difficulty}${c.hard.length ? ` (${esc(andList(c.hard))})` : ""}</b></p>`,
    ...(c.chopFirst ? names(u.postOp).map(n=>`<p class="lo-sub" data-cychop>${esc(`${c.chopFirst<0 ? "−" : "+"}${Math.abs(c.chopFirst)}: ${n}'s first check after a chopshop install`)}</p>`) : []),
    `<p class="lo-sub" data-cykit>${esc(`+${c.kit.bonus} with a ${c.skill.name} Maintenance Kit${c.kit.held ? " · you carry one" : ""}`)}</p>`,
    `<p class="lo-sub" data-cyrank>${esc(`Your ${c.skill.name}: rank ${c.skill.rank}.${c.skill.rank===0 ? " Rank 0 still rolls." : ""}`)}</p>`,
    `<p class="lo-sub">It clears Rejection, brings Fried parts back and takes a session off Integration.</p>`,
    `<p class="lo-sub" data-cyfail>${esc(fail)}</p>`,
    `<p class="lo-sub" data-cynote>${esc(u.note)}</p>`,
    `<p class="enc-err" role="alert" data-cywhy-in hidden></p>`].join("");
  openModal({ title:"Maintenance", html:`<div class="cy-dlg" data-cymaint>${lines}</div>`,
    foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn" data-cy-maintgo="fail">Failed</button><button class="btn primary" data-cy-maintgo="pass">Passed</button>`,
    returnTo:"[data-cy-maint]",
    bind:(body, foot)=>{
      foot.querySelectorAll("[data-cy-maintgo]").forEach(b=>b.onclick = ()=>{
        const passed = b.dataset.cyMaintgo==="pass", dry = Engine.maintainCyberware(clone(S.ch), { passed });
        if (!dry.ok){ const why = body.querySelector("[data-cywhy-in]"); why.textContent = dry.why; why.hidden = false; return; }
        const integ = cyIntegratingRids(S.ch);
        const tails = [[integ, ["integrates a session sooner", "integrate a session sooner"]], [dry.cleared, ["no longer Rejected", "no longer Rejected"]], [dry.restored, ["no longer Fried", "no longer Fried"]]]
          .map(([rids, said])=>{ const names = cyPartNames(S.ch, rids); return names.length ? `${andList(names)} ${names.length===1 ? said[0] : said[1]}` : ""; }).filter(Boolean);
        const head = passed ? "Maintenance passed" : `Maintenance failed${dry.cost!=null ? ` (twice as long, or parts for ${crText(dry.cost)})` : ""}`;
        closeModal();
        commit("cyberware", head + (tails.length ? `: ${tails.join("; ")}` : ""), ()=>{ Engine.maintainCyberware(S.ch, { passed }); });
        takeFocus(document.querySelector("#main [data-cy-maint]"));
      });
    } });
}
function cyberwareHtml(ch){
  const v = Engine.cyberware(ch), a = v.allowed, issued = Engine.issuedCyberware(ch), none = a.level==="none";
  let h = `<div class="cy-sect" data-cysect>`;
  if (none) h += `<p class="step-note" data-cywhy>${esc(a.why || "This body doesn't take chrome.")}</p>`;
  // Decision 354: what chrome takes off Maximum SAN, computed, with the way back while any is left to buy.
  const cs = Engine.chromeSan(ch), nothing = !!cs.free && (cs.rows.length>0);
  if (cs.take>0 || nothing){
    const line = cs.take>0 ? `Chrome takes ${cs.charged} Maximum SAN${cs.back>0 ? ` · ${cs.back} bought back` : ""}.${cs.room>0 ? " Buy it back with IP on Progression." : ""}` : `Chrome takes no Maximum SAN: ${cs.free}.`;
    h += `<p class="lo-sub" data-cysan>${esc(line)}</p>`;
  }
  h += cyNciHtml(v, cs.free);
  h += v.extraNci.map(rid=>`<div class="cy-nci" data-cy-extra><div class="cy-line"><b>A second NCI</b><span class="cy-ctl"><button class="btn sm danger" data-cy-rm="${esc(rid)}" aria-label="Remove the second NCI">Remove</button></span></div><p class="step-note">A body takes one NCI.</p></div>`).join("");
  for (const g of v.byLocation) h += `<div class="cy-loc"><div class="subsect">${esc(g.name)}</div>${g.rows.map(r=>cyPartHtml(r, 0, none, cs.free)).join("")}</div>`;
  if (!v.nci && !v.rows.length && !v.extraNci.length && !none) h += `<p class="step-note">Nothing installed.</p>`;
  h += cyUpkeepHtml(ch);
  const can = [];
  if (a.level==="all" && !v.nci) can.push(`<button class="btn sm primary" data-cy-nci>Install an NCI</button>`);
  can.push(`<button class="btn sm primary" data-cy-shop${none ? ` disabled title="${esc(a.why || "This body doesn't take chrome.")}"` : ""}>Add from the Body Shop</button>`);
  if (!none) can.push(`<button class="btn sm" data-cy-add>Add your own part</button>`);
  if (issued.length) can.push(`<button class="btn sm primary" data-cy-issued>Install your Interpreter's NCI</button>`);
  if (can.length) h += `<div class="lo-add">${can.join("")}</div>`;
  // Decision 353: with no working NCI a pulse fries every unused single-use part; mechanical chrome ignores it.
  if (!Engine.chromeRun(ch).show && v.rows.some(r=>r.singleUse && !r.spent && !r.missing))
    h += `<div class="lo-add" data-cypulserow><button type="button" class="btn sm" data-cypulse>Hit by an EM pulse</button><span class="sub">Mechanical chrome ignores it. Unused single-use parts are fried.</span></div>`;
  return h + `</div>`;
}
const cyOpt = (value, label, on) => `<option value="${esc(value)}"${on ? " selected" : ""}>${esc(label)}</option>`;
// The "where was the work done" fields, shared by both dialogs: a clinic or a chopshop, its name, the discount.
// A Clinic carries no discount: the field shows only for a Chopshop, and what is typed is read only then.
function cyShopFields(shop){
  const s = shop || { name:"", chopshop:false, discount:0 }, hint = ((D.cyberwareRules||{}).chopshop||{}).discountHint || "";
  return `<fieldset class="cy-fs"><legend>Where the work was done</legend>
    <label class="check"><input type="radio" name="cyshop" value="clinic" ${s.chopshop ? "" : "checked"}> Clinic</label>
    <label class="check"><input type="radio" name="cyshop" value="chop" ${s.chopshop ? "checked" : ""}> Chopshop</label>
    <label class="field"><span>Name</span><input type="text" data-cy-f="shopName" maxlength="80" value="${esc(s.name||"")}"></label>
    <label class="field" data-cy-discount${s.chopshop ? "" : " hidden"}><span>Discount %</span><input type="text" inputmode="numeric" data-cy-f="discount" value="${s.discount ? esc(s.discount) : ""}" placeholder="${esc(hint)}"></label></fieldset>`;
}
const cyVal = (body, f) => { const el = body.querySelector(`[data-cy-f="${f}"]`); return el ? el.value : ""; };
function cyReadShop(body){
  const chop = body.querySelector('[name="cyshop"]:checked');
  const isChop = !!chop && chop.value==="chop";
  return { name: cyVal(body, "shopName"), chopshop: isChop, discount: isChop ? cyVal(body, "discount") : "" };
}
// The save path both dialogs share: the engine's dry run on a copy shows its refusal in place; a pass commits once.
function cyTry(body, run, label, focusSel){
  const why = body.querySelector("[data-cywhy-in]");
  const probe = clone(S.ch), dry = run(probe);
  if (!dry.ok){ why.textContent = dry.why; why.hidden = false; return; }
  closeModal();
  const text = (typeof label==="function" ? label(dry) : label) + sanTail(Engine.sanState(S.ch).max, Engine.sanState(probe).max);
  let real = dry;                                       // the dry run's row id is its own: focus follows the committed one
  commit("cyberware", text, ()=>{ real = run(S.ch); });
  const to = typeof focusSel==="function" ? focusSel(real) : focusSel;
  takeFocus(typeof to==="string" ? document.querySelector(to) : to);
}
// Install an NCI, or change the one installed (CHQ48): the five classes as choices, each with its numbers and price.
function openNciDialog(rid){
  const ch = S.ch; if (!ch) return;
  const raw = rid ? (ch.cyberware||[]).find(r=>r && r.rid===rid) : null;
  const classes = D.nciClasses || [];
  const pick = raw && raw.class ? raw.class : classes[0].id;
  const rows = classes.map(c=>`<label class="pick cy-class"><input type="radio" name="cyclass" value="${esc(c.id)}" ${c.id===pick ? "checked" : ""}>
    <span><b>${esc(c.name)}</b> <span class="lo-sub">${esc(c.models)}</span><br><span class="lo-sub">EMS ${c.ems} · Aux ${c.aux} · Firewall ${c.firewall} · NSB +${c.nsb}% · SAN cost ${c.sanCost} · ${esc(crText(c.cost))}</span></span></label>`).join("");
  openModal({ title: rid ? "Change the NCI's class" : "Install an NCI",
    html:`<div class="cy-dlg" data-cydlg><div role="radiogroup" aria-label="Class">${rows}</div>${cyShopFields(raw && raw.shop)}
      <label class="field"><span>Price paid (Ç)</span><input type="text" inputmode="numeric" data-cy-f="price" value="${raw && raw.price!=null ? esc(raw.price) : ""}"></label>
      <p class="enc-err" role="alert" data-cywhy-in hidden></p></div>`,
    foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn primary" data-cy-go>${rid ? "Change class" : "Install"}</button>`,
    returnTo: rid ? "[data-cy-class]" : "[data-cy-nci]",
    bind:(body, foot)=>{
      let typed = !!(raw && raw.price!=null);
      const price = body.querySelector('[data-cy-f="price"]');
      const fill = () => {
        if (typed) return;
        const c = classes.find(x=>x.id===(body.querySelector('[name="cyclass"]:checked')||{}).value), d = Number(cyReadShop(body).discount);
        price.value = c ? String(Math.round(c.cost * (100 - (Number.isFinite(d) ? Math.min(100, Math.max(0, d)) : 0)) / 100)) : "";
      };
      price.addEventListener("input", ()=>{ typed = true; });
      const disc = body.querySelector("[data-cy-discount]");
      const show = () => { const c = body.querySelector('[name="cyshop"]:checked'); disc.hidden = !(c && c.value==="chop"); };
      body.addEventListener("input", fill); body.addEventListener("change", ()=>{ show(); fill(); }); show(); fill();
      foot.querySelector("[data-cy-go]").onclick = ()=>{
        const c = (body.querySelector('[name="cyclass"]:checked')||{}).value, shop = cyReadShop(body), p = cyVal(body, "price");
        if (rid) cyTry(body, x=>Engine.editCyberware(x, rid, { class:c, price:p, shop }), r=>`Upgraded the NCI to ${(classes.find(k=>k.id===c)||{}).name}`, "#main [data-cy-class]");
        else cyTry(body, x=>Engine.installCyberware(x, { category:"nci", class:c, price:p, shop }), `Installed a ${(classes.find(k=>k.id===c)||{}).name} NCI`, "#main [data-cy-class]");
      };
    } });
}
// Add your own part, or edit one: every field of the row. A Mod or Feature takes any Frame (Decision 364).
function openPartDialog(rid){
  const ch = S.ch; if (!ch) return;
  const R = D.cyberwareRules || {}, v = Engine.cyberware(ch);
  const row = rid ? v.rows.find(r=>r.rid===rid) : null;
  const raw = rid ? (ch.cyberware||[]).find(r=>r && r.rid===rid) : null;
  const r = raw || { category:"implant", name:"", location:"", side:"", frame:null, energy:0, draws:"sustained", sanCost:null, restorative:false, singleUse:false, price:null, shop:null, notes:"" };
  const frames = v.rows.filter(x=>x.category==="frame");
  const cat = id => (R.categories||[]).find(c=>c.id===id) || {};
  const text = (f, label, val, extra="") => `<label class="field"><span>${esc(label)}</span><input type="text" data-cy-f="${f}" value="${val==null ? "" : esc(val)}" ${extra}></label>`;
  openModal({ title: rid ? `Edit ${row ? row.name : "part"}` : "Add your own part",
    html:`<div class="cy-dlg" data-cydlg>
      ${text("name", "Name", r.name, 'maxlength="80"')}
      <label class="field"><span>Category</span><select data-cy-f="category" ${rid ? "disabled" : ""}>${(R.categories||[]).map(c=>cyOpt(c.id, c.name, c.id===r.category)).join("")}</select></label>
      <div data-cy-where><label class="field"><span>Location</span><select data-cy-f="location">${cyOpt("", "Choose", !r.location)}${(R.locations||[]).map(l=>cyOpt(l.id, l.name, l.id===r.location)).join("")}</select></label>
        <label class="field" data-cy-sidewrap><span>Side</span><select data-cy-f="side">${cyOpt("", "Choose", !r.side)}${cyOpt("left", "Left", r.side==="left")}${cyOpt("right", "Right", r.side==="right")}</select></label></div>
      <div data-cy-inframe><label class="field"><span>Frame</span><select data-cy-f="frame" ${rid ? "disabled" : ""}>${frames.length ? cyOpt("", "Choose", !r.frame) + frames.map(f=>cyOpt(f.rid, `${f.name}${f.side ? ` (${f.side})` : ""}`, f.rid===r.frame)).join("") : cyOpt("", "Install a Frame first", true)}</select></label></div>
      ${text("energy", "Energy", r.energy ? r.energy : "", 'inputmode="numeric" placeholder="0"')}
      <label class="field"><span>Draws</span><select data-cy-f="draws">${cyOpt("sustained", "Sustained", r.draws!=="use")}${cyOpt("use", "Per use", r.draws==="use")}</select></label>
      ${text("sanCost", "SAN cost", r.sanCost, `inputmode="numeric" placeholder="${esc(cat(r.category).sanHint || "")}"`)}
      <label class="check" data-cy-restorative><input type="checkbox" data-cy-f="restorative" ${r.restorative ? "checked" : ""}> Restorative</label>
      <label class="check"><input type="checkbox" data-cy-f="singleUse" ${r.singleUse ? "checked" : ""}> Single-use</label>
      ${text("price", "Price paid (Ç)", r.price, 'inputmode="numeric"')}
      ${cyShopFields(r.shop)}
      <fieldset class="cy-fs" data-cy-gives><legend>What it gives</legend><div data-cy-givelist></div>
        <button type="button" class="btn sm" data-cy-addgive>Add a bonus</button></fieldset>
      <label class="field"><span>Notes</span><textarea rows="2" data-cy-f="notes" maxlength="2000">${esc(r.notes||"")}</textarea></label>
      <p class="enc-err" role="alert" data-cywhy-in hidden></p></div>`,
    foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn primary" data-cy-go>${rid ? "Save" : "Install"}</button>`,
    returnTo: rid ? attrSel("data-cy-edit", rid) : "[data-cy-add]",
    bind:(body, foot)=>{
      const sel = body.querySelector('[data-cy-f="category"]');
      const loc = body.querySelector('[data-cy-f="location"]');
      const show = () => {
        const c = cat(sel.value), inFrame = c.inFrame===true, l = (R.locations||[]).find(x=>x.id===loc.value);
        body.querySelector("[data-cy-where]").hidden = inFrame;
        body.querySelector("[data-cy-sidewrap]").hidden = !(l && l.sided);
        body.querySelector("[data-cy-inframe]").hidden = !inFrame;
        // Decision 354 (CHQ81, CHQ82): the book's guide for the category, and the tick only where the data says a part can be restorative.
        body.querySelector('[data-cy-f="sanCost"]').placeholder = c.sanHint || "";
        body.querySelector("[data-cy-restorative]").hidden = c.restorative!==true;
      };
      sel.addEventListener("change", show); loc.addEventListener("change", show); show();
      // What it gives: up to six lines of [a stat | a Skill's checks] [which] [+n] [Remove]. The engine says what is wrong with one.
      const list = body.querySelector("[data-cy-givelist]"), addGive = body.querySelector("[data-cy-addgive]"), maxGives = 6;
      const giveRow = g => { const isStat = !g || g.type==="stat", which = g ? (isStat ? g.stat : (g.skills||[])[0]) : "", n = g ? (isStat ? g.plus : g.amount) : 1;
        return `<div class="cy-give" data-cy-give${!isStat && g.skills.length>1 ? ` data-cy-gskills="${esc(JSON.stringify(g.skills))}"` : ""}><select data-cy-gtype aria-label="Bonus to">${cyOpt("stat", "A stat", isStat)}${cyOpt("checkMod", "A Skill's checks", !isStat)}</select>
          <select data-cy-gwhich aria-label="Which">${isStat ? D.stats.map(x=>cyOpt(x.id, x.id, x.id===which)).join("") : D.skills.map(x=>cyOpt(x.id, x.name, x.id===which)).join("")}</select>
          <input type="text" inputmode="numeric" data-cy-gnum aria-label="Bonus" size="2" value="${esc(n)}">
          <button type="button" class="btn sm" data-cy-gdel aria-label="Remove this bonus">Remove</button></div>`; };
      const syncAdd = () => { addGive.disabled = list.querySelectorAll("[data-cy-give]").length>=maxGives; };
      const wireGive = row => {
        const t = row.querySelector("[data-cy-gtype]"), w = row.querySelector("[data-cy-gwhich]");
        t.onchange = ()=>{ w.innerHTML = t.value==="stat" ? D.stats.map(x=>cyOpt(x.id, x.id, false)).join("") : D.skills.map(x=>cyOpt(x.id, x.name, false)).join(""); };
        row.querySelector("[data-cy-gdel]").onclick = ()=>{ row.remove(); syncAdd(); addGive.focus(); };
      };
      const putGive = g => { list.insertAdjacentHTML("beforeend", giveRow(g)); wireGive(list.lastElementChild); syncAdd(); };
      for (const g of (raw && raw.grants) || []) putGive(g);
      addGive.onclick = ()=>{ putGive(null); const last = list.lastElementChild.querySelector("select"); if (last) last.focus(); };
      const readGives = () => [...list.querySelectorAll("[data-cy-give]")].map(row=>{
        const t = row.querySelector("[data-cy-gtype]").value, which = row.querySelector("[data-cy-gwhich]").value, n = row.querySelector("[data-cy-gnum]").value.trim();
        // A part from a file may name several Skills; the dialog shows the first, and keeps the rest while it is left as it was.
        let kept = null; try { kept = JSON.parse(row.dataset.cyGskills || "null"); } catch (e) { kept = null; }
        const skills = Array.isArray(kept) && kept[0]===which && t==="checkMod" ? kept : [which];
        return t==="stat" ? { type:"stat", stat:which, plus:n } : { type:"checkMod", skills, amount:n };
      });
      const disc = body.querySelector("[data-cy-discount]");
      const showDisc = () => { const c = body.querySelector('[name="cyshop"]:checked'); disc.hidden = !(c && c.value==="chop"); };
      body.addEventListener("change", showDisc); showDisc();
      foot.querySelector("[data-cy-go]").onclick = ()=>{
        const c = cat(sel.value), f = k => cyVal(body, k), chk = k => body.querySelector(`[data-cy-f="${k}"]`).checked;
        const data = { name:f("name"), location:f("location"), side:f("side"), energy:f("energy"), draws:f("draws"),
          sanCost:f("sanCost"), restorative:c.restorative===true && chk("restorative"), singleUse:chk("singleUse"), price:f("price"), shop:cyReadShop(body), notes:f("notes"), grants:readGives() };
        if (c.inFrame) { data.location = ""; data.side = ""; }
        if (rid) return cyTry(body, x=>Engine.editCyberware(x, rid, data), `Edited ${data.name.trim() || (row && row.name) || "a part"}`, "#main " + attrSel("data-cy-edit", rid));
        const add = { ...data, category:sel.value, frame:f("frame") };
        cyTry(body, x=>Engine.installCyberware(x, add), res=>`Installed ${res.name}${res.where ? ` (${res.where})` : ""}`, res=>"#main " + attrSel("data-cy-edit", res.rid));
      };
    } });
}
// A Body Shop part (Decision 357): the choices it leaves open, asked before it goes in: the Frame, the side, a rolled SAN, restorative, where the
// work was done. A Buy shows its price; one commit is one Undo. With `rid` it edits those choices on an installed row and nothing else.
function openBodyShopDialog(id, opts){
  const ch = S.ch; if (!ch) return;
  const rid = opts && opts.rid || null, buy = !!(opts && opts.buy && !rid);
  const raw = rid ? (ch.cyberware||[]).find(r=>r && r.rid===rid) : null;
  const fit = Engine.catalogFits(ch, id, rid), line = Engine.catalogLine(ch, "cyberware", id);
  if (!line) return;
  if (fit.why && !rid){ notice(fit.why); return; }
  const r = raw || { frame:null, side:"", sanCost:null, restorative:false, shop:null, notes:"" };
  const cr = Engine.creditSymbol();
  const frameField = fit.frames.length ? `<label class="field"><span>Which Frame?</span><select data-cy-f="frame">${cyOpt("", "Choose", !r.frame)}${fit.frames.map(f=>cyOpt(f.rid, f.name, f.rid===r.frame)).join("")}</select></label>` : "";
  const sideField = fit.sided ? `<label class="field"><span>Side</span><select data-cy-f="side">${cyOpt("", "Choose", !r.side)}${fit.sides.map(x=>cyOpt(x, x==="left" ? "Left" : "Right", r.side===x)).join("")}</select></label>` : "";
  const sanField = fit.sanDie ? `<label class="field"><span>Rolled SAN (${esc(fit.sanDie)})</span><input type="text" inputmode="numeric" data-cy-f="sanCost" value="${r.sanCost==null ? "" : esc(r.sanCost)}"></label>` : "";
  const restField = fit.restorative ? `<label class="check"><input type="checkbox" data-cy-f="restorative" ${r.restorative ? "checked" : ""}> Restorative</label>` : "";
  openModal({ title: rid ? `Edit ${line.name}` : buy ? `Buy ${line.name}` : `Add ${line.name}`,
    html:`<div class="cy-dlg" data-cydlg data-cyshopdlg>
      <p class="lo-sub">${esc([line.categoryName, line.energy ? `${line.energy} Energy${line.draws==="use" ? " per use" : ""}` : "", line.san ? `SAN cost ${line.san}` : ""].filter(Boolean).join(" · "))}</p>
      <p>${esc(line.effect)}</p>${line.playerNote ? `<p class="step-note">${esc(line.playerNote)}</p>` : ""}
      ${frameField}${sideField}${sanField}${restField}${cyShopFields(r.shop)}
      ${buy ? `<p class="lo-sub" data-cyprice></p>` : ""}
      <label class="field"><span>Notes</span><textarea rows="2" data-cy-f="notes" maxlength="2000">${esc(r.notes||"")}</textarea></label>
      <p class="enc-err" role="alert" data-cywhy-in ${rid && fit.why ? "" : "hidden"}>${rid && fit.why ? esc(fit.why) : ""}</p></div>`,
    foot:`<button class="btn" data-modalclose>Cancel</button><button class="btn primary" data-cy-go>${rid ? "Save" : buy ? "Buy" : "Install"}</button>`,
    returnTo: rid ? attrSel("data-cy-edit", rid) : "[data-cy-shop]",
    bind:(body, foot)=>{
      const disc = body.querySelector("[data-cy-discount]"), price = body.querySelector("[data-cyprice]");
      const show = () => {
        const c = body.querySelector('[name="cyshop"]:checked'), chop = !!c && c.value==="chop";
        disc.hidden = !chop;
        if (price){
          const d = chop ? Math.min(100, Math.max(0, Math.floor(Number(cyVal(body, "discount")) || 0))) : 0;
          price.textContent = line.price==null ? "" : `You pay ${Math.floor(line.price * (100 - d) / 100).toLocaleString("en-US")}${cr}`;
        }
      };
      body.addEventListener("input", show); body.addEventListener("change", show); show();
      foot.querySelector("[data-cy-go]").onclick = ()=>{
        const rest = body.querySelector('[data-cy-f="restorative"]');
        const choices = { frame:cyVal(body, "frame"), side:cyVal(body, "side"), sanCost:cyVal(body, "sanCost"), restorative:!!(rest && rest.checked), shop:cyReadShop(body), notes:cyVal(body, "notes") };
        if (rid) return cyTry(body, x=>Engine.editCyberware(x, rid, choices), `Edited ${line.name}`, "#main " + attrSel("data-cy-edit", rid));
        const heading = () => { const sect = document.querySelector("#main [data-cysect]"); return sect && sect.previousElementSibling; };
        cyTry(body, x=>Engine.installCatalog(x, id, choices, { buy }), res=>`${buy ? "Bought" : "Installed"} ${res.name}${res.where ? ` (${res.where})` : ""}${res.paid ? ` (−${res.paid}${cr})` : ""}`, heading);
      };
    } });
}
function bindCyberware(main, ch){
  const edits = () => [...document.querySelectorAll("#main [data-cy-edit]")];
  main.querySelectorAll("[data-cy-nci]").forEach(b=>b.onclick = ()=>openNciDialog(null));
  main.querySelectorAll("[data-cy-class]").forEach(b=>b.onclick = ()=>openNciDialog(b.dataset.cyClass));
  main.querySelectorAll("[data-cy-add]").forEach(b=>b.onclick = ()=>openPartDialog(null));
  main.querySelectorAll("[data-cy-shop]").forEach(b=>b.onclick = ()=>openCatalog("cyberware"));
  main.querySelectorAll("[data-cy-maint]").forEach(b=>b.onclick = ()=>openMaintenanceDialog());
  main.querySelectorAll("[data-cy-edit]").forEach(b=>b.onclick = ()=>{
    const row = Engine.cyberware(ch).rows.find(r=>r.rid===b.dataset.cyEdit);
    if (row && row.catalog) openBodyShopDialog(row.id, { rid:row.rid }); else openPartDialog(b.dataset.cyEdit);
  });
  // Calibrated in Downtime: one session off a part's Integration, one Undo. Focus stays on the button, or goes to Edit when the count reaches 0.
  main.querySelectorAll("[data-cy-cal]").forEach(b=>b.onclick = ()=>{
    const rid = b.dataset.cyCal, dry = Engine.calibrateCyberware(clone(ch), rid);
    if (!dry.ok){ notice(dry.why); return; }
    commit("cyberware", `${dry.name} calibrated`, ()=>{ Engine.calibrateCyberware(ch, rid); });
    takeFocus(document.querySelector(`#main ${attrSel("data-cy-cal", rid)}`) || document.querySelector(`#main ${attrSel("data-cy-edit", rid)}`) || document.querySelector("#main [data-cy-class]"));
  });
  main.querySelectorAll("[data-cypulse]").forEach(b=>b.onclick = ()=>{
    const dry = Engine.emPulse(clone(ch));
    if (!dry.ok || !dry.fried){ notice(dry.why || "Nothing here answers a pulse."); return; }
    commit("cyberware", `EM pulse: ${andList(dry.names)} fried`, ()=>{ Engine.emPulse(ch); });
    const sect = document.querySelector("#main [data-cysect]");
    takeFocus(sect && sect.previousElementSibling);
  });
  main.querySelectorAll("[data-cy-issued]").forEach(b=>b.onclick = ()=>{
    const probe = clone(ch), dry = Engine.installIssued(probe);
    if (!dry.ok || !dry.installed.length){ notice("There's nothing to install."); return; }
    commit("cyberware", `Installed your Interpreter's ${dry.installed[0].replace(/ NCI$/, "")} NCI${sanTail(Engine.sanState(ch).max, Engine.sanState(probe).max)}`, ()=>{ Engine.installIssued(ch); });
    takeFocus(document.querySelector("#main [data-cy-class]"));
  });
  main.querySelectorAll("[data-cy-rm]").forEach(b=>b.onclick = ()=>{
    const rid = b.dataset.cyRm, v = Engine.cyberware(ch), at = edits().indexOf(main.querySelector(`[data-cy-edit="${rid}"]`));
    const row = v.rows.find(r=>r.rid===rid), isNci = !!v.nci && v.nci.rid===rid || v.extraNci.includes(rid);
    const mods = row && row.category==="frame" ? v.rows.filter(m=>m.frame===rid) : [];
    const powered = isNci && v.nci && v.nci.rid===rid ? v.rows.filter(r=>r.powered) : [];
    const probe = clone(ch), dry = Engine.removeCyberware(probe, rid);
    if (!dry.ok){ notice(dry.why); return; }
    const label = (isNci ? "Removed the NCI" : mods.length ? `Removed ${row.name} and ${mods.length} ${mods.every(m=>m.category==="mod") ? "Mod" : "part"}${mods.length===1 ? "" : "s"}` : `Removed ${row.name}`) + sanTail(Engine.sanState(ch).max, Engine.sanState(probe).max);
    const go = () => {
      commit("cyberware", label, ()=>{ Engine.removeCyberware(ch, rid); });
      const now = edits();
      takeFocus(now[Math.min(Math.max(at, 0), now.length-1)] || document.querySelector("#main [data-cy-add]") || document.querySelector("#main [data-cy-nci]") || document.querySelector("#main [data-cy-rm]"));
    };
    if (mods.length) askFirst({ title:`Remove ${row.name}?`, text:`${andList(mods.map(m=>m.name))} ${mods.length===1 ? "goes" : "go"} with it.`, yes:"Remove it", then:go });
    else if (powered.length) askFirst({ title:"Remove the NCI?", text:`${andList(powered.map(p=>p.name))} ${powered.length===1 ? "stays" : "stay"} installed, and will need an NCI to run.`, yes:"Remove it", then:go });
    else go();
  });
}

// ── Sheet: loadout ──────────────────────────────────────────
function renderShLoadout(){
  const ch=S.ch;
  const head = sheetHeader("Loadout");
  // W5: a jump to each section, from the sections this page drew. Anchors
  // and scroll rather than sub-tabs, so print and Ctrl-F see the whole page.
  const secs = sectionList("lo");
  let h = secs.sect("Weapons") + weaponRowsHtml(ch);
  h += secs.sect("Armor") + armorRowsHtml(ch);
  h += secs.sect("Gear") + gearRowsHtml(ch);
  h += secs.sect("Cybernetics") + cyberwareHtml(ch);

  // What you carry: an archetype's `table` panels (a saved Cyborg's Installed
  // Cybernetics, after the Cybernetics section above, CHQ43). What it lets you do is on Character; a form switch is on
  // Main (Decision 282).
  for (const p of Engine.archPanels(ch)){
    if (p.type!=="table") continue;
    h += secs.sect(p.title) + editTable(panelRows(ch, p.id), p.columns, p.id, "Add row");
  }
  return head + jumpBarHtml(secs.list, { row:true }) + h;
}

// A toggle panel (Decision 195): one switch of its options. An option that
// does something says what, and what entering it costs (a Forge Fang's HL);
// one that does nothing the engine models still says to apply it by hand.
// Main is its only home, since shifting is a combat action (Decision 282).
function togglePanelHtml(ch, p){
  const opts = Engine.toggleView(ch, p), f = Engine.formView(ch);
  const costText = c => `${c.hl} HL${c.category?` of ${c.category} damage`:""}`;
  let h = `<div class="form-toggle" role="group" aria-label="${esc(p.title||"")}">` + opts.map(o=>
    `<button class="${o.on?"on":""}" aria-pressed="${o.on}" data-ptoggle="${esc(p.id)}|${esc(o.name)}">${esc(o.name)}${o.cost?` <small>(${esc(costText(o.cost))})</small>`:""}</button>`).join("") + `</div>`;
  const on = opts.find(o=>o.on);
  if (f && f.panelId===p.id){
    if (f.ended) h += noticeHtml(f.name, f.endsText);
    if (f.summary) h += `<p class="step-note">${esc(f.summary)}</p>`;
    h += (f.changedBy||[]).map(c=>`<p class="step-note"><b>${esc(c.name)}:</b> ${esc(c.text)}</p>`).join("");
  } else if (on && on.text) h += `<p class="step-note"><b>${esc(on.name)}:</b> ${esc(on.text)}</p>`;
  else if (!opts.some(o=>o.does || o.text)) h += `<p class="step-note">${esc(copy("applyFromText"))}</p>`;
  return h;
}
// The natural group (Decision 290), as Main's weapon rows: one heading with the count and what it means, then every natural
// line (the form's, the archetype's, Fists), computed like a catalog weapon's: the Skill's total to hit, BOD+n to damage.
// Everything comes from Engine.naturalAttacks, which print reads too. Its words are data, so a row says "AP while Death Touch is active"
// only because the engine found the grant; nothing here decides what is natural.
// A line's sub-line: where it comes from, its rank and Skill, and its kind when the name doesn't already say it.
function naturalSubParts(w){
  const kind = ((((D.weaponRules||{}).naturalAttacks||{}).kinds||[]).find(k=>k.id===w.kind)||{}).name || "";
  const from = w.source==="form" ? `${w.from} form` : w.from;
  return [from, w.rank!=null ? `rank ${w.rank}` : "", w.skill, ...(w.extra||[]), kind && !w.name.toLowerCase().includes(kind.toLowerCase()) ? kind : "",
    ...(w.source==="chrome" ? [w.damageType && w.damageType!=="Normal" ? w.damageType : "", w.energyText, w.useNote, w.playerNote] : [])].filter(Boolean);
}
function naturalGroupHtml(ch){
  const n = Engine.naturalAttacks(ch);
  if (!n.lines.length) return "";
  const head = n.heading ? `<tr class="nat-head"><td colspan="5"><b>${termsHtml(n.heading)}</b>${n.each||n.rules?`${n.more?` <button type="button" class="btn sm ghost nat-more" data-natmore aria-expanded="false" aria-controls="nat-rules">${esc(n.more)}</button>`:""}<div class="lo-sub${n.more?" nat-rules":""}" id="nat-rules">${termsHtml([n.each, n.rules].filter(Boolean).join(" "))}</div>`:""}</td></tr>` : "";
  return head + n.lines.map(w=>`<tr class="nat-row${w.off?" off":""}" data-natural="${esc(w.kind)}"><td>${esc(w.name)}<div class="lo-sub">${naturalSubParts(w).map(esc).join(" · ")}</div>${w.off?`<div class="lo-sub">${esc(w.offText)}</div>`:""}${(w.tags||[]).length?`<div class="tags">${tagChipsHtml(w.tags)}</div>`:""}${condLinesHtml(w)}</td>
    <td class="num">${w.attack==null?"—":attackText(w.attack)}${bonusLinesHtml(w, "acc")}</td><td class="num">${w.damage!=null?w.damage:esc(w.damageFormula||"—")}${bonusLinesHtml(w, "damage")}</td>
    <td class="num">—</td><td class="num">—</td></tr>`).join("");
}

// What a chosen specialization's creation choices hold (Decision 200): the
// power or weapon picked, or the words written, as the wizard left them.
function chosenChoicesHtml(ch, o){
  const rows = Engine.optionChoices(ch).filter(c=>c.origin===o.id).map(c=>{
    if (c.type==="text") return `<div class="desc"><b>${esc(c.name)}</b>${c.fields.map(f=>`
${esc(f.name)}: ${f.value.trim()?esc(f.value):"—"}`).join("")}</div>`;
    return `<div class="desc"><b>${esc(c.name)}:</b> ${c.option?esc(c.option.name||c.value):"none chosen"}</div>`;
  });
  return rows.join("");
}
// The weapons the archetype gives (Decision 200): a trait's bite, a held
// power's claws and a creation choice's weapon, computed like the form's. One
// a toggle silences says so instead of a number.
// Chrome weapons that aren't natural (an arm cannon, Decision 358), after the group: range and RoF as the part says them, an attack total
// only where the data names a Skill, and Use on the Chrome panel (the engine's useNote), where the Energy is billed.
// What the part says that Main's columns don't hold: Skill, damage type, range, reach, radius, ACC, then Energy and the notes. Print reads it too.
function chromeSubParts(w, noRange){
  return [w.from, w.skill, w.damageType && w.damageType!=="Normal" ? w.damageType : "", noRange || !w.range ? "" : `Range ${w.range}`, w.reach ? `Reach ${w.reach}` : "", w.radius ? `Radius ${w.radius}` : "",
    w.acc ? `ACC ${w.acc>0 ? "+" : "−"}${Math.abs(w.acc)}` : "", w.energyText, w.useNote, w.playerNote].filter(Boolean);
}
function chromeWeaponRowsHtml(ch){
  return Engine.chromeAttacks(ch).filter(w=>!w.kind).map(w=>{
    const sub = chromeSubParts(w).map(esc).join(" · ");
    return `<tr data-chromeweapon="${esc(w.rid)}"><td>${esc(w.name)}<div class="lo-sub">${sub}</div>${(w.tags||[]).length?`<div class="tags">${tagChipsHtml(w.tags)}</div>`:""}</td>
    <td class="num">${w.attack==null?"—":attackText(w.attack)}</td><td class="num">${w.damage!=null?w.damage:esc(w.damageFormula||"—")}</td>
    <td class="num">${esc(w.rof||"—")}</td><td class="num">${esc(w.capacity||"—")}</td></tr>`; }).join("");
}
function archetypeWeaponRowsHtml(ch){
  return Engine.archetypeWeapons(ch).filter(w=>!w.kind).map(w=>{
    const sub = [w.from, w.rank!=null?`rank ${w.rank}`:"", w.skill, ...w.extra].filter(Boolean).map(esc).join(" · ");
    return `<tr class="${w.off?"off":""}"><td>${esc(w.name)}<div class="lo-sub">${sub}</div>${w.off?`<div class="lo-sub">${esc(w.offText)}</div>`:""}${w.tags.length?`<div class="tags">${tagChipsHtml(w.tags)}</div>`:""}${condLinesHtml(w)}</td>
    <td class="num">${w.attack==null?"—":attackText(w.attack)}</td><td class="num">${w.damage!=null?w.damage:esc(w.damageFormula||"—")}${bonusLinesHtml(w, "damage")}</td>
    <td class="num">—</td><td class="num">—</td></tr>`; }).join("");
}
// Feeding (Decision 201): what the hunger says at RoU or under, the kinds of
// blood with what each HL gives back, and a day unfed. Each press is one Undo.
function feedPanelHtml(ch, p){
  const v = Engine.feedView(ch, p), st = S.feed && S.feed.panel===p.id ? S.feed : { kind:(v.kinds[0]||{}).id, hl:"" };
  let h = v.low ? noticeHtml(v.lowName || p.title, v.lowText) : "";
  if (v.max==null) return h + `<p class="step-note">Your SFR has no maximum yet.</p>`;
  h += `<p class="step-note">${v.kinds.map(k=>`<b>${esc(k.name)}</b> (${esc(k.text)}): ${k.perHL} SFR per HL${k.upTo<v.max?`, up to ${k.upTo}`:""}${k.by.length?` (${k.by.map(esc).join(", ")})`:""}`).join(" · ")}.</p>`;
  h += `<div class="hitrow feed-row"><div class="form-toggle" role="group" aria-label="What you're feeding on">${v.kinds.map(k=>
      `<button class="${st.kind===k.id?"on":""}" aria-pressed="${st.kind===k.id}" data-feedkind="${esc(p.id)}|${esc(k.id)}">${esc(k.name)}</button>`).join("")}</div>
    <input type="text" inputmode="numeric" pattern="[0-9]*" data-feedhl="${esc(p.id)}" value="${esc(st.hl)}" placeholder="HL" aria-label="${esc(v.unit||"HL drained")}" style="width:64px">
    <button class="btn sm primary" data-feed="${esc(p.id)}">Feed</button>
    ${v.unfed?`<button class="btn sm" data-unfed="${esc(p.id)}">${esc(v.unfed.label)} (−${v.unfed.amount})</button>`:""}
    ${v.unrested?`<button class="btn sm" data-unrested="${esc(p.id)}" title="${esc(v.unrested.text)}">${esc(v.unrested.label)} (−${v.unrested.amount})</button>`:""}</div>`;
  if (v.unrested && v.unrested.text) h += `<p class="step-note">${esc(v.unrested.text)}</p>`;
  return h;
}

// ── Sheet: notes ─────────────────────────────────────────────────────
// The listed notes are Decision 323's list over `noteCards`, drawn by shared.js's renderer (Decision 324); the free text under them
// is `notes`, as it was. Group by, the tag filter and what's open are view state (S.snBy, S.snTag, S.snOpen...): never saved.
// The GM's read-only seat draws the same page (S.screen is "table"): no Add, no Edit, but Group by, the tags and a note stay live.
const shSessionLabel = s => (String(s.title||"").trim() || "Session") + (s.date ? ` · ${s.date}` : "");
// Newest session first on a tie: the Log is oldest first, and sessionList keeps a tie in the order it's given.
const shLogSessions = ch => (Array.isArray(ch.sessions) ? ch.sessions : []).filter(s=>s && typeof s==="object" && typeof s.id==="string").slice().reverse();
const shNotesView = () => ({ by:S.snBy, tag:S.snTag });
const shNoteBtn = (kind, n) => kind==="edit"
  ? `<button type="button" class="btn sm" data-nedit="${esc(n.id)}" aria-label="Edit ${esc(noteName(n))}">Edit</button>`
  : `<button type="button" class="btn sm primary" data-ndone="${esc(n.id)}" aria-label="Done editing ${esc(noteName(n))}">Done</button>`;
function shNotesListHtml(ch, ro){
  const cards = (Array.isArray(ch.noteCards) ? ch.noteCards : []).filter(n=>n && typeof n==="object");
  if (S.snTag && !Engine.noteTagsInUse(cards).some(x=>x.toLowerCase()===S.snTag.toLowerCase())) S.snTag=null;   // the last note holding it let go
  const logs = shLogSessions(ch), sessions = Engine.sessionList({ sessions:logs });
  const add = ro ? "" : `<div class="note-add"><button class="btn primary" data-snew>New note</button></div>`;   // not a <p>: the read-only copy has none, and phone-check holds the two to one width
  if (!cards.length) return `<p class="step-note">No notes yet.</p>${add}`;
  return notesListHtml(cards, logs, shNotesView(), { open:S.snOpen, editing:S.snEdit, editable:!ro, pin:S.snNew, held:S.snHold,
    sessions:sessions.map(s=>({ id:s.id, label:shSessionLabel(s) })),
    sessionLabel:id=>{ const s=logs.find(x=>x.id===id); return s ? shSessionLabel(s) : ""; },
    editBtn:n=>shNoteBtn("edit", n), doneBtn:n=>shNoteBtn("done", n) }) + add;
}
function renderShNotes(){
  const ch = S.ch, ro = S.screen==="table";
  // What's open is the view of one character's Notes tab: another character starts clean (the section's own exit is in app.js).
  const who = ch.meta && ch.meta.id;
  if (S.snFor!==who){ S.snFor=who; S.snOpen=S.snEdit=S.snNew=S.snHold=S.snTag=null; }
  let h = sheetHeader("Notes");
  h += shNotesListHtml(ch, ro);
  h += `<label class="field"><span>Free notes</span>
    <textarea data-notes style="min-height:340px" placeholder="Contacts. Debts. The thing you saw that no one believes.">${esc(ch.notes)}</textarea></label>`;
  return h;
}

// ── Sheet: ADMIN (free edit) ───────────────────────────────────────────
// Direct edits to stored inputs, bypassing creation caps/pools. Every change
// here routes through commit(), so it lands in the Activity Log and is undoable.
function renderShAdmin(){
  const ch=S.ch;
  let h = sheetHeader("Admin — Free Edit", termsHtml(copy("introAdmin")));

  // Non-blocking budget echo so you can see the consequences of an edit.
  const sp=Engine.statPool(ch), kp=Engine.skillPool(ch), bal=Engine.cp(ch);
  const sLeft=sp&&sp.total!=null ? sp.total-Engine.statSpent(ch) : null;
  const kLeft=kp&&kp.total!=null ? kp.total-Engine.skillSpent(ch) : null;
  const fmt=(n)=> n==null?"—":(n>=0?n+" left":(-n)+" over");
  // Decision 150: a character locked under the earlier creation table can't
  // be measured against today's pools, so it isn't.
  h += ch.creation.earlierTable ? `<div class="trk"><h2>Budgets</h2>
    <span class="sub" style="flex-basis:auto">Built under the earlier creation table, so there's nothing to measure these edits against.</span></div>`
    : `<div class="trk"><h2>Budgets</h2>
    <span class="sub" style="flex-basis:auto">Stat Points ${fmt(sLeft)} · Skill Points ${fmt(kLeft)} · CP ${bal?fmt(bal.left):"—"}</span>
    <span class="sub">Reference only — admin edits never block on these.</span></div>`;
  h += `<div class="trk"><h2>Maximums</h2><button class="btn sm" data-admin-adjmax>${esc(copy("adminAdjustMaximum"))}</button></div>`;

  // Identity
  const idf=(k,label,type)=>`<label class="field"><span>${esc(label)}</span><input type="${type||"text"}" data-admin-id="${k}" value="${esc(ch.identity[k]==null?"":ch.identity[k])}"></label>`;
  h += `<div class="sect" role="heading" aria-level="2">Identity</div><div class="grid-3">`
     + idf("name","Name")+idf("age","Age","number")+idf("build","Build")
     + idf("hair","Hair")+idf("eyes","Eyes")+idf("skin","Skin") + `</div>
    ${taglessToggleHtml(ch, "admin-tagless")}
    <label class="check"><input type="checkbox" data-admin-keepzero ${ch.houseRules&&ch.houseRules.keepDamagePastZero===true?"checked":""}> Keep damage past zero (grittier: healing counts up from the full total)</label>
    <label class="check"><input type="checkbox" data-admin-training ${ch.houseRules&&ch.houseRules.training===true?"checked":""}> Training (optional rule): train a ${esc(trainingStatsText())} Skill you already have with Çredits; the rank arrives at the next Milestone</label>
    <label class="field"><span>History</span><textarea data-admin-id="history" style="min-height:64px">${esc(ch.identity.history||"")}</textarea></label>`;

  // Campaign & archetype (destructive)
  h += `<div class="sect" role="heading" aria-level="2">Campaign &amp; Archetype</div>`;
  h += `<div class="trk"><h2>Power Level</h2>
    <select data-admin-pl>${D.powerLevels.map(p=>`<option value="${p.id}" ${ch.creation.powerLevel===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}</select>
    <span class="sub">Changes every cap (Max Skill Rank, Max Character Point Boost, and an archetype's Max Starting Rank) and the CP budget. Stored values don't move, so the sheet may read "over" until you adjust them.</span></div>`;
  h += `<div class="trk"><h2>Archetype</h2>
    <select data-admin-arch><option value="">— none —</option>${D.archetypes.filter(a=>!a.retired || a.id===ch.identity.archetype).map(a=>`<option value="${a.id}" ${ch.identity.archetype===a.id?"selected":""}>${esc(a.name)}</option>`).join("")}</select>
    <span class="sub" style="color:var(--magenta)">⚠ Changing archetype clears every archetype-specific choice — focus / stat-bonus allocations, specialization, disciplines, natural advantages. One undo brings it all back.</span></div>`;
  h += adminWriteInHtml(ch) + adminArchChoicesHtml(ch);

  // Stats — base + IP
  h += `<div class="sect" role="heading" aria-level="2">Stats — base + IP</div><div class="alloc">`;
  for (const s of D.stats){
    const st=ch.stats[s.id], v=Engine.statValue(ch,s.id), m=Engine.statMod(v);
    h += `<div class="alloc-row"><div class="name">${s.id} <small>value ${v} (${modText(m)})</small></div>
      <div class="admin-steppers">
        <span class="lbl">base ${st.base}</span>
        <button class="btn sm" data-admin-stat="${s.id}|base|-1">−</button><button class="btn sm" data-admin-stat="${s.id}|base|1">+</button>
        <span class="lbl">IP ${st.ipe}</span>
        <button class="btn sm" data-admin-stat="${s.id}|ipe|-1">−</button><button class="btn sm" data-admin-stat="${s.id}|ipe|1">+</button>
      </div><span class="mod"></span></div>`;
  }
  h += `</div><p class="step-note">TOL and WILL are worked out from other Stats, so they don't change here.</p>${sheetLine("tolWillWhere")}`;

  // Skills — rank + IP
  h += `<div class="sect" role="heading" aria-level="2">Skills — rank + IP</div><div class="alloc">`;
  const trained=D.skills.filter(s=>ch.skills[s.id]);
  if (!trained.length) h += `<p class="step-note">No trained skills.</p>`;
  for (const s of trained){
    const sk=ch.skills[s.id];
    h += `<div class="alloc-row"><div class="name">${esc(s.name)} <small>rank ${sk.rank}${sk.ipe?` · +${sk.ipe} IP`:""}</small></div>
      <div class="admin-steppers">
        <span class="lbl">rank ${sk.rank}</span>
        <button class="btn sm" data-admin-skill="${s.id}|rank|-1">−</button><button class="btn sm" data-admin-skill="${s.id}|rank|1">+</button>
        <span class="lbl">IP ${sk.ipe}</span>
        <button class="btn sm" data-admin-skill="${s.id}|ipe|-1">−</button><button class="btn sm" data-admin-skill="${s.id}|ipe|1">+</button>
        <button class="btn sm danger" data-admin-skill="${s.id}|remove|0">remove</button>
      </div><span class="mod"></span></div>`;
  }
  h += `</div>`;
  const untr=D.skills.filter(s=>!ch.skills[s.id]);
  if (untr.length) h += `<div class="trk"><h2>Add skill</h2>
    <select data-admin-addskill><option value="">— pick —</option>${untr.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select>
    <button class="btn sm" data-admin-addskill-go="1">Add at rank 1</button></div>`;

  // Advantages
  h += `<div class="sect" role="heading" aria-level="2">Advantages</div><div class="alloc">`;
  if (!ch.advantages.length) h += `<p class="step-note">None.</p>`;
  // Rows are addressed by position, never by id or notes: both come from the
  // character file, and notes is free text (B16, A11).
  ch.advantages.forEach((a, i)=>{
    const def=Engine.advById(a.id)||{name:a.id};
    h += `<div class="alloc-row"><div class="name">${esc(def.name)}${a.source==="natural"?' <span class="chip">natural</span>':""} <small>rank ${a.rank}</small>${Number.isInteger(def.maxRank) && a.rank>def.maxRank ? ` <small>${esc(def.name)}'s top rank is now ${def.maxRank}.</small>` : ""}</div>
      <div class="admin-steppers">
        <button class="btn sm" data-admin-adv="${i}|-1">−</button>
        <button class="btn sm" data-admin-adv="${i}|1">+</button>
        <button class="btn sm danger" data-admin-adv="${i}|x">remove</button>
      </div><span class="mod"></span></div>`;
  });
  h += `</div>`;
  const addAdv=D.advantages.filter(d=>!ch.advantages.some(a=>a.id===d.id && a.source!=="natural"));
  if (addAdv.length) h += `<div class="trk"><h2>Add advantage</h2>
    <select data-admin-addadv><option value="">— pick —</option>${addAdv.map(d=>`<option value="${d.id}">${esc(d.name)} (${d.cost} CP)</option>`).join("")}</select>
    <button class="btn sm" data-admin-addadv-go="1">Add</button></div>`;

  // Disadvantages
  h += `<div class="sect" role="heading" aria-level="2">Disadvantages</div><div class="alloc">`;
  if (!ch.disadvantages.length) h += `<p class="step-note">None.</p>`;
  ch.disadvantages.forEach((d, i)=>{
    const def=Engine.disById(d.id)||{name:d.id};
    h += `<div class="alloc-row"><div class="name">${esc(def.name)} <small>rank ${d.rank}</small></div>
      <div class="admin-steppers">
        <button class="btn sm" data-admin-dis="${i}|-1">−</button><button class="btn sm" data-admin-dis="${i}|1">+</button>
        <button class="btn sm danger" data-admin-dis="${i}|x">remove</button>
      </div><span class="mod"></span></div>`;
  });
  h += `</div>`;
  const addDis=D.disadvantages.filter(x=>!ch.disadvantages.some(d=>d.id===x.id));
  if (addDis.length) h += `<div class="trk"><h2>Add disadvantage</h2>
    <select data-admin-adddis><option value="">— pick —</option>${addDis.map(x=>`<option value="${x.id}">${esc(x.name)} (+${x.pointsGranted} CP)</option>`).join("")}</select>
    <button class="btn sm" data-admin-adddis-go="1">Add</button></div>`;

  // LUCK bonus
  h += `<div class="sect" role="heading" aria-level="2">Resources</div>
    <div class="trk"><h2>LUCK bonus</h2><span class="big gold">${ch.trackers.luck.bonus}</span>
    <button class="btn sm" data-admin-luck="-1">−1</button><button class="btn sm" data-admin-luck="1">+1</button>
    <span class="sub">Buy-ups above the base of ${D.resources.luck.startingValue}.</span>${sheetLine("luckOnTrackers", null, { inline:true, cls:"sub" })}</div>
    ${crankOn()?`<div class="trk"><h2>CRANK rep</h2><span class="big">${Engine.crankState(ch).rep}</span>
    <button class="btn sm" data-admin-crank="-1">−1</button><button class="btn sm" data-admin-crank="1">+1</button>
    <span class="sub">Corrections only.</span>${sheetLine("crankJobsWhere", null, { inline:true, cls:"sub" })}</div>`:""}`;
  return h;
}

// ── Print view — the front page, Skills, Loadout, Traits and Milestones, Notes, Cybernetics and the archetype, styled
// entirely by print.css.
// `ch` is optional: present renders live values via the engine; absent renders a blank fillable template built from game
// data alone — every label on a blank sheet comes from SHADOWS_DATA, not a character. Defense fills from the worn armor
// (Decision 100); its Nat column from Engine.naturalArmor() (Decision 104). A filled print draws Engine.restedCopy(ch)
// (Decision 416): what passes is left blank, with a place to write it.
// Portrait and landscape are one set of HTML (Decision 418): a layout only changes each page's class, and print.css does
// the rest. No renderer below asks which way up it is.
const PRINT_LAYOUTS = { portrait:{ cls:"p-port" }, landscape:{ cls:"p-land" } };
function pLine(v){ return `<span class="p-line">${v==null||v===""?"":esc(v)}</span>`; }
function pField(label, v, cls){ return `<div class="p-field${cls?" "+cls:""}"><span class="p-label">${esc(label)}</span>${pLine(v)}</div>`; }
// A number that changes: what it is now, an arrow and a line for what it becomes. On a blank sheet, one plain line.
function pNumField(label, v, cls){
  const was = v==null || v==="" ? "" : `<span class="p-was">${esc(v)} &rarr;</span>`;
  return `<div class="p-field p-num${cls?" "+cls:""}"><span class="p-label">${esc(label)}</span>${was}${pLine(null)}</div>`;
}
// What each printed page is called, on the page and over its lines in Pencil these in. The last one is the archetype's name.
function printPageNames(ch){
  const content = ch ? Engine.archetypeContent(ch) : null;
  return { front:"Front page", skills:"Skills", loadout:"Loadout", traits:"Traits and Milestones", notes:"Notes", chrome:"Cybernetics", archetype:(content && content.name) || "Archetype" };
}
function pBuildTag(page){
  // A small HUD-style build stamp, not the wordmark — the two numbers that
  // actually change when this layout does (APP_VERSION) or a character's
  // available content does (gamedataVersion), same pair the footer shows.
  return `<div class="p-buildtag"><span class="p-pagename">${esc(page)}</span> &middot; app <b>${esc(APP_VERSION)}</b> &middot; data <b>${esc(D.meta.gamedataVersion)}</b></div>`;
}
// Who the page belongs to, on every page: the wordmark, then the name (or a line to write it on), the TAG's bars and number
// (Decision 320) and the versions. print.css puts it across the top, at the bottom left or along the foot.
function pHead(ch, page){
  const name = ch && ch.identity.name;
  const who = name ? `<b class="p-who">${esc(name)}</b>` : `<div class="p-blankname"><span class="p-label">Name</span>${pLine(null)}</div>`;
  const tag = ch && intakeOf(ch) ? `<div class="p-intake">${Engine.tagReading(ch)?`<b>${esc(Engine.tagReading(ch).label)}</b>`:""}${intakeBarsSvg(intakeOf(ch))}<span>${esc(Engine.tagNumber(ch))}</span></div>` : "";
  return `<div class="p-head"><div class="p-wordmark">Shadows<small>Adventures in NYTE City</small></div><div class="p-name">${who}${tag}${pBuildTag(page)}</div></div>`;
}
// A Stat's badge: its glyph in a hexagon colored by the data's `group`. An unknown or missing group keeps the plain outline.
function pBadge(id, group){
  const g = /^[a-z]+$/.test(group||"") ? group : "none";
  return `<span class="p-hex p-g-${g}"><svg class="p-hexline" viewBox="0 0 100 88" aria-hidden="true"><path d="M26 2H74L98 44L74 86H26L2 44Z"/></svg><span class="p-glyph">${iconSvg(id)}</span></span>`;
}
function pStatsHtml(ch){
  const t = ch ? Engine.statTable(ch) : null;
  const group = id => (D.stats.find(x=>x.id===id) || D.derived.find(x=>x.id===id) || {}).group;
  const row = (id, g, label, a, b) => `<tr><td class="p-staticon">${pBadge(id, g)}</td><td>${esc(label)}</td><td class="num">${pLine(a)}</td><td class="num">${pLine(b)}</td></tr>`;
  let h = `<table class="p-stats"><thead><tr><th></th><th></th><th>Score</th><th>Bonus</th></tr></thead><tbody>` +
    D.stats.map(s=>{
      const r = t ? t[s.id] : null;
      return row(s.id, s.group, s.id, r&&r.value, r ? modText(r.mod) : null);
    }).join("") + `</tbody></table>`;
  const der = ch ? Engine.derived(ch) : null, luck = ch ? Engine.luckState(ch) : null, san = ch ? Engine.sanState(ch) : null;
  h += `<table class="p-stats p-pools"><thead><tr><th></th><th></th><th>Max</th><th>Current</th></tr></thead><tbody>` +
    row("WILL", group("WILL"), "WILL", der&&der.WILL, null) +
    row("TOL", group("TOL"), "TOL", der&&der.TOL, null) +
    row("LUCK", D.resources.luck.group, "LUCK", luck&&luck.max, null) +
    row("SAN", group("SAN"), "SAN", san&&san.max!=null ? san.max+"%" : null, null) +
    `</tbody></table>`;
  return h;
}
function pSkillCellsHtml(ch, category){
  return `<div class="p-cellrow">` + D.skills.filter(s=>s.category===category).map(s=>{
    const line = ch ? Engine.skillLine(ch, s.id) : null;
    return `<div class="p-skillcell"><span class="p-label">${esc(s.name)}</span>${pLine(line && pMod(checkText(line, "")))}</div>`;
  }).join("") + `</div>`;
}
// Which Pain Level band a given HL-lost count falls into — the same lookup Engine.painState() does per-character, but by
// index. The live sheet's Health track groups its boxes with it. Thresholds come from game data, never hardcoded.
function pPainBandFor(hlLost){
  const levels = D.resources.healthLevels.painLevels;
  let lvl = levels[0];
  for (const p of levels) if (hlLost >= p.hlLostThreshold) lvl = p;
  return lvl;
}
function pHealthHtml(ch){
  const hp = ch ? Engine.health(ch) : null;
  // The number in a box is the Skill penalty at that Health Level, for this character (Decision 416), and "Pain N" marks the
  // box where this character's Pain Level steps up.
  const ladder = Engine.painLadder(ch);
  // Health Levels cap at 10 regardless of character (Decision 64) — a safe, always-correct box count for the blank template.
  const levels = hp ? hp.levels : 10;
  const cells = Array.from({ length:levels }, (_, i)=>{
    const n = ladder.boxes[i]||0, label = n<0 ? "&minus;"+(-n) : String(n);
    const up = i>0 && ladder.levels[i]>ladder.levels[i-1] ? `Pain ${ladder.levels[i]}` : "";
    return `<div class="p-hl"><b>${label}</b><span class="p-pain">${up}</span><i></i></div>`;
  }).join("");
  const box = (label, v, cls) => `<div${cls?` class="${cls}"`:""}>${pLine(v)}<span class="p-label">${esc(label)}</span></div>`;
  return (ladder.only ? `<p class="p-only">${esc(ladder.only)}</p>` : "") +
    `<div class="p-hx"><div class="p-hlbands">${cells}</div><div class="p-hb">` +
    box("Health Levels", hp&&hp.levels) + box("HP per Level", hp&&hp.hpPer) + box("Total HP", hp&&hp.total) + box("HP now", null, "p-hpnow") +
    box("Withering (HP)", null, "p-h-with") +
    // A level lost to Massive counts toward Pain like an emptied one, so it's marked in the level you're on. Pain that's Withering's alone
    // doesn't move with it, so there it goes in the last (Decision 419, PQ30).
    `</div><p class="p-hkey"><b>Massive:</b> write M in ${ladder.only ? "the last level. It's gone." : "the level you're on."}</p></div>`;
}
// Pain that never goes away is in the totals already, and the paper says so.
function pPainNote(ch){
  const pain = ch ? Engine.painState(ch) : null;
  return pain && pain.level>0 ? `Totals already include Pain Level ${pain.level} (${pain.painSources.join(", ")})` : "";
}
// Conditions (Decision 418): lines to write them on, then what's counted in boxes. They print blank, filled or not
// (Decision 416): what's active passes. What each one does is on the Skills page.
function pConditionsHtml(ch){
  const boxes = n => Array.from({ length:n }, ()=>`<span class="p-box"></span>`).join("");
  const pain = D.resources.healthLevels.painLevels.filter(p=>p.level>0)
    .map(p=>`<span class="p-box"></span>${p.level}`).join("");
  const counted = D.conditions.filter(c=>c.counter)
    .map(c=>`<span class="p-counter"><b>${esc(c.counter.label)}</b>${boxes(c.counter.max)}</span>`).join("");
  return `<div class="p-wi">${Array.from({ length:6 }, ()=>pLine(null)).join("")}</div>` +
    `<div class="p-tk"><span class="p-counter"><b>Pain Level</b>${pain}</span>${counted}<em class="p-condnote">${esc(pPainNote(ch) || "What each Condition does: Skills page")}</em></div>`;
}
// Filled from the worn body piece (Decision 100): each location it covers
// gets its RES, current Durability and PROT die. Nat is the always-on
// Natural Armor on every location (Decision 104; Iron Shirt and the like are
// conditional, so they aren't printed as a number). The front page is
// full (Decision 96), so this fills the card's blanks and adds no rows.
function pDefenseHtml(ch){
  const as = ch ? Engine.armorState(ch) : null, w = as && as.worn;
  const nat = ch ? Engine.naturalArmor(ch).base : 0;
  const locs = [["head","Head"],["torso","Torso"],["right-arm","R Arm"],["left-arm","L Arm"],["right-leg","R Leg"],["left-leg","L Leg"]];
  let h = `<table class="p-table p-deftable"><thead><tr><th></th><th>Res</th><th>Dur</th><th>Nat</th><th>Prot</th></tr></thead><tbody>` +
    locs.map(([id,l])=>{ const on = w && w.coverage.includes(id);
      // Scrapped is lasting: its RES is struck and its Durability reads "scrap", as on Loadout. Wear short of that prints the maximum.
      return `<tr><td>${esc(l)}</td><td class="num${on && w.scrapped ? " p-res-off" : ""}">${pLine(on?"+"+w.res:null)}</td><td class="num">${pLine(on ? (w.scrapped ? "scrap" : w.integrityMax) : null)}</td><td class="num">${pLine(nat>0?nat:null)}</td><td class="num">${pLine(on?w.prot:null)}</td></tr>`;
    }).join("") + `</tbody></table>`;
  const others = as ? as.pieces.filter(p=>p.worn && p.slot!=="body") : [];
  const feats = w ? [...w.features, ...w.upgrades, ...others.flatMap(p=>p.features)] : [];
  // Features runs longest, so it gets ruled lines to write on, drawn as elements like the notes box's.
  const ruled = (label, v) => `<div class="p-field p-ruled"><span class="p-label">${esc(label)}</span><div class="p-rulebox">` +
    `<div class="p-frules" aria-hidden="true">${"<i></i>".repeat(4)}</div>${pLine(v)}</div></div>`;
  const fields = pField("Components", w ? [w.name, ...others.map(p=>p.name)].join(", ") : null) +
    ruled("Features", feats.length ? [...new Set(feats)].join(", ") : null) +
    pField("Warding", w ? D.damageTypes.filter(t=>t.magical && w.resAgainst.includes(t.resClass)).map(t=>t.name).join(", ") || null : null);
  return `<div class="p-df"><div class="p-dffields">${fields}</div>${h}</div>`;
}
// The Loadout page's weapons: a catalog piece prints its computed line, and a
// written-in one its picks the same way (Decision 247), the rest as typed.
const pKickers = l => (l.kickers||[]).map(k=>"+"+k.die).join("");
// The natural group leads, under its heading (Decision 290, LQ38): the same lines Main shows, from the same reader.
// A row's Features on paper: its tags, then each power's mark after them. Tags join with ", "; a mark holds commas itself, so
// marks join with "; " and you can tell where one power ends (Decision 292).
const pFeatures = (tags, marks) => [(tags||[]).join(", "), ...(marks||[]).map(c=>c.text)].filter(Boolean).join("; ");
function pNaturalRows(ch){
  const n = Engine.naturalAttacks(ch);
  if (!n.lines.length) return [];
  const rows = n.heading ? [{ heading:n.heading, note:[n.each, n.rules].filter(Boolean).join(" ") }] : [];
  return rows.concat(n.lines.map(w=>({ name:w.name, attack:w.attack==null?"":"1d10"+bonusText(w.attack, ""),
    damage: w.damage!=null ? String(w.damage)+(w.damageFormula?` (${w.damageFormula})`:"") : (w.damageFormula||""),
    range:"", rof:"", capacity:"",
    features:pFeatures(w.tags, w.conditional), special:pFeatures(w.tags),
    notes:pJoin(naturalSubParts(w)) })));
}
// Loadout's rows: print matches Main, so the Ancient Weapon follows the natural group, an off one with its words. A gun's Shots is
// a blank over the capacity, to write what's left on, and Features and notes share one column.
function pWeaponRows(ch){
  if (!ch) return [];
  return pNaturalRows(ch).concat(pOwnWeaponRows(ch), pChromeRows(ch), pCarriedRows(ch))
    .map(r=>r.heading!=null ? r : { ...r, capacity:r.shots || r.capacity, what:pJoin([r.features, r.notes]) });
}
// The archetype's weapons that aren't natural (the Draugur's Ancient Weapon), as Main lists them after the group.
function pOwnWeaponRows(ch){
  return Engine.archetypeWeapons(ch).filter(w=>!w.kind).map(w=>({ name:w.name, attack:w.attack==null?"":"1d10"+bonusText(w.attack, ""),
    damage: w.damage!=null ? String(w.damage)+(w.damageFormula?` (${w.damageFormula})`:"") : (w.damageFormula||""),
    range:"", rof:"", capacity:"", features:pFeatures(w.tags, w.conditional), special:pFeatures(w.tags),
    notes:pJoin([w.from, w.rank!=null?`rank ${w.rank}`:"", w.skill, ...w.extra, w.off ? w.offText : ""]) }));
}
// Chrome weapons that aren't natural, as Main lists them: after the group and the archetype's weapons (Decision 358).
function pChromeRows(ch){
  return Engine.chromeAttacks(ch).filter(w=>!w.kind).map(w=>({ name:w.name, attack:w.attack==null?"":"1d10"+bonusText(w.attack, ""),
    damage: w.damage!=null ? String(w.damage)+(w.damageFormula?` (${w.damageFormula})`:"") : (w.damageFormula||""),
    range:w.range||"", rof:w.rof||"", capacity:w.capacity||"", features:pFeatures(w.tags, []), special:pFeatures(w.tags),
    notes:pJoin(chromeSubParts(w, true)) }));
}
function pCarriedRows(ch){
  return ch.weapons.map((e,i)=>Engine.weaponLine(ch,i)).filter(Boolean).map(l=>{
    if (l.custom){ const w=ch.weapons[l.index];
      const typed = cap => [l.count!=null ? `×${l.count}` : "", cap, w.ammo?`(${w.ammo})`:""].filter(Boolean).join(" ");
      return { name:[w.name,l.typeText].filter(Boolean).join(" · "), attack:l.attack==null?"":"1d10"+bonusText(l.attack, "")+pKickers(l)+(l.acc?` (+${l.acc} ACC)`:""),
               damage: l.damage!=null ? String(l.damage)+(l.damageFormula?` (${l.damageFormula})`:"") : (l.damageFormula||""), range:l.range||"", rof:l.rof||"",
               capacity:typed(w.capacity), shots: l.rounds ? typed(`__ / ${w.capacity}`) : "", features:pFeatures([w.features].filter(Boolean), l.conditional), special:pFeatures([w.features].filter(Boolean)), notes:w.notes }; }
    return { name:l.name, attack:l.attack==null?"":"1d10"+bonusText(l.attack, "")+pKickers(l)+(l.acc?` (+${l.acc} ACC)`:""),
             damage: l.damage!=null ? String(l.damage)+(l.damageFormula?` (${l.damageFormula})`:"") : (l.damageFormula||""),
             range: l.reach ? `Reach ${l.reach}` : (l.range||""), rof:l.rof||"", capacity:l.count!=null ? `×${l.count}` : (l.capacity||""),
             // Rounds pass, so Loadout gives a blank to write what's left in; the front's Attacks keep the plain capacity.
             shots: l.rounds ? `__ / ${l.capacity}` : "",
             features:pFeatures([...(l.tags||[]), ...(l.features||[]), ...(l.mods||[]).map(m=>m.id)], l.conditional),
             special:pFeatures([...(l.tags||[]), ...(l.features||[]), ...(l.mods||[]).map(m=>m.id)]), notes:l.notes };
  });
}
// Gear on paper: a catalog row prints its count or charges as its type.
function pGearRows(ch){
  return (ch.gear||[]).map((e,i)=>Engine.gearLine(ch,i)).filter(Boolean).map(l=>l.custom ? Object.assign({}, ch.gear[l.index], l.inUse ? { type:pJoin([l.type, ...l.gives, "in use"]) } : {})
    : { name:l.name, type:pJoin([l.categoryName, l.charges?`__/${l.charges.max} charges`:l.roundsLeft!=null?`${plural(l.roundsLeft, l.countUnit)} left`:l.qty>1||l.consumable?`×${l.qty}`:"", l.inUse?"in use":""]),
        notes:pJoin([l.spellName?`Holds ${l.spellName}`:"", l.notes]) });
}
// The front page gives a check's modifier alone: the strip and the attack lines have no room for the die.
const pMod = t => String(t||"").replace(/^1d10/, "");
// The front page's attacks: four lines whatever you carry, so nothing moves. Loadout has every one in full.
function pAttacks(ch){
  const all = ch ? pCarriedRows(ch).concat(pOwnWeaponRows(ch), pChromeRows(ch), pNaturalRows(ch).filter(r=>r.heading==null)) : [];
  const rows = Array.from({ length:4 }, (_, i)=>{
    const r = all[i] || {};
    return { name:r.name, check:pMod(r.attack), damage:r.damage, range:r.range, rof:r.rof, capacity:r.capacity, special:r.special };
  });
  const title = all.length>4 ? `Attacks: 4 of ${all.length}, the rest on Loadout` : "Attacks";
  return pCard(title, pRowsTableHtml(rows, ["name","check","damage","range","rof","capacity","special"],
    ["Attack","Check","Damage","Range","RoF","Shots","Special"], 4, "p-attacks"), "p-c-attacks");
}
function pArmorRows(ch){
  if (!ch) return [];
  const R = D.armorRules||{};
  return Engine.armorState(ch).pieces.map(p=>({ name: p.slot==="body" ? p.name : `${p.name} (${(R.slotNames||{})[p.slot]||p.slot})`,
    // Every Feature and upgrade the piece has, each one installed, then your note (Decision 420).
    feats:pJoin([[...(p.features||[]), ...(p.upgrades||[])].join(", "), (ch.armor[p.index]||{}).notes]),
    prot:p.prot||"", res:p.slot==="body"?"+"+p.res:"",
    // Current Durability is the player's to write; a scrapped piece stays scrapped.
    integrity:p.slot==="body"?`____ / ${p.integrityMax}${p.scrapped?" scrap":""}`:"",
    worn:p.worn?"✓":"",
    // A scrapped piece's RES is gone: struck on paper as on screen, the number kept (W157).
    cls:p.slot==="body" && p.scrapped ? { res:"p-res-off" } : null }));
}
// ── Skills (Decision 419) ───────────────────────────────────────────
// A card for each category in the data. These three have places on the page (print.css); any other prints last, and a test
// fails until it's given one.
const P_SKILL_PLACES = ["combat","general","utility"];
function pSkillTable(ch, skills){
  const stat = id => D.stats.find(x=>x.id===id) || {};
  const num = (id, v) => `<td class="p-snum">${pBadge(id, stat(id).group)}<span>${v==null?"":esc(v)}</span></td>`;
  const rows = skills.map(s=>{
    const x = ch ? Engine.skillSum(ch, s.id) : null, dice = x ? x.kickers.map(k=>`+${k.die}`).join(" ") : "";
    // An untrained Skill keeps its Primary and Mods; TOTAL, Synergy and Rank are left to write in once it's trained (PQ29).
    return `<tr><td>${esc(s.name)}</td><td class="p-tot">${x && x.trained ? esc(bonusText(x.total, "")) + (dice ? `<small>${esc(dice)}</small>` : "") : ""}</td>` +
      num(s.primaryStat, x && x.primary.value) + num(s.synergyStat, x && x.synergy.counts ? bonusText(x.synergy.mod, "") : null) +
      `<td class="num">${x && x.rank ? esc(x.rank) : ""}</td><td class="num">${x ? esc([x.mods ? bonusText(x.mods, "") : "", dice].filter(Boolean).join(" ")) : ""}</td></tr>`;
  }).join("");
  return `<table class="p-table p-sum"><thead><tr>${["Skill","TOTAL","Primary","Synergy","Rank","Mods"].map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
}
function pSkillsPage(ch){
  const order = c => { const i = P_SKILL_PLACES.indexOf(c); return i<0 ? P_SKILL_PLACES.length : i; };
  const cats = [...new Set(D.skills.map(s=>s.category))].sort((a, b)=>order(a)-order(b));
  const cards = cats.map(cat=>{
    const skills = D.skills.filter(s=>s.category===cat);
    // The maneuvers a held style sharpens, under the card with their Skill: a bare label and line with none.
    const man = skills.filter(s=>(s.maneuvers||[]).length).map(s=>`<div class="p-field p-man"><span class="p-label">Maneuvers:</span>${
      pLine(ch ? Engine.maneuverChecks(ch, s.id).map(m=>`${m.name} ${bonusText(m.check, "")}`).join(" · ") : null)}</div>`).join("");
    const untrained = cat==="combat" ? `<p class="p-note p-synnote">Untrained? Roll your Primary, plus any Mods.</p>` : "";
    return pCard(`${cat.charAt(0).toUpperCase()}${cat.slice(1)} Skills`, pSkillTable(ch, skills) + man + untrained, `p-k-${cat}`);
  }).join("");
  const timer = `<div class="p-timer">${pLine(null)}${pLine(null)}</div>`;
  const timers = pCard("Timers", `<div class="p-timers">${`<div class="p-timer p-thead"><b>What</b><b>Rounds left</b></div>`.repeat(2)}${timer.repeat(4)}</div>`, "p-k-track");
  return cards + `<div class="p-k-side">${pConditionHelp(ch)}${timers}</div>`;
}
// Every Condition and what it does, so you know what to write on the front and what it costs.
function pConditionHelp(ch){
  const lasting = pPainNote(ch);
  const items = D.conditions.map(c=>`<li><b>${esc(c.name)}</b><span>${esc(c.short||"")}</span></li>`).join("");
  // With Pain that stays, one line says both: what's in the totals already, and what's still yours to take off.
  const note = lasting ? `${lasting}. Take off further Pain and Conditions as you play.`
    : "Totals leave out Pain and Conditions. Take them off as you play.";
  return pCard("What Conditions Do", `<ul class="p-condhelp">${items}</ul><p class="p-note">${esc(note)}</p>`, "p-c-condhelp");
}
function pRowsTableHtml(rows, cols, labels, blankRows, cls){
  const data = rows && rows.length ? rows : Array.from({length:blankRows},()=>({}));
  return `<table class="p-table${cls?" "+cls:""}"><thead><tr>${labels.map(l=>`<th>${esc(l)}</th>`).join("")}</tr></thead><tbody>` +
    data.map(r=>r.heading!=null ? `<tr class="p-cat"><td colspan="${cols.length}">${esc(r.heading)}${r.note?`<span class="p-small">${esc(r.note)}</span>`:""}</td></tr>`
      : `<tr${r.tight?` class="p-tight"`:""}>${cols.map(c=>`<td${r.cls && r.cls[c] ? ` class="${r.cls[c]}"` : ""}>${pLine(r[c])}</td>`).join("")}</tr>`).join("") + `</tbody></table>`;
}
function pCard(label, bodyHtml, cls){
  return `<div class="p-card${cls?" "+cls:""}"><div class="p-card-head p-section">${esc(label)}</div>${bodyHtml}</div>`;
}
// One sheet of paper, or more where it runs on. `kind` says which page; `p-corner` pages have room at the bottom left for
// who they belong to, and the rest carry it along the foot. A page that a long list runs on to says which one it is.
function pPage(kind, lay, body, ch, opts){
  const o = opts || {}, corner = o.corner!=null ? o.corner : kind==="front" || kind==="skills";
  const name = printPageNames(ch)[{ cyber:"chrome", arch:"archetype", traitsmore:"traits", notespage:"notes" }[kind] || kind];
  return `<div class="p-page p-${kind} ${corner?"p-corner":"p-strip"} ${lay}">${pHead(ch, o.index ? `${name}, page ${o.index+1}` : name)}${body}</div>`;
}
function pFrontPage(ch){
  const pl = ch ? Engine.powerLevel(ch) : null, arch = ch ? Engine.archetype(ch) : null;
  const ip = ch ? Engine.ipState(ch) : null, id = ch ? ch.identity : {};
  const crkSt = ch && Engine.crankState(ch);
  const row = (cls, fields) => `<div class="p-fieldrow ${cls}">${fields}</div>`;
  const info = row("p-nm", pField("Name", id.name, "p-f-name") + pField("Player", null, "p-f-player")) +
    row("p-r2", pField("Archetype", arch&&Engine.archetypeContent(ch).name, "p-f-arch") + pField("Power Level", pl&&pl.name, "p-f-level") + pField("TAG", ch && intakeOf(ch) ? Engine.tagNumber(ch) : null, "p-f-tag")) +
    row("p-r3", pField("Age", id.age, "p-f-age") + pField("Build", id.build, "p-f-build") + pField("Hair", id.hair, "p-f-hair") + pField("Eyes", id.eyes, "p-f-eyes") + pField("Skin", id.skin, "p-f-skin")) +
    row("p-r4", pNumField("IP Available", ip&&numText(ip.available)) + pNumField("IP Spent", ip&&ip.spent) +
      (crankOn()?pNumField("CRANK", crkSt&&crkSt.rep):"") + pNumField("Çredits", ch ? numText(ch.trackers.credits.current) : null, "p-f-credits"));
  return pCard("Stats", pStatsHtml(ch), "p-c-stats") +
    pCard("Character Info", info, "p-c-info") +
    pCard("Combat Skills", pSkillCellsHtml(ch,"combat"), "p-c-combat") +
    pAttacks(ch) +
    pCard("Conditions", pConditionsHtml(ch), "p-c-conditions") +
    pCard("Health Levels", pHealthHtml(ch), "p-c-health") +
    pCard("Defense", pDefenseHtml(ch), "p-c-defense");
}
// ── How much a page holds (Decision 419) ────────────────────────────
// Nothing can be measured where the sheet is built, so a list's length is worked out from its words: each row's lines,
// wrapped at the column's printed width in each layout, in units of one 24px row. A page takes only what fits BOTH ways up,
// so the HTML is the same for both.
const P_UNIT = 24;
// A letter's width in ems, roughly. Wide scripts (CJK, emoji) take a whole em.
const pEm = c => /[iljtfrI.,'’|!:;()\[\] ·]/.test(c) ? .33 : /[MW@%—]/.test(c) ? 1.02 : /[mw]/.test(c) ? .9 : /[A-Z0-9+−–&#]/.test(c) ? .67 : c.codePointAt(0)>=0x2E80 ? 1.1 : .57;
const pTextWidth = (s, size) => [...s].reduce((n, c) => n + pEm(c), 0) * size;
function pWrap(s, width, size){
  let lines = 0;
  for (const para of String(s==null ? "" : s).split("\n")){
    let x = 0; lines++;
    for (const word of para.split(" ")){
      const w = pTextWidth(word, size), sp = x ? pEm(" ") * size : 0;
      if (x && x + sp + w > width){ lines++; x = 0; } else x += sp;
      if (w > width){ lines += Math.ceil(w / width) - 1; x = w % width; } else x += w;
    }
  }
  return lines;
}
// A line of a cell's text is 11px, with 3px of air above and 2 below, so two lines make a row of 27px.
const pUnits = lines => Math.max(1, (lines * 11 + 5) / P_UNIT);
const pBoth = f => ({ port:f("port"), land:f("land") });
// Each column's words' width in px, as print.css draws it: change a column, a font size or a padding and these are wrong.
const P_COLW = {
  port:{ traits:[142,30,538], traits2:[142,30,538], weapons:[152,90,86,64,34,58,178], gear:[227,249,234], armor:[295,73,87,87,144] },
  land:{ traits:[134,30,450], traits2:[112,30,300], weapons:[194,98,98,76,42,72,322], gear:[151,166,156], armor:[169,40,48,48,81] },
};
const pRowCost = (r, cols, key) => pBoth(l => pUnits(Math.max(...cols.map((c, i) => pWrap(r[c], P_COLW[l][key][i], 10.5)))));
// Joined with " · ", a part drops its own full stop, and the last one keeps it.
const pJoin = parts => parts.filter(Boolean).map((p, i, all)=>i<all.length-1 ? String(p).replace(/\.$/, "") : p).join(" · ");
// Fill pages from several lists of { row, cost }. `fits(used, page)` says whether these amounts go on one page, both ways up.
// Each list takes its next row in turn. One row always goes on a page, or a huge one would never print.
function pFill(lists, fits){
  const pages = [], at = lists.map(()=>0);
  do {
    const page = lists.map(()=>[]), used = lists.map(()=>({ port:0, land:0 })), open = lists.map(()=>true);
    let first = true;
    while (open.some(Boolean)) lists.forEach((list, k)=>{
      if (!open[k]) return;
      const it = list[at[k]];
      if (!it){ open[k] = false; return; }
      const next = used.map((u, j)=>j===k ? { port:u.port+it.cost.port, land:u.land+it.cost.land } : u);
      if (!fits(next, pages.length) && !first){ open[k] = false; return; }
      first = false; page[k].push(it.row); used[k] = next[k]; at[k]++;
    });
    pages.push({ page, used });
  } while (lists.some((l, k)=>at[k]<l.length));
  return pages;
}
// Blank rows: as many as the roomier layout needs, and a class hides the extra in the other.
const pBlanks = (port, land, draw) => {
  const p = Math.max(0, Math.floor(port+.01)), l = Math.max(0, Math.floor(land+.01));
  return Array.from({ length:Math.max(p, l) }, (_, i)=>draw((i>=p ? " p-xport" : "") + (i>=l ? " p-xland" : ""))).join("");
};

// ── Loadout (Decision 420) ──────────────────────────────────────────
// Weapons across, then Armor and Gear: side by side in landscape, one above the other in portrait. The three share a page's rows
// (31 in portrait, 25 in landscape), and a long list takes the others' blanks before it runs on to the same page again.
const P_LOAD = { port:{ room:31, weapons:9, armor:8 }, land:{ room:25, weapons:9 } };
const P_WCOLS = ["name","attack","damage","range","rof","capacity","what"];
const pCell = (r, c) => `<td${r.cls && r.cls[c] ? ` class="${r.cls[c]}"` : ""}>${pLine(r[c])}</td>`;
const pTable = (cls, heads, body) => `<table class="p-table ${cls}"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join("")}</tr></thead>${body}</table>`;
const pEmpty = (n, cls) => `<tr class="p-blank${cls}">${"<td></td>".repeat(n)}</tr>`;
function pLoadoutPages(ch){
  // A heading runs across the whole table, so it wraps at every column's width together.
  const wide = l => P_COLW[l].weapons.reduce((n, w)=>n + w, 0);
  const W = pWeaponRows(ch).map(row=>({ row, cost: row.heading==null ? pRowCost(row, P_WCOLS, "weapons") : pBoth(l=>pUnits(pWrap(`${row.heading} ${row.note||""}`, wide(l), 10.5))) }));
  // An armor piece is its numbers' line, then Features: its own tbody, so the two don't part.
  const A = pArmorRows(ch).map(row=>{
    const first = pRowCost(row, ["name","worn","prot","res","integrity"], "armor");
    const cost = pBoth(l=>first[l] + pUnits(pWrap(`Features: ${row.feats}`, P_COLW[l].armor.reduce((n, w)=>n + w, 0), 10.5)));
    return { row, cost };
  });
  const G = (ch ? pGearRows(ch) : []).map(row=>({ row, cost:pRowCost(row, GEAR_COLS, "gear") }));
  const fits = ([w, a, g]) => w.port + Math.max(2, a.port) + Math.max(1, g.port) <= P_LOAD.port.room && w.land + Math.max(2, a.land, g.land) <= P_LOAD.land.room;
  return pFill([W, A, G], fits).map(({ page:[w, a, g], used:[uw, ua, ug] })=>{
    const P = P_LOAD.port, L = P_LOAD.land;
    const wp = Math.max(uw.port, Math.min(P.weapons, P.room - Math.max(2, ua.port) - Math.max(1, ug.port)));
    const wl = Math.max(uw.land, Math.min(L.weapons, L.room - Math.max(2, ua.land, ug.land)));
    const ap = Math.max(ua.port, Math.min(P.armor, P.room - wp - Math.max(1, ug.port))), al = L.room - wl;
    const weapons = pTable("p-wtable", ["Weapon","Check","Damage","Range","RoF","Shots","Features and notes"], `<tbody>` +
      w.map(r=>r.heading!=null ? `<tr class="p-cat"><td colspan="${P_WCOLS.length}">${esc(r.heading)}${r.note?`<span class="p-small">${esc(r.note)}</span>`:""}</td></tr>`
        : `<tr>${P_WCOLS.map(c=>pCell(r, c)).join("")}</tr>`).join("") +
      pBlanks(wp - uw.port, wl - uw.land, c=>pEmpty(P_WCOLS.length, c)) + `</tbody>`);
    const piece = (r, cls) => `<tbody class="p-piece${cls||""}"><tr>${["name","worn","prot","res","integrity"].map(c=>pCell(r, c)).join("")}</tr>` +
      `<tr><td colspan="5"><span class="p-label">Features:</span> ${esc(r.feats||"")}</td></tr></tbody>`;
    const armor = pTable("p-atable", ["Armor","Worn","PROT","RES","DUR now / max"],
      a.map(r=>piece(r)).join("") + pBlanks((ap - ua.port)/2, (al - ua.land)/2, c=>piece({}, c)));
    const gear = pTable("p-gtable", ["Item","Kind and count","Notes"], `<tbody>` +
      g.map(r=>`<tr>${GEAR_COLS.map(c=>pCell(r, c)).join("")}</tr>`).join("") +
      pBlanks(P.room - wp - ap - ug.port, L.room - wl - ug.land, c=>pEmpty(GEAR_COLS.length, c)) + `</tbody>`);
    return pCard("Weapons", weapons, "p-l-weapons") + `<div class="p-l-two">${pCard("Armor", armor, "p-l-armor")}${pCard("Gear", gear, "p-l-gear")}</div>`;
  });
}

// ── Traits and Milestones (Decision 419) ────────────────────────────
// The room on a page, in rows, for the two trait lists. `more` is the second page: side by side in landscape.
const P_TRAITS = { first:{ port:{ room:22, a:11 }, land:{ room:26, a:14 } }, more:{ port:{ room:34, a:17 }, land:{ room:27 } } };
// A trait's name, rank, its short lines for what you hold, any pick they don't already say, and your own notes.
function pTraitRows(ch, kind){
  const list = ch && Array.isArray(ch[kind+"s"]) ? ch[kind+"s"] : [], find = kind==="advantage" ? Engine.advById : Engine.disById;
  return list.map(x=>{
    const line = row => Engine.effectTagsFor(kind, x.id, row).map(t=>t.text), tags = line(x), said = tags.join(" ");
    // A pick the line doesn't already carry prints after it. Carried means the line changes without the pick: matching its
    // words would drop a pick the line's own examples happen to name.
    const picks = Engine.picksFor(ch, kind, x.id).flatMap(st => {
      if (line({ ...x, selections:{ ...x.selections, [st.pick.id]:undefined } }).join(" ") !== said) return [];
      return st.pick.type==="text" ? [String(st.chosen).trim()] : st.chosen.map(v => (st.options.find(o=>o.id===v)||{}).name);
    }).filter(Boolean);
    return { name:(find(x.id)||{ name:x.id }).name, rank:x.rank||1, text:pJoin([...tags, ...picks, x.notes]) };
  });
}
// The ladder's rung, as the page draws it, and about how tall it is each way up: its column is narrower in landscape, and the
// name is bigger than the text after it.
const pRungText = (ch, g) => g.taken ? { name:g.taken.name + (g.taken.power ? ` (${powerNameOf(ch, g.taken.power)})` : ""), text:g.taken.text } : null;
const P_RUNG = { port:{ width:297, min:40 }, land:{ width:236, min:38 } };
const pRungHeight = (ch, g, way) => { const t = pRungText(ch, g), R = P_RUNG[way];
  return Math.max(R.min, t ? (pWrap(t.name, R.width, 11.5) - 1 + pWrap(`${t.name} ${t.text}`, R.width, 9.8)) * 10.5 + 8 : 0); };
// In portrait the ladder sits above the traits in two columns, and a rung doesn't split, so long Majors take rows from them.
const pSum = list => list.reduce((n, h)=>n + h, 0);
function pLadderExtra(ch, rungs){
  const h = rungs.map(g=>pRungHeight(ch, g, "port"));
  const tallest = Math.min(...h.map((_, k)=>Math.max(pSum(h.slice(0, k+1)), pSum(h.slice(k+1)))));
  return Math.max(0, Math.ceil((tallest - 200) / P_UNIT));
}
// The ladder's pages: up to ten rungs each, fewer when long Majors leave no room, and the first takes what extras fit.
function pLadderPages(ch){
  const lad = Engine.milestoneLadder(ch);
  const fits = list => pSum(list.map(g=>pRungHeight(ch, g, "land"))) <= 575 && pLadderExtra(ch, list) <= P_TRAITS.first.port.room - 8;
  const queue = lad.rungs.concat(lad.extras), pages = [];
  do {
    const page = [queue.shift()].filter(Boolean);
    while (queue.length && (page.length<10 || (!pages.length && queue[0].at==null)) && fits(page.concat(queue[0]))) page.push(queue.shift());
    pages.push(page);
  } while (queue.length);
  return pages;
}
function pLadderCard(ch, rungs){
  const hex = `<svg viewBox="0 0 100 88" aria-hidden="true"><path d="M26 2H74L98 44L74 86H26L2 44Z"/></svg>`;
  const rung = g => { const t = pRungText(ch, g);
    return `<li class="p-rung p-${g.kind}"><span class="p-at">${hex}<b>${g.at==null?"+":g.at}</b></span><div>${t ? `<b>${esc(t.name)}</b>${t.text?` ${esc(t.text)}`:""}` : ""}</div></li>`; };
  const key = `<p class="p-key"><span class="p-minor">${hex}Minor</span><span class="p-major">${hex}Major</span>${rungs.some(g=>g.at==null)?`<span>+ from a trait or your GM</span>`:""}</p>`;
  return pCard("Milestones", `${key}<ul class="p-ladder">${rungs.map(rung).join("")}</ul>`, "p-t-ladder");
}
const pTraitCard = (label, rows, port, land) => {
  const cell = (r, c, cls) => `<td${cls?` class="${cls}"`:""}>${pLine(r[c])}</td>`;
  return pCard(label, `<table class="p-table p-ttable"><thead><tr><th>Name</th><th>Rank</th><th>What it does</th></tr></thead><tbody>` +
    rows.map(r=>`<tr>${cell(r, "name")}${cell(r, "rank", "num")}${cell(r, "text")}</tr>`).join("") +
    pBlanks(port, land, c=>`<tr class="p-blank${c}"><td></td><td></td><td></td></tr>`) + `</tbody></table>`);
};
// The two trait cards. `side` is the second page's: Advantages beside Disadvantages in landscape.
function pTraitPair({ page:[a, b], used:[ua, ub] }, R, side){
  const ap = Math.max(ua.port, Math.min(R.port.a, R.port.room - Math.max(1, ub.port)));
  const al = side ? R.land.room : Math.max(ua.land, Math.min(R.land.a, R.land.room - Math.max(1, ub.land)));
  return `<div class="p-t-two${side?" p-t-side":""}">${pTraitCard("Advantages", a, ap-ua.port, al-ua.land)}${
    pTraitCard("Disadvantages", b, R.port.room-ap-ub.port, (side ? R.land.room : R.land.room-al)-ub.land)}</div>`;
}
const pNoTraits = () => ({ page:[[],[]], used:[{ port:0, land:0 }, { port:0, land:0 }] });
function pTraitsPages(ch){
  const cols = ["name","rank","text"], list = kind => pTraitRows(ch, kind).map(row=>({ row, cost:pRowCost(row, cols, "traits"), cost2:pRowCost(row, cols, "traits2") }));
  const A = list("advantage"), B = list("disadvantage"), ladder = pLadderPages(ch);
  const T = P_TRAITS, under = rungs => ({ port:{ ...T.first.port, room:T.first.port.room - pLadderExtra(ch, rungs) }, land:T.first.land });
  const R1 = under(ladder[0]);
  const fitsFirst = ([a, b]) => ["port","land"].every(l=>Math.max(1, a[l]) + Math.max(1, b[l]) <= R1[l].room);
  const fitsMore = ([a, b]) => Math.max(1, a.port) + Math.max(1, b.port) <= T.more.port.room && Math.max(a.land, b.land) <= T.more.land.room;
  // A row's height isn't the same on the two pages, so the first is filled, then the rest with the second's widths.
  // A row too tall for what the ladder leaves waits for the next page, which has more room.
  const filled = pFill([A, B], fitsFirst)[0], first = fitsFirst([filled.used[0], filled.used[1]]) ? filled : pNoTraits();
  const rest = [A.slice(first.page[0].length), B.slice(first.page[1].length)].map(x=>x.map(i=>({ row:i.row, cost:i.cost2 })));
  const more = rest.some(x=>x.length) ? pFill(rest, fitsMore) : [];
  const pages = [{ kind:"traits", corner:true, html:pLadderCard(ch, ladder[0]) + pTraitPair(first, R1) }];
  for (const rungs of ladder.slice(1)) pages.push({ kind:"traits", corner:true, html:pLadderCard(ch, rungs) + pTraitPair(pNoTraits(), under(rungs)) });
  return pages.concat(more.map(m=>({ kind:"traitsmore", corner:false, html:pTraitPair(m, T.more, true) })));
}

// ── Notes (Decisions 324, 419) ──────────────────────────────────────
// Ruled lines, 24px apart, one line of text on each: how many each page holds, and how wide a line is.
const P_NOTES = { first:{ port:25, land:17 }, more:{ port:37, land:28 }, width:{ port:736, land:976 } };
// The lines to print, in order: the note lists by category (heading, title, text), then the free notes.
function pNoteBlocks(ch){
  const out = [], cards = ch && Array.isArray(ch.noteCards) ? ch.noteCards.filter(n=>n && typeof n==="object") : [];
  if (cards.length){
    // A heading names each category; only a list with no category at all goes without one.
    const groups = Engine.noteGroups(cards, [], { by:"category" }), heads = groups.length>1 || groups[0].title!==null;
    for (const g of groups){
      if (heads) out.push({ cls:"p-nh", text:g.title===null ? "No category" : g.title });
      for (const n of g.notes){
        out.push({ cls:"p-nt", text:noteName(n) + (Array.isArray(n.tags) && n.tags.length ? ` (${n.tags.join(", ")})` : "") });
        for (const p of String(n.text||"").split(/\r?\n/)) if (p.trim()) out.push({ cls:"", text:p });
      }
    }
  }
  if (ch && ch.notes) for (const p of String(ch.notes).split(/\r?\n/)) out.push({ cls:"", text:p });
  return out;
}
// A block as the pieces a page can break between: words, and a word longer than a line in parts, so it breaks too.
function pNoteTokens(text){
  return text.split(" ").flatMap((w, i) => {
    const c = Array.from(w), parts = [];
    for (let at = 0; at===0 || at<c.length; at += 40) parts.push({ t:c.slice(at, at+40).join(""), space:i>0 && at===0 });
    return parts;
  });
}
const pNoteText = tokens => tokens.map((k, i)=>(i && k.space ? " " : "") + k.t).join("");
function pNotesPages(ch){
  const blocks = pNoteBlocks(ch).map(b=>({ cls:b.cls, tokens:pNoteTokens(b.text) })), pages = [];
  const size = t => pBoth(l=>pWrap(t, P_NOTES.width[l], 12.5));
  let i = 0;
  do {
    const R = pages.length ? P_NOTES.more : P_NOTES.first, used = { port:0, land:0 }, here = [];
    const ok = x => used.port + x.port <= R.port && used.land + x.land <= R.land;
    while (i < blocks.length){
      const b = blocks[i], text = pNoteText(b.tokens), c = size(text);
      // A heading isn't left alone at the foot of a page: it needs room for its note's title and a line of the text too.
      const need = { ...c };
      if (b.cls){
        let j = i;
        if (b.cls==="p-nh" && blocks[j+1] && blocks[j+1].cls==="p-nt"){ const t = size(pNoteText(blocks[++j].tokens)); need.port += t.port; need.land += t.land; }
        if (blocks[j+1] && !blocks[j+1].cls){ need.port++; need.land++; }
      }
      if (ok(need)){ here.push({ cls:b.cls, text }); used.port += c.port; used.land += c.land; i++; continue; }
      if (b.cls && here.length) break;
      // Too long for what's left: it breaks at a word.
      let n = b.tokens.length;
      while (n > 0 && !ok(size(pNoteText(b.tokens.slice(0, n))))) n--;
      if (!n && here.length) break;
      n = Math.max(1, n);
      here.push({ cls:b.cls, text:pNoteText(b.tokens.slice(0, n)) });
      if (n < b.tokens.length) blocks[i] = { cls:b.cls, tokens:b.tokens.slice(n) }; else i++;
      break;
    }
    const lined = `<div class="p-lined"><div class="p-nrules" aria-hidden="true">${"<i></i>".repeat(Math.max(R.port, R.land))}</div><div class="p-ntext">${
      here.map(b=>`<p${b.cls?` class="${b.cls}"`:""}>${esc(b.text)||"&nbsp;"}</p>`).join("")}</div></div>`;
    pages.push((pages.length ? "" : pCard("Sketches and Maps", "", "p-n-sketch")) + pCard("Notes", lined, pages.length ? "p-n-lined p-n-more" : "p-n-lined"));
  } while (i < blocks.length);
  return pages;
}
function renderPrintView(ch, layout){
  if (ch) ch = Engine.restedCopy(ch);   // Decision 416: the one place the print path leaves anything out
  const lay = (Object.prototype.hasOwnProperty.call(PRINT_LAYOUTS, layout) ? PRINT_LAYOUTS[layout] : PRINT_LAYOUTS.portrait).cls;
  const cyber = pCyberwarePage(ch);
  return pPage("front", lay, pFrontPage(ch), ch) +
    pPage("skills", lay, pSkillsPage(ch), ch) +
    pLoadoutPages(ch).map((h, i)=>pPage("loadout", lay, h, ch, { index:i })).join("") +
    pTraitsPages(ch).map((p, i)=>pPage(p.kind, lay, p.html, ch, { corner:p.corner, index:i })).join("") +
    pNotesPages(ch).map((h, i)=>pPage("notespage", lay, h, ch, { index:i })).join("") +
    (cyber ? pPage("cyber", lay, cyber, ch) : "") +
    pPage("arch", lay, pArchetypePage(ch), ch);
}

// Chrome on paper (CHQ52): a page of its own after Loadout, only for a character with an NCI or any part, so the blank sheet and
// every other page stay as they were. The NCI's line, then one table of parts, a Frame's Mods and Features indented under it.
function pCyberwarePage(ch){
  if (!ch) return "";
  const v = Engine.cyberware(ch);
  if (!v.nci && !v.rows.length && !v.extraNci.length) return "";
  let h = "";
  const n = v.nci;
  if (n) h += pCard("Neurocybernetic Interpreter", `<p class="p-note">${n.missing ? esc(copy("orphanChip")) : n.off ? esc(n.why) :
    esc(`${n.name} NCI · EMS ${n.ems} · Aux ${n.aux} · Firewall ${n.firewall} · NSB +${n.nsb}% · SAN cost ${n.sanCost}${n.charge!==n.sanCost ? ` (takes ${n.charge})` : ""}${n.integrating>0 ? ` · Integrating: half strength, ${cySessions(n.integrating)} left` : ""}${n.issued ? " · Issued by your Interpreter" : ""}${n.rejected ? " · Rejected" : ""}`)}</p>`);
  const rows = [];
  const add = (r, depth) => {
    const where = r.frame ? (r.frameName ? `in ${r.frameName}` : "Not in a Frame") : r.locationName ? `${r.locationName}${r.side ? ` (${r.side})` : ""}` : "";
    rows.push({ name:(depth ? "\u2192 " : "") + r.name, category:r.categoryName, where, energy:cyEnergyText(r), san:r.sanCost==null ? "" : `SAN cost ${r.sanCost}${r.charge!==r.sanCost ? ` (takes ${r.charge})` : ""}`,
      notes:[r.catalog ? r.effect : "", r.catalog ? r.playerNote : "", r.dead ? "Needs an NCI to run" : "", r.spent ? "fried" : "", r.rejected ? "Rejected" : "", r.integrating>0 && r.category!=="mod" && r.category!=="feature" ? `Integrating: ${cySessions(r.integrating)} left` : "", cyShopText(r), r.notes].filter(Boolean).join(" · ") });
    (r.mods||[]).forEach(m=>add(m, depth+1));
  };
  for (const g of v.byLocation) for (const r of g.rows) add(r, 0);
  if (rows.length) h += pCard("Parts", pRowsTableHtml(rows, ["name","category","where","energy","san","notes"], ["Part","Category","Location","Energy","SAN","Notes"], 0, "p-archtable p-cytable"));
  return h;
}

// The archetype on paper (Decision 153, XQ4): every archetype, since paper
// showed none of one before. The front page is full (Decision 96), so it's a
// page of its own. Blank, it's lines to write a Custom archetype by hand.
function pArchetypePage(ch){
  const content = ch ? Engine.archetypeContent(ch) : null, cls = content && content.classification;
  const spec = ch ? Engine.archetypeLine(ch) : "";
  const named = list => (list||[]).filter(x=>x && x.name);
  let top = `<div class="p-fieldrow p-archfields">${pField("Archetype", content && content.name)}${pField("Classification", cls && (cls.name + (cls.text ? `: ${cls.text}` : "")))}${spec?pField("Specialization", spec):""}</div>`;
  top += content && content.description ? `<p class="p-note p-archdesc">${esc(content.description)}</p>` : (ch ? "" : `<div class="p-fieldrow p-archfields wide">${pField("Description", null)}</div>`);
  let h = pCard("Archetype", top);
  // A filled row prints tight, so a Werewolf's Forms table costs no sheet; a blank row keeps its writing room.
  const textRows = list => named(list).map(x=>({ tight:true, name:x.name, description:[x.description, x.benefit].filter(Boolean).join(" ") }));
  h += pCard("Baseline Traits", pRowsTableHtml(textRows(content && content.traits), ["name","description"], ["Trait","What it does"], 5, "p-archtable"));
  h += pFormsHtml(ch);
  const powers = named(content && content.powers).map(p=>({ tight:true, name:p.rank!=null ? `${p.name} (rank ${p.rank})` : p.name, uses:p.uses||p.drain||p.cost||"", effect:[p.effect||p.description, p.perRank && `Per rank: ${p.perRank}`, p.notes].filter(Boolean).join(" — ") }));
  h += pCard("Powers", pRowsTableHtml(powers, ["name","uses","effect"], ["Power","Uses","Effect"], 8, "p-archtable p-powertable"));
  // Decision 313: while Uses another pool is ticked, its pools with their max, or a blank to write one in.
  const wiOpts = ch ? Engine.writeInOptions(ch) : null;
  if (wiOpts && wiOpts.mechanics.some(m=>m.id==="pools" && m.on)){
    const pools = Engine.poolsOf(ch).map(pl => { const p = Engine.archPanels(ch).find(x=>x.id===pl.id); return { tight:true, name: p ? p.title : pl.name, max: p ? Engine.panelTracker(ch, p).max : null }; });
    h += pCard("Pools", pRowsTableHtml(pools, ["name","max"], ["Pool","Max"], 2, "p-archtable"));
  }
  h += pCard("Vulnerabilities", pRowsTableHtml(textRows(content && content.vulnerabilities), ["name","description"], ["Vulnerability","What it does"], 4, "p-archtable"));
  return h;
}

// Every form a toggle can put you in, with its attacks: the rest of the sheet is drawn unshifted (Decision 416).
function pFormsHtml(ch){
  const forms = ch ? Engine.formsOf(ch) : [];
  if (!forms.length) return "";
  const attack = w => `${w.name} ${w.attack==null?"":"1d10"+bonusText(w.attack, "")}${w.damage!=null?`, ${w.damage}${w.damageFormula?` (${w.damageFormula})`:""}`:w.damageFormula?`, ${w.damageFormula}`:""}`;
  const rows = forms.map(f=>({ tight:true, name:f.name, what:[f.summary, f.weapons.map(attack).join(" · ")].filter(Boolean).join(" ") }));
  return pCard("Forms. The rest of this sheet is your unshifted self.", pRowsTableHtml(rows, ["name","what"], ["Form","What it does"], 0, "p-archtable"));
}

const SHEET_RENDER = { main:renderShMain, skills:renderShSkills, character:renderShCharacter,
  trackers:renderShTrackers,
  progression:renderShProgression,
  loadout:renderShLoadout, notes:renderShNotes, admin:renderShAdmin };

// ── The spell picker (Decisions 108, 111) ────────────────────────────
// One modal for the sheet and the wizard. On the sheet each add or link is
// one commit() with its undo toast; in the wizard a pick is a creation input,
// like a stepper, and goes through Engine.addStartingSpell's gate. The page
// behind re-renders on every change, and the modal refreshes its own results.
const spellName = id => (Engine.spellById(id)||{name:id}).name;
function linkSpellRow(ch, i){
  const line = Engine.grimoire(ch).lines[i];
  if (!line || !line.match) return;
  commit("grimoire", `Linked to the book: ${line.match.name}`, ()=>{ Engine.linkSpell(ch, i); });
}
function openSpellPicker(mode){
  const ch = S.ch, M = spellPickMode[mode];
  if (!ch || !M) return;
  openModal({ title: M.title, html: spellPickerHtml(ch, mode), foot: pickerFootHtml(), returnTo: `[data-spellpickopen="${mode}"]`, size: "wide",
    bind: body => {
      const results = body.querySelector("[data-spellresults]"), status = body.querySelector("[data-spellstatus]");
      // W47: a pick keeps the keyboard on its row; a greyed one, on the row itself.
      const refresh = () => keepPlace(results, ()=>{ results.innerHTML = spellResultsHtml(S.ch, mode); status.innerHTML = M.status(S.ch); }, ["#modal-title"]);
      body.querySelector("[data-spellq]").oninput = e => { S.spellPick.q = e.target.value; refresh(); };
      body.querySelectorAll("[data-spellf]").forEach(sel=>sel.onchange=()=>{ S.spellPick[sel.dataset.spellf] = sel.value; refresh(); });
      const all = body.querySelector("[data-spellall]");
      if (all) all.onchange = () => { S.spellPick.all = !all.checked; refresh(); };
      // W23: a click anywhere on a row is its button's click. The button stays
      // for the keyboard and a screen reader; a field or a link keeps its own.
      results.onclick = e => {
        let b = e.target.closest("button");
        if (!b){
          if (e.target.closest("input, select, textarea, a, label")) return;
          const tr = e.target.closest("tr"); b = tr && tr.querySelector("button");
        }
        if (!b || b.disabled) return;
        const d = b.dataset, hadText = !!S.spellPick.q;
        if (d.spelllink!=null) linkSpellRow(ch, Number(d.spelllink));
        else if (d.spelladd) commit("grimoire", `Grimoire: ${spellName(d.spelladd)}`, ()=>{ Engine.addSpell(ch, d.spelladd); });
        else if (d.startadd){ Engine.addStartingSpell(ch, d.startadd); update(); }
        else if (d.startrm!=null){ Engine.removeGrimoireRow(ch, Number(d.startrm)); update(); }
        else return;
        refresh();
        // Q11 (QQ56, Ken's change): a pick clears the search; focus goes to it only if it held text (a phone's keyboard
        // would otherwise rise after every pick). With none, focus keeps its place on the row (keepPlace, W47).
        if (hadText && (d.startadd || d.spelladd)){
          const q = body.querySelector("[data-spellq]");
          S.spellPick.q = ""; q.value = ""; refresh(); q.focus();
        }
      };
    } });
}

// ── The catalog browser (W4) ─────────────────────────────────────────
// Add and Buy are each one commit() with its undo toast, and the modal stays
// open for the next pick, as the spell picker does. Buy is refused with the
// engine's reason (catalogLine's `buy`), which the row already shows.
function openCatalog(kind){
  const ch = S.ch; if (!ch || !["weapons","armor","gear","cyberware"].includes(kind)) return;
  S.loPick = { kind, q:"", group:"", sort:"book", afford:false, open:null };
  openModal({ title: { armor:"The armor catalog", weapons:"The weapons catalog", gear:"The equipment catalog", cyberware:"The Body Shop" }[kind], html: catalogPickerHtml(ch, kind),
    foot: kind==="cyberware" ? `<button class="btn primary" data-modalclose>Done</button>` : pickerFootHtml(), returnTo: kind==="cyberware" ? "[data-cy-shop]" : `[data-lobrowse="${kind}"]`, size: "wide", onClose: ()=>{ S.loPick=null; },
    bind: body => {
      const results = body.querySelector("[data-catresults]"), status = body.querySelector("[data-catstatus]");
      const refresh = () => { if (!S.loPick) return;
        keepPlace(results, ()=>{ results.innerHTML = catalogResultsHtml(S.ch, kind); status.innerHTML = catalogStatusHtml(S.ch, kind); }, ["#modal-title"]); };
      body.querySelector("[data-catq]").oninput = e => { S.loPick.q = e.target.value; refresh(); };
      body.querySelectorAll("[data-catf]").forEach(sel=>sel.onchange=()=>{ S.loPick[sel.dataset.catf] = sel.value; refresh(); });
      body.querySelector("[data-catafford]").onchange = e => { S.loPick.afford = e.target.checked; refresh(); };
      results.onclick = e => {
        const b = e.target.closest("button");
        if (!b || b.dataset.catopen!=null){               // the row itself, or its name button: its details (Q10, PT28)
          const tr = e.target.closest("[data-catrow]"); if (!tr) return;
          const id = tr.dataset.catrow;
          S.loPick.open = S.loPick.open===id ? null : id; refresh();
          if (b){ const again = results.querySelector(attrSel("data-catopen", id)); if (again) again.focus(); }   // the keyboard stays on the row it opened
          return;
        }
        if (b.disabled) return;
        const buy = b.dataset.catbuy!=null, id = buy ? b.dataset.catbuy : b.dataset.catadd;
        if (!id) return;
        if (kind==="cyberware"){ closeModal(); openBodyShopDialog(id, { buy }); return; }   // the choices a part leaves open are asked first (Decision 357)
        const pre = Engine.addLoadout(clone(ch), kind, id, { buy });
        if (!pre.ok){ notice(pre.why); return; }
        const n = pre.added>1 ? ` ×${pre.added}` : "";
        const carried = pre.stacked && pre.left!=null ? `${pre.left} carried` : "";   // PT29: a grenade joined its row
        commit("loadout", buy ? `Bought ${pre.name}${n} (${carried?carried+", ":""}−${pre.paid}${Engine.creditSymbol()})` : `Added ${pre.name}${n}${carried?` (${carried})`:""}`, ()=>{ Engine.addLoadout(ch, kind, id, { buy }); });
        refresh();
      };
    } });
}

// ── Raise a Stat / a Skill / a Power (Decisions 159, 194) ────────────
// Modals over the IP journal: every stat, every skill (trained first, then
// the ones you'd learn), or every power with a rank, each with its price, and
// a button that's off with its reason. Each raise is one commit() with its
// undo toast, and the modal stays open for the next, as the catalog does.
const RAISE_TITLE = { stat:"Raise a Stat", skill:"Raise a Skill", power:"Buy or Raise a Power" };
function raiseIP(ch, type, id){
  const c=Engine.ipCost(ch,type,id);
  const nm = type==="stat" ? id : type==="power" ? (c.name || "a power") : (Engine.skillById(id)||{name:id}).name;
  const label = c.ok ? (type==="power" && c.from===0 ? `IP: ${nm} learned (−${c.cost})` : `IP: ${nm} ${c.from}→${c.to} (−${c.cost})`) : `IP spend: ${nm}`;
  commit("ip", label, ()=>{ const r=Engine.spendIP(ch,type,id,""); if(!r.ok) notice(r.why); });
}
// Custom power (Decision 216): a name and what it does, for a new power's
// price in play, or at Admin's own cost, blank for free.
function customPowerFormHtml(){
  return `<div class="sect" role="heading" aria-level="2">Custom power</div><div class="pw-custom">
    <label class="field"><span>Name</span><input type="text" data-pwcustom="name"></label>
    <label class="field"><span>Description</span><textarea rows="2" data-pwcustom="effect"></textarea></label>
    ${S.admin ? powerCostHtml(k=>`data-pwcustom="${k}"`, true) : ""}
    <p class="step-note">${esc(S.admin ? copy("powerAddAdminNote") : copy("powerAddNote").replace("{cost}", D.ip.powerIncreaseCost.newPower))}</p>
    <button class="btn" data-pwcustom-go>Add power</button></div>`;
}
function addCustomPowerFrom(body){
  const input = {}, free = !!S.admin;
  body.querySelectorAll("[data-pwcustom]").forEach(el=>{ input[el.dataset.pwcustom] = el.value; });
  // A refusal leaves the form as typed: try it on a copy first.
  const r = Engine.addCustomPower(clone(S.ch), input, { admin: free });
  if (!r.ok){ notice(r.why); return false; }
  const ch = S.ch, name = input.name.trim();
  commit(free?"admin":"power", `Custom power: ${name} (${r.cost?`${r.cost} IP`:"free"})`, ()=>{ Engine.addCustomPower(ch, input, { admin: free }); });
  return true;
}
function raiseStatusHtml(ch, type){
  const ip = Engine.ipState(ch).available;
  if (type==="stat") return `You have <b>${numText(ip)} IP</b> · a Stat costs its current value × ${D.ip.statIncreaseCost.perPoint} IP`;
  if (type==="power"){ const p = D.ip.powerIncreaseCost;
    return `You have <b>${numText(ip)} IP</b> · a Power costs ${p.perRank} × its current rank · a new one ${p.newPower} · cap ${D.ip.rankCap}`; }
  const price = D.ip.skillIncreaseCost;
  return `You have <b>${numText(ip)} IP</b> · a Skill costs ${price.perRank} × its current rank, Focused ${price.focusedPerRank} × · a new skill ${price.newSkill} · cap ${D.ip.rankCap}`;
}
// One row: the name and what's under it, the move, the price, the button.
// `why` dims the row and says why the button is off.
function raiseRowHtml({ name, sub, move, cost, btn, key, why }){
  return `<tr class="${why?"off":"pickrow"}"><td><b>${name}</b>${sub?`<div class="sub">${sub}</div>`:""}${why?`<div class="why">${esc(why)}</div>`:""}</td>
    <td class="num" data-k="Raise">${move}</td><td class="num" data-k="Cost">${cost}</td>
    <td><button class="btn sm" data-raise="${key}" ${why?"disabled":""}>${btn}</button></td></tr>`;
}
function raiseResultsHtml(ch, type){
  const ip = Engine.ipState(ch).available;
  const short = c => c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
  if (type==="stat"){
    const rows = D.stats.map(s=>{
      const c = Engine.ipCost(ch,"stat",s.id), v = Engine.statValue(ch,s.id), ipe = ch.stats[s.id].ipe;
      return raiseRowHtml({ name: esc(s.id), sub: esc(`${s.name||""}${ipe?` · +${ipe} from IP`:""}`), move: c.ok?`${v} → ${c.to}`:`${v}`,
        cost: c.ok?`${c.cost} IP`:"—", btn:"Raise", key:`stat|${s.id}`, why: c.ok ? short(c) : c.why });
    }).join("");
    return `<table class="ref spell-results raise-results"><tbody>${rows}</tbody></table>
      <p class="step-note">TOL and WILL can't be raised with IP. They move when the Stats they come from do.</p>`;
  }
  if (type==="power"){
    const row = p=>{
      const c = Engine.ipCost(ch,"power",p.id), learn = p.rank===0;
      // VQ14: the book's printed maximum is a creation cap, so a raise past
      // it goes ahead and says so (Decision 196).
      const past = c.ok && p.maxRank && c.to > p.maxRank ? `past the book's ${p.maxRank}` : "";
      const sub = [p.kind==="discipline" ? "Discipline" : p.kind==="archetype" ? "Archetype power" : "Your power", learn ? (p.kind==="discipline" ? "not trained yet" : "") : `rank ${p.rank}`, p.ipe ? `+${p.ipe} from IP` : "", past].filter(Boolean).join(" · ");
      return raiseRowHtml({ name: esc(p.name), sub: esc(sub), move: c.ok?`${c.from} → ${c.to}`:`${p.rank}`,
        cost: c.ok?`${c.cost} IP`:"—", btn: learn?"Learn":"Raise", key:`power|${esc(p.id)}`, why: c.ok ? short(c) : c.why });
    };
    // Held powers, then the ones its own specialization could still teach it
    // (Decision 216), then a power written in. An empty part is left out.
    const all = Engine.powerRanks(ch), held = all.filter(p=>!p.learn), learn = all.filter(p=>p.learn);
    const table = ps => `<table class="ref spell-results raise-results"><tbody>${ps.map(row).join("")}</tbody></table>`;
    // A gained Bloodline's powers (Decision 223) list under its name; the rest of the pool leads.
    const mine = new Set(Engine.specializationIds(ch)), foreign = learn.filter(p=>p.origin && !mine.has(p.origin));
    const foreignHtml = [...new Set(foreign.map(p=>p.origin))].map(o=>`<div class="subsect">${esc(specNameOf(ch, o))}</div>${table(foreign.filter(p=>p.origin===o))}`).join("");
    const own = learn.filter(p=>!foreign.includes(p));
    return (held.length ? `<div class="sect" role="heading" aria-level="3">Your powers</div>${table(held)}` : "")
      + (learn.length ? `<div class="sect" role="heading" aria-level="3">Learn a new power</div>${own.length ? table(own) : ""}${foreignHtml}` : "");
  }
  const q = String((S.raisePick||{}).q||"").trim().toLowerCase(), focused = Engine.focusedSkillIds(ch);
  const hit = s => !q || `${s.name} ${s.description||""}`.toLowerCase().includes(q);
  const row = (s, learn) => { const line=Engine.skillLine(ch,s.id), c=Engine.ipCost(ch,"skill",s.id);
    const isFocused = c.ok ? c.focused : focused.includes(s.id);
    return raiseRowHtml({ name: esc(s.name)+(isFocused?' <span class="chip gold">focused</span>':""),
      sub: learn ? esc(s.description||"") : `rank ${line.rank} · check ${modText(line.checkBonus)}`,
      move: c.ok?`${c.from} → ${c.to}`:`${line.rank}`, cost: c.ok?`${c.cost} IP`:"—",
      btn: learn?"Learn":"Raise", key:`skill|${s.id}`, why: c.ok ? short(c) : c.why }); };
  const trained = D.skills.filter(s=>Engine.skillLine(ch,s.id).trained && hit(s));
  const untrained = D.skills.filter(s=>!Engine.skillLine(ch,s.id).trained && hit(s));
  if (!trained.length && !untrained.length) return `<p class="step-note">No skill matches that.</p>`;
  return (trained.length ? `<div class="sect" role="heading" aria-level="3">Your skills</div><table class="ref spell-results raise-results"><tbody>${trained.map(s=>row(s,false)).join("")}</tbody></table>` : "")
    + (untrained.length ? `<div class="sect" role="heading" aria-level="3">Learn a new skill</div>${D.ip.flagged?flagHtml(D.ip):""}<table class="ref spell-results raise-results"><tbody>${untrained.map(s=>row(s,true)).join("")}</tbody></table>` : "");
}
function openRaisePicker(type){
  const ch = S.ch; if (!ch || !RAISE_TITLE[type]) return;
  S.raisePick = { q:"" };
  const search = type==="skill" ? `<div class="hitrow"><input type="search" data-raiseq placeholder="Search skills" aria-label="Search skills"></div>` : "";
  openModal({ title: RAISE_TITLE[type],
    html: `<div class="spell-pick raise-pick"><div class="pick-head">${search}<p class="pick-status" data-raisestatus aria-live="polite">${raiseStatusHtml(ch, type)}</p></div>
      <div data-raiseresults>${raiseResultsHtml(ch, type)}</div>
      ${type==="power" ? `<div data-pwcustomform>${customPowerFormHtml()}</div>` : ""}</div>`,
    foot: pickerFootHtml(), returnTo: `[data-raiseopen="${type}"]`, onClose: ()=>{ S.raisePick=null; },
    bind: body => {
      const results = body.querySelector("[data-raiseresults]"), status = body.querySelector("[data-raisestatus]");
      const refresh = () => keepPlace(results, ()=>{ results.innerHTML = raiseResultsHtml(S.ch, type); status.innerHTML = raiseStatusHtml(S.ch, type); }, ["#modal-title"]);
      // The Custom power form sits outside the results, so a purchase's
      // redraw never wipes what's typed; only a successful Add clears it.
      const form = body.querySelector("[data-pwcustomform]");
      if (form) form.onclick = e=>{
        if (!e.target.closest("[data-pwcustom-go]")) return;
        if (addCustomPowerFrom(form)){ form.innerHTML = customPowerFormHtml(); refresh(); }
      };
      const q = body.querySelector("[data-raiseq]");
      if (q) q.oninput = e => { S.raisePick.q = e.target.value; refresh(); };
      // W23: a click anywhere on a row is its button's click.
      results.onclick = e => {
        let b = e.target.closest("button");
        if (!b){ const tr = e.target.closest("tr"); b = tr && tr.querySelector("button"); }
        if (!b || b.disabled || !b.dataset.raise) return;
        const at = b.dataset.raise.indexOf("|"), t = b.dataset.raise.slice(0, at), id = b.dataset.raise.slice(at+1);
        raiseIP(S.ch, t, id);
        refresh();
      };
    } });
}

// ── The Focused Skill pick, in a dialog (Decision 273; picks are Decision 134) ──
// Opened by the tab's one-line ask. commit() re-renders #main, not the dialog,
// so update() calls refreshFocusedPicker, which redraws the dialog's own body and closes it on the last pick.
function focusedPickBodyHtml(ch){
  return focusedOwedLines(Engine.focusedPicks(ch)).map(l=>`<p class="step-note">${esc(l)}</p>`).join("")
    + focusedPickHtml(ch, "data-fpick");
}
// Any render (a pick, or the toast's Undo) leaves the dialog showing what the
// character now owes: redrawn while picks are owed, closed once they're complete.
function refreshFocusedPicker(){
  const host = document.querySelector("#modal[open] [data-fpickbody]"); if (!host) return;
  const fp = S.ch && Engine.focusedPicks(S.ch);
  if (!fp || fp.complete){
    closeModal();
    // The Choose button went with the last pick, so nothing got focus back.
    if (!document.activeElement || document.activeElement===document.body) toastLanding();
  } else keepPlace(host, ()=>{ host.innerHTML = focusedPickBodyHtml(S.ch); }, ["#modal-title"]);
}
function openFocusedPicker(){
  const ch = S.ch; if (!ch) return;
  openModal({ title:"Focused Skills", html:`<div data-fpickbody>${focusedPickBodyHtml(ch)}</div>`, foot:pickerFootHtml(),
    returnTo:"[data-fowedopen]",
    bind: body => {
      const host = body.querySelector("[data-fpickbody]");
      host.onclick = e => {
        const b = e.target.closest("[data-fpick]"); if (!b || b.disabled) return;
        const id=b.dataset.fpick, name=(Engine.skillById(id)||{name:id}).name;
        const had=(S.ch.archetypeChoices.focusedSkillPicks||[]).includes(id);
        commit("loadout", had?`Focused Skill removed: ${name}`:`Focused Skill: ${name}`, ()=>{ Engine.toggleFocusedPick(S.ch, id); });
      };
    } });
}

// ── Buy an Advantage / Buy off a Disadvantage / Restore (Decision 227) ──
// Three more modals over the same journal, opened from Progression beside
// Raise a Stat. Each buy is one commit() with its undo toast, and the modal
// stays open for the next, as the raise modals do (Decision 159). The engine
// decides who may buy what; this only asks for the pick a new rank needs.
const IPBUY_TITLE = { advantage:"Buy an Advantage", disadvantage:"Buy off a Disadvantage", restore:"Restore" };
const heldTraitRank = (rows, id) => (Array.isArray(rows) ? rows : []).reduce((n, r)=>n + (r && r.id===id ? Math.max(0, Math.floor(Number(r.rank)||0)) : 0), 0);
function ipBuyStatusHtml(ch, kind){
  const ip = Engine.ipState(ch).available, P = D.ip;
  if (kind==="advantage") return `You have <b>${numText(ip)} IP</b> · an Advantage costs its points × ${P.advantageCost.timesPoints} IP a rank, the same at every rank`;
  if (kind==="disadvantage") return `You have <b>${numText(ip)} IP</b> · a Disadvantage comes off at its points × ${P.disadvantageBuyOff.timesPoints} IP, a rank at a time`;
  return `You have <b>${numText(ip)} IP</b> · SAN ${P.restore.sanPerPoint} IP a point · Maximum SAN ${P.restore.sanCeilingPerPoint} IP a point · a Health Level lost to a maiming ${P.restore.healthLevel} IP`;
}
// The pick a new rank asks for, drawn in its row. What's chosen waits in `store` (S.ipBuy's, or the Minor's) until the press.
function ipPickHtml(ch, id, ask, store=S.ipBuy.picks){
  const pid = ask.pick.id, label = ask.pick.label || "Choice", have = (store[id] || {})[pid];
  if (ask.text) return `<input type="text" class="ip-pick" data-ippick="${esc(pid)}" data-ipfor="${esc(id)}" value="${esc(typeof have==="string" ? have : "")}" placeholder="${esc(label)}" aria-label="${esc(label)}">`;
  const held = Engine.picksFor(ch, "advantage", id).find(p=>p.pick.id===pid);
  const taken = ask.pick.distinct && held ? held.chosen.filter(Boolean) : [];
  const opts = ask.options.filter(o=>!o.missing && !taken.includes(o.id));
  return ask.indices.map((ix, i)=>{
    const cur = Array.isArray(have) ? have[i] : "";
    return `<select class="ip-pick" data-ippick="${esc(pid)}" data-ipslot="${i}" data-ipfor="${esc(id)}" aria-label="${esc(label)}">
      <option value="">Choose a ${esc(label.toLowerCase())}…</option>${opts.map(o=>`<option value="${esc(o.id)}" ${cur===o.id?"selected":""}>${esc(o.name)}</option>`).join("")}</select>`;
  }).join("");
}
// What a select or a text field holds, kept in `store` by trait and slot.
function keepIpPick(store, el){
  const mine = store[el.dataset.ipfor] = store[el.dataset.ipfor] || {};
  if (el.tagName!=="SELECT"){ mine[el.dataset.ippick] = el.value; return; }
  const list = Array.isArray(mine[el.dataset.ippick]) ? mine[el.dataset.ippick].slice() : [];
  list[Number(el.dataset.ipslot)||0] = el.value;
  mine[el.dataset.ippick] = list;
}
// The picks typed for a row, in the engine's shape: a value per pick, an array when it asks for several slots.
function ipPicksFor(id, picks, store=S.ipBuy.picks){
  const have = (store[id] || {}), out = {};
  for (const a of picks){
    const v = have[a.pick.id];
    out[a.pick.id] = a.text ? (typeof v==="string" ? v : "") : (Array.isArray(v) ? (a.indices.length>1 ? v : v[0]) : "");
  }
  return out;
}
const ipPicksReady = (id, picks, store=S.ipBuy.picks) => picks.every(a=>{
  if (a.text) return a.gmApproval || a.optional || String(((store[id] || {})[a.pick.id])||"").trim()!=="";
  const v = (store[id] || {})[a.pick.id];
  return a.optional || (Array.isArray(v) && a.indices.every((_, i)=>v[i]));
});
function ipBuyRowHtml({ name, sub, tags, move, cost, btn, key, why, off, extra }){
  // The pick and a Disadvantage's text get a row of their own, the table's full width: a phone's name column is too narrow for a select.
  return `<tr class="${why?"off":"pickrow"}"><td><b>${name}</b>${sub?`<div class="sub">${sub}</div>`:""}${tags||""}${why?`<div class="why">${esc(why)}</div>`:""}</td>
    <td class="num" data-k="Move">${move}</td><td class="num" data-k="Cost">${cost}</td>
    <td><button class="btn sm" data-ipbuy="${key}" ${why||off?"disabled":""}>${btn}</button></td></tr>`
    + (extra ? `<tr class="ip-extra ${why?"off":""}"><td colspan="4">${extra}</td></tr>` : "");
}
function ipAdvantagesHtml(ch){
  const ip = Engine.ipState(ch).available, q = String(S.ipBuy.q||"").trim().toLowerCase();
  const heldIds = [...new Set((ch.advantages||[]).filter(r=>r && Engine.advById(r.id)).map(r=>r.id))];
  const row = def => {
    const c = Engine.ipCost(ch, "advantage", def.id), rank = heldTraitRank(ch.advantages, def.id);
    const short = c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
    const asks = c.ok ? c.picks : [];
    const pts = Number(def.cost);
    return ipBuyRowHtml({ name: esc(def.name), sub: esc(`${pts} point${pts===1?"":"s"} a rank${rank?` · rank ${rank}`:""}`), tags: effectsHtml(ch, "advantage", def.id),
      move: c.ok ? `${c.from} → ${c.to}` : `${rank}`, cost: c.ok ? `${c.cost} IP` : "—", btn:"Buy", key:`advantage|${esc(def.id)}`,
      why: c.ok ? short : c.why, off: c.ok && !short && !ipPicksReady(def.id, asks),
      extra: asks.map(a=>ipPickHtml(ch, def.id, a)).join("") });
  };
  const table = defs => `<table class="ref spell-results raise-results"><tbody>${defs.map(row).join("")}</tbody></table>`;
  const mine = heldIds.map(Engine.advById).filter(d=>!q || `${d.name} ${d.description||""}`.toLowerCase().includes(q));
  const rest = D.advantages.filter(d=>!heldIds.includes(d.id) && (!q || `${d.name} ${d.description||""}`.toLowerCase().includes(q)));
  if (!mine.length && !rest.length) return `<p class="step-note">No Advantage matches that.</p>`;
  return (mine.length ? `<div class="sect" role="heading" aria-level="3">Your Advantages</div>${table(mine)}` : "")
    + (rest.length ? `<div class="sect" role="heading" aria-level="3">Take a new one</div>${table(rest)}` : "");
}
function ipDisadvantagesHtml(ch){
  const ip = Engine.ipState(ch).available;
  const ids = [...new Set((ch.disadvantages||[]).filter(r=>r && Engine.disById(r.id)).map(r=>r.id))];
  if (!ids.length) return `<p class="step-note">No Disadvantage left to buy off.</p>`;
  const rows = ids.map(id=>{
    const def = Engine.disById(id), c = Engine.ipCost(ch, "disadvantage", id), rank = heldTraitRank(ch.disadvantages, id);
    const short = c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
    return ipBuyRowHtml({ name: esc(def.name),
      sub: esc(`${def.pointsGranted} point${Number(def.pointsGranted)===1?"":"s"} a rank · rank ${rank}`), tags: effectsHtml(ch, "disadvantage", id),
      move: c.ok ? (c.to>0 ? `rank ${c.from} → ${c.to}` : "removed") : `${rank}`, cost: c.ok ? `${c.cost} IP` : "—", btn:"Buy off",
      key:`disadvantage|${esc(id)}`, why: c.ok ? short : c.why,
      extra: `<details class="ip-desc"><summary>What it says</summary><div class="desc">${esc(def.description||"")}</div></details>` });
  }).join("");
  return `<table class="ref spell-results raise-results"><tbody>${rows}</tbody></table>
    <p class="step-note">No Character Points come back.</p>`;
}
// SAN takes an amount; a Health Level is one a press. Each is clamped to what was lost.
function ipSanLost(ch){ const c = Engine.ipCost(ch, "restore", "san", 1); return c.ok ? c.from : 0; }
function ipSanN(ch){
  const loss = ipSanLost(ch), n = S.ipBuy.san;
  return Math.max(1, Math.min(loss, Number.isInteger(n) ? n : loss));
}
function ipSanButton(ch){
  const n = ipSanN(ch), c = Engine.ipCost(ch, "restore", "san", n), ip = Engine.ipState(ch).available;
  const short = c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
  return { text: c.ok ? `Restore ${n} SAN · ${c.cost} IP` : "Restore SAN", why: c.ok ? short : c.why, off: !c.ok || !!short };
}
// Maximum SAN chrome took and isn't bought back (Decision 355): a number of points, clamped to what's left.
function ipSanMaxN(ch){
  const room = Engine.chromeSan(ch).room, n = S.ipBuy.sanMax;
  return Math.max(1, Math.min(room, Number.isInteger(n) ? n : room));
}
function ipSanMaxButton(ch){
  const n = ipSanMaxN(ch), c = Engine.ipCost(ch, "restore", "sanCeiling", n), ip = Engine.ipState(ch).available;
  const short = c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
  return { text: c.ok ? `Buy back ${n} · ${c.cost} IP` : "Buy back Maximum SAN", why: c.ok ? short : c.why, off: !c.ok || !!short };
}
function ipRestoreHtml(ch){
  const loss = ipSanLost(ch), massive = Engine.hlState(ch).massive, ip = Engine.ipState(ch).available;
  let h = "";
  if (loss>0){
    const b = ipSanButton(ch);
    h += `<div class="ip-restore"><div class="ip-what"><b>SAN</b><div class="sub">${loss} lost</div><div class="why" data-sanwhy>${esc(b.why)}</div></div>
      <input type="number" min="1" max="${loss}" step="1" inputmode="numeric" data-sann value="${ipSanN(ch)}" aria-label="SAN to restore">
      <button class="btn sm primary" data-ipbuy="restore|san" data-sanbtn ${b.off?"disabled":""}>${esc(b.text)}</button></div>`;
  }
  if (massive>0){
    const c = Engine.ipCost(ch, "restore", "massiveLevel"), short = c.ok && ip < c.cost ? `Needs ${c.cost} IP; you have ${numText(ip)}.` : "";
    h += `<div class="ip-restore"><div class="ip-what"><b>Health Levels</b><div class="sub">${massive} lost to a maiming</div>${short?`<div class="why">${esc(short)}</div>`:""}</div>
      <button class="btn sm primary" data-ipbuy="restore|massiveLevel" ${!c.ok||short?"disabled":""}>Restore a Health Level · ${c.ok ? c.cost : ""} IP</button></div>`;
  }
  const cs = Engine.chromeSan(ch);
  if (cs.room>0){
    const b = ipSanMaxButton(ch);
    h += `<div class="ip-restore"><div class="ip-what"><b>Maximum SAN</b><div class="sub">Chrome took ${cs.charged}${cs.back>0 ? ` · ${cs.back} bought back` : ""} · In Downtime</div><div class="why" data-sanmaxwhy>${esc(b.why)}</div></div>
      <input type="number" min="1" max="${cs.room}" step="1" inputmode="numeric" data-sanmaxn value="${ipSanMaxN(ch)}" aria-label="Maximum SAN to buy back">
      <button class="btn sm primary" data-ipbuy="restore|sanCeiling" data-sanmaxbtn ${b.off?"disabled":""}>${esc(b.text)}</button></div>`;
  }
  return h || `<p class="step-note">Nothing is lost.</p>`;
}
function ipBuyResultsHtml(ch, kind){
  return kind==="advantage" ? ipAdvantagesHtml(ch) : kind==="disadvantage" ? ipDisadvantagesHtml(ch) : ipRestoreHtml(ch);
}
function openIpBuy(kind){
  const ch = S.ch; if (!ch || !IPBUY_TITLE[kind]) return;
  S.ipBuy = { kind, q:"", picks:{}, san:null, sanMax:null };
  const search = kind==="advantage" ? `<div class="hitrow"><input type="search" data-ipq placeholder="Search Advantages" aria-label="Search Advantages"></div>` : "";
  openModal({ title: IPBUY_TITLE[kind],
    html: `<div class="spell-pick raise-pick"><div class="pick-head">${search}<p class="pick-status" data-ipstatus aria-live="polite">${ipBuyStatusHtml(ch, kind)}</p></div>
      <div data-ipresults>${ipBuyResultsHtml(ch, kind)}</div></div>`,
    // Buy off and Restore leave the row once nothing's left to do, so focus falls back to Buy an Advantage, never <body>.
    foot: pickerFootHtml(), returnTo: `[data-ipopen="${kind}"]`, onClose: ()=>{ S.ipBuy=null;
      if (!document.querySelector(`[data-ipopen="${kind}"]`)){ const f = document.querySelector('[data-ipopen="advantage"]'); if (f) f.focus(); } },
    bind: body => {
      const results = body.querySelector("[data-ipresults]"), status = body.querySelector("[data-ipstatus]");
      const refresh = () => keepPlace(results, ()=>{ results.innerHTML = ipBuyResultsHtml(S.ch, kind); status.innerHTML = ipBuyStatusHtml(S.ch, kind); }, ["#modal-title"]);
      const q = body.querySelector("[data-ipq]");
      if (q) q.oninput = e => { S.ipBuy.q = e.target.value; refresh(); };
      // A pick waits here until Buy. A select redraws (Buy turns on); typed text does not, so the caret stays.
      results.onchange = e => {
        const el = e.target.closest("[data-ippick]");
        if (!el || el.tagName!=="SELECT") return;
        keepIpPick(S.ipBuy.picks, el);
        refresh();
      };
      results.oninput = e => {
        const t = e.target.closest("[data-ippick]"), s = e.target.closest("[data-sann]"), m = e.target.closest("[data-sanmaxn]");
        if (t && t.tagName==="INPUT") keepIpPick(S.ipBuy.picks, t);
        else if (s){
          // Only this row's button and reason change, so the stepper keeps focus and its caret.
          const v = s.value.trim();
          S.ipBuy.san = v==="" ? null : Number(v);
          const b = ipSanButton(S.ch), btn = results.querySelector("[data-sanbtn]"), why = results.querySelector("[data-sanwhy]");
          btn.textContent = b.text; btn.disabled = b.off; why.textContent = b.why;
        } else if (m){
          const v = m.value.trim();
          S.ipBuy.sanMax = v==="" ? null : Number(v);
          const b = ipSanMaxButton(S.ch), btn = results.querySelector("[data-sanmaxbtn]"), why = results.querySelector("[data-sanmaxwhy]");
          btn.textContent = b.text; btn.disabled = b.off; why.textContent = b.why;
        }
      };
      results.onclick = e => {
        if (e.target.closest("select, input, textarea, summary, details")) return;
        let b = e.target.closest("button");
        if (!b){ const tr = e.target.closest("tr"); b = tr && tr.querySelector("button[data-ipbuy]"); }
        if (!b || b.disabled || !b.dataset.ipbuy) return;
        const at = b.dataset.ipbuy.indexOf("|"), t = b.dataset.ipbuy.slice(0, at), id = b.dataset.ipbuy.slice(at+1);
        if (buyIP(S.ch, t, id)) refresh();
      };
    } });
}
// One purchase: tried on a copy first, so a refusal leaves the sheet and the typed picks as they were.
function buyIP(ch, type, id){
  const count = type==="restore" && id==="san" ? ipSanN(ch) : type==="restore" && id==="sanCeiling" ? ipSanMaxN(ch) : 1;
  const c = Engine.ipCost(ch, type, id, count);
  const extra = type==="advantage" ? { picks: ipPicksFor(id, c.ok ? c.picks : []) } : type==="restore" && (id==="san" || id==="sanCeiling") ? { count } : {};
  const pre = Engine.spendIP(clone(ch), type, id, "", extra);
  if (!pre.ok){ notice(pre.why); return false; }
  const label = type==="advantage" ? `IP: ${c.name} ${c.from}→${c.to} (−${c.cost})`
    : type==="disadvantage" ? `IP: bought off ${c.name} (−${c.cost})`
    : id==="san" ? `IP: restored ${c.count} SAN (−${c.cost})` : id==="sanCeiling" ? `IP: bought back ${c.count} Maximum SAN (−${c.cost})` : `IP: restored a Health Level (−${c.cost})`;
  commit("ip", label, ()=>{ Engine.spendIP(ch, type, id, "", extra); });
  delete S.ipBuy.picks[id];
  S.ipBuy.san = null; S.ipBuy.sanMax = null;
  return true;
}

// ── The Aberration picker (Decision 115) ─────────────────────────────
// One pick, then it closes: the pick is one commit() with its undo toast. From
// a Cascade the entry's note says so, which the player can rewrite.
function openAberrationPicker(mode, returnTo){
  const ch = S.ch; if (!ch) return;
  const fromCascade = mode==="cascade";
  S.abPick = { q:"", permanence:"temporary" };
  openModal({ title: fromCascade ? "What the Cascade left" : "Add an Aberration", html: aberrationPickerHtml(ch),
    foot: `<span class="modal-note">${fromCascade?"Pick the one your GM names.":"Pick one your GM ruled you have."}</span><button class="btn" data-modalclose>Cancel</button>`,
    returnTo: returnTo || `[data-abpickopen="${mode}"]`, onClose: ()=>{ S.abPick=null; },
    bind: body => {
      const results = body.querySelector("[data-abresults]");
      const refresh = () => { results.innerHTML = aberrationResultsHtml(S.ch); };
      body.querySelector("[data-abq]").oninput = e => { S.abPick.q = e.target.value; refresh(); };
      body.querySelectorAll("[data-abperm]").forEach(b=>b.onclick=()=>{
        S.abPick.permanence = b.dataset.abperm;
        body.querySelectorAll("[data-abperm]").forEach(x=>{ const on = x===b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
        body.querySelector("[data-abstatus]").textContent = abPermNote(b.dataset.abperm);
      });
      results.onclick = e => {
        const b = e.target.closest("[data-abpick]");
        if (!b || b.disabled || !S.abPick) return;
        const entry = { id: b.dataset.abpick, permanence: S.abPick.permanence };
        if (fromCascade) entry.note = `Cascade, ${localDay()}`;
        const r = Engine.recordAberration(clone(ch), entry);      // validate without mutating
        if (!r.ok){ notice(r.why); return; }
        commit("aberration", `${fromCascade?"Cascade":"Aberration"}: ${r.name} (${entry.permanence})`, ()=>{ Engine.recordAberration(ch, entry); });
        closeModal();
      };
    } });
}

// ── Add a style (Decision 229) ───────────────────────────────────────
// A pick marked `addInPlay` takes one more answer on a locked sheet, with no price: the GM's word is the gate
// (Q29). One press adds it and closes, as one commit() with its undo toast.
function addInPlayRowsHtml(st){
  const left = st.options.filter(o=>!o.missing && !st.chosen.includes(o.id));
  return left.length ? `<table class="ref spell-results raise-results"><tbody>${left.map(o=>
    `<tr class="pickrow"><td><b>${esc(o.name)}</b>${o.description?`<div class="sub">${esc(o.description)}</div>`:""}</td>
      <td><button class="btn sm" data-addpick="${esc(o.id)}">Add</button></td></tr>`).join("")}</tbody></table>`
    : `<p class="step-note">Nothing is left to add.</p>`;
}
// Focus never falls to <body>: with nothing left to add the button is gone, so it goes to the row's name cell.
function focusSkillRow(id){
  const hit = sel => [...document.querySelectorAll(`[${sel}]`)].find(x=>x.getAttribute(sel)===id);
  const el = hit("data-addstyle") || hit("data-skillname");
  if (el) el.focus();
}
function openAddInPlay(skillId, pickId){
  const ch = S.ch; if (!ch) return;
  const st = Engine.picksFor(ch, "skill", skillId).find(x=>x.pick.id===pickId);
  if (!st) return;
  const skill = (Engine.skillById(skillId)||{ name:skillId }).name;
  openModal({ title: st.pick.addText || "Add",
    html: `<div class="spell-pick raise-pick"><div class="pick-head"><p class="pick-status">${esc(skill)} · learned through the story, at your GM's word. It costs nothing.</p></div>
      <div data-addresults>${addInPlayRowsHtml(st)}</div></div>`,
    foot: `<button class="btn" data-modalclose>Cancel</button>`, returnTo: `[data-addstyle="${skillId}"]`,
    bind: body => {
      body.querySelector("[data-addresults]").onclick = e => {
        const b = e.target.closest("[data-addpick]");
        if (!b || b.disabled) return;
        const value = b.dataset.addpick;
        const pre = Engine.addPickInPlay(clone(S.ch), "skill", skillId, pickId, value);      // validate without mutating
        if (!pre.ok){ notice(pre.why); return; }
        commit("skill", `${skill}: ${pre.name} learned`, ()=>{ Engine.addPickInPlay(S.ch, "skill", skillId, pickId, value); });
        closeModal();
        if (!document.activeElement || document.activeElement===document.body) focusSkillRow(skillId);
      };
    } });
}

// ── Train a Skill (Decision 230, 0450's optional rule) ───────────────
// One training at a time. It stays open after a start, every row then off with the reason (Decision 159).
// "REF, INT or TECH", from the data's own list.
const trainingStatsText = () => { const l = (D.ip.training||{}).stats || []; return l.length>1 ? l.slice(0, -1).join(", ") + " or " + l[l.length-1] : l.join(""); };
const landedLabel = trained => (trained||[]).length ? " · " + trained.map(t=>`${t.name} trained to ${t.to}`).join(", ") : "";
const crText = n => `${CR}${Number(n).toLocaleString("en-US")}`;
function trainStatusHtml(ch){
  const T = D.ip.training, t = ch.progression.training;
  if (t){
    const def = Engine.skillById(t.skill), at = Engine.nextMilestoneAt(ch, t.mp);
    const line = def ? Engine.skillLine(ch, def.id) : null;
    return `<b>${esc(def ? def.name : t.skill)}${line ? ` ${line.rank} → ${line.rank+1}` : ""}</b> is in training.${at==null ? "" : ` It lands at ${at} Milestone Points.`}`;
  }
  const at = Engine.nextMilestoneAt(ch);
  return `You have <b>${crText(Number(ch.trackers.credits.current)||0)}</b> · ${T.creditsPerIP} × the rank's IP cost · one Skill at a time${at==null ? "" : ` · the next Milestone is at ${at} MP`}`;
}
function trainResultsHtml(ch){
  const T = D.ip.training;
  const rows = D.skills.filter(s=>T.stats.includes(s.primaryStat) && Engine.skillLine(ch, s.id).trained).map(s=>{
    const line = Engine.skillLine(ch, s.id), c = Engine.trainingCost(ch, s.id);
    const sub = `rank ${line.rank} · ${(T.teacherStats||[]).includes(s.primaryStat) ? T.teacherText : T.selfText}`;
    return `<tr class="${c.ok?"pickrow":"off"}"><td><b>${esc(s.name)}</b><div class="sub">${esc(sub)}</div>${c.ok?"":`<div class="why">${esc(c.why)}</div>`}</td>
      <td class="num" data-k="Raise">${c.ok ? `${c.from} → ${c.to}` : line.rank}</td><td class="num" data-k="Cost">${c.ok ? crText(c.credits) : "—"}</td>
      <td><button class="btn sm" data-train="${esc(s.id)}" ${c.ok?"":"disabled"}>Train</button></td></tr>`;
  });
  return rows.length ? `<table class="ref spell-results raise-results"><tbody>${rows.join("")}</tbody></table>`
    : `<p class="step-note">Training sharpens a Skill you already have.</p>${sheetLine("trainLearnFirst")}`;
}
function openTrainPicker(){
  const ch = S.ch; if (!ch || !D.ip.training) return;
  openModal({ title: "Train a Skill",
    html: `<div class="spell-pick raise-pick"><div class="pick-head"><p class="pick-status" data-trainstatus aria-live="polite">${trainStatusHtml(ch)}</p></div>
      <div data-trainresults>${trainResultsHtml(ch)}</div></div>`,
    foot: `<span class="modal-note">Paid when it starts. The rank arrives at the Milestone.</span><button class="btn primary" data-modalclose>Done</button>`, returnTo: `[data-trainopen]`,
    bind: body => {
      const results = body.querySelector("[data-trainresults]"), status = body.querySelector("[data-trainstatus]");
      const refresh = () => keepPlace(results, ()=>{ results.innerHTML = trainResultsHtml(S.ch); status.innerHTML = trainStatusHtml(S.ch); }, ["#modal-title"]);
      results.onclick = e => {
        let b = e.target.closest("button");
        if (!b){ const tr = e.target.closest("tr"); b = tr && tr.querySelector("button"); }
        if (!b || b.disabled || !b.dataset.train) return;
        const id = b.dataset.train, pre = Engine.startTraining(clone(S.ch), id);              // validate without mutating
        if (!pre.ok){ notice(pre.why); return; }
        commit("training", `Training: ${pre.name} ${pre.from}→${pre.to} (−${crText(pre.credits)})`, ()=>{ Engine.startTraining(S.ch, id); });
        refresh();
      };
    } });
}

// ── Take a hit (Decision 99; a modal since W6) ───────────────────────
// The form lives in S.hit until Apply, which is one commit(), so the hit, its
// armor wear and its Conditions undo together. Each change redraws the modal
// and puts focus back on the control that changed. Q10 (PT26): ×, Esc and the
// backdrop keep the form in S.hit, so a player can look at their sheet and come back; Cancel, Start over and
// Apply clear it, and so does a new round, a Recovery panel or another character (`owner`). A number redraws as it's typed, not on
// `change`, which fires on blur: a redraw then would replace Apply between
// the press and the click that was meant for it.
function openHitModal(returnTo){
  const ch=S.ch; if (!ch) return;
  if (S.act){ S.act=null; renderMain(); }
  if (!S.hit || S.hit.owner!==ch) S.hit=freshHit(ch);
  const p=hitModalParts(ch);
  openModal({ title: "Take a hit", html: p.body, foot: p.foot, returnTo: typeof returnTo==="string" ? returnTo : "[data-hitopen]",
    onClose: ()=>{ if (S.hit && !hitDirty(ch, S.hit)) S.hit=null; else if (S.hit) S.hit.kept=true; }, bind: bindHitModal });
}
// Decision 266: a Natural Armor source whose power is running starts ticked; unticking it is for this hit only.
const freshHit = ch => Object.assign(newHitForm(), { owner: ch, nat: runningNatural(ch), pw: runningHitBoxes(ch) });
// Has the form been touched? An untouched one isn't kept, so the next open isn't "still here from before".
function hitDirty(ch, st){
  const strip = f => JSON.stringify(Object.assign({}, f, { owner:null, kept:null }), (k, v) => v===false ? undefined : v);   // a box ticked and unticked again is untouched
  return strip(st)!==strip(freshHit(ch));
}
// SM2: the press of Enter that moved on is done with. A held key's repeats are dropped until it comes up, or the next
// thing focused (Passed, then the button that opened the window) is pressed by them. The two listeners are one pair, so
// asking again adds nothing.
const dropRepeat = e => { if (e.key==="Enter" && e.repeat){ e.preventDefault(); e.stopPropagation(); } };
const endRepeats = e => { if (e.key!=="Enter") return;
  document.removeEventListener("keydown", dropRepeat, true); document.removeEventListener("keyup", endRepeats, true); };
function dropEnterRepeats(){
  document.addEventListener("keydown", dropRepeat, true); document.addEventListener("keyup", endRepeats, true);
}
// A click the keyboard made (`detail` 0) on a button that moves focus or acts once: the same, for the key that made it.
const onceByKey = press => e => { if (e.detail===0) dropEnterRepeats(); press(); };
function bindHitModal(body, foot){
  const ch=S.ch;
  // The foot stays: its result is a live region, so only its words change.
  const redraw = key => {
    if (!S.hit) return;
    const p=hitModalParts(ch), at=body.scrollTop;
    body.innerHTML=p.body;
    const res=foot.querySelector("[data-hitres]"), next=document.createElement("div"), cue=foot.querySelector("[data-hitcue]");
    next.innerHTML=p.result;
    if (next.innerHTML!==res.innerHTML) res.innerHTML=p.result;
    cue.hidden=!p.due; if (p.due && cue.textContent!==HIT_CUES[p.due]) cue.textContent=HIT_CUES[p.due];
    foot.querySelector("[data-hitapply]").disabled=!!p.pending;
    bindBody();
    body.scrollTop=at;
    const again = key && body.querySelector(`[${key}]`);
    if (again){ again.focus({ preventScroll:true }); try{ again.setSelectionRange(again.value.length, again.value.length); }catch(e){} }
  };
  // The check that waits, whole on screen if it fits, with Passed focused (a button, so a phone's keyboard closes).
  const goToCheck = () => {
    if (!S.hit) return;
    const due=hitCheckDue(S.hit, Engine.resolveHit(ch, hitInput(S.hit)));
    const pass=due && body.querySelector(`[data-hitans="${due}|pass"]`); if (!pass) return;
    const at=pass.closest(".hitcheck").getBoundingClientRect(), view=body.getBoundingClientRect();
    if (at.top<view.top) body.scrollTop-=view.top-at.top;
    else if (at.bottom>view.bottom) body.scrollTop+=Math.min(at.bottom-view.bottom, at.top-view.top);
    pass.focus({ preventScroll:true });
  };
  const apply = () => {
    const st=S.hit; if (!st) return;
    const input=hitInput(st), r=Engine.resolveHit(ch, input);
    if (hitPending(st, r)) return;          // the foot already says why
    // Decision 370: a free pass counts in the same commit, and only if one is still there to spend.
    const free = r.prompts.atZero && st.atZero===FREE_PASS ? freeRow(ch) : null;
    if (r.prompts.atZero && st.atZero===FREE_PASS && !free){ st.atZero=""; notice("No lives left. Mark the check at zero as passed or failed."); redraw('data-hitans="atZero|pass"'); return; }
    const choices=hitChoices(ch, st, r);
    S.hit=null;
    const o=hitOutcome(ch, input, choices);     // the preview's own helper: the log says what the panel said
    const check = hitCheckWords(r, choices);
    commit("damage", hitLabel(r) + (o && o.changed ? " · " + hitOutcomeWords(o) : "") + (check ? ` · ${check}` : "") + (free ? ` · ${free.name}: ${free.left - 1} left` : ""), ()=>{ Engine.applyHit(ch, input, choices); if (free) Engine.useLimited(ch, free.key); });
    closeModal();
  };
  // Enter from a number does the next thing: the PROT roll if it's owed, then the check, then Apply.
  const enter = (e, el) => {
    if (e.key!=="Enter" || e.isComposing) return;
    e.preventDefault();
    if (e.repeat || !S.hit) return;
    const prot=body.querySelector('[data-hit="protRoll"]'), r=Engine.resolveHit(ch, hitInput(S.hit));
    if (el.dataset.hit==="damage" && prot && prot.value===""){ dropEnterRepeats(); prot.focus(); }
    else if (hitCheckDue(S.hit, r)){ dropEnterRepeats(); goToCheck(); }
    else if (!hitPending(S.hit, r)){ dropEnterRepeats(); apply(); }
  };
  const sel = (el, attr) => `${attr}="${el.getAttribute(attr)}"`;
  function bindBody(){
    body.querySelectorAll("[data-hit]").forEach(el=>{
      const typed=el.getAttribute("inputmode")==="numeric";
      if (typed) el.onkeydown=e=>enter(e, el);
      el[typed?"oninput":"onchange"]=()=>{
        if (!S.hit) return;
        if (typed) el.value=el.value.replace(/[^0-9]/g,"");
        S.hit[el.dataset.hit] = el.type==="checkbox" ? el.checked : el.value;
        if (el.dataset.hit==="ap" && !el.checked) S.hit.spell = false;   // "From a spell" only means something with AP
        redraw(sel(el, "data-hit"));
      };
    });
    body.querySelectorAll("[data-hitans]").forEach(b=>b.onclick=onceByKey(()=>{
      if (!S.hit) return;
      const [k, v]=b.dataset.hitans.split("|");
      S.hit[k] = S.hit[k]===v ? "" : v;
      redraw(sel(b, "data-hitans"));
    }));
    body.querySelectorAll("[data-hitcond]").forEach(el=>el.onchange=()=>{
      if (!S.hit) return; S.hit.conds[el.dataset.hitcond]=el.checked; redraw(sel(el, "data-hitcond"));
    });
    body.querySelectorAll("[data-hitnat]").forEach(el=>el.onchange=()=>{
      if (!S.hit) return; S.hit.nat[el.dataset.hitnat]=el.checked; redraw(sel(el, "data-hitnat"));
    });
    body.querySelectorAll("[data-hitpow]").forEach(el=>el.onchange=()=>{
      if (!S.hit) return; S.hit.pw[el.dataset.hitpow]=el.checked; redraw(sel(el, "data-hitpow"));
    });
    body.querySelectorAll("[data-hitreact]").forEach(el=>el.onchange=()=>{
      if (!S.hit) return; S.hit.react[el.dataset.hitreact]=el.checked; redraw(sel(el, "data-hitreact"));
    });
    // Decision 224 (Q19): Let go is its own commit, before or after Apply; the hit itself is untouched.
    body.querySelectorAll("[data-letgo]").forEach(b=>b.onclick=()=>{
      const id = b.dataset.letgo, r = Engine.releaseSpell(clone(ch), id);
      if (!r.ok){ notice(r.why); return; }
      commit("grimoire", `Let go of ${r.name}`, ()=>{ Engine.releaseSpell(ch, id); });
      redraw();
      const next = body.querySelector("[data-letgo]") || foot.querySelector("[data-hitapply]:not([disabled])") || foot.querySelector("[data-hitcancel]");
      if (next) next.focus();
    });
    body.querySelectorAll("[data-hitreset]").forEach(b=>b.onclick=()=>{ S.hit=freshHit(ch); redraw('data-hit="damage"'); });
  }
  bindBody();
  foot.querySelector("[data-hitcue]").onclick=onceByKey(goToCheck);
  foot.querySelector("[data-hitcancel]").onclick=()=>{ S.hit=null; closeModal(); };   // Cancel is the one close that drops the draft (its own clearing: closeModal's onClose runs for every way out)
  foot.querySelector("[data-hitapply]").onclick=onceByKey(apply);
}

// ── Ask your patron (Decision 343) ───────────────────────────────────
// A locked Bound Arcanist's own sheet only: the seat never asks. `Engine.interventions` says what each costs and whether a
// Cascade follows; Apply is one commit(), so one Undo gives the TOL back (and a waiting Nudge with it).
const askPatronOn = ch => !!ch && !!ch.creation && ch.creation.locked===true && S.screen!=="table" && !!Engine.interventions(ch);
const askPatronButton = () => `<button class="btn sm" data-askpatron>Ask your patron</button>`;
// One line for each effect still waiting, on the Skills tab and under Trackers' TOL. Used is the player's alone: the seat shows
// the line (the GM should see the +3 a Skill's total counts) and never clears it.
function waitingLinesHtml(ch, where){
  const w = Engine.waitingInterventions(ch); if (!w.length) return "";
  const mine = S.screen!=="table";
  return w.map(x=>`<p class="step-note iv-wait" data-ivwait="${esc(x.id)}">${x.known ? `${esc(x.name)}: +${x.amount} to your next Skill Check` : `${esc(x.name)}: waiting, but your Origin no longer grants it`}${mine ? ` <button class="btn sm" data-ivused="${esc(x.id)}" data-ivwhere="${where}">Used</button>` : ""}</p>`).join("");
}
function askPatronLine(i, iv){
  const left = iv.tol.left, now = `TOL ${tolText(left)} → ${tolText(i.after)}.`;
  if (i.lasts && i.waiting) return `Your ${i.name} is still waiting. Mark it used first.`;
  const parts = [now];
  if (i.cascade && i.cascade.always) parts.push("A Cascade follows, whatever your TOL.");
  else if (i.cascade) parts.push("A Cascade follows.");
  else if (i.after===0) parts.push("You'll be Exhausted.");
  if (i.lasts) parts.push(`+${i.amount} waits for your next Skill Check.`);
  return parts.join(" ");
}
function askPatronBodyHtml(ch, pick){
  const iv = Engine.interventions(ch); if (!iv) return "";
  const rows = iv.list.map(i=>`<label class="ask-row"><input type="radio" name="askpick" data-askpick="${esc(i.id)}"${pick===i.id?" checked":""}> <b>${esc(i.name)}</b> <span class="cost">${i.tolCost} TOL</span><span class="desc">${esc(i.effect)}</span></label>`).join("");
  const one = iv.list.find(i=>i.id===pick);
  let h = `<fieldset class="ask-list"><legend class="sr-only">Cosmic Intervention</legend>${rows}</fieldset>`;
  if (one){
    h += `<p class="hitresult" data-askline aria-live="polite">${esc(askPatronLine(one, iv))}</p>`;
    if (one.cascade && one.note) h += flagHtml({ playerNote: one.note });
  }
  return h;
}
function askPatronFootHtml(ch, pick){
  const iv = Engine.interventions(ch), one = iv && iv.list.find(i=>i.id===pick), blocked = !one || (one.lasts && one.waiting);
  return `<button class="btn" data-askcancel="1">Cancel</button><button class="btn primary" data-askapply="1"${blocked?" disabled":""}>Apply</button>`;
}
function openAskPatron(o){
  const ch = S.ch; if (!ch || !askPatronOn(ch)) return;
  let pick = null;
  openModal({ title:"Ask your patron", html: askPatronBodyHtml(ch, pick), foot: askPatronFootHtml(ch, pick), returnTo:o.returnTo || "[data-askpatron]", bind:(body, foot)=>{
    const draw = () => { body.innerHTML = askPatronBodyHtml(ch, pick); foot.innerHTML = askPatronFootHtml(ch, pick); wire(); const on = body.querySelector("[data-askpick]:checked"); if (on) on.focus(); };
    const wire = () => {
      body.querySelectorAll("[data-askpick]").forEach(r=>r.onchange=()=>{ pick = r.dataset.askpick; draw(); });
      foot.querySelectorAll("[data-askcancel]").forEach(b=>b.onclick=closeModal);
      foot.querySelectorAll("[data-askapply]").forEach(b=>b.onclick=()=>{
        const dry = Engine.intervene(clone(ch), pick); if (!dry.ok){ notice(dry.why); return; }
        const label = `Cosmic Intervention: ${dry.name} (TOL −${dry.cost})${dry.cascade ? " · Cascade" : ""}`, name = dry.name, cost = dry.cost, cascade = dry.cascade;
        commit("tracker", label, ()=>{ Engine.intervene(ch, pick); });
        if (!cascade){ closeModal(); return; }
        // A Cascade keeps the dialog open on Decision 115's instruction, with the degree in it.
        const title = document.getElementById("modal-title"); if (title) title.textContent = "Cascade";
        const one = (Engine.interventions(ch)||{ list:[] }).list.find(i=>i.name===name);
        body.innerHTML = `<p class="hitnote">${esc(name)}: TOL is ${esc(tolText(Engine.tolLeft(ch).left))} now.</p>${cascadePanelHtml(ch, cascade.degree, "spent")}${one && one.note ? flagHtml({ playerNote: one.note }) : ""}`;
        foot.innerHTML = `<button class="btn primary" data-modalclose>Done</button>`;
        foot.querySelectorAll("[data-modalclose]").forEach(b=>b.onclick=closeModal);
        body.querySelectorAll("[data-abpickopen]").forEach(b=>b.onclick=()=>openAberrationPicker("cascade", o.returnTo || "[data-askpatron]"));
        const rec = body.querySelector("[data-abpickopen]"); if (rec) rec.focus();
      });
    };
    wire();
  } });
}

// ── The improvised builder (Decision 345) ────────────────────────────
// One builder, drawn in two places: the cast panel's Something else and an Improvised own row's Edit form. It holds only the
// picks (view state, never saved) and `Engine.improvisedSuggestion` says what they come to; the numbers it writes are typed numbers,
// so the Origin and anything else that changes a cast is added by the reader when the spell is cast. Nothing here refuses, disables
// or asks to confirm anything: a player can always try (Ken, 2026-12-12), so WILL is a note and no more.
const freshBuild = () => ({ open:false, glyphs:[], picks:{} });
// A suggestion's TN and TH as the text a field or a cell holds. The one place the UI reads them off it, besides the line that says them.
function buildCells(sug){ return [String(sug.tn), String(sug.th)]; }
const buildSuggest = (ch, b, form) => Engine.improvisedSuggestion(ch, Object.assign({}, b.picks, { glyphs: b.glyphs.slice() }), form);
// `o`: { form (a prepared form's id, or none), box (an attribute that finds this builder), act (the button that writes it), close }.
function buildHtml(ch, b, o){
  const sug = buildSuggest(ch, b, o.form), tiers = D.spellTiers||[], P = (D.spellcraftRules||{}).potency;
  const opt = (v, l, sel) => `<option value="${esc(v)}"${sel?" selected":""}>${esc(l)}</option>`;
  const chosen = new Set(b.glyphs);
  const groups = (D.domains||[]).map(d=>{ const left = (d.glyphs||[]).filter(g=>!chosen.has(g));
    return left.length ? `<optgroup label="${esc(d.name)}">${left.map(g=>opt(g, g, false)).join("")}</optgroup>` : ""; }).join("");
  const axes = Engine.improvisedAxes().map(a=>{
    const at = Object.prototype.hasOwnProperty.call(b.picks, a.id) ? b.picks[a.id] : null, on = a.options.find(x=>x.id===at) || a.options[0];
    return `<label class="field"><span>${esc(a.name)}</span><select data-bldpick="${esc(a.id)}">${a.options.map(x=>opt(x.id, x.name, x.id===on.id)).join("")}</select></label>`;
  }).join("");
  let h = `<div class="improv-build" data-build ${o.box||""}><div class="hitrow"><label class="field"><span>Glyphs</span><select data-bldglyph>${opt("", chosen.size ? "Add another Glyph" : "Pick a Glyph", true)}${groups}</select></label><button class="btn sm" data-bldadd>Add</button></div>`;
  if (b.glyphs.length) h += `<div class="improv-chips">${b.glyphs.map(g=>`<button class="btn sm" data-bldrm="${esc(g)}" aria-label="Remove ${esc(g)}">${esc(g)} ✕</button>`).join("")}</div>`;
  h += `<div class="hitrow">${axes}</div>`;
  if (!sug.ok) h += `<p class="hitnote" data-bldwhy>${esc(sug.why)}</p>`;
  else {
    const say = sug.parts.map((p, i)=>i ? `${p.from} +${p.amount}` : `${p.from} ${p.amount}`).join(", ");
    h += `<p class="improv-sug" data-bldsug>${esc(`Suggested: ${sug.parts[0].from} · TN ${sug.tn} · TH ${sug.th}${sug.parts.length>1 ? ` (${say})` : ""}`)}</p>`;
    if (sug.steps.length) h += `<p class="hitnote" data-bldsteps>${esc(`${sug.steps.map(s=>`${s.axis}: ${s.option}${s.combine==="floor" ? " (at least)" : ` +${s.steps}`}`).join(" · ")}`)}</p>`;
    if (sug.capped && tiers.length) h += `<p class="hitnote" data-bldcap>${esc(`${(tiers[tiers.length-1]||{}).name} is as high as the table goes. Past that, your GM sets the TH.`)}</p>`;
    if (sug.will && sug.will.over) h += `<p class="hitnote" data-bldwill>${esc(`TH ${sug.will.th} is past your WILL of ${sug.will.value}. A long shot, but you can try.`)}</p>`;
    h += `<p class="hitnote">${esc("Your Origin and anything else that shifts a cast come in when you cast it.")}</p>`;
    if (P && P.flagged) h += flagHtml(P);
  }
  return h + `<div class="hitrow">${sug.ok ? (o.act||"") : ""}${o.close||""}</div></div>`;
}
// The builder's own controls: a Glyph added or taken back, an axis picked. `after(key)` redraws, and puts focus on `[key]`.
function bindBuild(box, b, after){
  const g = box.querySelector("[data-bldglyph]");
  const add = box.querySelector("[data-bldadd]");
  if (g && add) add.onclick = ()=>{ if (g.value && !b.glyphs.includes(g.value)) b.glyphs.push(g.value); after("data-bldglyph"); };
  box.querySelectorAll("[data-bldrm]").forEach(x=>x.onclick=()=>{ const i = b.glyphs.indexOf(x.dataset.bldrm); if (i>=0) b.glyphs.splice(i, 1); after("data-bldglyph"); });
  box.querySelectorAll("[data-bldpick]").forEach(s=>s.onchange=()=>{ b.picks[s.dataset.bldpick] = s.value; after(`data-bldpick="${s.dataset.bldpick}"`); });
}
// The cast panel: the form being made now (a prepared form's id) and the numbers written while the builder is live: every pick
// and every Form change writes TN and TH until someone types in either (`typed`), and Use the suggestion writes them again.
const castBuildForm = (ch, st) => { const fi = castFormInfo(ch, st); return fi.prep ? fi.chosen.id : undefined; };
function castWrite(ch, st){
  const sug = buildSuggest(ch, st.build, castBuildForm(ch, st));
  if (sug.ok){ const c = buildCells(sug); Object.assign(st, { tn:c[0], th:c[1] }); }
}
const castLive = (ch, st) => { if (!st.typed && (st.build.open || st.build.glyphs.length)) castWrite(ch, st); };

// ── Cast a spell (Decision 340) ──────────────────────────────────────
// The player rolls (Decision 11): this panel takes the counts they read, `Engine.spellcraft` says what they came to, and
// Apply is one commit() that spends the TOL, moves an Improvised count and holds a Concentration spell, so one Undo takes
// it all back. The draft lives in S.cast like Take a hit's in S.hit: ×, Esc and the backdrop keep a touched one, Cancel drops it.
// `pick` is a Grimoire row's index, or null for Something else (typed TN and TH); `menu` is a panel opened from the TOL
// popover, which lets the player choose the spell.
const freshCast = (ch, o) => ({ owner: ch, pick: o.pick==null ? null : o.pick, menu: !!o.menu, returnTo: o.returnTo || "", charged:"0", soul:"",
  hits:"", duds:"", tens:"", hold:null, tn:"", th:"", intervention:"", form:"", extra:"0", material:"", kept:false, build:freshBuild(), typed:false });
const castDirty = (ch, st) => { const strip = f => JSON.stringify(Object.assign({}, f, { owner:null, kept:null }));
  return strip(st)!==strip(freshCast(ch, { pick:st.pick, menu:st.menu, returnTo:st.returnTo })); };
const castLineName = (ch, i) => { const g = Engine.grimoire(ch), l = g.lines[i], col = (g.panel.columns||[])[0];
  return l ? (l.name || String((l.row && col && l.row[col]) || "").trim() || "This spell") : "This spell"; };
const SOUL_ROWS = [["unconsciousAlly", "Unconscious ally"], ["unwilling", "Unwilling"]];
const castSoulWords = key => { const th = ((D.spellcraftRules||{}).sovereignSoul||{}).th||{}, row = SOUL_ROWS.find(r=>r[0]===key);
  return row && th[key] ? `${row[1]} ${th[key]<0?"−":"+"}${Math.abs(th[key])}` : row ? row[1] : ""; };
// Ken's words for a source: "Charged 2 turns −2", "Unwilling +5" (Decision 340); anything else says what the reader says.
function castSourceName(st){
  return x => {
    if (x.kind==="charging"){ const per = ((D.spellcraftRules||{}).charging||{}).tnReductionPerTurn || 1, n = Math.round(-x.amount/per); return `Charged ${n} turn${n===1?"":"s"}`; }
    if (x.kind==="soul") return (SOUL_ROWS.find(r=>r[0]===st.soul)||[])[1] || x.from;
    return x.from;
  };
}
// AE8 (Decision 344): the forms the draft's spell can be made in, and which one it is in now. A live cast is `chosen.live`
// (or no forms at all, an own row), and is drawn and worked as it always was. `choice` is a Form to pick from (some prepared
// form is open to this caster), `line` a spell that exists in one prepared form only, which the panel says instead.
function castFormInfo(ch, st){
  const forms = Engine.preparedForms(ch, st.pick!=null ? { index: st.pick } : st.menu ? {} : null);
  if (!forms || !forms.length) return { forms:null, chosen:null, prep:false, choice:false, line:false };
  const chosen = forms.find(f=>f.id===st.form) || forms.find(f=>f.live) || forms[0], prep = !chosen.live;
  const choice = forms.length>1 && forms.some(f=>!f.live && f.can);
  return { forms, chosen, prep, choice, line: !choice && forms.length===1 && prep };
}
const castMade = fi => fi.prep ? fi.chosen : null;
// "Inscribe Firebolt", "Make Firebolt", "Cast Firebolt"; the menu's panel stays "Cast a spell" (AEQ63).
function castTitle(ch, st){
  if (st.menu) return "Cast a spell";
  const f = castFormInfo(ch, st);
  return `${(f.prep && f.chosen.verb) || "Cast"} ${castLineName(ch, st.pick)}`;
}
// What the panel works from, for the draft as it stands: the ref and the context are the reader's.
function castParts(ch, st){
  const fi = castFormInfo(ch, st);
  const ctx = fi.prep ? { form: fi.chosen.id, extraTime: Number(st.extra)||0 } : { charged: Number(st.charged)||0, soul: st.soul };
  if (st.intervention) ctx.intervention = st.intervention;   // Decision 343: Aid, asked for in this cast
  const ref = st.pick!=null ? { index: st.pick } : { tn: st.tn, th: st.th, stage: "improvised" };
  const numbers = Engine.spellNumbers(ch, ref, ctx), blank = st.hits==="" || st.duds==="";
  const roll = { hits: st.hits, duds: st.duds, tens: st.tens };
  const sc = numbers ? Engine.spellcraft(ch, numbers, roll) : { ok:false, why:"That isn't a spell you can cast." };
  const line = st.pick!=null ? Engine.grimoire(ch).lines[st.pick] : null;
  const holdOn = st.hold!==false;
  const tried = !blank && sc.ok ? Engine.applyCast(clone(ch), ref, ctx, roll, { hold: holdOn }) : null, dry = tried && tried.ok ? tried : null;
  return { ctx, ref, numbers, roll, sc, blank, line, holdOn, dry, tnNow: numbers ? numbers.tn : null, need: numbers ? numbers.th : null,
           fi, refused: fi.prep && !fi.chosen.can ? fi.chosen.why : "" };
}
// The Activity Log's line and the toast's: the outcome and what it moved, in the order it was written.
function castLabel(ch, st, c){
  const d = c.dry, sc = c.sc, parts = [];
  if (d.spend) parts.push(`${d.spend.name} (TOL −${d.spend.tol})`);
  parts.push(d.outcome==="cascade" ? `Cascade (Rupture ${d.degree})` : d.outcome==="rupture" ? `Rupture ${d.degree}`
    : d.outcome==="overflow" ? `Overflow ${d.x}x` : d.outcome==="fizzle" ? "Fizzle" : `Manifest${d.x ? ` ${d.x}x` : ""}`);
  if (d.degree) parts.push(`TOL −${d.degree}`);
  const was = st.pick!=null ? Engine.formalizing(ch, st.pick) : null;
  if (d.count && was && d.count.casts!==was.casts) parts.push(`${d.count.casts} of ${d.count.goal}`);
  if (d.held) parts.push("held");
  const made = castMade(c.fi);
  return `${d.name}${made && made.noun ? ` ${made.noun}` : ""}: ${parts.join(" · ")}`;
}
// SM5 (Decision 398): the Overflow tiers a cast reached, 1x first: every listed tier up to x ("2x+" reads as 2), because
// a higher tier's words often lean on the one below it. Empty when x is 0 or the spell lists none.
function castTiers(line, x){
  if (!(x>=1) || !line || !line.overflow) return [];
  return Object.keys(line.overflow).filter(t=>parseInt(t, 10)<=x).sort((a, b)=>parseInt(a, 10)-parseInt(b, 10))
    .map(k=>({ key:k, text:line.overflow[k] }));
}
// What a working cast of a Grimoire row did: the effect with Spell Power worked out, the tiers it reached, the Spell
// Attack to roll and what the target defends with. Nothing for Something else, a prepared form, a Rupture, a Cascade or
// a Fizzle: `x` is null for those. Your own spell gives what you typed and no more.
function castDoesHtml(ch, st, c, x){
  const line = c.line;
  if (x===null || c.fi.prep || st.pick==null || !line || line.missing) return "";
  const g = Engine.grimoire(ch), power = g.spellPower && g.spellPower.value;
  const p = (what, words) => `<p data-${what}>${words}</p>`;
  let h = "";
  if (line.custom){
    const cols = (g.panel.columns||[]), val = i => cols[i] ? String(line.row[cols[i]]==null ? "" : line.row[cols[i]]).trim() : "";
    const effect = val(4), over = val(5), tier = x>=1 && over;
    if (effect) h += p("casteffect", `<b>${tier ? "Base effect" : "What it does"}:</b> ${esc(effect)}`);
    if (tier) h += p("casttier", `<b>Overflow:</b> ${esc(over)}`);
  } else {
    const tiers = castTiers(line, x), sp = line.sp;
    if (line.effect) h += p("casteffect", `<b>${tiers.length ? "Base effect" : "What it does"}:</b> ${spText(sp && sp.effect, line.effect, power)}`);
    for (const t of tiers) h += p("casttier", `<b>${esc(t.key)}</b> ${spText(sp && sp.overflow && sp.overflow[t.key], t.text, power)}`);
    const atk = g.spellAttack, defending = String(line.defending||"");
    if (atk && line.spellType==="offensive" && defending.startsWith("Dodge")){
      h += p("castattack", `<b>Spell Attack</b> ${attackText(atk.value)}`);
      const note = ((D.spellcraftRules||{}).spellAttack||{}).playerNote;
      if (note && Engine.painState(ch).level>0) h += `<p class="hitnote" data-castpain>${esc(note)}</p>`;
      // Nor are Conditions: name the ones that take from all rolls or from attacks, a situational one last with its own
      // words, and leave the number as it is (F64).
      const st2 = Engine.conditionState(ch), off = st2.active.map(a=>{ const d = a.def||{}, v = typeof d.rollPenalty==="number" ? d.rollPenalty : d.attackDefense;
        return typeof v==="number" ? `${d.name} ${signed(v)}` : ""; }).filter(Boolean)
        .concat(st2.conditional.map(c=>`${c.name} ${signed(c.amount)} ${c.when}`));
      if (off.length) h += `<p class="hitnote" data-castcond>${esc(`Conditions aren't in this number: ${off.join(", ")}.`)}</p>`;
    }
    if (defending && defending!=="None") h += p("castdefend", `<b>Defending:</b> ${spText(sp && sp.defending, defending, power)}`);
    h += spellFlagHtml(Engine.spellById(line.id));
  }
  return h ? `<div class="cast-does" data-castdoes>${h}</div>` : "";
}
// The toast: the log's line, plus a book spell's amount when the cast works and reached no tier (a tier can replace it).
function castToast(c, label, x){
  const line = c.line, a = line && !line.custom && line.sp && line.sp.effect;
  return x!==null && !c.fi.prep && a && !castTiers(line, x).length ? `${label} · ${a.adds ? "+" : ""}${a.value} (${line.effect})` : label;
}
// What the x of a cast that works is: 0 when there's no roll, null when nothing worked (a Fizzle, a Rupture, a Cascade).
const castWorkedX = c => c.numbers && c.need===0 ? 0 : c.sc.ok && !c.blank && (c.sc.outcome==="manifest" || c.sc.outcome==="overflow") ? c.sc.x : null;
// AE8: what a Talisman or an Artifact came to, in the data's words: its charges by material, a Degradable batch, the X it
// stores, what a Rupture does to the object, when to try again. "" for a live cast and for anything the data can't say.
function castMadeHtml(ch, st, c){
  if (!c.fi.prep || !c.sc.ok) return "";
  const P = (D.spellcraftRules||{}).prepared || {}, f = c.fi.chosen, sc = c.sc, noun = f.noun || "It";
  const noMaterial = typeof (P.destroyedText||{})[f.id]==="string";
  const mat = noMaterial ? null : (D.enchantmentMaterialCategories||[]).find(m=>m.id===st.material);
  let t = "";
  if (sc.outcome==="fizzle") t = String(P.fizzleText||"").replace("{unit}", f.unit ? f.unit.one : "");
  else if (sc.outcome==="rupture" || sc.outcome==="cascade") t = noMaterial ? P.destroyedText[f.id] : mat ? mat.onRupture : "";
  else if (noMaterial) t = P.artifactText || "";
  else if (!mat) t = "Pick the material to see its charges.";
  else {
    const y = Engine.talismanYield(ch, { material: mat.id, tier: c.line && c.line.tierId, x: sc.x });
    if (y && y.batch){
      const n = y.batch.count, pl = (k, w) => `${k} ${w}${k===1?"":"s"}`;
      t = `${pl(n, noun)}, ${pl(y.charges, "charge")} each: ${y.batch.parts.map((p, i)=>i ? `+${p.amount} for the ${p.from}` : `${p.from} ${p.amount}`).join(", ")}.`;
    } else if (y){
      t = `The ${noun} holds ${y.charges} charge${y.charges===1?"":"s"}: ${y.parts.map((p, i)=>i ? `${p.from} +${p.amount}` : `${p.from} ${p.amount}`).join(", ")}.`
        + (y.keepsX ? ` It releases at ${y.keepsX}x every time.` : "");
    }
  }
  return t ? `<p data-castmade>${esc(t)}</p>` : "";
}
// Decision 343: one tick for each intervention that adds Hits to a cast (Aid). It's the player's own sheet only, and a draft
// keeps it ticked when the reader refuses, so the player sees why instead of a dead control.
function castAidRows(ch, st){
  if (!askPatronOn(ch)) return "";
  const iv = Engine.interventions(ch); if (!iv) return "";
  return iv.list.filter(i=>i.hits>0).map(i=>{
    const on = st.intervention===i.id, left = iv.tol.left;
    return `<label class="check"><input type="checkbox" data-cast="intervention" data-ivid="${esc(i.id)}"${on?" checked":""}> Ask for ${esc(i.name)} (${i.tolCost} TOL): +${i.hits} Hits</label>` +
      (on ? `<p class="sub" data-castaid>TOL ${tolText(left)} → ${tolText(left - i.tolCost)} for ${esc(i.name)}, before the roll.</p>` : "");
  }).join("");
}
function castBodyHtml(ch, st){
  const c = castParts(ch, st), n = c.numbers, sc = c.sc, fi = c.fi, pool = Engine.castingPool(ch, fi.prep ? fi.chosen.id : undefined), g = Engine.grimoire(ch);
  const opt = (v, l, sel) => `<option value="${esc(v)}"${sel?" selected":""}>${esc(l)}</option>`;
  const field = (label, inner) => `<label class="field"><span>${label}</span>${inner}</label>`;
  const num = (k, label) => field(label, `<input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-cast="${k}" value="${esc(st[k])}">`);
  let h = st.kept ? `<p class="hitkept" data-castkept>${esc(copy("hitKept"))} <button class="btn" data-castreset="1">${esc(copy("hitStartOver"))}</button></p>` : "";
  if (st.menu){
    const rows = g.lines.filter(l=>!l.missing && (!l.custom || castLineName(ch, l.index)!=="This spell"));
    h += `<div class="hitrow">${field("Spell", `<select data-cast="pick">${opt("", "Something else", st.pick==null)}${rows.map(l=>opt(String(l.index), castLineName(ch, l.index), st.pick===l.index)).join("")}</select>`)}</div>`;
    if (st.pick==null){
      h += `<div class="hitrow">${num("tn", "TN")}${num("th", "TH")}</div>`;
      // AE6 (Decision 345): Suggest TN and TH opens the builder, closed until pressed. Something else only.
      h += st.build.open ? buildHtml(ch, st.build, { form: fi.prep ? fi.chosen.id : undefined, act: `<button class="btn sm primary" data-castuse="1">Use the suggestion</button>`, close: `<button class="btn sm" data-castbuildclose="1">Close</button>` })
        : `<div class="hitrow"><button class="btn sm" data-castbuild="1">Suggest TN and TH</button></div>`;
    }
  }
  // AE8: the Form, and a prepared form's Extra time and Material. A form you have no rank in says so and stops there.
  if (fi.choice) h += `<div class="hitrow">${field("Form", `<select data-cast="form">${fi.forms.map(f=>opt(f.id, f.live ? `Cast it now (${f.name})` : `${/^[aeiou]/i.test(f.noun) ? "An" : "A"} ${f.noun || f.name} (${f.name})${f.can ? "" : ": no rank yet"}`, f.id===fi.chosen.id)).join("")}</select>`)}</div>`;
  else if (fi.line) h += `<p class="sub" data-castform>${esc(`${fi.chosen.name} only${fi.chosen.minTime ? ` · ${fi.chosen.minTime}` : ""}`)}</p>`;
  if (c.refused) return h + `<p class="hitnote" data-castrefuse>${esc(c.refused)}</p>`;
  if (fi.prep){
    const f = fi.chosen, t = n && n.time, free = t ? t.freeCounted : 0, most = Math.max(0, f.cap - free), unit = f.unit || {}, P = (D.spellcraftRules||{}).prepared || {};
    const sel = Math.min(Number(st.extra)||0, most), noMaterial = typeof (P.destroyedText||{})[f.id]==="string";
    h += `<div class="hitrow">${field("Extra time", `<select data-cast="extra">${Array.from({ length: most+1 }, (_, i)=>opt(String(i), i===0 ? "None" : `${i} extra ${i===1 ? unit.one : unit.many}`, i===sel)).join("")}</select>`)}`
      + (noMaterial ? "" : field("Material", `<select data-cast="material">${opt("", "Not yet picked", !st.material)}${(D.enchantmentMaterialCategories||[]).map(m=>opt(m.id, m.name, st.material===m.id)).join("")}</select>`)) + `</div>`;
    const free1 = n && n.sources.find(x=>x.kind==="freeTime");
    const said = [f.minTime ? `Minimum ${f.minTime}.` : "",
      free1 ? `${free1.from}'s free ${unit.one} counts toward your ${f.name} rank's −${f.cap}.` : "",
      f.cap>0 && sel>=most ? `Your ${f.name} rank caps it at −${f.cap}.` : ""].filter(Boolean);
    if (said.length) h += `<p class="sub" data-castextra>${esc(said.join(" "))}</p>`;
  }
  if (n && (c.tnNow!=null || c.need!=null)) h += `<p class="cast-roll" data-castroll>${esc([pool ? (pool.rolls>0 ? `Roll ${pool.rolls}d10` : "No dice left") : "", `TN ${c.tnNow==null?"—":c.tnNow}`, `need ${c.need==null?"—":c.need}`].filter(Boolean).join(" · "))}</p>`;
  const lines = spellNumbersLines(n, castSourceName(st), st.pick==null || (c.line && c.line.custom) ? "yours" : "book");
  if (lines.length) h += `<p class="spell-nums sub" data-castnums>${lines.map(esc).join("<br>")}</p>`;
  const asks = castAidRows(ch, st);
  if (!fi.prep) h += `<div class="hitrow">${field("Charged", `<select data-cast="charged">${Array.from({ length: (((D.spellcraftRules||{}).charging||{}).maxTurns||0)+1 }, (_, i)=>opt(String(i), i===0 ? "Not charged" : `${i} turn${i===1?"":"s"}`, String(i)===String(st.charged))).join("")}</select>`)}
    ${field("Target", `<select data-cast="soul">${opt("", "Not into anyone", !st.soul)}${opt("willingConscious", "Willing and conscious", st.soul==="willingConscious")}${SOUL_ROWS.map(r=>opt(r[0], castSoulWords(r[0]), st.soul===r[0])).join("")}</select>`)}</div>`;
  if (!(n && c.need===0)) h += asks;
  // A TH of 0 simply works: nothing to roll, nothing to write (Decision 340).
  if (n && c.need===0) return h + `<p class="hitresult" data-castnoroll>No roll: it simply works.</p>` + castDoesHtml(ch, st, c, 0);
  h += `<div class="hitrow">${num("hits", "Hits")}${num("duds", "Duds")}${num("tens", "10s")}</div>`;
  // The outcome, once Hits and Duds hold numbers.
  if (!sc.ok && sc.spend) h += `<p class="hitnote" data-castnote>${esc(sc.why)}</p>`;
  else if (!c.blank && sc.ok){
    const tol = sc.tol, worked = sc.outcome==="overflow" || sc.outcome==="manifest";
    let out;
    if (sc.outcome==="cascade") out = `<b>Rupture ${sc.degree}</b>: TOL ${tolText(tol.before)} → ${tolText(tol.after)}. <b>A Cascade follows.</b>`;
    else if (sc.outcome==="rupture") out = `<b>Rupture ${sc.degree}</b>: TOL ${tol ? `${tolText(tol.before)} → ${tolText(tol.after)}` : "spent"}.`;
    else if (sc.outcome==="fizzle") out = `Net ${sc.net} against TH ${c.need}: <b>Fizzle</b>. Nothing happens, and nothing is owed.`;
    else if (sc.outcome==="overflow") out = `Net ${sc.net} against TH ${c.need}: <b>Overflow, ${sc.x}x</b>`;
    else out = `Net ${sc.net} against TH ${c.need}: <b>Manifest${sc.x ? `, ${sc.x}x` : ""}</b>${sc.x ? ` from the 10${sc.tens===1?"":"s"}` : ""}`;
    h += `<div class="hitresult" data-castout="${sc.outcome}" aria-live="polite"><p>${out}</p>${castMadeHtml(ch, st, c)}`;
    if (sc.note) h += `<p class="hitnote" data-castnote>${esc(sc.note)}</p>`;
    h += castDoesHtml(ch, st, c, castWorkedX(c));
    const d = c.dry, f = st.pick!=null ? Engine.formalizing(ch, st.pick) : null;
    if (f && f.goal!=null && d){
      const nm = castLineName(ch, st.pick);
      h += `<p data-castcount>${d.countNote ? esc(d.countNote) : d.count.casts===f.casts ? `${esc(nm)}: stays at ${f.casts} of ${f.goal}` : `${esc(nm)}: ${d.count.casts} of ${f.goal} after this`}</p>`;
    }
    h += `</div>`;
    if (worked && c.line && c.line.hold && !fi.prep){
      const k = c.line.hold;
      if (k.state==="free") h += `<label class="check"><input type="checkbox" data-cast="hold"${k.ok && c.holdOn ? " checked" : ""}${k.ok ? "" : " disabled"}> Hold it</label>${k.ok ? "" : `<span class="why" data-holdwhy>${esc(k.why)}</span>`}`;
      else h += `<p class="sub" data-holdwhy>${esc(k.state==="held" ? "You're holding it already." : k.why)}</p>`;
    }
  } else if (!c.blank && !sc.ok) h += `<p class="hitnote" data-castnote>${esc(sc.why)}</p>`;
  return h;
}
function castFootHtml(ch, st){
  const c = castParts(ch, st), cs = Engine.casting(ch);
  if (cs && c.numbers && c.need===0 && !c.refused) return `<button class="btn" data-castcancel="1">Cancel</button><button class="btn primary" data-castapply="1">Done</button>`;
  const pending = !cs ? "This sheet keeps no Grimoire to cast from." : !cs.can ? cs.why : c.refused ? c.refused
    : c.numbers && c.need==null ? "Give it a TH to cast it."
    : c.sc.spend ? c.sc.why
    : c.blank ? "Type the Hits and Duds you rolled." : c.sc.ok ? "" : c.sc.why;
  const done = !pending && c.dry && !c.dry.changed, say = pending && pending!==c.refused;   // a refusal is said once, in the body
  return `${say?`<span class="modal-note hitwhy" data-castwhyfoot>${esc(pending)}</span>`:""}
    <button class="btn" data-castcancel="1">Cancel</button>
    <button class="btn primary" data-castapply="1"${pending?" disabled":""}>${done?"Done":"Apply"}</button>`;
}
// Where focus goes when a cast closes: the thing that opened it if it's still live, else the nearest thing that is. A cast
// that leaves the caster Exhausted disables its own Cast button, so the first choice can be gone (Decision 340).
function castLiveSel(st){
  const l = st.pick!=null ? Engine.grimoire(S.ch).lines[st.pick] : null;
  // From the panel, a Cast that's gone (Exhausted) leaves focus on its section's heading.
  const inPanel = typeof st.returnTo==="string" && st.returnTo.startsWith("#vdrawer");
  const c = [st.returnTo, inPanel ? '#vdrawer [data-encsec="magic"] h3' : "", inPanel ? '#vdrawer [data-encsec="chrome"] h3' : "", st.pick!=null && !(l && l.custom) ? `[data-castopen="${st.pick}"]:not(:disabled)` : "",
    st.pick!=null && l && l.custom ? `[data-castopen="${st.pick}"]:not(:disabled)` : "",
    st.pick!=null && l && l.custom ? `[data-spelledit="${st.pick}"]` : "", st.pick!=null && !(l && l.custom) ? `[data-spellcard="${st.pick}"]` : "",
    `[data-vpop="tol"]`, `[data-vpop="chrome"]`, `[data-castopen]:not(:disabled)`].filter(Boolean);
  return c.find(x=>document.querySelector(x)) || "";
}
function openCast(o){
  const ch = S.ch; if (!ch) return;
  const cs = Engine.casting(ch); if (!cs) return;
  const ln = o.pick!=null && Engine.grimoire(ch).lines[o.pick];
  if (!cs.can && !(ln && ln.noRoll)) return;
  const reuse = S.cast && S.cast.owner===ch && S.cast.kept && S.cast.menu===!!o.menu && (o.menu || S.cast.pick===o.pick);
  if (!reuse) S.cast = freshCast(ch, o);
  else if (o.returnTo) S.cast.returnTo = o.returnTo;   // reopened from somewhere else: focus goes back there
  const st = S.cast;
  openModal({ title: castTitle(ch, st), html: castBodyHtml(ch, st), foot: castFootHtml(ch, st),
    returnTo: st.returnTo || `[data-castopen="${st.pick}"]`,
    onClose: ()=>{ S.castCardOpen = null; if (S.cast && !castDirty(ch, S.cast)) S.cast = null; else if (S.cast) S.cast.kept = true; },
    bind: bindSpellCast });
}
function bindSpellCast(body, foot){
  const ch = S.ch;
  const redraw = key => {
    if (!S.cast) return;
    body.innerHTML = castBodyHtml(ch, S.cast); foot.innerHTML = castFootHtml(ch, S.cast);
    const title = document.getElementById("modal-title"); if (title) title.textContent = castTitle(ch, S.cast);
    bindSpellCast(body, foot);
    const again = key && body.querySelector(`[${key}]`);
    if (again){ again.focus(); try{ again.setSelectionRange(again.value.length, again.value.length); }catch(e){} }
  };
  body.querySelectorAll("[data-cast]").forEach(el=>{
    const k = el.dataset.cast, numeric = el.getAttribute("inputmode")==="numeric";
    el[numeric ? "oninput" : "onchange"] = ()=>{
      if (!S.cast) return;
      if (numeric) el.value = el.value.replace(/[^0-9]/g, "");
      if (k==="hold") S.cast.hold = el.checked;
      else if (k==="intervention") S.cast.intervention = el.checked ? el.dataset.ivid : "";
      else if (k==="pick"){ S.cast.pick = el.value==="" ? null : Number(el.value); S.cast.hold = null; S.cast.form = ""; S.cast.extra = "0"; S.cast.material = ""; }
      else if (k==="form"){ S.cast.form = el.value; S.cast.extra = "0"; castLive(ch, S.cast); }
      else { S.cast[k] = el.value; if (k==="tn" || k==="th") S.cast.typed = true; }   // AE6: typing over TN or TH stops the builder writing
      redraw(`data-cast="${k}"`);
    };
  });
  // AE6 (Decision 345): the builder in Something else. Opening writes nothing; picks write while it is live.
  body.querySelectorAll("[data-castbuild]").forEach(b=>b.onclick=()=>{ if (!S.cast) return; S.cast.build.open = true; redraw("data-bldglyph"); });
  body.querySelectorAll("[data-castbuildclose]").forEach(b=>b.onclick=()=>{ if (!S.cast) return; S.cast.build.open = false; redraw("data-castbuild"); });
  body.querySelectorAll("[data-castuse]").forEach(b=>b.onclick=()=>{ if (!S.cast) return; S.cast.typed = false; castWrite(ch, S.cast); redraw("data-castuse"); });
  const box = body.querySelector("[data-build]");
  if (box && S.cast) bindBuild(box, S.cast.build, key=>{ if (!S.cast) return; castLive(ch, S.cast); redraw(key); });
  body.querySelectorAll("[data-castreset]").forEach(b=>b.onclick=()=>{ const o = S.cast; S.cast = freshCast(ch, o); redraw('data-cast="hits"'); });
  foot.querySelectorAll("[data-castcancel]").forEach(b=>b.onclick=()=>{ S.cast = null; closeModal(); });
  foot.querySelectorAll("[data-castapply]").forEach(b=>b.onclick=()=>{
    const st = S.cast; if (!st) return;
    const c = castParts(ch, st);
    // Decision 398: every cast ends in a message. Nothing to write means no log line (Decision 340), only the words.
    if (c.numbers && c.need===0){                       // No roll: it simply works
      const made = castMade(c.fi), label = `${st.pick!=null ? castLineName(ch, st.pick) : "Something else"}${made && made.noun ? ` ${made.noun}` : ""}: Manifest`;
      S.cast = null; closeModal(); notice(castToast(c, label, 0)); return;
    }
    if (c.blank || !c.sc.ok || !c.dry) return;          // the footer already says why
    const label = castLabel(ch, st, c), toast = castToast(c, label, castWorkedX(c)), cascade = c.dry.outcome==="cascade", pick = st.pick;
    if (!c.dry.changed){ S.cast = null; closeModal(); notice(toast); return; }      // Done: nothing moves, so no log line
    S.cast = null; S.castCardOpen = pick;
    commit("cast", label, ()=>{ Engine.applyCast(ch, c.ref, c.ctx, c.roll, { hold: c.holdOn }); }, { toast });
    if (!cascade){ if (modalState) modalState.returnTo = castLiveSel(st) || modalState.returnTo; closeModal(); return; }
    // A Cascade keeps the dialog open on Decision 115's instruction, with the degree in it.
    const back = castLiveSel(st);
    if (modalState) modalState.returnTo = back || modalState.returnTo;
    const title = document.getElementById("modal-title"); if (title) title.textContent = "Cascade";
    body.innerHTML = `<p class="hitnote">${esc(c.dry.name)}: Rupture ${c.dry.degree}. TOL is ${esc(tolText(Engine.tolLeft(ch).left))} now.</p>${cascadePanelHtml(ch, c.dry.degree)}`;
    foot.innerHTML = `<button class="btn primary" data-modalclose>Done</button>`;
    foot.querySelectorAll("[data-modalclose]").forEach(b=>b.onclick=closeModal);
    body.querySelectorAll("[data-abpickopen]").forEach(b=>b.onclick=()=>{ S.castCardOpen = null; openAberrationPicker("cascade", back); });
    const rec = body.querySelector("[data-abpickopen]"); if (rec) rec.focus();
  });
}

// ── The vitals' own controls (W2/W3) ─────────────────────────────────
// Damage's stepper, Take a hit, Conditions, SAN, LUCK and Çredits, bound to
// whatever root draws them: Trackers, or a vitals popover. One binder, so a
// popover's Hurt 5 is Trackers' Hurt 5 — the same commit(), the same audit
// label, the same undo — never a second code path.
// O1: a closed SAN panel hands focus back to the button that opened it.
function focusSanButton(kind){ const b=document.querySelector(attrSel("data-actopen", kind)); if (b) b.focus(); }
const focusStart = () => takeFocus(document.querySelector("#hdrstrip [data-encstart]")) || takeFocus(document.querySelector("#vdrawer [data-encstart]"));
// Decision 373: what a fight cost, read back from the log when it's asked. One dialog, opened by End and by the log's row.
function wrapUpHtml(ch, entry){
  const s = Engine.encounterSummary(ch, entry.seq), many = (n, w) => `${n} ${w}${n===1 ? "" : "s"}`;
  const named = rows => rows.map(x=>x.n>1 ? `${x.name} ×${x.n}` : x.name).join(", ");
  const lines = [
    s.damage ? `Damage taken ${s.damage}` : "",
    s.massive ? `Massive damage: ${many(s.massive, "Health Level")}` : "",
    s.san ? `Sanity lost ${s.san}` : "", s.luck ? `LUCK spent ${s.luck}` : "", s.sfr ? `SFR spent ${s.sfr}` : "",
    s.exhaustion ? `Exhaustion gained ${s.exhaustion}` : "",
    s.gained.length ? `Picked up: ${named(s.gained)}` : "", s.shed.length ? `Shook off: ${named(s.shed)}` : "",
    s.uses.length ? `Used: ${named(s.uses)}` : "", s.running.length ? `Still running: ${s.running.join(", ")}` : ""
  ].filter(Boolean);
  const body = !s.ok ? `<p>The start of this fight isn't in the log any more, so there's nothing to add up.</p>`
    : lines.length ? lines.map(l=>`<p data-wrapline>${esc(l)}</p>`).join("") : `<p>It cost you nothing you can count.</p>`;
  return { title:`The fight · ${many(s.rounds, "round")}`, html:`<div data-wrapup-seq="${esc(entry.seq)}"><p class="wrap-label" data-wraplabel>${esc(entry.label)}</p>${body}</div>` };
}
function openWrapUp(ch, seq, opts){
  const entry = (ch.audit||[]).slice().reverse().find(e=>e && e.seq===seq && Engine.closedEncounter(e));
  if (!entry) return;
  const w = wrapUpHtml(ch, entry), o = opts || {};
  openModal({ title:w.title, html:w.html, foot:`<button type="button" class="btn" data-modalclose>Close</button>`,
    onClose:o.onClose, returnTo:o.returnTo, bind:(body, foot)=>foot.querySelector("[data-modalclose]").focus() });
  if (document.getElementById("undotoast")) undoToastEl();    // the toast rides inside the dialog, so Undo is in reach
}
// Undo from inside the wrap-up takes back End: the dialog closes with it, on the panel's head, or Round n below 1280px.
function closeStaleWrapUp(){
  const d = document.querySelector("#modal[open] [data-wrapup-seq]");
  if (!d || !S.ch) return;
  if ((S.ch.audit||[]).some(e=>e && String(e.seq)===d.dataset.wrapupSeq && Engine.closedEncounter(e))) return;
  closeModal();
  (vitalsShown() && panelFocus("[data-enchead]")) || takeFocus(document.querySelector("#hdrstrip [data-encround]"));
}
// Decision 361: an encounter is open on this sheet, with its switch on. The one test every panel path asks.
const encounterHere = () => featureOn("encounter") && S.screen==="sheet" && !!S.ch && Engine.encounterState(S.ch).open;
// Decision 362: a press opens in the panel when it's made there, or from a popover while an encounter is open.
const opensInPanel = from => !!from && (!!from.closest("#vdrawer") || (!!from.closest(".pop-body") && encounterHere()));
// The panel scrolls under its sticky head, and a form opens far from the button that asked for it: what's focused there is brought
// into view (jsdom has no scrollIntoView). The margin that clears the head is the stylesheet's.
const showInPanel = el => { if (el && el.closest("#vdrawer") && el.scrollIntoView) el.scrollIntoView({ block:"nearest" }); };
const panelFocus = sel => { const el=document.querySelector("#vdrawer "+sel), took=takeFocus(el, true); if (took) showInPanel(el); return took; };
const focusActHead = () => panelFocus("[data-actpanel] h3");
// The panel leaves its buttons live under an open form, so asking for the form that's open keeps what's ticked and typed in it.
const actOpenInPanel = (kind, extra) => !!S.act && S.act.where==="panel" && S.act.owner===S.ch && S.act.kind===kind
  && Object.keys(extra||{}).every(k=>S.act[k]===extra[k]);
function openActInPanel(kind, extra){
  closePopover(false); S.hit=null;
  if (!actOpenInPanel(kind, extra)) S.act=Object.assign(newActForm(kind), { owner:S.ch, where:"panel" }, extra);
  renderMain(); openEncounterPanel(); focusActHead();
}
// Cancel in the panel goes back to what opened it, or to its section if that's gone.
function focusPanelOpener(kind){
  if (kind==="sysfail") return panelFocus("[data-sysfailopen]") || panelFocus('[data-encsec="chrome"] h3');
  return panelFocus(`[data-actopen="${kind}"]`) || panelFocus("[data-enchead]");
}
// The same for a form on the page (PT44): the button that opened it, or the tab's first heading if it's gone.
function focusPageOpener(kind){
  const at="#main "+(kind==="sysfail" ? "[data-sysfailopen]" : attrSel("data-actopen", kind));
  return takeFocus(document.querySelector(at)) || toastLanding();
}
// The root a pressed control sits in: a popover's body, the encounter panel or the page. Asked before a commit redraws it away.
const homeOf = el => el && el.closest(".pop-body") ? popEl() : el && el.closest("#vdrawer") ? document.getElementById("vdrawer") : document.getElementById("main");
function bindVitalControls(root){
  const ch=S.ch; if (!ch) return;
  const num = el => el && el.value!=="" ? Number(el.value) : null;
  // Decision 343: Ask your patron opens the interventions; Used clears a waiting one. Neither is ever drawn for a seat.
  root.querySelectorAll("[data-askpatron]").forEach(b=>b.onclick=()=>{
    const pop = !!b.closest(".pop-body"), card = pop && popState ? popState.key : "tol";    // the card whose popover it was opened from (Decision 353)
    if (pop) closePopover(false);
    openAskPatron({ returnTo: pop ? `[data-vpop="${card}"]` : b.closest("#vdrawer") ? "#vdrawer [data-askpatron]" : "[data-askpatron]" });
  });
  root.querySelectorAll("[data-ivused]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.ivused, dry = Engine.useIntervention(clone(ch), id);
    if (!dry.ok){ notice(dry.why); return; }
    const where = b.dataset.ivwhere, home = homeOf(b);
    commit("tracker", `${dry.name} used`, ()=>{ Engine.useIntervention(ch, id); });
    const next = where==="trackers" ? home.querySelector("[data-toltrk]") : home.querySelector("h1.step-title");
    if (next) takeFocus(next, true);
  });
  // Damage. Withering is the part of `damage` that can't regenerate, so it
  // can never be more than the damage itself — a hand edit down trims it.
  // Decision 224: Let go, from Main, the Grimoire, the Pain popover or the Trackers tab. Focus goes to
  // the next Let go on the page, else the Hold that came back, else the vitals' heading.
  root.querySelectorAll("[data-letgo]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.letgo, inGrimoire = !!b.closest("details.spell"), home = homeOf(b), r = Engine.releaseSpell(clone(ch), id);
    if (!r.ok){ notice(r.why); return; }
    commit("grimoire", `Let go of ${r.name}`, ()=>{ Engine.releaseSpell(ch, id); });
    const next = inGrimoire ? document.querySelector(attrSel("data-hold", id))
      : home.querySelector("[data-letgo]") || document.querySelector("[data-letgo]") || document.querySelector("[data-actapply]") || document.querySelector("#main h1, .step-title");
    if (next){ if (!next.matches("button")) next.tabIndex = -1; next.focus(); }
  });
  const setDamage = v => { ch.trackers.damage=v;
    ch.trackers.witheringDamage=Math.min(v, Math.max(0, Number(ch.trackers.witheringDamage)||0)); };
  root.querySelectorAll("[data-dmg]").forEach(b=>b.onclick=()=>{
    if (b.disabled) return;           // a greyed button (W42's Hurt 1 at zero) does nothing
    const d=Number(b.dataset.dmg), keep=document.activeElement===b && b.closest(".vital-verbs");
    // A Heal step is the engine's (Decision 220): healing counts from 0 HP. Hurt is a raw correction.
    commit("damage", `${d>0?"Hurt":"Heal"} ${Math.abs(d)}`, ()=>{ if (d<0) Engine.healStep(ch, -d); else setDamage(Math.max(0,(ch.trackers.damage||0)+d)); });
    // W42: the re-render replaced Main's button, so focus comes back to its
    // twin and Enter can tap again. Once Heal 1 greys out it goes to the
    // Health card, never to Hurt 1: a held Enter on Heal must not start hurting.
    if (keep){ const again=[`.vital-verbs [data-dmg="${d}"]`, `#main [data-vpop="hp"]`].map(s=>document.querySelector(s)).find(x=>x && !x.disabled);
      if (again) again.focus(); }
  });
  const ds=root.querySelector("[data-dmgset]");
  if (ds) ds.onchange=()=>{ const v=Math.max(0,Number(ds.value)||0); commit("damage", `Set damage → ${v}`, ()=>{ setDamage(v); }, { typed:true }); };
  root.querySelectorAll("[data-dmgheal]").forEach(b=>b.onclick=()=>commit("damage","Heal all",()=>{ setDamage(0); }));
  root.querySelectorAll("[data-hitopen]").forEach(b=>b.onclick=()=>openHitModal(b.closest("#vdrawer") ? "#vdrawer [data-hitopen]" : undefined));

  // Conditions (Decision 95) — the engine owns the no-duplicates rule; the
  // body-part picker only shows for a Condition that needs one.
  const condLabel = e => { const d=Engine.conditionById(e&&e.id), l=Engine.locationById(e&&e.location);
    return (d?d.name:String(e&&e.id))+(l?` (${l.name})`:""); };
  // W14: a palette chip adds in one click (the undo toast makes that safe);
  // a body-part Condition asks where first, through the same Add.
  // Decision 386: adding from the picker closes it, and focus goes back to its button, which the new chip has moved.
  const addCond = (id, location, from) => {
    const r=Engine.addCondition(clone(ch), {id, location});     // validate without mutating
    if (!r.ok){ notice(r.why); return; }
    S.condPick=null; S.condQ="";
    const scope = from.closest("#vpop") && popState && popState.key==="condadd" ? popState.scope : null;
    commit("condition", `Condition: ${condLabel({id, location})}`, ()=>{ Engine.addCondition(ch, {id, location}); });
    if (scope){ closePopover(false); const t=popTrigger("condadd", scope); if (takeFocus(t)) showInPanel(t); }
  };
  root.querySelectorAll("[data-condpalette]").forEach(d=>d.ontoggle=()=>{
    S.condPalette=d.open;
    if (!d.open && (S.condPick || S.condQ)){ S.condPick=null; S.condQ=""; renderMain(); }
  });
  // The filter hides chips; it redraws nothing.
  root.querySelectorAll("[data-condq]").forEach(q=>{
    const list=q.parentElement;
    q.oninput=()=>{
      S.condQ=q.value;
      let any=false;
      list.querySelectorAll("[data-condquick]").forEach(b=>{ const c=Engine.conditionById(b.dataset.condquick), m=!!c && condMatches(c, q.value); b.hidden=!m; any=any||m; });
      const none=list.querySelector("[data-condnone]"); if (none) none.hidden=any;
      if (q.closest("#vpop")) placePopover();
    };
    q.onkeydown=e=>{
      if (e.key!=="Enter") return;
      e.preventDefault();
      const left=[...list.querySelectorAll("[data-condquick]")].filter(b=>!b.hidden && !b.disabled);
      if (left.length===1) left[0].click();
    };
  });
  root.querySelectorAll("[data-condquick]").forEach(b=>b.onclick=()=>{
    const def=Engine.conditionById(b.dataset.condquick); if (!def) return;
    if (def.location){
      const home=homeOf(b); S.condPick=def.id; renderMain();
      const sel=home && home.querySelector("[data-condadd-loc]");
      if (sel && takeFocus(sel) && sel.scrollIntoView) sel.scrollIntoView({ block:"nearest" });
      return;
    }
    addCond(def.id, undefined, b);
  });
  root.querySelectorAll("[data-condpickcancel]").forEach(b=>b.onclick=()=>{
    const home=homeOf(b), id=S.condPick; S.condPick=null; S.condQ=""; renderMain();
    const chip=home && home.querySelector(attrSel("data-condquick", id));
    if (chip && takeFocus(chip) && chip.scrollIntoView) chip.scrollIntoView({ block:"nearest" });
  });
  root.querySelectorAll("[data-condadd]").forEach(b=>b.onclick=()=>{
    const location=(b.parentNode.querySelector("[data-condadd-loc]")||{}).value;
    if (!location){ notice("Pick the body part."); return; }
    addCond(b.dataset.condadd, location, b);
  });
  root.querySelectorAll("[data-condinfo]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.condinfo); S.condInfo = S.condInfo===i ? null : i; S.condOf = { ch, entry:ch.trackers.conditions[i] }; renderMain();
  });
  root.querySelectorAll("[data-condrm]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.condrm), e=ch.trackers.conditions[i];
    S.condInfo=null;                                   // indexes shift once one goes
    // The host is found before commit(): a popover's body is replaced by it (Decision 283).
    const host = homeOf(b);
    commit("condition", `Cleared: ${condLabel(e)}`, ()=>{ Engine.removeCondition(ch, i); });
    // The ✕ pressed is gone with its chip: keyboard focus goes to the next chip, or to the palette when none is left.
    const next = host && (host.querySelector("[data-condinfo]") || host.querySelector('[data-condpalette] > summary, [data-vpop="condadd"]'));
    if (next) next.focus();
  });
  root.querySelectorAll("[data-whatnow]").forEach(b=>b.onclick=()=>deathPrompt(ch));
  root.querySelectorAll("[data-condmarks]").forEach(b=>b.onclick=()=>{
    const [i,n]=b.dataset.condmarks.split("|").map(Number), e=ch.trackers.conditions[i];
    const d=Engine.conditionById(e&&e.id);
    commit("condition", `${d&&d.counter?d.counter.label:"Marks"} → ${n}`, ()=>{ Engine.setConditionMarks(ch, i, n); });
  });
  // Decision 367: a Condition's rounds, typed on its opened chip. A refused value says why and shows what's stored again.
  root.querySelectorAll("[data-condrounds]").forEach(inp=>inp.onchange=()=>{
    const i=Number(inp.dataset.condrounds), e=ch.trackers.conditions[i];
    if (!e) return;
    const v=inp.value==="" && !(inp.validity && inp.validity.badInput) ? null : inp.validity && inp.validity.badInput ? "x" : inp.value;
    const dry=Engine.setConditionRounds(clone(ch), i, v);
    if (!dry.ok){ const home=homeOf(inp); notice(dry.why); renderMain(); const back=home && home.querySelector(`[data-condrounds="${i}"]`); if (back) takeFocus(back); return; }
    commit("condition", `${condLabel(e)}: ${dry.rounds==null ? "no count" : `${roundsText(dry.rounds)} left`}`, ()=>{ Engine.setConditionRounds(ch, i, v); }, { typed:true });
  });
  // Decisions 369 and 370: Use, Mark and Put one back, from the panel and from Main. Focus: the button that was pressed, or its
  // neighbour when it's gone or greyed.
  const useFocus = (home, key, first) => {
    const names = first==="back" ? ["data-useback", "data-useit"] : ["data-useit", "data-useback"];
    for (const n of names){
      const el = home && home.querySelector(`${attrSel(n, key)}:not(:disabled)`);
      if (el && takeFocus(el)){ showInPanel(el); return; }
    }
  };
  root.querySelectorAll("[data-useit]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.useit, home=homeOf(b), row=Engine.limitedUses(ch).find(r=>r.key===key);
    const dry=Engine.useLimited(clone(ch), key);
    if (!dry.ok || !row){ notice(dry.why); return; }
    commit("tracker", useLabel(row, dry), ()=>{ Engine.useLimited(ch, key); });
    useFocus(home, key);
  });
  root.querySelectorAll("[data-useback]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.useback, home=homeOf(b), row=Engine.limitedUses(ch).find(r=>r.key===key);
    const dry=Engine.putBackUse(clone(ch), key);
    if (!dry.ok || !row){ notice(dry.why); return; }
    commit("tracker", putBackLabel(row, dry), ()=>{ Engine.putBackUse(ch, key); });
    useFocus(home, key, "back");
  });
  root.querySelectorAll("[data-usepass]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.usepass, row=Engine.passFor(ch, "sanBreak");
    if (!row || row.key!==key){ notice("None left."); renderMain(); return; }
    S.act=null;
    commit("san", `SAN Breaker Check: ${row.name}`, ()=>{ Engine.useLimited(ch, key); });
    focusSanButton("sanbreak");
  });
  root.querySelectorAll("[data-timerroll]").forEach(inp=>inp.oninput=()=>{ const m=timerRolls.get(ch) || {}; m[inp.dataset.timerroll]=inp.value; timerRolls.set(ch, m); });
  root.querySelectorAll("[data-timerstart]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.timerstart, home=homeOf(b), roll=(timerRolls.get(ch)||{})[id];
    const dry=Engine.startTimer(clone(ch), id, { rounds:roll });
    if (!dry.ok){ notice(dry.why); const box=home && home.querySelector(attrSel("data-timerroll", id)); if (box) takeFocus(box); return; }
    const m=timerRolls.get(ch); if (m) delete m[id];
    commit("tracker", `Started ${dry.name}: ${roundsText(dry.rounds)}${dry.healed ? `, +${dry.healed} HP` : ""}`, ()=>{ Engine.startTimer(ch, id, { rounds:roll }); });
    // The new row's End, in view.
    const rows = home ? home.querySelectorAll(`${attrSel("data-timerkey", `effect:${id}`)} [data-timerend]`) : [], end = rows[rows.length-1];
    if (end && takeFocus(end)) showInPanel(end);
  });
  root.querySelectorAll("[data-timerend]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.timerend), home=homeOf(b), t=Engine.timers(ch)[i], at=[...home.querySelectorAll("[data-timerend]")].indexOf(b);
    const dry=Engine.endTimer(clone(ch), i);
    if (!dry.ok){ notice(dry.why); return; }
    const id=t.key.slice("effect:".length);
    commit("tracker", `Ended ${dry.name}${dry.healed ? `, +${dry.healed} HP` : ""}`, ()=>{ Engine.endTimer(ch, i); });
    // Its Start, else the next End, else the section's heading (on Main, Add a Condition).
    const ends = home.querySelectorAll("[data-timerend]");
    const next = home.querySelector(`${attrSel("data-timerstart", id)}:not(:disabled)`) || home.querySelector(`${attrSel("data-useit", id)}:not(:disabled)`) || ends[at] || ends[at-1]
      || home.querySelector('[data-encsec="conditions"] h3') || home.querySelector('[data-condpalette] > summary, [data-vpop="condadd"]');
    if (next && takeFocus(next, next.tagName==="H3")) showInPanel(next);
  });
  root.querySelectorAll("[data-condnote]").forEach(inp=>inp.onchange=()=>{
    const i=Number(inp.dataset.condnote), e=ch.trackers.conditions[i];
    if (!e) return;
    commit("condition", `Note on ${condLabel(e)}`, ()=>{ if (inp.value) e.note=inp.value; else delete e.note; }, { typed:true });
  });

  // SAN
  root.querySelectorAll("[data-san]").forEach(b=>b.onclick=()=>{
    const d=Number(b.dataset.san);
    if (b.disabled) return;
    commit("san", d<0 ? `Regain ${-d} Sanity` : `Lose ${d} Sanity`, ()=>{ Engine.sanLoss(ch, d); });
  });
  const ss=root.querySelector("[data-sanset]");
  if (ss) ss.onchange=()=>{ const v=Math.max(0,Number(ss.value)||0), to=Engine.setSanLost(clone(ch), v).to; commit("san", `Set SAN loss → ${to}`, ()=>{ Engine.setSanLost(ch, v); }, { typed:true }); };

  // LUCK
  root.querySelectorAll("[data-luckspend]").forEach(b=>b.onclick=()=>{
    const cost=Number(b.dataset.luckspend);
    if (Engine.luckState(ch).current>=cost) commit("luck", `LUCK spent −${cost}`, ()=>{ ch.trackers.luck.spent+=cost; });
  });
  root.querySelectorAll("[data-luckregain]").forEach(b=>b.onclick=()=>{
    if ((ch.trackers.luck.spent||0)>0) commit("luck","LUCK regained +1",()=>{ ch.trackers.luck.spent=Math.max(0,ch.trackers.luck.spent-1); });
  });

  // Çredits
  root.querySelectorAll("[data-cr]").forEach(b=>b.onclick=()=>{
    const amt=num(root.querySelector("[data-cramt]"));
    const note=(root.querySelector("[data-crnote]")||{}).value||"";
    if (amt==null || !amt) return;
    const by=Math.abs(amt)*Number(b.dataset.cr);
    commit("credits", `Çredits ${signed(by)}${note?` (${note})`:""}`, ()=>{ Engine.addCredits(ch, by, note); });
  });

  // Generic archetype trackers (SFR / panel trackers): the Trackers row's and Main's SFR popover's, one commit.
  // J4 (Decision 315): a press spends the amount in its field beside − and + (1 until one is typed). A field that
  // doesn't hold a whole amount moves nothing and shows the last amount again.
  root.querySelectorAll("[data-trk]").forEach(b=>b.onclick=()=>{
    const [pid,d]=b.dataset.trk.split("|"), sign=Number(d)<0 ? -1 : 1;
    const f=b.parentElement && b.parentElement.querySelector(attrSel("data-trkamt", pid));
    const amt = f ? amountOf(f.value) : 1;
    if (amt==null){ paintTrkAmount(f, trkAmount(pid)); return; }
    // The log and Undo name what came off (a clamp at a max or at zero moves less than typed). Nothing moved: no entry.
    const moved = trkMoved(ch, pid, sign*amt);
    if (!moved){ paintTrkAmount(f, amt); return; }
    setTrkAmount(pid, 1);
    // A change that trails the press (Enter fires one, after this handler) reads the field: it must read 1, not the spent amount.
    if (f) f.value = "1";
    commit("tracker", `${trackerTitle(ch, pid)} ${signed(sign*moved)}`, ()=>{ Engine.adjustPanelTracker(ch, pid, sign*amt); });
  });
  // The amount field: a change keeps a whole amount (anything else goes back to the last one). Enter spends it (the +);
  // Escape puts it back to 1 and stops there, so the popover stays open.
  root.querySelectorAll("[data-trkamt]").forEach(f=>{
    const pid=f.dataset.trkamt;
    // A change to text that isn't an amount keeps the text: reverting it on blur would turn a tap on + (which blurs
    // the field first) into a spend of the last amount. The press refuses it and shows the last amount instead.
    // A field that a press has just replaced still gets its change (Enter fires one after the press): it's out of the page, so it's ignored.
    f.onchange=()=>{ if (!f.isConnected) return; const v=amountOf(f.value); if (v!=null){ setTrkAmount(pid, v); paintTrkAmount(f, v); } };
    // While typing, the names follow the amount; nothing is stored or spent until a change, a press or Enter.
    f.oninput=()=>{ const v=amountOf(f.value); if (v!=null) paintTrkNames(f, v); };
    f.onkeydown=e=>{
      if (e.key==="Enter"){ e.preventDefault(); const p=f.parentElement.querySelector(attrSel("data-trk", `${pid}|1`)); if (p) p.click(); }
      else if (e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); setTrkAmount(pid, 1); paintTrkAmount(f, 1); }
    };
  });

  // Decision 346: TOL's own control, on its own attributes (nothing above reads them). Gain Exhaustion and Rest are each one
  // commit through the engine's one writer, and the log says what moved: "Gained 2 Exhaustion", "Rested 2 hours". Rest is
  // disabled at full TOL, so a refusal here is only a stale page. Focus stays on the button pressed, or on Gain if Rest just went full.
  const tolPress = (b, gain) => {
    const pid = gain ? b.dataset.tolgain : b.dataset.tolrest, f = b.parentElement && b.parentElement.querySelector(attrSel("data-tolamt", pid));
    const amt = f ? amountOf(f.value) : 1;
    if (amt==null){ paintTolAmount(f, trkAmount(pid)); return; }
    const hours = amt * Engine.restRate(ch), dry = gain ? Engine.gainExhaustion(clone(ch), amt) : Engine.restHours(clone(ch), hours);
    if (!dry.ok){ notice(dry.why); paintTolAmount(f, amt); return; }
    setTrkAmount(pid, 1);
    if (f) f.value = "1";
    const home = homeOf(b);
    commit("tracker", gain ? `Gained ${dry.moved} Exhaustion` : `Rested ${hoursText(dry.hours)}${dry.ems ? `, EMS +${dry.ems}` : ""}${dry.auxOff ? ", off Aux" : ""}`, ()=>{ if (gain) Engine.gainExhaustion(ch, amt); else Engine.restHours(ch, hours); });
    const next = home && (home.querySelector(attrSel(gain ? "data-tolgain" : "data-tolrest", pid)));
    if (next) takeFocus(next.disabled ? home.querySelector(attrSel("data-tolgain", pid)) : next);
  };
  root.querySelectorAll("[data-tolgain]").forEach(b=>b.onclick=()=>tolPress(b, true));
  root.querySelectorAll("[data-tolrest]").forEach(b=>b.onclick=()=>tolPress(b, false));
  root.querySelectorAll("[data-tolamt]").forEach(f=>{
    const pid=f.dataset.tolamt;
    f.onchange=()=>{ if (!f.isConnected) return; const v=amountOf(f.value); if (v!=null){ setTrkAmount(pid, v); paintTolAmount(f, v); } };
    f.oninput=()=>{ const v=amountOf(f.value); if (v!=null) paintTolNames(f, v); };
    f.onkeydown=e=>{
      if (e.key==="Enter"){ e.preventDefault(); const g=f.parentElement.querySelector(attrSel("data-tolgain", pid)); if (g) g.click(); }
      else if (e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); setTrkAmount(pid, 1); paintTolAmount(f, 1); }
    };
  });

  // Decision 266: Start and Stop, on a power's card and in the SFR popover: one commit, so one undo takes back the SFR too.
  // A Start past the Rate of Use still runs and says so; a refusal is the engine's words. Focus goes to the other half of the pair.
  root.querySelectorAll("[data-runtoggle]").forEach(b=>b.onclick=()=>{
    const at=b.dataset.runtoggle.lastIndexOf("|"), id=b.dataset.runtoggle.slice(0, at), start=b.dataset.runtoggle.slice(at+1)==="start";
    const home = homeOf(b);
    const count = { count:featureOn("encounter") };
    const dry = start ? Engine.startPower(clone(ch), id, count) : Engine.stopPower(clone(ch), id);
    if (!dry.ok){ notice(dry.why); return; }
    const label = start ? `Started ${dry.name}: ${dry.sfr} SFR` + (dry.overCap ? `, more than your RoU of ${dry.overCap.rou}.` : "") : `Stopped ${dry.name}`;
    commit("tracker", label, ()=>{ if (start) Engine.startPower(ch, id, count); else Engine.stopPower(ch, id); });
    const next = home && home.querySelector(attrSel("data-runtoggle", `${id}|${start ? "stop" : "start"}`));
    if (next) takeFocus(next);
  });

  // Decision 349: a part switched on or off, or a per-use part used, from the Chrome popover. Each is one commit, so one Undo
  // takes a mistaken click back. A refusal is the engine's words. Focus stays on the same part's button, which now says the other word.
  root.querySelectorAll("[data-chromesw]").forEach(b=>b.onclick=()=>{
    const at=b.dataset.chromesw.lastIndexOf("|"), rid=b.dataset.chromesw.slice(0, at), on=b.dataset.chromesw.slice(at+1)==="on";
    const dry=Engine.chromeSwitch(clone(ch), rid, on);
    if (!dry.ok){ notice(dry.why); return; }
    const home=homeOf(b);
    commit("chrome", `${dry.name} ${on ? "on" : "off"}`, ()=>{ Engine.chromeSwitch(ch, rid, on); });
    const next=home.querySelector(attrSel("data-chromesw", `${rid}|${on ? "off" : "on"}`));
    if (next) takeFocus(next);
  });
  root.querySelectorAll("[data-chromeuse]").forEach(b=>b.onclick=()=>{
    const rid=b.dataset.chromeuse, dry=Engine.chromeUse(clone(ch), rid);
    if (!dry.ok){ notice(dry.why); return; }
    const home=homeOf(b);
    commit("chrome", `${dry.name} used`, ()=>{ Engine.chromeUse(ch, rid); });
    const next=home.querySelector(attrSel("data-chromeuse", rid));
    if (next) takeFocus(next);
  });

  // Decisions 352 and 353: the System Failure panel, opened from Chrome's popover or by a pulse at 0 EMS; Hit by an EM pulse and EMS +1 are
  // one commit each. A pulse with no EMS left writes nothing: it opens the panel with the pulse's shielding. Cleared early takes a DeSync off.
  const openSysFail = (pulse, from) => {
    if (opensInPanel(from)){ openActInPanel("sysfail", { pulse:!!pulse }); return; }
    closePopover(false); S.hit=null; S.act=Object.assign(newActForm("sysfail"), { owner:S.ch, pulse:!!pulse });
    S.section=normSection("trackers"); scrollPageTop(); update();
    takeFocus(document.querySelector('#main [data-sfhead]'));
  };
  root.querySelectorAll("[data-sysfailopen]").forEach(b=>b.onclick=()=>openSysFail(false, b));
  root.querySelectorAll("[data-empulse]").forEach(b=>b.onclick=()=>{
    const dry=Engine.emPulse(clone(ch));
    if (!dry.ok){ notice(dry.why); return; }
    if (dry.failure){ openSysFail(true, b); return; }
    const was=Engine.chromeRun(ch).nci.emsLeft, home=homeOf(b);
    commit("chrome", `EM pulse: EMS ${was} → ${dry.emsLeft}`, ()=>{ Engine.emPulse(ch); });
    takeFocus(home.querySelector("[data-empulse]"));
  });
  root.querySelectorAll("[data-emsplus]").forEach(b=>b.onclick=()=>{
    const dry=Engine.emsRestore(clone(ch), 1);
    if (!dry.ok){ notice(dry.why); return; }
    const home=homeOf(b);
    commit("chrome", "EMS +1", ()=>{ Engine.emsRestore(ch, 1); });
    takeFocus(home.querySelector("[data-emsplus]:not(:disabled)") || home.querySelector("[data-empulse]"));
  });
  root.querySelectorAll("[data-clearearly]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.clearearly), dry=Engine.clearTimer(clone(ch), i);
    if (!dry.ok){ notice(dry.why); return; }
    const home=homeOf(b);
    commit("chrome", `${dry.name} cleared early`, ()=>{ Engine.clearTimer(ch, i); });
    const next=home.querySelector('[data-popreset],[data-actopen="reset"]') || home.querySelector("[data-chromesw],[data-chromeuse]");
    if (takeFocus(next)) showInPanel(next);
  });

  // Decision 268: Vitality Surge. The picker only redraws the button's words; the press is one commit (damage and SFR together).
  root.querySelectorAll("[data-surgehl]").forEach(sel=>sel.onchange=()=>{
    const b=sel.closest("[data-surge]").querySelector("[data-surgego]");
    b.textContent=surgeLabel({ sfrPerHl:Number(b.dataset.surgeper) }, Number(sel.value));
  });
  root.querySelectorAll("[data-surgego]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.surgego, row=b.closest("[data-surge]"), sel=row.querySelector("[data-surgehl]"), n=sel?Number(sel.value):1;
    const home = homeOf(b);
    const dry = Engine.surgePower(clone(ch), id, n);
    if (!dry.ok){ notice(dry.why); return; }
    commit("damage", `${dry.name}: +${dry.hp} HP, ${dry.sfr} SFR` + (dry.overCap ? `, more than your RoU of ${dry.overCap.rou}.` : ""), ()=>{ Engine.surgePower(ch, id, n); });
    const next = home && home.querySelector(attrSel("data-surgego", id));
    if (next) takeFocus(next.disabled && home.querySelector(attrSel("data-surgehl", id)) ? home.querySelector(attrSel("data-surgehl", id)) : next);
  });

  // CRANK rep (Decision 169): the amount is the data's, never typed.
  root.querySelectorAll("[data-crk]").forEach(b=>b.onclick=()=>{
    const amt=Number(b.dataset.crk), note=(root.querySelector("[data-crknote]")||{}).value||"";
    commit("crank", `CRANK rep ${signed(amt)}${note?` (${note})`:""}`, ()=>{ Engine.addCrankRep(ch, amt, note); });
  });

}

// Decision 361: in an encounter, Main's Chrome, TOL and SFR cards and the strip's TOL and SFR pills open the panel at their section.
const sectionFor = key => key==="sfr" ? "sfr" : key==="chrome" || Engine.chromeRun(S.ch).show ? "chrome" : "magic";
// One that opens the panel stops saying it opens a dialog.
function bindVital(b, scope, card=false){
  const key=b.dataset.vpop;
  if ((card || scope==="#hdrstrip") && ["chrome","tol","sfr"].includes(key) && encounterHere()){
    b.removeAttribute("aria-haspopup"); b.removeAttribute("aria-expanded");
    b.onclick=()=>openEncounterPanel(sectionFor(key));
  } else b.onclick=()=>openVitalPopover(key, scope);
}

// W2/W3: a vital's popover, from its pill or its card on Main. The body is
// Trackers' own controls, bound by the same binder; Take a hit closes the
// popover and opens the hit modal, whose focus comes back to the vital.
function openVitalPopover(key, scope="#main"){
  openPopover({ key, scope, render: ()=>S.ch ? vitalPopover(S.ch, key) : null,
    onClose: ()=>{ S.condPick=null; S.condQ=""; },
    toTitle: key==="condadd" && lastPointer==="touch",
    bind: body=>{
    bindVitalControls(body);
    body.querySelectorAll("[data-pophit]").forEach(b=>b.onclick=()=>{
      closePopover(true); openHitModal(`${scope} [data-vpop="${key}"]`);
    });
    body.querySelectorAll("[data-skims]").forEach(b=>b.onclick=()=>{
      closePopover(false); openSkims(`${scope} [data-vpop="${key}"]`);
    });
    body.querySelectorAll("[data-popcast]").forEach(b=>b.onclick=()=>{
      closePopover(false); openCast({ pick:null, menu:true, returnTo:`${scope} [data-vpop="${key}"]` });
    });
    // Decision 225: a new round starts from Main, the same Turn Reset panel and the same one writer.
    body.querySelectorAll("[data-popreset]").forEach(b=>b.onclick=()=>{
      if (encounterHere()){ openActInPanel("reset"); return; }
      closePopover(false); S.hit=null; S.act=Object.assign(newActForm("reset"), { owner: S.ch });
      S.section=normSection("trackers"); scrollPageTop(); update();
    });
    body.querySelectorAll("[data-popgo]").forEach(b=>b.onclick=()=>{
      closePopover(false); S.section=normSection(b.dataset.popgo); scrollPageTop(); update();
    });
  } });
}

// ── Sheet event wiring ─────────────────────────────────────────────
// The binders that only read (Decision 256): another tab, a jump, a skill's or a derivation's
// description, the sideways rows. bindSheet binds them with the sheet's own tab change; the
// read-only sheet binds them with its own, and binds no writer.
function bindSheetReaders(main, goTab){
  bindScrollRows(main);
  bindSkillFind(main);   // the Skills tab's filter (Q5): a reader, so the GM's read-only copy filters too
  // A button that goes to another tab, the way the header's tabs do.
  main.querySelectorAll("[data-gotab]").forEach(b=>b.onclick=()=>goTab(b.dataset.gotab));
  main.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>jumpTo(b.dataset.jump));
  // The Notes tab's view (Decision 324): Group by, a tag, and which note is open. Nothing is written; the GM's read-only seat runs these too.
  const notesChar = () => S.screen==="table" ? readOnlyChar : S.ch;
  const reshowNotes = focusAttr => {
    const c = notesChar(), logs = c ? shLogSessions(c) : [];
    const shown = new Set(Engine.noteGroups(c && c.noteCards, logs, shNotesView()).flatMap(g=>g.notes.map(n=>n.id)));
    if (S.snOpen && !shown.has(S.snOpen)){ S.snOpen=null; S.snEdit=null; }
    update();
    const el = $("main").querySelector(focusAttr); if (el) takeFocus(el);
  };
  main.querySelectorAll("[data-ngroup]").forEach(b=>b.onclick=()=>{ S.snBy=b.dataset.ngroup; reshowNotes(attrSel("data-ngroup", S.snBy)); });
  main.querySelectorAll("[data-ntag]").forEach(b=>b.onclick=()=>{
    const tag=b.dataset.ntag, same=S.snTag && S.snTag.toLowerCase()===tag.toLowerCase();
    S.snTag = same ? null : tag; reshowNotes(attrSel("data-ntag", tag));
  });
  main.querySelectorAll("[data-nopen]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.nopen; S.snOpen = S.snOpen===id ? null : id; S.snEdit=null; S.snNew=null; S.snHold=null; update();
    const el=$("main").querySelector(attrSel("data-nopen", id)); if (el) takeFocus(el);
  });
  // The natural group's rules (Decision 290): on a phone they sit behind the heading, a tap away; wider screens show them always.
  main.querySelectorAll("[data-natmore]").forEach(b=>b.onclick=()=>{
    const el=main.querySelector("#"+b.getAttribute("aria-controls")), open=!(el && el.classList.contains("open"));
    if (el) el.classList.toggle("open", open);
    b.setAttribute("aria-expanded", open?"true":"false");
  });
  // Main's untrained combat skills (Decision 284): flip the hidden rows and the label in place, no re-render.
  main.querySelectorAll("[data-untrainedfold]").forEach(b=>b.onclick=()=>{
    const open=!S.combatUntrained; S.combatUntrained=open;
    const rows=main.querySelector("#"+b.getAttribute("aria-controls"));
    if (rows){ rows.hidden=!open; const head=rows.closest("table").querySelector("thead[data-untrainedhead]"); if (head) head.hidden=!open; }
    b.setAttribute("aria-expanded", open?"true":"false");
    b.textContent = open ? "Hide untrained" : `Show ${rows ? rows.querySelectorAll("tr.skill-line").length : ""} untrained`;
    // Show lands on what appeared; Hide keeps the button, and takes it back if the hidden rows held focus.
    if (open){ const first = rows && rows.querySelector("td[data-skillname]"); if (first) takeFocus(first); }
    else takeFocus(b);
  });
  // Skill description toggles (no full re-render — flip the hidden detail row)
  main.querySelectorAll("[data-skilldesc]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.skilldesc; S.openSkills=S.openSkills||new Set();
    const open=!S.openSkills.has(id);
    if (open) S.openSkills.add(id); else S.openSkills.delete(id);
    const row=main.querySelector('[data-descrow="'+id+'"]');
    if (row) row.hidden=!open;
    b.setAttribute("aria-expanded", open?"true":"false");
  });
  // Derived (TOL/WILL) derivation toggles — flip the hidden line, no re-render
  main.querySelectorAll("[data-derivdesc]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.derivdesc; S.openDerived=S.openDerived||new Set();
    const open=!S.openDerived.has(id);
    if (open) S.openDerived.add(id); else S.openDerived.delete(id);
    const row=main.querySelector('[data-derivrow="'+id+'"]');
    if (row) row.hidden=!open;
    b.setAttribute("aria-expanded", open?"true":"false");
  });
}
// Decision 362: one binder for each family of controls, taking the root they're drawn in (the page or the encounter panel), so a
// press does the same thing wherever it is and focus comes back there.
// A loadout row's name, for the audit: the weapons' binder and bindSheet's own rows.
const loName = (kind, i) => kind==="weapons" ? ((Engine.weaponLine(S.ch,i)||{}).name||"weapon")
                          : kind==="gear" ? ((Engine.gearLine(S.ch,i)||{}).name||"Unnamed gear")
                                             : ((Engine.armorState(S.ch).pieces.find(p=>p.index===i)||{}).name||"armor");
function bindWeaponControls(root){
  const ch=S.ch; if (!ch) return;
  // PT29: Throw takes one off a counted row, +1 puts one back.
  for (const [attr, n] of [["throw", 1], ["restock", -1]]) root.querySelectorAll(`[data-${attr}]`).forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset[attr]), pre=Engine.throwWeapon(clone(ch), i, n);
    if (!pre.ok){ notice(pre.why); return; }
    const name=pre.name||"weapon";
    commit("loadout", n>0 ? `Threw ${name} (${pre.left} left)` : `${name} +1 (${pre.left})`, ()=>{ Engine.throwWeapon(ch, i, n); });
  });
  root.querySelectorAll("[data-fire]").forEach(b=>b.onclick=()=>{
    const [i,mode]=b.dataset.fire.split("|"), idx=Number(i);
    const pre=Engine.fireWeapon(clone(ch), idx, mode);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `${pre.name||"Weapon"}: ${pre.mode||"fired"} −${pre.spent} (${pre.left}/${pre.max} left)`, ()=>{ Engine.fireWeapon(ch, idx, mode); });
  });
  root.querySelectorAll("[data-reload]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.reload), pre=Engine.reloadWeapon(clone(ch), i);
    const name=pre.name||loName("weapons", i)||"weapon";
    // With nothing on the sheet that fits, the player can still reload, and
    // the audit says it came from nowhere (W30).
    if (pre.noAmmo){ askFirst({ title:"Nothing to reload from", text:`${pre.why} Reload anyway?`, yes:"Reload anyway", danger:false,
      then:()=>commit("loadout", `Reloaded ${name} anyway, no ${pre.ammo.join(" or ")} on the sheet${keptAudit(Engine.reloadWeapon(clone(ch), i, { anyway:true }).kept)}`, ()=>{ Engine.reloadWeapon(ch, i, { anyway:true }); }) }); return; }
    if (pre.choose){ reloadChooser(ch, i, name, pre); return; }
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", reloadAudit(name, pre), ()=>{ Engine.reloadWeapon(ch, i); });
  });
}
function bindActControls(root){
  const ch=S.ch; if (!ch) return;
  const where = root.id==="vdrawer" ? "panel" : undefined;   // the act panel draws where it was opened
  // Turn Reset, Rest, Focused Healing, After the fight (Decision 100): one
  // form in S.act, one commit() on Apply, the same as a hit.
  root.querySelectorAll("[data-actopen]").forEach(b=>b.onclick=()=>{ S.hit=null; if (where && actOpenInPanel(b.dataset.actopen)){ focusActHead(); return; } S.act=Object.assign(newActForm(b.dataset.actopen), { owner: ch, where }); renderMain(); if (where) focusActHead(); });
  root.querySelectorAll("[data-actcancel]").forEach(b=>b.onclick=()=>{ const was=S.act&&S.act.kind, inPanel=!!(S.act&&S.act.where==="panel"); S.act=null; renderMain(); if (inPanel) focusPanelOpener(was); else focusPageOpener(was); });
  // Decision 359: Start is one commit; End (Decision 360) is the act panel's Apply below.
  root.querySelectorAll("[data-encstart]").forEach(b=>b.onclick=startEncounter);
  root.querySelectorAll("[data-encresetfirst]").forEach(b=>b.onclick=()=>{ S.act=Object.assign(newActForm("reset"), { owner: ch, where }); renderMain(); if (where) focusActHead(); });
  const actStore = el => {
    const st=S.act; if (!st) return;
    const k=el.dataset.act, v=el.type==="checkbox" ? el.checked : el.value;
    if (k.startsWith("src:")) st.sources[k.slice(4)]=v;
    else if (k.startsWith("clear:")) st.clear[k.slice(6)]=v;
    else if (k.startsWith("stop:")) st.stop[k.slice(5)]=v;
    else if (k.startsWith("keep:")) st.keep[k.slice(5)]=!v;      // End encounter's box is Switch off: unticked keeps it
    else if (k.startsWith("took:")) st.took[k.slice(5)]=v;
    else if (k.startsWith("doses:")) st.doses[k.slice(6)]=v;
    else {
      st[k]=v;
      if (st.kind==="rest" && (k==="days" || k==="speed")) st.hp="";     // re-propose BOD × days
      if (st.kind==="nanomed" && k==="dose") st.hp="";                   // re-propose BOD / dose
      if (k==="shCheck") st.shRoll="";
      if (st.kind==="sanrest" && (k==="days" || k==="vr")) st.san="";     // re-propose 5 a day
    }
  };
  // A typed number reaches the form as it's typed: Apply greys or lights, and a number it proposes (Days → HP) follows, so the
  // press straight after works on what's shown. The rest redraws once that press has landed.
  const actLive = el => {
    const panel=el.closest("[data-actpanel]"); if (!panel || !S.act) return;
    const next=document.createElement("template"); next.innerHTML=actPanelHtml(ch);
    panel.querySelectorAll("[data-act]").forEach(f=>{
      const now = f!==el && isTextField(f) && next.content.querySelector(attrSel("data-act", f.dataset.act));
      if (now) f.value=now.value;
    });
    const go=panel.querySelector("[data-actapply]"), to=next.content.querySelector("[data-actapply]");
    if (go && to) go.disabled=to.disabled;
  };
  root.querySelectorAll("[data-act]").forEach(el=>{
    const typed=isTextField(el);
    if (typed) el.oninput=()=>{ actStore(el); actLive(el); };
    el.onchange=()=>{ actStore(el); if (typed) afterPress(renderMain); else renderMain(); };
  });
  root.querySelectorAll("[data-actapply]").forEach(b=>b.onclick=()=>{
    const st=S.act; if (!st) return;
    const inPanel=st.where==="panel";
    const input=actInput(ch, st), plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
    if (st.kind==="reset"){
      const r=Engine.resolveReset(ch, input);
      if (!r.ok){ notice(r.why); return; }
      if (r.prompts.atZero && !st.atZero){ notice("Mark the check at zero as passed or failed first."); return; }
      // Decision 370: asked again at Apply, so a form left open can't spend one that's gone.
      const free = r.prompts.atZero && st.atZero===FREE_PASS ? freeRow(ch) : null;
      if (r.prompts.atZero && st.atZero===FREE_PASS && !free){ st.atZero=""; notice("No lives left. Mark the check at zero as passed or failed."); renderMain(); return; }
      if (r.prompts.dyingCheck && !st.dyingCheck){ notice("Mark the Dying check as passed or failed first."); return; }
      if (r.prompts.chromeCheck && !st.chromeCheck){ notice("Mark the BOD check as passed or failed first."); return; }
      const sfDue = !!(r.chrome.check && r.chrome.check.sysFail && st.chromeCheck==="fail");
      if (sfDue && !(input.sysFail && Engine.systemFailure(clone(ch), input.sysFail, { noDamage:true }).ok)){ notice("Finish the System Failure check first."); return; }
      const ckBits = [], ck = r.chrome.check;
      if (free) ckBits.push(`${free.name}: ${free.left - 1} left`);
      if (ck && st.chromeCheck){
        ckBits.push(`BOD check ${st.chromeCheck==="pass" ? "passed" : "failed"} (TH ${ck.th})`);
        if (st.chromeCheck==="fail" && !ck.onAux) ckBits.push("on Aux");
        if (sfDue){ const row = input.sysFail.held ? null : D.cyberwareRules.systemFailure.rows.find(x=>x.id===input.sysFail.row); ckBits.push(`System Failure: ${row ? row.name : "held"}`); }
      }
      const ended = r.timers.filter(x=>x.ends);
      onceForEffects(ended, x=>`${x.name} ${x.run ? "stopped" : "ended"}`).forEach(x=>ckBits.push(x));
      const marks = r.marks + (r.prompts.dyingCheck && st.dyingCheck==="fail" ? 1 : 0);
      const roundBit = r.round && featureOn("encounter") ? `Round ${r.round.closes} ended` : "";
      const keptNames = r.running.filter(x=>x.payable && !st.stop[x.id]).map(x=>x.name).join(", "), stoppedBy = r.running.filter(x=>!x.payable || st.stop[x.id]).map(x=>x.name).join(", ");
      const bits=[roundBit, r.total?`${r.total} damage`:"", ...r.heals.filter(x=>x.hp>0).map(x=>`${x.name} +${x.hp} HP`), ...r.ends.map(x=>`${x.name} ended (${x.by})`), marks?plural(marks,"Death Mark"):"", r.prompts.dyingCheck&&st.dyingCheck==="pass"?"held on":"", r.turnSpend.length?"round's SFR cleared":"", keptNames?`${keptNames} kept running`:"", stoppedBy?`${stoppedBy} stopped`:"", Engine.chromeBillText(r.chrome), ...ckBits].filter(Boolean);
      S.act=null;
      const answer = atZeroAnswer(ch, st.atZero);
      commit("damage", `Turn Reset: ${bits.join(", ")||"nothing ticked"}`, ()=>{ Engine.applyReset(ch, input, { atZero:answer, dyingCheck:st.dyingCheck, chromeCheck:st.chromeCheck, stop:input.stop }); if (free) Engine.useLimited(ch, free.key); });
      if (inPanel) panelFocus('[data-actopen="reset"]');
      // One message: the round, and what ended with it.
      if (encounterHere()) announce(`Round ${Engine.encounterState(ch).round}${ended.length ? `. ${andList(onceForEffects(ended, x=>x.name))} ended.` : ""}`);
    } else if (st.kind==="rest" || st.kind==="focused" || st.kind==="nanomed"){
      const r=Engine.heal(clone(ch), input);
      if (!r.ok){ notice(r.why); return; }
      const bits=[r.healed?`+${r.healed} HP`:"", r.restored?`${plural(r.restored,"Massive level")} restored`:"",
        ...r.cleared.map(e=>{ const d=Engine.conditionById(e.id), l=Engine.locationById(e.location); return `cleared ${d?d.name:e.id}${l?` (${l.name})`:""}`; }),
        r.byRound && r.byRound.total ? `heals ${r.byRound.total} HP over ${roundsText(r.byRound.rounds)}` : ""].filter(Boolean);
      // A dose doubles one day of a longer rest (0460), so its factor says so: "Speed Heal doubled one day".
      const dosed = (input.factors||[]).filter(f=>f.days && input.days>1), everyDay = (input.factors||[]).filter(f=>!dosed.includes(f));
      const restBits = [everyDay.map(f=>`×${f.x} ${f.name}`).join(", "), ...dosed.map(f=>`${f.name} doubled one day`)].filter(Boolean);
      const label = st.kind==="rest" ? `Rested ${plural(input.days,"day")}${restBits.length?" ("+restBits.join("; ")+")":""}`
                  : st.kind==="nanomed" ? "Nanomed Kit" : "Focused Healing";
      // W17: the kit or the dose comes out of your gear in the same action.
      const gearId = st.kind==="nanomed" ? ((D.recoveryRules||{}).nanomed||{}).gear : st.kind==="rest" && st.speed ? "speed-heal" : null;
      const carried = gearId && st.fromGear!==false && Engine.carriedGear(ch, gearId);
      S.act=null;
      commit("damage", `${label}: ${bits.join(", ")}${carried?", one from your gear":""}`, ()=>{
        Engine.heal(ch, input);
        if (carried) Engine.useGear(ch, carried.index, 1);
      });
      // In the panel the kit's button is what opened it; with the last kit used, the section's heading.
      if (inPanel && st.kind==="nanomed") panelFocus('[data-actopen="nanomed"]') || panelFocus('[data-encsec="actions"] h3');
    } else if (st.kind==="sanbreak"){
      const sev=((D.sanityRules||{}).severities||[]).find(x=>x.id===st.sev), bi=sanBreakInput(st);
      const r=Engine.sanBreak(clone(ch), bi);
      if (!r.ok || !sev){ notice(r.why || "Choose how bad it was."); return; }
      S.act=null;
      commit("san", sanBreakWords(ch, r, sev), ()=>{ Engine.sanBreak(ch, bi); });
      focusSanButton("sanbreak");
    } else if (st.kind==="sysfail"){
      // Decision 352: Held writes nothing but says so; a Break lands its row. One commit, so one Undo; focus goes back to Main's Chrome card.
      const pick=sysFailPick(st), dry=pick ? Engine.systemFailure(clone(ch), pick) : { ok:false, why:"Mark Held, or the row it broke on." };
      if (!dry.ok){ notice(dry.why); return; }
      S.act=null; if (!inPanel) S.section=normSection("main");
      commit("chrome", dry.held ? "System Failure: held" : `System Failure: ${dry.row.name}`, ()=>{ Engine.systemFailure(ch, pick); });
      if (inPanel) focusPanelOpener("sysfail"); else takeFocus(document.querySelector('#main [data-vpop="chrome"]'));
    } else if (st.kind==="sanrest"){
      const { rec, vr, n }=sanRestInput(ch, st);
      if (!(n>0)){ notice(rec.lost>0 ? "Say how many days." : "No SAN is lost."); return; }
      S.act=null;
      commit("san", `Recovered ${plural(rec.days,"day")}${vr ? " (VR therapy)" : ""}: +${n} SAN`, ()=>{ Engine.sanLoss(ch, -n); });
      focusSanButton("sanrest");
    } else if (st.kind==="encend"){
      // Read before the commit: the drawer drops the form the moment the encounter closes.
      const dry=Engine.encounterEnd(clone(ch), input), effects=Engine.endEffects(ch), line=st.line;
      if (!dry.ok){ notice(dry.why); return; }
      S.act=null;
      const n = (ch.audit||[]).length;
      commit("encounter", encounterEndLabel(dry, { line, did:didWords(ch, dry.did, effects) }), ()=>{ Engine.encounterEnd(ch, input); }, { toast:encendHead(dry) });
      // The drawer is the vitals panel again (renderDrawer closed the sheet): Start where it shows now, then what it cost.
      focusStart();
      if ((ch.audit||[]).length>n) openWrapUp(ch, ch.audit[ch.audit.length-1].seq, { onClose:focusStart });
    } else if (st.kind==="wear"){
      const w=Engine.armorState(ch).worn; if (!w) return;
      const r=Engine.armorWear(clone(ch), w.index, input);
      if (!r.ok){ notice(r.why); return; }
      S.act=null;
      commit("loadout", `Armor wear (${r.die}): ${r.name} −${r.lost} Durability${r.selfHeal&&r.selfHeal.healed?`, +${r.selfHeal.healed} ${r.selfHeal.feature}`:""}`,
        ()=>{ Engine.armorWear(ch, w.index, input); });
    }
  });
}
function bindSheet(){
  const main=$("main"), ch=S.ch;
  bindCyberware(main, ch);
  // Vitals flyout (the bar's "Vitals" toggle on non-Main tabs)
  main.querySelectorAll("[data-vitals-toggle]").forEach(b=>b.onclick=()=>{ if (S.vitalsOpen) closeVitals(); else openVitals(); });
  main.querySelectorAll("[data-vitals-pin-main]").forEach(b=>b.onclick=()=>{
    setVitalsPinned(true); takeFocus($("vdrawer").querySelector("[data-vitals-pin]")); });
  bindSheetReaders(main, id=>{ S.section=normSection(id); scrollPageTop(); update(); });
  bindLockedNext(main);
  main.querySelectorAll("[data-vpop]").forEach(b=>bindVital(b, "#main", b.classList.contains("cond")));
  // Character: Expand all / Collapse all opens or closes every Advantage and
  // Disadvantage card in place, and remembers the choice in this browser.
  main.querySelectorAll("[data-traits-all]").forEach(b=>b.onclick=()=>{
    const open = b.getAttribute("aria-pressed")!=="true";
    main.querySelectorAll("details.pick.trait").forEach(d=>{ d.open=open; });
    b.setAttribute("aria-pressed", String(open)); b.textContent = open ? "Collapse all" : "Expand all";
    try{ localStorage.setItem(TRAITS_OPEN_KEY, open?"open":"closed"); }catch(e){}
  });
  main.querySelectorAll("[data-addstyle]").forEach(b=>b.onclick=()=>openAddInPlay(b.dataset.addstyle, b.dataset.addin));
  const num = el => el && el.value!=="" ? Number(el.value) : null;
  const lite = () => { update(false); };   // save + rails, keep focus in inputs

  // ── Activity Log: last-in-first-out undo (NOT itself logged) ──────────
  main.querySelectorAll("[data-undolast]").forEach(b=>b.onclick=()=>{
    const r=Engine.undoLastAction(ch); if(!r.ok){ notice(r.why); return; } update();
    showUndoToast(ch, r.undone, (r.undone && r.undone.label) || "the last change", true);
    takeFocus(main.querySelector("[data-undolast]")) || toastLanding();   // the redraw took the pressed button (PT44)
  });
  main.querySelectorAll("[data-admin-clearlog]").forEach(b=>b.onclick=()=>{
    askFirst({ title:"Clear the activity log?", text:"This removes history only. No character values change, and it can't be undone.",
      yes:"Clear the log", then:()=>{ ch.audit=[]; update(); } });
  });
  // Admin banner controls
  // Decision 312: Admin's way to Manual Adjustments. Admin stays on; focus lands on the target list.
  main.querySelectorAll("[data-admin-adjmax]").forEach(b=>b.onclick=()=>{
    S.section=normSection("trackers"); scrollPageTop(); update();
    const sel=main.querySelector("[data-adjtarget]");
    if (sel){ sel.focus({ preventScroll:true }); if (sel.scrollIntoView) sel.scrollIntoView({ block:"center" }); }
  });
  main.querySelectorAll("[data-admin-open]").forEach(b=>b.onclick=()=>{ S.section="admin"; scrollPageTop(); update(); });
  main.querySelectorAll("[data-admin-exit]").forEach(b=>b.onclick=()=>{ S.admin=false; if(S.section==="admin") S.section="main"; scrollPageTop(); update(); });

  bindVitalControls(main);
  bindActControls(main);
  bindWeaponControls(main);

  // Aberrations on the character (Decision 110); adding one, from a Cascade
  // or by hand, is the picker modal (Decision 115).
  const abName = i => { const a=Engine.aberrationState(ch).active.find(x=>x.index===i); return a ? a.name : "Aberration"; };
  main.querySelectorAll("[data-abpickopen]").forEach(b=>b.onclick=()=>openAberrationPicker(b.dataset.abpickopen));
  main.querySelectorAll("[data-abrm]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.abrm), e=ch.trackers.aberrations[i], nm=abName(i);
    commit("aberration", `${e&&e.permanence==="permanent"?"Removed":"Cleared"}: ${nm}`, ()=>{ Engine.removeAberration(ch, i); });
  });
  main.querySelectorAll("[data-abnote]").forEach(inp=>inp.onchange=()=>{
    const i=Number(inp.dataset.abnote), e=ch.trackers.aberrations[i];
    if (!e) return;
    commit("aberration", `Note on ${abName(i)}`, ()=>{ if (inp.value) e.note=inp.value; else delete e.note; }, { typed:true });
  });
  // Feeding (Decision 201). The kind and the HL typed are the form's, kept in
  // S.feed across a redraw; Feed and A day unfed are one commit each.
  const feedForm = pid => (S.feed && S.feed.panel===pid) ? S.feed
    : (S.feed = { panel:pid, kind:((Engine.feedView(ch, Engine.archPanels(ch).find(x=>x.id===pid)||{}).kinds||[])[0]||{}).id, hl:"" });
  main.querySelectorAll("[data-feedkind]").forEach(b=>b.onclick=()=>{
    const [pid, kind]=b.dataset.feedkind.split("|");
    feedForm(pid).kind=kind; update();
  });
  main.querySelectorAll("[data-feedhl]").forEach(inp=>inp.oninput=()=>{
    const clean=inp.value.replace(/[^0-9]/g,"");
    if (clean!==inp.value) inp.value=clean;
    feedForm(inp.dataset.feedhl).hl=clean;
  });
  main.querySelectorAll("[data-feed]").forEach(b=>b.onclick=()=>{
    const pid=b.dataset.feed, f=feedForm(pid), g=Engine.feedGain(ch, pid, f.kind, f.hl);
    if (!g.ok) return notice(g.why);
    S.feed=null;
    commit("tracker", `Fed: ${g.hl} HL ${g.kind.name.toLowerCase()}, +${g.gain} SFR`, ()=>{ Engine.feed(ch, pid, g.kind.id, g.hl); });
  });
  main.querySelectorAll("[data-unfed]").forEach(b=>b.onclick=()=>{
    const pid=b.dataset.unfed, v=Engine.feedView(ch, Engine.archPanels(ch).find(x=>x.id===pid)||{});
    commit("tracker", `${v.unfed?v.unfed.label:"A day unfed"}: −${v.unfed?Math.min(v.unfed.amount, v.current||0):0} SFR`, ()=>{ Engine.goUnfed(ch, pid); });
  });
  main.querySelectorAll("[data-unrested]").forEach(b=>b.onclick=()=>{
    const pid=b.dataset.unrested, v=Engine.feedView(ch, Engine.archPanels(ch).find(x=>x.id===pid)||{});
    commit("tracker", `${v.unrested?v.unrested.label:"A day without rest"}: −${v.unrested?Math.min(v.unrested.amount, v.current||0):0} SFR`, ()=>{ Engine.goUnrested(ch, pid); });
  });
  main.querySelectorAll("[data-trkmax]").forEach(inp=>inp.onchange=()=>{
    const pid=inp.dataset.trkmax, mx=inp.value===""?null:Math.max(0,Number(inp.value));
    commit("tracker", `${trackerTitle(ch, pid)} max → ${mx==null?"—":mx}`, ()=>{
      const e=ch.trackers.panel[pid]||(ch.trackers.panel[pid]={value:0}); e.max=mx;
    }, { typed:true });
  });

  // Manual adjustments
  main.querySelectorAll("[data-adjadd]").forEach(b=>b.onclick=()=>{
    const target=(main.querySelector("[data-adjtarget]")||{}).value;
    const amt=num(main.querySelector("[data-adjamt]"));
    const note=(main.querySelector("[data-adjnote]")||{}).value||"";
    if (!target || amt==null || !amt) return;
    commit("adjustment", `Adjust ${adjLabel(target)} ${signed(Math.trunc(amt))}${note?` (${note})`:""}`, ()=>{
      ch.trackers.adjustments.push({target, amount:Math.trunc(amt), note, date:new Date().toISOString()});
    });
  });
  main.querySelectorAll("[data-adjdel]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.adjdel), a2=ch.trackers.adjustments[i]||{};
    commit("adjustment", `Remove adjustment ${esc(adjLabel(a2.target||""))}`, ()=>{ ch.trackers.adjustments.splice(i,1); });
  });

  // IP
  main.querySelectorAll("[data-raiseopen]").forEach(b=>b.onclick=()=>openRaisePicker(b.dataset.raiseopen));
  main.querySelectorAll("[data-ipopen]").forEach(b=>b.onclick=()=>openIpBuy(b.dataset.ipopen));
  main.querySelectorAll("[data-trainopen]").forEach(b=>b.onclick=()=>openTrainPicker());
  main.querySelectorAll("[data-ipgrant]").forEach(b=>b.onclick=()=>{
    const amt=num(main.querySelector("[data-ipamt]"));
    const note=(main.querySelector("[data-ipnote]")||{}).value||"";
    const pre=Engine.grantIP(clone(ch), amt, note);   // validate without mutating
    if (!pre.ok){ notice(pre.why); return; }
    commit("ip", `IP grant +${Math.floor(amt)}${note?` (${note})`:""}`, ()=>{ Engine.grantIP(ch, amt, note); });
  });

  // Milestones
  main.querySelectorAll("[data-mp]").forEach(b=>b.onclick=()=>{
    const d=Number(b.dataset.mp);
    const bump = c => { c.progression.milestonePoints=Math.max(0,(c.progression.milestonePoints||0)+d); return Engine.settleTraining(c); };
    const landed = bump(clone(ch));       // a Milestone this reaches lands a training in the same commit (Decision 230)
    commit("milestone", `Manual MP ${signed(d)}${landedLabel(landed)}`, ()=>{ bump(ch); });
  });
  // Decision 317 (I2): Choose opens the owed group and puts focus on its first Take. It is not the Focused Skill picker (Decision 273).
  main.querySelectorAll("[data-mschoose]").forEach(b=>b.onclick=()=>{
    const grp=document.getElementById(b.dataset.mschoose==="major" ? "ms-major" : "ms-minor"); if (!grp) return;
    grp.open=true; jumpTo(grp.id);
    const take=grp.querySelector(b.dataset.mschoose==="major" ? "[data-takemajor]:not(:disabled)" : "[data-takeminor]:not(:disabled)");
    // Nothing to Take yet (a Major whose asks aren't met): focus goes to the group's own heading, so the keyboard carries on from there.
    const to = take || grp.querySelector("summary");
    if (to) to.focus({ preventScroll:true });
  });
  main.querySelectorAll("[data-takeminor]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.takeminor;
    if (Engine.ipRoll(id)){ S.askRoll=id; update(); return; }
    if (Engine.minorChoice(ch, id).ok){ openMinorChoice(id); return; }
    const nm=(D.milestones.minorShared.find(m=>m.id===id)||{name:id}).name;
    commit("milestone", `Take Minor: ${nm}`, ()=>{ const r=Engine.takeMilestone(ch,"minor",id); if(!r.ok) notice(r.why); });
  });
  main.querySelectorAll("[data-improvok]").forEach(b=>b.onclick=()=>{
    const id=S.askRoll, spec=id && Engine.ipRoll(id);
    if (!spec){ S.askRoll=null; update(); return; }
    const dice=num(main.querySelector("[data-improvroll]"));
    if (!(Number.isInteger(dice) && dice>=spec.count)){ notice("Enter the dice you rolled."); return; }
    const nm=(D.milestones.minorShared.find(m=>m.id===id)||{name:id}).name;
    const pre=Engine.takeMilestone(clone(ch),"minor",id);
    if (!pre.ok){ notice(pre.why); S.askRoll=null; update(); return; }
    const total=Engine.ipRollTotal(spec, dice);
    commit("milestone", `Take Minor: ${nm} (+${total} IP)`, ()=>{
      Engine.takeMilestone(ch,"minor",id);
      Engine.grantIP(ch, total, `${nm} milestone (${spec.count}d${spec.sides}+${spec.plus}): rolled ${dice}`);
    });
    S.askRoll=null; update();
  });
  main.querySelectorAll("[data-improvcancel]").forEach(b=>b.onclick=()=>{ S.askRoll=null; update(); });
  main.querySelectorAll("[data-takemajor]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.takemajor;
    const nm=(Engine.majorById(ch, id)||{name:id}).name;
    const asks=!!(Engine.majorById(ch, id)||{}).choice;
    const take=asks ? ()=>{ const v=Engine.majorChoice(ch, id); if (!v.ok) return notice(v.why); if (!v.open) return notice(v.none); openMajorChoice(id); }
      : ()=>commit("milestone", `Take Major: ${nm}`, ()=>{ const r=Engine.takeMilestone(ch,"major",id); if(!r.ok) notice(r.why); });
    if (b.dataset.gm!=="1") return take();
    askFirst({ title:`Take ${nm}?`, text:"This Milestone has prerequisites your table decides (the gold chips). Take it once your GM has signed off.",
      yes:"My GM signed off", danger:false, then:take });
  });
  main.querySelectorAll("[data-mmadd]").forEach(b=>b.onclick=()=>{
    const input={ name:(main.querySelector("[data-mmname]")||{}).value, benefit:(main.querySelector("[data-mmdesc]")||{}).value };
    const pre=Engine.addCustomMajor(clone(ch), input, { admin:!!S.admin });   // validate without mutating
    if (!pre.ok){ notice(pre.why); return; }
    commit("milestone", `Add Major: ${String(input.name).trim()}`, ()=>{ Engine.addCustomMajor(ch, input, { admin:!!S.admin }); });
  });
  main.querySelectorAll("[data-gainspec]").forEach(b=>b.onclick=()=>openGainSpecialization());
  main.querySelectorAll("[data-delminor]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.delminor), t=(ch.progression.milestones.minor[i]||{});
    const nm=(D.milestones.minorShared.find(m=>m.id===t.id)||{name:t.id||""}).name;
    askFirst({ title:"Remove this Minor Milestone?", text:`${nm} comes off the record.`, yes:"Remove it",
      then:()=>commit("milestone", `Remove Minor: ${nm}`, ()=>{ Engine.untakeMilestone(ch,"minor",i); }) });
  });
  main.querySelectorAll("[data-delmajor]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.delmajor), t=(ch.progression.milestones.major[i]||{});
    const nm=(Engine.majorById(ch, t.id)||{name:t.id||""}).name;
    // A Bloodline opened since can still hold the power by its IP: then there's nothing to warn about.
    let pn = typeof t.power==="string" && (Engine.majorById(ch, t.id)||{}).choice ? powerNameOf(ch, t.power) : "";
    if (pn){ const after = clone(ch); Engine.untakeMilestone(after, "major", i); if (Engine.archetypePowers(after).some(p=>p.id===t.power)) pn = ""; }
    const kept = pn ?ch.progression.ip.log.filter(e=>e && e.kind==="spend" && e.targetType==="power" && e.targetId===t.power).reduce((n, e)=>n + (Number(e.amount)||0), 0) : 0;
    const placed = (Engine.majorRows(ch).find(r=>r.id===t.id && !r.follows) || {}).rowName;
    askFirst({ title:"Remove this Major Milestone?", text:`${nm} comes off the record${pn?`, and ${pn} is no longer held${kept?`. Its ${kept} IP stay spent`:""}`:""}${placed?`, and off ${placed} too`:""}.`, yes:"Remove it",
      then:()=>commit("milestone", `Remove Major: ${nm}`, ()=>{ Engine.untakeMilestone(ch,"major",i); }) });
  });

  // Sessions
  // The Session Log counts hours: IP fills as 5 an hour, rounded up, until IP is typed itself (Decision 228).
  const sesHours = main.querySelector("[data-seshours]"), sesIP = main.querySelector("[data-sesip]"), sesGo = main.querySelector("[data-seslog]"), sesWhy = main.querySelector("[data-seswhy]");
  if (sesHours && sesIP && sesGo){
    let typed = false;
    // Decision 356: the Downtime block, while Rejection is due, needs an answer too. The hours rule's line wins while it applies.
    const down = main.querySelector("[data-sesdowntime]"), rej = main.querySelector("[data-sesrej]");
    const downWhy = () => {
      if (!down) return "";
      const pick = down.querySelector('[name="sesdown"]:checked');
      if (!pick) return "Say how Downtime went for your chrome.";
      return pick.value==="rfail" && !down.querySelector("[data-sesrejpart]:checked") ? "Tick the hardware that rejected." : "";
    };
    const settle = () => {
      const typedOk = sesIP.value!=="" || sesHours.value!=="", dw = typedOk ? downWhy() : "";
      sesGo.disabled = !typedOk || !!dw;
      if (sesWhy){ if (dw) sesWhy.textContent = dw; else if (!typedOk) sesWhy.textContent = "Enter the hours played or the IP earned."; sesWhy.hidden = typedOk && !dw; }
    };
    if (down) down.addEventListener("change", ()=>{ const pick = down.querySelector('[name="sesdown"]:checked'); if (rej) rej.hidden = !(pick && pick.value==="rfail"); settle(); });
    sesHours.oninput = () => {
      if (!typed) sesIP.value = sesHours.value==="" ? "" : String(Math.ceil(Math.max(0, Number(sesHours.value)||0) * D.ip.perHour));
      settle();
    };
    sesIP.oninput = () => { typed = sesIP.value!==""; if (!typed && sesHours.value!=="") sesHours.oninput(); settle(); };
  }
  main.querySelectorAll("[data-seslog]").forEach(b=>b.onclick=()=>{
    const title=(main.querySelector("[data-sestitle]")||{}).value||"";
    const entry = {
      date:(main.querySelector("[data-sesdate]")||{}).value,
      title,
      ipEarned:num(main.querySelector("[data-sesip]")) ?? Math.ceil(Math.max(0, num(main.querySelector("[data-seshours]")) || 0) * D.ip.perHour),
      milestonePoint:(main.querySelector("[data-sesmp]")||{checked:true}).checked,
      notes:(main.querySelector("[data-sesnotes]")||{}).value
    };
    const downEl = main.querySelector("[data-sesdowntime]"), pick = downEl && downEl.querySelector('[name="sesdown"]:checked');
    if (pick) entry.downtime = pick.value==="pass" || pick.value==="fail" ? { maintained:pick.value }
      : pick.value==="held" ? { rejection:"held" } : { rejection:"fail", rids:[...downEl.querySelectorAll("[data-sesrejpart]:checked")].map(x=>x.dataset.sesrejpart) };
    // The Milestone Point may be the one a training waits for: logging lands it in the same commit (Decision 230).
    const dry = Engine.logSession(clone(ch), entry), landed = dry.trained, off = stoppedNames(ch, dry.stopped);
    const ended = didWords(ch, dry.did, Engine.endEffects(ch));    // ch is still as it was
    // Decisions 349, 352: it also switches chrome off and counts Integration down, and the log says which.
    const cyNames = rids => andList(cyPartNames(ch, rids)), chromeOff = cyNames(dry.chromeOff), integrated = cyNames(dry.integrated);
    // ch is still as it was: the rows that end are the ones counting now.
    const timers = andList(onceForEffects(Engine.timers(ch).filter(x=>!x.run), x=>x.name)), dt = dry.downtime || {},
      downSaid = dt.maintained ? `Maintenance ${dt.maintained==="pass" ? "passed" : "failed"}` : dt.held ? "BOD check held" : dt.rejected && dt.rejected.length ? `Rejected: ${cyNames(dt.rejected)}` : "";
    const endedEnc = dry.encounter ? `Ended the encounter · ${dry.encounter.rounds} round${dry.encounter.rounds===1 ? "" : "s"}` : "";
    const said = [...ended, off && `${off} stopped`, chromeOff && `${chromeOff} switched off`, integrated && `${integrated} integrated`, timers && `${timers} ended${dry.healed ? `, +${dry.healed} HP` : ""}`, downSaid, usesBackWords(dry)].filter(Boolean);
    commit("session", `${endedEnc ? `${endedEnc}. ` : ""}Log session${title?`: ${title}`:""}${landedLabel(landed)}${said.length?`. ${said.join(". ")}.`:""}`, ()=>{ Engine.logSession(ch, entry); });
    nudgeToNight();   // not to the top: only as far as the night's strip needs (Decision 317)
  });
  // Decisions 372 and 373: Log a session's "End encounter first" opens End's form in the panel; the log's button, that fight's wrap-up.
  main.querySelectorAll("[data-encendfirst]").forEach(b=>b.onclick=()=>openActInPanel("encend"));
  main.querySelectorAll("[data-wrapup]").forEach(b=>b.onclick=()=>openWrapUp(ch, Number(b.dataset.wrapup), { returnTo:`[data-wrapup="${Number(b.dataset.wrapup)}"]` }));
  main.querySelectorAll("[data-sesdel]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.sesdel), s=ch.sessions[i]||{};
    askFirst({ title:"Delete this session?", text:"Its IP and Milestone Point come off the totals. If you've spent that IP, what you have left can go negative.",
      yes:"Delete the session", then:()=>commit("session", `Delete session${s.title?`: ${s.title}`:""}`, ()=>{ Engine.removeSessionEntry(ch, i); }) });
  });

  // Editable tables (weapons / gear / panel tables)
  // Grimoire (Decision 108). Adding, linking, removing and Mastering are each
  // one commit(); notes are keystrokes, like the table cells.
  main.querySelectorAll("[data-spelllink]").forEach(b=>b.onclick=()=>linkSpellRow(ch, Number(b.dataset.spelllink)));
  main.querySelectorAll("[data-castopen]").forEach(b=>b.onclick=()=>{ if (!b.disabled) openCast({ pick:Number(b.dataset.castopen) }); });
  main.querySelectorAll("[data-hold]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.hold, c = Engine.holdSpell(clone(ch), id);
    if (!c.ok){ notice(c.why); return; }
    commit("grimoire", `Grimoire: holding ${c.name}`, ()=>{ Engine.holdSpell(ch, id); });
    const again = document.querySelector(attrSel("data-letgo", id)); if (again) again.focus();
  });
  main.querySelectorAll("[data-spellrm]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.spellrm), line = Engine.grimoire(ch).lines[i];
    const label = line && (line.name || line.spellId || (line.row && Object.values(line.row).find(v=>typeof v==="string" && v))) || "a row";
    const remove = () => commit("grimoire", `Grimoire: removed ${label}`, ()=>{ Engine.removeGrimoireRow(ch, i); });
    // The confirm is computed: the hold on a clone with the row gone, never assumed from the row.
    const gone = clone(ch); Engine.removeGrimoireRow(gone, i);
    const ends = line && line.id && Engine.heldSpells(ch).held.some(x=>x.id===line.id) && !Engine.heldSpells(gone).held.some(x=>x.id===line.id);
    if (ends) askFirst({ title:`Remove ${label}?`, text:`You're holding it. Taking it out of the Grimoire lets it go.`, yes:"Remove it", then:remove });
    else remove();
  });
  main.querySelectorAll("[data-spellown]").forEach(b=>b.onclick=()=>{
    const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"); if (!p) return;
    commit("grimoire", "Grimoire: your own spell", ()=>{ panelRows(ch, p.id).push({ custom:true }); });
    takeFocus(document.querySelector("#main "+attrSel("data-cell", `${p.id}|${panelRows(ch, p.id).length-1}|${(p.columns||[])[0]}`)));
  });
  // AE1 (Decision 338): counting an Improvised own spell toward Known. Each press is one commit(); the engine
  // refuses what doesn't fit, and focus goes back to the button the player was on, or the next one that matters.
  const ownName = i => { const g = Engine.grimoire(ch), l = g.lines[i], c = ((g.panel && g.panel.columns)||[])[0]; return String((l && l.row && c && l.row[c]) || "").trim() || "This spell"; };
  const afterCast = (sel, alt) => { if (!takeFocus(document.querySelector("#main "+sel))) takeFocus(document.querySelector("#main "+alt)); };
  const countBtn = (attr, kind) => b => b.onclick = ()=>{
    const i = Number(b.getAttribute(attr)), dry = Engine.countCast(clone(ch), i, kind);
    if (!dry.ok){ notice(dry.why); return; }
    if (!dry.changed) return;
    const nm = ownName(i), word = kind==="success" ? "success" : "Rupture";
    commit("grimoire", `${nm}: ${word} (${dry.casts} of ${dry.goal})`, ()=>{ Engine.countCast(ch, i, kind); });
    const f = Engine.formalizing(ch, i);
    if (kind==="success") afterCast(f && f.ready ? attrSel("data-spellformal", i) : attrSel("data-spellcast", i), attrSel("data-spellrupture", i));
    else afterCast(f && f.casts>0 ? attrSel("data-spellrupture", i) : attrSel("data-spellcast", i), attrSel("data-spellcast", i));
  };
  main.querySelectorAll("[data-spellcast]").forEach(countBtn("data-spellcast", "success"));
  main.querySelectorAll("[data-spellrupture]").forEach(countBtn("data-spellrupture", "rupture"));
  main.querySelectorAll("[data-spellformal]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.spellformal), nm = ownName(i), dry = Engine.formalizeSpell(clone(ch), i);
    if (!dry.ok){ notice(dry.why); return; }
    commit("grimoire", `${nm} is Known`, ()=>{ Engine.formalizeSpell(ch, i); }, { toast:`${nm} is Known. Settle its Overflow with your GM.` });
    takeFocus(document.querySelector("#main "+attrSel("data-spelledit", i)));
  });
  main.querySelectorAll("[data-spellimprov]").forEach(b=>b.onchange=()=>{
    const i = Number(b.dataset.spellimprov), nm = ownName(i), to = b.checked ? "improvised" : "known";
    commit("grimoire", `${nm}: ${b.checked ? "Improvised" : "Known"}`, ()=>{ Engine.setOwnStage(ch, i, to); });
    takeFocus(document.querySelector("#main "+attrSel("data-spellimprov", i)));
  });
  main.querySelectorAll("[data-spellimprov-add]").forEach(b=>b.onclick=()=>{
    const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"); if (!p) return;
    commit("grimoire", "Grimoire: an improvised spell", ()=>{ panelRows(ch, p.id).push({ custom:true, stage:"improvised", casts:0 }); });
    takeFocus(document.querySelector("#main "+attrSel("data-cell", `${p.id}|${panelRows(ch, p.id).length-1}|${(p.columns||[])[0]}`)));
  });
  // E3: Edit and Done change only what's drawn. Nothing is saved or logged.
  const spellFirst = (p, i) => "#main "+attrSel("data-cell", `${p.id}|${i}|${(p.columns||[])[0]}`);
  main.querySelectorAll("[data-spelledit]").forEach(b=>b.onclick=()=>{
    const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"), i = Number(b.dataset.spelledit), e = p && panelRows(ch, p.id)[i];
    if (!e || typeof e!=="object") return;
    if (!S.loOpen) S.loOpen = new WeakSet();
    S.loOpen.add(e); renderMain();
    takeFocus(document.querySelector(spellFirst(p, i)));
  });
  main.querySelectorAll("[data-spelldone]").forEach(b=>b.onclick=()=>{
    const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"), i = Number(b.dataset.spelldone), e = p && panelRows(ch, p.id)[i];
    if (S.loOpen && e && typeof e==="object") S.loOpen.delete(e);
    renderMain();
    takeFocus(document.querySelector(`#main [data-spelledit="${i}"]`));
  });
  // AE6 (Decision 345): the builder on an Improvised row. Opening, picking and closing write nothing; Use these is one commit.
  const buildRow = i => { const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"), e = p && panelRows(ch, p.id)[i]; return e && typeof e==="object" ? { p, e, rows: panelRows(ch, p.id) } : null; };
  const rowFocus = (i, key) => takeFocus(document.querySelector(`#main [data-rowbuildbox="${i}"] [${key}]`) || document.querySelector(`#main [data-rowbuild="${i}"]`));
  main.querySelectorAll("[data-rowbuild]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.rowbuild), r = buildRow(i); if (!r) return;
    const st = rowBuilds.get(r.e) || freshBuild(); st.open = true; rowBuilds.set(r.e, st);
    renderMain(); rowFocus(i, "data-bldglyph");
  });
  main.querySelectorAll("[data-rowbuildclose]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.rowbuildclose), r = buildRow(i), st = r && rowBuilds.get(r.e); if (!st) return;
    st.open = false; renderMain(); rowFocus(i, "data-rowbuild");
  });
  main.querySelectorAll("[data-rowbuildbox]").forEach(box=>{
    const i = Number(box.dataset.rowbuildbox), r = buildRow(i), st = r && rowBuilds.get(r.e); if (!st) return;
    bindBuild(box, st, key=>{ renderMain(); rowFocus(i, key); });
  });
  main.querySelectorAll("[data-rowuse]").forEach(b=>b.onclick=()=>{
    const i = Number(b.dataset.rowuse), r = buildRow(i), st = r && rowBuilds.get(r.e); if (!st) return;
    const sug = buildSuggest(ch, st), cols = r.p.columns||[];
    if (!sug.ok){ notice(sug.why); return; }
    const nm = ownName(i), [tnText, thText] = buildCells(sug);
    commit("grimoire", `${nm}: TN ${tnText}, TH ${thText}, suggested`, ()=>{ r.e[cols[2]] = tnText; r.e[cols[3]] = thText; });
    rowFocus(i, `data-rowuse="${i}"`);
  });
  main.querySelectorAll("[data-spellnote]").forEach(inp=>inp.oninput=()=>{
    const p = Engine.archPanels(ch).find(x=>x.type==="grimoire"), r = p && panelRows(ch, p.id)[Number(inp.dataset.spellnote)];
    if (r) { r.notes = inp.value; lite(); }
  });
  main.querySelectorAll("[data-spellmaster]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.spellmaster, c = Engine.ipCost(ch, "spell", id);
    if (!c.ok){ notice(c.why); return; }
    if (Engine.ipState(ch).available < c.cost){ notice(`Not enough IP (need ${c.cost}).`); return; }
    commit("ip", `Mastered ${spellName(id)} (−${c.cost} IP)`, ()=>{ Engine.spendIP(ch, "spell", id); });
  });
  main.querySelectorAll("[data-rowadd]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.rowadd;
    commit("loadout", `Add ${key} row`, ()=>{ panelRows(ch, key).push(key==="gear" ? { custom:true } : {}); });
    if (key==="gear") takeFocus(document.querySelector(`#main [data-cell="gear|${ch.gear.length-1}|name"]`));
  });
  main.querySelectorAll("[data-rowdel]").forEach(b=>b.onclick=()=>{
    const [key,i]=b.dataset.rowdel.split("|");
    commit("loadout", `Remove ${key} row`, ()=>{ panelRows(ch, key).splice(Number(i),1); });
  });
  // An own spell's long fields grow with what's typed, where `field-sizing` isn't there to do it.
  const growBox = el => { el.style.height="auto"; el.style.height=(el.scrollHeight+el.offsetHeight-el.clientHeight)+"px"; };
  main.querySelectorAll(".sp-f textarea").forEach(growBox);
  main.querySelectorAll("[data-cell]").forEach(inp=>inp.oninput=()=>{   // text: not audited (keystrokes)
    const [key,i,col]=inp.dataset.cell.split("|");
    const rows=panelRows(ch, key);
    if (rows[Number(i)]) rows[Number(i)][col]=inp.value;
    if (inp.matches(".sp-f textarea")) growBox(inp);
    // W70: an open custom row offers Done once it has a name.
    const done = col==="name" && main.querySelector(`[data-lodone="${key}|${i}"]`);
    if (done) done.hidden = !inp.value.trim();
    // E3: the same for an own spell, whose name is its panel's first column.
    const sdone = main.querySelector(`[data-spelldone="${i}"]`);
    if (sdone){ const gp = Engine.archPanels(ch).find(x=>x.type==="grimoire"); if (gp && gp.id===key && col===(gp.columns||[])[0]) sdone.hidden = !inp.value.trim(); }
    lite();
  });

  // Loadout: weapons and armor (Decision 100). Notes are keystrokes like the
  // table cells; everything that changes a number is one commit().
  // Gear (Decision 121): Use one, +1, a charge, Recharged — each one commit().
  main.querySelectorAll("[data-gearuse]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.gearuse), line=Engine.gearLine(ch, i), pre=Engine.useGear(clone(ch), i, 1);
    if (!pre.ok){ notice(pre.why); return; }
    // A part-used magazine is dropped, and the audit says with how much in it (Decision 222).
    commit("loadout", line && line.roundsLeft!=null ? `Dropped ${pre.name} (${plural(line.roundsLeft, line.countUnit)} left in it)` : `Used ${pre.name} (${pre.left} left)`, ()=>{ Engine.useGear(ch, i, 1); });
  });
  main.querySelectorAll("[data-gearplus]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.gearplus), pre=Engine.useGear(clone(ch), i, -1);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `${pre.name} +1 (${pre.left})`, ()=>{ Engine.useGear(ch, i, -1); });
  });
  main.querySelectorAll("[data-gearcharge]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.gearcharge), pre=Engine.useCharge(clone(ch), i);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `${pre.name}: a charge used (${pre.left}/${pre.max})`, ()=>{ Engine.useCharge(ch, i); });
  });
  main.querySelectorAll("[data-gearrecharge]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.gearrecharge), pre=Engine.rechargeGear(clone(ch), i);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `${pre.name}: recharged (${pre.max}/${pre.max})`, ()=>{ Engine.rechargeGear(ch, i); });
  });
  main.querySelectorAll("[data-lobrowse]").forEach(b=>b.onclick=()=>openCatalog(b.dataset.lobrowse));
  main.querySelectorAll("[data-locustom]").forEach(b=>b.onclick=()=>{
    const kind=b.dataset.locustom;
    commit("loadout", `Added custom ${kind==="armor"?"armor":"weapon"}`, ()=>{ Engine.addCustomLoadout(ch, kind); });
    takeFocus(document.querySelector(kind==="armor" ? `#main [data-armorfield="${ch.armor.length-1}|name"]` : `#main [data-cell="weapons|${ch.weapons.length-1}|name"]`));
  });
  // W70: Edit and Done change only what's drawn. Nothing is saved or logged.
  const loFirst = (kind, i) => kind==="armor" ? `#main [data-armorfield="${i}|name"]` : `#main [data-cell="${kind}|${i}|name"]`;
  main.querySelectorAll("[data-loedit]").forEach(b=>b.onclick=()=>{
    const [kind,i]=b.dataset.loedit.split("|"), e=(ch[kind]||[])[Number(i)];
    if (!e || typeof e!=="object") return;
    if (!S.loOpen) S.loOpen = new WeakSet();
    S.loOpen.add(e); renderMain();
    takeFocus(document.querySelector(loFirst(kind, i)));
  });
  // An armor field commits on change, which re-renders the card under the
  // pointer and eats Done's click. So the press keeps focus in the field, and
  // Done commits the field's edit itself before it folds the row.
  main.querySelectorAll("[data-lodone]").forEach(b=>b.onmousedown=ev=>ev.preventDefault());
  main.querySelectorAll("[data-lodone]").forEach(b=>b.onclick=()=>{
    const [kind,i]=b.dataset.lodone.split("|"), e=(ch[kind]||[])[Number(i)];
    const typing = document.activeElement;
    if (kind==="armor" && typing && typing.matches(`[data-armorfield^="${i}|"]`) && typing.onchange) typing.onchange();
    if (S.loOpen && e && typeof e==="object") S.loOpen.delete(e);
    renderMain();
    takeFocus(document.querySelector(`#main [data-loedit="${kind}|${i}"]`));
  });
  main.querySelectorAll("[data-lorm]").forEach(b=>b.onclick=()=>{
    const [kind,i]=b.dataset.lorm.split("|"), n=loName(kind, Number(i));
    const rms = () => [...main.querySelectorAll("[data-lorm]")].filter(x=>x.dataset.lorm.startsWith(kind+"|")), at = rms().indexOf(b);
    const sect = [...main.querySelectorAll(".sect[id]")].filter(x=>x.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
    commit("loadout", `Removed ${n}`, ()=>{ Engine.removeLoadout(ch, kind, Number(i)); });
    const left = rms();
    takeFocus(left[Math.min(at, left.length-1)], true) || takeFocus(sect && document.getElementById(sect.id), true) || toastLanding();
  });
  // Powers (Decisions 153, 154): a field edit is one logged change when it's
  // left. Notes are anyone's; the words are Admin's, and logged as Admin.
  main.querySelectorAll("[data-pwedit]").forEach(el=>el.onchange=()=>{
    const [id, k] = el.dataset.pwedit.split("|"), p = (ch.powers||[]).find(x=>x && x.id===id);
    if (!p || p[k]===el.value || (k!=="notes" && !S.admin)) return;
    const label = `${p.name||"Power"}: ${k} → ${el.value===""?"—":el.value.slice(0,40)}`;
    commit(k==="notes"?"power":"admin", k==="notes"?label:`Admin: ${label}`, ()=>{ p[k] = el.value; }, { typed:true });
  });
  main.querySelectorAll("[data-pwimprove]").forEach(b=>b.onclick=()=>openImprovePower(ch, b.dataset.pwimprove));
  main.querySelectorAll("[data-pwadd-go]").forEach(b=>b.onclick=()=>{
    const input = {}, free = !!S.admin;
    main.querySelectorAll("[data-pwnew]").forEach(el=>{ input[el.dataset.pwnew] = el.value; });
    // A refusal leaves the form as typed: try it on a copy first.
    const r = Engine.addPower(clone(ch), input, { free });
    if (!r.ok) { notice(r.why); return; }
    commit(free?"admin":"power", `${free?"Admin: added power ":"Power: "}${input.name.trim()}${r.cost?` (${r.cost} IP)`:""}`, ()=>{ Engine.addPower(ch, input, { free }); });
  });
  main.querySelectorAll("[data-pwdel]").forEach(b=>b.onclick=()=>{
    const p = (ch.powers||[]).find(x=>x && x.id===b.dataset.pwdel); if (!p) return;
    askFirst({ title:`Remove ${p.name||"this power"}?`,
      text:"Any IP spent on it stays spent. It's logged, so one undo brings it back.",
      yes:"Remove power", then:()=>commit("admin", `Admin: removed power ${p.name||""}`.trim(), ()=>{ Engine.removePower(ch, p.id); }) });
  });
  main.querySelectorAll("[data-lonote]").forEach(inp=>inp.oninput=()=>{
    const [kind,i]=inp.dataset.lonote.split("|"), e=(ch[kind]||[])[Number(i)];
    if (e) e.notes=inp.value;
    lite();
  });
  main.querySelectorAll("[data-worn]").forEach(cb=>cb.onchange=()=>{
    const i=Number(cb.dataset.worn), n=loName("armor", i);
    commit("loadout", `${cb.checked?"Put on":"Took off"} ${n}`, ()=>{ Engine.setWorn(ch, i, cb.checked); });
  });
  // Decision 263: a Major put on a weapon or armor row, moved to another, or taken off is one commit() through
  // setMajorRow, which says why not; a refusal puts the box back as stored.
  main.querySelectorAll("[data-majorrow]").forEach(cb=>cb.onchange=()=>{
    const [kind, i, id]=cb.dataset.majorrow.split("|"), idx=Number(i), on=cb.checked;
    const name=(Engine.majorById(ch, id)||{name:id}).name, row=loName(kind, idx);
    const pre=Engine.setMajorRow(clone(ch), id, on ? idx : null);
    if (!pre.ok){ cb.checked=!on; notice(pre.why); return; }
    commit("loadout", !on ? `${name} off ${row}` : pre.moved ? `${name} moved to ${row}` : `${name} on ${row}`, ()=>{ Engine.setMajorRow(ch, id, on ? idx : null); });
  });
  // Decision 248: a gear row switched on or off is one commit() through setInUse, which says why not.
  main.querySelectorAll("[data-inuse]").forEach(cb=>cb.onchange=()=>{
    const i=Number(cb.dataset.inuse), on=cb.checked, n=loName("gear", i);
    const pre=Engine.setInUse(clone(ch), i, on);
    if (!pre.ok){ cb.checked=!on; notice(pre.why); return; }
    commit("loadout", `${on?"Started using":"Put away"} ${n}`, ()=>{ Engine.setInUse(ch, i, on); });
  });
  // A written-in gear row's Spellcasting (Decision 341): Changes, By and For each store the whole modifier through
  // Engine.setGearSpellMod, one audited commit. Changes → — clears it. A refusal says why and puts back what's stored.
  main.querySelectorAll("[data-gearspell]").forEach(el=>el.onchange=()=>{
    const [i,f]=el.dataset.gearspell.split("|"), idx=Number(i), l=Engine.gearLine(ch, idx), cur=l&&l.spellMod, n=loName("gear", idx);
    const back=()=>{ el.value = !cur ? "" : f==="to" ? cur.to : f==="amount" ? Math.abs(cur.amount) : spellModOn(cur); };
    const clear = f==="to" && el.value==="";
    // A number field reads junk ("1e") as "", which would be read as no number: NaN lets the engine refuse it.
    const typed = f==="amount" ? (el.validity && el.validity.badInput ? NaN : el.value.trim()==="" ? NaN : Number(el.value)) : null;
    const mod = clear ? null : { to: f==="to" ? el.value : cur ? cur.to : "", amount: f==="amount" ? typed : cur ? Math.abs(cur.amount) : 1, on: f==="on" ? el.value : spellModOn(cur) };
    const after=clone(ch), pre=Engine.setGearSpellMod(after, idx, mod);
    if (!pre.ok){ notice(pre.why); back(); return; }
    const words = clear ? "Spellcasting cleared" : `Spellcasting → ${Engine.gearLine(after, idx).gives[0]}`;
    commit("loadout", `${n}: ${words}`, ()=>{ Engine.setGearSpellMod(ch, idx, mod); }, { typed:isTextField(el) });
  });
  main.querySelectorAll("[data-armorfield]").forEach(el=>el.onchange=()=>{
    const [i,k]=el.dataset.armorfield.split("|"), e=ch.armor[Number(i)];
    if (!e) return;
    const v = el.type==="number" ? Math.max(0, Math.floor(Number(el.value)||0)) : el.value;
    commit("loadout", `${e.name||"Custom armor"}: ${k} → ${v===""?"—":v}`, ()=>{ e[k]=v; }, { typed:isTextField(el) });
  });
  // A written-in weapon's picks (Decision 247): each one commit(), through the
  // engine's refusal. The pick changes the row in place, so S.loOpen still holds
  // it and the row stays open. A refusal puts the stored value back.
  main.querySelectorAll("[data-weaponpick]").forEach(el=>el.onchange=()=>{
    const [i,f]=el.dataset.weaponpick.split("|"), idx=Number(i), e=ch.weapons[idx];
    // A number field reads junk ("1e") as "", which would clear the ACC: NaN lets the engine refuse it.
    const value = f==="acc" ? (el.validity && el.validity.badInput ? NaN : el.value.trim()==="" ? "" : Number(el.value)) : el.value;
    const pre = Engine.setCustomWeapon(clone(ch), idx, f, value);
    if (!pre.ok){ notice(pre.why); el.value = e && e[f]!=null ? e[f] : ""; return; }
    const names = { category:D.weaponCategories, damageType:D.damageTypes }, what = { category:"type", damageType:"damage type", range:"range", acc:"ACC" }[f];
    const shown = value==="" ? "—" : names[f] ? names[f].find(x=>x.id===value).name : value;
    commit("loadout", `${(e&&e.name)||"Custom weapon"}: ${what} → ${shown}`, ()=>{ Engine.setCustomWeapon(ch, idx, f, value); }, { typed:isTextField(el) });
  });
  // A written-in weapon's fire modes (Decision 249): a tick stores the whole
  // set the row shows, toggled, as one audited commit through the engine.
  main.querySelectorAll("[data-weaponmode]").forEach(el=>el.onchange=()=>{
    const [i,id]=el.dataset.weaponmode.split("|"), idx=Number(i), e=ch.weapons[idx], l=Engine.weaponLine(ch, idx);
    const have=((l&&l.fireModes)||[]).map(f=>f.id), modes=((D.weaponRules||{}).rofModes||[]);
    const value=modes.map(m=>m.id).filter(x=>x===id ? el.checked : have.includes(x));
    const after=clone(ch), pre=Engine.setCustomWeapon(after, idx, "rofModes", value);
    if (!pre.ok){ notice(pre.why); el.checked=have.includes(id); return; }
    // What the row fires once it's stored: a typed RoF from before reads again when the pick is cleared.
    const fires=((Engine.weaponLine(after, idx)||{}).fireModes||[]).map(f=>f.name);
    const shown=fires.length ? fires.join(", ") : "—";
    commit("loadout", `${(e&&e.name)||"Custom weapon"}: fire modes → ${shown}`, ()=>{ Engine.setCustomWeapon(ch, idx, "rofModes", value); });
  });
  // W16: mods and the magazine (Decision 120), each one commit(). Firing and
  // Reload are bound on Main as well as Loadout, where a weapon line is drawn.
  main.querySelectorAll("[data-wmodadd]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.wmodadd), id=(main.querySelector(`[data-wmodpick="${i}"]`)||{}).value;
    const pre=Engine.addWeaponMod(clone(ch), i, id);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `Installed ${id} on ${loName("weapons", i)}`, ()=>{ Engine.addWeaponMod(ch, i, id); });
  });
  main.querySelectorAll("[data-wmodrm]").forEach(b=>b.onclick=()=>{
    const [i,at]=b.dataset.wmodrm.split("|").map(Number), id=((ch.weapons[i]||{}).mods||[])[at];
    commit("loadout", `Removed ${id} from ${loName("weapons", i)}`, ()=>{ Engine.removeWeaponMod(ch, i, at); });
  });
  main.querySelectorAll("[data-upgadd]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.upgadd), id=(main.querySelector(`[data-upgpick="${i}"]`)||{}).value;
    const pre=Engine.addUpgrade(clone(ch), i, id);
    if (!pre.ok){ notice(pre.why); return; }
    commit("loadout", `Installed ${id} in ${loName("armor", i)}`, ()=>{ Engine.addUpgrade(ch, i, id); });
  });
  main.querySelectorAll("[data-upgrm]").forEach(b=>b.onclick=()=>{
    const [i,at]=b.dataset.upgrm.split("|").map(Number), id=((ch.armor[i]||{}).upgrades||[])[at];
    commit("loadout", `Removed ${id} from ${loName("armor", i)}`, ()=>{ Engine.removeUpgrade(ch, i, at); });
  });
  const repair = full => b => b.onclick=()=>{
    const i=Number(full?b.dataset.repairfull:b.dataset.repairkit);
    const input = full ? { full:true } : { roll:(main.querySelector(`[data-repairroll="${i}"]`)||{}).value };
    const pre=Engine.repairArmor(clone(ch), i, input);
    if (!pre.ok){ notice(pre.why); return; }
    const kit = !full && Engine.carriedGear(ch, "field-repair-kit");   // W17: a use off the kit you carry
    commit("loadout", `${full?"Armorer":"Field Repair Kit"}: ${pre.name} +${pre.restored} Durability${kit?`, ${kit.qty-1} kit use${kit.qty===2?"":"s"} left`:""}`, ()=>{
      Engine.repairArmor(ch, i, input);
      if (kit) Engine.useGear(ch, kit.index, 1);
    });
  };
  main.querySelectorAll("[data-repairkit]").forEach(repair(false));
  main.querySelectorAll("[data-repairfull]").forEach(repair(true));

  // A Focused Skill pick taken on the sheet (Decision 134): a locked
  // character short of its picks (or holding one the data no longer allows)
  // settles it here, as one undoable action.
  // Decision 273: the picker lives in a dialog the tab's one-line ask opens.
  main.querySelectorAll("[data-fowedopen]").forEach(b=>b.onclick=openFocusedPicker);

  // A toggle panel (Decision 195): a Werewolf's Form. What entering an option
  // costs (a Forge Fang's HL) is written in the same commit, so one Undo
  // takes back the shift and its cost together.
  main.querySelectorAll("[data-ptoggle]").forEach(b=>b.onclick=()=>{
    if (b.classList.contains("on")) return;
    const at=b.dataset.ptoggle.indexOf("|"), pid=b.dataset.ptoggle.slice(0,at), opt=b.dataset.ptoggle.slice(at+1);
    const p=Engine.archPanels(ch).find(x=>x.id===pid), cost=(Engine.toggleView(ch, p||{}).find(o=>o.name===opt)||{}).cost;
    // Decision 266: shifting out of the form a power needs stops it, and the toast says which.
    const dry=Engine.setToggle(clone(ch), pid, opt), off=stoppedNames(ch, dry.stopped), gone=(dry.ended||[]).map(e=>e.label);
    commit("loadout", `${p?p.title:pid}: ${opt}${cost?` (${cost.hl} HL${cost.category?` ${cost.category}`:""})`:""}${off?`. ${off} stopped.`:""}${gone.length?`. ${andList(gone)} ${gone.length===1?"ends":"end"}.`:""}`, ()=>{ Engine.setToggle(ch, pid, opt); });
  });

  // ── Admin: free edits (each logged via commit) ───────────────────────
  main.querySelectorAll("[data-admin-id]").forEach(inp=>inp.onchange=()=>{   // change, not input → one entry
    const k=inp.dataset.adminId;
    const v = inp.type==="number" ? (inp.value===""?null:Number(inp.value)) : inp.value;
    if (ch.identity[k]===v) return;
    commit("admin", `Admin: ${k} → ${v===null||v===""?"—":String(v).slice(0,40)}`, ()=>{ ch.identity[k]=v; }, { typed:true });
  });
  main.querySelectorAll("[data-admin-tagless]").forEach(b=>b.onclick=()=>{
    const v = b.dataset.adminTagless==="1";
    if (!!ch.identity.tagless===v) return;
    const C = (D.tag||{}).choice||{};
    commit("admin", `Admin: ${(C[v?"tagless":"tagged"]||{}).name||(v?"TAGless":"TAG'd")}`, ()=>{ ch.identity.tagless = v; });
  });
  main.querySelectorAll("[data-admin-keepzero]").forEach(box=>box.onchange=()=>{
    const v = box.checked;
    if ((ch.houseRules&&ch.houseRules.keepDamagePastZero===true)===v) return;
    commit("admin", v ? "Admin: keep damage past zero" : "Admin: wipe damage past zero when healing", ()=>{ ch.houseRules = { ...(ch.houseRules||{}), keepDamagePastZero: v }; });
  });
  main.querySelectorAll("[data-admin-training]").forEach(box=>box.onchange=()=>{
    const v = box.checked;
    if ((ch.houseRules&&ch.houseRules.training===true)===v) return;
    commit("admin", v ? "Admin: Training on" : "Admin: Training off", ()=>{ ch.houseRules = { ...(ch.houseRules||{}), training: v }; });
  });
  main.querySelectorAll("[data-admin-pl]").forEach(sel=>sel.onchange=()=>{
    const v=sel.value; if (ch.creation.powerLevel===v) return;
    const nm=(D.powerLevels.find(p=>p.id===v)||{name:v}).name;
    commit("admin", `Admin: power level → ${nm}`, ()=>{ ch.creation.powerLevel=v; });
  });
  main.querySelectorAll("[data-admin-arch]").forEach(sel=>sel.onchange=()=>{
    const v=sel.value||null; if (ch.identity.archetype===v) return;
    sel.value=ch.identity.archetype||"";   // until the answer is yes
    const nm = v ? (D.archetypes.find(a=>a.id===v)||{name:v}).name : "none";
    askFirst({ title:`Change archetype to ${nm}?`,
      text:"This clears every archetype-specific choice: focus and stat-bonus allocations, specialization, disciplines, natural advantages, and any Advantage the new archetype can't buy. It's logged, so one undo restores everything.",
      yes:"Change archetype", then:()=>commit("admin", `Admin: archetype → ${nm}`, ()=>{
        ch.identity.archetype=v;
        resetArchetypeChoices(ch);
      }) });
  });
  // Decision 342: an Origin on a locked sheet, set or cleared in Admin; one logged change.
  main.querySelectorAll("[data-admin-origin]").forEach(sel=>sel.onchange=()=>{
    const v=sel.value||null, cur=Engine.originChosen(ch);
    if ((cur ? cur.id : null)===v) return;
    const r = Engine.setOrigin(JSON.parse(JSON.stringify(ch)), v);
    if (!r.ok){ notice(r.why); return; }
    commit("admin", v ? `Admin: Origin → ${r.name}` : "Admin: Origin cleared", ()=>{ Engine.setOrigin(ch, v); });
    const again=main.querySelector("[data-admin-origin]"); if (again) again.focus({ preventScroll:true });
  });
  // The one-time ask on the Character tab: one commit, with Undo. The buttons are gone after, so focus goes to the block.
  main.querySelectorAll("[data-origin-pick]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.originPick, r=Engine.setOrigin(JSON.parse(JSON.stringify(ch)), id);
    if (!r.ok){ notice(r.why); return; }
    commit("archetype", `Origin: ${r.name}`, ()=>{ Engine.setOrigin(ch, id); });
    const head=$("main").querySelector("[data-origin-head]"), sect=head && head.closest(".sect"); if (sect) takeFocus(sect, true);
  });
  // A specialization and its choices on a locked sheet (Decision 200).
  main.querySelectorAll("[data-admin-spec]").forEach(sel=>sel.onchange=()=>{
    const v=sel.value, ac=ch.archetypeChoices;
    if ((Engine.specializationIds(ch)[0]||"")===v) return;
    const nm=v ? ((Engine.archetype(ch).specialization.options||[]).find(o=>o.id===v)||{name:v}).name : "none";
    commit("admin", `Admin: ${Engine.archetype(ch).specialization.label||"specialization"} → ${nm}`, ()=>{
      ac.specialization = v ? [v] : []; ac.optionPicks = {};
      const pool=new Set(Engine.powerPool(ch).map(p=>p.id));
      for (const id of Object.keys(ac.basePowers||{})) if (!pool.has(id)) delete ac.basePowers[id];
      for (const id of Object.keys(ac.powerCp||{})) if (!pool.has(id)) delete ac.powerCp[id];
    });
  });
  main.querySelectorAll(".admin-arch [data-optpick]").forEach(b=>b.onclick=()=>{
    const [cid, val]=b.dataset.optpick.split("|");
    commit("admin", `Admin: ${cid} → ${val}`, ()=>{ Engine.setOptionPick(ch, cid, val); });
  });
  main.querySelectorAll(".admin-arch [data-opttext]").forEach(inp=>inp.onchange=()=>{
    const [cid, fid]=inp.dataset.opttext.split("|");
    commit("admin", `Admin: ${cid} ${fid} → ${inp.value.slice(0,40)||"—"}`, ()=>{ Engine.setOptionPick(ch, cid, inp.value, fid); }, { typed:true });
  });
  main.querySelectorAll('.admin-arch [data-step^="bp|"]').forEach(b=>b.onclick=()=>{
    const parts=b.dataset.step.split("|"), id=parts.slice(1, -1).join("|"), d=Number(parts[parts.length-1]);
    commit("admin", `Admin: Base Power ${d>0?"on":"off"} ${id}`, ()=>{ Engine.placeBasePower(ch, id, d); });
    announceStep(b.dataset.step);
  });
  // A written-in archetype's own words (Decision 153), one logged change each.
  const wi = (ch.archetypeChoices||{}).writeIn;
  main.querySelectorAll("[data-admin-wi]").forEach(el=>el.onchange=()=>{
    const k = el.dataset.adminWi, v = k==="description" && el.value==="" ? null : el.value;
    if (!wi || wi[k]===v) return;
    commit("admin", `Admin: archetype ${k} → ${v==null||v===""?"—":v.slice(0,40)}`, ()=>{ wi[k] = v; }, { typed:true });
  });
  main.querySelectorAll("[data-admin-wirow]").forEach(el=>el.onchange=()=>{
    const [key, i, f] = el.dataset.adminWirow.split("|"), row = wi && Array.isArray(wi[key]) ? wi[key][Number(i)] : null;
    if (!row || row[f]===el.value) return;
    commit("admin", `Admin: ${row.name||key} ${f} → ${el.value===""?"—":el.value.slice(0,40)}`, ()=>{ row[f] = el.value; }, { typed:true });
  });
  // Pools (Decision 313, JQ14): a rename is one change; Add and Remove are one change each, and Remove takes the count too.
  const poolRow = id => wi && Array.isArray(wi.pools) ? wi.pools.find(r=>r && r.id===id) : null;
  main.querySelectorAll("[data-admin-pool]").forEach(el=>el.onchange=()=>{
    const row = poolRow(el.dataset.adminPool);
    if (!row || row.name===el.value) return;
    commit("admin", `Admin: pool name → ${el.value===""?"—":el.value.slice(0,40)}`, ()=>{ row.name = el.value; }, { typed:true });
  });
  main.querySelectorAll("[data-admin-pooladd]").forEach(b=>b.onclick=()=>{
    if (!wi || (Array.isArray(wi.pools) && wi.pools.length>=4)) return;
    commit("admin", "Admin: added a pool", ()=>{
      if (!Array.isArray(wi.pools)) wi.pools = [];
      wi.pools.push({ id:Engine.newPoolId(ch), name:"" }); });
    const names = document.querySelectorAll("[data-admin-pool]");
    if (names.length) names[names.length-1].focus();
  });
  main.querySelectorAll("[data-admin-poolrm]").forEach(b=>b.onclick=()=>{
    const id = b.dataset.adminPoolrm, row = poolRow(id);
    if (!row) return;
    commit("admin", `Admin: removed ${(row.name||"").trim() || "a pool"}`, ()=>{
      wi.pools = wi.pools.filter(r=>!(r && r.id===id));
      if (ch.trackers && ch.trackers.panel) delete ch.trackers.panel[id]; });
  });
  main.querySelectorAll("[data-admin-wiadd]").forEach(b=>b.onclick=()=>{
    const key = b.dataset.adminWiadd; if (!wi) return;
    commit("admin", `Admin: added a ${key==="traits"?"trait":"vulnerability"}`, ()=>{
      if (!Array.isArray(wi[key])) wi[key] = [];
      wi[key].push({ name:"", description:"" }); });
  });
  main.querySelectorAll("[data-admin-wirm]").forEach(b=>b.onclick=()=>{
    const [key, i] = b.dataset.adminWirm.split("|"), list = wi && Array.isArray(wi[key]) ? wi[key] : null;
    if (!list || !list[Number(i)]) return;
    commit("admin", `Admin: removed ${list[Number(i)].name||(key==="traits"?"a trait":"a vulnerability")}`, ()=>{ list.splice(Number(i), 1); });
  });
  main.querySelectorAll("[data-admin-stat]").forEach(b=>b.onclick=()=>{
    const [id,field,d]=b.dataset.adminStat.split("|"), delta=Number(d);
    commit("admin", `Admin: ${id} ${field} ${signed(delta)}`, ()=>{ ch.stats[id][field]=Math.max(0,(ch.stats[id][field]||0)+delta); });
  });
  main.querySelectorAll("[data-admin-skill]").forEach(b=>b.onclick=()=>{
    const [id,field,d]=b.dataset.adminSkill.split("|"), nm=(Engine.skillById(id)||{name:id}).name;
    if (field==="remove"){ commit("admin", `Admin: remove skill ${nm}`, ()=>{ delete ch.skills[id]; }); return; }
    const delta=Number(d);
    commit("admin", `Admin: ${nm} ${field} ${signed(delta)}`, ()=>{
      if (!ch.skills[id]) ch.skills[id]={rank:0,ipe:0};
      ch.skills[id][field]=Math.max(0,(ch.skills[id][field]||0)+delta);
    });
  });
  main.querySelectorAll("[data-admin-addskill-go]").forEach(b=>b.onclick=()=>{
    const id=(main.querySelector("[data-admin-addskill]")||{}).value; if(!id) return;
    const nm=(Engine.skillById(id)||{name:id}).name;
    commit("admin", `Admin: add skill ${nm} @1`, ()=>{ if(!ch.skills[id]) ch.skills[id]={rank:1,ipe:0}; });
  });
  main.querySelectorAll("[data-admin-adv]").forEach(b=>b.onclick=()=>{
    // The row's position when the page drew it; commit() re-renders after
    // every change, so it can't go stale under the click (B16).
    const [at,op]=b.dataset.adminAdv.split("|"), row=ch.advantages[Number(at)];
    if (!row) return;
    const nm=(Engine.advById(row.id)||{name:row.id}).name;
    const find=()=>ch.advantages.includes(row) ? row : null;
    if (op==="x"){ commit("admin", `Admin: remove advantage ${nm}`, ()=>{ ch.advantages=ch.advantages.filter(a=>a!==find()); }); return; }
    const delta=Number(op);
    commit("admin", `Admin: ${nm} rank ${signed(delta)}`, ()=>{
      const e=find(); if(!e) return; e.rank=Math.max(0,e.rank+delta);
      if (e.rank===0) ch.advantages=ch.advantages.filter(a=>a!==e);
    });
  });
  main.querySelectorAll("[data-admin-addadv-go]").forEach(b=>b.onclick=()=>{
    const id=(main.querySelector("[data-admin-addadv]")||{}).value; if(!id) return;
    const nm=(Engine.advById(id)||{name:id}).name;
    commit("admin", `Admin: add advantage ${nm}`, ()=>{ if(!ch.advantages.some(a=>a.id===id&&a.source!=="natural")) ch.advantages.push({id, rank:1, notes:""}); });
  });
  main.querySelectorAll("[data-admin-dis]").forEach(b=>b.onclick=()=>{
    const [at,op]=b.dataset.adminDis.split("|"), row=ch.disadvantages[Number(at)];
    if (!row) return;
    const nm=(Engine.disById(row.id)||{name:row.id}).name;
    const find=()=>ch.disadvantages.includes(row) ? row : null;
    if (op==="x"){ commit("admin", `Admin: remove disadvantage ${nm}`, ()=>{ ch.disadvantages=ch.disadvantages.filter(d=>d!==find()); }); return; }
    const delta=Number(op);
    commit("admin", `Admin: ${nm} rank ${signed(delta)}`, ()=>{
      const e=find(); if(!e) return; e.rank=Math.max(0,e.rank+delta);
      if (e.rank===0) ch.disadvantages=ch.disadvantages.filter(d=>d!==e);
    });
  });
  main.querySelectorAll("[data-admin-adddis-go]").forEach(b=>b.onclick=()=>{
    const id=(main.querySelector("[data-admin-adddis]")||{}).value; if(!id) return;
    const nm=(Engine.disById(id)||{name:id}).name;
    commit("admin", `Admin: add disadvantage ${nm}`, ()=>{ if(!ch.disadvantages.some(d=>d.id===id)) ch.disadvantages.push({id, rank:1, notes:""}); });
  });
  main.querySelectorAll("[data-admin-luck]").forEach(b=>b.onclick=()=>{
    const d=Number(b.dataset.adminLuck);
    commit("admin", `Admin: LUCK bonus ${signed(d)}`, ()=>{ ch.trackers.luck.bonus=Math.max(0,(ch.trackers.luck.bonus||0)+d); });
  });

  main.querySelectorAll("[data-admin-crank]").forEach(b=>b.onclick=()=>{
    const d=Number(b.dataset.adminCrank);
    commit("admin", `Admin: CRANK rep ${d>0?"+":"−"}${Math.abs(d)}`, ()=>{ Engine.addCrankRep(ch, d, "Admin correction", { free:true }); });
  });

  // Notes: the free text, then the list (Decision 324). Typing a title, a note or a category is stored as it goes and isn't logged
  // (the sheet has no fold, and an entry a keystroke would bury Activity); an Add, a Delete, a tag, a category and a session are one
  // entry each, and a category's is made when the field is let go.
  const nt=main.querySelector("[data-notes]");
  if (nt) nt.oninput=()=>{ ch.notes=nt.value; lite(); };
  const card = id => (ch.noteCards||[]).find(n=>n && n.id===id);
  const cardName = id => { const n=card(id); return n ? noteName(n) : "a note"; };
  const refocus = sel => { const el=$("main").querySelector(sel); return el ? takeFocus(el) : false; };
  main.querySelectorAll("[data-ntitle]").forEach(el=>el.oninput=()=>{ Engine.editNoteCard(ch, el.dataset.ntitle, { title:el.value }); lite(); });
  main.querySelectorAll("[data-ntext]").forEach(el=>el.oninput=()=>{ Engine.editNoteCard(ch, el.dataset.ntext, { text:el.value }); lite(); });
  main.querySelectorAll("[data-ncat]").forEach(el=>{
    const id=el.dataset.ncat; let was=null;
    el.onfocus=()=>{ const n=card(id); was = n ? n.category : null; };
    el.oninput=()=>{ if (was===null){ const n=card(id); was = n ? n.category : ""; } Engine.editNoteCard(ch, id, { category:el.value }); lite(); };
    el.onchange=()=>{
      const n=card(id), now=n ? n.category : "", from=was; was=null;
      if (!n || from===null || from===now) return;
      const label = now ? `Filed "${noteName(n)}" under ${now}` : `Filed "${noteName(n)}" under no category`, kept=document.activeElement===el;
      // The entry is made without a redraw: this fires while focus is leaving the field, and a redraw would swallow the click
      // (or the Tab) that caused it. Done redraws anyway. It goes where commit() puts it: the log, meta.updated, the toast.
      Engine.editNoteCard(ch, id, { category:from });   // back to what it was, so the entry holds the change
      const before=clone(ch);
      Engine.editNoteCard(ch, id, { category:now });
      const r=Engine.recordAction(ch, "notes", label, before);
      if (r && r.ok){ ch.meta.updated=new Date().toISOString(); update(false); showUndoToast(ch, ch.audit[ch.audit.length-1], label); }
      else update(false);
    };
  });
  main.querySelectorAll("[data-nsess]").forEach(el=>el.onchange=()=>{
    const id=el.dataset.nsess, to=el.value || null, s=to && (ch.sessions||[]).find(x=>x && x.id===to);
    commit("notes", s ? `Put "${cardName(id)}" in ${shSessionLabel(s)}` : `Took "${cardName(id)}" out of its session`, ()=>{ Engine.editNoteCard(ch, id, { session:to }); });
    refocus(attrSel("data-nsess", id));
  });
  // A tag is a press. Enter or a comma in the field adds it, so does Add.
  const tagsOf = id => (card(id) || { tags:[] }).tags;
  const addTags = id => {
    const inp=main.querySelector(`[data-ntagin="${id}"]`), typed=inp ? inp.value.split(",").map(x=>x.trim()).filter(Boolean) : [];
    if (!typed.length) return;
    const was=tagsOf(id).map(x=>x.toLowerCase()), fresh=typed.filter((x, i)=>!was.includes(x.toLowerCase()) && typed.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i);
    if (fresh.length) commit("notes", `Tagged "${cardName(id)}" ${fresh.join(", ")}`, ()=>{ Engine.editNoteCard(ch, id, { tags:tagsOf(id).concat(typed) }); });
    const again=$("main").querySelector(`[data-ntagin="${id}"]`); if (again){ again.value=""; again.focus(); }
  };
  main.querySelectorAll("[data-ntagadd]").forEach(b=>b.onclick=()=>addTags(b.dataset.ntagadd));
  main.querySelectorAll("[data-ntagin]").forEach(el=>el.onkeydown=ev=>{
    if (ev.key==="Enter" || ev.key===","){ ev.preventDefault(); addTags(el.dataset.ntagin); } });
  main.querySelectorAll("[data-ntagrm]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ntagrm, at=Number(b.dataset.ntagi), gone=tagsOf(id)[at];
    commit("notes", `Untagged "${cardName(id)}" ${gone}`, ()=>{ Engine.editNoteCard(ch, id, { tags:tagsOf(id).filter((x, i)=>i!==at) }); });
    refocus(`[data-ntagrm="${id}"][data-ntagi="${at}"]`) || refocus(`[data-ntagin="${id}"]`);
  });
  // Edit holds the note in the group it was in until Done; a new note sits above the groups until Done (Decision 323).
  main.querySelectorAll("[data-nedit]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.nedit, n=card(id);
    S.snEdit=id; S.snNew=null; S.snHold = n ? { id, category:n.category, session:n.session } : null; update();
    const first=$("main").querySelector(`[data-ntitle="${id}"]`); if (first) takeFocus(first);
  });
  main.querySelectorAll("[data-ndone]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ndone, n=card(id);
    // A tag filter the note doesn't hold would hide it: clear it, so a note finished is a note drawn.
    if (n && S.snTag && !(n.tags||[]).some(x=>x.toLowerCase()===S.snTag.toLowerCase())) S.snTag=null;
    S.snEdit=null; S.snHold=null; S.snNew=null; update();
    refocus(`[data-nedit="${id}"]`);
  });
  const newBtn = main.querySelector("[data-snew]");
  if (newBtn) newBtn.onclick=()=>{
    let id; commit("notes", "Added a note", ()=>{ id=Engine.addNoteCard(ch, {}).id; S.snOpen=id; S.snEdit=id; S.snNew=id; S.snHold=null; });
    refocus(`[data-ntitle="${id}"]`);
  };
  main.querySelectorAll("[data-ndel]").forEach(b=>b.onclick=()=>{
    const id=b.dataset.ndel, n=card(id); if (!n) return;
    // The next note is the next one in its group as the list groups it, not the next one stored.
    const shown=Engine.noteGroups(ch.noteCards, shLogSessions(ch), shNotesView()).flatMap(g=>g.notes.map(x=>x.id)), at=shown.indexOf(id), nextId=at<0 ? null : shown[at + 1];
    askFirst({ title:`Delete "${noteName(n)}"?`, text:"Undo brings it back, from the toast or in Activity.", yes:"Delete",
      then(){
        S.snOpen=null; S.snEdit=null; S.snNew=null; S.snHold=null;
        commit("notes", `Deleted "${noteName(n)}"`, ()=>{ Engine.removeNoteCard(ch, id); });
        refocus(nextId ? attrSel("data-nopen", nextId) : "[data-snew]");
      } });
  });
}
