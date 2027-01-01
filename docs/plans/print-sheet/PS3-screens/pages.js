// PS3's prototype: it loads after the app's own scripts and replaces the print renderers the order changes. A mock to build
// towards, not code to paste. Everything here reads the real engine, so the numbers are the sheet's own.

// ── What the order asks the engine for ──────────────────────────────
// The sum, in the parts a page prints. `synergy.counts` is false on an untrained Skill, whose check leaves it out.
Engine.skillSum = (ch, id) => {
  const l = Engine.skillLine(ch, id), b = l.breakdown;
  return { total:l.checkBonus, kickers:l.kickers, trained:l.trained, primary:b.primary, synergy:{ ...b.synergy, counts:l.trained }, rank:b.rank,
    mods:(b.pain||0) + (b.conditions||0) + (b.form||0) + (b.traits||0) };
};
// The ladder: a rung for each Milestone to 50 (or to the next one past what's reached), what was taken on each, then the extras.
Engine.milestoneLadder = ch => {
  const r = D.milestones.rules, st = ch ? Engine.milestoneState(ch) : null, mp = st ? st.mp : 0;
  const top = Math.max(50, mp), rungs = [];
  for (const [kind, first, every] of [["minor", r.minorFirstAt, r.minorEvery], ["major", r.majorFirstAt, r.majorEvery]])
    for (let at = first, i = 0; at <= top; at += every, i++) rungs.push({ kind, at, i });
  rungs.sort((a, b) => a.at - b.at);
  const all = [...(D.milestones.majorGeneral||[]), ...D.archetypes.flatMap(a => Array.isArray((a.growth||{}).majorMilestones) ? a.growth.majorMilestones : [])];
  const entry = (kind, t) => {
    if (!t) return null;
    const m = kind==="minor" ? D.milestones.minorShared.find(x=>x.id===t.id) : t.custom ? t : all.find(x=>x.id===t.id);
    return { name:((m&&m.name)||t.id) + (kind==="major" && t.power && m && m.choice ? ` (${powerNameOf(ch, t.power)})` : ""), text:kind==="major" && m ? [m.benefit, ...(m.details||[]), m.playerNote].filter(Boolean).join(" ") : "" };
  };
  const taken = { minor:st ? st.minorTaken : [], major:st ? st.majorTaken : [] }, used = { minor:0, major:0 };
  for (const g of rungs) if (g.at <= mp && taken[g.kind][g.i]) { g.taken = entry(g.kind, taken[g.kind][g.i]); used[g.kind]++; }
  const extras = ["minor","major"].flatMap(k => taken[k].slice(used[k]).map(t => ({ kind:k, at:null, taken:entry(k, t) })));
  return { rungs, extras };
};

// ── How much a page holds ───────────────────────────────────────────
// Nothing can be measured where the sheet is built, so a list's length is worked out from its words: each row's lines, wrapped at
// the column's width in each layout, in units of one 24px row. A page takes what fits BOTH ways up, so the HTML is the same.
const UNIT = 24;
const EM = c => /[iljtfrI.,'’|!:;()\[\] ·]/.test(c) ? .33 : /[MW@%—]/.test(c) ? 1.02 : /[mw]/.test(c) ? .9 : /[A-Z0-9+−–&#]/.test(c) ? .67 : .57;
const pTextWidth = (s, size) => [...s].reduce((n, c) => n + EM(c), 0) * size;
function pWrap(s, width, size){
  let lines = 0;
  for (const para of String(s==null ? "" : s).split("\n")){
    let x = 0; lines++;
    for (const word of para.split(" ")){
      const w = pTextWidth(word, size), sp = x ? EM(" ") * size : 0;
      if (x && x + sp + w > width){ lines++; x = 0; } else x += sp;
      if (w > width){ lines += Math.ceil(w / width) - 1; x = w % width; } else x += w;
    }
  }
  return lines;
}
// A line of a cell's text is 11px, with 3px of air above and 2 below, so two lines make a row of 27px.
const pUnits = lines => Math.max(1, (lines * 11 + 5) / UNIT);
// Joined with " · ", a part drops its own full stop, and the last one keeps it.
const pJoin = parts => parts.filter(Boolean).map((p, i, all)=>i<all.length-1 ? String(p).replace(/\.$/, "") : p).join(" · ");
const costBoth = f => ({ port:f("port"), land:f("land") });
const W_COLS = ["name","attack","damage","range","rof","capacity","what"], G_COLS = ["name","type","notes"], T_COLS = ["name","rank","text"];
// Each column's words' width in px, as print.css draws it.
const COLW = {
  port:{ weapons:[152,90,86,64,34,58,178], gear:[227,249,234], armor:[740], traits:[142,30,538], traits2:[142,30,538] },
  land:{ weapons:[194,98,98,76,42,72,322], gear:[151,166,156], armor:[440], traits:[134,30,450], traits2:[112,30,300] },
};
const rowCost = (r, cols, key) => costBoth(l => pUnits(Math.max(...cols.map((c, i) => pWrap(r[c], COLW[l][key][i], 10.5)))));
const headCost = (r, key) => costBoth(l => pUnits(pWrap(`${r.heading} ${r.note||""}`, COLW[l][key].reduce((a,b)=>a+b), 10.5)));

// Fill pages from several lists. `fits(used)` says whether these amounts go on one page, both ways up. Each list takes its next row in turn.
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
      if (!fits(next, pages.length) && !first){ open[k] = false; return; }   // one row always goes on, or a huge one would never print
      first = false; page[k].push(it.row); used[k] = next[k]; at[k]++;
    });
    pages.push({ page, used });
  } while (lists.some((l, k)=>at[k]<l.length));
  return pages;
}
// Blank rows: the larger of the two layouts' numbers, and print.css hides the rest.
const blanks = (port, land, draw) => Array.from({ length:Math.max(0, Math.floor(port+.01), Math.floor(land+.01)) }, (_, i)=>draw((i>=Math.floor(port+.01) ? " p-xport" : "") + (i>=Math.floor(land+.01) ? " p-xland" : ""))).join("");

// ── Skills ──────────────────────────────────────────────────────────
const sgn = n => bonusText(n, "");
function p3SkillTable(ch, skills){
  const stat = id => D.stats.find(s=>s.id===id) || {};
  const ids = s => { const l = ch ? Engine.skillLine(ch, s.id).breakdown : null; return l ? [l.primary.id, l.synergy.id] : [s.primaryStat, s.synergyStat]; };
  const num = (id, v, cls) => `<td class="p-snum${cls||""}">${pBadge(id, stat(id).group)}<span>${v==null?"":esc(v)}</span></td>`;
  return `<table class="p-table p-sum"><thead><tr><th>Skill</th><th>TOTAL</th><th>Primary</th><th>Synergy</th><th>Rank</th><th>Mods</th></tr></thead><tbody>` + skills.map(s=>{
    const x = ch ? Engine.skillSum(ch, s.id) : null, [pri, syn] = ids(s), dice = x ? x.kickers.map(k=>`+${k.die}`).join(" ") : "";
    return `<tr><td>${esc(s.name)}</td><td class="p-tot">${x && x.trained ? esc(sgn(x.total)) + (dice ? `<small>${esc(dice)}</small>` : "") : ""}</td>` +
      num(pri, x && x.primary.value) + num(syn, x && x.synergy.counts ? sgn(x.synergy.mod) : null) +
      `<td class="num">${x && x.rank ? esc(x.rank) : ""}</td><td class="num">${x ? esc([x.mods ? sgn(x.mods) : "", dice].filter(Boolean).join(" ")) : ""}</td></tr>`;
  }).join("") + `</tbody></table>`;
}
function pSkillsPage3(ch){
  const cat = (id, name, foot) => pCard(`${name} Skills`, p3SkillTable(ch, D.skills.filter(s=>s.category===id)) + (foot||""), `p-k-${id}`);
  const man = D.skills.filter(s=>(s.maneuvers||[]).length).map(s=>`<div class="p-field p-man"><span class="p-label">Maneuvers:</span>${
    pLine(ch ? Engine.maneuverChecks(ch, s.id).map(m=>`${m.name} ${sgn(m.check)}`).join(" · ") : null)}</div>`).join("");
  const timer = `<div class="p-timer">${pLine(null)}${pLine(null)}</div>`;
  const track = pCard("Timers", `<div class="p-timers">${`<div class="p-timer p-thead"><b>What</b><b>Rounds left</b></div>`.repeat(2)}${timer.repeat(4)}</div>`, "p-k-track");
  return cat("combat", "Combat", man + `<p class="p-note p-synnote">Untrained? Roll your Primary, plus any Mods.</p>`) + cat("general", "General") + cat("utility", "Utility") +
    `<div class="p-k-side">${pConditionHelp(ch)}${track}</div>`;
}

// ── Loadout ─────────────────────────────────────────────────────────
const LOAD = { port:{ room:31, w:9, a:8 }, land:{ room:25, w:9 } };   // units to share between the three cards, and what a blank gives Weapons and Armor
const shots = l => l.rounds && l.rounds.max!=null ? `__ / ${l.capacity}` : null;
function p3Weapons(ch){
  if (!ch) return [];
  const carried = pCarriedRows(ch), lines = ch.weapons.map((e,i)=>Engine.weaponLine(ch,i)).filter(Boolean);
  carried.forEach((r, i)=>{ const s = lines[i] && !lines[i].custom && shots(lines[i]); if (s) r.capacity = s; });
  return pNaturalRows(ch).concat(pOwnWeaponRows(ch), pChromeRows(ch), carried).map(r=>({ ...r, what:pJoin([r.features, r.notes]) }));
}
const p3Armor = ch => !ch ? [] : pArmorRows(ch).map((r, i)=>{
  const p = Engine.armorState(ch).pieces[i];
  return { ...r, integrity:r.integrity.replace("__", "____"), feats:pJoin([[...new Set([...(p.features||[]), ...(p.upgrades||[])])].join(", "), ch.armor[p.index] && ch.armor[p.index].notes]) };
});
const cell = (r, c, cls) => `<td class="${[cls, r.cls && r.cls[c]].filter(Boolean).join(" ")}">${pLine(r[c])}</td>`;
function pLoadoutPages(ch){
  const item = (key, cols) => r => ({ row:r, cost:r.heading!=null ? headCost(r, key) : rowCost(r, cols, key) });
  const W = p3Weapons(ch).map(item("weapons", W_COLS)), G = (ch ? pGearRows(ch) : []).map(item("gear", G_COLS));
  const A = p3Armor(ch).map(r=>({ row:r, cost:costBoth(l=>1 + pUnits(pWrap(r.feats, COLW[l].armor[0] - 60, 10.5))) }));
  const fits = ([w, a, g]) => w.port + Math.max(2, a.port) + Math.max(1, g.port) <= LOAD.port.room && w.land + Math.max(2, a.land, g.land) <= LOAD.land.room;
  return pFill([W, A, G], fits).map(({ page:[w, a, g], used:[uw, ua, ug] })=>{
    const P = LOAD.port, L = LOAD.land, even = n => Math.floor(n/2)*2;
    const wp = Math.max(uw.port, Math.min(P.w, P.room - Math.max(2, ua.port) - Math.max(1, ug.port))), wl = Math.max(uw.land, Math.min(L.w, L.room - Math.max(2, ua.land, ug.land)));
    const ap = Math.max(ua.port, Math.min(P.a, P.room - wp - Math.max(1, ug.port))), al = L.room - wl;
    const empty = (n, cls) => `<tr class="p-blank${cls}">${"<td></td>".repeat(n)}</tr>`;
    const weapons = `<table class="p-table p-wtable"><thead><tr>${["Weapon","Check","Damage","Range","RoF","Shots","Features and notes"].map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>` +
      w.map(r=>r.heading!=null ? `<tr class="p-cat"><td colspan="7">${esc(r.heading)}${r.note?`<span class="p-small">${esc(r.note)}</span>`:""}</td></tr>`
        : `<tr>${W_COLS.map(c=>cell(r, c)).join("")}</tr>`).join("") + blanks(wp-uw.port, wl-uw.land, c=>empty(7, c)) + `</tbody></table>`;
    const piece = (r, cls) => `<tbody class="p-piece${cls||""}"><tr>${["name","worn","prot","res","integrity"].map(c=>cell(r, c)).join("")}</tr><tr><td colspan="5"><span class="p-label">Features:</span> ${esc(r.feats||"")}</td></tr></tbody>`;
    const armor = `<table class="p-table p-atable"><thead><tr>${["Armor","Worn","PROT","RES","DUR now / max"].map(x=>`<th>${x}</th>`).join("")}</tr></thead>` +
      a.map(r=>piece(r)).join("") + blanks(even(ap-ua.port)/2, even(al-ua.land)/2, c=>piece({}, c)) + `</table>`;
    const gear = `<table class="p-table p-gtable"><thead><tr>${["Item","Kind and count","Notes"].map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>` +
      g.map(r=>`<tr>${G_COLS.map(c=>cell(r, c)).join("")}</tr>`).join("") + blanks(P.room-wp-ap-ug.port, L.room-wl-ug.land, c=>empty(3, c)) + `</tbody></table>`;
    return pCard("Weapons", weapons, "p-l-weapons") + `<div class="p-l-two">${pCard("Armor", armor, "p-l-armor")}${pCard("Gear", gear, "p-l-gear")}</div>`;
  });
}

// ── Traits and Milestones ───────────────────────────────────────────
const TRAITS = { first:{ port:{ room:22, a:11 }, land:{ room:26, a:14 } }, more:{ port:{ room:34, a:17 }, land:{ room:27 } } };   // `more` stands side by side in landscape
function p3Traits(ch, kind){
  const list = ch ? (ch[kind+"s"]||[]) : [], find = kind==="advantage" ? Engine.advById : Engine.disById;
  return list.map(x=>({ name:(find(x.id)||{name:x.id}).name, rank:x.rank||1, text:pJoin([...Engine.effectTagsFor(kind, x.id, x).map(t=>t.text), x.notes]) }));
}
// In portrait the ladder sits above the traits, two columns of five, so long Majors take rows from them.
function pLadderExtra(rungs){
  const h = g => Math.max(40, g.taken ? pWrap(`${g.taken.name} ${g.taken.text}`, 300, 9.8) * 10.5 + 8 : 0), half = Math.ceil(rungs.length/2), sum = l => l.reduce((n, g)=>n + h(g), 0);
  return Math.max(0, Math.ceil((Math.max(sum(rungs.slice(0, half)), sum(rungs.slice(half))) - 200) / UNIT));
}
function pTraitsPages(ch, blankMore){
  const list = kind => p3Traits(ch, kind).map(row=>({ row, cost:costBoth(l=>Math.max(rowCost(row, T_COLS, "traits")[l], 1)), cost2:rowCost(row, T_COLS, "traits2") }));
  const A = list("advantage"), B = list("disadvantage");
  // A row's height isn't the same on the two pages, so the first page is filled, then the rest with the second's widths.
  const lad = Engine.milestoneLadder(ch), tall = pLadderExtra(lad.rungs.slice(0, 10).concat(lad.extras)), R1 = { port:{ ...TRAITS.first.port, room:TRAITS.first.port.room - tall }, land:TRAITS.first.land };
  const fitsFirst = ([a, b]) => ["port","land"].every(l=>Math.max(1, a[l]) + Math.max(1, b[l]) <= R1[l].room);
  const fitsMore = ([a, b]) => Math.max(1, a.port) + Math.max(1, b.port) <= TRAITS.more.port.room && Math.max(a.land, b.land) <= TRAITS.more.land.room;
  const first = pFill([A, B], fitsFirst)[0], rest = [A.slice(first.page[0].length), B.slice(first.page[1].length)].map(x=>x.map(i=>({ row:i.row, cost:i.cost2 })));
  const more = rest.some(x=>x.length) ? pFill(rest, fitsMore) : [];
  const card = (label, rows, port, land) => pCard(label, `<table class="p-table p-ttable"><thead><tr><th>Name</th><th>Rank</th><th>What it does</th></tr></thead><tbody>` +
    rows.map(r=>`<tr>${cell(r, "name")}${cell(r, "rank", "num")}${cell(r, "text")}</tr>`).join("") + blanks(port, land, c=>`<tr class="p-blank${c}"><td></td><td></td><td></td></tr>`) + `</tbody></table>`);
  const pair = ({ page:[a, b], used:[ua, ub] }, R, side) => {
    const ap = Math.max(ua.port, Math.min(R.port.a, R.port.room - Math.max(1, ub.port))), al = side ? R.land.room : Math.max(ua.land, Math.min(R.land.a, R.land.room - Math.max(1, ub.land)));
    return `<div class="p-t-two${side?" p-t-side":""}">${card("Advantages", a, ap-ua.port, al-ua.land)}${card("Disadvantages", b, R.port.room-ap-ub.port, (side ? R.land.room : R.land.room-al)-ub.land)}</div>`;
  };
  const rung = g => `<li class="p-rung p-${g.kind}"><span class="p-at"><svg viewBox="0 0 100 88" aria-hidden="true"><path d="M26 2H74L98 44L74 86H26L2 44Z"/></svg><b>${g.at==null?"+":g.at}</b></span>` +
    `<div>${g.taken ? `<b>${esc(g.taken.name)}</b>${g.taken.text?` ${esc(g.taken.text)}`:""}` : ""}</div></li>`;
  const ladder = (rungs, extras) => pCard("Milestones", `<p class="p-key"><span class="p-minor"><svg viewBox="0 0 100 88"><path d="M26 2H74L98 44L74 86H26L2 44Z"/></svg>Minor</span><span class="p-major"><svg viewBox="0 0 100 88"><path d="M26 2H74L98 44L74 86H26L2 44Z"/></svg>Major</span>${extras.length?`<span>+ from a trait or your GM</span>`:""}</p><ul class="p-ladder">${rungs.concat(extras).map(rung).join("")}</ul>`, "p-t-ladder");
  if (blankMore) return [{ kind:"traitsmore", html:pair({ page:[[],[]], used:[{port:0,land:0},{port:0,land:0}] }, TRAITS.more, true) }];
  const pages = [{ kind:"traits", html:ladder(lad.rungs.slice(0, 10), lad.extras) + pair(first, R1) }];
  for (let i = 10; i < lad.rungs.length; i += 10){
    const nx = more.length ? null : { page:[[],[]], used:[{port:0,land:0},{port:0,land:0}] };
    pages.push({ kind:"traits", html:ladder(lad.rungs.slice(i, i+10), []) + pair(nx || { page:[[],[]], used:[{port:0,land:0},{port:0,land:0}] }, TRAITS.first) });
  }
  return pages.concat(more.map(m=>({ kind:"traitsmore", html:pair(m, TRAITS.more, true) })));
}

// ── Notes ───────────────────────────────────────────────────────────
const NOTES = { first:{ port:25, land:17 }, more:{ port:37, land:28 }, width:{ port:736, land:976 } };   // ruled lines, 24px apart, one line of text on each
function p3NoteBlocks(ch){
  const out = [], cards = ch && Array.isArray(ch.noteCards) ? ch.noteCards.filter(n=>n && typeof n==="object") : [];
  if (cards.length){
    const groups = Engine.noteGroups(cards, [], { by:"category" }), heads = groups.length>1 || groups[0].title!==null;
    for (const g of groups){
      if (heads) out.push({ cls:"p-nh", text:g.title===null ? "No category" : g.title });
      for (const n of g.notes){
        out.push({ cls:"p-nt", text:noteName(n) + (Array.isArray(n.tags) && n.tags.length ? ` (${n.tags.join(", ")})` : "") });
        for (const p of String(n.text||"").split("\n")) if (p.trim()) out.push({ cls:"", text:p });
      }
    }
  }
  if (ch && ch.notes) for (const p of String(ch.notes).split("\n")) out.push({ cls:"", text:p });
  for (const b of out) b.text = b.text.replace(/\S{60}(?=\S)/g, "$& ");   // one endless word still breaks
  return out;
}
function pNotesPages(ch){
  const blocks = p3NoteBlocks(ch), pages = [];
  const size = t => costBoth(l=>pWrap(t, NOTES.width[l], 12.5));
  let i = 0;
  do {
    const R = pages.length ? NOTES.more : NOTES.first, used = { port:0, land:0 }, here = [];
    while (i < blocks.length){
      const b = blocks[i], c = size(b.text), ok = x => used.port + x.port <= R.port && used.land + x.land <= R.land;
      const nextToo = b.cls && blocks[i+1] ? { port:c.port+1, land:c.land+1 } : c;   // a heading isn't left alone at the foot
      if (ok(nextToo)){ here.push(b); used.port += c.port; used.land += c.land; i++; continue; }
      if (b.cls && here.length) break;
      // Too long for what's left: it breaks at a word.
      const words = b.text.split(" "); let n = words.length;
      while (n > 0 && !ok(size(words.slice(0, n).join(" ")))) n--;
      if (!n && here.length) break;
      n = Math.max(1, n); here.push({ cls:b.cls, text:words.slice(0, n).join(" ") });
      if (n < words.length) blocks[i] = { cls:b.cls, text:words.slice(n).join(" ") }; else i++;
      break;
    }
    const lined = `<div class="p-lined"><div class="p-nrules" aria-hidden="true">${"<i></i>".repeat(Math.max(R.port, R.land))}</div><div class="p-ntext3">${here.map(b=>`<p class="${b.cls}">${esc(b.text)||"&nbsp;"}</p>`).join("")}</div></div>`;
    pages.push((pages.length ? "" : pCard("Sketches and Maps", "", "p-n-sketch")) + pCard("Notes", lined, "p-n-lined"));
  } while (i < blocks.length);
  return pages;
}

// ── Health Levels, on the front page ────────────────────────────────
// Massive counts Health Levels (each one is gone); Withering counts HP (the part of your damage that won't regenerate).
// B's M goes in the next level, since a level lost to Massive counts toward Pain like an emptied one. For a character whose Pain is Withering's
// alone it doesn't, so there it goes in the last.
// A: a box for each. B: Massive is an M in the Health Level it takes, as the live track crosses them out, and only Withering needs a box.
function p3Health(front, way){
  const hb = front.querySelector(".p-hb"), only = front.querySelector(".p-c-health .p-only");
  const box = (l, cls) => `<div class="${cls}">${pLine(null)}<span class="p-label">${l}</span></div>`;
  hb.insertAdjacentHTML("beforeend", (way==="A" ? box("Massive (HL)", "p-h-mass") : "") + box("Withering (HP)", "p-h-with"));
  front.querySelector(".p-c-health").classList.add("p-h"+way);
  if (way==="B") front.querySelector(".p-hx").insertAdjacentHTML("beforeend", `<p class="p-hkey"><b>Massive:</b> write M in the ${only ? "last" : "next"} level. It's gone.</p>`);
}

// ── The sheet ───────────────────────────────────────────────────────
function p3Page(kind, lay, body, ch, name, corner){
  return `<div class="p-page p-${kind} ${corner?"p-corner":"p-strip"} ${lay}">${pHead(ch, name)}${body}</div>`;
}
window.PS3 = true;
const was = renderPrintView;
renderPrintView = function(ch, layout){
  const old = document.createElement("div"); old.innerHTML = was(ch, layout);
  const rested = ch ? Engine.restedCopy(ch) : null, lay = PRINT_LAYOUTS[layout] ? PRINT_LAYOUTS[layout].cls : "p-port";
  if (window.PS3_EXT) return p3Page("traitsmore", lay, pTraitsPages(null, true)[0].html, null, "Advantages and Disadvantages");
  if (window.PS3_HEALTH!=="off") p3Health(old.querySelector(".p-front"), window.PS3_HEALTH || "B");
  const keep = sel => { const e = old.querySelector(sel); return e ? e.outerHTML : ""; };
  const nth = (name, i) => i ? `${name}, page ${i+1}` : name;
  return keep(".p-front") + p3Page("skills3", lay, pSkillsPage3(rested), rested, "Skills", true) +
    pLoadoutPages(rested).map((h, i)=>p3Page("loadout3", lay, h, rested, nth("Loadout", i))).join("") +
    pTraitsPages(rested).map((p, i)=>p3Page(p.kind, lay, p.html, rested, nth("Traits and Milestones", i), p.kind==="traits")).join("") +
    pNotesPages(rested).map((h, i)=>p3Page("notes3", lay, h, rested, nth("Notes", i))).join("") + keep(".p-cyber") + keep(".p-arch");
};
