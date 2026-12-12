const CATEGORIES = ["Localhost", "Network Nodes", "Printers", "IoT/SmartHome", "Media", "Computer/Mobile Clients"];

const CATEGORY_COLORS = {
  "Localhost": "#2563eb",
  "Network Nodes": "#0d9488",
  "Printers": "#ea580c",
  "IoT/SmartHome": "#7c3aed",
  "Media": "#db2777",
  "Computer/Mobile Clients": "#16a34a"
};

const DEFAULT_SERVICES = [
  // ── Web / JS frameworks ──────────────────────────────────────────────────
  { name: "Parcel",          url: "http://localhost:1234",  description: "Parcel bundler dev server",                   category: "Localhost" },
  { name: "Strapi",          url: "http://localhost:1337",  description: "Strapi CMS admin panel",                      category: "Localhost" },
  { name: "Grafana / React", url: "http://localhost:3000",  description: "Grafana dashboards or React / Next.js dev",   category: "Localhost" },
  { name: "React CRA",       url: "http://localhost:3001",  description: "Create React App dev server (alt port)",      category: "Localhost" },
  { name: "Jekyll / Phoenix",url: "http://localhost:4000",  description: "Jekyll, Gatsby or Phoenix dev server",        category: "Localhost" },
  { name: "Ngrok",           url: "http://localhost:4040",  description: "Ngrok tunnel dashboard",                      category: "Localhost" },
  { name: "Angular",         url: "http://localhost:4200",  description: "Angular CLI dev server",                      category: "Localhost" },
  { name: "Astro",           url: "http://localhost:4321",  description: "Astro dev server",                            category: "Localhost" },
  { name: "Sinatra",         url: "http://localhost:4567",  description: "Ruby Sinatra dev server",                     category: "Localhost" },
  { name: "Flask",           url: "http://localhost:5000",  description: "Flask or Python dev server",                  category: "Localhost" },
  { name: "Open WebUI",      url: "http://localhost:5001",  description: "Chat UI for local LLMs",                     category: "Localhost" },
  { name: "Vite",            url: "http://localhost:5173",  description: "Vite dev server",                             category: "Localhost" },
  { name: "Django",          url: "http://localhost:8000",  description: "Django or Python HTTP dev server",            category: "Localhost" },
  { name: "HTTP dev server", url: "http://localhost:8080",  description: "Generic HTTP dev server or reverse proxy",    category: "Localhost" },
  { name: "HTTPS local",     url: "https://localhost:8443", description: "Local HTTPS dev server",                     category: "Localhost" },
  { name: "3D Model Search", url: "http://localhost:8765",  description: "Search 3D model sites at once",               category: "Localhost" },
  { name: "Jupyter",         url: "http://localhost:8888",  description: "Jupyter Notebook / Lab server",               category: "Localhost" },

  // ── AI / ML tools ────────────────────────────────────────────────────────
  { name: "ComfyUI",         url: "http://localhost:8188",  description: "Node-based AI image generation",              category: "Localhost" },
  { name: "Gradio",          url: "http://localhost:7860",  description: "Gradio AI demo interface",                    category: "Localhost" },
  { name: "TensorBoard",     url: "http://localhost:6006",  description: "Machine learning training visualizer",        category: "Localhost" },
  { name: "Ollama",          url: "http://localhost:11434", description: "Local open-weight LLM server",                category: "Localhost" },

  // ── Databases ────────────────────────────────────────────────────────────
  { name: "MySQL",           url: "http://localhost:3306",  description: "MySQL / MariaDB database",                    category: "Localhost" },
  { name: "PostgreSQL",      url: "http://localhost:5432",  description: "PostgreSQL database",                         category: "Localhost" },
  { name: "CouchDB",         url: "http://localhost:5984",  description: "CouchDB document database",                   category: "Localhost" },
  { name: "Redis",           url: "http://localhost:6379",  description: "Redis cache and message broker",              category: "Localhost" },
  { name: "ArangoDB",        url: "http://localhost:8529",  description: "ArangoDB multi-model database UI",            category: "Localhost" },
  { name: "Elasticsearch",   url: "http://localhost:9200",  description: "Search and analytics engine",                 category: "Localhost" },
  { name: "MongoDB",         url: "http://localhost:27017", description: "MongoDB document database",                   category: "Localhost" },
  { name: "MinIO",           url: "http://localhost:9000",  description: "S3-compatible object storage UI",             category: "Localhost" },

  // ── Monitoring / DevOps ──────────────────────────────────────────────────
  { name: "Kibana",          url: "http://localhost:5601",  description: "Elasticsearch log and data viewer",           category: "Localhost" },
  { name: "Prometheus",      url: "http://localhost:9090",  description: "Metrics collection and alerting",             category: "Localhost" },
  { name: "Alertmanager",    url: "http://localhost:9093",  description: "Prometheus alert manager",                    category: "Localhost" },
  { name: "Jaeger",          url: "http://localhost:16686", description: "Distributed request tracing UI",              category: "Localhost" },
  { name: "ActiveMQ",        url: "http://localhost:8161",  description: "Apache ActiveMQ web console",                 category: "Localhost" },
  { name: "Syncthing",       url: "http://localhost:8384",  description: "Continuous file synchronisation",             category: "Localhost" },
  { name: "Collabora",       url: "http://localhost:9980",  description: "Collabora Online document editor",            category: "Localhost" },
  { name: "Caddy admin",     url: "http://localhost:2019",  description: "Caddy web server admin API",                  category: "Localhost" },
  { name: "Ngrok agent",     url: "http://localhost:4040",  description: "Ngrok tunnel dashboard",                      category: "Localhost" },

  // ── Media servers & management ───────────────────────────────────────────
  { name: "Jellyfin",        url: "http://localhost:8096",  description: "Open-source media streaming server",          category: "Media" },
  { name: "Plex",            url: "http://localhost:32400", description: "Plex Media Server",                           category: "Media" },
  { name: "Radarr",          url: "http://localhost:7878",  description: "Automated movie collection manager",          category: "Media" },
  { name: "Sonarr",          url: "http://localhost:8989",  description: "Automated TV show collection manager",        category: "Media" },
  { name: "Lidarr",          url: "http://localhost:8686",  description: "Automated music collection manager",          category: "Media" },
  { name: "Readarr",         url: "http://localhost:8787",  description: "Automated book and ebook manager",            category: "Media" },
  { name: "Bazarr",          url: "http://localhost:6767",  description: "Subtitle manager for Radarr / Sonarr",        category: "Media" },
  { name: "Overseerr",       url: "http://localhost:5055",  description: "Media request manager for Plex / Jellyfin",   category: "Media" },
  { name: "Stash",           url: "http://localhost:7474",  description: "Personal media library manager",              category: "Media" },

  // ── Home automation & IoT ────────────────────────────────────────────────
  { name: "Home Assistant",  url: "http://localhost:8123",  description: "Smart home automation hub",                   category: "IoT/SmartHome" },
  { name: "Node-RED",        url: "http://localhost:1880",  description: "Flow-based automation tool",                  category: "IoT/SmartHome" },
  { name: "Frigate",         url: "http://localhost:8554",  description: "Network video recorder for IP cameras",       category: "IoT/SmartHome" },

  // ── Remote access ────────────────────────────────────────────────────────
  { name: "VNC",             url: "http://localhost:5900",  description: "VNC remote desktop server",                   category: "Computer/Mobile Clients" },
];

const STORAGE_KEY       = "services";
const PENDING_KEY       = "pending_suggestions";
const DISMISSED_KEY     = "dismissed_origins";
const HISTORY_ASKED_KEY = "history_scan_asked";

const REFRESH_INTERVAL = 30000;
const REQUEST_TIMEOUT  = 1000;

function isLocalUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

function isLanUrl(url) {
  try {
    const host = new URL(url).hostname;
    return (
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local")
    );
  } catch {
    return false;
  }
}

async function getServices() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : structuredClone(DEFAULT_SERVICES);
}

async function saveServices(services) {
  await chrome.storage.local.set({ [STORAGE_KEY]: services });
}

function validateServiceUrl(value) {
  const url = new URL(value.trim());
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("URL must use HTTP or HTTPS.");
  if (url.username || url.password) throw new Error("URLs must not contain credentials.");
  return url.href;
}

function getOrigin(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
