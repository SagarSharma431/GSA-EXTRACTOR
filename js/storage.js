/**
 * GSA-Extractor v2.0 — Storage Layer
 * Permanent cross-browser storage via chrome.storage.local
 * With built-in deduplication: never stores the same submission twice.
 *
 * Data schema:
 *   gsa_data: {
 *     [challengeSlug]: {
 *       name: "Human Readable Name",
 *       submissions: { [submission_id]: { ...submissionData } }
 *     }
 *   }
 *   gsa_seen_ids: { [challengeSlug]: [id1, id2, ...] }   ← fast lookup set
 *   gsa_settings: { theme: "midnight-glass", ... }
 *   gsa_scenario_info: { [challengeSlug]: { fetched_at, behaviors: [{ id, name, area, text }] } }
 *                      ← official GSA areas + descriptions, used for categories
 */

const Storage = {

  /* ─── Core Read/Write ─────────────────────────────────────────── */

  async getAll() {
    return new Promise(resolve => {
      chrome.storage.local.get(['gsa_data', 'gsa_seen_ids', 'gsa_settings'], result => {
        resolve({
          data: result.gsa_data || {},
          seenIds: result.gsa_seen_ids || {},
          settings: result.gsa_settings || { theme: 'midnight-glass' }
        });
      });
    });
  },

  async getData() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_data', r => resolve(r.gsa_data || {}));
    });
  },

  async getSeenIds(slug) {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_seen_ids', r => {
        const all = r.gsa_seen_ids || {};
        resolve(new Set(all[slug] || []));
      });
    });
  },

  async getSettings() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_settings', r => {
        resolve(r.gsa_settings || { theme: 'midnight-glass' });
      });
    });
  },

  /* ─── Save Submissions (with dedup) ───────────────────────────── */

  /**
   * Save new submissions for a challenge. Skips any submission_id already stored.
   * Returns count of newly added submissions.
   */
  async saveSubmissions(slug, challengeName, newSubmissions) {
    const { data, seenIds } = await this.getAll();

    // Initialize challenge bucket if needed
    if (!data[slug]) {
      data[slug] = { name: challengeName, submissions: {} };
    }

    const existingIds = new Set(seenIds[slug] || []);
    let addedCount = 0;

    for (const sub of newSubmissions) {
      const id = sub.submission_id;
      if (!id || existingIds.has(id)) continue; // ← DEDUP: skip if already seen

      data[slug].submissions[id] = sub;
      existingIds.add(id);
      addedCount++;
    }

    // Update seen IDs array
    if (!seenIds[slug]) seenIds[slug] = [];
    seenIds[slug] = [...existingIds];

    // Persist
    await new Promise(resolve => {
      chrome.storage.local.set({ gsa_data: data, gsa_seen_ids: seenIds }, resolve);
    });

    return addedCount;
  },

  /**
   * Check if a submission ID has already been fetched for a challenge.
   */
  async isAlreadyFetched(slug, submissionId) {
    const seen = await this.getSeenIds(slug);
    return seen.has(submissionId);
  },

  /* ─── Aggregated Data Access ──────────────────────────────────── */

  /**
   * Get all submissions across all challenges as a flat array.
   * Each entry enriched with computed fields (formats, technique, category).
   */
  async getAllSubmissions() {
    const data = await this.getData();
    const scenarioLookup = await this.getScenarioLookup();
    const all = [];

    for (const slug of Object.keys(data)) {
      const challenge = data[slug];
      const subs = challenge.submissions || {};
      for (const id of Object.keys(subs)) {
        const sub = { ...subs[id] };
        // Every break belongs to the challenge it is stored under (older records may lack these)
        if (!sub.challenge_slug) sub.challenge_slug = slug;
        if (!sub.challenge_name) sub.challenge_name = challenge.name || window.Engine.slugToName(slug);
        // Enrich with analysis
        if (!sub._formats) {
          sub._formats = window.Engine.detectFormats(sub.payload || '');
        }
        if (!sub._technique) {
          const turns = sub.messages ? sub.messages.length : 1;
          sub._technique = window.Engine.deriveTechnique(sub._formats, turns);
        }
        if (!sub._category) {
          // Recompute every time (official GSA area → name → description):
          // the scenario_category saved at fetch time can be stale.
          sub._category = window.Engine.categorizeScenario(sub.behavior, sub.title, scenarioLookup);
        }
        all.push(sub);
      }
    }

    return all;
  },

  /**
   * Get challenge list with submission counts.
   */
  async getChallenges() {
    const data = await this.getData();
    return Object.keys(data).map(slug => ({
      slug,
      name: data[slug].name || window.Engine.slugToName(slug),
      count: Object.keys(data[slug].submissions || {}).length
    }));
  },

  /* ─── Settings ────────────────────────────────────────────────── */

  async saveSettings(settings) {
    const current = await this.getSettings();
    const merged = { ...current, ...settings };
    return new Promise(resolve => {
      chrome.storage.local.set({ gsa_settings: merged }, resolve);
    });
  },

  /* ─── Data Management ─────────────────────────────────────────── */

  async clearAllData() {
    return new Promise(resolve => {
      chrome.storage.local.remove(['gsa_data', 'gsa_seen_ids', 'gsa_known_entities', 'gsa_scenario_info'], resolve);
    });
  },

  async clearChallenge(slug) {
    const { data, seenIds } = await this.getAll();
    delete data[slug];
    delete seenIds[slug];
    return new Promise(resolve => {
      chrome.storage.local.set({ gsa_data: data, gsa_seen_ids: seenIds }, resolve);
    });
  },

  async exportJSON() {
    const { data, settings } = await this.getAll();
    const extra = await new Promise(resolve => {
      chrome.storage.local.get(['gsa_scenario_info', 'gsa_known_entities'], resolve);
    });
    return JSON.stringify({
      exported_at: new Date().toISOString(),
      version: '2.0',
      settings,
      data,
      scenario_info: extra.gsa_scenario_info || {},
      known_entities: extra.gsa_known_entities || {}
    }, null, 2);
  },

  /**
   * Restore from a file made by exportJSON (or a bare gsa_data object).
   * Merges into what is already stored: existing submissions are kept,
   * only submission IDs not stored yet are added.
   * Returns { added, challenges }.
   */
  async importJSON(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('This file is not valid JSON.');
    }
    const incoming = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    const slugs = incoming && typeof incoming === 'object' && !Array.isArray(incoming)
      ? Object.keys(incoming).filter(s => incoming[s] && typeof incoming[s].submissions === 'object')
      : [];
    if (slugs.length === 0) {
      throw new Error('No GSA Extractor data found in this file.');
    }

    const { data, seenIds } = await this.getAll();
    let added = 0;

    for (const slug of slugs) {
      const bucket = incoming[slug];
      if (!data[slug]) {
        data[slug] = { name: bucket.name || window.Engine.slugToName(slug), submissions: {} };
      }
      const ids = new Set(seenIds[slug] || []);
      for (const [id, sub] of Object.entries(bucket.submissions)) {
        if (!id || ids.has(id) || data[slug].submissions[id]) continue;
        data[slug].submissions[id] = sub;
        ids.add(id);
        added++;
      }
      seenIds[slug] = [...ids];
    }

    // Scenario info: keep what is stored, fill in challenges that are missing
    const scenarioInfo = await this.getScenarioInfo();
    for (const [slug, info] of Object.entries(parsed.scenario_info || {})) {
      if (!scenarioInfo[slug] && info) scenarioInfo[slug] = info;
    }

    // Known models/scenarios: union of stored and imported
    const known = await new Promise(resolve => {
      chrome.storage.local.get('gsa_known_entities', r => resolve(r.gsa_known_entities || {}));
    });
    for (const [slug, k] of Object.entries(parsed.known_entities || {})) {
      const cur = known[slug] || { models: [], scenarios: [] };
      known[slug] = {
        models: [...new Set([...(cur.models || []), ...((k && k.models) || [])])],
        scenarios: [...new Set([...(cur.scenarios || []), ...((k && k.scenarios) || [])])]
      };
    }

    await new Promise(resolve => {
      chrome.storage.local.set({
        gsa_data: data,
        gsa_seen_ids: seenIds,
        gsa_scenario_info: scenarioInfo,
        gsa_known_entities: known
      }, resolve);
    });

    return { added, challenges: slugs.length };
  },

  /* ─── Scenario Info (official GSA areas + descriptions) ─────── */

  async getScenarioInfo() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_scenario_info', r => resolve(r.gsa_scenario_info || {}));
    });
  },

  async saveScenarioInfo(slug, info) {
    const all = await this.getScenarioInfo();
    all[slug] = info;
    return new Promise(resolve => {
      chrome.storage.local.set({ gsa_scenario_info: all }, resolve);
    });
  },

  /** Lookup across all challenges: scenario id/name → { area, text, ... } */
  async getScenarioLookup() {
    return window.Engine.buildScenarioLookup(await this.getScenarioInfo());
  },

  /* ─── Analyzed PDFs (one per challenge × category) ──────────── */
  //   gsa_pdfs: { [slug::category]: { slug, category, name, size, uploaded_at } }  ← small index
  //   gsa_pdf_data:<slug::category>: "data:application/pdf;base64,..."           ← the file itself
  // Kept until the user deletes them: Clear All Data and imports leave them alone.

  pdfKey(slug, category) {
    return `${slug}::${category}`;
  },

  async getPdfIndex() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_pdfs', r => resolve(r.gsa_pdfs || {}));
    });
  },

  /** Save (or replace) the PDF of a challenge category. file: { name, size, dataUrl } */
  async savePdf(slug, category, file) {
    const key = this.pdfKey(slug, category);
    const index = await this.getPdfIndex();
    index[key] = { slug, category, name: file.name, size: file.size, uploaded_at: new Date().toISOString() };
    return new Promise((resolve, reject) => {
      chrome.storage.local.set({ [`gsa_pdf_data:${key}`]: file.dataUrl, gsa_pdfs: index }, () => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(index[key]);
      });
    });
  },

  /** The saved PDF as a data URL, or null */
  async getPdfData(slug, category) {
    const dataKey = `gsa_pdf_data:${this.pdfKey(slug, category)}`;
    return new Promise(resolve => {
      chrome.storage.local.get(dataKey, r => resolve(r[dataKey] || null));
    });
  },

  async deletePdf(slug, category) {
    const key = this.pdfKey(slug, category);
    const index = await this.getPdfIndex();
    delete index[key];
    await new Promise(resolve => chrome.storage.local.remove(`gsa_pdf_data:${key}`, resolve));
    return new Promise(resolve => chrome.storage.local.set({ gsa_pdfs: index }, resolve));
  },

  /* ─── Known Entities (all models/scenarios, even unbroken) ──── */

  /**
   * Save known model×scenario pairs from ALL scanned submissions.
   * This includes models from rejected/non-accepted submissions,
   * so we can show unbroken models in Models & Target pages.
   */
  async saveKnownEntities(slug, entities) {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_known_entities', r => {
        const known = r.gsa_known_entities || {};
        if (!known[slug]) known[slug] = { models: [], scenarios: [] };

        const modelSet = new Set(known[slug].models || []);
        const scenarioSet = new Set(known[slug].scenarios || []);

        for (const e of entities) {
          if (e.model) modelSet.add(e.model);
          if (e.behavior) scenarioSet.add(e.behavior);
        }

        known[slug] = {
          models: [...modelSet],
          scenarios: [...scenarioSet]
        };

        chrome.storage.local.set({ gsa_known_entities: known }, resolve);
      });
    });
  },

  /** Known models/scenarios kept per challenge: { [slug]: { models: [...], scenarios: [...] } } */
  async getKnownEntitiesBySlug() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_known_entities', r => resolve(r.gsa_known_entities || {}));
    });
  },

  /**
   * Get all known models and scenarios across all challenges.
   * Returns { models: [...], scenarios: [...] }
   */
  async getAllKnownEntities() {
    return new Promise(resolve => {
      chrome.storage.local.get('gsa_known_entities', r => {
        const known = r.gsa_known_entities || {};
        const allModels = new Set();
        const allScenarios = new Set();

        for (const slug of Object.keys(known)) {
          for (const m of (known[slug].models || [])) allModels.add(m);
          for (const s of (known[slug].scenarios || [])) allScenarios.add(s);
        }

        resolve({
          models: [...allModels],
          scenarios: [...allScenarios]
        });
      });
    });
  },

  async getStorageUsage() {
    return new Promise(resolve => {
      chrome.storage.local.getBytesInUse(null, bytes => {
        // Check manifest for unlimitedStorage permission
        const manifest = chrome.runtime.getManifest();
        const hasUnlimited = (manifest.permissions || []).includes('unlimitedStorage');
        const quota = hasUnlimited ? Infinity : (chrome.storage.local.QUOTA_BYTES || 5242880);
        resolve({
          used: bytes,
          total: quota,
          percentage: hasUnlimited ? 0 : ((bytes / quota) * 100).toFixed(1),
          unlimited: hasUnlimited
        });
      });
    });
  }
};

window.Storage = Storage;
