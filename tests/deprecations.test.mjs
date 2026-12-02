import { test } from "node:test";
import assert from "node:assert/strict";
import { loadSource, parseDeprecations, renderDeprecations } from "../dist/deprecations.js";

const now = new Date(2026, 10, 30, 12);
const parse = (markdown) => parseDeprecations(markdown, "Product", "https://example.com/article", now);

test("includes the 30-day boundary, future milestones and explicitly undated future releases", () => {
  const entries = parse(`
## Change
Deprecated on October 30, 2026. Removed on October 31, 2026.
Support ends on December 1, 2026.
## No announced date
The feature will be removed in a future release.
`);
  assert.deepEqual(entries.map((entry) => entry.date), ["October 31, 2026", "December 1, 2026", "Future release (date not announced)"]);
});

test("retains each feature in grouped Customer Insights tables and uses month precision when needed", () => {
  const entries = parse(`
## Features removed or deprecated in November 2026
### First feature
| **Status** | Removed as of November 2, 2026. |
### Second feature
| **Status** | Deprecated. |
## Features removed or deprecated in September 2026
### Old feature
| **Status** | Removed. |
`);
  assert.deepEqual(entries.map(({ title, date }) => [title, date]), [
    ["First feature", "November 2, 2026"],
    ["Second feature", "November 2026"],
  ]);
});

test("handles day-first dates, repeated dates, invalid dates and Markdown links", () => {
  const entries = parse(`
## Schedule
Effective from 1 December 2026, [the feature](https://example.com/December-3-2027) is removed.
The same change starts 1 December 2026. Invalid date: February 31, 2027.
`);
  assert.deepEqual(entries.map((entry) => entry.date), ["1 December 2026"]);
  assert.match(entries[0].context, /the feature/);
});

test("resolves nested includes relative to their containing files", async () => {
  const originalFetch = globalThis.fetch;
  const root = "https://raw.githubusercontent.com/MicrosoftDocs/example/main/docs/";
  const pages = {
    [`${root}source.md`]: "# Article\n[!INCLUDE [body](../shared/body.md)]",
    "https://raw.githubusercontent.com/MicrosoftDocs/example/main/shared/body.md": "## Feature\n[!INCLUDE [date](date.md)]",
    "https://raw.githubusercontent.com/MicrosoftDocs/example/main/shared/date.md": "Effective December 1, 2026.",
  };
  globalThis.fetch = async (url) => new Response(pages[url] ?? "", { status: pages[url] ? 200 : 404 });
  try {
    const markdown = await loadSource({ name: "Product", raw: `${root}source.md`, article: "https://example.com" });
    assert.deepEqual(parse(markdown).map((entry) => entry.date), ["December 1, 2026"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("reports a missing include instead of silently returning incomplete results", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => url.endsWith("source.md")
    ? new Response("[!INCLUDE [body](missing.md)]")
    : new Response("", { status: 404 });
  try {
    await assert.rejects(loadSource({
      name: "Product",
      raw: "https://raw.githubusercontent.com/MicrosoftDocs/example/main/source.md",
      article: "https://example.com",
    }), /HTTP 404/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("renders successful sources and reports failed sources without interpreting source text as HTML", async () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = globalThis.document;
  const originalError = console.error;
  class Element {
    children = [];
    isConnected = true;
    textContent = "";
    events = {};
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) {
      for (const child of this.children) child.isConnected = false;
      this.children = children;
    }
    addEventListener(event, handler) { this.events[event] = handler; }
    setAttribute() {}
  }
  globalThis.document = { createElement: () => new Element() };
  const past = new Date();
  past.setDate(past.getDate() - 3);
  const pastDate = past.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const older = new Date();
  older.setDate(older.getDate() - 10);
  const olderDate = older.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  globalThis.fetch = async (url) => url.includes("deprecations-sales.md")
    ? new Response("", { status: 503 })
    : new Response(`## Safe title\nEffective December 1, 2999, <script>alert('x')</script> is removed.\n## Earlier future\nRemoved on January 1, 2998.\n## Recent change\nDeprecated on ${pastDate}.\n## Older change\nDeprecated on ${olderDate}.\n## Undated change\nIt will be removed in a future release.`);
  console.error = () => {};
  try {
    const container = new Element();
    let returned = false;
    renderDeprecations(container, () => {
      returned = true;
      container.replaceChildren();
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    const panel = container.children[0];
    assert.match(panel.children[2].textContent, /Could not load: Dynamics 365 Sales/);
    const list = panel.children[3].children;
    assert.equal(list[0].textContent, "Upcoming (24)");
    assert.equal(list[25].textContent, "Last 30 days (16)");
    assert.equal(list[1].children[1].textContent, "Earlier future");
    const card = list[9];
    assert.equal(card.children[1].textContent, "Safe title");
    assert.ok(card.children[2].textContent.includes("alert('x')"));
    assert.equal(list[17].children[0].textContent.endsWith("Future release (date not announced)"), true);
    assert.equal(list[26].children[1].textContent, "Recent change");
    assert.equal(list[34].children[1].textContent, "Older change");
    panel.children[0].children[2].events.click();
    container.children[0].children[0].children[0].events.click();
    assert.equal(returned, true);
    await new Promise((resolve) => setTimeout(resolve, 50));
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.document = originalDocument;
    console.error = originalError;
  }
});
