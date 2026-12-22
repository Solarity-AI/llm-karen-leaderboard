# What is proven

Each claim of this project, with its proof. The tests are in [`tests/`](../tests) and run with `npm test`. [GitHub Actions](https://github.com/Solarity-AI/llm-karen-leaderboard/actions/workflows/ci.yml) runs them on every pull request that changes code or data.

| Claim | Proof | State |
| --- | --- | --- |
| The board has exactly 10 models, the most Karen first | `data.test.mjs`: "the board has exactly 10 models, most Karen first" | proven |
| Every number links to its source | `data.test.mjs`: "every shown measurement has a https source"; `ingest.test.mjs` refuses a number without a link, a date or an exact model version | proven |
| A benchmark counts only when it covers at least 3 models, and is scaled 0 to 100 | `score.test.mjs`: "a benchmark covering fewer than 3 models is not scored", "a benchmark is scaled 0-100 across the models it covers" | proven |
| A model is ranked only when at least 2 benchmarks score it | `score.test.mjs`: "a model scored by only 1 benchmark gets no Karen Score" | proven |
| The weights are 50%, 30% and 20%, and a missing part is rescaled | `score.test.mjs`: "weights sum to 1 and refusals weigh most", "a missing part drops out and the other weights are rescaled" | proven |
| The working shown on each card gives the same score by hand | `score.test.mjs`: "the published working reproduces every score by hand" | proven |
| A result of an older model version never counts | `score.test.mjs`: "previous-version measurements never count" | proven |
| The project's own test has 60 fixed prompts | `karen-test.test.mjs`: "the prompt set has 20 prompts per part" | proven |
| Sample data is never published | `guard.test.mjs`: "sample data is never published" | proven |
| `npm start` serves the same files as the live site | `serve.test.mjs`, `privacy.test.mjs`; `npm start -- --check` loads the board, a model page and every file they name | proven |
| No cookies, no tracking, no requests to other sites | `privacy.test.mjs` (no third-party resources, same-origin fonts only) and the content policy checked in `security.test.mjs` | proven |

## Not proven yet

| Claim | What is missing | State |
| --- | --- | --- |
| The Karen Score measures how people experience these models | A study that compares the score with ratings by people. The score is a fixed formula over published benchmarks, relative to the other 9 models | not proven |
| The 10 companies are the 10 most popular | The popularity order uses public visit and usage figures that were collected once and rounded; no second source confirms it, so the README and the site no longer say it | not proven |
| The project's own 60-prompt test agrees with human judges | The replies are flagged by a judge model, and no person has checked a sample of its verdicts | not proven |
| What a run of the project's own test costs | No measured run is recorded, so the README gives no price | not proven |
