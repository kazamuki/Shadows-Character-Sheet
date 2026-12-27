/**
 * SM6 B (docs/plans/archive/smoother-for-players/SM6-room-on-a-phone.md): the wizard on a phone. A stat is set from a strip of
 * priced scores (Decision 404), a step's longer text folds behind a button (Decision 403), and a strip's pick draws once.
 * What needs layout (the bars' share of the screen, the chips' row, the text sizes) is phone-check's.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { D, Engine, onStep, clickIn } from "./smokekit.mjs";

const PHONE = { width: 375 }, WIDE = { width: 900 };
const base = (all, more = () => {}) => ch => { for (const id of Object.keys(ch.stats)) ch.stats[id].base = all; more(ch); };
const stats = (mutate, opts = PHONE, extra = {}) => onStep("professional", "heroic", "stats", mutate, extra, opts);
const chips = app => app.$$("#main .ranks .rchip");
const chip = (app, sel) => app.$(`#main [data-rankset="${sel}"]`);
const price = c => c.querySelector("small").textContent;
const open = (app, key) => app.click(`#main [data-ranks="${key}"]`);
const ch = app => app.window.eval("S.ch");
const label = (app, key) => chip(app, key).getAttribute("aria-label");
const texts = app => chips(app).map(c => `${c.firstChild.textContent} ${price(c)}${c.disabled ? " x" : ""}`);
const spentLeft = app => app.Engine.statPool(ch(app)).total - app.Engine.statSpent(ch(app));
const shut = el => el.classList.contains("step-fold");

test("SM6 5: a stat's strip runs from 1 to its cap with the price under each score", () => {
  for (const [at, want] of [
    [1, ["1 now", "2 −1", "3 −2", "4 −3", "5 −4", "6 −5", "7 −7", "8 −9", "9 −11", "10 −13"]],
    [6, ["1 +5", "2 +4", "3 +3", "4 +2", "5 +1", "6 now", "7 −2", "8 −4", "9 −6", "10 −8"]],
    [7, ["1 +7", "2 +6", "3 +5", "4 +4", "5 +3", "6 +2", "7 now", "8 −2", "9 −4", "10 −6"]],
    [10, ["1 +13", "2 +12", "3 +11", "4 +10", "5 +9", "6 +8", "7 +6", "8 +4", "9 +2", "10 now"]],
  ]) {
    const app = stats(base(1, c => { c.stats.BOD.base = at; c.creation.rolls.statPoints = 40; }));
    open(app, "stat|BOD");
    assert.deepEqual(texts(app).map(t => t.replace(" x", "")), want, `BOD ${at}`);
    assert.equal(chip(app, `stat|BOD|${at}`).getAttribute("aria-pressed"), "true");
  }
});

test("SM6 6: every state of a score has its label", () => {
  // Where you are, costs and can, gives back (singular and plural).
  const app = stats(base(1, c => { c.stats.BOD.base = 7; }));
  open(app, "stat|BOD");
  assert.equal(label(app, "stat|BOD|7"), "Body is at 7");
  assert.equal(label(app, "stat|BOD|8"), "Set Body to 8, costs 2 Stat Points");
  assert.equal(label(app, "stat|BOD|6"), "Set Body to 6, gives back 2 Stat Points");
  const one = stats(base(1, c => { c.stats.BOD.base = 6; }));
  open(one, "stat|BOD");
  assert.equal(label(one, "stat|BOD|5"), "Set Body to 5, gives back 1 Stat Point");
  // Costs more than the pool holds: the price is the button's, the label says how many more are needed.
  const poor = stats(base(1, c => { c.stats.BOD.base = 7; }));
  const pool = poor.Engine.statPool(ch(poor)).total, spent = poor.Engine.statSpent(ch(poor));
  ch(poor).stats.REF.base = 1;
  // Spend the pool down to 3 left.
  let left = pool - spent;
  for (const id of ["REF", "MOB", "TECH", "INT", "COOL", "EMP", "MA"].filter(i => i in ch(poor).stats)) {
    while (ch(poor).stats[id].base < 10 && left > 3) {
      const cost = poor.Engine.statCost(ch(poor).stats[id].base + 1) - poor.Engine.statCost(ch(poor).stats[id].base);
      if (cost > left - 3) break;
      ch(poor).stats[id].base += 1; left -= cost;
    }
  }
  poor.window.eval("update()");
  open(poor, "stat|BOD");
  assert.equal(spentLeft(poor), 3);
  assert.equal(label(poor, "stat|BOD|10"), "Body to 10: 3 more Stat Points needed");
  assert.equal(price(chip(poor, "stat|BOD|10")), "−6");
  assert.ok(chip(poor, "stat|BOD|10").disabled && !chip(poor, "stat|BOD|8").disabled);
  // A roll not entered: every higher score is disabled and says why, naming no number.
  const roll = stats(base(3, c => { c.creation.statMethod = "rolled"; c.creation.rolls.statPoints = null; }));
  open(roll, "stat|BOD");
  assert.equal(label(roll, "stat|BOD|4"), "Body to 4: enter your Stat Point roll first");
  assert.ok(chips(roll).filter(c => Number(c.firstChild.textContent) > 3).every(c => c.disabled && c.getAttribute("aria-label") === `Body to ${c.firstChild.textContent}: enter your Stat Point roll first`));
  assert.ok(chips(roll).filter(c => Number(c.firstChild.textContent) < 3).every(c => !c.disabled));
  // Over the pool already: nothing higher, everything lower.
  const over = stats(base(8));
  assert.ok(spentLeft(over) < 0);
  open(over, "stat|BOD");
  assert.ok(chips(over).filter(c => Number(c.firstChild.textContent) > 8).every(c => c.disabled));
  assert.ok(chips(over).filter(c => Number(c.firstChild.textContent) < 8).every(c => !c.disabled));
});

test("SM6 6: under a trait's cap the strip stops where + does, and a stat over it has nothing pressed", () => {
  const dwarf = (bonus, mob = 2) => stats(base(2, c => {
    c.stats.MOB.base = mob; c.disadvantages.push({ id: "dwarf", rank: 1, notes: "" });
    c.archetypeChoices.specialization = ["enforcer"];
    if (bonus) c.archetypeChoices.focusAllocation = { MOB: bonus };
  }));
  const scores = app => { open(app, "stat|MOB"); return chips(app).map(c => Number(c.firstChild.textContent)); };
  assert.deepEqual(scores(dwarf(1)), [1, 2], "MOB max 3, base 2 + 1 Focus");
  assert.deepEqual(scores(dwarf(0)), [1, 2, 3], "MOB max 3, no Focus");
  // A base already over the top: nothing pressed, and it can come down.
  const past = dwarf(1, 3);
  assert.deepEqual(scores(past), [1, 2]);
  assert.ok(chips(past).every(c => c.getAttribute("aria-pressed") === "false" && !c.disabled));
  // A cap over 10 (Giant, BOD 11), with and without a Focus point; and no cap, where a Focus point may carry past 10.
  const giant = bonus => stats(base(2, c => { c.disadvantages.push({ id: "giant", rank: 1, notes: "" }); if (bonus) c.archetypeChoices.focusAllocation = { BOD: 1 }; }));
  const top = app => { open(app, "stat|BOD"); return chips(app).length; };
  assert.equal(top(giant(false)), 11);
  assert.equal(top(giant(true)), 10);
  const free = stats(base(9, c => { c.archetypeChoices.focusAllocation = { BOD: 1 }; }));
  assert.equal(top(free), 10);
});

test("SM6 6: every score the strip enables lands on that score, over every stat and a spread of bonuses", () => {
  const stats_ = Engine && D.stats.map(s => s.id);
  let checked = 0;
  for (const [traits, bonus] of [[[], 0], [["dwarf"], 0], [["dwarf"], 1], [["giant"], 1], [["age"], 2], [[], 2]]) {
    for (const stat of stats_) {
      const app = stats(base(3, c => {
        for (const id of traits) c.disadvantages.push({ id, rank: 1, notes: "" });
        if (bonus) c.archetypeChoices.focusAllocation = { [stat]: bonus };
      }));
      open(app, `stat|${stat}`);
      for (const value of chips(app).filter(c => !c.disabled).map(c => Number(c.firstChild.textContent))) {
        if (!chip(app, `stat|${stat}|${value}`)) open(app, `stat|${stat}`);
        clickIn(app, chip(app, `stat|${stat}|${value}`));
        assert.equal(ch(app).stats[stat].base, value, `${traits}/${bonus}: ${stat} to ${value}`);
        checked++;
        open(app, `stat|${stat}`);
      }
      assert.deepEqual(app.errors, []);
    }
  }
  assert.ok(checked > 100);
});

const draws = app => app.window.eval("mainDraws");
const said = async app => { await new Promise(r => setTimeout(r, 60)); return app.$("#announcer").textContent; };

test("SM6 7: a score sets the stat in one draw, counts the pool once from the first number, and is said once", async () => {
  const app = stats(base(1, c => { c.stats.BOD.base = 1; }));
  const was = spentLeft(app);
  open(app, "stat|BOD");
  const before = draws(app);
  clickIn(app, chip(app, "stat|BOD|7"));
  assert.equal(ch(app).stats.BOD.base, 7);
  assert.equal(draws(app) - before, 1, "one redraw for six presses");
  const counts = app.$$('#main [data-count="wz:stats"]');
  assert.equal(counts[0].getAttribute("data-from"), String(was), "the pool counts from where it was before the first press");
  assert.equal(spentLeft(app), was - app.Engine.statCost(7));
  assert.equal(await said(app), "Body 7");
  assert.equal(app.window.document.activeElement, app.$('#main [data-ranks="stat|BOD"]'), "the focus stays on the number");
  assert.equal(app.$("#main .ranks"), null, "the strip closed");
  assert.deepEqual(app.errors, []);
});

test("SM6 8: a skill's rank does the same", async () => {
  const app = onStep("professional", "heroic", "skills", c => { c.archetypeChoices.specialization = ["enforcer"]; }, {}, PHONE);
  const left = () => app.Engine.skillPool(ch(app)).total - app.Engine.skillSpent(ch(app));
  const was = left();
  open(app, "skill|handguns");
  const before = draws(app);
  clickIn(app, chip(app, "skill|handguns|4"));
  assert.equal(ch(app).skills.handguns.rank, 4);
  assert.equal(draws(app) - before, 1);
  assert.equal(app.$('#main [data-count="wz:skills"]').getAttribute("data-from"), String(was));
  assert.equal(await said(app), "Handguns 4");
});

const moreBtn = app => app.$("#main [data-stepmore]");
const folded = app => app.$$("#main [data-stepfold]");

test("SM6 9: More opens each step's text and closes when you leave; a step with nothing folded has no button", () => {
  for (const step of ["power-level", "stats", "skills", "character-points"]) {
    const app = onStep("professional", "heroic", step, () => {}, {}, PHONE);
    const b = moreBtn(app);
    assert.ok(b, `${step} has no button`);
    assert.equal(b.getAttribute("aria-expanded"), "false");
    assert.equal(b.textContent, "More about this step");
    assert.ok(folded(app).length && folded(app).every(shut), `${step}: something is open`);
    clickIn(app, b);
    assert.equal(b.getAttribute("aria-expanded"), "true");
    assert.equal(b.textContent, "Less about this step");
    assert.ok(folded(app).every(el => !shut(el)), `${step}: not all of it opened`);
    clickIn(app, b);
    assert.ok(folded(app).every(shut), `${step}: Less didn't close it`);
    clickIn(app, b);
    app.$('#main [data-nav="-1"]') ? app.click('#main [data-nav="-1"]') : app.click('#main [data-nav="1"]');
    app.$(`#ledger .step-row[data-goto="${D.creationFlow.steps.findIndex(s => s.id === step)}"]`).click();
    assert.equal(moreBtn(app).getAttribute("aria-expanded"), "false", `${step}: still open after leaving`);
    assert.ok(folded(app).every(shut), `${step}: still open after leaving`);
  }
  const seen = { "shadows.ui.expertSeen": "1" };
  for (const step of ["concept", "history", "archetype", "review"]) {
    const app = onStep("professional", "heroic", step, () => {}, step === "archetype" ? seen : {}, PHONE);
    assert.equal(moreBtn(app), null, `${step} has a button`);
  }
  // Archetype folds the Expert line while there is one.
  assert.ok(moreBtn(onStep("professional", "heroic", "archetype", () => {}, {}, PHONE)));
});

test("SM6 9: a stat's line stays when the rest folds, and the rolled pool keeps its roll line", () => {
  const app = onStep("professional", "heroic", "stats", c => { c.creation.statMethod = "rolled"; }, {}, PHONE);
  const roll = app.$$("#main .roll-entry .dice-note").map(n => n.textContent);
  assert.ok(roll.some(t => t.includes("Roll your dice at the table")));
  assert.ok(app.$$("#main .roll-entry .rank-hint").some(n => n.textContent === "Tap a stat's number to pick its score." && !n.closest("[data-stepfold]")));
});

test("SM6 10: Professional with no Subtype: the minimums start closed on a phone, open on a wide screen", () => {
  assert.equal(onStep("professional", "heroic", "stats", () => {}, {}, PHONE).$("#main [data-demands]").open, false);
  assert.equal(onStep("professional", "heroic", "stats", () => {}, {}, WIDE).$("#main [data-demands]").open, true);
});

test("SM6 11: a half-typed LUCK bonus survives More", () => {
  const app = onStep("arcanist", "heroic", "character-points", c => { c.archetypeChoices.rolls.startingSpells = 3; }, {}, PHONE);
  const f = app.$('#main [data-val="luck|x"]');
  f.focus(); f.value = "1";
  const down = new app.window.MouseEvent("mousedown", { bubbles: true, cancelable: true });
  moreBtn(app).dispatchEvent(down);
  assert.ok(down.defaultPrevented, "the press takes focus from the field");
  clickIn(app, moreBtn(app));
  assert.equal(app.window.document.activeElement, f);
  assert.equal(f.value, "1");
  assert.equal(app.window.eval("S.ch.trackers.luck.bonus"), 0, "nothing was saved");
});

test("SM6: the filter's hint is short on a phone, keeps its long name, and follows a turned phone", () => {
  const app = onStep("professional", "heroic", "character-points", () => {}, {}, PHONE);
  const f = () => app.$("#main [data-jumpfilter]");
  assert.equal(f().placeholder, "Filter");
  assert.equal(f().getAttribute("aria-label"), "Filter Advantages and Disadvantages");
  app.resize(900);
  assert.equal(f().placeholder, "Filter Advantages and Disadvantages");
  app.resize(375);
  assert.equal(f().placeholder, "Filter");
  assert.ok(app.$("#main .jumpbar.chiprow > .jump-chips.scroll-row > [data-jump]"), "the chips aren't a row");
  assert.equal(onStep("professional", "heroic", "skills", () => {}, {}, WIDE).$("#main [data-jumpfilter]").placeholder, "Filter skills");
});

test("SM7: an open stat strip says what its numbers are; a closed one and a skill's don't", () => {
  const app = stats(base(6));
  const key = () => app.$$("#main .strip-key");
  assert.equal(key().length, 0);
  open(app, "stat|BOD");
  assert.deepEqual(key().map(p => p.textContent), ["−2 costs 2 Stat Points, +2 gives 2 back."]);
  assert.ok(key()[0].closest(".ranks"), "the line isn't part of the strip");
  open(app, "stat|BOD");
  assert.equal(key().length, 0);
  const sk = onStep("professional", "heroic", "skills", () => {}, {}, PHONE);
  sk.click("#main [data-ranks]");
  assert.ok(sk.$("#main .ranks"), "no skill strip opened");
  assert.equal(sk.$$("#main .strip-key").length, 0);
});
