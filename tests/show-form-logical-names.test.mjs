import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../dist/showFormLogicalNames.js";
import { renderFormLogicalNames } from "../dist/formLogicalNamesPanel.js";

class Element {
  constructor(tagName, attributes = {}) {
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attributes };
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.textContent = "";
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  get firstChild() { return this.children[0] ?? null; }
  insertBefore(child, reference) {
    child.parentNode = this;
    const index = reference ? this.children.indexOf(reference) : this.children.length;
    this.children.splice(index, 0, child);
  }
  remove() {
    this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  querySelector(selector) {
    assert.equal(selector, 'label[id$="-field-label"]');
    return descendants(this).find(item => item.tagName === "LABEL" && item.getAttribute("id")?.endsWith("-field-label")) ?? null;
  }
}

function descendants(element) {
  return element.children.flatMap(child => [child, ...descendants(child)]);
}

function fixture({ pageType = "entityrecord", formType = 2 } = {}) {
  const root = new Element("main");
  const document = {
    createElement: name => new Element(name),
    querySelectorAll: selector => {
      if (selector === "[data-id]") return descendants(root).filter(element => element.getAttribute("data-id"));
      if (selector === "[data-d365-speedup-logical-name]") {
        return descendants(root).filter(element => element.getAttribute("data-d365-speedup-logical-name"));
      }
      assert.fail(`Unexpected selector: ${selector}`);
    },
  };
  const controls = [];
  const sections = [];
  const tabs = [{ getName: () => "summary_tab", sections: { get: () => sections } }];
  const win = {
    location: { search: `?pagetype=${pageType}`, hash: "" },
    document,
    Xrm: { Page: { ui: { getFormType: () => formType, controls: { get: () => controls }, tabs: { get: () => tabs } } } },
  };
  const add = (parent, tag, attributes = {}) => {
    const element = new Element(tag, attributes);
    parent.insertBefore(element, null);
    return element;
  };
  const field = (controlName, logicalName, labelText) => {
    controls.push({ getName: () => controlName, getAttribute: () => ({ getName: () => logicalName }) });
    const container = add(root, "div", { "data-id": `${controlName}-FieldSectionItemContainer` });
    const label = add(container, "label", { id: `id-${controlName}-field-label` });
    label.textContent = labelText;
    return { container, label };
  };
  return { root, document, controls, sections, tabs, win, add, field };
}

test("adds separate field, tab and section badges and removes only owned badges", async () => {
  const previous = globalThis.window;
  const f = fixture();
  globalThis.window = f.win;
  try {
    const tab = f.add(f.root, "li", { "data-id": "tablist-summary_tab" });
    const tabLabel = f.add(tab, "span");
    tabLabel.textContent = "Summary";
    f.sections.push({ getName: () => "general_section" });
    f.sections.push({ getName: () => "general_section" });
    const section = f.add(f.root, "section", { "data-id": "general_section" });
    const heading = f.add(section, "h2");
    heading.textContent = "General";
    const body = f.field("name", "name", "Account Name");
    const second = f.field("name1", "name", "Other Name");
    f.controls.push({ getName: () => "webresource", getAttribute: () => null });
    const unrelated = f.add(f.root, "span");
    unrelated.textContent = "Keep me";

    assert.match(await run({ action: "show" }), /Added 4 logical name badge/);
    assert.equal(body.container.children[0].textContent, "name");
    assert.equal(second.container.children[0].textContent, "name");
    assert.equal(body.label.textContent, "Account Name");
    assert.equal(tab.children[0].textContent, "summary_tab");
    assert.equal(section.children[0].textContent, "general_section");
    assert.equal(body.container.children[0].getAttribute("aria-hidden"), "true");
    assert.match(await run({ action: "show" }), /Added 4 logical name badge/);
    assert.equal(f.document.querySelectorAll("[data-d365-speedup-logical-name]").length, 4);
    body.label.textContent = "Changed by form";
    assert.match(await run({ action: "restore" }), /Removed 4/);
    assert.equal(body.label.textContent, "Changed by form");
    assert.equal(tabLabel.textContent, "Summary");
    assert.equal(heading.textContent, "General");
    assert.equal(unrelated.textContent, "Keep me");
    assert.match(await run({ action: "restore" }), /Removed 0/);
  } finally {
    globalThis.window = previous;
  }
});

test("reports unmatched items and includes controls loaded after Show", async () => {
  const previous = globalThis.window;
  const f = fixture();
  globalThis.window = f.win;
  try {
    f.controls.push({ getName: () => "missing", getAttribute: () => ({ getName: () => "missing" }) });
    assert.match(await run({ action: "show" }), /2 field, tab, or section item\(s\) could not be matched/);
    f.add(f.root, "div", { "data-id": "tablist-summary_tab" });
    f.field("later", "emailaddress1", "Email");
    assert.match(await run({ action: "show" }), /Added 2 logical name badge/);
    assert.match(await run({ action: "show" }), /1 field, tab, or section item\(s\) could not be matched/);
  } finally {
    globalThis.window = previous;
  }
});

test("reports a failed control without preventing other badges", async () => {
  const previous = globalThis.window;
  const previousWarn = console.warn;
  const f = fixture();
  globalThis.window = f.win;
  console.warn = () => {};
  try {
    f.controls.push({ getAttribute: () => { throw new Error("Unavailable"); } });
    f.field("name", "name", "Name");
    const result = await run({ action: "show" });
    assert.match(result, /Added 1 logical name badge/);
    assert.match(result, /field name: Unavailable/);
  } finally {
    globalThis.window = previous;
    console.warn = previousWarn;
  }
});

test("rejects non-form pages and invalid actions, and supports read-only record forms", async () => {
  const previous = globalThis.window;
  try {
    globalThis.window = fixture({ pageType: "entitylist" }).win;
    await assert.rejects(run({ action: "show" }), /record form/);
    globalThis.window = fixture({ formType: 0 }).win;
    await assert.rejects(run({ action: "show" }), /record form/);
    globalThis.window = fixture({ formType: 3 }).win;
    assert.match(await run({ action: "show" }), /Added 0/);
    await assert.rejects(run({ action: "unknown" }), /Choose whether/);
  } finally {
    globalThis.window = previous;
  }
});

test("the two buttons run their actions directly, show results and report errors", async () => {
  class PanelElement {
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
  const previousDocument = globalThis.document;
  const previousError = console.error;
  globalThis.document = { createElement: () => new PanelElement() };
  console.error = () => {};
  const calls = [];
  let resolveShow;
  const container = new PanelElement();
  try {
    renderFormLogicalNames(container, action => {
      calls.push(action);
      if (action === "show") return new Promise(resolve => { resolveShow = resolve; });
      return Promise.reject(new Error("Cannot access the form"));
    });
    const [note, show, remove, status, error] = container.children[0].children;
    assert.equal(show.textContent, "Show logical names");
    assert.equal(remove.textContent, "Remove badges");
    assert.deepEqual(calls, []);
    show.events.click();
    assert.deepEqual(calls, ["show"]);
    assert.equal(show.disabled, true);
    assert.equal(remove.disabled, true);
    resolveShow("Added 3 logical name badges.");
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(status.textContent, "Added 3 logical name badges.");
    assert.equal(show.disabled, false);
    assert.equal(remove.disabled, false);
    remove.events.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ["show", "restore"]);
    assert.equal(error.hidden, false);
    assert.equal(error.textContent, "Cannot access the form");
    assert.equal(status.textContent, "");
    assert.equal(remove.disabled, false);
  } finally {
    globalThis.document = previousDocument;
    console.error = previousError;
  }
});
