<p align="center"><img src="Portside.Icon.png" width="96" alt="Portside logo"></p>

<h1 align="center">Portside</h1>

<p align="center"><b>One-click launcher and live status dashboard for your local network.</b><br>
Localhost apps, LAN devices, printers, smart home gear — all in one toolbar popup.</p>

<p align="center">
  <a href="https://github.com/BreileROOT1/portside/releases">Releases</a> ·
  <a href="https://github.com/BreileROOT1/portside/wiki">Docs</a> ·
  <a href="https://github.com/BreileROOT1/portside/issues">Issues</a>
</p>

<p align="center">
  <a href="https://github.com/BreileROOT1/portside/stargazers"><img src="https://img.shields.io/github/stars/BreileROOT1/portside?color=5aa9ff&labelColor=1a1b22" alt="GitHub stars"></a>
  <img src="https://img.shields.io/badge/manifest-v3-5aa9ff?labelColor=1a1b22" alt="Manifest V3">
  <img src="https://img.shields.io/badge/browser-Chrome%20%2F%20Edge-5aa9ff?labelColor=1a1b22" alt="Chrome / Edge">
  <img src="https://img.shields.io/badge/license-TBD-5aa9ff?labelColor=1a1b22" alt="License TBD">
  <img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FBreileROOT1%2Fportside%2Fmaster%2F.github%2Fbadges%2Fdays.json&labelColor=1a1b22" alt="Days on GitHub">
</p>

## Requirements

| Requirement | Notes |
|---|---|
| **Chrome 90+** or **Edge 90+** | Any Chromium browser that supports Manifest V3 |
| **Developer mode** | Only needed during setup (see Install below) |
| **Internet connection** | To fetch the remote services list once a day |
| No Python, no build step | — |

## Install (developer mode)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select this folder
4. Pin Portside to the toolbar

No build step, no bundler — just open and go.

## What it does

| Feature | Detail |
|---|---|
| **One-click open** | Opens the service URL in a new tab, or focuses an existing tab already on that origin |
| **Live status** | Green / red dot per entry, rechecked every 30 seconds |
| **Auto-discovery** | On first install, probes common gateway IPs and printer hostnames; suggests adding anything that responds |
| **History scan** | One-time offer to scan your browsing history for localhost and LAN visits you've made before |
| **Port detection** | When you navigate to a new localhost port or LAN address, Portside notices and silently adds it if it's in the master list, or asks if unknown |
| **Remote master list** | 50+ known services with names and descriptions, fetched from GitHub daily — when a new service goes live on a known port, Portside adds it automatically with the right name and description |
| **Favicons** | Pulled automatically, with a fallback icon |
| **Categories** | Localhost · Network Nodes · Printers · IoT/SmartHome · Media · Computer/Mobile Clients |
| **Search & filter** | Filter by name, address, or category tab |
| **Descriptions** | Short note per entry — `<EDIT TO ADD INFO>` for anything auto-detected |
| **Editable list** | Add, rename, or remove entries from the options page |

## Usage

Click the toolbar icon to open the popup. The first time, Portside will probe your network and suggest adding your router, any printers it finds, and any localhost services from the built-in list that happen to be running.

After that, just browse normally — if you visit a local address Portside hasn't seen before, a banner appears in the popup offering to add it.

The gear icon opens the options page where you can manage the full list.

## Technical notes

- Manifest V3, vanilla HTML/CSS/JS, no build step, no external dependencies.
- Configuration is stored locally via `chrome.storage.local` — nothing leaves your machine.
- Status checks are plain `fetch()` with a 1-second timeout. A service behind auth that returns a non-2xx status on its root path will show offline even if running.
- Host permissions are broad (`http://*/*`, `https://*/*`) so arbitrary LAN addresses work without per-site prompts. Fine for personal/sideloaded use; a Web Store listing would likely require `optional_host_permissions` requested at runtime.

## License

Personal project — license TBD before any public release.
