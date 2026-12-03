import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { ImpersonationService, impersonationRequest } from "../dist/impersonationService.js";
import { renderImpersonation } from "../dist/impersonation.js";

const user = {
  systemuserid: "11111111-1111-1111-1111-111111111111",
  azureactivedirectoryobjectid: "22222222-2222-2222-2222-222222222222",
  fullname: "<Test User>",
  internalemailaddress: "test@example.com",
};
const clientUrl = "https://example.crm.dynamics.com";

function mockChrome() {
  let rules = [];
  let failUpdate = false;
  const badges = new Map();
  const api = {
    declarativeNetRequest: {
      RuleActionType: { MODIFY_HEADERS: "modifyHeaders" },
      HeaderOperation: { SET: "set" },
      ResourceType: { XMLHTTPREQUEST: "xmlhttprequest", MAIN_FRAME: "main_frame", SUB_FRAME: "sub_frame" },
      getSessionRules: async () => structuredClone(rules),
      updateSessionRules: async ({ removeRuleIds = [], addRules = [] }) => {
        if (failUpdate) throw new Error("Rule update failed");
        rules = rules.filter(rule => !removeRuleIds.includes(rule.id)).concat(structuredClone(addRules));
      },
    },
    tabs: { get: async () => ({ url: `${clientUrl}/main.aspx` }), query: async () => [{ id: 7 }] },
    scripting: { executeScript: async () => [{ result: { users: [user], clientUrl } }] },
    action: {
      setBadgeText: async ({ tabId, text }) => { badges.set(tabId, text); },
      setBadgeBackgroundColor: async () => {},
      setTitle: async () => {},
    },
  };
  return {
    api, badges,
    rules: () => rules,
    fail: (value) => { failUpdate = value; },
  };
}

test("isolates rules to one tab, HTTPS environment and versioned API path; restores status after worker restart", async () => {
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  const start = { action: "start", tabId: 7, user };
  await service.handle(start);
  const [rule] = mock.rules();
  assert.deepEqual(rule.condition.tabIds, [7]);
  assert.deepEqual(rule.action.requestHeaders, [{
    header: "CallerObjectId", operation: "set", value: user.azureactivedirectoryobjectid,
  }]);
  const pattern = new RegExp(rule.condition.regexFilter);
  assert.ok(pattern.test(`${clientUrl}/api/data/v9.2/accounts`));
  assert.ok(pattern.test(`${clientUrl}/api/data/v10.0/WhoAmI`));
  for (const url of [
    "https://exampleXcrmXdynamicsXcom/api/data/v9.2/accounts",
    `${clientUrl}.evil.example/api/data/v9.2/accounts`,
    `${clientUrl}/main.aspx`, `${clientUrl}/api/database/v9.2/accounts`,
    `${clientUrl.replace("https:", "http:")}/api/data/v9.2/accounts`,
  ]) assert.equal(pattern.test(url), false, url);
  assert.equal(mock.badges.get(7), "IM");
  assert.deepEqual(await new ImpersonationService().handle({ action: "status", tabId: 7 }),
    { objectId: user.azureactivedirectoryobjectid });
  assert.equal(await service.handle({ action: "status", tabId: 8 }), null);
  await assert.rejects(service.handle(start), /Stop the current impersonation/);
});

test("serializes concurrent starts and cleans up only the stopped or closed tab", async () => {
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  await Promise.all([7, 8].map(tabId => service.handle({ action: "start", tabId, user })));
  assert.equal(new Set(mock.rules().map(rule => rule.id)).size, 2);
  await service.handle({ action: "stop", tabId: 7 });
  assert.deepEqual(mock.rules().map(rule => rule.condition.tabIds), [[8]]);
  assert.equal(mock.badges.get(7), "");
  assert.equal(mock.badges.get(8), "IM");
  await service.handle({ action: "stop", tabId: 8 });
  assert.deepEqual(mock.rules(), []);
});

test("failed rule updates preserve actual status and do not poison subsequent operations", async () => {
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  mock.fail(true);
  await assert.rejects(service.handle({ action: "start", tabId: 7, user }), /Rule update failed/);
  assert.equal(await service.handle({ action: "status", tabId: 7 }), null);
  assert.equal(mock.badges.has(7), false);
  mock.fail(false);
  await service.handle({ action: "start", tabId: 7, user });
  mock.fail(true);
  await assert.rejects(service.handle({ action: "stop", tabId: 7 }), /Rule update failed/);
  assert.deepEqual(await service.handle({ action: "status", tabId: 7 }),
    { objectId: user.azureactivedirectoryobjectid });
  assert.equal(mock.badges.get(7), "IM");
});

test("rejects invalid IDs, failed permission checks and navigation races without installing rules", async () => {
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  await assert.rejects(service.handle({ action: "start", tabId: -1, user }), /valid target tab/);
  await assert.rejects(service.handle({ action: "start", tabId: 7, user: { ...user, azureactivedirectoryobjectid: "" } }), /valid Dataverse/);
  mock.api.scripting.executeScript = async () => [{ result: { error: "Missing prvActOnBehalfOfAnotherUser" } }];
  await assert.rejects(service.handle({ action: "start", tabId: 7, user }), /Missing prvAct/);
  mock.api.scripting.executeScript = async () => {
    mock.api.tabs.get = async () => ({ url: "https://other.crm.dynamics.com/main.aspx" });
    return [{ result: { clientUrl, users: [] } }];
  };
  await assert.rejects(service.handle({ action: "start", tabId: 7, user }), /environment changed/);
  assert.deepEqual(mock.rules(), []);
});

test("rolls back a rule if a header-free user query cannot confirm that it actually applies", async () => {
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  mock.api.scripting.executeScript = async ({ args }) => [{
    result: args[3] ? { error: "Dataverse did not confirm the selected impersonated user." } : { clientUrl, users: [] },
  }];
  await assert.rejects(service.handle({ action: "start", tabId: 7, user }), /did not confirm/);
  assert.deepEqual(mock.rules(), []);
  assert.equal(mock.badges.has(7), false);
});

function injectedRequest(fetch, url = clientUrl, signedInUserId = "33333333-3333-3333-3333-333333333333") {
  const context = vm.createContext({
    window: { Xrm: { Utility: { getGlobalContext: () => ({ getClientUrl: () => url, userSettings: { userId: signedInUserId } }) } } },
    location: new URL(url), URL, fetch,
  });
  return vm.runInContext(`(${impersonationRequest.toString()})`, context);
}

test("injected user search escapes OData strings and limits results to active Entra users", async () => {
  let requested;
  const run = injectedRequest(async (url, options) => {
    requested = { url: new URL(url), options };
    return { ok: true, json: async () => ({ value: [user] }) };
  });
  const result = await run("search", "O'Neil & team");
  assert.equal(result.users[0].fullname, user.fullname);
  assert.equal(requested.url.searchParams.get("$filter"),
    "isdisabled eq false and azureactivedirectoryobjectid ne null and (contains(fullname,'O''Neil & team') or contains(internalemailaddress,'O''Neil & team'))");
  assert.equal(requested.url.searchParams.get("$top"), "25");
  assert.equal(requested.options.headers.CallerObjectId, undefined);
  assert.match((await run("search", "x")).error, /at least two/);
});

test("current-user validation uses CallerObjectId and reports rejected or mismatched identities", async () => {
  let requestHeaders, requestedUrl;
  const run = injectedRequest(async (url, { headers }) => {
    requestedUrl = new URL(url);
    requestHeaders = headers;
    return { ok: true, json: async () => ({ value: [{ systemuserid: user.systemuserid }] }) };
  });
  assert.equal((await run("verify", user.azureactivedirectoryobjectid, user.systemuserid)).clientUrl, clientUrl);
  assert.equal(requestHeaders.CallerObjectId, user.azureactivedirectoryobjectid);
  assert.equal(requestedUrl.pathname, "/api/data/v9.2/systemusers");
  assert.equal(requestedUrl.searchParams.get("$filter"), "Microsoft.Dynamics.CRM.EqualUserId(PropertyName='systemuserid')");
  assert.equal((await run("verify", user.azureactivedirectoryobjectid, user.systemuserid, true)).clientUrl, clientUrl);
  assert.equal(requestHeaders.CallerObjectId, undefined);
  assert.match((await run("verify", user.azureactivedirectoryobjectid, "different")).error, /did not confirm.*CallerObjectId/);
  assert.match((await run("verify", user.azureactivedirectoryobjectid, "different", true)).error, /browser rule/);
  const self = injectedRequest(async () => { throw new Error("Should not send a request"); }, clientUrl, `{${user.systemuserid.toUpperCase()}}`);
  assert.match((await self("verify", user.azureactivedirectoryobjectid, user.systemuserid)).error, /already signed in/);
  const empty = injectedRequest(async () => ({ ok: true, json: async () => ({ value: [] }) }));
  assert.match((await empty("verify", user.azureactivedirectoryobjectid, user.systemuserid)).error, /did not confirm/);
  const denied = injectedRequest(async () => ({
    ok: false, status: 403, json: async () => ({ error: { message: "Act on Behalf privilege required" } }),
  }));
  assert.match((await denied("verify", user.azureactivedirectoryobjectid, user.systemuserid)).error, /privilege required/);
});

test("start validates the effective user directly and through the installed rule, rolling back when it is not applied", async () => {
  for (const applyRule of [true, false]) {
    const mock = mockChrome();
    globalThis.chrome = mock.api;
    const originalUserId = "33333333-3333-3333-3333-333333333333";
    const observedHeaders = [];
    mock.api.scripting.executeScript = async ({ args }) => {
      const run = injectedRequest(async (url, { headers }) => {
        const rule = mock.rules().find(rule => rule.condition.tabIds.includes(7) &&
          new RegExp(rule.condition.regexFilter).test(url));
        const caller = headers.CallerObjectId || (applyRule && rule?.action.requestHeaders[0].value);
        observedHeaders.push(caller || null);
        return {
          ok: true,
          json: async () => ({ value: [{ systemuserid: caller === user.azureactivedirectoryobjectid ? user.systemuserid : originalUserId }] }),
        };
      }, clientUrl, originalUserId);
      return [{ result: await run(...args) }];
    };
    const service = new ImpersonationService();
    if (applyRule) {
      assert.deepEqual(await service.handle({ action: "start", tabId: 7, user }), { objectId: user.azureactivedirectoryobjectid });
      assert.equal(mock.rules().length, 1);
    } else {
      await assert.rejects(service.handle({ action: "start", tabId: 7, user }), /browser rule/);
      assert.equal(mock.rules().length, 0);
    }
    assert.deepEqual(observedHeaders, [user.azureactivedirectoryobjectid, applyRule ? user.azureactivedirectoryobjectid : null]);
  }
});

test("UI searches, starts, reopens with active status, stops and refuses a changed active tab", async () => {
  class Element {
    children = [];
    events = {};
    value = "";
    textContent = "";
    disabled = false;
    hidden = false;
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(event, handler) { this.events[event] = handler; }
  }
  const originalDocument = globalThis.document;
  const originalError = console.error;
  globalThis.document = { createElement: () => new Element() };
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  const service = new ImpersonationService();
  mock.api.runtime = {
    sendMessage: async message => {
      try { return { ok: true, status: await service.handle(message) }; }
      catch (error) { return { ok: false, error: error.message }; }
    },
  };
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    const container = new Element();
    renderImpersonation(container);
    await settle();
    let [note, status, error, label, input, search, users, start, stop] = container.children[0].children;
    assert.equal(start.disabled, true);
    assert.equal(stop.disabled, true);
    input.value = "Test";
    search.events.click();
    await settle();
    assert.equal(users.children[0].textContent, "<Test User> (test@example.com)");
    assert.equal(start.disabled, false);
    users.value = "0";
    start.events.click();
    await settle();
    assert.match(status.textContent, /Impersonation active/);
    assert.equal(search.disabled, true);
    assert.equal(stop.disabled, false);

    renderImpersonation(container);
    await settle();
    [note, status, error, label, input, search, users, start, stop] = container.children[0].children;
    assert.match(status.textContent, /Impersonation active/);
    stop.events.click();
    await settle();
    assert.match(status.textContent, /No impersonation/);
    assert.equal(search.disabled, false);
    assert.equal(stop.disabled, true);
    console.error = () => {};
    search.events.click();
    await settle();
    users.value = "0";
    mock.api.scripting.executeScript = async ({ args }) => {
      if (args[3]) {
        mock.fail(true);
        return [{ result: { error: "Could not confirm the rule" } }];
      }
      return [{ result: { clientUrl, users: [user] } }];
    };
    start.events.click();
    await settle();
    assert.equal(error.hidden, false);
    assert.match(error.textContent, /Could not remove the rule/);
    assert.equal(stop.disabled, false);
    mock.fail(false);
    stop.events.click();
    await settle();
    assert.deepEqual(mock.rules(), []);
    mock.api.tabs.query = async () => [{ id: 8 }];
    search.events.click();
    await settle();
    assert.equal(error.hidden, false);
    assert.match(error.textContent, /active tab changed/);
    assert.deepEqual(mock.rules(), []);
  } finally {
    globalThis.document = originalDocument;
    console.error = originalError;
  }
});

test("UI explains a disconnected worker and refresh recovers after it becomes available", async () => {
  class Element {
    children = [];
    events = {};
    disabled = false;
    hidden = false;
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute() {}
    addEventListener(event, handler) { this.events[event] = handler; }
  }
  const originalDocument = globalThis.document;
  const originalError = console.error;
  globalThis.document = { createElement: () => new Element() };
  console.error = () => {};
  const mock = mockChrome();
  globalThis.chrome = mock.api;
  let connected = false;
  mock.api.runtime = {
    sendMessage: async () => {
      if (!connected) throw new Error("Could not establish connection. Receiving end does not exist.");
      return { ok: true, status: null };
    },
  };
  const settle = () => new Promise(resolve => setImmediate(resolve));
  try {
    const container = new Element();
    renderImpersonation(container);
    await settle();
    const [, status, error, , , search, , start, stop, refresh] = container.children[0].children;
    assert.equal(error.hidden, false);
    assert.match(error.textContent, /Reload D365 SpeedUp/);
    assert.match(error.textContent, /Receiving end does not exist/);
    assert.equal(search.disabled, true);
    connected = true;
    refresh.events.click();
    await settle();
    assert.equal(error.hidden, true);
    assert.match(status.textContent, /No impersonation/);
    assert.equal(search.disabled, false);
    assert.equal(start.disabled, true);
    assert.equal(stop.disabled, true);
  } finally {
    globalThis.document = originalDocument;
    console.error = originalError;
  }
});
