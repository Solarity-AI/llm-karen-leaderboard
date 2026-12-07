// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Repo-wide Solarity AI attribution (issue #72). The page footer, JSON-LD and share image are QA-62 to QA-64 in ui.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("llms.txt at the site root names the publisher", () => {
  assert.match(read("llms.txt"), /^Publisher: Solarity AI LLC \(https:\/\/solarityai\.com\)$/m);
});

test("README, AGENTS.md, CITATION.cff and package.json carry the attribution", () => {
  const readme = read("README.md").split("\n");
  assert.match(readme.slice(0, 10).join("\n"), /<img src="docs\/assets\/solarity-ai-logo\.png" alt="Solarity AI"/);
  assert.match(readme.slice(-10).join("\n"), /Solarity AI LLC/);
  assert.match(read("AGENTS.md").split("\n")[0], /by Solarity AI/);
  assert.match(read("CITATION.cff"), /name: "Solarity AI LLC"/);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.author.name, "Solarity AI LLC");
  assert.ok(pkg.homepage);
  for (const f of ["docs/assets/solarity-ai-logo.png", "docs/assets/solarity-ai-mark.png", "docs/assets/social-preview.png", "TRADEMARKS.md"]) {
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  }
});

test("the LICENSE stays the Solarity AI Use License", () => {
  assert.match(read("LICENSE"), /^Solarity AI Use License\n\nCopyright \(c\) 2026 Solarity AI LLC\./);
});

const registered = new RegExp("Solarity AI\u00AE"); // ® is for registered marks only

test("every owned source file has an SPDX copyright line; no ® next to the brand", () => {
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: new URL("..", import.meta.url), encoding: "utf8" })
    .split("\n").filter((f) => /\.(m?js|css|html)$/.test(f) && f !== "data.js" && existsSync(new URL(`../${f}`, import.meta.url)));
  assert.ok(files.length > 20, "lists the source files");
  for (const f of files) {
    assert.match(read(f), /SPDX-FileCopyrightText: 2026 Solarity AI LLC <https:\/\/solarityai\.com>/, f);
    assert.match(read(f), /SPDX-License-Identifier: LicenseRef-Solarity-AI-Use/, f);
  }
  for (const f of [...files, "README.md", "AGENTS.md", "llms.txt", "TRADEMARKS.md", "CITATION.cff"]) assert.doesNotMatch(read(f), registered, f);
});
