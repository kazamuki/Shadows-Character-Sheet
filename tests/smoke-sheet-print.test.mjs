/**
 * The printed sheet (order PS1, Decision 416): the character rested, the blank places to write in, and the list of what to pencil in.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot, stored } from "./harness.mjs";
import { Engine, D, openSheet, GM_ON, tableCard, clickIn } from "./smokekit.mjs";
import { ps1Kit, subjectOf } from "./ps1kit.mjs";
import { readFileSync } from "node:fs";

const ps1 = ps1Kit(Engine, D, subjectOf(Engine, D));
const json = v => JSON.stringify(v);

// One app renders every pair: the character crosses into the window's realm as JSON.
const app = boot();
const render = ch => app.window.eval(`renderPrintView(${ch ? json(ch) : "null"})`);
const docOf = html => { const d = app.doc.createElement("div"); d.innerHTML = html; return d; };
const withTitle = (root, title) => [...root.querySelectorAll(".p-section")].find(e => e.textContent === title);
const tableAfter = (root, title) => withTitle(root, title).nextElementSibling;
const rows = t => [...t.querySelectorAll("tbody tr")].map(tr => [...tr.children].map(td => td.textContent));
const named = n => ps1.sample().find(c => c.identity.name.startsWith(n));

test("PS1 7: hurt or rested, the same page", () => {
  for (const base of [...ps1.sample(), ...ps1.each()]) {
    const ch = ps1.kit(base), hurt = ps1.wreck(ch);
    assert.equal(render(hurt), render(ch), ch.identity.name);
  }
});

test("PS1 8: each printed number is the sheet's own, rested", () => {
  const wolf = ps1.each().find(c => c.identity.archetype === "werewolf");
  for (const base of [named("Dex"), named("Hollis"), wolf]) {
    const ch = ps1.wreck(ps1.kit(base)), r = Engine.restedCopy(ch), page = docOf(render(ch));
    assert.ok(Engine.painState(ch).level > Engine.painState(r).level, "the fixture isn't in Pain");
    const skills = new Map([...page.querySelectorAll("table.p-sum tbody tr")].map(tr => [tr.children[0].textContent, tr.children[1].textContent]));
    // The TOTAL column: an untrained Skill leaves it to write in (Decision 419).
    for (const s of D.skills) {
      const line = Engine.skillLine(r, s.id);
      assert.equal(skills.get(s.name), line.trained ? app.window.eval(`checkText(${json(line)}, "")`).replace(/^1d10/, "") : "", `${ch.identity.name}: ${s.name}`);
    }
    const weapons = rows(tableAfter(page, "Weapons"));
    const lines = [...Engine.naturalAttacks(r).lines, ...r.weapons.map((w, i) => Engine.weaponLine(r, i)).filter(Boolean)];
    for (const l of lines) {
      const row = weapons.find(x => x[0].startsWith(l.name) && x[1]);
      assert.ok(row, `${ch.identity.name}: ${l.name} isn't on Loadout`);
      if (l.attack != null) assert.match(row[1], new RegExp(`^1d10${l.attack < 0 ? "−?-?" : "\\+"}${Math.abs(l.attack)}\\b`), `${ch.identity.name}: ${l.name}`);
    }
  }
});

test("PS1 9: printing leaves the character alone", () => {
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  const a = openSheet(ch, "main");
  let calls = 0; a.window.print = () => { calls++; };
  const before = json(stored(a)), audit = stored(a).audit.length;
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  a.window.dispatchEvent(new a.window.Event("beforeprint"));
  a.window.dispatchEvent(new a.window.Event("afterprint"));
  assert.equal(calls, 1);
  assert.equal(json(stored(a)), before);
  assert.equal(stored(a).audit.length, audit);
  assert.equal(a.window.eval("S.ch.audit.length"), audit);
  assert.equal(json(a.window.eval("S.ch.trackers")), json(stored(a).trackers), "the open character was written");

  // A seat's Print, and the browser's own from the seat's sheet.
  const t = Engine.newTable("Dead Air"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  ch.meta.id = "TAG-CCCC-CCCC-CCCC";
  assert.ok(Engine.importSeat(t, pid, ch).ok); t.audit = [];
  const key = "shadows.table.v1." + t.meta.id;
  const g = boot({ storage: { [key]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(g, "Dead Air").querySelector("[data-topen]").click();
  g.click(`[data-seat="${ch.meta.id}"]`);
  g.window.print = () => {};
  const table = g.window.localStorage.getItem(key), open = g.window.eval("JSON.stringify(S.table)");
  g.click("[data-roprint]");
  g.window.dispatchEvent(new g.window.Event("beforeprint"));
  assert.equal(g.window.localStorage.getItem(key), table);
  assert.equal(g.window.eval("JSON.stringify(S.table)"), open);
});

test("PS1 10: the current boxes are blank", () => {
  const ch = ps1.wreck(ps1.kit(named("Hollis")));
  for (const page of [docOf(render(ch)), docOf(render(null))]) {
    const stats = rows([...page.querySelectorAll("table.p-stats")][1]);
    for (const name of ["WILL", "TOL", "LUCK", "SAN"]) assert.equal(stats.find(r => r[1] === name)[3], "", `${name} Current`);
    assert.equal(page.querySelectorAll(".p-box.on").length, 0, "a Condition is ticked");
    assert.equal(page.querySelector(".p-hpnow .p-line").textContent, "", "HP now");
    for (const i of page.querySelectorAll(".p-hl i")) assert.equal(i.textContent, "");
  }
  const page = docOf(render(ch));
  const armor = rows(tableAfter(page, "Armor")).filter(r => r[0]);
  assert.ok(armor.length);
  const durability = armor.filter(r => r.length === 5 && r[4]);
  assert.ok(durability.length);
  for (const r of durability) assert.match(r[4], /^____ \/ \d+( scrap)?$/, `${r[0]}: ${r[4]}`);
  assert.match(tableAfter(page, "Gear").textContent, /__\/\d+ charges/);
  assert.doesNotMatch(tableAfter(page, "Gear").textContent, /\d\/\d+ charges/);
  for (const b of page.querySelectorAll(".p-hl")) assert.match(b.textContent, /^[0−-]?\d*(Pain \d)?$/, b.textContent);
  assert.doesNotMatch(page.textContent, /Integrating|Rejected|fried|Compromised/i);
});

test("PS1 10b: the Pain note names only what never goes away", () => {
  const ch = subjectOf(Engine, D)();
  const front = c => docOf(render(c)).querySelector(".p-front");
  const note = c => front(c).querySelector(".p-condnote").textContent;
  const plain = "What each Condition does: Skills page";
  assert.equal(note(ch), plain);
  ch.trackers.damage = 30;
  assert.equal(note(ch), plain);
  ch.disadvantages.push({ id: "terminal-disease", rank: 1, notes: "" });
  assert.equal(note(ch), "Totals already include Pain Level 1 (Terminal Disease)");
  assert.equal(note(null), plain);
  ch.identity.archetype = "vampire"; ch.disadvantages = []; ch.creation.powerLevel = "wcd";
  assert.equal(note(ch), plain);
  assert.equal(front(ch).querySelector(".p-only").textContent, "Withering damage only");
  assert.equal(front(null).querySelector(".p-only"), null);
});

test("PS1 11: a Werewolf's form is on paper", () => {
  const wolf = ps1.each().find(c => c.identity.archetype === "werewolf");
  const title = "Forms. The rest of this sheet is your unshifted self.";
  const human = render(wolf);
  const shifted = JSON.parse(json(wolf)); shifted.panelData.form = "Werewolf";
  assert.equal(render(shifted), human, "the form printed from is on paper");
  const page = docOf(human), row = rows(tableAfter(page, title))[0];
  assert.equal(row[0], "Werewolf");
  assert.match(row[1], /Claws 1d10\+\d+, \d+ \(BOD\+\d+\)/);
  assert.match(row[1], /Fangs 1d10\+\d+, \d+/);
  assert.doesNotMatch(row[1], /the form ends/, "a rule that reads on paper as if it had happened (Ken, 2027-01-01)");
  for (const ch of [...ps1.sample().filter(c => c.identity.archetype !== "werewolf"), ...ps1.each().filter(c => c.identity.archetype !== "werewolf")])
    assert.ok(!withTitle(docOf(render(ch)), title), `${ch.identity.name} has a Forms table`);
  assert.ok(!withTitle(docOf(render(null)), title), "the blank sheet has a Forms table");
});

const tick = () => new Promise(r => setTimeout(r, 20));
const dialog = a => a.$("#modal[open]");
const press = a => a.doc.dispatchEvent(new a.window.Event("pointerup", { bubbles: true }));

test("PS1 14: the list opens after a print, once", async () => {
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  const a = openSheet(ch, "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
  assert.match(a.$("#modal .modal-body p").textContent, /^These change in play, so they aren't printed\. Pencil them onto Dex .*'s sheet\.$/);
  assert.match(a.$("#modal").textContent, /Front page/);
  a.click("#modal [data-modalclose]");
  assert.equal(a.doc.activeElement, a.$("[data-menu-toggle]"), "focus goes back to the menu button");
  press(a); a.window.dispatchEvent(new a.window.Event("afterprint")); await tick();
  assert.ok(!dialog(a), "it opened twice for one print");

  // The browser's own Print, and a print() that returns with no afterprint: the next press opens it.
  a.window.print = () => {};
  a.window.dispatchEvent(new a.window.Event("beforeprint")); await tick();
  assert.ok(!dialog(a), "it opened before the print window closed");
  press(a); await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
  a.click("#modal [data-modalclose]");

  // Another dialog goes first.
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  a.window.eval(`openModal({ title:"Other", html:"<p>x</p>" })`);
  a.window.dispatchEvent(new a.window.Event("afterprint")); await tick();
  assert.equal(a.$("#modal-title").textContent, "Other");
  a.window.eval("closeModal()"); await tick();
  assert.equal(a.$("#modal-title").textContent, "Pencil these in");
});

test("PS1 14b: nothing to write in, and prints that aren't a character, open nothing", async () => {
  const a = openSheet(named("Kit"), "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.ok(!dialog(a), "Kit has nothing to pencil in");
  a.window.eval("printSheet(null)"); press(a); await tick();
  assert.ok(!dialog(a), "the blank sheet opened a list");
  const h = openSheet(ps1.wreck(ps1.kit(named("Dex"))), "main");
  h.window.print = () => { h.window.dispatchEvent(new h.window.Event("afterprint")); };
  h.window.eval("printSkims()"); press(h); await tick();
  assert.ok(!dialog(h), "the skims opened a list");
  // A seat's Print lists; the table page's own Print doesn't.
  const ch = ps1.wreck(ps1.kit(named("Dex"))), t = Engine.newTable("Dead Air"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  ch.meta.id = "TAG-CCCC-CCCC-CCCC";
  assert.ok(Engine.importSeat(t, pid, ch).ok); t.audit = [];
  const g = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  g.window.print = () => { g.window.dispatchEvent(new g.window.Event("afterprint")); };
  tableCard(g, "Dead Air").querySelector("[data-topen]").click();
  g.window.dispatchEvent(new g.window.Event("beforeprint")); press(g); await tick();
  assert.ok(!dialog(g), "the table page opened a list");
  g.click(`[data-seat="${ch.meta.id}"]`);
  g.click("[data-roprint]"); await tick();
  assert.equal(g.$("#modal-title").textContent, "Pencil these in");
  g.click("#modal [data-modalclose]");
  // The browser's own Print, from the seat's sheet.
  g.window.dispatchEvent(new g.window.Event("beforeprint")); g.window.dispatchEvent(new g.window.Event("afterprint")); await tick();
  assert.ok(dialog(g), "Ctrl+P on a seat's sheet opened no list");
});

test("PS1 15: a hostile name in the list is text", async () => {
  const bad = '<img src=x onerror="window.pwned=1">';
  const ch = ps1.wreck(ps1.kit(named("Dex")));
  ch.identity.name = bad;
  ch.armor[0].name = bad; ch.armor[0].custom = true; delete ch.armor[0].id; ch.armor[0].integrity = 5; ch.armor[0].integrityLoss = 2;
  const a = openSheet(Engine.migrate(ch), "main");
  a.window.print = () => { a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  await tick();
  assert.equal(a.$("#modal img"), null);
  assert.match(a.$("#modal").textContent, /<img src=x/);
  assert.equal(a.window.pwned, undefined);
});

test("PS1 10c: scrapped worn armor reads as scrap on the front, and worn-down armor keeps its maximum", () => {
  const row = ch => { const d = docOf(render(ch)); return [...d.querySelectorAll("tr")].find(r => r.cells[0].textContent === "Torso"); };
  const ch = ps1.each().find(c => c.identity.archetype === "arcanist");
  ch.armor.push({ id: "kevlar-vest", worn: true, upgrades: [], integrityLoss: 99 });
  const worn = row(ch);
  assert.match(worn.cells[2].textContent, /^\d+$/);
  assert.ok(!worn.cells[1].classList.contains("p-res-off"));
  ch.armor[0].scrapped = true;
  const gone = row(ch);
  assert.equal(gone.cells[2].textContent, "scrap");
  assert.ok(gone.cells[1].classList.contains("p-res-off"), "its RES isn't struck");
});

/* ── Part B: the look and the front page (Decision 418) ─────────────────── */
const everyone = () => [null, ...ps1.sample(), ...ps1.each()];
const front = ch => docOf(render(ch)).querySelector(".p-page.p-front");
const attackRows = ch => rows(front(ch).querySelector("table.p-attacks"));
// Element names and classes, in order, without what's written in them: what decides where a thing sits on the page.
const shape = el => [...el.querySelectorAll(".p-card, tr, .p-field, .p-hl, .p-box, .p-skillcell, .p-hx, .p-hb > div, .p-wi > *")]
  .map(n => n.tagName + "." + [...n.classList].filter(c => !["p-tight", "p-res-off"].includes(c)).join("."));

test("PS1 16: the front page is the same shape blank and filled", () => {
  const blank = shape(front(null));
  assert.ok(blank.length > 40, "the shape reads nothing");
  // A blank sheet has no CRANK value but does have its line, and always ten Health Levels.
  const ch = ps1.wreck(ps1.kit(ps1.each().find(c => c.identity.archetype === "arcanist")));
  ch.identity.name = "";
  for (const c of [ps1.each().find(x => x.identity.archetype === "arcanist"), ch]) {
    const got = shape(front(c));
    const levels = Engine.health(Engine.restedCopy(c)).levels;
    const strip = a => a.filter(x => x !== "DIV.p-hl");
    assert.deepEqual(strip(got), strip(blank));
    assert.equal(got.filter(x => x === "DIV.p-hl").length, levels);
  }
});

test("PS1 17: four attacks, what you carry first", () => {
  const ch = ps1.each().find(c => c.identity.archetype === "werewolf");
  for (let i = 0; i < 5; i++) ch.weapons.push({ custom: true, name: "Blade " + i, notes: "" });
  const c = Engine.migrate(ch);
  const names = Engine.restedCopy(c).weapons.map((w, i) => Engine.weaponLine(c, i).name || w.name);
  const got = attackRows(c);
  assert.equal(got.length, 4);
  got.forEach((r, i) => assert.ok(r[0].startsWith("Blade " + i), r[0]));
  const total = names.length + Engine.naturalAttacks(c).lines.length;
  assert.equal(front(c).querySelector(".p-c-attacks .p-section").textContent, `Attacks: 4 of ${total}, the rest on Loadout`);
  const loadout = docOf(render(c)).querySelector(".p-page.p-loadout").textContent;
  for (let i = 0; i < 5; i++) assert.ok(loadout.includes("Blade " + i), "Blade " + i + " isn't on Loadout");
  for (const l of Engine.naturalAttacks(c).lines) assert.ok(loadout.includes(l.name), l.name);
  // With room to spare, the natural ones follow, and the heading doesn't count.
  c.weapons.length = 1;
  const few = attackRows(c);
  assert.ok(few[0][0].startsWith("Blade 0"));
  assert.equal(few[1][0], Engine.naturalAttacks(c).lines[0].name);
  assert.equal(front(null).querySelector(".p-c-attacks .p-section").textContent, "Attacks");
  assert.equal(attackRows(null).length, 4);
});

test("PS1 18: every Condition is on the Skills page", () => {
  assert.ok(D.conditions.length > 5);
  for (const ch of [null, named("Dex")]) {
    const items = [...docOf(render(ch)).querySelectorAll(".p-page.p-skills .p-condhelp li")]
      .map(li => [li.querySelector("b").textContent, li.querySelector("span").textContent]);
    assert.equal(json(items), json(D.conditions.map(c => [c.name, c.short || ""])));
  }
});

test("PS1 19: whose page is it", () => {
  for (const ch of everyone()) {
    const pages = [...docOf(render(ch)).querySelectorAll(".p-page")];
    assert.ok(pages.length >= 4);
    for (const p of pages) {
      const head = p.querySelector(".p-head");
      assert.ok(head, "a page with no owner");
      assert.match(head.querySelector(".p-buildtag").textContent, /^.+ · app \S+ · data \S+$/);
      if (!ch) { assert.equal(head.querySelector(".p-blankname .p-label").textContent, "Name"); assert.ok(head.querySelector(".p-blankname .p-line")); continue; }
      assert.equal(head.querySelector(".p-who").textContent, ch.identity.name);
      const tag = head.querySelector(".p-intake");
      if (ch.meta.id && app.window.eval(`!!intakeOf(${json(ch)})`)) {
        assert.ok(tag.querySelector("svg"), "no TAG bars");
        assert.equal(tag.querySelector("span").textContent, Engine.tagNumber(ch));
      }
    }
  }
  assert.ok(docOf(render(named("Dex"))).querySelector(".p-intake svg"), "no sample prints TAG bars");
});

test("PS1 20: a Stat's badge follows its group", () => {
  const badges = page => new Map([...page.querySelectorAll("table.p-stats tbody tr")].map(tr => [tr.cells[1].textContent, tr.querySelector(".p-hex").className]));
  const got = badges(front(null));
  const want = Object.fromEntries(D.stats.map(s => [s.id, s.group]));
  for (const d of D.derived) if (got.has(d.id)) want[d.id] = d.group;
  want.LUCK = D.resources.luck.group;
  assert.equal(got.size, D.stats.length + 4);
  for (const [id, group] of Object.entries(want)) {
    assert.ok(group, id + " has no group");
    assert.equal(got.get(id), "p-hex p-g-" + group, id);
  }
  assert.ok(front(null).querySelectorAll("table.p-stats .p-glyph svg").length === got.size, "a badge has no glyph");
  for (const bad of [undefined, "", '"><img src=x>'])
    assert.equal(docOf(app.window.eval(`pBadge("BOD", ${json(bad ?? null)})`)).firstChild.className, "p-hex p-g-none");
});

test("PS1 21: portrait and landscape are the same page", () => {
  const way = (ch, lay) => app.window.eval(`renderPrintView(${ch ? json(ch) : "null"}, ${json(lay)})`);
  for (const ch of everyone()) {
    const port = way(ch, "portrait"), land = way(ch, "landscape");
    assert.ok(port.includes(" p-port\">") && land.includes(" p-land\">"));
    assert.equal(land.replaceAll(" p-land\">", " p-port\">"), port);
    for (const other of [null, "upside-down", "toString", "__proto__"]) assert.equal(way(ch, other), port, String(other));
    assert.equal(render(ch), port);
  }
  const a = openSheet(named("Kit"), "main");
  const seen = [];
  a.window.print = () => { seen.push(a.$("#printSheet .p-page").classList.contains("p-land") ? "landscape" : "portrait"); a.window.dispatchEvent(new a.window.Event("afterprint")); };
  for (const way of ["portrait", "landscape", "portrait"]) { a.click("[data-menu-toggle]"); a.click(`[data-print="${way}"]`); }
  assert.deepEqual(seen, ["portrait", "landscape", "portrait"]);
  assert.deepEqual([...a.doc.querySelectorAll("[data-print]")].map(b => b.textContent.trim()), ["Print sheet", "Print sheet, landscape"]);
});

test("PS1 B: the way up asked for lasts for that print only", () => {
  const a = openSheet(named("Kit"), "main");
  const fire = type => a.window.dispatchEvent(new a.window.Event(type));
  const way = () => { fire("beforeprint"); return a.$("#printSheet .p-page").classList.contains("p-land") ? "landscape" : "portrait"; };
  a.window.print = () => {};   // a phone's returns before the page is captured
  const ends = { afterprint: () => fire("afterprint") };
  for (const type of ["pointerdown", "keydown"]) ends[type] = () => a.doc.body.dispatchEvent(new a.window.Event(type, { bubbles: true }));
  for (const [name, end] of Object.entries(ends)) {
    a.click("[data-menu-toggle]"); a.click('[data-print="landscape"]');
    assert.equal(way(), "landscape", "the print asked for");
    end();
    assert.equal(way(), "portrait", `the browser's own Print, after ${name}`);
  }
});

test("PS1 B: a hostile name, build and weapon print as text, on the strip too", () => {
  const bad = '<img src=x onerror="window.pwned=1">';
  const ch = ps1.each().find(c => c.identity.archetype === "arcanist");
  ch.identity.name = bad; ch.identity.build = bad; ch.weapons.push({ custom: true, name: bad, features: bad, notes: bad });
  const page = docOf(render(Engine.migrate(ch)));
  assert.equal(page.querySelector("img"), null);
  for (const p of page.querySelectorAll(".p-page")) assert.equal(p.querySelector(".p-who").textContent, bad);
  assert.equal(page.querySelector(".p-f-build .p-line").textContent, bad);
  assert.ok(page.querySelector("table.p-attacks tbody td").textContent.startsWith(bad));
});

test("PS1 B: 'Pain N' marks the box where this character's penalty steps up, named by its level", () => {
  const marks = ch => [...front(ch).querySelectorAll(".p-hl")].map((b, i) => [i + 1, b.querySelector(".p-pain").textContent]).filter(x => x[1]);
  const plain = ps1.each().find(c => c.identity.archetype === "arcanist");
  plain.stats.BOD.base = 10;
  const with_ = (list, id) => { const ch = JSON.parse(json(plain)); ch[list].push({ id, rank: 1, notes: "" }); return Engine.migrate(ch); };
  const usual = [[3, "Pain 1"], [6, "Pain 2"], [9, "Pain 3"]];
  assert.equal(json(marks(null)), json(usual));
  assert.equal(json(marks(Engine.migrate(JSON.parse(json(plain))))), json(usual));
  assert.equal(json(marks(with_("disadvantages", "terminal-disease"))), json([[3, "Pain 2"], [6, "Pain 3"]]));
  assert.equal(json(marks(with_("advantages", "pain-tolerance"))), json([[6, "Pain 1"], [9, "Pain 2"]]));
  assert.equal(json(marks(with_("disadvantages", "pain-sensitive"))), json([[3, "Pain 2"], [6, "Pain 3"]]));
});

test("PS1 B: the Skills card's line on Pain, with and without Pain that stays", () => {
  const line = ch => [...docOf(render(ch)).querySelectorAll(".p-c-condhelp .p-note")].map(p => p.textContent);
  const plain = "Totals leave out Pain and Conditions. Take them off as you play.";
  assert.equal(json(line(null)), json([plain]));
  const ch = subjectOf(Engine, D)();
  assert.equal(json(line(ch)), json([plain]));
  ch.disadvantages.push({ id: "terminal-disease", rank: 1, notes: "" });
  assert.equal(json(line(ch)), json(["Totals already include Pain Level 1 (Terminal Disease). Take off further Pain and Conditions as you play."]));
});

test("PS1 B: every page says which it is, in the words the pencil list uses", () => {
  const names = html => [...docOf(html).querySelectorAll(".p-page")].map(p => p.querySelector(".p-pagename").textContent);
  assert.equal(json(names(render(null))), json(["Front page", "Skills", "Loadout", "Traits and Milestones", "Notes", "Archetype"]));
  for (const base of [...ps1.sample(), ...ps1.each()]) {
    const ch = ps1.wreck(ps1.kit(base)), got = names(render(ch));
    const arch = Engine.archetypeContent(ch).name;
    assert.equal(json(got), json(["Front page", "Skills", "Loadout", "Traits and Milestones", "Notes", ...(got.length === 7 ? ["Cybernetics"] : []), arch]), ch.identity.name);
    const heads = app.window.eval(`Engine.pencilList(${json(ch)}).map(l => printPageNames(${json(ch)})[l.page])`);
    assert.ok(heads.length, ch.identity.name);
    // wreck() gives everyone chrome trackers; one with no chrome has no page for them, and no real character gets those lines.
    for (const h of heads) if (h !== "Cybernetics" || got.length === 7) assert.ok(got.includes(h), `${ch.identity.name}: no page is called ${h}`);
  }
  // And the dialog's headings are those names.
  const a = openSheet(ps1.wreck(ps1.kit(named("Hollis"))), "main");
  let pages;
  a.window.print = () => { pages = [...a.doc.querySelectorAll("#printSheet .p-pagename")].map(n => n.textContent); a.window.dispatchEvent(new a.window.Event("afterprint")); };
  a.click("[data-menu-toggle]"); a.click("[data-print]");
  return tick().then(() => {
    const heads = [...a.doc.querySelectorAll("#modal .pencil-page")].map(h => h.textContent);
    assert.ok(heads.length > 2, heads.join());
    for (const h of heads) assert.ok(pages.includes(h), h);
  });
});

test("PS1 B: Features has ruled lines to write on, the same blank and filled", () => {
  for (const ch of [null, named("Dex")]) {
    const box = front(ch).querySelector(".p-dffields .p-ruled");
    assert.equal(box.querySelector(".p-label").textContent, "Features");
    assert.equal(box.querySelectorAll(".p-frules i").length, 4);
    assert.ok(box.querySelector(".p-line"));
  }
});

// ── PS3 part A (Decision 419): the Skills page's sum, Massive and Withering, traits, Milestones and notes ──
const pages = (html, kind) => [...docOf(html).querySelectorAll(kind ? `.p-page.${kind}` : ".p-page")];
const skillRows = html => new Map(pages(html, "p-skills")[0].querySelectorAll("table.p-sum tbody tr").length ?
  [...pages(html, "p-skills")[0].querySelectorAll("table.p-sum tbody tr")].map(tr => {
    const td = [...tr.children];
    return [td[0].textContent, { total: td[1].textContent, primary: td[2].textContent, synergy: td[3].textContent, rank: td[4].textContent, mods: td[5].textContent }];
  }) : []);
// "+8 +1d4" is a number and its dice; "−1 +1d4" too. An empty cell is nothing.
const readNum = t => { const m = String(t).replace(/−/g, "-").match(/^\s*([+-]?\d+)(?!d)/); return m ? Number(m[1]) : 0; };
const readDice = t => (String(t).match(/\d+d\d+/g) || []).join(" ");
const subject = subjectOf(Engine, D);
const trait = (id, rank = 1, notes = "") => ({ id, rank, notes, selections: {} });
const mk = (arch, f) => { const ch = subject({ bod: 8 }); ch.identity.archetype = arch; f(ch); return Engine.migrate(ch); };

test("PS3 6: the printed sum is the engine's", () => {
  const medic = mk("professional", c => { c.advantages = [trait("field-medic")]; c.disadvantages = [trait("terminal-disease")]; c.skills.medical = { rank: 4, ipe: 0 }; });
  for (const ch of [named("Dex"), named("Hollis"), medic, ...ps1.each()]) {
    const r = Engine.restedCopy(ps1.wreck(ps1.kit(ch))), got = skillRows(render(ps1.wreck(ps1.kit(ch))));
    assert.equal(got.size, D.skills.length);
    for (const s of D.skills) {
      const x = Engine.skillSum(r, s.id), row = got.get(s.name), what = `${ch.identity.name}: ${s.name}`, dice = x.kickers.map(k => k.die).join(" ");
      assert.equal(readNum(row.primary), x.primary.value, what);
      assert.equal(readDice(row.mods), dice, what);
      if (x.trained) {
        assert.equal(readNum(row.total), x.total, what);
        assert.equal(readNum(row.synergy), x.synergy.mod, what);
        assert.equal(readNum(row.rank), x.rank, what);
        assert.equal(readNum(row.primary) + readNum(row.synergy) + readNum(row.rank) + readNum(row.mods), readNum(row.total), what);
        assert.equal(readDice(row.total), dice, what);
      } else {
        assert.equal(row.total, "", what);
        assert.equal(row.synergy, "", what);
        assert.equal(row.rank, "", what);
        // The reminder is true: Primary plus Mods is what the app rolls, Kicker Die and all.
        assert.equal(readNum(row.primary) + readNum(row.mods), x.total, what);
      }
    }
  }
  const row = skillRows(render(medic)).get("Medical");
  assert.equal(readDice(row.total), "1d4");
  assert.equal(readDice(row.mods), "1d4");
  assert.equal(pages(render(null), "p-skills")[0].querySelector(".p-synnote").textContent, "Untrained? Roll your Primary, plus any Mods.");
  for (const [name, x] of skillRows(render(null))) assert.equal(x.total + x.primary + x.synergy + x.rank + x.mods, "", name);
  // The front page's Combat Skills keep their totals, trained or not.
  const dex = Engine.restedCopy(named("Dex"));
  const cells = [...front(named("Dex")).querySelectorAll(".p-skillcell")].map(c => [c.querySelector(".p-label").textContent, c.querySelector(".p-line").textContent]);
  for (const s of D.skills.filter(x => x.category === "combat")) assert.ok(cells.find(c => c[0] === s.name)[1], `${s.name}: no total on the front`);
  assert.equal(cells.length, D.skills.filter(x => x.category === "combat").length, dex.identity.name);
});

test("PS3 6b: every category has a place on the Skills page", () => {
  const css = readFileSync(new URL("../src/styles/print.css", import.meta.url), "utf8");
  for (const c of new Set(D.skills.map(s => s.category))) assert.match(css, new RegExp(`\\.p-k-${c}\\b`), `${c} has no place in print.css`);
});

test("PS3 7: maneuvers print for a style you have", () => {
  const ch = mk("professional", c => { c.skills["martial-arts"] = { rank: 4, ipe: 0 }; });
  const r = Engine.addPickInPlay(ch, "skill", "martial-arts", "style", D.skills.find(s => s.id === "martial-arts").styles[0].id);
  assert.ok(r.ok, r.why);
  const line = c => pages(render(c), "p-skills")[0].querySelector(".p-man");
  const want = Engine.maneuverChecks(Engine.restedCopy(ch), "martial-arts");
  assert.ok(want.length);
  assert.equal(line(ch).querySelector(".p-line").textContent, want.map(m => `${m.name} +${m.check}`).join(" · "));
  for (const none of [null, mk("professional", () => {})]) {
    assert.equal(line(none).querySelector(".p-label").textContent, "Maneuvers:");
    assert.equal(line(none).querySelector(".p-line").textContent, "");
  }
});

// Every line of the pencil list that says Front page, Skills or Loadout has a labeled place on that page.
const PLACES = [
  ["front", /^Current HP$/, p => p.querySelector(".p-hpnow .p-label")], ["front", /^Massive damage$/, p => p.querySelector(".p-hkey")],
  ["front", /^Withering damage$/, p => p.querySelector(".p-h-with .p-label")], ["front", /^Pain Level$/, p => p.querySelector(".p-tk")],
  ["front", /^Condition$|^Dying|Failed|Stabil|^Counter$/i, p => p.querySelector(".p-c-conditions")], ["front", /^LUCK$|^SAN$/, p => p.querySelector(".p-pools")],
  ["skills", /./, p => p.querySelector(".p-k-track")],
  ["loadout", / Durability$/, p => [...p.querySelectorAll(".p-atable th")].find(h => h.textContent === "DUR now / max")],
  ["loadout", / rounds$/, p => [...p.querySelectorAll(".p-wtable th")].find(h => h.textContent === "Shots")],
  ["loadout", / charges$/, p => /__\/\d+ charges/.test(p.querySelector(".p-gtable").textContent)],
];
test("PS3 8: every pencil line has a labeled place", () => {
  const ch = ps1.wreck(ps1.kit(named("Hollis"))), html = render(ch);
  const byPage = { front: pages(html, "p-front")[0], skills: pages(html, "p-skills")[0], loadout: pages(html, "p-loadout")[0] };
  const lines = Engine.pencilList(ch).filter(l => ["front", "skills", "loadout"].includes(l.page));
  for (const kind of [/ Durability$/, / rounds$/, / charges$/]) assert.ok(lines.some(l => l.page === "loadout" && kind.test(l.what)), `no ${kind} line`);
  assert.ok(lines.some(l => l.page === "skills" ), "no timer line");
  for (const l of lines) {
    const hit = PLACES.find(([page, what]) => page === l.page && (what.test(l.what) || l.page === "front" && l.what === "Dying"));
    const known = hit || (l.page === "front" && D.conditions.some(c => c.counter && c.counter.label === l.what) ? PLACES[4] : null);
    assert.ok(known, `${l.page}: ${l.what} has no place named here`);
    assert.ok(known[2](byPage[l.page]), `${l.page}: ${l.what} has no place on the page`);
  }
});

test("PS3 9: every trait and Milestone you have prints once", () => {
  const ch = mk("professional", c => {
    c.advantages = D.advantages.map(t => trait(t.id, t.maxRank || 1, `note-${t.id}`));
    c.disadvantages = D.disadvantages.map(t => trait(t.id, t.maxRank || 1));
    c.disadvantages.find(t => t.id === "enemies").selections = { detail: "The Red Hand Gang." };
    // A pick whose words the trait's own line already has, and one the line is written around.
    c.disadvantages.find(t => t.id === "minor-insanity").selections = { detail: "paranoia" };
    c.advantages.find(t => t.id === "immunity").selections = { detail: "Wolfsbane" };
    c.progression.milestonePoints = 30;
    c.progression.milestones = { minor: [{ id: "skilled" }], major: D.milestones.majorGeneral.slice(0, 2).map(m => ({ id: m.id })) };
  });
  const html = render(ch), got = pages(html, "p-traits").concat(pages(html, "p-traitsmore"));
  const rowsOfTraits = got.flatMap(p => [...p.querySelectorAll("table.p-ttable tbody tr:not(.p-blank)")]);
  assert.equal(rowsOfTraits.length, D.advantages.length + D.disadvantages.length);
  const names = rowsOfTraits.map(tr => tr.children[0].textContent);
  assert.deepEqual([...names].sort(), [...D.advantages, ...D.disadvantages].map(t => t.name).sort());
  const text = got.map(p => p.textContent).join(" ");
  assert.equal(text.split("The Red Hand Gang").length, 2, "a pick prints once");
  const line = name => rowsOfTraits.find(tr => tr.children[0].textContent === name).children[2].textContent;
  assert.ok(line("Minor Insanity").endsWith("paranoia"), line("Minor Insanity"));
  assert.equal(line("Immunity").split("Wolfsbane").length, 2, line("Immunity"));
  assert.equal(text.split("note-nine-lives").length, 2, "a note prints once");
  for (const t of [...D.advantages, ...D.disadvantages]) if (t.description && t.description.length > 120) assert.ok(!text.includes(t.description.slice(0, 120)), `${t.id}: its description printed`);
  assert.ok(!docOf(html).textContent.includes(". ·"), "a joined part kept its full stop");
  const ladder = got.flatMap(p => [...p.querySelectorAll(".p-rung")]).map(li => li.textContent);
  for (const m of [D.milestones.minorShared.find(x => x.id === "skilled"), ...D.milestones.majorGeneral.slice(0, 2)])
    assert.equal(ladder.filter(t => t.includes(m.name)).length, 1, m.name);
});

test("PS3 9b: a Milestone past the rungs you've reached prints once, marked +", () => {
  const extra = D.milestones.majorGeneral.slice(0, 7), ch = mk("professional", c => {
    c.progression.milestonePoints = 5; c.progression.milestones = { minor: [{ id: "skilled" }], major: extra.map(m => ({ id: m.id })) };
  });
  const got = pages(render(ch), "p-traits"), rungs = got.flatMap(p => [...p.querySelectorAll(".p-rung")]);
  for (const m of extra) {
    const hit = rungs.filter(li => li.querySelector(":scope > div b") && li.querySelector(":scope > div b").textContent === m.name);
    assert.equal(hit.length, 1, m.name);
    assert.equal(hit[0].querySelector(".p-at b").textContent, "+", m.name);
  }
  assert.match(got[0].querySelector(".p-key").textContent, /\+ from a trait or your GM/);
});

test("PS3 10b: a category's heading is never the last line of a Notes page", () => {
  for (let lines = 10; lines < 32; lines++){
    const ch = mk("professional", c => {
      c.noteCards = [{ title: "First", category: "Aa", tags: [], text: Array.from({ length: lines }, (_, i) => `Line ${i}`).join("\n") },
        { title: "Second", category: "Bb", tags: [], text: "Its text." }];
    });
    for (const p of pages(render(ch), "p-notespage")) assert.equal([...p.querySelectorAll(".p-ntext p")].at(-1).className, "", `${lines} lines`);
  }
});

test("PS3 10: every word of the notes prints, once, in order", () => {
  const word = i => `w${i}x`;
  let n = 0;
  const para = count => Array.from({ length: count }, () => word(n++)).join(" ");
  const ch = mk("professional", c => {
    const card = (title, category) => ({ title: `T${title}`, category, tags: [], text: Array.from({ length: 5 }, () => para(30)).join("\n") });
    c.noteCards = [card("a", "Leads"), card("b", "Leads"), card("c", "Table"), card("d", "")];
    c.notes = Array.from({ length: 20 }, () => para(30)).join("\n");
  });
  const got = pages(render(ch), "p-notespage");
  assert.ok(got.length > 1, "it fits on one page");
  const text = got.map(p => [...p.querySelectorAll(".p-ntext p")].map(e => e.textContent).join(" ")).join(" ");
  assert.deepEqual(text.match(/w\d+x/g), Array.from({ length: n }, (_, i) => word(i)));
  // A word longer than a page breaks and loses nothing.
  const long = mk("professional", c => { c.notes = "W".repeat(5000); });
  assert.equal(pages(render(long), "p-notespage").map(p => p.querySelector(".p-ntext").textContent).join(""), "W".repeat(5000));
});

test("PS3 11: a list that runs on keeps its name", () => {
  const ch = mk("arcanist", c => {
    c.identity.name = "Runs On"; c.meta.id = "TAG-AAAA-BBBB-CCCC";
    c.advantages = D.advantages.map(t => trait(t.id)); c.disadvantages = D.disadvantages.map(t => trait(t.id));
    c.notes = Array.from({ length: 200 }, (_, i) => `Line ${i}`).join("\n"); c.progression.milestonePoints = 72;
    c.gear = D.equipment.slice(0, 40).map(g => ({ id: g.id, qty: 1, notes: "" }));
  });
  const html = render(ch), extra = pages(html).filter(p => /, page [2-9]/.test(p.querySelector(".p-pagename").textContent));
  assert.ok(extra.length >= 3, `${extra.length} extension pages`);
  for (const p of extra) {
    assert.equal(p.querySelector(".p-who").textContent, "Runs On");
    assert.ok(p.querySelector(".p-intake"), p.querySelector(".p-pagename").textContent);
    assert.match(p.querySelector(".p-pagename").textContent, /^(Loadout|Traits and Milestones|Notes), page \d$/);
  }
  assert.ok(extra.some(p => p.querySelector(".p-pagename").textContent === "Traits and Milestones, page 2"));
  assert.ok(extra.some(p => p.querySelector(".p-pagename").textContent === "Notes, page 2"));
  assert.ok(extra.some(p => p.querySelector(".p-pagename").textContent === "Loadout, page 2"));
});

test("PS3 12: Massive and Withering have a place in Health Levels", () => {
  const vampire = mk("vampire", c => { c.archetypeChoices.specialization = ["draugur"]; });
  const hurt = ps1.wreck(ps1.kit(named("Hollis")));
  for (const ch of [null, named("Dex"), hurt, vampire]) {
    const box = front(ch).querySelector(".p-c-health");
    const label = box.querySelector(".p-h-with .p-label").textContent;
    assert.equal(label, "Withering (HP)");
    assert.equal(box.querySelector(".p-h-with .p-line").textContent, "", "always blank");
    assert.equal(box.querySelector(".p-hkey").textContent, ch && ch.identity.archetype === "vampire" ? "Massive: write M in the last level. It's gone." : "Massive: write M in the level you're on.");
  }
  assert.ok(front(vampire).querySelector(".p-only"));
});

// ── Part B: Loadout (Decision 420) ──
const loadout = html => pages(html, "p-loadout");
// The rows written on, over every Loadout page: a blank row has no class to hide behind, so it's the ones with words.
const written = (html, table) => loadout(html).flatMap(p => [...p.querySelectorAll(`table.${table} tbody tr`)])
  .filter(tr => !tr.classList.contains("p-cat") && tr.textContent.trim() && tr.cells[0].textContent.trim() !== "Features:");
const pieces = html => loadout(html).flatMap(p => [...p.querySelectorAll("table.p-atable tbody.p-piece")]).filter(b => b.rows[0].cells[0].textContent.trim());

test("PS3 13: an armor piece's Features print in full", () => {
  const words = a => [a.name, ...(a.preInstalledFeatures || []), a.feature || ""].join(", ").length;
  const body = D.armor.filter(a => a.slot === "body").sort((a, b) => words(b) - words(a))[0];
  const ups = D.armorUpgradeGlossary.filter(g => !g.retired).map(g => g.id).sort((a, b) => b.length - a.length).slice(0, 3);
  const note = "Patched at the left shoulder, and the lining smells of the river.";
  // The longest piece, worn and carried, with four upgrades (one of them twice).
  const ch = mk("professional", c => { c.armor = [true, false].map(worn => ({ id: body.id, worn, upgrades: [...ups, "Tri-Weave", "Tri-Weave"], notes: note })); });
  const got = pieces(render(ch));
  assert.equal(got.length, 2);
  for (const piece of got) {
    const text = piece.rows[1].textContent;
    assert.match(text, /^Features: /);
    for (const f of [...(body.preInstalledFeatures || []), ...(body.feature ? [body.feature] : []), ...ups]) assert.ok(text.includes(f), f);
    assert.equal(text.split("Tri-Weave").length - 1, 2, "both Tri-Weaves are named");
    assert.ok(text.includes(note), "the note");
    assert.ok(!text.includes("…"), "cut");
  }
  assert.equal(got[0].rows[0].cells[1].textContent, "✓");
  assert.equal(got[1].rows[0].cells[1].textContent, "");
  // A blank piece prints the word, to write after.
  const blank = loadout(render(null))[0].querySelector("tbody.p-piece");
  assert.equal(blank.rows[1].textContent.trim(), "Features:");
});

test("PS3 14: everything carried prints once", () => {
  const ch = mk("arcanist", c => {
    c.weapons = D.weapons.map(w => ({ id: w.id, notes: "" }));
    c.armor = D.armor.map(a => ({ id: a.id, upgrades: [] }));
    c.gear = D.equipment.map(g => ({ id: g.id, qty: 1, notes: "" }));
    // Bigger than any page: it still prints, on its own.
    c.weapons.push({ custom: true, name: "Endless", notes: "word ".repeat(2000) });
    c.gear.unshift({ custom: true, name: "Bottomless", type: "", notes: "word ".repeat(2000) });
  });
  const html = render(ch), names = (rows, i = 0) => rows.map(r => r.cells[i].textContent).sort();
  const natural = Engine.naturalAttacks(ch).lines.map(l => l.name);
  // The names come from the engine's realm, so they're compared as text.
  assert.equal(json(names(written(html, "p-wtable"))), json([...natural, ...ch.weapons.map((w, i) => Engine.weaponLine(ch, i).name)].sort()));
  assert.equal(json(names(written(html, "p-gtable"))), json(ch.gear.map((g, i) => Engine.gearLine(ch, i).name).sort()));
  assert.ok(!docOf(html).textContent.includes(". ·"), "a joined part kept its full stop");
  const slots = D.armorRules.slotNames || {};
  const worn = Engine.armorState(ch).pieces.map(p => p.slot === "body" ? p.name : `${p.name} (${slots[p.slot] || p.slot})`);
  assert.equal(json(pieces(html).map(b => b.rows[0].cells[0].textContent).sort()), json([...worn].sort()));
  assert.ok(loadout(html).length > 3);
  loadout(html).forEach((p, i) => assert.equal(p.querySelector(".p-pagename").textContent, i ? `Loadout, page ${i + 1}` : "Loadout"));
});

// The front page's Attacks name these too, so a look at the whole sheet can't tell when Loadout loses them.
test("PS3 14b: a chrome weapon, and a gear item's own note, are on Loadout", () => {
  const ch = mk("professional", c => { c.gear = [{ id: D.equipment[0].id, qty: 1, notes: "Cracked screen" }]; });
  ch.trackers.credits.current = 90000;
  assert.ok(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok);
  const arm = Engine.installCatalog(ch, "arm-hand-replacement", { side: "left", sanCost: 3 });
  assert.ok(arm.ok, arm.why);
  assert.ok(Engine.installCatalog(ch, "nimbus-laz-cannon", { frame: arm.rid }).ok);
  const html = render(ch), laz = written(html, "p-wtable").find(tr => /^Nimbus Laz Cannon/.test(tr.cells[0].textContent));
  assert.ok(laz, "the chrome weapon");
  assert.match(laz.cells[3].textContent, /50m/);
  assert.match(laz.cells[6].textContent, /Chrome · left arm/);
  assert.equal(written(html, "p-gtable")[0].cells[2].textContent, "Cracked screen");
});

// Where parts are joined, each but the last drops its own full stop.
test("PS3 15b: Loadout's joined words keep one full stop, the last one's", () => {
  const ch = mk("professional", c => {
    c.weapons = [{ custom: true, name: "Zip", features: "Loud.", notes: "Borrowed." }];
    c.armor = [{ custom: true, slot: "body", name: "Coat", worn: true, upgrades: [], notes: "Torn." }];
    const held = D.equipment.find(e => e.charges);
    c.gear = [{ id: held.id, qty: 1, notes: "Cracked." }, { custom: true, name: "Lens", type: "Optic.", notes: "" }];
  });
  const row = (table, name) => written(render(ch), table).find(tr => tr.cells[0].textContent === name);
  assert.equal(row("p-wtable", "Zip").cells[6].textContent, "Loud · Borrowed.");
  assert.equal(pieces(render(ch))[0].rows[1].textContent, "Features: Torn.");
  assert.ok(!docOf(render(ch)).textContent.includes(". ·"));
});

test("PS3 15: a gun has a place for rounds left", () => {
  const gun = D.weapons.find(w => /^\d/.test(String(w.capacity || "")));
  const thrown = D.weaponCategories.find(c => c.counted).id;
  const ch = mk("professional", c => { c.weapons = [{ id: gun.id, notes: "" },
    { custom: true, name: "Zip Gun", capacity: "6", notes: "" },
    { custom: true, name: "Slugger", capacity: "15+1", ammo: "AP", notes: "" },
    { custom: true, name: "Hose", capacity: "Belt", ammo: "Ball", notes: "" },
    { custom: true, name: "Knives", category: thrown, capacity: "0", qty: 3, notes: "" }]; });
  const shots = c => written(render(c), "p-wtable").reduce((m, tr) => m.set(tr.cells[0].textContent, tr.cells[5].textContent), new Map());
  const before = shots(ch);
  assert.equal(before.get(gun.name), `__ / ${gun.capacity}`);
  assert.equal(before.get("Zip Gun"), "__ / 6", "a written-in gun the app counts rounds for");
  assert.equal(before.get("Slugger"), "__ / 15+1 (AP)", "its ammo stays beside it");
  assert.equal(before.get("Hose"), "Belt (Ball)", "no number, no blank");
  assert.equal(before.get("Knives"), "×3 0", "counted, not loaded: as the cell already showed it");
  assert.ok(Engine.fireWeapon(ch, 0).ok);
  assert.equal(shots(ch).get(gun.name), `__ / ${gun.capacity}`, "still blank after firing");
  const front = name => attackRows(ch).find(r => r[0] === name)[5];
  assert.equal(front(gun.name), String(gun.capacity), "the front keeps the plain number");
  assert.equal(front("Zip Gun"), "6");
  assert.equal(front("Slugger"), "15+1 (AP)");
});

test("PS3: a hostile note, trait note, Milestone and weapon print as text", () => {
  const bad = '<img src=x onerror="window.pwned=1">';
  const ch = mk("professional", c => {
    c.advantages = [trait("nine-lives", 1, bad)];
    c.progression.milestonePoints = 10; c.progression.milestones = { minor: [], major: [{ id: "mm-abcdefgh", custom: true, name: bad, benefit: bad }] };
    c.noteCards = [{ title: bad, category: bad, tags: [bad], text: bad }]; c.notes = bad;
    c.weapons = [{ custom: true, name: bad, capacity: bad, features: bad, notes: bad }];
    c.armor = [{ custom: true, slot: "body", name: bad, prot: bad, worn: true, upgrades: [], notes: bad }];
    c.gear = [{ custom: true, name: bad, type: bad, notes: bad }];
  });
  const page = docOf(render(ch));
  assert.equal(page.querySelector("img"), null);
  for (const cls of [".p-wtable", ".p-atable", ".p-gtable", ".p-ttable", ".p-ladder", ".p-ntext"]) assert.ok(page.querySelector(cls).textContent.includes("<img"), cls);
});
