/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This is the regression net for the split: if a source file is dropped from
 * index.html, loaded in the wrong order, or breaks under a real script-blocking
 * load, the app will not boot and these fail immediately.
 *
 * This file: the app boots, the sheet's tabs render, and the wizard's steps: starting spells, the Professional, the stat buy, the nav, the small screen, write-ins, quick wins, LUCK and the Boost caps, tags on the CP step. Its other half is smoke-wizard-expert.
 * The smoke tests are split by area so node --test runs the files in
 * parallel; the helpers more than one file uses are in smokekit.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boot, stored } from "./harness.mjs";
import { Engine, D, lockedCharacter, onArchetypeStep, onStep, openSheet, activeChar, search, arcanistOnCP, draft, card, sheetHome, draftOn, wizCss, GM_ON, seedTable, type, tableHome, lockedVampire, named, newCharacterApp, typed, statsDraft, sName, later, barName, importFile } from "./smokekit.mjs";

test("app boots clean and lands on Home", () => {
  const app = boot();
  assert.deepEqual(app.errors, []);
  assert.match(app.$("#main").textContent, /New character/);
  assert.ok(app.window.SHADOWS_DATA, "game data missing");
  assert.ok(app.window.SHADOWS_ICONS, "icons missing");
  assert.ok(app.Engine, "engine missing");
});

test("New character opens step 1 of the wizard", () => {
  const app = boot();
  const btn = app.$$("#main button").find(b => /New character/.test(b.textContent));
  btn.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.deepEqual(app.errors, []);
  assert.ok(app.$("#ledger").textContent.length > 0, "step ledger did not render");
  assert.ok(app.$$("#main button").length > 1, "no choices rendered on step 1");
});

test("a locked character resumes from storage and every sheet tab renders", () => {
  const app = boot({ storage: { "shadows.active.v1": { ch: lockedCharacter(), section: "main" } } });
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  assert.ok(open, "resume affordance missing on Home");
  open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));

  const tabs = app.$$("[data-sec]").map(t => t.dataset.sec);
  assert.equal(tabs.length, 7, `expected 7 sheet tabs, got ${tabs.length}`);
  for (const id of tabs) {
    app.click(`[data-sec="${id}"]`);
    assert.deepEqual(app.errors, [], `runtime error on tab: ${id}`);
    assert.ok(app.$("#main").textContent.trim().length > 40, `tab rendered empty: ${id}`);
  }
});

test("the tab row keeps the active tab in view and fades the side with more (B19)", () => {
  // jsdom has no layout, so give the row one: 100 px tabs in 390 px (Decision 281: seven).
  const app = boot({ storage: { "shadows.active.v1": { ch: lockedCharacter(), section: "main" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const nav = app.$("#topnav");
  let left = 0;
  const width = nav.children.length * 100, max = width - 390;
  Object.defineProperty(nav, "scrollLeft", { get: () => left, set: v => { left = Math.max(0, Math.min(max, v)); } });
  Object.defineProperty(nav, "scrollWidth", { get: () => width });
  Object.defineProperty(nav, "clientWidth", { get: () => 390 });
  const rect = (l, w) => ({ left: l, right: l + w, top: 0, bottom: 40, width: w, height: 40 });
  const proto = app.window.HTMLElement.prototype, real = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function () {
    if (this === nav) return rect(0, 390);
    const i = [...nav.children].indexOf(this);
    return i >= 0 ? rect(i * 100 - left, 100) : real.call(this);
  };
  try {
    app.click('[data-sec="notes"]');
    assert.equal(left, max, "the last tab was not scrolled into view");
    assert.ok(nav.classList.contains("more-l") && !nav.classList.contains("more-r"), `fades: ${nav.className}`);
    app.click('[data-sec="trackers"]');
    const t = nav.querySelector(".tab.active").getBoundingClientRect();
    assert.ok(t.left >= 0 && t.right <= 390, `Trackers out of view at ${t.left}–${t.right}`);
    app.click('[data-sec="main"]');
    assert.equal(left, 0);
    assert.ok(nav.classList.contains("more-r") && !nav.classList.contains("more-l"), `fades: ${nav.className}`);

    // A mouse wheel scrolls the row sideways, and lets the page have it at the end.
    const wheel = dy => { const e = new app.window.WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true }); nav.dispatchEvent(e); return e.defaultPrevented; };
    assert.equal(wheel(120), true);
    assert.equal(left, 120);
    left = max;
    assert.equal(wheel(120), false, "the wheel was swallowed with nowhere to scroll");
  } finally {
    proto.getBoundingClientRect = real;
  }
  assert.deepEqual(app.errors, []);
});

test("the sheet survives a game-data change without code changes", () => {
  // Proves the data-driven contract: rename a skill's display name in the data
  // and the app still renders — no hardcoded content in the UI layer.
  const app = boot({ storage: { "shadows.active.v1": { ch: lockedCharacter(), section: "skills" } } });
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="skills"]');
  assert.deepEqual(app.errors, []);
  assert.ok(app.$("#main").textContent.length > 200);
});

// Decision 156: every character's Skills tab lists the same skills in the same
// places, so a player finds one without knowing what they trained.
test("the Skills tab lists every skill in its category, untrained at Rank 0 with its true check, in two balanced columns", () => {
  const css = readFileSync(new URL("../src/styles/shadows.css", import.meta.url), "utf8");
  assert.match(css, /@media \(min-width:1000px\)\{[^}]*\.skill-cols\{grid-template-columns:1fr 1fr\}/, "the Skills tab has no two-column rule");
  const app = openSheet(lockedCharacter(), "skills");
  const ch = activeChar(app);
  const rows = app.$$("#main .skill-line");
  assert.equal(rows.length, D.skills.length, "a skill is missing from the Skills tab");
  assert.equal(app.$$("#main details > summary").filter(x => /^Untrained/.test(x.textContent)).length, 0, "untrained skills are still behind an expander");
  for (const r of rows) {
    const l = D.skills.map(s => Engine.skillLine(ch, s.id)).find(x => r.textContent.startsWith(x.def.name));
    assert.ok(l, `a row names no skill: ${r.textContent.slice(0, 30)}`);
    assert.equal(r.querySelector('[data-k="Rank"]').textContent, String(l.trained ? l.rank : 0), `${l.def.name}'s rank`);
    assert.equal(r.querySelector('[data-k="Check"]').textContent, `1d10 + ${l.checkBonus}`, `${l.def.name}'s check`);
    assert.equal(r.classList.contains("untrained"), !l.trained);
    assert.ok(!r.getAttribute("style"), `${l.def.name} is dimmed as a whole row`);
  }
  // Columns: the categories in data order, never split, the first holding
  // them until it has half the skills.
  const cols = app.$$("#main .skill-col").map(c => [...c.querySelectorAll(".cat-row")].map(x => x.textContent));
  const count = cid => D.skills.filter(s => s.category === cid).length;
  const cats = ["combat", "utility", "general"].filter(count), half = D.skills.length / 2, want = [[], []];
  let left = 0;
  for (const c of cats) { const i = left < half ? 0 : 1; want[i].push(c[0].toUpperCase() + c.slice(1)); if (!i) left += count(c); }
  assert.deepEqual(cols, want);
  assert.ok(cols[1].length, "everything went in one column");
  assert.deepEqual(app.errors, []);
});

test("the Skills tab shows the Martial Arts styles chosen, with their bonuses, and lists every style (W33)", () => {
  const ma = D.skills.find(s => s.id === "martial-arts"), [a, b] = ma.styles;
  const ch = lockedCharacter();
  ch.skills["martial-arts"] = { rank: 2, ipe: 0, selections: { style: [a.id, b.id] } };
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "skills" } } });
  app.$$("#main button").find(x => /Open sheet/.test(x.textContent)).click();
  app.click('[data-sec="skills"]');
  assert.deepEqual(app.errors, []);
  const row = app.$$(".skill-line").find(r => r.textContent.includes(ma.name));
  const chips = [...row.querySelectorAll(".skill-picked .chip")].map(c => c.textContent.replace(/\s+/g, " ").trim());
  assert.deepEqual(chips, [`${a.name} ${a.bonus}`, `${b.name} ${b.bonus}`], "the chosen styles and their bonuses aren't on the row");
  const desc = app.$('[data-descrow="martial-arts"]').textContent;
  for (const st of ma.styles) assert.ok(desc.includes(`${st.name} (${st.bonus})`), `${st.name} missing from the description`);
  // A skill with no option pick grows nothing.
  assert.equal(app.$$(".skill-picked").length, 1);
});

test("Arcanist offers exactly one set of aberration controls (A1)", () => {
  // Was the suite's only todo. The generic specialization block and an
  // Arcanist-specific block both rendered the same six aberrations — six
  // [data-spec] plus six [data-aber] — and validate() demanded a pick from
  // each. A3 collapsed them into one block, so [data-aber] no longer exists.
  const app = onArchetypeStep("arcanist");
  const spec = app.$$("[data-spec]").length;
  const aber = app.$$("[data-aber]").length;
  const opts = D.archetypes.find(a => a.id === "arcanist").specialization.options.length;
  assert.equal(aber, 0, "the Arcanist-specific aberration block is still rendering");
  assert.equal(spec, opts, `expected ${opts} specialization controls, got ${spec}`);
  assert.deepEqual(app.errors, []);
});

test("one specialization pick clears validation for every archetype (A1)", () => {
  // The two-model bug made an Arcanist pick BOTH a single-select specialization
  // and N aberrations. One pick per required slot must now be enough.
  for (const arch of D.archetypes.filter(a => ((a.specialization || {}).options || []).length)) {
    const ch = Engine.newCharacter();
    ch.identity.archetype = arch.id;
    ch.creation.powerLevel = D.powerLevels[0].id;
    const need = Engine.specializationNeed(ch);
    ch.archetypeChoices.specialization = arch.specialization.options.slice(0, need).map(o => o.id);
    // Assert on length, not deepEqual([]): loadEngine runs the engine in a VM
    // context, so an array it returns carries that realm's Array.prototype and
    // deepStrictEqual rejects it against a local [] — two empty arrays, "not
    // equal", no visible difference in the failure output.
    const spec = Engine.validate("archetype", ch)
      .filter(i => i.level === "error" && new RegExp(arch.specialization.label, "i").test(i.msg));
    assert.equal(spec.length, 0,
      `${arch.id} still demands more than ${need} ${arch.specialization.label}: ${spec.map(i => i.msg).join(" | ")}`);
  }
});

test("the sheet shows a non-Arcanist specialization (A2)", () => {
  // renderShArchetype read only archetypeChoices.aberrations, so a Professional
  // saw its subtype in the tab header and "none chosen" in the section below it.
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  const prof = D.archetypes.find(a => a.id === "professional");
  const sub = prof.specialization.options[0];
  ch.archetypeChoices.specialization = [sub.id];
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "archetype" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="character"]');
  const text = app.$("#main").textContent;
  assert.match(text, new RegExp(sub.name), "the chosen subtype is not on the sheet");
  assert.doesNotMatch(text, /none chosen/, "the specialization section still reports none chosen");
  assert.deepEqual(app.errors, []);
});

test("the review step is numbered off the data, not hardcoded (B5)", () => {
  // STEPS appended {id:"review", n:8} and assumed creationFlow.steps had exactly
  // seven entries. Add or remove a step in the data and the number desynced.
  const app = boot();
  const btn = app.$$("#main button").find(b => /New character/.test(b.textContent));
  btn.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const rows = app.$$("#ledger [data-goto]");
  const expected = D.creationFlow.steps.length + 1;
  assert.equal(rows.length, expected, "ledger row count does not match the data");
  assert.equal(rows[rows.length - 1].querySelector(".n").textContent, String(expected));
  assert.deepEqual(app.errors, []);
});

test("a passed step with unspent points shows attention, not a plain checkmark (Batch 3a)", () => {
  // renderLedger used to mark a passed step done whenever validate() had no
  // ERRORS, ignoring warnings entirely — so a player who walked past Stats with
  // points still unspent got a green ✓ claiming they were finished.
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls.statPoints = 40;   // nothing spent yet: statSpent(ch) stays 0
  const statsIndex = D.creationFlow.steps.findIndex(s => s.id === "stats");
  assert.ok(statsIndex >= 0, "no 'stats' step in creationFlow — did the step list change?");

  const app = boot({ storage: { "shadows.draft.v1": {
    ch, step: statsIndex + 1, maxReached: statsIndex + 1
  } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));

  const row = app.$$("#ledger [data-goto]")[statsIndex];
  assert.ok(row.className.includes("attn"), `stats row should be "attn", got "${row.className}"`);
  assert.equal(row.querySelector(".n").textContent, "!", "attention row should not show a plain checkmark");
  assert.ok(app.$("#ledger .ledger-callout"), "no callout pointing back at the flagged step");
  assert.deepEqual(app.errors, []);
});

test("the sheet states the CRB's pain floors, not just the penalties (B8)", () => {
  // A player at Pain Level 3 reading a bare "-3 Essence die" rolls nothing.
  // The CRB floors that at 1 die and Breaker at 10% "to prevent automatic loss".
  const ch = lockedCharacter();
  ch.stats.BOD.base = 10;          // 10 HL x 5 HP = 50 HP
  ch.trackers.damage = 40;         // 8 HL lost -> Pain Level 3
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "trackers" } } });
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="trackers"]');
  const text = app.$("#main").textContent;
  assert.match(text, /Essence dice \(min 1\)/, "Essence floor missing from the sheet");
  assert.match(text, /Breaker \(min 10%\)/, "Breaker floor missing from the sheet");
  assert.deepEqual(app.errors, []);
});

test("a character holding a skill the data no longer defines still renders (B10)", () => {
  // versionCheck explicitly reports this case, so every reader must survive it.
  // Found by the totality guard on its first run: review iterates ch.skills
  // directly and died dereferencing an orphaned definition.
  const ch = lockedCharacter();
  ch.skills["skill-that-was-removed"] = { rank: 3, ipe: 0 };
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "skills" } } });
  const open = app.$$("#main button").find(b => /Open sheet/.test(b.textContent));
  open.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  for (const sec of ["main", "skills", "progression"]) {
    app.click(`[data-sec="${sec}"]`);
    assert.deepEqual(app.errors, [], `orphaned skill broke the ${sec} tab`);
  }
  const line = app.Engine.skillLine(ch, "skill-that-was-removed");
  assert.equal(line.dataWarning, D.appCopy.orphanLine.replace("{kind}", "Skill").replace("{name}", "skill-that-was-removed"));
  assert.equal(line.rank, 3);
});

test("a pick chosen in the wizard survives export and reaches the sheet", () => {
  // The full round trip for Batch 3: the control renders, the engine stores the
  // choice, buildExport keeps it, and the Traits tab says which skill it was.
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "arcanist";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  ch.advantages = [{ id: "favored-skill", rank: 2, notes: "" }];
  ch.disadvantages = [{ id: "cursed", rank: 1, notes: "" }];

  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("character-points"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.deepEqual(app.errors, []);

  // Rank 2 on Favored Skill means two skill slots; Cursed means one text box.
  const slots = app.$$('select[data-sel^="advantage|favored-skill|skill|"]');
  assert.equal(slots.length, 2, `expected 2 skill slots, got ${slots.length}`);
  assert.equal(app.$$('input[data-sel^="disadvantage|cursed|"]').length, 1,
    "the freeform GM-approval field did not render");

  // Choose through the real control, not by writing the character directly.
  slots[0].value = "handguns";
  slots[0].dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.deepEqual(app.errors, []);

  // Read it back out of the saved draft rather than reaching into the app's
  // closure — that also proves the choice survives a reload.
  const live = stored(app, { locked: false });
  assert.equal(live.advantages.find(a => a.id === "favored-skill").selections.skill[0], "handguns");

  // And the sheet states it by name rather than leaving the player guessing.
  const locked = app.Engine.migrate(app.Engine.buildExport(live));
  locked.creation.locked = true;
  const sheet = boot({ storage: { "shadows.active.v1": { ch: locked, section: "traits" } } });
  sheet.$$("#main button").find(b => /Open sheet/.test(b.textContent))
       .dispatchEvent(new sheet.window.MouseEvent("click", { bubbles: true }));
  sheet.click('[data-sec="character"]');
  assert.match(sheet.$("#main").textContent, /Handguns/, "the chosen skill is not on the Traits tab");
  assert.deepEqual(sheet.errors, []);
});

test("an unmet pick blocks the lock, an unwritten GM detail does not", () => {
  const ch = lockedCharacter();
  ch.creation.locked = false;
  ch.advantages = [{ id: "favored-skill", rank: 1, notes: "" }];
  const errs = () => Engine.validate("character-points", ch).filter(i => i.level === "error");
  assert.ok(errs().some(i => /Favored Skill/.test(i.msg)), "an empty mechanical pick is not an error");

  Engine.setSelection(ch, "advantage", "favored-skill", "skill", 0, "handguns");
  assert.equal(errs().some(i => /Favored Skill/.test(i.msg)), false, "a filled pick still errors");

  ch.disadvantages = [{ id: "pact", rank: 1, notes: "" }];
  assert.equal(errs().some(i => /Pact/.test(i.msg)), false, "an unwritten pact is blocking the lock");
});

// ── Starting spells in the wizard (Decision 111) ──────────────────────

test("starting spells: the count is TOL + the roll, the picker refuses a TH above Evocation, and buying a rank opens it", () => {
  const app = arcanistOnCP();
  const tol = Engine.derived(draft(app)).TOL;
  const roll = app.$('[data-archroll="startingSpells"]');
  roll.value = "2"; roll.dispatchEvent(new app.window.Event("input"));
  assert.ok(app.$("#main").textContent.includes(`TOL ${tol} + roll = ${tol + 2} spells`), "the count isn't TOL + the roll");

  app.click('[data-spellpickopen="wizard"]');
  { const all = app.$("#modal [data-spellall]"); all.checked = false; all.dispatchEvent(new app.window.Event("change", { bubbles: true })); }   // Q11: "What I can take" hides what's over the cap; off, it's greyed
  search(app, "firebolt");                                             // Standard, TH 2
  const fb = app.$('#modal [data-startadd="firebolt"]');
  assert.equal(fb.disabled, true, "a TH 2 spell was open at Evocation 1");
  assert.match(fb.textContent, /Needs Evocation 2/);
  search(app, "zap");
  app.click('#modal [data-startadd="zap"]');
  assert.deepEqual(draft(app).panelData.grimoire, [{ spellId: "zap", stage: "known", notes: "" }]);
  assert.match(app.$("#modal [data-spellstatus]").textContent, new RegExp(`Chosen 1 of ${tol + 2}`));
  app.$("#modal").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

  app.click('[data-step="disc|evocation|1"]');                         // buy Evocation 2
  app.click('[data-spellpickopen="wizard"]');
  search(app, "firebolt");
  assert.equal(app.$('#modal [data-startadd="firebolt"]').disabled, false, "buying Evocation didn't open the next tier");
  app.click('#modal [data-startadd="firebolt"]');
  app.$("#modal").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

  // Un-buying the rank keeps the pick and says what's wrong, out loud, on the step.
  app.click('[data-step="disc|evocation|-1"]');
  assert.deepEqual(draft(app).panelData.grimoire.map(r => r.spellId), ["zap", "firebolt"], "a pick was dropped silently");
  assert.match(app.$(".issues").textContent, /Firebolt needs Evocation 2/);
  assert.deepEqual(app.errors, []);
});

test("starting spells: short of the count warns without blocking, and the picks lock in as Known book spells", () => {
  const app = arcanistOnCP(ch => { ch.archetypeChoices.rolls.startingSpells = 3; ch.panelData.grimoire = [{ spellId: "zap", stage: "known", notes: "" }]; });
  const issues = Engine.validate("character-points", draft(app)).filter(i => /starting spell/.test(i.msg));
  assert.deepEqual(Array.from(issues, i => i.level), ["warn"]);
  const ch = draft(app);
  ch.creation.locked = true;
  const locked = Engine.migrate(Engine.buildExport(ch));
  assert.deepEqual(JSON.parse(JSON.stringify(locked.panelData.grimoire)), [{ spellId: "zap", stage: "known", notes: "" }]);
  assert.equal(Engine.grimoire(locked).lines[0].name, "Zap");
});

test("starting spells: switching archetype takes the picks with it", () => {
  const app = arcanistOnCP(ch => { ch.panelData.grimoire = [{ spellId: "zap", stage: "known", notes: "" }]; });
  app.click('[data-goto="3"]');                                        // the Archetype step
  app.click('[data-arch="professional"]');
  app.click('[data-arch="arcanist"]');
  assert.deepEqual(draft(app).panelData, {}, "an old Arcanist's picks came back");
  assert.deepEqual(app.errors, []);
});

// ── The Professional as data (Decision 134) ──────────────────────────

test("B12: the wizard asks a Mercenary for its fifth Focused Skill, and Jack's card says it raises no starting cap", () => {
  const app = onArchetypeStep("professional", "heroic");
  app.click('[data-spec="mercenary"]');
  const card = app.$('[data-spec="mercenary"]').closest(".pick");
  assert.match(card.textContent, /Athletics, Awareness, Combat Sense, Handguns, and 1 Combat Skill of your choice/,
    "the card's Focused Skills line isn't built from the data");
  const picks = app.$$("[data-fskill]");
  assert.ok(picks.length > 0, "no Focused Skill picker for the Mercenary");
  assert.ok(!picks.some(b => b.dataset.fskill === "handguns"), "the picker offers Handguns, which the Mercenary already has");
  app.click('[data-fskill="rifles"]');
  assert.equal(draft(app).archetypeChoices.focusedSkillPicks.join(), "rifles");
  assert.ok(app.$('[data-fskill="melee"]').disabled, "a second pick is offered when one is the count");
  app.click("[data-spec-all]");   // Decision 276: the unchosen Subtypes fold once one is picked
  const jack = app.$('[data-spec="jack-of-all-trades"]').closest(".pick");
  // F33 closed (0412): the rule is in the benefit, and nothing says it's unsettled.
  assert.match(jack.textContent, /doesn't raise any skill's starting rank/, "Jack of All Trades doesn't say it raises no starting cap");
  assert.doesNotMatch(jack.textContent, /still being settled/, "Jack's card still calls a closed question unsettled");
  assert.doesNotMatch(jack.textContent, /F33/, "maintainer text reached the card");
  assert.deepEqual(app.errors, []);
});

test("B13: the wizard's skill stepper lets a Focused Skill past the power level's Max Rank", () => {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["mercenary"];
  ch.creation.powerLevel = "heroic";                  // Max Skill Rank 5, Focused +2
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  ch.skills.athletics = { rank: 5, ipe: 0 };
  ch.skills.stealth = { rank: 5, ipe: 0 };
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("skills"), maxReached: steps.length } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.match(app.$(".roll-entry .pool").textContent, /Max Rank 5 · Focused 7/);
  assert.ok(!app.$('[data-step="skill|athletics|1"]').disabled, "Focused Athletics stops at 5");
  assert.ok(app.$('[data-step="skill|stealth|1"]').disabled, "unfocused Stealth goes past 5");
  app.click('[data-step="skill|athletics|1"]');
  assert.equal(draft(app).skills.athletics.rank, 6);
  assert.deepEqual(app.errors, []);
});

test("a locked Mercenary short its pick chooses it on Character, as one undoable action", () => {
  // A Mercenary locked before its pick existed, or after a designer raises a
  // count, would otherwise have no way to take it.
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["mercenary"];
  const app = openSheet(ch, "character");
  assert.match(app.$("#main").textContent, /1 more Combat Skill to pick/);
  app.click("[data-fowedopen]");   // Decision 273: the picker is in the dialog Choose opens
  app.click('#modal [data-fpick="rifles"]');
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.join(), "rifles");
  assert.doesNotMatch(app.$("#main").textContent, /1 more Combat Skill to pick/, "the ask stays after the count is met");
  assert.match(app.$("#main").textContent, /Rifles/);
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Focused Skill: Rifles/, "the pick is missing from the Activity Log");
  app.click("button[data-undolast]");
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.length, 0, "undo didn't take the pick back");
  assert.deepEqual(app.errors, []);
});

const lockedEnforcer = () => {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["enforcer"];
  return ch;
};

const ASK = /1 more Combat Skill to pick/;

const askCount = app => app.$$("[data-focused-owed]").length;

const modalOpen = app => !!app.$("#modal[open]");

test("Decision 273: a locked Enforcer short its Combat Skill sees one line on every tab, and the picker only in the dialog", () => {
  const app = openSheet(lockedEnforcer(), "skills");
  const tabs = app.$$("[data-sec]").map(b => b.dataset.sec);
  assert.ok(tabs.length >= 7, "the sheet's tabs weren't found");
  const main = app.$("#main");
  assert.ok(main.innerHTML.indexOf("1 more Combat Skill") < main.innerHTML.indexOf('class="step-title"'), "the ask isn't above the title");
  for (const t of tabs) {
    app.click(`[data-sec="${t}"]`);
    assert.equal(askCount(app), 1, `${t}: the ask isn't there exactly once`);
    assert.match(app.$("[data-focused-owed]").textContent, ASK);
    assert.equal(app.$$("[data-fowedopen]").length, 1, `${t}: not exactly one Choose button`);
    assert.equal(app.$$("[data-fpick]").length, 0, `${t}: a picker is on the page`);
  }
  // The Focused Skills panel's line on Character points at the top of the tab; the line's own words don't.
  app.click('[data-sec="character"]');
  const panelLine = [...app.$$("#main p.step-note")].find(p => !p.closest("[data-focused-owed]") && ASK.test(p.textContent));
  assert.ok(panelLine, "Character's Focused Skills panel lost its line");
  assert.match(panelLine.textContent, /at the top of this tab/);
  assert.doesNotMatch(app.$("[data-focused-owed]").textContent, /at the top of this tab/);
  assert.equal(modalOpen(app), false, "the dialog opened by itself");
  app.click("[data-fowedopen]");
  assert.ok(modalOpen(app), "Choose didn't open the dialog");
  assert.match(app.$("#modal-title").textContent, /Focused Skills/);
  assert.equal(app.$$('#modal [data-fpick="rifles"]').length, 1);
  app.click('#modal [data-fpick="rifles"]');
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.join(), "rifles");
  assert.equal(modalOpen(app), false, "the dialog stays open after the last pick");
  assert.match(app.$("#undotoast").textContent, /Focused Skill: Rifles/);
  assert.equal(app.$("#undotoast").hidden, false, "the toast isn't visible after the dialog closes");
  assert.ok(app.$("#undotoast").parentNode === app.window.document.body, "the toast stayed inside the closed dialog");
  for (const t of tabs) {
    app.click(`[data-sec="${t}"]`);
    assert.equal(askCount(app), 0, `${t}: the ask stays after the pick`);
    assert.equal(app.$$("[data-fpick],[data-fowedopen]").length, 0, `${t}: a picker or button stays after the pick`);
  }
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.length, 0, "undo didn't take the pick back");
  assert.equal(askCount(app), 1, "undo didn't bring the ask back");
  assert.deepEqual(app.errors, []);
});

test("Decision 273: a complete pick asks nothing, and an invalid one reads Fix with Remove in the dialog", () => {
  const merc = lockedCharacter();
  merc.identity.archetype = "professional";
  merc.archetypeChoices.specialization = ["mercenary"];
  merc.archetypeChoices.focusedSkillPicks = ["rifles"];
  const done = openSheet(merc, "main");
  assert.equal(done.$$("[data-fpick],[data-fowedopen]").length, 0);
  assert.doesNotMatch(done.$("#main").textContent, /to pick\./);

  const ch = lockedEnforcer();
  ch.archetypeChoices.focusedSkillPicks = ["survival"];
  const app = openSheet(ch, "main");
  assert.match(app.$("#main").textContent, /isn't allowed any more/);
  assert.equal(app.$$("[data-fpick]").length, 0, "a picker is on the page");
  assert.equal(app.$("[data-fowedopen]").textContent.trim(), "Fix");
  app.click('[data-sec="character"]');
  const panelBad = [...app.$$("#main p.step-note")].find(p => !p.closest("[data-focused-owed]") && /isn't allowed any more/.test(p.textContent));
  assert.match(panelBad ? panelBad.textContent : "", /at the top of this tab/);
  assert.match(panelBad ? panelBad.textContent : "", /Fix it from the line at the top of this tab/);
  app.click("[data-fowedopen]");
  assert.equal(app.$('#modal [data-fpick="survival"]').textContent, "Remove");
  app.click('#modal [data-fpick="survival"]');
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.length, 0);
  assert.ok(modalOpen(app), "the dialog closed with a pick still owed");
  assert.match(app.$("[data-focused-owed]").textContent, ASK);
  assert.ok(!app.$("[data-focused-owed]").closest("[role=status],[role=alert],[aria-live]"),
    "the ask is a live region: every re-render of the tab would read it out");
  assert.deepEqual(app.errors, []);

  // Total (the order's §11): a draft, no specialization, picks migrate() cleaned of junk.
  const owed = c => app.window.eval("focusedOwedHtml")(c && Engine.migrate(JSON.parse(JSON.stringify(c))));
  const draft = lockedEnforcer(); draft.creation.locked = false;
  const unchosen = lockedEnforcer(); unchosen.archetypeChoices.specialization = [];
  const junk = lockedEnforcer(); junk.archetypeChoices.focusedSkillPicks = ["rifles", 7, null, {}];
  for (const [name, c] of [["a draft", draft], ["no specialization", unchosen], ["junk picks", junk], ["no character", null]])
    assert.equal(owed(c), "", `${name}: asked for a pick`);
});

test("Decision 273: a pick that leaves more owed keeps the dialog open", () => {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["cleaner"];
  const app = openSheet(ch, "main");
  app.click("[data-fowedopen]");
  assert.match(app.$("#modal").textContent, /0\/2 chosen/);
  const first = app.$$("#modal [data-fpick]").find(b => !b.disabled);
  app.click(`#modal [data-fpick="${first.dataset.fpick}"]`);
  assert.ok(modalOpen(app), "the dialog closed with a pick still owed");
  assert.match(app.$("#modal").textContent, /1\/2 chosen/, "the dialog didn't redraw its count");
  const second = app.$$("#modal [data-fpick]").find(b => !b.disabled && b.textContent.trim() === "Choose");
  app.click(`#modal [data-fpick="${second.dataset.fpick}"]`);
  assert.equal(modalOpen(app), false, "the dialog stays open when the set is complete");
  assert.equal(askCount(app), 0);
  assert.deepEqual(app.errors, []);
});

test("Decision 273: the toast's Undo with the dialog open redraws the dialog from the character", () => {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  ch.archetypeChoices.specialization = ["cleaner"];
  const app = openSheet(ch, "main");
  app.click("[data-fowedopen]");
  app.click(`#modal [data-fpick="${app.$$("#modal [data-fpick]").find(b => !b.disabled).dataset.fpick}"]`);
  assert.match(app.$("#modal").textContent, /1\/2 chosen/);
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).archetypeChoices.focusedSkillPicks.length, 0);
  assert.ok(modalOpen(app), "Undo closed a dialog that is still owed a pick");
  assert.match(app.$("#modal").textContent, /0\/2 chosen/, "the dialog kept the undone pick's count");
  assert.equal(app.$$("#modal .pick.selected").length, 0, "the dialog still marks the undone pick Chosen");
  assert.deepEqual(app.errors, []);
});

// ── Read it or label it (Decision 135) ────────────────────────────────

const withDisciplines = d => d.archetypes.find(a => a.coreMechanic && a.coreMechanic.disciplines);

test("the wizard draws Disciplines, Focus Stats and the Stat Bonus from the data (Decision 135)", () => {
  const arc = withDisciplines(D).id;
  const cp = draftOn(arc, "character-points", d => { d.creationFlow.boostRules.cpPerPowerRank = 7; });
  assert.match(cp.$("#main").textContent, /Disciplines — 7 CP per rank · up to \+\d each \(Max CP Boost\)/);
  assert.deepEqual(cp.errors, []);

  const focus = draftOn(arc, "archetype", d => { withDisciplines(d).campaignPowerScaling.focusStats = ["INT", "EMP"]; });
  assert.match(focus.$("#main").textContent, /Allocate among INT · EMP — /);
  const focusStats = [...new Set(focus.$$('[data-step^="focus|"]').map(b => b.dataset.step.split("|")[1]))].sort().join(" ");
  assert.equal(focusStats, "EMP INT", "the Focus Stat steppers aren't the data's focusStats");
  assert.match(focus.$("#main").textContent, /Evocation starts at rank \d+\. You choose your starting spells \(TOL \+ \dd4\) in Step 7/);

  // A Werewolf's (or a Vampire's) bonus goes on its Focus Stats, BOD, REF and MOB (0414, Decision 197).
  const ww = D.archetypes.find(a => Object.values((a.campaignPowerScaling || {}).byPowerLevel || {}).some(r => r.startingSFR)).id;
  const wf = draftOn(ww, "archetype");
  assert.match(wf.$("#main").textContent, /Allocate among BOD · REF · MOB — these points can push a stat past 10/);
  const f = D.archetypes.find(a => a.id === ww).campaignPowerScaling.byPowerLevel[D.powerLevels[0].id].startingSFR;
  assert.ok(wf.$("#main").textContent.includes(`${f.stat} × ${f.times} + ${f.plus}`), "the starting SFR formula didn't read as text");

  // The Stat Bonus block is keyed by the scaling row, not the archetype. No
  // archetype rolls one since 0414, so a fixture row does.
  const sb = draftOn(ww, "archetype", d => { const row = d.archetypes.find(a => a.id === ww).campaignPowerScaling.byPowerLevel.street;
    row.statBonusRoll = row.focusStatBonusRoll; delete row.focusStatBonusRoll; });
  assert.match(sb.$("#main").textContent, /Stat Bonus.*Allocate to any Stats \(cap 10\)/s);
  assert.deepEqual([...focus.errors, ...wf.errors, ...sb.errors], []);
});

test("the SFR tracker counts down by its data, and a Major Milestone shows its details (Decision 135)", () => {
  const ww = D.archetypes.find(a => ((a.coreMechanic || {}).panels || []).some(p => p.counts === "down"));
  const ch = lockedCharacter();
  ch.identity.archetype = ww.id;
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "trackers" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="trackers"]');
  const max = app.Engine.sfr(activeChar(app)).value;
  const trk = () => app.$$("#main .trk").find(t => t.querySelector('[data-trk="sfr|1"]'));
  assert.match(trk().textContent, new RegExp(`${max} / ${max}.*Counts spend against a computed pool`, "s"));
  app.click('#main [data-trk="sfr|1"]');
  assert.equal(activeChar(app).trackers.sfr.spent, 1, "spending SFR didn't land on trackers.sfr");
  assert.match(trk().textContent, new RegExp(`${max - 1} / ${max}`));

  assert.deepEqual(app.errors, []);
  // The General Majors are the Professional's (Decision 217), so a Professional shows their details.
  const pro = lockedCharacter(); pro.identity.archetype = "professional";
  const app2 = openSheet(pro, "progression");
  const hp = D.milestones.majorGeneral.find(m => (m.details || []).length);
  assert.ok(app2.$("#main").textContent.includes(hp.details[0]), `${hp.name}'s details don't show`);
  assert.deepEqual(app2.errors, []);
});

test("the sheet's price and SAN lines are written from the data (Decision 135)", () => {
  const app = boot({ storage: { "shadows.active.v1": { ch: lockedCharacter(), section: "main" } } });
  app.D.ip.statIncreaseCost.perPoint = 12;
  app.D.derived.find(d => d.id === "SAN").formula.times = 7;
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click('[data-sec="progression"]');
  app.click('[data-raiseopen="stat"]');
  assert.match(app.$("#modal").textContent, /a Stat costs its current value × 12 IP/);
  app.click("#modal [data-modalclose]");
  app.click('[data-sec="trackers"]');
  assert.match(app.$("#main").textContent, /Max is EMP × 7, computed\./);
  assert.match(app.window.eval("derivedBreakdownStr(S.ch, 'SAN')"), /^EMP 5 × 7 = 35%/);
  assert.deepEqual(app.errors, []);
});

// ── The stat buy (Decision 150) ───────────────────────────────────────

test("Decision 198: the Power Level step offers the book's flat pool, rolling is a box the GM ticks, and Stats asks for dice only when rolling", () => {
  const pl = draftOn("arcanist", "power-level");
  const box = () => pl.$("[data-stat-rolled]");
  assert.ok(box(), "no box to roll for Stat Points on the Power Level step");
  assert.equal(box().checked, false, "a new character isn't on the flat pool");
  assert.equal(pl.$("[data-stat-method]"), null, "flat and rolled are still an equal choice");
  assert.match(pl.$("#main").textContent, /Stat Points 45\s*Skill Points/, "the Street card doesn't show the flat pool alone");
  box().checked = true; box().dispatchEvent(new pl.window.Event("change"));
  assert.equal(draft(pl).creation.statMethod, "rolled");
  assert.ok(box().checked, "the box didn't stay ticked");
  assert.match(pl.$("#main").textContent, /Stat Points 40\+1d10\s*Skill Points/, "the card doesn't show the rolled pool once ticked");
  assert.match(pl.$("#main .stat-method").textContent, /Street Level is 40 \+ 1d10 instead of 45/);
  assert.deepEqual(pl.errors, []);

  const flat = draftOn("arcanist", "stats");                         // all 5s: 32 of 45
  assert.equal(flat.$('[data-roll="statPoints"]'), null, "a flat pool asks for a roll");
  assert.match(flat.$("#main .pool").textContent, /Pool 45 · Remaining 13/);
  flat.click('[data-step="stat|BOD|1"]');                             // 6: +1
  flat.click('[data-step="stat|BOD|1"]');                             // 7: +2
  assert.match(flat.$("#main .pool").textContent, /Remaining 10/, "a 7 didn't cost 2");
  assert.match(flat.$("#main").textContent, /The next point costs 2\./);
  assert.deepEqual(flat.errors, []);

  pl.$$("#ledger [data-goto]")[D.creationFlow.steps.findIndex(s => s.id === "stats")].click();
  assert.ok(pl.$('[data-roll="statPoints"]'), "a rolled pool doesn't ask for the roll");
  assert.equal(pl.$("#main .die").textContent, "40+1d10");
  assert.deepEqual(pl.errors, []);
});

test("Decision 150: the + stops where the next point costs more than is left", () => {
  const app = draftOn("arcanist", "stats");
  const ch = draft(app);
  Object.assign(ch.stats, { BOD: { base: 6, ipe: 0 }, REF: { base: 10, ipe: 0 }, MOB: { base: 10, ipe: 0 }, INT: { base: 8, ipe: 0 },
    TECH: { base: 2, ipe: 0 }, COOL: { base: 2, ipe: 0 }, MAG: { base: 2, ipe: 0 }, EMP: { base: 2, ipe: 0 } });
  const steps = D.creationFlow.steps.map(s => s.id);
  const again = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("stats"), maxReached: steps.length - 1 } } });
  again.$$("#main button").find(b => /Resume draft/.test(b.textContent)).click();
  assert.match(again.$("#main .pool").textContent, /Remaining 1\b/);
  assert.ok(again.$('[data-step="stat|BOD|1"]').disabled, "a 7 is buyable with 1 point left");
  assert.ok(!again.$('[data-step="stat|TECH|1"]').disabled, "a 3 isn't buyable with 1 point left");
  assert.deepEqual(again.errors, []);
});

test("Decision 150: Admin doesn't measure a character locked under the earlier table", () => {
  const old = lockedCharacter();
  old.meta.schemaVersion = "0.14";
  const sheet = openSheet(Engine.migrate(old), "main");
  sheet.click("[data-menu-toggle]"); sheet.click("[data-admin]");
  assert.match(sheet.$("#main").textContent, /earlier creation table/);
  assert.doesNotMatch(sheet.$("#main").textContent, /Stat Points \d+ (left|over)/);
  const now = openSheet(lockedCharacter(), "main");
  now.click("[data-menu-toggle]"); now.click("[data-admin]");
  assert.match(now.$("#main").textContent, /Stat Points \d+ (left|over)/, "a current character lost its budgets");
  assert.deepEqual([sheet.errors, now.errors], [[], []]);
});

// ── The wizard's nav sticks to the bottom of a long step ────────────────
// Continue is in reach from anywhere; the issues sit above it, and while one
// blocks, the bar counts them and links there. Typing redraws all of it in
// place, and the issues stay above the bar.

test("the wizard's nav sticks to the screen's bottom, counts what blocks Continue, and keeps the issues above it", () => {
  const css = readFileSync(new URL("../src/styles/shadows.css", import.meta.url), "utf8");
  const rule = (css.match(/\.wiznav\{([^}]*)\}/) || [])[1] || "";
  assert.match(rule, /position:sticky/, "the nav doesn't stick");
  assert.match(rule, /bottom:0/, "the nav doesn't stick to the bottom");

  const app = onArchetypeStep(D.archetypes.find(a => a.writeIn).id);
  const nav = () => app.$(".wiznav"), why = () => app.$(".wiznav-why");
  const count = () => app.$$("#wiz-issues .issues li.error").length;
  const above = () => app.$$("#wiz-issues").length === 1 && app.$("#wiz-issues").nextElementSibling === nav();
  assert.ok(count() > 0, "a nameless Custom archetype has nothing to fix");
  assert.equal(app.$('[data-nav="1"]').disabled, true);
  assert.ok(why(), "Continue is disabled and the bar doesn't say why");
  assert.match(barName(app), new RegExp(`^.+\\. ${count()} left to do$`), "the bar doesn't name the next thing and count the rest");
  assert.ok(above(), "the issues aren't just above the nav");

  const before = count(), el = app.$('[data-wi="name"]');
  el.value = "Changeling"; el.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.equal(count(), before - 1, "naming the archetype didn't clear its error");
  assert.ok(above(), "a redraw in place put the issues below the nav, or twice");
  assert.equal(app.$$(".wiznav-why").length, 1, "a redraw in place doubled the count");
  assert.equal(count(), 1);
  assert.equal(barName(app), "Choose a classification", "the bar didn't follow the redraw");
});

// ── The wizard on a small screen (Decision 161, W44) ────────────────────
// Below 1060px the rail was a block of every vital above the header and the
// step, so a phone opened on vitals and step 1's choice sat off the screen.
// Now: the strip and the title read each step's short name from the data, the
// sentence sits under the title once, and the rail is one sticky line of the
// points left with a Vitals pill that opens the whole rail in the flyout.

test("the step strip and the step title read the data's short name, with the step's sentence under it once (Decision 161)", () => {
  for (const s of D.creationFlow.steps) {
    assert.ok(s.short && s.short.length < s.label.length, `step ${s.id} has no short name shorter than its label`);
  }
  const home = boot();
  assert.doesNotMatch(home.$("#main").textContent, /\[ 1 0 \]/, "Home still shows the [ 1 0 ] glyph");

  const app = newCharacterApp();
  const names = app.$$("#ledger [data-goto]").map(r => r.textContent.replace(r.querySelector(".n").textContent, "").trim());
  assert.deepEqual(names, [...D.creationFlow.steps.map(s => s.short), "Review"]);
  const first = D.creationFlow.steps[0];
  assert.equal(app.$(".step-title").textContent, first.short);
  assert.ok(app.$(".step-note").textContent.startsWith(first.label), "the step's sentence isn't under its title");
  assert.notEqual(app.$(".step-title").textContent, app.$(".step-note").textContent, "the title and the sentence under it are the same");
  assert.deepEqual(app.errors, []);
});

test("the rail's stats read — until a Stat Point is spent, then their scores (Decision 161)", () => {
  const app = newCharacterApp();
  const bod = () => app.$$("#vitals .vfull .vrow").find(r => r.querySelector(".k").textContent.trim() === "BOD");
  const will = () => app.$$("#vitals .vfull .vrow").find(r => r.querySelector(".k").textContent.trim() === "WILL");
  app.$(`[data-pl="${D.powerLevels[0].id}"]`).dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));   // Decision 274: no rows before a Power Level
  assert.equal(bod().querySelector(".v").textContent, "—", "an unchosen stat reads as a score");
  assert.equal(will().querySelector(".v").textContent, "—", "a value worked out from unchosen stats reads as a score");
  for (const _ of [1, 2]) app.$('[data-nav="1"]').dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const up = app.$('[data-step="stat|BOD|1"]');
  assert.ok(up, "no way to raise BOD on the Stats step");
  up.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.match(bod().querySelector(".v").textContent, /^2 \(/, "a spent Stat Point didn't show its score");
  assert.deepEqual(app.errors, []);
});

test("below 1060px the rail is one sticky line of points left, and Vitals opens the whole rail in the flyout (Decision 161)", () => {
  const css = wizCss();
  assert.doesNotMatch(css, /aside\.vitals\{[^}]*order:-1/, "the rail is still ordered above the header");
  assert.match(css, /aside\.vitals\{order:1; position:sticky; top:var\(--hdr-off\)/, "the narrow rail isn't a sticky line under the header");
  assert.match(css, /\.app:not\(\.sheet-mode\) main\{order:2\}/, "the step doesn't come after the rail's line");
  assert.match(css, /\.vitals \.vfull\{display:none\}/, "the full rail still shows on a narrow screen");
  assert.match(css, /\.app:has\(\.jumpbar\.sticky\) aside\.vitals\{position:static\}/,
    "step 7 pins the line and its jump bar both, two CP counts");
  assert.match(css, /:focus\) aside\.vitals,\s*\.app:has\([^{]*:focus\) \.wiznav\{position:static\}/,
    "the line and Back/Continue still stick while a field is being typed in");

  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = D.powerLevels[0].id;
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 3;
  ch.trackers.luck.bonus = 1;   // a point of LUCK bought, so CP left isn't the whole budget
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("stats"), maxReached: steps.indexOf("stats") } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const live = app.window.eval("S.ch");
  const sp = Engine.statPool(live), kp = Engine.skillPool(live), cp = Engine.cp(live);
  assert.ok(cp.left < cp.budget && Engine.statSpent(live) > 0, "the probe spends nothing, so left and total can't be told apart");
  const pills = app.$$("#vitals .vstrip .vpill:not(.toggle)").map(p => p.querySelector(".vk").textContent + " " + p.querySelector(".vv").textContent);
  assert.deepEqual(pills, [
    `Stats ${sp.total - Engine.statSpent(live)}/${sp.total}`,
    `Skills ${kp.total - Engine.skillSpent(live)}/${kp.total}`,
    `CP ${cp.left}/${cp.budget}`]);

  const dr = app.$("#vdrawer");
  assert.ok(!dr.classList.contains("open"));
  app.$("#vitals [data-wiz-vitals]").dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.ok(dr.classList.contains("open"), "Vitals didn't open the flyout");
  assert.equal(dr.getAttribute("aria-hidden"), "false");
  assert.ok(app.$$("#vdrawer .vrow").some(r => /BOD/.test(r.textContent)), "the flyout doesn't hold the whole rail");
  assert.ok(!app.$("#vdrawer [data-vitals-pin]"), "the wizard's flyout offers a pin");
  app.$("#vdrawer [data-vitals-close]").dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.ok(!dr.classList.contains("open"), "✕ didn't close the flyout");
  assert.equal(app.window.document.activeElement, app.$("#vitals [data-wiz-vitals]"), "closing didn't hand focus back to Vitals");
  assert.deepEqual(app.errors, []);
});

// ── The wizard's write-in block (Decision 153, custom archetype S3) ─────

test("a Custom archetype is written on the Archetype step: what it is, its classification, mechanics and three lists", () => {
  const custom = D.archetypes.find(a => a.writeIn);
  const app = onArchetypeStep(custom.id);
  const type = (sel, v) => { const el = app.$(sel); assert.ok(el, `no ${sel}`); el.focus(); el.value = v; el.dispatchEvent(new app.window.Event("input", { bubbles: true })); return el; };
  const next = () => app.$('[data-nav="1"]');
  const issues = () => app.$$(".issues li").map(l => l.textContent);
  assert.equal(app.$$("[data-spec]").length, 0, "a write-in archetype drew a specialization");
  assert.equal(next().disabled, true, "Continue is open with no name and no classification");

  // Typing saves without a redraw, so the field keeps focus.
  const name = type('[data-wi="name"]', "Changeling");
  assert.equal(app.doc.activeElement, name, "typing the name lost focus");
  app.click('[data-wicls="other"]');
  type('[data-wi="classificationText"]', "Fae");
  const box = app.$('[data-wimech="sfr"]');
  box.checked = true; box.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(next().disabled, false, `still blocked: ${issues().join(" | ")}`);

  app.click('[data-wiadd="traits"]');
  assert.equal(app.doc.activeElement, app.$('[data-wirow="traits|0|name"]'), "a new trait's name doesn't take focus");
  type('[data-wirow="traits|0|name"]', "Glamour");
  app.click("[data-pwadd]");
  type('[data-pwf$="|name"]', "Fade");
  type('[data-pwf$="|uses"]', "SFR");
  assert.ok(app.$$("#power-uses option").map(o => o.value).includes("SFR"), "Uses has no suggestions");
  app.click('[data-wiadd="vulnerabilities"]');
  type('[data-wirow="vulnerabilities|0|description"]', "Cold iron burns.");
  assert.ok(issues().some(t => /no name/.test(t)), "a nameless vulnerability with words says nothing");
  assert.equal(next().disabled, false, "a nameless row blocked Continue: it should only warn");

  const ch = stored(app, { locked: false });
  const w = ch.archetypeChoices.writeIn;
  assert.equal(JSON.stringify([w.name, w.classification, w.classificationText, w.mechanics, w.traits.map(t => t.name)]),
    JSON.stringify(["Changeling", "other", "Fae", ["sfr"], ["Glamour"]]));
  assert.equal(JSON.stringify(ch.powers.map(p => [p.name, p.uses])), JSON.stringify([["Fade", "SFR"]]));
  assert.ok(ch.progression.ip.log.length === 0, "a creation power touched IP");

  // Remove takes the row; choosing another archetype clears it all (XQ3).
  app.click('[data-wirm="vulnerabilities|0"]');
  assert.equal(stored(app, { locked: false }).archetypeChoices.writeIn.vulnerabilities.length, 0);
  app.click('[data-arch="werewolf"]');
  app.click(`[data-arch="${custom.id}"]`);
  const after = stored(app, { locked: false });
  assert.equal(JSON.stringify([after.archetypeChoices.writeIn.name, after.powers.length]), JSON.stringify(["", 0]));
  assert.deepEqual(app.errors, []);
});

test("picking Supernatural for a Custom archetype drops a Mortal-only Advantage it held", () => {
  const custom = D.archetypes.find(a => a.writeIn);
  const app = onArchetypeStep(custom.id);
  app.click('[data-wicls="mortal"]');
  // A Mortal bought an Advantage a Supernatural can't, then went back.
  const held = D.advantages.find(a => !a.universal);
  const ch = stored(app, { locked: false });
  assert.equal(ch.archetypeChoices.writeIn.classification, "mortal");
  app.window.eval(`S.ch.advantages.push({ id: ${JSON.stringify(held.id)}, rank: 1, notes: "" })`);
  app.click('[data-wicls="supernatural"]');
  assert.equal(stored(app, { locked: false }).advantages.some(x => x.id === held.id), false);
  assert.deepEqual(app.errors, []);
});

// ── P4: the wizard's quick wins (W94, W96, W64, W59) ─────────────────────

const poolText = app => app.$("#main .roll-entry .pool").textContent.replace(/\s+/g, " ").trim();

const baseOf = app => Object.fromEntries(D.stats.map(s => [s.id, stored(app, { locked: false }).stats[s.id].base]));

// S after a render carries bookkeeping (vitalsOpen); every field homeState() sets must match.
const homeIs = app => app.window.eval("(() => { const h = homeState(); return Object.keys(h).every(k => S[k] === h[k]); })()");

test("P4 (W94): Set all to 4 raises every stat below 4 in one press, spends as the steppers would, and is then disabled", async () => {
  const floor = Engine.statFloor();
  const app = statsDraft();
  const btn = () => app.$("[data-stat-floor]");
  assert.equal(btn().textContent, `Set all to ${floor}`);
  assert.match(poolText(app), /Pool 45 · Remaining 45/);
  btn().focus();
  app.click("[data-stat-floor]");
  assert.notEqual(app.doc.activeElement, app.doc.body, "focus fell to <body> when the button disabled itself");
  assert.deepEqual([...Object.values(baseOf(app))], [...D.stats.map(() => floor)]);
  assert.match(poolText(app), /Remaining 21/);
  assert.equal(btn().disabled, true, "the button is live with nothing to do");
  assert.equal(app.$("#main .roll-entry + .step-note"), null);
  await new Promise(r => app.window.setTimeout(r, 60));
  assert.equal(app.$("#announcer").textContent, `Every stat is at ${floor}. 21 Stat Points left.`);
  assert.deepEqual(app.errors, []);
});

test("P4 (W94): when the pool runs out it says which stats it couldn't reach, once", () => {
  const app = statsDraft({ BOD: 10, REF: 10, MOB: 10 });
  assert.match(poolText(app), /Remaining 6/);
  app.click("[data-stat-floor]");
  const b = baseOf(app);
  assert.equal(b.INT, 4); assert.equal(b.TECH, 4);
  assert.deepEqual(["COOL", "MAG", "EMP"].map(id => b[id]), [1, 1, 1]);
  const note = app.$("#main .roll-entry + .step-note");
  assert.ok(note, "no note about the stats left short");
  assert.ok(note.textContent.includes(`${sName("COOL")}, ${sName("MAG")} and ${sName("EMP")}`), note.textContent);
  assert.ok(!note.textContent.includes(sName("INT")), "it names a stat it did raise");
  app.click('[data-step="stat|BOD|-1"]');                       // any render after
  assert.equal(app.$("#main .roll-entry + .step-note"), null, "the note outlived its render");
  assert.deepEqual(app.errors, []);
});

test("P4 (W64): Home in the wizard header goes back to the roster, keeps a touched character, drops an untouched one", () => {
  let app = newCharacterApp();
  assert.ok(app.$("header [data-home]"), "no Home button in the wizard's header");
  app.click("header [data-home]");
  assert.match(app.$("#main").textContent, /New character/);
  assert.ok(homeIs(app), "S isn't homeState()");
  assert.equal(app.$$("#main .roster-card").length, 0, "an untouched New character was saved");
  assert.equal(app.$("header [data-home]"), null, "Home has a Home button");
  app = newCharacterApp();
  app.click("[data-pl]");
  app.click("button.primary[data-nav]");
  type(app, '[data-id="name"]', "Zed Home");
  app.click("header [data-home]");
  assert.ok(homeIs(app));
  assert.ok(card(app, "Zed Home"), "the named character isn't on the roster");
  assert.deepEqual(app.errors, []);
});

test("P4 (W64): the sheet's menu Home and the table's Home both land on homeState(); the sheet's menu keeps its Home", () => {
  const app = openSheet(lockedCharacter(), "main");
  assert.ok(app.$("#hdrmenu [data-home]"), "the sheet's menu lost Home");
  assert.equal(app.$("#hdractions > [data-home]"), null, "the sheet grew a header Home button");
  sheetHome(app);
  assert.ok(homeIs(app));
  const [, storage] = seedTable("Tuesday");
  const gm = boot({ storage: { ...GM_ON, ...storage } });
  gm.click("#main .tables .roster-card button");
  tableHome(gm);
  assert.ok(homeIs(gm));
  assert.deepEqual([...app.errors, ...gm.errors], []);
});

test("P4 (W96): a Vampire's CP step lists the 15 Universal Advantages it can buy, plus a held one it can only give back", () => {
  const universal = D.advantages.filter(a => a.universal === true);
  assert.equal(universal.length, 15);
  const advBlock = app => app.$$("#main [data-filterable]").find(d => /open to Supernaturals/.test((d.querySelector(".cp-count") || {}).textContent || ""));
  const picks = app => [...advBlock(app).querySelectorAll(".pick")];
  let app = onStep("vampire", "street", "character-points");
  assert.equal(picks(app).length, 15);
  assert.equal(advBlock(app).querySelector(".cp-count").textContent.trim(), "15 open to Supernaturals");
  assert.deepEqual([...picks(app).map(p => p.querySelector("h2").textContent).sort()], [...universal.map(a => a.name).sort()]);
  // The search box counts within what is drawn.
  type(app, "[data-jumpfilter]", "sense");
  const hit = picks(app).filter(p => !p.hidden).length;
  assert.ok(hit > 0 && hit < 15, `${hit} hits`);
  const [shown, total] = app.$("[data-jumpcount]").textContent.split(" of ").map(Number);
  assert.equal(shown, app.$$("#main [data-filterable] .pick").filter(p => !p.hidden).length);
  assert.equal(total, app.$$("#main [data-filterable] .pick").length);
  assert.ok(total < D.advantages.length, "the count still includes the Advantages it can't buy");
  // A held, non-Universal Advantage.
  const held = D.advantages.find(a => !a.universal);
  app = onStep("vampire", "street", "character-points", ch => { ch.advantages = [{ id: held.id, rank: 1, notes: "" }]; });
  assert.equal(picks(app).length, 16);
  assert.equal(advBlock(app).querySelector(".cp-count").textContent.trim(), "15 open to Supernaturals · 1 held that aren't");
  const row = picks(app).find(p => p.querySelector("h2").textContent === held.name);
  assert.equal(row.querySelector('[data-step$="|1"]').disabled, true, "a held, barred Advantage can go up");
  app.click(`[data-step="adv|${held.id}|-1"]`);
  assert.equal(picks(app).length, 15, "taking it back left it on the list");
  // A Mortal still sees all of them.
  app = onStep("professional", "street", "character-points");
  const mortal = app.$('[data-cp-list="advantages"]');
  assert.equal(mortal.querySelector(".cp-count"), null, "a Mortal's list carries a gated line");
  assert.equal(mortal.querySelectorAll(".pick").length, D.advantages.length);
  assert.deepEqual(app.errors, []);
});

test("P4 (W59): every stepper in the wizard says what it changes", () => {
  const steps = D.creationFlow.steps.map(s => s.id);
  let seen = 0;
  for (const [arch, pl] of [["vampire", "street"], ["professional", "street"], ["arcanist", "street"], ["werewolf", "street"]]) {
    for (const id of steps) {
      const app = onStep(arch, pl, id, ch => { if (arch === "vampire") ch.archetypeChoices.specialization = ["strigoi"]; });
      for (const b of app.$$("#main [data-step]")) {
        seen++;
        const l = b.getAttribute("aria-label");
        // A power not held yet is learned, not raised (Decision 264).
        assert.match(l || "", /^(Raise|Lower|Learn) \S/, `${arch}/${id}: ${b.dataset.step} reads "${l}"`);
        assert.doesNotMatch(l || "", /^(Raise|Lower|Learn) (Raise|Lower|Learn) /, `${arch}/${id}: ${b.dataset.step} reads "${l}"`);
        assert.ok(b.closest(".stepper").dataset.name && !/undefined|null/.test(l), `${b.dataset.step} has no name`);
      }
    }
  }
  assert.ok(seen > 100, `only ${seen} stepper buttons looked at`);
  const adm = openSheet(lockedVampire("upyr"), "main");
  adm.click("[data-menu-toggle]"); adm.click("[data-admin]");
  const bp = adm.$$('.admin-arch [data-step^="bp|"]');
  assert.ok(bp.length, "Admin's Base Powers block has no steppers");
  for (const b of bp) assert.match(b.getAttribute("aria-label"), /^(Raise|Lower) Base Powers in \S/);
});

test("P4 (W59): a press is announced once, politely, from outside #main, in the wizard and in Admin", async () => {
  const later = app => new Promise(r => app.window.setTimeout(r, 60));
  const app = statsDraft();
  app.click('[data-step="stat|BOD|1"]');
  await later(app);
  const a = app.$("#announcer");
  assert.ok(a, "no announcer");
  assert.equal(app.$$("#announcer").length, 1);
  assert.equal(a.getAttribute("role"), "status");
  assert.equal(a.getAttribute("aria-live"), "polite");
  assert.ok(!app.$("#main").contains(a), "the announcer is inside #main, which every render replaces");
  assert.equal(a.textContent, `${sName("BOD")} 2`);
  app.click('[data-step="stat|BOD|1"]');
  await later(app);
  assert.equal(app.$("#announcer"), a, "the announcer was replaced");
  assert.equal(a.textContent, `${sName("BOD")} 3`);

  const ch = lockedVampire("upyr"); ch.archetypeChoices.basePowers = {}; ch.archetypeChoices.optionPicks = {};
  const adm = openSheet(ch, "main");
  adm.click("[data-menu-toggle]"); adm.click("[data-admin]");
  adm.click('.admin-arch [data-step="bp|iron-hide|1"]');
  await later(adm);
  assert.match(adm.$("#announcer").textContent, /^Base Powers in .+ 1$/);
  assert.deepEqual([...app.errors, ...adm.errors], []);
});

// ── P7: LUCK and the Max Character Point Boost (Decision 218) ───────────

test("P7: a Street character's LUCK + goes off after 2 with its reason, and the CP step names the cap", () => {
  const app = arcanistOnCP();
  const luckRow = () => app.$$("#main .pick").find(p => /Buy up LUCK/.test(p.textContent));
  const plus = () => luckRow().querySelector('[data-step="luck|x|1"]');
  const cap = D.powerLevels.find(p => p.id === "street").maxBoost;
  for (let i = 0; i < cap; i++) { assert.ok(!plus().disabled, `+ is off after ${i}`); app.click('#main [data-step="luck|x|1"]'); }
  assert.ok(plus().disabled, "+ stays on past the cap");
  assert.match(luckRow().querySelector("button.why").dataset.term, /Max Character Point Boost reached: 2 each at Street Level\./);
  assert.match(luckRow().textContent, /up to 2 \(Max Character Point Boost\)/);
  assert.ok(!luckRow().querySelector('[data-step="luck|x|-1"]').disabled, "− must always work");
  assert.equal(app.$$("#main .jumpbar [data-jump]").some(b => b.textContent === "CP Boosts"), true);
  assert.match(app.$("#main").textContent, /Character Point Boosts — leftover CP on Stats & Skills · Max CP Boost \+2, LUCK included/);
  assert.doesNotMatch(app.$("#main").textContent, /Max Boost|exempt/, "the old name or the exemption still shows");
  assert.deepEqual(app.errors, []);
});

test("P7: the Campaign Power Level chip reads Max CP Boost", () => {
  const app = onStep("arcanist", "street", "power-level");
  assert.match(app.$("#main").textContent, /Max Character Point Boost\s*2/);
  assert.doesNotMatch(app.$("#main").textContent, /Max Boost/);
});

// ── P7 §8's lock-level rows (Decision 218) ──────────────────────────────
// Lowering the Campaign Power Level on step 1 is the only real way over the
// cap, so each row goes through it.

const cpStepIndex = D.creationFlow.steps.map(s => s.id).indexOf("character-points");

const goToCpStep = app => app.window.eval(`S.step = ${cpStepIndex}; update();`);

const issuesText = app => app.$("#wiz-issues").textContent;

test("P7 row 3: Heroic with 3 LUCK bought, lowered to Street, can't lock until a − clears it; nothing is trimmed", () => {
  const app = onStep("arcanist", "heroic", "power-level", ch => { ch.trackers.luck.bonus = 3; });
  app.click('[data-pl="street"]');
  goToCpStep(app);
  assert.equal(app.window.eval("S.ch.trackers.luck.bonus"), 3, "the level change trimmed LUCK");
  assert.match(issuesText(app), /LUCK is bought up 3\. Max Character Point Boost at Street Level is 2\./);
  assert.equal(app.$('[data-nav="1"]').disabled, true, "Continue is open over the cap");
  assert.ok(app.window.eval(`Engine.validate("review", S.ch)`).some(i => i.level === "error" && /LUCK is bought up 3/.test(i.msg)) ||
            app.window.eval(`Engine.validate("character-points", S.ch)`).some(i => i.level === "error" && /LUCK is bought up 3/.test(i.msg)),
            "no validate step carries the error");
  app.click('#main [data-step="luck|x|-1"]');
  assert.equal(app.window.eval("S.ch.trackers.luck.bonus"), 2);
  assert.doesNotMatch(issuesText(app), /Max Character Point Boost/, "one − didn't clear it");
  assert.deepEqual(app.errors, []);
});

test("P7 row 4: BOD boosted 4 at Shadows, lowered to Street, is named on the CP step", () => {
  const app = onStep("arcanist", "shadows", "power-level", ch => { ch.creation.boosts = [{ targetType: "stat", targetId: "BOD", times: 4 }]; });
  app.click('[data-pl="street"]');
  goToCpStep(app);
  const bod = D.stats.find(s => s.id === "BOD").name;
  assert.match(issuesText(app), new RegExp(`${bod} is boosted 4 times\. Max Character Point Boost at Street Level is 2\.`));
  assert.equal(app.$('[data-nav="1"]').disabled, true);
});

test("P7 row 7: Admin's LUCK bonus goes past the cap on a locked character, with nothing said", () => {
  const sheet = openSheet(lockedCharacter(), "main");
  sheet.click("[data-menu-toggle]"); sheet.click("[data-admin]");
  const cap = D.powerLevels[0].maxBoost;
  for (let i = 0; i < cap + 1; i++) sheet.click('[data-admin-luck="1"]');
  assert.equal(sheet.window.eval("S.ch.trackers.luck.bonus"), cap + 1, "Admin was capped");
  assert.doesNotMatch(sheet.$("#main").textContent, /reached|bought up/, "Admin said something about the cap");
  assert.deepEqual(sheet.errors, []);
});

test("P7 row 8: the dice Boost keeps its name", () => {
  assert.match(D.resources.luck.spend.find(s => s.id === "boost").action, /Boost/);
  for (const id of ["lucky", "unlucky"]) {
    const a = [...D.advantages, ...D.disadvantages].find(x => x.id === id);
    assert.ok(a && /Boost/.test(a.description), `${id}'s Boost wording changed`);
  }
});

// ── P9a: Magical being (Deighton's ruling, 2026-10-10 Q31) ───────────────

test("P9a 8: the write-in offers four classifications, and Magical being opens the Universal ones first", () => {
  const custom = D.archetypes.find(a => a.writeIn);
  const app = onArchetypeStep(custom.id);
  const cards = () => app.$$("#main [data-wicls]");
  assert.equal(cards().length, 4, "the write-in doesn't offer four classifications");
  assert.deepEqual(cards().map(c => c.dataset.wicls), ["mortal", "supernatural", "magical-being", "other"]);
  assert.doesNotMatch(app.$('[data-wicls="other"]').textContent, /Neither one/, "Other still counts two");
  app.click('[data-wicls="magical-being"]');
  const words = app.$('[data-wi="classificationText"]');
  assert.ok(words, "Magical being has no 'in your words' field");
  assert.equal(words.getAttribute("placeholder"), "In a word or two");
  assert.match(words.closest("label").textContent, /Magical being: in your words/);
  const mb = onStep(custom.id, D.powerLevels[0].id, "character-points", ch => Object.assign(ch.archetypeChoices.writeIn, { name: "Fae", classification: "magical-being", classificationText: "Fae" }));
  const adv = [...mb.$$("#main .cp-count")].map(s => s.textContent).find(t => /open to/.test(t));
  assert.match(adv || "", /^15 open to Magical beings/, "the Advantage list doesn't open the Universal ones first");
  assert.deepEqual(app.errors, []);
});

// ── P18: the effects show as tags on the CP step (Decision 231) ──────

test("P18 6: the CP step shows a computed chip and a rule line under each entry's name, and a held one speaks for its rank", () => {
  const pickOf = (app, name) => app.$$("#main .pick").find(p => p.querySelector("h2") && p.querySelector("h2").textContent === name);
  const rule = (kind, id) => D[kind === "advantage" ? "advantages" : "disadvantages"].find(d => d.id === id).grants.find(g => g.type === "rule");
  let app = onStep("professional", "street", "character-points");
  const bl = pickOf(app, "Blood Lust");
  assert.ok(bl, "Blood Lust isn't on the CP step");
  assert.equal(bl.querySelector(".effects .etag.rule").textContent, rule("disadvantage", "blood-lust").ruleText);
  // The tags sit after the head and before the prose.
  const kids = [...bl.children].map(c => c.className.split(" ")[0]);
  assert.ok(kids.indexOf("effects") > kids.indexOf("head") && kids.indexOf("effects") < kids.indexOf("desc"), kids.join(","));
  const htk = pickOf(app, "Hard to Kill");
  assert.equal(htk.querySelector(".effects .etag.computed").textContent, "+1 max HP on every Health Level per rank");
  assert.ok(!htk.querySelector(".effects .etag.rule"), "Hard to Kill has no rule line");
  // Held at rank 2, Bullseye says +6; not held, it says its general line.
  assert.equal(pickOf(app, "Bullseye").querySelector(".effects .etag.rule").textContent, rule("advantage", "bullseye").ruleText);
  app = onStep("professional", "street", "character-points", ch => { ch.advantages = [{ id: "bullseye", rank: 2, notes: "" }]; });
  assert.equal(pickOf(app, "Bullseye").querySelector(".effects .etag.rule").textContent, "Called Shots: +6 damage.");
  // Creation only is a tag, read off the data.
  app = onStep("professional", "street", "character-points");
  assert.ok([...pickOf(app, "Long-Lived").querySelectorAll(".effects .etag")].some(t => t.textContent === "Creation only"));
  // The tag replaced the head's old "creation only" chip: the card says it once.
  assert.equal((pickOf(app, "Long-Lived").textContent.match(/creation only/gi) || []).length, 1, "Long-Lived says creation only twice");
  assert.deepEqual(app.errors, []);
});

test("P18 6b: a held tag reads the picks the picker reads: a natural row's answer isn't borrowed by a bought row with none", () => {
  const general = D.advantages.find(a => a.id === "favored-skill").grants.find(g => g.type === "rule").ruleText;
  const app = onStep("professional", "street", "character-points", ch => {
    ch.advantages = [{ id: "favored-skill", rank: 1, source: "natural", selections: { skill: ["stealth"] } }, { id: "favored-skill", rank: 1, notes: "" }];
  });
  const p = app.$$("#main .pick").find(x => x.querySelector("h2") && x.querySelector("h2").textContent === "Favored Skill");
  assert.equal(p.querySelector(".effects .etag.rule").textContent, general);
});

test("Q3: Set all to 4 with a Dwarf greys out once MOB is at its cap", async () => {
  const floor = Engine.statFloor();
  const app = onStep("professional", "street", "stats", ch => {
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base;
    ch.disadvantages = [{ id: "dwarf", rank: 1, notes: "" }];
  });
  const btn = () => app.$("[data-stat-floor]");
  assert.equal(btn().disabled, false);
  btn().focus();
  app.click("[data-stat-floor]");
  const b = baseOf(app), rest = D.stats.filter(s => s.id !== "MOB");
  assert.equal(b.MOB, 3);
  assert.deepEqual(rest.map(s => b[s.id]), rest.map(() => floor));
  assert.equal(btn().disabled, true, "the button is live with nothing it can do");
  assert.notEqual(app.doc.activeElement, app.doc.body, "focus fell to <body>");
  const note = app.$("#main .roll-entry + .step-note");
  assert.ok(note && note.textContent.includes(`${sName("MOB")} at its cap of 3 (Dwarf)`), note && note.textContent);
  assert.equal(app.$$("#wiz-issues li").filter(li => /over .* max/.test(li.textContent)).length, 0, "an over-cap error after the press");
  await new Promise(r => app.window.setTimeout(r, 60));
  assert.match(app.$("#announcer").textContent, /at its cap of 3 \(Dwarf\)\. \d+ Stat Points left\.$/);
  assert.deepEqual(app.errors, []);
});

// ── Q11 (PT24): three small wizard bugs ─────────────────────────────────

const q11Enter = (app, el) => el.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));

test("Q11 (PT24): Enter commits every typed stepper, not just its own", () => {
  const app = statsDraft();
  const base = D.statRules.base, bod = typed(app, "stat|BOD"), ref = typed(app, "stat|REF");
  bod.value = String(base + 1);
  bod.dispatchEvent(new app.window.Event("change", { bubbles: true }));   // Tab away: its commit is a timer, which hasn't run
  ref.value = String(base + 1);
  q11Enter(app, ref);                                                    // no timer has run between
  const ch = draft(app);
  assert.equal(ch.stats.BOD.base, base + 1, "the field left by Tab was lost");
  assert.equal(ch.stats.REF.base, base + 1);
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT24): a press on another stepper's + commits every typed field too", () => {
  const app = statsDraft();
  const base = D.statRules.base, bod = typed(app, "stat|BOD"), ref = typed(app, "stat|REF");
  bod.value = String(base + 1);
  bod.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  ref.value = String(base + 1);
  ref.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  app.click('#main [data-step="stat|MOB|1"]');                          // the press runs before either timer
  const ch = draft(app);
  assert.equal(ch.stats.BOD.base, base + 1, "BOD was lost");
  assert.equal(ch.stats.REF.base, base + 1, "REF was lost");
  assert.equal(ch.stats.MOB.base, base + 1);
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT24): Enter in an untouched field commits another's typed value and stays (Decision 314)", () => {
  const app = statsDraft();
  const base = D.statRules.base, bod = typed(app, "stat|BOD"), ref = typed(app, "stat|REF");
  bod.value = String(base + 1);
  bod.dispatchEvent(new app.window.Event("change", { bubbles: true }));   // its timer hasn't run
  q11Enter(app, ref);                                                    // REF holds nothing typed
  assert.equal(draft(app).stats.BOD.base, base + 1, "the field left by Tab was lost");
  assert.ok(typed(app, "stat|BOD"), "Enter moved on past a change it had just committed");
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT24): a quick-set chip commits every typed field too", () => {
  const app = onStep("professional", "street", "skills", () => {});
  const [a, b, c] = D.skills.map(s => s.id).filter(id => typed(app, `skill|${id}`) && app.$(`#main [data-qset="skill|${id}|2"]`));
  const fa = typed(app, `skill|${a}`), fb = typed(app, `skill|${b}`);
  fa.value = "1";
  fa.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  fb.value = "1";
  fb.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  app.click(`#main [data-qset="skill|${c}|2"]`);                         // the chip runs before either timer
  const ch = draft(app);
  assert.equal(ch.skills[a]?.rank, 1, `${a} was lost`);
  assert.equal(ch.skills[b]?.rank, 1, `${b} was lost`);
  assert.equal(ch.skills[c]?.rank, 2);
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT24): Review's Boost ledger names what was boosted", () => {
  const skill = D.skills.find(s => s.id === "streetwise");
  const app = onStep("arcanist", "street", "review", ch => {
    ch.creation.boosts = [{ targetType: "stat", targetId: "BOD", times: 1 }, { targetType: "skill", targetId: "streetwise", times: 2 }];
  });
  const ledger = () => app.$$("#main .kv .k").find(k => k.textContent === "Boost ledger").nextElementSibling.textContent;
  assert.equal(ledger(), `BOD ×1 · ${skill.name} ×2`);
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT24): an unknown boost id prints as written, and a non-string one doesn't throw", () => {
  const app = onStep("arcanist", "street", "review", ch => { ch.creation.boosts = [{ targetType: "skill", targetId: "no-such-skill", times: 1 }]; });
  assert.match(app.$("#main").textContent, /no-such-skill ×1/);
  assert.deepEqual(app.errors, []);
  const hostile = onStep("arcanist", "street", "review", ch => { ch.creation.boosts = [{ targetType: "skill", targetId: 42, times: 1 }]; });
  assert.match(hostile.$("#main").textContent, /Boost ledger/);
  assert.deepEqual(hostile.errors, []);
});

test("Q11 (PT24): LUCK's field takes the points to buy", () => {
  const app = arcanistOnCP();
  const start = D.resources.luck.startingValue;
  const f = typed(app, "luck|x");
  assert.equal(f.value, "0", "LUCK's stepper doesn't hold the points bought");
  f.value = "2";
  q11Enter(app, f);
  assert.equal(draft(app).trackers.luck.bonus, 2);
  const row = app.$$("#main .pick").find(p => /Buy up LUCK/.test(p.textContent));
  assert.match(row.textContent, new RegExp(`LUCK ${start + 2}\\b`), "the total isn't shown beside the stepper");
  const g = typed(app, "luck|x");
  g.value = "5";
  q11Enter(app, g);
  assert.equal(draft(app).trackers.luck.bonus, 2, "a typed 5 went past the cap");
  assert.deepEqual(app.errors, []);
});

// ── Q11 (PT22): the starting-spells picker fits ─────────────────────────

const q11Open = app => app.click('[data-spellpickopen="wizard"]');
const q11Rows = app => app.$$("#modal .book-results tbody tr");
const q11Names = app => q11Rows(app).map(tr => tr.querySelector("td b").textContent);
const q11Change = (app, el) => el.dispatchEvent(new app.window.Event("change", { bubbles: true }));

test("Q11 (PT22): the starting-spells picker has a header row and TN · TH on one line", () => {
  const app = arcanistOnCP();
  q11Open(app);
  assert.deepEqual(app.$$("#modal .book-results thead th").slice(0, 4).map(th => th.textContent), ["Spell", "TN · TH", "Range", "Effect"]);
  search(app, "dart");
  const cell = app.$('#modal [data-startadd="dart"]').closest("tr").querySelector("td.num");
  assert.equal(cell.textContent, "TN 7 · TH 1");
  assert.match(wizCss(), /\.book-results td\.num\{white-space:nowrap\}/, "the TN · TH cell isn't nowrap");
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT22): on a phone each spell is a card", () => {
  const app = arcanistOnCP();
  q11Open(app);
  search(app, "dart");
  const tr = app.$('#modal [data-startadd="dart"]').closest("tr");
  assert.deepEqual([...tr.querySelectorAll("td[data-k]")].map(td => td.dataset.k), ["TN · TH", "Range", "Effect"]);
  const css = wizCss();
  assert.match(css, /@media \(max-width:900px\)\{\s*\.book-results thead\{display:none\}/, "no card block for the book's table");
  assert.doesNotMatch(css, /\n\s*\.spell-results (thead|tr|td)\{display/, "a card rule landed on the shared .spell-results class");
});

test("Q11 (PT22): the picker opens wide, in both places", () => {
  const app = arcanistOnCP();
  q11Open(app);
  assert.ok(app.$("#modal").classList.contains("modal-wide"), "the wizard's picker isn't wide");
  const sheet = openSheet(lockedCharacter(), "character");
  sheet.click('[data-spellpickopen="sheet"]');
  assert.ok(sheet.$("#modal").classList.contains("modal-wide"), "the sheet's picker isn't wide");
});

test("Q11 (PT22): What I can take hides what's over the cap, and only that", () => {
  const fill = ch => {                                                  // the count full of in-cap picks
    ch.archetypeChoices.rolls.startingSpells = 0;
    const st = Engine.startingSpells(ch);
    for (const s of D.spells) { if (Engine.startingSpells(ch).have >= st.count) break; if (Engine.canAddStartingSpell(ch, s.id).ok) Engine.addStartingSpell(ch, s.id); }
    assert.equal(Engine.startingSpells(ch).have, st.count, "the setup didn't fill the count");
  };
  const app = arcanistOnCP(fill);
  q11Open(app);
  const toggle = () => app.$("#modal [data-spellall]");
  assert.equal(toggle().checked, true, "What I can take isn't on when the picker opens");
  const over = D.spells.filter(s => Engine.canAddStartingSpell(draft(app), s.id).needs).map(s => s.id);
  assert.ok(over.length, "the data has no spell over the cap; the test proves nothing");
  assert.equal(app.$$("#modal [data-startadd]").filter(b => over.includes(b.dataset.startadd)).length, 0, "an over-cap spell is listed");
  // The count is full: the in-cap spells left are greyed but still listed (QQ55), and only `needs` is hidden.
  const left = app.$$("#modal [data-startadd]").filter(b => b.disabled && !/^Needs /.test(b.textContent));
  assert.ok(left.length > 10, "the count-full spells vanished from the list");
  toggle().checked = false; q11Change(app, toggle());
  const firebolt = app.$('#modal [data-startadd="firebolt"]');
  assert.ok(firebolt, "turning it off didn't bring the over-cap spells back");
  assert.equal(firebolt.disabled, true);
  assert.match(firebolt.textContent, /^Needs Evocation 2$/);
  // A search that only matches hidden spells says so, and where the rest are.
  toggle().checked = true; q11Change(app, toggle());
  search(app, "firebolt");
  assert.match(app.$("#modal [data-spellresults]").textContent, /Nothing you can take matches that\. Turn off "What I can take"/);
  // The sheet's picker has no toggle.
  const sheet = openSheet(lockedCharacter(), "character");
  sheet.click('[data-spellpickopen="sheet"]');
  assert.equal(sheet.$("#modal [data-spellall]"), null, "the sheet's picker has the wizard's toggle");
  assert.deepEqual(app.errors, []);
});

test("Q11 (PT22): the picker sorts by tier or by name", () => {
  const app = arcanistOnCP();
  q11Open(app);
  const sort = app.$('#modal [data-spellf="sort"]');
  assert.equal(sort.value, "tier");
  const tiers = q11Rows(app).map(tr => tr.querySelector(".sub").textContent.split(" · ")[0]);
  const order = D.spellTiers.map(t => t.name);
  assert.deepEqual(tiers, [...tiers].sort((a, b) => order.indexOf(a) - order.indexOf(b)), "tier order isn't the default");
  sort.value = "name"; q11Change(app, sort);
  const names = q11Names(app);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.equal(names[0], [...names].sort((a, b) => a.localeCompare(b))[0]);
  sort.value = "nonsense"; q11Change(app, sort);                         // an unknown value reads as the default
  const again = q11Rows(app).map(tr => tr.querySelector(".sub").textContent.split(" · ")[0]);
  assert.deepEqual(again, [...again].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
});

test("Q11 (PT22): a pick clears the search, and each button names its spell", () => {
  const app = arcanistOnCP();
  q11Open(app);
  const total = q11Rows(app).length;
  search(app, "dart");
  const b = app.$('#modal [data-startadd="dart"]');
  assert.equal(b.getAttribute("aria-label"), "Choose Dart");
  app.click('#modal [data-startadd="dart"]');
  const q = app.$("#modal [data-spellq]");
  assert.equal(q.value, "", "the search wasn't cleared");
  assert.equal(app.window.document.activeElement, q, "the search doesn't hold focus");
  assert.equal(q11Rows(app).length, total, "the list is still filtered by the old search");
  assert.equal(app.$('#modal [data-startrm]').getAttribute("aria-label"), "Remove Dart");
  const needs = app.$$("#modal [data-startadd]").find(x => /^Needs /.test(x.textContent));
  if (needs) assert.match(needs.getAttribute("aria-label"), /needs Evocation \d/);
  // Remove keeps the search and the row's place.
  search(app, "dart");
  app.click('#modal [data-startrm]');
  assert.equal(q.value, "dart", "a Remove cleared the search");
  // The sheet's "Add from the book" clears it too (QQ56).
  const sheet = openSheet(lockedCharacter(), "character");
  sheet.click('[data-spellpickopen="sheet"]');
  search(sheet, "firebolt");
  assert.equal(sheet.$('#modal [data-spelladd="firebolt"]').getAttribute("aria-label"), "Add Firebolt");
  sheet.click('#modal [data-spelladd="firebolt"]');
  const sq = sheet.$("#modal [data-spellq]");
  assert.equal(sq.value, "");
  assert.equal(sheet.window.document.activeElement, sq);
  assert.deepEqual([...app.errors, ...sheet.errors], []);
});

test("Q11 (QQ56, Ken's change): focus goes to the search after a pick only if it held text", () => {
  const app = arcanistOnCP();
  q11Open(app);
  const doc = app.window.document, q = app.$("#modal [data-spellq]");
  // An empty search: the pick keeps the keyboard on its row, and no field is raised.
  const b = app.$('#modal [data-startadd="dart"]');
  b.focus(); b.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.notEqual(doc.activeElement, q, "an empty search took focus after a pick");
  assert.ok(doc.activeElement.closest("#modal tr"), "focus left the row");
  // Text in the search: it clears and takes focus (the other branch).
  search(app, "gust");
  app.click('#modal [data-startadd="gust"]');
  assert.equal(q.value, "");
  assert.equal(doc.activeElement, q);
  // The sheet's picker, both branches.
  const sheet = openSheet(lockedCharacter(), "character");
  sheet.click('[data-spellpickopen="sheet"]');
  const sq = sheet.$("#modal [data-spellq]"), sd = sheet.window.document;
  const a = sheet.$('#modal [data-spelladd="firebolt"]');
  a.focus(); a.dispatchEvent(new sheet.window.MouseEvent("click", { bubbles: true }));
  assert.notEqual(sd.activeElement, sq, "the sheet's empty search took focus");
  search(sheet, "fireball");
  sheet.click('#modal [data-spelladd="fireball"]');
  assert.equal(sq.value, "");
  assert.equal(sd.activeElement, sq);
  assert.deepEqual([...app.errors, ...sheet.errors], []);
});

test("Q11 (Ken's change): the sort menu's options read \"Sort: Tier\" and \"Sort: Name\", with the same values", () => {
  const app = arcanistOnCP();
  q11Open(app);
  assert.deepEqual([...app.$('#modal [data-spellf="sort"]').options].map(o => [o.value, o.textContent]), [["tier", "Sort: Tier"], ["name", "Sort: Name"]]);
});

// ── AE5 (Decision 342): the Arcanist's Origin ─────────────────────────────

test("AE5: the Archetype step asks for an Origin above the Aberrations, and the lock waits on it", () => {
  const app = onArchetypeStep("arcanist", "street");
  const sects = [...app.$$("#main .sect")].map(s => s.textContent.trim());
  const o = sects.findIndex(t => t === "Origin"), a = sects.findIndex(t => /^Aberration/.test(t));
  assert.ok(o >= 0 && a > o, `the Origin section isn't above the Aberrations: ${sects}`);
  assert.equal(app.$$("[data-origin]").length, 3, "three Origins to pick from");
  assert.ok(app.window.document.body.textContent.includes("Choose an Origin."), "no to-do for the Origin");
  assert.ok(Engine.validate("archetype", draft(app)).some(i => i.todo && i.msg === "Choose an Origin."));
  app.click('[data-origin="book"]');
  assert.equal(draft(app).archetypeChoices.origin, "book");
  assert.ok(!app.window.document.body.textContent.includes("Choose an Origin."), "the to-do stayed after the pick");
  const card = app.$('[data-origin="book"]').closest(".pick");
  assert.ok(card.textContent.includes("Starting spells +3 · Improvised spells TH +1 · Mastery 25 IP × TH"), `what it changes: ${card.textContent}`);
  assert.equal(app.window.document.activeElement.dataset.origin, "book", "focus stays on the card's button");
  assert.equal(app.$('[data-origin="book"]').getAttribute("aria-pressed"), "true");
  app.click('[data-origin="blood"]');
  assert.equal(draft(app).archetypeChoices.origin, "blood", "choosing another replaces it");
  app.click('[data-origin="blood"]');
  assert.ok(!("origin" in draft(app).archetypeChoices), "the chosen one again clears it");
  assert.ok(app.$("#main").textContent.includes("Magic is Debt"));
  assert.equal(app.$$("#main .origin-table tbody tr").length, 5, "Bound's five interventions");
  assert.deepEqual(app.errors, []);
  // a Vampire's step has no Origin section, and nor does a Werewolf's, whose Origin is its specialization
  for (const arch of ["vampire", "werewolf"]) {
    const other = onArchetypeStep(arch);
    assert.equal(other.$$("[data-origin]").length, 0, `${arch} drew an Origin`);
    assert.equal(other.$$("#main .origin-sect").length, 0);
  }
});

test("AE5: the starting-spells line says the Origin's part", () => {
  const app = arcanistOnCP(ch => { ch.archetypeChoices.origin = "book"; ch.archetypeChoices.rolls.startingSpells = 2; });
  const tol = Engine.derived(draft(app)).TOL;
  assert.ok(app.$("#main").textContent.includes(`TOL ${tol} + roll 2 + Book 3 = ${tol + 5} spells`), app.$$("#main .pool").map(p => p.textContent).join("|"));
  const blood = arcanistOnCP(ch => { ch.archetypeChoices.origin = "blood"; ch.archetypeChoices.rolls.startingSpells = 2; });
  assert.ok(blood.$("#main").textContent.includes(`TOL ${tol} + roll 2 − Blood 2 = ${Math.max(0, tol)} spell${tol === 1 ? "" : "s"} ·`));
  // Bound adds nothing, so its line is the one with no Origin: no "+ Bound 0"
  const bound = arcanistOnCP(ch => { ch.archetypeChoices.origin = "bound"; ch.archetypeChoices.rolls.startingSpells = 2; });
  assert.ok(bound.$("#main").textContent.includes(`TOL ${tol} + roll = ${tol + 2} spells`), bound.$$("#main .pool").map(p => p.textContent).join("|"));
  assert.doesNotMatch(bound.$("#main").textContent, /Bound 0/);
  // one spell is "1 spell"
  const one = arcanistOnCP(ch => { ch.archetypeChoices.origin = "blood"; ch.archetypeChoices.rolls.startingSpells = 3 - tol; });
  assert.ok(one.$("#main").textContent.includes("= 1 spell ·"), one.$$("#main .pool").map(p => p.textContent).join("|"));
});

// ── WZ1: you land where you went ─────────────────────────────────────────

const wzAt = id => id === "review" ? D.creationFlow.steps.length : D.creationFlow.steps.findIndex(s => s.id === id);
// A draft part-way through, opened on `step`, with every step reachable.
const midDraft = step => {
  const ch = Engine.newCharacter();
  ch.creation.powerLevel = "heroic"; ch.identity.name = "Vesper";
  const app = boot({ storage: { "shadows.draft.v1": { ch, step, maxReached: D.creationFlow.steps.length } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent)).click();
  return app;
};

test("WZ1: the ledger, its callout, Continue, Back and Enter each land on the new step's title, at the top of the page", () => {
  const ways = [
    ["a ledger step", "skills",  app => app.$(`#ledger .step-row[data-goto="${wzAt("stats")}"]`).click()],
    ["the callout",   "skills",  app => app.$("#ledger .ledger-callout").click()],
    ["Continue",      "history", app => app.$('#main [data-nav="1"]').click()],
    ["Back",          "skills",  app => app.$('#main [data-nav="-1"]').click()],
    ["Enter",         "stats",   app => { const f = typed(app, "stat|BOD"); f.focus(); q11Enter(app, f); }],
  ];
  for (const [name, from, go] of ways) {
    const app = midDraft(wzAt(from)), was = app.$("#main h1").textContent, calls = [];
    app.window.scrollTo = (...a) => calls.push(a);
    go(app);
    const h1 = app.$("#main h1.step-title");
    assert.notEqual(h1.textContent, was, `${name}: the step didn't change`);
    assert.ok(calls.some(a => a[0] === 0 && a[1] === 0), `${name}: the page wasn't put at its top`);
    assert.equal(app.doc.activeElement, h1, `${name}: focus isn't on the new step's title`);
    assert.equal(h1.tabIndex, -1, `${name}: the title joined the Tab order`);
    assert.deepEqual(app.errors, []);
  }
});

test("WZ1: a press on the step you're on leaves the page and the keyboard where they were", () => {
  const app = midDraft(wzAt("stats")), calls = [];
  app.window.scrollTo = (...a) => calls.push(a);
  const plus = () => app.$('#main [data-step="stat|BOD|1"]');
  plus().focus(); plus().click();
  assert.deepEqual(calls, [], "a stat press scrolled the page");
  assert.equal(app.doc.activeElement, plus());
});

test("WZ1: where the ledger is one sideways line, the step you're on is put in view, and a redraw leaves the line alone", async () => {
  const app = midDraft(0), W = 375, STEP = 110, line = app.$("#ledger");
  let x = 0;   // jsdom has no layout: a 375px line of 110px steps, scrolled by its own scrollLeft
  Object.defineProperty(line, "scrollLeft", { configurable: true, get: () => x, set: v => { x = Math.max(0, v); } });
  app.window.Element.prototype.getBoundingClientRect = function () {
    const left = this !== line && this.matches("#ledger .step-row") ? Number(this.dataset.goto) * STEP - x : 0;
    const width = this === line ? W : STEP;
    return { left, right: left + width, width, top: 0, bottom: 44, height: 44, x: left, y: 0 };
  };
  const seen = () => { const r = app.$("#ledger .step-row.active").getBoundingClientRect(); return r.left >= 0 && r.right <= W; };
  app.$(`#ledger [data-goto="${wzAt("skills")}"]`).click();
  await new Promise(r => app.window.setTimeout(r, 450));   // WZ2: after a move the line slides there
  assert.ok(seen(), `Skills is off the line (scrolled ${x})`);
  x = 0;       // the player scrolls back to look at an earlier step, then raises a skill
  app.$('#main [data-step^="skill|"][data-step$="|1"]:not([disabled])').click();
  assert.equal(x, 0, "a redraw on the same step moved the line");
  app.$('#main [data-nav="-1"]').click();
  await new Promise(r => app.window.setTimeout(r, 450));
  assert.ok(seen(), "Back left the line behind");
});

// ── WZ2: step to step (Decisions 380 and 381) ─────────────────────────────

const wzAll = (app, sel) => app.$$(sel).length;
// Which of the page's pieces glide, and which way ("28px" forward, "-28px" back).
const wzGlide = app => [...app.$("#main").children].filter(c => c.classList.contains("wiz-in")).map(c => c.style.getPropertyValue("--wiz-dx"));
const wzStill = app => { assert.equal(wzAll(app, ".wiz-in"), 0, "something glided"); };
const wzStillBeats = app => { for (const c of ["wiz-in", "beat-slide", "beat-stamp", "beat-words", "beat-pulse", "beat-review"]) assert.equal(wzAll(app, "." + c), 0, `.${c} played`); };
const wzType = (app, sel, v) => { app.$(sel).focus(); type(app, sel, v); };
// Martial Arts' styles are optional, so no skill asks for a choice today: this makes its styles required, as new data could.
const wzStyleDue = app => { app.window.SHADOWS_DATA.skills.find(x => x.id === "martial-arts").picks[0].optional = false; };
const wzCalm = app => { app.window.matchMedia = q => ({ matches: /reduced-motion/.test(q), media: q, addEventListener() {}, addListener() {}, removeEventListener() {} }); };

test("WZ2: each way to change step glides the new page the way you went, and never the bar", () => {
  const ways = [
    ["a ledger step back", "skills", "-28px", app => app.$(`#ledger .step-row[data-goto="${wzAt("stats")}"]`).click()],
    ["a ledger step forward", "stats", "28px", app => app.$(`#ledger .step-row[data-goto="${wzAt("skills")}"]`).click()],
    ["the callout", "skills", "-28px", app => app.$("#ledger .ledger-callout").click()],
    ["Continue", "history", "28px", app => app.$('#main [data-nav="1"]').click()],
    ["Back", "skills", "-28px", app => app.$('#main [data-nav="-1"]').click()],
    ["Enter", "stats", "28px", app => { const f = typed(app, "stat|BOD"); f.focus(); q11Enter(app, f); }],
  ];
  for (const [name, from, dx, go] of ways) {
    const app = midDraft(wzAt(from));
    wzStill(app);
    go(app);
    const kids = [...app.$("#main").children], bar = app.$("#main .wiznav");
    assert.ok(kids.length > 2, `${name}: nothing on the page`);
    for (const k of kids) {
      if (k === bar) { assert.equal(k.classList.contains("wiz-in"), false, `${name}: the bar moved`); continue; }
      assert.ok(k.classList.contains("wiz-in"), `${name}: ${k.tagName}.${k.className} didn't glide`);
      assert.equal(k.style.getPropertyValue("--wiz-dx"), dx, `${name}: glided the wrong way`);
    }
    assert.deepEqual(app.errors, []);
  }
});

test("WZ2: a stat press, a typed name, a typed roll, Resume, Import and a press on the current step glide nothing", async () => {
  let app = midDraft(wzAt("stats"));
  wzStill(app);
  app.click('#main [data-step="stat|BOD|1"]'); wzStillBeats(app);
  app.click(`#ledger .step-row[data-goto="${wzAt("stats")}"]`); wzStillBeats(app);
  app = midDraft(wzAt("concept"));
  wzType(app, '[data-id="name"]', "Ada"); wzStillBeats(app);
  app = midDraft(wzAt("review"));
  wzType(app, '[data-roll="credits"]', "7"); wzStillBeats(app);
  const ch = Engine.newCharacter(); ch.creation.powerLevel = "heroic";
  app = boot({ storage: {} });
  await importFile(app, ch);
  wzStillBeats(app);
  // A step picked on the way out and left unplayed can't play on the next character.
  app = midDraft(wzAt("skills"));
  app.click('#main [data-nav="-1"]');
  app.click("[data-home]");
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent)).click();
  wzStillBeats(app);
  assert.deepEqual(app.errors, []);
});

test("WZ2: a move slides the marker and stamps a new mark; the redraw after it plays nothing", () => {
  const app = midDraft(wzAt("concept"));
  assert.equal(wzAll(app, "#ledger .ledger-mark"), 1, "no marker on the active row");
  assert.equal(wzAll(app, "#ledger .beat-slide"), 0, "the marker slid on opening");
  app.click('#main [data-nav="1"]');
  assert.equal(wzAll(app, "#ledger .ledger-mark.beat-slide"), 1, "the marker didn't slide");
  assert.equal(wzAll(app, "#ledger .step-row.active .ledger-mark"), 1);
  const stamped = app.$$("#ledger .n.beat-stamp").map(n => n.parentElement.dataset.goto);
  assert.deepEqual(stamped, [String(wzAt("concept"))], "the step just left didn't stamp");
  app.click('#main [data-step="stat|BOD|1"]');
  assert.equal(wzAll(app, "#ledger .beat-slide") + wzAll(app, "#ledger .beat-stamp"), 0, "a redraw replayed the list");
  assert.deepEqual(app.errors, []);
});

test("WZ2: a press that changes the bar's words prints them, typing the same change doesn't, and Continue pulses once", () => {
  const custom = D.archetypes.find(a => a.writeIn).id;
  const press = onArchetypeStep(custom);
  wzType(press, '[data-wi="name"]', "Changeling");
  assert.equal(barName(press), "Choose a classification");
  assert.equal(wzAll(press, ".beat-words"), 0, "typing printed the bar");
  press.doc.activeElement.blur(); press.click('[data-wicls]');   // a real press takes the keyboard out of the field
  assert.equal(barName(press), undefined, "nothing is left");
  assert.equal(wzAll(press, '[data-nav="1"].beat-pulse'), 1, "Continue didn't pulse");
  press.doc.activeElement.blur(); press.click('[data-wicls]');   // a real press takes the keyboard out of the field
  assert.equal(wzAll(press, ".beat-pulse"), 0, "a redraw pulsed again");
  // A press that leaves something else to do prints the new words.
  const two = onArchetypeStep(custom);
  two.click('[data-wicls]');
  assert.equal(barName(two), "Name your archetype");
  assert.equal(wzAll(two, ".wiznav-next.beat-words"), 1, "the new words didn't print");
  wzType(two, '[data-wi="name"]', "Changeling");
  assert.equal(wzAll(two, ".beat-words"), 0);
  assert.equal(wzAll(two, ".beat-pulse"), 0, "typing pulsed Continue");
  assert.deepEqual([press.errors, two.errors], [[], []]);
});

test("WZ2: on a phone, where the count is hidden, a press that only moves the count prints nothing", () => {
  const app = onArchetypeStep(D.archetypes.find(a => a.writeIn).id);
  app.window.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, addListener() {}, removeEventListener() {} });
  assert.match(barName(app), /^Name your archetype.*2 left to do$/);
  app.click("[data-wicls]");
  assert.equal(barName(app), "Name your archetype");
  assert.equal(wzAll(app, ".beat-words"), 0, "the same words printed again");
  assert.deepEqual(app.errors, []);
});

test("WZ2: the bar names the first thing in the page's order, not the list's", () => {
  const app = onStep("arcanist", "heroic", "archetype", ch => { ch.archetypeChoices.rolls = { focusStatBonus: 3 }; });
  const list = app.Engine.validate("archetype", app.window.eval("S.ch")).filter(i => i.todo).map(i => i.at);
  assert.ok(list.indexOf("spec") < list.indexOf("origin"), "the engine no longer lists the Aberrations first, so this test proves nothing");
  assert.equal(barName(app).split(".")[0].trim(), "Choose your Origin");
  assert.equal(app.$(".wiznav-next").dataset.nextAt, "origin");
});

test("WZ2: every to-do, for every archetype, specialization, classification and trait with a choice, has one place on its step", () => {
  const app = midDraft(0);
  wzStyleDue(app);
  // No archetype has a Stat Bonus roll today: this gives the Professional one, as new data could.
  app.window.SHADOWS_DATA.archetypes.find(a => a.id === "professional").campaignPowerScaling.byPowerLevel.heroic.statBonusRoll = "1d4";
  const blank = () => { const ch = Engine.newCharacter(); ch.creation.powerLevel = "heroic"; return ch; };
  let seen = 0;
  const pools = new Set();
  const check = (ch, stepId) => {
    const open = step => app.window.eval(`S.ch = Engine.migrate(${JSON.stringify(ch)}); S.step = ${wzAt(step)}; S.maxReached = 9; update();`);
    open(stepId);
    // A to-do that names another step (Review's) has its place there: an unspent pool is a to-do only at Review.
    for (const t of app.Engine.validate(stepId, app.window.eval("S.ch")).filter(i => i.todo)) {
      seen++;
      if (t.at.startsWith("pool|")) pools.add(t.at.slice(5));
      open(t.step || stepId);
      assert.equal(app.$$(`#main [data-todo="${t.at}"]`).length, 1, `${ch.identity.archetype || "no archetype"} ${t.step || stepId}: ${t.msg} (${t.at})`);
    }
    assert.deepEqual(app.errors, []);
  };
  const steps = ["power-level", "concept", "stats", "archetype", "skills", "character-points", "review"];
  for (const s of steps) check(blank(), s);
  const none = Engine.newCharacter();
  for (const s of ["power-level", "concept", "archetype"]) check(none, s);
  const rolled = blank(); rolled.creation.statMethod = "rolled";
  check(rolled, "stats");
  for (const a of D.archetypes.filter(x => !x.retired)) {
    const bare = blank(); bare.identity.archetype = a.id;
    check(bare, "archetype"); check(bare, "review");
    // With the bonus rolls entered the bonus pools exist, and Review asks for them to be spent.
    for (const o of ((a.specialization || {}).options || [{}])) {
      const ch = blank(); ch.identity.archetype = a.id; ch.archetypeChoices.rolls = { focusStatBonus: 3, statBonus: 3 };
      if (o.id) ch.archetypeChoices.specialization = [o.id];
      check(ch, "review");
    }
    for (const o of ((a.specialization || {}).options || [])) {
      const ch = blank(); ch.identity.archetype = a.id; ch.archetypeChoices.specialization = [o.id];
      check(ch, "archetype"); check(ch, "skills"); check(ch, "character-points");
    }
    for (const c of (Engine.writeInOptions(bare) || {}).classifications || []) {
      const ch = blank(); ch.identity.archetype = a.id; ch.archetypeChoices.writeIn.classification = c.id;
      check(ch, "archetype");
    }
  }
  for (const [list, kind, key] of [[D.advantages, "advantages"], [D.disadvantages, "disadvantages"]]) {
    for (const d of list.filter(x => x.picks)) {
      const ch = blank(); ch.identity.archetype = "arcanist"; ch[kind] = [{ id: d.id, rank: 1, notes: "" }];
      check(ch, "character-points");
    }
  }
  for (const s of D.skills.filter(x => x.picks)) {
    const ch = blank(); ch.skills = { [s.id]: { rank: 5, ipe: 0 } };
    check(ch, "skills");
  }
  assert.ok(seen > 30, `only ${seen} to-dos checked: the cases have stopped reaching them`);
  assert.deepEqual([...pools].sort(), ["basePowers", "cp", "focusBonus", "skills", "statBonus", "stats"], "a pool's place was never looked for");
});

test("WZ2: a tap on the name goes to the place and its control, and typing plays nothing on the way", () => {
  const app = onArchetypeStep(D.archetypes.find(a => a.writeIn).id);
  app.click(".wiznav-next");
  assert.equal(app.doc.activeElement, app.$('[data-wi="name"]'));
  const cps = onStep("arcanist", "heroic", "archetype", ch => { ch.archetypeChoices.rolls = { focusStatBonus: 3 }; });
  cps.click(".wiznav-next");
  assert.ok(cps.doc.activeElement.matches("[data-origin]"), `focus went to ${cps.doc.activeElement.outerHTML.slice(0, 80)}`);
  assert.deepEqual([app.errors, cps.errors], [[], []]);
});

test("WZ2: at Review a tap goes to the step the thing is on, and to its place", () => {
  const app = onStep("professional", "heroic", "review", ch => { ch.creation.rolls.credits = 7; for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base; });
  const next = app.$(".wiznav-next");
  assert.ok(next, "Review names nothing");
  assert.ok(next.dataset.nextStep, "a to-do from an earlier step carries no step");
  assert.equal(next.querySelector(".next-arrow").textContent, "←");
  const at = next.dataset.nextAt, step = next.dataset.nextStep;
  app.click(".wiznav-next");
  assert.equal(app.window.eval("S.step"), wzAt(step));
  assert.ok(app.$(`#main [data-todo="${at}"]`), "the place isn't on the step");
  assert.ok(app.$("#main").contains(app.doc.activeElement));
  assert.deepEqual(app.errors, []);
});

test("WZ2: a tap clears a Skills filter that hides the place", () => {
  const app = onStep("arcanist", "heroic", "skills", ch => { ch.skills = { "martial-arts": { rank: 1, ipe: 0 } }; });
  wzStyleDue(app);
  app.window.eval("S.skillFilter = 'zzz'; update();");
  assert.ok(app.$('#main [data-todo^="pick|skill|"]').closest("[hidden]"), "the filter didn't hide the picks");
  app.click(".wiznav-next");
  const el = app.$('#main [data-todo^="pick|skill|"]');
  assert.equal(el.closest("[hidden]"), null, "the filter still hides it");
  assert.equal(app.window.eval("S.skillFilter"), "");
  assert.ok(el.contains(app.doc.activeElement), "the keyboard isn't on its control");
  assert.deepEqual(app.errors, []);
});

test("WZ2: Review prints from Continue and Enter, and not from the step list or a change made on it", () => {
  const go = [
    ["Continue", app => app.$('#main [data-nav="1"]').click()],
    ["Enter", app => { const f = app.$("#main [data-val]"); f.focus(); q11Enter(app, f); }],
  ];
  const cp = () => midDraft(wzAt("character-points"));
  for (const [name, press] of go) {
    const app = cp(); press(app);
    const block = app.$("#main .review-block");
    assert.ok(block.classList.contains("beat-review"), `${name}: Review didn't print`);
    assert.equal(block.classList.contains("wiz-in"), false, `${name}: the block glided as well`);
    assert.ok([...app.$("#main").children].some(c => c.classList.contains("wiz-in")), `${name}: the rest of the page didn't glide`);
    const delays = [...block.querySelectorAll(".kv > .k")].map(e => e.style.animationDelay);
    assert.deepEqual(delays.slice(0, 3), ["0.42s", "0.49s", "0.56s"]);
    assert.equal(delays.length, 8);
    wzType(app, '[data-roll="credits"]', "7");
    assert.equal(wzAll(app, ".beat-review"), 0, `${name}: a change on Review printed it again`);
  }
  const app = midDraft(wzAt("history"));
  app.click(`#ledger .step-row[data-goto="${wzAt("review")}"]`);
  assert.equal(wzAll(app, ".beat-review"), 0, "the step list printed Review");
  assert.ok(app.$("#main .review-block").classList.contains("wiz-in"), "the block didn't glide from the list");
});

test("WZ2: under reduced motion nothing beats, every word is there, and the strip is in place at once", () => {
  const app = midDraft(wzAt("character-points"));
  const line = app.$("#ledger"); let x = 0;
  Object.defineProperty(line, "scrollLeft", { configurable: true, get: () => x, set: v => { x = Math.max(0, v); } });
  app.window.Element.prototype.getBoundingClientRect = function () {
    const left = this !== line && this.matches("#ledger .step-row") ? Number(this.dataset.goto) * 110 - x : 0;
    const width = this === line ? 375 : 110;
    return { left, right: left + width, width, top: 0, bottom: 44, height: 44, x: left, y: 0 };
  };
  wzCalm(app);
  app.click('#main [data-nav="1"]');
  wzStillBeats(app);
  assert.equal(x, wzAt("review") * 110 - (375 - 110) / 2, "the strip waited");
  assert.ok(app.$(".wiznav-next"), "the bar stopped naming the next thing");
  app.click('#main [data-nav="-1"]');
  wzStillBeats(app);
  assert.deepEqual(app.errors, []);
});

test("WZ2: what the beats remember is never saved", () => {
  const app = midDraft(wzAt("stats"));
  app.click('#main [data-nav="1"]');
  const raw = [...Array(app.window.localStorage.length)].map((_, i) => app.window.localStorage.getItem(app.window.localStorage.key(i))).join("");
  assert.doesNotMatch(raw, /wizMove|wizWas|wizDraw|"states"/);
});

test("WZ2: the Base Powers to-do's place is the list that takes them, not the heading above the Innate powers", () => {
  const app = midDraft(0);
  const ch = Engine.newCharacter(); ch.creation.powerLevel = "heroic"; ch.identity.archetype = "vampire";
  ch.archetypeChoices.specialization = [D.archetypes.find(a => a.id === "vampire").specialization.options[0].id];
  app.window.eval(`S.ch = Engine.migrate(${JSON.stringify(ch)}); S.step = ${wzAt("archetype")}; S.maxReached = 9; update();`);
  const mark = app.$('#main [data-todo="pool|basePowers"]');
  assert.ok(mark.nextElementSibling.querySelector('[data-step^="bp|"]'), "the first thing after the mark takes no Base Power");
});

test("WZ2: a tap after one of two picks goes to one not yet chosen, and after one natural rank not to the minus", () => {
  const prof = D.archetypes.find(a => a.id === "professional");
  const at = (spec, mutate) => onStep("professional", "heroic", "archetype", ch => { ch.archetypeChoices.specialization = [spec]; mutate(ch); });
  const spec = prof.specialization.options.map(o => o.id).find(id => { const fp = Engine.focusedPicks(at(id, () => {}).window.eval("S.ch")); return fp && fp.need === 2; });
  assert.ok(spec, "no subtype has two Focused Skills to pick");
  const first = Engine.focusedPicks(at(spec, () => {}).window.eval("S.ch")).options[0];
  const one = at(spec, ch => { ch.archetypeChoices.focusedSkillPicks = [first]; });
  assert.equal(one.$(".wiznav-next").dataset.nextAt, "focused");
  one.click(".wiznav-next");
  const got = one.doc.activeElement;
  assert.ok(got.matches("[data-fskill]") && got.dataset.fskill !== first, `focus went to ${got.outerHTML.slice(0, 120)}`);

  const nat = Engine.naturalAdvantagePool(prof).pool[0].advantageId;
  const ranked = at(spec, ch => {
    ch.archetypeChoices.focusedSkillPicks = Engine.focusedPicks(Engine.migrate(ch)).options.slice(0, 2);
    ch.archetypeChoices.naturalAdvantages = [{ id: nat, rank: 1, notes: "" }];
  });
  assert.equal(ranked.$(".wiznav-next").dataset.nextAt, "natural");
  assert.equal(ranked.$('#main [data-todo="natural"] ~ * button:not([disabled]):not([data-fold])').textContent.trim(), "−", "the case needs a minus first in the section");
  ranked.click(".wiznav-next");
  const el = ranked.doc.activeElement;
  assert.ok(el.matches(`[data-val^="natadv|"], [data-step^="natadv|"]`) && el.textContent.trim() !== "−", `focus went to ${el.outerHTML.slice(0, 120)}`);
  assert.deepEqual([one.errors, ranked.errors], [[], []]);
});

test("WZ2: from Review, a tap clears a filter that leaves a pool's list with nothing showing", () => {
  for (const [step, at, set] of [["skills", "pool|skills", "S.skillFilter = 'zzz'"], ["character-points", "pool|cp", "S.cpFilter = 'zzz'"], ["character-points", "pool|cp", "S.cpHeld = true"]]) {
    const app = onStep("professional", "heroic", "review");
    app.window.eval(`${set}; goToTodo(${JSON.stringify(at)}, ${JSON.stringify(step)});`);
    assert.equal(app.window.eval("S.step"), wzAt(step), set);
    const el = app.$(`#main [data-todo="${at}"]`);
    assert.equal(app.window.eval("S.skillFilter + S.cpFilter + !!S.cpHeld"), "false", `${set}: the filter is still on`);
    // Character Points' lists fold to "Show all" with nothing held, so it's that button the keyboard lands on.
    if (at === "pool|skills") assert.ok([...el.querySelectorAll(".alloc-row")].some(r => !r.hidden), `${set}: nothing is showing`);
    assert.ok(el.contains(app.doc.activeElement), `${set}: the keyboard is on ${app.doc.activeElement.outerHTML.slice(0, 80)}`);
    assert.deepEqual(app.errors, [], set);
  }
});

test("WZ2: a number typed in a stepper and committed by leaving the field plays nothing, though it frees Continue", async () => {
  // One point over the pool: each press redraws, so a beat survives only from the last, which here is the only one.
  const at = v => onStep("professional", "heroic", "stats", ch => { for (const id of Object.keys(ch.stats)) ch.stats[id].base = D.statRules.base; ch.stats.BOD.base = v; });
  let most = 60;
  while (most > D.statRules.base && at(most).$('#main [data-nav="1"]').disabled) most--;
  const app = at(most + 1);
  const held = () => app.$('#main [data-nav="1"]').disabled;
  assert.ok(held(), "nothing is overspent");
  const f = app.$("#main [data-val$='BOD']");
  wzType(app, `#main [data-val="${f.dataset.val}"]`, String(most));
  f.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  f.blur();   // the field is left before the commit, which waits a tick
  await later(app);
  assert.ok(!held(), "the typed number didn't commit");
  wzStillBeats(app);
  assert.deepEqual(app.errors, []);
});

test("WZ2: from Review, a tap to a folded list with no filter on still glides there", () => {
  const app = onStep("professional", "heroic", "review");
  app.window.eval(`goToTodo("pool|cp", "character-points");`);
  const el = app.$('#main [data-todo="pool|cp"]');
  assert.ok([...el.querySelectorAll(".pick")].every(r => r.hidden), "the case needs a folded list");
  assert.ok(wzGlide(app).length, "a redraw ended the glide");
  assert.equal(wzAll(app, ".beat-slide"), 1, "the marker didn't slide");
  assert.deepEqual(app.errors, []);
});

// ── WZ3: picks and points (Decisions 383 and 384) ─────────────────────────
// Every stat at 4 on a Heroic Professional, on `step`.
const wz3At = (step = "stats", mutate = () => {}) => onStep("professional", "heroic", step, ch => {
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 4;
  mutate(ch);
});
const wz3Plus = (app, key, d = 1) => app.click(`#main [data-step="${key}|${d}"]`);
const wz3Said = app => app.$$("#main .wz-print").map(p => p.textContent);
const wz3Ch = app => app.window.eval("S.ch");
const wz3Floats = app => app.$$(".beat-float");
const wz3Beats = app => app.$$(".beat-take, .beat-tick, .beat-lit, .wz-print, .beat-float, .wz-wait").length;

test("WZ3: a row prints what else a point bought, and Vitals lights the same numbers", () => {
  const app = wz3At();
  wz3Plus(app, "stat|BOD");
  assert.deepEqual(wz3Said(app), ["+5 HP"]);
  assert.deepEqual(app.$$("#vitals .beat-lit").map(v => v.dataset.vit), ["BOD", "Health"]);
  wz3Plus(app, "stat|BOD");
  wz3Plus(app, "stat|BOD");
  assert.deepEqual(wz3Said(app), ["+1 TOL · +1 WILL · +5 HP"]);
  wz3Plus(app, "stat|BOD", -1);
  assert.deepEqual(wz3Said(app), ["−1 TOL · −1 WILL · −5 HP"]);
  assert.equal(wz3Ch(app).stats.BOD.base, 6);
  const int = wz3At(); wz3Plus(int, "stat|INT");
  assert.deepEqual(wz3Said(int), ["+1 Skill Point"]);
  const tech = wz3At(); wz3Plus(tech, "stat|TECH");
  assert.deepEqual(wz3Said(tech), [], "nothing else changed, so nothing prints");
  assert.ok(tech.$('#main [data-val="stat|TECH"].beat-tick'), "the number still ticks");
  assert.deepEqual([app.errors, int.errors, tech.errors], [[], [], []]);
});

test("WZ3: the words are Vitals' own: Hard to Kill, Berserker, and a trait no code knows", () => {
  const tough = wz3At("character-points", ch => { ch.stats.BOD.base = 7; });
  assert.equal(tough.Engine.health(wz3Ch(tough)).levels, 7, "the case needs 7 Health Levels");
  wz3Plus(tough, "adv|hard-to-kill");
  assert.deepEqual(wz3Said(tough), ["+7 HP"]);
  const mad = wz3At("character-points");
  wz3Plus(mad, "disadv|berserker");
  assert.deepEqual(wz3Said(mad), ["−15% SAN"]);
  // No list in code: give a trait an HP effect it doesn't have, and its row prints it.
  const made = wz3At("character-points");
  made.window.SHADOWS_DATA.disadvantages.find(d => d.id === "berserker").grants = [{ type: "hpPerLevel", perRank: 1 }];
  wz3Plus(made, "disadv|berserker");
  const levels = made.Engine.health(wz3Ch(made)).levels;
  assert.deepEqual(wz3Said(made), [`+${levels} HP`]);
  assert.deepEqual([tough.errors, mad.errors, made.errors], [[], [], []]);
});

test("WZ3: a focus bonus point and a CP Boost leave out the stat they raise, as a stat's own row does", () => {
  const cases = [
    ["focus|", wz3At("archetype", ch => { ch.identity.archetype = "arcanist"; ch.archetypeChoices.rolls = { focusStatBonus: 3 }; })],
    ["boost|stat|", wz3At("character-points")],
  ];
  for (const [start, app] of cases) {
    const keys = app.$$(`#main [data-step^="${start}"][data-step$="|1"]:not([disabled])`).map(b => b.dataset.step.slice(0, -2));
    assert.ok(keys.length > 0, `no ${start} row to press`);
    for (const key of keys) {
      const stat = key.slice(start.length), before = app.Engine.statValue(wz3Ch(app), stat);
      wz3Plus(app, key);
      assert.ok(app.Engine.statValue(wz3Ch(app), stat) > before, `${key} raised nothing`);
      for (const t of wz3Said(app)) assert.ok(!t.split(/[ ·]+/).includes(stat), `${key} printed its own stat: ${t}`);
      wz3Plus(app, key, -1);
    }
    assert.deepEqual(app.errors, []);
  }
});

test("WZ3: each pool's number is right in the HTML at once, everywhere it's drawn, and floats only when spent", () => {
  const app = wz3At();
  wz3Plus(app, "stat|INT");
  const ch = wz3Ch(app), left = app.Engine.statPool(ch).total - app.Engine.statSpent(ch);
  const all = sel => app.$$(sel).map(e => e.textContent);
  const stats = all('[data-count="wz:stats"]');
  assert.equal(stats.length, 3, "the step's line, the phone's line and Vitals");
  assert.deepEqual([...new Set(stats)], [String(left)]);
  const skills = app.Engine.skillPool(ch).total - app.Engine.skillSpent(ch);
  assert.deepEqual([...new Set(all('[data-count="wz:skills"]'))], [String(skills)]);
  // One float, off the first place there is: the step's line. Skills' size alone moved, so it floats nothing.
  assert.equal(wz3Floats(app).length, 1);
  assert.ok(wz3Floats(app)[0].closest("#main .roll-entry"), "not off the step's line");
  assert.equal(wz3Floats(app)[0].textContent, "−1");
  assert.deepEqual(app.errors, []);
});

test("WZ3: an overspent pool reads with a true minus, on the step, the jump bar, the phone's line and Vitals", () => {
  const app = wz3At("character-points", ch => { ch.advantages = [{ id: "hard-to-kill", rank: 4, notes: "" }]; ch.trackers.luck.bonus = 8; });
  const left = app.Engine.cp(wz3Ch(app)).left;
  assert.ok(left < -1, `the case needs an overspent pool, has ${left}`);
  for (const press of [() => {}, () => wz3Plus(app, "luck|x", -1)]) {
    press();
    const n = app.Engine.cp(wz3Ch(app)).left;
    assert.ok(n < 0);
    const got = app.$$('[data-count="wz:cp"]').map(e => e.textContent);
    assert.equal(got.length, 4);
    assert.deepEqual([...new Set(got)], ["−" + -n]);
  }
  assert.deepEqual(app.errors, []);
});

test("WZ3: a chip and a strip's rank play once, with the whole amount", () => {
  for (const [name, go] of [["a chip", app => app.click('#main [data-qset="skill|handguns|4"]')],
    ["a strip", app => { app.click('#main [data-ranks="skill|handguns"]'); app.click('#main [data-rankset="skill|handguns|4"]'); }]]) {
    const app = wz3At("skills");
    const pool = () => app.Engine.skillPool(wz3Ch(app)).total - app.Engine.skillSpent(wz3Ch(app));
    const before = pool();
    go(app);
    assert.equal(wz3Ch(app).skills.handguns.rank, 4, name);
    const nums = app.$$('[data-count="wz:skills"]');
    assert.ok(nums.length >= 3);
    assert.deepEqual([...new Set(nums.map(e => e.getAttribute("data-from")))], [String(before)], `${name}: the count didn't start from the first number`);
    assert.deepEqual([...new Set(nums.map(e => e.textContent))], [String(pool())]);
    assert.ok(app.$('#main [data-val="skill|handguns"].beat-tick'), `${name}: the row didn't tick`);
    assert.deepEqual(app.errors, []);
  }
});

test("WZ3: Set all to 4 ticks each stat it raised, floats once and prints nothing; Raise to meet the minimums lights Vitals", () => {
  const low = wz3At("stats", ch => { ch.stats.BOD.base = 1; ch.stats.REF.base = 1; });
  low.click("#main [data-stat-floor]");
  assert.deepEqual(low.$$("#main .val.beat-tick").map(e => e.dataset.val).sort(), ["stat|BOD", "stat|REF"]);
  assert.equal(wz3Floats(low).length, 1);
  assert.deepEqual(wz3Said(low), []);
  assert.ok(low.$('#vitals .beat-lit[data-vit="Health"]'));
  const prof = D.archetypes.find(a => a.id === "professional").specialization.options.find(o => o.requires && o.requires.stats);
  const need = wz3At("archetype", ch => { ch.archetypeChoices.specialization = [prof.id]; });
  need.click("#main [data-raise-reqs]");
  assert.equal(wz3Floats(need).length, 1);
  assert.ok(need.$$("#vitals .beat-lit").length > 0);
  assert.deepEqual([low.errors, need.errors], [[], []]);
});

test("WZ3: a new pick flashes; a second rank, a redraw, letting go, Resume, a step change and the first draw don't", () => {
  const app = wz3At("character-points");
  assert.equal(wz3Beats(app), 0, "Resume played");
  wz3Plus(app, "adv|hard-to-kill");
  assert.deepEqual(app.$$("#main .beat-take h2").map(h => h.textContent), ["Hard to Kill"]);
  wz3Plus(app, "adv|hard-to-kill");
  assert.equal(app.$$("#main .beat-take").length, 0, "a second rank flashed");
  app.window.eval("update()");
  assert.equal(wz3Beats(app), 0, "a redraw played");
  wz3Plus(app, "adv|hard-to-kill", -1); wz3Plus(app, "adv|hard-to-kill", -1);
  assert.equal(app.$$("#main .beat-take").length, 0, "letting go flashed");
  app.click('#main [data-nav="-1"]');
  assert.equal(wz3Beats(app), 0, "a step change played");
  const pl = wz3At("power-level", ch => { ch.creation.powerLevel = null; });
  pl.click('#main [data-pl="heroic"]');
  assert.equal(pl.$$("#main .card.beat-take").length, 1, "the Power Level didn't flash");
  assert.equal(wz3Floats(pl).length, 0, "the first Power Level floated");
  assert.equal(pl.$('[data-count="wz:cp"]').getAttribute("data-from"), "0", "the first Power Level counts up from 0");
  assert.deepEqual([app.errors, pl.errors], [[], []]);
});

test("WZ3: on Skills nothing floats, flashes or prints", () => {
  const app = wz3At("skills");
  wz3Plus(app, "skill|handguns"); wz3Plus(app, "skill|handguns");
  assert.equal(app.$$(".beat-float, .beat-take, .wz-print, .beat-lit").length, 0);
  assert.ok(app.$('#main [data-val="skill|handguns"].beat-tick'));
  assert.ok(app.$('[data-count="wz:skills"]').hasAttribute("data-from"), "the pool didn't count");
  assert.deepEqual(app.errors, []);
});

test("WZ3: a typed number plays nothing by Enter, by leaving the field or by another button, whose own press plays its part", async () => {
  const quiet = (app, why) => { assert.equal(wz3Beats(app), 0, `${why} played`); assert.equal(app.$$("[data-from]").length, 0, `${why} counted`); };
  const statLeft = app => app.Engine.statPool(wz3Ch(app)).total - app.Engine.statSpent(wz3Ch(app));
  let app = wz3At(), f = typed(app, "stat|BOD"); f.focus(); f.value = "7"; q11Enter(app, f);
  assert.equal(wz3Ch(app).stats.BOD.base, 7);
  quiet(app, "Enter");
  app = wz3At(); f = typed(app, "stat|BOD"); f.focus(); f.value = "7"; f.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  f.blur(); await later(app);
  assert.equal(wz3Ch(app).stats.BOD.base, 7);
  quiet(app, "leaving the field");
  app = wz3At(); f = typed(app, "stat|BOD"); f.focus(); f.value = "6";
  app.click('#main [data-step="stat|BOD|1"]');
  assert.equal(wz3Ch(app).stats.BOD.base, 7);
  assert.deepEqual(wz3Said(app), ["+1 TOL · +1 WILL · +5 HP"], "the press played only its own part, 6 to 7");
  assert.equal(app.$('[data-count="wz:stats"]').getAttribute("data-from"), String(statLeft(app) + 2), "the pool counts from what was typed, 6, to 7 at 2 points");
  app = wz3At("skills"); f = typed(app, "skill|handguns"); f.focus(); f.value = "2";
  app.click('#main [data-qset="skill|handguns|4"]');
  assert.equal(wz3Ch(app).skills.handguns.rank, 4);
  const after = app.Engine.skillPool(wz3Ch(app)).total - app.Engine.skillSpent(wz3Ch(app));
  assert.equal(app.$('[data-count="wz:skills"]').getAttribute("data-from"), String(after + 2), "the chip counts from what was typed");
  assert.deepEqual(app.errors, []);
});

test("WZ3: a roll and an arrow key play nothing", () => {
  const roll = wz3At("review");
  wzType(roll, '[data-roll="credits"]', "7");
  assert.equal(wz3Beats(roll), 0, "a roll played");
  const app = wz3At(), f = typed(app, "stat|BOD"); f.focus();
  f.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
  assert.equal(wz3Ch(app).stats.BOD.base, 5);
  assert.equal(wz3Beats(app), 0, "an arrow key played");
  assert.deepEqual([roll.errors, app.errors], [[], []]);
});

// jsdom has no layout: a control's top is whatever `top` says it is now.
const wz3Lay = (app, top) => {
  const calls = [];
  app.window.scrollBy = (x, y) => calls.push(y);
  app.window.Element.prototype.getBoundingClientRect = function () {
    const t = top(this); return { top: t, bottom: t + 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: t };
  };
  return calls;
};

test("WZ3: what you tap stays put, with reduced motion too; a press that redraws nothing can't move the page later", () => {
  for (const reduced of [false, true]) {
    const app = wz3At();
    if (reduced) wzCalm(app);
    let moved = false;
    const calls = wz3Lay(app, el => el.matches('[data-step="stat|BOD|1"]') && moved ? 118 : 100);
    const plus = app.$('#main [data-step="stat|BOD|1"]');
    app.doc.addEventListener("click", () => { moved = true; }, true);
    plus.click();
    assert.deepEqual(calls, [18], `the + didn't stay put (reduced ${reduced})`);
    assert.equal(wz3Beats(app) > 0, !reduced);
    assert.deepEqual(app.errors, []);
  }
  // A click that redraws nothing is dropped when it ends: a later redraw moves nothing.
  {
    const app = wz3At("character-points");
    let moved = false;
    const calls = wz3Lay(app, el => el.matches("[data-heldonly]") && moved ? 140 : 100);
    app.click("#main [data-heldonly]");
    moved = true;
    app.window.eval("update()");
    assert.deepEqual(calls, [], "an old tap moved the page");
    assert.deepEqual(app.errors, []);
  }
});

test("WZ3: a tapped checkbox stays put, by the box or by its label, and its note ends with its change", () => {
  for (const by of ["box", "label"]) {
    const app = wz3At("power-level");
    let moved = false;
    const calls = wz3Lay(app, el => el.matches("[data-stat-rolled]") && moved ? 163 : 100);
    const box = () => app.$("#main [data-stat-rolled]");
    app.doc.addEventListener("change", () => { moved = true; }, true);
    (by === "box" ? box() : box().closest("label")).click();
    assert.equal(wz3Ch(app).creation.statMethod, "rolled", `the ${by} didn't tick it`);
    assert.deepEqual(calls, [63], `the box didn't stay put (by its ${by})`);
    app.window.eval("update()");
    assert.deepEqual(calls, [63], "an old tap moved the page");
    assert.deepEqual(app.errors, []);
  }
});

// Chromium fires a typed box's change inside the +'s click, as the redraw takes the box away. jsdom doesn't, so it's sent.
test("WZ3: another field's change during a press doesn't drop the note", () => {
  const app = wz3At();
  let moved = false;
  const calls = wz3Lay(app, el => el.matches('[data-step="stat|BOD|1"]') && moved ? 118 : 100);
  const plus = app.$('#main [data-step="stat|BOD|1"]');
  app.doc.addEventListener("click", () => {
    moved = true;
    typed(app, "stat|INT").dispatchEvent(new app.window.Event("change", { bubbles: true }));
  }, true);
  plus.click();
  assert.deepEqual(calls, [18], "the + didn't stay put");
  assert.deepEqual(app.errors, []);
});

test("WZ3: a tap that folds its list holds the tapped card", () => {
  const app = wz3At("archetype", ch => { ch.identity.archetype = "arcanist"; ch.archetypeChoices.specialization = []; });
  const need = app.Engine.specializationNeed(wz3Ch(app));
  const ids = D.archetypes.find(a => a.id === "arcanist").specialization.options.map(o => o.id);
  for (const id of ids.slice(-need, -1)) app.click(`#main [data-spec="${id}"]`);
  const last = ids.at(-1);
  let moved = false;
  const calls = wz3Lay(app, el => el.matches(`[data-spec="${last}"]`) && moved ? -400 : 300);
  const b = app.$(`#main [data-spec="${last}"]`);
  app.doc.addEventListener("click", () => { moved = true; }, true);
  b.click();
  assert.ok(app.$("#main .pick.folded"), "the list didn't fold");
  assert.deepEqual(calls, [-700]);
  assert.deepEqual(app.errors, []);
});

// A watcher that says nothing until it's told to.
const wz3Watcher = app => {
  const made = [];
  app.window.IntersectionObserver = class { constructor(cb, o) { this.cb = cb; this.o = o; this.seen = []; this.on = true; made.push(this); }
    observe(el) { this.seen.push(el); } unobserve(el) { this.seen = this.seen.filter(x => x !== el); } disconnect() { this.on = false; }
    reach(els) { this.cb(els.map(target => ({ target, isIntersecting: true })), this); } };
  return made;
};

test("WZ3: an Archetype's headings print and its cards rise as they're reached, once; a redraw ends the rest", () => {
  const app = wz3At("archetype", ch => { ch.identity.archetype = null; });
  const made = wz3Watcher(app);
  app.click('#main [data-arch="arcanist"]');
  assert.equal(made.length, 1);
  const w = made[0], waiting = () => app.$$("#main .wz-wait");
  assert.ok(waiting().length > 4, "nothing waits");
  assert.equal(app.$('#main [data-todo="archetype"] .wz-wait'), null, "the Archetype cards themselves waited");
  const head = app.$("#main .sect"), pick = app.$("#main .pick");
  w.reach([head, pick]);
  assert.ok(head.classList.contains("wz-head") && !head.classList.contains("wz-wait"));
  assert.ok(pick.classList.contains("wz-rise"));
  assert.equal(pick.style.animationDelay, "60ms");
  app.click(`#main [data-spec="${D.archetypes.find(a => a.id === "arcanist").specialization.options[0].id}"]`);
  assert.equal(w.on, false, "the watcher outlived its page");
  assert.equal(made.length, 1, "the same Archetype played again");
  assert.equal(waiting().length, 0);
  const calm = wz3At("archetype", ch => { ch.identity.archetype = null; });
  wzCalm(calm); const none = wz3Watcher(calm);
  calm.click('#main [data-arch="arcanist"]');
  assert.equal(none.length + calm.$$(".wz-wait").length, 0);
  assert.deepEqual([app.errors, calm.errors], [[], []]);
});

test("WZ3: under reduced motion no beat's class, float or print is set, and every number is right", () => {
  const app = wz3At("character-points");
  wzCalm(app);
  wz3Plus(app, "disadv|berserker");
  assert.equal(wz3Beats(app), 0);
  assert.equal(app.$$("[data-from]").length, 0);
  assert.equal(app.$('[data-count="wz:cp"]').textContent, String(app.Engine.cp(wz3Ch(app)).left));
  assert.deepEqual(app.errors, []);
});

test("WZ3: none of what the beats remember is saved, and reading Vitals never throws on a hostile draft", () => {
  const app = wz3At();
  wz3Plus(app, "stat|BOD");
  const saved = JSON.stringify(draft(app));
  for (const k of ["wizKey", "wizTap", "\"vit\"", "\"taken\"", "wz:"]) assert.ok(!saved.includes(k), `${k} was saved`);
  const bad = [null, {}, { creation: { powerLevel: "heroic" } }, { creation: { powerLevel: "nope" }, stats: "x" },
    app.Engine.migrate({ creation: { powerLevel: "heroic" }, stats: { BOD: { base: "1e999" } }, advantages: [{ id: 5 }], skills: 7 })];
  const reads = app.window.eval("vitalReads");
  for (const ch of bad) assert.doesNotThrow(() => reads(ch));
  assert.equal(reads(app.Engine.newCharacter()), null, "nothing before a Power Level");
});
