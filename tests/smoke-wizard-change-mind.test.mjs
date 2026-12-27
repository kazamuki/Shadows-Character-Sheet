/**
 * SM3 (docs/plans/archive/smoother-for-players/SM3-change-your-mind.md): change your mind. A change that clears picks says what went and
 * gives the whole character back; the step list marks every step reached; a press that reopens a finished step says so.
 * "Exactly" means JSON.stringify of the whole character, on the page and in storage.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { D, Engine, onStep, clickIn, draft } from "./smokekit.mjs";
import { stored } from "./harness.mjs";

const AT = "heroic";
const IDS = D.archetypes.filter(a => !a.retired).map(a => a.id);
const STEPS = [...D.creationFlow.steps.map(s => s.id), "review"];

const settle = app => new Promise(r => app.window.setTimeout(r, 30));
const page = app => app.window.eval("JSON.stringify(S.ch)");
const saved = app => JSON.stringify(stored(app, { locked: false }));
const exactly = (app, was, what) => { assert.equal(page(app), was, `${what}: the page`); assert.equal(saved(app), was, `${what}: storage`); };
const press = (app, sel) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); clickIn(app, el); };
const arch = (app, id) => press(app, `#main [data-arch="${id}"]`);
const toast = app => { const t = app.$("#undotoast"); return t && !t.hidden ? t.querySelector(".toast-msg").textContent : ""; };
const toastButton = app => { const t = app.$("#undotoast"); return t && !t.hidden ? t.querySelector("[data-toastact]") : null; };
const undoToast = app => { const b = toastButton(app); assert.ok(b, `no toast to undo: "${toast(app)}"`); clickIn(app, b); };
const line = app => { const l = app.$("#main .wiz-back"); return l ? l.textContent.replace(/\s+/g, " ").trim() : ""; };
const undoLine = app => press(app, "#main [data-wizback]");
const goto = (app, id) => press(app, `#ledger [data-goto="${STEPS.indexOf(id)}"]`);
const mark = (app, id) => app.$(`#ledger [data-goto="${STEPS.indexOf(id)}"] .n`).textContent;
const stepNow = app => STEPS[app.window.eval("S.step")];

// ── Filled drafts ─────────────────────────────────────────────────────
const spellsFor = (ch, n) => {
  let got = 0;
  for (const s of D.spells) {
    if (got === n) return;
    const st = Engine.canAddStartingSpell(ch, s.id);
    if (st.ok !== false && Engine.addSpell(ch, s.id).ok) got++;
  }
  assert.equal(got, n, "not enough castable spells");
};
const origin = (ch) => Engine.setOrigin(ch, D.archetypes.find(a => a.id === ch.identity.archetype).origin.options[0].id);
const fill = {
  arcanist(ch) {
    Object.assign(ch.archetypeChoices, { specialization: D.archetypes.find(a => a.id === "arcanist").specialization.options.slice(0, 2).map(o => o.id) });
    ch.archetypeChoices.rolls = { focusStatBonus: 5, startingSpells: 2 };
    ch.archetypeChoices.focusAllocation = { INT: 3, COOL: 2 };
    origin(ch);
    Engine.buyDisciplineRank(ch, "evocation", 1);
    spellsFor(ch, 3);
    ch.advantages.push({ id: "ambidextrous", rank: 1, notes: "" });
  },
  professional(ch) {
    ch.archetypeChoices.specialization = ["enforcer"];
    const fp = Engine.focusedPicks(ch);
    for (const s of D.skills) { if (ch.archetypeChoices.focusedSkillPicks.length === fp.need) break; Engine.toggleFocusedPick(ch, s.id); }
    ch.archetypeChoices.naturalAdvantages = [{ id: "educated", rank: 1 }];
    ch.advantages.push({ id: "educated", rank: 1, notes: "", source: "natural" });
  },
  vampire(ch) {
    ch.archetypeChoices.specialization = ["draugur"];
    ch.archetypeChoices.rolls = { focusStatBonus: 4 };
    ch.archetypeChoices.focusAllocation = { BOD: 2 };
    ch.archetypeChoices.basePowers = { "battleborn-instinct": 1, "odins-aegis": 1, "deathless-resilience": 1 };
    ch.archetypeChoices.powerCp = { "battleborn-instinct": 1 };
    ch.archetypeChoices.optionPicks = { "ancient-weapon": "blade", code: { hunt: "Only the guilty" } };
  },
  werewolf(ch) {
    ch.archetypeChoices.specialization = ["trueborn"];
    ch.archetypeChoices.rolls = { focusStatBonus: 3 };
    ch.archetypeChoices.focusAllocation = { REF: 2 };
    const st = Engine.basePowerState(ch);
    ch.archetypeChoices.basePowers = Object.fromEntries(st.rows.slice(0, st.count).map(r => [r.id, 1]));
  },
  custom(ch) {
    Object.assign(ch.archetypeChoices.writeIn, { name: "Changeling", description: "Stolen.", classification: "mortal", mechanics: ["pools"],
      pools: [{ id: "p1", name: "Glamour" }], traits: [{ name: "Glamour", description: "Looks familiar." }] });
    Engine.newPower(ch);
    Object.assign(ch.powers[0], { name: "Fade", uses: "SFR", effect: "Unseen." });
  },
};
/** A draft of `id` with its picks, on the Archetype step, the other steps reached. */
const filled = (id, mutate = () => {}) => onStep(id, AT, "archetype", ch => { fill[id](ch); mutate(ch); });

/** Every Skill Point spent, spread so no skill passes its cap. */
const spendSkills = ch => {
  let left = Engine.skillPool(ch).total;
  ch.skills = {};
  for (const s of D.skills) {
    const n = Math.min(left, Engine.skillRankCap(ch, s.id) || 0);
    if (n > 0) ch.skills[s.id] = { rank: n, ipe: 0 };
    left -= n;
  }
  assert.equal(left, 0, "the skills can't hold the pool");
};

// ── The examples ──────────────────────────────────────────────────────
test("SM3: every archetype to every other, and Undo puts the character back exactly", () => {
  let cases = 0;
  for (const from of IDS) for (const to of IDS) {
    if (from === to) continue;
    for (const by of ["toast", "line"]) {
      const app = filled(from), was = page(app);
      arch(app, to);
      assert.notEqual(page(app), was);
      assert.ok(toastButton(app), `${from} → ${to}: no toast`);
      assert.ok(app.$("#main [data-wizback]"), `${from} → ${to}: no line`);
      by === "toast" ? undoToast(app) : undoLine(app);
      exactly(app, was, `${from} → ${to} by the ${by}`);
      assert.equal(line(app), "");
      assert.match(toast(app), /^Undone: .+ is back as it was\.$/);
      assert.deepEqual(app.errors, []);
      cases++;
    }
  }
  assert.equal(cases, IDS.length * (IDS.length - 1) * 2);
});

test("SM3: every Subtype change that clears something, and Undo is exact", () => {
  for (const [id, from, to] of [["professional", "enforcer", "slayer"], ["vampire", "draugur", "strigoi"], ["werewolf", "trueborn", "wildblood"]]) {
    const app = filled(id, ch => assert.deepEqual(ch.archetypeChoices.specialization, [from])), was = page(app);
    press(app, `#main [data-spec="${to}"]`);
    assert.match(toast(app), / cleared: /, `${from} → ${to}`);
    undoToast(app);
    exactly(app, was, `${from} → ${to}`);
    assert.deepEqual(app.errors, []);
  }
});

test("SM3: Classification", () => {
  const app = onStep("custom", AT, "archetype", ch => {
    ch.archetypeChoices.writeIn.name = "Kin"; ch.archetypeChoices.writeIn.classification = "mortal";
    ch.advantages.push({ id: "ambidextrous", rank: 1, notes: "" });
  }), was = page(app);
  press(app, '#main [data-wicls="supernatural"]');
  assert.equal(toast(app), "Mortal cleared: 1 Advantage.");
  undoToast(app);
  exactly(app, was, "Classification");
});

test("SM3: a Custom with no old classification is named by no one, in all three lines", () => {
  const app = onStep("custom", AT, "archetype", ch => { ch.advantages.push({ id: "ambidextrous", rank: 1, notes: "" }); }), was = page(app);
  press(app, '#main [data-wicls="supernatural"]');
  assert.equal(toast(app), "Cleared: 1 Advantage.");
  assert.equal(line(app), "Set aside: 1 Advantage. Kept until you change anything but your archetype's choices.Undo");
  undoToast(app);
  assert.equal(toast(app), "Undone: your picks are back as they were.");
  exactly(app, was, "a first classification");
});

test("SM3: picks with no archetype are named by no one, in all three lines", () => {
  const app = onStep(null, AT, "archetype", ch => { ch.archetypeChoices.rolls = { focusStatBonus: 4 }; }), was = page(app);
  arch(app, "vampire");
  assert.equal(toast(app), "Cleared: 1 roll.");
  assert.equal(line(app), "Set aside: 1 roll. Kept until you change anything but your archetype's choices.Undo");
  undoToast(app);
  assert.equal(toast(app), "Undone: your picks are back as they were.");
  exactly(app, was, "no archetype");
});

test("SM3: the toast names what went", () => {
  const app = filled("arcanist");
  arch(app, "vampire");
  assert.equal(toast(app), "Arcanist cleared: 3 spells, 1 bought rank, 2 rolls and more.");
  assert.equal(line(app), "Set aside from Arcanist: 3 spells, 1 bought rank, 2 rolls and more. Kept until you change anything but your archetype's choices.Undo");
});

test("SM3: a change that clears nothing is quiet", () => {
  const quiet = (app, what) => { assert.equal(toastButton(app), null, `${what}: ${toast(app)}`); assert.equal(line(app), "", what); };
  const none = onStep(null, AT, "archetype");
  arch(none, "arcanist"); quiet(none, "no archetype to Arcanist");
  const v = onStep("vampire", AT, "archetype");
  arch(v, "werewolf"); quiet(v, "an unpicked Vampire to Werewolf");
  const a = onStep("arcanist", AT, "archetype");
  const [one, two] = D.archetypes.find(x => x.id === "arcanist").specialization.options.map(o => o.id);
  press(a, `#main [data-spec="${one}"]`); quiet(a, "the first Aberration");
  press(a, `#main [data-spec="${two}"]`); press(a, `#main [data-spec="${one}"]`); quiet(a, "one Aberration for another");
});

test("SM3: two changes, two Undos", () => {
  const app = filled("arcanist"), first = page(app);
  arch(app, "professional");
  press(app, '#main [data-spec="enforcer"]');
  press(app, "#main [data-fskill]");
  const second = page(app);
  arch(app, "vampire");
  assert.match(toast(app), /^Professional cleared: /);
  undoToast(app);
  exactly(app, second, "the Enforcer");
  undoLine(app);
  exactly(app, first, "the Arcanist");
});

test("SM3: browsing keeps the way back", () => {
  const app = filled("arcanist"), was = page(app);
  arch(app, "vampire"); arch(app, "werewolf");
  assert.match(line(app), /^Set aside from Arcanist/);
  undoLine(app);
  exactly(app, was, "after two looks");
  assert.equal(line(app), "", "one Undo was enough");
});

test("SM3: an edit on another step ends it", async () => {
  const app = filled("arcanist");
  arch(app, "vampire");
  goto(app, "stats");
  assert.ok(toastButton(app), "the toast went with the step change");
  press(app, '#main [data-step="stat|BOD|1"]');
  assert.equal(toastButton(app), null, "a dead Undo stayed on screen");
  goto(app, "archetype");
  assert.equal(line(app), "");
  assert.equal(draft(app).identity.archetype, "vampire");
  assert.equal(draft(app).stats.BOD.base, 9);
});

test("SM3: a step change doesn't", () => {
  const app = filled("arcanist"), was = page(app);
  arch(app, "vampire");
  goto(app, "skills");
  undoToast(app);
  exactly(app, was, "from Skills");
  assert.equal(stepNow(app), "skills");
});

test("SM3: Home, a reload and another character end it", () => {
  const app = filled("arcanist");
  arch(app, "vampire");
  const after = page(app), stale = toastButton(app);
  press(app, "[data-home]");
  assert.equal(toastButton(app), null, "the toast outlived the page it was on");
  assert.equal(app.window.eval("wizBacks.length"), 0, "Home kept a copy of the character to go back to");
  stale.onclick();   // an old Undo writes nothing
  assert.equal(saved(app), after);
  press(app, "#main .roster-card .btn.primary");
  assert.equal(line(app), "");
  assert.equal(page(app), after);

  press(app, "[data-home]"); press(app, "#btn-new");
  const other = page(app);
  stale.onclick();
  assert.equal(line(app), "");
  assert.equal(page(app), other, "an old Undo wrote into another character");

  const key = Object.keys(app.window.localStorage).find(k => k.startsWith("shadows.char.v1."));
  const reload = onStep("vampire", AT, "archetype", () => {}, { [key]: app.window.localStorage.getItem(key) });
  assert.equal(line(reload), "", "a reload kept it");
});

test("SM3: tapping Arcanist again starts fresh", () => {
  const app = filled("arcanist"), was = page(app);
  arch(app, "vampire");
  arch(app, "arcanist");
  assert.deepEqual(draft(app).archetypeChoices.focusAllocation, {}, "the old picks came back on a tap");
  assert.match(line(app), /^Set aside from Arcanist/);
  undoLine(app);
  exactly(app, was, "by the line");
});

test("SM3: marks reach ahead", () => {
  const app = onStep("professional", AT, "power-level", ch => { ch.identity.history = "x"; });
  assert.equal(mark(app, "skills"), "!", "Skills unspent");
  assert.equal(mark(app, "history"), "✓");
  app.window.eval("S.maxReached = STEPS.length - 1; update();");
  assert.equal(mark(app, "review"), String(STEPS.length), "Review is reached and never marked");
  assert.match(app.$(`#ledger [data-goto="${STEPS.indexOf("skills")}"]`).textContent, /needs another look/);
  assert.match(app.$(`#ledger [data-goto="${STEPS.indexOf("history")}"]`).textContent, /finished/);
  const callout = app.$("#ledger .ledger-callout");
  assert.equal(Number(callout.dataset.goto), STEPS.findIndex(id => app.$(`#ledger [data-goto="${STEPS.indexOf(id)}"]`) && mark(app, id) === "!"), "the callout goes to the first");
  app.window.eval(`S.maxReached = ${STEPS.indexOf("stats")}; update();`);
  assert.equal(mark(app, "archetype"), String(STEPS.indexOf("archetype") + 1));
  assert.equal(mark(app, "skills"), String(STEPS.indexOf("skills") + 1));
});

/** Every Skill Point spent, on Character Points with the other steps reached. */
const boosting = () => onStep("professional", AT, "character-points", ch => {
  fill.professional(ch);
  spendSkills(ch);
});

test("SM3: a boost that reopens Skills says so once", () => {
  const app = boosting();
  assert.equal(mark(app, "skills"), "✓");
  press(app, '#main [data-step="boost|stat|INT|1"]');
  assert.equal(toast(app), "Look at Skills again: 1 Skill Point unspent. Spend it before you lock.");
  assert.equal(toastButton(app).textContent, "Go there");
  assert.equal(mark(app, "skills"), "!");
  press(app, "#undotoast [data-toastclose]");
  press(app, '#main [data-step="boost|stat|INT|1"]');
  assert.equal(toast(app), "", "said again");

  const go = boosting();
  press(go, '#main [data-step="boost|stat|INT|1"]');
  undoToast(go);
  assert.equal(stepNow(go), "skills");
});

test("SM3: a typed boost says the same", async () => {
  for (const commit of ["Enter", "change"]) {
    const app = boosting();
    const f = app.$('#main [data-val="boost|stat|INT"]');
    f.focus(); f.value = "1";
    if (commit === "Enter") f.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    else f.dispatchEvent(new app.window.Event("change", { bubbles: true }));
    await settle(app);
    assert.equal(toast(app), "Look at Skills again: 1 Skill Point unspent. Spend it before you lock.", commit);
    assert.equal(mark(app, "skills"), "!");
  }
});

test("SM3: a typed two says two, once, after the whole action", async () => {
  const app = boosting();
  const f = app.$('#main [data-val="boost|stat|INT"]');
  f.focus(); f.value = "2";
  f.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  await settle(app);
  assert.equal(draft(app).creation.boosts.find(b => b.targetId === "INT").times, 2);
  assert.equal(toast(app), "Look at Skills again: 2 Skill Points unspent. Spend them before you lock.");
});

test("SM3: leaving free Educated ranks behind", () => {
  const app = onStep("professional", AT, "archetype", ch => {
    fill.professional(ch);
    spendSkills(ch);
  });
  assert.equal(mark(app, "skills"), "✓");
  arch(app, "vampire");
  assert.equal(mark(app, "skills"), "!");
  assert.match(toast(app), /^Professional cleared: .+\. Look at Skills again: Skill Points overspent by \d+\.$/);
  assert.equal(toastButton(app).textContent, "Undo");
});

test("SM3: no note on a step change, on the first draw, or while typing in a roll or a name", () => {
  const app = onStep("arcanist", AT, "stats", ch => { ch.identity.history = "x"; });
  assert.equal(toast(app), "", "the first draw");
  goto(app, "archetype");
  assert.equal(toast(app), "", "a step change");
  const roll = app.$('#main [data-archroll="focusStatBonus"]');
  roll.focus(); roll.value = "3"; roll.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.equal(toast(app), "", "a roll typed");
  goto(app, "concept");
  // No field a player types into breaks another step today, so this window says an emptied name breaks Skills.
  app.window.eval('{ const real = Engine.validate; Engine.validate = (id, ch) => id==="skills" ? (ch.identity.name ? [] : [{ level:"warn", msg:"Nameless." }]) : real(id, ch); }');
  app.window.eval("update();");
  assert.equal(mark(app, "skills"), "✓", "the stub didn't leave Skills finished");
  const name = app.$('#main [data-id="name"]');
  name.focus(); name.value = ""; name.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.equal(mark(app, "skills"), "!", "the name didn't break the other step");
  assert.equal(toast(app), "", "a name typed");
});

test("SM3: the words can't fall behind the data", () => {
  const blank = Engine.newCharacter().archetypeChoices;
  const given = {
    rolls: { focusStatBonus: 3 }, focusAllocation: { INT: 2 }, statBonusAllocation: { INT: 2 }, specialization: ["enforcer"],
    focusedSkillPicks: ["stealth"], naturalAdvantages: [{ id: "educated", rank: 1 }], disciplines: { evocation: 1 },
    basePowers: { "odins-aegis": 1 }, optionPicks: { "ancient-weapon": "blade" }, powerCp: { "odins-aegis": 1 },
    writeIn: Object.assign({}, blank.writeIn, { name: "Kin" }),
  };
  assert.deepEqual(Object.keys(given).sort(), Object.keys(blank).sort(), "a new archetype choice has no value here, and so no word proven");
  const app = onStep("professional", AT, "archetype");
  for (const [key, value] of Object.entries(given)) {
    const after = Engine.newCharacter();
    const before = Engine.newCharacter();
    before.identity.archetype = "professional"; after.identity.archetype = "vampire";
    before.archetypeChoices[key] = value;
    const words = app.window.eval(`wizLost(${JSON.stringify(before)}, ${JSON.stringify(after)})`);
    assert.ok(words.length > 0, `${key} cleared without a word`);
  }
});

test("SM3: an Origin alone is named, though a new character has no field for it", () => {
  const app = onStep("arcanist", AT, "archetype", origin), was = page(app);
  arch(app, "vampire");
  assert.equal(toast(app), "Arcanist cleared: the Origin.");
  undoLine(app);
  exactly(app, was, "an Origin");
});

test("SM3: the new archetype's own picks keep the way back, and Undo from the line lands on the old card", () => {
  const app = filled("arcanist"), was = page(app);
  arch(app, "custom");
  press(app, "#main [data-pwadd]");
  assert.match(line(app), /^Set aside from Arcanist/, "a power of the new archetype's ended it");
  app.window.eval('S.ch.trackers.panel.p1 = { cur: 1 }; update();');
  assert.match(line(app), /^Set aside from Arcanist/, "a pool's count ended it");
  undoLine(app);
  exactly(app, was, "after a new power");
  assert.equal(app.window.document.activeElement.dataset.arch, "arcanist");
});

test("SM3: an Undo that reopens a step says so, with Go there", () => {
  // Skills spent for a character without the Arcanist's INT points: finished as a Vampire, short as the Arcanist.
  const app = onStep("arcanist", AT, "archetype", ch => { spendSkills(ch); fill.arcanist(ch); });
  assert.equal(mark(app, "skills"), "!");
  arch(app, "vampire");
  assert.equal(mark(app, "skills"), "✓");
  undoLine(app);
  assert.match(toast(app), /^Undone: Arcanist is back as it was\. Look at Skills again: \d+ Skill Points unspent\./);
  assert.equal(toastButton(app).textContent, "Go there");
});

test("SM3: a press that reopens two steps names both", () => {
  const app = boosting();
  app.window.eval('{ const real = Engine.validate; Engine.validate = (id, ch) => id==="history" ? (ch.creation.boosts.length ? [{ level:"warn", msg:"x" }] : []) : real(id, ch); } update();');
  press(app, '#main [data-step="boost|stat|INT|1"]');
  assert.equal(toast(app), "Look at History and Skills again.");
});

// ── Review findings ───────────────────────────────────────────────────
test("SM3: a Go there goes with its page, its character and its problem", () => {
  const home = boosting();
  press(home, '#main [data-step="boost|stat|INT|1"]');
  const stale = toastButton(home);
  press(home, "[data-home]");
  assert.equal(toastButton(home), null, "Go there stayed up on Home");
  press(home, "#btn-new");
  const step = stepNow(home);
  stale.onclick();
  assert.equal(stepNow(home), step, "an old Go there moved another character");
  assert.deepEqual(home.errors, []);

  const mended = boosting();
  press(mended, '#main [data-step="boost|stat|INT|1"]');
  press(mended, '#main [data-step="boost|stat|INT|-1"]');
  assert.equal(mark(mended, "skills"), "✓");
  assert.equal(toast(mended), "", "the toast outlived the problem");
});

const onButton = app => app.window.document.activeElement;
const type = (app, key, value, change = false) => {
  const f = app.$(`#main [data-val="${key}"]`); assert.ok(f, `no ${key}`);
  f.focus(); f.value = value;
  if (change) f.dispatchEvent(new app.window.Event("change", { bubbles: true }));
};
const focusKey = app => app.$('#main [data-val^="focus|"]').dataset.val;

test("SM3: the toast's Undo saves a number still being typed, then answers it", async () => {
  // On another step: the number is a later edit, so the way back ends, as it does when the field's own commit gets there first.
  const app = filled("arcanist");
  arch(app, "vampire");
  goto(app, "stats");
  type(app, "stat|BOD", "7", true);
  undoToast(app);
  await settle(app);
  assert.equal(draft(app).stats.BOD.base, 7, "the typed number was lost");
  assert.equal(draft(app).identity.archetype, "vampire");

  // Among the archetype's own choices: Undo goes ahead, and the field's late commit writes nothing on the restored page.
  // (Vampire and Werewolf share their Focus fields, so a late commit would have somewhere to land.)
  const own = filled("vampire"), was = page(own);
  arch(own, "werewolf");
  own.window.eval("S.ch.archetypeChoices.rolls.focusStatBonus = 4; update();");
  type(own, "focus|BOD", "1", true);
  undoToast(own);
  await settle(own);
  exactly(own, was, "after the field's late commit");
  assert.deepEqual(own.errors, []);
});

test("SM3: the line's Undo takes one press after a typed number", () => {
  const app = filled("arcanist"), was = page(app);
  arch(app, "vampire");
  app.window.eval("S.ch.archetypeChoices.rolls.focusStatBonus = 4; update();");
  type(app, focusKey(app), "2");
  const b = app.$("#main [data-wizback]");
  const down = new app.window.MouseEvent("mousedown", { bubbles: true, cancelable: true });
  b.dispatchEvent(down);
  assert.equal(down.defaultPrevented, true, "the press would blur the field, and the redraw take the button away");
  undoLine(app);
  exactly(app, was, "one press");
});

test("SM3: focus stays on the page after the toast's Undo", () => {
  const app = filled("arcanist");
  arch(app, "vampire");
  toastButton(app).focus();
  undoToast(app);
  assert.notEqual(onButton(app), app.window.document.body);
  assert.ok(app.$("#main").contains(onButton(app)), `focus on ${onButton(app).outerHTML.slice(0, 60)}`);
});
