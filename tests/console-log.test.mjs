import { test } from "node:test";
import assert from "node:assert/strict";
import { ConsoleLogService } from "../dist/consoleLogService.js";
import { renderConsoleLog } from "../dist/consoleLog.js";

function mockChrome() {
  const data = {};
  const commands = [];
  const attached = new Set();
  let url = "https://example.crm.dynamics.com/main.aspx";
  let commandFailure = "";
  let storageFailure = false;
  const api = {
    tabs: { get: async () => ({ url }) },
    storage: { session: {
      get: async key => ({ [key]: structuredClone(data[key]) }),
      set: async value => {
        if (storageFailure) throw new Error("Session storage is full");
        Object.assign(data, structuredClone(value));
      },
      remove: async key => { delete data[key]; },
    } },
    debugger: {
      attach: async ({ tabId }) => {
        if (attached.has(tabId)) throw new Error("Another debugger is attached");
        attached.add(tabId);
      },
      detach: async ({ tabId }) => { attached.delete(tabId); },
      sendCommand: async (target, method) => {
        commands.push({ target, method });
        if (method === commandFailure) throw new Error(`${method} failed`);
      },
    },
  };
  return { api, commands, attached, setUrl: value => { url = value; }, fail: value => { commandFailure = value; }, failStorage: value => { storageFailure = value; } };
}

test("captures buffered and new errors for the selected tab, retains them across service restarts, and stops cleanly", async () => {
  const previous = globalThis.chrome;
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  try {
    const service = new ConsoleLogService();
    assert.equal((await service.handle({ action: "start", tabId: 7 })).active, true);
    assert.deepEqual(mock.commands.map(item => item.method), ["Runtime.enable", "Log.enable", "Target.setAutoAttach"]);
    service.onEvent({ tabId: 7 }, "Runtime.consoleAPICalled", {
      type: "error", timestamp: 123, args: [{ value: "Error:" }, { description: "bad <script>" }],
      stackTrace: { callFrames: [{ url: "https://example.crm.dynamics.com/app.js", lineNumber: 3, columnNumber: 4 }] },
    });
    service.onEvent({ tabId: 7 }, "Runtime.exceptionThrown", {
      timestamp: 124, exceptionDetails: { text: "Uncaught", exception: { description: "Error: broken" }, url: "app.js", lineNumber: 0, columnNumber: 1 },
    });
    service.onEvent({ tabId: 7 }, "Log.entryAdded", { entry: { level: "error", text: "HTTP 500", timestamp: 125 } });
    service.onEvent({ tabId: 7 }, "Runtime.consoleAPICalled", { type: "log", args: [{ value: "ignored" }] });
    service.onEvent({ tabId: 8 }, "Log.entryAdded", { entry: { level: "error", text: "wrong tab" } });
    const state = await service.handle({ action: "status", tabId: 7 });
    assert.deepEqual(state.entries.map(entry => entry.message), ["Error: bad <script>", "Error: broken", "HTTP 500"]);
    assert.equal(state.entries[0].location, "https://example.crm.dynamics.com/app.js:4:5");
    assert.equal(state.entries[1].location, "app.js:1:2");
    assert.deepEqual(await new ConsoleLogService().handle({ action: "status", tabId: 7 }), state);
    await service.handle({ action: "stop", tabId: 7 });
    assert.equal(mock.attached.has(7), false);
    assert.equal((await service.handle({ action: "status", tabId: 7 })).entries.length, 3);
    assert.equal((await service.handle({ action: "clear", tabId: 7 })).entries.length, 0);
    await service.removeTab(7);
    assert.equal((await service.handle({ action: "status", tabId: 7 })).active, false);
  } finally { globalThis.chrome = previous; }
});

test("limits history, reports unexpected detachment and sets up child frames", async () => {
  const previous = globalThis.chrome;
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  try {
    const service = new ConsoleLogService();
    await service.handle({ action: "start", tabId: 3 });
    service.onEvent({ tabId: 3 }, "Target.attachedToTarget", { sessionId: "child" });
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(mock.commands.some(command => command.target.sessionId === "child" && command.method === "Runtime.enable"));
    for (let i = 0; i < 205; i++) {
      service.onEvent({ tabId: 3 }, "Log.entryAdded", { entry: { level: "error", text: `${i}${"x".repeat(2200)}` } });
    }
    let state = await service.handle({ action: "status", tabId: 3 });
    assert.equal(state.entries.length, 200);
    assert.ok(state.entries[0].message.startsWith("5"));
    assert.equal(state.entries[0].message.length, 2003);
    service.onDetach({ tabId: 3, sessionId: "child" }, "target_closed");
    state = await service.handle({ action: "status", tabId: 3 });
    assert.equal(state.active, true);
    service.onDetach({ tabId: 3 }, "canceled_by_user");
    state = await service.handle({ action: "status", tabId: 3 });
    assert.equal(state.active, false);
    assert.match(state.warning, /disconnected.*canceled_by_user/);
  } finally { globalThis.chrome = previous; }
});

test("rejects unsafe tabs, rolls back failed startup and reports limited frame support", async () => {
  const previous = globalThis.chrome;
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  try {
    const service = new ConsoleLogService();
    mock.setUrl("https://example.com/");
    await assert.rejects(service.handle({ action: "start", tabId: 1 }), /HTTPS Dynamics/);
    mock.setUrl("https://example.crm.dynamics.com/");
    mock.fail("Runtime.enable");
    await assert.rejects(service.handle({ action: "start", tabId: 1 }), /Runtime.enable failed/);
    assert.equal(mock.attached.has(1), false);
    assert.equal((await service.handle({ action: "status", tabId: 1 })).active, false);
    mock.fail("Target.setAutoAttach");
    const result = await service.handle({ action: "start", tabId: 1 });
    assert.equal(result.active, true);
    assert.match(result.warning, /frames or workers may not be captured/);
    await assert.rejects(service.handle({ action: "start", tabId: 1 }), /already running/);
    await service.handle({ action: "stop", tabId: 1 });
    let queries = 0;
    mock.api.tabs.get = async () => ({ url: ++queries === 1 ? "https://example.crm.dynamics.com/" : "https://other.example/" });
    await assert.rejects(service.handle({ action: "start", tabId: 1 }), /environment changed/);
    assert.equal(mock.attached.has(1), false);
  } finally { globalThis.chrome = previous; }
});

test("warns when captured errors cannot be saved", async () => {
  const previous = globalThis.chrome;
  const previousError = console.error;
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  console.error = () => {};
  try {
    const service = new ConsoleLogService();
    await service.handle({ action: "start", tabId: 7 });
    mock.failStorage(true);
    service.onEvent({ tabId: 7 }, "Log.entryAdded", { entry: { level: "error", text: "lost error" } });
    await new Promise(resolve => setImmediate(resolve));
    mock.failStorage(false);
    const state = await service.handle({ action: "status", tabId: 7 });
    assert.match(state.warning, /Some errors could not be saved/);
    await service.handle({ action: "stop", tabId: 7 });
  } finally {
    globalThis.chrome = previous;
    console.error = previousError;
  }
});

test("stops capture when navigation leaves Dynamics or the tab URL is inaccessible", async () => {
  const previous = globalThis.chrome;
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  try {
    const service = new ConsoleLogService();
    await service.handle({ action: "start", tabId: 7 });
    await service.checkNavigation(7, "https://example.crm.dynamics.com/main.aspx");
    assert.equal((await service.handle({ action: "status", tabId: 7 })).active, true);
    mock.api.tabs.get = async () => ({ url: "https://example.crm.dynamics.com/", pendingUrl: "https://example.com/" });
    await service.checkNavigation(7);
    const result = await service.handle({ action: "status", tabId: 7 });
    assert.equal(result.active, false);
    assert.match(result.warning, /left Dynamics/);
    assert.equal(mock.attached.has(7), false);
    mock.api.tabs.get = async () => ({ url: "https://example.crm.dynamics.com/" });
    await service.handle({ action: "start", tabId: 7 });
    mock.api.tabs.get = async () => ({});
    await service.checkNavigation(7);
    assert.equal((await service.handle({ action: "status", tabId: 7 })).active, false);
  } finally { globalThis.chrome = previous; }
});

test("viewer starts, refreshes and stops capture, safely displaying errors and failures", async () => {
  class Element {
    children = [];
    events = {};
    hidden = false;
    disabled = false;
    textContent = "";
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(name, callback) { this.events[name] = callback; }
  }
  const original = { chrome: globalThis.chrome, document: globalThis.document, error: console.error };
  let active = false;
  let tab = 9;
  globalThis.document = { createElement: () => new Element() };
  globalThis.chrome = {
    tabs: { query: async () => [{ id: tab }] },
    runtime: { sendMessage: async ({ action }) => {
      if (action === "start") active = true;
      if (action === "stop") active = false;
      return { ok: true, state: { active, warning: "", entries: [{ timestamp: 1, location: "app.js:1", message: "<script>unsafe</script>" }] } };
    } },
  };
  console.error = () => {};
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    const container = new Element();
    renderConsoleLog(container);
    await settle();
    const [, status, error, controls, list] = container.children[0].children;
    const [start, stop, refresh] = controls.children;
    assert.equal(start.disabled, false);
    assert.equal(stop.disabled, true);
    start.events.click();
    await settle();
    assert.match(status.textContent, /Capture active/);
    assert.equal(list.children[0].children[1].textContent, "<script>unsafe</script>");
    assert.equal(start.disabled, true);
    tab = 10;
    refresh.events.click();
    await settle();
    assert.match(error.textContent, /active tab changed/);
    tab = 9;
    stop.events.click();
    await settle();
    assert.match(status.textContent, /Capture stopped/);
  } finally {
    globalThis.chrome = original.chrome;
    globalThis.document = original.document;
    console.error = original.error;
  }
});

test("viewer refreshes active capture without overlapping requests and exports the latest entries", async () => {
  class Element {
    children = [];
    events = {};
    isConnected = true;
    hidden = false;
    disabled = false;
    textContent = "";
    scrollTop = 0;
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(name, callback) { this.events[name] = callback; }
    click() { downloaded = { name: this.download, url: this.href }; }
    remove() {}
  }
  const original = {
    chrome: globalThis.chrome, document: globalThis.document, error: console.error,
    setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout,
    createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL,
  };
  const timers = new Map();
  let nextTimer = 0;
  let active = true;
  let entries = [];
  let fail = false;
  let pending;
  let downloaded;
  let blob;
  let revoked;
  const requests = [];
  globalThis.setTimeout = (callback, delay) => {
    const id = ++nextTimer;
    timers.set(id, { callback, delay });
    return id;
  };
  globalThis.clearTimeout = id => timers.delete(id);
  URL.createObjectURL = value => { blob = value; return "blob:console"; };
  URL.revokeObjectURL = value => { revoked = value; };
  globalThis.document = { createElement: () => new Element(), body: new Element() };
  globalThis.chrome = {
    tabs: { query: async () => [{ id: 9 }] },
    runtime: { sendMessage: async ({ action }) => {
      requests.push(action);
      if (fail) throw new Error("worker unavailable");
      if (pending) await pending;
      if (action === "stop") active = false;
      return { ok: true, state: { active, warning: "", entries: structuredClone(entries) } };
    } },
  };
  console.error = () => {};
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const runTimer = delay => {
    const [id, timer] = [...timers].find(([, value]) => value.delay === delay);
    timers.delete(id);
    timer.callback();
  };
  try {
    const container = new Element();
    renderConsoleLog(container);
    await settle();
    const panel = container.children[0];
    const [, status, error, controls, list] = panel.children;
    const [, stop, refresh, , exportButton] = controls.children;
    assert.equal(exportButton.disabled, true);
    assert.equal(timers.size, 1);
    let release;
    pending = new Promise(resolve => { release = resolve; });
    entries = [{ timestamp: 123, location: "app.js:1", message: "first" }];
    runTimer(2000);
    await settle();
    assert.equal(timers.size, 0);
    assert.equal(refresh.disabled, true);
    release();
    pending = undefined;
    await settle();
    assert.equal(list.children[0].children[1].textContent, "first");
    assert.equal(exportButton.disabled, false);
    entries.push({ timestamp: 124, location: "", message: "latest" });
    exportButton.events.click();
    await settle();
    assert.deepEqual(JSON.parse(await blob.text()), entries);
    assert.deepEqual(downloaded, { name: "d365-speedup-console-log.json", url: "blob:console" });
    assert.equal(list.children[0].children[1].textContent, "latest");
    runTimer(1000);
    assert.equal(revoked, "blob:console");
    const displayed = list.children[0];
    list.scrollTop = 42;
    runTimer(2000);
    await settle();
    assert.equal(list.children[0], displayed);
    assert.equal(list.scrollTop, 42);
    URL.createObjectURL = () => { throw new Error("Cannot create download"); };
    exportButton.events.click();
    await settle();
    assert.match(error.textContent, /Cannot create download/);
    assert.equal(timers.size, 0);
    URL.createObjectURL = value => { blob = value; return "blob:console"; };
    refresh.events.click();
    await settle();
    fail = true;
    runTimer(2000);
    await settle();
    assert.match(error.textContent, /Automatic refresh paused/);
    assert.equal(timers.size, 0);
    fail = false;
    refresh.events.click();
    await settle();
    assert.equal(timers.size, 1);
    active = false;
    runTimer(2000);
    await settle();
    assert.match(status.textContent, /Capture stopped/);
    assert.equal(timers.size, 0);
    active = true;
    refresh.events.click();
    await settle();
    stop.events.click();
    await settle();
    assert.match(status.textContent, /Capture stopped/);
    assert.equal(timers.size, 0);
    active = true;
    refresh.events.click();
    await settle();
    panel.isConnected = false;
    const before = requests.length;
    runTimer(2000);
    await settle();
    assert.equal(requests.length, before);
    assert.equal(timers.size, 0);
  } finally {
    globalThis.chrome = original.chrome;
    globalThis.document = original.document;
    globalThis.setTimeout = original.setTimeout;
    globalThis.clearTimeout = original.clearTimeout;
    URL.createObjectURL = original.createObjectURL;
    URL.revokeObjectURL = original.revokeObjectURL;
    console.error = original.error;
  }
});
