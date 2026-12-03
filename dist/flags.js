const flags = [
    {
        name: "FCB.EnableModernAuditHistoryGrid",
        label: "Modern Audit History Grid",
        description: "Requests the modern audit history grid. Availability may depend on the environment.",
    },
    {
        name: "DisableFormHandlers",
        label: "Disable Form Handlers",
        description: "Disables form event handlers, including OnLoad, OnSave, OnChange, TabStateChange and business rules.",
    },
    {
        name: "DisableWebResourceControls",
        label: "Disable Web Resource Controls",
        description: "Disables web resource controls on the form to help isolate control-related issues.",
    },
    {
        name: "DisableFormLibraries",
        label: "Disable Form Libraries",
        description: "Prevents form JavaScript libraries from loading, including code outside event handlers.",
    },
    {
        name: "DisableGridHandlers",
        label: "Disable Grid Handlers",
        description: "Intended to disable grid event handlers for troubleshooting. Behavior may vary by environment.",
    },
    {
        name: "DisableViewScripts",
        label: "Disable View Scripts",
        description: "Intended to disable view scripts for troubleshooting. Behavior may vary by environment.",
    },
];
export function urlWithFlags(currentUrl, names) {
    if (!names.length)
        throw new Error("Select at least one troubleshooting flag.");
    if (names.some(name => !flags.some(flag => flag.name === name)))
        throw new Error("Unknown troubleshooting flag.");
    const selectedNames = [...new Set(names)];
    let url;
    try {
        url = new URL(currentUrl);
    }
    catch {
        throw new Error("The active tab does not have a valid Dynamics 365 URL.");
    }
    if (url.protocol !== "https:" || !url.hostname.toLowerCase().endsWith(".dynamics.com")) {
        throw new Error("Open an HTTPS Dynamics 365 page in the active tab.");
    }
    const query = [];
    const previousFlags = [];
    for (const part of url.search.slice(1).split("&")) {
        if (!part)
            continue;
        const params = new URLSearchParams(part);
        if (params.has("flags")) {
            previousFlags.push(...(params.get("flags") || "").split(",").filter(Boolean));
        }
        else {
            query.push(part);
        }
    }
    const selectedKeys = new Set(selectedNames.map(name => name.toLowerCase()));
    const selectedFlags = previousFlags.filter(flag => !selectedKeys.has(flag.split("=", 1)[0].trim().toLowerCase()));
    selectedFlags.push(...selectedNames.map(name => `${name}=true`));
    const flagValue = selectedFlags.map(flag => encodeURIComponent(flag).replace(/%3D/gi, "=")).join(",");
    query.push(`flags=${flagValue}`);
    return `${url.origin}${url.pathname}?${query.join("&")}${url.hash}`;
}
export function renderFlags(container) {
    const panel = document.createElement("div");
    panel.className = "snippet-panel flags-panel";
    container.replaceChildren(panel);
    const note = document.createElement("p");
    note.className = "flags-note";
    note.textContent = "Select one or more flags, then open the active Dynamics 365 page in a new tab. Flags can change page behavior; use them for troubleshooting.";
    const error = document.createElement("p");
    error.className = "error-box";
    error.hidden = true;
    error.setAttribute("role", "alert");
    const selected = new Set();
    let busy = false;
    const open = document.createElement("button");
    open.type = "button";
    open.className = "btn-primary flags-open";
    open.textContent = "Open with selected flags";
    open.disabled = true;
    open.addEventListener("click", async () => {
        error.hidden = true;
        const selection = [...selected];
        busy = true;
        open.disabled = true;
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.url)
                throw new Error("Cannot read the active tab URL. Open the extension on a Dynamics 365 page.");
            await chrome.tabs.create({ url: urlWithFlags(tab.url, selection) });
        }
        catch (cause) {
            console.error("[D365SpeedUp] Could not open troubleshooting flags:", cause);
            error.textContent = cause instanceof Error ? cause.message : String(cause);
            error.hidden = false;
        }
        finally {
            busy = false;
            open.disabled = selected.size === 0;
        }
    });
    panel.append(note, error, open);
    for (const flag of flags) {
        const card = document.createElement("div");
        card.className = "flag-card";
        const label = document.createElement("label");
        label.className = "flag-label";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        const title = document.createElement("span");
        title.textContent = flag.label;
        label.append(checkbox, title);
        const description = document.createElement("p");
        description.textContent = flag.description;
        const value = document.createElement("code");
        value.textContent = `${flag.name}=true`;
        checkbox.addEventListener("change", () => {
            if (checkbox.checked)
                selected.add(flag.name);
            else
                selected.delete(flag.name);
            open.disabled = busy || selected.size === 0;
        });
        card.append(label, description, value);
        panel.append(card);
    }
}
