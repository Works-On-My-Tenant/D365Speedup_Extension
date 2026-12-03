import { test } from "node:test";
import assert from "node:assert/strict";

test("non-Dynamics popup has a CSP-safe Close button; sidebar does not", async () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const originalChrome = globalThis.chrome;
  let closed = 0;
  const button = {
    events: {},
    addEventListener(name, callback) { this.events[name] = callback; },
  };
  const body = { innerHTML: "", classList: { add() {} } };
  globalThis.document = {
    body,
    getElementById: () => null,
    querySelector: (selector) => selector === ".not-d365-close" && body.innerHTML.includes('class="not-d365-close"') ? button : null,
  };
  globalThis.window = { location: { search: "" }, close: () => { closed++; } };
  globalThis.chrome = {
    tabs: { query: async () => [{ url: "https://example.com/" }] },
    storage: { local: { get: async () => ({}) } },
  };
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    await import("../dist/speedup.js?guard-popup");
    await settle();
    assert.match(body.innerHTML, /Not a Dynamics 365 page/);
    assert.doesNotMatch(body.innerHTML, /onclick\s*=/i);
    assert.equal(typeof button.events.click, "function");
    button.events.click();
    assert.equal(closed, 1);

    body.innerHTML = "";
    button.events = {};
    window.location.search = "?mode=sidebar";
    await import("../dist/speedup.js?guard-sidebar");
    await settle();
    assert.match(body.innerHTML, /Not a Dynamics 365 page/);
    assert.doesNotMatch(body.innerHTML, /not-d365-close/);
    assert.equal(button.events.click, undefined);
  } finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
    globalThis.chrome = originalChrome;
  }
});
