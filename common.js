const CATEGORIES = ["Localhost", "Network Nodes", "Printers", "IoT/SmartHome", "Media", "Computer/Mobile Clients"];

// Same blue as LOCALHOST_COLOR in popup.js, so the "Localhost" tab visually
// matches every localhost entry's accent bar in the list below it.
const CATEGORY_COLORS = {
  "Localhost": "#2563eb",
  "Network Nodes": "#0d9488",
  "Printers": "#ea580c",
  "IoT/SmartHome": "#7c3aed",
  "Media": "#db2777",
  "Computer/Mobile Clients": "#16a34a"
};

const DEFAULT_SERVICES = [
  { name: "3D Model Search", url: "http://localhost:8765", description: "Search several 3D model sites at once", category: "Localhost" },
  { name: "Ollama", url: "http://localhost:11434", description: "Runs open-weight AI models", category: "Localhost" },
  { name: "ComfyUI", url: "http://localhost:8188", description: "Node-based image generation", category: "Localhost" }
];

function isLocalUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

const STORAGE_KEY = "services";
const REFRESH_INTERVAL = 30000;
const REQUEST_TIMEOUT = 1000;

async function getServices() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : structuredClone(DEFAULT_SERVICES);
}

async function saveServices(services) {
  await chrome.storage.local.set({ [STORAGE_KEY]: services });
}

function validateServiceUrl(value) {
  const url = new URL(value.trim());

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("URL must use HTTP or HTTPS.");
  }

  if (url.username || url.password) {
    throw new Error("URLs must not contain credentials.");
  }

  // Intentionally permissive: localhost, LAN IPs (192.168.x.x, 10.x.x.x,
  // printer.local, router admin pages, etc.) are all valid targets for a
  // personal local-network launcher.
  return url.href;
}

function getOrigin(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
