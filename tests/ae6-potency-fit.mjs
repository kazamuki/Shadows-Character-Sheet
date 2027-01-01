/**
 * AE6's evidence for the potency table (docs/plans/archive/magic-glow-up/AE6-improvised-builder.md §3a, §3c).
 *
 * `fit(Engine, D)` reads each Known spell that deals damage or protects, works out what a player would pick for it
 * (the damage's size, the protection's size, who it reaches, whether anything lingers), asks `Engine.improvisedSuggestion`
 * for the tier, and compares it with the spell's own tier. It returns the spells that land elsewhere.
 *
 * The classifier is a reading aid for this evidence. It reads a spell's words, and it never runs in the app: the builder
 * suggests from what the player picks. A spell that neither hurts nor protects (77 of the book's 125) has no axis to
 * read; that is what the "most like" floor is for.
 */
const ALL = { glyphs: ["Fire"] };

// The picks a player would make for a Known spell: option ids from the shipped table, `null` for a spell the axes can't read.
export function classify(D, s) {
  const eff = String(s.effect || ""), times = s.sp && s.sp.effect && s.sp.effect.times;
  const protects = /^Absorbs/.test(eff) || /^Grants .+ Cover; Durability/.test(eff);
  const hurts = !protects && typeof times === "number" && /Damage/.test(eff);
  if (!protects && !hurts) return null;
  const picks = {};
  if (hurts) picks.damage = times >= 2 ? "double" : times >= 1 ? "full" : "half";
  if (protects) picks.protection = times >= 2 || /net Hits/.test(eff) ? "absorb-more" : "absorb";
  const target = String(s.target || ""), range = String(s.range || "");
  const radius = /(\d+)\s*m radius/.exec(range);
  if (radius && Number(radius[1]) >= 10) picks.reach = "wide";
  else if (/\barea\b/.test(target) || radius) picks.reach = "area";
  else if (/\b(line|additional targets|Designated targets)\b/.test(target)) picks.reach = "several";
  const conditions = (D.conditions || []).map(c => c.name);
  if (conditions.some(c => new RegExp(`\\b${c}\\b`).test(eff)) || /shaken off/.test(String(s.duration || ""))) picks.lingers = "condition";
  return picks;
}

export function fit(Engine, D) {
  const ch = Engine.newCharacter(), off = [];
  let inScope = 0, onTier = 0;
  for (const s of D.spells) {
    const picks = classify(D, s);
    if (!picks) continue;
    inScope++;
    const r = Engine.improvisedSuggestion(ch, { ...ALL, ...picks });
    if (r.ok && r.tier.id === s.tier) onTier++;
    else off.push({ id: s.id, book: s.tier, table: r.ok ? r.tier.id : null });
  }
  return { inScope, onTier, off };
}

// The list the table was approved with (AE6 §3a): the twelve the table puts a tier from the book's, and where.
export const APPROVED_OFF = [
  ["inferno-burst", "standard", "advanced"], ["force-burst", "standard", "advanced"], ["frost-trap", "standard", "advanced"],
  ["stone-skin", "standard", "cantrip"], ["elemental-battery", "standard", "cantrip"], ["spark-trap", "standard", "cantrip"],
  ["ice-spike", "advanced", "standard"], ["boulder-slam", "advanced", "standard"], ["aegis", "advanced", "standard"],
  ["ice-barrage", "superior", "advanced"], ["spikefield", "superior", "advanced"], ["telekinetic-barrage", "superior", "standard"],
];

if (process.argv[1] && process.argv[1].endsWith("ae6-potency-fit.mjs")) {
  const { loadEngine } = await import("./harness.mjs");
  const { Engine, D } = loadEngine();
  const r = fit(Engine, D);
  console.log(`${r.onTier} of ${r.inScope} land on their own tier`);
  for (const o of r.off) console.log(`  ${o.id}: book ${o.book}, table ${o.table}`);
}
