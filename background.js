/**
 * GSA-Extractor v2.0 — Service Worker
 */

chrome.runtime.onInstalled.addListener(details => {
  console.log('[GSA Extractor v2.0] Extension installed:', details.reason);

  // Set default settings on first install
  if (details.reason === 'install') {
    chrome.storage.local.get('gsa_settings', result => {
      if (!result.gsa_settings) {
        chrome.storage.local.set({
          gsa_settings: { theme: 'midnight-glass' }
        });
      }
    });
  }
});
