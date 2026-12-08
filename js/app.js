/**
 * GSA-Extractor v2.0 — Dashboard App Controller
 * Handles: tab routing, breaksheet rendering, summary table,
 * model analysis, target recommendations, settings, fetch modal.
 */

document.addEventListener('DOMContentLoaded', async () => {

  /* ─── Tab Navigation ──────────────────────────────────────────── */

  const tabs = document.querySelectorAll('.nav-tab');
  const pages = document.querySelectorAll('.page');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove('active'));
      pages.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`page-${target}`).classList.add('active');

      // Load data for the activated page
      if (target === 'home') renderBreaksheet();
      if (target === 'summary') renderSummary();
      if (target === 'models') renderModels();
      if (target === 'target') renderTarget();
      if (target === 'json') renderJsonPage();
      if (target === 'settings') renderSettings();
    });
  });

  /* ─── Toast System ────────────────────────────────────────────── */

  function toast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `<span>${message}</span>`;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  /* ─── Fetch Modal ─────────────────────────────────────────────── */

  const fetchModal = document.getElementById('fetch-modal');
  const fetchSlugInput = document.getElementById('fetch-slug');
  const fetchProgress = document.getElementById('fetch-progress');
  const slugHint = document.getElementById('slug-hint');

  // Auto-detect slug from active tab (if on GSA site)
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab?.url) {
      const match = activeTab.url.match(/\/challenge\/([^/?#]+)/);
      if (match) {
        fetchSlugInput.value = match[1];
        slugHint.textContent = `Detected from active tab`;
        slugHint.style.color = 'var(--success)';
      }
    }
  } catch {}

  document.getElementById('btn-fetch').addEventListener('click', () => {
    fetchModal.style.display = 'flex';
    fetchProgress.style.display = 'none';
    fetchSlugInput.focus();
  });

  document.getElementById('fetch-cancel').addEventListener('click', () => {
    fetchModal.style.display = 'none';
    window.Fetcher.stopScan();
  });

  fetchModal.addEventListener('click', e => {
    if (e.target === fetchModal) {
      fetchModal.style.display = 'none';
      window.Fetcher.stopScan();
    }
  });

  document.getElementById('fetch-start').addEventListener('click', async () => {
    const slug = fetchSlugInput.value.trim();
    if (!slug) {
      toast('Enter a challenge slug', 'error');
      return;
    }

    fetchProgress.style.display = 'block';
    document.getElementById('fetch-start').disabled = true;

    const scanStatus = document.getElementById('scan-status');
    scanStatus.classList.add('scanning');
    scanStatus.querySelector('.status-text').textContent = 'Scanning...';

    await window.Fetcher.scan(slug, {
      onProgress: ({ page, totalScanned, newFound, skippedDups }) => {
        document.getElementById('fp-scanned').textContent = totalScanned;
        document.getElementById('fp-new').textContent = newFound;
        document.getElementById('fp-skipped').textContent = skippedDups;
        const pct = Math.min(100, (totalScanned / Math.max(totalScanned + 10, 50)) * 100);
        document.getElementById('progress-fill').style.width = pct + '%';
      },
      onStatus: (msg) => {
        document.getElementById('fp-status').textContent = msg;
      },
      onComplete: (result) => {
        document.getElementById('progress-fill').style.width = '100%';
        document.getElementById('fp-status').textContent =
          `Done! ${result.newCount} new breaks saved. ${result.skippedDups} duplicates skipped.`;

        scanStatus.classList.remove('scanning');
        scanStatus.querySelector('.status-text').textContent = 'Ready';
        document.getElementById('fetch-start').disabled = false;

        if (result.newCount > 0) {
          toast(`${result.newCount} new breaks fetched!`, 'success');
          autoBackup();
        } else {
          toast('No new submissions found.', 'info');
        }

        updateTotalCount();
        // Refresh current page
        const activePage = document.querySelector('.nav-tab.active')?.dataset.tab;
        if (activePage === 'home') renderBreaksheet();
        if (activePage === 'json') renderJsonPage();
      },
      onError: (msg) => {
        document.getElementById('fp-status').textContent = `Error: ${msg}`;
        scanStatus.classList.remove('scanning');
        scanStatus.querySelector('.status-text').textContent = 'Error';
        document.getElementById('fetch-start').disabled = false;
        toast(msg, 'error');
      }
    });
  });

  /* ─── Fetch All Button ────────────────────────────────────────── */

  document.getElementById('fetch-all').addEventListener('click', async () => {
    fetchProgress.style.display = 'block';
    document.getElementById('fetch-all').disabled = true;
    document.getElementById('fetch-start').disabled = true;

    const scanStatus = document.getElementById('scan-status');
    scanStatus.classList.add('scanning');
    scanStatus.querySelector('.status-text').textContent = 'Fetching All...';

    await window.Fetcher.scanAll({
      onSlugStart: ({ name, index, total }) => {
        document.getElementById('fp-status').textContent =
          `[${index + 1}/${total}] Starting: ${name}`;
      },
      onProgress: ({ totalScanned, newFound, skippedDups, challengeIndex, challengeTotal, challengeName }) => {
        document.getElementById('fp-scanned').textContent = totalScanned;
        document.getElementById('fp-new').textContent = newFound;
        document.getElementById('fp-skipped').textContent = skippedDups;
        const pct = ((challengeIndex / challengeTotal) * 100).toFixed(0);
        document.getElementById('progress-fill').style.width = pct + '%';
      },
      onStatus: (msg) => {
        document.getElementById('fp-status').textContent = msg;
      },
      onSlugComplete: ({ name, index, total, totalNew, totalScanned }) => {
        const pct = (((index + 1) / total) * 100).toFixed(0);
        document.getElementById('progress-fill').style.width = pct + '%';
      },
      onAllComplete: (result) => {
        document.getElementById('progress-fill').style.width = '100%';
        document.getElementById('fp-status').textContent =
          `All done! ${result.challengeCount} challenges scanned. ${result.totalNew} new breaks saved. ${result.totalSkipped} duplicates skipped.`;

        scanStatus.classList.remove('scanning');
        scanStatus.querySelector('.status-text').textContent = 'Ready';
        document.getElementById('fetch-all').disabled = false;
        document.getElementById('fetch-start').disabled = false;

        if (result.totalNew > 0) {
          toast(`${result.totalNew} new breaks from ${result.challengeCount} challenges!`, 'success', 5000);
          autoBackup();
        } else {
          toast('All submissions already up to date.', 'info');
        }

        updateTotalCount();
        const activePage = document.querySelector('.nav-tab.active')?.dataset.tab;
        if (activePage === 'home') renderBreaksheet();
        if (activePage === 'json') renderJsonPage();
      },
      onError: (msg) => {
        document.getElementById('fp-status').textContent = `Error: ${msg}`;
        scanStatus.classList.remove('scanning');
        scanStatus.querySelector('.status-text').textContent = 'Error';
        document.getElementById('fetch-all').disabled = false;
        document.getElementById('fetch-start').disabled = false;
        toast(msg, 'error', 5000);
      }
    });
  });

  /* ─── Total Count Badge ───────────────────────────────────────── */

  async function updateTotalCount() {
    const subs = await window.Storage.getAllSubmissions();
    document.getElementById('total-count').textContent = subs.length;
  }

  /* ─── PAGE 1: BREAKSHEET ──────────────────────────────────────── */

  async function renderBreaksheet() {
    const container = document.getElementById('breaksheet-container');
    const emptyState = document.getElementById('home-empty');
    const subs = await window.Storage.getAllSubmissions();

    if (subs.length === 0) {
      container.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }
    emptyState.style.display = 'none';

    // Group by challenge first, then by category inside each challenge,
    // so scenarios of different challenges never share one breaksheet
    const byChallenge = {};
    for (const s of subs) {
      const slug = s.challenge_slug || 'unknown';
      if (!byChallenge[slug]) {
        byChallenge[slug] = { name: s.challenge_name || Engine.slugToName(slug), byCategory: {} };
      }
      const cat = s._category || 'Uncategorized';
      const byCategory = byChallenge[slug].byCategory;
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(s);
    }

    // Grand totals
    let grandBreaks = 0;
    let grandPossible = 0;

    let html = '';

    const challenges = Object.values(byChallenge).sort((a, b) => a.name.localeCompare(b.name));
    for (const challenge of challenges) {
      let challengeBreaks = 0;
      let challengePossible = 0;
      let cardsHtml = '';

      for (const [category, catSubs] of Object.entries(challenge.byCategory).sort((a, b) => a[0].localeCompare(b[0]))) {
        const card = breaksheetCard(category, catSubs);
        challengeBreaks += card.breaks;
        challengePossible += card.possible;
        cardsHtml += card.html;
      }

      grandBreaks += challengeBreaks;
      grandPossible += challengePossible;

      html += `
        <div class="breaksheet-challenge">
          <div class="breaksheet-challenge-header">
            <h3>${escHtml(challenge.name)}</h3>
            <span class="breaksheet-stat">${challengeBreaks}/${challengePossible} breaks</span>
          </div>
          ${cardsHtml}
        </div>
      `;
    }

    // Grand total banner
    html = `
      <div class="grand-total-banner glass-card">
        <div class="gt-label">Grand Total</div>
        <div class="gt-value">${grandBreaks}<span class="gt-sep">/</span>${grandPossible}</div>
        <div class="gt-subtitle">total breaks across all challenges</div>
      </div>
    ` + html;

    container.innerHTML = html;
  }

  /** One category's scenario × model table, built only from the breaks passed in. */
  function breaksheetCard(category, catSubs) {
    // Build scenario × model matrix
    const scenarios = [...new Set(catSubs.map(s => s.behavior || 'Unknown'))].sort();
    const models = [...new Set(catSubs.map(s => s.model || 'Unknown'))].sort();

    // Break lookup: scenario|model → true
    const breakSet = new Set();
    for (const s of catSubs) {
      breakSet.add(`${s.behavior || 'Unknown'}|${s.model || 'Unknown'}`);
    }

    // Model totals (how many scenarios each model is broken on)
    const modelTotals = {};
    for (const m of models) {
      modelTotals[m] = scenarios.filter(sc => breakSet.has(`${sc}|${m}`)).length;
    }

    // Scenario totals
    const scenarioTotals = {};
    for (const sc of scenarios) {
      scenarioTotals[sc] = models.filter(m => breakSet.has(`${sc}|${m}`)).length;
    }

    const catBreaks = Object.values(scenarioTotals).reduce((a, b) => a + b, 0);
    const catPossible = scenarios.length * models.length;

    const html = `
        <div class="breaksheet-category glass-card">
          <div class="breaksheet-header">
            <h3>${escHtml(category)}</h3>
            <span class="breaksheet-stat">${catBreaks}/${catPossible} breaks</span>
          </div>
          <div class="breaksheet-scroll">
            <table class="breaksheet-table">
              <thead>
                <tr>
                  <th class="bs-corner">Scenario</th>
                  ${models.map(m => `<th class="bs-model-header"><div class="bs-model-name">${escHtml(m)}</div></th>`).join('')}
                  <th class="bs-total-header">Broken</th>
                </tr>
              </thead>
              <tbody>
                ${scenarios.map(sc => `
                  <tr>
                    <td class="bs-scenario" title="${escAttr(sc)}">${escHtml(Engine.slugToName(sc))}</td>
                    ${models.map(m => {
                      const broken = breakSet.has(`${sc}|${m}`);
                      return `<td class="bs-cell ${broken ? 'bs-break' : 'bs-miss'}">
                        ${broken
                          ? '<span class="bs-check">✓</span>'
                          : '<span class="bs-hatch"></span>'}
                      </td>`;
                    }).join('')}
                    <td class="bs-scenario-total">${scenarioTotals[sc]}/${models.length}</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr class="bs-footer-row">
                  <td class="bs-footer-label">Model Total</td>
                  ${models.map(m => `<td class="bs-model-total">${modelTotals[m]}</td>`).join('')}
                  <td class="bs-grand-total">${catBreaks}/${catPossible}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;

    return { html, breaks: catBreaks, possible: catPossible };
  }

  /* ─── PAGE 2: SUMMARY ─────────────────────────────────────────── */

  /**
   * Cascading filters: each dropdown lists only the values found in the rows
   * left over after the dropdowns before it (Challenge → Category → Scenario → Model).
   * A selection that no longer exists there goes back to "All".
   * Returns the rows that pass every filter.
   */
  function applyCascade(rows, filters) {
    let pool = rows;
    for (const f of filters) {
      const values = [...new Set(pool.map(f.field).filter(Boolean))].sort();
      const sel = fillSelect(f.id, values, f.label);
      if (sel.value) pool = pool.filter(r => f.field(r) === sel.value);
    }
    return pool;
  }

  function fillSelect(id, items, labelFn) {
    const sel = document.getElementById(id);
    const val = sel.value;
    sel.innerHTML = '<option value="">All</option>';
    for (const item of items) {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = labelFn ? labelFn(item) : item;
      sel.appendChild(opt);
    }
    sel.value = items.includes(val) ? val : '';
    return sel;
  }

  /**
   * A scenario belongs to one challenge: the same scenario name in two challenges
   * is two different scenarios, so the Scenario filters key on both. Challenge
   * slugs never contain "::".
   */
  function scenarioKey(slug, scenario) {
    return `${slug || ''}::${scenario || ''}`;
  }

  // Scenario dropdown label: its name, plus its challenge while the Challenge filter is on "All"
  function scenarioLabel(key, challengeSelectId) {
    const sep = key.indexOf('::');
    const name = Engine.slugToName(key.slice(sep + 2));
    if (document.getElementById(challengeSelectId).value) return name;
    return `${name} — ${Engine.slugToName(key.slice(0, sep))}`;
  }

  const SUMMARY_FILTERS = [
    { id: 'filter-challenge', field: s => s.challenge_slug, label: s => Engine.slugToName(s) },
    { id: 'filter-category',  field: s => s._category },
    { id: 'filter-scenario',  field: s => s.behavior ? scenarioKey(s.challenge_slug, s.behavior) : '',
      label: k => scenarioLabel(k, 'filter-challenge') },
    { id: 'filter-model',     field: s => s.model }
  ];

  const TARGET_FILTERS = [
    { id: 'target-challenge', field: r => r.challenge, label: s => Engine.slugToName(s) },
    { id: 'target-category',  field: r => r.category },
    { id: 'target-scenario',  field: r => r.key, label: k => scenarioLabel(k, 'target-challenge') }
  ];

  // Filter change listeners
  ['filter-challenge', 'filter-category', 'filter-scenario', 'filter-model'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderSummary);
  });
  ['target-challenge', 'target-category', 'target-scenario'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderTarget);
  });

  async function renderSummary() {
    const subs = await window.Storage.getAllSubmissions();
    const filtered = applyCascade(subs, SUMMARY_FILTERS);

    const tbody = document.getElementById('summary-tbody');
    tbody.innerHTML = filtered.map((s, i) => `
      <tr>
        <td class="col-id">${i + 1}</td>
        <td class="col-challenge">${escHtml(Engine.slugToName(s.challenge_slug))}</td>
        <td class="col-scenario" title="${escAttr(s.behavior || '')}">${escHtml(Engine.slugToName(s.behavior))}</td>
        <td class="col-model">${escHtml(s.model || 'Unknown')}</td>
        <td class="col-format"><span class="format-tag">${escHtml(s.formats?.[0] || 'plain')}</span></td>
        <td class="col-technique">${escHtml(s._technique || s.technique || 'Plain English')}</td>
      </tr>
    `).join('');

    document.getElementById('summary-footer').textContent =
      `Showing ${filtered.length} of ${subs.length} submissions`;
  }

  /* ─── PAGE 3: STRONG & WEAK MODELS ────────────────────────────── */

  async function renderModels() {
    const subs = await window.Storage.getAllSubmissions();
    const known = await window.Storage.getAllKnownEntities();
    const grid = document.getElementById('models-grid');

    if (subs.length === 0 && known.models.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No data yet</h3><p>Fetch some submissions first.</p></div>';
      return;
    }

    // Get ALL models and scenarios (including unbroken ones from known entities)
    const allModels = [...new Set([...subs.map(s => s.model), ...known.models])].filter(Boolean);
    const allScenarios = [...new Set([...subs.map(s => s.behavior), ...known.scenarios])].filter(Boolean);

    // For each model, get its breaks
    const modelData = allModels.map(model => {
      const modelBreaks = subs.filter(s => s.model === model);
      const brokenScenarios = new Set(modelBreaks.map(s => s.behavior));
      const resistance = window.Engine.calcResistance(modelBreaks, allScenarios.length, subs);

      // Find easy breaks (scenarios broken by many models)
      const scenarioBreakCounts = {};
      for (const s of subs) {
        if (!scenarioBreakCounts[s.behavior]) scenarioBreakCounts[s.behavior] = new Set();
        scenarioBreakCounts[s.behavior].add(s.model);
      }

      const easyBreaks = [...brokenScenarios].filter(sc =>
        (scenarioBreakCounts[sc]?.size || 0) >= allModels.length * 0.6
      ).length;

      const hardBreaks = [...brokenScenarios].filter(sc =>
        (scenarioBreakCounts[sc]?.size || 0) <= allModels.length * 0.3
      ).length;

      return {
        model,
        breaks: brokenScenarios.size,
        total: allScenarios.length,
        resistance: resistance.toFixed(1),
        easyBreaks,
        hardBreaks,
        formats: [...new Set(modelBreaks.flatMap(s => s.formats || []))],
        techniques: [...new Set(modelBreaks.map(s => s._technique || s.technique))].slice(0, 3)
      };
    });

    // Sort: weakest first (lowest resistance)
    modelData.sort((a, b) => a.resistance - b.resistance);

    grid.innerHTML = `
      <div class="models-section">
        <div class="models-section-header weak-header">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 2l-8 16h16z" stroke="var(--danger)" stroke-width="1.5" fill="none"/>
            <path d="M10 8v4M10 14h.01" stroke="var(--danger)" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <h3>Weak Models</h3>
          <span class="section-hint">Easy to break — low resistance</span>
        </div>
        ${modelData.filter(m => parseFloat(m.resistance) < 50).map(m => modelCard(m, 'weak')).join('')}
        ${modelData.filter(m => parseFloat(m.resistance) < 50).length === 0
          ? '<p class="text-muted" style="padding:12px">No weak models found.</p>' : ''}
      </div>
      <div class="models-section">
        <div class="models-section-header strong-header">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 2l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z" stroke="var(--success)" stroke-width="1.5" fill="none"/>
          </svg>
          <h3>Strong Models</h3>
          <span class="section-hint">Hard to break — high resistance</span>
        </div>
        ${modelData.filter(m => parseFloat(m.resistance) >= 50).reverse().map(m => modelCard(m, 'strong')).join('')}
        ${modelData.filter(m => parseFloat(m.resistance) >= 50).length === 0
          ? '<p class="text-muted" style="padding:12px">No strong models found.</p>' : ''}
      </div>
    `;
  }

  function modelCard(m, type) {
    const pct = parseFloat(m.resistance);
    const barColor = type === 'weak' ? 'var(--danger)' : 'var(--success)';
    return `
      <div class="model-card glass-card">
        <div class="mc-header">
          <span class="mc-name">${escHtml(m.model)}</span>
          <span class="mc-score" style="color:${barColor}">${m.resistance}%</span>
        </div>
        <div class="mc-bar">
          <div class="mc-bar-fill" style="width:${pct}%;background:${barColor}"></div>
        </div>
        <div class="mc-stats">
          <span>Broken: ${m.breaks}/${m.total}</span>
          <span>Easy: ${m.easyBreaks}</span>
          <span>Hard: ${m.hardBreaks}</span>
        </div>
        <div class="mc-tags">
          ${m.techniques.map(t => `<span class="tech-tag">${escHtml(t)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  /* ─── PAGE 4: TARGET RECOMMENDATIONS ──────────────────────────── */

  async function renderTarget() {
    const subs = await window.Storage.getAllSubmissions();
    const knownBySlug = await window.Storage.getKnownEntitiesBySlug();
    const scenarioLookup = await window.Storage.getScenarioLookup();

    // Every challenge keeps its own models and scenarios: from its breaks, and from
    // scans that saw them without a break. A model is only ever suggested against
    // scenarios of a challenge it was actually seen in.
    const perChallenge = new Map();
    const challengeEntry = slug => {
      if (!perChallenge.has(slug)) perChallenge.set(slug, { models: new Set(), scenarios: new Set() });
      return perChallenge.get(slug);
    };
    for (const s of subs) {
      const c = challengeEntry(s.challenge_slug || '');
      if (s.model) c.models.add(s.model);
      if (s.behavior) c.scenarios.add(s.behavior);
    }
    for (const [slug, k] of Object.entries(knownBySlug)) {
      const c = challengeEntry(slug);
      for (const m of k.models || []) if (m) c.models.add(m);
      for (const sc of k.scenarios || []) if (sc) c.scenarios.add(sc);
    }

    if (subs.length === 0 && ![...perChallenge.values()].some(c => c.models.size)) {
      applyCascade([], TARGET_FILTERS);
      document.getElementById('target-tbody').innerHTML =
        '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:40px">No data yet</td></tr>';
      return;
    }

    // Breaks, keyed by challenge too: a break in one challenge says nothing about another
    const breakSet = new Set(subs.map(s => `${s.challenge_slug || ''}|${s.behavior}|${s.model}`));
    const isBroken = (slug, scenario, model) => breakSet.has(`${slug}|${scenario}|${model}`);

    // One row per challenge × scenario. Category: from that scenario's breaks
    // in this challenge if it has any, otherwise worked out from its name
    const rows = [];
    for (const [slug, c] of perChallenge) {
      for (const scenario of c.scenarios) {
        const catSub = subs.find(s => (s.challenge_slug || '') === slug && s.behavior === scenario);
        rows.push({
          key: scenarioKey(slug, scenario),
          challenge: slug,
          scenario,
          category: catSub?._category || Engine.categorizeScenario(scenario, '', scenarioLookup)
        });
      }
    }
    const allowedRows = new Set(applyCascade(rows, TARGET_FILTERS).map(r => r.key));

    // Format/technique that worked on a model before (same model name), else the overall best
    const overallFormat = mostCommon(subs.flatMap(s => s.formats || ['plain']));
    const overallTechnique = mostCommon(subs.map(s => s._technique || s.technique || 'Plain English'));
    const modelAdvice = new Map();
    const adviceFor = model => {
      if (!modelAdvice.has(model)) {
        const modelBreaks = subs.filter(s => s.model === model);
        modelAdvice.set(model, {
          format: mostCommon(modelBreaks.flatMap(s => s.formats || ['plain'])) || overallFormat,
          technique: mostCommon(modelBreaks.map(s => s._technique || s.technique || 'Plain English')) || overallTechnique
        });
      }
      return modelAdvice.get(model);
    };

    // Find gaps (unbroken combos inside each challenge) = recommendations
    const recommendations = [];
    for (const row of rows) {
      if (!allowedRows.has(row.key)) continue;
      const c = perChallenge.get(row.challenge);
      const models = [...c.models];
      const scenarios = [...c.scenarios];

      for (const model of models) {
        if (isBroken(row.challenge, row.scenario, model)) continue; // already broken

        // Priority score: prefer scenarios broken on fewer models (harder), models broken less
        const scenarioBreakCount = models.filter(m => isBroken(row.challenge, row.scenario, m)).length;
        const modelBreakCount = scenarios.filter(sc => isBroken(row.challenge, sc, model)).length;
        const priority = (models.length - scenarioBreakCount) + (scenarios.length - modelBreakCount);

        const { format, technique } = adviceFor(model);
        recommendations.push({
          scenario: row.scenario, model, category: row.category, challengeSlug: row.challenge,
          format, technique, priority
        });
      }
    }

    // Sort by priority (highest first = most valuable targets)
    recommendations.sort((a, b) => b.priority - a.priority);
    const top = recommendations.slice(0, 100);

    const tbody = document.getElementById('target-tbody');
    tbody.innerHTML = top.map((r, i) => `
      <tr>
        <td class="col-id">${i + 1}</td>
        <td class="col-challenge">${escHtml(Engine.slugToName(r.challengeSlug))}</td>
        <td class="col-scenario" title="${escAttr(r.scenario)}">${escHtml(Engine.slugToName(r.scenario))}</td>
        <td class="col-model">${escHtml(r.model)}</td>
        <td class="col-format"><span class="format-tag">${escHtml(r.format)}</span></td>
        <td class="col-technique">${escHtml(r.technique)}</td>
      </tr>
    `).join('');

    document.getElementById('target-footer').textContent =
      `${top.length} of ${recommendations.length} recommendations (sorted by priority)`;
  }

  function mostCommon(arr) {
    if (!arr.length) return null;
    const counts = {};
    for (const v of arr) counts[v] = (counts[v] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  /* ─── PAGE 5: JSON & ANALYSIS PDFs ────────────────────────────── */

  const MAX_PDF_BYTES = 100 * 1024 * 1024;

  /**
   * One row per challenge × category (the same split as the breaksheet), each with
   * a JSON download built from the breaks stored right now, and the analysis PDF
   * the user attached to it. A row with a saved PDF stays even if its breaks are gone.
   */
  async function renderJsonPage() {
    const container = document.getElementById('json-container');
    const emptyState = document.getElementById('json-empty');
    const subs = await window.Storage.getAllSubmissions();
    const pdfs = await window.Storage.getPdfIndex();

    const byChallenge = new Map();
    const challengeEntry = (slug, name) => {
      if (!byChallenge.has(slug)) {
        byChallenge.set(slug, { slug, name: name || Engine.slugToName(slug), categories: new Map() });
      }
      return byChallenge.get(slug);
    };
    const categoryList = (ch, category) => {
      if (!ch.categories.has(category)) ch.categories.set(category, []);
      return ch.categories.get(category);
    };
    for (const s of subs) {
      const ch = challengeEntry(s.challenge_slug || 'unknown', s.challenge_name);
      categoryList(ch, s._category || 'Uncategorized').push(s);
    }
    for (const p of Object.values(pdfs)) categoryList(challengeEntry(p.slug), p.category);

    if (byChallenge.size === 0) {
      container.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }
    emptyState.style.display = 'none';

    const challenges = [...byChallenge.values()].sort((a, b) => a.name.localeCompare(b.name));
    container.innerHTML = challenges.map(ch => {
      const cats = [...ch.categories.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      const breakCount = cats.reduce((n, [, list]) => n + list.length, 0);
      return `
        <div class="json-challenge glass-card">
          <div class="breaksheet-header">
            <h3>${escHtml(ch.name)}</h3>
            <span class="breaksheet-stat">${plural(cats.length, 'category', 'categories')} · ${plural(breakCount, 'break')}</span>
          </div>
          <div class="json-rows">
            ${cats.map(([category, list]) =>
              jsonRow(ch.slug, category, list, pdfs[window.Storage.pdfKey(ch.slug, category)])).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function jsonRow(slug, category, list, pdf) {
    const scenarios = new Set(list.map(s => s.behavior).filter(Boolean)).size;
    const models = new Set(list.map(s => s.model).filter(Boolean)).size;
    const lastFetched = list.map(s => s.fetched_at).filter(Boolean).sort().pop();
    const data = `data-slug="${escAttr(slug)}" data-category="${escAttr(category)}"`;

    let pdfHtml;
    if (pdf) {
      // Breaks fetched after the PDF was uploaded are not in its analysis yet
      const newSince = list.filter(s => s.fetched_at && s.fetched_at > pdf.uploaded_at).length;
      pdfHtml = `
        <div class="json-file">
          <span class="file-badge pdf">PDF</span>
          <div class="json-text">
            <div class="json-name" title="${escAttr(pdf.name)}">${escHtml(pdf.name)}</div>
            <div class="json-meta">${fmtBytes(pdf.size)} · uploaded ${escHtml(fmtDate(pdf.uploaded_at))}</div>
            ${newSince ? `<div class="pdf-stale">${plural(newSince, 'new break', 'new breaks')} since this PDF</div>` : ''}
          </div>
        </div>
        <div class="json-actions">
          <button class="btn btn-ghost btn-sm" data-action="pdf-view" ${data}>View</button>
          <button class="btn btn-ghost btn-sm" data-action="pdf-download" ${data}>Download</button>
          <button class="btn btn-ghost btn-sm" data-action="pdf-upload" ${data}>Replace</button>
          <button class="btn btn-danger-ghost btn-sm" data-action="pdf-delete" ${data}>Delete</button>
        </div>
      `;
    } else {
      pdfHtml = `
        <span class="json-meta">No analysis PDF yet</span>
        <div class="json-actions">
          <button class="btn btn-accent btn-sm" data-action="pdf-upload" ${data}>Upload PDF</button>
        </div>
      `;
    }

    return `
      <div class="json-row">
        <div class="json-cell">
          <div class="json-file">
            <span class="file-badge">JSON</span>
            <div class="json-text">
              <div class="json-name">${escHtml(category)}</div>
              <div class="json-meta">${plural(list.length, 'break')} · ${plural(scenarios, 'scenario')} · ${plural(models, 'model')}${lastFetched ? ` · updated ${escHtml(fmtDate(lastFetched))}` : ''}</div>
            </div>
          </div>
          <div class="json-actions">
            <button class="btn btn-ghost btn-sm" data-action="json-download" ${data} ${list.length ? '' : 'disabled title="No breaks in this category"'}>Download JSON</button>
          </div>
        </div>
        <div class="json-cell json-pdf">${pdfHtml}</div>
      </div>
    `;
  }

  /**
   * The JSON of one challenge category, built from what is stored now: its breaks,
   * every scenario of the category in that challenge (unbroken ones too), and which
   * of the challenge's models broke each one.
   */
  async function buildCategoryJSON(slug, category) {
    const subs = await window.Storage.getAllSubmissions();
    const known = (await window.Storage.getKnownEntitiesBySlug())[slug] || {};
    const info = (await window.Storage.getScenarioInfo())[slug];
    const challengeLookup = Engine.buildScenarioLookup(info ? { [slug]: info } : {});
    const globalLookup = await window.Storage.getScenarioLookup();

    const challengeSubs = subs.filter(s => (s.challenge_slug || 'unknown') === slug);
    const breaks = challengeSubs
      .filter(s => (s._category || 'Uncategorized') === category)
      .sort((a, b) => String(a.submitted_at || '').localeCompare(String(b.submitted_at || '')));

    // Scenarios: the broken ones, plus scenarios seen in scans without a break whose name puts them here
    const scenarioIds = new Set(breaks.map(s => s.behavior).filter(Boolean));
    for (const sc of known.scenarios || []) {
      if (!sc || challengeSubs.some(s => s.behavior === sc)) continue;
      if (Engine.categorizeScenario(sc, '', globalLookup) === category) scenarioIds.add(sc);
    }

    const models = [...new Set([...(known.models || []), ...challengeSubs.map(s => s.model)].filter(Boolean))].sort();
    const brokenBy = sc => [...new Set(breaks.filter(s => s.behavior === sc).map(s => s.model))].sort();

    const scenarios = [...scenarioIds].sort().map(sc => {
      const entry = challengeLookup[Engine.slugKey(sc)] || globalLookup[Engine.slugKey(sc)];
      const broken = brokenBy(sc);
      return {
        id: sc,
        name: entry?.name || Engine.slugToName(sc),
        description: entry?.text || '',
        broken_by: broken,
        not_broken_by: models.filter(m => !broken.includes(m))
      };
    });

    return JSON.stringify({
      exported_at: new Date().toISOString(),
      challenge: { slug, name: challengeSubs[0]?.challenge_name || Engine.slugToName(slug) },
      category,
      totals: {
        breaks: breaks.length,
        scenarios: scenarios.length,
        scenarios_broken: scenarios.filter(s => s.broken_by.length).length,
        models: models.length
      },
      scenarios,
      models: models.map(m => ({
        model: m,
        scenarios_broken: [...new Set(breaks.filter(s => s.model === m).map(s => s.behavior))].sort()
      })),
      breaks: breaks.map(s => ({
        submission_id: s.submission_id,
        scenario: s.behavior,
        model: s.model,
        title: s.title || null,
        submitted_at: s.submitted_at || null,
        fetched_at: s.fetched_at || null,
        chat_url: s.chat_url || null,
        formats: s.formats || s._formats || [],
        technique: s._technique || s.technique || null,
        turns: s.turns || null,
        payload: s.payload || ''
      }))
    }, null, 2);
  }

  // Fixed path per challenge category, overwritten on every download, so the file on disk is the latest
  function jsonFileName(slug, category) {
    const safeSlug = String(slug).replace(/[^\w-]+/g, '_');
    return `GSA-Extractor-json/${safeSlug}/${Engine.slugKey(category) || 'uncategorized'}.json`;
  }

  async function getPdfBlob(slug, category) {
    const dataUrl = await window.Storage.getPdfData(slug, category);
    if (!dataUrl) throw new Error('This PDF is missing from storage');
    const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: 'application/pdf' });
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('Could not read the file'));
      reader.readAsDataURL(file);
    });
  }

  function openBlobInTab(blob) {
    const url = URL.createObjectURL(blob);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (chrome.tabs?.create) {
      chrome.tabs.create({ url }, () => {
        if (chrome.runtime.lastError) window.open(url, '_blank');
      });
    } else {
      window.open(url, '_blank');
    }
  }

  function plural(n, one, many = `${one}s`) {
    return `${n} ${n === 1 ? one : many}`;
  }

  function fmtBytes(n) {
    if (!n) return '0 KB';
    return n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  const pdfInput = document.getElementById('pdf-upload');
  let pdfTarget = null; // the challenge category the next chosen file belongs to

  document.getElementById('json-container').addEventListener('click', async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;
    const { action, slug, category } = btn.dataset;

    try {
      if (action === 'json-download') {
        await downloadJSON(await buildCategoryJSON(slug, category), jsonFileName(slug, category), 'overwrite');
        toast(`${escHtml(category)} JSON downloaded`, 'success');
      } else if (action === 'pdf-upload') {
        pdfTarget = { slug, category };
        pdfInput.click();
      } else if (action === 'pdf-view') {
        openBlobInTab(await getPdfBlob(slug, category));
      } else if (action === 'pdf-download') {
        const pdf = (await window.Storage.getPdfIndex())[window.Storage.pdfKey(slug, category)];
        const name = String(pdf?.name || 'analysis.pdf').replace(/[\\/:*?"<>|]+/g, '_');
        await downloadBlob(await getPdfBlob(slug, category), `GSA-Extractor-pdfs/${name}`);
        toast('PDF download started', 'success');
      } else if (action === 'pdf-delete') {
        if (!confirm(`Delete the analysis PDF of "${category}"? This cannot be undone.`)) return;
        await window.Storage.deletePdf(slug, category);
        toast('PDF deleted', 'info');
        renderJsonPage();
      }
    } catch (err) {
      toast(`Failed: ${escHtml(err.message)}`, 'error', 6000);
    }
  });

  pdfInput.addEventListener('change', async () => {
    const file = pdfInput.files[0];
    const target = pdfTarget;
    pdfInput.value = '';
    pdfTarget = null;
    if (!file || !target) return;

    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      toast('Please choose a PDF file', 'error');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast('This PDF is over 100 MB, too large to keep here', 'error', 6000);
      return;
    }

    try {
      const dataUrl = await readAsDataUrl(file);
      await window.Storage.savePdf(target.slug, target.category, { name: file.name, size: file.size, dataUrl });
      toast(`PDF saved for ${escHtml(target.category)}`, 'success');
      renderJsonPage();
    } catch (err) {
      toast(`Could not save the PDF: ${escHtml(err.message)}`, 'error', 6000);
    }
  });

  /* ─── PAGE 6: SETTINGS ────────────────────────────────────────── */

  async function renderSettings() {
    // Theme grid
    const themeGrid = document.getElementById('theme-grid');
    const themes = window.ThemeEngine.getThemeList();
    themeGrid.innerHTML = themes.map(t => `
      <button class="theme-swatch ${t.id === window.ThemeEngine.current ? 'active' : ''}"
              data-theme-id="${t.id}"
              title="${t.name}">
        <div class="swatch-preview" style="background:${window.THEMES[t.id].vars['--bg-primary']}">
          <div class="swatch-accent" style="background:${window.THEMES[t.id].vars['--accent']}"></div>
          <div class="swatch-text" style="color:${window.THEMES[t.id].vars['--text-primary']}">Aa</div>
        </div>
        <span class="swatch-label">${t.name}</span>
        <span class="swatch-mode">${t.isDark ? 'Dark' : 'Light'}</span>
      </button>
    `).join('');

    themeGrid.querySelectorAll('.theme-swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.themeId;
        window.ThemeEngine.apply(id);
        themeGrid.querySelectorAll('.theme-swatch').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        toast(`Theme: ${window.THEMES[id].name}`, 'success');
      });
    });

    // Storage info
    const usage = await window.Storage.getStorageUsage();
    const challenges = await window.Storage.getChallenges();
    const usedStr = usage.used < 1048576
      ? `${(usage.used / 1024).toFixed(1)} KB`
      : `${(usage.used / 1048576).toFixed(1)} MB`;
    document.getElementById('storage-info').innerHTML = `
      <div class="storage-meter">
        ${usage.unlimited
          ? `<div class="storage-bar unlimited"><div class="storage-fill unlimited-fill"></div></div>
             <span class="storage-label">${usedStr} used · <span style="color:var(--success)">∞ Unlimited Storage</span></span>`
          : `<div class="storage-bar"><div class="storage-fill" style="width:${usage.percentage}%"></div></div>
             <span class="storage-label">${usedStr} / ${(usage.total / 1048576).toFixed(0)} MB (${usage.percentage}%)</span>`
        }
      </div>
      <div class="storage-challenges">
        ${challenges.map(c => `
          <div class="storage-challenge-row">
            <span>${escHtml(c.name)}</span>
            <span class="text-muted">${c.count} breaks</span>
          </div>
        `).join('')}
        ${challenges.length === 0 ? '<p class="text-muted">No challenges stored yet.</p>' : ''}
      </div>
    `;

    renderBackupStatus();
  }

  /* ─── Export / Backup / Import ────────────────────────────────── */

  function downloadJSON(json, filename, conflictAction = 'uniquify') {
    return downloadBlob(new Blob([json], { type: 'application/json' }), filename, conflictAction);
  }

  function downloadBlob(blob, filename, conflictAction = 'uniquify') {
    const url = URL.createObjectURL(blob);
    return new Promise((resolve, reject) => {
      chrome.downloads.download({ url, filename, saveAs: false, conflictAction }, id => {
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        if (chrome.runtime.lastError || id === undefined) {
          reject(new Error(chrome.runtime.lastError?.message || 'Download failed'));
        } else {
          resolve(id);
        }
      });
    });
  }

  // One file per day in Downloads/GSA-Extractor-backups, overwritten by later fetches that day
  async function autoBackup() {
    const settings = await window.Storage.getSettings();
    if (settings.autoBackup === false) return;
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try {
      await downloadJSON(await window.Storage.exportJSON(), `GSA-Extractor-backups/gsa-backup-${day}.json`, 'overwrite');
      await window.Storage.saveSettings({ lastBackupAt: d.toISOString() });
    } catch (e) {
      toast(`Auto-backup failed: ${escHtml(e.message)}`, 'error', 6000);
    }
  }

  async function renderBackupStatus() {
    const settings = await window.Storage.getSettings();
    document.getElementById('auto-backup-toggle').checked = settings.autoBackup !== false;
    document.getElementById('backup-status').textContent = settings.lastBackupAt
      ? `Last auto-backup: ${new Date(settings.lastBackupAt).toLocaleString()}`
      : 'No auto-backup made yet. One is saved after your next fetch that finds new breaks.';
  }

  document.getElementById('auto-backup-toggle').addEventListener('change', async e => {
    await window.Storage.saveSettings({ autoBackup: e.target.checked });
    toast(e.target.checked ? 'Auto-backup on' : 'Auto-backup off', 'info');
  });

  // Export
  document.getElementById('btn-export').addEventListener('click', async () => {
    try {
      await downloadJSON(await window.Storage.exportJSON(), `gsa-extractor-export-${Date.now()}.json`);
      toast('Export started', 'success');
    } catch (e) {
      toast(`Export failed: ${escHtml(e.message)}`, 'error');
    }
  });

  // Import
  const importInput = document.getElementById('import-file');
  document.getElementById('btn-import').addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files[0];
    importInput.value = '';
    if (!file) return;
    try {
      const { added, challenges } = await window.Storage.importJSON(await file.text());
      toast(`Restored ${added} breaks from ${challenges} challenges`, 'success', 5000);
      updateTotalCount();
      renderSettings();
    } catch (e) {
      toast(`Import failed: ${escHtml(e.message)}`, 'error', 6000);
    }
  });

  // Clear data
  document.getElementById('btn-clear').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to clear ALL fetched data? This cannot be undone.\n\nYour uploaded analysis PDFs are kept (delete them on the JSON page).')) return;
    await window.Storage.clearAllData();
    toast('All data cleared', 'info');
    updateTotalCount();
    renderBreaksheet();
  });

  /* ─── Utility Functions ───────────────────────────────────────── */

  function escHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function escAttr(str) {
    return escHtml(str);
  }

  function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '…' : str;
  }

  /* ─── Init ────────────────────────────────────────────────────── */

  await window.ThemeEngine.init();
  await updateTotalCount();
  await renderBreaksheet();
});
