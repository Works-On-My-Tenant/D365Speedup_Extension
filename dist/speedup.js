import { render as renderFlowViz } from './flowVisualizer.js';
import { renderDeprecations } from './deprecations.js';
import { renderImpersonation } from './impersonation.js';
import { renderFlags } from './flags.js';
import { renderFormLogicalNames } from './formLogicalNamesPanel.js';
import { renderConsoleLog } from './consoleLog.js';
import { renderPerformance } from './performance.js';
import { exportFavorites, importFavorites, mergeFavorites } from './favoritesTransfer.js';
const TOOL_ICONS = {
    auditHistory: `<svg viewBox="0 0 16 16" fill="none" stroke="#10b981" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6.5"/><polyline points="8,4.5 8,8 10.5,10"/></svg>`,
    recordCounter: `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="9" width="3" height="6" rx="0.5" fill="#f97316"/><rect x="6" y="5" width="3" height="10" rx="0.5" fill="#f97316"/><rect x="11" y="2" width="3" height="13" rx="0.5" fill="#f97316"/></svg>`,
    fetchxmlTester: `<svg viewBox="0 0 16 16" fill="none" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><polyline points="4,5 1,8 4,11"/><polyline points="12,5 15,8 12,11"/><line x1="9.5" y1="2.5" x2="6.5" y2="13.5"/></svg>`,
    getTableData: `<svg viewBox="0 0 16 16" fill="none" stroke="#14b8a6" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="2" width="14" height="12" rx="1"/><line x1="1" y1="6" x2="15" y2="6"/><line x1="6" y1="6" x2="6" y2="14"/></svg>`,
    powerAutomates: `<svg viewBox="0 0 16 16" fill="#3b82f6" xmlns="http://www.w3.org/2000/svg"><polygon points="9,1 3.5,9 7.5,9 7,15 12.5,7 8.5,7"/></svg>`,
    inspectTableAssets: `<svg viewBox="0 0 16 16" fill="none" stroke="#6366f1" stroke-width="1.4" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="2.2"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.42 1.42M11.53 11.53l1.42 1.42M3.05 12.95l1.42-1.42M11.53 4.47l1.42-1.42"/></svg>`,
    fieldDependencies: `<svg viewBox="0 0 16 16" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><path d="M6 10.5l-2 2a2.5 2.5 0 0 1-3.5-3.5l3.5-3.5a2.5 2.5 0 0 1 3.5 0"/><path d="M10 5.5l2-2a2.5 2.5 0 0 1 3.5 3.5L12 10.5a2.5 2.5 0 0 1-3.5 0"/></svg>`,
    solutionTables: `<svg viewBox="0 0 16 16" fill="#0d9488" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="2" width="14" height="2.5" rx="0.5"/><rect x="1" y="6.5" width="14" height="2.5" rx="0.5" opacity="0.8"/><rect x="1" y="11" width="9" height="2.5" rx="0.5" opacity="0.6"/></svg>`,
    generateWrapper: `<svg viewBox="0 0 16 16" fill="none" stroke="#8b5cf6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M5 2H4a1 1 0 0 0-1 1v3L1 8l2 2v3a1 1 0 0 0 1 1h1"/><path d="M11 2h1a1 1 0 0 1 1 1v3l2 2-2 2v3a1 1 0 0 1-1 1h-1"/></svg>`,
    listTableAttributes: `<svg viewBox="0 0 16 16" fill="none" stroke="#0891b2" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="2" width="14" height="12" rx="1"/><line x1="1" y1="6" x2="15" y2="6"/><line x1="5" y1="6" x2="5" y2="14"/><line x1="10" y1="6" x2="10" y2="14"/></svg>`,
    generateRelationshipDiagram: `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="2" cy="8" r="1.6" fill="#a855f7"/><circle cx="8" cy="2" r="1.6" fill="#a855f7"/><circle cx="8" cy="14" r="1.6" fill="#a855f7"/><circle cx="14" cy="8" r="1.6" fill="#a855f7"/><line x1="3.5" y1="7.2" x2="6.4" y2="3.2" stroke="#a855f7" stroke-width="1.2"/><line x1="3.5" y1="8.8" x2="6.4" y2="12.8" stroke="#a855f7" stroke-width="1.2"/><line x1="9.6" y1="3.2" x2="12.5" y2="7.2" stroke="#a855f7" stroke-width="1.2"/><line x1="9.6" y1="12.8" x2="12.5" y2="8.8" stroke="#a855f7" stroke-width="1.2"/></svg>`,
    findFieldOnForm: `<svg viewBox="0 0 16 16" fill="none" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="6.5" cy="6.5" r="4"/><line x1="9.5" y1="9.5" x2="14.5" y2="14.5"/></svg>`,
    showFormLogicalNames: `<svg viewBox="0 0 16 16" fill="none" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M2 3h12M2 8h7M2 13h12"/><path d="M11 7l3 2-3 2"/></svg>`,
    searchUsersByRole: `<svg viewBox="0 0 16 16" fill="none" stroke="#3b82f6" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="6" cy="5" r="2.5"/><path d="M1 14c0-3 2-4.5 5-4.5s5 1.5 5 4.5"/><circle cx="12.5" cy="5" r="1.8"/><path d="M12.5 9.2c2.2 0 3.5 1.2 3.5 3.3"/></svg>`,
    getUserDetails: `<svg viewBox="0 0 16 16" fill="none" stroke="#22c55e" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/></svg>`,
    privilegeChecker: `<svg viewBox="0 0 16 16" fill="none" stroke="#8b5cf6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M8 1.5L2 4v4c0 3.5 2.5 5.8 6 7 3.5-1.2 6-3.5 6-7V4z"/><polyline points="5.5,8 7,9.5 10.5,6"/></svg>`,
    pluginTraceLogs: `<svg viewBox="0 0 16 16" fill="none" stroke="#f97316" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="1" width="10" height="13" rx="1.5"/><line x1="5.5" y1="5" x2="10.5" y2="5"/><line x1="5.5" y1="8" x2="10.5" y2="8"/><line x1="5.5" y1="11" x2="8.5" y2="11"/></svg>`,
    flags: `<svg viewBox="0 0 16 16" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M3 15V1.5M3 2h9l-2 3 2 3H3"/></svg>`,
    impersonation: `<svg viewBox="0 0 16 16" fill="none" stroke="#a855f7" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/></svg>`,
    consoleLog: `<svg viewBox="0 0 16 16" fill="none" stroke="#ef4444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="2.5" width="13" height="11" rx="1"/><path d="m4 6 2 2-2 2m4 0h4"/></svg>`,
    performance: `<svg viewBox="0 0 16 16" fill="none" stroke="#22c55e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M2 12a6 6 0 1 1 12 0"/><path d="M8 11l3-4"/><circle cx="8" cy="11" r="1"/></svg>`,
    flowHealth: `<svg viewBox="0 0 16 16" fill="none" stroke="#ec4899" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M8 13.5C8 13.5 1.5 9.5 1.5 5.8a3.1 3.1 0 0 1 5.5-2A3.1 3.1 0 0 1 14.5 5.8c0 3.7-6.5 7.7-6.5 7.7z"/></svg>`,
};
// ============================================================================
// D365SPEEDUP OBJECT
// ============================================================================
const D365Speedup = {
    Constants: {
        CONFIG_PATH: "config.json",
        DEFAULT_ICON: "📁",
        PAGE_WORLD: "MAIN",
    },
    State: {
        configData: [],
        selectedSnippet: null,
    },
    DOM: {
        sidebar: document.getElementById("sidebar"),
        burgerMenu: document.getElementById("burgerMenu"),
        overlay: document.getElementById("overlay"),
        navContainer: document.getElementById("navContainer"),
        contentTitle: document.getElementById("contentTitle"),
        contentArea: document.getElementById("contentArea"),
        mainTabs: document.getElementById("mainTabs"),
        panelToggleBtn: document.getElementById("panelToggleBtn"),
        themeToggleBtn: document.getElementById("themeToggleBtn"),
    },
    Enums: {},
    Helpers: {},
    Handlers: {},
    Storage: {},
    Core: {},
};
// ============================================================================
// HELPERS
// ============================================================================
D365Speedup.Helpers = {
    isSidebarContext: function () {
        return new URLSearchParams(window.location.search).get("mode") === "sidebar";
    },
    getEntityDisplayName: async function (logicalName) {
        try {
            if (!logicalName)
                return "";
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id)
                return "";
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (logicalName) => {
                    var _a;
                    try {
                        const XrmContext = window.Xrm || window.parent?.Xrm || window.top?.Xrm;
                        if (!XrmContext)
                            return "";
                        // page cache
                        (_a = window).__d365_entityDisplayCache || (_a.__d365_entityDisplayCache = {});
                        if (window.__d365_entityDisplayCache[logicalName]) {
                            return window.__d365_entityDisplayCache[logicalName];
                        }
                        const globalCtx = XrmContext.Utility.getGlobalContext();
                        const clientUrl = globalCtx.getClientUrl?.() || "";
                        if (!clientUrl)
                            return "";
                        const url = `${clientUrl}/api/data/v9.2/EntityDefinitions(LogicalName='${encodeURIComponent(logicalName)}')` +
                            `?$select=LogicalName,DisplayName,DisplayCollectionName`;
                        const res = await fetch(url, {
                            headers: {
                                "OData-MaxVersion": "4.0",
                                "OData-Version": "4.0",
                                Accept: "application/json"
                            },
                            credentials: "include"
                        });
                        if (!res.ok)
                            return "";
                        const data = await res.json();
                        const singular = data?.DisplayName?.UserLocalizedLabel?.Label ||
                            data?.DisplayName?.LocalizedLabels?.[0]?.Label ||
                            "";
                        const plural = data?.DisplayCollectionName?.UserLocalizedLabel?.Label ||
                            data?.DisplayCollectionName?.LocalizedLabels?.[0]?.Label ||
                            "";
                        const payload = { singular, plural };
                        window.__d365_entityDisplayCache[logicalName] = payload;
                        return payload;
                    }
                    catch (e) {
                        return "";
                    }
                },
                args: [logicalName]
            });
            // result is either "" or {singular, plural}
            return result || "";
        }
        catch (err) {
            console.warn("getEntityDisplayName failed:", err);
            return "";
        }
    },
    getCurrentUserEmail: async function () {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id)
                return "";
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async () => {
                    var _a;
                    try {
                        const XrmContext = window.Xrm || window.parent?.Xrm || window.top?.Xrm;
                        if (!XrmContext)
                            return "";
                        // page cache (email rarely changes)
                        (_a = window).__d365_currentUserEmail || (_a.__d365_currentUserEmail = null);
                        if (window.__d365_currentUserEmail)
                            return window.__d365_currentUserEmail;
                        const globalCtx = XrmContext.Utility.getGlobalContext();
                        const clientUrl = globalCtx.getClientUrl?.() || "";
                        if (!clientUrl)
                            return "";
                        const userCtx = globalCtx.userSettings || {};
                        const userId = (userCtx.userId || "").replace(/[{}]/g, "");
                        if (!userId)
                            return "";
                        const url = `${clientUrl}/api/data/v9.2/systemusers(${encodeURIComponent(userId)})` +
                            `?$select=internalemailaddress,domainname`;
                        const res = await fetch(url, {
                            headers: {
                                "OData-MaxVersion": "4.0",
                                "OData-Version": "4.0",
                                Accept: "application/json",
                            },
                            credentials: "include",
                        });
                        if (!res.ok)
                            return "";
                        const data = await res.json();
                        const email = data?.internalemailaddress || data?.domainname || "";
                        window.__d365_currentUserEmail = email;
                        return email;
                    }
                    catch (e) {
                        return "";
                    }
                },
                args: []
            });
            return result || "";
        }
        catch (err) {
            console.warn("getCurrentUserEmail failed:", err);
            return "";
        }
    },
    getContextInfo: async function () {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id) {
                console.warn("No active tab found.");
                return {};
            }
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: () => {
                    try {
                        const XrmContext = window.Xrm || window.parent?.Xrm || window.top?.Xrm;
                        if (!XrmContext)
                            return {};
                        const globalCtx = XrmContext.Utility.getGlobalContext();
                        const pageCtx = XrmContext.Utility?.getPageContext?.();
                        const page = XrmContext.Page;
                        // Parse record ID, table name and page type directly from the URL -
                        // avoids relying on the deprecated Xrm.Page API where possible.
                        const _sp = new URLSearchParams(window.location.search);
                        const _hp = new URLSearchParams(window.location.hash.replace(/^#/, ""));
                        const _urlGet = (k) => _sp.get(k) || _hp.get(k) || "";
                        const urlCtx = {
                            etn: _urlGet("etn"),
                            id: _urlGet("id").replace(/[{}]/g, ""),
                            pagetype: _urlGet("pagetype"),
                        };
                        const environmentId = globalCtx.organizationSettings?.bapEnvironmentId || "";
                        const clientUrl = globalCtx.getClientUrl?.() || "";
                        const logicalName = pageCtx?.input?.entityName ||
                            urlCtx.etn ||
                            page?.data?.entity?.getEntityName?.() || "";
                        const displayName = pageCtx?.input?.entityDisplayName ||
                            (logicalName
                                ? logicalName.charAt(0).toUpperCase() + logicalName.slice(1)
                                : "");
                        const recordId = urlCtx.id ||
                            (page?.data?.entity?.getId?.() || "").toString().trim().replace(/[{}]/g, "");
                        const appId = globalCtx?.organizationSettings?.organizationId || "";
                        const pageType = pageCtx?.input?.pageType || urlCtx.pagetype || "";
                        const userCtx = globalCtx.userSettings || {};
                        const userId = userCtx.userId?.replace(/[{}]/g, "") || "";
                        const userName = userCtx.userName || "";
                        const userRoles = userCtx.securityRoles || [];
                        const businessUnitId = userCtx.businessUnitId?.replace(/[{}]/g, "") || "";
                        const userLanguage = userCtx.languageId || "";
                        const orgId = globalCtx.organizationSettings?.organizationId || "";
                        const orgName = globalCtx.organizationSettings?.uniqueName || "";
                        const orgBaseCurrencyId = globalCtx.organizationSettings?.baseCurrencyId || "";
                        const clientType = globalCtx.client?.getClient?.() || "";
                        const formType = page?.ui?.getFormType?.() || 0;
                        const formName = page?.ui?.formSelector?.getCurrentItem?.()?.getLabel?.() || "";
                        const formTypeName = {
                            0: "Undefined",
                            1: "Create",
                            2: "Update",
                            3: "Read Only",
                            4: "Disabled",
                            6: "Bulk Edit",
                        }[formType] || "Unknown";
                        return {
                            clientUrl,
                            environmentId,
                            logicalName,
                            displayName,
                            recordId,
                            appId,
                            pageType,
                            userId,
                            userName,
                            userRoles,
                            businessUnitId,
                            userLanguage,
                            orgId,
                            orgName,
                            orgBaseCurrencyId,
                            clientType,
                            formType,
                            formTypeName,
                            formName,
                        };
                    }
                    catch (innerErr) {
                        console.warn("Error inside Xrm context:", innerErr);
                        return {};
                    }
                },
            });
            // ---- Fallback object (unchanged) ----
            const ctx = result || {
                clientUrl: "",
                environmentId: "",
                logicalName: "",
                displayName: "",
                recordId: "",
                appId: "",
                pageType: "",
                userId: "",
                userName: "",
                userEmail: "",
                userRoles: [],
                businessUnitId: "",
                userLanguage: "",
                orgId: "",
                orgName: "",
                orgBaseCurrencyId: "",
                clientType: "",
                formType: 0,
                formTypeName: "",
            };
            // ---- Upgrade displayName using sibling helper ----
            if (ctx.logicalName) {
                const naive = ctx.logicalName
                    ? ctx.logicalName.charAt(0).toUpperCase() + ctx.logicalName.slice(1)
                    : "";
                const shouldUpgrade = !ctx.displayName || ctx.displayName === naive;
                if (shouldUpgrade && D365Speedup?.Helpers?.getEntityDisplayName) {
                    try {
                        const meta = await D365Speedup.Helpers.getEntityDisplayName(ctx.logicalName);
                        const betterName = (meta && typeof meta === "object")
                            ? (meta.singular || "")
                            : (meta || "");
                        if (betterName)
                            ctx.displayName = betterName;
                    }
                    catch (e) {
                        console.warn("DisplayName metadata lookup failed:", e?.message || e);
                    }
                }
            }
            ctx.userEmail = await D365Speedup.Helpers.getCurrentUserEmail();
            return ctx;
        }
        catch (err) {
            console.warn("Could not get Xrm context:", err);
            return {};
        }
    },
    fetchODataAutoComplete: async function (dataSource, query) {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id) {
                console.warn("No active D365 tab found.");
                return [];
            }
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (dataSource, query) => {
                    try {
                        const XrmContext = window.Xrm || window.parent?.Xrm || window.top?.Xrm;
                        if (!XrmContext) {
                            console.warn("Xrm not available in page context.");
                            return [];
                        }
                        const baseUrl = XrmContext.Utility.getGlobalContext().getClientUrl() + "/api/data/v9.2";
                        const safeQuery = query.replace(/'/g, "''");
                        const { entity, select, orderby, top, filterTemplate } = dataSource;
                        if (!entity)
                            throw new Error("Missing entity in dataSource.");
                        const toPlural = (name) => {
                            if (!name)
                                return "";
                            if (name.toLowerCase().includes("definition"))
                                return name;
                            if (name.endsWith("y") && !/[aeiou]y$/i.test(name))
                                return name.slice(0, -1) + "ies";
                            if (/(s|sh|ch|x|z)$/i.test(name))
                                return name + "es";
                            return name + "s";
                        };
                        const isMetadata = /definition/i.test(entity);
                        if (isMetadata) {
                            const url = `${baseUrl}/${entity}` +
                                `?$select=${select.join(",")}` +
                                (filterTemplate ? `&$filter=${filterTemplate}` : "");
                            const response = await fetch(url, { headers: { Accept: "application/json" } });
                            const json = await response.json();
                            if (!response.ok)
                                throw new Error(json.error?.message || response.statusText);
                            let results = json.value || [];
                            const q = query.toLowerCase();
                            results = results.filter((r) => {
                                const ln = (r.LogicalName || "").toLowerCase();
                                const dn = (r.DisplayName?.UserLocalizedLabel?.Label || "").toLowerCase();
                                return ln.includes(q) || dn.includes(q);
                            });
                            return results.slice(0, top || 10);
                        }
                        const filter = (filterTemplate || "")
                            .replace(/{query}/g, safeQuery)
                            .replace(/\s+/g, " ")
                            .trim();
                        const encodedFilter = encodeURI(filter);
                        const pluralEntity = toPlural(entity);
                        const url = `${baseUrl}/${pluralEntity}` +
                            `?$select=${select.join(",")}` +
                            `${orderby ? `&$orderby=${orderby}` : ""}` +
                            `${top ? `&$top=${top}` : ""}` +
                            (filter ? `&$filter=${encodedFilter}` : "");
                        const response = await fetch(url, { headers: { Accept: "application/json" } });
                        const json = await response.json();
                        if (!response.ok)
                            throw new Error(json.error?.message || response.statusText);
                        return json.value || [];
                    }
                    catch (err) {
                        console.warn("AutoComplete error:", err.message);
                        return [];
                    }
                },
                args: [dataSource, query],
            });
            return result || [];
        }
        catch (err) {
            console.warn("AutoComplete fetch failed:", err.message);
            return [];
        }
    },
    attachAutoCompleteInput: function (inputEl, dataSource) {
        const container = document.createElement("div");
        container.className = "autocomplete-container";
        inputEl.parentNode.insertBefore(container, inputEl);
        const wrapper = document.createElement("div");
        wrapper.className = "input-wrapper";
        container.appendChild(wrapper);
        wrapper.appendChild(inputEl);
        const clearBtn = document.createElement("span");
        clearBtn.className = "clear-btn";
        clearBtn.title = "Clear";
        clearBtn.textContent = "✕";
        wrapper.appendChild(clearBtn);
        const spinner = document.createElement("div");
        spinner.className = "autocomplete-spinner";
        wrapper.appendChild(spinner);
        const list = document.createElement("div");
        list.className = "autocomplete-list";
        container.appendChild(list);
        const highlightMatch = (text, query) => {
            const regex = new RegExp(`(${query})`, "ig");
            return text.replace(regex, "<mark>$1</mark>");
        };
        const minChars = dataSource.minChars ?? 2;
        const displayTemplate = dataSource.displayFormat || "{name}";
        const valueField = dataSource.valueField || "name";
        let debounceTimer = null;
        clearBtn.addEventListener("click", () => {
            inputEl.value = "";
            list.innerHTML = "";
            clearBtn.style.display = "none";
        });
        const toggleClearBtn = () => {
            clearBtn.style.display = inputEl.value.trim() ? "block" : "none";
        };
        inputEl.addEventListener("input", async () => {
            toggleClearBtn();
            const query = inputEl.value.trim();
            if (debounceTimer !== null)
                clearTimeout(debounceTimer);
            if (query.length < minChars) {
                list.innerHTML = "";
                wrapper.classList.remove("loading");
                return;
            }
            debounceTimer = setTimeout(async () => {
                try {
                    wrapper.classList.add("loading");
                    const resolvedDataSource = { ...dataSource };
                    if (dataSource.entityTemplate) {
                        resolvedDataSource.entity = dataSource.entityTemplate.replace(/\{([^}]+)\}/g, (_, inputId) => {
                            const refEl = document.getElementById(inputId);
                            return refEl?.value?.trim() || "";
                        });
                    }
                    const results = await D365Speedup.Helpers.fetchODataAutoComplete(resolvedDataSource, query);
                    wrapper.classList.remove("loading");
                    toggleClearBtn();
                    list.innerHTML = "";
                    if (!results.length) {
                        const noRes = document.createElement("div");
                        noRes.className = "autocomplete-item disabled";
                        noRes.textContent = "No results found";
                        list.appendChild(noRes);
                        return;
                    }
                    results.forEach((r) => {
                        const displayText = D365Speedup.Helpers.resolveTemplate(r, displayTemplate);
                        const item = document.createElement("div");
                        item.className = "autocomplete-item";
                        item.innerHTML = highlightMatch(displayText, query);
                        item.data = r;
                        item.onclick = function () {
                            inputEl.value = this.data[valueField];
                            if (dataSource.popupateAdditionalFields && Array.isArray(dataSource.popupateAdditionalFields)) {
                                dataSource.popupateAdditionalFields.forEach((extra) => {
                                    const { schemaName, fieldName } = extra;
                                    if (!schemaName || !fieldName)
                                        return;
                                    const resolvedValue = D365Speedup.Helpers.resolveTemplate(this.data, `{${schemaName}}`);
                                    const targetEl = document.getElementById(fieldName);
                                    if (targetEl) {
                                        let val = resolvedValue || "";
                                        if (targetEl.dataset.stripSpaces)
                                            val = val.replace(/\s+/g, "");
                                        const suffix = targetEl.dataset.appendSuffix;
                                        if (suffix && !val.endsWith(suffix))
                                            val += suffix;
                                        targetEl.value = val;
                                        const w = targetEl.closest(".input-wrapper-dv") || targetEl.closest(".input-wrapper");
                                        const c = w?.querySelector(".clear-btn");
                                        if (c)
                                            c.style.display = targetEl.value ? "block" : "none";
                                    }
                                });
                            }
                            list.innerHTML = "";
                            toggleClearBtn();
                        };
                        list.appendChild(item);
                    });
                }
                catch (err) {
                    wrapper.classList.remove("loading");
                    console.warn("Autocomplete fetch error:", err.message);
                }
            }, 300);
        });
        document.addEventListener("click", (e) => {
            if (!container.contains(e.target))
                list.innerHTML = "";
        });
    },
    showToast: function (msg) {
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.classList.add("show"), 10);
        setTimeout(() => toast.remove(), 2000);
    },
    showError: function (message) {
        D365Speedup.DOM.contentArea.innerHTML = `<div class="error-box">${message}</div>`;
    },
    generateTable: function (data) {
        if (!Array.isArray(data))
            return `<div>${data}</div>`;
        if (data.length === 0)
            return `<div>No results</div>`;
        const headers = Object.keys(data[0]);
        const rows = data
            .map((r) => `<tr>${headers.map((h) => `<td>${r[h] ?? ""}</td>`).join("")}</tr>`)
            .join("");
        return `
      <table class="output-table">
        <thead><tr>${headers.map((h) => `<th title="${h}">${h}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
    },
    copyToClipboard: function (text) {
        navigator.clipboard.writeText(text || "");
        D365Speedup.Helpers.showToast("Copied to clipboard!");
    },
    escapeHTML: function (str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    },
    resolveTemplate: function (obj, template) {
        return template.replace(/\{([\w./]+)\}/g, (_, path) => {
            try {
                return path.split('/').reduce((acc, key) => acc?.[key], obj) ?? '';
            }
            catch {
                return '';
            }
        });
    },
    // =====================================================================
    // Generic: Collapsible Sections + Advanced Tables (reusable by snippets)
    // =====================================================================
    renderCollapsibleTables: function (sections, options = {}) {
        const { openFirst = true, emptyText = "No records", showCounts = true, } = options;
        const esc = (s) => String(s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const renderCell = (val) => {
            if (val == null)
                return "";
            const s = String(val);
            if (s.includes("<a ") || s.includes("</a>") || s.includes("<span") || s.includes("<div"))
                return s;
            return esc(s);
        };
        if (!Array.isArray(sections) || !sections.length) {
            return `<div class="no-data">${esc(emptyText)}</div>`;
        }
        const htmlSections = sections.map((sec, idx) => {
            const title = sec?.title || `Section ${idx + 1}`;
            const open = typeof sec?.open === "boolean" ? sec.open : (openFirst && idx === 0);
            const key = (sec?.key || `sec${idx + 1}`).replace(/[^\w-]/g, "");
            const payload = sec?.rows;
            // interactiveTable payload
            if (payload && typeof payload === "object" && payload.__type === "interactiveTable") {
                const gridId = `grid_${key}_${Math.random().toString(36).slice(2, 8)}`;
                const rowsArr = Array.isArray(payload.rows) ? payload.rows : [];
                const countText = showCounts ? ` (${rowsArr.length})` : "";
                return `
          <details ${open ? "open" : ""} data-grid="1" data-gridid="${gridId}">
            <summary>${esc(title)}${countText}</summary>
            <div id="${gridId}"></div>
          </details>
        `;
            }
            // normal HTML-table section (existing behavior)
            const rows = Array.isArray(sec?.rows) ? sec.rows : [];
            const countText = showCounts ? ` (${rows.length})` : "";
            if (!rows.length) {
                return `
          <details ${open ? "open" : ""}>
            <summary>${esc(title)}${countText}</summary>
            <div class="no-data" style="padding:10px;">${esc(emptyText)}</div>
          </details>
        `;
            }
            const headers = Object.keys(rows[0] || {});
            const thead = headers.map((h) => `<th class="sortable" data-col="${esc(h)}" title="${esc(h)}">${esc(h)}</th>`).join("");
            const tbody = rows.map((r) => `<tr>${headers.map((h) => `<td>${renderCell(r?.[h])}</td>`).join("")}</tr>`).join("");
            return `
        <details ${open ? "open" : ""}>
          <summary>${esc(title)}${countText}</summary>
          <div class="table-wrapper">
            <table class="advanced-table sortable">
              <thead><tr>${thead}</tr></thead>
              <tbody>${tbody}</tbody>
            </table>
          </div>
        </details>
      `;
        }).join("");
        // After HTML is placed in DOM, bind any interactive grids
        requestAnimationFrame(() => {
            const root = document.querySelector(".collapsible-tables");
            if (!root)
                return;
            root.querySelectorAll('details[data-grid="1"]').forEach((detailsEl) => {
                const gridId = detailsEl.getAttribute("data-gridid");
                if (!gridId)
                    return;
                // find the matching section again by id pattern
                const secKey = gridId.split("_")[1]; // grid_<key>_<rand>
                const sec = sections.find((s) => (String(s?.key || "").replace(/[^\w-]/g, "") === secKey));
                const payload = sec?.rows;
                if (!payload || payload.__type !== "interactiveTable")
                    return;
                const container = document.getElementById(gridId);
                if (!container)
                    return;
                D365Speedup.Helpers.bindInteractiveGrid(container, payload.rows || [], payload.datasetName || (sec?.title || "Result"), payload.gridOptions || {});
            });
        });
        return `
      <div class="collapsible-tables">
        ${htmlSections}
      </div>
    `;
    },
    // =====================================================================
    // Interactive Data Grid (Search + Sort + Column Filters + Resize)
    // =====================================================================
    bindInteractiveGrid: function (containerEl, data, datasetName, options = {}) {
        if (!containerEl)
            return;
        containerEl.innerHTML = "";
        // Defaults (backwards compatible)
        const defaultOptions = {
            enableSearch: true,
            enableFilters: true,
            enableSorting: true,
            enableResizing: true,
            showRenderTime: false,
            allowHtml: false,
            minSearchChars: 2,
            collapsed: false,
            columnOrder: null
        };
        const mergedOptions = { ...defaultOptions, ...(options || {}) };
        if (!D365Speedup.Helpers.InteractiveTable) {
            D365Speedup.Helpers.InteractiveTable = class InteractiveTable {
                constructor(config) {
                    this.container = document.getElementById(config.containerId);
                    this.datasetName = config.datasetName || "Dataset";
                    this.rawData = Array.isArray(config.data) ? config.data.slice() : [];
                    this.options = { ...defaultOptions, ...(config.options || {}) };
                    this.columns = this.inferColumns();
                    this.globalSearchTerm = "";
                    this.columnFilters = {};
                    this.sortState = { columnKey: null, direction: null };
                    this.distinctValues = this.computeDistinctValues();
                    this.columnMeta = this.buildColumnMeta();
                    this.globalSearchInput = null;
                    this.refreshButton = null;
                    this.titleBar = null;
                    this.titleLeft = null;
                    this.chevron = null;
                    this.colgroup = null;
                    this.headerRow = null;
                    this.tbody = null;
                    this.footer = null;
                    this.filterPopup = null;
                    this.activeFilterColumn = null;
                    this._applyCollapsedUi = null;
                    this.buildStructure();
                    this.buildHeaderCells();
                    this.attachGlobalEvents();
                    // apply initial collapsed state AFTER DOM exists
                    if (this.options.collapsed) {
                        this.container.classList.add("collapsed");
                    }
                    else {
                        this.container.classList.remove("collapsed");
                    }
                    this.updateTable();
                }
                inferColumns() {
                    const cols = [];
                    const colSet = new Set();
                    // discover columns from data
                    this.rawData.forEach((row) => {
                        Object.keys(row || {}).forEach((k) => {
                            if (!colSet.has(k)) {
                                colSet.add(k);
                                cols.push(k);
                            }
                        });
                    });
                    // apply preferred order if provided
                    const preferred = Array.isArray(this.options?.columnOrder) ? this.options.columnOrder : null;
                    if (preferred && preferred.length) {
                        const ordered = [];
                        preferred.forEach((k) => {
                            if (colSet.has(k) && !ordered.includes(k))
                                ordered.push(k);
                        });
                        cols.forEach((k) => {
                            if (!ordered.includes(k) && !k.startsWith("__"))
                                ordered.push(k);
                        });
                        return ordered;
                    }
                    return cols.filter((k) => !k.startsWith("__"));
                }
                computeDistinctValues() {
                    const map = {};
                    this.columns.forEach((key) => {
                        const set = new Set();
                        this.rawData.forEach((row) => {
                            const val = row?.[key];
                            if (val !== undefined && val !== null && String(val) !== "")
                                set.add(String(val));
                        });
                        map[key] = Array.from(set);
                    });
                    return map;
                }
                buildColumnMeta() {
                    const meta = {};
                    this.columns.forEach((key) => {
                        const values = this.distinctValues[key] || [];
                        let longest = 0;
                        values.forEach((v) => { longest = Math.max(longest, String(v ?? "").length); });
                        const filterType = values.length > 0 && values.length <= 15 && longest <= 25 ? "list" : "text";
                        meta[key] = { filterType };
                    });
                    return meta;
                }
                buildStructure() {
                    this.container.classList.add("data-table-container");
                    const titleBar = document.createElement("div");
                    titleBar.className = "table-title-bar";
                    this.titleBar = titleBar;
                    const titleLeft = document.createElement("div");
                    titleLeft.className = "table-title-left";
                    const chevron = document.createElement("span");
                    chevron.className = "chevron-icon";
                    chevron.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 5L7 9L11 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
                    const datasetNameEl = document.createElement("span");
                    datasetNameEl.className = "dataset-name";
                    datasetNameEl.textContent = this.datasetName;
                    titleLeft.appendChild(chevron);
                    titleLeft.appendChild(datasetNameEl);
                    this.chevron = chevron;
                    this.titleLeft = titleLeft;
                    const titleRight = document.createElement("div");
                    titleRight.className = "table-title-right";
                    const globalSearch = document.createElement("input");
                    globalSearch.type = "text";
                    globalSearch.placeholder = "Search all columns...";
                    globalSearch.className = "global-search-input";
                    this.globalSearchInput = globalSearch;
                    const refreshButton = document.createElement("button");
                    refreshButton.type = "button";
                    refreshButton.className = "refresh-button";
                    refreshButton.title = "Refresh grid (reset filters/search/sort)";
                    refreshButton.innerHTML = "&#x21bb;";
                    this.refreshButton = refreshButton;
                    titleRight.appendChild(globalSearch);
                    titleRight.appendChild(refreshButton);
                    // feature toggle: search
                    if (!this.options.enableSearch)
                        globalSearch.style.display = "none";
                    titleBar.appendChild(titleLeft);
                    titleBar.appendChild(titleRight);
                    this.container.appendChild(titleBar);
                    const inner = document.createElement("div");
                    inner.className = "table-inner";
                    const scrollWrapper = document.createElement("div");
                    scrollWrapper.className = "table-scroll-wrapper";
                    const table = document.createElement("table");
                    table.className = "data-table";
                    const colgroup = document.createElement("colgroup");
                    table.appendChild(colgroup);
                    this.colgroup = colgroup;
                    const thead = document.createElement("thead");
                    const headerRow = document.createElement("tr");
                    thead.appendChild(headerRow);
                    this.headerRow = headerRow;
                    const tbody = document.createElement("tbody");
                    this.tbody = tbody;
                    table.appendChild(thead);
                    table.appendChild(tbody);
                    scrollWrapper.appendChild(table);
                    inner.appendChild(scrollWrapper);
                    const footer = document.createElement("div");
                    footer.className = "table-footer-info";
                    this.footer = footer;
                    inner.appendChild(footer);
                    this.container.appendChild(inner);
                    const filterPopup = document.createElement("div");
                    filterPopup.className = "column-filter-popup hidden";
                    this.filterPopup = filterPopup;
                    document.body.appendChild(filterPopup);
                    // collapse-aware UI (hide search + refresh when collapsed)
                    const applyCollapsedUi = () => {
                        const isCollapsed = this.container.classList.contains("collapsed");
                        // Search box: only if feature enabled
                        if (this.options.enableSearch) {
                            globalSearch.style.display = isCollapsed ? "none" : "";
                        }
                        // Refresh: hide when collapsed
                        refreshButton.style.display = isCollapsed ? "none" : "";
                    };
                    // store for chevron click handler to reuse
                    this._applyCollapsedUi = applyCollapsedUi;
                    // initial state (supports options.collapsed)
                    if (this.options.collapsed) {
                        this.container.classList.add("collapsed");
                    }
                    // apply initial visibility
                    applyCollapsedUi();
                }
                buildHeaderCells() {
                    this.headerRow.innerHTML = "";
                    this.colgroup.innerHTML = "";
                    this.columns.forEach((key, index) => {
                        const col = document.createElement("col");
                        col.style.width = "160px";
                        this.colgroup.appendChild(col);
                        const th = document.createElement("th");
                        th.dataset.key = key;
                        th.dataset.index = String(index);
                        const content = document.createElement("div");
                        content.className = "th-content";
                        const label = document.createElement("span");
                        label.className = "header-label";
                        label.textContent = key;
                        label.title = key;
                        const sortIcons = document.createElement("span");
                        sortIcons.className = "sort-icons";
                        sortIcons.innerHTML = '<span class="sort-up">▲</span><span class="sort-down">▼</span>';
                        const filterIcon = document.createElement("span");
                        filterIcon.className = "filter-icon";
                        filterIcon.title = "Filter column";
                        filterIcon.innerHTML =
                            '<svg viewBox="0 0 16 16" aria-hidden="true">' +
                                '<path d="M2 2h12L10 7v5.5a1 1 0 0 1-.553.894l-2 1A1 1 0 0 1 6 13.5V7L2 2z"></path>' +
                                "</svg>";
                        const resizer = document.createElement("span");
                        resizer.className = "col-resizer";
                        content.appendChild(label);
                        if (this.options.enableSorting)
                            content.appendChild(sortIcons);
                        if (this.options.enableFilters)
                            content.appendChild(filterIcon);
                        if (this.options.enableResizing)
                            content.appendChild(resizer);
                        th.appendChild(content);
                        this.headerRow.appendChild(th);
                        th.addEventListener("click", (e) => {
                            if (!this.options.enableSorting)
                                return;
                            if (e.target.closest(".filter-icon") || e.target.closest(".col-resizer"))
                                return;
                            this.handleSortClick(key);
                        });
                        if (this.options.enableFilters) {
                            filterIcon.addEventListener("click", (e) => {
                                e.stopPropagation();
                                this.openFilterPopup(key, th);
                            });
                        }
                        if (this.options.enableResizing) {
                            this.attachResizerEvents(resizer, index);
                        }
                    });
                    this.updateFilterIconClasses();
                }
                attachGlobalEvents() {
                    if (this.options.enableSearch && this.globalSearchInput) {
                        this.globalSearchInput.addEventListener("input", (e) => {
                            this.globalSearchTerm = e.target.value || "";
                            this.updateTable();
                        });
                    }
                    if (this.refreshButton) {
                        this.refreshButton.addEventListener("click", (e) => {
                            e.stopPropagation();
                            this.resetState();
                        });
                    }
                    // collapse toggle - chevron only
                    if (this.chevron)
                        this.chevron.addEventListener("click", () => {
                            this.container.classList.toggle("collapsed");
                            if (typeof this._applyCollapsedUi === "function") {
                                this._applyCollapsedUi();
                            }
                        });
                    document.addEventListener("click", (e) => {
                        if (this.filterPopup.classList.contains("hidden"))
                            return;
                        if (this.filterPopup.contains(e.target))
                            return;
                        if (e.target.closest(".filter-icon"))
                            return;
                        this.closeFilterPopup();
                    });
                    document.addEventListener("keydown", (e) => {
                        if (e.key === "Escape")
                            this.closeFilterPopup();
                    });
                }
                resetState() {
                    this.globalSearchTerm = "";
                    if (this.globalSearchInput)
                        this.globalSearchInput.value = "";
                    this.columnFilters = {};
                    this.sortState = { columnKey: null, direction: null };
                    this.updateSortClasses();
                    this.updateFilterIconClasses();
                    this.updateTable();
                }
                handleSortClick(columnKey) {
                    const state = this.sortState;
                    if (state.columnKey === columnKey) {
                        if (state.direction === "asc")
                            state.direction = "desc";
                        else if (state.direction === "desc") {
                            state.columnKey = null;
                            state.direction = null;
                        }
                        else
                            state.direction = "asc";
                    }
                    else {
                        state.columnKey = columnKey;
                        state.direction = "asc";
                    }
                    this.updateSortClasses();
                    this.updateTable();
                }
                updateSortClasses() {
                    const ths = this.headerRow.querySelectorAll("th");
                    ths.forEach((th) => {
                        th.classList.remove("sorted-asc", "sorted-desc");
                        const key = th.dataset.key;
                        if (this.sortState.columnKey === key) {
                            if (this.sortState.direction === "asc")
                                th.classList.add("sorted-asc");
                            else if (this.sortState.direction === "desc")
                                th.classList.add("sorted-desc");
                        }
                    });
                }
                updateFilterIconClasses() {
                    if (!this.options.enableFilters)
                        return;
                    const ths = this.headerRow.querySelectorAll("th");
                    ths.forEach((th) => {
                        const key = th.dataset.key;
                        const icon = th.querySelector(".filter-icon");
                        if (!icon)
                            return;
                        if (this.columnFilters[key])
                            icon.classList.add("active");
                        else
                            icon.classList.remove("active");
                    });
                }
                attachResizerEvents(resizer, colIndex) {
                    let startX = 0;
                    let startWidth = 0;
                    const colElement = this.colgroup.children[colIndex];
                    const minWidth = 60;
                    const onMouseMove = (e) => {
                        const delta = e.clientX - startX;
                        const newWidth = Math.max(minWidth, startWidth + delta);
                        colElement.style.width = newWidth + "px";
                    };
                    const onMouseUp = () => {
                        document.removeEventListener("mousemove", onMouseMove);
                        document.removeEventListener("mouseup", onMouseUp);
                        resizer.classList.remove("resizing");
                    };
                    resizer.addEventListener("mousedown", (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startX = e.clientX;
                        startWidth = colElement.getBoundingClientRect().width;
                        resizer.classList.add("resizing");
                        document.addEventListener("mousemove", onMouseMove);
                        document.addEventListener("mouseup", onMouseUp);
                    });
                }
                openFilterPopup(columnKey, headerCell) {
                    if (!this.options.enableFilters)
                        return;
                    this.activeFilterColumn = columnKey;
                    const popup = this.filterPopup;
                    popup.innerHTML = "";
                    const meta = this.columnMeta[columnKey] || { filterType: "text" };
                    const filterType = meta.filterType;
                    const currentFilter = this.columnFilters[columnKey];
                    const distinct = this.distinctValues[columnKey] || [];
                    const header = document.createElement("div");
                    header.className = "filter-header";
                    header.textContent = `Filter: ${columnKey}`;
                    popup.appendChild(header);
                    const section = document.createElement("div");
                    section.className = "filter-section";
                    if (filterType === "list") {
                        const selectedSet = currentFilter && currentFilter.type === "list" && currentFilter.values
                            ? new Set(currentFilter.values)
                            : null;
                        const allSelected = !selectedSet || selectedSet.size === 0;
                        distinct.forEach((val) => {
                            const row = document.createElement("div");
                            row.className = "filter-row";
                            const input = document.createElement("input");
                            input.type = "checkbox";
                            input.value = val;
                            input.checked = allSelected || (selectedSet !== null && selectedSet.has(val));
                            const labelEl = document.createElement("label");
                            labelEl.textContent = val;
                            row.appendChild(input);
                            row.appendChild(labelEl);
                            section.appendChild(row);
                        });
                    }
                    else {
                        const textInput = document.createElement("input");
                        textInput.className = "filter-text-input";
                        textInput.type = "text";
                        textInput.placeholder = "Contains text...";
                        textInput.value =
                            currentFilter && currentFilter.type === "text" ? currentFilter.text || "" : "";
                        section.appendChild(textInput);
                    }
                    popup.appendChild(section);
                    const actions = document.createElement("div");
                    actions.className = "filter-actions";
                    const actionsLeft = document.createElement("div");
                    actionsLeft.className = "filter-actions-left";
                    const actionsRight = document.createElement("div");
                    actionsRight.className = "filter-actions-right";
                    const btnSelectAll = document.createElement("button");
                    btnSelectAll.className = "btn";
                    btnSelectAll.textContent = "Select All";
                    const btnClear = document.createElement("button");
                    btnClear.className = "btn";
                    btnClear.textContent = "Clear";
                    const btnApply = document.createElement("button");
                    btnApply.className = "btn btn-primary";
                    btnApply.textContent = "Apply";
                    actionsLeft.appendChild(btnSelectAll);
                    actionsLeft.appendChild(btnClear);
                    actionsRight.appendChild(btnApply);
                    actions.appendChild(actionsLeft);
                    actions.appendChild(actionsRight);
                    popup.appendChild(actions);
                    if (filterType === "list") {
                        const checkboxes = Array.from(section.querySelectorAll('input[type="checkbox"]'));
                        btnSelectAll.addEventListener("click", () => checkboxes.forEach((cb) => (cb.checked = true)));
                        btnClear.addEventListener("click", () => checkboxes.forEach((cb) => (cb.checked = false)));
                        btnApply.addEventListener("click", () => {
                            const selected = checkboxes.filter((cb) => cb.checked).map((cb) => cb.value);
                            if (selected.length === 0 || selected.length === distinct.length)
                                delete this.columnFilters[columnKey];
                            else
                                this.columnFilters[columnKey] = { type: "list", values: new Set(selected) };
                            this.closeFilterPopup();
                            this.updateTable();
                        });
                    }
                    else {
                        const textInput = section.querySelector("input.filter-text-input");
                        btnSelectAll.style.display = "none";
                        btnClear.addEventListener("click", () => { textInput.value = ""; });
                        btnApply.addEventListener("click", () => {
                            const value = (textInput.value || "").trim();
                            if (value)
                                this.columnFilters[columnKey] = { type: "text", text: value };
                            else
                                delete this.columnFilters[columnKey];
                            this.closeFilterPopup();
                            this.updateTable();
                        });
                    }
                    const rect = headerCell.getBoundingClientRect();
                    popup.style.left = rect.left + window.scrollX + "px";
                    popup.style.top = rect.bottom + window.scrollY + "px";
                    popup.classList.remove("hidden");
                }
                closeFilterPopup() {
                    this.filterPopup.classList.add("hidden");
                    this.activeFilterColumn = null;
                }
                rowPassesColumnFilters(row) {
                    for (const key in this.columnFilters) {
                        const cfg = this.columnFilters[key];
                        const rawVal = row?.[key];
                        const val = rawVal == null ? "" : String(rawVal);
                        if (cfg.type === "list") {
                            const set = cfg.values;
                            if (set && set.size > 0 && !set.has(val))
                                return false;
                        }
                        else if (cfg.type === "text") {
                            const text = (cfg.text || "").toLowerCase();
                            if (text && !val.toLowerCase().includes(text))
                                return false;
                        }
                    }
                    return true;
                }
                computeFilteredSortedData() {
                    const termRaw = this.globalSearchTerm || "";
                    const minChars = this.options.minSearchChars ?? 2;
                    const globalTerm = termRaw.length >= minChars ? termRaw.toLowerCase() : "";
                    let rows = this.rawData.filter((row) => {
                        if (!this.rowPassesColumnFilters(row))
                            return false;
                        if (globalTerm) {
                            return this.columns.some((key) => {
                                const value = row?.[key];
                                return value != null && String(value).toLowerCase().includes(globalTerm);
                            });
                        }
                        return true;
                    });
                    if (this.options.enableSorting) {
                        const state = this.sortState;
                        if (state.columnKey && state.direction) {
                            const key = state.columnKey;
                            const direction = state.direction === "asc" ? 1 : -1;
                            const toNum = (v) => {
                                if (v === null || v === undefined || v === "")
                                    return null;
                                const n = Number(v);
                                return Number.isFinite(n) ? n : null;
                            };
                            const toDateMs = (v) => {
                                if (v === null || v === undefined || v === "")
                                    return null;
                                const ms = Date.parse(String(v));
                                return Number.isFinite(ms) ? ms : null;
                            };
                            const sortKey = `__sort_${key}`;
                            const hasSortKey = rows.length > 0 && rows[0] != null && sortKey in rows[0];
                            const sample = rows
                                .slice(0, 50)
                                .map((r) => r?.[key])
                                .filter((v) => v !== null && v !== undefined && v !== "");
                            const numericHits = sample.filter((v) => toNum(v) !== null).length;
                            const dateHits = sample.filter((v) => toDateMs(v) !== null).length;
                            const sortMode = sample.length === 0
                                ? "string"
                                : dateHits / sample.length >= 0.7
                                    ? "date"
                                    : numericHits / sample.length >= 0.9
                                        ? "number"
                                        : "string";
                            rows.sort((a, b) => {
                                const av = a?.[key];
                                const bv = b?.[key];
                                if (hasSortKey || sortMode === "date") {
                                    const da = toDateMs(hasSortKey ? a?.[sortKey] : av);
                                    const db = toDateMs(hasSortKey ? b?.[sortKey] : bv);
                                    if (da === null && db === null)
                                        return 0;
                                    if (da === null)
                                        return 1;
                                    if (db === null)
                                        return -1;
                                    return (da < db ? -1 : da > db ? 1 : 0) * direction;
                                }
                                if (sortMode === "number") {
                                    const na = toNum(av);
                                    const nb = toNum(bv);
                                    if (na === null && nb === null)
                                        return 0;
                                    if (na === null)
                                        return 1;
                                    if (nb === null)
                                        return -1;
                                    return (na < nb ? -1 : na > nb ? 1 : 0) * direction;
                                }
                                const sa = String(av ?? "").toLowerCase();
                                const sb = String(bv ?? "").toLowerCase();
                                if (sa < sb)
                                    return -1 * direction;
                                if (sa > sb)
                                    return 1 * direction;
                                return 0;
                            });
                        }
                    }
                    return rows;
                }
                escapeHTML(text) {
                    return String(text)
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;");
                }
                getHighlightedHTML(text, term) {
                    if (!term || term.length < 2)
                        return this.escapeHTML(text);
                    const escTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                    const regex = new RegExp(escTerm, "ig");
                    const escapedText = this.escapeHTML(text);
                    return escapedText.replace(regex, (match) => `<span class="cell-highlight">${match}</span>`);
                }
                renderBodyRows(rows, highlightTerm) {
                    this.tbody.innerHTML = "";
                    const frag = document.createDocumentFragment();
                    const isHtmlCell = (v) => {
                        const s = String(v ?? "");
                        return s.includes("<a ") || s.includes("</a>") || s.includes("<span") || s.includes("<div");
                    };
                    rows.forEach((row) => {
                        const tr = document.createElement("tr");
                        this.columns.forEach((key) => {
                            const td = document.createElement("td");
                            const raw = row?.[key];
                            const value = raw == null ? "" : String(raw);
                            const allowHtml = !!this.options.allowHtml;
                            // Tooltip: show full value on hover
                            const tooltipText = value
                                .replace(/<[^>]*>/g, "")
                                .trim();
                            if (tooltipText)
                                td.title = tooltipText;
                            if (allowHtml && isHtmlCell(value)) {
                                td.innerHTML = value;
                            }
                            else if (this.options.enableSearch &&
                                highlightTerm &&
                                highlightTerm.length >= (this.options.minSearchChars ?? 2) &&
                                value.toLowerCase().includes(highlightTerm.toLowerCase())) {
                                td.innerHTML = this.getHighlightedHTML(value, highlightTerm);
                            }
                            else {
                                td.textContent = value;
                            }
                            tr.appendChild(td);
                        });
                        frag.appendChild(tr);
                    });
                    this.tbody.appendChild(frag);
                }
                updateFooterInfo(info) {
                    if (this.options.showFooter === false) {
                        this.footer.style.display = "none";
                        return;
                    }
                    const visible = info.visible;
                    const total = info.total;
                    const cols = this.columns.length;
                    const rt = this.options.showRenderTime
                        ? `<span>Render: <strong>${(info.ms || 0).toFixed(1)} ms</strong></span>`
                        : "";
                    this.footer.innerHTML = `
            <span><strong>${visible}</strong> of <strong>${total}</strong> records shown</span>
            <span>Columns: <strong>${cols}</strong></span>
            ${rt}
          `;
                }
                updateTable() {
                    const t0 = performance.now();
                    const rows = this.computeFilteredSortedData();
                    const t1 = performance.now();
                    const highlightTerm = this.globalSearchTerm || "";
                    this.renderBodyRows(rows, highlightTerm);
                    this.updateFooterInfo({ visible: rows.length, total: this.rawData.length, ms: (t1 - t0) });
                    this.updateFilterIconClasses();
                }
            };
        }
        const id = containerEl.id || ("grid_" + Math.random().toString(36).slice(2, 9));
        containerEl.id = id;
        new D365Speedup.Helpers.InteractiveTable({
            containerId: id,
            data: Array.isArray(data) ? data : [],
            datasetName: datasetName || "Dataset",
            options: mergedOptions
        });
    }
};
// ============================================================================
// HANDLERS (UI and Event Handlers)
// ============================================================================
D365Speedup.Handlers = {
    setupMainTabs: function () {
        const tabs = document.querySelectorAll(".main-tab");
        const activateTab = (tabName) => {
            tabs.forEach((t) => t.classList.remove("active"));
            document
                .querySelector(`.main-tab[data-tab="${tabName}"]`)
                ?.classList.add("active");
        };
        tabs.forEach((tab) => {
            tab.addEventListener("click", async () => {
                const selected = tab.dataset.tab;
                activateTab(selected);
                D365Speedup.DOM.contentTitle.innerHTML = "";
                if (selected === "favorites") {
                    await D365Speedup.Handlers.renderFavoritesInMain();
                    return;
                }
                if (selected === "quick") {
                    await D365Speedup.Handlers.renderQuickAccess();
                    return;
                }
                if (selected === "info") {
                    const { contentArea, contentTitle } = D365Speedup.DOM;
                    const manifest = chrome.runtime.getManifest();
                    contentTitle.innerHTML = "";
                    contentArea.innerHTML = `
            <div class="info-card">
              <div class="info-card-header">
                <img src="assets/icon128.png" class="info-card-icon-img" />
                <div>
                  <div class="info-card-title">${manifest.name}</div>
                  <div class="info-card-version">Version ${manifest.version}</div>
                </div>
              </div>
              <p class="info-card-tagline">Accelerate Dynamics 365 customization and development with smart tools and generators.</p>
              <div class="info-card-divider"></div>
              <div class="info-card-row"><span class="info-label">GitHub</span><a href="https://github.com/CS4OGGY/D365Speedup_Extension" target="_blank" class="info-card-link">github.com/CS4OGGY/D365Speedup_Extension</a></div>
              <div class="info-card-row"><span class="info-label">Feedback</span><a href="https://github.com/CS4OGGY/D365Speedup_Extension/issues" target="_blank" class="info-card-link">Report an issue on GitHub</a></div>
              <div class="info-card-divider"></div>
              <div class="info-card-section-title wn-header" id="wnHeader">
                <span>What's New</span>
                <span class="chevron-icon" id="wnChevron">
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M3 5L7 9L11 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </span>
              </div>
              <div class="wn-list" id="wnList">
                <div class="wn-entry">
                  <div class="wn-toggle open" data-wn="wn-124">
                    <span class="wn-chevron">&#9656;</span><strong>v1.2.4</strong>
                  </div>
                  <ul class="wn-body" id="wn-124">
                    <li>📋 Audit History - new tool to view record change history with summary stats and field-level changes</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-123">
                    <span class="wn-chevron">&#9656;</span><strong>v1.2.3</strong><span class="wn-summary"> - UI polish and Refresh context</span>
                  </div>
                  <ul class="wn-body" id="wn-123" style="display:none">
                    <li>✨ UI polish - input heights, dropdown consistency, Run button prominence</li>
                    <li>↺ Refresh context - re-read pre-filled values from the current page without going back</li>
                    <li>🔙 Back button now shows label for clarity</li>
                    <li>💡 Pre-fill hints on Record Id and user fields</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-122">
                    <span class="wn-chevron">&#9656;</span><strong>v1.2.2</strong><span class="wn-summary"> - Icons, Quick Links, solution lookup</span>
                  </div>
                  <ul class="wn-body" id="wn-122" style="display:none">
                    <li>🎨 Icons - every tool now has its own icon in Favourites, the sidebar nav, and the tool title bar</li>
                    <li>🔗 Quick Links - refreshed with individual icons per shortcut</li>
                    <li>🔍 Solution lookup - now accepts both unique name and display name across all solution tools</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-121">
                    <span class="wn-chevron">&#9656;</span><strong>v1.2.1</strong><span class="wn-summary"> - FetchXML improvements, dark mode, sidebar fix</span>
                  </div>
                  <ul class="wn-body" id="wn-121" style="display:none">
                    <li>🔗 FetchXML aggregate - rich field picker with type badges, smart function filtering by data type, alias auto-update</li>
                    <li>🐛 Bug fixes - stale XML on aggregate toggle, sort alias mismatch errors</li>
                    <li>🌙 Dark mode - improved text readability across all tools</li>
                    <li>📌 Sidebar - stays scoped to the tab it was opened on</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-12">
                    <span class="wn-chevron">&#9656;</span><strong>v1.2</strong><span class="wn-summary"> - FetchXML Builder, Field Dependencies, Power Automates</span>
                  </div>
                  <ul class="wn-body" id="wn-12" style="display:none">
                    <li>🔗 FetchXML Builder - visual query builder with relationships, filters, sort &amp; aggregate</li>
                    <li>🕸️ Field Dependencies - visualise which fields depend on each other on the form</li>
                    <li>⚡ Power Automate preview - browse and inspect flows linked to the current record</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-11">
                    <span class="wn-chevron">&#9656;</span><strong>v1.1</strong><span class="wn-summary"> - Dark/Light toggle, Find Field on Form, UX improvements</span>
                  </div>
                  <ul class="wn-body" id="wn-11" style="display:none">
                    <li>Dark/Light toggle</li>
                    <li>Find Field on Form</li>
                    <li>UX improvements</li>
                  </ul>
                </div>
                <div class="wn-entry">
                  <div class="wn-toggle" data-wn="wn-10">
                    <span class="wn-chevron">&#9656;</span><strong>v1.0</strong><span class="wn-summary"> - Initial release</span>
                  </div>
                  <ul class="wn-body" id="wn-10" style="display:none">
                    <li>Initial release</li>
                  </ul>
                </div>
              </div>
              <div class="info-card-divider"></div>
              <p class="info-card-privacy">Privacy: No data is collected or stored externally. Dataverse tools run in the active browser tab; Deprecations reads public Microsoft documentation.</p>
            </div>
          `;
                    const wnHeader = contentArea.querySelector('#wnHeader');
                    const wnList = contentArea.querySelector('#wnList');
                    const wnChevron = contentArea.querySelector('#wnChevron');
                    wnHeader.addEventListener('click', () => {
                        const open = wnList.style.display === 'none';
                        wnList.style.display = open ? '' : 'none';
                        wnChevron.style.transform = open ? '' : 'rotate(-90deg)';
                    });
                    contentArea.querySelectorAll('.wn-toggle').forEach(toggle => {
                        toggle.addEventListener('click', () => {
                            const id = toggle.dataset.wn;
                            const body = contentArea.querySelector('#' + id);
                            const isOpen = toggle.classList.toggle('open');
                            body.style.display = isOpen ? '' : 'none';
                        });
                    });
                    return;
                }
            });
        });
    },
    renderPlaceholder: function (icon, text) {
        const { contentArea, contentTitle } = D365Speedup.DOM;
        contentTitle.innerHTML = "";
        contentArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${icon}</div>
        <p>${text}</p>
      </div>
    `;
    },
    setupSidebarToggle: function () {
        const { sidebar, burgerMenu, overlay } = D365Speedup.DOM;
        burgerMenu.addEventListener("click", (e) => {
            e.stopPropagation();
            D365Speedup.Handlers.toggleSidebar(!sidebar.classList.contains("open"));
        });
        overlay.addEventListener("click", () => D365Speedup.Handlers.toggleSidebar(false));
        document.addEventListener("click", (e) => {
            if (!sidebar.contains(e.target) && !burgerMenu.contains(e.target)) {
                D365Speedup.Handlers.toggleSidebar(false);
            }
        });
    },
    toggleSidebar: function (show) {
        const { sidebar, overlay, burgerMenu } = D365Speedup.DOM;
        if (show) {
            sidebar.classList.add("open");
            overlay.classList.add("visible");
            burgerMenu.classList.add("hidden");
        }
        else {
            sidebar.classList.remove("open");
            overlay.classList.remove("visible");
            burgerMenu.classList.remove("hidden");
        }
    },
    loadConfig: async function () {
        const url = chrome.runtime.getURL(D365Speedup.Constants.CONFIG_PATH);
        try {
            const res = await fetch(url);
            if (!res.ok)
                throw new Error(`Failed to load config.json (${res.status})`);
            D365Speedup.State.configData = await res.json();
        }
        catch (err) {
            D365Speedup.Helpers.showError(`Unable to load configuration: ${err.message}`);
        }
    },
    renderFavoritesInMain: async function (message = "") {
        const { configData } = D365Speedup.State;
        const { contentArea, contentTitle } = D365Speedup.DOM;
        const favorites = await D365Speedup.Storage.getFavorites();
        contentTitle.innerHTML = ``;
        const allSnippets = configData.flatMap((c) => c.snippets);
        const cardsHTML = favorites.map((favId) => {
            const snippet = allSnippets.find((s) => s.id === favId);
            if (!snippet)
                return "";
            return `
        <div class="fav-card" data-id="${snippet.id}">
          <div class="fav-header">
            ${TOOL_ICONS[snippet.id] ? `<div class="fav-icon">${TOOL_ICONS[snippet.id]}</div>` : ''}
            <div class="fav-title-wrap">
              <span class="fav-title">${snippet.title}</span>
            </div>
            <span class="fav-remove" title="Remove from favorites">★</span>
          </div>
        </div>
      `;
        }).join("");
        contentArea.innerHTML = `
      <p class="favorites-message" role="status"></p>
      <p class="favorites-message error-box" role="alert" hidden></p>
      ${cardsHTML ? `<div class="favorites-grid">${cardsHTML}</div>` : `
        <div class="empty-state">
          <div class="empty-state-icon">⚡</div>
          <p>Browse tools from the <strong>☰</strong> icon in the top right corner,<br/>then use <strong>★</strong> to pin your favourites here.</p>
        </div>`}
      <div class="favorites-transfer">
        <button type="button" class="btn-secondary favorites-transfer-btn" id="exportFavorites" aria-label="Export favorites" title="Export favorites"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M4 17v3h16v-3"/></svg></button>
        <button type="button" class="btn-secondary favorites-transfer-btn" id="importFavorites" aria-label="Import favorites" title="Import favorites"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M4 17v3h16v-3"/></svg></button>
        <input type="file" id="favoritesFile" accept=".json,application/json" hidden>
      </div>`;
        const exportButton = contentArea.querySelector("#exportFavorites");
        const importButton = contentArea.querySelector("#importFavorites");
        const fileInput = contentArea.querySelector("#favoritesFile");
        const status = contentArea.querySelector('[role="status"]');
        const error = contentArea.querySelector('[role="alert"]');
        status.textContent = message;
        const setBusy = (busy) => { exportButton.disabled = importButton.disabled = busy; };
        const showError = (cause) => {
            console.error("[D365SpeedUp] Favorites transfer failed:", cause);
            status.textContent = "";
            error.textContent = cause instanceof Error ? cause.message : String(cause);
            error.hidden = false;
        };
        exportButton.addEventListener("click", async () => {
            setBusy(true);
            error.hidden = true;
            try {
                const data = exportFavorites(await D365Speedup.Storage.getFavorites());
                const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
                const link = document.createElement("a");
                link.href = url;
                link.download = "d365-speedup-favorites.json";
                document.body.appendChild(link);
                try {
                    link.click();
                }
                finally {
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
                status.textContent = "Favorites export started.";
            }
            catch (cause) {
                showError(cause);
            }
            finally {
                setBusy(false);
            }
        });
        importButton.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", async () => {
            const file = fileInput.files?.[0];
            if (!file)
                return;
            setBusy(true);
            error.hidden = true;
            try {
                if (file.size > 1024 * 1024)
                    throw new Error("The favorites file is too large (maximum 1 MB).");
                const imported = importFavorites(await file.text());
                const existing = await D365Speedup.Storage.getFavorites();
                const merged = mergeFavorites(existing, imported);
                await D365Speedup.Storage.saveFavorites(merged);
                const unavailable = imported.filter(id => !allSnippets.some((snippet) => snippet.id === id)).length;
                const added = merged.length - new Set(existing).size;
                const result = `Imported ${added} new favorite(s).${unavailable ? ` ${unavailable} unavailable in this version retained for later.` : ""}`;
                if (importButton.isConnected)
                    await D365Speedup.Handlers.renderFavoritesInMain(result);
            }
            catch (cause) {
                showError(cause);
            }
            finally {
                fileInput.value = "";
                setBusy(false);
            }
        });
        contentArea.querySelectorAll(".fav-card").forEach((card) => {
            const id = card.dataset.id;
            card.addEventListener("click", () => {
                const snippet = allSnippets.find((s) => s.id === id);
                if (snippet)
                    D365Speedup.Handlers.openSnippet(snippet, card);
            });
        });
        contentArea.querySelectorAll(".fav-remove").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                e.stopPropagation();
                const id = btn.parentElement.parentElement.dataset.id;
                await D365Speedup.Storage.toggleFavorite(id);
                D365Speedup.Helpers.showToast("Removed from favorites");
                await D365Speedup.Handlers.renderFavoritesInMain();
            });
        });
    },
    renderSidebar: async function () {
        const { configData } = D365Speedup.State;
        const { navContainer } = D365Speedup.DOM;
        navContainer.innerHTML = "";
        const mainSection = document.createElement("div");
        mainSection.className = "nav-section";
        const mainTab = document.createElement("div");
        mainTab.className = "nav-tab";
        mainTab.innerHTML = `
      <span class="main-menu-icon">🏠</span>
      <span class="main-menu-text">Main Menu</span>
    `;
        mainTab.addEventListener("click", async () => {
            document.querySelectorAll(".nav-tab").forEach((t) => t.classList.remove("expanded", "active"));
            mainTab.classList.add("active");
            await D365Speedup.Handlers.renderFavoritesInMain();
            D365Speedup.Handlers.toggleSidebar(false);
        });
        mainSection.appendChild(mainTab);
        navContainer.appendChild(mainSection);
        const searchContainer = document.createElement("div");
        searchContainer.className = "search-container";
        searchContainer.innerHTML = `<input id="snippetSearch" type="text" class="search-box" placeholder="Search tools..." />`;
        navContainer.appendChild(searchContainer);
        const allSnippets = configData.flatMap((cat) => cat.snippets.map((s) => ({ ...s, categoryName: cat.categoryName, categoryIcon: cat.categoryIcon })));
        const renderSearchResults = (query) => {
            const trimmed = query.trim().toLowerCase();
            const resultsSection = document.getElementById("search-results");
            if (resultsSection)
                resultsSection.remove();
            if (!trimmed) {
                configData.forEach((category) => createCategory(category));
                return;
            }
            const matched = allSnippets.filter((s) => s.title.toLowerCase().includes(trimmed) ||
                s.description.toLowerCase().includes(trimmed));
            const searchResults = document.createElement("div");
            searchResults.id = "search-results";
            searchResults.className = "nav-section";
            searchResults.innerHTML = `
        <div class="nav-tab active">
          <span class="tab-icon">🔍</span>
          <span class="tab-text">Search Results (${matched.length})</span>
        </div>
      `;
            const menu = document.createElement("div");
            menu.className = "nav-menu expanded";
            matched.forEach((snippet) => {
                const item = document.createElement("div");
                item.className = "menu-item";
                item.dataset.item = snippet.id;
                item.innerHTML = `<span class="sub-icon">${TOOL_ICONS[snippet.id] ?? snippet.categoryIcon ?? "📁"}</span>${snippet.title}`;
                item.title = snippet.description;
                item.addEventListener("click", () => D365Speedup.Handlers.openSnippet(snippet, item));
                menu.appendChild(item);
            });
            searchResults.appendChild(menu);
            navContainer.appendChild(searchResults);
        };
        searchContainer.querySelector("#snippetSearch").addEventListener("input", (e) => {
            navContainer.querySelectorAll(".nav-section:not(:first-child):not(.search-container)").forEach((el) => el.remove());
            renderSearchResults(e.target.value);
        });
        function createCategory(category) {
            const section = document.createElement("div");
            section.className = "nav-section";
            const tab = document.createElement("div");
            tab.className = "nav-tab";
            tab.innerHTML = `
        <span class="tab-icon">${category.categoryIcon || "📁"}</span>
        <span class="tab-text">${category.categoryName}</span>
        <span class="tab-arrow">▼</span>
      `;
            const menu = document.createElement("div");
            menu.className = "nav-menu";
            category.snippets.forEach((snippet) => {
                const item = document.createElement("div");
                item.className = "menu-item";
                item.dataset.item = snippet.id;
                item.innerHTML = `<span class="sub-icon">${TOOL_ICONS[snippet.id] ?? '🪄'}</span>${snippet.title}`;
                item.title = snippet.description;
                item.addEventListener("click", () => D365Speedup.Handlers.openSnippet(snippet, item));
                menu.appendChild(item);
            });
            tab.addEventListener("click", () => D365Speedup.Handlers.toggleCategory(tab, menu));
            section.appendChild(tab);
            section.appendChild(menu);
            navContainer.appendChild(section);
        }
        configData.forEach((category) => createCategory(category));
    },
    toggleCategory: function (tab, menu) {
        const isExpanded = tab.classList.contains("expanded");
        document.querySelectorAll(".nav-tab").forEach((t) => t.classList.remove("expanded", "active"));
        document.querySelectorAll(".nav-menu").forEach((m) => m.classList.remove("expanded"));
        if (!isExpanded) {
            tab.classList.add("expanded", "active");
            menu.classList.add("expanded");
        }
    },
    openSnippet: async function (snippet, menuItem) {
        D365Speedup.State.selectedSnippet = snippet;
        D365Speedup.DOM.mainTabs.classList.add("hidden");
        D365Speedup.DOM.contentTitle.classList.remove("hidden");
        document.getElementById("topbarHome")?.classList.add("hidden");
        document.querySelectorAll(".menu-item").forEach((i) => i.classList.remove("active"));
        if (menuItem)
            menuItem.classList.add("active");
        const { contentTitle, contentArea } = D365Speedup.DOM;
        const isFav = await D365Speedup.Storage.isFavorite(snippet.id);
        contentTitle.innerHTML = `
      <span class="back-btn" id="backBtn" title="Back to main menu"><svg viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8.5 2L4 6.5L8.5 11" stroke="#00b4d8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg><span class="back-label">Back</span></span>
      ${TOOL_ICONS[snippet.id] ? `<span class="tool-title-icon">${TOOL_ICONS[snippet.id]}</span>` : ''}
      <span style="vertical-align: top; padding-left: 8px;vertical-align: baseline;padding-right: 8px;">${snippet.title}</span>
      ${snippet.description ? `<i class="tool-info-icon" data-tip="${snippet.description.replace(/"/g, "&quot;")}">i</i>` : ""}
      <span style="position:relative; display:inline-block; vertical-align: baseline;">
        <span id="favToggle"
              title="${isFav ? "Remove from favorites" : "Add to favorites"}"
              style="margin-left:8px; cursor:pointer;font-weight: bolder;vertical-align: baseline; font-size:17px; color:${isFav ? "#ffcc00" : "#777"};">
          ${isFav ? "★" : "☆"}
        </span>
        <span class="fav-hint hidden" id="favHint">Add to favorites</span>
      </span>
    `;
        if (!isFav) {
            const favHint = document.getElementById("favHint");
            const favToggleEl = document.getElementById("favToggle");
            if (favHint && favToggleEl) {
                const rect = favToggleEl.getBoundingClientRect();
                favHint.style.left = `${rect.right + 8}px`;
                favHint.style.top = `${rect.top + rect.height / 2}px`;
                favHint.style.transform = "translateY(-50%)";
                favHint.classList.remove("hidden");
                setTimeout(() => favHint.classList.add("fade-out"), 2500);
                setTimeout(() => favHint.classList.add("hidden"), 3000);
            }
        }
        document.getElementById("backBtn").addEventListener("click", async () => {
            D365Speedup.DOM.contentTitle.classList.add("hidden");
            document.getElementById("topbarHome")?.classList.remove("hidden");
            D365Speedup.DOM.mainTabs.classList.remove("hidden");
            document.querySelectorAll(".main-tab").forEach((t) => t.classList.remove("active"));
            document.querySelector('.main-tab[data-tab="favorites"]')?.classList.add("active");
            D365Speedup.DOM.contentTitle.innerHTML = "";
            await D365Speedup.Handlers.renderFavoritesInMain();
        });
        const hasInputs = Array.isArray(snippet.inputs) && snippet.inputs.length > 0;
        const context = await D365Speedup.Helpers.getContextInfo();
        if (!hasInputs) {
            contentArea.innerHTML = `
        <div class="snippet-panel">
          <div class="output-wrapper">
            <div id="outputText" class="output-text"></div>
          </div>
          <div class="loading-state">
            <div class="spinner"></div>
            <p>Running...</p>
          </div>
        </div>
      `;
            const favIcon = document.getElementById("favToggle");
            if (favIcon) {
                favIcon.addEventListener("click", async (e) => {
                    e.stopPropagation();
                    const updatedFavs = await D365Speedup.Storage.toggleFavorite(snippet.id);
                    const isNowFav = updatedFavs.includes(snippet.id);
                    favIcon.textContent = isNowFav ? "★" : "☆";
                    favIcon.style.color = isNowFav ? "#ffcc00" : "#777";
                    favIcon.title = isNowFav ? "Remove from favorites" : "Add to favorites";
                    D365Speedup.Helpers.showToast(isNowFav ? "Added to favorites" : "Removed from favorites");
                    await D365Speedup.Handlers.renderSidebar();
                });
            }
            try {
                if (snippet.id === "impersonation")
                    renderImpersonation(contentArea);
                else if (snippet.id === "flags")
                    renderFlags(contentArea);
                else if (snippet.id === "consoleLog")
                    renderConsoleLog(contentArea);
                else if (snippet.id === "performance")
                    renderPerformance(contentArea);
                else if (snippet.id === "showFormLogicalNames") {
                    renderFormLogicalNames(contentArea, async (action) => {
                        const result = await D365Speedup.Core.runPageSnippet(snippet.script, { action });
                        if (typeof result !== "string")
                            throw new Error("No response from the Dynamics page.");
                        return result;
                    });
                }
                else
                    await D365Speedup.Core.runSnippet();
            }
            finally {
                const spinner = contentArea.querySelector(".loading-state");
                if (spinner) {
                    spinner.classList.add("fade-out");
                    setTimeout(() => spinner.remove(), 10);
                }
            }
            D365Speedup.Handlers.toggleSidebar(false);
            return;
        }
        // === CASE 2: Snippet with inputs ===
        let inputsHTML = "";
        snippet.inputs.forEach((input) => {
            if (input.type === "hidden")
                return;
            const requiredMark = input.required
                ? `<span class="required-mark" style="color:#ff4b4b;font-weight:bold;margin-left:4px;">*</span>`
                : "";
            const isRadio = input.type === "radio";
            const isCheckbox = input.type === "checkbox";
            const isFxb = input.type === "fetchxml-builder";
            const controlHtml = input.type === "multi-line"
                ? `<textarea id="${input.id}" placeholder="${input.placeholder || ""}" rows="${input.areaRows || 4}" class="input-textarea"></textarea>`
                : isFxb
                    ? `<div class="fxb-build-pane">
                 <div class="fxb-builder-host"></div>
               </div>
               <input type="hidden" id="${input.id}" />`
                    : input.type === "select"
                        ? `<select id="${input.id}" class="input-select" data-type="select">
                  ${(input.options || []).map((opt) => {
                            const val = (opt?.value ?? "").toString();
                            const lbl = (opt?.label ?? val).toString();
                            return `<option value="${D365Speedup.Helpers.escapeHTML(val)}">${D365Speedup.Helpers.escapeHTML(lbl)}</option>`;
                        }).join("")}
               </select>`
                        : isRadio
                            ? `<div id="${input.id}" class="radio-group">
                  ${(input.options || []).map((opt) => {
                                const val = (opt?.value ?? "").toString();
                                const lbl = (opt?.label ?? val).toString();
                                const checked = (input.defaultValue === val) ? "checked" : "";
                                return `<label class="radio-label"><input type="radio" name="${input.id}" value="${D365Speedup.Helpers.escapeHTML(val)}" ${checked}> ${D365Speedup.Helpers.escapeHTML(lbl)}</label>`;
                            }).join("")}
                </div>`
                            : isCheckbox
                                ? `<div id="${input.id}" class="radio-group">
                  ${(input.options || []).map((opt) => {
                                    const val = (opt?.value ?? "").toString();
                                    const lbl = (opt?.label ?? val).toString();
                                    const defaults = (input.defaultValue || "").toString().split(",").map((v) => v.trim());
                                    const checked = defaults.includes(val) ? "checked" : "";
                                    return `<label class="radio-label"><input type="checkbox" name="${input.id}" value="${D365Speedup.Helpers.escapeHTML(val)}" ${checked}> ${D365Speedup.Helpers.escapeHTML(lbl)}</label>`;
                                }).join("")}
                </div>`
                                : `<input type="text" id="${input.id}" placeholder="${input.placeholder || ""}" class="input-text" data-type="${input.type}"${input.stripSpaces ? ` data-strip-spaces="true"` : ""}${input.appendSuffix ? ` data-append-suffix="${input.appendSuffix}"` : ""}${input.readonly ? ` readonly` : ""} />`;
            const showWhenAttr = input.showWhen
                ? ` data-show-when-input="${input.showWhen.inputId}" data-show-when-value="${input.showWhen.value}"`
                : "";
            const initialHidden = input.showWhen ? ` style="display:none"` : "";
            inputsHTML += `
        <div ${isFxb ? "" : `class="input-group" `}data-input-id="${input.id}"${showWhenAttr}${initialHidden}>
          ${isFxb ? "" : `<label${(isRadio || isCheckbox) ? "" : ` for="${input.id}"`}>
            ${input.label}${requiredMark}${input.tooltip ? ` <span class="field-tooltip-icon"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="8"/><polyline points="11 12 12 12 12 16"/></svg><span class="field-tooltip-text">${input.tooltip}</span></span>` : ""}
          </label>`}
          <div class="input-wrapper-dv">
            ${controlHtml}
            ${(isRadio || isCheckbox || isFxb) ? "" : `<span class="clear-btn" title="Clear">✖</span>`}
          </div>
          ${(input.showAutopopulateHint && input.autopopulate && input.populateFrom && context[input.populateFrom])
                ? `<p class="autopopulate-hint">💡 ${input.populateFrom === 'userEmail' ? 'Pre-filled from current logged in user. Clear to search a different user.' :
                    input.populateFrom === 'recordId' ? 'Pre-filled from the open record.' :
                        'Pre-filled from current page. Clear to search a different table.'}</p>`
                : ""}
        </div>
      `;
        });
        contentArea.innerHTML = `
      <div class="snippet-panel">
        <div class="tab-header">
          <div class="tab-item active" data-tab="input">Input</div>
          <div class="tab-item" data-tab="output">Output</div>
        </div>

        <div class="tab-content active${snippet.inputRefresh ? ' has-refresh' : ''}" id="tab-input">
          ${snippet.inputRefresh ? `<button id="refreshContextBtn" class="btn-refresh-context" title="Re-read values from the current page">↺ Refresh</button>` : ""}
          <div class="snippet-inputs">${inputsHTML}</div>
          ${snippet.inputNote ? `<p class="snippet-note" style="margin:6px 0 0;padding-left:0;">${snippet.inputNote}</p>` : ""}
          <div class="btn-group">
            <button id="runBtn" class="btn-primary">▶ Run</button>
          </div>
        </div>

        <div class="tab-content" id="tab-output">
          <div class="output-wrapper">
            ${snippet.outputType === "code"
            ? `<pre id="outputText" class="output-code"><span class="output-hint">Fill in the inputs and press <strong class="output-hint-run">▶ Run</strong> to see results here.</span></pre>`
            : `<div id="outputText" class="output-text"><span class="output-hint">Fill in the inputs and press <strong class="output-hint-run">▶ Run</strong> to see results here.</span></div>`}
            ${snippet.copyButtonRequired
            ? `<button id="hoverCopyBtn" class="hover-copy-btn" title="Copy" style="display:none;">📑Copy</button>`
            : ``}
          </div>
          ${snippet.note ? `<p class="snippet-note"${snippet.noteShowWhen ? ` data-show-when-input="${snippet.noteShowWhen.inputId}" data-show-when-value="${snippet.noteShowWhen.value}"` : ""}><em>${snippet.note}</em></p>` : ""}
        </div>
      </div>
    `;
        // --- Wire up field tooltip icons (position:fixed to escape overflow clipping) ---
        contentArea.querySelectorAll(".field-tooltip-icon").forEach(icon => {
            const bubble = icon.querySelector(".field-tooltip-text");
            if (!bubble)
                return;
            icon.addEventListener("mouseenter", () => {
                const r = icon.getBoundingClientRect();
                bubble.style.left = Math.max(8, r.left + r.width / 2 - 115) + "px";
                bubble.style.top = (r.top - bubble.offsetHeight - 9) + "px";
                bubble.classList.add("visible");
                // Adjust vertically after display so offsetHeight is known
                requestAnimationFrame(() => {
                    bubble.style.top = (r.top - bubble.offsetHeight - 9) + "px";
                });
            });
            icon.addEventListener("mouseleave", () => bubble.classList.remove("visible"));
        });
        // --- Initialize context + autocomplete + clear buttons ---
        requestAnimationFrame(() => {
            snippet.inputs.forEach((input) => {
                const el = document.getElementById(input.id);
                if (!el)
                    return;
                const wrapper = el.closest(".input-wrapper-dv") || el.closest(".input-wrapper");
                const clearBtn = wrapper?.querySelector(".clear-btn");
                // Wire up fetchxml-builder - mount immediately (no mode-toggle tabs)
                if (input.type === "fetchxml-builder") {
                    const group = el.closest("[data-input-id]");
                    if (!group)
                        return;
                    const builderHost = group.querySelector(".fxb-builder-host");
                    const hiddenInput = el;
                    if (builderHost) {
                        (async () => {
                            const builderUrl = chrome.runtime.getURL("dist/fetchXmlBuilder.js") + "?v=" + Date.now();
                            const { render } = await import(/* @vite-ignore */ builderUrl);
                            render(builderHost, {
                                fetchAllEntities: () => D365Speedup.Core.getFetchXmlEntities(),
                                fetchEntityMeta: (ln) => D365Speedup.Core.getFetchXmlEntityMeta(ln),
                                fetchAttrOptions: (en, an) => D365Speedup.Core.getFetchXmlAttrOptions(en, an),
                                fetchLookupRecords: (ent, q, sf) => D365Speedup.Core.getFetchXmlLookupRecords(ent, q, sf),
                                onXmlChange: (xml) => { hiddenInput.value = xml; },
                            });
                        })();
                    }
                    return;
                }
                // Attach autocomplete if defined
                if (input.type === "autocomplete" && input.dataSource) {
                    D365Speedup.Helpers.attachAutoCompleteInput(el, input.dataSource);
                }
                // Auto-populate context values
                if (input.autopopulate && input.populateFrom && context[input.populateFrom]) {
                    const raw = input.stripSpaces
                        ? context[input.populateFrom].replace(/\s+/g, "")
                        : context[input.populateFrom];
                    el.value = input.appendSuffix && !raw.endsWith(input.appendSuffix)
                        ? raw + input.appendSuffix
                        : raw;
                }
                // Clear button visibility & behavior (supports select)
                const refreshClear = () => {
                    if (!clearBtn)
                        return;
                    if (input.type === "select") {
                        clearBtn.style.display = (el.selectedIndex > 0) ? "block" : "none";
                    }
                    else {
                        clearBtn.style.display = el.value ? "block" : "none";
                    }
                };
                if (clearBtn) {
                    // for text/textarea
                    el.addEventListener("input", refreshClear);
                    // for select
                    el.addEventListener("change", refreshClear);
                    clearBtn.addEventListener("click", () => {
                        if (input.type === "select") {
                            el.selectedIndex = 0;
                        }
                        else {
                            el.value = "";
                        }
                        refreshClear();
                        el.focus?.();
                    });
                    // initial
                    refreshClear();
                }
                // Wire up showWhen: radio inputs drive visibility of dependent inputs
                if (input.type === "radio") {
                    const updateDependents = () => {
                        const checked = el.querySelector("input[type=\"radio\"]:checked");
                        const val = checked?.value || "";
                        // toggle input groups
                        snippet.inputs.forEach((dep) => {
                            if (dep.showWhen?.inputId === input.id) {
                                const depGroup = contentArea.querySelector(`[data-input-id="${dep.id}"]`);
                                if (depGroup)
                                    depGroup.style.display = (dep.showWhen.value === val) ? "" : "none";
                            }
                        });
                        // toggle any other elements (e.g. notes) with data-show-when-input
                        contentArea.querySelectorAll(`[data-show-when-input="${input.id}"]`).forEach(elem => {
                            const required = elem.dataset.showWhenValue;
                            elem.style.display = (required === val) ? "" : "none";
                        });
                    };
                    el.querySelectorAll("input[type=\"radio\"]").forEach(r => r.addEventListener("change", updateDependents));
                    updateDependents();
                }
            });
        });
        // Tab switching
        const tabItems = contentArea.querySelectorAll(".tab-item");
        const tabContents = contentArea.querySelectorAll(".tab-content");
        tabItems.forEach((tab) => {
            tab.addEventListener("click", () => {
                tabItems.forEach((t) => t.classList.remove("active"));
                tabContents.forEach((c) => c.classList.remove("active"));
                tab.classList.add("active");
                const target = contentArea.querySelector(`#tab-${tab.dataset.tab}`);
                if (target)
                    target.classList.add("active");
            });
        });
        // Run button
        const runBtn = document.getElementById("runBtn");
        if (runBtn) {
            runBtn.addEventListener("click", async () => {
                const missing = snippet.inputs.filter((input) => {
                    if (input.required) {
                        const el = document.getElementById(input.id);
                        if (!el)
                            return true;
                        // skip validation for inputs hidden by showWhen
                        const group = el.closest("[data-input-id]");
                        if (group && group.style.display === "none")
                            return false;
                        if (input.type === "select")
                            return el.selectedIndex < 0 || !el.value;
                        return !String(el.value || "").trim();
                    }
                    return false;
                });
                if (missing.length > 0) {
                    const names = missing.map((m) => m.label).join(", ");
                    D365Speedup.Helpers.showToast(`Required: ${names}`);
                    missing.forEach((m) => {
                        const el = document.getElementById(m.id);
                        if (el) {
                            el.classList.add("input-error");
                            setTimeout(() => el.classList.remove("input-error"), 1500);
                        }
                    });
                    return;
                }
                const outputTab = document.querySelector('.tab-item[data-tab="output"]');
                if (outputTab)
                    outputTab.click();
                const output = document.getElementById("outputText");
                if (output) {
                    output.innerHTML = `
            <div class="loading-state">
              <div class="spinner"></div>
              <p>Running...</p>
            </div>
          `;
                }
                const hoverCopyBtn = document.getElementById("hoverCopyBtn");
                if (hoverCopyBtn) {
                    hoverCopyBtn.style.display = "none";
                    hoverCopyBtn.onclick = () => {
                        const text = document.getElementById("outputText")?.innerText || "";
                        D365Speedup.Helpers.copyToClipboard(text);
                    };
                }
                try {
                    await D365Speedup.Core.runSnippet();
                }
                finally {
                    const spinner = output?.querySelector(".loading-state");
                    if (spinner) {
                        spinner.classList.add("fade-out");
                        setTimeout(() => spinner.remove(), 400);
                    }
                }
            });
        }
        // Refresh context button
        const refreshContextBtn = document.getElementById("refreshContextBtn");
        if (refreshContextBtn) {
            refreshContextBtn.addEventListener("click", async () => {
                const freshContext = await D365Speedup.Helpers.getContextInfo();
                snippet.inputs.forEach((input) => {
                    if (!input.autopopulate || !input.populateFrom)
                        return;
                    const el = document.getElementById(input.id);
                    if (!el)
                        return;
                    el.value = "";
                    if (!freshContext[input.populateFrom])
                        return;
                    const raw = input.stripSpaces
                        ? freshContext[input.populateFrom].replace(/\s+/g, "")
                        : freshContext[input.populateFrom];
                    el.value = input.appendSuffix && !raw.endsWith(input.appendSuffix)
                        ? raw + input.appendSuffix
                        : raw;
                });
                D365Speedup.Helpers.showToast("Context refreshed");
            });
        }
        // Favorite toggle
        const favIcon = document.getElementById("favToggle");
        if (favIcon) {
            favIcon.addEventListener("click", async (e) => {
                e.stopPropagation();
                const updatedFavs = await D365Speedup.Storage.toggleFavorite(snippet.id);
                const isNowFav = updatedFavs.includes(snippet.id);
                favIcon.textContent = isNowFav ? "★" : "☆";
                favIcon.style.color = isNowFav ? "#ffcc00" : "#777";
                favIcon.title = isNowFav ? "Remove from favorites" : "Add to favorites";
                D365Speedup.Helpers.showToast(isNowFav ? "Added to favorites" : "Removed from favorites");
                await D365Speedup.Handlers.renderSidebar();
            });
        }
        D365Speedup.Handlers.toggleSidebar(false);
    },
    renderQuickAccess: async function () {
        const { contentArea, contentTitle } = D365Speedup.DOM;
        contentTitle.innerHTML = "";
        const context = await D365Speedup.Helpers.getContextInfo();
        const baseUrl = (context.clientUrl || "").replace(/\/$/, "");
        const environmentId = context.environmentId || "";
        const oldSolutionsUrl = `${baseUrl}/tools/solution/home_solution.aspx?etc=7100&utm_source=MakerPortal`;
        const newSolutionsUrl = environmentId
            ? `https://make.powerapps.com/environments/${environmentId}/solutions`
            : `https://make.powerapps.com`;
        const adminPowerAppsUrl = environmentId
            ? `https://admin.powerplatform.microsoft.com/manage/environments/environment/${environmentId}/hub`
            : `https://admin.powerplatform.microsoft.com`;
        const links = baseUrl ? [
            { title: "Advanced Find (Classic)", url: `${baseUrl}/main.aspx?pagetype=advancedfind`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#6366f1" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><circle cx="6.5" cy="6.5" r="4"/><line x1="9.5" y1="9.5" x2="14.5" y2="14.5"/></svg>` },
            { title: "Solutions (Classic)", url: oldSolutionsUrl, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="1.5" width="13" height="13" rx="2"/><path d="M6 6h4M6 10h2"/></svg>` },
            { title: "Solutions (Modern)", url: newSolutionsUrl, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#0891b2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1"/><rect x="9" y="1.5" width="5.5" height="5.5" rx="1"/><rect x="1.5" y="9" width="5.5" height="5.5" rx="1"/><rect x="9" y="9" width="5.5" height="5.5" rx="1"/></svg>` },
            { title: "Plugin Trace Logs", url: `${baseUrl}/main.aspx?etn=plugintracelog&pagetype=entitylist`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#f97316" stroke-width="1.5" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="1" width="10" height="13" rx="1.5"/><line x1="5.5" y1="5" x2="10.5" y2="5"/><line x1="5.5" y1="8" x2="10.5" y2="8"/><line x1="5.5" y1="11" x2="8.5" y2="11"/></svg>` },
            { title: "Data Import", url: `${baseUrl}/main.aspx?etc=4412&pagetype=entitylist&forceClassic=1`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#22c55e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><polyline points="8,1 8,10"/><polyline points="4.5,6.5 8,10 11.5,6.5"/><path d="M2 12v1.5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V12"/></svg>` },
            { title: "Duplicate Detection Rules", url: `${baseUrl}/main.aspx?etn=duplicaterule&pagetype=entitylist`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="4" width="9" height="10" rx="1"/><path d="M5 4V3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-1"/></svg>` },
            { title: "Bulk Delete Jobs", url: `${baseUrl}/main.aspx?etn=bulkdeleteoperation&pagetype=entitylist`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#ef4444" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><polyline points="2,4 14,4"/><path d="M5 4V2.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5V4"/><rect x="3" y="4" width="10" height="10" rx="1"/><line x1="6.5" y1="7" x2="6.5" y2="11"/><line x1="9.5" y1="7" x2="9.5" y2="11"/></svg>` },
            { title: "Power Apps Admin", url: adminPowerAppsUrl, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#8b5cf6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M8 1.5L2 4v4c0 3.5 2.5 5.8 6 7 3.5-1.2 6-3.5 6-7V4z"/></svg>` },
            { title: "Known Issues", url: "https://admin.powerplatform.microsoft.com/support/knownIssues", icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#f97316" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M8 1.5L1 13.5h14z"/><line x1="8" y1="6.5" x2="8" y2="9.5"/><circle cx="8" cy="11.5" r="0.5" fill="#f97316"/></svg>` },
            { title: "D365 Diagnostics", url: `${baseUrl}/tools/diagnostics/diag.aspx`, icon: `<svg viewBox="0 0 16 16" fill="none" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><polyline points="1,8 4,4 6,10 9,3 11,8 14,6"/></svg>` },
        ] : [];
        contentArea.innerHTML = `
      <div class="quick-grid">
        <button type="button" class="quick-card" id="openDeprecations">
          <span class="quick-icon">🔗</span>
          <span class="quick-title">Deprecations</span>
        </button>
        ${links.map((l) => `
          <div class="quick-card" data-url="${l.url}">
            <div class="quick-icon">${l.icon}</div>
            <div class="quick-title">${l.title}</div>
          </div>
        `).join("")}
      </div>
      ${baseUrl ? "" : '<p class="quick-context-note">Open a Dynamics 365 page to use the other Quick Links.</p>'}
    `;
        contentArea.querySelector("#openDeprecations")?.addEventListener("click", () => {
            renderDeprecations(contentArea, () => { void D365Speedup.Handlers.renderQuickAccess(); });
        });
        contentArea.querySelectorAll(".quick-card[data-url]").forEach((card) => {
            card.addEventListener("click", () => {
                const url = card.dataset.url;
                if (url)
                    chrome.tabs.create({ url });
            });
        });
    },
    setupThemeToggle: async function () {
        const btn = D365Speedup.DOM.themeToggleBtn;
        if (!btn)
            return;
        const SUN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>`;
        const MOON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>`;
        const applyTheme = (isLight) => {
            document.body.classList.toggle("light-mode", isLight);
            btn.innerHTML = isLight ? MOON_SVG : SUN_SVG;
            btn.title = isLight ? "Switch to Dark Mode" : "Switch to Light Mode";
        };
        const stored = await chrome.storage.local.get("lightMode");
        const lightMode = "lightMode" in stored ? stored.lightMode : true; // default to light on first install
        applyTheme(!!lightMode);
        btn.addEventListener("click", async () => {
            const nowLight = !document.body.classList.contains("light-mode");
            await chrome.storage.local.set({ lightMode: nowLight });
            applyTheme(nowLight);
        });
    },
    setupPanelToggle: async function () {
        const btn = D365Speedup.DOM.panelToggleBtn;
        if (!btn)
            return;
        const inSidebar = D365Speedup.Helpers.isSidebarContext();
        btn.title = inSidebar ? "Switch to Popup" : "Switch to Side Panel";
        btn.classList.toggle("active-sidebar-mode", inSidebar);
        btn.addEventListener("click", async () => {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (D365Speedup.Helpers.isSidebarContext()) {
                // sidebar → popup: user explicitly chose popup
                await chrome.storage.local.set({ preferSidebar: false });
                if (tab?.id) {
                    await chrome.action.setPopup({ tabId: tab.id, popup: "speedup.html" });
                    await chrome.sidePanel.setOptions({ tabId: tab.id, enabled: false });
                }
                try {
                    await chrome.action.openPopup({ windowId: tab?.windowId });
                }
                catch (_e) { }
                window.close();
            }
            else {
                // popup → sidebar: back to default, remove explicit override
                await chrome.storage.local.remove("preferSidebar");
                if (tab?.id && tab?.windowId) {
                    await chrome.sidePanel.setOptions({ tabId: tab.id, path: "speedup.html?mode=sidebar", enabled: true });
                    await chrome.action.setPopup({ tabId: tab.id, popup: "" });
                    await chrome.sidePanel.open({ windowId: tab.windowId });
                }
                window.close();
            }
        });
    },
};
// ============================================================================
// STORAGE HANDLER
// ============================================================================
D365Speedup.Storage = {
    FAVORITE_KEY: "favorites",
    getFavorites: async function () {
        const result = await chrome.storage.local.get([D365Speedup.Storage.FAVORITE_KEY]);
        const favorites = result[D365Speedup.Storage.FAVORITE_KEY];
        if (favorites === undefined)
            return [];
        if (!Array.isArray(favorites) || !favorites.every((id) => typeof id === "string")) {
            throw new Error("Stored favorites are invalid.");
        }
        return favorites;
    },
    saveFavorites: async function (favorites) {
        await chrome.storage.local.set({ [D365Speedup.Storage.FAVORITE_KEY]: favorites });
    },
    toggleFavorite: async function (id) {
        const favorites = await D365Speedup.Storage.getFavorites();
        const idx = favorites.indexOf(id);
        if (idx >= 0)
            favorites.splice(idx, 1);
        else
            favorites.push(id);
        await D365Speedup.Storage.saveFavorites(favorites);
        return favorites;
    },
    isFavorite: async function (id) {
        const favorites = await D365Speedup.Storage.getFavorites();
        return favorites.includes(id);
    },
};
// ============================================================================
// CORE LOGIC
// ============================================================================
D365Speedup.Core = {
    runPageSnippet: async function (script, values) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id === undefined)
            throw new Error("Cannot find the active tab. Open a Dynamics 365 record form.");
        const [response] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            world: D365Speedup.Constants.PAGE_WORLD,
            func: async (url, input) => {
                const module = await import(url);
                return await module.run(input);
            },
            args: [chrome.runtime.getURL(script), values],
        });
        if (!response)
            throw new Error("No response from the Dynamics page.");
        return response.result;
    },
    runSnippet: async function () {
        const snippet = D365Speedup.State.selectedSnippet;
        if (!snippet)
            return;
        const values = {};
        (snippet.inputs || []).forEach((i) => {
            if (i.type === "hidden") {
                values[i.id] = i.defaultValue || "";
                return;
            }
            const el = document.getElementById(i.id);
            if (!el)
                values[i.id] = "";
            else if (i.type === "select")
                values[i.id] = el.value || "";
            else if (i.type === "radio") {
                const checked = el.querySelector("input[type=\"radio\"]:checked");
                values[i.id] = checked?.value || i.defaultValue || "";
            }
            else if (i.type === "checkbox") {
                const checked = Array.from(el.querySelectorAll("input[type=\"checkbox\"]:checked"));
                values[i.id] = checked.map(c => c.value).join(",");
            }
            else
                values[i.id] = el.value || "";
        });
        try {
            if (snippet.runMode === "extension") {
                const moduleUrl = chrome.runtime.getURL(snippet.script);
                const module = await import(moduleUrl);
                const result = await module.run(values);
                D365Speedup.Core.renderOutput(result, snippet.outputType, snippet.outputSubType);
            }
            else if (snippet.runMode === "page") {
                const result = await D365Speedup.Core.runPageSnippet(snippet.script, values);
                D365Speedup.Core.renderOutput(result, snippet.outputType, snippet.outputSubType);
            }
        }
        catch (err) {
            D365Speedup.Core.renderOutput(`Error: ${err.message}`, "text", "");
        }
    },
    renderOutput: function (result, type, subType) {
        const output = document.getElementById("outputText");
        if (!output)
            return;
        const snippet = D365Speedup.State.selectedSnippet || {};
        const showCopyBtn = snippet.copyButtonRequired !== false;
        if (type === "code" || type === "text") {
            const lang = subType || "plaintext";
            output.innerHTML = `<pre><code class="language-${lang}">${D365Speedup.Helpers.escapeHTML(result || "")}</code></pre>`;
            if (window.Prism)
                window.Prism.highlightAllUnder(output);
        }
        else if (type === "table" || type === "dynamic") {
            if (result && typeof result === "object" && result.__type === "interactiveTables") {
                if (result.__flowDataMap) {
                    window.__flowDataMap = result.__flowDataMap;
                }
                const wrapId = "multiGrid_" + Math.random().toString(36).slice(2, 9);
                output.innerHTML = `<div id="${wrapId}"></div>`;
                requestAnimationFrame(() => {
                    const wrap = document.getElementById(wrapId);
                    if (!wrap)
                        return;
                    (result.tables || []).forEach((t) => {
                        const gridId = "grid_" + Math.random().toString(36).slice(2, 9);
                        const holder = document.createElement("div");
                        holder.id = gridId;
                        // small gap between tables
                        holder.style.marginBottom = "10px";
                        wrap.appendChild(holder);
                        D365Speedup.Helpers.bindInteractiveGrid(holder, t.rows || [], t.datasetName || "Result", t.gridOptions || {});
                        if (t.note) {
                            const noteEl = document.createElement("div");
                            noteEl.className = "grid-note";
                            noteEl.innerHTML = t.note;
                            holder.appendChild(noteEl);
                        }
                    });
                    // Delegated click for flow visualizer icons
                    wrap.addEventListener("click", (e) => {
                        const icon = e.target.closest(".flow-viz-icon");
                        if (!icon)
                            return;
                        const fid = icon.dataset.fid;
                        const json = window.__flowDataMap?.[fid];
                        if (!json)
                            return;
                        window.__openFlowViz(json);
                    });
                });
                return;
            }
            if (result && typeof result === "object" && result.__type === "collapsibleTables") {
                output.innerHTML = D365Speedup.Helpers.renderCollapsibleTables(result.sections || [], result.options || {});
                return;
            }
            output.innerHTML = result;
        }
        const tables = output.querySelectorAll(".advanced-table");
        tables.forEach((tbl) => {
            const ths = tbl.querySelectorAll("th.sortable");
            let sortCol = null;
            let sortDir = "asc";
            ths.forEach((th, i) => {
                th.addEventListener("click", () => {
                    if (sortCol === i)
                        sortDir = sortDir === "asc" ? "desc" : "asc";
                    else {
                        sortCol = i;
                        sortDir = "asc";
                    }
                    ths.forEach((t) => t.classList.remove("sort-asc", "sort-desc"));
                    th.classList.add(sortDir === "asc" ? "sort-asc" : "sort-desc");
                    const rowsArr = Array.from(tbl.querySelectorAll("tbody tr"));
                    rowsArr.sort((a, b) => {
                        const av = a.children[i].innerText.toLowerCase();
                        const bv = b.children[i].innerText.toLowerCase();
                        if (av < bv)
                            return sortDir === "asc" ? -1 : 1;
                        if (av > bv)
                            return sortDir === "asc" ? 1 : -1;
                        return 0;
                    });
                    const tb = tbl.querySelector("tbody");
                    tb.innerHTML = "";
                    rowsArr.forEach((r) => tb.appendChild(r));
                });
            });
        });
        const hoverCopyBtn = document.getElementById("hoverCopyBtn");
        if (showCopyBtn) {
            if (hoverCopyBtn)
                hoverCopyBtn.style.display = "block";
            output.querySelectorAll(".copy-btn").forEach((btn) => {
                btn.textContent = "Copy";
                btn.addEventListener("click", async (e) => {
                    const el = e.currentTarget;
                    const text = el.getAttribute("data-copy") || "";
                    try {
                        await navigator.clipboard.writeText(text);
                        el.textContent = "Copied!";
                        el.classList.add("copied");
                        setTimeout(() => {
                            el.textContent = "Copy";
                            el.classList.remove("copied");
                        }, 1500);
                    }
                    catch (err) {
                        el.textContent = "Error";
                        console.error("Clipboard failed:", err);
                    }
                });
            });
        }
        else {
            if (hoverCopyBtn)
                hoverCopyBtn.style.display = "none";
        }
    },
    getFetchXmlEntities: async function () {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id)
                return [];
            const moduleUrl = chrome.runtime.getURL("dist/fetchxmlTester.js") + "?v=" + Date.now();
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (url) => {
                    const m = await import(url);
                    return await m.fetchEntities();
                },
                args: [moduleUrl],
            });
            return result || [];
        }
        catch {
            return [];
        }
    },
    getFetchXmlEntityMeta: async function (logicalName) {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id)
                return { attrs: [], rels: [], views: [], primaryName: '', primaryId: '' };
            const moduleUrl = chrome.runtime.getURL("dist/fetchxmlTester.js") + "?v=" + Date.now();
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (url, ln) => {
                    const m = await import(url);
                    return await m.fetchEntityMeta({ logicalName: ln });
                },
                args: [moduleUrl, logicalName],
            });
            return result || { attrs: [], rels: [], views: [], primaryName: '', primaryId: '' };
        }
        catch {
            return { attrs: [], rels: [], views: [], primaryName: '', primaryId: '' };
        }
    },
    getFetchXmlAttrOptions: async function (entityName, attrName) {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id)
                return [];
            const moduleUrl = chrome.runtime.getURL("dist/fetchxmlTester.js") + "?v=" + Date.now();
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (url, en, an) => {
                    const m = await import(url);
                    return await m.fetchAttrOptions({ entityName: en, attrName: an });
                },
                args: [moduleUrl, entityName, attrName],
            });
            return result || [];
        }
        catch {
            return [];
        }
    },
    getFetchXmlLookupRecords: async function (targetEntity, searchTerm, searchField) {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab?.id)
                return [];
            const moduleUrl = chrome.runtime.getURL("dist/fetchxmlTester.js") + "?v=" + Date.now();
            const [{ result }] = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                world: D365Speedup.Constants.PAGE_WORLD,
                func: async (url, ent, q, sf) => {
                    const m = await import(url);
                    return await m.fetchLookupRecords({ entityName: ent, searchTerm: q, searchField: sf ?? undefined });
                },
                args: [moduleUrl, targetEntity, searchTerm, searchField ?? null],
            });
            return result || [];
        }
        catch {
            return [];
        }
    },
};
// ============================================================================
// ONLOAD INITIALIZATION...
// ============================================================================
D365Speedup.Handlers.Onload = async function () {
    const inSidebar = D365Speedup.Helpers.isSidebarContext();
    // ── D365 tab guard ───────────────────────────────────────────────────────
    // Check before mounting any UI. If the active tab is not a Dynamics 365
    // page, show a simple message and stop.
    try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const tabUrl = activeTab?.url || activeTab?.pendingUrl || "";
        const isD365 = /\.dynamics\.com(\/|$)/i.test(tabUrl);
        if (!isD365) {
            // Apply saved theme so the screen respects the user's preference
            const stored = await chrome.storage.local.get("theme");
            if (stored.theme === "light")
                document.body.classList.add("light-mode");
            document.body.innerHTML = `
        <div class="not-d365-screen">
          <img src="assets/icon48.png" alt="D365 SpeedUp" class="not-d365-logo" />
          <div class="not-d365-title">Not a Dynamics 365 page</div>
          <div class="not-d365-sub">Navigate to a Dynamics 365 app and open this panel again.</div>
          ${!inSidebar ? `<button class="not-d365-close">Close</button>` : ""}
        </div>`;
            document.querySelector(".not-d365-close")?.addEventListener("click", () => window.close());
            return;
        }
    }
    catch {
        // If tab query fails (e.g. extension page), continue normally
    }
    // ────────────────────────────────────────────────────────────────────────
    if (!inSidebar) {
        document.body.classList.add("popup-mode");
    }
    else {
        // Sidebar: set content-body height directly so CSS specificity fights don't matter
        const applySidebarHeight = () => {
            const topbar = document.querySelector(".topbar");
            const tabs = document.querySelector(".main-tabs");
            const cb = document.getElementById("contentBody");
            const ca = document.getElementById("contentArea");
            if (cb && topbar) {
                const used = topbar.offsetHeight + (tabs ? tabs.offsetHeight : 0);
                cb.style.height = `${window.innerHeight - used - 6}px`;
                if (ca)
                    ca.style.height = "100%";
            }
        };
        requestAnimationFrame(applySidebarHeight);
        window.addEventListener("resize", applySidebarHeight);
    }
    // Open all links in a new tab
    D365Speedup.DOM.contentArea.addEventListener("click", (e) => {
        const a = e.target.closest("a");
        if (a && a.href) {
            e.preventDefault();
            chrome.tabs.create({ url: a.href });
        }
    });
    await D365Speedup.Handlers.loadConfig();
    await D365Speedup.Handlers.renderSidebar();
    D365Speedup.Handlers.setupSidebarToggle();
    await D365Speedup.Handlers.renderFavoritesInMain();
    D365Speedup.Handlers.setupMainTabs();
    await D365Speedup.Handlers.setupThemeToggle();
    await D365Speedup.Handlers.setupPanelToggle();
    if (!inSidebar) {
        const btn = D365Speedup.DOM.panelToggleBtn;
        if (btn) {
            btn.classList.add("flash");
            btn.addEventListener("animationend", () => btn.classList.remove("flash"), { once: true });
        }
    }
    // Flow Visualizer modal setup
    const flowModal = document.getElementById("flowVizModal");
    const flowContainer = document.getElementById("flowVizContainer");
    const flowOverlay = document.getElementById("flowVizOverlay");
    const flowClose = document.getElementById("flowVizClose");
    const closeFlowViz = () => flowModal?.classList.add("hidden");
    window.__openFlowViz = (json) => {
        if (!flowModal || !flowContainer)
            return;
        renderFlowViz(flowContainer, json);
        flowModal.classList.remove("hidden");
    };
    flowOverlay?.addEventListener("click", closeFlowViz);
    flowClose?.addEventListener("click", closeFlowViz);
    // Show burger hint once in popup mode only, if no favorites and not previously dismissed
    const favorites = await D365Speedup.Storage.getFavorites();
    if (!favorites.length && !D365Speedup.Helpers.isSidebarContext()) {
        chrome.storage.local.get("burgerHintDismissed", (result) => {
            if (result.burgerHintDismissed)
                return;
            const hint = document.getElementById("burgerHint");
            if (hint) {
                hint.classList.remove("hidden");
                setTimeout(() => hint.classList.add("fade-out"), 2500);
                setTimeout(() => {
                    hint.classList.add("hidden");
                    chrome.storage.local.set({ burgerHintDismissed: true });
                }, 3000);
            }
        });
    }
    // In popup mode (non-default), show hint pointing back to side panel
    if (!D365Speedup.Helpers.isSidebarContext()) {
        const panelHint = document.getElementById("panelHint");
        const panelBtn = document.getElementById("panelToggleBtn");
        if (panelHint && panelBtn) {
            const dismiss = () => {
                panelHint.classList.add("fade-out");
                setTimeout(() => panelHint.classList.add("hidden"), 500);
            };
            panelHint.addEventListener("click", () => { dismiss(); panelBtn.click(); });
            panelBtn.addEventListener("click", dismiss, { once: true });
            requestAnimationFrame(() => {
                const r = panelBtn.getBoundingClientRect();
                panelHint.style.left = `${r.left - 4}px`;
                panelHint.style.top = `${r.bottom + 10}px`;
                panelHint.classList.remove("hidden");
                setTimeout(dismiss, 7000);
            });
        }
    }
};
D365Speedup.Handlers.Onload();
