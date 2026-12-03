const limit = 200;
const stateKey = (tabId) => `consoleLog:${tabId}`;
const emptyState = () => ({ active: false, entries: [], warning: "" });
function clip(value, length) {
    return value.length > length ? `${value.slice(0, length)}...` : value;
}
function remoteText(value) {
    if (value.description)
        return value.description;
    if (value.unserializableValue)
        return value.unserializableValue;
    if (value.value !== undefined)
        return typeof value.value === "string" ? value.value : JSON.stringify(value.value);
    return value.type || "undefined";
}
export class ConsoleLogService {
    constructor() {
        this.queue = Promise.resolve();
        this.storageFailures = new Set();
    }
    enqueue(work) {
        const result = this.queue.then(work);
        this.queue = result.catch(() => undefined);
        return result;
    }
    async read(tabId) {
        const key = stateKey(tabId);
        const stored = await chrome.storage.session.get(key);
        return stored[key] ?? emptyState();
    }
    async write(tabId, state) {
        await chrome.storage.session.set({ [stateKey(tabId)]: state });
    }
    handle(message) {
        return this.enqueue(() => this.execute(message));
    }
    async execute({ action, tabId }) {
        if (!Number.isInteger(tabId) || tabId < 0)
            throw new Error("A valid target tab is required.");
        const state = await this.read(tabId);
        if (action === "status") {
            if (this.storageFailures.has(tabId)) {
                state.warning = `${state.warning ? `${state.warning} ` : ""}Some errors could not be saved; the list may be incomplete.`;
            }
            return state;
        }
        if (action === "clear") {
            state.entries = [];
            await this.write(tabId, state);
            return state;
        }
        if (action === "stop") {
            if (state.active) {
                await chrome.debugger.detach({ tabId });
                state.active = false;
                await this.write(tabId, state);
            }
            return state;
        }
        if (action !== "start")
            throw new Error("Unknown console log action.");
        if (state.active)
            throw new Error("Console capture is already running for this tab.");
        const tab = await chrome.tabs.get(tabId);
        const url = tab.url ? new URL(tab.url) : null;
        if (!url || url.protocol !== "https:" || !url.hostname.toLowerCase().endsWith(".dynamics.com")) {
            throw new Error("Open an HTTPS Dynamics 365 page in the active tab.");
        }
        await chrome.debugger.attach({ tabId }, "1.3");
        this.storageFailures.delete(tabId);
        const next = { active: true, entries: [], warning: "" };
        try {
            await this.write(tabId, next);
            const current = await chrome.tabs.get(tabId);
            if (!current.url || new URL(current.url).origin !== url.origin) {
                throw new Error("The target environment changed. Reopen Console Log and try again.");
            }
            await chrome.debugger.sendCommand({ tabId }, "Runtime.enable");
            await chrome.debugger.sendCommand({ tabId }, "Log.enable");
            try {
                await this.attachChildren({ tabId });
            }
            catch (error) {
                next.warning = `Some frames or workers may not be captured: ${error instanceof Error ? error.message : String(error)}`;
                await this.write(tabId, next);
            }
        }
        catch (error) {
            try {
                await chrome.debugger.detach({ tabId });
            }
            catch (cleanupError) {
                throw new Error(`Could not start console capture: ${error instanceof Error ? error.message : String(error)}. Could not detach: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}. Use Stop capture to retry.`);
            }
            next.active = false;
            try {
                await this.write(tabId, next);
            }
            catch (storageError) {
                throw new Error(`Could not start console capture: ${error instanceof Error ? error.message : String(error)}. Debugger detached, but status could not be saved: ${storageError instanceof Error ? storageError.message : String(storageError)}.`);
            }
            throw error;
        }
        return next;
    }
    async attachChildren(target) {
        await chrome.debugger.sendCommand(target, "Target.setAutoAttach", {
            autoAttach: true, waitForDebuggerOnStart: false, flatten: true,
        });
    }
    onEvent(source, method, params) {
        const tabId = source.tabId;
        if (tabId === undefined || !params || typeof params !== "object")
            return;
        if (method === "Target.attachedToTarget" && "sessionId" in params && typeof params.sessionId === "string") {
            const target = { tabId, sessionId: params.sessionId };
            void (async () => {
                try {
                    await chrome.debugger.sendCommand(target, "Runtime.enable");
                    await chrome.debugger.sendCommand(target, "Log.enable");
                    await this.attachChildren(target);
                }
                catch (error) {
                    await this.enqueue(async () => {
                        const state = await this.read(tabId);
                        if (!state.active)
                            return;
                        state.warning = `Some frames or workers may not be captured: ${error instanceof Error ? error.message : String(error)}`;
                        await this.write(tabId, state);
                    });
                }
            })().catch(error => console.error("[D365SpeedUp] Console capture setup failed:", error));
            return;
        }
        let message = "";
        let location = "";
        let timestamp = Date.now();
        if (method === "Runtime.consoleAPICalled" && "type" in params && params.type === "error" &&
            "args" in params && Array.isArray(params.args)) {
            message = params.args.map(remoteText).join(" ");
            if ("timestamp" in params && typeof params.timestamp === "number")
                timestamp = params.timestamp;
            if ("stackTrace" in params && params.stackTrace && typeof params.stackTrace === "object" &&
                "callFrames" in params.stackTrace && Array.isArray(params.stackTrace.callFrames)) {
                const frame = params.stackTrace.callFrames[0];
                if (frame?.url)
                    location = `${frame.url}:${frame.lineNumber + 1}:${frame.columnNumber + 1}`;
            }
        }
        else if (method === "Runtime.exceptionThrown" && "exceptionDetails" in params &&
            params.exceptionDetails && typeof params.exceptionDetails === "object") {
            const details = params.exceptionDetails;
            message = details.exception ? remoteText(details.exception) : details.text || "Uncaught exception";
            if (details.url)
                location = `${details.url}:${(details.lineNumber ?? 0) + 1}:${(details.columnNumber ?? 0) + 1}`;
            if ("timestamp" in params && typeof params.timestamp === "number")
                timestamp = params.timestamp;
        }
        else if (method === "Log.entryAdded" && "entry" in params && params.entry && typeof params.entry === "object") {
            const entry = params.entry;
            if (entry.level !== "error")
                return;
            message = entry.text || "Browser error";
            if (entry.url)
                location = `${entry.url}:${(entry.lineNumber ?? 0) + 1}`;
            if (typeof entry.timestamp === "number")
                timestamp = entry.timestamp;
        }
        else
            return;
        const item = { timestamp, message: clip(message || "Console error", 2000), location: clip(location, 1000) };
        void this.enqueue(async () => {
            const state = await this.read(tabId);
            if (!state.active)
                return;
            state.entries.push(item);
            state.entries = state.entries.slice(-limit);
            await this.write(tabId, state);
        }).catch(error => {
            this.storageFailures.add(tabId);
            console.error("[D365SpeedUp] Could not store console error:", error);
        });
    }
    onDetach(source, reason) {
        if (source.tabId === undefined || source.sessionId)
            return;
        const tabId = source.tabId;
        void this.enqueue(async () => {
            const state = await this.read(tabId);
            if (!state.active)
                return;
            state.active = false;
            state.warning = `Debugger disconnected (${reason}). Start capture again if needed.`;
            await this.write(tabId, state);
        }).catch(error => console.error("[D365SpeedUp] Could not update console capture status:", error));
    }
    checkNavigation(tabId, changedUrl) {
        return this.enqueue(async () => {
            const state = await this.read(tabId);
            if (!state.active)
                return;
            const tab = await chrome.tabs.get(tabId);
            const candidate = tab.pendingUrl || changedUrl || tab.url;
            let safe = false;
            if (candidate) {
                try {
                    const url = new URL(candidate);
                    safe = url.protocol === "https:" && url.hostname.toLowerCase().endsWith(".dynamics.com");
                }
                catch {
                    safe = false;
                }
            }
            if (safe)
                return;
            await chrome.debugger.detach({ tabId });
            state.active = false;
            state.warning = "Capture stopped because the tab left Dynamics 365 or its URL is unavailable.";
            await this.write(tabId, state);
        });
    }
    removeTab(tabId) {
        this.storageFailures.delete(tabId);
        return this.enqueue(() => chrome.storage.session.remove(stateKey(tabId)));
    }
}
