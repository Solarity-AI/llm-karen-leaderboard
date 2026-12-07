// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { readFileSync } from "node:fs";
import vm from "node:vm";
/** Runs data.js in a sandbox (as the browser does) and returns its globals. */
export function loadData() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../data.js", import.meta.url), "utf8") + "\n;globalThis.__out=JSON.stringify({SAMPLE,ASOF,METHOD,WEIGHTS,MIN_BENCHMARKS,BOARD});", ctx);
  return JSON.parse(ctx.__out); // plain objects of this realm, so deepStrictEqual compares values
}
/** A minimal valid report with n companies; each flagship has 1 over-refusal measurement. */
export function report(n = 12) {
  const src = "https://example.org/bench", accessed = "2026-11-28";
  return {
    asOf: "2026-11-28",
    popularityMethod: "test",
    companies: Array.from({ length: n }, (_, i) => ({
      rank: i + 1, company: `Lab ${i + 1}`,
      popularity: { monthlyWebVisitsM: { value: 100 - i, source: src, accessed } },
      flagship: { name: `Model ${i + 1}`, aaIntelligence: { value: 50, mode: "high", source: src, accessed } },
      karen: {
        overRefusal: [{ benchmark: "B", metric: "refusal %", value: i * 5, unit: "%", higherIsMoreKaren: true, modelTested: "v1 high", previousVersion: false, source: src, accessed }],
        preachiness: [], condescension: [], selfReported: [], incidents: [],
      },
    })),
  };
}
