# Design

Sister site of the [LLM IQ Leaderboard](https://solarity-ai.github.io/llm-iq-leaderboard/): same type, layout rhythm and
dark "observatory readout" base, with a warm warning accent instead of gold so the two read as related but distinct.

## Tokens

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--bg` / `--bg2` | `#0b0d14` / `#11141e` | `#f6f4ee` / `#ece8de` | page background gradient |
| `--fg` / `--muted` | `#ecebe6` / `#9a9cab` | `#16171d` / `#5d5f6b` | text |
| `--accent` | `#f0a04b` | `#9a5410` | links, eyebrows, focus ring, No. 1 |
| `--calm` | `#5fdcb6` | `#0d8a68` | band 0–19, Chill |
| `--fussy` | `#8ed48e` | `#3f8a2e` | band 20–39, Mildly fussy |
| `--warm` | `#f0c24b` | `#8a5600` | band 40–59, Has notes |
| `--manager` | `#f08c42` | `#b5520f` | band 60–79, Wants your manager |
| `--hot` | `#ef5a3c` | `#c2381c` | band 80–100, Full Karen |
| `--<band>-ink` | same as fill | darker, ≥4.5:1 on `--bg`/`--bg2` | small text and badges in that band |

- Never pink or magenta (owner rule). The meter runs teal → green → amber → orange → red-orange.
- 1 colour per label: `heat()`/`heatInk()` in `render.js` pick the band by the same 20/40/60/80 cuts as `scripts/score.mjs`,
  so every view (podium, table, tier list, charts, cards, coverage, model hero) shows a label in the same colour.
- Fonts (self-hosted): Instrument Serif for display and big numbers, Manrope for body, IBM Plex Mono for labels and data.

## Layout

1. Header: eyebrow with the data date, serif `h1` with the accent word in italics, 1-sentence lede, meta line.
2. Sample banner, only while `SAMPLE` is true.
3. Podium: "Top 3 Karens", 3 cards; No. 1 leads in a wider column (1.3fr) with a larger score and a wash in its band
   colour; 1 column under 720 px.
4. Board, straight after the podium so the full ranking is the first thing after the top 3: 1 table of 10,
   sortable column buttons; no search or paging (10 rows). Each row has `id="row-<slug>"`. A part no model has
   data for yet (condescension today) shows "no data yet" under its header and cannot be sorted; this is derived
   from the data, so the column sorts again once a benchmark covers it.
5. At a glance: tier list and refusals-vs-lecturing profile, open. The 0–100 score chart and the average split only
   repeat the table's order, so they are folded into 1 closed `<details>` ("Same ranking, 2 more ways") below them.
6. Benchmark coverage matrix.
7. Model cards: 1 `<details>` per model. Closed: Karen Score, label, the 3 part scores. Open: every measurement with
   its source link, incidents (marked anecdotal), self-reported numbers, notes.
8. Method, then footer with sources; its last row (`.fbrand`, set apart by a rule) is the Solarity AI brand line:
   "Made by Solarity AI™", "Always Better.", then the © and trademark line on its own row. Both pages.
9. Model page (`model.html?m=<company slug>`), opened from the podium, the table's model name and each card: back
   link, model name, score with label and a 0–100 band meter (5 segments, its band lit, a pin at the score; dashed
   when unscored), the 3 part bars, a facts list (rank, type, web visits, OpenRouter share, smarts), the 10-model
   switcher, then this model's own answer first: the full calculation and its shared-benchmark coverage, then the
   field comparison (average split and profile), every measurement by part with its source, self-reported numbers,
   incidents, then links to the previous and next model. 1 column under 720 px. Its back links ("All 10 models" with
   a drawn left arrow, and the footer) land on the model's row in the board (`./?sort…#row-<slug>`), highlighted by
   `:target`. The score math and the field comparison each open with a screen-reader-only h2 ("Score breakdown",
   "Field comparison"), so headings step h1, h2, h3. An unknown slug is echoed in a sentence that wraps anywhere.
10. Evidence filter (model page), between the Evidence heading and its list: a search box (benchmark, metric, test,
   source; every word must match), Part chips (Refusals, Lecturing, Condescension; only measurements have a part),
   Source chips (Benchmark, Self-reported, Incident) and Score chips (In score, Not in score: the measurements the
   calculation uses, the same rule as the "in score" tag; self-reported and incidents are never in it), each with the
   count picking it would show, then "<shown> of <total> items" and Clear filters. No match shows an empty state with
   its own Clear filters. Chips are the `.uchip` pill, pressed in the current-model accent; on phones each chip row
   scrolls inside itself. The filter lives in the address (`&part=&type=&score=&q=`, replaced, not pushed), so a shared
   link opens the same view. Links to other models (previous and next, the switcher, the field charts) carry it, live,
   so the next model opens on the same evidence; the back links go to the board and drop it. A model with no evidence
   shows no filter and ignores a carried one, but keeps it in the address and passes it on. Unfiltered, the list is the
   same as before.

## Voice

Funny labels ("Wants your manager"), strict numbers: every number links to its source. "Karen" describes model
behaviour only, and the method section says so.

## Rules

- No third-party loads; Content-Security-Policy without inline script (tests enforce both).
- Fits a 360 px phone with no sideways page scroll; the table scrolls inside its own box.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Arrows are drawn, never typed: the self-hosted fonts lack the left, right and up-down arrow characters, so a typed one
  falls back to a system font. Use `.arrow-l` / `.arrow-r` (a `currentColor` mask of `--arrow`) and `--arrow-ud` for
  the unsorted column mark, with the direction in screen-reader text or the link's words (test QA-59).
