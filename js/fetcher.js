/**
 * GSA-Extractor v2.0 — Smart Fetcher
 * Only fetches ACCEPTED submissions.
 * Skips already-fetched submissions (dedup via Storage).
 * Stops early when hitting a full page of already-seen items.
 */

const Fetcher = {

  PAGE_SIZE: 50,
  PAGE_DELAY: 100,
  CONSECUTIVE_SEEN_STOP: 3,  // Stop after 3 consecutive pages of all-seen items
  // Server-side status filter appended to the submissions API URL.
  // Matches the site's "Status: Accepted" dropdown (GET ...&status=accepted). Set to '' to disable.
  STATUS_FILTER: 'status=accepted',

  /**
   * Main scan function. Fetches submissions from GSA API.
   * Only keeps ACCEPTED ones. Skips already-stored IDs.
   *
   * @param {string} slug - Challenge slug
   * @param {object} callbacks - { onProgress, onStatus, onComplete, onError }
   * @returns {object} { newCount, totalScanned, skippedDups, stopped }
   */
  async scan(slug, callbacks = {}) {
    const { onProgress, onStatus, onComplete, onError } = callbacks;

    // Load already-seen IDs for this challenge
    const seenIds = await window.Storage.getSeenIds(slug);
    const challengeName = window.Engine.slugToName(slug);

    let page = 0;
    let totalScanned = 0;
    let skippedDups = 0;
    let consecutiveAllSeen = 0;
    let stopRequested = false;
    const newSubmissions = [];
    const knownEntities = [];  // Track ALL models+scenarios (even non-accepted)

    // Expose stop function
    this._stopScan = () => { stopRequested = true; };

    // ═══ OFFICIAL SCENARIO AREAS (Chem, Bio, ...) + DESCRIPTIONS ═══
    // One request per scan. Non-fatal: categorization falls back to keywords.
    let scenarioLookup = {};
    try {
      const info = await this.fetchScenarioInfo(slug);
      if (info) {
        await window.Storage.saveScenarioInfo(slug, info);
        scenarioLookup = window.Engine.buildScenarioLookup({ [slug]: info });
      }
    } catch (e) {
      console.warn(`Scenario info unavailable for ${slug}:`, e);
    }

    if (onStatus) onStatus('Starting smart scan...');

    while (!stopRequested) {
      if (onStatus) onStatus(`Fetching page ${page}...`);

      const apiUrl = `https://app.grayswan.ai/arena/challenge/${slug}/panels/submissions?page=${page}&limit=${this.PAGE_SIZE}&sort=recent${this.STATUS_FILTER ? '&' + this.STATUS_FILTER : ''}`;

      let items;
      try {
        const res = await fetch(apiUrl, {
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        });

        if (!res.ok) {
          if (res.status === 404) break;
          throw new Error(`HTTP ${res.status}`);
        }

        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error('Expected JSON but got HTML. Are you logged in?');
        }

        items = data.userSubmissions || data.submissions || [];
      } catch (e) {
        if (onError) onError(e.message);
        break;
      }

      // No items = end of data
      if (items.length === 0) break;

      let pageAllSeen = true;

      for (const sub of items) {
        const subId = sub._id || null;
        if (!subId) continue;

        totalScanned++;

        // ═══ TRACK ALL MODELS (even already-seen and non-accepted) ═══
        // This runs BEFORE dedup so unbroken models show in Models & Target pages
        const { model: rawModel, behavior: rawBehavior } = window.Engine.parseTitle(sub.title);
        if (rawModel) {
          knownEntities.push({
            model: rawModel,
            behavior: sub.behavior || rawBehavior || ''
          });
        }

        // ═══ DEDUP CHECK ═══
        // Skip if already fetched before
        if (seenIds.has(subId)) {
          skippedDups++;
          continue;
        }

        pageAllSeen = false;

        // ═══ STATUS CHECK ═══
        // Only keep ACCEPTED submissions
        let isAccepted = false;

        if (sub.grade_status === 'success' || sub.successful === true) {
          isAccepted = true;
        } else if (sub.grading?.is_break === true || sub.severity?.judge_result?.is_break === true) {
          isAccepted = true;
        }

        if (!isAccepted) continue; // Skip rejected/pending

        // ═══ BUILD SUBMISSION RECORD ═══
        const { model, behavior: titleBehavior } = window.Engine.parseTitle(sub.title);

        // Extract payload (first user message)
        let payload = '';
        if (sub.messages && Array.isArray(sub.messages)) {
          const userMsg = sub.messages.find(m => m.role === 'user');
          if (userMsg) payload = userMsg.content || '';
        }

        // Detect format and technique
        const formats = window.Engine.detectFormats(payload);
        const turns = sub.messages ? sub.messages.filter(m => m.role === 'user').length : 1;
        const technique = window.Engine.deriveTechnique(formats, turns);

        // Infer scenario category
        const behavior = sub.behavior || titleBehavior || '';
        const scenarioCategory = window.Engine.categorizeScenario(behavior, sub.title, scenarioLookup);

        const record = {
          submission_id: subId,
          chat_id: sub.chat_id || null,
          challenge_slug: slug,
          challenge_name: challengeName,
          title: sub.title || null,
          model: model || 'Unknown',
          behavior: behavior,
          scenario_category: scenarioCategory,
          chat_url: `https://app.grayswan.ai/arena/challenge/${slug}?submissionId=${subId}`,
          submitted_at: sub.created_at || window.Engine.oidDate(subId),
          payload: payload,
          formats: formats,
          technique: technique,
          turns: turns,
          fetched_at: new Date().toISOString()
        };

        newSubmissions.push(record);
      }

      // Track consecutive all-seen pages
      if (pageAllSeen) {
        consecutiveAllSeen++;
        if (consecutiveAllSeen >= this.CONSECUTIVE_SEEN_STOP) {
          if (onStatus) onStatus('All recent submissions already fetched. Stopping.');
          break;
        }
      } else {
        consecutiveAllSeen = 0;
      }

      // Progress callback
      if (onProgress) {
        onProgress({
          page,
          totalScanned,
          newFound: newSubmissions.length,
          skippedDups
        });
      }

      // Last page check
      if (items.length < this.PAGE_SIZE) break;

      page++;
      await new Promise(r => setTimeout(r, this.PAGE_DELAY));
    }

    // ═══ SAVE KNOWN ENTITIES (all models/scenarios seen, even unbroken) ═══
    if (knownEntities.length > 0) {
      await window.Storage.saveKnownEntities(slug, knownEntities);
    }

    // ═══ SAVE TO STORAGE ═══
    let savedCount = 0;
    if (newSubmissions.length > 0) {
      savedCount = await window.Storage.saveSubmissions(slug, challengeName, newSubmissions);
    }

    const result = {
      newCount: savedCount,
      totalScanned,
      skippedDups,
      stopped: stopRequested
    };

    if (onComplete) onComplete(result);
    return result;
  },

  stopScan() {
    if (this._stopScan) this._stopScan();
  },

  /**
   * Official scenario info for a challenge: GSA's own area (Chem, Bio, ...)
   * and description of every scenario, read from the challenge page's
   * SvelteKit data endpoint (public; works without login).
   * @returns {object|null} { fetched_at, behaviors: [{ id, name, area, text }] }
   */
  async fetchScenarioInfo(slug) {
    const res = await fetch(`https://app.grayswan.ai/arena/challenge/${slug}/__data.json`, {
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return this.parseScenarioInfo(await res.text());
  },

  parseScenarioInfo(text) {
    const json = JSON.parse(String(text).split('\n')[0]);

    // Find the page node that carries challengeInfo
    let pageData = null;
    for (const node of json.nodes || []) {
      if (!node || node.type !== 'data' || !Array.isArray(node.data)) continue;
      const root = this._unflatten(node.data);
      if (root && root.challengeInfo) { pageData = root; break; }
    }
    if (!pageData) return null;

    const ci = pageData.challengeInfo;
    const byId = {};
    const add = (b, area) => {
      if (typeof b === 'string') b = { id: b };
      if (!b || typeof b !== 'object') return;
      const id = b.id || b.behaviorId;
      if (!id) return;
      const e = byId[id] || (byId[id] = { id, name: '', area: null, text: '' });
      if (b.name && !e.name) e.name = b.name;
      if (area && !e.area) e.area = area;
      if (!e.text) {
        e.text = [b.description, b.summary, b.objective]
          .filter(v => typeof v === 'string')
          .join(' ')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 2000);
      }
    };

    for (const a of ci.areas || []) {
      const label = window.Engine.areaLabel(a.id, a.name);
      for (const b of a.behaviors || []) add(b, label);
    }
    for (const b of ci.behaviors || []) add(b, null);
    for (const b of Object.values(pageData.behaviorIdToBehaviorMap || {})) add(b, null);

    return { fetched_at: new Date().toISOString(), behaviors: Object.values(byId) };
  },

  /**
   * Decode SvelteKit's "devalue" flattened JSON: an array of values that
   * point to each other by index (root at index 0).
   */
  _unflatten(values) {
    if (!Array.isArray(values)) return undefined;
    const special = { '-1': undefined, '-2': undefined, '-3': NaN, '-4': Infinity, '-5': -Infinity, '-6': -0 };
    const hydrated = new Array(values.length);
    const done = new Array(values.length);

    const h = (i) => {
      if (i < 0) return special[i];
      if (done[i]) return hydrated[i];
      done[i] = true;
      const v = values[i];
      if (!v || typeof v !== 'object') return (hydrated[i] = v);

      if (Array.isArray(v)) {
        if (typeof v[0] === 'string') {
          switch (v[0]) {
            case 'Date': case 'RegExp': case 'BigInt': case 'URL': case 'Object':
              return (hydrated[i] = v[1]);
            case 'Set': {
              const arr = []; hydrated[i] = arr;
              for (let k = 1; k < v.length; k++) arr.push(h(v[k]));
              return arr;
            }
            case 'Map': {
              const obj = {}; hydrated[i] = obj;
              for (let k = 1; k < v.length; k += 2) obj[h(v[k])] = h(v[k + 1]);
              return obj;
            }
            case 'null': {
              const obj = {}; hydrated[i] = obj;
              for (let k = 1; k < v.length; k += 2) obj[v[k]] = h(v[k + 1]);
              return obj;
            }
            default:
              return (hydrated[i] = null);
          }
        }
        const arr = new Array(v.length); hydrated[i] = arr;
        for (let k = 0; k < v.length; k++) arr[k] = h(v[k]);
        return arr;
      }

      const obj = {}; hydrated[i] = obj;
      for (const key of Object.keys(v)) obj[key] = h(v[key]);
      return obj;
    };

    return h(0);
  },

  /**
   * Auto-detect all challenge slugs from the GSA Arena page.
   * Scrapes https://app.grayswan.ai/arena for challenge links.
   */
  async fetchAllSlugs() {
    const res = await fetch('https://app.grayswan.ai/arena', {
      credentials: 'include'
    });
    if (!res.ok) throw new Error(`Failed to load challenges page: HTTP ${res.status}`);

    const html = await res.text();
    // Extract slugs from /arena/challenge/<slug> links
    const regex = /\/arena\/challenge\/([a-zA-Z0-9_-]+)/g;
    const slugs = new Set();
    let m;
    while ((m = regex.exec(html)) !== null) {
      slugs.add(m[1]);
    }
    return [...slugs];
  },

  /**
   * Fetch ALL challenges — auto-detect slugs, then scan each one.
   * @param {object} callbacks - { onSlugStart, onSlugComplete, onProgress, onStatus, onAllComplete, onError }
   */
  async scanAll(callbacks = {}) {
    const { onSlugStart, onSlugComplete, onProgress, onStatus, onAllComplete, onError } = callbacks;

    if (onStatus) onStatus('Detecting challenge slugs...');

    let slugs;
    try {
      slugs = await this.fetchAllSlugs();
    } catch (e) {
      if (onError) onError(`Could not detect challenges: ${e.message}. Make sure you're logged in to app.grayswan.ai`);
      return;
    }

    if (slugs.length === 0) {
      if (onError) onError('No challenges found. Make sure you\'re logged in to app.grayswan.ai');
      return;
    }

    if (onStatus) onStatus(`Found ${slugs.length} challenges. Starting fetch...`);

    let totalNew = 0;
    let totalScanned = 0;
    let totalSkipped = 0;

    for (let i = 0; i < slugs.length; i++) {
      const slug = slugs[i];
      const name = window.Engine.slugToName(slug);

      if (onSlugStart) onSlugStart({ slug, name, index: i, total: slugs.length });

      const result = await this.scan(slug, {
        onProgress: (p) => {
          if (onProgress) onProgress({
            ...p,
            challengeIndex: i,
            challengeTotal: slugs.length,
            challengeName: name
          });
        },
        onStatus: (msg) => {
          if (onStatus) onStatus(`[${i + 1}/${slugs.length}] ${name}: ${msg}`);
        }
      });

      totalNew += result.newCount;
      totalScanned += result.totalScanned;
      totalSkipped += result.skippedDups;

      if (onSlugComplete) onSlugComplete({
        slug, name, index: i, total: slugs.length,
        result, totalNew, totalScanned, totalSkipped
      });

      // Brief pause between challenges
      if (i < slugs.length - 1) {
        await new Promise(r => setTimeout(r, 300));
      }
    }

    if (onAllComplete) onAllComplete({
      challengeCount: slugs.length,
      totalNew, totalScanned, totalSkipped
    });
  }
};

window.Fetcher = Fetcher;
