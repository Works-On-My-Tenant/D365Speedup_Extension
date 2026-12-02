export async function run({ solutionName } = {}) {
    try {
        if (!solutionName)
            throw new Error("Solution name is required.");
        const win = window;
        const XrmContext = win.Xrm || win.parent?.Xrm || win.top?.Xrm;
        if (!XrmContext)
            throw new Error("Xrm context not found. Please open a Dynamics 365 CE page.");
        const client = XrmContext.Utility.getGlobalContext().getClientUrl();
        const API = `${client}/api/data/v9.2`;
        async function get(path) {
            const res = await fetch(`${API}/${path.replace(/^\//, "")}`, {
                headers: {
                    Accept: "application/json",
                    "OData-MaxVersion": "4.0",
                    "OData-Version": "4.0",
                },
                credentials: "same-origin",
            });
            const txt = await res.text().catch(() => "");
            let data = {};
            try {
                data = txt ? JSON.parse(txt) : {};
            }
            catch { }
            if (!res.ok)
                throw new Error(data?.error?.message || `${res.status} ${res.statusText}`);
            return data;
        }
        const stripBraces = (g) => String(g || "").replace(/[{}]/g, "");
        const label = (obj) => obj?.UserLocalizedLabel?.Label || "";
        const boolVal = (obj) => {
            if (obj === null || obj === undefined)
                return "";
            if (typeof obj === "boolean")
                return obj ? "Yes" : "No";
            if (typeof obj === "object" && "Value" in obj)
                return obj.Value ? "Yes" : "No";
            return String(obj);
        };
        // ── 1) Resolve solution (try unique name first, fall back to display name) ──
        const enc = (s) => s.replace(/'/g, "''");
        let solRes = await get(`solutions?$select=solutionid,friendlyname&$filter=uniquename eq '${enc(solutionName)}'&$top=1`);
        if (!solRes.value?.[0]) {
            solRes = await get(`solutions?$select=solutionid,friendlyname&$filter=friendlyname eq '${enc(solutionName)}'&$top=1`);
        }
        const sol = solRes.value?.[0];
        if (!sol)
            throw new Error(`Solution not found: ${solutionName}`);
        const solutionId = stripBraces(sol.solutionid);
        const solutionFriendlyName = sol.friendlyname || solutionName;
        // ── 2) Get entity MetadataIds in solution (componenttype=1) ───────────────
        const compRes = await get(`solutioncomponents?$select=objectid&$filter=_solutionid_value eq ${solutionId} and componenttype eq 1`);
        const metadataIds = new Set((compRes.value || []).map((c) => stripBraces(c.objectid).toLowerCase()).filter(Boolean));
        if (!metadataIds.size)
            throw new Error("No entity components found in this solution.");
        // ── 3) Fetch EntityDefinitions with all required columns ──────────────────
        const select = [
            "LogicalName", "SchemaName", "EntitySetName",
            "DisplayName", "DisplayCollectionName", "Description",
            "OwnershipType",
            "PrimaryIdAttribute", "PrimaryNameAttribute",
            "ChangeTrackingEnabled", "IsManaged",
            "IsAuditEnabled", "IsCustomEntity",
            "IsActivity", "IsActivityParty",
            "IsIntersect",
            "IsValidForAdvancedFind", "IsAvailableOffline",
            "MetadataId",
        ].join(",");
        const entRes = await get(`EntityDefinitions?$select=${select}`);
        const entities = (entRes.value || []).filter((e) => metadataIds.has(stripBraces(e.MetadataId).toLowerCase()));
        if (!entities.length)
            throw new Error("Could not match entity metadata for solution components.");
        // ── 4) Sort alphabetically by display name ────────────────────────────────
        entities.sort((a, b) => {
            const aName = label(a.DisplayName) || a.LogicalName;
            const bName = label(b.DisplayName) || b.LogicalName;
            return aName.localeCompare(bName);
        });
        // ── 5) Build rows ─────────────────────────────────────────────────────────
        const rows = entities.map((e) => ({
            "Logical Name": e.LogicalName || "",
            "Display Name": label(e.DisplayName),
            "Display Collection Name": label(e.DisplayCollectionName),
            "Description": label(e.Description),
            "Schema Name": e.SchemaName || "",
            "Entity Set Name": e.EntitySetName || "",
            "Ownership Type": e.OwnershipType || "",
            "Primary Id Attribute": e.PrimaryIdAttribute || "",
            "Primary Name Attribute": e.PrimaryNameAttribute || "",
            "Change Tracking": boolVal(e.ChangeTrackingEnabled),
            "Audit Enabled": boolVal(e.IsAuditEnabled),
            "Custom Entity": boolVal(e.IsCustomEntity),
            "Managed": boolVal(e.IsManaged),
            "Activity": boolVal(e.IsActivity),
            "Activity Party": boolVal(e.IsActivityParty),
            "Intersect": boolVal(e.IsIntersect),
            "Adv Find": boolVal(e.IsValidForAdvancedFind),
            "Available Offline": boolVal(e.IsAvailableOffline),
        }));
        return {
            __type: "interactiveTables",
            tables: [
                {
                    datasetName: `📋 Solution Tables - "${solutionFriendlyName}" (${rows.length} tables)`,
                    gridOptions: {
                        allowHtml: false,
                        showFooter: false,
                        showRenderTime: true,
                        enableSearch: true,
                        enableFilters: true,
                        enableSorting: true,
                        enableResizing: true,
                        collapsed: false,
                        columnOrder: [
                            "Logical Name", "Display Name", "Display Collection Name", "Description",
                            "Schema Name", "Entity Set Name", "Ownership Type",
                            "Primary Id Attribute", "Primary Name Attribute",
                            "Change Tracking", "Audit Enabled", "Custom Entity", "Managed",
                            "Activity", "Activity Party", "Intersect",
                            "Adv Find", "Available Offline",
                        ],
                    },
                    rows,
                },
            ],
        };
    }
    catch (err) {
        return `<div class="error-box">❌ Error: ${err?.message || err}</div>`;
    }
}
