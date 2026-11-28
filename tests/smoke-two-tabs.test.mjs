/**
 * T1 (W38): two tabs on one character or table. A tab that isn't holding the newest stored copy stops saving and says so.
 *
 * jsdom windows don't share storage, so these tests play "the other tab" by writing this window's own storage (otherTab) and,
 * where a real browser would fire one, dispatch the `storage` event by hand (otherTab.event). The save-time check is the
 * guarantee and the event is only early: tests that don't dispatch an event are the ones that prove the check.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boot } from "./harness.mjs";
import { Engine, named, card, withDownloads, GM_ON, seedTable, tableCard, packStored, focused } from "./smokekit.mjs";

const CHAR = "shadows.char.v1.", TABLE = "shadows.table.v1.";
const BANNER = /changed in another browser tab/;

// The other tab: read the entry, edit it, move `changed` a minute on (unless it's asked not to), write it back.
function otherTab(app, key, edit, { move = true } = {}) {
  const ls = app.window.localStorage, e = JSON.parse(ls.getItem(key));
  edit(e);
  if (move) e.changed = new Date(Date.parse(e.changed) + 60000).toISOString();
  const s = JSON.stringify(e);
  ls.setItem(key, s);
  return s;
}
otherTab.event = (app, key, oldValue = null, newValue = null) =>
  app.window.dispatchEvent(new app.window.StorageEvent("storage", { key, oldValue, newValue }));

const entryOf = (app, key) => JSON.parse(app.window.localStorage.getItem(key));
const commitNote = (app, text) => app.window.eval(`commit('notes', 'Notes', () => { S.ch.notes = ${JSON.stringify(text)}; })`);
const main = app => app.$("#main").textContent;

function maraOpen() {
  const mara = Engine.migrate(named("Mara Vance"));
  const key = CHAR + mara.meta.id;
  const app = boot({ storage: { "shadows.active.v1": { ch: mara, section: "main" } } });
  card(app, "Mara Vance").querySelector("[data-open]").click();
  return { app, key, mara };
}
function tableOpen() {
  const [t, storage] = seedTable("Pier night");
  const app = boot({ storage: { ...GM_ON, ...storage } });
  tableCard(app, "Pier night").querySelector("[data-topen]").click();
  return { app, key: TABLE + t.meta.id, t };
}
const renameTable = (app, name) => app.window.eval(`tableChange(() => { S.table.meta.name = ${JSON.stringify(name)}; })`);

test("T1: a press in a tab holding an older copy writes nothing, and says so", () => {
  const { app, key } = maraOpen();
  const theirs = otherTab(app, key, e => { e.ch.notes = "tab A played this"; });
  commitNote(app, "tab B typed this");
  assert.equal(app.window.localStorage.getItem(key), theirs, "this tab wrote over the other tab's copy");
  assert.equal(entryOf(app, key).ch.notes, "tab A played this");
  assert.match(main(app), BANNER);
  assert.match(main(app), /Nothing here is being saved/);
  assert.deepEqual(app.errors, []);
});

test("T1: typing in Notes (update(false)) draws the banner without a further press", () => {
  const { app, key } = maraOpen();
  app.click('[data-sec="notes"]');
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  app.window.eval("S.ch.notes = 'typed'; update(false);");
  assert.match(main(app), BANNER, "a refused save on update(false) drew nothing");
});

test("T1: the event raises the banner before anything is pressed", () => {
  const { app, key } = maraOpen();
  const theirs = otherTab(app, key, e => { e.ch.notes = "tab A"; });
  assert.doesNotMatch(main(app), BANNER);
  otherTab.event(app, key, null, theirs);
  assert.match(main(app), BANNER);
  assert.equal(app.window.localStorage.getItem(key), theirs, "the event wrote");
  assert.deepEqual(app.errors, []);
});

test("T1: Load the newer copy opens the other tab's character on the same tab", () => {
  const { app, key } = maraOpen();
  app.click('[data-sec="skills"]');
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  commitNote(app, "tab B");
  assert.equal(app.$("#undotoast").hidden, false, "the commit showed no undo toast");
  app.click("[data-stale-load]");
  assert.equal(app.$("#undotoast").hidden, true, "the dropped copy's Undo outlived Load");
  assert.doesNotMatch(main(app), BANNER);
  assert.equal(app.window.eval("S.section"), "skills", "Load changed the tab of the sheet");
  assert.equal(app.window.eval("S.ch.notes"), "tab A");
  assert.equal(focused(app).tagName, "H1", "focus isn't on the page's h1");
  commitNote(app, "tab B again");
  assert.equal(entryOf(app, key).ch.notes, "tab B again", "a commit after Load didn't save");
  assert.doesNotMatch(main(app), BANNER);
});

test("T1: an export or a tab change in the other tab stales nothing; a later changed with the same character is adopted", () => {
  const { app, key } = maraOpen();
  const tell = s => otherTab.event(app, key, null, s);
  tell(otherTab(app, key, e => { e.exported = e.changed; }, { move: false }));
  tell(otherTab(app, key, e => { e.section = "skills"; }, { move: false }));
  assert.doesNotMatch(main(app), BANNER, "an export or a view change staled the tab");
  commitNote(app, "tab B");
  assert.doesNotMatch(main(app), BANNER);
  assert.equal(entryOf(app, key).ch.notes, "tab B", "the commit didn't save");
  assert.equal(entryOf(app, key).exported, entryOf(app, key).exported, "");
  // The other tab's export mark survives this tab's next write (the entry's `exported` is adopted, not overwritten).
  const marked = otherTab(app, key, e => { e.exported = e.changed; }, { move: false });
  commitNote(app, "tab B again");
  assert.equal(entryOf(app, key).exported, JSON.parse(marked).exported, "this tab's write dropped the other tab's export mark");
  // Part two: the other tab writes the same character with a later `changed`. This tab adopts it and writes forward from it.
  const later = JSON.parse(otherTab(app, key, () => {}));
  commitNote(app, "tab B third");
  assert.doesNotMatch(main(app), BANNER, "same character, later changed, was called stale");
  assert.ok(Date.parse(entryOf(app, key).changed) > Date.parse(later.changed), "changed didn't move forward from the other tab's");
});

test("T1: Keep this tab's copy asks, then writes over the other with a later changed", () => {
  const { app, key } = maraOpen();
  const theirs = JSON.parse(otherTab(app, key, e => { e.ch.notes = "tab A"; }));
  commitNote(app, "tab B");
  const keep = app.$("[data-stale-keep]");
  keep.focus();
  keep.click();
  assert.ok(app.$("#modal[open]"), "Keep didn't ask first");
  app.click("#modal [data-modalclose]");
  assert.match(main(app), BANNER, "Cancel took the banner away");
  assert.equal(entryOf(app, key).ch.notes, "tab A");
  assert.equal(focused(app), app.$("[data-stale-keep]"), "Cancel didn't hand focus back to Keep this tab's copy");
  app.$("[data-stale-keep]").click();
  app.click("#modal [data-stalekeepgo]");
  const now = entryOf(app, key);
  assert.equal(now.ch.notes, "tab B");
  assert.ok(Date.parse(now.changed) > Date.parse(theirs.changed), "Keep's changed isn't later than the other tab's");
  assert.doesNotMatch(main(app), BANNER);
  assert.equal(focused(app).tagName, "H1");
  app.window.eval("goHome()");
  assert.match(card(app, "Mara Vance").textContent, /Changes not exported yet/);
  assert.deepEqual(app.errors, []);
});

test("T1: Keep, Export the other copy first, downloads the stored copy and then keeps this tab's", () => {
  const { app, key } = maraOpen();
  const got = withDownloads(app);
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  commitNote(app, "tab B");
  app.click("[data-stale-keep]");
  app.click("#modal [data-staleexport]");
  assert.equal(got.length, 1, "no download");
  assert.equal(entryOf(app, key).ch.notes, "tab B");
});

test("T1: Remove in another tab isn't undone by a press here", () => {
  for (const exit of ["again", "home"]) {
    const { app, key } = maraOpen();
    app.window.localStorage.removeItem(key);
    commitNote(app, "tab B");
    assert.equal(app.window.localStorage.getItem(key), null, "a press wrote the removed entry back");
    assert.match(main(app), /removed in another browser tab/);
    assert.ok(app.$("[data-stale-again]") && app.$("[data-stale-home]"));
    if (exit === "again") {
      app.click("[data-stale-again]");
      const e = entryOf(app, key);
      assert.equal(e.ch.notes, "tab B");
      assert.equal(e.exported, null);
      assert.doesNotMatch(main(app), /removed in another browser tab/);
    } else {
      app.click("[data-stale-home]");
      assert.equal(app.window.eval("S.screen"), "home");
      assert.equal(app.window.localStorage.getItem(key), null, "Go home wrote the entry");
    }
    assert.deepEqual(app.errors, []);
  }
});

test("T1: Load after a Remove elsewhere shows the removed line, with focus on Save it again", () => {
  const { app, key } = maraOpen();
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  commitNote(app, "tab B");
  assert.match(main(app), BANNER);
  app.window.localStorage.removeItem(key);
  app.click("[data-stale-load]");
  assert.match(main(app), /removed in another browser tab/);
  assert.ok(focused(app).hasAttribute("data-stale-again"), "focus isn't on Save it again");
  assert.deepEqual(app.errors, []);
});

test("T1: Export from a stale tab downloads, and marks nothing exported", () => {
  const { app, key } = maraOpen();
  const got = withDownloads(app);
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  commitNote(app, "tab B");
  const before = entryOf(app, key).exported;
  app.click("[data-menu-toggle]"); app.click("#hdrmenu [data-export]");
  assert.equal(got.length, 1, "no download");
  assert.equal(entryOf(app, key).exported, before, "a stale export marked the other tab's play exported");
  assert.match(main(app), BANNER, "the banner went");
});

test("T1: Export from a tab that hasn't noticed yet still marks nothing", () => {
  const { app, key } = maraOpen();
  withDownloads(app);
  otherTab(app, key, e => { e.ch.notes = "tab A"; });
  const before = entryOf(app, key).exported;
  app.click("[data-menu-toggle]"); app.click("#hdrmenu [data-export]");
  assert.equal(entryOf(app, key).exported, before);
  assert.match(main(app), BANNER);
});

test("T1: a table gets the same guard", () => {
  {
    const { app, key } = tableOpen();
    const theirs = otherTab(app, key, e => { e.table.meta.name = "Their name"; });
    renameTable(app, "My name");
    assert.equal(app.window.localStorage.getItem(key), theirs, "the table's save wrote over the other tab's");
    assert.match(main(app), /This table changed in another browser tab/);
    app.click("[data-stale-load]");
    assert.doesNotMatch(main(app), BANNER);
    assert.equal(app.window.eval("S.table.meta.name"), "Their name");
    renameTable(app, "Mine again");
    assert.equal(entryOf(app, key).table.meta.name, "Mine again");
    assert.deepEqual(app.errors, []);
  }
  {
    const { app, key } = tableOpen();
    app.window.localStorage.removeItem(key);
    renameTable(app, "x");
    assert.equal(app.window.localStorage.getItem(key), null);
    assert.match(main(app), /This table was removed in another browser tab/);
    app.click("[data-stale-again]");
    assert.equal(entryOf(app, key).table.meta.name, "x");
    assert.equal(entryOf(app, key).exported, null);
  }
  {
    const { app, key } = tableOpen();
    const theirs = JSON.parse(otherTab(app, key, e => { e.table.meta.name = "Theirs"; }));
    otherTab.event(app, key);
    assert.match(main(app), BANNER, "the event didn't reach the table");
    app.$("[data-stale-keep]").click();
    app.click("#modal [data-stalekeepgo]");
    assert.ok(Date.parse(entryOf(app, key).changed) > Date.parse(theirs.changed));
  }
});

test("T1: a table's menu Export from a stale tab marks nothing exported", () => {
  const { app, key } = tableOpen();
  withDownloads(app);
  otherTab(app, key, e => { e.table.meta.name = "Theirs"; });
  renameTable(app, "Mine");
  const before = entryOf(app, key).exported;
  app.click("[data-menu-toggle]"); app.click("[data-texport-open]");
  assert.equal(entryOf(app, key).exported, before);
});

test("T1: a seat's copy on a table draws no character banner", () => {
  const { app, key } = tableOpen();
  otherTab(app, key, e => { e.table.meta.name = "Theirs"; });
  renameTable(app, "Mine");
  assert.equal((main(app).match(/changed in another browser tab/g) || []).length, 1, "the table's banner should show once");
  const html = app.window.eval(`drawReadOnly(Engine.migrate(${JSON.stringify(named("Seat"))}), "main")`);
  assert.doesNotMatch(html, BANNER);
});

test("T1: Home redraws when another tab adds or removes a character, a table or a pack", () => {
  const app = boot({ storage: GM_ON });
  const ch = Engine.migrate(named("Zed Quill")), ck = CHAR + ch.meta.id;
  const [t, ts] = seedTable("Lowline"), tk = Object.keys(ts)[0];
  const packs = packStored(), pk = Object.keys(packs)[0];
  const ls = app.window.localStorage;
  ls.setItem(ck, JSON.stringify({ ch, step: 0, maxReached: 0, section: "main", changed: "2026-10-05T10:00:00.000Z", exported: null }));
  otherTab.event(app, ck);
  assert.ok(card(app, "Zed Quill"), "a new character didn't show");
  ls.removeItem(ck); otherTab.event(app, ck);
  assert.ok(!card(app, "Zed Quill"), "a removed character stayed");
  ls.setItem(tk, JSON.stringify(ts[tk])); otherTab.event(app, tk);
  assert.ok(tableCard(app, "Lowline"), "a new table didn't show");
  ls.removeItem(tk); otherTab.event(app, tk);
  assert.ok(!tableCard(app, "Lowline"), "a removed table stayed");
  const before = app.$("#main").innerHTML;
  ls.setItem(pk, JSON.stringify(packs[pk])); otherTab.event(app, pk);
  assert.notEqual(app.$("#main").innerHTML, before, "a new pack didn't redraw Home");
  ls.removeItem(pk); otherTab.event(app, pk);
  assert.equal(app.$("#main").innerHTML, before, "a removed pack stayed");
  ls.setItem(ck, JSON.stringify({ ch, step: 0, maxReached: 0, section: "main", changed: "2026-10-05T10:00:00.000Z", exported: null }));
  otherTab.event(app, null);   // another tab cleared storage, or wrote it all at once
  assert.ok(card(app, "Zed Quill"));
  assert.deepEqual(app.errors, []);
});

test("T1: Open on a card removed or changed since Home drew says so, or opens the stored copy", () => {
  const mara = Engine.migrate(named("Mara Vance")), key = CHAR + mara.meta.id;
  const app = boot({ storage: { "shadows.active.v1": { ch: mara, section: "main" } } });
  app.window.localStorage.removeItem(key);
  card(app, "Mara Vance").querySelector("[data-open]").click();
  assert.equal(app.window.eval("S.screen"), "home");
  assert.match(app.$("#undotoast").textContent, /isn't in this browser any more/);
  const b = Engine.migrate(named("Bo Vance")), kb = CHAR + b.meta.id;
  const w = boot({ storage: { "shadows.active.v1": { ch: b, section: "main" } } });
  otherTab(w, kb, e => { e.ch.notes = "played in A"; });   // no event: B's Home still shows the old copy
  card(w, "Bo Vance").querySelector("[data-open]").click();
  assert.equal(w.window.eval("S.ch.notes"), "played in A", "Open opened Home's drawn copy, not the stored one");
  commitNote(w, "B");
  assert.doesNotMatch(main(w), BANNER);
  assert.deepEqual([...app.errors, ...w.errors], []);
});

test("T1: a draft gets the same guard", () => {
  const ch = Engine.newCharacter(); ch.identity.name = "Half Done";
  const key = CHAR + ch.meta.id;
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: 0, maxReached: 0 } } });
  card(app, "Half Done").querySelector("[data-open]").click();
  assert.equal(app.window.eval("S.screen"), "wizard");
  const theirs = otherTab(app, key, e => { e.ch.identity.name = "Their name"; });
  app.window.eval("S.ch.identity.name = 'My name'; update();");
  assert.equal(app.window.localStorage.getItem(key), theirs);
  assert.match(main(app), BANNER);
  assert.deepEqual(app.errors, []);
});

test("T1: a draft locked in another tab loads as a sheet", () => {
  const ch = Engine.newCharacter(); ch.identity.name = "Half Done";
  const key = CHAR + ch.meta.id;
  const app = boot({ storage: { "shadows.draft.v1": { ch, step: 0, maxReached: 0 } } });
  card(app, "Half Done").querySelector("[data-open]").click();
  otherTab(app, key, e => { e.ch.creation.locked = true; });
  app.window.eval("S.ch.identity.name = 'My name'; update();");
  app.click("[data-stale-load]");
  assert.equal(app.window.eval("S.screen"), "sheet");
  assert.deepEqual(app.errors, []);
});

test("T1: with storage that throws, nothing is stale or removed", () => {
  const { app, key } = maraOpen();
  const proto = app.window.Storage.prototype, real = proto.getItem;
  proto.getItem = function () { throw new app.window.DOMException("blocked", "SecurityError"); };
  try {
    commitNote(app, "one");
    otherTab.event(app, key);
    otherTab.event(app, null);
    assert.doesNotMatch(main(app), /another browser tab/);
  } finally { proto.getItem = real; }
  assert.equal(entryOf(app, key).ch.notes, "one", "a throwing read stopped the save");
  assert.deepEqual(app.errors, []);
});

test("T1: stale state is page state: it is never written into a character or a table", () => {
  const { app, key } = maraOpen();
  otherTab(app, key, e => { e.ch.notes = "A"; });
  commitNote(app, "B");
  assert.ok(!/stale/.test(app.window.localStorage.getItem(key)));
  assert.ok(!/stale/.test(JSON.stringify(app.window.eval("S.ch"))));
});

// ── Review round: what a failed write, more typing, a second move elsewhere and a caret each did ──
const throwingSet = app => { const p = app.window.Storage.prototype, real = p.setItem; p.setItem = function () { throw new app.window.DOMException("full", "QuotaExceededError"); }; return () => { p.setItem = real; }; };

test("T1: a first save that threw leaves nothing to be 'removed': the couldn't-save line shows, never the removed banner", () => {
  const app = boot({ storage: {} });
  const undo = throwingSet(app);
  app.click("#btn-new");
  app.window.eval("S.ch.identity.name = 'One'; update();");
  app.window.eval("S.ch.identity.name = 'Two'; update();");
  assert.doesNotMatch(main(app), /another browser tab/, "a failed write was read as a removal");
  assert.match(main(app), /couldn't save your last change/);
  undo();
  const t = boot({ storage: { ...GM_ON } });
  const undoT = throwingSet(t);
  t.click("#btn-run-table"); t.$("#tbl-name").value = "Pier"; t.click("#modal [data-nameyes]");
  renameTable(t, "A"); renameTable(t, "B");
  assert.doesNotMatch(main(t), /another browser tab/, "a failed table write was read as a removal");
  assert.match(main(t), /couldn't save your last change/);
  undoT();
  assert.deepEqual([...app.errors, ...t.errors], []);
});

test("T1: the banner's count follows typing after it came up", () => {
  const { app, key } = maraOpen();
  otherTab.event(app, key, null, otherTab(app, key, e => { e.ch.notes = "A"; }));
  assert.match(main(app), /Nothing here is being saved. You haven.t changed anything since, so loading it loses nothing/);
  commitNote(app, "one"); commitNote(app, "two");
  assert.match(main(app), /drops your last 2 changes here/, "the count stayed at its first value");
  const { app: t, key: tk } = tableOpen();
  otherTab.event(t, tk, null, otherTab(t, tk, e => { e.table.meta.name = "Theirs"; }));
  renameTable(t, "m1"); renameTable(t, "m2");
  assert.match(main(t), /drops your last \d+ changes? here/);
});

test("T1: once stale, a Remove undone elsewhere or a change removed elsewhere is re-read before anything writes", () => {
  {
    const { app, key } = maraOpen();
    const saved = app.window.localStorage.getItem(key);
    app.window.localStorage.removeItem(key);
    commitNote(app, "B");
    assert.match(main(app), /removed in another browser tab/);
    app.window.localStorage.setItem(key, JSON.stringify(Object.assign(JSON.parse(saved), { changed: "2999-01-01T00:00:00.000Z" })));
    const restored = app.window.localStorage.getItem(key);
    app.click("[data-stale-again]");
    assert.equal(app.window.localStorage.getItem(key), restored, "Save it again overwrote an entry restored elsewhere");
    assert.match(main(app), /changed in another browser tab/);
    assert.ok(focused(app).hasAttribute("data-stale-load"), "focus didn't land on the flipped banner");
  }
  {
    const { app, key } = maraOpen();
    otherTab.event(app, key, null, otherTab(app, key, e => { e.ch.notes = "A"; }));
    app.window.localStorage.removeItem(key);
    otherTab.event(app, key);
    assert.match(main(app), /removed in another browser tab/, "the event didn't flip changed to removed");
  }
  {
    const { app, key } = maraOpen();
    const got = withDownloads(app);
    otherTab.event(app, key, null, otherTab(app, key, e => { e.ch.notes = "A"; }));
    app.click("[data-stale-keep]");
    app.window.localStorage.removeItem(key);   // removed while the ask is open, no event
    app.click("#modal [data-staleexport]");
    assert.equal(got.length, 0, "Export the other copy first exported something that wasn't there");
    assert.equal(app.window.localStorage.getItem(key), null, "Keep wrote over a removal");
    assert.match(main(app), /removed in another browser tab/);
    assert.ok(focused(app).hasAttribute("data-stale-again"), "focus didn't land on the flipped banner");
  }
});

test("T1: the stale redraw keeps the caret in a Notes textarea", () => {
  const { app, key } = maraOpen();
  commitNote(app, "hello world");
  app.click('[data-sec="notes"]');
  const ta = app.$("textarea[data-notes]");
  ta.focus(); ta.setSelectionRange(5, 5);
  otherTab.event(app, key, null, otherTab(app, key, e => { e.ch.notes = "A"; }));
  const now = app.$("textarea[data-notes]");
  assert.equal(app.window.document.activeElement, now, "focus left the field");
  assert.equal(now.selectionStart, 5, "the caret reset");
  app.window.eval("S.ch.notes='x'; update(false);");
});
