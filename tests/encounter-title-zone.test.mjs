/**
 * Q7 (PT12; Decision 336): an encounter's default name is the local day it was made, not the UTC one.
 * Its own file because the zone is the trap: CI runs in UTC, where the UTC slice and the local day agree. `TZ` is set before
 * the engine reads any date (honoured on Linux and macOS; Windows' node ignores it), and every assertion also holds against
 * `Engine.localDay`, so it passes wherever it runs and fails on the UTC slice wherever the zone took.
 */
process.env.TZ = "America/New_York";
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadEngine } from "./harness.mjs";

const { Engine } = loadEngine();
const CREATED = "2026-12-08T01:30:00.000Z";   // 20:30 on the 7th in New York

test("Q7: an encounter's default name is the local day", () => {
  const local = Engine.localDay(new Date(CREATED));
  assert.equal(Engine.encounterTitle({ name: "", created: CREATED }), `Encounter ${local}`);
  if (new Date(CREATED).getTimezoneOffset() > 0) assert.equal(Engine.encounterTitle({ created: CREATED }), "Encounter 2026-12-07", "a US evening is still the 7th");
  assert.equal(Engine.encounterTitle({ name: "  Clinic  ", created: CREATED }), "Clinic", "a named one keeps its name");
  for (const bad of ["", "soon", null, undefined, 5]) assert.equal(Engine.encounterTitle({ created: bad }), "Encounter", `a garbage created (${String(bad)}) reads plain`);
  assert.equal(Engine.encounterTitle(null), "Encounter");
});

test("Q7: every reader of the title agrees with it", () => {
  const t = Engine.newTable("Z"), e = Engine.addEncounter(t, { name: "" });
  t.encounters[0].created = CREATED;
  const title = Engine.encounterTitle(t.encounters[0]);
  assert.equal(Engine.encounterView(t, e.id).title, title);
  assert.equal(Engine.tableSearch(t, "encounter")[0].title, title);
});
