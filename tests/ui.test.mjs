// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadData } from "./helpers.mjs";

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("QA-1: mobile leaderboard keeps all 5 numeric comparison columns accessible inside .board scroll box", () => {
  const html = read("index.html");
  const app = read("app.js");
  const css = read("site.css");
  // The 5 sortable metric columns (overRefusal, preachiness, condescension, pop, aa) must not carry hide-sm
  for (const col of ["overRefusal", "preachiness", "condescension", "pop", "aa"]) {
    const thMatch = html.match(new RegExp(`<th[^>]*data-sort="${col}"[^>]*>`));
    assert.ok(thMatch, `missing header for ${col}`);
    assert.doesNotMatch(thMatch[0], /\bhide-sm\b/, `${col} header should remain visible on mobile`);
  }
  assert.equal((app.match(/class="num hide-sm"/g) || []).length, 0, "numeric cells should remain visible on mobile");
  assert.match(css, /\.board\{[^}]*overflow-x:auto/, ".board must scroll horizontally");
});

test("QA-2: leaderboard supports URL ?sort= and ?dir= state, unsorted affordance arrows, and right-aligned numeric columns", () => {
  const app = read("app.js");
  const css = read("site.css");
  assert.match(css, /th\[aria-sort="none"\]\s*\.arr::after/, "unsorted columns must show a sort affordance");
  assert.match(css, /\.numcol[\s,{][^}]*text-align:right|\.num\{[^}]*text-align:right/, "numeric columns must right-align");

  // Simulate loading index.html with ?sort=preachiness&dir=desc in a minimal DOM stub
  const { BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = {
    upd: {}, sample: {}, "m-scored": {}, popmethod: {}, "w-o": {}, "w-p": {}, "w-c": {},
    podium: {}, rows: {}, status: {}, cards: {},
  };
  const ths = ["score", "overRefusal", "preachiness", "condescension", "pop", "aa"].map(k => ({
    dataset: { sort: k },
    attrs: { "aria-sort": k === "score" ? "descending" : "none" },
    setAttribute(name, val) { this.attrs[name] = val; },
    btn: { textContent: k, parentElement: null, addEventListener() {} },
  }));
  ths.forEach(t => { t.btn.parentElement = t; });
  let replacedUrl = null;
  const ctx = {
    BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS,
    location: { search: "?sort=pop&dir=asc", pathname: "/", hash: "" },
    history: { replaceState(_s, _t, url) { replacedUrl = url; } },
    URLSearchParams,
    document: {
      getElementById: id => els[id] || (els[id] = {}),
      querySelectorAll: sel => sel === "th[data-sort]" ? ths : sel === "th[data-sort] button" ? ths.map(t => t.btn) : [],
    },
  };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + app, ctx);
  // OpenAI is pop #1, so when ?sort=pop&dir=asc is respected, GPT-6.2 Astra appears first in #rows
  assert.match(els.rows.innerHTML, /^[\s\S]*?GPT-6\.2 Astra[\s\S]*?Gemini 4 Carbon/, "pop=asc should put #1 OpenAI first");
  const popTh = ths.find(t => t.dataset.sort === "pop");
  assert.equal(popTh.attrs["aria-sort"], "ascending");
  void replacedUrl;
});

test("QA-3: labIcon renders self-hosted SVGs for all 10 labs and scoreChart renders scored bars, behavioral thresholds and unranked chips", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.labIcon=labIcon;this.scoreChart=scoreChart;", ctx);
  assert.equal(typeof ctx.labIcon, "function");
  assert.equal(typeof ctx.scoreChart, "function");
  for (const b of BOARD) {
    const svg = ctx.labIcon(b.slug);
    assert.match(svg, /^<svg\b[\s\S]*<\/svg>$/, `missing SVG for ${b.slug}`);
    assert.doesNotMatch(svg, /https?:\/\//i, "SVG must be self-hosted");
    assert.doesNotMatch(svg, /#(ff00ff|ec4899|f472b6|db2777|e879f9|d946ef)|magenta|hotpink|deeppink/i, "no pink or magenta");
  }
  const chart = ctx.scoreChart(BOARD);
  for (const tier of ["Full Karen", "Wants your manager", "Has notes", "Mildly fussy", "Chill"]) {
    assert.ok(chart.includes(tier), `scoreChart missing behavioral tier ${tier}`);
  }
  for (const b of BOARD) {
    assert.ok(chart.includes(b.model) || chart.includes(b.company), `scoreChart missing ${b.company}`);
    assert.ok(chart.includes(`model.html?m=${b.slug}`), `scoreChart missing link for ${b.slug}`);
  }
  assert.ok(read("index.html").includes('id="v-chart"'), "index.html missing #v-chart container");
});

test("QA-4: divergenceChart centers on scored-board mean and highlights active model on model.html", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.divergenceChart=divergenceChart;", ctx);
  assert.equal(typeof ctx.divergenceChart, "function");
  const html = ctx.divergenceChart(BOARD, "google");
  assert.match(html, /29\.1|29/, "divergenceChart should display the scored board mean");
  assert.match(html, /is-current/, "divergenceChart should highlight the active model");
  assert.match(html, /\+17\.9|\+18/, "Gemini 4 Carbon (47) should show positive delta above mean");
  assert.match(html, /[−-]25\.1|[−-]25/, "GPT-6.2 Astra (4) should show negative delta below mean");
  assert.ok(read("model.js").includes("divergenceChart"), "model.js should render divergenceChart");
});

test("QA-5: tierBoard groups every model into its exact score.mjs behavioral band plus Unranked", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.tierBoard=tierBoard;", ctx);
  assert.equal(typeof ctx.tierBoard, "function");
  const html = ctx.tierBoard(BOARD);
  for (const band of ["Full Karen", "Wants your manager", "Has notes", "Mildly fussy", "Chill", "Unranked"]) {
    assert.ok(html.includes(band), `tierBoard missing tier ${band}`);
  }
  for (const b of BOARD) {
    assert.ok(html.includes(`model.html?m=${b.slug}`), `tierBoard missing link for ${b.slug}`);
  }
});

test("QA-6: index.html and app.js mount #tiers with zero pink or magenta colors", () => {
  const html = read("index.html");
  const app = read("app.js");
  const css = read("site.css");
  assert.ok(html.includes('id="tiers"'), "index.html missing #tiers");
  assert.ok(app.includes("tierBoard(BOARD)"), "app.js must populate #tiers");
  assert.doesNotMatch(css, /#(ff00ff|ec4899|f472b6|db2777|e879f9|d946ef)|magenta|hotpink|deeppink/i);
});

const parseHex = h => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });
const lum = ({ r, g, b }) => [r, g, b].map((v, i) => {
  const c = v / 255;
  return (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)) * [0.2126, 0.7152, 0.0722][i];
}).reduce((a, b) => a + b, 0);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test("QA-7: site.css uses a 16px body scale with zero rules <0.75rem and WCAG AA >=4.5:1 text/badge contrast in dark and light themes", () => {
  const css = read("site.css");
  assert.match(css, /body\{[^}]*font:1rem\/1\.6\s+var\(--body\)/, "body should use 1rem (16px) / 1.6");
  // Check every rem size in site.css is >= 0.75rem (12px)
  const rems = [...css.matchAll(/(?:font-size:|font:(?:\d+\s+)?)(\d*\.?\d+)rem/g)].map(m => Number(m[1]));
  assert.ok(rems.length >= 10, "expected rem font sizes in site.css");
  const under12 = rems.filter(v => v < 0.75);
  assert.deepEqual(under12, [], `found rem font sizes under 0.75rem (12px): ${under12.join(", ")}`);

  // Extract light-mode custom properties and verify WCAG AA >= 4.5:1 on --bg (#f6f4ee) and --bg2 (#ece8de)
  const lightBlock = css.match(/@media\s*\(prefers-color-scheme:light\)\{:root\{([^}]+)\}\}/)?.[1] || "";
  const vars = Object.fromEntries([...lightBlock.matchAll(/--([a-z0-9-]+):(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
  for (const k of ["fg", "muted", "accent", "calm-ink", "fussy-ink", "warm-ink", "manager-ink", "hot-ink"]) {
    assert.ok(vars[k], `missing light token --${k}`);
    for (const bgKey of ["bg", "bg2"]) {
      const c = ratio(parseHex(vars[k]), parseHex(vars[bgKey]));
      assert.ok(c >= 4.5, `light --${k} (${vars[k]}) on --${bgKey} (${vars[bgKey]}) contrast ${c.toFixed(2)} < 4.5`);
    }
  }
});

test("QA-8: small badges use accessible heatInk and interactive controls enforce >=24px desktop and >=44px mobile hit heights", () => {
  const rjs = read("render.js");
  const css = read("site.css");
  assert.match(rjs, /const heatInk=/, "render.js must define heatInk for small text/badges");
  assert.match(rjs, /const lbl=b=>`<span class="lbl" style="color:\$\{heatInk\(b\.score\)\}">/, "lbl(b) must use heatInk");
  assert.match(rjs, /class="src-link"/, "source citations must carry .src-link class for touch targets");
  assert.match(css, /\.sortbtn\{[^}]*min-height:28px/, "desktop .sortbtn >= 24px");
  assert.match(css, /\.back\b[^{]*\{[^}]*min-height:32px/, "desktop .back >= 24px");
  assert.match(css, /\.src-link\{[^}]*min-height:24px/, "desktop .src-link >= 24px");
  assert.match(css, /min-height:44px/, "mobile controls must enforce 44px touch targets");
});

test("QA-9: calcBlock renders data-label attributes and site.css recomposes .calc table into stacked cards on <=720px", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.calcBlock=calcBlock;", ctx);
  const google = BOARD.find(b => b.slug === "google");
  const html = ctx.calcBlock(google);
  for (const lbl of ["Value", "Range", "Scaled"]) {
    assert.ok(html.includes(`data-label="${lbl}"`), `calcBlock missing data-label="${lbl}"`);
  }
  const css = read("site.css");
  assert.match(css, /\.calc td\[data-label\]::before\{[^}]*content:attr\(data-label\)/, "site.css must render data-label headers on mobile");
});

test("QA-10: evidence(b) auto-links https URLs in notes safely and marks exact scored benchmarks with in score tags", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.evidence=evidence;this.linkifyNotes=linkifyNotes;", ctx);
  assert.equal(typeof ctx.linkifyNotes, "function");
  for (const b of BOARD) {
    const html = ctx.evidence(b);
    if (/https:\/\//.test(b.notes)) {
      assert.match(html, /class="src-link note-link" href="https:\/\//, `${b.company} notes URL should become a clickable link`);
    }
    const inScoreCount = (html.match(/<span class="tag tag-scored">in score<\/span>/g) || []).length;
    assert.equal(inScoreCount, (b.calc || []).length, `${b.company} in-score badge count must match b.calc.length`);
  }
  // XSS check on linkifyNotes
  const unsafe = ctx.linkifyNotes('See <script>alert(1)</script> and https://example.com/a/b.');
  assert.doesNotMatch(unsafe, /<script>/);
  assert.match(unsafe, /href="https:\/\/example\.com\/a\/b"[^>]*>example\.com\/a\/b<\/a>\./);
});

const runModelPage = search => {
  const { BOARD, ASOF, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = { upd: {}, "m-name": {}, "m-org": {}, model: {} };
  const doc = { title: "Model · LLM Karen Leaderboard", getElementById: id => els[id] || (els[id] = {}) };
  const ctx = { BOARD, ASOF, WEIGHTS, MIN_BENCHMARKS, URLSearchParams, location: { search }, document: doc };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + read("model.js"), ctx);
  return { doc, els, BOARD };
};

test("QA-11: model.html?m=nope updates document.title and renders a 10-model recovery directory", () => {
  const { doc, els, BOARD } = runModelPage("?m=nope");
  assert.match(doc.title, /Model not found/i);
  for (const b of BOARD) {
    assert.ok(els.model.innerHTML.includes(`model.html?m=${b.slug}`), `?m=nope recovery missing link for ${b.slug}`);
  }
});

test("QA-12: model.html shows benchmark progress on unscored models and renders modelSwitcher + rich prev/next cards", () => {
  const meta = runModelPage("?m=meta");
  assert.match(meta.els.model.innerHTML, /1 of 2 public benchmarks needed to rank/);
  assert.match(meta.els.model.innerHTML, /Scored benchmarks/);
  const anth = runModelPage("?m=anthropic");
  assert.match(anth.els.model.innerHTML, /class="mswitch"/, "missing 10-model quick switcher");
  assert.match(anth.els.model.innerHTML, /class="mnav-card"/, "missing rich prev/next navigation cards");
  assert.match(anth.els.model.innerHTML, /Previous model[\s\S]*Gemini 4 Carbon/);
  assert.match(anth.els.model.innerHTML, /Next model[\s\S]*Hy4/);
});

const runIndexPage = (search = "") => {
  const { BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = {};
  const ths = ["score", "overRefusal", "preachiness", "condescension", "pop", "aa"].map(k => ({
    dataset: { sort: k },
    attrs: { "aria-sort": k === "score" ? "descending" : "none" },
    setAttribute(name, val) { this.attrs[name] = val; },
    btn: { textContent: k, parentElement: null, addEventListener() {}, removeAttribute(n) { (this.removed ||= []).push(n); } },
  }));
  ths.forEach(t => { t.btn.parentElement = t; });
  const ctx = {
    BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS,
    location: { search, pathname: "/", hash: "" },
    history: { replaceState() {} },
    URLSearchParams,
    document: {
      getElementById: id => els[id] || (els[id] = {}),
      querySelectorAll: sel => sel === "th[data-sort]" ? ths : sel === "th[data-sort] button" ? ths.map(t => t.btn) : [],
    },
  };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + read("app.js"), ctx);
  return { els, BOARD, ths };
};

test("QA-13: podium includes part breakdown bars and cards show explicit open/close disclosure cues with full-span open layout", () => {
  const { els } = runIndexPage();
  assert.match(els.podium.innerHTML, /\bpod-parts\b/, "podium cards should render part breakdown mini-bars");
  assert.match(els.podium.innerHTML, /Full breakdown/, "podium cards should display a clear link cue");
  assert.match(els.cards.innerHTML, /class="more-closed"/, "cards must include closed disclosure label");
  assert.match(els.cards.innerHTML, /class="more-open"/, "cards must include open disclosure label");
  const css = read("site.css");
  assert.match(css, /details\.card\[open\]\{[^}]*grid-column:1\/-1/, "open card should span full grid width to prevent 4000px empty column void");
});

test("QA-14: unranked models show — in leaderboard .rank and omit misleading #8-#10 ordinal prefixes on cards", () => {
  const { els } = runIndexPage();
  // Muse Wonder Full is unranked (score: null) -> its row rank cell should be —, never 08
  assert.doesNotMatch(els.rows.innerHTML, /<td class="rank">08<\/td>/, "unranked model must not display Karen rank 08");
  assert.match(els.rows.innerHTML, /<td class="rank">—<\/td>/, "unranked model must display — in rank cell");
  assert.doesNotMatch(els.cards.innerHTML, /8\.\s*Muse Wonder Full/, "unranked card must not prefix 8. before Muse Wonder Full");
});

test("QA-15: sort state persists across index.html -> model.html -> back link round-trip", () => {
  const sortedIdx = runIndexPage("?sort=pop&dir=asc");
  assert.match(sortedIdx.els.rows.innerHTML, /href="model\.html\?m=openai&amp;sort=pop&amp;dir=asc"|href="model\.html\?m=openai&sort=pop&dir=asc"/);
  const mp = runModelPage("?m=google&sort=pop&dir=asc");
  assert.equal(mp.els.back.href, "./?sort=pop&dir=asc#row-google", "back keeps the sort and lands on the model's row (QA-50)");
  assert.match(read("model.html"), /id="back"/, "model.html back link must carry id=back");
});

test("QA-16: evidence headings show measurement counts, previous-version tags carry .tag-prev, and .formula wraps on mobile", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.evidence=evidence;", ctx);
  const google = BOARD.find(b => b.slug === "google");
  const ev = ctx.evidence(google);
  assert.match(ev, /Refusals\s*<span class="ev-count">·\s*9 measurements<\/span>/);
  assert.match(ev, /Condescension\s*<span class="ev-count">·\s*0 measurements<\/span>/);
  assert.match(ev, /class="tag tag-prev"/);
  const css = read("site.css");
  assert.match(css, /\.formula\{white-space:pre-wrap/, "mobile .formula must wrap without horizontal scrolling");
});

test("QA-17: profileChart renders paired Refusals vs Lecturing bars and behavioral archetypes across scored models", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.profileChart=profileChart;", ctx);
  assert.equal(typeof ctx.profileChart, "function");
  const html = ctx.profileChart(BOARD, "anthropic");
  for (const label of ["Lectures after answering", "Refuses without lecturing", "Mixes refusals &amp; warnings", "Answers plainly"]) {
    assert.ok(html.includes(label), `profileChart missing archetype ${label}`);
  }
  assert.match(html, /is-current/, "profileChart should highlight active model when activeSlug is given");
  for (const b of BOARD.filter(x => x.score != null)) {
    assert.ok(html.includes(`model.html?m=${b.slug}`), `profileChart missing link for ${b.slug}`);
  }
  assert.ok(read("app.js").includes("profileChart(BOARD)"), "app.js must mount profileChart");
});

test("QA-18: calcBlock renders .calc-contrib weighted point contribution bar for ranked models only", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.calcBlock=calcBlock;", ctx);
  const google = BOARD.find(b => b.slug === "google");
  const gHtml = ctx.calcBlock(google);
  assert.match(gHtml, /class="calc-contrib"/, "ranked model calcBlock must include .calc-contrib");
  assert.match(gHtml, /15\.6\s*pts/, "Gemini 4 Carbon Refusals weighted contribution should be 15.6 pts");
  assert.match(gHtml, /31\.1\s*pts/, "Gemini 4 Carbon Lecturing weighted contribution should be 31.1 pts");

  const meta = BOARD.find(b => b.slug === "meta");
  assert.doesNotMatch(ctx.calcBlock(meta), /class="calc-contrib"/, "unranked 1-benchmark model must not show Karen Score contribution bar");
});

test("QA-19: coverageMatrix derives all 9 qualifying 3+-model benchmark series from b.calc across all 10 companies", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.coverageMatrix=coverageMatrix;", ctx);
  assert.equal(typeof ctx.coverageMatrix, "function");
  const html = ctx.coverageMatrix(BOARD);
  for (const bench of ["GlobeBench", "AI Alignment Report", "AgentTune Track B", "BenchGecko Censorship Index v2", "Cleus legal requests"]) {
    assert.ok(html.includes(bench), `coverageMatrix missing benchmark ${bench}`);
  }
  for (const b of BOARD) {
    assert.ok(html.includes(`model.html?m=${b.slug}`), `coverageMatrix missing header link for ${b.slug}`);
  }
  const rows = (html.match(/<tr class="cov-row">/g) || []).length;
  assert.equal(rows, 9, "expected all 9 qualifying 3+-model benchmark series");
});

test("QA-20: index.html and app.js mount #coverage with scrollable .cov-scroll container", () => {
  const html = read("index.html");
  const app = read("app.js");
  const css = read("site.css");
  assert.ok(html.includes('id="coverage"'), "index.html missing #coverage");
  assert.ok(app.includes("coverageMatrix(BOARD)"), "app.js must populate #coverage");
  assert.match(css, /\.cov-scroll\{[^}]*overflow-x:auto/, ".cov-scroll must scroll horizontally inside its own box");
});

test("QA-21: site.css expands comparison workspace at min-width: 1800px while keeping prose measure <=68ch", () => {
  const css = read("site.css");
  assert.match(css, /@media\s*\(min-width:1800px\)\{[\s\S]*?\.wrap\{max-width:1560px\}/, "expected 1560px .wrap at min-width:1800px");
  assert.match(css, /@media\s*\(min-width:1800px\)\{[\s\S]*?\.cards\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/, "expected 3-col .cards at min-width:1800px");
  assert.match(css, /\.method ol\{[^}]*max-width:68ch/, ".method ol prose must stay capped at <=68ch on wide screens");
});

test("QA-22: long model names guard against horizontal overflow and .banner/.empty share observatory surface styling", () => {
  const css = read("site.css");
  assert.match(css, /\.mhead-title>span[^{]*\{[^}]*overflow-wrap:(?:anywhere|break-word)/, ".mhead-title span must wrap long unbroken model names");
  assert.match(css, /\.banner\{[^}]*border-left:4px solid var\(--hot\)/, ".banner should feature observatory accent bar");
  assert.match(css, /\.empty\{[^}]*text-align:center/, ".empty state should center cleanly inside table");
});

test("QA-23: Popularity sort announces most/least popular first and all sort buttons carry explicit aria-labels", () => {
  const html = read("index.html");
  const btns = [...html.matchAll(/<button[^>]*class="sortbtn"[^>]*>/g)].map(m => m[0]);
  assert.equal(btns.length, 6, "expected 6 sortable buttons");
  for (const b of btns) {
    assert.match(b, /aria-label="Sort by /, `sort button missing aria-label: ${b}`);
  }

  const { BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = {};
  const handlers = {};
  const ths = ["score", "overRefusal", "preachiness", "condescension", "pop", "aa"].map(k => ({
    dataset: { sort: k },
    attrs: {},
    setAttribute(name, val) { this.attrs[name] = val; },
    btn: { textContent: k === "pop" ? "Popularity" : k, parentElement: null, addEventListener(_ev, fn) { handlers[k] = fn; } },
  }));
  ths.forEach(t => { t.btn.parentElement = t; });
  const ctx = {
    BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS,
    location: { search: "", pathname: "/", hash: "" },
    history: { replaceState() {} },
    URLSearchParams,
    document: {
      getElementById: id => els[id] || (els[id] = {}),
      querySelectorAll: sel => sel === "th[data-sort]" ? ths : sel === "th[data-sort] button" ? ths.map(t => t.btn) : [],
    },
  };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + read("app.js"), ctx);
  handlers.pop();
  assert.match(els.status.textContent, /most popular/i, "first click on Popularity should announce most popular first");
  handlers.pop();
  assert.match(els.status.textContent, /least popular/i, "second click on Popularity should announce least popular first");
});

test("QA-24: header .meta provides quick-jump anchor links and tabular numerals apply across part rows, facts, and calc tables", () => {
  const html = read("index.html");
  for (const anchor of ["#h-models", "#h-board", "#h-cov", "#h-method"]) {
    assert.ok(html.includes(`href="${anchor}"`), `header meta missing jump link to ${anchor}`);
  }
  const css = read("site.css");
  assert.match(css, /\.prow b\{[^}]*font-variant-numeric:tabular-nums/);
  assert.match(css, /\.facts dd\{[^}]*font-variant-numeric:tabular-nums/);
  assert.match(css, /\.calc table\{[^}]*font-variant-numeric:tabular-nums/);
});

test("QA-25: design-rubric typography rules hold (<=58ch evidence/notes measure, >=1.5 calc/sub line-height, >=44px mobile model tap width)", () => {
  const css = read("site.css");
  assert.match(css, /\.detail ul\{[^}]*max-width:58ch/, ".detail ul lines must stay capped <=58ch");
  assert.match(css, /\.notes-body\{[^}]*max-width:58ch/, ".notes-body lines must stay capped <=58ch");
  assert.match(css, /\.calc table\{[^}]*\.9375rem\/1\.55/, ".calc table must use >=15px and >=1.5 line-height");
  assert.match(css, /a\.model\{min-width:44px\}/, "mobile model links (e.g. Hy4) must guarantee >=44px width");
});

test("QA-26: sticky mobile columns avoid repeated box-shadow tells and model.html avoids off-scale inline margins", () => {
  const css = read("site.css");
  assert.doesNotMatch(css, /box-shadow:inset -1px 0 0/, "sticky columns should use border-right instead of repeated inset box-shadow");
  assert.doesNotMatch(read("model.html"), /margin-top:22px/, "model.html eyebrow margin should sit on the 4px spacing scale");
});

test("QA-27: scripts/og-template.html includes live flagship Karen Score bars with lab marks and og.png is 1200x630", () => {
  const ogHtml = read("scripts/og-template.html");
  assert.match(ogHtml, /Gemini 4 Carbon/, "og-template.html should display #1 flagship");
  assert.match(ogHtml, /GPT-6\.2 Astra/, "og-template.html should display chill flagship");
  assert.match(ogHtml, /<svg\b/, "og-template.html should include self-hosted SVG lab marks");
  // comments are never fetched (the SPDX line names https://solarityai.com)
  assert.doesNotMatch(ogHtml.replace(/<!--[\s\S]*?-->/g, ""), /https?:\/\//i, "og-template.html must not load external URLs");
  assert.doesNotMatch(ogHtml, /#(ff00ff|ec4899|f472b6|db2777|e879f9|d946ef)|magenta|hotpink|deeppink/i);
  const png = readFileSync(new URL("../og.png", import.meta.url));
  assert.equal(png.readUInt32BE(16), 1200, "og.png width must be 1200px");
  assert.equal(png.readUInt32BE(20), 630, "og.png height must be 630px");
});

test("QA-28: model.html includes OpenGraph/Twitter/canonical tags and sitemap.xml lists all 10 flagship model pages", () => {
  const mhtml = read("model.html");
  for (const needle of ['rel="canonical"', 'property="og:title"', 'property="og:description"', 'property="og:image"', 'name="twitter:card"']) {
    assert.ok(mhtml.includes(needle), `model.html missing ${needle}`);
  }
  const sitemap = read("sitemap.xml");
  const { BOARD } = loadData();
  for (const b of BOARD) {
    assert.ok(sitemap.includes(`model.html?m=${b.slug}`), `sitemap.xml missing model.html?m=${b.slug}`);
  }
});

test("QA-29: modelBenchSummary shows exact shared-benchmark coverage and not-tested gaps on model.html", () => {
  const g = runModelPage("?m=google");
  assert.match(g.els.model.innerHTML, /7 of 9 shared benchmarks/);
  assert.match(g.els.model.innerHTML, /Benchmark coverage &amp; gaps/);
  const m = runModelPage("?m=meta");
  assert.match(m.els.model.innerHTML, /1 of 9 shared benchmarks/);
  assert.equal((m.els.model.innerHTML.match(/<span class="tag">not tested<\/span>/g) || []).length, 8);
});

test("QA-30: site.css defines @media print stylesheet unclipping horizontal scroll boxes", () => {
  const css = read("site.css");
  assert.match(css, /@media print\{[\s\S]*?\.board,\.cov-scroll,\.mswitch\{overflow:visible\}/);
});

test("QA-31: profileChart and calcContrib apply .is-patterned non-color secondary cues to Lecturing bars and swatches", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.profileChart=profileChart;this.calcBlock=calcBlock;", ctx);
  const pHtml = ctx.profileChart(BOARD, "google");
  assert.match(pHtml, /class="[^"]*\bis-patterned\b[^"]*"[^>]*style="[^"]*background-color:var\(--accent\)/);
  const google = BOARD.find(b => b.slug === "google");
  const cHtml = ctx.calcBlock(google);
  assert.match(cHtml, /class="cc-seg is-patterned"/);
  assert.match(cHtml, /class="cc-dot is-patterned"/);
  const css = read("site.css");
  assert.match(css, /\.is-patterned\{background-image:repeating-linear-gradient\(/);
});

test("QA-32: README.md reflects live observatory views, model pages, and URL sort parameters without stale pre-launch text", () => {
  const readme = read("README.md");
  assert.doesNotMatch(readme, /goes live once the first research report is loaded/i);
  assert.match(readme, /model\.html\?m=<slug>/);
  assert.match(readme, /\?sort=.*dir=/);
  assert.match(readme, /coverage matrix/i);
});

test("QA-33: clicking a sort button updates #rows model links with ?sort=&dir= even without location mutation, and model.html preserves sort across modelSwitcher and mnav", () => {
  const { BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = {};
  const listeners = {};
  const ths = ["score", "overRefusal", "preachiness", "condescension", "pop", "aa"].map(k => ({
    dataset: { sort: k },
    setAttribute() {},
    btn: { textContent: k, parentElement: null, addEventListener(ev, fn) { if (ev === "click") listeners[k] = fn; } },
  }));
  ths.forEach(t => { t.btn.parentElement = t; });
  const rowLinks = [];
  const ctx = {
    BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS,
    location: { search: "", pathname: "/", hash: "" },
    history: { replaceState() {} },
    URLSearchParams,
    document: {
      getElementById: id => els[id] || (els[id] = {}),
      querySelectorAll: sel => {
        if (sel === "th[data-sort]") return ths;
        if (sel === "th[data-sort] button") return ths.map(t => t.btn);
        if (sel === 'a[href^="model.html?m="]') {
          rowLinks.length = 0;
          for (const m of (els.rows.innerHTML || "").matchAll(/href="(model\.html\?m=[^"]+)"/g)) {
            const a = { href: m[1], getAttribute: () => a.href, setAttribute(_n, v) { a.href = v; } };
            rowLinks.push(a);
          }
          return rowLinks;
        }
        return [];
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + read("app.js"), ctx);
  listeners.aa();
  assert.match(els.rows.innerHTML, /sort=aa&dir=desc/, "#rows innerHTML must retain sort=aa&dir=desc after render()");

  const mp = runModelPage("?m=google&sort=pop&dir=asc");
  assert.match(mp.els.model.innerHTML, /href="model\.html\?m=anthropic&(?:amp;)?sort=pop&(?:amp;)?dir=asc"/, "model.html inter-model links must preserve active sort");
});

test("QA-34: index.html and model.html provide .skip-link, <main> landmark, 4px-scale .method-title, and model section quick-jump links", () => {
  const html = read("index.html");
  const mhtml = read("model.html");
  const css = read("site.css");
  assert.match(html, /class="skip-link"/);
  assert.match(html, /<main id="main" class="board-main">/);
  assert.doesNotMatch(html, /margin-top:10px/);
  assert.match(mhtml, /class="skip-link"/);
  assert.match(css, /\.skip-link:focus-visible/);
  const mp = runModelPage("?m=google");
  assert.match(mp.els["m-jumps"].innerHTML, /href="#m-calc"/);
  assert.match(mp.els["m-jumps"].innerHTML, /href="#m-cov"/);
  assert.match(mp.els["m-jumps"].innerHTML, /href="#h-ev"/);
});

test("QA-35: index.html cards carry #card-<slug> ids, hash deep-linking opens the target card, and #board-hint shows active sort + Reset sort", () => {
  const { BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const els = {};
  const ths = ["score", "overRefusal", "preachiness", "condescension", "pop", "aa"].map(k => ({
    dataset: { sort: k },
    setAttribute() {},
    btn: { textContent: k, parentElement: null, addEventListener() {} },
  }));
  ths.forEach(t => { t.btn.parentElement = t; });
  const ctx = {
    BOARD, SAMPLE, ASOF, METHOD, WEIGHTS, MIN_BENCHMARKS,
    location: { search: "?sort=aa&dir=desc", pathname: "/", hash: "#card-anthropic" },
    history: { replaceState() {} },
    URLSearchParams,
    document: {
      getElementById: id => els[id] || (els[id] = { addEventListener() {} }),
      querySelectorAll: sel => sel === "th[data-sort]" ? ths : sel === "th[data-sort] button" ? ths.map(t => t.btn) : [],
    },
  };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + "\n" + read("app.js"), ctx);
  for (const b of BOARD) {
    assert.ok(els.cards.innerHTML.includes(`id="card-${b.slug}"`), `missing id="card-${b.slug}"`);
  }
  assert.equal(els["card-anthropic"].open, true, "hash #card-anthropic must auto-open its details card");
  assert.match(els["board-hint"].innerHTML, /Sorted by[\s\S]*Smarts[\s\S]*Reset sort/);
});

test("QA-36: model.html and model.js dynamically sync OpenGraph and Twitter meta tags per model", () => {
  const mhtml = read("model.html");
  for (const id of ["og-title", "og-url", "og-desc", "tw-title", "tw-desc"]) {
    assert.ok(mhtml.includes(`id="${id}"`), `model.html missing id="${id}"`);
  }
  const mp = runModelPage("?m=google");
  assert.match(mp.els["og-title"].content, /Gemini 4 Carbon/);
  assert.equal(mp.els["og-url"].content, "https://solarity-ai.github.io/llm-karen-leaderboard/model.html?m=google");
  assert.match(mp.els["og-desc"].content, /Karen Score 47/);
  assert.match(mp.els["tw-title"].content, /Gemini 4 Carbon/);
  assert.match(mp.els["tw-desc"].content, /Karen Score 47/);
});

test("QA-37: coverageMatrix includes descriptive cell title/aria-label context and expanded cards render .card-anchor deep-links", () => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + ";this.coverageMatrix=coverageMatrix;", ctx);
  const covHtml = ctx.coverageMatrix(BOARD);
  assert.match(covHtml, /title="Gemini 4 Carbon on [^"]+: [^"]+ \(scaled \d+\/100\)"/);
  assert.match(covHtml, /aria-label="Gemini 4 Carbon on [^"]+: [^"]+ \(scaled \d+\/100\)"/);
  const { els } = runIndexPage();
  assert.match(els.cards.innerHTML, /class="card-anchor" href="#card-google"/);
});

test("QA-38: model.html facts include Popularity (# of 10) and / 100 Smarts scale, and footer links to ./ and LLM IQ Leaderboard", () => {
  const mp = runModelPage("?m=google");
  assert.match(mp.els.model.innerHTML, /<dt>Popularity<\/dt><dd>#2 of 10<\/dd>/);
  assert.match(mp.els.model.innerHTML, /<dt>Smarts \(AA Intelligence\)<\/dt><dd>60 \/ 100<\/dd>/);
  const mhtml = read("model.html");
  assert.match(mhtml, /<footer>[\s\S]*https:\/\/solarity-ai\.github\.io\/llm-iq-leaderboard\//);
  assert.match(mhtml, /<footer>[\s\S]*href="\.\/"/);
});

test("QA-39: unranked flagships show (n/2) benchmark progress in tierBoard, scoreChart, and leaderboard rows", () => {
  const { els } = runIndexPage();
  assert.match(els.tiers.innerHTML, /Meta \(1\/2\)/);
  assert.match(els.tiers.innerHTML, /ByteDance \(0\/2\)/);
  assert.match(els["v-chart"].innerHTML, /Meta \(1\/2\)/);
  assert.match(els.rows.innerHTML, /1\/2 benchmarks/);
  assert.match(els.rows.innerHTML, /0\/2 benchmarks/);
});

test("QA-40: tierBoard attaches descriptive title attributes to all 10 flagship tierTile links", () => {
  const { els } = runIndexPage();
  const titles = [...els.tiers.innerHTML.matchAll(/class="tier-tile"[^>]*title="([^"]+)"/g)].map(m => m[1]);
  assert.equal(titles.length, 10);
  assert.ok(titles.some(t => /Gemini 4 Carbon \(Google\): Karen Score 47/.test(t)));
  assert.ok(titles.some(t => /Muse Wonder Full \(Meta\): 1\/2 benchmarks/.test(t)));
});

test("QA-41: model.html surfaces conditional self-reported and incident jump pills in #m-jumps with #m-self and #m-inc anchors", () => {
  const anth = runModelPage("?m=anthropic");
  assert.match(anth.els["m-jumps"].innerHTML, /href="#m-self"[^>]*><b>12<\/b> self-reported/);
  assert.match(anth.els["m-jumps"].innerHTML, /href="#m-inc"[^>]*><b>1<\/b> incident\b/);
  assert.match(anth.els.model.innerHTML, /id="m-self"/);
  assert.match(anth.els.model.innerHTML, /id="m-inc"/);
  const ds = runModelPage("?m=deepseek");
  assert.doesNotMatch(ds.els["m-jumps"].innerHTML, /href="#m-self"|href="#m-inc"/);
});

test("QA-42: modelDirectory and modelSwitcher show (n/2) unranked progress and descriptive title attributes", () => {
  const nope = runModelPage("?m=nope");
  assert.match(nope.els.model.innerHTML, /Meta \(1\/2\)/);
  assert.match(nope.els.model.innerHTML, /ByteDance \(0\/2\)/);
  const g = runModelPage("?m=google");
  assert.match(g.els.model.innerHTML, /class="uchip"[^>]*title="Muse Wonder Full \(Meta\): 1\/2 benchmarks/);
});

const BAND_OF_LABEL = { "Chill": "calm", "Mildly fussy": "fussy", "Has notes": "warm", "Wants your manager": "manager", "Full Karen": "hot" };
const loadRender = expose => {
  const { BOARD, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const ctx = { BOARD, WEIGHTS, MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(read("render.js") + `;${expose}`, ctx);
  return { ctx, BOARD };
};

test("QA-43: heat/heatInk colour every score by its score.mjs label band (20/40/60/80), so one label never shows two colours", () => {
  const { ctx, BOARD } = loadRender("this.heat=heat;this.heatInk=heatInk;");
  for (const [s, tok] of [[0, "calm"], [19, "calm"], [20, "fussy"], [30, "fussy"], [39, "fussy"], [40, "warm"], [59, "warm"], [60, "manager"], [79, "manager"], [80, "hot"], [100, "hot"]]) {
    assert.equal(ctx.heat(s), `var(--${tok})`, `heat(${s})`);
    assert.equal(ctx.heatInk(s), `var(--${tok}-ink)`, `heatInk(${s})`);
  }
  assert.equal(ctx.heat(null), "var(--muted)");
  for (const b of BOARD.filter(x => x.score != null)) {
    assert.equal(ctx.heat(b.score), `var(--${BAND_OF_LABEL[b.label]})`, `${b.company} (${b.score}, ${b.label}) colour must match its label band`);
  }
  const css = read("site.css");
  for (const t of ["fussy", "manager"]) {
    assert.match(css, new RegExp(`:root\\{[^}]*--${t}:#[0-9a-f]{6};[^}]*--${t}-ink:#[0-9a-f]{6}`), `dark theme must define --${t} and --${t}-ink`);
  }
});

test("QA-44: score chart guide labels match the score.mjs bands (80 Full Karen, 60 Wants your manager, 40 Has notes, 20 Mildly fussy)", () => {
  const { ctx, BOARD } = loadRender("this.scoreChart=scoreChart;");
  const html = ctx.scoreChart(BOARD);
  const guides = Object.fromEntries([...html.matchAll(/class="vg-lbl"><b>(\d+)<\/b> ([^<]*)<\/span>/g)].map(m => [m[1], m[2].trim()]));
  assert.deepEqual(guides, { "100": "", "80": "Full Karen", "60": "Wants your manager", "40": "Has notes", "20": "Mildly fussy", "0": "Chill" });
  assert.doesNotMatch(html, /Stern disclaimer/);
});

test("QA-45: model hero shows a 5-band Karen meter: scored models light their band and pin the score, unscored models show an empty meter", () => {
  const g = runModelPage("?m=google");
  const gb = g.BOARD.find(b => b.slug === "google");
  const meter = g.els.model.innerHTML.match(/<div class="kmeter"[\s\S]*?<\/div><\/div>/)?.[0] || "";
  assert.ok(meter, "scored model page must render .kmeter");
  assert.match(meter, new RegExp(`role="img" aria-label="Karen Score ${gb.score} of 100, in the ${gb.label} band`));
  assert.equal((meter.match(/class="km-seg(?: is-on)?"/g) || []).length, 5);
  assert.equal((meter.match(/km-seg is-on/g) || []).length, 1);
  assert.match(meter, new RegExp(`class="km-pin" style="left:${gb.score}%"`));
  const u = runModelPage("?m=bytedance");
  assert.match(u.els.model.innerHTML, /class="kmeter is-empty" role="img" aria-label="No Karen Score yet"/);
  assert.doesNotMatch(u.els.model.innerHTML, /km-pin|km-seg is-on/);
});

test("QA-46: podium leads with a larger No. 1 card tinted by its band colour", () => {
  const { els, BOARD } = runIndexPage();
  const pods = [...els.podium.innerHTML.matchAll(/<a class="pod" [^>]*style="--pod-c:([^"]+)"/g)].map(m => m[1]);
  assert.equal(pods.length, 3);
  assert.equal(pods[0], `var(--${BAND_OF_LABEL[BOARD[0].label]})`);
  const css = read("site.css");
  assert.match(css, /\.podium\{[^}]*grid-template-columns:minmax\(0,1\.3fr\) repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.pod:first-child\{[^}]*var\(--pod-c/);
  assert.match(css, /\.pod:first-child \.score\{font-size:5\.75rem\}/, "No. 1 score reuses the h1 size so the page keeps 8 font sizes");
});

test("QA-47: on phones the divergence track and profile bars take a full row instead of a squeezed middle column", () => {
  const css = read("site.css");
  const start = css.indexOf("@media (max-width:760px){");
  assert.ok(start >= 0, "site.css must keep the 760px phone block");
  const phone = css.slice(start, css.indexOf("@media", start + 10));
  assert.match(phone, /\.drow\{grid-template-columns:minmax\(0,1fr\) auto;/);
  assert.match(phone, /\.drow \.dtrack\{grid-column:1\/-1;grid-row:2\}/);
  assert.match(phone, /\.prow-card \.ptot\{grid-column:2;grid-row:1\}/);
});

test("QA-48: the leaderboard table comes right after the Top 3 podium, before the at-a-glance charts", () => {
  const html = read("index.html");
  const order = ["h-top", "h-board", "h-visuals", "h-cov", "h-models"].map(id => html.indexOf(`<section aria-labelledby="${id}"`));
  order.forEach((pos, i) => assert.ok(pos > 0, `section ${i} missing`));
  assert.deepEqual([...order].sort((a, b) => a - b), order, "sections must read podium, leaderboard, at a glance, coverage, models");
  assert.match(html, /class="skip-link" href="#h-board"/, "the skip link still targets the leaderboard");
});

test("QA-49: a model page shows its own score math and benchmark coverage before the field comparison charts", () => {
  for (const slug of ["anthropic", "meta"]) {
    const html = runModelPage(`?m=${slug}`).els.model.innerHTML;
    const pos = ['class="mswitch"', 'id="m-calc"', 'id="m-cov"', 'id="h-field"', 'id="h-ev"', 'class="mnav"'].map(s => html.indexOf(s));
    pos.forEach(p => assert.ok(p > 0, `?m=${slug} is missing a section`));
    assert.deepEqual([...pos].sort((a, b) => a - b), pos, `?m=${slug} must read switcher, score math, coverage, field charts, evidence, prev/next`);
  }
});

test("QA-50: back to the board lands on the model's own row, highlighted, with the sort kept", () => {
  const { els, BOARD } = runIndexPage();
  for (const b of BOARD) assert.match(els.rows.innerHTML, new RegExp(`<tr id="row-${b.slug}"`), `row id missing for ${b.slug}`);
  const mp = runModelPage("?m=tencent");
  assert.equal(mp.els.back.href, "./#row-tencent");
  assert.equal(mp.els["back-foot"].href, "./#row-tencent", "the footer link lands on the row too");
  assert.match(read("model.html"), /<a href="\.\/" id="back-foot">All 10 models<\/a>/);
  assert.equal(runModelPage("?m=nope").els.back.href, "./", "the not-found page keeps the plain board link");
  const css = read("site.css");
  assert.match(css, /#rows tr\{scroll-margin-top:35vh\}/, "the row lands a third of the way down, with rows above it in view");
  assert.match(css, /#rows tr:target td\{background:/, "the landed row is highlighted");
});

test("QA-51: a part no model has data for yet cannot be sorted and says why, derived from BOARD", () => {
  const { ths, BOARD } = runIndexPage();
  const empty = ["overRefusal", "preachiness", "condescension"].filter(p => BOARD.every(b => b.parts[p] == null));
  assert.ok(empty.includes("condescension"), "fixture: no model has condescension data yet");
  for (const th of ths) {
    const isEmpty = empty.includes(th.dataset.sort);
    assert.equal(!!th.btn.disabled, isEmpty, `${th.dataset.sort} disabled should be ${isEmpty}`);
    if (isEmpty) assert.match(th.btn.innerHTML, /<span class="nodata">no data yet<\/span>/);
  }
  const forced = runIndexPage("?sort=condescension&dir=asc");
  assert.match(forced.els.rows.innerHTML, /^[\s\S]*?Gemini 4 Carbon[\s\S]*?Claude Fable 5\.2/, "a stale ?sort=condescension link falls back to the Karen Score order");
  assert.equal(forced.ths.find(t => t.dataset.sort === "score").attrs["aria-sort"], "descending");
  assert.match(read("app.js"), /EMPTY_PARTS=new Set\(Object\.keys\(PART_NAMES\)\.filter\(p=>BOARD\.every/, "the rule comes from the data, so the column sorts again once data arrives");
  assert.match(read("site.css"), /\.sortbtn:disabled\{cursor:default;/);
});

test("QA-52: the share card (og-template.html) colours every score by its label band and shows all 5 bands", () => {
  const og = read("scripts/og-template.html");
  const root = read("site.css").match(/:root\{[^}]*\}/)[0];
  const bands = ["calm", "fussy", "warm", "manager", "hot"].map(t => root.match(new RegExp(`--${t}:(#[0-9a-f]{6})`))[1]);
  const rows = [...og.matchAll(/<i style="width:\d+%;background:(#[0-9a-f]{6})"><\/i><\/span><span class="sc" style="color:(#[0-9a-f]{6})">(\d+)<\/span>/g)];
  assert.ok(rows.length >= 5, "the card lists the scored models");
  for (const [, barC, numC, s] of rows) {
    const want = bands[Math.min(4, Math.floor(Number(s) / 20))];
    assert.equal(barC, want, `bar for score ${s}`);
    assert.equal(numC, want, `number for score ${s}`);
  }
  const legend = og.match(/<div class="bands"[\s\S]*?<\/div>\s*<\/div>/)?.[0] || "";
  assert.deepEqual([...legend.matchAll(/background:(#[0-9a-f]{6})/g)].map(m => m[1]), bands, "legend shows the 5 bands in order");
  assert.deepEqual([...legend.matchAll(/<span>(\d+) /g)].map(m => Number(m[1])), [0, 20, 40, 60, 80]);
  for (const page of ["index.html", "model.html"]) {
    const html = read(page);
    const alt = html.match(/<meta property="og:image:alt" content="([^"]+)">/)?.[1] || "";
    assert.match(alt, /from 0 \(chill\) to 100 \(full Karen\)/, `${page}: the image alt says what the card shows`);
    assert.ok(html.includes(`<meta name="twitter:image:alt" content="${alt}">`), `${page}: X/Twitter gets the same alt text`);
  }
});

test("QA-53: an unranked model page says 'not ranked yet' in its title and share text, and the field note counts from the data", () => {
  const meta = runModelPage("?m=meta");
  const mb = meta.BOARD.find(b => b.slug === "meta");
  const n = (mb.calc || []).length;
  assert.equal(meta.doc.title, `${mb.model} · Not ranked yet · LLM Karen Leaderboard`);
  assert.equal(meta.els["og-title"].content, meta.doc.title);
  assert.equal(meta.els["og-desc"].content, `${mb.model} (Meta): not ranked yet, ${n} of the 2 public benchmarks needed to rank. Every measurement found so far, with its source.`);
  for (const id of ["og-desc", "tw-desc", "m-desc"]) assert.doesNotMatch(meta.els[id].content, /Karen Score –/);
  const g = runModelPage("?m=google");
  assert.equal(g.doc.title, "Gemini 4 Carbon · Karen Score 47 · LLM Karen Leaderboard", "scored pages keep their score in the title");
  const { ctx, BOARD } = loadRender("this.divergenceChart=divergenceChart;");
  const five = [...BOARD.filter(b => b.score != null).slice(0, 5), BOARD.find(b => b.slug === "meta")];
  ctx.MIN_BENCHMARKS = 3;
  const note = ctx.divergenceChart(five, "meta");
  assert.match(note, /needs at least 3 benchmarks\); here is how the 5 scored flagships split/);
});

test("QA-54: At a glance keeps the tier list and profile open and folds the 2 charts that repeat the ranking into a closed <details>", () => {
  const { els } = runIndexPage();
  const html = els["v-chart"].innerHTML;
  const fold = html.indexOf('<details class="chart-fold">');
  assert.ok(fold > 0, "the fold follows the profile chart");
  assert.ok(html.indexOf("Refusals vs. lecturing profile") < fold, "the profile chart stays open, before the fold");
  assert.doesNotMatch(html, /<details class="chart-fold" open/, "closed by default");
  const inside = html.slice(fold);
  assert.match(inside, /<summary[^>]*>[\s\S]*Show both charts[\s\S]*<\/summary>/);
  assert.ok(inside.includes('class="vchart"') && inside.includes('class="dchart"'), "score readout and average split live inside the fold");
  assert.match(els["v-chart"].innerHTML, /Meta \(1\/2\)/, "nothing is removed: unranked chips still render");
  assert.match(read("site.css"), /\.chart-fold>summary\{[^}]*min-height:44px/);
  assert.match(read("DESIGN.md"), /folded/);
});

// Model page with live event wiring: listener capture, a history that writes back into location, chips as stubs.
const runModelPageLive = (search, hash = "") => {
  const { BOARD, ASOF, WEIGHTS, MIN_BENCHMARKS } = loadData();
  const on = {};
  const live = name => ({ addEventListener: (type, fn) => { on[`${name}:${type}`] = fn; } });
  const chips = [];
  const els = {
    upd: {}, "m-name": {}, "m-org": {}, model: {}, "ev-q": { value: "" }, "ev-count": {}, "ev-clear": {},
    "ev-filter": { ...live("bar"), querySelectorAll: sel => (sel === "[data-ev-key]" ? chips : []) },
    "ev-list": live("list"), "m-jumps": live("jumps"),
  };
  const location = { pathname: "/model.html", search, hash };
  const urls = [];
  const history = { state: null, replaceState(_s, _t, url) { urls.push(url); const u = new URL(url, "https://x.test"); location.search = u.search; location.hash = u.hash; } };
  const links = [];
  const document = { title: "", getElementById: id => els[id] || (els[id] = {}), querySelectorAll: sel => (sel === 'a[href^="model.html?"]' ? links : []) };
  // The chip stubs mirror the first render's buttons, so the test can read their pressed, disabled and count state;
  // the link stubs mirror its links to model pages (previous/next, switcher, charts), so the test can read their hrefs.
  const seedChips = () => {
    for (const m of (els.model.innerHTML || "").matchAll(/data-ev-key="(\w+)" data-ev-val="(\w+)" aria-pressed="(\w+)"/g)) {
      const small = { textContent: "" }, attrs = { "aria-pressed": m[3] };
      chips.push({ dataset: { evKey: m[1], evVal: m[2] }, disabled: false, attrs, setAttribute(n, v) { attrs[n] = v; }, querySelector: () => small, small });
    }
    for (const m of (els.model.innerHTML || "").matchAll(/<a class="([^"]*)" href="(model\.html\?[^"]*)"/g)) {
      const a = { cls: m[1], href: m[2], getAttribute: () => a.href, setAttribute(_n, v) { a.href = v; } };
      links.push(a);
    }
  };
  const ctx = { BOARD, ASOF, WEIGHTS, MIN_BENCHMARKS, URLSearchParams, location, history, document, seedChips, setTimeout: fn => fn(), clearTimeout() {} };
  vm.createContext(ctx);
  const src = read("render.js") + "\n" + read("model.js");
  assert.ok(src.includes("\nwireEvidenceFilter();"), "model.js wires the filter after the first render");
  vm.runInContext(src.replace("\nwireEvidenceFilter();", "\nseedChips();wireEvidenceFilter();"), ctx);
  const chip = (key, val) => chips.find(c => c.dataset.evKey === key && c.dataset.evVal === val);
  const clickChip = (key, val) => on["bar:click"]({ target: { closest: sel => (sel === "[data-ev-key]" ? chip(key, val) : null) } });
  const clickClear = () => on["bar:click"]({ target: { closest: sel => (sel === "[data-ev-clear]" ? {} : null) } });
  const type = value => on["bar:input"]({ target: { id: "ev-q", value } });
  return { els, on, urls, location, BOARD, chip, clickChip, clickClear, type, links };
};
const loadEv = () => loadRender("this.evItems=evItems;this.evMatch=evMatch;this.evCounts=evCounts;this.evParse=evParse;this.evSearch=evSearch;this.evidence=evidence;this.EV_TYPES=EV_TYPES;");

test("QA-55: the evidence filter narrows a model's items by part, source type and every search word, with counts per chip", () => {
  const { ctx, BOARD } = loadEv();
  const none = { part: "", type: "", q: "" };
  assert.deepEqual(Object.keys(ctx.EV_TYPES), ["benchmark", "self", "incident"], "source types are the 3 evidence groups the data has");
  for (const b of BOARD) {
    const items = ctx.evItems(b);
    assert.equal(items.length, b.meas.length + b.self.length + b.incidents.length, `${b.slug}: every measurement, self-reported number and incident is 1 item`);
    assert.equal(ctx.evCounts(items, none).shown, items.length, "no filter shows everything");
    for (const p of ["overRefusal", "preachiness", "condescension"]) {
      const c = ctx.evCounts(items, { ...none, part: p });
      assert.equal(c.shown, b.meas.filter(m => m.part === p).length, `${b.slug} ${p}: only that part's measurements`);
      assert.equal(c.type.self + c.type.incident, 0, "self-reported numbers and incidents have no part, so a part filter leaves them out");
      assert.equal(c.part[p], c.shown, "a chip's count is what picking it shows");
    }
    assert.equal(ctx.evCounts(items, { ...none, type: "self" }).shown, b.self.length, `${b.slug}: Self-reported shows the self-reported numbers`);
  }
  const anth = BOARD.find(b => b.slug === "anthropic");
  const items = ctx.evItems(anth);
  const name = anth.meas[0].benchmark;
  const hits = items.filter(it => ctx.evMatch(it, { ...none, q: name.toUpperCase() }));
  assert.ok(hits.length >= anth.meas.filter(m => m.benchmark === name).length, "search ignores case and finds every measurement of a benchmark");
  const two = `${name} ${anth.meas[0].tested.split(/[\s;]+/)[0]}`;
  const both = items.filter(it => ctx.evMatch(it, { ...none, q: two }));
  assert.ok(both.length > 0 && both.every(it => it.text.toLowerCase().includes(name.toLowerCase())), "several words must all match");
  assert.equal(ctx.evCounts(items, { ...none, q: "zz-no-such-evidence" }).shown, 0);
  const host = new URL(anth.self[0].source).hostname.replace(/^www\./, "");
  assert.ok(items.some(it => it.type === "self" && ctx.evMatch(it, { ...none, q: host })), "search reads the source's site");
});

test("QA-56: the evidence filter round-trips through the address and keeps m, sort and dir; back links drop it", () => {
  const { ctx } = loadEv();
  ctx.URLSearchParams = URLSearchParams;
  const base = "?m=anthropic&sort=pop&dir=asc";
  for (const f of [{ part: "preachiness", type: "", score: "", q: "" }, { part: "", type: "self", score: "", q: "" }, { part: "", type: "", score: "in", q: "" },
    { part: "overRefusal", type: "benchmark", score: "out", q: "a&b=c ü" }, { part: "", type: "", score: "", q: "" }]) {
    const s = ctx.evSearch(base, f);
    const p = new URLSearchParams(s);
    assert.equal(p.get("m"), "anthropic");
    assert.equal(p.get("sort"), "pop");
    assert.equal(p.get("dir"), "asc");
    assert.deepEqual({ ...ctx.evParse(s) }, f, `round trip of ${JSON.stringify(f)} via ${s}`);
    for (const k of ["part", "type", "score", "q"]) assert.equal(p.has(k), !!f[k], `${k} is written only when set`);
  }
  assert.equal(ctx.evSearch(base, { part: "", type: "", q: "  " }), base, "no filter leaves the address as it was");
  assert.deepEqual({ ...ctx.evParse("?m=google&part=nope&type=rumour&score=maybe&q=%20hi%20") }, { part: "", type: "", score: "", q: "hi" }, "unknown values are dropped, the search is trimmed");
  assert.equal(ctx.evParse(`?q=${"x".repeat(150)}`).q.length, 100, "the search is capped at 100 characters");

  const shared = runModelPage("?m=anthropic&sort=pop&dir=asc&part=preachiness&q=refus");
  const loaded = shared.els.model.innerHTML;
  assert.match(loaded, /data-ev-key="part" data-ev-val="preachiness" aria-pressed="true"/, "a shared link opens with its chip pressed");
  assert.match(loaded, /id="ev-q" value="refus"/, "and its search filled in");
  assert.equal(shared.els.back.href, "./?sort=pop&dir=asc#row-anthropic", "the back link still lands on the row with the sort kept");
  assert.equal(shared.els["back-foot"].href, "./?sort=pop&dir=asc#row-anthropic", "so does the footer link");
  assert.match(loaded, /href="model\.html\?m=tencent&sort=pop&dir=asc&part=preachiness&q=refus"/, "links to other models carry the filter (QA-60)");
});

test("QA-57: a model page shows the filter bar, a count, an empty state with Clear filters, and the full list when unfiltered", () => {
  const { ctx, BOARD } = loadEv();
  const anth = BOARD.find(b => b.slug === "anthropic");
  const total = anth.meas.length + anth.self.length + anth.incidents.length;
  const plain = runModelPage("?m=anthropic").els.model.innerHTML;
  assert.match(plain, /<div class="evf" id="ev-filter" role="search" aria-label="Filter the evidence">/);
  assert.match(plain, /<section aria-labelledby="h-ev" aria-live="off">/, "re-rendering the list does not re-announce it; only the count speaks");
  assert.match(plain, /<input type="search" class="evf-q" id="ev-q" value=""/);
  assert.ok(plain.includes(`<p class="evf-count" id="ev-count" aria-live="polite"><b>${total}</b> of ${total} items</p>`), "count reads N of N");
  assert.match(plain, /id="ev-clear" data-ev-clear hidden>Clear filters</, "Clear filters hides while nothing is filtered");
  assert.equal((plain.match(/class="uchip evf-chip"/g) || []).length, 8, "3 part chips, 3 source chips and 2 score chips");
  assert.ok(plain.includes(`<div class="detail mdetail" id="ev-list">${ctx.evidence(anth)}</div>`), "unfiltered, the list is the same as before");
  assert.ok(plain.indexOf('id="ev-filter"') > plain.indexOf('id="h-ev"') && plain.indexOf('id="ev-filter"') < plain.indexOf('id="ev-list"'), "the bar sits between the Evidence heading and the list");

  const lect = runModelPage("?m=anthropic&part=preachiness").els.model.innerHTML;
  const n = anth.meas.filter(m => m.part === "preachiness").length;
  assert.ok(lect.includes(`<b>${n}</b> of ${total} items`));
  assert.match(lect, /id="ev-clear" data-ev-clear>Clear filters</);
  assert.match(lect, /<div id="m-self" hidden>/, "hidden groups keep their anchors for the header pills");
  assert.match(lect, /<div id="m-inc" hidden>/);
  assert.doesNotMatch(lect, /<h3>Refusals /, "other parts are left out");
  assert.match(lect, /data-ev-val="self" aria-pressed="false" disabled>/, "a chip that would show nothing is disabled");

  const refusals = runModelPage("?m=anthropic&part=overRefusal").els.model.innerHTML;
  const tags = (refusals.match(/tag tag-scored/g) || []).length;
  assert.equal(tags, anth.calc.filter(c => c.part === "overRefusal").length, "the in-score tags stay on the same rows when filtered");

  const empty = runModelPage("?m=anthropic&q=zz-no-such-evidence").els.model.innerHTML;
  assert.match(empty, /<div class="empty ev-empty" role="status"><p>No evidence matches these filters\.<\/p><button type="button" class="reset-sort" data-ev-clear>Clear filters<\/button><\/div>/);
  assert.ok(empty.includes(`<b>0</b> of ${total} items`));

  const bare = BOARD.filter(x => !x.meas.length && !x.self.length && !x.incidents.length);
  assert.ok(bare.length > 0, "fixture: some models have no evidence yet");
  for (const b of bare) assert.doesNotMatch(runModelPage(`?m=${b.slug}`).els.model.innerHTML, /id="ev-filter"/, `${b.slug} has no evidence, so no filter`);
  const css = read("site.css");
  assert.match(css, /\.evf-chip\[aria-pressed="true"\]\{[^}]*var\(--accent\)/, "pressed chips use the accent, like the current model chip");
  assert.match(css, /@media \(max-width:720px\)\{[\s\S]*\.evf-q\{min-height:44px\}/, "44px search box on phones");
  assert.match(css, /\.reset-sort\[hidden\]\{display:none\}/);
});

test("QA-58: picking a chip, typing and Clear filters update the list, count, chips and address in place", () => {
  const pg = runModelPageLive("?m=anthropic&sort=pop&dir=asc", "#h-ev");
  const anth = pg.BOARD.find(b => b.slug === "anthropic");
  const total = anth.meas.length + anth.self.length + anth.incidents.length;
  assert.equal(pg.chip("part", "preachiness").attrs["aria-pressed"], "false");

  pg.clickChip("part", "preachiness");
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&sort=pop&dir=asc&part=preachiness#h-ev", "replaceState keeps m, sort, dir and the hash");
  const n = anth.meas.filter(m => m.part === "preachiness").length;
  assert.equal(pg.els["ev-count"].innerHTML, `<b>${n}</b> of ${total} items`);
  assert.doesNotMatch(pg.els["ev-list"].innerHTML, /<h3>Refusals /);
  assert.equal(pg.chip("part", "preachiness").attrs["aria-pressed"], "true");
  assert.equal(pg.chip("type", "self").disabled, true, "Self-reported has nothing under a part filter");
  assert.equal(pg.chip("type", "self").small.textContent, "0");
  assert.equal(pg.els["ev-clear"].hidden, false);

  pg.type("  ");
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&sort=pop&dir=asc&part=preachiness#h-ev", "a blank search is not written");
  pg.type("zz-no-such-evidence");
  assert.match(pg.urls.at(-1), /&part=preachiness&q=zz-no-such-evidence#h-ev$/);
  assert.match(pg.els["ev-list"].innerHTML, /No evidence matches these filters\./);

  pg.clickClear();
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&sort=pop&dir=asc#h-ev", "Clear filters returns the original address");
  assert.equal(pg.els["ev-q"].value, "");
  assert.equal(pg.els["ev-count"].innerHTML, `<b>${total}</b> of ${total} items`);
  assert.equal(pg.els["ev-clear"].hidden, true);

  pg.clickChip("type", "incident");
  pg.clickChip("type", "incident");
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&sort=pop&dir=asc#h-ev", "a pressed chip unpresses on a second click");

  pg.clickChip("part", "overRefusal");
  pg.els["m-self"] = { hidden: true };
  pg.on["jumps:click"]({ target: { closest: () => ({ getAttribute: () => "#m-self" }) } });
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&sort=pop&dir=asc#h-ev", "a header pill to a hidden group clears the filter so the jump lands");
  assert.match(read("model.js"), /history\.replaceState\(/, "the address is replaced, not pushed, so Back still leaves the page");
});

test("QA-59: arrows are drawn in CSS, never typed: no page file uses a character the self-hosted fonts lack (regression: fell back to Consolas and Segoe UI)", () => {
  // Every face's unicode-range in fonts.css; a character the page shows must be inside all of them (they share 1 range).
  const faces = [...read("fonts.css").matchAll(/unicode-range:([^;]+);/g)].map(m => m[1].split(",").map(r => {
    const [a, b = a] = r.trim().slice(2).split("-");
    return [parseInt(a, 16), parseInt(b, 16)];
  }));
  assert.ok(faces.length >= 5, "fonts.css declares every face's range");
  const covered = cp => faces.every(f => f.some(([a, b]) => cp >= a && cp <= b));
  const ARROWS = ["←", "→", "↕"];
  for (const f of ["index.html", "model.html", "app.js", "model.js", "render.js", "site.css", "data.js", "scripts/og-template.html"]) {
    const text = read(f);
    assert.deepEqual(ARROWS.filter(a => text.includes(a)).map(a => `U+${a.codePointAt(0).toString(16).toUpperCase()}`), [], `${f} types a left, right or up-down arrow`);
    const missing = [...new Set([...text].filter(ch => ch.codePointAt(0) > 0x7e && !covered(ch.codePointAt(0))))];
    assert.deepEqual(missing.map(ch => `U+${ch.codePointAt(0).toString(16).toUpperCase()}`), [], `${f} shows characters the fonts lack`);
  }
  const css = read("site.css");
  assert.match(css, /--arrow:url\("data:image\/svg\+xml,/, "the arrow is an inline shape, so the CSP's img-src 'self' data: allows it");
  assert.match(css, /--arrow-ud:url\("data:image\/svg\+xml,/);
  assert.match(css, /\.arrow-l::before,\.arrow-r::after\{content:"";display:inline-block;flex:none;width:1em;height:1em;[^}]*background:currentColor;[^}]*mask:var\(--arrow\)/, "1 shape in the link's colour, also inside plain text");
  assert.match(css, /\.arrow-l::before\{[^}]*transform:scaleX\(-1\)/, "back arrows point left");
  assert.match(css, /th\[aria-sort="none"\] \.arr::after\{content:"";[^}]*background:currentColor;[^}]*mask:var\(--arrow-ud\)/, "the unsorted column's up-down arrow is drawn too");
  // Every former arrow site carries the class, and screen readers still get what the arrow meant.
  assert.match(read("model.html"), /<a class="back arrow-l" id="back" href="\.\/"><span class="sr-only">Back to <\/span>All 10 models<\/a>/);
  const page = runModelPage("?m=anthropic").els.model.innerHTML;
  assert.match(page, /<span class="mn-dir arrow-l">Previous model<\/span>/);
  assert.match(page, /<span class="mn-dir arrow-r">Next model<\/span>/);
  assert.match(page, /<span class="arrow-l"><span class="sr-only">Left: <\/span>More chill<\/span> · <span class="arrow-r"><span class="sr-only">right: <\/span>More Karen<\/span>/, "the chart key still says which side is which");
  assert.match(runModelPage("?m=nope").els.model.innerHTML, /<a class="pagelink arrow-l" href="\.\/">See all 10 models on the leaderboard<\/a>/);
  const { els } = runIndexPage();
  assert.equal((els.podium.innerHTML.match(/<span class="pod-cta arrow-r">Full breakdown<\/span>/g) || []).length, 3);
  assert.match(els.cards.innerHTML, /<a class="pagelink arrow-r" href="model\.html\?m=google">Open the full page for Gemini 4 Carbon<\/a>/);
});

test("QA-60: the evidence filter goes with the reader to other models (previous/next, switcher, charts); the back links drop it", () => {
  const { ctx } = loadRender("this.evCarry=evCarry;");
  ctx.URLSearchParams = URLSearchParams;
  const f = { part: "preachiness", type: "benchmark", score: "in", q: `a&b "x" <y>` };
  const built = ctx.evCarry("model.html?m=xai&sort=aa&dir=asc", f);
  assert.equal(built, "model.html?m=xai&sort=aa&dir=asc&part=preachiness&type=benchmark&score=in&q=a%26b+%22x%22+%3Cy%3E", "m, sort and dir kept; the search is encoded");
  assert.doesNotMatch(built, /[ "<>]/, "nothing in the link can break out of its href attribute");
  assert.equal(ctx.evCarry(built, { part: "overRefusal", type: "", score: "", q: "" }), "model.html?m=xai&sort=aa&dir=asc&part=overRefusal", "a new filter replaces the old one");
  assert.equal(ctx.evCarry(built, null), "model.html?m=xai&sort=aa&dir=asc", "no filter takes it out");

  // A page opened with a filter: every link to a model page carries it; the back links do not.
  const search = "?m=anthropic&sort=pop&dir=asc&part=overRefusal&type=benchmark&score=in&q=globe";
  const mp = runModelPage(search);
  const html = mp.els.model.innerHTML;
  const hrefs = [...html.matchAll(/href="(model\.html\?[^"]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length >= 10 + 2, "switcher, previous/next and chart links");
  for (const h of hrefs) assert.match(h, /&sort=pop&dir=asc&part=overRefusal&type=benchmark&score=in&q=globe$/, h);
  for (const [cls, slug] of [["mnav-card", "google"], ["mnav-card is-next", "tencent"]]) assert.ok(html.includes(`<a class="${cls}" href="model.html?m=${slug}&sort=pop&dir=asc&part=overRefusal&type=benchmark&score=in&q=globe">`), `${cls} carries it`);
  assert.match(html, /<nav class="mswitch"[^>]*><a class="uchip" href="model\.html\?m=google&sort=pop&dir=asc&part=overRefusal&type=benchmark&score=in&q=globe"/, "the switcher carries it");
  assert.equal(mp.els.back.href, "./?sort=pop&dir=asc#row-anthropic");
  assert.equal(mp.els["back-foot"].href, "./?sort=pop&dir=asc#row-anthropic");

  // The board never adds a filter to its links, even with one in its address.
  const board = runIndexPage("?sort=aa&dir=asc&part=preachiness");
  assert.doesNotMatch(board.els.rows.innerHTML + board.els.podium.innerHTML + board.els.cards.innerHTML, /part=/);

  // A model with no evidence shows no filter and no dead-end empty state, but passes the filter on to the next model.
  const bare = runModelPage("?m=character-ai&part=preachiness").els.model.innerHTML;
  assert.doesNotMatch(bare, /id="ev-filter"|No evidence matches/);
  assert.match(bare, /<a class="mnav-card is-next" href="model\.html\?m=bytedance&part=preachiness">/);

  // Picking a chip, typing and Clear filters rewrite the links at once.
  const pg = runModelPageLive("?m=anthropic&sort=pop&dir=asc");
  assert.ok(pg.links.length >= 12 && pg.links.every(a => !/part=|q=/.test(a.href)));
  pg.clickChip("part", "preachiness");
  pg.type("xs test");
  for (const a of pg.links) assert.match(a.href, /^model\.html\?m=[\w-]+&sort=pop&dir=asc&part=preachiness&q=xs\+test$/, a.href);
  assert.equal(pg.els.back.href, "./?sort=pop&dir=asc#row-anthropic", "the back link stays on the board row");
  pg.clickClear();
  for (const a of pg.links) assert.match(a.href, /^model\.html\?m=[\w-]+&sort=pop&dir=asc$/, a.href);
});

test("QA-61: In score / Not in score chips split a model's evidence by whether scripts/score.mjs used it, with live counts kept in the address", () => {
  const { ctx, BOARD } = loadRender("this.evItems=evItems;this.evCounts=evCounts;this.evInScore=evInScore;this.EV_SCORE=EV_SCORE;");
  assert.deepEqual({ ...ctx.EV_SCORE }, { in: "In score", out: "Not in score" });
  const none = { part: "", type: "", score: "", q: "" };
  for (const b of BOARD) {
    const items = ctx.evItems(b);
    const c = ctx.evCounts(items, none);
    assert.equal(c.score.in, b.calc.length, `${b.slug}: In score counts exactly its rows in the score math`);
    assert.equal(c.score.in + c.score.out, items.length, `${b.slug}: every item is in or out`);
    assert.ok(items.filter(it => it.type !== "benchmark").every(it => it.score === "out"), "self-reported numbers and incidents never count");
    assert.ok(b.meas.every((m, i) => !m.prev || !ctx.evInScore(b)[i]), "a previous version never counts");
  }
  const anth = BOARD.find(b => b.slug === "anthropic");
  const plain = runModelPage("?m=anthropic").els.model.innerHTML;
  const total = anth.meas.length + anth.self.length + anth.incidents.length;
  assert.match(plain, /<span class="evf-lbl" id="evf-score">Score<\/span><button type="button" class="uchip evf-chip" data-ev-key="score" data-ev-val="in" aria-pressed="false">In score <small>6<\/small><\/button><button type="button" class="uchip evf-chip" data-ev-key="score" data-ev-val="out" aria-pressed="false">Not in score <small>29<\/small><\/button>/);
  assert.equal(anth.calc.length + 29, total);
  const inList = runModelPage("?m=anthropic&score=in").els.model.innerHTML;
  assert.ok(inList.includes(`<b>${anth.calc.length}</b> of ${total} items`));
  const listOf = h => h.slice(h.indexOf('id="ev-list"'));
  assert.equal((listOf(inList).match(/<li>/g) || []).length, anth.calc.length, "only the measurements in the score show");
  assert.equal((listOf(inList).match(/tag tag-scored/g) || []).length, anth.calc.length, "each of them carries the in-score tag");
  const outList = listOf(runModelPage("?m=anthropic&score=out").els.model.innerHTML);
  assert.equal((outList.match(/tag tag-scored/g) || []).length, 0, "Not in score shows no in-score row");
  assert.equal((outList.match(/<li>/g) || []).length, total - anth.calc.length);
  const pg = runModelPageLive("?m=anthropic");
  pg.clickChip("score", "in");
  assert.equal(pg.urls.at(-1), "/model.html?m=anthropic&score=in");
  assert.equal(pg.chip("type", "self").small.textContent, "0", "counts follow: no self-reported number is in the score");
  assert.equal(pg.chip("score", "out").small.textContent, "29", "a chip's own group is not narrowed by itself");
});

test("QA-62: both pages name Solarity AI as author and end the footer with the brand row", () => {
  for (const f of ["index.html", "model.html"]) {
    const html = read(f);
    assert.match(html, /<meta name="author" content="Solarity AI">/, f);
    const foot = html.match(/<footer>([\s\S]*?)<\/footer>/)[1];
    // the brand lines sit on their own row after the data credits
    assert.match(foot, /<div class="fbrand">\s*<span>Made by <a href="https:\/\/solarityai\.com">Solarity AI<\/a>™<\/span>\s*<span>Always Better\.<\/span>/, `${f}: brand row`);
    assert.match(foot, /© 2026 Solarity AI LLC\. Solarity AI™ and the Solarity AI logo are trademarks of Solarity AI LLC\./, `${f}: copyright`);
    // the site deploys no LICENSE file, so the link is absolute
    assert.match(foot, /href="https:\/\/github\.com\/Solarity-AI\/llm-karen-leaderboard\/blob\/main\/LICENSE"/, `${f}: license link`);
    assert.match(foot, /<\/div>\s*$/, `${f}: the brand row is last`);
  }
  assert.doesNotMatch(read("index.html"), /Built by/, "the brand row replaces the old Built by credit");
  assert.match(read("site.css"), /\.fbrand\{[^}]*flex:1 1 100%[^}]*border-top:1px solid var\(--line\)/);
});

test("QA-63: the board's JSON-LD names Solarity AI LLC as publisher", () => {
  const ld = JSON.parse(read("index.html").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld["@context"], "https://schema.org");
  assert.equal(ld.url, "https://solarity-ai.github.io/llm-karen-leaderboard/");
  assert.deepEqual([ld.publisher["@type"], ld.publisher.name, ld.publisher.url], ["Organization", "Solarity AI LLC", "https://solarityai.com"]);
});

test("QA-64: the share image has a small corner Solarity AI mark clear of the data card; the social preview is 1280x640", () => {
  const og = read("scripts/og-template.html");
  assert.match(og, /<div class="brand"><img src="\.\.\/docs\/assets\/solarity-ai-mark\.png" alt="">by Solarity AI<\/div>/);
  // pinned in the top margin (the card starts below the 52 px body padding), 24 px tall
  assert.match(og, /\.brand\{position:absolute;top:14px;right:64px;/);
  assert.match(og, /\.brand img\{width:24px;height:24px\}/);
  const sp = readFileSync(new URL("../docs/assets/social-preview.png", import.meta.url));
  assert.deepEqual([sp.readUInt32BE(16), sp.readUInt32BE(20)], [1280, 640]);
  assert.match(read("scripts/social-preview-template.html"), /by Solarity AI/);
});

test("QA-65: a long unknown ?m= slug wraps inside the not-found page instead of widening it", () => {
  const { els } = runModelPage(`?m=${"x".repeat(300)}`);
  assert.match(els.model.innerHTML, /<p class="sub nf-sub"/, "the not-found sentence that echoes the slug must carry .nf-sub");
  assert.match(read("site.css"), /#m-org,\.nf-sub\{overflow-wrap:anywhere\}/, "both slug echoes must break anywhere");
});

test("QA-66: the no-data sort button's accessible name starts with its visible text (WCAG 2.5.3)", () => {
  const { ths } = runIndexPage();
  const btn = ths.find(t => t.dataset.sort === "condescension").btn;
  assert.equal(btn.disabled, true);
  assert.equal(btn.innerHTML, 'Condescension<span class="nodata">no data yet</span><span class="sr-only">, not sortable</span>');
  assert.doesNotMatch(read("app.js"), /"aria-label",`\$\{PART_NAMES/, "an aria-label must not reword the visible text");
  assert.deepEqual(btn.removed, ["aria-label"], "index.html's Sort by aria-label must be dropped, or it hides the visible text");
  assert.equal(ths.find(t => t.dataset.sort === "preachiness").btn.removed, undefined, "sortable buttons keep their name");
});

test("QA-67: model page headings descend 1 level at a time from the h1, scored and unscored", () => {
  for (const slug of ["google", "meta", "openai"]) {
    const { els } = runModelPage(`?m=${slug}`);
    let prev = 1;
    for (const [, l] of els.model.innerHTML.matchAll(/<h([1-6])\b/g)) {
      assert.ok(+l <= prev + 1, `${slug}: h${l} follows h${prev}`);
      prev = +l;
    }
  }
});

test("QA-68: the In score tag skips a non-numeric measurement, like scripts/score.mjs", () => {
  const { ctx } = loadRender("this.evInScore=evInScore;");
  const row = { part: "overRefusal", benchmark: "B", metric: "M", prev: false };
  const b = { calc: [{ part: "overRefusal", benchmark: "B", metric: "M" }], meas: [{ ...row, value: null }, { ...row, value: 12 }] };
  assert.deepEqual([...ctx.evInScore(b)], [false, true]);
});

test("QA-69: the No rank tier's range label keeps full opacity, so it stays at 4.5:1 or more in the light theme", () => {
  const css = read("site.css");
  assert.match(css, /\.tier-row\.is-unranked \.tier-rng\{opacity:1\}/, "the unranked range label must not fade the muted colour");
  const light = css.match(/@media \(prefers-color-scheme:light\)\{:root\{([^}]*)\}/)[1];
  const v = name => light.match(new RegExp(`--${name}:(#[0-9a-f]{6})`))[1];
  const lum = hex => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [a, b] = [lum(v("muted")), lum(v("surface-solid"))].sort((x, y) => y - x);
  assert.ok((a + 0.05) / (b + 0.05) >= 4.5, "muted text on the unranked tier head is under 4.5:1");
});

test("QA-70: no text-bearing rule in site.css fades text below 4.5:1 contrast with opacity < 1", () => {
  const css = read("site.css");
  const allowedLowOpacity = new Set([
    'th[aria-sort="none"] .arr::after',
    ".sortbtn:hover .arr::after",
    ".tier-rng",
  ]);
  const bad = [];
  for (const m of css.matchAll(/([^{}@]+)\{([^{}]*opacity\s*:\s*([^;}\s]+)[^{}]*)\}/g)) {
    const selector = m[1].trim();
    const val = Number.parseFloat(m[3]);
    if (Number.isFinite(val) && val < 1 && !allowedLowOpacity.has(selector)) {
      bad.push(`${selector} (opacity: ${m[3]})`);
    }
  }
  assert.deepEqual(bad, [], `text-fading opacity rules break 4.5:1 contrast: ${bad.join(", ")}`);
  const light = css.match(/@media \(prefers-color-scheme:light\)\{:root\{([^}]*)\}/)[1];
  const dark = css.match(/:root\{([^}]*)\}/)[1];
  const hexOf = (block, name) => block.match(new RegExp(`--${name}:(#[0-9a-f]{6})`))[1];
  const lum = hex => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (h1, h2) => {
    const [a, b] = [lum(h1), lum(h2)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  };
  for (const [theme, block] of [["dark", dark], ["light", light]]) {
    for (const fg of ["muted", "accent", "hot-ink"]) {
      for (const bg of ["bg", "bg2", "surface-solid"]) {
        const cr = ratio(hexOf(block, fg), hexOf(block, bg));
        assert.ok(cr >= 4.5, `${theme} --${fg} on --${bg} is ${cr.toFixed(2)}:1 (< 4.5:1)`);
      }
    }
  }
});
