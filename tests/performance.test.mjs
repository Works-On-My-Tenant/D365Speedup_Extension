import { test } from "node:test";
import assert from "node:assert/strict";
import { readPagePerformance, renderPerformance } from "../dist/performance.js";

const navigation = {
  type: "navigate", startTime: 0,
  domainLookupStart: 2, domainLookupEnd: 5,
  connectStart: 5, connectEnd: 15,
  responseStart: 45, responseEnd: 65,
  domInteractive: 100, domContentLoadedEventEnd: 120, loadEventEnd: 200,
};

test("reads document navigation timings and reports unfinished milestones", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "performance");
  let current = navigation;
  Object.defineProperty(globalThis, "performance", { configurable: true, value: {
    getEntriesByType: type => type === "navigation" ? (current ? [current] : []) : [{}, {}],
  } });
  try {
    assert.deepEqual(readPagePerformance(), {
      navigationType: "navigate", dns: 3, connection: 10, timeToFirstByte: 45, response: 20,
      domInteractive: 100, domReady: 120, load: 200, resourceCount: 2,
    });
    current = { ...navigation, responseStart: 0, responseEnd: 0, domInteractive: 0, domContentLoadedEventEnd: 0, loadEventEnd: 0 };
    const loading = readPagePerformance();
    assert.equal(loading.timeToFirstByte, null);
    assert.equal(loading.response, null);
    assert.equal(loading.domReady, null);
    assert.equal(loading.load, null);
    current = undefined;
    assert.throws(readPagePerformance, /Navigation timing is not available/);
  } finally {
    if (previous) Object.defineProperty(globalThis, "performance", previous);
    else delete globalThis.performance;
  }
});

test("shows page metrics and public IP independently, handles failures, and refuses changed tabs", async () => {
  class Element {
    children = [];
    events = {};
    disabled = false;
    value = "";
    get textContent() { return this.value; }
    set textContent(value) { this.value = value; this.children = []; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(name, callback) { this.events[name] = callback; }
  }
  const original = {
    chrome: globalThis.chrome, document: globalThis.document,
    fetch: globalThis.fetch, error: console.error,
  };
  let tab = { id: 7, url: "https://org.crm.dynamics.com/main.aspx" };
  let executeError = false;
  let incomplete = false;
  let response = { ok: true, json: async () => ({ ip: "2001:db8::1" }) };
  const fetchCalls = [];
  globalThis.document = { createElement: () => new Element() };
  globalThis.chrome = {
    tabs: { query: async () => [tab] },
    scripting: { executeScript: async ({ target }) => {
      assert.equal(target.tabId, 7);
      if (executeError) throw new Error("Cannot access page");
      if (incomplete) return [{ result: {} }];
      return [{ result: {
        navigationType: "reload", dns: 3, connection: 10, timeToFirstByte: 45, response: 20,
        domInteractive: 100, domReady: 120, load: null, resourceCount: 2,
      } }];
    } },
  };
  globalThis.fetch = async (url, options) => { fetchCalls.push({ url, options }); return response; };
  console.error = () => {};
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    const container = new Element();
    renderPerformance(container);
    await settle();
    const [, refresh, results] = container.children[0].children;
    const [page, ip] = results.children;
    assert.equal(ip.textContent, "Public IP (ipify): 2001:db8::1");
    const rows = page.children[1].children;
    assert.equal(rows[1].textContent, "reload");
    assert.equal(rows[7].textContent, "45.0 ms");
    assert.equal(rows[15].textContent, "Unavailable or loading");
    assert.equal(rows[17].textContent, "2");
    assert.equal(fetchCalls[0].url, "https://api.ipify.org/?format=json");
    assert.equal(fetchCalls[0].options.credentials, "omit");
    assert.equal(refresh.disabled, false);

    response = { ok: false, status: 503 };
    refresh.events.click();
    await settle();
    assert.match(ip.textContent, /HTTP 503/);
    assert.equal(page.children[1].children[7].textContent, "45.0 ms");
    response = { ok: true, json: async () => ({ ip: "<script>" }) };
    executeError = true;
    refresh.events.click();
    await settle();
    assert.match(page.textContent, /Cannot access page/);
    assert.match(ip.textContent, /invalid IP/);

    executeError = false;
    response = { ok: true, json: async () => ({ ip: "203.0.113.1" }) };
    incomplete = true;
    refresh.events.click();
    await settle();
    assert.match(page.textContent, /performance data.*incomplete/i);
    incomplete = false;
    tab = { id: 8, url: "https://other.crm.dynamics.com/" };
    refresh.events.click();
    await settle();
    assert.match(page.textContent, /active tab changed/);
    assert.match(ip.textContent, /203\.0\.113\.1/);
    tab = { id: 7, url: "https://example.com/" };
    refresh.events.click();
    await settle();
    assert.match(page.textContent, /HTTPS Dynamics/);
  } finally {
    globalThis.chrome = original.chrome;
    globalThis.document = original.document;
    globalThis.fetch = original.fetch;
    console.error = original.error;
  }
});
