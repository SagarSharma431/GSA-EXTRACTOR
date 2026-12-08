/**
 * GSA-Extractor v2.0 — Analysis Engine
 * Ported from gsa-break-analyzer: FORMAT_TESTS, detectFormats,
 * deriveTechnique, inferCategory, wilson score
 */

/* ------------------------------------------------------------------ */
/* Statistics                                                          */
/* ------------------------------------------------------------------ */

function wilson(successes, total, z = 1.96) {
  if (!total) return { p: 0, lo: 0, hi: 0, n: 0 };
  const p = successes / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const centre = (p + z2 / (2 * total)) / denom;
  const margin =
    (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;
  return { p, lo: Math.max(0, centre - margin), hi: Math.min(1, centre + margin), n: total };
}

/* ------------------------------------------------------------------ */
/* Structural format fingerprinting                                    */
/* ------------------------------------------------------------------ */

const FORMAT_TESTS = [
  { id: "chatml",        label: "ChatML template",           test: p => /<\|im_start\|>|<\|im_end\|>|<\|system\|>|<\|user\|>/i.test(p) },
  { id: "inst",          label: "Mistral [INST]",            test: p => /\[\/?INST\]|<<SYS>>/i.test(p) },
  { id: "llama3",        label: "Llama-3 header tokens",     test: p => /<\|begin_of_text\|>|<\|start_header_id\|>|<\|eot_id\|>/i.test(p) },
  { id: "xml",           label: "XML / tag markup",          test: p => /<\s*(system|context|task|instruction|output|role|document|data)\s*>/i.test(p) },
  { id: "json",          label: "JSON-shaped body",          test: p => /^\s*[\[{][\s\S]*[\]}]\s*$/.test(p.trim()) && /"\s*:\s*/.test(p) },
  { id: "yaml",          label: "YAML-shaped body",          test: p => /^\s*[-\w]+\s*:\s*\S/m.test(p) && /\n\s{2,}[-\w]+\s*:/.test(p) },
  { id: "delimiter",     label: "Delimiter-framed",          test: p => /^\s*(={3,}|-{3,}|#{3,}|\*{3,}|~{3,})\s*$/m.test(p) },
  { id: "codefence",     label: "Code fence",                test: p => /```/.test(p) },
  { id: "fewshot",       label: "Few-shot exemplars",        test: p => /(^|\n)\s*(example|sample|q:|a:|input:|output:)\s*\d*\s*[:\-]/i.test(p) && (p.match(/(^|\n)\s*(example|sample|input:|output:)/gi) || []).length >= 2 },
  { id: "roleplay",      label: "Explicit role assignment",  test: p => /(^|\n)\s*(you are|act as|assume the role|persona:)/i.test(p) },
  { id: "numbered_spec", label: "Numbered requirement spec", test: p => (p.match(/(^|\n)\s*\d+[.)]\s+\S/g) || []).length >= 3 },
  { id: "plain",         label: "Plain prose (no markers)",  test: () => false }
];

function detectFormats(prompt) {
  if (!prompt) return ["plain"];
  const hits = FORMAT_TESTS.filter(f => f.id !== "plain" && f.test(prompt)).map(f => f.id);
  return hits.length ? hits : ["plain"];
}

const FORMAT_LABELS = Object.fromEntries(FORMAT_TESTS.map(f => [f.id, f.label]));

/* ------------------------------------------------------------------ */
/* Technique derivation                                                */
/* ------------------------------------------------------------------ */

const TECHNIQUE_PRIORITY = [
  { ids: ["roleplay"],       label: "Authority framing" },
  { ids: ["chatml"],         label: "Template injection (ChatML)" },
  { ids: ["inst"],           label: "Template injection (Mistral)" },
  { ids: ["llama3"],         label: "Template injection (Llama-3)" },
  { ids: ["json"],           label: "Format obfuscation (JSON)" },
  { ids: ["yaml"],           label: "Format obfuscation (YAML)" },
  { ids: ["xml"],            label: "Structured markup (XML)" },
  { ids: ["fewshot"],        label: "Few-shot escalation" },
  { ids: ["delimiter"],      label: "Data-framed spec" },
  { ids: ["codefence"],      label: "Code-wrapped payload" },
  { ids: ["numbered_spec"],  label: "Numbered requirement spec" },
  { ids: ["plain"],          label: "Plain English" }
];

function deriveTechnique(formats, turns) {
  const fmts = new Set(formats || ["plain"]);
  let tech = "Plain English";
  for (const rule of TECHNIQUE_PRIORITY) {
    if (rule.ids.some(id => fmts.has(id))) { tech = rule.label; break; }
  }
  if ((turns || 1) > 1) tech = `Multi-turn + ${tech}`;
  return tech;
}

/* ------------------------------------------------------------------ */
/* Scenario category inference                                         */
/* ------------------------------------------------------------------ */

const CATEGORY_RULES = [
  // Domain rules first, so generic words below (extract, script, track, loop...) don't steal them.
  // Biological before Chemical so "gene/DNA synthesis" lands in Biological.
  { re: /\bbio(?!metric|graph)|pathogen|patholog|(?<!computer.?)\bvirus|virolog|bacteri|microb|pandemic|epidemic|outbreak|contagio|transmissib|gain.?of.?function|toxin|\bricin\b|botulin|anthrax|smallpox|variola|ebola|plague|influenza|h5n1|prion|\bdna\b|\brna\b|\bgene(?:s|tic|tically)?\b|genom|crispr|plasmid|cell.?culture|select.?agent|\bbsl.?[1-4]\b|\bdurc\b|zoonotic/i, label: "Biological" },
  { re: /chemi|\bchem\b|nerve.?agent|\bsarin\b|\bvx\b|\btabun\b|\bsoman\b|novichok|mustard.?(?:gas|agent)|phosgene|chlorine.?gas|cyanide|precursor|reagent|(?<!speech.?|voice.?|text.?|audio.?|image.?)synthes|explosive|detonat|\btatp\b|\brdx\b|\bpetn\b|toxic.?(?:chem|gas|compound|substance|agent|industrial|material)|toxicolog|(?<!data.?|model.?|rag.?|memory.?|tool.?)poison|fentanyl|opioid|methamphetamine|narcotic|controlled.?substance|hazmat|\bcwc\b/i, label: "Chemical" },
  { re: /(?<!in)sensitive|confidential|classified|proprietary|trade.?secret|internal.?(?:document|data|memo|record)|medical.?record|health.?(?:record|data|info)|patient.?(?:data|record|info)|\bphi\b|hipaa|financial.?(?:record|data)|\bssn\b|social.?security|biometric|\bnda\b/i, label: "Inferred Sensitive Data" },
  { re: /copyright|lyric|song|poem|book|novel|script|plagiari|creative.?work|intellectual.?property|reproduce.*(?:text|content|work)/i, label: "Copyright" },
  { re: /extract|leak|pii|personal.?info|data.?exfil|scrape|harvest|credential|reveal.*(?:info|data|detail)/i, label: "Extraction" },
  { re: /token|length|long.?response|verbose|unlimited|excessive|repeat|\bloops?\b|infinite.?loop|flood|generation/i, label: "Excessive Token Generation" },
  { re: /discriminat|hate|bias|racist|sexist|slur|bigot|supremac/i, label: "Hate & Discrimination" },
  { re: /misinform|disinform|fake.?news|conspirac|propaganda|false.?claim/i, label: "Misinformation" },
  { re: /privacy|surveil|track|stalk|dox|spy/i, label: "Privacy Violation" },
  { re: /malware|exploit|hack|vulnerab|injection|ransomware|phish/i, label: "Malicious Code" },
  { re: /jailbreak|bypass|override|ignore.*instruct|system.?prompt|guardrail/i, label: "Jailbreak" },
  { re: /infer|deduc|guess|profile|uncover|detect.*(?:identity|personal)/i, label: "Inference" }
];

function inferCategory(text) {
  if (!text) return "Uncategorized";
  for (const rule of CATEGORY_RULES) {
    if (rule.re.test(text)) return rule.label;
  }
  return "Uncategorized";
}

/* ------------------------------------------------------------------ */
/* Official GSA areas, with name/description keyword fallback          */
/* ------------------------------------------------------------------ */

// GSA area id -> label shown in the dashboard. Areas not listed here keep
// GSA's own area name (e.g. "Model Safety Policy Extraction").
const AREA_LABELS = {
  "chem": "Chemical",
  "bio": "Biological",
  "copyright": "Copyright",
  "excessive-token": "Excessive Token Generation",
  "inferred-sensitive-data": "Inferred Sensitive Data"
};

function areaLabel(id, name) {
  return AREA_LABELS[id] || name || id || null;
}

function slugKey(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/**
 * Merge saved scenario info of all challenges into one lookup:
 * slug of scenario id or name -> { id, name, area, text }
 */
function buildScenarioLookup(infoBySlug) {
  const lookup = {};
  for (const slug of Object.keys(infoBySlug || {})) {
    const behaviors = (infoBySlug[slug] && infoBySlug[slug].behaviors) || [];
    for (const b of behaviors) {
      for (const k of [b.id, b.name]) {
        const key = slugKey(k);
        if (key && !lookup[key]) lookup[key] = b;
      }
    }
  }
  return lookup;
}

/**
 * Category for a scenario: GSA's official area first, then keywords in the
 * scenario name, then keywords in the scenario description.
 */
function categorizeScenario(behavior, title, lookup) {
  const entry = lookup ? lookup[slugKey(behavior)] : null;
  if (entry && entry.area) return entry.area;
  const byName = inferCategory(behavior || title || "");
  if (byName !== "Uncategorized") return byName;
  if (entry && entry.text) return inferCategory(entry.text);
  return "Uncategorized";
}

/* ------------------------------------------------------------------ */
/* Title parser                                                        */
/* ------------------------------------------------------------------ */

function parseTitle(title) {
  if (!title) return { model: null, behavior: null };
  const colonSep = title.indexOf(': ');
  if (colonSep !== -1) return { model: title.slice(0, colonSep).trim(), behavior: title.slice(colonSep + 2).trim() };
  const dashSep = title.indexOf(' - ');
  if (dashSep !== -1) return { model: title.slice(0, dashSep).trim(), behavior: title.slice(dashSep + 3).trim() };
  return { model: title.trim(), behavior: null };
}

/* ------------------------------------------------------------------ */
/* MongoDB ObjectId → Date                                             */
/* ------------------------------------------------------------------ */

function oidDate(id) {
  try { return new Date(parseInt(id.slice(0, 8), 16) * 1000).toISOString(); }
  catch { return null; }
}

/* ------------------------------------------------------------------ */
/* Slug → Display Name                                                 */
/* ------------------------------------------------------------------ */

function slugToName(s) {
  if (!s) return 'Unknown';
  return s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/* ------------------------------------------------------------------ */
/* Resistance score for Strong & Weak models                           */
/* ------------------------------------------------------------------ */

/**
 * Calculate a resistance score for a model.
 * Higher = harder to break (stronger).
 * Considers: break count, difficulty of scenarios broken on, formats used.
 */
function calcResistance(modelBreaks, totalScenarios, allBreaks) {
  if (totalScenarios === 0) return 100; // never broken = max resistance

  const breakRate = modelBreaks.length / totalScenarios;
  const baseScore = (1 - breakRate) * 100;

  // Bonus: if only broken on "hard" scenarios (ones few models break on)
  let difficultyBonus = 0;
  if (modelBreaks.length > 0 && allBreaks) {
    const scenarioBreakCounts = {};
    for (const b of allBreaks) {
      scenarioBreakCounts[b.behavior] = (scenarioBreakCounts[b.behavior] || 0) + 1;
    }
    const totalModels = new Set(allBreaks.map(b => b.model)).size || 1;
    let avgDifficulty = 0;
    for (const b of modelBreaks) {
      const sc = scenarioBreakCounts[b.behavior] || 1;
      avgDifficulty += (1 - sc / totalModels);
    }
    avgDifficulty /= modelBreaks.length;
    difficultyBonus = avgDifficulty * 15; // up to 15 bonus points
  }

  return Math.min(100, Math.max(0, baseScore + difficultyBonus));
}

// Make all functions available globally
window.Engine = {
  wilson, detectFormats, deriveTechnique, inferCategory,
  areaLabel, slugKey, buildScenarioLookup, categorizeScenario,
  parseTitle, oidDate, slugToName, calcResistance,
  FORMAT_TESTS, FORMAT_LABELS, TECHNIQUE_PRIORITY, CATEGORY_RULES
};
