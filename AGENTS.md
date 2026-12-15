# LLM Karen Leaderboard, by Solarity AI
Built and maintained by Solarity AI LLC (https://solarityai.com). © 2026 Solarity AI LLC. Free to use under the Solarity AI Use License (LICENSE).

# Rules for AI agents

Verify: `npm run check` (build, `node --test`, and a check that the generated `data.js`, `index.html`, `model.html` and
`sitemap.xml` are committed). CI runs it on every pull request that changes a file other than `*.md` or `LICENSE`; a
pull request that changes only those gets no CI run.

LLM Karen Leaderboard: a static site ranking the flagship models of the 10 most popular AI companies by a Karen Score
(refusals, lecturing, condescension). Live at https://solarity-ai.github.io/llm-karen-leaderboard/. Sister site:
`Solarity-AI/llm-iq-leaderboard`. Design: `DESIGN.md`.

## Commands

- `npm run check`: the verify command above. Node 22 or later (`.nvmrc`); no dependencies to install.
- `npm test`: the tests alone, offline. 1 file: `node --test tests/score.test.mjs`. 1 test by name:
  `node --test --test-name-pattern="QA-50" tests/ui.test.mjs`.
- `npm run build`: regenerates `data.js` from `data/models.json` (+ `data/karen-test/results.json` when present),
  stamps asset versions in `index.html` and `model.html`, and rewrites `sitemap.xml`.
- `npm run ingest -- <report.md|report.json>`: validates a deep research report and overwrites `data/models.json`.
- `npm run guard`: exits 1 while the data is sample data; the `Site` workflow runs it before deploying.
- `npm start`: serves the site at http://localhost:8080 (`PORT=<port> npm start` to change it).
- Model slugs and scores without opening `data.js`:
  `node --input-type=module -e "import {loadData} from './tests/helpers.mjs'; for (const b of loadData().BOARD) console.log(b.slug, b.score)"`.

## Layout and data flow

Deep research report → `scripts/ingest.mjs` (refuses any number without a https source and accessed date, or a
measurement without the exact model version) → `data/models.json` → `scripts/score.mjs` (Karen Score) →
`scripts/build.mjs` → `data.js` (GENERATED) → `app.js` renders the board in `index.html` and `model.js` one model's page
in `model.html?m=<slug>`; both use the shared `render.js` and `site.css`. A new site file must also be added to the
copy step in `.github/workflows/site.yml` and the list in `tests/privacy.test.mjs`.
`scripts/karen-test.mjs` runs the 60 fixed prompts in `data/karen-test/prompts.json` through OpenRouter and writes
`data/karen-test/results.json`, which counts as 1 more benchmark per part. It saves that file after each model (temp file,
then rename); a rerun on the same UTC day with the same prompts version and judge skips the models already saved.

| Path | What it holds |
| --- | --- |
| `index.html`, `app.js` | the board: podium, sortable table, at-a-glance charts, coverage matrix, model cards |
| `model.html`, `model.js` | 1 model's page; the slug is the company (`google`, `openai`, `character-ai`, …) |
| `render.js` | helpers both pages share: `heat()`/`heatInk()` band colours, charts, tier board, coverage, switcher |
| `site.css`, `fonts.css`, `fonts/` | all styles; self-hosted fonts |
| `data/models.json` | the source data, written by `npm run ingest` (~1,900 lines: search it, don't read it whole) |
| `data/reports/<date>/` | the research reports the data came from: add a new dated folder (unzip or copy it in with the shell), never edit an old one; `.claude/settings.json` denies Edit and Write there |
| `data/karen-test/` | the own test's prompts and its OpenRouter model ids |
| `scripts/` | score, build, ingest, guard, serve, karen-test; `og-template.html` is the share image source |
| `og.png` | share image: a 1200×630 headless Chrome screenshot of `scripts/og-template.html` (with a corner Solarity AI mark) |
| `docs/assets/` | Solarity AI logo (`solarity-ai-logo.png`, `solarity-ai-mark.png`) and the 1280×640 GitHub social preview from `scripts/social-preview-template.html` |
| `llms.txt`, `CITATION.cff`, `TRADEMARKS.md` | publisher facts for crawlers, citation metadata, trademark terms |
| `qa/catalog.md` | QA catalog: stories (`S-`), tasks (`T-`) and cases (`QA-`), plus a before → after table per run |
| `docs/research-prompt.md` | the deep research prompt that produces a report |

`data.js` is 1 generated line of ~69 KB: query it with the command above instead of reading it.

Tests (`tests/`, `node:test`, no browser): `brand` (attribution, SPDX headers), `score` (formula), `ingest`, `guard`, `karen-test` (fake fetch), `data`
(the built `data.js`), `security` (CSP, no inline script), `privacy` (no third-party loads, `Site` workflow file list),
`serve` (the local server on a free port) and `ui` (1 test per `QA-<n>` case; reads the page files as text and runs `data.js` in `node:vm` via
`tests/helpers.mjs`).

## Changing a page

1. Read `DESIGN.md` first; it is binding. Update its Layout section when the layout changes.
2. Edit `app.js`, `model.js`, `render.js` or `site.css`.
3. Add the story, task and cases to `qa/catalog.md` with the next free numbers, and a `### Run` table with each case's
   before → after.
4. Add 1 test per case to `tests/ui.test.mjs`, named `QA-<n>: <what holds>`; run it alone with
   `--test-name-pattern` (Commands).
5. `npm run build`, then `npm run check`; commit the regenerated files.
6. Look at it: `PORT=<port> npm start`, then `index.html`, `model.html?m=google` (scored), `model.html?m=meta`
   (unscored) and `model.html?m=nope` at 360×780, 1536×960 and 2560×1440.

## Rules

- Never hand-edit `data.js`, `sitemap.xml` or the version stamps in `index.html` and `model.html`: edit the data or
  scripts, run `npm run build`, commit the regenerated files.
- Never invent a number: every value comes from a sourced report or the own test. Sample data stays `sample: true`.
- Do not run `npm run karen-test` (it costs money) and never read or print `OPENROUTER_API_KEY`.
- The `Site` workflow deploys only on demand; dispatch it only when the owner asks for a deploy.
- Keep fonts and scripts self-hosted and the Content-Security-Policy free of inline script (tests enforce both).
- Never type an arrow character in a page file: the self-hosted fonts lack them, so draw it with `.arrow-l` /
  `.arrow-r` (DESIGN.md Rules; test QA-59).
- No npm dependencies: Node built-ins only, in the app, the scripts and the tests.
- Every new `.js`, `.mjs`, `.css` or `.html` file starts with the 2 SPDX lines (`tests/brand.test.mjs`); `data.js` is exempt.
- Data pages: a page whose list or table can grow past about 20 items ships with every data operation that fits its data: search, filters, sorting, grouping, paging or "show more", a count ("12 of 340"), bulk actions and filter state kept in the address; check this whenever such a page is built or changed.

## Shipping

- 1 issue per piece of work (`.github/ISSUE_TEMPLATE/task.yml`), then a branch `feat/<issue>-<slug>` or
  `fix/<issue>-<slug>`.
- Commit subjects: a short plain sentence ending in `(#<issue>)`; the pull request follows
  `.github/pull_request_template.md` and says `Fixes #<issue>`.
- Squash merge once CI is green.

## Work tracking

Every piece of this repo's work is a GitHub issue in this repo, and every issue lives in exactly 1 of its 2 projects; no other repo's work goes there.

- **[LLM� Karen� Leaderboard · Product](https://github.com/orgs/Solarity-AI/projects/122)**: Epic → Feature → User Story → Task or Bug. **[LLM� Karen� Leaderboard · Testing](https://github.com/orgs/Solarity-AI/projects/123)**: Test Plan → Test Suite → Test Case, and Test Plan → Test Run → Test Execution. Each project's README explains its fields and views.
- Type is the org issue type, and every title starts with it ("Bug - Login fails"; a job on Chariot adds it within 15 min). Priority, Severity, Effort, Start date and Target date are org issue fields; Status, Area, Worked by, Hours and Week are project fields.
- Code: `node ~/.local/bin/ai-ship.mjs` files the issue, branch and PR. Work outside the repo for this product (servers, cloud, configs) is still filed here as an issue and closed with what was done.
- Set Priority (Urgent, High, Medium, Low, Later) and a parent on every new issue; an issue with neither lands in the 📥 Inbox view.
