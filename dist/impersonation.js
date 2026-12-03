import { impersonationRequest } from "./impersonationService.js";
export function renderImpersonation(container) {
    const panel = document.createElement("div");
    panel.className = "snippet-panel impersonation-panel";
    container.replaceChildren(panel);
    const note = document.createElement("p");
    note.textContent = "Applies CallerObjectId to Dataverse Web API requests in this tab and environment only. Requires Act on Behalf of Another User (prvActOnBehalfOfAnotherUser). This is not a sign-in change or a full preview of another user's UI. Writes are real; use a test environment.";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const error = document.createElement("p");
    error.className = "error-box";
    error.setAttribute("role", "alert");
    error.hidden = true;
    const label = document.createElement("label");
    label.htmlFor = "impersonationSearch";
    label.textContent = "User name or email";
    const input = document.createElement("input");
    input.id = label.htmlFor;
    input.className = "input-text";
    input.placeholder = "Enter at least two characters";
    const button = (text) => {
        const node = document.createElement("button");
        node.type = "button";
        node.className = "btn-secondary";
        node.textContent = text;
        return node;
    };
    const search = button("Search users");
    const users = document.createElement("select");
    users.className = "input-text";
    users.setAttribute("aria-label", "Matching active users (first 25)");
    const start = button("Start impersonation");
    start.className = "btn-primary";
    const stop = button("Stop impersonation");
    const refresh = button("Refresh status");
    panel.append(note, status, error, label, input, search, users, start, stop, refresh);
    let candidates = [];
    let active = null;
    let tabId;
    let busy = false;
    let ready = false;
    const controls = () => {
        input.disabled = search.disabled = busy || !ready || !!active;
        users.disabled = busy || !ready || !!active || !candidates.length;
        start.disabled = busy || !ready || !!active || !candidates.length;
        stop.disabled = busy || !ready || !active;
        refresh.disabled = busy;
    };
    const request = async (action, user) => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabId === undefined || tab?.id !== tabId) {
            throw new Error("The active tab changed. Reopen Impersonation for the desired tab.");
        }
        let response;
        try {
            response = await chrome.runtime.sendMessage({ type: "impersonation", action, tabId, user });
        }
        catch (cause) {
            const detail = cause instanceof Error ? cause.message : String(cause);
            throw new Error(`Could not connect to the extension background worker. Reload D365 SpeedUp on the browser extensions page, then reopen it. (${detail})`);
        }
        if (!response?.ok)
            throw new Error(response?.error || "No response from the impersonation service.");
        active = response.status;
        status.textContent = active
            ? `Impersonation active in tab ${tabId}. Microsoft Entra object ID: ${active.objectId}. Stop when finished.`
            : `No impersonation active in tab ${tabId}.`;
    };
    const perform = async (work) => {
        busy = true;
        error.hidden = true;
        controls();
        try {
            await work();
        }
        catch (cause) {
            console.error("[D365SpeedUp] Impersonation:", cause);
            error.textContent = cause instanceof Error ? cause.message : String(cause);
            error.hidden = false;
        }
        finally {
            busy = false;
            controls();
        }
    };
    search.addEventListener("click", () => void perform(async () => {
        await request("status");
        if (active)
            throw new Error("Stop impersonation before searching users.");
        candidates = [];
        users.replaceChildren();
        const [result] = await chrome.scripting.executeScript({
            target: { tabId: tabId }, world: "MAIN", func: impersonationRequest, args: ["search", input.value],
        });
        if (!result?.result)
            throw new Error("No response from the Dynamics page.");
        if ("error" in result.result)
            throw new Error(result.result.error);
        candidates = result.result.users;
        for (const [index, user] of candidates.entries()) {
            const option = document.createElement("option");
            option.value = String(index);
            option.textContent = `${user.fullname} (${user.internalemailaddress || user.systemuserid})`;
            users.append(option);
        }
        status.textContent = candidates.length
            ? `${candidates.length} active users found (maximum 25). Select a user, then Start impersonation.`
            : "No matching active users with a Microsoft Entra object ID found.";
    }));
    start.addEventListener("click", () => void perform(async () => {
        try {
            await request("start", candidates[Number(users.value)]);
        }
        catch (cause) {
            await request("status");
            throw cause;
        }
    }));
    stop.addEventListener("click", () => void perform(() => request("stop")));
    refresh.addEventListener("click", () => void perform(async () => {
        await request("status");
        ready = true;
    }));
    controls();
    void perform(async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id === undefined)
            throw new Error("No active tab found.");
        tabId = tab.id;
        await request("status");
        ready = true;
    });
}
