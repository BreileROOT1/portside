importScripts("common.js");

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  if (!Array.isArray(data[STORAGE_KEY])) {
    await saveServices(structuredClone(DEFAULT_SERVICES));
  }
});
