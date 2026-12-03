const sources = [
    { name: "Dynamics 365 Sales", raw: "https://raw.githubusercontent.com/MicrosoftDocs/dynamics-365-customer-engagement/main/ce/sales/deprecations-sales.md", article: "https://learn.microsoft.com/dynamics365/sales/deprecations-sales" },
    { name: "Dynamics 365 Customer Service", raw: "https://raw.githubusercontent.com/MicrosoftDocs/dynamics-365-customer-engagement/main/ce/customer-service/implement/deprecations-customer-service.md", article: "https://learn.microsoft.com/dynamics365/customer-service/implement/deprecations-customer-service" },
    { name: "Dynamics 365 Field Service", raw: "https://raw.githubusercontent.com/MicrosoftDocs/dynamics-365-customer-engagement/main/ce/field-service/deprecations-field-service.md", article: "https://learn.microsoft.com/dynamics365/field-service/deprecations-field-service" },
    { name: "Customer Insights - Journeys", raw: "https://raw.githubusercontent.com/MicrosoftDocs/customer-insights/main/ci-docs/journeys/removed-deprecated-features.md", article: "https://learn.microsoft.com/dynamics365/customer-insights/journeys/removed-deprecated-features" },
    { name: "Customer Insights - Data", raw: "https://raw.githubusercontent.com/MicrosoftDocs/customer-insights/main/ci-docs/data/removed-deprecated-features-customer-insights.md", article: "https://learn.microsoft.com/dynamics365/customer-insights/data/removed-deprecated-features-customer-insights" },
    { name: "Dynamics 365 Contact Center", raw: "https://raw.githubusercontent.com/MicrosoftDocs/dynamics-365-contact-center/main/contact-center/implement/deprecations-contact-center.md", article: "https://learn.microsoft.com/dynamics365/contact-center/implement/deprecations-contact-center" },
    { name: "Universal Resource Scheduling (URS)", raw: "https://raw.githubusercontent.com/MicrosoftDocs/dynamics-365-customer-engagement/main/ce/common-scheduler/deprecations.md", article: "https://learn.microsoft.com/dynamics365/common-scheduler/deprecations" },
    { name: "Power Platform / Power Apps / Power Automate / Dataverse", raw: "https://raw.githubusercontent.com/MicrosoftDocs/power-platform/main/power-platform/important-changes-coming.md", article: "https://learn.microsoft.com/power-platform/important-changes-coming" },
    { name: "Power Pages", raw: "https://raw.githubusercontent.com/MicrosoftDocs/power-pages-docs/main/power-pages-docs/important-changes-deprecations.md", article: "https://learn.microsoft.com/power-pages/important-changes-deprecations" },
];
const months = "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";
const datePattern = new RegExp(`\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${months})\\s*,?\\s+(\\d{4})|(${months})\\s+(?:(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s+)?(\\d{4}))\\b`, "gi");
const monthNumbers = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const dayMs = 24 * 60 * 60 * 1000;
function plainText(markdown) {
    return markdown
        .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/<[^>]*>/g, "")
        .replace(/[*_`~]/g, "")
        .replace(/^\s*(?:[-+>]\s+|\|)+/, "")
        .replace(/\s*\|\s*/g, " - ")
        .replace(/\s+/g, " ")
        .trim();
}
function mentions(text) {
    const found = [];
    for (const match of text.matchAll(datePattern)) {
        const month = monthNumbers[(match[2] || match[4]).slice(0, 3).toLowerCase()];
        const year = Number(match[3] || match[6]);
        const dayText = match[1] || match[5];
        const day = dayText ? Number(dayText) : 1;
        const start = Date.UTC(year, month, day);
        const parsed = new Date(start);
        if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month || parsed.getUTCDate() !== day)
            continue;
        const end = dayText ? start : Date.UTC(year, month + 1, 0);
        found.push({ date: match[0], start, end, context: text });
    }
    return found;
}
/** Extract dated mentions rather than inferring whether a date is a retirement or announcement. */
export function parseDeprecations(markdown, product, article, now = new Date()) {
    const cutoff = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - 30 * dayMs;
    const results = [];
    let title = "";
    let groupDate = "";
    let sectionLines = [];
    let inFence = false;
    const flush = () => {
        if (!title)
            return;
        const candidates = [];
        let undatedFuture = "";
        for (const line of [title, ...sectionLines]) {
            if (/^\s*\|\s*\*?\*?(?:reason|replaced|product areas|deployment option)/i.test(line))
                continue;
            const text = plainText(line);
            for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
                candidates.push(...mentions(sentence));
                if (/\b(?:will|planned to|plans to)\s+(?:be\s+)?(?:removed|retired|deprecated|remove|retire|deprecate)\s+(?:in|with)\s+(?:a |an )?(?:future|upcoming)\s+(?:major\s+)?(?:release|update|version)\b/i.test(sentence)) {
                    undatedFuture = sentence;
                }
            }
        }
        if (!candidates.length && groupDate)
            candidates.push(...mentions(groupDate));
        const seen = new Set();
        for (const item of candidates) {
            if (item.end < cutoff)
                continue;
            const key = `${item.start}:${item.end}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            results.push({ ...item, title: plainText(title), product, article });
        }
        if (undatedFuture) {
            results.push({ title: plainText(title), product, article, date: "Future release (date not announced)", start: Infinity, end: Infinity, context: undatedFuture });
        }
    };
    const body = markdown.replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, "");
    for (const line of body.split(/\r?\n/)) {
        if (/^\s*(```|~~~)/.test(line)) {
            inFence = !inFence;
            continue;
        }
        if (inFence)
            continue;
        const heading = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
        if (heading?.[1] === "##") {
            flush();
            title = heading[2];
            groupDate = /^features removed or deprecated in\b/i.test(title) ? title : "";
            if (groupDate)
                title = "";
            sectionLines = [];
        }
        else if (heading?.[1] === "###" && groupDate) {
            flush();
            title = heading[2];
            sectionLines = [];
        }
        else if (title && !heading) {
            sectionLines.push(line);
        }
    }
    flush();
    return results;
}
async function fetchMarkdown(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(url, { signal: controller.signal, credentials: "omit" });
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        return await response.text();
    }
    finally {
        clearTimeout(timer);
    }
}
export async function loadSource(source) {
    const cache = new Map();
    const root = new URL(source.raw);
    const repositoryRoot = root.pathname.split("/").slice(0, 4).join("/") + "/";
    const expand = async (url, ancestors) => {
        if (ancestors.has(url))
            throw new Error("Circular Markdown include");
        if (ancestors.size >= 8)
            throw new Error("Markdown include nesting limit exceeded");
        if (!cache.has(url))
            cache.set(url, fetchMarkdown(url));
        const text = await cache.get(url);
        const nextAncestors = new Set(ancestors).add(url);
        const includePattern = /\[!INCLUDE\s*\[[^\]]*\]\(([^)]+\.md)\)\s*\]/gi;
        const matches = [...text.matchAll(includePattern)];
        const expansions = await Promise.all(matches.map(async (match) => {
            const includeUrl = new URL(match[1], url);
            if (includeUrl.origin !== root.origin || !includeUrl.pathname.startsWith(repositoryRoot)) {
                throw new Error("Markdown include points outside its source repository");
            }
            return expand(includeUrl.href, nextAncestors);
        }));
        let result = "";
        let offset = 0;
        matches.forEach((match, index) => {
            result += text.slice(offset, match.index) + expansions[index];
            offset = match.index + match[0].length;
        });
        return result + text.slice(offset);
    };
    return expand(source.raw, new Set());
}
function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined)
        node.textContent = text;
    return node;
}
export function renderDeprecations(container, onBack) {
    const panel = element("div", "deprecations-panel");
    container.replaceChildren(panel);
    const header = element("div", "deprecations-header");
    const back = element("button", "deprecations-refresh", "Back to Quick Links");
    back.type = "button";
    back.addEventListener("click", onBack);
    header.append(back);
    header.append(element("h2", "", "Deprecations"));
    const refresh = element("button", "deprecations-refresh", "Refresh");
    refresh.type = "button";
    refresh.addEventListener("click", () => renderDeprecations(container, onBack));
    header.append(refresh);
    panel.append(header);
    panel.append(element("p", "deprecations-note", "Upcoming changes are shown first, followed by changes from the last 30 days. Dates are extracted automatically and may describe announcements, removals or other milestones. Month-only dates include the whole month. Check the source articles for complete details."));
    const status = element("p", "deprecations-note", "Loading Microsoft documentation...");
    status.setAttribute("role", "status");
    panel.append(status);
    const list = element("div", "deprecations-list");
    panel.append(list);
    const details = element("details", "deprecations-sources");
    details.append(element("summary", "", "Microsoft source articles"));
    const sourceList = element("ul", "");
    for (const source of sources) {
        const item = element("li", "");
        const link = element("a", "", source.name);
        link.href = source.article;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
        sourceList.append(item);
    }
    details.append(sourceList);
    panel.append(details);
    void Promise.allSettled(sources.map(async (source) => parseDeprecations(await loadSource(source), source.name, source.article))).then((outcomes) => {
        if (!panel.isConnected)
            return;
        const entries = [];
        const failures = [];
        outcomes.forEach((outcome, index) => {
            if (outcome.status === "fulfilled")
                entries.push(...outcome.value);
            else {
                console.error(`Unable to load ${sources[index].name} deprecations:`, outcome.reason);
                const reason = outcome.reason instanceof Error
                    ? (outcome.reason.name === "AbortError" ? "Request timed out" : outcome.reason.message)
                    : String(outcome.reason);
                failures.push(`${sources[index].name} (${reason})`);
            }
        });
        const now = new Date();
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const upcoming = entries.filter((entry) => entry.end >= today);
        const recent = entries.filter((entry) => entry.end < today);
        const compareNames = (a, b) => a.product.localeCompare(b.product) || a.title.localeCompare(b.title);
        upcoming.sort((a, b) => {
            if (!Number.isFinite(a.start))
                return Number.isFinite(b.start) ? 1 : compareNames(a, b);
            if (!Number.isFinite(b.start))
                return -1;
            return a.start - b.start || compareNames(a, b);
        });
        recent.sort((a, b) => b.start - a.start || compareNames(a, b));
        if (failures.length) {
            status.className = "deprecations-note error-box";
            const availability = failures.length === sources.length ? "No sources could be loaded." : "Results are incomplete.";
            status.textContent = `Could not load: ${failures.join("; ")}. ${availability} Refresh to retry.`;
        }
        else {
            status.textContent = `${entries.length} ${entries.length === 1 ? "change" : "changes"} found.`;
        }
        const renderGroup = (heading, group) => {
            list.append(element("h3", "deprecations-group-title", `${heading} (${group.length})`));
            if (!group.length)
                list.append(element("p", "deprecations-note", "No changes found in the loaded sources."));
            for (const entry of group) {
                const card = element("article", "deprecation-card");
                card.append(element("div", "deprecation-meta", `${entry.product} · ${entry.date}`));
                const link = element("a", "deprecation-title", entry.title);
                link.href = entry.article;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                card.append(link);
                if (entry.context !== entry.title)
                    card.append(element("p", "deprecation-context", entry.context));
                list.append(card);
            }
        };
        if (failures.length < sources.length) {
            renderGroup("Upcoming", upcoming);
            renderGroup("Last 30 days", recent);
        }
    });
}
