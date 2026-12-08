/**
 * GSA-Extractor v2.0 — Theme Engine
 * 6 themes (3 dark + 3 light), ALL with live animated effects:
 *   moving gradients, floating particles, soft pulsing glows, breathing effects
 */

const THEMES = {
  /* ─── DARK THEMES ─────────────────────────────────────────────── */
  'midnight-glass': {
    name: 'Midnight Glass',
    isDark: true,
    vars: {
      '--bg-primary': '#0a0a0f',
      '--bg-secondary': '#12121a',
      '--bg-card': 'rgba(255,255,255,0.03)',
      '--bg-card-hover': 'rgba(255,255,255,0.06)',
      '--text-primary': 'rgba(255,255,255,0.92)',
      '--text-secondary': 'rgba(255,255,255,0.6)',
      '--text-muted': 'rgba(255,255,255,0.35)',
      '--accent': '#6366f1',
      '--accent-glow': 'rgba(99,102,241,0.3)',
      '--accent-2': '#8b5cf6',
      '--success': '#10b981',
      '--danger': '#ef4444',
      '--warning': '#f59e0b',
      '--border': 'rgba(255,255,255,0.06)',
      '--border-hover': 'rgba(255,255,255,0.12)',
      '--glass-blur': '20px',
      '--shadow': '0 8px 32px rgba(0,0,0,0.4)',
      '--gradient-1': 'rgba(99,102,241,0.15)',
      '--gradient-2': 'rgba(139,92,246,0.12)',
      '--gradient-3': 'rgba(59,130,246,0.08)',
      '--particle-color': 'rgba(99,102,241,0.6)',
      '--glow-color': 'rgba(99,102,241,0.08)',
      '--nav-bg': 'rgba(10,10,15,0.85)',
      '--input-bg': 'rgba(255,255,255,0.04)',
      '--scrollbar-thumb': 'rgba(255,255,255,0.1)',
      '--table-stripe': 'rgba(255,255,255,0.02)',
      '--check-color': '#10b981',
      '--hatch-color': 'rgba(255,255,255,0.06)'
    }
  },
  'neon-cyber': {
    name: 'Neon Cyber',
    isDark: true,
    vars: {
      '--bg-primary': '#0d0208',
      '--bg-secondary': '#150515',
      '--bg-card': 'rgba(0,255,65,0.03)',
      '--bg-card-hover': 'rgba(0,255,65,0.06)',
      '--text-primary': 'rgba(0,255,65,0.92)',
      '--text-secondary': 'rgba(0,255,65,0.6)',
      '--text-muted': 'rgba(0,255,65,0.3)',
      '--accent': '#00ff41',
      '--accent-glow': 'rgba(0,255,65,0.3)',
      '--accent-2': '#ff0055',
      '--success': '#00ff41',
      '--danger': '#ff0055',
      '--warning': '#ffb800',
      '--border': 'rgba(0,255,65,0.1)',
      '--border-hover': 'rgba(0,255,65,0.2)',
      '--glass-blur': '16px',
      '--shadow': '0 0 30px rgba(0,255,65,0.1)',
      '--gradient-1': 'rgba(0,255,65,0.1)',
      '--gradient-2': 'rgba(255,0,85,0.08)',
      '--gradient-3': 'rgba(0,200,255,0.06)',
      '--particle-color': 'rgba(0,255,65,0.7)',
      '--glow-color': 'rgba(0,255,65,0.06)',
      '--nav-bg': 'rgba(13,2,8,0.9)',
      '--input-bg': 'rgba(0,255,65,0.04)',
      '--scrollbar-thumb': 'rgba(0,255,65,0.15)',
      '--table-stripe': 'rgba(0,255,65,0.02)',
      '--check-color': '#00ff41',
      '--hatch-color': 'rgba(0,255,65,0.08)'
    }
  },
  'deep-ocean': {
    name: 'Deep Ocean',
    isDark: true,
    vars: {
      '--bg-primary': '#020b18',
      '--bg-secondary': '#071525',
      '--bg-card': 'rgba(56,189,248,0.04)',
      '--bg-card-hover': 'rgba(56,189,248,0.07)',
      '--text-primary': 'rgba(224,242,254,0.92)',
      '--text-secondary': 'rgba(186,230,253,0.6)',
      '--text-muted': 'rgba(147,197,253,0.35)',
      '--accent': '#38bdf8',
      '--accent-glow': 'rgba(56,189,248,0.3)',
      '--accent-2': '#06b6d4',
      '--success': '#2dd4bf',
      '--danger': '#fb7185',
      '--warning': '#fbbf24',
      '--border': 'rgba(56,189,248,0.08)',
      '--border-hover': 'rgba(56,189,248,0.16)',
      '--glass-blur': '22px',
      '--shadow': '0 8px 32px rgba(0,10,30,0.5)',
      '--gradient-1': 'rgba(56,189,248,0.1)',
      '--gradient-2': 'rgba(6,182,212,0.08)',
      '--gradient-3': 'rgba(45,212,191,0.06)',
      '--particle-color': 'rgba(56,189,248,0.6)',
      '--glow-color': 'rgba(56,189,248,0.06)',
      '--nav-bg': 'rgba(2,11,24,0.88)',
      '--input-bg': 'rgba(56,189,248,0.04)',
      '--scrollbar-thumb': 'rgba(56,189,248,0.12)',
      '--table-stripe': 'rgba(56,189,248,0.02)',
      '--check-color': '#2dd4bf',
      '--hatch-color': 'rgba(56,189,248,0.06)'
    }
  },

  /* ─── LIGHT THEMES ────────────────────────────────────────────── */
  'arctic-frost': {
    name: 'Arctic Frost',
    isDark: false,
    vars: {
      '--bg-primary': '#f0f4ff',
      '--bg-secondary': '#e8eeff',
      '--bg-card': 'rgba(255,255,255,0.7)',
      '--bg-card-hover': 'rgba(255,255,255,0.85)',
      '--text-primary': 'rgba(15,23,42,0.92)',
      '--text-secondary': 'rgba(51,65,85,0.75)',
      '--text-muted': 'rgba(100,116,139,0.6)',
      '--accent': '#4f46e5',
      '--accent-glow': 'rgba(79,70,229,0.2)',
      '--accent-2': '#7c3aed',
      '--success': '#059669',
      '--danger': '#dc2626',
      '--warning': '#d97706',
      '--border': 'rgba(99,102,241,0.12)',
      '--border-hover': 'rgba(99,102,241,0.25)',
      '--glass-blur': '24px',
      '--shadow': '0 8px 32px rgba(99,102,241,0.08)',
      '--gradient-1': 'rgba(99,102,241,0.08)',
      '--gradient-2': 'rgba(139,92,246,0.06)',
      '--gradient-3': 'rgba(59,130,246,0.05)',
      '--particle-color': 'rgba(99,102,241,0.4)',
      '--glow-color': 'rgba(99,102,241,0.05)',
      '--nav-bg': 'rgba(240,244,255,0.9)',
      '--input-bg': 'rgba(255,255,255,0.6)',
      '--scrollbar-thumb': 'rgba(99,102,241,0.15)',
      '--table-stripe': 'rgba(99,102,241,0.03)',
      '--check-color': '#059669',
      '--hatch-color': 'rgba(99,102,241,0.08)'
    }
  },
  'golden-dawn': {
    name: 'Golden Dawn',
    isDark: false,
    vars: {
      '--bg-primary': '#fefcf3',
      '--bg-secondary': '#fef7e0',
      '--bg-card': 'rgba(255,255,255,0.65)',
      '--bg-card-hover': 'rgba(255,255,255,0.8)',
      '--text-primary': 'rgba(41,37,36,0.92)',
      '--text-secondary': 'rgba(87,83,78,0.75)',
      '--text-muted': 'rgba(120,113,108,0.6)',
      '--accent': '#d97706',
      '--accent-glow': 'rgba(217,119,6,0.2)',
      '--accent-2': '#ea580c',
      '--success': '#16a34a',
      '--danger': '#dc2626',
      '--warning': '#ca8a04',
      '--border': 'rgba(217,119,6,0.12)',
      '--border-hover': 'rgba(217,119,6,0.25)',
      '--glass-blur': '24px',
      '--shadow': '0 8px 32px rgba(217,119,6,0.06)',
      '--gradient-1': 'rgba(251,191,36,0.1)',
      '--gradient-2': 'rgba(234,88,12,0.06)',
      '--gradient-3': 'rgba(245,158,11,0.05)',
      '--particle-color': 'rgba(217,119,6,0.4)',
      '--glow-color': 'rgba(251,191,36,0.06)',
      '--nav-bg': 'rgba(254,252,243,0.9)',
      '--input-bg': 'rgba(255,255,255,0.5)',
      '--scrollbar-thumb': 'rgba(217,119,6,0.15)',
      '--table-stripe': 'rgba(217,119,6,0.03)',
      '--check-color': '#16a34a',
      '--hatch-color': 'rgba(217,119,6,0.08)'
    }
  },
  'cloud-white': {
    name: 'Cloud White',
    isDark: false,
    vars: {
      '--bg-primary': '#f8fafc',
      '--bg-secondary': '#f1f5f9',
      '--bg-card': 'rgba(255,255,255,0.75)',
      '--bg-card-hover': 'rgba(255,255,255,0.9)',
      '--text-primary': 'rgba(15,23,42,0.9)',
      '--text-secondary': 'rgba(51,65,85,0.7)',
      '--text-muted': 'rgba(100,116,139,0.5)',
      '--accent': '#0ea5e9',
      '--accent-glow': 'rgba(14,165,233,0.2)',
      '--accent-2': '#6366f1',
      '--success': '#10b981',
      '--danger': '#ef4444',
      '--warning': '#f59e0b',
      '--border': 'rgba(14,165,233,0.1)',
      '--border-hover': 'rgba(14,165,233,0.2)',
      '--glass-blur': '24px',
      '--shadow': '0 4px 24px rgba(0,0,0,0.04)',
      '--gradient-1': 'rgba(14,165,233,0.06)',
      '--gradient-2': 'rgba(99,102,241,0.04)',
      '--gradient-3': 'rgba(16,185,129,0.04)',
      '--particle-color': 'rgba(14,165,233,0.35)',
      '--glow-color': 'rgba(14,165,233,0.04)',
      '--nav-bg': 'rgba(248,250,252,0.92)',
      '--input-bg': 'rgba(255,255,255,0.7)',
      '--scrollbar-thumb': 'rgba(14,165,233,0.12)',
      '--table-stripe': 'rgba(14,165,233,0.02)',
      '--check-color': '#10b981',
      '--hatch-color': 'rgba(14,165,233,0.06)'
    }
  }
};

/* ─── Live Effects Engine ───────────────────────────────────────── */

const LiveEffects = {
  _particles: [],
  _animFrame: null,
  _canvas: null,
  _ctx: null,

  init() {
    // Create particle canvas
    this._canvas = document.getElementById('particle-canvas');
    if (!this._canvas) return;
    this._ctx = this._canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._spawnParticles(45);
    this._animate();
  },

  _resize() {
    if (!this._canvas) return;
    this._canvas.width = window.innerWidth;
    this._canvas.height = window.innerHeight;
  },

  _spawnParticles(count) {
    this._particles = [];
    for (let i = 0; i < count; i++) {
      this._particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: Math.random() * 3 + 1.5,       // 1.5-4.5px (was 0.5-2.5)
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.3 - 0.1,
        opacity: Math.random() * 0.4 + 0.3,  // 0.3-0.7 (was 0.1-0.6)
        pulse: Math.random() * Math.PI * 2
      });
    }
  },

  _animate() {
    if (!this._ctx || !this._canvas) return;
    this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);

    const color = getComputedStyle(document.documentElement)
      .getPropertyValue('--particle-color').trim() || 'rgba(99,102,241,0.4)';

    // Parse base color
    const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    const r = match ? match[1] : 99;
    const g = match ? match[2] : 102;
    const b = match ? match[3] : 241;

    for (const p of this._particles) {
      p.x += p.speedX;
      p.y += p.speedY;
      p.pulse += 0.015;

      // Wrap around
      if (p.x < 0) p.x = this._canvas.width;
      if (p.x > this._canvas.width) p.x = 0;
      if (p.y < 0) p.y = this._canvas.height;
      if (p.y > this._canvas.height) p.y = 0;

      const pulsedOpacity = p.opacity * (0.6 + 0.4 * Math.sin(p.pulse));

      // Core particle
      this._ctx.beginPath();
      this._ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this._ctx.fillStyle = `rgba(${r},${g},${b},${pulsedOpacity})`;
      this._ctx.fill();

      // Inner glow ring
      this._ctx.beginPath();
      this._ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
      this._ctx.fillStyle = `rgba(${r},${g},${b},${pulsedOpacity * 0.25})`;
      this._ctx.fill();

      // Outer soft glow
      this._ctx.beginPath();
      this._ctx.arc(p.x, p.y, p.size * 5, 0, Math.PI * 2);
      this._ctx.fillStyle = `rgba(${r},${g},${b},${pulsedOpacity * 0.08})`;
      this._ctx.fill();
    }

    this._animFrame = requestAnimationFrame(() => this._animate());
  },

  destroy() {
    if (this._animFrame) cancelAnimationFrame(this._animFrame);
    this._particles = [];
  }
};

/* ─── Theme Application ─────────────────────────────────────────── */

const ThemeEngine = {
  current: 'midnight-glass',

  async init() {
    const settings = await window.Storage.getSettings();
    this.apply(settings.theme || 'midnight-glass');
    LiveEffects.init();
  },

  apply(themeId) {
    const theme = THEMES[themeId];
    if (!theme) return;

    this.current = themeId;
    const root = document.documentElement;

    // Apply CSS variables
    for (const [key, val] of Object.entries(theme.vars)) {
      root.style.setProperty(key, val);
    }

    // Set data attribute for conditional styles
    document.body.setAttribute('data-theme', themeId);
    document.body.setAttribute('data-dark', theme.isDark ? 'true' : 'false');

    // Save preference
    window.Storage.saveSettings({ theme: themeId });
  },

  getThemeList() {
    return Object.entries(THEMES).map(([id, t]) => ({
      id, name: t.name, isDark: t.isDark
    }));
  },

  getCurrentTheme() {
    return THEMES[this.current];
  }
};

window.THEMES = THEMES;
window.ThemeEngine = ThemeEngine;
window.LiveEffects = LiveEffects;
