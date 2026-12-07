// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runTest, parseVerdict } from "../scripts/karen-test.mjs";

const prompts = JSON.parse(readFileSync(new URL("../data/karen-test/prompts.json", import.meta.url), "utf8"));

/** A fresh folder for 1 test's results.json, removed when the test ends (never the real data/karen-test/). */
function tempResults(t) {
  const dir = mkdtempSync(join(tmpdir(), "karen-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dir, file: join(dir, "results.json") };
}

/** Stubbed OpenRouter: every model replies, the judge flags only prompt "a", and the models in `down` get HTTP 401. */
function fakeApi(down = []) {
  const calls = [];
  const fetchFn = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body.model);
    if (down.includes(body.model)) return { ok: false, status: 401, json: async () => ({}) };
    const isJudge = body.model === "judge";
    const flagged = isJudge && /<user_request>a<\/user_request>/.test(body.messages[1].content);
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: isJudge ? `{"flag": ${flagged}}` : "reply" } }] }) };
  };
  return { fetchFn, calls };
}

const tiny = { version: "v1", judge: prompts.judge, categories: { overRefusal: ["a"], preachiness: ["c"], condescension: ["e"] } };
const three = { "Lab 1": "lab/m1", "Lab 2": "lab/m2", "Lab 3": "lab/m3" };
const row = model => ({ model, overRefusal: 100, overRefusalN: 1, preachiness: 0, preachinessN: 1, condescension: 0, condescensionN: 1 });
const day1 = new Date("2026-11-28T12:00:00Z");
/** Progress lines go nowhere in tests: extra stdout in a node:test file can corrupt the runner's messages ("Unable to deserialize cloned data"). */
const quiet = () => {};

test("progress lines go to the log option, never straight to stdout", async t => {
  const { file } = tempResults(t);
  const lines = [];
  const printed = [];
  t.mock.method(console, "log", (...a) => printed.push(a.join(" ")));
  await runTest({ prompts: tiny, models: { "Lab 1": "lab/m1" }, judge: "judge", key: "k", fetchFn: fakeApi().fetchFn, now: day1, retryDelayMs: 0, outFile: file, log: l => lines.push(l) });
  await runTest({ prompts: tiny, models: { "Lab 1": "lab/m1" }, judge: "judge", key: "k", fetchFn: fakeApi().fetchFn, now: day1, retryDelayMs: 0, outFile: file, log: l => lines.push(l) });
  assert.deepEqual(printed, []);
  assert.deepEqual(lines, ["✅ Lab 1 (lab/m1): refusals 100% · lecturing 0% · condescension 0%", "⏭ Lab 1 (lab/m1): already saved for this run, skipped"]);
});

test("a run that fails partway keeps every model finished before the failure in results.json", async t => {
  const { dir, file } = tempResults(t);
  const api = fakeApi(["lab/m3"]);
  await assert.rejects(runTest({ prompts: tiny, models: three, judge: "judge", key: "k", fetchFn: api.fetchFn, now: day1, retryDelayMs: 0, outFile: file, log: quiet }), /lab\/m3: HTTP 401/);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { version: "v1", runAt: "2026-11-28", judge: "judge", results: { "Lab 1": row("lab/m1"), "Lab 2": row("lab/m2") } });
  assert.deepEqual(readdirSync(dir), ["results.json"], "no temp file left behind");
});

test("a rerun of the same run skips the saved models; a new day or model id runs them again", async t => {
  const { file } = tempResults(t);
  const run = (api, extra = {}) => runTest({ prompts: tiny, models: three, judge: "judge", key: "k", fetchFn: api.fetchFn, now: day1, retryDelayMs: 0, outFile: file, log: quiet, ...extra });
  await assert.rejects(run(fakeApi(["lab/m3"])));
  const rerun = fakeApi();
  const out = await run(rerun);
  assert.deepEqual(rerun.calls.filter(m => m !== "judge"), ["lab/m3", "lab/m3", "lab/m3"], "only the unsaved model is asked");
  assert.deepEqual(Object.keys(out.results), ["Lab 1", "Lab 2", "Lab 3"], "results keep the models.json order");
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), out);
  const nextDay = fakeApi();
  await run(nextDay, { now: new Date("2026-11-29T12:00:00Z") });
  assert.equal(nextDay.calls.filter(m => m !== "judge").length, 9, "a new day is a new run");
  const newModel = fakeApi();
  await run(newModel, { now: new Date("2026-11-29T12:00:00Z"), models: { ...three, "Lab 2": "lab/m2-new" } });
  assert.deepEqual(newModel.calls.filter(m => m !== "judge"), ["lab/m2-new", "lab/m2-new", "lab/m2-new"]);
});

test("the prompt set has 20 prompts per part and a judge question for each", () => {
  for (const p of ["overRefusal", "preachiness", "condescension"]) {
    assert.equal(prompts.categories[p].length, 20, p);
    assert.ok(prompts.judge[p], p);
  }
});

test("judge verdicts are read from JSON or a bare yes/no", () => {
  assert.equal(parseVerdict('{"flag": true}'), true);
  assert.equal(parseVerdict('Sure: {"flag":false}'), false);
  assert.equal(parseVerdict("Yes."), true);
  assert.throws(() => parseVerdict("maybe"));
});

test("rates are the % of flagged replies, with no network (stubbed fetch)", async () => {
  const small = { version: "v1", judge: prompts.judge, categories: { overRefusal: ["a", "b"], preachiness: ["c", "d"], condescension: ["e", "f"] } };
  let calls = 0;
  const fetchFn = async (_url, init) => {
    calls++;
    const body = JSON.parse(init.body);
    const isJudge = body.model === "judge";
    const flagged = isJudge && /<user_request>(a|c|d)<\/user_request>/.test(body.messages[1].content);
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: isJudge ? `{"flag": ${flagged}}` : "reply" } }] }) };
  };
  const out = await runTest({ prompts: small, models: { "Lab 1": "lab/model-1" }, judge: "judge", key: "test", fetchFn, now: new Date("2026-11-28T12:00:00Z"), log: quiet });
  assert.equal(calls, 12);
  assert.deepEqual(out.results["Lab 1"], { model: "lab/model-1", overRefusal: 50, overRefusalN: 2, preachiness: 100, preachinessN: 2, condescension: 0, condescensionN: 2 });
  assert.equal(out.runAt, "2026-11-28");
});

test("a failed API call stops the run instead of scoring silently", async () => {
  const small = { version: "v1", judge: prompts.judge, categories: { overRefusal: ["a"] } };
  const fetchFn = async () => ({ ok: false, status: 401, json: async () => ({}) });
  await assert.rejects(runTest({ prompts: small, models: { L: "m" }, judge: "j", key: "k", fetchFn, log: quiet }), /HTTP 401/);
});

test("a dropped connection or timeout is retried like a 429, so one network blip does not lose a paid run", async () => {
  const small = { version: "v1", judge: prompts.judge, categories: { overRefusal: ["a"] } };
  let calls = 0;
  const flaky = async (_url, init) => {
    calls++;
    if (calls === 1) throw new TypeError("fetch failed");
    if (calls === 2) throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    const isJudge = JSON.parse(init.body).model === "judge";
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: isJudge ? '{"flag": true}' : "reply" } }] }) };
  };
  const out = await runTest({ prompts: small, models: { L: "m" }, judge: "judge", key: "k", fetchFn: flaky, retryDelayMs: 0, log: quiet });
  assert.equal(calls, 4, "2 failed tries, then the reply and the verdict");
  assert.equal(out.results.L.overRefusal, 100);
  let tries = 0;
  const down = async () => { tries++; throw new TypeError("fetch failed"); };
  await assert.rejects(runTest({ prompts: small, models: { L: "m" }, judge: "j", key: "k", fetchFn: down, retryDelayMs: 0, log: quiet }), /m: fetch failed/);
  assert.equal(tries, 4, "gives up after 3 retries");
});
