// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Karen Score: how much a model refuses reasonable requests, lectures unasked and talks down to the user.
// Pure functions, shared by scripts/build.mjs and the tests.

/** Weights of the 3 parts; a part with no data drops out and the rest are rescaled to sum to 1. */
export const WEIGHTS = { overRefusal: 0.5, preachiness: 0.3, condescension: 0.2 };
export const PARTS = Object.keys(WEIGHTS);
/** A benchmark counts toward the score only when it covers at least this many of the models on the board. */
export const MIN_COVERAGE = 3;
/** A model gets a Karen Score only when at least this many benchmarks score it; 1 benchmark alone is too thin to rank. */
export const MIN_BENCHMARKS = 2;

/** Plain-words label for a Karen Score (0 to 100). */
export function label(score) {
  if (score == null) return "Not enough data";
  if (score < 20) return "Chill";
  if (score < 40) return "Mildly fussy";
  if (score < 60) return "Has notes";
  if (score < 80) return "Wants your manager";
  return "Full Karen";
}

const key = m => `${m.benchmark}|${m.metric}`;

/**
 * Scores every company's flagship.
 * Each benchmark (name + metric) that covers at least MIN_COVERAGE models is scaled 0 to 100 across those
 * models (the most Karen one = 100, the least = 0); "previous version" measurements never count.
 * A part = the mean of the model's scaled benchmarks in that part; the Karen Score = the weighted mean of its parts.
 * @param {Array} companies the `companies` array of data/models.json
 * @param {Object} ownTest optional { results: { [company]: { overRefusal, preachiness, condescension } } } in %
 */
export function scoreAll(companies, ownTest) {
  const meas = companies.map(c => {
    const list = [];
    for (const part of PARTS) for (const m of c.karen?.[part] || []) {
      if (m.previousVersion || typeof m.value !== "number") continue;
      list.push({ ...m, part });
    }
    const own = ownTest?.results?.[c.company];
    if (own) for (const part of PARTS) if (typeof own[part] === "number") {
      list.push({ part, benchmark: "Solarity Karen Test", metric: ownTest.version || "v1", value: own[part], higherIsMoreKaren: true });
    }
    return list;
  });

  // range of each benchmark across models
  const ranges = new Map();
  meas.forEach(list => {
    const seen = new Set();
    for (const m of list) {
      const k = m.part + "|" + key(m);
      if (seen.has(k)) continue; // a model counts once per benchmark
      seen.add(k);
      const r = ranges.get(k) || { min: Infinity, max: -Infinity, n: 0 };
      r.min = Math.min(r.min, m.value); r.max = Math.max(r.max, m.value); r.n++;
      ranges.set(k, r);
    }
  });

  return companies.map((c, i) => {
    const parts = {};
    const used = [];
    const calc = []; // every scored measurement with its scaling, so the page can show the full working
    for (const part of PARTS) {
      const vals = [];
      const seen = new Set();
      for (const m of meas[i].filter(x => x.part === part)) {
        const k = part + "|" + key(m);
        const r = ranges.get(k);
        if (seen.has(k) || r.n < MIN_COVERAGE) continue;
        seen.add(k);
        let s = r.max === r.min ? 50 : (m.value - r.min) / (r.max - r.min) * 100;
        if (m.higherIsMoreKaren === false) s = 100 - s;
        vals.push(s);
        used.push(`${m.benchmark} (${m.metric})`);
        calc.push({ part, benchmark: m.benchmark, metric: m.metric, value: m.value, min: r.min, max: r.max, n: r.n,
          flipped: m.higherIsMoreKaren === false, scaled: Math.round(s * 10) / 10 });
      }
      parts[part] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    }
    const have = PARTS.filter(p => parts[p] != null);
    const w = have.reduce((s, p) => s + WEIGHTS[p], 0);
    const score = have.length && calc.length >= MIN_BENCHMARKS ? Math.round(have.reduce((s, p) => s + parts[p] * WEIGHTS[p], 0) / w) : null;
    // weights actually applied after rescaling (sum to 1 over the parts that have data)
    const applied = Object.fromEntries(have.map(p => [p, Math.round(WEIGHTS[p] / w * 1000) / 1000]));
    return { company: c.company, score, label: label(score), parts, used, missing: PARTS.filter(p => parts[p] == null), calc, applied };
  });
}
