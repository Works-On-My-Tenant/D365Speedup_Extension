# D365 SpeedUp

> Accelerate Dynamics 365 customization and development with smart tools and generators.

![Version](https://img.shields.io/badge/version-1.2.4-blue)
![Manifest](https://img.shields.io/badge/manifest-v3-green)
![Chrome](https://img.shields.io/badge/Chrome-supported-yellow?logo=google-chrome)
![Edge](https://img.shields.io/badge/Edge-supported-blue?logo=microsoft-edge)

A browser extension for **Dynamics 365 / Dataverse** developers and administrators. Run queries, inspect metadata, generate code, check security, and troubleshoot - all from a compact popup or side panel, directly in the context of your active D365 session.

### Install

[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?logo=google-chrome&logoColor=white)](https://chromewebstore.google.com/detail/d365-speedup/nkkdjpodpjiapfjadekpdoamfjoobkfk?authuser=0&hl=en-GB)
[![Microsoft Edge Add-ons](https://img.shields.io/badge/Edge_Add--ons-Install-0078D4?logo=microsoft-edge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/d365-speedup/beldanjimbjnmpkegipagbamghpgjgik)

![D365 SpeedUp](docs/screenshots/main-page.png)

---

## Highlights

- **Popup and side panel** - open as a floating popup or pin as a persistent side panel so tools stay visible while you navigate D365
- **Dark mode** - toggle between light and dark theme from the top bar
- **Quick Links** - star any tool to add it to your Favourites for instant access
- **Auto-fill from context** - table name, record ID, and user email are pre-filled from the active D365 page wherever possible
- **Runs in your session** - Dataverse tools execute in the active session of the logged in user, no separate credentials needed
- **Interactive results** - all grids support search, sort, filter, resize, and direct record links

---

## Tools

### 🗄️ Data & Quality

| Tool | Description | Docs |
|------|-------------|------|
| **FetchXML Builder / Tester** | Build, edit, and run FetchXML queries visually or via raw XML. Load from views, join related tables, aggregate, and inspect results. | [Docs](docs/fetchxml-builder-tester.md) |
| **Table Columns & Values** | List every column on a table with metadata and optionally the display and raw values for a specific record GUID. | [Docs](docs/table-columns-values.md) |
| **Record Counts** | Count records in every table in a solution, sorted largest to smallest. | [Docs](docs/record-counter.md) |

### 🔁 Processes

| Tool | Description | Docs |
|------|-------------|------|
| **Power Automates (Cloud Flows)** | List all cloud flows in a solution with trigger configuration, table dependencies, state, and ownership. | [Docs](docs/power-automates.md) |
| **Table Processes & JS Handlers** | Everything wired to a table in one place - workflows, cloud flows, JS handlers, plugin steps, and service endpoints. | [Docs](docs/inspect-processes-and-handlers.md) |

### 💻 Metadata & Dev

| Tool | Description | Docs |
|------|-------------|------|
| **Column Dependencies** | Find everything that references a specific column - forms, views, workflows, charts, cloud flows, and plugin steps. | [Docs](docs/column-dependencies.md) |
| **Table List & Properties** | List all tables in a solution with full metadata - schema, ownership, capabilities, and customisation flags. | [Docs](docs/solution-tables.md) |
| **C# Table Model** | Generate a C# early-bound wrapper class for a Dataverse table with typed properties and option set enums. | [Docs](docs/generate-wrapper.md) |
| **Table Columns** | List every column on a table with type, display name, schema, and type-specific metadata. | [Docs](docs/table-columns.md) |
| **Relationship Diagram Schema** | Generate a Mermaid ER diagram of table relationships in a solution. Copied to clipboard instantly. | [Docs](docs/generate-relationship-diagram.md) |
| **Find Field on Form** | Locate every occurrence of a field on an open record form with tab, section, visibility, and position details. | [Docs](docs/find-field-on-form.md) |
| **Logical Names Viewer** | Show field, tab, and section names as badges on the open record form. | See below |

### 🛡️ Security & Access

| Tool | Description | Docs |
|------|-------------|------|
| **Search Users by Security Role** | Find all active users assigned to a specific security role. | [Docs](docs/search-users-by-role.md) |
| **User Details (Roles, Teams etc)** | Full security picture for a user - direct roles, team memberships, roles via teams, field security profiles, and user settings. | [Docs](docs/user-details.md) |
| **Privilege Checker (User + Table)** | Check what table privileges a user has and which security roles grant them. | [Docs](docs/privilege-checker.md) |

### 🐞 Troubleshooting

| Tool | Description | Docs |
|------|-------------|------|
| **Plugin Table Trace Logs** | View recent plugin execution trace logs for a table within a configurable time window. | [Docs](docs/plugin-trace-logs.md) |
| **Impersonation** | Search active users and start or stop tab-scoped Dataverse Web API impersonation. Requires the Act on Behalf of Another User privilege. | See below |
| **Flags** | Open the active Dynamics 365 page in a new tab with selected troubleshooting flags. | See below |
| **Performance** | View page navigation timings, resource count, and public IP. | See below |
| **Console Log** | Capture and list errors from the active Dynamics 365 tab. | See below |
| **Flows Health Check** | Live run dashboard for all cloud flows - total runs, success vs failure, last run status, and last error. Includes Flow Visualizer for structural breakdown of any flow. | [Docs](docs/flow-health-check.md) |

---

## Transfer favorites

On the **Favorites** tab, click **Export favorites** to download a JSON file containing your selected tool IDs. In another browser profile with D365 SpeedUp installed, open **Favorites**, click **Import favorites**, and select that file. Imported favorites are merged with existing favorites; duplicates are ignored. IDs not available in the destination version are retained for a future update.

---

## Quick Links

The **Quick Links** tab provides one-click shortcuts to commonly used D365 admin pages, generated dynamically from your current environment:

| Link | Destination |
|------|-------------|
| Advanced Find (Classic) | Classic Advanced Find query builder |
| Solutions (Classic) | Solutions list in the classic interface |
| Solutions (Modern) | Solutions list in Power Apps Maker Portal |
| Plugin Trace Logs | Plugin trace log list in D365 |
| Data Import | Data import jobs list |
| Duplicate Detection Rules | Duplicate detection rules list |
| Bulk Delete Jobs | Bulk delete operations list |
| Power Apps Admin | Your environment hub in Power Platform Admin Center |
| Known Issues | Microsoft Power Platform known issues page |
| D365 Diagnostics | D365 diagnostics page for the current environment |
| Deprecations | Upcoming and recent deprecations from Microsoft documentation |

The admin links open in a new tab and require a D365 page to resolve environment URLs. Deprecations opens inside the extension and does not require a D365 page.

---

## Performance

Open **Troubleshooting > Performance** on a Dynamics 365 page. The panel displays browser navigation timings and the number of resource entries currently retained by the browser. Refresh after the page finishes loading. Timings cover the current document navigation, not subsequent form or view changes in the single-page app; they are not a complete measure of Dynamics rendering.

The panel also requests your public IP from `api.ipify.org` when opened or refreshed. That service receives your network's public IP; no Dynamics data is sent to it. Adding the ipify host permission may require re-enabling the extension after an update.

---

## Console Log

Open a Dynamics 365 page and select **Troubleshooting > Console Log**. Click **Start capture** and reproduce the problem; the list refreshes automatically while capture is active, or use **Refresh** for an immediate update. **Export** downloads the captured entries as JSON, **Clear** removes them, and **Stop capture** detaches the debugger. The viewer includes browser-buffered errors when available and errors captured while active, limited to the latest 200. Reload the page after starting to capture startup errors that are no longer buffered.

The extension requires the browser's debugger permission, which may require re-enabling the extension after an update. A browser debugging banner appears during capture; opening DevTools or dismissing the banner may disconnect it. Some frames or workers may not be accessible. Logs can contain sensitive information and are kept in extension session storage only until the tab closes, the extension reloads, or the browser session ends. Exported files remain on your device until deleted. Capture stops when the tab leaves Dynamics 365 or its URL becomes inaccessible.

---

## Impersonation

Open **Troubleshooting > Impersonation** on an HTTPS Dynamics 365 model-driven app. Search by name or email (at least two characters), select a different active user, then click **Start impersonation**. Results show up to 25 users with Microsoft Entra object IDs; narrow the search if needed.

The extension checks the selected identity using a read-only `EqualUserId` filter on system users before adding a tab- and environment-scoped session rule that sets `CallerObjectId` on `/api/data/v*/` requests. A second request without an explicit header checks the browser rule; a failed check rolls the rule back (cleanup failures are reported with Stop available to retry). The signed-in account needs **Act on Behalf of Another User** (`prvActOnBehalfOfAnotherUser`); effective privileges are the intersection of the caller's and selected user's privileges. Verification also requires the effective user to be able to read their own system user record.

An **IM** toolbar badge and the tool's status indicate an active rule. Use **Refresh status** after reopening the tool, and **Stop impersonation** when finished. Rules survive extension service-worker restarts, are removed when the tab closes, and expire when the browser session ends or the extension updates. Access uses the existing temporary `activeTab` host permission; navigating away from the environment revokes that access. Reopen the extension from its toolbar icon to grant access again.

This affects subsequent Dataverse Web API requests only: it does **not** sign in as the other user, change cached page permissions, or fully reproduce their forms, navigation, or non-Web-API operations. Reload the page after starting or stopping if needed to refresh displayed data. **Writes are real operations**, so prefer a test environment.

---

## Logical Names Viewer

Open a Dynamics 365 record form, select **Metadata & Dev > Logical Names Viewer**, and click **Show logical names**. Badges show field logical names and tab and section names without changing the existing labels. Repeat Show to include items loaded later.

To undo, click **Remove badges**. These changes are temporary and reloading the page resets them. Badge placement depends on unsupported Dynamics page markup and may vary or fail for some layouts, hidden or unloaded items, header, quick view, and business process flow controls. The result reports items that could not be matched; reload or run Show again if the form rerenders.

---

## Flags

Open **Troubleshooting > Flags**, select one or more options, and choose **Open with selected flags**. The active HTTPS Dynamics 365 page opens in a new tab with the selected flags set to `true` and comma-separated in one `flags` parameter. Existing flags, other query parameters and the page fragment are retained; selected flags replace their existing values. The original tab is unchanged.

| Flag | Purpose |
|------|---------|
| `FCB.EnableModernAuditHistoryGrid` | Requests the modern audit history grid. |
| `DisableFormHandlers` | Disables form event handlers, including business rules. |
| `DisableWebResourceControls` | Disables web resource controls on the form. |
| `DisableFormLibraries` | Prevents form JavaScript libraries from loading. |
| `DisableGridHandlers` | Intended to disable grid event handlers. |
| `DisableViewScripts` | Intended to disable view scripts. |

These are troubleshooting options, not permanent configuration changes. Behavior and availability may vary by environment; disabling scripts may disrupt form behavior. Microsoft recommends trying form troubleshooting flags one at a time; see [Troubleshoot form issues](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/troubleshoot-forms).

---

## Deprecations

The **Deprecations** Quick Link fetches Microsoft's documentation for Dynamics 365, Customer Insights, Power Platform, and Power Pages. Upcoming changes appear first, sorted earliest first with undated future changes last, followed by dated mentions from the last 30 days, sorted latest first. Dates in referenced Markdown files are included. Use **Refresh** to reload the sources; unavailable sources and their errors, including HTTP status codes when available, are reported in the view.

Dates are extracted automatically and can refer to announcements, removals, or other milestones. Month-only dates are included when any part of the month falls in the period. Explicitly planned future releases without a date are also shown when recognized, but the extraction may not capture every date format or undated change. Consult the linked Microsoft articles for complete details. This feature sends requests to `raw.githubusercontent.com` without Dynamics 365 credentials and does not require an active Dynamics 365 page.

---

## Requirements

- **Browser:** Google Chrome or Microsoft Edge (Manifest V3)
- **Environment:** Dynamics 365 CE / Dataverse model-driven app must be open in the active tab for Dataverse tools
- Dataverse tools run in the context of the D365 page using the `Xrm` API; the Deprecations Quick Link does not require a D365 page

---

## Usage

1. Navigate to a Dynamics 365 / Dataverse model-driven app page in Chrome or Edge
2. Click the **D365 SpeedUp** icon in the toolbar to open the popup
3. Select a tool from the list - use **Favourites** for quick access to your most used tools
4. Fill in the required inputs (many auto-populate from the current page context)
5. Click **Run** to execute
6. Results appear as interactive grids or copyable code

**Tip:** Click the side panel icon in the top bar to switch to a persistent side panel view, keeping the tool open while you navigate D365.

---

## Privacy

No data is collected or transmitted externally. All operations run entirely within your active browser tab. The extension stores your favourites and theme preference locally in the browser.

---

## Tech Stack

- **TypeScript** - all tool logic in `src/`
- **Chrome Extension Manifest V3** - service worker, scripting API, side panel
- **Dataverse REST API v9.2** - all data fetched via OData / FetchXML endpoints

---

## License

MIT - see [LICENSE](LICENSE) for details.
