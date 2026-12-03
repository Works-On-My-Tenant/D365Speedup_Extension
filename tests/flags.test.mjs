import { test } from "node:test";
import assert from "node:assert/strict";
import { renderFlags, urlWithFlags } from "../dist/flags.js";

const names = [
  "FCB.EnableModernAuditHistoryGrid",
  "DisableFormHandlers",
  "DisableWebResourceControls",
  "DisableFormLibraries",
  "DisableGridHandlers",
  "DisableViewScripts",
];

test("adds every flag as a query parameter before the fragment without changing the existing query", () => {
  for (const name of names) {
    assert.equal(
      urlWithFlags("https://org.crm.dynamics.com/main.aspx?appid=one&data=a%2Bb#record", [name]),
      `https://org.crm.dynamics.com/main.aspx?appid=one&data=a%2Bb&flags=${name}=true#record`,
    );
    assert.equal(
      urlWithFlags("https://org.crm.dynamics.com/main.aspx#record", [name]),
      `https://org.crm.dynamics.com/main.aspx?flags=${name}=true#record`,
    );
  }
});

test("combines selected flags with existing flags, replaces old values, and avoids duplicates", () => {
  const result = urlWithFlags(
    "https://org.crm.dynamics.com/main.aspx?appid=1&flags=OldFlag%3Dtrue%2CDisableFormHandlers%3Dfalse&foo=a%20b&flags=Extra=true,DisableGridHandlers=false#page",
    ["DisableFormHandlers", "DisableGridHandlers", "DisableFormHandlers"],
  );
  assert.equal(result,
    "https://org.crm.dynamics.com/main.aspx?appid=1&foo=a%20b&flags=OldFlag=true,Extra=true,DisableFormHandlers=true,DisableGridHandlers=true#page");
  assert.equal(new URL(result).searchParams.getAll("flags").length, 1);
  assert.equal(urlWithFlags("https://org.crm.dynamics.com/", names),
    `https://org.crm.dynamics.com/?flags=${names.map(name => `${name}=true`).join(",")}`);
});

test("rejects unknown flags and unsafe or unavailable tab URLs", () => {
  assert.throws(() => urlWithFlags("https://org.crm.dynamics.com/", []), /Select at least one/);
  assert.throws(() => urlWithFlags("https://org.crm.dynamics.com/", ["DisableFormHandlers", "Unknown"]), /Unknown/);
  for (const url of ["", "chrome://extensions", "http://org.crm.dynamics.com/", "https://org.crm.dynamics.com.evil.example/"]) {
    assert.throws(() => urlWithFlags(url, ["DisableFormHandlers"]), /valid Dynamics|HTTPS Dynamics/);
  }
});

test("multiple selections open one tab, deselection works, and failures are reported", async () => {
  class Element {
    children = [];
    events = {};
    hidden = false;
    textContent = "";
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(name, callback) { this.events[name] = callback; }
  }
  const previousDocument = globalThis.document;
  const previousChrome = globalThis.chrome;
  const previousError = console.error;
  globalThis.document = { createElement: () => new Element() };
  let activeUrl = "https://first.crm.dynamics.com/main.aspx?appid=one";
  const opened = [];
  globalThis.chrome = {
    tabs: {
      query: async () => [{ url: activeUrl }],
      create: async ({ url }) => { opened.push(url); },
    },
  };
  console.error = () => {};
  try {
    const container = new Element();
    renderFlags(container);
    const [note, error, open, ...cards] = container.children[0].children;
    assert.equal(cards.length, names.length);
    assert.equal(open.disabled, true);
    for (const [index, card] of cards.entries()) {
      assert.ok(card.children[1].textContent);
      assert.equal(card.children[2].textContent, `${names[index]}=true`);
    }
    const toggle = (index, checked) => {
      const checkbox = cards[index].children[0].children[0];
      checkbox.checked = checked;
      checkbox.events.change();
    };
    toggle(1, true);
    toggle(2, true);
    toggle(3, true);
    toggle(2, false);
    assert.equal(open.disabled, false);
    assert.equal(opened.length, 0);
    activeUrl = "https://other.crm.dynamics.com/main.aspx?appid=2#view";
    await open.events.click();
    assert.deepEqual(opened, [
      "https://other.crm.dynamics.com/main.aspx?appid=2&flags=DisableFormHandlers=true,DisableFormLibraries=true#view",
    ]);
    toggle(1, false);
    toggle(3, false);
    assert.equal(open.disabled, true);
    toggle(0, true);
    activeUrl = "https://example.com/";
    await open.events.click();
    assert.equal(error.hidden, false);
    assert.match(error.textContent, /HTTPS Dynamics/);
    assert.equal(opened.length, 1);
    activeUrl = "https://org.crm.dynamics.com/main.aspx";
    chrome.tabs.create = async () => { throw new Error("Cannot open tab"); };
    await open.events.click();
    assert.equal(error.hidden, false);
    assert.match(error.textContent, /Cannot open tab/);
    let resolveQuery;
    chrome.tabs.query = () => new Promise(resolve => { resolveQuery = resolve; });
    chrome.tabs.create = async ({ url }) => { opened.push(url); };
    const pending = open.events.click();
    toggle(4, true);
    assert.equal(open.disabled, true);
    resolveQuery([{ url: "https://org.crm.dynamics.com/main.aspx" }]);
    await pending;
    assert.equal(opened[1], "https://org.crm.dynamics.com/main.aspx?flags=FCB.EnableModernAuditHistoryGrid=true");
    assert.equal(open.disabled, false);
    assert.equal(error.hidden, true);
  } finally {
    globalThis.document = previousDocument;
    globalThis.chrome = previousChrome;
    console.error = previousError;
  }
});
