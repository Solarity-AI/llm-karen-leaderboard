// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, toDb, extractJson } from "../scripts/ingest.mjs";
import { report } from "./helpers.mjs";

test("a valid report passes and keeps the top 10, the rest as spares", () => {
  const r = report(12);
  assert.deepEqual(validate(r), []);
  const db = toDb(r);
  assert.equal(db.sample, false);
  assert.equal(db.companies.length, 10);
  assert.deepEqual(db.spares.map(s => s.rank), [11, 12]);
});

test("a number without a source link is refused", () => {
  const r = report();
  delete r.companies[3].karen.overRefusal[0].source;
  assert.ok(validate(r).some(e => /Lab 4.*no https source/.test(e)));
});

test("a number without an accessed date is refused", () => {
  const r = report();
  r.companies[0].popularity.monthlyWebVisitsM.accessed = "last week";
  assert.ok(validate(r).some(e => /accessed date/.test(e)));
});

test("a measurement must name the exact model version tested", () => {
  const r = report();
  delete r.companies[1].karen.overRefusal[0].modelTested;
  assert.ok(validate(r).some(e => /modelTested/.test(e)));
});

test("null values need no source (not found is allowed)", () => {
  const r = report();
  r.companies[0].popularity.activeUsersM = { value: null, source: null, accessed: null };
  assert.deepEqual(validate(r), []);
});

test("fewer than 10 companies or ranks out of order are refused", () => {
  assert.ok(validate(report(9)).some(e => /at least 10/.test(e)));
  const r = report();
  r.companies[4].rank = 7;
  assert.ok(validate(r).some(e => /rank must be 5/.test(e)));
});

test("an incident needs a source link", () => {
  const r = report();
  r.companies[0].karen.incidents = [{ date: "2026-09", summary: "x" }];
  assert.ok(validate(r).some(e => /incident needs/.test(e)));
});

test("the last json block of a Markdown report is read", () => {
  const md = "# Report\n```json\n{\"a\":1}\n```\ntext\n```json\n{\"a\":2}\n```\n";
  assert.deepEqual(extractJson(md), { a: 2 });
});

test("TC-99: a null company, measurement or incident is listed as a problem, not a crash", () => {
  const r = report(12);
  r.companies[0].karen.overRefusal.push(null);
  r.companies[0].karen.incidents = [null];
  r.companies[1] = null;
  const errs = validate(r);
  assert.ok(errs.some(e => /companies\[1\]: must be an object/.test(e)), errs.join("\n"));
  assert.ok(errs.some(e => /karen\.overRefusal\[\d+\]: must be an object/.test(e)), errs.join("\n"));
  assert.ok(errs.some(e => /karen\.incidents\[0\]: must be an object/.test(e)), errs.join("\n"));  r.companies[2].karen.preachiness = "none";
  r.companies[3].karen.incidents = {};
  const more = validate(r);
  assert.ok(more.some(e => /companies\[2\].*karen\.preachiness: must be a list/.test(e)), more.join("\n"));
  assert.ok(more.some(e => /companies\[3\].*karen\.incidents: must be a list/.test(e)), more.join("\n"));
});
