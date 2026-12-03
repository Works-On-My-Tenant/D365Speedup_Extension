interface FormControl {
  getName?(): string;
  getAttribute?(): { getName(): string } | null;
}

interface FormSection {
  getName(): string;
}

interface FormTab {
  getName(): string;
  sections: { get(): FormSection[] };
}

interface XrmContext {
  Page?: {
    ui?: {
      getFormType?(): number;
      controls?: { get(): FormControl[] };
      tabs?: { get(): FormTab[] };
    };
  };
  Utility?: { getPageContext?(): { input?: { pageType?: string } } };
}

interface XrmWindow extends Window {
  Xrm?: XrmContext;
}

const badgeAttribute = "data-d365-speedup-logical-name";

function addBadge(doc: Document, target: Element, name: string, kind: string, beforeTarget = false): void {
  const badge = doc.createElement("span");
  badge.setAttribute(badgeAttribute, kind);
  badge.setAttribute("aria-hidden", "true");
  badge.textContent = name;
  Object.assign(badge.style, {
    display: "inline-block",
    backgroundColor: "#2b514d",
    color: "#fff",
    border: "1px solid #183b38",
    padding: "3px 6px",
    margin: "0 4px 2px 0",
    font: "600 12px/1.3 sans-serif",
    verticalAlign: "middle",
    overflowWrap: "anywhere",
  });
  if (beforeTarget) {
    target.parentNode!.insertBefore(badge, target);
  } else {
    target.insertBefore(badge, target.firstChild);
  }
}

export async function run({ action }: { action?: string } = {}): Promise<string> {
  if (action !== "show" && action !== "restore") throw new Error("Choose whether to show or remove logical names.");

  const win = window as XrmWindow;
  const xrm = win.Xrm || (win.parent as XrmWindow)?.Xrm || (win.top as XrmWindow)?.Xrm;
  const ui = xrm?.Page?.ui;
  const search = new URLSearchParams(win.location.search);
  const hash = new URLSearchParams(win.location.hash.replace(/^#/, ""));
  const pageType = search.get("pagetype") || hash.get("pagetype") || xrm?.Utility?.getPageContext?.()?.input?.pageType;
  if ((pageType && pageType !== "entityrecord") ||
      !ui?.controls || ![1, 2, 3, 4, 6].includes(ui.getFormType?.() ?? 0)) {
    throw new Error("Open a Dynamics 365 record form before using this tool.");
  }

  const doc = win.document;
  const existing = doc.querySelectorAll(`[${badgeAttribute}]`);
  const removed = existing.length;
  existing.forEach(badge => badge.remove());
  if (action === "restore") return `Removed ${removed} logical name badge(s).`;

  const elements = new Map<string, Element[]>();
  for (const element of doc.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id");
    if (id) elements.set(id, [...(elements.get(id) ?? []), element]);
  }

  let added = 0;
  let unmatched = 0;
  const failures: string[] = [];
  const badged = new Set<Element>();
  const placeBadge = (target: Element, name: string, kind: string, beforeTarget = false): void => {
    if (badged.has(target)) return;
    addBadge(doc, target, name, kind, beforeTarget);
    badged.add(target);
    added++;
  };
  const attempt = (description: string, callback: () => void): void => {
    try {
      callback();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[D365SpeedUp] Could not show ${description}:`, error);
      failures.push(`${description}: ${message}`);
    }
  };

  for (const control of ui.controls.get()) {
    if (typeof control.getAttribute !== "function") continue;
    attempt("field name", () => {
      const logicalName = control.getAttribute?.()?.getName();
      if (!logicalName) return;
      const controlName = control.getName?.();
      const containers = controlName ? elements.get(`${controlName}-FieldSectionItemContainer`) ?? [] : [];
      const labels = containers.map(container => container.querySelector('label[id$="-field-label"]'))
        .filter((label): label is Element => !!label?.parentNode);
      if (!labels.length) unmatched++;
      for (const label of labels) {
        placeBadge(label, logicalName, "field", true);
      }
    });
  }

  if (!ui.tabs) failures.push("Tab and section information is unavailable");
  for (const tab of ui.tabs?.get() ?? []) {
    attempt("tab name", () => {
      const name = tab.getName();
      const targets = elements.get(`tablist-${name}`) ?? [];
      if (!targets.length) unmatched++;
      for (const target of targets) {
        placeBadge(target, name, "tab");
      }
    });
    for (const section of tab.sections.get()) {
      attempt("section name", () => {
        const name = section.getName();
        const targets = (elements.get(name) ?? []).filter(element => element.tagName === "SECTION");
        if (!targets.length) unmatched++;
        for (const target of targets) {
          placeBadge(target, name, "section");
        }
      });
    }
  }

  const summary = `Added ${added} logical name badge(s).${unmatched ? ` ${unmatched} field, tab, or section item(s) could not be matched to rendered markup.` : ""} Click Show logical names again for newly loaded items; choose Remove badges to undo.`;
  return failures.length ? `${summary}\nCould not show ${failures.length} item(s): ${failures.join("; ")}` : summary;
}
