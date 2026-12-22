// SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
// SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
// Loads the board, a model page and every file they name from the local server once, then stops.
// Run: npm start -- --check
export async function checkSite(server) {
  await new Promise(ready => server.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const files = new Set(["index.html", "model.html"]);
  try {
    for (const file of files) {
      const answer = await fetch(base + file);
      if (!answer.ok) throw new Error(`${file} answered ${answer.status}`);
      const text = await answer.text();
      if (!file.endsWith(".html")) continue;
      for (const [, name] of text.matchAll(/(?:src|href)="(?!https?:|#|data:|mailto:)([^"?#]+\.(?:css|js|png))/g)) files.add(name.replace(/^\.?\//, ""));
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
  console.log(`OK: the board, the model page and their ${files.size - 2} files answered`);
}
