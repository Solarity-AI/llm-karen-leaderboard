// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadData } from "./helpers.mjs";

const { SAMPLE, BOARD, ASOF } = loadData();
const db = JSON.parse(readFileSync(new URL("../data/models.json", import.meta.url), "utf8"));

test("the board has exactly 10 models, most Karen first", () => {
  assert.equal(BOARD.length, 10);
  const s = BOARD.map(b => b.score ?? -1);
  assert.deepEqual(s, [...s].sort((a, b) => b - a));
});

test("data.js matches data/models.json (sample flag and date)", () => {
  assert.equal(SAMPLE, !!db.sample);
  assert.equal(ASOF, db.asOf);
});

test("every shown measurement has a https source", () => {
  for (const b of BOARD) for (const m of b.meas) assert.match(m.source, /^https:\/\//, `${b.company} ${m.benchmark}`);
});

test("the page shows a sample banner that app.js turns on for sample data", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(html, /id="sample"[^>]*hidden/);
  assert.match(app, /getElementById\("sample"\)\.hidden=!SAMPLE/);
});

test("every model has a unique, URL-safe page slug", () => {
  const slugs = BOARD.map(b => b.slug);
  assert.equal(new Set(slugs).size, BOARD.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("the podium, table and cards link to each model's page", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.equal((app.match(/href="\$\{modelHref\(b\)\}"/g) || []).length, 3);
});

// Runs the shared renderer on the real board, as the model page does.
const renderer = () => {
  const ctx = { BOARD, WEIGHTS: loadData().WEIGHTS, MIN_BENCHMARKS: loadData().MIN_BENCHMARKS };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../render.js", import.meta.url), "utf8") + ";this.calcBlock=calcBlock;this.evidence=evidence;", ctx);
  return ctx;
};

test("a model with too few benchmarks explains why it has no score (never '= null')", () => {
  const { calcBlock } = renderer();
  for (const b of BOARD) {
    const html = calcBlock(b);
    assert.doesNotMatch(html, /= null|undefined|NaN/, b.company);
    if (b.score == null && b.calc.length) assert.match(html, /needs at least 2/, b.company);
  }
});

test("the evidence block lists every measurement of the model", () => {
  const { evidence } = renderer();
  for (const b of BOARD) assert.equal((evidence(b).match(/<li><b>/g) || []).length, b.meas.length, b.company);
});
