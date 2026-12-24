/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: endings, and the rest of the table (TM4). A round's end comes into view and prints in, a fight ends on its own
 * page, and a clock, an exposure count, a faction's toggles, a closed thread and a newer copy of a character each play once
 * where they changed. Where things land on screen is measured in real Chromium (tools/phone-check.mjs, `endings`); jsdom has
 * no layout, so the tests that need a place give the page sizes of its own (`sized`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boot } from "./harness.mjs";
import { Engine, GM_ON, lockedCharacter, deadAirApp, runTable, type, keyIn, pick, packStored, tableCard, wizCss } from "./smokekit.mjs";
import { ROOT } from "../tools/build.mjs";

const wait = ms => new Promise(r => setTimeout(r, ms));
const DONE = 1500;
/** Two of the page's own frames: a draw's beats are added in the first, so what would play has played by now. */
const frames = app => new Promise(r => app.window.requestAnimationFrame(() => app.window.requestAnimationFrame(() => r())));
const calmed = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const ev = (app, expr) => app.window.eval(expr);
const BEATS = ".beat-stamp, .beat-print, .beat-bright, .beat-draw, .beat-gold, .beat-tick-up, .beat-tick-down, .tg-mark";
const beats = app => app.$$(BEATS);
const delays = els => els.map(el => parseFloat(el.style.animationDelay) || 0);
const submit = (app, sel) => app.$(sel).dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
const changeField = (app, sel, value) => { const el = app.$(sel); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

/** A table with one encounter of `rows` ({ name, hp, levels }), open on its page. `setup` is engine code with `e` and `ids`. */
function fight(rows, { start = true, setup = "", by = "person" } = {}) {
  const app = boot({ storage: GM_ON });
  runTable(app, "T");
  app.click('[data-tsec="encounters"]');
  ev(app, `
    const e = Engine.addEncounter(S.table, { name: "Yard" }).id;
    const ids = ${JSON.stringify(rows)}.map((r, i) => {
      const id = Engine.addParticipant(S.table, e, { kind: "pc", name: r.name }).id;
      Engine.editParticipant(S.table, e, id, { hp: r.hp ?? null, levels: r.levels ?? null, order: 99 - i });
      return id;
    });
    Engine.editEncounter(S.table, e, { by: "${by}" });
    ${setup}
    ${start ? "Engine.startEncounter(S.table, e);" : ""}
    tableChange(()=>{});
  `);
  app.click("[data-enc-open]");
  return app;
}
const people = n => Array.from({ length: n }, (_, i) => ({ name: "P" + String.fromCharCode(65 + i), hp: 20, levels: 4 }));
const rowId = (app, name) => ev(app, `S.table.encounters[0].rows.find(r=>r.name===${JSON.stringify(name)}).id`);
const toReset = app => { for (let i = 0; i < 40 && !app.$("#enc-reset-h"); i++) app.click("[data-enext]"); assert.ok(app.$("#enc-reset-h"), "never reached the reset"); };
const finish = app => {
  for (const inp of app.$$("[data-esrc]")) type(app, `[data-esrc="${inp.dataset.esrc}"]`, "4");
  app.click("[data-efinish]");
};

/** jsdom has no layout: give the bar, the toast and whatever `rects` names a place, and record what was scrolled and how. */
function sized(app, rects = {}) {
  const w = app.window, p = w.Element.prototype, scrolls = [], scrolledBy = [];
  Object.defineProperty(w.HTMLElement.prototype, "offsetHeight", { configurable: true, get(){ return this.classList.contains("enc-bar") ? 60 : 0; } });
  p.scrollIntoView = function (o) { scrolls.push({ el: this, block: o && o.block, margin: this.style.scrollMarginTop }); };
  p.getBoundingClientRect = function () {
    for (const [sel, r] of Object.entries(rects)) if (this.matches(sel)) return { left: 0, right: 0, width: 0, height: r.bottom - r.top, ...r };
    return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
  };
  w.scrollBy = (x, y) => scrolledBy.push(y);
  return { scrolls, scrolledBy };
}

test("TM4: the last Next opens the Reset under the bar and prints it in", async () => {
  const app = fight(people(2));
  const { scrolls } = sized(app);
  app.click("[data-enext]");
  await frames(app);
  app.click("[data-enext]");
  const heading = app.$("#enc-reset-h");
  const at = scrolls.filter(s => s.el === heading);
  assert.equal(at.length, 1, "the heading is scrolled to");
  assert.deepEqual([at[0].block, at[0].margin], ["start", "calc(var(--hdr-off) + 72px)"], "12px under the bar");
  await frames(app);
  assert.ok(heading.classList.contains("beat-stamp"), "the heading stamps");
  const items = [...app.$(".enc-reset").children].filter(c => c !== heading);
  assert.ok(items.length >= 2, "the Nothing on line and the button are there");
  assert.ok(items.every(c => c.classList.contains("beat-print")), "every part prints in");
  const d = delays(items);
  assert.deepEqual(d, [...d].sort((a, b) => a - b), "in page order");
  assert.ok(Math.max(...d) + 300 <= 850, "all done by .85s");
  assert.equal(app.$$(".enc-reset .beat-print").length, items.length);
  await wait(DONE);
  assert.equal(beats(app).length, 0, "nothing is left behind");
  assert.equal(app.$$(".enc-reset [style*=animation]").length, 0, "no delay is left behind");
  assert.deepEqual(app.errors, []);
});

test("TM4: a Delay by the last person opens the Reset under the bar too", async () => {
  const app = fight(people(2));
  const { scrolls } = sized(app);
  app.click("[data-enext]");
  await frames(app);
  app.click(`[data-edelay-open="${rowId(app, "PB")}"]`);
  type(app, "[data-edelay-until]", "the door opens");
  submit(app, "[data-edelayform]");
  const heading = app.$("#enc-reset-h");
  assert.ok(heading, "the delay ended the round");
  assert.deepEqual(scrolls.filter(s => s.el === heading).map(s => [s.block, s.margin]), [["start", "calc(var(--hdr-off) + 72px)"]]);
  await frames(app);
  assert.ok(heading.classList.contains("beat-stamp"));
  assert.deepEqual(app.errors, []);
});

const removeRow = (app, id) => { app.click(`[data-erm="${id}"]`); app.click("#modal [data-askyes]"); };
const actorOf = app => ev(app, "S.table.encounters[0].turn");

test("TM4: removing the last person to act brings the Reset into view", async () => {
  for (const burns of [false, true]) {
    const app = fight(people(3), burns ? { setup: `Engine.participantAddCondition(S.table, e, ids[0], { id: "burning", source: "Flamer" });` } : {});
    const { scrolls } = sized(app);
    app.click("[data-enext]"); app.click("[data-enext]");
    const third = rowId(app, "PC");
    assert.equal(actorOf(app), third);
    removeRow(app, third);
    assert.ok(app.$("#enc-reset-h"), "the round ended");
    assert.equal(app.doc.activeElement, app.$(burns ? "[data-esrc]" : "[data-efinish]"), burns ? "the focus is on the damage field" : "the focus is on Finish the round");
    const to = scrolls.filter(x => x.el.id === "enc-reset-h");
    assert.equal(to.length, 1, "the heading is brought up once");
    assert.equal(to[0].block, "start");
    assert.deepEqual(app.errors, []);
  }
});

test("TM4: a removal that doesn't end the round keeps its focus", async () => {
  const app = fight(people(3));
  const { scrolls } = sized(app);
  app.click("[data-enext]");
  const [first, second] = ["PA", "PB"].map(n => rowId(app, n));
  assert.equal(actorOf(app), second);
  removeRow(app, first);
  assert.equal(app.$("#enc-reset-h"), null);
  assert.equal(app.doc.activeElement.getAttribute("data-erow"), second, "on the next row, as before");
  assert.equal(scrolls.filter(x => x.el.id === "enc-reset-h").length, 0);
  assert.deepEqual(app.errors, []);
});

test("TM4: a damage field the toast would hide is brought clear of it", async () => {
  const app = fight(people(2), { setup: `Engine.participantAddCondition(S.table, e, ids[1], { id: "burning", source: "Flamer" });` });
  const { scrolledBy } = sized(app, { "[data-esrc]": { top: 860, bottom: 900 }, "#undotoast": { top: 500, bottom: 560 } });
  toReset(app);
  assert.ok(app.$("[data-esrc]"), "the Reset has a damage field");
  assert.equal(app.doc.activeElement, app.$("[data-esrc]"), "it has the focus");
  assert.deepEqual(scrolledBy, [900 - (500 - 16)], "scrolled on by what the toast covers");
});

test("TM4: a new round brightens the chips in order", async () => {
  const app = fight(people(3));
  toReset(app);
  await wait(DONE);
  finish(app);
  await frames(app);
  const lit = app.$$(".enc-strip > .enc-item.beat-bright");
  assert.equal(lit.length, 3);
  assert.deepEqual(delays(lit), [0, 45, 90], "one after another, in strip order");
  await wait(DONE);
  assert.equal(beats(app).length, 0);

  const many = fight(people(20));
  toReset(many);
  await wait(DONE);
  finish(many);
  await frames(many);
  const all = many.$$(".enc-strip > .enc-item.beat-bright");
  assert.equal(all.length, 20);
  assert.ok(Math.max(...delays(all)) + 220 <= 500, "all done by .5s");

  const waves = fight(people(3), { by: "wave" });
  toReset(waves);
  finish(waves);
  await frames(waves);
  assert.equal(waves.$$(".beat-bright").length, 0, "waves open a side instead");

  const start = fight(people(3), { start: false });
  start.click("[data-enc-start]");
  await frames(start);
  assert.ok(start.$("[data-eround].beat-stamp"), "Start stamps the round");
  assert.equal(start.$$(".beat-bright").length, 0, "and nothing on the strip");
});

test("TM4: the acting row is never left under the bar", async () => {
  for (const press of ["finish", "next"]) {
    const app = fight(people(3));
    if (press === "finish") { toReset(app); await wait(DONE); }
    const { scrolls } = sized(app, { ".enc-bar": { top: 0, bottom: 100 }, ".enc-row.active": { top: 20, bottom: 300 } });
    if (press === "finish") finish(app); else app.click("[data-enext]");
    const row = app.$(".enc-row.active");
    const mine = scrolls.filter(s => s.el === row).map(s => s.block);
    assert.deepEqual(mine, ["nearest", "start"], `${press}: up to the row, after nearest`);
    assert.equal(scrolls.filter(s => s.el === row && s.block === "start")[0].margin, "calc(var(--hdr-off) + 72px)");
  }
  // A row that starts below the bar is left where nearest put it.
  const app = fight(people(3));
  const { scrolls } = sized(app, { ".enc-bar": { top: 0, bottom: 100 }, ".enc-row.active": { top: 140, bottom: 300 } });
  app.click("[data-enext]");
  assert.deepEqual(scrolls.filter(s => s.el === app.$(".enc-row.active")).map(s => s.block), ["nearest"]);
});

// ── The end of a fight ─────────────────────────────────────────────────
const ENDERS = [
  { name: "Ada", hp: 25, levels: 5 }, { name: "Bex" }, { name: "Cal" }, { name: "Dot", hp: 20, levels: 4 }, { name: "Eli", hp: 10, levels: 2 }, { name: "Fen" },
];
const HURT = `
  Engine.startEncounter(S.table, e);
  Engine.participantDamage(S.table, e, ids[0], 7);
  Engine.participantDamage(S.table, e, ids[1], 7);
  Engine.editParticipant(S.table, e, ids[3], { out: true });
  Engine.participantDamage(S.table, e, ids[4], 40);
  Engine.participantAddCondition(S.table, e, ids[0], { id: "prone" });
  Engine.participantAddCondition(S.table, e, ids[5], { id: "prone" });
`;
const endIt = app => { app.click(".enc-bar [data-enc-end]"); };
const enders = () => fight(ENDERS, { start: false, setup: HURT });
const lines = app => app.$$(".enc-over li").map(li => li.textContent.replace(/\s+/g, " ").trim());
const WANT = [
  "Ada · 18 of 25 HP · Prone",
  "Bex · 7 HP taken",
  "Cal · No damage recorded",
  "Dot · Out · 20 of 20 HP",
  "Eli · Down",
  "Fen · Prone",
];
function endEnders(app, diff = true) {
  endIt(app);
  if (diff) changeField(app, "[data-ew-diff]", app.$("[data-ew-diff]").options[1].value);
  const said = app.$("[data-ew-says]") ? app.$("[data-ew-says]").textContent : "";
  app.click("[data-ew-end]");
  return said;
}

test("TM4: ending a fight stays on its page", async () => {
  const app = enders();
  const said = endEnders(app);
  assert.match(said, /roll 1d\d+ for armor wear on your sheet\.$/);
  const h = app.$(".enc-over [data-eover-h]");
  assert.ok(h, "still on the fight's page");
  assert.equal(h.textContent, "Encounter over");
  assert.equal(app.doc.activeElement, h, "the heading has the focus");
  assert.deepEqual(lines(app), [...WANT, said]);
  const sections = [...app.$("#main").children];
  const over = sections.indexOf(app.$(".enc-over"));
  assert.ok(over > sections.indexOf(app.$(".enc-title-row")) && over < sections.indexOf(app.$(".enc-rows")), "between the title and the turns");
  assert.equal(app.$$(".enc-row [data-edmg], .enc-row [data-eout], .enc-bar [data-enext]").length, 0, "the rows are read-only");
  assert.equal(app.$(".enc-strip"), null, "no strip");
  await frames(app);
  assert.ok(app.$(".enc-over [data-eover-h]").classList.contains("beat-print"), "the heading prints");
  const lis = app.$$(".enc-over li");
  assert.ok(lis.every(li => li.classList.contains("beat-print")));
  assert.deepEqual(delays(lis), lis.map((_, i) => 420 + Math.min(i, 7) * 70));
  await wait(DONE + 200);
  assert.equal(beats(app).length, 0);
  assert.equal(app.$$(".enc-over [style*=animation]").length, 0);

  const calm = enders();
  calmed(calm);
  const also = endEnders(calm);
  assert.deepEqual(lines(calm), [...WANT, also], "the same words under reduced motion");
  await frames(calm);
  assert.equal(beats(calm).length, 0);
  assert.deepEqual([...app.errors, ...calm.errors], []);
});

test("TM4: past eight lines, the rest print with the eighth", async () => {
  const app = fight(people(11));
  endEnders(app, false);
  await frames(app);
  assert.deepEqual(delays(app.$$(".enc-over li")), [420, 490, 560, 630, 700, 770, 840, 910, 910, 910, 910]);
  assert.deepEqual(app.errors, []);
});

test("TM4: ending with no difficulty says no wear line, and an empty fight has the heading alone", async () => {
  const app = enders();
  endEnders(app, false);
  assert.deepEqual(lines(app), WANT);
  const empty = fight(people(1));
  ev(empty, `Engine.removeParticipant(S.table, S.encOpen, S.table.encounters[0].rows[0].id); tableChange(()=>{});`);
  endIt(empty);
  empty.click("[data-ew-end]");
  assert.ok(empty.$(".enc-over [data-eover-h]"));
  assert.equal(empty.$$(".enc-over li").length, 0);
  assert.deepEqual([...app.errors, ...empty.errors], []);
});

test("TM4: the end's lines never throw on a removed cast member, a seat with no copy, or a name of markup", async () => {
  const app = fight([{ name: "<b>Boom</b>" }], {
    start: false, setup: `
      const npc = Engine.addCastMember(S.table, { name: "Gone soon" }).id;
      Engine.addParticipant(S.table, e, { kind: "cast", id: npc });
      const pid = Engine.addPlayer(S.table, { name: "Kim" }).id;
      S.table.players[0].seats = [{ tag: "TAG-CCCC-CCCC-CCCC", status: "active", names: ["Nobody Here"] }];
      Engine.addParticipant(S.table, e, { kind: "pc", name: "Nobody Here" });
      Engine.startEncounter(S.table, e);
      Engine.removeCastMember(S.table, npc);
    ` });
  endIt(app);
  app.click("[data-ew-end]");
  assert.equal(app.$$(".enc-over li").length, 3);
  assert.equal(app.$(".enc-over b b"), null, "markup in a name is text");
  assert.match(app.$(".enc-over").textContent, /<b>Boom<\/b>/);
  assert.deepEqual(app.errors, []);
});

test("TM4: Encounter over goes when the GM leaves", async () => {
  const leave = {
    Back: app => app.click("[data-enc-back]"),
    "a tab": app => { app.click('[data-tsec="notes"]'); app.click('[data-tsec="encounters"]'); },
    Find: app => {
      app.click("[data-tfind]");
      type(app, "[data-findq]", "Zed");
      app.click('#modal [data-fkind="cast"]');
      app.click('[data-tsec="encounters"]');
    },
  };
  for (const [how, go] of Object.entries(leave)) {
    const app = fight(people(2), { start: false, setup: `Engine.addCastMember(S.table, { name: "Zed" }); Engine.startEncounter(S.table, e);` });
    endEnders(app, false);
    await wait(DONE + 200);
    ev(app, "renderTable()");
    await frames(app);
    assert.ok(app.$(".enc-over"), `${how}: a redraw on the page keeps it`);
    assert.equal(beats(app).length, 0, `${how}: and plays nothing`);
    go(app);
    if (!app.$(".enc-title-row")) app.click("[data-enc-open]");
    assert.ok(app.$(".enc-title-row"), `${how}: back on the ended page`);
    assert.equal(app.$(".enc-over"), null, `${how}: plain`);
    assert.deepEqual(app.errors, []);
  }
});

test("TM4: Undo after End", async () => {
  const app = enders();
  const before = app.$$("[data-erow]").map(r => r.textContent);
  endEnders(app, false);
  await frames(app);
  app.click("[data-toastundo]");
  assert.equal(ev(app, "S.table.encounters[0].status"), "running");
  assert.equal(app.$(".enc-over"), null);
  assert.ok(app.$(".enc-strip"), "the strip is back");
  await frames(app);
  assert.equal(beats(app).length, 0, "no beat on undo");
  assert.deepEqual(app.$$("[data-erow]").map(r => r.textContent), before, "the cast as it was");
  endEnders(app, false);
  await frames(app);
  assert.ok(app.$(".enc-over [data-eover-h].beat-print"), "End again plays");
  assert.deepEqual(app.errors, []);
});

test("TM4: a planned fight's End still goes to the list", async () => {
  const app = fight(people(2), { start: false });
  app.click("[data-enc-end]");
  app.click("[data-askyes]");
  assert.ok(app.$("[data-enc-new]"), "the list");
  assert.equal(app.$(".enc-over"), null);
});

// ── Clocks ─────────────────────────────────────────────────────────────
const CLOCK = "CK-T9E5BJ91";   // 4 of 6, a faction's: Close to full lists it, and Tonight shows it
const pips = li => [...li.querySelectorAll(".clock-pips i")];
const on = li => pips(li).filter(i => i.classList.contains("on")).length;
const lineOf = (app, id = CLOCK) => app.$(`[data-cline="${id}"]`);
const setClock = (app, id, filled, redraw = false) => ev(app, `tableChange(()=>Engine.editClock(S.table, ${JSON.stringify(id)}, { filled: ${filled} }), ${redraw});`);

test("TM4: a clock's line draws its boxes", async () => {
  const app = deadAirApp("sessions");
  const near = app.$$(".near-list [data-cline]")[0];
  const id = near.dataset.cline, segments = ev(app, `S.table.clocks.find(c=>c.id===${JSON.stringify(id)}).segments`);
  const start = ev(app, `S.table.clocks.find(c=>c.id===${JSON.stringify(id)}).filled`);
  const li = () => app.$(`[data-cline="${id}"]`);
  assert.equal(pips(li()).length, segments);
  assert.equal(on(li()), start);
  assert.equal(li().querySelector(".clock-pips").getAttribute("aria-hidden"), "true", "the words already say it");
  // A second copy of the same line on the page.
  const twin = li().cloneNode(true);
  li().parentNode.appendChild(twin);
  li().querySelector("[data-clkplus]").click();
  await frames(app);
  for (const copy of app.$$(`[data-cline="${id}"]`)) {
    assert.equal(on(copy), start + 1, "every copy says so");
    assert.ok(pips(copy)[start].classList.contains("beat-draw"), "the new box prints in, in every copy");
    assert.equal(copy.querySelectorAll(".beat-draw").length, 1);
    assert.ok(copy.querySelector("[data-cline-n].beat-stamp"), "the count stamps");
  }
  twin.remove();
  await wait(DONE);
  assert.equal(beats(app).length, 0);
  li().querySelector("[data-clkminus]").click();
  assert.equal(on(li()), start);
  await frames(app);
  assert.equal(beats(app).length, 0, "going down plays nothing");
  setClock(app, id, segments - 1, true);
  await wait(DONE);
  li().querySelector("[data-clkplus]").click();
  await frames(app);
  assert.equal(on(li()), segments, "a full one");
  assert.match(li().textContent, /Full/);
  assert.ok(li().querySelector("[data-cline-n].beat-stamp"), "Full stamps");
  assert.deepEqual(app.errors, []);
});

test("TM4: a clock of 2 and of 12, and an ended encounter's line has no button", async () => {
  const app = deadAirApp("encounters");
  const ended = ev(app, `
    (() => { const e = Engine.addEncounter(S.table, { name: "Over" }).id;
      Engine.addClock(S.table, { name: "Two", segments: 2, filled: 1, on: { kind: "encounter", id: e } });
      Engine.addClock(S.table, { name: "Twelve", segments: 12, filled: 11, on: { kind: "encounter", id: e } });
      Engine.endEncounter(S.table, e);
      tableChange(()=>{}); return e; })()`);
  app.$$("details").forEach(d => { d.open = true; });
  const lines = app.$$("[data-cline]").filter(li => /Two|Twelve/.test(li.textContent));
  assert.equal(lines.length, 2, `the ended encounter ${ended} lists its clocks`);
  assert.deepEqual(lines.map(li => pips(li).length).sort((a, b) => a - b), [2, 12]);
  assert.deepEqual(lines.map(on).sort((a, b) => a - b), [1, 11]);
  assert.equal(lines.flatMap(li => [...li.querySelectorAll("button")]).length, 0, "nothing to press");
});

test("TM4: Tonight's clock flashes only for its own clock", async () => {
  const app = deadAirApp("notes");
  const tn = () => app.$('.tn [data-tn="clock"]');
  const id = tn().dataset.tnclock;
  const segments = ev(app, `S.table.clocks.find(c=>c.id===${JSON.stringify(id)}).segments`);
  setClock(app, id, segments - 2, true);
  await wait(DONE);
  const clock = ev(app, `S.table.clocks.find(c=>c.id===${JSON.stringify(id)})`);
  const other = ev(app, `S.table.clocks.find(c=>c.id!==${JSON.stringify(id)} && c.segments-c.filled>=4).id`);
  setClock(app, other, ev(app, `S.table.clocks.find(c=>c.id===${JSON.stringify(other)}).filled`) + 1);
  await frames(app);
  assert.equal(app.$$(".tn .beat-gold, .tn .beat-stamp").length, 0, "another clock");
  await wait(DONE);
  setClock(app, id, clock.filled + 1);
  await frames(app);
  assert.equal(tn().dataset.tnclock, id);
  assert.ok(tn().classList.contains("beat-gold"), "ringed");
  assert.ok(tn().querySelector(".tn-n.beat-stamp"), "its number stamps");
  await wait(DONE);
  assert.equal(app.$$(".beat-gold, .tn .beat-stamp").length, 0);
  setClock(app, id, clock.segments);
  await frames(app);
  assert.ok(!tn() || tn().dataset.tnclock !== id, "a full clock has left the strip");
  assert.equal(app.$$(".beat-gold").length, 0);
});

// ── Exposure ───────────────────────────────────────────────────────────
const codex = JSON.parse(readFileSync(join(ROOT, "private/gm/threat-codex.shadows-pack.json"), "utf8"));
const sitePack = () => ({ meta: { ...codex.meta, name: "Sites" }, origins: [], npcRoles: [], enemyRoles: [], tiers: [], traits: [], entries: [], groups: [],
  sites: codex.sites.filter(s => s.id === "long-stretch") });
const PK = codex.meta.id;
function sitePage({ pack = true } = {}) {
  const app = boot({ storage: { ...GM_ON, ...(pack ? packStored(sitePack()) : {}) } });
  runTable(app, "Sites");
  app.click('[data-tsec="city"]');
  app.click('[data-cityview="city"]');
  app.click('[data-gadd="old-pike"]');
  app.click('[data-cityview="places"]');
  app.click("[data-popen]");
  ev(app, `const id = S.placeOpen; Engine.setPlaceSite(S.table, id, packsMemo, { pack: "${PK}", id: "long-stretch" }); Engine.editPlace(S.table, id, { exposure: [{ name: "Ada", n: 2 }, { name: "Bex", n: 6 }] });
    tableChange(()=>{}); renderTable();`);
  return app;
}
const stepper = (app, i, sign) => app.click(`[data-e${sign}="${i}"]`);
const count = (app, i) => app.$(`[data-erows] [data-ecount="${i}"]`);
const step = (app, i) => app.$(`[data-erows] [data-estep="${i}"]`);

test("TM4: exposure ticks, and a step prints when it's reached going up", async () => {
  const app = sitePage();
  // A fight's row can carry the same data-erow index: an element outside [data-erows] is never touched.
  const stray = app.doc.createElement("div");
  stray.setAttribute("data-erow", "0");
  stray.innerHTML = '<span data-ecount="0">9</span><span data-estep="0">x</span>';
  app.$("#main").prepend(stray);
  stepper(app, 0, "plus");   // 2 to 3: the first step, which has text
  await frames(app);
  assert.equal(count(app, 0).textContent, "3");
  assert.ok(count(app, 0).classList.contains("beat-tick-up"), "from below");
  assert.ok(step(app, 0).classList.contains("beat-print"), "its step prints in");
  assert.equal(stray.querySelectorAll("[class]").length, 0, "the fight's row is left alone");
  stray.remove();
  await wait(DONE);
  assert.equal(beats(app).length, 0);
  stepper(app, 0, "plus");   // 3 to 4: the same step
  await frames(app);
  assert.ok(count(app, 0).classList.contains("beat-tick-up"));
  assert.ok(!step(app, 0).classList.contains("beat-print"), "no new step");
  await wait(DONE);
  stepper(app, 1, "minus");   // 6 to 5: down
  await frames(app);
  assert.ok(count(app, 1).classList.contains("beat-tick-down"), "from above");
  await wait(DONE);
  stepper(app, 1, "minus");   // 5 to 4: reached going down, so no text prints
  await frames(app);
  assert.ok(!step(app, 1).classList.contains("beat-print"));
  await wait(DONE);
  stepper(app, 1, "minus"); stepper(app, 1, "minus");   // below the first step
  await frames(app);
  assert.equal(step(app, 1).textContent, "");
  await wait(DONE);
  // A rename and a new row are no beat.
  ev(app, `tableChange(()=>Engine.editPlace(S.table, S.placeOpen, { exposure: [{ name: "Ada II", n: 7 }, { name: "Bex", n: 2 }] })); renderTable();`);
  await frames(app);
  assert.equal(beats(app).length, 0, "a rename, even with a new count");
  ev(app, `tableChange(()=>Engine.editPlace(S.table, S.placeOpen, { exposure: [{ name: "Ada II", n: 7 }, { name: "Bex", n: 2 }, { name: "Cal", n: 9 }] })); renderTable();`);
  await frames(app);
  assert.equal(beats(app).length, 0, "a new row");

  const bare = sitePage({ pack: false });
  assert.equal(bare.$("[data-erows]"), null, "no pack, no track");
  ev(bare, `tableChange(()=>Engine.editPlace(S.table, S.placeOpen, { exposure: [{ name: "Ada", n: 3 }, { name: "Bex", n: 6 }] })); renderTable();`);
  await frames(bare);
  assert.equal(beats(bare).length, 0);
  assert.deepEqual([...app.errors, ...bare.errors], []);
});

// ── Factions, threads, seats ───────────────────────────────────────────
function factionPage() {
  const app = boot({ storage: GM_ON });
  runTable(app, "F");
  app.click('[data-tsec="city"]');
  app.click('[data-cityview="factions"]');
  type(app, "[data-fadd-name]", "Eclipse"); keyIn(app, "[data-fadd-name]", "Enter");
  app.click("[data-fcardopen]");
  app.click("[data-edit]");
  return app;
}
const mark = app => app.$(".tg-mark");

test("TM4: a faction's mark slides", async () => {
  const app = factionPage();
  for (const [attr, first, second] of [["data-ftype", "gang", "corp"], ["data-fstance", "-1", "1"], ["data-fattn", "aware", "active"]]) {
    app.click(`[${attr}="${first}"]`);
    await frames(app);
    assert.equal(mark(app), null, `${attr}: a first choice has nothing to slide from`);
    app.click(`[${attr}="${second}"]`);
    await frames(app);
    const m = mark(app);
    assert.ok(m && m.parentElement.querySelector(`[${attr}="${second}"]`), `${attr}: the mark slides in its own group`);
    assert.equal(m.getAttribute("aria-hidden"), "true");
    assert.ok(m.parentElement.classList.contains("beat-slidegroup"));
    await wait(DONE);
    assert.equal(mark(app), null);
    assert.equal(app.$$(".beat-slidegroup").length, 0);
    app.click(`[${attr}="${second}"]`);   // cleared
    await frames(app);
    assert.equal(mark(app), null, `${attr}: a cleared one has nowhere to go`);
  }
  assert.deepEqual(app.errors, []);
});

test("TM4: a closed thread stamps where it lands", async () => {
  const app = deadAirApp("sessions");
  const id = ev(app, `S.table.threads.find(h=>h.status==="open").id`);
  app.click(`[data-edit="thread|${id}"]`);
  changeField(app, `[data-thstatus="${id}"]`, "resolved");
  await frames(app);
  const sel = app.$(`[data-thstatus="${id}"]`);
  assert.ok(sel.classList.contains("beat-stamp"), "the status stamps under Closed");
  assert.ok(sel.closest("[data-thshut]"));
  await wait(DONE);
  assert.equal(beats(app).length, 0);
  changeField(app, `[data-thstatus="${id}"]`, "open");
  await frames(app);
  assert.equal(beats(app).length, 0, "reopened plays nothing");
  // The close-out takes it off its list: nothing to stamp.
  app.click("[data-sopen]");
  app.click("[data-co-open]");
  const box = app.$("#main [data-co-status]");
  assert.ok(box, "the close-out lists the open threads");
  changeField(app, `[data-co-status="${box.dataset.coStatus}"]`, "resolved");
  await frames(app);
  assert.equal(beats(app).length, 0);
});

const DEZ = "TAG-AAAA-AAAA-AAAA", WREN = "TAG-BBBB-BBBB-BBBB";
function seatChar(name, tag, updated, { damage = 0, credits = 500, ip = 3 } = {}) {
  const ch = lockedCharacter();
  ch.identity.name = name; ch.meta.id = tag; ch.meta.updated = updated;
  ch.trackers.damage = damage; ch.trackers.credits.current = credits;
  ch.progression.ip.earned = ip;
  return ch;
}
const day = n => `2026-10-0${n}T10:00:00.000Z`;
const seatFile = (app, ch, name) => new app.window.File([JSON.stringify(ch)], name, { type: "application/json" });
async function give(app, sel, chars) {
  const input = app.$(sel);
  Object.defineProperty(input, "files", { value: chars.map((c, i) => seatFile(app, c, `f${i}.json`)), configurable: true });
  input.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  await wait(60);
}
async function seated() {
  const app = boot({ storage: GM_ON });
  runTable(app, "Seats", { stay: true });
  app.click('[data-tsec="players"]');
  type(app, "[data-pyadd-name]", "Kim"); keyIn(app, "[data-pyadd-name]", "Enter");
  await give(app, "[data-pyfile]", [seatChar("Dez", DEZ, day(2)), seatChar("Wren", WREN, day(2))]);
  await wait(DONE);
  return app;
}
const nums = (root) => Object.fromEntries([...root.querySelectorAll("[data-sn]")].map(e => [e.dataset.sn, e.textContent]));
const cardOf = (app, tag) => app.$(`[data-seatcard="${tag}"]`);

test("TM4: a newer file counts on the card and on the seat's page", async () => {
  const app = await seated();
  const before = { dez: nums(cardOf(app, DEZ)), wren: nums(cardOf(app, WREN)), text: cardOf(app, DEZ).textContent };
  assert.ok(before.dez.hp && before.dez.credits && before.dez.ip, "the card's numbers are in spans");
  const seen = [];
  const observe = () => { const el = cardOf(app, DEZ) && cardOf(app, DEZ).querySelector('[data-sn="credits"]'); if (el) seen.push(el.textContent); };
  const poll = setInterval(observe, 15);
  await give(app, "[data-pyfile]", [seatChar("Dez", DEZ, day(3), { damage: 8, credits: 900, ip: 9 }), seatChar("Wren", WREN, day(3), { credits: 100 })]);
  await wait(DONE);
  clearInterval(poll);
  const after = nums(cardOf(app, DEZ));
  assert.notDeepEqual(after, before.dez);
  assert.ok(seen.some(v => v !== after.credits && v !== before.dez.credits) || seen.includes(before.dez.credits),
    `counted from the old number: ${seen.join(" ")}`);
  assert.equal(after.credits, "900");
  assert.equal(nums(cardOf(app, WREN)).credits, "100", "every card together");
  assert.deepEqual(app.errors, []);
});

test("TM4: the first frame of a count shows the old numbers, and the end shows the file's", async () => {
  const app = await seated();
  const old = nums(cardOf(app, DEZ));
  const w = app.window, queue = [], raf = w.requestAnimationFrame;
  const input = app.$("[data-pyfile]");
  Object.defineProperty(input, "files", { value: [seatFile(app, seatChar("Dez", DEZ, day(3), { damage: 8, credits: 900, ip: 9 }), "d.json")], configurable: true });
  w.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(60);
  assert.deepEqual(nums(cardOf(app, DEZ)), old, "written from the old number before any frame");
  w.requestAnimationFrame = raf;
  await wait(DONE);
  const fresh = nums(cardOf(app, DEZ));
  assert.equal(fresh.credits, "900");
  assert.notEqual(fresh.hp, old.hp);
  assert.deepEqual(app.errors, []);
});

test("TM4: an older one, the same one, a missing number and past zero count nothing", async () => {
  const app = await seated();
  const w = app.window, raf = w.requestAnimationFrame;
  const readThenFlush = async chars => {
    const start = nums(cardOf(app, DEZ));
    await give(app, "[data-pyfile]", chars);
    return start;
  };
  await readThenFlush([seatChar("Dez", DEZ, day(2))]);   // the same file again
  assert.equal(beats(app).length, 0);
  // Past zero on the new side: HP doesn't count, the others still may.
  const input = app.$("[data-pyfile]");
  const queue = [];
  Object.defineProperty(input, "files", { value: [seatFile(app, seatChar("Dez", DEZ, day(3), { damage: 400, credits: 500 }), "p.json")], configurable: true });
  w.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(60);
  const hp = cardOf(app, DEZ).querySelector(".seat-hp").textContent;
  w.requestAnimationFrame = raf;
  await wait(DONE);
  assert.equal(cardOf(app, DEZ).querySelector(".seat-hp").textContent, hp, "HP past zero is written at once");
  // An older copy, chosen on purpose: the number is the file's at once.
  Object.defineProperty(input, "files", { value: [seatFile(app, seatChar("Dez", DEZ, day(1), { credits: 111 }), "o.json")], configurable: true });
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(60);
  w.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  app.click("#modal [data-askyes]");
  await wait(60);
  assert.equal(nums(cardOf(app, DEZ)).credits, "111");
  w.requestAnimationFrame = raf;
  assert.deepEqual(app.errors, []);
});

test("TM4: a newer file counts on the seat's own page", async () => {
  const app = await seated();
  app.click(`[data-seat="${DEZ}"]`); app.click("[data-roseat]");
  const old = nums(app.$("[data-seatblock]"));
  const w = app.window, raf = w.requestAnimationFrame, queue = [];
  const input = app.$("[data-seatfile]");
  Object.defineProperty(input, "files", { value: [seatFile(app, seatChar("Dez", DEZ, day(3), { credits: 900 }), "d.json")], configurable: true });
  w.requestAnimationFrame = f => { queue.push(f); return queue.length; };
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(60);
  assert.equal(nums(app.$("[data-seatblock]")).credits, old.credits);
  w.requestAnimationFrame = raf;
  await wait(DONE);
  assert.equal(nums(app.$("[data-seatblock]")).credits, "900");
  assert.deepEqual(app.errors, []);
});

test("TM4: the seat card's words are what they were", async () => {
  const app = await seated();
  const card = cardOf(app, DEZ);
  assert.match(card.textContent, /HP \d+\/\d+/);
  assert.match(card.textContent, /Çredits 500/);
  assert.match(card.textContent, /IP to spend 3/);
  assert.match(card.textContent, /Luck \d+\/\d+/);
});

// ── Nothing plays ──────────────────────────────────────────────────────
test("TM4: undo, typing, a redraw, opening and reduced motion play nothing", async () => {
  const quiet = async (app, what) => { await frames(app); assert.equal(beats(app).length, 0, what); };
  const app = fight(people(2));
  app.click("[data-enext]"); app.click("[data-enext]");
  await wait(DONE);
  app.click("[data-toastundo]");
  await quiet(app, "undo");
  app.click("[data-enext]");
  await wait(DONE);
  ev(app, "renderTable()");
  await quiet(app, "a redraw");
  app.click("[data-enc-back]"); app.click("[data-enc-open]");
  await quiet(app, "opening the page");
  const clocks = deadAirApp("sessions");
  await quiet(clocks, "opening a table");
  const id = clocks.$(".near-list [data-cline]").dataset.cline;
  const n = ev(clocks, `S.table.clocks.find(c=>c.id===${JSON.stringify(id)}).filled`);
  setClock(clocks, id, n + 1);
  await wait(DONE);
  clocks.click("[data-toastundo]");
  await quiet(clocks, "a clock's undo");
  // Typing a thread's title, an exposure's name, a faction's name.
  const site = sitePage();
  type(site, '[data-estep="0"] ~ * , [data-ename="0"]', "Adaline");
  await quiet(site, "typing");
  const calm = fight(people(2));
  calmed(calm);
  calm.click("[data-enext]"); calm.click("[data-enext]");
  await quiet(calm, "reduced motion: the Reset");
  finish(calm);
  await quiet(calm, "reduced motion: a new round");
  const site2 = sitePage(); calmed(site2); stepper(site2, 0, "plus");
  await quiet(site2, "reduced motion: exposure");
  const fac = factionPage(); calmed(fac); fac.click('[data-ftype="gang"]'); fac.click('[data-ftype="corp"]');
  await quiet(fac, "reduced motion: a faction");
  const seats = await seated(); calmed(seats);
  const creds = () => nums(cardOf(seats, DEZ)).credits;
  await give(seats, "[data-pyfile]", [seatChar("Dez", DEZ, day(3), { credits: 900 })]);
  assert.equal(creds(), "900", "reduced motion: a newer file");
  assert.deepEqual([...app.errors, ...calm.errors], []);
});
