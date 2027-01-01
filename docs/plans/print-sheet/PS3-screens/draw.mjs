// PS3's prototype, printed: node docs/plans/print-sheet/PS3-screens/draw.mjs <folder for the PDFs> [case,case]
// Run it from the repo's root. Each case prints both ways up through the real app with pages.js and pages.css on top, and the
// printout says each page's height, its foot, and any card that's over, overlapping or cut. MAIN=1 prints what the app prints now.
// HEALTH=A draws the other Health Levels card.
import { pathToFileURL } from "node:url"; import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const S = import.meta.dirname, OUT = process.argv[2], only = process.argv[3], R = process.cwd(), u = p => pathToFileURL(p).href;
const { loadEngine } = await import(u(R + "/tests/harness.mjs")); const { Engine, D } = loadEngine();
const kit = await import(u(R + "/tests/ps1kit.mjs")); const sub = kit.subjectOf(Engine, D), ps1 = kit.ps1Kit(Engine, D, sub);
const { launch } = await import(u(R + "/tools/launch-browser.mjs"));
const mk = (arch, f) => { const c = sub({ bod: 8 }); c.identity.archetype = arch; c.identity.name = "Print Check"; f(c); return Engine.migrate(c); };
const trait = (t, r) => ({ id: t.id, rank: r || t.maxRank || 1, notes: "", selections: {} });
const long = (L, k) => [...L].sort((a, b) => Engine.effectTagsFor(k, b.id, { rank: 1 }).map(x => x.text).join().length - Engine.effectTagsFor(k, a.id, { rank: 1 }).map(x => x.text).join().length);
const mp = (c, n) => { c.progression.milestonePoints = n; };
const majors = a => (((D.archetypes.find(x => x.id === a) || {}).growth || {}).majorMilestones || []);
const byText = L => [...L].sort((a, b) => [b.benefit, ...(b.details || [])].join().length - [a.benefit, ...(a.details || [])].join().length);
const up = D.armorUpgradeGlossary.filter(x => !x.retired).map(x => x.id).sort((a, b) => b.length - a.length);
const draugur = c => { c.archetypeChoices.specialization = ["draugur"]; c.creation.powerLevel = "wcd"; c.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" }; c.weapons = [{ id: "combat-knife", notes: "" }, { id: "combat-knife", notes: "" }]; c.archetypeChoices.basePowers = { "blood-of-valhalla": 1 }; };
const lorem = "We met Halloran at the ferry terminal, and he had the ledger in a wet paper bag. He wants it gone before the Saturday crew counts the crates. ";
export const cases = {
  blank: null, ext: null,
  ...Object.fromEntries(ps1.sample().map(c => [c.identity.name.split(" ")[0].toLowerCase(), c])),
  draugur: mk("vampire", draugur),
  strigoi: mk("vampire", c => { c.archetypeChoices.specialization = ["strigoi"]; c.creation.powerLevel = "heroic"; c.weapons = [{ id: "combat-knife", notes: "" }, { id: "combat-knife", notes: "" }]; c.archetypeChoices.basePowers = { "bone-spines": 1, "monstrous-maw": 1, "rending-claws": 1 }; }),
  // The worst a starting hand can put on each page: a long name, the heaviest armor full of upgrades, long weapons, the longest traits, five of the longest Majors.
  worst: mk("professional", c => { c.identity.name = "Maximiliana Featherstonehaugh-Cholmondeley of the Lower Canal Street Irregulars";
    c.skills["martial-arts"] = { rank: 4, ipe: 0 }; c.skillPicks = undefined; delete c.skillPicks;
    c.armor = [{ id: D.armor.find(a => /Reaper Overcoat/.test(a.name)).id, worn: true, upgrades: up.slice(0, 4), notes: "" }, { id: "sentinel-vanguard-helmet", worn: true, upgrades: [] }, { id: "infernoshield-gloves", worn: true, upgrades: [] }, { id: "darksun-nightshade-armor", worn: false, upgrades: up.slice(4, 8) }];
    c.weapons = [...D.weapons].sort((a, b) => JSON.stringify([b.tags, b.features]).length - JSON.stringify([a.tags, a.features]).length).slice(0, 5).map(w => ({ id: w.id, notes: "Serial numbers filed; in Ray's van" }));
    c.gear = D.equipment.slice(0, 8).map(g => ({ id: g.id, qty: 2, notes: "" }));
    c.advantages = long(D.advantages, "advantage").slice(0, 6).map(t => trait(t)); c.disadvantages = long(D.disadvantages, "disadvantage").slice(0, 5).map(t => trait(t));
    mp(c, 50); c.progression.milestones = { minor: ["skilled", "honed", "talented", "steadied", "redeemed"].map(id => ({ id })), major: byText(D.milestones.majorGeneral).slice(0, 5).map(m => ({ id: m.id })) }; }),
  wolfmajors: mk("werewolf", c => { c.archetypeChoices.specialization = ["forge-fang"]; mp(c, 50); c.progression.milestones = { minor: ["skilled", "honed", "talented", "steadied", "redeemed"].map(id => ({ id })), major: byText(majors("werewolf")).slice(0, 5).map(m => ({ id: m.id })) }; }),
  // Lists that run on: every kind of row past a page.
  runson: mk("arcanist", c => { c.identity.name = "Dex Villanueva"; c.weapons = D.weapons.slice(0, 16).map(w => ({ id: w.id, notes: "" })); c.gear = D.equipment.slice(0, 30).map(g => ({ id: g.id, qty: 1, notes: "" })); c.armor = D.armor.filter(a => a.slot === "body").slice(0, 7).map((a, i) => ({ id: a.id, worn: !i, upgrades: [] }));
    c.advantages = D.advantages.slice(0, 22).map(t => trait(t)); c.disadvantages = D.disadvantages.slice(0, 16).map(t => trait(t)); c.notes = Array.from({ length: 14 }, (_, i) => `Session ${i + 1}. ` + lorem.repeat(3)).join("\n"); }),
  // Everything there is, and one row too big for any page.
  everything: mk("arcanist", c => { c.weapons = D.weapons.map(w => ({ id: w.id, notes: "" })); c.gear = D.equipment.map(g => ({ id: g.id, qty: 1, notes: "" })); c.armor = D.armor.map(a => ({ id: a.id, upgrades: [] })); c.advantages = D.advantages.map(t => trait(t)); c.disadvantages = D.disadvantages.map(t => trait(t)); c.notes = lorem.repeat(150); mp(c, 72);
    c.progression.milestones = { minor: Array.from({ length: 9 }, () => ({ id: "skilled" })), major: [] }; }),
  wide: mk("arcanist", c => { c.gear = Array.from({ length: 12 }, () => ({ custom: true, name: "MMMM WWWW MMMM WWWW", type: "WWWWWWWWWWWWWWWWWWWWWWWWW", notes: "MW".repeat(60) })); c.notes = "W".repeat(3000); }),
  // The front page's hard ones for Health Levels: the heaviest armor, lasting Pain with its longest note, and a Vampire.
  armored: mk("professional", c => { c.stats.BOD.base = 10; c.armor = [{ id: "darksun-nightshade-armor", worn: true, upgrades: ["Ablative Plating", "Resistance — Thermal", "Resistance — Electric", "Resistance — Freezing"] }, ...["head", "hand"].map(s => ({ id: [...D.armor].filter(a => a.slot === s).sort((a, b) => [b.name, b.feature, ...(b.preInstalledFeatures || [])].join().length - [a.name, a.feature, ...(a.preInstalledFeatures || [])].join().length)[0].id, worn: true, upgrades: [] }))]; }),
  pained: mk("professional", c => { c.stats.BOD.base = 10; c.disadvantages = [{ id: "terminal-disease", rank: 1, notes: "" }, { id: "pain-sensitive", rank: 1, notes: "" }]; c.trackers.aberrations = [{ id: "phantom-pain", permanence: "permanent" }]; }),
  kicker: mk("professional", c => { c.advantages = [trait(D.advantages.find(a => a.id === "field-medic"))]; c.disadvantages = [{ id: "terminal-disease", rank: 1, notes: "" }]; c.skills.medical = { rank: 4, ipe: 0 }; c.skills["martial-arts"] = { rank: 4, ipe: 0 }; }),
};
{ // Two styles, through the engine's own writer, for the maneuver line.
  for (const k of ["worst", "kicker"]) { const c = cases[k]; for (const id of k === "worst" ? ["commando", "escrima", "jujitsu", "kung-fu"] : ["karate"]) { const r = Engine.addPickInPlay(c, "skill", "martial-arts", "style", id); if (!r.ok) throw new Error(r.why); } }
}
mkdirSync(OUT, { recursive: true });
const b = await launch(), js = readFileSync(S + "/pages.js", "utf8"), css = readFileSync(S + "/pages.css", "utf8");
const run = async way => {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 1100 } }), pg = await ctx.newPage(); const out = [];
  pg.on("pageerror", e => console.log("ERR", e.message));
  await pg.goto(u(R + "/index.html")); if (!process.env.MAIN){ await pg.addScriptTag({ content: js }); await pg.addStyleTag({ content: `@media print{${css}}` }); } await pg.emulateMedia({ media: "print" });
  for (const [name, c] of Object.entries(cases)) {
    if (only && !only.split(",").includes(name)) continue;
    const m = await pg.evaluate(async ([j, w, nm, hv]) => {
      const el = document.getElementById("printSheet"); window.PS3_EXT = nm === 'ext'; window.PS3_HEALTH = hv; el.innerHTML = renderPrintView(JSON.parse(j), w); await document.fonts.ready;
      const H = w === "portrait" ? 1056 : 816;
      return [...el.querySelectorAll(".p-page")].map(p => { const t = p.getBoundingClientRect(), cards = [...p.querySelectorAll(".p-card")];
        const box = k => { const r = k.getBoundingClientRect(); return [r.left - t.left, r.top - t.top, r.right - t.left, r.bottom - t.top]; };
        const B = cards.map(box), lap = []; B.forEach((a, i) => B.forEach((z, k) => { if (k > i && a[0] < z[2] - 1 && z[0] < a[2] - 1 && a[1] < z[3] - 1 && z[1] < a[3] - 1) lap.push(i + "/" + k); }));
        const head = p.querySelector(".p-head").getBoundingClientRect(), last = Math.max(...B.map(x => x[3]));
        const cw = {}; p.querySelectorAll('table').forEach(T => { const r = [...T.querySelectorAll('tbody tr')].find(x => x.children.length > 2 && x.getBoundingClientRect().height); if (r) cw[T.className.split(' ')[1]] = [...r.children].map(d => Math.floor(d.clientWidth - 6)); });
        return { cw, k: p.className.split(" ")[1], h: Math.round(t.height), end: Math.round(last), over: [...p.querySelectorAll(".p-card")].filter(k => k.scrollHeight > k.clientHeight + 1).map(k => k.querySelector(".p-section").textContent + "+" + (k.scrollHeight - k.clientHeight)).join(), lap: lap.join(),
          wide: [...p.querySelectorAll("td,.p-line,.p-man .p-line")].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).slice(0, 3).map(e => e.textContent.slice(0, 30)).join("|"), bad: t.height > H ? "RUNS OVER" : "" }; });
    }, [JSON.stringify(c), way, name, process.env.HEALTH]);
    const pdf = await pg.pdf({ preferCSSPageSize: true, printBackground: false }); if (!process.env.MAIN) writeFileSync(`${OUT}/${name}-${way}.pdf`, pdf);
    if (process.env.CW) console.log(way, JSON.stringify(m.map(x => x.cw)));
    const sheets = (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    out.push(`${name} ${way}: ${sheets} sheets, ${m.length} pages` + m.map(x => `\n    ${x.k} h${x.h} end${x.end}${x.over ? " OVER " + x.over : ""}${x.lap ? " LAP " + x.lap : ""}${x.wide ? " WIDE " + x.wide : ""}${x.bad ? " " + x.bad : ""}`).join(""));
  }
  return out;
};
if (process.env.CW) globalThis.cw = true;
const res = await Promise.all(["portrait", "landscape"].map(run)); console.log(res.flat().join("\n")); await b.close();
