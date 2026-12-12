importScripts("common.js");

const REMOTE_LIST_URL = "https://raw.githubusercontent.com/BreileROOT1/portside/master/services.json";
const REMOTE_LIST_KEY = "remote_services_list";
const REMOTE_LIST_TS  = "remote_services_ts";
const HISTORY_ASKED_KEY = "history_scan_asked";
const ONE_DAY_MS = 86_400_000;

// ── Remote master list ────────────────────────────────────────────────────────

async function fetchRemoteList() {
  try {
    const r = await fetch(REMOTE_LIST_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) return null;
    const data = await r.json();
    if (!Array.isArray(data.services)) return null;
    await chrome.storage.local.set({
      [REMOTE_LIST_KEY]: data.services,
      [REMOTE_LIST_TS]: Date.now()
    });
    return data.services;
  } catch {
    return null;
  }
}

async function getRemoteList() {
  const data = await chrome.storage.local.get([REMOTE_LIST_KEY, REMOTE_LIST_TS]);
  const age  = Date.now() - (data[REMOTE_LIST_TS] || 0);
  if (Array.isArray(data[REMOTE_LIST_KEY]) && age < ONE_DAY_MS) {
    return data[REMOTE_LIST_KEY];
  }
  return await fetchRemoteList() || DEFAULT_SERVICES;
}

// Build port → service lookup (remote list takes priority over built-in).
async function getPortMap() {
  const list = await getRemoteList();
  const map  = new Map();
  for (const svc of list) {
    if (svc.port) map.set(svc.port, svc);
  }
  return map;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function tryFetch(url, timeoutMs = 2000) {
  try {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      credentials: "omit",
      cache: "no-store",
      redirect: "follow",
      method: "GET"
    });
    return r.status < 600;
  } catch {
    return false;
  }
}

function getOrigin(url) {
  try { return new URL(url).origin; } catch { return url; }
}

// Add a service directly to the list (bypasses pending — used for known services).
async function autoAddService(svc) {
  const services = await getServices();
  const origin = getOrigin(svc.url);
  if (services.some(s => getOrigin(s.url) === origin)) return; // already there
  services.push({
    name: svc.name,
    url: svc.url,
    description: svc.description || "",
    category: svc.category || "Localhost"
  });
  await saveServices(services);
}

async function addPending(items) {
  if (items.length === 0) return;
  const portMap  = await getPortMap();
  const data     = await chrome.storage.local.get([PENDING_KEY, DISMISSED_KEY]);
  const current  = Array.isArray(data[PENDING_KEY])   ? data[PENDING_KEY]   : [];
  const dismissed = Array.isArray(data[DISMISSED_KEY]) ? data[DISMISSED_KEY] : [];
  const services = await getServices();
  const knownOrigins = new Set([
    ...services.map(s => getOrigin(s.url)),
    ...dismissed
  ]);

  const toSuggest = [];
  for (const item of items) {
    if (knownOrigins.has(item.origin) || current.some(p => p.origin === item.origin)) continue;

    // If the port is in the master list, auto-add silently with the real description.
    const port = Number(new URL(item.url).port || 80);
    const known = portMap.get(port);
    if (known) {
      await autoAddService({ url: item.url, name: known.name, description: known.description, category: known.category });
    } else {
      toSuggest.push(item);
    }
  }

  if (toSuggest.length > 0) {
    await chrome.storage.local.set({ [PENDING_KEY]: [...current, ...toSuggest] });
    await chrome.action.setBadgeText({ text: "!" });
    await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
  }
}

// ── History scan ──────────────────────────────────────────────────────────────

async function scanHistory() {
  if (!chrome.history) return { added: 0, suggested: 0 };
  const portMap   = await getPortMap();
  const services  = await getServices();
  const knownOrigins = new Set(services.map(s => getOrigin(s.url)));
  const data      = await chrome.storage.local.get(DISMISSED_KEY);
  const dismissed = new Set(Array.isArray(data[DISMISSED_KEY]) ? data[DISMISSED_KEY] : []);

  // Search history for localhost and LAN visits
  const queries = ["localhost", "192.168.", "10.", "172.1", ".local"];
  const seen    = new Set();
  const items   = [];
  for (const q of queries) {
    const results = await chrome.history.search({ text: q, maxResults: 500, startTime: 0 });
    for (const r of results) {
      if (!r.url) continue;
      let url;
      try { url = new URL(r.url); } catch { continue; }
      if (!isLocalUrl(r.url) && !isLanUrl(r.url)) continue;
      if (!url.port && isLocalUrl(r.url)) continue; // skip bare localhost:80
      const origin = url.origin;
      if (seen.has(origin) || knownOrigins.has(origin) || dismissed.has(origin)) continue;
      seen.add(origin);
      const port   = Number(url.port || 80);
      const known  = portMap.get(port);
      items.push({ origin, url: origin + "/", known, port });
    }
  }

  let added = 0, suggested = 0;
  for (const { origin, url, known } of items) {
    if (known) {
      await autoAddService({ url, name: known.name, description: known.description, category: known.category });
      added++;
    } else {
      const displayHost = new URL(url).hostname + (new URL(url).port ? `:${new URL(url).port}` : "");
      await addPending([{
        origin, url,
        suggestedName: displayHost,
        suggestedCategory: isLanUrl(url) ? "Network Nodes" : "Localhost",
        detectedAt: Date.now()
      }]);
      suggested++;
    }
  }
  return { added, suggested };
}

// ── First-install network discovery ──────────────────────────────────────────

async function discoverNetwork() {
  const routerIps = [
    "192.168.1.1", "192.168.0.1", "192.168.1.254", "192.168.0.254",
    "10.0.0.1", "10.0.0.138", "172.16.0.1", "192.168.2.1"
  ];
  const knownPrinters = [
    { host: "hp.local",      name: "HP Printer" },
    { host: "canon.local",   name: "Canon Printer" },
    { host: "epson.local",   name: "Epson Printer" },
    { host: "brother.local", name: "Brother Printer" },
    { host: "kyocera.local", name: "Kyocera Printer" },
    { host: "xerox.local",   name: "Xerox Printer" },
    { host: "lexmark.local", name: "Lexmark Printer" },
    { host: "samsung.local", name: "Samsung Printer" },
  ];

  const [routerResults, printerResults] = await Promise.all([
    Promise.all(routerIps.map(async ip => {
      const ok = await tryFetch(`http://${ip}/`);
      return ok ? ip : null;
    })),
    Promise.all(knownPrinters.map(async ({ host, name }) => {
      const ok = await tryFetch(`http://${host}/`);
      return ok ? { host, name } : null;
    }))
  ]);

  const pending = [];
  const routerIp = routerResults.find(Boolean);
  if (routerIp) {
    pending.push({
      origin: `http://${routerIp}`,
      url: `http://${routerIp}/`,
      suggestedName: "Router",
      suggestedCategory: "Network Nodes",
      detectedAt: Date.now()
    });
  }
  for (const p of printerResults.filter(Boolean)) {
    pending.push({
      origin: `http://${p.host}`,
      url: `http://${p.host}/`,
      suggestedName: p.name,
      suggestedCategory: "Printers",
      detectedAt: Date.now()
    });
  }
  await addPending(pending);
}

// ── Tab-navigation auto-detect ────────────────────────────────────────────────

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;

  let url;
  try { url = new URL(tab.url); } catch { return; }

  const isLocal = isLocalUrl(tab.url);
  const isLan   = isLanUrl(tab.url);
  if (!isLocal && !isLan) return;
  if (isLocal && !url.port) return;

  const origin      = url.origin;
  const displayHost = url.port ? `${url.hostname}:${url.port}` : url.hostname;

  await addPending([{
    origin,
    url: origin + "/",
    suggestedName: displayHost,
    suggestedCategory: isLan ? "Network Nodes" : "Localhost",
    detectedAt: Date.now()
  }]);
});

// ── Message handler (called from popup) ──────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "scanHistory") {
    // Request history permission then scan
    chrome.permissions.request({ permissions: ["history"] }, granted => {
      if (!granted) { sendResponse({ error: "Permission denied." }); return; }
      scanHistory().then(result => sendResponse(result)).catch(e => sendResponse({ error: String(e) }));
    });
    return true; // keep channel open for async response
  }
  if (msg.action === "refreshRemoteList") {
    fetchRemoteList().then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }
});

// ── Install / update ──────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async (details) => {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  if (!Array.isArray(data[STORAGE_KEY])) {
    await saveServices(structuredClone(DEFAULT_SERVICES));
  }
  // Always fetch the remote list on install/update so we have the latest.
  await fetchRemoteList();
  if (details.reason === "install") {
    discoverNetwork();
  }
});

// ── Daily alarm to refresh remote list ───────────────────────────────────────

chrome.alarms.create("refreshRemoteList", { periodInMinutes: 1440 });
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "refreshRemoteList") fetchRemoteList();
});
