/**
 * GSA-Extractor v2.0 — Popup Launcher
 * Small popup that shows stats and opens the dashboard in a new tab.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Load stats
  try {
    const result = await chrome.storage.local.get('gsa_data');
    const data = result.gsa_data || {};
    const slugs = Object.keys(data);
    let totalBreaks = 0;
    for (const slug of slugs) {
      totalBreaks += Object.keys(data[slug].submissions || {}).length;
    }
    document.getElementById('break-count').textContent = totalBreaks;
    document.getElementById('challenge-count').textContent = slugs.length;
  } catch {
    document.getElementById('break-count').textContent = '0';
    document.getElementById('challenge-count').textContent = '0';
  }

  // Open dashboard
  document.getElementById('open-dashboard').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
    window.close();
  });
});
