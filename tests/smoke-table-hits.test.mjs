/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This file: hits you can see (Decision 371, TM2). A hit, a heal or a new Condition plays once on the row and on the
 * person's chip; the strip goes to whoever was hit off its edge and comes back. Where things land on screen, and that the
 * HP line clears the bar and the toast, is measured in real Chromium (tools/phone-check.mjs): jsdom has no layout, so the
 * trip's scroll arithmetic here gets widths of its own (`laidOut`, as smoke-table-strip does).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, GM_ON, lockedCharacter, deadAirApp, runTable, tableCard, type, wizCss } from "./smokekit.mjs";

const wait = ms => new Promise(r => setTimeout(r, ms));
const FRAME = 60, RUN = 1150, TRIP_RUN = 2100;
/** Two of the page's own frames: a draw's beats are added in the first, so what would play has played by now. */
const frames = app => new Promise(r => app.window.requestAnimationFrame(() => app.window.requestAnimationFrame(() => r())));
/** A typed field draws late: wait for the draw itself (`ready` sees it), then its frames. */
async function drawn(app, ready){
  for (let i = 0; i < 400 && !ready(); i++) await wait(5);
  assert.ok(ready(), "the draw landed");
  await frames(app);
}
const calmed = app => { app.window.matchMedia = media => ({ media, matches: /prefers-reduced-motion:\s*reduce/.test(media), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); };
const ev = (app, expr) => app.window.eval(expr);
const clinic = () => { const app = deadAirApp("encounters"); app.click('[data-tn="fight"]'); return app; };
const rowNamed = (app, name) => app.$$("[data-erow]").find(li => li.querySelector(".enc-name").textContent === name);
const idNamed = (app, name) => rowNamed(app, name).dataset.erow;
const row = (app, id) => app.$(`[data-erow="${id}"]`);
const chip = (app, id) => app.$(`.enc-strip [data-echip="${id}"]`);
const health = (app, id) => row(app, id).querySelector(".enc-health");
const text = (app, id) => health(app, id).textContent;
const float = (app, id) => row(app, id).querySelector(".beat-float");
const LEFT = ".beat-float, .beat-seg, .beat-hurt, .beat-heal, .beat-pain, .beat-pop, .enc-cond.beat-print, .enc-markn.beat-stamp, .enc-broke.beat-stamp, .enc-down.beat-stamp";
const left = app => app.$$(LEFT);
/** A press: the engine writes, then tableChange draws and plays it. */
const press = (app, js, extra = "") => ev(app, `${js}; tableChange(()=>{}${extra});`);
const damage = (app, id, n) => press(app, `Engine.participantDamage(S.table, S.encOpen, ${JSON.stringify(id)}, ${n})`);
const hurtByForm = (app, id, n, sign = 1) => {
  app.click(`[data-edmg="${id}|${sign}"]`);
  app.$("[data-edmgn]").value = String(n);
  app.$("[data-edmgform]").dispatchEvent(new app.window.Event("submit", { bubbles: true, cancelable: true }));
};
const changeField = (app, sel, value) => { const el = app.$(sel); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

/** A table with one encounter of `rows` ({ name, hp, levels }), open on its page. `start` runs it. */
function fight(rows, { start = true, setup = "" } = {}) {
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
    ${setup}
    ${start ? "Engine.startEncounter(S.table, e);" : ""}
    tableChange(()=>{});
  `);
  app.click("[data-enc-open]");
  return app;
}
const names = n => Array.from({ length: n }, (_, i) => ({ name: String.fromCharCode(65 + i), hp: 20, levels: 4 }));

// ── A claimed seat ─────────────────────────────────────────────────────
const DEZ_TAG = "TAG-EEEE-EEEE-EEEE";
function dez(extra = {}) {
  const ch = lockedCharacter();
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.identity.name = "Dez"; ch.meta.id = DEZ_TAG; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  ch.armor = [{ id: "reinforced-denim-vest", worn: true, integrityLoss: 1 }];
  return Object.assign(ch, extra);
}
function seatFight(extra = {}) {
  const t = Engine.newTable("Dead Air");
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  assert.ok(Engine.importSeat(t, pid, dez(extra)).ok);
  t.audit = [];
  const app = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(app, "Dead Air").querySelector("[data-topen]").click();
  app.click('[data-tsec="encounters"]');
  type(app, "[data-enc-name]", "Docks"); app.click("[data-enc-new]");
  app.click("[data-enc-player]"); type(app, "[data-enc-pname]", "Dez"); app.click("[data-enc-addplayer]");
  return { app, id: app.$("[data-erow]").dataset.erow, pid };
}

test("TM2: a hit plays on the row and the chip", async () => {
  const app = clinic();
  const id = idNamed(app, "Reclaim drone");
  assert.match(text(app, id), /^HP 12 \/ 15 /);
  hurtByForm(app, id, 7);
  assert.match(text(app, id), /^HP 5 \/ 15 /, "the right value is there first");
  await wait(FRAME);
  assert.equal(float(app, id).textContent, "−7");
  assert.equal(float(app, id).getAttribute("aria-hidden"), "true");
  assert.ok(float(app, id).classList.contains("dn"));
  assert.equal(row(app, id).querySelectorAll(".enc-segs .seg.beat-seg").length, 2, "two segments changed");
  assert.ok(chip(app, id).classList.contains("beat-hurt"));
  await wait(650);
  assert.ok(chip(app, id).classList.contains("beat-hurt") && row(app, id).querySelector(".beat-seg"), "still playing past 550ms, the run a press with no hit gets");
  await wait(RUN);
  assert.equal(left(app).length, 0, "nothing is left behind");
  assert.match(text(app, id), /^HP 5 \/ 15 /);
  assert.deepEqual(app.errors, []);
});

test("TM2: a heal plays in green, and never on the turn", async () => {
  const app = clinic();
  const id = idNamed(app, "Reclaim drone");
  hurtByForm(app, id, 7);
  await wait(RUN);
  hurtByForm(app, id, 3, -1);
  await wait(FRAME);
  assert.equal(float(app, id).textContent, "+3");
  assert.ok(float(app, id).classList.contains("up"));
  assert.ok(chip(app, id).classList.contains("beat-heal"));
  assert.equal(app.$$(".beat-hurt, .beat-slide, .beat-edge").length, 0, "no harm, no turn");
  await wait(RUN);
  assert.equal(left(app).length, 0);
  assert.match(text(app, id), /^HP 8 \/ 15 /);
});

test("TM2: a row with no total counts what it has taken", async () => {
  const app = fight([{ name: "Bare" }, { name: "B", hp: 20, levels: 4 }]);
  const id = idNamed(app, "Bare");
  damage(app, id, 6);
  await wait(FRAME);
  assert.equal(float(app, id).textContent, "−6");
  assert.ok(float(app, id).closest(".enc-takenbox"), "off the taken number");
  assert.equal(health(app, id).querySelector(".enc-hp"), null, "no HP");
  assert.equal(chip(app, id).querySelector(".enc-chip-bar"), null, "no bar");
  await wait(RUN);
  assert.equal(text(app, id), "6 taken");
  assert.equal(health(app, id).querySelector(".enc-count").textContent, "6");
});

test("TM2: going Down stamps the word and doesn't count", async () => {
  const app = fight(names(2));
  const id = idNamed(app, "B");
  damage(app, id, 25);
  await wait(FRAME);
  assert.ok(row(app, id).querySelector(".enc-down.beat-stamp"), "Down stamps");
  assert.equal(row(app, id).querySelector(".enc-count"), null, "nothing counts");
  assert.equal(float(app, id).textContent, "−25", "the amount still floats, past zero and all");
  await wait(RUN);
  damage(app, id, -10);
  await wait(FRAME);
  const num = row(app, id).querySelector(".enc-count");
  assert.ok(Number(num.textContent) < 10, "counts from 0, not from where it was");
  assert.equal(float(app, id).textContent, "+10", "what was healed: the 5 past zero is wiped, not healed");
  await wait(RUN);
  assert.equal(row(app, id).querySelector(".enc-count").textContent, "10");
});

test("TM2: a seat floats what was healed, its keep-past-zero rule or not", async () => {
  // A fight row's heal wipes the past-zero damage whatever the seat's character says (participantDamage).
  for (const keepDamagePastZero of [true, false]){
    const { app, id } = seatFight({ houseRules: { keepDamagePastZero, training: false } });
    const view = () => ev(app, `Engine.encounterView(S.table, S.encOpen).rows[0].health`);
    damage(app, id, view().total + 15);
    await wait(RUN);
    assert.equal(view().pastZero, 15, "15 past zero");
    damage(app, id, -10);
    await wait(FRAME);
    assert.equal(float(app, id).textContent, "+10", `10 healed (rule ${keepDamagePastZero})`);
    assert.equal(view().left, 10);
  }
});

test("TM2: Quick stats that move the Pain Level flash nothing", async () => {
  const app = fight(names(1), { setup: `
    const n = Engine.addParticipant(S.table, e, { kind: "cast", id: Engine.addCastMember(S.table, { name: "Guard" }).id }).id;
    Engine.setRowStats(S.table, e, n, { bod: 1 });
    Engine.participantDamage(S.table, e, n, 20);
  ` });
  const id = idNamed(app, "Guard");
  assert.match(text(app, id), /Pain Level 0/);
  press(app, `Engine.setRowStats(S.table, S.encOpen, "${id}", { bod: 8 })`);
  await frames(app);
  assert.match(text(app, id), /Pain Level 1/, "the level did go up");
  assert.equal(left(app).length, 0);
});

test("TM2: a Condition that adds Pain flashes the tag", async () => {
  const app = fight(names(1));
  const a = idNamed(app, "A");
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${a}", { id: "agonized" })`);
  await wait(FRAME);
  assert.ok(health(app, a).querySelector(".tag.beat-pain"));
});

test("TM2: Pain, a Condition, a Death Mark and broken armor each play once", async () => {
  const app = fight(names(3), { setup: `
    Engine.participantAddCondition(S.table, e, ids[0], { id: "injured", location: "left-arm" });
  ` });
  const a = idNamed(app, "A");
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${a}", { id: "injured", location: "right-arm" })`);
  await wait(FRAME);
  const lis = () => [...row(app, a).querySelectorAll(".enc-conds > li")];
  assert.deepEqual(lis().map(li => li.classList.contains("beat-print")), [false, true], "the second copy, on another limb, is new");
  assert.ok(chip(app, a).querySelector(".enc-chip-cond.beat-pop"));
  await wait(RUN);
  assert.equal(left(app).length, 0);
  // Pain.
  const b = idNamed(app, "B");
  damage(app, b, 10);
  await wait(FRAME);
  assert.ok(health(app, b).querySelector(".tag.beat-pain"), "Pain flashes");
  await wait(RUN);
  // A Death Mark.
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${b}", { id: "dying" })`);
  await wait(RUN);
  press(app, `Engine.participantConditionMarks(S.table, S.encOpen, "${b}", 0, 2)`);
  await wait(FRAME);
  assert.ok(row(app, b).querySelector(".enc-markn.beat-stamp"), "the count stamps");
  assert.equal(row(app, b).querySelector(".enc-markn").textContent, "2/3");
  assert.equal(row(app, b).querySelectorAll(".enc-cond.beat-print").length, 0, "one that was there isn't new");
  await wait(RUN);
  assert.equal(left(app).length, 0);
});

test("TM2: broken armor stamps on an NPC", async () => {
  const app = fight(names(1), { setup: `
    const n = Engine.addParticipant(S.table, e, { kind: "cast", id: Engine.addCastMember(S.table, { name: "Guard" }).id }).id;
    Engine.setRowStats(S.table, e, n, { bod: 6, armor: "kevlar-vest" });
  ` });
  const id = idNamed(app, "Guard");
  assert.match(row(app, id).querySelector(".enc-armor").textContent, /Kevlar Vest/);
  press(app, `const r = S.table.encounters[0].rows.find(x => x.id === "${id}"); r.armorId = "kevlar-vest"; r.armorLoss = 99`);
  await wait(FRAME);
  const word = row(app, id).querySelector(".enc-broke.beat-stamp");
  assert.equal(word && word.textContent, "Compromised");
  await wait(RUN);
  press(app, `S.table.encounters[0].rows.find(x => x.id === "${id}").scrapped = true`);
  await wait(FRAME);
  assert.equal(row(app, id).querySelector(".enc-broke.beat-stamp").textContent, "Scrap");
  await wait(RUN);
  assert.equal(left(app).length, 0);
});

test("TM2: broken armor stamps on a claimed seat", async () => {
  const { app, id } = seatFight();
  assert.match(row(app, id).querySelector(".enc-armor").textContent, /Reinforced Denim Vest/);
  press(app, `const r = S.table.encounters[0].rows.find(x => x.id === "${id}"); r.armorId = "reinforced-denim-vest"; r.armorLoss = 99`);
  await wait(FRAME);
  assert.equal(row(app, id).querySelector(".enc-broke.beat-stamp").textContent, "Compromised");
  await wait(RUN);
  assert.equal(left(app).length, 0);
});

test("TM2: changing a total isn't a hit", async () => {
  const app = fight(names(2));
  const a = idNamed(app, "A");
  damage(app, a, 6);
  await wait(FRAME);
  assert.ok(app.$(".beat-hurt"), "a hit does play");
  await wait(RUN);
  const none = what => assert.equal(app.$$(".beat-float, .beat-seg, .beat-hurt, .beat-heal").length, 0, what);
  // A typed HP, on a change (no input event before it).
  changeField(app, `[data-ehp="${a}"]`, "40");
  await drawn(app, () => /^HP 34 \/ 40 /.test(text(app, a)));
  none("a typed HP");
  assert.match(text(app, a), /^HP 34 \/ 40 /);
  // A typed total that changes the segments.
  changeField(app, `[data-elevels="${a}"]`, "8");
  await drawn(app, () => text(app, a).includes("of 8 Health Levels"));
  none("typed Health Levels");
  // Quick stats.
  press(app, `Engine.editParticipant(S.table, S.encOpen, "${a}", { hp: 30 })`);
  await frames(app);
  none("a total changed by a press");
  // Quick stats on an NPC.
  press(app, `Engine.addParticipant(S.table, S.encOpen, { kind: "cast", id: Engine.addCastMember(S.table, { name: "Guard" }).id })`);
  const g = idNamed(app, "Guard");
  press(app, `Engine.setRowStats(S.table, S.encOpen, "${g}", { bod: 6 })`);
  press(app, `Engine.participantDamage(S.table, S.encOpen, "${g}", 3)`);
  await wait(RUN);
  press(app, `Engine.setRowStats(S.table, S.encOpen, "${g}", { bod: 9 })`);
  await frames(app);
  none("Quick stats on an NPC");
  // A newer sheet in the seat.
  const s = seatFight();
  damage(s.app, s.id, 3);
  await wait(RUN);
  const newer = dez();
  for (const k of Object.keys(newer.stats)) newer.stats[k].base = 8;
  newer.meta.updated = "2026-10-03T10:00:00.000Z";
  s.app.window.__newer = newer;
  press(s.app, `Engine.importSeat(S.table, "${s.pid}", JSON.parse(${JSON.stringify(JSON.stringify(newer))}))`);
  await frames(s.app);
  assert.equal(s.app.$$(".beat-float, .beat-seg, .beat-hurt, .beat-heal").length, 0, "a newer sheet");
});

test("TM2: a typed HP that puts someone Down stamps nothing", async () => {
  const app = fight(names(2));
  const a = idNamed(app, "A");
  damage(app, a, 6);
  await wait(RUN);
  changeField(app, `[data-ehp="${a}"]`, "4");
  await drawn(app, () => row(app, a).querySelector(".enc-down"));
  assert.equal(app.$$(".beat-stamp, .beat-float, .beat-hurt, .beat-seg").length, 0);
});

test("TM2: a second hit ends the first with the right numbers", async () => {
  const app = fight(names(3));
  const a = idNamed(app, "A"), b = idNamed(app, "B");
  // No frame between.
  damage(app, a, 3);
  damage(app, a, 4);
  await wait(FRAME);
  assert.equal(float(app, a).textContent, "−4", "only the second floats");
  assert.equal(app.$$(".beat-float").length, 1);
  // A frame between.
  damage(app, b, 5);
  await wait(FRAME);
  damage(app, b, 2);
  await wait(FRAME);
  assert.equal(app.$$(".beat-float").length, 1);
  assert.equal(float(app, b).textContent, "−2");
  await wait(RUN);
  assert.equal(left(app).length, 0);
  assert.match(text(app, a), /^HP 13 \/ 20 /);
  assert.match(text(app, b), /^HP 13 \/ 20 /);
  assert.equal(row(app, b).querySelector(".enc-count").textContent, "13", "no number caught mid-count");
});

// ── The trip, with widths of its own ───────────────────────────────────
/** jsdom lays nothing out: chips are 100px apart in a strip `window.__stripW` wide (300). */
function laidOut(app) {
  const p = app.window.HTMLElement.prototype, strip = el => el.classList.contains("enc-strip"), isChip = el => el.classList.contains("enc-chip");
  app.window.__stripW = 300;
  Object.defineProperty(p, "offsetLeft", { configurable: true, get(){ return isChip(this) ? 100 * [...this.closest("ul").querySelectorAll(".enc-chip")].indexOf(this) : 0; } });
  Object.defineProperty(p, "offsetWidth", { configurable: true, get(){ return isChip(this) ? 100 : 0; } });
  Object.defineProperty(app.window.Element.prototype, "clientWidth", { configurable: true, get(){ return strip(this) ? app.window.__stripW : 0; } });
  Object.defineProperty(app.window.Element.prototype, "scrollWidth", { configurable: true, get(){ return strip(this) ? 100 * this.querySelectorAll(".enc-chip").length : 0; } });
}
const scroll = app => app.$(".enc-strip").scrollLeft;
const view = (app, id) => { const c = chip(app, id), s = scroll(app), at = c.offsetLeft; return at >= s - 1 && at + 100 <= s + app.window.__stripW + 1; };
const actorId = app => app.$('.enc-strip [aria-current="true"]').dataset.echip;
/** Six rows; the actor is A, first; F is off the strip. */
const six = () => { const app = fight(names(6)); laidOut(app); ev(app, "renderTable()"); return app; };
const THERE = 252, SLIDE = 420;   // where F sits home (100*5-48, clamped to 300), and enough time for a .28s slide
const F = app => idNamed(app, "F");

test("TM2: the strip goes to who was hit and comes back", async () => {
  const app = six();
  assert.equal(scroll(app), 0);
  const f = F(app);
  damage(app, f, 5);
  await wait(SLIDE);
  assert.equal(scroll(app), 300, "there");
  assert.ok(view(app, f));
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 0, "and back");
  assert.ok(view(app, actorId(app)), "the actor in view");
  assert.equal(left(app).length, 0);
});

test("TM2: the chip's beats start when the strip arrives", async () => {
  const app = six();
  const f = F(app);
  damage(app, f, 5);
  await wait(FRAME);
  const c = chip(app, f);
  assert.ok(c.classList.contains("beat-hurt"));
  assert.equal(c.style.animationDelay, "280ms");
});

test("TM2: a chip already in view makes no trip", async () => {
  const app = six();
  damage(app, idNamed(app, "B"), 5);
  await wait(SLIDE);
  assert.equal(scroll(app), 0);
  assert.equal(ev(app, "stripTrip"), null);
  assert.equal(chip(app, idNamed(app, "B")).style.animationDelay, "");
});

test("TM2: another hit ends the first and returns to the first place", async () => {
  const app = six();
  const f = F(app), e = idNamed(app, "E");
  app.$(".enc-strip").scrollLeft = 0;
  damage(app, f, 5);
  await wait(SLIDE);
  damage(app, e, 3);
  assert.match(text(app, f), /^HP 15 \/ 20 /, "the first one's numbers are right");
  await wait(SLIDE);
  assert.equal(scroll(app), 300, "E is in view where the strip is, so it stays");
  assert.equal(ev(app, "stripTrip.back"), 0, "the first back");
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 0);
  assert.equal(left(app).length, 0);
});

test("TM2: Next during a trip slides to the new actor and doesn't return", async () => {
  const app = six();
  damage(app, F(app), 5);
  await wait(SLIDE);
  app.click("[data-enext]");
  await wait(TRIP_RUN);
  assert.equal(scroll(app), 52, "the new actor's place, one folded chip before");
  assert.ok(view(app, actorId(app)));
  assert.equal(ev(app, "stripTrip"), null);
});

test("TM2: a redraw, Undo or a typed field's late draw puts the strip back at once", async () => {
  for (const [what, act] of [
    ["a redraw", app => ev(app, "renderTable()")],
    ["Undo", app => app.click("[data-toastundo]")],
    ["a typed field", app => changeField(app, `[data-ehp="${idNamed(app, "B")}"]`, "30")],
  ]) {
    const app = six();
    damage(app, F(app), 5);
    await wait(SLIDE);
    assert.equal(scroll(app), 300, what);
    act(app);
    await wait(FRAME);
    assert.equal(scroll(app), 0, `${what}: at back, at once`);
    assert.equal(app.$$(".beat-hurt, .beat-float").length, 0, `${what}: no beat`);
    await wait(TRIP_RUN);
    assert.equal(scroll(app), 0, `${what}: and stays`);
  }
});

test("TM2: a finger or the wheel on the strip leaves it where the GM puts it", async () => {
  for (const kind of ["pointerdown", "wheel"]) {
    const app = six();
    damage(app, F(app), 5);
    await wait(SLIDE);
    assert.equal(scroll(app), 300, `${kind}: it had travelled`);
    app.$(".enc-strip").dispatchEvent(new app.window.Event(kind, { bubbles: true }));
    app.$(".enc-strip").scrollLeft = 123;
    await wait(TRIP_RUN);
    assert.equal(scroll(app), 123, kind);
    ev(app, "renderTable()");
    assert.equal(scroll(app), 123, `${kind}: a redraw keeps it`);
  }
});

test("TM2: a turned phone takes the actor's place if they were in view, else back", async () => {
  // In view before.
  let app = six();
  damage(app, F(app), 5);
  await wait(SLIDE);
  assert.equal(scroll(app), 300, "it had travelled");
  app.window.__stripW = 200;
  ev(app, "stripResized(document.querySelector('.enc-strip'))");
  assert.equal(scroll(app), 0, "the actor's place");
  await wait(TRIP_RUN);
  assert.equal(scroll(app), 0);
  // Scrolled away before the hit: back.
  app = six();
  app.$(".enc-strip").scrollLeft = 150;
  damage(app, F(app), 5);
  await wait(SLIDE);
  app.window.__stripW = 200;
  ev(app, "stripResized(document.querySelector('.enc-strip'))");
  assert.equal(scroll(app), 150, "back");
});

test("TM2: a hit during a turn's slide comes back to the actor's place", async () => {
  const app = six();
  for (let i = 0; i < 3; i++) app.click("[data-enext]");
  await wait(900);
  app.click("[data-enext]");           // the actor is E: the strip is sliding
  await wait(20);
  damage(app, idNamed(app, "A"), 5);   // A is off the strip
  assert.equal(ev(app, "stripTrip.back"), 300);
  await wait(TRIP_RUN);
  assert.ok(view(app, actorId(app)));
});

test("TM2: a GM who had scrolled away gets their place back", async () => {
  const app = six();
  app.$(".enc-strip").scrollLeft = 150;
  damage(app, F(app), 5);
  await wait(SLIDE);
  assert.equal(scroll(app), 300, "it goes");
  await wait(TRIP_RUN - SLIDE);
  assert.equal(scroll(app), 150);
});

test("TM2: Finish the round plays on everyone it hurt and doesn't travel", async () => {
  const app = fight(names(6), { setup: `
    for (const i of [3, 4, 5]) Engine.participantAddCondition(S.table, e, ids[i], { id: "burning" });
  ` });
  laidOut(app); ev(app, "renderTable()");
  for (let i = 0; i < 8 && !app.$("[data-efinish]"); i++) app.click("[data-enext]");
  await wait(900);
  for (const inp of app.$$("[data-esrc]")) type(app, `[data-esrc="${inp.dataset.esrc}"]`, "4");
  app.click("[data-efinish]");
  await wait(FRAME);
  assert.equal(app.$$(".beat-float").length, 3);
  assert.equal(app.$$(".enc-chip.beat-hurt").length, 3);
  assert.equal(ev(app, "stripTrip"), null);
  assert.ok(app.$(".enc-mark.beat-slide"), "beside the marker's sweep");
  await wait(RUN);
  assert.equal(left(app).length, 0);
});

test("TM2: a Reset that hurts one person doesn't travel either", async () => {
  const app = fight(names(6), { setup: `Engine.participantAddCondition(S.table, e, ids[5], { id: "burning" });` });
  laidOut(app); ev(app, "renderTable()");
  for (let i = 0; i < 8 && !app.$("[data-efinish]"); i++) app.click("[data-enext]");
  await wait(900);
  for (const inp of app.$$("[data-esrc]")) type(app, `[data-esrc="${inp.dataset.esrc}"]`, "4");
  app.click("[data-efinish]");
  await wait(SLIDE);
  assert.equal(app.$$(".enc-chip.beat-hurt").length, 1);
  assert.equal(ev(app, "stripTrip"), null);
  assert.equal(scroll(app), 0, "the actor's place, not the burned one's");
});

test("TM2: a chip carries a mark while its person has a Condition, and says how many", () => {
  const app = fight(names(3), { setup: `
    Engine.participantAddCondition(S.table, e, ids[0], { id: "bleeding", location: "left-arm" });
    Engine.participantAddCondition(S.table, e, ids[1], { id: "injured", location: "left-arm" });
    Engine.participantAddCondition(S.table, e, ids[1], { id: "injured", location: "right-arm" });
  ` });
  const said = n => chip(app, idNamed(app, n)).querySelector(".vh").textContent;
  const mark = n => chip(app, idNamed(app, n)).querySelector(".enc-chip-cond");
  assert.match(said("A"), /^A, HP 20 of 20, 1 Condition$/);
  assert.match(said("B"), /^B, HP 20 of 20, 2 Conditions$/);
  assert.equal(mark("A").getAttribute("aria-hidden"), "true");
  assert.equal(mark("C"), null);
  app.click("[data-enext]");
  assert.ok(chip(app, idNamed(app, "A")).closest("li").classList.contains("gone"));
  assert.ok(mark("A"), "folded too");
  for (let i = 0; i < 6 && !app.$("[data-efinish]"); i++) app.click("[data-enext]");
  assert.equal(app.$$(".enc-strip .enc-chip-cond").length, 2, "and at the Reset");
  assert.ok(app.$$(".enc-strip .vh").some(v => v.textContent.includes("2 Conditions")));
});

test("TM2: undo, a redraw, opening the page and reduced motion play nothing", async () => {
  const app = fight(names(2));
  const a = idNamed(app, "A");
  assert.equal(left(app).length, 0, "opening");
  damage(app, a, 5);
  await wait(FRAME);
  assert.ok(app.$(".beat-float"), "a hit does play");
  await wait(RUN);
  app.click("[data-toastundo]");
  await frames(app);
  assert.equal(left(app).length, 0, "undo");
  ev(app, "renderTable()");
  await frames(app);
  assert.equal(left(app).length, 0, "a redraw");
  app.click('[data-tsec="notes"]'); app.click('[data-tsec="encounters"]');
  if (app.$("[data-enc-open]")) app.click("[data-enc-open]");
  await frames(app);
  assert.equal(left(app).length, 0, "a tab switch");
  calmed(app);
  damage(app, a, 5);
  await frames(app);
  assert.equal(left(app).length, 0, "reduced motion");
  assert.match(text(app, a), /^HP 15 \/ 20 /);
  assert.deepEqual(app.errors, []);
});

test("TM2: a redraw before a hit's first frame plays none of it", async () => {
  const app = fight(names(2));
  const a = idNamed(app, "A");
  damage(app, a, 5);
  ev(app, "renderTable()");
  await frames(app);
  assert.equal(left(app).length, 0);
  assert.match(text(app, a), /^HP 15 \/ 20 /);
});

test("TM2: a redraw straight after a finger on the strip keeps the GM's place", async () => {
  const app = six();
  damage(app, F(app), 5);
  await wait(SLIDE);
  const s = app.$(".enc-strip");
  s.dispatchEvent(new app.window.Event("pointerdown", { bubbles: true }));
  s.scrollLeft = 130;
  ev(app, "renderTable()");
  assert.equal(scroll(app), 130);
});

test("TM2: the row's sentences are the same text", async () => {
  const app = clinic();
  const id = idNamed(app, "Reclaim drone");
  const read = () => [".enc-health", ".enc-armor", ".enc-conds"].map(s => { const el = row(app, id).querySelector(s); if (!el) return ""; const c = el.cloneNode(true); c.querySelectorAll(".beat-float").forEach(f => f.remove()); return c.textContent; });
  press(app, `Engine.participantAddCondition(S.table, S.encOpen, "${id}", { id: "bleeding", location: "left-arm" })`);
  damage(app, id, 7);
  const before = read();
  await wait(FRAME);
  assert.ok(float(app, id), "a run is under way");
  await wait(RUN);
  assert.deepEqual(read(), before);
  ev(app, "renderTable()");
  assert.deepEqual(read(), before);
});

test("TM2: a wave's row and a planned fight's row play, with no strip", async () => {
  const wave = fight(names(3));
  wave.click('[data-eby="wave"]');
  assert.equal(wave.$(".enc-strip"), null);
  const a = idNamed(wave, "A");
  damage(wave, a, 5);
  await wait(FRAME);
  assert.equal(float(wave, a).textContent, "−5");
  await wait(RUN);
  const plan = fight(names(2), { start: false });
  const b = idNamed(plan, "B");
  damage(plan, b, 5);
  await wait(FRAME);
  assert.equal(float(plan, b).textContent, "−5");
  assert.equal(row(plan, b).querySelectorAll(".enc-segs .seg.beat-seg").length, 1);
  await wait(RUN);
  assert.equal(left(plan).length, 0);
  assert.deepEqual(wave.errors.concat(plan.errors), []);
});

test("TM2: a row that can't be compared is left out, not thrown", () => {
  const app = fight(names(2));
  const out = ev(app, `
    const t = JSON.parse(JSON.stringify(S.table));
    const before = JSON.parse(JSON.stringify(t));
    const e = t.encounters[0];
    e.rows.push({ id: "R-JNK00001", kind: "cast", cast: { kind: "cast", id: "gone" }, damage: "x", massive: -1, conditions: [{ id: 7 }] });
    before.encounters[0].rows.push({ id: "R-JNK00001", kind: "cast", cast: { kind: "cast", id: "gone" } });
    e.rows.push({ id: "R-SEAT0001", kind: "pc", name: "Nobody", damage: 4, hp: 500, levels: 100, conditions: [] });
    before.encounters[0].rows.push({ id: "R-SEAT0001", kind: "pc", name: "Nobody", damage: 0, hp: 500, levels: 100, conditions: [] });
    JSON.stringify(rowHits(Engine.migrateTable(before), Engine.migrateTable(t)));
  `);
  const hits = JSON.parse(out);
  assert.equal(hits.find(h => h.row === "R-SEAT0001").cells, null, "more than 30 Health Levels draws no segments");
  assert.deepEqual(app.errors, []);
});

test("TM2: after a hit the page asks for the HP line only if it's under the bar", () => {
  const app = fight(names(2));
  const a = idNamed(app, "A");
  const calls = [];
  app.window.HTMLElement.prototype.scrollIntoView = function (o) { calls.push([this.classList[0], o.block]); };
  let healthTop = 40;
  app.window.Element.prototype.getBoundingClientRect = function () {
    return this.classList.contains("enc-bar") ? { top: 0, bottom: 120, left: 0, right: 0, width: 0, height: 120 }
      : this.classList.contains("enc-health") ? { top: healthTop, bottom: healthTop + 20, left: 0, right: 0, width: 0, height: 20 }
      : { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
  };
  hurtByForm(app, a, 3);
  assert.deepEqual(calls, [["enc-row", "nearest"], ["enc-health", "start"]]);
  calls.length = 0; healthTop = 300;
  hurtByForm(app, a, 3, -1);
  assert.deepEqual(calls, [], "already in view: the page stays, whatever the rest of the row does");
  healthTop = app.window.innerHeight - 10;
  hurtByForm(app, a, 3);
  assert.deepEqual(calls, [["enc-row", "nearest"]], "cut off at the foot: the row comes up");
});

test("TM2: the chip's mark, rings and segments read in both themes", () => {
  const css = wizCss().replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel).flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = Object.assign({}, dark, tokens(':root[data-theme="light"]'));
  const hex = (v, t) => { const m = /^var\(--([\w-]+)\)$/.exec(v); return m ? hex(t[m[1]], t) : v; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => c.map(x => x / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const bg = sel => { const r = rules.find(x => x.sel === sel && /background/.test(x.body)); return /background:(var\(--[\w-]+\))/.exec(r.body)[1]; };
  const failed = [];
  for (const [name, t] of [["dark", dark], ["light", light]]) {
    // A chip's ground: the page's own, or panel-2 while acting.
    const grounds = { plain: hex("var(--ground)", t), acting: hex(bg('.enc-chip[aria-current="true"]'), t) };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const token of ["var(--text)", "var(--magenta-text)", "var(--green)"]) {
        const r = ratio(rgb(hex(token, t)), rgb(ground));
        if (r < 3) failed.push(`${name} ${token} on ${g}: ${r.toFixed(2)}`);
      }
    }
    // A segment's fill against its own ground, --panel-2: the emptied one. The partly filled one (.hl-mini .seg i, magenta at
    // 55%) is a known exception, W213: 1.8:1 dark and 2.06:1 light, the player's sheet's own fill from before this, with the HP
    // number beside it saying the same in words.
    for (const token of ["var(--magenta)"]) {
      const r = ratio(rgb(hex(token, t)), rgb(hex("var(--panel-2)", t)));
      if (r < 3) failed.push(`${name} segment ${token}: ${r.toFixed(2)}`);
    }
  }
  assert.ok(dark.text !== light.text);
  assert.ok(rules.some(r => r.sel === ".enc-chip-cond" && /var\(--text\)/.test(r.body)), "the diamond is in --text");
  assert.ok(rules.some(r => r.sel === ".enc-chip.beat-hurt") && rules.some(r => r.sel === ".enc-chip.beat-heal"));
  assert.deepEqual(failed, []);
});
