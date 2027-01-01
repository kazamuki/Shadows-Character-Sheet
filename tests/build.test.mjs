/**
 * Build & architecture guards.
 *
 * These protect the two constraints that are easy to break by accident and
 * expensive to discover at the table:
 *   1. The app must run from `file://` with no server and no build step.
 *   2. `index.html` must stay a shell — content lives in src/.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { buildHtml, buildBlankSheetHtml, ROOT } from "../tools/build.mjs";
import { localDay } from "../tools/release.mjs";

const BROWSER_JS = [
  "src/ui/theme-init.js",
  "src/engine/engine.js",
  "src/engine/skims.js",
  "src/ui/shared.js",
  "src/ui/wizard.js",
  "src/ui/sheet.js",
  "src/ui/gm.js",
  "src/ui/skims-words.js",
  "src/ui/skims-art.js",
  "src/ui/skims-motion.js",
  "src/ui/skims.js",
  "src/ui/app.js",
  "src/data/shadows-data.js",
  "src/data/shadows-changelog.js",
  "src/data/shadows-icons.js",
];

test("browser sources are classic scripts, not ES modules", () => {
  // ES modules are blocked by CORS on file:// — `import`/`export` here would
  // break the double-click-to-open workflow the whole architecture rests on.
  for (const f of BROWSER_JS) {
    const src = readFileSync(join(ROOT, f), "utf8");
    assert.doesNotMatch(src, /^\s*import\s.+from\s/m, `${f} uses ES import`);
    assert.doesNotMatch(src, /^\s*export\s/m, `${f} uses ES export`);
  }
});

test("index.html is a shell, not the app", () => {
  const shell = readFileSync(join(ROOT, "index.html"), "utf8");
  assert.doesNotMatch(shell, /<style>/i, "styles belong in src/styles/");
  assert.doesNotMatch(shell, /<script(?![^>]*\bsrc=)/i, "scripts belong in src/");
  assert.ok(shell.length < 4000, "index.html grew past shell size");
});

test("every local asset is inlined by the build", () => {
  const html = buildHtml();
  // Strip inlined bodies first — source comments legitimately mention <script src>.
  const markup = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "<script></script>")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "<style></style>");
  assert.doesNotMatch(markup, /<(script|link)[^>]*(src|href)=["'](?!https?:)/i);
  assert.match(html, /window\.SHADOWS_DATA/);
  assert.match(html, /window\.SHADOWS_ICONS/);
  assert.match(html, /\/\*ENGINE-START\*\//);
  assert.match(html, /\/\*UI-START\*\//);
});

test("neither built file loads anything over the network (C7)", () => {
  // The brand fonts came from Google Fonts until 0.26.1, so a folder opened
  // offline fell back to system fonts, and every open told Google about it.
  // They're embedded now (tools/fonts.mjs). This scans the whole output,
  // script bodies too, since the renderers build markup in template strings.
  const loads = [
    [/<link\b[^>]*href=["']?(https?:)?\/\//i, "a <link> to a URL (a stylesheet, or even a preconnect)"],
    [/\bsrc=["']?(https?:)?\/\//i, "a src= pointing at a URL"],
    [/url\(\s*["']?(https?:)?\/\//i, "a CSS url() pointing at a URL"],
    [/@import\b/i, "a CSS @import"],
  ];
  for (const [name, html] of [["the app", buildHtml()], ["the blank sheet", buildBlankSheetHtml()]]) {
    for (const [re, what] of loads) {
      const m = re.exec(html);
      assert.ok(!m, m && `${name} has ${what}: …${html.slice(m.index, m.index + 100)}…`);
    }
    assert.ok(html.includes('@font-face{font-family:"Chakra Petch"'), `${name} lost its embedded fonts`);
  }
});

test("big numbers are set in the numeric face, never the display face (Decision 137)", () => {
  // Cerulean Nights, first in --display, is a header face: its 8 reads as a
  // 0, so a stat of 8 looked empty and SAN 68 read as 60. The stat values and
  // the vitals' readouts use --numeric (Oxanium) with fixed-width digits, and
  // so does each release's version in What's new.
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /--numeric\s*:\s*'Oxanium'/, "the --numeric token is gone or no longer leads with Oxanium");
  for (const sel of [".statcell .sv", ".cond .big", ".wn-ver"]) {
    const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m => m[1].trim() === sel);
    assert.ok(rule, `no ${sel} rule — did the markup's class change?`);
    assert.match(rule[2], /font-family\s*:\s*var\(--numeric\)/, `${sel} isn't set in --numeric`);
  }
  const onDisplay = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(m => /\.(sv|big|vv|num)\b/.test(m[1]) && /var\(--display\)/.test(m[2])).map(m => m[1].trim());
  assert.deepEqual(onDisplay, [], "a number is set in the header face");
});

test("inlining keeps a stylesheet's media gate (the blank demo site, v0.13.0–v0.14.0)", () => {
  // print.css hides #app for printing and relies on media="print" to keep
  // that off the screen. The build used to inline every stylesheet as a bare
  // <style>, so the built page hid itself: a blank blue page on the demo site
  // and in the dist/ file players get. jsdom ignores `media` and has no
  // layout, so no smoke test could see it. This checks the markup instead.
  const shell = readFileSync(join(ROOT, "index.html"), "utf8");
  const html = buildHtml();
  const gated = [...shell.matchAll(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi)]
    .map(m => ({ href: (/href=["']([^"']+)["']/.exec(m[0]) || [])[1], media: (/media=["']([^"']+)["']/.exec(m[0]) || [])[1] }))
    .filter(l => l.media && !/^https?:/.test(l.href));
  assert.ok(gated.some(l => l.href === "src/styles/print.css"), "index.html no longer gates print.css — did the shell change?");
  for (const l of gated) {
    const esc = l.href.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    assert.match(html, new RegExp(`<style media="${l.media}">\\s*/\\* ${esc} \\*/`),
      `${l.href} was inlined without media="${l.media}"`);
  }
  // And the rule that blanked the page must never reach the screen ungated.
  for (const [, attrs, body] of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi))
    if (/#app\b[^{]*\{[^}]*display\s*:\s*none/.test(body))
      assert.match(attrs, /media=["']print["']/, "a stylesheet hiding #app is not gated to print");
});

test("script order in the shell is theme-init → data → icons → engine → ui (gm.js and the skims' four between sheet.js and app.js)", () => {
  // theme-init.js runs first and alone, in <head> before the shadows.css
  // <link> — it has to beat first paint (Decision 90), which is a different
  // concern from the data → icons → engine → ui pipeline that follows it in
  // <body>. Everything after it must keep that original order.
  const shell = readFileSync(join(ROOT, "index.html"), "utf8");
  const order = [...shell.matchAll(/<script[^>]*src=["']([^"']+)["']/g)].map(m => m[1]);
  assert.deepEqual(order, [
    "src/ui/theme-init.js",
    "src/data/shadows-data.js",
    "src/data/shadows-changelog.js",   // generated from CHANGELOG.md (Decision 123)
    "src/data/shadows-icons.js",
    "src/engine/engine.js",
    "src/engine/skims.js",
    "src/ui/shared.js",
    "src/ui/wizard.js",
    "src/ui/sheet.js",
    "src/ui/gm.js",
    "src/ui/skims-words.js",
    "src/ui/skims-art.js",
    "src/ui/skims-motion.js",
    "src/ui/skims.js",
    "src/ui/app.js",
  ]);
});

test("no stray build artifacts committed under src/", () => {
  const stray = readdirSync(join(ROOT, "src")).filter(f => f.endsWith(".html"));
  assert.deepEqual(stray, []);
});

// The rest of this file imports buildHtml() directly, so it kept passing while
// the CLI itself was dead: the run-as-CLI guard compared import.meta.url against
// `file://${process.argv[1]}`, which never matched, so `npm run build` and
// `npm run check` exited 0 having done nothing. Nothing was written to dist/,
// nothing was checked, and the release workflow's upload step would have failed
// on a missing file. These two spawn the CLI the way npm does.
test("`node tools/build.mjs --check` actually runs and reports", () => {
  const r = spawnSync(process.execPath, ["tools/build.mjs", "--check"],
    { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /build ok/,
    "CLI produced no output — the run-as-CLI guard did not fire");
});

test("`node tools/build.mjs` writes the shippable single file", () => {
  const out = join(ROOT, "dist", "shadows-character-sheet.html");
  rmSync(out, { force: true });
  const r = spawnSync(process.execPath, ["tools/build.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(out), "dist/shadows-character-sheet.html was not written");
  // buildHtml() already throws on an unresolved local asset, so this only has to
  // confirm the payload landed on disk. Don't grep the output for `<script src>`
  // to prove self-containment — shadows-icons.js documents its own loading in a
  // comment, and inlining that comment looks exactly like a surviving reference.
  const html = readFileSync(out, "utf8");
  assert.ok(html.includes("window.SHADOWS_DATA"), "game data was not inlined");
  assert.ok(html.includes("/*ENGINE-START*/"), "engine was not inlined");
  assert.ok(html.length > 100_000, `built file suspiciously small (${html.length} bytes)`);
});

// The blank sheet is a second, standalone artifact for a direct download link
// (e.g. from shadowsrpg.com) — no wizard, no app chrome, just the fillable
// template. It's generated by booting the real app in jsdom and calling
// Sheet.renderPrintView(null) there, so it can't drift from what the live
// app actually renders for a character-less sheet.
test("buildBlankSheetHtml() renders a standalone, character-free template", () => {
  const html = buildBlankSheetHtml();
  assert.ok(html.includes("<title>Shadows"), "missing a title");
  assert.ok(html.includes('id="printSheet"'), "print container missing");
  // print.css is inlined WITHOUT its media="print" gate, so the page looks
  // right immediately rather than only once printed. (print.css's own header
  // comment mentions media="print" in prose, so check the tag, not the text.)
  assert.doesNotMatch(html, /<style[^>]*media=["']print["']/i,
    "print.css should be unconditional here, not print-only");
  assert.ok(html.includes("Health Levels") || html.includes("HEALTH LEVELS"),
    "expected section headers from renderPrintView are missing");
  // No app chrome, no engine, no game-data blob — this is a rendered fragment,
  // not the interactive app.
  assert.ok(!html.includes("window.SHADOWS_DATA"), "the blank sheet should not carry the whole game-data script");
  assert.ok(!html.includes("/*ENGINE-START*/"), "the blank sheet should not carry the engine");
});

test("`node tools/build.mjs` also writes the standalone blank sheet", () => {
  const out = join(ROOT, "dist", "shadows-blank-sheet.html");
  rmSync(out, { force: true });
  const r = spawnSync(process.execPath, ["tools/build.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(out), "dist/shadows-blank-sheet.html was not written");
  const html = readFileSync(out, "utf8");
  assert.ok(html.includes('id="printSheet"'), "print container missing from the written file");
});

test("every rule that paints a token background leaves readable text on it, in both themes (W7)", () => {
  // W7: `.btn.primary` set a violet background and no color, so its text
  // inherited --text, which the light theme turns near-black (2.2:1). A token
  // change can do that again to any filled control, so check them all: each
  // rule with `background: var(--token)` against the color it declares, or
  // its un-hovered base rule's, or --text it inherits. WCAG AA, 4.5:1.
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  const decl = (body, prop) => {
    const m = [...body.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)].find(d => d[1] === prop);
    return m && m[2].trim();
  };
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel)
    .flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = Object.assign({}, dark, tokens(':root[data-theme="light"]'));
  assert.ok(dark.text && light.text && dark.text !== light.text, "couldn't read both themes' tokens — did the :root blocks move?");
  const resolve = (v, t, d = 0) => { const m = /^var\(--([\w-]+)\)$/.exec(v || ""); return m && d < 5 ? resolve(t[m[1]], t, d + 1) : v; };
  const lum = hex => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const base = s => s.replace(/:(hover|focus|active|focus-visible)\b/g, "").replace(/:not\([^)]*\)/g, "");
  // Filled shapes that never hold text (checked in the renderers, 2026-09-23).
  const textless = new Set([".admin-banner .dot", ".cond-counter .pip.on", ".chb-pip.on", ".chb-ceil", ".chbar .chb-fill", ".enc-chip-bar", ".enc-mark", ".enc-chip-cond", ".enc-mini.down", ".ledger-mark", ".clock-pips i.on", ".modal-skims .sk-meter i.on"]);
  const hex = /^#[0-9a-f]{6}$/i, bad = [];
  let checked = 0;
  for (const r of rules) {
    const bg = decl(r.body, "background") || decl(r.body, "background-color");
    if (!/^var\(--[\w-]+\)$/.test(bg || "") || textless.has(r.sel) || /::(after|before)| i$/.test(r.sel)) continue;
    let fg = decl(r.body, "color");
    if (!fg) { const b = rules.find(x => x.sel === base(r.sel) && decl(x.body, "color")); fg = b ? decl(b.body, "color") : "var(--text)"; }
    for (const [name, t] of [["dark", dark], ["light", light]]) {
      const B = resolve(bg, t), F = resolve(fg, t);
      if (!hex.test(B || "") || !hex.test(F || "")) continue;
      checked++;
      const c = ratio(B, F);
      if (c < 4.5) bad.push(`${name}: ${r.sel} — ${F} on ${B} is ${c.toFixed(2)}:1`);
    }
  }
  assert.ok(checked > 20, `only ${checked} rule/theme pairs checked — did the parser break?`);
  assert.deepEqual(bad, []);
});

test("WN1: the four chip colors read at 4.5:1 on the window's ground in both themes, and no two match", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel)
    .flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), lightOwn = tokens(':root[data-theme="light"]'), light = Object.assign({}, dark, lightOwn);
  const resolve = (v, t, d = 0) => { const m = /^var\(--([\w-]+)\)$/.exec(v || ""); return m && d < 5 ? resolve(t[m[1]], t, d + 1) : v; };
  const lum = hex => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const kinds = ["new", "improved", "look", "fixed"];
  for (const k of kinds) {
    assert.ok(lightOwn[`cl-${k}`], `the light theme has no --cl-${k} of its own`);
    assert.match(css, new RegExp(`\\.wn-t-${k}\\{color:var\\(--cl-${k}\\)\\}`), `nothing colours .wn-t-${k} with its token`);
  }
  for (const [name, t] of [["dark", dark], ["light", light]]) {
    const colors = kinds.map(k => resolve(t[`cl-${k}`], t));
    for (const [i, c] of colors.entries()) {
      assert.match(c || "", /^#[0-9a-f]{6}$/i, `${name}: --cl-${kinds[i]} isn't a colour`);
      const r = ratio(c, resolve(t.panel, t));
      assert.ok(r >= 4.5, `${name}: --cl-${kinds[i]} on --panel is ${r.toFixed(2)}:1`);
    }
    assert.equal(new Set(colors.map(c => c.toLowerCase())).size, kinds.length, `${name}: two chips share a colour (${colors.join(" ")})`);
  }
});

// W43: the W7 check above only sees text on a fill. A word coloured with a
// token sits on the page's own grounds instead, and Aether Pulse, lit and
// Neon Veil failed there (2.9–3.8:1) as section labels and as error text.
// Words take --violet-text and --magenta-text; the brand neons stay on lines,
// fills and icons. So: every `color: var(--token)` reads on --ground, --panel
// and --panel-2, in both themes.
test("every token used for words reads on every ground, in both themes (W43)", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel)
    .flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = Object.assign({}, dark, tokens(':root[data-theme="light"]'));
  const resolve = (v, t, d = 0) => { const m = /^var\(--([\w-]+)\)$/.exec(v || ""); return m && d < 5 ? resolve(t[m[1]], t, d + 1) : v; };
  const lum = hex => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // Not words on a ground: icons (3:1 non-text, and they sit beside a label),
  // text on a fill (the W7 test's job), and the ledger's step numerals and
  // ▸ glyphs, which repeat what the label beside them says.
  const exempt = sel => /\.(ico|tico|vico)\b|::(before|after)/.test(sel) || sel === ".step-row .n";
  const onFill = new Set(["ink", "on-accent"]);
  const bad = new Set();
  let checked = 0;
  for (const r of rules) {
    const m = /(?:^|;)\s*color\s*:\s*var\(--([\w-]+)\)/.exec(r.body);
    if (!m || exempt(r.sel) || onFill.has(m[1]) || /(?:^|;)\s*background(?:-color)?\s*:\s*var\(/.test(r.body)) continue;
    for (const [name, t] of [["dark", dark], ["light", light]]) {
      const F = resolve(`var(--${m[1]})`, t);
      if (!/^#[0-9a-f]{6}$/i.test(F || "")) continue;
      for (const g of ["ground", "panel", "panel-2"]) {
        checked++;
        const c = ratio(F, resolve(t[g], t));
        if (c < 4.5) bad.add(`${name}: --${m[1]} on --${g} is ${c.toFixed(2)}:1 (${r.sel})`);
      }
    }
  }
  assert.ok(checked > 200, `only ${checked} pairs checked — did the parser break?`);
  assert.deepEqual([...bad], []);
});

// W141: a toggle's frame and its pressed fill are shapes, not words: 3:1 (WCAG 1.4.11), on every ground it sits on, in both
// themes. --frame is the brand's Deep Circuit and reads 1.5:1 on the dark grounds, so the toggle has tokens of its own, and
// the component must use them (the first assertions), or the pins below prove nothing about it.
test("W141: .form-toggle's ring and pressed state are 3:1 in the dark theme", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  const decl = (sel, prop) => { const r = rules.find(x => x.sel === sel); const m = r && [...r.body.matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;]+)/g)].find(d => d[1] === prop); return m && m[2].trim(); };
  assert.match(decl(".form-toggle", "border") || "", /var\(--toggle-ring\)/, ".form-toggle's frame doesn't use --toggle-ring");
  assert.equal(decl(".form-toggle button.on", "background"), "var(--toggle-on)", "a pressed toggle doesn't use --toggle-on");
  assert.equal(decl(".form-toggle button", "background"), "var(--panel-2)", "the resting fill moved: the pressed pin below measures against it");
  const tokens = sel => Object.fromEntries(rules.filter(r => r.sel === sel)
    .flatMap(r => [...r.body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()])));
  const dark = tokens(":root"), light = Object.assign({}, dark, tokens(':root[data-theme="light"]'));
  const resolve = (v, t, d = 0) => { const m = /^var\(--([\w-]+)\)$/.exec(v || ""); return m && d < 5 ? resolve(t[m[1]], t, d + 1) : v; };
  const lum = hex => [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const bad = [];
  for (const [name, t] of [["dark", dark], ["light", light]]) {
    const ring = resolve("var(--toggle-ring)", t), on = resolve("var(--toggle-on)", t), rest = resolve("var(--panel-2)", t), white = resolve("var(--on-accent)", t);
    assert.ok(/^#[0-9a-f]{6}$/i.test(ring) && /^#[0-9a-f]{6}$/i.test(on), `${name}: the toggle's tokens didn't resolve to colours`);
    for (const g of ["ground", "panel", "panel-2"]) {
      const c = ratio(ring, resolve(`var(--${g})`, t));
      if (c < 3) bad.push(`${name}: the ring on --${g} is ${c.toFixed(2)}:1`);
    }
    const c = ratio(on, rest);
    if (c < 3) bad.push(`${name}: pressed against resting is ${c.toFixed(2)}:1`);
    const w = ratio(on, white);
    if (w < 4.5) bad.push(`${name}: the words on a pressed toggle are ${w.toFixed(2)}:1`);
  }
  assert.deepEqual(bad, []);
});

// W145 (S23, GQ60): GM mode's eight tabs each have a Lucide icon of their own. They borrowed the sheet's (Sessions' and Notes'
// among them), so a GM saw the same glyph for two different places. Every one is a `gmtab_*` key, none is shared, each exists
// in the icon set, and the sheet's own tabs are the ones they were.
test("W145: each GM tab has an icon of its own, and none is a sheet tab's", () => {
  const gm = readFileSync(join(ROOT, "src/ui/gm.js"), "utf8");
  const sections = /const TABLE_SECTIONS = (\[[^\n]*\]);/.exec(gm);
  assert.ok(sections, "couldn't read TABLE_SECTIONS");
  const keys = [...sections[1].matchAll(/ui:"([\w-]+)"/g)].map(m => m[1]);
  assert.equal(keys.length, 8, "eight GM tabs");
  assert.equal(new Set(keys).size, 8, "no two GM tabs share an icon");
  assert.deepEqual(keys.filter(k => !/^gmtab_/.test(k)), [], "a GM tab borrows an icon that isn't a gmtab_ one");
  const icons = readFileSync(join(ROOT, "src/data/shadows-icons.js"), "utf8");
  const ui = icons.slice(icons.indexOf("  ui: {"));
  for (const k of keys) assert.match(ui, new RegExp(`\\n    ${k}: \`<svg [^\`]*viewBox="0 0 24 24"[^\`]*stroke="currentColor"[^\`]*</svg>\``), `${k} isn't a Lucide-framed icon in the ui set`);
  const sheet = readFileSync(join(ROOT, "src/ui/sheet.js"), "utf8") + readFileSync(join(ROOT, "src/ui/shared.js"), "utf8");
  for (const k of ["tab_main", "tab_skills", "tab_traits", "tab_archetype", "tab_trackers", "tab_progression", "tab_sessions", "tab_loadout", "tab_notes"])
    assert.match(ui, new RegExp(`\\n    ${k}: `), `the sheet's ${k} is gone`);
  assert.equal(keys.filter(k => sheet.includes(`"${k}"`)).length, 0, "the sheet reads a gmtab_ key");
});

// W43: the Admin banner's dot pulsed forever, and the vitals drawer slid,
// with the player's "reduce motion" setting on. Every animation, and every
// transition that moves or resizes something, is switched off for them.
test("every animation and every moving transition stops under prefers-reduced-motion (W43)", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  // Lift each reduced-motion block out, by brace counting, before reading the rest.
  let rest = css, calm = "";
  for (let i; (i = rest.search(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/)) >= 0;) {
    let j = rest.indexOf("{", i) + 1, depth = 1;
    for (; depth; j++) depth += rest[j] === "{" ? 1 : rest[j] === "}" ? -1 : 0;
    calm += rest.slice(rest.indexOf("{", i) + 1, j - 1); rest = rest.slice(0, i) + rest.slice(j);
  }
  rest = rest.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const parse = src => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(m => m[1].split(",").map(sel => ({ sel: sel.trim().replace(/\s+/g, " ").replace(/^@media[^{]*\{\s*/, ""), body: m[2] })));
  const off = new Set(parse(calm).filter(r => /(?:^|;)\s*(animation|transition)\s*:\s*none/.test(r.body)).map(r => r.sel));
  const moving = parse(rest).filter(r =>
    /(?:^|;)\s*animation\s*:\s*(?!none)/.test(r.body) ||
    /(?:^|;)\s*transition\s*:[^;]*\b(transform|width|height|left|top|right|bottom|opacity)\b/.test(r.body));
  assert.ok(moving.length >= 8, `only ${moving.length} moving rules found — did the parser break?`);
  assert.deepEqual(moving.map(r => r.sel).filter(s => !off.has(s)), []);
});

// W43: labels had drifted down to 9.3px (.58rem) and a phone at arm's length
// at the table can't read that. DESIGN.md's label is .7rem; nothing on
// screen goes under 11px. print.css is paper at its own scale and isn't held
// to this.
test("no screen text is set under 11px (W43)", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const ui = BROWSER_JS.filter(f => f.startsWith("src/ui/")).map(f => readFileSync(join(ROOT, f), "utf8")).join("\n");
  const sizes = [...(css + "\n" + ui).matchAll(/font-size\s*:\s*([\d.]+)(rem|px)\b/g)];
  assert.ok(sizes.length > 100, `only ${sizes.length} font sizes found — did the parser break?`);
  const small = sizes.filter(m => (m[2] === "rem" ? +m[1] * 16 : +m[1]) < 11).map(m => m[0]);
  assert.deepEqual(small, []);
});

test("no screen blocks the page with alert() or confirm() (C5)", () => {
  // Refusals go to notice(), confirmations to askFirst() (shared.js).
  for (const f of BROWSER_JS.filter(f => f.startsWith("src/ui/"))) {
    const src = readFileSync(join(ROOT, f), "utf8").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\b(alert|confirm|prompt)\s*\(/, `${f} calls a blocking dialog`);
  }
});

test("a feature ships switched off until its launch line is in: FEATURES.gm, crank, encounter and skims (Decisions 173, 214, 375)", () => {
  const src = readFileSync(join(ROOT, "src/ui/shared.js"), "utf8");
  const m = /const FEATURES = \{([^}]*)\}/.exec(src);
  assert.ok(m, "shared.js lost its FEATURES object");
  const log = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
  // Anywhere in the file: release:prep renames [Unreleased], so after the launch release the line sits under a version heading.
  const launches = { gm: "Run a table.", crank: "CRANK is back.", encounter: "Start an encounter.", skims: "A second list." };
  for (const [name, line] of Object.entries(launches)) {
    assert.match(m[1], new RegExp("\\b" + name + ":\\s*(true|false)\\b"), `FEATURES lost its ${name} switch: dropping it would turn the feature back on for everyone`);
    const on = new RegExp("\\b" + name + ":\\s*true\\b").test(m[1]);
    const launched = new RegExp("^- \\*\\*" + line.replace(/\./g, "\\.") + "\\*\\*", "m").test(log);
    assert.ok(!on || launched, `FEATURES.${name} is true, but CHANGELOG.md has no \`- **${line}**\` line: its launch needs it`);
  }
});

test("the blank sheet has CRANK's field now CRANK is back (Decision 239)", () => {
  assert.match(buildBlankSheetHtml(), /CRANK/);
});

test("release:prep dates a release by the local calendar day, not the UTC one (W67, Decision 213)", () => {
  // v0.43.0 was cut at 8:57 pm Pacific on 2026-10-14 and the UTC default dated it the 15th.
  const tz = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  try {
    const evening = new Date("2026-10-15T03:57:00Z");
    assert.equal(evening.getHours(), 20, "the TZ override didn't take, so this test proves nothing");
    assert.equal(localDay(evening), "2026-10-14");
  } finally {
    if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz;
  }
  // And prep's default is that day; --date still overrides it.
  const src = readFileSync(join(ROOT, "tools/release.mjs"), "utf8");
  assert.match(src, /export function prep\(date = localDay\(\)\)/, "prep() no longer defaults to localDay()");
});

// W60 / P16: a size no rule uses elsewhere (.76rem) and a font-size written into the markup
// are how the type scale drifts. Sizes live in the stylesheet, on the sizes it already uses.
test("P16 4: no inline font size in the UI, and no .76rem in the stylesheets", () => {
  const ui = BROWSER_JS.filter(f => f.startsWith("src/ui/")).map(f => [f, readFileSync(join(ROOT, f), "utf8")]);
  const inline = ui.filter(([, src]) => /style="[^"]*font-size/.test(src)).map(([f]) => f);
  assert.deepEqual(inline, [], "a renderer writes font-size into a style attribute");
  const css = readdirSync(join(ROOT, "src/styles")).filter(f => f.endsWith(".css") && f !== "fonts.css");
  const odd = css.filter(f => /\.76rem/.test(readFileSync(join(ROOT, "src/styles", f), "utf8")));
  assert.deepEqual(odd, [], ".76rem is back");
});

// U4 (finding 33): GM mode's markup carries no style attribute but a segment's computed transform, which no class can hold.
test("U4: gm.js has no inline style but a computed transform", () => {
  const src = readFileSync(join(ROOT, "src/ui/gm.js"), "utf8");
  const styles = src.match(/style="[^"]*"/g) || [];
  const stray = styles.filter(x => !/^style="transform:scaleX\(\$\{[^}]+\}\)/.test(x));
  assert.deepEqual(stray, [], "gm.js writes a style attribute that isn't a computed transform");
});

// ── E4: colour that keeps its one meaning (DESIGN.md's One Meaning Rule) ──
// Each rule is read the way the W43 test reads them: comments stripped, split on braces,
// the selector matched exactly. Whole rules, never a substring, so a fold can't drop a neighbour.
{
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
  const decl = (sel, prop) => {
    const hits = rules.filter(r => r.sel.split(",").map(s => s.trim()).includes(sel));
    const vals = hits.map(r => (new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(r.body) || [])[1]).filter(Boolean).map(v => v.trim());
    return vals.length ? vals[vals.length - 1] : null;
  };
  const naming = re => rules.filter(r => re.test(r.sel));

  test("E4 1: a form's boost is violet, never gold", () => {
    assert.equal(decl(".statcell.shifted", "border-color"), "var(--violet-hi)");
    assert.equal(decl(".statcell .sform", "color"), "var(--violet-text)");
    const gold = naming(/\.shifted|\.sform/).filter(r => /--gold/.test(r.body)).map(r => r.sel);
    assert.deepEqual(gold, [], "a rule for a form's boost still names --gold");
  });
  test("E4 3: a damaged piece wears the danger line, its RES reads off, and .hitarmor is untouched", () => {
    assert.equal(decl(".lo-armor.worn.down", "border-color"), "var(--magenta)");
    assert.equal(decl(".lo-armor.worn.down.scrap", "border-style"), "dashed");
    assert.equal(decl(".hitarmor .res-off", "color"), "var(--dim)");
    assert.equal(decl(".hitarmor .res-off", "text-decoration"), "line-through");
    assert.equal(decl(".hitarmor", "color"), "var(--cyan)", ".hitarmor's own colour moved");
    const loud = naming(/\.hitarmor/).filter(r => !/\.res-off|\.down/.test(r.sel) && r.sel !== ".hitarmor" && /color/.test(r.body)).map(r => r.sel);
    assert.deepEqual(loud, [], "a .hitarmor rule that isn't .down or .res-off sets a colour");
  });
  test("E4 5: a computed effect tag is a value, not health", () => {
    assert.equal(decl(".effects .etag.computed", "color"), "var(--cyan)");
    const rule = rules.find(r => r.sel === ".effects .etag.computed");
    assert.ok(rule && /border\s*:[^;]*--cyan/.test(rule.body), "its line isn't cyan");
    assert.doesNotMatch(rule.body, /--green/);
  });
  test("E4 6: the theme toggle lights violet on hover", () => {
    assert.equal(decl(".theme-toggle:hover", "border-color"), "var(--violet-hi)");
    assert.equal(decl(".theme-toggle:hover", "color"), "var(--violet-text)");
    assert.doesNotMatch(rules.find(r => r.sel === ".theme-toggle:hover").body, /--gold/);
  });
}

// ── E6: the phone. Whole rules, read the way E4's are; media and container blocks by their prelude. ──
{
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  // The rules inside one @media / @container block, found by its prelude.
  const inBlock = prelude => {
    const out = [];
    const re = /(@(?:media|container)[^{]*)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g;
    for (const m of css.matchAll(re)) {
      if (m[1].trim().replace(/\s+/g, " ") !== prelude) continue;
      for (const r of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push({ sel: r[1].trim().replace(/\s+/g, " "), body: r[2] });
    }
    return out;
  };
  const val = (rs, sel, prop) => {
    const hits = rs.filter(r => r.sel.split(",").map(s => s.trim()).includes(sel));
    const vs = hits.map(r => (new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(r.body) || [])[1]).filter(Boolean).map(v => v.trim());
    return vs.length ? vs[vs.length - 1] : null;
  };
  // Rules outside every @media / @container / @supports block: the one-level blocks are cut out before the rest is read.
  const topCss = css.replace(/@[a-z-]+[^{}]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  const top = [...topCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));

  test("E6 1: an attack's dice can't break", () => {
    assert.equal(val(top, ".atk", "white-space"), "nowrap");
    assert.notEqual(val(top, "table.ref td.num", "white-space"), "nowrap", "nowrap is on every td.num");
  });
  test("E6 4: the alone card is one line on a phone, and still takes the row", () => {
    const rs = inBlock("@container (max-width:415px)");
    assert.equal(val(rs, ".cond-grid > .cond.alone", "grid-column"), "1/-1");
    assert.equal(val(rs, ".cond-grid > .cond.alone", "display"), "flex");
    const wide = top.filter(r => /\.cond\.alone/.test(r.sel));
    assert.deepEqual(wide, [], "a .cond.alone rule sits outside the container query");
  });
  // E6 8 (the sheet's tables wrap, GM's keep max-content) is replaced by E7 8: one base rule now, 100% for both.
  test("E6 6: the spend row's phone grid is scoped", () => {
    const rs = inBlock("@media (max-width:639px)");
    assert.equal(val(rs, ".raise-row.spend", "grid-template-columns"), "1fr 1fr");
    assert.equal(val(rs, ".raise-row.spend", "display"), "grid");
    assert.equal(val(top, ".raise-row", "display"), "flex", "plain .raise-row lost its flex rule");
    assert.equal(val(rs, ".raise-row", "grid-template-columns"), null, "the phone grid is on plain .raise-row");
    assert.equal(val(rs, ".raise-row.spend > .btn:last-child:nth-child(odd)", "grid-column"), "1/-1", "an odd last spend button doesn't take the row");
  });
}

// ── E7: polish, then measure. The same reading as E6's. ──
{
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const inBlock = prelude => {
    const out = [];
    for (const m of css.matchAll(/(@(?:media|container)[^{]*)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
      if (m[1].trim().replace(/\s+/g, " ") !== prelude) continue;
      for (const r of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push({ sel: r[1].trim().replace(/\s+/g, " "), body: r[2] });
    }
    return out;
  };
  const val = (rs, sel, prop) => {
    const hits = rs.filter(r => r.sel.split(",").map(s => s.trim()).includes(sel));
    const vs = hits.map(r => (new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(r.body) || [])[1]).filter(Boolean).map(v => v.trim());
    return vs.length ? vs[vs.length - 1] : null;
  };
  const topCss = css.replace(/@[a-z-]+[^{}]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  const top = [...topCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, " "), body: m[2] }));

  test("E7 1: Main's weapons table has phone padding, and Loadout's doesn't", () => {
    const rs = inBlock("@media (max-width:639px)");
    assert.equal(val(rs, "table.ref.wpn td", "padding-left"), "6px", "Main's weapons table cells have no phone padding");
    assert.equal(val(rs, "table.ref.wpn td", "padding-right"), "6px");
    assert.equal(val(rs, "table.ref.wpn th", "padding-left"), "6px");
    assert.equal(val(rs, "table.ref.wpn th", "padding-right"), "6px");
    const wide = rs.filter(r => r.sel.split(",").some(s => /\.lo-weapons/.test(s) || /^table\.ref (td|th)$/.test(s.trim())) && /padding/.test(r.body)).map(r => r.sel);
    assert.deepEqual(wide, [], "a phone padding rule reaches Loadout's table or every table.ref");
    assert.equal(val(top, "table.ref.wpn td", "padding-left"), null, "the padding is outside the phone block");
  });
  test("E7 3: a tag's underline is a text-decoration, as a term's is", () => {
    assert.match(val(top, ".tag", "text-decoration") || "", /underline/);
    assert.match(val(top, ".tag", "text-decoration") || "", /dotted/);
    assert.equal(val(top, ".tag", "text-underline-offset"), ".18em");
    assert.ok(["0", "none", null].includes(val(top, ".tag", "border-bottom")), "a tag still draws a border-bottom");
    assert.equal(val(top, ".tag.plain", "text-decoration"), "none");
    assert.equal(val(top, ".term", "text-decoration"), "underline dotted");
    assert.equal(val(top, ".term", "text-underline-offset"), ".18em");
    // E3's fold: the rule's other properties stay.
    assert.equal(val(top, ".tag", "font-size"), ".74rem");
    assert.equal(val(top, ".tag", "line-height"), "1.3");
    assert.equal(val(top, ".tag", "color"), "var(--dim)");
    assert.equal(val(top, ".tag", "padding"), "0 1px");
    assert.equal(val(top, ".tag", "cursor"), "help");
    assert.equal(val(top, ".tag", "white-space"), "nowrap");
    assert.equal(val(top, ".tag:hover", "color"), "var(--cyan)");
    assert.doesNotMatch(top.find(r => r.sel.startsWith(".tag:hover")).body, /border/, "the hover rule still turns a border cyan");
  });
  test("E7 3b: a tied initiative tag draws its magenta line as the underline, not a border", () => {
    assert.equal(val(top, ".enc-tied", "text-decoration-color"), "var(--magenta)");
    assert.equal(val(top, ".enc-tied", "border-color"), null, "a border-color on a tag that has no border");
  });
  test("E7 5: a trait part's colour is the sign's", () => {
    assert.equal(val(top, ".ref td.bd .trait-part.neg", "color"), "var(--magenta-text)");
    assert.equal(val(top, ".ref td.bd .trait-part.pos", "color"), "var(--green)");
    assert.equal(val(top, ".ref td.bd .trait-part", "color"), null, "a bare .trait-part colour rule is left");
  });
  test("E7 7: the TAG number never breaks inside itself, and the row wraps instead", () => {
    assert.equal(val(top, ".intake-no", "white-space"), "nowrap");
    assert.equal(val(top, ".intake", "flex-wrap"), "wrap", "nowrap without wrap pushes the page sideways");
  });
  test("Z1 10: the Scan button's CSS (Decision 320)", () => {
    // Hidden by opacity, not display, so its space is kept and showing it moves nothing.
    assert.equal(val(top, ".intake-flip", "opacity"), "0");
    assert.notEqual(val(top, ".intake-flip", "display"), "none");
    for (const sel of [".intake:hover .intake-flip", ".intake:focus-within .intake-flip", ".intake.scan .intake-flip"]) assert.equal(val(top, sel, "opacity"), "1", sel + " doesn't show the button");
    assert.equal(val(inBlock("@media (hover:none)"), ".intake-flip", "opacity"), ".6", "a touch screen has no hover to show the button");
    assert.equal(val(top, ':root[data-theme="light"] .intake-flip', "display"), "none", "the light theme has a button");
    assert.equal(val(top, ".intake.scan .intake-bars", "color"), "#000");
    assert.equal(val(top, ".intake.scan .intake-bars", "background"), "#fff");
    assert.equal(val(top, ".intake.scan .intake-bars", "opacity"), "1");
    assert.notEqual(val(top, ':root[data-theme="light"] .intake.scan .intake-bars', "background"), "#fff", "a flip carried into the light theme leaves a white patch");
    // The patch is padding with a matching negative margin, so a flip moves nothing.
    assert.equal(val(top, ".intake-bars", "padding"), "8px");
    assert.equal(val(top, ".intake-bars", "margin"), "-8px");
    assert.equal(val(top, ".intake-bars", "max-width"), "100%", "the bars can't shrink on a narrow line");
    assert.equal(val(top, ".intake-no", "white-space"), "nowrap");
    assert.equal(val(top, ".intake", "flex-wrap"), "wrap");
  });
  test("E7 8: every reference frame's table wraps to its frame", () => {
    assert.equal(val(top, ".ref-frame table.ref", "width"), "100%");
    const maxc = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /\.ref-frame/.test(m[1]) && /max-content/.test(m[2])).map(m => m[1].trim());
    assert.deepEqual(maxc, [], "a reference frame rule still sets max-content");
    assert.equal(val(top, ".ref-body .ref-frame table.ref", "width"), null, "E6's sheet-only override is still there");
    assert.equal(val(inBlock("@media (min-width:640px)"), ".ref-frame table.ref", "width"), null, "E6's 640px override is still there");
  });
}

test("K4: nothing but the page's scroll helpers scrolls or reads the window's scroll", () => {
  // Decision 307: from 1280px the page scrolls in #app. A `window.scrollTo(0,0)` left in the UI would scroll nothing there.
  for (const f of BROWSER_JS.filter(f => f.startsWith("src/ui/"))) {
    const src = readFileSync(join(ROOT, f), "utf8").replace(/\/\*PAGE-SCROLL:BEGIN\*\/[\s\S]*?\/\*PAGE-SCROLL:END\*\//, "");
    const bad = src.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => /window\.(scrollTo|scrollBy|scroll)\(|window\.scroll[XY]\b|\bpage[XY]Offset\b|\bscrollingElement\b/.test(l.replace(/\/\/.*$/, "")));
    assert.deepEqual(bad, [], `${f}: the window's scroll is read or moved outside the page helpers (use scrollPageTop / pageScrollTo / pageScrollBy)`);
  }
});

// Decision 317 (I2): a loop is how motion gets annoying. The Admin banner's dot used to pulse forever; it holds still now, and a
// button that becomes the next thing to do rings three times, once (the ring is `animation: … 3`, never `infinite`).
test("the Admin dot holds still, and nothing in the night's end loops (Decision 317)", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /pulseDot/, "the pulseDot keyframes are back");
  const dot = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => /\.admin-banner \.dot\b/.test(m[1]));
  assert.ok(dot.length >= 1, "the dot's rule is gone");
  for (const m of dot) assert.doesNotMatch(m[2], /animation/, `.admin-banner .dot animates: ${m[2]}`);
  const loops = [...css.matchAll(/([^{}]+)\{([^{}]*animation[^{}]*infinite[^{}]*)\}/g)].map(m => m[1].trim()).filter(s => /beat-|\.night|\.mp-pip|\.ms-plate|data-lock/.test(s));
  assert.deepEqual(loops, []);
});

// Q4 (PT13): HP is words, so a hurt HP readout takes the read token, never the neon line colour (the Read Rule).
test("Q4: a hurt HP readout reads in Neon Veil's read token, and no dashed Reload is left", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(m => m[1].split(",").map(s => [s.trim().replace(/\s+/g, " "), m[2]]));
  const colorOf = sel => { const hit = rules.filter(([s]) => s === sel).map(([, b]) => /(?:^|;)\s*color\s*:\s*([^;]+)/.exec(b)).filter(Boolean).pop(); return hit ? hit[1].trim() : null; };
  for (const sel of [".vpill.hp.hurt .vv", ".vrow .v.hp.hurt", ".cond.hp.hurt .big", ".pop-now .big.hp.hurt", ".trk .big.hp.hurt", ".hit-now .big.hp.hurt"])
    assert.equal(colorOf(sel), "var(--magenta-text)", `${sel} doesn't read in --magenta-text`);
  assert.doesNotMatch(css, /\.btn\.sm\.dry|\.dry\s*\{/, "a .dry rule is left");
});

test("Q5 12: the Skills check's total is set larger than its row's name", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const rule = rules.find(m => m[1].trim() === '.skill-table td[data-k="Check"] .chk-total');
  assert.ok(rule, "no scoped rule for the check's total");
  assert.match(rule[2], /font-family\s*:\s*var\(--numeric\)/);
  const size = Number((rule[2].match(/font-size\s*:\s*([\d.]+)rem/) || [])[1]);
  const phoneName = Number((css.match(/\.skill-table tr\.skill-line td:first-child\{[^}]*font-size:([\d.]+)rem/) || [])[1]);
  const tableCell = Number((css.match(/table\.ref\{[^}]*font-size:([\d.]+)rem/) || [])[1]);
  assert.ok(phoneName > 0 && tableCell > 0, "the sizes the total must beat weren't found");
  assert.ok(size > phoneName && size > tableCell, `the total (${size}rem) isn't larger than the phone's name (${phoneName}rem) and the table (${tableCell}rem)`);
});

test("Q5: the seat copy's sticky bars let go, so the table's own bar keeps the top", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m => m[1].trim() === ".app.table-mode .ro-sheet .jumpbar.sticky");
  assert.ok(rule, "no rule releasing the seat copy's sticky jump bars");
  assert.match(rule[2], /position\s*:\s*static/);
});

test("Q6: the strip is a row of the header, and no sticky bar in the page knows its height", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  const strip = rules.find(r => r.sel === ".hdr-strip");
  assert.ok(strip, "no rule for the strip");
  assert.match(strip.body, /grid-column\s*:\s*1\s*\/\s*-1/, "the strip doesn't span the header's grid");
  assert.doesNotMatch(strip.body, /position\s*:\s*sticky/, "the strip is sticky itself; the header is");
  const stuck = rules.filter(r => /position\s*:\s*sticky/.test(r.body) && /(^|[\s,.])(#main|\.jumpbar|\.enc-bar|\.tbl-bar|\.ro-sheet)/.test(r.sel) && /--hdr-off/.test(r.body));
  assert.ok(stuck.length >= 3, "the sticky bars under the header weren't found");
  for (const r of stuck) {
    const top = (r.body.match(/\btop\s*:\s*([^;]+)/) || [])[1].trim();
    assert.ok(top === "var(--hdr-off)" || /^calc\(var\(--hdr-off\) \+ [\d.]+rem\)$/.test(top), `${r.sel}: its top (${top}) adds something for the strip`);
    assert.doesNotMatch(r.body, /strip/, `${r.sel} knows about the strip`);
  }
  // TOL below zero is the Cascade, in the danger colour (Decision 106): no colour for TOL outranks `.vpill.danger .vv`.
  const classes = sel => (sel.match(/[.#:][\w-]+/g) || []).length;
  const danger = rules.findIndex(r => r.sel.split(",").some(s => s.trim() === ".vpill.danger .vv"));
  assert.ok(danger >= 0, "no danger colour for a pill's value");
  rules.forEach((r, i) => r.sel.split(",").map(s => s.trim()).filter(s => /\.tol\b/.test(s) && /\.vv\b/.test(s) && /(^|;|\s)color\s*:/.test(r.body)).forEach(s => {
    assert.ok(classes(s) < 3 || (classes(s) === 3 && i < danger), `${s} outranks .vpill.danger .vv, so TOL below zero isn't in the danger colour`);
  }));
});

test("Q7: Add to never cuts its title", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] })).filter(r => /\[data-encadd\]/.test(r.sel));
  assert.ok(rules.length, "no rule for Add to");
  for (const r of rules) {
    assert.doesNotMatch(r.body, /text-overflow\s*:\s*ellipsis/, `${r.sel} cuts the title with an ellipsis`);
    assert.ok(!/max-width\s*:/.test(r.body) || !/overflow\s*:\s*hidden/.test(r.body), `${r.sel} caps the button's width and hides what passes it`);
    assert.doesNotMatch(r.body, /white-space\s*:\s*nowrap/, `${r.sel} won't wrap`);
  }
});

test("Q7: an encounter row's name is a link at rest, and only there", () => {
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
  const link = rules.find(r => r.sel === ".enc-row .enc-name.cast-open");
  assert.ok(link, "no rule for the encounter row's name");
  assert.match(link.body, /text-decoration\s*:\s*underline/, "the name isn't underlined at rest");
  const plain = rules.find(r => r.sel === ".cast-open");
  assert.ok(plain && !/text-decoration/.test(plain.body), "the cast list's, Find's and places' names are the plain ones, unchanged");
});

// SK3 12 (order SK3): one way to move. Only skims-motion.js calls element.animate(), over every file in src/ui read from the
// folder, so a new file can't slip past. It loops nothing, holds no timer and leaves nothing behind when a beat ends, and
// skims.js calls it only through skimMoves(), which drops it under reduced motion and catches what it throws.
test("SK3 12: one way to move", () => {
  const dir = join(ROOT, "src/ui");
  const src = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith(".js")).map(f => [f, readFileSync(join(dir, f), "utf8")]));
  assert.ok(Object.keys(src).length >= 10, "the folder was read");
  assert.deepEqual(Object.keys(src).filter(f => /\.animate\(/.test(src[f])), ["skims-motion.js"]);
  assert.doesNotMatch(src["skims-motion.js"], /iterations|setTimeout|setInterval|requestAnimationFrame|["'](forwards|both)["']/);
  const calls = [...src["skims.js"].matchAll(/^.*SkimMotion\..*$/gm)].map(m => m[0].trim());
  assert.equal(calls.length, 4, "Start, a move, and the two ways to turn a cable");
  for (const line of calls) assert.match(line, /skimMoves\(\(\) => SkimMotion\./, line);
  const elsewhere = Object.keys(src).filter(f => f !== "skims.js" && /SkimMotion\./.test(src[f]));
  assert.deepEqual(elsewhere, [], "nobody else calls it");
  const css = readFileSync(join(ROOT, "src/styles/shadows.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const mine = [...css.matchAll(/([^{}]*(?:modal-skims|\.sk-)[^{}]*)\{([^{}]*)\}/g)];
  assert.ok(mine.length > 20, "the skims' styles are there to check");
  assert.deepEqual(mine.filter(m => /(^|[;\s])(animation|transition)(-[\w-]+)?\s*:\s*(?!none)/.test(m[2])).map(m => m[1].trim()), []);
});

// The ui scripts share one global scope (constraint 2), so a second top-level `function` or `var` of a name silently
// replaces the first: TM4's slideMark took the wizard's, and the step list's marker stopped sliding.
test("no two src/ui scripts declare the same top-level name", () => {
  const seen = new Map(), twice = [];
  for (const f of ["shared.js", "wizard.js", "sheet.js", "gm.js", "skims-words.js", "skims-art.js", "skims-motion.js", "skims.js", "app.js"]) {
    for (const [, name] of readFileSync(join(ROOT, "src/ui", f), "utf8").matchAll(/^(?:async )?(?:function\*? +|var |let |const )([A-Za-z_$][\w$]*)/gm)) {
      if (seen.has(name)) twice.push(`${name}: ${seen.get(name)} and ${f}`);
      seen.set(name, f);
    }
  }
  assert.ok(seen.size > 500, `only ${seen.size} names found: has the way they're declared changed?`);
  assert.deepEqual(twice, []);
});

test("PS1 B: nothing on the printed sheet sits on a filled background, so it prints with background graphics off", () => {
  const css = readFileSync(join(ROOT, "src/styles/print.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)/g, "url()")
    .replace(/@media screen\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");   // the blank file on screen isn't paper
  const bad = [];
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    // The GM's table page and the skims are their own print pages.
    if (!selectors.includes("#printSheet") || /\.p-skim|table-print/.test(selectors)) continue;
    for (const [, value] of body.matchAll(/(?:^|;)\s*background(?:-color|-image)?\s*:\s*([^;]+)/g))
      if (!/^(none|transparent|white|#fff(fff)?)(\s*!important)?$/i.test(value.trim())) bad.push(`${selectors.trim()} { ${value.trim()} }`);
  }
  assert.deepEqual(bad, []);
});

test("PS1 B: a scrapped piece's RES is struck on the line, where the strike shows", () => {
  const css = readFileSync(join(ROOT, "src/styles/print.css"), "utf8");
  assert.match(css, /td\.p-res-off \.p-line\{[^}]*text-decoration:line-through/);
});
