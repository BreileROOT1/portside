importScripts("common.js");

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

async function addPending(items) {
  if (items.length === 0) return;
  const data = await chrome.storage.local.get([PENDING_KEY, DISMISSED_KEY]);
  const current   = Array.isArray(data[PENDING_KEY])   ? data[PENDING_KEY]   : [];
  const dismissed = Array.isArray(data[DISMISSED_KEY]) ? data[DISMISSED_KEY] : [];
  const services  = await getServices();
  const knownOrigins = new Set([
    ...services.map(s => getOrigin(s.url)),
    ...dismissed
  ]);
  const newItems = items.filter(
    item => !knownOrigins.has(item.origin) && !current.some(p => p.origin === item.origin)
  );
  if (newItems.length === 0) return;
  await chrome.storage.local.set({ [PENDING_KEY]: [...current, ...newItems] });
  await chrome.action.setBadgeText({ text: "!" });
  await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
}

// ── First-install network discovery ──────────────────────────────────────────

async function discoverNetwork() {
  const routerIps = [
    "192.168.1.1", "192.168.0.1", "192.168.1.254", "192.168.0.254",
    "10.0.0.1", "10.0.0.138", "172.16.0.1", "192.168.2.1"
  ];

  const knownPrinters = [
    { host: "hp.local",       name: "HP Printer" },
    { host: "canon.local",    name: "Canon Printer" },
    { host: "epson.local",    name: "Epson Printer" },
    { host: "brother.local",  name: "Brother Printer" },
    { host: "kyocera.local",  name: "Kyocera Printer" },
    { host: "xerox.local",    name: "Xerox Printer" },
    { host: "lexmark.local",  name: "Lexmark Printer" },
    { host: "samsung.local",  name: "Samsung Printer" },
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
  if (isLocal && !url.port) return; // skip bare http://localhost (port 80)

  const origin = url.origin;
  const displayHost = url.port
    ? `${url.hostname}:${url.port}`
    : url.hostname;

  await addPending([{
    origin,
    url: origin + "/",
    suggestedName: displayHost,
    suggestedCategory: isLan ? "Network Nodes" : "Localhost",
    detectedAt: Date.now()
  }]);
});

// ── Install / update ──────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async (details) => {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  if (!Array.isArray(data[STORAGE_KEY])) {
    await saveServices(structuredClone(DEFAULT_SERVICES));
  }
  if (details.reason === "install") {
    // Fire-and-forget; discovery runs async so it doesn't block the event.
    discoverNetwork();
  }
});
