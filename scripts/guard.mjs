// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Refuses to publish sample data. The Site workflow runs this before every deploy. Run: npm run guard
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Why this data must not go live, or null when it may. */
export function blockReason(db) {
  if (db.sample) return "data/models.json is sample data (sample: true). Load the research report with npm run ingest first.";
  if (!Array.isArray(db.companies) || db.companies.length !== 10) return "the board needs exactly 10 companies.";
  if (db.companies.some(c => /^sample /i.test(c.company || ""))) return "a company is still named \"Sample …\".";
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const why = blockReason(JSON.parse(readFileSync(new URL("../data/models.json", import.meta.url), "utf8")));
  if (why) { console.error(`❌ Not publishing: ${why}`); process.exit(1); }
  console.log("✅ Real data: OK to publish.");
}
