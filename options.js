const editor = document.getElementById("service-editor");
const form = document.getElementById("services-form");
const message = document.getElementById("message");

let dirty = false;

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `message ${type}`;
}

function markDirty() {
  dirty = true;
  showMessage("Unsaved changes.");
}

function addServiceRow(service = { name: "", url: "", description: "", category: "Localhost" }) {
  const row = document.createElement("tr");
  const nameCell = document.createElement("td");
  const urlCell = document.createElement("td");
  const descCell = document.createElement("td");
  const catCell = document.createElement("td");
  const actionCell = document.createElement("td");

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "name-input";
  nameInput.placeholder = "Service name";
  nameInput.value = service.name;
  nameInput.required = true;
  nameInput.maxLength = 100;
  nameInput.setAttribute("aria-label", "Service name");

  const urlInput = document.createElement("input");
  urlInput.type = "url";
  urlInput.className = "url-input";
  urlInput.placeholder = "http://192.168.1.1 or http://localhost:3000";
  urlInput.value = service.url;
  urlInput.required = true;
  urlInput.setAttribute("aria-label", "Service URL");

  const descInput = document.createElement("input");
  descInput.type = "text";
  descInput.className = "desc-input";
  descInput.placeholder = "What is this? (optional)";
  descInput.value = service.description || "";
  descInput.maxLength = 150;
  descInput.setAttribute("aria-label", "Description");

  const catSelect = document.createElement("select");
  catSelect.className = "category-select";
  catSelect.setAttribute("aria-label", "Category");
  for (const cat of CATEGORIES) {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    if (cat === (service.category || "Localhost")) option.selected = true;
    catSelect.appendChild(option);
  }

  nameInput.addEventListener("input", markDirty);
  urlInput.addEventListener("input", () => { urlInput.setCustomValidity(""); markDirty(); });
  descInput.addEventListener("input", markDirty);
  catSelect.addEventListener("change", markDirty);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "remove-button";
  removeButton.textContent = "Remove";
  removeButton.addEventListener("click", () => { row.remove(); markDirty(); });

  nameCell.appendChild(nameInput);
  urlCell.appendChild(urlInput);
  descCell.appendChild(descInput);
  catCell.appendChild(catSelect);
  actionCell.appendChild(removeButton);
  row.append(nameCell, urlCell, descCell, catCell, actionCell);
  editor.appendChild(row);

  return nameInput;
}

function renderEditor(services) {
  editor.replaceChildren();
  for (const service of services) addServiceRow(service);
}

document.getElementById("add-button").addEventListener("click", () => {
  const input = addServiceRow();
  input.focus();
  markDirty();
});

document.getElementById("reset-button").addEventListener("click", () => {
  const confirmed = window.confirm("Replace the current list with the default services?");
  if (!confirmed) return;
  renderEditor(structuredClone(DEFAULT_SERVICES));
  markDirty();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const services = [];
  const rows = editor.querySelectorAll("tr");

  for (const row of rows) {
    const nameInput = row.querySelector(".name-input");
    const urlInput = row.querySelector(".url-input");
    const descInput = row.querySelector(".desc-input");
    const catSelect = row.querySelector(".category-select");
    const name = nameInput.value.trim();

    if (!name) {
      showMessage("Every service must have a name.", "error");
      nameInput.focus();
      return;
    }

    let url;
    try {
      url = validateServiceUrl(urlInput.value);
    } catch (error) {
      urlInput.setCustomValidity(error.message);
      urlInput.reportValidity();
      showMessage(error.message, "error");
      return;
    }

    services.push({ name, url, description: descInput.value.trim(), category: catSelect.value });
  }

  try {
    await saveServices(services);
    dirty = false;
    showMessage(`Saved ${services.length} service(s).`, "success");
  } catch (error) {
    showMessage(`Could not save services: ${error.message}`, "error");
  }
});

window.addEventListener("beforeunload", event => {
  if (dirty) { event.preventDefault(); event.returnValue = ""; }
});

async function initialize() {
  const services = await getServices();
  renderEditor(services);
  dirty = false;
}

initialize().catch(error => showMessage(`Could not load services: ${error.message}`, "error"));
