// ── History scan banner ───────────────────────────────────────────────────────

async function checkHistoryBanner() {
  const data = await chrome.storage.local.get([HISTORY_ASKED_KEY]);
  if (data[HISTORY_ASKED_KEY]) return; // already asked or done

  const banner     = document.getElementById("history-banner");
  const scanBtn    = document.getElementById("history-scan-btn");
  const dismissBtn = document.getElementById("history-dismiss-btn");
  if (!banner) return;

  banner.hidden = false;

  scanBtn.onclick = async () => {
    banner.hidden = true;
    await chrome.storage.local.set({ [HISTORY_ASKED_KEY]: true });
    scanBtn.disabled = true;
    scanBtn.textContent = "Scanning…";
    const result = await chrome.runtime.sendMessage({ action: "scanHistory" });
    if (result?.error) {
      banner.hidden = false;
      banner.querySelector(".suggestion-text").textContent = `History scan: ${result.error}`;
      return;
    }
    const { added = 0, suggested = 0 } = result || {};
    if (added + suggested > 0) {
      await checkSuggestions(); // show any new suggestions
    }
  };

  dismissBtn.onclick = async () => {
    banner.hidden = true;
    await chrome.storage.local.set({ [HISTORY_ASKED_KEY]: true });
  };
}

// ── Suggestion banner ─────────────────────────────────────────────────────────

async function checkSuggestions() {
  const banner   = document.getElementById("suggestion-banner");
  const textEl   = document.getElementById("suggestion-text");
  const addBtn   = document.getElementById("suggestion-add");
  const dismissBtn = document.getElementById("suggestion-dismiss");

  const data = await chrome.storage.local.get([PENDING_KEY, DISMISSED_KEY]);
  const pending   = Array.isArray(data[PENDING_KEY])   ? data[PENDING_KEY]   : [];
  const dismissed = Array.isArray(data[DISMISSED_KEY]) ? data[DISMISSED_KEY] : [];

  // Skip suggestions that are already in the services list
  const services = await getServices();
  const knownOrigins = new Set(services.map(s => getOrigin(s.url)));
  const filtered = pending.filter(p => !knownOrigins.has(p.origin));

  if (filtered.length === 0) {
    banner.hidden = true;
    await chrome.storage.local.set({ [PENDING_KEY]: [] });
    try { await chrome.action.setBadgeText({ text: "" }); } catch {}
    return;
  }

  const suggestion = filtered[0];
  const displayName = suggestion.suggestedName || suggestion.origin.replace(/^https?:\/\//, "");
  textEl.textContent = `New service detected: ${displayName}`;
  banner.hidden = false;

  const cleanup = () => {
    addBtn.onclick = null;
    dismissBtn.onclick = null;
  };

  addBtn.onclick = async () => {
    cleanup();
    const updated = await getServices();
    updated.push({
      name:        displayName,
      url:         suggestion.url,
      description: "<EDIT TO ADD INFO>",
      category:    suggestion.suggestedCategory || "Localhost"
    });
    await saveServices(updated);
    const remaining = filtered.slice(1);
    await chrome.storage.local.set({ [PENDING_KEY]: remaining });
    if (remaining.length === 0) try { await chrome.action.setBadgeText({ text: "" }); } catch {}
    checkSuggestions();
  };

  dismissBtn.onclick = async () => {
    cleanup();
    dismissed.push(suggestion.origin);
    const remaining = filtered.slice(1);
    await chrome.storage.local.set({ [PENDING_KEY]: remaining, [DISMISSED_KEY]: dismissed });
    if (remaining.length === 0) try { await chrome.action.setBadgeText({ text: "" }); } catch {}
    checkSuggestions();
  };
}

// ── Service list ──────────────────────────────────────────────────────────────

const serviceList = document.getElementById("service-list");
const statusSummary = document.getElementById("status-summary");
const emptyState = document.getElementById("empty-state");
const refreshButton = document.getElementById("refresh-button");

const FALLBACK_ICON = chrome.runtime.getURL("fallback.svg");

let serviceRows = [];
let checking = false;
let refreshTimer = null;
let renderVersion = 0;

const faviconObjectUrls = new Set();

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    return await fetch(url, { cache: "no-store", credentials: "omit", ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function checkService(url) {
  try {
    const response = await fetchWithTimeout(url, { method: "GET", redirect: "follow" });
    if (response.body) response.body.cancel().catch(() => {});
    return response.ok;
  } catch {
    return false;
  }
}

async function loadFavicon(img, serviceUrl) {
  img.src = FALLBACK_ICON;
  try {
    const faviconUrl = new URL("/favicon.ico", serviceUrl).href;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    let blob;
    try {
      const response = await fetch(faviconUrl, { cache: "default", credentials: "omit", signal: controller.signal });
      if (!response.ok) return;
      blob = await response.blob();
    } finally {
      clearTimeout(timeout);
    }
    if (!img.isConnected) return;
    const objectUrl = URL.createObjectURL(blob);
    faviconObjectUrls.add(objectUrl);
    const release = () => { URL.revokeObjectURL(objectUrl); faviconObjectUrls.delete(objectUrl); };
    img.onload = () => { img.onload = null; img.onerror = null; release(); };
    img.onerror = () => { img.onload = null; img.onerror = null; release(); img.src = FALLBACK_ICON; };
    img.src = objectUrl;
  } catch {
    img.src = FALLBACK_ICON;
  }
}

async function openService(url) {
  const targetOrigin = getOrigin(url);
  const tabs = await chrome.tabs.query({});
  const matchingTabs = tabs.filter(tab => getOrigin(tab.url) === targetOrigin);
  const currentWindow = await chrome.windows.getCurrent();
  const existingTab = matchingTabs.find(tab => tab.windowId === currentWindow.id) || matchingTabs[0];
  if (existingTab) {
    await chrome.tabs.update(existingTab.id, { active: true });
    await chrome.windows.update(existingTab.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: url, active: true });
  }
  window.close();
}

const LOCALHOST_COLOR = "#2563eb";

function hostColor(url) {
  let host;
  try { host = new URL(url).hostname; } catch { return "#9ca3af"; }
  if (host === "localhost" || host === "127.0.0.1") return LOCALHOST_COLOR;
  let hash = 0;
  for (let i = 0; i < host.length; i++) hash = (hash * 31 + host.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `hsl(${hue}, 65%, 50%)`;
}

function createServiceRow(service) {
  const row = document.createElement("button");
  row.type = "button";
  row.className = "service-row";
  row.title = service.url;
  row.style.setProperty("--accent-color", service.color || hostColor(service.url));

  const favicon = document.createElement("img");
  favicon.className = "favicon";
  favicon.alt = "";
  favicon.src = FALLBACK_ICON;

  const name = document.createElement("span");
  name.className = "col-name";
  name.textContent = service.name;

  const address = document.createElement("span");
  address.className = "col-url";
  address.textContent = service.url.replace(/^https?:\/\//, "");

  const detail = document.createElement("span");
  detail.className = "col-detail";
  detail.textContent = service.description || "";
  detail.hidden = !service.description;

  const status = document.createElement("span");
  status.className = "status-dot checking";
  status.title = "Checking...";
  status.setAttribute("role", "img");
  status.setAttribute("aria-label", "Checking");

  const arrow = document.createElement("span");
  arrow.className = "launch-arrow";
  arrow.textContent = "↗";
  arrow.setAttribute("aria-hidden", "true");

  row.append(favicon, name, address, detail, status, arrow);

  row.addEventListener("click", async () => {
    try {
      await openService(service.url);
    } catch (error) {
      statusSummary.textContent = "Could not open service.";
      console.error(error);
    }
  });

  serviceList.appendChild(row);
  loadFavicon(favicon, service.url);

  return { service, row, status, favicon, detail, online: null };
}

async function refreshStatuses() {
  if (checking || serviceRows.length === 0) return;
  checking = true;
  const version = renderVersion;
  const rows = [...serviceRows];

  refreshButton.disabled = true;
  refreshButton.classList.add("spinning");
  statusSummary.textContent = "Checking services...";

  try {
    await Promise.all(rows.map(async entry => {
      const online = await checkService(entry.service.url);
      if (version !== renderVersion) return;
      const previouslyOnline = entry.online;
      entry.online = online;
      entry.status.className = online ? "status-dot online" : "status-dot offline";
      entry.status.title = online ? "Online" : "Offline or not responding";
      entry.status.setAttribute("aria-label", entry.status.title);
      if (online && previouslyOnline === false) {
        loadFavicon(entry.favicon, entry.service.url);
      }
    }));

    if (version === renderVersion) {
      const onlineCount = rows.filter(entry => entry.online).length;
      statusSummary.textContent = `${onlineCount} of ${rows.length} services online`;
      reorderByStatus();
    }
  } finally {
    if (version === renderVersion) {
      checking = false;
      refreshButton.disabled = false;
      refreshButton.classList.remove("spinning");
    }
  }
}

async function renderServices() {
  const version = ++renderVersion;
  const services = await getServices();
  if (version !== renderVersion) return;

  checking = false;
  refreshButton.classList.remove("spinning");
  serviceList.replaceChildren();
  serviceRows = [];

  emptyState.hidden = services.length !== 0;
  refreshButton.disabled = services.length === 0;

  if (services.length === 0) {
    statusSummary.textContent = "No services configured";
    return;
  }

  for (const service of services) {
    serviceRows.push(createServiceRow(service));
  }

  await refreshStatuses();
}

function reorderByStatus() {
  // Local services always float to the top, even if offline; online status
  // only breaks ties within each group (local vs LAN).
  const sorted = [...serviceRows].sort((a, b) => {
    const localDiff = isLocalUrl(b.service.url) - isLocalUrl(a.service.url);
    if (localDiff !== 0) return localDiff;
    return (b.online === true) - (a.online === true);
  });
  for (const entry of sorted) serviceList.appendChild(entry.row);
}

let activeCategory = "All";

function filterRows() {
  const query = searchInput.value.trim().toLowerCase();
  for (const entry of serviceRows) {
    const textMatch = !query
      || entry.service.name.toLowerCase().includes(query)
      || entry.service.url.toLowerCase().includes(query);
    const categoryMatch = activeCategory === "All" || (entry.service.category || "Localhost") === activeCategory;
    entry.row.classList.toggle("hidden-by-filter", !(textMatch && categoryMatch));
  }
}

function renderTabs() {
  const tabsEl = document.getElementById("category-tabs");
  tabsEl.replaceChildren();
  for (const cat of ["All", ...CATEGORIES]) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "category-tab" + (cat === activeCategory ? " active" : "");
    tab.textContent = cat;
    if (CATEGORY_COLORS[cat]) tab.style.setProperty("--tab-color", CATEGORY_COLORS[cat]);
    tab.addEventListener("click", () => {
      activeCategory = cat;
      renderTabs();
      filterRows();
    });
    tabsEl.appendChild(tab);
  }
}

const searchInput = document.getElementById("search-input");
searchInput.addEventListener("input", filterRows);
renderTabs();

document.getElementById("settings-button").addEventListener("click", () => chrome.runtime.openOptionsPage());
document.getElementById("add-services-button").addEventListener("click", () => chrome.runtime.openOptionsPage());
refreshButton.addEventListener("click", refreshStatuses);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[STORAGE_KEY]) renderServices();
});

refreshTimer = setInterval(refreshStatuses, REFRESH_INTERVAL);

window.addEventListener("pagehide", () => {
  clearInterval(refreshTimer);
  for (const url of faviconObjectUrls) URL.revokeObjectURL(url);
  faviconObjectUrls.clear();
});

checkHistoryBanner().catch(console.error);
checkSuggestions().catch(console.error);

renderServices().catch(error => {
  statusSummary.textContent = "Could not load services.";
  console.error(error);
});
