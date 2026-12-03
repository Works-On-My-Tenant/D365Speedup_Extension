// This function is injected into the page; keep its implementation self-contained.
export async function impersonationRequest(operation, value, expectedUserId = "", verifySessionRule = false) {
    try {
        const win = window;
        const xrm = win.Xrm || win.parent?.Xrm || win.top?.Xrm;
        const context = xrm?.Utility.getGlobalContext();
        const clientUrl = context?.getClientUrl().replace(/\/$/, "");
        if (!clientUrl || new URL(clientUrl).origin !== location.origin || location.protocol !== "https:") {
            throw new Error("Open an HTTPS Dynamics 365 model-driven app in this tab.");
        }
        const headers = { Accept: "application/json" };
        let path;
        if (operation === "search") {
            if (value.trim().length < 2)
                throw new Error("Enter at least two characters.");
            const query = value.trim().replace(/'/g, "''");
            const filter = `isdisabled eq false and azureactivedirectoryobjectid ne null and (contains(fullname,'${query}') or contains(internalemailaddress,'${query}'))`;
            path = `systemusers?$select=systemuserid,fullname,internalemailaddress,azureactivedirectoryobjectid&$filter=${encodeURIComponent(filter)}&$orderby=fullname&$top=25`;
        }
        else {
            const signedInUserId = context?.userSettings?.userId?.replace(/[{}]/g, "").toLowerCase();
            if (!signedInUserId)
                throw new Error("Could not determine the signed-in user.");
            if (signedInUserId === expectedUserId.toLowerCase()) {
                throw new Error("Select a different user; the selected user is already signed in.");
            }
            if (!verifySessionRule)
                headers.CallerObjectId = value;
            path = "systemusers?$select=systemuserid&$filter=Microsoft.Dynamics.CRM.EqualUserId(PropertyName='systemuserid')";
        }
        const response = await fetch(`${clientUrl}/api/data/v9.2/${path}`, {
            headers, credentials: "same-origin", cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok)
            throw new Error(data.error?.message || `Dataverse returned HTTP ${response.status}.`);
        if (operation === "verify" && (!Array.isArray(data.value) ||
            data.value.length !== 1 ||
            data.value[0]?.systemuserid?.toLowerCase() !== expectedUserId.toLowerCase())) {
            throw new Error(verifySessionRule
                ? "Dataverse did not confirm the selected user through the browser rule. Check site permissions and conflicting extensions."
                : "Dataverse did not confirm the selected user with CallerObjectId. Check impersonation and user-read privileges.");
        }
        return { users: operation === "search" ? data.value : [], clientUrl };
    }
    catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
    }
}
export class ImpersonationService {
    constructor() {
        this.queue = Promise.resolve();
    }
    handle(message) {
        const result = this.queue.then(() => this.execute(message));
        // Keep later operations usable after a failed request; the caller receives the rejection.
        this.queue = result.catch(() => undefined);
        return result;
    }
    async execute({ action, tabId, user }) {
        if (!Number.isInteger(tabId) || tabId < 0)
            throw new Error("A valid target tab is required.");
        const rules = await chrome.declarativeNetRequest.getSessionRules();
        const current = rules.filter(rule => rule.condition.tabIds?.includes(tabId) &&
            rule.action.requestHeaders?.some(header => header.header.toLowerCase() === "callerobjectid"));
        if (action === "status") {
            const header = current[0]?.action.requestHeaders?.find(h => h.header.toLowerCase() === "callerobjectid");
            return header?.value ? { objectId: header.value } : null;
        }
        if (action === "stop") {
            if (current.length) {
                await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: current.map(rule => rule.id) });
            }
            await this.badge(tabId, "");
            return null;
        }
        if (action !== "start")
            throw new Error("Unknown impersonation action.");
        const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!user || !guid.test(user.azureactivedirectoryobjectid) || !guid.test(user.systemuserid)) {
            throw new Error("Select a user with valid Dataverse and Microsoft Entra object IDs.");
        }
        if (current.length)
            throw new Error("Stop the current impersonation before selecting another user.");
        const tab = await chrome.tabs.get(tabId);
        if (!tab.url || new URL(tab.url).protocol !== "https:")
            throw new Error("An HTTPS Dynamics tab is required.");
        const [verification] = await chrome.scripting.executeScript({
            target: { tabId }, world: "MAIN", func: impersonationRequest,
            args: ["verify", user.azureactivedirectoryobjectid, user.systemuserid],
        });
        const result = verification?.result;
        if (!result)
            throw new Error("Could not validate impersonation in this tab.");
        if ("error" in result)
            throw new Error(result.error);
        // Recheck after the asynchronous validation so navigation cannot retarget the rule.
        const latestTab = await chrome.tabs.get(tabId);
        const origin = new URL(result.clientUrl).origin;
        if (!latestTab.url || new URL(latestTab.url).origin !== origin || new URL(tab.url).origin !== origin) {
            throw new Error("The target environment changed. Reopen Impersonation and try again.");
        }
        const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rule = {
            id: Math.max(0, ...rules.map(existing => existing.id)) + 1,
            priority: 1,
            action: {
                type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
                requestHeaders: [{
                        header: "CallerObjectId",
                        operation: chrome.declarativeNetRequest.HeaderOperation.SET,
                        value: user.azureactivedirectoryobjectid,
                    }],
            },
            condition: {
                tabIds: [tabId],
                regexFilter: `^${escapeRegex(result.clientUrl)}/api/data/v[0-9]+\\.[0-9]+/`,
                resourceTypes: [
                    chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
                    chrome.declarativeNetRequest.ResourceType.MAIN_FRAME,
                    chrome.declarativeNetRequest.ResourceType.SUB_FRAME,
                ],
            },
        };
        await chrome.declarativeNetRequest.updateSessionRules({ addRules: [rule] });
        try {
            const [confirmation] = await chrome.scripting.executeScript({
                target: { tabId }, world: "MAIN", func: impersonationRequest,
                args: ["verify", user.azureactivedirectoryobjectid, user.systemuserid, true],
            });
            if (!confirmation?.result)
                throw new Error("Could not confirm the impersonation session rule.");
            if ("error" in confirmation.result)
                throw new Error(confirmation.result.error);
        }
        catch (error) {
            try {
                await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [rule.id] });
            }
            catch (cleanupError) {
                throw new Error(`Impersonation validation failed: ${error instanceof Error ? error.message : String(error)}. Could not remove the rule: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}. Use Stop impersonation to retry cleanup.`);
            }
            throw error;
        }
        await this.badge(tabId, "IM");
        return { objectId: user.azureactivedirectoryobjectid };
    }
    async badge(tabId, text) {
        try {
            await chrome.action.setBadgeText({ tabId, text });
            if (text)
                await chrome.action.setBadgeBackgroundColor({ tabId, color: "#b45309" });
            await chrome.action.setTitle({
                tabId, title: text ? "D365 SpeedUp - Impersonation active (Dataverse Web API)" : "D365 SpeedUp",
            });
        }
        catch (error) {
            // Badge failures must not hide a successful rule update (including tab-close cleanup).
            console.warn("[D365SpeedUp] Could not update impersonation badge:", error);
        }
    }
}
