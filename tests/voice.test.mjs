/**
 * Voice enforcement — maintainer content must not reach a player.
 *
 * The app was built to be demonstrated, so it narrated its own roadmap:
 * "Session tracking arrives in Phase 3", "this archetype ships as TBD", a
 * literal "F14 — pending a ruling from D." Separately, `flagNote` is written
 * for Ken and Deighton — flag ids, data-file field paths — and the app
 * rendered it verbatim to whoever was making a character.
 *
 * Batch 2 split the audiences (Decision 70) and moved state copy into
 * `appCopy` (Decision 71). This file is what stops it coming back: it renders
 * the whole app and reads every string a player can see.
 *
 * If you are here because this test failed, you have not broken a style rule —
 * you have shipped a maintainer note to a player. See docs/VOICE-APP.md.
 */
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { boot, loadEngine } from "./harness.mjs";
import { GM_ON, openSheet, pickFromCatalog, tableCard, type } from "./smokekit.mjs";

const { Engine, D } = loadEngine();

function lockedCharacter() {
  const ch = Engine.newCharacter();
  ch.identity.name = "Test Subject";
  ch.identity.archetype = "arcanist";
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  ch.creation.locked = true;
  return ch;
}

/**
 * Visible text only. The single-file build inlines shadows-data.js into a
 * <script> tag, and `body.textContent` happily returns the entire game data —
 * which made the first version of this test "fail" on notes nobody could see.
 * Strip script/style, then read.
 */
function visibleText(app) {
  const clone = app.doc.body.cloneNode(true);
  for (const el of [...clone.querySelectorAll("script, style")]) el.remove();
  return clone.textContent;
}

// CH2a: what chrome rendered, kept apart so a test can read it alone.
const CHROME_PARTS = [];

/** Every string a player can read: all nine sheet tabs, plus each wizard step. */
function renderedCorpus() {
  const parts = [];

  // Every archetype's sheet, with its first specialization chosen, and Admin
  // mode once (C13): copy on the sheet only renders for the archetype that
  // owns it, so one Arcanist never read a Werewolf's or a Professional's.
  for (const arch of D.archetypes) {
    const ch = lockedCharacter();
    ch.identity.archetype = arch.id;
    const first = ((arch.specialization || {}).options || [])[0];
    ch.archetypeChoices.specialization = first ? [first.id] : [];
    const app = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
    app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
      .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
    for (const id of app.$$("[data-sec]").map(t => t.dataset.sec)) {
      app.click(`[data-sec="${id}"]`);
      parts.push(visibleText(app));
    }
    if (arch === D.archetypes[0]) {
      app.click("[data-menu-toggle]"); app.click("[data-admin]");
      parts.push(visibleText(app));
    }
  }

  const sheet = boot({ storage: { "shadows.active.v1": { ch: lockedCharacter(), section: "main" } } });
  sheet.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new sheet.window.MouseEvent("click", { bubbles: true }));
  // What's new is every release note a player can open (Decision 123). It's
  // written in CHANGELOG.md, next to maintainer prose, so it's read here too.
  sheet.click("[data-whatsnew]");
  const notes = sheet.$("#modal .whatsnew");
  if (!notes || notes.textContent.length < 2000) throw new Error("What's new didn't render its notes");
  parts.push(visibleText(sheet));
  sheet.click("#modal [data-modalclose]");

  // CH2a (Decision 347): chrome, on Loadout, in its two dialogs and in print: a Professional with an NCI, a Frame and a Mod, an
  // Enforcer with its Interpreter's NCI, a Vampire, and an Arcanist whose file holds an NCI.
  const chrome = [], chromePush = x => { parts.push(x); CHROME_PARTS.push(x); };
  const pro = lockedCharacter(); pro.identity.archetype = "professional";
  Engine.installCyberware(pro, { category: "nci", class: "class-ii" });
  const fr = Engine.installCyberware(pro, { category: "frame", name: "Cyber arm", location: "arm", side: "left", modSlots: 2, sanCost: 3, shop: { name: "Doc Ruiz", chopshop: true, discount: 25 }, price: 4000 });
  Engine.installCyberware(pro, { category: "mod", name: "Jolt contacts", frame: fr.rid, modSlots: 1, energy: 3 });
  Engine.installCyberware(pro, { category: "implant", name: "Pain inhibitor", location: "torso", singleUse: true, energy: 1 });
  chrome.push(pro);
  const enf = lockedCharacter(); enf.identity.archetype = "professional"; enf.archetypeChoices.specialization = ["enforcer"];
  chrome.push(enf);
  const enfIssued = JSON.parse(JSON.stringify(enf)); Engine.installIssued(enfIssued); chrome.push(enfIssued);
  const vamp = lockedCharacter(); vamp.identity.archetype = "vampire"; vamp.archetypeChoices.specialization = ["draugur"]; chrome.push(vamp);
  const filed = lockedCharacter(); filed.cyberware = [{ rid: "CY-AAAAAAAA", custom: true, category: "nci", class: "class-i" }]; chrome.push(filed);
  const dead = lockedCharacter(); dead.identity.archetype = "professional";
  dead.cyberware = [{ rid: "CY-BBBBBBBB", custom: true, category: "implant", name: "Arm blade", location: "arm", side: "left", energy: 2 }]; chrome.push(dead);
  // Fixed TAGs: a random one can hold a group that reads as a flag id (F693), and the sheet and the print both show it.
  chrome.forEach((ch, i) => { ch.meta.id = `TAG-0ABC-0DEF-000${i}`; });
  for (const ch of chrome) {
    const app = boot({ storage: { "shadows.active.v1": { ch, section: "loadout" } } });
    app.$$("#main button").find(b => /Open sheet/.test(b.textContent)).dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
    app.click('[data-sec="loadout"]');
    chromePush(visibleText(app));
    for (const sel of ["#main button[data-cy-nci]", "#main [data-cy-add]", "#main [data-cy-class]"]) {
      const b = app.$(sel);
      if (!b) continue;
      b.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
      chromePush(app.$("#modal").textContent);
      app.click("#modal [data-modalclose]");
    }
    const box = app.doc.createElement("div"); box.innerHTML = app.window.renderPrintView(JSON.parse(JSON.stringify(ch)));
    chromePush(box.textContent);
  }

  // Wizard: resume a draft parked on each step in turn. Every archetype gets a
  // pass, because the draft/tbd copy only renders for the unfinished ones.
  for (const arch of D.archetypes) {
    for (let step = 0; step < D.creationFlow.steps.length + 1; step++) {
      const ch = Engine.newCharacter();
      ch.identity.name = "Vex";        // never a status word — see the check below
      ch.identity.archetype = arch.id;
      ch.creation.powerLevel = D.powerLevels[0].id;
      ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
      const app = boot({ storage: { "shadows.draft.v1": { ch, step, maxReached: step } } });
      const resume = app.$("[data-open]");
      if (!resume) continue;
      resume.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
      parts.push(visibleText(app));
    }
  }
  // WZ4: the Skills step with Martial Arts trained (its style note is drawn only then) and a skill's strip open, its
  // spoken labels too.
  {
    const ch = Engine.newCharacter();
    ch.identity.name = "Vex";
    ch.identity.archetype = "professional";
    ch.creation.powerLevel = D.powerLevels[0].id;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    ch.skills["martial-arts"] = { rank: 2, ipe: 0 };
    const step = D.creationFlow.steps.findIndex(s => s.id === "skills");
    const app = boot({ storage: { "shadows.draft.v1": { ch, step, maxReached: step } } });
    app.click("[data-open]");
    app.click('#main [data-ranks="skill|stealth"]');
    if (!app.$("#main .ranks")) throw new Error("WZ4: no strip to read");
    parts.push(visibleText(app), app.$$("#main .ranks, #main .ranks button, #main [data-ranks]").map(e => e.getAttribute("aria-label")).join("\n"));
  }
  return parts.join("\n");
}

// S31 (Decision 278): GM mode's Help is data a GM reads, not rendered in any screen this corpus boots, so its strings go in as they are.
const gmGuideText = () => { const out = []; (function walk(v) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); })(D.gmGuide); return out.join("\n"); };
// K1: the sheet's Help is drawn only when a player opens it, so its strings go in as they are, with the rest of the walk.
const sheetGuideText = () => { const out = []; (function walk(v) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); })(D.sheetGuide); return out.join("\n"); };
const CORPUS = renderedCorpus() + "\n" + gmGuideText() + "\n" + sheetGuideText();

test("the corpus actually rendered something", () => {
  // Guards the guard: if boot silently failed, every assertion below passes.
  assert.ok(CORPUS.length > 20000, `corpus is only ${CORPUS.length} chars — did the app render?`);
  // ...and that it is RENDERED text, not the inlined data script.
  assert.ok(!CORPUS.includes("SHADOWS_DATA"), "corpus still contains script source");
  assert.match(CORPUS, /Intake Ledger/);
  assert.match(CORPUS, /NYTE CITY REGISTRY/);
});

test("no flagNote reaches a player (Decision 70)", () => {
  // flagNote is maintainer text by definition. Collect every one in the data
  // and prove none of it is on screen. playerNote is what renders instead.
  const notes = [];
  (function walk(o) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o.flagNote === "string") notes.push(o.flagNote);
    for (const k of Object.keys(o)) walk(o[k]);
  })(D);
  assert.ok(notes.length > 0, `expected the flag notes to still exist, found ${notes.length}`);

  const leaked = notes.filter(n => CORPUS.includes(n.slice(0, 40)));
  assert.deepEqual(leaked.map(n => n.slice(0, 60)), [],
    "a maintainer flagNote is rendering — pass the entry to flagHtml, not the note");
});

test("the app never narrates its own build state", () => {
  // Roadmap language aimed at a player. These are the exact shapes that were
  // in the file: a phase number, release vocabulary, an internal shorthand.
  const banned = [
    [/\bPhase \d/i,            'a phase number ("arrives in Phase 3")'],
    [/\bships as\b/i,          'release vocabulary ("ships as TBD")'],
    [/\bcoming soon\b/i,       '"coming soon" — the app promises nothing about its future'],
    [/\bconfirm with D\b/i,    '"confirm with D" — a player does not know who D is'],
    [/\bflagged for D\b/i,     '"flagged for D"'],
    [/\bDesign flag\b/i,       '"Design flag" — designer vocabulary'],
    [/\bpending a ruling\b/i,  '"pending a ruling"'],
    [/\bstubbed\b/i,           '"stubbed"'],
    [/\bWIP\b/,                '"WIP"'],
    [/\bTBD\b/,                '"TBD"'],
    [/\bF\d{1,2}:/,            'an internal flag id ("F14:")'],
    [/\bDecision \d/,           'a ledger number ("Decision 56")'],
  ];
  const found = banned.filter(([re]) => re.test(CORPUS)).map(([re, why]) => {
    const m = re.exec(CORPUS);
    const at = CORPUS.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, " ");
    return `${why} — …${at}…`;
  });
  assert.deepEqual(found, []);
});

test("state copy lives in appCopy, so the voice is a data edit (Decision 71)", () => {
  for (const k of ["unsettledLabel", "unsettledRule", "statusLabel",
                   "specializationUnwritten", "applyFromText"]) {
    assert.ok(D.appCopy[k], `appCopy.${k} is missing`);
  }
  // A raw status must never be what the player reads.
  for (const s of ["draft", "tbd"]) {
    assert.ok(D.appCopy.statusLabel[s], `appCopy.statusLabel.${s} is missing`);
    assert.notEqual(D.appCopy.statusLabel[s], s, `statusLabel.${s} still shows the raw status`);
  }
  // The fallback has to carry the whole job when an entry has no playerNote.
  assert.match(CORPUS, new RegExp(D.appCopy.unsettledLabel));

  const inUse = new Set(D.archetypes.map(a => a.status).filter(s => s !== "final"));
  assert.ok(inUse.size > 0, "no unfinished archetypes left to check");
  for (const s of inUse) assert.ok(CORPUS.includes(D.appCopy.statusLabel[s]));
});

test("no element renders a raw status as its own text", () => {
  // Corpus scanning cannot catch this: three sites render a status badge, so
  // reverting one still leaves the labels on screen, and banning the bare word
  // "draft" would fire on the home screen's legitimate "Resume draft". Check
  // the DOM instead — a LEAF element whose entire text is a raw status is a
  // badge that stopped going through statusLabel().
  const raw = new Set(Object.keys(D.appCopy.statusLabel));
  const offenders = [];

  const scan = app => {
    for (const el of [...app.doc.querySelectorAll("body *")]) {
      if (el.children.length) continue;                       // leaves only
      const t = (el.textContent || "").trim().toLowerCase();
      if (raw.has(t)) offenders.push(`<${el.tagName.toLowerCase()} class="${el.className}">${t}`);
    }
  };

  for (const arch of ["cyborg", "arcanist"]) {
    const ch = Engine.newCharacter();
    // NOT "Draft" — the character's own name renders in the header and vitals,
    // and would trip the raw-status check below on its own fixture.
    ch.identity.name = "Vex"; ch.identity.archetype = arch;
    ch.creation.powerLevel = D.powerLevels[0].id;
    ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    const w = boot({ storage: { "shadows.draft.v1": { ch, step: 3, maxReached: 7 } } });
    w.$("[data-open]").dispatchEvent(new w.window.MouseEvent("click", { bubbles: true }));
    scan(w);

    const locked = { ...JSON.parse(JSON.stringify(ch)) };
    for (const id of Object.keys(locked.stats)) locked.stats[id].base = 5;
    locked.creation.locked = true;
    const s = boot({ storage: { "shadows.active.v1": { ch: locked, section: "archetype" } } });
    const open = s.$$("#main button").find(b => /Open sheet/.test(b.textContent));
    open.dispatchEvent(new s.window.MouseEvent("click", { bubbles: true }));
    for (const sec of ["main", "character"]) { s.click(`[data-sec="${sec}"]`); scan(s); }
  }
  assert.deepEqual(offenders, [], "a status badge is printing the raw status instead of appCopy.statusLabel");
});

test("every flagged entry a player meets says something in voice", () => {
  // Not every flag needs its own playerNote — the appCopy fallback covers them.
  // What must never happen is a flagged entry rendering nothing at all.
  const flagged = [];
  (function walk(o, path) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (o.flagged === true) flagged.push({ path, id: o.id || path, playerNote: o.playerNote });
    for (const k of Object.keys(o)) walk(o[k], path ? `${path}.${k}` : k);
  })(D, "");

  assert.ok(flagged.length > 0, "no flagged entries left — did a data edit clear them all?");
  for (const f of flagged) {
    if (f.playerNote === undefined) continue;                 // falls back, fine
    assert.equal(typeof f.playerNote, "string", `${f.id}: playerNote must be a string`);
    assert.ok(f.playerNote.length > 10, `${f.id}: playerNote is too short to say anything`);
    assert.doesNotMatch(f.playerNote, /\bF\d{1,2}\b|confirm with D|TBD|WIP|Phase \d/,
      `${f.id}: playerNote is written in maintainer voice`);
  }
});

// A minus is a minus (S13a's SQ7, Ken 2026-10-09): a negative number reads −1,
// the true minus, wherever it's shown. A hyphen is for words, `–` for a range.
// A hyphen before a digit, with no letter or digit before it (so not 1d4-1 or 5-8),
// is a hyphen standing in: " -1", "(-2)", "Ç-50".
const HYPHEN_MINUS = /(^|[^\w-])-\d/;

test("a minus is a minus: no data text a player reads writes one with a hyphen", () => {
  const found = [];
  (function walk(v, path) {
    if (typeof v === "string") { if (HYPHEN_MINUS.test(v)) found.push(`${path}: ${v.slice(0, 60)}`); return; }
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) if (k !== "flagNote") walk(x, path ? `${path}.${k}` : k);
  })(D, "");
  assert.deepEqual(found, [], "write a negative number with − (U+2212), not a hyphen");
});

test("a minus is a minus: a negative modifier, a spend and a lowered score read −", () => {
  const ch = lockedCharacter();
  ch.stats.BOD.base = 3;                       // a −1 modifier, on Main and Stats
  Engine.addCredits(ch, -50, "a bribe");       // a spend in the Çredits journal
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const seen = [];
  for (const id of app.$$("[data-sec]").map(t => t.dataset.sec)) {
    app.click(`[data-sec="${id}"]`);
    const text = visibleText(app);
    for (const line of text.split("\n")) if (HYPHEN_MINUS.test(line)) seen.push(`${id}: ${line.trim().slice(0, 80)}`);
    if (id === "main") assert.ok(text.includes("−1"), "BOD 3's modifier should read −1 on Main");
  }
  assert.deepEqual(seen, [], "a negative number rendered with a hyphen");
});

test("P18 7: the effect tags and their templates are player copy (Decision 231)", () => {
  // Rule text, held text, byRank lines and every computed tag, read the way a player reads them.
  const lines = [];
  for (const kind of ["advantage", "disadvantage"]) for (const d of kind === "advantage" ? D.advantages : D.disadvantages) {
    for (const g of (d.grants || []).filter(x => x && x.type === "rule")) {
      lines.push(g.ruleText, g.heldText, ...(Array.isArray(g.byRank) ? g.byRank.filter(v => typeof v === "string") : []));
    }
    for (const t of Engine.effectTagsFor(kind, d.id, null)) lines.push(t.text);
  }
  lines.push(...Object.values(D.effectTags), ...Object.values(D.effectTagsHeld));   // Decision 232
  lines.push(D.appCopy.expertHint);                                                   // P13: the toggle's hint
  const text = lines.filter(s => typeof s === "string").join("\n");
  assert.ok(text.length > 5000, "the tag copy didn't gather");
  for (const [re, why] of [[/\bPhase \d/i, "a phase number"], [/\bTBD\b/, "TBD"], [/\bWIP\b/, "WIP"], [/\bF\d{1,2}\b/, "a flag id"],
    [/\bconfirm with D\b/i, "confirm with D"], [/\bpending a ruling\b/i, "pending a ruling"], [/\bDecision \d+/i, "a decision number"], [/\bundefined\b/, "undefined"]])
    assert.ok(!re.test(text), `player copy has ${why}: ${(re.exec(text) || [""])[0]}`);
  // And on the CP step, where a player reads them: Blood Lust's rule shows.
  // (Its Sanity cut is a computed row since P20a; the first rule row left is the Sanity Check.)
  const rule = (D.disadvantages.find(d => d.id === "blood-lust").grants.find(g => g.type === "rule") || {}).ruleText;
  assert.ok(rule && CORPUS.includes(rule.slice(0, 40)), "the CP step doesn't show Blood Lust's rule");
});

// U4 (findings 30, 37): the table's words, not the software's. None of these is back in src/.
test("U4: the software words are gone", () => {
  const src = readdirSync(new URL("../src/ui/", import.meta.url)).filter(n => n.endsWith(".js"))
    .map(n => readFileSync(new URL("../src/ui/" + n, import.meta.url), "utf8")).join("\n");
  // "formula ${" left this list with Decision 293: an NPC's builder and read view say "formula N" on purpose.
  for (const old of ["not in the Gear tables", "Slot in a pack with site profiles to use one here.",
    "No pack slotted in. A pack is a file of threats your GM material came with.", "isn't kept anywhere else unless you've exported the table",
    "aren't kept anywhere else unless you've exported the table"])
    assert.equal(src.includes(old), false, "\"" + old + "\" is back in src/ui");
});

// W169 (GQ106): importing a pack is "import", wherever a GM reads it. Comments may say what they like.
test("W169: no \"slot in\" reaches a GM", () => {
  const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const files = readdirSync(new URL("../src/ui/", import.meta.url)).filter(n => n.endsWith(".js")).map(n => "../src/ui/" + n)
    .concat(["../src/data/shadows-data.js"]);
  const re = /slot(?:ted|ting|s)?[- ](?:in\b|a pack|packs|one in)|slotted(?:-in)? pack/i;
  for (const f of files) {
    const hit = strip(readFileSync(new URL(f, import.meta.url), "utf8")).split("\n").find(l => re.test(l));
    assert.equal(hit, undefined, f + " says slot in: " + (hit || "").trim().slice(0, 120));
  }
});

// E5: the check above reads an unhurt character, and Pain is the one place a hyphen stood in for a minus. This one is hurt
// (damage through the engine's own Health Levels), and reads what a screen reader or a hover reads too.
test("a minus is a minus: a hurt character's Pain reads −, in text and in attributes", () => {
  const ch = lockedCharacter();
  ch.trackers.damage = Engine.health(ch).hpPer * 4;
  ch.progression.ip.log.push({ kind: "spend", amount: 7, targetType: "skill", targetId: "handguns", via: {}, mp: 0 });   // more IP spent than earned
  assert.ok(Engine.ipState(ch).available < 0, "the fixture should owe IP, so the IP pill and rows read a negative number");
  assert.ok(Engine.painState(ch).level >= 1 && !Engine.painState(ch).down, "the fixture must be hurt but standing, so the pill shows its penalty");
  const app = boot({ storage: { "shadows.active.v1": { ch, section: "main" } } });
  app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const seen = [];
  let sawPain = 0;
  for (const id of app.$$("[data-sec]").map(t => t.dataset.sec)) {
    app.click(`[data-sec="${id}"]`);
    for (const line of visibleText(app).split("\n")) {
      if (/Pain Lv|all (skill )?checks take|Essence/.test(line)) sawPain++;
      if (HYPHEN_MINUS.test(line)) seen.push(`${id}: ${line.trim().slice(0, 80)}`);
    }
    // a number in its own element (the vitals pill's <small>) has nothing before it for the line scan to see
    const toggle = app.$("[data-vitals-toggle]");
    if (toggle) toggle.dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));   // the drawer holds the IP row
    for (const el of app.$$("#main *, .vbar *, #vdrawer *")) if (!el.children.length && HYPHEN_MINUS.test(el.textContent)) seen.push(`${id} <${el.tagName.toLowerCase()}>: ${el.textContent.slice(0, 40)}`);
    for (const el of app.$$("[title], [aria-label], [placeholder]"))
      for (const a of ["title", "aria-label", "placeholder"]) {
        const v = el.getAttribute(a);
        if (v && HYPHEN_MINUS.test(v)) seen.push(`${id} [${a}]: ${v.slice(0, 80)}`);
      }
  }
  assert.ok(sawPain > 3, "no Pain line was read, so the check proves nothing");
  assert.deepEqual(seen, [], "a Pain number rendered with a hyphen (sheet.js painSummary, painChip, the vitals pill, Main's and Skills' lines)");
});

// W152: the wizard's rail and Vitals pills read a true minus too, not the hyphen the wizard printed before J3.
test("W152: the wizard's overspent pools read with a true minus, in the pills and the rail", () => {
  const ch = Engine.newCharacter();
  ch.identity.name = "Probe";
  ch.identity.archetype = D.archetypes.find(a => !a.writeIn).id;
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8;
  for (const sk of D.skills.slice(0, 5)) ch.skills[sk.id] = { rank: 40, ipe: 0 };
  ch.advantages = D.advantages.slice(0, 40).map(a => ({ id: a.id, rank: 1 }));
  for (const left of [Engine.statPool(ch).total - Engine.statSpent(ch), Engine.skillPool(ch).total - Engine.skillSpent(ch), Engine.cp(ch).left])
    assert.ok(left < 0, `every pool has to be overspent, and one has ${left} left`);
  const steps = D.creationFlow.steps.map(s => s.id);
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: steps.indexOf("skills"), maxReached: steps.length - 1 } } });
  app.$$("#main button").find(b => /Resume draft/.test(b.textContent))
    .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
  const texts = sel => [...app.doc.querySelectorAll(sel)].map(e => e.textContent);
  assert.deepEqual(texts(".vstrip .vpill:not(.toggle) .vv").map(t => /^−\d/.test(t)), [true, true, true], "a pill's overspent pool doesn't read with a true minus");
  assert.deepEqual(texts("#vitals .vrow").filter(t => /^(Stat Points|Skill Points|Character Pts)/.test(t)).map(t => /−\d/.test(t)), [true, true, true], "a rail row's overspent pool doesn't read with a true minus");
  const rail = texts(".vstrip .vv, #vitals .vrow").join("\n");
  assert.doesNotMatch(rail, HYPHEN_MINUS, "the overspent pool reads with a hyphen-minus");
  assert.deepEqual(app.errors, []);
});

// ── J4: spend several at once (Decision 315, W176) ───────────────────
test("J4: the amount's buttons and label say what they do, with no decision number or wish id", () => {
  const app = boot();
  const html = app.window.trkControlHtml("sfr", "SFR", true);
  assert.match(html, /Spend 1 on SFR/, "the + doesn't say what it spends");
  assert.match(html, /Take back 1 from SFR/, "the − doesn't say what it takes back");
  assert.match(html, /SFR amount/, "the field has no label");
  // A count that goes up (a withdrawal step, a load) is added to, not spent. TOL has its own control (CH1, below).
  const up = app.window.trkControlHtml("call-of-the-wild", "Call of the Wild", false);
  assert.match(up, /Add 1 to Call of the Wild/);
  assert.match(up, /Take 1 off Call of the Wild/);
  for (const h of [html, up]) assert.doesNotMatch(h, /Decision|\bW\d|TBD|\bF\d/, "the amount controls name a decision, a wish or TBD");
});

test("CH1: TOL Spent is nowhere a player reads (Decision 346)", () => {
  const custom = D.archetypes.find(a => a.writeIn);
  const make = kind => {
    const ch = lockedCharacter();
    if (kind === "custom") {
      ch.identity.archetype = custom.id;
      ch.archetypeChoices.writeIn = { name: "Wisp", description: "", classification: "mortal", classificationText: "", mechanics: ["magic"], traits: [], vulnerabilities: [] };
    }
    return ch;
  };
  const read = [];
  for (const kind of ["arcanist", "custom"]) {
    const app = boot({ storage: { "shadows.active.v1": { ch: make(kind), section: "main" } } });
    app.$$("#main button").find(b => /Open sheet/.test(b.textContent))
      .dispatchEvent(new app.window.MouseEvent("click", { bubbles: true }));
    assert.ok(app.$('#main [data-vpop="tol"]'), kind + ": no TOL card to open");
    app.click('#main [data-vpop="tol"]');
    read.push(visibleText(app));
    app.click('#vpop [data-tolgain="tol-spent"]');
    app.click('#vpop [data-tolrest="tol-spent"]');
    for (const id of app.$$("[data-sec]").map(t => t.dataset.sec)) { app.click('[data-sec="' + id + '"]'); read.push(visibleText(app)); }
    app.click('[data-sec="trackers"]');
    app.click('#main [data-tolgain="tol-spent"]');
    read.push(visibleText(app));
    for (const el of app.$$("[aria-label]")) read.push(el.getAttribute("aria-label"));
    assert.ok(!app.errors.length, app.errors.join("; "));
  }
  const text = read.join("\n");
  for (const bad of [/TOL Spent/i, /Spent beside TOL/i, /Add \d+ to TOL/, /Take \d+ off TOL/]) assert.doesNotMatch(text, bad, "a player reads " + bad);
  assert.match(text, /Gained 1 Exhaustion/, "the Activity Log doesn't say what was gained");
  assert.match(text, /Rested 1 hour/, "the Activity Log doesn't say what was rested");
  // The data's player-facing strings.
  const strings = [];
  const panels = D.archetypes.flatMap(a => (a.coreMechanic && a.coreMechanic.panels) || []).filter(p => p.id === "tol-spent");
  assert.ok(panels.length >= 2, "both TOL panels are in the data");
  for (const p of panels) strings.push(p.title, p.note, p.atMax);
  strings.push(D.derived.find(d => d.id === "TOL").description, D.spellcraftRules.exhaustion);
  for (const a of D.archetypes.filter(x => x.writeIn)) for (const m of a.writeIn.mechanics) strings.push(m.label, m.note);
  for (const s of strings) assert.doesNotMatch(String(s), /TOL Spent/, "the data says TOL Spent: " + s);
});

test("CH2a: chrome's words carry no flag id, no build state and no ledger number", () => {
  const text = CHROME_PARTS.join("\n");
  assert.ok(text.length > 3000 && /Cybernetics/.test(text) && /Install an NCI/.test(text) && /Needs an NCI to run/.test(text), "chrome rendered");
  for (const re of [/\bF\d{1,3}\b/, /\bTBD\b/, /\bCHQ\d+/, /Decision \d+/i, /\bCH[1-6]\b/, /confirm with D/i, /Maximum SAN (drops|falls|is lowered|moves)/i])
    assert.doesNotMatch(text, re, String(re));
});

// ── DUR: what armor loses is Durability (Decision 417) ────────────────────
// INT is Intelligence, and only that. One name is let through: the cyberware part, which is the book's.
const STRUCTURAL = /Structural Integrity Reinforcement/g;
// Where data says INT it means the Stat. Any other use is armor's old letters.
const INTELLIGENCE = /^INT$|\bINT(?=, COOL| Essence| Skill Checks| and TECH| or TECH| bonus)/g;

test("DUR 1: nothing a player reads calls armor's pool Integrity or INT", () => {
  // Every string in the data, by key. An id ("integrity", "armorRules.integrityNote") isn't words.
  const bad = [];
  const walk = (v, path) => {
    if (typeof v === "string") {
      if (/^[a-z][A-Za-z.-]*$/.test(v)) return;
      const t = v.replace(STRUCTURAL, "");
      if (/integrit/i.test(t) || /\bINT\b/.test(t.replace(INTELLIGENCE, ""))) bad.push(`${path}: ${v.slice(0, 120)}`);
    } else if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  walk(D, "D");
  assert.deepEqual(bad, []);

  // The source too: many of the app's sentences are drawn by no screen read below. Capital I only, so ids and keys pass.
  const src = new URL("../src/", import.meta.url);
  const sources = ["data/shadows-data.js", ...["engine", "ui"].flatMap(dir => readdirSync(new URL(dir + "/", src)).map(f => `${dir}/${f}`))];
  const said = sources.flatMap(f => readFileSync(new URL(f, src), "utf8").split("\n")
    .flatMap((line, i) => /\bIntegrity\b/.test(line.replace(STRUCTURAL, "")) ? [`${f}:${i + 1}`] : []));
  assert.deepEqual(said, [], "source still says Integrity");

  // Rendered. `armor` is a place that is about armor alone, where even a bare "Int" is wrong.
  // Text node by node, spaced: "ResIntNat" run together would hide a header.
  const words = el => { const w = el.ownerDocument.createTreeWalker(el, 4); let s = []; while (w.nextNode()) s.push(w.currentNode.nodeValue); return s.join(" "); };
  const read = (where, at, armor = false) => {
    const t = words(at).replace(STRUCTURAL, "");
    assert.doesNotMatch(t, /integrit/i, `${where} says Integrity`);
    if (armor) assert.doesNotMatch(t, /\bint\b/i, `${where} says INT for armor`);
    assert.doesNotMatch(t, /\bINT\s*(?:[−-]\s*)?\d+\s*\/|\bINT\s*[−-]\d/, `${where} says INT for armor`);
  };

  // The sheet: Loadout's cards, the catalog, Help, the wear roll and the print.
  const ch = lockedCharacter();
  ch.armor = [{ id: "kevlar-vest", worn: true, integrityLoss: 2, upgrades: [] }];
  const app = openSheet(ch, "loadout");
  read("Loadout's armor", app.$(".lo-armor"), true);
  pickFromCatalog(app, "armor", "kevlar-vest");
  read("the armor catalog", app.$("#modal"), true);
  app.click("#modal [data-modalclose]");
  app.click('[data-sec="trackers"]');
  app.click("[data-shelp]");
  read("Trackers' Help", app.$("#ghelp"));
  app.click("#ghelp [data-help-close]");
  app.click('[data-actopen="wear"]');
  type(app, '[data-act="roll"]', "4");
  read("the wear roll", app.$('[data-actpanel="wear"]'), true);
  const print = new app.window.DOMParser().parseFromString(app.window.renderPrintView(ch), "text/html");
  read("the print", print.body);
  const tables = [...print.querySelectorAll("table")].filter(x => /PROT/i.test(x.textContent));
  assert.ok(tables.length >= 2, "the print's armor tables weren't found");
  for (const el of tables) read("a printed armor table", el, true);

  // A GM's fight, armor on both sides: a stat block's line and a seat's worn vest, each with a hit previewed.
  const seat = lockedCharacter();
  seat.identity.name = "Dez"; seat.meta.id = "TAG-DDDD-DDDD-DDDD";
  seat.armor = [{ id: "kevlar-vest", worn: true, integrityLoss: 1 }];
  const t = Engine.newTable("Dead Air"), pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  assert.ok(Engine.importSeat(t, pid, seat).ok);
  t.audit = [];
  const gm = boot({ storage: { ["shadows.table.v1." + t.meta.id]: { table: t, section: "encounters", changed: "2026-10-05T10:00:00.000Z", exported: null }, ...GM_ON } });
  tableCard(gm, "Dead Air").querySelector("[data-topen]").click();
  gm.window.eval(`Engine.addCastMember(S.table, { name: "Wren" }); Engine.setCastBlock(S.table, S.table.cast[0].id, ${JSON.stringify({ stats: { BOD: 8 }, armor: ["Leather Jacket (PROT 1d4, RES +2, INT 10)"] })});
    const e = Engine.addEncounter(S.table, { name: "Job" }).id;
    Engine.addParticipant(S.table, e, { kind: "cast", id: S.table.cast[0].id });
    Engine.addParticipant(S.table, e, { kind: "pc", name: "Dez" });
    Engine.startEncounter(S.table, e);`);
  gm.click('[data-tsec="players"]'); gm.click('[data-tsec="encounters"]');
  gm.click("[data-enc-open]");
  const lines = gm.$$(".enc-armor");
  assert.equal(lines.length, 2, "both sides' armor lines weren't drawn");
  for (const el of lines) read("a fight's armor line", el, true);
  for (const id of gm.$$("[data-ehit]").map(x => x.dataset.ehit)) {
    gm.click(`[data-ehit="${id}"]`);
    type(gm, "[data-ehit-damage]", "12");
    if (gm.$("[data-ehit-prot]")) type(gm, "[data-ehit-prot]", "3");
    read("a hit's preview", gm.$("[data-ehit-preview]"), true);
    gm.click('[data-ehit-cat="massive"]');
    read("a Massive hit's preview", gm.$("[data-ehit-preview]"), true);
    gm.click("[data-ehit-cancel]");
  }
  assert.deepEqual(app.errors.concat(gm.errors), []);
});
