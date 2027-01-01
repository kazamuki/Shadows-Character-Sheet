/**
 * End-to-end smoke test in jsdom, run against the built single-file artifact.
 *
 * This is the regression net for the split: if a source file is dropped from
 * index.html, loaded in the wrong order, or breaks under a real script-blocking
 * load, the app will not boot and these fail immediately.
 *
 * This file: the sheet in play: Conditions, hits, loadout and recovery, undo, the cascade, the picker, keyboard and accessibility, the roll box, held spells, SFR, numbers in play, and the weapon rows' first passes. Its other half is smoke-sheet-play-loadout.
 * The smoke tests are split by area so node --test runs the files in
 * parallel; the helpers more than one file uses are in smokekit.mjs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot, stored } from "./harness.mjs";
import { Engine, D, lockedCharacter, openSheet, activeChar, pickFromCatalog, arcanistOnCP, search, clickIn, draft, draftOn, wizCss, writtenInCharacter, focused, type, setHit, press, tick, streetVampire, l2Character, l2Typed, rowOf, cellsOf, castFixture, ownSpell, setCast, boundFixture } from "./smokekit.mjs";

// ── Adversarial review of PR #7 — the UI half ─────────────────────────

test("Resume draft migrates the draft, like every other load path (review #3)", () => {
  // Open sheet and file import both call Engine.migrate. Resume did not, so a
  // draft saved under schema 0.4 came back with its specialization still in
  // archetypeChoices.aberrations — a field no reader looks at any more. The
  // player's choice vanished with no warning.
  const steps = D.creationFlow.steps.map(s => s.id);
  const legacy = Engine.newCharacter();
  legacy.identity.name = "Probe";
  legacy.identity.archetype = "arcanist";
  legacy.creation.powerLevel = D.powerLevels[0].id;
  legacy.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(legacy.stats)) legacy.stats[id].base = 5;
  // Put it back into the pre-0.5 shape the old app would have written.
  delete legacy.archetypeChoices.specialization;
  legacy.archetypeChoices.aberrations = ["arcane-fortitude"];
  legacy.meta.schemaVersion = "0.4";

  const app = boot({ storage: { "shadows.draft.v1": { ch: legacy, step: steps.indexOf("archetype"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.deepEqual(app.errors, []);

  const resumed = stored(app, { locked: false });
  assert.deepEqual([...resumed.archetypeChoices.specialization], ["arcane-fortitude"],
    "the resumed draft lost its specialization");
  assert.equal(resumed.meta.schemaVersion, "0.51");
  // And the choice is visibly selected, not merely stored.
  assert.equal(app.$$('[data-spec].toggle').filter(b => /Chosen|Selected/.test(b.textContent)).length, 1);
});

test("changing archetype clears the natural-advantage mirror (review #4)", () => {
  // The PR fixed this for a SUBTYPE change and left the two ARCHETYPE change
  // handlers alone — so a full swap still stranded the old archetype's free
  // advantages in ch.advantages forever. Both handlers already warn that they
  // clear natural advantages; now they do.
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "professional";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  ch.archetypeChoices.specialization = ["cleaner"];
  ch.archetypeChoices.naturalAdvantages = [{ id: "iron-will", rank: 1 }];
  ch.advantages = [{ id: "iron-will", rank: 1, notes: "", source: "natural" },
                   { id: "ambidextrous", rank: 1, notes: "" },
                   { id: "lucky", rank: 1, notes: "" }];

  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("archetype"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));

  // Arcanist can purchase advantages, so the bought one survives...
  app.click('[data-arch="arcanist"]');
  assert.deepEqual(app.errors, []);
  let now = stored(app, { locked: false });
  assert.equal(now.advantages.some(a => a.notes === "natural"), false,
    "the Professional's free advantages survived the archetype change");
  assert.equal(now.advantages.some(a => a.id === "ambidextrous"), true,
    "a legitimately purchased advantage was thrown away");
  assert.deepEqual([...now.archetypeChoices.naturalAdvantages], []);

  // ...and a Supernatural keeps only the Universal ones (Decision 152).
  app.click('[data-arch="werewolf"]');
  now = stored(app, { locked: false });
  assert.equal(now.advantages.map(a => a.id).join(), "lucky",
    "a Werewolf kept an Advantage it cannot buy, or lost a Universal one it can");
});

test("a Werewolf's Character Points step opens the Universal Advantages and no others (Decision 152)", () => {
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "werewolf";
  ch.creation.powerLevel = D.powerLevels[0].id;
  // A held Mortal-only Advantage, as an edited file might carry: it can still be taken off.
  ch.advantages = [{ id: "ambidextrous", rank: 1, notes: "" }];
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("character-points"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const up = id => app.$(`[data-step="adv|${id}|1"]`), down = id => app.$(`[data-step="adv|${id}|-1"]`);
  assert.ok(up("lucky") && !up("lucky").disabled, "a Universal Advantage can't be bought");
  assert.equal(up("animal-ken"), null, "a Mortal-only Advantage offers a + to a Werewolf");
  assert.equal(app.$$("#main .pick h2").some(h => h.textContent === "Animal Ken"), false, "a Mortal-only Advantage is still listed (P4, W96)");
  assert.match(app.$("#main").textContent, /only Universal Advantages are open/);
  const names = app.$$("#main .pick h2").map(h => h.textContent);
  assert.ok(names.indexOf("Time Sense") < names.indexOf("Ambidextrous"),
    "the Universal Advantages aren't listed before the Mortal-only ones");
  assert.ok(down("ambidextrous") && !down("ambidextrous").disabled, "a held Mortal-only Advantage can't be removed");
  assert.ok(up("ambidextrous").disabled, "a held Mortal-only Advantage can be raised");
  assert.deepEqual(app.errors, []);
});

test("a free-only pick-bearing advantage is fillable on the step that demands it (review #2)", () => {
  // The error is raised on the Character Points step, so the control has to be
  // there too — a player cannot clear an error whose control lives elsewhere.
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "professional";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  ch.archetypeChoices.specialization = ["cleaner"];
  ch.archetypeChoices.naturalAdvantages = [{ id: "favored-skill", rank: 2 }];
  ch.advantages = [{ id: "favored-skill", rank: 2, notes: "", source: "natural" }];

  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("character-points"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.deepEqual(app.errors, []);

  const slots = app.$$('select[data-sel^="advantage|favored-skill|skill|"]');
  assert.equal(slots.length, 2,
    `a free-only trait demanded picks with ${slots.length} controls to fill them`);

  // And the allocator on the Archetype step offers them too, where the ranks
  // are actually spent.
  const arch = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("archetype"), maxReached: steps.length - 1 } } });
  arch.$$("#main button").find(b => /Resume draft/.test(b.textContent))
      .dispatchEvent(new arch.window.MouseEvent("click", { bubbles: true }));
  assert.ok(arch.$$('select[data-sel^="advantage|favored-skill|skill|"]').length >= 2,
    "the Natural Advantages allocator does not offer the picks it grants");
  assert.deepEqual(arch.errors, []);
});

test("raising a free advantage's rank does not wipe the picks already made", () => {
  // The natural-advantage mirror is rebuilt from the ledger on every rank
  // change. Since the free row is where a free-only trait stores its choices,
  // rebuilding it naively threw them away one keystroke after they were made.
  const steps = D.creationFlow.steps.map(s => s.id);
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = "professional";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  ch.archetypeChoices.specialization = ["cleaner"];
  ch.archetypeChoices.naturalAdvantages = [{ id: "favored-skill", rank: 1 }];
  ch.advantages = [{ id: "favored-skill", rank: 1, notes: "", source: "natural" }];

  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("archetype"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
     .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));

  const slot = app.$('select[data-sel="advantage|favored-skill|skill|0"]');
  assert.ok(slot, "the free advantage offers no pick control");
  slot.value = "handguns";
  slot.dispatchEvent(new app.window.Event("change", { bubbles: true }));

  // Now bump the free rank — the choice above must survive.
  app.click('[data-step="natadv|favored-skill|1"]');
  assert.deepEqual(app.errors, []);
  const after = stored(app, { locked: false });
  const row = after.advantages.find(a => a.id === "favored-skill");
  assert.equal(row.rank, 2, "the rank did not go up");
  assert.equal((row.selections || {}).skill && row.selections.skill[0], "handguns",
    "raising the rank wiped the skill already chosen");
});

// ── Conditions (Decision 95) ──────────────────────────────────────────

// W14: one click on a palette chip; a body-part Condition then asks where.

// Decision 386: the list is a popout. A refused add leaves it open, so it's opened only when it isn't.
function openConditions(app) {
  if (!app.$("#vpop:not([hidden]) [data-condq]")) app.click('#main [data-vpop="condadd"]');
}
function addCondition(app, id, location) {
  openConditions(app);
  app.click(`[data-condquick="${id}"]`);
  if (location) { app.$("[data-condadd-loc]").value = location; app.click("[data-condadd]"); }
}

const activeConditions = app => stored(app, { locked: true }).trackers.conditions;

test("a Condition added on Main raises Pain, reads in full on its chip, and undoes (Decision 283)", () => {
  const app = openSheet(lockedCharacter(), "main");
  addCondition(app, "agonized");
  assert.deepEqual(app.errors, []);
  assert.equal(activeConditions(app).length, 1);
  assert.match(app.$("#main").textContent, /Pain Level 1/, "Agonized did not raise the Pain Level");
  assert.ok(app.$(".cond-chip"), "no Condition chip on Main");
  assert.match(app.$(".cond-chip").textContent, /Agonized/);
  app.click('[data-condinfo="0"]');
  assert.match(app.$("#main").textContent, /Medical \(Difficulty 15\)/, "recovery text is missing on the opened chip");

  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Condition: Agonized/, "the add is missing from the Activity Log");
  app.click("button[data-undolast]");
  assert.equal(activeConditions(app).length, 0, "undo did not clear the Condition");
  assert.deepEqual(app.errors, []);
});

test("a body-part Condition shows the picker, and the same part twice is refused", () => {
  const app = openSheet(lockedCharacter(), "main");
  openConditions(app);
  assert.equal(app.$("[data-condadd-loc]"), null, "the body-part picker shows before it's needed");
  app.click('[data-condquick="injured"]');
  assert.ok(app.$("[data-condadd-loc]"), "Injured did not ask for a body part");
  assert.equal(activeConditions(app).length, 0, "a body-part Condition went on before saying where");
  app.click("[data-condpickcancel]");

  addCondition(app, "injured", "left-arm");
  addCondition(app, "injured", "left-arm");
  assert.equal(activeConditions(app).length, 1);
  // C5: the refusal says why in the toast, not in a blocking alert().
  const toast = app.$("#undotoast");
  assert.ok(toast && !toast.hidden, "the duplicate was not refused out loud");
  assert.match(toast.textContent, /already/i, "the toast doesn't say why");
  assert.equal(toast.querySelector("[data-toastundo]"), null, "a refusal offered an Undo");
  addCondition(app, "injured", "right-leg");
  assert.equal(activeConditions(app).length, 2);
  assert.match(app.$("#main").textContent, /Injured \(Right Leg\)/);
  // Two Injured on different parts is allowed (Decision 98), and nothing
  // calls it unsettled any more.
  assert.doesNotMatch(app.$("#main").textContent, new RegExp(D.appCopy.unsettledLabel));
  assert.deepEqual(app.errors, []);
});

test("Helpless shows a banner, and Death Marks count up to the CRB's three", () => {
  const ch = lockedCharacter();
  ch.trackers.conditions = [{ id: "dying", marks: 0 }];
  const app = openSheet(ch, "main");
  assert.match(app.$(".cond-alert").textContent, /2 or better/);
  app.click('[data-condmarks="0|3"]');
  assert.equal(activeConditions(app)[0].marks, 3);
  assert.match(app.$("#main").textContent, /Three Death Marks/);
  // DD1: a press brings the death prompt, and Look around puts it away.
  app.click("#main");
  app.click('#modal [data-dd="look"]');
  app.click('[data-condrm="0"]');
  assert.equal(activeConditions(app).length, 0);
  assert.equal(app.$(".cond-alert"), null, "the banner outlived the Condition");
  assert.deepEqual(app.errors, []);
});

test("a flat Condition penalty reaches the skill totals the sheet shows", () => {
  const ch = lockedCharacter();
  const before = Engine.skillLine(ch, "handguns").checkBonus;
  ch.trackers.conditions = [{ id: "disoriented" }];
  const app = openSheet(ch, "main");
  assert.match(app.$("#main").textContent, new RegExp(`1d10 \\+ ${before - 1}`));
  assert.doesNotMatch(app.$("#main").textContent, /-1 conditions/, "a row repeats the Condition (Decision 285)");
  assert.match(app.$("#main").textContent, /Conditions take −1; totals include it/);
  assert.deepEqual(app.errors, []);
});

test("the print sheet carries a Conditions box, blank and filled, and ticks nothing", () => {
  const ch = lockedCharacter();
  ch.trackers.conditions = [{ id: "injured", location: "left-arm" }, { id: "dying", marks: 2 }];
  const app = openSheet(ch, "main");
  const html = app.window.renderPrintView(null);
  assert.match(html, /Conditions/);
  assert.match(html, /Death Marks/);
  for (const c of D.conditions) assert.ok(html.includes(c.name), `blank print is missing ${c.name}`);
  assert.doesNotMatch(html, /p-box on/, "a blank sheet ticked something");
  const filled = app.window.renderPrintView(ch);
  // Decision 416: what's active passes, so a filled print ticks nothing and names no body part.
  assert.doesNotMatch(filled, /p-box on/);
  assert.doesNotMatch(filled, /Left Arm/);
  assert.match(filled, /Death Marks/);
});

// ── Take a hit (Decision 99) ──────────────────────────────────────────

test("Take a hit: a worn vest answers, the hit lands as one undoable action", () => {
  const ch = lockedCharacter();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  const app = openSheet(ch, "trackers");
  app.click("[data-hitopen]");
  assert.ok(app.$("[data-hitpanel]"), "the panel didn't open");
  assert.match(app.$("[data-hitpanel]").textContent, /Kevlar Vest · PROT 1d6 · RES \+2/);
  assert.ok(app.$("[data-hitapply]").disabled, "Apply is live before there's a hit to apply");
  setHit(app, "damage", "9");
  setHit(app, "protRoll", "3");
  assert.match(app.$(".hitresult").textContent, /PROT 3 \+ RES 2 stops 5\. *4 gets through/);
  app.click("[data-hitapply]");
  assert.equal(app.$("[data-hitpanel]"), null, "the panel stayed open after Apply");
  assert.equal(activeChar(app).trackers.damage, 4);
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Hit: 9 Ballistic → 4 through/);
  app.click("button[data-undolast]");
  assert.equal(activeChar(app).trackers.damage, 0, "undo didn't take the hit back");
  assert.deepEqual(app.errors, []);
});

test("Take a hit: Massive with no armor removes levels, asks at zero, and adds Dying on a fail", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "category", "massive");
  setHit(app, "damage", "60");
  assert.ok(app.$('[data-hitans^="atZero|"]'), "no check at zero was asked for");
  assert.equal(app.$('[data-hitans^="shock|"]'), null, "a hit to zero skips the Shock Check");
  assert.ok(app.$("[data-hitapply]").disabled, "Apply is live before the check is answered");
  assert.equal(app.$("#modal [data-hitcue]").textContent, "Check at zero", "the footer doesn't say what's missing");
  app.click("[data-hitapply]");
  assert.equal(activeChar(app).trackers.massiveLevels || 0, 0, "Apply went through without the check being answered");
  setHit(app, "atZero", "fail");
  app.click("[data-hitapply]");
  const got = activeChar(app);
  assert.ok(got.trackers.massiveLevels > 0);
  assert.equal(got.trackers.damage, 0);
  assert.ok(got.trackers.conditions.some(c => c.id === "dying"));
  assert.ok(app.$(".hl.massive"), "Massive levels aren't drawn on the track");
  // Decision 100: a Massive level comes back through Focused Healing, which
  // replaced the bare restore button.
  app.click('[data-actopen="focused"]');
  const field = app.$('[data-act="massive"]');
  assert.ok(field, "Focused Healing doesn't offer to restore a Massive level");
  field.focus(); field.value = "1"; field.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  const before = activeChar(app).trackers.massiveLevels;
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.massiveLevels, before - 1);
  assert.deepEqual(app.errors, []);
});

test("Take a hit: neither an Electric hit nor a Blade hit calls its RES rule unsettled (F23 closed, Decision 219)", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "4");
  setHit(app, "damageType", "electric");
  assert.doesNotMatch(app.$("[data-hitpanel]").textContent, new RegExp(D.appCopy.unsettledLabel));
  setHit(app, "damageType", "blade");
  assert.doesNotMatch(app.$("[data-hitpanel]").textContent, new RegExp(D.appCopy.unsettledLabel));
  assert.deepEqual(app.errors, []);
});

test("Take a hit opens as a modal: HP and the track up top, Apply says what it waits for, Esc keeps the form (Q10)", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  assert.ok(app.$("#modal").open, "Take a hit didn't open as a modal");
  assert.ok(app.$("#modal [data-hitpanel]"), "the hit form isn't in the modal");
  assert.equal(app.$("#main [data-hitpanel]"), null, "the hit form also opened on the page");
  assert.match(app.$("#modal .hit-now").textContent, /\d+ \/ \d+ HP/, "the modal doesn't show HP");
  assert.ok(app.$("#modal .hl-track .hl"), "the modal doesn't show the Health Level track");
  assert.ok(app.$("#modal .modal-foot [data-hitapply]").disabled, "Apply is live with no damage entered");
  assert.ok(app.$("#modal .modal-foot .hitwhy"), "the footer doesn't say why Apply is off");
  setHit(app, "damage", "12");
  const dmg = app.$('#modal [data-hit="damage"]');
  assert.equal(app.window.document.activeElement, dmg, "typing damage lost the field's focus");
  assert.equal(dmg.selectionStart, 2, "the caret didn't go back to the end of what was typed");
  assert.equal(app.$("#modal .modal-foot [data-hitapply]").disabled, false, "Apply stayed off with a valid hit");
  app.$("#modal").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(app.$("#modal").open, false, "Esc didn't close the hit modal");
  assert.equal(activeChar(app).trackers.damage, 0, "closing the modal applied the hit");
  assert.equal(app.window.document.activeElement, app.$("[data-hitopen]"), "focus didn't go back to Take a hit");
  app.click("[data-hitopen]");
  assert.equal(app.$('#modal [data-hit="damage"]').value, "12", "Esc dropped what was typed (Q10, PT26)");
  assert.deepEqual(app.errors, []);
});

// ── Q10: the sheet keeps what you typed (PT26) ───────────────────────
const esc = app => app.$("#modal").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
const shockHit = app => { for (const d of ["10", "12", "15", "20", "25", "30"]) { setHit(app, "damage", d); if (app.$('[data-hitans^="shock|"]')) return d; } assert.fail("no damage asked a Shock Check"); };

test("Q10 (PT26): closing Take a hit keeps what was typed", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  for (const close of [esc, app => app.click("#modal .modal-x"), app => clickIn(app, app.$("#modal"))]) {
    app.click("[data-hitopen]");
    if (!app.$("[data-hitkept]")) { setHit(app, "damage", "12"); setHit(app, "damageType", "energy"); }
    else {
      assert.equal(app.$('#modal [data-hit="damage"]').value, "12", "the damage didn't come back");
      assert.equal(app.$('#modal [data-hit="damageType"]').value, "energy", "the type didn't come back");
    }
    close(app);
    assert.equal(app.$("#modal").open, false, "the modal stayed open");
  }
  app.click("[data-hitopen]");
  assert.match(app.$("[data-hitkept]").textContent, /Still here from before\./);
  assert.equal(app.$('#modal [data-hit="damage"]').value, "12");
  assert.equal(activeChar(app).trackers.damage, 0, "a kept draft reached the character");
  // 1b: read against the live character, not a cached preview
  const left = () => app.$("#modal .hit-now .big").textContent;
  const before = Number(/^(\d+)/.exec(left())[1]);
  esc(app);
  app.click("[data-dmg='1']");
  app.click("[data-hitopen]");
  assert.equal(Number(/^(\d+)/.exec(left())[1]), before - 1, "the reopened form read a stale HP");
  assert.deepEqual(app.errors, []);
});

test("Q10 (PT26): an untouched form isn't 'kept'", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]"); esc(app);
  app.click("[data-hitopen]");
  assert.equal(app.$("[data-hitkept]"), null, "an empty form said it was still here");
  // a Condition ticked and unticked again, and the damage cleared: the form is empty again
  setHit(app, "damage", "12"); tick(app, "#modal [data-hitcond]", true); tick(app, "#modal [data-hitcond]", false); setHit(app, "damage", "");
  esc(app);
  app.click("[data-hitopen]");
  assert.equal(app.$("[data-hitkept]"), null, "a box ticked and unticked again left the form 'kept'");
  assert.deepEqual(app.errors, []);
});

test("Q10 (PT26): Cancel, Apply and Start over clear the hit", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  const reopen = () => { app.click("[data-hitopen]"); return app.$('#modal [data-hit="damage"]').value; };
  reopen(); setHit(app, "damage", "7"); esc(app);
  assert.equal(reopen(), "7");
  app.click("#modal [data-hitreset]");
  assert.equal(app.$("#modal").open, true, "Start over closed the dialog");
  assert.equal(app.$('#modal [data-hit="damage"]').value, "", "Start over left the damage");
  assert.equal(app.$("[data-hitkept]"), null, "the line outlived Start over");
  assert.equal(app.window.document.activeElement, app.$('#modal [data-hit="damage"]'), "focus didn't go to Damage");
  setHit(app, "damage", "7");
  app.click("#modal [data-hitcancel]");
  assert.equal(reopen(), "", "Cancel kept the draft");
  setHit(app, "damage", "3");
  app.click("#modal [data-hitapply]");
  assert.equal(reopen(), "", "Apply kept the draft");
  assert.equal(app.$("[data-hitkept]"), null);
  esc(app);
  // a Recovery panel clears it too
  app.click("[data-hitopen]"); setHit(app, "damage", "5"); esc(app);
  app.click('[data-actopen="reset"]'); app.click("[data-actcancel]");
  assert.equal(reopen(), "", "a Recovery panel left the draft");
  assert.deepEqual(app.errors, []);
});

test("Q10 (PT26): a kept hit doesn't follow you to another character", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]"); setHit(app, "damage", "9"); esc(app);
  app.window.eval("S.ch = JSON.parse(JSON.stringify(S.ch))");   // another character loaded
  app.click("[data-hitopen]");
  assert.equal(app.$('#modal [data-hit="damage"]').value, "", "another character got the draft");
  assert.deepEqual(app.errors, []);
});

test("Q10 (PT26): every damage check says what to roll from its stat (SM2)", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  const bod = Engine.statTable(lockedCharacter()).BOD.value, will = Engine.derived(lockedCharacter()).WILL;
  app.click("[data-hitopen]");
  shockHit(app);
  assert.match(app.$("#modal .hitcheck").textContent, new RegExp(`BOD Essence Check TN 8 TH 2Roll ${bod}d10 \\(your BOD\\)`));
  setHit(app, "category", "massive"); setHit(app, "damage", "60");
  assert.match(app.$("#modal .hitcheck.bad").textContent, new RegExp(`At zero · WILL Essence Check TN 8 TH 2Roll ${will}d10 \\(your WILL\\)`));
  app.click("#modal [data-hitcancel]");
  const dying = openSheet(pastZeroSubject(30, { trackers: { ...pastZeroSubject(30).trackers, conditions: [{ id: "dying", marks: 0 }] } }), "trackers");
  dying.click('[data-actopen="reset"]');
  assert.match(dying.$('[data-actpanel="reset"]').textContent, new RegExp(`Dying · WILL Essence Check TN 8 TH 2Roll ${will}d10 \\(your WILL\\)`));
  // a check with no roll: the words alone, nothing throws
  const bare = openSheet(lockedCharacter(), "trackers"), BD = bare.window.SHADOWS_DATA.damageRules.shock;
  delete BD.roll;
  {
    bare.click("[data-hitopen]"); shockHit(bare);
    assert.match(bare.$("#modal .hitcheck").textContent, /Shock Check · BOD Essence Check TN 8 TH 2That hit/);
    assert.equal(bare.$("#modal .checkroll"), null);
    assert.deepEqual(bare.errors, []);
  }
  assert.deepEqual(app.errors, []);
});

// ── Loadout & recovery (Decision 100) ─────────────────────────────────

test("Loadout: Buy a vest from the catalog — it's paid for, worn, answers a hit, and one undo takes it all back", () => {
  const ch = lockedCharacter();
  ch.trackers.credits.current = 1000;
  const app = openSheet(ch, "loadout");
  const buy = pickFromCatalog(app, "armor", "kevlar-vest", "buy");
  assert.match(buy.closest("tr").textContent, /500Ç/, "the row doesn't show the price");
  buy.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click("#modal [data-modalclose]");
  const got = activeChar(app);
  assert.equal(got.trackers.credits.current, 500);
  assert.equal(got.armor.length, 1);
  assert.equal(got.armor[0].worn, true, "the first vest didn't go on");
  assert.match(app.$(".lo-armor").textContent, /20 \/ 20 Durability/);

  app.click('[data-sec="trackers"]');
  app.click("[data-hitopen]");
  assert.match(app.$("[data-hitpanel]").textContent, /Kevlar Vest · PROT 1d6/, "the hit panel didn't pick up the worn vest");
  app.click("[data-hitcancel]");

  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Bought Kevlar Vest \(−500Ç\)/);
  app.click("button[data-undolast]");
  const undone = activeChar(app);
  assert.deepEqual([undone.trackers.credits.current, undone.armor.length], [1000, 0]);
  assert.deepEqual(app.errors, []);
});

test("Loadout: a catalog weapon shows its computed attack and damage on Loadout and Main", () => {
  const ch = lockedCharacter();                                  // BOD 5
  const app = openSheet(ch, "loadout");
  pickFromCatalog(app, "weapons", "combat-knife")               // BOD+3
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  app.click("#modal [data-modalclose]");
  const attack = Engine.skillLine(activeChar(app), "melee").checkBonus;
  const row = app.$(".lo-weapons tbody tr").textContent;
  assert.match(row, /Combat Knife/);
  assert.match(row, new RegExp(`1d10 \\+ ${attack}`));
  assert.match(row, /8\s*BOD\+3/, "BOD+3 didn't resolve to 8");
  assert.equal(activeChar(app).trackers.credits.current, ch.trackers.credits.current, "Add charged Çredits");
  app.click('[data-sec="main"]');
  assert.match(app.$(".main-combat").textContent, /Combat Knife/);
  assert.deepEqual(app.errors, []);
});

test("Turn Reset: Bleeding ticks one HP and lists what each Condition needs, as one undoable action", () => {
  const ch = lockedCharacter();
  ch.trackers.conditions = [{ id: "bleeding" }];
  const app = openSheet(ch, "trackers");
  app.click('[data-actopen="reset"]');
  const panel = app.$('[data-actpanel="reset"]').textContent;
  assert.match(panel, /Bleeding: 1 HP/);
  assert.match(panel, /Medical \(Difficulty 15\)/, "the recovery text isn't listed");
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.damage, 1);
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Turn Reset: 1 damage/);
  app.click("button[data-undolast]");
  assert.equal(activeChar(app).trackers.damage, 0);
  assert.deepEqual(app.errors, []);
});

test("After the fight: the wear die comes off the worn piece's Durability", () => {
  const ch = lockedCharacter();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: [] });
  const app = openSheet(ch, "trackers");
  app.click('[data-actopen="wear"]');
  const roll = app.$('[data-act="roll"]');
  roll.focus(); roll.value = "4"; roll.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.match(app.$('[data-actpanel="wear"]').textContent, /loses 4 Durability: 20 → 16/);
  app.click("[data-actapply]");
  assert.equal(activeChar(app).armor[0].integrityLoss, 4);
  assert.deepEqual(app.errors, []);
});

test("the print sheet fills Defense and an Armor table from the worn piece; blank stays blank", () => {
  const ch = lockedCharacter();
  ch.armor.push({ id: "kevlar-vest", integrityLoss: 2, notes: "", worn: true, scrapped: false, upgrades: [] });
  ch.weapons.push({ id: "combat-knife", notes: "" });
  const app = openSheet(ch, "main");
  const filled = app.window.renderPrintView(ch);
  assert.match(filled, /Kevlar Vest/);
  assert.match(filled, /__ \/ 20/, "the armor table has no Durability");
  assert.doesNotMatch(filled, /18 \/ 20/, "current Durability printed (Decision 416)");
  assert.match(filled, /8 \(BOD\+3\)/, "the weapon's damage isn't computed");
  assert.doesNotMatch(filled, /aren't tracked digitally/, "the old hand-tracking note survived");
  const blank = app.window.renderPrintView(null);
  assert.match(blank, /<th>Armor<\/th>/);
  assert.doesNotMatch(blank, /Kevlar/);
});

// ── Undo toast (W12) ──────────────────────────────────────────────────

test("a tracker action offers its own Undo, and that Undo takes back only that action", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click('[data-dmg="5"]');
  assert.equal(activeChar(app).trackers.damage, 5);
  const toast = app.$("#undotoast");
  assert.ok(toast && !toast.hidden, "no toast after the action");
  assert.match(toast.textContent, /Hurt 5/);
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.damage, 0, "the toast's Undo didn't undo");
  assert.match(app.$("#undotoast").textContent, /Undone: Hurt 5/);

  // A toast that outlived its action can't take back a later one, even when
  // the later action reuses its seq (an undo pops the entry, the next action
  // takes the same number).
  app.click('[data-dmg="1"]');
  const stale = app.$("[data-toastundo]");
  app.click('[data-sec="progression"]');
  app.click("button[data-undolast]");        // the Hurt 1, undone from the log instead
  app.click('[data-sec="trackers"]');
  app.click('[data-dmg="5"]');
  stale.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  assert.equal(activeChar(app).trackers.damage, 5, "a stale toast undid a later action");
  assert.deepEqual(app.errors, []);
});

// ── Cascade (Decisions 106, 115) ──────────────────────────────────────

test("TOL Spent past TOL opens the Cascade panel: the GM's instruction, then the picker records what they name, and one undo takes it back", () => {
  const ch = lockedCharacter();
  const tol = Engine.derived(ch).TOL;
  ch.trackers.panel["tol-spent"] = { value: tol };
  const app = openSheet(ch, "trackers");
  assert.match(app.$("#main").textContent, /Exhausted/, "no Exhausted note at the max");
  assert.equal(app.$("[data-cascadepanel]"), null, "the Cascade panel opened at the max, not past it");
  app.click('[data-tolgain="tol-spent"]');
  const panel = app.$("[data-cascadepanel]");
  assert.ok(panel, "no Cascade panel past TOL");
  assert.match(panel.textContent, /Roll a d10, add your Rupture's degree, and tell your GM/);
  assert.equal(panel.querySelector("input"), null, "the panel still asks for dice the GM reads");
  app.click('[data-abpickopen="cascade"]');
  assert.equal(app.$("#modal").open, true, "the picker didn't open");
  assert.match(app.$("#modal-title").textContent, /Cascade/);
  // Every Aberration shows its text before it's picked (Ken, 2026-09-24).
  assert.equal(app.$$("#modal [data-abpick]").length, D.aberrations.length);
  assert.match(app.$('#modal [data-abpick="night-eyes"]').textContent, /Treat Dark visibility as Dim/);
  assert.match(app.$('#modal [data-abpick="beacon"]').textContent, /As Monster Magnet Disadvantage/);
  const q = app.$("#modal [data-abq]");
  q.value = "glow"; q.dispatchEvent(new app.window.Event("input"));
  assert.deepEqual(app.$$("#modal [data-abpick]").map(b => b.dataset.abpick), ["bioluminescence"]);
  q.value = ""; q.dispatchEvent(new app.window.Event("input"));
  app.click('#modal [data-abperm="permanent"]');
  assert.match(app.$("#modal [data-abstatus]").textContent, /quest, ritual/);
  app.click('#modal [data-abpick="night-eyes"]');
  assert.equal(app.$("#modal").open, false, "a pick didn't close the picker");
  const got = activeChar(app);
  assert.deepEqual(got.trackers.aberrations.map(e => e.id + "/" + e.permanence), ["night-eyes/permanent"]);
  assert.match(got.trackers.aberrations[0].note, /^Cascade, \d{4}-\d{2}-\d{2}$/);
  assert.equal(got.notes, "", "a Cascade still writes into Notes");
  assert.match(app.$("#undotoast").textContent, /Cascade: Night Eyes \(permanent\)/);
  assert.equal(app.window.document.activeElement, app.$('[data-abpickopen="cascade"]'), "focus didn't go back to the panel");
  assert.match(app.$("#main").textContent, /Aberrations[\s\S]*Night Eyes/, "the recorded Aberration isn't on the sheet");
  app.click('[data-abpickopen="cascade"]');
  assert.equal(app.$('#modal [data-abpick="night-eyes"]').disabled, true, "a held Aberration can be picked again");
  assert.match(app.$('#modal [data-abpick="night-eyes"]').textContent, /You have it/);
  app.click("#modal [data-modalclose]");
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.aberrations.length, 0, "undo left the Aberration behind");
  assert.deepEqual(app.errors, []);
});

// ── Conditions as chips (W14) ─────────────────────────────────────────

test("a palette chip adds its Condition in one click, greys out once held, and Main's chip opens its details", () => {
  const app = openSheet(lockedCharacter(), "main");
  openConditions(app);
  app.click('[data-condquick="prone"]');
  assert.deepEqual(activeConditions(app).map(c => c.id), ["prone"]);
  openConditions(app);
  assert.equal(app.$('[data-condquick="prone"]').disabled, true, "a held Condition is still offered");
  assert.equal(app.$('[data-condquick="injured"]').disabled, false, "a body-part Condition should stay open for another part");
  assert.equal(app.$(".cond-info"), null, "details showed before the chip was clicked");
  app.click('[data-condinfo="0"]');
  assert.match(app.$(".cond-info").textContent, /Recovery:/);
  app.click('[data-condinfo="0"]');
  assert.equal(app.$(".cond-info"), null, "a second click didn't close the details");
  assert.match(app.$("#undotoast").textContent, /Condition: Prone/, "the add didn't offer its undo");
  assert.deepEqual(app.errors, []);
});

// ── The picker's modal pass (W23–W26) ────────────────────────────────

test("picker: a click anywhere on a row picks it, a held row is dimmed and says why, and Done closes", () => {
  const ch = lockedCharacter();
  ch.panelData.grimoire = [{ spellId: "zap", stage: "known", notes: "" }];
  const app = openSheet(ch, "character");
  app.click('[data-spellpickopen="sheet"]');
  // W25: the search and the status line sit in the sticky head, above the results.
  assert.ok(app.$("#modal .pick-head [data-spellq]"), "the search isn't in the picker's sticky head");
  assert.ok(app.$("#modal .pick-head [data-spellstatus]"), "the status line isn't in the picker's sticky head");
  search(app, "firebolt");
  const row = app.$('#modal [data-spelladd="firebolt"]').closest("tr");
  assert.ok(row.classList.contains("pickrow"), "an open row isn't marked as clickable");
  clickIn(app, row.querySelector("td"));                                // the name cell, not the button
  assert.deepEqual(activeChar(app).panelData.grimoire.map(r => r.spellId), ["zap", "firebolt"], "a row click didn't add");
  // W24: a row that can't act looks it, and says why in the row, not a tooltip.
  search(app, "zap");
  const held = app.$('#modal [data-spelladd="zap"]').closest("tr");
  assert.ok(held.classList.contains("off"), "a Known row isn't dimmed");
  assert.match(held.querySelector(".why").textContent, /Already in your Grimoire/);
  clickIn(app, held.querySelector("td"));
  assert.equal(activeChar(app).panelData.grimoire.length, 2, "a click on a Known row did something");
  // A click in the search box is the search box's, never a row's.
  clickIn(app, app.$("#modal [data-spellq]"));
  assert.equal(activeChar(app).panelData.grimoire.length, 2);
  // W26: Done closes and hands focus back to the button that opened it.
  const done = app.$$("#modal .modal-foot button").find(b => /Done/.test(b.textContent));
  assert.ok(done, "no Done button in the footer");
  clickIn(app, done);
  assert.equal(app.$("#modal").open, false, "Done didn't close the picker");
  assert.equal(app.window.document.activeElement, app.$('[data-spellpickopen="sheet"]'), "focus didn't go back to the opener");
  assert.deepEqual(app.errors, []);
});

// ── W47: a keyboard press keeps its place ────────────────────────────
// Enter on a button is its click, and a browser focuses what the keyboard
// is on, so a "press" here is focus, then click. After the re-render, focus
// is on the pressed control's twin, or, where the press greyed or hid it, on
// something nearby that changes nothing: never <body>, never the neighbour.

test("W47: Trackers keeps the keyboard on the button pressed, and a chip that closes the picker hands it to its button", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  press(app, '#main [data-dmg="1"]'); press(app, '#main [data-dmg="1"]');
  assert.equal(activeChar(app).trackers.damage, 2, "the second Enter did nothing");
  assert.equal(focused(app), app.$('#main [data-dmg="1"]'), "focus didn't stay on Hurt 1");

  app.click('[data-sec="main"]');       // Decision 283: the palette is on Main
  press(app, '#main [data-vpop="condadd"]');
  press(app, '#vpop [data-condquick="stunned"]');
  assert.deepEqual(activeChar(app).trackers.conditions.map(c => c.id), ["stunned"]);
  assert.equal(focused(app), app.$('#main [data-vpop="condadd"]'), "focus didn't land on the button");
  press(app, '#main [data-vpop="condadd"]');
  assert.ok(app.$('#vpop [data-condquick="stunned"]').disabled, "the chip should grey out once it's on");
  press(app, '#main [data-vpop="condadd"]');

  // A tap focuses nothing (Safari), and the rule leaves it that way.
  focused(app).blur();
  app.click('#main [data-dmg="1"]');
  assert.equal(focused(app), app.window.document.body, "a tap was handed a focus it never had");
  assert.deepEqual(app.errors, []);
});

test("W47: a twin is matched on every data-* attribute, in the root the focus was in", () => {
  const app = openSheet(lockedCharacter(), "main");
  // Main's stat buttons all start data-tip="stat"; only data-term tells them apart.
  const cool = '#main [data-tip="stat"][data-term="COOL"]';
  assert.ok(app.$(cool), "Main has no COOL stat button");
  app.$(cool).focus(); app.window.eval("update();");
  assert.equal(focused(app), app.$(cool), "focus went to another stat");

  // The vitals keys are in #main and the flyout both, #main first: the
  // flyout's stays in the flyout.
  app.click('[data-sec="trackers"]');
  app.click("#main [data-vitals-toggle]");
  app.$('#vdrawer [data-vpop="hp"]').focus(); app.window.eval("update();");
  assert.equal(focused(app), app.$('#vdrawer [data-vpop="hp"]'), "focus left the flyout for #main");
  assert.deepEqual(app.errors, []);
});

test("W47: Enter on a tab keeps the tab row's place, and Undo in the toast lands on the tab's title", () => {
  const app = openSheet(lockedCharacter(), "main");
  press(app, '#topnav [data-sec="skills"]');
  assert.equal(focused(app), app.$('#topnav [data-sec="skills"]'), "focus fell out of the tab row");

  press(app, '#topnav [data-sec="trackers"]');
  press(app, '#main [data-dmg="1"]');
  press(app, "[data-toastundo]");
  assert.equal(activeChar(app).trackers.damage, 0, "Undo didn't undo");
  assert.equal(focused(app), app.$("#main h1"), "focus fell to <body> with the toast's buttons");
  assert.deepEqual(app.errors, []);
});

test("W47: the popover and the Raise modal keep focus inside them, even when the press greys the button", () => {
  const ch = lockedCharacter();
  ch.trackers.luck.spent = 1;
  ch.progression.ip.earned = 60;
  const app = openSheet(ch, "trackers");
  app.click('header.top [data-vstrip] [data-vpop="luck"]');
  press(app, "#vpop [data-luckregain]");
  assert.ok(app.$("#vpop [data-luckregain]").disabled, "Regain should grey out at full LUCK");
  assert.equal(focused(app), app.$("#vpop-title"), "focus left the popover");

  app.window.eval("closePopover(false);");
  app.click('[data-sec="progression"]');
  app.click('[data-raiseopen="stat"]');
  press(app, '#modal [data-raise="stat|BOD"]');           // 50 of 60 IP: BOD greys out after
  assert.equal(activeChar(app).stats.BOD.ipe, 1);
  assert.ok(app.$('#modal [data-raise="stat|BOD"]').disabled);
  assert.equal(focused(app), app.$('#modal [data-raise="stat|BOD"]').closest("tr"), "focus didn't land on BOD's row");
  assert.ok(app.$("#modal").contains(focused(app)), "focus left the dialog");
  assert.deepEqual(app.errors, []);
});

test("W47: a wizard stepper keeps its place, and one that greys out lands on its row, never the − beside it", () => {
  const app = draftOn("arcanist", "stats");
  press(app, '[data-step="stat|BOD|1"]');
  assert.equal(focused(app), app.$('[data-step="stat|BOD|1"]'), "focus didn't stay on BOD's +");

  const ch = draft(app);
  Object.assign(ch.stats, { BOD: { base: 6, ipe: 0 }, REF: { base: 10, ipe: 0 }, MOB: { base: 10, ipe: 0 }, INT: { base: 8, ipe: 0 },
    TECH: { base: 2, ipe: 0 }, COOL: { base: 2, ipe: 0 }, MAG: { base: 2, ipe: 0 }, EMP: { base: 2, ipe: 0 } });
  const steps = D.creationFlow.steps.map(s => s.id);
  const again = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("stats"), maxReached: steps.length - 1 } } });
  again.$$("#main button").find(b => /Resume draft/.test(b.textContent)).click();
  press(again, '[data-step="stat|TECH|1"]');                // the last point
  assert.ok(again.$('[data-step="stat|TECH|1"]').disabled, "TECH's + should grey out with the pool spent");
  const row = again.$('[data-step="stat|TECH|1"]').closest(".alloc-row");
  assert.ok(row.contains(focused(again)), "focus left TECH's row");
  assert.ok(!focused(again).matches("button"), "a greyed + handed Enter to a control");
  assert.deepEqual(again.errors, []);
});

test("W47: a press that hides the flyout hands focus to what opens it", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("#main [data-vitals-toggle]");
  press(app, "#vdrawer [data-vitals-pin]");
  assert.equal(app.$("#vdrawer").getAttribute("aria-hidden"), "true", "too narrow to pin, the flyout should close");
  assert.equal(focused(app), app.$("#main [data-vitals-toggle]"), "focus stayed in a hidden flyout");
  assert.deepEqual(app.errors, []);
});

// ── W60: small accessibility and copy fixes from the critique re-run ──
// A heading inside a <button> isn't read as one, so it's left out.

const outline = root => [...root.querySelectorAll("h1,h2,h3,h4,h5,h6")]
  .filter(h => !h.closest("button")).map(h => Number(h.tagName[1]));

function assertNoSkips(levels, where) {
  assert.equal(levels[0], 1, `${where} doesn't open on its h1`);
  levels.forEach((l, i) => { if (i) assert.ok(l <= levels[i - 1] + 1, `${where} jumps h${levels[i - 1]} → h${l}`); });
}

test("W60: every wizard step's headings go down one level at a time, its sentence ends as one, and no card reads pressed=null", () => {
  const writeIn = D.archetypes.find(a => a.writeIn).id;
  const app = draftOn(writeIn, "power-level");
  const steps = app.window.eval("STEPS.length");
  for (let i = 0; i < steps; i++) {
    app.window.eval(`S.step=${i}; update();`);
    const id = app.window.eval("STEPS[S.step].id");
    assertNoSkips(outline(app.$("#main")), `step ${id}`);
    const note = app.$(".step-note").textContent, label = app.window.eval("STEPS[S.step].label");
    assert.match(note.slice(0, label.length + 1).trimEnd(), /[.?!…]$/, `step ${id}'s sentence runs into its note`);
    assert.doesNotMatch(note, / - /, `step ${id} uses " - " for a dash`);
    assert.doesNotMatch(note, /\b[a-z]+[A-Z]\w*\b/, `step ${id} shows a field name to the player`);
    for (const b of app.$$("#main [aria-pressed]"))
      assert.match(b.getAttribute("aria-pressed"), /^(true|false)$/, `step ${id}: ${b.outerHTML.slice(0, 60)}`);
  }
  // The picked card says so; the others say they aren't.
  app.window.eval(`S.step=STEPS.findIndex(s=>s.id==="power-level"); update();`);
  assert.deepEqual(app.$$("[data-pl]").filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.dataset.pl), [D.powerLevels[0].id]);
  app.window.eval(`S.step=STEPS.findIndex(s=>s.id==="archetype"); update();`);
  assert.deepEqual(app.$$("[data-arch]").filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.dataset.arch), [writeIn]);
  assert.ok(app.$$("[data-wicls]").length && app.$$("[data-wicls]").every(b => b.getAttribute("aria-pressed") === "false"),
    "with no classification picked, every card should read not pressed");
  assert.deepEqual(app.errors, []);
});

test("W60: every sheet tab's headings go down one level at a time", () => {
  const app = openSheet(writtenInCharacter(), "main");
  for (const sec of ["main", "skills", "character", "trackers", "progression", "loadout", "notes"]) {
    app.click(`[data-sec="${sec}"]`);
    assertNoSkips(outline(app.$("#main")), `the ${sec} tab`);
  }
  assert.deepEqual(app.errors, []);
});

test("W60: the window's title names the character on the sheet, and lets go of it at Home", () => {
  const doc = () => app.window.document;
  const app = openSheet(lockedCharacter(), "main");
  assert.equal(doc().title, "Test Subject — Shadows");
  app.click("[data-home]");
  assert.equal(doc().title, "Shadows — Character Intake", "Home kept the last character's name");
  const blank = lockedCharacter(); blank.identity.name = "   ";
  const unnamed = openSheet(blank, "main");
  assert.equal(unnamed.window.document.title, "Unnamed — Shadows");
  assert.deepEqual(app.errors, []);
});

test("W60: placeholders take a token colour at full strength, so the contrast guard checks them", () => {
  const rule = /::placeholder\{([^}]*)\}/.exec(wizCss());
  assert.ok(rule, "no ::placeholder rule: the browser's grey is 3.8:1 on the ground");
  assert.match(rule[1], /color\s*:\s*var\(--[\w-]+\)/, "a placeholder colour that isn't a token escapes the contrast guard");
  assert.match(rule[1], /opacity\s*:\s*1\b/, "Firefox fades placeholders unless opacity is 1");
});

// ── P1 (sheet-wishlist): the Improved roll box, Pain Sensitive on Main ──

test("W93 / Decision 213: Improved asks for the dice, shows + 15 IP, and grants the dice plus 15; Undo takes both back", () => {
  const ch = lockedCharacter();
  ch.progression.milestonePoints = 5;
  const app = openSheet(ch, "progression");
  app.click('[data-takeminor="improved"]');
  const prompt = app.$("[data-improvroll]").closest(".trk");
  assert.match(prompt.textContent, /3d10/, "the prompt doesn't name the dice");
  assert.match(prompt.textContent, /\+ 30 IP/, "the prompt doesn't show the flat IP");
  const box = app.$("[data-improvroll]"); box.value = "14";
  app.click("[data-improvok]");
  const now = activeChar(app);
  assert.deepEqual(now.progression.milestones.minor.map(m => m.id), ["improved"]);
  const grant = now.progression.ip.log.find(e => /Improved/.test(e.note));
  assert.equal(grant.amount, 44, "14 on the dice and the 30 aren't 44");
  assert.match(grant.note, /rolled 14/);
  app.click('[data-sec="progression"]');
  app.click("button[data-undolast]");
  const back = activeChar(app);
  assert.equal(back.progression.milestones.minor.length, 0, "Undo left the Minor");
  assert.equal(back.progression.ip.log.filter(e => /Improved/.test(e.note)).length, 0, "Undo left the IP");
  assert.deepEqual(app.errors, []);
});

test("W93: an empty box takes nothing and says so", () => {
  const ch = lockedCharacter();
  ch.progression.milestonePoints = 5;
  const app = openSheet(ch, "progression");
  app.click('[data-takeminor="improved"]');
  app.click("[data-improvok]");
  const now = activeChar(app);
  assert.equal(now.progression.milestones.minor.length, 0, "a Minor was taken with no roll");
  assert.equal(now.progression.ip.log.length, 0, "IP was granted with no roll");
  assert.match(app.$(".toast-msg").textContent, /Enter the dice you rolled\./);
  assert.ok(app.$("[data-improvroll]"), "the prompt closed on a refusal");
  assert.deepEqual(app.errors, []);
});

test("W93: a roll that isn't a whole number is refused, and the prompt says which die explodes", () => {
  const ch = lockedCharacter();
  ch.progression.milestonePoints = 5;
  const app = openSheet(ch, "progression");
  app.click('[data-takeminor="improved"]');
  assert.match(app.$("[data-improvroll]").closest(".trk").textContent, /10s explode/);
  app.$("[data-improvroll]").value = "14.5";
  app.click("[data-improvok]");
  const now = activeChar(app);
  assert.equal(now.progression.milestones.minor.length, 0, "a decimal roll took the Minor");
  assert.equal(now.progression.ip.log.length, 0, "a decimal roll granted IP");
  assert.match(app.$(".toast-msg").textContent, /Enter the dice you rolled\./);
});

test("W93: the prompt reads its numbers from the data", () => {
  const ch = lockedCharacter();
  ch.progression.milestonePoints = 5;
  const app = openSheet(ch, "progression");
  app.window.eval(`SHADOWS_DATA.milestones.minorShared.find(m=>m.id==="improved").ipRoll = { count:3, sides:10, plus:30 }`);
  app.click('[data-takeminor="improved"]');
  const text = app.$("[data-improvroll]").closest(".trk").textContent;
  assert.match(text, /3d10/);
  assert.match(text, /\+ 30 IP/);
  assert.deepEqual(app.errors, []);
});

test("W92 / Decision 213: a Pain Sensitive character at 2 Health Levels lost reads Pain Level 2 on Main and names Pain Sensitive", () => {
  const ch = lockedCharacter();
  ch.stats.BOD.base = 10;
  ch.disadvantages = [{ id: "pain-sensitive", rank: 1 }];
  ch.trackers.damage = 10;
  const app = openSheet(ch, "main");
  const main = app.$("#main").textContent;
  assert.match(main, /Lv 2/, "Pain isn't Lv 2");
  assert.match(main, /\+1 Lv from Pain Sensitive/);
  assert.deepEqual(app.errors, []);
});

// ── P8a: the hit (Decision 219) ───────────────────────────────────────

test("P8a 12: the hit modal says what halved it", () => {
  const ch = lockedCharacter();
  ch.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: ["Resistance — Electric"] });
  const app = openSheet(ch, "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damageType", "electric");
  setHit(app, "damage", "13");
  setHit(app, "protRoll", "2");
  const panel = app.$("[data-hitpanel]").textContent;
  assert.match(panel, /Resistance — Electric halves it: 13 → 6\./);
  assert.doesNotMatch(panel, new RegExp(D.appCopy.unsettledLabel));
  assert.deepEqual(app.errors, []);
});

test("P8a 13: From a spell shows only with AP and Natural Armor", () => {
  const ch = lockedCharacter();
  ch.advantages.push({ id: "thick-skin", rank: 3 });
  const app = openSheet(ch, "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "8");
  setHit(app, "damageType", "blunt");
  assert.equal(app.$('[data-hit="spell"]'), null, "the tick shows before AP");
  setHit(app, "ap", true);
  assert.match(app.$("[data-hitpanel]").textContent, /From a spell/);
  assert.doesNotMatch(app.$(".hitresult").textContent, /goes straight past Natural Armor/);
  setHit(app, "spell", true);
  assert.match(app.$(".hitresult").textContent, /Armor-piercing magic goes straight past Natural Armor\./);
  setHit(app, "ap", false);
  assert.equal(app.$('[data-hit="spell"]'), null, "the tick stayed after AP came off");
  setHit(app, "ap", true);
  assert.equal(app.$('[data-hit="spell"]').checked, false, "spell survived unticking AP");
  assert.deepEqual(app.errors, []);

  const bare = openSheet(lockedCharacter(), "trackers");
  bare.click("[data-hitopen]");
  setHit(bare, "ap", true);
  assert.equal(bare.$('[data-hit="spell"]'), null, "a character with no Natural Armor sees the tick");
});

test("P8a 14: Loadout offers the three typed Resistances", () => {
  const ch = lockedCharacter();
  ch.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: ["Resistance"] });
  const app = openSheet(ch, "loadout");
  const offered = [...app.$("[data-upgpick]").options].map(o => o.value);
  for (const t of ["Thermal", "Electric", "Freezing"]) assert.ok(offered.includes(`Resistance — ${t}`), t);
  assert.ok(!offered.includes("Resistance"), "the retired one is offered");
  assert.match(app.$(".lo-upgrades .cond-chip").textContent, /Resistance/, "the installed untyped chip is gone");
  assert.doesNotMatch(app.$("#main").textContent, new RegExp(D.appCopy.unsettledLabel), "the retired one is flagged");
  const fz = lockedCharacter();
  fz.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: ["Resistance — Freezing"] });
  assert.match(openSheet(fz, "loadout").$("#main").textContent, /Freezing Resistance doesn't halve anything yet/);
  const el = lockedCharacter();
  el.armor.push({ id: "urban-tactics-vest", integrityLoss: 0, notes: "", worn: true, scrapped: false, upgrades: ["Resistance — Electric"] });
  assert.doesNotMatch(openSheet(el, "loadout").$("#main").textContent, new RegExp(D.appCopy.unsettledLabel));
  assert.deepEqual(app.errors, []);
});

// ── P8b: healing counts from 0 HP (Decision 220) ──────────────────────────
// BOD 6 is 6 Health Levels x 5 = 30 HP; "7 past zero" is damage 37.

const pastZeroSubject = (damage, extra = {}) => {
  const ch = lockedCharacter();
  ch.stats.BOD.base = 6;
  ch.trackers.damage = damage;
  return Object.assign(ch, extra);
};

const setField = (app, sel, value) => { const el = app.$(sel); el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

test("P8b 13: Heal 1 from past zero lands on 1 HP", () => {
  const app = openSheet(pastZeroSubject(37), "main");
  app.click('.vital-verbs [data-dmg="-1"]');
  assert.equal(activeChar(app).trackers.damage, 29);
  assert.match(app.$("#main").textContent, /1\s*\/\s*30/);
  assert.match(app.$("#undotoast").textContent, /Heal 1/);
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.damage, 37);
  // The Admin option keeps it, so a step comes off the full total.
  const gritty = openSheet(pastZeroSubject(37, { houseRules: { keepDamagePastZero: true } }), "main");
  gritty.click('.vital-verbs [data-dmg="-1"]');
  assert.equal(activeChar(gritty).trackers.damage, 36);
  assert.match(gritty.$("#main").textContent, /6 past zero/);
  assert.deepEqual([...app.errors, ...gritty.errors], []);
});

test("P8b 14: the Rest panel says the overflow goes first", () => {
  const app = openSheet(pastZeroSubject(37), "trackers");
  app.click('[data-actopen="rest"]');
  setField(app, '[data-act="hp"]', "1");
  const panel = app.$('[data-actpanel="rest"]').textContent;
  assert.match(panel, /The 7 past zero go first\./);
  assert.match(panel, /Damage 37 → 29\./);
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.damage, 29);
  assert.match(app.$("#undotoast").textContent, /\+1 HP/);
  const one = openSheet(pastZeroSubject(31), "trackers");
  one.click('[data-actopen="rest"]');
  setField(one, '[data-act="hp"]', "1");
  assert.match(one.$('[data-actpanel="rest"]').textContent, /The 1 past zero goes first\./);
  assert.deepEqual([...app.errors, ...one.errors], []);
});

test("P8b 15: past zero shows only while down and past it", () => {
  const at = (damage, section) => openSheet(pastZeroSubject(damage), section);
  const trackers = at(37, "trackers"), main = at(37, "main");
  assert.match(trackers.$("#main .trk").textContent, /7 past zero/);
  assert.match(main.$("#main").textContent, /7 past zero/);
  assert.equal(trackers.$(".vpill.hp").textContent.replace(/\s+/g, ""), "HP−7/30");
  assert.equal(trackers.$('#vdrawer [data-vpop="hp"]').textContent.replace(/\s+/g, ""), "HP−7/30", "the pinned drawer's HP row");
  trackers.click(".vpill.hp");
  assert.match(trackers.$("#vpop").textContent, /7 past zero/, "the HP popover");
  for (const damage of [30, 12]) {
    const t = at(damage, "trackers"), m = at(damage, "main");
    assert.doesNotMatch(t.$("#main").textContent, /past zero/, `damage ${damage} on Trackers`);
    assert.doesNotMatch(m.$("#main").textContent, /past zero/, `damage ${damage} on Main`);
  }
  assert.equal(at(30, "trackers").$(".vpill.hp").textContent.replace(/\s+/g, ""), "HP0/30", "down but not past zero reads as before");
  assert.deepEqual(trackers.errors, []);
});

test("P8b 16: Admin keeps damage past zero, undoably", () => {
  const app = openSheet(pastZeroSubject(37), "main");
  app.click("[data-menu-toggle]"); app.click("[data-admin]");
  const box = () => app.$("[data-admin-keepzero]");
  assert.equal(box().checked, false, "off by default");
  box().checked = true; box().dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(activeChar(app).houseRules.keepDamagePastZero, true);
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Admin: keep damage past zero/);
  app.click("button[data-undolast]");
  assert.equal(activeChar(app).houseRules.keepDamagePastZero, false);
  assert.deepEqual(app.errors, []);
});

test("P8b 17: Turn Reset while Dying shows the marks and the check", () => {
  const app = openSheet(pastZeroSubject(30, { trackers: { ...pastZeroSubject(30).trackers, conditions: [{ id: "dying", marks: 0 }, { id: "bleeding" }] } }), "trackers");
  app.click('[data-actopen="reset"]');
  const panel = app.$('[data-actpanel="reset"]');
  assert.match(panel.textContent, /1 Death Mark/);
  assert.ok(panel.querySelector('[data-act="dyingCheck"]'), "the Dying check is asked beside the mark");
  assert.doesNotMatch(panel.textContent, new RegExp(D.appCopy.unsettledLabel), "no unsettled notice");
  app.click("[data-actapply]");
  assert.match(app.$("#undotoast").textContent, /Mark the Dying check/, "Apply refuses until the check is marked");
  assert.equal(activeChar(app).trackers.damage, 30, "a refused Apply changed nothing");
  setField(app, '[data-act="dyingCheck"]', "fail");
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.conditions.find(c => c.id === "dying").marks, 2, "the ticking source's mark and the failed check's");
  assert.deepEqual(app.errors, []);
});

// ── P9a: a refused mod says why (Deighton's ruling, 2026-10-10 Q8) ───────

test("P9a 9: the SG-88's mod list says why the Scope won't go on", () => {
  const ch = lockedCharacter();
  ch.weapons = [{ id: "sg88-siege-breaker", notes: "", mods: [], roundsSpent: 0 }];
  const app = openSheet(ch, "loadout");
  const opt = id => app.$(`[data-wmodpick] option[value="${id}"]`);
  assert.ok(opt("Scope"), "the mod list has no Scope");
  assert.equal(opt("Scope").disabled, true);
  assert.match(opt("Scope").textContent, /Scope \(1 slot\) — Shotguns don't take scopes\./);
  assert.match(opt("Angel Mod").textContent, /Angel Rounds need a box magazine with a power cell\./);
  assert.match(opt("Silencer").textContent, /Doesn't go on Shotguns\./, "a refusal with no reason changed");
  assert.deepEqual(app.errors, []);
});

// ── Holding a spell (Decision 224, W87) ───────────────────────────────

function holdingCharacter(held = ["fog-shroud"]) {
  const ch = lockedCharacter();
  ch.archetypeChoices.disciplines = { evocation: 3 - Engine.disciplineRanks(ch).find(d => d.id === "evocation").rank };
  ch.panelData.grimoire = ["fog-shroud", "wind-walker"].map(spellId => ({ spellId, stage: "known", notes: "" }));
  ch.trackers.heldSpells = held;
  return ch;
}

test("P10 10: the Pain line and Main say what's held, and Main's Let go releases it", () => {
  const app = openSheet(holdingCharacter(), "main");
  assert.match(app.$("[data-holding]").textContent, /Holding Fog Shroud: −1 Essence die/);
  assert.match(app.$(".cond-grid").textContent, /Holding Fog Shroud: −1 Essence die/, "Pain's card doesn't say it at Pain 0");
  assert.match(app.$(".cond-grid").textContent, /no penalties/, "the hold changed Pain's own line");
  app.click('[data-holding] [data-letgo="fog-shroud"]');
  assert.deepEqual(activeChar(app).trackers.heldSpells, []);
  assert.equal(app.$("[data-holding]"), null, "the line stayed with nothing held");
  assert.ok(!/Holding/.test(app.$("#main").textContent));
  app.click("[data-toastundo]");
  assert.deepEqual(activeChar(app).trackers.heldSpells, ["fog-shroud"]);
  assert.deepEqual(app.errors, []);
});

test("P10 10b: two holds read as dice, and the Trackers tab names them", () => {
  const app = openSheet(holdingCharacter(["fog-shroud", "wind-walker"]), "trackers");
  assert.match(app.$("#main").textContent, /Holding 2 spells: −2 Essence dice/);
  assert.deepEqual(app.errors, []);
});

test("P10 11: the hit panel prompts the check and lets go; Apply still applies the hit", () => {
  const app = openSheet(holdingCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "5");
  const box = app.$("#modal [data-concentration]");
  assert.ok(box, "no Concentration prompt on a hit that gets through");
  assert.match(box.textContent, /You're holding Fog Shroud\. A WILL Essence check keeps it\. Your GM sets the TN and TH\./);
  assert.ok(!/F\d\d/.test(box.textContent), "a flag id rendered");
  setHit(app, "damage", "0");
  assert.equal(app.$("#modal [data-concentration]"), null, "a prompt with nothing through");
  setHit(app, "damage", "5");
  app.click('#modal [data-letgo="fog-shroud"]');
  assert.deepEqual(activeChar(app).trackers.heldSpells, []);
  assert.equal(activeChar(app).trackers.damage, 0, "Let go applied the hit");
  assert.equal(app.$("#modal [data-concentration]"), null, "the prompt stayed after Let go");
  assert.equal(app.window.document.activeElement, app.$("#modal [data-hitapply]"), "focus didn't go to Apply");
  app.click("[data-hitapply]");
  assert.ok(activeChar(app).trackers.damage > 0, "Apply no longer applies the hit");
  assert.deepEqual(app.errors, []);
});

test("P10 11b: applying a hit that drops you to zero lets nothing go on its own", () => {
  const app = openSheet(holdingCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "category", "massive");
  setHit(app, "damage", "60");
  setHit(app, "atZero", "pass");
  assert.ok(app.$("#modal [data-concentration]"), "going down didn't prompt");
  app.click("[data-hitapply]");
  assert.deepEqual(activeChar(app).trackers.heldSpells, ["fog-shroud"], "the hold dropped on its own");
  assert.deepEqual(app.errors, []);
});

test("P10 12: with no dice left the pool line says so, and several holds read the plural check in the hit panel", () => {
  const ch = holdingCharacter(["fog-shroud", "wind-walker", "blazing-fury"]);
  ch.panelData.grimoire.push({ spellId: "blazing-fury", stage: "known", notes: "" });
  const app = openSheet(ch, "character");
  assert.match(app.$("#main").textContent, /holding 3: no dice left/);
  assert.ok(!app.$$("#main .grim-sp").some(p => /exploding 10/.test(p.title)), "the pool line promises an exploding 10 with no dice left");
  assert.equal(app.$("#main .beyond"), null, "a spell was marked Beyond your pool with no dice left");
  app.click('[data-sec="trackers"]');
  app.click("[data-hitopen]");
  setHit(app, "damage", "5");
  assert.match(app.$("#modal [data-concentration]").textContent, /You're holding Fog Shroud, Wind Walker and Blazing Fury\. A WILL Essence check keeps each one\./);
  assert.deepEqual(app.errors, []);
});

// ── P11: SFR spent this round, a Custom pool on Main, and movement (W97, W54, W98) ───────

test("P11 10: Main's SFR card counts the round and warns past RoU, and Turn Reset clears it", () => {
  const app = openSheet(streetVampire(), "main");
  const card = () => app.$('#main [data-vpop="sfr"]').textContent;
  assert.match(card(), /RoU 4/);
  app.click('#main [data-vpop="sfr"]');
  for (let i = 0; i < 3; i++) press(app, '#vpop [data-trk="sfr|1"]');
  assert.match(card(), /RoU 4 · 3 this round/);
  assert.match(app.$("#vpop").textContent, /3 of 4 this round/);
  press(app, '#vpop [data-trk="sfr|1"]');
  assert.match(card(), /RoU 4 · 4 this round/);
  assert.match(app.$("#vpop").textContent, /4 of 4 this round: that's your Rate of Use/);
  assert.ok(app.$('#main [data-vpop="sfr"]').classList.contains("danger"), "the card didn't go to the danger class at RoU");
  press(app, '#vpop [data-trk="sfr|1"]');
  assert.match(card(), /RoU 4 · 5 this round/);
  assert.ok(!/GM's call/.test(card()), "the card's line grew into a sentence, so the popover's +1 moves under the finger");
  assert.match(app.$("#vpop").textContent, /5 this round, 1 past your Rate of Use\. Your GM's call\./);
  assert.equal(focused(app), app.$('#vpop [data-trk="sfr|1"]'), "focus left the +1");
  assert.deepEqual(activeChar(app).trackers.sfr, { spent: 5, turn: 5 }, "the +1 past RoU was refused");
  // The count doesn't outlive the fight: Turn Reset is one press from Main's popover, not only a tab away.
  app.click("#vpop [data-popreset]");
  assert.match(app.$("#main").textContent, /5 this round, 1 past your Rate of Use/, "the Trackers row doesn't say it");
  assert.match(app.$('[data-actpanel="reset"]').textContent, /SFR spent this round: 5 → 0/);
  assert.equal(app.$("[data-actapply]").disabled, false, "Apply Reset is disabled with only SFR spent");
  app.click("[data-actapply]");
  assert.deepEqual(activeChar(app).trackers.sfr, { spent: 5, turn: 0 });
  app.click("[data-toastundo]");
  assert.deepEqual(activeChar(app).trackers.sfr, { spent: 5, turn: 5 }, "one Undo didn't put the count back");
  assert.deepEqual(app.errors, []);
});

test("P11 11: a Custom pool gets Main's card once its max is set, with no Rate of Use", () => {
  const app = openSheet(writtenInCharacter(), "trackers");
  assert.equal(app.$('#main [data-trkmax="sfr"]').value, "");
  const inp = app.$('#main [data-trkmax="sfr"]');
  inp.focus(); inp.value = "12"; inp.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.ok(app.$('#main [data-trkmax="sfr"]'), "the max box went away once it was set, so it can't be changed");
  assert.equal(activeChar(app).trackers.panel.sfr.max, 12);
  app.click('[data-sec="main"]');
  const card = app.$('#main [data-vpop="sfr"]');
  assert.ok(card, "no SFR card on Main");
  assert.match(card.textContent, /12\s*\/12/);
  assert.ok(!/RoU/.test(card.textContent), "the card says RoU for a pool that has none");
  assert.ok(!/undefined|null|NaN/.test(card.textContent));
  assert.deepEqual(app.$$("#main .cond.alone").map(c => c.classList.contains("crank")), [true], "SFR and Çredits fill a row, and CRANK (on, Decision 239) is alone on the next");
  assert.deepEqual(app.errors, []);
});

test("P11 12: Main shows movement, and Fleet of Foot for a True Warrior", () => {
  const line = app => app.$("#main .main-combat [data-movement]").textContent.replace(/\s+/g, " ");
  const base = openSheet(lockedCharacter(), "main");
  assert.match(line(base), /Walk 5m · Run 15m \(−1\) · Sprint 30m \(−3\) · Jump 7m/);
  const tw = lockedCharacter();
  tw.identity.archetype = "professional"; tw.archetypeChoices.specialization = ["true-warrior"];
  const app = openSheet(tw, "main");
  assert.match(line(app), /Fleet of Foot, while active: Run 30m · Sprint 60m · Jump 15m/);
  assert.ok(!/Walk 10/.test(line(app)), "Fleet doubled Walk");
  assert.ok(!/Fleet of Foot/.test(line(openSheet(streetVampire(), "main"))), "a Vampire has Fleet of Foot");
  const prone = lockedCharacter(); prone.trackers.conditions = [{ id: "prone" }];
  assert.match(line(openSheet(prone, "main")), /Prone: half move$/);
  assert.ok(!/attack/i.test(line(openSheet(prone, "main"))), "the movement line repeats the Condition's attack penalty");
  assert.deepEqual(app.errors, []);
});

// ── P20b: numbers in play (Decision 236) ──────────────────────────────

const held20b = (ch, kind, id, rank = 1) => { ch[kind].push({ id, rank, notes: "" }); return ch; };

test("P20b 6: Take a hit asks what hit you only when it matters", () => {
  const plain = openSheet(lockedCharacter(), "trackers");
  plain.click("[data-hitopen]");
  assert.equal(plain.$('[data-hit="melee"]'), null, "the box shows to a character holding neither trait");
  const ch = held20b(held20b(lockedCharacter(), "advantages", "scrapper"), "disadvantages", "giant");
  const app = openSheet(ch, "trackers");
  app.click("[data-hitopen]");
  const box = app.$('[data-hit="melee"]');
  assert.ok(box, "a Scrapper and a Giant isn't asked");
  assert.match(box.closest("label").textContent, /Melee or Martial Arts/);
  assert.equal(box.checked, false, "the box starts ticked");
  setHit(app, "damage", "12");
  assert.match(app.$(".hitresult").textContent, /12 gets through/);
  setHit(app, "melee", true);
  const text = app.$(".hitresult").textContent;
  assert.match(text, /Giant: 12 → 8\./);
  assert.match(text, /Scrapper: 8 → 4\./);
  assert.match(text, /4 gets through/);
  app.click("[data-hitapply]");
  assert.equal(activeChar(app).trackers.damage, 4);
  assert.equal(JSON.stringify(activeChar(app)).includes('"melee"'), false, "the box was saved on the character");
  // A new hit starts unticked: it is form state.
  app.click("[data-hitopen]");
  assert.equal(app.$('[data-hit="melee"]').checked, false, "the box carried over to the next hit");
  setHit(app, "location", "head"); setHit(app, "damage", "2");
  assert.match(app.$(".hitresult").textContent, /Head: ×2 \(2 → 4\)\./);
  assert.deepEqual(app.errors, []);
});

test("P20b 6b: a head hit says it doubles, and says Thick Skull answers it", () => {
  const bare = openSheet(lockedCharacter(), "trackers");
  bare.click("[data-hitopen]");
  setHit(bare, "location", "head"); setHit(bare, "damage", "5");
  assert.match(bare.$(".hitresult").textContent, /Head: ×2 \(5 → 10\)\./);
  assert.match(bare.$(".hitresult").textContent, /10 gets through/);
  const skull = openSheet(held20b(lockedCharacter(), "advantages", "thick-skull"), "trackers");
  skull.click("[data-hitopen]");
  setHit(skull, "location", "head"); setHit(skull, "damage", "5");
  assert.match(skull.$(".hitresult").textContent, /Head: not doubled \(Thick Skull\)\./);
  assert.match(skull.$(".hitresult").textContent, /5 gets through/);
  assert.deepEqual([...bare.errors, ...skull.errors], []);
});

test("P20b 3b: the Rest panel proposes by every multiplier and names them", () => {
  const ch = held20b(lockedCharacter(), "advantages", "rapid-healing", 2);
  ch.trackers.damage = 30;
  const bod = Engine.statTable(ch).BOD.value;
  const app = openSheet(ch, "trackers");
  app.click('[data-actopen="rest"]');
  assert.equal(app.$('[data-act="hp"]').value, String(bod * 3));
  assert.match(app.$("[data-restsum]").textContent, new RegExp(`^BOD ${bod} × 3 \\(Rapid Healing\\) = ${bod * 3} a day$`));
  const speed = app.$('[data-act="speed"]');
  speed.checked = true; speed.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(app.$('[data-act="hp"]').value, String(bod * 6));
  assert.match(app.$("[data-restsum]").textContent, new RegExp(`× 3 \\(Rapid Healing\\) × 2 \\(Speed Heal\\) = ${bod * 6} a day`));
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.damage, Math.max(0, 30 - bod * 6));
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Rested 1 day \(×3 Rapid Healing, ×2 Speed Heal\)/);
  // Nothing held: no sum line, and the proposal is BOD.
  const plain = openSheet(lockedCharacter(), "trackers");
  plain.click('[data-actopen="rest"]');
  assert.equal(plain.$("[data-restsum]"), null);
  assert.equal(plain.$('[data-act="hp"]').value, String(Engine.statTable(lockedCharacter()).BOD.value));
  // No days of rest heals nothing, and the sum doesn't call 0 a day's healing.
  const zero = openSheet(held20b(lockedCharacter(), "advantages", "rapid-healing", 2), "trackers");
  zero.click('[data-actopen="rest"]');
  const days = zero.$('[data-act="days"]');
  days.focus(); days.value = "0"; days.dispatchEvent(new zero.window.Event("change", { bubbles: true }));
  assert.match(zero.$("[data-restsum]").textContent, new RegExp(`^BOD ${bod} × 3 \\(Rapid Healing\\) × 0 days = 0$`));
  assert.deepEqual([...app.errors, ...plain.errors, ...zero.errors], []);
});

test("P20b 9: Pain says where it came from, on Main, Trackers and paper", () => {
  const ch = held20b(lockedCharacter(), "disadvantages", "terminal-disease");
  const app = openSheet(ch, "main");
  assert.match(app.$("#main").textContent, /\+1 Lv from Terminal Disease/);
  const tab = openSheet(JSON.parse(JSON.stringify(ch)), "trackers");
  assert.match(tab.$("#main").textContent, /Terminal Disease add\w* \+1/);
  const filled = app.window.renderPrintView(ch);
  assert.match(filled, /Totals already include Pain Level 1 \(Terminal Disease\)\./, "paper doesn't name the trait beside the ladder");
  // Pain Tolerance takes it back: level 0, and the card says who.
  held20b(ch, "advantages", "pain-tolerance");
  const calm = openSheet(JSON.parse(JSON.stringify(ch)), "main");
  assert.match(calm.$("#main").textContent, /no penalties · \+1 Lv from Terminal Disease · −1 Lv Pain Tolerance/);
  assert.match(openSheet(JSON.parse(JSON.stringify(ch)), "trackers").$("#main").textContent, /Pain Tolerance takes 1 off: −1 Pain Level\./);
  assert.doesNotMatch(app.window.renderPrintView(ch), /Totals already include/, "Pain Tolerance takes it off the page");
  // The blank ladder's numbers read the data's bands (a mutant edit to the bands moves them).
  const blank = () => [...app.window.renderPrintView(null).matchAll(/<div class="p-hl"><b>([^<]*)<\/b>/g)].map(m => m[1]).join(" ");
  assert.equal(blank(), "0 0 &minus;1 &minus;1 &minus;1 &minus;2 &minus;2 &minus;2 &minus;3 &minus;3");
  app.window.eval("D.resources.healthLevels.painLevels[1].hlLostThreshold = 3");
  assert.equal(blank(), "0 0 0 &minus;1 &minus;1 &minus;2 &minus;2 &minus;2 &minus;3 &minus;3", "the numbers are a copy of the data");
  assert.deepEqual([...app.errors, ...calm.errors, ...tab.errors], []);
});

test("P21 11 (sheet): Speed Heal doubles one day, the sum line and the log say so, and one dose leaves your gear", () => {
  const ch = lockedCharacter();
  const hp = Engine.health(ch).total;
  ch.trackers.damage = hp - 1;
  ch.gear.push({ id: "speed-heal", qty: 2, notes: "" });
  const bod = Engine.statTable(ch).BOD.value;
  const app = openSheet(ch, "trackers");
  app.click('[data-actopen="rest"]');
  const days = app.$('[data-act="days"]');
  days.focus(); days.value = "3"; days.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  const speed = app.$('[data-act="speed"]');
  speed.checked = true; speed.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(app.$('[data-act="hp"]').value, String(bod * 4), "6 × 2 for the dosed day, + 6 + 6 reads 4 days' worth");
  const sum = app.$("[data-restsum]").textContent;
  assert.ok(sum.endsWith(`(Speed Heal doubles one day) = ${bod * 4}`), sum);
  assert.doesNotMatch(sum, /× 2 \(Speed Heal\) × 3 days/);
  // Nothing multiplies every day here: "BOD 5 a day × 3 days = 15, + 5 (Speed Heal doubles one day) = 20", not "BOD 5 = 5 a day".
  assert.equal(sum, `BOD ${bod} a day × 3 days = ${bod * 3}, + ${bod} (Speed Heal doubles one day) = ${bod * 4}`);
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.damage, Math.max(0, hp - 1 - bod * 4));
  assert.equal(activeChar(app).gear.find(g => g.id === "speed-heal").qty, 1, "one dose leaves your gear");
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Rested 3 days \(Speed Heal doubled one day\)/);
  assert.deepEqual(app.errors, []);
});

// ── W70: a custom row folds ─────────────────────────────────────────────

test("W70 (sheet): a custom row folds, opens and folds again, and saves nothing", () => {
  const ch = lockedCharacter();
  Engine.addLoadout(ch, "weapons", D.weapons[0].id);
  const own = (name, extra = {}) => Object.assign({ custom: true, name, type: "", damage: "", rof: "", capacity: "", ammo: "", features: "", notes: "", roundsSpent: 0 }, extra);
  ch.weapons.push(own("Grandad's Revolver", { type: "Pistol", damage: "2d6", rof: "S", capacity: "6", ammo: ".38", features: "Engraved" }),
    own("Zip Gun"), own(""));
  ch.armor.push({ custom: true, name: "Riot Plate", prot: "1d6", res: 2, integrity: 20, coverage: "light", integrityLoss: 0, notes: "", worn: false, scrapped: false, upgrades: [] });
  ch.gear.push({ custom: true, name: "Lockpicks", type: "Tools", notes: "" });
  const app = openSheet(ch, "loadout");
  const audit = () => activeChar(app).audit.length, shown = sel => { const el = app.$(sel); return !!el && !el.hidden; };

  // A named row reads folded, as a catalog line does: in the catalog's table, with no fields.
  for (const sel of ['[data-cell="weapons|1|name"]', '[data-cell="weapons|2|name"]', '[data-armorfield="0|name"]', '[data-cell="gear|0|name"]'])
    assert.equal(app.$(sel), null, `${sel} isn't folded`);
  const table = app.$("table.lo-weapons").textContent;
  for (const t of ["Grandad's Revolver", "Pistol", "2d6", "Engraved", ".38", "Zip Gun"]) assert.ok(table.includes(t), `the folded weapon doesn't show ${t}`);
  assert.match(app.$(".lo-armor").textContent, /Riot Plate/);
  assert.match(app.$(".lo-gear").textContent, /Lockpicks/);
  assert.match(app.$(".lo-gear").textContent, /Tools/);

  // A nameless row reads open, and Done waits for a name.
  assert.ok(app.$('[data-cell="weapons|3|name"]'), "the nameless weapon isn't open");
  assert.equal(shown('[data-lodone="weapons|3"]'), false, "Done is offered before the row has a name");

  // Edit opens a row, focus in its first field; Done folds it, focus on its Edit. Neither is saved.
  const before = audit(), rows = JSON.stringify(activeChar(app).weapons);
  for (const [kind, i, field] of [["weapons", 1, '[data-cell="weapons|1|name"]'], ["armor", 0, '[data-armorfield="0|name"]'], ["gear", 0, '[data-cell="gear|0|name"]']]) {
    app.click(`[data-loedit="${kind}|${i}"]`);
    assert.ok(app.$(field), `Edit didn't open the ${kind} row`);
    assert.equal(focused(app), app.$(field), `Edit didn't put focus in the ${kind} row's first field`);
    assert.ok(shown(`[data-lodone="${kind}|${i}"]`), `the open ${kind} row offers no Done`);
    app.click(`[data-lodone="${kind}|${i}"]`);
    assert.equal(app.$(field), null, `Done didn't fold the ${kind} row`);
    assert.equal(focused(app), app.$(`[data-loedit="${kind}|${i}"]`), `Done didn't put focus on the ${kind} row's Edit`);
  }
  assert.equal(audit(), before, "folding or opening a row wrote to the audit trail");
  assert.equal(JSON.stringify(activeChar(app).weapons), rows, "folding or opening a row saved something");

  // Naming the open row offers Done, and a re-render doesn't fold it under the player.
  const name = app.$('[data-cell="weapons|3|name"]');
  name.value = "Shiv"; name.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.ok(shown('[data-lodone="weapons|3"]'), "a named open row offers no Done");

  // "+ Custom weapon" adds a row that reads open, focus in it.
  app.click('[data-locustom="weapons"]');
  assert.ok(app.$('[data-cell="weapons|4|name"]'), "the new weapon doesn't read open");
  assert.equal(focused(app), app.$('[data-cell="weapons|4|name"]'), "focus isn't in the new weapon");
  assert.ok(app.$('[data-cell="weapons|3|name"]'), "a row named while open folded on the next render");
  app.click('[data-locustom="armor"]');
  assert.equal(focused(app), app.$('[data-armorfield="1|name"]'), "focus isn't in the new armor");
  app.click('[data-rowadd="gear"]');
  assert.equal(focused(app), app.$('[data-cell="gear|1|name"]'), "focus isn't in the new gear row");
  const plate = app.$('[data-armorfield="1|name"]');
  plate.focus(); plate.value = "Shield"; plate.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.ok(app.$('[data-armorfield="1|name"]'), "naming new armor folded it before Done");

  // Done straight from an armor field it hasn't left: one press keeps focus there, commits the edit once, and folds.
  const prot = app.$('[data-armorfield="1|prot"]');
  prot.focus(); prot.value = "1d8";
  const press = new app.window.MouseEvent("mousedown", { bubbles: true, cancelable: true });
  app.$('[data-lodone="armor|1"]').dispatchEvent(press);
  assert.ok(press.defaultPrevented, "pressing Done takes focus out of the field, so the change re-renders under the click");
  const was = audit();
  app.click('[data-lodone="armor|1"]');
  assert.equal(activeChar(app).armor[1].prot, "1d8", "Done dropped the edit it was pressed over");
  assert.equal(audit(), was + 1, "Done's edit isn't one logged change");
  assert.equal(app.$('[data-armorfield="1|name"]'), null, "Done didn't fold the armor in one press");

  // An undo puts back copies of the rows, so an open row reads folded after one, without errors.
  // Ken accepted this: an undo folds open custom rows, the way a reload does.
  app.click('[data-loedit="weapons|1"]');                       // the revolver
  const kept = JSON.stringify(activeChar(app).weapons);
  app.click('[data-fire="1|S"]');
  app.click("#undotoast [data-toastundo]");
  assert.equal(JSON.stringify(activeChar(app).weapons), kept, "the undo lost something from the weapons");
  assert.equal(app.$('[data-cell="weapons|1|name"]'), null, "an undo left a copied row open");
  assert.deepEqual(app.errors, []);

  // The open state follows the row, not its index.
  app.click('[data-loedit="weapons|2"]');                       // Zip Gun
  app.click('[data-lorm="weapons|1"]');                          // the revolver, above it
  assert.equal((app.$('[data-cell="weapons|1|name"]') || {}).value, "Zip Gun", "removing a row above closed the open one");

  // A reload folds every named row again.
  const again = openSheet(activeChar(app), "loadout");
  for (const sel of ['[data-cell="weapons|1|name"]', '[data-cell="weapons|2|name"]', '[data-armorfield="0|name"]', '[data-armorfield="1|name"]', '[data-cell="gear|0|name"]'])
    assert.equal(again.$(sel), null, `${sel} is open after a reload`);
  assert.ok(again.$('[data-cell="weapons|3|name"]'), "the nameless row folded on a reload");
  assert.deepEqual(app.errors, []);
  assert.deepEqual(again.errors, []);
});

// ── L1: a weapon's damage type, and the note on one the book doesn't type ──

test("L1 5 (sheet): a handgun's Loadout card says Ballistic, and a bow's says its type is the GM's call", () => {
  const ch = lockedCharacter();
  Engine.addLoadout(ch, "weapons", "cheapshot");
  Engine.addLoadout(ch, "weapons", "urban-recurve-bow");
  const bow = D.weapons.find(w => w.id === "urban-recurve-bow");
  assert.ok(bow.playerNote, "the bow has no playerNote");
  const app = openSheet(ch, "loadout");
  const rows = [...app.$$("table.lo-weapons tbody tr")].filter(r => r.querySelector("b"));
  const cheap = rows.find(r => /Cheapshot/.test(r.textContent));
  assert.equal(cheap.querySelector(".lo-sub").textContent, "Handguns · Ballistic");
  const card = (name) => { const r = rows.find(x => x.textContent.includes(name)); return r.textContent + (r.nextElementSibling && r.nextElementSibling.classList.contains("lo-modrow") ? r.nextElementSibling.textContent : ""); };
  assert.ok(card("Urban Recurve Bow").includes(bow.playerNote), "the bow's note isn't on its card");
  assert.ok(card("Urban Recurve Bow").includes(D.appCopy.unsettledLabel));
  assert.ok(!card("Cheapshot").includes(D.appCopy.unsettledLabel));
  assert.ok(!card("Cheapshot").includes(bow.playerNote));
  assert.equal(app.errors.length, 0);
  app.click('[data-sec="main"]');
  const m = app.$("#main").textContent;
  assert.ok(!m.includes(bow.playerNote) && !m.includes(D.appCopy.unsettledLabel), "Main shows the note");
});

// ── L2: a custom weapon reads like the catalog's ────────────────────────

test("L2 8 (sheet): a typed custom weapon's folded row on Loadout reads like a catalog row", () => {
  const app = openSheet(l2Character(l2Typed), "loadout");
  const zip = rowOf(app, 1), cheap = rowOf(app, 0);
  assert.ok(zip && cheap, "the weapon rows aren't found by their index");
  assert.equal(zip.querySelector(".lo-sub").textContent, "Handguns · Ballistic");
  const [name, attack, damage, range] = cellsOf(zip);
  assert.match(name, /^Zip gun/);
  assert.match(attack, /^1d10 \+ 8/);
  assert.match(attack, /\+1 ACC on Single/);
  assert.equal(damage, "8BOD+3");
  assert.equal(range, "Short");
  // The catalog row beside it reads the same attack, and keeps the catalog's own range word.
  assert.match(cellsOf(cheap)[1], /^1d10 \+ 8/);
  assert.equal(cellsOf(cheap)[3], "Low");
  // An untyped one has no attack and says so.
  const bare = openSheet(l2Character(), "loadout");
  assert.equal(cellsOf(rowOf(bare, 1))[1], "—");
  assert.deepEqual([...app.errors, ...bare.errors], []);
});

test("L2 9 (sheet): Main and the print sheet show a typed custom weapon's attack and range", () => {
  const ch = l2Character(l2Typed);
  const app = openSheet(ch, "main");
  const row = app.$$("#main table.ref tbody tr").find(tr => /Zip gun/.test(tr.textContent));
  assert.ok(row, "Main has no row for the Zip gun");
  assert.match(cellsOf(row)[1], /^1d10 \+ 8/);
  assert.match(cellsOf(row)[2], /^8/);
  const page = app.window.renderPrintView(ch);
  const tr = page.split('<div class="p-page ')[3].split("<tr>").find(r => /Zip gun/.test(r));
  assert.ok(tr, "the printed sheet has no row for the Zip gun");
  assert.match(tr, /1d10\+8 \(\+1 ACC\)/);
  assert.match(tr, />Short</);
  // The old type text names a printed row only while there's no type.
  const old = l2Character({ type: "pistol" });
  assert.match(app.window.renderPrintView(old), /Zip gun · pistol/);
  assert.doesNotMatch(app.window.renderPrintView(l2Character({ type: "pistol", category: "handguns" })), /Zip gun · pistol/);
  assert.deepEqual(app.errors, []);
});

test("L2 10 (sheet): each pick on an open custom weapon is one undoable action, and a saved type shows until a type is picked", () => {
  const app = openSheet(l2Character({ type: "pistol" }), "loadout");
  const audit = () => activeChar(app).audit;
  app.click('[data-loedit="weapons|1"]');
  const open = () => rowOf(app, 1);
  assert.ok(open().querySelector('[data-cell="weapons|1|name"]'), "Edit didn't open the row");
  assert.equal(open().querySelector('[data-cell="weapons|1|type"]'), null, "the old type is still a typed cell");
  assert.match(open().querySelector("[data-weapontypehint]").textContent, /pistol/);
  // Typing is not audited.
  const before = audit().length;
  type(app, '[data-cell="weapons|1|name"]', "Zip gunner");
  assert.equal(audit().length, before, "a keystroke was audited");
  type(app, '[data-cell="weapons|1|name"]', "Zip gun");
  // Picking a type: one entry, the row stays open, focus stays on the control, the hint goes.
  const pick = (field, value) => {
    const el = open().querySelector(`[data-weaponpick="1|${field}"]`);
    el.focus(); el.value = value; el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  };
  pick("category", "handguns");
  assert.equal((app.window.document.activeElement.dataset || {}).weaponpick, "1|category", "a pick moved focus off the Type control");
  const last = audit().at(-1);
  assert.equal(audit().length, before + 1);
  assert.match(last.label, /Zip gun/);
  assert.match(last.label, /Handguns/);
  assert.equal(activeChar(app).weapons[1].category, "handguns");
  assert.equal(activeChar(app).weapons[1].type, "pistol", "a pick cleared the saved type");
  assert.ok(open().querySelector('[data-cell="weapons|1|name"]'), "the pick folded the row");
  assert.equal(open().querySelector("[data-weapontypehint]"), null, "the hint stayed after a type was picked");
  // Undo takes the type back (the row folds, as W70 recorded) and the saved type shows again.
  app.click("#undotoast [data-toastundo]");
  assert.equal(audit().length, before, "undo left the audit entry");
  assert.ok(!Object.hasOwn(activeChar(app).weapons[1], "category"), "undo left the type");
  assert.equal(activeChar(app).weapons[1].type, "pistol");
  app.click('[data-loedit="weapons|1"]');
  assert.match(open().querySelector("[data-weapontypehint]").textContent, /pistol/);
  pick("category", "handguns");
  // Damage type, range, ACC.
  pick("damageType", "blade");
  pick("range", "Long");
  assert.equal(activeChar(app).weapons[1].damageType, "blade");
  assert.equal(activeChar(app).weapons[1].range, "Long");
  const acc = open().querySelector('[data-weaponpick="1|acc"]');
  acc.focus(); acc.value = "2"; acc.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(activeChar(app).weapons[1].acc, 2);
  assert.match(audit().at(-1).label, /ACC/);
  assert.ok(open().querySelector('[data-cell="weapons|1|name"]'), "a pick folded the row");
  // A refused ACC stores nothing and says why.
  const n = audit().length;
  const acc2 = open().querySelector('[data-weaponpick="1|acc"]');
  acc2.focus(); acc2.value = "-1"; acc2.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(activeChar(app).weapons[1].acc, 2, "a refused ACC was stored");
  assert.equal(audit().length, n);
  assert.match(app.$("#undotoast").textContent, /ACC is a whole number, 0 or more/, "a refused ACC gave no reason");
  assert.deepEqual(app.errors, []);
});

// ---- O1: Sanity on the sheet (W134). ----
function sanSubject(emp = 7, loss = 0) {
  const ch = lockedCharacter();
  ch.identity.archetype = "professional";
  ch.stats.EMP.base = emp;
  ch.trackers.san.loss = loss;
  return ch;
}
const conds = app => [...activeChar(app).trackers.conditions.map(c => c.id)].sort();

test("O1 11: one press of a break is one commit and one Undo", () => {
  const app = openSheet(sanSubject(7, 0), "trackers");
  const before = activeChar(app).audit.length;
  app.click('[data-actopen="sanbreak"]');
  assert.match(app.$('[data-actpanel="sanbreak"]').textContent, /Roll 70% or under/);
  assert.equal(app.$("[data-actapply]").disabled, true, "nothing chosen yet");
  const major = app.$('[data-act="sev"][value="major"]'); major.focus(); major.click();
  assert.equal(app.window.document.activeElement.value, "major", "choosing a severity keeps focus on that radio");
  setField(app, '[data-act="source"]', "the Ghoul");
  app.click("[data-actapply]");
  const ch = activeChar(app);
  assert.equal(ch.audit.length, before + 1, "one commit");
  assert.equal(ch.trackers.san.loss, 10);
  assert.deepEqual(conds(app), ["frightened"]);
  assert.equal(ch.trackers.conditions[0].note, "of the Ghoul");
  assert.equal(ch.audit[ch.audit.length - 1].label, "SAN Breaker Check: Major, −10 SAN, Frightened (of the Ghoul)");
  assert.equal(app.window.document.activeElement.dataset.actopen, "sanbreak", "focus returns to the button that opened it");
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.san.loss, 0);
  assert.deepEqual(conds(app), []);
  assert.deepEqual(app.errors, []);
});

test("O1 11b: Major with no source is Disoriented; on the floor the SAN stops and the Condition lands; Stunned already held is skipped", () => {
  const nosrc = openSheet(sanSubject(7, 0), "trackers");
  nosrc.click('[data-actopen="sanbreak"]'); nosrc.click('[data-act="sev"][value="major"]');
  const here = nosrc.$('[data-act="srcHere"]'); here.checked = false; here.dispatchEvent(new nosrc.window.Event("change", { bubbles: true }));
  nosrc.click("[data-actapply]");
  assert.deepEqual(conds(nosrc), ["disoriented"]);
  const floor = openSheet(sanSubject(7, 60), "trackers");
  assert.match(floor.$("[data-sanfloor]").textContent, /SAN never drops below 10%/);
  assert.equal(floor.$('[data-san="1"]').disabled, true, "+1 loss stops at the floor");
  floor.click('[data-actopen="sanbreak"]'); floor.click('[data-act="sev"][value="minor"]'); floor.click("[data-actapply]");
  assert.equal(activeChar(floor).trackers.san.loss, 60);
  assert.deepEqual(conds(floor), ["disoriented"]);
  assert.match(activeChar(floor).audit.at(-1).label, /on the floor, Disoriented/);
  const held = sanSubject(7, 0); held.trackers.conditions.push({ id: "stunned" });
  const h = openSheet(held, "trackers");
  h.click('[data-actopen="sanbreak"]'); h.click('[data-act="sev"][value="severe"]'); h.click("[data-actapply]");
  assert.deepEqual(conds(h), ["frightened", "stunned"]);
  assert.equal(activeChar(h).trackers.san.loss, 20);
  assert.deepEqual([...nosrc.errors, ...floor.errors, ...h.errors], []);
});

test("O1 12: Recover with a carried Mindscape Visor ticks VR therapy and names it", () => {
  const ch = sanSubject(7, 30); ch.gear.push({ id: "mindscape-visor", qty: 1, notes: "" });
  const app = openSheet(ch, "trackers");
  app.click('[data-actopen="sanrest"]');
  const panel = () => app.$('[data-actpanel="sanrest"]').textContent;
  assert.match(panel(), /VR therapy \(your Mindscape Visor\)/);
  assert.equal(app.$('[data-act="vr"]').checked, true);
  setField(app, '[data-act="days"]', "2");
  assert.equal(app.$('[data-act="san"]').value, "20", "5 a day, doubled, two days");
  setField(app, '[data-act="san"]', "200");
  assert.equal(app.$('[data-act="san"]').value, "20", "typing past the proposal is clamped, and the field shows the clamp");
  setField(app, '[data-act="san"]', "5");
  assert.equal(app.$('[data-act="san"]').value, "5", "editable down");
  setField(app, '[data-act="san"]', "20");
  app.click("[data-actapply]");
  assert.equal(activeChar(app).trackers.san.loss, 10);
  assert.equal(activeChar(app).audit.at(-1).label, "Recovered 2 days (VR therapy): +20 SAN");
  assert.equal(activeChar(app).gear[0].qty, 1, "the visor is never used up");
  const bare = openSheet(sanSubject(7, 30), "trackers");
  bare.click('[data-actopen="sanrest"]');
  assert.equal(bare.$('[data-act="vr"]').checked, false);
  setField(bare, '[data-act="days"]', "3");
  bare.click("[data-actapply]");
  assert.equal(activeChar(bare).trackers.san.loss, 15);
  const none = openSheet(sanSubject(7, 0), "trackers");
  none.click('[data-actopen="sanrest"]');
  assert.equal(none.$("[data-actapply]").disabled, true);
  assert.match(none.$('[data-actpanel="sanrest"]').textContent, /No SAN is lost/);
  assert.deepEqual([...app.errors, ...bare.errors, ...none.errors], []);
});

test("O1 13: the band line shows while it applies; danger follows the band, not half the maximum", () => {
  const at = (emp, loss) => openSheet(sanSubject(emp, loss), "trackers");
  const plain = at(9, 0);                                            // 90, no band
  assert.equal(plain.$("[data-sanband]"), null);
  assert.equal(plain.$(".vpill.san.danger"), null);
  const mid = at(9, 45);                                             // 45: under half of 90, but only just a band
  assert.match(mid.$("[data-sanband]").textContent, /[-−]1 to WILL Essence checks against fear/);
  assert.ok(mid.$(".vpill.san.danger"), "danger from the band");
  const half = at(9, 40);                                            // 50: half of 90 is 45, so the old rule said fine, the book says no effect
  assert.equal(half.$("[data-sanband]"), null);
  assert.equal(half.$(".vpill.san.danger"), null);
  const deep = at(7, 55);                                            // 15: Minor Insanity 2, shown and never held
  assert.match(deep.$("[data-sanband]").textContent, /Minor Insanity, rank 2/);
  assert.equal(activeChar(deep).disadvantages.length, 0, "a band holds no Disadvantage");
  assert.equal(Engine.sanState(activeChar(deep)).max, 70, "and lowers no maximum");
  assert.deepEqual([...plain.errors, ...mid.errors, ...half.errors, ...deep.errors], []);
});

// Ken's playtest, 2026-12-19: the card is a button and a term is a button, so a band whose text names WILL split the card at the
// word, and the rest of its line fell loose into the grid. Every band names WILL, so this was every character under 50 SAN.
test("O1 13b: Main's Sanity card holds its whole band line, and nothing falls loose into the card row", () => {
  for (const [emp, loss] of [[9, 45], [7, 50], [7, 55]]) {          // 45 (against fear), 20 (Minor Insanity 1), 15 (Minor Insanity 2)
    const app = openSheet(sanSubject(emp, loss), "main");
    const card = app.$('#main .cond-grid [data-vpop="san"]');
    const band = Engine.sanState(activeChar(app)).band;
    assert.ok(band, `SAN ${100 - loss} sits in a band`);
    assert.ok(card.querySelector("[data-sanband]"), "the band line is inside the card");
    assert.ok(card.textContent.replace(/\s+/g, " ").includes(band.text), `the card reads the whole band: ${band.text}`);
    assert.equal(card.querySelector("button, a"), null, "a card that opens a popover holds nothing else that opens");
    const loose = [...app.$("#main .cond-grid").childNodes].filter(n => n.nodeType === 1 ? !n.matches(".cond, .vital-verbs") : n.textContent.trim());
    assert.deepEqual(loose.map(n => n.textContent.trim().slice(0, 40)), [], "every child of the card row is a card or the verbs");
    // Ken, 2026-12-19: the card carries the band alone; Minor Insanity's paragraph and the WILL link are the popover's.
    const mi = D.sanityRules.minorInsanityText;
    assert.ok(!card.textContent.includes(mi), "the card leaves Minor Insanity's paragraph to the popover");
    app.click('#main .cond-grid [data-vpop="san"]');
    const pop = app.$("#vpop [data-sanband]");
    assert.ok(pop, "the card opens the Sanity popover with the band line");
    assert.equal(pop.textContent.includes(mi), !!band.minorInsanity, "the popover reads Minor Insanity's paragraph while the band holds it");
    assert.ok([...pop.querySelectorAll("button.term")].some(t => t.textContent === "WILL"), "and links WILL");
    assert.deepEqual(app.errors, []);
  }
});

test("O1 14: the stepper's field shows what shows, and a typed loss past the floor stops there", () => {
  const app = openSheet(sanSubject(7, 200), "trackers");
  assert.equal(app.$("[data-sanset]").value, "60");
  setField(app, "[data-sanset]", "500");
  assert.equal(activeChar(app).trackers.san.loss, 60);
  assert.match(activeChar(app).audit.at(-1).label, /Set SAN loss → 60/);
  assert.deepEqual(app.errors, []);
});

test("O1 15: entering a band moves its line once; Undo and a recovery never do", () => {
  const app = openSheet(sanSubject(9, 40), "trackers");               // 50: no band
  assert.equal(app.$("[data-sanband]"), null);
  app.click('[data-actopen="sanbreak"]'); app.click('[data-act="sev"][value="minor"]'); app.click("[data-actapply]");
  assert.ok(app.$(".sanband.sanbandin"), "the band line took the beat as the loss entered it");
  assert.equal(app.$(".vpill.hp.struck, .big.struck"), null, "a SAN loss is not a hit on the HP readouts");
  app.click('[data-san="1"]');                                         // 44: the same band, no second beat
  assert.equal(app.$(".sanband.sanbandin"), null);
  app.click('[data-san="-1"]');
  assert.equal(app.$(".sanband.sanbandin"), null, "a recovery never beats");
  app.click("[data-toastundo]");
  assert.equal(app.$(".sanband.sanbandin"), null, "Undo never beats");
  assert.deepEqual(app.errors, []);
});

// ── Q4: what that hit did, and labels that agree (PT7, PT9, PT13) ─────

const hitText = app => app.$("[data-hitpanel]").textContent.replace(/\s+/g, " ");
const afterBlock = app => { const el = app.$("[data-hitafter]"); return el ? el.textContent.replace(/\s+/g, " ") : null; };

test("Q4: Take a hit's last block says what Apply will leave", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  assert.equal(afterBlock(app), null, "a block with no hit to read");
  setHit(app, "damage", "20");
  assert.match(afterBlock(app), /After this hit: 5 \/ 25 HP · Pain Level 1 \(−1 skill/);
  assert.doesNotMatch(afterBlock(app), /Unconscious/, "a Shock Check not yet marked adds its Conditions");
  setHit(app, "shock", "fail");
  const bleeding = app.$('[data-hitcond="bleeding"]');
  assert.ok(bleeding, "no Bleeding box");
  bleeding.checked = true; bleeding.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.match(afterBlock(app), /Unconscious, Prone, Bleeding/);
  assert.equal(activeChar(app).trackers.damage, 0, "something was written before Apply");
  assert.deepEqual(activeChar(app).trackers.conditions, [], "a Condition was written before Apply");
  assert.deepEqual(app.errors, []);
});

test("Q4: a Condition that adds Pain moves the preview's Pain", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "10"); setHit(app, "damageType", "energy");
  assert.match(afterBlock(app), /Pain Level 1 /);
  const ag = app.$('[data-hitcond="agonized"]');
  assert.ok(ag, "no Agonized box on a 10 Energy hit");
  ag.checked = true; ag.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.match(afterBlock(app), /Pain Level 2 /, "the band alone says 1; the Condition adds one");
  assert.deepEqual(app.errors, []);
});

test("Q4: a hit's toast and its Activity Log line say what it did", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "20"); setHit(app, "shock", "fail");
  const bleeding = app.$('[data-hitcond="bleeding"]');
  bleeding.checked = true; bleeding.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  app.click("[data-hitapply]");
  const want = "Hit: 20 Ballistic → 20 through · −20 HP · Pain 1 · Unconscious, Prone, Bleeding · Shock Check failed";
  assert.equal(activeChar(app).audit.at(-1).label, want);
  const msg = app.$("#undotoast .toast-msg");
  assert.equal(msg.textContent, want);
  assert.ok(msg.classList.contains("wrap"), "the toast cuts a long hit at the edge of a phone");
  app.click("[data-toastundo]");
  const undone = app.$("#undotoast .toast-msg");
  assert.equal(undone.textContent, "Undone: " + want);
  assert.ok(undone.classList.contains("wrap"), "the Undone toast cuts the hit");
  app.click('[data-sec="progression"]');
  assert.deepEqual(app.errors, []);
});

test("Q4: the Activity Log shows the hit's outcome", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "20"); setHit(app, "shock", "pass");
  app.click("[data-hitapply]");
  app.click('[data-sec="progression"]');
  assert.match(app.$("#main").textContent, /Hit: 20 Ballistic → 20 through · −20 HP · Pain 1/);
  assert.deepEqual(app.errors, []);
});

test("Q4: a hit that changes nothing reads as it did", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "0");
  assert.equal(afterBlock(app), null, "a hit that changes nothing drew a last block");
  assert.doesNotMatch(hitText(app), /After this hit/);
  // A hit that changes nothing records no action, so there's no log line; its label is what an Undo toast would read.
  assert.equal(app.window.eval('hitLabel(Engine.resolveHit(S.ch, hitInput(S.hit)))'), "Hit: 0 Ballistic → 0 through");
  const n = activeChar(app).audit.length;
  app.click("[data-hitapply]");
  assert.equal(activeChar(app).audit.length, n, "a hit that changes nothing recorded an action");
  assert.deepEqual(app.errors, []);
});

test("Q4: Sanity's buttons say Regain 1 and Lose 1, and the log agrees", () => {
  const ch = lockedCharacter(); ch.trackers.san.loss = 10;
  const app = openSheet(ch, "trackers");
  assert.equal(app.$('[data-san="1"]').textContent, "Lose 1");
  assert.equal(app.$('[data-san="-1"]').textContent, "Regain 1");
  app.click('[data-san="1"]');
  assert.equal(activeChar(app).trackers.san.loss, 11);
  assert.equal(activeChar(app).audit.at(-1).label, "Lose 1 Sanity");
  app.click('[data-san="-1"]');
  assert.equal(activeChar(app).trackers.san.loss, 10);
  assert.equal(activeChar(app).audit.at(-1).label, "Regain 1 Sanity");
  // The popover draws the same function.
  app.click('[data-sec="main"]');
  app.click('[data-vpop="san"]');
  assert.equal(app.$('#vpop [data-san="1"]').textContent, "Lose 1");
  app.click('#vpop [data-san="1"]');
  assert.equal(activeChar(app).audit.at(-1).label, "Lose 1 Sanity");
  assert.deepEqual(app.errors, []);
});

test("Q4: Main's Pain card says DOWN when Health does", () => {
  const ch = lockedCharacter(); ch.trackers.damage = 25;
  const app = openSheet(ch, "main");
  const card = app.$('.cond[data-vpop="pain"] .big');
  assert.ok(card, "no Pain card on Main");
  assert.equal(card.textContent.trim(), "DOWN");
  const mid = lockedCharacter(); mid.trackers.damage = 10;
  assert.match(openSheet(mid, "main").$('.cond[data-vpop="pain"] .big').textContent, /Lv 1/);
});

test("Q4: every HP readout takes Pain's tone", () => {
  // The six readouts that draw HP (the GM's seat copy draws the sheet with these same functions).
  let cls = {};   // each readout's classes, from the last tone() call: the down case reads them
  const tone = (damage, mod) => {
    const ch = lockedCharacter(); ch.trackers.damage = damage; if (mod) mod(ch);
    const out = {}; cls = {};
    const take = (k, el) => { cls[k] = el.classList; out[k] = el.classList.contains("hurt"); };
    const tabs = openSheet(ch, "trackers");
    take("pill", tabs.$(".vpill.hp"));
    take("trk", tabs.$(".trk .big"));
    const pin = tabs.$('#vdrawer [data-vpop="hp"] .v');
    assert.ok(pin, "no HP row in the pinned panel");
    take("row", pin);
    tabs.click('[data-vpop="hp"]');
    take("pop", tabs.$(".pop-now .big"));
    tabs.click("[data-pophit]");
    take("hit", tabs.$(".hit-now .big"));
    const main = openSheet(ch, "main");
    take("main", main.$(".cond.hp, .cond.hp.danger"));
    return out;
  };
  const hurt = tone(10);
  for (const [k, v] of Object.entries(hurt)) assert.equal(v, true, `${k} didn't turn at Pain 1`);
  const calm = tone(4);
  for (const [k, v] of Object.entries(calm)) assert.notEqual(v, true, `${k} turned at Pain 0`);
  const down = tone(25);
  for (const [k, v] of Object.entries(down)) assert.notEqual(v, true, `${k} turned when DOWN`);
  // DOWN keeps today's classes (example 8): the pill and Main's card danger, the pinned row over, the rest bad.
  const downCls = { pill: "danger", row: "over", main: "danger", pop: "bad", trk: "bad", hit: "bad" };
  for (const [k, c] of Object.entries(downCls)) assert.ok(cls[k].contains(c), `${k} lost its down class (${c}) at DOWN`);
  const ago = tone(0, ch => ch.trackers.conditions.push({ id: "agonized" }));
  for (const [k, v] of Object.entries(ago)) assert.notEqual(v, true, `${k} turned for Agonized at full HP (QQ26)`);
});

test("Q4 review: a hit on someone already DOWN says its past zero, and nothing about HP or DOWN or Pain", () => {
  const ch = lockedCharacter(); ch.trackers.damage = 25;
  const app = openSheet(ch, "trackers");
  app.click("[data-hitopen]");
  setHit(app, "damage", "10"); setHit(app, "atZero", "fail");
  assert.match(afterBlock(app), /After this hit: DOWN · 10 past zero · Dying/);
  app.click("[data-hitapply]");
  assert.equal(activeChar(app).audit.at(-1).label, "Hit: 10 Ballistic → 10 through · 10 past zero · Dying · check at zero failed");
  // Ken (PR #438): a hit on someone already DOWN says its past zero, in the sheet's own words, in the panel and the log.
  // Past zero alone (the check not yet answered, so no Condition yet) is still a change: `changed` can't rest on Dying.
  const ch3 = lockedCharacter(); ch3.trackers.damage = 25;
  const app3 = openSheet(ch3, "trackers");
  const o3 = app3.window.eval('hitOutcome(S.ch, { damage: "10", damageType: "ballistic", category: "regular" }, {})');
  assert.equal(o3.added.length, 0);
  assert.equal(o3.changed, true, "a hit on someone already DOWN, with nothing else changed, reads as no change");
  // A hit that takes the last HP says DOWN once, with the HP it took and no Pain beside it.
  const app2 = openSheet(lockedCharacter(), "trackers");
  app2.click("[data-hitopen]");
  setHit(app2, "damage", "25"); setHit(app2, "atZero", "fail");
  app2.click("[data-hitapply]");
  assert.match(activeChar(app2).audit.at(-1).label, /^Hit: 25 Ballistic → 25 through · −25 HP · DOWN(?! · Pain)/);
  assert.deepEqual([...app.errors, ...app2.errors, ...app3.errors], []);
});

test("Q4 review: a body-part Condition in the words is named where it landed, as its checkbox is", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click("[data-hitopen]");
  setHit(app, "category", "massive"); setHit(app, "damage", "10"); setHit(app, "location", "left-arm");
  const box = app.$('[data-hitcond="injured"]');
  assert.ok(box, "no Injured box on a Massive hit");
  assert.match(box.closest("label").textContent, /Injured \(left arm\)/);
  box.checked = true; box.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.match(afterBlock(app), /Injured \(left arm\)/);
  app.click("[data-hitapply]");
  assert.match(activeChar(app).audit.at(-1).label, /· Injured \(left arm\)/);
  assert.deepEqual(app.errors, []);
});

test("Q4: hitOutcome is total: a hit that doesn't resolve is null, a hostile one never throws, an unknown Condition is left out", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  const run = js => app.window.eval(js);
  assert.equal(run('hitOutcome(S.ch, { damage: "10", damageType: "nope", category: "regular" }, {})'), null, "an unknown damage type");
  assert.equal(run('hitOutcome(S.ch, { damage: "", damageType: "ballistic", category: "regular" }, {})'), null, "no damage");
  assert.doesNotThrow(() => run('hitOutcome(S.ch, { damage: NaN, damageType: "ballistic", category: "regular" }, { conditions: ["no-such-condition", null, 5] })'));
  assert.doesNotThrow(() => run('(() => { const c = clone(S.ch); c.trackers.conditions.push({ id: "no-such-condition" }, null); c.trackers.damage = NaN; return hitOutcome(c, { damage: "5", damageType: "ballistic", category: "regular" }, { shock: "fail", conditions: ["no-such-condition"] }); })()'));
  const words = run(`(() => { const real = Engine.applyHit; Engine.applyHit = (c, i, ch) => { const r = real(c, i, ch); r.added = ["no-such-condition", "bleeding"]; return r; };
    try { return hitOutcomeWords(hitOutcome(S.ch, { damage: "20", damageType: "ballistic", category: "regular" }, {})); } finally { Engine.applyHit = real; } })()`);
  assert.match(words, /Bleeding/);
  assert.doesNotMatch(words, /undefined|no-such/);
  assert.deepEqual(app.errors, []);
});

// ── Q11 (PT23): Mend Flesh says its amount isn't settled, everywhere it's drawn ──

test("Q11 (PT23): Mend Flesh says its amount isn't settled, everywhere it's drawn", () => {
  const note = D.spells.find(s => s.id === "mend-flesh").playerNote;
  assert.ok(note && !/\bF\d+\b|flag/i.test(note), "the note is missing, or names a flag");
  const noteRx = new RegExp(note.slice(0, 30));
  const ch = lockedCharacter();
  ch.panelData.grimoire = [{ spellId: "mend-flesh", stage: "known", notes: "" }];
  const sp = Engine.grimoire(ch).spellPower;
  assert.ok(sp && typeof sp.value === "number", "the test character has no Spell Power");
  // The Grimoire card, and the sheet's picker.
  const app = openSheet(ch, "character");
  const card = app.$$("#main details.spell").find(d => /Mend Flesh/.test(d.textContent));
  assert.ok(card.querySelector(".spell-body .flag"), "the Grimoire card's body has no note");
  assert.match(card.querySelector(".spell-body .flag").textContent, /Not settled yet/);
  assert.match(card.querySelector(".spell-body .flag").textContent, noteRx);
  assert.equal(card.querySelector(".eff abbr.sp-abbr").title, `SP is your Spell Power: ${sp.value}.`, "SP isn't glossed");
  app.click('[data-spellpickopen="sheet"]');
  search(app, "mend flesh");
  const row = app.$("#modal .book-results tbody tr");
  assert.match(row.querySelector(".flag").textContent, noteRx, "the sheet picker's row has no note");
  assert.equal(row.querySelector("abbr.sp-abbr").title, `SP is your Spell Power: ${sp.value}.`);
  // The wizard's picker and its chosen list.
  const wiz = arcanistOnCP(c => { c.archetypeChoices.rolls.startingSpells = 3; });
  wiz.click('[data-step="disc|evocation|1"]');                       // Evocation 2 opens the Standard tier
  const wsp = Engine.grimoire(draft(wiz)).spellPower;                  // read after the rank: it moves the Spell Power
  wiz.click('[data-spellpickopen="wizard"]');
  search(wiz, "mend flesh");
  assert.match(wiz.$("#modal .book-results tbody tr .flag").textContent, noteRx, "the wizard picker's row has no note");
  wiz.click('#modal [data-startadd="mend-flesh"]');
  wiz.$("#modal").dispatchEvent(new wiz.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const picked = wiz.$$("#main .pick.selected").find(p => /Mend Flesh/.test(p.textContent));
  assert.match(picked.querySelector(".flag").textContent, noteRx, "the wizard's chosen list has no note");
  assert.ok(wsp && typeof wsp.value === "number", "the wizard's Arcanist has no Spell Power");
  assert.equal(picked.querySelector("abbr.sp-abbr").title, `SP is your Spell Power: ${wsp.value}.`, "SP isn't glossed in the wizard's list");
  // Field Suture patch holds it: Loadout and the equipment catalog show the note, with no gloss (QQ59).
  const lo = openSheet(lockedCharacter(), "loadout");
  pickFromCatalog(lo, "gear", "field-suture-patch").click();
  assert.match(lo.$("#modal [data-catrow='field-suture-patch'] .flag").textContent, noteRx, "the catalog's row has no note");
  assert.equal(lo.$("#modal [data-catrow='field-suture-patch'] abbr"), null, "SP is glossed on gear");
  lo.$("#modal").dispatchEvent(new lo.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.match(lo.$("#main").textContent, noteRx, "Loadout's held-spell line has no note");
  assert.equal(lo.$$("#main .lo-sub abbr").length, 0, "SP is glossed on gear");
  assert.deepEqual([...app.errors, ...wiz.errors, ...lo.errors], []);
});

// ── AE3 (Decision 340): the cast panel ──────────────────────────────────

const castOf = app => activeChar(app);
const spentOf = app => castOf(app).trackers.panel["tol-spent"].value;

test("AE3: Cast records a Rupture: TOL, the log and one Undo", () => {
  const app = openSheet(castFixture(["firebolt"], 3), "character");
  app.click('[data-castopen="0"]');
  assert.equal(app.$("#modal").open, true, "Cast didn't open the panel");
  assert.match(app.$("#modal-title").textContent, /Cast Firebolt/);
  assert.match(app.$("[data-castroll]").textContent, /Roll 3d10 · TN 8 · need 2/);
  assert.equal(app.$("#modal [data-castapply]").disabled, true, "Apply waited for nothing");
  assert.match(app.$("[data-castwhyfoot]").textContent, /Type the Hits and Duds you rolled/);
  setCast(app, "hits", "1"); setCast(app, "duds", "3");
  assert.match(app.$("[data-castout]").textContent, /Rupture 2: TOL 3 → 1/);
  app.click("#modal [data-castapply]");
  assert.equal(app.$("#modal").open, false);
  assert.equal(spentOf(app), 2, "the Rupture didn't spend TOL");
  assert.equal(castOf(app).audit.at(-1).label, "Firebolt: Rupture 2 · TOL −2");
  assert.match(app.$("#undotoast").textContent, /Firebolt: Rupture 2 · TOL −2/);
  assert.equal(app.window.document.activeElement, app.$('[data-castopen="0"]'), "focus didn't go back to Cast");
  app.click("[data-toastundo]");
  assert.equal(spentOf(app), 0, "one Undo left TOL spent");
  assert.deepEqual(app.errors, []);
});

test("AE3: one Undo takes back the TOL, the count and the hold together", () => {
  const app = openSheet(castFixture([ownSpell(), "fog-shroud"], 3), "character");
  const snap = () => JSON.stringify(Object.assign({}, castOf(app), { meta: null, audit: null }));
  const before = snap();
  app.click('[data-castopen="1"]');
  setCast(app, "hits", "2"); setCast(app, "duds", "0");
  assert.equal(app.$('#modal [data-cast="hold"]').checked, true, "Hold it isn't ticked when it can be held");
  app.click("#modal [data-castapply]");
  assert.equal(castOf(app).trackers.heldSpells.join(), "fog-shroud");
  assert.equal(castOf(app).audit.at(-1).label, "Fog Shroud: Manifest · held");
  app.click("[data-toastundo]");
  assert.equal(snap(), before);
  // An own row's count rides the same commit, and a Rupture sets it back, with the TOL, in one Undo.
  app.click('[data-castopen="0"]');
  setCast(app, "hits", "2"); setCast(app, "duds", "0");
  assert.match(app.$("[data-castcount]").textContent, /Ember Lash: 4 of 20 after this/);
  app.click("#modal [data-castapply]");
  assert.equal(castOf(app).panelData.grimoire[0].casts, 4);
  assert.equal(castOf(app).audit.at(-1).label, "Ember Lash: Manifest · 4 of 20");
  app.click('[data-castopen="0"]');
  setCast(app, "hits", "0"); setCast(app, "duds", "2");
  app.click("#modal [data-castapply]");
  assert.deepEqual([castOf(app).panelData.grimoire[0].casts, spentOf(app)], [3, 2]);
  assert.equal(castOf(app).audit.at(-1).label, "Ember Lash: Rupture 2 · TOL −2 · 3 of 20");
  app.click("[data-toastundo]");
  assert.deepEqual([castOf(app).panelData.grimoire[0].casts, spentOf(app)], [4, 0], "one Undo left the TOL or the count behind");
  assert.deepEqual(app.errors, []);
});

test("AE3: a cast that moves nothing says Done and writes nothing", () => {
  const app = openSheet(castFixture(["firebolt"], 3), "character");
  const audit = castOf(app).audit.length;
  app.click('[data-castopen="0"]');
  setCast(app, "hits", "2"); setCast(app, "duds", "0");
  assert.match(app.$("[data-castout]").textContent, /Manifest/);
  assert.equal(app.$("#modal [data-castapply]").textContent, "Done");
  app.click("#modal [data-castapply]");
  assert.equal(app.$("#modal").open, false);
  assert.equal(castOf(app).audit.length, audit, "a cast that moved nothing wrote a log line");
  assert.equal(app.$("#undotoast .toast-msg").textContent, "Firebolt: Manifest · 4 (SP Damage)", "Decision 398: it says so");
  assert.deepEqual(app.errors, []);
});

test("AE3: a Cascade stays in the dialog on the GM's instruction", () => {
  const app = openSheet(castFixture(["firebolt"], 1), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "hits", "0"); setCast(app, "duds", "3");
  assert.match(app.$("[data-castout]").textContent, /Rupture 3: TOL 1 → −2\. A Cascade follows\./);
  app.click("#modal [data-castapply]");
  assert.equal(app.$("#modal").open, true, "the dialog closed on a Cascade");
  assert.equal(spentOf(app), 5, "TOL 1 left, and a Rupture of 3 spends it all and two past");
  assert.equal(castOf(app).audit.at(-1).label, "Firebolt: Cascade (Rupture 3) · TOL −3");
  assert.match(app.$("#modal").textContent, /Roll a d10, add 3 \(your Rupture\), and tell your GM the total/);
  assert.equal(app.window.document.activeElement, app.$("#modal [data-abpickopen]"), "Record what your GM tells you isn't focused");
  app.click("#modal [data-abpickopen]");
  assert.match(app.$("#modal-title").textContent, /Cascade/);
  app.click('#modal [data-abpick="night-eyes"]');
  assert.equal(app.$("#modal").open, false);
  assert.equal(castOf(app).trackers.aberrations.length, 1, "a pick is its own commit");
  assert.equal(castOf(app).audit.at(-1).kind, "aberration");
  app.click('[data-sec="trackers"]');
  assert.ok(app.$("[data-cascadepanel]"), "Trackers shows no Cascade panel");
  assert.deepEqual(app.errors, []);
});

test("AE3: an Overflow shows the card's own Overflow lines", () => {
  const app = openSheet(castFixture(["firebolt"], 3), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "hits", "6"); setCast(app, "duds", "0");
  assert.equal(app.$("[data-castout]").dataset.castout, "overflow", "6 Hits against TH 2 isn't an Overflow");
  const tiers = app.$$("#modal [data-casttier]").map(el => el.textContent);
  assert.equal(tiers.length, 2);
  assert.match(tiers[0], /^1x /);
  assert.match(tiers[1], /^2x\+ Damage increases, and the target is Burning\./);
  setCast(app, "hits", "2");
  assert.equal(app.$("#modal [data-casttier]"), null, "an Overflow line under a Manifest");
  assert.deepEqual(app.errors, []);
});

test("AE3: a cast that leaves the caster Exhausted still hands focus to something live", () => {
  // A book card: a Rupture to exactly 0 disables Cast, so focus goes to the card's summary.
  const book = openSheet(castFixture(["firebolt"], 2), "character");
  book.click('[data-castopen="0"]');
  setCast(book, "hits", "0"); setCast(book, "duds", "2");
  book.click("#modal [data-castapply]");
  assert.equal(book.$('[data-castopen="0"]').disabled, true, "the fixture didn't leave the caster Exhausted");
  assert.equal(book.window.document.activeElement, book.$('[data-spellcard="0"]'), "focus fell to <body> after an Exhausting cast on a book card");
  // An own row: its Edit.
  const own = openSheet(castFixture([ownSpell()], 2), "character");
  own.click('[data-castopen="0"]');
  setCast(own, "hits", "0"); setCast(own, "duds", "2");
  own.click("#modal [data-castapply]");
  assert.equal(own.window.document.activeElement, own.$('[data-spelledit="0"]'), "focus fell to <body> after an Exhausting cast on an own row");
  // A Cascade's Done, and a pick in the Aberration picker, land on something live too.
  const cas = openSheet(castFixture(["firebolt"], 1), "character");
  cas.click('[data-castopen="0"]');
  setCast(cas, "hits", "0"); setCast(cas, "duds", "3");
  cas.click("#modal [data-castapply]");
  cas.click("#modal [data-modalclose]");
  assert.equal(cas.window.document.activeElement, cas.$('[data-spellcard="0"]'), "focus fell to <body> after a Cascade's Done");
  const pick = openSheet(castFixture(["firebolt"], 1), "character");
  pick.click('[data-castopen="0"]');
  setCast(pick, "hits", "0"); setCast(pick, "duds", "3");
  pick.click("#modal [data-castapply]");
  pick.click("#modal [data-abpickopen]");
  pick.click('#modal [data-abpick="night-eyes"]');
  assert.equal(pick.window.document.activeElement, pick.$('[data-spellcard="0"]'), "focus fell to <body> after an Aberration pick");
  assert.deepEqual([book.errors, own.errors, cas.errors, pick.errors].flat(), []);
});

test("AE3: a no-roll spell has a Cast that says so and writes nothing", () => {
  const app = openSheet(castFixture([{ spellId: "dart", stage: "mastered", notes: "" }], 3), "character");
  const audit = castOf(app).audit.length;
  const btn = app.$('[data-castopen="0"]');
  assert.ok(btn && !btn.disabled, "a Mastered TH 0 spell draws no live Cast");
  app.click('[data-castopen="0"]');
  assert.equal(app.$("#modal").open, true);
  assert.match(app.$("[data-castnoroll]").textContent, /No roll: it simply works\./);
  assert.equal(app.$('#modal [data-cast="hits"]'), null, "a no-roll spell asks for Hits");
  assert.equal(app.$("#modal [data-castapply]").textContent, "Done");
  assert.equal(app.$("#modal [data-castapply]").disabled, false);
  app.click("#modal [data-castapply]");
  assert.equal(app.$("#modal").open, false);
  assert.equal(castOf(app).audit.length, audit, "a no-roll cast wrote a log line");
  assert.equal(spentOf(app), 0);
  assert.deepEqual(app.errors, []);
});

test("AE3: a Target that raises a no-roll spell's TH makes it a normal roll", () => {
  const app = openSheet(castFixture([{ spellId: "dart", stage: "mastered", notes: "" }], 3), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "soul", "unwilling");
  assert.equal(app.$("[data-castnoroll]"), null, "the raised TH still says No roll");
  assert.match(app.$("[data-castroll]").textContent, /need 5/);
  setCast(app, "hits", "0"); setCast(app, "duds", "2");
  assert.match(app.$("[data-castout]").textContent, /Rupture 2/);
  app.click("#modal [data-castapply]");
  assert.equal(spentOf(app), 2, "the raised-TH cast didn't spend TOL");
  assert.deepEqual(app.errors, []);
});

test("AE3: Exhausted disables a no-roll Cast only once the TH needs a roll", () => {
  const app = openSheet(castFixture([{ spellId: "dart", stage: "mastered", notes: "" }, "firebolt"], 0), "character");
  assert.equal(app.$('[data-castopen="0"]').disabled, false, "Exhausted disabled a Cast that needs no roll");
  assert.equal(app.$('[data-castopen="1"]').disabled, true, "Exhausted left a rolled Cast live");
  app.click('[data-castopen="0"]');
  assert.match(app.$("[data-castnoroll]").textContent, /No roll/);
  assert.equal(app.$("#modal [data-castapply]").disabled, false);
  setCast(app, "soul", "unwilling");
  assert.equal(app.$("#modal [data-castapply]").disabled, true, "Exhausted let a rolled cast through");
  assert.match(app.$("[data-castwhyfoot]").textContent, /Exhausted/);
  setCast(app, "soul", "");
  assert.match(app.$("[data-castnoroll]").textContent, /No roll/);
  assert.deepEqual(app.errors, []);
});

test("AE3: the TOL popover's Spell choice lists a no-roll spell", () => {
  const app = openSheet(castFixture(["firebolt", { spellId: "dart", stage: "mastered", notes: "" }], 3), "main");
  app.click('#main [data-vpop="tol"]'); app.click("[data-popcast]");
  assert.deepEqual([...app.$$('#modal [data-cast="pick"] option')].map(o => o.textContent), ["Something else", "Firebolt", "Dart"]);
  setCast(app, "pick", "1");
  assert.match(app.$("[data-castnoroll]").textContent, /No roll: it simply works\./);
  assert.deepEqual(app.errors, []);
});

test("AE3: a kept draft and Start over", () => {
  const app = openSheet(castFixture(["firebolt", "dart"], 3), "character");
  app.click('[data-castopen="0"]');
  assert.equal(app.$("[data-castkept]"), null);
  setCast(app, "hits", "2");
  app.click("#modal .modal-x");
  assert.equal(app.$("#modal").open, false);
  assert.equal(spentOf(app), 0, "a kept draft reached the character");
  app.click('[data-castopen="0"]');
  assert.match(app.$("[data-castkept]").textContent, /Still here from before\./);
  assert.equal(app.$('#modal [data-cast="hits"]').value, "2");
  app.click("#modal [data-castreset]");
  assert.equal(app.$('#modal [data-cast="hits"]').value, "");
  assert.equal(app.$("[data-castkept]"), null);
  setCast(app, "duds", "1");
  app.click("#modal [data-castcancel]");
  app.click('[data-castopen="0"]');
  assert.equal(app.$("[data-castkept]"), null, "Cancel kept the draft");
  setCast(app, "hits", "1");
  app.click("#modal .modal-x");
  app.click('[data-castopen="1"]');
  assert.equal(app.$("[data-castkept]"), null, "another spell inherited the draft");
  assert.equal(app.$('#modal [data-cast="hits"]').value, "");
  assert.deepEqual(app.errors, []);
});

test("AE3: the panel takes Charged and the target in Ken's words", () => {
  const app = openSheet(castFixture(["firebolt"], 3), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "charged", "2"); setCast(app, "soul", "unwilling");
  assert.match(app.$("[data-castnums]").textContent, /TN 6: book 8, Charged 2 turns −2/);
  assert.match(app.$("[data-castnums]").textContent, /TH 7: book 2, Unwilling \+5/);
  assert.match(app.$("[data-castroll]").textContent, /TN 6 · need 7/);
  assert.deepEqual([...app.$$('#modal [data-cast="soul"] option')].map(o => o.textContent), ["Not into anyone", "Willing and conscious", "Unconscious ally +1", "Unwilling +5"]);
  setCast(app, "charged", "1"); setCast(app, "soul", "");
  assert.match(app.$("[data-castnums]").textContent, /TN 7: book 8, Charged 1 turn −1/);
  setCast(app, "hits", "1"); setCast(app, "duds", "0"); setCast(app, "tens", "2");
  assert.match(app.$("[data-castwhyfoot]").textContent, /A 10 is a Hit/);
  assert.equal(app.$("#modal [data-castapply]").disabled, true);
  assert.deepEqual(app.errors, []);
});

// ── AE4 (Decision 341): the cast panel reads a written-in focus ─────────

test("AE4: the cast panel reads a written-in focus", () => {
  const charm = mod => ({ custom: true, name: "Ember Charm", type: "focus", notes: "", spellMod: mod, inUse: true });
  const tn = castFixture(["firebolt"], 3);
  tn.gear = [charm({ to: "tn", amount: -1, glyph: ["Fire"] })];
  const a = openSheet(tn, "character");
  a.click('[data-castopen="0"]');
  assert.match(a.$("[data-castroll]").textContent, /Roll 3d10 · TN 7 · need 2/, "the panel reads the charm's TN");
  assert.deepEqual(a.errors, []);
  // +2 Hits: 0 Hits and 2 Duds is a Rupture without the charm, and not with it (AEQ28).
  const bare = openSheet(castFixture(["firebolt"], 3), "character");
  bare.click('[data-castopen="0"]');
  setCast(bare, "hits", "0"); setCast(bare, "duds", "2");
  assert.equal(bare.$("[data-castout]").dataset.castout, "rupture", "no charm: a Rupture");
  const hits = castFixture(["firebolt"], 3);
  hits.gear = [charm({ to: "hits", amount: 2 })];
  const h = openSheet(hits, "character");
  h.click('[data-castopen="0"]');
  setCast(h, "hits", "0"); setCast(h, "duds", "2");
  assert.equal(h.$("[data-castout]").dataset.castout, "fizzle", "the charm's Hits count as Hits");
  assert.deepEqual([bare.errors, h.errors], [[], []]);
});

// ── AE5 (Decision 342): an Origin's Improvised ±1 reaches the card, the Cast and Something else alike ──

test("AE5: an own Improvised spell's card, its Cast and Something else agree on a Book TH", () => {
  const ch = castFixture([ownSpell({ casts: 0 })], 3);
  ch.archetypeChoices.origin = "book";
  const app = openSheet(ch, "character");
  const card = app.$("#main .spell.own");
  assert.ok(card.textContent.includes("TH 3: yours 2, Book +1"), `the card's line: ${card.textContent}`);
  assert.doesNotMatch(card.textContent, /TN \d+: /, "the TN wasn't moved, so it has no line");
  app.click('[data-castopen="0"]');
  assert.ok(app.$("[data-castroll]").textContent.includes("TN 8 · need 3"), app.$("[data-castroll]").textContent);
  assert.ok(app.$("[data-castnums]").textContent.includes("TH 3: yours 2, Book +1"), "the cast panel says whose number it started from");
  const c2 = castFixture([], 3); c2.archetypeChoices.origin = "book";
  const other = openSheet(c2, "main");
  other.click('#main [data-vpop="tol"]'); other.click("[data-popcast]");
  setCast(other, "tn", "8"); setCast(other, "th", "2");
  assert.ok(other.$("[data-castroll]").textContent.includes("TN 8 · need 3"), "Something else");
  // no Origin: the numbers are the typed ones and the card draws no line
  const none = openSheet(castFixture([ownSpell({ casts: 0 })], 3), "character");
  assert.doesNotMatch(none.$("#main .spell.own").textContent, /yours 2/);
  assert.deepEqual([...app.errors, ...other.errors, ...none.errors], []);
});

test("AE5: an own spell past the pool draws Beyond your pool, folded and open; one under it draws none", () => {
  const thCol = Engine.archPanels(lockedCharacter()).find(x => x.type === "grimoire").columns[3];
  const mk = th => { const ch = castFixture([ownSpell({ casts: 0, [thCol]: th })], 3); ch.archetypeChoices.origin = "book"; return ch; };
  const pool = Engine.castingPool(mk("1")).rolls;
  const over = openSheet(mk(String(pool)), "character");
  assert.equal(over.$$("#main .spell.own .beyond").length, 1, "folded line");
  assert.match(over.$("#main .spell.own .beyond").textContent, /Beyond your pool/);
  over.click('[data-spelledit="0"]');
  assert.equal(over.$$("#main .spell.own .beyond").length, 1, "open form");
  const under = openSheet(mk(String(pool - 1)), "character");
  assert.equal(under.$$("#main .spell.own .beyond").length, 0, "an own row at the pool draws no chip");
  under.click('[data-spelledit="0"]');
  assert.equal(under.$$("#main .spell.own .beyond").length, 0);
  assert.deepEqual([...over.errors, ...under.errors], []);
});

test("AE5: Mastery's price says the Origin's, on the button and in its title", () => {
  const ch = castFixture(["firebolt"], 3);
  ch.archetypeChoices.origin = "blood"; ch.progression.ip.earned = 400;
  const app = openSheet(ch, "character");
  const btn = app.$("[data-spellmaster]");
  assert.match(btn.textContent, /Master \(70 IP\)/);
  assert.match(btn.title, /costs 35 IP × its TH/);
  assert.doesNotMatch(app.$("#main").textContent, /\{n\}/, "an unfilled price");
});

// ── AE5b (Decision 343): Ask your patron ─────────────────────────────
const ivLeft = app => Engine.tolLeft(activeChar(app)).left;
const ask = (app, id) => { const r = app.$(`#modal [data-askpick="${id}"]`); assert.ok(r, `no ${id} row`); r.checked = true; r.dispatchEvent(new app.window.Event("change", { bubbles: true })); };

test("AE5b: Trackers asks the patron, one commit with Undo", () => {
  const app = openSheet(boundFixture(6), "trackers");
  const btn = app.$("#main [data-askpatron]");
  assert.ok(btn, "Trackers' TOL panel draws Ask your patron");
  assert.equal(btn.textContent, "Ask your patron");
  btn.click();
  assert.equal(app.$("#modal").open, true);
  assert.equal(app.$("#modal-title").textContent, "Ask your patron");
  assert.equal(app.$$("#modal [data-askpick]").length, 5);
  assert.equal(app.$("#modal [data-askapply]").disabled, true, "Apply waits for a pick");
  ask(app, "command");
  assert.match(app.$("#modal [data-askline]").textContent, /TOL 6 → −2\. A Cascade follows\./);
  assert.match(app.$("#modal").textContent, /The book doesn't say yet how big a Cascade/, "the flag's playerNote shows");
  assert.doesNotMatch(app.$("#modal").textContent, /F58/, "the flagNote never renders");
  app.click("#modal [data-askapply]");
  assert.equal(activeChar(app).audit.at(-1).label, "Cosmic Intervention: Command (TOL −8) · Cascade");
  assert.equal(ivLeft(app), -2);
  assert.equal(app.$("#modal").open, true, "a Cascade keeps the dialog open");
  assert.match(app.$("#modal [data-cascadepanel]").textContent, /add 8 \(the TOL you spent\)/);
  assert.match(app.$("#modal").textContent, /Command: TOL is −2 now\./);
  assert.ok(app.$("#modal [data-abpickopen]"), "Record what your GM tells you");
  assert.equal(app.window.document.activeElement, app.$("#modal [data-abpickopen]"));
  app.click("#modal .modal-foot [data-modalclose]");
  app.click("[data-toastundo]");
  assert.equal(ivLeft(app), 6, "one Undo gives the TOL back");
  // Nudge: no Cascade, the dialog closes, focus is on the Ask button.
  app.click("#main [data-askpatron]"); ask(app, "nudge");
  assert.match(app.$("#modal [data-askline]").textContent, /TOL 6 → 4\. \+3 waits for your next Skill Check\./);
  app.click("#modal [data-askapply]");
  assert.equal(app.$("#modal").open, false);
  assert.equal(ivLeft(app), 4);
  assert.equal(app.window.document.activeElement, app.$("#main [data-askpatron]"), "focus is on the Ask button");
  assert.deepEqual(app.errors, []);
});

test("AE5b: Main's TOL popover asks too, and Save Cascades whatever the TOL", () => {
  const app = openSheet(boundFixture(0), "main");
  app.click('#main [data-vpop="tol"]');
  assert.ok(app.$("[data-castwhy]"), "at TOL 0 the Exhausted reason stands in for Cast a spell");
  assert.equal(app.$("[data-popcast]"), null);
  const btn = app.$("[data-askpatron]");
  assert.ok(btn, "Ask your patron is still there while Exhausted");
  btn.click();
  assert.equal(app.$("#modal").open, true);
  ask(app, "nudge");
  assert.match(app.$("#modal [data-askline]").textContent, /TOL 0 → −2\. A Cascade follows\./);
  const big = openSheet(boundFixture(15, ["dart"], 15), "main");
  big.click('#main [data-vpop="tol"]'); big.click("[data-askpatron]");
  ask(big, "save");
  assert.match(big.$("#modal [data-askline]").textContent, /TOL 15 → 5\. A Cascade follows, whatever your TOL\./);
  assert.match(big.$("#modal").textContent, /The book says Save always sets off a Cascade/);
  big.click("#modal [data-askapply]");
  assert.match(big.$("#modal [data-cascadepanel]").textContent, /add 10 \(the TOL you spent\)/);
  assert.equal(Engine.tolLeft(activeChar(big)).left, 5);
  assert.deepEqual(app.errors.concat(big.errors), []);
});

test("AE5b: the cast panel's Aid adds +3 Hits and pays 4 TOL", () => {
  const app = openSheet(boundFixture(6), "character");
  app.click('[data-castopen="0"]');
  const tick1 = app.$('#modal [data-cast="intervention"]');
  assert.ok(tick1, "the cast panel draws the Aid tick");
  assert.match(tick1.parentElement.textContent, /Ask for Aid \(4 TOL\): \+3 Hits/);
  setCast(app, "intervention", true);
  assert.match(app.$("[data-castaid]").textContent, /TOL 6 → 2 for Aid, before the roll\./);
  setCast(app, "hits", "0"); setCast(app, "duds", "2");
  assert.match(app.$("[data-castout]").textContent, /Net 1 against TH 1: Manifest/);
  app.click("#modal [data-castapply]");
  assert.equal(activeChar(app).trackers.panel["tol-spent"].value, 4);
  assert.match(activeChar(app).audit.at(-1).label, /^Dart: Aid \(TOL −4\) · Manifest/);
  app.click("[data-toastundo]");
  assert.equal(activeChar(app).trackers.panel["tol-spent"].value, 0, "one Undo");
  // At TOL 4 Aid is refused, and says so.
  const juno = openSheet(boundFixture(4, ["dart"], 4), "character");
  juno.click('[data-castopen="0"]'); setCast(juno, "intervention", true);
  assert.match(juno.$("[data-castwhyfoot]").textContent, /Aid would leave you no TOL to cast with\./);
  assert.equal(juno.$("#modal [data-castapply]").disabled, true);
  assert.equal(juno.$('#modal [data-cast="intervention"]').checked, true, "the tick stays ticked");
  // Something else has the tick too.
  const open = openSheet(boundFixture(6), "main");
  open.click('#main [data-vpop="tol"]'); open.click("[data-popcast]");
  assert.ok(open.$('#modal [data-cast="intervention"]'));
  assert.deepEqual(app.errors.concat(juno.errors, open.errors), []);
});

test("AE5b: no one else is offered a patron", () => {
  const book = boundFixture(6, ["dart"], 6, "book"), blood = boundFixture(6, ["dart"], 6, "blood"), none = boundFixture(6, ["dart"], 6, null);
  for (const ch of [book, blood, none]) {
    for (const section of ["trackers", "main"]) {
      const app = openSheet(JSON.parse(JSON.stringify(ch)), section);
      if (section === "main") app.click('#main [data-vpop="tol"]');
      assert.equal(app.$("[data-askpatron]"), null, `${section}: no Ask your patron`);
    }
    const app = openSheet(JSON.parse(JSON.stringify(ch)), "character");
    app.click('[data-castopen="0"]');
    assert.equal(app.$('#modal [data-cast="intervention"]'), null, "no Aid tick");
  }
  const custom = lockedCharacter(); custom.identity.archetype = "custom"; custom.archetypeChoices.writeIn.mechanics = ["magic"];
  for (const ch of [streetVampire(), Engine.migrate(custom)]) {
    for (const section of ["trackers", "main", "skills"]) {
      const app = openSheet(JSON.parse(JSON.stringify(ch)), section);
      assert.equal(app.$("[data-askpatron]"), null);
      assert.equal(app.$("[data-ivwait]"), null);
    }
  }
});

test("AE5b: a waiting Nudge shows on the Skills tab, and Used clears it with Undo", () => {
  const app = openSheet(boundFixture(6), "trackers");
  const before = Engine.skillLine(activeChar(app), "awareness").checkBonus;
  app.click("#main [data-askpatron]"); ask(app, "nudge"); app.click("#modal [data-askapply]");
  assert.match(app.$("#main [data-ivwait]").textContent, /Nudge: \+3 to your next Skill Check/, "Trackers shows the line under TOL");
  app.click('[data-sec="skills"]');
  assert.match(app.$("#main [data-ivwait]").textContent, /Nudge: \+3 to your next Skill Check/);
  const chips = app.$$("#main .trait-part");
  assert.ok(chips.length >= D.skills.length, "every Skill's breakdown draws a chip");
  assert.ok(chips.every(c => /\+3 Nudge/.test(c.textContent)));
  const row = app.$$("#main tr.skill-line").find(r => r.querySelector('[data-skillname="awareness"]'));
  assert.equal(Engine.skillLine(activeChar(app), "awareness").checkBonus, before + 3);
  assert.match(row.querySelector('td[data-k="Check"]').textContent, new RegExp(String(before + 3)));
  app.click('[data-sec="trackers"]'); app.click("#main [data-askpatron]");
  ask(app, "nudge");
  assert.match(app.$("#modal [data-askline]").textContent, /Your Nudge is still waiting\. Mark it used first\./);
  assert.equal(app.$("#modal [data-askapply]").disabled, true, "a second Nudge can't be asked");
  app.click("#modal [data-askcancel]");
  app.click('[data-sec="skills"]');
  app.click("#main [data-ivused]");
  assert.equal(app.$("#main [data-ivwait]"), null, "the line is gone");
  assert.equal(app.$$("#main .trait-part").length, 0, "and so are the chips");
  assert.equal(activeChar(app).audit.at(-1).label, "Nudge used");
  assert.equal(app.window.document.activeElement, app.$("#main h1.step-title"), "focus goes to the Skills heading");
  app.click("[data-toastundo]");
  assert.ok(app.$("#main [data-ivwait]"), "Undo brings it back");
  assert.deepEqual(app.errors, []);
});

test("AE5b: an orphan waiting entry is drawn, escaped, and clearable", () => {
  const ch = boundFixture(6, ["dart"], 6, "book");
  ch.trackers.interventions = [{ id: '"><i data-pwn="iv"></i>' }];
  const app = openSheet(ch, "skills");
  assert.match(app.$("#main [data-ivwait]").textContent, /waiting, but your Origin no longer grants it/);
  assert.equal(app.$('[data-pwn="iv"]'), null, "the stored id is text");
  assert.equal(app.$$("#main .trait-part").length, 0, "an unknown entry adds nothing");
  app.click("#main [data-ivused]");
  assert.deepEqual(activeChar(app).trackers.interventions, []);
  assert.deepEqual(app.errors, []);
});

// ── AE8 (Decision 344): Enchantment and Alchemy are made from the cast panel ──────────────────────────

const ae8Fixture = (rows, disc, origin, left = 3) => {
  const ch = castFixture(rows, left);
  ch.archetypeChoices.disciplines = { evocation: 2, ...disc };
  if (origin) ch.archetypeChoices.origin = origin;
  ch.trackers.adjustments = [];
  ch.trackers.adjustments = [{ target: "TOL", amount: 3 - Engine.derived(ch).TOL, note: "fixture" }];
  return ch;
};

test("AE8: Inscribe a Talisman: the form, extra time, the pool and a Rupture with one Undo", () => {
  const app = openSheet(ae8Fixture(["firebolt"], { enchantment: 2 }, "blood"), "character");
  app.click('[data-castopen="0"]');
  assert.match(app.$("#modal-title").textContent, /Cast Firebolt/);
  assert.deepEqual([...app.$$('#modal [data-cast="form"] option')].map(o => o.textContent), ["Cast it now (Evocation)", "A Talisman (Enchantment)", "An Artifact (Alchemy): no rank yet"]);
  assert.equal(app.$('#modal [data-cast="form"]').value, "evocation", "Evocation is the default");
  setCast(app, "form", "enchantment");
  assert.match(app.$("#modal-title").textContent, /Inscribe Firebolt/);
  assert.equal(app.$('#modal [data-cast="charged"]'), null, "Charged is gone");
  assert.equal(app.$('#modal [data-cast="soul"]'), null, "Target is gone");
  assert.match(app.$("[data-castroll]").textContent, /Roll 5d10 · TN 8 · need 4/);
  assert.match(app.$("[data-castextra]").textContent, /Minimum 4 hours\./);
  assert.deepEqual([...app.$$('#modal [data-cast="extra"] option')].map(o => o.textContent), ["None", "1 extra hour", "2 extra hours"]);
  setCast(app, "extra", "2");
  assert.match(app.$("[data-castroll]").textContent, /need 2/);
  assert.match(app.$("[data-castnums]").textContent, /TH 2: book 4, 2 extra hours −2/);
  assert.match(app.$("[data-castextra]").textContent, /Your Enchantment rank caps it at −2\./);
  setCast(app, "material", "once-living");
  setCast(app, "hits", "2"); setCast(app, "duds", "0");
  assert.equal(app.$("[data-castout]").dataset.castout, "manifest");
  assert.equal(app.$("[data-castmade]").textContent, "The Talisman holds 4 charges: Once-Living 3, Blood +1.");
  assert.equal(app.$("#modal [data-castapply]").textContent.trim(), "Done");
  const audit = castOf(app).audit.length;
  app.click("#modal [data-castapply]");
  assert.equal(app.$("#modal").open, false);
  assert.equal(castOf(app).audit.length, audit, "a Manifest writes nothing (AEQ29)");
  assert.equal(spentOf(app), 0);
  // A Rupture, the second time
  app.click('[data-castopen="0"]');
  setCast(app, "form", "enchantment"); setCast(app, "extra", "2"); setCast(app, "material", "once-living");
  setCast(app, "hits", "1"); setCast(app, "duds", "3");
  assert.match(app.$("[data-castout]").textContent, /Rupture 2/);
  assert.equal(app.$("[data-castmade]").textContent, D.enchantmentMaterialCategories.find(m => m.id === "once-living").onRupture);
  app.click("#modal [data-castapply]");
  assert.equal(spentOf(app), 2);
  assert.equal(castOf(app).audit.at(-1).label, "Firebolt Talisman: Rupture 2 · TOL −2");
  app.click("[data-toastundo]");
  assert.equal(spentOf(app), 0, "one Undo");
  assert.deepEqual(app.errors, []);
});

test("AE8: an Enchantment-only spell is made, never cast live", () => {
  const app = openSheet(ae8Fixture(["everlight"], { enchantment: 2 }), "character");
  app.click('[data-castopen="0"]');
  assert.equal(app.$("[data-castform]").textContent, "Enchantment only · 3 hours");
  for (const k of ["form", "charged", "soul", "hold"]) assert.equal(app.$(`#modal [data-cast="${k}"]`), null, `no ${k} control`);
  assert.match(app.$("[data-castroll]").textContent, /Roll 5d10/);
  assert.match(app.$("#modal-title").textContent, /Inscribe Everlight/);
  setCast(app, "hits", "3"); setCast(app, "duds", "0");
  assert.match(app.$("[data-castmade]").textContent, /Pick the material to see its charges\./);
  assert.deepEqual(app.errors, []);
  const none = openSheet(ae8Fixture(["everlight"], {}), "character");
  none.click('[data-castopen="0"]');
  assert.match(none.$("[data-castrefuse]").textContent, /Everlight is made with Enchantment, and you have no rank in it\./);
  assert.equal(none.$("#modal [data-castapply]").disabled, true);
  assert.equal(none.$("#modal").textContent.split("you have no rank in it").length - 1, 1, "the refusal is said once, not again in the foot");
  assert.equal(none.$("[data-castroll]"), null, "no pool of Evocation's to offer");
  assert.deepEqual(none.errors, []);
});

test("AE8: a live cast is what it was", () => {
  const live = openSheet(ae8Fixture(["firebolt"], {}), "character");
  live.click('[data-castopen="0"]');
  assert.equal(live.$('#modal [data-cast="form"]'), null, "no prepared rank, no Form");
  for (const k of ["charged", "soul"]) assert.ok(live.$(`#modal [data-cast="${k}"]`), `${k} is drawn`);
  assert.match(live.$("#modal-title").textContent, /Cast Firebolt/);
  const both = openSheet(ae8Fixture(["firebolt"], { enchantment: 2 }), "character");
  both.click('[data-castopen="0"]');
  assert.equal(both.$('#modal [data-cast="form"]').selectedOptions[0].textContent, "Cast it now (Evocation)");
  assert.match(both.$("[data-castroll]").textContent, /Roll 3d10 · TN 8 · need 2/);
  for (const k of ["charged", "soul"]) assert.ok(both.$(`#modal [data-cast="${k}"]`), `${k} is drawn`);
  assert.equal(both.$('#modal [data-cast="extra"]'), null);
  assert.deepEqual([live.errors, both.errors], [[], []]);
});

test("AE8: Something else makes an Artifact", () => {
  const app = openSheet(ae8Fixture([], { enchantment: 3, alchemy: 1 }), "main");
  app.click('#main [data-vpop="tol"]'); app.click("[data-popcast]");
  assert.match(app.$("#modal-title").textContent, /Cast a spell/);
  setCast(app, "tn", "8"); setCast(app, "th", "7");
  setCast(app, "form", "alchemy");
  assert.match(app.$("#modal-title").textContent, /Cast a spell/, "the menu panel keeps its title");
  assert.deepEqual([...app.$$('#modal [data-cast="extra"] option')].map(o => o.textContent), ["None", "1 extra day"]);
  assert.equal(app.$('#modal [data-cast="material"]'), null, "an Artifact has no material");
  setCast(app, "extra", "1");
  assert.match(app.$("[data-castroll]").textContent, /Roll 4d10 · TN 8 · need 6/);
  assert.match(app.$("[data-castextra]").textContent, /Your Alchemy rank caps it at −1\./);
  setCast(app, "hits", "6"); setCast(app, "duds", "0"); setCast(app, "tens", "2");
  assert.match(app.$("[data-castout]").textContent, /Manifest, 2x/);
  assert.equal(app.$("[data-castmade]").textContent, D.spellcraftRules.prepared.artifactText);
  assert.equal(app.$("#modal [data-castapply]").textContent.trim(), "Done");
  const none = openSheet(ae8Fixture([], {}), "main");
  none.click('#main [data-vpop="tol"]'); none.click("[data-popcast]");
  assert.equal(none.$('#modal [data-cast="form"]'), null, "no prepared rank, no Form");
  assert.deepEqual([app.errors, none.errors], [[], []]);
});

test("AE8: no maintainer note reaches the panel, and Book's open question shows its player note", () => {
  const bad = /\bF\d{1,3}\b|\bAEQ\d|TBD|preparedTime|talismanCharges|flagNote|once-living|inorganic-durable|\bundefined\b|\[object/;
  const book = openSheet(ae8Fixture(["firebolt"], { enchantment: 2 }, "book"), "character");
  const page = book.$("#main").textContent;
  assert.match(page, /Whether the free hour counts toward your rank's limit is still being settled\./);
  assert.doesNotMatch(page, bad);
  book.click('[data-castopen="0"]');
  setCast(book, "form", "enchantment");
  assert.match(book.$("[data-castextra]").textContent, /Book's free hour counts toward your Enchantment rank's −2\./);
  assert.match(book.$("[data-castnums]").textContent, /TH 3: book 4, Book −1/);
  for (const material of ["", "degradable", "once-living", "inorganic-durable"]) for (const [h, d] of [["4", "0"], ["1", "0"], ["0", "1"], ["0", "2"], ["0", "4"]]) {
    setCast(book, "material", material); setCast(book, "hits", h); setCast(book, "duds", d);
    assert.doesNotMatch(book.$("#modal").textContent, bad, `material ${material || "none"}, ${h} Hits ${d} Duds`);
  }
  assert.deepEqual(book.errors, []);
});

test("AE8: a Mastered prepared form held at its floor says so once", () => {
  const app = openSheet(ae8Fixture([{ spellId: "everlight", stage: "mastered", notes: "" }], { enchantment: 2 }), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "extra", "2");
  const t = app.$("[data-castnums]").textContent;
  assert.equal((t.match(/held at 2/g) || []).length, 1, t);
  assert.deepEqual(app.errors, []);
});

// ── AE6 (Decision 345): the improvised builder ──
const ae6Cols = () => Engine.archPanels(lockedCharacter()).find(x => x.type === "grimoire").columns;
const ae6Pick = (app, sel, value) => {
  const el = app.$(sel);
  assert.ok(el, `no ${sel}`);
  el.value = value;
  assert.equal(el.value, value, `${sel} has no option ${value}`);
  el.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  // The Glyph picker only chooses (an arrow key fires change); Add is what adds.
  if (sel.includes("data-bldglyph")) el.closest("[data-build]").querySelector("[data-bldadd]").click();
};
const ae6Open = ch => {
  const app = openSheet(ch, "main");
  app.click('#main [data-vpop="tol"]'); app.click("[data-popcast]");
  return app;
};
const ae6Std = () => D.spellTiers.find(t => t.id === "standard");
const ae6Row = form => D.enchantmentTimeTable.find(r => r.tier === "standard").th[form];
const ae6Maintainer = /\bF\d{1,3}\b|\bAEQ\d|\bFN\b|flagNote|TBD|\bundefined\b|\[object/;

test("AE6: Something else suggests TN and TH, live until typed over", () => {
  const ch = castFixture([], 3); ch.archetypeChoices.disciplines = { evocation: 2, enchantment: 2 }; ch.archetypeChoices.origin = "book";
  const app = ae6Open(ch);
  const std = ae6Std(), P = D.spellcraftRules.potency;
  assert.equal(app.$("[data-build]"), null, "the builder is closed until pressed");
  assert.equal(app.$('#modal [data-cast="tn"]').value, "", "the panel is what it was");
  app.click("[data-castbuild]");
  assert.equal(app.$('#modal [data-cast="tn"]').value, "", "opening writes nothing");
  assert.match(app.$("[data-bldwhy]").textContent, /Pick at least one Glyph/);
  const gsel = app.$("[data-bldglyph]"); gsel.value = "Fire"; gsel.dispatchEvent(new app.window.Event("change", { bubbles: true }));
  assert.equal(app.$$("[data-bldrm]").length, 0, "choosing in the picker adds nothing: an arrow key fires change");
  app.$("[data-bldadd]").click();
  assert.equal(app.$$("[data-bldrm]").length, 1, "Add adds it");
  ae6Pick(app, "[data-bldglyph]", "Air");
  ae6Pick(app, '[data-bldpick="damage"]', "full");
  assert.deepEqual([app.$('#modal [data-cast="tn"]').value, app.$('#modal [data-cast="th"]').value], [String(std.tn), String(std.th + P.glyphTH)]);
  assert.equal(app.$("[data-bldsug]").textContent, `Suggested: Standard · TN ${std.tn} · TH ${std.th + 1} (Standard ${std.th}, 2 Glyphs +1)`);
  assert.match(app.$("[data-castnums]").textContent, new RegExp(`TH ${std.th + 2}: yours ${std.th + 1}, Book \\+1`), "the Origin is the reader's, on the numbers line");
  assert.ok(app.$("#modal").textContent.includes(P.playerNote), "the table's note renders");
  assert.doesNotMatch(app.$("#modal").textContent, ae6Maintainer, "no maintainer text");
  // The Form: a Talisman is the Enchantment table's TH, plus the Glyph
  ae6Pick(app, '#modal [data-cast="form"]', "enchantment");
  assert.equal(app.$('#modal [data-cast="th"]').value, String(ae6Row("enchantment") + P.glyphTH), "a Form change rewrites TH from the form's row");
  assert.match(app.$("[data-bldsug]").textContent, new RegExp(`Standard Talisman · TN ${std.tn} · TH ${ae6Row("enchantment") + 1}`));
  // Typing stops it; a pick no longer moves the TH
  setCast(app, "th", "6");
  ae6Pick(app, '[data-bldpick="damage"]', "double");
  assert.equal(app.$('#modal [data-cast="th"]').value, "6", "a pick after a typed TH must not overwrite it");
  ae6Pick(app, '#modal [data-cast="form"]', "evocation");
  assert.equal(app.$('#modal [data-cast="th"]').value, "6", "nor a Form change");
  app.click("[data-castuse]");
  const sug = Engine.improvisedSuggestion(ch, { glyphs: ["Fire", "Air"], damage: "double" });
  assert.equal(app.$('#modal [data-cast="th"]').value, String(sug.th), "Use the suggestion puts it back");
  ae6Pick(app, '[data-bldpick="damage"]', "full");
  assert.equal(app.$('#modal [data-cast="th"]').value, String(std.th + 1), "and live again");
  app.click("[data-castbuildclose]");
  assert.equal(app.$("[data-build]"), null);
  assert.equal(app.$('#modal [data-cast="th"]').value, String(std.th + 1), "closing keeps TN and TH");
  assert.deepEqual(app.errors, []);
});

// Ken's addition (2026-12-12): a Form change after Close still recomputes the suggestion's TH; a typed TH is never overwritten.
test("AE6: a Form change after Close recomputes the suggested TH; a typed TH survives it", () => {
  const P = D.spellcraftRules.potency, build = () => {
    const ch = castFixture([], 3); ch.archetypeChoices.disciplines = { evocation: 2, enchantment: 2 }; ch.archetypeChoices.origin = "book";
    const app = ae6Open(ch);
    app.click("[data-castbuild]");
    ae6Pick(app, "[data-bldglyph]", "Fire"); ae6Pick(app, "[data-bldglyph]", "Air"); ae6Pick(app, '[data-bldpick="damage"]', "full");
    app.click("[data-castbuildclose]");
    assert.equal(app.$("[data-build]"), null, "closed");
    return app;
  };
  const a = build();
  ae6Pick(a, '#modal [data-cast="form"]', "enchantment");
  assert.equal(a.$('#modal [data-cast="th"]').value, String(ae6Row("enchantment") + P.glyphTH), "after Close, the Form's table TH");
  const b = build();
  setCast(b, "th", "6");
  ae6Pick(b, '#modal [data-cast="form"]', "enchantment");
  assert.equal(b.$('#modal [data-cast="th"]').value, "6", "a typed TH survives the same steps");
  assert.deepEqual([a.errors, b.errors], [[], []]);
});

test("AE6: Use these writes an Improvised row's TN and TH in one commit", () => {
  const app = openSheet(castFixture([], 3), "character"), cols = ae6Cols();
  app.click("[data-spellimprov-add]");
  const name = app.$('[data-cell^="grimoire|"]');
  name.value = "Ember Lash"; name.dispatchEvent(new app.window.Event("input", { bubbles: true }));
  assert.equal(app.$("[data-rowuse]"), null);
  app.click("[data-rowbuild]");
  ae6Pick(app, "[data-bldglyph]", "Fire");
  ae6Pick(app, '[data-bldpick="damage"]', "full");
  const before = activeChar(app).audit.length, std = ae6Std();
  assert.equal(activeChar(app).panelData.grimoire[0][cols[3]] || "", "", "picking writes nothing to the row");
  assert.equal(activeChar(app).audit.length, before);
  app.click("[data-rowuse]");
  const row = activeChar(app).panelData.grimoire[0], a = activeChar(app).audit;
  assert.deepEqual([row[cols[2]], row[cols[3]]], [String(std.tn), String(std.th)]);
  assert.equal(a.length, before + 1, "one commit");
  assert.ok(JSON.stringify(a[a.length - 1]).includes(`Ember Lash: TN ${std.tn}, TH ${std.th}, suggested`), JSON.stringify(a[a.length - 1]));
  assert.equal(Engine.formalizing(activeChar(app), 0).goal, 10 * std.th, "the goal follows the row's TH");
  assert.equal(app.window.document.activeElement.hasAttribute("data-rowuse"), true, "focus stays on Use these");
  app.click("[data-spelldone]");
  assert.match(app.$("#main .spell.own").textContent, new RegExp(`0 of ${10 * std.th}`));
  app.click('[data-sec="progression"]'); app.click("button[data-undolast]");
  const back = activeChar(app).panelData.grimoire[0];
  assert.deepEqual([back[cols[2]] || "", back[cols[3]] || ""], ["", ""], "one Undo takes both back");
  assert.deepEqual(app.errors, []);
});

test("AE6: who sees the builder", () => {
  const ch = castFixture(["firebolt", ownSpell({ casts: 0 }), ownSpell({ casts: 0, stage: "known" })], 3);
  const app = openSheet(ch, "character");
  assert.equal(app.$("[data-castbuild]"), null, "no Cast on a row has it");
  app.click('[data-castopen="0"]'); assert.equal(app.$("[data-castbuild]"), null, "a book row's Cast"); app.click("#modal .modal-x");
  app.click('[data-castopen="1"]'); assert.equal(app.$("[data-castbuild]"), null, "an own row's Cast"); app.click("#modal .modal-x");
  app.click('[data-spelledit="1"]'); assert.ok(app.$('[data-rowbuild="1"]'), "an Improvised own row's Edit has it");
  app.click('[data-spelledit="2"]'); assert.equal(app.$('[data-rowbuild="2"]'), null, "a Known own row's Edit has none");
  assert.equal(app.$('[data-rowbuild="0"]'), null, "a book row has none");
  const tol = ae6Open(castFixture([], 3));
  assert.ok(tol.$("[data-castbuild]"), "Something else has it, closed");
  assert.equal(tol.$("[data-build]"), null);
  assert.deepEqual([...app.errors, ...tol.errors], []);
});

test("AE6: past WILL is a note, never a block", () => {
  const ch = castFixture([], 3);
  ch.trackers.adjustments.push({ target: "WILL", amount: 2 - Engine.derived(ch).WILL, note: "fixture" });
  const app = ae6Open(ch), will = 2;
  app.click("[data-castbuild]");
  ae6Pick(app, "[data-bldglyph]", "Fire");
  ae6Pick(app, '[data-bldpick="damage"]', "double"); ae6Pick(app, '[data-bldpick="reach"]', "wide");
  const th = Number(app.$('#modal [data-cast="th"]').value), note = `TH ${th} is past your WILL of ${will}. A long shot, but you can try.`;
  assert.ok(th > will);
  assert.equal(app.$("#modal").textContent.split(note).length - 1, 1, "the note is said once");
  assert.equal(app.$("#modal [data-build]").textContent.includes(note), true, "in the builder");
  assert.equal(app.$$("#modal [data-castapply]").length, 1);
  assert.equal(app.$("#modal [data-castapply]").closest("[data-build]"), null);
  for (const el of app.$$("#modal [data-build] button, #modal [data-build] select, #modal [data-build] input")) assert.equal(el.disabled, false, "nothing in the builder is disabled");
  assert.equal(app.$$("dialog[open]").length, 1, "no confirm step");
  setCast(app, "hits", "6"); setCast(app, "duds", "0");
  assert.equal(app.$("#modal [data-castapply]").disabled, false, "Apply works past WILL");
  assert.doesNotMatch(app.$("[data-castwhyfoot]") ? app.$("[data-castwhyfoot]").textContent : "", /WILL/, "not echoed in the foot");
  const rowCh = castFixture([ownSpell({ casts: 0 })], 3); rowCh.trackers.adjustments = ch.trackers.adjustments.map(x => ({ ...x }));
  const row = openSheet(rowCh, "character");
  row.click('[data-spelledit="0"]'); row.click("[data-rowbuild]");
  ae6Pick(row, "[data-bldglyph]", "Fire"); ae6Pick(row, '[data-bldpick="damage"]', "double"); ae6Pick(row, '[data-bldpick="reach"]', "wide");
  assert.equal(row.$("[data-rowuse]").disabled, false);
  row.click("[data-rowuse]");
  assert.equal(activeChar(row).panelData.grimoire[0][ae6Cols()[3]], String(Engine.improvisedSuggestion(activeChar(row), { glyphs: ["Fire"], damage: "double", reach: "wide" }).th));
  assert.deepEqual([...app.errors, ...row.errors], []);
});

// ── EN7 (Decision 386): Add a Condition opens a popout ───────────────
const ADD = "Add a Condition";
const addBtn = (app, scope = "#main") => app.$(`${scope} [data-vpop="condadd"]`);
const picker = app => app.$("#vpop:not([hidden])");
const chips = app => app.$$("#vpop [data-condquick]");
const shownChips = app => chips(app).filter(b => !b.hidden).map(b => b.dataset.condquick);
const openPick = (app, scope = "#main") => press(app, `${scope} [data-vpop="condadd"]`);
const filterTo = (app, text) => type(app, "#vpop [data-condq]", text);
const enter = app => app.$("#vpop [data-condq]").dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
const escKey = app => app.window.document.dispatchEvent(new app.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
const fighting = () => {
  const ch = lockedCharacter();
  const was = JSON.parse(JSON.stringify(ch));
  assert.equal(Engine.encounterStart(ch).ok, true);
  Engine.recordAction(ch, "encounter", "Started an encounter", was);
  return ch;
};

test("EN7 5: Add a Condition opens the picker, and nothing else is redrawn taller", () => {
  for (const [ch, scope, extra] of [[lockedCharacter(), "#main", {}], [fighting(), "#vdrawer", { width: 1300 }]]) {
    const app = openSheet(ch, "main", extra);
    const btn = addBtn(app, scope);
    assert.ok(btn, `no button in ${scope}`);
    assert.equal(btn.textContent.trim(), ADD);
    assert.equal(app.$$("[data-condquick]").length, 0, "the list is in the page before the button is pressed");
    openPick(app, scope);
    assert.ok(picker(app), "no picker");
    assert.equal(app.$("#vpop-title").textContent, ADD);
    assert.equal(chips(app).length, D.conditions.length);
    assert.equal(app.$$("[data-condquick]").filter(b => !b.closest("#vpop")).length, 0, "a list outside the picker");
    assert.equal(app.$("#vpop details"), null, "the picker folds its list");
    assert.equal(btn.isConnected, true, "opening redrew the page");
    assert.deepEqual(app.errors, []);
  }
});

test("EN7 6: the filter", () => {
  const app = openSheet(lockedCharacter(), "main");
  openPick(app);
  filterTo(app, "BL");
  assert.deepEqual(shownChips(app), ["bleeding", "blinded"]);
  filterTo(app, "helpless");
  assert.ok(shownChips(app).includes("stunned"), "no match by effect");
  filterTo(app, "half");   // on Prone's chip, and in neither its name nor its effect
  assert.ok(shownChips(app).includes("prone"), "no match by the chip's short words");
  assert.ok(app.$("#vpop [data-condnone]").hidden, "No Condition matches. with chips showing");
  filterTo(app, "zzz");
  assert.deepEqual(shownChips(app), []);
  assert.equal(app.$("#vpop [data-condnone]").hidden, false);
  assert.equal(app.$("#vpop [data-condnone]").textContent, "No Condition matches.");
  filterTo(app, "bl"); enter(app);
  assert.equal(activeConditions(app).length, 0, "Enter with two matches added one");
  filterTo(app, "bleed"); enter(app);
  assert.deepEqual(activeConditions(app).map(c => c.id), ["bleeding"]);
  assert.equal(picker(app), null, "the picker stayed open after an add");
  openPick(app);
  assert.equal(app.$("#vpop [data-condq]").value, "", "the filter wasn't cleared");
  filterTo(app, "bleed"); enter(app);
  assert.equal(activeConditions(app).length, 1, "Enter added one already held");
  assert.ok(picker(app), "Enter with only a held match closed the picker");
  assert.deepEqual(app.errors, []);
});

test("EN7 6b: the filter keeps its text and cursor through a redraw", () => {
  const app = openSheet(lockedCharacter(), "main");
  openPick(app);
  const box = () => app.$("#vpop [data-condq]");
  filterTo(app, "in");
  box().focus(); box().setSelectionRange(1, 1);
  app.window.eval("update()");
  assert.equal(box().value, "in");
  assert.equal(focused(app), box(), "a redraw lost the focus");
  assert.equal(box().selectionStart, 1, "a redraw lost the cursor");
  const match = [...D.conditions].filter(c => `${c.name}\n${c.effect || ""}`.toLowerCase().includes("in")).map(c => c.id);
  assert.equal(shownChips(app).join(), match.join(), "a redraw showed every chip again");
  assert.ok(match.length && match.length < D.conditions.length);
  assert.deepEqual(app.errors, []);
});

test("EN7 7: a body part is asked in the picker", () => {
  const app = openSheet(lockedCharacter(), "main");
  openPick(app);
  press(app, '#vpop [data-condquick="injured"]');
  assert.ok(app.$("#vpop [data-condadd-loc]"), "Injured didn't ask in the picker");
  assert.equal(focused(app), app.$("#vpop [data-condadd-loc]"), "focus isn't on the body-part list");
  const q = app.$("#vpop [data-condq]"), sel = app.$("#vpop [data-condadd-loc]");
  assert.ok(q.compareDocumentPosition(sel) & app.window.Node.DOCUMENT_POSITION_FOLLOWING, "the question isn't under the filter");
  assert.ok(sel.compareDocumentPosition(app.$("#vpop [data-condquick]")) & app.window.Node.DOCUMENT_POSITION_FOLLOWING, "the question is under the chips");
  press(app, "#vpop [data-condpickcancel]");
  assert.equal(app.$("#vpop [data-condadd-loc]"), null, "Cancel left the question");
  assert.equal(focused(app), app.$('#vpop [data-condquick="injured"]'), "focus didn't go back to the chip");
  press(app, '#vpop [data-condquick="injured"]');
  app.$("#vpop [data-condadd-loc]").value = "left-arm";
  press(app, "#vpop [data-condadd]");
  assert.deepEqual(activeConditions(app).map(c => [c.id, c.location]), [["injured", "left-arm"]]);
  assert.equal(picker(app), null);
  assert.equal(focused(app), addBtn(app));
  assert.deepEqual(app.errors, []);
});

test("EN7 8: focus", async () => {
  const app = openSheet(lockedCharacter(), "main");
  openPick(app);
  assert.equal(focused(app), app.$("#vpop [data-condq]"), "a mouse or keyboard press should land on the filter");
  openPick(app);
  assert.equal(picker(app), null, "a second press didn't close it");
  assert.equal(focused(app), addBtn(app));
  openPick(app); press(app, "#vpop [data-popclose]");
  assert.equal(focused(app), addBtn(app), "✕");
  openPick(app); escKey(app);
  assert.equal(picker(app), null);
  assert.equal(focused(app), addBtn(app), "Esc");
  // By touch, its title, so the on-screen keyboard doesn't cover the list.
  const down = new app.window.Event("pointerdown", { bubbles: true });
  Object.defineProperty(down, "pointerType", { value: "touch" });
  addBtn(app).dispatchEvent(down);
  openPick(app);
  assert.equal(focused(app), app.$("#vpop-title"), "touch should land on the title");
  escKey(app);
  openPick(app);
  press(app, '#vpop [data-condquick="prone"]');
  assert.equal(picker(app), null, "a chip didn't close the picker");
  assert.equal(focused(app), addBtn(app), "focus after an add");
  assert.match(app.$("#undotoast").textContent, /Condition: Prone/);
  // In Pain & Conditions the list stays open, as today.
  press(app, '#main [data-vpop="pain"]');
  const opened = new Promise(r => app.$("#vpop [data-condpalette]").addEventListener("toggle", r, { once: true }));
  app.click("#vpop [data-condpalette] > summary");
  await opened;   // a fold's toggle event comes a tick later, and later still on a busy machine
  press(app, '#vpop [data-condquick="stunned"]');
  assert.ok(app.$("#vpop:not([hidden])") && app.$("#vpop [data-condpalette]").open, "Pain & Conditions closed or folded");
  assert.ok(app.$("#vpop").contains(focused(app)), "focus left the popout");
  assert.ok(app.$("#vpop [data-condq]"), "Pain & Conditions' list has no filter");
  assert.deepEqual(app.errors, []);
});

test("EN7 9: a popout never opens on an underlined word", () => {
  const banded = c => { assert.equal(Engine.setSanLost(c, 60).ok, true); return c; };
  const tipUp = app => !!app.$("#tip") && !app.$("#tip").hidden;
  for (const [ch, section, scope, extra] of [
    [banded(lockedCharacter()), "main", "#main", {}],
    [banded(lockedCharacter()), "skills", "header.top [data-vstrip]", { width: 900 }],
    [banded(fighting()), "skills", "#vdrawer", { width: 1300 }],
  ]) {
    const app = openSheet(ch, section, extra);
    press(app, `${scope} [data-vpop="san"]`);
    assert.ok(app.$("#vpop .term"), `the SAN popout drew no underlined word from ${scope}`);
    assert.ok(!focused(app).matches("[data-tip]"), `focus is on an underlined word from ${scope}`);
    assert.ok(app.$("#vpop").contains(focused(app)), `focus isn't in the popout from ${scope}`);
    assert.equal(tipUp(app), false, `a tip opened from ${scope}`);
    assert.deepEqual(app.errors, []);
  }
  const keys = ["hp", "pain", "cond", "san", "luck", "sfr", "chrome", "tol", "cred", "crank"];
  const upyr = lockedCharacter();
  upyr.identity.archetype = "vampire"; upyr.creation.powerLevel = "heroic"; upyr.archetypeChoices.specialization = ["upyr"];
  upyr.archetypeChoices.basePowers = { "iron-hide": 3, "vitality-surge": 2 };
  const chromed = lockedCharacter();
  chromed.identity.archetype = "professional"; chromed.stats.BOD.base = 8;
  assert.equal(Engine.installCyberware(chromed, { category: "nci", class: "class-ii" }).ok, true);
  for (const ch of [upyr, chromed, castFixture(["firebolt"], 3), lockedCharacter()]) {
    const app = openSheet(banded(ch), "main");
    for (const k of keys) {
      app.window.eval(`openVitalPopover(${JSON.stringify(k)})`);
      const a = focused(app);
      assert.ok(!(a && a.matches && a.matches("[data-tip]")), `${k}: focus is on an underlined word`);
      assert.equal(tipUp(app), false, `${k}: a tip opened`);
      app.window.eval("closePopover(false)");
    }
    assert.deepEqual(app.errors, []);
  }
});

test("EN7 9b: Pain & Conditions with nothing on you opens on its fold", () => {
  const app = openSheet(lockedCharacter(), "main");
  press(app, '#main [data-vpop="pain"]');
  assert.equal(focused(app), app.$("#vpop [data-condpalette] > summary"), "focus skipped the only control in the popout");
  assert.deepEqual(app.errors, []);
});

// ── SM5: the last hit, and what a cast did ──────────────────────────────
const sm5Flat = el => el.textContent.replace(/\s+/g, " ").trim();
const sm5Toast = app => app.$("#undotoast .toast-msg").textContent;
const sm5Hit = (app, fields) => { app.click('[data-sec="trackers"]'); app.click("[data-hitopen]"); for (const [k, v] of Object.entries(fields)) setHit(app, k, v); app.click("[data-hitapply]"); };

test("SM5 11: HP's popover shows the last hit, and nothing before the first", () => {
  const app = openSheet(lockedCharacter(), "trackers");
  app.click('[data-vpop="hp"]');
  assert.equal(app.$("#vpop [data-lasthit]"), null, "a last hit before any hit");
  sm5Hit(app, { damage: "3" });
  app.click('[data-sec="main"]');
  const hp = () => { if (!app.$("#vpop [data-dmg]")) app.click('[data-vpop="hp"]'); };
  hp();
  const line = () => sm5Flat(app.$("#vpop [data-lasthit]"));
  assert.match(line(), /^Last hit \d{4}-\d\d-\d\d \d\d:\d\d 3 Ballistic → 3 through · −3 HP$/);
  assert.ok(app.$("#vpop [data-lasthit]").compareDocumentPosition(app.$("#vpop [data-dmg]")) & app.window.Node.DOCUMENT_POSITION_FOLLOWING, "not above the stepper");
  // Healing and Hurt leave it; undoing a hit takes it away.
  app.click('#vpop [data-dmg="1"]');
  assert.match(line(), /3 Ballistic/);
  app.click("[data-toastundo]");
  app.click('[data-sec="trackers"]');
  hp();
  assert.match(line(), /3 Ballistic/);
  app.click('[data-sec="progression"]');
  app.click("#main [data-undolast]");
  app.click('[data-sec="trackers"]');
  hp();
  assert.equal(app.$("#vpop [data-lasthit]"), null, "the undone hit is still the last hit");
  assert.deepEqual(app.errors, []);
});

test("SM5 12: a hit's line and toast say how its check went, and nothing when there was none", () => {
  const cases = [
    [{ damage: "20", shock: "pass" }, "Shock Check passed"], [{ damage: "20", shock: "fail" }, "Shock Check failed"],
    [{ damage: "25", atZero: "pass" }, "check at zero passed"], [{ damage: "25", atZero: "fail" }, "check at zero failed"],
    [{ damage: "3" }, null],
  ];
  for (const [fields, words] of cases) {
    const app = openSheet(lockedCharacter(), "trackers");
    sm5Hit(app, fields);
    const label = activeChar(app).audit.at(-1).label;
    assert.equal(sm5Toast(app), label);
    if (words) assert.ok(label.endsWith(` · ${words}`), label);
    else assert.doesNotMatch(label, /Shock Check|check at zero/);
    assert.deepEqual(app.errors, []);
  }
});

// The panel on a row of the Grimoire, with the roll typed.
const sm5Cast = (rows, { left = 3, mutate = () => {}, hits, duds = "0", tens, pick = 0 } = {}) => {
  const ch = castFixture(rows, left); mutate(ch);
  const app = openSheet(ch, "character");
  app.click(`[data-castopen="${pick}"]`);
  if (hits !== undefined) { setCast(app, "hits", hits); setCast(app, "duds", duds); }
  if (tens !== undefined) setCast(app, "tens", tens);
  return app;
};
const does = app => app.$$("#modal [data-castdoes] > *").map(sm5Flat);
const doesOne = (app, what) => { const el = app.$(`#modal [data-${what}]`); return el ? sm5Flat(el) : null; };
const spAmount = (ch, id) => { const s = Engine.spellById(id); return Engine.spAmounts(ch, s); };
const th = (rows, id) => Engine.grimoire(castFixture(rows, 3)).lines.find(l => l.id === id).th;

test("SM5 13: a cast that works says what it does, and the toast adds the amount", () => {
  const app = sm5Cast(["firebolt"], { hits: String(th(["firebolt"], "firebolt")) });
  const n = spAmount(castFixture(["firebolt"]), "firebolt").effect.value;
  assert.equal(doesOne(app, "casteffect"), `What it does: ${n} (SP Damage)`);
  assert.equal(doesOne(app, "casttier"), null);
  app.click("#modal [data-castapply]");
  assert.equal(sm5Toast(app), `Firebolt: Manifest · ${n} (SP Damage)`);
  assert.deepEqual(app.errors, []);
});

const sm5Tiers = app => app.$$("#modal [data-casttier]").map(el => sm5Flat(el).split(" ")[0]);

test("SM5 13: 1x, then each tier up to the one reached, the label says Base effect, and the toast has no amount", () => {
  const need = th(["firebolt"], "firebolt");
  for (const [over, keys] of [[1, ["1x"]], [3, ["1x", "2x+"]]]) {
    const app = sm5Cast(["firebolt"], { hits: String(need + over) });
    assert.match(doesOne(app, "casteffect"), /^Base effect: /);
    assert.deepEqual(sm5Tiers(app), keys, `at ${over}x`);
    app.click("#modal [data-castapply]");
    assert.equal(sm5Toast(app), `Firebolt: Overflow ${over}x`);
  }
});

test("SM5 13: Chain Lightning and Ice Barrage show 1x to the x reached, each with its own amount", () => {
  for (const id of ["chain-lightning", "ice-barrage"]) {
    const need = th([id], id), sp = spAmount(castFixture([id]), id).overflow;
    for (const [over, keys] of [[2, ["1x", "2x"]], [3, ["1x", "2x", "3x"]], [4, ["1x", "2x", "3x"]]]) {
      const app = sm5Cast([id], { hits: String(need + over) });
      assert.deepEqual(sm5Tiers(app), keys, `${id} at ${over}x`);
      app.$$("#modal [data-casttier]").forEach((el, i) => { const a = sp[keys[i]]; if (a) assert.ok(sm5Flat(el).includes(String(a.value)), `${id} ${keys[i]} lost its ${a.value}`); });
    }
  }
});

test("SM5 13: a Manifest with 10s has a tier; a Rupture and a Fizzle have no lines", () => {
  const need = th(["firebolt"], "firebolt");
  const tens = sm5Cast(["firebolt"], { hits: String(need), tens: "1" });
  assert.match(tens.$("[data-castout]").textContent, /Manifest, 1x/);
  assert.match(doesOne(tens, "casttier"), /^1x /);
  const rupture = sm5Cast(["firebolt"], { hits: "0", duds: "3" });
  assert.deepEqual(does(rupture), []);
  const fizzle = sm5Cast(["firebolt"], { hits: "1" });
  assert.equal(fizzle.$("[data-castout]").dataset.castout, "fizzle");
  assert.deepEqual(does(fizzle), []);
});

test("SM5 13: your own spell shows what you typed, whole, and no attack or defense", () => {
  const cols = Engine.archPanels(lockedCharacter()).find(x => x.type === "grimoire").columns;
  const own = ownSpell({ [cols[4]]: "Burns the door down", [cols[5]]: "Burns the wall too" });
  const plain = sm5Cast([own], { hits: "2" });
  assert.deepEqual(does(plain), ["What it does: Burns the door down"]);
  const over = sm5Cast([own], { hits: "4" });
  assert.deepEqual(does(over), ["Base effect: Burns the door down", "Overflow: Burns the wall too"]);
  const bare = sm5Cast([ownSpell()], { hits: "4" });
  assert.deepEqual(does(bare), []);
});

test("SM5 13: Something else and a Talisman get none of the lines", () => {
  const app = openSheet(castFixture(["firebolt"]), "character");
  app.click('[data-sec="main"]');
  app.click('[data-vpop="tol"]');
  app.click("#vpop [data-popcast]");
  setCast(app, "tn", "8"); setCast(app, "th", "1"); setCast(app, "hits", "3"); setCast(app, "duds", "0");
  assert.deepEqual(does(app), []);
  const talisman = sm5Cast(["firebolt"], { mutate: ch => { ch.archetypeChoices.disciplines = { evocation: 3, enchantment: 1 }; } });
  const form = talisman.$('#modal [data-cast="form"]');
  assert.ok(form, "no Form choice");
  setCast(talisman, "form", [...form.options].map(o => o.value).find(v => v !== "evocation"));
  setCast(talisman, "hits", "4"); setCast(talisman, "duds", "0");
  assert.deepEqual(does(talisman), []);
});

test("SM5 13: TH 0 says what it does under No roll, and Done toasts it and writes nothing", () => {
  const ch = castFixture(["dart"]);
  ch.panelData.grimoire[0].stage = "mastered";
  const app = openSheet(ch, "character");
  const audit = activeChar(app).audit.length;
  app.click('[data-castopen="0"]');
  assert.ok(app.$("#modal [data-castnoroll]"), "Dart mastered isn't TH 0");
  const n = spAmount(ch, "dart").effect.value;
  assert.equal(doesOne(app, "casteffect"), `What it does: ${n} (½ SP Damage)`);
  assert.equal(doesOne(app, "casttier"), null);
  app.click("#modal [data-castapply]");
  assert.equal(sm5Toast(app), `Dart: Manifest · ${n} (½ SP Damage)`);
  assert.equal(activeChar(app).audit.length, audit);
  assert.deepEqual(app.errors, []);
});

test("SM5 14: a Dodge spell gives the Spell Attack; a mind spell, an area spell and a harmless one don't", () => {
  const value = Engine.grimoire(castFixture(["firebolt"])).spellAttack.value;
  const bolt = sm5Cast(["firebolt"], { hits: "2" });
  assert.equal(doesOne(bolt, "castattack"), `Spell Attack 1d10 + ${value}`);
  assert.equal(doesOne(bolt, "castdefend"), "Defending: Dodge");
  assert.equal(bolt.$("#modal [data-castpain]"), null, "a Pain note with no Pain");
  for (const [id, defending] of [["command", /^Defending: WILL Essence$/], ["fireball", /^Defending: Scramble$/], ["soothe", /^Defending: WILL Essence, if unwilling$/], ["gust", /^Defending: Dodge$/]]) {
    const app = sm5Cast([id], { hits: "6" });
    assert.equal(doesOne(app, "castattack"), null, id);
    assert.match(doesOne(app, "castdefend"), defending, id);
  }
  const hurt = sm5Cast(["firebolt"], { hits: "2", mutate: ch => { ch.trackers.damage = 20; } });
  assert.equal(sm5Flat(hurt.$("#modal [data-castpain]")), "Your Pain isn't in this number. Ask your GM whether it counts.");
});

test("SM5 14: Conditions that take from all rolls or attacks are named under the Spell Attack, and only those", () => {
  const value = Engine.grimoire(castFixture(["firebolt"])).spellAttack.value;
  const hold = ids => ch => { for (const id of ids) assert.equal(Engine.addCondition(ch, { id, location: "torso" }).ok, true, id); };
  const said = ids => { const app = sm5Cast(["firebolt"], { hits: "2", mutate: hold(ids) });
    assert.equal(doesOne(app, "castattack"), `Spell Attack 1d10 + ${value}`, ids.join()); return sm5Flat(app.$("#modal [data-castcond]")); };
  assert.equal(said(["burning"]), "Conditions aren't in this number: Burning −1.");
  assert.equal(said(["prone"]), "Conditions aren't in this number: Prone −3.");
  assert.equal(said(["frightened"]), "Conditions aren't in this number: Frightened −1 while the source is present.");
  assert.equal(said(["frightened", "burning", "prone", "deafened", "bleeding"]), "Conditions aren't in this number: Burning −1, Prone −3, Frightened −1 while the source is present.");
  for (const ids of [[], ["deafened", "bleeding", "grappled"]]) assert.equal(sm5Cast(["firebolt"], { hits: "2", mutate: hold(ids) }).$("#modal [data-castcond]"), null, ids.join());
  assert.equal(sm5Cast(["command"], { hits: "6", mutate: hold(["prone"]) }).$("#modal [data-castcond]"), null, "no Spell Attack to qualify");
});

test("SM5 14: every defending in the book is said behind its label, and None isn't", () => {
  const seen = new Set();
  for (const s of D.spells) {
    if (seen.has(s.defending) || s.th === null || s.disciplines) continue;
    seen.add(s.defending);
    const app = sm5Cast([s.id], { hits: "12" });
    const said = doesOne(app, "castdefend");
    if (s.defending === "None" || !s.defending) assert.equal(said, null, s.id);
    else assert.ok(said && said.startsWith("Defending: "), `${s.id}: ${said}`);
    assert.deepEqual(app.errors, [], s.id);
  }
});

test("SM5 13: F57's Mend Flesh keeps its note beside its amount", () => {
  const app = sm5Cast(["mend-flesh"], { hits: "4" });
  assert.match(app.$("#modal [data-castdoes]").textContent, /F57|Health Levels/);
  assert.ok(app.$("#modal [data-castdoes] .flag"), "no note");
});

test("SM5 15: a Fizzle that spent TOL on Aid is logged as a Fizzle", () => {
  const app = openSheet(boundFixture(6), "character");
  app.click('[data-castopen="0"]');
  setCast(app, "intervention", true); setCast(app, "hits", "0"); setCast(app, "duds", "3");
  assert.equal(app.$("[data-castout]").dataset.castout, "fizzle");
  app.click("#modal [data-castapply]");
  assert.equal(activeChar(app).audit.at(-1).label, "Dart: Aid (TOL −4) · Fizzle");
  assert.equal(sm5Toast(app), "Dart: Aid (TOL −4) · Fizzle");
  assert.deepEqual(app.errors, []);
});

test("SM5 15: a cast that changes nothing says so and writes nothing", () => {
  const need = th(["firebolt"], "firebolt");
  const n = spAmount(castFixture(["firebolt"]), "firebolt").effect.value;
  for (const [hits, want] of [[String(need), `Firebolt: Manifest · ${n} (SP Damage)`], ["1", "Firebolt: Fizzle"]]) {
    const app = sm5Cast(["firebolt"], { hits });
    const audit = activeChar(app).audit.length;
    app.click("#modal [data-castapply]");
    assert.equal(sm5Toast(app), want);
    assert.equal(activeChar(app).audit.length, audit, `${want} wrote a line`);
    assert.equal(app.$("#undotoast [data-toastundo]"), null, "an Undo for nothing");
    assert.equal(app.window.document.activeElement, app.$('[data-castopen="0"]'), "focus didn't go back to Cast");
    assert.deepEqual(app.errors, []);
  }
});

// ── SM7: an own spell's top line says the numbers it is cast at (W188), and Master says when it won't lower one (W191). ──
test("SM7: an own spell's top line is what the cast uses", () => {
  const cols = Engine.archPanels(lockedCharacter()).find(x => x.type === "grimoire").columns;
  const row = (name, tn, th, stage = "improvised") => ownSpell({ [cols[0]]: name, [cols[2]]: tn, [cols[3]]: th, stage });
  const ch = castFixture([row("Printed", "8", "2"), row("Held low", "3", "1"), row("Words", "7+", "half"), row("No TH", "8", ""), row("Known", "8", "2", "known")], 3);
  ch.archetypeChoices.origin = "book";
  const app = openSheet(ch, "character");
  const top = i => app.$$("#main .spell.own .sp-line")[i].querySelector(".sub").textContent;
  assert.match(top(0), /TN 8 \/ TH 3$/);
  assert.match(top(2), /TN 7\+ \/ TH half$/);
  assert.match(top(3), /TN 8$/);
  assert.match(top(4), /TN 8 \/ TH 2$/);
  for (const i of [0, 1, 4]) {
    const [, tn, th] = top(i).match(/TN (\d+) \/ TH (\d+)/);
    app.click(`[data-castopen="${i}"]`);
    assert.match(app.$("[data-castroll]").textContent, new RegExp(`TN ${tn} · need ${th}\\b`), `row ${i}: ${top(i)}`);
    app.click("#modal [data-modalclose]");
  }
  assert.deepEqual(app.errors, []);
});

test("SM7: Master says when it won't lower a spell's TH, and only there", () => {
  const ch = castFixture(["everlight", "firebolt"], 3);
  ch.archetypeChoices.origin = "book";
  ch.archetypeChoices.disciplines = { evocation: 3, enchantment: 1 };
  ch.progression.ip.log.push({ date: "2026-01-01T00:00:00.000Z", kind: "grant", amount: 500, note: "" });
  const app = openSheet(ch, "character");
  const btn = id => app.$(`#main [data-spellmaster="${id}"]`);
  const said = app.$$("#main .master-idle");
  assert.deepEqual(said.map(p => p.textContent), ["Mastering it won't lower its TH right now: 2 is as low as Enchantment goes."]);
  assert.equal(btn("everlight").getAttribute("aria-describedby"), said[0].id);
  assert.ok(!btn("everlight").disabled, "Master can still be pressed");
  assert.equal(btn("everlight").getAttribute("title"), null);
  assert.equal(btn("firebolt").getAttribute("aria-describedby"), null);
  assert.deepEqual(app.errors, []);
});
