// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blockReason } from "../scripts/guard.mjs";
import { toDb } from "../scripts/ingest.mjs";
import { report } from "./helpers.mjs";

test("sample data is never published", () => {
  assert.match(blockReason({ sample: true, companies: [] }), /sample data/);
});

test("a company still named Sample is never published", () => {
  const db = toDb(report(10));
  db.companies[0].company = "Sample Lab A";
  assert.match(blockReason(db), /Sample/);
});

test("real, ingested data may be published", () => {
  assert.equal(blockReason(toDb(report(10))), null);
});

test("the Site workflow runs the guard before it deploys", () => {
  const wf = readFileSync(new URL("../.github/workflows/site.yml", import.meta.url), "utf8");
  const g = wf.indexOf("npm run guard");
  assert.ok(g > -1 && g < wf.indexOf("deploy-pages"));
});
