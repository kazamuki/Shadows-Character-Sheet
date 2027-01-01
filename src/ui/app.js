// App chrome, the render router, export, and boot. Loaded last so every
// render and bind function from shared.js / wizard.js / sheet.js already
// exists as a global. Each screen's binders sit beside its renderers (A12).

// THE APP VERSION. Single source of truth — `package.json` mirrors it and
// `tests/docs.test.mjs` fails the build if the two drift, or if `STATE.md`
// disagrees. It renders in the footer so Ken and Claude can confirm they are
// looking at the same build before debugging anything.
//
// Bump it when a PLAYER can see a difference (Decision 75):
//   patch — a visible fix, nothing new
//   minor — a capability a player can use that wasn't there before
//   major — existing character files or the workflow break
// The other three versions have their own triggers; see CLAUDE.md.
const APP_VERSION = "0.129.0";

// ── Main render + events ─────────────────────────────────────────────
// Header chrome: brand context + the section tabs (which now live in the
// sticky header rather than inside the scrolling content).
function renderTopChrome(){
  if (S.screen==="table") return renderTableChrome();   // gm.js (Decision 172)
  const ctx=$("brandctx"), nav=$("topnav"), act=$("hdractions");
  // The window's title names the character on the sheet (W60). It's also the
  // file name a browser suggests when the sheet is printed to PDF.
  document.title = S.screen==="sheet" ? `${charName(S.ch, "Unnamed")} — Shadows` : "Shadows — Character Intake";
  if (!ctx || !nav) return;
  nav.setAttribute("aria-label", "Character sheet sections");   // a table's chrome renames it (Decision 272)
  if (S.screen==="sheet"){
    ctx.textContent = charName(S.ch, "Unnamed");
    nav.innerHTML = tabButtonsHtml();
    nav.querySelectorAll("[data-sec]").forEach(b=>b.onclick=()=>{
      S.section=normSection(b.dataset.sec); scrollPageTop(); update();
    });
    showActiveTab(nav);
    if (act){
      act.innerHTML = `<button type="button" class="hdr-act" data-shelp aria-label="Help" aria-controls="ghelp" aria-expanded="${helpShown()}"${keysOn() ? ' aria-keyshortcuts="?"' : ""}>?</button>
        <button class="kebab" data-menu-toggle aria-haspopup="true" aria-expanded="false" aria-label="Sheet actions">⋮</button>
        <div class="hdr-menu" id="hdrmenu" hidden>
          <button data-shelp-menu="1">Help</button>
          ${menuSwitchHtml("guide", sheetGuide().ui.guideSwitch, sheetGuideOn(), sheetGuide().ui)}
          ${menuSwitchHtml("keys", sheetGuide().ui.keySwitch, keysOn(), sheetGuide().ui)}
          <button data-admin="1">${S.admin?"Exit admin mode":"Admin mode (free edit)"}</button>
          <button data-export="1">Export .shadows.json</button>
          <button data-print="portrait">Print sheet</button>
          <button data-print="landscape">Print sheet, landscape</button>
          <button data-whatsnew="1">What's new</button>
          <button data-home="1">Home</button>
        </div>`;
      const { menu, kb } = bindKebab(act);
      act.querySelector("[data-shelp]").onclick=()=>toggleHelp();
      // Below 480px the ? gives its room to the name and Help is in ⋮ (K1's fallback); focus comes back to ⋮.
      act.querySelector("[data-shelp-menu]").onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); toggleHelp({ returnTo:kb }); };
      act.querySelectorAll("[data-admin]").forEach(b=>b.onclick=()=>{
        menu.hidden=true; S.admin=!S.admin;
        if (S.admin) S.section="admin"; else if (S.section==="admin") S.section="main";
        scrollPageTop(); update();
      });
      act.querySelectorAll("[data-export]").forEach(b=>b.onclick=()=>{ menu.hidden=true; exportChar(); });
      act.querySelectorAll("[data-print]").forEach(b=>b.onclick=()=>{ menu.hidden=true; kb.setAttribute("aria-expanded","false"); kb.focus({ preventScroll:true }); printSheet(S.ch, b.dataset.print); });
      act.querySelectorAll("[data-home]").forEach(b=>b.onclick=goHome);
      // A guide line is drawn with the page, so the page draws again; setKeys moves the ? button's aria-keyshortcuts and nothing else.
      bindMenuSwitch(act, "guide", sheetGuideOn, on=>{ setSheetGuide(on); renderMain(); }, sheetGuide().ui);
      bindMenuSwitch(act, "keys", keysOn, setKeys, sheetGuide().ui);
    }
  } else if (S.screen==="wizard"){
    ctx.textContent = charName(S.ch, "Character Intake");
    nav.innerHTML = "";
    if (act){
      // Decision 234: Expert mode is the browser's setting, in the header on every step of creation, so the header
      // doesn't change under a player. The title says where it works; on a step it doesn't fold, a press moves nothing else.
      // Decision 393: Help's ? sits first; below 480px the name keeps its room, so Expert mode and Home are in ⋮ (CSS).
      const ex = `<button class="hdr-btn wiz-wide" data-expert aria-pressed="${expertOn()}" aria-label="Expert mode" title="${esc(copy("expertTitle"))}">Expert<span class="long"> mode</span></button>`;
      act.innerHTML = `<button type="button" class="hdr-act" data-whelp aria-label="Help" aria-controls="ghelp" aria-expanded="${helpShown()}">?</button>
        ${ex}<button class="hdr-btn wiz-wide" data-home="1">Home</button>
        <button class="kebab wiz-narrow" data-menu-toggle aria-haspopup="true" aria-expanded="false" aria-label="Creation actions">⋮</button>
        <div class="hdr-menu" id="hdrmenu" hidden>
          ${menuSwitchHtml("expert", "Expert mode", expertOn(), sheetGuide().ui)}
          <button data-home="1">Home</button>
        </div>`;
      bindKebab(act);
      act.querySelector("[data-whelp]").onclick=()=>toggleHelp();
      act.querySelectorAll("[data-home]").forEach(b=>b.onclick=goHome);
      const expert = on => { setExpert(on); anchorKept(()=>update()); };
      act.querySelector("[data-expert]").onclick=()=>expert(!expertOn());
      bindMenuSwitch(act, "expert", expertOn, expert, sheetGuide().ui);
    }
  } else {
    ctx.textContent = "Character Intake"; nav.innerHTML = ""; if (act) act.innerHTML = "";
  }
}

// ⋮ opens and shuts its menu; the sheet's and the wizard's both use the id the click-away and Escape look for.
function bindKebab(act){
  const menu=$("hdrmenu"), kb=act.querySelector("[data-menu-toggle]");
  kb.onclick=(e)=>{ e.stopPropagation(); const willOpen=menu.hidden; menu.hidden=!willOpen; kb.setAttribute("aria-expanded", willOpen?"true":"false"); };
  return { menu, kb };
}

// The tab row scrolls sideways where it doesn't fit (Decision 140): keep the
// active tab in view, and fade whichever edge has more tabs past it.
function tabRowFades(nav){
  const max=nav.scrollWidth-nav.clientWidth;
  nav.classList.toggle("more-l", max>1 && nav.scrollLeft>1);
  nav.classList.toggle("more-r", max>1 && nav.scrollLeft<max-1);
}
function showActiveTab(nav){
  const a=nav.querySelector(".tab.active");
  if (a){
    const n=nav.getBoundingClientRect(), r=a.getBoundingClientRect(), room=48;
    if (r.left<n.left+room) nav.scrollLeft-=n.left+room-r.left;
    else if (r.right>n.right-room) nav.scrollLeft+=r.right-(n.right-room);
  }
  tabRowFades(nav);
}

// Pinned vitals (Decision 160): a preference of this browser, not of the
// character. The body class lays the panel beside the sheet, and the CSS only
// honours it from 1280px; narrower, the bar and the flyout come back. Pinned
// unless this browser stored "unpinned" (Decision 335); a storage that throws
// reads as pinned, which the 1280px media query still gates.
const PIN_KEY = "shadows.ui.vitalsPinned", PIN_MEDIA = "(min-width:1280px)";
function vitalsPinned(){ try{ return localStorage.getItem(PIN_KEY)!=="unpinned"; }catch(e){ return true; } }
function pinRoom(){ return !!(window.matchMedia && window.matchMedia(PIN_MEDIA).matches); }
function setVitalsPinned(on){
  try{ localStorage.setItem(PIN_KEY, on?"pinned":"unpinned"); }catch(e){}
  // Not closeVitals: the panel is redrawn first, so an Unpin's focus finds
  // the bar's toggle once the bar is back.
  closePopover(false); S.vitalsOpen=false; renderDrawer();
}
// W58: whether the panel is on screen, in one place. Open, or pinned with
// room to pin, it's the panel; otherwise it's out of sight and inert, so Tab
// can't walk into it. Pinned is not closed.
const vitalsShown = () => !!S.vitalsOpen || (S.screen==="sheet" && !!S.ch && vitalsPinned() && pinRoom());
// Decision 335: HP, Pain, SAN and LUCK are always on screen on the sheet. Where the panel is a column (pinned with room, and
// Help's column hasn't taken its place) it holds them; anywhere else the header's strip does. One predicate, in JavaScript,
// so the bar and the tests can read it.
const vitalsColumn = () => S.screen==="sheet" && !!S.ch && vitalsPinned() && pinRoom() && !(helpPinRoom() && helpShown());
const stripShown = () => S.screen==="sheet" && !!S.ch && !vitalsColumn();
// Decision 385 (EN7): the pinned column's width is this browser's, 300 to 720px, and the sheet always keeps 840px of the window.
// A window too narrow for it shows the panel narrower and forgets nothing: only a drag, a key or a double-click stores.
const WIDTH_KEY = "shadows.ui.vitalsWidth", PIN_MIN = 300, PIN_MAX = 720, SHEET_MIN = 840, PIN_STEP = 20;
let pinKept = null;   // what this page stored, so a browser that refuses storage still resizes until it closes
let pinDrag = null;   // the drag under way: a redraw or a window resize in the middle of one keeps its width
function pinStored(){
  let v = pinKept;
  if (v===null){ try{ v=localStorage.getItem(WIDTH_KEY); }catch(e){} }
  const n = /^\d+$/.test(v) ? Number(v) : NaN;
  return n>=PIN_MIN && n<=PIN_MAX ? n : PIN_MIN;
}
const pinMax = () => Math.max(PIN_MIN, Math.min(PIN_MAX, window.innerWidth - SHEET_MIN));
const pinShown = w => Math.round(Math.max(PIN_MIN, Math.min(pinMax(), w)));
// Lays out the width (the one asked for, else a drag's, else the stored one) and keeps the edge's state.
function sizePin(w){
  const shown = pinShown(w!==undefined ? w : pinDrag ? pinDrag.now : pinStored());
  document.documentElement.style.setProperty("--pin-w", shown + "px");
  const edge=$("vsplit");
  if (edge){
    edge.hidden = !vitalsColumn();
    edge.setAttribute("aria-valuemin", PIN_MIN); edge.setAttribute("aria-valuemax", pinMax()); edge.setAttribute("aria-valuenow", shown);
  }
  return shown;
}
// What a moved width moves with it, besides what the CSS does.
function pinMoved(){
  if (popState) placePopover();
  toastAboveFoot();
  document.querySelectorAll("#main .scroll-row").forEach(tabRowFades);
}
function storePin(w){ pinKept=String(w); try{ localStorage.setItem(WIDTH_KEY, pinKept); }catch(e){} }
function setPin(w){
  if (pinShown(w)!==pinShown(pinStored())) storePin(pinShown(w));
  sizePin(); pinMoved();
}
function bindPinEdge(){
  const edge=$("vsplit"); if (!edge) return;
  const end = keep => {
    if (!pinDrag) return;
    const d=pinDrag; pinDrag=null;
    edge.classList.remove("dragging"); document.body.classList.remove("vsplitting");
    if (keep && d.now!==d.from) storePin(d.now);
    sizePin(); pinMoved();
  };
  edge.addEventListener("pointerdown", e=>{
    if (pinDrag || e.button!==0) return;
    e.preventDefault();   // no text is selected on the way; it also stops the outside-press that closes a popout
    closePopover(false);
    const from=pinShown(pinStored());
    pinDrag={ id:e.pointerId, x:e.clientX, from, now:from };
    if (edge.setPointerCapture) edge.setPointerCapture(e.pointerId);
    edge.classList.add("dragging"); document.body.classList.add("vsplitting");
  });
  edge.addEventListener("pointermove", e=>{ if (pinDrag && e.pointerId===pinDrag.id){ pinDrag.now=sizePin(pinDrag.from + pinDrag.x - e.clientX); toastAboveFoot(); } });
  edge.addEventListener("pointerup", e=>{ if (pinDrag && e.pointerId===pinDrag.id) end(true); });
  edge.addEventListener("pointercancel", ()=>end(false));
  edge.addEventListener("lostpointercapture", ()=>end(false));
  edge.addEventListener("dblclick", ()=>setPin(PIN_MIN));
  edge.addEventListener("keydown", e=>{
    const now=pinShown(pinStored());
    const to = { ArrowLeft:now+PIN_STEP, ArrowRight:now-PIN_STEP, Home:PIN_MIN, End:pinMax() }[e.key];
    if (to===undefined) return;
    e.preventDefault(); setPin(to);
  });
  window.addEventListener("resize", ()=>sizePin());
}
// The strip is a row of header.top (the header is sticky, and everything that sticks under it reads its height), made when it
// shows and gone when it doesn't. Drawn after the tab's body, so a hit's flash and count reach it (Decision 316).
// The bar keeps only what the strip doesn't show, so it is drawn again wherever the strip comes or goes without a render of the
// page (Unpin, crossing 1280px, Help's column taking the panel's place). `inRender` is renderMain, which draws the bar itself.
function redrawBar(){
  const bar=document.querySelector("#main .vbar"); if (!bar || S.screen!=="sheet" || !S.ch) return;
  keepPlace(bar, ()=>{
    const t=document.createElement("div"); t.innerHTML=sheetVitalsBar(S.ch, { strip: stripShown() });
    bar.replaceWith(t.firstElementChild);
    const nb=document.querySelector("#main .vbar");
    nb.querySelectorAll("[data-vpop]").forEach(b=>b.onclick=()=>openVitalPopover(b.dataset.vpop));
    nb.querySelectorAll("[data-vitals-toggle]").forEach(b=>b.onclick=()=>{ if (S.vitalsOpen) closeVitals(); else openVitals(); });
    bindScrollRows(nb);   // only the new row: the page's other rows are bound already
  }, ["#topnav .tab.active"]);
}
function renderStrip(inRender){
  sizePin();   // EN7: wherever the panel comes or goes, its edge does too
  const hdr=document.querySelector("header.top"); if (!hdr) return;
  let el=$("hdrstrip");
  const flips = !!el !== stripShown();
  if (!stripShown()){
    if (el) el.remove();
    hdr.classList.remove("has-strip");
    if (popState && popState.scope==="#hdrstrip") closePopover(false);
    if (flips && !inRender) redrawBar();
    return;
  }
  if (!el){
    el=document.createElement("div"); el.id="hdrstrip"; el.className="hdr-strip"; el.setAttribute("data-vstrip", "");
    el.setAttribute("role", "group"); el.setAttribute("aria-label", "Vitals"); hdr.appendChild(el);
    hdr.classList.add("has-strip");
  }
  keepPlace(el, ()=>{
    const enc = stripEncounterHtml(S.ch);
    el.classList.toggle("has-enc", !!enc);
    el.innerHTML = sheetStripHtml(S.ch) + enc;
    el.querySelectorAll("[data-vpop]").forEach(b=>bindVital(b, "#hdrstrip"));
    el.querySelectorAll("[data-encstart]").forEach(b=>b.onclick=startEncounter);
    el.querySelectorAll("[data-encround]").forEach(b=>b.onclick=()=>openEncounterPanel());
  }, ["#topnav .tab.active"]);
  if (flips && !inRender) redrawBar();
}
// Where focus goes when the panel leaves: what opens it again, or failing
// that (Main has no toggle; a wide wizard shows the rail instead of its
// pill) the active tab or the step's title.
function vitalsHandBack(){
  const at = ["#hdrstrip [data-encround]", "#main [data-vitals-toggle]", "#vitals [data-wiz-vitals]", "#topnav .tab.active", "#main h1"];
  for (const s of at) if (takeFocus(document.querySelector(s), s==="#main h1")) return;
}
function syncVitals(){
  const dr=$("vdrawer"), sc=$("vscrim"); if (!dr) return;
  const shown=vitalsShown();
  // Focus leaves before inert lands: a focused control in a subtree that
  // turns inert only loses focus at the browser's next frame.
  if (!shown && dr.contains(document.activeElement)) vitalsHandBack();
  dr.classList.toggle("open", !!S.vitalsOpen);
  dr.setAttribute("aria-hidden", shown?"false":"true");
  dr.toggleAttribute("inert", !shown);
  if (sc) sc.classList.toggle("open", !!S.vitalsOpen);
  toastAboveFoot();   // Decision 382: the panel's bar may have just opened under the Undo message
}
function openVitals(){
  if ((S.sheetHelpOpen || S.wizHelpOpen) && !helpPinRoom()) closeHelp();   // one flyout at a time (K1): Help's own setter does the closing
  S.vitalsOpen=true; S.vitalsFrom=S.section;
  syncVitals();
  const x=$("vdrawer") && $("vdrawer").querySelector("[data-vitals-close]"); if (x) x.focus();
}
function closeVitals(){
  const was=S.vitalsOpen;
  S.vitalsOpen=false;
  syncVitals();
  // A click on the scrim leaves focus nowhere; it goes back to the toggle.
  if (was && (!document.activeElement || document.activeElement===document.body)) vitalsHandBack();
}
// Decision 361: the panel, wherever it is. From 1280px pinned it's the column; elsewhere it's the drawer risen as a bottom
// sheet. Help's column and the panel don't show at once. Focus goes to the section asked for, or the panel's heading.
function openEncounterPanel(section){
  if (!encounterHere()) return;
  S.encPanel = section || null;
  closePopover(false);
  if (S.sheetHelpOpen) closeHelp();
  if (!vitalsColumn()){
    const was=S.vitalsOpen;
    S.vitalsOpen=true; S.vitalsFrom=S.section;
    syncVitals();
    if (!was) announce(`Encounter, Round ${Engine.encounterState(S.ch).round}`);
  }
  const dr=$("vdrawer"); if (!dr) return;
  const at = (S.encPanel && dr.querySelector(`[data-encsec="${S.encPanel}"] h3`)) || dr.querySelector("[data-enchead]");
  if (at) at.focus();
}
// Decision 359: Start is one commit; below 1280px it opens the panel on Round 1 (ENQ38).
function startEncounter(){
  const ch=S.ch; if (!ch) return;
  const dry=Engine.encounterStart(clone(ch)); if (!dry.ok){ notice(dry.why); return; }
  commit("encounter", "Started an encounter", ()=>{ Engine.encounterStart(ch); });
  openEncounterPanel();
}
function renderDrawer(skipStrip){
  const dr=$("vdrawer"), sc=$("vscrim");
  if (!dr) return;
  const pinned = S.screen==="sheet" && !!S.ch && vitalsPinned();
  document.body.classList.toggle("vitals-pinned", pinned);
  if (!skipStrip) renderStrip();   // Decision 335: crossing 1280px, Pin and Unpin move HP between the panel and the strip (renderMain draws it earlier, while the hit is still landing)
  const enc = encounterHere(), was = dr.classList.contains("encounter");
  dr.classList.toggle("encounter", enc);
  dr.setAttribute("aria-label", enc ? "Encounter" : "Vitals");
  if (was && !enc) S.vitalsOpen=false;   // the encounter ended (End, Log session, Undo): its bottom sheet goes with it
  if (S.act && S.act.where==="panel" && (!enc || S.act.owner!==S.ch)) S.act=null;
  if (S.screen==="sheet" && S.ch){
    // W47: Pin keeps its place as Unpin; an Unpin that closes the panel hands
    // focus to whatever opens it again.
    const held = enc && dr.contains(document.activeElement);
    const heldSec = held && document.activeElement.closest("[data-encsec]");
    keepPlace(dr, ()=>{
      dr.innerHTML = vitalsPanelHtml(S.ch);
      syncVitals();
    }, enc ? [] : ["#main [data-vitals-toggle]", "#main [data-vpop]"]);
    // A control in the panel that's gone, or greyed, leaves focus on its section's heading (else the panel's). When the panel itself
    // has left the screen (Unpin, a narrowed window), focus goes to what brings it back.
    if (held && (!dr.contains(document.activeElement) || !vitalsShown())
      && !takeFocus((heldSec && dr.querySelector(`[data-encsec="${heldSec.dataset.encsec}"] h3`)) || dr.querySelector("[data-enchead]"), true))
      vitalsHandBack();
    bindActControls(dr);
    if (enc){
      bindVitalControls(dr); bindWeaponControls(dr);
      dr.querySelectorAll("[data-popcast]").forEach(b=>b.onclick=()=>openCast({ pick:null, menu:true, returnTo:"#vdrawer [data-popcast]" }));
      dr.querySelectorAll("[data-encstats]").forEach(d=>d.ontoggle=()=>{ S.encStatsOpen=d.open; });
      // Decision 382: the fold's choice is read from the press, never `ontoggle`, which the fold opening itself fires too.
      dr.querySelectorAll("[data-encncihead]").forEach(s=>s.onclick=()=>{ if (S.encNci) S.encNci.open = !s.parentElement.open; });
      deathWatchPanel(dr);   // DD1: the dark over a phone's panel stops short of its head and bar
    }
    dr.querySelectorAll("[data-vitals-close]").forEach(b=>b.onclick=closeVitals);
    dr.querySelectorAll("[data-vitals-pin]").forEach(b=>b.onclick=()=>setVitalsPinned(!vitalsPinned()));
    dr.querySelectorAll("[data-vpop]").forEach(b=>b.onclick=()=>openVitalPopover(b.dataset.vpop, "#vdrawer"));
    if (sc) sc.onclick=closeVitals;
  } else if (S.screen==="wizard" && S.ch && S.vitalsOpen){
    // The wizard's rail, in the same flyout, from the narrow screen's
    // Vitals pill (Decision 161). No pin: wide enough to pin, the rail shows.
    dr.innerHTML = `<div class="dhead"><h2>Vitals</h2>
      <button class="dclose" data-vitals-close aria-label="Close vitals">✕</button></div>` + wizardRailHtml(S.ch);
    syncVitals();
    if (sc) sc.onclick=closeVitals;
    const x=dr.querySelector("[data-vitals-close]"); x.onclick=closeVitals; x.focus();
  } else {
    dr.innerHTML=""; closeVitals();
  }
}

// W47: a render that redraws the view it replaced keeps the keyboard's place
// (keepPlace, shared.js). A move to another tab, step or character doesn't:
// the step title, the lock's h1 and a modal set focus on purpose.
let lastView=null;
function sameView(){
  const v={ screen:S.screen, section:S.section, step:S.step, ch:S.ch, admin:S.admin };
  const same=!!lastView && Object.keys(v).every(k=>v[k]===lastView[k]);
  lastView=v;
  return same;
}
// The Encounters tab delegates its events to <main> (gm.js); every other screen that draws it lets them go.
function releaseMain(){
  const main=$("main");
  if (main) main.onclick=main.onchange=main.oninput=main.onsubmit=main.onkeydown=null;
}
function renderMain(){
  mainDraws++;
  // Decision 316: a beat is taken on every screen, so a commit made where nothing plays it can't replay on the next sheet.
  const beat=S.beats||null; S.beats=null; beatsNow=S.screen==="sheet" ? beat : null;
  paintDeath(beatsNow && beatsNow.death);   // DD1: the root's Dying attributes follow every screen, before anything is measured
  const app=$("app");
  if (app){ app.classList.toggle("sheet-mode", S.screen==="sheet"); app.classList.toggle("table-mode", S.screen==="table"); app.classList.toggle("home-mode", S.screen==="home"); app.classList.toggle("wizard-mode", S.screen==="wizard"); }
  keepPlace(document.querySelector("header.top"), renderTopChrome, ["[data-menu-toggle]"]);
  if (S.screen!=="sheet") renderStrip();   // a table's, Home's and the wizard's header has none (Decision 335)
  const same=sameView(), main=$("main");
  if (!same){ S.specAll=false; S.natAll=false; S.cpAll=null; S.demandsOpen=null; S.rankOpen=null; S.stepMore=null; }   // Decision 276: browser state, gone when the step is left
  // Decision 393: below 1280px the wizard's Help is a look from the step it opened on, as the sheet's is from its tab.
  if (S.screen==="wizard" && S.wizHelpOpen && !helpPinRoom() && S.helpFrom && S.helpFrom!==wizHelpContext()) S.wizHelpOpen=false;
  if (S.screen!=="table"){ releaseMain(); syncHelp(); }
  if (S.screen!=="wizard") wizForget();
  const fill = html => same ? keepPlace(main, ()=>{ main.innerHTML=html; }) : (main.innerHTML=html);
  if (S.screen==="home") return renderHome();
  if (S.screen==="table") return renderTable();   // gm.js (Decision 172)
  if (S.screen==="sheet"){
    S.section = normSection(S.section);
    if (S.section!=="notes"){ S.snOpen=S.snEdit=S.snNew=S.snHold=null; }   // the Notes tab's open note is view state: leaving the tab ends it (as GM mode's does)
    // W58: the flyout is a look from the tab it opened on; a move to another
    // tab closes it (Main has no toggle to hand focus back to).
    if (S.vitalsOpen && S.vitalsFrom!==S.section) S.vitalsOpen=false;
    // K1: Help's flyout is a look from the tab it opened on, as the vitals' is; a column follows the tab.
    if (S.sheetHelpOpen && !helpPinRoom() && S.helpFrom && S.helpFrom!==sheetHelpContext()) S.sheetHelpOpen=false;
    landedNow = S.landed || null; S.landed = null;     // W15: flash once
    issuedNow = !!S.issued; S.issued = false;          // W46: the TAG prints once
    const body = SHEET_RENDER[S.section] ? SHEET_RENDER[S.section]() : SHEET_RENDER.main();
    // Main carries its own condition strip; every other tab gets the vitals bar.
    const bar = S.section==="main" ? "" : sheetVitalsBar(S.ch, { strip: stripShown() });
    const banner = S.admin ? adminBannerHtml() : "";
    fill(bar + banner + body);
    renderStrip(true);   // after the body, before landedNow clears: a hit's flash and count reach the strip (Decision 316)
    landedNow = null; issuedNow = false;
    renderDrawer(true);
    bindMain(); bindSheet();
    syncHelp(); paintHelp();   // K1: after the drawer, so a column's swap with the pinned vitals is the last word
    refreshPopover(); refreshFocusedPicker();
    return;
  }
  closeVitals(); renderDrawer(); closePopover(false);   // a pinned panel goes with the sheet
  const st = STEPS[S.step];
  let h = stepHeader(st) + RENDER[st.id]();
  if (st.id!=="review") h += wizNav(st.id);
  const beats = wizBegin(main);   // before the swap: typing is read from where the keyboard is
  const draw = () => { main.innerHTML=h; paintNext(main); };
  if (same) keepPlace(main, draw); else draw();
  bindMain();
  wizPlay(main, beats);
  syncHelp(); paintHelp();
}

// Populates the print-only container (hidden on screen, styled by print.css)
// and hands off to the browser's native print dialog. `ch` is optional — pass
// none for the blank fillable template, reachable from Home with no character
// loaded at all. `layout` is which way up (PRINT_LAYOUTS); portrait unless given (Decision 418).
function fillPrintSheet(ch, layout){
  const el=$("printSheet"); if (!el) return false;
  el.innerHTML = renderPrintView(ch, layout);
  return true;
}
// True while print() is open from a button, which has already prepared the page: beforeprint then has nothing to do.
let printBusy=false;
// A phone's print() returns before the page is captured, so the way up asked for is remembered until the print is over: the
// browser's own Print after that is portrait again.
let printWay=null;
function holdPrintWay(layout){
  const types=["pointerdown","keydown"];
  const letGo=()=>{ printWay=null; window.removeEventListener("afterprint", letGo); for (const t of types) document.removeEventListener(t, letGo, true); };
  printWay=layout;
  window.addEventListener("afterprint", letGo);
  for (const t of types) document.addEventListener(t, letGo, true);
}
function printSheet(ch, layout){
  if (!fillPrintSheet(ch, layout)) return;
  holdPrintWay(layout);
  armPencilList(ch);
  printBusy=true;
  try { window.print(); } finally { printBusy=false; }
}
// Decision 416: after a character prints, what the paper leaves blank. Read once, when the print starts. It opens when the browser's
// print window closes, or on the next press or key where that never comes, once only, and waits for any other dialog to close.
let pencilOff=null, pencilWaiting=null;
function armPencilList(ch){
  if (pencilOff) pencilOff();
  pencilWaiting=null;
  if (!ch) return;
  const lines=Engine.pencilList(ch);
  if (!lines.length) return;
  const list={ who:charName(ch, ""), arch:Engine.archetypeContent(ch).name || "Archetype", lines };
  const types=["pointerup","keydown"];
  const off=()=>{ pencilOff=null; window.removeEventListener("afterprint", open); for (const t of types) document.removeEventListener(t, open, true); };
  const open=()=>{ off(); pencilWaiting=list; setTimeout(showPencilList, 0); };
  pencilOff=off;
  window.addEventListener("afterprint", open);
  for (const t of types) document.addEventListener(t, open, true);
}
function showPencilList(){
  const list=pencilWaiting;
  // Any dialog that's up, and a death prompt on its way (DD1), go first; closeModal comes back for this.
  if (!list || deathPending || document.querySelector("dialog[open]")) return;
  pencilWaiting=null;
  const pages={ front:"Front page", loadout:"Loadout", archetype:list.arch, chrome:"Cybernetics" };
  const groups=[];
  for (const l of list.lines){
    let g=groups.find(x=>x.page===l.page);
    if (!g) groups.push(g={ page:l.page, lines:[] });
    g.lines.push(l);
  }
  openModal({ title:"Pencil these in",
    html:`<p>These change in play, so they aren't printed. Pencil them onto ${list.who ? `${esc(list.who)}'s` : "your"} sheet.</p>` +
      groups.map(g=>`<h3 class="pencil-page">${esc(pages[g.page])}</h3><dl class="pencil-list">${g.lines.map(l=>`<div><dt>${esc(l.what)}</dt><dd>${esc(l.now)}</dd></div>`).join("")}</dl>`).join(""),
    foot:`<button type="button" class="btn primary" data-modalclose>Done</button>` });
}
function pencilAfterDialog(){ if (pencilWaiting) setTimeout(showPencilList, 0); }

// The CRANK skims' two pages (order SK4), in the same container. A phone's print() returns before the page is captured, so
// the pages are held until afterprint, or the next press or key if that never comes, and beforeprint leaves them be.
let printHeld=false;
function printSkims(){
  const el=$("printSheet"); if (!el) return;
  const letGo=()=>{
    printHeld=false; el.innerHTML="";
    window.removeEventListener("afterprint", letGo);
    for (const type of ["pointerdown","keydown"]) document.removeEventListener(type, letGo, true);
  };
  el.innerHTML=skimSheetHtml(); printHeld=true;
  window.addEventListener("afterprint", letGo);
  for (const type of ["pointerdown","keydown"]) document.addEventListener(type, letGo, true);
  try { window.print(); } catch (e) { letGo(); throw e; }
}
// The browser's own Print (Ctrl/⌘+P, the menu) prints what the page in front offers (Decision 329): the running sheet's
// character, a seat's read-only sheet's character, or a table page as it reads. Home and the wizard are left alone.
window.addEventListener("beforeprint", ()=>{
  if (printHeld || printBusy || document.body.classList.contains("table-print")) return;
  if (S.screen==="sheet" && S.ch){ fillPrintSheet(S.ch, printWay); armPencilList(S.ch); }
  else if (S.screen==="table" && S.table){
    const ch=seatSheetPrintCharacter();
    if (ch){ fillPrintSheet(ch); armPencilList(ch); }
    else { const ready=prepareTablePrint(); if (ready) ready.armTouch(); }
  }
});

function exportChar(){ return exportCharacter(S.ch, true); }
// The file a character saves as. A name with nothing a file can use is "character".
const exportFileName = c => (String(c.identity.name||"character").trim().replace(/[^\w\- ]+/g,"").replace(/\s+/g,"_")||"character") + ".shadows.json";
// Any character, not only the open one: the replace guard exports the saved
// character it's about to overwrite (B18).
// `open`: the file is the open tab's own copy (markExported leaves the entry alone when this tab isn't holding the newest).
function exportCharacter(ch, open){
  const c=Engine.buildExport(ch);
  markExported(intakeOf(c), open);
  const blob=new Blob([JSON.stringify(c,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url; a.download=exportFileName(c); a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  return a.download;
}

// ── Light/dark theme toggle (Decision 90) ─────────────────────────────
// theme-init.js already applied any stored choice before first paint; this
// just wires the button. The button is static markup in index.html (never
// wiped by renderTopChrome's per-screen re-renders), so a one-time listener
// is enough — no re-wiring on route change, unlike every other header button.
const THEME_KEY = "shadows.theme";
function wireThemeToggle(){
  const btn=$("themeToggle"); if (!btn) return;
  const current=()=>document.documentElement.getAttribute("data-theme")==="light" ? "light" : "dark";
  const sync=()=>btn.setAttribute("aria-pressed", current()==="light" ? "true" : "false");
  sync();
  btn.onclick=()=>{
    const next = current()==="light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try{ localStorage.setItem(THEME_KEY, next); }catch(e){}
    sync();
  };
}

// ── What's new (Decision 123) ────────────────────────────────────────
// The release notes, generated from CHANGELOG.md into SHADOWS_CHANGELOG by
// tools/changelog.mjs. SEEN_KEY holds the last version this browser was shown;
// a returning player on a newer build gets one quiet line on the home screen,
// never a window they have to close. A browser with no mark but other
// shadows.* keys used the app before the mark existed, so it counts as
// returning. One with nothing at all is a first visit: it's marked and told
// nothing.
const SEEN_KEY = "shadows.seenVersion";
let whatsNewFrom = null;   // null: nothing new · "": new, from before the mark · "x.y.z": new since then
function cmpVer(a, b){
  const x=String(a).split(".").map(Number), y=String(b).split(".").map(Number);
  for (let i=0;i<3;i++){ const d=(x[i]||0)-(y[i]||0); if (d) return d<0?-1:1; }
  return 0;
}
function initWhatsNew(){
  try{
    const seen=localStorage.getItem(SEEN_KEY);
    if (seen){ if (cmpVer(seen, APP_VERSION)<0) whatsNewFrom=seen; return; }
    for (let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if (k && k.indexOf("shadows.")===0){ whatsNewFrom=""; return; }
    }
    localStorage.setItem(SEEN_KEY, APP_VERSION);
  }catch(e){}
}
function markWhatsNewSeen(){
  whatsNewFrom=null;
  try{ localStorage.setItem(SEEN_KEY, APP_VERSION); }catch(e){}
  const slot=$("homenews"); if (slot) slot.innerHTML=whatsNewHomeHtml();
}
// The markdown marks the changelog keeps: **bold**, *emphasis*, `code`.
function changelogInline(s){
  return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}
const CL_MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function changelogDate(iso){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||""); if (!m) return "";
  return `${CL_MONTHS[+m[2]-1]} ${+m[3]}, ${m[1]}`;
}
// The kinds of change, in order (Decision 377); tools/changelog.mjs writes these keys into a sorted release's groups.
const CL_TYPES = [["new","New"],["improved","Improved"],["look","Look and feel"],["fixed","Fixed"]];
function changelogGroupHtml(g){
  const items=g.items||[], types=g.types;
  if (!types) return `<p class="wn-group">${esc(g.title)}</p><ul>${items.map(t=>`<li>${changelogInline(t)}</li>`).join("")}</ul>`;
  return `<p class="wn-group">${esc(g.title)}</p><ul class="wn-typed">${items.map((t,i)=>{
    const [k,name]=CL_TYPES.find(x=>x[0]===types[i]) || ["",""];
    return `<li>${k?`<span class="wn-chip wn-t-${k}"><span aria-hidden="true">${uiIcon("cl_"+k)}</span>${name}</span> `:""}<span class="wn-line">${changelogInline(t)}</span></li>`;
  }).join("")}</ul>`;
}
function changelogCountsHtml(r){
  const all=(r.groups||[]).flatMap(g=>(g.items||[]).map((_,i)=>(g.types||[])[i]));
  if (!all.some(t=>CL_TYPES.some(x=>x[0]===t))) return "";
  return `<span class="wn-counts">${CL_TYPES.map(([k,name])=>{ const n=all.filter(t=>t===k).length;
    return n ? `<span class="wn-count wn-t-${k}"><span aria-hidden="true">${uiIcon("cl_"+k)}</span>${n} ${name.toLowerCase()}</span>` : ""; }).filter(Boolean).join(" ")}</span>`;
}
function whatsNewHtml(){
  const rels=Array.isArray(window.SHADOWS_CHANGELOG) ? window.SHADOWS_CHANGELOG : [];
  if (!rels.length) return `<p class="step-note">No release notes in this copy.</p>`;
  // New since the last visit: everything past the mark, or just the latest
  // when the visit predates the mark and there's nothing to measure from.
  const isNew = (r, i) => whatsNewFrom===null ? false
    : whatsNewFrom==="" ? i===0 : cmpVer(r.version, whatsNewFrom)>0 && cmpVer(r.version, APP_VERSION)<=0;
  const anyNew = rels.some(isNew);
  return `<div class="whatsnew">${rels.map((r,i)=>{
    const fresh=isNew(r,i), open=fresh || (!anyNew && i===0);
    return `<details class="wn-rel"${open?" open":""}>
      <summary><span class="wn-ver">${esc(r.version)}</span>${r.date?`<span class="wn-date">${esc(changelogDate(r.date))}</span>`:""}${fresh?`<span class="wn-new">Unread</span>`:""}${changelogCountsHtml(r)}</summary>
      ${(r.intro||[]).map(p=>`<p class="wn-intro">${changelogInline(p)}</p>`).join("")}
      ${(r.items||[]).length?`<ul>${r.items.map(t=>`<li>${changelogInline(t)}</li>`).join("")}</ul>`:""}
      ${(r.groups||[]).map(changelogGroupHtml).join("")}
    </details>`;
  }).join("")}</div>`;
}
function openWhatsNew(){
  openModal({ title: "What's new", html: whatsNewHtml(), returnTo: "[data-whatsnew]" });
  markWhatsNewSeen();
}
function whatsNewHomeHtml(){
  if (whatsNewFrom!==null) return `<div class="wn-note" role="status"><span>Updated to <b>${esc(APP_VERSION)}</b>.</span>
      <button class="btn sm" data-whatsnew>See what changed</button>
      <button class="wn-x" data-whatsnew-dismiss aria-label="Dismiss">×</button></div>`;
  return `<button class="wn-link" data-whatsnew>What's new in ${esc(APP_VERSION)}</button>`;
}

// ── Footer (registry / version chrome, collapsible) ──────────────────
const FOOTER_KEY = "shadows.footer";
function footerCollapsed(){ try{ return localStorage.getItem(FOOTER_KEY)!=="open"; }catch(e){ return true; } }
function renderFooter(){
  const f=$("footer"); if (!f) return;
  const collapsed = footerCollapsed();
  f.classList.toggle("collapsed", collapsed);
  f.innerHTML = `<span class="fmeta">NYTE CITY REGISTRY · GET DANGEROUS GAMES · app <b>${esc(APP_VERSION)}</b> <button class="flink" data-whatsnew>What's new</button> · data <b>${esc(D.meta.gamedataVersion)}</b> · ${esc(D.meta.rulesetVersion)}</span>
    <button class="ftoggle" data-ftoggle>${collapsed?"GDG ▴":"Hide ▾"}</button>`;
  f.querySelector("[data-ftoggle]").onclick=()=>{
    const nowCollapsed = !f.classList.contains("collapsed");
    f.classList.toggle("collapsed", nowCollapsed);
    try{ localStorage.setItem(FOOTER_KEY, nowCollapsed?"closed":"open"); }catch(e){}
    f.querySelector("[data-ftoggle]").textContent = nowCollapsed?"GDG ▴":"Hide ▾";
  };
}

// ── Boot ─────────────────────────────────────────────────────────────
function boot(){
  if (!window.SHADOWS_DATA){
    $("main").innerHTML = `<div class="home-hero"><h1>This sheet is missing a file</h1>
      <p>Put <span style="font-family:var(--mono)">shadows-data.js</span> back in the folder beside this page, then reload.</p></div>`;
    return;
  }
  applyFeatureQuery(location.search);   // before the first render (Decision 173)
  initWhatsNew();
  migrateLegacySlots();
  // Crossing 1280px moves a pinned panel in or out of the page.
  if (window.matchMedia){ const mq=window.matchMedia(PIN_MEDIA), re=()=>{ if (S.screen==="sheet") renderDrawer(); };
    if (mq.addEventListener) mq.addEventListener("change", re); else if (mq.addListener) mq.addListener(re); }
  // A turned phone crosses 640px: the wizard's filter hint follows.
  if (window.matchMedia){ const mq=window.matchMedia("(min-width:640px)"), re=()=>document.querySelectorAll("#main [data-longhint]").forEach(i=>{ i.placeholder=filterHint(i.dataset.longhint); });
    if (mq.addEventListener) mq.addEventListener("change", re); else if (mq.addListener) mq.addListener(re); }
  renderFooter();
  wireThemeToggle();
  bindPinEdge();
  // The sticky header is two rows on the sheet and one elsewhere, so a
  // sticky jump bar (W22) reads its real height rather than --header-h.
  const hdr=document.querySelector("header.top"), nav=$("topnav");
  if (hdr){
    const setH=()=>{ document.documentElement.style.setProperty("--hdr-live", hdr.offsetHeight+"px"); if (nav) tabRowFades(nav); };
    setH();
    // border-box: the wizard's header is padded less than Home's on a phone, which leaves the content box as it was.
    if (window.ResizeObserver) new ResizeObserver(setH).observe(hdr, { box:"border-box" });
  }
  // The wizard's narrow rail line and the fixed footer are measured the same
  // way: step 7's jump bar sticks under the line, and Back/Continue sit clear
  // of the footer (Decision 161).
  [["vitals","--vstrip-live"],["footer","--ftr-live"]].forEach(([id,prop])=>{
    const el=$(id); if (!el) return;
    const set=()=>document.documentElement.style.setProperty(prop, el.offsetHeight+"px");
    set();
    if (window.ResizeObserver) new ResizeObserver(set).observe(el, { box:"border-box" });
  });
  // A GM's open hit form pins its result at the bottom, so the undo toast is placed again as the page or the form moves (HF1).
  let toastDue=0;
  const placeToast=()=>{ if (!toastDue) toastDue=requestAnimationFrame(()=>{ toastDue=0; toastAboveFoot(); }); };
  ["scroll","click","input","change","transitionend","animationend"].forEach(type=>document.addEventListener(type, placeToast, { capture:true, passive:true }));
  window.addEventListener("resize", placeToast);
  // The sheet's sideways rows (W45) re-check their fades when the window
  // changes width.
  window.addEventListener("resize", ()=>document.querySelectorAll("#main .scroll-row").forEach(tabRowFades));
  // A plain mouse wheel scrolls the tab row sideways, until it can't.
  if (nav){
    nav.addEventListener("scroll", ()=>tabRowFades(nav), { passive:true });
    wheelSideways(nav);
  }
  // K4: from 1280px the page's box has a scrollbar of its own; the fixed footer clears it (--sbw in the CSS). 0 where the window scrolls.
  const sbw=()=>{ const app=$("app"); document.documentElement.style.setProperty("--sbw", (app && app.offsetWidth ? Math.max(0, app.offsetWidth-app.clientWidth) : 0) + "px"); };
  sbw(); window.addEventListener("resize", sbw); if (window.ResizeObserver && $("app")) new ResizeObserver(sbw).observe($("app"));
  const closeMenu=()=>{ const m=$("hdrmenu"); if (m && !m.hidden){ m.hidden=true; const a=$("hdractions"), kb=a&&a.querySelector("[data-menu-toggle]"); if(kb) kb.setAttribute("aria-expanded","false"); } };
  document.addEventListener("keydown", e=>{
    // W58: Esc closes one layer. A modal or a popover handles its own Esc
    // first (the popover's is on this same document, the modal's before it).
    if (e.key==="Escape"){
      const layer = e.defaultPrevented || popState || document.querySelector("dialog.modal[open]");
      if (!layer && S.vitalsOpen) closeVitals();
      const menu=$("hdrmenu");
      if (!layer && !(menu && !menu.hidden) && helpEscCloses()) closeHelp();   // a table's Help (Decision 278): one layer at a time
      // W174: with focus inside the menu, Esc hands it back to ⋮ (the next Tab carries on from there). Only Esc does:
      // an outside click closes the same menu and must leave focus where the click put it.
      const focusWasInMenu = !layer && menu && !menu.hidden && menu.contains(document.activeElement);
      closeMenu();
      if (focusWasInMenu){ const kb=document.querySelector("#hdractions [data-menu-toggle]"); if (kb) kb.focus(); }
    }
  });
  document.addEventListener("click", e=>{ const a=$("hdractions"); if (a && !a.contains(e.target)) closeMenu(); });
  // What's new opens from the home screen, the sheet's menu and the footer.
  document.addEventListener("click", e=>{
    const t=e.target.closest && e.target.closest("[data-whatsnew],[data-whatsnew-dismiss]"); if (!t) return;
    const inMenu=!!t.closest("#hdrmenu");
    closeMenu();
    // The clicked item is hidden by now, so the box would hand focus back to nothing: ⋮ is what opened it.
    if (inMenu){ const kb=document.querySelector("#hdractions [data-menu-toggle]"); if (kb) kb.focus(); }
    if (t.hasAttribute("data-whatsnew")) openWhatsNew(); else markWhatsNewSeen();
  });
  bindStaleBanner();   // shared.js: another tab's writes (Decision 325)
  renderHome();
}
boot();
/*UI-END*/
