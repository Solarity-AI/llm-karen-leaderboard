# QA Catalog

- F-1: Leaderboard & Model Pages Design, UI and UX
- S-1 (F-1, Common): Visitors on phone (360x780) and desktop (1536x960) compare and sort all leaderboard metrics with URL-persisted sort state
- T-1 (S-1): Unlock full leaderboard columns on mobile inside horizontal scroll box, add sort affordances and right-aligned tabular numbers, and persist sort in URL
- QA-1 (S-1, feature): Mobile leaderboard keeps all 5 numeric comparison columns visible inside scrollable .board instead of display:none, while hiding only the redundant meter bar column
- QA-2 (S-1, feature): Leaderboard supports URL ?sort= and ?dir= query state, shows unsorted affordance arrows, and right-aligns numeric comparison columns
- S-2 (F-1, Common): Visitors grasp how all 10 flagship models compare at a glance via self-hosted SVG lab marks, an editorial 0-100 Karen Score bar chart with behavioral thresholds, and a diverging average-centered index chart
- T-2 (S-2): Add labIcon SVG marks, scoreChart with behavioral reference lines on index.html, and divergenceChart on index.html and model.html
- QA-3 (S-2, feature): labIcon renders self-hosted inline SVGs for all 10 companies with no pink/magenta or external URLs, and scoreChart renders all 7 scored bars, behavioral reference thresholds, and 3 unranked model chips
- QA-4 (S-2, feature): divergenceChart centers bars on the scored-board mean, separates above-average vs below-average models, and marks the active model on model.html
- T-3 (S-2): Add Karen Tier List visual board grouping all 10 flagship models across score.mjs behavioral tiers with bespoke SVG lab marks
- QA-5 (S-2, feature): tierBoard groups every scored model into its exact score.mjs label band (Full Karen, Wants your manager, Has notes, Mildly fussy, Chill) and lists unranked models in an Unranked row
- QA-6 (S-2, feature): index.html renders #tiers with clickable model tiles, self-hosted lab icons, and DESIGN.md-aligned colors (zero pink or magenta)
- S-3 (F-1, Common): Visitors read body text, small badges, and controls effortlessly in both dark and light mode with accessible tap targets on desktop and mobile
- T-4 (S-3): Refine typography scale (16px body, zero rules <12px), fix light-mode WCAG AA contrast on small badges, and enlarge desktop (>=24px) and mobile (>=44px) interactive targets
- QA-7 (S-3, feature): site.css uses a 16px body baseline with zero font sizes below 0.75rem (12px), and all dark and light text/badge ink tokens pass WCAG 2.2 AA 4.5:1 contrast against --bg, --bg2, and --surface
- QA-8 (S-3, feature): render.js uses accessible heatInk for small badges and site.css enforces >=24px desktop and >=44px mobile hit heights on interactive controls
- S-4 (F-1, Common): Visitors inspect a model's score math on mobile without narrow 12-line wrapping, click reference URLs inside Notes, and distinguish scored vs unscored measurements in Evidence
- T-5 (S-4): Recompose mobile .calc table into stacked benchmark rows, auto-link https URLs in b.notes, and badge scored measurements in evidence(b)
- QA-9 (S-4, feature): calcBlock adds data-label cells and site.css recomposes .calc rows into full-width stacked benchmark cards on <=720px
- QA-10 (S-4, feature): evidence(b) converts https:// URLs in b.notes into safe clickable links across all 10 models and marks scored benchmarks with in score tags while preserving <li><b> count
- S-5 (F-1, Common): Visitors on model.html recover from unknown slugs in 1 click, understand why unscored models lack a Karen Score, and jump between all 10 models cleanly
- T-6 (S-5): Upgrade model.html?m=nope with a 10-model directory, show benchmark progress on unscored model heroes, and add a 10-model quick switcher plus rich prev/next cards
- QA-11 (S-5, feature): model.js sets a descriptive not-found document.title and renders links to all 10 models inside #model on ?m=nope
- QA-12 (S-5, feature): model.js shows benchmark progress on unscored models (?m=meta, ?m=character-ai) and renders modelSwitcher plus rich .mnav-card links
- S-6 (F-1, Common): Visitors see part breakdowns on the Top 3 podium, clear open/close toggle affordances and full-width open layout on model cards, and honest unranked labels instead of #08-#10
- T-7 (S-6): Add podium part mini-bars and breakdown cue, explicit open/close disclosure labels and full-width open card grid layout, and unranked rank markers
- QA-13 (S-6, feature): Podium cards include part breakdown bars (.pod-parts) and Full breakdown cue, and model cards render both .more-closed and .more-open toggle cues with full-span open layout
- QA-14 (S-6, feature): Unranked models render — in the leaderboard .rank cell instead of 08/09/10 and omit misleading ordinal prefixes on model cards
- S-7 (F-1, Common): Visitors read the Method formula on 360px phones without sideways scroll, keep their active leaderboard sort when visiting model pages and clicking Back, and scan Evidence measurement counts quickly
- T-8 (S-7): Wrap .formula cleanly on <=720px, preserve ?sort=&dir= round-trip continuity across index.html and model.html, and add Evidence measurement counts + subdued previous-version tags
- QA-15 (S-7, feature): modelHref and model.js preserve active sort and dir parameters into model.html and back onto #back (← All 10 models)
- QA-16 (S-7, feature): evidence(b) shows measurement counts per part heading, tags previous-version rows with .tag-prev while keeping <li><b> intact, and site.css wraps .formula on <=720px
- S-8 (F-1, Common): Visitors distinguish models that refuse outright from models that answer with unsolicited lectures via a paired Refusals-vs-Lecturing profile chart and a weighted point-contribution bar inside each score calculation
- T-9 (S-8): Add profileChart(BOARD, activeSlug) on index.html and model.html and add calcContrib visual weighted-point strip inside calcBlock(b)
- QA-17 (S-8, feature): profileChart renders paired Refusals and Lecturing bars and deterministic behavioral archetype labels (Lectures after answering, Refuses without lecturing, Mixes refusals & warnings, Answers plainly) for all scored models
- QA-18 (S-8, feature): calcBlock renders a 0-100 stacked weighted-point contribution strip (.calc-contrib) with exact part point math for ranked models and omits it for unranked models
- S-9 (F-1, Common): Visitors compare all qualifying 3+-model benchmarks across all 10 companies in one live Cross-Benchmark Coverage Matrix and see why unranked models have fewer than 2 scored benchmarks
- T-10 (S-9): Add coverageMatrix(BOARD) in render.js, mount on index.html (#coverage), and style sticky-header scrollable matrix with 0px page horizontal overflow
- QA-19 (S-9, feature): coverageMatrix derives all 9 qualifying (part, benchmark, metric) series purely from BOARD b.calc, displays heat-colored 0-100 scaled scores plus raw values, and shows each company's scored benchmark count
- QA-20 (S-9, feature): index.html and app.js mount #coverage with sticky first-column scrolling inside .cov-scroll so 360px phones have zero page horizontal overflow
- S-10 (F-1, Common): Visitors on 2560x1440 wide monitors get expanded comparison grids while reading prose stays comfortably capped, and long hyphenated/parenthetical model names wrap cleanly on 360px phones
- T-11 (S-10): Add @media (min-width: 1800px) wide workspace layout, cap prose measure, and refine long model title wrapping and banner/empty states
- QA-21 (S-10, feature): site.css defines @media (min-width: 1800px) expanding .wrap for 3-column .cards and paired .visual-grid panels while keeping .lede and .method ol prose capped <=68ch
- QA-22 (S-10, feature): Long model titles (.mhead-title, .card .nm, .pod .nm) prevent unbroken overflow on 360px viewports and .banner/.empty share consistent observatory alert styling
- S-11 (F-1, Common): Visitors and assistive-technology users get natural sort announcements for Popularity vs 0-100 scores, descriptive aria-labels on sort buttons, clickable header quick-jump links, and aligned tabular numerals everywhere
- T-12 (S-11): Fix Popularity sort live-region phrasing, add aria-labels on sort buttons and header quick-jump meta links, and apply tabular-nums across facts, part rows, and calculation tables
- QA-23 (S-11, feature): Clicking Popularity sort announces most popular (#1) first / least popular (#10) first instead of backwards lowest/highest, and every sortable button in index.html carries an explicit aria-label
- QA-24 (S-11, feature): index.html header .meta links jump to #h-models, #h-board, #h-cov, and #h-method, and .prow b, .facts dd, and .calc table enforce font-variant-numeric: tabular-nums
- S-12 (F-1, Common): Every route (index.html, model.html?m=google, ?m=meta, ?m=nope) passes the 12-line design rubric and all 14 design-lint rule checks across 360x780, 1536x960, and 2560x1440
- T-13 (S-12): Consolidate site.css onto an <=8-step typographic scale, >=15px paragraph blocks, >=1.5 line-height, <=72ch evidence/notes line length, 4px spacing scale, >=44x44px mobile model tap width, and hairline inner rows
- QA-25 (S-12, feature): site.css enforces <=58ch max-width on .detail ul and .notes-body, >=1.5 line-height on .calc table and .sub, and >=44px min-width on mobile a.model tap targets
- QA-26 (S-12, feature): site.css uses border-right instead of repeated inset box-shadow on sticky mobile columns and keeps spacing on the 4px scale across index.html and model.html
- S-13 (F-1, Common): Shared links to index.html and model.html display a rich 1200x630 observatory share card with live flagship scores and lab marks, and search engines/social crawlers receive complete canonical and OpenGraph metadata
- T-14 (S-13): Upgrade scripts/og-template.html with 2-column observatory Karen Score readout + lab icons, regenerate og.png at 1200x630, and add OpenGraph/Twitter/canonical tags + sitemap model URLs
- QA-27 (S-13, feature): scripts/og-template.html renders self-hosted fonts, lab marks, and live flagship Karen Score bars with zero pink/magenta or external URLs, and og.png is a valid 1200x630 PNG
- QA-28 (S-13, feature): model.html declares canonical, og:title, og:description, og:image, and twitter:card tags, model.js updates meta description and canonical link per model, and sitemap.xml lists all 10 model pages
- S-14 (F-1, Common): Visitors on model.html see which of the board's 9 shared 3+-lab benchmarks covered vs missed that flagship, and print/PDF exports render clean unclipped light-mode audit pages
- T-15 (S-14): Add modelBenchSummary(BOARD, b) on model.html via shared collectSeries helper and add @media print stylesheet rules in site.css
- QA-29 (S-14, feature): modelBenchSummary lists all 9 qualifying benchmark series on model.html with exact scored vs not tested counts (7 of 9 on google, 1 of 9 on meta, 0 of 9 on character-ai)
- QA-30 (S-14, feature): site.css defines @media print rules unclipping scrollable tables and overriding dark surfaces for clean paper/PDF output
- S-15 (F-1, Common): Color-blind and greyscale readers distinguish Refusals from Lecturing via non-color stripe patterns, and README.md accurately documents the live observatory views and URL sort state
- T-16 (S-15): Add .is-patterned non-color secondary cues on preachiness bars/segments in render.js + site.css and sync README.md with live site features
- QA-31 (S-15, feature): profileChart and calcContrib attach .is-patterned to preachiness (Lecturing) bars, legend swatches, and contribution segments, styled with repeating-linear-gradient in site.css
- QA-32 (S-15, feature): README.md reflects live status (no stale pre-launch note) and documents the observatory visuals, model.html?m=<slug> pages, and ?sort=&dir= URL state
- S-16 (F-1, Common): Visitors keep active sort parameters across #rows and inter-model navigation on model.html, use keyboard skip-links and <main> landmarks, and jump directly to Score math, Benchmark gaps, or Evidence on model.html
- T-17 (S-16): Fix syncSortUrl order and initial-load propagation in app.js + model.js, add .skip-link and <main class="board-main"> on index.html/model.html, and add model.html section jump pills
- QA-33 (S-16, bug): app.js preserves ?sort=&dir= on #rows links both on initial ?sort= load and after sort clicks, and model.js propagates ?sort=&dir= across modelSwitcher, mnav, and chart links
- QA-34 (S-16, feature): index.html and model.html render .skip-link controls, index.html wraps content in <main id="main" class="board-main"> with 4px-grid .method-title, and model.html renders #m-calc, #m-cov, and #h-ev jump links
- S-17 (F-1, Common): Visitors deep-link directly to an expanded model card (#card-<slug>), see and reset non-default leaderboard sorts in 1 click, and get dynamic OpenGraph/Twitter meta tags on model.html
- T-18 (S-17): Add #card-<slug> deep-linking and #board-hint live sort indicator + Reset sort button in app.js, and dynamically sync og/twitter meta tags in model.js
- QA-35 (S-17, feature): app.js assigns id="card-<slug>" to all 10 cards, auto-expands a matching location.hash card, and shows the active non-default sort plus a Reset sort button in #board-hint
- QA-36 (S-17, feature): model.html and model.js dynamically update og:title, og:url, og:description, twitter:title, and twitter:description per model
- S-18 (F-1, Common): Visitors inspect full raw/scaled context on coverage-matrix cells, grab a direct #card-<slug> link inside expanded cards, see Popularity and /100 Smarts scale in model.html facts, and navigate to the sister site from model.html footer
- T-19 (S-18): Add coverageMatrix cell title/aria-label summaries, .card-anchor links in expanded cards, Popularity + /100 Smarts scale in model.js facts, and sister-site footer links in model.html
- QA-37 (S-18, feature): coverageMatrix renders descriptive title and aria-label on scored cells, and expanded cards on index.html render .card-anchor (#card-<slug>) links
- QA-38 (S-18, feature): model.js renders Popularity (#<pop> of 10) and / 100 Smarts scale in .facts, and model.html footer links to ./ and LLM IQ Leaderboard
- S-19 (F-1, Common): Visitors on index.html distinguish 1-benchmark-away unranked models (Meta 1/2) from 0-benchmark unranked models (Character.AI 0/2, ByteDance 0/2) across tierBoard, scoreChart, and Leaderboard rows, and read hover summaries on tierTile links
- T-20 (S-19): Add (n/2) benchmark progress indicators on unranked models in tierBoard, scoreChart, and app.js #rows, plus title attributes on tierTile
- QA-39 (S-19, feature): tierBoard, scoreChart .vunranked, and app.js #rows display (1/2) for Meta and (0/2) for Character.AI and ByteDance
- QA-40 (S-19, feature): tierBoard attaches descriptive title attributes to all 10 flagship tierTile links
- S-20 (F-1, Common): Visitors on model.html jump directly to Self-reported and Incidents subsections from #m-jumps when present, and see (n/2) unranked progress + hover tooltips on modelDirectory and modelSwitcher
- T-21 (S-20): Add #m-self and #m-inc anchors + conditional jump pills in model.js, and add (n/2) progress + title attributes to modelDirectory and modelSwitcher
- QA-41 (S-20, feature): evidence(b) renders id="m-self" and id="m-inc" anchors and model.js renders self-reported and incident jump pills in #m-jumps when non-empty
- QA-42 (S-20, feature): modelDirectory and modelSwitcher render descriptive title attributes and (n/2) unranked benchmark progress cues
- S-21 (F-1, Common): Visitors read one colour per Karen label everywhere (podium, table, tier list, charts, cards, model hero), see No. 1 lead the podium, read a model's band on a 0–100 meter, and read full-width divergence and profile bars on phones
- T-22 (S-21): Move heat/heatInk onto the 5 score.mjs bands with --fussy and --manager tokens, fix score-chart guide labels, add bandMeter on the model hero, lead the podium with a larger No. 1 card, and give phone divergence and profile rows a full-width track
- QA-43 (S-21, feature): heat/heatInk return the band token for every score (0–19 calm, 20–39 fussy, 40–59 warm, 60–79 manager, 80–100 hot), every scored model's colour matches its label, and dark and light themes define the new tokens (light inks ≥4.5:1 via QA-7)
- QA-44 (S-21, feature): scoreChart guide labels read 80 Full Karen, 60 Wants your manager, 40 Has notes, 20 Mildly fussy, 0 Chill, with no stale Stern disclaimer label
- QA-45 (S-21, feature): model.js renders a 5-segment .kmeter with 1 lit segment, a pin at the score and a descriptive aria-label for scored models, and an .is-empty meter without a pin for unscored models
- QA-46 (S-21, feature): the podium's No. 1 card carries --pod-c in its band colour, sits in a 1.3fr lead column and shows a 5.75rem score (the h1 size, so the page keeps 8 font sizes)
- QA-47 (S-21, feature): at ≤760px .drow .dtrack and .pbars take their own full-width row and .prow-card .ptot sits beside the model name
- S-22 (F-1, Common): Visitors reach the full sortable ranking right after the Top 3, read a model's own score math before the field charts, return from a model page to that model's row, and never hit a sort that does nothing
- T-23 (S-22): Move the leaderboard section above At a glance, render #m-calc and #m-cov before the field comparison charts on model.html, give each board row id="row-<slug>" with a :target highlight and point both model-page back links at it, and disable sorting on a part no model has data for
- QA-48 (S-22, feature): index.html sections read podium, leaderboard, at a glance, coverage, models, and the skip link still targets #h-board
- QA-49 (S-22, feature): model.js renders switcher, #m-calc, #m-cov, the field comparison charts, #h-ev and prev/next in that order for scored and unscored models
- QA-50 (S-22, feature): every board row carries id="row-<slug>", #back and #back-foot link to ./?sort…#row-<slug> (plain ./ on ?m=nope), and site.css highlights the :target row with a 35vh scroll margin
- QA-51 (S-22, feature): a part no model has data for (condescension) gets a disabled sort button reading "no data yet", derived from BOARD, and a stale ?sort=condescension falls back to the Karen Score order
- S-23 (F-1, Common): Visitors see the 5 label colours on the share card, read "not ranked yet" in an unranked model's title and share text, and scroll a shorter At a glance whose 2 charts that repeat the ranking sit in a closed fold
- T-24 (S-23): Recolour og-template.html and og.png to the 5 bands with a 5-band legend and alt text, word the unranked model page's title and description, derive the divergence note's numbers, and fold scoreChart and divergenceChart into a closed details after the profile
- QA-52 (S-23, feature): og-template.html colours every score by its label band (no 3-colour legend), shows all 5 bands, and index.html and model.html carry og:image:alt and twitter:image:alt
- QA-53 (S-23, feature): an unranked model page's title reads "Not ranked yet" and its description counts n of MIN_BENCHMARKS, and the divergence note's numbers come from the data
- QA-54 (S-23, feature): #v-chart renders the profile open, then a closed details.chart-fold holding scoreChart and divergenceChart, with nothing removed
- S-24 (F-1, Common): Visitors on a model page narrow its evidence (up to 35 items) by part, source type and text, see how many items show, clear a dead end in 1 click, and share or return to the same filtered view by its link
- T-25 (S-24): Add the evidence filter above the model page's evidence list: evItems/evMatch/evCounts/evParse/evSearch/evFilterBar in render.js, evidence(b,f) filtering with anchors kept, wiring and replaceState in model.js, .evf styles in site.css
- QA-55 (S-24, feature): evItems turns every measurement, self-reported number and incident into 1 item; part, source type and multi-word, case-insensitive search narrow them; a part filter leaves out part-less items; each chip counts what picking it shows
- QA-56 (S-24, feature): evSearch and evParse round-trip ?part=&type=&score=&q= while keeping m, sort and dir, drop unknown values and defaults, cap the search at 100 characters; a shared link opens with its chip pressed and its search filled, the back links drop the filter and links to other models carry it (T-27)
- QA-57 (S-24, feature): the model page renders the filter bar between the Evidence heading and the list with 8 chips (6 before T-28), "N of N items" and a hidden Clear filters; unfiltered the list equals evidence(b); a filter hides other groups but keeps #m-self/#m-inc; in-score tags stay on their rows; no match shows the empty state with Clear filters; no evidence, no bar
- QA-58 (S-24, feature): clicking a chip, typing and Clear filters re-render the list, count and chips in place and replaceState the address (m, sort, dir and hash kept, blank search not written); a second click unpresses a chip; a header pill to a hidden group clears the filter
- S-25 (F-1, Common): Visitors see every arrow (back links, previous and next model, the divergence key, the podium and card links, the unsorted column mark) in the site's own fonts and colours, never a system fallback glyph, and screen readers still hear its direction
- T-26 (S-25): Draw the left, right and up-down arrows in CSS (.arrow-l and .arrow-r masks of --arrow, --arrow-ud for the unsorted mark) instead of typing characters the self-hosted fonts lack, with the direction kept in screen-reader text or the link's words
- QA-59 (S-25, regression): no page file (index.html, model.html, app.js, model.js, render.js, site.css, data.js, og-template.html) contains a character the self-hosted fonts' unicode-range lacks, and the back, previous/next and divergence-key arrows use the drawn classes with their direction kept for screen readers
- S-26 (F-1, Common): Visitors compare models on the same evidence: the filter they set on one model page goes with them to the previous and next model, the switcher and the field charts, and they can split the evidence into what the score uses and what it does not
- T-27 (S-26): Carry the evidence filter (part, type, score, q) on every link to another model page, rewritten live as the filter changes (evCarry, evCarried, carryLinks), while the back links to the board drop it
- QA-60 (S-26, feature): evCarry adds, replaces and removes the filter on a model link with m, sort and dir kept; model page links to other models carry it from the address and live after a chip or search, the back links never do, the board's links never do, and a model with no evidence ignores a carried filter but keeps it
- T-28 (S-26): Add In score / Not in score chips (evInScore: a measurement is in score when the calculation used it, the same rule as the "in score" tag) with live counts, kept in the address as &score=in|out
- QA-61 (S-26, feature): for every model the In score count equals calc.length and In plus Not in equals all items; ?score=in and ?score=out list only those items; picking the chip writes &score=in into the address

- S-27 (F-1, Common): Visitors and the crawlers that read the site see who publishes it: Solarity AI in the page author, a brand row closing every footer, the publisher in the board's JSON-LD and a small corner mark on the share image, never over the data
- T-29 (S-27): Add the author meta, the .fbrand footer row (Made by Solarity AI™, Always Better., the © and trademark line with an absolute license link) to both pages, a JSON-LD publisher to the board, and a 24 px corner mark to og-template.html; regenerate og.png
- QA-62 (S-27, feature): both pages carry the Solarity AI author meta and end the footer with the .fbrand row (brand link with ™, Always Better., © 2026 line, absolute license link); the board's old "Built by" credit is gone
- QA-63 (S-27, feature): the board's JSON-LD parses and names Solarity AI LLC (https://solarityai.com) as its publisher Organization
- QA-64 (S-27, feature): og-template.html pins a 24 px "by Solarity AI" mark in the top margin, clear of the data card; the GitHub social preview is 1280x640
- S-28 (F-1, Occasional): Screen reader users and visitors who open a bad link get pages that hold together: every control's spoken name starts with its visible words, headings descend in order, a long unknown model link wraps instead of widening the page, and the In score tag follows the scoring rule
- T-30 (S-28): Fix the 4 page bugs from the 2026-12-07 QA run (#121): the no-data sort button keeps its visible text as its name (its aria-labels dropped, sr-only ", not sortable"), sr-only h2s "Score breakdown" and "Field comparison" on the model page, overflow-wrap:anywhere on both slug echoes, and evInScore skips non-numeric values
- QA-65 (S-28, regression): model.html?m=<300 x> renders the not-found sentence as .nf-sub, and site.css breaks #m-org and .nf-sub anywhere, so the page never overflows (#122)
- QA-66 (S-28, regression): the disabled Condescension sort button reads "Condescension no data yet, not sortable" from its own text: app.js sets no aria-label and drops index.html's "Sort by" one, while sortable buttons keep theirs (#123)
- QA-67 (S-28, regression): on model.html?m=google, meta and openai every heading is at most 1 level below the one before, starting from the h1 (#124)
- QA-68 (S-28, regression): evInScore marks a non-numeric measurement not in score and the next numeric row of the same benchmark and metric in score, as scripts/score.mjs does (#125)
- S-29 (F-1, Common): Visitors in both light and dark themes read podium breakdown links, unranked rows, coverage misses, previous-version evidence rows, gap rows and disabled filter chips at 4.5:1 or higher contrast
- T-31 (S-29): Remove sub-1.0 text-fading opacity rules in site.css (.pod-cta, tr.is-unranked-row td, .detail li:has(.tag-prev), .evf-chip:disabled, .cov-cell.is-miss, .mb-row.is-gap-row) and add a class-level contrast guard in tests/ui.test.mjs
- QA-70 (S-29, regression): no text-bearing rule in site.css fades text below 4.5:1 contrast with opacity < 1, and --muted, --accent and --hot-ink stay at 4.5:1 or higher on --bg, --bg2 and --surface-solid in dark and light themes

## Runs

### Run 2026-11-29-01-14-321b

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-1 | fail (expected) | pass | T-1 (#12) |
| QA-2 | fail (expected) | pass | T-1 (#12) |
| QA-3 | fail (expected) | pass | T-2 (#14) |
| QA-4 | fail (expected) | pass | T-2 (#14) |
| QA-5 | fail (expected) | pass | T-3 (#16) |
| QA-6 | fail (expected) | pass | T-3 (#16) |
| QA-7 | fail (expected) | pass | T-4 (#18) |
| QA-8 | fail (expected) | pass | T-4 (#18) |
| QA-9 | fail (expected) | pass | T-5 (#20) |
| QA-10 | fail (expected) | pass | T-5 (#20) |
| QA-11 | fail (expected) | pass | T-6 (#22) |
| QA-12 | fail (expected) | pass | T-6 (#22) |
| QA-13 | fail (expected) | pass | T-7 (#24) |
| QA-14 | fail (expected) | pass | T-7 (#24) |
| QA-15 | fail (expected) | pass | T-8 (#26) |
| QA-16 | fail (expected) | pass | T-8 (#26) |
| QA-17 | fail (expected) | pass | T-9 (#28) |
| QA-18 | fail (expected) | pass | T-9 (#28) |
| QA-19 | fail (expected) | pass | T-10 (#30) |
| QA-20 | fail (expected) | pass | T-10 (#30) |
| QA-21 | fail (expected) | pass | T-11 (#32) |
| QA-22 | fail (expected) | pass | T-11 (#32) |
| QA-23 | fail (expected) | pass | T-12 (#34) |
| QA-24 | fail (expected) | pass | T-12 (#34) |
| QA-25 | fail (expected) | pass | T-13 (#36) |
| QA-26 | fail (expected) | pass | T-13 (#36) |
| QA-27 | fail (expected) | pass | T-14 (#38) |
| QA-28 | fail (expected) | pass | T-14 (#38) |
| QA-29 | fail (expected) | pass | T-15 (#40) |
| QA-30 | fail (expected) | pass | T-15 (#40) |
| QA-31 | fail (expected) | pass | T-16 (#42) |
| QA-32 | fail (expected) | pass | T-16 (#42) |
| QA-33 | fail (expected) | pass | T-17 (#44) |
| QA-34 | fail (expected) | pass | T-17 (#44) |
| QA-35 | fail (expected) | pass | T-18 (#46) |
| QA-36 | fail (expected) | pass | T-18 (#46) |
| QA-37 | fail (expected) | pass | T-19 (#48) |
| QA-38 | fail (expected) | pass | T-19 (#48) |
| QA-39 | fail (expected) | pass | T-20 (#50) |
| QA-40 | fail (expected) | pass | T-20 (#50) |
| QA-41 | fail (expected) | pass | T-21 |
| QA-42 | fail (expected) | pass | T-21 |

### Run 2026-11-30-10-40-k5bd

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-7 | fail (expected) | pass | T-22 |
| QA-43 | fail (expected) | pass | T-22 |
| QA-44 | fail (expected) | pass | T-22 |
| QA-45 | fail (expected) | pass | T-22 |
| QA-46 | fail (expected) | pass | T-22 |
| QA-47 | fail (expected) | pass | T-22 |

### Run 2026-11-30-ux

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-15 | fail (expected, back-href assertion updated) | pass | T-23 |
| QA-48 | fail (expected) | pass | T-23 |
| QA-49 | fail (expected) | pass | T-23 |
| QA-50 | fail (expected) | pass | T-23 |
| QA-51 | fail (expected) | pass | T-23 |

### Run 2026-11-30-quick-wins

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-52 | fail (expected) | pass | T-24 |
| QA-53 | fail (expected) | pass | T-24 |
| QA-54 | fail (expected) | pass | T-24 |

### Run 2026-11-30-evidence-filter

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-55 | fail (expected) | pass | T-25 |
| QA-56 | fail (expected) | pass | T-25 |
| QA-57 | fail (expected) | pass | T-25 |
| QA-58 | fail (expected) | pass | T-25 |

### Run 2026-11-30-arrows-carry-score

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-56 | fail (expected, assertion updated: links to other models now carry the filter) | pass | T-27 |
| QA-57 | fail (expected, assertion updated: 8 chips) | pass | T-28 |
| QA-59 | fail (expected) | pass | T-26 |
| QA-60 | fail (expected) | pass | T-27 |
| QA-61 | fail (expected) | pass | T-28 |

### Run 2026-12-07-brand

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-27 | pass (assertion updated: comments, such as the SPDX line, are skipped in the no-URL check) | pass | T-29 |
| QA-62 | fail (expected) | pass | T-29 |
| QA-63 | fail (expected) | pass | T-29 |
| QA-64 | fail (expected) | pass | T-29 |

### Run 2026-12-07-qa-coverage

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-49 | pass (assertion updated: the field charts are found by their new h2, id h-field) | pass | T-30 |
| QA-65 | fail (expected) | pass | T-30 |
| QA-66 | fail (expected) | pass | T-30 |
| QA-67 | fail (expected) | pass | T-30 |
| QA-68 | fail (expected) | pass | T-30 |

### Run 2026-12-17-firefox-contrast

| Case | Before | After | Work item |
| --- | --- | --- | --- |
| QA-70 | fail (expected) | pass | T-31 |
