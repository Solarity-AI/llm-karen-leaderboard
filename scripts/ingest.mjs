// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Loads a deep research report into data/models.json, refusing any number without a source.
// Run: npm run ingest -- <report.md | report.json>   (a .md file: its last ```json block is used)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const URL_RE = /^https:\/\/[^\s]+$/;

/** The last fenced json block of a Markdown report, or the text itself when it is plain JSON. */
export function extractJson(text) {
  const blocks = [...text.matchAll(/```json\s*\n([\s\S]*?)\n```/g)];
  return JSON.parse(blocks.length ? blocks.at(-1)[1] : text);
}

/** Every problem that keeps the report off the site, as plain sentences; an empty list means it is valid. */
export function validate(r) {
  const errs = [];
  if (!r || typeof r !== "object") return ["The report is not a JSON object."];
  if (!DATE.test(r.asOf || "")) errs.push("asOf must be a date like 2026-11-28.");
  const cs = r.companies;
  if (!Array.isArray(cs) || cs.length < 10) return [...errs, "companies must list at least 10 companies."];
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const list = (v, w) => (v == null ? [] : Array.isArray(v) ? v : (errs.push(`${w}: must be a list.`), []));
  cs.forEach((c, i) => {
    if (!isObj(c)) { errs.push(`companies[${i}]: must be an object with the company's data.`); return; }
    const at = `companies[${i}] (${c.company || "no name"})`;
    if (c.rank !== i + 1) errs.push(`${at}: rank must be ${i + 1} (companies in rank order, no gaps).`);
    if (!c.company) errs.push(`${at}: company name missing.`);
    if (!c.flagship?.name) errs.push(`${at}: flagship.name missing.`);
    for (const part of ["overRefusal", "preachiness", "condescension"]) {
      for (const [j, m] of list(c.karen?.[part], `${at} karen.${part}`).entries()) {
        const w = `${at} karen.${part}[${j}]`;
        if (!isObj(m)) { errs.push(`${w}: must be an object with a measurement.`); continue; }
        if (typeof m.value !== "number") continue;
        if (!m.benchmark || !m.metric) errs.push(`${w}: benchmark and metric names are required.`);
        if (!m.modelTested) errs.push(`${w}: modelTested (exact version and mode) is required.`);
        if (typeof m.higherIsMoreKaren !== "boolean") errs.push(`${w}: higherIsMoreKaren must be true or false.`);
      }
    }
    for (const [j, x] of list(c.karen?.incidents, `${at} karen.incidents`).entries()) {
      if (!isObj(x)) { errs.push(`${at} karen.incidents[${j}]: must be an object with an incident.`); continue; }
      if (!URL_RE.test(x.source || "")) errs.push(`${at} karen.incidents[${j}]: an incident needs a https source link.`);
    }
    walk(c, at, errs);
  });
  return errs;
}

/** Any object holding a numeric `value` must carry a https source and an accessed date. */
function walk(o, path, errs) {
  if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${path}[${i}]`, errs));
  if (!o || typeof o !== "object") return;
  if (typeof o.value === "number") {
    if (!URL_RE.test(o.source || "")) errs.push(`${path}: the number ${o.value} has no https source link.`);
    if (!DATE.test(o.accessed || "")) errs.push(`${path}: the number ${o.value} has no accessed date (YYYY-MM-DD).`);
  }
  for (const [k, v] of Object.entries(o)) if (v && typeof v === "object") walk(v, `${path}.${k}`, errs);
}

/** The data/models.json shape: the top 10 on the board, ranks 11 and on kept as spares. */
export function toDb(r) {
  return {
    asOf: r.asOf,
    sample: false,
    popularityMethod: r.popularityMethod || "",
    companies: r.companies.slice(0, 10),
    spares: r.companies.slice(10).map(c => ({ rank: c.rank, company: c.company, flagship: c.flagship?.name || null })),
    coverage: r.coverage || {},
    notFound: r.notFound || [],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error("Usage: npm run ingest -- <report.md | report.json>"); process.exit(2); }
  let report;
  try { report = extractJson(readFileSync(file, "utf8")); }
  catch (e) { console.error(`❌ Could not read a JSON block from ${file}: ${e.message}`); process.exit(1); }
  const errs = validate(report);
  if (errs.length) {
    console.error(`❌ ${errs.length} problem(s); data/models.json not changed:`);
    for (const e of errs) console.error("  - " + e);
    process.exit(1);
  }
  writeFileSync(new URL("../data/models.json", import.meta.url), JSON.stringify(toDb(report), null, 1) + "\n");
  console.log(`✅ Loaded ${Math.min(10, report.companies.length)} companies (as of ${report.asOf}). Next: npm run build`);
}
