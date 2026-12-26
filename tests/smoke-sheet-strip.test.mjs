/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: the header's strip (Q6, Decision 335): HP, Pain, SAN and LUCK stay in view, from 1280px the vitals panel is
 * pinned unless unpinned, and wherever it isn't a column the strip is a third row of header.top. jsdom has no layout, so
 * these pin state, classes, text and focus; `npm run phone-check` measures the row in real Chromium.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, GM_ON, lockedCharacter, openSheet, focused, sheetHome, tableCard, wizCss } from "./smokekit.mjs";

const SECTIONS = ["main", "skills", "character", "trackers", "progression", "loadout", "notes"];
const PIN = "shadows.ui.vitalsPinned";
const STRIP = "header.top [data-vstrip]";
const keys = app => app.$$(`${STRIP} [data-vpop]`).map(b => b.dataset.vpop);
const vv = (app, key) => app.$(`${STRIP} [data-vpop="${key}"] .vv`).textContent;
const press = (app, sel) => { const b = app.$(sel); b.focus(); app.click(sel); };

test("Q6: the strip is a header row on every sheet tab below 1280px", () => {
  const app = openSheet(lockedCharacter(), "main", { width: 390 });
  for (const sec of SECTIONS) {
    app.click(`[data-sec="${sec}"]`);
    assert.deepEqual(keys(app), ["hp", "pain", "san", "luck", "tol"], `the ${sec} tab's strip`);
    assert.ok(app.$(`${STRIP} .vpill.tol`), `the Arcanist's TOL isn't in the ${sec} tab's strip`);
    assert.ok(app.$("header.top").classList.contains("has-strip"));
    assert.equal(app.$(STRIP).parentElement, app.$("header.top"), "the strip isn't a child of the sticky header");
  }
  sheetHome(app);
  assert.equal(app.$("[data-vstrip]"), null, "Home drew the strip");
  app.click("#btn-new");
  assert.equal(app.$("[data-vstrip]"), null, "the wizard drew the strip");
  assert.deepEqual(app.errors, []);
});

test("Q6: the strip reads what the cards read", () => {
  const ch = lockedCharacter();
  ch.trackers.damage = 7;
  Engine.addCondition(ch, { id: "bleeding" });
  Engine.adjustPanelTracker(ch, "tol-spent", 1);
  const app = openSheet(ch, "main", { width: 390 });
  const hp = Engine.health(ch), pain = Engine.painState(ch), card = app.$('#main .cond[data-vpop="hp"]');
  assert.equal(vv(app, "hp"), card.querySelector(".big").textContent, "HP reads differently from Main's Health card");
  for (const t of ["hurt", "danger", "bad"]) assert.equal(app.$(`${STRIP} .vpill.hp`).classList.contains(t), card.classList.contains(t), `HP's ${t} tone`);
  assert.equal(vv(app, "pain"), app.$('#main .cond[data-vpop="pain"] .big').textContent, "Pain");
  assert.equal(vv(app, "cond"), String(Engine.conditionState(ch).active.length), "Cond reads the count");
  const tol = Engine.panelTracker(ch, Engine.archPanels(ch).find(p => p.id === "tol-spent"));
  assert.ok(pain.level > 0 || hp.total > 0);
  assert.equal(app.$(`${STRIP} .vpill.tol .vv`).textContent, String(tol.max - 1), "TOL reads max − spent");
  assert.ok(!app.$(`${STRIP} .vpill.tol`).classList.contains("danger"));
  assert.equal(app.$('#main .cond[data-vpop="tol"] .big').textContent, `${tol.max - 1}/${tol.max}`, "Main's TOL card reads what the strip reads (Decision 340)");
  // Spent past the max: TOL below zero, with the sheet's minus, in the danger colour (Decision 106).
  Engine.adjustPanelTracker(ch, "tol-spent", 1);
  const over = openSheet(ch, "main", { width: 390 });
  assert.equal(over.$(`${STRIP} .vpill.tol .vv`).textContent, "−" + (2 - tol.max));
  assert.ok(over.$(`${STRIP} .vpill.tol`).classList.contains("danger"));
  over.click('[data-sec="trackers"]');
  assert.equal(over.$("[data-toltrk] .big").textContent, `−${2 - tol.max} / ${tol.max}`, "Trackers reads what the strip, the card and the popover read below zero");
  assert.equal(over.$("[data-tolleft]"), null, "Trackers still counts TOL Spent beside TOL");
  assert.ok(over.$("[data-cascadepanel]"), "past zero the Cascade panel is open on Trackers");
  // Down: HP reads the past-zero text and Pain DOWN.
  const down = lockedCharacter(); down.trackers.damage = hp.total + 7;
  const d = openSheet(down, "main", { width: 390 });
  assert.match(vv(d, "hp"), /^−7/);
  assert.equal(vv(d, "pain"), "DOWN");
  // A Cyborg's Tolerance Load is a load, not a caster's pool: no TOL pill.
  const cy = lockedCharacter(); cy.identity.archetype = "cyborg";
  assert.equal(openSheet(cy, "main", { width: 390 }).$(`${STRIP} .vpill.tol`), null, "the Cyborg's Tolerance Load is in the strip");
  // SFR reads what the bar's does (QQ34).
  const wolf = lockedCharacter(); wolf.identity.archetype = "werewolf";
  const w = openSheet(wolf, "main", { width: 390 });
  assert.ok(w.$(`${STRIP} .vpill.sfr`), "a werewolf's SFR isn't in the strip");
  assert.equal(w.$(`${STRIP} .vpill.sfr .vv`).textContent, w.$('#main .cond.sfr .big').textContent);
  assert.deepEqual([app.errors, over.errors, d.errors, w.errors].flat(), []);
});

test("Q6: a strip pill opens its popover and gives focus back", () => {
  const app = openSheet(lockedCharacter(), "skills", { width: 390 });
  const hpBtn = () => app.$(`${STRIP} [data-vpop="hp"]`);
  app.click(`${STRIP} [data-vpop="hp"]`);
  assert.ok(!app.$("#vpop").hidden, "the strip's HP didn't open its popover");
  assert.equal(hpBtn().getAttribute("aria-expanded"), "true");
  assert.ok(app.$("#vpop").classList.contains("from-strip"), "from a sticky trigger the popover isn't placed fixed");
  app.click('#vpop [data-dmg="1"]');
  assert.ok(!app.$("#vpop").hidden, "a hurt closed the popover");
  assert.equal(hpBtn().getAttribute("aria-expanded"), "true", "the redrawn pill lost its place as the anchor");
  app.window.document.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  assert.ok(app.$("#vpop").hidden);
  assert.equal(focused(app), hpBtn(), "Esc didn't put focus back on the strip's HP");
  assert.deepEqual(app.errors, []);
});

test("Q6: Heal 1 on Main keeps W42's focus on Main's card, not the strip's", () => {
  const app = openSheet(lockedCharacter(), "main", { width: 390 });
  app.click('#main .vital-verbs [data-dmg="1"]');
  press(app, '#main .vital-verbs [data-dmg="-1"]');
  assert.equal(activeDamage(app), 0);
  assert.equal(focused(app), app.$('#main [data-vpop="hp"]'), "focus went to the strip's HP, not Main's Health card");
  assert.deepEqual(app.errors, []);
});
const activeDamage = app => app.window.eval("S.ch.trackers.damage");

test("Q6: pinned unless unpinned", () => {
  const at = (width, storage) => openSheet(lockedCharacter(), "skills", { width, storage });
  const pinned = app => app.window.document.body.classList.contains("vitals-pinned");
  const nothing = at(1300);
  assert.ok(pinned(nothing) && !nothing.$("[data-vstrip]"), "nothing stored at 1300: not pinned, or the strip shows beside the panel");
  assert.equal(nothing.$("#vdrawer").hasAttribute("inert"), false, "the pinned panel is inert");
  const un = at(1300, { [PIN]: "unpinned" });
  assert.ok(!pinned(un) && un.$("[data-vstrip]"), "unpinned at 1300: the strip should show");
  assert.ok(pinned(at(1300, { [PIN]: "pinned" })));
  const phone = at(390);
  assert.ok(phone.$("[data-vstrip]") && phone.$("#vdrawer").hasAttribute("inert"), "at 390 the strip shows and the panel isn't on screen");
  phone.resize(1300);
  assert.ok(!phone.$("[data-vstrip]") && !phone.$("#vdrawer").hasAttribute("inert"), "crossing up to 1300: the strip stays or the panel doesn't come");
  phone.resize(390);
  assert.ok(phone.$("[data-vstrip]"), "crossing back down: the strip didn't return");
  // A player who unpins keeps it: Unpin at 1300 brings the strip.
  nothing.click("#vdrawer [data-vitals-pin]");
  assert.ok(nothing.$("[data-vstrip]") && nothing.window.localStorage.getItem(PIN) === "unpinned");
  assert.deepEqual([nothing, un, phone].flatMap(a => a.errors), []);
});

test("Q6: Help's column takes the panel's place, and the strip comes back", () => {
  const app = openSheet(lockedCharacter(), "skills", { width: 1300 });
  assert.equal(app.$("[data-vstrip]"), null);
  app.click("[data-shelp]");
  assert.ok(app.$("[data-vstrip]"), "Help's column is in the panel's place and the strip didn't show");
  app.click("[data-help-close]");
  assert.equal(app.$("[data-vstrip]"), null, "Help closed and the strip stayed");
  assert.deepEqual(app.errors, []);
});

test("Q6: below 1280px the bar keeps only what the strip doesn't show", () => {
  const bar = app => app.$$("#main .vbar [data-vpop]").map(b => b.dataset.vpop);
  const narrow = openSheet(lockedCharacter(), "skills", { width: 390 });
  assert.deepEqual(bar(narrow), ["cred"], "the bar still repeats the strip");
  assert.ok(narrow.$("#main .vbar [data-vitals-toggle]"));
  const un = openSheet(lockedCharacter(), "skills", { width: 1300, storage: { [PIN]: "unpinned" } });
  assert.deepEqual(bar(un), ["cred"]);
  const wolf = lockedCharacter(); wolf.identity.archetype = "werewolf";
  const w = openSheet(wolf, "skills", { width: 390 });
  assert.ok(!w.$("#main .vbar .vpill.sfr") && w.$(`${STRIP} .vpill.sfr`), "SFR is in both, or neither");
  assert.deepEqual([narrow, un, w].flatMap(a => a.errors), []);
});

test("Q6: the seat copy has no strip, and its bar keeps every pill", () => {
  const ch = lockedCharacter(); ch.identity.name = "Chrome"; ch.meta.id = "TAG-CCCC-CCCC-CCCC";
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  assert.ok(Engine.importSeat(t, pid, ch).ok);
  const app = boot({ width: 390, storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "players", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  app.click('[data-seat="TAG-CCCC-CCCC-CCCC"]');
  app.click('[data-rotab="skills"]');
  assert.equal(app.$("[data-vstrip]"), null, "a table's seat copy drew the strip");
  const pills = [...app.$("[data-rosheet] .vbar").querySelectorAll("[data-vpop]")].map(b => b.dataset.vpop);
  for (const k of ["hp", "pain", "san", "luck"]) assert.ok(pills.includes(k), `the seat copy's bar lost ${k}`);
  assert.deepEqual(app.errors, []);
});

test("Q6: a hit counts and flashes in the strip", () => {
  const app = openSheet(lockedCharacter(), "skills", { width: 390 });
  app.click(`${STRIP} [data-vpop="hp"]`);
  app.click('#vpop [data-dmg="1"]');
  assert.ok(app.$(`${STRIP} [data-count="hp"]`).hasAttribute("data-from"), "the strip's HP didn't count");
  assert.ok(app.$(`${STRIP} .vpill.hp`).classList.contains("struck") || app.$(`${STRIP} .vpill.hp.struck`), "the strip's HP didn't flash");
  assert.deepEqual(app.errors, []);
});

test("Q6: a garbage tracker or panel draws a strip of text, never throws", () => {
  const ch = lockedCharacter();
  ch.trackers = { damage: "x", luck: null, sfr: { spent: {} }, credits: [] };
  ch.panelData = "junk";
  const app = openSheet(Engine.migrate(ch), "skills", { width: 390 });
  assert.ok(app.$(`${STRIP} [data-vpop="hp"]`), "no strip");
  assert.deepEqual(app.errors, []);
});

test("Q6: in a fight the strip's Pain reads its bare level and Helpless is a danger count with a name", () => {
  const ch = lockedCharacter();
  while (Engine.painState(ch).level < 1) ch.trackers.damage++;
  const lvl = Engine.painState(ch).level;
  Engine.addCondition(ch, { id: "paralyzed" });
  const app = openSheet(ch, "skills", { width: 390 });
  assert.equal(vv(app, "pain"), String(lvl), "Pain isn't its bare level");
  const cond = app.$(`${STRIP} [data-vpop="cond"]`);
  assert.ok(cond.classList.contains("danger"), "Helpless isn't danger-toned");
  assert.equal(cond.querySelector(".vv").textContent, String(Engine.conditionState(ch).active.length));
  assert.match(cond.getAttribute("aria-label"), /Helpless/, "Helpless isn't reachable by name");
  // The name starts with what the pill shows ("Cond 1"), so a voice command that says what it sees still finds it.
  assert.ok(cond.getAttribute("aria-label").startsWith(`Cond ${Engine.conditionState(ch).active.length}`), "the pill's name drops what it shows");
  assert.deepEqual(app.errors, []);
});

test("Q6: the bar is drawn again wherever the strip comes or goes without a render of the page", () => {
  const bar = app => app.$$("#main .vbar [data-vpop]").map(b => b.dataset.vpop);
  const keys = ["hp", "pain", "san", "luck"];
  const full = app => keys.every(k => bar(app).includes(k));
  const none = app => keys.every(k => !bar(app).includes(k));
  // Unpin at 1300: the strip comes, and the bar must not repeat it.
  const a = openSheet(lockedCharacter(), "skills", { width: 1300 });
  a.click("#vdrawer [data-vitals-pin]");
  assert.ok(a.$("[data-vstrip]") && none(a), "Unpin left HP in the bar and the strip");
  assert.ok(a.$("#main .vbar [data-vitals-toggle]"), "the redrawn bar lost its toggle");
  a.click("#main [data-vitals-toggle]");
  assert.ok(a.$("#vdrawer").classList.contains("open"), "the redrawn bar's toggle doesn't open the panel");
  // Crossing 1280px down: the strip comes, and the bar drops its twins.
  const b = openSheet(lockedCharacter(), "skills", { width: 1300 });
  b.resize(1000);
  assert.ok(b.$("[data-vstrip]") && none(b), "crossing down left HP in the bar and the strip");
  // Help's column takes the pinned panel's place: the strip comes, and the bar (shown while the panel is out) drops its twins.
  const c = openSheet(lockedCharacter(), "skills", { width: 1300 });
  c.click("[data-shelp]");
  assert.ok(c.$("[data-vstrip]") && none(c), "Help's column left HP in the bar and the strip");
  // The reverse: Help closes, the strip goes, and the bar has HP again.
  c.click("[data-help-close]");
  assert.ok(!c.$("[data-vstrip]") && full(c), "closing Help left a bar with no HP and no strip");
  b.resize(1300);
  assert.ok(!b.$("[data-vstrip]") && full(b), "crossing up left a bar without HP");
  assert.deepEqual([a, b, c].flatMap(x => x.errors), []);
});

test("Q10 (PT28): a pill that opens nothing isn't a button and doesn't look like one; AE3: TOL opens its popover", () => {
  const app = openSheet(lockedCharacter(), "trackers", { width: 390 });
  const tol = app.$(`${STRIP} .vpill.tol`);
  assert.equal(tol.tagName, "BUTTON", "TOL is no button");
  assert.ok(tol.classList.contains("act") && tol.getAttribute("data-vpop") === "tol", "TOL doesn't open its popover (Decision 340)");
  for (const k of ["hp", "pain", "san", "luck", "tol"]) assert.ok(app.$(`${STRIP} .vpill.act[data-vpop="${k}"]`), `${k} lost its button look`);
  for (const p of app.$$(`${STRIP} .vpill`)) assert.equal(p.tagName === "DIV", p.classList.contains("ro") && !p.classList.contains("act"), "a pill is a readout only if it's a div");
  // The readout pin moves to SFR (AE3's order, section 5), which still opens nothing: the Arcanist above has no readout pill left to check.
  const wolf = lockedCharacter(); wolf.identity.archetype = "werewolf";
  const w = openSheet(wolf, "trackers", { width: 390 }), sfr = w.$(`${STRIP} .vpill.sfr`);
  assert.ok(sfr, "a werewolf's SFR isn't in the strip");
  assert.equal(sfr.tagName, "DIV", "SFR, which opens nothing, is a button");
  assert.ok(sfr.classList.contains("ro") && !sfr.classList.contains("act") && !sfr.hasAttribute("data-vpop"), "SFR isn't marked a readout");
  assert.deepEqual([...app.errors, ...w.errors], []);
});

test("CH1: Trackers' Tolerance block reads current over max, as the strip, the card and the popover do", () => {
  const ch = lockedCharacter();
  const tol = Engine.derived(ch).TOL;
  Engine.gainExhaustion(ch, 1);
  const app = openSheet(ch, "trackers", { width: 390 });
  const block = () => app.$("#main [data-toltrk]");
  assert.equal(block().querySelector("h2").textContent, "Tolerance");
  assert.equal(block().querySelector(".big").textContent, `${tol - 1} / ${tol}`);
  assert.equal(block().querySelector("[data-exhaustion]").textContent, "Exhaustion 1");
  assert.equal(block().querySelector("[data-tolleft]"), null, "the old 'TOL left' line is back");
  assert.doesNotMatch(block().textContent, /Spent/, "the block still says Spent");
  assert.equal(app.$("[data-cascadepanel]"), null);
  app.click('[data-sec="main"]');
  assert.equal(app.$('#main .cond[data-vpop="tol"] .big').textContent, `${tol - 1}/${tol}`);
  // No Exhaustion: no line. Past zero: the same number in all four places.
  const full = openSheet(lockedCharacter(), "trackers", { width: 390 });
  assert.equal(full.$("#main [data-toltrk] [data-exhaustion]"), null, "Exhaustion 0 draws a line");
  const past = lockedCharacter();
  Engine.gainExhaustion(past, tol + 2);
  const p = openSheet(past, "trackers", { width: 390 }), want = `−2 / ${tol}`;
  assert.equal(p.$("#main [data-toltrk] .big").textContent, want);
  assert.ok(p.$("[data-cascadepanel]"), "the Cascade panel isn't open past zero");
  assert.equal(p.$(`${STRIP} .vpill.tol .vv`).textContent, "−2");
  p.click('[data-sec="main"]');
  assert.equal(p.$('#main .cond[data-vpop="tol"] .big').textContent, `−2/${tol}`);
  p.click('#main [data-vpop="tol"]');
  assert.match(p.$("#vpop").textContent, new RegExp(`−2 / ${tol}`));
  assert.deepEqual([app.errors, full.errors, p.errors].flat(), []);
});

test("CH2a: an NCI holder works TOL on the card, the pill, the popover and Trackers", () => {
  const ch = lockedCharacter(); ch.identity.archetype = "professional";
  for (const k of ["INT", "BOD", "COOL"]) ch.stats[k].base = 8;
  assert.equal(Engine.installCyberware(ch, { category: "nci", class: "class-i" }).ok, true);
  const tol = Engine.derived(ch).TOL;
  Engine.gainExhaustion(ch, 1);
  const app = openSheet(ch, "main", { width: 1000 });
  // CH4 (Decision 353): a character who runs chrome has Chrome's card on Main, not TOL's; it names TOL as its meta.
  assert.equal(app.$('#main .cond[data-vpop="tol"]'), null, "no TOL card beside Chrome's");
  assert.match(app.$('#main .cond[data-vpop="chrome"]').textContent, new RegExp(`TOL ${tol - 1}/${tol}`), "Main's Chrome card names TOL");
  assert.equal(app.$(`${STRIP} .vpill.tol .vv`).textContent, `${tol - 1}`, "the strip's pill");
  app.click(`${STRIP} [data-vpop="tol"]`);
  const pop = app.$("#vpop");
  assert.ok(pop.querySelector("[data-tolgain]") && pop.querySelector("[data-tolrest]"), "Gain Exhaustion and Rest");
  assert.equal(pop.querySelector("[data-popcast]"), null, "no Cast a spell without a Grimoire");
  assert.equal(pop.querySelector("[data-askpatron]"), null, "no Ask your patron without an Origin");
  assert.match(pop.textContent, /Tolerance on Trackers/);
  app.click('[data-sec="trackers"]');
  const block = app.$("#main [data-toltrk]");
  assert.ok(block, "Trackers' Tolerance block");
  assert.ok(block.querySelector("[data-tolgain]"), "Gain Exhaustion, not the generic minus and plus");
  assert.equal(block.querySelector("[data-trk]"), null, "no minus and plus");
  assert.match(block.textContent, /Your chrome runs on it\. Exhaustion lowers it\./);
  // Past zero: no Cascade panel and no Aberrations section.
  const past = lockedCharacter(); past.identity.archetype = "professional";
  for (const k of ["INT", "BOD", "COOL"]) past.stats[k].base = 8;
  Engine.installCyberware(past, { category: "nci", class: "class-i" });
  Engine.gainExhaustion(past, tol + 2);
  const p = openSheet(past, "trackers", { width: 1000 });
  assert.equal(p.$("#main [data-toltrk] .big").textContent, `\u22122 / ${tol}`);
  assert.equal(p.$("[data-cascadepanel]"), null, "no Cascade past zero");
  assert.ok(!p.$$("#main .sect").some(s => /Aberration/.test(s.textContent)), "no Aberrations section");
  assert.match(p.$("#main [data-toltrk]").textContent, /Exhausted\./);
  assert.deepEqual([app.errors, p.errors].flat(), []);
});

test("SM6 4: seven pills and Start are in one group, in the order they had, and Round takes Start's place", () => {
  const ch = lockedCharacter();
  ch.identity.archetype = "custom";
  ch.archetypeChoices.writeIn = Object.assign({}, ch.archetypeChoices.writeIn, { name: "Wired Seer", mechanics: ["sfr"] });
  ch.trackers.panel.sfr = { max: 12 };
  ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  assert.equal(Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok, true);
  assert.equal(Engine.addCondition(ch, { id: "blinded" }).ok, true);
  const app = openSheet(ch, "main", { width: 375 });
  const group = () => [...app.$(STRIP).querySelectorAll("[data-vpop], .vpill.ro, .enc-pill")]
    .map(e => e.matches(".enc-pill") ? e.textContent : e.querySelector(".vk").textContent);
  assert.deepEqual(group(), ["HP", "Pain", "Cond", "SAN", "LUCK", "TOL", "SFR", "Start encounter"]);
  press(app, "header.top [data-encstart]");
  assert.deepEqual(group().slice(-2), ["SFR", "Round 1"]);
  // The pills' row is no box of its own on a phone, so Start wraps with them.
  assert.match(wizCss(), /@media \(max-width:639px\)\{[^@]*\.hdr-strip \.vstrip-row\{display:contents\}/);
  assert.deepEqual(app.errors, []);
});
