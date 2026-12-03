export function renderConsoleLog(container) {
    const panel = document.createElement("div");
    panel.className = "snippet-panel console-log-panel";
    const note = document.createElement("p");
    note.textContent = "Capture errors from this Dynamics tab using the browser debugger. A debugging banner appears while active; opening DevTools may disconnect it. Available buffered errors and new errors are shown. Logs can contain sensitive data and are kept only for this browser session.";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const error = document.createElement("p");
    error.className = "error-box";
    error.setAttribute("role", "alert");
    error.hidden = true;
    const controls = document.createElement("div");
    controls.className = "console-log-controls";
    const button = (text) => {
        const node = document.createElement("button");
        node.type = "button";
        node.className = "btn-secondary";
        node.textContent = text;
        return node;
    };
    const start = button("Start capture");
    const stop = button("Stop capture");
    const refresh = button("Refresh");
    const clear = button("Clear");
    const exportButton = button("Export");
    controls.append(start, stop, refresh, clear, exportButton);
    const list = document.createElement("div");
    list.className = "console-log-list";
    panel.append(note, status, error, controls, list);
    container.replaceChildren(panel);
    let tabId;
    let state;
    let busy = false;
    let ready = false;
    let refreshTimer;
    let renderedEntries = "";
    const updateControls = () => {
        start.disabled = busy || !ready || !!state?.active;
        stop.disabled = busy || !ready || !state?.active;
        refresh.disabled = busy || tabId === undefined;
        clear.disabled = busy || !ready || !state?.entries.length;
        exportButton.disabled = busy || !ready || !state?.entries.length;
    };
    const request = async (action) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabId === undefined || tab?.id !== tabId) {
            throw new Error("The active tab changed. Reopen Console Log for the desired tab.");
        }
        let response;
        try {
            response = await chrome.runtime.sendMessage({ type: "consoleLog", action, tabId });
        }
        catch (cause) {
            throw new Error(`Could not connect to the extension background worker. Reload D365 SpeedUp and reopen Console Log. (${cause instanceof Error ? cause.message : String(cause)})`);
        }
        if (!response?.ok || !response.state)
            throw new Error(response?.error || "No response from the console capture service.");
        state = response.state;
        status.textContent = `${state.active ? "Capture active." : "Capture stopped."} ${state.entries.length} error(s) shown (latest 200).${state.warning ? ` ${state.warning}` : ""}`;
        const entries = JSON.stringify(state.entries);
        if (entries !== renderedEntries) {
            const scrollTop = list.scrollTop;
            list.replaceChildren();
            for (const entry of [...state.entries].reverse()) {
                const card = document.createElement("article");
                card.className = "console-log-entry";
                const meta = document.createElement("div");
                meta.className = "console-log-meta";
                meta.textContent = `${new Date(entry.timestamp).toLocaleString()}${entry.location ? ` - ${entry.location}` : ""}`;
                const text = document.createElement("pre");
                text.textContent = entry.message;
                card.append(meta, text);
                list.append(card);
            }
            list.scrollTop = scrollTop;
            renderedEntries = entries;
        }
    };
    const perform = async (action) => {
        if (refreshTimer !== undefined)
            clearTimeout(refreshTimer);
        refreshTimer = undefined;
        busy = true;
        error.hidden = true;
        updateControls();
        let succeeded = false;
        try {
            await request(action === "export" ? "status" : action);
            if (action === "start")
                await request("status");
            if (action === "export") {
                if (!state?.entries.length)
                    throw new Error("There are no captured errors to export.");
                const url = URL.createObjectURL(new Blob([JSON.stringify(state.entries, null, 2)], { type: "application/json" }));
                try {
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "d365-speedup-console-log.json";
                    document.body.appendChild(link);
                    try {
                        link.click();
                    }
                    finally {
                        link.remove();
                    }
                }
                finally {
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
            }
            ready = true;
            succeeded = true;
        }
        catch (cause) {
            console.error("[D365SpeedUp] Console Log:", cause);
            error.textContent = `${cause instanceof Error ? cause.message : String(cause)}${state?.active ? " Automatic refresh paused; use Refresh to retry." : ""}`;
            error.hidden = false;
        }
        finally {
            busy = false;
            updateControls();
            if (succeeded && state?.active && panel.isConnected) {
                refreshTimer = setTimeout(() => {
                    refreshTimer = undefined;
                    if (panel.isConnected)
                        void perform("status");
                }, 2000);
            }
        }
    };
    start.addEventListener("click", () => void perform("start"));
    stop.addEventListener("click", () => void perform("stop"));
    refresh.addEventListener("click", () => void perform("status"));
    clear.addEventListener("click", () => void perform("clear"));
    exportButton.addEventListener("click", () => void perform("export"));
    updateControls();
    void (async () => {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.id === undefined)
                throw new Error("No active tab found.");
            tabId = tab.id;
            await perform("status");
        }
        catch (cause) {
            console.error("[D365SpeedUp] Console Log:", cause);
            error.textContent = cause instanceof Error ? cause.message : String(cause);
            error.hidden = false;
        }
    })();
}
