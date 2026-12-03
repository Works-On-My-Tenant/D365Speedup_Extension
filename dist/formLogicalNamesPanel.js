export function renderFormLogicalNames(container, runAction) {
    const panel = document.createElement("div");
    panel.className = "snippet-panel logical-names-panel";
    const note = document.createElement("p");
    note.textContent = "Open a record form. Names are temporary and do not change form customizations.";
    const show = document.createElement("button");
    show.type = "button";
    show.className = "btn-primary";
    show.textContent = "Show logical names";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn-secondary";
    remove.textContent = "Remove badges";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const error = document.createElement("p");
    error.className = "error-box";
    error.setAttribute("role", "alert");
    error.hidden = true;
    panel.append(note, show, remove, status, error);
    container.replaceChildren(panel);
    const perform = async (action) => {
        show.disabled = remove.disabled = true;
        status.textContent = "Running...";
        error.hidden = true;
        try {
            status.textContent = await runAction(action);
        }
        catch (cause) {
            console.error("[D365SpeedUp] Could not update logical name badges:", cause);
            status.textContent = "";
            error.textContent = cause instanceof Error ? cause.message : String(cause);
            error.hidden = false;
        }
        finally {
            show.disabled = remove.disabled = false;
        }
    };
    show.addEventListener("click", () => void perform("show"));
    remove.addEventListener("click", () => void perform("restore"));
}
