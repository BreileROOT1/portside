# Portside

A one-click launcher and status dashboard for your local dev services and LAN devices — localhost apps, printers, smart-home gear, your router, whatever you've got running.

## Features

- **One click to open** - click any entry to jump straight to it (new tab, or focuses an existing tab already on that origin)
- **Live status** - green/red dot per entry, rechecked every 30 seconds while the popup is open
- **Favicons** - pulled automatically from each service, with a generic fallback icon
- **Color coding** - localhost entries share one consistent color; every other host gets its own distinct, stable color (or set your own per entry)
- **Categories** - tag entries as Localhost, Network Nodes, Printers, IoT/SmartHome, Media, or Computer/Mobile Clients, and filter the list with the tab bar
- **Search** - filter by name or address when the list gets long
- **Descriptions** - a short note per entry (e.g. "Runs open-weight AI models") so you remember what each one actually is
- **Sorting** - localhost entries always float to the top (even offline); online status breaks ties within each group
- **Editable list** - add, rename, or remove entries from the options page; nothing is hardcoded

## Install (unpacked / developer mode)

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this folder
5. Pin Portside to the toolbar

## Usage

- Click the toolbar icon to see your services.
- Click the gear icon (or "Add services" if the list is empty) to open the options page.
- Add a service: name, full URL (works with `localhost`, `127.0.0.1`, or any LAN address like `192.168.1.1` or `printer.local`), an optional description, and a category.
- Click a tab at the top of the popup to filter by category, or use the search box to filter by text.

## Technical notes

- Manifest V3, vanilla HTML/CSS/JS, no build step, no external dependencies.
- Configuration is stored locally via `chrome.storage.local` - nothing leaves your machine.
- Status checks are a plain `fetch()` with a 1-second timeout; a service behind auth that returns a non-2xx status on its root path will show as offline even if it's actually running.
- Host permissions are intentionally broad (`http://*/*`, `https://*/*`) so arbitrary LAN addresses work without per-site prompts. This is fine for personal/unpacked use; a public Chrome Web Store listing would likely need this tightened (e.g. `optional_host_permissions` requested at runtime) to pass review smoothly.

## License

Personal project - license TBD before any public release.
