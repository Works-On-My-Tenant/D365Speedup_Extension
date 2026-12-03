interface PagePerformance {
  navigationType: string;
  dns: number | null;
  connection: number | null;
  timeToFirstByte: number | null;
  response: number | null;
  domInteractive: number | null;
  domReady: number | null;
  load: number | null;
  resourceCount: number;
}

export function readPagePerformance(): PagePerformance {
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!navigation) throw new Error("Navigation timing is not available for this page.");
  const elapsed = (end: number): number | null => end > 0 ? Math.max(0, end - navigation.startTime) : null;
  const difference = (start: number, end: number): number | null => end > 0 ? Math.max(0, end - start) : null;
  return {
    navigationType: navigation.type,
    dns: difference(navigation.domainLookupStart, navigation.domainLookupEnd),
    connection: difference(navigation.connectStart, navigation.connectEnd),
    timeToFirstByte: elapsed(navigation.responseStart),
    response: navigation.responseStart > 0 ? difference(navigation.responseStart, navigation.responseEnd) : null,
    domInteractive: elapsed(navigation.domInteractive),
    domReady: elapsed(navigation.domContentLoadedEventEnd),
    load: elapsed(navigation.loadEventEnd),
    resourceCount: performance.getEntriesByType("resource").length,
  };
}

function isPagePerformance(value: unknown): value is PagePerformance {
  if (!value || typeof value !== "object" || !("navigationType" in value) ||
      typeof value.navigationType !== "string" || !("resourceCount" in value) ||
      typeof value.resourceCount !== "number" || !Number.isInteger(value.resourceCount) || value.resourceCount < 0) {
    return false;
  }
  const metrics = ["dns", "connection", "timeToFirstByte", "response", "domInteractive", "domReady", "load"] as const;
  const fields = value as Record<string, unknown>;
  return metrics.every(key => {
    const metric = fields[key];
    return metric === null || (typeof metric === "number" && Number.isFinite(metric) && metric >= 0);
  });
}

async function publicIp(): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://api.ipify.org/?format=json", {
      credentials: "omit", cache: "no-store", signal: controller.signal,
    });
    if (!response.ok) throw new Error(`ipify returned HTTP ${response.status}.`);
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("ip" in data) ||
        typeof data.ip !== "string" || data.ip.length > 45 || !/^[a-f\d:.]+$/i.test(data.ip)) {
      throw new Error("ipify returned an invalid IP address.");
    }
    return data.ip;
  } finally {
    clearTimeout(timer);
  }
}

export function renderPerformance(container: HTMLElement): void {
  const panel = document.createElement("div");
  panel.className = "snippet-panel performance-panel";
  const note = document.createElement("p");
  note.textContent = "Timings describe the current document navigation, not individual Dynamics form or view changes. Refresh after the page finishes loading. Resource count is limited to entries retained by the browser.";
  const refresh = document.createElement("button");
  refresh.type = "button";
  refresh.className = "btn-secondary";
  refresh.textContent = "Refresh";
  const results = document.createElement("div");
  results.setAttribute("role", "status");
  const page = document.createElement("div");
  const ip = document.createElement("div");
  results.append(page, ip);
  panel.append(note, refresh, results);
  container.replaceChildren(panel);
  let tabId: number | undefined;

  const duration = (value: number | null): string => value === null ? "Unavailable or loading" : `${value.toFixed(1)} ms`;
  const showPage = (data: PagePerformance): void => {
    const heading = document.createElement("h3");
    heading.textContent = "Page performance";
    const list = document.createElement("dl");
    const rows: [string, string][] = [
      ["Navigation type", data.navigationType],
      ["DNS lookup", duration(data.dns)],
      ["Connection (includes TLS)", duration(data.connection)],
      ["Time to first byte", duration(data.timeToFirstByte)],
      ["Response download", duration(data.response)],
      ["DOM interactive", duration(data.domInteractive)],
      ["DOM content loaded", duration(data.domReady)],
      ["Page load", duration(data.load)],
      ["Resource entries", String(data.resourceCount)],
    ];
    for (const [label, value] of rows) {
      const term = document.createElement("dt");
      term.textContent = label;
      const detail = document.createElement("dd");
      detail.textContent = value;
      list.append(term, detail);
    }
    page.replaceChildren(heading, list);
  };
  const loadPage = async (): Promise<void> => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) throw new Error("No active tab found.");
    if (tabId !== undefined && tabId !== tab.id) throw new Error("The active tab changed. Reopen Performance for the desired tab.");
    tabId = tab.id;
    const url = tab.url ? new URL(tab.url) : null;
    if (!url || url.protocol !== "https:" || !url.hostname.toLowerCase().endsWith(".dynamics.com")) {
      throw new Error("Open an HTTPS Dynamics 365 page in the active tab.");
    }
    const [result] = await chrome.scripting.executeScript({ target: { tabId }, func: readPagePerformance });
    if (!isPagePerformance(result?.result)) throw new Error("Performance data returned from the Dynamics page is incomplete.");
    const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (current?.id !== tabId || !current.url || new URL(current.url).origin !== url.origin) {
      throw new Error("The active tab or environment changed. Reopen Performance for the desired tab.");
    }
    showPage(result.result);
  };
  const perform = async (): Promise<void> => {
    refresh.disabled = true;
    page.textContent = "Loading page performance...";
    ip.textContent = "Loading public IP from ipify...";
    const showFailure = (target: HTMLElement, label: string, cause: unknown): void => {
      console.error(`[D365SpeedUp] ${label}:`, cause);
      target.textContent = `${label}: ${cause instanceof Error ? cause.message : String(cause)}`;
    };
    try {
      await Promise.all([
        loadPage().catch(cause => showFailure(page, "Page performance unavailable", cause)),
        publicIp().then(value => { ip.textContent = `Public IP (ipify): ${value}`; })
          .catch(cause => showFailure(ip, "Public IP unavailable", cause)),
      ]);
    } finally {
      refresh.disabled = false;
    }
  };
  refresh.addEventListener("click", () => void perform());
  void perform();
}
