/**
 * Shadows Character Sheet — does the sheet fit the screen? (audit R12)
 *
 * jsdom has no layout, so nothing in `npm test` can see a header that eats a
 * third of a phone (B19) or a table that pushes the page sideways. This opens
 * the built single file from file:// in a real Chromium, the way a player
 * would, with a locked character, and on Home and every sheet tab at each
 * width measures:
 *   - the sticky header's height once scrolled, against a share of the screen;
 *   - horizontal overflow, which should be none;
 *   - on the sheet, whether the character's name fits in the header. The
 *     test name is short, so an ellipsis means the header gave it no room;
 *   - controls smaller than a finger: under 24px anywhere (WCAG 2.2, 2.5.8),
 *     under 44px on the touch phone, counting an invisible ::after hit area;
 *   - text under 11px (W43). Collapsed <details> are opened to look inside;
 *   - the wizard (P4): a new, named character on its Stats step, the longest
 *     header the wizard has, with its Home button held to the same finger size;
 *   - Expert mode (P13, P19): the Stats, Archetype, Skills and Character Points steps, folded, with the
 *     header holding both its buttons, and the sticky bar on Skills and Points within a
 *     share of the screen. A Character tab card with three tags at the narrowest width;
 *   - the fold (W45): the vitals bar and a sheet's jump bar on one row, and
 *     on a phone Main's Health card within a share of the screen;
 *   - the Character tab's layout (P16, Decision 246): for ten characters, at 1600px, 1100px, 1300px with the
 *     vitals pinned, and a phone: every section's heading at one x, every card on a track line, a lone card
 *     two tracks wide (or the row, at one track), the core mechanic and Disadvantages on the third line at
 *     four tracks, cards on a row one height, and no sideways scroll;
 *   - Progression with a Major Milestone unlocked, on a Professional, whose
 *     prerequisite chips are the longest (a chip naming three advantages
 *     pushed a phone 30px sideways, found 2026-10-16);
 *   - the encounter panel (EN2, Decision 361), switched on: the column from 1280px, the bottom sheet below, no sideways
 *     scroll in the page or the panel, finger sizes, and the header with the Round pill within its share.
 *   - a name of 80 letters with no spaces, at 320 and 375px, wherever a name shows: Home and its dialogs, the sheet, the wizard and a GM's table. It wraps.
 *
 * Outside `npm test` and CI on purpose (Decision 376). It needs a browser: launch-browser.mjs says which one it drives. Whether the
 * app draws at all is browser-check.mjs's job, and CI runs that.
 *
 * Usage:  npm run phone-check                                   every pass; exit 1 if any width is over budget
 *         node tools/phone-check.mjs --only=hitForm,stripTurns  those passes only, while working on what they check
 *         node tools/phone-check.mjs --list                     the passes' names
 *         node tools/phone-check.mjs some.html                  check that built file instead
 *         node tools/phone-check.mjs --record-fixture           rewrite tools/frame-fixture.json (see FIXTURE_FILE)
 *
 * With an option, call it with node: in PowerShell an older npm (seen with Node 22.12) keeps the option for itself, and every pass runs.
 *
 * The passes run side by side, 8 at once, because most of their time is spent waiting for an animation to play. PHONE_CHECK_JOBS=<n>
 * changes that: fewer on a slow or busy machine, 1 for one after another. The rows print in the same order however they ran
 * (docs/audits/2026-12-23_phone-check-timing.md). PASSES, near the end, is the list; tools/phone-run.mjs runs it.
 *
 * Tablets are where play is expected (AQ10).
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { buildBlankSheetHtml, buildHtml } from "./build.mjs";
import { launch } from "./launch-browser.mjs";
import { loadEngine } from "../tests/harness.mjs";
import { characterFixtures } from "../tests/character-fixtures.mjs";
import { syntheticPack } from "../tests/packfixture.mjs";
import { againLine, phoneArgs, phoneJobs, runPasses } from "./phone-run.mjs";

// The share of the screen's height the pinned header may take, once scrolled.
const HEADER_MAX_SHARE = 0.2;
// U1: an encounter's bar wraps to two lines on a phone (Back and the status, then Next and End) rather than scroll sideways, each button a
// finger tall, so header + bar is allowed this share. The Tables bar stays on one line and on HEADER_MAX_SHARE.
const ENC_BAR_MAX_SHARE = 0.27;
const LEAD_MIN = 120;   // px: "Round 2 · Reclai…" (U2)
// Q6 (Decision 335): HP never scrolls away. Wherever the vitals panel isn't a column, the strip is a row of the pinned header, so
// the floor is that the strip's HP pill is inside the header's box once the page is scrolled to its bottom, on every sheet tab.
// (It replaced W45's "Main's Health card within 30% of the screen", which a scroll defeated.) The strip is one line of pills with
// none past its edge, and the header with it stays inside HEADER_MAX_SHARE.
// P13: the sticky bar on the Skills and Points steps may take this share of the screen's height. Under 640px it's a filter and
// one row of chips (PT49, Decision 402), so a phone is held to less.
const BAR_MAX_SHARE = 0.34, PHONE_BAR_MAX_SHARE = 0.14;
const LONG = "a long name";
// P16: the Character tab's widths. `pinned` seeds the vitals panel pinned, which takes its columns back.
const LAYOUT_WIDTHS = [
  { name: "1600px", width: 1600, height: 1000 },
  { name: "1100px", width: 1100, height: 900 },
  { name: "1300px, vitals pinned", width: 1300, height: 900, pinned: true },
  { name: "390px", width: 390, height: 844 },
];
const WIDTHS = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet, portrait", width: 768, height: 1024 },
  { name: "tablet, landscape", width: 1024, height: 768 },
  { name: "phone, touch", width: 390, height: 844, touch: true },
  { name: "small phone", width: 375, height: 812 },   // Q6: the widest strip still fits one line here
  { name: "1300, unpinned", width: 1300, height: 900, pin: "unpinned" },   // Q6: no panel column, so the strip is the HP floor
  { name: "1300, pinned", width: 1300, height: 900, pin: "pinned" },       // Q6: the panel is the column, and there is no strip
];

function lockedCharacter(archetype = "arcanist", milestonePoints = 0, held = [], skillTraits = false) {
  const { Engine, D } = loadEngine();
  const ch = Engine.newCharacter();
  ch.identity.name = "Phone Check";
  ch.identity.archetype = archetype;
  ch.progression.milestonePoints = milestonePoints;
  ch.creation.powerLevel = D.powerLevels[0].id;
  ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 5;
  // Long-Lived at rank 3 carries three Milestone tags: the card with the most.
  ch.advantages = held.map(id => ({ id, rank: 3, notes: "" }));
  // P19: the Skills with the most lines under their names. Basic Tech holds three Take X (Common Sense, Machindo,
  // Lightning Calculator), Awareness and Combat Sense a die-face mark each, Medical a kicker.
  if (skillTraits) {
    for (const id of ["basic-tech", "awareness", "combat-sense", "investigation", "medical", "stealth"]) ch.skills[id] = { rank: 3, ipe: 0 };
    ch.advantages.push({ id: "common-sense", rank: 2, notes: "", selections: { skill: ["basic-tech", "awareness"] } },
      { id: "machindo", rank: 1, notes: "" }, { id: "lightning-calculator", rank: 1, notes: "" }, { id: "field-medic", rank: 1, notes: "" },
      { id: "ghost-step", rank: 1, notes: "" }, { id: "night-vision", rank: 1, notes: "" });
    ch.disadvantages.push({ id: "distractable", rank: 1, notes: "" }, { id: "dwarf", rank: 1, notes: "" });
    // P21: Combat Sense with a Take X that names a kicker (Quick Study + Hyper Vigilance), and Nocturnal's line above the table.
    ch.advantages.push({ id: "hyper-vigilance", rank: 1, notes: "" });
    ch.progression.milestones.major.push({ id: "quick-study", date: "2026-10-21" });
    ch.trackers.aberrations.push({ id: "night-eyes", permanence: "permanent" }, { id: "nocturnal", permanence: "permanent" });
  }
  ch.creation.locked = true;
  ch.meta.id = "TAG-AAAA-BBBB-CCCC";   // drawn at random otherwise, and it wraps differently from one run to the next
  return JSON.parse(JSON.stringify(ch));   // out of the engine's vm realm
}

// Decision 393: below 480px the wizard's Expert mode and Home are in ⋮; press them where a player would.
async function pressWiz(page, what) {
  if (await page.isVisible(`header .hdr-actions > [data-${what}]`)) return page.click(`header .hdr-actions > [data-${what}]`);
  await page.click("header [data-menu-toggle]");
  await page.click(what === "expert" ? '#hdrmenu [data-menu-switch="expert"]' : "#hdrmenu [data-home]");
  if (what === "expert") await page.keyboard.press("Escape");
}

// S18 (L9): the frame fixture. The boxes of the header, the rail, `main`, the vitals column and `main`'s direct
// children on Home, every wizard step and every sheet tab, recorded before the table got its own frame. A table's
// rules are scoped to `.table-mode`, so any difference here is a rule that reached a screen it shouldn't.
// `node tools/phone-check.mjs --record-fixture` rewrites it; do that only when a screen is meant to move.
const FIXTURE_FILE = new URL("./frame-fixture.json", import.meta.url);
const FIXTURE_SIZES = [
  { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1300, height: 900 }, { width: 1980, height: 1080 },
];
// The one thing exempt from the finger-size floor (Decision 287, W133): a game word that is part of a sentence, set in the line
// (WCAG 2.5.8, "Inline"). It must be a .term button, drawn in the line (a button reads inline-block even when set inline), with words of its own sentence beside it. A term made a block,
// and every other small control, still counts. Tested against a real layout before the run (see selfTest).
const INLINE_TERM = `(el) => el.matches("button.term") && /^inline(-block)?$/.test(getComputedStyle(el).display) && !!el.parentNode && [...el.parentNode.childNodes].some(n => n.nodeType === 3 && n.textContent.trim() !== "")`;

const frameBoxes = () => {
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(n => Math.round(n * 10) / 10); };
  __pg().scrollTop = 0;
  const out = { header: r(document.querySelector("header.top")), rail: r(document.querySelector("nav.ledger")),
    main: r(document.querySelector("main")), vitals: r(document.querySelector("aside.vitals")), children: [] };
  // The flash a pick leaves on its card (Decision 383) is a class that outlives its beat, and moves nothing, so it isn't read.
  // Every box under `main`, folded to a hash: a card, a field or a line of prose that moves changes it, which the
  // direct children alone would not show (a list's cards sit inside one section whose box stays the same).
  let h = 2166136261, n = 0;
  for (const el of document.querySelectorAll("main *")) {
    const b = el.getBoundingClientRect();
    if (!b.width && !b.height) continue;
    const t = `${el.tagName}.${(el.getAttribute("class") || "").replace(/ beat-take\b/g, "")}|${Math.round(b.x * 10)}|${Math.round(b.y * 10)}|${Math.round(b.width * 10)}|${Math.round(b.height * 10)}`;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    n++;
  }
  out.deep = `${n} boxes, ${h.toString(16)}`;
  [...document.querySelector("main").children].forEach((el, i) => out.children.push(`${i} ${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].filter(c => c !== "beat-take").join(".") : ""} ${r(el).join(",")}`));
  return out;
};

// A transition caught half-way (Main's Health bar) would move a box between two runs of the same code.
const STILL = () => document.addEventListener("DOMContentLoaded", () => {
  const st = document.createElement("style"); st.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}"; document.head.appendChild(st);
});

// Let a press settle (fonts, a redraw's second frame) before the boxes are read, so two runs of the same code agree.
const snap = async page => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForTimeout(120); return page.evaluate(frameBoxes); };

async function recordFrames(browser, file, seed, sizes = FIXTURE_SIZES) {
  const frames = {};
  for (const z of sizes) {
    for (const pinned of [false, true]) {
      if (pinned && z.width < 1300) continue;
      const c = await browser.newContext({ viewport: { width: z.width, height: z.height } });
      await c.addInitScript(STILL);
      await c.addInitScript(([s, pin]) => { try {
        if (!localStorage.getItem("shadows.active.v1")) localStorage.setItem("shadows.active.v1", s);
        localStorage.setItem("shadows.ui.vitalsPinned", pin ? "pinned" : "unpinned");   // Decision 335: nothing stored reads pinned, so a row that means unpinned says so
      } catch (e) {} }, [seed, pinned]);
      const page = await c.newPage();
      const at = name => `${name} @${z.width}${pinned ? " pinned" : ""}`;
      await page.goto(pathToFileURL(file).href);
      // Home prints the app's version ("Updated to 0.56.1."), whose width moves its boxes on every bump, so the
      // fixture went stale with each release (from bfe477f). It's held at one string here: a rule is what this watches.
      if (!pinned) {
        await page.evaluate(() => { const w = document.createTreeWalker(document.getElementById("homenews"), NodeFilter.SHOW_TEXT);
          while (w.nextNode()) w.currentNode.textContent = w.currentNode.textContent.split(APP_VERSION).join("0.00.0"); });
        // And a card says how long ago it changed, which wraps a phone's line once the run is ten minutes in.
        await page.evaluate(() => { const w = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
          while (w.nextNode()) w.currentNode.textContent = w.currentNode.textContent.replace(/changed (just now|[0-9]+ (min|h) ago)/, "changed 1 min ago"); });
        frames[at("home")] = await snap(page);
      }
      await page.click("[data-open]");
      await page.waitForSelector("#topnav [data-sec]");
      const tabs = await page.$$eval("#topnav [data-sec]", bs => bs.map(b => b.dataset.sec));
      for (const sec of tabs) {
        await page.click(`#topnav [data-sec="${sec}"]`);
        frames[at(`sheet: ${sec}`)] = await snap(page);
      }
      await c.close();
    }
    // The wizard: a new character driven as a player would, then every step, then Expert's four.
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height } });
      await c.addInitScript(STILL);
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href);
    await page.click("#btn-new");
    await page.click("[data-pl]");
    await page.click('button:has-text("Continue")');
    await page.fill('[data-id="name"]', "Mara Voss");
    await page.click('button:has-text("Continue")');
    await page.waitForSelector("[data-stat-floor]");
    // The tag is drawn at random and wraps differently at a phone's width, so every run pins the same one.
    await page.evaluate(() => { S.maxReached = STEPS.length - 1; S.ch.meta.id = "TAG-AAAA-BBBB-CCCC"; });
    const ids = await page.evaluate(() => STEPS.map(s => s.id));
    const goStep = id => page.evaluate(i => { S.step = STEPS.findIndex(s => s.id === i); update(); }, id);
    const expertSteps = await page.evaluate(() => EXPERT_STEPS);
    for (const id of ids) {
      await goStep(id);
      if (id === "archetype") { await page.click('[data-arch="professional"]'); await page.click('[data-spec="cleaner"]'); }
      frames[`wizard: ${id} @${z.width}`] = await snap(page);
    }
    await goStep("stats");
    await pressWiz(page, "expert");
    for (const id of expertSteps) { await goStep(id); frames[`wizard: ${id}, Expert @${z.width}`] = await snap(page); }
    await c.close();
  }
  return frames;
}

// S18: a GM table's screens. A table is switched off for players (Decision 173), so `shadows.feature.gm` is the feature's own
// switch. The table is the sample, Dead Air, with a player and a seat (Dez) added and a pack in the Threats tab; the
// encounter is made in the page, with Dez in it and the Hit panel open on his row, as S3d left it. Each screen is measured
// at four widths: `main`'s box, anything past the right edge outside a sideways scroller, the widest field, textarea,
// prose block and card, the cards a row, the encounter's rows, and the header and the bar together.
const TABLE_WIDTHS = [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1300, height: 900 }, { width: 1980, height: 1080 }, { width: 390, height: 844, touch: true }, { width: 375, height: 812 }];   // Q7: 375 is the narrowest phone this order holds (PT12)
const FIELD_MAX = 36 * 16, AREA_MAX = 48 * 16, CARD_MIN = 20 * 16, CARD_MAX = 36 * 16, ENC_MAX = 64 * 16, BAR_MAX = 48;
// Card grids hold one column count per width band (Decision 271): one below 700px, two to 1279px, three from 1280px; Sessions is always one.
const CARDS_A_ROW = { 375: 1, 390: 1, 768: 2, 1300: 3, 1980: 3 };
const DEZ_TAG = "TAG-EEEE-EEEE-EEEE";

function tableSeed() {
  const { Engine } = loadEngine();
  const t = Engine.migrateTable(JSON.parse(readFileSync(new URL("../samples/dead-air.shadows-table.json", import.meta.url), "utf8")));
  const ch = lockedCharacter("professional");
  for (const id of Object.keys(ch.stats)) ch.stats[id].base = 6;
  ch.identity.name = "Dez"; ch.meta.id = DEZ_TAG; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  const pid = Engine.addPlayer(t, { name: "Brogan" }).id;
  if (!Engine.importSeat(t, pid, ch).ok) throw new Error("the seed seat didn't import");
  t.audit = [];
  const pack = syntheticPack();
  return JSON.parse(JSON.stringify({ char: ch, table: { table: t, section: "sessions", changed: "2026-10-05T10:00:00.000Z", exported: null },
    packKey: "shadows.pack.v1." + pack.meta.id, pack: { pack: Engine.migratePack(pack), imported: "2026-10-05T10:00:00.000Z" } }));
}

const tableMeasure = () => {
  const de = document.documentElement, main = document.querySelector("main"), mb = main.getBoundingClientRect();
  // 75ch is the width of 75 zeros in the block's own font, so it is measured inside each block.
  const chOf = el => { const pr = document.createElement("span"); pr.style.cssText = "display:block;width:75ch;height:0;position:absolute;visibility:hidden"; el.appendChild(pr);
    const w = pr.getBoundingClientRect().width; pr.remove(); return w; };
  const inScroller = el => { for (let e = el.parentElement; e && e !== main; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
  const box = el => el.getBoundingClientRect();
  const shown = el => { const r = box(el); return r.width > 0 && r.height > 0; };
  let over = 0;
  for (const el of main.querySelectorAll("*")) if (shown(el) && box(el).right > de.clientWidth + 0.5 && !inScroller(el)) over++;
  const widest = els => Math.round(Math.max(0, ...[...els].filter(shown).map(e => box(e).width)));
  const fields = main.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=hidden]):not([type=number]), select");
  const prose = [...main.querySelectorAll("p, dd, .step-note")].filter(e => !e.closest(".ro-sheet, .enc-row, .tbl-bar, .enc-bar"));
  const lis = [...main.querySelectorAll(".roster-list > li")].filter(shown);
  // Cards a row: the most on one row of any one list (Encounters draws two lists, a short one first).
  const perRow = Math.max(0, ...[...main.querySelectorAll(".roster-list")].map(ul => { const k = [...ul.children].filter(shown); return k.length ? k.filter(l => Math.round(box(l).top) === Math.round(box(k[0]).top)).length : 0; }));
  const rows = [...main.querySelectorAll(".enc-rows > li")].filter(shown);
  const bar = main.querySelector(".tbl-bar, .enc-bar");
  const hdr = document.querySelector("header.top");
  const on = sel => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== "none"; };
  // E7 (W158): a Reference table that would fit its frame at width:100% must not be drawn wider. Every fold is opened to read it, then put back.
  const shut = [...main.querySelectorAll("details:not([open])")]; shut.forEach(d => { d.open = true; });
  const strips = [...main.querySelectorAll(".ref-frame table.ref")].filter(t => {
    const f = t.parentElement, was = t.style.width, drawn = box(t).width;
    t.style.width = "100%"; const fits = box(t).width <= f.clientWidth + 1; t.style.width = was;
    return fits && drawn > f.clientWidth + 1;
  }).length;
  shut.forEach(d => { d.open = false; });
  const worst = prose.filter(shown).map(e => ({ w: box(e).width, ch: chOf(e) })).sort((a, b) => b.w / b.ch - a.w / a.ch)[0] || { w: 0, ch: 0 };
  return { x: Math.round(mb.x), w: Math.round(mb.width), over, strips, ch75: Math.round(worst.ch),
    field: widest(fields), area: widest(main.querySelectorAll("textarea")), prose: Math.round(worst.w),
    cards: lis.length, perRow,
    cardMin: lis.length ? Math.round(Math.min(...lis.map(l => box(l).width))) : 0, cardMax: widest(lis),
    enc: widest(rows), encCols: new Set(rows.map(r => Math.round(box(r).left))).size,
    barCut: !!bar && bar.scrollWidth > bar.clientWidth + 1 && !bar.classList.contains("more-r"),
    bar: bar ? Math.round(box(bar).height) : 0, barKind: bar ? bar.className.split(" ")[0] : "",
    lead: Math.round(Math.max(0, ...[...main.querySelectorAll(".tn-lead")].filter(shown).map(e => box(e).width))),
    tn: [...main.querySelectorAll(".tn-item")].filter(shown).length, tnCut: [...main.querySelectorAll(".tn")].some(e => e.scrollWidth > e.clientWidth + 1),
    // Q7 (PT11, PT12): the table's name whole in its header; Add to's whole title, one line, the bar scrolling past it;
    // an NPC's rolls line wrapping and never scrolling sideways. Each is read off the worst case the screen holds.
    nameCut: (b => !!b && b.scrollWidth > b.clientWidth + 1)(document.querySelector("header.top .brand")),
    add: [...main.querySelectorAll("[data-encadd]")].filter(shown).map(b => { const cs = getComputedStyle(b), rg = document.createRange(); rg.selectNodeContents(b);
      return { cut: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || cs.textOverflow === "ellipsis", lines: new Set([...rg.getClientRects()].map(r => Math.round(r.top))).size, text: b.textContent }; }),
    rolls: [...main.querySelectorAll(".enc-rolls")].filter(shown).map(p => { const rg = document.createRange(); rg.selectNodeContents(p);
      return { cut: p.scrollWidth > p.clientWidth + 1 || box(p).right > de.clientWidth + 0.5, lines: new Set([...rg.getClientRects()].map(r => Math.round(r.top))).size, text: p.textContent }; }),
    // Q8 (PT10): `.enc-stats`, the quick-stats form, against the page's edge, its row's `li` and its own box, and whether its fields stack;
    // `.enc-pickrow` holding New NPC, against the page's edge and its own Add button. Each is read off the worst case the screen holds.
    stats: [...main.querySelectorAll(".enc-stats")].filter(shown).map(f => { const fr = box(f), li = f.closest("li"), lr = li ? box(li) : fr;
      const fields = [...f.querySelectorAll(".field")].filter(shown);
      return { past: fr.right > de.clientWidth + 0.5, outOfRow: fr.right > lr.right + 0.5, rowPast: lr.right > de.clientWidth + 0.5,
        wide: [...f.querySelectorAll("select, input, button")].filter(c => box(c).right > fr.right + 0.5 || box(c).left < fr.left - 0.5).map(c => c.getAttribute("data-estats-bod") !== null ? "HP" : c.getAttribute("data-estats-armor") !== null ? "Armor" : c.getAttribute("data-estats-weapon") !== null ? "Weapon" : c.getAttribute("data-estats-atk") !== null ? "Attack" : c.tagName.toLowerCase()),
        columns: new Set(fields.map(x => Math.round(box(x).left))).size }; }),
    npc: [...main.querySelectorAll(".enc-pickrow")].filter(r => r.querySelector("[data-enc-newnpc]") && shown(r)).map(r => { const rr = box(r), n = r.querySelector(".enc-name"), b = r.querySelector("[data-enc-newnpc]");
      return { past: rr.right > de.clientWidth + 0.5, btnOut: box(b).right > rr.right + 0.5, overlap: box(n).right > box(b).left + 0.5, text: n.textContent }; }),
    header: Math.round(hdr.getBoundingClientRect().height), scrollW: de.scrollWidth - de.clientWidth,
    rail: on("nav.ledger"), vitals: on("aside.vitals"),
    // U5, #39: the open section's tab lies inside the tab row, so a route never leaves it scrolled out of sight (0 = inside, in px past an edge).
    tabOut: (() => { const t = document.querySelector("#topnav [data-tsec].active"), n = document.querySelector("#topnav"); if (!t || !n) return -1; const a = t.getBoundingClientRect(), b = n.getBoundingClientRect(); return Math.round(Math.max(0, b.left - a.left, a.right - b.right, a.top < b.top ? b.top - a.top : 0, a.bottom > b.bottom ? a.bottom - b.bottom : 0)); })() };
};

async function tableScreens(browser, file, rows, numbers, sizes = TABLE_WIDTHS) {
  const seed = tableSeed();
  for (const z of sizes) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
    await c.addInitScript(([s, pk, pack]) => { try {
      localStorage.setItem("shadows.feature.gm", "on");
      if (!localStorage.getItem("shadows.table.v1." + s.table.meta.id)) {
        localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s));
        localStorage.setItem(pk, JSON.stringify(pack));
      }
    } catch (e) {} }, [seed.table, seed.packKey, seed.pack]);
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-topen]");
    const screens = [];
    const walk = async (name, act, opts = {}) => {
      try {
        await act();
        screens.push({ name, m: await page.evaluate(tableMeasure), ...opts });
      } catch (e) { rows.push({ width: `table ${z.width}${z.touch ? " touch" : ""}`, screen: name, layout: `could not reach it: ${e.message.split("\n")[0]}`, ok: false }); }
    };
    const tab = id => () => page.click(`[data-tsec="${id}"]`);
    const click = sel => () => page.click(sel);
    const then = (...fs) => async () => { for (const f of fs) await f(); };
    await walk("sessions", tab("sessions"), { list: true });
    await walk("a session", click("[data-sopen]"), { bar: true });
    await walk("a session in Edit", click("[data-edit]"), { bar: true });
    // The first sessions are closed already; the close-out's page is a session that isn't.
    await walk("the close-out", async () => {
      await page.click('[data-tsec="sessions"]');
      const n = await page.locator("[data-sopen]").count();
      for (let i = 0; i < n; i++) {
        await page.locator("[data-sopen]").nth(i).click();
        if (await page.locator("[data-co-open]").count()) break;
        await page.click("[data-sback]");
      }
      await page.click("[data-co-open]");
    }, { bar: true });
    await walk("players", tab("players"));
    await walk("the read-only sheet", click("[data-seat]"), { bar: true });
    await walk("a seat's page", click("[data-roseat]"), { bar: true });
    await walk("cast", tab("cast"), { list: true });
    await walk("a member", click("[data-copen]"), { bar: true });
    await walk("a member in Edit", click("[data-edit]"), { bar: true });
    await walk("city", tab("city"), { list: true });
    await walk("a place", click("[data-popen]"), { bar: true });
    await walk("a place in Edit", click("[data-edit]"), { bar: true });
    await walk("a faction", then(tab("city"), click('[data-cityview="factions"]'), click("[data-fcardopen]")), { bar: true });
    await walk("a faction in Edit", click("[data-edit]"), { bar: true });
    await walk("threats", tab("threats"), { list: true });
    await walk("a threat", click("[data-tentry]"), { bar: true });
    await walk("a threat group", then(tab("threats"), click('[data-tview="group"]'), click("[data-tgroup]")), { bar: true });
    await walk("encounters", tab("encounters"), { list: true });
    await walk("an encounter with the Hit panel open", then(
      () => page.fill("[data-enc-name]", "Docks"), click("[data-enc-new]"),
      click("[data-enc-player]"), () => page.fill("[data-enc-pname]", "Dez"), click("[data-enc-addplayer]"), click("[data-ehit]")), { bar: true, enc: true });
    // Q7: the worst case of the rolls line. The longest attack names lead (Heavy Weapons, Beam Weapons, Martial Arts), the cast member's
    // name is long, and the encounter's title is the sample's longest; Add to names that encounter on the cast page that follows.
    await walk("an encounter's rows with the longest rolls", then(
      () => page.evaluate(() => {
        const longest = D.skills.filter(k => k.attack).sort((a, b) => b.name.length - a.name.length).slice(0, 3);
        const e = Engine.addEncounter(S.table, { name: "Achterberg's clinic, moonrise, the long way round, and what the Lieutenant knew" }).id;
        const id = Engine.addCastMember(S.table, { name: "Lieutenant Maximilian Aurelius Blackwood-Ravenscroft" }).id;
        Engine.setCastBlock(S.table, id, { stats: { BOD: 8 }, skills: longest.map((k, i) => ({ skill: k.id, name: k.name, total: 12 - i })) });
        Engine.addParticipant(S.table, e, { kind: "cast", id });
        S.tsection = "encounters"; S.encOpen = e; update();
      })), { bar: true, enc: true, rolls: true });
    // Q8 (PT10): the worst case of quick stats. `.enc-stats` is open on a row whose armor is the longest catalog name, whose attack is the longest
    // attack skill, and whose Weapon field holds 40 characters with no space to break at; and `.enc-pickrow` holds New NPC for a 40-character name.
    await walk("an encounter's quick stats form, the worst case", then(
      () => page.evaluate(() => {
        const piece = D.armor.filter(a => a.slot === "body").sort((a, b) => b.name.length - a.name.length)[0];
        const atk = D.skills.filter(k => k.attack).sort((a, b) => b.name.length - a.name.length)[0];
        const e = Engine.addEncounter(S.table, { name: "Quick stats" }).id;
        const id = Engine.addCastMember(S.table, { name: "Lieutenant Maximilian Aurelius Blackwood-Ravenscroft" }).id;
        Engine.setCastBlock(S.table, id, { stats: { BOD: 8 }, armor: [piece.name], skills: [{ skill: atk.id, name: atk.name, total: 12 }] });
        const r = Engine.addParticipant(S.table, e, { kind: "cast", id }).id;
        S.tsection = "encounters"; S.encOpen = e; S.encStats = { row: r, from: "more" }; update();
      }),
      () => page.fill("[data-estats-weapon]", "W".repeat(40))), { bar: true, enc: true, stats: true });
    await walk("an encounter's Add, New NPC with a long name", then(
      () => page.evaluate(() => { S.encStats = null; S.encPick = true; S.encQ = "N".repeat(40); update(); })), { bar: true, enc: true, npc: true });
    await walk("a member, with Add to naming a long encounter", then(tab("cast"), click("[data-copen]")), { bar: true, add: true });
    await walk("reference", tab("reference"));
    await walk("notes", tab("notes"));
    // U5 (#39): a route that never presses the tab. Playwright scrolls a clicked tab into view itself, so the key is what shows whether the row follows the open section.
    await walk("notes, by the 8 key", async () => { await page.click('[data-tsec="sessions"]'); await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press("8"); });
    await walk("sessions, by the 1 key", () => page.keyboard.press("1"));
    for (const s of screens) {
      const m = s.m, bad = [];
      if (m.rail || m.vitals) bad.push("a rail or vitals column is drawn");
      if (m.over) bad.push(`${m.over} elements past the right edge`);
      if (m.strips) bad.push(`${m.strips} reference tables wider than their frame though they'd fit it`);
      if (m.tabOut !== 0) bad.push(m.tabOut < 0 ? "no open tab in the tab row" : `the open tab is ${m.tabOut}px outside the tab row`);
      if (m.scrollW > 0) bad.push(`the page scrolls sideways by ${m.scrollW}px`);
      if (m.field > FIELD_MAX + 0.5) bad.push(`a field ${m.field}px`);
      if (m.area > AREA_MAX + 0.5) bad.push(`a textarea ${m.area}px`);
      if (m.prose > m.ch75 + 1) bad.push(`prose ${m.prose}px, 75ch is ${m.ch75}px`);
      const want = s.name === "sessions" ? 1 : CARDS_A_ROW[z.width];
      if (s.list && m.cards >= want && m.perRow !== want) bad.push(`${m.perRow} cards a row, ${want} wanted`);
      if (m.cards && z.width > 390 && (m.cardMin < CARD_MIN - 1 || m.cardMax > CARD_MAX + 1)) bad.push(`cards ${m.cardMin}-${m.cardMax}px`);
      if (s.enc && (m.enc > ENC_MAX + 1 || m.encCols !== 1)) bad.push(`rows ${m.enc}px in ${m.encCols} columns`);
      if (s.bar && !m.bar) bad.push("no bar");
      if (m.barCut) bad.push("the bar scrolls sideways with no fade (no more-r)");
      // The Tonight strip (U2): Dead Air has a fight running and a session open, so every tab and page but an encounter's has it.
      if (s.list && !m.bar) bad.push("a tab shows no strip");
      if (m.barKind === "tbl-bar") {
        if (!m.tn) bad.push("the Tonight strip shows nothing");
        else if (z.width < 768 && m.tn > 2) bad.push(`${m.tn} strip items at ${z.width}px, 2 wanted (the lead and Unexported)`);
        else if (z.width >= 768 && m.tn < 4) bad.push(`${m.tn} strip items at ${z.width}px, 4 wanted`);
        if (m.tnCut) bad.push("the strip scrolls sideways");
        // Fight first (Ken): on a phone the lead item must be wide enough to read the round and the start of the actor, and a bar the strip pushes Add to out of scrolls with its fade (barCut).
        if (z.width <= 390 && m.lead < LEAD_MIN) bad.push(`the strip's lead item is ${m.lead}px, ${LEAD_MIN} wanted to read round and actor`);
      }
      // Add to is one line and whole: a long title scrolls the bar sideways rather than wrap or cut, so the bar's height never depends on a title.
      if (m.barKind === "tbl-bar" && m.bar > (z.touch ? 56 : BAR_MAX)) bad.push(`the bar is ${m.bar}px`);
      if (m.nameCut) bad.push("the table's name is cut in the header");
      for (const a of m.add) { if (a.cut) bad.push(`Add to cuts its title: "${a.text}"`); if (a.lines > 1) bad.push(`Add to wraps to ${a.lines} lines: "${a.text}"`); }
      for (const r of m.rolls) if (r.cut) bad.push(`a rolls line scrolls or runs past the edge: "${r.text}"`);
      if (s.rolls && !m.rolls.length) bad.push("no rolls line on the encounter's rows");
      if (s.add && !m.add.length) bad.push("no Add to on the member's page");
      if (s.stats && !m.stats.length) bad.push("no .enc-stats form on the row");
      for (const f of m.stats){
        if (f.past || f.rowPast) bad.push(".enc-stats passes the right edge");
        if (f.outOfRow) bad.push(".enc-stats is wider than its row's li");
        if (f.wide.length) bad.push(`a control wider than .enc-stats: ${f.wide.join(", ")}`);
        if (z.width <= 390 && f.columns !== 1) bad.push(`.enc-stats has ${f.columns} columns at ${z.width}px, it stacks`);
      }
      if (s.npc && !m.npc.length) bad.push("no New NPC row in .enc-pickrow");
      for (const n of m.npc){
        if (n.past) bad.push(`.enc-pickrow passes the right edge: "${n.text}"`);
        if (n.btnOut) bad.push(".enc-pickrow's Add is outside its row");
        if (n.overlap) bad.push(".enc-pickrow's name runs under its Add");
      }
      if (m.bar && z.width <= 390 && (m.header + m.bar) / z.height > (m.barKind === "enc-bar" ? ENC_BAR_MAX_SHARE : HEADER_MAX_SHARE)) bad.push(`header + bar ${Math.round((m.header + m.bar) / z.height * 100)}%`);
      numbers.push({ w: z.width + (z.touch ? " touch" : ""), screen: s.name, main: `${m.x}+${m.w}`, over: m.over, field: m.field, area: m.area, prose: `${m.prose}/${m.ch75}`,
        cards: m.cards ? `${m.perRow}/row ${m.cardMin}-${m.cardMax}` : "", enc: m.enc ? `${m.enc}px` : "", bar: m.bar ? `${m.barKind} ${m.bar}px` : "", header: m.header });
      rows.push({ width: `table ${z.width}${z.touch ? " touch" : ""}`, screen: s.name, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    }
    if (errors.length) rows.push({ width: `table ${z.width}`, screen: "(page errors)", layout: errors.join("; "), ok: false });
    await c.close();
  }
}

// S31 (Decision 278): from 1280px Help is a column beside the page, open as the browser left it. With it open the page has less width, and
// 258's floor holds: every card is still 20rem wide, nothing runs under the column, and no sideways scroll. At 1280 exactly, where it first pins.
async function tableHelp(browser, file, rows, numbers) {
  const seed = tableSeed();
  for (const z of [{ width: 1280, height: 900 }, { width: 1300, height: 900 }, { width: 1980, height: 1080 }]) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height } });
    await c.addInitScript(([s, pk, pack]) => { try {
      localStorage.setItem("shadows.feature.gm", "on"); localStorage.setItem("shadows.ui.gmHelp", "open");
      if (!localStorage.getItem("shadows.table.v1." + s.table.meta.id)) {
        localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s));
        localStorage.setItem(pk, JSON.stringify(pack));
      }
    } catch (e) {} }, [seed.table, seed.packKey, seed.pack]);
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-topen]");
    for (const [name, sel] of [["sessions", "sessions"], ["cast", "cast"], ["city", "city"], ["threats", "threats"], ["encounters", "encounters"], ["notes", "notes"]]) {
      await page.click(`[data-tsec="${sel}"]`);
      const m = await page.evaluate(tableMeasure);
      const h = await page.evaluate(() => { const p = document.querySelector("#ghelp"), r = p.getBoundingClientRect(), main = document.querySelector("main").getBoundingClientRect();
        const bar = document.querySelector("#main > .tbl-bar, #main > .enc-bar"), b = bar && bar.getBoundingClientRect();
        return { open: p.classList.contains("open") && !p.hasAttribute("inert"), x: Math.round(r.left), w: Math.round(r.width), height: Math.round(r.height), vh: innerHeight, mainRight: Math.round(main.right), barRight: b ? Math.round(b.right) : 0 }; });
      const bad = [];
      if (!h.open) bad.push("Help isn't open from the preference");
      if (h.w < 300 || h.w > 360) bad.push(`the column is ${h.w}px`);
      if (h.x < z.width - h.w - 1) bad.push(`the column is at x ${h.x}, not on the right`);
      if (h.height < h.vh - 1) bad.push(`the column is ${h.height}px of ${h.vh}`);
      if (h.mainRight > h.x + 1) bad.push(`the page runs ${h.mainRight - h.x}px under the column`);
      if (h.barRight > h.x + 1) bad.push(`the bar runs ${h.barRight - h.x}px under the column`);
      if (m.scrollW > 0) bad.push(`the page scrolls sideways by ${m.scrollW}px`);
      if (m.over) bad.push(`${m.over} elements past the right edge`);
      if (m.cards && m.cardMin < CARD_MIN - 1) bad.push(`cards ${m.cardMin}-${m.cardMax}px, ${CARD_MIN} is the floor`);
      rows.push({ width: `table ${z.width}`, screen: `${name}, Help open`, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
      numbers.push({ w: z.width, screen: `${name}, Help open`, main: `${m.x}+${m.w}`, over: m.over, field: m.field, area: m.area, prose: "", cards: m.cards ? `${m.perRow}/row ${m.cardMin}-${m.cardMax}` : "", enc: "", bar: m.bar ? `${m.barKind} ${m.bar}px` : "", header: m.header });
    }
    await c.close();
  }
}

// K1: Help on the sheet. At a phone width its switches are above the fold, and the character's name keeps its room beside the ?. From 1280px
// it is a column; with vitals pinned it takes their column while open (the drawer has no box, the bar's pills show, main stops at its left
// edge, no scrim), and closing it gives the pinned column back. jsdom can't see any of that: this is where it's held.
async function sheetHelp(browser, file, rows) {
  const ch = floorChar();
  ch.identity.name = "Dex Villanueva";   // a long name: the header has to give it room beside the ?
  const open = async (width, height, pinned, section = "trackers", touch = false) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    await c.addInitScript(([s, pin]) => { try {
      localStorage.setItem("shadows.feature.crank", "on"); localStorage.setItem("shadows.active.v1", s);
      localStorage.setItem("shadows.ui.vitalsPinned", pin ? "pinned" : "unpinned");   // Decision 335
    } catch (e) {} }, [JSON.stringify({ ch, section }), pinned]);
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    return { c, page, errors };
  };
  const box = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), shown: cs.visibility !== "hidden" && cs.display !== "none" && r.width > 0 && r.height > 0 }; }, sel);
  // A phone: the button is a real target, the name isn't cut, and K4: Help's head (Close and the tabs) is in the first screen, and two lines of tabs at most.
  for (const w of WIDTHS.filter(w => w.width < 640)) {
    const { c, page, errors } = await open(w.width, w.height, false, "trackers", !!w.touch);
    const bad = [];
    // The name is cut where `header .brand` (the box that clips it) scrolls wider than it shows; #brandctx is an inline span with no width of its own.
    const hdr = await page.evaluate(() => { const n = document.querySelector("header .brand"), b = document.querySelector("[data-shelp]"), r = b.getBoundingClientRect();
      return { cut: n.scrollWidth > n.clientWidth + 1, bw: Math.round(r.width), bh: Math.round(r.height), gone: getComputedStyle(b).display === "none", item: !!document.querySelector("#hdrmenu [data-shelp-menu]"), name: document.querySelector("#brandctx").textContent, nw: `${n.scrollWidth}/${n.clientWidth}` }; });
    if (hdr.cut) bad.push(`the name "${hdr.name}" is cut beside the ?`);
    // The box is the header's own (.hdr-act, as the table's ?); its ::after carries the 44px target on a touch phone.
    // Below 480px the ? is in ⋮ as Help (KQ1's fallback): the button is gone and the menu item is there.
    if (w.width < 480) { if (!hdr.gone || !hdr.item) bad.push(`below 480px the ? should be in ⋮ (button gone ${hdr.gone}, item ${hdr.item})`); }
    else if (hdr.bw < (w.touch ? 44 : 24) || hdr.bh < 24) bad.push(`the ? is ${hdr.bw}x${hdr.bh}`);
    // Ken: Main's guide line is hidden below 640px (Main's Health card has to stay in the first screen), and the other tabs' stay.
    const guideShown = async sec => { await page.click(`#topnav [data-sec="${sec}"]`); return page.evaluate(() => { const g = document.querySelector("#main [data-guide]"); return !!g && g.getBoundingClientRect().height > 0; }); };
    if (await guideShown("main")) bad.push("Main's guide line shows on a phone");
    if (!(await guideShown("trackers"))) bad.push("Trackers' guide line is hidden on a phone");
    if (w.width < 480) { await page.click("[data-menu-toggle]"); await page.click("[data-shelp-menu]"); } else await page.click("[data-shelp]");
    // K4 (Decision 306): the foot is gone; the head holds Close and the tabs, and the tabs wrap to two lines at most.
    const head = await box(page, "#ghelp .help-head"), close = await box(page, "#ghelp [data-help-close]");
    const tabRows = await page.evaluate(() => new Set([...document.querySelectorAll("#ghelp .help-tab")].map(b => Math.round(b.getBoundingClientRect().top))).size);
    if (!head) bad.push("no head");
    else if (head.bottom > w.height * 0.3) bad.push(`the head ends at ${head.bottom}px of ${w.height}`);
    if (!close || close.bottom > w.height) bad.push("Close is not in the first screen");
    if (tabRows > 2) bad.push(`the tabs take ${tabRows} lines`);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw > 0) bad.push(`the page scrolls sideways by ${sw}px`);
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "K1/K4: sheet Help's head above the fold, the name beside the ?", layout: bad.length ? bad.join("; ") : `ok (${w.width < 480 ? "Help in ⋮" : `? ${hdr.bw}x${hdr.bh}`}, name ${hdr.nw}, head ends ${head && head.bottom} of ${w.height}, ${tabRows} tab line(s))`, ok: !bad.length });
    await c.close();
  }
  // K2: Every word on a phone. #ghelp is a block with overflow (unlike K1's inline span), so its scrollWidth means something; the filter box and
  // the letter row are in the first screen and stay there while the list scrolls (they stick); each is a box with a size, not a name.
  for (const w of WIDTHS.filter(w => w.width < 640)) {
    const { c, page, errors } = await open(w.width, w.height, false, "trackers", !!w.touch);
    const bad = [];
    if (w.width < 480) { await page.click("[data-menu-toggle]"); await page.click("[data-shelp-menu]"); } else await page.click("[data-shelp]");
    await page.click("#ghelp [data-hwords]");
    const q = await box(page, "#ghelp .help-q"), jump = await box(page, "#ghelp .help-jump"), find = await box(page, "#ghelp .help-find");
    if (!q || !q.shown) bad.push("the filter box has no box");
    if (!jump || !jump.shown) bad.push("the letter row has no box");
    if (q && q.bottom > w.height) bad.push(`the filter box ends at ${q.bottom}px of ${w.height}`);
    if (jump && jump.bottom > w.height) bad.push(`the letter row ends at ${jump.bottom}px of ${w.height}`);
    const wide = await page.evaluate(() => { const p = document.querySelector("#ghelp"); return p.scrollWidth - p.clientWidth; });
    if (wide > 0) bad.push(`#ghelp is ${wide}px wider than it shows`);
    await page.evaluate(() => { document.querySelector("#ghelp").scrollTop = 900; });
    const stuck = await box(page, "#ghelp .help-find"), jumpAfter = await box(page, "#ghelp .help-jump"), headAfter = await box(page, "#ghelp .help-head");
    // K4: it sticks just under the head, which sticks at the top.
    if (!stuck || !find || !headAfter || headAfter.top > 0 || Math.abs(stuck.top - headAfter.bottom) > 1) bad.push(`the find bar left the first screen when the list scrolled (top ${stuck.top}px)`);
    if (jumpAfter && jumpAfter.bottom > w.height) bad.push(`the letter row left the first screen when the list scrolled (bottom ${jumpAfter.bottom}px)`);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw > 0) bad.push(`the page scrolls sideways by ${sw}px`);
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "K2: Every word, the find bar sticks", layout: bad.length ? bad.join("; ") : `ok (box ends ${q && q.bottom}, letters end ${jump && jump.bottom}, stuck at ${stuck && stuck.top}, #ghelp ${wide}px over)`, ok: !bad.length });
    await c.close();
  }
  // K2: from 1280 with the vitals pinned, Every word is the column, and main still ends where the column starts.
  for (const width of [1280, 1300]) {
    const { c, page, errors } = await open(width, 900, true, "trackers");
    const bad = [];
    await page.click("[data-shelp]");
    await page.click("#ghelp [data-hwords]");
    const help = await box(page, "#ghelp"), main = await box(page, "main"), q = await box(page, "#ghelp .help-q");
    if (!help || !help.shown) bad.push("#ghelp has no box");
    if (!q || !q.shown) bad.push("the filter box has no box");
    if (main && help && main.right > help.left + 1) bad.push(`main runs ${main.right - help.left}px under the column`);
    // The find bar sticks at every width: after the list scrolls it is still at the top of the column.
    await page.evaluate(() => { document.querySelector("#ghelp").scrollTop = 900; });
    const stuck = await box(page, "#ghelp .help-find"), headAfter = await box(page, "#ghelp .help-head");
    if (!stuck || !stuck.shown || !headAfter || headAfter.top > 0 || Math.abs(stuck.top - headAfter.bottom) > 1) bad.push(`the find bar left the top of the column when the list scrolled (top ${stuck && stuck.top}px)`);
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: `sheet ${width}`, screen: "K2: Every word, vitals pinned, the find bar sticks", layout: bad.length ? bad.join("; ") : `ok (main ends ${main && main.right}, column starts ${help && help.left})`, ok: !bad.length });
    await c.close();
  }
  // From 1280: the column, with the vitals pinned and not.
  for (const pinned of [true, false]) {
    for (const width of [1280, 1300, 1980]) {
      const { c, page, errors } = await open(width, 900, pinned, "trackers");
      const bad = [], tag = `${width}, vitals ${pinned ? "pinned" : "not pinned"}`;
      const was = { drawer: await box(page, "#vdrawer"), main: await box(page, "main"), bar: await box(page, ".vbar .vpill") };
      if (pinned && !(was.drawer && was.drawer.shown && was.drawer.w > 250)) bad.push("the pinned column isn't there before Help opens");
      await page.click('#topnav [data-sec="main"]');
      if (!(await page.evaluate(() => { const g = document.querySelector("#main [data-guide=\"main\"]"); return !!g && g.getBoundingClientRect().height > 0; }))) bad.push("Main's guide line is hidden at a width of 640 or more");
      await page.click('#topnav [data-sec="trackers"]');
      await page.click("[data-shelp]");
      const help = await box(page, "#ghelp"), drawer = await box(page, "#vdrawer"), main = await box(page, "main"), pill = await box(page, ".vbar .vpill");
      const foot = await box(page, "#footer"), scrim = await page.evaluate(() => { const s = document.querySelector("#ghscrim"); return s && getComputedStyle(s).display !== "none" && getComputedStyle(s).visibility !== "hidden"; });
      if (!help || help.w < 300 || help.w > 360) bad.push(`the column is ${help && help.w}px`);
      if (help && help.right < width - 1) bad.push(`the column ends at ${help.right}, not at the right edge`);
      if (main && help && main.right > help.left + 1) bad.push(`main runs ${main.right - help.left}px under the column`);
      if (scrim) bad.push("a scrim is showing: the sheet is dimmed");
      if (pinned && drawer && drawer.shown) bad.push("the vitals drawer still has a visible box under Help");
      if (!pill || !pill.shown) bad.push("the vitals bar's pills aren't showing");
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 0) bad.push(`the page scrolls sideways by ${sw}px`);
      // The pinned column's cards (Character's) keep what they had, less the 36px Help is wider by.
      await page.click('#topnav [data-sec="character"]');
      const cards = await page.evaluate(() => { const w = [...document.querySelectorAll("#main .arch-flow .pick")].map(e => e.getBoundingClientRect().width); return w.length ? Math.round(Math.min(...w)) : 0; });
      await page.click("#ghelp [data-help-close]");
      const after = { drawer: await box(page, "#vdrawer"), pill: await box(page, ".vbar .vpill"), main: await box(page, "main") };
      const cardsBack = await page.evaluate(() => { const w = [...document.querySelectorAll("#main .arch-flow .pick")].map(e => e.getBoundingClientRect().width); return w.length ? Math.round(Math.min(...w)) : 0; });
      if (cards && cardsBack && cards < cardsBack - 40) bad.push(`Character's cards are ${cards}px with Help open, ${cardsBack}px without`);
      if (pinned) {
        if (!(after.drawer && after.drawer.shown && after.drawer.w > 250)) bad.push("closing Help didn't give the pinned column back");
        if (after.pill && after.pill.shown) bad.push("the bar's pills stayed after Help closed");
        const pin = await page.evaluate(() => localStorage.getItem("shadows.ui.vitalsPinned"));
        if (pin !== "pinned") bad.push(`the pin's preference is "${pin}" after Help closed`);
      }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: `sheet ${width}`, screen: `K1: Help column, ${tag}`, layout: bad.length ? bad.join("; ") : `ok (column ${help && help.w}px, main ends ${main && main.right}, cards ${cards}/${cardsBack}px)`, ok: !bad.length });
      await c.close();
    }
  }
}
// L2: the read-only sheet lays out as the player's own sheet of the same file. L8: from 1280px a member's stat block is a
// panel on the right that stays put under the bar; below that it is the last block of the page.
async function tableExtras(browser, file, rows, numbers) {
  const seed = tableSeed();
  const cols = () => (document.querySelector(".main-grid") ? getComputedStyle(document.querySelector(".main-grid")).gridTemplateColumns.split(" ").map(parseFloat) : []);
  // The widest field, textarea and prose block: a measure written into the read-only sheet would cap one of them.
  // The read-only sheet sits in .ro-sheet under the table's own bar and title; the player's sheet is all of main.
  // K3 (KQ20): a seat draws no guide line, so the player's own are left out of the measure.
  const widest = root => {
    const w = sel => Math.round(Math.max(0, ...[...document.querySelectorAll(sel.split(",").map(x => root + " " + x.trim()).join(","))].filter(e => e.getBoundingClientRect().height > 0).map(e => e.getBoundingClientRect().width)));
    return [w("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select"), w("textarea"), w("p:not(.guide-line), dd")];
  };
  const TABS = ["main", "skills", "character", "trackers", "progression", "loadout", "notes"];
  const ctx = async (z, init) => { const c = await browser.newContext({ viewport: { width: z.width, height: z.height } }); await c.addInitScript(init.fn, init.arg); return c; };
  for (const z of TABLE_WIDTHS.filter(z => z.width >= 1300)) {
    const tableInit = { fn: ([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} }, arg: [seed.table, seed.packKey, seed.pack] };
    const t = await ctx(z, tableInit), tp = await t.newPage();
    await tp.goto(pathToFileURL(file).href); await tp.click("[data-topen]"); await tp.click('[data-tsec="players"]');
    // Dez's seat, the one the player's sheet below opens: Dead Air seats its own crew first (since bc3b7cd).
    await tp.click(`[data-seat="${DEZ_TAG}"]`);
    await tp.waitForSelector(".main-grid");
    const ro = await tp.evaluate(cols);
    const roWide = {};
    for (const id of TABS) { await tp.click(`[data-rotab="${id}"]`); roWide[id] = await tp.evaluate(widest, ".ro-sheet"); }
    const seedChar = JSON.stringify({ ch: seed.char, section: "main" });
    await t.close();
    // The player's own sheet of the same file: the copy the seat holds, opened from Home.
    const own = await ctx(z, { fn: s => { try { localStorage.setItem("shadows.active.v1", s); localStorage.setItem("shadows.ui.vitalsPinned", "unpinned"); } catch (e) {} }, arg: seedChar });   // Decision 335: the copy has no panel column, so the own sheet it's held against hasn't either
    const op = await own.newPage();
    await op.goto(pathToFileURL(file).href); await op.click("[data-open]"); await op.waitForSelector(".main-grid");
    const mine = await op.evaluate(cols);
    const ownWide = {};
    for (const id of TABS) { await op.click(`#topnav [data-sec="${id}"]`); ownWide[id] = await op.evaluate(widest, "main"); }
    const wideDiff = TABS.filter(id => roWide[id].some((x, i) => Math.abs(x - ownWide[id][i]) > 1));
    await own.close();
    const same = ro.length > 0 && ro.length === mine.length && ro.every((w, i) => Math.abs(w - mine[i]) <= 1) && !wideDiff.length;
    rows.push({ width: `table ${z.width}`, screen: "the read-only sheet's Main against the player's own", layout: same ? "ok" : `read-only ${ro.join("+")}, own ${mine.join("+")}${wideDiff.map(id => `; ${id}: widest field, textarea, prose ${roWide[id].join("/")} against ${ownWide[id].join("/")}`).join("")}`, ok: same });
    numbers.push({ w: z.width, screen: "L2 .main-grid columns", main: `read-only ${ro.map(Math.round).join("+")}`, over: "", field: "", area: "", prose: "", cards: `own ${mine.map(Math.round).join("+")}`, enc: "", bar: "", header: "" });
  }
  for (const z of [{ width: 1279, height: 900 }, { width: 1300, height: 900 }, { width: 1980, height: 1080 }]) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height } });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} }, [seed.table, seed.packKey, seed.pack]);
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href); await page.click("[data-topen]"); await page.click('[data-tsec="cast"]'); await page.click('[data-copen="C-8FGP6RCT"]');
    const at = () => page.evaluate(() => { const pn = document.querySelector(".cast-panel"), bar = document.querySelector(".tbl-bar"), r = pn.getBoundingClientRect(), b = bar.getBoundingClientRect(), t = document.querySelector("[data-ctitle]").getBoundingClientRect();
      return { x: Math.round(r.x), w: Math.round(r.width), top: Math.round(r.top), barBottom: Math.round(b.bottom), titleTop: Math.round(t.top) }; });
    const before = await at();
    await page.evaluate(() => __pg().scrollTop = Math.min(1000, Math.floor((__pg().scrollHeight - __pg().clientHeight) / 3)));
    const after = await at();
    // S23: the status sits under the name in Edit's form. The read view has no status field, so this is measured with Edit open;
    // measured on the read view it was true whenever no Edit was open, which proved nothing.
    await page.click('[data-edit^="member|"]');
    const statusUnderName = await page.evaluate(() => { const done = document.querySelector("[data-edit-done]"), t = document.querySelector("[data-ctitle]"); return !!done && !!t && !!t.nextElementSibling && t.nextElementSibling.matches(".cast-status"); });
    const docked = z.width >= 1280;
    const bad = [];
    if (!statusUnderName) bad.push("the status isn't under the name, in Edit");
    if (docked) {
      if (before.w < 352 || before.w > 448) bad.push(`the panel is ${before.w}px`);
      if (before.x < z.width / 2) bad.push(`the panel is at x ${before.x}, not on the right`);
      if (after.top < after.barBottom - 1 || after.top > after.barBottom + 60) bad.push(`after 1000px it is at y ${after.top}, the bar ends at ${after.barBottom}`);
    } else if (before.x > 40 || after.top >= 0 && after.top < after.barBottom) bad.push(`below 1280px it should sit at the bottom of the page, not beside it (x ${before.x})`);
    rows.push({ width: `table ${z.width}`, screen: "a member's stat block panel (L8)", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    numbers.push({ w: z.width, screen: "L8 stat block", main: `x ${before.x}, ${before.w}px wide`, over: "", field: "", area: "", prose: "", cards: `top ${before.top} -> ${after.top} after 1000px, bar ends ${after.barBottom}`, enc: "", bar: "", header: "" });
    await c.close();
  }
}

// S19 (Decision 259): the keys, in a real browser. jsdom inserts no text on a keydown and has no scroll position, so these
// three are here and not in npm test. B1: F and J open their boxes empty (no typed letter), and still type in a field.
// B2: closing a box a key opened doesn't move the page, at 844x390 where the header un-sticks and at 1300x900. B3: Ctrl+F
// opens nothing of ours. Every number goes in keyNumbers, for the PR.
const keyNumbers = [];
async function tableKeys(browser, file, rows) {
  const seed = tableSeed();
  const init = ([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
    localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} };
  const open = async (z, tab = "cast") => {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height } });
    await c.addInitScript(init, [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(); const errors = []; p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href); await p.click("[data-topen]"); await p.click(`[data-tsec="${tab}"]`);
    return [c, p, errors];
  };
  const blur = p => p.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); __pg().scrollTop = 0; });
  const modal = p => p.evaluate(() => !!document.querySelector("dialog.modal[open]"));
  const row = (screen, bad, said) => rows.push({ width: "table keys", screen, layout: bad.length ? bad.join("; ") : said, ok: !bad.length });
  // B1
  {
    const [c, p, errors] = await open({ width: 1300, height: 900 }), bad = [];
    await blur(p); await p.keyboard.press("f");
    const f = await p.evaluate(() => ({ open: !!document.querySelector("dialog.modal[open]"), q: document.querySelector("[data-findq]")?.value, onq: document.activeElement === document.querySelector("[data-findq]") }));
    if (!f.open || f.q !== "" || !f.onq) bad.push(`F: open ${f.open}, field value ${JSON.stringify(f.q)}, focused ${f.onq}`);
    await p.keyboard.press("Escape"); await blur(p);
    await p.keyboard.press("j"); await p.keyboard.type("draft"); await p.keyboard.press("Escape"); await blur(p);
    await p.keyboard.press("j");
    const j = await p.evaluate(() => ({ open: !!document.querySelector("dialog.modal[open]"), v: document.querySelector("[data-jottext]")?.value, on: document.activeElement === document.querySelector("[data-jottext]") }));
    if (!j.open || j.v !== "draft" || !j.on) bad.push(`J: open ${j.open}, box value ${JSON.stringify(j.v)}, focused ${j.on}`);
    await p.keyboard.press("Escape");
    await p.focus("[data-cadd-name]"); await p.keyboard.press("f");
    const t = await p.evaluate(() => ({ open: !!document.querySelector("dialog.modal[open]"), v: document.querySelector("[data-cadd-name]").value }));
    if (t.open || t.v !== "f") bad.push(`typing: open ${t.open}, field value ${JSON.stringify(t.v)}`);
    if (errors.length) bad.push(errors.join("; "));
    row("B1: F, J, and typing a letter in a field", bad, `F field ${JSON.stringify(f.q)}; J box ${JSON.stringify(j.v)}; Name field after f ${JSON.stringify(t.v)}, no box`);
    await c.close();
  }
  // B2, at the short screen: the header un-sticks, so the Find button is at the top of the page.
  {
    const [c, p] = await open({ width: 844, height: 390 }), bad = [];
    await p.click("[data-copen]");
    await p.evaluate(() => { const pad = document.createElement("div"); pad.id = "keys-pad"; pad.style.height = "3000px"; document.querySelector("main").appendChild(pad); });
    await p.evaluate(() => { __pg().scrollTop = 1500; });
    await blur(p); await p.evaluate(() => { __pg().scrollTop = 1500; });
    const before = await p.evaluate(() => Math.round(__pg().scrollTop));
    await p.keyboard.press("f"); await p.keyboard.press("Escape");
    const after = await p.evaluate(() => ({ y: Math.round(__pg().scrollTop), on: document.activeElement === document.querySelector("[data-tfind]") }));
    if (Math.abs(after.y - before) > 1 || !after.on) bad.push(`844x390: scrollY ${before} -> ${after.y}, focus on Find ${after.on}`);
    row("B2: Esc after F, at 844x390", bad, `scrollY ${before} -> ${after.y}, focus on Find`);
    keyNumbers.push({ check: "B2 844x390", before, after: after.y, focus: after.on ? "[data-tfind]" : "elsewhere" });
    await c.close();
  }
  // B2 at 1300x900: a card button in view.
  {
    const [c, p] = await open({ width: 1300, height: 900 }), bad = [];
    await p.evaluate(() => { const pad = document.createElement("div"); pad.style.height = "3000px"; document.querySelector("main").appendChild(pad); });
    await p.evaluate(() => { const b = document.querySelector("[data-copen]"); b.focus({ preventScroll: true }); __pg().scrollTop = 120; });
    const before = await p.evaluate(() => Math.round(__pg().scrollTop));
    await p.keyboard.press("f"); await p.keyboard.press("Escape");
    const after = await p.evaluate(() => ({ y: Math.round(__pg().scrollTop), on: document.activeElement === document.querySelector("[data-copen]") }));
    if (Math.abs(after.y - before) > 1 || !after.on) bad.push(`1300x900: scrollY ${before} -> ${after.y}, focus back on the card ${after.on}`);
    row("B2: Esc after F from a card, at 1300x900", bad, `scrollY ${before} -> ${after.y}, focus on the card`);
    keyNumbers.push({ check: "B2 1300x900", before, after: after.y, focus: after.on ? "[data-copen]" : "elsewhere" });
    await c.close();
  }
  // B4: ⋮ → Keys, then Esc: the clicked menu item is hidden by then, so focus must come back to ⋮.
  {
    const [c, p] = await open({ width: 1300, height: 900 }), bad = [];
    for (const [item, name] of [["[data-tkeys]", "Keys"], ["[data-tactivity]", "Activity"], ["#hdrmenu [data-whatsnew]", "What's new"]]) {
      await p.click("[data-menu-toggle]"); await p.click(item); await p.keyboard.press("Escape");
      const on = await p.evaluate(() => !!document.activeElement.hasAttribute && document.activeElement.hasAttribute("data-menu-toggle"));
      if (!on) bad.push(`focus isn't on ⋮ after closing ${name}`);
    }
    row("B4: Esc after ⋮ → Keys, Activity and What's new lands on ⋮", bad, "focus on ⋮ each time");
    await c.close();
  }
  // B3
  {
    const [c, p] = await open({ width: 1300, height: 900 }), bad = [];
    await blur(p);
    for (const k of ["Control+f", "Control+j", "Alt+f"]) { await p.keyboard.press(k); if (await modal(p)) bad.push(k + " opened a box"); }
    row("B3: Ctrl+F, Ctrl+J and Alt+F open nothing of ours", bad, "no box");
    await c.close();
  }
}

// E6 (the phone): four floors that need a character the seed isn't. The frame fixture's seed stays as it is, so each brings its own: a
// Werewolf (SFR, and CRANK switched on) makes seven vitals cards with CRANK alone on the last row; two weapons with attacks of two
// digits ("1d10 + 20") are the ones that wrapped; a held Disadvantage and Professional's Milestone Points give Progression's spend row its
// buttons. Each fixture asserts its own state first, in the page, and the floor fails if the state isn't there.
const floorChar = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("werewolf", 10);
  ch.identity.name = "Floor Check";
  ch.skills.rifles = { rank: 8, ipe: 0 }; ch.skills.melee = { rank: 8, ipe: 0 };
  ch.weapons = [{ id: "sg88-siege-breaker", notes: "", mods: [], roundsSpent: 0 }, { id: "combat-knife", notes: "" }];
  ch.disadvantages.push({ id: "dwarf", rank: 1, notes: "" });
  const atk = [0, 1].map(i => Engine.weaponLine(JSON.parse(JSON.stringify(ch)), i).attack);
  if (!atk.every(a => a >= 10)) throw new Error(`phone-check's floor character has attacks ${atk}, two digits wanted`);
  return ch;
};
async function phoneFloors(browser, file, rows) {
  const ch = floorChar();
  for (const w of WIDTHS.filter(w => w.width < 640)) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.crank", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    const bad = [];
    // The dice expression of every Attack cell: one line box. Read from the first text node, which holds it with or without a hook.
    const lines = () => page.evaluate(() => {
      const out = [];
      for (const td of document.querySelectorAll("#main td.num")) {
        const tw = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
        let n = null, mt = null;
        while ((n = tw.nextNode())) { mt = /^\s*(1d10 [+−] \d+)/.exec(n.textContent); if (mt) break; }
        if (!mt) continue;
        const r = document.createRange(); r.setStart(n, mt[0].indexOf(mt[1])); r.setEnd(n, mt[0].indexOf(mt[1]) + mt[1].length);
        const rects = [...r.getClientRects()]; if (!rects.length) continue;
        out.push({ text: mt[1], lines: new Set(rects.map(q => Math.round(q.top))).size });
      }
      return out;
    });
    const main = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#main .cond-grid > .cond")], alone = document.querySelector("#main .cond-grid > .cond.alone");
      return { cards: cards.length, alone: alone ? { crank: alone.classList.contains("crank"), h: Math.round(alone.getBoundingClientRect().height) } : null };
    });
    if (main.cards !== 7 || !main.alone || !main.alone.crank) bad.push(`the fixture isn't seven cards with CRANK alone (${main.cards} cards, alone ${JSON.stringify(main.alone)})`);
    else if (main.alone.h > 72) bad.push(`the alone card is ${main.alone.h}px tall, 72 at most`);
    const onMain = await lines();
    if (onMain.length < 2) bad.push(`Main draws ${onMain.length} attacks, 2 held`);
    for (const l of onMain) if (l.lines !== 1) bad.push(`Main: "${l.text}" on ${l.lines} lines`);
    await page.click('#topnav [data-sec="loadout"]');
    const onLoadout = await lines();
    if (onLoadout.length < 2) bad.push(`Loadout draws ${onLoadout.length} attacks, 2 held`);
    for (const l of onLoadout) if (l.lines !== 1) bad.push(`Loadout: "${l.text}" on ${l.lines} lines`);
    await page.click('#topnav [data-sec="progression"]');
    const spend = await page.evaluate(() => {
      const row = document.querySelector("#main .raise-row"), bs = row ? [...row.querySelectorAll(".btn")] : [];
      const rb = row ? row.getBoundingClientRect() : null, byTop = {};
      for (const b of bs) { const r = b.getBoundingClientRect(); (byTop[Math.round(r.top)] = byTop[Math.round(r.top)] || []).push(r.width); }
      const uneven = Object.values(byTop).filter(ws => ws.length === 1 ? ws[0] < rb.width - 1 : Math.max(...ws) - Math.min(...ws) > 1).length;
      return { n: bs.length, rows: Object.keys(byTop).length, uneven };
    });
    if (spend.n < 5) bad.push(`the spend row has ${spend.n} buttons, 5 wanted`);
    else if (spend.uneven) bad.push(`${spend.uneven} of ${spend.rows} spend rows hold buttons of unequal width`);
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "E6: the alone card, the attack's dice, the spend row", layout: bad.length ? bad.join("; ") : `ok (alone card ${main.alone && main.alone.h}px, ${onMain.length + onLoadout.length} attacks on one line, ${spend.n} spend buttons in ${spend.rows} rows)`, ok: !bad.length });
    await c.close();
  }
}
// EN6 (Decision 382): what stays put in the encounter panel, measured with the panel scrolled to its middle: the head (Round n and
// End) at its top and the bar (Turn Reset and Take a hit) at its foot, the head one row, each chrome part's switch beside its
// words, and two columns from 505px of panel width, one below.
function panelParts(){
  const dr = document.querySelector("#vdrawer"), box = dr.getBoundingClientRect(), r = e => e.getBoundingClientRect(), bad = [];
  dr.scrollTop = (dr.scrollHeight - dr.clientHeight) / 2;
  const head = r(dr.querySelector(".dhead")), bar = r(dr.querySelector(".encp-bar"));
  if (head.top < box.top - 1 || head.top > box.top + 2) bad.push(`the head isn't at the panel's top (${Math.round(head.top)}, panel ${Math.round(box.top)})`);
  if (Math.abs(bar.bottom - Math.min(box.bottom, innerHeight)) > 1) bad.push(`the bar isn't at the panel's foot (${Math.round(bar.bottom)}, panel ${Math.round(box.bottom)})`);
  const items = [...dr.querySelector(".dhead").children].map(r).filter(x => x.height > 0);
  if (Math.max(...items.map(x => x.top)) >= Math.min(...items.map(x => x.bottom))) bad.push(`the head wraps (${Math.round(head.height)}px)`);
  for (const b of dr.querySelectorAll('.dhead [data-actopen="encend"], .encp-bar button')) {
    const x = r(b), hit = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
    if (hit !== b) bad.push(`${b.textContent} is covered by ${hit ? `${hit.tagName}.${hit.className}` : "nothing"}`);
  }
  for (const row of dr.querySelectorAll(".chrome-row")) {
    const words = r(row.querySelector(".sub")), btn = r(row.querySelector("button"));
    if (btn.left < words.right - 1 || btn.top >= words.bottom || Math.abs(btn.right - r(row).right) > 1) bad.push(`a switch isn't at the right of its part: ${row.textContent.trim().slice(0, 40)}`);
  }
  const cols = [...dr.querySelectorAll(".encp-col")].map(r), two = cols[1].left >= cols[0].right - 1;
  if (two !== (dr.clientWidth >= 504)) bad.push(`${two ? "two columns" : "one column"} in a panel ${dr.clientWidth}px wide`);
  return bad;
}
// EN2 (Decision 361): the encounter panel, with its switch on. From 1280px pinned it is the column; below that a bottom sheet, the
// screen under 640px. Neither the page nor the panel scrolls sideways, its controls are a finger's size, and the header with the strip's
// Round pill stays inside its budget. jsdom has no CSS, so the panel's geometry is held here.
// EN6 (Decision 382): the character that showed the panel's height: wounded, an NCI, five parts (one with a long name), three
// Conditions and a limited use.
function heavyChrome(Engine){
  const ch = lockedCharacter("professional");
  ch.stats.INT.base = 8; ch.stats.BOD.base = 8; ch.stats.COOL.base = 8;
  if (!Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok) throw new Error("phone-check's full chrome character has no NCI");
  for (const [name, location, energy, draws] of [["Reflex Booster", "torso", 1, "sustained"], ["Subdermal Cooling Weave, Third Generation", "torso", 1, "sustained"],
    ["Thermal Optics", "head", 1, "sustained"], ["Stunner", "torso", 2, "use"], ["EM-Shield", "torso", 1, "use"]]) {
    const r = Engine.installCyberware(ch, { category: "implant", name, location, energy, draws });
    if (!r.ok) throw new Error(`phone-check's full chrome character: ${r.why}`);
    ch.cyberware.find(x => x.rid === r.rid).integrating = 0;
  }
  ch.advantages.push({ id: "untouchable", rank: 1 });
  ch.trackers.damage = 9;
  for (const id of ["bleeding", "stunned", "blinded"]) if (!Engine.addCondition(ch, { id }).ok) throw new Error(`phone-check couldn't add ${id}`);
  if (Engine.chromeRun(ch).parts.length !== 5 || !Engine.limitedUses(ch).length) throw new Error("phone-check's full chrome character isn't full");
  return ch;
}
function encounterChars(){
  const { Engine } = loadEngine();
  // Chrome and SFR at once: supernaturals take no chrome, so it's a Custom character with a player-set pool.
  const wired = lockedCharacter("custom");
  wired.archetypeChoices.writeIn = Object.assign({}, wired.archetypeChoices.writeIn, { name: "Wired Seer", mechanics: ["sfr"] });
  wired.trackers.panel.sfr = { max: 9 };
  wired.stats.INT.base = 7; wired.stats.BOD.base = 8; wired.stats.COOL.base = 7;
  const nci = Engine.installCyberware(wired, { category: "nci", class: "class-ii" });
  const part = Engine.installCyberware(wired, { category: "implant", name: "Reflex Booster", location: "torso", energy: 3 });
  if (!nci.ok || !part.ok || !Engine.addLoadout(wired, "weapons", "ap7-sentry").ok) throw new Error("phone-check's encounter character didn't build");
  wired.cyberware.find(r => r.rid === part.rid).integrating = 0;
  const caster = lockedCharacter();
  caster.archetypeChoices.disciplines = { evocation: 2 };
  caster.panelData.grimoire = [{ spellId: "firebolt", stage: "known", notes: "" }];
  return JSON.parse(JSON.stringify([["chrome and SFR", wired, ["sfr", "chrome"]], ["caster", caster, ["magic"]], ["a full chrome panel", heavyChrome(Engine), ["chrome", "uses"]]]));
}
// SM5 (Decisions 396, 397): the panel's When you're attacked at its fullest (three Parries, Restrained, armor), with no
// sideways scroll and the bar (Turn Reset, Take a hit) still pinned; and HP's popover with a long last hit, all on screen. jsdom lays nothing out.
function defenseChar() {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("professional");
  ch.stats.MOB.base = 4;
  ch.skills.dodge = { rank: 3, ipe: 0 }; ch.skills.melee = { rank: 4, ipe: 0 }; ch.skills["martial-arts"] = { rank: 2, ipe: 0 };
  for (const [kind, id] of [["weapons", "autobaton"], ["weapons", "vibro-sai"], ["weapons", "carbon-fiber-bo-staff"], ["armor", "kevlar-vest"]])
    if (!Engine.addLoadout(ch, kind, id).ok) throw new Error(`phone-check's defender didn't build: ${id}`);
  if (!Engine.addCondition(ch, { id: "restrained" }).ok) throw new Error("phone-check's defender isn't Restrained");
  ch.audit.push({ date: "2026-12-25T21:45:00.000Z", kind: "damage", patch: [], label: "Hit: 14 Ballistic to the Torso, Kevlar Vest stopped 8, 6 through, Integrity 3 lost, Shock Check failed, check at zero failed" });
  if (!Engine.lastHit(ch) || Engine.defenses(ch).rows.filter(r => r.id === "parry").length !== 3) throw new Error("phone-check's defender has no last hit or not three Parries");
  return JSON.parse(JSON.stringify(ch));
}
async function defenseFloors(browser, file, rows) {
  const ch = defenseChar();
  for (const w of [{ name: "360px", width: 360, height: 740, touch: true }, { name: "375px", width: 375, height: 812 }, { name: "1280px", width: 1280, height: 900 }]) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
    const page = await c.newPage(), errors = [], bad = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    const row = (screen, over) => rows.push({ width: w.name, screen, header: "", overflow: "", name: "", targets: over.join(", ") || "ok", text: "", fold: "", ok: !over.length });
    let info = "";
    await page.click('[data-vpop="hp"]');
    await page.waitForSelector("#vpop [data-lasthit]");
    bad.push(...await page.evaluate(() => {
      const out = [], p = document.querySelector("#vpop").getBoundingClientRect(), l = document.querySelector("#vpop [data-lasthit]").getBoundingClientRect(), de = document.documentElement;
      for (const [what, r] of [["the popover", p], ["the last hit", l]]) if (r.left < -0.5 || r.right > de.clientWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
        out.push(`${what} is off screen (${Math.round(r.left)}–${Math.round(r.right)} x ${Math.round(r.top)}–${Math.round(r.bottom)} of ${de.clientWidth}x${innerHeight})`);
      if (de.scrollWidth > de.clientWidth) out.push("the page scrolls sideways");
      return out;
    }));
    row("HP's popover with a long last hit", bad.splice(0).concat(errors));
    await page.keyboard.press("Escape");
    await page.click("[data-encstart]");
    await page.waitForSelector("#vdrawer [data-encarmor]");
    for (const at of ["top", "bottom"]) {
      bad.push(...(await page.evaluate(at => {
        const out = [], dr = document.querySelector("#vdrawer"), de = document.documentElement;
        dr.scrollTop = at === "top" ? 0 : dr.scrollHeight;
        const b = dr.querySelector(".encp-bar").getBoundingClientRect(), box = dr.getBoundingClientRect();
        if (b.height <= 0 || b.bottom > Math.min(box.bottom, innerHeight) + 0.5 || b.top < box.top) out.push(`the bar isn't pinned at the ${at} (${Math.round(b.top)}–${Math.round(b.bottom)})`);
        if (dr.scrollWidth > dr.clientWidth + 0.5) out.push(`the panel scrolls sideways by ${dr.scrollWidth - dr.clientWidth}px`);
        if (de.scrollWidth > de.clientWidth) out.push("the page scrolls sideways");
        const sec = dr.querySelector('[data-encsec="defense"]');
        for (const el of sec.querySelectorAll("*")) { const r = el.getBoundingClientRect(); if (r.width && r.right > box.right + 0.5) out.push(`past the panel's edge: ${el.className || el.tagName}`); }
        return out;
      }, at)));
    }
    const size = await page.evaluate(() => { const dr = document.querySelector("#vdrawer"); return `panel ${dr.scrollHeight}px of ${dr.clientHeight}px, the section ${Math.round(dr.querySelector('[data-encsec="defense"]').getBoundingClientRect().height)}px`; });
    info = size;
    row(`the panel with three Parries, Restrained and armor (${info})`, [...new Set(bad.concat(errors))]);
    await c.close();
  }
}

// CF1 (PT57): the toast after a shot shows all its words: not cut, three lines at most, Undo and × beside them, and the
// page no wider. jsdom gives nothing a size, so only this can see it.
async function toastFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter();
  for (const id of ["cheapshot", "ads-lp9-viper"]) if (!Engine.addLoadout(ch, "weapons", id).ok) throw new Error(`phone-check's toast: ${id}`);
  for (const w of [{ name: "320px", width: 320, height: 640, touch: true }, { name: "375px", width: 375, height: 812, touch: true }, { name: "1280px", width: 1280, height: 900 }]) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(s => { try { localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "loadout" }));
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.click('[data-sec="loadout"]');
    const guns = await page.locator("[data-fire]").count();
    for (let i = 0; i < guns; i++) {
      await page.locator("[data-fire]").nth(i).click();
      await page.waitForSelector("#undotoast [data-toastundo]");
      const m = await page.evaluate(() => {
        const t = document.querySelector("#undotoast"), s = t.querySelector(".toast-msg"), u = t.querySelector("[data-toastundo]"), x = t.querySelector("[data-toastclose]");
        const R = el => el.getBoundingClientRect(), de = document.documentElement, b = R(t), lines = Math.round(R(s).height / parseFloat(getComputedStyle(s).lineHeight));
        const out = [];
        if (s.scrollWidth > s.clientWidth || s.scrollHeight > s.clientHeight) out.push(`cut (${s.scrollWidth}x${s.scrollHeight} of ${s.clientWidth}x${s.clientHeight})`);
        if (lines > 3) out.push(`${lines} lines`);
        if (R(u).left < R(s).right - 0.5 || R(x).left < R(u).right - 0.5) out.push("Undo or × isn't beside the words");
        if (b.left < -0.5 || b.right > de.clientWidth + 0.5) out.push("the toast is off the screen");
        if (de.scrollWidth > de.clientWidth) out.push("the page scrolls sideways");
        return { out, info: `${lines} line(s), ${Math.round(b.width)}x${Math.round(b.height)}` };
      });
      rows.push({ width: w.name, screen: `toast after shot ${i + 1} (${m.info})`, header: "", overflow: "", name: "", targets: [...m.out, ...errors].join(", ") || "ok", text: "", fold: "", ok: !m.out.length && !errors.length });
    }
    if (guns < 2) rows.push({ width: w.name, screen: "toast after a shot", header: "", overflow: "", name: "", targets: `only ${guns} weapon(s) to fire`, text: "", fold: "", ok: false });
    await c.close();
  }
}

// EN3 (Decisions 366, 367): the panel with a chip open, two effects counting and a die to roll, and End's form with three
// timers listed. Targets, text size and sideways overflow, at the same sizes as EN2's.
async function encounterTimerFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("professional");
  ch.stats.BOD.base = 8;
  ch.advantages.push({ id: "true-faith", rank: 1 });
  ch.disadvantages.push({ id: "hallucinations", rank: 1 });
  ch.trackers.damage = 10;
  if (!Engine.addCondition(ch, { id: "stunned" }).ok || !Engine.setConditionRounds(ch, 0, 3).ok || !Engine.startTimer(ch, "true-faith", {}).ok)
    throw new Error("phone-check's timer character didn't build");
  ch.trackers.timers.push({ effect: "nanomed-kit", rounds: 8, of: 8, every: 1 });
  const seed = JSON.stringify({ ch, section: "main" });
  const sizes = [{ name: "1300, pinned", width: 1300, height: 900 }, { name: "tablet, portrait", width: 768, height: 1024 },
    { name: "phone", width: 390, height: 844 }, { name: "phone, touch", width: 390, height: 844, touch: true }, { name: "small phone", width: 375, height: 812 }];
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    for (const [screen, open, there] of [
      ["EN3: the panel, a chip open and timers counting", '#vdrawer [data-condinfo="0"]', ["#vdrawer [data-condrounds]", "#vdrawer [data-timerroll]", "#vdrawer [data-timerend]"]],
      ["EN3: End's form with three timers", '#vdrawer [data-actopen="encend"]', ['#vdrawer [data-act="keep:t:condition:stunned"]', '#vdrawer [data-act="keep:t:effect:true-faith"]', '#vdrawer [data-act="keep:t:effect:nanomed-kit"]']]]) {
      const bad = [];
      try {
        if (!(await page.$("#vdrawer [data-encpanel]"))) await page.click("[data-encstart]");
        await page.click(open);
        const missing = await page.evaluate(list => list.filter(sel => !document.querySelector(sel)), there);
        if (missing.length) bad.push(`not drawn: ${missing.join(", ")}`);
        const m = await page.evaluate(drawerFloors, [w.touch ? 44 : 24, ["actions", "conditions"], INLINE_TERM]);
        if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
        if (m.panel > 0) bad.push(`the panel scrolls sideways by ${m.panel}px`);
        if (m.past.length) bad.push(`past the panel's edge: ${[...new Set(m.past)].join(", ")}`);
        if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
        if (m.tiny.length) bad.push(`text under 11px: ${m.tiny.join(", ")}`);
      } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: w.name, screen, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    }
    await c.close();
  }
}
// EN4 (Decisions 369, 370): Limited uses with a long list: a forge-fang Werewolf with the six scene powers (half of them paid),
// Seta-16 Surge and Favored Skill twice, one past its limit, in the panel; and Main's block (Nine Lives, Spirit Guide). Targets, text
// size and sideways overflow, at the same sizes as EN2's.
async function encounterUseFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("werewolf");
  ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["wildblood"];
  // The longest names the panel can hold at once: one Origin's scene powers, and the rest.
  const scene = ["predators-allure", "instinctive-awareness", "the-passengers-eyes"];
  ch.archetypeChoices.basePowers = Object.fromEntries(scene.map(id => [id, 1]));
  ch.stats.BOD.base = 8; ch.skills.rifles = { rank: 2, ipe: 0 }; ch.skills.stealth = { rank: 2, ipe: 0 };
  ch.advantages.push({ id: "favored-skill", rank: 2, selections: { skill: ["rifles", "stealth"] } }, { id: "nine-lives", rank: 1 }, { id: "spirit-guide", rank: 1 },
    { id: "untouchable", rank: 2 }, { id: "true-faith", rank: 1 }, { id: "divine-intervention", rank: 1 });
  if (!Engine.encounterStart(ch).ok) throw new Error("phone-check's uses character can't start an encounter");
  // Half paid: written as counts, since the pool can't pay three at once.
  ch.trackers.uses = Object.fromEntries(scene.slice(0, 2).map(id => [id, 1]));
  for (const key of ["favored-skill:rifles", "favored-skill:rifles"]) if (!Engine.useLimited(ch, key).ok) throw new Error("phone-check couldn't use Favored Skill");
  const keys = Engine.limitedUses(ch).map(r => r.key);
  for (const k of [...scene, "untouchable", "true-faith", "divine-intervention", "favored-skill:rifles", "favored-skill:stealth", "nine-lives", "spirit-guide"])
    if (!keys.includes(k)) throw new Error(`phone-check's uses character has no ${k}`);
  const seed = JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "main" });
  const sizes = [{ name: "1300, pinned", width: 1300, height: 900 }, { name: "tablet, portrait", width: 768, height: 1024 },
    { name: "phone", width: 390, height: 844 }, { name: "phone, touch", width: 390, height: 844, touch: true }, { name: "small phone", width: 375, height: 812 }];
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    const floor = w.touch ? 44 : 24;
    let bad = [];
    try {
      const m = await page.evaluate(([floor]) => {
        const box = document.querySelector("#main .main-uses"), de = document.documentElement, small = [], tiny = [];
        if (!box) return null;
        const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        for (const el of box.querySelectorAll("button")) if (shown(el)) { const r = el.getBoundingClientRect(); if (Math.min(r.width, r.height) < floor - 0.5) small.push(`${el.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`); }
        for (const el of box.querySelectorAll("*")) if (shown(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11) tiny.push(el.className);
        const right = box.getBoundingClientRect().right;
        return { small, tiny, page: de.scrollWidth - de.clientWidth, past: [...box.querySelectorAll("*")].filter(el => shown(el) && el.getBoundingClientRect().right > right + 0.5).map(el => el.className) };
      }, [floor]);
      if (!m) bad.push("Main draws no block");
      else {
        if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
        if (m.past.length) bad.push(`past the block's edge: ${[...new Set(m.past)].join(", ")}`);
        if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
        if (m.tiny.length) bad.push(`text under 11px: ${m.tiny.join(", ")}`);
      }
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN4: Main's limited uses", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    bad = [];
    try {
      // Pinned, the column is already open in the encounter; narrower, the header's Round pill opens it.
      if (!(await page.$("#vdrawer [data-encpanel]"))) await page.click("header.top [data-encround]");
      await page.waitForSelector('#vdrawer [data-encsec="uses"]');
      const m = await page.evaluate(drawerFloors, [floor, ["uses"], INLINE_TERM]);
      if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
      if (m.panel > 0) bad.push(`the panel scrolls sideways by ${m.panel}px`);
      if (m.past.length) bad.push(`past the panel's edge: ${[...new Set(m.past)].join(", ")}`);
      if (m.missing.length) bad.push(`no section: ${m.missing.join(", ")}`);
      if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
      if (m.tiny.length) bad.push(`text under 11px: ${m.tiny.join(", ")}`);
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN4: the panel's limited uses", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    await c.close();
  }
}
// EN5 (Decisions 372, 373): the switch on with no fight open, where Start is a pill in the header (ENQ59); then End's form with every row
// it can show, and the wrap-up it opens, at EN2's sizes. The header stays inside its budget, nothing scrolls sideways, and the
// controls are a finger's size.
async function encounterEndFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const make = () => {
    const ch = lockedCharacter("werewolf");
    ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["forge-fang"];
    ch.archetypeChoices.basePowers = { "seta-16-surge": 1 };
    ch.advantages.push({ id: "junkyard-genius", rank: 1 });
    ch.disadvantages.push({ id: "berserker", rank: 1 }, { id: "blood-lust", rank: 1 });
    ch.gear.push({ id: "quickstitch", qty: 5, notes: "" });
    ch.armor.push({ id: "hammerlock-reaper-overcoat", integrityLoss: 5, notes: "", worn: true, scrapped: false, upgrades: [] });
    return ch;
  };
  const still = make();
  const fight = make();
  // A wide header strip: 10 or more past zero (HP reads two digits and a minus), down, a Condition, two-digit SFR.
  const down = make();
  down.stats && Object.values(down.stats).forEach(s => { s.base = 6; });
  Engine.addCondition(down, { id: "blinded" });
  down.trackers.damage = Engine.hlState(down).capacity + 12;
  Engine.addCondition(down, { id: "unconscious" });
  const rec = (kind, label, fn) => { const was = JSON.parse(JSON.stringify(fight)); fn(); Engine.recordAction(fight, kind, label, was); };
  const must = r => { if (!r.ok) throw new Error(`phone-check's End character: ${r.why}`); };
  rec("encounter", "Started an encounter", () => must(Engine.encounterStart(fight)));
  rec("tracker", "Spent", () => Engine.adjustPanelTracker(fight, Engine.archPanels(fight).find(p => p.resource === "sfr").id, 11));
  for (const key of ["seta-16-surge", "junkyard-genius", "berserker", "blood-lust"]) rec("tracker", key, () => must(Engine.useLimited(fight, key)));
  rec("condition", "Conditions", () => { must(Engine.addCondition(fight, { id: "blinded" })); must(Engine.addCondition(fight, { id: "deafened" })); });
  rec("damage", "Hit", () => { fight.trackers.damage = Engine.hlState(fight).capacity - 1; });   // one dose empties the last Health Level
  const seedOf = ch => JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "main" });
  const sizes = [{ name: "1300, pinned", width: 1300, height: 900, column: true }, { name: "tablet, portrait", width: 768, height: 1024 },
    { name: "phone", width: 390, height: 844 }, { name: "phone, touch", width: 390, height: 844, touch: true }, { name: "small phone", width: 375, height: 812 }];
  const open = async (w, seed, errors) => {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
    const page = await c.newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    return { c, page };
  };
  for (const w of sizes) {
    if (!w.column) {
      const errors = [], bad = [];
      const ctx = await open(w, seedOf(down), errors);
      try {
        const h = await ctx.page.evaluate(() => {
          const pills = [...document.querySelectorAll("#hdrstrip .vstrip-row > *")], row = document.querySelector("#hdrstrip .vstrip-row");
          const scrolls = getComputedStyle(row).overflowX !== "visible";
          return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, pills: pills.length, two: /SFR\s*\d\d/.test(row.textContent),
            past: scrolls ? 0 : Math.max(...pills.map(p => p.getBoundingClientRect().right)) - document.documentElement.clientWidth }; });
        if (h.pills < 5 || !h.two) bad.push(`the strip isn't at its widest (${h.pills} pills, two-digit SFR: ${h.two})`);
        if (h.page > 0) bad.push(`the page scrolls sideways by ${h.page}px`);
        if (h.past > 0.5) bad.push(`a pill runs ${Math.round(h.past)}px past the screen`);
      } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: w.name, screen: "the header strip: down, a Condition, two-digit SFR", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
      await ctx.c.close();
    }
    // No fight open: Start is in the header's strip below 1280px, in the column's head from there.
    let errors = [], bad = [], info = "";
    let ctx = await open(w, seedOf(still), errors);
    try {
      const sel = w.column ? "#vdrawer [data-encstart]" : "header.top [data-encstart]";
      await ctx.page.waitForSelector(sel);
      const h = await ctx.page.evaluate(() => { __pg().scrollTop = __pg().scrollHeight;
        const hd = document.querySelector("header.top").getBoundingClientRect(), go = document.querySelector("header.top [data-encstart]"), hp = document.querySelector('header.top [data-vpop="hp"]');
        const inside = el => !!el && (r => r.width > 0 && r.top >= hd.top - 0.5 && r.bottom <= hd.bottom + 0.5 && r.right <= hd.right + 0.5)(el.getBoundingClientRect());
        let target = 0;
        if (go) { const a = getComputedStyle(go, "::after"), r = go.getBoundingClientRect(); target = Math.min(Math.max(r.width, parseFloat(a.width) || 0), Math.max(r.height, parseFloat(a.height) || 0)); }
        return { header: Math.round(hd.height), go: inside(go), hp: inside(hp), target, page: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
      if (!w.column) {
        const share = h.header / w.height;
        if (share > HEADER_MAX_SHARE) bad.push(`header ${h.header}px (${Math.round(share * 100)}%)`);
        if (!h.go) bad.push("Start encounter is out of the header");
        if (!h.hp) bad.push("HP is out of the header");
        if (h.target < (w.touch ? 44 : 24) - 0.5) bad.push(`Start's target is ${Math.round(h.target)}px`);
        info = `header ${h.header}px (${Math.round(share * 100)}%)`;
      }
      if (h.page > 0) bad.push(`the page scrolls sideways by ${h.page}px`);
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN5: no fight open, Start encounter", layout: bad.length ? bad.join("; ") : `ok (${info})`, ok: !bad.length });
    await ctx.c.close();

    errors = []; bad = [];
    ctx = await open(w, seedOf(fight), errors);
    const page = ctx.page, floor = w.touch ? 44 : 24;
    let form = "";
    try {
      if (!w.column) await page.click("header.top [data-encround]");   // the bottom sheet starts closed
      await page.click('#vdrawer [data-actopen="encend"]');
      await page.check('#vdrawer [data-act="took:forge-fang"]');
      await page.fill('#vdrawer [data-act="doses:quickstitch"]', "2");
      await page.fill('#vdrawer [data-act="shCheck"]', "3");
      await page.click('#vdrawer [data-actpanel="encend"] h3');   // a typed field's redraw waits for a press: this brings the roll's box
      await page.fill('#vdrawer [data-act="shRoll"]', "2");
      await page.fill('#vdrawer [data-act="line"]', "x".repeat(140));
      await page.press('#vdrawer [data-act="line"]', "Tab");
      const missing = await page.evaluate(list => list.filter(sel => !document.querySelector(sel)),
        ['#vdrawer [data-act="keep:x:blinded"]', "#vdrawer [data-encends]", '#vdrawer [data-encask="forge-fang"] [data-encpreview]', '#vdrawer [data-encask="quickstitch"] [data-encdown]', "#vdrawer [data-encwear]", "#vdrawer [data-usesback]", '#vdrawer [data-act="line"]']);
      if (missing.length) bad.push(`not drawn: ${missing.join(", ")}`);
      const m = await page.evaluate(drawerFloors, [floor, [], INLINE_TERM]);
      if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
      if (m.panel > 0) bad.push(`the panel scrolls sideways by ${m.panel}px`);
      if (m.past.length) bad.push(`past the panel's edge: ${[...new Set(m.past)].join(", ")}`);
      if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
      if (m.tiny.length) bad.push(`text under 11px: ${m.tiny.join(", ")}`);
      if (m.page > 0) bad.push(`wide: ${await page.evaluate(() => [...new Set([...document.querySelectorAll("body *")].filter(el => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5 && el.getBoundingClientRect().width > 0).map(el => `${el.tagName}.${el.className}`))].slice(0, 6).join(" "))}`);
      // Apply is reachable: scrolled to, it sits whole inside the panel's box and nothing is over it.
      const apply = await page.evaluate(() => { const b = document.querySelector('#vdrawer [data-actpanel="encend"] [data-actapply]'); b.scrollIntoView({ block: "center" });
        const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return b.disabled ? "greyed" : hit === b ? "" : "covered"; });
      if (apply) bad.push(`End encounter is ${apply}`);
      form = `form ${await page.evaluate(() => Math.round(document.querySelector('#vdrawer [data-actpanel="encend"]').getBoundingClientRect().height))}px`;
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN5: End's form with every row", layout: bad.length ? bad.join("; ") : `ok (${form})`, ok: !bad.length });
    bad = [];
    try {
      await page.click('#vdrawer [data-actpanel="encend"] [data-actapply]');
      await page.waitForSelector("#modal[open] [data-wrapup-seq]");
      const m = await page.evaluate(floor => { const d = document.querySelector("#modal"), r = d.getBoundingClientRect(), body = d.querySelector(".modal-body"), de = document.documentElement, small = [];
        for (const el of d.querySelectorAll(".modal-foot button, #undotoast [data-toastundo]")) { const b = el.getBoundingClientRect(); if (b.width && Math.min(b.width, b.height) < floor - 0.5) small.push(`${el.textContent.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        const t = d.querySelector("#undotoast"), x = d.querySelector(".modal-foot [data-modalclose]").getBoundingClientRect(), b = t && t.getBoundingClientRect();
        const over = !!b && b.width > 0 && b.left < x.right - 0.5 && b.right > x.left + 0.5 && b.top < x.bottom - 0.5 && b.bottom > x.top + 0.5;
        return { over, small, page: de.scrollWidth - de.clientWidth, side: body.scrollWidth - body.clientWidth, out: r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5,
          toast: !!d.querySelector("#undotoast [data-toastundo]") }; }, floor);
      if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
      if (m.side > 0) bad.push(`the wrap-up scrolls sideways by ${m.side}px`);
      if (m.out) bad.push("the wrap-up is off the screen");
      if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
      if (!m.toast) bad.push("Undo isn't inside the wrap-up");
      if (m.over) bad.push("the toast covers Close");
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN5: the wrap-up", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    // The same fight's row in the Activity Log: End's long label, The fight, and the words wide enough to read.
    bad = []; let log = "";
    try {
      await page.click("#modal .modal-foot [data-modalclose]");
      await page.click('#topnav [data-sec="progression"]');
      await page.waitForSelector("#main .auditlog [data-wrapup]", { state: "attached" });
      const m = await page.evaluate(floor => { const b = document.querySelector("#main .auditlog [data-wrapup]"); b.closest("details") && (b.closest("details").open = true);
        const row = b.closest(".jrow"), what = row.querySelector(".what"), r = row.getBoundingClientRect(), t = what.getBoundingClientRect(), g = b.getBoundingClientRect(), list = row.parentElement;
        return { text: Math.round(t.width), row: Math.round(r.width), tall: Math.round(r.height), button: Math.min(g.width, g.height), past: g.right > r.right + 0.5, side: list.scrollWidth - list.clientWidth }; }, floor);
      if (m.text < Math.min(260, m.row * 0.6)) bad.push(`the log's words are ${m.text}px of ${m.row}px`);
      if (m.past) bad.push("The fight is past its row");
      if (m.button < 24 - 0.5) bad.push(`The fight is ${Math.round(m.button)}px`);
      if (m.side > 0) bad.push(`the log scrolls sideways by ${m.side}px`);   // the list, not the page: the header strip is another frame's
      log = `words ${m.text}px, row ${m.tall}px tall`;
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "EN5: the fight's row in the Activity Log", layout: bad.length ? bad.join("; ") : `ok (${log})`, ok: !bad.length });
    await ctx.c.close();
  }
}
// What the floors measure inside the encounter panel: run in the page.
function drawerFloors([floor, secs, inlineSrc]){
          const inlineTerm = (0, eval)(inlineSrc), dr = document.querySelector("#vdrawer"), de = document.documentElement;
          dr.querySelectorAll("details").forEach(d => { d.open = true; });
          const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          const label = el => `${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].join(".") : ""}`;
          const small = new Set(), tiny = new Set();
          for (const el of dr.querySelectorAll("button, a[href], summary, select, input:not([type=hidden])")) {
            if (!shown(el) || inlineTerm(el)) continue;
            const r = (el.matches("input[type=checkbox], input[type=radio]") && el.closest("label") || el).getBoundingClientRect();
            let wd = r.width, h = r.height;
            const a = getComputedStyle(el, "::after");
            if (a.content !== "none" && a.position === "absolute") { wd = Math.max(wd, parseFloat(a.width) || 0); h = Math.max(h, parseFloat(a.height) || 0); }
            if (Math.min(wd, h) < floor - 0.5) small.add(`${label(el)} ${Math.round(wd)}x${Math.round(h)}`);
          }
          const tw = document.createTreeWalker(dr, NodeFilter.SHOW_TEXT);
          while (tw.nextNode()) { const el = tw.currentNode.parentElement;
            if (tw.currentNode.textContent.trim() && el && shown(el) && parseFloat(getComputedStyle(el).fontSize) < 11) tiny.add(label(el)); }
          const box = dr.getBoundingClientRect();
          return { small: [...small], tiny: [...tiny], page: de.scrollWidth - de.clientWidth, panel: dr.scrollWidth - dr.clientWidth,
            past: [...dr.querySelectorAll("*")].filter(el => shown(el) && el.getBoundingClientRect().right > box.right + 0.5).map(label),
            box: { x: Math.round(box.left), y: Math.round(box.top), w: Math.round(box.width), h: Math.round(box.height) },
            missing: secs.filter(id => !dr.querySelector(`[data-encsec="${id}"]`)) };
}
async function encounterFloors(browser, file, rows) {
  const sizes = [{ name: "1300, pinned", width: 1300, height: 900, column: true }, { name: "1300, pinned, tall", width: 1300, height: 1600, column: true },
    { name: "tablet, portrait", width: 768, height: 1024 }, { name: "505 wide", width: 505, height: 900 }, { name: "503 wide", width: 503, height: 900 },
    { name: "phone", width: 390, height: 844 }, { name: "phone, touch", width: 390, height: 844, touch: true }, { name: "small phone", width: 375, height: 812 }];
  for (const [who, ch, secs] of encounterChars()) {
    for (const w of sizes) {
      const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
      await c.addInitScript(STILL);
      await c.addInitScript(s => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
      const page = await c.newPage();
      const errors = [], bad = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      await page.click("[data-open]");
      await page.waitForSelector("#topnav [data-sec]");
      let info = "";
      try {
        await page.click("[data-encstart]");
        await page.waitForSelector("#vdrawer [data-encpanel]");
        // Straight after Start, once the sheet has slid up: the Undo message is clear of the bar.
        await page.waitForTimeout(350);
        const over = await page.evaluate(() => { const t = document.querySelector("#undotoast").getBoundingClientRect(), b = document.querySelector("#vdrawer .encp-bar").getBoundingClientRect();
          return t.height > 0 && t.bottom > b.top + 0.5 && t.top < b.bottom && t.right > b.left && t.left < b.right; });
        if (over) bad.push("the Undo message is on the bar straight after Start");
        bad.push(...await page.evaluate(panelParts));
        await page.evaluate(() => { S.ch.trackers.encounter.round = 10; renderDrawer(); });
        bad.push(...(await page.evaluate(panelParts)).map(x => `at Round 10, ${x}`));
        // Headless Chromium draws no scrollbar; on Windows one takes 15px of the column. The head still ends at the panel's margin.
        if (w.column) {
          const spill = await page.evaluate(() => { const dr = document.querySelector("#vdrawer"), was = dr.style.width; dr.style.width = `${dr.offsetWidth - 15}px`;
            const edge = dr.querySelector(".encp-body").getBoundingClientRect().right, end = dr.querySelector(".dhead [data-vitals-pin]").getBoundingClientRect().right; dr.style.width = was; return Math.round(end - edge); });
          if (spill > 0) bad.push(`with a scrollbar, Unpin is ${spill}px past the margin at Round 10`);
        }
        await page.evaluate(() => { S.ch.trackers.encounter.round = 1; renderDrawer(); document.querySelector("#vdrawer").scrollTop = 0; });
        const m = await page.evaluate(drawerFloors, [w.touch ? 44 : 24, secs.concat("actions", "conditions"), INLINE_TERM]);
        if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
        if (m.panel > 0) bad.push(`the panel scrolls sideways by ${m.panel}px`);
        if (m.past.length) bad.push(`past the panel's edge: ${[...new Set(m.past)].join(", ")}`);
        if (m.missing.length) bad.push(`no section: ${m.missing.join(", ")}`);
        if (m.small.length) bad.push(`small: ${m.small.join(", ")}`);
        if (m.tiny.length) bad.push(`text under 11px: ${m.tiny.join(", ")}`);
        if (w.column) { if (m.box.y !== 0 || m.box.h < w.height - 1 || m.box.x < w.width - m.box.w - 1) bad.push(`not the column: ${JSON.stringify(m.box)}`); }
        else if (w.width < 640) { if (m.box.y !== 0 || m.box.w < w.width || m.box.h < w.height - 1) bad.push(`not the whole screen: ${JSON.stringify(m.box)}`); }
        else if (m.box.w < w.width - 20 || m.box.h > w.height * 0.7 + 1 || m.box.y + m.box.h < w.height - 1) bad.push(`not a bottom sheet of 70% at most: ${JSON.stringify(m.box)}`);
        info = `panel ${m.box.w}x${m.box.h}`;
        // A form opens where it can be seen, between the sticky head and the bar, and Cancel comes back to a button that can be too
        // (in the head or the bar, it only has to be on screen). jsdom can't scroll.
        const inView = () => page.evaluate(() => { const dr = document.querySelector("#vdrawer"), a = document.activeElement;
          const b = dr.getBoundingClientRect(), hd = dr.querySelector(".dhead").getBoundingClientRect(), bar = dr.querySelector(".encp-bar").getBoundingClientRect(), r = a.getBoundingClientRect();
          const fixed = !!a.closest(".dhead, .encp-bar"), end = Math.min(b.bottom, innerHeight);
          return { ok: dr.contains(a) && (fixed ? r.top >= b.top - 0.5 && r.bottom <= end + 0.5 : r.top >= hd.bottom - 0.5 && r.bottom <= Math.min(bar.top, end) + 0.5),
            at: `${a.tagName} ${Math.round(r.top)}-${Math.round(r.bottom)}, head ends ${Math.round(hd.bottom)}, bar starts ${Math.round(bar.top)}` }; });
        await page.evaluate(() => { const dr = document.querySelector("#vdrawer"); dr.scrollTop = dr.scrollHeight; });
        await page.click('#vdrawer [data-actopen="encend"]');
        const opened = await inView();
        if (!opened.ok) bad.push(`End's heading is out of sight (${opened.at})`);
        await page.click("#vdrawer [data-actcancel]");
        const back = await inView();
        if (!back.ok) bad.push(`Cancel's focus is out of sight (${back.at})`);
        // Focus going back up the panel to a field stops below the head.
        const field = await page.evaluate(() => { const dr = document.querySelector("#vdrawer"), f = dr.querySelector("[data-tolamt], [data-trkamt]"); if (!f) return "no field";
          dr.scrollTop = 0; dr.scrollTop = f.getBoundingClientRect().top - dr.getBoundingClientRect().top; f.focus();
          const top = f.getBoundingClientRect().top, hd = dr.querySelector(".dhead").getBoundingClientRect().bottom; return dr.scrollTop > 0 && top < hd - 0.5 ? `a field is ${Math.round(hd - top)}px under the head` : ""; });
        if (field) bad.push(field);
        // Undo, and a refusal, are over the bottom sheet.
        await page.click('#vdrawer [data-trk="sfr|1"], #vdrawer [data-tolgain]');
        await page.waitForSelector("[data-toastundo]");
        const top = await page.evaluate(() => { const u = document.querySelector("[data-toastundo]"), r = u.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit === u ? "" : hit ? `${hit.tagName}.${hit.className}` : "nothing"; });
        if (top) bad.push(`the toast's Undo is under ${top}`);
        // The column leaving (Unpin, or a narrowed window) doesn't drop focus.
        if (w.column) {
          const dropped = () => page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("[inert]"));
          await page.focus('#vdrawer [data-actopen="reset"]');
          await page.setViewportSize({ width: 1100, height: w.height });
          await page.waitForTimeout(150);
          if (await dropped()) bad.push("narrowing the window dropped focus");
          await page.setViewportSize({ width: w.width, height: w.height });
          await page.waitForTimeout(150);
          await page.click("#vdrawer [data-vitals-pin]");
          if (await dropped()) bad.push("Unpin dropped focus");
        }
        if (!w.column) {
          await page.keyboard.press("Escape");
          const h = await page.evaluate(() => { __pg().scrollTop = __pg().scrollHeight;
            const hd = document.querySelector("header.top").getBoundingClientRect(), pill = document.querySelector("header.top [data-encround]"), hp = document.querySelector('header.top [data-vpop="hp"]');
            const inside = el => !!el && (r => r.width > 0 && r.top >= hd.top - 0.5 && r.bottom <= hd.bottom + 0.5 && r.right <= hd.right + 0.5)(el.getBoundingClientRect());
            return { header: Math.round(hd.height), pill: inside(pill), hp: inside(hp), page: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
          const share = h.header / w.height;
          if (share > HEADER_MAX_SHARE) bad.push(`header ${h.header}px (${Math.round(share * 100)}%)`);
          if (!h.pill) bad.push("the Round pill is out of the header");
          if (!h.hp) bad.push("HP is out of the header");
          if (h.page > 0) bad.push(`closed, the page scrolls sideways by ${h.page}px`);
          info += `, header ${h.header}px (${Math.round(share * 100)}%)`;
        }
      } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: w.name, screen: `EN2: the encounter panel, ${who}`, layout: bad.length ? bad.join("; ") : `ok (${info})`, ok: !bad.length });
      await c.close();
    }
  }
}

// EN7 (Decisions 385, 386): the pinned panel at its widest, with 15px taken for each scrollbar Windows would draw (the page's and
// the panel's): no tab spills sideways, the encounter panel is two columns from 1366px, and the edge is inside the column. Then
// the popouts on short windows: the picker, Pain & Conditions with its list open and SAN stop inside the window and scroll to their
// last chip, and Add a Condition is a finger's size on touch.
async function panelWidthFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const chars = encounterChars().map(([, ch]) => ch).filter((ch, i) => i !== 1);
  const banded = JSON.parse(JSON.stringify(chars[chars.length - 1]));
  Engine.setSanLost(banded, 60);
  const TABS = ["main", "skills", "character", "trackers", "progression", "loadout", "notes"];
  const boot = async (w, ch, stored) => {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(STILL);
    await c.addInitScript(([s, v]) => { try { localStorage.setItem("shadows.feature.encounter", "on"); localStorage.setItem("shadows.active.v1", s); if (v) localStorage.setItem("shadows.ui.vitalsWidth", v); } catch (e) {} },
      [JSON.stringify({ ch, section: "main" }), stored || ""]);
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    return { c, page, errors };
  };
  for (const width of [1280, 1366, 1440, 1920]) {
    const widest = Math.min(720, width - 840);
    for (const [n, ch] of chars.entries()) {
      const { c, page, errors } = await boot({ width, height: 900 }, ch, "720");
      const bad = [];
      try {
        const at = await page.evaluate(() => { const dr = document.querySelector("#vdrawer").getBoundingClientRect(), e = document.querySelector("#vsplit").getBoundingClientRect();
          return { panel: Math.round(dr.width), inside: e.left >= dr.left - 0.5 && e.width <= 18 }; });
        if (at.panel !== widest) bad.push(`the panel is ${at.panel}px, not ${widest}`);
        if (!at.inside) bad.push("the edge isn't inside the column");
        await page.addStyleTag({ content: "@media (min-width:1280px){ body.vitals-pinned .app{margin-right:calc(var(--pin-w) + 15px)} body.vitals-pinned .vdrawer, body.vitals-pinned .vdrawer.encounter{padding-right:33px} }" });
        const spills = () => page.evaluate(() => { const app = document.querySelector("#app"), main = document.querySelector("#main"), right = main.getBoundingClientRect().right;
          const past = [...main.querySelectorAll("*")].filter(el => !el.closest(".scroll-row, [hidden]") && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > right + 0.5).map(el => el.className || el.tagName);
          return { app: app.scrollWidth - app.clientWidth, past: [...new Set(past)].slice(0, 4) }; });
        for (const tab of TABS) {
          await page.click(`#topnav [data-sec="${tab}"]`);
          const s = await spills();
          if (s.app > 0 || s.past.length) bad.push(`${tab} spills ${s.app}px (${s.past.join(", ")})`);
        }
        await page.click('#topnav [data-sec="main"]');
        await page.click("[data-encstart]");
        await page.waitForSelector("#vdrawer [data-encpanel]");
        const two = await page.evaluate(() => { const [a, b] = [...document.querySelectorAll("#vdrawer .encp-col")].map(e => e.getBoundingClientRect()); return b.left >= a.right - 1; });
        if (two !== width >= 1366) bad.push(`${two ? "two columns" : "one column"} at ${width}px`);
        for (const tab of TABS) {
          await page.click(`#topnav [data-sec="${tab}"]`);
          const s = await spills();
          if (s.app > 0 || s.past.length) bad.push(`in the encounter, ${tab} spills ${s.app}px (${s.past.join(", ")})`);
        }
      } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: `${width}`, screen: `EN7: the widest panel, character ${n + 1}`, layout: bad.length ? bad.join("; ") : `ok (${widest}px)`, ok: !bad.length });
      await c.close();
    }
  }
  // The picker opens beside the panel, at two columns no further over it than a left-column row's popout; and typing in the
  // filter, or a redraw with text in it, leaves the filter's box where it was, tall window and short, on Main and in the panel.
  for (const v of [{ width: 1440, height: 900, pin: "550" }, { width: 1440, height: 900, pin: "300" }, { width: 1440, height: 600, pin: "550" },
    { width: 1280, height: 600, pin: "300" }]) {
    const wide = v.pin === "550";
    const { c, page, errors } = await boot(v, banded, v.pin);
    const bad = [];
    try {
      const at = sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }, sel);
      const still = async from => {
        const was = await at("#vpop [data-condq]"), box = await at("#vpop"), moved = [];
        for (const k of ["b", "l", "e"]) {
          await page.keyboard.type(k);
          const now = await at("#vpop [data-condq]");
          if (Math.abs(now.top - was.top) > 0.5) moved.push(`${k} ${Math.round(was.top)} to ${Math.round(now.top)}`);
        }
        await page.evaluate(() => renderMain());
        const now = await at("#vpop [data-condq]"), after = await at("#vpop");
        if (Math.abs(now.top - was.top) > 0.5) moved.push(`a redraw, ${Math.round(was.top)} to ${Math.round(now.top)}`);
        if (Math.abs(after.bottom - box.bottom) > 0.5) moved.push(`the popout's foot, ${Math.round(box.bottom)} to ${Math.round(after.bottom)}`);
        if (moved.length) bad.push(`${from}: the filter moved (${moved.join("; ")})`);
        await page.click("#vpop [data-popclose]");
      };
      await page.click('#main [data-vpop="condadd"]');
      await still("Main");
      await page.click("[data-encstart]");
      await page.waitForSelector("#vdrawer [data-encpanel]");
      await page.click('#vdrawer [data-vpop="san"]');
      const row = await at('#vdrawer [data-vpop="san"]'), left = await at("#vpop");
      if (Math.abs(left.right - (row.left - 10)) > 1) bad.push(`a left-column row's popout ends at ${Math.round(left.right)}, its row starts at ${Math.round(row.left)}`);
      await page.click("#vpop [data-popclose]");
      await page.click('#vdrawer [data-vpop="condadd"]');
      const btn = await at('#vdrawer [data-vpop="condadd"]'), picker = await at("#vpop"), panel = await at("#vdrawer");
      if (wide !== btn.left >= panel.left + 200) bad.push(`the panel is ${wide ? "one column" : "two columns"}`);
      if (picker.right > left.right + 0.5) bad.push(`the picker ends at ${Math.round(picker.right)}, past a left-column row's popout (${Math.round(left.right)})`);
      await still("the panel");
    } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: `${v.width}x${v.height}`, screen: `EN7: the picker beside ${wide ? "two columns" : "one column"}, and the filter held still`, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    await c.close();
  }
  for (const w of [{ name: "1280x600", width: 1280, height: 600 }, { name: "1440x900", width: 1440, height: 900 }, { name: "phone, touch", width: 390, height: 844, touch: true }]) {
    for (const [screen, sel, open] of [["Add a Condition", '#main [data-vpop="condadd"]', null], ["Pain & Conditions, its list open", '#main [data-vpop="pain"]', "#vpop [data-condpalette] > summary"],
      ["SAN", '#main [data-vpop="san"]', null]]) {
      const { c, page, errors } = await boot(w, banded);
      const bad = [];
      try {
        if (w.touch && sel.includes("condadd")) {
          const h = await page.evaluate(s => document.querySelector(s).offsetHeight, sel);
          if (h < 44) bad.push(`Add a Condition is ${h}px tall`);
        }
        await page.click(sel);
        await page.waitForSelector("#vpop:not([hidden])");
        if (open) { await page.click(open); await page.waitForTimeout(100); }
        const inside = () => page.evaluate(() => { const r = document.querySelector("#vpop").getBoundingClientRect();
          return r.top >= 7.5 && r.left >= 7.5 && r.bottom <= innerHeight - 7.5 && r.right <= innerWidth - 7.5 ? "" : `${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} in ${innerWidth}x${innerHeight}`; });
        const out = await inside();
        if (out) bad.push(`outside the window: ${out}`);
        // Cut off and under 320px: neither side of its button had room, so it should have taken the window over its card.
        const cut = await page.evaluate(() => { const p = document.querySelector("#vpop"), b = p.querySelector(".pop-body"), h = p.getBoundingClientRect().height;
          return b.scrollHeight > b.clientHeight + 1 && h < 319 ? Math.round(h) : 0; });
        if (cut) bad.push(`cut to ${cut}px`);
        const last = await page.evaluate(() => { const chips = document.querySelectorAll("#vpop [data-condquick], #vpop .pop-body button"), el = chips[chips.length - 1];
          el.scrollIntoView({ block: "nearest" });
          const r = el.getBoundingClientRect(), body = document.querySelector("#vpop .pop-body").getBoundingClientRect(), x = document.querySelector("#vpop [data-popclose]");
          const xr = x.getBoundingClientRect(), hit = document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2);
          return { seen: r.top >= body.top - 0.5 && r.bottom <= body.bottom + 0.5 && r.bottom <= innerHeight, close: hit === x }; });
        if (!last.seen) bad.push("the last button can't be scrolled to");
        if (!last.close) bad.push("the ✕ is covered or out of view after scrolling");
        const after = await inside();
        if (after) bad.push(`scrolled, outside the window: ${after}`);
      } catch (e) { bad.push(`could not reach it: ${e.message.split("\n")[0]}`); }
      if (errors.length) bad.push(errors.join("; "));
      rows.push({ width: w.name, screen: `EN7: ${screen}`, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
      await c.close();
    }
  }
}

// E7: Main's weapons table with a long-named gun that carries ammo ("Cheapshot", a Reload button in Cap.) and an attack of two digits is the
// case that pushed the page sideways in E6, and the SG-88 and the combat knife above weren't. A Tekko-Kagi gives the tag chips. The frame
// fixture's seed stays as it is, so this brings its own character, and the fixture asserts its own state in the page first.
const weaponChar = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("arcanist", 0);
  ch.identity.name = "Weapon Check";
  ch.skills.handguns = { rank: 8, ipe: 0 }; ch.skills["martial-arts"] = { rank: 4, ipe: 0 };
  ch.weapons = [{ id: "cheapshot", notes: "", mods: [], roundsSpent: 0 }, { id: "tekko-kagi", notes: "" }];
  const l = Engine.weaponLine(JSON.parse(JSON.stringify(ch)), 0);
  if (!l || !(l.attack >= 10)) throw new Error(`phone-check's weapon character has Cheapshot at ${l && l.attack}, two digits wanted`);
  return ch;
};
// Two floors, on Main at the phone widths and at 1024: the page doesn't scroll sideways with that table in it, and a weapon's tag is
// underlined as a term is (text-decoration, no border), which jsdom can't read.
// L4: the natural group prints on the Loadout page, where the blank rows were, so no character's printout gains a sheet. (The page
// holds about five weapon rows: a Draugur with two carried weapons spills to another sheet, as six carried weapons did before L4.) The
// budgets are the pages `main` printed for each (Letter landscape, the app's own print view through Chromium's PDF).
// PS1 B: printed as a player prints (the stylesheet's own page, background graphics off), in portrait and in landscape.
async function printFloors(browser, file, rows) {
  const { Engine } = loadEngine();
  const base = (arch, spec) => {
    const ch = lockedCharacter(arch, 0); ch.identity.name = "Print Check";
    if (spec) ch.archetypeChoices.specialization = [spec];
    if (arch === "vampire") ch.creation.powerLevel = "wcd";
    return ch;
  };
  const shifted = base("werewolf", "trueborn"); Engine.setToggle(shifted, "form", "Werewolf");
  const draugur = base("vampire", "draugur"); draugur.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" };
  draugur.weapons = [{ id: "combat-knife", notes: "" }];
  const withKnives = (ch, n) => { ch.weapons = Array.from({ length: n }, () => ({ id: "combat-knife", notes: "" })); return ch; };
  const shiftedTwo = base("werewolf", "trueborn"); Engine.setToggle(shiftedTwo, "form", "Werewolf"); withKnives(shiftedTwo, 2);
  const draugurTwo = base("vampire", "draugur"); draugurTwo.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" }; withKnives(draugurTwo, 2);
  // L5b: marks add text to the Features column of a weapon row. A Strigoi holding four powers with two knives, and a Draugur running
  // Blood of Valhalla with Blunt and two knives, printed on 5 without the marks. The Strigoi's three powers and two knives take a sixth (L5b, Decision 292), and
  // so does the Draugur: paper never shows a power running (Decision 416), so its rows carry the stopped mark, and `main` printed it on 6 with the power stopped (Ken, 2027-01-01).
  const strigoi = base("vampire", "strigoi"); strigoi.creation.powerLevel = "heroic"; withKnives(strigoi, 2);
  strigoi.archetypeChoices.basePowers = { "bone-spines": 1, "monstrous-maw": 1, "rending-claws": 1 };
  const runner = base("vampire", "draugur"); runner.archetypeChoices.optionPicks = { "ancient-weapon": "blunt" }; withKnives(runner, 2);
  runner.archetypeChoices.basePowers = { "blood-of-valhalla": 1 }; runner.trackers.running = [{ id: "blood-of-valhalla" }];
  // PS3: traits and notes have pages of their own, so a sheet is 6 (7 for the ones whose archetype page runs on). A budget for
  // each way up, [portrait, landscape].
  const cases = [["a bare Arcanist", base("arcanist"), [6, 6]], ["a Werewolf in form", shifted, [6, 6]],
    ["a True Warrior", base("professional", "true-warrior"), [6, 6]], ["a Draugur with Blunt and a knife", draugur, [6, 7]],
    ["a Werewolf in form with two knives", shiftedTwo, [6, 6]], ["a Draugur with Blunt and two knives", draugurTwo, [6, 7]],
    ["a mortal with four knives", withKnives(base("arcanist"), 4), [6, 6]],
    ["L5b: a Strigoi with three powers and two knives", strigoi, [7, 7]], ["L5b: a Draugur running Blood of Valhalla, Blunt and two knives", runner, [6, 7]]];
  for (const [name, ch, budgets] of cases) for (const [i, way] of PRINT_WAYS.entries()) {
    const budget = budgets[i];
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href);
    if (process.env.L5B_NO_MARKS) await page.evaluate(() => { delete window.SHADOWS_DATA.weaponRules.attackMods; });
    const pages = pdfPages(await printOf(page, ch, way)).length;
    rows.push({ width: "print", screen: `L4: ${name}, ${way}, prints on ${budget} sheets`, layout: pages <= budget ? `ok (${pages} sheets)` : `${pages} sheets, ${budget} at most`, ok: pages <= budget });
    await c.close();
  }
}
const PRINT_WAYS = ["portrait", "landscape"];
async function printOf(page, ch, way) {
  await page.evaluate(([j, w]) => { document.getElementById("printSheet").innerHTML = window.renderPrintView(JSON.parse(j), w); }, [JSON.stringify(ch), way]);
  await page.emulateMedia({ media: "print" });
  return page.pdf({ preferCSSPageSize: true, printBackground: false });
}
// Each sheet of a Chromium PDF: its size and where every run of text starts, in CSS pixels from the sheet's top left.
function pdfPages(pdf) {
  const text = pdf.toString("latin1"), objs = new Map();
  for (const m of text.matchAll(/(?:^|\n)(\d+) 0 obj\n([\s\S]*?)\nendobj/g)) objs.set(+m[1], m[2]);
  const stream = n => {
    const o = objs.get(n), at = o.indexOf("stream\n"), raw = Buffer.from(o.slice(at + 7, o.lastIndexOf("\nendstream")), "latin1");
    return (/FlateDecode/.test(o.slice(0, at)) ? inflateSync(raw) : raw).toString("latin1");
  };
  const times = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  return [...objs.values()].filter(o => /\/Type\s*\/Page\b(?!s)/.test(o)).map(o => {
    const [, , w, h] = o.match(/\/MediaBox\s*\[([^\]]*)\]/)[1].trim().split(/\s+/).map(Number);
    const contents = o.match(/\/Contents (\d+) 0 R/);
    const at = [], saved = [], nums = [];
    let ctm = [1, 0, 0, 1, 0, 0], tm = [1, 0, 0, 1, 0, 0];
    // A form XObject's own text isn't read: Chromium draws a page's words straight into its content.
    for (const [tok] of (contents ? stream(+contents[1]) : "").matchAll(/<<|>>|<[0-9A-Fa-f]*>|\((?:\\.|[^\\)])*\)|\[|\]|\/[^\s/\[\]<>()]+|[^\s/\[\]<>()]+/g)) {
      if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(tok)) { nums.push(+tok); continue; }
      if (tok === "q") saved.push(ctm);
      else if (tok === "Q") ctm = saved.pop() || ctm;
      else if (tok === "cm") ctm = times(nums.slice(-6), ctm);
      else if (tok === "BT") tm = [1, 0, 0, 1, 0, 0];
      else if (tok === "Tm") tm = nums.slice(-6);
      else if (tok === "Td" || tok === "TD") tm = times([1, 0, 0, 1, ...nums.slice(-2)], tm);
      else if (tok === "Tj" || tok === "TJ") { const p = times(tm, ctm); at.push({ x: p[4] / 0.75, y: (h - p[5]) / 0.75 }); }
      if (/^[A-Za-z'"*]+$/.test(tok)) nums.length = 0;
    }
    return { w: w / 0.75, h: h / 0.75, at };
  });
}
// PS1 B: the front page is one sheet, the same shape whoever's on it. Nothing may measure at print time, so it's held here: blank
// against the sample table's five and the characters that press hardest on a line, both ways up. Then a Loadout that runs on to
// a second sheet, where nothing may be against the paper's edge.
async function printFront(browser, file, rows) {
  const { Engine, D } = loadEngine();
  const sample = JSON.parse(readFileSync(new URL("../samples/dead-air.shadows-table.json", import.meta.url), "utf8")).copies.map(c => Engine.migrate(c.character));
  const plain = () => { const ch = lockedCharacter("arcanist", 0); ch.identity.name = "Print Check"; return ch; };
  const knives = plain(); knives.weapons = Array.from({ length: 7 }, () => ({ id: "combat-knife", notes: "" }));
  const long = plain(); long.identity.name = "Maximiliana Featherstonehaugh ".repeat(3).slice(0, 80);
  // The heaviest set the catalog makes: the longest-featured body piece, helmet and gloves, and four linings.
  const words = a => [a.name, ...(a.preInstalledFeatures || []), a.feature || ""].join(", ").length;
  const heaviest = slot => D.armor.filter(a => a.slot === slot).sort((a, b) => words(b) - words(a))[0].id;
  const armored = plain();
  armored.armor = [{ id: "darksun-nightshade-armor", worn: true, upgrades: ["Ablative Plating", "Resistance — Thermal", "Resistance — Electric", "Resistance — Freezing"] },
    { id: heaviest("head"), worn: true, upgrades: [] }, { id: heaviest("hand"), worn: true, upgrades: [] }];
  const twoLines = plain(); twoLines.identity.name = "Alexandria 'Sparrow' Montgomery-Blackthorne II";
  const hurts = plain(); hurts.disadvantages.push({ id: "terminal-disease", rank: 1, notes: "" }, { id: "pain-sensitive", rank: 1, notes: "" });
  hurts.trackers.aberrations = [{ id: "phantom-pain", permanence: "permanent" }];
  // Longer than either has room for: what's cut has to say so.
  const endless = plain(); endless.identity.name = "Maximiliana Featherstonehaugh ".repeat(6).trim();
  endless.armor = [{ custom: true, slot: "body", worn: true, upgrades: [], name: "Grandfather's Patched and Repatched Riot Armor With Plates ".repeat(4).trim() }];
  const written = plain(); written.identity.archetype = "custom";
  written.archetypeChoices.writeIn = { name: "Reluctant Keeper of the Drowned Lighthouse at Gullwater Reach", description: null, classification: "mortal", classificationText: "", mechanics: [], pools: [], traits: [], vulnerabilities: [] };
  const vampire = lockedCharacter("vampire", 0); vampire.identity.name = "Print Check"; vampire.archetypeChoices.specialization = ["strigoi"];
  const tall = plain(); tall.stats.BOD.base = 10;
  const hurtsLong = plain(); hurtsLong.stats.BOD.base = 10; hurtsLong.disadvantages.push({ id: "terminal-disease", rank: 1, notes: "" }, { id: "pain-sensitive", rank: 1, notes: "" });
  hurtsLong.trackers.aberrations = [{ id: "phantom-pain", permanence: "permanent" }];
  const cases = [["a Vampire", Engine.migrate(vampire)], ["ten Health Levels", Engine.migrate(tall)], ["lasting Pain with the longest note", Engine.migrate(hurtsLong)],
    ["blank", null], ["a long written-in archetype", Engine.migrate(written)], ...sample.map(ch => [ch.identity.name, ch]), ["seven carried weapons", knives], ["an 80-letter name", long],
    ["a two-line name", twoLines], ["the heaviest armor", armored], ["a name and an armor with no end", Engine.migrate(endless)], ["three kinds of lasting Pain", hurts]];
  for (const way of PRINT_WAYS) {
    const size = way === "portrait" ? { width: 816, height: 1056 } : { width: 1056, height: 816 };
    const c = await browser.newContext({ viewport: size });
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href);
    await page.emulateMedia({ media: "print" });
    let blank = null;
    for (const [name, ch] of [...cases].sort((a, b) => (b[0] === "blank") - (a[0] === "blank"))) {
      const got = await page.evaluate(([j, w]) => {
        const el = document.getElementById("printSheet"); el.innerHTML = window.renderPrintView(JSON.parse(j), w);
        const front = el.querySelector(".p-page.p-front"), at = front.getBoundingClientRect();
        const over = [...front.querySelectorAll(".p-card")].filter(card => {
          const b = card.getBoundingClientRect(), inside = [...card.querySelectorAll("*")].filter(n => n.getClientRects().length);
          return b.bottom > at.bottom + .5 || b.right > at.right + .5 || card.scrollHeight > card.clientHeight + 1
            || inside.some(n => n.getBoundingClientRect().bottom > b.bottom - 6);   // into the outline's band
        }).map(card => card.querySelector(".p-section").textContent);
        // Whose page it is stays clear of the 24px a printer can't reach, on the two pages that give it a corner. The art's
        // patch has a 4px border of its own, so the bars and versions are measured, not the block.
        for (const p of el.querySelectorAll(".p-page.p-front, .p-page.p-skills")) {
          const box = p.getBoundingClientRect(), first = p.querySelector(".p-card").getBoundingClientRect();
          for (const n of p.querySelectorAll(".p-who, .p-blankname, .p-intake, .p-buildtag")) {
            const b = n.getBoundingClientRect(), port = p.classList.contains("p-port");
            if (b.bottom > box.bottom - 23.5 || b.left < box.left + 23.5 || (port && p.classList.contains("p-front") && b.bottom > first.top + .5))
              over.push(`${p.classList[1]} ${n.className}`);
          }
          // "Pain N" and the corner box beside it don't touch.
          for (const h of p.querySelectorAll(".p-hl")) {
            const words = h.querySelector(".p-pain"), corner = h.querySelector("i").getBoundingClientRect();
            if (!words.textContent) continue;
            const range = document.createRange(); range.selectNodeContents(words);
            const t = range.getBoundingClientRect();
            if (t.right > corner.left && t.left < corner.right && t.top < corner.bottom && t.bottom > corner.top) over.push(`${words.textContent} on its corner box`);
          }
        }
        // Text that's cut ends in "…": its line limit is there, and no lower edge cuts it first.
        for (const n of el.querySelectorAll(".p-front .p-who, .p-skills .p-who, .p-dffields .p-line")) {
          const s = getComputedStyle(n), limit = parseInt(s.webkitLineClamp, 10);
          if (n.scrollHeight > n.clientHeight + 1 && !(limit * parseFloat(s.lineHeight) <= n.clientHeight + 1)) over.push(`${n.className} cut with no "…"`);
        }
        // Health Levels are the character's own count, so their boxes are left out; the block that holds them isn't.
        const shape = [...front.querySelectorAll(".p-card, tr, .p-field, .p-hx, .p-hb > div, .p-hkey, .p-skillcell, .p-wi > *, .p-tk")].map(n => {
          const b = n.getBoundingClientRect();
          return `${n.className || n.tagName} ${Math.round(b.top - at.top)}+${Math.round(b.height)}`;
        });
        return { height: Math.round(at.height), over, shape };
      }, [JSON.stringify(ch), way]);
      if (name === "blank") blank = got;
      const moved = got.shape.filter((x, i) => x !== blank.shape[i]);
      const bad = [got.height > size.height ? `${got.height}px tall` : "", got.over.length ? `past the bottom: ${got.over.join(", ")}` : "",
        got.shape.length !== blank.shape.length ? `${got.shape.length} rows, blank has ${blank.shape.length}` : moved.length ? `${moved.length} rows moved: ${moved.slice(0, 3).join("; ")}` : ""].filter(Boolean).join(". ");
      rows.push({ width: "print", screen: `PS1: front page, ${name}, ${way}`, layout: bad || "ok", ok: !bad });
    }
    // The blank sheet FILE carries none of the app's stylesheet, so it's held to the app's own blank, element by element.
    const boxes = () => [...document.querySelectorAll("#printSheet .p-page.p-front *")].filter(n => n.getClientRects().length && !n.closest(".p-head")).map(n => {
      const b = n.getBoundingClientRect(), p = n.closest(".p-page").getBoundingClientRect();
      return `${n.getAttribute("class") || n.tagName} ${Math.round(b.left - p.left)},${Math.round(b.top - p.top)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    });
    if (way === "portrait") {
      await page.evaluate(() => { document.getElementById("printSheet").innerHTML = window.renderPrintView(null, "portrait"); });
      const app = await page.evaluate(boxes);
      const other = await c.newPage(), blankFile = join(dirname(file), "blank.html");
      writeFileSync(blankFile, buildBlankSheetHtml());
      await other.goto(pathToFileURL(blankFile).href);
      await other.emulateMedia({ media: "print" });
      const got = await other.evaluate(boxes), off = got.filter((x, i) => x !== app[i]);
      rows.push({ width: "print", screen: "PS1: the blank sheet file's front is the app's blank", ok: got.length === app.length && !off.length,
        layout: got.length !== app.length ? `${got.length} elements, the app has ${app.length}` : off.length ? `${off.length} differ: ${off.slice(0, 3).join("; ")}` : "ok" });
      await other.close();
    }
    const full = plain();
    full.weapons = Array.from({ length: 60 }, () => ({ id: "combat-knife", notes: "" }));
    // Loadout's pages alone, without the heading strip (its wordmark's shadow sits nearer the edge): the first sheet, then what
    // it runs on to.
    await page.evaluate(([j, w]) => {
      const el = document.getElementById("printSheet"); el.innerHTML = window.renderPrintView(JSON.parse(j), w);
      for (const p of [...el.querySelectorAll(".p-page")]) if (!p.classList.contains("p-loadout")) p.remove();
      for (const h of el.querySelectorAll(".p-head")) h.remove();
    }, [JSON.stringify(full), way]);
    await page.emulateMedia({ media: "print" });
    const sheets = pdfPages(await page.pdf({ preferCSSPageSize: true, printBackground: false }));
    const runOn = sheets.slice(1);
    const tight = runOn.flatMap((p, i) => p.at.filter(t => t.x < 24 || t.y < 24 || t.x > p.w - 24 || t.y > p.h - 24).map(t => `sheet ${i + 2} at ${Math.round(t.x)},${Math.round(t.y)}`));
    const ranOn = runOn.length > 0 && runOn.every(p => p.at.length);
    rows.push({ width: "print", screen: `PS1: a Loadout that runs on keeps off the edge, ${way}`, ok: ranOn && !tight.length,
      layout: !ranOn ? `${sheets.length} sheets, ${sheets.filter(p => p.at.length).length} with text read` : tight.length ? `${tight.length} within 24px: ${tight.slice(0, 4).join("; ")}` : "ok" });
    await c.close();
  }
}
// PS3 (Decision 419): the pages the word-counting fills, both ways up. No page is taller than its paper, no card's words pass its
// edge, no two cards overlap, each page is one sheet, and nothing shows through the Notes boxes. Then the blank sheet file's pages
// against the app's blank. The archetype's page isn't counted here (PS2's).
const PS3_PAGES = ".p-skills, .p-loadout, .p-traits, .p-traitsmore, .p-notespage";
function printPageCases() {
  const { Engine, D } = loadEngine();
  const plain = (arch, f) => { const ch = lockedCharacter(arch, 0); ch.identity.name = "Print Check"; ch.stats.BOD.base = 8; f(ch); return Engine.migrate(ch); };
  const trait = t => ({ id: t.id, rank: t.maxRank || 1, notes: "", selections: {} });
  const long = (list, kind) => [...list].sort((a, b) => Engine.effectTagsFor(kind, b.id, { rank: 1 }).map(x => x.text).join().length - Engine.effectTagsFor(kind, a.id, { rank: 1 }).map(x => x.text).join().length);
  const byText = list => [...list].sort((a, b) => [b.benefit, ...(b.details || [])].join().length - [a.benefit, ...(a.details || [])].join().length);
  const majors = a => (((D.archetypes.find(x => x.id === a) || {}).growth || {}).majorMilestones || []);
  const taken = (c, list) => { c.progression.milestonePoints = 50; c.progression.milestones = { minor: ["skilled", "honed", "talented", "steadied", "redeemed"].map(id => ({ id })), major: byText(list).slice(0, 5).map(m => ({ id: m.id })) }; };
  const lorem = "We met Halloran at the ferry terminal, and he had the ledger in a wet paper bag. He wants it gone before the Saturday crew counts the crates. ";
  const worst = plain("professional", c => {
    c.identity.name = "Maximiliana Featherstonehaugh-Cholmondeley of the Lower Canal Street Irregulars";
    c.skills["martial-arts"] = { rank: 4, ipe: 0 };
    c.weapons = [...D.weapons].sort((a, b) => JSON.stringify([b.tags, b.features]).length - JSON.stringify([a.tags, a.features]).length).slice(0, 5).map(w => ({ id: w.id, notes: "Serial numbers filed; in Ray's van" }));
    const ups = D.armorUpgradeGlossary.filter(x => !x.retired).map(x => x.id).sort((a, b) => b.length - a.length);
    c.armor = [{ id: "darksun-nightshade-armor", worn: true, upgrades: ups.slice(0, 4) }, { id: "sentinel-vanguard-helmet", worn: true, upgrades: [] }, { id: "infernoshield-gloves", worn: true, upgrades: [] }, { id: "darksun-nightshade-armor", worn: false, upgrades: ups.slice(4, 8) }];
    c.gear = D.equipment.slice(0, 8).map(g => ({ id: g.id, qty: 2, notes: "" }));
    c.advantages = long(D.advantages, "advantage").slice(0, 6).map(trait); c.disadvantages = long(D.disadvantages, "disadvantage").slice(0, 5).map(trait);
    taken(c, D.milestones.majorGeneral);
  });
  const style = D.skills.find(s => s.id === "martial-arts").styles;
  for (const id of style.slice(0, 4).map(x => x.id)) Engine.addPickInPlay(worst, "skill", "martial-arts", "style", id);
  const sample = JSON.parse(readFileSync(new URL("../samples/dead-air.shadows-table.json", import.meta.url), "utf8")).copies.map(c => Engine.migrate(c.character));
  return [["blank", null], ...sample.map(c => [c.identity.name, c]), ["the worst start", worst],
    ["a Werewolf's Majors", plain("werewolf", c => { c.archetypeChoices.specialization = ["forge-fang"]; taken(c, majors("werewolf")); })],
    ["lists that run on", plain("arcanist", c => { c.weapons = D.weapons.slice(0, 16).map(w => ({ id: w.id, notes: "" })); c.gear = D.equipment.slice(0, 30).map(g => ({ id: g.id, qty: 1, notes: "" }));
      c.armor = D.armor.filter(a => a.slot === "body").slice(0, 7).map((a, i) => ({ id: a.id, worn: !i, upgrades: [] })); c.advantages = D.advantages.slice(0, 22).map(trait); c.disadvantages = D.disadvantages.slice(0, 16).map(trait);
      c.notes = Array.from({ length: 14 }, (_, i) => `Session ${i + 1}. ` + lorem.repeat(3)).join("\n"); })],
    ["everything there is", plain("arcanist", c => { c.weapons = D.weapons.map(w => ({ id: w.id, notes: "" })); c.gear = D.equipment.map(g => ({ id: g.id, qty: 1, notes: "" }));
      c.armor = D.armor.map(a => ({ id: a.id, upgrades: [] })); c.advantages = D.advantages.map(trait); c.disadvantages = D.disadvantages.map(trait); c.notes = lorem.repeat(150);
      c.progression.milestonePoints = 72; c.progression.milestones = { minor: Array.from({ length: 9 }, () => ({ id: "skilled" })), major: [] }; })],
    // Capitals and figures leave the word-counting the least room, so a column that drifts narrower shows here.
    ["notes in capitals", plain("arcanist", c => { const noted = t => ({ ...trait(t), notes: "THE DOCK CREW HOLDS 4000 OF OURS UNTIL FRIDAY NOON. ".repeat(4) });
      c.advantages = D.advantages.slice(0, 12).map(noted); c.disadvantages = D.disadvantages.slice(0, 12).map(noted); })],
    ["the widest Loadout", plain("arcanist", c => {
      c.weapons = Array.from({ length: 6 }, () => ({ custom: true, name: "MMMM WWWW MMMM", type: "WWWWWWWWWW", damage: "WWWWWWWW", range: "WWWWWWWW", rof: "WWWW", capacity: "WWWWWWWW", features: "MW".repeat(40), notes: "W".repeat(200) }));
      c.armor = Array.from({ length: 4 }, () => ({ custom: true, slot: "body", worn: true, name: "MMMM WWWW MMMM WWWW", prot: "WWWWWWWW", upgrades: [], notes: "WM".repeat(80) + " \u65E5\u672C\u8A9E".repeat(30) }));
      c.gear = Array.from({ length: 12 }, () => ({ custom: true, name: "MMMM WWWW MMMM WWWW", type: "WWWWWWWWWWWWWWWWWWWWWWWWW", notes: "MW".repeat(60) + " \uD83D\uDE00".repeat(30) })); })],
    // Every page full of real rows whose names set their height, so a column that drifts narrower, or a name left out of the count, runs over.
    ["long names", plain("arcanist", c => { const long = "THE DOCK CREW'S SAWED OFF FROM LAST FRIDAY NOON ";
      c.weapons = Array.from({ length: 24 }, () => ({ custom: true, name: long.repeat(2), notes: "" }));
      c.armor = Array.from({ length: 12 }, () => ({ custom: true, slot: "body", worn: false, name: long.repeat(3), upgrades: [], notes: "" }));
      c.gear = Array.from({ length: 40 }, () => ({ custom: true, name: long.repeat(2), type: "", notes: "" })); })],
    ["the widest letters", plain("arcanist", c => { c.advantages = [{ id: "nine-lives", rank: 1, notes: "WM".repeat(1000) }]; c.notes = "W".repeat(3000);
      c.noteCards = [{ title: "MMMM WWWW ".repeat(20), category: "WWWW", tags: ["WWWW"], text: "\u65E5\u672C\u8A9E".repeat(300) + " \uD83D\uDE00".repeat(200) }];
      c.progression.milestonePoints = 20; c.progression.milestones = { minor: [], major: [{ id: "mm-abcdefgh", custom: true, name: "W".repeat(100), benefit: "Very long words go here. ".repeat(80) }] }; })]];
}
async function printPages(browser, file, rows) {
  const cases = printPageCases();
  for (const way of PRINT_WAYS) {
    const size = way === "portrait" ? { width: 816, height: 1056 } : { width: 1056, height: 816 };
    const c = await browser.newContext({ viewport: { width: size.width, height: size.height } });
    const page = await c.newPage();
    await page.goto(pathToFileURL(file).href);
    await page.emulateMedia({ media: "print" });
    for (const [name, ch] of cases) {
      const got = await page.evaluate(async ([j, w, sel, height]) => {
        const el = document.getElementById("printSheet"); el.innerHTML = window.renderPrintView(JSON.parse(j), w);
        for (const p of [...el.querySelectorAll(".p-page")]) if (!p.matches(sel)) p.remove();
        await document.fonts.ready;
        const bad = [];
        for (const p of el.querySelectorAll(".p-page")) {
          const at = p.getBoundingClientRect(), tag = p.querySelector(".p-pagename").textContent;
          if (at.height > height + .5) bad.push(`${tag} is ${Math.round(at.height)}px tall`);
          const cards = [...p.querySelectorAll(".p-card")], boxes = cards.map(k => k.getBoundingClientRect());
          boxes.forEach((a, i) => {
            const card = cards[i], title = card.querySelector(".p-section").textContent;
            if (a.bottom > at.bottom + .5 || a.right > at.right + .5) bad.push(`${tag}: ${title} passes the page`);
            if (card.scrollHeight > card.clientHeight + 1) bad.push(`${tag}: ${title} is over by ${card.scrollHeight - card.clientHeight}px`);
            const past = [...card.querySelectorAll("*")].filter(n => n.getClientRects().length && !n.closest(".p-nrules")).find(n => {
              const b = n.getBoundingClientRect(); return b.bottom > a.bottom + .5 || b.right > a.right + .5 || (/^(TD|P)$/.test(n.tagName) && n.scrollWidth > n.clientWidth + 1); });
            if (past) bad.push(`${tag}: ${title}: "${past.textContent.slice(0, 30)}" passes its edge`);
            boxes.forEach((z, k) => { if (k > i && a.left < z.right - 1 && z.left < a.right - 1 && a.top < z.bottom - 1 && z.top < a.bottom - 1) bad.push(`${tag}: ${title} overlaps ${cards[k].querySelector(".p-section").textContent}`); });
          });
        }
        return { pages: el.querySelectorAll(".p-page").length, bad };
      }, [JSON.stringify(ch), way, PS3_PAGES, size.height]);
      const sheets = pdfPages(await page.pdf({ preferCSSPageSize: true, printBackground: false })).length;
      if (sheets !== got.pages) got.bad.push(`${sheets} sheets for ${got.pages} pages`);
      rows.push({ width: "print", screen: `PS3: the new pages, ${name}, ${way}`, ok: !got.bad.length, layout: got.bad.length ? got.bad.slice(0, 4).join("; ") : `ok (${got.pages} pages)` });
    }
    // Nothing shows through the Notes boxes: the inside of each, with the art behind the page and with it gone, is the same picture.
    const notes = cases.find(x => x[0] === "lists that run on")[1];
    await page.evaluate(([j, w]) => {
      const el = document.getElementById("printSheet"); el.innerHTML = window.renderPrintView(JSON.parse(j), w);
      for (const p of [...el.querySelectorAll(".p-page")]) if (!p.classList.contains("p-notespage")) p.remove();
    }, [JSON.stringify(notes), way]);
    const count = await page.locator("#printSheet .p-notespage .p-card").count();
    const shoot = async () => {
      const out = [];
      for (let i = 0; i < count; i++) {
        const box = await page.evaluate(i => { const k = document.querySelectorAll("#printSheet .p-notespage .p-card")[i]; k.scrollIntoView(); const b = k.getBoundingClientRect();
          return { x: b.left + 18, y: b.top + 12, width: b.width - 36, height: Math.min(b.height - 24, window.innerHeight - b.top - 12) }; }, i);
        out.push(await page.screenshot({ clip: box }));
      }
      return out;
    };
    const behind = await shoot();
    await page.addStyleTag({ content: "#printSheet .p-page::before{ content:none !important }" });
    const bare = await shoot();
    const through = behind.map((b, i) => b.equals(bare[i]) ? "" : `box ${i + 1}`).filter(Boolean);
    const notesPages = await page.locator("#printSheet .p-notespage").count();
    rows.push({ width: "print", screen: `PS3: nothing shows through the Notes boxes, ${way}`, ok: notesPages > 1 && count > 2 && !through.length,
      layout: notesPages < 2 ? "only one Notes page" : through.length ? `the art shows through ${through.join(", ")}` : `ok (${count} boxes, ${notesPages} pages)` });
    await c.close();
  }
  // The blank sheet file carries none of the app's stylesheet, so these pages are held to the app's own blank, element by element.
  const boxes = sel => [...document.querySelectorAll("#printSheet .p-page")].filter(p => p.matches(sel)).flatMap(p => [...p.querySelectorAll("*")].filter(n => n.getClientRects().length && !n.closest(".p-head")).map(n => {
    const b = n.getBoundingClientRect(), at = p.getBoundingClientRect();
    return `${p.classList[1]} ${n.getAttribute("class") || n.tagName} ${Math.round(b.left - at.left)},${Math.round(b.top - at.top)} ${Math.round(b.width)}x${Math.round(b.height)}`;
  }));
  const c = await browser.newContext({ viewport: { width: 816, height: 1056 } });
  const page = await c.newPage(); await page.goto(pathToFileURL(file).href); await page.emulateMedia({ media: "print" });
  await page.evaluate(() => { document.getElementById("printSheet").innerHTML = window.renderPrintView(null, "portrait"); return document.fonts.ready; });
  const app = await page.evaluate(boxes, PS3_PAGES);
  const other = await c.newPage(), blankFile = join(dirname(file), "blank-pages.html");
  writeFileSync(blankFile, buildBlankSheetHtml());
  await other.goto(pathToFileURL(blankFile).href); await other.emulateMedia({ media: "print" });
  await other.evaluate(() => document.fonts.ready);
  const got = await other.evaluate(boxes, PS3_PAGES), off = got.filter((x, i) => x !== app[i]);
  rows.push({ width: "print", screen: "PS3: the blank sheet file's new pages are the app's blank", ok: got.length === app.length && !off.length,
    layout: got.length !== app.length ? `${got.length} elements, the app has ${app.length}` : off.length ? `${off.length} differ: ${off.slice(0, 3).join("; ")}` : "ok" });
  await c.close();
}
// Z1 (Decision 320): the TAG's Scan button. jsdom has no layout, so this is where "a flip moves nothing" is held: the label's,
// the number's, the button's and the heading's boxes are the same before and after a press, the bars are inside the page's
// width, and (dark theme) the flipped bars are black on a white patch. Reported: the bars' rendered width and the scale they
// settled at (334px is 2px a unit; a narrower line shrinks them).
const SCAN_WIDTHS = [320, 375, 390, 768, 1280];
async function tagScanFloors(browser, file, rows, sizes = SCAN_WIDTHS) {
  const { Engine, D } = loadEngine();
  const steps = D.creationFlow.steps.length;
  const draft = JSON.parse(JSON.stringify((() => { const ch = Engine.newCharacter(); ch.identity.name = "Phone Check"; ch.identity.archetype = "arcanist";
    ch.creation.powerLevel = D.powerLevels[0].id; ch.creation.rolls = { statPoints: 40, skillPoints: 30, credits: 1000 };
    for (const id of Object.keys(ch.stats)) ch.stats[id].base = 8; ch.meta.id = "TAG-AAAA-BBBB-CCCC"; return ch; })()));
  const sheetSeed = JSON.stringify({ ch: lockedCharacter("arcanist", 0), section: "main" });
  const draftSeed = JSON.stringify({ ch: draft, step: steps, maxReached: steps });
  const measure = () => {
    const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(n => Math.round(n * 100) / 100).join(","); };
    const i = document.querySelector("#main .intake"), bars = i.querySelector(".intake-bars"), de = document.documentElement;
    return { boxes: [i, i.querySelector(".intake-label"), bars, i.querySelector(".intake-flip"), i.querySelector(".intake-no"), document.querySelector("#main h1, #main h2")].map(r).join(" | "),
      barsW: Math.round((bars.clientWidth - 16) * 10) / 10, over: de.scrollWidth - de.clientWidth, inView: bars.getBoundingClientRect().right <= de.clientWidth + 0.5, fits: [...i.children].every(k => k.getBoundingClientRect().right <= de.clientWidth + 0.5) };
  };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const rgb = t => (String(t).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  for (const w of sizes) {
    for (const name of ["Main", "Review"]) {
      const c = await browser.newContext({ viewport: { width: w, height: 900 } });
      await c.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [name === "Main" ? "shadows.active.v1" : "shadows.draft.v1", name === "Main" ? sheetSeed : draftSeed]);
      const page = await c.newPage();
      const errors = []; page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      if (name === "Main") await page.click("[data-open]");
      else await page.evaluate(() => { [...document.querySelectorAll("#main button")].find(b => /Resume draft/.test(b.textContent)).click(); });
      await page.waitForSelector("#main .intake .intake-flip");
      await page.mouse.move(0, 0);
      const bad = [];
      const before = await page.evaluate(measure);
      // Hover shows the button, moving off hides it, focus shows it. The opacity is read once its transition has finished: a
      // fixed wait reads it part-way through on a slow machine.
      const op = () => page.evaluate(() => getComputedStyle(document.querySelector("#main .intake-flip")).opacity);
      const settle = () => page.evaluate(async () => {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.all(document.querySelector("#main .intake-flip").getAnimations().map(a => a.finished.catch(() => {})));
      });
      await settle();
      if (await op() !== "0") bad.push("the button shows with no pointer over the TAG");
      await page.hover("#main .intake-bars"); await settle();
      if (await op() !== "1") bad.push("hovering the TAG doesn't show the button");
      await page.mouse.move(0, 0); await settle();
      await page.evaluate(() => { document.querySelector("#main .intake-flip").focus(); });
      await settle();
      if (await op() !== "1") bad.push("focus in the TAG doesn't show the button");
      await page.evaluate(() => { document.querySelector("#main .intake-flip").blur(); });
      // Press.
      await page.click("#main .intake-flip"); await page.waitForTimeout(400); await page.mouse.move(0, 0); await settle();
      const after = await page.evaluate(measure);
      const st = await page.evaluate(() => { const i = document.querySelector("#main .intake"), b = getComputedStyle(i.querySelector(".intake-bars")); return { scan: i.classList.contains("scan"), color: b.color, bg: b.backgroundColor, pressed: i.querySelector(".intake-flip").getAttribute("aria-pressed"), focus: document.activeElement === i.querySelector(".intake-flip"), op: getComputedStyle(i.querySelector(".intake-flip")).opacity }; });
      if (before.boxes !== after.boxes) bad.push("a flip moved a box: " + before.boxes + "  =>  " + after.boxes);
      if (!st.scan || st.pressed !== "true") bad.push("the press didn't flip");
      if (st.color !== "rgb(0, 0, 0)" || st.bg !== "rgb(255, 255, 255)") bad.push("flipped bars are " + st.color + " on " + st.bg);
      if (!st.focus) bad.push("focus left the button");
      if (st.op !== "1") bad.push("a flipped TAG hides its button");
      // The Review step's rail overflows by itself at 320 (the step list, not the TAG), so what's held is that the TAG adds none.
      if (after.over > before.over) bad.push("a flip pushed the page " + (after.over - before.over) + "px sideways");
      if (!after.fits) bad.push("the TAG's line runs past the screen");
      if (!after.inView) bad.push("the bars run past the screen");
      let note = "";
      if (name === "Main" && w >= 768) {
        // Both themes while flipped, and reduced motion.
        await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
        const lt = await page.evaluate(() => { const i = document.querySelector("#main .intake"), b = getComputedStyle(i.querySelector(".intake-bars")), pg = getComputedStyle(document.body);
          return { bg: b.backgroundColor, color: b.color, op: b.opacity, flip: getComputedStyle(i.querySelector(".intake-flip")).display, page: pg.backgroundColor }; });
        if (lt.flip !== "none") bad.push("the light theme shows a button");
        if (lt.bg !== "rgba(0, 0, 0, 0)") bad.push("a flip left a patch in the light theme: " + lt.bg);
        const fg = rgb(lt.color), pgc = rgb(lt.page), a = +lt.op, mixed = fg.map((v, k) => v * a + pgc[k] * (1 - a));
        const lr = ratio(mixed, pgc);
        if (lr < 3) bad.push("the light theme's bars read " + lr.toFixed(2) + ":1");
        note = `; light bars ${lr.toFixed(1)}:1, flipped 21:1`;
        await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
        if (!(await page.evaluate(() => document.querySelector("#main .intake").classList.contains("scan")))) bad.push("the flip was lost across a theme change");
        await page.click("#main .intake-flip"); await page.waitForTimeout(300);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.click("#main .intake-flip");
        const calm = await page.evaluate(() => { const i = document.querySelector("#main .intake"); return { cls: i.className, anim: getComputedStyle(i.querySelector(".intake-bars")).animationName }; });
        if (!/(^| )scan( |$)/.test(calm.cls) || /flipping/.test(calm.cls) || calm.anim !== "none") bad.push("reduced motion still animates the flip: " + JSON.stringify(calm));
      }
      rows.push({ width: w, screen: `Z1: ${name} Scan button, bars ${after.barsW}px (${Math.round(after.barsW / 334 * 100)}% of 334)${note}`, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length && !errors.length });
      if (errors.length) rows.push({ width: w, screen: "(page errors)", layout: errors.join("; "), ok: false });
      await c.close();
    }
  }
}
async function weaponFloors(browser, file, rows) {
  const ch = weaponChar();
  // 375 is a width the table broke at on its own: the track grew to 360px, past the 343 a 375 screen leaves, where 390 leaves 358 and hides 2px of it in the gutter.
  for (const w of [{ name: "phone, narrow", width: 375, height: 812 }, ...WIDTHS]) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(s => { try { localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    const m = await page.evaluate(() => {
      const de = document.documentElement, main = document.querySelector("#main");
      const t = [...main.querySelectorAll("table.ref")].find(x => /Cheapshot/.test(x.textContent) && /Weapon/.test(x.textContent));
      const row = t && [...t.querySelectorAll("tbody tr")].find(r => /Cheapshot/.test(r.textContent));
      const name = row && row.cells[0].textContent.trim();
      const tags = [...main.querySelectorAll(".tags .tag:not(.plain)")].map(e => { const s = getComputedStyle(e); return { text: e.textContent.trim(), line: s.textDecorationLine, border: s.borderBottomWidth, offset: s.textUnderlineOffset }; });
      return { page: de.scrollWidth - de.clientWidth, main: main.scrollWidth - main.clientWidth, name: name || null, reload: !!(row && row.querySelector("[data-reload]")),
        table: t ? Math.round(t.getBoundingClientRect().width) : 0, col: t ? Math.round(t.parentElement.clientWidth) : 0, tags,
        // How far the table runs past the right edge of the page's own column (the gutter hides this from scrollWidth at 390).
        past: t ? Math.round((t.getBoundingClientRect().right - (main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight))) * 10) / 10 : 0 };
    });
    const bad = [], badTag = [];
    if (!m.name || !/^"?Cheapshot"?/.test(m.name) || !m.reload) bad.push(`the fixture isn't a Cheapshot with a Reload button (name ${JSON.stringify(m.name)}, reload ${m.reload})`);
    else if (w.width < 640 && (m.page > 0 || m.main > 0 || m.past > 0.5)) bad.push(`the weapons table runs ${Math.max(m.past, m.page, m.main)}px past Main's column (${m.table}px in ${m.col}px)`);
    if (m.tags.length < 2) badTag.push(`the fixture draws ${m.tags.length} weapon tags that open a tip, 2 wanted`);
    for (const t of m.tags) if (!/underline/.test(t.line) || t.border !== "0px") badTag.push(`"${t.text}" has decoration ${t.line} and a ${t.border} border`);
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "E7: Main's weapons table with a Cheapshot", layout: bad.length ? bad.join("; ") : `ok (table ${m.table}px in ${m.col}px, page overflow ${m.page}px)`, ok: !bad.length });
    rows.push({ width: w.name, screen: "E7: a weapon's tag is underlined as a term is", layout: badTag.length ? badTag.join("; ") : `ok (${m.tags.length} tags, offset ${m.tags[0].offset})`, ok: !badTag.length });
    await c.close();
  }
}
// SM6 part A: what a phone and a tablet need from Loadout's weapons (PT43), the header's strip with seven pills (W214) and the
// warning's Dismiss button. jsdom has no layout. Every state a weapon row can be in, then a written-in one that is still open.
const sm6States = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("arcanist");
  ch.skills.handguns = { rank: 8, ipe: 0 };
  const add = id => { if (!Engine.addLoadout(ch, "weapons", id).ok) throw new Error(`phone-check's weapon states: ${id}`); return ch.weapons.length - 1; };
  const gun = add("ap7-sentry");
  if (!Engine.addWeaponMod(ch, gun, Engine.weaponModOptions(ch, gun).options.find(o => o.ok).id).ok) throw new Error("phone-check's weapon states: no mod");
  const empty = add("ads-lp9-viper");
  ch.weapons[empty].roundsSpent = 16;
  add("combat-knife");
  const held = add("fg1-thunderclap");
  ch.weapons[held].qty = 12;
  const none = add("eg3-blackout");
  ch.weapons[none].qty = 0;
  ch.weapons.push({ id: "gone-weapon-from-another-edition-of-the-rules-entirely-x", notes: "old" });
  const custom = fields => { Engine.addCustomLoadout(ch, "weapons"); Object.assign(ch.weapons[ch.weapons.length - 1], fields); };
  custom({ name: "Grandmother's Homemade Coffee-Can Nail Launcher, Mark IV", category: "handguns", capacity: "belt fed, as many as you dare to carry at once", ammo: "nails, assorted and very rusty indeed", features: "Loud, sparks, illegal", notes: "a note" });
  custom({ name: "Sharpened Rebar", category: "melee", features: "Heavy" });
  add("carbon-fiber-bo-staff");   // "Reach" beside a plain "2H": two tags narrower than a finger
  return JSON.parse(JSON.stringify(ch));
};
const sm6Open = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("arcanist");
  Engine.addCustomLoadout(ch, "weapons");
  Object.assign(ch.weapons[0], { category: "handguns", capacity: "12", ammo: "9mm", features: "Smart" });
  return JSON.parse(JSON.stringify(ch));
};
// Ken's own case: a Draugur with two melee weapons, Blood of Valhalla stopped or running.
const sm6Draugur = running => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("vampire");
  ch.creation.powerLevel = "heroic"; ch.archetypeChoices.specialization = ["draugur"]; ch.archetypeChoices.basePowers = { "blood-of-valhalla": 1 };
  for (const id of ["combat-knife", "shock-knucks"]) if (!Engine.addLoadout(ch, "weapons", id).ok) throw new Error(`phone-check's Draugur: ${id}`);
  if (running && !Engine.startPower(ch, "blood-of-valhalla").ok) throw new Error("phone-check's Draugur didn't start its power");
  return JSON.parse(JSON.stringify(ch));
};
// Seven pills (HP, Pain, Cond, SAN, LUCK, TOL, SFR): chrome and SFR at once, a Condition, 12 past zero.
const sm6Seven = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("custom");
  ch.identity.name = "Maximilian Blackwood";
  ch.archetypeChoices.writeIn = Object.assign({}, ch.archetypeChoices.writeIn, { name: "Wired Seer", mechanics: ["sfr"] });
  ch.trackers.panel.sfr = { max: 12 };
  ch.stats.INT.base = 7; ch.stats.BOD.base = 8; ch.stats.COOL.base = 7;
  if (!Engine.installCyberware(ch, { category: "nci", class: "class-ii" }).ok || !Engine.addCondition(ch, { id: "blinded" }).ok) throw new Error("phone-check's seven-pill character didn't build");
  ch.trackers.damage = Engine.hlState(ch).capacity + 12;
  return JSON.parse(JSON.stringify(ch));
};
// Every pill's drawn box answers a press itself (the corners are inset past the radius). A read-only pill takes none.
function sm6PressAreas() {
  const bad = [];
  for (const e of document.querySelectorAll("#hdrstrip button.vpill, #hdrstrip .enc-pill")) {
    const r = e.getBoundingClientRect();
    for (const [x, y] of [[r.left + 6, r.top + 1], [r.left + r.width / 2, r.top + 1], [r.right - 6, r.top + 1], [r.left + 6, r.bottom - 1],
      [r.left + r.width / 2, r.bottom - 1], [r.right - 6, r.bottom - 1], [r.left + r.width / 2, r.top + r.height / 2]]) {
      const t = document.elementFromPoint(x, y);
      if (!(t === e || e.contains(t))) bad.push(`"${e.textContent.trim()}" is covered by "${(t && t.textContent || "").trim().slice(0, 12)}"`);
    }
  }
  return [...new Set(bad)];
}
// A tag that opens something answers a press across its whole drawn width: no neighbour's press area is over it.
function sm6TagAreas() {
  const bad = [];
  for (const e of document.querySelectorAll("#main table.lo-weapons .tags button.tag")) {
    e.scrollIntoView({ block: "center" });
    const r = e.getBoundingClientRect();
    for (const x of [r.left + 1, r.left + r.width / 2, r.right - 1]) {
      const t = document.elementFromPoint(x, r.top + r.height / 2);
      if (!(t === e || e.contains(t))) bad.push(`the tag "${e.textContent}" is covered by "${(t && t.textContent || "").trim().slice(0, 12)}"`);
    }
  }
  return [...new Set(bad)];
}
// A card's Notes box says Notes, once: its own label, or a column head that is still drawn, never both.
function sm6NotesLabels() {
  const shown = s => [...document.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width);
  const cells = shown("#main table.lo-weapons td[data-k], #main table.lo-wopen td[data-k]").filter(e => /^notes$/i.test(e.dataset.k));
  const heads = shown("#main table.lo-weapons thead th, #main table.lo-wopen thead th").filter(e => /^notes$/i.test(e.textContent)).length;
  return { cells: cells.length, bad: cells.map(c => heads + (/^"notes"$/i.test(getComputedStyle(c, "::before").content) ? 1 : 0)).filter(n => n !== 1) };
}
function sm6Controls() {
  const de = document.documentElement, main = document.querySelector("#main");
  const tables = [...main.querySelectorAll("table.lo-weapons, table.lo-wopen")];
  const controls = tables.flatMap(t => [...t.querySelectorAll("button, input, select")]).filter(e => e.getBoundingClientRect().width);
  return { tables: tables.length, controls: controls.length, page: de.scrollWidth - de.clientWidth,
    off: controls.filter(e => { const r = e.getBoundingClientRect(); return r.right > de.clientWidth + 0.5 || r.left < -0.5; }).map(e => e.textContent.trim() || e.getAttribute("aria-label")),
    scroll: Math.max(...tables.map(t => t.parentElement.scrollWidth - t.parentElement.clientWidth)) };
}
const SM6_CARD_WIDTHS = [360, 390, 412, 640, 768, 899];
async function sm6Floors(browser, file, rows) {
  const errors = [];
  const open = async (ch, section, width, { touch = false } = {}) => {
    const c = await browser.newContext({ viewport: { width, height: 780 }, hasTouch: touch });
    await c.addInitScript(s => { try { localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section }));
    const page = await c.newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    return { c, page };
  };
  const row = (width, screen, bad, info = "ok") => rows.push({ width: `${width}px`, screen, layout: bad.length ? [...new Set(bad)].join("; ") : info, ok: !bad.length });
  for (const width of SM6_CARD_WIDTHS) {
    for (const [what, ch] of [["every weapon state", sm6States()], ["an open written-in weapon", sm6Open()], ["a Draugur's blades", sm6Draugur(false)], ["a Draugur's blades, running", sm6Draugur(true)]]) {
      const { c, page } = await open(ch, "loadout", width, { touch: true });
      const m = await page.evaluate(sm6Controls), bad = [];
      if (!m.tables || !m.controls) bad.push("no weapon controls drawn");
      if (m.off.length) bad.push(`past the edge: ${m.off.join(", ")}`);
      if (m.page > 0 || m.scroll > 0) bad.push(`${Math.max(m.page, m.scroll)}px of sideways scroll`);
      bad.push(...await page.evaluate(sm6TagAreas));
      const notes = await page.evaluate(sm6NotesLabels);
      if (!notes.cells) bad.push("no Notes box drawn");
      if (notes.bad.length) bad.push(`${notes.bad.length} Notes boxes labelled ${[...new Set(notes.bad)].join(" or ")} times, once wanted`);
      let info = `ok (${m.controls} controls)`;
      if (what.startsWith("a Draugur") && width <= 412) {
        const k = await page.evaluate(running => {
          const cards = [...document.querySelectorAll("#main table.lo-weapons tbody tr:not(.lo-modrow)")];
          const lines = [...document.querySelectorAll(`#main table.lo-weapons tbody td:${running ? "nth-child(3)" : "first-child"} .lo-sub`)].filter(e => /Blood of Valhalla/.test(e.textContent));
          return { tall: cards.map(r => Math.round(r.getBoundingClientRect().height)), lines: lines.map(e => { const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].map(q => Math.round(q.top))).size; }) };
        }, what.endsWith("running"));
        if (k.lines.length !== 2) bad.push(`${k.lines.length} power lines, 2 wanted`);
        if (k.lines.some(n => n !== 1)) bad.push(`the power's line is on ${Math.max(...k.lines)} lines`);
        if (k.tall.some(h => h > 249)) bad.push(`a card is ${Math.max(...k.tall)}px tall, 249 at most`);
        info = `ok (cards ${k.tall.join(" and ")}px)`;
      }
      row(width, `PT43: ${what}`, bad, info);
      await c.close();
    }
  }
  // Each press, by touch and by a mouse held 80ms, at 360.
  for (const touch of [true, false]) {
    const { c, page } = await open(sm6States(), "loadout", 360, { touch });
    const bad = [], press = async sel => {
      const l = page.locator(sel).first();
      await l.scrollIntoViewIfNeeded();
      if (touch) await l.tap(); else await l.click({ delay: 80 });
    };
    const held = () => page.evaluate(() => S.ch.weapons.map(w => [w.roundsSpent || 0, w.qty]));
    await press('[data-fire^="0|"]');
    if (!(await held())[0][0]) bad.push("Fire spent nothing");
    await press('[data-reload="0"]');
    if (await page.locator("[data-askyes]").count()) await press("[data-askyes]");
    if ((await held())[0][0]) bad.push("Reload didn't fill it");
    await press('[data-throw="3"]');
    if ((await held())[3][1] !== 11) bad.push("Throw took nothing");
    await press('[data-restock="3"]');
    if ((await held())[3][1] !== 12) bad.push("+1 added nothing");
    const n = (await held()).length;
    await press('[data-lorm="weapons|2"]');
    if (await page.locator("[data-askyes]").count()) await press("[data-askyes]");
    if ((await held()).length !== n - 1) bad.push("Remove removed nothing");
    row(360, `PT43: Fire, Reload, Throw, +1 and Remove, ${touch ? "by touch" : "by mouse"}`, bad);
    await c.close();
  }
  for (const width of [360, 375, 390]) {
    for (const touch of [false, true]) for (const enc of [false, true]) {
      const { c, page } = await open(sm6Seven(), "main", width, { touch });
      const bad = [];
      if (enc) {
        await page.click("header.top [data-encstart]");
        await page.waitForSelector("#vdrawer [data-encpanel]");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
      }
      const m = await page.evaluate(() => { const de = document.documentElement, pills = [...document.querySelectorAll("#hdrstrip .vpill")];
        return { page: de.scrollWidth - de.clientWidth, pills: pills.length, past: pills.filter(p => p.getBoundingClientRect().right > de.clientWidth + 0.5).length,
          end: !!document.querySelector("#hdrstrip .enc-pill"), header: Math.round(document.querySelector("header.top").getBoundingClientRect().height) }; });
      if (m.pills !== 7 || !m.end) bad.push(`${m.pills} pills and ${m.end ? "" : "no "}Start or Round, 7 wanted`);
      if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
      if (m.past) bad.push(`${m.past} pills past the edge`);
      bad.push(...await page.evaluate(sm6PressAreas));
      // A pill in the second row opens its own popover.
      const tol = page.locator('#hdrstrip [data-vpop="tol"]');
      if (touch) await tol.tap(); else await tol.click({ delay: 80 });
      // In a fight TOL opens the encounter panel, out of one its popover (Decision 361).
      await page.waitForTimeout(200);
      if (enc ? !(await page.locator("#vdrawer [data-encpanel]").count()) : await tol.getAttribute("aria-expanded") !== "true") bad.push("a press on a second-row pill didn't open what it opens");
      row(width, `W214: seven pills${enc ? " in an encounter" : ""}${touch ? ", touch" : ""}`, bad, `ok (header ${m.header}px)`);
      await c.close();
    }
  }
  for (const width of [320, 360, 390, 412]) {
    for (const [what, msgs] of [["one line", ["One short warning."]], ["several lines", ["A warning long enough to wrap: the character file named an Advantage these rules don't have, so it was kept as written.", 'Weapon "gone_weapon_from_another_edition_of_the_rules_entirely" isn\'t in the current rules.', "A third."]]]) {
      const { c, page } = await open(lockedCharacter("professional"), "main", width, { touch: true });
      await page.evaluate(list => { S.importIssues = list; S.importSticky = true; update(); }, msgs);
      const m = await page.evaluate(() => { const b = document.querySelector("[data-importdismiss]"), r = b.getBoundingClientRect(), rg = document.createRange();
        rg.selectNodeContents(b);
        const t = rg.getBoundingClientRect(), de = document.documentElement;
        return { in: t.left >= r.left && t.right <= r.right, out: r.right > de.clientWidth + 0.5, page: de.scrollWidth - de.clientWidth, w: Math.round(r.width), words: Math.round(t.width) }; });
      const bad = [];
      if (!m.in) bad.push(`Dismiss's word (${m.words}px) runs out of its button (${m.w}px)`);
      if (m.out) bad.push("the button runs past the screen");
      if (m.page > 0) bad.push(`the page scrolls sideways by ${m.page}px`);
      row(width, `SM6: the warning's Dismiss button, ${what}`, bad);
      await c.close();
    }
  }
  if (errors.length) rows.push({ width: "all", screen: "SM6 (page errors)", layout: errors.join("; "), ok: false });
}
// PT29 (Decision 387): a grenade's count and Throw share the rounds column on Main, on Loadout and in the encounter panel.
// A long written-in name and ×12, beside a gun whose Fire button Throw has to match on touch.
const grenadeChar = () => {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("arcanist", 0);
  ch.identity.name = "Grenade Check";
  for (let i = 0; i < 12; i++) Engine.addLoadout(ch, "weapons", "fg1-thunderclap");
  Engine.addCustomLoadout(ch, "weapons");
  Object.assign(ch.weapons[1], { name: "Grandmother's Homemade Coffee-Can Nail Bomb, Mark Seven", category: "grenades", qty: 12, capacity: "one use, handle with great care" });
  Engine.addCustomLoadout(ch, "weapons");
  Object.assign(ch.weapons[2], { category: "grenades" });
  Engine.addLoadout(ch, "weapons", "ap7-sentry");
  if (Engine.weaponLine(ch, 0).count !== 12 || Engine.weaponLine(ch, 1).count !== 12) throw new Error("phone-check's grenade character doesn't count");
  return JSON.parse(JSON.stringify(ch));
};
async function grenadeFloors(browser, file, rows) {
  const ch = grenadeChar();
  for (const w of [{ name: "phone, narrow", width: 375, height: 812 }, { name: "phone, narrow touch", width: 375, height: 812, touch: true }, ...WIDTHS]) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await c.addInitScript(s => { try { localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
    const page = await c.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    const bad = [], sizes = [];
    const measure = (root) => page.evaluate(sel => {
      const box = document.querySelector(sel), de = document.documentElement;
      const throws = [...box.querySelectorAll("[data-throw]")].map(b => {
        const r = document.createRange(); r.selectNodeContents(b);
        const tops = new Set([...r.getClientRects()].map(q => Math.round(q.top)));
        const rect = b.getBoundingClientRect();
        return { lines: tops.size, h: Math.round(rect.height), spills: rect.right > b.closest("td, .encp-atk").getBoundingClientRect().right + 1 };
      });
      const fire = box.querySelector("[data-fire]");
      return { throws, fire: fire ? Math.round(fire.getBoundingClientRect().height) : 0, page: de.scrollWidth - de.clientWidth, box: box.scrollWidth - box.clientWidth };
    }, root);
    const check = async (where, root) => {
      const m = await measure(root);
      if (m.throws.length < 3) bad.push(`${where}: ${m.throws.length} Throw buttons, 3 held`);
      for (const t of m.throws) {
        if (t.lines !== 1) bad.push(`${where}: Throw on ${t.lines} lines`);
        if (t.spills) bad.push(`${where}: a Throw runs past the edge`);
        if (w.touch && m.fire && t.h < m.fire) bad.push(`${where}: Throw ${t.h}px tall, Fire ${m.fire}px`);
      }
      if (m.page > 0 || m.box > 0) bad.push(`${where}: ${Math.max(m.page, m.box)}px of sideways scroll`);
      sizes.push(`${where} ${m.throws[0] ? m.throws[0].h : 0}/${m.fire}`);
    };
    await check("Main", "#main");
    await page.click('#topnav [data-sec="loadout"]');
    await check("Loadout", "#main");
    await page.click('#topnav [data-sec="main"]');
    await page.click("[data-encstart]");
    await page.waitForSelector("#vdrawer [data-encpanel]");
    await check("panel", "#vdrawer");
    if (errors.length) bad.push(errors.join("; "));
    rows.push({ width: w.name, screen: "PT29: a grenade's count and Throw", layout: bad.length ? bad.join("; ") : `ok (Throw/Fire px: ${sizes.join(", ")})`, ok: !bad.length });
    await c.close();
  }
}
const seed = JSON.stringify({ ch: lockedCharacter("arcanist", 0, ["long-lived"], true), section: "main" });
// A Major unlocks at 10 Milestone Points; the Professional's list has the longest prerequisites.
const majorSeed = JSON.stringify({ ch: lockedCharacter("professional", 10), section: "main" });
const MAJOR = "progression: a Major";

// DD1: every visible word at two Death Marks passes the contrast rule (4.5:1, 3:1 when large) with the dark laid over it, in both
// themes, at the top of Main and of Trackers; and the death prompt fits a 320x640 phone without a sideways scroll. Only page
// content in a bottom corner (past 87% of the way there, where the tunnel may go as dark as it likes) may fall below, because a
// scroll brings it out. Words in what stands above the dark (the footer, a popover, an open drawer) are measured without it.
const DYING_SIZES = [{ name: "320px", width: 320, height: 640, touch: true }, { name: "375px", width: 375, height: 812, touch: true }, { name: "1280px", width: 1280, height: 800 }];
const dyingAudit = () => {
  const P = s => { const m = (s.match(/-?[\d.]+/g) || []).map(Number), k = s.startsWith("color(") ? 255 : 1;
    return { c: m.slice(0, 3).map(v => v * k), a: m[3] === undefined ? 1 : m[3] }; };
  const over = (top, under) => top.c.map((v, i) => v * top.a + under[i] * (1 - top.a));
  const L = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const cr = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const [plain, capped] = [...document.querySelectorAll(".dd-tunnel")];
  const W = plain.clientWidth, H = plain.clientHeight, hdrH = document.querySelector("header.top").offsetHeight;
  // What each layer draws, read from its computed gradient, so a change to the CSS is what gets measured.
  const stopsOf = el => [...getComputedStyle(el).backgroundImage.matchAll(/rgba?\(([^)]*)\)\s+([\d.]+)%/g)].map(m => {
    const [r, g, b, a] = m[1].split(/[, /]+/).filter(Boolean).map(Number); return [Number(m[2]), [r, g, b], a === undefined ? 1 : a]; });
  const top = stopsOf(capped), body = stopsOf(plain);
  const at = (r, st) => { if (r <= st[0][0]) return [[0, 0, 0], 0];
    for (let k = 1; k < st.length; k++) if (r <= st[k][0]) { const t = (r - st[k - 1][0]) / (st[k][0] - st[k - 1][0]); return [st[k][1], st[k - 1][2] + (st[k][2] - st[k - 1][2]) * t]; }
    return [st[st.length - 1][1], st[st.length - 1][2]]; };
  const bad = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, seen = 0;
  // A phone's encounter panel over the whole screen: the dark has to be above it, and its sticky head and bar take the capped layer.
  const panel = document.querySelector(".vdrawer.encounter.open");
  const full = panel && panel.getBoundingClientRect().height >= H - 1;
  const head = full && panel.querySelector(".dhead"), bar = full && panel.querySelector(".encp-bar");
  const headB = head ? head.getBoundingClientRect().bottom : hdrH, barT = bar ? bar.getBoundingClientRect().top : H;
  const more = full && panel.scrollTop < panel.scrollHeight - panel.clientHeight - 1;
  if (full) {
    const Z = el => Number(getComputedStyle(el).zIndex);
    for (const l of [plain, capped, document.querySelector(".dd-veins"), document.querySelector(".dd-pulse")]) if (!(Z(l) > Z(panel))) bad.push(`${l.className} is under the encounter panel`);
    const toast = document.getElementById("undotoast");
    if (toast && !toast.hidden && !(Z(toast) > Z(document.querySelector(".dd-veins")))) bad.push("the Undo toast is under the veins");
    const inset = (getComputedStyle(plain).clipPath.match(/[\d.]+px/g) || []).map(parseFloat), cap = getComputedStyle(capped).clipPath;
    if (inset[0] !== head.offsetHeight || inset[2] !== bar.offsetHeight) bad.push(`the tunnel stops at ${inset} for a ${head.offsetHeight}px head and ${bar.offsetHeight}px bar`);
    if (!cap.startsWith("polygon") || !cap.includes(`${head.offsetHeight}px`) || !cap.includes(`${bar.offsetHeight}px`)) bad.push("the capped layer doesn't cover the panel's head and bar");
  }
  while ((n = walk.nextNode())) {
    const text = n.textContent.trim(), e = n.parentElement;
    if (!text || !e || e.closest(":disabled,[aria-hidden=true],[inert],[hidden],svg,option,script,style,.sr-only,#printSheet")) continue;
    const range = document.createRange(); range.selectNodeContents(n); const b = range.getBoundingClientRect();
    if (!b.width || b.bottom < 1 || b.top > H - 1 || b.right < 1 || b.left > W - 1) continue;
    const hit = document.elementFromPoint(Math.max(0, Math.min(W - 1, b.left + b.width / 2)), Math.max(0, Math.min(H - 1, b.top + b.height / 2)));
    if (hit && !hit.contains(e) && !e.contains(hit)) continue;   // covered
    let op = 1; for (let x = e; x && x !== document.body; x = x.parentElement) op *= +getComputedStyle(x).opacity; if (op < .99) continue;
    const chain = []; let ground = [13, 23, 49];
    for (let x = e; x; x = x.parentElement) { const c = P(getComputedStyle(x).backgroundColor); if (c.a > 0) { chain.push(c); if (c.a === 1) break; } }
    chain.reverse().forEach(c => { ground = over(c, ground); });
    const s = getComputedStyle(e), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    // Above the dark or under it, by the stacking order the page really has: the outermost positioned z-index, against the tunnel's.
    let z = 0; for (let x = e; x && x !== document.body; x = x.parentElement) { const q = getComputedStyle(x); if (q.position !== "static" && q.zIndex !== "auto") z = Number(q.zIndex); }
    const above = !!e.closest("dialog") || z > Number(getComputedStyle(plain).zIndex);
    const stuck = full && !!e.closest(".vdrawer.encounter .dhead, .vdrawer.encounter .encp-bar");
    const pinnedDrawer = !!e.closest(".vdrawer") && !above && !stuck && (!full || more);
    let worst = [[0, 0, 0], 0], rWorst = 0;
    if (!above) for (const x of [b.left, b.right]) for (const y of [b.top, b.bottom]) {
      const r = Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) / Math.SQRT2 * 100;
      const got = at(r, (full ? y < headB || y > barT : y < hdrH) ? top : body); if (got[1] > worst[1]) worst = got; if (r > rWorst) rWorst = r;
    }
    const lay = c => c.map((ch, i) => ch * (1 - worst[1]) + worst[0][i] * worst[1]);
    const ratio = cr(lay(P(s.color).c), lay(ground)); seen++;
    const scrolls = !above && (!!e.closest("#main") || pinnedDrawer) && rWorst > 87 && b.top + b.height / 2 > H / 2;
    if (ratio < (big ? 3 : 4.5) && !scrolls) bad.push(`${ratio.toFixed(1)} ${text.slice(0, 24)} @${Math.round(b.left)},${Math.round(b.top)}`);
  }
  // Nothing lifted over the dark may paint a band across the screen: that cuts the tunnel off.
  for (const e of document.body.querySelectorAll("*")) {
    const q = getComputedStyle(e);
    if (q.position !== "fixed" || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.getBoundingClientRect().right <= 0 || e.getBoundingClientRect().left >= W || e.closest("dialog, .dd-layer, .toast") || !(Number(q.zIndex) > Number(getComputedStyle(plain).zIndex))) continue;
    if (e.getBoundingClientRect().width >= W / 2 && (q.backgroundImage !== "none" || P(q.backgroundColor).a > 0)) bad.push(`${e.id || e.className} paints a band over the tunnel`);
  }
  if (top.length < 4 || body.length < 4) bad.push(`couldn't read the tunnel's stops (${top.length}, ${body.length})`);
  return { seen, bad };
};
async function dyingFloors(browser, file, rows, sizes = DYING_SIZES) {
  const ch = lockedCharacter("arcanist");
  const { Engine } = loadEngine();
  ch.trackers.damage = Engine.health(ch).total;
  ch.trackers.conditions = [{ id: "dying", marks: 2 }, { id: "disoriented" }];
  for (const w of sizes) {
    for (const theme of ["dark", "light"]) {
      for (const section of ["main", "trackers"]) {
        const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch, colorScheme: theme });
        // Trackers is measured with the footer open, Main with it shut.
        await c.addInitScript(([s, t, f]) => { try { localStorage.setItem("shadows.active.v1", s); localStorage.setItem("shadows.theme", t); localStorage.setItem("shadows.footer", f); } catch (e) {} }, [JSON.stringify({ ch, section }), theme, section === "trackers" ? "open" : "closed"]);
        const page = await c.newPage(), errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await page.goto(pathToFileURL(file).href);
        await page.click("[data-open]");
        await page.waitForTimeout(1600);   // the tunnel's .9s and the veins
        const got = await page.evaluate(dyingAudit);
        const bad = [...got.bad, ...errors];
        if (got.seen < 15) bad.push(`only ${got.seen} words measured`);
        rows.push({ width: w.name, screen: `two Death Marks, ${theme}, ${section}`, layout: bad.length ? bad.slice(0, 8).join("; ") + (bad.length > 8 ? ` (+${bad.length - 8})` : "") : `ok, ${got.seen} words`, ok: !bad.length });
        await c.close();
      }
    }
  }
  // The same two marks in a fight, with the panel over the whole phone: at its top and its foot, and with Turn Reset's form open.
  for (const w of sizes.filter(z => z.width < 640)) {
    for (const theme of ["dark", "light"]) {
      const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: true, isMobile: true, colorScheme: theme });
      await c.addInitScript(([s, t]) => { try { localStorage.setItem("shadows.active.v1", s); localStorage.setItem("shadows.theme", t); } catch (e) {} }, [JSON.stringify({ ch, section: "main" }), theme]);
      const page = await c.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      await page.click("[data-open]");
      await page.click("[data-encstart]");
      await page.waitForSelector("#vdrawer.open [data-encpanel]");
      for (const [what, form, end] of [["top", false, false], ["foot", false, true], ["Reset open, top", true, false], ["Reset open, foot", true, true]]) {
        if (form && !(await page.$("#vdrawer [data-actpanel]"))) await page.click('#vdrawer [data-actopen="reset"]');
        await page.evaluate(end => { const d = document.getElementById("vdrawer"); d.scrollTop = end ? d.scrollHeight : 0; }, end);
        await page.waitForTimeout(1300);   // the panel's slide, the tunnel and the veins
        const got = await page.evaluate(dyingAudit);
        const bad = [...got.bad, ...errors];
        if (got.seen < 10) bad.push(`only ${got.seen} words measured`);
        rows.push({ width: w.name, screen: `two Death Marks in a fight, ${theme}, ${what}`, layout: bad.length ? bad.slice(0, 8).join("; ") + (bad.length > 8 ? ` (+${bad.length - 8})` : "") : `ok, ${got.seen} words`, ok: !bad.length });
      }
      await c.close();
    }
  }
  if (sizes.some(z => z.name === "320px")) {
    const c = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
    await c.addInitScript(s => { try { localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.click('#main [data-condmarks$="|3"]');
    await page.waitForTimeout(400);
    await page.keyboard.press("Shift");   // a key during the drain brings the prompt
    await page.waitForSelector("#modal[open]");
    const m = await page.evaluate(() => { const d = document.getElementById("modal"), b = d.querySelector(".modal-body");
      return { page: document.documentElement.scrollWidth - 320, dialog: d.scrollWidth - d.clientWidth, body: b.scrollWidth - b.clientWidth,
        out: [...d.querySelectorAll("button")].filter(x => x.offsetParent && (x.getBoundingClientRect().left < -.5 || x.getBoundingClientRect().right > 320.5)).map(x => x.textContent.trim()) }; });
    const bad = [...(m.page > 0 ? ["page scrolls sideways"] : []), ...(m.dialog > 0 || m.body > 0 ? ["the prompt scrolls sideways"] : []), ...m.out.map(t => `${t} off screen`), ...errors];
    rows.push({ width: "320px", screen: "the death prompt", layout: bad.join("; ") || "ok", ok: !bad.length });
    await c.close();
  }
}

// I2 (Decision 317): where the night's end lands, measured in a real layout (jsdom has none, and I1's float went wrong twice for want of
// this). Log a session at 4 MP (a Minor) and at 9 MP (a Major), at 1280px and 375px: the register line above the track and inside the
// viewport, the Minor burst on the new point, the Major burst inside the track, the plate on the Log block's content edge, each
// float's right edge at its number's, and no sideways scroll. Then once under reduced motion (nothing running a frame after the log)
// and once in the light theme (the plate's line and title resolve to the light theme's gold, read with getComputedStyle).
const NIGHT_WIDTHS = [{ name: "1280px", width: 1280, height: 900 }, { name: "375px", width: 375, height: 812 }];
async function nightFloors(browser, file, rows, sizes = NIGHT_WIDTHS) {
  const make = n => { const ch = lockedCharacter("arcanist", 0); ch.sessions = Array.from({ length: n }, (_, i) => ({ date: `2026-10-${String(i + 1).padStart(2, "0")}`, title: `Night ${i + 1}`, ipEarned: 10, milestonePoint: true, notes: "" })); return ch; };
  const run = async (w, n, { reduced = false, light = false } = {}) => {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, reducedMotion: reduced ? "reduce" : "no-preference", colorScheme: light ? "light" : "dark" });
    await c.addInitScript(([s, theme]) => { try { localStorage.setItem("shadows.active.v1", s); if (theme) localStorage.setItem("shadows.theme", theme); } catch (e) {} }, [JSON.stringify({ ch: make(n), section: "main" }), light ? "light" : null]);
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.click('#topnav [data-sec="progression"]');
    await page.fill("[data-sestitle]", "Dead Air");
    await page.fill("[data-seshours]", "2");
    // Timed inside the page from the click itself: a wait counted out here can reach a busy machine after the floats are gone.
    // The burst is in by the first frame and lives to ~1.2s; the floats to .75s. A number still counting up is narrower than
    // where its float was placed, so the measure also waits for the count to land (by .4s), and after 3 seconds says it never did.
    const measured = page.evaluate(({ major, reduced, light, after }) => new Promise(done => window.addEventListener("click", () => setTimeout(function measure(waited = 0) { try {
      if (document.querySelector("#main [data-count][data-from]")){
        if (waited > 3000) return void done({ bad: ["a number was still counting up after 3s"], info: {} });
        return void setTimeout(measure, 20, waited + 20);
      }
      done((() => {
      const bad = [], near = (a, b, t, what) => { if (Math.abs(a - b) > t) bad.push(`${what}: ${Math.round(a)} vs ${Math.round(b)}`); };
      const R = el => el && el.getBoundingClientRect(), $ = s => document.querySelector("#main " + s);
      const info = {};
      const line = $(".night-line"), track = $(".mp-track"), plate = $(".ms-plate"), block = line && line.closest(".review-block");
      if (!line || !track || !plate) { bad.push("the strip is missing a part"); return { bad, info }; }
      const vw = document.documentElement.clientWidth;
      if (!(R(line).bottom <= R(track).top + 1)) bad.push("the register line isn't above the track");
      if (R(line).right > vw + 0.5 || R(line).left < -0.5) bad.push("the register line leaves the viewport");
      // Log session keeps your place (Decision 317): after the press, the line and the plate are on screen, not scrolled away.
      const vh = window.innerHeight, hdr = document.querySelector("header.top");
      if (R(line).top < (hdr ? R(hdr).bottom : 0) - 1 || R(line).bottom > vh) bad.push(`the register line is off screen (${Math.round(R(line).top)}–${Math.round(R(line).bottom)} of ${vh})`);
      if (R(plate).bottom > vh) bad.push(`the plate is off screen (bottom ${Math.round(R(plate).bottom)} of ${vh})`);
      // The undo toast is up for the same seconds: the line and the plate sit above it, not under it.
      const toast = document.getElementById("undotoast");
      if (toast && !toast.hidden) {
        const tt = R(toast).top;
        if (R(line).bottom > tt) bad.push(`the toast covers the register line (line bottom ${Math.round(R(line).bottom)}, toast top ${Math.round(tt)})`);
        if (R(plate).bottom > tt) bad.push(`the toast covers the plate (plate bottom ${Math.round(R(plate).bottom)}, toast top ${Math.round(tt)})`);
      }
      const bs = getComputedStyle(block), edge = R(block).left + parseFloat(bs.borderLeftWidth) + parseFloat(bs.paddingLeft);
      near(R(plate).left, edge, 2, "the plate's left edge vs the Log block's content edge");
      if (R(plate).right > vw + 0.5) bad.push("the plate leaves the viewport");
      // Each float's right edge is its number's right edge (measured from the text, as the float itself is placed).
      for (const k of ["ip", "mp"]) {
        const f = $(`.trk[data-float="${k}"] .beat-float`);
        if (!f) { if (!reduced) bad.push(`no ${k} float`); continue; }
        const num = $(`.trk[data-float="${k}"] [data-count="${k}"]`), rg = document.createRange(); rg.selectNodeContents(num.closest(".big") || num);
        near(R(f).right, rg.getBoundingClientRect().right, 6, `the ${k} float's right edge vs its number's`);
      }
      const burst = $(".beat-burst");
      if (reduced) {
        if (burst) bad.push("a burst under reduced motion");
        if (document.getAnimations().length) bad.push(`${document.getAnimations().length} animation(s) running under reduced motion`);
      } else if (!burst) bad.push("no burst");
      else if (major) {
        const b = R(burst), t = R(track);
        if (!(b.left >= t.left - 1 && b.left <= t.right + 1 && b.top >= t.top - 1 && b.top <= t.bottom + 1)) bad.push("the Major burst isn't inside the track");
        info.rays = [...burst.querySelectorAll("i")].every(i => { const r = R(i); return r.left >= -1 && r.right <= vw + 1; });
        if (!info.rays) bad.push("a Major ray leaves the viewport");
      } else {
        const pip = $('[data-pip="5"]'), p = R(pip), b = R(burst);
        near(b.left, p.left + p.width / 2, 1.5, "the Minor burst's x vs pip 5's centre");
        near(b.top, p.top + p.height / 2, 1.5, "the Minor burst's y vs pip 5's centre");
      }
      const de = document.documentElement;
      if (de.scrollWidth !== de.clientWidth) bad.push(`the page scrolls sideways by ${de.scrollWidth - de.clientWidth}px`);
      if (light) {
        const probe = document.createElement("i"); probe.style.color = "var(--gold)"; document.body.appendChild(probe);
        const gold = getComputedStyle(probe).color; probe.remove();
        const title = getComputedStyle(plate.querySelector(".ms-title")).color, line1 = getComputedStyle(plate).borderTopColor;
        if (title !== gold) bad.push(`the plate's title is ${title}, the light theme's gold is ${gold}`);
        if (line1 !== gold) bad.push(`the plate's line is ${line1}, the light theme's gold is ${gold}`);
        if (gold === "rgb(242, 201, 76)") bad.push("the light theme still resolves --gold to the dark theme's gold");
        info.gold = gold;
      }
      return { bad, info };
    })()); } catch (e) { done({ bad: ["the measure stopped: " + e.message], info: {} }); } }, after), { once: true })), { major: n === 9, reduced, light, after: reduced ? 120 : 330 });
    await page.click("[data-seslog]");
    const m = await measured;
    await c.close();
    return { bad: [...m.bad, ...errors.map(e => `page error: ${e}`)], info: m.info };
  };
  for (const w of sizes) {
    for (const [label, n, opts] of [["a Minor", 4, {}], ["a Major", 9, {}], ["reduced motion", 4, { reduced: true }], ["reduced motion, a Major", 9, { reduced: true }], ["light theme", 4, { light: true }], ["light theme, a Major", 9, { light: true }]]) {
      const r = await run(w, n, opts);
      rows.push({ width: w.name, screen: `night's end: ${label}`, layout: r.bad.length ? r.bad.join("; ") : `ok${r.info.gold ? ` (--gold ${r.info.gold})` : ""}`, ok: !r.bad.length });
    }
  }
}

// TM1 (Decision 368): the turn strip in a running fight's bar, at every table width. The Dead Air clinic fight (7 rows), the
// same fight with 13 rows, and an ambush's first round, on Next and at the Reset (Finish the round). Header plus bar within
// 258's share at 375 and 390; the bar's buttons on one line there; exactly one End showing; no chip's initials or word cut;
// no sideways scroll; and a chip's tap leaving its row just under the bar.
const STRIP_WIDTHS = [{ width: 375, height: 812 }, { width: 390, height: 844, touch: true }, { width: 768, height: 1024, touch: true },
  { width: 700, height: 900, touch: true }, { width: 820, height: 1180, touch: true }, { width: 1024, height: 768 }, { width: 844, height: 390, touch: true }, { width: 1300, height: 900 }, { width: 1980, height: 1080 }];
const stripMeasure = () => {
  const bar = document.querySelector("#main .enc-bar"), strip = bar && bar.querySelector(".enc-strip"), hdr = document.querySelector("header.top");
  if (!strip) return null;
  const R = el => el.getBoundingClientRect(), shown = el => R(el).width > 0 && R(el).height > 0 && getComputedStyle(el).visibility !== "hidden";
  const buttons = [...bar.querySelectorAll(":scope > button")].filter(shown);
  const cut = [];
  for (const el of strip.querySelectorAll(".enc-item.gone .enc-chip-name, .enc-chip-word")) {
    const chip = el.closest(".enc-chip"), rg = document.createRange(); rg.selectNodeContents(el);
    const t = rg.getBoundingClientRect(), c = R(chip);
    if (el.scrollWidth > el.clientWidth + 0.5 || t.left < c.left - 0.5 || t.right > c.right + 0.5) cut.push(el.textContent);
  }
  const de = document.documentElement;
  // A header that lets go (a short screen) scrolls away: only what is pinned counts.
  const pinned = getComputedStyle(hdr).position === "sticky" ? R(hdr).height : 0;
  return { header: Math.round(pinned), bar: Math.round(R(bar).height), lines: new Set(buttons.map(b => Math.round(R(b).top))).size,
    ends: [...document.querySelectorAll("#main [data-enc-end]")].filter(shown).length, cut, over: de.scrollWidth - de.clientWidth,
    chipH: Math.round(Math.min(...[...strip.querySelectorAll(".enc-chip")].map(c => R(c).height))),
    btnH: Math.round(Math.min(...buttons.map(b => R(b).height))) };
};
async function stripFloors(browser, file, rows, sizes = STRIP_WIDTHS) {
  const seed = tableSeed();
  for (const z of sizes) {
    for (const [name, rowsWanted, ambush] of [["", 7, false], [", 13 rows", 13, false], [", an ambush's first round", 7, true]]) {
      const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
      await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
        localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
        [seed.table, seed.packKey, seed.pack]);
      const p = await c.newPage(), errors = [], bad = [], info = [];
      p.on("pageerror", e => errors.push(e.message));
      const judge = async what => {
        const m = await p.evaluate(stripMeasure);
        if (!m) { bad.push(`${what}: no strip`); return; }
        const share = (m.header + m.bar) / z.height;
        info.push(`${what} ${m.header + m.bar}px ${(share * 100).toFixed(1)}%`);
        if (z.width <= 390 && share > ENC_BAR_MAX_SHARE) bad.push(`${what}: header + bar ${m.header + m.bar}px, ${(share * 100).toFixed(1)}%`);
        if (z.width <= 390 && m.lines !== 1) bad.push(`${what}: the bar's buttons are on ${m.lines} lines`);
        if (m.ends !== 1) bad.push(`${what}: ${m.ends} End buttons show`);
        if (m.cut.length) bad.push(`${what}: cut in a chip: ${m.cut.join(", ")}`);
        if (m.over) bad.push(`${what}: the page scrolls sideways by ${m.over}px`);
        if (m.chipH < 44 || (z.width <= 640 && m.btnH < 44)) bad.push(`${what}: a chip ${m.chipH}px, a button ${m.btnH}px, 44 wanted`);
      };
      await p.goto(pathToFileURL(file).href);
      await p.click("[data-topen]");
      await p.click('[data-tn="fight"]');
      await p.evaluate(([n, ambush]) => {
        const e = Engine.encounterView(S.table, S.encOpen).encounter;
        for (let i = e.rows.length; i < n; i++) Engine.addParticipant(S.table, e.id, { kind: "pc", name: ["Wulfgar Mwangi Wolanski", "Mo Wei", "Zed", "Iris Vale", "WMW Mercer", "Lou"][i - 7] });
        if (ambush) { e.round = 1; e.acted = []; Engine.setOpening(S.table, e.id, { kind: "ambush", side: "crew" }); e.turn = Engine.encounterView(S.table, e.id).rows.find(r => r.opening === "attacker").row.id; }
        tableChange(() => {});
      }, [rowsWanted, ambush]);
      await p.waitForTimeout(150);
      await judge("as opened");
      // A chip's tap, near and far: the row lands just under the bar. Again after one Next and two, where an ambush's words
      // wrap the bar to a second line above a phone's width.
      const taps = async when => { for (const at of [1, rowsWanted - 3]) {
        const id = await p.evaluate(i => document.querySelectorAll("#main .enc-strip [data-echip]")[i].dataset.echip, at);
        await p.click(`#main .enc-strip [data-echip="${id}"]`); await p.waitForTimeout(120);
        const gap = await p.evaluate(id => { const row = document.querySelector(`#main [data-erow="${id}"]`), bar = document.querySelector("#main .enc-bar");
          const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
          return { gap: row.getBoundingClientRect().top - bar.getBoundingClientRect().bottom, atEnd, focused: document.activeElement === row }; }, id);
        if (gap.gap < -0.5 || (gap.gap > 24 && !gap.atEnd)) bad.push(`${when}, a tap on chip ${at + 1}: its row is ${Math.round(gap.gap)}px below the bar`);
        if (!gap.focused) bad.push(`${when}, a tap on chip ${at + 1}: its row has no focus`);
      } };
      await taps("as opened");
      // Next, until the Reset: everyone folded, then Finish the round's bar.
      for (let i = 0; i < 30 && (await p.locator("#main .enc-bar [data-enext]").count()); i++) {
        await p.click("#main .enc-bar [data-enext]");
        if (i < 2) { await p.waitForTimeout(700); if (i === 1) await judge("after two Nexts"); await taps(i ? "after two Nexts" : "after one Next"); }
      }
      await p.waitForTimeout(700);
      if (!(await p.locator("#main .enc-bar [data-efinish]").count())) bad.push("never reached the Reset");
      else await judge("at the Reset (Finish the round)");
      if (errors.length) bad.push(`page error: ${errors.join("; ")}`);
      rows.push({ width: `strip ${z.width}×${z.height}${z.touch ? " touch" : ""}`, screen: `a running encounter${name}`, layout: bad.length ? bad.join("; ") : `ok (${info.join("; ")})`, ok: !bad.length });
      await c.close();
    }
  }
}

// TM1: a strip whose width changes keeps the actor in view. Seven rows, third Next onward: landscape, then turned upright.
// And with 13 rows, a GM who scrolled away keeps their place through a change of width and a turn.
async function stripTurns(browser, file, rows) {
  const seed = tableSeed();
  const open = async (viewport, extra) => {
    const c = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
      [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(), errors = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-topen]"); await p.click('[data-tn="fight"]');
    if (extra) await p.evaluate(extra);
    await p.waitForTimeout(150);
    return { c, p, errors };
  };
  const look = p => p.evaluate(() => { const s = document.querySelector("#main .enc-strip"), a = s.querySelector('[aria-current="true"]');
    if (!a) return null;   // Reset: nobody is acting
    const r = s.getBoundingClientRect(), k = a.getBoundingClientRect();
    return { shown: k.left >= r.left - 1 && k.right <= r.right + 1, left: Math.round(s.scrollLeft), max: s.scrollWidth - s.clientWidth,
      anims: document.getAnimations().filter(x => x.animationName === "markSlide").length }; });
  const turn = async (p, w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); return look(p); };
  const bad = [];
  { // In view before: in view after, from the third Next on.
    const { c, p, errors } = await open({ width: 844, height: 390 });
    let judged = 0;
    for (let i = 1; i <= 12 && judged < 6; i++) {
      const go = p.locator("#main .enc-bar [data-enext], #main .enc-bar [data-efinish]:not([disabled])");
      if (!(await go.count())) break;
      await go.click(); await p.waitForTimeout(700);
      if (i < 3) continue;
      const m = await turn(p, 390, 844);
      if (!m){ await turn(p, 844, 390); continue; }
      judged++;
      if (!m.shown) bad.push(`Next ${i}: turned upright, the actor is off the strip (scrolled ${m.left} of ${m.max})`);
      if (m.anims) bad.push(`Next ${i}: a resize slid the marker`);
      await turn(p, 844, 390);
    }
    if (judged < 3) bad.push(`only ${judged} turns had an actor to judge`);
    bad.push(...errors); await c.close();
  }
  { // Scrolled away: their place is theirs.
    const { c, p, errors } = await open({ width: 390, height: 844 }, () => {
      const e = Engine.encounterView(S.table, S.encOpen).encounter;
      for (let i = e.rows.length; i < 13; i++) Engine.addParticipant(S.table, e.id, { kind: "pc", name: "Extra " + i });
      tableChange(() => {});
    });
    await p.evaluate(() => { const s = document.querySelector("#main .enc-strip"); s.scrollLeft = s.scrollWidth; });
    await p.waitForTimeout(200);
    const was = await look(p);
    if (was.shown) bad.push("the scrolled-away case never scrolled the actor out of view");
    for (const [w, h] of [[375, 812], [844, 390]]) {
      const m = await turn(p, w, h);
      if (m.shown || Math.abs(m.left - Math.min(was.left, m.max)) > 1) bad.push(`scrolled away, then ${w}x${h}: moved to ${m.left} of ${m.max} from ${was.left}`);
    }
    bad.push(...errors); await c.close();
  }
  rows.push({ width: "strip turned", screen: "844x390 and 390x844", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
}

// TM3 (Decision 379): the strip in waves, a card for each side. The clinic fight by side, Pier 9's four sides run again, and
// six sides with 13 people. The header and bar hold 258's share at 375 and 390; no card's words are cut and its mark is clear
// of them; the bar's own top and height never change through two rounds, the Reset and Finish the round; a card's and a
// chip's tap land just under the bar; a real hit on the last side takes the strip to its card and brings it back; and a
// change of mode, or a phone turned, leaves the actor in view.
const WAVE_FIGHTS = {
  clinic: () => { Engine.editEncounter(S.table, S.encOpen, { by: "wave" }); },
  pier9: () => {
    const e = S.table.encounters.find(x => x.name === "Pier 9: three-way");
    e.status = "running"; e.round = 1; e.acted = []; e.rows.forEach(r => { r.out = false; r.delay = null; }); e.turn = null; S.encOpen = e.id;
    e.turn = Engine.encounterView(S.table, e.id).rows[0].row.id;
  },
  six: () => {
    const id = S.encOpen;
    Engine.editEncounter(S.table, id, { by: "wave" });
    const e = () => S.table.encounters.find(x => x.id === id);
    while (e().sides.length < 6) Engine.addSide(S.table, id, {});
    for (let i = e().rows.length; i < 13; i++) Engine.addParticipant(S.table, id, { kind: "pc", name: "Extra " + i });
    const sides = e().sides.map(x => x.id);
    // The crew goes first with two; the next side has four, one acted and one waiting; the rest share the other seven.
    e().rows.forEach((r, i) => { r.side = i < 2 ? sides[0] : i < 6 ? sides[1] : sides[2 + (i - 6) % 4]; r.out = false; });
    e().acted = [e().rows[2].id, e().rows[3].id]; e().rows[3].delay = { until: "the door opens" };
    e().turn = e().rows[0].id;
  },
};
const waveMeasure = () => {
  const bar = document.querySelector("#main .enc-bar"), strip = bar && bar.querySelector(".enc-strip"), hdr = document.querySelector("header.top");
  if (!strip) return null;
  const R = el => el.getBoundingClientRect(), shown = el => R(el).width > 0 && R(el).height > 0 && getComputedStyle(el).visibility !== "hidden";
  const ink = el => { const g = document.createRange(); g.selectNodeContents(el); const t = g.getBoundingClientRect(), b = R(el); return { left: t.left, right: Math.min(t.right, b.right), top: t.top, bottom: t.bottom }; };
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const cut = [], covered = [], words = [];
  for (const card of strip.querySelectorAll(".enc-card:not(.open) > .enc-chip")) {
    const w = card.querySelector(".enc-card-words"), c = R(card), t = ink(w);
    words.push(w.textContent);
    if (w.scrollWidth > w.clientWidth + 0.5 || t.left < c.left - 0.5 || t.right > c.right + 0.5) cut.push(w.textContent);
    const mark = card.querySelector(".enc-chip-cond");
    if (mark) for (const el of [card.querySelector(".enc-card-name"), w, card.querySelector(".enc-card-bars")]) if (hit(R(mark), el.classList.contains("enc-card-bars") ? R(el) : ink(el))) covered.push(`${el.className} on ${card.querySelector(".enc-card-name").textContent}`);
  }
  for (const el of strip.querySelectorAll(".enc-item.gone .enc-chip-name, .enc-chip-word")) {
    const c = R(el.closest(".enc-chip")), t = ink(el);
    if (el.scrollWidth > el.clientWidth + 0.5 || t.left < c.left - 0.5 || t.right > c.right + 0.5) cut.push(el.textContent);
  }
  const buttons = [...bar.querySelectorAll(":scope > button")].filter(shown), de = document.documentElement;
  const pinned = getComputedStyle(hdr).position === "sticky" ? R(hdr).height : 0;
  return { header: Math.round(pinned), top: Math.round(R(bar).top * 10) / 10, bar: Math.round(R(bar).height * 10) / 10, lines: new Set(buttons.map(b => Math.round(R(b).top))).size,
    ends: [...document.querySelectorAll("#main [data-enc-end]")].filter(shown).length, cut, covered, words, over: de.scrollWidth - de.clientWidth,
    chipH: Math.round(Math.min(...[...strip.querySelectorAll(".enc-chip"), ...strip.querySelectorAll(".enc-card")].map(c => R(c).height))),
    btnH: Math.round(Math.min(...buttons.map(b => R(b).height))) };
};
const actorShows = () => {
  const s = document.querySelector("#main .enc-strip"), a = s && s.querySelector('[aria-current="true"]');
  if (!a) return null;
  const r = s.getBoundingClientRect(), k = a.getBoundingClientRect();
  return k.left >= r.left - 1 && k.right <= r.right + 1;
};
async function stripWaves(browser, file, rows, sizes = STRIP_WIDTHS) {
  const seed = tableSeed();
  for (const z of sizes) {
    for (const [name, setup] of Object.entries(WAVE_FIGHTS)) {
      const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
      await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
        localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
        [seed.table, seed.packKey, seed.pack]);
      const p = await c.newPage(), errors = [], bad = [], info = [], places = [];
      p.on("pageerror", e => errors.push(e.message));
      await p.goto(pathToFileURL(file).href);
      await p.click("[data-topen]");
      await p.click('[data-tn="fight"]');
      await p.evaluate(`(${setup})(); tableChange(() => {});`);
      await p.waitForTimeout(200);
      const judge = async what => {
        const m = await p.evaluate(waveMeasure);
        if (!m) { bad.push(`${what}: no strip`); return null; }
        const share = (m.header + m.bar) / z.height;
        places.push({ what, top: m.top, bar: m.bar });
        if (z.width <= 390 && share > ENC_BAR_MAX_SHARE) bad.push(`${what}: header + bar ${m.header + m.bar}px, ${(share * 100).toFixed(1)}%`);
        if (z.width <= 390 && m.lines !== 1) bad.push(`${what}: the bar's buttons are on ${m.lines} lines`);
        if (m.ends !== 1) bad.push(`${what}: ${m.ends} End buttons show`);
        if (m.cut.length) bad.push(`${what}: cut: ${m.cut.join(", ")}`);
        if (m.covered.length) bad.push(`${what}: the mark is over ${m.covered.join(", ")}`);
        if (m.over) bad.push(`${what}: the page scrolls sideways by ${m.over}px`);
        if (m.chipH < 44 || (z.width <= 640 && m.btnH < 44)) bad.push(`${what}: a chip ${m.chipH}px, a button ${m.btnH}px, 44 wanted`);
        return m;
      };
      const opened = await judge("as opened");
      if (opened) info.push(`${opened.header + opened.bar}px ${(((opened.header + opened.bar) / z.height) * 100).toFixed(1)}%`);
      if (name === "six" && opened && !opened.words.includes("1 of 4 acted · 1 waiting")) bad.push(`no card says 1 of 4 acted · 1 waiting: ${opened.words.join(" | ")}`);
      // With a later side open its card is well along the strip, and the actor must still be where stripX says.
      await p.evaluate(() => { const v = Engine.encounterView(S.table, S.encOpen), side = [...v.sides].reverse().find(x => x.rowIds.length);
        Engine.setTurn(S.table, S.encOpen, side.rowIds[0]); tableChange(() => {}); });
      await p.waitForTimeout(700);
      if ((await p.evaluate(actorShows)) === false) bad.push("a later side opened: the actor is off the strip");
      await p.click("#main .enc-bar [data-enext]"); await p.waitForTimeout(700);
      const slid = await p.evaluate(() => ({ shows: (() => { const s = document.querySelector("#main .enc-strip"), a = s.querySelector('[aria-current="true"]'); if (!a) return null; const r = s.getBoundingClientRect(), k = a.getBoundingClientRect(); return { lead: k.left - r.left, max: s.scrollWidth - s.clientWidth - s.scrollLeft }; })() }));
      // One folded chip before the actor (48px), unless the strip is at an end.
      if (slid.shows && slid.shows.max > 1 && Math.abs(slid.shows.lead - 48) > 2 && slid.shows.lead > 48) bad.push(`the actor sits ${Math.round(slid.shows.lead)}px in, 48 wanted`);
      await p.evaluate(() => { const v = Engine.encounterView(S.table, S.encOpen); Engine.setTurn(S.table, S.encOpen, v.rows[0].row.id); tableChange(() => {}); });
      await p.waitForTimeout(700);
      // A card's tap, near and far, then a chip's: the heading or the row lands just under the bar.
      const under = async (what, tap, sel) => {
        await tap(); await p.waitForTimeout(150);
        const gap = await p.evaluate(sel => { const el = document.querySelector(sel), bar = document.querySelector("#main .enc-bar");
          return { gap: el.getBoundingClientRect().top - bar.getBoundingClientRect().bottom, atEnd: window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1, focused: document.activeElement === el }; }, sel);
        if (gap.gap < -0.5 || (gap.gap > 24 && !gap.atEnd)) bad.push(`a tap on ${what}: it is ${Math.round(gap.gap)}px below the bar`);
        if (!gap.focused) bad.push(`a tap on ${what}: it has no focus`);
      };
      const sideIds = await p.evaluate(() => [...document.querySelectorAll("#main .enc-strip [data-ecard]")].map(b => b.dataset.ecard));
      for (const [what, id] of [["the near card", sideIds[0]], ["the far card", sideIds[sideIds.length - 1]]]) await under(what, () => p.click(`#main .enc-strip [data-ecard="${id}"]`), `#main [data-eside-sec="${id}"] .enc-side-h`);
      const chip = await p.evaluate(() => [...document.querySelectorAll("#main .enc-strip [data-echip]")].pop().dataset.echip);
      await under("a chip", () => p.click(`#main .enc-strip [data-echip="${chip}"]`), `#main [data-erow="${chip}"]`);
      // A real hit on someone on the last side: the strip goes to their card and the actor is back at the end.
      // Reaching for a far card scrolled the strip, which counts as the GM's own look, so it's put home first.
      await p.evaluate(() => { const s = document.querySelector("#main .enc-strip"); s.scrollLeft = stripHome(s); });
      await p.waitForTimeout(150);
      const target = await p.evaluate(() => { const v = Engine.encounterView(S.table, S.encOpen), side = [...v.sides].reverse().find(x => x.rowIds.length); return { side: side.id, row: side.rowIds[0] }; });
      // Hit where the row has one; a row with no Health to work from has Hurt instead.
      if (await p.locator(`#main [data-ehit="${target.row}"]`).count()) {
        await p.click(`#main [data-ehit="${target.row}"]`);
        await p.fill("#main [data-ehit-damage]", "9");
        await p.click("#main [data-ehit-apply]");
      } else {
        await p.click(`#main [data-edmg="${target.row}|1"]`);
        await p.fill("#main [data-edmgn]", "3"); await p.press("#main [data-edmgn]", "Enter");
      }
      await p.waitForTimeout(700);
      const there = await p.evaluate(id => { const s = document.querySelector("#main .enc-strip"), card = s.querySelector(`[data-ecard="${id}"]`);
        if (!card) return null; const r = s.getBoundingClientRect(), k = card.getBoundingClientRect(); return k.left >= r.left - 1 && k.right <= r.right + 1; }, target.side);
      if (there === false) bad.push("a hit on the last side: its card isn't in view during the hold");
      await p.waitForTimeout(1400);
      if ((await p.evaluate(actorShows)) === false) bad.push("a hit on the last side: the actor isn't in view at the end");
      // Two rounds of real presses, the Reset and Finish the round: the bar never moves.
      let resets = 0, turns = 0;
      for (let i = 0; i < 60 && resets < 2; i++) {
        const finish = p.locator("#main .enc-bar [data-efinish]:not([disabled])");
        if (await p.locator("#main .enc-bar [data-efinish]").count()) {
          await judge(`at the Reset ${resets + 1}`);
          for (const inp of await p.locator("#main [data-esrc]").all()) await inp.fill("1");
          await finish.click(); resets++; await p.waitForTimeout(700);
          await judge(`after Finish the round ${resets}`);
          if (name === "clinic" && z.width === 844) info.push(`row after Finish ${await p.evaluate(() => { const r = document.querySelector("#main .enc-row.active"), bar = document.querySelector("#main .enc-bar"); return r ? Math.round(r.getBoundingClientRect().top - bar.getBoundingClientRect().bottom) : "none"; })}px`);
          continue;
        }
        await p.click("#main .enc-bar [data-enext]"); turns++; await p.waitForTimeout(350);
        await judge(`turn ${turns}`);
      }
      if (resets < 2) bad.push(`only ${resets} rounds finished`);
      const first = places[0];
      const moved = places.filter(x => first && (Math.abs(x.top - first.top) > 0.6 || Math.abs(x.bar - first.bar) > 0.6));
      if (moved.length) bad.push(`the bar moved: ${moved.slice(0, 4).map(x => `${x.what} top ${x.top} height ${x.bar}`).join(", ")} against top ${first.top} height ${first.bar}`);
      info.push(`bar ${first && first.bar}px over ${places.length} looks`);
      // A change of mode with the strip scrolled away, each way.
      for (const to of ["person", "wave"]) {
        await p.evaluate(() => { const s = document.querySelector("#main .enc-strip"); s.scrollLeft = s.scrollWidth; }); await p.waitForTimeout(100);
        await p.click(`#main [data-eby="${to}"]`); await p.waitForTimeout(200);
        if ((await p.evaluate(actorShows)) === false) bad.push(`changed to ${to} with the strip scrolled away: the actor is off it`);
      }
      // Above a phone's width the status is one line in both modes: the same bar on every turn, a long name cut with "…",
      // the round whole and the buttons their own size.
      if (name === "clinic" && z.width > 640) {
        for (const by of ["person", "wave"]) {
          await p.click(`#main [data-eby="${by}"]`); await p.waitForTimeout(200);
          const seen = [];
          for (let i = 0; i < 14; i++) {
            seen.push(await p.evaluate(() => { const bar = document.querySelector("#main .enc-bar"), st = bar.querySelector(".enc-status"), r = st.querySelector("[data-eround]").getBoundingClientRect(), s = st.getBoundingClientRect();
              return { h: Math.round(bar.getBoundingClientRect().height * 10) / 10, text: st.textContent, whole: r.right <= s.right + 0.5,
                btns: [...bar.querySelectorAll(":scope > button")].map(b => Math.round(b.offsetWidth)).join(), cut: st.scrollWidth > st.clientWidth }; }));
            const go = p.locator("#main .enc-bar [data-enext]");
            if (!(await go.count())) break;
            await go.click(); await p.waitForTimeout(350);
          }
          if (!seen.some(x => x.text.includes("Dr. Imani Achterberg"))) bad.push(`${by}: the long name never acted`);
          const hs = [...new Set(seen.map(x => x.h))];
          if (hs.length !== 1) bad.push(`${by}: the bar is ${hs.join(" then ")}px tall`);
          if (seen.some(x => !x.whole)) bad.push(`${by}: the round is cut`);
          info.push(`${by} ${hs[0]}px${seen.some(x => x.cut) ? ", name cut" : ""}`);
          if (await p.locator("#main .enc-bar [data-efinish]").count()) {
            for (const inp of await p.locator("#main [data-esrc]").all()) await inp.fill("1");
            await p.click("#main .enc-bar [data-efinish]"); await p.waitForTimeout(700);
          }
        }
      }
      // A phone turned in the middle of a side.
      if (z.width === 844) {
        await p.click("#main .enc-bar [data-enext]"); await p.waitForTimeout(400);
        await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400);
        if ((await p.evaluate(actorShows)) === false) bad.push("turned upright: the actor is off the strip");
      }
      if (errors.length) bad.push(`page error: ${errors.join("; ")}`);
      rows.push({ width: `waves ${z.width}×${z.height}${z.touch ? " touch" : ""}`, screen: `${name}`, layout: bad.length ? bad.slice(0, 6).join("; ") : `ok (${info.join("; ")})`, ok: !bad.length });
      await c.close();
    }
  }
}

// HF1: the GM's hit form, in real layout. On every row of the clinic fight, the players' seat and a typed PC: typing any
// type, kind, damage and PROT moves no field and no Apply by more than 1px, at the form's top and at its end; a focused
// field is clear of the bar and the pinned foot after Hit and after each Tab; Kind is one line; a raised check is on screen
// or the foot says so; an undo toast covers no part of the foot; nothing scrolls sideways; and after Apply from the form's
// end the HP line is in view. The foot's words and its cue read at 4.5:1 in both themes, on both row grounds.
const FORM_WIDTHS = [{ width: 1940, height: 1000 }, { width: 1024, height: 768 }, { width: 844, height: 390, touch: true },
  { width: 390, height: 844, touch: true }, { width: 375, height: 667, touch: true }];
const FORM_DAMAGES = ["", "7", "20", "27", "300"];
// Where the form's controls sit while every kind, type, damage and PROT roll is tried. Returns the worst move.
const formMoves = ([damages]) => {
  const D = SHADOWS_DATA, q = s => document.querySelector("#main " + s);
  const put = (s, v, ev) => { const e = q(s); if (!e) return; e.value = v; e.dispatchEvent(new Event(ev, { bubbles: true })); };
  const sels = ["damage", "type", "cat", "loc", "ap", "prot", "from", "cancel", "apply"].map(x => `[data-ehit-${x}]`);
  const tops = () => sels.map(s => { const e = q(s); return e ? e.getBoundingClientRect().top : null; });
  let worst = 0, what = "", hidden = 0;
  for (const end of [false, true]) for (const c of D.damageCategories) {
    q(`[data-ehit-cat="${c.id}"]`).click();
    for (const t of D.damageTypes) {
      put("[data-ehit-type]", t.id, "change"); put("[data-ehit-damage]", "", "input"); put("[data-ehit-prot]", "", "input");
      if (end) q("[data-ehit-apply]").scrollIntoView({ block: "end" }); else q("[data-ehit-damage]").scrollIntoView({ block: "center" });
      const was = tops();
      for (const pr of ["", "3"]) {
        put("[data-ehit-prot]", pr, "input");
        for (const n of damages) {
          put("[data-ehit-damage]", n, "input");
          tops().forEach((y, i) => { if (y !== null && was[i] !== null && Math.abs(y - was[i]) > worst) { worst = Math.abs(y - was[i]); what = [sels[i], c.id, t.id, n || "-", pr || "-", end ? "end" : "top"].join(" "); } });
          // A check nobody has answered is in view between the bar and the foot, or the foot says so.
          const p = q("[data-ehit-check] .enc-prompt"), cue = q("[data-ehit-cue]");
          if (p) {
            const r = p.getBoundingClientRect(), bar = q(".enc-bar").getBoundingClientRect(), foot = q(".enc-hit-foot").getBoundingClientRect();
            const seen = r.top >= bar.bottom - 1 && r.bottom <= foot.top + 1;
            const cr = cue.getBoundingClientRect(), said = !cue.classList.contains("off") && cr.height > 0;
            if (!seen && !said) hidden++;
          }
        }
      }
    }
  }
  q('[data-ehit-cat="regular"]').click();
  return { worst: Math.round(worst * 10) / 10, what, hidden };
};
// Under any Kind, no field's label runs into the next one on its line ("Health Levels gone" is the longest).
const formLabels = () => {
  const out = [];
  for (const c of SHADOWS_DATA.damageCategories) {
    document.querySelector(`#main [data-ehit-cat="${c.id}"]`).click();
    const at = [...document.querySelectorAll("#main .enc-hit .field > span:first-child")].map(el => { const g = document.createRange(); g.selectNodeContents(el); return { name: el.textContent, r: g.getBoundingClientRect() }; });
    for (const a of at) for (const b of at) if (a !== b && b.r.left >= a.r.left && a.r.right > b.r.left - 1 && a.r.top < b.r.bottom && b.r.top < a.r.bottom) out.push(`${a.name} runs into ${b.name} (${c.name})`);
  }
  document.querySelector('#main [data-ehit-cat="regular"]').click();
  return out;
};
const formShape = () => {
  const q = s => document.querySelector("#main " + s), R = e => e.getBoundingClientRect(), de = document.documentElement;
  const kinds = [...document.querySelectorAll("#main [data-ehit-cat]")].map(b => Math.round(R(b).top));
  return { kindLines: new Set(kinds).size, sideways: de.scrollWidth - de.clientWidth,
    check: Math.round(R(q("[data-ehit-check]")).height), preview: Math.round(R(q("[data-ehit-preview]")).height), foot: Math.round(R(q(".enc-hit-foot")).height) };
};
// While the form runs past the screen, its foot is pinned to the bottom of it, with Apply on screen.
const formPinned = () => {
  const form = document.querySelector("#main .enc-hit"), foot = document.querySelector("#main .enc-hit-foot"), apply = document.querySelector("#main [data-ehit-apply]");
  __pg().scrollTop += form.getBoundingClientRect().top - window.innerHeight / 2;
  const f = form.getBoundingClientRect(), b = foot.getBoundingClientRect(), a = apply.getBoundingClientRect();
  if (f.bottom <= window.innerHeight + 1) return "";   // the whole of it is on screen
  return Math.abs(b.bottom - window.innerHeight) > 1 || a.bottom > window.innerHeight ? `the foot isn't pinned (foot ${Math.round(b.top)}–${Math.round(b.bottom)} of ${window.innerHeight}, form to ${Math.round(f.bottom)})` : "";
};
const formFocus = () => {
  const e = document.activeElement; if (!e || !e.closest(".enc-hit") || e.closest(".enc-hit-foot")) return null;
  const r = e.getBoundingClientRect(), bar = document.querySelector("#main .enc-bar").getBoundingClientRect(), foot = document.querySelector("#main .enc-hit-foot").getBoundingClientRect();
  const name = Object.keys(e.dataset)[0] || e.tagName;
  return r.top < bar.bottom - 1 || r.bottom > foot.top + 1 ? `${name} at ${Math.round(r.top)}–${Math.round(r.bottom)} (bar ${Math.round(bar.bottom)}, foot ${Math.round(foot.top)})` : "";
};
const formToast = () => {
  const t = document.getElementById("undotoast"), f = document.querySelector("#main .enc-hit-foot");
  if (!t || t.hidden || !f) return "no toast or no foot";
  const a = t.getBoundingClientRect(), b = f.getBoundingClientRect();
  return a.bottom > b.top + 1 && a.top < b.bottom - 1 ? `the toast (${Math.round(a.top)}–${Math.round(a.bottom)}) covers the foot (${Math.round(b.top)}–${Math.round(b.bottom)})` : "";
};
// A field the GM is put in is clear of an undo toast still up from the last hit.
const formUnder = () => {
  const t = document.getElementById("undotoast"), e = document.activeElement;
  if (!t || t.hidden || !e || !e.closest(".enc-hit")) return "no toast or no field";
  const a = t.getBoundingClientRect(), b = e.getBoundingClientRect();
  return a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left && a.left < b.right ? `the toast (${Math.round(a.top)}–${Math.round(a.bottom)}) covers the focused field (${Math.round(b.top)}–${Math.round(b.bottom)})` : "";
};
// The foot's cue puts the whole question between the bar and the pinned foot.
const formCue = async damage => {
  const q = s => document.querySelector("#main " + s), frames = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const inp = q("[data-ehit-damage]");
  inp.value = damage; inp.dispatchEvent(new Event("input", { bubbles: true }));
  inp.scrollIntoView({ block: "center" }); await frames();
  const cue = q("[data-ehit-cue]"); if (cue.classList.contains("off")) return "";
  cue.click(); await frames();
  const a = q("[data-ehit-check] .enc-prompt").getBoundingClientRect(), bar = q(".enc-bar").getBoundingClientRect(), foot = q(".enc-hit-foot").getBoundingClientRect();
  return a.top < bar.bottom - 1 || a.bottom > foot.top + 1 ? `the cue leaves the question at ${Math.round(a.top)}–${Math.round(a.bottom)} (bar ${Math.round(bar.bottom)}, foot ${Math.round(foot.top)})` : "";
};
const formContrast = () => {
  const lum = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  const ground = el => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(.*, 0\)$/.test(c) && c !== "transparent") return c; } return "rgb(255,255,255)"; };
  const out = [];
  for (const sel of ["[data-ehit-preview]", "[data-ehit-cue]", "[data-ehit-cancel]", "[data-ehit-apply]"]) {
    const el = document.querySelector("#main " + sel); if (!el || el.disabled || getComputedStyle(el).visibility === "hidden") continue;
    const a = lum(getComputedStyle(el).color), b = lum(ground(el)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) out.push(`${sel} ${ratio.toFixed(2)}:1`);
  }
  return out;
};
async function hitForm(browser, file, rows, sizes = FORM_WIDTHS) {
  const seed = tableSeed();
  for (const z of sizes) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
      [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(), errors = [], bad = [], tall = { check: 0, preview: 0, foot: 0 };
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-topen]");
    await p.click('[data-tn="fight"]');
    await p.evaluate(() => {
      const e = Engine.encounterView(S.table, S.encOpen).encounter;
      Engine.addParticipant(S.table, e.id, { kind: "pc", name: "Dez" });
      const r = Engine.addParticipant(S.table, e.id, { kind: "pc", name: "Zed" }); Engine.editParticipant(S.table, e.id, r.id, { hp: 40, levels: 8 });
      tableChange(() => {});
    });
    await p.waitForTimeout(150);
    const ids = await p.evaluate(() => [...document.querySelectorAll("#main [data-ehit]")].map(x => x.dataset.ehit));
    if (!ids.length) bad.push("no row to hit");
    let seats = 0, typed = 0;
    for (const id of ids) {
      const hit = `#main [data-ehit="${id}"]`, row = `#main [data-erow="${id}"]`;
      await p.click(hit);
      await p.waitForTimeout(60);
      const who = (await p.locator(`${row} .enc-name`).textContent()).trim();
      if (await p.locator("#main [data-ehit-prot]").count()) seats++;
      if (!await p.locator("#main [data-ehit-ap]").count()) typed++;
      const open = await p.evaluate(formFocus); if (open) bad.push(`${who}: after Hit, ${open}`);
      const loose = await p.evaluate(formPinned); if (loose) bad.push(`${who}: ${loose}`);
      const s = await p.evaluate(formShape);
      for (const k of Object.keys(tall)) tall[k] = Math.max(tall[k], s[k]);
      for (const x of await p.evaluate(formLabels)) bad.push(`${who}: ${x}`);
      if (s.kindLines !== 1) bad.push(`${who}: Kind is ${s.kindLines} lines`);
      if (s.sideways > 0) bad.push(`${who}: the page scrolls sideways by ${s.sideways}px`);
      const moved = await p.evaluate(formMoves, [FORM_DAMAGES]);
      if (moved.worst > 1) bad.push(`${who}: moved ${moved.worst}px while typing (${moved.what})`);
      if (moved.hidden) bad.push(`${who}: a check was out of sight with no cue, ${moved.hidden} times`);
      await p.focus("#main [data-ehit-damage]");
      await p.fill("#main [data-ehit-damage]", "300");
      if (await p.locator("#main [data-ehit-prot]").count()) await p.fill("#main [data-ehit-prot]", "1");
      await p.focus("#main [data-ehit-damage]");
      for (let i = 0; i < 30; i++) {
        const f = await p.evaluate(formFocus);
        if (f === null) break;
        if (f) bad.push(`${who}: after a Tab, ${f}`);
        await p.keyboard.press("Tab");
      }
      for (const damage of ["30", "300"]) { const off = await p.evaluate(formCue, damage); if (off) bad.push(`${who}: at ${damage} damage, ${off}`); }
      // An undo toast, up, at the form's top and its end.
      for (const at of ["start", "end"]) {
        await p.evaluate(a => { document.querySelector("#main [data-ehit-apply]").scrollIntoView({ block: a === "end" ? "end" : "nearest" });
          if (a === "start") document.querySelector("#main [data-ehit-damage]").scrollIntoView({ block: "center" });
          notice("Hit someone: a long undo message that wraps over two lines on a phone, to be sure of its height."); }, at);
        await p.waitForTimeout(450);
        const t = await p.evaluate(formToast); if (t) bad.push(`${who}: at the form's ${at}, ${t}`);
      }
      await p.evaluate(() => hideUndoToast());
      await p.click("#main [data-ehit-cancel]");
    }
    if (!seats) bad.push("no row asked for a PROT roll");
    if (!typed) bad.push("no typed PC");
    // Apply from the form's end leaves the HP line in view. The next row's Hit, its undo toast still up, leaves the field clear of it.
    let after = 0;
    for (const id of ids) {
      const hit = p.locator(`#main [data-ehit="${id}"]`);
      if (!await hit.count()) continue;
      const who = (await p.locator(`#main [data-erow="${id}"] .enc-name`).textContent()).trim();
      await hit.click();
      if (after++) {
        await p.waitForTimeout(450);
        const under = await p.evaluate(formUnder); if (under) bad.push(`${who}: after Hit with a toast up, ${under}`);
      }
      await p.fill("#main [data-ehit-damage]", "3");
      if (await p.locator("#main [data-ehit-prot]").count()) await p.fill("#main [data-ehit-prot]", "1");
      await p.evaluate(() => document.querySelector("#main [data-ehit-apply]").scrollIntoView({ block: "end" }));
      await p.click("#main [data-ehit-apply]");
      if (await p.locator("dialog[open]").count()) await p.click("dialog[open] .btn.primary");
      await p.waitForTimeout(400);
      const m = await p.evaluate(hitLine, id);
      if (m.top < m.ceil - 1 || m.bottom > m.floor + 1) bad.push(`${who}: after Apply the HP line is out of view (${m.top}–${m.bottom}, bar ${m.ceil}, floor ${m.floor})`);
      await p.waitForTimeout(700);
    }
    // Contrast, both themes, on the acting row and another.
    const two = await p.evaluate(() => { const ids = [...document.querySelectorAll("#main [data-ehit]")].map(x => x.dataset.ehit);
      const on = ids.find(i => document.querySelector(`#main [data-erow="${i}"]`).classList.contains("active")), off = ids.find(i => i !== on);
      return [on, off].filter(Boolean); });
    if (two.length < 2) bad.push("contrast: no acting row and another to read");
    for (const theme of ["dark", "light"]) for (const id of two) {
      await p.evaluate(t => document.documentElement.setAttribute("data-theme", t), theme);
      await p.click(`#main [data-ehit="${id}"]`);
      await p.fill("#main [data-ehit-damage]", "300");
      if (await p.locator("#main [data-ehit-prot]").count()) await p.fill("#main [data-ehit-prot]", "1");
      for (const x of await p.evaluate(formContrast)) bad.push(`contrast, ${theme}: ${x}`);
      await p.click("#main [data-ehit-cancel]");
    }
    if (errors.length) bad.push(`page error: ${errors.join("; ")}`);
    rows.push({ width: `hitform ${z.width}×${z.height}${z.touch ? " touch" : ""}`, screen: `${ids.length} forms; tallest check ${tall.check}, result ${tall.preview}, foot ${tall.foot}`,
      layout: bad.length ? [...new Set(bad)].slice(0, 6).join("; ") : "ok", ok: !bad.length });
    await c.close();
  }
}

// A running fight's bar rests where it sticks (Ken, TM2): at the top of the page it sits right under the header, turn by
// turn, through Finish the round and into the next, by turn and by side. A planned fight's bar keeps its place in the page.
const BAR_WIDTHS = [{ width: 1940, height: 1000 }, { width: 768, height: 1024, touch: true }, { width: 390, height: 844, touch: true }];
async function barRests(browser, file, rows, sizes = BAR_WIDTHS) {
  const seed = tableSeed();
  for (const z of sizes) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
      [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(), errors = [], bad = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-topen]");
    await p.click('[data-tn="fight"]');
    await p.waitForTimeout(200);
    // The bar's top less the header's foot, at the top of the page and again well down it.
    const gap = () => p.evaluate(() => {
      const at = y => { __pg().scrollTop = y; return Math.round((document.querySelector("#main .enc-bar").getBoundingClientRect().top - document.querySelector("header.top").getBoundingClientRect().bottom) * 10) / 10; };
      const top = at(0), down = at(400); __pg().scrollTop = 0; return { top, down };
    });
    let measured = 0;
    const rests = async what => { const g = await gap(); measured++; if (Math.abs(g.top) > 0.6 || Math.abs(g.down) > 0.6) bad.push(`${what}: ${g.top}px under the header at the top of the page, ${g.down}px scrolled`); };
    const next = async () => { await p.click("#main .enc-bar [data-enext]"); await p.waitForTimeout(150); };
    await rests("opened");
    for (let i = 0; i < 20 && !(await p.locator("#main .enc-bar [data-efinish]").count()); i++) { await next(); await rests(`turn ${i + 2}`); }
    for (const inp of await p.locator("#main [data-esrc]").all()) await inp.fill("4");
    await p.click("#main .enc-bar [data-efinish]"); await p.waitForTimeout(700);
    await rests("after Finish the round");
    for (let i = 0; i < 3; i++) { await next(); await rests(`the next round's turn ${i + 2}`); }
    await p.click('#main [data-eby="wave"]'); await p.waitForTimeout(200);
    await rests("by side");
    await p.evaluate(() => { S.encOpen = Engine.addEncounter(S.table, { name: "Later" }).id; renderTable(); __pg().scrollTop = 0; });
    const planned = await p.evaluate(() => { const bar = document.querySelector("#main .enc-bar"); return Math.round(bar.getBoundingClientRect().top - document.querySelector("#main").getBoundingClientRect().top); });
    if (planned !== (z.width <= 1060 ? 20 : 26)) bad.push(`a planned fight's bar is ${planned}px into the page`);
    if (errors.length) bad.push(`page error: ${errors.join("; ")}`);
    rows.push({ width: `bar ${z.width}×${z.height}${z.touch ? " touch" : ""}`, screen: `${measured} places`, layout: bad.length ? bad.slice(0, 6).join("; ") : "ok", ok: !bad.length });
    await c.close();
  }
}

// TM2 (Decision 371): hits you can see, in real layout. On the clinic fight and 13 rows, with the undo toast up: after a real
// Hit on each row (Hurt where a row has no Hit) and a Heal by Enter, the row's HP line is below the pinned bar and above the
// toast, and nothing scrolls sideways while the float is up. A hit off the strip's edge has the chip in view during the hold
// and the actor in view at the end. The Condition mark touches no name or initials, measured on the letters.
const HIT_WIDTHS = [{ width: 375, height: 812 }, { width: 390, height: 844, touch: true }, { width: 844, height: 390, touch: true },
  { width: 768, height: 1024, touch: true }, { width: 1024, height: 768 }];
const hitLine = id => {
  const R = el => el.getBoundingClientRect(), row = document.querySelector(`#main [data-erow="${id}"]`), line = row.querySelector(".enc-health"),
    bar = document.querySelector("#main .enc-bar"), toast = document.getElementById("undotoast");
  const floor = toast && !toast.hidden ? R(toast).top : window.innerHeight, de = document.documentElement;
  return { top: Math.round(R(line).top), bottom: Math.round(R(line).bottom), ceil: Math.round(R(bar).bottom), floor: Math.round(floor),
    over: de.scrollWidth - de.clientWidth, toast: !!toast && !toast.hidden };
};
const HIT_FIGHTS = HIT_WIDTHS.flatMap(z => [7, 13].map(rowsWanted => ({ z, rowsWanted })));
async function hitFloors(browser, file, rows, fights = HIT_FIGHTS) {
  const seed = tableSeed();
  for (const { z, rowsWanted } of fights) {
    const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
      [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(), errors = [], bad = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-topen]");
    await p.click('[data-tn="fight"]');
    await p.evaluate(n => {
      const e = Engine.encounterView(S.table, S.encOpen).encounter;
      for (let i = e.rows.length; i < n; i++) { const r = Engine.addParticipant(S.table, e.id, { kind: "pc", name: ["WMW Mercer", "Wulfgar Mwangi Wolanski", "Mo Wei", "Zed", "Iris Vale", "Lou"][i - 7] });
        Engine.editParticipant(S.table, e.id, r.id, { hp: 40, levels: 8 }); }
      tableChange(() => {});
    }, rowsWanted);
    await p.waitForTimeout(150);
    const ids = await p.evaluate(() => [...document.querySelectorAll("#main [data-erow]")].map(x => x.dataset.erow));
    const judge = async (id, what) => {
      const m = await p.evaluate(hitLine, id);
      if (!m.toast) bad.push(`${what}: no undo toast`);
      if (m.top < m.ceil - 1) bad.push(`${what}: the HP line is under the bar (${m.top}–${m.bottom}, bar ${m.ceil})`);
      if (m.bottom > m.floor + 1) bad.push(`${what}: the HP line is under the toast (${m.top}–${m.bottom}, toast ${m.floor})`);
      if (m.over) bad.push(`${what}: the page scrolls sideways by ${m.over}px`);
    };
    let cut = 0;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i], row = `#main [data-erow="${id}"]`;
      const hit = p.locator(`${row} [data-ehit="${id}"]`);
      if (await hit.count()) {
        await hit.click();
        await p.fill("#main [data-ehit-damage]", "3");
        if (await p.locator("#main [data-ehit-prot]").count()) await p.fill("#main [data-ehit-prot]", "1");
        await p.click("#main [data-ehit-apply]");
        if (await p.locator("dialog[open]").count()) await p.click("dialog[open] .btn.primary");
      } else {
        await p.locator(`${row} [data-emore] summary`).click();
        await p.click(`${row} [data-edmg="${id}|1"]`); await p.fill("#main [data-edmgn]", "3"); await p.press("#main [data-edmgn]", "Enter");
      }
      await p.waitForTimeout(80);
      await judge(id, `a hit on row ${i + 1}`);
      await p.waitForTimeout(1100);
      await p.click(`${row} [data-edmg="${id}|-1"]`); await p.fill("#main [data-edmgn]", "1"); await p.press("#main [data-edmgn]", "Enter");
      await p.waitForTimeout(80);
      await judge(id, `a heal on row ${i + 1}`);
      await p.waitForTimeout(1100);
      // The HP line in view just above the toast, with the row's foot cut off: a heal asks for no scroll. (Focus going
      // back to a button under the fold moves the page on its own, so the calls are counted, not the pixels.)
      await p.click(`${row} [data-edmg="${id}|-1"]`); await p.fill("#main [data-edmgn]", "1");
      const set = await p.evaluate(id => {
        const li = document.querySelector(`#main [data-erow="${id}"]`), line = li.querySelector(".enc-health"), bar = document.querySelector("#main .enc-bar"), toast = document.getElementById("undotoast");
        if (!toast || toast.hidden) return false;
        const floor = toast.getBoundingClientRect().top;
        __pg().scrollTop += line.getBoundingClientRect().bottom - (floor - 12);
        const at = line.getBoundingClientRect();
        if (!(at.top >= bar.getBoundingClientRect().bottom && at.bottom <= floor - 9 && li.getBoundingClientRect().bottom > floor)) return false;
        const real = Element.prototype.scrollIntoView; window.__asked = 0;
        Element.prototype.scrollIntoView = function (o) { window.__asked++; return real.call(this, o); };
        window.__unask = () => { Element.prototype.scrollIntoView = real; };
        return true;
      }, id);
      await p.keyboard.press("Enter");
      await p.waitForTimeout(80);
      if (set) {
        cut++;
        const asked = await p.evaluate(() => { window.__unask(); return window.__asked; });
        if (asked) bad.push(`a heal on row ${i + 1}, foot cut off: the page was asked to scroll ${asked} times with the HP line in view`);
        await judge(id, `a heal on row ${i + 1}, foot cut off`);
      }
      await p.waitForTimeout(1100);
    }
    if (!cut) bad.push("no row had its foot cut off with the HP line in view");
    // A hit off the strip: the first row whose chip is out of view.
    await p.waitForTimeout(900);
    const off = await p.evaluate(() => {
      const s = document.querySelector("#main .enc-strip"), sr = s.getBoundingClientRect();
      const c = [...s.querySelectorAll("[data-echip]")].find(c => { const r = c.getBoundingClientRect(); return r.left < sr.left - 1 || r.right > sr.right + 1; });
      return c ? c.dataset.echip : null;
    });
    const inView = id => p.evaluate(id => { const s = document.querySelector("#main .enc-strip"), c = s.querySelector(id ? `[data-echip="${id}"]` : '[aria-current="true"]'), a = s.getBoundingClientRect(), b = c.getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1; }, id);
    if (off) {
      await p.evaluate(id => tableChange(() => Engine.participantDamage(S.table, S.encOpen, id, 2)), off);
      await p.waitForTimeout(700);
      if (!await inView(off)) bad.push("the hit chip is off the strip during the hold");
      await p.waitForTimeout(1500);
      if (!await inView(null)) bad.push("the actor is off the strip at the end");
    } else if (z.width <= 390) bad.push("no chip was off the strip to hit");
    // The mark against every name and initials: everyone with a Condition, then folded by Next.
    await p.evaluate(() => { const e = Engine.encounterView(S.table, S.encOpen); e.rows.forEach(v => Engine.participantAddCondition(S.table, S.encOpen, v.row.id, { id: "prone" })); tableChange(() => {}); });
    const marks = () => p.evaluate(() => { const hit = [];
      for (const chip of document.querySelectorAll("#main .enc-strip .enc-chip")) {
        const m = chip.querySelector(".enc-chip-cond"), name = chip.querySelector(".enc-chip-name"); if (!m) continue;
        const rg = document.createRange(); rg.selectNodeContents(name); const a = m.getBoundingClientRect(), t = rg.getBoundingClientRect(), n = name.getBoundingClientRect();
        const l = Math.max(t.left, n.left), r = Math.min(t.right, n.right);
        // The letters themselves, not their line box: the font's ink above and below the baseline.
        const cs = getComputedStyle(name), g = document.createElement("canvas").getContext("2d"); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const ink = g.measureText(name.textContent), base = t.top + ink.fontBoundingBoxAscent;
        // A cut name ends in "…", low dots: the letters stop where it starts.
        const end = name.scrollWidth > name.clientWidth ? n.right - g.measureText("…").width : r;
        if (a.left < end - 0.5 && a.right > l && a.top < base + ink.actualBoundingBoxDescent && a.bottom > base - ink.actualBoundingBoxAscent + 0.5) hit.push(`${name.textContent} (mark ${Math.round(a.left)}–${Math.round(a.right)} × ${a.top.toFixed(1)}–${a.bottom.toFixed(1)}, letters ${Math.round(l)}–${Math.round(r)} × ${(base - ink.actualBoundingBoxAscent).toFixed(1)}–${(base + ink.actualBoundingBoxDescent).toFixed(1)})`);
      }
      return { hit, count: document.querySelectorAll("#main .enc-strip .enc-chip-cond").length }; });
    for (let i = 0; i < 30; i++) {
      const m = await marks();
      if (m.hit.length) { bad.push(`the Condition mark is on ${m.hit.join(", ")}`); break; }
      if (!m.count) { bad.push("no Condition marks"); break; }
      if (!(await p.locator("#main .enc-bar [data-enext]").count())) break;
      await p.click("#main .enc-bar [data-enext]"); await p.waitForTimeout(400);
    }
    if (errors.length) bad.push(`page error: ${errors.join("; ")}`);
    rows.push({ width: `hits ${z.width}×${z.height}${z.touch ? " touch" : ""}`, screen: `${rowsWanted} rows`, layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
    await c.close();
  }
}

// I3 (Decision 318): where the table's beats land, measured in a real layout, from where Playwright's own click leaves the control (never
// a centred one: I2's centred button hid MF1's edge, and its first nudge hid the toast). The Dead Air sample's running encounter at 1280px
// and 375px: Next four times (the bar's stamped name inside the viewport under the header, the acting row inside the viewport and
// above the undo toast, its edge drawn), Next session's clock line + from Tonight's chip (the stamped Full inside the viewport and above
// the toast), and Write on the open session (the heading and every printed line inside the viewport and above the toast). No sideways
// scroll. Then under reduced motion (nothing running a frame after each press) and in the light theme (.co-mp resolves to --gold).
async function tableBeatFloors(browser, file, rows, sizes = NIGHT_WIDTHS) {
  const seed = tableSeed();
  const init = ([s, pk, pack, theme]) => { try { localStorage.setItem("shadows.feature.gm", "on"); if (theme) localStorage.setItem("shadows.theme", theme);
    localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} };
  const run = async (w, { reduced = false, light = false } = {}) => {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, reducedMotion: reduced ? "reduce" : "no-preference", colorScheme: light ? "light" : "dark" });
    await c.addInitScript(init, [seed.table, seed.packKey, seed.pack, light ? "light" : null]);
    const errors = [], bad = [], info = {};
    const open = async () => { const p = await c.newPage(); p.on("pageerror", e => errors.push(e.message)); await p.goto(pathToFileURL(file).href); await p.click("[data-topen]"); return p; };
    // What a beat must satisfy wherever it lands: inside the viewport, under the sticky header, above the toast, no sideways scroll.
    const judge = (p, what, sel, extra) => p.evaluate(([what, sel, extra, reduced]) => {
      const out = [], R = el => el.getBoundingClientRect(), vh = window.innerHeight, vw = document.documentElement.clientWidth;
      const hdr = document.querySelector("header.top"), bar = document.querySelector("#main .enc-bar"), toast = document.getElementById("undotoast");
      const floor = toast && !toast.hidden ? R(toast).top : vh, ceil = Math.max(hdr ? R(hdr).bottom : 0, bar ? R(bar).bottom : 0);
      const els = [...document.querySelectorAll(sel)];
      if (!els.length) return [`${what}: nothing matches ${sel}`];
      for (const el of els) {
        const r = R(el);
        if (r.top < (sel.includes("enc-status") ? (hdr ? R(hdr).bottom : 0) : ceil) - 1 || r.bottom > floor + 0.5 || r.left < -0.5 || r.right > vw + 0.5)
          out.push(`${what}: ${sel} at ${Math.round(r.top)}–${Math.round(r.bottom)} (header ${Math.round(ceil)}, toast/viewport ${Math.round(floor)} of ${vh})`);
      }
      const de = document.documentElement;
      if (de.scrollWidth !== de.clientWidth) out.push(`${what}: the page scrolls sideways by ${de.scrollWidth - de.clientWidth}px`);
      if (extra === "edge") {
        const row = document.querySelector("#main .enc-row.active"), ps = row && getComputedStyle(row, "::before");
        if (!reduced && !(row && row.classList.contains("beat-edge") && ps && ps.content !== "none" && parseFloat(ps.width) === 4)) out.push(`${what}: the acting row's edge isn't drawn`);
        else if (!reduced && getComputedStyle(row).borderLeftColor === ps.backgroundColor) out.push(`${what}: the acting row's border is already the edge's colour mid-beat (${ps.backgroundColor}), so the draw can't be seen`);
      }
      if (reduced) { if (document.getAnimations().length) out.push(`${what}: ${document.getAnimations().length} animation(s) running under reduced motion`); if (document.querySelector("#main [class*=beat-]")) out.push(`${what}: a beat class under reduced motion`); }
      return out;
    }, [what, sel, extra || "", reduced]);
    // Next ×3.
    {
      const p = await open();
      await p.click('[data-tn="fight"]');
      for (let i = 1; i <= 3; i++) {   // the fourth press is the round's reset, which has no acting row
        await p.click("[data-enext]"); await p.waitForTimeout(150);
        if (w.width > 640) bad.push(...await judge(p, `Next ${i}, the name`, "#main .enc-status [data-eactor]"));
        bad.push(...await judge(p, `Next ${i}, the row`, "#main .enc-row.active", "edge"));
        await p.waitForTimeout(300);   // the strip's slide is .28s
        const out = await p.evaluate(() => { const s = document.querySelector("#main .enc-strip"), a = s && s.querySelector('[aria-current="true"]');
          if (!a) return "no acting chip"; const r = s.getBoundingClientRect(), c = a.getBoundingClientRect();
          return c.left < r.left - 0.5 || c.right > r.right + 0.5 || c.bottom > window.innerHeight + 0.5 ? `the acting chip at ${Math.round(c.left)}–${Math.round(c.right)}, the strip ${Math.round(r.left)}–${Math.round(r.right)}` : ""; });
        if (out) bad.push(`Next ${i}: ${out}`);
      }
    }
    // A clock's + from Tonight's chip.
    {
      const p = await open();
      // The chip is the way there where the strip shows it; at phone width a running fight leads and the clock chip folds away, so the line is reached on the page.
      if (await p.locator('[data-tn="clock"]').isVisible()) await p.click('[data-tn="clock"]'); else await p.click('[data-tsec="sessions"]');
      await p.waitForTimeout(80);
      await p.click('[data-cline="CK-T9E5BJ91"] [data-clkplus]'); await p.waitForTimeout(250);
      bad.push(...await judge(p, "a clock's +, its Full", '[data-cline="CK-T9E5BJ91"] [data-cline-n]'));
      const full = await p.evaluate(() => { const n = document.querySelector('[data-cline="CK-T9E5BJ91"] [data-cline-n]'); return n && n.textContent + (n.classList.contains("beat-stamp") ? " stamped" : ""); });
      if (!reduced && full !== "Full stamped") bad.push(`a clock's +: the line reads ${JSON.stringify(full)}`);
    }
    // Write on the open session.
    {
      const p = await open();
      await p.click('[data-tsec="sessions"]'); await p.click("[data-sopen]"); await p.click("[data-co-open]");
      await p.click("[data-co-write]"); await p.waitForTimeout(100);
      bad.push(...await judge(p, "Write, the heading", "#main [data-coend-h]"));
      bad.push(...await judge(p, "Write, the lines", "#main .co-log > li"));
      const g = await p.evaluate(({ light }) => {
        const mp = document.querySelector("#main .co-mp"), probe = document.createElement("i"); probe.style.color = "var(--gold)"; document.body.appendChild(probe);
        const gold = getComputedStyle(probe).color; probe.remove();
        return { mp: mp ? getComputedStyle(mp).color : null, gold, lines: document.querySelectorAll("#main .co-log > .beat-print").length };
      }, { light });
      if (g.mp && g.mp !== g.gold) bad.push(`.co-mp is ${g.mp}, --gold is ${g.gold}`);
      if (light && g.gold === "rgb(242, 201, 76)") bad.push("the light theme still resolves --gold to the dark theme's gold");
      info.gold = g.gold; info.mp = !!g.mp;
    }
    await c.close();
    return { bad: [...bad, ...errors.map(e => `page error: ${e}`)], info };
  };
  for (const w of sizes) {
    for (const [label, opts] of [["", {}], ["reduced motion", { reduced: true }], ["light theme", { light: true }]]) {
      const r = await run(w, opts);
      rows.push({ width: w.name, screen: `the table's beats${label ? ": " + label : ""}`, layout: r.bad.length ? r.bad.join("; ") : `ok${r.info.mp ? ` (.co-mp seen, --gold ${r.info.gold})` : ""}`, ok: !r.bad.length });
    }
  }
}

// I4 (Decision 319): a file reads in. For each kind (a character, a table, a pack from Home, a pack from the Threats tab) the readout
// must sit under the header and above the toast, inside the viewport, take no tap and push nothing sideways; its text and its edge
// must show against its own panel; and it must be gone by 1.3s. Then under reduced motion (nothing drawn, nothing animating) and in
// the light theme, where --cyan is --frame and the edge has to be --gold to show.
async function readoutFloors(browser, file, rows, sizes = NIGHT_WIDTHS) {
  const seed = tableSeed();
  const init = ([theme]) => { try { localStorage.setItem("shadows.feature.gm", "on"); if (theme) localStorage.setItem("shadows.theme", theme); } catch (e) {} };
  const kinds = [
    { label: "a character", name: "dez.shadows.json", obj: seed.char, sel: "#file-import" },
    { label: "a table", name: "dead-air.shadows-table.json", obj: seed.table.table, sel: "#file-import" },
    { label: "a pack, from Home", name: "test.shadows-pack.json", obj: seed.pack.pack, sel: "#file-import" },
    { label: "a pack, from the Threats tab", name: "test.shadows-pack.json", obj: seed.pack.pack, sel: "#pack-file", threats: true },
  ];
  const measure = (reduced) => {
    const out = [], R = el => el.getBoundingClientRect(), vh = window.innerHeight, vw = document.documentElement.clientWidth, de = document.documentElement;
    const ro = document.getElementById("readout"), hdr = document.querySelector("header.top"), toast = document.getElementById("undotoast");
    if (reduced) { if (ro) out.push("a readout was drawn under reduced motion"); if (document.getAnimations().length) out.push(document.getAnimations().length + " animation(s) running under reduced motion"); return { out }; }
    if (!ro) return { out: ["no readout"] };
    const r = R(ro), hb = R(hdr).bottom;
    if (r.top < hb - 0.5) out.push("the readout's top " + Math.round(r.top) + " is above the header's bottom " + Math.round(hb));
    if (toast && !toast.hidden && r.bottom > R(toast).top + 0.5) out.push("the readout's bottom " + Math.round(r.bottom) + " runs into the toast at " + Math.round(R(toast).top));
    if (r.left < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) out.push("the readout leaves the viewport: " + Math.round(r.left) + "–" + Math.round(r.right) + ", bottom " + Math.round(r.bottom));
    for (const l of ro.querySelectorAll(".ro-line")) if (l.scrollWidth > l.clientWidth + 0.5) out.push("a line is cut off: " + l.textContent);
    if (de.scrollWidth !== de.clientWidth) out.push("the page scrolls sideways by " + (de.scrollWidth - de.clientWidth) + "px");
    const cs = getComputedStyle(ro);
    if (cs.pointerEvents !== "none") out.push("the readout takes the pointer");
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (hit && ro.contains(hit)) out.push("a tap at the readout's centre lands on it");
    const rgb = c => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = c => { const [a, b, d] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a + .7152 * b + .0722 * d; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const bg = cs.backgroundColor;
    for (const l of ro.querySelectorAll(".ro-line")) { const k = ratio(getComputedStyle(l).color, bg); if (k < 4.5) out.push("'" + l.textContent.slice(0, 20) + "' is " + k.toFixed(2) + ":1 on the panel"); }
    if (cs.borderLeftColor === cs.borderTopColor) out.push("the panel's edge " + cs.borderLeftColor + " is its border's colour");
    return { out, edge: cs.borderLeftColor, bg };
  };
  const run = async (w, { reduced = false, light = false } = {}) => {
    const errors = [], bad = [], info = {};
    for (const k of kinds) {
      // A fresh browser context per file: each read-in saves its table or pack, and the next must find Home and the Threats tab empty.
      const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, reducedMotion: reduced ? "reduce" : "no-preference", colorScheme: light ? "light" : "dark" });
      await c.addInitScript(init, [light ? "light" : null]);
      const p = await c.newPage(); p.on("pageerror", e => errors.push(e.message));
      await p.goto(pathToFileURL(file).href);
      if (k.threats) {
        await p.click("#btn-run-table"); await p.fill("#tbl-name", "Probe"); await p.click("#modal [data-nameyes]"); await p.click('[data-tsec="threats"]');
        await p.waitForSelector("#pack-file", { state: "attached" });
      }
      // "Gone by 1.3s" is counted in the page from when the readout is drawn, so a late start isn't read as a readout that stayed.
      await p.evaluate(() => { window.__readoutStayed = new Promise(done => new MutationObserver((_, o) => {
        if (!document.getElementById("readout")) return;
        o.disconnect(); setTimeout(() => done(!!document.getElementById("readout")), 1300);
      }).observe(document.body, { childList: true })); });
      await p.setInputFiles(k.sel, { name: k.name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(k.obj)) });
      await p.waitForTimeout(300);
      const m = await p.evaluate(measure, reduced);
      for (const o of m.out) bad.push(k.label + ": " + o);
      if (m.edge) info.edge = m.edge + " on " + m.bg;
      if (!reduced) {
        const spoke = await p.evaluate(() => (document.getElementById("undotoast") || {}).textContent || "");
        if (!/is in\.|is in play\.|slotted in|imported/.test(spoke)) bad.push(k.label + ": the toast says '" + spoke + "'");
        if (!m.out.includes("no readout") && await p.evaluate(() => window.__readoutStayed)) bad.push(k.label + ": the readout was still there at 1.3s");
      }
      await c.close();
    }
    return { bad: [...bad, ...errors.map(e => "page error: " + e)], info };
  };
  for (const w of sizes) {
    for (const [label, opts] of [["", {}], ["reduced motion", { reduced: true }], ["light theme", { light: true }]]) {
      const r = await run(w, opts);
      rows.push({ width: w.name, screen: "a file reads in" + (label ? ": " + label : ""), layout: r.bad.length ? r.bad.join("; ") : "ok" + (r.info.edge ? " (edge " + r.info.edge + ")" : ""), ok: !r.bad.length });
    }
  }
}

// T1 (Decision 325): two tabs on one character, in one browser context, from file://. A write in page A must reach page B as a
// `storage` event, so B's banner shows without B being touched; then a press in B must leave A's entry as it was. jsdom can only
// dispatch the event by hand; this is the one place a real browser's own delivery is checked under constraint 1.
async function twoTabsCheck(browser, file, rows) {
  const seed = JSON.stringify({ ch: lockedCharacter(), section: "main" });
  const key = "shadows.char.v1.TAG-AAAA-BBBB-CCCC";
  const c = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  await c.addInitScript(s => { try { if (!localStorage.getItem("shadows.active.v1") && !Object.keys(localStorage).some(k => k.startsWith("shadows.char.v1."))) localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
  const errors = [];
  let layout = "";
  try {
    const open = async () => { const p = await c.newPage(); p.on("pageerror", e => errors.push(e.message)); await p.goto(pathToFileURL(file).href); await p.click("[data-open]"); await p.waitForSelector(".main-grid"); return p; };
    const a = await open(), b = await open();
    await a.evaluate(() => commit("notes", "Notes", () => { S.ch.notes = "tab A"; }));
    try { await b.waitForSelector(".stale-banner", { timeout: 3000 }); }
    catch (e) { layout = "page B was not told: no storage event reached it from file://"; }
    if (!layout) {
      await b.evaluate(() => commit("notes", "Notes", () => { S.ch.notes = "tab B"; }));
      const kept = await b.evaluate(k => JSON.parse(localStorage.getItem(k)).ch.notes, key);
      if (kept !== "tab A") layout = "a press in page B wrote over page A's entry (" + kept + ")";
    }
    if (!layout && errors.length) layout = "page errors: " + errors.join("; ");
  } finally { await c.close(); }
  rows.push({ width: "all", screen: "two tabs (Decision 325)", layout: layout || "page B is told with no press, and a press there writes nothing", ok: !layout });
}

// WZ4 (Decision 378): a skill's rank strip on a phone, for a Professional's Focused Skill at World Coming Down (0 to 12).
// The presses are clicks made inside the page: Playwright's own tap() scrolls first, which would hide a jump.
async function rankStripFloors(page, w, rows) {
  await page.evaluate(() => {
    S.ch.creation.powerLevel = "wcd";
    S.ch.identity.archetype = "professional";
    S.ch.archetypeChoices.specialization = ["mercenary"];
    S.ch.skills = {};
    S.step = STEPS.findIndex(s => s.id === "skills");
    update();
  });
  const m = await page.evaluate(() => {
    const num = key => document.querySelector(`#main [data-ranks="${key}"]`);
    const top = key => num(key).getBoundingClientRect().top;
    const strip = () => document.querySelector("#main .ranks");
    const navTop = () => document.querySelector("#main .wiznav").getBoundingClientRect().top;
    const close = () => { if (S.rankOpen) num(S.rankOpen).click(); };
    const keys = [...document.querySelectorAll("#main [data-ranks]")].map(b => b.dataset.ranks);
    const focused = "skill|" + Engine.focusedSkillIds(S.ch)[0];
    const bad = [];
    // Every rank of the Focused Skill: 44px each and inside the page.
    num(focused).scrollIntoView({ block: "center" });
    num(focused).click();
    const chips = [...strip().querySelectorAll("button")];
    if (chips.length !== Engine.skillRankCap(S.ch, focused.split("|")[1]) + 1) bad.push(`${chips.length} ranks`);
    for (const c of chips) {
      const r = c.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) bad.push(`a rank ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push("a rank past the page");
    }
    const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (over > 0) bad.push(`page ${over}px wide`);
    const lines = new Set(chips.map(c => Math.round(c.getBoundingClientRect().top))).size;
    close();
    // The lowest row on the screen: its strip comes up clear of Continue's bar.
    num(focused).scrollIntoView({ block: "center" });
    const low = keys.filter(k => num(k).getBoundingClientRect().bottom < navTop()).pop();
    num(low).click();
    const gap = navTop() - strip().getBoundingClientRect().bottom;
    if (gap < 7.5) bad.push(`the lowest row's strip ${Math.round(gap)}px clear of Continue's bar`);
    close();
    // With a strip open above, opening one below leaves the tapped number where it was. The one above is put near the top
    // of the screen, so the one below has room for its strip over Continue's bar.
    const above = focused, below = keys[keys.indexOf(focused) + 2];
    num(above).scrollIntoView({ block: "start" });
    __pg().scrollTop -= 200;
    num(above).click();
    const was = top(below);
    num(below).click();
    const moved = top(below) - was;
    if (Math.abs(moved) > 1) bad.push(`the tapped number moved ${Math.round(moved)}px`);
    close();
    return { bad, n: chips.length, lines };
  });
  rows.push({ width: w.name, screen: `wizard: a skill's ranks open (${m.n} ranks, ${m.lines} lines)`, header: "", overflow: "",
    name: "", targets: m.bad.join(", ") || "ok", text: "", fold: "", ok: !m.bad.length });
}

// WZ2: the wizard between steps, at the phone widths. The bar at the bottom is as tall with the longest name it can give as with
// none, holds still while a step glides, a tap on the name leaves its place clear of the header and the line of points, and five
// fast presses leave nothing moving.
const STEP_WIDTHS = [{ name: "360px", width: 360, height: 740 }, { name: "375px", width: 375, height: 812 }, { name: "390px", width: 390, height: 844, touch: true }];
async function wizardSteps(browser, file, rows, sizes = STEP_WIDTHS) {
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("#btn-new");
    await page.click('[data-pl="heroic"]');
    const row = (screen, bad) => rows.push({ width: w.name, screen, header: "", overflow: "", name: "", targets: bad.join(", ") || "ok", text: "", fold: "", ok: !bad.length });

    row("wizard: the bar is as tall with every name as with none, for each Archetype", await page.evaluate(() => {
      const bad = [], nav = () => document.querySelector("#main .wiznav");
      S.ch.identity.name = "Mara Voss"; S.maxReached = STEPS.length - 1;
      let named = 0;
      for (const a of D.archetypes.filter(x => !x.retired)) {
        const specs = [null, ...((a.specialization || {}).options || []).slice(0, 1).map(o => o.id)];
        for (const spec of specs) {
          S.ch.identity.archetype = a.id; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
          if (spec) S.ch.archetypeChoices.specialization = [spec];
          S.step = STEPS.findIndex(s => s.id === "archetype"); update();
          const names = Engine.validate("archetype", S.ch).filter(i => i.todo).map(i => i.short);
          const btn = nav().querySelector(".wiznav-next"); if (!btn) continue;
          const tall = nav().offsetHeight, without = (() => { const x = btn.cloneNode(true); btn.remove(); const h = nav().offsetHeight; nav().append(x); return h; })();
          if (tall !== without) bad.push(`${a.id}: ${tall}px with words, ${without}px without`);
          const el = nav().querySelector(".next-name");
          for (const t of names) { el.textContent = t; named++; if (nav().offsetHeight !== without) bad.push(`${a.id}: "${t}" makes the bar ${nav().offsetHeight}px`); }
        }
      }
      if (named < 10) bad.push(`only ${named} names tried`);
      return [...new Set(bad)];
    }));

    // Review's bar has three buttons. The words share their row when they fit, and are never taller than the plain count
    // that stood there before (a "N left to do" span), with the longest wording any Review to-do can give.
    row("wizard: Review's bar is no taller with its longest words than with a plain count", await page.evaluate(() => {
      const bad = [], nav = () => document.querySelector("#main .wiznav"), names = new Set();
      for (const x of [...D.advantages, ...D.disadvantages, ...D.skills]) if (x.picks) names.add(`Finish ${x.name}`);
      for (const a of D.archetypes.filter(x => !x.retired)) {
        for (const spec of [null, ...((a.specialization || {}).options || []).map(o => o.id)]) {
          S.ch.identity.archetype = a.id; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
          if (spec) S.ch.archetypeChoices.specialization = [spec];
          for (const rolls of [{}, { focusStatBonus: 3 }]) {
            S.ch.archetypeChoices.rolls = { ...rolls };
            for (const i of Engine.validate("review", S.ch)) if (i.todo) names.add(i.short);
          }
        }
      }
      S.step = STEPS.length - 1; update();
      const btn = nav().querySelector(".wiznav-next"); if (!btn) return ["Review names nothing"];
      const plain = document.createElement("span"); plain.className = "wiznav-why"; plain.textContent = "9 left to do";
      btn.replaceWith(plain); const before = nav().offsetHeight; plain.replaceWith(btn);
      const el = btn.querySelector(".next-name"), longest = [...names].sort((a, b) => b.length - a.length).slice(0, 8);
      if (names.size < 10) bad.push(`only ${names.size} names tried`);
      for (const t of longest) { el.textContent = t; if (nav().offsetHeight > before) bad.push(`"${t}": ${nav().offsetHeight}px, ${before}px with a plain count`); }
      return bad;
    }));

    row("wizard: the bar holds still while a step glides", await page.evaluate(async () => {
      const bad = [], frame = () => new Promise(r => requestAnimationFrame(r));
      S.ch.identity.archetype = "arcanist"; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
      S.step = 1; update();
      for (const way of [1, 1, 1, -1, -1]) {
        goStep(S.step + way, way > 0);
        const nav = document.querySelector("#main .wiznav"), tops = [];
        for (let i = 0; i < 8; i++) { tops.push(nav.getBoundingClientRect().top); await frame(); }
        await new Promise(r => setTimeout(r, 300));
        tops.push(nav.getBoundingClientRect().top);
        if (Math.max(...tops) - Math.min(...tops) > 0.5) bad.push(`step ${S.step}: the bar moved ${Math.round(Math.max(...tops) - Math.min(...tops))}px`);
        if (document.documentElement.scrollWidth > innerWidth) bad.push(`step ${S.step}: the page widened`);
      }
      return bad;
    }));

    row("wizard: a tap on the name leaves its place under everything pinned", await page.evaluate(async () => {
      const bad = [], settle = async () => { let last = -1, still = 0; for (let i = 0; i < 240 && still < 20; i++) { await new Promise(r => requestAnimationFrame(r)); const y = __pg().scrollTop; still = y === last ? still + 1 : 0; last = y; } };
      for (const [arch, from] of [["arcanist", "archetype"], ["professional", "review"]]) {
        S.ch.identity.archetype = arch; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
        S.step = STEPS.findIndex(s => s.id === from); update(); scrollPageTop();
        const btn = document.querySelector("#main .wiznav-next"), at = btn.dataset.nextAt;
        btn.click();
        await new Promise(r => setTimeout(r, 1500)); await settle();   // the browser's smooth scroll can be slow to start
        const el = document.querySelector(`#main [data-todo="${at}"]`);
        const foot = Math.max(document.querySelector("header.top").getBoundingClientRect().bottom, document.querySelector("aside.vitals").getBoundingClientRect().bottom,
          ...[...document.querySelectorAll("#main .jumpbar.sticky")].map(e => e.getBoundingClientRect().bottom));
        const top = el.getBoundingClientRect().top, room = __pg().scrollHeight - __pg().scrollTop - innerHeight;
        if (top < foot - 0.5) bad.push(`${at}: ${Math.round(foot - top)}px under what's pinned`);
        if (top > foot + 40 && room > 1) bad.push(`${at}: stopped ${Math.round(top - foot)}px below it`);
      }
      return bad;
    }));

    // A place whose control is further down than a screen: the page goes on far enough to show it, above the bar.
    row("wizard: a tap on the name keeps its control on the screen", await page.evaluate(async () => {
      const bad = [];
      S.ch.identity.archetype = "arcanist"; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
      S.step = STEPS.findIndex(s => s.id === "archetype"); update(); scrollPageTop();
      const btn = document.querySelector("#main .wiznav-next"), mark = document.querySelector(`#main [data-todo="${btn.dataset.nextAt}"]`);
      const gap = document.createElement("div"); gap.style.height = "1200px"; mark.after(gap);
      btn.click();
      await new Promise(r => setTimeout(r, 2500));
      const c = document.activeElement.getBoundingClientRect(), bar = document.querySelector("#main .wiznav").getBoundingClientRect();
      if (!document.querySelector("#main").contains(document.activeElement)) bad.push("no control took the keyboard");
      else if (c.bottom > bar.top + 0.5) bad.push(`its control is ${Math.round(c.bottom - bar.top)}px under the bar`);
      return bad;
    }));

    row("wizard: five fast presses leave nothing moving", await page.evaluate(async () => {
      const bad = [];
      S.step = 6; update();
      for (let i = 0; i < 5; i++) document.querySelector('#main [data-nav="-1"]').click();
      // Wait for the glides to finish, not a fixed time; after 3 seconds give up, so one that never ends still fails.
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const glides = () => document.getAnimations().filter(a => a.playState === "running" && /^(wizIn|ledgerSlide|tagPrint|nightStamp|ringOut)$/.test(a.animationName || ""));
      await Promise.race([Promise.all(glides().map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 3000))]);
      if (S.step !== 1) bad.push(`five Back presses from step 6 landed on ${S.step}`);
      const moving = glides();
      if (moving.length) bad.push(moving.map(a => a.animationName).join(", ") + " still running");
      return bad;
    }));

    // Decision 391: after a change of Archetype the tapped card holds still, the toast (the longest one too) sits clear of the bar,
    // the line's button takes a finger and nothing scrolls sideways.
    for (const [screen, arch, to, over] of [["an Arcanist to Vampire", "arcanist", "vampire", false], ["the longest toast", "professional", "vampire", true]]) {
      await page.evaluate(([from, over]) => {
        S.ch = Engine.newCharacter(); S.ch.creation.powerLevel = "heroic"; S.ch.identity.name = "Mara Voss"; S.ch.identity.archetype = from;
        const ac = S.ch.archetypeChoices;
        if (from === "arcanist") {
          ac.specialization = D.archetypes.find(a => a.id === from).specialization.options.slice(0, 2).map(o => o.id);
          ac.rolls = { focusStatBonus: 5, startingSpells: 2 }; ac.focusAllocation = { INT: 2 };
          let got = 0; for (const s of D.spells) if (got < 3 && Engine.canAddStartingSpell(S.ch, s.id).ok !== false && Engine.addSpell(S.ch, s.id).ok) got++;
          S.ch.advantages.push({ id: "ambidextrous", rank: 1, notes: "" });
        } else {
          ac.specialization = ["enforcer"];
          ac.naturalAdvantages = [{ id: "educated", rank: 1 }]; S.ch.advantages.push({ id: "educated", rank: 1, notes: "", source: "natural" });
          let left = Engine.skillPool(S.ch).total;
          for (const s of D.skills) { const n = Math.min(left, Engine.skillRankCap(S.ch, s.id) || 0); if (n > 0) S.ch.skills[s.id] = { rank: n, ipe: 0 }; left -= n; }
        }
        S.step = STEPS.findIndex(s => s.id === "archetype"); S.maxReached = STEPS.length - 1; update(); scrollPageTop();
        document.querySelector("#undotoast [data-toastclose]")?.click();
      }, [arch, over]);
      const card = `#main [data-arch="${to}"]`;
      await page.locator(card).evaluate(el => el.scrollIntoView({ block: "center" }));
      const top = () => page.$eval(card, el => el.getBoundingClientRect().top), before = await top();
      await page.click(card);
      await page.waitForTimeout(400);
      const moved = await top() - before;
      row(`wizard: ${screen} moves nothing, keeps the bar clear and gives Undo a finger's room`, await page.evaluate(([moved, over]) => {
        const bad = [], toast = document.querySelector("#undotoast"), nav = document.querySelector("#main .wiznav"), btn = document.querySelector("#main [data-wizback]");
        if (Math.abs(moved) > 0.5) bad.push(`the card moved ${Math.round(moved)}px`);
        if (toast.hidden) return ["no toast"];
        if (over && !/Look at .+ again/.test(toast.textContent)) bad.push("not the longest toast: " + toast.textContent.slice(0, 40));
        const t = toast.getBoundingClientRect(), n = nav.getBoundingClientRect();
        if (t.bottom > n.top) bad.push(`the toast is ${Math.round(t.bottom - n.top)}px over the bar`);
        if (t.left < 0 || t.right > innerWidth) bad.push("the toast runs off the side");
        if (!btn) bad.push("no line");
        else {
          const line = btn.closest(".wiz-back"), box = line.getBoundingClientRect(), words = line.querySelector("p").getBoundingClientRect(), b = btn.getBoundingClientRect();
          const above = box.top - line.previousElementSibling.getBoundingClientRect().bottom, below = line.nextElementSibling.getBoundingClientRect().top - box.bottom;
          if (b.height < 44) bad.push(`the line's button is ${b.height}px`);
          if (b.top - words.bottom < 4) bad.push("the line's button crowds its words");
          if (above < 12) bad.push(`the line is ${Math.round(above)}px under the cards`);
          if (below < 12) bad.push(`the line is ${Math.round(below)}px above the choices`);
        }
        if (document.documentElement.scrollWidth > innerWidth) bad.push("the page widened");
        return bad;
      }, [moved, over]));
    }

    // The bar is sticky: it rises at the end of a page and on a short one, and the toast goes with it. Each of its buttons is
    // still the thing a finger lands on.
    for (const [screen, step, size] of [["the end of the Archetype step", "archetype"], ["History", "history"], ["the end of Review", "review"], ["Review on a desktop", "review", { width: 1280, height: 900 }]]) {
      await page.setViewportSize(size || { width: w.width, height: w.height });
      await page.evaluate(step => {
        S.ch = Engine.newCharacter(); S.ch.creation.powerLevel = "heroic"; S.ch.identity.name = "Mara Voss"; S.ch.identity.archetype = "arcanist";
        S.ch.archetypeChoices.rolls = { focusStatBonus: 4 };
        S.step = STEPS.findIndex(s => s.id === "archetype"); S.maxReached = STEPS.length - 1; update();
        document.querySelector('#main [data-arch="vampire"]').click();
        if (step !== "archetype") goStep(STEPS.findIndex(s => s.id === step));
      }, step);
      await page.waitForTimeout(400);
      if (step !== "history") await page.evaluate(() => pageScrollBy(1e6));
      await page.waitForTimeout(150);
      row(`wizard: the toast covers no button of the bar at ${screen}`, await page.evaluate(() => {
        const bad = [], toast = document.querySelector("#undotoast"), nav = document.querySelector("#main .wiznav");
        if (toast.hidden) return ["no toast"];
        for (const el of nav.querySelectorAll("button, a")) {
          const r = el.getBoundingClientRect(); if (!r.width) continue;
          const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (at && toast.contains(at)) bad.push(`the toast covers "${el.textContent.trim().slice(0, 20)}"`);
        }
        const t = toast.getBoundingClientRect(), n = nav.getBoundingClientRect();
        if (t.bottom > n.top && t.top < n.bottom) bad.push(`the toast (${Math.round(t.top)}–${Math.round(t.bottom)}) is over the bar (${Math.round(n.top)}–${Math.round(n.bottom)})`);
        if (t.top < 0) bad.push("the toast is off the top");
        document.querySelector("#undotoast [data-toastclose]").click();
        return bad;
      }));
    }

    if (errors.length) row("wizard: between steps, errors", errors);
    await c.close();
  }
}

// WZ3 (Decisions 383 and 384): picks and points, with touch at the phone widths. Every + stays where it was tapped (a stat's all
// the way from 4 to 10), the last pick of each Archetype's specialization and the last free Natural Advantage rank leave the tapped
// control where it was, and a row's print stays in its cell, off the stepper, in two lines at most, without widening or growing the page.
async function wizardPicks(browser, file, rows, sizes = STEP_WIDTHS) {
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: true, isMobile: true });
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("#btn-new");
    await page.click('[data-pl="heroic"]');
    const row = (screen, bad) => rows.push({ width: w.name, screen, header: "", overflow: "", name: "", targets: bad.join(", ") || "ok", text: "", fold: "", ok: !bad.length });
    await page.addScriptTag({ content: `
      window.__wz = {
        open(step, set) { S.ch = Engine.newCharacter(); S.ch.creation.powerLevel = "heroic"; S.ch.identity.name = "Mara Voss";
          for (const id of Object.keys(S.ch.stats)) S.ch.stats[id].base = 4; if (set) set(S.ch);
          S.step = STEPS.findIndex(s => s.id === step); S.maxReached = STEPS.length - 1; update(); },
        // Presses the control the way a finger does, and says how far it moved. A page that can't scroll that far is left out.
        press(sel) {
          const el = () => document.querySelector("#main " + sel), a = el(); if (!a || a.disabled) return null;
          a.scrollIntoView({ block: "center" });
          const was = a.getBoundingClientRect().top; a.click();
          const b = el(); if (!b || b.closest("[hidden]")) return { gone: true };
          const box = __pg(), end = box.scrollTop <= 0 || box.scrollTop >= box.scrollHeight - box.clientHeight - 1;
          return { moved: Math.round(b.getBoundingClientRect().top - was), end };
        },
        // What the print on the page covers and how it sits.
        print() {
          const p = document.querySelector("#main .wz-print"); if (!p) return null;
          const r = p.getBoundingClientRect(), cell = p.parentElement, st = cell.matches(".controls") ? cell.querySelector(".stepper") : cell.closest(".alloc-row").querySelector(".stepper");
          const s = st.getBoundingClientRect(), k = cell.getBoundingClientRect(), bad = [];
          if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push("off the screen");
          if (r.right > s.left + 0.5 && r.left < s.right - 0.5 && r.bottom > s.top + 0.5 && r.top < s.bottom - 0.5) bad.push("over the stepper");
          if (!cell.matches(".controls") && (r.left < k.left - 0.5 || r.right > k.right + 0.5)) bad.push("out of its cell");
          const lines = Math.round((r.height - 6) / parseFloat(getComputedStyle(p).lineHeight));
          if (lines > 2) bad.push(lines + " lines");
          if (document.documentElement.scrollWidth > innerWidth) bad.push("the page widened");
          const tall = __pg().scrollHeight; p.remove(); const without = __pg().scrollHeight; cell.appendChild(p);
          if (tall > without) bad.push("the page grew " + (tall - without) + "px");
          return { text: p.textContent, bad };
        },
      };` });

    const said = new Set();
    row("wizard: every + stays where it was tapped, and its print fits", await page.evaluate(said => {
      const bad = [], seen = new Set();
      const tap = (label, sel) => {
        const got = __wz.press(sel); if (!got || got.gone) return !!got;
        if (Math.abs(got.moved) > 1 && !got.end) bad.push(`${label}: moved ${got.moved}px`);
        const p = __wz.print(); if (p) { seen.add(p.text); for (const b of p.bad) bad.push(`${label} "${p.text}": ${b}`); }
        return true;
      };
      for (const s of D.stats) {
        __wz.open("stats");
        for (let v = 4; v < 10; v++) if (!tap(`stat ${s.id} to ${v + 1}`, `[data-step="stat|${s.id}|1"]`)) break;
      }
      const sweep = (step, set, label) => {
        __wz.open(step, set);
        const keys = [...document.querySelectorAll('#main [data-step$="|1"]:not([disabled])')].map(b => b.dataset.step);
        for (const k of keys) { __wz.open(step, set); tap(`${label} ${k}`, `[data-step="${k}"]`); }
      };
      sweep("skills", null, "skills");
      sweep("character-points", null, "points");
      sweep("character-points", ch => { ch.identity.archetype = "arcanist"; ch.archetypeChoices.specialization = [D.archetypes.find(a => a.id === "arcanist").specialization.options[0].id]; ch.stats.BOD.base = 7; }, "points, arcanist");
      for (const a of D.archetypes.filter(x => !x.retired)) for (const o of ((a.specialization || {}).options || []).slice(0, 2))
        sweep("archetype", ch => { ch.identity.archetype = a.id; ch.archetypeChoices.specialization = [o.id]; ch.archetypeChoices.rolls = { focusStatBonus: 3 }; }, `${a.id} ${o.id}`);
      window.__said = [...seen];
      return [...new Set(bad)].slice(0, 12);
    }));
    for (const t of await page.evaluate(() => window.__said)) said.add(t);

    row("wizard: the last pick of each specialization, and the last natural rank, stay where they were tapped", await page.evaluate(() => {
      const bad = []; let folded = 0;
      for (const a of D.archetypes.filter(x => !x.retired && ((x.specialization || {}).options || []).length)) {
        for (const order of ["last first", "first first"]) {
          __wz.open("archetype", ch => { ch.identity.archetype = a.id; });
          const need = Engine.specializationNeed(S.ch), ids = a.specialization.options.map(o => o.id);
          const picks = (order === "last first" ? [...ids].reverse() : ids).slice(0, Math.max(1, need));
          for (const id of picks) {
            const got = __wz.press(`[data-spec="${id}"]`);
            if (got && !got.gone && Math.abs(got.moved) > 1 && !got.end) bad.push(`${a.id} ${order}, ${id}: moved ${got.moved}px`);
          }
          if (document.querySelector("#main .pick.folded")) folded++;
          const nat = () => document.querySelector('#main [data-step^="natadv|"][data-step$="|1"]:not([disabled])');
          for (let i = 0; i < 20 && nat(); i++) {
            const key = nat().dataset.step, got = __wz.press(`[data-step="${key}"]`);
            if (got && !got.gone && Math.abs(got.moved) > 1 && !got.end) bad.push(`${a.id} ${key}: moved ${got.moved}px`);
          }
        }
      }
      if (!folded) bad.push("no list folded, so this proves nothing");
      return [...new Set(bad)].slice(0, 12);
    }));

    // A checkbox redraws on its change, which comes after its click: tapped on the box, then on its label.
    if (w.width <= 375) {
      const bad = [];
      for (const [by, sel] of [["box", "#main [data-stat-rolled]"], ["label", "#main label:has([data-stat-rolled]) span"]]) {
        await page.evaluate(() => __wz.open("power-level"));
        const at = () => page.evaluate(() => Math.round(document.querySelector("#main [data-stat-rolled]").getBoundingClientRect().top));
        await page.evaluate(() => document.querySelector("#main [data-stat-rolled]").scrollIntoView({ block: "center" }));
        const was = await at();
        await page.tap(sel);
        const moved = await at() - was;
        if (!await page.evaluate(() => S.ch.creation.statMethod === "rolled")) bad.push(`by its ${by}: didn't tick`);
        if (Math.abs(moved) > 1) bad.push(`by its ${by}: moved ${moved}px`);
      }
      row("wizard: a tapped checkbox stays where it was, by the box or its label", bad);
    }

    // A + pressed while a number waits in its box, typed and tapped for real: the box's change fires inside the tap.
    if (w.width <= 375) {
      const bad = [], plus = '#main [data-step="stat|BOD|1"]';
      // Under 640px a stat has no box to type in (Decision 404), so this row is pressed at 900px.
      await page.setViewportSize({ width: 900, height: w.height });
      await page.evaluate(() => __wz.open("stats", ch => { ch.stats.BOD.base = 5; }));
      await page.tap('#main [data-val="stat|BOD"]');
      await page.keyboard.press("Control+A");
      await page.keyboard.type("6");
      await page.evaluate(sel => document.querySelector(sel).scrollIntoView({ block: "center" }), plus);
      const at = () => page.evaluate(sel => Math.round(document.querySelector(sel).getBoundingClientRect().top), plus);
      const was = await at();
      await page.tap(plus);
      const moved = await at() - was;
      const got = await page.evaluate(() => ({ bod: S.ch.stats.BOD.base, print: (__wz.print() || {}).text || "nothing" }));
      if (got.bod !== 7) bad.push(`BOD is ${got.bod}, not 7`);
      if (Math.abs(moved) > 1) bad.push(`moved ${moved}px`);
      if (got.print !== "+1 TOL · +1 WILL · +5 HP") bad.push(`printed ${got.print}`);
      row("wizard: a + pressed while a number waits in its box stays put and prints its own part (at 900px)", bad);
      await page.setViewportSize({ width: w.width, height: w.height });
    }

    console.log(`wizard prints @${w.name}: ${[...said].sort().join(" | ")}`);
    if (errors.length) row("wizard: picks and points, errors", errors);
    await c.close();
  }
}

// Home, every sheet tab, the widest strips and the wizard, at each width.
async function everyTab(browser, file, rows, sizes = WIDTHS) {
  for (const w of sizes) {
    const errors = [];
    const open = async s => {
      const c = await browser.newContext({ viewport: { width: w.width, height: w.height },
        hasTouch: !!w.touch, isMobile: !!w.touch });
      await c.addInitScript(([s, pin]) => { try { if (!localStorage.getItem("shadows.active.v1")) localStorage.setItem("shadows.active.v1", s); if (pin) localStorage.setItem("shadows.ui.vitalsPinned", pin); } catch (e) {} }, [s, w.pin || null]);
      const p = await c.newPage();
      p.on("pageerror", e => errors.push(e.message));
      return [c, p];
    };
    let [ctx, page] = await open(seed);
    // `scope` limits the controls and text counted to what P13 added: an unfinished character's wizard has
    // older findings of its own (the issues link, the second-look callout), which are not this row's.
    const measure = async (screen, scope = null) => {
      const m = await page.evaluate(([floor, scope, inlineSrc]) => {
        const inlineTerm = (0, eval)(inlineSrc);
        // Small controls and small text (W43). Collapsed sections are opened
        // so a palette isn't missed, then closed again.
        const shut = [...document.querySelectorAll("details:not([open])")];
        shut.forEach(d => { d.open = true; });
        // E6: a fold that opens onto a table wider than the screen pushes the page sideways. Measured here, with every fold open.
        const overflowOpen = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        // E6 review: a sheet reference table that would fit its frame at width:100% must not be a one-line-a-sentence strip.
        // Each is set to 100% here, read, and put back; one that fits there but is wider than its frame as drawn is a strip.
        const strips = [...document.querySelectorAll(".ref-frame table.ref")].filter(t => {
          const f = t.parentElement, was = t.style.width, drawn = t.getBoundingClientRect().width;
          t.style.width = "100%"; const fits = t.getBoundingClientRect().width <= f.clientWidth + 1; t.style.width = was;
          return fits && drawn > f.clientWidth + 1;
        }).length;
        const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("[hidden]") && (!scope || !!el.closest(scope)); };
        const label = el => `${el.tagName.toLowerCase()}${el.classList.length ? "." + [...el.classList].join(".") : ""}`;
        const small = new Set(), tiny = new Set();
        let inline = 0;
        for (const el of document.querySelectorAll("button, a[href], summary, select, input:not([type=hidden])")) {
          if (!shown(el)) continue;
          if (inlineTerm(el)) { inline++; continue; }
          const r = (el.matches("input[type=checkbox], input[type=radio]") && el.closest("label") || el).getBoundingClientRect();
          let w = r.width, h = r.height;
          const a = getComputedStyle(el, "::after");
          if (a.content !== "none" && a.position === "absolute") { w = Math.max(w, parseFloat(a.width) || 0); h = Math.max(h, parseFloat(a.height) || 0); }
          if (Math.min(w, h) < floor - 0.5) small.add(`${label(el)} ${Math.round(w)}x${Math.round(h)}`);
        }
        const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) {
          const el = tw.currentNode.parentElement;
          if (!tw.currentNode.textContent.trim() || !el || !shown(el) || el.closest("#printSheet")) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < 11) tiny.add(`${label(el)} ${fs}px`);
        }
        shut.forEach(d => { d.open = false; });
        // W45: the vitals bar and a sheet's jump bar are one row each, and
        // Main's Health card starts near the top. Measured from the top.
        __pg().scrollTop = 0;
        const lines = sel => new Set([...document.querySelectorAll(sel)].filter(shown).map(e => Math.round(e.getBoundingClientRect().top))).size;
        const sticky = document.querySelector("#main .jumpbar.sticky");
        const bars = { vbar: lines("#main .vbar .vpill"), jump: lines("#main .jumpbar:not(.sticky) .jump"),
          sticky: sticky ? Math.round(sticky.getBoundingClientRect().height) : null };
        __pg().scrollTop = __pg().scrollHeight;
        const h = document.querySelector("header.top").getBoundingClientRect();
        const de = document.documentElement;
        const brand = document.querySelector("header.top .brand");
        // Q6: scrolled to the bottom, the strip's HP is inside the header, and the row is one line that fits.
        const strip = h.height ? document.querySelector("header.top [data-vstrip]") : null;
        const hpPill = strip && strip.querySelector('[data-vpop="hp"]');
        const inHeader = !!hpPill && (r => r.top >= h.top - 0.5 && r.bottom <= h.bottom + 0.5 && r.width > 0)(hpPill.getBoundingClientRect());
        const pills = strip ? [...strip.querySelectorAll(".vpill")] : [];
        const sr = strip ? strip.getBoundingClientRect() : null;
        bars.onSheet = !!document.querySelector('header.top #topnav .tab');
        bars.strip = strip ? { hpIn: inHeader, pills: pills.length, rows: new Set(pills.map(e => Math.round(e.getBoundingClientRect().top))).size,
          past: pills.filter(e => e.getBoundingClientRect().right > sr.right + 0.5).length,
          // Under 640px the pills' row is no box of its own (W214), so the strip is what can be too wide.
          wide: (r => r.scrollWidth > r.clientWidth + 1)((row => row && getComputedStyle(row).display !== "contents" ? row : strip)(strip.querySelector(".vstrip-row"))) } : null;
        bars.column = document.body.classList.contains("vitals-pinned") && matchMedia("(min-width:1280px)").matches;
        return { header: Math.round(h.bottom > 0 ? h.height : 0), overflow: de.scrollWidth - de.clientWidth, overflowOpen, strips,
          nameCut: brand.scrollWidth > brand.clientWidth, small: [...small], tiny: [...tiny], inline, bars };
      }, [w.touch ? 44 : 24, scope, INLINE_TERM]);
      const share = m.header / w.height;
      const b = m.bars, rowsOk = b.vbar <= 1 && b.jump <= 1 && (b.sticky == null || b.sticky <= w.height * (w.width < 640 ? PHONE_BAR_MAX_SHARE : BAR_MAX_SHARE)), st = b.strip, hpOk = !b.onSheet || (b.column ? !st : (!!st && st.hpIn && st.rows <= (st.pills >= 7 ? 2 : 1) && !st.past && !st.wide));   // pinned with room, the panel is the column and there is no strip; seven pills may take a second row (W214)
      rows.push({ width: w.name, screen, header: `${m.header}px (${Math.round(share * 100)}%)`,
        overflow: m.overflow ? `${m.overflow}px` : m.overflowOpen > 0 ? `${m.overflowOpen}px with the folds open` : "none",
        name: screen === "home" ? "" : m.nameCut ? "cut" : "fits",
        targets: m.small.length ? m.small.join(", ") : m.inline ? `ok (${m.inline} inline terms exempt)` : "ok",
        text: m.tiny.length ? m.tiny.join(", ") : "ok",
        fold: [!b.onSheet ? "" : b.column ? (st ? "a strip beside the panel" : "panel column") : st ? (st.hpIn ? `strip ${st.pills} pills` : "HP out of the header") + (st.rows > 1 ? `, ${st.rows} rows` : "") + (st.past || st.wide ? ", past its edge" : "") : "no strip",
          b.vbar > 1 ? `vitals ${b.vbar} rows` : "", b.jump > 1 ? `jump ${b.jump} rows` : "", b.sticky != null ? `bar ${b.sticky}px (${Math.round(b.sticky / w.height * 100)}%)` : "", m.strips ? `${m.strips} reference tables wider than their frame though they'd fit it` : ""].filter(Boolean).join(", ") || "ok",
        ok: rowsOk && hpOk && share <= HEADER_MAX_SHARE && m.overflow <= 0 && m.overflowOpen <= 0 && !m.strips && (!mustFit(screen) || !m.nameCut) && !m.small.length && !m.tiny.length });
    };
    // The exemption is one rule, so it's checked both ways on a real layout: an inline .term in a sentence is exempt; a .term made
    // a block, a .term alone in its parent, and a plain small button are not.
    const selfTest = async page => {
      const got = await page.evaluate(src => {
        const inlineTerm = (0, eval)(src), host = document.createElement("div");
        host.innerHTML = '<p id="a">a rule: <button class="term" type="button">Dark</button> applies</p>'
          + '<p id="b">a rule: <button class="term" type="button" style="display:block">Dark</button></p>'
          + '<p id="c"><button class="term" type="button">Dark</button></p>'
          + '<p id="d">a rule: <button class="small" type="button">Dark</button></p>';
        document.body.appendChild(host);
        const r = ["a", "b", "c", "d"].map(id => inlineTerm(host.querySelector("#" + id + " button")));
        host.remove();
        return r;
      }, INLINE_TERM);
      if (JSON.stringify(got) !== "[true,false,false,false]") throw new Error("phone-check's inline-term exemption is wrong: " + JSON.stringify(got) + " (want inline in a sentence only)");
    };
    // Q7 (QQ39): the wizard's name fits at 375 too, since `.brand .ctx` took less letter-spacing below 480px; Q6's exemption for it is gone.
    const mustFit = screen => screen !== "home" && screen !== LONG;
    await page.goto(pathToFileURL(file).href);
    await selfTest(page);
    await measure("home");
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    // The seed holds Quick Study, a General Major, on an Arcanist for P21's Combat Sense kicker. Since Decision 217
    // the General Majors are the Professional's, so loading it raises a finding that sits atop every tab until
    // dismissed, and pushed Main's Health card from 28% to 37% on the phone. Dismissed as a player would, so the
    // fold is measured on the sheet a character without findings sees.
    await page.click("[data-importdismiss]");
    const tabs = await page.$$eval("#topnav [data-sec]", bs => bs.map(b => b.dataset.sec));
    for (const sec of tabs) {
      await page.click(`#topnav [data-sec="${sec}"]`);
      await measure(sec);
    }
    // A Character tab card with three tags (P18 asked for it, and the fixture held no Advantage).
    await page.click('#topnav [data-sec="character"]');
    await measure("character: a card with three tags");
    // A long name is cut short, never allowed to push the page wider.
    await page.evaluate(n => { document.getElementById("brandctx").textContent = n; }, "Maximilian Aurelius Blackwood-Ravenscroft III");
    await measure(LONG);
    // P20b (Decision 236): Take a hit with the "Melee or Martial Arts" box a Scrapper and a Giant are asked, and a head hit that doubles.
    await page.evaluate(() => { S.ch.advantages.push({ id: "scrapper", rank: 1, notes: "" }); S.ch.disadvantages.push({ id: "giant", rank: 1, notes: "" }); update(); });
    await page.click('#topnav [data-sec="trackers"]');
    await page.click("[data-hitopen]");
    await page.waitForSelector('#modal [data-hit="melee"]');
    await page.selectOption('#modal [data-hit="location"]', "head");
    await page.fill('#modal [data-hit="damage"]', "6");
    await measure("take a hit: the Melee or Martial Arts box", "[data-hitpanel]");
    await page.keyboard.press("Escape");
    // Q6 (Decision 335): the widest strips. A caster with a Condition has HP, Pain, Cond, SAN, LUCK and TOL; a werewolf with one has SFR
    // in place of TOL. Each is one line with none past its edge, as the measure holds for every sheet row.
    await page.click('#topnav [data-sec="skills"]');
    // The worst case is a fight: hurt into a Pain Level, with a Helpless Condition on.
    await page.evaluate(() => { while (Engine.painState(S.ch).level < 1) S.ch.trackers.damage++; Engine.addCondition(S.ch, { id: "paralyzed" }); update(); });
    await measure("the widest strip: a hurt caster, Helpless");
    await page.evaluate(() => { S.ch.identity.archetype = "werewolf"; update(); });
    await measure("the widest strip: a hurt werewolf (SFR), Helpless");
    // The wizard, driven through the UI as a player would (the app has no test path in):
    // a new character, a power level, a name, and Continue to the Stats step.
    await page.goto(pathToFileURL(file).href);
    await page.click("#btn-new");
    await page.click("[data-pl]");
    await page.click("button:has-text(\"Continue\")");
    await page.fill('[data-id="name"]', "Mara Voss");   // short enough to fit beside both header buttons
    await page.click("button:has-text(\"Continue\")");
    await page.waitForSelector("[data-stat-floor]");
    await page.waitForTimeout(260);   // WZ2: the glide, measured at rest
    await measure("wizard: stats");
    // P19 (Decision 234): Expert mode folds Stats too, and the toggle is in the header on every step.
    await pressWiz(page, "expert");
    await measure("wizard: stats, Expert mode", "header.top, .alloc-row .name, .skill-q");
    // P20a (Decision 235): a Dwarf past its cap says so on the Stats step ("Max 3 (Dwarf).") and on its card on the Points step.
    await page.evaluate(() => { S.ch.disadvantages.push({ id: "dwarf", rank: 1, notes: "" }); S.ch.stats.MOB.base = 5; update(); });
    await measure("wizard: stats, Dwarf held, Expert mode", "header.top, .alloc-row .name, .stat-max");
    await pressWiz(page, "expert");
    // P13: Expert mode on the three steps it changes. Steps are reached as the player would reach
    // them; the toggle is pressed once, in the header, and stays on across them.
    await page.evaluate(() => { S.maxReached = STEPS.length - 1; });
    const goStep = async id => { await page.evaluate(i => { S.step = i; update(); }, await page.evaluate(i => STEPS.findIndex(s => s.id === i), id)); };
    await goStep("archetype");
    await page.click('[data-arch="professional"]');
    await page.click('[data-spec="cleaner"]');
    await pressWiz(page, "expert");
    const NEW = "header.top, .jumpbar, .skill-q, .card-fold, .effects";
    await measure("wizard: archetype, Expert mode", NEW);
    await goStep("skills");
    await measure("wizard: skills, Expert mode", NEW);
    await goStep("character-points");
    await measure("wizard: points, Expert mode", NEW);
    await measure("wizard: points, a cap passed (Dwarf, MOB 5)", ".effects, .etag.over");
    await pressWiz(page, "expert");                 // off, so the next run starts as a new player
    if (w.width < 640) await rankStripFloors(page, w, rows);
    await pressWiz(page, "home");
    await page.waitForSelector("#btn-new");
    await ctx.close();
    // Progression with a Major to pick: its list opens, prerequisite chips and all.
    [ctx, page] = await open(majorSeed);
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.click('#topnav [data-sec="progression"]');
    await page.waitForSelector("[data-majorcard]");
    await measure(MAJOR);
    if (errors.length) rows.push({ width: w.name, screen: "(page errors)", header: errors.join("; "), overflow: "", ok: false });
    await ctx.close();
  }
}

async function characterLayout(browser, file, rows, sizes = LAYOUT_WIDTHS) {
  // P16 (Decision 246): the Character tab's layout. jsdom has no layout, so this is where it's held.
  for (const w of sizes) {
    for (const f of characterFixtures()) {
      const c = await browser.newContext({ viewport: { width: w.width, height: w.height } });
      await c.addInitScript(([ch, pinned]) => { try {
        localStorage.setItem("shadows.active.v1", ch);
        localStorage.setItem("shadows.ui.vitalsPinned", pinned ? "pinned" : "unpinned");   // Decision 335
      } catch (e) {} }, [JSON.stringify({ ch: f.ch, section: "character" }), !!w.pinned]);
      const page = await c.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      await page.click("[data-open]");
      await page.waitForSelector("#main .arch-flow");
      const m = await page.evaluate(() => {
        const T = 1, GAP = 20, bad = [];
        const near = (a, b) => Math.abs(a - b) <= T;
        const left = el => el.getBoundingClientRect().left;
        const parts = [...document.querySelectorAll("#main .arch-flow > .arch-part")];
        const x0 = left(parts[0].querySelector(".sect"));
        // (a) every section heading, and Advantages, starts at the first part's x.
        const heads = [...parts.map(p => p.querySelector(".sect")), document.querySelector("#main .trait-col .sect")];
        for (const h of heads) if (!near(left(h), x0)) bad.push(`(a) "${h.textContent.trim()}" starts at ${Math.round(left(h) - x0)}px, not 0`);
        let tracks4 = null;
        for (const p of parts) {
          const name = p.querySelector(".sect").textContent.trim();
          // The part's tracks, from the grid itself: their left edges, and the width of one.
          const sizes = getComputedStyle(p).gridTemplateColumns.split(" ").map(parseFloat);
          const lines = []; let at = left(p);
          for (const sz of sizes) { lines.push(at); at += sz + GAP; }
          if (!tracks4 && sizes.length === 4) tracks4 = lines;
          // (b) every card starts on a track line.
          for (const card of p.querySelectorAll(":scope > .pick, :scope > table.ref"))
            if (!lines.some(l => near(l, left(card)))) bad.push(`(b) a card in ${name} starts off the track lines (${Math.round(left(card) - x0)}px)`);
          // (f) cards on one row are one height (Ken's layout pass: even rows).
          const rows = new Map();
          for (const card of p.querySelectorAll(":scope > .pick")) { const t = Math.round(card.getBoundingClientRect().top); rows.set(t, [...(rows.get(t) || []), card.getBoundingClientRect().height]); }
          for (const hs of rows.values()) if (Math.max(...hs) - Math.min(...hs) > T) bad.push(`(f) a row in ${name} has cards of ${Math.round(Math.min(...hs))} to ${Math.round(Math.max(...hs))}px`);
          // (c) a lone card is two tracks and a gap wide, or the whole row at one track.
          for (const card of p.querySelectorAll(":scope > .solo")) {
            const want = sizes.length >= 2 ? 2 * sizes[0] + GAP : sizes[0];
            if (!near(card.getBoundingClientRect().width, want)) bad.push(`(c) the lone card in ${name} is ${Math.round(card.getBoundingClientRect().width)}px, not ${Math.round(want)}`);
          }
        }
        // (d) at four tracks, the core mechanic and Disadvantages start on the third line.
        const core = document.querySelector("#main .arch-top-part:nth-child(2) .sect");
        const dis = document.querySelectorAll("#main .trait-col .sect")[1];
        if (tracks4 && getComputedStyle(document.querySelector("#main .trait-cols")).gridTemplateColumns.split(" ").length === 2)
          for (const [what, el] of [["the core mechanic", core], ["Disadvantages", dis]])
            if (el && !near(left(el), tracks4[2])) bad.push(`(d) ${what} starts at ${Math.round(left(el))}px, the third line is ${Math.round(tracks4[2])}px`);
        // (b, continued) beside each other, Advantages' and Disadvantages' cards are the same four tracks.
        if (tracks4 && getComputedStyle(document.querySelector("#main .trait-cols")).gridTemplateColumns.split(" ").length === 2)
          for (const card of document.querySelectorAll("#main .trait-grid > .pick"))
            if (!tracks4.some(l => near(l, left(card)))) bad.push(`(b) a trait card starts off the track lines (${Math.round(left(card) - x0)}px)`);
        // (e) no sideways scroll.
        const de = document.documentElement;
        if (de.scrollWidth - de.clientWidth > 0) bad.push(`(e) the page scrolls sideways by ${de.scrollWidth - de.clientWidth}px`);
        return bad;
      });
      rows.push({ width: w.name, screen: `layout: ${f.name}`, layout: m.length ? m.join("; ") : "ok",
        ok: !m.length && !errors.length });
      if (errors.length) rows.push({ width: w.name, screen: "(page errors)", layout: errors.join("; "), ok: false });
      await c.close();
    }
  }
}

// TM4 (Decision 388): where a round's end and a fight's end land, in real layout, with the undo toast up. On the clinic fight,
// one at a time and in waves, with and without a damage field at the round's end: after the last Next the Reset's heading, or
// the field with the focus, sits between the bar and the toast, and the bar's own height and `top` haven't changed; after
// Finish the round and every Next the acting row's top is at or under the bar's foot; after End the heading is on screen (at
// 375px every line is, with its seven). Then a clock of 12 with a long name at 320px: nothing scrolls sideways and − and +
// stay 44px.
const END_SIZES = [{ name: "375px", width: 375, height: 812 }, { name: "844px on its side", width: 844, height: 390 },
  { name: "768px", width: 768, height: 1024 }, { name: "1300px", width: 1300, height: 900 }];
async function endings(browser, file, rows, sizes = END_SIZES) {
  const seed = tableSeed();
  const open = async viewport => {
    const small = viewport.width < 900;
    const c = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: small, isMobile: small });
    await c.addInitScript(([s, pk, pack]) => { try { localStorage.setItem("shadows.feature.gm", "on");
      localStorage.setItem("shadows.table.v1." + s.table.meta.id, JSON.stringify(s)); localStorage.setItem(pk, JSON.stringify(pack)); } catch (e) {} },
      [seed.table, seed.packKey, seed.pack]);
    const p = await c.newPage(), errors = [];
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-topen]");
    return { c, p, errors };
  };
  // What is under the bar, over the toast and on the screen.
  const look = p => p.evaluate(() => {
    const R = el => el.getBoundingClientRect(), bar = document.querySelector("#main .enc-bar"), toast = document.getElementById("undotoast");
    const hdr = document.querySelector("header.top"), head = document.getElementById("enc-reset-h"), row = document.querySelector("#main .enc-row.active");
    const at = document.activeElement, field = at && at.matches("[data-esrc]") ? at : null;
    const box = el => el ? { top: Math.round(R(el).top), bottom: Math.round(R(el).bottom) } : null;
    return { floor: Math.round(toast && !toast.hidden ? R(toast).top : window.innerHeight), toast: !!toast && !toast.hidden,
      ceil: Math.round(Math.max(hdr ? R(hdr).bottom : 0, bar ? R(bar).bottom : 0)), barH: bar ? Math.round(R(bar).height) : 0,
      barTop: bar ? getComputedStyle(bar).top : "", head: box(head), field: box(field), row: box(row),
      fields: document.querySelectorAll("#main [data-esrc]").length };
  });
  for (const w of sizes) for (const by of ["person", "wave"]) for (const burns of [true, false]) {
    const what = `${by === "wave" ? "in waves" : "one at a time"}, ${burns ? "with" : "without"} a damage field`, bad = [];
    const { c, p, errors } = await open(w);
    await p.click('[data-tn="fight"]');
    await p.evaluate(([by, burns]) => {
      const id = S.encOpen;
      Engine.editEncounter(S.table, id, { by });
      const e = S.table.encounters.find(x => x.id === id);
      e.rows.forEach(r => { r.conditions = []; });
      if (burns) Engine.participantAddCondition(S.table, id, e.rows[e.rows.length - 1].id, { id: "burning", source: "Flamer" });
      tableChange(() => {});
    }, [by, burns]);
    await p.waitForTimeout(150);
    let was = await look(p);
    for (let i = 0; i < 30 && !(await p.locator("#enc-reset-h").count()); i++) {
      was = await look(p);
      await p.click("#main .enc-bar [data-enext]"); await p.waitForTimeout(350);
    }
    await p.waitForTimeout(900);
    const end = await look(p);
    if (!end.head) bad.push("the round never ended");
    else {
      const at = burns ? end.field : end.head, name = burns ? "the focused field" : "the Reset's heading";
      if (!at) bad.push(`${name} isn't there`);
      else if (at.top < end.ceil - 1 || at.bottom > end.floor + 1) bad.push(`${name} at ${at.top}–${at.bottom}, bar foot ${end.ceil}, floor ${end.floor}`);
      if (end.barH !== was.barH || end.barTop !== was.barTop) bad.push(`the bar was ${was.barH}px at top ${was.barTop}, now ${end.barH}px at ${end.barTop}`);
      if (burns !== end.fields > 0) bad.push(`${end.fields} damage field(s)`);
    }
    if (!end.toast) bad.push("no undo toast to measure against");
    for (const f of await p.locator("#main [data-esrc]").all()) await f.fill("1");
    const row = async when => { await p.waitForTimeout(700); const m = await look(p);
      if (!m.row) return; if (m.row.top < m.ceil - 1) bad.push(`${when}: the acting row's top at ${m.row.top}, ${m.ceil - m.row.top}px under the bar`); };
    await p.click("#main .enc-bar [data-efinish]"); await row("Finish the round");
    for (let i = 1; i <= 30 && !(await p.locator("#enc-reset-h").count()); i++) {
      await p.click("#main .enc-bar [data-enext]");
      if (await p.locator("#enc-reset-h").count()) break;
      await row(`Next ${i}`);
    }
    await p.locator("#main [data-enc-end]:visible").first().click(); await p.waitForTimeout(200);
    await p.click("[data-ew-end]"); await p.waitForTimeout(1100);
    const over = await p.evaluate(() => {
      const R = el => el.getBoundingClientRect(), bar = document.querySelector("#main .enc-bar"), toast = document.getElementById("undotoast");
      const h = document.querySelector("#main [data-eover-h]"), lines = [...document.querySelectorAll("#main .enc-over li")];
      const floor = toast && !toast.hidden ? R(toast).top : window.innerHeight, ceil = bar ? R(bar).bottom : 0;
      return { head: h ? { top: Math.round(R(h).top), bottom: Math.round(R(h).bottom) } : null, ceil: Math.round(ceil), floor: Math.round(floor),
        lines: lines.length, shown: lines.filter(l => R(l).top >= ceil - 1 && R(l).bottom <= floor + 1).length,
        wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    if (!over.head) bad.push("no Encounter over");
    else if (over.head.top < over.ceil - 1 || over.head.bottom > over.floor + 1) bad.push(`Encounter over at ${over.head.top}–${over.head.bottom}, bar foot ${over.ceil}, floor ${over.floor}`);
    if (w.width === 375 && (over.lines < 7 || over.shown < over.lines)) bad.push(`${over.shown} of ${over.lines} lines on screen`);
    if (over.wide > 0) bad.push(`the end's page scrolls sideways by ${over.wide}px`);
    bad.push(...errors.map(e => `page error: ${e}`)); await c.close();
    rows.push({ width: w.name, screen: `a round's end and a fight's, ${what}`, layout: bad.length ? bad.join("; ") : `ok (${over.shown} of ${over.lines} lines)`, ok: !bad.length });
  }
  if (sizes[0] !== END_SIZES[0]) return;
  const { c, p, errors } = await open({ width: 320, height: 640 });
  { // A faction's mark: at its first frame the pressed look is on the old button and not yet on the new; at its last, the new.
    const f = await open({ width: 1024, height: 768 });
    await f.p.click('[data-tsec="city"]'); await f.p.click('[data-cityview="factions"]'); await f.p.locator("[data-fcardopen]").first().click(); await f.p.click("[data-edit]");
    const faults = [];
    for (const attr of ["data-ftype", "data-fstance", "data-fattn"]) {
      const next = f.p.locator(`button[${attr}]:not(.on)`).first();
      if (!(await f.p.locator(`button[${attr}].on`).count())) await next.click();
      await f.p.waitForTimeout(450);
      await next.scrollIntoViewIfNeeded();
      const was = await f.p.locator(`button[${attr}].on`).getAttribute(attr), now = await next.getAttribute(attr);
      await next.click();
      await f.p.waitForFunction(() => document.getAnimations().some(a => a.animationName === "tgSlide"), null, { timeout: 2000 }).catch(() => {});
      const m = await f.p.evaluate(([attr, was, now]) => {
        const a = document.getAnimations().find(x => x.animationName === "tgSlide"); if (!a) return null;
        const mark = document.querySelector(".tg-mark"), btn = v => document.querySelector(`button[${attr}="${v}"]`);
        const filled = v => { const r = btn(v).getBoundingClientRect(), g = mark.getBoundingClientRect();
          const [t, right, b, l = right] = getComputedStyle(mark).clipPath.match(/[\d.-]+(?=px)/g).map(Number);
          const x = r.left + r.width / 2 - g.left, y = r.top + r.height / 2 - g.top;
          return x > l && x < g.width - right && y > t && y < g.height - b; };
        const bg = v => getComputedStyle(btn(v)).backgroundColor, other = [...btn(now).parentElement.querySelectorAll(":scope > button:not(.on)")].find(b => b !== btn(was));
        a.pause(); a.currentTime = 0;
        const start = { old: filled(was), new: filled(now), own: bg(now) !== getComputedStyle(other || btn(was)).backgroundColor };
        a.currentTime = 299;
        return { start, end: filled(now) };
      }, [attr, was, now]);
      if (!m) faults.push(`${attr}: no slide`);
      else {
        if (!m.start.old || m.start.new || m.start.own) faults.push(`${attr}: at the start, old filled ${m.start.old}, new filled ${m.start.new}, the new button's own fill ${m.start.own}`);
        if (!m.end) faults.push(`${attr}: at the end the new button isn't filled`);
      }
      await f.p.waitForTimeout(450);
    }
    faults.push(...f.errors.map(e => `page error: ${e}`)); await f.c.close();
    rows.push({ width: "1024px", screen: "a faction's mark, its first and last frame", layout: faults.length ? faults.join("; ") : "ok", ok: !faults.length });
  }
  // On the running fight, so it's on that fight's card in the list.
  const id = await p.evaluate(() => { const on = { kind: "encounter", id: S.table.encounters.find(e => e.status === "running").id };
    const r = Engine.addClock(S.table, { name: "The long way round the harbour before anybody notices the lights", segments: 12, on });
    tableChange(() => {}); return r.id; });
  await p.click('[data-tsec="encounters"]'); await p.waitForTimeout(300);
  const m = await p.evaluate(id => { const line = document.querySelector(`#main [data-cline="${id}"]`); if (!line) return null;
    const size = s => { const r = line.querySelector(s).getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); };
    return { wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, pips: line.querySelectorAll(".clock-pips i").length,
      minus: size("[data-clkminus]"), plus: size("[data-clkplus]") }; }, id);
  const bad = !m ? ["no line for the clock"] : [m.wide > 0 && `scrolls sideways by ${m.wide}px`, m.pips !== 12 && `${m.pips} boxes`,
    m.minus < 44 && `− is ${m.minus}px`, m.plus < 44 && `+ is ${m.plus}px`].filter(Boolean);
  bad.push(...errors.map(e => `page error: ${e}`)); await c.close();
  rows.push({ width: "320px", screen: "a clock's line of 12 with a long name", layout: bad.length ? bad.join("; ") : "ok", ok: !bad.length });
}

// SM2 (PT38, Decision 389): Take a hit on a phone. After one press of the foot's button the whole check is on screen between
// the head and the foot, the foot's buttons are one row and finger sized, nothing scrolls sideways, typing moves nothing, and
// a held Enter lands one hit and leaves the window shut.
const TAKE_HIT_SIZES = [{ name: "360x640", width: 360, height: 640, touch: true }, { name: "375x740", width: 375, height: 740, touch: true },
  { name: "390x844", width: 390, height: 844, touch: true }, { name: "1280x900", width: 1280, height: 900 }];
function takeHitChars() {
  const { Engine } = loadEngine();
  // The longest checks: Pain and two held spells on the Shock Check, Nine Lives and three buttons at zero.
  const shock = lockedCharacter("arcanist");
  shock.identity.name = "Dex Villanueva";
  shock.stats.BOD.base = 10;
  shock.trackers.damage = 10;
  shock.archetypeChoices.disciplines = { evocation: 3 - Engine.disciplineRanks(shock).find(d => d.id === "evocation").rank };
  shock.panelData.grimoire = ["fog-shroud", "wind-walker"].map(spellId => ({ spellId, stage: "known", notes: "" }));
  shock.trackers.heldSpells = ["fog-shroud", "wind-walker"];
  if (!Engine.addLoadout(shock, "armor", "kevlar-vest").ok) throw new Error("phone-check's takeHit character has no vest");
  const zero = lockedCharacter("professional");
  zero.identity.name = "Juno";
  zero.advantages.push({ id: "nine-lives", rank: 1, notes: "" });
  return { shock: JSON.parse(JSON.stringify(shock)), zero: JSON.parse(JSON.stringify(zero)) };
}
async function takeHit(browser, file, rows, sizes = TAKE_HIT_SIZES) {
  const chars = takeHitChars();
  for (const z of sizes) {
    const bad = [], seen = [];
    const open = async ch => {
      const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch });
      await c.addInitScript(s => { try { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("shadows.active.v1", s); sessionStorage.setItem("seeded", "1"); } } catch (e) {} }, JSON.stringify({ ch, section: "main" }));
      const page = await c.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      await page.click("[data-open]");
      await page.click("#main [data-hitopen]");
      // the dialog slides in: a box read on the way is not where it rests
      await page.evaluate(() => Promise.all(document.querySelector("#modal").getAnimations({ subtree: true }).map(a => a.finished)));
      return { c, page, errors };
    };
    const audit = page => page.evaluate(() => { const k = Object.keys(localStorage).find(x => x.startsWith("shadows.char.v1."));
      return k ? JSON.parse(localStorage.getItem(k)).ch.audit.length : -1; });
    // Where things are: the body's scroll, Apply's top, and whether anything scrolls sideways.
    const where = page => page.evaluate(() => {
      const body = document.querySelector("#modal .modal-body"), de = document.documentElement;
      return { at: body.scrollTop, apply: Math.round(document.querySelector("#modal [data-hitapply]").getBoundingClientRect().top),
        side: Math.max(body.scrollWidth - body.clientWidth, de.scrollWidth - de.clientWidth) };
    });
    const type = async (page, key, text) => { await page.fill(`#modal [data-hit="${key}"]`, ""); await page.locator(`#modal [data-hit="${key}"]`).pressSequentially(text); };
    for (const [who, ch, hit] of [["Shock", chars.shock, "40"], ["At zero", chars.zero, "40"]]) {
      const { c, page, errors } = await open(ch);
      await page.focus('#modal [data-hit="damage"]');
      const before = await where(page);
      await type(page, "damage", hit);
      const typed = await where(page);
      if (typed.at !== before.at) bad.push(`${who}: typing moved the body (${before.at} → ${typed.at})`);
      if (z.touch && typed.apply !== before.apply) bad.push(`${who}: Apply moved as the result filled (${before.apply} → ${typed.apply})`);
      if (await page.locator('#modal [data-hit="protRoll"]').count()) await type(page, "protRoll", "1");
      await page.click("#modal [data-hitcue]");
      const m = await page.evaluate(floor => {
        const r = e => e.getBoundingClientRect(), dlg = document.querySelector("#modal");
        const check = dlg.querySelector(".hitcheck [data-hitans]").closest(".hitcheck"), foot = dlg.querySelector(".modal-foot"), head = dlg.querySelector(".modal-head");
        const out = [], k = r(check);
        if (k.top < r(head).bottom - 1 || k.bottom > r(foot).top + 1) out.push(`the check isn't whole: ${Math.round(k.top)}–${Math.round(k.bottom)} inside ${Math.round(r(head).bottom)}–${Math.round(r(foot).top)}`);
        const btns = [...foot.querySelectorAll("button")].filter(b => r(b).height);
        if (new Set(btns.map(b => Math.round(r(b).top))).size !== 1) out.push(`the foot's buttons aren't on one row (${btns.map(b => Math.round(r(b).top)).join(", ")})`);
        for (const b of btns) { const x = r(b); if (x.right > innerWidth + 1 || x.bottom > innerHeight + 1 || x.left < -1) out.push(`${b.textContent} is off screen`);
          if (b.scrollWidth > b.clientWidth + 1) out.push(`${b.textContent} is cut`); }
        if (floor) for (const b of dlg.querySelectorAll(".modal-foot button, .hitcheck button.btn, .hit-ans button")) if (r(b).height && r(b).height < floor) out.push(`${b.textContent} is ${Math.round(r(b).height)}px tall`);
        if (!/\d+d10|No dice left/.test(check.textContent)) out.push("the check says no dice");
        if (document.activeElement !== check.querySelector('[data-hitans$="|pass"]')) out.push("focus isn't on Passed");
        return { out, span: `${Math.round(k.top)}–${Math.round(k.bottom)} inside ${Math.round(r(head).bottom)}–${Math.round(r(foot).top)}` };
      }, z.touch ? 44 : 0);
      bad.push(...m.out.map(x => `${who}: ${x}`));
      seen.push(`${who} ${m.span}`);
      const after = await where(page);
      if (after.side > 0) bad.push(`${who}: scrolls sideways by ${after.side}px`);
      await page.click('#modal .hit-ans [data-hitans$="|pass"]');
      const answered = await where(page);
      if (answered.at !== after.at) bad.push(`${who}: answering moved the body (${after.at} → ${answered.at})`);
      // Let go commits with the window open, and its toast must not cover what the foot says.
      if (await page.locator("#modal [data-letgo]").count()) {
        await page.locator("#modal [data-letgo]").first().click();
        await page.evaluate(() => Promise.all(document.querySelector("#undotoast").getAnimations().map(a => a.finished)));
        const [toast, foot] = await page.evaluate(() => ["#undotoast", "#modal .modal-foot"].map(q => document.querySelector(q).getBoundingClientRect()).map((r, i) => Math.round(i ? r.top : r.bottom)));
        if (toast > foot) bad.push(`${who}: Let go's toast covers the foot (${toast} past ${foot})`);
      }
      bad.push(...errors.map(e => `${who}: ${e}`));
      await c.close();
    }
    // Held Enter on a hit that owes nothing: one entry, and the window stays shut.
    const { c, page, errors } = await open(chars.zero);
    const before = await audit(page);
    await page.focus('#modal [data-hit="damage"]');
    await type(page, "damage", "3");
    for (let i = 0; i < 6; i++) { await page.keyboard.down("Enter"); await page.waitForTimeout(40); }
    await page.keyboard.up("Enter");
    await page.waitForTimeout(200);
    const landed = (await audit(page)) - before, shut = await page.evaluate(() => !document.querySelector("#modal").open);
    if (landed !== 1) bad.push(`a held Enter made ${landed} entries`);
    if (!shut) bad.push("a held Enter reopened the window");
    bad.push(...errors);
    await c.close();
    // Held Enter on the foot's own buttons and on an answer: each acts once, however long the key is down.
    const k = await open(chars.zero), kp = k.page;
    const hold = async (sel, times) => { await kp.focus(sel); for (let i = 0; i < times; i++) { await kp.keyboard.down("Enter"); await kp.waitForTimeout(40); }
      await kp.keyboard.up("Enter"); await kp.waitForTimeout(150); };
    const lit = () => kp.evaluate(() => [...document.querySelectorAll('#modal [data-hitans][aria-pressed="true"]')].length);
    await type(kp, "damage", "40");
    await hold("#modal [data-hitcue]", 4);
    if (await lit()) bad.push("a held Enter on the foot's button answered the check");
    const stood = await lit();
    await hold('#modal [data-hitans="atZero|pass"]', 2);
    if (await lit() === stood) bad.push("a held Enter on Passed pressed it twice");
    if (!(await lit())) await kp.click('#modal [data-hitans="atZero|pass"]');   // Apply needs an answer
    const was = await audit(kp);
    await hold("#modal [data-hitapply]", 4);
    const made = (await audit(kp)) - was;
    if (made !== 1) bad.push(`a held Enter on Apply made ${made} entries`);
    if (await kp.evaluate(() => document.querySelector("#modal").open)) bad.push("a held Enter on Apply reopened the window");
    bad.push(...k.errors);
    await k.c.close();
    rows.push({ width: z.name, screen: "SM2: Take a hit, the check, the foot and a held Enter", layout: bad.length ? bad.join("; ") : `ok (${seen.join("; ")})`, ok: !bad.length });
  }
}

// SM4 (Decisions 393 to 395): the wizard's header on a phone, a press while a number is half typed, Help's column at 1280 and
// the line after the lock. Real presses: a touch screen's tap blurs a field in a way jsdom can't show.
const EXPLAIN_SIZES = [
  ...[320, 360, 375, 390, 479].map(width => ({ name: `${width}, touch`, width, height: 780, touch: true })),
  { name: "900, mouse", width: 900, height: 800 },   // Vitals is still a button, and a mouse press blurs where a tap may not
  { name: "1280", width: 1280, height: 900 },
];
async function wizardExplains(browser, file, rows, sizes = EXPLAIN_SIZES) {
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    const page = await c.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const press = sel => (w.touch ? page.tap(sel) : page.click(sel));
    const row = (screen, bad) => rows.push({ width: w.name, screen, header: "", overflow: "", name: "", targets: bad.join(", ") || "ok", text: "", fold: "", ok: !bad.length });
    await page.goto(pathToFileURL(file).href);
    await press("#btn-new");
    await press('[data-pl="heroic"]');
    await page.evaluate(() => { S.ch.identity.name = "Mara Voss"; S.maxReached = STEPS.length - 1; S.step = STEPS.findIndex(s => s.id === "stats"); update(); });
    await page.waitForTimeout(260);

    row("SM4: the wizard's header is one row, ? and ⋮ are fingers' size and the name fits", await page.evaluate(([touch, narrow, width]) => {
      const bad = [], shown = [...document.querySelectorAll("#hdractions > button")].filter(b => getComputedStyle(b).display !== "none");
      const mids = shown.map(b => { const r = b.getBoundingClientRect(); return r.top + r.height / 2; });
      if (Math.max(...mids) - Math.min(...mids) > 4) bad.push("the header's buttons are on two rows");
      for (const sel of ["[data-whelp]", narrow ? "[data-menu-toggle]" : "[data-expert]"]) {
        const el = document.querySelector("#hdractions " + sel), r = el.getBoundingClientRect(), a = getComputedStyle(el, "::after");
        // The box stays its drawn size; the press area is its ::after.
        const wide = Math.max(r.width, parseFloat(a.width) || 0), tall = Math.max(r.height, parseFloat(a.height) || 0);
        if (touch && (wide < 44 || tall < 44)) bad.push(`${sel} is ${Math.round(wide)}x${Math.round(tall)}`);
      }
      const n = document.querySelector("header .brand");
      if (n.scrollWidth > n.clientWidth + 1) bad.push(`the name is cut (${n.scrollWidth}/${n.clientWidth})`);
      if (document.documentElement.scrollWidth > width) bad.push(`the page is ${document.documentElement.scrollWidth}px wide`);
      // The Modifier caption ends where its column does: its text, not only its box.
      const rg = document.createRange(); rg.selectNodeContents(document.querySelector("#main .cap-mod .term"));
      const over = rg.getBoundingClientRect().right - document.querySelector("#main .alloc-row .mod").getBoundingClientRect().right;
      if (over > 1) bad.push(`Modifier hangs ${Math.round(over)}px past its column`);
      return bad;
    }, [!!w.touch, w.width < 480, w.width]));

    // A number half typed: a word, the fold and the header's buttons.
    const boxed = w.width >= 640, [first, second, third] = boxed ? [7, 8, 6] : [1, 2, 3];
    const field = boxed ? '#main [data-val="stat|INT"]' : '#main [data-val="luck|x"]';
    if (!boxed) { await page.evaluate(() => { S.step = STEPS.findIndex(s => s.id === "character-points"); update(); }); await page.waitForTimeout(260); }
    const typeNumber = async n => { await press(field); await page.keyboard.press("Control+a"); await page.keyboard.type(String(n)); };
    const stored = () => page.evaluate(boxed => (boxed ? S.ch.stats.INT.base : S.ch.trackers.luck.bonus), boxed);
    const state = async () => ({ typed: await page.evaluate(() => { const a = document.activeElement; return a && a.matches("[data-val]") ? a.value : null; }), stored: await stored() });
    const bad = [];
    await typeNumber(first);
    const before = (await state()).stored;
    let st;
    if (boxed) {
      await press('#main [data-tip="stat"][data-term="INT"]');
      st = await state();
      if (!(await page.isVisible("#tip"))) bad.push("a tap on INT opened no tip");
      if (st.typed !== String(first) || st.stored !== before) bad.push(`a word's tap: the box ${st.typed}, stored ${st.stored}`);
      await press('#main [data-tip="stat"][data-term="INT"]');
      const fold = "#main [data-demands] > summary";
      const was = await page.evaluate(() => document.querySelector("#main [data-demands]").open);
      await press(fold);
      st = await state();
      if ((await page.evaluate(() => document.querySelector("#main [data-demands]").open)) === was) bad.push("the fold didn't turn");
      if (st.typed !== String(first) || st.stored !== before) bad.push(`the fold's tap: the box ${st.typed}, stored ${st.stored}`);
    }
    await press("#hdractions [data-whelp]");
    await page.waitForTimeout(260);
    if ((await state()).stored !== first) bad.push("? didn't save the number");
    if (!(await page.evaluate(() => document.querySelector("#ghelp").classList.contains("open")))) bad.push("? opened no Help");
    if (w.width >= 1280) {
      const over = await page.evaluate(() => { const h = document.querySelector("#ghelp").getBoundingClientRect(), m = document.querySelector("main").getBoundingClientRect();
        return h.width && m.right > h.left + 0.5 ? `Help from ${Math.round(h.left)} over main to ${Math.round(m.right)}` : ""; });
      if (over) bad.push(over);
      if (await page.isVisible("aside.vitals")) bad.push("the vitals rail shows beside Help's column");
    }
    await press("#ghelp [data-help-close]");
    await page.waitForTimeout(260);
    await typeNumber(second);
    const expert = () => page.evaluate(() => expertOn());
    const wasExpert = await expert();
    if (w.width < 480) { await press("#hdractions [data-menu-toggle]"); await press('#hdrmenu [data-menu-switch="expert"]'); await page.keyboard.press("Escape"); }
    else await press("#hdractions > [data-expert]");
    st = await state();
    if ((await expert()) === wasExpert) bad.push("Expert mode's press was lost");
    if ((await stored()) !== second) bad.push("Expert mode didn't save the number");
    await typeNumber(third);
    const id = await page.evaluate(() => S.ch.meta.id);
    if (w.width < 480) { await press("#hdractions [data-menu-toggle]"); await press("#hdrmenu [data-home]"); }
    else await press("#hdractions > [data-home]");
    const d = await page.evaluate(([k, boxed]) => { const c = JSON.parse(localStorage.getItem(charKey(k)) || "{}").ch || {};
      return [S.screen, boxed ? c.stats?.INT?.base : c.trackers?.luck?.bonus]; }, [id, boxed]);
    if (d[0] !== "home" || d[1] !== third) bad.push(`Home: screen ${d[0]}, stored ${d[1]}`);
    row("SM4: a press while a number is half typed does what it says, once", bad.concat(errors));

    // Vitals, Show all and the spell picker (below 1280, where Vitals is a button). An 80ms press: an instant click beats
    // the redraw a blur would cause, and hides the fault.
    if (w.width < 1280) {
      const lost = [];
      await press("#btn-new");
      await press('[data-pl="heroic"]');
      await page.evaluate(() => { S.ch.identity.archetype = "arcanist"; S.ch.archetypeChoices.rolls.startingSpells = 3; S.maxReached = STEPS.length - 1;
        S.step = STEPS.findIndex(s => s.id === "character-points"); update(); });
      await page.waitForTimeout(260);
      const slow = sel => (w.touch ? page.tap(sel) : page.click(sel, { delay: 80 }));
      const luck = '#main [data-val="luck|x"]';
      for (const [name, sel, opened, shut] of [
        ["Vitals", "#vitals [data-wiz-vitals]", () => document.querySelector("#vdrawer").classList.contains("open"), () => press("#vdrawer .dclose")],
        ["Show all", "#main [data-cp-all]", () => document.querySelector("#main [data-cp-all]").getAttribute("aria-expanded") === "true", () => press("#main [data-cp-all]")],
        ["the spell picker", '#main [data-spellpickopen="wizard"]', () => !!document.querySelector("#modal")?.open, () => page.keyboard.press("Escape")],
      ]) {
        await page.evaluate(() => { S.ch.trackers.luck.bonus = 0; update(); });
        await press(luck); await page.keyboard.press("Control+a"); await page.keyboard.type("1");
        await slow(sel);
        await page.waitForTimeout(320);
        if (!(await page.evaluate(opened))) lost.push(`${name} didn't open`);
        else await shut();
        const got = await page.evaluate(() => S.ch.trackers.luck.bonus);
        if (got !== 1) lost.push(`${name}: LUCK is ${got}, not the 1 typed`);
        await page.waitForTimeout(320);
      }
      row("SM4: Vitals, Show all and the spell picker open with a number half typed, and keep it", lost.concat(errors));
    }
    await c.close();

    // The line after the lock, with a long file name.
    const k = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch });
    await k.addInitScript(([seed]) => { try { localStorage.setItem("shadows.active.v1", seed); } catch (e) {} }, [JSON.stringify({ ch: floorChar(), section: "main" })]);
    const p = await k.newPage();
    p.on("pageerror", e => errors.push(e.message));
    await p.goto(pathToFileURL(file).href);
    await p.click("[data-open]");
    await p.waitForSelector("#topnav [data-sec]");
    await p.evaluate(() => { lockedNow = { id: S.ch.meta.id, file: "Seraphina_Vossington_Delacroix_Montgomery_Villanueva_the_Third.shadows.json" }; update(); });
    row("SM4: the line after the lock wraps a long file name, and its buttons are fingers' size", await p.evaluate(touch => {
      const bad = [], box = document.querySelector("#main [data-lockednext]");
      if (box.scrollWidth > box.clientWidth + 1) bad.push(`the line is ${box.scrollWidth} wide in ${box.clientWidth}`);
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth) bad.push("the page scrolls sideways");
      for (const b of box.querySelectorAll(".locked-acts button")) { const r = b.getBoundingClientRect(); if (touch && r.height < 44) bad.push(`"${b.textContent}" is ${Math.round(r.height)}px`); }
      return bad;
    }, !!w.touch));
    await k.close();
  }
}

// SM6 B (PT49, PT53; Decisions 402 to 404): the wizard on a phone. Every step opens with its first choice wholly above
// Continue's bar, the bars pinned once scrolled take a set share at most, the Skills and Points bars are a filter and one row
// of chips whose hint is never cut, and at 200% text no step scrolls sideways.
const SM6W_SIZES = [{ name: "360x640", width: 360, height: 640 }, { name: "360x740", width: 360, height: 740 }, { name: "375x812", width: 375, height: 812 }];
const SM6W_ROW_WIDTHS = [360, 390, 412];
// What a step's first choice is. A rolled Stats step starts with its roll box.
const SM6W_FIRST = { "power-level": "#main [data-pl]", concept: '#main [data-id="name"]', stats: "#main .alloc.stats .alloc-row .stepper",
  archetype: "#main [data-arch]", history: "#main textarea", skills: "#main .alloc.skills .alloc-row .stepper",
  "character-points": "#main [data-cp-all]", review: "#main [data-roll]" };
async function sm6Wizard(browser, file, rows, sizes = SM6W_SIZES) {
  const errors = [];
  const row = (width, screen, bad, info = "ok") => rows.push({ width: String(width), screen, layout: bad.length ? [...new Set(bad)].join("; ") : info, ok: !bad.length });
  const open = async (width, height, mobile = true) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: mobile, reducedMotion: "reduce" });
    const page = await c.newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("#btn-new");
    await page.click('[data-pl="heroic"]');
    await page.evaluate(() => {
      window.__step = (step, kind) => {
        S.ch = Engine.newCharacter(); S.ch.meta.id = "TAG-AAAA-BBBB-CCCC";
        S.ch.creation.powerLevel = "heroic"; S.ch.identity.name = "Mara Voss"; S.ch.identity.archetype = "professional";
        if (kind !== "no Subtype") S.ch.archetypeChoices.specialization = ["enforcer"];
        if (kind === "rolled") S.ch.creation.statMethod = "rolled";
        S.maxReached = STEPS.length - 1; S.step = STEPS.findIndex(s => s.id === step); update(); __pg().scrollTop = 0;
      };
    });
    return { c, page };
  };
  const stepIds = async page => page.evaluate(() => STEPS.map(s => s.id));
  for (const z of sizes) {
    const { c, page } = await open(z.width, z.height);
    const shown = [...(await stepIds(page)).map(id => [id]), ["stats", "rolled"], ["stats", "no Subtype"]];
    for (const [id, kind] of shown) {
      await page.evaluate(([i, k]) => __step(i, k), [id, kind]);
      await page.waitForTimeout(260);
      const sel = kind === "rolled" ? "#main .roll-entry" : SM6W_FIRST[id];
      const m = await page.evaluate(sel => {
        const first = sel && document.querySelector(sel), nav = document.querySelector("#main .wiznav");
        const f = first && first.getBoundingClientRect();
        const inView = !!f && f.top >= 0 && f.bottom <= nav.getBoundingClientRect().top + 0.5;
        // Padded so even a short step scrolls far enough for everything sticky to stick; `top` is the lowest pinned edge.
        const main = document.getElementById("main"), pad = main.style.paddingBottom;
        main.style.paddingBottom = "3000px"; __pg().scrollTop = 700;
        const bottomOf = el => (el && ["sticky", "fixed"].includes(getComputedStyle(el).position) && el.getClientRects().length ? el.getBoundingClientRect().bottom : 0);
        const top = Math.max(0, bottomOf(document.querySelector("header.top")), bottomOf(document.querySelector("aside.vitals")), bottomOf(document.querySelector("#main .jumpbar.sticky")));
        const bottom = getComputedStyle(nav).position === "sticky" ? nav.getBoundingClientRect().height : 0;
        main.style.paddingBottom = pad;
        const foot = getComputedStyle(document.getElementById("footer")).position;
        return { found: !!f, inView, foot, first: f ? `${Math.round(f.top)}-${Math.round(f.bottom)}` : "none", share: (top + bottom) / innerHeight, wide: document.documentElement.scrollWidth };
      }, sel);
      const limit = id === "review" ? 0.30 : id === "skills" || id === "character-points" ? 0.28 : 0.23;
      const bad = [];
      if (!m.found) bad.push(`nothing matches ${sel}`); else if (!m.inView) bad.push(`the first choice is at ${m.first}, not above Continue's bar`);
      if (m.share > limit) bad.push(`the bars are ${Math.round(m.share * 100)}% of the screen, ${Math.round(limit * 100)}% at most`);
      if (m.foot !== "static") bad.push(`the app's footer is ${m.foot}, over Continue's bar`);
      if (m.wide > z.width) bad.push(`the page is ${m.wide}px wide`);
      row(z.name, `PT49: wizard: ${id}${kind ? ", " + kind : ""}`, bad, `ok (first at ${m.first}, bars ${Math.round(m.share * 100)}%)`);
    }
    await c.close();
  }
  // Once per run, whichever size is first: the rows by width, the landing under a chip, and large text.
  if (sizes[0] !== SM6W_SIZES[0]) { if (errors.length) row(sizes[0].name, "wizard: errors", errors); return; }
  // The pool's sum, at a phone's width with More open and at 640px.
  for (const width of [360, 640]) {
    const { c, page } = await open(width, 780);
    await page.evaluate(() => __step("skills"));
    await page.waitForTimeout(260);
    if (width < 640) await page.click("#main .step-more");
    const px = await page.evaluate(() => { const s = document.querySelector("#main .roll-entry .pool small"); return s && s.getClientRects().length ? parseFloat(getComputedStyle(s).fontSize) : 0; });
    row(width, "PT53: the pool's sum is 12.8px or more", px >= 12.8 ? [] : [px ? `it is ${px}px` : "the sum isn't drawn"], `ok (${px}px)`);
    await c.close();
  }
  // Vitals' press area, scrolled: the pinned header covers whatever stands above the strip.
  {
    const { c, page } = await open(360, 640);
    await page.evaluate(() => __step("stats"));
    await page.waitForTimeout(260);
    await page.evaluate(() => { __pg().scrollTop = 700; });
    const tall = await page.evaluate(() => {
      const b = document.querySelector("#vitals .vstrip .toggle"), r = b.getBoundingClientRect(), x = r.left + r.width / 2;
      let n = 0;
      for (let y = 0; y < r.bottom + 40; y++) if (document.elementFromPoint(x, y + 0.5) === b) n++;
      return n;
    });
    // The room it hangs in takes no other press: the page is what's under a finger just below the strip.
    const free = await page.evaluate(() => { const y = document.querySelector("aside.vitals").getBoundingClientRect().bottom + 3; return [20, 120, 220].every(x => !document.elementFromPoint(x, y).closest("#vitals")); });
    row(360, "PT49: Vitals has 44px to press once the page is scrolled, and the strip covers nothing else", [...(tall >= 44 ? [] : [`${tall}px`]), ...(free ? [] : ["the strip takes presses below itself"])], `ok (${tall}px)`);
    await c.close();
  }
  // Tab through two long steps at 200%: nothing that fits above Continue's bar is left under it.
  for (const step of ["archetype", "review"]) {
    const { c, page } = await open(360, 640, false);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await page.evaluate(s => __step(s), step);
    await page.waitForTimeout(260);
    const bad = [];
    let tried = 0;
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press("Tab");
      const got = await page.evaluate(() => {
        const e = document.activeElement, nav = document.querySelector("#main .wiznav");
        if (!e || !e.closest("#main") || nav.contains(e) || e.dataset.tabbed) return null;
        e.dataset.tabbed = "1";
        const r = e.getBoundingClientRect(), head = Math.max(0, document.querySelector("header.top").getBoundingClientRect().bottom), top = nav.getBoundingClientRect().top;
        return { name: (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 30), under: Math.round(r.bottom - top), fits: r.height <= top - head };
      });
      if (!got) continue;
      tried++;
      if (got.fits && got.under > 1) bad.push(`"${got.name}" ${got.under}px under the bar`);
    }
    if (tried < 3) bad.push(`only ${tried} controls reached`);
    row(360, `PT53: at 200%, Tab leaves nothing under Continue's bar on ${step}`, bad.slice(0, 4), `ok (${tried} controls)`);
    await c.close();
  }
  let overflowing = 0;
  for (const width of SM6W_ROW_WIDTHS) {
    const { c, page } = await open(width, 780);
    for (const step of ["skills", "character-points"]) {
      await page.evaluate(s => __step(s), step);
      await page.waitForTimeout(260);
      const m = await page.evaluate(() => {
        const bar = document.querySelector("#main .jumpbar.sticky"), chips = bar.querySelector(".jump-chips"), box = bar.querySelector("input");
        const tops = els => new Set([...els].filter(e => e.getClientRects().length).map(e => Math.round(e.getBoundingClientRect().top))).size;
        const paint = document.createElement("canvas").getContext("2d"), cs = getComputedStyle(box);
        paint.font = cs.font;
        const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const parts = [chips, box].map(e => e.getBoundingClientRect());
        return { chipRows: tops(chips.children), barRows: parts[1].top >= parts[0].bottom - 0.5 || parts[0].top >= parts[1].bottom - 0.5 ? 2 : 1,
          hint: Math.ceil(paint.measureText(box.placeholder).width), room: Math.floor(room), text: box.placeholder,
          over: chips.scrollWidth > chips.clientWidth + 1, fade: chips.classList.contains("more-r") };
      });
      const bad = [];
      if (m.chipRows !== 1) bad.push(`chips on ${m.chipRows} rows`);
      if (m.barRows !== 2) bad.push(`the bar is ${m.barRows} rows, 2 wanted`);
      if (m.hint > m.room) bad.push(`"${m.text}" is ${m.hint}px in ${m.room}px`);
      if (m.over) { overflowing++; if (!m.fade) bad.push("chips run past the edge with no fade"); }
      // A chip lands its section clear of the pinned bar.
      await page.click("#main .jumpbar.sticky [data-jump] >> nth=-1");
      await page.waitForTimeout(500);
      const under = await page.evaluate(() => {
        const bar = document.querySelector("#main .jumpbar.sticky"), jumps = bar.querySelectorAll("[data-jump]");
        const to = document.getElementById(jumps[jumps.length - 1].dataset.jump);
        return Math.round(bar.getBoundingClientRect().bottom - to.getBoundingClientRect().top);
      });
      if (under > 1) bad.push(`the last section lands ${under}px under the bar`);
      row(width, `PT49: the ${step} bar is a filter and one row of chips`, bad, `ok (hint ${m.hint}px in ${m.room}px${m.over ? ", faded" : ""})`);
    }
    await c.close();
  }
  if (!overflowing) row(360, "PT49: the chips' fade", ["no row of chips ran past its edge, so the fade row proves nothing"]);
  // 320px, the narrowest: no step is wider than the screen, and Review's buttons still share a row. Not a mobile context either.
  {
    const { c, page } = await open(320, 640, false), bad = [];
    for (const id of await stepIds(page)) {
      await page.evaluate(i => __step(i), id);
      await page.waitForTimeout(100);
      const m = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, tops: new Set([...document.querySelectorAll("#main .wiznav .btn")].map(b => Math.round(b.getBoundingClientRect().top))).size }));
      if (m.wide > 320) bad.push(`${id}: the page is ${m.wide}px wide`);
      if (m.tops > 1) bad.push(`${id}: the bar's buttons are on ${m.tops} rows`);
    }
    row(320, "PT49: every wizard step fits, and its buttons share a row", bad);
    await c.close();
  }
  // 200% text. Not a mobile context, which would widen its own layout and hide the sideways scroll.
  for (const width of [360, 375]) {
    const { c, page } = await open(width, 780, false);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const bad = [];
    for (const [id, kind] of [...(await stepIds(page)).map(id => [id]), ["stats", "rolled"]]) {
      await page.evaluate(([i, k]) => __step(i, k), [id, kind]);
      await page.waitForTimeout(260);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) bad.push(`${id}${kind ? ", " + kind : ""}: ${over}px sideways`);
    }
    // Each Archetype's own words, on the four steps that print them.
    bad.push(...await page.evaluate(async () => {
      const found = [], frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      for (const a of D.archetypes.filter(x => !x.retired)) {
        for (const step of ["archetype", "skills", "character-points", "review"]) {
          __step(step);
          S.ch.identity.archetype = a.id; S.ch.archetypeChoices = Engine.newCharacter().archetypeChoices;
          const first = ((a.specialization || {}).options || [])[0];
          if (first) S.ch.archetypeChoices.specialization = [first.id];
          update(); await frame();
          const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          if (over > 0) found.push(`${a.id}, ${step}: ${over}px sideways`);
        }
      }
      return found;
    }));
    row(width, "PT53: at 200% text no wizard step scrolls sideways", bad);
    await c.close();
  }
  if (errors.length) row(sizes[0].name, "wizard: errors", errors);
}

// SM7 (PT55): after typing in any of the four filters, and after clearing it, the first match is on screen under the pinned
// bar, whatever the scroll was. A match already in view moves nothing, and neither does a stepper press low on a step.
// jsdom has no layout, so this is the only guard.
const SM7_SIZES = [{ name: "320x640", width: 320, height: 640, touch: true }, { name: "375x812", width: 375, height: 812, touch: true },
  { name: "640x800", width: 640, height: 800 }, { name: "1280x800", width: 1280, height: 800 }];
const SM7_PAGES = [
  { name: "Character Points", step: "character-points", box: "#main [data-jumpfilter]", match: "#main [data-filterable] .pick, #main [data-filterable] .alloc-row" },
  { name: "Skills", step: "skills", box: "#main [data-jumpfilter]", match: "#main [data-filterable] .pick, #main [data-filterable] .alloc-row" },
  { name: "GM Reference", gm: "reference", box: "#main [data-jumpfilter]", match: "#main [data-refpanels] > section" },
  { name: "GM City", gm: "city", box: "#main [data-jumpfilter]", match: "#main [data-citypanels] > section" },
];
// The first thing shown, the pinned bar's foot (its own drawn bottom once it sticks) and the top of Continue's bar.
function sm7Measure(match) {
  let top = null;
  for (const el of document.querySelectorAll(match)) {
    if (el.hidden) continue;
    const boxed = [el, ...el.querySelectorAll("*")].find(x => x.getClientRects().length);
    if (boxed) { top = boxed.getBoundingClientRect().top; break; }
  }
  const bar = document.querySelector("#main .jumpbar.sticky"), head = document.querySelector("header.top");
  const under = bar && getComputedStyle(bar).position !== "static" && __pg().scrollTop > 0 ? bar.getBoundingClientRect().bottom : (head ? head.getBoundingClientRect().bottom : 0);
  const nav = document.querySelector("#main .wiznav");
  return { top, foot: under, limit: Math.min(innerHeight, nav ? nav.getBoundingClientRect().top : innerHeight), at: __pg().scrollTop };
}
const sm7Bad = m => m.top == null ? "nothing is shown" : m.top < m.foot - 1 ? `the first match is ${Math.round(m.foot - m.top)}px above the bar's foot`
  : m.limit - m.top < 44 ? `the first match is ${Math.round(m.top - m.foot)}px under the bar, below the fold` : "";
async function sm7Filters(browser, file, rows, sizes = SM7_SIZES) {
  const errors = [], seed = tableSeed();
  const row = (width, screen, bad, info = "ok") => rows.push({ width: String(width), screen, layout: bad.length ? [...new Set(bad)].join("; ") : info, ok: !bad.length });
  for (const z of sizes) {
    for (const pg of SM7_PAGES) {
      const c = await browser.newContext({ viewport: { width: z.width, height: z.height }, hasTouch: !!z.touch, isMobile: !!z.touch, reducedMotion: "reduce" });
      if (pg.gm) await c.addInitScript(([t, pk, pack]) => { try {
        localStorage.setItem("shadows.feature.gm", "on");
        localStorage.setItem("shadows.table.v1." + t.table.meta.id, JSON.stringify(t));
        localStorage.setItem(pk, JSON.stringify(pack));
      } catch (e) {} }, [seed.table, seed.packKey, seed.pack]);
      const page = await c.newPage();
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      if (pg.gm) {
        await page.click("[data-topen]");
        await page.click(`[data-tsec="${pg.gm}"]`);
        if (pg.gm === "city") await page.click('[data-cityview="city"]');
      } else {
        await page.click("#btn-new");
        await page.click('[data-pl="heroic"]');
        await page.evaluate(step => {
          S.ch = Engine.newCharacter(); S.ch.meta.id = "TAG-AAAA-BBBB-CCCC";
          S.ch.creation.powerLevel = "heroic"; S.ch.identity.name = "Mara Voss"; S.ch.identity.archetype = "professional";
          S.ch.archetypeChoices.specialization = ["enforcer"];
          S.ch.advantages = [{ id: "charismatic", rank: 1, notes: "" }];   // a held pick shows when the filter is cleared and the lists fold
          S.maxReached = STEPS.length - 1; S.step = STEPS.findIndex(s => s.id === step); update();
        }, pg.step);
      }
      await page.waitForTimeout(260);
      const bad = [];
      const measure = () => page.evaluate(sm7Measure, pg.match);
      const bottom = () => page.evaluate(() => { __pg().scrollTop = 1e7; });
      const type = async () => { await page.focus(pg.box); await page.keyboard.type("st"); await page.waitForTimeout(120); };
      const clear = async () => { await page.focus(pg.box); await page.keyboard.press("Control+a"); await page.keyboard.press("Backspace"); await page.waitForTimeout(120); };
      for (const from of ["top", "middle", "bottom"]) {
        await page.evaluate(f => { const g = __pg(); g.scrollTop = f === "top" ? 0 : f === "middle" ? g.scrollHeight / 2 : 1e7; }, from);
        await type();
        const m = await measure(), why = sm7Bad(m);
        if (why) bad.push(`typed from the ${from}: ${why}`);
        const held = await page.evaluate(s => document.activeElement === document.querySelector(s), pg.box);
        if (!held) bad.push(`typed from the ${from}: the filter lost focus`);
        await clear();
        const after = sm7Bad(await measure());
        if (after) bad.push(`cleared from the ${from}: ${after}`);
      }
      // A match already in view: typing again moves nothing.
      await bottom(); await type();
      await page.evaluate(() => { __pg().scrollTop -= 40; });
      const before = (await measure()).at;
      await page.evaluate(s => document.querySelector(s).dispatchEvent(new Event("input", { bubbles: true })), pg.box);
      const moved = (await measure()).at - before;
      if (Math.abs(moved) > 1) bad.push(`a match already in view moved the page ${Math.round(moved)}px`);
      await clear();
      // A stepper press low on the page redraws it, and the page holds.
      if (pg.step) {
        // From the middle, where a move shows: the press is on the lowest button above Continue's bar.
        await page.evaluate(() => { const g = __pg(); g.scrollTop = g.scrollHeight / 3; });
        await page.waitForTimeout(150);
        const at = (await measure()).at;
        const pressed = await page.evaluate(() => {
          const list = [...document.querySelectorAll("#main [data-step]:not([disabled])")].filter(b => {
            const r = b.getBoundingClientRect(); return r.width && r.top > 140 && r.bottom < document.querySelector("#main .wiznav").getBoundingClientRect().top;
          });
          const b = list[list.length - 1];
          if (b) b.click();
          return !!b;
        });
        await page.waitForTimeout(260);
        const jump = (await measure()).at - at;
        if (!pressed) bad.push("no stepper low on the page to press");
        else if (Math.abs(jump) > 40) bad.push(`a stepper press moved the page ${Math.round(jump)}px`);
        // A redraw with no press to hold the page: the wizard's own hold puts a pressed button back, which would hide a call
        // from the redraw (`run()`) doing the moving.
        await bottom(); await page.waitForTimeout(150);
        const still = (await measure()).at;
        await page.evaluate(() => update());
        await page.waitForTimeout(260);
        const shift = (await measure()).at - still;
        if (Math.abs(shift) > 1) bad.push(`a redraw moved the page ${Math.round(shift)}px`);
      }
      row(z.name, `PT55: the filter on ${pg.name} shows its first match`, bad);
      await c.close();
    }
  }
  if (errors.length) row(sizes[0].name, "filters: errors", errors);
}

// What the run is made of, in the order it's reported. `parts` are the screen sizes a long pass is split into, and `secs` about how
// long one of them takes alone: it only decides which start first. A new pass is a line here, split by size if it's over 15 seconds.
let browser, file, record = false;
const tableNumbers = [];
// SK2: the CRANK skims' dialog, switched on. §9's targets, all five games at T3 with seeded dice: on an upright 375×812 the board's
// bottom edge is at or above the button bar's top in every phase, with Split-Die and Circuit Breach over every pair of dice, and the
// setup needs no scrolling; at every size no sideways scroll, and squares and buttons 44px or more (the dialog's own × is the app's).
const SKIM_SIZES = [
  { name: "320×640", width: 320, height: 640, touch: true }, { name: "375×667", width: 375, height: 667, touch: true },
  { name: "375×812", width: 375, height: 812, touch: true, share: true }, { name: "768×1024", width: 768, height: 1024 },
  { name: "1280×900", width: 1280, height: 900 }, { name: "844×390", width: 844, height: 390, touch: true },
];
async function skimsFloors(browser, file, rows, sizes = SKIM_SIZES) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter();
  if (!Engine.addLoadout(ch, "gear", "smart-deck-ii").ok) throw new Error("phone-check's skims: no deck");
  ch.gear[ch.gear.length - 1].inUse = true;
  const seed = JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "main" });
  // SK4: the Scores fold at its widest: a second character with an 80-letter name, and every number at its top (order SK4 §8).
  // The long name is theirs, not the open sheet's, so it's the table that has to wrap it.
  const other = Engine.copyCharacter(JSON.parse(JSON.stringify(ch)));
  other.identity.name = "Wwwwwwwwww".repeat(8);
  const row = { pts: 999999999, runs: 999999, wins: 999999, streak: 999999, best: 999999, seen: [] };
  const top = JSON.stringify({ [ch.meta.id]: row, [other.meta.id]: row });
  const kept = [`shadows.char.v1.${other.meta.id}`, JSON.stringify({ ch: other, step: 0, maxReached: 0, section: "main", changed: "2026-10-05T10:00:00.000Z", exported: null })];
  for (const w of sizes) {
    const c = await browser.newContext({ viewport: { width: w.width, height: w.height }, hasTouch: !!w.touch, isMobile: !!w.touch, reducedMotion: "reduce" });
    await c.addInitScript(STILL);
    await c.addInitScript(([s, top, kept]) => { try { if (!localStorage.getItem("shadows.active.v1")) { localStorage.setItem("shadows.active.v1", s); localStorage.setItem("shadows.skimscores.v1", top); localStorage.setItem(kept[0], kept[1]); } } catch (e) {} }, [seed, top, kept]);
    const page = await c.newPage(), errors = [], bad = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    await page.evaluate(() => { let n = 7; window.rollD = sides => { n = (n * 75 + 74) % 65537; return n % sides + 1; }; });
    await page.click('[data-vpop="crank"]');
    await page.click("[data-skims]");
    const measure = (phase, bar) => page.evaluate(({ phase, bar }) => {
      const out = [], body = document.querySelector("#modal .modal-body"), box = document.querySelector("#modal [data-sk]");
      body.scrollTop = 0;
      if (body.scrollWidth > body.clientWidth + 0.5 || document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push("scrolls sideways");
      for (const el of box.querySelectorAll("button, select, input, summary, .hot.tap")) {
        const b = el.getBoundingClientRect();
        if (!b.width && !b.height) continue;                                   // in a shut fold
        if (b.height < 43.5 || (el.matches(".hot, button") && b.width < 43.5)) out.push(`${el.id || el.tagName} is ${Math.round(b.width)}×${Math.round(b.height)}`);
      }
      const table = box.querySelector(".sk-table"), dock = box.querySelector(".sk-dock");
      let over = null;
      if (bar && table && dock && getComputedStyle(dock).position === "sticky") {
        over = Math.round(table.getBoundingClientRect().bottom - dock.getBoundingClientRect().top);                  // the key under the board too
        if (over > 0.5) out.push(`the board and its key are ${over}px under the buttons`);
        const size = table.querySelector("svg.room[role=group]");
        if (size && size.getBoundingClientRect().width < 243.5) out.push(`the board is ${Math.round(size.getBoundingClientRect().width)}px`);
      }
      return out.map(x => `${phase}: ${x}`);
    }, { phase, bar });
    bad.push(...await measure("setup", false));
    if (w.share) bad.push(...await page.evaluate(() => {
      const b = document.querySelector("#sk-begin").getBoundingClientRect(), body = document.querySelector("#modal .modal-body").getBoundingClientRect();
      return b.bottom > body.bottom + 0.5 ? [`setup: Start is ${Math.round(b.bottom - body.bottom)}px below the fold`] : [];
    }));
    await page.click("#sk-gear > summary");
    bad.push(...await measure("setup, fold open", false));
    await page.click("#sk-scores > summary");
    await page.click("#sk-paper > summary");
    bad.push(...await measure("setup, every fold open", false));
    if (await page.evaluate(() => document.querySelectorAll("#modal .sk-scores tbody tr").length) !== 2) bad.push("setup: the long name's row isn't listed");
    await page.click("#sk-addrun");                                           // the added line and Take it back
    bad.push(...await measure("setup, a paper run added", false));
    bad.push(...await page.evaluate(() => [...document.querySelectorAll("#modal .sk-scores td, #modal .sk-scores th")]
      .filter(x => x.scrollWidth > x.clientWidth + 0.5).map(x => `a score cell is cut off: ${x.textContent.slice(0, 20)}`)));
    for (const game of ["packet", "ghost", "hound", "split", "circuit"]) {
      await page.evaluate(() => { if (skim.run) { skim.run = null; skimDraw(""); } });
      await page.click("#sk-t3");
      await page.click(`#sk-g-${game}`);
      await page.click("#sk-begin");
      const seen = new Set();
      for (let i = 0; i < 60; i++) {
        const state = await page.evaluate(() => skim.run && (skim.run.s.status === "ACTIVE" ? skim.run.s.phase || "cards" : "over"));
        if (!state) break;
        if (!seen.has(state)) { seen.add(state); bad.push(...await measure(`${game} ${state}`, w.share && state !== "over")); }
        if (state === "ASSIGN" && w.share && !seen.has("pairs")) {
          seen.add("pairs");
          for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
            await page.evaluate(d => { skim.run.s.dice = d; skimDraw(""); }, [a, b]);
            bad.push(...await measure(`${game} ${a} and ${b}`, true));
          }
        }
        if (state === "over") break;
        await page.evaluate(() => {
          const q = s => document.querySelector(`#modal ${s}`), tap = el => el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          const hot = q(".hot.tap");
          const el = q("[data-card]:not([disabled])") || q("#sk-lay:not([disabled])") || q("#sk-roll") || q("#sk-sig0") || hot || q("#sk-a-END");
          if (el) tap(el);
        });
      }
      if (seen.size < 2) bad.push(`${game}: only ${[...seen].join(", ")} was drawn`);
    }
    const out = [...new Set([...bad, ...errors])];
    rows.push({ width: w.name, screen: "skims", header: "", overflow: "", name: "", targets: out.slice(0, 8).join("; ") || "ok", text: "", fold: "", ok: !out.length });
    await c.close();
  }
}

// SK3: motion on, at 375×812, all five games. Right after each press, at 0, 60 and 150 ms, every node on the board answers a tap
// at its centre and just inside each of its four edges with itself, while pieces slide and firewalls land larger than their
// nodes (the pointer-events rule, order SK3 §8). The buttons don't move and nothing scrolls sideways. Start isn't probed: the board
// is still opening, and nothing on it can be tapped yet.
async function skimsMotion(browser, file, rows) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter();
  if (!Engine.addLoadout(ch, "gear", "smart-deck-ii").ok) throw new Error("phone-check's skims: no deck");
  ch.gear[ch.gear.length - 1].inUse = true;
  const seed = JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "main" });
  const beats = JSON.parse(readFileSync(new URL("../tests/skims-beats.fixture.json", import.meta.url), "utf8"));
  const c = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  await c.addInitScript(s => { try { if (!localStorage.getItem("shadows.active.v1")) localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
  const page = await c.newPage(), errors = [], bad = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(pathToFileURL(file).href);
  await page.click("[data-open]");
  await page.click('[data-vpop="crank"]');
  await page.click("[data-skims]");
  await page.waitForTimeout(400);                                    // the dialog's own entrance
  let probed = 0, moving = 0;
  /* One scene from the fixture, then its press, then the probes. */
  for (const name of ["beat", "move", "crossed", "turn", "key", "cache", "block", "hound", "caught", "daemon", "lands", "erase", "cable", "join", "surge", "winG", "winC", "burnS"]) {
    const sc = beats[name];
    await page.evaluate(sc => {
      const a = sc.act;
      const dice = (a.dice || sc.spike || []).slice();
      window.rollD = () => dice.length ? dice.shift() : 2;
      skim.run = { s: sc.s, fate: sc.fate, turnBy: 0, trail: sc.trail.slice(), past: [], say: "", tip: "", placing: a.type === "BLOCK",
        pipe: a.type === "PLACE" ? { at: a.at, rot: a.rot } : null };
      skim.shown = false; skim.rolled = 0; skimDraw("");
      document.querySelector("#modal .modal-body").scrollTop = 0;
    }, sc);
    const a = sc.act;
    const sel = a.type === "PLAY" ? `#sk-card${a.card}` : a.type === "ROLL" ? "#sk-roll" : a.type === "ASSIGN" ? `#sk-sig${a.signal}`
      : a.type === "PLACE" ? "#sk-lay" : a.type === "END" || a.type === "SPOOF" ? `#sk-a-${a.type}` : `[data-cell="${a.at}"]`;
    const out = await page.evaluate(async sel => {
      const el = document.querySelector(`#modal ${sel}`);
      if (!el) return { bad: [`no ${sel}`], probed: 0, moving: 0 };
      el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const bad = [], body = document.querySelector("#modal .modal-body");
      const buttons = () => [...document.querySelectorAll("#modal .sk button")].map(b => { const r = b.getBoundingClientRect(); return `${b.id} ${Math.round(r.x)},${Math.round(r.y)}`; }).join(" ");
      const before = buttons();
      let probed = 0, moving = 0, at = 0;
      for (const t of [0, 60, 150]) {
        await new Promise(r => setTimeout(r, t - at)); at = t;
        moving = Math.max(moving, document.querySelector("#modal [data-sk]").getAnimations({ subtree: true }).filter(a => a.playState === "running").length);
        if (body.scrollWidth > body.clientWidth + 0.5) bad.push(`${t} ms: scrolls sideways`);
        if (buttons() !== before) bad.push(`${t} ms: a button moved`);
        for (const hot of document.querySelectorAll("#modal g.hot")) {
          const r = hot.querySelector(".pad0").getBoundingClientRect(), d = 2;
          for (const [x, y] of [[r.x + r.width / 2, r.y + r.height / 2], [r.x + d, r.y + r.height / 2], [r.right - d, r.y + r.height / 2], [r.x + r.width / 2, r.y + d], [r.x + r.width / 2, r.bottom - d]]) {
            if (y < body.getBoundingClientRect().top || y > body.getBoundingClientRect().bottom) continue;
            const got = document.elementFromPoint(x, y), mine = got && got.closest(".hot");
            if (got && got.closest(".sk-dock, .sk-leave")) continue;               // the buttons stick over the foot of a tall page
            probed++;
            if (mine !== hot) bad.push(`${t} ms: node ${hot.dataset.cell} at ${Math.round(x)},${Math.round(y)} is ${mine ? mine.dataset.cell : got && got.getAttribute("class")}`);
          }
        }
      }
      return { bad: bad.slice(0, 3), probed, moving };
    }, sel);
    probed += out.probed; moving += out.moving;
    bad.push(...out.bad.map(x => `${name}: ${x}`));
  }
  if (probed < 1000) bad.push(`only ${probed} probes`);
  if (!moving) bad.push("nothing was moving");
  const out = [...new Set([...bad, ...errors])];
  rows.push({ width: "375×812", screen: "skims in motion", header: "", overflow: "", name: "", targets: out.slice(0, 8).join("; ") || `ok (${probed} probes)`, text: "", fold: "", ok: !out.length });
  await c.close();
}

// A name with no space to break at, everywhere a character's, a player's or a cast member's name is drawn: Home, its dialogs, every sheet tab, the
// vitals drawer, the wizard's steps, the death screen and a GM's table. It wraps inside its own box, so nothing scrolls sideways. The header's one
// line ends in an ellipsis on purpose, and that's allowed. Each stop has to find the name drawn, so a stop that shows none can't pass quietly.
const NAME_SIZES = [{ width: 320, height: 640 }, { width: 375, height: 812 }];
const UNBROKEN = "Wolfeschlegelsteinhausenbergerdorff".repeat(3).slice(0, 80);
const nameMeasure = run => {
  const de = document.documentElement, out = [], dlg = document.querySelector("#modal[open]"), modal = dlg && dlg.querySelector(".modal-body");
  if (de.scrollWidth > de.clientWidth) out.push(`the page scrolls sideways by ${de.scrollWidth - de.clientWidth}px`);
  if (modal && modal.scrollWidth > modal.clientWidth + 1) out.push(`the dialog scrolls sideways by ${modal.scrollWidth - modal.clientWidth}px`);
  let drawn = 0;
  const w = document.createTreeWalker(dlg || document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const el = w.currentNode.parentElement;
    if (!w.currentNode.textContent.includes(run) || !el.getClientRects().length || el.closest("[inert], .brand, .sr-only, script, style, option")) continue;
    const rg = document.createRange(); rg.selectNodeContents(w.currentNode);
    const rects = [...rg.getClientRects()].filter(r => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    drawn++;
    const right = Math.max(...rects.map(r => r.right));
    // Its own box, and each box around it up to the page: the name sticks out of none of them.
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (getComputedStyle(e).display === "inline") continue;
      const by = Math.round(right - e.getBoundingClientRect().right);
      if (by > 1) { out.push(`the name is ${by}px past ${e.tagName.toLowerCase()}${e.classList.length ? "." + e.classList[0] : ""}`); break; }
    }
    if (right > de.clientWidth + 1) out.push(`the name is ${Math.round(right - de.clientWidth)}px past the screen`);
  }
  return { drawn, out: [...new Set(out)] };
};
async function longNames(browser, file, rows, sizes = NAME_SIZES) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter("professional"); ch.identity.name = UNBROKEN; ch.meta.updated = "2026-10-02T10:00:00.000Z";
  const older = JSON.parse(JSON.stringify(ch)); older.meta.updated = "2026-09-01T10:00:00.000Z";
  const seed = tableSeed(), t = Engine.migrateTable(seed.table.table);
  const pid = Engine.addPlayer(t, { name: UNBROKEN }).id, seat = JSON.parse(JSON.stringify(ch));
  seat.meta.id = "TAG-FFFF-FFFF-FFFF";
  if (!Engine.importSeat(t, pid, seat).ok) throw new Error("longNames: the seat didn't import");
  const cast = Engine.addCastMember(t, { name: UNBROKEN }).id;
  Engine.setCastBlock(t, cast, { stats: { BOD: 8 } });
  t.audit = [];
  const table = JSON.parse(JSON.stringify({ ...seed.table, table: t }));
  for (const z of sizes) {
    const c = await browser.newContext({ viewport: z, reducedMotion: "reduce" });
    await c.addInitScript(STILL);
    await c.addInitScript(([s, tb]) => { try {
      localStorage.setItem("shadows.feature.gm", "on");
      if (!localStorage.getItem("shadows.active.v1")) localStorage.setItem("shadows.active.v1", s);
      if (!localStorage.getItem("shadows.table.v1." + tb.table.meta.id)) localStorage.setItem("shadows.table.v1." + tb.table.meta.id, JSON.stringify(tb));
    } catch (e) {} }, [JSON.stringify({ ch, section: "main" }), table]);
    const page = await c.newPage(), errors = [];
    page.setDefaultTimeout(5000);
    page.on("pageerror", e => errors.push(e.message));
    const stop = async (screen, act, named = true) => {
      let bad;
      try {
        await act();
        const m = await page.evaluate(nameMeasure, UNBROKEN);
        bad = m.out;
        if (named && !m.drawn) bad.push("no name drawn here");
      } catch (e) { bad = [`could not reach it: ${e.message.split("\n")[0]}`]; }
      bad.push(...errors.splice(0));
      rows.push({ width: `${z.width}px`, screen: `long name: ${screen}`, header: "", overflow: "", name: bad.slice(0, 4).join("; ") || "ok", targets: "", text: "", fold: "", ok: !bad.length });
    };
    const home = async () => { await page.goto(pathToFileURL(file).href); await page.waitForSelector("[data-open]"); };
    await stop("Home", home);
    await stop("Home, Remove", () => page.click("[data-remove]"));
    await stop("Home, an older copy", async () => { await home();
      await page.setInputFiles("#file-import", { name: "older.shadows.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(older)) });
      await page.waitForSelector("#modal[open] [data-replacego]"); });
    await stop("Home, Copy's notice", async () => { await home(); await page.click("[data-copychar]"); });
    await home();
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    for (const sec of await page.$$eval("#topnav [data-sec]", bs => bs.map(b => b.dataset.sec)))
      await stop(`sheet, ${sec}`, () => page.click(`#topnav [data-sec="${sec}"]`), sec === "main");
    await stop("CRANK's skims, Scores", async () => {
      await page.evaluate(() => localStorage.setItem("shadows.skimscores.v1", JSON.stringify({ [S.ch.meta.id]: { pts: 999999999, runs: 999999, wins: 999999, streak: 999999, best: 999999, seen: [] } })));
      await page.click('#topnav [data-sec="main"]'); await page.click('[data-vpop="crank"]'); await page.click("[data-skims]"); await page.click("#sk-scores > summary"); });
    await home();
    await page.click("[data-open]");
    await page.waitForSelector("#topnav [data-sec]");
    await stop("the vitals drawer", () => page.evaluate(() => openVitals()));
    await stop("the death screen", () => page.evaluate(() => { closeVitals(); deathPrompt(S.ch); }));
    // The wizard, on the same character unlocked: every step, Review last.
    await page.evaluate(() => { document.querySelector("#modal").close(); S.ch.creation.locked = false; S.screen = "wizard"; S.maxReached = STEPS.length - 1; update(); });
    for (const id of await page.evaluate(() => STEPS.map(s => s.id)))
      await stop(`wizard, ${id}`, () => page.evaluate(i => { S.step = STEPS.findIndex(s => s.id === i); update(); }, id), id === "review");
    await home();
    await page.click("[data-topen]");
    const tab = id => page.click(`[data-tsec="${id}"]`);
    await stop("table, players", () => tab("players"));
    await stop("table, the read-only sheet", () => page.locator(`.crew-group, section, li`).filter({ hasText: UNBROKEN }).locator("[data-seat]").last().click());
    await stop("table, a seat's page", () => page.click("[data-roseat]"));
    await stop("table, cast", () => tab("cast"));
    await stop("table, a member", () => page.click(`[data-copen="${cast}"]`));
    await stop("table, a member in Edit", () => page.click("[data-edit]"), false);
    await stop("table, an encounter", () => page.evaluate(([cid, name]) => {
      const e = Engine.addEncounter(S.table, { name: "Docks" }).id;
      for (const p of [{ kind: "cast", id: cid }, { kind: "pc", name }]) Engine.addParticipant(S.table, e, p);
      S.tsection = "encounters"; S.encOpen = e; update();
    }, [cast, UNBROKEN]));
    await c.close();
  }
}

// SK4: the skims' two pages print upright on their own named page, on Letter and on A4, and the character's print keeps its pages
// and their size. The press is the app's own button, with print() stubbed: page.pdf() is what renders.
async function skimsPaper(browser, file, rows) {
  const { Engine } = loadEngine();
  const ch = lockedCharacter();
  const seed = JSON.stringify({ ch: JSON.parse(JSON.stringify(ch)), section: "main" });
  const boxes = pdf => [...pdf.toString("latin1").matchAll(/\/MediaBox\s*\[\s*([\d.\s]+)\]/g)].map(m => m[1].trim().split(/\s+/).slice(2).map(n => Math.round(+n)).join("×"));
  for (const paper of ["Letter", "A4"]) {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await c.addInitScript(s => { try { if (!localStorage.getItem("shadows.active.v1")) localStorage.setItem("shadows.active.v1", s); } catch (e) {} }, seed);
    const page = await c.newPage(), errors = [], bad = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.click("[data-open]");
    const print = async () => boxes(await page.pdf({ format: paper, preferCSSPageSize: true, printBackground: true }));
    const before = await print();
    await page.click('[data-vpop="crank"]');
    await page.click("[data-skims]");
    await page.click("#sk-paper > summary");
    await page.evaluate(() => { window.print = () => {}; });
    await page.click("#sk-sheet");
    // Under the last page the page's own colour shows, when background graphics are on.
    await page.emulateMedia({ media: "print" });
    const under = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.emulateMedia({ media: null });
    if (under !== "rgb(255, 255, 255)") bad.push(`the page under the skims' pages is ${under}, not white`);
    const skims = await print();
    const held = await page.evaluate(() => document.querySelectorAll("#printSheet .p-skim").length);
    const after = await print();
    const upright = skims.every(b => { const [w, h] = b.split("×").map(Number); return h > w; });
    if (skims.length !== 2) bad.push(`the skims printed ${skims.length} pages`);
    if (!upright) bad.push(`the skims printed ${skims.join(", ")}, not upright`);
    if (before.length < 2) bad.push(`the character printed ${before.length} pages`);
    if (held) bad.push("the skims' pages are still in the container after afterprint");
    if (after.join() !== before.join()) bad.push(`the character printed ${before.join(", ")} before and ${after.join(", ")} after`);
    const out = [...new Set([...bad, ...errors])];
    rows.push({ width: "print", screen: `SK4: the skims on ${paper}`, layout: out.join("; ") || `ok (${skims.length} of ${skims[0]}, the character ${before.length})`, ok: !out.length });
    await c.close();
  }
}

const PASSES = [
  { name: "everyTab", parts: WIDTHS, secs: 2, run: (o, z) => everyTab(browser, file, o.rows, [z]) },
  { name: "wizardSteps", parts: STEP_WIDTHS, secs: 8, run: (o, z) => wizardSteps(browser, file, o.rows, [z]) },
  { name: "wizardPicks", parts: STEP_WIDTHS, secs: 8, run: (o, z) => wizardPicks(browser, file, o.rows, [z]) },
  { name: "wizardExplains", parts: EXPLAIN_SIZES, secs: 6, run: (o, z) => wizardExplains(browser, file, o.rows, [z]) },
  { name: "phoneFloors", secs: 1, run: o => phoneFloors(browser, file, o.rows) },
  { name: "weaponFloors", secs: 3, run: o => weaponFloors(browser, file, o.rows) },
  { name: "toastFloors", secs: 3, run: o => toastFloors(browser, file, o.rows) },
  { name: "skimsFloors", parts: SKIM_SIZES, secs: 15, run: (o, z) => skimsFloors(browser, file, o.rows, [z]) },
  { name: "skimsMotion", secs: 8, run: o => skimsMotion(browser, file, o.rows) },
  { name: "skimsPaper", secs: 4, run: o => skimsPaper(browser, file, o.rows) },
  { name: "sm6Floors", secs: 20, run: o => sm6Floors(browser, file, o.rows) },
  { name: "sm6Wizard", parts: SM6W_SIZES, secs: 8, run: (o, z) => sm6Wizard(browser, file, o.rows, [z]) },
  { name: "sm7Filters", parts: SM7_SIZES, secs: 12, run: (o, z) => sm7Filters(browser, file, o.rows, [z]) },
  { name: "grenadeFloors", secs: 4, run: o => grenadeFloors(browser, file, o.rows) },
  { name: "sheetHelp", secs: 7, run: o => sheetHelp(browser, file, o.rows) },
  { name: "encounterFloors", secs: 6, run: o => encounterFloors(browser, file, o.rows) },
  { name: "panelWidthFloors", secs: 12, run: o => panelWidthFloors(browser, file, o.rows) },
  { name: "defenseFloors", secs: 3, run: o => defenseFloors(browser, file, o.rows) },
  { name: "encounterTimerFloors", secs: 2, run: o => encounterTimerFloors(browser, file, o.rows) },
  { name: "encounterUseFloors", secs: 2, run: o => encounterUseFloors(browser, file, o.rows) },
  { name: "encounterEndFloors", secs: 6, run: o => encounterEndFloors(browser, file, o.rows) },
  { name: "printFloors", secs: 6, run: o => printFloors(browser, file, o.rows) },
  { name: "printFront", secs: 6, run: o => printFront(browser, file, o.rows) },
  { name: "printPages", secs: 12, run: o => printPages(browser, file, o.rows) },
  { name: "tagScanFloors", parts: SCAN_WIDTHS, secs: 4, run: (o, z) => tagScanFloors(browser, file, o.rows, [z]) },
  { name: "nightFloors", parts: NIGHT_WIDTHS, secs: 4, run: (o, z) => nightFloors(browser, file, o.rows, [z]) },
  { name: "tableBeatFloors", parts: NIGHT_WIDTHS, secs: 9, run: (o, z) => tableBeatFloors(browser, file, o.rows, [z]) },
  { name: "stripFloors", parts: STRIP_WIDTHS, secs: 11, run: (o, z) => stripFloors(browser, file, o.rows, [z]) },
  { name: "stripTurns", secs: 15, run: o => stripTurns(browser, file, o.rows) },
  { name: "endings", parts: END_SIZES, secs: 30, run: (o, z) => endings(browser, file, o.rows, [z]) },
  { name: "stripWaves", parts: STRIP_WIDTHS, secs: 30, run: (o, z) => stripWaves(browser, file, o.rows, [z]) },
  { name: "readoutFloors", parts: NIGHT_WIDTHS, secs: 15, run: (o, z) => readoutFloors(browser, file, o.rows, [z]) },
  { name: "twoTabsCheck", secs: 1, run: o => twoTabsCheck(browser, file, o.rows) },
  { name: "longNames", parts: NAME_SIZES, secs: 6, run: (o, z) => longNames(browser, file, o.rows, [z]) },
  { name: "characterLayout", parts: LAYOUT_WIDTHS, secs: 3, run: (o, z) => characterLayout(browser, file, o.rows, [z]) },
  { name: "tableScreens", parts: TABLE_WIDTHS, secs: 1.5, table: true, run: (o, z) => tableScreens(browser, file, o.rows, o.numbers, [z]) },
  { name: "tableExtras", secs: 3, table: true, run: o => tableExtras(browser, file, o.rows, o.numbers) },
  { name: "tableHelp", secs: 1.5, table: true, run: o => tableHelp(browser, file, o.rows, o.numbers) },
  { name: "tableKeys", secs: 2, table: true, run: o => tableKeys(browser, file, o.rows) },
  // S18 (L9): the frame fixture, recorded or diffed once every size is in.
  { name: "frames", parts: FIXTURE_SIZES, secs: 5, run: async (o, z) => { o.frames = await recordFrames(browser, file, seed, [z]); }, finish: (outs, out) => {
    const frames = Object.assign({}, ...outs.map(o => o.frames));
    if (record) {
      writeFileSync(FIXTURE_FILE, JSON.stringify(frames, null, 1) + "\n");
      console.log(`Recorded ${Object.keys(frames).length} frames to tools/frame-fixture.json.`);
      return;
    }
    const was = JSON.parse(readFileSync(FIXTURE_FILE, "utf8"));
    const diffs = [];
    for (const k of new Set([...Object.keys(was), ...Object.keys(frames)])) {
      const a = JSON.stringify(was[k] ?? null), b = JSON.stringify(frames[k] ?? null);
      if (a !== b) diffs.push(k);
    }
    out.rows.push({ width: "all", screen: `frame fixture (${Object.keys(was).length} frames)`,
      layout: diffs.length ? `${diffs.length} differ: ${diffs.slice(0, 8).join("; ")}` : "no difference", ok: !diffs.length });
  } },
  { name: "hitFloors", parts: HIT_FIGHTS, secs: f => f.rowsWanted > 7 ? 59 : 30, run: (o, f) => hitFloors(browser, file, o.rows, [f]) },
  { name: "barRests", parts: BAR_WIDTHS, secs: 3, run: (o, z) => barRests(browser, file, o.rows, [z]) },
  { name: "hitForm", parts: FORM_WIDTHS, secs: 29, run: (o, z) => hitForm(browser, file, o.rows, [z]) },
  { name: "takeHit", parts: TAKE_HIT_SIZES, secs: 6, run: (o, z) => takeHit(browser, file, o.rows, [z]) },
  { name: "dyingFloors", parts: DYING_SIZES, secs: 14, run: (o, z) => dyingFloors(browser, file, o.rows, [z]) },
];

const names = PASSES.map(p => p.name), args = phoneArgs(process.argv.slice(2), names);
if (!args.error && args.record && args.only && !args.only.includes("frames")) args.error = "--record-fixture is written by the frames pass, so --only has to name it";
if (args.error) { console.error(`phone-check: ${args.error}`); process.exit(2); }
if (args.list) { console.log(names.join("\n")); process.exit(0); }
record = args.record;
const passes = PASSES.filter(p => (!args.only || args.only.includes(p.name)) && !(record && p.table)), most = phoneJobs(), began = performance.now();

browser = await launch();
// K4 (Decision 307): from 1280px the page scrolls in #app, not the window. `__pg()` is whichever box scrolls, as the app's pageScroller() says,
// in every page this run opens; each scroll and each read of the scroll position below goes through it.
{ const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => { const c = await nc(...a); await c.addInitScript(() => { window.__pg = () => (matchMedia("(min-width:1280px)").matches && document.getElementById("app")) || document.scrollingElement; }); return c; }; }
const dir = mkdtempSync(join(tmpdir(), "shadows-phone-"));
file = join(dir, "shadows-character-sheet.html");
const rows = [], over = new Set();
try {
  writeFileSync(file, args.file ? readFileSync(args.file, "utf8") : buildHtml());
  console.log(`${passes.length} of ${PASSES.length} passes, ${most} at once. A split pass's seconds are its parts' added up.`);
  const got = await runPasses(passes, { most, onDone: p => { if (p.over) over.add(p.name); console.log(`${String(p.done).padStart(3)}/${p.of}  ${p.name.padEnd(21)} ${p.seconds.toFixed(1).padStart(6)}s  ${p.over ? `${p.over} OVER of ${p.rows}` : `${p.rows} ok`}${p.parts > 1 ? `, ${p.parts} parts` : ""}`); } });
  rows.push(...got.rows); tableNumbers.push(...got.numbers);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(`Done in ${Math.round((performance.now() - began) / 1000)}s.\n`);

console.log(`Header budget: ${HEADER_MAX_SHARE * 100}% of the screen's height, pinned after scrolling. Overflow budget: none. On the sheet, the name should fit.`);
console.log(`Controls: 24px or more, 44px on the touch phone. Text: 11px or more.`);
console.log(`Fold: the strip's HP inside the pinned header, one line with no pill past its edge; the vitals bar and a sheet's jump bar one row.\n`);
console.table(rows.map(r => ({ ...r, ok: r.ok ? "ok" : "OVER" })));
if (tableNumbers.length) {
  console.log("\nA table's screens (main as x+width; fields and textareas the widest px; prose the widest px against 75ch; cards a row and their widths):");
  console.table(tableNumbers);
}
if (keyNumbers.length) { console.log("\nThe keys (Decision 259), scrollY before and after Esc:"); console.table(keyNumbers); }
const bad = rows.filter(r => !r.ok);
for (const r of bad.filter(r => String(r.width).startsWith("table "))) console.log(`${r.width} | ${r.screen} | ${r.layout}`);
const byWidth = [...new Set(bad.map(r => r.width))];
if (args.only) console.log(`\nA partial run: ${passes.map(p => p.name).join(", ")}, ${passes.length} of ${PASSES.length} passes. The check before a PR is the full run.`);
console.log(bad.length ? `\nOver budget at: ${byWidth.join(", ")}.` : args.only ? "\nEvery width in it fits." : "\nEvery width fits.");
const again = record ? "" : againLine(names.filter(n => over.has(n)), { most, file: args.file });
if (again) console.log(again);
process.exit(bad.length ? 1 : 0);
