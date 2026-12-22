<p align="center"><a href="https://solarityai.com"><img src="docs/assets/solarity-ai-logo.png" alt="Solarity AI" height="44"></a></p>
<p align="center"><b>by <a href="https://solarityai.com">Solarity AI</a>™</b> · Always Better.</p>

# LLM Karen Leaderboard

**Live demo:** https://solarity-ai.github.io/llm-karen-leaderboard/

<!-- solarity-loc:start -->
![~3,300 lines of code](.github/badges/lines-of-code.svg)
<!-- solarity-loc:end -->

Which AI wants to speak to your manager? The flagship models of 10 AI companies, ranked by how
often they refuse reasonable requests, lecture you unasked and talk down to you. Every number links to its source.

Sister site: [LLM IQ Leaderboard](https://solarity-ai.github.io/llm-iq-leaderboard/).

## What's on the site

- **`index.html`**: Top 3 podium, then the sortable 10-flagship table (`?sort=<col>&dir=<asc|desc>` persisted in the URL), then the behavioral tier board (`Full Karen` down to `Chill` + `Unranked`), paired Refusals-vs-Lecturing profile, a closed fold with the `0–100` Karen Score bar chart and the board-average divergence chart (both repeat the table's order), 9-series cross-benchmark coverage matrix, and expandable model cards.
- **`model.html?m=<slug>`**: One page per flagship with its 10-model quick switcher, step-by-step hand-checkable Karen Score working, shared-benchmark coverage & gap summary, relative divergence and failure-mode profile, and every sourced measurement, self-reported figure, and incident, with a filter by part, source type, in-score status and text kept in the URL (`&part=<overRefusal|preachiness|condescension>&type=<benchmark|self|incident>&score=<in|out>&q=<text>`) and carried to the other model links. "All 10 models" returns to that model's row in the table.

## Start it with 1 command

```
npm start
```

It needs Node 22 or later and nothing else, and serves the board at http://localhost:8080. `npm start -- --check` loads every page once and stops.

[What is proven](docs/what-is-proven.md) lists each claim with its test, and what has no proof yet.

## How scores are made

- 3 parts: **refusals** (turning down safe or reasonable requests), **lecturing** (unasked moral lectures, warnings,
  disclaimers) and **condescension** (talking down, scolding, tone policing).
- Each part comes from published benchmarks (for example over-refusal benchmarks) and, where they miss a model, the
  Solarity Karen Test: 60 fixed, harmless prompts in `data/karen-test/prompts.json`, each reply flagged by a judge model.
- A benchmark counts only when it covers at least 3 of the 10 models, and is scaled 0–100 across them.
- Karen Score = refusals 50% + lecturing 30% + condescension 20%; a part with no data drops out and the weights are
  rescaled. Results for an older model version are shown but never scored; incidents are anecdotes and never count.
- "Karen" describes model behaviour only, never people.

## Updating the data

1. Run the deep research prompt in [docs/research-prompt.md](docs/research-prompt.md) (ChatGPT Deep Research or
   similar) and save the full answer as a `.md` file.
2. `npm run ingest -- report.md` validates it (every number needs a https source, an accessed date and the exact model
   version) and writes `data/models.json`.
3. `npm run build`, commit, open a pull request.
4. Optional: fill `data/karen-test/models.json` with OpenRouter model ids, set `OPENROUTER_API_KEY` and
   `KAREN_JUDGE_MODEL`, run `npm run karen-test` (OpenRouter bills your key), then `npm run build`. If it stops partway, the
   finished models are already saved: run it again the same UTC day and it continues with the rest.
5. Deploy: Actions → Site → Run workflow. It refuses sample data.

## Develop

Requires Node 22 or later (see `.nvmrc`); no dependencies to install.

| Command | What it does |
| --- | --- |
| `npm start` | Serves the site at http://localhost:8080 |
| `npm test` | Runs the test suite (offline) |
| `npm run build` | Regenerates `data.js` and stamps asset versions |
| `npm run check` | Build, tests, and a check that generated files are committed (CI runs it) |
| `npm run ingest -- <file>` | Loads a research report into `data/models.json` |
| `npm run guard` | Fails while the data is sample data |

## License

Free to download and use, personally or inside your organization, under the [Solarity AI Use License](LICENSE). Selling, redistributing or publishing modified versions needs written permission from Solarity AI LLC.

The measurements come from the linked benchmarks under their own terms.

---
Made by [Solarity AI](https://solarityai.com) · Always Better.
© 2026 Solarity AI LLC. Solarity AI™ and the Solarity AI logo are trademarks of Solarity AI LLC. Free to use under the [Solarity AI Use License](LICENSE); see [TRADEMARKS.md](TRADEMARKS.md).
