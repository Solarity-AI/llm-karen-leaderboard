// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const model = readFileSync(new URL("../model.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../fonts.css", import.meta.url), "utf8");

test("the board and the model page load no third-party resources (fonts are self-hosted)", () => {
  for (const page of [html, model]) {
    // canonical links are not fetched by browsers, so they are not loads
    const loads = [...page.matchAll(/<(?:link|script|img|iframe)[^>]+(?:href|src)="([^"]+)"[^>]*>/g)].filter(m => !/rel="canonical"/.test(m[0])).map(m => m[1]);
    assert.ok(loads.length >= 5, "found the page's own scripts and styles");
    assert.deepEqual(loads.filter(u => /^https?:|^\/\//.test(u)), []);
  }
  // comments are never fetched (the SPDX line names https://solarityai.com)
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /https?:\/\//);
});

test("CSP only allows same-origin fonts", () => {
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /font-src 'self'/);
});

test("the Site workflow deploys every file the page needs", () => {
  const wf = readFileSync(new URL("../.github/workflows/site.yml", import.meta.url), "utf8");
  for (const f of ["index.html", "model.html", "app.js", "render.js", "model.js", "data.js", "fonts.css", "site.css", "og.png", "robots.txt", "sitemap.xml"]) assert.ok(wf.includes(f), f);
  assert.match(wf, /cp -r fonts/);
});
